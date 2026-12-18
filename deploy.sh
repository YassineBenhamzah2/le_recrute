#!/bin/bash
# ==============================================================================
# SCRIPT DE DÉPLOIEMENT AUTOMATISÉ — RECRUTEMENT CCP / PORTAIL NATIONAL RH
# ==============================================================================
set -e

echo "🚀 [1/5] Début du déploiement..."
echo "📂 Répertoire actuel : $(pwd)"

# 1. Vérification des prérequis
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé sur le serveur."
    exit 1
fi

# 1 bis. Secret JWT : sans lui le backend refuse de démarrer. On arrête AVANT de toucher
# au site en ligne, pour que la version actuelle reste servie.
if ! grep -qsE '^JWT_SECRET=.{16,}' .env backend/.env; then
    echo "❌ JWT_SECRET manquant (ou < 16 caractères) dans $(pwd)/.env — déploiement arrêté, le site actuel reste en ligne."
    echo "   Lancez une fois : sudo bash scripts/vps-fix-rapide.sh"
    exit 1
fi

# 2. Mise à jour des dépendances backend
echo "📦 [2/5] Installation des dépendances Backend..."
npm install --production=false

# 3. Installation et Build du Frontend
cd frontend
npm install --legacy-peer-deps
if [ -f next.config.ts ]; then
    # Next.js exporté en fichiers statiques, puis mis à la place de frontend/build : c'est le
    # dossier que nginx sert déjà (try_files … /index.html), donc aucun changement nginx ni sudo.
    echo "⚛️ [3/5] Compilation du Frontend Next.js (site statique)..."
    npm run build:static
    rm -rf build.new build.old
    cp -a out build.new
    if [ -d build ]; then mv build build.old; fi
    mv build.new build
    # Un navigateur qui a gardé une ancienne page en cache demande encore ses anciens fichiers
    # _next/static : on les garde, sinon cette page s'afficherait cassée.
    if [ -d build.old/_next/static ]; then cp -an build.old/_next/static/. build/_next/static/ 2>/dev/null || true; fi
    echo "✅ Nouveau site en place dans frontend/build (version précédente : frontend/build.old)."
else
    echo "⚛️ [3/5] Compilation du Frontend React..."
    npm run build
fi
cd ..

# 4. Redémarrage de l'application via PM2 ou Docker
echo "🔄 [4/5] Redémarrage des services..."
if command -v pm2 &> /dev/null && [ -f ecosystem.config.cjs ] && [ -f frontend/next.config.ts ]; then
    # Le site est statique (servi par nginx) : seul le backend tourne sous PM2.
    pm2 delete recrutement-front >/dev/null 2>&1 || true
    pm2 startOrReload ecosystem.config.cjs --update-env
    pm2 save
    echo "✅ Backend redémarré sous PM2."
elif command -v pm2 &> /dev/null; then
    if pm2 list | grep -q "recrutement"; then
        pm2 restart recrutement --update-env
    else
        pm2 start backend/server.js --name "recrutement" --update-env
    fi
    pm2 save
    echo "✅ Application redémarrée avec succès sous PM2."
elif command -v docker &> /dev/null && [ -f "docker-compose.yml" ]; then
    docker compose up -d --build
    echo "✅ Conteneurs Docker reconstruits et relancés."
else
    echo "⚠️ Ni PM2 ni Docker détecté. Veuillez démarrer l'application avec : node backend/server.js"
fi

# 5. Terminé
echo "🎉 [5/5] Déploiement terminé avec succès sur le VPS !"
