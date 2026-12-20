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
