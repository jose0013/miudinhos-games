import { CONFIG } from "./config.js";
import { createStore } from "./store.js";
import { hasRawg, searchGames, gameDetails } from "./rawg.js";

/* ================= constantes ================= */
const STATUS = {
  jogando: { label: "Jogando", short: "Jogando" },
  zerado: { label: "Zerado", short: "Zerados" },
  largado: { label: "Larguei", short: "Largados" },
  quero: { label: "Quero jogar", short: "Quero jogar" },
  comprar: { label: "Quero comprar", short: "Quero comprar" },
};
// as três notas de cada jogo; a nota final é a média delas
const CATS = [["rating_story", "História", "Hist"], ["rating_gameplay", "Gameplay", "Gplay"], ["rating_graphics", "Gráficos", "Gráf"]];
const PLATFORM_OPTS = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "Celular"];
const EMOJIS = ["🎮", "🐉", "🦊", "👾", "🍄", "🐸", "🤖", "🧙", "🐱", "🐼", "👻", "🔥", "⚡", "🌵", "🍕", "🦖", "🐙", "🦄", "💀", "🥷"];
const COLORS = ["#00e054", "#40bcf4", "#ff8000", "#f43f5e", "#a78bfa", "#facc15", "#ec4899", "#22d3ee"];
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
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
};
const icon = (n, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ================= estado ================= */
let store;
let S = { me: null, members: [], games: [], entries: [], comments: [], steam_library: [] };
const ui = { q: "", genre: "", sort: "media", mine: "", shelf: "jogando", drawPeople: null, drawMode: "algum", drawResult: null, descOpen: false, rankCat: "rating", listTab: "quero", libAll: false };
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
const bgVar = (u, prop = "--bg") => (safeUrl(u) ? `${prop}:url(&quot;${esc(encodeURI(safeUrl(u)))}&quot;)` : "");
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
  S.entries.filter((e) => (!uid || e.user_id === uid) && (e.rating != null || ["jogando", "zerado", "largado"].includes(e.status)))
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
const avatar = (m, cls = "") => `<span class="avatar ${cls}" style="--c:${safeColor(m.color)}" title="${esc(m.name)}">${esc(m.emoji || "🎮")}</span>`;
const memberLink = (m) => `<a href="#/membro/${m.id}" class="mlink">${esc(m.name)}</a>`;
// Estrelas: nota 0–10 vira 0–5 estrelas (cada meia estrela = 1 ponto)
const stars = (r, cls = "") => (r == null ? "" : `<span class="stars ${cls}" style="--p:${Math.max(0, Math.min(10, +r)) * 10}%" role="img" aria-label="${fmt(+r)} de 10"></span>`);
const scoreClass = (r) => (r == null ? "" : r >= 8.5 ? "top" : r >= 7 ? "good" : r >= 5 ? "mid" : "low");
const score = (r, cls = "") => `<span class="score ${scoreClass(r)} ${cls}">${fmt(r)}</span>`;
const empty = (msg) => `<p class="empty">${msg}</p>`;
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
  const hours = es.reduce((s, e) => s + (+e.hours || 0), 0);
  const wants = es.filter((e) => e.status === "quero").length;
  const comments = S.comments.filter((c) => c.user_id === uid).length;
  const added = S.games.filter((g) => g.created_by === uid).length;
  const genres = new Set(es.flatMap((e) => (gameById(e.game_id)?.genre || "").split(",").map((x) => x.trim()).filter(Boolean)));
  const contra = rs.some((e) => { const r = rated(e.game_id); if (r.length < 3) return false; const others = avg(r.filter((x) => x.user_id !== uid).map((x) => +x.rating)); return Math.abs(+e.rating - others) >= 4; });
  const perfect = rs.filter((e) => +e.rating === 10).length;
  const list = [
    ["🎮", "Primeiro play", "Deu a primeira nota", rs.length >= 1],
    ["🏆", "Zerador", "Zerou 5 jogos", zer >= 5],
    ["👑", "Lenda", "Zerou 20 jogos", zer >= 20],
    ["✍️", "Crítico", "Escreveu 5 reviews", reviews >= 5],
    ["⏳", "Sem vida social", "100 horas jogadas", hours >= 100],
    ["💀", "Viciado de verdade", "500 horas jogadas", hours >= 500],
    ["🔥", "Do contra", "Deu uma nota 4 pontos longe da média do grupo", contra],
    ["⭐", "Sonhador", "10 jogos no backlog", wants >= 10],
    ["💬", "Tagarela", "10 comentários", comments >= 10],
    ["🧭", "Explorador", "Jogou 6 gêneros diferentes", genres.size >= 6],
    ["📦", "Curador", "Adicionou 10 jogos", added >= 10],
    ["💯", "Coração mole", "Deu nota 10 para 3 jogos", perfect >= 3],
  ];
  return list.map(([i, n, d, ok]) => ({ icon: i, name: n, desc: d, ok }));
}

/* ================= inicialização ================= */
async function boot() {
  document.title = CONFIG.groupName;
  try {
    store = await createStore();
  } catch (e) {
    $main.innerHTML = `<div class="center-box"><h2>Não consegui conectar</h2><p>${esc(e.message)}</p></div>`;
    return;
  }
  store.onAuthChange?.(() => start());
  window.addEventListener("hashchange", () => { closeSearch(); render(); window.scrollTo(0, 0); });
  window.addEventListener("focus", () => { if (S.me && store.mode === "supabase") refresh(); });
  start();
}

async function start() {
  const me = await store.currentUser().catch((e) => ({ error: e.message }));
  $top.innerHTML = "";
  if (!me) return renderLogin();
  if (me.needsCode) return renderJoin(me.suggestedName);
  if (me.error) { $main.innerHTML = `<div class="center-box"><h2>Erro</h2><p>${esc(me.error)}</p></div>`; return; }
  S.me = me;
  renderTop();
  await refresh();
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
const loginHeader = () => `<div class="wordmark big">${wordmark()}</div><p class="muted">${esc(CONFIG.tagline)}</p>`;
const wordmark = () => { const [a, ...b] = CONFIG.groupName.split(" "); return `<span>${esc(a)}</span>${b.length ? `<em>${esc(b.join(" "))}</em>` : ""}`; };

async function renderLogin() {
  if (store.mode === "demo") {
    const opts = await store.loginOptions();
    $main.innerHTML = `<div class="center-box login">${loginHeader()}
      <div class="demo-note">Modo demonstração: os dados ficam salvos só neste navegador.</div>
      <h3>Quem é você?</h3>
      <div class="who">${opts.map((m) => `<button class="who-btn" data-action="login-as" data-id="${m.id}">${avatar(m, "lg")}<span>${esc(m.name)}</span></button>`).join("")}</div>
    </div>`;
  } else {
    $main.innerHTML = `<div class="center-box login">${loginHeader()}
      <button class="btn google-btn" data-action="google">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Entrar com Google
      </button>
      <details class="alt-login">
        <summary>Prefiro entrar por e-mail</summary>
        <form data-form="magic" class="stack">
          <label>Seu e-mail<input type="email" name="email" required placeholder="voce@email.com" autocomplete="email"></label>
          <button class="btn">Receber link de acesso</button>
        </form>
      </details>
      <p class="muted small">No primeiro acesso, você vai precisar do código de convite do grupo.</p>
    </div>`;
  }
}

function renderJoin(suggestedName) {
  $main.innerHTML = `<div class="center-box login">${loginHeader()}
    <h2>Bem-vindo!</h2>
    <p class="muted">Digite o código de convite que o grupo te mandou. É só desta vez.</p>
    <form data-form="join" class="stack">
      <label>Código de convite<input name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Como quer ser chamado?<input name="name" required maxlength="30" value="${esc(suggestedName || "")}"></label>
      <button class="btn primary">Entrar no grupo</button>
    </form>
    <button class="linklike muted small" data-action="logout">Usar outra conta</button></div>`;
  $main.querySelector("input[name=code]").focus();
}

/* ================= topo ================= */
const NAV = [
  ["", "Início", "home"],
  ["jogos", "Jogos", "grid"],
  ["rankings", "Rankings", "trophy"],
  ["membros", "Galera", "users"],
  ["backlog", "Listas", "list"],
  ["stats", "Stats", "chart"],
];

function renderTop() {
  $top.innerHTML = `
    <header class="topbar">
      <a href="#/" class="wordmark">${wordmark()}</a>
      <nav class="nav">${NAV.map(([h, l, i]) => `<a href="#/${h}" data-nav="${h}">${icon(i)}<span>${l}</span></a>`).join("")}</nav>
      <div class="gsearch">
        ${icon("search", "gs-ico")}
        <input id="gsearch" type="search" placeholder="Buscar ou adicionar jogo…" autocomplete="off" aria-label="Buscar jogo">
        <div id="gresults" class="gresults" hidden></div>
      </div>
      <a href="#/membro/${S.me.id}" class="me-link" id="me-link"></a>
    </header>
    ${store.mode === "demo" ? `<div class="demo-bar">Modo demonstração · dados salvos só neste navegador · <button class="linklike" data-action="reset-demo">restaurar exemplo</button></div>` : ""}`;
  updateTopMe();
}
function updateTopMe() {
  const el = document.getElementById("me-link");
  if (el && S.me) el.innerHTML = avatar(S.me);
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
    const input = document.getElementById("gsearch");
    if (input) input.value = "";
    closeSearch();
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
  const [, view = "", id] = location.hash.slice(1).split("/");
  const views = { "": viewHome, jogos: viewGames, jogo: viewGame, membros: viewMembers, membro: viewMember, backlog: viewBacklog, sorteio: viewDraw, stats: viewStats, perfil: viewProfile, rankings: viewRankings, comparar: viewCompare };
  const active = view === "jogo" ? "jogos" : view === "membro" || view === "comparar" ? "membros" : view === "sorteio" ? "backlog" : view;
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === active));
  $main.innerHTML = (views[view] || viewHome)(id) + footer();
  if (pricePending.size) setTimeout(loadPendingPrices, 0);
  if (view === "jogos" && ui.focusSearch) {
    const q = document.getElementById("q");
    q?.focus(); q?.setSelectionRange(q.value.length, q.value.length);
  }
}
const footer = () => `<footer class="foot">${esc(CONFIG.groupName)} · feito pela galera${hasRawg() ? ` · dados de jogos: <a href="https://rawg.io" target="_blank" rel="noopener">RAWG</a>` : ""} · <a href="privacidade.html">Privacidade</a></footer>`;

/* ================= início (dashboard) ================= */
function activityItems(limit = 12) {
  return [
    ...S.entries.filter((e) => e.rating != null || e.status || (e.review || "").trim()).map((e) => ({ t: e.updated_at, kind: "entry", e })),
    ...S.comments.map((c) => ({ t: c.created_at, kind: "comment", c })),
    ...S.games.map((g) => ({ t: g.created_at, kind: "game", g })),
  ].sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, limit);
}
function activityRow(a) {
  if (a.kind === "entry") {
    const { e } = a, m = member(e.user_id), g = gameById(e.game_id);
    if (!g) return "";
    const verb = (e.review || "").trim() ? "escreveu sobre" : e.rating != null ? "avaliou" : e.status === "zerado" ? "zerou" : e.status === "jogando" ? "começou" : e.status === "largado" ? "largou" : e.status === "comprar" ? "quer comprar" : "quer jogar";
    return `<div class="act">${poster(g, { cls: "sm" })}<div class="act-body">
      <div class="act-line">${avatar(m, "sm")} ${memberLink(m)} <span class="muted">${verb}</span> ${gameLink(g.id)} ${e.favorite ? `<span class="fav-mini" title="Favorito">${icon("heart")}</span>` : ""}</div>
      ${e.rating != null ? `<div class="row tight">${stars(e.rating)} ${catChips(e)}</div>` : ""}
      ${(e.review || "").trim() ? `<p class="act-review">${esc(e.review.slice(0, 220))}${e.review.length > 220 ? "…" : ""}</p>` : ""}
      <span class="muted small">${ago(a.t)}</span></div></div>`;
  }
  if (a.kind === "comment") {
    const { c } = a, m = member(c.user_id), g = gameById(c.game_id);
    if (!g) return "";
    return `<div class="act">${poster(g, { cls: "sm" })}<div class="act-body"><div class="act-line">${avatar(m, "sm")} ${memberLink(m)} <span class="muted">comentou em</span> ${gameLink(g.id)}</div><p class="act-review">“${esc(c.body.slice(0, 160))}”</p><span class="muted small">${ago(a.t)}</span></div></div>`;
  }
  const { g } = a, m = member(g.created_by);
  return `<div class="act">${poster(g, { cls: "sm" })}<div class="act-body"><div class="act-line">${avatar(m, "sm")} ${memberLink(m)} <span class="muted">adicionou</span> ${gameLink(g.id)}</div><span class="muted small">${ago(a.t)}</span></div></div>`;
}
// as três notas, pequenas, ao lado das estrelas
const catChips = (e) => CATS.filter(([k]) => e[k] != null).map(([k, l, sh]) => `<span class="cat-chip" title="${l}">${sh} ${fmtInt(e[k])}</span>`).join("");

function memberSummary(m) {
  const es = entriesBy(m.id);
  const rs = es.filter((e) => e.rating != null);
  const playing = es.filter((e) => e.status === "jogando").sort(byDate("updated_at")).map((e) => gameById(e.game_id)).filter(Boolean);
  const lastDone = es.filter((e) => e.status === "zerado").sort((a, b) => String(b.finished_on || b.updated_at).localeCompare(String(a.finished_on || a.updated_at)))[0];
  const best = rs.slice().sort((a, b) => b.rating - a.rating)[0];
  const genres = genreCounts(m.id).slice(0, 3);
  const maxG = genres[0]?.[1] || 1;
  return `<article class="friend" style="--c:${safeColor(m.color)}">
    <a href="#/membro/${m.id}" class="friend-head">${avatar(m, "lg")}<div><b>${esc(m.name)}</b><span class="muted small">${es.filter((e) => e.status === "zerado").length} zerados · ${rs.length} notas · ${Math.round(es.reduce((s, e) => s + (+e.hours || 0), 0))} h</span></div>
      <span class="friend-avg ${scoreClass(avg(rs.map((e) => +e.rating)))}" title="Média das notas que deu">${fmt(avg(rs.map((e) => +e.rating)))}</span></a>
    <div class="friend-body">
      <div class="friend-playing">
        <span class="mini-label">Jogando agora</span>
        ${playing.length ? `<div class="mini-row">${playing.slice(0, 3).map((g) => poster(g, { cls: "sm" })).join("")}</div>` : `<span class="muted small">nada no momento</span>`}
      </div>
      <div class="friend-facts">
        ${lastDone ? `<div><span class="mini-label">Último zerado</span>${gameLink(lastDone.game_id)}${lastDone.finished_on ? ` <span class="muted small">${fmtDate(lastDone.finished_on)}</span>` : ""}</div>` : ""}
        ${best ? `<div><span class="mini-label">Nota mais alta</span>${gameLink(best.game_id)} ${score(+best.rating)}</div>` : ""}
        ${genres.length ? `<div><span class="mini-label">Gêneros que mais joga</span>${genres.map(([g, n]) => `<div class="mini-bar"><span>${esc(g)}</span><i style="width:${(n / maxG) * 100}%"></i><b>${n}</b></div>`).join("")}</div>` : ""}
      </div>
    </div>
    ${libOf(m.id).length ? `<div class="friend-steam">${icon("grid")} ${libOf(m.id).length} jogos na Steam · ${Math.round(libOf(m.id).reduce((s, l) => s + l.playtime, 0) / 60)} h jogadas</div>` : ""}
    ${m.id !== S.me.id ? `<a class="friend-cmp" href="#/comparar/${m.id}">Comparar comigo →</a>` : `<a class="friend-cmp" href="#/membro/${m.id}">Meu perfil →</a>`}
  </article>`;
}

// gêneros mais jogados pelo grupo, com a parte de cada um (barras empilhadas)
function groupGenreChart(limit = 8) {
  const rows = genreCounts().slice(0, limit);
  if (!rows.length) return empty("Os gêneros aparecem quando a galera marcar jogos como jogando, zerado ou der notas.");
  const max = rows[0][1];
  const per = Object.fromEntries(S.members.map((m) => [m.id, Object.fromEntries(genreCounts(m.id))]));
  return `<div class="stack-chart">${rows.map(([g, total]) => `
    <div class="sc-row"><span class="sc-label">${esc(g)}</span>
      <div class="sc-track" style="width:${(total / max) * 100}%">${S.members.map((m) => per[m.id][g] ? `<i style="flex:${per[m.id][g]};--c:${safeColor(m.color)}" title="${esc(m.name)}: ${per[m.id][g]}"></i>` : "").join("")}</div>
      <b class="sc-val">${total}</b></div>`).join("")}</div>
    <div class="sc-key">${S.members.map((m) => `<span><i style="--c:${safeColor(m.color)}"></i>${esc(m.name)}</span>`).join("")}</div>`;
}

function viewHome() {
  const playing = S.entries.filter((e) => e.status === "jogando").sort(byDate("updated_at"));
  const featuredEntry = playing.find((e) => gameById(e.game_id)?.background_url) || playing[0];
  const featured = featuredEntry ? gameById(featuredEntry.game_id) : S.games.slice().sort(byDate("created_at"))[0];
  const ranked = S.games.filter((g) => rated(g.id).length).sort((a, b) => gameAvg(b.id) - gameAvg(a.id)).slice(0, 5);
  const thisYear = String(new Date().getFullYear());
  const totals = [
    [S.games.length, "jogos"],
    [S.entries.filter((e) => e.status === "zerado").length, "zerados"],
    [S.entries.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(thisYear)).length, `zerados em ${thisYear}`],
    [S.entries.filter((e) => e.rating != null).length, "notas"],
    [Math.round(S.entries.reduce((s, e) => s + (+e.hours || 0), 0)), "horas"],
  ];
  const hero = featured ? `
    <section class="hero" style="${bgVar(featured.background_url)}">
      <div class="hero-in">
        ${poster(featured, { cls: "lg" })}
        <div class="hero-txt">
          <span class="kicker">${featuredEntry ? `${esc(member(featuredEntry.user_id).name)} está jogando` : "Adicionado recentemente"}</span>
          <h1>${esc(featured.title)}</h1>
          <p class="muted">${esc([year(featured), featured.developers, featured.genre].filter(Boolean).join(" · "))}</p>
          ${gameAvg(featured.id) != null ? `<div class="row">${stars(gameAvg(featured.id), "lg")} <span class="muted">nota do grupo ${fmt(gameAvg(featured.id))}</span></div>` : ""}
          <a class="btn primary" href="#/jogo/${featured.id}">Ver jogo</a>
        </div>
      </div>
    </section>` : `
    <section class="hero hero-empty"><div class="hero-in"><div class="hero-txt">
      <h1>Bem-vindos aos ${esc(CONFIG.groupName)}!</h1>
      <p class="muted">Comece buscando um jogo lá em cima, em “Buscar ou adicionar jogo”.</p>
    </div></div></section>`;

  return `${hero}
    <div class="page">
      <div class="totals">${totals.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>

      <section class="sec">
        <h2 class="sec-title">A galera</h2>
        <div class="friends">${S.members.slice().sort((a, b) => (a.id === S.me.id ? -1 : b.id === S.me.id ? 1 : 0)).map(memberSummary).join("")}</div>
      </section>

      <div class="cols even">
        <section class="sec card">
          <h2 class="sec-title">Gêneros mais jogados pelo grupo</h2>
          ${groupGenreChart()}
        </section>
        <section class="sec card">
          <h2 class="sec-title">Top 5 do grupo <a href="#/rankings" class="sec-more">ver rankings →</a></h2>
          ${ranked.length ? `<ol class="rank">${ranked.map((g, i) => `<li><span class="pos">${i + 1}</span>${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="grow glink">${esc(g.title)}</a><span class="who-mini">${rated(g.id).map((e) => avatar(member(e.user_id), "sm")).join("")}</span>${score(gameAvg(g.id))}</li>`).join("")}</ol>` : empty("Ninguém deu nota ainda.")}
        </section>
      </div>

      ${wishPromos()}

      <section class="sec">
        <h2 class="sec-title">Atividade recente</h2>
        <div class="feed">${activityItems(10).map(activityRow).join("") || empty("Nada por aqui ainda. Busque um jogo lá em cima e dê sua nota!")}</div>
      </section>
    </div>`;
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

function reviewCard(e) {
  const g = gameById(e.game_id), m = member(e.user_id);
  if (!g) return "";
  return `<article class="review-card">${poster(g, { cls: "sm" })}<div>
    <a href="#/jogo/${g.id}" class="glink"><b>${esc(g.title)}</b></a> <span class="muted small">${esc(year(g))}</span>
    <div class="row tight">${avatar(m, "sm")} ${memberLink(m)} ${stars(e.rating, "sm")} ${catChips(e)}</div>
    <p>${esc(e.review.slice(0, 280))}${e.review.length > 280 ? "…" : ""}</p></div></article>`;
}

/* ================= lista de jogos ================= */
function viewGames() {
  const q = ui.q.trim().toLowerCase();
  const list = S.games.filter((g) =>
    (!q || g.title.toLowerCase().includes(q)) &&
    (!ui.genre || (g.genre || "").split(",").map((x) => x.trim()).includes(ui.genre)) &&
    (!ui.mine || (ui.mine === "sem" ? myEntry(g.id)?.rating == null : myEntry(g.id)?.status === ui.mine)));
  const sorters = {
    media: (a, b) => (gameAvg(b.id) ?? -1) - (gameAvg(a.id) ?? -1),
    recente: byDate("created_at"),
    nome: (a, b) => a.title.localeCompare(b.title, "pt-BR"),
    lancamento: (a, b) => String(b.released || "").localeCompare(String(a.released || "")),
    critica: (a, b) => (b.metacritic ?? -1) - (a.metacritic ?? -1),
    treta: (a, b) => spread(b.id) - spread(a.id),
  };
  list.sort(sorters[ui.sort]);
  const genres = [...new Set(S.games.flatMap((g) => (g.genre || "").split(",").map((x) => x.trim())).filter(Boolean))].sort();

  return `<div class="page">
    <div class="page-head"><h1>Jogos <span class="muted count">${S.games.length}</span></h1>
      <button class="btn primary" data-action="focus-search">${icon("plus")} Adicionar jogo</button></div>
    <div class="filters">
      <input id="q" type="search" placeholder="Filtrar a lista…" value="${esc(ui.q)}" data-input="q">
      <select data-change="genre"><option value="">Todos os gêneros</option>${genres.map((g) => `<option ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
      <select data-change="mine">
        <option value="">Qualquer status</option>
        ${Object.entries(STATUS).map(([k, s]) => `<option value="${k}" ${ui.mine === k ? "selected" : ""}>Eu: ${s.label}</option>`).join("")}
        <option value="sem" ${ui.mine === "sem" ? "selected" : ""}>Ainda não dei nota</option>
      </select>
      <select data-change="sort">
        ${[["media", "Maior média do grupo"], ["recente", "Adicionados recentemente"], ["lancamento", "Lançamento"], ["critica", "Nota da crítica"], ["nome", "Nome"], ["treta", "Mais polêmicos"]].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>${l}</option>`).join("")}
      </select>
    </div>
    ${list.length ? `<div class="poster-grid">${list.map(gridItem).join("")}</div>` : empty(S.games.length ? "Nenhum jogo com esses filtros." : "Nenhum jogo ainda. Use a busca lá em cima para adicionar o primeiro!")}
  </div>`;
}
function gridItem(g) {
  const a = gameAvg(g.id), mine = myEntry(g.id);
  const overlay = `<span class="poster-ov">${a != null ? `${stars(a, "sm")}<small>${fmt(a)} · ${rated(g.id).length} nota(s)</small>` : "<small>sem notas</small>"}</span>${mine?.status ? `<span class="tag-st st-${mine.status}">${STATUS[mine.status].label}</span>` : ""}`;
  return `<div class="grid-item">${poster(g, { overlay })}<div class="gi-txt"><span class="gi-title">${esc(g.title)}</span><span class="muted small">${esc(year(g))}</span></div></div>`;
}

/* ================= página do jogo ================= */
function starInput(key, label, value) {
  const v = value != null ? Math.round(+value) : 0;
  return `<div class="cat-row" data-cat="${key}">
    <span class="cat-label">${label}</span>
    <div class="star-input">
      <span class="stars xl" data-stars style="--p:${v * 10}%"></span>
      <input type="range" name="${key}" min="0" max="10" step="1" value="${v}" aria-label="${label}: nota de 0 a 10" data-range>
    </div>
    <output class="cat-out" data-out>${v ? v : "–"}</output>
  </div>`;
}

function viewGame(id) {
  const g = gameById(id);
  if (!g) return `<div class="center-box"><h2>Jogo não encontrado</h2><a href="#/jogos" class="btn">Voltar</a></div>`;
  const mine = myEntry(g.id) || {};
  const a = gameAvg(g.id);
  const reviews = entriesOf(g.id).filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
  const comments = S.comments.filter((c) => c.game_id === g.id).sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
  // nota antiga (antes das 3 categorias) vira o valor inicial das três
  const legacy = mine.rating != null && CATS.every(([k]) => mine[k] == null) ? mine.rating : null;
  const shots = g.screenshots.map(safeUrl).filter(Boolean);
  const facts = [
    g.released && ["Lançamento", fmtDate(g.released)],
    g.developers && ["Desenvolvedora", g.developers],
    g.platform && ["Plataformas", g.platform],
    g.playtime && ["Tempo médio", `${g.playtime} h`],
  ].filter(Boolean);
  const others = entriesOf(g.id).filter((e) => e.user_id !== S.me.id && (e.rating != null || (e.review || "").trim()));

  return `
    <section class="game-hero" style="${bgVar(g.background_url)}">
      <div class="gh-in">
        ${poster(g, { cls: "xl", link: false })}
        <div class="gh-info">
          <h1>${esc(g.title)} ${year(g) ? `<span class="gh-year">${esc(year(g))}</span>` : ""}</h1>
          ${g.developers ? `<p class="gh-dev">de <b>${esc(g.developers)}</b></p>` : ""}
          <div class="tags">${(g.genre || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => `<span class="tag">${esc(x)}</span>`).join("")}</div>
          <div class="gh-scores">
            <div class="gh-score"><span class="big-num ${scoreClass(a)}">${fmt(a)}</span><span class="muted small">Galera<br>${rated(g.id).length} nota(s)</span></div>
            ${CATS.map(([k, l]) => catAvg(g.id, k) != null ? `<div class="gh-score sub"><span class="mid-num">${fmt(catAvg(g.id, k))}</span><span class="muted small">${l}</span></div>` : "").join("")}
            ${g.metacritic ? `<div class="gh-score">${metaBadge(g.metacritic)}<span class="muted small">Crítica<br>Metacritic</span></div>` : ""}
            ${g.playtime ? `<div class="gh-score"><span class="big-num plain">${g.playtime}h</span><span class="muted small">Tempo<br>médio</span></div>` : ""}
          </div>
        </div>
      </div>
    </section>

    <div class="page game-page">
      ${!mine.rating && others.length ? `<div class="others-said">${icon("users")}<span>${others.map((e) => `<b>${esc(member(e.user_id).name)}</b>${e.rating != null ? ` deu ${fmt(+e.rating)}` : " escreveu uma review"}`).join(" · ")}. <a href="#galera-notas" class="linklike">Ver o que acharam ↓</a></span></div>` : ""}
      <div class="cols wide-left">
        <div>
          <section class="sec card">
            <h2 class="sec-title">Minha avaliação</h2>
            <form data-form="entry" data-id="${g.id}" class="stack">
              <div class="status-pick">
                ${Object.entries(STATUS).map(([k, s]) => `<label><input type="radio" name="status" value="${k}" ${mine.status === k ? "checked" : ""} data-status><span class="st-${k}">${s.label}</span></label>`).join("")}
                <label><input type="radio" name="status" value="" ${!mine.status ? "checked" : ""} data-status><span>Nenhum</span></label>
              </div>
              <div class="cats">
                ${CATS.map(([k, l]) => starInput(k, l, mine[k] ?? legacy)).join("")}
              </div>
              <div class="overall-row">
                <span>Minha nota</span><b data-overall class="score ${scoreClass(mine.rating)}">${fmt(mine.rating)}</b>
                <span class="muted small">média das três</span>
                <button type="button" class="fav-btn ${mine.favorite ? "on" : ""}" data-action="toggle-fav" aria-pressed="${mine.favorite ? "true" : "false"}" title="Favorito">${icon("heart")}</button>
                <input type="hidden" name="favorite" value="${mine.favorite ? "1" : ""}">
              </div>
              <div class="row2">
                <label>Comecei em<input type="date" name="started_on" value="${esc(mine.started_on || "")}"></label>
                <label>Zerei em<input type="date" name="finished_on" value="${esc(mine.finished_on || "")}"></label>
                <label>Horas jogadas${libGame(S.me.id, steamId(g)) ? ` <span class="muted small">(Steam: ${hoursFmt(libGame(S.me.id, steamId(g)).playtime)})</span>` : ""}<input type="number" name="hours" min="0" step="0.5" value="${mine.hours ?? (libGame(S.me.id, steamId(g)) ? Math.round(libGame(S.me.id, steamId(g)).playtime / 6) / 10 : "")}" placeholder="opcional"></label>
              </div>
              <label>Review<textarea name="review" rows="3" maxlength="2000" placeholder="O que você achou da história, da gameplay, dos gráficos?">${esc(mine.review || "")}</textarea></label>
              <div class="row"><button class="btn primary">Salvar</button>${mine.rating != null ? `<button type="button" class="btn ghost" data-action="clear-rating">Tirar notas</button>` : ""}</div>
            </form>
          </section>

          <section class="sec" id="galera-notas">
            <h2 class="sec-title">Notas da galera</h2>
            ${compareTable(g.id)}
            ${spread(g.id) >= 3 ? `<p class="treta-note">Treta! As notas variam ${fmt(spread(g.id))} pontos.</p>` : ""}
          </section>

          <section class="sec">
            <h2 class="sec-title">Reviews da galera</h2>
            ${reviews.length ? reviews.map((e) => `<article class="review">
              <div class="review-head">${avatar(member(e.user_id))}${memberLink(member(e.user_id))}${stars(e.rating, "sm")} ${catChips(e)}${e.favorite ? `<span class="fav-mini">${icon("heart")}</span>` : ""}<span class="muted small">${e.finished_on ? `zerou em ${fmtDate(e.finished_on)}` : ago(e.updated_at)}</span></div>
              <p>${esc(e.review)}</p></article>`).join("") : empty("Ninguém escreveu review ainda.")}
          </section>

          ${shots.length ? `<section class="sec">
            <h2 class="sec-title">Imagens</h2>
            <div class="shots">${shots.map((s, i) => `<button class="shot" data-action="open-shot" data-i="${i}"><img src="${esc(s)}" alt="Imagem ${i + 1} de ${esc(g.title)}" loading="lazy"></button>`).join("")}</div>
          </section>` : ""}

          ${g.description ? `<section class="sec">
            <h2 class="sec-title">Sobre o jogo</h2>
            <div class="desc ${ui.descOpen ? "open" : ""}">${esc(g.description).split(/\n+/).map((p) => `<p>${p}</p>`).join("")}</div>
            <button class="linklike" data-action="toggle-desc">${ui.descOpen ? "Mostrar menos" : "Ler mais"}</button>
          </section>` : ""}

          <section class="sec">
            <h2 class="sec-title">Comentários</h2>
            ${comments.map((c) => `<div class="comment">${avatar(member(c.user_id), "sm")}<div class="grow">${memberLink(member(c.user_id))} <span class="muted small">${ago(c.created_at)}</span><p>${esc(c.body)}</p></div>
              ${c.user_id === S.me.id ? `<button class="icon-btn" title="Apagar" data-action="delete-comment" data-id="${c.id}">✕</button>` : ""}</div>`).join("") || empty("Sem comentários. Comece a conversa!")}
            <form data-form="comment" data-id="${g.id}" class="comment-form">
              <input name="body" maxlength="2000" required placeholder="Escreva um comentário…">
              <button class="btn primary">Enviar</button>
            </form>
          </section>
        </div>

        <aside>
          ${facts.length ? `<section class="sec card">
            <h2 class="sec-title">Informações</h2>
            <dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
          </section>` : ""}
          ${steamId(g) && store.mode === "supabase" ? `<section class="sec card steam-card">
            <h2 class="sec-title">Preço na Steam</h2>
            <div class="row">${priceTag(steamId(g), "lg") || `<span class="muted small">Sem preço na loja brasileira.</span>`}</div>
            <a class="store" href="https://store.steampowered.com/app/${steamId(g)}/" target="_blank" rel="noopener">Abrir na Steam ↗</a>
            ${S.members.filter((m) => libGame(m.id, steamId(g))).length ? `<p class="muted small lib-owners">Na biblioteca de: ${S.members.filter((m) => libGame(m.id, steamId(g))).map((m) => `${avatar(m, "sm")} ${esc(m.name)} <span class="muted">(${hoursFmt(libGame(m.id, steamId(g)).playtime)})</span>`).join(" ")}</p>` : ""}
          </section>` : ""}
          ${g.stores.length ? `<section class="sec card">
            <h2 class="sec-title">Onde comprar</h2>
            <div class="stores">${g.stores.filter((s) => safeUrl(s.url)).map((s) => `<a class="store" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join("")}</div>
          </section>` : ""}
          <section class="sec card">
            <p class="muted small">Adicionado por ${memberLink(member(g.created_by))} · ${ago(g.created_at)}</p>
            <div class="row">
              <button class="btn ghost" data-action="edit-game" data-id="${g.id}">Editar</button>
              ${g.created_by === S.me.id ? `<button class="btn ghost danger" data-action="delete-game" data-id="${g.id}">Excluir</button>` : ""}
            </div>
          </section>
        </aside>
      </div>
    </div>`;
}

// tabela com as 3 notas de cada um, datas e status
function compareTable(gid) {
  const rows = entriesOf(gid).slice().sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  if (!rows.length) return empty("Ninguém marcou este jogo ainda.");
  const cell = (v) => `<td class="num">${v != null ? fmtInt(v) : "<span class='muted'>–</span>"}</td>`;
  return `<div class="table-wrap"><table class="cmp">
    <thead><tr><th></th>${CATS.map(([, l]) => `<th>${l}</th>`).join("")}<th>Nota</th><th class="hide-sm">Status</th></tr></thead>
    <tbody>${rows.map((e) => { const m = member(e.user_id); return `<tr class="${e.user_id === S.me.id ? "me" : ""}">
      <th>${avatar(m, "sm")} ${memberLink(m)}</th>${CATS.map(([k]) => cell(e[k])).join("")}<td class="num">${e.rating != null ? score(+e.rating) : "–"}</td>
      <td class="hide-sm">${e.status ? `<span class="tag-st st-${e.status}">${STATUS[e.status].label}</span>` : ""}${e.finished_on ? `<span class="muted small"> ${fmtDate(e.finished_on)}</span>` : ""}${e.hours ? `<span class="muted small"> · ${fmt(+e.hours)} h</span>` : ""}</td></tr>`; }).join("")}
    ${rated(gid).length > 1 ? `<tr class="avg-row"><th>Galera</th>${CATS.map(([k]) => `<td class="num">${fmt(catAvg(gid, k))}</td>`).join("")}<td class="num">${score(gameAvg(gid))}</td><td class="hide-sm"></td></tr>` : ""}
    </tbody></table></div>`;
}

function compareBars(gid) {
  const es = entriesOf(gid);
  const rows = S.members.map((m) => ({ m, e: es.find((x) => x.user_id === m.id) }))
    .filter((r) => r.e?.rating != null).sort((a, b) => b.e.rating - a.e.rating);
  const a = gameAvg(gid);
  return `<div class="bars">${rows.map(({ m, e }) => `
    <div class="bar-row">
      <span class="bar-name">${avatar(m, "sm")} ${esc(m.name)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${+e.rating * 10}%;--c:${safeColor(m.color)}"></div>
        ${a != null ? `<div class="bar-avg" style="left:${a * 10}%" title="média"></div>` : ""}</div>
      <span class="bar-val">${fmt(+e.rating)}</span>
    </div>`).join("")}</div>`;
}

/* ================= galera e perfis ================= */
function viewMembers() {
  return `<div class="page">
    <div class="page-head"><h1>A galera</h1></div>
    <div class="member-grid">${S.members.map((m) => {
      const es = entriesBy(m.id);
      const favs = es.filter((e) => e.favorite).map((e) => gameById(e.game_id)).filter(Boolean).slice(0, 4);
      const got = achievements(m.id).filter((x) => x.ok);
      return `<a href="#/membro/${m.id}" class="member-card" style="--c:${safeColor(m.color)}">
        <div class="mc-head">${avatar(m, "lg")}<div><b>${esc(m.name)}</b><span class="muted small">${es.filter((e) => e.rating != null).length} notas · ${es.filter((e) => e.status === "zerado").length} zerados · ${got.length} conquistas</span></div></div>
        ${m.bio ? `<p class="muted small">${esc(m.bio)}</p>` : ""}
        <div class="fav4">${[0, 1, 2, 3].map((i) => favs[i] ? poster(favs[i], { link: false }) : `<span class="poster empty-slot"></span>`).join("")}</div>
      </a>`;
    }).join("")}</div>
  </div>`;
}

const SHELVES = [["jogando", "Jogando"], ["zerado", "Zerados"], ["quero", "Quero jogar"], ["comprar", "Quero comprar"], ["largado", "Largados"], ["notas", "Ranking pessoal"]];

function viewMember(id) {
  const m = S.members.find((x) => x.id === id);
  if (!m) return `<div class="center-box"><h2>Membro não encontrado</h2></div>`;
  const es = entriesBy(m.id);
  const rs = es.filter((e) => e.rating != null);
  const favs = es.filter((e) => e.favorite).sort(byDate("updated_at")).map((e) => gameById(e.game_id)).filter(Boolean);
  const bannerGame = gameById(m.banner_game) || favs.find((g) => g.background_url) || es.map((e) => gameById(e.game_id)).find((g) => g?.background_url);
  const ach = achievements(m.id);
  const shelfKey = ui.shelf;
  const shelfList = shelfKey === "notas"
    ? rs.slice().sort((a, b) => b.rating - a.rating)
    : es.filter((e) => e.status === shelfKey).sort((a, b) => String(b.finished_on || b.updated_at).localeCompare(String(a.finished_on || a.updated_at)));
  const reviews = es.filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
  const thisYear = String(new Date().getFullYear());
  const counts = [
    [es.filter((e) => e.status === "zerado").length, "zerados"],
    [es.filter((e) => e.status === "zerado" && String(e.finished_on || "").startsWith(thisYear)).length, `em ${thisYear}`],
    [rs.length, "notas"],
    [Math.round(es.reduce((s, e) => s + (+e.hours || 0), 0)), "horas"],
    [fmt(avg(rs.map((e) => +e.rating))), "média"],
  ];
  const genres = genreCounts(m.id).slice(0, 6);
  const maxG = genres[0]?.[1] || 1;
  const catMeans = CATS.map(([k, l]) => [l, avg(es.filter((e) => e[k] != null).map((e) => +e[k]))]);
  const platforms = (m.platforms || "").split(",").map((x) => x.trim()).filter(Boolean);

  return `
    <section class="profile-hero" style="${bgVar(bannerGame?.background_url)};--c:${safeColor(m.color)}">
      <div class="ph-in">
        ${avatar(m, "xl")}
        <div class="ph-txt">
          <h1>${esc(m.name)}</h1>
          ${m.bio ? `<p>${esc(m.bio)}</p>` : ""}
          ${platforms.length ? `<div class="tags">${platforms.map((p) => `<span class="tag plat">${esc(p)}</span>`).join("")}</div>` : ""}
          <div class="row">${m.id === S.me.id ? `<a href="#/perfil" class="btn ghost small-btn">Editar perfil</a>` : `<a href="#/comparar/${m.id}" class="btn primary small-btn">Comparar comigo</a>`}</div>
        </div>
        <div class="ph-counts">${counts.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>
      </div>
    </section>
    <div class="page">
      <div class="cols even">
        <section class="sec">
          <h2 class="sec-title">Favoritos</h2>
          ${favs.length ? `<div class="fav4 big">${favs.slice(0, 4).map((g) => poster(g)).join("")}</div>` : empty(m.id === S.me.id ? "Marque o coração na página de um jogo para ele aparecer aqui." : "Nenhum favorito ainda.")}
        </section>
        <section class="sec card">
          <h2 class="sec-title">Perfil de jogador</h2>
          ${catMeans.some(([, v]) => v != null) ? `<div class="cat-means">${catMeans.map(([l, v]) => `<div><span class="mid-num ${scoreClass(v)}">${fmt(v)}</span><span class="muted small">${l}</span></div>`).join("")}</div><p class="muted small">Média das notas que ${m.id === S.me.id ? "você dá" : "dá"} em cada categoria.</p>` : ""}
          ${genres.length ? `<span class="mini-label">Gêneros que mais joga</span><div class="mini-bars">${genres.map(([g, n]) => `<div class="mini-bar"><span>${esc(g)}</span><i style="width:${(n / maxG) * 100}%;background:${safeColor(m.color)}"></i><b>${n}</b></div>`).join("")}</div>` : empty("Ainda sem jogos marcados.")}
        </section>
      </div>

      <section class="sec">
        <h2 class="sec-title">Estante</h2>
        <div class="tabs">${SHELVES.map(([k, l]) => `<button class="tab ${shelfKey === k ? "on" : ""}" data-action="shelf" data-k="${k}">${l} <span class="muted">${k === "notas" ? rs.length : es.filter((e) => e.status === k).length}</span></button>`).join("")}</div>
        ${shelfList.length ? (shelfKey === "notas"
          ? `<ol class="rank big-rank">${shelfList.map((e, i) => { const g = gameById(e.game_id); return g ? `<li><span class="pos">${i + 1}</span>${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="grow glink">${esc(g.title)}</a><span class="hide-sm">${catChips(e)}</span>${score(+e.rating)}</li>` : ""; }).join("")}</ol>`
          : `<div class="poster-grid">${shelfList.map((e) => { const g = gameById(e.game_id); return g ? `<div class="grid-item">${poster(g)}<div class="gi-txt">${e.rating != null ? stars(e.rating, "sm") : `<span class="gi-title">${esc(g.title)}</span>`}${e.finished_on && shelfKey === "zerado" ? `<span class="muted small">${fmtDate(e.finished_on)}</span>` : ""}</div></div>` : ""; }).join("")}</div>`)
          : empty("Nada nesta estante.")}
      </section>

      ${steamLibrarySection(m)}

      <section class="sec">
        <h2 class="sec-title">Conquistas <span class="muted count">${ach.filter((a) => a.ok).length}/${ach.length}</span></h2>
        <div class="badges">${ach.map((a) => `<div class="badge ${a.ok ? "ok" : ""}" title="${esc(a.desc)}"><span class="b-ico">${a.icon}</span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>`).join("")}</div>
      </section>

      ${reviews.length ? `<section class="sec">
        <h2 class="sec-title">Reviews</h2>
        <div class="review-grid">${reviews.map(reviewCard).join("")}</div>
      </section>` : ""}
    </div>`;
}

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
  const input = document.getElementById("steam-profile");
  const profile = input.value.trim();
  if (!profile) { toast("Cole o link do seu perfil da Steam."); input.focus(); return; }
  btn.disabled = true; btn.textContent = "Importando…";
  try {
    const res = await store.steam("library", { profile });
    await store.saveLibrary(res.games);
    await store.updateMe({ steam_id: res.steamid });
    await refresh();
    toast(`${res.games.length} jogos importados da Steam${res.persona ? ` (${res.persona})` : ""}!`);
  } catch (e) {
    toast("Erro: " + e.message);
  }
  btn.disabled = false; btn.textContent = "Importar biblioteca";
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
  const key = ui.rankCat;
  const label = key === "rating" ? "Nota geral" : CATS.find(([k]) => k === key)[1];
  const group = S.games.map((g) => ({ g, v: catAvg(g.id, key), n: entriesOf(g.id).filter((e) => e[key] != null).length }))
    .filter((x) => x.v != null).sort((a, b) => b.v - a.v || b.n - a.n);
  return `<div class="page">
    <div class="page-head"><h1>Rankings</h1></div>
    <div class="tabs">${[["rating", "Nota geral"], ...CATS].map(([k, l]) => `<button class="tab ${key === k ? "on" : ""}" data-action="rank-cat" data-k="${k}">${l}</button>`).join("")}</div>

    <section class="sec">
      <h2 class="sec-title">Ranking do grupo · ${label}</h2>
      <p class="muted small">A nota de cada jogo é a média das notas de quem jogou.</p>
      ${group.length ? `<ol class="rank big-rank">${group.map(({ g, v }, i) => `<li>
        <span class="pos">${i + 1}</span>${poster(g, { cls: "sm" })}
        <div class="grow"><a href="#/jogo/${g.id}" class="glink"><b>${esc(g.title)}</b></a> <span class="muted small">${esc(year(g))}</span>
          <div class="who-scores">${entriesOf(g.id).filter((e) => e[key] != null).sort((a, b) => b[key] - a[key]).map((e) => `<span class="ws">${avatar(member(e.user_id), "sm")} ${fmt(+e[key])}</span>`).join("")}</div></div>
        <span class="big-score ${scoreClass(v)}">${fmt(v)}</span></li>`).join("")}</ol>` : empty("Ninguém deu nota nesta categoria ainda.")}
    </section>

    <section class="sec">
      <h2 class="sec-title">Ranking de cada um · ${label}</h2>
      <div class="rank-cols">${S.members.map((m) => {
        const list = entriesBy(m.id).filter((e) => e[key] != null && gameById(e.game_id)).sort((a, b) => b[key] - a[key]);
        return `<div class="rank-col" style="--c:${safeColor(m.color)}">
          <a href="#/membro/${m.id}" class="rc-head">${avatar(m)} <b>${esc(m.name)}</b> <span class="muted small">${list.length}</span></a>
          ${list.length ? `<ol class="rank">${list.slice(0, 10).map((e, i) => { const g = gameById(e.game_id); return `<li><span class="pos">${i + 1}</span>${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="grow glink">${esc(g.title)}</a>${score(+e[key])}</li>`; }).join("")}</ol>` : empty("Sem notas.")}
        </div>`;
      }).join("")}</div>
    </section>
  </div>`;
}

/* ================= listas ================= */
const LIST_TABS = [["quero", "Quero jogar"], ["comprar", "Quero comprar"], ["jogando", "Jogando agora"], ["zerado", "Zerados"]];
function viewBacklog() {
  const tab = ui.listTab;
  const items = S.games.map((g) => ({ g, es: entriesOf(g.id).filter((e) => e.status === tab) }))
    .filter((x) => x.es.length)
    .sort(tab === "zerado"
      ? (a, b) => String(b.es.map((e) => e.finished_on || e.updated_at).sort().at(-1)).localeCompare(String(a.es.map((e) => e.finished_on || e.updated_at).sort().at(-1)))
      : (a, b) => b.es.length - a.es.length || a.g.title.localeCompare(b.g.title));
  const hint = { quero: "Jogos que alguém quer jogar. Os mais desejados pelo grupo ficam no topo.", comprar: "A lista de desejos do grupo: jogos que alguém quer comprar.", jogando: "O que cada um está jogando agora.", zerado: "Os zerados mais recentes primeiro." }[tab];
  return `<div class="page">
    <div class="page-head"><h1>Listas</h1><a class="btn" href="#/sorteio">${icon("dice")} Sortear o que jogar</a></div>
    <div class="tabs">${LIST_TABS.map(([k, l]) => `<button class="tab ${tab === k ? "on" : ""}" data-action="list-tab" data-k="${k}">${l} <span class="muted">${S.games.filter((g) => entriesOf(g.id).some((e) => e.status === k)).length}</span></button>`).join("")}</div>
    <p class="muted">${hint}</p>
    ${items.length ? `<div class="backlog">${items.map(({ g, es }) => `<div class="bl-item">
      ${poster(g, { cls: "sm" })}
      <div class="grow"><a href="#/jogo/${g.id}" class="glink"><b>${esc(g.title)}</b></a><div class="muted small">${esc([year(g), g.genre].filter(Boolean).join(" · "))}</div>
        <div class="who-wants">${es.map((e) => `<span class="ws">${avatar(member(e.user_id), "sm")}${tab === "zerado" && e.finished_on ? ` <span class="muted small">${fmtDate(e.finished_on)}</span>` : ""}${e.rating != null && tab === "zerado" ? ` ${score(+e.rating)}` : ""}</span>`).join("")}</div></div>
      ${tab === "quero" || tab === "comprar" ? `<span class="want-count ${es.length === S.members.length ? "all" : ""}">${es.length === S.members.length ? "todos querem!" : `${es.length}/${S.members.length}`}</span>` : ""}
      ${(tab === "quero" || tab === "comprar") ? priceTag(steamId(g)) : ""}
      ${gameAvg(g.id) != null && tab !== "zerado" ? `<span class="muted small hide-sm">galera ${fmt(gameAvg(g.id))}</span>` : ""}
    </div>`).join("")}</div>` : empty("Nada nesta lista ainda.")}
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
function viewStats() {
  const per = S.members.map((m) => {
    const es = entriesBy(m.id);
    const rs = es.filter((e) => e.rating != null).map((e) => +e.rating);
    return { m, avg: avg(rs), hours: es.reduce((s, e) => s + (+e.hours || 0), 0) };
  });
  const pair = (a, b) => {
    const diffs = [];
    S.games.forEach((g) => {
      const ea = S.entries.find((e) => e.game_id === g.id && e.user_id === a.id && e.rating != null);
      const eb = S.entries.find((e) => e.game_id === g.id && e.user_id === b.id && e.rating != null);
      if (ea && eb) diffs.push(Math.abs(ea.rating - eb.rating));
    });
    return { d: avg(diffs), n: diffs.length };
  };
  const pairs = [];
  S.members.forEach((a, i) => S.members.slice(i + 1).forEach((b) => { const p = pair(a, b); if (p.n >= 2) pairs.push({ a, b, ...p }); }));
  pairs.sort((x, y) => x.d - y.d);
  const withAvg = per.filter((p) => p.avg != null);
  const generous = [...withAvg].sort((a, b) => b.avg - a.avg)[0];
  const strict = [...withAvg].sort((a, b) => a.avg - b.avg)[0];
  const grinder = [...per].sort((a, b) => b.hours - a.hours)[0];
  const genreTotals = {};
  S.games.forEach((g) => { const a = gameAvg(g.id); (g.genre || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((k) => { (genreTotals[k] ||= []); if (a != null) genreTotals[k].push(a); }); });
  const genreRank = Object.entries(genreTotals).filter(([, v]) => v.length).map(([k, v]) => [k, avg(v), v.length]).sort((a, b) => b[1] - a[1]);
  // galera x crítica
  const vsCritic = S.games.filter((g) => g.metacritic && gameAvg(g.id) != null).map((g) => ({ g, d: gameAvg(g.id) * 10 - g.metacritic })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5);

  const hl = (ic, label, m, sub) => `<div class="hl card"><span class="hl-ico">${ic}</span><div><div class="muted small">${label}</div><b>${avatar(m, "sm")} ${esc(m.name)}</b><div class="muted small">${sub}</div></div></div>`;
  return `<div class="page">
    <div class="page-head"><h1>Estatísticas</h1></div>
    <div class="highlights">
      ${generous ? hl("😇", "Mais bonzinho", generous.m, `média ${fmt(generous.avg)}`) : ""}
      ${strict ? hl("🧐", "Mais exigente", strict.m, `média ${fmt(strict.avg)}`) : ""}
      ${grinder && grinder.hours ? hl("⏳", "Mais viciado", grinder.m, `${Math.round(grinder.hours)} horas`) : ""}
      ${pairs.length ? `<div class="hl card"><span class="hl-ico">🤝</span><div><div class="muted small">Dupla em sintonia</div><b>${esc(pairs[0].a.name)} & ${esc(pairs[0].b.name)}</b><div class="muted small">diferença média ${fmt(pairs[0].d)}</div></div></div>` : ""}
      ${pairs.length > 1 ? `<div class="hl card"><span class="hl-ico">⚔️</span><div><div class="muted small">Nunca concordam</div><b>${esc(pairs.at(-1).a.name)} & ${esc(pairs.at(-1).b.name)}</b><div class="muted small">diferença média ${fmt(pairs.at(-1).d)}</div></div></div>` : ""}
    </div>

    <section class="sec card">
      <h2 class="sec-title">Quem discorda de quem</h2>
      <p class="muted small">Diferença média entre as notas nos jogos que os dois avaliaram. Quanto menor, mais parecido o gosto.</p>
      <div class="table-wrap"><table class="matrix">
        <tr><th></th>${S.members.map((m) => `<th>${avatar(m, "sm")}<br>${esc(m.name)}</th>`).join("")}</tr>
        ${S.members.map((a) => `<tr><th>${avatar(a, "sm")} ${esc(a.name)}</th>${S.members.map((b) => {
          if (a.id === b.id) return `<td class="self">—</td>`;
          const p = pair(a, b);
          if (!p.n) return `<td class="muted">·</td>`;
          const t = Math.min(p.d / 4, 1);
          return `<td style="background:hsl(${130 - t * 130} 65% 38% / .6)" title="${p.n} jogo(s) em comum">${fmt(p.d)}</td>`;
        }).join("")}</tr>`).join("")}
      </table></div>
    </section>

    <div class="cols even">
      <section class="sec card">
        <h2 class="sec-title">Gêneros favoritos do grupo</h2>
        ${genreRank.length ? `<div class="bars">${genreRank.slice(0, 10).map(([g, a, n]) => `<div class="bar-row"><span class="bar-name">${esc(g)}</span><div class="bar-track"><div class="bar-fill" style="width:${a * 10}%;--c:var(--green)"></div></div><span class="bar-val">${fmt(a)} <span class="muted small">(${n})</span></span></div>`).join("")}</div>` : empty("Dê notas para ver os gêneros favoritos.")}
      </section>
      <section class="sec card">
        <h2 class="sec-title">Galera × crítica</h2>
        ${vsCritic.length ? `<p class="muted small">Onde a nota do grupo (×10) mais se afasta do Metacritic.</p><div class="vs">${vsCritic.map(({ g, d }) => `<div class="vs-row">${poster(g, { cls: "xs" })}<a href="#/jogo/${g.id}" class="glink grow">${esc(g.title)}</a><span class="muted small">galera ${Math.round(gameAvg(g.id) * 10)} · crítica ${g.metacritic}</span><b class="${d > 0 ? "up" : "down"}">${d > 0 ? "+" : ""}${Math.round(d)}</b></div>`).join("")}</div>` : empty("Aparece quando houver jogos com nota da crítica e da galera.")}
      </section>
    </div>
  </div>`;
}

/* ================= perfil (editar) ================= */
function viewProfile() {
  const me = S.me;
  return `<div class="page">
    <div class="page-head"><h1>Editar perfil</h1></div>
    <section class="sec card narrow">
      <form data-form="profile" class="stack">
        <div class="profile-preview">${avatar(me, "xl")}</div>
        <label>Nome<input name="name" required maxlength="30" value="${esc(me.name)}"></label>
        <label>Bio <span class="muted small">(opcional)</span><textarea name="bio" rows="2" maxlength="300" placeholder="Ex.: Viciado em RPG, odeia jogo de terror.">${esc(me.bio || "")}</textarea></label>
        <label>Jogo do banner <span class="muted small">(a imagem do topo do seu perfil)</span>
          <select name="banner_game"><option value="">Automático (um dos seus favoritos)</option>${S.games.filter((g) => g.background_url).sort((a, b) => a.title.localeCompare(b.title, "pt-BR")).map((g) => `<option value="${g.id}" ${me.banner_game === g.id ? "selected" : ""}>${esc(g.title)}</option>`).join("")}</select></label>
        <fieldset><legend>Onde eu jogo</legend><div class="status-pick">${PLATFORM_OPTS.map((p) => `<label><input type="checkbox" name="platforms" value="${p}" ${(me.platforms || "").split(",").map((x) => x.trim()).includes(p) ? "checked" : ""}><span>${p}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Ícone</legend><div class="emoji-pick">${EMOJIS.map((e) => `<label><input type="radio" name="emoji" value="${e}" ${me.emoji === e ? "checked" : ""}><span>${e}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Cor</legend><div class="color-pick">${COLORS.map((c) => `<label><input type="radio" name="color" value="${c}" ${me.color === c ? "checked" : ""}><span style="background:${c}"></span></label>`).join("")}</div></fieldset>
        <button class="btn primary">Salvar perfil</button>
      </form>
      <hr>
      <div class="stack">
        <h2 class="sec-title">Steam</h2>
        ${store.mode === "supabase" ? `
        <p class="muted small">Importe seus jogos e horas jogadas. Seu perfil precisa estar com <b>Detalhes dos jogos: Público</b> (Steam → Perfil → Editar perfil → Configurações de privacidade).</p>
        <label>Link do seu perfil da Steam<input id="steam-profile" placeholder="https://steamcommunity.com/id/seu-nome" value="${me.steam_id ? `https://steamcommunity.com/profiles/${esc(me.steam_id)}` : ""}"></label>
        <div class="row"><button type="button" class="btn" data-action="import-steam">Importar biblioteca</button>${libOf(me.id).length ? `<span class="muted small">${libOf(me.id).length} jogos importados. Importe de novo para atualizar as horas.</span>` : ""}</div>` : `<p class="muted small">A Steam funciona só no site online.</p>`}
      </div>
      <hr>
      <button class="btn ghost" data-action="logout">${store.mode === "demo" ? "Trocar de pessoa" : "Sair"}</button>
    </section>
  </div>`;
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
    case "focus-search": { const i = document.getElementById("gsearch"); i.focus(); i.scrollIntoView({ block: "center" }); return; }
    case "add-rawg": return addFromRawg(+el.dataset.rawg, el);
    case "new-game-manual": closeSearch(); return openGameModal(null, el.dataset.title || "");
    case "edit-game": return openGameModal(gameById(id));
    case "close-modal": return closeModal();
    case "open-shot": return openShot(currentGameId(), +el.dataset.i);
    case "shot-step": { const lb = el.closest(".lightbox"); return openShot(lb.dataset.game, +lb.dataset.i + +el.dataset.d); }
    case "toggle-desc": ui.descOpen = !ui.descOpen; return render();
    case "shelf": ui.shelf = el.dataset.k; return render();
    case "rank-cat": ui.rankCat = el.dataset.k; return render();
    case "lib-all": ui.libAll = !ui.libAll; return render();
    case "import-steam": return importSteam(el);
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
      el.form.querySelectorAll("[data-range]").forEach((r) => { r.value = 0; r.dispatchEvent(new Event("input", { bubbles: true })); });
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
    no ? no.click() : closeModal();
  }
  const lb = $modal.querySelector(".lightbox");
  if (lb && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) openShot(lb.dataset.game, +lb.dataset.i + (ev.key === "ArrowRight" ? 1 : -1));
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "gsearch") return onSearchInput(t.value);
  if (t.dataset.input === "q") { ui.q = t.value; ui.focusSearch = true; render(); ui.focusSearch = false; }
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
  if (t.dataset.change) { ui[t.dataset.change] = t.value; render(); }
  if (t.dataset.drawPerson) {
    const set = new Set(ui.drawPeople ?? S.members.map((m) => m.id));
    t.checked ? set.add(t.dataset.drawPerson) : set.delete(t.dataset.drawPerson);
    ui.drawPeople = [...set]; ui.drawResult = null; render();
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
      return act(() => store.saveEntry(id, entry), "Avaliação salva");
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
      }), "Perfil salvo");
  }
});

boot();
