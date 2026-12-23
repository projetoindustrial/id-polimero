/* Service worker: cache offline com rede primeiro (o cache serve sem conexão).
 * Mude VERSION ao alterar a lista de arquivos; com conexão, mudanças de conteúdo aparecem na hora. */
const VERSION = "ftir-pwa-v0.5.13-rede-primeiro";
const FILES = ["./", "index.html", "app.js", "ftir_core.js", "espectro.js", "preprocess_grade.js", "preprocess_receitaA.js", "online.js", "lib.json", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png",
  "demo/pet.sample.csv", "demo/pet.bg.csv", "demo/pet.bg2.csv", "demo/fibra_poliamida.sample.csv", "demo/fibra_poliamida.bg.csv", "demo/fibra_poliamida.bg2.csv", "demo/pet.espectro.csv"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const rq = e.request; if (rq.method !== "GET" || new URL(rq.url).origin !== self.location.origin) return;
  // rede primeiro: a versão nova aparece já na primeira abertura; o cache só serve sem conexão
  e.respondWith(fetch(rq).then((r) => { if (r && r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(rq, cp)); } return r; })
    .catch(() => caches.match(rq).then((hit) => hit || new Response("offline", { status: 503 }))));
});
