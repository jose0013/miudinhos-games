// Busca de jogos no RAWG (https://rawg.io), um banco de dados de jogos gratuito.
import { CONFIG } from "./config.js?v=20261222ze";

const API = "https://api.rawg.io/api";
export const hasRawg = () => Boolean(CONFIG.rawgKey);

async function get(path, params = {}) {
  const url = new URL(API + path);
  url.searchParams.set("key", CONFIG.rawgKey);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`RAWG respondeu ${r.status}`);
  return r.json();
}

// Siglas que a galera usa e que o RAWG não entende sozinho
const ALIASES = {
  gta: "grand theft auto", rdr: "red dead redemption", cod: "call of duty", lol: "league of legends",
  cs: "counter-strike", csgo: "counter-strike", cs2: "counter-strike 2", bg3: "baldur's gate 3",
  botw: "breath of the wild", totk: "tears of the kingdom", gow: "god of war", re: "resident evil",
  mk: "mortal kombat", ac: "assassin's creed", tlou: "the last of us", pvz: "plants vs zombies",
  r6: "rainbow six", wow: "world of warcraft", ff: "final fantasy",
};
const expand = (q) => q.trim().split(/\s+/).map((w, i) => (i === 0 && ALIASES[w.toLowerCase()]) || w).join(" ");

export async function searchGames(q, signal) {
  const url = new URL(API + "/games");
  url.searchParams.set("key", CONFIG.rawgKey);
  url.searchParams.set("search", expand(q));
  url.searchParams.set("page_size", "12");
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`RAWG respondeu ${r.status}`);
  const data = await r.json();
  // os mais populares primeiro, assim o jogo principal aparece antes das DLCs
  const ranked = (data.results || []).slice().sort((a, b) => (b.added || 0) - (a.added || 0)).slice(0, 8);
  return ranked.map((g) => ({
    rawg_id: g.id,
    title: g.name,
    year: g.released ? g.released.slice(0, 4) : "",
    released: g.released || null,
    image: g.background_image || "",
    metacritic: g.metacritic || null,
    genres: (g.genres || []).map((x) => GENRES_PT[x.name] || x.name).slice(0, 3),
    platforms: (g.parent_platforms || g.platforms || []).map((p) => p.platform?.name).filter(Boolean),
  }));
}

// Junta tudo o que o site guarda sobre um jogo
export async function gameDetails(id) {
  const [d, shots, stores] = await Promise.all([
    get(`/games/${id}`),
    get(`/games/${id}/screenshots`, { page_size: "8" }).catch(() => ({ results: [] })),
    get(`/games/${id}/stores`).catch(() => ({ results: [] })),
  ]);
  const storeNames = Object.fromEntries((d.stores || []).map((s) => [s.store?.id, s.store?.name]));
  const storeList = (stores.results || [])
    .map((s) => ({ name: storeNames[s.store_id] || "Loja", url: s.url }))
    .filter((s) => /^https?:\/\//.test(s.url || ""));
  const steam = storeList.map((s) => s.url.match(/store\.steampowered\.com\/app\/(\d+)/)).find(Boolean);
  return {
    rawg_id: d.id,
    slug: d.slug,
    title: d.name,
    released: d.released || null,
    metacritic: d.metacritic || null,
    playtime: d.playtime || null,
    description: (d.description_raw || "").slice(0, 4000),
    developers: (d.developers || []).map((x) => x.name).slice(0, 3).join(", "),
    genre: (d.genres || []).map((x) => GENRES_PT[x.name] || x.name).slice(0, 3).join(", "),
    platform: (d.parent_platforms || []).map((x) => x.platform?.name).filter(Boolean).join(", "),
    background_url: d.background_image || "",
    // capa em pé: usa a arte da biblioteca da Steam quando o jogo está lá
    cover_url: steam ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${steam[1]}/library_600x900.jpg` : "",
    steam_appid: steam ? +steam[1] : null,
    screenshots: [...new Set([d.background_image_additional, ...(shots.results || []).map((s) => s.image)])].filter(Boolean).slice(0, 8),
    stores: storeList.slice(0, 6),
  };
}

const GENRES_PT = {
  Action: "Ação", Adventure: "Aventura", RPG: "RPG", Shooter: "Tiro", Puzzle: "Puzzle",
  Racing: "Corrida", Sports: "Esporte", Strategy: "Estratégia", Simulation: "Simulação",
  Platformer: "Plataforma", Fighting: "Luta", Arcade: "Arcade", Indie: "Indie",
  Casual: "Casual", Family: "Família", "Board Games": "Tabuleiro", Educational: "Educativo",
  Card: "Cartas", "Massively Multiplayer": "MMO",
};
