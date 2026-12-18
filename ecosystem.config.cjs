// PM2 : les deux processus du portail sur le VPS.
//   recrutement        → API Express  (127.0.0.1:5002), lit .env à la racine
//   recrutement-front  → Next.js      (127.0.0.1:3000), relaie /api et /uploads vers l'API
module.exports = {
  apps: [
    {
      name: 'recrutement',
      script: 'backend/server.js',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '600M',
    },
    {
      name: 'recrutement-front',
      cwd: 'frontend',
      script: 'npm',
      args: 'run start',
      env: { NODE_ENV: 'production', BACKEND_URL: 'http://127.0.0.1:5002' },
      max_memory_restart: '700M',
    },
  ],
};
