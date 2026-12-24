/* Réseau d'abord (3 s max), sinon la copie du téléphone : les mises à jour
   arrivent dès l'ouverture, et tout marche hors ligne. */
const CACHE = "california2026-91d637eac5";
const TILES = "california2026-tuiles", MAX_TILES = 500;
const SHELL = ["./","./index.html","./manifest.json","./css/app.css","./verrou.js","./app.enc","./icons/icon-180.png","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u,{cache:"reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("california2026-") && k !== CACHE && k !== TILES).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if(url.hostname === "tile.openstreetmap.org"){ e.respondWith(tile(e.request)); return; }
  if(e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, {cache:"no-cache"}).then(r => { if(r.ok) cache.put(e.request, r.clone()); return r; });
    net.catch(()=>{});
    const hit = await cache.match(e.request, {ignoreSearch:true});
    if(!hit) return net.catch(() => cache.match("./index.html"));
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
  })());
});
/* Fond de carte : on garde seulement les tuiles déjà regardées */
async function tile(req){
  const c = await caches.open(TILES), hit = await c.match(req.url); if(hit) return hit;
  const r = await fetch(req); if(r.ok){ await c.put(req.url, r.clone()); const ks = await c.keys(); if(ks.length > MAX_TILES) await Promise.all(ks.slice(0, ks.length - MAX_TILES).map(k => c.delete(k))); }
  return r;
}
