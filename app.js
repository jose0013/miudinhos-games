import { CONFIG } from "./config.js";
import { createStore } from "./store.js";

const STATUS = {
  jogando: { label: "Jogando", icon: "🎮" },
  zerado: { label: "Zerado", icon: "🏆" },
  largado: { label: "Larguei", icon: "💤" },
  quero: { label: "Quero jogar", icon: "⭐" },
};
const PLATFORMS = ["PC", "PlayStation 5", "PlayStation 4", "Xbox Series", "Nintendo Switch", "Switch", "Celular", "Retrô"];
const GENRES = ["Ação", "Aventura", "RPG", "Roguelike", "Metroidvania", "Plataforma", "Cooperativo", "Tiro", "Estratégia", "Simulação", "Sandbox", "Terror", "Corrida", "Esporte", "Luta", "Puzzle", "Party"];
const EMOJIS = ["🎮", "🐉", "🦊", "👾", "🍄", "🐸", "🤖", "🧙", "🐱", "🐼", "👻", "🔥", "⚡", "🌵", "🍕", "🦖"];
const COLORS = ["#8b5cf6", "#06b6d4", "#f43f5e", "#f59e0b", "#22c55e", "#ec4899", "#3b82f6", "#a3e635"];

let store;
let S = { me: null, members: [], games: [], entries: [], comments: [] };
const ui = { q: "", genre: "", sort: "media", mine: "", drawPeople: null, drawMode: "algum", drawResult: null };
const $app = document.getElementById("app");
const $modal = document.getElementById("modal");

/* ---------------- utilidades ---------------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => (n == null || isNaN(n) ? "–" : (Math.round(n * 10) / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#8b5cf6");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const member = (id) => S.members.find((m) => m.id === id) || { id, name: "Ex-membro", emoji: "👻", color: "#666666" };
const gameById = (id) => S.games.find((g) => g.id === id);
const entriesOf = (gid) => S.entries.filter((e) => e.game_id === gid);
const myEntry = (gid) => S.entries.find((e) => e.game_id === gid && e.user_id === S.me.id);
const rated = (gid) => entriesOf(gid).filter((e) => e.rating != null);
const gameAvg = (gid) => avg(rated(gid).map((e) => +e.rating));
const spread = (gid) => { const r = rated(gid).map((e) => +e.rating); return r.length > 1 ? Math.max(...r) - Math.min(...r) : 0; };
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : new Date(iso).toLocaleDateString("pt-BR");
};
const hue = (str) => { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (t) => t.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const ratingClass = (r) => (r == null ? "" : r >= 8.5 ? "top" : r >= 7 ? "good" : r >= 5 ? "mid" : "low");

function cover(g, cls = "cover") {
  const h = hue(g.title);
  const url = safeUrl(g.cover_url);
  return `<div class="${cls}" style="background:linear-gradient(135deg,hsl(${h} 70% 45%),hsl(${(h + 70) % 360} 65% 22%))">
    <span class="cover-initials">${esc(initials(g.title))}</span>
    ${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
  </div>`;
}
const avatar = (m, cls = "") => `<span class="avatar ${cls}" style="--c:${safeColor(m.color)}" title="${esc(m.name)}">${esc(m.emoji || "🎮")}</span>`;
const badge = (r, cls = "") => `<span class="score ${ratingClass(r)} ${cls}">${fmt(r)}</span>`;

function toast(msg) {
  document.querySelectorAll(".toast").forEach((x) => x.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

/* ---------------- inicialização ---------------- */
async function boot() {
  document.title = CONFIG.groupName;
  document.documentElement.style.setProperty("--accent", safeColor(CONFIG.accent));
  try {
    store = await createStore();
  } catch (e) {
    $app.innerHTML = `<div class="center-box"><h2>Não consegui conectar 😕</h2><p>${esc(e.message)}</p></div>`;
    return;
  }
  store.onAuthChange?.(() => start());
  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  window.addEventListener("focus", () => { if (S.me && store.mode === "supabase") refresh(); });
  start();
}

async function start() {
  const me = await store.currentUser().catch((e) => ({ error: e.message }));
  if (!me) return renderLogin();
  if (me.needsCode) return renderJoin(me.suggestedName);
  if (me.error) { $app.innerHTML = `<div class="center-box"><h2>Erro</h2><p>${esc(me.error)}</p></div>`; return; }
  S.me = me;
  await refresh();
}

async function refresh() {
  const data = await store.loadAll();
  S = { ...data, me: data.members.find((m) => m.id === S.me.id) || S.me };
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

/* ---------------- login ---------------- */
async function renderLogin() {
  const header = `<div class="logo big">🎮</div><h1>${esc(CONFIG.groupName)}</h1><p class="muted">${esc(CONFIG.tagline)}</p>`;
  if (store.mode === "demo") {
    const opts = await store.loginOptions();
    $app.innerHTML = `<div class="center-box login">${header}
      <div class="demo-note">Modo demonstração: os dados ficam salvos só neste navegador.</div>
      <h3>Quem é você?</h3>
      <div class="who">${opts.map((m) => `<button class="who-btn" data-action="login-as" data-id="${m.id}">${avatar(m, "lg")}<span>${esc(m.name)}</span></button>`).join("")}</div>
    </div>`;
  } else {
    $app.innerHTML = `<div class="center-box login">${header}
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
  $app.innerHTML = `<div class="center-box login"><div class="logo big">🔑</div>
    <h2>Bem-vindo ao ${esc(CONFIG.groupName)}!</h2>
    <p class="muted">Digite o código de convite que o grupo te mandou. É só desta vez.</p>
    <form data-form="join" class="stack">
      <label>Código de convite<input name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Como quer ser chamado?<input name="name" required maxlength="30" value="${esc(suggestedName || "")}"></label>
      <button class="btn primary">Entrar no grupo</button>
    </form>
    <button class="linklike muted small" data-action="logout">Usar outra conta</button></div>`;
  $app.querySelector("input[name=code]").focus();
}

/* ---------------- layout ---------------- */
const NAV = [
  ["", "Início", "🏠"],
  ["jogos", "Jogos", "🕹️"],
  ["backlog", "Backlog", "⭐"],
  ["sorteio", "Sorteio", "🎲"],
  ["stats", "Stats", "📊"],
];

function render() {
  if (!S.me) return;
  const [, view = "", id] = location.hash.slice(1).split("/");
  const views = { "": viewHome, jogos: viewGames, jogo: viewGame, backlog: viewBacklog, sorteio: viewDraw, stats: viewStats, perfil: viewProfile };
  const body = (views[view] || viewHome)(id);
  const active = view === "jogo" ? "jogos" : view;
  $app.innerHTML = `
    <header class="topbar">
      <a href="#/" class="brand"><span class="logo">🎮</span><span>${esc(CONFIG.groupName)}</span></a>
      <nav class="nav">${NAV.map(([h, l, i]) => `<a href="#/${h}" class="${active === h ? "active" : ""}"><span class="ni">${i}</span><span class="nl">${l}</span></a>`).join("")}</nav>
      <a href="#/perfil" class="me-link">${avatar(S.me)}<span class="nl">${esc(S.me.name)}</span></a>
    </header>
    ${store.mode === "demo" ? `<div class="demo-bar">Modo demonstração · dados salvos só neste navegador · <button class="linklike" data-action="reset-demo">restaurar exemplo</button></div>` : ""}
    <main class="page">${body}</main>`;
  if (view === "jogos") {
    const q = document.getElementById("q");
    if (q && ui.focusSearch) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }
}

/* ---------------- início ---------------- */
function viewHome() {
  const ranked = S.games.filter((g) => rated(g.id).length).sort((a, b) => gameAvg(b.id) - gameAvg(a.id)).slice(0, 5);
  const playing = S.entries.filter((e) => e.status === "jogando").sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const treta = S.games.filter((g) => rated(g.id).length > 1).sort((a, b) => spread(b.id) - spread(a.id))[0];

  const activity = [
    ...S.entries.map((e) => ({ t: e.updated_at, html: activityEntry(e) })),
    ...S.comments.map((c) => ({ t: c.created_at, html: `${avatar(member(c.user_id), "sm")} <b>${esc(member(c.user_id).name)}</b> comentou em ${gameLink(c.game_id)}: <span class="muted">“${esc(c.body.slice(0, 80))}”</span>` })),
    ...S.games.map((g) => ({ t: g.created_at, html: `${avatar(member(g.created_by), "sm")} <b>${esc(member(g.created_by).name)}</b> adicionou ${gameLink(g.id)}` })),
  ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 10);

  return `
    <section class="hero">
      <h1>${esc(CONFIG.groupName)}</h1>
      <p>${esc(CONFIG.tagline)}</p>
      <div class="hero-stats">
        <div><b>${S.games.length}</b><span>jogos</span></div>
        <div><b>${S.entries.filter((e) => e.rating != null).length}</b><span>notas</span></div>
        <div><b>${S.entries.filter((e) => e.status === "zerado").length}</b><span>zerados</span></div>
        <div><b>${Math.round(S.entries.reduce((s, e) => s + (+e.hours || 0), 0))}</b><span>horas</span></div>
      </div>
      <button class="btn primary" data-action="new-game">+ Adicionar jogo</button>
    </section>
    <div class="grid-2">
      <section class="card">
        <h2>🏆 Top do grupo</h2>
        ${ranked.length ? `<ol class="rank">${ranked.map((g, i) => `<li><span class="pos">${i + 1}</span>${cover(g, "thumb")}<a href="#/jogo/${g.id}" class="grow">${esc(g.title)}</a>${badge(gameAvg(g.id))}</li>`).join("")}</ol>` : empty("Ninguém deu nota ainda.")}
      </section>
      <section class="card">
        <h2>🎮 Jogando agora</h2>
        ${playing.length ? `<ul class="plain">${playing.slice(0, 6).map((e) => `<li>${avatar(member(e.user_id), "sm")} <b>${esc(member(e.user_id).name)}</b> está jogando ${gameLink(e.game_id)}</li>`).join("")}</ul>` : empty("Ninguém marcou que está jogando algo.")}
      </section>
      ${treta ? `<section class="card treta">
        <h2>🔥 Maior treta</h2>
        <p><a href="#/jogo/${treta.id}"><b>${esc(treta.title)}</b></a> divide o grupo: diferença de <b>${fmt(spread(treta.id))}</b> pontos.</p>
        ${compareBars(treta.id)}
      </section>` : ""}
      <section class="card">
        <h2>🕒 Atividade recente</h2>
        ${activity.length ? `<ul class="plain activity">${activity.map((a) => `<li><div>${a.html}</div><span class="muted small">${ago(a.t)}</span></li>`).join("")}</ul>` : empty("Nada por aqui ainda.")}
      </section>
    </div>`;
}

function activityEntry(e) {
  const m = member(e.user_id);
  let what;
  if (e.rating != null) what = `deu ${badge(+e.rating, "inline")} para`;
  else if (e.status) what = `marcou <b>${STATUS[e.status].label.toLowerCase()}</b> em`;
  else what = "comentou em";
  return `${avatar(m, "sm")} <b>${esc(m.name)}</b> ${what} ${gameLink(e.game_id)}`;
}
const gameLink = (gid) => { const g = gameById(gid); return g ? `<a href="#/jogo/${g.id}">${esc(g.title)}</a>` : "um jogo"; };
const empty = (msg) => `<p class="empty">${msg}</p>`;

/* ---------------- lista de jogos ---------------- */
function viewGames() {
  const q = ui.q.trim().toLowerCase();
  let list = S.games.filter((g) =>
    (!q || g.title.toLowerCase().includes(q) || (g.platform || "").toLowerCase().includes(q)) &&
    (!ui.genre || g.genre === ui.genre) &&
    (!ui.mine || (ui.mine === "sem" ? myEntry(g.id)?.rating == null : myEntry(g.id)?.status === ui.mine)));
  const sorters = {
    media: (a, b) => (gameAvg(b.id) ?? -1) - (gameAvg(a.id) ?? -1),
    recente: (a, b) => b.created_at.localeCompare(a.created_at),
    nome: (a, b) => a.title.localeCompare(b.title, "pt-BR"),
    treta: (a, b) => spread(b.id) - spread(a.id),
  };
  list.sort(sorters[ui.sort]);
  const genres = [...new Set(S.games.map((g) => g.genre).filter(Boolean))].sort();

  return `
    <div class="page-head"><h1>Jogos</h1><button class="btn primary" data-action="new-game">+ Adicionar jogo</button></div>
    <div class="filters">
      <input id="q" type="search" placeholder="Buscar jogo…" value="${esc(ui.q)}" data-input="q">
      <select data-change="genre"><option value="">Todos os gêneros</option>${genres.map((g) => `<option ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
      <select data-change="mine">
        <option value="">Qualquer status</option>
        ${Object.entries(STATUS).map(([k, s]) => `<option value="${k}" ${ui.mine === k ? "selected" : ""}>Eu: ${s.label}</option>`).join("")}
        <option value="sem" ${ui.mine === "sem" ? "selected" : ""}>Ainda não dei nota</option>
      </select>
      <select data-change="sort">
        ${[["media", "Maior média"], ["recente", "Mais recentes"], ["nome", "Nome"], ["treta", "Mais polêmicos"]].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>${l}</option>`).join("")}
      </select>
    </div>
    ${list.length ? `<div class="game-grid">${list.map(gameCard).join("")}</div>` : empty(S.games.length ? "Nenhum jogo encontrado com esses filtros." : "Nenhum jogo ainda. Adicione o primeiro!")}`;
}

function gameCard(g) {
  const es = entriesOf(g.id);
  const mine = myEntry(g.id);
  return `<a href="#/jogo/${g.id}" class="game-card">
    ${cover(g)}
    <div class="gc-body">
      <div class="gc-title"><span>${esc(g.title)}</span>${badge(gameAvg(g.id))}</div>
      <div class="muted small">${esc([g.platform, g.genre].filter(Boolean).join(" · ")) || "&nbsp;"}</div>
      <div class="gc-people">${S.members.map((m) => {
        const e = es.find((x) => x.user_id === m.id);
        if (!e) return "";
        return `<span class="chip" style="--c:${safeColor(m.color)}" title="${esc(m.name)}: ${e.rating != null ? fmt(+e.rating) : ""} ${e.status ? STATUS[e.status].label : ""}">${esc(m.emoji)} ${e.rating != null ? fmt(+e.rating) : e.status ? STATUS[e.status].icon : ""}</span>`;
      }).join("")}</div>
      ${mine?.status ? `<div class="gc-mine">${STATUS[mine.status].icon} ${STATUS[mine.status].label}</div>` : ""}
    </div>
  </a>`;
}

/* ---------------- página do jogo ---------------- */
function viewGame(id) {
  const g = gameById(id);
  if (!g) return `<div class="center-box"><h2>Jogo não encontrado</h2><a href="#/jogos" class="btn">Voltar</a></div>`;
  const mine = myEntry(g.id) || {};
  const a = gameAvg(g.id);
  const reviews = entriesOf(g.id).filter((e) => (e.review || "").trim()).sort((x, y) => y.updated_at.localeCompare(x.updated_at));
  const comments = S.comments.filter((c) => c.game_id === g.id).sort((x, y) => x.created_at.localeCompare(y.created_at));
  const r = mine.rating != null ? +mine.rating : 7;

  return `
    <a href="#/jogos" class="back">← Jogos</a>
    <section class="game-head">
      ${cover(g, "cover big")}
      <div class="gh-info">
        <h1>${esc(g.title)}</h1>
        <p class="muted">${esc([g.platform, g.genre].filter(Boolean).join(" · "))}</p>
        <p class="muted small">Adicionado por ${esc(member(g.created_by).name)} · ${ago(g.created_at)}</p>
        <div class="gh-score">
          <div>${badge(a, "xl")}<span class="muted small">média do grupo<br>${rated(g.id).length} nota(s)</span></div>
        </div>
        <div class="row">
          <button class="btn" data-action="edit-game" data-id="${g.id}">✏️ Editar</button>
          ${g.created_by === S.me.id ? `<button class="btn danger" data-action="delete-game" data-id="${g.id}">🗑️ Excluir</button>` : ""}
        </div>
      </div>
    </section>

    <div class="grid-2">
      <section class="card">
        <h2>Minha avaliação</h2>
        <form data-form="entry" data-id="${g.id}" class="stack">
          <div class="rating-row">
            <label class="check"><input type="checkbox" name="hasRating" ${mine.rating != null ? "checked" : ""} data-toggle-rating> Dar nota</label>
            <input type="range" name="rating" min="0" max="10" step="0.5" value="${r}" ${mine.rating == null ? "disabled" : ""} data-range>
            <output class="score ${mine.rating != null ? ratingClass(r) : ""}" data-out>${mine.rating != null ? fmt(r) : "–"}</output>
          </div>
          <div class="status-pick">
            ${Object.entries(STATUS).map(([k, s]) => `<label><input type="radio" name="status" value="${k}" ${mine.status === k ? "checked" : ""}><span>${s.icon} ${s.label}</span></label>`).join("")}
            <label><input type="radio" name="status" value="" ${!mine.status ? "checked" : ""}><span>Nenhum</span></label>
          </div>
          <label>Horas jogadas<input type="number" name="hours" min="0" step="0.5" value="${mine.hours ?? ""}" placeholder="opcional"></label>
          <label>Review<textarea name="review" rows="3" maxlength="2000" placeholder="O que você achou?">${esc(mine.review || "")}</textarea></label>
          <button class="btn primary">Salvar</button>
        </form>
      </section>

      <section class="card">
        <h2>Notas da galera</h2>
        ${compareBars(g.id)}
        ${spread(g.id) >= 3 ? `<p class="treta-note">🔥 Treta! As notas variam ${fmt(spread(g.id))} pontos.</p>` : ""}
        <div class="status-list">${S.members.map((m) => {
          const e = entriesOf(g.id).find((x) => x.user_id === m.id);
          return e?.status ? `<span class="chip" style="--c:${safeColor(m.color)}">${esc(m.emoji)} ${esc(m.name)}: ${STATUS[e.status].icon} ${STATUS[e.status].label}${e.hours ? ` · ${fmt(+e.hours)}h` : ""}</span>` : "";
        }).join("")}</div>
      </section>
    </div>

    <section class="card">
      <h2>Reviews</h2>
      ${reviews.length ? reviews.map((e) => `<div class="review">
        <div class="review-head">${avatar(member(e.user_id))}<b>${esc(member(e.user_id).name)}</b>${e.rating != null ? badge(+e.rating, "inline") : ""}<span class="muted small">${ago(e.updated_at)}</span></div>
        <p>${esc(e.review)}</p></div>`).join("") : empty("Ninguém escreveu review ainda.")}
    </section>

    <section class="card">
      <h2>Comentários</h2>
      ${comments.map((c) => `<div class="comment">${avatar(member(c.user_id), "sm")}<div class="grow"><b>${esc(member(c.user_id).name)}</b> <span class="muted small">${ago(c.created_at)}</span><p>${esc(c.body)}</p></div>
        ${c.user_id === S.me.id ? `<button class="icon-btn" title="Apagar" data-action="delete-comment" data-id="${c.id}">✕</button>` : ""}</div>`).join("") || empty("Sem comentários. Comece a conversa!")}
      <form data-form="comment" data-id="${g.id}" class="comment-form">
        <input name="body" maxlength="2000" required placeholder="Escreva um comentário…">
        <button class="btn primary">Enviar</button>
      </form>
    </section>`;
}

function compareBars(gid) {
  const es = entriesOf(gid);
  const rows = S.members.map((m) => ({ m, e: es.find((x) => x.user_id === m.id) }))
    .sort((a, b) => (b.e?.rating ?? -1) - (a.e?.rating ?? -1));
  const a = gameAvg(gid);
  return `<div class="bars">${rows.map(({ m, e }) => `
    <div class="bar-row">
      <span class="bar-name">${avatar(m, "sm")} ${esc(m.name)}</span>
      <div class="bar-track">${e?.rating != null ? `<div class="bar-fill" style="width:${(+e.rating / 10) * 100}%;--c:${safeColor(m.color)}"></div>` : ""}
        ${a != null ? `<div class="bar-avg" style="left:${a * 10}%" title="média"></div>` : ""}</div>
      <span class="bar-val">${e?.rating != null ? fmt(+e.rating) : `<span class="muted">${e?.status === "quero" ? "⭐" : "–"}</span>`}</span>
    </div>`).join("")}</div>`;
}

/* ---------------- backlog ---------------- */
function viewBacklog() {
  const items = S.games.map((g) => ({ g, who: entriesOf(g.id).filter((e) => e.status === "quero").map((e) => member(e.user_id)) }))
    .filter((x) => x.who.length)
    .sort((a, b) => b.who.length - a.who.length || a.g.title.localeCompare(b.g.title));
  const mine = items.filter((x) => x.who.some((m) => m.id === S.me.id));
  return `
    <div class="page-head"><h1>Backlog</h1><a class="btn" href="#/sorteio">🎲 Sortear um</a></div>
    <p class="muted">Jogos que alguém marcou como “Quero jogar”. Os mais queridos pelo grupo ficam no topo.</p>
    <section class="card">
      <h2>Lista do grupo</h2>
      ${items.length ? `<ul class="backlog">${items.map(({ g, who }) => `<li>
        ${cover(g, "thumb")}
        <div class="grow"><a href="#/jogo/${g.id}"><b>${esc(g.title)}</b></a><div class="muted small">${esc([g.platform, g.genre].filter(Boolean).join(" · "))}</div></div>
        <div class="who-wants">${who.map((m) => avatar(m, "sm")).join("")}</div>
        <span class="want-count ${who.length === S.members.length ? "all" : ""}">${who.length === S.members.length ? "todos querem!" : `${who.length}/${S.members.length}`}</span>
      </li>`).join("")}</ul>` : empty("Ninguém marcou “Quero jogar” em nenhum jogo ainda.")}
    </section>
    <section class="card"><h2>Minha lista</h2>
      ${mine.length ? `<div class="pill-list">${mine.map(({ g }) => `<a class="pill" href="#/jogo/${g.id}">${esc(g.title)}</a>`).join("")}</div>` : empty("Você não marcou nenhum jogo como “Quero jogar”.")}
    </section>`;
}

/* ---------------- sorteio ---------------- */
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
  return `
    <div class="page-head"><h1>🎲 O que vamos jogar hoje?</h1></div>
    <div class="grid-2">
      <section class="card">
        <h2>Quem vai jogar?</h2>
        <div class="who small-who">${S.members.map((m) => `<label class="who-toggle ${people.includes(m.id) ? "on" : ""}"><input type="checkbox" data-draw-person="${m.id}" ${people.includes(m.id) ? "checked" : ""}>${avatar(m)}<span>${esc(m.name)}</span></label>`).join("")}</div>
        <h2>Sortear entre…</h2>
        <div class="status-pick">
          ${[["algum", "O backlog de qualquer um deles"], ["todos", "Só o que todos querem"], ["jogando", "Backlog + o que estão jogando"], ["tudo", "Qualquer jogo da lista"]].map(([k, l]) => `<label><input type="radio" name="drawMode" value="${k}" ${ui.drawMode === k ? "checked" : ""} data-draw-mode><span>${l}</span></label>`).join("")}
        </div>
        <p class="muted small">${pool.length} jogo(s) na roleta: ${pool.map((g) => esc(g.title)).join(", ") || "nenhum"}</p>
        <button class="btn primary big-btn" data-action="draw" ${pool.length ? "" : "disabled"}>🎲 Sortear!</button>
      </section>
      <section class="card draw-result">
        <div id="roulette" class="roulette">${res ? `${cover(res, "cover big")}<h2>${esc(res.title)}</h2><a class="btn" href="#/jogo/${res.id}">Ver jogo</a>` : `<div class="roulette-idle">?</div><p class="muted">Aperte sortear</p>`}</div>
      </section>
    </div>`;
}

function spin() {
  const pool = drawPool();
  if (!pool.length) return;
  const box = document.getElementById("roulette");
  const final = pool[Math.floor(Math.random() * pool.length)];
  let i = 0, delay = 50;
  const tick = () => {
    const g = pool[i++ % pool.length];
    box.innerHTML = `<div class="roulette-spin">${esc(g.title)}</div>`;
    delay *= 1.12;
    if (delay < 420) setTimeout(tick, delay);
    else { ui.drawResult = final.id; render(); }
  };
  tick();
}

/* ---------------- estatísticas ---------------- */
function viewStats() {
  const per = S.members.map((m) => {
    const es = S.entries.filter((e) => e.user_id === m.id);
    const rs = es.filter((e) => e.rating != null).map((e) => +e.rating);
    const genreCount = {};
    es.filter((e) => e.status === "zerado" || e.status === "jogando" || (e.rating ?? 0) >= 7).forEach((e) => {
      const g = gameById(e.game_id)?.genre; if (g) genreCount[g] = (genreCount[g] || 0) + 1;
    });
    const fav = Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0];
    const best = es.filter((e) => e.rating != null).sort((a, b) => b.rating - a.rating)[0];
    return { m, n: rs.length, avg: avg(rs), zerados: es.filter((e) => e.status === "zerado").length, hours: es.reduce((s, e) => s + (+e.hours || 0), 0), fav, best };
  });

  // diferença média entre cada par de amigos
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
  S.games.forEach((g) => { if (g.genre) genreTotals[g.genre] = genreTotals[g.genre] || []; const a = gameAvg(g.id); if (g.genre && a != null) genreTotals[g.genre].push(a); });
  const genreRank = Object.entries(genreTotals).filter(([, v]) => v.length).map(([k, v]) => [k, avg(v), v.length]).sort((a, b) => b[1] - a[1]);

  return `
    <div class="page-head"><h1>📊 Estatísticas</h1></div>
    <div class="highlights">
      ${generous ? hl("😇", "Mais bonzinho", generous.m, `média ${fmt(generous.avg)}`) : ""}
      ${strict ? hl("🧐", "Mais exigente", strict.m, `média ${fmt(strict.avg)}`) : ""}
      ${grinder && grinder.hours ? hl("⏳", "Mais viciado", grinder.m, `${Math.round(grinder.hours)} horas`) : ""}
      ${pairs.length ? `<div class="hl card"><div class="hl-icon">🤝</div><div><div class="muted small">Dupla em sintonia</div><b>${esc(pairs[0].a.name)} & ${esc(pairs[0].b.name)}</b><div class="muted small">diferença média ${fmt(pairs[0].d)}</div></div></div>` : ""}
      ${pairs.length > 1 ? `<div class="hl card"><div class="hl-icon">⚔️</div><div><div class="muted small">Nunca concordam</div><b>${esc(pairs.at(-1).a.name)} & ${esc(pairs.at(-1).b.name)}</b><div class="muted small">diferença média ${fmt(pairs.at(-1).d)}</div></div></div>` : ""}
    </div>

    <section class="card">
      <h2>Cada um</h2>
      <div class="member-grid">${per.map((p) => `<div class="member-card" style="--c:${safeColor(p.m.color)}">
        <div class="mc-head">${avatar(p.m, "lg")}<b>${esc(p.m.name)}</b></div>
        <dl>
          <dt>Notas dadas</dt><dd>${p.n}</dd>
          <dt>Média das notas</dt><dd>${fmt(p.avg)}</dd>
          <dt>Zerados</dt><dd>${p.zerados}</dd>
          <dt>Horas</dt><dd>${Math.round(p.hours)}</dd>
          <dt>Gênero favorito</dt><dd>${esc(p.fav || "–")}</dd>
          <dt>Nota mais alta</dt><dd>${p.best ? `${esc(gameById(p.best.game_id)?.title)} (${fmt(+p.best.rating)})` : "–"}</dd>
        </dl></div>`).join("")}</div>
    </section>

    <section class="card">
      <h2>Quem discorda de quem</h2>
      <p class="muted small">Diferença média entre as notas, nos jogos que os dois avaliaram. Quanto menor, mais parecido o gosto.</p>
      <div class="table-wrap"><table class="matrix">
        <tr><th></th>${S.members.map((m) => `<th>${avatar(m, "sm")}<br>${esc(m.name)}</th>`).join("")}</tr>
        ${S.members.map((a) => `<tr><th>${avatar(a, "sm")} ${esc(a.name)}</th>${S.members.map((b) => {
          if (a.id === b.id) return `<td class="self">—</td>`;
          const p = pair(a, b);
          if (!p.n) return `<td class="muted">·</td>`;
          const t = Math.min(p.d / 4, 1);
          return `<td style="background:hsl(${120 - t * 120} 60% 35% / .55)" title="${p.n} jogo(s) em comum">${fmt(p.d)}</td>`;
        }).join("")}</tr>`).join("")}
      </table></div>
    </section>

    <section class="card">
      <h2>Gêneros do grupo</h2>
      ${genreRank.length ? `<div class="bars">${genreRank.map(([g, a, n]) => `<div class="bar-row"><span class="bar-name">${esc(g)}</span><div class="bar-track"><div class="bar-fill" style="width:${a * 10}%;--c:var(--accent)"></div></div><span class="bar-val">${fmt(a)} <span class="muted small">(${n})</span></span></div>`).join("")}</div>` : empty("Dê notas para ver os gêneros favoritos.")}
    </section>`;
}
const hl = (icon, label, m, sub) => `<div class="hl card"><div class="hl-icon">${icon}</div><div><div class="muted small">${label}</div><b>${avatar(m, "sm")} ${esc(m.name)}</b><div class="muted small">${sub}</div></div></div>`;

/* ---------------- perfil ---------------- */
function viewProfile() {
  const me = S.me;
  return `
    <div class="page-head"><h1>Meu perfil</h1></div>
    <section class="card narrow">
      <form data-form="profile" class="stack">
        <div class="profile-preview">${avatar(me, "xl")}</div>
        <label>Nome<input name="name" required maxlength="30" value="${esc(me.name)}"></label>
        <fieldset><legend>Ícone</legend><div class="emoji-pick">${EMOJIS.map((e) => `<label><input type="radio" name="emoji" value="${e}" ${me.emoji === e ? "checked" : ""}><span>${e}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Cor</legend><div class="color-pick">${COLORS.map((c) => `<label><input type="radio" name="color" value="${c}" ${me.color === c ? "checked" : ""}><span style="background:${c}"></span></label>`).join("")}</div></fieldset>
        <button class="btn primary">Salvar perfil</button>
      </form>
      <hr>
      <button class="btn" data-action="logout">${store.mode === "demo" ? "Trocar de pessoa" : "Sair"}</button>
    </section>`;
}

/* ---------------- modal de jogo ---------------- */
function openGameModal(g) {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal-box" role="dialog" aria-modal="true">
      <h2>${g ? "Editar jogo" : "Adicionar jogo"}</h2>
      <form data-form="game" ${g ? `data-id="${g.id}"` : ""} class="stack">
        <label>Nome do jogo<input name="title" required maxlength="100" value="${esc(g?.title || "")}" autofocus></label>
        <div class="row2">
          <label>Plataforma<input name="platform" list="dl-plat" maxlength="40" value="${esc(g?.platform || "")}"></label>
          <label>Gênero<input name="genre" list="dl-genre" maxlength="40" value="${esc(g?.genre || "")}"></label>
        </div>
        <label>Link da imagem da capa <span class="muted small">(opcional)</span><input name="cover_url" type="url" placeholder="https://…" value="${esc(g?.cover_url || "")}"></label>
        <datalist id="dl-plat">${PLATFORMS.map((p) => `<option value="${p}">`).join("")}</datalist>
        <datalist id="dl-genre">${GENRES.map((p) => `<option value="${p}">`).join("")}</datalist>
        <div class="row end"><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary">${g ? "Salvar" : "Adicionar"}</button></div>
      </form>
    </div>`;
  $modal.querySelector("input[name=title]").focus();
}
const closeModal = () => { $modal.innerHTML = ""; };

// Janela de confirmação do próprio site (no lugar do confirm() do navegador)
function ask(msg, okLabel = "Confirmar") {
  return new Promise((resolve) => {
    $modal.innerHTML = `<div class="modal-bg" data-ask="no"></div>
      <div class="modal-box small-box" role="alertdialog" aria-modal="true">
        <p>${esc(msg)}</p>
        <div class="row end"><button class="btn" data-ask="no">Cancelar</button><button class="btn danger-fill" data-ask="yes">${esc(okLabel)}</button></div>
      </div>`;
    $modal.querySelector("[data-ask=yes]").focus();
    $modal.onclick = (ev) => {
      const a = ev.target.closest("[data-ask]")?.dataset.ask;
      if (!a) return;
      $modal.onclick = null; closeModal(); resolve(a === "yes");
    };
  });
}

/* ---------------- eventos ---------------- */
document.addEventListener("click", async (ev) => {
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
    case "new-game": return openGameModal(null);
    case "edit-game": return openGameModal(gameById(id));
    case "close-modal": return closeModal();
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
  if (ev.key !== "Escape" || !$modal.innerHTML) return;
  const no = $modal.querySelector("[data-ask=no]");
  no ? no.click() : closeModal();
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.dataset.input === "q") { ui.q = t.value; ui.focusSearch = true; render(); ui.focusSearch = false; }
  if (t.matches("[data-range]")) {
    const out = t.form.querySelector("[data-out]");
    out.textContent = fmt(+t.value);
    out.className = "score " + ratingClass(+t.value);
  }
});

document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.change) { ui[t.dataset.change] = t.value; render(); }
  if (t.matches("[data-toggle-rating]")) {
    const range = t.form.querySelector("[data-range]");
    const out = t.form.querySelector("[data-out]");
    range.disabled = !t.checked;
    out.textContent = t.checked ? fmt(+range.value) : "–";
    out.className = "score " + (t.checked ? ratingClass(+range.value) : "");
  }
  if (t.dataset.drawPerson) {
    const set = new Set(ui.drawPeople ?? S.members.map((m) => m.id));
    t.checked ? set.add(t.dataset.drawPerson) : set.delete(t.dataset.drawPerson);
    ui.drawPeople = [...set]; ui.drawResult = null; render();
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
        f.innerHTML = `<p>📬 Pronto! Abra o link que enviamos para <b>${esc(d.email)}</b>.</p>`;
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
      const g = { title: d.title.trim(), platform: d.platform.trim(), genre: d.genre.trim(), cover_url: safeUrl(d.cover_url.trim()) };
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
      const entry = {
        rating: f.hasRating.checked ? +d.rating : null,
        status: d.status || null,
        hours: d.hours === "" ? null : Math.max(0, +d.hours),
        review: (d.review || "").trim(),
      };
      return act(() => store.saveEntry(id, entry), "Avaliação salva");
    }
    case "comment": {
      const body = d.body.trim();
      if (body) return act(() => store.addComment(id, body));
      return;
    }
    case "profile":
      return act(() => store.updateMe({ name: d.name.trim() || S.me.name, emoji: d.emoji || S.me.emoji, color: safeColor(d.color) }), "Perfil salvo");
  }
});

boot();
