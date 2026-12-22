// Gosto da galera: aprende com notas, zerados, platinas, horas e abandonos quais
// características cada pessoa curte e calcula o quanto um jogo combina com ela.
import { CONFIG } from "./config.js?v=20261222zc";

// característica -> [nome em português, quanto ela diferencia um jogo]. Marcas técnicas ficam de fora.
export const TRAITS = {
  "g:action": ["Ação", .45], "g:adventure": ["Aventura", .5], "g:role-playing-games-rpg": ["RPG", 1.1], "g:shooter": ["Tiro", 1.1], "g:strategy": ["Estratégia", 1.2], "g:simulation": ["Simulação", 1], "g:puzzle": ["Puzzle", 1.1], "g:platformer": ["Plataforma", 1.1], "g:racing": ["Corrida", 1.4], "g:sports": ["Esporte", 1.4], "g:fighting": ["Luta", 1.4], "g:indie": ["Indie", .5], "g:massively-multiplayer": ["MMO", 1.2], "g:card": ["Cartas", 1.4],
  "open-world": ["Mundo aberto", 1.1], "story-rich": ["História marcante", .9], "co-op": ["Cooperativo", .8], multiplayer: ["Multiplayer", .5], pvp: ["Disputa entre jogadores", .9], competitive: ["Competitivo", 1], "souls-like": ["Souls-like", 1.6], metroidvania: ["Metroidvania", 1.6], roguelike: ["Roguelike", 1.5], "action-rpg": ["RPG de ação", 1.1], "turn-based": ["Por turnos", 1.2], tactical: ["Tático", 1], sandbox: ["Sandbox", 1], survival: ["Sobrevivência", 1.1], crafting: ["Criação de itens", 1.1], building: ["Construção", 1.1], horror: ["Terror", 1.3], "survival-horror": ["Terror de sobrevivência", 1.3], zombies: ["Zumbis", 1.1], stealth: ["Furtividade", 1], exploration: ["Exploração", .7], difficult: ["Difícil", 1], fps: ["Tiro em primeira pessoa", 1.1], "third-person-shooter": ["Tiro em terceira pessoa", 1], "hack-and-slash": ["Hack and slash", 1.1], "beat-em-up": ["Pancadaria", 1.1], "sci-fi": ["Ficção científica", .8], space: ["Espaço", 1], fantasy: ["Fantasia", .8], "dark-fantasy": ["Fantasia sombria", 1.1], medieval: ["Medieval", 1], cyberpunk: ["Cyberpunk", 1.2], "post-apocalyptic": ["Pós-apocalíptico", 1.1], western: ["Faroeste", 1.2], historical: ["Histórico", .9], war: ["Guerra", .9], military: ["Militar", .9], crime: ["Crime", .9], detective: ["Investigação", 1.2], mystery: ["Mistério", .9], superhero: ["Super-heróis", 1.2], comedy: ["Humor", .8], dark: ["Clima sombrio", .7], cute: ["Fofinho", 1], relaxing: ["Relaxante", 1.1], farming: ["Fazendinha", 1.4], "pixel-graphics": ["Pixel art", .9], "2d": ["2D", .7], "side-scroller": ["Visão lateral", .8], "choices-matter": ["Suas escolhas mudam a história", 1.1], cinematic: ["Cinematográfico", .8], "character-customization": ["Criação de personagem", .8], loot: ["Caça a itens", 1.1], "walking-simulator": ["Só história, sem combate", 1.1], "visual-novel": ["Visual novel", 1.3], anime: ["Anime", 1.1], parkour: ["Parkour", 1.1], "tower-defense": ["Tower defense", 1.4], rts: ["Estratégia em tempo real", 1.3], management: ["Gerenciamento", 1.2], "city-builder": ["Construir cidade", 1.3], moba: ["MOBA", 1.5], "battle-royale": ["Battle royale", 1.4], party: ["Para jogar na festa", 1.1], physics: ["Física maluca", .9], driving: ["Direção", 1.1], "fast-paced": ["Ritmo acelerado", .8], atmospheric: ["Atmosfera", .3], music: ["Música", 1], heist: ["Assalto", 1.1],
};
// nomes diferentes para a mesma coisa
const SAME = { cooperative: "co-op", "online-co-op": "co-op", "local-co-op": "co-op", "online-multiplayer": "multiplayer", "local-multiplayer": "multiplayer", "online-pvp": "pvp", "rogue-like": "roguelike", "rogue-lite": "roguelike", roguelite: "roguelike", "action-roguelike": "roguelike", "turn-based-strategy": "turn-based", "turn-based-tactics": "turn-based", "turn-based-combat": "turn-based", "perma-death": "roguelike", dystopian: "post-apocalyptic", futuristic: "sci-fi", aliens: "sci-fi", funny: "comedy", "dark-humor": "comedy", "comic-book": "superhero", "farming-sim": "farming", "farming-simulator": "farming", "base-building": "building", "multiple-endings": "choices-matter", soulslike: "souls-like", magic: "fantasy", investigation: "detective", "psychological-horror": "horror", "swordplay": "hack-and-slash", detectives: "detective" };
const ADULT = /hentai|nsfw|eroge|porn|sexual-content/;
export function traitsOf(g) {
  const out = new Set();
  (g.genres || []).forEach((x) => TRAITS["g:" + x.slug] && out.add("g:" + x.slug));
  (g.tags || []).forEach((x) => { const s = SAME[x.slug] || x.slug; if (TRAITS[s]) out.add(s); });
  return [...out];
}
// versão enxuta de um jogo do catálogo, para caber no navegador
export const slim = (g) => ({ id: g.id, n: g.name, t: traitsOf(g), r: g.released || "", mc: g.metacritic || 0, s: g.rating || 0, a: g.added || 0, h: g.playtime || 0, img: g.background_image || "", p: (g.parent_platforms || []).map((x) => x.platform?.slug) });

/* ---------- quanto cada jogo pesa no gosto (de -1 a 1) ---------- */
export function signal(e, mean = 7.5) {
  let v = 0, w = 0;
  const h = +e.hours || 0;
  if (e.rating != null) { v += Math.max(-1, Math.min(1, (+e.rating - 6) / 3.2 * .75 + (+e.rating - mean) / 3 * .25)) * 1; w += 1; }
  if (e.platinum) { v += 1 * .7; w += .7; } else if (e.status === "zerado") { v += .75 * .4; w += .4; }
  if (e.status === "largado") { v += -.9 * .6; w += .6; }
  if (h >= 8 && e.status !== "largado") { const k = Math.min(1, Math.log10(h / 4) / 1.6); v += (.35 + .55 * k) * (.5 * k + .15); w += .5 * k + .15; }
  if (e.favorite) { v += .5; w += .5; }
  return w ? { v: v / w, w: Math.min(1.6, w) } : null;
}
// perfil: média do sinal por característica, puxada para zero quando há poucos jogos
export function profile(items) { // items: [{ t: características, e: avaliação, n: nome }]
  const rs = items.filter((x) => x.e.rating != null), mean = rs.length ? rs.reduce((a, x) => a + +x.e.rating, 0) / rs.length : 7.5;
  const used = items.map((x) => ({ ...x, s: x.t.length ? signal(x.e, mean) : null })).filter((x) => x.s);
  const acc = {};
  used.forEach(({ t, s }) => t.forEach((k) => { const a = (acc[k] ||= [0, 0]); a[0] += s.v * s.w; a[1] += s.w; }));
  const all = used.reduce((a, x) => a + x.s.w, 0) || 1, pref = {};
  // além de gostar, conta o quanto aquilo aparece no que a pessoa joga
  Object.entries(acc).forEach(([k, [v, w]]) => { pref[k] = (v / (w + 1)) * (.6 + .8 * Math.min(1, w / all * 1.6)); });
  return { pref, used, n: used.length };
}
export function match(prof, t, quality = 0) {
  if (!prof.n || !t.length) return null;
  let v = 0, w = 0; const why = [];
  t.forEach((k) => { const f = TRAITS[k][1], p = prof.pref[k]; const c = p == null ? -.04 : p; v += c * f; w += f; if (p > .12) why.push([k, p * f]); });
  // semelhança com um jogo que a pessoa adorou
  const set = new Set(t); let like = null;
  prof.used.forEach((x) => { if (x.s.v < .45) return; let i = 0, u = 0; new Set([...t, ...x.t]).forEach((k) => { const f = TRAITS[k][1]; u += f; if (set.has(k) && x.t.includes(k)) i += f; }); const sim = u ? i / u : 0, sc = sim * (.6 + .4 * x.s.v); if (!like || sc > like.sc) like = { sc, sim, n: x.n }; });
  const raw = v / Math.max(w, 3.6) * 1.5 + (like ? like.sc * .8 : 0) + quality * .12;
  const pct = Math.round(Math.max(10, Math.min(97, 100 / (1 + Math.exp(-(raw - .5) * 3.1)))));
  return { pct, raw, why: why.sort((a, b) => b[1] - a[1]).map(([k]) => TRAITS[k][0]).filter((x, i, l) => !l.slice(0, i).some((y) => x.startsWith(y) || y.startsWith(x))).slice(0, 3), like: like && like.sim > .3 ? like.n : "" };
}
export const qualityOf = (g) => (g.mc ? (g.mc - 75) / 20 : g.s ? (g.s - 3.7) / .8 : 0);
// para a galera: a média, puxada para baixo por quem combina menos (ninguém quer jogar emburrado)
export const together = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length * .65 + Math.min(...list) * .35) : null);

// nome comparável: sem acento nem símbolo, e com número romano virando comum (Baldur's Gate III = 3)
const ROMAN = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, xii: 12, xiii: 13, xv: 15, xvi: 16 };
const words = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’™®©]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((w, i) => (i && ROMAN[w]) || w);
export const nameKey = (t) => words(t).join("");
// série do jogo, para não recomendar cinco vezes a mesma: "The Witcher 2: Assassins…" -> "witcher"
export const seriesKey = (t) => { const w = words(t.split(/[:(–]| - /)[0]).filter((x) => !/^(the|a|of|and|edition|definitive|remastered|remake|redux|goty|complete|enhanced|super|part|episode|last|new)$/.test(x) && !/^\d+$/.test(x)); return w.slice(0, 2).join("") || nameKey(t); };

/* ---------- catálogo ---------- */
async function games(params) {
  const u = new URL("https://api.rawg.io/api/games");
  Object.entries({ key: CONFIG.rawgKey, page_size: 40, ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); if (!r.ok) throw new Error(`RAWG respondeu ${r.status}`);
  return ((await r.json()).results || []).filter((g) => !(g.tags || []).some((t) => ADULT.test(t.slug)));
}
export async function byIds(ids) {
  const out = []; for (let i = 0; i < ids.length; i += 40) out.push(...await games({ ids: ids.slice(i, i + 40).join(",") }));
  return out.map(slim);
}
export async function byName(name) {
  const n = nameKey(name), res = await games({ search: name, page_size: 8 });
  // "Jogo: Edição tal" vale; "Jogo 2" não vale para "Jogo"
  const near = (a, b) => a.startsWith(b) && b.length > 3 && !/^\d/.test(a.slice(b.length));
  const by = (a, b) => (b.added || 0) - (a.added || 0);
  const hit = res.filter((g) => nameKey(g.name) === n).sort(by)[0] || res.filter((g) => near(nameKey(g.name), n) || near(n, nameKey(g.name))).sort(by)[0];
  return hit ? slim(hit) : null;
}
// jogos que valem a pena olhar: misturas do que a pessoa mais curte, bem avaliados, clássicos e recentes
export async function candidates(prefs) {
  const top = Object.entries(prefs).map(([k, v]) => [k, v * TRAITS[k][1]]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const gs = top.filter((k) => k.startsWith("g:")).map((k) => k.slice(2)), ts = top.filter((k) => !k.startsWith("g:") && k !== "atmospheric");
  if (!top.length) return [];
  const y = new Date().getFullYear(), q = [];
  const add = (p) => q.push({ metacritic: "74,100", ordering: "-added", ...p });
  ts.slice(0, 5).forEach((t, i) => add({ tags: t, ...(gs[i % Math.max(1, gs.length)] ? { genres: gs[i % gs.length] } : {}) }));
  if (ts.length > 1) q.push({ tags: ts[0], ordering: "-metacritic", metacritic: "82,100" }, { tags: ts[1], ordering: "-metacritic", metacritic: "82,100" });
  gs.slice(0, 2).forEach((g) => q.push({ genres: g, dates: `${y - 2}-01-01,${y}-12-31`, ordering: "-added" }));
  const res = await Promise.allSettled(q.map(games)), seen = new Map();
  res.forEach((r) => r.status === "fulfilled" && r.value.forEach((g) => { const s = slim(g); if (s.t.length > 4 && s.a >= 40 && s.r && !seen.has(s.id)) seen.set(s.id, s); }));
  if (!seen.size) throw new Error("O catálogo não respondeu.");
  return [...seen.values()];
}
// os melhores para uma lista de perfis: sem o que já têm, sem repetir série e com um empurrão para os mais novos
export function recommend(pool, profs, { skip = () => false, n = 24 } = {}) {
  const y = new Date().getFullYear(), seen = new Set();
  return pool.filter((g) => !skip(g)).map((g) => {
    const ms = profs.map((p) => match(p, g.t, qualityOf(g))).filter(Boolean); if (!ms.length) return null;
    const age = y - +g.r.slice(0, 4), raw = ms.reduce((a, m) => a + m.raw, 0) / ms.length * .65 + Math.min(...ms.map((m) => m.raw)) * .35;
    return { g, ms, pct: together(ms.map((m) => m.pct)), ord: raw - Math.max(0, Math.min(.2, (age - 6) * .018)) + Math.max(-.14, Math.min(.1, (Math.log10((g.a || 300) + 1) - (age < 2 ? 2.2 : 3)) * .1)) }; // jogos conhecidos ganham um empurrãozinho
  }).filter(Boolean).sort((a, b) => b.ord - a.ord).filter(({ g }) => { const k = seriesKey(g.n); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, n).sort((a, b) => b.pct - a.pct);
}
// mesmo jogo em outra edição ("The Last of Us Part II Remastered" = "The Last of Us Part II")
export const baseKey = (t) => words(t).filter((x) => !/^(edition|definitive|remastered|redux|goty|complete|enhanced|ultimate|deluxe|gold|directors|cut|anniversary|20\d\d|game|year)$/.test(x)).join("");
// código da Steam de um jogo do catálogo, para usar a capa em pé
export async function steamOf(id) {
  const r = await fetch(`https://api.rawg.io/api/games/${id}/stores?key=${CONFIG.rawgKey}`); if (!r.ok) return 0;
  return +(((await r.json()).results || []).map((s) => (s.url || "").match(/store\.steampowered\.com\/app\/(\d+)/)).find(Boolean)?.[1] || 0);
}

/* ---------- séries de jogos ---------- */
// Dark Souls II e "Dark Souls II: Scholar of the First Sin" contam como o mesmo
export const partKey = (t) => { const h = t.split(/[:(–]| - /)[0]; return /\d$/.test(words(h).join(" ")) ? baseKey(h) : baseKey(t); };
const firstWord = (t) => words(t).find((w) => !/^(the|a|an|tom|clancys|sid|meiers)$/.test(w));
// os principais jogos da mesma série, já lançados (o catálogo mistura derivados: só vale quem tem o mesmo nome)
export async function seriesIds(id, title) {
  const r = await fetch(`https://api.rawg.io/api/games/${id}/game-series?key=${CONFIG.rawgKey}&page_size=40`); if (r.status === 404) return []; if (!r.ok) throw new Error(`RAWG respondeu ${r.status}`);
  const today = new Date().toISOString().slice(0, 10), seen = new Set([partKey(title)]);
  return ((await r.json()).results || []).filter((g) => g.released && g.released <= today && (g.added || 0) >= 300 && firstWord(g.name) === firstWord(title)).sort((a, b) => b.added - a.added)
    .filter((g) => { const k = partKey(g.name); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 7).map((g) => g.id);
}
