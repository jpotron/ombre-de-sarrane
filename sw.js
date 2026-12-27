// Jeu disponible hors ligne. Le code (page, moteur/) : réseau d'abord, copie gardée pour jouer sans Internet. Personnages, sons, matières (donnees/) : copie locale d'abord.
// À chaque publication : changer VERSION ici ET data-version, data-date dans outils/shell.html (la même valeur), puis node outils/assembler.mjs ; LOURD seulement si un fichier déjà existant de donnees/ change.
const VERSION = 'sarrane-v9', LOURD = 'sarrane-lourd-2';
const JEU = ['./', 'index.html', 'manifest.webmanifest', 'icones/icone-192.png', ...['gpu', 'ecran', 'nuanceurs', 'ombres', 'maths', 'cadence', 'puce', 'majour'].map(n => `moteur/${n}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(JEU.map(f => new Request(f, { cache:'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sarrane-') && x !== VERSION && x !== LOURD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const lourd = u.pathname.includes('/donnees/'), page = r.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(lourd ? LOURD : VERSION);
    if (lourd) { const d = await c.match(u.pathname); if (d) return d; }
    try { const p = await (lourd ? fetch(r) : fetch(page ? r.url : r, { cache:'no-cache' })); if (p.status === 200) e.waitUntil(c.put(lourd ? u.pathname : r, p.clone()).catch(() => {})); return p; }
    catch (x) { const d = await c.match(r, { ignoreSearch:true }) || (page ? await c.match('./') : null); if (d) return d; throw x; }
  })());
});
