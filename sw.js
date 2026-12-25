// Jeu disponible hors ligne. Changer JEU à chaque mise à jour ; LOURD seulement si donnees/ change.
const JEU = 'sarrane-jeu-3', LOURD = 'sarrane-lourd-2';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'icones/icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(JEU).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache:'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sarrane-') && x !== JEU && x !== LOURD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const lourd = u.pathname.includes('/donnees/');
  e.respondWith((async () => {
    const c = await caches.open(lourd ? LOURD : JEU);
    if (lourd) { const d = await c.match(u.pathname); if (d) return d; }
    try { const r = await fetch(e.request); if (r.status === 200) e.waitUntil(c.put(lourd ? u.pathname : e.request, r.clone()).catch(() => {})); return r; }
    catch (x) { const d = await c.match(e.request, { ignoreSearch:true }) || (e.request.mode === 'navigate' ? await c.match('./') : null); if (d) return d; throw x; }
  })());
});
