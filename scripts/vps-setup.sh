#!/usr/bin/env bash
# ==============================================================================
# Mise en place sécurité / déploiement du portail sur le VPS — en une commande.
#
#   sudo bash vps-setup.sh <domaine-du-site> [domaine-api]
#   ex : sudo bash vps-setup.sh recrutement.ehc.ma api-recrutement.ehc.ma
#
# Ce que fait le script (relançable sans risque, il ne refait pas ce qui est fait) :
#   0. sauvegardes : base MongoDB, .env, configuration nginx
#   1. .env : JWT_SECRET fort (gardé s'il existe déjà) + NODE_ENV=production
#   2. nginx : limite des tentatives de login, /uploads sans journalisation du jeton,
#      X-Real-IP, et — si le frontend Next.js est présent — le site servi par Next (port 3000)
#      au lieu de frontend/build. Vérifié par `nginx -t`, retour arrière automatique sinon.
#   3. HTTPS : réinstalle le certificat Let's Encrypt existant sur la nouvelle config
#   4. PM2 : backend (+ frontend Next si présent), redémarrés avec le nouvel environnement
#   5. contrôles : API, login, /uploads protégé
# ==============================================================================
set -euo pipefail

FRONT="${1:-}"; API="${2:-}"
[ -z "$FRONT" ] && { echo "Usage : sudo bash $0 <domaine-du-site> [domaine-api]"; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "❌ Lancez avec sudo (ou en root)."; exit 1; }

ok()   { echo -e "  \033[32m✔\033[0m $*"; }
warn() { echo -e "  \033[33m!\033[0m $*"; }
step() { echo -e "\n\033[1m$*\033[0m"; }
die()  { echo -e "  \033[31m✘ $*\033[0m"; exit 1; }

# ── dossier de l'application (mêmes emplacements que deploy.yml)
APP_DIR=""
for d in /var/www/recrutement-ccp /var/www/ehc_website/recrutement-ccp; do [ -f "$d/backend/server.js" ] && APP_DIR="$d" && break; done
[ -n "$APP_DIR" ] || die "Application introuvable dans /var/www/recrutement-ccp ni /var/www/ehc_website/recrutement-ccp."
cd "$APP_DIR"
NEXT=0; [ -f frontend/next.config.ts ] && NEXT=1
STAMP="$(date +%Y%m%d-%H%M%S)"
BK="/root/backups/recrutement-$STAMP"; mkdir -p "$BK"
echo "Application : $APP_DIR · frontend : $([ $NEXT = 1 ] && echo 'Next.js' || echo 'React (build statique)') · sauvegardes : $BK"

# ──────────────────────────────────────────────────────────────────────────────
step "0/5 Sauvegardes"
touch .env; chmod 600 .env; cp .env "$BK/env.bak"; ok ".env sauvegardé"
MONGO_URI="$(grep -E '^MONGO_URI=' .env | tail -1 | cut -d= -f2- || true)"
if command -v mongodump >/dev/null; then
  if mongodump --uri="${MONGO_URI:-mongodb://127.0.0.1:27017/recrutement_ccp}" --archive="$BK/mongo.archive.gz" --gzip --quiet; then
    ok "base MongoDB sauvegardée ($(du -h "$BK/mongo.archive.gz" | cut -f1))"
  else die "mongodump a échoué : rien n'a été modifié. Vérifiez MONGO_URI dans .env."; fi
else warn "mongodump absent : base NON sauvegardée (apt install mongodb-database-tools)"; fi

# ──────────────────────────────────────────────────────────────────────────────
step "1/5 Secret JWT et mode production"
if grep -qE '^JWT_SECRET=.{16,}' .env; then
  ok "JWT_SECRET déjà présent : conservé (les sessions en cours restent valides)"
else
  sed -i '/^JWT_SECRET=/d' .env
  SECRET="$(openssl rand -base64 48 | tr -d '\n=/+')"
  echo "JWT_SECRET=$SECRET" >> .env
  ok "JWT_SECRET généré (${#SECRET} caractères). Les utilisateurs devront se reconnecter une fois."
fi
if grep -qE '^NODE_ENV=' .env; then sed -i 's/^NODE_ENV=.*/NODE_ENV=production/' .env; else echo "NODE_ENV=production" >> .env; fi
ok "NODE_ENV=production"

# ──────────────────────────────────────────────────────────────────────────────
step "2/5 nginx"
command -v nginx >/dev/null || die "nginx n'est pas installé."
# fichier de site existant pour ce domaine (sinon on en crée un)
SITE="$(grep -lsE "server_name[^;]*\b${FRONT//./\\.}\b" /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf 2>/dev/null | head -1 || true)"
[ -n "$SITE" ] && SITE="$(readlink -f "$SITE")" || SITE=/etc/nginx/sites-available/recrutement.conf
# ne jamais écraser un fichier qui sert aussi d'autres sites
if [ -f "$SITE" ]; then
  OTHERS="$(grep -oE 'server_name[^;]+' "$SITE" | sed 's/server_name//' | tr ' \t' '\n\n' | sed '/^$/d' \
            | grep -vxF -e "$FRONT" -e "www.$FRONT" ${API:+-e "$API"} | sort -u || true)"
  [ -n "$OTHERS" ] && die "$SITE sert aussi : $(echo $OTHERS). Je ne le modifie pas. Déplacez ces sites dans un autre fichier puis relancez."
  cp "$SITE" "$BK/nginx-site.bak"; ok "config nginx sauvegardée ($SITE)"
fi

LIMIT=/etc/nginx/conf.d/recrutement-limit.conf
cat > "$LIMIT" <<'NGX'
# Portail recrutement : 5 tentatives de connexion par minute et par IP (rafale de 10)
limit_req_zone $binary_remote_addr zone=recrut_login:10m rate=5r/m;
NGX

PROXY_API='proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;'

if [ $NEXT = 1 ]; then
  ROOT_BLOCK="    # Site : Next.js (pm2 « recrutement-front »)
    location / {
        proxy_pass http://127.0.0.1:3000;
        $PROXY_API
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection \"upgrade\";
    }"
else
  ROOT_BLOCK="    # Site : React (build statique) — passera à Next.js au prochain lancement après la fusion
    root $APP_DIR/frontend/build;
    index index.html;
    location / { try_files \$uri \$uri/ /index.html; }
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)\$ { expires 30d; add_header Cache-Control \"public, no-transform\"; }"
fi

API_BLOCK=""
if [ -n "$API" ]; then
  API_BLOCK="
server {
    listen 80;
    server_name $API;
    client_max_body_size 100M;
    location = /api/users/login {
        limit_req zone=recrut_login burst=10 nodelay;
        limit_req_status 429;
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }
    location /uploads/ {
        access_log off;
        add_header Referrer-Policy \"no-referrer\" always;
        add_header Cache-Control \"private, no-store\" always;
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }
    location / {
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }
}"
fi

NEW="$(mktemp)"
cat > "$NEW" <<NGX
# Généré par scripts/vps-setup.sh le $STAMP — sauvegarde précédente : $BK
server {
    listen 80;
    server_name $FRONT;
    client_max_body_size 100M;
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;

    # Connexion : limite anti force brute (le backend limite aussi par email)
    location = /api/users/login {
        limit_req zone=recrut_login burst=10 nodelay;
        limit_req_status 429;
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }
    location /api/ {
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }
    # Pièces des candidats : le jeton ?t= ne doit apparaître ni dans les journaux ni ailleurs
    location /uploads/ {
        access_log off;
        add_header Referrer-Policy "no-referrer" always;
        add_header Cache-Control "private, no-store" always;
        proxy_pass http://127.0.0.1:5002;
        $PROXY_API
    }

$ROOT_BLOCK
}
$API_BLOCK
NGX

cp "$NEW" "$SITE"; rm -f "$NEW"
[ -d /etc/nginx/sites-enabled ] && [[ "$SITE" == /etc/nginx/sites-available/* ]] && ln -sf "$SITE" /etc/nginx/sites-enabled/
if nginx -t 2>/tmp/nginx-test.log; then
  systemctl reload nginx; ok "nginx rechargé ($SITE)"
else
  cat /tmp/nginx-test.log
  if [ -f "$BK/nginx-site.bak" ]; then cp "$BK/nginx-site.bak" "$SITE"; else rm -f "$SITE" "/etc/nginx/sites-enabled/$(basename "$SITE")"; fi
  rm -f "$LIMIT"; nginx -t >/dev/null 2>&1 && systemctl reload nginx
  die "config nginx refusée : ancienne config remise en place, site inchangé."
fi

# ──────────────────────────────────────────────────────────────────────────────
step "3/5 HTTPS"
if [ -d "/etc/letsencrypt/live/$FRONT" ] && command -v certbot >/dev/null; then
  certbot --nginx --cert-name "$FRONT" -d "$FRONT" ${API:+-d "$API"} --reinstall --redirect -n >/dev/null 2>&1 \
    && ok "certificat réinstallé, HTTP → HTTPS" \
    || warn "certbot n'a pas pu réinstaller : lancez  certbot --nginx -d $FRONT ${API:+-d $API}"
elif command -v certbot >/dev/null; then
  warn "aucun certificat pour $FRONT : lancez  certbot --nginx -d $FRONT ${API:+-d $API}  (HTTPS indispensable : le jeton circule en clair sinon)"
else
  warn "certbot absent : apt install certbot python3-certbot-nginx  puis  certbot --nginx -d $FRONT"
fi

# ──────────────────────────────────────────────────────────────────────────────
step "4/5 PM2"
command -v pm2 >/dev/null || die "pm2 absent (npm i -g pm2)."
if [ $NEXT = 1 ] && [ -f ecosystem.config.cjs ]; then
  [ -d frontend/.next ] || { warn "frontend non compilé : build en cours…"; (cd frontend && npm install --legacy-peer-deps && npm run build) >/dev/null; }
  pm2 startOrReload ecosystem.config.cjs --update-env >/dev/null
  ok "backend + frontend Next (re)démarrés"
else
  if pm2 describe recrutement >/dev/null 2>&1; then pm2 restart recrutement --update-env >/dev/null; else pm2 start backend/server.js --name recrutement --update-env >/dev/null; fi
  ok "backend redémarré avec le nouveau .env"
fi
pm2 save >/dev/null; pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true
ok "démarrage automatique au reboot"

# ──────────────────────────────────────────────────────────────────────────────
step "5/5 Contrôles"
sleep 4
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code http://127.0.0.1:5002/api/offres)" = 200 ] && ok "API répond (/api/offres → 200)" || warn "API ne répond pas : pm2 logs recrutement --lines 50"
[ "$(code -X POST -H 'Content-Type: application/json' -d '{"email":"x@x.x","mdp":"x"}' http://127.0.0.1:5002/api/users/login)" = 401 ] && ok "login répond (mauvais mot de passe → 401)" || warn "login : réponse inattendue"
[ "$(code -X POST http://127.0.0.1:5002/api/upload)" = 401 ] && ok "téléversement anonyme refusé (401)" || warn "POST /api/upload sans compte n'est pas refusé : le code à jour est-il déployé ?"
[ $NEXT = 1 ] && { [ "$(code http://127.0.0.1:3000/)" = 200 ] && ok "frontend Next répond (3000 → 200)" || warn "frontend Next ne répond pas : pm2 logs recrutement-front --lines 50"; }

echo -e "\n\033[1mTerminé.\033[0m Sauvegardes : $BK"
echo "Retour arrière nginx :  cp $BK/nginx-site.bak $SITE && nginx -t && systemctl reload nginx"
[ -f "$BK/mongo.archive.gz" ] && echo "Restauration base    :  mongorestore --uri=\"\$MONGO_URI\" --archive=$BK/mongo.archive.gz --gzip --drop"
