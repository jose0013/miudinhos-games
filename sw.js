// Permite instalar o site no celular. Sempre busca a versão mais nova na internet;
// sem internet, mostra a última tela guardada.
const CACHE = "miudinhos-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// guarda só a versão atual de cada arquivo (o ?v= muda a cada publicação)
async function keep(req, res) {
  const c = await caches.open(CACHE), path = new URL(req.url).pathname;
  await Promise.all((await c.keys()).filter((k) => new URL(k.url).pathname === path && k.url !== req.url).map((k) => c.delete(k)));
  await c.put(req, res);
}
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  // "_" é a pergunta "qual a versão publicada?": vai direto para a internet
  if (req.method !== "GET" || url.origin !== location.origin || url.searchParams.has("_")) return;
  // a página em si é sempre conferida no servidor; sem isso o navegador podia abrir a de até 10 minutos atrás
  const net = () => (req.mode === "navigate" ? fetch(req, { cache: "no-cache" }) : fetch(req)).then((res) => { if (res.ok) e.waitUntil(keep(req, res.clone()).catch(() => {})); return res; });
  // a biblioteca fixa (vendor/) tem a versão no nome: nunca muda, abre direto do aparelho
  if (url.pathname.includes("/vendor/")) { e.respondWith(caches.match(req).then((r) => r || net())); return; }
  e.respondWith(net().catch(() => caches.match(req).then((r) => r || caches.match(req, { ignoreSearch: true })).then((r) => r || caches.match("./"))));
});
