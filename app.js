import { CONFIG } from "./config.js";
import { createStore } from "./store.js";
import { hasRawg, searchGames, gameDetails } from "./rawg.js";

/* ================= constantes ================= */
const STATUS = {
  jogando: { label: "Jogando" },
  zerado: { label: "Zerado" },
  pausado: { label: "Pausado" },
  largado: { label: "Abandonado" },
  quero: { label: "Quero jogar" },
  comprar: { label: "Quero comprar" },
};
// as três notas de cada jogo; a nota final é a média delas
const CATS = [["rating_story", "História", "Hist"], ["rating_gameplay", "Gameplay", "Gplay"], ["rating_graphics", "Gráficos", "Gráf"]];
const PLATFORM_OPTS = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "Celular"];
const EMOJIS = ["🎮", "🐉", "🦊", "👾", "🍄", "🐸", "🤖", "🧙", "🐱", "🐼", "👻", "🔥", "⚡", "🌵", "🍕", "🦖", "🐙", "🦄", "💀", "🥷"];
const COLORS = ["#a78bfa", "#40bcf4", "#ff8000", "#f43f5e", "#a78bfa", "#facc15", "#ec4899", "#22d3ee"];
const ICON = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="7" r="3"/><path d="M22 19c0-3-2-4.5-4.5-4.8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="16" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="8" cy="16" r="1.3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  feed: '<path d="M4 5h16M4 12h16M4 19h10"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  pad: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-3.9 3.2l-1.3 6.6A3 3 0 0 0 4.4 18.4c.9 0 1.7-.4 2.3-1.1L8.5 15h7l1.8 2.3c.6.7 1.4 1.1 2.3 1.1a3 3 0 0 0 2.9-3.6l-1.3-6.6A4 4 0 0 0 17.3 5z"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6"/>',
  crown: '<path d="m3 7 4.5 4L12 4l4.5 7L21 7l-2 11H5z"/>',
  dots: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
};
const icon = (n, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ================= estado ================= */
let store;
let S = { me: null, members: [], games: [], entries: [], comments: [], steam_library: [], entry_likes: [], entry_comments: [], entry_reactions: [] };
const ui = { q: "", genre: "", sort: "media", mine: "", shelf: "jogando", drawPeople: null, drawMode: "algum", drawResult: null, descOpen: false, rankCat: "rating", listTab: "desejados", libAll: false,
  libScope: "grupo", libStatus: "", platform: "", year: "", feedTab: "", feedLimit: 20, openThreads: new Set(),
  rankTab: "jogos", rankMetric: "zerados", statsTab: "geral", homeRange: "6", profTab: "zerado", gameTab: "avaliacoes", rankQ: "", rankSel: null, libLimit: 30, reactPick: null, cmpA: null, cmpB: null, addAs: "", draft: null, statsYear: String(new Date().getFullYear()) };
const $top = document.getElementById("top");
const $main = document.getElementById("main");
const $modal = document.getElementById("modal");

/* ================= utilidades ================= */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => (n == null || isNaN(n) ? "–" : (Math.round(n * 10) / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#00e054");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const arr = (v) => (Array.isArray(v) ? v : []);
// imagem de fundo num atributo style, com o endereço protegido
const bgVar = (u, prop = "--bg") => { const v = /^data:image\//.test(u || "") ? safeImg(u) : safeUrl(u) && encodeURI(safeUrl(u)); return v ? `${prop}:url(&quot;${esc(v)}&quot;)` : ""; };
const fmtInt = (n) => (n == null ? "–" : String(Math.round(+n * 10) / 10).replace(".", ","));
const fmtDate = (d) => (d ? new Date(String(d).slice(0, 10) + "T12:00").toLocaleDateString("pt-BR") : "");
const todayISO = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const year = (g) => (g.released ? String(g.released).slice(0, 4) : "");
const member = (id) => S.members.find((m) => m.id === id) || { id, name: "Ex-membro", emoji: "👻", color: "#666666" };
const gameById = (id) => S.games.find((g) => g.id === id);
const entriesOf = (gid) => S.entries.filter((e) => e.game_id === gid);
const entriesBy = (uid) => S.entries.filter((e) => e.user_id === uid);
const myEntry = (gid) => S.entries.find((e) => e.game_id === gid && e.user_id === S.me.id);
const rated = (gid) => entriesOf(gid).filter((e) => e.rating != null);
const gameAvg = (gid) => avg(rated(gid).map((e) => +e.rating));
/* ---- Steam ---- */
const steamId = (g) => g?.steam_appid || +(String(g?.cover_url || "").match(/\/apps\/(\d+)\//)?.[1] || 0) || null;
const steamImg = (appid, kind = "library_600x900") => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${kind}.jpg`;
const libOf = (uid) => S.steam_library.filter((l) => l.user_id === uid);
const libGame = (uid, appid) => (appid ? S.steam_library.find((l) => l.user_id === uid && l.appid === appid) : null);
const steamGame = (appid) => S.games.find((g) => steamId(g) === appid);
const hoursFmt = (min) => { const h = min / 60; return h >= 10 ? `${Math.round(h)} h` : h >= 1 ? `${fmt(h)} h` : `${Math.round(min)} min`; };
// preços da Steam: pedidos em lote depois de desenhar a página, guardados por 30 minutos
const priceCache = {}, pricePending = new Set();
let priceBusy = false;
function priceTag(appid, cls = "") {
  if (!appid || store?.mode !== "supabase") return "";
  const c = priceCache[appid];
  if (!c || Date.now() - c.t > 30 * 60e3) { pricePending.add(appid); return c?.p ? priceHtml(c.p, cls) : `<span class="price loading ${cls}">…</span>`; }
  return priceHtml(c.p, cls);
}
function priceHtml(p, cls) {
  if (!p || p.none || p.err) return "";
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: p.currency || "BRL" });
  return p.discount > 0
    ? `<span class="price sale ${cls}"><i>-${p.discount}%</i><s>${brl(p.initial)}</s><b>${esc(p.text || brl(p.final))}</b></span>`
    : `<span class="price ${cls}"><b>${esc(p.text || brl(p.final))}</b></span>`;
}
async function loadPendingPrices() {
  if (priceBusy || !pricePending.size) return;
  const ids = [...pricePending]; pricePending.clear(); priceBusy = true;
  try {
    const { prices } = await store.steam("prices", { appids: ids });
    ids.forEach((id) => { priceCache[id] = { t: Date.now(), p: prices?.[id] || { none: true } }; });
  } catch {
    ids.forEach((id) => { priceCache[id] = { t: Date.now(), p: { err: true } }; });
  }
  priceBusy = false;
  render();
}
const catAvg = (gid, key) => avg(entriesOf(gid).filter((e) => e[key] != null).map((e) => +e[key]));
// gêneros dos jogos que alguém jogou (jogando, zerado, largado ou com nota); uid = só de uma pessoa
function genreCounts(uid) {
  const c = {};
  S.entries.filter((e) => (!uid || e.user_id === uid) && (e.rating != null || +e.hours > 0 || ["jogando", "zerado", "pausado", "largado"].includes(e.status)))
    .forEach((e) => (gameById(e.game_id)?.genre || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((g) => { c[g] = (c[g] || 0) + 1; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
const spread = (gid) => { const r = rated(gid).map((e) => +e.rating); return r.length > 1 ? Math.max(...r) - Math.min(...r) : 0; };
const hue = (str) => { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (t) => t.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const byDate = (k) => (a, b) => String(b[k]).localeCompare(String(a[k]));
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : new Date(iso).toLocaleDateString("pt-BR");
};

/* ================= peças visuais ================= */
// Capa em pé (estilo pôster). Se a capa falhar, usa a arte do jogo; se tudo falhar, iniciais.
function poster(g, { cls = "", link = true, overlay = "" } = {}) {
  const h = hue(g.title);
  const cover = safeUrl(g.cover_url), bg = safeUrl(g.background_url);
  const src = cover || bg;
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" ${cover && bg ? `data-fb="${esc(bg)}"` : ""} onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.removeAttribute('data-fb')}else this.remove()">` : "";
  const inner = `<span class="poster-fb" style="background:linear-gradient(160deg,hsl(${h} 55% 38%),hsl(${(h + 50) % 360} 60% 16%))"><b>${esc(initials(g.title))}</b><small>${esc(g.title)}</small></span>${img}${overlay}`;
  return link
    ? `<a href="#/jogo/${g.id}" class="poster ${cls}" title="${esc(g.title)}">${inner}</a>`
    : `<span class="poster ${cls}">${inner}</span>`;
}
const safeImg = (u) => (/^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(u || "") ? u : safeUrl(u));
const avatar = (m, cls = "", dot = false) => `<span class="avatar ${cls}" style="--c:${safeColor(m.color)}" title="${esc(m.name)}">${safeImg(m.avatar_url) ? `<img src="${esc(safeImg(m.avatar_url))}" alt="">` : esc(m.emoji || "🎮")}${dot && typeof isOnline === "function" && isOnline(m.id) ? `<i class="on-dot"></i>` : ""}</span>`;
// capa do perfil: a enviada; senão a arte escolhida; senão a do jogo com a maior nota da pessoa
function memberBanner(m) {
  if (safeImg(m.cover_url)) return safeImg(m.cover_url);
  const chosen = gameById(m.banner_game);
  if (chosen?.background_url) return chosen.background_url;
  const best = entriesBy(m.id).filter((e) => e.rating != null).sort((a, b) => b.rating - a.rating || (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0)).map((e) => gameById(e.game_id)).find((g) => g?.background_url);
  const top = libOf(m.id).slice().sort((a, b) => b.playtime - a.playtime)[0];
  return best?.background_url || (top ? steamImg(top.appid, "library_hero") : "") || entriesBy(m.id).map((e) => gameById(e.game_id)).find((g) => g?.background_url)?.background_url || "";
}
const memberLink = (m) => `<a href="#/membro/${m.id}" class="mlink">${esc(m.name)}</a>`;
// Estrelas: nota 0–10 vira 0–5 estrelas (cada meia estrela = 1 ponto)
const stars = (r, cls = "") => (r == null ? "" : `<span class="stars ${cls}" style="--p:${Math.max(0, Math.min(10, +r)) * 10}%" role="img" aria-label="${fmt(+r)} de 10"></span>`);
const scoreClass = (r) => (r == null ? "" : r >= 8.5 ? "top" : r >= 7 ? "good" : r >= 5 ? "mid" : "low");
const score = (r, cls = "") => `<span class="score ${scoreClass(r)} ${cls}">${fmt(r)}</span>`;
const empty = (msg) => `<p class="empty">${msg}</p>`;
// tela vazia caprichada: ícone, título, texto e botões
function emptyCTA(iconName, title, text, steam = true) {
  const canSteam = steam && store?.mode === "supabase";
  const hasLib = S.me && libOf(S.me.id).length;
  return `<div class="ecta">${icon(iconName)}<h3>${title}</h3><p class="muted">${text}</p><div class="row">
    ${canSteam ? (hasLib ? `<button class="btn primary grad" data-action="sync-steam">${icon("grid")} Trazer meus ${libOf(S.me.id).filter((l) => l.playtime >= 30).length} jogos da Steam</button>` : `<a class="btn primary grad" href="#/perfil">${icon("grid")} Importar minha Steam</a>`) : ""}
    <button class="btn ghost" data-action="open-add">${icon("plus")} Adicionar um jogo</button></div></div>`;
}
const gameLink = (gid) => { const g = gameById(gid); return g ? `<a href="#/jogo/${g.id}" class="glink">${esc(g.title)}</a>` : "um jogo"; };
function metaBadge(m) {
  if (!m) return "";
  const c = m >= 75 ? "mc-good" : m >= 50 ? "mc-mid" : "mc-bad";
  return `<span class="metacritic ${c}" title="Nota da crítica (Metacritic)">${m}</span>`;
}

function toast(msg) {
  document.querySelectorAll(".toast").forEach((x) => x.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2800);
}

/* ================= conquistas ================= */
function achievements(uid) {
  const es = entriesBy(uid);
  const rs = es.filter((e) => e.rating != null);
  const zer = es.filter((e) => e.status === "zerado").length;
  const reviews = es.filter((e) => (e.review || "").trim()).length;
  const hours = memberHours(uid);
  const wants = es.filter((e) => e.status === "quero" || e.status === "comprar").length;
  const comments = S.comments.filter((c) => c.user_id === uid).length + S.entry_comments.filter((c) => c.user_id === uid).length;
  const goalTarget = +member(uid).year_goal || 12;
  const goalDone = es.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(String(new Date().getFullYear()))).length;
  const added = S.games.filter((g) => g.created_by === uid).length;
  const genres = new Set(es.flatMap((e) => (gameById(e.game_id)?.genre || "").split(",").map((x) => x.trim()).filter(Boolean)));
  const contra = rs.some((e) => { const r = rated(e.game_id); if (r.length < 3) return false; const others = avg(r.filter((x) => x.user_id !== uid).map((x) => +x.rating)); return Math.abs(+e.rating - others) >= 4; });
  const perfect = rs.filter((e) => +e.rating === 10).length;
  const list = [
    ["🎮", "Primeiro play", "Deu a primeira nota", rs.length, 1],
    ["🏆", "Zerador", "Zerou 5 jogos", zer, 5],
    ["👑", "Lenda", "Zerou 20 jogos", zer, 20],
    ["✍️", "Crítico", "Escreveu 5 reviews", reviews, 5],
    ["⏳", "Sem vida social", "100 horas jogadas", Math.round(hours), 100],
    ["💀", "Viciado de verdade", "500 horas jogadas", Math.round(hours), 500],
    ["🔥", "Do contra", "Deu uma nota 4 pontos longe da média do grupo", contra ? 1 : 0, 1],
    ["⭐", "Sonhador", "10 jogos na lista de desejos", wants, 10],
    ["💬", "Tagarela", "10 comentários", comments, 10],
    ["🧭", "Explorador", "Jogou 6 gêneros diferentes", genres.size, 6],
    ["📦", "Curador", "Adicionou 10 jogos", added, 10],
    ["💯", "Coração mole", "Deu nota 10 para 3 jogos", perfect, 3],
    ["🎯", "Meta batida", "Bateu a meta de zerados do ano", goalDone, goalTarget],
  ];
  return list.map(([i, n, d, cur, target]) => ({ icon: i, name: n, desc: d, cur, target, ok: cur >= target }));
}

/* ================= inicialização ================= */
async function boot() {
  document.title = CONFIG.groupName;
  document.documentElement.dataset.theme = CONFIG.theme || "roxo";
  try {
    store = await createStore();
  } catch (e) {
    $main.innerHTML = `<div class="center-box"><h2>Não consegui conectar</h2><p>${esc(e.message)}</p></div>`;
    return;
  }
  store.onAuthChange?.(() => start());
  window.addEventListener("hashchange", () => { closeSearch(); ui.gameTab = "avaliacoes"; ui.reactPick = null; if (!location.hash.startsWith("#/perfil")) ui.draft = null; render(); window.scrollTo(0, 0); });
  window.addEventListener("focus", () => { if (S.me && store.mode === "supabase") refresh(); });
  start();
}

async function start() {
  const me = await store.currentUser().catch((e) => ({ error: e.message }));
  $top.innerHTML = "";
  document.body.classList.remove("app");
  if (!me) return renderLogin();
  if (me.needsCode) return renderJoin(me.suggestedName);
  if (me.error) { $main.innerHTML = `<div class="center-box"><h2>Erro</h2><p>${esc(me.error)}</p></div>`; return; }
  S.me = me;
  renderTop();
  await refresh();
  maybeOnboarding();
}

async function refresh() {
  const data = await store.loadAll();
  S = { ...data, me: data.members.find((m) => m.id === S.me.id) || S.me };
  S.games.forEach((g) => { g.screenshots = arr(g.screenshots); g.stores = arr(g.stores); });
  updateTopMe();
  render();
}

async function act(fn, okMsg) {
  try {
    await fn();
    await refresh();
    if (okMsg) toast(okMsg);
  } catch (e) {
    toast("Erro: " + e.message);
  }
}

/* ================= login ================= */
const LOGIN_ART = "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_hero.jpg";
const loginShell = (inner) => `<div class="login2" style="${bgVar(LOGIN_ART)}"><div class="l2-card">
  <div class="l2-brand"><span class="brand-ico big">${icon("pad")}</span><h1>${esc(CONFIG.groupName)}</h1><span class="l2-sub">nosso clube de jogos</span></div>
  <p class="l2-tag">A rede social de jogos do nosso grupo.</p>
  <ul class="l2-feats">${[["pad", "Registre seus jogos"], ["star", "Avalie e escreva reviews"], ["users", "Compare com os amigos"], ["chart", "Veja rankings e estatísticas"], ["feed", "Acompanhe o que o grupo está jogando"]].map(([i, t]) => `<li>${icon(i)}<span>${t}</span></li>`).join("")}</ul>
  ${inner}</div></div>`;
const wordmark = () => { const [a, ...b] = CONFIG.groupName.split(" "); return `<span>${esc(a)}</span>${b.length ? `<em>${esc(b.join(" "))}</em>` : ""}`; };

async function renderLogin() {
  if (store.mode === "demo") {
    const opts = await store.loginOptions();
    $main.innerHTML = loginShell(`<div class="demo-note">Modo demonstração: os dados ficam salvos só neste navegador.</div>
      <span class="field-l">Quem é você?</span>
      <div class="who">${opts.map((m) => `<button class="who-btn" data-action="login-as" data-id="${m.id}">${avatar(m, "lg")}<span>${esc(m.name)}</span></button>`).join("")}</div>`);
  } else {
    $main.innerHTML = loginShell(`
      <button class="btn google-btn" data-action="google">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Entrar com Google
      </button>
      <details class="alt-login"><summary>Prefiro entrar por e-mail</summary>
        <form data-form="magic" class="stack"><label>Seu e-mail<input type="email" name="email" required placeholder="voce@email.com" autocomplete="email"></label><button class="btn primary">Receber link de acesso</button></form>
      </details>
      <p class="l2-note">${icon("target")} Clube privado: no primeiro acesso você precisa do código de convite.</p>`);
  }
}

function renderJoin(suggestedName) {
  $main.innerHTML = loginShell(`<h2 class="l2-h">Bem-vindo!</h2>
    <p class="muted">Digite o código de convite que o grupo te mandou. É só desta vez.</p>
    <form data-form="join" class="stack">
      <label>Código de convite<input name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Como quer ser chamado?<input name="name" required maxlength="30" value="${esc(suggestedName || "")}"></label>
      <button class="btn primary">Entrar no grupo</button>
    </form>
    <button class="linklike muted small" data-action="logout">Usar outra conta</button>`);
  $main.querySelector("input[name=code]").focus();
}

/* ================= topo e menu lateral ================= */
const NAV_EU = [["", "Meu painel", "home"], ["meus", "Meus jogos", "pad"], ["eu/stats", "Minhas estatísticas", "chart"]];
const NAV_GRUPO = [["grupo", "Painel do grupo", "users"], ["feed", "Feed", "feed"], ["biblioteca", "Biblioteca do grupo", "grid"], ["rankings", "Rankings", "trophy"], ["stats", "Estatísticas do grupo", "chart"], ["backlog", "Quero comprar", "cart"], ["desafios", "Desafios", "target"], ["retro", "Retrospectiva", "spark"]];
const NAV = [...NAV_EU, ...NAV_GRUPO, ["membros", "Amigos", "users"]];
const MOBILE_NAV = ["", "grupo", "feed", "membros", "mais"];
const LIB_STATUS = ["jogando", "zerado", "pausado", "largado", "quero", "comprar"];
let online = new Set();

function renderTop() {
  document.body.classList.add("app");
  $top.innerHTML = `
    <aside class="side">
      <a href="#/" class="brand"><span class="brand-ico">${icon("pad")}</span><span class="brand-txt"><b>${esc(CONFIG.groupName)}</b><small>nosso clube de jogos</small></span></a>
      <nav class="side-nav">
        <span class="side-sec s-eu">Eu</span>
        ${NAV_EU.map(([h, l, i]) => `<a href="#/${h}" data-nav="${h}" class="n-eu">${icon(i)}<span>${l}</span></a>`).join("")}
        <div id="side-lib" class="side-lib"></div>
        <span class="side-sec s-grupo">Grupo</span>
        ${NAV_GRUPO.map(([h, l, i]) => `<a href="#/${h}" data-nav="${h}" class="n-grupo">${icon(i)}<span>${l}</span></a>`).join("")}
        <span class="side-sec s-amigos"><a href="#/membros" data-nav="membros">Amigos</a></span>
        <div id="side-friends" class="side-friends"></div>
      </nav>
      <div class="side-foot">
        <div class="side-group" id="side-group"></div>
        <div class="side-motto">${icon("crown")}<span>Jogue mais.<br>Compare mais.<br>Continue junto.</span></div>
        <a href="#/membro/${S.me.id}" class="side-me" id="side-me"></a>
      </div>
    </aside>
    <header class="topbar">
      <a href="#/" class="top-logo brand"><span class="brand-ico">${icon("pad")}</span></a>
      <div class="gsearch">
        ${icon("search", "gs-ico")}
        <input id="gsearch" type="search" placeholder="Buscar jogos, amigos…" autocomplete="off" aria-label="Buscar jogos e amigos">
        <div id="gresults" class="gresults" hidden></div>
      </div>
      <div class="top-actions">
        <button class="icon-btn round accent" data-action="open-add" title="Adicionar jogo" aria-label="Adicionar jogo">${icon("plus")}</button>
        <div class="bell"><button class="icon-btn round bell-btn" data-action="bell" aria-label="Notificações">${icon("bell")}<span id="bell-n" class="bell-n" hidden></span></button><div id="bell-box" class="gresults bell-box" hidden></div></div>
        <a href="#/membro/${S.me.id}" class="me-link" id="me-link"></a>
      </div>
    </header>
    ${store.mode === "demo" ? `<div class="demo-bar">Modo demonstração · dados salvos só neste navegador · <button class="linklike" data-action="reset-demo">restaurar exemplo</button></div>` : ""}
    <nav class="bottom-nav">${MOBILE_NAV.map((h) => { const n = NAV.find((x) => x[0] === h) || ["mais", "Mais", "menu"]; return `<a href="#/${n[0]}" data-nav="${n[0]}">${icon(n[2])}<span>${n[1]}</span></a>`; }).join("")}</nav>`;
  store.trackPresence?.(S.me.id, (ids) => { online = new Set(ids); updateTopMe(); });
  updateTopMe();
}
const onlineCount = () => (store.mode === "supabase" ? online.size || 1 : S.members.length);
const isOnline = (uid) => (store.mode === "supabase" ? online.has(uid) : true);
function updateTopMe() {
  const el = document.getElementById("me-link");
  if (el && S.me) el.innerHTML = avatar(S.me, "md");
  const lib = document.getElementById("side-lib");
  if (lib && S.me) {
    const mine = entriesBy(S.me.id);
    lib.innerHTML = LIB_STATUS.map((k) => `<a href="#/meus/${k}" class="side-st"><i class="dot st-${k}"></i>${STATUS[k].label}<b>${mine.filter((e) => e.status === k).length}</b></a>`).join("");
  }
  const fr = document.getElementById("side-friends");
  if (fr && S.me) {
    const others = S.members.filter((m) => m.id !== S.me.id);
    fr.innerHTML = `<span class="online side-online"><i></i>${onlineCount()} ${onlineCount() === 1 ? "membro online" : "membros online"}</span>` + (others.length ? others.map((m) => `<a href="#/membro/${m.id}" data-nav="membro/${m.id}" class="side-friend">${avatar(m, "sm", true)}<span>${esc(m.name)}</span>${(() => { const e = entriesBy(m.id).filter((x) => x.status === "jogando").sort(byDate("updated_at"))[0]; return e ? `<small>${esc(gameById(e.game_id)?.title || "")}</small>` : ""; })()}</a>`).join("") : `<span class="muted small side-empty">Chame a galera com o código de convite.</span>`);
  }
  updateBell();
  const sm = document.getElementById("side-me");
  if (sm && S.me) sm.innerHTML = `${avatar(S.me, "md", true)}<span><b>${esc(S.me.name)}</b><small>ver meu perfil</small></span>${icon("dots")}`;
  const grp = document.getElementById("side-group");
  if (grp) grp.innerHTML = `<span class="side-title">Nosso grupo</span><div class="side-avatars">${S.members.slice(0, 6).map((m) => `<a href="#/membro/${m.id}">${avatar(m, "sm", true)}</a>`).join("")}</div><span class="online"><i></i>${onlineCount()} ${onlineCount() === 1 ? "membro online" : "membros online"}</span>`;
}

/* ================= busca de jogos ================= */
let searchTimer, searchCtrl;
function onSearchInput(q) {
  clearTimeout(searchTimer);
  searchCtrl?.abort();
  const box = document.getElementById("gresults");
  q = q.trim();
  if (q.length < 2) { box.hidden = true; return; }
  const local = S.games.filter((g) => g.title.toLowerCase().includes(q.toLowerCase())).slice(0, 4);
  const localHtml = local.length ? `<div class="gr-head">Na lista do grupo</div>${local.map((g) => `<a class="gr-item" href="#/jogo/${g.id}">${poster(g, { cls: "xs", link: false })}<span class="gr-txt"><b>${esc(g.title)}</b><small>${esc(year(g))}</small></span>${stars(gameAvg(g.id), "sm")}</a>`).join("")}` : "";
  if (!hasRawg()) {
    box.innerHTML = localHtml + `<div class="gr-head">Adicionar</div><button class="gr-item gr-manual" data-action="new-game-manual" data-title="${esc(q)}">${icon("plus")}<span class="gr-txt"><b>Adicionar “${esc(q)}” manualmente</b><small>A busca automática precisa da chave do RAWG em config.js</small></span></button>`;
    box.hidden = false;
    return;
  }
  box.innerHTML = localHtml + `<div class="gr-head">Buscando…</div>`;
  box.hidden = false;
  searchTimer = setTimeout(async () => {
    searchCtrl = new AbortController();
    try {
      const results = await searchGames(q, searchCtrl.signal);
      const known = new Set(S.games.map((g) => g.rawg_id).filter(Boolean));
      box.innerHTML = localHtml + `<div class="gr-head">Adicionar à lista</div>` +
        (results.length ? results.map((r) => known.has(r.rawg_id)
          ? `<a class="gr-item" href="#/jogo/${S.games.find((g) => g.rawg_id === r.rawg_id).id}"><span class="gr-thumb" style="${bgVar(r.image, "background-image")}"></span><span class="gr-txt"><b>${esc(r.title)}</b><small>${esc(r.year)} · já está na lista</small></span></a>`
          : `<button class="gr-item" data-action="add-rawg" data-rawg="${r.rawg_id}"><span class="gr-thumb" style="${bgVar(r.image, "background-image")}"></span><span class="gr-txt"><b>${esc(r.title)}</b><small>${esc([r.year, r.platforms.slice(0, 3).join(", ")].filter(Boolean).join(" · "))}</small></span><span class="gr-add">${icon("plus")}</span></button>`).join("")
          : `<p class="gr-none">Nada encontrado para “${esc(q)}”.</p>`) +
        `<button class="gr-item gr-manual" data-action="new-game-manual" data-title="${esc(q)}">${icon("plus")}<span class="gr-txt"><b>Não achou? Adicionar manualmente</b></span></button>`;
    } catch (e) {
      if (e.name !== "AbortError") box.innerHTML = localHtml + `<p class="gr-none">Erro na busca: ${esc(e.message)}</p>`;
    }
  }, 300);
}
function closeSearch() {
  const box = document.getElementById("gresults");
  if (box) box.hidden = true;
}

async function addFromRawg(id, btn) {
  const existing = S.games.find((g) => g.rawg_id === id);
  if (existing) { location.hash = `#/jogo/${existing.id}`; return; }
  btn?.classList.add("loading");
  try {
    const g = await gameDetails(id);
    const created = await store.addGame(g);
    const as = $modal.querySelector(".add-box") ? ui.addAs : "";
    if (as) await store.saveEntry(created.id, { status: as, finished_on: as === "zerado" ? todayISO() : null, started_on: as === "jogando" ? todayISO() : null });
    const input = document.getElementById("gsearch");
    if (input) input.value = "";
    closeSearch(); closeModal();
    await refresh();
    toast(`${g.title} adicionado! Dê sua nota.`);
    location.hash = `#/jogo/${created.id}`;
  } catch (e) {
    toast("Erro ao adicionar: " + e.message);
    btn?.classList.remove("loading");
  }
}

/* ================= roteamento ================= */
function render() {
  if (!S.me) return;
  const [, view = "", id, sub] = location.hash.slice(1).split("/");
  const views = {
    "": viewMyDash, grupo: viewHome, meus: (st) => viewLibrary("meus", st ?? ""), eu: (sub) => (sub === "stats" ? viewMyStats() : viewMyDash()),
    jogos: (st) => viewLibrary("grupo", st), biblioteca: (a, b) => viewLibrary("grupo", ["meus", "grupo"].includes(a) ? b : a ?? ""), jogo: viewGame, feed: viewFeed, membros: viewMembers, membro: viewMember,
    backlog: viewBacklog, sorteio: viewDraw, stats: viewStats, perfil: viewProfile, rankings: viewRankings, comparar: viewCompare,
    retro: viewRetro, mais: viewMore, desafios: viewChallenges,
  };
  const active = view === "eu" ? `eu/${id}` : view === "membro" ? (id === S.me.id ? "" : `membro/${id}`) : ({ jogos: "biblioteca", comparar: "membros", sorteio: "backlog", perfil: "" }[view] ?? view);
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === active || (a.dataset.nav === "membros" && active.startsWith("membro/") && !a.closest(".side-nav")) || (a.dataset.nav === "mais" && !MOBILE_NAV.includes(active))));
  $main.innerHTML = (views[view] || viewHome)(id, sub) + footer();
  if (pricePending.size) setTimeout(loadPendingPrices, 0);
  if (ui.focusSearch) {
    const q = document.getElementById("q");
    q?.focus(); q?.setSelectionRange(q.value.length, q.value.length);
  }
}
const footer = () => `<footer class="foot">${esc(CONFIG.groupName)} · feito pela galera${hasRawg() ? ` · dados de jogos: <a href="https://rawg.io" target="_blank" rel="noopener">RAWG</a>` : ""} · <a href="privacidade.html">Privacidade</a></footer>`;

// no celular: o resto do menu
function viewMore() {
  return `<div class="page"><div class="page-head"><h1>Mais</h1></div>
    <div class="more-list">${NAV.filter(([h]) => !MOBILE_NAV.includes(h)).map(([h, l, i]) => `<a href="#/${h}" class="more-item">${icon(i)}<span>${l}</span><span class="muted">›</span></a>`).join("")}
      <a href="#/membro/${S.me.id}" class="more-item">${avatar(S.me, "sm")}<span>Meu perfil</span><span class="muted">›</span></a>
      <a href="#/perfil" class="more-item">${icon("gear")}<span>Editar perfil e Steam</span><span class="muted">›</span></a>
    </div></div>`;
}

/* ================= EU: meu painel e minhas estatísticas ================= */
const SCOPES = { eu: ["Você", "s-eu"], grupo: ["Grupo", "s-grupo"], amigos: ["Amigos", "s-amigos"] };
const scopeChip = (k) => `<span class="scope ${SCOPES[k][1]}">${SCOPES[k][0]}</span>`;

function viewMyDash() {
  const me = S.me, es = entriesBy(me.id), rs = es.filter((e) => e.rating != null);
  const playing = es.filter((e) => e.status === "jogando").sort(byDate("updated_at")).map((e) => ({ e, g: gameById(e.game_id) })).filter((x) => x.g);
  const myHours = memberHours(me.id);
  const played = new Set(es.filter(isPlayed).map((e) => e.game_id)).size;
  const gh = genreHours(me.id), ghTot = gh.reduce((s, [, n]) => s + n, 0) || 1;
  const fav = gh[0] || genreCounts(me.id)[0];
  const favArt = fav && artUrl(S.games.filter((g) => (g.genre || "").includes(fav[0]) && myEntry(g.id)).sort((a, b) => (+myEntry(b.id)?.hours || 0) - (+myEntry(a.id)?.hours || 0))[0]);
  const top = rs.slice().sort((a, b) => b.rating - a.rating).slice(0, 4).map((e) => ({ e, g: gameById(e.game_id) })).filter((x) => x.g);
  const most = es.filter((e) => +e.hours).sort((a, b) => b.hours - a.hours).slice(0, 4).map((e) => ({ e, g: gameById(e.game_id) })).filter((x) => x.g);
  const maxH = +most[0]?.e.hours || 1;
  const recent = es.filter((e) => e.rating != null || e.status || (e.review || "").trim()).sort(byDate("updated_at")).slice(0, 5);
  const wish = es.filter((e) => e.status === "comprar" || e.status === "quero").map((e) => gameById(e.game_id)).filter(Boolean);
  wish.forEach((g) => priceTag(steamId(g)));
  const toRate = es.filter((e) => e.rating == null && (e.status === "zerado" || +e.hours >= 5)).sort((a, b) => (+b.hours || 0) - (+a.hours || 0)).slice(0, 4).map((e) => gameById(e.game_id)).filter(Boolean);
  const stat = (ic, cls, v, l) => `<div class="kcard"><span class="k-ico ${cls}">${icon(ic)}</span><b>${v}</b><span>${l}</span></div>`;
  return `<div class="page home">
    <section class="hero2" style="${bgVar(artUrl(playing[0]?.g) || memberBanner(me))}">
      <div>${scopeChip("eu")}<h1>Bem-vindo de volta, <em>${esc(me.name)}!</em></h1><p>${playing.length ? `Você está jogando ${playing.slice(0, 2).map((x) => esc(x.g.title)).join(" e ")}.` : "Aqui ficam só os seus jogos, números e metas."}</p></div>
    </section>
    ${!es.length ? emptyCTA("pad", "Seu painel ainda está vazio", "Traga seus jogos da Steam ou adicione um jogo. Seus números, gráficos e metas aparecem aqui.") : ""}
    <div class="krow">
      ${stat("clock", "c-violet", `${Math.round(myHours).toLocaleString("pt-BR")} h`, "Minhas horas<br>jogadas")}
      ${stat("pad", "c-violet", played, "Jogos que<br>joguei")}
      ${stat("trophy", "c-gold", es.filter((e) => e.status === "zerado").length, "Jogos que<br>zerei")}
      ${stat("star", "c-gold", fmt(avg(rs.map((e) => +e.rating))), "Minha nota<br>média")}
      <div class="kcard kwide" style="${bgVar(favArt)}"><span class="kw-head">${icon("pad")} Meu gênero favorito</span><div class="kw-body"><span class="k-big-ico">${icon("pad")}</span><div><b>${fav ? esc(fav[0]) : "–"}</b><span>${fav ? (gh[0] ? `${Math.round((gh[0][1] / ghTot) * 100)}% das minhas horas` : "o que mais jogo") : "jogue e avalie para descobrir"}</span></div></div></div>
    </div>
    <div class="hrow r3">
      <section class="hcard"><header><h2>${icon("pad")} Jogando agora</h2><a href="#/meus/jogando">Ver todos →</a></header>
        ${playing.length ? `<div class="now-list">${playing.slice(0, 4).map(({ e, g }) => `<a href="#/jogo/${g.id}" class="now-item">${artBox(g, "now-art")}<div class="grow"><b>${esc(g.title)}</b><span>${[e.hours ? `${fmt(+e.hours)} h` : "", e.started_on ? `desde ${fmtDate(e.started_on)}` : ""].filter(Boolean).join(" · ") || "jogando"}</span></div>${icon("chev")}</a>`).join("")}</div>` : `<p class="muted">Marque um jogo como “Jogando” para ele aparecer aqui.</p>`}</section>
      <section class="hcard"><header><h2>${icon("chart")} Minhas estatísticas</h2><div class="pills">${[["6", "6 meses"], ["12", "1 ano"], ["all", "Tudo"]].map(([k, l]) => `<button class="${ui.homeRange === k ? "on" : ""}" data-action="home-range" data-k="${k}">${l}</button>`).join("")}</div></header>
        ${myActivityChart(ui.homeRange)}</section>
      <section class="hcard">${goalInner(me)}</section>
    </div>
    <div class="hrow r3b">
      <section class="hcard"><header><h2>${icon("star", "gold")} Meus jogos mais bem avaliados</h2><a href="#/membro/${me.id}">Meu perfil →</a></header>
        ${top.length ? `<div class="feat">${top.map(({ e, g }) => `<a href="#/jogo/${g.id}" class="feat-card">${poster(g, { link: false })}<span class="feat-meta"><b>★ ${fmt(+e.rating)}</b><small>${e.status ? STATUS[e.status].label : "minha nota"}</small></span></a>`).join("")}</div>` : `<p class="muted">Avalie seus jogos para montar o seu top.</p>`}</section>
      <section class="hcard"><header><h2>Meus gêneros</h2></header>${hoursDonut(me.id)}</section>
      <section class="hcard"><header><h2>${icon("clock")} O que mais joguei</h2><a href="#/eu/stats">Ver mais →</a></header>
        ${most.length ? `<div class="mp2">${most.map(({ e, g }) => `<a href="#/jogo/${g.id}" class="mp2-row">${artBox(g, "mp2-art")}<div class="grow"><b>${esc(g.title)}</b><i><em style="width:${(+e.hours / maxH) * 100}%"></em></i></div><span>${Math.round(+e.hours)} h</span></a>`).join("")}</div>` : `<p class="muted">Registre suas horas ou importe a Steam.</p>`}</section>
    </div>
    <div class="hrow r2">
      <section class="hcard"><header><h2>${icon("feed")} Minha atividade recente</h2></header>
        ${recent.length ? `<div class="af">${recent.map((e) => { const g = gameById(e.game_id); return g ? `<a href="#/jogo/${g.id}" class="af-row">${poster(g, { cls: "af-thumb", link: false })}<div class="grow"><p>Você ${VERB(e)} <b>${esc(g.title)}</b></p><span>${ago(e.updated_at)}</span></div>${e.rating != null ? `<span class="af-score">★ ${fmt(+e.rating)}</span>` : ""}</a>` : ""; }).join("")}</div>` : `<p class="muted">Nada ainda.</p>`}</section>
      <section class="hcard"><header><h2>${icon("star")} Falta avaliar</h2></header>
        ${toRate.length ? `<p class="muted small">Jogos que você zerou ou jogou bastante e ainda não deu nota.</p><div class="torate">${toRate.map((g) => `<button class="tr-item" data-action="rate" data-id="${g.id}">${artBox(g, "tr-art")}<span>${esc(g.title)}</span><em>${icon("star")} Avaliar</em></button>`).join("")}</div>` : `<p class="muted">Tudo avaliado por aqui. 👏</p>`}
        ${wish.length ? `<header class="sub"><h2>${icon("cart")} Minha lista de desejos</h2><a href="#/meus/comprar">Ver →</a></header><div class="mywish">${wish.slice(0, 4).map((g) => `<a href="#/jogo/${g.id}" class="mw">${artBox(g, "mw-art")}<b>${esc(g.title)}</b>${priceTag(steamId(g))}</a>`).join("")}</div>` : ""}</section>
    </div>
  </div>`;
}
// conteúdo do cartão de meta (usado no meu painel)
function goalInner(m) {
  const y = String(new Date().getFullYear()), goal = +m.year_goal || 12;
  const done = entriesBy(m.id).filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(y)).length;
  const pct = Math.min(100, Math.round((done / goal) * 100));
  return `<header><h2>${icon("target")} Minha meta de ${y}</h2><a href="#/perfil">Mudar →</a></header>
    <div class="goal-mini"><div class="ring big" style="--p:${pct}"><div><b>${pct}%</b><span>${done}/${goal}</span></div></div>
    <p class="muted small">${done >= goal ? "Meta batida! 🎉" : `Zerar ${goal} jogos no ano. Faltam ${goal - done}.`}</p></div>`;
}

function viewMyStats() {
  const me = S.me, es = entriesBy(me.id), rs = es.filter((e) => e.rating != null), y = ui.statsYear;
  const cm = CATS.map(([k, l]) => [l, avg(es.filter((e) => e[k] != null).map((e) => +e[k]))]);
  const byStatus = LIB_STATUS.map((k) => [k, es.filter((e) => e.status === k).length]);
  const maxS = Math.max(1, ...byStatus.map(([, n]) => n));
  const dist = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => [n, rs.filter((e) => Math.round(+e.rating) === n).length]);
  const maxD = Math.max(1, ...dist.map(([, n]) => n));
  const yearSel = `<select data-change="statsYear" aria-label="Ano">${yearsWithData().map((x) => `<option ${x === y ? "selected" : ""}>${x}</option>`).join("")}</select>`;
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("eu")}<h1>${icon("chart")} Minhas estatísticas</h1><p class="muted">Só os seus números: horas, gêneros, notas e o seu ritmo no ano.</p></div>${yearSel}</div>
    <div class="krow four">
      <div class="kcard"><span class="k-ico c-violet">${icon("clock")}</span><b>${Math.round(memberHours(me.id)).toLocaleString("pt-BR")} h</b><span>horas jogadas</span></div>
      <div class="kcard"><span class="k-ico c-gold">${icon("trophy")}</span><b>${es.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(y)).length}</b><span>zerados em ${y}</span></div>
      <div class="kcard"><span class="k-ico c-gold">${icon("star")}</span><b>${rs.length}</b><span>jogos avaliados</span></div>
      <div class="kcard"><span class="k-ico c-violet">${icon("grid")}</span><b>${genreCounts(me.id).length}</b><span>gêneros diferentes</span></div>
    </div>
    <div class="dash-grid">
      <section class="panel"><h2 class="panel-t">Meus gêneros</h2>${hoursDonut(me.id)}</section>
      <section class="panel"><h2 class="panel-t">Minha atividade em ${y}</h2>${lineChart(y, me.id)}</section>
      <section class="panel"><h2 class="panel-t">Como eu avalio</h2>${cm.some(([, v]) => v != null) ? `<div class="cat-means big">${cm.map(([l, v]) => `<div><span class="mid-num ${scoreClass(v)}">${fmt(v)}</span><span class="muted small">${l}</span></div>`).join("")}<div><span class="mid-num ${scoreClass(avg(rs.map((e) => +e.rating)))}">${fmt(avg(rs.map((e) => +e.rating)))}</span><span class="muted small">Geral</span></div></div>` : empty("Avalie jogos para ver.")}
        <span class="mini-label">Distribuição das minhas notas</span><div class="vdist">${dist.map(([n, c]) => `<div title="${c} jogo(s) com nota ${n}"><i style="height:${(c / maxD) * 100}%"></i><span>${n}</span></div>`).join("")}</div></section>
      <section class="panel"><h2 class="panel-t">Minha biblioteca por status</h2><div class="hbars">${byStatus.map(([k, n]) => `<div class="hb"><i class="dot st-${k}"></i><span class="hb-name">${STATUS[k].label}</span><i><em style="width:${(n / maxS) * 100}%"></em></i><b>${n}</b></div>`).join("")}</div></section>
    </div>
    <section class="panel sec"><h2 class="panel-t">Jogos que zerei por mês em ${y}</h2>${monthChart(y, me.id)}</section>
  </div>`;
}

/* ================= início (dashboard) ================= */
const isPlayed = (e) => e.rating != null || +e.hours > 0 || ["jogando", "zerado", "pausado", "largado"].includes(e.status);
function activityItems(limit = 12) {
  // muitos jogos adicionados pela mesma pessoa no mesmo dia (ex.: importação da Steam) viram uma linha só
  const byDay = {};
  S.games.forEach((g) => { const k = `${g.created_by}|${String(g.created_at).slice(0, 10)}`; (byDay[k] ||= []).push(g); });
  const adds = Object.values(byDay).flatMap((gs) => (gs.length > 3 ? [{ t: gs.map((g) => g.created_at).sort().at(-1), kind: "bulk", gs }] : gs.map((g) => ({ t: g.created_at, kind: "game", g }))));
  return [
    ...S.entries.filter((e) => e.rating != null || e.status || (e.review || "").trim()).map((e) => ({ t: e.updated_at, kind: "entry", e })),
    ...S.comments.map((c) => ({ t: c.created_at, kind: "comment", c })),
    ...adds,
  ].sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, limit);
}
const VERB = (e) => (e.review || "").trim() ? "escreveu sobre" : e.status === "zerado" ? "zerou" : e.rating != null ? "avaliou" : e.status === "jogando" ? "começou a jogar" : e.status === "pausado" ? "pausou" : e.status === "largado" ? "abandonou" : e.status === "comprar" ? "quer comprar" : "quer jogar";
function activityRow(a) {
  if (a.kind === "entry") {
    const { e } = a, m = member(e.user_id), g = gameById(e.game_id);
    if (!g) return "";
    const likes = likesOf(e).length, cmts = feedCommentsOf(e).length;
    return `<div class="act compact">${avatar(m)}<div class="act-body">
      <div class="act-line">${memberLink(m)} <span class="muted">${VERB(e)}</span> ${gameLink(g.id)}</div>
      <span class="muted small">${ago(a.t)}${likes ? ` · ♥ ${likes}` : ""}${cmts ? ` · ${cmts} comentário(s)` : ""}</span></div>
      ${poster(g, { cls: "xs" })}${e.rating != null ? score(+e.rating) : e.status === "quero" || e.status === "comprar" ? `<span class="tag-st st-${e.status}">${STATUS[e.status].label}</span>` : ""}</div>`;
  }
  if (a.kind === "comment") {
    const { c } = a, m = member(c.user_id), g = gameById(c.game_id);
    if (!g) return "";
    return `<div class="act compact">${avatar(m)}<div class="act-body"><div class="act-line">${memberLink(m)} <span class="muted">comentou em</span> ${gameLink(g.id)}</div><span class="muted small">${ago(a.t)}</span></div>${poster(g, { cls: "xs" })}</div>`;
  }
  if (a.kind === "bulk") {
    const m = member(a.gs[0].created_by);
    return `<div class="act compact">${avatar(m)}<div class="act-body"><div class="act-line">${memberLink(m)} <span class="muted">trouxe</span> <b>${a.gs.length} jogos</b> <span class="muted">para a biblioteca</span></div><span class="muted small">${ago(a.t)}</span></div><span class="stack-art">${a.gs.slice(0, 3).map((g) => poster(g, { cls: "xs" })).join("")}</span></div>`;
  }
  const { g } = a, m = member(g.created_by);
  return `<div class="act compact">${avatar(m)}<div class="act-body"><div class="act-line">${memberLink(m)} <span class="muted">adicionou</span> ${gameLink(g.id)}</div><span class="muted small">${ago(a.t)}</span></div>${poster(g, { cls: "xs" })}</div>`;
}
// as três notas, pequenas, ao lado das estrelas
const catChips = (e) => CATS.filter(([k]) => e[k] != null).map(([k, l, sh]) => `<span class="cat-chip" title="${l}">${sh} ${fmtInt(e[k])}</span>`).join("");

function memberSummary(m) {
  const es = entriesBy(m.id);
  const rs = es.filter((e) => e.rating != null);
  const playing = es.filter((e) => e.status === "jogando").sort(byDate("updated_at")).map((e) => gameById(e.game_id)).filter(Boolean);
  const lastDone = es.filter((e) => e.status === "zerado").sort((a, b) => String(b.finished_on || b.updated_at).localeCompare(String(a.finished_on || a.updated_at)))[0];
  const genres = genreCounts(m.id).slice(0, 3);
  const maxG = genres[0]?.[1] || 1;
  return `<article class="friend" style="--c:${safeColor(m.color)}">
    <a href="#/membro/${m.id}" class="friend-head">${avatar(m, "lg")}<div><b>${esc(m.name)}</b><span class="muted small">${es.filter((e) => e.status === "zerado").length} zerados · ${rs.length} notas · ${Math.round(memberHours(m.id))} h</span></div>
      <span class="friend-avg ${scoreClass(avg(rs.map((e) => +e.rating)))}" title="Média das notas que dá">${fmt(avg(rs.map((e) => +e.rating)))}</span></a>
    <div class="friend-body">
      <div class="friend-playing">
        <span class="mini-label">Jogando agora</span>
        ${playing.length ? `<div class="mini-row">${playing.slice(0, 3).map((g) => poster(g, { cls: "sm" })).join("")}</div>` : `<span class="muted small">nada no momento</span>`}
      </div>
      <div class="friend-facts">
        ${lastDone ? `<div><span class="mini-label">Último zerado</span>${gameLink(lastDone.game_id)}${lastDone.finished_on ? ` <span class="muted small">${fmtDate(lastDone.finished_on)}</span>` : ""}</div>` : ""}
        ${genres.length ? `<div><span class="mini-label">Gêneros que mais joga</span>${genres.map(([g, n]) => `<div class="mini-bar"><span>${esc(g)}</span><i style="width:${(n / maxG) * 100}%"></i><b>${n}</b></div>`).join("")}</div>` : ""}
      </div>
    </div>
    ${libOf(m.id).length ? `<div class="friend-steam">${icon("grid")} ${libOf(m.id).length} jogos na Steam · ${Math.round(libOf(m.id).reduce((s, l) => s + l.playtime, 0) / 60)} h jogadas</div>` : ""}
    ${m.id !== S.me.id ? `<a class="friend-cmp" href="#/comparar/${m.id}">Comparar comigo →</a>` : `<a class="friend-cmp" href="#/membro/${m.id}">Meu perfil →</a>`}
  </article>`;
}
// horas de alguém: as que registrou no site; se não registrou num jogo, usa as da Steam
function memberHours(uid) {
  const es = entriesBy(uid);
  const fromEntries = es.reduce((s, e) => s + (+e.hours || 0), 0);
  const covered = new Set(es.filter((e) => e.hours).map((e) => steamId(gameById(e.game_id))).filter(Boolean));
  return fromEntries + libOf(uid).filter((l) => !covered.has(l.appid)).reduce((s, l) => s + l.playtime / 60, 0);
}

const GENRE_COLORS = ["#a78bfa", "#22d3ee", "#3b82f6", "#f59e0b", "#14b8a6", "#ec4899", "#84cc16", "#f43f5e"];
// rosca de gêneros (uid = de uma pessoa; sem uid = do grupo)
function genreDonut(uid, size = "") {
  const rows = genreCounts(uid);
  if (!rows.length) return empty("Os gêneros aparecem quando houver jogos marcados como jogando, zerado ou com nota.");
  const total = rows.reduce((s, [, n]) => s + n, 0);
  const top = rows.slice(0, 6);
  const rest = total - top.reduce((s, [, n]) => s + n, 0);
  const parts = [...top.map(([g, n], i) => [g, n, GENRE_COLORS[i]]), ...(rest ? [["Outros", rest, "#3a4452"]] : [])];
  let acc = 0;
  const stops = parts.map(([, n, c]) => { const a = acc; acc += (n / total) * 100; return `${c} ${a}% ${acc}%`; }).join(",");
  return `<div class="donut-wrap ${size}">
    <div class="donut" style="background:conic-gradient(${stops})"><div><b>${new Set(S.entries.filter((e) => (!uid || e.user_id === uid) && isPlayed(e)).map((e) => e.game_id)).size}</b><span>jogos</span></div></div>
    <ul class="donut-key">${parts.map(([g, n, c]) => `<li><i style="background:${c}"></i><span>${esc(g)}</span><b>${Math.round((n / total) * 100)}%</b></li>`).join("")}</ul>
  </div>`;
}

// gêneros mais jogados pelo grupo, com a parte de cada um (barras empilhadas)
function groupGenreChart(limit = 8) {
  const rows = genreCounts().slice(0, limit);
  if (!rows.length) return empty("Os gêneros aparecem quando a galera marcar jogos como jogando, zerado ou der notas.");
  const max = rows[0][1];
  const per = Object.fromEntries(S.members.map((m) => [m.id, Object.fromEntries(genreCounts(m.id))]));
  return `<div class="stack-chart">${rows.map(([g, total]) => `
    <div class="sc-row"><span class="sc-label">${esc(g)}</span>
      <div><div class="sc-track" style="width:${(total / max) * 100}%">${S.members.map((m) => per[m.id][g] ? `<i style="flex:${per[m.id][g]};--c:${safeColor(m.color)}" title="${esc(m.name)}: ${per[m.id][g]}"></i>` : "").join("")}</div></div>
      <b class="sc-val">${total}</b></div>`).join("")}</div>
    <div class="sc-key">${S.members.map((m) => `<span><i style="--c:${safeColor(m.color)}"></i>${esc(m.name)}</span>`).join("")}</div>`;
}

// ranking de jogadores (usado no início e em Rankings)
function playerRank(metric = "zerados") {
  const M = {
    zerados: [(m) => entriesBy(m.id).filter((e) => e.status === "zerado").length, (v) => `${v} zerados`],
    horas: [(m) => Math.round(memberHours(m.id)), (v) => `${v} h`],
    notas: [(m) => entriesBy(m.id).filter((e) => e.rating != null).length, (v) => `${v} notas`],
    reviews: [(m) => entriesBy(m.id).filter((e) => (e.review || "").trim()).length, (v) => `${v} reviews`],
    media: [(m) => avg(entriesBy(m.id).filter((e) => e.rating != null).map((e) => +e.rating)) ?? -1, (v) => (v < 0 ? "–" : `média ${fmt(v)}`)],
  }[metric];
  return S.members.map((m) => ({ m, v: M[0](m) })).sort((a, b) => b.v - a.v).map((x) => ({ ...x, label: M[1](x.v) }));
}

function viewHome() {
  const h = new Date().getHours();
  const hello = S.entries.some((e) => e.user_id === S.me.id) ? "Bem-vindo de volta" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const playing = S.entries.filter((e) => e.status === "jogando").sort(byDate("updated_at"));
  const byHours = S.games.slice().sort((a, b) => groupHours(b.id) - groupHours(a.id));
  const bannerArt = artUrl(gameById(playing[0]?.game_id)) || artUrl(byHours[0]) || memberBanner(S.me);
  const ranked = S.games.filter((g) => rated(g.id).length).sort((a, b) => gameAvg(b.id) - gameAvg(a.id) || rated(b.id).length - rated(a.id).length);
  const totalHours = S.members.reduce((s, m) => s + memberHours(m.id), 0);
  const played = new Set(S.entries.filter(isPlayed).map((e) => e.game_id)).size;
  const gh = genreHours(), ghTot = gh.reduce((s, [, n]) => s + n, 0);
  const fav = gh[0] || genreCounts()[0];
  const favPct = gh[0] ? Math.round((gh[0][1] / ghTot) * 100) : fav ? Math.round((fav[1] / genreCounts().reduce((s, [, n]) => s + n, 0)) * 100) : 0;
  const favArt = fav && artUrl(S.games.filter((g) => (g.genre || "").includes(fav[0])).sort((a, b) => groupHours(b.id) - groupHours(a.id))[0]);
  const players = S.members.map((m) => ({ m, a: avg(entriesBy(m.id).filter((e) => e.rating != null).map((e) => +e.rating)), h: memberHours(m.id) }))
    .sort((x, y) => (y.a ?? -1) - (x.a ?? -1) || y.h - x.h).slice(0, 5);
  const most = byHours.filter((g) => groupHours(g.id) > 0).slice(0, 3), maxH = groupHours(most[0]?.id) || 1;
  const stat = (ic, cls, v, l) => `<div class="kcard"><span class="k-ico ${cls}">${icon(ic)}</span><b>${v}</b><span>${l}</span></div>`;
  const feed = activityItems(4);
  const actRow = (a) => {
    if (a.kind === "entry") {
      const { e } = a, m = member(e.user_id), g = gameById(e.game_id); if (!g) return "";
      const what = e.status === "zerado" ? "terminou" : (e.review || "").trim() ? "publicou uma review de" : e.rating != null ? "avaliou" : e.status === "jogando" ? "começou a jogar" : e.status === "comprar" || e.status === "quero" ? "adicionou à lista de desejos" : "atualizou";
      return `<a href="#/jogo/${g.id}" class="af-row">${avatar(m, "md", true)}<div class="grow"><p><b>${esc(m.name)}</b> ${what} <b>${esc(g.title)}</b></p><span>${ago(a.t)}</span></div>${poster(g, { cls: "af-thumb", link: false })}${e.rating != null ? `<span class="af-score">★ ${fmt(+e.rating)}</span>` : `<span class="af-mark">${icon(e.status === "quero" || e.status === "comprar" ? "bookmark" : "pad")}</span>`}</a>`;
    }
    if (a.kind === "bulk") { const m = member(a.gs[0].created_by); return `<div class="af-row">${avatar(m, "md", true)}<div class="grow"><p><b>${esc(m.name)}</b> trouxe <b>${a.gs.length} jogos</b> da Steam</p><span>${ago(a.t)}</span></div>${poster(a.gs[0], { cls: "af-thumb", link: false })}<span class="af-mark">${icon("grid")}</span></div>`; }
    if (a.kind === "comment") { const m = member(a.c.user_id), g = gameById(a.c.game_id); if (!g) return ""; return `<a href="#/jogo/${g.id}" class="af-row">${avatar(m, "md", true)}<div class="grow"><p><b>${esc(m.name)}</b> comentou em <b>${esc(g.title)}</b></p><span>${ago(a.t)}</span></div>${poster(g, { cls: "af-thumb", link: false })}<span class="af-mark">${icon("chat")}</span></a>`; }
    const m = member(a.g.created_by); return `<a href="#/jogo/${a.g.id}" class="af-row">${avatar(m, "md", true)}<div class="grow"><p><b>${esc(m.name)}</b> adicionou <b>${esc(a.g.title)}</b></p><span>${ago(a.t)}</span></div>${poster(a.g, { cls: "af-thumb", link: false })}<span class="af-mark">${icon("plus")}</span></a>`;
  };
  const range = ui.homeRange;
  return `<div class="page home">
    <section class="hero2 grupo" style="${bgVar(bannerArt)}">
      <div>${scopeChip("grupo")}<h1>Painel do <em>grupo</em></h1><p>${S.members.length} ${S.members.length === 1 ? "integrante" : "integrantes"} · ${playing.length ? `${playing.slice(0, 2).map((e) => `${esc(member(e.user_id).name)} está jogando ${esc(gameById(e.game_id)?.title || "")}`).join(" · ")}` : "o que está rolando no nosso grupo."}</p></div>
    </section>
    ${!S.games.length ? emptyCTA("grid", "A biblioteca do grupo ainda está vazia", "Traga seus jogos da Steam ou adicione um jogo. As capas, rankings e gráficos aparecem aqui assim que tiver jogos.") : ""}
    <div class="krow">
      ${stat("clock", "c-violet", `${Math.round(totalHours).toLocaleString("pt-BR")} h`, "Horas jogadas<br>(pelo grupo)")}
      ${stat("pad", "c-violet", played, "Jogos jogados<br>(pelo grupo)")}
      ${stat("trophy", "c-gold", S.entries.filter((e) => e.status === "zerado").length, "Jogos zerados<br>(pelo grupo)")}
      ${stat("star", "c-gold", fmt(avg(S.entries.filter((e) => e.rating != null).map((e) => +e.rating))), "Nota média<br>do grupo")}
      <div class="kcard kwide" style="${bgVar(favArt)}"><span class="kw-head">${icon("pad")} Gênero favorito do grupo</span><div class="kw-body"><span class="k-big-ico">${icon("pad")}</span><div><b>${fav ? esc(fav[0]) : "–"}</b><span>${fav ? `${favPct}% ${gh[0] ? "das horas" : "dos jogos"}` : "jogue e avalie para descobrir"}</span></div></div></div>
    </div>
    <div class="hrow r3">
      <section class="hcard"><header><h2><i class="dot-live"></i> Atividade do grupo</h2><a href="#/feed">Ver feed →</a></header>
        <div class="af">${feed.map(actRow).join("") || `<p class="muted">Nada por aqui ainda. Avalie um jogo para começar!</p>`}</div></section>
      <section class="hcard"><header><h2>${icon("chart")} Atividade do grupo</h2><a href="#/stats">Estatísticas →</a></header>
        ${lineChart(String(new Date().getFullYear()))}</section>
      <section class="hcard"><header><h2>${icon("trophy", "gold")} Ranking do grupo</h2><a href="#/rankings">Ver ranking →</a></header>
        <ol class="pr">${players.map(({ m, a, h: hh }, i) => `<li><span class="pr-n n${i + 1}">${i + 1}</span>${avatar(m, "md", true)}<div class="grow"><a href="#/membro/${m.id}" class="${i === 0 ? "lead" : ""}">${esc(m.name)}</a><span>${Math.round(hh)} h</span></div><div class="pr-v"><b>${fmt(a)}</b><span>nota média</span></div></li>`).join("")}</ol></section>
    </div>
    <div class="hrow r3b">
      <section class="hcard"><header><h2>${icon("pad")} Jogos em destaque do grupo</h2><a href="#/rankings">Ver todos →</a></header>
        ${(ranked.length ? ranked : byHours).length ? `<div class="feat">${(ranked.length ? ranked : byHours).slice(0, 4).map((g) => `<a href="#/jogo/${g.id}" class="feat-card">${poster(g, { link: false })}<span class="feat-meta">${gameAvg(g.id) != null ? `<b>★ ${fmt(gameAvg(g.id))}</b><small>(${rated(g.id).length} ${rated(g.id).length === 1 ? "avaliação" : "avaliações"})</small>` : `<b>${Math.round(groupHours(g.id))} h</b><small>jogadas</small>`}</span></a>`).join("")}</div>` : `<p class="muted">Os jogos aparecem aqui.</p>`}</section>
      <section class="hcard"><header><h2>Distribuição de gêneros (grupo)</h2></header>${hoursDonut()}</section>
      <section class="hcard"><header><h2>${icon("chart")} Jogos mais jogados</h2><a href="#/stats">Ver mais →</a></header>
        ${most.length ? `<div class="mp2">${most.map((g) => `<a href="#/jogo/${g.id}" class="mp2-row">${artBox(g, "mp2-art")}<div class="grow"><b>${esc(g.title)}</b><i><em style="width:${(groupHours(g.id) / maxH) * 100}%"></em></i></div><span>${Math.round(groupHours(g.id))} h</span></a>`).join("")}</div>` : `<p class="muted">Registre as horas jogadas para ver aqui.</p>`}</section>
    </div>
    ${wishPromos()}
  </div>`;
}

// gráfico de linha da sua atividade (jogos zerados + avaliações + horas registradas por mês)
function myActivityChart(range) {
  const now = new Date();
  const n = range === "6" ? 6 : range === "12" ? 12 : 24;
  const months = Array.from({ length: n }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1); return [d.getFullYear(), d.getMonth()]; });
  const key = (d) => String(d || "").slice(0, 7);
  const mine = entriesBy(S.me.id);
  const vals = months.map(([y, m]) => { const k = `${y}-${String(m + 1).padStart(2, "0")}`; return mine.filter((e) => key(e.finished_on) === k || (e.rating != null && key(e.updated_at) === k) || key(e.started_on) === k).length; });
  if (!vals.some(Boolean)) return `<p class="muted chart-empty">Quando você avaliar, começar ou zerar jogos, sua atividade aparece aqui mês a mês.</p>`;
  const W = 520, H = 250, PL = 30, PR = 14, PT = 28, PB = 26, max = Math.max(...vals, 1);
  const x = (i) => PL + (i * (W - PL - PR)) / (n - 1), y = (v) => H - PB - (v / max) * (H - PT - PB);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const d = pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
  const last = pts.length - 1;
  const label = ([yy, mm]) => MONTHS[mm] + (n > 12 ? `/${String(yy).slice(2)}` : "");
  const step = n > 12 ? 3 : 1;
  return `<svg class="line2" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sua atividade por mês">
    <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${[0, .5, 1].map((f) => `<line x1="${PL}" x2="${W - PR}" y1="${y(f * max)}" y2="${y(f * max)}" class="g"/><text x="${PL - 8}" y="${y(f * max) + 4}" text-anchor="end" class="t">${Math.round(f * max)}</text>`).join("")}
    <path d="${d}L${pts[last][0]},${H - PB}L${pts[0][0]},${H - PB}Z" fill="url(#ag)"/>
    <path d="${d}" class="p"/>
    ${pts.map(([a, b], i) => `<circle cx="${a}" cy="${b}" r="${i === last ? 5 : 3.5}" class="c"><title>${label(months[i])}: ${vals[i]}</title></circle>${i % step === 0 || i === last ? `<text x="${a}" y="${H - 6}" text-anchor="middle" class="t">${label(months[i])}</text>` : ""}`).join("")}
    <g transform="translate(${Math.min(pts[last][0], W - 40)},${pts[last][1] - 16})"><rect x="-26" y="-16" width="52" height="22" rx="6" class="tip"/><text y="0" text-anchor="middle" class="tt">${vals[last]} ${vals[last] === 1 ? "ação" : "ações"}</text></g>
  </svg><p class="muted small center">Jogos começados, avaliados e zerados por mês</p>`;
}

function reviewCard(e) {
  const g = gameById(e.game_id), m = member(e.user_id);
  if (!g) return "";
  return `<article class="review-card">${poster(g, { cls: "sm" })}<div>
    <a href="#/jogo/${g.id}" class="glink"><b>${esc(g.title)}</b></a> <span class="muted small">${esc(year(g))}</span>
    <div class="row tight">${avatar(m, "sm")} ${memberLink(m)} ${stars(e.rating, "sm")} ${catChips(e)}</div>
    <p>${esc(e.review.slice(0, 280))}${e.review.length > 280 ? "…" : ""}</p></div></article>`;
}

// jogos da lista de desejos (quero comprar / quero jogar) que estão em promoção na Steam
function wishPromos() {
  if (store.mode !== "supabase") return "";
  const wished = S.games.filter((g) => steamId(g) && entriesOf(g.id).some((e) => e.status === "comprar" || e.status === "quero"));
  wished.forEach((g) => priceTag(steamId(g)));
  const sale = wished.filter((g) => priceCache[steamId(g)]?.p?.discount > 0).sort((a, b) => priceCache[steamId(b)].p.discount - priceCache[steamId(a)].p.discount);
  if (!sale.length) return "";
  return `<section class="sec">
    <h2 class="sec-title">Em promoção na Steam <span class="muted count">da lista de desejos</span></h2>
    <div class="shelf">${sale.map((g) => `<div class="shelf-item">${poster(g)}${priceTag(steamId(g))}<div class="who-row">${entriesOf(g.id).filter((e) => e.status === "comprar" || e.status === "quero").map((e) => avatar(member(e.user_id), "sm")).join("")}</div></div>`).join("")}</div>
  </section>`;
}

/* ================= biblioteca ================= */
// arte deitada do jogo (a das artes da Steam/RAWG); sem arte, um degradê com as iniciais
const artUrl = (g) => safeUrl(g?.background_url) || (steamId(g) ? steamImg(steamId(g), "header") : "") || safeUrl(g?.cover_url);
function artBox(g, cls = "", inner = "") {
  const h = hue(g.title), u = artUrl(g);
  return `<div class="art-box ${cls}" style="--h:${h}"><span class="ab-fb">${esc(initials(g.title))}</span>${u ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${inner}</div>`;
}
const groupHours = (gid) => entriesOf(gid).reduce((s, e) => s + (+e.hours || 0), 0);
function statusSummary(gid) {
  const es = entriesOf(gid), c = (k) => es.filter((e) => e.status === k).length;
  return [[c("zerado"), "zeraram", "zerou"], [c("jogando"), "jogando", "jogando"], [c("pausado"), "pausaram", "pausou"], [c("largado"), "abandonaram", "abandonou"], [c("quero") + c("comprar"), "querem", "quer"]]
    .filter(([n]) => n).slice(0, 2).map(([n, pl, sg]) => `${n} ${n === 1 ? sg : pl}`).join(" · ");
}
// cartão de jogo com arte deitada (biblioteca, perfis, listas)
function gcard(g, { status, value, sub } = {}) {
  const v = value !== undefined ? value : gameAvg(g.id), n = rated(g.id).length;
  const plats = (g.platform || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 2);
  const hrs = groupHours(g.id);
  return `<a href="#/jogo/${g.id}" class="gcard">
    ${artBox(g, "gc-art", status ? `<span class="gc-pill st-${status}">${STATUS[status].label}</span>` : "")}
    <div class="gc-body">
      <b class="gc-title">${esc(g.title)}</b>
      <span class="gc-score">${v != null ? `<em>★ ${fmt(v)}</em> <span class="muted">(${n} ${n === 1 ? "nota" : "notas"})</span>` : `<span class="muted">sem notas ainda</span>`}</span>
      <span class="gc-sub muted">${sub ?? (statusSummary(g.id) || esc(year(g)))}</span>
      <span class="gc-meta"><span>${plats.map(esc).join(" · ")}</span>${hrs ? `<span>${icon("clock")} ${Math.round(hrs)} h</span>` : ""}</span>
    </div>
  </a>`;
}

function viewLibrary(scopeArg, statusArg) {
  if (scopeArg === "meus" || scopeArg === "grupo") ui.libScope = scopeArg;
  const base0 = scopeArg === "meus" ? "#/meus/" : "#/biblioteca/";
  if (statusArg !== undefined) ui.libStatus = LIB_STATUS.includes(statusArg) ? statusArg : "";
  const scope = ui.libScope, st = ui.libStatus;
  const whose = (g) => (scope === "meus" ? [myEntry(g.id)].filter(Boolean) : entriesOf(g.id));
  const base = scope === "meus" ? S.games.filter((g) => myEntry(g.id)) : S.games;
  const q = ui.q.trim().toLowerCase();
  const split = (v) => (v || "").split(",").map((x) => x.trim()).filter(Boolean);
  const list = base.filter((g) =>
    (!st || whose(g).some((e) => e.status === st)) &&
    (!q || g.title.toLowerCase().includes(q)) &&
    (!ui.genre || split(g.genre).includes(ui.genre)) &&
    (!ui.platform || split(g.platform).includes(ui.platform)) &&
    (!ui.year || year(g) === ui.year));
  const myScore = (g) => myEntry(g.id)?.rating ?? -1;
  const sorters = {
    media: scope === "meus" ? (a, b) => myScore(b) - myScore(a) : (a, b) => (gameAvg(b.id) ?? -1) - (gameAvg(a.id) ?? -1) || rated(b.id).length - rated(a.id).length,
    recente: (a, b) => String((scope === "meus" ? myEntry(b.id)?.updated_at : b.created_at) || "").localeCompare(String((scope === "meus" ? myEntry(a.id)?.updated_at : a.created_at) || "")),
    horas: (a, b) => groupHours(b.id) - groupHours(a.id),
    nome: (a, b) => a.title.localeCompare(b.title, "pt-BR"),
    lancamento: (a, b) => String(b.released || "").localeCompare(String(a.released || "")),
    critica: (a, b) => (b.metacritic ?? -1) - (a.metacritic ?? -1),
    treta: (a, b) => spread(b.id) - spread(a.id),
  };
  list.sort(sorters[ui.sort] || sorters.media);
  const genres = [...new Set(S.games.flatMap((g) => split(g.genre)))].sort();
  const platforms = [...new Set(S.games.flatMap((g) => split(g.platform)))].sort();
  const years = [...new Set(S.games.map(year).filter(Boolean))].sort().reverse();
  const count = (k) => base.filter((g) => whose(g).some((e) => e.status === k)).length;
  const shown = list.slice(0, ui.libLimit);
  const dominant = (g) => { if (scope === "meus") return myEntry(g.id)?.status; if (st) return st; const es = entriesOf(g.id); return ["jogando", "zerado", "pausado", "largado", "quero", "comprar"].map((k) => [k, es.filter((e) => e.status === k).length]).sort((a, b) => b[1] - a[1])[0]?.[1] ? ["jogando", "zerado", "pausado", "largado", "quero", "comprar"].map((k) => [k, es.filter((e) => e.status === k).length]).sort((a, b) => b[1] - a[1])[0][0] : null; };

  return `<div class="page">
    <div class="page-head"><div>${scopeChip(scope === "meus" ? "eu" : "grupo")}<h1>${icon(scope === "meus" ? "pad" : "grid")} ${scope === "meus" ? "Meus jogos" : "Biblioteca do grupo"}</h1><p class="muted">${scope === "meus" ? "Tudo o que você jogou, está jogando ou quer jogar." : `Todos os jogos que a galera está jogando, zerou, pausou ou abandonou (${S.games.length} jogos).`}</p></div>
      <div class="row"><button class="btn primary" data-action="open-add">${icon("plus")} Adicionar jogo</button></div></div>
    <div class="toolbar">
      <div class="tb-search">${icon("search")}<input id="q" type="search" placeholder="Buscar na biblioteca…" value="${esc(ui.q)}" data-input="q"></div>
      <select data-change="platform" aria-label="Plataforma"><option value="">Plataforma: todas</option>${platforms.map((p) => `<option value="${esc(p)}" ${ui.platform === p ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>
      <select data-change="genre" aria-label="Gênero"><option value="">Gênero: todos</option>${genres.map((g) => `<option value="${esc(g)}" ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
      <select data-change="year" aria-label="Ano"><option value="">Ano: todos</option>${years.map((y) => `<option ${ui.year === y ? "selected" : ""}>${y}</option>`).join("")}</select>
      <select data-change="sort" aria-label="Ordenar">
        ${[["media", scope === "meus" ? "Minha nota" : "Nota do grupo"], ["horas", "Mais horas"], ["recente", "Mais recentes"], ["lancamento", "Lançamento"], ["critica", "Nota da crítica"], ["nome", "Nome"], ["treta", "Mais polêmicos"]].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>Ordenar: ${l}</option>`).join("")}
      </select>
    </div>
    <div class="chips">
      <a href="${base0}" class="chip ${!st ? "on" : ""}">Todos (${base.length})</a>
      ${LIB_STATUS.map((k) => `<a href="${base0}${k}" class="chip ${st === k ? "on" : ""}"><i class="dot st-${k}"></i>${STATUS[k].label} (${count(k)})</a>`).join("")}
    </div>
    ${list.length ? `<div class="gcards">${shown.map((g) => gcard(g, { status: dominant(g), value: scope === "meus" ? myEntry(g.id)?.rating : undefined })).join("")}</div>
      <p class="more-line muted small">Mostrando ${shown.length} de ${list.length} jogos${list.length > shown.length ? ` · <button class="linklike" data-action="lib-more">Carregar mais</button>` : ""}</p>`
      : base.length ? empty("Nenhum jogo com esses filtros.") : emptyCTA("grid", scope === "meus" ? "Sua biblioteca está vazia" : "A biblioteca do grupo está vazia", "Traga seus jogos da Steam de uma vez, com capas, gêneros e horas, ou adicione um jogo pela busca.")}
  </div>`;
}
function libItem(g, scope) { return gcard(g, { status: myEntry(g.id)?.status, value: scope === "meus" ? myEntry(g.id)?.rating : undefined }); }

/* ================= feed ================= */
const entryKey = (e) => `${e.game_id}|${e.user_id}`;
const REACTIONS = ["🔥", "❤️", "👍", "😮", "😂"];
const reactionsOf = (e) => S.entry_reactions.filter((r) => r.game_id === e.game_id && r.entry_user === e.user_id);
const likesOf = (e) => reactionsOf(e);
const feedCommentsOf = (e) => S.entry_comments.filter((c) => c.game_id === e.game_id && c.entry_user === e.user_id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const FEED_TABS = [["", "Tudo"], ["zerado", "Zerou"], ["jogando", "Jogando"], ["review", "Reviews"], ["avaliou", "Avaliações"], ["lista", "Desejos"]];
const HEADLINE = (e, m, g) => {
  const n = `${esc(m.name)}`, t = `<a href="#/jogo/${g.id}">${esc(g.title)}</a>`;
  if (e.status === "zerado") return `${n} zerou ${t}`;
  if ((e.review || "").trim()) return `${n} publicou uma review de ${t}`;
  if (e.status === "jogando") return `${n} começou a jogar ${t}`;
  if (e.status === "pausado") return `${n} pausou ${t}`;
  if (e.status === "largado") return `${n} abandonou ${t}`;
  if (e.status === "comprar") return `${n} quer comprar ${t}`;
  if (e.status === "quero") return `${n} adicionou ${t} à lista de desejos`;
  return `${n} avaliou ${t}`;
};
function reactionBar(e) {
  const rx = reactionsOf(e), cmts = feedCommentsOf(e).length;
  const groups = REACTIONS.map((emo) => [emo, rx.filter((r) => r.emoji === emo)]).filter(([, l]) => l.length);
  const open = ui.reactPick === entryKey(e);
  return `<footer class="post-foot">
    ${groups.map(([emo, l]) => `<button class="rx ${l.some((r) => r.user_id === S.me.id) ? "on" : ""}" data-action="react" data-g="${e.game_id}" data-u="${e.user_id}" data-e="${emo}" title="${l.map((r) => esc(member(r.user_id).name)).join(", ")}">${emo} ${l.length}</button>`).join("")}
    <span class="rx-add-wrap"><button class="rx rx-add" data-action="react-pick" data-k="${entryKey(e)}" aria-label="Reagir">${groups.length ? "+" : "☺ Reagir"}</button>
      ${open ? `<span class="rx-pick">${REACTIONS.map((emo) => `<button data-action="react" data-g="${e.game_id}" data-u="${e.user_id}" data-e="${emo}">${emo}</button>`).join("")}</span>` : ""}</span>
    <button class="rx" data-action="thread" data-k="${entryKey(e)}">${icon("chat")} Comentar${cmts ? ` (${cmts})` : ""}</button>
    <button class="rx" data-action="share" data-g="${e.game_id}" data-u="${e.user_id}">${icon("share")} Compartilhar</button>
  </footer>`;
}
function feedPost(e) {
  const g = gameById(e.game_id), m = member(e.user_id);
  if (!g) return "";
  const cmts = feedCommentsOf(e), open = ui.openThreads.has(entryKey(e));
  return `<article class="post">
    <header class="post-head">${avatar(m)}<div class="grow"><span class="muted small">${memberLink(m)} · ${ago(e.updated_at)}</span><h3 class="post-h">${HEADLINE(e, m, g)}</h3></div>${e.status ? `<span class="spill st-${e.status}">${STATUS[e.status].label}</span>` : ""}</header>
    <a href="#/jogo/${g.id}" class="embed">
      ${artBox(g, "embed-art")}
      <div class="embed-main">
        <b>${esc(g.title)}</b>
        ${e.rating != null ? `<span class="embed-score"><em>★ ${fmt(+e.rating)}/10</em> <span class="muted">· ${QUAL(Math.round(+e.rating))}</span> ${catChips(e)}</span>` : `<span class="muted small">${esc([STATUS[e.status]?.label, year(g), g.genre?.split(",")[0]].filter(Boolean).join(" · "))}</span>`}
        ${(e.review || "").trim() ? `<q>${esc(e.review.slice(0, 260))}${e.review.length > 260 ? "…" : ""}</q>` : ""}
      </div>
    </a>
    ${reactionBar(e)}
    ${open ? `<div class="thread">
      ${cmts.map((c) => `<div class="comment">${avatar(member(c.user_id), "sm")}<div class="grow">${memberLink(member(c.user_id))} <span class="muted small">${ago(c.created_at)}</span><p>${esc(c.body)}</p></div>${c.user_id === S.me.id ? `<button class="icon-btn" title="Apagar" data-action="delete-feed-comment" data-id="${c.id}">✕</button>` : ""}</div>`).join("")}
      <form data-form="feed-comment" data-g="${e.game_id}" data-u="${e.user_id}" class="comment-form"><input name="body" maxlength="1000" required placeholder="Comentar…" aria-label="Comentário"><button class="btn primary">Enviar</button></form>
    </div>` : ""}
  </article>`;
}

function viewFeed() {
  const f = ui.feedTab;
  const match = (e) => !f ? true : f === "avaliou" ? e.rating != null : f === "review" ? (e.review || "").trim() : f === "lista" ? e.status === "quero" || e.status === "comprar" : e.status === f;
  const all = S.entries.filter((e) => (e.rating != null || e.status || (e.review || "").trim()) && match(e)).sort(byDate("updated_at"));
  const posts = all.slice(0, ui.feedLimit);
  const playingNow = S.entries.filter((e) => e.status === "jogando").sort(byDate("updated_at"));
  const top = S.games.filter((g) => rated(g.id).length).sort((a, b) => gameAvg(b.id) - gameAvg(a.id) || rated(b.id).length - rated(a.id).length).slice(0, 3);
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("grupo")}<h1>Feed da galera</h1><p class="muted">O que seus amigos andam jogando, zerando e comentando.</p></div></div>
    <div class="cols wide-left">
      <div>
        <div class="seg">${FEED_TABS.map(([k, l]) => `<button class="${f === k ? "on" : ""}" data-action="feed-tab" data-k="${k}">${l}</button>`).join("")}</div>
        <div class="posts">${posts.map(feedPost).join("") || emptyCTA("feed", "O feed ainda está quieto", "Quando alguém avaliar, zerar ou começar um jogo, aparece aqui. Que tal avaliar um jogo que você já zerou?")}</div>
        ${all.length > posts.length ? `<button class="btn ghost wide" data-action="feed-more">Ver mais</button>` : ""}
      </div>
      <aside>
        <section class="panel sec"><h2 class="panel-t">Jogando agora</h2>
          ${playingNow.length ? playingNow.slice(0, 6).map((e) => { const g = gameById(e.game_id), m = member(e.user_id); return g ? `<a href="#/jogo/${g.id}" class="pn-row">${avatar(m)}<div class="grow"><b>${esc(m.name)}</b><span class="muted small">${esc(g.title)}${e.hours ? ` · ${Math.round(e.hours)} h` : ""}</span></div>${artBox(g, "pn-art")}</a>` : ""; }).join("") : empty("Ninguém marcou que está jogando.")}
        </section>
        <section class="panel sec"><h2 class="panel-t">Top do grupo</h2>
          ${top.map((g, i) => `<a href="#/jogo/${g.id}" class="pn-row"><span class="pos p${i + 1}">#${i + 1}</span>${artBox(g, "pn-art")}<div class="grow"><b>${esc(g.title)}</b><span class="muted small">Nota ${fmt(gameAvg(g.id))} · ${rated(g.id).length} avaliações</span></div></a>`).join("") || empty("Sem notas ainda.")}
          <a href="#/rankings" class="linklike small">Ver ranking completo →</a>
        </section>
      </aside>
    </div>
  </div>`;
}

/* ================= página do jogo ================= */
const QUAL = (v) => (!v ? "Arraste para dar nota" : v >= 10 ? "Obra-prima" : v >= 9 ? "Incrível (quase perfeito)" : v >= 8 ? "Muito bom" : v >= 7 ? "Bom" : v >= 5 ? "Mediano" : v >= 3 ? "Fraco" : "Ruim");
function sliderRow(key, label, value) {
  const v = value != null ? Math.round(+value) : 0;
  return `<div class="sl-row" data-cat="${key}">
    <div class="sl-head"><span>${label}</span><span class="sl-val" data-out>${v ? `★ ${v}/10` : "–"}</span></div>
    <input type="range" class="slider" name="${key}" min="0" max="10" step="1" value="${v}" style="--v:${v * 10}%" aria-label="${label}: nota de 0 a 10" data-slider>
    <div class="sl-ticks">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<span>${n}</span>`).join("")}</div>
    <span class="sl-qual muted small" data-qual>${QUAL(v)}</span>
  </div>`;
}
function openRateModal(gid) {
  const g = gameById(gid); if (!g) return;
  const mine = myEntry(gid) || {};
  const legacy = mine.rating != null && CATS.every(([k]) => mine[k] == null) ? mine.rating : null;
  const libH = libGame(S.me.id, steamId(g));
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal-box rate-box" role="dialog" aria-modal="true" aria-labelledby="rate-t">
      <div class="add-head"><div><h2 id="rate-t">Avaliar e registrar jogatina</h2><span class="muted small">${esc(g.title)}</span></div><button class="icon-btn" data-action="close-modal" aria-label="Fechar">✕</button></div>
      <form data-form="entry" data-id="${g.id}" class="stack">
        <div><span class="field-l">Status do jogo</span><div class="status-pick">
          ${Object.entries(STATUS).map(([k, s]) => `<label><input type="radio" name="status" value="${k}" ${mine.status === k ? "checked" : ""} data-status><span class="st-${k}">${s.label}</span></label>`).join("")}
          <label><input type="radio" name="status" value="" ${!mine.status ? "checked" : ""} data-status><span>Nenhum</span></label></div></div>
        <div><span class="field-l">Sua nota <span class="muted small">(a nota final é a média das três)</span></span>
          <div class="sliders">${CATS.map(([k, l]) => sliderRow(k, l, mine[k] ?? legacy)).join("")}</div>
          <div class="overall-row"><span>Minha nota</span><b data-overall class="score ${scoreClass(mine.rating)}">${fmt(mine.rating)}</b>
            <button type="button" class="fav-btn ${mine.favorite ? "on" : ""}" data-action="toggle-fav" aria-pressed="${mine.favorite ? "true" : "false"}" title="Favorito">${icon("heart")}</button>
            <input type="hidden" name="favorite" value="${mine.favorite ? "1" : ""}"></div></div>
        <div class="row2">
          <label>Horas jogadas${libH ? ` <span class="muted small">(Steam: ${hoursFmt(libH.playtime)})</span>` : ""}<input type="number" name="hours" min="0" step="0.5" value="${mine.hours ?? (libH ? Math.round(libH.playtime / 6) / 10 : "")}" placeholder="0"></label>
          <label>Comecei em<input type="date" name="started_on" value="${esc(mine.started_on || "")}"></label>
          <label>Zerei em<input type="date" name="finished_on" value="${esc(mine.finished_on || "")}"></label>
        </div>
        <label>Sua review<textarea name="review" rows="4" maxlength="2000" placeholder="O que achou da história, da gameplay, dos gráficos?">${esc(mine.review || "")}</textarea></label>
        <div class="row end rate-foot">${mine.rating != null ? `<button type="button" class="btn ghost" data-action="clear-rating">Tirar notas</button>` : ""}<button type="button" class="btn ghost" data-action="close-modal">Cancelar</button><button class="btn primary grad">Salvar avaliação</button></div>
      </form>
    </div>`;
}

function viewGame(id) {
  const g = gameById(id);
  if (!g) return `<div class="center-box"><h2>Jogo não encontrado</h2><a href="#/biblioteca" class="btn">Voltar</a></div>`;
  const mine = myEntry(g.id) || {};
  const a = gameAvg(g.id);
  const es = entriesOf(g.id);
  const reviews = es.filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
  const comments = S.comments.filter((c) => c.game_id === g.id).sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
  const shots = g.screenshots.map(safeUrl).filter(Boolean);
  const played = es.filter(isPlayed).length, zer = es.filter((e) => e.status === "zerado").length, hrs = groupHours(g.id);
  const tab = ui.gameTab;
  const facts = [
    g.released && ["Lançamento", fmtDate(g.released)], g.developers && ["Desenvolvedora", g.developers],
    g.platform && ["Plataformas", g.platform], g.genre && ["Gêneros", g.genre], g.playtime && ["Tempo médio para zerar", `${g.playtime} h`],
    g.metacritic && ["Metacritic", g.metacritic],
  ].filter(Boolean);
  let body = "";
  if (tab === "avaliacoes") {
    const rows = es.slice().sort((x, y) => (y.rating ?? -1) - (x.rating ?? -1));
    body = rows.length ? `<div class="friend-reviews">${rows.map((e) => { const m = member(e.user_id); return `<article class="fr ${e.user_id === S.me.id ? "me" : ""}">
        <header>${avatar(m)}<div class="grow"><b>${esc(m.name)}</b>${e.rating != null ? `<span class="fr-score">★ ${fmt(+e.rating)}/10</span>` : `<span class="muted small">sem nota</span>`}</div>${e.favorite ? `<span class="fav-mini">${icon("heart")}</span>` : ""}</header>
        ${e.rating != null ? `<div class="fr-cats">${CATS.map(([k, l]) => `<div><span>${l}</span><i><em style="width:${(+e[k] || 0) * 10}%"></em></i><b>${e[k] != null ? fmtInt(e[k]) : "–"}</b></div>`).join("")}</div>` : ""}
        ${(e.review || "").trim() ? `<q>${esc(e.review.slice(0, 220))}${e.review.length > 220 ? "…" : ""}</q>` : ""}
        <footer>${e.status ? `<span class="spill st-${e.status}">${STATUS[e.status].label}</span>` : ""}<span class="muted small">${[e.hours ? `${fmt(+e.hours)} h` : "", e.finished_on ? `zerou ${fmtDate(e.finished_on)}` : ""].filter(Boolean).join(" · ")}</span></footer>
      </article>`; }).join("")}</div>
      ${rated(g.id).length > 1 ? `<section class="panel sec"><h2 class="panel-t">Média da galera por categoria</h2><div class="cat-means big">${CATS.map(([k, l]) => `<div><span class="mid-num ${scoreClass(catAvg(g.id, k))}">${fmt(catAvg(g.id, k))}</span><span class="muted small">${l}</span></div>`).join("")}<div><span class="mid-num ${scoreClass(a)}">${fmt(a)}</span><span class="muted small">Geral</span></div></div>${spread(g.id) >= 3 ? `<p class="treta-note">Treta! As notas variam ${fmt(spread(g.id))} pontos.</p>` : ""}</section>` : ""}`
      : empty("Ninguém avaliou este jogo ainda. Seja o primeiro!");
  } else if (tab === "reviews") {
    body = reviews.length ? reviews.map((e) => `<article class="review">
      <div class="review-head">${avatar(member(e.user_id))}${memberLink(member(e.user_id))}${stars(e.rating, "sm")} ${catChips(e)}<span class="muted small">${e.finished_on ? `zerou em ${fmtDate(e.finished_on)}` : ago(e.updated_at)}</span></div>
      <p>${esc(e.review)}</p></article>`).join("") : empty("Ninguém escreveu review ainda.");
  } else if (tab === "comentarios") {
    body = `${comments.map((c) => `<div class="comment">${avatar(member(c.user_id), "sm")}<div class="grow">${memberLink(member(c.user_id))} <span class="muted small">${ago(c.created_at)}</span><p>${esc(c.body)}</p></div>
      ${c.user_id === S.me.id ? `<button class="icon-btn" title="Apagar" data-action="delete-comment" data-id="${c.id}">✕</button>` : ""}</div>`).join("") || empty("Sem comentários. Comece a conversa!")}
      <form data-form="comment" data-id="${g.id}" class="comment-form"><input name="body" maxlength="2000" required placeholder="Escreva um comentário…"><button class="btn primary">Enviar</button></form>`;
  } else {
    body = `${shots.length ? `<div class="shots">${shots.map((s, i) => `<button class="shot" data-action="open-shot" data-i="${i}"><img src="${esc(s)}" alt="Imagem ${i + 1} de ${esc(g.title)}" loading="lazy"></button>`).join("")}</div>` : ""}
      <div class="cols wide-left">
        ${g.description ? `<section><h2 class="panel-t">Sobre o jogo</h2><div class="desc ${ui.descOpen ? "open" : ""}">${esc(g.description).split(/\n+/).map((p) => `<p>${p}</p>`).join("")}</div><button class="linklike" data-action="toggle-desc">${ui.descOpen ? "Mostrar menos" : "Ler mais"}</button></section>` : "<div></div>"}
        <aside>${facts.length ? `<section class="panel sec"><dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></section>` : ""}
          ${g.stores.length ? `<section class="panel sec"><h2 class="panel-t">Onde comprar</h2><div class="stores">${g.stores.filter((s) => safeUrl(s.url)).map((s) => `<a class="store" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join("")}</div></section>` : ""}
          <section class="panel sec"><p class="muted small">Adicionado por ${memberLink(member(g.created_by))} · ${ago(g.created_at)}</p><div class="row"><button class="btn ghost" data-action="edit-game" data-id="${g.id}">Editar dados</button>${g.created_by === S.me.id ? `<button class="btn ghost danger" data-action="delete-game" data-id="${g.id}">Excluir</button>` : ""}</div></section>
        </aside>
      </div>`;
  }
  const stat = (big, label, cls = "") => `<div class="gstat"><b class="${cls}">${big}</b><span>${label}</span></div>`;
  return `
    <section class="ghero" style="${bgVar(artUrl(g))}">
      <div class="ghero-in">
        <a href="#/biblioteca" class="back">← Biblioteca</a>
        <div class="gh-row">
          ${poster(g, { cls: "xl", link: false })}
          <div class="gh-info">
            <h1>${esc(g.title)}</h1>
            <p class="gh-sub">${esc([g.genre, g.developers, year(g)].filter(Boolean).join(" · "))}</p>
            <div class="row">
              <button class="btn primary grad" data-action="rate" data-id="${g.id}">${icon("star")} ${mine.rating != null || mine.status ? "Editar minha avaliação" : "Avaliar"}</button>
              ${mine.status ? `<span class="spill big st-${mine.status}">${STATUS[mine.status].label}</span>` : `<button class="btn ghost" data-action="want" data-id="${g.id}" data-s="quero">${icon("plus")} Quero jogar</button>`}
              ${steamId(g) && store.mode === "supabase" ? `<a class="btn ghost" href="https://store.steampowered.com/app/${steamId(g)}/" target="_blank" rel="noopener">Steam ${priceTag(steamId(g))}</a>` : ""}
            </div>
          </div>
        </div>
        <div class="gstats">
          <div class="gstat main"><b class="${scoreClass(a)}">★ ${fmt(a)}<small>/10</small></b><span>${rated(g.id).length} ${rated(g.id).length === 1 ? "avaliação" : "avaliações"}</span></div>
          ${mine.rating != null ? stat(fmt(+mine.rating), "minha nota", scoreClass(+mine.rating)) : ""}
          ${stat(hrs ? `${Math.round(hrs)} h` : "–", "horas do grupo")}
          ${stat(played, "jogaram")}
          ${stat(zer, "zeraram")}
          ${g.metacritic ? stat(g.metacritic, "Metacritic") : ""}
        </div>
      </div>
    </section>
    <div class="page game-page">
      ${S.members.filter((m) => libGame(m.id, steamId(g))).length ? `<p class="muted small lib-owners">Na biblioteca da Steam de: ${S.members.filter((m) => libGame(m.id, steamId(g))).map((m) => `${avatar(m, "sm")} ${esc(m.name)} <span class="muted">(${hoursFmt(libGame(m.id, steamId(g)).playtime)})</span>`).join(" ")}</p>` : ""}
      <div class="tabs">${[["avaliacoes", `Avaliações dos amigos (${es.length})`], ["reviews", `Reviews (${reviews.length})`], ["comentarios", `Comentários (${comments.length})`], ["info", "Informações"]].map(([k, l]) => `<button class="tab ${tab === k ? "on" : ""}" data-action="game-tab" data-k="${k}">${l}</button>`).join("")}</div>
      ${body}
    </div>`;
}

// tabela compacta das notas (usada no painel dos rankings)
function compareTable(gid) {
  const rows = entriesOf(gid).filter((e) => e.rating != null).sort((a, b) => b.rating - a.rating);
  if (!rows.length) return empty("Ninguém deu nota ainda.");
  return `<div class="cmp-list">${rows.map((e) => { const m = member(e.user_id); return `<div class="cl-row">${avatar(m)}<div class="grow"><b>${esc(m.name)}</b><span class="muted small">${e.hours ? `${fmt(+e.hours)} h jogadas` : e.status ? STATUS[e.status].label : ""}</span>${(e.review || "").trim() ? `<q class="small">${esc(e.review.slice(0, 90))}${e.review.length > 90 ? "…" : ""}</q>` : ""}</div><div class="cl-score"><b>${fmt(+e.rating)}<small>/10</small></b><i><em style="width:${+e.rating * 10}%"></em></i></div></div>`; }).join("")}</div>`;
}
function compareBars(gid) { return compareTable(gid); }

/* ================= galera e perfis ================= */
// afinidade de gosto entre duas pessoas: 100% = notas iguais; cai 10 pontos por ponto de diferença média
function affinity(a, b) {
  const diffs = [];
  S.games.forEach((g) => {
    const ea = S.entries.find((e) => e.game_id === g.id && e.user_id === a && e.rating != null);
    const eb = S.entries.find((e) => e.game_id === g.id && e.user_id === b && e.rating != null);
    if (ea && eb) diffs.push(Math.abs(ea.rating - eb.rating));
  });
  return diffs.length ? { pct: Math.max(0, Math.round(100 - avg(diffs) * 10)), n: diffs.length, d: avg(diffs) } : null;
}
function groupAffinity(uid) {
  const v = S.members.filter((m) => m.id !== uid).map((m) => affinity(uid, m.id)).filter(Boolean).map((x) => x.pct);
  return v.length ? Math.round(avg(v)) : null;
}
// títulos que a pessoa ganhou nas categorias especiais
const titlesOf = (uid) => specialWinners().filter((w) => w.m?.id === uid);

function viewMembers() {
  const others = S.members.filter((m) => m.id !== S.me.id);
  const a = S.members.find((m) => m.id === ui.cmpA) || S.me;
  const b = S.members.find((m) => m.id === ui.cmpB && m.id !== a.id) || S.members.find((m) => m.id !== a.id);
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("amigos")}<h1>Amigos</h1><p class="muted">Perfis, títulos e afinidade de gosto entre os ${S.members.length} integrantes.</p></div></div>
    <div class="crew">${S.members.slice().sort((x, y) => (x.id === S.me.id ? -1 : y.id === S.me.id ? 1 : 0)).map((m) => {
      const es = entriesBy(m.id), t = titlesOf(m.id)[0], af = m.id !== S.me.id ? affinity(S.me.id, m.id) : null;
      const playing = es.filter((e) => e.status === "jogando").sort(byDate("updated_at"))[0];
      return `<a href="#/membro/${m.id}" class="crew-card" style="--c:${safeColor(m.color)};${bgVar(memberBanner(m))}">
        <div class="crew-top">${avatar(m, "lg")}<div><b>${esc(m.name)}${m.id === S.me.id ? ` <span class="muted small">(você)</span>` : ""}</b>${t ? `<span class="title-badge">${t.icon} ${esc(t.title)}</span>` : ""}</div></div>
        <div class="crew-nums"><span>${icon("clock")} ${Math.round(memberHours(m.id))} h</span><span>${icon("trophy")} ${es.filter((e) => e.status === "zerado").length} zerados</span><span>${icon("star")} ${fmt(avg(es.filter((e) => e.rating != null).map((e) => +e.rating)))}</span></div>
        <div class="crew-foot">${af ? `<span class="aff">${icon("heart")} ${af.pct}% de afinidade com você</span>` : m.id === S.me.id ? `<span class="muted small">${groupAffinity(m.id) != null ? `${groupAffinity(m.id)}% de afinidade com o grupo` : "Dê notas para calcular sua afinidade"}</span>` : `<span class="muted small">Sem jogos avaliados em comum</span>`}${playing ? `<span class="muted small">jogando ${esc(gameById(playing.game_id)?.title || "")}</span>` : ""}</div>
      </a>`;
    }).join("")}</div>

    ${b ? `<section class="sec card versus">
      <div class="versus-head">
        <h2>Comparação lado a lado</h2>
        <div class="row">${memberSelect("cmpA", a.id)}<span class="muted">vs</span>${memberSelect("cmpB", b.id)}</div>
      </div>
      ${(() => {
        const af = affinity(a.id, b.id);
        const both = S.games.filter((g) => [a.id, b.id].every((u) => S.entries.some((e) => e.game_id === g.id && e.user_id === u && e.rating != null)));
        const sc = (u, g) => +S.entries.find((e) => e.game_id === g.id && e.user_id === u).rating;
        const worst = both.slice().sort((x, y) => Math.abs(sc(a.id, y) - sc(b.id, y)) - Math.abs(sc(a.id, x) - sc(b.id, x)))[0];
        return `<div class="chips static">${af ? `<span class="chip">Afinidade de gosto: <b>${af.pct}%</b></span><span class="chip">${af.n} jogos em comum</span><span class="chip">Diferença média: <b>${fmt(af.d)}</b></span>` : `<span class="chip">Nenhum jogo avaliado pelos dois ainda</span>`}</div>
        <div class="versus-body">
          <div><span class="mini-label">Gêneros que cada um joga</span>${radar([a, b])}</div>
          <div><span class="mini-label">Jogos em comum e notas</span>
            ${both.length ? `<div class="vs-list">${both.slice(0, 8).map((g) => { const x = sc(a.id, g), y = sc(b.id, g), d = Math.abs(x - y); return `<div class="vs-row">${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="glink grow">${esc(g.title)}</a><span class="pill" style="--c:${safeColor(a.color)}">★ ${fmt(x)}</span><span class="pill" style="--c:${safeColor(b.color)}">★ ${fmt(y)}</span><b class="${d >= 3 ? "down" : d <= 1 ? "up" : ""}">Δ ${fmt(d)}</b></div>`; }).join("")}</div>` : empty("Quando os dois avaliarem o mesmo jogo, ele aparece aqui.")}
            ${worst && Math.abs(sc(a.id, worst) - sc(b.id, worst)) >= 2 ? `<p class="muted small">Maior divergência: <b>${esc(worst.title)}</b> (${fmt(sc(a.id, worst))} vs ${fmt(sc(b.id, worst))})</p>` : ""}
            ${a.id === S.me.id || b.id === S.me.id ? `<a href="#/comparar/${a.id === S.me.id ? b.id : a.id}" class="linklike">Ver comparação completa →</a>` : ""}
          </div>
        </div>`;
      })()}
    </section>` : ""}
  </div>`;
}
const memberSelect = (key, sel) => `<select data-change="${key}" aria-label="Integrante">${S.members.map((m) => `<option value="${m.id}" ${m.id === sel ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select>`;

// radar: quanto cada pessoa joga dos gêneros principais do grupo
function radar(people) {
  const axes = genreCounts().slice(0, 6).map(([g]) => g);
  if (axes.length < 3) return empty("Precisa de pelo menos 3 gêneros jogados para montar o radar.");
  const data = people.map((m) => { const c = Object.fromEntries(genreCounts(m.id)); return axes.map((g) => c[g] || 0); });
  const max = Math.max(1, ...data.flat());
  const R = 90, C = 130, pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
  const ring = (f) => axes.map((_, i) => pt(i, R * f).join(",")).join(" ");
  return `<svg class="radar" viewBox="0 0 260 260" role="img" aria-label="Radar de gêneros">
    ${[0.33, 0.66, 1].map((f) => `<polygon points="${ring(f)}" class="rg"/>`).join("")}
    ${axes.map((g, i) => { const [x, y] = pt(i, R); const [lx, ly] = pt(i, R + 22); return `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="rg"/><text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle">${esc(g)}</text>`; }).join("")}
    ${data.map((vals, k) => `<polygon points="${vals.map((v, i) => pt(i, (v / max) * R).join(",")).join(" ")}" style="fill:${safeColor(people[k].color)}33;stroke:${safeColor(people[k].color)}" class="rp"/>`).join("")}
  </svg><div class="sc-key">${people.map((m) => `<span><i style="--c:${safeColor(m.color)}"></i>${esc(m.name)}</span>`).join("")}</div>`;
}

const SHELVES = [["zerado", "Zerados"], ["jogando", "Jogando agora"], ["pausado", "Pausados"], ["comprar", "Quero comprar"], ["quero", "Quero jogar"], ["largado", "Abandonados"], ["notas", "Ranking pessoal"], ["reviews", "Reviews"], ["conquistas", "Conquistas"], ["stats", "Estatísticas"]];
const PROFILE_TABS = SHELVES;

// cartão grande com capa em pé, nota, horas e trecho da review (perfil)
function bigCard(g, e) {
  return `<a href="#/jogo/${g.id}" class="bcard">
    ${poster(g, { link: false, overlay: e.status ? `<span class="gc-pill st-${e.status}">${STATUS[e.status].label}</span>` : "" })}
    <div class="bc-body"><b>${esc(g.title)}</b>
      <span class="bc-meta">${e.rating != null ? `<em>★ ${fmt(+e.rating)}</em>/10` : ""}${e.hours ? `<span>${icon("clock")} ${fmt(+e.hours)} h</span>` : ""}${e.finished_on && e.status === "zerado" ? `<span class="muted">${fmtDate(e.finished_on)}</span>` : ""}</span>
      ${(e.review || "").trim() ? `<q>${esc(e.review.slice(0, 110))}${e.review.length > 110 ? "…" : ""}</q>` : ""}
    </div></a>`;
}

function viewMember(id) {
  const m = S.members.find((x) => x.id === id);
  if (!m) return `<div class="center-box"><h2>Membro não encontrado</h2></div>`;
  const es = entriesBy(m.id);
  const rs = es.filter((e) => e.rating != null);
  const favs = es.filter((e) => e.favorite).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).map((e) => gameById(e.game_id)).filter(Boolean);
  const gAff = groupAffinity(m.id), myAff = m.id !== S.me.id ? affinity(S.me.id, m.id) : null;
  const titles = titlesOf(m.id);
  const platforms = (m.platforms || "").split(",").map((x) => x.trim()).filter(Boolean);
  const tab = SHELVES.some(([k]) => k === ui.profTab) ? ui.profTab : "zerado";
  const ach = achievements(m.id);
  const nums = [["clock", `${Math.round(memberHours(m.id))} h`, "horas jogadas"], ["trophy", es.filter((e) => e.status === "zerado").length, "jogos zerados"], ["star", fmt(avg(rs.map((e) => +e.rating))), "nota média"], ["grid", es.length + libOf(m.id).filter((l) => !es.some((e) => steamId(gameById(e.game_id)) === l.appid)).length, "jogos na biblioteca"]];
  const count = (k) => (k === "notas" ? rs.length : k === "reviews" ? es.filter((e) => (e.review || "").trim()).length : k === "conquistas" ? ach.filter((a) => a.ok).length : k === "stats" ? "" : es.filter((e) => e.status === k).length);
  let body;
  if (tab === "notas") {
    const l = rs.slice().sort((a, b) => b.rating - a.rating);
    body = l.length ? `<ol class="rank big-rank">${l.map((e, i) => { const g = gameById(e.game_id); return g ? `<li><span class="pos p${i + 1}">${i + 1}</span>${artBox(g, "rk-art")}<a href="#/jogo/${g.id}" class="grow glink">${esc(g.title)}</a><span class="hide-sm">${catChips(e)}</span>${score(+e.rating)}</li>` : ""; }).join("")}</ol>` : empty("Sem notas ainda.");
  } else if (tab === "reviews") {
    const l = es.filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
    body = l.length ? `<div class="review-grid">${l.map(reviewCard).join("")}</div>` : empty("Nenhuma review ainda.");
  } else if (tab === "conquistas") {
    body = `${goalCard(m)}<div class="medals">${ach.map(medal).join("")}</div>`;
  } else if (tab === "stats") {
    const cm = CATS.map(([k, l]) => [l, avg(es.filter((e) => e[k] != null).map((e) => +e[k]))]);
    body = `<div class="dash-grid"><section class="panel"><h2 class="panel-t">Atividade em ${ui.statsYear}</h2>${lineChart(ui.statsYear, m.id)}</section>
      <section class="panel"><h2 class="panel-t">Como ${m.id === S.me.id ? "você avalia" : "avalia"}</h2>${cm.some(([, v]) => v != null) ? `<div class="cat-means big">${cm.map(([l, v]) => `<div><span class="mid-num ${scoreClass(v)}">${fmt(v)}</span><span class="muted small">${l}</span></div>`).join("")}</div>` : empty("Sem notas ainda.")}</section></div>
      <section class="panel sec"><h2 class="panel-t">Zerados por mês em ${ui.statsYear}</h2>${monthChart(ui.statsYear, m.id)}</section>`;
  } else {
    const l = es.filter((e) => e.status === tab).sort((a, b) => String(b.finished_on || b.updated_at).localeCompare(String(a.finished_on || a.updated_at)));
    body = l.length ? `<div class="bcards">${l.map((e) => { const g = gameById(e.game_id); return g ? bigCard(g, e) : ""; }).join("")}</div>` : empty("Nada aqui ainda.");
    if (tab === "zerado" || tab === "jogando") body += steamLibrarySection(m);
  }
  const recentAch = ach.filter((a) => a.ok).slice(-3).reverse();
  return `
    <section class="pf-banner" style="${bgVar(memberBanner(m))}"></section>
    <div class="page pf-page">
      <section class="pf-head panel" style="--c:${safeColor(m.color)}">
        ${avatar(m, "xxl")}
        <div class="pf-id">
          ${scopeChip(m.id === S.me.id ? "eu" : "amigos")}
          <h1>${esc(m.name)}</h1>
          <p class="muted small">${m.created_at ? `Membro desde ${new Date(m.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}` : ""}${gAff != null ? ` · ${gAff}% de afinidade com o grupo` : ""}${myAff ? ` · <b class="aff-inline">${myAff.pct}% com você</b>` : ""}</p>
          ${m.bio ? `<p class="pf-bio">${esc(m.bio)}</p>` : ""}
          <div class="tags">${titles.map((t) => `<span class="title-badge">${t.icon} ${esc(t.title)}</span>`).join("")}${platforms.map((p) => `<span class="tag plat">${esc(p)}</span>`).join("")}</div>
          <div class="row">${m.id === S.me.id ? `<a href="#/perfil" class="btn ghost small-btn">${icon("gear")} Editar perfil</a>` : `<a href="#/comparar/${m.id}" class="btn primary small-btn">Comparar comigo</a>`}</div>
        </div>
        <div class="pf-stats">${nums.map(([i, v, l]) => `<div>${icon(i)}<b>${v}</b><span>${l}</span></div>`).join("")}</div>
      </section>
      <div class="pf-grid">
        <div>
          <div class="tabs scroll">${SHELVES.map(([k, l]) => `<button class="tab ${tab === k ? "on" : ""}" data-action="prof-tab" data-k="${k}">${l}${count(k) !== "" ? ` <span class="muted">${count(k)}</span>` : ""}</button>`).join("")}</div>
          ${body}
        </div>
        <aside>
          <section class="panel sec"><h2 class="panel-t">Gêneros mais jogados</h2>${hoursDonut(m.id)}</section>
          <section class="panel sec"><h2 class="panel-t">${icon("heart")} Favoritos</h2>${favs.length ? `<div class="favs">${favs.slice(0, 3).map((g, i) => `<div class="fav">${poster(g)}<span class="fav-n">${i + 1}</span></div>`).join("")}</div>` : empty(m.id === S.me.id ? "Marque o coração ao avaliar um jogo." : "Nenhum favorito ainda.")}</section>
          ${goalCard(m)}
          <section class="panel sec"><h2 class="panel-t">${icon("trophy")} Conquistas recentes</h2>${recentAch.length ? recentAch.map((a) => `<div class="ach-row"><span class="md-ico ok-ico">${a.icon}</span><div><b>${esc(a.name)}</b><span class="muted small">${esc(a.desc)}</span></div></div>`).join("") : empty("Nenhuma ainda.")}</section>
        </aside>
      </div>
    </div>`;
}

/* lista de desejos (versão com destaques) */
function wishHighlights() {
  const N = S.members.length;
  const wish = S.games.map((g) => ({ g, es: entriesOf(g.id).filter(wants) })).filter((x) => x.es.length).sort((a, b) => b.es.length - a.es.length);
  if (!wish.length) return "";
  wish.forEach(({ g }) => priceTag(steamId(g)));
  const top = wish.slice(0, 3);
  const byMember = S.members.map((m) => ({ m, gs: S.games.filter((g) => entriesOf(g.id).some((e) => e.user_id === m.id && wants(e))) })).filter((x) => x.gs.length);
  const coop = wish.filter((x) => x.es.length >= 2).slice(0, 4);
  return `<section class="panel sec"><h2 class="panel-t">Desejos com maior interesse</h2>
      <div class="wish-top">${top.map(({ g, es }) => { const p = priceCache[steamId(g)]?.p; return `<a href="#/jogo/${g.id}" class="wt">
        ${artBox(g, "wt-art", `<span class="wt-pill">🔥 ${es.length === N && N > 1 ? "Todo o grupo quer" : `${es.length} ${es.length === 1 ? "amigo quer" : "amigos querem"}`}</span><span class="wt-tag">${es.some((e) => e.status === "comprar") ? "Comprar" : "Desejo"}</span>`)}
        <div class="wt-body"><b>${esc(g.title)}</b><span class="who-names">${es.map((e) => `${avatar(member(e.user_id), "sm")} ${esc(member(e.user_id).name)}`).join(" ")}</span>
          <span class="wt-foot"><span class="muted small">${p?.discount > 0 ? `Promoção: -${p.discount}% na Steam!` : es.length === N && N > 1 ? "Unanimidade no grupo" : esc((g.genre || "").split(",")[0] || "")}</span>${priceTag(steamId(g))}</span></div></a>`; }).join("")}</div>
    </section>
    <div class="dash-grid">
      <section class="panel"><h2 class="panel-t">Quem quer o quê</h2>${byMember.map(({ m, gs }) => `<div class="wq-row">${avatar(m)}<span class="wq-name">${esc(m.name)} quer:</span><div class="wq-strip">${gs.slice(0, 4).map((g) => `<a href="#/jogo/${g.id}" title="${esc(g.title)}">${artBox(g, "wq-art")}</a>`).join("")}</div></div>`).join("")}</section>
      <section class="panel"><h2 class="panel-t">Oportunidades de jogar junto</h2>${coop.length ? coop.map(({ g, es }) => `<a href="#/jogo/${g.id}" class="coop">${artBox(g, "pn-art")}<div class="grow"><b>${esc(g.title)}</b><span class="muted small">${es.length} amigos querem (${es.map((e) => esc(member(e.user_id).name)).join(", ")})</span><span class="up small">${es.length === 2 ? "Ótimo para dupla!" : `Dá para jogar em ${es.length}!`}</span></div></a>`).join("") : empty("Quando 2 ou mais quiserem o mesmo jogo, aparece aqui.")}</section>
    </div>`;
}

// cartão de jogo da biblioteca: status e nota em cima da capa, nome embaixo
function libCard(g, e, value) {
  const v = value !== undefined ? value : e?.rating;
  const overlay = `<span class="pc-foot">${e?.status ? `<span class="tag-st st-${e.status}">${STATUS[e.status].label}</span>` : "<span></span>"}${v != null ? `<span class="pc-score">★ ${fmt(v)}</span>` : ""}</span>`;
  return `<div class="lib-card">${poster(g, { overlay })}<a href="#/jogo/${g.id}" class="lc-title">${esc(g.title)}</a></div>`;
}

// meta anual de jogos zerados
function goalCard(m) {
  const y = String(new Date().getFullYear());
  const goal = +m.year_goal || 12;
  const done = entriesBy(m.id).filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(y));
  const pct = Math.min(100, Math.round((done.length / goal) * 100));
  return `<section class="sec card goal">
    <div class="ring" style="--p:${pct}"><div><b>${pct}%</b><span>${done.length}/${goal}</span></div></div>
    <div class="grow"><span class="mini-label">Desafio ${y}</span><h3>Zerar ${goal} jogos</h3>
      <p class="muted small">${done.length >= goal ? "Meta batida! 🎉" : `Faltam ${goal - done.length}. Conta só quem tem a data em “Zerei em”.`}${m.id === S.me.id ? ` <a href="#/perfil" class="linklike">mudar meta</a>` : ""}</p>
      <div class="mini-row wrap">${done.map((e) => gameById(e.game_id)).filter(Boolean).slice(0, 12).map((g) => poster(g, { cls: "xs" })).join("")}</div></div>
  </section>`;
}
const medal = (a) => `<div class="medal ${a.ok ? "ok" : ""}"><span class="md-ico">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small>${a.ok ? `<span class="md-state">Desbloqueada</span>` : `<span class="md-prog"><i style="width:${Math.min(100, (a.cur / a.target) * 100)}%"></i></span><span class="md-state muted">${Math.min(a.cur, a.target)}/${a.target}</span>`}</div></div>`;

function steamLibrarySection(m) {
  const lib = libOf(m.id).slice().sort((a, b) => b.playtime - a.playtime);
  if (!lib.length) {
    return m.id === S.me.id && store.mode === "supabase"
      ? `<section class="sec"><h2 class="sec-title">Biblioteca da Steam</h2><p class="muted">Importe seus jogos e horas da Steam em <a href="#/perfil" class="linklike">Editar perfil</a>.</p></section>`
      : "";
  }
  const total = lib.reduce((s, l) => s + l.playtime, 0);
  const played = lib.filter((l) => l.playtime > 0).length;
  const top = lib.slice(0, 12);
  return `<section class="sec">
    <h2 class="sec-title">Biblioteca da Steam <span class="muted count">${lib.length} jogos · ${played} jogados · ${Math.round(total / 60)} h</span></h2>
    <div class="poster-grid">${top.map((l) => {
      const g = steamGame(l.appid);
      const fake = { title: l.name, cover_url: steamImg(l.appid), background_url: steamImg(l.appid, "header") };
      const overlay = `<span class="hours-badge">${hoursFmt(l.playtime)}</span>`;
      return `<div class="grid-item">${g ? poster(g, { overlay }) : poster(fake, { link: false, overlay })}
        <div class="gi-txt"><span class="gi-title">${esc(l.name)}</span>
        ${g ? `<span class="muted small">na lista do grupo</span>` : m.id === S.me.id ? `<button class="linklike small" data-action="add-steam" data-appid="${l.appid}" data-name="${esc(l.name)}">+ Avaliar</button>` : ""}</div></div>`;
    }).join("")}</div>
    ${lib.length > 12 ? `<button class="btn ghost" data-action="lib-all">${ui.libAll ? "Esconder lista completa" : `Ver todos os ${lib.length} jogos`}</button>` : ""}
    ${ui.libAll ? `<ol class="lib-list">${lib.map((l) => { const g = steamGame(l.appid); return `<li><span class="grow">${g ? `<a href="#/jogo/${g.id}" class="glink">${esc(l.name)}</a>` : esc(l.name)}</span><span class="muted small">${l.playtime ? hoursFmt(l.playtime) : "nunca jogado"}</span>${!g && m.id === S.me.id ? `<button class="linklike small" data-action="add-steam" data-appid="${l.appid}" data-name="${esc(l.name)}">+ Avaliar</button>` : ""}</li>`; }).join("")}</ol>` : ""}
  </section>`;
}

// adiciona à lista do grupo um jogo da biblioteca da Steam (com os dados do RAWG, quando acha)
async function addFromSteam(appid, name, btn) {
  const existing = steamGame(appid);
  if (existing) { location.hash = `#/jogo/${existing.id}`; return; }
  btn && (btn.disabled = true, btn.textContent = "Adicionando…");
  try {
    let g = null;
    if (hasRawg()) {
      const res = await searchGames(name);
      const norm = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
      const hit = res.find((r) => norm(r.title) === norm(name)) || res[0];
      if (hit) {
        const known = S.games.find((x) => x.rawg_id === hit.rawg_id);
        if (known) { location.hash = `#/jogo/${known.id}`; return; }
        g = await gameDetails(hit.rawg_id);
      }
    }
    g = { ...(g || { title: name, background_url: steamImg(appid, "header") }), cover_url: steamImg(appid), steam_appid: appid };
    const created = await store.addGame(g);
    const lib = libGame(S.me.id, appid);
    if (lib?.playtime) await store.saveEntry(created.id, { hours: Math.round(lib.playtime / 6) / 10 });
    await refresh();
    toast(`${g.title} adicionado! Dê sua nota.`);
    location.hash = `#/jogo/${created.id}`;
  } catch (e) {
    toast("Erro ao adicionar: " + e.message);
    btn && (btn.disabled = false, btn.textContent = "+ Avaliar");
  }
}

async function importSteam(btn) {
  const input = document.getElementById(btn.dataset.input || "steam-profile");
  const profile = input.value.trim();
  if (!profile) { toast("Cole o link do seu perfil da Steam."); input.focus(); return; }
  btn.disabled = true; btn.textContent = "Importando…";
  try {
    const res = await store.steam("library", { profile });
    await store.saveLibrary(res.games);
    await store.updateMe({ steam_id: res.steamid });
    await refresh();
    if ($modal.querySelector(".onb")) closeOnboarding();
    toast(`${res.games.length} jogos importados da Steam${res.persona ? ` (${res.persona})` : ""}!`);
    await syncSteamToLibrary();
  } catch (e) {
    toast("Erro: " + e.message);
  }
  btn.disabled = false; btn.textContent = "Importar biblioteca";
}

// traz os jogos jogados da biblioteca da Steam para a biblioteca do site (com capa, arte, gênero e horas)
async function syncSteamToLibrary() {
  const lib = libOf(S.me.id).filter((l) => l.playtime >= 30).sort((a, b) => b.playtime - a.playtime).slice(0, 200);
  const todo = lib.filter((l) => !myEntry(steamGame(l.appid)?.id));
  if (!todo.length) { toast("Seus jogos da Steam já estão na biblioteca."); return; }
  $modal.innerHTML = `<div class="modal-bg"></div><div class="modal-box small-box sync-box" role="dialog" aria-modal="true">
    <h2>Trazendo seus jogos da Steam</h2><p class="muted small">Buscando capa, gênero e lançamento de cada jogo. Pode levar um minutinho.</p>
    <div class="hype big"><i><em id="sync-bar" style="width:0%"></em></i><span class="small" id="sync-txt">0 de ${todo.length}</span></div></div>`;
  const clean = (t) => t.replace(/[™®©]/g, "").trim();
  const norm = (t) => clean(t).toLowerCase().replace(/[^a-z0-9]/g, "");
  const recent = Date.now() - 21 * 864e5;
  let done = 0, added = 0;
  for (const l of todo) {
    try {
      let g = steamGame(l.appid);
      if (!g) {
        let hit = null;
        if (hasRawg()) { const res = await searchGames(clean(l.name)); hit = res.find((r) => norm(r.title) === norm(l.name)) || res.find((r) => norm(r.title).startsWith(norm(l.name)) || norm(l.name).startsWith(norm(r.title))) || null; }
        g = hit && S.games.find((x) => x.rawg_id === hit.rawg_id);
        if (!g) {
          g = await store.addGame({
            title: clean(l.name), steam_appid: l.appid, rawg_id: hit?.rawg_id ?? null,
            cover_url: steamImg(l.appid), background_url: hit?.image || steamImg(l.appid, "header"),
            released: hit?.released || null, metacritic: hit?.metacritic || null,
            genre: (hit?.genres || []).join(", "), platform: (hit?.platforms || ["PC"]).join(", "),
          });
          S.games.push({ ...g, screenshots: [], stores: [] });
          added++;
        }
      }
      if (!myEntry(g.id)) {
        const entry = { hours: Math.round(l.playtime / 6) / 10, status: l.last_played && new Date(l.last_played) > recent ? "jogando" : null };
        await store.saveEntry(g.id, entry);
        S.entries.push({ game_id: g.id, user_id: S.me.id, ...entry, updated_at: new Date().toISOString() });
      }
    } catch (e) { console.warn("Steam → biblioteca:", l.name, e.message); }
    done++;
    const bar = document.getElementById("sync-bar"); if (bar) bar.style.width = `${(done / todo.length) * 100}%`;
    const txt = document.getElementById("sync-txt"); if (txt) txt.textContent = `${done} de ${todo.length} · ${esc(clean(l.name))}`;
  }
  closeModal();
  await refresh();
  toast(`Pronto! ${done} jogos da Steam na sua biblioteca${added ? ` (${added} novos no grupo)` : ""}.`);
}

/* ================= comparar ================= */
function viewCompare(id) {
  const other = S.members.find((x) => x.id === id);
  if (!other || other.id === S.me.id) return `<div class="center-box"><h2>Escolha alguém para comparar</h2><a href="#/membros" class="btn">Ver a galera</a></div>`;
  const me = S.me;
  const mine = Object.fromEntries(entriesBy(me.id).map((e) => [e.game_id, e]));
  const theirs = Object.fromEntries(entriesBy(other.id).map((e) => [e.game_id, e]));
  const both = Object.keys(mine).filter((gid) => mine[gid].rating != null && theirs[gid]?.rating != null && gameById(gid));
  const diffs = both.map((gid) => Math.abs(mine[gid].rating - theirs[gid].rating));
  const agree = diffs.length ? Math.max(0, Math.round(100 - avg(diffs) * 10)) : null;
  const played = (e) => e && (e.rating != null || ["jogando", "zerado", "largado"].includes(e.status));
  const onlyThem = Object.keys(theirs).filter((gid) => played(theirs[gid]) && !played(mine[gid]) && gameById(gid)).sort((a, b) => (theirs[b].rating ?? -1) - (theirs[a].rating ?? -1));
  const onlyMe = Object.keys(mine).filter((gid) => played(mine[gid]) && !played(theirs[gid]) && gameById(gid)).sort((a, b) => (mine[b].rating ?? -1) - (mine[a].rating ?? -1));
  const catDiff = CATS.map(([k, l]) => { const d = both.filter((gid) => mine[gid][k] != null && theirs[gid][k] != null).map((gid) => mine[gid][k] - theirs[gid][k]); return [l, avg(d), d.length]; });
  const sortedBoth = both.slice().sort((a, b) => Math.abs(theirs[b].rating - mine[b].rating) - Math.abs(theirs[a].rating - mine[a].rating));

  return `<div class="page">
    <section class="vs-head">
      <a href="#/membro/${me.id}" class="vs-side">${avatar(me, "xl")}<b>${esc(me.name)}</b></a>
      <div class="vs-mid">${agree != null ? `<span class="agree">${agree}%</span><span class="muted">de concordância</span><span class="muted small">${both.length} jogo(s) que os dois avaliaram</span>` : `<span class="muted">Vocês ainda não avaliaram nenhum jogo em comum.</span>`}</div>
      <a href="#/membro/${other.id}" class="vs-side">${avatar(other, "xl")}<b>${esc(other.name)}</b></a>
    </section>

    ${catDiff.some(([, v]) => v != null) ? `<div class="cat-diff">${catDiff.map(([l, v, n]) => v == null ? "" : `<div class="card"><span class="muted small">${l}</span><b>${Math.abs(v) < 0.5 ? "Vocês pensam igual" : v > 0 ? `${esc(me.name)} é mais generoso` : `${esc(other.name)} é mais generoso`}</b><span class="muted small">diferença média de ${fmt(Math.abs(v))} em ${n} jogo(s)</span></div>`).join("")}</div>` : ""}

    ${both.length ? `<section class="sec">
      <h2 class="sec-title">Jogos em comum</h2>
      <div class="table-wrap"><table class="cmp vs-table">
        <thead><tr><th>Jogo</th><th>${avatar(me, "sm")} ${esc(me.name)}</th><th>${avatar(other, "sm")} ${esc(other.name)}</th><th>Diferença</th></tr></thead>
        <tbody>${sortedBoth.map((gid) => { const g = gameById(gid), a = +mine[gid].rating, b = +theirs[gid].rating, d = a - b; return `<tr>
          <th><span class="row tight">${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="glink">${esc(g.title)}</a></span></th>
          <td class="num">${score(a)}<div class="hide-sm">${catChips(mine[gid])}</div></td><td class="num">${score(b)}<div class="hide-sm">${catChips(theirs[gid])}</div></td>
          <td class="num"><b class="${Math.abs(d) >= 3 ? "down" : Math.abs(d) <= 1 ? "up" : ""}">${d > 0 ? "+" : ""}${fmt(d)}</b></td></tr>`; }).join("")}</tbody>
      </table></div>
    </section>` : ""}

    <div class="cols even">
      <section class="sec">
        <h2 class="sec-title">${esc(other.name)} jogou e você não</h2>
        ${onlyThem.length ? `<div class="feed">${onlyThem.slice(0, 12).map((gid) => { const g = gameById(gid), e = theirs[gid]; return `<div class="act">${poster(g, { cls: "sm" })}<div class="act-body"><a href="#/jogo/${g.id}" class="glink"><b>${esc(g.title)}</b></a>
          <div class="row tight">${e.status ? `<span class="tag-st st-${e.status}">${STATUS[e.status].label}</span>` : ""}${e.rating != null ? `${stars(e.rating, "sm")} ${catChips(e)}` : ""}</div>
          ${(e.review || "").trim() ? `<p class="act-review">“${esc(e.review.slice(0, 200))}${e.review.length > 200 ? "…" : ""}”</p>` : ""}
          ${mine[gid]?.status === "quero" || mine[gid]?.status === "comprar" ? `<span class="tag-st st-quero">está na sua lista</span>` : ""}</div></div>`; }).join("")}</div>` : empty("Nada por aqui.")}
      </section>
      <section class="sec">
        <h2 class="sec-title">Você jogou e ${esc(other.name)} não</h2>
        ${onlyMe.length ? `<div class="poster-grid small-grid">${onlyMe.slice(0, 12).map((gid) => { const g = gameById(gid), e = mine[gid]; return `<div class="grid-item">${poster(g)}<div class="gi-txt">${e.rating != null ? stars(e.rating, "sm") : `<span class="gi-title">${esc(g.title)}</span>`}</div></div>`; }).join("")}</div>` : empty("Nada por aqui.")}
      </section>
    </div>
  </div>`;
}

/* ================= rankings ================= */
function viewRankings() {
  const tab = ui.rankTab;
  const tabs = [["jogos", "Todos os jogos"], ["comum", "Jogos em comum"], ["jogadores", "Jogadores"], ["generos", "Por gênero"], ["categorias", "Categorias especiais"]];
  let body = "";
  if (tab === "jogos" || tab === "comum") {
    const key = ui.rankCat;
    const minVotes = tab === "comum" ? Math.min(2, S.members.length) : 1;
    const group = S.games.map((g) => ({ g, v: catAvg(g.id, key), n: entriesOf(g.id).filter((e) => e[key] != null).length }))
      .filter((x) => x.v != null && x.n >= minVotes).sort((a, b) => b.v - a.v || b.n - a.n);
    const q = ui.rankQ.trim().toLowerCase();
    const list = group.filter((x) => !q || x.g.title.toLowerCase().includes(q));
    const sel = gameById(ui.rankSel) && list.some((x) => x.g.id === ui.rankSel) ? gameById(ui.rankSel) : list[0]?.g;
    body = `
      <div class="toolbar">
        <div class="seg small-seg">${[["rating", "Nota geral"], ...CATS].map(([k, l]) => `<button class="${key === k ? "on" : ""}" data-action="rank-cat" data-k="${k}">${l}</button>`).join("")}</div>
        <div class="tb-search">${icon("search")}<input id="q" type="search" placeholder="Buscar jogo…" value="${esc(ui.rankQ)}" data-input="rankQ"></div>
      </div>
      ${list.length ? `<div class="rank-wrap">
        <section class="panel">
          <h2 class="panel-t">Ranking de jogos${tab === "comum" ? " · avaliados por 2 ou mais" : ""}</h2>
          <div class="rk-head"><span>#</span><span>Jogo</span><span>Média</span><span class="hide-sm">Amigos</span></div>
          <div class="rk-list">${list.map(({ g, v, n }, i) => `
            <button class="rk-row ${i < 3 ? `podium p${i + 1}` : ""} ${sel?.id === g.id ? "sel" : ""}" data-action="rank-sel" data-id="${g.id}">
              <span class="rk-pos">${i < 3 ? `<span class="medal-n">${i + 1}</span>` : i + 1}</span>
              <span class="rk-game">${artBox(g, "rk-art")}<span><b>${esc(g.title)}</b><small class="muted">${esc((g.genre || "").split(",")[0] || year(g))} · ${n} ${n === 1 ? "nota" : "notas"}</small></span></span>
              <span class="rk-avg ${scoreClass(v)}">${fmt(v)}</span>
              <span class="rk-friends hide-sm">${S.members.map((m) => { const e = entriesOf(g.id).find((x) => x.user_id === m.id && x[key] != null); return `<span class="rk-f ${e ? "" : "off"}">${avatar(m, "sm")}<small>${e ? fmtInt(e[key]) : "–"}</small></span>`; }).join("")}</span>
            </button>`).join("")}</div>
        </section>
        ${sel ? `<aside class="panel rk-side">
          <div class="rs-hero" style="${bgVar(artUrl(sel))}"><div>${poster(sel, { cls: "sm", link: false })}<div><b>${esc(sel.title)}</b><span class="muted small">${esc([sel.genre, year(sel)].filter(Boolean).join(" · "))}</span><span class="rs-score">${fmt(gameAvg(sel.id))} <small>/10 · ${rated(sel.id).length} avaliações</small></span></div></div></div>
          <h3 class="panel-t">Comparação entre amigos</h3>
          ${compareTable(sel.id)}
          <div class="rs-foot"><div><span class="muted small">Média do grupo</span><b>${fmt(gameAvg(sel.id))}</b></div><div><span class="muted small">Total jogado</span><b>${Math.round(groupHours(sel.id))} h</b></div><div><span class="muted small">Zeraram</span><b>${entriesOf(sel.id).filter((e) => e.status === "zerado").length}/${S.members.length}</b></div></div>
          <a href="#/jogo/${sel.id}" class="btn ghost wide">Abrir página do jogo</a>
        </aside>` : ""}
      </div>` : empty(tab === "comum" ? "Nenhum jogo foi avaliado por 2 ou mais pessoas ainda." : "Ninguém deu nota nesta categoria ainda.")}
`;
  } else if (tab === "jogadores") {
    const metric = ui.rankMetric;
    const rows = playerRank(metric);
    const max = Math.max(...rows.map((r) => r.v), 1);
    body = `
      <div class="seg small-seg">${[["zerados", "Mais zerados"], ["horas", "Mais horas"], ["notas", "Mais notas"], ["reviews", "Mais reviews"], ["media", "Nota média"]].map(([k, l]) => `<button class="${metric === k ? "on" : ""}" data-action="rank-metric" data-k="${k}">${l}</button>`).join("")}</div>
      ${rows.length >= 3 ? `<div class="podium3">${[1, 0, 2].map((i) => rows[i] ? `<a href="#/membro/${rows[i].m.id}" class="pd pd${i + 1}">${avatar(rows[i].m, "xl")}<b>${esc(rows[i].m.name)}</b><span>${rows[i].label}</span><div class="pd-step">${i + 1}</div></a>` : "").join("")}</div>` : ""}
      <section class="panel sec">
        <ol class="prank big">${rows.map(({ m, v, label }, i) => `<li style="--c:${safeColor(m.color)}"><span class="pos p${i + 1}">${i + 1}</span>${avatar(m, "lg")}<div class="grow"><a href="#/membro/${m.id}" class="mlink">${esc(m.name)}</a><i class="pbar" style="width:${Math.max(0, (v / max) * 100)}%"></i></div><b>${label}</b></li>`).join("")}</ol>
      </section>`;
  } else if (tab === "generos") {
    const rows = genreCounts();
    const avgBy = {};
    S.games.forEach((g) => { const a = gameAvg(g.id); (g.genre || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((k) => { (avgBy[k] ||= []); if (a != null) avgBy[k].push({ g, a }); }); });
    const best = Object.entries(avgBy).filter(([, v]) => v.length).map(([k, v]) => [k, avg(v.map((x) => x.a)), v.length, v.sort((x, y) => y.a - x.a)[0].g]).sort((a, b) => b[1] - a[1]);
    body = `<div class="genre-cards">${best.map(([k, a, n, top]) => `<a href="#/jogo/${top.id}" class="genre-card">${artBox(top, "gn-art")}<div><span class="mini-label">${esc(k)}</span><b class="${scoreClass(a)}">★ ${fmt(a)}</b><span class="muted small">${n} jogo(s) · melhor: ${esc(top.title)}</span></div></a>`).join("") || empty("Sem dados.")}</div>
      <div class="dash-grid"><section class="panel"><h2 class="panel-t">Mais jogados</h2>${genreDonut()}</section><section class="panel"><h2 class="panel-t">Quem joga o quê</h2>${groupGenreChart(8)}</section></div>`;
  } else {
    body = `<div class="special-grid">${specialCards().join("")}</div>`;
  }
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("grupo")}<h1>${icon("trophy")} Rankings do grupo</h1><p class="muted">Como o grupo avalia e compara os jogos que jogou.</p></div></div>
    <div class="seg">${tabs.map(([k, l]) => `<button class="${tab === k ? "on" : ""}" data-action="rank-tab" data-k="${k}">${l}</button>`).join("")}</div>
    ${body}
  </div>`;
}

// destaques: quem é o quê no grupo
function specialWinners() {
  const per = S.members.map((m) => {
    const es = entriesBy(m.id), rs = es.filter((e) => e.rating != null).map((e) => +e.rating);
    return { m, z: es.filter((e) => e.status === "zerado").length, h: memberHours(m.id), avg: avg(rs), n: rs.length, rev: es.filter((e) => (e.review || "").trim()).length, g: genreCounts(m.id).length, wish: es.filter((e) => e.status === "quero" || e.status === "comprar").length, drop: es.filter((e) => e.status === "largado").length };
  });
  const top = (f, filter = () => true) => per.filter(filter).sort((a, b) => f(b) - f(a))[0];
  return [
    ["🏆", "Completista", top((p) => p.z), (p) => `${p.z} jogos zerados`, (p) => p.z > 0],
    ["⏳", "Mais viciado", top((p) => p.h), (p) => `${Math.round(p.h)} horas`, (p) => p.h > 0],
    ["🧐", "Crítico exigente", top((p) => -p.avg, (p) => p.n >= 2), (p) => `média ${fmt(p.avg)}`, () => per.filter((p) => p.n >= 2).length > 1],
    ["😇", "Coração mole", top((p) => p.avg, (p) => p.n >= 2), (p) => `média ${fmt(p.avg)}`, () => per.filter((p) => p.n >= 2).length > 1],
    ["✍️", "Escritor", top((p) => p.rev), (p) => `${p.rev} reviews`, (p) => p.rev > 0],
    ["🧭", "Explorador", top((p) => p.g), (p) => `${p.g} gêneros diferentes`, (p) => p.g > 0],
    ["⭐", "Sonhador", top((p) => p.wish), (p) => `${p.wish} jogos na lista`, (p) => p.wish > 0],
    ["💤", "Desistente", top((p) => p.drop), (p) => `${p.drop} abandonados`, (p) => p.drop > 0],
  ].filter(([, , p, , ok]) => p && ok(p)).map(([icon, title, p, f]) => ({ icon, title, m: p.m, desc: f(p) }));
}
function specialCards() {
  const cards = specialWinners().map((w) => `<div class="special card"><span class="sp-ico">${w.icon}</span><div><span class="mini-label">${w.title}</span><b>${avatar(w.m, "sm")} ${esc(w.m.name)}</b><span class="muted small">${w.desc}</span></div></div>`);
  const polemic = S.games.filter((g) => rated(g.id).length > 1).sort((a, b) => spread(b.id) - spread(a.id))[0];
  const consensus = S.games.filter((g) => rated(g.id).length > 1).sort((a, b) => spread(a.id) - spread(b.id) || gameAvg(b.id) - gameAvg(a.id))[0];
  if (polemic && spread(polemic.id) >= 2) cards.push(`<div class="special card"><span class="sp-ico">🔥</span><div><span class="mini-label">Mais polêmico</span><b>${gameLink(polemic.id)}</b><span class="muted small">${fmt(spread(polemic.id))} pontos de diferença</span></div></div>`);
  if (consensus) cards.push(`<div class="special card"><span class="sp-ico">🤝</span><div><span class="mini-label">Maior consenso</span><b>${gameLink(consensus.id)}</b><span class="muted small">notas variam só ${fmt(spread(consensus.id))}</span></div></div>`);
  return cards;
}

/* ================= listas (lista de desejos) ================= */
const LIST_TABS = [["desejados", "Mais desejados"], ["minha", "Minha lista"], ["promo", "Em promoção"], ["jogando", "Jogando agora"], ["zerado", "Zerados recentes"]];
const wants = (e) => e.status === "quero" || e.status === "comprar";
function viewBacklog() {
  const tab = ui.listTab;
  const N = S.members.length;
  let items;
  if (tab === "jogando" || tab === "zerado") {
    items = S.games.map((g) => ({ g, es: entriesOf(g.id).filter((e) => e.status === tab) })).filter((x) => x.es.length)
      .sort((a, b) => String(b.es.map((e) => e.finished_on || e.updated_at).sort().at(-1)).localeCompare(String(a.es.map((e) => e.finished_on || e.updated_at).sort().at(-1))));
  } else {
    items = S.games.map((g) => ({ g, es: entriesOf(g.id).filter(wants) })).filter((x) => x.es.length)
      .filter((x) => tab !== "minha" || x.es.some((e) => e.user_id === S.me.id))
      .filter((x) => { if (tab !== "promo") return true; const id = steamId(x.g); priceTag(id); return priceCache[id]?.p?.discount > 0; })
      .sort((a, b) => b.es.length - a.es.length || a.g.title.localeCompare(b.g.title));
  }
  if (tab === "promo") S.games.filter((g) => steamId(g) && entriesOf(g.id).some(wants)).forEach((g) => priceTag(steamId(g)));
  const wishAll = S.games.filter((g) => entriesOf(g.id).some(wants));
  const hype = {}; wishAll.forEach((g) => { const n = entriesOf(g.id).filter(wants).length; (g.genre || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((k) => { hype[k] = (hype[k] || 0) + n; }); });
  const hypeRows = Object.entries(hype).sort((a, b) => b[1] - a[1]).slice(0, 5), hypeTot = hypeRows.reduce((s, [, n]) => s + n, 0) || 1;

  const row = ({ g, es }) => {
    const mine = es.find((e) => e.user_id === S.me.id);
    const isWish = tab !== "jogando" && tab !== "zerado";
    return `<article class="wish">
      ${poster(g, { cls: "md" })}
      <div class="wish-main">
        <a href="#/jogo/${g.id}" class="post-title">${esc(g.title)}</a>
        <div class="row tight muted small">${esc([g.genre?.split(",")[0], year(g) && `Lançamento ${year(g)}`].filter(Boolean).join(" · "))}
          ${isWish && es.length === N && N > 1 ? `<span class="tag-st hot">Todos querem</span>` : ""}${isWish ? priceTag(steamId(g)) : ""}</div>
        ${isWish ? `<div class="hype"><span class="small">Hype do grupo: ${es.length} de ${N} ${es.length === 1 ? "quer" : "querem"} (${Math.round((es.length / N) * 100)}%)</span><i><em style="width:${(es.length / N) * 100}%"></em></i></div>` : ""}
        <div class="who-wants">${es.map((e) => `<span class="ws">${avatar(member(e.user_id), "sm")}${!isWish && e.finished_on ? ` <span class="muted small">${fmtDate(e.finished_on)}</span>` : ""}${!isWish && e.rating != null ? ` ${score(+e.rating)}` : ""}${isWish && e.status === "comprar" ? ` <span class="muted small">comprar</span>` : ""}</span>`).join("")}</div>
      </div>
      ${isWish ? `<div class="wish-act">${mine ? `<button class="btn ghost small-btn" data-action="want" data-id="${g.id}" data-s="">✓ Na minha lista</button>` : `<button class="btn small-btn" data-action="want" data-id="${g.id}" data-s="quero">${icon("plus")} Quero também</button>`}</div>` : ""}
    </article>`;
  };
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("grupo")}<h1>Quero comprar · desejos do grupo</h1><p class="muted">Os jogos mais aguardados e quem quer jogar junto.</p></div><a class="btn" href="#/sorteio">${icon("dice")} Sortear o que jogar</a></div>
    <div class="seg">${LIST_TABS.map(([k, l]) => `<button class="${tab === k ? "on" : ""}" data-action="list-tab" data-k="${k}">${l}</button>`).join("")}</div>
    ${tab === "desejados" ? wishHighlights() : ""}
    <div class="cols wide-left">
      <div class="wishes">${items.map(row).join("") || empty(tab === "promo" ? (store.mode === "supabase" ? "Nenhum jogo da lista em promoção na Steam agora." : "Os preços da Steam aparecem no site online.") : "Nada nesta lista ainda.")}</div>
      <aside>
        <section class="card sec"><h2 class="sec-title">Termômetro de hype</h2>
          ${hypeRows.length ? `<p class="muted small">Gêneros mais desejados pelo grupo</p><div class="gbars">${hypeRows.map(([g, n], i) => `<div class="gbar"><span>${esc(g)}</span><b>${Math.round((n / hypeTot) * 100)}%</b><i><em style="width:${(n / hypeRows[0][1]) * 100}%;background:${GENRE_COLORS[i]}"></em></i></div>`).join("")}</div>` : empty("A lista está vazia.")}
          <p class="muted small">${wishAll.length} jogos na lista de desejos do grupo</p>
        </section>
        <section class="card sec"><h2 class="sec-title">Querem jogar junto</h2>
          ${wishAll.filter((g) => entriesOf(g.id).filter(wants).length >= 2).slice(0, 4).map((g) => `<a href="#/jogo/${g.id}" class="mf-row">${poster(g, { cls: "xs", link: false })}<div class="grow"><b>${entriesOf(g.id).filter(wants).map((e) => esc(member(e.user_id).name)).join(" & ")}</b><span class="muted small">querem ${esc(g.title)}</span></div></a>`).join("") || empty("Quando 2 ou mais quiserem o mesmo jogo, aparece aqui.")}
        </section>
      </aside>
    </div>
  </div>`;
}

/* ================= desafios e conquistas ================= */
function viewChallenges() {
  const y = String(new Date().getFullYear());
  const doneY = (uid) => entriesBy(uid).filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(y));
  const people = S.members.map((m) => ({ m, n: doneY(m.id).length, goal: +m.year_goal || 12 })).sort((a, b) => b.n / b.goal - a.n / a.goal);
  const groupGoal = people.reduce((s, p) => s + p.goal, 0), groupDone = people.reduce((s, p) => s + p.n, 0);
  const backlog = S.games.filter((g) => entriesOf(g.id).some((e) => e.status === "quero"));
  const backlogDone = backlog.filter((g) => entriesOf(g.id).some((e) => e.status === "zerado"));
  const me = people.find((p) => p.m.id === S.me.id);
  const allAch = S.members.map((m) => ({ m, list: achievements(m.id) }));
  const defs = allAch[0]?.list || [];
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("grupo")}<h1>Desafios e conquistas</h1><p class="muted">Metas do ano, medalhas e o mural de troféus do grupo.</p></div></div>
    <div class="dash-grid">
      <section class="card goal-big">
        <h2 class="sec-title">Metas da galera em ${y}</h2>
        <div class="row gap-l">
          <div class="grow goal-list">${people.map(({ m, n, goal }) => `<div class="gl-row">${avatar(m, "sm")}<span class="grow">${esc(m.name)}</span><span class="muted small">${n}/${goal}</span><i><em style="width:${Math.min(100, (n / goal) * 100)}%;background:${safeColor(m.color)}"></em></i></div>`).join("")}</div>
        </div>
      </section>
      <section class="card">
        <h2 class="sec-title">Meta do grupo</h2>
        <h3 class="goal-title">${groupDone} de ${groupGoal} jogos zerados em ${y}</h3>
        <div class="hype big"><i><em style="width:${Math.min(100, (groupDone / Math.max(1, groupGoal)) * 100)}%"></em></i><span class="small">${Math.round((groupDone / Math.max(1, groupGoal)) * 100)}%</span></div>
        <h2 class="sec-title" style="margin-top:1.4rem">Operação backlog zero</h2>
        <p class="muted small">${backlogDone.length} de ${backlog.length} jogos que alguém queria jogar já foram zerados por alguém do grupo.</p>
        <div class="mini-row wrap">${backlog.filter((g) => !backlogDone.includes(g)).slice(0, 10).map((g) => poster(g, { cls: "xs" })).join("")}</div>
      </section>
    </div>
    <section class="sec">
      <h2 class="sec-title">Mural de medalhas do grupo</h2>
      <div class="medals">${defs.map((d, i) => {
        const owners = allAch.filter((x) => x.list[i].ok).map((x) => x.m);
        const mine = allAch.find((x) => x.m.id === S.me.id)?.list[i];
        return `<div class="medal ${owners.length ? "ok" : ""}"><span class="md-ico">${d.icon}</span><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small>
          ${owners.length ? `<span class="md-owners">${owners.map((m) => avatar(m, "sm")).join("")}<span class="muted small">${owners.map((m) => esc(m.name)).join(", ")}</span></span>` : `<span class="md-state muted">Ninguém ainda</span>`}
          ${mine && !mine.ok ? `<span class="md-prog"><i style="width:${Math.min(100, (mine.cur / mine.target) * 100)}%"></i></span><span class="md-state muted">você: ${Math.min(mine.cur, mine.target)}/${mine.target}</span>` : ""}</div></div>`;
      }).join("")}</div>
    </section>
    <section class="sec"><h2 class="sec-title">Títulos do grupo</h2><div class="special-grid">${specialCards().join("")}</div></section>
  </div>`;
}

/* ================= sorteio ================= */
function drawPool() {
  const people = ui.drawPeople ?? S.members.map((m) => m.id);
  return S.games.filter((g) => {
    const es = entriesOf(g.id);
    const wants = (pid) => es.some((e) => e.user_id === pid && (e.status === "quero" || (ui.drawMode === "jogando" && e.status === "jogando")));
    if (!people.length) return false;
    if (ui.drawMode === "tudo") return true;
    if (ui.drawMode === "todos") return people.every(wants);
    return people.some(wants);
  });
}
function viewDraw() {
  const people = ui.drawPeople ?? S.members.map((m) => m.id);
  const pool = drawPool();
  const res = ui.drawResult && gameById(ui.drawResult);
  return `<div class="page">
    <div class="page-head"><h1>O que vamos jogar hoje?</h1></div>
    <div class="cols even">
      <section class="sec card">
        <h2 class="sec-title">Quem vai jogar?</h2>
        <div class="who small-who">${S.members.map((m) => `<label class="who-toggle ${people.includes(m.id) ? "on" : ""}"><input type="checkbox" data-draw-person="${m.id}" ${people.includes(m.id) ? "checked" : ""}>${avatar(m)}<span>${esc(m.name)}</span></label>`).join("")}</div>
        <h2 class="sec-title">Sortear entre…</h2>
        <div class="status-pick">
          ${[["algum", "Backlog de qualquer um"], ["todos", "Só o que todos querem"], ["jogando", "Backlog + jogando"], ["tudo", "Qualquer jogo da lista"]].map(([k, l]) => `<label><input type="radio" name="drawMode" value="${k}" ${ui.drawMode === k ? "checked" : ""} data-draw-mode><span>${l}</span></label>`).join("")}
        </div>
        <p class="muted small">${pool.length} jogo(s) na roleta</p>
        <div class="mini-posters">${pool.slice(0, 16).map((g) => poster(g, { cls: "xs", link: false })).join("")}</div>
        <button class="btn primary big-btn" data-action="draw" ${pool.length ? "" : "disabled"}>${icon("dice")} Sortear!</button>
      </section>
      <section class="sec card draw-result">
        <div id="roulette" class="roulette">${res ? `${poster(res, { cls: "xl" })}<h2>${esc(res.title)}</h2><a class="btn" href="#/jogo/${res.id}">Ver jogo</a>` : `<div class="roulette-idle">?</div><p class="muted">Aperte sortear</p>`}</div>
      </section>
    </div>
  </div>`;
}
function spin() {
  const pool = drawPool();
  if (!pool.length) return;
  const box = document.getElementById("roulette");
  const final = pool[Math.floor(Math.random() * pool.length)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let i = 0, delay = reduce ? 500 : 50;
  const tick = () => {
    const g = pool[i++ % pool.length];
    box.innerHTML = `${poster(g, { cls: "xl spinning", link: false })}<h2>${esc(g.title)}</h2>`;
    delay *= 1.13;
    if (delay < 450) setTimeout(tick, delay);
    else { ui.drawResult = final.id; render(); }
  };
  tick();
}

/* ================= estatísticas ================= */
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
function monthChart(yearStr, uid) {
  const done = S.entries.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(yearStr) && (!uid || e.user_id === uid));
  if (!done.length) return empty(`Nenhum jogo com data em “Zerei em” em ${yearStr}.`);
  const by = MONTHS.map((_, i) => done.filter((e) => +e.finished_on.slice(5, 7) === i + 1));
  const max = Math.max(...by.map((x) => x.length), 1);
  return `<div class="months">${by.map((list, i) => `<div class="mcol" title="${MONTHS[i]}: ${list.length} zerado(s)">
    <span class="mval">${list.length || ""}</span>
    <div class="mbar" style="height:${(list.length / max) * 100}%">${S.members.map((m) => { const n = list.filter((e) => e.user_id === m.id).length; return n ? `<i style="flex:${n};background:${safeColor(m.color)}"></i>` : ""; }).join("")}</div>
    <span class="mlab">${MONTHS[i]}</span></div>`).join("")}</div>
    ${uid ? "" : `<div class="sc-key">${S.members.map((m) => `<span><i style="--c:${safeColor(m.color)}"></i>${esc(m.name)}</span>`).join("")}</div>`}`;
}
// gráfico de linha: atividade do grupo por mês (jogos zerados + avaliações)
function lineChart(yearStr, uid) {
  const inM = (d, i) => String(d || "").startsWith(`${yearStr}-${String(i + 1).padStart(2, "0")}`);
  const vals = MONTHS.map((_, i) => S.entries.filter((e) => (!uid || e.user_id === uid) && (inM(e.finished_on, i) || (e.rating != null && inM(e.updated_at, i)))).length);
  if (!vals.some(Boolean)) return empty(`Sem atividade registrada em ${yearStr}.`);
  const W = 560, H = 200, P = 26, max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => [P + (i * (W - 2 * P)) / 11, H - P - (v / max) * (H - 2 * P)]);
  const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const peak = vals.indexOf(max);
  return `<svg class="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Atividade por mês">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".4"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${[0, 0.5, 1].map((f) => `<line x1="${P}" x2="${W - P}" y1="${H - P - f * (H - 2 * P)}" y2="${H - P - f * (H - 2 * P)}" class="ln-grid"/><text x="${P - 6}" y="${H - P - f * (H - 2 * P) + 4}" text-anchor="end" class="ln-lab">${Math.round(f * max)}</text>`).join("")}
    <path d="${path}L${pts[11][0]},${H - P}L${pts[0][0]},${H - P}Z" fill="url(#lg)"/>
    <path d="${path}" class="ln-path"/>
    ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === peak ? 5 : 3}" class="ln-dot"><title>${MONTHS[i]}: ${vals[i]}</title></circle><text x="${x}" y="${H - 6}" text-anchor="middle" class="ln-lab">${MONTHS[i]}</text>`).join("")}
    <g transform="translate(${pts[peak][0]},${pts[peak][1] - 14})"><rect x="-18" y="-14" width="36" height="18" rx="5" class="ln-tip"/><text y="-1" text-anchor="middle" class="ln-tipt">${max}</text></g>
  </svg>`;
}
const yearsWithData = () => {
  const ys = new Set([String(new Date().getFullYear())]);
  S.entries.forEach((e) => { if (e.finished_on) ys.add(String(e.finished_on).slice(0, 4)); });
  return [...ys].sort().reverse();
};
// horas por gênero (para a rosca "tempo total")
function genreHours(uid) {
  const c = {};
  S.entries.filter((e) => (!uid || e.user_id === uid) && +e.hours).forEach((e) => (gameById(e.game_id)?.genre || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 1).forEach((g) => { c[g] = (c[g] || 0) + +e.hours; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
function hoursDonut(uid) {
  const rows = genreHours(uid);
  if (!rows.length) return genreDonut(uid);
  const total = rows.reduce((s, [, n]) => s + n, 0), top = rows.slice(0, 5), rest = total - top.reduce((s, [, n]) => s + n, 0);
  const parts = [...top.map(([g, n], i) => [g, n, GENRE_COLORS[i]]), ...(rest > 0.5 ? [["Outros", rest, "#3a4452"]] : [])];
  let acc = 0;
  const stops = parts.map(([, n, c]) => { const a = acc; acc += (n / total) * 100; return `${c} ${a}% ${acc}%`; }).join(",");
  return `<div class="donut-wrap"><div class="donut glow" style="background:conic-gradient(${stops})"><div><b>${Math.round(total).toLocaleString("pt-BR")} h</b><span>tempo total</span></div></div>
    <ul class="donut-key">${parts.map(([g, n, c]) => `<li><i style="background:${c}"></i><span>${esc(g)}</span><b>${Math.round((n / total) * 100)}%</b></li>`).join("")}</ul></div>`;
}

function viewStats() {
  const tab = "geral", y = ui.statsYear;
  const yearSel = `<select data-change="statsYear" aria-label="Ano">${yearsWithData().map((x) => `<option ${x === y ? "selected" : ""}>${x}</option>`).join("")}</select>`;
  const people = S.members.map((m) => ({ m, h: memberHours(m.id), a: avg(entriesBy(m.id).filter((e) => e.rating != null).map((e) => +e.rating)) }));
  const maxH = Math.max(1, ...people.map((p) => p.h));
  const groupAvg = avg(S.entries.filter((e) => e.rating != null).map((e) => +e.rating));
  const mostPlayed = S.games.map((g) => ({ g, h: groupHours(g.id) })).sort((a, b) => b.h - a.h)[0];
  const zerY = S.entries.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(y)).length;
  const pair = (a, b) => affinity(a.id, b.id);
  const vsCritic = S.games.filter((g) => g.metacritic && gameAvg(g.id) != null).map((g) => ({ g, d: gameAvg(g.id) * 10 - g.metacritic })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5);
  let body;
  if (tab === "geral") {
    body = `
      <div class="dash-grid">
        <section class="panel"><h2 class="panel-t">Gêneros mais jogados</h2>${hoursDonut()}</section>
        <section class="panel"><h2 class="panel-t">Horas por amigo</h2>
          <div class="vbars">${people.slice().sort((a, b) => b.h - a.h).map((p) => `<div class="vb"><span class="vb-val">${Math.round(p.h).toLocaleString("pt-BR")} h</span><div class="vb-bar" style="height:${(p.h / maxH) * 100}%"></div><span class="vb-lab">${avatar(p.m, "sm")} ${esc(p.m.name)}</span></div>`).join("")}</div>
        </section>
        <section class="panel"><h2 class="panel-t">Nota média por amigo</h2>
          <div class="hbars">${people.filter((p) => p.a != null).sort((a, b) => b.a - a.a).map((p) => `<div class="hb">${avatar(p.m, "sm")}<span class="hb-name">${esc(p.m.name)}</span><i><em style="width:${p.a * 10}%"></em></i><b>${fmt(p.a)} ★</b></div>`).join("") || empty("Sem notas ainda.")}</div>
          ${groupAvg != null ? `<p class="muted small center">Média geral do grupo: <b>${fmt(groupAvg)} ★</b></p>` : ""}
        </section>
        <section class="panel"><h2 class="panel-t">Evolução mensal <span class="sec-more">${yearSel}</span></h2><p class="muted small">Jogos zerados e avaliações por mês.</p>${lineChart(y)}</section>
      </div>
      <div class="dash-grid three">
        <section class="panel kpi">${icon("clock")}<div><span class="muted small">Total de horas do grupo</span><b>${Math.round(people.reduce((s, p) => s + p.h, 0)).toLocaleString("pt-BR")} h</b><span class="muted small">somando o site e a Steam</span></div></section>
        <section class="panel kpi">${mostPlayed?.h ? `${poster(mostPlayed.g, { cls: "sm" })}<div><span class="muted small">Jogo mais jogado</span><b>${esc(mostPlayed.g.title)}</b><span class="muted small">${Math.round(mostPlayed.h)} h no grupo${gameAvg(mostPlayed.g.id) != null ? ` · ★ ${fmt(gameAvg(mostPlayed.g.id))}` : ""}</span></div>` : `${icon("grid")}<div><span class="muted small">Jogo mais jogado</span><b>–</b><span class="muted small">registre as horas jogadas</span></div>`}</section>
        <section class="panel kpi">${icon("trophy")}<div><span class="muted small">Jogos zerados em ${y}</span><b>${zerY} jogos</b><span class="muted small">${S.entries.filter((e) => e.status === "jogando").length} em andamento · ${S.entries.filter((e) => e.status === "quero" || e.status === "comprar").length} desejados</span></div></section>
      </div>
      <div class="dash-grid">
        <section class="panel"><h2 class="panel-t">Zerados por mês em ${y}</h2>${monthChart(y)}</section>
        <section class="panel"><h2 class="panel-t">Quem discorda de quem</h2>
          <div class="table-wrap"><table class="matrix">
            <tr><th></th>${S.members.map((m) => `<th>${avatar(m, "sm")}<br>${esc(m.name)}</th>`).join("")}</tr>
            ${S.members.map((a) => `<tr><th>${avatar(a, "sm")} ${esc(a.name)}</th>${S.members.map((b) => { if (a.id === b.id) return `<td class="self">—</td>`; const p = pair(a, b); if (!p) return `<td class="muted">·</td>`; const t = Math.min(p.d / 4, 1); return `<td style="background:hsl(${130 - t * 130} 65% 38% / .6)" title="${p.n} jogo(s) em comum · ${p.pct}% de afinidade">${fmt(p.d)}</td>`; }).join("")}</tr>`).join("")}
          </table></div><p class="muted small">Diferença média entre as notas. Quanto menor, mais parecido o gosto.</p>
        </section>
      </div>
      ${vsCritic.length ? `<section class="panel sec"><h2 class="panel-t">Galera × crítica</h2><div class="vs">${vsCritic.map(({ g, d }) => `<div class="vs-row">${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="glink grow">${esc(g.title)}</a><span class="muted small">galera ${Math.round(gameAvg(g.id) * 10)} · crítica ${g.metacritic}</span><b class="${d > 0 ? "up" : "down"}">${d > 0 ? "+" : ""}${Math.round(d)}</b></div>`).join("")}</div></section>` : ""}`;
  } else {
    body = `<div class="member-stats">${S.members.map((m) => {
      const es = entriesBy(m.id), rs = es.filter((e) => e.rating != null);
      const cm = CATS.map(([k, l]) => [l, avg(es.filter((e) => e[k] != null).map((e) => +e[k]))]);
      return `<section class="panel ms" style="--c:${safeColor(m.color)}">
        <a href="#/membro/${m.id}" class="rc-head">${avatar(m, "lg")} <b>${esc(m.name)}</b></a>
        <div class="ms-nums"><div><b>${Math.round(memberHours(m.id))}</b><span>horas</span></div><div><b>${es.filter((e) => e.status === "zerado").length}</b><span>zerados</span></div><div><b>${rs.length}</b><span>notas</span></div><div><b>${fmt(avg(rs.map((e) => +e.rating)))}</b><span>média</span></div></div>
        ${cm.some(([, v]) => v != null) ? `<div class="cat-means">${cm.map(([l, v]) => `<div><span class="mid-num ${scoreClass(v)}">${fmt(v)}</span><span class="muted small">${l}</span></div>`).join("")}</div>` : ""}
        <span class="mini-label">Gêneros</span>${hoursDonut(m.id)}
        <span class="mini-label">Atividade em ${y}</span>${lineChart(y, m.id)}
      </section>`;
    }).join("")}</div>`;
  }
  return `<div class="page">
    <div class="page-head"><div>${scopeChip("grupo")}<h1>${icon("chart")} Estatísticas do grupo</h1><p class="muted">Os números de todo mundo somados. Os seus estão em <a href="#/eu/stats" class="linklike">Minhas estatísticas</a>; os de cada amigo, no perfil dele.</p></div>
      </div>
    ${body}
  </div>`;
}

/* ================= retrospectiva ================= */
function viewRetro(yArg) {
  const y = /^\d{4}$/.test(yArg || "") ? yArg : String(new Date().getFullYear());
  const py = String(+y - 1);
  const inYear = (d, yy = y) => String(d || "").startsWith(yy);
  const doneOf = (yy) => S.entries.filter((e) => e.status === "zerado" && inYear(e.finished_on, yy));
  const ratedOf = (yy) => S.entries.filter((e) => e.rating != null && (inYear(e.finished_on, yy) || inYear(e.updated_at, yy)));
  const done = doneOf(y), ratedY = ratedOf(y);
  const yearEntries = S.entries.filter((e) => inYear(e.finished_on) || inYear(e.updated_at) || inYear(e.started_on));
  const hoursY = yearEntries.reduce((s, e) => s + (+e.hours || 0), 0), hoursP = S.entries.filter((e) => inYear(e.finished_on, py) || inYear(e.updated_at, py)).reduce((s, e) => s + (+e.hours || 0), 0);
  const playedY = new Set(yearEntries.filter(isPlayed).map((e) => e.game_id)).size;
  const avgY = avg(ratedY.map((e) => +e.rating));
  const gamesY = [...new Set(ratedY.map((e) => e.game_id))].map(gameById).filter(Boolean);
  const scoreOf = (g) => ratedY.filter((e) => e.game_id === g.id);
  const goty = gamesY.map((g) => ({ g, a: avg(scoreOf(g).map((e) => +e.rating)), n: scoreOf(g).length })).sort((a, b) => (b.n >= 2) - (a.n >= 2) || b.a - a.a)[0];
  const polemic = gamesY.filter((g) => scoreOf(g).length > 1).map((g) => { const r = scoreOf(g).sort((a, b) => b.rating - a.rating); return { g, d: r[0].rating - r.at(-1).rating, hi: r[0], lo: r.at(-1) }; }).sort((a, b) => b.d - a.d)[0];
  const vice = [...new Set(yearEntries.map((e) => e.game_id))].map(gameById).filter(Boolean).map((g) => ({ g, h: yearEntries.filter((e) => e.game_id === g.id).reduce((s, e) => s + (+e.hours || 0), 0), n: yearEntries.filter((e) => e.game_id === g.id && +e.hours).length })).sort((a, b) => b.h - a.h)[0];
  const genre = (() => { const c = {}; done.concat(ratedY).forEach((e) => (gameById(e.game_id)?.genre || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((k) => { c[k] = (c[k] || 0) + 1; })); const t = Object.values(c).reduce((s, n) => s + n, 0); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return top ? [top[0], Math.round((top[1] / t) * 100)] : null; })();
  const champ = S.members.map((m) => ({ m, n: done.filter((e) => e.user_id === m.id).length })).sort((a, b) => b.n - a.n)[0];
  const years = yearsWithData();
  const delta = (cur, prev) => (prev ? `<small class="${cur >= prev ? "up" : "down"}">${cur >= prev ? "+" : ""}${Math.round(((cur - prev) / prev) * 100)}% vs ${py}</small>` : "");
  ui.retroText = [`🎮 ${CONFIG.groupName} · Retrospectiva ${y}`, `${done.length} jogos zerados · ${ratedY.length} notas · ${Math.round(hoursY)} h`,
    goty ? `🏆 Jogo do ano: ${goty.g.title} (${fmt(goty.a)})` : "", genre ? `🎯 Gênero do ano: ${genre[0]}` : "", champ?.n ? `👑 Quem mais zerou: ${champ.m.name} (${champ.n})` : "", location.href.split("#")[0]].filter(Boolean).join("\n");
  const head = `<div class="page-head"><div>${scopeChip("grupo")}<h1>Retrospectiva do grupo · ${y} 🏆</h1><p class="muted">O ano em jogos de ${esc(CONFIG.groupName)}.</p></div>
    <div class="row">${years.length > 1 ? `<select data-change="retroYear" aria-label="Ano">${years.map((x) => `<option ${x === y ? "selected" : ""}>${x}</option>`).join("")}</select>` : ""}<button class="btn primary grad" data-action="share-retro">Copiar resumo</button></div></div>`;
  if (!done.length && !ratedY.length) return `<div class="page">${head}${empty(`Ainda não tem nada registrado em ${y}. Dê notas e marque as datas em que zerou os jogos!`)}</div>`;
  const awards = specialWinners().slice(0, 5);
  return `<div class="page retro">
    ${head}
    <section class="wrapped">
      <h2 class="panel-t">O ano em números (${y})</h2>
      <div class="wr-nums">
        <div>${icon("clock")}<b>${Math.round(hoursY).toLocaleString("pt-BR")} h</b><span>horas registradas</span>${delta(hoursY, hoursP)}</div>
        <div>${icon("grid")}<b>${playedY}</b><span>jogos jogados</span></div>
        <div>${icon("trophy")}<b>${done.length}</b><span>jogos zerados</span>${delta(done.length, doneOf(py).length)}</div>
        <div>${icon("star")}<b>${fmt(avgY)}</b><span>nota média do grupo</span></div>
        ${genre ? `<div>${icon("target")}<b>${esc(genre[0])}</b><span>gênero do ano · ${genre[1]}%</span></div>` : ""}
      </div>
    </section>
    <h2 class="sec-h">🏆 Os campeões de ${y}</h2>
    <div class="champs">
      ${goty ? `<a href="#/jogo/${goty.g.id}" class="champ gold">${poster(goty.g, { cls: "md", link: false })}<div><span class="mini-label">O jogo do ano do grupo</span><b>${esc(goty.g.title)}</b><span class="ch-score">★ ${fmt(goty.a)} <small>(${goty.n} ${goty.n === 1 ? "avaliação" : "avaliações"})</small></span><span class="muted small">${entriesOf(goty.g.id).filter((e) => e.status === "zerado").length} zeraram · ${Math.round(groupHours(goty.g.id))} h jogadas</span></div><span class="ch-badge">#1</span></a>` : ""}
      ${polemic && polemic.d >= 2 ? `<a href="#/jogo/${polemic.g.id}" class="champ red">${poster(polemic.g, { cls: "md", link: false })}<div><span class="mini-label">O mais polêmico</span><b>${esc(polemic.g.title)}</b><span class="muted small">Diferença de ${fmt(polemic.d)} pontos</span><span class="muted small">${esc(member(polemic.hi.user_id).name)} deu ${fmt(+polemic.hi.rating)} · ${esc(member(polemic.lo.user_id).name)} deu ${fmt(+polemic.lo.rating)}</span></div><span class="ch-badge">⚠</span></a>` : ""}
      ${vice?.h ? `<a href="#/jogo/${vice.g.id}" class="champ blue">${poster(vice.g, { cls: "md", link: false })}<div><span class="mini-label">Maior vício</span><b>${esc(vice.g.title)}</b><span class="muted small">${Math.round(vice.h)} horas no total${vice.n ? ` · média de ${Math.round(vice.h / vice.n)} h por jogador` : ""}</span></div><span class="ch-badge">${icon("clock")}</span></a>` : ""}
    </div>
    ${awards.length ? `<h2 class="sec-h">🎖️ Prêmios e insígnias</h2>
    <div class="awards">${awards.map((w) => `<a href="#/membro/${w.m.id}" class="award"><div class="aw-medal">${avatar(w.m, "xl")}<i class="aw-ico">${w.icon}</i></div><b>O ${esc(w.title)}</b><span class="muted small">${esc(w.m.name)}: ${esc(w.desc)}</span></a>`).join("")}</div>` : ""}
    <div class="dash-grid">
      <section class="panel"><h2 class="panel-t">Zerados por mês</h2>${monthChart(y)}</section>
      <section class="panel"><h2 class="panel-t">Atividade do ano</h2>${lineChart(y)}</section>
    </div>
  </div>`;
}

/* ================= perfil (editar) ================= */
function viewProfile() {
  const me = S.me;
  const draft = ui.draft || {};
  const av = draft.avatar_url !== undefined ? draft.avatar_url : me.avatar_url;
  const cover = draft.cover_url !== undefined ? draft.cover_url : me.cover_url;
  const preview = { ...me, avatar_url: av, cover_url: cover, banner_game: draft.banner_game !== undefined ? draft.banner_game : me.banner_game };
  const arts = S.games.filter((g) => g.background_url).sort((a, b) => (myEntry(b.id)?.rating ?? -1) - (myEntry(a.id)?.rating ?? -1));
  return `<div class="page">
    <div class="page-head"><h1>Editar perfil</h1><a href="#/membro/${me.id}" class="btn ghost">Ver meu perfil</a></div>
    <section class="edit-hero" style="${bgVar(memberBanner(preview))};--c:${safeColor(me.color)}">
      <div class="eh-in">${avatar(preview, "xl")}<div><b>${esc(me.name)}</b><span class="muted small">Prévia do seu perfil</span></div></div>
    </section>
    <form data-form="profile" class="edit-grid">
      <section class="card stack">
        <h2 class="sec-title">Foto e capa</h2>
        <div class="row">
          <label class="btn">${icon("plus")} Enviar foto<input type="file" accept="image/*" data-upload="avatar" hidden></label>
          ${av ? `<button type="button" class="btn ghost" data-action="clear-img" data-k="avatar_url">Tirar foto</button>` : ""}
          <span class="muted small">Sem foto, aparece o seu ícone.</span>
        </div>
        <div class="row">
          <label class="btn">${icon("plus")} Enviar capa<input type="file" accept="image/*" data-upload="cover" hidden></label>
          ${cover ? `<button type="button" class="btn ghost" data-action="clear-img" data-k="cover_url">Tirar capa enviada</button>` : ""}
        </div>
        <span class="mini-label">Ou use a arte de um jogo como capa</span>
        <div class="art-pick">
          <label><input type="radio" name="banner_game" value="" ${!preview.banner_game ? "checked" : ""} data-art><span class="art auto">Automática<small>jogo com a sua maior nota</small></span></label>
          ${arts.slice(0, 23).map((g) => `<label><input type="radio" name="banner_game" value="${g.id}" ${preview.banner_game === g.id ? "checked" : ""} data-art><span class="art" style="${bgVar(g.background_url, "background-image")}"><small>${esc(g.title)}</small></span></label>`).join("")}
        </div>
        <p class="muted small">Uma capa enviada tem prioridade sobre a arte do jogo.</p>
      </section>
      <section class="card stack">
        <h2 class="sec-title">Sobre você</h2>
        <label>Nome<input name="name" required maxlength="30" value="${esc(me.name)}"></label>
        <label>Bio <span class="muted small">(opcional)</span><textarea name="bio" rows="2" maxlength="300" placeholder="Ex.: Viciado em RPG, odeia jogo de terror.">${esc(me.bio || "")}</textarea></label>
        <label>Meta de jogos zerados em ${new Date().getFullYear()}<input type="number" name="year_goal" min="1" max="365" value="${+me.year_goal || 12}"></label>
        <fieldset><legend>Onde eu jogo</legend><div class="status-pick">${PLATFORM_OPTS.map((p) => `<label><input type="checkbox" name="platforms" value="${p}" ${(me.platforms || "").split(",").map((x) => x.trim()).includes(p) ? "checked" : ""}><span>${p}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Ícone (quando não tem foto)</legend><div class="emoji-pick">${EMOJIS.map((e) => `<label><input type="radio" name="emoji" value="${e}" ${me.emoji === e ? "checked" : ""}><span>${e}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Cor</legend><div class="color-pick">${COLORS.map((c) => `<label><input type="radio" name="color" value="${c}" ${me.color === c ? "checked" : ""}><span style="background:${c}"></span></label>`).join("")}</div></fieldset>
        <button class="btn primary">Salvar perfil</button>
      </section>
    </form>
    <section class="card sec narrow stack">
      <h2 class="sec-title">Steam</h2>
      ${steamImportBlock("steam-profile")}
    </section>
    <button class="btn ghost" data-action="logout">${store.mode === "demo" ? "Trocar de pessoa" : "Sair da conta"}</button>
  </div>`;
}
const steamImportBlock = (inputId) => `
  <p class="muted small">Traga seus jogos e horas jogadas. Seu perfil da Steam precisa estar com <b>Detalhes dos jogos: Público</b> (Steam → Perfil → Editar perfil → Configurações de privacidade).</p>
  <label>Link do seu perfil da Steam<input id="${inputId}" placeholder="https://steamcommunity.com/id/seu-nome" value="${S.me.steam_id ? `https://steamcommunity.com/profiles/${esc(S.me.steam_id)}` : ""}"></label>
  <div class="row"><button type="button" class="btn primary" data-action="import-steam" data-input="${inputId}">Importar biblioteca</button>${libOf(S.me.id).length ? `<button type="button" class="btn ghost" data-action="sync-steam">Trazer jogos para a biblioteca</button><span class="muted small">${libOf(S.me.id).length} jogos importados. Importe de novo para atualizar as horas.</span>` : ""}</div>`;

// reduz e recorta uma imagem enviada (foto quadrada 256 px; capa 1000×320) e devolve como texto
function resizeImage(file, w, h, quality) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error("Escolha um arquivo de imagem."));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
      c.getContext("2d").drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Não consegui abrir essa imagem."));
    img.src = URL.createObjectURL(file);
  });
}

/* ================= boas-vindas (primeiro acesso) ================= */
const onbKey = () => `miudinhos-boas-vindas-${S.me?.id}`;
function maybeOnboarding() {
  if (!S.me || S.me.steam_id || libOf(S.me.id).length) return;
  try { if (localStorage.getItem(onbKey())) return; } catch {}
  openOnboarding();
}
function openOnboarding() {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-onb"></div>
    <div class="modal-box onb" role="dialog" aria-modal="true" aria-labelledby="onb-t">
      <div class="onb-head">${avatar(S.me, "lg")}<div><h2 id="onb-t">Bem-vindo, ${esc(S.me.name)}!</h2><p class="muted">Dois passos rápidos para deixar seu perfil com a sua cara.</p></div></div>
      <div class="onb-step"><span class="onb-n">1</span><div class="grow"><b>Sua foto</b><p class="muted small">Aparece no feed, nos rankings e no seu perfil.</p>
        <label class="btn small-btn">${icon("plus")} Enviar foto<input type="file" accept="image/*" data-upload="avatar-onb" hidden></label></div></div>
      <div class="onb-step"><span class="onb-n">2</span><div class="grow stack"><b>Importar a Steam</b>${store.mode === "supabase" ? steamImportBlock("steam-onb") : `<p class="muted small">A Steam funciona só no site online.</p>`}</div></div>
      <div class="row end"><button class="btn ghost" data-action="close-onb">Agora não</button></div>
    </div>`;
}
function closeOnboarding() {
  try { localStorage.setItem(onbKey(), "1"); } catch {}
  closeModal();
}

/* ================= adicionar jogo (janela com busca) ================= */
let addTimer, addCtrl;
function openAddModal(q = "") {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal-box add-box" role="dialog" aria-modal="true" aria-labelledby="add-t">
      <div class="add-head"><h2 id="add-t">Adicionar jogo</h2><button class="icon-btn" data-action="close-modal" aria-label="Fechar">✕</button></div>
      <p class="muted small">${hasRawg() ? "Busca no RAWG, com aviso se o jogo já está no grupo." : "A busca automática precisa da chave do RAWG; você ainda pode adicionar à mão."}</p>
      <div class="add-search">${icon("search")}<input id="add-q" type="search" placeholder="Nome do jogo…" value="${esc(q)}" autocomplete="off" aria-label="Nome do jogo"></div>
      <div id="add-results" class="add-results"></div>
      <div class="add-foot">
        <span class="muted small">Adicionar como:</span>
        <div class="status-pick">${[["", "Só adicionar"], ["quero", "Quero jogar"], ["jogando", "Jogando"], ["zerado", "Zerado"], ["comprar", "Quero comprar"]].map(([k, l]) => `<label><input type="radio" name="add-as" value="${k}" ${ui.addAs === k ? "checked" : ""} data-add-as><span class="${k ? `st-${k}` : ""}">${l}</span></label>`).join("")}</div>
      </div>
    </div>`;
  const i = document.getElementById("add-q");
  i.focus();
  if (q) onAddInput(q);
}
function onAddInput(q) {
  clearTimeout(addTimer); addCtrl?.abort();
  const box = document.getElementById("add-results");
  q = q.trim();
  if (q.length < 2) { box.innerHTML = ""; return; }
  const known = (g) => `<div class="add-row">${poster(g, { cls: "xs", link: false })}<div class="grow"><b>${esc(g.title)}</b><span class="muted small">${esc([year(g), g.developers, g.genre].filter(Boolean).join(" · "))}</span></div><span class="tag-st st-zerado">Já está no grupo${entriesOf(g.id).length ? ` (${entriesOf(g.id).length})` : ""}</span><a class="btn ghost small-btn" href="#/jogo/${g.id}">Abrir</a></div>`;
  const local = S.games.filter((g) => g.title.toLowerCase().includes(q.toLowerCase())).slice(0, 4);
  const manual = `<button class="add-row add-manual" data-action="new-game-manual" data-title="${esc(q)}">${icon("plus")}<div class="grow"><b>Não achou? Adicionar “${esc(q)}” à mão</b></div></button>`;
  if (!hasRawg()) { box.innerHTML = local.map(known).join("") + manual; return; }
  box.innerHTML = local.map(known).join("") + `<p class="muted small add-wait">Buscando…</p>`;
  addTimer = setTimeout(async () => {
    addCtrl = new AbortController();
    try {
      const res = await searchGames(q, addCtrl.signal);
      const ids = new Set(local.map((g) => g.rawg_id));
      box.innerHTML = local.map(known).join("") + res.filter((r) => !ids.has(r.rawg_id)).map((r) => {
        const g = S.games.find((x) => x.rawg_id === r.rawg_id);
        return g ? known(g) : `<div class="add-row"><span class="gr-thumb" style="${bgVar(r.image, "background-image")}"></span><div class="grow"><b>${esc(r.title)}</b><span class="muted small">${esc([r.year, r.platforms.slice(0, 3).join(", ")].filter(Boolean).join(" · "))}</span></div><button class="btn primary small-btn" data-action="add-rawg" data-rawg="${r.rawg_id}">${icon("plus")} Adicionar</button></div>`;
      }).join("") + manual;
    } catch (e) { if (e.name !== "AbortError") box.innerHTML = `<p class="muted">Erro na busca: ${esc(e.message)}</p>` + manual; }
  }, 300);
}

/* ================= notificações ================= */
const seenKey = () => `miudinhos-visto-${S.me?.id}`;
function notifications() {
  const mine = (x) => x.entry_user === S.me.id && x.user_id !== S.me.id;
  return [
    ...S.entry_reactions.filter(mine).map((l) => ({ t: l.created_at, m: member(l.user_id), txt: `reagiu ${l.emoji} à sua atividade em`, g: l.game_id })),
    ...S.entry_comments.filter(mine).map((c) => ({ t: c.created_at, m: member(c.user_id), txt: `comentou “${c.body.slice(0, 60)}” em`, g: c.game_id })),
    ...S.comments.filter((c) => c.user_id !== S.me.id && myEntry(c.game_id)).map((c) => ({ t: c.created_at, m: member(c.user_id), txt: "comentou num jogo seu:", g: c.game_id })),
  ].sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, 20);
}
function updateBell() {
  const el = document.getElementById("bell-n");
  if (!el || !S.me) return;
  let seen = ""; try { seen = localStorage.getItem(seenKey()) || ""; } catch {}
  const n = notifications().filter((x) => String(x.t) > seen).length;
  el.textContent = n > 9 ? "9+" : n || "";
  el.hidden = !n;
}
function toggleBell() {
  const box = document.getElementById("bell-box");
  if (!box.hidden) { box.hidden = true; return; }
  const list = notifications();
  let seen = ""; try { seen = localStorage.getItem(seenKey()) || ""; } catch {}
  box.innerHTML = `<div class="gr-head">Notificações</div>${list.length ? list.map((x) => `<a href="#/jogo/${x.g}" class="nt ${String(x.t) > seen ? "new" : ""}">${avatar(x.m, "sm")}<span><b>${esc(x.m.name)}</b> ${esc(x.txt)} <b>${esc(gameById(x.g)?.title || "um jogo")}</b><small class="muted">${ago(x.t)}</small></span></a>`).join("") : `<p class="gr-none">Nada novo por aqui.</p>`}`;
  box.hidden = false;
  try { localStorage.setItem(seenKey(), new Date().toISOString()); } catch {}
  updateBell();
}

/* ================= janelas ================= */
function openGameModal(g, title = "") {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal-box" role="dialog" aria-modal="true">
      <h2>${g ? "Editar jogo" : "Adicionar jogo manualmente"}</h2>
      <form data-form="game" ${g ? `data-id="${g.id}"` : ""} class="stack">
        <label>Nome do jogo<input name="title" required maxlength="100" value="${esc(g?.title || title)}"></label>
        <div class="row2">
          <label>Plataformas<input name="platform" maxlength="80" value="${esc(g?.platform || "")}" placeholder="PC, PlayStation…"></label>
          <label>Gêneros<input name="genre" maxlength="80" value="${esc(g?.genre || "")}" placeholder="RPG, Ação…"></label>
        </div>
        <label>Link da capa <span class="muted small">(imagem em pé, opcional)</span><input name="cover_url" type="url" placeholder="https://…" value="${esc(g?.cover_url || "")}"></label>
        <label>Link da arte de fundo <span class="muted small">(imagem deitada, opcional)</span><input name="background_url" type="url" placeholder="https://…" value="${esc(g?.background_url || "")}"></label>
        <div class="row end"><button type="button" class="btn ghost" data-action="close-modal">Cancelar</button><button class="btn primary">${g ? "Salvar" : "Adicionar"}</button></div>
      </form>
    </div>`;
  $modal.querySelector("input[name=title]").focus();
}
function openShot(gameId, i) {
  const shots = gameById(gameId).screenshots.map(safeUrl).filter(Boolean);
  if (!shots.length) return;
  const idx = (i + shots.length) % shots.length;
  $modal.innerHTML = `<div class="modal-bg dark" data-action="close-modal"></div>
    <div class="lightbox" data-game="${gameId}" data-i="${idx}">
      <img src="${esc(shots[idx])}" alt="">
      <button class="lb-btn prev" data-action="shot-step" data-d="-1" aria-label="Anterior">‹</button>
      <button class="lb-btn next" data-action="shot-step" data-d="1" aria-label="Próxima">›</button>
      <button class="lb-btn close" data-action="close-modal" aria-label="Fechar">✕</button>
    </div>`;
}
const closeModal = () => { $modal.innerHTML = ""; };
function ask(msg, okLabel = "Confirmar") {
  return new Promise((resolve) => {
    $modal.innerHTML = `<div class="modal-bg" data-ask="no"></div>
      <div class="modal-box small-box" role="alertdialog" aria-modal="true">
        <p>${esc(msg)}</p>
        <div class="row end"><button class="btn ghost" data-ask="no">Cancelar</button><button class="btn danger-fill" data-ask="yes">${esc(okLabel)}</button></div>
      </div>`;
    $modal.querySelector("[data-ask=yes]").focus();
    $modal.onclick = (ev) => {
      const a = ev.target.closest("[data-ask]")?.dataset.ask;
      if (!a) return;
      $modal.onclick = null; closeModal(); resolve(a === "yes");
    };
  });
}

/* ================= eventos ================= */
const currentGameId = () => { const [, v, id] = location.hash.slice(1).split("/"); return v === "jogo" ? id : null; };

document.addEventListener("click", async (ev) => {
  if (!ev.target.closest(".gsearch")) closeSearch();
  if (!ev.target.closest(".bell")) { const b = document.getElementById("bell-box"); if (b) b.hidden = true; }
  const el = ev.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;
  switch (action) {
    case "login-as": await store.signInAs(id); return start();
    case "logout": await store.signOut(); S.me = null; location.hash = ""; return start();
    case "google":
      el.disabled = true;
      try { await store.signInGoogle(); } catch (e) { toast("Erro: " + e.message); el.disabled = false; }
      return;
    case "focus-search": return openAddModal();
    case "add-rawg": return addFromRawg(+el.dataset.rawg, el);
    case "new-game-manual": closeSearch(); return openGameModal(null, el.dataset.title || "");
    case "edit-game": return openGameModal(gameById(id));
    case "close-modal": return closeModal();
    case "open-shot": return openShot(currentGameId(), +el.dataset.i);
    case "shot-step": { const lb = el.closest(".lightbox"); return openShot(lb.dataset.game, +lb.dataset.i + +el.dataset.d); }
    case "toggle-desc": ui.descOpen = !ui.descOpen; return render();
    case "shelf": ui.shelf = el.dataset.k; return render();
    case "rank-cat": ui.rankCat = el.dataset.k; return render();
    case "rank-tab": ui.rankTab = el.dataset.k; return render();
    case "home-range": ui.homeRange = el.dataset.k; return render();
    case "share": {
      const g = gameById(el.dataset.g), m = member(el.dataset.u), e = S.entries.find((x) => x.game_id === el.dataset.g && x.user_id === el.dataset.u);
      const txt = `${m.name} ${e?.status === "zerado" ? "zerou" : "avaliou"} ${g?.title}${e?.rating != null ? ` · ★ ${fmt(+e.rating)}/10` : ""}${(e?.review || "").trim() ? ` — “${e.review.slice(0, 140)}”` : ""}\n${location.href.split("#")[0]}#/jogo/${g?.id}`;
      try { await navigator.clipboard.writeText(txt); toast("Copiado! Cole no grupo de vocês."); } catch { toast("Não consegui copiar."); }
      return;
    }
    case "prof-tab": ui.profTab = el.dataset.k; return render();
    case "game-tab": ui.gameTab = el.dataset.k; return render();
    case "rate": return openRateModal(el.dataset.id || currentGameId());
    case "rank-sel": ui.rankSel = el.dataset.id; return render();
    case "lib-more": ui.libLimit += 30; return render();
    case "react-pick": ui.reactPick = ui.reactPick === el.dataset.k ? null : el.dataset.k; return render();
    case "react": ui.reactPick = null; return act(() => store.toggleReaction(el.dataset.g, el.dataset.u, el.dataset.e));
    case "share-retro":
      try { await navigator.clipboard.writeText(ui.retroText || ""); toast("Resumo copiado! Cole no grupo de vocês."); }
      catch { toast("Não consegui copiar automaticamente."); }
      return;
    case "open-add": closeSearch(); return openAddModal(document.getElementById("gsearch")?.value || "");
    case "close-onb": return closeOnboarding();
    case "bell": return toggleBell();
    case "clear-img": ui.draft = { ...(ui.draft || {}), [el.dataset.k]: null }; return render();
    case "want": {
      const e = myEntry(el.dataset.id);
      return act(() => store.saveEntry(el.dataset.id, { ...(e || {}), status: el.dataset.s || null }), el.dataset.s ? "Adicionado à sua lista" : "Tirado da sua lista");
    }
    case "rank-metric": ui.rankMetric = el.dataset.k; return render();
    case "stats-tab": ui.statsTab = el.dataset.k; return render();
    case "feed-tab": ui.feedTab = el.dataset.k; ui.feedLimit = 20; return render();
    case "feed-more": ui.feedLimit += 20; return render();
    case "thread": { const k = el.dataset.k; ui.openThreads.has(k) ? ui.openThreads.delete(k) : ui.openThreads.add(k); render(); document.querySelector(`[data-form=feed-comment][data-g="${k.split("|")[0]}"][data-u="${k.split("|")[1]}"] input`)?.focus(); return; }
    case "like": return act(() => store.toggleLike(el.dataset.g, el.dataset.u));
    case "delete-feed-comment": return act(() => store.deleteFeedComment(id));
    case "lib-all": ui.libAll = !ui.libAll; return render();
    case "import-steam": return importSteam(el);
    case "sync-steam": return syncSteamToLibrary();
    case "add-steam": return addFromSteam(+el.dataset.appid, el.dataset.name, el);
    case "list-tab": ui.listTab = el.dataset.k; return render();
    case "toggle-fav": {
      const on = !el.classList.contains("on");
      el.classList.toggle("on", on);
      el.setAttribute("aria-pressed", on);
      el.form.favorite.value = on ? "1" : "";
      return;
    }
    case "clear-rating": {
      el.form.querySelectorAll("[data-range],[data-slider]").forEach((r) => { r.value = 0; r.dispatchEvent(new Event("input", { bubbles: true })); });
      return;
    }
    case "delete-game":
      if (await ask("Excluir este jogo, com todas as notas e comentários?", "Excluir")) {
        await act(() => store.deleteGame(id), "Jogo excluído");
        location.hash = "#/jogos";
      }
      return;
    case "delete-comment": return act(() => store.deleteComment(id));
    case "draw": return spin();
    case "reset-demo":
      if (await ask("Restaurar os dados de exemplo? Tudo que você mudou neste navegador será perdido.", "Restaurar")) {
        await store.resetDemo(); return refresh();
      }
  }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    closeSearch();
    if (!$modal.innerHTML) return;
    const no = $modal.querySelector("[data-ask=no]");
    no ? no.click() : $modal.querySelector(".onb") ? closeOnboarding() : closeModal();
  }
  const lb = $modal.querySelector(".lightbox");
  if (lb && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) openShot(lb.dataset.game, +lb.dataset.i + (ev.key === "ArrowRight" ? 1 : -1));
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "gsearch") return onSearchInput(t.value);
  if (t.id === "add-q") return onAddInput(t.value);
  if (t.dataset.input) { ui[t.dataset.input] = t.value; ui.focusSearch = true; render(); ui.focusSearch = false; }
  if (t.matches("[data-slider]")) {
    const row = t.closest(".sl-row"), v = +t.value;
    t.style.setProperty("--v", v * 10 + "%");
    row.querySelector("[data-out]").textContent = v ? `★ ${v}/10` : "–";
    row.querySelector("[data-qual]").textContent = QUAL(v);
    const vals = [...t.form.querySelectorAll("[data-slider]")].map((r) => +r.value).filter((x) => x > 0);
    const o = t.form.querySelector("[data-overall]"), m = vals.length ? avg(vals) : null;
    o.textContent = fmt(m); o.className = "score " + scoreClass(m);
  }
  if (t.matches("[data-range]")) {
    const row = t.closest(".cat-row"), v = +t.value;
    row.querySelector("[data-stars]").style.setProperty("--p", v * 10 + "%");
    row.querySelector("[data-out]").textContent = v || "–";
    const vals = [...t.form.querySelectorAll("[data-range]")].map((r) => +r.value).filter((x) => x > 0);
    const o = t.form.querySelector("[data-overall]"), m = vals.length ? avg(vals) : null;
    o.textContent = fmt(m);
    o.className = "score " + scoreClass(m);
  }

});
document.addEventListener("focusin", (ev) => {
  if (ev.target.id === "gsearch" && ev.target.value.trim().length >= 2) document.getElementById("gresults").hidden = false;
});

document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.change === "retroYear") { location.hash = `#/retro/${t.value}`; return; }
  if (t.dataset.change) { ui[t.dataset.change] = t.value; render(); }
  if (t.dataset.drawPerson) {
    const set = new Set(ui.drawPeople ?? S.members.map((m) => m.id));
    t.checked ? set.add(t.dataset.drawPerson) : set.delete(t.dataset.drawPerson);
    ui.drawPeople = [...set]; ui.drawResult = null; render();
  }
  if (t.matches("[data-add-as]")) ui.addAs = t.value;
  if (t.matches("[data-art]")) { ui.draft = { ...(ui.draft || {}), banner_game: t.value || null }; render(); }
  if (t.dataset.upload) {
    const kind = t.dataset.upload, file = t.files?.[0];
    const isCover = kind === "cover";
    resizeImage(file, isCover ? 1000 : 256, isCover ? 320 : 256, isCover ? 0.62 : 0.82).then((url) => {
      if (kind === "avatar-onb") return act(() => store.updateMe({ avatar_url: url }), "Foto salva!").then(() => openOnboarding());
      ui.draft = { ...(ui.draft || {}), [isCover ? "cover_url" : "avatar_url"]: url };
      render();
      toast("Imagem pronta. Clique em Salvar perfil.");
    }).catch((e) => toast(e.message));
  }
  if (t.matches("[data-status]")) {
    const f = t.form;
    if (t.value === "zerado" && !f.finished_on.value) f.finished_on.value = todayISO();
    if (t.value === "jogando" && !f.started_on.value) f.started_on.value = todayISO();
  }
  if (t.matches("[data-draw-mode]")) { ui.drawMode = t.value; ui.drawResult = null; render(); }
});

document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("form[data-form]");
  if (!f) return;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  const id = f.dataset.id;
  switch (f.dataset.form) {
    case "magic": {
      const btn = f.querySelector("button");
      btn.disabled = true;
      try {
        await store.sendMagicLink(d.email.trim());
        f.innerHTML = `<p>Pronto! Abra o link que enviamos para <b>${esc(d.email)}</b>.</p>`;
      } catch (e) { toast("Erro: " + e.message); btn.disabled = false; }
      return;
    }
    case "join": {
      const btn = f.querySelector("button");
      btn.disabled = true;
      try {
        const ok = await store.joinGroup(d.code.trim(), d.name.trim());
        if (ok) return start();
        toast("Código errado. Confira com o grupo.");
      } catch (e) { toast("Erro: " + e.message); }
      btn.disabled = false;
      return;
    }
    case "game": {
      const g = { title: d.title.trim(), platform: d.platform.trim(), genre: d.genre.trim(), cover_url: safeUrl(d.cover_url.trim()), background_url: safeUrl(d.background_url.trim()) };
      if (!g.title) return;
      if (id) { await act(() => store.updateGame(id, g), "Jogo atualizado"); closeModal(); }
      else {
        try {
          const created = await store.addGame(g);
          closeModal(); await refresh(); toast("Jogo adicionado! Dê sua nota.");
          location.hash = `#/jogo/${created.id}`;
        } catch (e) { toast("Erro: " + e.message); }
      }
      return;
    }
    case "entry": {
      const cats = Object.fromEntries(CATS.map(([k]) => [k, +d[k] > 0 ? +d[k] : null]));
      const vals = Object.values(cats).filter((v) => v != null);
      const entry = {
        ...cats,
        rating: vals.length ? Math.round(avg(vals) * 10) / 10 : null,
        status: d.status || null,
        started_on: d.started_on || null,
        finished_on: d.finished_on || null,
        hours: d.hours === "" ? null : Math.max(0, +d.hours),
        review: (d.review || "").trim(),
        favorite: d.favorite === "1",
      };
      return act(() => store.saveEntry(id, entry), "Avaliação salva").then(() => { if ($modal.querySelector(".rate-box")) closeModal(); });
    }
    case "feed-comment": {
      const body = d.body.trim();
      if (body) return act(() => store.addFeedComment(f.dataset.g, f.dataset.u, body));
      return;
    }
    case "comment": {
      const body = d.body.trim();
      if (body) return act(() => store.addComment(id, body));
      return;
    }
    case "profile":
      return act(() => store.updateMe({
        name: d.name.trim() || S.me.name, bio: (d.bio || "").trim(), emoji: d.emoji || S.me.emoji, color: safeColor(d.color),
        banner_game: d.banner_game || null, platforms: new FormData(f).getAll("platforms").join(", ") || null,
        year_goal: Math.min(365, Math.max(1, Math.round(+d.year_goal || 12))),
        ...(ui.draft && "avatar_url" in ui.draft ? { avatar_url: ui.draft.avatar_url } : {}),
        ...(ui.draft && "cover_url" in ui.draft ? { cover_url: ui.draft.cover_url } : {}),
      }).then(() => { ui.draft = null; }), "Perfil salvo");
  }
});

boot();
