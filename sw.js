// Affiche les notifications du train suivi et rouvre le site quand on les touche
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const u = e.notification.data?.url; if (l[0]) { if (u && l[0].navigate) l[0].navigate(u).catch(() => {}); return l[0].focus(); } return self.clients.openWindow(u || './'); }));
});
// Dessins des rames, polices et dessins de la carte (carte.js) : gardés sur le téléphone après la première ouverture, puis vérifiés en arrière-plan
// Page et petites données : le réseau d'abord, la mémoire s'il ne répond pas
const secours = async (req, cle, nom, ms) => {
  const c = await caches.open(nom);
  const net = fetch(req).then(async r => { if (r.ok) await c.put(cle, r.clone()); return r; });
  const vieux = await c.match(cle);
  if (!vieux) return net;
  return Promise.race([net.catch(() => vieux), new Promise(ok => setTimeout(() => ok(vieux), ms))]);
};
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method != 'GET') return;
  if (e.request.mode == 'navigate' && u.origin == location.origin) return e.respondWith(secours(e.request, u.origin + u.pathname, 'wagon-page', 5000));
  if (/\/donnees\/(noms|marques)\.json$/.test(u.pathname)) return e.respondWith(secours(e.request, u.origin + u.pathname, 'wagon-page', 5000));
  if (u.origin != location.origin || !/\/(rames|polices|img)\/|\/carte\.js$/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open('wagon-3d'), vieux = await c.match(e.request);
    const neuf = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) { for (const k of await c.keys()) if (k.url != e.request.url && new URL(k.url).pathname == u.pathname) await c.delete(k); await c.put(e.request, r.clone()); } return r; });
    if (!vieux) return neuf;
    e.waitUntil(neuf.catch(() => {}));
    return vieux;
  })());
});
// alertes envoyées par le serveur pour le train suivi (même site fermé)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Wagon', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Wagon', { body: d.body || '', tag: d.tag || 'trajet', renotify: true, icon: 'img/icon-192.png', badge: 'img/icon-192.png', data: { url: d.url || './' } }));
});
