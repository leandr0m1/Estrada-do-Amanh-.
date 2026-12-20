const V = "eda-1.64";
const ARQ = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// abre do cache (funciona offline); se estiver online, atualiza em segundo plano para a próxima abertura
// só mexe nos arquivos do próprio jogo: pedidos ao servidor online (Firebase) passam direto, sem cache
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(c => {
    const rede = fetch(e.request).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(V).then(ch => ch.put(e.request, cp)); } return r; }).catch(() => c);
    return c || rede;
  }));
});
