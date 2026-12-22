// Função "steam" do Supabase: conversa com a Steam no lugar do site.
// A chave da Steam fica nos segredos da função (STEAM_API_KEY), nunca no site.
// Só membros do grupo conseguem usar.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // confere se quem chamou é membro do grupo
    const apikey = req.headers.get("apikey") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, apikey, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: isMember, error } = await sb.rpc("is_member");
    if (error || !isMember) return json({ error: "Só membros do grupo podem usar isto." }, 403);

    const body = await req.json().catch(() => ({}));
    if (body.action === "prices") return json(await prices(body.appids));
    if (body.action === "library") return json(await library(String(body.profile ?? "")));
    if (body.action === "details") return json(await details(Number(body.appid)));
    if (body.action === "social") return json(await social(body.steamids));
    if (body.action === "achievements") return json(await achievements(String(body.steamid ?? ""), body.appids));
    if (body.action === "wishlist") return json(await wishlist(String(body.steamid ?? "")));
    return json({ error: "Ação desconhecida." }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 400);
  }
});

/* ---------- preços na loja da Steam (em reais) ---------- */
async function prices(appids: unknown) {
  const ids = [...new Set((Array.isArray(appids) ? appids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 120);
  const out: Record<number, unknown> = {};
  for (let i = 0; i < ids.length; i += 40) {
    const chunk = ids.slice(i, i + 40);
    const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${chunk.join(",")}&cc=br&l=portuguese&filters=price_overview`);
    if (!r.ok) continue;
    const d = await r.json();
    for (const id of chunk) {
      const x = d?.[id];
      if (!x?.success) { out[id] = { none: true }; continue; }
      const p = x.data?.price_overview;
      out[id] = p
        ? { final: p.final / 100, initial: p.initial / 100, discount: p.discount_percent ?? 0, text: p.final_formatted, currency: p.currency }
        : { none: true }; // grátis ou sem preço na loja brasileira
    }
  }
  return { prices: out };
}

/* ---------- detalhes de um jogo na loja (Metacritic e descrição em português) ---------- */
async function details(appid: number) {
  if (!Number.isInteger(appid) || appid <= 0) throw new Error("Jogo inválido.");
  const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=br&l=portuguese`);
  const x = r.ok ? (await r.json())?.[appid] : null;
  if (!x?.success) return { none: true };
  const d = x.data ?? {};
  const strip = (h: string) => String(h ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'").trim();
  return {
    metacritic: d.metacritic?.score ?? null,
    description: strip(d.about_the_game || d.detailed_description || d.short_description).slice(0, 4000),
    developers: (d.developers ?? []).slice(0, 3).join(", "),
  };
}

/* ---------- conquistas de uma pessoa em vários jogos ---------- */
// Para cada jogo: quantas conquistas tem, quantas a pessoa desbloqueou, a última data
// e a conquista mais rara que ela tem (pela porcentagem mundial de jogadores).
async function achievements(steamid: string, appids: unknown) {
  if (!/^\d{17}$/.test(steamid)) throw new Error("Perfil da Steam inválido.");
  const ids = [...new Set((Array.isArray(appids) ? appids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 25);
  const out: Record<number, unknown> = {};
  await Promise.all(ids.map(async (appid) => {
    try {
      const mine = await fetch(`https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?key=${KEY()}&steamid=${steamid}&appid=${appid}`).then((r) => r.json());
      const list: { apiname: string; achieved: number; unlocktime: number }[] = mine?.playerstats?.achievements ?? [];
      if (!mine?.playerstats?.success || !list.length) { out[appid] = { none: true }; return; }
      const got = list.filter((a) => a.achieved);
      const last = Math.max(0, ...got.map((a) => a.unlocktime || 0));
      let rarest: { name: string; pct: number } | null = null;
      if (got.length) {
        const [glob, schema] = await Promise.all([
          fetch(`https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${appid}`).then((r) => r.json()).catch(() => null),
          fetch(`https://api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/?key=${KEY()}&appid=${appid}&l=portuguese`).then((r) => r.json()).catch(() => null),
        ]);
        const pct = new Map<string, number>((glob?.achievementpercentages?.achievements ?? []).map((a: { name: string; percent: number | string }) => [a.name, Number(a.percent)]));
        const names = new Map<string, string>((schema?.game?.availableGameStats?.achievements ?? []).map((a: { name: string; displayName: string }) => [a.name, a.displayName]));
        for (const a of got) {
          const p = pct.get(a.apiname);
          if (p != null && !Number.isNaN(p) && (!rarest || p < rarest.pct)) rarest = { name: names.get(a.apiname) ?? a.apiname, pct: Math.round(p * 100) / 100 };
        }
      }
      out[appid] = { unlocked: got.length, total: list.length, last_unlock: last ? new Date(last * 1000).toISOString() : null, rarest };
    } catch {
      out[appid] = { none: true };
    }
  }));
  return { achievements: out };
}

/* ---------- biblioteca de jogos de um perfil ---------- */
const KEY = () => {
  const k = Deno.env.get("STEAM_API_KEY");
  if (!k) throw new Error("Falta a chave da Steam (STEAM_API_KEY) nos segredos da função.");
  return k;
};

async function resolveSteamId(input: string) {
  const text = input.trim();
  const id = text.match(/(?:^|\/profiles\/)(\d{17})(?:\/|$)/);
  if (id) return id[1];
  const vanity = (text.match(/steamcommunity\.com\/id\/([^/?#]+)/i)?.[1] ?? text).replace(/\/+$/, "");
  if (!/^[\w-]{2,64}$/.test(vanity)) throw new Error("Não entendi esse perfil da Steam. Cole o link do seu perfil.");
  const r = await fetch(`https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${KEY()}&vanityurl=${encodeURIComponent(vanity)}`);
  const d = await r.json();
  if (d?.response?.success !== 1) throw new Error("Não encontrei esse perfil na Steam.");
  return d.response.steamid as string;
}

async function library(profile: string) {
  if (!profile.trim()) throw new Error("Informe o link do seu perfil da Steam.");
  const steamid = await resolveSteamId(profile);
  const [owned, summary] = await Promise.all([
    fetch(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${KEY()}&steamid=${steamid}&include_appinfo=1&include_played_free_games=1&format=json`).then((r) => r.json()),
    fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${KEY()}&steamids=${steamid}`).then((r) => r.json()).catch(() => null),
  ]);
  const games = owned?.response?.games;
  if (!Array.isArray(games)) {
    throw new Error("Sua biblioteca está privada. Na Steam: Perfil → Editar perfil → Configurações de privacidade → Detalhes dos jogos: Público.");
  }
  const player = summary?.response?.players?.[0];
  return {
    steamid,
    persona: player?.personaname ?? null,
    games: games.map((g: { appid: number; name?: string; playtime_forever?: number; rtime_last_played?: number }) => ({
      appid: g.appid,
      name: g.name ?? `App ${g.appid}`,
      playtime: g.playtime_forever ?? 0,
      last_played: g.rtime_last_played ? new Date(g.rtime_last_played * 1000).toISOString() : null,
    })),
  };
}

/* ---------- o que a galera está jogando (agora e nas últimas 2 semanas) ---------- */
async function social(steamids: unknown) {
  const ids = [...new Set((Array.isArray(steamids) ? steamids : []).map(String).filter((x) => /^\d{17}$/.test(x)))].slice(0, 20);
  if (!ids.length) return { players: {} };
  const sum = await fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${KEY()}&steamids=${ids.join(",")}`).then((r) => r.json()).catch(() => null);
  const byId: Record<string, { ingame: { appid: number; name: string } | null; online: boolean; recent: unknown[] }> = {};
  for (const p of sum?.response?.players ?? []) {
    byId[p.steamid] = {
      ingame: p.gameid ? { appid: Number(p.gameid), name: String(p.gameextrainfo ?? "") } : null,
      online: Number(p.personastate) > 0,
      recent: [],
    };
  }
  await Promise.all(ids.map(async (id) => {
    const d = await fetch(`https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=${KEY()}&steamid=${id}&count=5&format=json`).then((r) => r.json()).catch(() => null);
    const games = d?.response?.games;
    (byId[id] ||= { ingame: null, online: false, recent: [] }).recent = Array.isArray(games)
      ? games.map((g: { appid: number; name?: string; playtime_2weeks?: number; playtime_forever?: number }) => ({ appid: g.appid, name: g.name ?? `App ${g.appid}`, two_weeks: g.playtime_2weeks ?? 0, total: g.playtime_forever ?? 0 }))
      : [];
  }));
  return { players: byId };
}

/* ---------- lista de desejos de uma pessoa (só leitura: a Steam não deixa sites mudarem) ---------- */
async function wishlist(steamid: string) {
  if (!/^\d{17}$/.test(steamid)) throw new Error("Perfil da Steam inválido.");
  const d = await fetch(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?key=${KEY()}&steamid=${steamid}`).then((r) => r.json()).catch(() => null);
  if (!d?.response) throw new Error("A Steam não respondeu. Tente de novo daqui a pouco.");
  // prioridade 0 = sem ordem definida: vai para o fim
  const list: { appid: number; priority?: number; date_added?: number }[] = (d.response.items ?? []).slice(0, 2000);
  list.sort((a, b) => (a.priority || 1e9) - (b.priority || 1e9) || (b.date_added ?? 0) - (a.date_added ?? 0));
  const info = new Map<number, { name: string; img: string }>();
  for (let i = 0; i < list.length; i += 50) {
    const input = { ids: list.slice(i, i + 50).map((x) => ({ appid: x.appid })), context: { language: "english", country_code: "BR" }, data_request: { include_assets: true } };
    const r = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`).then((x) => x.json()).catch(() => null);
    for (const it of r?.response?.store_items ?? []) {
      if (it.success !== 1 || it.type !== 0 || !it.name) continue; // só jogos: DLC, trilha sonora e pacotes ficam de fora
      const a = it.assets;
      info.set(it.appid, { name: it.name, img: a?.asset_url_format && a?.library_capsule && !/portrait\.png/.test(a.library_capsule) ? `https://shared.akamai.steamstatic.com/store_item_assets/${a.asset_url_format.replace("${FILENAME}", a.library_capsule)}` : "" });
    }
  }
  return {
    items: list.map((x) => ({ appid: x.appid, name: info.get(x.appid)?.name ?? null, img: info.get(x.appid)?.img ?? "", added: x.date_added ? new Date(x.date_added * 1000).toISOString() : null })),
  };
}
