// Affiche les notifications du train suivi et rouvre le site quand on les touche
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
// Vue 3D et dessins des rames : gardés sur le téléphone après la première ouverture, puis vérifiés en arrière-plan
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method != 'GET' || u.origin != location.origin || !/\/(3d|rames)\//.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open('wagon-3d'), vieux = await c.match(e.request);
    const neuf = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) { for (const k of await c.keys()) if (k.url != e.request.url && new URL(k.url).pathname == u.pathname) await c.delete(k); await c.put(e.request, r.clone()); } return r; });
    if (!vieux) return neuf;
    e.waitUntil(neuf.catch(() => {}));
    return vieux;
  })());
});
