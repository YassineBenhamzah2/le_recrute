#!/usr/bin/env bash
[ "$(id -u)" = 0 ] || { echo "ERREUR: lancer en root (sudo)"; exit 1; }
cd /var/www/recrutement-ccp 2>/dev/null || cd /var/www/ehc_website/recrutement-ccp || { echo "ERREUR: dossier de l'application introuvable"; exit 1; }
echo "Application : $(pwd)"

# 1. Secret JWT : le backend lit .env puis backend/.env ; on garde un secret existant où qu'il soit
touch .env; cp .env .env.bak; [ -f backend/.env ] && cp backend/.env backend/.env.bak
sed -i -e '$a\' .env
if grep -qsE '^JWT_SECRET=.{16,}' .env backend/.env; then
  echo "OK JWT_SECRET deja present ($(grep -lsE '^JWT_SECRET=.{16,}' .env backend/.env | head -1)) : conserve"
else
  sed -i '/^JWT_SECRET=/d' .env; [ -f backend/.env ] && sed -i '/^JWT_SECRET=/d' backend/.env
  echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env
  echo "OK JWT_SECRET genere dans .env (les utilisateurs se reconnecteront une fois)"
fi
grep -q '^NODE_ENV=' .env && sed -i 's/^NODE_ENV=.*/NODE_ENV=production/' .env || echo "NODE_ENV=production" >> .env
chmod 600 .env; [ -f backend/.env ] && chmod 600 backend/.env

# 2. PM2 (aussi s'il est installé via nvm, hors du PATH de sudo)
#    SKIP_PM2=1 : appelé par le pipeline CD, c'est deploy.sh qui redémarre les processus
PM2=$(command -v pm2 || ls /root/.nvm/versions/node/*/bin/pm2 /home/*/.nvm/versions/node/*/bin/pm2 2>/dev/null | head -1)
[ -n "$PM2" ] && export PATH="$(dirname "$PM2"):$PATH"
if [ "${SKIP_PM2:-0}" = 1 ]; then :
elif [ -z "$PM2" ]; then echo "ERREUR: pm2 introuvable : redemarrez le backend a la main"
elif "$PM2" describe recrutement >/dev/null 2>&1; then
  "$PM2" restart recrutement --update-env >/dev/null && "$PM2" save >/dev/null && echo "OK backend redemarre (pm2 recrutement)"
else echo "ERREUR: pas de process pm2 'recrutement' pour root. Process existants :"; "$PM2" list; fi

# 3. nginx
F=$(grep -lsE ':5002' /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf | head -1); F=$(readlink -f "$F" 2>/dev/null)
[ -f "$F" ] || { echo "ERREUR: config nginx du site introuvable"; exit 1; }
cp "$F" /root/nginx-recrutement.bak
echo 'limit_req_zone $binary_remote_addr zone=recrut_login:10m rate=5r/m;' > /etc/nginx/conf.d/recrutement-limit.conf
grep -q recrut_login "$F" || sed -i '0,/location \/api\/\? *{/s//location = \/api\/users\/login { limit_req zone=recrut_login burst=10 nodelay; limit_req_status 429; proxy_pass http:\/\/127.0.0.1:5002; proxy_set_header Host $host; proxy_set_header X-Real-IP $remote_addr; }\n    &/' "$F"
# ^~ : /uploads/*.png ne doit pas tomber dans le bloc de cache des images statiques
grep -q no-referrer "$F" || sed -i '0,/location \/uploads\/\? *{/s//location ^~ \/uploads\/ { access_log off; add_header Referrer-Policy "no-referrer" always;/' "$F"
# Frontend Next.js : quand il est compilé ET que Recruteo répond sur :3000 (quel que soit l'utilisateur pm2),
# nginx lui passe le site
# (au lieu de l'ancien build React statique). Avant cela, rien ne change : pas de 502 pendant le build.
if [ -f frontend/next.config.ts ] && [ -d frontend/.next ] && curl -s --max-time 5 http://127.0.0.1:3000/ | grep -qiE 'ritia|recruteo' && grep -q 'try_files' "$F"; then
  perl -0pi -e 's/location \/ \{\s*try_files[^}]*\}/location \/ { proxy_pass http:\/\/127.0.0.1:3000; proxy_http_version 1.1; proxy_set_header Host \$host; proxy_set_header X-Real-IP \$remote_addr; proxy_set_header X-Forwarded-Proto \$scheme; proxy_set_header Upgrade \$http_upgrade; proxy_set_header Connection "upgrade"; }/g; s/\n[ \t]*location ~\* \\\.\(js\|css[^}]*\}//g' "$F"
  echo "OK site servi par Next.js (port 3000) au lieu de frontend/build"
fi
grep -q recrut_login "$F" || echo "ATTENTION: bloc 'location /api/' non trouve : limite de login non ajoutee"
grep -q no-referrer "$F" || echo "ATTENTION: bloc 'location /uploads/' non trouve : protection /uploads non ajoutee"
reload() { systemctl reload nginx 2>/dev/null || nginx -s reload 2>/dev/null; }
if nginx -t 2>/dev/null && reload; then echo "OK nginx recharge ($F)"
else
  nginx -t 2>&1 | tail -3
  cp /root/nginx-recrutement.bak "$F"; rm -f /etc/nginx/conf.d/recrutement-limit.conf; reload
  echo "ERREUR nginx : ancienne config remise, rien n'a change"; exit 1
fi

# 4. Test : 15 mauvais logins (HTTPS si le site redirige)
sleep 3
H=$(grep -m1 -oP 'server_name\s+\K[^ ;]+' "$F")
U="http://$H/api/users/login"; R="--resolve $H:80:127.0.0.1"
c=$(curl -s -o /dev/null -w '%{http_code}' $R -X POST "$U")
case $c in 301|302|307|308) U="https://$H/api/users/login"; R="-k --resolve $H:443:127.0.0.1";; esac
echo -n "Test login sur $H (attendu : 401 puis 429) : "
for i in $(seq 15); do curl -s -o /dev/null -w '%{http_code} ' $R -X POST -H 'Content-Type: application/json' -d '{"email":"x@x.x","mdp":"x"}' "$U"; done; echo
