const V = "eda-2.52";
const AS = "eda-assets";   // arquivos a-*.webp/mp3 têm o nome ligado ao conteúdo: nunca mudam, ficam guardados entre versões
const ARQ = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./baja.html"];
const ehAsset = u => /\/a-[0-9a-f]{10}\.[a-z0-9]+$/.test(new URL(u).pathname);
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== AS).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(baixarTudo)); });
// baixa em segundo plano os arquivos que ainda não estão guardados (o jogo funciona offline depois) e apaga os que saíram da lista
async function baixarTudo() {
  try {
    const lista = await (await fetch("./assets.json", { cache: "no-cache" })).json();
    const c = await caches.open(AS);
    const tem = (await c.keys()).map(r => new URL(r.url).pathname.split("/").pop());
    for (const k of tem) if (!lista.includes(k)) await c.delete("./" + k);
    for (const nome of lista) { if (tem.includes(nome)) continue; try { const r = await fetch("./" + nome); if (r.ok) await c.put("./" + nome, r); } catch (e) { return; } }
  } catch (e) {}
}
// abre do cache (funciona offline); arquivos do jogo comuns atualizam em segundo plano; os a-* nunca mudam
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (ehAsset(e.request.url)) {
    e.respondWith(caches.open(AS).then(c => c.match(e.request.url).then(r => r || fetch(e.request).then(n => { if (n && n.ok) c.put(e.request.url, n.clone()); return n; }))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(c => {
    const rede = fetch(e.request).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(V).then(ch => ch.put(e.request, cp)); } return r; }).catch(() => c);
    return c || rede;
  }));
});
