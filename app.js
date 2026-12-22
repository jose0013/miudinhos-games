// Miudinhos Games — interface (versão 8, reescrita)
// Regras de dados:
//  • EU: tudo o que é seu (inclusive jogos e horas importados da Steam).
//  • GRUPO: só jogos AVALIADOS pelos membros (entradas com nota). Steam não avaliada não entra.
//  • AMIGOS: o perfil de cada um, com os dados dele.
import { CONFIG } from "./config.js?v=20261222zf";
import { createStore } from "./store.js?v=20261222zf";
import { hasRawg, searchGames, gameDetails } from "./rawg.js?v=20261222zf";
import { ICON, EMOJI } from "./icons.js?v=20261222zf";
import * as Taste from "./taste.js?v=20261222zf";

/* ============================ constantes ============================ */
const STATUS = {
  jogando: { label: "Jogando" },
  zerado: { label: "Zerado" },
  pausado: { label: "Pausado" },
  largado: { label: "Abandonado" },
  quero: { label: "Quero jogar" },
  comprar: { label: "Quero comprar" },
};
const LIB_STATUS = Object.keys(STATUS);
const PLAYED = ["jogando", "zerado", "pausado", "largado"]; // só jogos que você jogou podem ser avaliados
const WISH = ["quero", "comprar"]; // lista de desejos: não é avaliação
const CATS = [["rating_story", "História", "História"], ["rating_gameplay", "Diversão", "Diversão"], ["rating_graphics", "Beleza visual", "Visual"], ["rating_immersion", "Imersão", "Imersão"], ["rating_content", "Conteúdo", "Conteúdo"], ["rating_experience", "Experiência", "Experiência"]];
const PLATFORM_OPTS = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "Celular"];
const EMOJIS = ["🎮", "🐉", "🦊", "👾", "🍄", "🐸", "🤖", "🧙", "🐱", "🐼", "👻", "🔥", "⚡", "🌵", "🍕", "🦖", "🐙", "🦄", "💀", "🥷"];
const COLORS = ["#a78bfa", "#40bcf4", "#ff8000", "#f43f5e", "#22c55e", "#facc15", "#ec4899", "#22d3ee"];
const CHART = ["#a78bfa", "#22d3ee", "#3b82f6", "#f59e0b", "#14b8a6", "#ec4899", "#84cc16", "#f43f5e"];
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const REACTIONS = ["🔥", "❤️", "👍", "😮", "😂"];
const icon = (n, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
// os dados guardam emojis (conquistas, coroas, metas); na tela eles viram ícones desenhados
const em = (e, cls = "") => { const n = EMOJI[String(e || "").replace(/\uFE0F/g, "")]; return n ? icon(n, cls) : esc(e); };

/* ============================ estado ============================ */
let store;
let S = { me: null, members: [], games: [], entries: [], comments: [], steam_library: [], entry_comments: [], entry_reactions: [], lists: [], list_items: [], steam_achievements: [], events: [], goals: [], goal_members: [] };
const ui = {
  listQ: "",
  actMetric: "avaliados", achAll: false, tipsAll: false,
  rankYear: "", myRankYear: "", statsYear: "", chTab: "conquistas", chWho: "",
  q: "", genre: "", platform: "", sort: "nota", libLimit: 48, feedTab: "", feedLimit: 20, openThreads: new Set(), reactPick: null,
  rankTab: "jogos", rankCat: "", rankGenre: "", rankLimit: 50, profTab: "geral", gameTab: "geral", listTab: "desejados",
  year: String(new Date().getFullYear() - (new Date().getMonth() ? 0 : 1)), range: "12", cmpA: null, cmpB: null, addAs: "", draft: null, descOpen: false, libAll: false, buyF: "", buySort: "recente", buyMax: 0, wishMax: 30,
  drawPeople: null, coop: false, drawMode: "", drawOut: new Set(), drawWon: null, drawIdle: null, spinning: false, drawMute: (() => { try { return !!localStorage.getItem("miudinhos-roleta-mudo"); } catch { return false; } })(),
};
const $top = document.getElementById("top");
const $main = document.getElementById("main");
const $modal = document.getElementById("modal");

/* ============================ utilidades ============================ */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => (n == null || isNaN(n) ? "–" : (Math.round(n * 10) / 10).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const fmtInt = (n) => (n == null ? "–" : String(Math.round(+n * 10) / 10).replace(".", ","));
const fmtH = (h) => `${Math.round(h || 0).toLocaleString("pt-BR")} h`;
// horas de um jogo: 40 h, 3,5 h, 533 h
const hrs = (h) => (+h >= 10 ? fmtH(+h) : `${fmtInt(h)} h`);
const fmtDate = (d) => (d ? new Date(String(d).slice(0, 10) + "T12:00").toLocaleDateString("pt-BR") : "");
const todayISO = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const safeColor = (c) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : "#a78bfa");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const safeImg = (u) => (/^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=]+$/i.test(u || "") ? u : safeUrl(u));
const bgVar = (u, prop = "--bg") => { const v = /^data:image\//.test(u || "") ? safeImg(u) : safeUrl(u) && encodeURI(safeUrl(u)); return v ? `${prop}:url(&quot;${esc(v)}&quot;)` : ""; };
const hue = (str) => { let h = 0; for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (t) => String(t).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const byDate = (k) => (a, b) => String(b[k] || "").localeCompare(String(a[k] || ""));
const year = (g) => (g?.released ? String(g.released).slice(0, 4) : "");
const genresOf = (g) => (g?.genre || "").split(",").map((x) => x.trim()).filter(Boolean);
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (!iso || isNaN(s)) return "";
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ontem" : d < 30 ? `há ${d} dias` : new Date(iso).toLocaleDateString("pt-BR");
};
const QUAL = (v) => (!v ? "Sem nota" : v >= 10 ? "Obra-prima" : v >= 9 ? "Incrível" : v >= 8 ? "Muito bom" : v >= 7 ? "Bom" : v >= 5 ? "Mediano" : v >= 3 ? "Fraco" : "Ruim");
const scoreClass = (r) => (r == null ? "" : r >= 8.5 ? "q-top" : r >= 7 ? "q-good" : r >= 5 ? "q-mid" : "q-low");

/* ---------- dados básicos ---------- */
// índice por chave, refeito sozinho quando a lista muda
const IX = {};
function ix(name, list, key) {
  let c = IX[name];
  if (!c || c.list !== list || c.n !== list.length) {
    const map = new Map();
    for (const x of list) { const k = key(x), l = map.get(k); l ? l.push(x) : map.set(k, [x]); }
    c = IX[name] = { list, n: list.length, map };
  }
  return c.map;
}
const NONE = [];
const byGame = (gid) => ix("eg", S.entries, (e) => e.game_id).get(gid) || NONE;
const byUser = (uid) => ix("eu", S.entries, (e) => e.user_id).get(uid) || NONE;
const member = (id) => S.members.find((m) => m.id === id) || { id, name: "Ex-membro", emoji: "👻", color: "#666666" };
const gameById = (id) => ix("g", S.games, (g) => g.id).get(id)?.[0];
const entriesOf = (gid) => byGame(gid).slice();
const entriesBy = (uid) => byUser(uid).slice();
const myEntry = (gid) => byGame(gid).find((e) => e.user_id === S.me.id);
const steamId = (g) => g?.steam_appid || +(String(g?.cover_url || "").match(/\/apps\/(\d+)\//)?.[1] || 0) || null;
const steamImg = (appid, kind = "library_600x900") => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/${kind}.jpg`;
const libOf = (uid) => (ix("lu", S.steam_library, (l) => l.user_id).get(uid) || NONE).slice();
const libGame = (uid, appid) => (appid ? ix("lg", S.steam_library, (l) => `${l.user_id}|${l.appid}`).get(`${uid}|${appid}`)?.[0] : null);
const steamGame = (appid) => ix("sg", S.games, steamId).get(appid)?.[0];
// o que cada um está jogando: ao vivo na Steam, marcado no site e as últimas 2 semanas da Steam
let social = {}, socialOff = false;
function nowList(uid) {
  const out = [], seen = new Set(), sc = social[uid] || {};
  const add = (x) => { const k = x.g?.id || "a" + x.appid; if (seen.has(k)) return; seen.add(k); out.push(x); };
  if (sc.ingame?.appid) { const g = steamGame(sc.ingame.appid); add({ g, appid: sc.ingame.appid, name: g?.title || sc.ingame.name, live: true, sub: "jogando agora na Steam" }); }
  entriesBy(uid).filter((e) => e.status === "jogando").sort(byDate("updated_at")).forEach((e) => { const g = gameById(e.game_id); if (g) add({ g, appid: steamId(g), name: g.title, sub: e.hours ? `${hrs(e.hours)}` : "começou " + ago(e.updated_at), t: e.updated_at }); });
  (sc.recent || []).filter((r) => r.two_weeks > 0).forEach((r) => { const g = steamGame(r.appid); add({ g, appid: r.appid, name: g?.title || r.name, sub: `${fmtH(r.two_weeks / 60)} nas últimas 2 semanas`, steam: true }); });
  return out;
}
const nowCover = (x, cls = "c-xs") => cover(x.g || { title: x.name, cover_url: steamImg(x.appid) }, cls, { link: false });
async function loadSocial() {
  if (socialOff || store.mode !== "supabase") return;
  const ms = S.members.filter((m) => /^\d{17}$/.test(m.steam_id || ""));
  if (!ms.length) return;
  try {
    const res = await store.steam("social", { steamids: ms.map((m) => m.steam_id) });
    const next = {}; ms.forEach((m) => { if (res.players?.[m.steam_id]) next[m.id] = res.players[m.steam_id]; });
    const changed = JSON.stringify(next) !== JSON.stringify(social); social = next;
    if (changed) { updateShell(); if (!userBusy()) render(); }
  } catch (e) { if (/desconhecida/i.test(e.message)) socialOff = true; console.warn("Steam ao vivo:", e.message); }
}
// platinas e conquistas da Steam
const isPlat = (e) => !!e?.platinum;
const achOf = (uid, appid) => (appid ? ix("ac", S.steam_achievements, (a) => `${a.user_id}|${a.appid}`).get(`${uid}|${appid}`)?.[0] : null);
const achPct = (a) => (a && a.total ? a.unlocked / a.total : 0);
const DIFF = ["", "Muito fácil", "Fácil", "Média", "Difícil", "Muito difícil"];
const isPlayed = (e) => e.rating != null || +e.hours > 0 || ["jogando", "zerado", "pausado", "largado"].includes(e.status);

/* ---------- GRUPO: só jogos avaliados ---------- */
const isRated = (e) => e.rating != null;
// filtro por pessoa nas telas do grupo ("" = grupo todo)
const groupWho = () => ui.whoActive || "";
// ano de um jogo para os rankings: quando zerou; sem essa data, quando deu a nota
const zDate = (e) => String(e.finished_on || e.updated_at || "").slice(0, 10);
const entryYear = (e) => String(e.finished_on || e.updated_at || "").slice(0, 4);
const yearOk = (e) => !ui.yearActive || entryYear(e) === ui.yearActive;
const whoOk = (e) => (!groupWho() || e.user_id === groupWho()) && yearOk(e);
const rankYears = (es) => [...new Set(es.filter(isRated).map(entryYear).filter(Boolean))].sort().reverse();
const yearPick = (key, years) => `<select class="sel-sm" data-change="${key}" aria-label="Período"><option value="">Todos os tempos</option>${years.map((y) => `<option ${ui[key] === y ? "selected" : ""}>${y}</option>`).join("")}</select>`;
const ratedEntries = () => S.entries.filter((e) => isRated(e) && whoOk(e));
const ratedOf = (gid) => entriesOf(gid).filter((e) => isRated(e) && whoOk(e));
const ratedBy = (uid) => entriesBy(uid).filter(isRated);
const groupGames = () => S.games.filter((g) => ratedOf(g.id).length);
const gameAvg = (gid) => avg(ratedOf(gid).map((e) => +e.rating));
const spread = (gid) => { const r = ratedOf(gid).map((e) => +e.rating); return r.length > 1 ? Math.max(...r) - Math.min(...r) : 0; };
// nota do ranking: quem do grupo ainda não avaliou o jogo conta como nota 5 (mediano),
// assim uma nota sozinha não passa na frente de um jogo que vários avaliaram bem.
const RANK_PRIOR = 5;
function weighted(vals) {
  if (!vals.length) return null;
  if (groupWho()) return avg(vals);
  const N = Math.max(S.members.length, vals.length);
  return (sum(vals) + RANK_PRIOR * (N - vals.length)) / N;
}
// a nota que aparece é sempre a média de verdade; rankScore só decide a posição
const shownAvg = (gid, key = "rating") => avg(ratedOf(gid).filter((e) => e[key] != null).map((e) => +e[key]));
const rankScore = (gid, key = "rating") => weighted(ratedOf(gid).filter((e) => e[key] != null).map((e) => +e[key]));

/* ---------- contas genéricas sobre um conjunto de entradas ---------- */
function genreCount(entries) {
  const c = {};
  entries.forEach((e) => genresOf(gameById(e.game_id)).forEach((g) => { c[g] = (c[g] || 0) + 1; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function genreHours(entries) {
  const c = {};
  entries.filter((e) => +e.hours > 0).forEach((e) => { const g = genresOf(gameById(e.game_id))[0]; if (g) c[g] = (c[g] || 0) + +e.hours; });
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
// horas de uma pessoa (individual): as do site + as da Steam que não estão no site
function memberHours(uid) {
  const es = entriesBy(uid);
  const covered = new Set(es.filter((e) => +e.hours).map((e) => steamId(gameById(e.game_id))).filter(Boolean));
  return sum(es.map((e) => +e.hours || 0)) + sum(libOf(uid).filter((l) => !covered.has(l.appid)).map((l) => l.playtime / 60));
}
function affinity(a, b) {
  const diffs = [];
  byUser(a).forEach((ea) => {
    const eb = isRated(ea) && gameById(ea.game_id) && byGame(ea.game_id).find((e) => e.user_id === b && isRated(e));
    if (eb) diffs.push(Math.abs(ea.rating - eb.rating));
  });
  return diffs.length ? { pct: Math.max(0, Math.round(100 - avg(diffs) * 10)), n: diffs.length, d: avg(diffs) } : null;
}
const inYear = (d, y) => String(d || "").startsWith(y);
const yearsWithData = () => {
  const ys = new Set([String(new Date().getFullYear()), ui.year]);
  S.entries.forEach((e) => { [e.finished_on, e.updated_at].forEach((d) => d && ys.add(String(d).slice(0, 4))); });
  return [...ys].sort().reverse();
};

/* ============================ componentes ============================ */
// marca: um M maciço, com o nome ao lado
const MARK = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 27V5h7l6 8.6L22 5h7v22h-6.6V15.2L16 24.2l-6.4-9V27z"/></svg>`;
const brandName = () => { const [a, ...b] = CONFIG.groupName.split(" "); return `<span class="brand-t"><b>${esc(a)}</b>${b.length ? ` <i>${esc(b.join(" "))}</i>` : ""}</span>`; };
// o cabeçalho de todas as páginas: a área, o título e uma arte de um jogo de vocês
const AREA = { eu: ["Eu", "user"], grupo: ["Grupo", "users"], amigos: ["Amigos", "smile"] };
// o banner de cada página é um jogo com a ver com ela, e diz por quê. Recebe opções em ordem: [motivo, jogos ou avaliações]
function heroOf(...opts) {
  for (const [why, list] of opts) { const g = list.map((x) => x && (x.game_id ? gameById(x.game_id) : x)).find((x) => x && (heroArt(x) || artUrl(x))); if (g) return { g, why }; }
  return null;
}
const platsOf = (es) => es.filter(isPlat).sort((a, b) => String(b.platinum_on || b.updated_at).localeCompare(String(a.platinum_on || a.updated_at)));
const lastZerado = (es) => es.filter((e) => e.status === "zerado").sort((a, b) => zDate(b).localeCompare(zDate(a)));
const mostPlayed = (es) => { const h = {}; es.forEach((e) => { h[e.game_id] = (h[e.game_id] || 0) + (+e.hours || 0); }); return Object.keys(h).filter((id) => h[id]).sort((a, b) => h[b] - h[a]).map(gameById); };
const byRank = (key = "rating") => groupGames().filter((g) => ratedOf(g.id).some((e) => e[key] != null)).sort((a, b) => rankScore(b.id, key) - rankScore(a.id, key) || ratedOf(b.id).length - ratedOf(a.id).length);
function pageHead(area, title, sub = "", actions = "", { art, hero, kicker } = {}) {
  const [name, ic] = AREA[area] || [], h = area && !art ? hero || heroOf([area === "grupo" ? "Nº 1 do grupo" : "", area === "grupo" ? byRank() : []]) : null, bg = art || (h ? heroArt(h.g) || artUrl(h.g) : area ? memberBanner(S.me) : "");
  return `<header class="phead ${area ? "" : "plain"}" ${area ? `style="${bgVar(bg)}"` : ""}><div class="phead-in">${h ? `<a class="phead-by" href="#/jogo/${h.g.id}"><small>${h.why}</small><b>${esc(h.g.title)}</b></a>` : ""}<div class="phead-t">${name ? `<span class="kicker">${icon(ic)}${kicker || name}</span>` : ""}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${actions ? `<div class="phead-a">${actions}</div>` : ""}</div></header>`;
}
// as abas de todas as páginas: [{ l: nome, ic: ícone, n: contador, on, href ou at: atributos }]
const tabBar = (items) => `<nav class="tabs">${items.map(({ l, ic, n, on, href, at = "" }) => `<${href != null ? `a href="${href}"` : "button"} class="tab ${on ? "on" : ""}" ${at} ${on ? `aria-current="page"` : ""}>${icon(ic)}<span>${l}</span>${n != null && n !== "" ? `<span class="tab-n">${n}</span>` : ""}</${href != null ? "a" : "button"}>`).join("")}</nav>`;
function card(title, body, { ico, link, linkText = "Ver tudo", cls = "", extra = "" } = {}) {
  return `<section class="card ${cls}">${title ? `<header class="card-h"><h2>${ico ? icon(ico) : ""}${title}</h2>${extra}${link ? `<a href="${link}" class="card-link">${linkText} ${icon("chev")}</a>` : ""}</header>` : ""}<div class="card-b">${body}</div></section>`;
}
const tiles = (items) => `<div class="tiles">${items.map(([ic, v, l, cls = ""]) => `<div class="tile ${cls}">${icon(ic)}<b>${v}</b><span>${l}</span></div>`).join("")}</div>`;
const empty = (text, cta = "") => `<div class="empty">${icon("pad")}<span>${text}</span>${cta ? `<div class="empty-a">${cta}</div>` : ""}</div>`;
const avatar = (m, size = "sm", dot = false) => `<span class="av av-${size}" style="--c:${safeColor(m.color)}" title="${esc(m.name)}">${safeImg(m.avatar_url) ? `<img src="${esc(safeImg(m.avatar_url))}" alt="">` : `<i>${esc(m.emoji || "🎮")}</i>`}${dot && isOnline(m.id) ? `<em class="on"></em>` : ""}</span>`;
const memberLink = (m) => `<a href="#/membro/${m.id}" class="mlink">${esc(m.name)}</a>`;
const score = (r, cls = "") => `<span class="score ${scoreClass(r)} ${cls}">${fmt(r)}</span>`;
const pill = (st) => (st && STATUS[st] ? `<span class="pill st-${st}">${STATUS[st].label}</span>` : "");
const catChips = (e) => CATS.filter(([k]) => e[k] != null).map(([k, l, sh]) => `<span class="cat" title="${l}">${sh} <b>${fmtInt(e[k])}</b></span>`).join("");

// capa SEMPRE vertical: Steam 600×900 quando houver; senão a arte recortada; senão iniciais
function coverSrc(g) {
  const sid = steamId(g);
  return safeUrl(g?.cover_url) || (sid ? steamImg(sid) : "") || safeUrl(g?.background_url);
}
function cover(g, cls = "", { link = true, inner = "" } = {}) {
  const src = coverSrc(g), fb = safeUrl(g?.background_url);
  const img = src ? `<img src="${esc(src)}" alt="" loading="lazy" ${fb && fb !== src ? `data-fb="${esc(fb)}"` : ""} onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.removeAttribute('data-fb')}else this.remove()">` : "";
  const body = `<span class="cv-fb" style="--h:${hue(g?.title || "")}"><b>${esc(initials(g?.title || "?"))}</b><small>${esc(g?.title || "")}</small></span>${img}${inner}`;
  return link && g?.id ? `<a href="#/jogo/${g.id}" class="cv ${cls}" title="${esc(g.title)}">${body}</a>` : `<span class="cv ${cls}">${body}</span>`;
}
// cartão de capa para grades (capa + nome + uma linha de informação)
function coverCard(g, { status, value, sub, n, plat } = {}) {
  const inner = `${plat ? `<span class="cv-plat" title="Platinado">${em("🏆")}</span>` : ""}${value != null ? `<span class="cv-score">★ ${fmt(value)}</span>` : ""}`;
  return `<article class="ccard">${cover(g, "", { inner })}<a href="#/jogo/${g.id}" class="cc-t">${esc(g.title)}</a><span class="cc-s">${status && STATUS[status] ? `<i class="dot st-${status}"></i>${STATUS[status].label}${sub ? " · " : ""}` : ""}${sub ?? (status ? "" : esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · ")))}</span></article>`;
}
const artUrl = (g) => safeUrl(g?.background_url) || (steamId(g) ? steamImg(steamId(g), "library_hero") : "");

/* ---------- cor da página: a arte do jogo ou a cor da pessoa ---------- */
// deixa qualquer cor legível no fundo escuro (mesma matiz, claridade fixa)

/* ---------- gráficos ---------- */
function donut(rows, by = "jogos") {
  if (!rows.length) return empty("Sem dados ainda.");
  const total = sum(rows.map(([, n]) => n)), top = rows.slice(0, 5), rest = total - sum(top.map(([, n]) => n));
  const parts = [...top.map(([g, n], i) => [g, n, CHART[i]]), ...(rest > 0.01 * total ? [["Outros", rest, "#3b3550"]] : [])];
  let acc = 0;
  const stops = parts.map(([, n, c]) => { const a = acc; acc += (n / total) * 100; return `${c} ${a}% ${acc}%`; }).join(",");
  return `<div class="donut"><div class="dn-ring" style="background:conic-gradient(${stops})" title="Porcentagem ${by === "horas" ? "das horas jogadas" : "dos jogos"}"><i></i></div>
    <ul>${parts.map(([g, n, c]) => `<li><i style="background:${c}"></i><span>${esc(g)}</span><b>${Math.round((n / total) * 100)}%</b></li>`).join("")}</ul></div>`;
}
function hbars(rows, { fmtV = (v) => v, max } = {}) {
  if (!rows.length) return empty("Sem dados ainda.");
  const mx = max ?? Math.max(...rows.map((r) => r.v), 1);
  return `<div class="hbars">${rows.map((r) => `<div class="hb">${r.lead || ""}<span class="hb-l">${r.label}</span><span class="hb-t"><i style="width:${Math.max(2, (r.v / mx) * 100)}%;${r.c ? `background:${r.c}` : ""}"></i></span><b>${fmtV(r.v)}</b></div>`).join("")}</div>`;
}
function lineChart(vals, labels, { suffix = "", wide = false, emptyMsg = "Sem atividade nesse período." } = {}) {
  wide = wide && innerWidth > 720;
  if (!vals.some(Boolean)) return empty(emptyMsg);
  const W = wide ? 900 : 380, H = wide ? 210 : 190, PL = 26, PR = 10, PT = 26, PB = 24, n = vals.length, max = Math.max(...vals, 1);
  const x = (i) => PL + (n === 1 ? 0 : (i * (W - PL - PR)) / (n - 1)), y = (v) => H - PB - (v / max) * (H - PT - PB);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const d = pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
  const step = n > 12 ? 3 : 1, peak = vals.indexOf(max);
  return `<svg class="line" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Gráfico por mês">
    <defs><linearGradient id="lgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa" stop-opacity=".45"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs>
    ${[0, 0.5, 1].map((f) => `<line x1="${PL}" x2="${W - PR}" y1="${y(f * max)}" y2="${y(f * max)}" class="lg"/><text x="${PL - 8}" y="${y(f * max) + 4}" text-anchor="end" class="lt">${Math.round(f * max)}</text>`).join("")}
    <path d="${d}L${pts[n - 1][0]},${H - PB}L${pts[0][0]},${H - PB}Z" fill="url(#lgf)"/>
    <path d="${d}" class="lp"/>
    ${pts.map(([a, b], i) => `<circle cx="${a}" cy="${b}" r="${i === peak ? 5 : 3.5}" class="lc"><title>${labels[i]}: ${vals[i]}${suffix}</title></circle>${i % step === 0 || i === n - 1 ? `<text x="${a}" y="${H - 8}" text-anchor="middle" class="lt">${labels[i]}</text>` : ""}`).join("")}
    <g transform="translate(${Math.min(Math.max(pts[peak][0], PL + 30), W - 34)},${pts[peak][1] - 16})"><rect x="-28" y="-16" width="56" height="22" rx="6" class="ltip"/><text y="0" text-anchor="middle" class="ltt">${vals[peak]}${suffix}</text></g>
  </svg>`;
}
// últimos N meses (ou um ano) contando entradas
function monthsBack(n) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });
}
const monthLabel = (k, long) => MONTHS[+k.slice(5, 7) - 1] + (long ? `/${k.slice(2, 4)}` : "");
// o que o gráfico de atividade conta em cada mês
const ACT_METRICS = [["avaliados", "Jogos avaliados"], ["zerados", "Jogos zerados"], ["comecados", "Jogos começados"], ["platinas", "Platinas"]];
function activitySeries(entries, months, metric = ui.actMetric) {
  const k = (d) => String(d || "").slice(0, 7);
  const when = { avaliados: (e) => isRated(e) && e.updated_at, zerados: (e) => e.status === "zerado" && e.finished_on, comecados: (e) => e.started_on, platinas: (e) => isPlat(e) && e.platinum_on }[metric] || ((e) => isRated(e) && e.updated_at);
  return months.map((m) => entries.filter((e) => k(when(e)) === m).length);
}
const actSelect = () => `<select class="sel-sm" data-change="actMetric" aria-label="O que o gráfico mostra">${ACT_METRICS.map(([k, l]) => `<option value="${k}" ${ui.actMetric === k ? "selected" : ""}>${l}</option>`).join("")}</select>`;
const actChart = (entries, n = 12, wide = false) => { const months = monthsBack(n); return lineChart(activitySeries(entries, months), months.map((m) => monthLabel(m, n > 12)), { wide: wide && window.innerWidth > 720, emptyMsg: `Nenhum registro de “${(ACT_METRICS.find(([k]) => k === ui.actMetric) || ACT_METRICS[0])[1].toLowerCase()}” nesse período.` }); };
// onde a pessoa (ou o grupo) jogou
function platformBars(es) {
  const c = {}; es.filter((e) => e.platform).forEach((e) => { c[e.platform] = (c[e.platform] || 0) + 1; });
  const rows = Object.entries(c).sort((a, b) => b[1] - a[1]);
  return rows.length ? hbars(rows.map(([k, v], i) => ({ label: esc(k), v, c: CHART[i % CHART.length] }))) : empty("Ainda sem plataforma nas avaliações. Escolha \"Onde jogou\" ao avaliar.");
}
// perfil de notas: nota geral, barra por critério e quantas notas de cada valor
function ratingProfile(rs) {
  if (!rs.length) return empty("Avalie jogos para ver.");
  const g = avg(rs.map((e) => +e.rating));
  const cm = CATS.map(([k, l]) => [l, avg(rs.filter((e) => e[k] != null).map((e) => +e[k]))]);
  return `<div class="rprof"><div class="rp-left">
      <div class="rp-geral"><b class="${scoreClass(g)}">${fmt(g)}</b><span>Nota geral<small>média de ${rs.length} ${rs.length === 1 ? "avaliação" : "avaliações"}</small></span></div>
      <div class="rp-cats">${cm.map(([l, v]) => `<div class="rp-c"><span>${l}</span><i><em class="${scoreClass(v)}" style="width:${(v || 0) * 10}%"></em></i><b class="${scoreClass(v)}">${fmt(v)}</b></div>`).join("")}</div>
    </div><div class="rp-hist">${distBars(rs)}</div></div>`;
}
// quantas notas de cada valor (1 a 10), em colunas
function distBars(rs) {
  const by = Array.from({ length: 10 }, (_, i) => rs.filter((e) => Math.min(10, Math.max(1, Math.round(+e.rating))) === i + 1).length);
  const max = Math.max(...by, 1);
  return `<div class="dist"><span class="label">Quantas notas de cada valor</span><div class="mbars sm">${by.map((v, i) => `<div class="mb" title="Nota ${i + 1}: ${v}"><span>${v || ""}</span><i style="height:${(v / max) * 100}%"></i><small>${i + 1}</small></div>`).join("")}</div></div>`;
}
function monthBars(entries, y) {
  const done = entries.filter((e) => e.status === "zerado" && inYear(zDate(e), y));
  if (!done.length) return empty(`Nenhum jogo zerado com data em ${y}.`);
  const by = MONTHS.map((_, i) => done.filter((e) => +zDate(e).slice(5, 7) === i + 1).length);
  const max = Math.max(...by, 1);
  return `<div class="mbars">${by.map((v, i) => `<div class="mb" title="${MONTHS[i]}: ${v}"><span>${v || ""}</span><i style="height:${(v / max) * 100}%"></i><small>${MONTHS[i]}</small></div>`).join("")}</div>`;
}
function ring(pct, big, small) {
  return `<div class="ring" style="--p:${Math.min(100, Math.max(0, pct))}"><div><b>${big}</b><span>${small}</span></div></div>`;
}

/* ---------- avisos ---------- */
function toast(msg) {
  document.querySelectorAll(".toast").forEach((x) => x.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2800);
}

const isOnline = () => false; // sem indicador de online: não dá para saber de verdade se a pessoa está no site

/* ---------- preços da Steam (em lote, depois de desenhar) ---------- */
const priceCache = {}, pricePending = new Set();
let priceBusy = false;
function priceTag(appid) {
  if (!appid || store?.mode !== "supabase") return "";
  const c = priceCache[appid];
  if (!c || Date.now() - c.t > 30 * 60e3) { pricePending.add(appid); return c?.p ? priceHtml(c.p) : ""; }
  return priceHtml(c.p);
}
function priceHtml(p) {
  if (!p || p.none || p.err) return "";
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: p.currency || "BRL" });
  return p.discount > 0 ? `<span class="price sale"><i>-${p.discount}%</i><s>${brl(p.initial)}</s><b>${esc(p.text || brl(p.final))}</b></span>` : `<span class="price"><b>${esc(p.text || brl(p.final))}</b></span>`;
}
async function loadPendingPrices() {
  if (priceBusy || !pricePending.size) return;
  const ids = [...pricePending]; pricePending.clear(); priceBusy = true;
  try { const prices = {}; for (let i = 0; i < ids.length; i += 120) Object.assign(prices, (await store.steam("prices", { appids: ids.slice(i, i + 120) })).prices); ids.forEach((id) => { priceCache[id] = { t: Date.now(), p: prices?.[id] || { none: true } }; }); }
  catch { ids.forEach((id) => { priceCache[id] = { t: Date.now(), p: { err: true } }; }); }
  priceBusy = false; render(); updateBell();
}

/* ---------- conquistas (individuais) ---------- */
/* ============================ CONQUISTAS, TÍTULOS E NÍVEL ============================ */
const RARITY = { comum: ["Comum", 10], rara: ["Rara", 25], epica: ["Épica", 50], lendaria: ["Lendária", 100] };
const dOf = (e) => e.finished_on || e.updated_at;
const nthDate = (arr, n, key) => { const d = arr.map(key).filter(Boolean).map(String).sort(); return d.length >= n ? d[n - 1] : null; };
const cnt = (arr, n, key = dOf) => ({ cur: arr.length, target: n, ok: arr.length >= n, date: arr.length >= n ? nthDate(arr, n, key) : null });
function ctxOf(uid) {
  const es = entriesBy(uid), rs = es.filter(isRated);
  return {
    uid, es, rs, zer: es.filter((e) => e.status === "zerado"), plats: trophiesOf(uid).map((t) => ({ platinum_on: t.on || null, platinum_difficulty: t.d, pct: t.pct, tier: t.tier })), reviews: rs.filter((e) => (e.review || "").trim()),
    comments: [...S.comments, ...S.entry_comments].filter((c) => c.user_id === uid), hours: memberHours(uid),
    genres: new Set(rs.flatMap((e) => genresOf(gameById(e.game_id)))), wish: es.filter((e) => WISH.includes(e.status)),
    listed: S.list_items.filter((i) => i.added_by === uid), aband: es.filter((e) => e.status === "largado"),
  };
}
const othersRated = (e, uid) => byGame(e.game_id).filter((o) => o.user_id !== uid && isRated(o));
const relY = (e) => +year(gameById(e.game_id)) || 0;
// [id, ícone, nome, como ganhar, raridade, secreta, cálculo]
const ACH = [
  ["primeira-nota", "⭐", "Primeiros passos", "Dê a sua primeira nota.", "comum", 0, (c) => cnt(c.rs, 1)],
  ["primeira-review", "✍️", "Pena afiada", "Escreva a sua primeira review.", "comum", 0, (c) => cnt(c.reviews, 1)],
  ["primeiro-zerado", "🏁", "Missão cumprida", "Zere o seu primeiro jogo.", "comum", 0, (c) => cnt(c.zer, 1)],
  ["colecionador", "📚", "Colecionador", "Tenha 25 jogos na biblioteca.", "comum", 0, (c) => cnt(c.es.filter((e) => !WISH.includes(e.status)), 25, (e) => e.updated_at)],
  ["desejos", "🛒", "Desejo de consumo", "Coloque 5 jogos na lista de desejos.", "comum", 0, (c) => cnt(c.wish, 5, (e) => e.updated_at)],
  ["papo", "💬", "Papo de grupo", "Faça 5 comentários.", "comum", 0, (c) => cnt(c.comments, 5, (x) => x.created_at)],
  ["zerador", "🏁", "Zerador", "Zere 10 jogos.", "rara", 0, (c) => cnt(c.zer, 10)],
  ["critico", "🖋️", "Crítico de carteirinha", "Escreva 10 reviews.", "rara", 0, (c) => cnt(c.reviews, 10)],
  ["avaliador", "📝", "Avaliador serial", "Avalie 30 jogos.", "rara", 0, (c) => cnt(c.rs, 30)],
  ["maratonista", "⏳", "Maratonista", "Jogue 300 horas.", "rara", 0, (c) => ({ cur: Math.round(c.hours), target: 300, ok: c.hours >= 300 })],
  ["explorador", "🧭", "Explorador", "Avalie jogos de 8 gêneros diferentes.", "epica", 0, (c) => ({ cur: c.genres.size, target: 8, ok: c.genres.size >= 8 })],
  ["mes-insano", "🔥", "Mês insano", "Zere 4 jogos no mesmo mês.", "rara", 0, (c) => { const by = {}; c.zer.forEach((e) => (by[zDate(e).slice(0, 7)] ||= []).push(String(e.finished_on))); const b = Object.values(by).sort((x, y) => y.length - x.length)[0] || []; return { cur: b.length, target: 4, ok: b.length >= 4, date: b.length >= 4 ? b.sort()[3] : null }; }],
  ["retro", "🕹️", "Retrô", "Avalie um jogo lançado antes de 2000.", "rara", 0, (c) => cnt(c.rs.filter((e) => relY(e) && relY(e) < 2000), 1)],
  ["day-one", "📅", "Day one", "Avalie um jogo no mesmo ano em que ele foi lançado.", "rara", 0, (c) => cnt(c.rs.filter((e) => relY(e) && String(relY(e)) === entryYear(e)), 1)],
  ["primeira-platina", "🏆", "Primeira platina", "Platine um jogo.", "rara", 0, (c) => cnt(c.plats, 1, (e) => e.platinum_on)],
  ["curador", "🗂️", "Curador", "Coloque 5 jogos em listas.", "rara", 0, (c) => cnt(c.listed, 5, (x) => x.created_at)],
  ["lenda-zerados", "👑", "Lenda dos Zerados", "Zere 30 jogos.", "epica", 0, (c) => cnt(c.zer, 30)],
  ["platinador", "💎", "Caçador de Platinas", "Platine 5 jogos.", "epica", 0, (c) => cnt(c.plats, 5, (e) => e.platinum_on)],
  ["dobradinha", "🔥", "Dobradinha", "Platine 2 jogos no mesmo mês.", "rara", 0, (c) => { const by = {}; c.plats.forEach((e) => e.platinum_on && (by[e.platinum_on.slice(0, 7)] ||= []).push(e.platinum_on)); const b = Object.values(by).sort((x, y) => y.length - x.length)[0] || []; return { cur: b.length, target: 2, ok: b.length >= 2, date: b.length >= 2 ? b.slice().sort()[1] : null }; }],
  ["um-por-cento", "🌟", "Um por cento", "Platine um jogo que no máximo 1% dos jogadores completou.", "epica", 0, (c) => cnt(c.plats.filter((e) => e.pct != null && e.pct <= 1), 1, (e) => e.platinum_on)],
  ["colecionador-platinas", "🏅", "Estante cheia", "Platine 15 jogos.", "epica", 0, (c) => cnt(c.plats, 15, (e) => e.platinum_on)],
  ["lenda-platinas", "🏆", "Lenda viva", "Platine 40 jogos.", "lendaria", 0, (c) => cnt(c.plats, 40, (e) => e.platinum_on)],
  ["masoquista", "💀", "Masoquista", "Platine um jogo de dificuldade 5/5.", "epica", 0, (c) => cnt(c.plats.filter((e) => +e.platinum_difficulty === 5), 1, (e) => e.platinum_on)],
  ["mil-horas", "⌛", "Sem vida social", "Jogue 1.000 horas.", "epica", 0, (c) => ({ cur: Math.round(c.hours), target: 1000, ok: c.hours >= 1000 })],
  ["perfeccionista", "💯", "Perfeccionista", "Dê 10 em todos os critérios de um jogo.", "epica", 0, (c) => cnt(c.rs.filter((e) => CATS.every(([k]) => +e[k] === 10)), 1)],
  ["sintonia", "🤝", "Em sintonia", "Dê exatamente a mesma nota que um amigo em 5 jogos.", "epica", 0, (c) => cnt(c.rs.filter((e) => othersRated(e, c.uid).some((o) => +o.rating === +e.rating)), 5)],
  ["constancia", "📆", "Constância", "Zere jogos em 6 meses diferentes do mesmo ano.", "epica", 0, (c) => { const by = {}; c.zer.forEach((e) => (by[zDate(e).slice(0, 4)] ||= new Set()).add(zDate(e).slice(5, 7))); const b = Math.max(0, ...Object.values(by).map((x) => x.size)); return { cur: b, target: 6, ok: b >= 6 }; }],
  ["enciclopedia", "📖", "Enciclopédia", "Avalie 100 jogos.", "lendaria", 0, (c) => cnt(c.rs, 100)],
  ["opiniao", "🔥", "Opinião própria", "Dê uma nota 4 pontos longe da média do grupo.", "rara", 1, (c) => cnt(c.rs.filter((e) => { const o = othersRated(e, c.uid); return o.length >= 2 && Math.abs(+e.rating - avg(o.map((x) => +x.rating))) >= 4; }), 1)],
  ["desapego", "🗑️", "Desapego", "Abandone 5 jogos.", "rara", 1, (c) => cnt(c.aband, 5, (e) => e.updated_at)],
  ["sem-piedade", "🥶", "Sem piedade", "Dê nota 3 ou menos a um jogo.", "rara", 1, (c) => cnt(c.rs.filter((e) => +e.rating <= 3), 1)],
];
const RAR_ORDER = ["comum", "rara", "epica", "lendaria"];
let achCache = { S: null, m: new Map() };
function achOfM(uid) {
  if (achCache.S !== S) achCache = { S, m: new Map() };
  if (!achCache.m.has(uid)) { const c = ctxOf(uid); achCache.m.set(uid, ACH.map(([id, icon, name, desc, rarity, secret, f]) => ({ id, icon, name, desc, rarity, secret: !!secret, ...f(c) }))); }
  return achCache.m.get(uid);
}
// quantos % do grupo têm a conquista
const achShare = (id) => { const n = S.members.filter((m) => achOfM(m.id).find((a) => a.id === id)?.ok).length; return { n, pct: S.members.length ? Math.round((n / S.members.length) * 100) : 0 }; };

/* ---------- nível ---------- */
function xpOf(uid) {
  const c = ctxOf(uid), a = achOfM(uid).filter((x) => x.ok);
  return 10 * c.rs.length + 15 * c.reviews.length + 20 * c.zer.length + sum(c.plats.map((t) => TIER[t.tier][2])) + sum(a.map((x) => RARITY[x.rarity][1]));
}
function levelOf(uid) {
  const xp = xpOf(uid); let L = 1; while (50 * L * (L + 1) <= xp) L++;
  const base = 50 * (L - 1) * L, next = 50 * L * (L + 1);
  return { L, xp, cur: xp - base, need: next - base, pct: ((xp - base) / (next - base)) * 100 };
}
const levelBadge = (uid, big = false) => { const l = levelOf(uid); return `<span class="lvl ${big ? "big" : ""}" title="Nível ${l.L} · ${l.xp} XP">${big ? "Nível " : "Nv "}${l.L}</span>`; };

/* ---------- títulos ---------- */
const CROWN_INFO = {
  Completista: "quem tem mais jogos zerados (e avaliados) no grupo",
  Maratonista: "quem tem mais horas em jogos avaliados no grupo",
  "Crítico exigente": "quem dá a menor nota média no grupo (com 2 ou mais avaliações)",
  "Coração mole": "quem dá a maior nota média no grupo (com 2 ou mais avaliações)",
  Escritor: "quem escreveu mais reviews no grupo",
  "Lenda das Platinas": "quem tem mais pontos de platina no grupo (as raras valem mais)",
};
function titlesOf(uid) {
  const crowns = specialWinners().filter((w) => w.m.id === uid).map((w) => ({ id: "crown:" + w.title, label: w.title, icon: w.icon, crown: true, desc: `Coroa do grupo: ${CROWN_INFO[w.title] || ""}. Agora: ${w.desc}. Some se alguém passar você.` }));
  const earned = achOfM(uid).filter((a) => a.ok && (a.rarity === "epica" || a.rarity === "lendaria")).map((a) => ({ id: "ach:" + a.id, label: a.name, icon: a.icon, rarity: a.rarity, desc: `Título da conquista ${RARITY[a.rarity][0].toLowerCase()} “${a.name}”: ${a.desc}` }));
  return [...crowns, ...earned];
}
// o que aparece embaixo do nome: o título em destaque e até 3 tags (escolhidos, ou as coroas atuais)
function shownTitles(m) {
  const all = titlesOf(m.id), by = Object.fromEntries(all.map((t) => [t.id, t]));
  const featured = by[m.featured_title] || null;
  const chosen = (Array.isArray(m.title_tags) ? m.title_tags : []).map((id) => by[id]).filter((t) => t && t !== featured);
  const tags = chosen.length ? chosen.slice(0, 3) : all.filter((t) => t.crown && t !== featured).slice(0, 3);
  return { featured, tags, all };
}
const titleTag = (t) => `<a href="#/desafios" data-action="ch-tab" data-k="titulos" class="tag ${t.crown ? "crown" : "earned r-" + t.rarity}" data-tip="${esc(t.desc)}">${em(t.crown ? "👑" : t.icon)} ${esc(t.label)}</a>`;

/* ---------- acontecimentos no feed (conquista, coroa, meta) ---------- */
let evBusy = false;
async function syncEvents() {
  if (evBusy || !S.me || !S.hasEvents) return;
  evBusy = true;
  try {
    const me = S.me.id, mine = S.events.filter((e) => e.user_id === me), has = (k, key) => mine.some((e) => e.kind === k && e.key === key);
    const first = !mine.some((e) => e.kind === "achievement"), rows = [];
    achOfM(me).filter((a) => a.ok && !has("achievement", a.id)).forEach((a) => rows.push({ kind: "achievement", key: a.id, data: { name: a.name, icon: a.icon, rarity: a.rarity, backfill: first } }));
    specialWinners().filter((w) => w.m.id === me).forEach((w) => {
      const last = S.events.filter((e) => e.kind === "crown" && e.data?.title === w.title).sort(byDate("created_at"))[0];
      if (!last) rows.push({ kind: "crown", key: `${w.title}:${Date.now()}`, data: { title: w.title, icon: w.icon, backfill: true } });
      else if (last.user_id !== me) rows.push({ kind: "crown", key: `${w.title}:${Date.now()}`, data: { title: w.title, icon: w.icon, from: last.user_id } });
    });
    (S.goals || []).filter((g) => (g.scope === "grupo" ? isIn(g) : g.created_by === me) && goalProgress(g).done && !S.events.some((e) => e.kind === "goal" && e.key === g.id)).forEach((g) => rows.push({ kind: "goal", key: g.id, data: { title: g.title, scope: g.scope, backfill: first } }));
    if (rows.length) { await store.addEvents(rows); await refresh(); store.ping?.(); }
  } catch (e) { console.warn("Eventos:", e.message); }
  evBusy = false;
}
const eventItems = () => (S.events || []).filter((e) => e.kind !== "bingo" && e.kind !== "monthly" && !e.data?.backfill && whoOk(e)).map((e) => ({ t: e.created_at, ev: e }));
function eventInfo(ev) {
  const m = member(ev.user_id), d = ev.data || {}, rar = Object.hasOwn(RARITY, d.rarity) ? d.rarity : ""; // vem do banco: só aceita raridade conhecida
  let txt = "", icon0 = d.icon || "🏅", sub = "";
  if (ev.kind === "achievement") { const a = ACH.find((x) => x[0] === ev.key); txt = `desbloqueou a conquista <b>${esc(d.name || a?.[2] || "")}</b>`; sub = `${rar ? `<span class="rar r-${rar}">${RARITY[rar][0]}</span>` : ""} ${esc(a?.[3] || "")}`; }
  else if (ev.kind === "crown") { txt = `tomou a coroa de <b>${esc(d.title)}</b>${d.from ? ` de ${esc(member(d.from).name)}` : ""}`; sub = esc(CROWN_INFO[d.title] ? `Coroa de ${CROWN_INFO[d.title]}.` : ""); icon0 = "👑"; }
  else if (ev.kind === "goal") { txt = d.scope === "grupo" ? `comemorou: o grupo cumpriu a meta <b>${esc(d.title)}</b>` : `cumpriu a meta <b>${esc(d.title)}</b>`; icon0 = "🎯"; }
  return { m, txt, sub, ico: `<span class="ev-ico ${rar ? "r-" + rar : ev.kind === "crown" ? "r-lendaria" : ""}">${em(icon0)}</span>` };
}
function eventPost(ev) {
  const { m, txt, sub, ico } = eventInfo(ev);
  return `<article class="post mini ev"><header class="post-h">${ico}<p>${memberLink(m)} ${txt}<small>${ago(ev.created_at)}</small>${sub ? `<span class="ev-sub">${sub}</span>` : ""}</p>${avatar(m, "sm")}</header></article>`;
}

/* ---------- telas: conquistas e desafios ---------- */
function achCard(a, own = true) {
  const sh = achShare(a.id), locked = !a.ok, hidden = a.secret && locked && !sh.n;
  return `<div class="ach r-${a.rarity} ${locked ? "locked" : "ok"}">
    <span class="ach-i">${em(hidden ? "❔" : a.icon)}</span>
    <div class="ach-b"><div class="ach-h"><b>${hidden ? "Conquista secreta" : esc(a.name)}</b><span class="rar r-${a.rarity}">${RARITY[a.rarity][0]}</span></div>
      <small>${hidden ? "Continue jogando para descobrir." : esc(a.desc)}</small>
      ${a.ok ? `<small class="ach-d">${own ? "Desbloqueada" : "Tem"}${a.date ? ` em ${fmtDate(a.date)}` : ""}</small>` : hidden ? "" : a.target > 1 ? `<span class="ach-p"><span class="meter sm"><i style="width:${Math.min(100, (a.cur / a.target) * 100)}%"></i></span><small>${Math.min(a.cur, a.target)}/${a.target}</small></span>` : `<small class="muted">Bloqueada</small>`}
      <small class="ach-s">${sh.n ? `${sh.pct}% do grupo tem` : "Ninguém do grupo tem ainda"}</small></div></div>`;
}
function achBoard(uid) {
  const list = achOfM(uid), got = list.filter((a) => a.ok).length, lv = levelOf(uid);
  return `<div class="ach-top"><div class="ach-sum"><b>${got}<small>/${list.length}</small></b><span>conquistas desbloqueadas</span></div>
    <div class="lvl-box">${levelBadge(uid, true)}<div><span class="meter"><i style="width:${lv.pct}%"></i></span><small>${lv.cur} / ${lv.need} XP para o nível ${lv.L + 1}</small></div></div></div>
    ${RAR_ORDER.map((r) => { const l = list.filter((a) => a.rarity === r); return l.length ? `<section class="ach-sec"><h3><span class="rar r-${r}">${RARITY[r][0]}</span><small>${l.filter((a) => a.ok).length}/${l.length} · ${RARITY[r][1]} XP cada</small></h3><div class="ach-grid2">${l.sort((x, y) => y.ok - x.ok).map((a) => achCard(a, uid === S.me.id)).join("")}</div></section>` : ""; }).join("")}`;
}
const personPick = (key) => `<div class="chips">${S.members.map((m) => `<button class="chip ${(ui[key] || S.me.id) === m.id ? "on" : ""}" data-action="pick" data-k="${key}" data-id="${m.id}" title="${esc(m.name)}" aria-label="${esc(m.name)}">${avatar(m, "xs")}<span class="w-n">${esc(m.id === S.me.id ? "Eu" : m.name)}</span></button>`).join("")}</div>`;
const CH_TABS = [["conquistas", "medal", "Conquistas"], ["titulos", "crown", "Títulos e coroas"]];
function viewChallenges() {
  const tab = CH_TABS.some(([k]) => k === ui.chTab) ? ui.chTab : "conquistas";
  const who = S.members.find((m) => m.id === ui.chWho) || S.me;
  let body = "";
  if (tab === "conquistas") {
    body = `<div class="dbar"><div class="whof"><span class="label">Ver dados de</span>${personPick("chWho")}</div></div>${achBoard(who.id)}`;
  } else if (tab === "titulos") {
    const sw = specialWinners();
    body = `${card("Coroas do grupo", `<p class="muted small">Cada coroa fica com quem lidera a categoria agora, usando só jogos avaliados. Se alguém passar, a coroa muda de dono e aparece no feed.</p><div class="crowns2">${Object.keys(CROWN_INFO).map((t) => { const w = sw.find((x) => x.title === t); return `<div class="crown-v"><div class="cv-top"><span class="crown-i">${em(w?.icon || "👑")}</span><div><b>${t}</b><small>${CROWN_INFO[t][0].toUpperCase() + CROWN_INFO[t].slice(1)}.</small></div></div>${w ? `<a href="#/membro/${w.m.id}" class="cv-own">${avatar(w.m, "sm")}<span><small>Com a coroa</small><b>${esc(w.m.name)}</b></span><em>${w.desc}</em></a>` : `<div class="cv-own none">Ninguém ainda: a coroa está livre</div>`}</div>`; }).join("")}</div>`, { ico: "trophy", cls: "gold-card" })}
      ${card("Títulos conquistáveis", `<p class="muted small">Toda conquista Épica ou Lendária dá um título permanente. Escolha em <a href="#/perfil" class="linkbtn">Editar perfil</a> qual aparece em destaque embaixo do seu nome.</p><div class="crowns2">${ACH.filter((a) => a[4] === "epica" || a[4] === "lendaria").map(([id, ic, name, desc, r]) => { const hs = S.members.filter((m) => achOfM(m.id).find((a) => a.id === id)?.ok); return `<div class="crown-v"><div class="cv-top"><span class="crown-i r-${r}">${em(ic)}</span><div><b>${esc(name)}</b><small>${esc(desc)}</small></div><span class="rar r-${r}">${RARITY[r][0]}</span></div><div class="cv-own ${hs.length ? "" : "none"}">${hs.length ? `<span class="av-row">${hs.map((m) => avatar(m, "xs")).join("")}</span><em>${hs.map((m) => esc(m.name)).join(", ")}</em>` : "Ninguém conquistou ainda"}</div></div>`; }).join("")}</div>`, { ico: "star" })}`;
  }
  return `${pageHead("grupo", "Conquistas", "Conquistas de cada um, títulos e as coroas do grupo.", "", { hero: tab === "conquistas" ? heroOf([who.id === S.me.id ? "Minha última platina" : `Última platina de ${esc(who.name)}`, platsOf(entriesBy(who.id))], [who.id === S.me.id ? "Meu último zerado" : `Último zerado de ${esc(who.name)}`, lastZerado(entriesBy(who.id))]) : heroOf(["Última platina do grupo", platsOf(S.entries.filter(isRated))], ["Último zerado do grupo", lastZerado(S.entries.filter(isRated))]) })}
    ${tabBar(CH_TABS.map(([k, ic, l]) => ({ l, ic, on: tab === k, n: k === "conquistas" ? `${achOfM(S.me.id).filter((a) => a.ok).length}/${ACH.length}` : titlesOf(S.me.id).length, at: `data-action="ch-tab" data-k="${k}"` })))}
    ${body}`;
}

// títulos do grupo (só com dados avaliados)
function specialWinners() {
  const per = S.members.map((m) => { const rs = ratedBy(m.id); return { m, n: rs.length, avg: avg(rs.map((e) => +e.rating)), z: rs.filter((e) => e.status === "zerado").length, h: sum(rs.map((e) => +e.hours || 0)), rev: rs.filter((e) => (e.review || "").trim()).length, g: genreCount(rs).length, pl: rs.filter(isPlat).length, pts: tPoints(rs.filter(isPlat).map(siteTrophy).filter(Boolean)) }; });
  const top = (f, ok) => { const l = per.filter(ok).sort((a, b) => f(b) - f(a)); return l.length && (l.length === 1 || f(l[0]) !== f(l[1])) ? l[0] : null; };
  const two = per.filter((p) => p.n >= 2).length > 1;
  return [
    ["🏁", "Completista", top((p) => p.z, (p) => p.z > 0), (p) => `${p.z} zerados avaliados`],
    ["⏳", "Maratonista", top((p) => p.h, (p) => p.h > 0), (p) => `${fmtH(p.h)} em jogos avaliados`],
    ["🧐", "Crítico exigente", two && top((p) => -p.avg, (p) => p.n >= 2), (p) => `média ${fmt(p.avg)}`],
    ["😇", "Coração mole", two && top((p) => p.avg, (p) => p.n >= 2), (p) => `média ${fmt(p.avg)}`],
    ["✍️", "Escritor", top((p) => p.rev, (p) => p.rev > 0), (p) => `${p.rev} ${p.rev === 1 ? "review" : "reviews"}`],
    ["🌟", "Lenda das Platinas", top((p) => p.pts + p.pl / 1e4, (p) => p.pl > 0), (p) => `${p.pts} pontos em ${p.pl} ${p.pl === 1 ? "platina" : "platinas"}`],
  ].filter(([, , p]) => p).map(([ic, title, p, f]) => ({ icon: ic, title, m: p.m, desc: f(p) }));
}

/* ============================ inicialização ============================ */
/* ---------- abas e prateleiras: arrastar para o lado ---------- */
function scrollFade(el) {
  el.classList.toggle("more-l", el.scrollLeft > 4);
  el.classList.toggle("more-r", el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
}
function setupScrollers() {
  document.querySelectorAll(".tabs").forEach((el) => {
    if (el.dataset.drag) return;
    el.dataset.drag = "1";
    el.addEventListener("scroll", () => scrollFade(el), { passive: true });
    el.addEventListener("pointerdown", (ev) => { if (ev.pointerType !== "mouse" || ev.button !== 0) return; drag = { el, x0: ev.clientX, s0: el.scrollLeft, moved: false }; });
  });
  // a aba escolhida sempre aparece inteira
  document.querySelectorAll(".tabs .tab.on").forEach((t) => { const p = t.parentElement, r = t.getBoundingClientRect(), pr = p.getBoundingClientRect(); if (r.left < pr.left || r.right > pr.right) p.scrollLeft += r.left - pr.left - 24; });
  document.querySelectorAll(".tabs").forEach(scrollFade);
}
let drag = null; // arrasto com o mouse (um só por vez)
window.addEventListener("pointermove", (ev) => {
  if (!drag) return;
  const dx = ev.clientX - drag.x0;
  if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; drag.el.classList.add("dragging"); }
  if (drag.moved) drag.el.scrollLeft = drag.s0 - dx;
});
window.addEventListener("pointerup", () => {
  if (!drag) return;
  if (drag.moved) { drag.el.classList.remove("dragging"); window.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); }
  drag = null;
});
window.addEventListener("resize", () => document.querySelectorAll(".tabs, .shelf-g").forEach(scrollFade));

/* ---------- instalar no celular ---------- */
let installEvt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const installBtn = () => (isStandalone() ? "" : `<button class="btn" data-action="install">${icon("pad")} Instalar no celular</button>`);
async function doInstall() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice.catch(() => null); installEvt = null; if (r?.outcome === "accepted") toast("Pronto! O Miudinhos está na sua tela inicial."); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div><div class="modal sm" role="dialog" aria-modal="true">
    <header class="modal-h"><div class="row-t"><h2>Instalar no celular</h2><small class="muted">O site vira um ícone na tela inicial e abre como aplicativo.</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
    <div class="modal-b">${ios ? `<ol class="steps-l"><li>Abra o site no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> (quadrado com seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>`
      : `<ol class="steps-l"><li>Abra o site no <b>Chrome</b> do celular.</li><li>Toque nos <b>três pontinhos</b> no canto de cima.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol>`}</div></div>`;
}
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- versão nova do site: abre sozinha, sem F5 ---------- */
const VERSION = new URL(import.meta.url).searchParams.get("v");
let newer = "", verAt = 0, syncing = false;
// pergunta ao servidor qual é a versão publicada (sem usar nada guardado no navegador)
async function checkVersion() {
  if (!VERSION || newer || Date.now() - verAt < 30e3) return newer;
  verAt = Date.now();
  try {
    const res = await fetch(`./?_=${verAt}`, { cache: "no-store", signal: AbortSignal.timeout?.(6000) }), v = res.ok && (await res.text()).match(/app\.js\?v=([\w.-]+)/)?.[1];
    if (v && v !== VERSION) newer = v;
  } catch { /* sem internet: fica como está */ }
  return newer;
}
// nunca recarrega por cima de algo que a pessoa está fazendo
const canReload = () => !!S.me && document.body.classList.contains("app") && !syncing && !show && !ui.draft && !ui.spinning && !userBusy()
  && ![...$main.querySelectorAll("textarea, input:not([type=checkbox]):not([type=radio]):not([type=file])")].some((x) => x.value !== x.defaultValue);
function applyVersion() {
  if (!newer || !canReload()) return false;
  // uma tentativa por versão a cada 10 minutos: se a internet ainda entregar a antiga, não fica recarregando
  try { const [v, t] = (sessionStorage.getItem("miudinhos-versao") || "").split("|"); if (v === newer && Date.now() - +t < 600e3) return false; sessionStorage.setItem("miudinhos-versao", `${newer}|${Date.now()}`); } catch { return false; }
  location.reload(); return true;
}
const freshen = () => checkVersion().then(applyVersion);
async function boot() {
  document.title = CONFIG.groupName;
  const first = checkVersion();
  document.documentElement.dataset.theme = CONFIG.theme || "roxo";
  try { store = await createStore(); }
  catch (e) { $main.innerHTML = `<div class="center"><h2>Não consegui conectar</h2><p>${esc(e.message)}</p></div>`; return; }
  store.onAuthChange?.(() => start(first));
  window.addEventListener("hashchange", () => { if (applyVersion()) return; closeFloat(); if (!location.hash.startsWith("#/perfil")) ui.draft = null; ui.reactPick = null; render(); if (!keepScroll) window.scrollTo(0, 0); keepScroll = false; });
  document.addEventListener("click", (e) => { keepScroll = !!e.target.closest?.("a[data-keep]"); }, true);
  window.addEventListener("focus", () => { softRefresh(); freshen(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { softRefresh(); freshen(); } });
  window.addEventListener("pageshow", (e) => { if (e.persisted) freshen(); });
  setInterval(() => { if (document.visibilityState === "visible") checkVersion(); }, 300e3);
  setInterval(() => { if (document.visibilityState === "visible") softRefresh(); }, 30000);
  store.onPing?.(() => setTimeout(softRefresh, 800));
  start(first);
}
async function start(first) {
  const me = await store.currentUser().catch((e) => ({ error: e.message }));
  $top.innerHTML = ""; document.body.classList.remove("app");
  if (!me) return renderLogin();
  if (me.needsCode) return renderJoin(me.suggestedName);
  if (me.error) { $main.innerHTML = `<div class="center"><h2>Erro</h2><p>${esc(me.error)}</p></div>`; return; }
  S.me = me;
  renderShell();
  await refresh();
  // abriu numa versão antiga guardada: troca já, antes de começar as buscas da Steam
  await first; if (applyVersion()) return;
  maybeOnboarding();
  queueWishPrices(); loadPendingPrices();
  setTimeout(() => needTaste(S.members.map((m) => m.id)), 2500);
  loadSocial(); setInterval(() => { if (document.visibilityState === "visible") loadSocial(); }, 180e3);
  syncing = true;
  autoSteamSync().then(() => syncSteamWish().catch((e) => console.warn("Lista de desejos:", e.message))).then(() => syncAchievements()).catch((e) => console.warn("Conquistas:", e.message)).finally(() => { syncing = false; return syncEvents(); });
}
// conquistas da Steam: progresso de cada jogo jogado e platina automática ao chegar a 100%
async function syncAchievements(force = false) {
  if (store.mode !== "supabase" || !S.me?.steam_id || !S.hasAchievements) return 0;
  const key = `miudinhos-ach-sync-${S.me.id}`;
  try { if (!force && Date.now() - +(localStorage.getItem(key) || 0) < 12 * 3600e3) return 0; localStorage.setItem(key, String(Date.now())); } catch { return 0; }
  const appids = libOf(S.me.id).filter((l) => l.playtime > 0).sort((a, b) => b.playtime - a.playtime).slice(0, 200).map((l) => l.appid);
  const rows = [], fresh = new Set(); let plats = 0;
  for (let i = 0; i < appids.length; i += 25) {
    const res = await store.steam("achievements", { steamid: S.me.steam_id, appids: appids.slice(i, i + 25) });
    for (const [id, r] of Object.entries(res.achievements || {})) {
      if (!r || r.none || !r.total) continue;
      const appid = +id, prev = achOf(S.me.id, appid), pct = r.unlocked / r.total;
      // "passou da metade" só quando cruzou os 50% desde a última vez (não na primeira importação)
      const half_at = prev?.half_at || (prev && achPct(prev) < 0.5 && pct >= 0.5 ? new Date().toISOString() : null);
      rows.push({ appid, unlocked: r.unlocked, total: r.total, last_unlock: r.last_unlock, rarest_name: r.rarest?.name ?? null, rarest_pct: r.rarest?.pct ?? null, half_at });
      // 100%: marca a platina sozinha, se o jogo está no site
      const g = steamGame(appid), recent = r.last_unlock && Date.now() - new Date(r.last_unlock) < 30 * 864e5;
      if (r.unlocked === r.total && !g && prev && !fullAch(prev)) { plats++; if (recent) fresh.add(appid); }
      if (r.unlocked === r.total && g) {
        const e = myEntry(g.id);
        if (!isPlat(e)) {
          const lib = libGame(S.me.id, appid);
          await store.saveEntry(g.id, { ...(e || {}), status: PLAYED.includes(e?.status) ? e.status : "zerado", hours: e?.hours ?? (lib ? Math.round(lib.playtime / 6) / 10 : null), platinum: true, platinum_on: (r.last_unlock || new Date().toISOString()).slice(0, 10), finished_on: e?.finished_on || (r.last_unlock || new Date().toISOString()).slice(0, 10) });
          plats++; if (recent) fresh.add(appid);
        }
      }
    }
  }
  await store.saveAchievements(rows);
  await softRefresh();
  if (plats) {
    // platina recente ganha a tela cheia; as antigas (ou com a pessoa no meio de algo) só um aviso
    if (fresh.size && !userBusy() && !show && !ui.spinning) openTrophy(trophiesOf(S.me.id).filter((t) => fresh.has(t.appid)));
    else toast(`${plats} ${plats === 1 ? "platina marcada" : "platinas marcadas"} pela Steam!`);
    store.ping?.();
  }
  return rows.length;
}
// atualiza sozinho as horas da Steam (no máximo 1 vez a cada 12 horas)
async function autoSteamSync(force = false) {
  if (store.mode !== "supabase" || !S.me?.steam_id) return;
  const key = `miudinhos-steam-sync-${S.me.id}`;
  try { if (!force && Date.now() - +(localStorage.getItem(key) || 0) < 3600e3) return; localStorage.setItem(key, String(Date.now())); } catch { if (!force) return; }
  try {
    const res = await store.steam("library", { profile: `https://steamcommunity.com/profiles/${S.me.steam_id}` });
    // jogos das últimas 2 semanas que não são da conta (ex.: emprestados da Família Steam) também entram, com as horas
    let fam = [];
    try {
      const soc = await store.steam("social", { steamids: [S.me.steam_id] }), own = new Set(res.games.map((g) => g.appid));
      fam = (soc.players?.[S.me.steam_id]?.recent || []).filter((r) => !own.has(r.appid)).map((r) => ({ appid: r.appid, name: r.name, playtime: r.total || r.two_weeks || 0, last_played: new Date().toISOString() }));
      res.games.push(...fam);
    } catch (e) { console.warn("Steam recentes:", e.message); }
    await store.saveLibrary(res.games);
    let n = 0;
    for (const l of res.games) {
      const g = steamGame(l.appid), e = g && myEntry(g.id), h = Math.round(l.playtime / 6) / 10;
      if (e && h > (+e.hours || 0) + 0.4) { await store.saveEntry(g.id, { ...e, hours: h }, { silent: true }); n++; }
    }
    // jogos jogados nas últimas 2 semanas que ainda não estão em Meus jogos entram como "Jogando" (sem nota: só para você)
    const recent = Date.now() - 14 * 864e5;
    // (os que estavam em Quero jogar/Quero comprar também passam para "Jogando", se a pessoa jogou depois de marcar)
    const novos = res.games.filter((l) => { const e = myEntry(steamGame(l.appid)?.id); return l.playtime >= 30 && l.last_played && new Date(l.last_played) > recent && (!e || (WISH.includes(e.status) && new Date(l.last_played) > new Date(e.updated_at || 0))); }).sort((a, b) => String(b.last_played).localeCompare(String(a.last_played))).slice(0, 5);
    let a = 0;
    for (const l of novos) {
      try { const g = await findOrCreateSteamGame(l.appid, l.name); const e = myEntry(g.id); if (!e || WISH.includes(e.status)) { await store.saveEntry(g.id, { ...(e || {}), hours: Math.round(l.playtime / 6) / 10, status: "jogando", started_on: e?.started_on || todayISO() }); a++; } } catch (e) { console.warn("Steam:", l.name, e.message); }
    }
    await softRefresh();
    if (force) toast(`Steam atualizada. ${fam.length ? `${fam.length} ${fam.length === 1 ? "jogo de fora da sua conta (Família Steam)" : "jogos de fora da sua conta (Família Steam)"} das últimas 2 semanas: ${fam.map((f) => cleanName(f.name)).join(", ")}.` : "A Steam não mostrou nenhum jogo da Família Steam nas suas últimas 2 semanas."}${a ? ` ${a} entraram em Meus jogos.` : ""}${n ? ` Horas atualizadas em ${n}.` : ""}`);
    else if (n || a) toast([a ? `${a} ${a === 1 ? "jogo novo da Steam entrou" : "jogos novos da Steam entraram"} em Meus jogos como Jogando` : "", n ? `horas atualizadas em ${n} ${n === 1 ? "jogo" : "jogos"}` : ""].filter(Boolean).join(" · ").replace(/^./, (c) => c.toUpperCase()) + ".");
  } catch (e) { console.warn("Atualizar Steam:", e.message); if (force) toast("Erro ao atualizar a Steam: " + e.message); }
}
async function refresh() {
  const data = await store.loadAll();
  S = { entry_comments: [], entry_reactions: [], steam_library: [], lists: [], list_items: [], steam_achievements: [], events: [], goals: [], goal_members: [], ...data, me: data.members.find((m) => m.id === S.me.id) || S.me };
  S.games.forEach((g) => { g.screenshots = Array.isArray(g.screenshots) ? g.screenshots : []; g.stores = Array.isArray(g.stores) ? g.stores : []; });
  updateShell(); render();
}
// atualização silenciosa: busca dados novos sem atrapalhar quem está digitando
let softBusy = false;
const userBusy = () => !!$modal.innerHTML || !!ui.reactPick || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
async function softRefresh() {
  if (softBusy || !S.me || store.mode !== "supabase") return;
  softBusy = true;
  try {
    const before = new Set(notifications().map(notifKey));
    const data = await store.loadAll();
    S = { entry_comments: [], entry_reactions: [], steam_library: [], lists: [], list_items: [], steam_achievements: [], events: [], goals: [], goal_members: [], ...data, me: data.members.find((m) => m.id === S.me.id) || S.me };
    S.games.forEach((g) => { g.screenshots = Array.isArray(g.screenshots) ? g.screenshots : []; g.stores = Array.isArray(g.stores) ? g.stores : []; });
    updateShell();
    const fresh = notifications().filter((n) => !before.has(notifKey(n)) && String(n.t) > seenAt());
    if (fresh.length) toast(`${fresh[0].m.name} ${fresh[0].txt} ${fresh[0].goal ? `“${fresh[0].goal.title}”` : gameById(fresh[0].g)?.title || "um jogo"}`);
    if (userBusy()) ui.dirty = true; else { const y = window.scrollY; render(); window.scrollTo(0, y); }
  } catch (e) { console.warn("Atualização:", e.message); }
  softBusy = false;
}
async function act(fn, okMsg) {
  try { await fn(); await refresh(); store.ping?.(); if (okMsg) toast(okMsg); setTimeout(syncEvents, 0); }
  catch (e) { toast("Erro: " + e.message); }
}

/* ============================ login ============================ */
const GOOGLE_SVG = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
const LOGIN_WALL = [1174180, 1245620, 367520, 1086940, 292030, 1091500, 413150, 105600, 1145360, 504230, 374320, 271590, 620, 1426210, 892970, 814380, 582010, 1593500];
const loginShell = (inner) => `<div class="login"><div class="login-w" aria-hidden="true">${[...LOGIN_WALL, ...LOGIN_WALL].map((a) => `<img src="${steamImg(a)}" alt="" onerror="this.remove()">`).join("")}</div><div class="login-box">
  <div class="login-brand">${MARK}${brandName()}</div>
  <p class="login-tag">O clube de jogos da nossa galera: o que cada um joga, zera e pensa de cada jogo.</p>
  ${inner}</div></div>`;
async function renderLogin() {
  if (store.mode === "demo") {
    const opts = await store.loginOptions();
    $main.innerHTML = loginShell(`<p class="demo-note">Modo demonstração: os dados ficam salvos só neste navegador.</p>
      <span class="label">Quem é você?</span>
      <div class="who">${opts.map((m) => `<button class="who-b" data-action="login-as" data-id="${m.id}">${avatar(m, "lg")}<span>${esc(m.name)}</span></button>`).join("")}</div>`);
  } else {
    $main.innerHTML = loginShell(`<button class="btn google" data-action="google">${GOOGLE_SVG} Entrar com Google</button>
      <details class="alt"><summary>Prefiro entrar por e-mail</summary>
        <form data-form="magic" class="form"><label>Seu e-mail<input type="email" name="email" required placeholder="voce@email.com" autocomplete="email"></label><button class="btn primary">Receber link de acesso</button></form></details>
      <p class="login-note">${icon("target")} Clube privado: no primeiro acesso você precisa do código de convite.</p>`);
  }
}
function renderJoin(suggestedName) {
  $main.innerHTML = loginShell(`<h2 class="login-h">Bem-vindo!</h2><p class="muted">Digite o código de convite que o grupo te mandou. É só desta vez.</p>
    <form data-form="join" class="form"><label>Código de convite<input name="code" required autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label>Como quer ser chamado?<input name="name" required maxlength="30" value="${esc(suggestedName || "")}"></label><button class="btn primary">Entrar no grupo</button></form>
    <button class="linkbtn" data-action="logout">Usar outra conta</button>`);
  $main.querySelector("input[name=code]").focus();
}

/* ============================ menu e topo ============================ */
// ordem: visão geral, jogos, o que jogar depois, progresso ("|" separa os blocos do grupo)
const NAV_EU = [["me", "Perfil", "user"], ["eu", "Painel", "home"], ["meus", "Jogos", "pad"], ["metas", "Metas", "target"], ["eu/retro", "Retrospectiva", "spark"]];
const NAV_G = [["grupo", "Painel", "home"], ["feed", "Feed", "feed"], "|", ["rankings", "Rankings", "chart"], ["platinas", "Platinas", "trophy"], ["jogos", "Jogos", "pad"], ["listas", "Listas", "list"], "|", ["desejos", "Quero comprar", "cart"], ["sorteio", "Roleta", "dice"], "|", ["metas/grupo", "Metas", "target"], ["desafios", "Conquistas", "medal"], ["retro", "Retrospectiva", "spark"]];
const NAV_GRUPO = NAV_G.filter((n) => n !== "|");
// cabeçalho de cada área do menu, com a cor dela
const navHead = (cls, href, label, ico) => `<h2 class="nav-h ${cls}"><a href="#/${href}" ${href === "amigos" ? `data-nav="amigos"` : ""}><span class="nav-hi">${ico}</span>${label}</a></h2>`;
const MOBILE_NAV = [["me", "Eu", "user"], ["grupo", "Grupo", "users"], ["feed", "Feed", "feed"], ["amigos", "Amigos", "smile"], ["mais", "Mais", "menu"]];
const navLink = ([h, l, i], cls) => `<a href="#/${h}" data-nav="${h}" class="nav-a ${cls}">${icon(i)}<span>${l}</span></a>`;

function renderShell() {
  document.body.classList.add("app");
  $top.innerHTML = `
    <aside class="side">
      <a href="#/me" class="brand" title="Meu perfil">${MARK}${brandName()}</a>
      <nav class="nav" aria-label="Páginas">
        ${navHead("h-eu", "me", "Eu", icon("user"))}${NAV_EU.map((n) => navLink(n, "n-eu")).join("")}
        ${navHead("h-grupo", "grupo", "Grupo", icon("users"))}${NAV_G.map((n) => (n === "|" ? `<hr>` : navLink(n, "n-grupo"))).join("")}
        ${navHead("h-amigos", "amigos", "Amigos", icon("smile"))}<div id="nav-friends"></div>
      </nav>
    </aside>
    <header class="top"><div class="top-in">
      <a href="#/me" class="brand top-brand" title="Meu perfil">${MARK}</a>
      <div class="search"><span class="search-i">${icon("search")}</span><input id="gsearch" type="search" placeholder="Buscar jogos" autocomplete="off" aria-label="Buscar jogos e amigos"><div id="gresults" class="float" hidden></div></div>
      <div class="top-r">
        <button class="btn sm primary top-add" data-action="open-add" title="Adicionar jogo" aria-label="Adicionar jogo">${icon("plus")}<span>Adicionar jogo</span></button>
        <div class="bell"><button class="ibtn" data-action="bell" aria-label="Notificações">${icon("bell")}<span id="bell-n" class="bell-n" hidden></span></button><div id="bell-box" class="float bell-box" hidden></div></div>
        <a href="#/membro/${S.me.id}" class="top-me" id="top-me" aria-label="Meu perfil"></a>
      </div></div></header>
    ${store.mode === "demo" ? `<div class="demo-bar">Modo demonstração · dados salvos só neste navegador · <button class="linkbtn" data-action="reset-demo">restaurar exemplo</button></div>` : ""}
    <nav class="bnav">${MOBILE_NAV.map((n) => navLink(n, "")).join("")}</nav>`;
  store.trackPresence?.(S.me.id, () => {}); // só para o aviso "mudou" entre abas abertas
}
function updateShell() {
  if (!S.me) return;
  const tm = document.getElementById("top-me"); if (tm) tm.innerHTML = avatar(S.me, "md");
  const fr = document.getElementById("nav-friends"), others = S.members.filter((m) => m.id !== S.me.id), key = location.hash.slice(2);
  if (fr) fr.innerHTML = others.length ? others.map((m) => { const x = nowList(m.id)[0]; return `<a href="#/membro/${m.id}" data-nav="membro/${m.id}" class="nav-f ${key === `membro/${m.id}` ? "active" : ""}">${avatar(m, "sm")}<span><b>${esc(m.name)}</b>${x ? `<small class="${x.live ? "live" : ""}">${x.live ? "Jogando " : x.steam ? "Jogou " : ""}${esc(x.name)}</small>` : ""}</span></a>`; }).join("") : `<span class="nav-empty">Chame a galera com o código de convite.</span>`;
  updateBell();
}

/* ============================ rotas ============================ */
function render() {
  if (!S.me) return;
  if (ui.spinning && location.hash === "#/sorteio" && document.getElementById("reel")) { ui.renderLater = true; return; } // não interrompe a roleta
  ui.spinning = false;
  let [, view = "", id, sub] = location.hash.slice(1).split("/");
  // endereço antigo das estatísticas de um amigo: agora ficam em Grupo, com o filtro de pessoa
  if (view === "eu" && id === "stats" && sub) { history.replaceState(null, "", "#/stats"); ui.who = sub; [view, id, sub] = ["stats"]; }
  // página de notificações: destaca o que era novo ao entrar e marca tudo como visto
  if (view !== "notificacoes") ui.notifSeen = null;
  else if (ui.notifSeen == null) { ui.notifSeen = seenAt(); try { localStorage.setItem(seenKey(), new Date().toISOString()); } catch {} setTimeout(updateBell, 0); }
  const V = {
    me: () => viewMember(S.me.id), eu: (s) => (s === "stats" ? viewMyDash(true) : s === "retro" ? viewMyRetro() : viewMyDash()), meus: (st) => viewMyGames(st ?? ""),
    grupo: () => viewGroupDash(), feed: viewFeed, jogos: viewGroupGames, rankings: viewRankings, platinas: viewPlatinas, stats: () => viewGroupDash(true), desejos: viewWishlist, desafios: viewChallenges, listas: viewLists, metas: (t) => viewGoals(t), retro: viewGroupRetro, sorteio: viewDraw,
    notificacoes: viewNotifs, amigos: viewFriends, membro: viewMember, comparar: viewCompare, jogo: viewGame, perfil: viewEditProfile, mais: viewMore,
    // endereços antigos
    biblioteca: () => viewGroupGames(), backlog: viewWishlist, membros: viewFriends,
  };
  // o endereço do site, sem página (ou com uma que não existe), abre no Perfil
  if (!V[view]) { history.replaceState(null, "", "#/me"); view = "me"; }
  const key = view === "metas" ? (id === "grupo" ? "metas/grupo" : "metas") : view === "eu" ? (id === "retro" ? "eu/retro" : "eu") : view === "membro" ? (id === S.me.id ? "me" : `membro/${id}`) : ({ stats: "grupo", biblioteca: "jogos", backlog: "desejos", membros: "amigos", comparar: "amigos", perfil: "me" }[view] ?? view);
  document.querySelectorAll("[data-nav]").forEach((a) => {
    const n = a.dataset.nav;
    a.classList.toggle("active", n === key || (a.closest(".bnav") && ((n === "grupo" && key !== "feed" && NAV_GRUPO.some(([h]) => h === key)) || (n === "me" && (key === "eu" || key === "me" || key === "metas" || key.startsWith("eu/") || key === "meus")) || (n === "amigos" && key.startsWith("membro/")))));
  });
  const sy = retroSeason(); document.querySelectorAll('.side [data-nav="eu/retro"], .side [data-nav="retro"]').forEach((a) => a.classList.toggle("nav-new", !!sy && !retroSeen(a.dataset.nav === "retro" ? "grupo" : "eu", sy)));
  ui.whoActive = ["grupo", "feed", "jogos", "rankings", "platinas", "stats", "retro"].includes(view) && S.members.some((m) => m.id === ui.who) ? ui.who : "";
  ui.yearActive = view === "rankings" ? ui.rankYear : "";
  document.body.dataset.area = $main.dataset.area = /^(amigos|membro|membros|comparar)$/.test(view) && id !== S.me.id ? "amigos" : /^(grupo|feed|jogos|rankings|platinas|stats|desejos|desafios|listas|retro|sorteio|jogo|biblioteca|backlog)$/.test(view) || (view === "metas" && id === "grupo") ? "grupo" : "eu";
  $main.innerHTML = `<div class="page">${V[view](id, sub)}</div>` + footer();
  ui.whoActive = ""; ui.yearActive = "";
  if (pricePending.size) setTimeout(loadPendingPrices, 0);
  setupScrollers();
  if (ui.focusQ) { const q = document.getElementById("q"); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); ui.focusQ = false; }
}
const footer = () => `<footer class="foot"><div class="foot-in"><span class="foot-b">${MARK}${brandName()}</span><nav><a href="#/perfil">Editar perfil</a><a href="#/notificacoes">Notificações</a><a href="privacidade.html">Privacidade</a></nav>
  <p>${hasRawg() ? `Dados e imagens: <a href="https://rawg.io" target="_blank" rel="noopener">RAWG</a> e Steam. ` : ""}Marcas e artes são dos seus donos. Sem ligação com a Valve.</p></div></footer>`;
function viewMore() {
  const sec = (t, l, h = "") => `${h || `<h2 class="menu-t">${t}</h2>`}<div class="menu-list">${l.map(([h, n, i]) => `<a href="#/${h}">${icon(i)}<span>${n}</span>${icon("chev")}</a>`).join("")}</div>`;
  return `${pageHead("", "Menu", "", installBtn())}${sec("Eu", NAV_EU, navHead("h-eu", "me", "Eu", icon("user")))}${sec("Grupo", NAV_GRUPO.filter(([h]) => h !== "feed"), navHead("h-grupo", "grupo", "Grupo", icon("users")))}${sec("Conta", [["notificacoes", "Notificações", "bell"], ["perfil", "Editar perfil e Steam", "gear"]])}`;
}

/* ============================ busca do topo ============================ */
let searchTimer, searchCtrl;
function onSearchInput(q) {
  clearTimeout(searchTimer); searchCtrl?.abort();
  const box = document.getElementById("gresults"); q = q.trim();
  if (q.length < 2) { box.hidden = true; return; }
  const lq = q.toLowerCase();
  const people = S.members.filter((m) => m.name.toLowerCase().includes(lq)).slice(0, 3);
  const local = S.games.filter((g) => g.title.toLowerCase().includes(lq)).slice(0, 5);
  const head = (t) => `<div class="fl-h">${t}</div>`;
  let html = (people.length ? head("Pessoas") + people.map((m) => `<a class="fl-i" href="#/membro/${m.id}">${avatar(m, "sm")}<span class="fl-t"><b>${esc(m.name)}</b></span></a>`).join("") : "")
    + (local.length ? head("Jogos no site") + local.map((g) => `<a class="fl-i" href="#/jogo/${g.id}">${cover(g, "c-xs", { link: false })}<span class="fl-t"><b>${esc(g.title)}</b><small>${esc(year(g))}${gameAvg(g.id) != null ? ` · ★ ${fmt(gameAvg(g.id))}` : ""}</small></span></a>`).join("") : "");
  html += `<button class="fl-i fl-more" data-action="open-add" data-q="${esc(q)}">${icon("plus")}<span class="fl-t"><b>Adicionar “${esc(q)}”</b><small>buscar no catálogo de jogos</small></span></button>`;
  box.innerHTML = html; box.hidden = false;
}
function closeFloat() { document.querySelectorAll(".float").forEach((b) => { b.hidden = true; }); }

/* ============================ ABERTURA (arte + logotipo oficial) ============================ */
const heroArt = (g) => (steamId(g) ? steamImg(steamId(g), "library_hero") : safeUrl(g?.background_url));
// logotipo oficial da Steam; se o jogo não tiver, fica o nome escrito
const gameLogo = (g, tag = "h1") => `<${tag} class="logo-t">${steamId(g) ? `<img src="https://cdn.cloudflare.steamstatic.com/steam/apps/${steamId(g)}/logo.png" alt="${esc(g.title)}" onerror="this.replaceWith(this.alt)">` : esc(g.title)}</${tag}>`;
function spotlight(g, { kicker, info = "", actions = "", side = "" }) {
  return `<section class="spot" style="${bgVar(heroArt(g) || artUrl(g))}"><div class="spot-in"><div class="spot-t"><span class="kicker">${icon("pad")}${kicker}</span><a href="#/jogo/${g.id}" aria-label="${esc(g.title)}">${gameLogo(g)}</a>${info ? `<p>${info}</p>` : ""}${actions ? `<div class="spot-a">${actions}</div>` : ""}</div>${side}</div></section>`;
}

// trocar de aba no painel não volta para o topo
let keepScroll = false;
// números + abas do painel (Resumo | Estatísticas)
const strip = (items) => `<div class="dstrip">${items.map(([v, l, cls = ""]) => `<div class="${cls}"><b>${v}</b><span>${l}</span></div>`).join("")}</div>`;
const dashTabs = (stats, a, b) => tabBar([[a, "home", "Resumo", !stats], [b, "chart", "Estatísticas", stats]].map(([h, ic, l, on]) => ({ l, ic, on, href: `#/${h}`, at: "data-keep" })));

/* ============================ EU ============================ */
// jogos que joguei e ainda não avaliei, dos mais jogados para os menos
const myToRate = () => entriesBy(S.me.id).filter((e) => !isRated(e) && (e.status === "zerado" || +e.hours >= 5)).sort((a, b) => (+b.hours || 0) - (+a.hours || 0)).map((e) => gameById(e.game_id)).filter(Boolean);
// números de uma pessoa, no total ou em um ano
function personStrip(m, Y = "") {
  const all = entriesBy(m.id), es = all.filter((e) => inStatsYear(e, Y)), rs = es.filter(isRated), per = Y ? ` em ${Y}` : "", allPl = trophiesOf(m.id), nPl = allPl.filter((t) => !Y || inYear(t.on, Y)).length, nZ = all.filter((e) => e.status === "zerado" && (!Y || inYear(zDate(e), Y))).length;
  return strip([[fmtH(Y ? sum(es.map((e) => +e.hours || 0)) : memberHours(m.id)), Y ? `horas registradas${per}` : "horas jogadas"], [nZ, `${nZ === 1 ? "zerado" : "zerados"}${per}`], ...(allPl.length ? [[nPl, `${nPl === 1 ? "platina" : "platinas"}${per}`, "gold"]] : []), [rs.length, `${rs.length === 1 ? "jogo avaliado" : "jogos avaliados"}${per}`], [rs.length ? fmt(avg(rs.map((e) => +e.rating))) : "–", "nota média", "gold"]]);
}
// painel pessoal: o jogo atual, as abas e os meus números
function viewMyDash(stats = false) {
  const me = S.me, all = entriesBy(me.id);
  const playing = all.filter((e) => e.status === "jogando").sort(byDate("updated_at")).map((e) => [e, gameById(e.game_id)]).filter(([, g]) => g), e0 = playing[0]?.[0];
  // destaque: o que estou jogando; sem nada em andamento, o jogo com a minha maior nota
  const live = e0 ? null : nowList(me.id).find((x) => x.g), best = e0 || live ? null : ratedBy(me.id).slice().sort((a, b) => b.rating - a.rating).find((e) => gameById(e.game_id)), g0 = playing[0]?.[1] || live?.g || gameById(best?.game_id);
  return `
    ${g0 ? spotlight(g0, { kicker: best ? "Meu nº 1" : "Continue jogando", info: best ? `<span class="spot-n ${scoreClass(+best.rating)}">${fmt(+best.rating)}</span>` : [e0?.hours ? `${hrs(e0.hours)} jogadas` : "", e0?.started_on ? `desde ${fmtDate(e0.started_on)}` : ""].filter(Boolean).join(" · "),
      actions: `<button class="btn primary" data-action="rate" data-id="${g0.id}">${best ? "Editar avaliação" : "Atualizar"}</button><a class="btn" href="#/jogo/${g0.id}">Ver jogo</a>`,
      side: playing.length > 1 ? `<div class="spot-s"><small>Também jogando</small><div>${playing.slice(1, 5).map(([, g]) => cover(g)).join("")}</div></div>` : "" }) : pageHead("eu", "Painel", "O que há para fazer e todos os seus números.")}
    ${all.length || libOf(me.id).length ? `${dashTabs(stats, "eu", "eu/stats")}
    ${stats ? `<div class="dbar"><h2>Meus números</h2>${statsYearSelect()}</div>` : ""}${personStrip(me, stats ? ui.statsYear : "")}` : ""}
    ${stats ? viewMyStats(me) : mySummary()}`;
}
function mySummary() {
  const me = S.me, es = entriesBy(me.id), rs = es.filter(isRated);
  const toRate = myToRate();
  const goalsA = (S.goals || []).filter((g) => goalStatus(g) === "ativa" && ((g.scope === "pessoal" && g.created_by === me.id) || (g.scope === "grupo" && isIn(g)))).slice(0, 3);
  const rateCard = !toRate.length ? "" : card("Falta avaliar", `<div class="cgrid ${toRate.length < 4 ? "three" : "six"}">${toRate.slice(0, 6).map((g) => `<article class="ccard">${cover(g)}<button class="btn sm" data-action="rate" data-id="${g.id}">${icon("star")} Avaliar</button></article>`).join("")}</div>`, { ico: "star", link: "#/meus", linkText: toRate.length > 6 ? `Mais ${toRate.length - 6} em Meus jogos` : "Meus jogos" }), almost = almostThere();
  const inv = myInvites(), nxt = achOfM(me.id).filter((a) => !a.ok && !a.secret && a.target > 1).sort((a, b) => b.cur / b.target - a.cur / a.target).slice(0, 3);
  return `
    ${!es.length ? empty("Seu painel está vazio. Traga seus jogos da Steam ou adicione um jogo.", steamCta()) : ""}
    ${inv.length ? `<a href="#/metas/convites" class="inv-banner">${em("📩")} <span><b>${inv.length === 1 ? "Você tem 1 convite para uma meta do grupo" : `Você tem ${inv.length} convites para metas do grupo`}</b><small>${inv.map(({ g }) => esc(g.title)).slice(0, 2).join(" · ")}</small></span><span class="btn sm primary">Ver convites</span></a>` : ""}
    ${toRate.length > 3 ? rateCard : ""}
    <div class="grid g-q" data-n="${1 + !!almost + !!nxt.length + (toRate.length > 0 && toRate.length < 4)}">
      ${toRate.length < 4 ? rateCard : ""}
      ${card("Minhas metas", goalsA.length ? `<div class="gmini">${goalsA.map(goalMini).join("")}</div>` : empty("Você ainda não tem metas. Crie uma: zerar, platinar, começar jogos novos ou uma meta livre.", `<button class="btn primary sm" data-action="goal-new" data-scope="pessoal">${icon("plus")} Criar meta</button>`), { ico: "target", link: "#/metas", linkText: "Todas", extra: !goalsA.length ? "" : `<button class="btn sm" data-action="goal-new" data-scope="pessoal">${icon("plus")} Nova</button>` })}
      ${almost ? card("Rumo à platina", `<div class="pt-ns one">${almost}</div>`, { ico: "trophy", cls: "gold-card", extra: `<a href="#/me" class="card-link" data-action="prof-tab" data-k="plat">Minha estante ${icon("chev")}</a>` }) : ""}
      ${nxt.length ? card("Próximas conquistas", nxt.map((x) => `<a href="#/desafios" data-action="ch-tab" data-k="conquistas" class="dmini"><span>${em(x.icon)}</span><div><b>${esc(x.name)}</b><small>${esc(x.desc)}</small><span class="meter"><i style="width:${Math.min(1, x.cur / x.target) * 100}%"></i></span></div><em>${Math.min(x.cur, x.target)}/${x.target}</em></a>`).join(""), { ico: "spark", link: "#/desafios", linkText: "Conquistas" }) : ""}
    </div>
    ${(() => { const yrs = rankYears(es), yr = yrs.includes(ui.myRankYear) ? ui.myRankYear : ""; const list = rs.filter((e) => !yr || entryYear(e) === yr).sort((a, b) => b.rating - a.rating || (+b.hours || 0) - (+a.hours || 0)).map((e) => [e, gameById(e.game_id)]).filter(([, g]) => g);
      return card(`Meu ranking${yr ? ` de ${yr}` : ""}`, list.length ? `${yr && list[0] ? `<p class="muted small">Seu melhor jogo de ${yr}: <b>${esc(list[0][1].title)}</b> · ★ ${fmt(+list[0][0].rating)}</p>` : ""}<div class="cgrid fixed5">${list.slice(0, 10).map(([e, g], i) => `<article class="ccard">${cover(g, "", { inner: `<span class="pd-n r${i + 1}">${i + 1}</span>${isPlat(e) ? `<span class="cv-plat">${em("🏆")}</span>` : ""}<span class="cv-score">★ ${fmt(+e.rating)}</span>` })}<a href="#/jogo/${g.id}" class="cc-t">${esc(g.title)}</a><span class="cc-s">${esc([e.status ? STATUS[e.status].label : "", entryYear(e)].filter(Boolean).join(" · "))}</span></article>`).join("")}</div>${list.length > 10 ? `<button class="linkbtn" data-action="who" data-id="${me.id}" data-go="rankings" data-year="${yr}">Ver meu ranking completo (${list.length} jogos)</button>` : ""}` : empty(yr ? `Nenhum jogo avaliado em ${yr}.` : "Avalie seus jogos para montar o seu ranking."), { ico: "trophy", extra: yrs.length ? yearPick("myRankYear", yrs) : "" }); })()}`;
}
// texto da review, escondido quando tem spoiler
function reviewHtml(e, max = 0, tag = "p", cls = "") {
  const t = (e.review || "").trim(); if (!t) return "";
  const body = esc(max && t.length > max ? t.slice(0, max) + "…" : t);
  return e.review_spoiler ? `<${tag} class="${cls} spoiler" data-action="reveal" title="Clique para ver"><span class="spoiler-l">${icon("x")} Spoiler · clique para ver</span><span class="spoiler-t">${body}</span></${tag}>` : `<${tag} class="${cls}">${body}</${tag}>`;
}
function steamCta() {
  if (store.mode !== "supabase") return `<button class="btn" data-action="open-add">${icon("plus")} Adicionar jogo</button>`;
  return libOf(S.me.id).length
    ? `<button class="btn primary" data-action="sync-steam">${icon("steam")} Trazer meus jogos da Steam</button><button class="btn" data-action="open-add">${icon("plus")} Adicionar jogo</button>`
    : `<a class="btn primary" href="#/perfil">${icon("steam")} Importar minha Steam</a><button class="btn" data-action="open-add">${icon("plus")} Adicionar jogo</button>`;
}

// Meus jogos (biblioteca pessoal: inclui o que veio da Steam)
function viewMyGames(st) {
  const wishMode = st === "desejos" || WISH.includes(st);
  const status = LIB_STATUS.includes(st) ? st : ["avaliados", "semdata", "platinados"].includes(st) ? st : "";
  const all = entriesBy(S.me.id).map((e) => [e, gameById(e.game_id)]).filter(([, g]) => g);
  const mine = all.filter(([e]) => WISH.includes(e.status) === wishMode);
  const noDate = all.filter(([e]) => e.status === "zerado" && !e.finished_on);
  const q = ui.q.trim().toLowerCase();
  let list = mine.filter(([e, g]) => (!status || (status === "avaliados" ? isRated(e) : status === "platinados" ? isPlat(e) : status === "semdata" ? e.status === "zerado" && !e.finished_on : e.status === status)) && (!q || g.title.toLowerCase().includes(q)) && (!ui.genre || genresOf(g).includes(ui.genre)));
  const sorters = { nota: ([a], [b]) => (b.rating ?? -1) - (a.rating ?? -1) || (+b.hours || 0) - (+a.hours || 0), horas: ([a], [b]) => (+b.hours || 0) - (+a.hours || 0), recente: ([a], [b]) => String(b.updated_at).localeCompare(String(a.updated_at)), nome: ([, a], [, b]) => a.title.localeCompare(b.title, "pt-BR") };
  list.sort(sorters[ui.sort] || sorters.nota);
  const count = (k) => mine.filter(([e]) => (k === "avaliados" ? isRated(e) : e.status === k)).length;
  const genres = [...new Set(mine.flatMap(([, g]) => genresOf(g)))].sort();
  const libN = all.filter(([e]) => !WISH.includes(e.status)).length, wishN = all.length - libN;
  const chipsList = wishMode ? [["desejos", `Todos (${mine.length})`], ...WISH.map((k) => [k, `${STATUS[k].label} (${count(k)})`])]
    : [["", `Todos (${mine.length})`], ["avaliados", `Avaliados (${count("avaliados")})`], ...(all.some(([e]) => isPlat(e)) ? [["platinados", `Platinados (${all.filter(([e]) => isPlat(e)).length})`]] : []), ...PLAYED.filter((k) => count(k) || k === st).map((k) => [k, `${STATUS[k].label} (${count(k)})`])];
  const cur = wishMode && !WISH.includes(st) ? "desejos" : status;
  return `${pageHead("eu", "Meus jogos", wishMode ? `${wishN} ${wishN === 1 ? "jogo" : "jogos"} que você quer jogar ou comprar` : `${libN} ${libN === 1 ? "jogo" : "jogos"} na sua biblioteca · ${count("avaliados")} ${count("avaliados") === 1 ? "avaliado" : "avaliados"}`, "", { hero: wishMode ? heroOf(["O último da minha lista", mine.map(([e]) => e).sort(byDate("updated_at"))]) : heroOf(["Meu mais jogado", mostPlayed(all.map(([e]) => e).filter((e) => !WISH.includes(e.status)))]) })}
    ${tabBar([{ l: "Biblioteca", ic: "library", n: libN, on: !wishMode, href: "#/meus" }, { l: "Lista de desejos", ic: "heart", n: wishN, on: wishMode, href: "#/meus/desejos" }])}
    ${!wishMode && noDate.length ? `<p class="note warn">${icon("calendar")} ${noDate.length} ${noDate.length === 1 ? "jogo zerado está" : "jogos zerados estão"} sem a data "Zerei em" e não ${noDate.length === 1 ? "conta" : "contam"} nas metas e retrospectivas. <a href="#/meus/semdata" class="linkbtn">Ver quais</a></p>` : ""}
    <div class="dbar"><div class="chips">${chipsList.map(([k, l]) => `<a href="#/meus/${k}" class="chip ${cur === k ? "on" : ""}">${k && STATUS[k] ? `<i class="dot st-${k}"></i>` : ""}${l}</a>`).join("")}${status === "semdata" ? `<a href="#/meus/semdata" class="chip on">Zerados sem data (${noDate.length})</a>` : ""}</div>
    <div class="toolbar"><div class="search sm"><span class="search-i">${icon("search")}</span><input id="q" type="search" placeholder="Buscar nos meus jogos…" value="${esc(ui.q)}" data-input="q"></div>
      <select data-change="genre" aria-label="Gênero"><option value="">Todos os gêneros</option>${genres.map((g) => `<option ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
      <select data-change="sort" aria-label="Ordenar">${[["nota", "Maior nota"], ["horas", "Mais horas"], ["recente", "Mais recentes"], ["nome", "Nome (A–Z)"]].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    ${list.length ? `<div class="cgrid">${list.slice(0, ui.libLimit).map(([e, g]) => coverCard(g, { status: e.status, value: e.rating, plat: isPlat(e), sub: (e.status === "zerado" && !e.finished_on ? `<button class="linkbtn" data-action="rate" data-id="${g.id}">${icon("calendar")} pôr data</button>` : [e.hours ? `${hrs(e.hours)}` : "", isRated(e) || e.status ? "" : "sem nota"].filter(Boolean).join(" · ")) || esc(year(g)) })).join("")}</div>
      ${list.length > ui.libLimit ? `<div class="more"><button class="btn" data-action="lib-more">Mostrar mais (${list.length - ui.libLimit})</button></div>` : ""}`
      : mine.length ? empty("Nenhum jogo com esses filtros.") : (wishMode ? empty("Sua lista de desejos está vazia. Na página de um jogo, use Quero jogar ou Quero comprar.") : empty("Sua biblioteca está vazia.", steamCta()))}`;
}

// Estatísticas: "Geral" (todos os anos) ou um ano específico
const statsYearSelect = () => `<select data-change="statsYear" aria-label="Período"><option value="">Todos os anos</option>${yearsWithData().map((x) => `<option ${x === ui.statsYear ? "selected" : ""}>${x}</option>`).join("")}</select>`;
const inStatsYear = (e, Y) => !Y || entryYear(e) === Y || inYear(e.started_on, Y) || (isPlat(e) && inYear(e.platinum_on, Y));
// jogos zerados em cada ano (para a visão geral)
function yearBars(entries) {
  const c = {}; entries.filter((e) => e.status === "zerado" && zDate(e)).forEach((e) => { const k = zDate(e).slice(0, 4); c[k] = (c[k] || 0) + 1; });
  if (!Object.keys(c).length) return empty("Nenhum jogo zerado ainda.");
  // sempre pelo menos 5 anos seguidos até o atual, para uma barra sozinha não ocupar o gráfico todo
  const now = new Date().getFullYear(), from = Math.min(now - 4, ...Object.keys(c).map(Number)), ys = [];
  if (now - from > 11) ys.push(...Object.keys(c).sort()); else for (let y = from; y <= now; y++) ys.push(String(y));
  ys.forEach((k) => (c[k] ||= 0));
  const max = Math.max(...Object.values(c), 1);
  return `<div class="mbars yb" style="grid-template-columns:repeat(${Math.max(ys.length, 4)}, minmax(0, 1fr))">${ys.map((k) => `<div class="mb" title="${k}: ${c[k]}"><span>${c[k]}</span><i style="height:${(c[k] / max) * 100}%"></i><small>${k}</small></div>`).join("")}</div>`;
}
// gráfico de atividade: últimos meses (geral) ou os 12 meses do ano escolhido
function statsActChart(entries, Y) {
  if (!Y) return actChart(entries, +ui.range || 12, true);
  const months = Array.from({ length: 12 }, (_, i) => `${Y}-${String(i + 1).padStart(2, "0")}`);
  return lineChart(activitySeries(entries, months), months.map((m) => monthLabel(m)), { wide: window.innerWidth > 720, emptyMsg: `Nenhum registro em ${Y}.` });
}
// gráficos de uma pessoa (aba Estatísticas do painel)
function viewMyStats(me) {
  const isMe = me.id === S.me.id, nm = esc(me.name), tt = (eu, outro) => (isMe ? eu : outro), Y = ui.statsYear, all = entriesBy(me.id), es = all.filter((e) => inStatsYear(e, Y));
  const rs = es.filter(isRated), played = es.filter(isPlayed), gh = genreHours(played);
  const pl = trophiesOf(me.id).filter((t) => !Y || inYear(t.on, Y)).sort(rarer);
  setTimeout(() => needTaste([me.id], { extra: realGames(me.id).filter((l) => (l.playtime || 0) < 120).slice(0, 80).map((l) => ({ g: steamGame(l.appid), appid: l.appid, name: l.name })) }).then(() => { if (!libReady.has(me.id)) { libReady.add(me.id); redrawTaste(); } }), 0);
  return `
    <div class="grid g-3">
      ${card(tt("Meus gêneros", "Gêneros"), gh.length ? donut(gh, "horas") : donut(genreCount(played)), { ico: "grid" })}
      ${Y ? card(`Jogos zerados em ${Y}`, monthBars(all, Y), { ico: "calendar" }) : card("Jogos zerados por ano", yearBars(all), { ico: "calendar" })}
      ${rs.some((e) => e.platform) ? card(tt("Onde eu jogo", `Onde ${nm} joga`), platformBars(rs), { ico: "pad" }) : ""}
    </div>
    ${card(`${tt("Minha atividade", "Atividade")}${Y ? ` em ${Y}` : ""}`, statsActChart(all, Y), { ico: "chart", extra: `${actSelect()}${Y ? "" : rangePills()}` })}
    ${card(tt("Como eu avalio", `Como ${nm} avalia`), ratingProfile(rs), { ico: "star" })}
    ${versusCritic(rs, me)}
    ${Y ? "" : libraryNumbers(me.id)}
    ${pl.length ? `<section class="psec"><header class="psec-h"><h2>${tt("Minhas platinas", "Platinas")}${Y ? ` de ${Y}` : ""}</h2>${isMe ? `<a href="#/me" class="card-link" data-action="prof-tab" data-k="plat">Minha estante ${icon("chev")}</a>` : `<a href="#/platinas" class="card-link">Ver a estante ${icon("chev")}</a>`}</header>${tierRow(pl)}${trophyShelf(pl.slice(0, 6), { n: Math.min(6, pl.length) })}</section>` : ""}`;
}
const yearSelect = () => `<select data-change="year" aria-label="Ano">${yearsWithData().map((x) => `<option ${x === ui.year ? "selected" : ""}>${x}</option>`).join("")}</select>`;
const rangePills = () => `<div class="pills">${[["6", "6 meses"], ["12", "1 ano"], ["24", "2 anos"]].map(([k, l]) => `<button class="${ui.range === k ? "on" : ""}" data-action="range" data-k="${k}">${l}</button>`).join("")}</div>`;

// retrospectiva INDIVIDUAL
function memberBanner(m) {
  if (safeImg(m.cover_url)) return safeImg(m.cover_url);
  const chosen = gameById(m.banner_game);
  if (chosen) return artUrl(chosen);
  const best = ratedBy(m.id).sort((a, b) => b.rating - a.rating).map((e) => gameById(e.game_id)).find((g) => artUrl(g));
  if (best) return artUrl(best);
  const top = libOf(m.id).slice().sort((a, b) => b.playtime - a.playtime)[0];
  return top ? steamImg(top.appid, "library_hero") : "";
}

/* ============================ GRUPO (só jogos avaliados) ============================ */
const groupZerados = (y) => ratedEntries().filter((e) => e.status === "zerado" && (!y || inYear(zDate(e), y)));
const topGames = (n = 10) => groupGames().sort((a, b) => rankScore(b.id) - rankScore(a.id) || ratedOf(b.id).length - ratedOf(a.id).length).slice(0, n);
const votesText = (gid, key = "rating") => { const r = ratedOf(gid).filter((e) => e[key] != null); return groupWho() ? (r[0]?.status ? STATUS[r[0].status].label : "nota de " + esc(member(groupWho()).name)) : S.members.length > 1 && r.length === S.members.length ? "todo mundo avaliou" : `${r.length} de ${S.members.length} ${r.length === 1 ? "avaliou" : "avaliaram"}`; };
function rankRow(g, i, { value, sub } = {}) {
  const v = value ?? shownAvg(g.id);
  return `<a href="#/jogo/${g.id}" class="rrow"><span class="pos p${i + 1}">${i + 1}</span>${cover(g, "c-xs", { link: false })}<span class="row-t"><b>${esc(g.title)}</b><small>${sub ?? votesText(g.id)}</small></span>${score(v)}</a>`;
}
const help = (q, text) => `<details class="help"><summary>${icon("help")} ${q}</summary><p>${text}</p></details>`;
// escolher pessoa nas telas do grupo
function whoFilter() {
  const w = groupWho();
  return `<div class="whof"><span class="label">Ver dados de</span><div class="chips">
    <button class="chip ${!w ? "on" : ""}" data-action="who" data-id="" title="Grupo todo" aria-label="Grupo todo">${icon("users")}<span class="w-n">Grupo todo</span></button>
    ${S.members.map((m) => `<button class="chip ${w === m.id ? "on" : ""}" data-action="who" data-id="${m.id}" title="${esc(m.name)}" aria-label="${esc(m.name)}">${avatar(m, "xs")}<span class="w-n">${esc(m.id === S.me.id ? "Eu" : m.name)}</span></button>`).join("")}</div></div>`;
}
// título que muda conforme o filtro: grupo / eu / outra pessoa
const lbl = (grupo, eu, outro) => { const w = groupWho(); return !w ? grupo : w === S.me.id ? eu : outro(esc(member(w).name)); };
const whoSub = (txt) => (groupWho() ? `Mostrando só as avaliações de <b>${esc(member(groupWho()).name)}</b>.` : txt);

// jogos que algum amigo avaliou e eu não: primeiro os que joguei, depois os que ainda não joguei
function missingMine(w = "") {
  const from = w && w !== S.me.id ? w : "";
  return S.games.map((g) => {
    const mine = myEntry(g.id); if (mine && isRated(mine)) return null;
    const by = ratedOf(g.id).filter((e) => e.user_id !== S.me.id && (!from || e.user_id === from)); if (!by.length) return null;
    const wish = !!mine && WISH.includes(mine.status), h = Math.max(wish ? 0 : +mine?.hours || 0, (libGame(S.me.id, steamId(g))?.playtime || 0) / 60);
    return { g, by, h, wish, played: h >= 1 || (!!mine && !wish && PLAYED.includes(mine.status)), n: avg(by.map((e) => +e.rating)) };
  }).filter(Boolean).sort((a, b) => b.played - a.played || (a.played ? b.h - a.h : b.n - a.n));
}
const gaveTxt = (x) => (x.by.length === 1 ? `${esc(member(x.by[0].user_id).name)} deu ${fmt(+x.by[0].rating)}` : `${x.by.length} amigos, média ${fmt(x.n)}`);
function missingCard(w) {
  const l = missingMine(w), did = l.filter((x) => x.played).slice(0, 5), not = l.filter((x) => !x.played).slice(0, Math.max(did.length ? 1 : 0, 5 - did.length - (did.length ? 1 : 0)));
  const row = (x) => `<div class="row miss"><a href="#/jogo/${x.g.id}">${cover(x.g, "c-xs", { link: false })}<span class="row-t"><b>${esc(x.g.title)}</b><small>${gaveTxt(x)}${x.h >= 1 ? ` · você jogou ${hrs(x.h)}` : ""}</small></span></a>${x.played ? `<button class="btn sm primary" data-action="rate" data-id="${x.g.id}">Avaliar</button>` : x.wish ? `<span class="pill st-${myEntry(x.g.id).status}">${STATUS[myEntry(x.g.id).status].label}</span>` : `<button class="btn sm" data-action="want" data-id="${x.g.id}" data-s="quero">Quero jogar</button>`}</div>`;
  if (!l.length) return card("Falta a sua nota", empty(S.members.length > 1 && ratedEntries().some((e) => e.user_id !== S.me.id) ? "Tudo em dia: você avaliou todos os jogos que a galera avaliou." : "Quando um amigo avaliar um jogo, ele aparece aqui para você dar a sua nota."), { ico: "star" });
  return card(did.length ? "Falta a sua nota" : "A galera avaliou, você ainda não jogou", `<div class="rows">${(did.length ? did : not).map(row).join("")}</div>${did.length && not.length ? `<h3 class="miss-h">Você ainda não jogou</h3><div class="rows">${not.map(row).join("")}</div>` : ""}`, { ico: "star" });
}

function viewGroupDash(stats = false) {
  const Y = stats ? ui.statsYear : "", per = Y ? ` em ${Y}` : "", rs = ratedEntries().filter((e) => !Y || entryYear(e) === Y), zer = groupZerados(Y).length, nG = new Set(rs.map((e) => e.game_id)).size;
  const gg = groupGames(), top = topGames(3);
  const both = gg.filter((g) => ratedOf(g.id).length > 1).sort((a, b) => spread(b.id) - spread(a.id)), treta = both.find((g) => spread(g.id) >= 2);
  const agree = both.filter((g) => g !== treta && spread(g.id) <= 1).sort((a, b) => ratedOf(b.id).length - ratedOf(a.id).length || shownAvg(b.id) - shownAvg(a.id))[0];
  const news = ratedEntries().filter((e) => gameById(e.game_id)).sort(byDate("updated_at")), rev = news.find((e) => (e.review || "").trim()), evs = eventItems().sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, 4);
  const aim = S.games.map((g) => ({ g, es: entriesOf(g.id).filter((e) => wants(e) && whoOk(e)) })).filter((x) => x.es.length).sort((a, b) => b.es.length - a.es.length || String(b.es[0].updated_at).localeCompare(String(a.es[0].updated_at)));
  const heroG = top[0], w = groupWho();
  const crownsNow = specialWinners(), gGoals = (S.goals || []).filter((q) => q.scope === "grupo" && goalStatus(q) === "ativa").sort((a, b) => String(a.end_on).localeCompare(String(b.end_on)));
  // um cartão por pessoa: o que está jogando e a última coisa que avaliou
  const people = S.members.filter((m) => !w || m.id === w).map((m) => ({ m, x: nowList(m.id)[0], last: ratedBy(m.id).slice().sort(byDate("updated_at"))[0] })).sort((a, b) => (!!b.x?.live - !!a.x?.live) || (!!b.x - !!a.x));
  const pcard = ({ m, x, last }) => { const lg = last && gameById(last.game_id);
    return `<article class="now-c" style="--pc:${safeColor(m.color)};${x ? bgVar((x.g && artUrl(x.g)) || (x.appid ? steamImg(x.appid, "library_hero") : "")) : bgVar(memberBanner(m))}">
      <a href="#/membro/${m.id}" class="now-m">${avatar(m, "md")}<span><b>${esc(m.name)}</b><small>${crownsNow.filter((c) => c.m.id === m.id).map((c) => esc(c.title)).slice(0, 2).join(" · ") || "sem coroas no momento"}</small></span>${levelBadge(m.id, true)}</a>
      <div class="now-g">${x ? nowCover(x, "c-sm") : ""}<span><small>${x ? (x.live ? `<span class="live">● Jogando agora</span>` : x.steam ? "Jogou há pouco" : "Está jogando") : "Sem jogo no momento"}</small>${x ? (x.g ? `<a href="#/jogo/${x.g.id}"><b>${esc(x.name)}</b></a>` : `<b>${esc(x.name)}</b>`) : ""}${x && !x.live && x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span></div>
      ${lg ? `<a href="#/jogo/${lg.id}" class="now-l"><span><small>Última nota</small>${esc(lg.title)}</span>${score(+last.rating)}</a>` : `<span class="now-l muted">Ainda não avaliou jogos</span>`}</article>`; };
  return `
    ${heroG ? spotlight(heroG, { kicker: w ? `Nº 1 de ${esc(member(w).name)}` : "Nº 1 do grupo", info: `<span class="spot-n ${scoreClass(shownAvg(heroG.id))}">${fmt(shownAvg(heroG.id))}</span>${votesText(heroG.id)}`, actions: `<a class="btn primary" href="#/jogo/${heroG.id}">Ver jogo</a><a class="btn" href="#/rankings">Ranking completo</a>`,
      side: top.length > 1 ? `<div class="spot-s"><small>Logo atrás</small><div>${top.slice(1).map((g, k) => cover(g, "", { inner: `<span class="pd-n r${k + 2}">${k + 2}</span><span class="cv-score">★ ${fmt(shownAvg(g.id))}</span>` })).join("")}</div></div>` : "" }) : pageHead("grupo", esc(CONFIG.groupName), "Avaliem jogos para o painel ganhar vida.")}
    ${w || stats ? "" : retroCall("grupo")}
    ${dashTabs(stats, "grupo", "stats")}
    <div class="dbar">${whoFilter()}${stats ? statsYearSelect() : ""}</div>
    ${w ? personStrip(member(w), Y) : strip([[rs.length, `${rs.length === 1 ? "avaliação" : "avaliações"}${per}`], [nG, nG === 1 ? "jogo avaliado" : "jogos avaliados"], [zer, `${zer === 1 ? "zerado" : "zerados"}${per}`], [fmtH(sum(rs.map((e) => +e.hours || 0))), "horas nesses jogos"], [rs.length ? fmt(avg(rs.map((e) => +e.rating))) : "–", "nota média", "gold"]])}
    ${stats ? (w ? viewMyStats(member(w)) : viewGroupStats()) : `
    <div class="now-grid n${people.length}" style="--n:${people.length}">${people.map(pcard).join("")}</div>
    ${news.length ? card("Últimas notas", `<div class="cgrid six">${news.slice(0, 6).map((e) => coverCard(gameById(e.game_id), { value: e.rating, plat: isPlat(e), sub: `${avatar(member(e.user_id), "xs")} ${ago(e.updated_at)}` })).join("")}</div>`, { ico: "star", link: "#/feed", linkText: "Ver o feed" }) : ""}
    <div class="grid g-2">
      ${missingCard(w)}
      ${card("Coroas do grupo", `<div class="rows">${Object.keys(CROWN_INFO).map((t) => { const c = crownsNow.find((x) => x.title === t); return c ? `<a href="#/membro/${c.m.id}" class="row">${avatar(c.m, "sm")}<span class="row-t"><b>${esc(t)}</b><small>${esc(c.m.name)} · ${esc(c.desc)}</small></span></a>` : `<div class="row free"><span class="av-free">${em("👑")}</span><span class="row-t"><b>${esc(t)}</b><small>sem dono · fica com ${esc(CROWN_INFO[t].replace(/ no grupo/, ""))}</small></span></div>`; }).join("")}</div>`, { ico: "trophy", link: "#/desafios", linkText: "Ver todas" })}
    </div>
    ${aim.length > 4 ? card(lbl("Na mira do grupo", "Na minha mira", (n) => `Na mira de ${n}`), `<div class="cgrid six">${aim.slice(0, 6).map(({ g, es }) => `<article class="ccard">${cover(g)}<a href="#/jogo/${g.id}" class="cc-t">${esc(g.title)}</a><span class="cc-s">${es.map((e) => avatar(member(e.user_id), "xs")).join("")} ${es.length > 1 ? `${es.length} querem` : es[0].status === "comprar" ? "quer comprar" : "quer jogar"}</span></article>`).join("")}</div>`, { ico: "cart", link: "#/desejos", linkText: "Ver a lista" }) : ""}
    ${rev ? (() => { const g = gameById(rev.game_id), m = member(rev.user_id); return `<section class="quote" style="${bgVar(heroArt(g) || artUrl(g))}"><div class="quote-in"><span class="kicker">Última review</span>${reviewHtml(rev, 320, "blockquote")}<footer>${avatar(m, "md")}<span><b>${memberLink(m)}</b><small>sobre <a href="#/jogo/${g.id}">${esc(g.title)}</a> · ${ago(rev.updated_at)}</small></span>${score(+rev.rating, "lg")}</footer></div></section>`; })() : ""}
    <div class="grid halves">
      ${aim.length && aim.length < 5 ? card(lbl("Na mira do grupo", "Na minha mira", (n) => `Na mira de ${n}`), `<div class="rows">${aim.map(({ g, es }) => `<a href="#/jogo/${g.id}" class="row">${cover(g, "c-xs", { link: false })}<span class="row-t"><b>${esc(g.title)}</b><small>${es.map((e) => `${esc(member(e.user_id).name)} quer ${e.status === "comprar" ? "comprar" : "jogar"}`).join(" · ")}</small></span></a>`).join("")}</div>`, { ico: "cart", link: "#/desejos", linkText: "Ver a lista" }) : ""}
      ${w ? "" : card("Metas do grupo", gGoals.length ? `<div class="goals2">${gGoals.slice(0, 4).map((q) => goalCard(q, true)).join("")}</div>` : empty("Nenhuma meta do grupo ativa. Que tal desafiar a galera?", `<button class="btn primary" data-action="goal-new" data-scope="grupo">${icon("plus")} Criar meta do grupo</button>`), { ico: "users", link: "#/metas/grupo", linkText: "Todas", extra: !gGoals.length ? "" : `<button class="btn sm" data-action="goal-new" data-scope="grupo">${icon("plus")} Nova</button>` })}
      ${evs.length ? card("Conquistas recentes", `<div class="rows">${evs.map(({ ev }) => { const { m, txt, ico } = eventInfo(ev); return `<div class="row evr">${ico}<span class="row-t"><span>${memberLink(m)} ${txt}</span><small>${ago(ev.created_at)}</small></span></div>`; }).join("")}</div>`, { ico: "medal", link: "#/desafios", linkText: "Ver todas" }) : ""}
      ${w ? "" : [[treta, "Maior treta", "spark"], [agree, "Aqui a galera concorda", "heart"]].filter(([g]) => g).map(([g, t, ic]) => card(t, `<a href="#/jogo/${g.id}" class="feature">${cover(g, "c-sm", { link: false })}<div><b class="feat-t">${esc(g.title)}</b><span class="muted small">${spread(g.id) ? `notas de ${fmt(Math.min(...ratedOf(g.id).map((e) => +e.rating)))} a ${fmt(Math.max(...ratedOf(g.id).map((e) => +e.rating)))}` : "a mesma nota de todos"}</span><span class="av-row">${ratedOf(g.id).map((e) => `<span class="avs">${avatar(member(e.user_id), "xs")}${score(+e.rating)}</span>`).join("")}</span></div></a>`, { ico: ic })).join("")}
    </div>`}`;
}

/* ---------- feed (só avaliações e reviews) ---------- */
const entryKey = (e) => `${e.game_id}|${e.user_id}`;
const reactionsOf = (e) => S.entry_reactions.filter((r) => r.game_id === e.game_id && r.entry_user === e.user_id);
const feedCommentsOf = (e) => S.entry_comments.filter((c) => c.game_id === e.game_id && c.entry_user === e.user_id).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const FEED_TABS = [["", "Tudo", "feed"], ["zerado", "Zerados", "flag"], ["plat", "Platinas", "trophy"], ["eventos", "Conquistas", "medal"], ["review", "Reviews", "chat"], ["10", "Notas altas", "star"]];
const feedEntries = () => S.entries.filter((e) => (isRated(e) || (e.review || "").trim() || isPlat(e)) && whoOk(e));
// "passou da metade das conquistas de um jogo que um amigo platinou"
function halfItems() {
  return S.steam_achievements.filter((a) => a.half_at && achPct(a) >= 0.5 && achPct(a) < 1 && whoOk(a)).map((a) => {
    const g = steamGame(a.appid); if (!g) return null;
    const plats = entriesOf(g.id).filter((e) => isPlat(e) && e.user_id !== a.user_id);
    return plats.length ? { t: a.half_at, a, g, by: plats.map((e) => member(e.user_id)) } : null;
  }).filter(Boolean);
}
function halfPost({ a, g, by }) {
  const m = member(a.user_id);
  return `<article class="post mini"><header class="post-h">${avatar(m, "md")}<p>${memberLink(m)} passou da metade das conquistas de <a href="#/jogo/${g.id}">${esc(g.title)}</a>, que ${by.map((x) => esc(x.name)).join(" e ")} ${by.length > 1 ? "platinaram" : "platinou"}<small>${ago(a.half_at)}</small></p>${cover(g, "c-xs")}</header>
    <div class="ach-line"><span class="meter"><i style="width:${achPct(a) * 100}%"></i></span><b>${a.unlocked}/${a.total}</b><small>${Math.round(achPct(a) * 100)}%</small></div></article>`;
}
function headline(e, g) {
  const t = `<a href="#/jogo/${g.id}">${esc(g.title)}</a>`;
  if (isPlat(e)) return `platinou ${t}`;
  if (e.status === "zerado") return `zerou e avaliou ${t}`;
  if ((e.review || "").trim()) return `escreveu uma review de ${t}`;
  return `avaliou ${t}`;
}
function reactionBar(e) {
  const rx = reactionsOf(e), cmts = feedCommentsOf(e).length;
  const groups = REACTIONS.map((emo) => [emo, rx.filter((r) => r.emoji === emo)]).filter(([, l]) => l.length);
  const open = ui.reactPick === entryKey(e);
  return `<footer class="post-f">
    ${groups.map(([emo, l]) => `<button class="rx ${l.some((r) => r.user_id === S.me.id) ? "on" : ""}" data-action="react" data-g="${e.game_id}" data-u="${e.user_id}" data-e="${emo}" title="${l.map((r) => esc(member(r.user_id).name)).join(", ")}">${emo}<span>${l.length}</span></button>`).join("")}
    <span class="rx-wrap"><button class="rx" data-action="react-pick" data-k="${entryKey(e)}" aria-label="Reagir">${groups.length ? icon("smile") : `${icon("smile")} Reagir`}</button>${open ? `<span class="rx-pick">${REACTIONS.map((emo) => `<button data-action="react" data-g="${e.game_id}" data-u="${e.user_id}" data-e="${emo}">${emo}</button>`).join("")}</span>` : ""}</span>
    <button class="rx" data-action="thread" data-k="${entryKey(e)}">${icon("chat")}<span>${cmts ? cmts : "Comentar"}</span></button>
    <button class="rx end" data-action="share" data-g="${e.game_id}" data-u="${e.user_id}" aria-label="Copiar">${icon("share")}</button>
  </footer>`;
}
function feedPost(e) {
  const g = gameById(e.game_id), m = member(e.user_id);
  if (!g) return "";
  const cmts = feedCommentsOf(e), open = ui.openThreads.has(entryKey(e)), rev = (e.review || "").trim();
  const shown = open ? cmts : cmts.slice(-2);
  return `<article class="post ${isPlat(e) ? "pt-post" : ""}" id="post-${e.game_id}-${e.user_id}">
    <header class="post-h">${avatar(m, "md")}<p>${memberLink(m)} ${headline(e, g)}<small>${ago(e.updated_at)}</small></p></header>
    ${isPlat(e) ? platStrip(e) : ""}
    <div class="post-b">
      ${cover(g, "c-post")}
      <div class="post-m">
        <a href="#/jogo/${g.id}" class="post-t">${esc(g.title)}</a>
        <span class="muted small">${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</span>
        ${isRated(e) ? `<div class="post-s">${score(+e.rating, "lg")}<div class="post-q"><b>${QUAL(Math.round(+e.rating))}</b><span class="cats">${catChips(e)}</span></div></div>` : ""}
        ${rev ? reviewHtml(e, 320, "p", "post-r") : ""}
        <span class="post-meta">${[e.status ? pill(e.status) : "", e.platform ? `<span>${icon("pad")} ${esc(e.platform)}</span>` : "", e.hours ? `<span>${icon("clock")} ${hrs(e.hours)}</span>` : "", e.finished_on ? `<span>${icon("calendar")} ${fmtDate(e.finished_on)}</span>` : ""].filter(Boolean).join("")}</span>
      </div>
    </div>
    ${reactionBar(e)}
    ${open || cmts.length ? `<div class="thread">${!open && cmts.length > shown.length ? `<button class="linkbtn" data-action="thread" data-k="${entryKey(e)}">Ver todos os ${cmts.length} comentários</button>` : ""}${shown.map((c) => `<div class="cmt">${avatar(member(c.user_id), "xs")}<p>${memberLink(member(c.user_id))} <small>${ago(c.created_at)}</small><span>${esc(c.body)}</span></p>${c.user_id === S.me.id ? `<button class="ibtn sm" title="Apagar" data-action="delete-feed-comment" data-id="${c.id}">${icon("x")}</button>` : ""}</div>`).join("")}
      <form data-form="feed-comment" data-g="${e.game_id}" data-u="${e.user_id}" class="cmt-form"><input name="body" maxlength="1000" required placeholder="Escreva um comentário…" aria-label="Comentário"><button class="btn primary sm">Enviar</button></form></div>` : ""}
  </article>`;
}
// a avaliação mais nova do grupo (ou de quem está no filtro)
function lastRated() {
  const e = ratedEntries().filter((x) => gameById(x.game_id)).sort(byDate("updated_at")).find((x) => artUrl(gameById(x.game_id)));
  return e ? heroOf([`Última nota de ${esc(member(e.user_id).name)}`, [e]]) : null;
}
function viewFeed() {
  const f = ui.feedTab;
  const match = (e) => !f || (f === "review" ? (e.review || "").trim() : f === "10" ? +e.rating >= 9 : f === "plat" ? isPlat(e) : e.status === f);
  const all = [...(f === "eventos" ? [] : feedEntries().filter(match).map((e) => ({ t: e.updated_at, e }))), ...(!f || f === "plat" ? halfItems() : []), ...(!f || f === "eventos" ? eventItems() : [])].sort((a, b) => String(b.t).localeCompare(String(a.t))), posts = all.slice(0, ui.feedLimit);
  const top = topGames(5);
  const week = feedEntries().filter((e) => Date.now() - new Date(e.updated_at) < 7 * 864e5);
  return `${pageHead("grupo", "Feed", whoSub("Avaliações e reviews da galera."), "", { hero: lastRated() })}
    ${tabBar(FEED_TABS.map(([k, l, ic]) => ({ l, ic, on: f === k, at: `data-action="feed-tab" data-k="${k}"` })))}
    <div class="dbar">${whoFilter()}</div>
    <div class="split">
      <div class="split-main">
        <div class="posts">${posts.map((x) => (x.e ? feedPost(x.e) : x.ev ? eventPost(x.ev) : halfPost(x))).join("") || empty("O feed está quieto. Quando alguém avaliar um jogo, aparece aqui.", `<a class="btn primary" href="#/meus/zerado">${icon("star")} Avaliar meus jogos</a>`)}</div>
        ${all.length > posts.length ? `<div class="more"><button class="btn" data-action="feed-more">Ver mais</button></div>` : ""}
      </div>
      <aside class="split-side">
        ${card("Esta semana", tiles([["star", week.length, "avaliações"], ["chat", week.filter((e) => (e.review || "").trim()).length, "reviews"]]), { cls: "compact" })}
        ${card(lbl("Top do grupo", "Meu top", (n) => `Top de ${n}`), top.length ? `<div class="rows">${top.map((g, i) => rankRow(g, i)).join("")}</div>` : empty("Sem notas ainda."), { ico: "trophy", link: "#/rankings", linkText: "Ranking", cls: "compact" })}
      </aside>
    </div>`;
}

/* ---------- jogos do grupo (só avaliados) ---------- */
function viewGroupGames() {
  const q = ui.q.trim().toLowerCase();
  const gg = groupGames();
  let list = gg.filter((g) => (!q || g.title.toLowerCase().includes(q)) && (!ui.genre || genresOf(g).includes(ui.genre)));
  const sorters = { nota: (a, b) => rankScore(b.id) - rankScore(a.id), votos: (a, b) => ratedOf(b.id).length - ratedOf(a.id).length || gameAvg(b.id) - gameAvg(a.id), recente: (a, b) => String(ratedOf(b.id).map((e) => e.updated_at).sort().at(-1)).localeCompare(String(ratedOf(a.id).map((e) => e.updated_at).sort().at(-1))), nome: (a, b) => a.title.localeCompare(b.title, "pt-BR"), treta: (a, b) => spread(b.id) - spread(a.id), combina: (a, b) => (fit({ g: b }, [S.me.id])?.pct || 0) - (fit({ g: a }, [S.me.id])?.pct || 0) };
  list.sort(sorters[ui.sort] || sorters.nota);
  const genres = [...new Set(gg.flatMap(genresOf))].sort();
  return `${pageHead("grupo", lbl("Jogos do grupo", "Meus jogos avaliados", (n) => `Jogos avaliados por ${n}`), whoSub(`${gg.length} ${gg.length === 1 ? "jogo avaliado" : "jogos avaliados"} por alguém do grupo`), "", { hero: heroOf([lbl("O mais jogado do grupo", "Meu mais jogado", (n) => `O mais jogado de ${n}`), mostPlayed(ratedEntries())]) })}
    <div class="dbar">${whoFilter()}<div class="toolbar"><div class="search sm"><span class="search-i">${icon("search")}</span><input id="q" type="search" placeholder="${lbl("Buscar nos jogos do grupo…", "Buscar nos meus jogos avaliados…", (n) => `Buscar nos jogos de ${n}…`)}" value="${esc(ui.q)}" data-input="q"></div>
      <select data-change="genre" aria-label="Gênero"><option value="">Todos os gêneros</option>${genres.map((g) => `<option ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>
      <select data-change="sort" aria-label="Ordenar">${[["nota", "Ranking do grupo"], ["votos", "Mais avaliados"], ["recente", "Avaliados recentemente"], ["treta", "Mais polêmicos"], ["combina", "Combina comigo"], ["nome", "Nome (A–Z)"]].map(([k, l]) => `<option value="${k}" ${ui.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    ${list.length ? `<div class="cgrid">${list.slice(0, ui.libLimit).map((g) => { const me = myEntry(g.id); return `<article class="ccard">${cover(g, "", { inner: `<span class="cv-score">★ ${fmt(gameAvg(g.id))}</span>` })}<a href="#/jogo/${g.id}" class="cc-t">${esc(g.title)}</a><span class="cc-s cc-avs">${ratedOf(g.id).slice(0, 5).map((e) => avatar(member(e.user_id), "xs")).join("")}${me && isRated(me) ? `<em>você: ${fmt(+me.rating)}</em>` : (() => { const f = fit({ g }, [S.me.id]); return f ? `<em title="Combina com você">${icon("thumb")} ${f.pct}%</em>` : ""; })()}</span></article>`; }).join("")}</div>
      ${list.length > ui.libLimit ? `<div class="more"><button class="btn" data-action="lib-more">Mostrar mais (${list.length - ui.libLimit})</button></div>` : ""}`
      : gg.length ? empty("Nenhum jogo com esses filtros.") : empty("Nenhum jogo avaliado ainda. Avalie um jogo e ele aparece aqui para todo mundo.", `<a class="btn primary" href="#/meus">${icon("star")} Avaliar meus jogos</a>`)}`;
}

/* ---------- rankings ---------- */
const RANK_TABS = [["jogos", "trophy", "Jogos"], ["categorias", "star", "Por categoria"], ["membros", "users", "Membros"], ["generos", "grid", "Gêneros"]];
const noteOf = (e, key) => (e && e[key] != null ? +e[key] : null);
const noteChip = (e, key) => `<span class="rk-nt" title="${esc(member(e.user_id).name)}: ${fmt(+e[key])}">${avatar(member(e.user_id), "xs")}<b class="${scoreClass(+e[key])}">${fmt(+e[key])}</b></span>`;
// pódio: o 1º com a arte grande, o 2º e o 3º ao lado
function rankPodium(list, key) {
  const it = (g, i) => { const es = ratedOf(g.id).filter((e) => e[key] != null);
    return `<a href="#/jogo/${g.id}" class="rk-p rk-p${i + 1}" style="${bgVar(heroArt(g) || artUrl(g))}"><span class="rk-n">${i + 1}</span>
      <div class="rk-pb">${cover(g, "", { link: false })}<div class="rk-pt"><b class="rk-ti">${esc(g.title)}</b><small>${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</small>${groupWho() ? "" : `<span class="rk-nts">${es.map((e) => noteChip(e, key)).join("")}</span>`}</div><span class="rk-sc ${scoreClass(shownAvg(g.id, key))}">${fmt(shownAvg(g.id, key))}</span></div></a>`; };
  return `<section class="rk-pod n${Math.min(list.length, 3)}">${list.slice(0, 3).map(it).join("")}</section>`;
}
// classificação: no grupo, uma coluna por pessoa; de uma pessoa só, uma coluna por critério
function rankTable(list, key, from = 3) {
  const w = groupWho(), rows = list.slice(from, from + ui.rankLimit); if (!rows.length) return "";
  const cols = w ? (key === "rating" ? CATS.map(([k, l, sh]) => ({ h: `<span title="${l}">${sh}</span>`, v: (g) => noteOf(ratedOf(g.id)[0], k) })) : []) : S.members.map((m) => ({ h: avatar(m, "sm"), v: (g) => noteOf(ratedOf(g.id).find((e) => e.user_id === m.id), key) }));
  const mc = key === "rating" && rows.some((g) => +g.metacritic);
  return `<section class="rk-t" style="--c:${cols.length};--mc:${mc ? "68px" : "0px"}"><header class="rk-r rk-h"><span>#</span><span>Jogo</span>${cols.map((c) => `<span class="rk-c">${c.h}</span>`).join("")}<span class="rk-m">${mc ? "Crítica" : ""}</span><span class="rk-f">${w ? "Nota" : "Média"}</span></header>
    ${rows.map((g, i) => `<a href="#/jogo/${g.id}" class="rk-r"><span class="rk-i">${from + i + 1}</span><span class="rk-g">${cover(g, "", { link: false })}<span><b>${esc(g.title)}</b><small>${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</small>${w ? "" : `<span class="rk-nts">${ratedOf(g.id).filter((e) => e[key] != null).map((e) => noteChip(e, key)).join("")}</span>`}</span></span>${cols.map((c) => { const v = c.v(g); return `<span class="rk-c ${v == null ? "no" : scoreClass(v)}">${v == null ? "–" : fmt(v)}</span>`; }).join("")}<span class="rk-m">${mc ? +g.metacritic || "–" : ""}</span><span class="rk-f">${score(shownAvg(g.id, key))}</span></a>`).join("")}
    ${list.length > from + ui.rankLimit ? `<div class="rk-more"><button class="btn" data-action="rank-more">Mostrar mais (${list.length - from - ui.rankLimit})</button></div>` : ""}</section>`;
}
const rankList = (key) => groupGames().filter((g) => (!ui.rankGenre || genresOf(g).includes(ui.rankGenre)) && rankScore(g.id, key) != null).sort((a, b) => rankScore(b.id, key) - rankScore(a.id, key) || ratedOf(b.id).length - ratedOf(a.id).length || a.title.localeCompare(b.title));
const rankFull = (key, how) => { const l = rankList(key); return l.length ? rankPodium(l, key) + (l.length > 3 ? how : "") + rankTable(l, key) : empty(ui.rankGenre ? `Nenhum jogo de ${esc(ui.rankGenre)} avaliado aqui.` : "Ninguém avaliou ainda. Avaliem jogos para montar o ranking.", ui.rankGenre ? "" : `<a class="btn primary" href="#/meus">${icon("star")} Avaliar meus jogos</a>`); };
// os seis critérios lado a lado, cada um com o seu campeão
function rankCats() {
  const cards = CATS.map(([k, l]) => { const list = rankList(k), g = list[0]; if (!g) return "";
    return `<section class="rk-k"><a href="#/jogo/${g.id}" class="rk-ka" style="${bgVar(heroArt(g) || artUrl(g))}"><span class="rk-kl">${l}</span><div>${cover(g, "", { link: false })}<span><small>Nº 1</small><b>${esc(g.title)}</b></span><span class="rk-sc ${scoreClass(shownAvg(g.id, k))}">${fmt(shownAvg(g.id, k))}</span></div></a>
      <div class="rows">${list.slice(1, 5).map((x, i) => rankRow(x, i + 1, { value: shownAvg(x.id, k), sub: votesText(x.id, k) })).join("")}</div><button class="rk-kb" data-action="rank-cat" data-k="${k}">Ranking completo ${icon("chev")}</button></section>`; }).join("");
  return cards ? `<div class="rk-ks">${cards}</div>` : empty("Ninguém deu nota por critério ainda.");
}
// disputa entre as pessoas em cada item
function rankMembers() {
  const by = Object.fromEntries(S.members.map((m) => [m.id, entriesBy(m.id).filter((e) => isRated(e) && yearOk(e) && (!ui.rankGenre || genresOf(gameById(e.game_id)).includes(ui.rankGenre)))]));
  const M = [["Jogos avaliados", "star", (r) => r.length], ["Zerados", "flag", (r) => r.filter((e) => e.status === "zerado").length], ["Horas jogadas", "clock", (r) => sum(r.map((e) => +e.hours || 0)), fmtH], ["Platinas", "trophy", (r) => r.filter(isPlat).length], ["Reviews escritas", "chat", (r) => r.filter((e) => (e.review || "").trim()).length], ["Nota média", "heart", (r) => avg(r.map((e) => +e.rating)) || 0, (v) => fmt(v), true]]
    .map(([l, ic, f, fm = (v) => v, taste]) => { const rows = S.members.map((m) => ({ m, v: f(by[m.id]) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v); return { l, ic, fm, taste, rows }; });
  const race = M.filter((x) => !x.taste && x.rows.length), lead = (id) => race.filter((x) => x.rows[0].v === x.rows.find((r) => r.m.id === id)?.v && x.rows.filter((r) => r.v === x.rows[0].v).length === 1).length;
  const ppl = S.members.map((m) => ({ m, n: lead(m.id), r: by[m.id] })).filter((x) => x.r.length).sort((a, b) => b.n - a.n || b.r.length - a.r.length); if (!ppl.length) return empty("Ninguém avaliou jogos neste filtro ainda.");
  return `<div class="rk-ppl" style="--n:${ppl.length}">${ppl.map(({ m, n, r }, i) => { const top = r.slice().sort((a, b) => b.rating - a.rating)[0], g = gameById(top?.game_id);
      return `<article class="rk-u" style="--pc:${safeColor(m.color)};${bgVar(memberBanner(m))}"><span class="rk-n">${i + 1}</span><a href="#/membro/${m.id}" class="rk-uh">${avatar(m, "lg")}<span><b>${esc(m.name)}</b><small>${n ? `lidera ${n} de ${race.length}` : "ainda não lidera nada"}</small></span>${levelBadge(m.id, true)}</a>${g ? `<a href="#/jogo/${g.id}" class="now-l"><span><small>Jogo favorito</small>${esc(g.title)}</span>${score(+top.rating)}</a>` : ""}</article>`; }).join("")}</div>
    <div class="rk-ms">${M.map(({ l, ic, fm, rows, taste }) => `<section class="rk-mc"><h2>${icon(ic)}${l}${taste ? `<small>quem dá as notas mais altas</small>` : ""}</h2>${rows.length ? rows.map((r) => `<a href="#/membro/${r.m.id}" class="rk-b ${r.v === rows[0].v ? "on" : ""}">${avatar(r.m, "sm")}<span class="rk-bt"><span><b>${esc(r.m.name)}</b><em>${fm(r.v)}</em></span><span class="rk-bar"><i style="width:${Math.max(3, (taste ? r.v / 10 : r.v / rows[0].v) * 100)}%;background:${safeColor(r.m.color)}"></i></span></span></a>`).join("") : `<p class="muted small">Ninguém ainda.</p>`}</section>`).join("")}</div>`;
}
// um cartão por gênero, com os melhores jogos; quem tem uma nota só fica depois
function rankGenres() {
  const by = {}; ratedEntries().forEach((e) => { const g = gameById(e.game_id); if (g) genresOf(g).forEach((k) => { (by[k] ||= []).push(+e.rating); }); });
  const list = Object.entries(by).map(([k, v]) => ({ k, v: avg(v), n: v.length })).sort((a, b) => (b.n > 1) - (a.n > 1) || b.v - a.v || b.n - a.n);
  if (!list.length) return empty("Sem avaliações ainda.");
  return `<div class="rk-gs">${list.map(({ k, v, n }, i) => { const gs = groupGames().filter((g) => genresOf(g).includes(k)).sort((a, b) => rankScore(b.id) - rankScore(a.id)), g = gs[0];
    return `<button class="rk-ge" data-action="rank-genre" data-k="${esc(k)}" style="${bgVar(heroArt(g) || artUrl(g))}"><span class="rk-n">${i + 1}</span><span class="rk-gt"><b>${esc(k)}</b><small>${gs.length} ${gs.length === 1 ? "jogo" : "jogos"} · ${n} ${n === 1 ? "nota" : "notas"}</small></span><span class="rk-sc ${scoreClass(v)}">${fmt(v)}</span><span class="rk-cv">${gs.slice(0, 4).map((x) => cover(x, "", { link: false, inner: `<span class="cv-score">★ ${fmt(shownAvg(x.id))}</span>` })).join("")}</span></button>`; }).join("")}</div>`;
}
function viewRankings() {
  const w = groupWho(), tab = (w && ui.rankTab === "membros") || !RANK_TABS.some(([k]) => k === ui.rankTab) ? "jogos" : ui.rankTab, cat = CATS.find(([k]) => k === ui.rankCat);
  const genres = [...new Set(ratedEntries().flatMap((e) => (gameById(e.game_id) ? genresOf(gameById(e.game_id)) : [])))].sort(); if (ui.rankGenre && !genres.includes(ui.rankGenre)) ui.rankGenre = "";
  const how = w || S.members.length < 2 || !(tab === "jogos" || tab === "categorias") ? "" : help("Como a posição é calculada?", `A nota é a média de quem avaliou. A posição também leva em conta quantos avaliaram: quem ainda não deu nota conta como ${RANK_PRIOR}, então um 9 de todo mundo fica na frente de um 9 de uma pessoa só.`);
  const body = tab === "jogos" ? rankFull("rating", how) : tab === "membros" ? rankMembers() : tab === "generos" ? rankGenres()
    : `<div class="chips">${[["", "Todas"], ...CATS].map(([k, l]) => `<button class="chip ${(cat?.[0] || "") === k ? "on" : ""}" data-action="rank-cat" data-k="${k}">${l}</button>`).join("")}</div>${cat ? rankFull(cat[0], how) : rankCats() + how}`;
  const yr = ui.rankYear, years = rankYears(S.entries.filter((e) => !w || e.user_id === w)), tabs = RANK_TABS.filter(([k]) => !w || k !== "membros");
  const title = `${w ? `Ranking de ${esc(member(w).name)}` : "Rankings"}${yr ? ` · ${yr}` : ""}`;
  const sub = `${w ? `Só as notas de <b>${esc(member(w).name)}</b>` : "Só com as notas que o grupo deu"}${yr ? `, em jogos zerados (ou avaliados) em ${yr}.` : "."}`;
  const top1 = lbl("Nº 1", "Meu nº 1", () => "Nº 1"), why1 = tab === "categorias" && cat ? `em ${cat[1]}` : tab === "jogos" && ui.rankGenre ? `em ${esc(ui.rankGenre)}` : yr ? `de ${yr}` : lbl("do grupo", "", (n) => `de ${n}`);
  return `${pageHead("grupo", title, sub, "", { hero: heroOf([`${top1} ${why1}`.trim(), byRank(tab === "categorias" && cat ? cat[0] : "rating").filter((g) => tab !== "jogos" || !ui.rankGenre || genresOf(g).includes(ui.rankGenre))]) })}
    ${tabBar(tabs.map(([k, ic, l]) => ({ l, ic, on: tab === k, at: `data-action="rank-tab" data-k="${k}"` })))}
    <div class="dbar">${whoFilter()}<div class="rk-fl">${tab === "generos" || !genres.length ? "" : `<select class="sel-sm" data-change="rankGenre" aria-label="Gênero"><option value="">Todos os gêneros</option>${genres.map((g) => `<option ${ui.rankGenre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select>`}${yearPick("rankYear", years)}</div></div>
    ${body}`;
}

/* ---------- estatísticas do grupo ---------- */
// gráficos do grupo todo (aba Estatísticas do painel)
function viewGroupStats() {
  const Y = ui.statsYear, rsAll = ratedEntries(), rs = rsAll.filter((e) => !Y || entryYear(e) === Y);
  const gh = genreHours(rs), per0 = Y ? ` em ${Y}` : "";
  const mine = (id) => ratedBy(id).filter((e) => !Y || entryYear(e) === Y);
  const per = S.members.map((m) => ({ m, n: mine(m.id).length, a: avg(mine(m.id).map((e) => +e.rating)), h: sum(mine(m.id).map((e) => +e.hours || 0)), z: ratedBy(m.id).filter((e) => e.status === "zerado" && (!Y || inYear(zDate(e), Y))).length }));
  return `
    <div class="grid g-3">
      ${card("Gêneros do grupo", gh.length ? donut(gh, "horas") : donut(genreCount(rs)), { ico: "grid" })}
      ${Y ? card(`Zerados pelo grupo em ${Y}`, monthBars(rsAll, Y), { ico: "calendar" }) : card("Zerados por ano", yearBars(rsAll), { ico: "calendar" })}
      ${rs.some((e) => e.platform) ? card("Onde o grupo joga", platformBars(rs), { ico: "pad" }) : ""}
    </div>
    ${card("Atividade do grupo", statsActChart(rsAll, Y), { ico: "chart", extra: `${actSelect()}${Y ? "" : rangePills()}` })}
    ${card("Como o grupo avalia", ratingProfile(rs), { ico: "star" })}
    ${card("Membro a membro", `<div class="table-wrap"><table class="table mm"><thead><tr><th>Membro</th><th>Avaliados</th><th>Nota média</th><th>Horas</th><th>Zerados${per0}</th></tr></thead><tbody>${per.map((p) => `<tr><td><a href="#/membro/${p.m.id}" class="tcell">${avatar(p.m, "xs")}${esc(p.m.name)}</a></td><td>${p.n}</td><td>${p.a != null ? score(p.a) : "–"}</td><td>${fmtH(p.h)}</td><td>${p.z}</td></tr>`).join("")}</tbody></table></div>`, { ico: "users" })}`;
}

/* ---------- quero comprar ---------- */
const wants = (e) => e.status === "quero" || e.status === "comprar";
const LIST_TABS = [["desejados", "Mais desejados", "flame"], ["combina", "Combina mais", "thumb"], ["minha", "Minha lista", "heart"], ["promo", "Em promoção", "cart"]];
function viewWishlist() {
  const tab = ui.listTab, N = S.members.length;
  let items = S.games.map((g) => ({ g, es: entriesOf(g.id).filter(wants) })).filter((x) => x.es.length)
    .filter((x) => tab !== "minha" || x.es.some((e) => e.user_id === S.me.id))
    .sort((a, b) => b.es.length - a.es.length || a.g.title.localeCompare(b.g.title));
  if (tab === "promo") { items.forEach((x) => priceTag(steamId(x.g))); items = items.filter((x) => priceCache[steamId(x.g)]?.p?.discount > 0); }
  const all = S.members.map((m) => m.id), fitOf = (g) => fit({ g }, all);
  if (tab === "combina") items = items.filter((x) => fitOf(x.g)).sort((a, b) => fitOf(b.g).pct - fitOf(a.g).pct);
  setTimeout(() => needTaste(all), 0);
  const hype = {}; items.forEach(({ g, es }) => genresOf(g).forEach((k) => { hype[k] = (hype[k] || 0) + es.length; }));
  const row = ({ g, es }) => {
    const mine = es.find((e) => e.user_id === S.me.id);
    return `<article class="wrow">${cover(g, "c-sm")}
      <div class="wrow-m"><a href="#/jogo/${g.id}" class="wrow-t">${esc(g.title)}</a>${fitPill(fitOf(g), S.members.length > 1 ? " combina com a gente" : " combina com você")}<span class="muted small">${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</span>
        <div class="meter"><i style="width:${(es.length / N) * 100}%"></i></div><span class="small">${es.length} de ${N} ${es.length === 1 ? "quer" : "querem"}${es.length === N && N > 1 ? " · <b class='gold-t'>todo mundo!</b>" : ""}</span>
        <span class="av-row">${es.map((e) => avatar(member(e.user_id), "xs")).join("")}</span></div>
      <div class="wrow-a">${priceTag(steamId(g))}${mine ? `<button class="btn sm" data-action="want" data-id="${g.id}" data-s="">${icon("check")} Na minha lista</button>` : `<button class="btn sm primary" data-action="want" data-id="${g.id}" data-s="comprar">${icon("plus")} Quero também</button>`}</div></article>`;
  };
  return `${pageHead("grupo", "Quero comprar", "A lista de desejos do grupo.", `<a class="btn" href="#/sorteio">${icon("dice")} Sortear o que jogar</a>`, { hero: heroOf([tab === "promo" ? "Em promoção agora" : tab === "combina" ? "O que mais combina com a gente" : items[0]?.es.length > 1 ? "O mais querido da lista" : "Da nossa lista", items.map((x) => x.g)]) })}
    ${tabBar(LIST_TABS.map(([k, l, ic]) => ({ l, ic, on: tab === k, at: `data-action="list-tab" data-k="${k}"` })))}
    <div class="split">
      <div class="split-main"><div class="wlist">${items.slice(0, ui.wishMax).map(row).join("") || empty(tab === "promo" ? (store.mode === "supabase" ? "Nenhum jogo da lista em promoção na Steam agora." : "Os preços da Steam aparecem no site online.") : tab === "combina" && S.members.some((m) => entriesBy(m.id).some(wants)) ? `O site ainda não conhece o gosto de vocês. Cada um precisa de ${FIT_MIN} jogos avaliados ou bem jogados.` : "A lista está vazia. Marque jogos como “Quero comprar” ou “Quero jogar”.")}</div>${items.length > ui.wishMax ? `<div class="more"><button class="btn" data-action="wish-more">Mostrar mais (${items.length - ui.wishMax})</button></div>` : ""}</div>
      <aside class="split-side">${card("Gêneros mais desejados", hbars(Object.entries(hype).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v], i) => ({ label: esc(k), v, c: CHART[i] }))), { ico: "spark", cls: "compact" })}</aside>
    </div>`;
}

/* ---------- desafios ---------- */
/* ---------- retrospectiva do GRUPO ---------- */
/* ============================ RETROSPECTIVA (o evento de fim de ano) ============================ */
const uniqBy = (arr, k) => { const seen = new Set(); return arr.filter((x) => { const v = k(x); if (seen.has(v)) return false; seen.add(v); return true; }); };
const MONTHS_FULL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
// dezembro mostra o ano que termina; janeiro, o que acabou de passar. Fora disso não há aviso no site
const retroSeason = (d = new Date()) => (d.getMonth() === 11 ? String(d.getFullYear()) : d.getMonth() === 0 ? String(d.getFullYear() - 1) : "");
const retroKey = (scope, y) => `retro:${S.me.id}:${scope}:${y}`;
const retroSeen = (scope, y) => { if (ui.retroSeen?.has(scope + y)) return true; try { return !!localStorage.getItem(retroKey(scope, y)); } catch { return false; } };
function markRetro(scope, y) { (ui.retroSeen ||= new Set()).add(scope + y); try { localStorage.setItem(retroKey(scope, y), "1"); } catch {} }

function persona({ zer, hours, genres, avgR, reviews, plats, n }) {
  const P = [
    [plats >= 2, "🏆", "O Caçador de Troféus", `${plats} jogos fechados em 100% no ano.`],
    [zer >= 5, "🏁", "O Completista", `Zerou ${zer} jogos no ano. Começou, terminou.`],
    [hours >= 300, "⏳", "O Maratonista", `${fmtH(hours)} de jogo. Isso é dedicação.`],
    [genres >= 5, "🧭", "O Explorador", `Passou por ${genres} gêneros diferentes.`],
    [avgR != null && avgR >= 8.5 && n >= 3, "😇", "O Coração Mole", `Média ${fmt(avgR)}: gosta de quase tudo.`],
    [avgR != null && avgR <= 6.5 && n >= 3, "🧐", "O Crítico Exigente", `Média ${fmt(avgR)}: difícil de impressionar.`],
    [reviews >= 3, "✍️", "O Escritor", `${reviews} reviews escritas no ano.`],
    [true, "🎮", "O Aventureiro", "Jogou do seu jeito, no seu ritmo."],
  ].filter((p) => p[0]);
  return { ic: P[0][1], t: P[0][2], d: P[0][3], others: P.slice(1, 4).filter((p) => p[2] !== "O Aventureiro") };
}

// tudo o que a retrospectiva mostra. scope: "eu" (tudo meu) ou "grupo" (só jogos avaliados; w = uma pessoa)
function retroData(scope, w = "") {
  const y = ui.year, mine = scope === "eu", uid = mine ? S.me.id : w, solo = !!uid;
  const pool = (uid ? entriesBy(uid) : S.entries).filter((e) => gameById(e.game_id) && (mine || isRated(e)));
  const rated = pool.filter((e) => isRated(e) && entryYear(e) === y);
  const done = (mine ? pool : rated).filter((e) => e.status === "zerado" && inYear(zDate(e), y));
  // troféus do ano: os de uma pessoa incluem os 100% da Steam; os do grupo, só jogos avaliados
  const trAll = uid ? trophiesOf(uid) : S.members.flatMap((m) => trophiesOf(m.id)).filter((t) => t.e && isRated(t.e)), tr = trAll.filter((t) => inYear(t.on, y)), trPrev = trAll.filter((t) => inYear(t.on, String(+y - 1))).length;
  const plats = (uid ? entriesBy(uid) : S.entries.filter(isRated)).filter((e) => isPlat(e) && inYear(e.platinum_on, y) && gameById(e.game_id));
  const es = mine ? uniqBy([...rated, ...done, ...pool.filter((e) => inYear(e.started_on, y)), ...plats], (e) => e.game_id) : rated;
  const games = uniqBy(es.map((e) => gameById(e.game_id)), (g) => g.id), doneIds = new Set(done.map((e) => e.game_id)), platIds = new Set(plats.map((e) => e.game_id));
  const hours = sum(es.map((e) => +e.hours || 0)), reviews = rated.filter((e) => (e.review || "").trim()).length, avgR = avg(rated.map((e) => +e.rating));
  // ranking do ano
  const by = new Map(); rated.forEach((e) => by.set(e.game_id, [...(by.get(e.game_id) || []), e]));
  const top = [...by].map(([id, votes]) => { const r = votes.map((e) => +e.rating); return { g: gameById(id), votes, v: avg(r), s: weighted(r), h: sum(votes.map((e) => +e.hours || 0)), gap: Math.max(...r) - Math.min(...r) }; }).sort((a, b) => b.s - a.s || b.votes.length - a.votes.length || b.h - a.h);
  // gêneros, cada um com um jogo de rosto diferente
  const gc = genreCount(es), gT = sum(gc.map(([, n]) => n)), used = new Set(), rank = new Map(top.map((t, i) => [t.g.id, i]));
  const genres = gc.slice(0, 5).map(([name, n]) => { const l = games.filter((g) => genresOf(g).includes(name)).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99)), g = l.find((x) => !used.has(x.id)) || l[0]; used.add(g?.id); return { name, n, pct: Math.round((n / gT) * 100), g }; });
  // cada jogo entra em um mês só: quando foi zerado, platinado, começado ou avaliado
  const when = (e) => [e.finished_on, isPlat(e) && e.platinum_on, e.started_on, e.updated_at].find((d) => inYear(d, y)) || `${y}-12`;
  const months = Array.from({ length: 12 }, () => []);
  uniqBy(es.slice().sort((a, b) => String(when(a)).localeCompare(String(when(b)))), (e) => e.game_id).forEach((e) => months[Math.min(11, Math.max(0, +String(when(e)).slice(5, 7) - 1))].push({ g: gameById(e.game_id), plat: platIds.has(e.game_id), done: doneIds.has(e.game_id) }));
  const bestM = months.reduce((b, l, i) => (l.length > months[b].length ? i : b), 0);
  const topM = months[bestM].length >= 2 && months.filter((l) => l.length === months[bestM].length).length === 1; // só é "o mais cheio" quando ganha sozinho
  const most = es.filter((e) => +e.hours > 0).sort((a, b) => +b.hours - +a.hours)[0], first = done.filter((e) => inYear(e.finished_on, y)).sort((a, b) => String(a.finished_on).localeCompare(String(b.finished_on)))[0];
  // o ano anterior, para comparar
  const py = String(+y - 1), pr = pool.filter((e) => isRated(e) && entryYear(e) === py), pd = (mine ? pool : pr).filter((e) => e.status === "zerado" && inYear(zDate(e), py)), pe = mine ? uniqBy([...pr, ...pd, ...pool.filter((e) => inYear(e.started_on, py))], (e) => e.game_id) : pr;
  const prev = pe.length ? { games: new Set(pe.map((e) => e.game_id)).size, done: pd.length, rated: pr.length } : null;
  // horas por jogo e lançamentos x clássicos
  const hm = new Map(); es.forEach((e) => { if (+e.hours > 0) { const x = hm.get(e.game_id) || { g: gameById(e.game_id), h: 0, us: [] }; x.h += +e.hours; x.us.push(e.user_id); hm.set(e.game_id, x); } });
  const hTop = [...hm.values()].sort((a, b) => b.h - a.h).slice(0, 5), aged = games.filter((g) => +year(g) && +year(g) <= +y).sort((a, b) => String(a.released).localeCompare(String(b.released)));
  const eras = [[`Lançamentos de ${y}`, 0, 0], ["De 1 a 4 anos", 1, 4], ["De 5 a 9 anos", 5, 9], ["Mais de 10 anos", 10, 99]].map(([l, a, b]) => ({ l, gs: aged.filter((g) => { const d = +y - +year(g); return d >= a && d <= b; }).reverse() })).filter((x) => x.gs.length);
  // o melhor em cada critério (no empate, prefere um jogo que ainda não ganhou)
  const usedC = new Set(), crit = top.length < 3 ? [] : CATS.map(([k]) => {
    const l = top.map((t) => { const v = t.votes.map((e) => e[k]).filter((x) => x != null).map(Number); return v.length ? { g: t.g, v: avg(v), n: v.length } : null; }).filter(Boolean).sort((a, b) => b.v - a.v || b.n - a.n);
    if (!l.length) return null; const best = l.filter((x) => l[0].v - x.v < 0.05), w = best.find((x) => !usedC.has(x.g.id)) || best[0]; usedC.add(w.g.id); return { t: CRIT_T[k], ...w };
  }).filter(Boolean);
  // contra a crítica
  const cs = top.map((t) => ({ g: t.g, me: Math.round(t.v * 10), mc: +t.g.metacritic || recOf({ g: t.g })?.mc || 0 })).filter((x) => x.mc).map((x) => ({ ...x, d: x.me - x.mc })).sort((a, b) => b.d - a.d);
  const critic = cs.length >= 3 ? { n: cs.length, m: avg(cs.map((x) => x.d)), love: cs[0].d >= 4 ? cs[0] : null, hate: cs.at(-1).d <= -4 ? cs.at(-1) : null, same: cs.slice().sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0] } : null;
  // reviews que mais marcaram: reações primeiro, depois as mais completas
  const quotes = rated.filter((e) => (e.review || "").trim().length >= 12 && !e.review_spoiler).map((e) => ({ e, k: S.entry_reactions.filter((x) => x.game_id === e.game_id && x.entry_user === e.user_id).length * 500 + Math.min(220, e.review.trim().length) })).sort((a, b) => b.k - a.k).map((x) => x.e);
  // recordes: mais rápido, mais demorado, estúdio
  const spans = done.filter((e) => e.started_on && e.finished_on && e.finished_on >= e.started_on).map((e) => ({ e, d: Math.round((new Date(e.finished_on) - new Date(e.started_on)) / 864e5) + 1 })).sort((a, b) => a.d - b.d);
  const sm = new Map(); games.forEach((g) => { const d = (g.developers || "").split(",")[0].trim(); if (d) sm.set(d, [...(sm.get(d) || []), g]); });
  const studio = [...sm].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length)[0];
  // o que ficou para o ano que vem (só faz sentido para o ano que está acabando)
  const now = new Date(), live = +y === now.getFullYear() || (now.getMonth() === 0 && +y === now.getFullYear() - 1), nm = new Map();
  if (live) (uid ? entriesBy(uid) : S.entries).forEach((e) => { const g = gameById(e.game_id); if (!g || !(WISH.includes(e.status) || e.status === "jogando")) return; const x = nm.get(g.id) || { g, us: [], play: false }; x.us.push(e.user_id); x.play ||= e.status === "jogando"; nm.set(g.id, x); });
  const next = [...nm.values()].sort((a, b) => b.us.length - a.us.length || b.play - a.play);
  const low = top.length >= 3 ? top.slice().sort((a, b) => a.v - b.v)[0] : null, worst = low && low.v <= 7 && low.g.id !== top[0].g.id ? low : null;
  const R = { scope, y, w, mine, solo, m: uid ? member(uid) : null, es, games, rated, done, doneIds, tr, trPrev, trs: (solo ? tr : mergeTrophies(tr)).slice().sort(rarer), hours, reviews, avgR, top, genres, months, bestM, topM, most, first, worst, prev, hTop, eras, aged, crit, critic, quotes, spans, studio, next };
  if (solo) {
    R.persona = persona({ zer: done.length, hours, genres: gc.length, avgR, reviews, plats: tr.length, n: rated.length });
    const cmp = rated.map((e) => { const o = othersRated(e, uid); return o.length ? { e, o: avg(o.map((x) => +x.rating)) } : null; }).filter(Boolean);
    const RO = ["lendaria", "epica", "rara", "comum"]; R.ach = achOfM(uid).filter((a) => a.ok && inYear(dayOf(a.date), y)).sort((a, b) => RO.indexOf(a.rarity) - RO.indexOf(b.rarity));
    if (cmp.length >= 2) R.vs = { l: cmp.slice().sort((a, b) => Math.abs(b.e.rating - b.o) - Math.abs(a.e.rating - a.o)), n: cmp.length, me: avg(cmp.map((c) => +c.e.rating)), them: avg(cmp.map((c) => c.o)), diff: cmp.slice().sort((a, b) => Math.abs(b.e.rating - b.o) - Math.abs(a.e.rating - a.o))[0] };
  } else {
    const t = top.filter((x) => x.votes.length > 1).sort((a, b) => b.gap - a.gap)[0]; if (t?.gap > 0.5) R.treta = t;
    const u = top.filter((x) => x.votes.length > 1 && x.gap <= 0.5).sort((a, b) => b.votes.length - a.votes.length || b.v - a.v)[0]; if (u) R.unan = u;
    const per = S.members.map((m) => { const l = rated.filter((e) => e.user_id === m.id); return { m, n: l.length, z: l.filter((e) => doneIds.has(e.game_id) && e.status === "zerado").length, h: sum(l.map((e) => +e.hours || 0)), a: l.length >= 2 ? avg(l.map((e) => +e.rating)) : null, g: genreCount(l).length, r: l.filter((e) => (e.review || "").trim()).length, tl: tr.filter((t) => t.uid === m.id) }; }).filter((p) => p.n);
    // empate premia todo mundo que empatou
    const prize = (ic, t, q, f, show, low = false) => { const l = per.filter((p) => f(p) > 0); if (l.length < 2) return null; const vs = l.map(f), best = low ? Math.min(...vs) : Math.max(...vs); return { ic, t, q, rows: l.map((p) => ({ m: p.m, v: show(p), win: Math.abs(f(p) - best) < 0.05 })) }; };
    R.per = per.slice().sort((a, b) => b.h - a.h);
    R.awards = [prize("🧭", "Explorador", "Quem passou por mais gêneros", (p) => p.g, (p) => plural(p.g, "gênero", "gêneros")), prize("✍️", "Escritor", "Quem mais escreveu reviews", (p) => p.r, (p) => plural(p.r, "review", "reviews")), prize("😇", "Coração mole", "Quem deu as notas mais altas", (p) => p.a, (p) => `média ${fmt(p.a)}`), prize("🧐", "Crítico exigente", "Quem deu as notas mais baixas", (p) => p.a, (p) => `média ${fmt(p.a)}`, true), prize("⭐", "Avaliador", "Quem mais deu notas", (p) => p.n, (p) => plural(p.n, "nota", "notas")), prize("🏁", "Zerador", "Quem mais zerou jogos", (p) => p.z, (p) => plural(p.z, "zerado", "zerados")), tr.length && per.length > 1 && { ic: "🏆", t: "Platinador", q: "Quem fez mais pontos de platina", rows: per.map((p) => ({ m: p.m, v: p.tl.length ? `${plural(p.tl.length, "platina", "platinas")}, ${tPoints(p.tl)} pontos` : "nenhuma platina", win: tPoints(p.tl) === Math.max(...per.map((x) => tPoints(x.tl))) })).sort((a, b) => b.win - a.win) }, prize("⏳", "Maratonista", "Quem jogou por mais tempo", (p) => p.h, (p) => fmtH(p.h))].filter((a) => a && a.rows.some((r) => !r.win));
  }
  return R;
}
const retroName = (R) => (R.m ? R.m.name : CONFIG.groupName);
const retroText = (R) => [`🎮 ${R.mine ? "Minha retrospectiva" : "Retrospectiva"} ${R.y} · ${retroName(R)}`, `${plural(R.games.length, "jogo", "jogos")} · ${fmtH(R.hours)} · ${plural(R.done.length, "zerado", "zerados")} · ${plural(R.rated.length, "nota", "notas")}${R.tr.length ? ` · ${plural(R.tr.length, "platina", "platinas")}` : ""}`, R.top[0] ? `⭐ Jogo do ano: ${R.top[0].g.title} (${fmt(R.top[0].v)})` : "", R.genres[0] ? `🎯 Gênero do ano: ${R.genres[0].name}` : "", R.persona ? `${R.persona.ic} ${R.persona.t}` : ""].filter(Boolean).join("\n");

// parede de capas que desliza devagar atrás do ano
function retroWall(games) {
  const l = games.map(coverSrc).filter(Boolean).slice(0, 24); if (l.length < 3) return "";
  return `<div class="rv-wall" aria-hidden="true">${Array.from({ length: 8 }, (_, c) => { const col = Array.from({ length: 4 }, (_, r) => `<img src="${esc(l[(c * 3 + r) % l.length])}" alt="" onerror="this.style.opacity=0">`).join(""); return `<div>${col}${col}</div>`; }).join("")}</div>`;
}
const votesRow = (votes) => `<span class="av-row">${votes.map((e) => `<span class="avs">${avatar(member(e.user_id), "xs")}${score(+e.rating)}</span>`).join("")}</span>`;

// "510 pontos · 3 a mais que em 2025"
const trLine = (R) => { const d = R.tr.length - R.trPrev; return [`${tPoints(R.tr)} pontos`, R.trPrev && d ? `${Math.abs(d)} a ${d > 0 ? "mais" : "menos"} que em ${+R.y - 1}` : ""].filter(Boolean).join(" · "); };
/* ---------- blocos do ano: a página e a apresentação usam os mesmos ---------- */
const CRIT_T = { rating_story: "Melhor história", rating_gameplay: "Mais divertido", rating_graphics: "Mais bonito", rating_immersion: "Mais imersivo", rating_content: "Mais completo", rating_experience: "Melhor experiência" };
const yl = (g, show, cls, body, st = "") => (show ? `<div class="${cls}" ${st ? `style="${st}"` : ""}>${body}</div>` : `<a href="#/jogo/${g.id}" class="${cls}" ${st ? `style="${st}"` : ""}>${body}</a>`);
const yc = (g, cls = "") => cover(g, cls, { link: false });
const yFaces = (us) => `<span class="yr-f">${uniqBy(us, (u) => u).map((u) => avatar(member(u), "xs")).join("")}</span>`;
const yrHours = (R, sh) => `<div class="yr-h st">${R.hTop.map((x) => yl(x.g, sh, "yr-hr", `${yc(x.g)}<span><b>${esc(x.g.title)}</b><i><u style="width:${Math.max(2, (x.h / R.hTop[0].h) * 100)}%"></u></i></span>${R.solo ? "" : yFaces(x.us)}<em>${hrs(x.h)}</em>`)).join("")}</div>`;
const yrEras = (R) => `<div class="yr-e st">${R.eras.map((x) => `<div><span><b>${x.l}</b><small>${plural(x.gs.length, "jogo", "jogos")}</small></span><p>${x.gs.slice(0, 6).map((g) => yc(g)).join("")}${x.gs.length > 6 ? `<em>+${x.gs.length - 6}</em>` : ""}</p></div>`).join("")}</div>`;
const yrCrit = (R, sh) => `<div class="yr-c st">${R.crit.map((x) => yl(x.g, sh, "yr-cc", `<span><small>${x.t}</small><b>${esc(x.g.title)}</b></span><em>${fmt(x.v)}</em>`, bgVar(artUrl(x.g) || coverSrc(x.g)))).join("")}</div>`;
const yrCritic = (R, sh) => { const w = R.mine ? "sua nota" : R.solo ? `nota de ${esc(R.m.name)}` : "nota da galera"; return `<div class="yr-k st">${[[R.critic.love, R.mine ? "Você gostou mais que a crítica" : "Agradou mais que à crítica"], [R.critic.hate, R.mine ? "Não te convenceu" : "Não convenceu"], [R.critic.same, "Onde a nota chegou mais perto"]].filter(([x]) => x).slice(0, 2).map(([x, t]) => yl(x.g, sh, "yr-kc", `${yc(x.g)}<span><small>${t}</small><b>${esc(x.g.title)}</b><p><span><em>${x.me}</em>${w}</span><span><em class="mc">${x.mc}</em>Metacritic</span></p></span>`)).join("")}</div>`; };
const criticLine = (R) => { const m = Math.round(R.critic.m), who = R.mine ? "você" : R.solo ? esc(R.m.name) : "a galera"; return Math.abs(m) < 2 ? `Em média, ${who} e a crítica pensaram quase igual.` : `Em média, ${who} deu <b>${plural(Math.abs(m), "ponto", "pontos")} a ${m > 0 ? "mais" : "menos"}</b> que o Metacritic.`; };
const yrCommon = (R, sh) => `<div class="yr-v st"><div class="yr-vh"><span></span>${avatar(R.m, "sm")}<span class="rv-g">${icon("users")}</span></div>${R.vs.l.slice(0, 5).map((x) => { const g = gameById(x.e.game_id); return yl(g, sh, "yr-vr", `${yc(g)}<b>${esc(g.title)}</b>${score(+x.e.rating)}${score(x.o)}`); }).join("")}</div>`;
const yrDuel = (R, sh) => `<div class="yr-d st">${[[R.treta, R.treta?.gap >= 2 ? "A maior treta" : "Onde mais discordaram"], [R.unan, "A unanimidade"]].filter(([x]) => x).map(([x, t]) => yl(x.g, sh, "yr-dc", `<small>${t}</small><b>${esc(x.g.title)}</b><p>${x.votes.slice().sort((a, b) => b.rating - a.rating).slice(0, 5).map((e) => `<span>${avatar(member(e.user_id), "sm")}<em>${fmt(+e.rating)}</em></span>`).join("")}</p>`, bgVar(artUrl(x.g) || coverSrc(x.g)))).join("")}</div>`;
const yrQuote = (R, e) => `<figure class="yr-q"><blockquote>${esc(e.review.trim().slice(0, 240))}${e.review.trim().length > 240 ? "…" : ""}</blockquote><figcaption>${avatar(member(e.user_id), "sm")}<span><b>${esc(member(e.user_id).name)}</b><small>sobre ${esc(gameById(e.game_id).title)}</small></span>${score(+e.rating)}</figcaption></figure>`;
const yrAch = (l) => `<div class="yr-a st">${l.map((a) => `<div class="r-${a.rarity}"><span class="ach-i">${em(a.icon)}</span><span><b>${esc(a.name)}</b><small>${RARITY[a.rarity][0]}</small></span></div>`).join("")}</div>`;
const yrMonths = (R) => { const mx = Math.max(...R.months.map((l) => l.length)), cap = Math.min(6, mx); return `<div class="yr-m st" style="--r:${cap}">${R.months.map((l, k) => `<div class="${R.topM && k === R.bestM ? "on" : ""}"><p>${l.length > cap ? `<em>+${l.length - cap}</em>` : ""}${l.slice(0, cap).map((x) => yc(x.g)).join("")}</p><small>${MONTHS[k]}</small></div>`).join("")}</div>`; };
const yrGenres = (R) => `<div class="yr-g st">${R.genres.map((x) => `<div style="--p:${Math.round(44 + (x.n / R.genres[0].n) * 56)}%;${x.g ? bgVar(artUrl(x.g) || coverSrc(x.g)) : ""}"><b>${esc(x.name)}</b><em>${x.pct}%</em></div>`).join("")}</div>`;
const yrNext = (R, n, sh) => `<div class="yr-n st" style="--n:${Math.min(n, R.next.length)}">${R.next.slice(0, n).map((x) => yl(x.g, sh, "yr-nc", `${yc(x.g)}<b>${esc(x.g.title)}</b><small>${x.play ? "Jogando agora" : R.solo ? "Na fila" : x.us.length > 1 ? `${x.us.length} querem` : esc(member(x.us[0]).name)}</small>`)).join("")}</div>`;
// [jogo, o quê, título, detalhe]
function yrRecords(R) {
  const who = (e) => (R.solo ? "" : `${esc(member(e.user_id).name)}, `), G = (e) => gameById(e.game_id), a = R.spans[0], z = R.spans.at(-1), dd = (n) => (n === 1 ? "no mesmo dia" : `${n} dias`);
  return uniqBy([R.first && [G(R.first), "Primeiro zerado do ano", esc(G(R.first).title), who(R.first) + fmtDate(R.first.finished_on)], a && [G(a.e), "Zerado mais rápido", esc(G(a.e).title), who(a.e) + dd(a.d)], R.spans.length > 1 && z.d > a.d && [G(z.e), "A jornada mais longa", esc(G(z.e).title), who(z.e) + dd(z.d)], R.studio && [R.studio[1].find((g) => ![R.first && G(R.first), a && G(a.e), z && G(z.e)].includes(g)) || R.studio[1][0], "Estúdio do ano", esc(R.studio[0]), plural(R.studio[1].length, "jogo", "jogos")], R.aged[0] && +R.y - +year(R.aged[0]) >= 5 && [R.aged[0], "O mais antigo", esc(R.aged[0].title), `lançado em ${year(R.aged[0])}`]].filter((x) => x && x[0]), (x) => x[1]).filter((x, k, l) => k || l.length < 4 || !l.slice(1).some((o) => o[0] === x[0]));
}
const yrTiles = (l, sh) => `<div class="rv-mo st ${l.length > 4 ? "tri" : ""}">${l.map(([g, k, t, v]) => yl(g, sh, "rv-mt", `<small>${k}</small><b>${t}</b><span>${v}</span>`, bgVar(artUrl(g) || coverSrc(g)))).join("")}</div>`;
const moreThan = (n, p, R) => (R.prev && n > p && p ? `${n - p} a mais que em ${+R.y - 1}` : "");

/* ---------- a página ---------- */
function viewRetro(scope) {
  const w = scope === "grupo" ? groupWho() : "", R = retroData(scope, w), y = R.y, mine = R.mine, nm = R.m ? esc(R.m.name) : "", has = R.es.length > 0, open = has && !w && !retroSeen(scope, y);
  ui.retroText = has ? retroText(R) : "";
  const now = y === String(new Date().getFullYear()) && new Date().getMonth() < 11;
  const sub = !has ? `Nada registrado em ${y} ainda.` : open ? (mine ? "O seu ano nos jogos, com a revelação do seu jogo do ano no final." : "Os números, os prêmios e o jogo do ano da galera.") : w ? `O ano de ${nm} nos jogos.` : `${now ? "O ano até aqui." : "Do primeiro ao último jogo do ano."}${mine ? "" : " Só jogos avaliados entram aqui."}`;
  const hero = `<header class="phead rv-hero ${open ? "open" : ""}" style="${bgVar(R.top[0] && !open ? heroArt(R.top[0].g) || artUrl(R.top[0].g) : has ? "" : memberBanner(S.me))}">${has ? retroWall(R.games) : ""}<div class="phead-in"><div class="phead-t"><span class="kicker">${icon(mine ? "user" : "users")}${mine ? "Eu" : "Grupo"}</span><h1><small>Retrospectiva${w ? ` de ${nm}` : ""}</small> <span>${y}</span></h1><p>${sub}</p>
      <div class="rv-a">${has ? `<button class="btn primary rv-play" data-action="retro-play" data-s="${scope}">${icon("play")} ${open ? "Assistir" : "Ver de novo"}</button>${open ? `<button class="btn" data-action="retro-skip" data-s="${scope}">Ver só o resumo</button>` : `<button class="btn" data-action="share-retro">${icon("share")} Copiar resumo</button>`}` : ""}${yearSelect()}</div></div></div></header>`;
  const filter = scope === "grupo" && !open ? `<div class="dbar">${whoFilter()}</div>` : "";
  if (!has) return `<div class="rt">${hero}${filter}${empty(mine ? `Avalie jogos e marque quando começou e zerou para montar a sua retrospectiva de ${y}.` : `Nenhuma avaliação em ${y}.`)}</div>`;
  if (open) return `<div class="rt">${hero}</div>`;
  const sec = (t, sub, body, cls = "") => `<section class="rv-sec ${cls}"><header class="rv-h"><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ""}</header>${body}</section>`;
  const nums = [[fmtInt(R.games.length), R.games.length === 1 ? "jogo" : "jogos", "", moreThan(R.games.length, R.prev?.games, R)], [Math.round(R.hours).toLocaleString("pt-BR"), "horas nesses jogos"], [R.done.length, R.done.length === 1 ? "zerado" : "zerados", "", moreThan(R.done.length, R.prev?.done, R)], [R.rated.length, R.rated.length === 1 ? "nota" : "notas", "", moreThan(R.rated.length, R.prev?.rated, R)], ...(R.tr.length ? [[R.tr.length, R.tr.length === 1 ? "platina" : "platinas", "gold", moreThan(R.tr.length, R.trPrev, { ...R, prev: true })]] : R.avgR != null ? [[fmt(R.avgR), "nota média", "gold"]] : [])];
  const g1 = R.top[0], e1 = mine ? g1?.votes[0] : null, q = mine && (e1?.review || "").trim() && !e1.review_spoiler ? e1.review.trim() : "";
  const goty = g1 ? `<section class="rv-goty" style="${bgVar(heroArt(g1.g) || artUrl(g1.g))}"><div class="rv-goty-t"><span class="rv-k">${icon("trophy")} ${mine ? "Seu jogo do ano" : w ? `Jogo do ano de ${nm}` : "Jogo do ano da galera"}</span><a href="#/jogo/${g1.g.id}" aria-label="${esc(g1.g.title)}">${gameLogo(g1.g, "h2")}</a><b class="rv-star">★ ${fmt(g1.v)}</b>${q ? `<q>${esc(q.slice(0, 200))}${q.length > 200 ? "…" : ""}</q>` : mine && catChips(e1) ? `<div class="cats">${catChips(e1)}</div>` : !R.solo ? votesRow(g1.votes) : ""}</div></section>` : "";
  const rk = (x, i) => `<a href="#/jogo/${x.g.id}" class="rv-rk" style="${bgVar(artUrl(x.g))}">${cover(x.g, "", { link: false })}<span><i>${i}</i><b>${esc(x.g.title)}</b><em>★ ${fmt(x.v)}${R.solo ? "" : ` <small>${plural(x.votes.length, "voto", "votos")}</small>`}</em></span></a>`;
  const rest = R.top.slice(1, 10), tops = rest.length ? `<div class="rv-rks">${rest.slice(0, 4).map((x, i) => rk(x, i + 2)).join("")}</div>${rest.length > 4 ? `<div class="rv-rks sm">${rest.slice(4).map((x, i) => rk(x, i + 6)).join("")}</div>` : ""}` : "";
  const film = R.months.flatMap((l, i) => l.map((x, k) => ({ ...x, i, first: !k }))), cols = Math.max(6, Math.ceil(film.length / Math.ceil(film.length / 12)));
  const cal = `<div class="rv-cal" style="--n:${cols}">${film.map((x, n) => `<div class="${R.topM && x.i === R.bestM ? "best" : ""} ${x.first ? "" : "cont"} ${n % cols ? "" : "ini"}"><b>${cap1(MONTHS_FULL[x.i])}</b>${cover(x.g, "", { inner: x.plat ? `<span class="cv-plat" title="Platinado">${em("🏆")}</span>` : "" })}</div>`).join("")}</div>`;
  const gen = R.genres.length ? sec(`O ano foi de ${esc(R.genres[0].name)}`, `${R.genres[0].pct}% ${mine ? "do que você jogou" : "dos jogos avaliados"}`, `<div class="rv-gen">${R.genres.map((x) => `<div style="flex-grow:${x.n};${x.g ? bgVar(artUrl(x.g)) : ""}"><b>${esc(x.name)}</b><span>${x.pct}%</span></div>`).join("")}</div>`) : "";
  const per = R.persona ? `<section class="rv-per"><span class="rv-medal">${em(R.persona.ic)}</span><div><span class="rv-k">${mine ? "O seu título" : "O título"} de ${y}</span><h2>${R.persona.t}</h2><p>${R.persona.d}</p>${R.persona.others.length ? `<div class="chips">${R.persona.others.map((p) => `<span class="tag">${em(p[1])} ${p[2]}</span>`).join("")}</div>` : ""}</div></section>` : "";
  const vs = R.vs ? `<section class="rv-vs"><div>${avatar(R.m, "lg")}<b>${fmt(R.vs.me)}</b><span>${mine ? "sua média" : `média de ${nm}`}</span></div><i>×</i><div><span class="rv-g">${icon("users")}</span><b>${fmt(R.vs.them)}</b><span>resto do grupo</span></div><p>${Math.abs(R.vs.me - R.vs.them) < 0.3 ? "Notas quase iguais" : R.vs.me > R.vs.them ? `${mine ? "Você" : nm} foi mais generoso` : `${mine ? "Você" : nm} foi mais exigente`} nos ${R.vs.n} jogos em comum.</p></section>` : "";
  // prêmios: um quadro por pessoa, com tudo o que ela levou
  const won = R.awards?.length ? S.members.map((m) => ({ m, l: R.awards.filter((a) => a.rows.some((r) => r.win && r.m.id === m.id)) })).filter((x) => x.l.length).sort((a, b) => b.l.length - a.l.length) : [];
  const prizes = won.length ? sec("Os premiados", "", `<div class="rv-won">${won.map(({ m, l }) => `<article style="--pc:${safeColor(m.color)};${bgVar(memberBanner(m))}"><a href="#/membro/${m.id}" class="rv-won-m">${avatar(m, "lg")}<span><b>${esc(m.name)}</b><small>${plural(l.length, "prêmio", "prêmios")}</small></span></a><ul>${l.map((a) => `<li><span>${em(a.ic)}</span><b>${a.t}</b><small>${a.rows.find((r) => r.m.id === m.id).v}</small></li>`).join("")}</ul></article>`).join("")}</div>`) : "";
  const mo = [...yrRecords(R), R.worst && [R.worst.g, "Maior decepção", esc(R.worst.g.title), `★ ${fmt(R.worst.v)}`]].filter(Boolean).slice(0, 6);
  const critS = R.crit.length > 2 && new Set(R.crit.map((x) => x.g.id)).size > 2 ? sec("Os melhores em cada critério", mine ? "Pelas notas que você deu." : "Pela média das notas.", yrCrit(R)) : "";
  const hrsS = R.hTop.length > 2 ? sec("Onde foram as horas", R.solo ? `Média de ${hrs(R.hours / R.games.filter((g) => R.es.some((e) => e.game_id === g.id && +e.hours > 0)).length)} por jogo.` : R.per.filter((p) => p.h).map((p) => `${esc(p.m.name)}: ${fmtH(p.h)}`).join(" · "), yrHours(R)) : "", eraS = R.eras.length > 1 && R.aged.length > 4 ? sec("Lançamentos e clássicos", `O mais antigo foi ${esc(R.aged[0].title)}, de ${year(R.aged[0])}.`, yrEras(R)) : "";
  const criS = R.critic && (R.critic.love || R.critic.hate) ? sec(mine ? "Você contra a crítica" : w ? `${nm} contra a crítica` : "A galera contra a crítica", criticLine(R), yrCritic(R)) : "", duoS = R.vs?.l.length > 2 ? sec(mine ? "Você e o grupo" : `${nm} e o grupo`, `Média ${fmt(R.vs.me)} contra ${fmt(R.vs.them)} nos ${R.vs.n} jogos em comum.`, yrCommon(R)) : R.treta || R.unan ? sec("Entre a galera", "Nos jogos que mais de uma pessoa avaliou.", yrDuel(R)) : "";
  const pair = (a, b) => (a && b ? `<div class="rv-pair">${a}${b}</div>` : a || b);
  const qs = R.quotes.filter((e) => !(R.solo && q && e.game_id === g1?.g.id));
  const quoS = qs.length ? sec(mine ? "Nas suas palavras" : w ? `Nas palavras de ${nm}` : "Nas palavras da galera", R.reviews > 1 ? `${R.reviews} reviews no ano` : "", `<div class="yr-qs">${qs.slice(0, 3).map((e) => yrQuote(R, e)).join("")}</div>`) : "";
  const achS = R.ach?.length > 2 ? sec(`${R.ach.length} conquistas no ano`, "", yrAch(R.ach.slice(0, 8))) : "";
  const nxS = R.next.length > 2 ? sec(`E em ${+y + 1}?`, `${plural(R.next.length, "jogo", "jogos")} ${mine ? "na sua fila" : w ? `na fila de ${nm}` : "na mira da galera"}.`, yrNext(R, 8)) : "";
  const tRest = R.trs.slice(1), more = tRest.length - 12, room = mine ? `<a href="#/me" class="card-link" data-action="prof-tab" data-k="plat">Minha estante ${icon("chev")}</a>` : `<a href="#/platinas" class="card-link">Ver a estante ${icon("chev")}</a>`;
  const trophies = R.trs.length ? sec(R.tr.length === 1 ? "A platina do ano" : `${R.tr.length} platinas no ano`, trLine(R), `${trophyHero(R.trs[0], R.trs.length === 1 ? (mine ? "Você foi até os 100%" : `${tWho(R.trs[0])} foi até os 100%`) : R.trs[0].pct != null ? "A mais rara do ano" : "A mais difícil do ano", R.solo || R.trs.length === 1 ? "" : tWho(R.trs[0]))}${R.tr.length > 1 ? `<div class="psec">${tierRow(R.tr)}</div>` : ""}${tRest.length ? `<div class="psec">${trophyShelf(tRest.slice(0, 12), { who: !R.solo, plain: true })}${more > 0 ? `<p class="rv-more">E mais ${more}. ${room}</p>` : ""}</div>` : ""}`, "rv-pt") : "";
  const moments = mo.length ? sec("Recordes do ano", "", yrTiles(mo)) : "";
  return `<div class="rt">${hero}${filter}
    <div class="rv-nums">${nums.map(([v, l, c = "", d = ""]) => `<div class="${c}"><b>${v}</b><span>${l}</span>${d ? `<small>${d}</small>` : ""}</div>`).join("")}</div>
    ${goty || tops ? `<div class="rv-topw">${goty}${tops}</div>` : ""}
    ${sec(R.topM ? `${cap1(MONTHS_FULL[R.bestM])} foi o mês mais cheio` : "O ano em capas", `Cada capa é um jogo ${mine ? "do seu ano" : "avaliado"}, no mês em que foi zerado, começado ou avaliado.`, cal)}
    ${critS}${pair(hrsS, eraS)}${per ? `<div class="rv-two">${per}${duoS ? "" : vs}</div>` : ""}${trophies}${prizes}${gen}${pair(criS, duoS)}${moments}${achS}${quoS}${nxS}
  </div>`;
}
const viewMyRetro = () => viewRetro("eu");
const viewGroupRetro = () => viewRetro("grupo");
// convite no Perfil e no Painel do grupo, só na temporada e até a pessoa assistir
function retroCall(scope) {
  const y = retroSeason(); if (!y || retroSeen(scope, y)) return "";
  const keep = ui.year; ui.year = y; const R = retroData(scope); ui.year = keep;
  if (R.games.length < 2) return "";
  return `<section class="rv-call">${retroWall(R.games)}<div><b>${scope === "eu" ? `A sua retrospectiva de ${y} chegou` : `A retrospectiva da galera chegou`}</b><span>${scope === "eu" ? "O seu ano nos jogos, cena por cena." : `Os prêmios e o jogo do ano de ${y}.`}</span></div><button class="btn primary" data-action="retro-play" data-s="${scope}" data-y="${y}">${icon("play")} Assistir</button></section>`;
}

/* ---------- a apresentação em tela cheia ---------- */
function retroScenes(R) {
  const { y, mine, solo } = R, nm = R.m ? esc(R.m.name) : "", you = mine ? "Você" : solo ? nm : "A galera", L = [];
  const i = (d, html, cls = "", tag = "p") => `<${tag} class="sh-i ${cls}" style="--d:${d}s;--c:${Math.max(...html.replace(/<[^>]+>/g, "").split(/\s+/).map((x) => x.length), 1)}">${html}</${tag}>`;
  const big = (d, n, u, cls = "") => `<div class="sh-row">${i(d, `<span data-n="${Math.round(n)}">${Math.round(n).toLocaleString("pt-BR")}</span>`, `sh-big ${cls}`, "b")}${i(d + 0.2, u, "sh-u", "span")}</div>`;
  const add = (cls, ms, art, html, more = {}) => L.push({ cls, ms, art: art ? heroArt(art) || artUrl(art) : "", html, ...more });
  // texto de um lado, imagem do outro (no celular, um embaixo do outro)
  const split = (cls, ms, art, k, head, lead, vis, more) => add(`split ${cls}`, ms, art, `<div class="sh-tx">${i(0.1, k, "sh-k")}${head}${lead.filter(Boolean).map((t, n) => i(0.9 + n * 0.4, t, "sh-l")).join("")}</div><div class="sh-vi">${vis}</div>`, more);
  const wide = (cls, ms, art, k, t, vis, more) => add(`wide ${cls}`, ms, art, `${i(0.1, k, "sh-k")}${i(0.3, t, "sh-word s", "h2")}<div class="sh-vi">${vis}</div>`, more);
  const word = (t, s = "") => i(0.3, t, `sh-word ${s}`, "h2"), G = (e) => gameById(e.game_id), wall = retroWall(R.games), g1 = R.top[0], cur = String(new Date().getFullYear()) === y;
  // abertura
  add("open", 4600, null, `${solo ? i(0.2, avatar(R.m, "xl"), "", "div") : i(0.2, S.members.map((m) => avatar(m, "lg")).join(""), "sh-avs", "div")}${i(0.4, "Retrospectiva", "sh-k")}${i(0.6, y, "sh-year", "h2")}${i(1.2, mine ? `${esc(R.m.name)}, este foi o seu ano.` : solo ? `Este foi o ano de ${nm}.` : "Este foi o ano da galera.", "sh-l")}`, { wall });
  // os jogos
  const gs = R.games.slice().sort((a, b) => R.doneIds.has(b.id) - R.doneIds.has(a.id)).slice(0, 15), nz = new Set(R.done.map((e) => e.game_id)).size, cols = gs.length <= 4 ? gs.length : gs.length <= 8 ? 4 : 5;
  split("games", nz ? 6800 : 5200, null, mine ? "Os jogos do seu ano" : "Os jogos do ano", big(0.3, R.games.length, R.games.length === 1 ? "jogo" : "jogos"), [nz ? `${nz === 1 ? "<b>1</b> chegou" : `<b>${nz}</b> chegaram`} ao fim.` : "", moreThan(R.games.length, R.prev?.games, R) ? `São ${moreThan(R.games.length, R.prev.games, R)}.` : ""], `<div class="sh-fan st" style="--n:${cols}">${gs.map((g) => `<span class="${nz && !R.doneIds.has(g.id) ? "dim" : ""}">${yc(g)}</span>`).join("")}</div>`);
  // as horas
  if (R.hours >= 10 && R.hTop.length) split("hours", 6400, R.hTop[0].g, "O tempo de jogo", big(0.3, R.hours, "horas"), [R.hours >= 48 ? `São <b>${Math.round(R.hours / 24)} dias</b> sem parar.` : "", solo ? "" : `<span class="sh-pp">${R.per.filter((p) => p.h).slice(0, 5).map((p) => `<span>${avatar(p.m, "sm")}${fmtH(p.h)}</span>`).join("")}</span>`], yrHours(R, 1));
  // o gênero
  if (R.genres.length > 1) split("genre", 5600, R.genres[0].g, mine ? "O gênero do seu ano" : "O gênero do ano", word(esc(R.genres[0].name)), [`<b>${R.genres[0].pct}%</b> ${mine ? "do que você jogou" : "dos jogos avaliados"}.`], yrGenres(R));
  // mês a mês
  const mg = R.months[R.bestM]; if (R.months.filter((l) => l.length).length > 3) wide("month", 6000, mg.find((x) => x.g.id !== g1?.g.id)?.g || mg[0].g, "Mês a mês", R.topM ? `${cap1(MONTHS_FULL[R.bestM])} foi o mês mais cheio` : "O ano em capas", yrMonths(R));
  // lançamentos e clássicos
  if (R.eras.length > 1 && R.aged.length > 4) { const n0 = R.aged.filter((g) => year(g) === y).length, o = R.aged[0]; split("eras", 6000, o, "Lançamentos e clássicos", n0 ? big(0.3, n0, n0 === 1 ? `lançamento<br>de ${y}` : `lançamentos<br>de ${y}`) : word("Só os clássicos", "s"), [`O mais antigo foi <b>${esc(o.title)}</b>, de ${year(o)}.`], yrEras(R)); }
  // recordes
  const rec = yrRecords(R).slice(0, 4); if (rec.length > 1) split("rec", 5800, rec[0][0], "Recordes", word(cur ? "Os recordes do ano" : `Os recordes de ${y}`, "s"), [R.spans.length > 1 ? `Em média, ${plural(Math.round(avg(R.spans.map((x) => x.d))), "dia", "dias")} do começo ao fim de um jogo.` : ""], yrTiles(rec, 1));
  // platinas
  if (R.tr.length > 1) split("plat gold", 6600, null, "As platinas", big(0.3, R.tr.length, "platinas", "gold"), [`${solo ? "Valem" : "Juntas, valem"} <b>${tPoints(R.tr)} pontos</b>${R.trPrev && R.tr.length > R.trPrev ? `, ${R.tr.length - R.trPrev} a mais que em ${+y - 1}` : ""}.`], `<div class="sh-pl st">${R.trs.slice().sort((a, b) => b.on.localeCompare(a.on)).slice(0, R.trs.length > 5 ? 6 : 3).map((t) => `<span class="pt-${t.tier}">${yc(tGame(t))}${tMedal(t.tier)}</span>`).join("")}</div>${i(1.8, tierRow(R.tr), "", "div")}`, { art: tArt(R.trs[1] || R.trs[0]) });
  if (R.tr.length) { const t = R.trs[0], one = R.tr.length === 1; add(`platr pt-${t.tier}`, 6200, null, `<span class="pt-rays"></span>${i(0.1, one ? "A platina do ano" : t.pct != null ? `A mais rara ${mine ? "delas" : "de todas"}` : "A mais difícil", "sh-k")}<span class="sh-i pop" style="--d:.6s">${tMedal(t.tier, "xl")}</span>${i(1.1, t.g ? gameLogo(t.g, "h2") : `<h2 class="logo-t">${esc(t.name)}</h2>`, "", "div")}${tBig(t) ? i(1.7, tName(t), "sh-word s pt-n1") : ""}${tRare(t) ? i(2.1, `${tRare(t)}.`, "sh-l") : ""}${i(2.5, [solo ? "" : tWho(t), tBits(t)].filter(Boolean).join(" · "), "pt-sl")}`, { art: tArt(t), ...(t.tier === "ultra" ? { conf: 900 } : {}) }); }
  // contra a crítica
  if (R.critic && (R.critic.love || R.critic.hate)) split("critic", 6200, (R.critic.love || R.critic.hate).g, "Contra a crítica", word(R.critic.m <= -2 ? "Mais exigente" : R.critic.m >= 2 ? "Mais generoso" : "Quase igual", "s"), [criticLine(R)], yrCritic(R, 1));
  // com o grupo
  if (R.vs && R.vs.l.length > 2) { const d = R.vs.l[0]; split("vs", 6200, G(d.e), mine ? "Você e a galera" : `${nm} e a galera`, `<div class="sh-duo">${i(0.3, `<b>${fmt(R.vs.me)}</b><small>${mine ? "sua média" : `média de ${nm}`}</small>`, "", "div")}${i(0.5, `<b>${fmt(R.vs.them)}</b><small>resto do grupo</small>`, "", "div")}</div>`, [Math.abs(d.e.rating - d.o) >= 1 ? `Onde mais discordaram: <b>${esc(G(d.e).title)}</b>.` : mine ? "Vocês quase nunca discordaram." : "Quase nunca discordaram."], yrCommon(R, 1)); }
  if (!solo && (R.treta || R.unan)) split("duel", 6200, (R.treta || R.unan).g, "Entre a galera", word(R.treta?.gap >= 2 ? (R.unan ? "Briga e acordo" : "Deu briga") : "Quase sempre de acordo", "s"), [R.treta ? `<b>${fmt(R.treta.gap)} pontos</b> de diferença em ${esc(R.treta.g.title)}.` : ""], yrDuel(R, 1));
  // decepção
  if (R.worst) add("worst art", 4800, R.worst.g, `${i(0.1, "A maior decepção", "sh-k")}${i(0.6, esc(R.worst.g.title), "sh-word s", "h2")}${i(1.2, `★ ${fmt(R.worst.v)}`, "sh-star low", "b")}`);
  // a review
  const q = R.quotes[0]; if (q) add("quote art", 6200, G(q), `${i(0.1, mine ? "Nas suas palavras" : "A review do ano", "sh-k")}<div class="sh-i" style="--d:.4s">${yrQuote(R, q)}</div>`);
  // prêmios da galera: um quadro só, com um vencedor revelado de cada vez
  const aw = R.awards || []; if (aw.length) wide("aw", 3200 + aw.length * 900, null, "A premiação", "Os premiados da galera", `<div class="sh-aw">${aw.map((a, k) => { const ws = a.rows.filter((x) => x.win); return `<div class="sh-i" style="--d:${(0.6 + k * 0.08).toFixed(2)}s;--e:${(1.5 + k * 0.9).toFixed(1)}s"><span class="rv-medal">${em(a.ic)}</span><span><b>${a.t}</b><small>${a.q}</small></span><span class="sh-win">${ws.slice(0, 3).map((x) => avatar(x.m, "sm")).join("")}<b>${ws.map((x) => esc(x.m.name)).join(" e ")}</b><small>${ws[0].v}</small></span></div>`; }).join("")}</div>`, { art: g1 ? artUrl(R.top[1]?.g || g1.g) : "" });
  // o título da pessoa e as conquistas
  if (R.persona) { const l = (R.ach || []).slice(0, 6), t = [0.1, mine ? `O seu título de ${y}` : `O título de ${nm}`]; if (l.length > 2) split("persona", 6200, null, t[1], `<span class="sh-i pop rv-medal" style="--d:.4s">${em(R.persona.ic)}</span>${i(0.8, R.persona.t, "sh-word s", "h2")}`, [R.persona.d], `${i(1.2, `${R.ach.length} conquistas no ano`, "sh-l")}${yrAch(l)}`, { art: memberBanner(R.m) }); else add("persona", 5400, null, `${i(...t, "sh-k")}<span class="sh-i pop rv-medal xl" style="--d:.5s">${em(R.persona.ic)}</span>${i(1, R.persona.t, "sh-word", "h2")}${i(1.5, R.persona.d, "sh-l")}`, { art: memberBanner(R.m) }); }
  // os melhores em cada critério
  if (R.crit.length > 2 && new Set(R.crit.map((x) => x.g.id)).size > 2) wide("crit", 7000, null, "Por critério", mine ? "O melhor de cada coisa" : "Os melhores em cada critério", yrCrit(R, 1), { art: artUrl(R.crit[0].g) });
  // contagem até o segundo lugar
  const cd = R.top.slice(1, 10); if (cd.length >= 2) { const n = cd.length, st = n > 5 ? 0.5 : 0.8, one = (x, k) => `<div class="sh-i rv-rk" style="--d:${(0.8 + (n - 1 - k) * st).toFixed(2)}s;${bgVar(artUrl(x.g))}">${yc(x.g)}<span><i>${k + 2}</i><b>${esc(x.g.title)}</b><em>★ ${fmt(x.v)}</em></span></div>`; wide("count", 2600 + n * st * 1000, null, mine ? "Os seus melhores" : solo ? `Os melhores de ${nm}` : "Os melhores da galera", `Do ${n + 1}º ao 2º lugar`, `<div class="rv-rks">${cd.slice(0, 4).map(one).join("")}</div>${n > 4 ? `<div class="rv-rks sm">${cd.slice(4).map((x, k) => one(x, k + 4)).join("")}</div>` : ""}`); }
  // jogo do ano
  if (g1) add("goty", 8600, g1.g, `<p class="sh-pre">${mine ? "E o seu jogo do ano é" : solo ? `E o jogo do ano de ${nm} é` : "E o jogo do ano da galera é"}</p><div class="sh-gt">${i(2.7, yc(g1.g), "pop", "div")}<div>${i(3, `${icon("trophy")} Jogo do ano de ${y}`, "sh-k")}${i(3.2, gameLogo(g1.g, "h2"), "", "div")}${i(3.7, `★ ${fmt(g1.v)}`, "sh-star", "b")}${solo ? (catChips(g1.votes[0]) ? i(4.2, catChips(g1.votes[0]), "cats", "div") : "") : i(4.2, votesRow(g1.votes), "", "div")}</div></div>`, { conf: 2750 });
  // o ano que vem
  if (R.next.length > 2) wide("next", 5800, null, `E em ${+y + 1}?`, `${plural(R.next.length, "jogo", "jogos")} ${mine ? "esperando por você" : solo ? `esperando por ${nm}` : "na mira da galera"}`, yrNext(R, 6, 1), { art: artUrl(R.next[0].g) });
  // fim
  const nums = [[R.games.length, "jogos"], R.hours >= 1 && [Math.round(R.hours).toLocaleString("pt-BR"), "horas"], [R.done.length, "zerados"], R.tr.length ? [R.tr.length, "platinas"] : R.avgR != null && [fmt(R.avgR), "nota média"]].filter(Boolean);
  add("end", 0, null, `<div class="sh-card">${g1 ? i(0.1, yc(g1.g), "", "div") : ""}<div>${i(0.2, `Retrospectiva de ${esc(retroName(R))}`, "sh-k")}${i(0.3, y, "sh-year", "h2")}<div class="sh-i sh-nums" style="--d:.5s">${nums.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>${R.top.length ? `<ol class="sh-i" style="--d:.7s">${R.top.slice(0, 5).map((x) => `<li><b>${esc(x.g.title)}</b><em>★ ${fmt(x.v)}</em></li>`).join("")}</ol>` : ""}${R.persona ? i(0.9, `${em(R.persona.ic)} ${R.persona.t}`, "sh-t") : ""}</div></div>
    <div class="sh-i sh-btns" style="--d:1.1s"><button class="btn primary" data-show="page">Ver o resumo completo</button><button class="btn" data-show="again">${icon("clock")} Ver de novo</button><button class="btn" data-show="copy">${icon("share")} Copiar resumo</button></div>`, { wall });
  return L;
}
let show = null;
function closeShow(back = true) {
  if (!show) return; const s = show; show = null; clearTimeout(s.t); s.el.remove(); document.body.classList.remove("showing"); $app().forEach((x) => (x.inert = false));
  if (back && history.state?.show) history.back();
  render(); s.from?.isConnected && s.from.focus();
}
const confetti = (wait) => { const cs = ["#e9b44c", "#a78bfa", "#eeedf3", "#5ea2f0"]; return `<div class="sh-conf" style="--w:${wait}ms">${Array.from({ length: 70 }, (_, k) => `<i style="left:${Math.round(Math.random() * 100)}%;--x:${Math.round((Math.random() - 0.5) * 160)}px;--r:${Math.round(360 + Math.random() * 900)}deg;--d:${(Math.random() * 1.4).toFixed(2)}s;--s:${(2.6 + Math.random() * 2).toFixed(1)}s;background:${cs[k % 4]}"></i>`).join("")}</div>`; };
const $app = () => [$top, $main].filter(Boolean);
function openRetro(scope, from) {
  if (show) return; const w = scope === "grupo" && /^#\/retro/.test(location.hash) && S.members.some((m) => m.id === ui.who) ? ui.who : "";
  ui.whoActive = w; const R = retroData(scope, w), L = retroScenes(R), y = R.y, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; ui.whoActive = "";
  if (!R.es.length) return;
  ui.retroText = retroText(R);
  const el = document.createElement("div"); el.className = "show"; el.dataset.area = scope; el.tabIndex = -1;
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Retrospectiva ${y}`);
  el.innerHTML = `<div class="sh-stage" aria-live="polite"></div><button class="sh-nav prev" data-show="prev" aria-label="Cena anterior">${icon("back")}</button><button class="sh-nav next" data-show="next" aria-label="Próxima cena">${icon("chev")}</button>
    <div class="sh-top"><div class="sh-seg">${L.map(() => "<i><u></u></i>").join("")}</div><div class="sh-bar"><span>${MARK} Retrospectiva ${y}</span><button class="ibtn" data-show="pause" aria-label="Pausar">${icon("pause")}</button><button class="ibtn" data-show="close" aria-label="Fechar">${icon("x")}</button></div></div>`;
  document.body.append(el); document.body.classList.add("showing"); $app().forEach((x) => (x.inert = true)); history.pushState({ show: 1 }, ""); el.focus();
  show = { el, from, i: -1, t: 0 };
  const stage = el.firstChild, segs = [...el.querySelectorAll(".sh-seg i")];
  const pause = (on = !el.classList.contains("paused")) => { el.classList.toggle("paused", on); const b = el.querySelector("[data-show=pause]"); b.innerHTML = icon(on ? "play" : "pause"); b.setAttribute("aria-label", on ? "Continuar" : "Pausar"); };
  const go = (n) => {
    if (!show || n < 0 || n >= L.length) return; clearTimeout(show.t); show.i = n; const s = L[n]; pause(false);
    const sc = document.createElement("section"); sc.className = `sh-s ${s.cls.replace(/(^| )(?!pt-)(\S+)/g, "$1s-$2")}`; sc.innerHTML = `${s.art ? `<div class="sh-bg" style="${bgVar(s.art)}"></div>` : ""}${s.late ? `<div class="sh-bg late" style="${bgVar(s.late)}"></div>` : ""}${s.wall || ""}<div class="sh-in">${s.html}</div>`;
    const old = [...stage.children]; stage.append(sc); setTimeout(() => old.forEach((o) => o.remove()), 550);
    segs.forEach((x, k) => { x.className = k < n ? "ok" : k === n ? "on" : ""; x.firstChild.style.animationDuration = `${s.ms || 1}ms`; });
    el.classList.toggle("last", n === L.length - 1); el.classList.toggle("first", !n);
    if (!calm) sc.querySelectorAll("[data-n]").forEach((x) => { const to = +x.dataset.n, t0 = performance.now() + 350, step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1300)); x.textContent = Math.round(to * (1 - (1 - k) ** 4)).toLocaleString("pt-BR"); if (k < 1 && x.isConnected) requestAnimationFrame(step); }; x.textContent = "0"; requestAnimationFrame(step); });
    if (s.conf && !calm) sc.insertAdjacentHTML("beforeend", confetti(s.conf));
    if (n === L.length - 1 && !w) markRetro(scope, y);
    const nx = L[n + 1]?.art || L[n + 1]?.late; if (nx) new Image().src = nx; // a próxima arte já chega pronta
  };
  el.addEventListener("animationend", (ev) => { if (ev.target.matches(".sh-seg .on u") && show && L[show.i].ms) go(show.i + 1); });
  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-show]"); if (!b) return; ev.stopPropagation();
    const a = b.dataset.show;
    if (a === "next") go(show.i + 1); else if (a === "prev") go(Math.max(0, show.i - 1)); else if (a === "pause") pause(); else if (a === "again") go(0); else if (a === "copy") copy(ui.retroText, "Resumo copiado! Cole no grupo de vocês.");
    else if (a === "page") { ui.year = y; history.replaceState(null, "", scope === "eu" ? "#/eu/retro" : "#/retro"); closeShow(false); scrollTo(0, 0); } else closeShow();
  });
  show.key = (ev) => { const k = ev.key; if (k === "Escape") closeShow(); else if (k === "ArrowRight") go(show.i + 1); else if (k === "ArrowLeft") go(Math.max(0, show.i - 1)); else if (k === " " && !ev.target.closest?.("button")) pause(); else return; ev.preventDefault(); ev.stopPropagation(); };
  show.hide = () => document.hidden && pause(true);
  go(0);
}
document.addEventListener("keydown", (ev) => show?.key?.(ev), true);
document.addEventListener("visibilitychange", () => show?.hide?.());
window.addEventListener("popstate", () => closeShow(false));

/* ============================ METAS (pessoais e do grupo) ============================ */
const GOAL_KINDS = [["zerar", "Zerar jogos", "🏁", "zerados"], ["avaliar", "Avaliar jogos", "⭐", "avaliados"], ["platinar", "Platinar jogos", "🏆", "platinas"], ["reviews", "Escrever reviews", "✍️", "reviews"], ["genero", "Zerar jogos de um gênero", "🧭", "zerados do gênero"], ["jogo", "Zerar um jogo específico", "🎮", "zerou"], ["comecar", "Começar jogos novos", "🚀", "começados"], ["comentar", "Comentar na galera", "💬", "comentários"], ["listas", "Colocar jogos em listas", "🗂️", "nas listas"], ["livre", "Meta livre (cada um marca o progresso)", "✏️", "feitos"]];
const GENRE_OPTS = ["Ação", "Aventura", "RPG", "Tiro", "Estratégia", "Simulação", "Plataforma", "Puzzle", "Corrida", "Esporte", "Luta", "Indie", "Casual", "MMO"];
const GOAL_PRESETS = [["Zerar 12 jogos no ano", "zerar", 12], ["Platinar 3 jogos", "platinar", 3], ["Escrever 10 reviews", "reviews", 10], ["Começar 5 jogos novos", "comecar", 5], ["Zerar 3 RPGs", "genero", 3, "RPG"], ["Avaliar 20 jogos", "avaliar", 20], ["Meta livre", "livre", 1]];
const gKind = (k) => GOAL_KINDS.find((x) => x[0] === k) || GOAL_KINDS[0];
const inRange = (d, g) => !!d && String(d).slice(0, 10) >= g.start_on && String(d).slice(0, 10) <= g.end_on;
function goalCount(g, uid) {
  const es = entriesBy(uid);
  if (g.kind === "avaliar") return es.filter((e) => isRated(e) && inRange(e.updated_at, g)).length;
  if (g.kind === "platinar") return es.filter((e) => isPlat(e) && inRange(e.platinum_on, g)).length;
  if (g.kind === "reviews") return es.filter((e) => isRated(e) && (e.review || "").trim() && inRange(e.updated_at, g)).length;
  if (g.kind === "genero") return es.filter((e) => e.status === "zerado" && inRange(zDate(e), g) && genresOf(gameById(e.game_id)).includes(g.genre)).length;
  if (g.kind === "comecar") return es.filter((e) => inRange(e.started_on, g)).length;
  if (g.kind === "comentar") return [...S.comments, ...S.entry_comments].filter((c) => c.user_id === uid && inRange(c.created_at, g)).length;
  if (g.kind === "listas") return S.list_items.filter((i) => i.added_by === uid && inRange(i.created_at, g)).length;
  if (g.kind === "livre") return +(S.goal_members.find((x) => x.goal_id === g.id && x.user_id === uid)?.progress || 0);
  if (g.kind === "jogo") return es.some((e) => e.game_id === g.game_id && e.status === "zerado" && inRange(zDate(e), g)) ? 1 : 0;
  return es.filter((e) => e.status === "zerado" && inRange(zDate(e), g)).length;
}
const goalPeople = (g, st = "aceito") => S.goal_members.filter((x) => x.goal_id === g.id && x.status === st).map((x) => member(x.user_id));
function goalProgress(g) {
  const ps = goalPeople(g), per = ps.map((m) => ({ m, n: goalCount(g, m.id) }));
  if (g.scope === "pessoal") { const n = goalCount(g, g.created_by); return { per: [{ m: member(g.created_by), n }], cur: n, target: g.target, done: n >= g.target, pct: Math.min(1, n / g.target) }; }
  if (g.mode === "juntos") { const cur = sum(per.map((p) => p.n)); return { per, cur, target: g.target, done: cur >= g.target, pct: Math.min(1, cur / g.target) }; }
  const ok = per.filter((p) => p.n >= g.target).length, n = Math.max(1, ps.length);
  return { per, cur: ok, target: ps.length, done: ps.length > 0 && ok === ps.length, pct: ok / n };
}
const goalDays = (g) => Math.ceil((new Date(g.end_on + "T23:59") - Date.now()) / 864e5);
const goalStatus = (g, pr = goalProgress(g)) => (pr.done ? "cumprida" : goalDays(g) < 0 ? "encerrada" : "ativa");
const myInvites = () => S.goal_members.filter((x) => x.user_id === S.me.id && x.status === "convidado").map((x) => ({ inv: x, g: S.goals.find((g) => g.id === x.goal_id) })).filter((x) => x.g && goalStatus(x.g) === "ativa");
const isIn = (g, uid = S.me.id) => S.goal_members.some((x) => x.goal_id === g.id && x.user_id === uid && x.status === "aceito");
function goalCard(g, compact = false) {
  const k = gKind(g.kind), pr = g.virtual ? (() => { const n = goalCount(g, g.created_by); return { per: [{ m: member(g.created_by), n }], cur: n, target: g.target, done: n >= g.target, pct: Math.min(1, n / g.target) }; })() : goalProgress(g);
  const st = goalStatus(g, pr), d = goalDays(g), owner = member(g.created_by), me = S.me.id;
  const invited = g.virtual ? [] : goalPeople(g, "convidado"), myInv = invited.some((m) => m.id === me), mine = g.created_by === me;
  const what = g.kind === "jogo" ? `Zerar ${esc(gameById(g.game_id)?.title || "o jogo")}` : g.kind === "genero" ? `${g.target} ${g.target === 1 ? "jogo" : "jogos"} de ${esc(g.genre || "")}` : `${g.target} ${k[3]}`;
  const unit = g.kind === "jogo" ? "zerou" : k[3];
  const bar = g.scope === "grupo" && g.mode === "juntos"
    ? `<div class="coll-bar">${pr.per.map((p) => (p.n ? `<i style="width:${(Math.min(p.n, g.target) / g.target) * 100}%;background:${safeColor(p.m.color)}" title="${esc(p.m.name)}: ${p.n}"></i>` : "")).join("")}</div>`
    : `<span class="meter lg"><i style="width:${pr.pct * 100}%"></i></span>`;
  const people = g.scope === "grupo" && !compact ? `<div class="gp">${pr.per.map((p) => `<div class="gp-r">${avatar(p.m, "xs")}<span>${esc(p.m.name)}</span>${g.mode === "cada" ? `<span class="meter sm"><i style="width:${Math.min(1, p.n / g.target) * 100}%"></i></span>` : ""}<b class="${g.mode === "cada" && p.n >= g.target ? "pos-t" : ""}">${g.kind === "jogo" ? (p.n ? "zerou" : "–") : `${p.n}${g.mode === "cada" ? `/${g.target}` : ""}`}</b></div>`).join("")}${invited.map((m) => `<div class="gp-r pend">${avatar(m, "xs")}<span>${esc(m.name)}</span><small>convidado</small></div>`).join("")}</div>` : "";
  const acts = g.virtual ? (g.created_by === me ? `<a class="btn sm" href="#/perfil" data-action="set-tab" data-k="perfil">Mudar meta</a>` : "")
    : myInv ? `<button class="btn sm primary" data-action="goal-accept" data-id="${g.id}">${icon("check")} Aceitar</button><button class="btn sm" data-action="goal-decline" data-id="${g.id}">Recusar</button>`
    : `${mine && g.scope === "grupo" && st === "ativa" ? `<button class="btn sm" data-action="goal-invite" data-id="${g.id}">${icon("plus")} Convidar</button>` : ""}${!mine && g.scope === "grupo" && !isIn(g) && st === "ativa" ? `<button class="btn sm primary" data-action="goal-join" data-id="${g.id}">Participar</button>` : ""}${!mine && isIn(g) ? `<button class="btn sm ghost" data-action="goal-leave" data-id="${g.id}">Sair</button>` : ""}${mine ? `<button class="btn sm ghost danger-t" data-action="goal-del" data-id="${g.id}">Excluir</button>` : ""}`;
  const myN = g.kind === "livre" && isIn(g) ? goalCount(g, me) : null;
  const step = myN != null && st === "ativa" ? `<span class="g-step"><button class="ibtn sm" data-action="goal-step" data-id="${g.id}" data-d="-1" aria-label="Diminuir" ${myN <= 0 ? "disabled" : ""}>−</button><b>${myN}</b><button class="ibtn sm" data-action="goal-step" data-id="${g.id}" data-d="1" aria-label="Aumentar">+</button><small>meu progresso</small></span>` : "";
  return `<article class="gl-card ${st} ${myInv ? "inv" : ""}">
    <header class="goal-h"><span class="goal-i">${em(k[2])}</span><div class="goal-t"><b>${esc(g.title)}</b><small>${g.scope === "grupo" ? `<span class="tag crown">Grupo · ${g.mode === "juntos" ? "juntos" : "cada um"}</span>` : `<span class="tag">Pessoal</span>`} ${g.scope === "grupo" ? `criada por ${esc(owner.name)}` : esc(owner.name)} · ${st === "cumprida" ? "cumprida" : st === "encerrada" ? "encerrada" : `até ${fmtDate(g.end_on)} · ${d === 0 ? "último dia" : `faltam ${d} ${d === 1 ? "dia" : "dias"}`}`}</small></div>
      <div class="goal-n"><b>${g.scope === "grupo" && g.mode === "cada" ? `${pr.cur}/${pr.target}` : `${Math.min(pr.cur, g.target)}/${g.target}`}</b><small>${g.scope === "grupo" && g.mode === "cada" ? "pessoas cumpriram" : unit}</small></div></header>
    ${myInv ? `<p class="goal-inv">${em("📩")} ${esc(member(S.goal_members.find((x) => x.goal_id === g.id && x.user_id === me)?.invited_by || g.created_by).name)} te convidou para esta meta: ${what}.</p>` : ""}
    ${g.note ? `<p class="goal-note">${esc(g.note)}</p>` : ""}
    ${bar}${people}
    ${acts || step ? `<footer class="goal-f">${step}${acts}</footer>` : ""}</article>`;
}
const GOAL_TABS = [["minhas", "target", "Minhas metas"], ["grupo", "users", "Metas do grupo"], ["convites", "mail", "Convites"]];
function viewGoals(t) {
  const tab = GOAL_TABS.some(([k]) => k === t) ? t : GOAL_TABS.some(([k]) => k === ui.goalTab) ? ui.goalTab : "minhas";
  const me = S.me.id, inv = myInvites(), act = (g) => goalStatus(g) === "ativa";
  const byDate2 = (a, b) => String(a.end_on).localeCompare(String(b.end_on));
  let body = "";
  if (!S.hasGoals) body = `<p class="note warn">${icon("x")} As metas precisam da atualização 13 no Supabase (arquivo supabase/atualizacao-13.sql).</p>`;
  else if (tab === "minhas") {
    const mine = [...S.goals.filter((g) => (g.scope === "pessoal" && g.created_by === me) || (g.scope === "grupo" && isIn(g)))];
    const a = mine.filter(act).sort(byDate2), done = mine.filter((g) => !act(g));
    body = `${a.length ? `<div class="goals2">${a.map((g) => goalCard(g)).join("")}</div>` : card("Comece por uma destas", `<p class="muted small">Você ainda não tem meta ativa. Escolha um modelo e ajuste do seu jeito, ou crie do zero em “Nova meta”.</p><div class="chips">${GOAL_PRESETS.map(([l, k], i) => `<button class="chip" data-action="goal-new" data-scope="pessoal" data-preset="${i}">${em(gKind(k)[2])} ${l}</button>`).join("")}</div>`, { ico: "target" })}${done.length ? `<h3 class="set-h">Cumpridas e encerradas</h3><div class="goals2">${done.map((g) => goalCard(g, true)).join("")}</div>` : ""}`;
  } else if (tab === "grupo") {
    const gg = S.goals.filter((g) => g.scope === "grupo"), a = gg.filter(act).sort(byDate2), done = gg.filter((g) => !act(g));
    const others = S.goals.filter((g) => g.scope === "pessoal" && g.created_by !== me && act(g));
    body = `${a.length ? `<div class="goals2">${a.map((g) => goalCard(g)).join("")}</div>` : empty("Nenhuma meta do grupo ativa. Crie uma e convide a galera!", `<button class="btn primary" data-action="goal-new" data-scope="grupo">${icon("plus")} Nova meta do grupo</button>`)}
      ${others.length ? `<h3 class="set-h">Metas pessoais da galera</h3><div class="goals2">${others.map((g) => goalCard(g, true)).join("")}</div>` : ""}
      ${done.length ? `<h3 class="set-h">Cumpridas e encerradas</h3><div class="goals2">${done.map((g) => goalCard(g, true)).join("")}</div>` : ""}`;
  } else {
    const past = S.goal_members.filter((x) => x.user_id === me && x.status !== "convidado" && x.invited_by && x.invited_by !== me).map((x) => S.goals.find((g) => g.id === x.goal_id)).filter(Boolean).slice(0, 6);
    body = `${inv.length ? `<div class="goals2">${inv.map(({ g }) => goalCard(g)).join("")}</div>` : empty("Nenhum convite pendente. Quando alguém te chamar para uma meta do grupo, aparece aqui e no sininho.")}
      ${past.length ? `<h3 class="set-h">Convites respondidos</h3><div class="goals2">${past.map((g) => goalCard(g, true)).join("")}</div>` : ""}`;
  }
  return `${pageHead(tab === "minhas" ? "eu" : "grupo", "Metas", "Declare suas metas, crie metas para o grupo e convide a galera.", `<button class="btn primary" data-action="goal-new" data-scope="${tab === "grupo" ? "grupo" : "pessoal"}">${icon("plus")} Nova meta</button>`, { hero: tab === "minhas" ? heroOf(["Estou jogando", entriesBy(me).filter((e) => e.status === "jogando").sort(byDate("updated_at"))], ["Meu último zerado", lastZerado(entriesBy(me))]) : heroOf(["Último zerado do grupo", lastZerado(S.entries.filter(isRated))]) })}
    ${tabBar(GOAL_TABS.map(([k, ic, l]) => ({ l, ic, on: tab === k, href: `#/metas/${k}`, n: k === "minhas" ? S.goals.filter((g) => act(g) && ((g.scope === "pessoal" && g.created_by === me) || (g.scope === "grupo" && isIn(g)))).length : k === "grupo" ? S.goals.filter((g) => g.scope === "grupo" && act(g)).length : inv.length })))}
    ${body}`;
}
function openGoalModal(scope = "pessoal", inviteFor = null) {
  if (inviteFor) {
    const g = S.goals.find((x) => x.id === inviteFor), inG = new Set(S.goal_members.filter((x) => x.goal_id === inviteFor).map((x) => x.user_id)), cand = S.members.filter((m) => !inG.has(m.id));
    $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div><div class="modal sm" role="dialog" aria-modal="true"><header class="modal-h"><div class="row-t"><h2>Convidar para a meta</h2><small class="muted">${esc(g?.title || "")}</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <form data-form="goal-invite" data-id="${inviteFor}" class="modal-b form">${cand.length ? `<div class="chips">${cand.map((m) => `<label class="chip"><input type="checkbox" class="sr" name="u" value="${m.id}" checked>${avatar(m, "xs")}${esc(m.name)}</label>`).join("")}</div>` : `<p class="muted">Todo mundo já está nessa meta.</p>`}
      <footer class="modal-f"><span class="grow"></span><button type="button" class="btn" data-action="close-modal">Cancelar</button>${cand.length ? `<button class="btn primary">Enviar convites</button>` : ""}</footer></form></div>`;
    return;
  }
  const y = new Date().getFullYear(), others = S.members.filter((m) => m.id !== S.me.id);
  const games = S.games.slice().sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div><div class="modal" role="dialog" aria-modal="true">
    <header class="modal-h"><div class="row-t"><h2>Nova meta</h2><small class="muted">O progresso é calculado sozinho com as avaliações e datas.</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
    <form data-form="goal" class="modal-b form goal-form">
      <fieldset><legend>Para quem é</legend><div class="chips"><label class="chip"><input type="radio" class="sr" name="scope" value="pessoal" ${scope === "pessoal" ? "checked" : ""}>${em("🎯")} Só minha</label><label class="chip"><input type="radio" class="sr" name="scope" value="grupo" ${scope === "grupo" ? "checked" : ""}>${em("👥")} Do grupo</label></div></fieldset>
      <fieldset><legend>Modelos prontos <small class="muted">· ou monte do seu jeito embaixo</small></legend><div class="chips">${GOAL_PRESETS.map(([l, k, t, gen], i) => `<button type="button" class="chip" data-action="goal-preset" data-i="${i}">${em(gKind(k)[2])} ${l}</button>`).join("")}</div></fieldset>
      <div class="f2"><label>O que fazer<select name="kind">${GOAL_KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><label class="g-target">Quantos<input type="number" name="target" min="1" max="1000" value="5"></label></div>
      <label class="g-genre">Gênero<select name="genre">${GENRE_OPTS.map((x) => `<option>${x}</option>`).join("")}</select></label>
      <label class="g-game">Jogo<select name="game_id">${games.map((g) => `<option value="${g.id}">${esc(g.title)}</option>`).join("")}</select></label>
      <fieldset class="g-mode"><legend>Como conta no grupo</legend><div class="chips"><label class="chip"><input type="radio" class="sr" name="mode" value="juntos" checked>Juntos (somando todo mundo)</label><label class="chip"><input type="radio" class="sr" name="mode" value="cada">Cada um tem que cumprir</label></div></fieldset>
      <div class="f2"><label>Começa em<input type="date" name="start_on" value="${todayISO()}"></label><label>Termina em<input type="date" name="end_on" value="${y}-12-31" required></label></div>
      <p class="g-free muted small">Na meta livre vale qualquer coisa (ex.: “Terminar a trilogia Mass Effect”, “Jogar 1 jogo de terror por mês”). Cada participante aumenta o próprio progresso no cartão da meta.</p>
      <label>Nome da meta <small class="muted">(opcional, a gente sugere um; obrigatório na meta livre)</small><input name="title" maxlength="80" placeholder="Ex.: Zerar 5 jogos até o fim do ano"></label>
      <label>Recado <small class="muted">(opcional)</small><input name="note" maxlength="300" placeholder="Ex.: Vale qualquer jogo, desde que zere de verdade!"></label>
      ${others.length ? `<fieldset class="g-inv"><legend>Convidar <small class="muted">· recebem no sininho e escolhem se participam</small></legend><div class="chips">${others.map((m) => `<label class="chip"><input type="checkbox" class="sr" name="invite" value="${m.id}" checked>${avatar(m, "xs")}${esc(m.name)}</label>`).join("")}</div></fieldset>` : ""}
      <footer class="modal-f"><span class="grow"></span><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary">Criar meta</button></footer>
    </form></div>`;
}
// linha compacta de meta (para os painéis)
function goalMini(g) {
  const k = gKind(g.kind), own = g.scope === "pessoal" || g.virtual, n = own ? goalCount(g, g.created_by === S.me.id ? S.me.id : g.created_by) : goalCount(g, S.me.id), pr = g.virtual ? { pct: Math.min(1, n / g.target) } : goalProgress(g);
  const pct = g.scope === "grupo" && g.mode === "juntos" ? pr.pct : Math.min(1, n / g.target);
  const lbl2 = g.scope === "grupo" && g.mode === "juntos" ? `${Math.min(goalProgress(g).cur, g.target)}/${g.target}` : `${Math.min(n, g.target)}/${g.target}`;
  return `<a href="#/metas" class="gm-r"><span class="gm-i">${em(k[2])}</span><span class="gm-t"><b>${esc(g.title)}</b><small>${g.scope === "grupo" ? `Grupo · ${g.mode === "juntos" ? "juntos" : "cada um"} · ` : ""}até ${fmtDate(g.end_on)}</small><span class="meter sm"><i style="width:${pct * 100}%"></i></span></span><em>${lbl2}</em></a>`;
}
function goalAutoTitle(d) {
  const t = +d.target || 1, k = gKind(d.kind);
  if (d.kind === "jogo") return `Zerar ${gameById(d.game_id)?.title || "o jogo"}`;
  if (d.kind === "genero") return `Zerar ${t} ${t === 1 ? "jogo" : "jogos"} de ${d.genre}`;
  const pl = (a, b) => (t === 1 ? a : b), jt = d.scope === "grupo" && d.mode === "juntos" ? " juntos" : "";
  if (d.kind === "comecar") return `Começar ${t} ${pl("jogo novo", "jogos novos")}${jt}`;
  if (d.kind === "comentar") return `Fazer ${t} ${pl("comentário", "comentários")}${jt}`;
  if (d.kind === "listas") return `Colocar ${t} ${pl("jogo", "jogos")} em listas${jt}`;
  return `${k[1].split(" ")[0]} ${t} ${k[1].split(" ").slice(1).join(" ")}`.replace(/jogos$/, t === 1 ? "jogo" : "jogos").replace(/reviews$/, t === 1 ? "review" : "reviews") + (d.scope === "grupo" && d.mode === "juntos" ? " juntos" : "");
}

/* ---------- listas da galera ---------- */
const listItems = (lid) => S.list_items.filter((i) => i.list_id === lid && gameById(i.game_id)).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
const LISTS_SQL_NOTE = () => (S.hasLists ? "" : `<p class="note warn">${icon("x")} As listas precisam da atualização 10 no Supabase (arquivo supabase/atualizacao-10.sql).</p>`);
function viewLists(id) {
  if (id) return viewList(id);
  const lists = S.lists.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return `${pageHead("grupo", "Listas", "Listas temáticas da galera. Qualquer um pode colocar jogos em qualquer lista.", S.hasLists ? `<button class="btn primary" data-action="new-list">${icon("plus")} Nova lista</button>` : "", { hero: heroOf(["O último colocado numa lista", S.list_items.slice().sort(byDate("created_at"))]) })}
    ${LISTS_SQL_NOTE()}
    ${lists.length ? `<div class="lgrid">${lists.map((l) => { const it = listItems(l.id), m = member(l.created_by); return `<a href="#/listas/${l.id}" class="lcard">
      <div class="lcard-c">${it.slice(0, 5).map((i) => cover(gameById(i.game_id), "", { link: false })).join("") || `<span class="muted small">Lista vazia</span>`}</div>
      <div class="lcard-t"><b>${esc(l.title)}</b>${l.description ? `<small>${esc(l.description)}</small>` : ""}<span class="lcard-m">${avatar(m, "xs")} ${esc(m.name)} · ${it.length} ${it.length === 1 ? "jogo" : "jogos"}</span></div></a>`; }).join("")}</div>`
      : empty("Nenhuma lista ainda. Que tal “Melhores para jogar junto” ou “Para zerar num fim de semana”?", S.hasLists ? `<button class="btn primary" data-action="new-list">${icon("plus")} Criar a primeira lista</button>` : "")}`;
}
function viewList(id) {
  const l = S.lists.find((x) => x.id === id);
  if (!l) return empty("Lista não encontrada.", `<a class="btn" href="#/listas">Ver listas</a>`);
  const it = listItems(l.id), m = member(l.created_by), mine = l.created_by === S.me.id;
  return `${pageHead("grupo", esc(l.title), `${l.description ? esc(l.description) + " · " : ""}criada por ${esc(m.name)} · ${it.length} ${it.length === 1 ? "jogo" : "jogos"}`, `<a class="btn" href="#/listas">${icon("back")} Listas</a><button class="btn primary" data-action="list-add-game" data-id="${l.id}">${icon("plus")} Colocar jogo</button>${mine ? `<button class="btn" data-action="edit-list" data-id="${l.id}">Editar</button><button class="btn danger" data-action="delete-list" data-id="${l.id}">Excluir</button>` : ""}`, { hero: heroOf(["O último colocado aqui", it.slice().reverse()]) })}
    ${it.length ? `<div class="cgrid">${it.map((i, n) => { const g = gameById(i.game_id), by = member(i.added_by), canRm = i.added_by === S.me.id || mine; return `<article class="ccard">${cover(g, "", { inner: `<span class="pd-n">${n + 1}</span>${gameAvg(g.id) != null ? `<span class="cv-score">★ ${fmt(gameAvg(g.id))}</span>` : ""}` })}<a href="#/jogo/${g.id}" class="cc-t">${esc(g.title)}</a><span class="cc-s">${avatar(by, "xs")} ${esc(by.name)}${canRm ? ` · <button class="linkbtn" data-action="list-rm" data-l="${l.id}" data-g="${g.id}">tirar</button>` : ""}</span>${i.note ? `<small class="lnote">“${esc(i.note)}”</small>` : ""}</article>`; }).join("")}</div>`
      : empty("Lista vazia. Coloque o primeiro jogo!", `<button class="btn primary" data-action="list-add-game" data-id="${l.id}">${icon("plus")} Colocar jogo</button>`)}`;
}
function openListModal(l) {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal sm" role="dialog" aria-modal="true">
      <header class="modal-h"><div class="row-t"><h2>${l ? "Editar lista" : "Nova lista"}</h2></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <form data-form="list" ${l ? `data-id="${l.id}"` : ""} ${ui.listForGame ? `data-game="${ui.listForGame}"` : ""} class="modal-b form">
        <label>Nome da lista<input name="title" required maxlength="80" value="${esc(l?.title || "")}" placeholder="Ex.: Melhores para jogar junto"></label>
        <label>Descrição <small class="muted">(opcional)</small><textarea name="description" rows="2" maxlength="300">${esc(l?.description || "")}</textarea></label>
        <footer class="modal-f"><span class="grow"></span><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary">${l ? "Salvar" : "Criar lista"}</button></footer>
      </form></div>`;
  $modal.querySelector("input[name=title]").focus();
}
// colocar um jogo do site numa lista (busca entre os jogos do site)
function openListAddGame(lid) {
  ui.listQ = ""; ui.listTarget = lid;
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal" role="dialog" aria-modal="true">
      <header class="modal-h"><div class="row-t"><h2>Colocar jogo na lista</h2><small class="muted">${esc(S.lists.find((x) => x.id === lid)?.title || "")}</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <div class="modal-b"><div class="search"><span class="search-i">${icon("search")}</span><input id="list-q" type="search" placeholder="Buscar entre os jogos do site…" autocomplete="off"></div>
        <label class="form-note">Comentário <small class="muted">(opcional, aparece embaixo do jogo)</small><input id="list-note" maxlength="200" placeholder="Ex.: Só dá pra jogar em dupla!"></label>
        <div id="list-res" class="add-res">${listAddRows(lid, "")}</div>
        <p class="muted small">Não achou? Adicione o jogo no site pelo botão + e depois coloque aqui.</p></div></div>`;
  document.getElementById("list-q").focus();
}
function listAddRows(lid, q) {
  const inList = new Set(S.list_items.filter((i) => i.list_id === lid).map((i) => i.game_id));
  const games = S.games.filter((g) => !q || g.title.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (myEntry(b.id) ? 1 : 0) - (myEntry(a.id) ? 1 : 0) || a.title.localeCompare(b.title, "pt-BR")).slice(0, 30);
  return games.map((g) => `<div class="ares">${cover(g, "c-xs", { link: false })}<span class="row-t"><b>${esc(g.title)}</b><small>${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</small></span>${inList.has(g.id) ? `<span class="pill st-zerado">Já está</span>` : `<button class="btn sm primary" data-action="list-put" data-l="${lid}" data-g="${g.id}">${icon("plus")} Colocar</button>`}</div>`).join("") || `<p class="muted">Nenhum jogo com esse nome no site.</p>`;
}
// da página do jogo: escolher em qual lista colocar
function openPickList(gid) {
  const g = gameById(gid);
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal sm" role="dialog" aria-modal="true">
      <header class="modal-h">${cover(g, "c-xs", { link: false })}<div class="row-t"><h2>Colocar numa lista</h2><small class="muted">${esc(g.title)}</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <div class="modal-b">${S.lists.length ? `<div class="rows">${S.lists.map((l) => { const has = S.list_items.some((i) => i.list_id === l.id && i.game_id === gid); return `<div class="row"><span class="row-t"><b>${esc(l.title)}</b><small>${listItems(l.id).length} jogos</small></span>${has ? `<span class="pill st-zerado">Já está</span>` : `<button class="btn sm primary" data-action="list-put" data-l="${l.id}" data-g="${gid}">${icon("plus")} Colocar</button>`}</div>`; }).join("")}</div>` : `<p class="muted">Ainda não tem nenhuma lista.</p>`}
        <button class="btn" data-action="new-list" data-game="${gid}">${icon("plus")} Criar uma lista nova com este jogo</button></div></div>`;
}

/* ============================ QUANTO UM JOGO COMBINA ============================ */
// características dos jogos ficam guardadas no navegador; o cálculo é todo feito aqui, sem servidor
const FIT_MIN = 3; // jogos que a pessoa precisa ter para o gosto dela contar
let TD = { r: {}, n: {}, c: {}, x: {} }; try { TD = { ...TD, ...JSON.parse(localStorage.getItem("miudinhos-gosto-2") || "{}") }; } catch {}
let tasteVer = 0, fitMemo = { S: null, v: -1, p: new Map(), f: new Map() }, nameBudget = 90;
const tasteBusy = new Map(); let tasteChain = Promise.resolve();
function saveTaste() {
  tasteVer++;
  const ids = Object.keys(TD.r); if (ids.length > 1500) ids.slice(0, ids.length - 1500).forEach((k) => delete TD.r[k]);
  try { localStorage.setItem("miudinhos-gosto-2", JSON.stringify(TD)); } catch { TD.c = {}; try { localStorage.setItem("miudinhos-gosto-2", JSON.stringify(TD)); } catch {} }
}
const PT_GENRE = Object.fromEntries(Object.entries(Taste.TRAITS).filter(([k]) => k.startsWith("g:")).map(([k, [l]]) => [l, k]));
// item: { g } jogo do site, { appid, name } só da Steam, { rec } do catálogo
function recOf(x) {
  if (x.rec) return TD.r[x.rec];
  const r = x.g?.rawg_id ? TD.r[x.g.rawg_id] : TD.r[TD.n[Taste.nameKey(x.g?.title || x.name || "")]];
  if (r) return r;
  const t = x.g ? genresOf(x.g).map((k) => PT_GENRE[k]).filter(Boolean) : [];
  return t.length ? { t, mc: x.g.metacritic || 0, s: 0, weak: true } : null;
}
function memo() { if (fitMemo.S !== S || fitMemo.v !== tasteVer) fitMemo = { S, v: tasteVer, p: new Map(), f: new Map() }; return fitMemo; }
// jogos que contam no gosto: os de Meus jogos e os mais jogados da Steam que ainda não estão lá
function tasteItems(uid) {
  const es = entriesBy(uid).filter(isPlayed).map((e) => ({ e, g: gameById(e.game_id) })).filter((x) => x.g), have = new Set(es.map((x) => steamId(x.g)).filter(Boolean));
  const lib = libOf(uid).filter((l) => l.playtime >= 600 && !have.has(l.appid)).sort((a, b) => b.playtime - a.playtime).slice(0, 20).map((l) => ({ e: { hours: l.playtime / 60 }, appid: l.appid, name: l.name }));
  return [...es, ...lib];
}
function tasteOf(uid) {
  const m = memo(); if (m.p.has(uid)) return m.p.get(uid);
  const p = Taste.profile(tasteItems(uid).map((x) => ({ e: x.e, n: x.g?.title || cleanName(x.name), t: recOf(x)?.t || [] })));
  m.p.set(uid, p); return p;
}
const hasTaste = (uid) => tasteOf(uid).n >= FIT_MIN;
const playedBy = (uid, x) => (x.g ? S.entries.some((e) => e.user_id === uid && e.game_id === x.g.id && isPlayed(e)) : false);
const itemKey = (x) => (x.rec ? "r" + x.rec : x.g ? "g" + x.g.id : "a" + x.appid);
// quanto combina com essas pessoas (só quem ainda não jogou e já tem gosto conhecido)
function fit(x, uids) {
  const m = memo(), key = itemKey(x) + "|" + uids.join(); if (m.f.has(key)) return m.f.get(key);
  const r = recOf(x); let out = null;
  if (r?.t.length) {
    const per = uids.filter((u) => hasTaste(u) && !playedBy(u, x)).map((u) => ({ u, m: Taste.match(tasteOf(u), r.t, Taste.qualityOf(r)) })).filter((y) => y.m);
    if (per.length) { const why = {}; per.forEach((y) => y.m.why.forEach((w, i) => (why[w] = (why[w] || 0) + 3 - i))); out = { pct: Taste.together(per.map((y) => y.m.pct)), per, why: Object.entries(why).sort((a, b) => b[1] - a[1]).map(([w]) => w).slice(0, 3), like: per.map((y) => y.m.like).find(Boolean) || "", weak: !!r.weak }; }
  }
  m.f.set(key, out); return out;
}
const isTogether = (x) => { const r = recOf(x); return !!r && !r.weak && (r.t.includes("co-op") || r.t.includes("multiplayer") || r.t.includes("pvp")); };
const fitPill = (f, txt = "") => (f ? `<span class="fit ${f.pct >= 80 ? "hi" : f.pct >= 60 ? "ok" : "lo"}" title="${esc(f.why.length ? "Combina por: " + f.why.join(", ") : "Pouco do que vocês costumam curtir")}">${icon("thumb")} ${f.pct}%${txt}</span>` : "");
// busca no catálogo as características que faltam (em lote pelo código, uma a uma pelo nome)
async function loadTraits(items) {
  if (!hasRawg()) return false;
  const ids = [...new Set(items.map((x) => x.g?.rawg_id).filter((id) => id && !TD.r[id]))];
  const names = uniqBy(items.filter((x) => !x.rec && !x.g?.rawg_id).map((x) => cleanName(x.g?.title || x.name || "")), Taste.nameKey).filter((n) => n && !(Taste.nameKey(n) in TD.n)).slice(0, Math.max(0, nameBudget));
  if (!ids.length && !names.length) return false;
  nameBudget -= names.length;
  if (ids.length) { (await Taste.byIds(ids)).forEach((r) => (TD.r[r.id] = r)); ids.forEach((id) => (TD.r[id] ||= { id, n: "", t: [], r: "", mc: 0, s: 0, img: "", p: [] })); }
  const q = names.slice(); await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) { const n = q.shift(); try { const r = await Taste.byName(n); TD.n[Taste.nameKey(n)] = r?.id || 0; if (r) TD.r[r.id] = r; } catch { /* tenta de novo na próxima visita */ } } }));
  saveTaste(); return true;
}
const poolKey = (uids) => uids.slice().sort().join();
// prepara tudo para essas pessoas: gosto de cada uma, jogos parados da Steam e sugestões do catálogo (guardadas por 3 dias)
function needTaste(uids, { catalog = false, extra = [] } = {}) {
  const key = poolKey(uids) + "|" + catalog + "|" + extra.length; if (!uids.length || !hasRawg()) return Promise.resolve(); if (tasteBusy.has(key)) return tasteBusy.get(key);
  // um de cada vez: o segundo pedido aproveita o que o primeiro já buscou
  const job = tasteChain = tasteChain.then(async () => {
    if (await loadTraits([...uids.flatMap(tasteItems), ...S.games.map((g) => ({ g }))])) redrawTaste();
    const c = TD.c[poolKey(uids)], sig = uids.map((u) => tasteOf(u).n).join();
    if (catalog && uids.some(hasTaste) && !(c && c.sig === sig && Date.now() - c.at < 3 * 864e5)) {
      const pref = {}; uids.filter(hasTaste).forEach((u) => Object.entries(tasteOf(u).pref).forEach(([k, v]) => (pref[k] = (pref[k] || 0) + v)));
      const list = await Taste.candidates(pref); list.forEach((r) => (TD.r[r.id] ||= r));
      const k = Object.keys(TD.c); if (k.length > 12) delete TD.c[k[0]];
      TD.c[poolKey(uids)] = { at: Date.now(), sig, ids: list.map((r) => r.id) }; saveTaste(); redrawTaste();
    }
    if (extra.length && await loadTraits(extra)) redrawTaste();
  }).catch((e) => { console.warn("Combina:", e.message); redrawTaste(); });
  tasteBusy.set(key, job); return job;
}
const redrawTaste = () => { if (!userBusy() && /^#\/(eu\/stats|stats|sorteio|desejos|jogo\/|jogos)/.test(location.hash)) { const y = scrollY; render(); scrollTo(0, y); } };
const nopeKey = () => `miudinhos-nao-quero-${S.me.id}`;
const nopes = () => { try { return new Set(JSON.parse(localStorage.getItem(nopeKey()) || "[]")); } catch { return new Set(); } };
const onPlat = (r, uids) => { const want = new Set(["pc"]); uids.forEach((u) => (member(u).platforms || "").split(",").forEach((p) => { const k = p.toLowerCase(); if (/playstation/.test(k)) want.add("playstation"); if (/xbox/.test(k)) want.add("xbox"); if (/nintendo|switch/.test(k)) want.add("nintendo"); if (/celular/.test(k)) want.add("android").add("ios"); })); return !r.p?.length || r.p.some((p) => want.has(p)); };
// sugestões de jogos que ninguém dessas pessoas jogou (inclui os que outro amigo já avaliou)
function recsFor(uids, n = 18, coop = !!ui.coop) {
  const who = uids.filter(hasTaste); if (!who.length) return [];
  const key = "recs|" + poolKey(uids) + "|" + coop + "|" + n, m = memo(); if (m.f.has(key)) return m.f.get(key);
  const no = nopes(), had = new Set(uids.flatMap((u) => entriesBy(u)).map((e) => gameById(e.game_id)).filter(Boolean).flatMap((g) => [g.rawg_id, Taste.baseKey(g.title)]));
  uids.forEach((u) => libOf(u).forEach((l) => (uids.length === 1 || l.playtime >= 120) && had.add(Taste.baseKey(l.name))));
  const pool = [...new Set([...(TD.c[poolKey(uids)]?.ids || []), ...S.games.map((g) => g.rawg_id).filter(Boolean)])].map((id) => TD.r[id]).filter((r) => r?.t.length && r.n);
  const out = Taste.recommend(pool, who.map(tasteOf), { n, skip: (r) => no.has(r.id) || had.has(r.id) || had.has(Taste.baseKey(r.n)) || !onPlat(r, uids) || (coop && !isTogether({ rec: r.id })) }).map(({ g }) => ({ rec: g.id, name: g.n, g: S.games.find((x) => x.rawg_id === g.id) || null }));
  m.f.set(key, out); return out;
}
const NOT_GAME = /\b(demo|playtest|soundtrack|dedicated server|test server|public test|benchmark|sdk|artbook|editor|steamvr|wallpaper engine|soundpad|rpg maker|aseprite|crosshair|fps monitor|vtube|obs studio)\b/i;
const realGames = (uid) => libOf(uid).filter((l) => !NOT_GAME.test(l.name));
// parados na Steam (menos de 2 h) que têm tudo para agradar
function hiddenGems(uids, n = 12) {
  const libs = uids.flatMap((u) => realGames(u).filter((l) => (l.playtime || 0) < 120));
  return uniqBy(libs, (l) => l.appid).map((l) => ({ g: steamGame(l.appid), appid: l.appid, name: cleanName(l.name) })).filter((x) => !ui.coop || isTogether(x)).map((x) => [x, fit(x, uids)]).filter(([, f]) => f && !f.weak && f.pct >= 60).sort((a, b) => b[1].pct - a[1].pct).slice(0, n).map(([x]) => x);
}
const recGame = (x) => { const r = TD.r[x.rec] || {}, id = TD.x[x.rec]; return x.g || { title: r.n || x.name, cover_url: id ? steamImg(id) : "", background_url: (r.img || "").replace(/(media\.rawg\.io\/media\/)(?!resize|crop)/, "$1resize/640/-/") }; };
const itemCover = (x) => cover(x.rec ? recGame(x) : x.g || { title: x.name, cover_url: x.appid ? steamImg(x.appid) : "" }, "", { link: false });
// capa em pé da Steam para as sugestões na tela (uma vez por jogo)
async function loadRecCovers(list) {
  const q = list.filter((x) => x.rec && !x.g && !(x.rec in TD.x)).map((x) => x.rec); if (!q.length || ui.coverBusy) return;
  ui.coverBusy = true; await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) { const id = q.shift(); try { TD.x[id] = await Taste.steamOf(id); } catch { TD.x[id] = 0; } } }));
  ui.coverBusy = false; saveTaste(); redrawTaste();
}
const itemByKey = (k) => (k[0] === "r" ? { rec: +k.slice(1), name: TD.r[k.slice(1)]?.n, g: S.games.find((g) => g.rawg_id === +k.slice(1)) || null } : k[0] === "g" ? { g: gameById(k.slice(1)), appid: steamId(gameById(k.slice(1))) } : { appid: +k.slice(1), name: cleanName(S.steam_library.find((l) => l.appid === +k.slice(1))?.name || ""), g: null });
function openFitModal(k) {
  const x = itemByKey(k), r = recOf(x) || { t: [] }, f = fit(x, S.members.map((m) => m.id)), title = x.g?.title || x.name;
  const art = r.img ? r.img.replace(/(media\.rawg\.io\/media\/)(?!resize|crop)/, "$1resize/1280/-/") : x.g ? artUrl(x.g) : steamImg(x.appid, "library_hero"), app = x.appid || TD.x[x.rec] || steamId(x.g);
  const tags = r.t.map((t) => [t, Taste.TRAITS[t]]).filter(([t]) => t !== "atmospheric").sort((a, b) => b[1][1] - a[1][1]).slice(0, 7).map(([, [l]]) => l);
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div><div class="modal fitm" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="fitm-a" style="${bgVar(art)}"><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></div>
    <div class="modal-b"><div class="fitm-h"><div><h2>${esc(title)}</h2><p class="muted small">${[r.r ? r.r.slice(0, 4) : "", r.mc ? `Metacritic ${r.mc}` : ""].filter(Boolean).join(" · ")}</p></div>${f ? `<div class="fitm-p"><b>${f.pct}%</b><small>${f.per.length > 1 ? "combina com a galera" : "combina"}</small></div>` : ""}</div>
      ${f ? `<div class="fitm-l">${f.per.map((y) => `<div>${avatar(member(y.u), "xs")}<span>${esc(y.u === S.me.id ? "Você" : member(y.u).name)}</span><span class="meter"><i style="width:${y.m.pct}%"></i></span><b>${y.m.pct}%</b></div>`).join("")}</div>${f.why.length ? `<p class="small">Combina por ter <b>${f.why.map(esc).join("</b>, <b>")}</b>${f.like ? `, e lembra <b>${esc(f.like)}</b>` : ""}.</p>` : f.like ? `<p class="small">Lembra <b>${esc(f.like)}</b>.</p>` : ""}` : ""}
      <div class="chips">${tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div>
      <footer class="modal-f fitm-f">${x.g ? `<a class="btn primary" href="#/jogo/${x.g.id}" data-action="close-modal">Ver jogo</a>` : `<button class="btn primary" data-action="fit-add" data-k="${k}" data-s="quero">${icon("plus")} Quero jogar</button>${libGame(S.me.id, x.appid) ? "" : `<button class="btn" data-action="fit-add" data-k="${k}" data-s="comprar">${icon("cart")} Quero comprar</button>`}<button class="btn" data-action="fit-add" data-k="${k}" data-s="">${icon("star")} Já joguei</button>`}
        ${app ? `<a class="btn" href="https://store.steampowered.com/app/${app}/" target="_blank" rel="noopener">${icon("steam")} Steam</a>` : ""}<span class="grow"></span>${x.rec ? `<button class="linkbtn" data-action="fit-nope" data-id="${x.rec}">Não me interessa</button>` : ""}</footer></div></div>`;
}
async function addFit(k, status, btn) {
  const x = itemByKey(k); btn.disabled = true; btn.textContent = "Adicionando…";
  try {
    const g = x.g || (x.rec ? await store.addGame(await gameDetails(x.rec)) : await findOrCreateSteamGame(x.appid, x.name));
    if (status) await store.saveEntry(g.id, { ...(S.entries.find((e) => e.game_id === g.id && e.user_id === S.me.id) || {}), status });
    closeModal(); await refresh();
    if (status) toast(`${g.title}: ${STATUS[status].label}`); else openRateModal(g.id);
  } catch (e) { toast("Erro ao adicionar: " + e.message); btn.disabled = false; btn.textContent = "Tentar de novo"; }
}

/* ---------- sorteio: roleta de capas ---------- */
const DRAW_MODES = [["gosto", "Combina", "Mistura a lista de desejos, os parados na Steam e jogos novos. Quanto mais combina com quem vai jogar, maior a chance."], ["algum", "Alguém quer", "Jogos na lista de desejos de pelo menos uma pessoa. Todos com a mesma chance."], ["todos", "Todos querem", "Jogos que estão na lista de desejos de todo mundo escolhido."], ["tem", "Todos têm na Steam", "Jogos que todo mundo escolhido já tem na Steam. É só abrir e jogar."], ["parado", "Parados na Steam", "Jogos da Steam com menos de 2 horas, para tirar a poeira da biblioteca."]];
const DRAW_SRC = [["quer", "Lista de desejos", "cart"], ["parado", "Parados na Steam", "steam"], ["novo", "Para conhecer", "spark"]];
const drawPeople = () => ui.drawPeople ?? S.members.map((m) => m.id);
const drawKey = (x) => (x.g ? "g" + x.g.id : itemKey(x));
// cada item: jogo do site (g), só da Steam (appid + nome) ou sugestão do catálogo (rec)
function drawAll(mode) { const l = drawBase(mode); return ui.coop ? l.filter(isTogether) : l; }
function drawBase(mode) {
  const ps = drawPeople(); if (!ps.length) return [];
  if (mode === "gosto") {
    // desejo entra sempre (alguém já escolheu); os outros precisam combinar bem. Com mais de uma pessoa, jogo novo só se der para jogar junto
    const quer = S.games.filter((g) => entriesOf(g.id).some((e) => ps.includes(e.user_id) && wants(e))).map((g) => ({ g, appid: steamId(g), src: "quer" }));
    const parado = hiddenGems(ps, 40).map((x) => ({ ...x, src: "parado", own: ps.filter((u) => libGame(u, x.appid)).length })).sort((a, b) => b.own - a.own || fit(b, ps).pct - fit(a, ps).pct).slice(0, 12);
    const novo = recsFor(ps, 8, !!ui.coop || ps.length > 1).map((x) => ({ ...x, src: "novo" }));
    return uniqBy([...quer, ...parado, ...novo].map((x) => ({ ...x, name: x.g?.title || x.name })), (x) => Taste.baseKey(x.name)).filter((x) => { const f = fit(x, ps); return x.src === "quer" ? !f || f.pct >= 35 : f && f.pct >= 65; });
  }
  if (mode === "algum" || mode === "todos") return S.games.filter((g) => { const w = (u) => entriesOf(g.id).some((e) => e.user_id === u && wants(e)); return mode === "todos" ? ps.every(w) : ps.some(w); }).map((g) => ({ g, name: g.title, appid: steamId(g) }));
  const libs = ps.map((u) => new Map(realGames(u).map((l) => [l.appid, l])));
  const base = mode === "tem" ? [...libs[0].values()].filter((l) => libs.every((m) => m.has(l.appid))) : uniqBy(libs.flatMap((m) => [...m.values()].filter((l) => (l.playtime || 0) < 120)), (l) => l.appid);
  return base.map((l) => { const g = steamGame(l.appid); return { g, name: g?.title || cleanName(l.name), appid: l.appid }; });
}
const drawMode = () => DRAW_MODES.some(([k]) => k === ui.drawMode) ? ui.drawMode : hasRawg() && !TD.c[poolKey(drawPeople())] && drawPeople().some(hasTaste) ? "gosto" : (DRAW_MODES.find(([k]) => drawAll(k).length > 1) || DRAW_MODES[0])[0];
const drawRecent = () => { try { return JSON.parse(localStorage.getItem("miudinhos-sorteados") || "[]"); } catch { return []; } };
// peso de cada jogo: em "Combina" conta a afinidade e quantas pessoas querem ou têm; o que saiu há pouco quase não repete
function drawWeight(x, recent) {
  const ps = drawPeople(); let w = 1;
  if (drawMode() === "gosto") {
    const f = fit(x, ps), k = Math.max(0, ((f?.pct ?? 60) - 35) / 60), n = x.src === "quer" ? ps.filter((u) => entriesOf(x.g.id).some((e) => e.user_id === u && wants(e))).length : x.own || 0;
    w = (.3 + 1.7 * k * k) * (1 + .5 * Math.max(0, n - 1));
  }
  return w * (recent.includes(drawKey(x)) ? .15 : 1);
}
function drawPick(pool) {
  const recent = drawRecent().slice(0, Math.min(3, pool.length - 1)), ws = pool.map((x) => drawWeight(x, recent)); let r = Math.random() * sum(ws);
  const won = pool[ws.findIndex((w) => (r -= w) <= 0)] || pool.at(-1);
  try { localStorage.setItem("miudinhos-sorteados", JSON.stringify([drawKey(won), ...drawRecent().filter((k) => k !== drawKey(won))].slice(0, 10))); } catch {}
  return won;
}
const drawPool = () => drawAll(drawMode()).filter((x) => !ui.drawOut.has(drawKey(x)));
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const drawCover = (x) => itemCover(x);
const reelHtml = (strip, hit = -1) => strip.map((x, i) => `<span class="reel-i ${i === hit ? "mid hit" : ""}">${drawCover(x)}</span>`).join("");
const reelAt = (i) => `translate3d(calc(-1 * (${i.toFixed(3)} * (var(--rw) + 14px) + var(--rw) / 2)), 0, 0)`;
// jogos da Steam que ainda precisam de características: os que todos têm primeiro, depois os parados
function drawExtra(ps) {
  const c = {}; ps.forEach((u) => libOf(u).forEach((l) => { (c[l.appid] ||= [0, l])[0]++; }));
  return Object.values(c).sort((a, b) => b[0] - a[0] || b[1].playtime - a[1].playtime).slice(0, 80).map(([, l]) => ({ g: steamGame(l.appid), appid: l.appid, name: l.name }));
}
function drawWin(x) {
  const ps = drawPeople().map(member), id = steamId(x.g) || x.appid || TD.x[x.rec], f = fit(x, drawPeople());
  const quer = x.g ? ps.filter((m) => entriesOf(x.g.id).some((e) => e.user_id === m.id && wants(e))) : [], tem = id ? ps.filter((m) => libGame(m.id, id)) : [], falta = tem.length ? ps.filter((m) => !tem.includes(m)) : [];
  const nm = (m) => (m.id === S.me.id ? "você" : esc(m.name)), list = (l) => l.map(nm).join(" e ").replace(/^v/, "V");
  const line = (l, um, varios) => (l.length ? `<span class="dw-w">${l.map((m) => avatar(m, "xs")).join("")}${l.length === ps.length && ps.length > 1 ? `Todo mundo ${um}` : `${list(l)} ${l.length > 1 ? varios : um}`}</span>` : "");
  const why = !quer.length && !tem.length && f ? `<span class="dw-w">${f.like ? `Parecido com <b>${esc(f.like)}</b>` : esc(f.why.join(" · "))}</span>` : "";
  return `<span class="rt-kicker" role="status">${x.src === "novo" ? "A roleta achou um jogo novo" : "A roleta escolheu"}</span><h2>${esc(x.name)}</h2>
    <div class="dw-i">${f ? fitPill(f, " combina") : ""}${line(quer, "quer", "querem")}${line(tem, "tem na Steam", "têm na Steam")}${falta.length ? `<span class="dw-w muted">falta para ${falta.map(nm).join(" e ")}</span>` : ""}${why}${id && tem.length < ps.length ? priceTag(id) : ""}</div>
    <div class="dw-a">${x.g ? `<a class="btn primary" href="#/jogo/${x.g.id}">Ver jogo</a>` : `<button class="btn primary" data-action="fit-open" data-k="${itemKey(x)}">Ver jogo</button>`}
      <button class="btn" data-action="draw">${icon("dice")} Sortear de novo</button><button class="btn" data-action="draw-skip">${icon("x")} Esse não</button><button class="btn" data-action="draw-copy">${icon("share")} Copiar para o grupo</button></div>`;
}
// lista do que está na roleta, separada por de onde veio
function drawList(all, mode) {
  const btn = (x) => { const out = ui.drawOut.has(drawKey(x)), f = mode === "gosto" ? fit(x, drawPeople()) : null; return `<button class="di ${out ? "out" : ""}" data-action="draw-toggle" data-k="${drawKey(x)}" title="${esc(x.name)}" aria-pressed="${!out}">${drawCover(x)}<b>${esc(x.name)}</b>${f ? `<small>${icon("thumb")} ${f.pct}%</small>` : ""}</button>`; };
  const group = (t, ic, l, k) => { const on = l.filter((x) => !ui.drawOut.has(drawKey(x))).length; return `<section class="psec dg" style="--n:${Math.min(l.length, 24)}"><header class="psec-h"><h2>${icon(ic)} ${t}<span class="tab-n">${on === l.length ? on : `${on} de ${l.length}`}</span></h2><button class="card-link" data-action="draw-group" data-k="${k}" data-out="${on ? 1 : ""}">${on ? "Tirar todos" : "Devolver todos"}</button></header><div class="cgrid draw-l">${l.slice(0, ui.drawAllOpen ? 400 : 24).map(btn).join("")}</div></section>`; };
  if (!all.length) return "";
  const groups = mode === "gosto" ? DRAW_SRC.map(([k, t, ic]) => [t, ic, all.filter((x) => x.src === k).sort((a, b) => (fit(b, drawPeople())?.pct || 0) - (fit(a, drawPeople())?.pct || 0)), k]).filter(([, , l]) => l.length) : [["Na roleta", "dice", all, ""]];
  return `<p class="muted small">Toque num jogo para tirar da roleta ou devolver.</p><div class="dgs">${groups.map((g) => group(...g)).join("")}</div>${mode !== "gosto" && all.length > 24 ? `<button class="linkbtn" data-action="draw-more">${ui.drawAllOpen ? "Mostrar menos" : `Ver todos os ${all.length}`}</button>` : ""}`;
}
function viewDraw() {
  const ps = drawPeople(), mode = drawMode(), all = drawAll(mode), pool = drawPool(), won = ui.drawWon;
  const noSteam = (mode === "tem" || mode === "parado") ? ps.filter((u) => !libOf(u).length).map((u) => esc(member(u).name)) : [];
  setTimeout(() => { needTaste(ps, { catalog: mode === "gosto", extra: mode === "tem" || ui.coop || mode === "gosto" ? drawExtra(ps) : [] }); if (mode === "gosto") loadRecCovers(all); }, 0);
  if (!won && (!ui.drawIdle?.length || ui.drawIdleN !== pool.length)) { ui.drawIdle = shuffle(pool).slice(0, 12); ui.drawIdleN = pool.length; }
  const idle = ui.drawIdle || [], strip = won ? ui.drawStrip : idle.length ? Array.from({ length: idle.length * Math.ceil((idle.length + 16) / idle.length) }, (_, i) => idle[i % idle.length]) : [];
  const why = !ps.length ? "Escolha pelo menos uma pessoa." : mode === "gosto" && !ps.some(hasTaste) ? `Quem vai jogar precisa ter pelo menos ${FIT_MIN} jogos avaliados ou bem jogados.` : ui.coop && drawBase(mode).length > all.length && pool.length < 2 ? "Poucos jogos daqui são para jogar junto. Tire esse filtro ou escolha outra opção." : mode === "gosto" && !TD.c[poolKey(ps)] && hasRawg() ? "Montando a roleta…" : noSteam.length ? `${noSteam.join(" e ")} ainda não importou a Steam.` : all.length > pool.length && pool.length < 2 ? "Você tirou quase todos os jogos. Toque neles embaixo para devolver." : "Precisa de pelo menos 2 jogos. Escolha outra opção em “De onde sortear”.";
  return `${pageHead("grupo", "O que vamos jogar?", "Escolha quem vai jogar e deixe a roleta decidir.", `<a class="btn" href="#/desejos">${icon("back")} Quero comprar</a>`, { hero: heroOf(["Esperando a vez", S.entries.filter((e) => e.status === "quero").sort(byDate("updated_at"))], ["Pode sair na roleta", pool]) })}
    <div class="draw-c panel"><div><span class="label">Quem vai jogar</span><div class="chips">${S.members.map((m) => `<label class="chip ${ps.includes(m.id) ? "on" : ""}"><input type="checkbox" class="sr" data-draw-person="${m.id}" ${ps.includes(m.id) ? "checked" : ""}>${avatar(m, "xs")}${esc(m.id === S.me.id ? "Eu" : m.name)}</label>`).join("")}</div></div>
      <div><span class="label">De onde sortear</span><div class="chips">${DRAW_MODES.map(([k, l]) => `<label class="chip ${mode === k ? "on" : ""} ${drawAll(k).length ? "" : "zero"}"><input type="radio" class="sr" name="drawMode" value="${k}" ${mode === k ? "checked" : ""} data-draw-mode>${l}<span class="tab-n">${drawAll(k).length}</span></label>`).join("")}<button class="chip coop ${ui.coop ? "on" : ""}" data-action="fit-coop">${icon("users")} Só para jogar junto</button></div></div>
      <p class="muted small">${DRAW_MODES.find(([k]) => k === mode)[2]}</p></div>
    <section class="draw ${won ? "won" : ""}" id="draw">
      <button class="draw-s" data-action="draw-sound" title="${ui.drawMute ? "Ligar" : "Desligar"} o som" aria-label="${ui.drawMute ? "Ligar" : "Desligar"} o som">${icon(ui.drawMute ? "mute" : "sound")}</button>
      <div class="reel">${strip.length ? `<div class="reel-s ${won ? "" : "idle"}" id="reel" style="${won ? `transform:${reelAt(ui.drawIdx)}` : `--n:${idle.length}`}">${reelHtml(strip, won ? ui.drawIdx : -1)}</div>` : ""}<i class="reel-m"></i></div>
      <div class="draw-r" id="draw-r">${won ? drawWin(won) : pool.length > 1 ? `<button class="btn primary lg" data-action="draw">${icon("dice")} Girar a roleta</button><small class="muted">${pool.length} jogos na roleta</small>` : `<p class="muted">${why}</p>`}</div>
    </section>
    ${drawList(all, mode)}`;
}
let drawAudio;
function drawTick(freq = 900, vol = 0.03, dur = 0.03) {
  if (ui.drawMute) return;
  try {
    drawAudio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = drawAudio.createOscillator(), g = drawAudio.createGain(), t = drawAudio.currentTime;
    o.type = "triangle"; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(drawAudio.destination); o.start(t); o.stop(t + dur);
  } catch {}
}
// a fita é montada com o sorteado numa posição fixa; o que para no meio é sempre o resultado
function spin() {
  const pool = drawPool(); if (pool.length < 2 || ui.spinning) return;
  const won = drawPick(pool), idx = 46, strip = [];
  while (strip.length < idx + 8) { const s = shuffle(pool); if (strip.length && drawKey(s[0]) === drawKey(strip.at(-1))) s.push(s.shift()); strip.push(...s); }
  strip.length = idx + 8;
  const others = pool.filter((x) => drawKey(x) !== drawKey(won)), any = (no) => { const o = others.filter((x) => drawKey(x) !== no); const l = o.length ? o : others; return l[Math.floor(Math.random() * l.length)]; };
  strip[idx] = won; strip[idx - 1] = any(); strip[idx + 1] = any(drawKey(strip[idx - 1]));
  Object.assign(ui, { drawWon: null, drawStrip: strip, drawIdx: idx, spinning: true });
  const box = document.getElementById("draw"), res = document.getElementById("draw-r");
  let reel = document.getElementById("reel"); reel.className = "reel-s"; reel.style.transform = reelAt(3); reel.innerHTML = reelHtml(strip);
  box.classList.remove("won"); box.classList.add("spin"); box.style.removeProperty("--tint");
  res.innerHTML = `<p class="draw-w" id="draw-now">&nbsp;</p><button class="linkbtn" data-action="draw-fast">Pular</button>`;
  const from = 3, stop = idx + (Math.random() - 0.5) * 0.7, T = 5600, settle = 450, t0 = performance.now(), items = reel.children; let last = -1;
  box.scrollIntoView({ block: "center", behavior: "smooth" });
  ui.drawFast = false;
  const lock = document.querySelectorAll(".draw-c, .dg"); lock.forEach((x) => (x.inert = true));
  const frame = (now) => {
    if (!reel.isConnected) { ui.spinning = false; return; }
    const t = ui.drawFast ? T + settle : now - t0, k = Math.min(1, t / T), s = Math.max(0, Math.min(1, (t - T) / settle));
    const i = s ? stop + (idx - stop) * (1 - Math.pow(1 - s, 3)) : from + (stop - from) * (1 - Math.pow(1 - k, 4));
    reel.style.transform = reelAt(i);
    const m = Math.round(i);
    if (m !== last) { items[last]?.classList.remove("mid"); items[m]?.classList.add("mid"); last = m; const nw = document.getElementById("draw-now"); if (nw && strip[m]) nw.textContent = strip[m].name; drawTick(620 + 380 * k); }
    if (t < T + settle) return requestAnimationFrame(frame);
    Object.assign(ui, { spinning: false, drawWon: won });
    lock.forEach((x) => (x.inert = false));
    items[idx].classList.add("mid", "hit"); box.classList.remove("spin"); box.classList.add("won"); res.innerHTML = drawWin(won); if (pricePending.size) setTimeout(loadPendingPrices, 2400);
    [523, 659, 784, 1047].forEach((f, n) => setTimeout(() => drawTick(f, 0.06, 0.28), n * 90));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const c = document.createElement("div"); c.className = "conf"; const cs = ["#a78bfa", "#f5b942", "#34d399", "#60a5fa", "#f472b6"];
      c.innerHTML = Array.from({ length: 36 }, (_, n) => `<i style="--x:${Math.round((Math.random() - 0.5) * 720)}px;--y:${Math.round(-60 - Math.random() * 220)}px;--r:${Math.round(Math.random() * 720)}deg;--d:${(Math.random() * 0.15).toFixed(2)}s;background:${cs[n % 5]}"></i>`).join("");
      box.append(c); setTimeout(() => c.remove(), 2400);
    }
    if (ui.renderLater) { ui.renderLater = false; setTimeout(() => { if (!ui.spinning) render(); }, 2500); }
  };
  requestAnimationFrame(frame);
}
const drawReset = () => { ui.drawWon = null; ui.drawIdle = null; };

/* ============================ AMIGOS ============================ */
// o que um amigo está jogando; sem ninguém jogando, a última nota deles
function friendHero(others) {
  const now = others.map((m) => ({ m, x: nowList(m.id).find((x) => x.g) })).filter((o) => o.x).sort((a, b) => !!b.x.live - !!a.x.live)[0], last = S.entries.filter((e) => isRated(e) && e.user_id !== S.me.id).sort(byDate("updated_at"));
  return heroOf(...(now ? [[`${esc(now.m.name)} está jogando`, [now.x.g]]] : []), [last[0] ? `Última nota de ${esc(member(last[0].user_id).name)}` : "", last.slice(0, 1)]);
}
function viewFriends() {
  const others = S.members.filter((m) => m.id !== S.me.id);
  return `${pageHead("amigos", "Amigos", `${S.members.length} no grupo`, "", { hero: friendHero(others) })}
    ${others.length ? `<div class="fgrid n${others.length}">${others.map((m) => {
      const es = entriesBy(m.id), rs = es.filter(isRated), aff = affinity(S.me.id, m.id);
      const now = nowList(m.id)[0];
      const top = rs.slice().sort((a, b) => b.rating - a.rating).slice(0, 4).map((e) => gameById(e.game_id)).filter(Boolean);
      return `<article class="fcard">
        <a href="#/membro/${m.id}" class="fcard-b" tabindex="-1" aria-hidden="true" style="${bgVar(memberBanner(m))}"></a>
        <div class="fcard-h">${avatar(m, "lg", true)}<div class="row-t"><a href="#/membro/${m.id}"><b>${esc(m.name)}</b></a><small>${now ? `${now.live ? `<span class="live">● </span>jogando agora` : now.steam ? "jogou" : "jogando"} ${esc(now.name)}` : "&nbsp;"}</small></div></div>
        <div class="fcard-n"><div><b>${es.filter((e) => e.status === "zerado").length}</b><span>zerados</span></div><div><b>${rs.length}</b><span>avaliados</span></div><div><b>${fmtH(memberHours(m.id)).replace(" h", "")}</b><span>horas</span></div><div><b>${aff ? `${aff.pct}%` : "–"}</b><span>afinidade</span></div></div>
        <div class="fcard-c">${top.length ? top.map((g) => cover(g)).join("") : `<span class="muted small">Ainda não avaliou jogos.</span>`}</div>
        <div class="fcard-a"><a href="#/membro/${m.id}" class="btn sm">Ver perfil</a><a href="#/comparar/${m.id}" class="btn sm primary">Comparar comigo</a></div>
      </article>`;
    }).join("")}</div>` : empty("Você ainda está sozinho por aqui. Mande o link e o código de convite para a galera.")}`;
}

/* ---------- diário: linha do tempo com um capítulo por jogo ---------- */
const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DIARY_F = [["tudo", "Tudo"], ["zerou", "Zerados"], ["platinou", "Platinas"], ["avaliou", "Avaliados"], ["comecou", "Começados"]];
const dayOf = (d) => { const v = String(d || ""); if (v.length <= 10) return v; const t = new Date(v); return isNaN(t) ? "" : `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
// cada jogo entra pelo que aconteceu de mais importante; o começo e a nota viram detalhe do mesmo registro
function diaryOf(uid) {
  const out = [], today = todayISO();
  entriesBy(uid).filter((e) => !WISH.includes(e.status)).forEach((e) => {
    const g = gameById(e.game_id); if (!g) return;
    const ok = (d) => { const v = dayOf(d); return v && v <= today ? v : ""; }, end = e.status === "zerado" ? ok(e.finished_on) : "", pl = isPlat(e) ? ok(e.platinum_on) : "", st = ok(e.started_on);
    if (end) out.push({ day: end, k: "zerou", g, e, st, main: true, both: pl === end });
    if (pl && pl !== end) out.push({ day: pl, k: "platinou", g, e, st, main: !end });
    if (!end && !pl && isRated(e) && ok(e.updated_at)) out.push({ day: ok(e.updated_at), k: "avaliou", g, e, st, main: true });
    else if (!end && !pl && !isRated(e) && st) out.push({ day: st, k: "comecou", g, e, st: "", main: true });
  });
  return out.sort((a, b) => b.day.localeCompare(a.day) || (a.k === "platinou" ? -1 : 1));
}
const diaryIs = (x, f) => f === "tudo" || x.k === f || (f === "platinou" && x.both);
function diaryRow(x, sameDay) {
  const { g, e } = x, big = x.main && (x.k === "zerou" || x.k === "platinou"), art = big && heroArt(g), days = x.st && x.k === "zerou" && x.st <= x.day ? Math.round((new Date(x.day + "T12:00") - new Date(x.st + "T12:00")) / 864e5) + 1 : 0;
  const what = x.both ? "Zerou e platinou" : x.k === "zerou" ? "Zerou" : x.k === "platinou" ? "Platinou" : x.k === "comecou" ? "Começou a jogar" : { jogando: "Jogando", pausado: "Pausou", largado: "Abandonou" }[e.status] || "Avaliou";
  const bits = [days ? (days === 1 ? "no mesmo dia" : `em ${fmtInt(days)} dias`) : "", x.main && e.hours ? hrs(e.hours) : "", x.k === "platinou" || x.both ? (e.platinum_difficulty ? `dificuldade ${e.platinum_difficulty}/5` : "") : "", x.k === "avaliou" && x.st ? `desde ${fmtDate(x.st)}` : ""].filter(Boolean);
  const rv = x.main && (e.review || "").trim();
  return `<li class="tl ${sameDay ? "same" : ""}"><time datetime="${x.day}">${sameDay ? "" : `<b>${+x.day.slice(8)}</b><small>${WEEK[new Date(x.day + "T12:00").getDay()]}</small>`}</time>
    <a href="#/jogo/${g.id}" class="tl-c ${big ? "big" : ""} t-${x.both ? "platinou" : x.k}">${art ? `<span class="tl-art" style="${bgVar(art, "background-image")}"></span>` : ""}${cover(g, "tl-cv", { link: false })}
      <span class="tl-t"><small class="tl-k">${icon(x.k === "platinou" || x.both ? "trophy" : x.k === "zerou" ? "flag" : x.k === "comecou" || e.status === "jogando" ? "pad" : e.status === "largado" ? "x" : "star")}${what}</small><b>${esc(g.title)}</b>${bits.length ? `<span class="tl-b">${bits.join(" · ")}</span>` : ""}${rv ? `<q>${e.review_spoiler ? "Review com spoiler. Abra o jogo para ler." : esc(rv)}</q>` : ""}</span>
      ${x.main && isRated(e) ? score(+e.rating, "tl-n") : ""}</a></li>`;
}
function diaryView(m) {
  const all = diaryOf(m.id), isMe = m.id === S.me.id; if (!all.length) return empty(isMe ? "Seu diário começa quando você avaliar um jogo ou preencher quando começou e zerou." : "Ainda sem registros no diário.", isMe ? `<a class="btn primary" href="#/meus">Ir para meus jogos</a>` : "");
  const fs = DIARY_F.filter(([k]) => all.some((x) => diaryIs(x, k))), f = fs.some(([k]) => k === ui.dFilter) ? ui.dFilter : "tudo", years = [...new Set(all.map((x) => x.day.slice(0, 4)))], y = years.includes(ui.dYear) ? ui.dYear : "";
  const list = all.filter((x) => diaryIs(x, f) && (!y || x.day.startsWith(y))), max = ui.dMax || 30, show = list.slice(0, max), months = [...new Set(show.map((x) => x.day.slice(0, 7)))];
  const sumOf = (l) => [[l.filter((x) => x.k === "zerou").length, "zerado", "zerados"], [l.filter((x) => diaryIs(x, "platinou")).length, "platina", "platinas"], [l.filter((x) => x.k === "avaliou").length, "avaliado", "avaliados"], [l.filter((x) => x.k === "comecou").length, "começado", "começados"]].filter(([n]) => n).map(([n, a, b]) => `${n} ${n === 1 ? a : b}`).join(", ");
  return `${fs.length > 2 || years.length > 1 ? `<div class="dbar">${fs.length > 2 ? `<div class="chips">${fs.map(([k, l]) => `<button class="chip ${k === f ? "on" : ""}" data-action="diary-f" data-k="${k}">${l}</button>`).join("")}</div>` : "<span></span>"}${years.length > 1 ? `<select data-change="dYear" aria-label="Ano"><option value="">Todos os anos</option>${years.map((v) => `<option ${v === y ? "selected" : ""}>${v}</option>`).join("")}</select>` : ""}</div>` : ""}
    ${list.length ? "" : empty("Nada assim nesse ano.")}
    ${months.map((ym) => { const l = show.filter((x) => x.day.startsWith(ym)), whole = list.filter((x) => x.day.startsWith(ym)); return `<section class="tl-m"><header><h2>${MONTHS_FULL[+ym.slice(5) - 1][0].toUpperCase() + MONTHS_FULL[+ym.slice(5) - 1].slice(1)}<span>${ym.slice(0, 4)}</span></h2><p>${sumOf(whole)}</p></header><ol>${l.map((x, i) => diaryRow(x, l[i - 1]?.day === x.day)).join("")}</ol></section>`; }).join("")}
    ${list.length > max ? `<button class="btn tl-more" data-action="diary-more">Mostrar mais antigos</button>` : ""}`;
}

/* ---------- você contra a crítica ---------- */
function versusCritic(rs, who) {
  const isMe = who.id === S.me.id, nm = esc(who.name);
  const l = uniqBy(rs, (e) => e.game_id).map((e) => { const g = gameById(e.game_id); return { g, me: Math.round(+e.rating * 10), mc: +g?.metacritic || recOf({ g })?.mc || 0 }; }).filter((x) => x.g && x.mc).map((x) => ({ ...x, d: x.me - x.mc })).sort((a, b) => b.d - a.d);
  if (l.length < 2) return "";
  const m = avg(l.map((x) => x.d)), near = l.filter((x) => Math.abs(x.d) < 10).length, r = Math.round(Math.abs(m)), love = l[0].d >= 8 ? l[0] : null, hate = l.at(-1).d <= -8 ? l.at(-1) : null;
  const rows = l.length > 10 ? [...l.slice(0, 5), ...l.slice(-5)] : l, lo = Math.min(40, ...rows.flatMap((x) => [x.me, x.mc])), pos = (v) => ((v - lo) / (100 - lo)) * 100;
  const pick = (x, t) => (x ? `<a href="#/jogo/${x.g.id}" class="vc-p">${cover(x.g, "c-sm", { link: false })}<span><small>${t}</small><b>${esc(x.g.title)}</b><small>nota ${x.me}, crítica ${x.mc}</small></span></a>` : "");
  return card(isMe ? "Você contra a crítica" : `${nm} contra a crítica`, `<div class="vc"><div class="vc-l"><b class="vc-n">${r}<small>${r === 1 ? "ponto" : "pontos"}</small></b><p>${r < 2 ? `Em média, ${isMe ? "você" : nm} e a crítica pensam quase igual.` : `Em média, ${isMe ? "você" : nm} é <b>${m > 0 ? "menos exigente" : "mais exigente"}</b> que o Metacritic.`}</p><p class="muted small">Em ${near} de ${l.length} jogos, a diferença ficou abaixo de 10 pontos.</p>${pick(love, isMe ? "Você amou mais que a crítica" : "Amou mais que a crítica")}${pick(hate, isMe ? "Não te convenceu" : "Não convenceu")}</div>
    <div class="vc-r"><div class="vc-k"><span><i class="k-me"></i>${isMe ? "Você" : nm}</span><span><i class="k-mc"></i>Metacritic</span></div>${rows.map((x) => `<a href="#/jogo/${x.g.id}" class="vc-i"><span class="vc-t">${esc(x.g.title)}</span><span class="vc-b"><i class="ln ${x.d >= 0 ? "up" : "dn"}" style="left:${Math.min(pos(x.me), pos(x.mc))}%;width:${Math.abs(pos(x.me) - pos(x.mc))}%"></i><i class="k-mc" style="left:${pos(x.mc)}%"></i><i class="k-me" style="left:${pos(x.me)}%"></i></span><b class="${x.d > 0 ? "pos-t" : x.d < 0 ? "neg" : ""}">${x.d > 0 ? "+" : ""}${x.d}</b></a>`).join("")}</div></div>`);
}

/* ---------- biblioteca da Steam em números ---------- */
const libReady = new Set(); // de quem o tempo médio dos jogos já foi buscado
function libraryNumbers(uid) {
  const isMe = uid === S.me.id, nm = esc(member(uid).name);
  const lib = realGames(uid); if (lib.length < 3) return "";
  const never = lib.filter((l) => !l.playtime), bit = lib.filter((l) => l.playtime > 0 && l.playtime < 120), some = lib.filter((l) => l.playtime >= 120 && l.playtime < 1200), lots = lib.filter((l) => l.playtime >= 1200), parked = [...never, ...bit];
  const known = parked.map((l) => { const h = recOf({ g: steamGame(l.appid), name: l.name })?.h || steamGame(l.appid)?.playtime || 0; return h ? Math.max(1, h - l.playtime / 60) : 0; }).filter(Boolean), hours = sum(known), weeks = hours / 10, calc = !libReady.has(uid) && hasRawg() && parked.length >= 2;
  const when = weeks < 8 ? `${Math.max(1, Math.round(weeks))} ${Math.round(weeks) <= 1 ? "semana" : "semanas"}` : weeks < 90 ? `${Math.round(weeks / 4.35)} meses` : `${fmtInt(Math.round((weeks / 52) * 2) / 2)} anos`;
  const paid = lib.filter((l) => l.playtime >= 60).sort((a, b) => b.playtime - a.playtime).slice(0, 80); paid.forEach((l) => priceTag(l.appid));
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), cost = paid.map((l) => { const pr = priceCache[l.appid]?.p, v = pr && !pr.none && !pr.err ? pr.initial || pr.final : 0; return v ? { l, v, c: v / (l.playtime / 60) } : null; }).filter(Boolean).sort((a, b) => a.c - b.c);
  const g = (l) => steamGame(l.appid), row = ({ l, v, c }) => `${g(l) ? `<a href="#/jogo/${g(l).id}" class="row">` : `<div class="row">`}${nowCover({ g: g(l), appid: l.appid, name: cleanName(l.name) })}<span class="row-t"><b>${esc(g(l)?.title || cleanName(l.name))}</b><small>${brl(v)} por ${fmtH(l.playtime / 60)}</small></span><b class="lb-c">${brl(c)}<small>por hora</small></b>${g(l) ? "</a>" : "</div>"}`;
  const seg = [[lots, "Mais de 20 h", "#7c4ff0"], [some, "De 2 a 20 h", "#5ea2f0"], [bit, "Menos de 2 h", "#e9b44c"], [never, "Nunca aberto", "#4a4458"]].filter(([l]) => l.length), pc = Math.round((never.length / lib.length) * 100);
  const best = cost.slice(0, 4), worst = cost.length >= 8 ? cost.slice(-4).reverse() : [];
  return card(isMe ? "Sua biblioteca da Steam em números" : "Biblioteca da Steam em números", `<div class="lb-top"><div><b>${lib.length}</b><span>jogos na Steam</span></div><div><b>${never.length}</b><span>nunca abertos (${pc}%)</span></div>${known.length >= 2 && !calc ? `<div><b>${fmtH(hours)}</b><span>para jogar os parados</span></div>` : calc ? `<div class="lb-w"><b>…</b><span>para jogar os parados</span></div>` : ""}</div>
    <div class="pstbar">${seg.map(([l, t, c]) => `<i style="flex:${l.length};background:${c}" title="${t}: ${l.length}"></i>`).join("")}</div><div class="pstleg">${seg.map(([l, t, c]) => `<span><i style="background:${c}"></i>${t}<b>${l.length}</b></span>`).join("")}</div>
    ${known.length >= 2 && !calc ? `<p class="lb-p">Jogando 10 horas por semana, ${isMe ? "você" : nm} levaria <b>${when}</b> para jogar os que estão parados. <span class="muted">A conta usa o tempo médio de ${known.length} dos ${parked.length} jogos com menos de 2 horas.</span></p>` : calc ? `<p class="lb-p muted lb-w">Calculando quanto tempo levaria para jogar os que estão parados. Na primeira vez demora alguns segundos.</p>` : ""}
    ${best.length >= 3 ? `<div class="lb-g ${worst.length ? "" : "one"}"><section><h3>Valeram cada centavo</h3><div class="rows">${best.map(row).join("")}</div></section>${worst.length ? `<section><h3>Saíram caros até agora</h3><div class="rows">${worst.map(row).join("")}</div></section>` : ""}</div><p class="muted small">Pelo preço cheio de hoje na Steam, não pelo que foi pago. Só jogos com 1 hora ou mais.</p>` : ""}`);
}

const PROF_IC = { geral: "user", diario: "calendar", jogos: "pad", reviews: "chat", plat: "trophy", conquistas: "medal", comprar: "cart" };
const PROF_TABS = [["geral", "Visão geral"], ["diario", "Diário"], ["jogos", "Jogos"], ["plat", "Platinas"], ["reviews", "Reviews"], ["conquistas", "Conquistas"], ["comprar", "Quero comprar"]];
const PROF_ST = [["", "Todos"], ["jogando", "Jogando"], ["zerado", "Zerados"], ["pausado", "Pausados"], ["largado", "Abandonados"], ["avaliados", "Avaliados"], ["quero", "Quero jogar"], ["steam", "Biblioteca da Steam"]];
const BUY_SORT = [["recente", "Mais recentes"], ["steam", "Ordem da Steam"], ["preco", "Menor preço"], ["nome", "Nome"]];
const PROF_SORT = [["recente", "Mais recentes"], ["nota", "Maior nota"], ["horas", "Mais horas"], ["nome", "Nome"]];
const reviewItem = (e) => { const g = gameById(e.game_id); return g ? `<article class="review">${cover(g, "c-sm")}<div class="review-b"><a href="#/jogo/${g.id}" class="review-t">${esc(g.title)}</a><div class="review-s">${isRated(e) ? score(+e.rating) : ""}${catChips(e)}<small class="muted">${ago(e.updated_at)}</small></div>${reviewHtml(e)}</div></article>` : ""; };
function viewMember(id) {
  const m = S.members.find((x) => x.id === id);
  if (!m) return empty("Membro não encontrado.", `<a class="btn" href="#/amigos">Ver amigos</a>`);
  const isMe = m.id === S.me.id, es = entriesBy(m.id), rs = es.filter(isRated), ach = achOfM(m.id), pl = trophiesOf(m.id), lv = levelOf(m.id);
  const aff = !isMe ? affinity(S.me.id, m.id) : null, nm = esc(m.name);
  const platforms = (m.platforms || "").split(",").map((x) => x.trim()).filter(Boolean);
  const favs = es.filter((e) => e.favorite).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).map((e) => gameById(e.game_id)).filter(Boolean);
  const revs = es.filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
  const count = { diario: diaryOf(m.id).length, jogos: es.filter((e) => !WISH.includes(e.status)).length, reviews: revs.length, plat: pl.length, conquistas: ach.filter((a) => a.ok).length, comprar: es.filter((e) => e.status === "comprar").length };
  const tabs = PROF_TABS.filter(([k]) => (k !== "comprar" || count.comprar || isMe) && (k !== "plat" || count.plat || (isMe && nearPlat(m.id).length)));
  const tab = tabs.some(([k]) => k === ui.profTab) ? ui.profTab : "geral";
  const when = (e) => String(e.finished_on || e.updated_at || "");
  const games = (list, val) => (list.length ? `<div class="cgrid">${list.map((e) => { const g = gameById(e.game_id); return g ? coverCard(g, val(e, g)) : ""; }).join("")}</div>` : empty("Nada aqui ainda."));
  const gameSub = (e) => [e.finished_on && e.status === "zerado" ? fmtDate(e.finished_on) : "", e.hours ? `${hrs(e.hours)}` : ""].filter(Boolean).join(" · ") || (isRated(e) || WISH.includes(e.status) ? "" : "sem nota");
  let body;
  if (tab === "jogos") {
    const libN = libOf(m.id).length, st = PROF_ST.some(([k]) => k === ui.profSt) && (ui.profSt !== "steam" || libN || isMe) ? ui.profSt : "", so = PROF_SORT.some(([k]) => k === ui.profSort) ? ui.profSort : "recente";
    const nOf = (k) => (k === "" ? es.filter((e) => !WISH.includes(e.status)).length : k === "avaliados" ? rs.length : k === "steam" ? libN : es.filter((e) => e.status === k).length);
    let l = st === "" ? es.filter((e) => !WISH.includes(e.status)) : st === "avaliados" ? rs : es.filter((e) => e.status === st);
    const t = (e) => gameById(e.game_id)?.title || "";
    l = l.slice().sort(so === "nota" ? (a, b) => (b.rating ?? -1) - (a.rating ?? -1) : so === "horas" ? (a, b) => (+b.hours || 0) - (+a.hours || 0) : so === "nome" ? (a, b) => t(a).localeCompare(t(b), "pt-BR") : (a, b) => when(b).localeCompare(when(a)));
    body = `<div class="dbar"><div class="chips">${PROF_ST.filter(([k]) => k === "" || nOf(k) || (k === "steam" && isMe)).map(([k, lb]) => `<button class="chip ${st === k ? "on" : ""}" data-action="pick" data-k="profSt" data-id="${k}">${k === "steam" ? icon("steam") : ""}${lb}<span class="tab-n">${nOf(k)}</span></button>`).join("")}</div>
      ${st === "steam" ? "" : `<select class="sel-sm" data-change="profSort" aria-label="Ordenar">${PROF_SORT.map(([k, lb]) => `<option value="${k}" ${so === k ? "selected" : ""}>Ordenar: ${lb}</option>`).join("")}</select>`}</div>
      ${st === "steam" ? steamSection(m) : games(l, (e) => ({ value: e.rating, plat: isPlat(e), status: st === "" || st === "avaliados" ? e.status : "", sub: gameSub(e) }))}`;
  } else if (tab === "plat") body = trophyRoom(m);
  else if (tab === "diario") body = diaryView(m);
  else if (tab === "reviews") body = revs.length ? `<div class="reviews">${revs.map(reviewItem).join("")}</div>` : empty(isMe ? "Escreva uma review ao avaliar um jogo." : "Nenhuma review ainda.");
  else if (tab === "conquistas") body = achBoard(m.id);
  else if (tab === "comprar") body = buySection(m);
  else {
    const recent = es.filter((e) => !WISH.includes(e.status)).sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || ""))).slice(0, 5);
    const gh = genreHours(es.filter(isPlayed));
    const got = ach.filter((a) => a.ok).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const hl = [];
    const best = rs.slice().sort((x, z) => z.rating - x.rating || (+z.hours || 0) - (+x.hours || 0))[0];
    const most = es.filter((e) => +e.hours > 0).sort((x, z) => +z.hours - +x.hours)[0];
    const lastZ = es.filter((e) => e.status === "zerado").sort((x, z) => zDate(z).localeCompare(zDate(x)))[0];
    if (best) hl.push(["⭐", "Nota mais alta", best, `★ ${fmt(+best.rating)}`]);
    if (most && most !== best) hl.push(["⏳", "Mais jogado", most, `${hrs(most.hours)}`]);
    if (lastZ && !hl.some(([, , e]) => e === lastZ)) hl.push(["🏁", "Último zerado", lastZ, lastZ.finished_on ? fmtDate(lastZ.finished_on) : ago(lastZ.updated_at)]);
    const hlHtml = hl.slice(0, 4).map(([ic, l, e, v]) => { const g = gameById(e.game_id); return g ? `<a href="#/jogo/${g.id}" class="phl" style="${bgVar(artUrl(g) || coverSrc(g))}"><span class="phl-k">${em(ic)} ${l}</span><b>${esc(g.title)}</b><em>${v}</em></a>` : ""; }).join("");
    const ST_ORDER = [["zerado", "#34d399"], ["jogando", "#60a5fa"], ["pausado", "#facc15"], ["largado", "#f87171"], ["quero", "#a78bfa"]]; // "Quero comprar" fica fora: ainda não é da pessoa
    const stc = ST_ORDER.map(([k, c]) => [k, c, es.filter((e) => e.status === k).length]).filter(([, , n]) => n), stT = sum(stc.map(([, , n]) => n));
    const libHtml = stT ? `<div class="pstbar">${stc.map(([k, c, n]) => `<i style="flex:${n};background:${c}" title="${STATUS[k].label}: ${n}"></i>`).join("")}</div><div class="pstleg">${stc.map(([k, c, n]) => `<span><i style="background:${c}"></i>${STATUS[k].label}<b>${n}</b></span>`).join("")}</div>` : empty("Nenhum jogo ainda.");
    const pGoals = (S.goals || []).filter((g) => goalStatus(g) === "ativa" && ((g.scope === "pessoal" && g.created_by === m.id) || (g.scope === "grupo" && isIn(g, m.id))));
    const main = `
      ${hlHtml ? `<div class="phls" style="--n:${Math.min(hl.length, 4)}">${hlHtml}</div>` : ""}
      ${pl.length ? `<section class="psec pt-sec"><header class="psec-h"><h2>Vitrine de platinas</h2><button class="card-link" data-action="prof-tab" data-k="plat">${pl.length > 1 ? `Ver as ${pl.length}` : "Ver a estante"} ${icon("chev")}</button></header>${trophyShelf(pl.slice().sort(rarer).slice(0, 5), { n: Math.min(5, pl.length) })}</section>` : ""}
      <section class="psec"><header class="psec-h"><h2>${icon("grid")} Biblioteca</h2><button class="card-link" data-action="prof-tab" data-k="jogos">Ver jogos ${icon("chev")}</button></header>${libHtml}</section>
      ${rs.length ? `<section class="psec"><header class="psec-h"><h2>${icon("chart")} ${isMe ? "Como eu avalio" : `Como ${nm} avalia`}</h2>${isMe ? `<a class="card-link" href="#/eu/stats">Todas as estatísticas ${icon("chev")}</a>` : `<button class="card-link" data-action="who" data-id="${m.id}" data-go="stats">Todas as estatísticas ${icon("chev")}</button>`}</header>${card("", ratingProfile(rs), { cls: "compact" })}</section>` : ""}
      <section class="psec"><header class="psec-h"><h2>${icon("clock")} Atividade recente</h2>${recent.length ? `<button class="card-link" data-action="prof-tab" data-k="jogos">Ver todos ${icon("chev")}</button>` : ""}</header>
        ${recent.length ? `<div class="cgrid fixed5 r3">${recent.map((e) => { const g = gameById(e.game_id); return g ? coverCard(g, { value: e.rating, plat: isPlat(e), status: e.status, sub: ago(e.updated_at) }) : ""; }).join("")}</div>` : empty(isMe ? "Avalie seu primeiro jogo para começar." : "Nada por aqui ainda.")}</section>
      ${pGoals.length || isMe ? `<section class="psec"><header class="psec-h"><h2>${icon("target")} Metas</h2><a class="card-link" href="#/metas">${isMe ? "Minhas metas" : "Ver metas"} ${icon("chev")}</a></header>${pGoals.length ? `<div class="gmini pgoals">${pGoals.slice(0, 4).map(goalMini).join("")}</div>` : empty("Nenhuma meta ativa.", `<button class="btn sm primary" data-action="goal-new" data-scope="pessoal">${icon("plus")} Criar meta</button>`)}</section>` : ""}
      ${revs.length ? `<section class="psec"><header class="psec-h"><h2>${icon("chat")} Reviews recentes</h2>${revs.length > 2 ? `<button class="card-link" data-action="prof-tab" data-k="reviews">Ver todas ${icon("chev")}</button>` : ""}</header>
        <div class="reviews">${revs.slice(0, 2).map(reviewItem).join("")}</div></section>` : ""}`;
    const side = `
      ${(() => { const nl = nowList(m.id).slice(0, 4); return card("Jogando agora", nl.length ? `<div class="pplay">${nl.map((x) => `${x.g ? `<a href="#/jogo/${x.g.id}" class="pp-r">` : `<div class="pp-r">`}${nowCover(x)}<span><b>${esc(x.name)}</b><small>${x.live ? `<span class="live">● </span>` : ""}${esc(x.sub)}</small></span>${x.g ? "</a>" : "</div>"}`).join("")}</div>` : empty("Nenhum jogo no momento."), { ico: "pad", cls: "compact" }); })()}
      ${card("Conquistas", `<div class="pach-l">${levelBadge(m.id, true)}<div><span class="meter"><i style="width:${lv.pct}%"></i></span><small>${count.conquistas} de ${ach.length} desbloqueadas</small></div></div>${got.length ? `<div class="pach">${got.slice(0, 6).map((a) => `<span class="pach-i r-${a.rarity}" data-tip="${esc(a.name)} · ${esc(a.desc)}">${em(a.icon)}</span>`).join("")}</div>` : ""}`, { ico: "spark", cls: "compact", extra: `<button class="card-link" data-action="prof-tab" data-k="conquistas">Ver ${icon("chev")}</button>` })}
      ${(() => {
        if (isMe) { const l = S.members.filter((o) => o.id !== m.id).map((o) => ({ o, a: affinity(m.id, o.id) })).filter((x) => x.a).sort((x, z) => z.a.pct - x.a.pct);
          return l.length ? card("Com quem eu combino", `<div class="rows">${l.slice(0, 4).map(({ o, a }) => `<a href="#/comparar/${o.id}" class="row">${avatar(o, "sm")}<span class="row-t"><b>${esc(o.name)}</b><small>${a.n} ${a.n === 1 ? "jogo" : "jogos"} em comum</small></span><b class="acc-t">${a.pct}%</b></a>`).join("")}</div>`, { ico: "users", cls: "compact" }) : ""; }
        const a = affinity(S.me.id, m.id), go = `<a class="card-link" href="#/comparar/${m.id}">Comparar ${icon("chev")}</a>`;
        if (!a) { const x = missingMine(m.id).find((v) => v.played); // sem nota em comum: mostra por onde começar
          return card("Você e " + nm, `<p class="muted small">Vocês ainda não avaliaram um jogo em comum.${x ? " Dá para começar por este:" : ""}</p>${x ? `<div class="rows"><div class="row miss"><a href="#/jogo/${x.g.id}">${cover(x.g, "c-xs", { link: false })}<span class="row-t"><b>${esc(x.g.title)}</b><small>${gaveTxt(x)}</small></span></a><button class="btn sm primary" data-action="rate" data-id="${x.g.id}">Avaliar</button></div></div>` : ""}`, { ico: "users", cls: "compact", extra: go }); }
        const common = rs.filter((e) => S.entries.some((o) => o.game_id === e.game_id && o.user_id === S.me.id && isRated(o))).map((e) => gameById(e.game_id)).filter(Boolean);
        return card("Você e " + nm, `<div class="paff"><b>${a.pct}%</b><span>de afinidade<small>${a.n} ${a.n === 1 ? "jogo" : "jogos"} em comum · diferença média de ${fmt(a.d)}</small></span></div><div class="cgrid xs3">${common.slice(0, 3).map((g) => cover(g)).join("")}</div>`, { ico: "users", cls: "compact", extra: go });
      })()}
      ${favs.length ? card("Favoritos", `<div class="cgrid xs3">${favs.slice(0, 6).map((g) => cover(g)).join("")}</div>`, { ico: "heart", cls: "compact" }) : ""}
      ${card("Gêneros", gh.length ? donut(gh, "horas") : donut(genreCount(es.filter(isPlayed))), { ico: "grid", cls: "compact" })}`;
    body = `<div class="split"><div class="split-main">${main}</div><aside class="split-side">${side}</aside></div>`;
  }
  const stat = (v, l, cls = "", k = "") => `<${k ? `button data-action="prof-tab" data-k="${k}"` : "div"} class="${cls}"><b>${v}</b><span>${l}</span></${k ? "button" : "div"}>`;
  return `
    <section class="pbanner" style="${bgVar(memberBanner(m))}"></section>
    <section class="phero">
      ${avatar(m, "xl")}
      <div class="phero-t">
        <h1>${nm} ${levelBadge(m.id, true)}${pl.length ? ` <button class="pt-b pt-${pl.slice().sort(rarer)[0].tier}" data-action="prof-tab" data-k="plat" title="${pl.length === 1 ? "1 platina" : `${pl.length} platinas`}">${icon("trophy")}${pl.length}</button>` : ""}</h1>
        ${(() => { const t = shownTitles(m); return t.featured ? `<a href="#/desafios" data-action="ch-tab" data-k="titulos" class="feat-title ${t.featured.crown ? "crown" : "r-" + t.featured.rarity}" data-tip="${esc(t.featured.desc)}">${em(t.featured.crown ? "👑" : t.featured.icon)} ${esc(t.featured.label)}</a>` : ""; })()}
        <p class="muted small">${[m.created_at ? `membro desde ${new Date(m.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}` : "", aff ? `<b class="acc-t">${aff.pct}% de afinidade com você</b>` : ""].filter(Boolean).join(" · ")}</p>
        ${m.bio ? `<p class="bio">${esc(m.bio)}</p>` : ""}
        ${shownTitles(m).tags.length || platforms.length ? `<div class="tags">${shownTitles(m).tags.map(titleTag).join("")}${platforms.map((p) => `<span class="tag">${esc(p)}</span>`).join("")}</div>` : ""}
      </div>
      <div class="phero-a">${isMe ? `<a href="#/perfil" class="btn">${icon("gear")} Editar perfil</a>` : `<a href="#/comparar/${m.id}" class="btn primary">Comparar comigo</a>`}<button class="btn" data-action="who" data-id="${m.id}" data-go="rankings">${icon("trophy")} ${isMe ? "Meu ranking" : `Ranking de ${nm}`}</button></div>
    </section>
    ${isMe && tab === "geral" ? retroCall("eu") : ""}
    ${tabBar(tabs.map(([k, l]) => ({ l, ic: PROF_IC[k], on: tab === k, n: k === "geral" ? "" : count[k], at: `data-action="prof-tab" data-k="${k}"` })))}
    ${tab === "geral" ? `<div class="dstrip">${stat(fmtH(memberHours(m.id)), "horas jogadas")}${stat(es.filter((e) => e.status === "zerado").length, "zerados", "", "jogos")}${count.plat ? stat(count.plat, count.plat === 1 ? "platina" : "platinas", "gold", "plat") : ""}${stat(rs.length, "jogos avaliados", "", "jogos")}${stat(rs.length ? fmt(avg(rs.map((e) => +e.rating))) : "–", "nota média", "gold")}</div>` : ""}
    ${body}`;
}

// "Quero comprar" de uma pessoa: capas com o preço de hoje na Steam
const steamLinked = (m) => Array.isArray(m.steam_wish);
function buySection(m) {
  const isMe = m.id === S.me.id, all = entriesBy(m.id).filter((e) => e.status === "comprar").map((e) => ({ e, g: gameById(e.game_id) })).filter((x) => x.g);
  all.forEach((x) => { x.app = steamId(x.g); x.tag = priceTag(x.app); x.p = priceCache[x.app]?.p; });
  const sale = all.filter((x) => x.p?.discount > 0), f = ui.buyF === "promo" && sale.length ? "promo" : "";
  const sorts = BUY_SORT.filter(([k]) => (k !== "steam" || steamLinked(m)) && (k !== "preco" || all.some((x) => x.p?.final >= 0))), so = sorts.some(([k]) => k === ui.buySort) ? ui.buySort : "recente";
  const pos = new Map((m.steam_wish || []).map((a, i) => [a, i])), at = (x) => pos.get(x.app) ?? 1e6, cost = (x) => (x.p?.final >= 0 ? x.p.final : 1e6), byName = (a, b) => a.g.title.localeCompare(b.g.title, "pt-BR");
  const list = (f ? sale : all).slice().sort(so === "nome" ? byName : so === "steam" ? (a, b) => at(a) - at(b) || byName(a, b) : so === "preco" ? (a, b) => cost(a) - cost(b) || byName(a, b) : (a, b) => String(b.e.updated_at || "").localeCompare(String(a.e.updated_at || "")));
  const max = +ui.buyMax || 42;
  const link = !isMe || store.mode !== "supabase" ? "" : wishSteamBtn("sm");
  if (!all.length) return empty(isMe ? "Nada em Quero comprar ainda. Marque na página de um jogo ou traga a sua lista de desejos da Steam." : "Nada em Quero comprar ainda.", link);
  return `<div class="dbar"><div class="chips"><button class="chip ${f ? "" : "on"}" data-action="pick" data-k="buyF" data-id="">Todos<span class="tab-n">${all.length}</span></button>${sale.length ? `<button class="chip ${f ? "on" : ""}" data-action="pick" data-k="buyF" data-id="promo">Em promoção<span class="tab-n">${sale.length}</span></button>` : ""}</div>
      <div class="buy-r">${link}<select class="sel-sm" data-change="buySort" aria-label="Ordenar">${sorts.map(([k, l]) => `<option value="${k}" ${so === k ? "selected" : ""}>Ordenar: ${l}</option>`).join("")}</select></div></div>
    <div class="cgrid">${list.slice(0, max).map((x) => coverCard(x.g, { sub: x.tag || esc(year(x.g)) })).join("")}</div>
    ${list.length > max ? `<div class="more"><button class="btn" data-action="pick" data-k="buyMax" data-id="${max + 42}">Mostrar mais (${list.length - max})</button></div>` : ""}`;
}
const wishSteamBtn = (cls = "") => (S.me.steam_id
  ? `<button type="button" class="btn ${cls} ${steamLinked(S.me) ? "" : "primary"}" data-action="wish-steam">${icon("steam")} ${steamLinked(S.me) ? "Atualizar pela Steam" : "Ligar à lista da Steam"}</button>`
  : `<a class="btn ${cls} primary" href="#/perfil" data-action="set-tab" data-k="steam">${icon("steam")} Ligar à lista da Steam</a>`);

function steamSection(m) {
  const lib = libOf(m.id).slice().sort((a, b) => b.playtime - a.playtime), isMe = m.id === S.me.id;
  if (!lib.length) return empty(isMe ? "Importe sua biblioteca da Steam para ver seus jogos e horas aqui." : "Não importou a Steam.", isMe && store.mode === "supabase" ? `<a class="btn primary" href="#/perfil" data-action="set-tab" data-k="steam">${icon("steam")} Importar Steam</a>` : "");
  const shown = ui.libAll ? lib : lib.slice(0, 24);
  return `<p class="note">${icon("steam")} ${lib.length} jogos · ${lib.filter((l) => l.playtime > 0).length} jogados · ${fmtH(sum(lib.map((l) => l.playtime)) / 60)}. Ela aparece só no perfil e não entra nos dados do grupo.</p>
    ${isMe ? `<div class="row-a"><button class="btn primary sm" data-action="sync-steam">${icon("steam")} Trazer jogados para Meus jogos</button><button class="btn sm" data-action="steam-refresh">Atualizar agora</button></div>` : ""}
    <div class="cgrid">${shown.map((l) => { const g = steamGame(l.appid); const fake = { title: l.name, cover_url: steamImg(l.appid), background_url: steamImg(l.appid, "header") };
      return `<article class="ccard">${g ? cover(g, "", { inner: `<span class="cv-tag"><span class="pill">${l.playtime ? fmtH(l.playtime / 60) : "nunca jogado"}</span></span>` }) : cover(fake, "", { link: false, inner: `<span class="cv-tag"><span class="pill">${l.playtime ? fmtH(l.playtime / 60) : "nunca jogado"}</span></span>` })}
        ${g ? `<a href="#/jogo/${g.id}" class="cc-t">${esc(l.name)}</a>` : `<span class="cc-t">${esc(l.name)}</span>`}
        <span class="cc-s">${isMe && !(g && myEntry(g.id) && isRated(myEntry(g.id))) ? `<button class="linkbtn" data-action="add-steam" data-appid="${l.appid}" data-name="${esc(l.name)}">${icon("star")} Avaliar</button>` : g && entriesBy(m.id).find((e) => e.game_id === g.id && isRated(e)) ? `★ ${fmt(+entriesBy(m.id).find((e) => e.game_id === g.id).rating)}` : ""}</span></article>`; }).join("")}</div>
    ${lib.length > 24 ? `<div class="more"><button class="btn" data-action="lib-all">${ui.libAll ? "Mostrar menos" : `Ver todos os ${lib.length}`}</button></div>` : ""}`;
}

function viewCompare(id) {
  const other = S.members.find((x) => x.id === id);
  if (!other || other.id === S.me.id) return `${pageHead("amigos", "Comparar")}${empty("Escolha um amigo para comparar.", `<a href="#/amigos" class="btn">Ver amigos</a>`)}`;
  const me = S.me;
  const mine = Object.fromEntries(ratedBy(me.id).map((e) => [e.game_id, e]));
  const theirs = Object.fromEntries(ratedBy(other.id).map((e) => [e.game_id, e]));
  const both = Object.keys(mine).filter((gid) => theirs[gid] && gameById(gid)).sort((a, b) => Math.abs(theirs[b].rating - mine[b].rating) - Math.abs(theirs[a].rating - mine[a].rating));
  const aff = affinity(me.id, other.id);
  const onlyThem = Object.keys(theirs).filter((gid) => !mine[gid] && gameById(gid)).sort((a, b) => theirs[b].rating - theirs[a].rating);
  const onlyMe = Object.keys(mine).filter((gid) => !theirs[gid] && gameById(gid)).sort((a, b) => mine[b].rating - mine[a].rating);
  const catDiff = CATS.map(([k, l]) => { const d = both.filter((gid) => mine[gid][k] != null && theirs[gid][k] != null).map((gid) => mine[gid][k] - theirs[gid][k]); return [l, avg(d), d.length]; });
  const side = (m) => `<a href="#/membro/${m.id}" class="vs-p">${avatar(m, "xl")}<b>${esc(m.name)}</b><small>${ratedBy(m.id).length} avaliados · média ${fmt(avg(ratedBy(m.id).map((e) => +e.rating)))}</small></a>`;
  return `${pageHead("amigos", `Você e ${esc(other.name)}`, "Só com jogos que vocês avaliaram.", "", both.length ? { hero: heroOf(["O favorito de vocês dois", both.slice().sort((a, b) => +mine[b].rating + +theirs[b].rating - mine[a].rating - theirs[a].rating).map(gameById)]) } : { art: memberBanner(other) })}
    <section class="vs">${side(me)}<div class="vs-m">${aff ? `${ring(aff.pct, `${aff.pct}%`, "afinidade")}<small class="muted">${both.length} ${both.length === 1 ? "jogo" : "jogos"} em comum</small>` : `<p class="muted">Vocês ainda não avaliaram nenhum jogo em comum.</p>`}</div>${side(other)}</section>
    ${catDiff.some(([, v]) => v != null) ? card("Critério por critério", `<p class="muted small">Média de cada um nos jogos que os dois avaliaram.</p><div class="cmpc">${CATS.map(([k, l]) => { const gs = both.filter((gid) => mine[gid][k] != null && theirs[gid][k] != null); if (!gs.length) return ""; const a = avg(gs.map((gid) => +mine[gid][k])), b = avg(gs.map((gid) => +theirs[gid][k])); return `<div class="cmpc-r"><span class="cmpc-l">${l}</span><div class="cmpc-b"><i class="me" style="width:${a * 10}%"></i><b>${fmt(a)}</b></div><div class="cmpc-b"><i class="ot" style="width:${b * 10}%"></i><b>${fmt(b)}</b></div><small>${Math.abs(a - b) < 0.5 ? "pensam igual" : `${esc((a > b ? me : other).name)} dá mais`}</small></div>`; }).join("")}</div><div class="cmpc-leg"><span><i class="me"></i>${esc(me.name)}</span><span><i class="ot"></i>${esc(other.name)}</span></div>`, { ico: "chart" }) : ""}
    ${both.length ? card("Jogos em comum", `<div class="table-wrap"><table class="table"><thead><tr><th>Jogo</th><th>${esc(me.name)}</th><th>${esc(other.name)}</th><th>Diferença</th></tr></thead><tbody>${both.map((gid) => { const g = gameById(gid), a = +mine[gid].rating, b = +theirs[gid].rating, d = a - b; return `<tr><td><a href="#/jogo/${g.id}" class="tcell">${cover(g, "c-xxs", { link: false })}<span>${esc(g.title)}</span></a></td><td>${score(a)}</td><td>${score(b)}</td><td><b class="${Math.abs(d) >= 3 ? "neg" : Math.abs(d) <= 1 ? "pos-t" : ""}">${d > 0 ? "+" : ""}${fmt(d)}</b></td></tr>`; }).join("")}</tbody></table></div>`, { ico: "users" }) : ""}
    <div class="grid g-2">
      ${card(`${esc(other.name)} avaliou e você não`, onlyThem.length ? `<div class="cgrid sm">${onlyThem.slice(0, 12).map((gid) => coverCard(gameById(gid), { value: +theirs[gid].rating, sub: myEntry(gid) && wants(myEntry(gid)) ? "na sua lista" : "" })).join("")}</div>` : empty("Nada por aqui."))}
      ${card(`Você avaliou e ${esc(other.name)} não`, onlyMe.length ? `<div class="cgrid sm">${onlyMe.slice(0, 12).map((gid) => coverCard(gameById(gid), { value: +mine[gid].rating, sub: "" })).join("")}</div>` : empty("Nada por aqui."))}
    </div>`;
}

/* ============================ PÁGINA DO JOGO ============================ */
// completa sozinho os dados que faltam (sobre, imagens, lojas, Metacritic...) de jogos que vieram da Steam
const enriched = new Set();
async function enrichGame(g) {
  if (!g || enriched.has(g.id)) return;
  const missing = !g.description || !g.screenshots.length || !g.stores.length || !g.developers;
  const steamMissing = store.mode === "supabase" && steamId(g) && (!g.metacritic || !g.description);
  if (!missing && !steamMissing) return;
  enriched.add(g.id);
  const patch = {};
  // a loja da Steam tem Metacritic de jogos que o catálogo não tem, e descrição em português
  if (steamMissing) {
    try {
      const d = await store.steam("details", { appid: steamId(g) });
      if (d && !d.none) {
        if (!g.metacritic && d.metacritic) patch.metacritic = d.metacritic;
        if (!g.description && d.description) patch.description = d.description;
        if (!g.developers && d.developers) patch.developers = d.developers;
      }
    } catch { /* função da Steam ainda sem a ação "details" */ }
  }
  try {
    if (!missing || !hasRawg()) throw new Error("skip");
    let rid = g.rawg_id;
    if (!rid) {
      const res = await searchGames(cleanName(g.title));
      const hit = res.find((r) => normName(r.title) === normName(g.title)) || res.find((r) => normName(r.title).startsWith(normName(g.title)) || normName(g.title).startsWith(normName(r.title)));
      if (!hit || S.games.some((x) => x.rawg_id === hit.rawg_id && x.id !== g.id)) return;
      rid = hit.rawg_id;
    }
    const d = await gameDetails(rid);
    for (const k of ["description", "developers", "playtime", "metacritic", "released", "genre", "platform", "background_url", "slug"]) if (!g[k] && d[k]) patch[k] = d[k];
    if (!g.screenshots.length && d.screenshots.length) patch.screenshots = d.screenshots;
    if (!g.stores.length && d.stores.length) patch.stores = d.stores;
    if (!g.rawg_id) patch.rawg_id = rid;
    if (!g.steam_appid && d.steam_appid) patch.steam_appid = d.steam_appid;
    if (!g.cover_url && d.cover_url) patch.cover_url = d.cover_url;
  } catch (e) { if (e.message !== "skip") console.warn("Completar dados:", g.title, e.message); }
  if (!Object.keys(patch).length) return;
  try {
    await store.updateGame(g.id, patch);
    Object.assign(g, patch);
    if (currentGameId() === g.id && !userBusy()) render();
  } catch (e) { console.warn("Salvar dados completados:", g.title, e.message); }
}
// conquistas da Steam de cada amigo + platinas, dificuldade e dicas
function gameAchCard(g) {
  const sid = steamId(g);
  const all = S.members.map((m) => ({ m, a: achOf(m.id, sid), e: entriesBy(m.id).find((x) => x.game_id === g.id) })).filter((x) => (x.a && x.a.total) || isPlat(x.e))
    .sort((x, y) => isPlat(y.e) - isPlat(x.e) || achPct(y.a) - achPct(x.a));
  if (!all.length) return "";
  const plats = all.filter((x) => isPlat(x.e)), diffs = plats.map((x) => +x.e.platinum_difficulty).filter(Boolean);
  const tips = plats.filter((x) => (x.e.platinum_tip || "").trim());
  const rare = all.filter((x) => x.a?.rarest_name).sort((x, y) => x.a.rarest_pct - y.a.rarest_pct)[0];
  const LIM = 6, shown = ui.achAll ? all : all.slice(0, LIM), tipsShown = ui.tipsAll ? tips : tips.slice(0, 2);
  const sum = [plats.length ? `<span class="ach-chip gold">${em("🏆")} ${plats.length} ${plats.length === 1 ? "platina" : "platinas"}</span>` : "", diffs.length ? `<span class="ach-chip">Dificuldade ${fmt(avg(diffs))}/5 · ${DIFF[Math.round(avg(diffs))]}</span>` : "", (() => { const t = plats.map((x) => siteTrophy(x.e)).find((x) => x?.pct != null); return t ? `<span class="ach-chip gold">Platina ${tName(t).toLowerCase()} · ${tRare(t).toLowerCase()}</span>` : ""; })(), rare ? `<span class="ach-chip">Mais rara do grupo: <b>${esc(rare.a.rarest_name)}</b> · ${fmt(+rare.a.rarest_pct)}% dos jogadores · ${esc(rare.m.name)}</span>` : ""].filter(Boolean).join("");
  return card("Conquistas e platina", `
    ${sum ? `<div class="gach-sum">${sum}</div>` : ""}
    <div class="ach-grid">${shown.map(({ m, a, e }) => `<a href="#/membro/${m.id}" class="ach-c ${isPlat(e) ? "plat" : ""}" title="${esc(m.name)}">${avatar(m, "sm")}<span class="ach-t"><b>${esc(m.name)}</b>${a && a.total ? `<span class="ach-line"><span class="meter sm"><i style="width:${achPct(a) * 100}%"></i></span><small>${a.unlocked}/${a.total}</small></span>` : `<small class="muted">marcado à mão</small>`}</span>${isPlat(e) ? `<span class="ach-tr" title="Platinado${e.platinum_on ? " em " + fmtDate(e.platinum_on) : ""}">${em("🏆")}</span>` : `<span class="ach-p">${Math.round(achPct(a) * 100)}%</span>`}</a>`).join("")}</div>
    ${all.length > LIM ? `<button class="linkbtn" data-action="ach-all">${ui.achAll ? "Mostrar menos" : `Ver todos (${all.length})`}</button>` : ""}
    ${tips.length ? `<div class="tips"><span class="label">Dicas de quem platinou</span>${tipsShown.map(({ m, e }) => `<p>${avatar(m, "xs")}<span><b>${esc(m.name)}:</b> ${esc(e.platinum_tip)}</span></p>`).join("")}${tips.length > 2 ? `<button class="linkbtn" data-action="tips-all">${ui.tipsAll ? "Mostrar menos" : `Ver todas as dicas (${tips.length})`}</button>` : ""}</div>` : ""}`, { ico: "trophy", cls: "gold-card ach-card" });
}
/* ============================ PLATINAS ============================ */
// raridade: quem completou tem também a conquista mais rara do jogo; então o % dela é o máximo de jogadores que chegaram aos 100%
// [nome, pontos de platina, experiência para o nível]
const TIER = { ultra: ["Ultra rara", 100, 150], muito: ["Muito rara", 50, 100], rara: ["Rara", 25, 75], comum: ["Comum", 10, 50] }, TIERS = Object.keys(TIER);
const tierOf = (pct, d) => (pct != null ? (pct <= 1 ? "ultra" : pct <= 5 ? "muito" : pct <= 15 ? "rara" : "comum") : d >= 5 ? "ultra" : d === 4 ? "muito" : d === 3 ? "rara" : "comum");
const fullAch = (a) => !!a?.total && a.unlocked >= a.total;
function siteTrophy(e) {
  const g = gameById(e.game_id); if (!g) return null;
  const appid = steamId(g), a = achOf(e.user_id, appid), pct = fullAch(a) && a.rarest_pct != null ? +a.rarest_pct : null, d = +e.platinum_difficulty || 0;
  return { uid: e.user_id, e, g, appid, name: g.title, on: dayOf(e.platinum_on), d, tip: (e.platinum_tip || "").trim(), hours: +e.hours || (libGame(e.user_id, appid)?.playtime || 0) / 60, pct, tier: tierOf(pct, d) };
}
// todas as platinas de uma pessoa: as do site e os jogos 100% na Steam que ainda não estão nele
function trophiesOf(uid) {
  const site = entriesBy(uid).filter(isPlat).map(siteTrophy).filter(Boolean), has = new Set(site.map((t) => t.appid).filter(Boolean));
  const steam = S.steam_achievements.filter((a) => a.user_id === uid && fullAch(a) && !has.has(a.appid)).map((a) => {
    const g = steamGame(a.appid), lib = libGame(uid, a.appid), pct = a.rarest_pct != null ? +a.rarest_pct : null;
    return g || lib ? { uid, e: null, g, appid: a.appid, name: g?.title || cleanName(lib.name), on: dayOf(a.last_unlock), d: 0, tip: "", hours: (lib?.playtime || 0) / 60, pct, tier: tierOf(pct, 0) } : null;
  }).filter(Boolean);
  return [...site, ...steam].sort((a, b) => b.on.localeCompare(a.on));
}
const rarer = (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || (a.pct ?? 100) - (b.pct ?? 100) || b.d - a.d || b.on.localeCompare(a.on);
const tPoints = (l) => sum(l.map((t) => TIER[t.tier][1]));
const pctNum = (p) => (p >= 10 ? Math.round(p) : fmt(p).replace(",0", "")), pctTxt = (p) => (p < 0.1 ? "&lt;0,1%" : `${pctNum(p)}%`);
const tName = (t) => (t.pct != null ? TIER[t.tier][0] : t.d ? `Dificuldade ${t.d}/5` : "Marcada à mão");
const tBig = (t) => (t.pct != null || t.d ? `<b>${tName(t)}</b>` : "");
const tRare = (t) => (t.pct == null ? "" : t.pct < 0.1 ? "Menos de 0,1% dos jogadores completaram" : `No máximo ${pctNum(t.pct)}% dos jogadores completaram`);
const tGame = (t) => t.g || { title: t.name, cover_url: steamImg(t.appid), background_url: steamImg(t.appid, "header") };
const tArt = (t) => (t.g ? heroArt(t.g) || artUrl(t.g) : steamImg(t.appid, "library_hero"));
const tMedal = (tier, cls = "") => `<span class="pt-md pt-${tier} ${cls}">${icon("trophy")}</span>`;
const tBits = (t) => [t.on ? fmtDate(t.on) : "", t.hours >= 1 ? fmtH(t.hours) : "", t.pct != null && t.d ? `dificuldade ${t.d}/5` : ""].filter(Boolean).join(" · ");
const tLink = (t, cls, body, style = "") => (t.g ? `<a href="#/jogo/${t.g.id}" class="${cls}" ${style ? `style="${style}"` : ""}>${body}</a>` : `<div class="${cls}" ${style ? `style="${style}"` : ""}>${body}</div>`);
const rateBtn = (t) => (t.uid !== S.me.id || (t.e && isRated(t.e)) ? "" : t.g ? `<button class="linkbtn" data-action="rate" data-id="${t.g.id}">${icon("star")} Avaliar</button>` : `<button class="linkbtn" data-action="add-steam" data-appid="${t.appid}" data-name="${esc(t.name)}">${icon("star")} Avaliar</button>`);
// a estante: capas em pé numa prateleira. Com poucas, viram cartões largos para não sobrar espaço
function trophyShelf(l, { who = false, n = 0, plain = false } = {}) {
  const faces = (t) => (who ? `<span class="pt-who">${(t.all || [t]).map((x) => avatar(member(x.uid), "xs")).join("")}</span>` : "");
  if (l.length < 4) return `<div class="pt-ws" style="--n:${l.length}">${l.map((t) => tLink(t, `pt-w pt-${t.tier}`, `${tMedal(t.tier)}<span><b>${esc(t.name)}</b><em>${tName(t)}${t.pct != null ? ` · ${pctTxt(t.pct)}` : ""}</em><small>${tBits(t)}</small></span>${faces(t)}`, bgVar(tArt(t)))).join("")}</div>`;
  // número de colunas que deixa a última fileira mais cheia
  const miss = (c) => (c - (l.length % c)) % c, cols = n || (l.length < 8 ? Math.max(5, l.length) : [7, 6, 5].sort((a, b) => miss(a) - miss(b))[0]);
  // lugares vagos completam a última fileira (o número de colunas muda no tablet e no celular)
  const free = n ? "" : [0, 1, 2, 3, 4, 5].map((i) => [[cols, "d"], [5, "t"], [3, "m"]].filter(([x]) => i < miss(x)).map(([, w]) => "e-" + w).join(" ")).filter(Boolean).map((w) => `<div class="pt-i pt-e ${w}" aria-hidden="true"><div class="pt-c"><span>${icon("trophy")}</span></div></div>`).join("");
  return `<div class="pt-shelf ${n ? "fix" : ""}" style="--n:${cols}">${l.map((t) => `<article class="pt-i pt-${t.tier}"><div class="pt-c">${cover(tGame(t))}${tMedal(t.tier)}</div><div class="pt-p"><b>${esc(t.name)}</b><em>${tName(t)}${t.pct != null ? ` · ${pctTxt(t.pct)}` : ""}</em><small>${n ? (t.on ? fmtDate(t.on) : t.hours >= 1 ? fmtH(t.hours) : "") : tBits(t)}</small>${faces(t)}${who || plain ? "" : rateBtn(t)}</div></article>`).join("")}${free}</div>`;
}
const tierRow = (l) => `<div class="pt-ts">${TIERS.map((k) => { const n = l.filter((t) => t.tier === k).length; return `<div class="${n ? "" : "zero"}">${tMedal(k)}<b>${n}</b><span>${TIER[k][0]}</span></div>`; }).join("")}</div>`;
const TR_SORT = [["", "Mais recentes"], ["rara", "Mais raras"], ["horas", "Mais horas"]];
const trSorted = (l) => (ui.trSort === "rara" ? l.slice().sort(rarer) : ui.trSort === "horas" ? l.slice().sort((a, b) => b.hours - a.hours) : l);
const trChips = () => `<div class="chips">${TR_SORT.map(([k, t]) => `<button class="chip ${(ui.trSort || "") === k ? "on" : ""}" data-action="pick" data-k="trSort" data-id="${k}">${t}</button>`).join("")}</div>`;
const trHelp = () => help("Como a raridade e os pontos funcionam?", `Quem fez 100% tem até a conquista mais rara do jogo, então a porcentagem dela na Steam mostra o máximo de jogadores que chegaram lá. Até 1% é ultra rara (100 pontos), até 5% é muito rara (50), até 15% é rara (25) e acima disso é comum (10). Platina marcada à mão, sem dados da Steam, usa a dificuldade: 5/5 vale 100, 4/5 vale 50, 3/5 vale 25 e o resto vale 10. Os pontos definem a ordem do grupo, a coroa Lenda das Platinas e o prêmio Platinador da retrospectiva. Platina rara também sobe mais o seu nível.`);
// jogos mais perto dos 100%, de quem for
function nearPlat(uid, min = 0.5) {
  return S.steam_achievements.filter((a) => a.user_id === uid && achPct(a) >= min && achPct(a) < 1).sort((a, b) => achPct(b) - achPct(a)).map((a) => { const g = steamGame(a.appid), lib = libGame(uid, a.appid); return g || lib ? { a, g, appid: a.appid, name: g?.title || cleanName(lib.name), left: a.total - a.unlocked } : null; }).filter(Boolean);
}
const nearRow = (x, uid) => {
  const by = x.g ? entriesOf(x.g.id).filter((e) => isPlat(e) && e.user_id !== uid) : [];
  return tLink(x, "pt-n", `${cover(tGame(x), "c-xs", { link: false })}<span class="row-t"><b>${esc(x.name)}</b><span class="meter"><i style="width:${achPct(x.a) * 100}%"></i></span><small>${x.left === 1 ? "falta 1 conquista" : `faltam ${x.left} conquistas`}${by.length ? ` · ${by.map((e) => (e.user_id === S.me.id ? "você" : esc(member(e.user_id).name))).join(" e ")} já ${by.length > 1 ? "platinaram" : "platinou"}` : ""}</small></span><strong>${Math.floor(achPct(x.a) * 100)}%</strong>`);
};
const trophyHero = (t, label, who = "") => `<section class="pt-hero pt-${t.tier}" style="${bgVar(tArt(t))}"><div class="pt-hero-t"><span class="pt-k">${label}</span>
        ${t.g ? `<a href="#/jogo/${t.g.id}" aria-label="${esc(t.name)}">${gameLogo(t.g, "h2")}</a>` : `<h2 class="logo-t">${esc(t.name)}</h2>`}
        ${tBig(t) ? `<p>${tBig(t)}${tRare(t) ? `<span>${tRare(t)}</span>` : ""}</p>` : ""}${who || tBits(t) ? `<small>${[who, tBits(t)].filter(Boolean).join(" · ")}</small>` : ""}${t.tip ? `<q>${esc(t.tip)}</q>` : ""}</div>${tMedal(t.tier, "xl")}</section>`;
// o mesmo jogo platinado por mais de uma pessoa vira um item só
const mergeTrophies = (l) => Object.values(l.reduce((o, t) => { (o[t.g?.id || t.appid] ||= []).push(t); return o; }, {})).map((ts) => { const o = ts.slice().sort((a, b) => a.on.localeCompare(b.on)), best = ts.slice().sort(rarer)[0]; return { ...best, on: o.at(-1).on, hours: Math.max(...ts.map((t) => t.hours)), all: o }; });
const tWho = (t) => (t.all || [t]).map((x) => esc(member(x.uid).name)).join(" e ");
// a sala de troféus de uma pessoa (aba do perfil e filtro da página do grupo)
function trophyRoom(m) {
  const l = trophiesOf(m.id), isMe = m.id === S.me.id, near = nearPlat(m.id).slice(0, 6), y = String(new Date().getFullYear());
  const nearSec = near.length ? `<section class="psec"><header class="psec-h"><h2>Rumo à platina</h2></header><div class="pt-ns">${near.map((x) => nearRow(x, m.id)).join("")}</div></section>` : "";
  if (!l.length) return `${empty(isMe ? "Sua estante está vazia. Faça 100% das conquistas de um jogo e a primeira platina aparece aqui." : `${esc(m.name)} ainda não platinou nenhum jogo.`)}${nearSec}`;
  const top = l.slice().sort(rarer)[0], hrsT = sum(l.map((t) => t.hours)), inY = l.filter((t) => t.on.startsWith(y)).length, loose = isMe ? l.filter((t) => !t.e || !isRated(t.e)) : [];
  return `
    ${trophyHero(top, l.length === 1 ? "A primeira platina" : top.pct != null ? "A platina mais rara" : "A platina em destaque")}
    <div class="dstrip"><div class="gold"><b>${l.length}</b><span>${l.length === 1 ? "platina" : "platinas"}</span></div><div><b>${fmtInt(tPoints(l))}</b><span>pontos</span></div>${hrsT >= 1 ? `<div><b>${fmtH(hrsT)}</b><span>nesses jogos</span></div>` : ""}<div><b>${inY}</b><span>em ${y}</span></div></div>
    ${l.length > 1 ? `<section class="psec">${tierRow(l)}</section>
    <section class="psec"><header class="dbar"><h2>Estante</h2>${l.length > 3 ? trChips() : ""}</header>${trophyShelf(trSorted(l))}</section>` : ""}
    ${loose.length ? `<p class="note">${icon("star")} ${loose.length === 1 ? "1 platina sua está sem nota" : `${loose.length} platinas suas estão sem nota`}. Elas aparecem aqui, mas só contam na disputa do grupo depois de avaliadas.${l.length < 4 ? ` ${rateBtn(loose[0])}` : ""}</p>` : ""}
    ${nearSec}${trHelp()}`;
}
// a página do grupo: quem caça mais, a estante de todos e quem está na corrida (só jogos avaliados)
function viewPlatinas() {
  const w = groupWho(), wm = w && member(w);
  if (wm) { const l = trophiesOf(w), t = l.slice().sort(rarer).find((x) => x.g); return `${pageHead("grupo", w === S.me.id ? "Minhas platinas" : `Platinas de ${esc(wm.name)}`, "Inclui os jogos 100% na Steam que ainda não têm nota.", "", { hero: t && heroOf(["A platina mais rara", [t.g]]) })}${whoFilter()}${trophyRoom(wm)}`; }
  const by = S.members.map((m) => { const l = trophiesOf(m.id).filter((t) => t.e && isRated(t.e)); return { m, l, p: tPoints(l), top: l.slice().sort(rarer)[0] }; }).filter((x) => x.l.length).sort((a, b) => b.p - a.p || b.l.length - a.l.length);
  const pos = (x) => 1 + by.filter((o) => o.p > x.p).length;
  const all = by.flatMap((x) => x.l), games = mergeTrophies(all).sort((a, b) => b.on.localeCompare(a.on));
  const race = groupGames().map((g) => { const ps = S.members.map((m) => ({ m, a: achOf(m.id, steamId(g)) })).filter((x) => x.a?.total && x.a.unlocked).sort((a, b) => achPct(b.a) - achPct(a.a)), open = ps.filter((x) => !fullAch(x.a)); return { g, ps, best: open.length ? achPct(open[0].a) : 0 }; }).filter((x) => x.ps.length > 1 && x.best >= 0.15).sort((a, b) => b.best - a.best).slice(0, 6);
  const tips = all.filter((t) => t.tip).slice(0, 6), loose = trophiesOf(S.me.id).filter((t) => !t.e || !isRated(t.e)).length;
  const raceTxt = ({ ps }) => { const [a, b] = ps, d = a.a.unlocked - b.a.unlocked, n = (x) => (x.m.id === S.me.id ? "Você" : esc(x.m.name)); return fullAch(a.a) ? `${n(a)} já platinou` : d ? `${n(a)} na frente por ${d === 1 ? "1 conquista" : `${d} conquistas`}` : "Empate"; };
  return `${pageHead("grupo", "Platinas", all.length ? `${all.length === 1 ? "1 platina" : `${all.length} platinas`} em jogos avaliados pela galera.` : "Os troféus de quem vai até os 100%.", "", { hero: heroOf(["A platina mais rara do grupo", all.slice().sort(rarer).map((t) => t.g)]) })}
    ${whoFilter()}
    ${by.length ? `<div class="pt-hs" style="--n:${Math.min(by.length, 3)}">${by.map((x) => `<article class="pt-h" style="${bgVar(tArt(x.top))}"><header>${avatar(x.m, "lg")}<span><a href="#/membro/${x.m.id}">${esc(x.m.name)}</a><small>${x.l.length === 1 ? "1 platina" : `${x.l.length} platinas`}</small></span><strong>${fmtInt(x.p)}<small>pontos</small></strong>${by.length > 1 ? `<i class="p${pos(x)}">${pos(x)}</i>` : ""}</header>${tierRow(x.l)}<footer class="pt-${x.top.tier}">${cover(x.top.g, "c-xs")}<span><small>${x.top.pct != null ? "A mais rara" : "Em destaque"}</small><b>${esc(x.top.name)}</b><em>${tName(x.top)}${x.top.pct != null ? ` · ${pctTxt(x.top.pct)}` : ""}</em></span></footer></article>`).join("")}</div>
    <section class="psec"><header class="dbar"><h2>Estante da galera</h2>${games.length > 3 ? trChips() : ""}</header>${trophyShelf(trSorted(games), { who: true })}</section>` : empty("Nenhuma platina com nota ainda. Marque “Platinei” ao avaliar um jogo, ou deixe a Steam marcar sozinha.")}
    ${loose ? `<p class="note">${icon("star")} ${loose === 1 ? "1 platina sua ainda não tem nota e não conta" : `${loose} platinas suas ainda não têm nota e não contam`} aqui. <button class="linkbtn" data-action="who" data-id="${S.me.id}">Ver quais</button></p>` : ""}
    ${race.length ? `<section class="psec"><header class="psec-h"><h2>Corrida pela platina</h2></header><div class="pt-rs">${race.map((x) => `<a href="#/jogo/${x.g.id}" class="pt-r">${cover(x.g, "c-sm", { link: false })}<span class="pt-rt"><b>${esc(x.g.title)}</b><small>${raceTxt(x)}</small>${x.ps.slice(0, 5).map(({ m, a }) => `<span class="pt-rl ${fullAch(a) ? "ok" : ""}">${avatar(m, "xs")}<span class="meter"><i style="width:${achPct(a) * 100}%"></i></span><em>${a.unlocked}/${a.total}</em></span>`).join("")}</span></a>`).join("")}</div></section>` : ""}
    ${tips.length ? `<section class="psec"><header class="psec-h"><h2>Dicas de quem platinou</h2></header><div class="pt-tips">${tips.map((t) => `<a href="#/jogo/${t.g.id}">${cover(t.g, "c-xs", { link: false })}<span><b>${esc(t.name)}</b><q>${esc(t.tip)}</q><small>${avatar(member(t.uid), "xs")} ${esc(member(t.uid).name)}${t.d ? ` · dificuldade ${t.d}/5` : ""}</small></span></a>`).join("")}</div></section>` : ""}
    ${by.length ? trHelp() : ""}`;
}
// o momento da platina: tela cheia com a arte do jogo
function openTrophy(l) {
  if (show || !l.length) return; l = l.slice().sort(rarer); const t = l[0], n = trophiesOf(S.me.id).length, rest = l.slice(1), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.createElement("div"); el.className = `show pt-show pt-${t.tier}`; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Platina em ${t.name}`);
  el.innerHTML = `<div class="sh-bg" style="${bgVar(tArt(t))}"></div><span class="pt-rays"></span>
    <div class="pt-sh">${tMedal(t.tier, "xl")}<small>${rest.length ? `${l.length} platinas novas` : "Platina conquistada"}</small>${t.g ? gameLogo(t.g, "h2") : `<h2 class="logo-t">${esc(t.name)}</h2>`}
      ${tBig(t) ? `<p>${tBig(t)}${tRare(t) ? `<span>${tRare(t)}</span>` : ""}</p>` : ""}<p class="pt-sl">${[n === 1 ? "A sua primeira platina" : `Agora são ${n} na sua estante`, t.hours >= 1 ? fmtH(t.hours) : ""].filter(Boolean).join(" · ")}</p>
      ${rest.length ? `<div class="pt-sc">${rest.slice(0, 6).map((x) => cover(tGame(x), "", { link: false })).join("")}</div>` : ""}
      <div class="row-a"><button class="btn primary" data-t="room">Ver minha estante</button><button class="btn" data-t="close">Continuar</button></div></div>${calm ? "" : confetti(700)}`;
  document.body.append(el); document.body.classList.add("showing"); $app().forEach((x) => (x.inert = true)); history.pushState({ show: 1 }, "");
  show = { el, from: null, key: (ev) => { if (ev.key === "Escape") { closeShow(); ev.preventDefault(); } } }; el.querySelector("[data-t=room]").focus({ preventScroll: true });
  el.addEventListener("click", (ev) => { const b = ev.target.closest("[data-t]"); if (!b) return; ev.stopPropagation(); if (b.dataset.t === "room") { ui.profTab = "plat"; history.replaceState(null, "", "#/me"); closeShow(false); scrollTo(0, 0); } else closeShow(); });
}
// a faixa de platina numa publicação do feed
function platStrip(e) {
  const t = siteTrophy(e); if (!t) return ""; const a = achOf(e.user_id, t.appid);
  return `<a href="#/jogo/${t.g.id}" class="pt-f pt-${t.tier}" style="${bgVar(tArt(t))}">${tMedal(t.tier)}<span><small>Platina</small><b>${tName(t)}</b>${tRare(t) ? `<em>${tRare(t)}</em>` : ""}<em>${[t.on ? fmtDate(t.on) : "", t.pct != null && t.d ? `dificuldade ${t.d}/5` : ""].filter(Boolean).join(" · ")}</em>${t.pct != null && a.rarest_name ? `<em>Conquista mais rara: ${esc(a.rarest_name)}</em>` : ""}</span></a>`;
}

// "Rumo à platina": meus 3 jogos mais perto dos 100%, a partir da metade
const almostThere = () => nearPlat(S.me.id).slice(0, 3).map((x) => nearRow(x, S.me.id)).join("");
function voteTable(g, rs, lim = 0) {
  const l = rs.slice().sort((x, y) => y.rating - x.rating), shown = lim ? l.slice(0, lim) : l;
  return `<div class="vtab"><div class="vt-h"><span>Quem</span>${CATS.map(([, l2, sh]) => `<span class="vt-c" title="${l2}">${sh}</span>`).join("")}<span class="vt-n">Nota</span></div>
    ${shown.map((e) => { const m = member(e.user_id); return `<div class="vt-r ${e.user_id === S.me.id ? "me" : ""}"><a href="#/membro/${m.id}" class="vt-m">${avatar(m, "sm")}<span><b>${esc(m.name)}${e.user_id === S.me.id ? " (você)" : ""}</b><small>${[e.status ? STATUS[e.status].label : "", e.platform ? esc(e.platform) : "", e.hours ? `${hrs(e.hours)}` : "", e.finished_on ? `zerou ${fmtDate(e.finished_on)}` : ""].filter(Boolean).join(" · ")}</small></span></a>${CATS.map(([k, l2]) => `<span class="vt-c ${scoreClass(e[k])}" title="${l2}">${e[k] != null ? fmtInt(e[k]) : "–"}</span>`).join("")}<span class="vt-n">${score(+e.rating)}</span></div>`; }).join("")}</div>`;
}
const gameReview = (e) => { const m = member(e.user_id); return `<article class="review">${avatar(m, "md")}<div class="review-b"><a href="#/membro/${m.id}" class="review-t">${esc(m.name)}</a><div class="review-s">${score(+e.rating)}${catChips(e)}<small class="muted">${ago(e.updated_at)}</small></div>${reviewHtml(e)}</div></article>`; };
const SERIES_KEY = "miudinhos-series-1"; let SER = {}; try { SER = JSON.parse(localStorage.getItem(SERIES_KEY) || "{}"); } catch { /* sem armazenamento */ }
const seriesBusy = new Set();
async function loadSeries(g) {
  const rid = g.rawg_id || recOf({ g })?.id; if (!rid || !hasRawg() || seriesBusy.has(rid)) return;
  const c = SER[rid], fresh = c && Date.now() - c.at < 30 * 864e5; if (fresh && c.ids.every((x) => TD.r[x])) return c.ids.length ? loadRecCovers(c.ids.map((x) => ({ rec: x, g: siteGameOf(x) }))) : null;
  seriesBusy.add(rid);
  try {
    const ids = fresh ? c.ids : await Taste.seriesIds(rid, g.title), need = ids.filter((x) => !TD.r[x]);
    if (need.length) (await Taste.byIds(need)).forEach((r) => (TD.r[r.id] = r));
    SER[rid] = { at: Date.now(), ids: ids.filter((x) => TD.r[x]) }; try { localStorage.setItem(SERIES_KEY, JSON.stringify(SER)); } catch { /* cheio */ }
    saveTaste(); redrawTaste();
  } catch (e) { console.warn("Série:", e.message); } // tenta de novo quando o site reabrir
}
const siteGameOf = (rid) => S.games.find((x) => x.rawg_id === rid) || S.games.find((x) => Taste.partKey(x.title) === Taste.partKey(TD.r[rid]?.n || "")) || null;
function seriesBox(g) {
  const ids = SER[g.rawg_id || recOf({ g })?.id]?.ids.filter((x) => TD.r[x]) || []; if (!ids.length) return "";
  const items = [{ g, y: year(g), here: true }, ...ids.map((x) => ({ rec: x, g: siteGameOf(x), y: (TD.r[x].r || "").slice(0, 4) }))].filter((x, i) => !i || x.g !== g).sort((a, b) => String(a.y || "9").localeCompare(String(b.y || "9")));
  if (items.length < 2) return "";
  // dos amigos, só conta o que avaliaram; meu, também o que joguei na Steam
  const mineLib = new Set(realGames(S.me.id).filter((l) => l.playtime >= 60).map((l) => Taste.partKey(cleanName(l.name))));
  items.forEach((x) => { const t = x.g?.title || TD.r[x.rec].n, me = x.g && myEntry(x.g.id); x.t = t; x.by = x.g ? ratedOf(x.g.id) : []; x.me = !x.by.some((e) => e.user_id === S.me.id) && ((me && !WISH.includes(me.status) && isPlayed(me)) || mineLib.has(Taste.partKey(t))); });
  const n = items.filter((x) => x.by.length || x.me).length;
  const inner = (x) => `${itemCover(x)}<b>${esc(x.t)}</b><small>${x.here ? "este jogo" : x.y || "&nbsp;"}</small><span class="ser-w">${x.by.map((e) => `<span title="${esc(member(e.user_id).name)}: ${fmt(+e.rating)}">${avatar(member(e.user_id), "xs")}${fmt(+e.rating)}</span>`).join("")}${x.me ? `<span title="Você jogou e ainda não avaliou">${avatar(S.me, "xs")}</span>` : ""}</span>`;
  return `<section class="psec"><header class="psec-h"><h2>Jogos da série</h2><span class="muted small">${n ? `${S.members.length > 1 ? "Vocês jogaram" : "Você jogou"} ${n} de ${items.length}` : "Ninguém do grupo jogou ainda"}</span></header><div class="ser">${items.map((x) => { const c = `ser-i ${x.here ? "here" : ""} ${x.by.length || x.me || x.here ? "" : "off"}`; return x.here ? `<div class="${c}">${inner(x)}</div>` : x.g ? `<a href="#/jogo/${x.g.id}" class="${c}">${inner(x)}</a>` : `<button class="${c}" data-action="fit-open" data-k="r${x.rec}">${inner(x)}</button>`; }).join("")}</div></section>`;
}
function viewGame(id) {
  const g = gameById(id);
  if (!g) return empty("Jogo não encontrado.", `<a href="#/jogos" class="btn">Jogos do grupo</a>`);
  const mine = myEntry(g.id) || {}, a = gameAvg(g.id), rs = ratedOf(g.id);
  const reviews = rs.filter((e) => (e.review || "").trim()).sort(byDate("updated_at"));
  const comments = S.comments.filter((c) => c.game_id === g.id).sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
  const shots = g.screenshots.map(safeUrl).filter(Boolean), achC = gameAchCard(g);
  const tabs = [["geral", "Visão geral", "", "pad"], ["notas", "Notas", rs.length, "star"], ["reviews", "Reviews", reviews.length, "feather"], ["comentarios", "Comentários", comments.length, "chat"], ...(achC ? [["conquistas", "Conquistas", "", "medal"]] : []), ["info", "Sobre", "", "list"]];
  const tab = tabs.some(([k]) => k === ui.gameTab) ? ui.gameTab : "geral";
  const facts = [g.released && ["Lançamento", fmtDate(g.released)], g.developers && ["Desenvolvedora", g.developers], g.platform && ["Plataformas", g.platform], g.genre && ["Gêneros", g.genre], g.playtime && ["Tempo médio", `${g.playtime} h`], g.metacritic && ["Metacritic", g.metacritic]].filter(Boolean);
  const first = empty("Ninguém do grupo avaliou este jogo ainda.", `<button class="btn primary" data-action="rate" data-id="${g.id}">${icon("star")} Ser o primeiro</button>`);
  const treta = rs.length > 1 && spread(g.id) >= 3 ? `<p class="note warn">${icon("spark")} Treta! As notas variam ${fmt(spread(g.id))} pontos.</p>` : "";
  const sec = (ico, title, inner, more = "") => `<section class="psec"><header class="psec-h"><h2>${icon(ico)} ${title}</h2>${more}</header>${inner}</section>`;
  const moreBtn = (k, t) => `<button class="card-link" data-action="game-tab" data-k="${k}">${t} ${icon("chev")}</button>`;
  const descHtml = g.description ? `<div class="desc ${ui.descOpen ? "open" : ""}">${esc(g.description).split(/\n+/).map((p) => `<p>${p}</p>`).join("")}</div><button class="linkbtn" data-action="toggle-desc">${ui.descOpen ? "Mostrar menos" : "Ler mais"}</button>` : empty("Sem descrição.");
  let body;
  if (tab === "notas") body = rs.length ? `${voteTable(g, rs)}${treta}` : first;
  else if (tab === "reviews") body = reviews.length ? `<div class="reviews">${reviews.map(gameReview).join("")}</div>` : empty("Ninguém escreveu review ainda.");
  else if (tab === "comentarios") {
    body = `<div class="psec thread big">${comments.map((c) => `<div class="cmt">${avatar(member(c.user_id), "sm")}<p>${memberLink(member(c.user_id))} <small>${ago(c.created_at)}</small><span>${esc(c.body)}</span></p>${c.user_id === S.me.id ? `<button class="ibtn sm" title="Apagar" data-action="delete-comment" data-id="${c.id}">${icon("x")}</button>` : ""}</div>`).join("") || `<p class="muted">Sem comentários. Comece a conversa!</p>`}
      <form data-form="comment" data-id="${g.id}" class="cmt-form"><input name="body" maxlength="2000" required placeholder="Escreva um comentário…" aria-label="Comentário"><button class="btn primary sm">Enviar</button></form></div>`;
  } else if (tab === "conquistas") body = achC;
  else if (tab === "info") body = `${shots.length ? `<div class="shots">${shots.map((s, i) => `<button class="shot" data-action="open-shot" data-i="${i}"><img src="${esc(s)}" alt="Imagem ${i + 1}" loading="lazy"></button>`).join("")}</div>` : ""}${descHtml}`;
  else body = `
      ${sec("chart", "Como o grupo avaliou", rs.length ? `${card("", ratingProfile(rs), { cls: "compact" })}${treta}` : first)}
      ${rs.length ? sec("users", "Notas da galera", voteTable(g, rs, 5), rs.length > 5 ? moreBtn("notas", "Ver todas") : "") : ""}
      ${achC}
      ${reviews.length ? sec("chat", "Reviews", `<div class="reviews">${reviews.slice(0, 2).map(gameReview).join("")}</div>`, reviews.length > 2 ? moreBtn("reviews", "Ver todas") : "") : ""}
      ${seriesBox(g)}
      ${sec("list", "Sobre o jogo", `${shots.length ? `<div class="shots s3">${shots.slice(0, 3).map((s, i) => `<button class="shot" data-action="open-shot" data-i="${i}"><img src="${esc(s)}" alt="Imagem ${i + 1}" loading="lazy"></button>`).join("")}</div>` : ""}${descHtml}`)}`;
  const owners = S.members.filter((m) => libGame(m.id, steamId(g)));
  setTimeout(() => { enrichGame(g); loadSeries(g); }, 0);
  return `
    <section class="gbanner" style="${bgVar(artUrl(g))}"></section>
    <section class="ghead">
      ${cover(g, "c-xl", { link: false })}
      <div class="ghead-t">
        <a href="javascript:history.back()" class="back">${icon("back")} Voltar</a>
        <h1>${esc(g.title)}</h1>
        <p class="muted">${esc([year(g), g.developers, genresOf(g).slice(0, 3).join(", ")].filter(Boolean).join(" · "))}</p>
        <div class="gscores">
          <div class="gs main"><span>Nota do grupo</span><b class="${scoreClass(a)}">${fmt(a)}</b><small>${rs.length ? votesText(g.id) : "ninguém avaliou"}</small></div>
          <div class="gs"><span>Minha nota</span><b class="${scoreClass(mine.rating)}">${fmt(mine.rating)}</b><small>${mine.status ? STATUS[mine.status].label : "&nbsp;"}</small></div>
          ${(() => { const f = !isPlayed(mine) && fit({ g }, [S.me.id]); return f ? `<button class="gs gs-fit" data-action="fit-open" data-k="g${g.id}"><span>Combina<i class="hide-sm"> com você</i></span><b>${f.pct}%</b><small>${esc(f.why[0] || "ver por quê")}</small></button>` : ""; })()}
          ${g.metacritic ? `<div class="gs"><span>Metacritic</span><b>${g.metacritic}</b><small>&nbsp;</small></div>` : ""}
        </div>
        <div class="ghead-a">
          <button class="btn primary" data-action="rate" data-id="${g.id}">${icon("star")} ${isRated(mine) || PLAYED.includes(mine.status) ? "Editar minha avaliação" : "Já joguei · avaliar"}</button>
          ${PLAYED.includes(mine.status) ? "" : [["quero", "Quero jogar", "plus"], ["comprar", "Quero comprar", "cart"]].map(([k, l, ic]) => mine.status === k ? `<button class="btn on" data-action="want" data-id="${g.id}" data-s="" title="Tirar da lista de desejos">${icon("check")} ${l}</button>` : `<button class="btn" data-action="want" data-id="${g.id}" data-s="${k}">${icon(ic)} ${l}</button>`).join("")}
          ${S.hasLists ? `<button class="btn" data-action="pick-list" data-id="${g.id}">${icon("list")} Lista</button>` : ""}
          ${steamId(g) ? `<a class="btn" href="https://store.steampowered.com/app/${steamId(g)}/" target="_blank" rel="noopener">${icon("steam")} Steam ${priceTag(steamId(g))}</a>` : ""}
        </div>
      </div>
    </section>
    ${tabBar(tabs.map(([k, l, n, ic]) => ({ l, ic, on: tab === k, n, at: `data-action="game-tab" data-k="${k}"` })))}
    <div class="split">
      <div class="split-main">
        ${body}
      </div>
      <aside class="split-side">
        ${facts.length ? card("Ficha", `<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`, { cls: "compact" }) : ""}
        ${(() => { const ws = entriesOf(g.id).filter((e) => WISH.includes(e.status)); return ws.length ? card("Na lista de desejos de", `<div class="rows">${ws.map((e) => `<a href="#/membro/${e.user_id}" class="row">${avatar(member(e.user_id), "xs")}<span class="row-t"><b>${esc(member(e.user_id).name)}${e.user_id === S.me.id ? " (você)" : ""}</b></span><span class="pill st-${e.status}">${STATUS[e.status].label}</span></a>`).join("")}</div>${ws.length > 1 ? `<p class="muted small">${ws.length} pessoas querem jogar: bom para combinar uma jogatina.</p>` : ""}`, { ico: "cart", cls: "compact" }) : ""; })()}
        ${owners.length ? card("Na Steam de", `<div class="rows">${owners.map((m) => `<a href="#/membro/${m.id}" class="row">${avatar(m, "xs")}<span class="row-t"><b>${esc(m.name)}</b></span><small class="muted">${fmtH(libGame(m.id, steamId(g)).playtime / 60)}</small></a>`).join("")}</div>`, { cls: "compact" }) : ""}
        ${g.stores.filter((s) => safeUrl(s.url)).length ? card("Onde comprar", `<div class="chips">${g.stores.filter((s) => safeUrl(s.url)).map((s) => `<a class="chip" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join("")}</div>`, { cls: "compact" }) : ""}
        ${card("", `<p class="muted small">Adicionado por ${memberLink(member(g.created_by))} · ${ago(g.created_at)}</p><div class="row-a"><button class="btn sm" data-action="edit-game" data-id="${g.id}">Editar dados</button>${g.created_by === S.me.id ? `<button class="btn sm danger" data-action="delete-game" data-id="${g.id}">Excluir</button>` : ""}</div>`, { cls: "compact" })}
      </aside>
    </div>`;
}

function sliderRow(key, label, value) {
  const v = value != null ? Math.round(+value * 2) / 2 : 0;
  return `<div class="sl" data-cat="${key}"><div class="sl-h"><span>${label}</span><b data-out>${v ? fmtInt(v) : "–"}</b></div>
    <input type="range" class="slider" name="${key}" min="0" max="10" step="0.5" value="${v}" style="--v:${v * 10}%" aria-label="${label}: nota de 0 a 10" data-slider>
    <small class="muted" data-qual>${v ? QUAL(Math.floor(v)) : "Arraste para dar nota (vale meio ponto)"}</small></div>`;
}
function openRateModal(gid) {
  const g = gameById(gid); if (!g) return;
  const mine = myEntry(gid) || {};
  const legacy = isRated(mine) && CATS.every(([k]) => mine[k] == null) ? mine.rating : null;
  const libH = libGame(S.me.id, steamId(g));
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal rate" role="dialog" aria-modal="true" aria-labelledby="rate-t">
      <header class="modal-h">${cover(g, "c-xs", { link: false })}<div class="row-t"><h2 id="rate-t">${esc(g.title)}</h2><small class="muted">Sua avaliação</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <form data-form="entry" data-id="${g.id}" class="modal-b form">
        <fieldset class="status-f"><legend>Como foi com esse jogo? <small class="muted">· obrigatório</small></legend>${WISH.includes(mine.status) ? `<p class="muted small">Ele está na sua lista de desejos (${STATUS[mine.status].label}). Ao salvar a avaliação, ele sai da lista.</p>` : ""}<div class="chips">${PLAYED.map((k) => [k, STATUS[k]]).map(([k, s]) => `<label class="chip"><input type="radio" class="sr" name="status" value="${k}" ${mine.status === k ? "checked" : ""} data-status><i class="dot st-${k}"></i>${s.label}</label>`).join("")}</div><p class="field-err" id="status-err" hidden>${icon("x")} Escolha um status para salvar.</p></fieldset>
        ${(() => { const a = achOf(S.me.id, steamId(g)), pct = a && a.total ? (fullAch(a) ? 100 : Math.floor(achPct(a) * 100)) : null; return `<fieldset class="plat-f"><label class="check plat-ck"><input type="checkbox" name="platinum" value="1" ${mine.platinum || pct === 100 ? "checked" : ""} data-plat> ${em("🏆")} Platinei (100% das conquistas)</label>
          ${pct != null ? `<small class="muted">Steam: ${a.unlocked} de ${a.total} conquistas (${pct}%)${pct === 100 ? " · a Steam marca a platina sozinha" : ""}</small>` : ""}
          <div class="plat-more">
            <div class="f2"><label>Platinei em<input type="date" name="platinum_on" value="${esc(mine.platinum_on || (pct === 100 ? dayOf(a.last_unlock) : ""))}"></label>
              <div class="pdiff"><span>Dificuldade da platina</span><div class="chips">${[1, 2, 3, 4, 5].map((n) => `<label class="chip" title="${DIFF[n]}"><input type="radio" class="sr" name="platinum_difficulty" value="${n}" ${+mine.platinum_difficulty === n ? "checked" : ""}>${n}</label>`).join("")}</div><small class="muted">1 = muito fácil · 5 = muito difícil</small></div></div>
            <label class="ptip">Dica para quem vai platinar <small class="muted">(opcional)</small><input name="platinum_tip" maxlength="300" value="${esc(mine.platinum_tip || "")}" placeholder="Ex.: deixe a conquista X para o final"></label>
          </div></fieldset>`; })()}
        <fieldset><legend>Nota <small class="muted">· a nota final é a média dos critérios que você der</small></legend>
          <div class="sliders">${CATS.map(([k, l]) => sliderRow(k, l, mine[k] ?? legacy)).join("")}</div>
          <div class="overall"><span>Minha nota</span><b data-overall class="score lg ${scoreClass(mine.rating)}">${fmt(mine.rating)}</b>
            <button type="button" class="fav ${mine.favorite ? "on" : ""}" data-action="toggle-fav" aria-pressed="${mine.favorite ? "true" : "false"}" title="Favorito">${icon("heart")}</button><input type="hidden" name="favorite" value="${mine.favorite ? "1" : ""}"></div>
          <p class="note">${icon("users")} Só jogos com nota entram nos dados do grupo.</p></fieldset>
        <div class="f3">
          <label>Onde jogou<select name="platform"><option value="">—</option>${PLATFORM_OPTS.map((x) => `<option ${(mine.platform || (!mine.game_id ? (S.me.platforms || "").split(",")[0].trim() : "")) === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label>Horas jogadas${libH ? ` <small class="muted">(Steam: ${fmtH(libH.playtime / 60)})</small>` : ""}<input type="number" name="hours" min="0" step="any" value="${mine.hours ?? (libH ? Math.round(libH.playtime / 6) / 10 : "")}" placeholder="0"></label>
          <label>Comecei em<input type="date" name="started_on" value="${esc(mine.started_on || "")}"></label>
          <label>Zerei em<input type="date" name="finished_on" value="${esc(mine.finished_on || "")}"></label>
        </div>
        <label>Review <small class="muted">(opcional)</small><textarea name="review" rows="4" maxlength="2000" placeholder="O que achou da história, da diversão, do visual, da imersão, do conteúdo e da experiência (bugs, desempenho)?">${esc(mine.review || "")}</textarea></label>
        <label class="check"><input type="checkbox" name="review_spoiler" value="1" ${mine.review_spoiler ? "checked" : ""}> Minha review tem spoiler <small class="muted">(o texto fica escondido até a pessoa clicar)</small></label>
        <footer class="modal-f">${mine.game_id ? `<button type="button" class="btn ghost danger-t" data-action="remove-entry" data-id="${g.id}">Remover<span class="hide-sm"> da minha lista</span></button>` : ""}<span class="grow"></span><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary">Salvar</button></footer>
      </form>
    </div>`;
}

/* ============================ EDITAR PERFIL ============================ */
/* ============================ EDITAR PERFIL (configurações) ============================ */
const SET_TABS = [["perfil", "Perfil", "user"], ["aparencia", "Aparência", "palette"], ["titulos", "Títulos", "star"], ["steam", "Steam", "steam"], ["conta", "Conta", "gear"]];
const frow = (title, hint, control) => `<div class="frow"><div class="frow-l"><b>${title}</b>${hint ? `<small>${hint}</small>` : ""}</div><div class="frow-c">${control}</div></div>`;
function profilePreview(m) {
  const t = shownTitles(m);
  return `<section class="pv" style="${bgVar(memberBanner(m))}"><div class="pv-in">${avatar(m, "lg")}<div class="pv-t"><b>${esc(m.name)} ${levelBadge(m.id)}</b>
    ${t.featured ? `<span class="feat-title sm ${t.featured.crown ? "crown" : "r-" + t.featured.rarity}">${em(t.featured.crown ? "👑" : t.featured.icon)} ${esc(t.featured.label)}</span>` : ""}
    ${t.tags.length ? `<span class="tags">${t.tags.map((x) => `<span class="tag ${x.crown ? "crown" : "earned r-" + x.rarity}">${em(x.crown ? "👑" : x.icon)} ${esc(x.label)}</span>`).join("")}</span>` : ""}</div>
    <a href="#/membro/${m.id}" class="btn sm">Ver perfil</a></div></section>`;
}
function viewEditProfile() {
  const me = S.me, tab = SET_TABS.some(([k]) => k === ui.setTab) ? ui.setTab : "perfil";
  let body = "";
  if (tab === "perfil") {
    body = `<form data-form="profile" class="set-form">
      ${frow("Nome", "Como o grupo te vê.", `<input name="name" aria-label="Nome" required maxlength="30" value="${esc(me.name)}">`)}
      ${frow("Bio", "Uma frase sobre você. Opcional.", `<textarea name="bio" rows="3" maxlength="300" placeholder="Ex.: Viciado em RPG, odeia jogo de terror.">${esc(me.bio || "")}</textarea>`)}
      ${frow("Onde eu jogo", "Aparece no seu perfil.", `<div class="chips">${PLATFORM_OPTS.map((p) => `<label class="chip"><input type="checkbox" class="sr" name="platforms" value="${p}" ${(me.platforms || "").split(",").map((x) => x.trim()).includes(p) ? "checked" : ""}>${p}</label>`).join("")}</div>`)}
      <div class="set-save"><button class="btn primary">Salvar alterações</button></div></form>`;
  } else if (tab === "aparencia") {
    const arts = S.games.filter((g) => artUrl(g) && myEntry(g.id) && !WISH.includes(myEntry(g.id).status)).sort((a, b) => (myEntry(b.id)?.rating ?? -1) - (myEntry(a.id)?.rating ?? -1)).slice(0, 12);
    body = `${frow("Foto", "Quadrada, aparece no feed, nos rankings e no perfil.", `<div class="av-edit">${avatar(me, "xl")}<div class="row-a"><label class="btn">${icon("user")} Enviar foto<input type="file" accept="image/*" data-upload="avatar" class="sr"></label>${me.avatar_url ? `<button type="button" class="btn ghost" data-action="clear-img" data-k="avatar_url">Remover</button>` : ""}</div></div>`)}
      ${frow("Capa do perfil", "Envie uma imagem ou use a arte de um jogo seu. Uma capa enviada tem prioridade.", `<div class="row-a"><label class="btn">${icon("plus")} Enviar capa<input type="file" accept="image/*" data-upload="cover" class="sr"></label>${me.cover_url ? `<button type="button" class="btn ghost" data-action="clear-img" data-k="cover_url">Remover capa enviada</button>` : ""}</div>
        <div class="arts2"><button type="button" class="art2 auto ${!me.banner_game ? "on" : ""}" data-action="set-me" data-k="banner_game" data-v=""><span>Automática</span><small>jogo com a sua maior nota</small></button>${arts.map((g) => `<button type="button" class="art2 ${me.banner_game === g.id ? "on" : ""}" style="${bgVar(artUrl(g), "background-image")}" data-action="set-me" data-k="banner_game" data-v="${g.id}"><small>${esc(g.title)}</small></button>`).join("")}</div>`)}
      ${frow("Ícone", "Aparece quando você não tem foto.", `<div class="emojis">${EMOJIS.map((e) => `<button type="button" class="emo ${me.emoji === e ? "on" : ""}" data-action="set-me" data-k="emoji" data-v="${e}">${e}</button>`).join("")}</div>`)}
      ${frow("Cor", "Contorno do seu avatar e detalhes do perfil.", `<div class="colors">${COLORS.map((c) => `<button type="button" class="col ${me.color === c ? "on" : ""}" style="background:${c}" data-action="set-me" data-k="color" data-v="${c}" aria-label="Cor ${c}"></button>`).join("")}</div>`)}`;
  } else if (tab === "titulos") {
    const own = Object.fromEntries(titlesOf(me.id).map((t) => [t.id, t])), tags = Array.isArray(me.title_tags) ? me.title_tags : [];
    const crowns = Object.keys(CROWN_INFO).map((t) => ({ id: "crown:" + t, label: t, crown: true, icon: "👑", how: `Lidere o grupo: ${CROWN_INFO[t]}.` }));
    const earned = ACH.filter((a) => a[4] === "epica" || a[4] === "lendaria").map(([id, ic, name, desc, r]) => ({ id: "ach:" + id, label: name, icon: ic, rarity: r, how: desc }));
    const tcard = (t) => { const has = own[t.id], feat = me.featured_title === t.id, tg = tags.includes(t.id);
      return `<div class="tc ${has ? "has" : "locked"} ${t.crown ? "crown" : "r-" + t.rarity} ${feat ? "feat" : ""}"><span class="tc-i">${em(has ? (t.crown ? "👑" : t.icon) : "🔒")}</span><div class="tc-b"><b>${esc(t.label)}</b><span class="rar ${t.crown ? "r-crown" : "r-" + t.rarity}">${t.crown ? "Coroa" : RARITY[t.rarity][0]}</span><small>${esc(t.how)}</small></div>
        ${has ? `<div class="tc-a"><button class="btn sm ${feat ? "primary" : ""}" data-action="title-feat" data-id="${t.id}">${feat ? `${icon("check")} Em destaque` : "Destacar"}</button><button class="btn sm ${tg ? "on" : ""}" data-action="title-tag" data-id="${t.id}">${tg ? `${icon("check")} Tag` : "+ Tag"}</button></div>` : ""}</div>`; };
    body = `<p class="set-intro">O título <b>em destaque</b> aparece grande embaixo do seu nome; as <b>tags</b> (até 3) aparecem do lado. Coroas mudam de dono quando alguém passa você; títulos de conquistas Épicas e Lendárias são para sempre.</p>
      <h3 class="set-h">Seus títulos <small>${Object.keys(own).length}</small></h3>${Object.keys(own).length ? `<div class="tcs">${[...crowns, ...earned].filter((t) => own[t.id]).map(tcard).join("")}</div>` : empty("Você ainda não tem títulos. Veja abaixo como ganhar.")}
      <h3 class="set-h">Para conquistar</h3><div class="tcs">${[...crowns, ...earned].filter((t) => !own[t.id]).map(tcard).join("")}</div>`;
  } else if (tab === "steam") {
    body = `<div class="set-block">${steamImportBlock("steam-profile")}</div>${store.mode === "supabase" && S.me.steam_id ? frow("Lista de desejos", steamLinked(S.me) ? "Ligada. O que você adiciona ou tira na Steam muda sozinho em Quero comprar." : "Traz a sua lista de desejos da Steam para Quero comprar e mantém as duas em dia.", wishSteamBtn()) : ""}`;
  } else {
    body = `${frow("Aplicativo", "Instale o site como app no celular.", installBtn() || `<span class="muted small">Já está instalado.</span>`)}
      ${frow("Sessão", store.mode === "demo" ? "Modo demonstração." : "Sair desta conta neste aparelho.", `<button class="btn" data-action="logout">${store.mode === "demo" ? "Trocar de pessoa" : "Sair da conta"}</button>`)}`;
  }
  return `${pageHead("eu", "Editar perfil", "As mudanças de aparência e títulos são salvas na hora.", "", { art: memberBanner(S.me) })}
    ${tabBar(SET_TABS.map(([k, l, ic]) => ({ l, ic, on: tab === k, at: `data-action="set-tab" data-k="${k}"` })))}
    ${profilePreview(me)}
    <div class="set-panel"><h2 class="set-title">${SET_TABS.find(([k]) => k === tab)[1]}</h2>${body}</div>`;
}
const steamImportBlock = (inputId) => store.mode !== "supabase" ? `<p class="muted">A importação da Steam funciona só no site online.</p>` : `
  <p class="muted small">Traga seus jogos e horas. Eles ficam só no seu perfil e em Meus jogos; para entrar nos dados do grupo, dê uma nota. O perfil da Steam precisa estar com <b>Detalhes dos jogos: Público</b>.</p>
  <div class="form"><label>Link do seu perfil da Steam<input id="${inputId}" placeholder="https://steamcommunity.com/id/seu-nome" value="${S.me.steam_id ? `https://steamcommunity.com/profiles/${esc(S.me.steam_id)}` : ""}"></label></div>
  <div class="row-a"><button type="button" class="btn primary" data-action="import-steam" data-input="${inputId}">${icon("steam")} Importar biblioteca</button>${libOf(S.me.id).length ? `<button type="button" class="btn" data-action="sync-steam">Trazer jogados para Meus jogos</button><button type="button" class="btn" data-action="sync-ach">Atualizar conquistas</button><small class="muted">${libOf(S.me.id).length} jogos importados.</small>` : ""}</div>`;

/* ============================ Steam ============================ */
const cleanName = (t) => t.replace(/[™®©]/g, "").trim();
const normName = (t) => cleanName(t).toLowerCase().replace(/[^a-z0-9]/g, "");
// jogos novos podem não ter a capa no endereço clássico da Steam
const imgLoads = (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); setTimeout(() => done(true), 6000); i.src = src; });
async function findOrCreateSteamGame(appid, name, { exact = false, img = "" } = {}) {
  let g = steamGame(appid);
  if (g) return g;
  let hit = null;
  if (hasRawg()) { const res = await searchGames(cleanName(name)); hit = res.find((r) => normName(r.title) === normName(name)) || (exact ? null : res.find((r) => normName(r.title).startsWith(normName(name)) || normName(name).startsWith(normName(r.title)))) || null; }
  g = (hit && S.games.find((x) => x.rawg_id === hit.rawg_id)) || (exact && S.games.find((x) => !steamId(x) && normName(x.title) === normName(name)));
  // já estava no site sem o número da Steam: completa, para ter preço e não duplicar
  if (g) { if (exact && !steamId(g)) { await store.updateGame(g.id, { steam_appid: appid }); g.steam_appid = appid; delete IX.sg; } return g; }
  g = await store.addGame({
    title: cleanName(name), steam_appid: appid, rawg_id: hit?.rawg_id ?? null, cover_url: img && !(await imgLoads(steamImg(appid))) ? img : steamImg(appid), background_url: hit?.image || steamImg(appid, "library_hero"),
    released: hit?.released || null, metacritic: hit?.metacritic || null, genre: (hit?.genres || []).join(", "), platform: (hit?.platforms || ["PC"]).join(", "),
  });
  S.games.push({ ...g, screenshots: [], stores: [] });
  return g;
}
// "Avaliar" um jogo da Steam: garante o jogo no site e abre a janela de nota
async function addFromSteam(appid, name, btn) {
  if (btn) { btn.disabled = true; btn.textContent = "Abrindo…"; }
  try {
    const g = await findOrCreateSteamGame(appid, name);
    const lib = libGame(S.me.id, appid);
    if (!myEntry(g.id) && lib?.playtime) await store.saveEntry(g.id, { hours: Math.round(lib.playtime / 6) / 10 });
    await refresh();
    openRateModal(g.id);
  } catch (e) { toast("Erro: " + e.message); if (btn) { btn.disabled = false; btn.textContent = "Avaliar"; } }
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
  } catch (e) { toast("Erro: " + e.message); }
  btn.disabled = false; btn.innerHTML = `${icon("steam")} Importar biblioteca`;
}
// leva os jogos JOGADOS da Steam para "Meus jogos" (sem nota: não entram no grupo até serem avaliados)
async function syncSteamToLibrary() {
  const lib = libOf(S.me.id).filter((l) => l.playtime >= 30).sort((a, b) => b.playtime - a.playtime).slice(0, 200);
  const todo = lib.filter((l) => !myEntry(steamGame(l.appid)?.id));
  if (!todo.length) { toast("Seus jogos da Steam já estão em Meus jogos."); return; }
  $modal.innerHTML = `<div class="modal-bg"></div><div class="modal sm" role="dialog" aria-modal="true"><div class="modal-b">
    <h2>Trazendo seus jogos da Steam</h2><p class="muted small">Buscando capa e gênero de cada jogo. Pode levar um minutinho.</p>
    <div class="meter lg"><i id="sync-bar" style="width:0%"></i></div><small class="muted" id="sync-txt">0 de ${todo.length}</small></div></div>`;
  const recent = Date.now() - 21 * 864e5;
  let done = 0;
  for (const l of todo) {
    try {
      const g = await findOrCreateSteamGame(l.appid, l.name);
      if (!myEntry(g.id)) {
        const entry = { hours: Math.round(l.playtime / 6) / 10, status: l.last_played && new Date(l.last_played) > recent ? "jogando" : null };
        await store.saveEntry(g.id, entry);
        S.entries.push({ game_id: g.id, user_id: S.me.id, ...entry, updated_at: new Date().toISOString() });
      }
    } catch (e) { console.warn("Steam:", l.name, e.message); }
    done++;
    const bar = document.getElementById("sync-bar"); if (bar) bar.style.width = `${(done / todo.length) * 100}%`;
    const txt = document.getElementById("sync-txt"); if (txt) txt.textContent = `${done} de ${todo.length} · ${cleanName(l.name)}`;
  }
  closeModal(); await refresh();
  toast(`Pronto! ${done} jogos em Meus jogos. Dê nota para eles entrarem nos dados do grupo.`);
}

// Lista de desejos da Steam → "Quero comprar". A Steam só deixa ler, então o caminho é um só: de lá para cá.
// members.steam_wish guarda o que já foi trazido (na ordem da Steam). Assim, quem a pessoa tira do site não volta,
// e o que sai da lista da Steam sai daqui também (ou vira "Quero jogar", se foi comprado).
async function syncSteamWish(manual = false) {
  if (store.mode !== "supabase" || !S.me?.steam_id || (!manual && !steamLinked(S.me))) return;
  if (!("steam_wish" in S.me)) { toast("Falta rodar a atualização 16 no Supabase."); return; }
  const key = `miudinhos-wish-sync-${S.me.id}`;
  try { if (!manual && Date.now() - +(localStorage.getItem(key) || 0) < 3600e3) return; localStorage.setItem(key, String(Date.now())); } catch { if (!manual) return; }
  const { items = [] } = await store.steam("wishlist", { steamid: S.me.steam_id });
  // vazia pode ser "privada": nunca apaga nada por causa disso
  if (!items.length) { if (manual) toast("A Steam não mostrou nenhum jogo. A lista está vazia ou o seu perfil está privado."); return; }
  const last = S.me.steam_wish || [], now = new Set(items.map((x) => x.appid)), done = new Set(last.filter((a) => now.has(a)));
  const novos = items.filter((x) => x.name && !done.has(x.appid)).slice(0, manual ? 300 : 10), foi = last.filter((a) => !now.has(a));
  // saiu da lista e não está na biblioteca salva: relê a biblioteca, porque pode ter sido comprado agora
  if (manual && foi.some((x) => !libGame(S.me.id, x))) await autoSteamSync(true);
  if (manual && novos.length) $modal.innerHTML = `<div class="modal-bg"></div><div class="modal sm" role="dialog" aria-modal="true"><div class="modal-b">
    <h2>Trazendo sua lista de desejos</h2><p class="muted small">Buscando capa e gênero de cada jogo. Deixe esta página aberta.</p>
    <div class="meter lg"><i id="sync-bar" style="width:0%"></i></div><small class="muted" id="sync-txt">0 de ${novos.length}</small></div></div>`;
  let add = 0, out = 0, bought = 0, err = 0, i = 0;
  for (const x of novos) {
    try {
      const g = await findOrCreateSteamGame(x.appid, x.name, { exact: true, img: x.img });
      if (!myEntry(g.id)) {
        const entry = { status: "comprar", updated_at: x.added || new Date().toISOString() };
        await store.saveEntry(g.id, entry, { silent: true }); S.entries.push({ game_id: g.id, user_id: S.me.id, ...entry }); add++;
      }
      done.add(x.appid);
    } catch (e) { err++; console.warn("Lista de desejos:", x.name, e.message); }
    i++;
    const bar = document.getElementById("sync-bar"); if (bar) bar.style.width = `${(i / novos.length) * 100}%`;
    const txt = document.getElementById("sync-txt"); if (txt) txt.textContent = `${i} de ${novos.length} · ${cleanName(x.name)}`;
  }
  for (const a of foi) {
    const g = steamGame(a), e = g && myEntry(g.id); if (e?.status !== "comprar") continue;
    try {
      if (libGame(S.me.id, a)) { await store.saveEntry(g.id, { ...e, status: "quero" }, { silent: true }); bought++; }
      else { await store.saveEntry(g.id, { ...e, status: null }); out++; }
    } catch (er) { err++; done.add(a); console.warn("Lista de desejos:", er.message); }
  }
  const snap = [...items.map((x) => x.appid).filter((a) => done.has(a)), ...foi.filter((a) => done.has(a))];
  if (!steamLinked(S.me) || snap.join() !== last.join()) await store.updateMe({ steam_wish: snap });
  if (manual) { closeModal(); await refresh(); } else if (add || out || bought) await softRefresh();
  const j = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const msg = [add && j(add, "jogo novo em Quero comprar", "jogos novos em Quero comprar"), bought && j(bought, "comprado foi para Quero jogar", "comprados foram para Quero jogar"), out && j(out, "saiu da lista", "saíram da lista"), err && j(err, "não deu certo e fica para a próxima", "não deram certo e ficam para a próxima")].filter(Boolean).join(" · ");
  if (msg) toast(msg + "."); else if (manual) toast("Sua lista já está em dia com a Steam.");
  if (add) queueWishPrices(), loadPendingPrices();
}

/* ============================ imagens ============================ */
function resizeImage(file, w, h, quality) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error("Escolha um arquivo de imagem."));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
      c.getContext("2d").drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(img.src); resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Não consegui abrir essa imagem."));
    img.src = URL.createObjectURL(file);
  });
}

/* ============================ janelas ============================ */
const closeModal = () => { $modal.innerHTML = ""; if (ui.dirty) { ui.dirty = false; render(); } };
const onbKey = () => `miudinhos-boas-vindas-${S.me?.id}`;
function maybeOnboarding() {
  if (!S.me || S.me.steam_id || libOf(S.me.id).length) return;
  try { if (localStorage.getItem(onbKey())) return; } catch {}
  openOnboarding();
}
function openOnboarding() {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-onb"></div>
    <div class="modal onb" role="dialog" aria-modal="true" aria-labelledby="onb-t">
      <header class="modal-h">${avatar(S.me, "lg")}<div class="row-t"><h2 id="onb-t">Bem-vindo, ${esc(S.me.name)}!</h2><small class="muted">Dois passos rápidos para deixar seu perfil com a sua cara.</small></div></header>
      <div class="modal-b">
        <div class="step"><span class="step-n">1</span><div class="step-b"><b>Sua foto</b><p class="muted small">Aparece no feed, nos rankings e no seu perfil.</p><label class="btn sm">${icon("user")} Enviar foto<input type="file" accept="image/*" data-upload="avatar-onb" class="sr"></label></div></div>
        <div class="step"><span class="step-n">2</span><div class="step-b"><b>Importar a Steam</b>${steamImportBlock("steam-onb")}</div></div>
      </div>
      <footer class="modal-f"><span class="grow"></span><button class="btn" data-action="close-onb">Agora não</button></footer>
    </div>`;
}
function closeOnboarding() { try { localStorage.setItem(onbKey(), "1"); } catch {} closeModal(); }

let addTimer, addCtrl;
const ADD_AS = [["", "Só adicionar"], ["quero", "Quero jogar"], ["comprar", "Quero comprar"], ["jogando", "Jogando"], ["zerado", "Zerado"]];
function openAddModal(q = "") {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal add" role="dialog" aria-modal="true" aria-labelledby="add-t">
      <header class="modal-h"><div class="row-t"><h2 id="add-t">Adicionar jogo</h2><small class="muted">${hasRawg() ? "Busque pelo nome. Avisamos se o jogo já está no site." : "Adicione à mão."}</small></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <div class="modal-b">
        <div class="search"><span class="search-i">${icon("search")}</span><input id="add-q" type="search" placeholder="Nome do jogo…" value="${esc(q)}" autocomplete="off" aria-label="Nome do jogo"></div>
        <div class="chips"><span class="label">Adicionar como</span>${ADD_AS.map(([k, l]) => `<label class="chip"><input type="radio" class="sr" name="add-as" value="${k}" ${ui.addAs === k ? "checked" : ""} data-add-as>${k ? `<i class="dot st-${k}"></i>` : ""}${l}</label>`).join("")}</div>
        <div id="add-results" class="add-res"></div>
      </div>
    </div>`;
  document.getElementById("add-q").focus();
  if (q) onAddInput(q);
}
function onAddInput(q) {
  clearTimeout(addTimer); addCtrl?.abort();
  const box = document.getElementById("add-results"); q = q.trim();
  if (q.length < 2) { box.innerHTML = ""; return; }
  const known = (g) => `<div class="ares">${cover(g, "c-xs", { link: false })}<span class="row-t"><b>${esc(g.title)}</b><small>${esc([year(g), genresOf(g)[0]].filter(Boolean).join(" · "))}</small></span><span class="pill st-zerado">Já está no site</span><a class="btn sm" href="#/jogo/${g.id}" data-action="close-modal">Abrir</a></div>`;
  const local = S.games.filter((g) => g.title.toLowerCase().includes(q.toLowerCase())).slice(0, 4);
  const manual = `<button class="ares manual" data-action="new-game-manual" data-title="${esc(q)}">${icon("plus")}<span class="row-t"><b>Não achou? Adicionar “${esc(q)}” à mão</b></span></button>`;
  if (!hasRawg()) { box.innerHTML = local.map(known).join("") + manual; return; }
  box.innerHTML = local.map(known).join("") + `<p class="muted small">Buscando…</p>`;
  addTimer = setTimeout(async () => {
    addCtrl = new AbortController();
    try {
      const res = await searchGames(q, addCtrl.signal);
      const ids = new Set(local.map((g) => g.rawg_id));
      box.innerHTML = local.map(known).join("") + res.filter((r) => !ids.has(r.rawg_id)).map((r) => {
        const g = S.games.find((x) => x.rawg_id === r.rawg_id);
        return g ? known(g) : `<div class="ares">${cover({ title: r.title, background_url: r.image }, "c-xs", { link: false })}<span class="row-t"><b>${esc(r.title)}</b><small>${esc([r.year, (r.platforms || []).slice(0, 3).join(", ")].filter(Boolean).join(" · "))}</small></span><button class="btn sm primary" data-action="add-rawg" data-rawg="${r.rawg_id}">${icon("plus")} Adicionar</button></div>`;
      }).join("") + manual;
    } catch (e) { if (e.name !== "AbortError") box.innerHTML = `<p class="muted">Erro na busca: ${esc(e.message)}</p>` + manual; }
  }, 300);
}
async function addFromRawg(id, btn) {
  const existing = S.games.find((g) => g.rawg_id === id);
  if (existing) { closeModal(); location.hash = `#/jogo/${existing.id}`; return; }
  if (btn) { btn.disabled = true; btn.textContent = "Adicionando…"; }
  try {
    const g = await gameDetails(id);
    const created = await store.addGame(g);
    const as = ui.addAs;
    if (as) await store.saveEntry(created.id, { status: as, finished_on: as === "zerado" ? todayISO() : null, started_on: as === "jogando" ? todayISO() : null });
    const input = document.getElementById("gsearch"); if (input) input.value = "";
    closeFloat(); closeModal(); await refresh();
    location.hash = `#/jogo/${created.id}`;
    if (as === "zerado" || as === "jogando") openRateModal(created.id); else toast(`${g.title} adicionado!`);
  } catch (e) { toast("Erro ao adicionar: " + e.message); if (btn) { btn.disabled = false; btn.textContent = "Adicionar"; } }
}
function openGameModal(g, title = "") {
  $modal.innerHTML = `<div class="modal-bg" data-action="close-modal"></div>
    <div class="modal" role="dialog" aria-modal="true">
      <header class="modal-h"><div class="row-t"><h2>${g ? "Editar jogo" : "Adicionar jogo à mão"}</h2></div><button class="ibtn" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></header>
      <form data-form="game" ${g ? `data-id="${g.id}"` : ""} class="modal-b form">
        <label>Nome do jogo<input name="title" required maxlength="100" value="${esc(g?.title || title)}"></label>
        <div class="f2"><label>Plataformas<input name="platform" maxlength="80" value="${esc(g?.platform || "")}" placeholder="PC, PlayStation…"></label><label>Gêneros<input name="genre" maxlength="80" value="${esc(g?.genre || "")}" placeholder="RPG, Ação…"></label></div>
        <label>Link da capa <small class="muted">(imagem em pé)</small><input name="cover_url" type="url" placeholder="https://…" value="${esc(g?.cover_url || "")}"></label>
        <label>Link da arte <small class="muted">(imagem deitada, para o banner)</small><input name="background_url" type="url" placeholder="https://…" value="${esc(g?.background_url || "")}"></label>
        <footer class="modal-f"><span class="grow"></span><button type="button" class="btn" data-action="close-modal">Cancelar</button><button class="btn primary">${g ? "Salvar" : "Adicionar"}</button></footer>
      </form>
    </div>`;
  $modal.querySelector("input[name=title]").focus();
}
const currentGameId = () => { const [, v, id] = location.hash.slice(1).split("/"); return v === "jogo" ? id : null; };
function openShot(gameId, i) {
  const shots = (gameById(gameId)?.screenshots || []).map(safeUrl).filter(Boolean);
  if (!shots.length) return;
  const idx = (i + shots.length) % shots.length;
  $modal.innerHTML = `<div class="modal-bg dark" data-action="close-modal"></div>
    <div class="lightbox" data-game="${gameId}" data-i="${idx}"><img src="${esc(shots[idx])}" alt="">
      <button class="lb prev" data-action="shot-step" data-d="-1" aria-label="Anterior">${icon("back")}</button><button class="lb next" data-action="shot-step" data-d="1" aria-label="Próxima">${icon("chev")}</button><button class="lb close" data-action="close-modal" aria-label="Fechar">${icon("x")}</button></div>`;
}
function ask(msg, okLabel = "Confirmar") {
  return new Promise((resolve) => {
    $modal.innerHTML = `<div class="modal-bg" data-ask="no"></div><div class="modal sm" role="alertdialog" aria-modal="true"><div class="modal-b"><p>${esc(msg)}</p></div>
      <footer class="modal-f"><span class="grow"></span><button class="btn" data-ask="no">Cancelar</button><button class="btn danger" data-ask="yes">${esc(okLabel)}</button></footer></div>`;
    $modal.querySelector("[data-ask=yes]").focus();
    $modal.onclick = (ev) => { const a = ev.target.closest("[data-ask]")?.dataset.ask; if (!a) return; $modal.onclick = null; closeModal(); resolve(a === "yes"); };
  });
}

/* ============================ notificações ============================ */
const notifKey = (n) => `${n.t}|${n.m.id}|${n.g}|${n.txt}`;
const STEAM_BOT = { id: "steam", name: "Steam", emoji: "🏷️", color: "#65a30d" };
// promoções da Steam nos jogos da MINHA lista de desejos (a data é quando a promoção apareceu pela primeira vez)
function promoNotifs() {
  if (store?.mode !== "supabase") return [];
  const key = `miudinhos-promos-${S.me.id}`;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(key) || "{}"); } catch {}
  const out = [];
  entriesBy(S.me.id).filter((e) => WISH.includes(e.status)).forEach((e) => {
    const g = gameById(e.game_id), id = steamId(g), p = priceCache[id]?.p;
    if (!g || !p || !(p.discount > 0)) return;
    const k = `${id}|${p.discount}`;
    seen[k] ||= new Date().toISOString();
    out.push({ t: seen[k], m: STEAM_BOT, txt: `promoção de -${p.discount}% (${p.text || ""}) em`, g: g.id, page: true, off: p.discount });
  });
  try { localStorage.setItem(key, JSON.stringify(seen)); } catch {}
  // lista grande em época de promoção: um aviso só, com o maior desconto
  if (out.length > 4) { const top = out.reduce((a, b) => (b.off > a.off ? b : a)); return [{ ...top, t: out.map((x) => x.t).sort().at(-1), txt: `pôs ${out.length} jogos da sua lista em promoção. O maior desconto é -${top.off}% em` }]; }
  return out;
}
function queueWishPrices() { if (store?.mode === "supabase") entriesBy(S.me.id).filter((e) => WISH.includes(e.status)).forEach((e) => priceTag(steamId(gameById(e.game_id)))); }
const seenKey = () => `miudinhos-visto-${S.me?.id}`;
function notifications(limit = 20) {
  const mine = (x) => x.entry_user === S.me.id && x.user_id !== S.me.id;
  return [
    ...S.entry_reactions.filter(mine).map((l) => ({ t: l.created_at, m: member(l.user_id), txt: `reagiu ${l.emoji} à sua avaliação de`, g: l.game_id, u: S.me.id })),
    ...S.entry_comments.filter(mine).map((c) => ({ t: c.created_at, m: member(c.user_id), txt: `comentou “${c.body.slice(0, 60)}” na sua avaliação de`, g: c.game_id, u: S.me.id })),
    ...S.entry_comments.filter((c) => c.entry_user !== S.me.id && c.user_id !== S.me.id && S.entry_comments.some((x) => x.user_id === S.me.id && x.game_id === c.game_id && x.entry_user === c.entry_user && String(x.created_at) < String(c.created_at))).map((c) => ({ t: c.created_at, m: member(c.user_id), txt: `também comentou “${c.body.slice(0, 60)}” na avaliação de ${member(c.entry_user).name} de`, g: c.game_id, u: c.entry_user })),
    ...S.comments.filter((c) => c.user_id !== S.me.id && myEntry(c.game_id)).map((c) => ({ t: c.created_at, m: member(c.user_id), txt: "comentou na página de", g: c.game_id, page: true })),
    ...(S.goal_members || []).filter((x) => x.user_id === S.me.id && x.status === "convidado" && x.invited_by !== S.me.id).map((x) => { const gl = S.goals.find((q) => q.id === x.goal_id); return gl && goalStatus(gl) === "ativa" ? { t: x.created_at, m: member(x.invited_by || gl.created_by), txt: "te convidou para a meta", goal: gl } : null; }).filter(Boolean),
    // platina de amigo: conta do dia em que foi marcada; editar a avaliação depois não avisa de novo
    ...S.entries.filter((e) => isPlat(e) && e.user_id !== S.me.id && e.platinum_on && Date.now() - new Date(e.platinum_on) < 90 * 864e5).map((e) => ({ t: Math.abs(new Date(e.updated_at) - new Date(e.platinum_on + "T12:00")) < 2 * 864e5 ? e.updated_at : `${e.platinum_on}T12:00:00.000Z`, m: member(e.user_id), txt: "platinou", g: e.game_id, u: e.user_id, plat: true })),
    ...promoNotifs(),
  ].map((x) => ({ ...x, kind: x.plat ? "platinas" : x.goal ? "metas" : x.m === STEAM_BOT ? "promos" : /^reagiu/.test(x.txt) ? "reacoes" : "comentarios" }))
    .sort((a, b) => String(b.t).localeCompare(String(a.t))).slice(0, limit || undefined);
}
// uma linha de notificação (sininho e página de notificações)
const notifRow = (x, seen) => `<a href="${x.goal ? "#/metas/convites" : x.page ? `#/jogo/${x.g}` : "#/feed"}" ${x.page || x.goal ? "" : `data-action="open-post" data-k="${x.g}|${x.u}"`} class="fl-i ${String(x.t) > seen ? "new" : ""}">${avatar(x.m, "sm")}<span class="fl-t"><span><b>${esc(x.m.name)}</b> ${esc(x.txt)} <b>${esc(x.goal ? `“${x.goal.title}”` : gameById(x.g)?.title || "um jogo")}</b></span><small>${ago(x.t)}</small></span></a>`;
const NOTIF_TABS = [["", "Tudo", "bell"], ["comentarios", "Comentários", "chat"], ["reacoes", "Reações", "smile"], ["platinas", "Platinas", "trophy"], ["metas", "Convites de metas", "mail"], ["promos", "Promoções", "cart"]];
function viewNotifs() {
  const all = notifications(0), seen = ui.notifSeen ?? "", f = NOTIF_TABS.some(([k]) => k === ui.notifTab) ? ui.notifTab : "";
  const list = all.filter((x) => !f || x.kind === f), shown = list.slice(0, ui.notifLimit || 50);
  const day = (t) => { const d = new Date(t), today = new Date(); today.setHours(0, 0, 0, 0); const diff = Math.floor((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return diff <= 0 ? "Hoje" : diff === 1 ? "Ontem" : diff < 7 ? "Esta semana" : diff < 31 ? "Este mês" : d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase()); };
  const groups = []; shown.forEach((x) => { const k = day(x.t); (groups.at(-1)?.[0] === k ? groups.at(-1)[1] : (groups.push([k, []]), groups.at(-1)[1])).push(x); });
  const nOf = (k) => all.filter((x) => !k || x.kind === k).length;
  return `${pageHead("eu", "Notificações", `${all.length} no total · ${all.filter((x) => String(x.t) > seen).length} novas desde a última vez que você abriu o sininho`, "", { hero: heroOf(["Da última notificação", all.map((x) => gameById(x.g))]) })}
    ${tabBar(NOTIF_TABS.filter(([k]) => !k || nOf(k)).map(([k, l, ic]) => ({ l, ic, on: f === k, n: nOf(k), at: `data-action="pick" data-k="notifTab" data-id="${k}"` })))}
    ${groups.length ? groups.map(([k, xs]) => `<section class="ntf-g"><h3 class="set-h">${k}</h3><div class="ntf-l">${xs.map((x) => notifRow(x, seen)).join("")}</div></section>`).join("") : empty("Nenhuma notificação aqui.")}
    ${list.length > shown.length ? `<div class="more"><button class="btn" data-action="notif-more">Mostrar mais (${list.length - shown.length})</button></div>` : ""}`;
}
const seenAt = () => { try { return localStorage.getItem(seenKey()) || ""; } catch { return ""; } };
function updateBell() {
  const el = document.getElementById("bell-n"); if (!el || !S.me) return;
  const n = notifications(0).filter((x) => String(x.t) > seenAt()).length;
  el.textContent = n > 9 ? "9+" : n || ""; el.hidden = !n;
}
function toggleBell() {
  const box = document.getElementById("bell-box");
  if (!box.hidden) { box.hidden = true; return; }
  const list = notifications(6), seen = seenAt();
  box.innerHTML = `<div class="fl-h">Notificações</div>${list.length ? list.map((x) => notifRow(x, seen)).join("") : `<p class="fl-none">Nada novo por aqui.</p>`}<a href="#/notificacoes" class="fl-all">Ver todas as notificações ${icon("chev")}</a>`;
  box.hidden = false;
  try { localStorage.setItem(seenKey(), new Date().toISOString()); } catch {}
  updateBell();
}

/* ============================ eventos ============================ */
async function copy(txt, ok) { try { await navigator.clipboard.writeText(txt); toast(ok); } catch { toast("Não consegui copiar."); } }
const setUi = (k, v, extra = {}) => { ui[k] = v; Object.assign(ui, extra); render(); };
document.addEventListener("click", async (ev) => {
  if (!ev.target.closest(".search")) document.getElementById("gresults")?.setAttribute("hidden", "");
  if (!ev.target.closest(".bell") || ev.target.closest("#bell-box a")) document.getElementById("bell-box")?.setAttribute("hidden", "");
  if (ui.reactPick && !ev.target.closest(".rx-wrap")) { ui.reactPick = null; document.querySelectorAll(".rx-pick").forEach((x) => x.remove()); }
  const el = ev.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;
  switch (action) {
    case "login-as": await store.signInAs(id); return start();
    case "logout": await store.signOut(); S.me = null; location.hash = ""; return start();
    case "google": el.disabled = true; try { await store.signInGoogle(); } catch (e) { toast("Erro: " + e.message); el.disabled = false; } return;
    case "open-add": closeFloat(); return openAddModal(el.dataset.q ?? "");
    case "add-rawg": return addFromRawg(+el.dataset.rawg, el);
    case "new-game-manual": return openGameModal(null, el.dataset.title || "");
    case "edit-game": return openGameModal(gameById(id));
    case "close-modal": return closeModal();
    case "close-onb": return closeOnboarding();
    case "open-shot": return openShot(currentGameId(), +el.dataset.i);
    case "shot-step": { const lb = el.closest(".lightbox"); return openShot(lb.dataset.game, +lb.dataset.i + +el.dataset.d); }
    case "toggle-desc": return setUi("descOpen", !ui.descOpen);
    case "rate": return openRateModal(el.dataset.id || currentGameId());
    case "rank-tab": return setUi("rankTab", el.dataset.k);
    case "rank-cat": return setUi("rankCat", el.dataset.k);
    case "wish-more": return setUi("wishMax", ui.wishMax + 30);
    case "rank-more": return setUi("rankLimit", ui.rankLimit + 50);
    case "rank-genre": ui.rankGenre = el.dataset.k; ui.rankTab = "jogos"; render(); return window.scrollTo(0, 0);
    case "diary-f": ui.dFilter = el.dataset.k; ui.dMax = 0; return render();
    case "diary-more": ui.dMax = (ui.dMax || 30) + 30; return render();
    case "prof-tab": ui.profTab = el.dataset.k; if (!/^#\/(me|membro\/)/.test(location.hash)) { location.hash = "#/me"; return; } return render();
    case "game-tab": return setUi("gameTab", el.dataset.k);
    case "list-tab": return setUi("listTab", el.dataset.k);
    case "feed-tab": return setUi("feedTab", el.dataset.k, { feedLimit: 20 });
    case "feed-more": return setUi("feedLimit", ui.feedLimit + 20);
    case "lib-more": return setUi("libLimit", ui.libLimit + 48);
    case "lib-all": return setUi("libAll", !ui.libAll);
    case "range": return setUi("range", el.dataset.k);
    case "react-pick": return setUi("reactPick", ui.reactPick === el.dataset.k ? null : el.dataset.k);
    case "react": ui.reactPick = null; return act(() => store.toggleReaction(el.dataset.g, el.dataset.u, el.dataset.e));
    case "thread": { const k = el.dataset.k; ui.openThreads.has(k) ? ui.openThreads.delete(k) : ui.openThreads.add(k); render(); const [g, u] = k.split("|"); document.querySelector(`[data-form=feed-comment][data-g="${g}"][data-u="${u}"] input`)?.focus(); return; }
    case "delete-feed-comment": return act(() => store.deleteFeedComment(id));
    case "delete-comment": return act(() => store.deleteComment(id));
    case "share": {
      const g = gameById(el.dataset.g), m = member(el.dataset.u), e = S.entries.find((x) => x.game_id === el.dataset.g && x.user_id === el.dataset.u);
      return copy(`${m.name} ${e?.status === "zerado" ? "zerou" : "avaliou"} ${g?.title}${isRated(e || {}) ? ` · ★ ${fmt(+e.rating)}/10` : ""}${(e?.review || "").trim() ? ` — “${e.review.slice(0, 140)}”` : ""}\n${location.href.split("#")[0]}#/jogo/${g?.id}`, "Copiado! Cole no grupo de vocês.");
    }
    case "retro-play": if (el.dataset.y) ui.year = el.dataset.y; return openRetro(el.dataset.s, el);
    case "retro-skip": markRetro(el.dataset.s, ui.year); render(); return scrollTo(0, 0);
    case "share-retro": return copy(ui.retroText || "", "Resumo copiado! Cole no grupo de vocês.");
    case "bell": return toggleBell();
    case "goal-preset": {
      const f = el.closest("form"), [, k, t, gen] = GOAL_PRESETS[+el.dataset.i];
      f.kind.value = k; f.target.value = t; if (gen) f.genre.value = gen; f.end_on.value = `${new Date().getFullYear()}-12-31`;
      f.querySelectorAll("[data-action=goal-preset]").forEach((b) => b.classList.toggle("on", b === el));
      if (k === "livre") f.title.focus();
      return;
    }
    case "goal-step": {
      const g = S.goals.find((x) => x.id === id), row = S.goal_members.find((x) => x.goal_id === id && x.user_id === S.me.id);
      if (!g || !row) return;
      if (!("progress" in row) && store.mode === "supabase") return toast("A meta livre precisa da atualização 14 no Supabase (supabase/atualizacao-14.sql).");
      return act(() => store.goalProgress(id, Math.max(0, (+row.progress || 0) + +el.dataset.d)), "Progresso salvo");
    }
    case "goal-new": openGoalModal(el.dataset.scope || "pessoal"); if (el.dataset.preset) $modal.querySelector(`[data-action=goal-preset][data-i="${el.dataset.preset}"]`)?.click(); return;
    case "goal-invite": return openGoalModal(null, id);
    case "goal-accept": return act(() => store.respondGoal(id, "aceito"), "Você entrou na meta!");
    case "goal-decline": return act(() => store.respondGoal(id, "recusado"), "Convite recusado");
    case "goal-join": return act(() => store.joinGoal(id), "Você entrou na meta!");
    case "goal-leave": if (await ask("Sair desta meta?", "Sair")) await act(() => store.leaveGoal(id), "Você saiu da meta"); return;
    case "goal-del": if (await ask("Excluir esta meta para todo mundo?", "Excluir")) await act(() => store.deleteGoal(id), "Meta excluída"); return;
    case "ch-tab": ui.chTab = el.dataset.k; if (location.hash !== "#/desafios") { location.hash = "#/desafios"; return; } return render();
    case "pick": ui[el.dataset.k] = id; return render();
    case "ach-all": return setUi("achAll", !ui.achAll);
    case "tips-all": return setUi("tipsAll", !ui.tipsAll);
    case "install": return doInstall();
    case "new-list": ui.listForGame = el.dataset.game || null; return openListModal(null);
    case "edit-list": ui.listForGame = null; return openListModal(S.lists.find((l) => l.id === id));
    case "delete-list":
      if (await ask("Excluir esta lista? Os jogos continuam no site.", "Excluir")) { await act(() => store.deleteList(id), "Lista excluída"); location.hash = "#/listas"; }
      return;
    case "list-add-game": return openListAddGame(id);
    case "pick-list": return openPickList(id);
    case "list-put": {
      const note = document.getElementById("list-note")?.value.trim() || "";
      el.disabled = true;
      await act(() => store.addToList(el.dataset.l, el.dataset.g, note), "Colocado na lista");
      if (document.getElementById("list-res")) document.getElementById("list-res").innerHTML = listAddRows(el.dataset.l, ui.listQ);
      else if ($modal.querySelector(".modal")) openPickList(el.dataset.g);
      return;
    }
    case "list-rm": return act(() => store.removeFromList(el.dataset.l, el.dataset.g), "Tirado da lista");
    case "reveal": el.classList.remove("spoiler"); el.removeAttribute("data-action"); return;
    case "who": ui.who = id || ""; if (el.dataset.year !== undefined) ui.rankYear = el.dataset.year; if (el.dataset.go) { location.hash = "#/" + el.dataset.go; return; } return render();
    case "open-post": {
      ev.preventDefault();
      document.getElementById("bell-box")?.setAttribute("hidden", "");
      ui.feedTab = ""; ui.feedLimit = Math.max(ui.feedLimit, 200); ui.openThreads.add(el.dataset.k);
      if (location.hash !== "#/feed") location.hash = "#/feed"; else render();
      setTimeout(() => { const post = document.getElementById("post-" + el.dataset.k.replace("|", "-")); post?.scrollIntoView({ block: "center" }); post?.classList.add("flash"); }, 120);
      return;
    }
    case "clear-img": return act(() => store.updateMe({ [el.dataset.k]: null }), "Removido");
    case "notif-more": ui.notifLimit = (ui.notifLimit || 50) + 50; return render();
    case "set-tab": ui.setTab = el.dataset.k; return render();
    case "set-me": return act(() => store.updateMe({ [el.dataset.k]: el.dataset.v || null }), "Salvo");
    case "title-feat": return act(() => store.updateMe({ featured_title: S.me.featured_title === id ? null : id }), S.me.featured_title === id ? "Destaque removido" : "Título em destaque");
    case "title-tag": { const cur = Array.isArray(S.me.title_tags) ? S.me.title_tags : []; if (!cur.includes(id) && cur.length >= 3) { toast("No máximo 3 tags. Tire uma antes."); return; } return act(() => store.updateMe({ title_tags: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] }), "Tags atualizadas"); }
    case "want": { const e = myEntry(id); return act(() => store.saveEntry(id, { ...(e || {}), status: el.dataset.s || null }), el.dataset.s ? `Adicionado: ${STATUS[el.dataset.s].label}` : "Tirado da sua lista"); }
    case "import-steam": return importSteam(el);
    case "sync-steam": return syncSteamToLibrary();
    case "wish-steam": {
      const old = el.innerHTML; el.disabled = true; el.textContent = "Lendo a Steam…";
      try { await syncSteamWish(true); } catch (e) { closeModal(); toast(/desconhecida/i.test(e.message) ? "Atualize a função da Steam no Supabase para ler a lista de desejos." : "Erro: " + e.message); }
      if (el.isConnected) { el.disabled = false; el.innerHTML = old; } return;
    }
    case "steam-refresh": el.disabled = true; el.textContent = "Atualizando…"; await autoSteamSync(true); return render();
    case "sync-ach": {
      el.disabled = true; el.textContent = "Buscando conquistas…";
      try { const n = await syncAchievements(true); toast(n ? `Conquistas atualizadas em ${n} ${n === 1 ? "jogo" : "jogos"}.` : S.hasAchievements ? "Nenhum jogo com conquistas encontrado. O perfil da Steam está público?" : "Falta rodar a atualização 11 no Supabase."); }
      catch (e) { toast(/desconhecida/i.test(e.message) ? "Atualize a função da Steam no Supabase para buscar conquistas." : "Erro: " + e.message); }
      el.disabled = false; el.textContent = "Atualizar conquistas"; return;
    }
    case "add-steam": return addFromSteam(+el.dataset.appid, el.dataset.name, el);
    case "fit-open": return openFitModal(el.dataset.k);
    case "fit-add": return addFit(el.dataset.k, el.dataset.s, el);
    case "fit-coop": ui.coop = !ui.coop; drawReset(); return render();
    case "fit-nope": { const n = nopes(); n.add(+id); try { localStorage.setItem(nopeKey(), JSON.stringify([...n].slice(-500))); } catch {} fitMemo.S = null; closeModal(); toast("Certo, esse não aparece mais para você."); return render(); }
    case "draw": return spin();
    case "draw-fast": ui.drawFast = true; return;
    case "draw-skip": if (ui.drawWon) { const k = drawKey(ui.drawWon); ui.drawOut.add(k); document.querySelector(`.draw-l [data-k="${k}"]`)?.classList.add("out"); } if (drawPool().length > 1) return spin(); drawReset(); return render();
    case "draw-toggle": if (ui.spinning) return; { const k = el.dataset.k; if (!ui.drawOut.delete(k)) ui.drawOut.add(k); } drawReset(); return render();
    case "draw-group": if (ui.spinning) return; drawAll(drawMode()).filter((x) => !el.dataset.k || x.src === el.dataset.k).forEach((x) => (el.dataset.out ? ui.drawOut.add(drawKey(x)) : ui.drawOut.delete(drawKey(x)))); drawReset(); return render();
    case "draw-more": ui.drawAllOpen = !ui.drawAllOpen; return render();
    case "draw-sound": ui.drawMute = !ui.drawMute; try { localStorage.setItem("miudinhos-roleta-mudo", ui.drawMute ? "1" : ""); } catch {} el.innerHTML = icon(ui.drawMute ? "mute" : "sound"); el.title = `${ui.drawMute ? "Ligar" : "Desligar"} o som`; return;
    case "draw-copy": return copy(`🎲 A roleta do ${CONFIG.groupName} escolheu: ${ui.drawWon.name}! Bora jogar?`, "Copiado! É só colar no grupo.");
    case "toggle-fav": { const on = !el.classList.contains("on"); el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); el.form.favorite.value = on ? "1" : ""; return; }
    case "remove-entry":
      if (await ask("Tirar este jogo da sua lista? Suas notas, horas e review dele serão apagadas.", "Remover")) await act(() => store.saveEntry(id, {}), "Removido da sua lista");
      return;
    case "clear-rating": el.form.querySelectorAll("[data-slider]").forEach((r) => { r.value = 0; r.dispatchEvent(new Event("input", { bubbles: true })); }); return;
    case "delete-game":
      if (await ask("Excluir este jogo, com todas as notas e comentários?", "Excluir")) { await act(() => store.deleteGame(id), "Jogo excluído"); location.hash = "#/jogos"; }
      return;
    case "reset-demo":
      if (await ask("Restaurar os dados de exemplo? Tudo que você mudou neste navegador será perdido.", "Restaurar")) { await store.resetDemo(); return refresh(); }
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    closeFloat();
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
  if (t.id === "list-q") { ui.listQ = t.value; document.getElementById("list-res").innerHTML = listAddRows(ui.listTarget, t.value); return; }
  if (t.dataset.input) { ui[t.dataset.input] = t.value; ui.libLimit = 48; ui.focusQ = true; return render(); }
  if (t.matches("[data-slider]")) {
    const row = t.closest(".sl"), v = +t.value;
    t.style.setProperty("--v", v * 10 + "%");
    row.querySelector("[data-out]").textContent = v ? fmtInt(v) : "–";
    row.querySelector("[data-qual]").textContent = v ? QUAL(Math.floor(v)) : "Arraste para dar nota (vale meio ponto)";
    const vals = [...t.form.querySelectorAll("[data-slider]")].map((r) => +r.value).filter((x) => x > 0);
    const o = t.form.querySelector("[data-overall]"), m = vals.length ? avg(vals) : null;
    o.textContent = fmt(m); o.className = "score lg " + scoreClass(m);
  }
});
document.addEventListener("focusin", (ev) => { if (ev.target.id === "gsearch" && ev.target.value.trim().length >= 2) document.getElementById("gresults").hidden = false; });
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.change) { ui[t.dataset.change] = t.value; ui.libLimit = 48; return render(); }
  if (t.dataset.drawPerson) {
    const set = new Set(ui.drawPeople ?? S.members.map((m) => m.id));
    t.checked ? set.add(t.dataset.drawPerson) : set.delete(t.dataset.drawPerson);
    ui.drawPeople = [...set]; drawReset(); return render();
  }
  if (t.matches("[data-draw-mode]")) { ui.drawMode = t.value; drawReset(); return render(); }
  if (t.matches("[data-add-as]")) { ui.addAs = t.value; return; }
  if (t.matches("[data-art]")) { ui.draft = { ...(ui.draft || {}), banner_game: t.value || null }; return render(); }
  if (t.dataset.upload) {
    const kind = t.dataset.upload, isCover = kind === "cover";
    resizeImage(t.files?.[0], isCover ? 1200 : 256, isCover ? 400 : 256, isCover ? 0.62 : 0.82).then((url) => {
      if (kind === "avatar-onb") return act(() => store.updateMe({ avatar_url: url }), "Foto salva!").then(() => openOnboarding());
      return act(() => store.updateMe({ [isCover ? "cover_url" : "avatar_url"]: url }), isCover ? "Capa atualizada" : "Foto atualizada");
    }).catch((e) => toast(e.message));
    return;
  }
  if (t.matches("[data-tag-limit]") && t.checked && t.form.querySelectorAll("[data-tag-limit]:checked").length > 3) { t.checked = false; toast("No máximo 3 tags."); return; }
  if (t.matches("[data-plat]") && t.checked) {
    const f = t.form;
    if (!f.platinum_on.value) f.platinum_on.value = todayISO();
    if (![...f.querySelectorAll("input[name=status]")].some((x) => x.checked)) { const z = f.querySelector("input[name=status][value=zerado]"); z.checked = true; z.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  if (t.matches("[data-status]")) {
    const f = t.form;
    f.querySelector("#status-err")?.setAttribute("hidden", "");
    if (t.value === "zerado" && !f.finished_on.value) f.finished_on.value = todayISO();
    if (t.value === "jogando" && !f.started_on.value) f.started_on.value = todayISO();
  }
});
document.addEventListener("submit", async (ev) => {
  const f = ev.target.closest("form[data-form]");
  if (!f) return;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(f)), id = f.dataset.id, btn = f.querySelector("button:not([type=button])");
  switch (f.dataset.form) {
    case "magic":
      btn.disabled = true;
      try { await store.sendMagicLink(d.email.trim()); f.innerHTML = `<p>Pronto! Abra o link que enviamos para <b>${esc(d.email)}</b>.</p>`; }
      catch (e) { toast("Erro: " + e.message); btn.disabled = false; }
      return;
    case "join":
      btn.disabled = true;
      try { if (await store.joinGroup(d.code.trim(), d.name.trim())) return start(); toast("Código errado. Confira com o grupo."); }
      catch (e) { toast("Erro: " + e.message); }
      btn.disabled = false; return;
    case "game": {
      const g = { title: d.title.trim(), platform: d.platform.trim(), genre: d.genre.trim(), cover_url: safeUrl(d.cover_url.trim()), background_url: safeUrl(d.background_url.trim()) };
      if (!g.title) return;
      if (id) { await act(() => store.updateGame(id, g), "Jogo atualizado"); closeModal(); return; }
      try { const created = await store.addGame(g); closeModal(); await refresh(); location.hash = `#/jogo/${created.id}`; openRateModal(created.id); }
      catch (e) { toast("Erro: " + e.message); }
      return;
    }
    case "entry": {
      if (!d.status) {
        const err = f.querySelector("#status-err"); err.hidden = false;
        f.querySelector(".status-f").scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
      const cats = Object.fromEntries(CATS.map(([k]) => [k, +d[k] > 0 ? +d[k] : null]));
      const vals = Object.values(cats).filter((v) => v != null);
      const entry = { ...cats, rating: vals.length ? Math.round(avg(vals) * 10) / 10 : null, status: d.status || null, platform: d.platform || null, platinum: d.platinum === "1", platinum_on: d.platinum === "1" ? d.platinum_on || todayISO() : null, platinum_difficulty: d.platinum === "1" && +d.platinum_difficulty ? +d.platinum_difficulty : null, platinum_tip: d.platinum === "1" ? (d.platinum_tip || "").trim() || null : null, review_spoiler: d.review_spoiler === "1", started_on: d.started_on || null, finished_on: d.finished_on || null, hours: d.hours === "" ? null : Math.max(0, +d.hours), review: (d.review || "").trim(), favorite: d.favorite === "1" };
      const newPlat = entry.platinum && !isPlat(myEntry(id));
      closeModal();
      await act(() => store.saveEntry(id, entry), entry.rating != null ? "Avaliação salva · entrou nos dados do grupo" : "Salvo");
      if (newPlat && isPlat(myEntry(id))) openTrophy([siteTrophy(myEntry(id))].filter(Boolean));
      return;
    }
    case "goal": {
      const fd = new FormData(f), dd = Object.fromEntries(fd);
      if (dd.end_on < dd.start_on) { toast("A data final precisa ser depois do começo."); return; }
      const goal = { scope: dd.scope, kind: dd.kind, mode: dd.scope === "grupo" ? dd.mode : "cada", target: dd.kind === "jogo" ? 1 : Math.max(1, Math.min(1000, Math.round(+dd.target || 1))), genre: dd.kind === "genero" ? dd.genre : null, game_id: dd.kind === "jogo" ? dd.game_id : null, start_on: dd.start_on, end_on: dd.end_on, note: (dd.note || "").trim() };
      if (dd.kind === "livre" && !(dd.title || "").trim()) { toast("Na meta livre, escreva o que é a meta no nome."); f.title.focus(); return; }
      goal.title = (dd.title || "").trim() || goalAutoTitle({ ...dd, ...goal });
      try { await store.createGoal(goal, dd.scope === "grupo" ? fd.getAll("invite") : []); closeModal(); await refresh(); store.ping?.(); location.hash = `#/metas/${dd.scope === "grupo" ? "grupo" : "minhas"}`; toast(dd.scope === "grupo" && fd.getAll("invite").length ? "Meta criada e convites enviados!" : "Meta criada!"); }
      catch (e) { toast("Erro: " + e.message); }
      return;
    }
    case "goal-invite": {
      const us = new FormData(f).getAll("u"); if (!us.length) return;
      closeModal(); return act(() => store.inviteToGoal(id, us), "Convites enviados");
    }
    case "list": {
      const title = d.title.trim(); if (!title) return;
      try {
        if (id) { await store.updateList(id, { title, description: (d.description || "").trim() }); closeModal(); await refresh(); toast("Lista salva"); return; }
        const l = await store.createList({ title, description: (d.description || "").trim() });
        if (f.dataset.game) await store.addToList(l.id, f.dataset.game);
        closeModal(); await refresh(); store.ping?.(); location.hash = `#/listas/${l.id}`; toast("Lista criada");
      } catch (e) { toast("Erro: " + e.message); }
      return;
    }
    case "feed-comment": { const body = d.body.trim(); if (body) return act(() => store.addFeedComment(f.dataset.g, f.dataset.u, body)); return; }
    case "comment": { const body = d.body.trim(); if (body) return act(() => store.addComment(id, body)); return; }
    case "profile":
      return act(() => store.updateMe({
        name: d.name.trim() || S.me.name, bio: (d.bio || "").trim(), platforms: new FormData(f).getAll("platforms").join(", ") || null,
      }), "Perfil salvo");
  }
});

boot();
