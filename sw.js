/* Red primero y copia guardada después: siempre se ve la última versión, y abre sin internet */
/* Al cambiar la app, subí V acá y en los ?v= de index.html, así nadie mezcla archivos viejos y nuevos */
const V = 4, C = "tuki-v" + V, FILES = ["./", "index.html", "config.js?v=" + V, "manifest.webmanifest", "css/tuki.css?v=" + V, ...["base", "sync", "art", "ics", "forms", "views-agenda", "views-facu", "views-personal", "app"].map(f => `js/${f}.js?v=${V}`), "icons/icon-192.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("tuki-") && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), own = u.origin === location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== "GET" || !(own || font)) return;
  const net = () => fetch(e.request, own ? { cache: "no-cache" } : {}).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(font ? caches.match(e.request).then(r => r || net()) : net().catch(async () => (await caches.match(e.request)) || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: "window" }).then(w => w[0] ? w[0].focus() : clients.openWindow("./"))); });
