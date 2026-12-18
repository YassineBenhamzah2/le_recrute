// Après `NEXT_STATIC_EXPORT=1 next build` : prépare out/ pour nginx (try_files $uri $uri/ /index.html).
// nginx renvoie /index.html pour toute adresse sans fichier ; on y met un petit chargeur qui
// affiche la bonne page : l'accueil, le gabarit « _ » d'une page à identifiant, ou la 404.
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] || 'out');
const HOME = '_accueil.html';
if (!fs.existsSync(path.join(out, 'index.html'))) throw new Error(`${out}/index.html introuvable : lancer d'abord l'export`);
fs.renameSync(path.join(out, 'index.html'), path.join(out, HOME));

// Gabarits : tout index.html dont le chemin contient un segment « _ ».
const routes = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '_next') walk(p); continue; }
    if (e.name !== 'index.html') continue;
    const rel = path.relative(out, path.dirname(p)).split(path.sep);
    if (!rel.includes('_')) continue;
    const re = '^/' + rel.map((s) => (s === '_' ? '[^/]+' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('/') + '/?$';
    routes.push([re, '/' + rel.join('/') + '/index.html']);
  }
})(out);
routes.sort((a, b) => b[0].length - a[0].length);

const shell = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recruteo</title><meta name="robots" content="noindex"><script>
(function () {
  var R = ${JSON.stringify(routes)};
  var p = location.pathname, t = p === '/' || p === '/index.html' ? '/${HOME}' : '/404.html';
  for (var i = 0; i < R.length; i++) if (new RegExp(R[i][0]).test(p)) { t = R[i][1]; break; }
  fetch(t, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (h) {
    document.open(); document.write(h); document.close();
  }).catch(function () { document.body.textContent = 'Chargement impossible. Actualisez la page.'; });
})();
</script></head><body></body></html>
`;
fs.writeFileSync(path.join(out, 'index.html'), shell);
console.log(`static-shell : ${routes.length} gabarits, accueil → /${HOME}`);
for (const [re, f] of routes) console.log(`  ${re}  →  ${f}`);
