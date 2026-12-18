// PM2 : le processus du portail sur le VPS.
//   recrutement → API Express (127.0.0.1:5002), lit .env à la racine
// Le site (Next.js exporté en fichiers statiques dans frontend/build) est servi directement par nginx.
module.exports = {
  apps: [
    {
      name: 'recrutement',
      script: 'backend/server.js',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '600M',
    },
  ],
};
