// Camada de dados: "demo" (salva no navegador) ou "supabase" (online, compartilhado).
import { CONFIG } from "./config.js";

const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
const now = () => new Date().toISOString();

export async function createStore() {
  if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) return createSupabaseStore();
  return createLocalStore();
}

/* ---------------- Modo demonstração ---------------- */

function seed() {
  const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const members = [
    { id: "m1", name: "Lucas", emoji: "🐉", color: "#8b5cf6", bio: "Fã de RPG e de zerar tudo no 100%.", year_goal: 12, created_at: ago(60) },
    { id: "m2", name: "Bia", emoji: "🦊", color: "#06b6d4", platforms: "PC, Switch" },
    { id: "m3", name: "Rafa", emoji: "👾", color: "#f43f5e" },
    { id: "m4", name: "Duda", emoji: "🍄", color: "#f59e0b" },
  ];
  const G = (id, title, platform, genre, by, d, released, metacritic, playtime, developers) =>
    ({ id, title, platform, genre, cover_url: "", created_by: by, created_at: ago(d), released, metacritic, playtime, developers, screenshots: [], stores: [] });
  const games = [
    G("g1", "Hades", "PC, Nintendo", "Ação, Indie, RPG", "m1", 40, "2020-09-17", 93, 22, "Supergiant Games"),
    G("g2", "Stardew Valley", "PC, Nintendo", "Simulação, Indie", "m2", 38, "2016-02-26", 89, 40, "ConcernedApe"),
    G("g3", "Elden Ring", "PC, PlayStation", "Ação, RPG", "m3", 35, "2022-02-25", 94, 60, "FromSoftware"),
    G("g4", "It Takes Two", "PC, PlayStation, Xbox", "Aventura, Plataforma", "m4", 30, "2021-03-26", 88, 14, "Hazelight Studios"),
    G("g5", "Hollow Knight", "PC, Nintendo", "Ação, Indie, Plataforma", "m2", 25, "2017-02-24", 87, 30, "Team Cherry"),
    G("g6", "Baldur's Gate 3", "PC, PlayStation", "RPG, Estratégia", "m1", 20, "2023-08-03", 96, 75, "Larian Studios"),
    G("g7", "Celeste", "PC, Nintendo", "Plataforma, Indie", "m3", 12, "2018-01-25", 92, 10, "Maddy Makes Games"),
    G("g8", "Minecraft", "PC, Celular", "Aventura, Simulação", "m4", 8, "2011-11-18", 83, 50, "Mojang"),
    G("g9", "Lethal Company", "PC", "Indie, Terror", "m3", 3, "2023-10-23", null, 12, "Zeekerss"),
  ];
  const E = (game_id, user_id, rating, status, hours, review, d) => ({ game_id, user_id, rating, status, hours, review, updated_at: ago(d) });
  const entries = [
    E("g1", "m1", 9, "zerado", 60, "Melhor roguelike que já joguei. A trilha sonora é absurda.", 30),
    E("g1", "m2", 8, "zerado", 35, "", 28),
    { ...E("g1", "m3", 9, "jogando", 22, "", 5), favorite: true },
    { ...E("g2", "m2", 10, "jogando", 180, "Vício. Não consigo parar de plantar couve-flor.", 2), favorite: true },
    E("g2", "m4", 7, "largado", 15, "Bonitinho mas cansei.", 20),
    E("g2", "m1", 6, "largado", 8, "", 33),
    { ...E("g3", "m3", 10, "zerado", 140, "Sofri, chorei, zerei. 10.", 15), favorite: true },
    E("g3", "m1", 8, "jogando", 45, "", 4),
    E("g3", "m4", 4, "largado", 6, "Muito difícil pra mim, desculpa galera.", 31),
    E("g4", "m4", 9, "zerado", 14, "Joguei com a Bia, perfeito pra dupla.", 26),
    E("g4", "m2", 10, "zerado", 14, "", 26),
    E("g5", "m2", 9, "zerado", 50, "", 18),
    E("g5", "m3", 8, "jogando", 20, "", 6),
    E("g5", "m1", null, "quero", null, "", 10),
    { ...E("g6", "m1", 10, "jogando", 90, "Cada escolha importa. Jogo do ano fácil.", 1), favorite: true },
    E("g6", "m3", null, "quero", null, "", 9),
    E("g6", "m4", null, "quero", null, "", 7),
    E("g7", "m3", 9, "zerado", 12, "", 11),
    E("g7", "m4", null, "quero", null, "", 10),
    E("g8", "m4", 8, "jogando", 300, "", 3),
    E("g8", "m1", 7, "zerado", 120, "", 22),
    E("g8", "m2", 7, "jogando", 60, "", 4),
    E("g9", "m1", null, "quero", null, "", 2),
    E("g9", "m2", null, "quero", null, "", 2),
    E("g9", "m3", null, "quero", null, "", 3),
    E("g9", "m4", null, "quero", null, "", 1),
  ];
  // notas por categoria e datas para o exemplo
  const off = { g1: [1, 0, -1], g2: [0, 1, -2], g3: [1, 0, 1], g4: [0, 1, -1], g5: [-1, 1, 1], g6: [1, 0, -1], g7: [0, 1, -2], g8: [-2, 1, -3], g9: [0, 0, 0] };
  const clamp = (v) => Math.max(1, Math.min(10, v));
  entries.forEach((e, i) => {
    if (e.rating != null) {
      const o = off[e.game_id] || [0, 0, 0];
      [e.rating_story, e.rating_gameplay, e.rating_graphics] = o.map((d) => clamp(Math.round(e.rating) + d));
      e.rating = Math.round(((e.rating_story + e.rating_gameplay + e.rating_graphics) / 3) * 10) / 10;
    }
    const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    if (e.status === "zerado") { e.finished_on = day(5 + i * 3); e.started_on = day(25 + i * 4); }
    if (e.status === "jogando") e.started_on = day(3 + i);
  });
  entries.find((e) => e.game_id === "g5" && e.user_id === "m3").status = "pausado";
  entries.push(
    { game_id: "g6", user_id: "m2", rating: null, status: "comprar", hours: null, review: "", updated_at: ago(1) },
    { game_id: "g3", user_id: "m2", rating: null, status: "comprar", hours: null, review: "", updated_at: ago(2) },
  );

  const comments = [
    { id: "c1", game_id: "g3", user_id: "m4", body: "Rafa, você precisa me ajudar no Margit.", created_at: ago(14) },
    { id: "c2", game_id: "g3", user_id: "m3", body: "Bora sábado! Invoca eu.", created_at: ago(14) },
    { id: "c3", game_id: "g2", user_id: "m1", body: "Bia, 180 horas?? 😳", created_at: ago(2) },
    { id: "c4", game_id: "g9", user_id: "m2", body: "Todo mundo quer, vamos jogar sexta?", created_at: ago(1) },
  ];
  const entry_likes = [
    { game_id: "g6", entry_user: "m1", user_id: "m2", created_at: ago(1) }, { game_id: "g6", entry_user: "m1", user_id: "m3", created_at: ago(1) },
    { game_id: "g3", entry_user: "m3", user_id: "m1", created_at: ago(14) }, { game_id: "g2", entry_user: "m2", user_id: "m4", created_at: ago(2) },
  ];
  const entry_comments = [
    { id: "fc1", game_id: "g6", entry_user: "m1", user_id: "m3", body: "Concordo, a Shadowheart é a melhor.", created_at: ago(1) },
    { id: "fc2", game_id: "g3", entry_user: "m3", user_id: "m4", body: "10?? Você é corajoso.", created_at: ago(13) },
  ];
  const entry_reactions = [...entry_likes.map((l) => ({ ...l, emoji: "❤️" })),
    { game_id: "g6", entry_user: "m1", user_id: "m4", emoji: "🔥", created_at: ago(1) }, { game_id: "g6", entry_user: "m1", user_id: "m2", emoji: "🔥", created_at: ago(1) },
    { game_id: "g3", entry_user: "m3", user_id: "m2", emoji: "😮", created_at: ago(13) }, { game_id: "g2", entry_user: "m2", user_id: "m1", emoji: "😂", created_at: ago(2) }];
  return { members, games, entries, comments, entry_likes, entry_comments, entry_reactions };
}

function createLocalStore() {
  const KEY = "miudinhos-dados-v6";
  const ME = "clube-me";
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db) db = seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  let memMe = null; // se o navegador bloquear o localStorage, guarda só na memória
  const getMe = () => { try { return localStorage.getItem(ME) ?? memMe; } catch { return memMe; } };
  const setMe = (v) => { memMe = v; try { v ? localStorage.setItem(ME, v) : localStorage.removeItem(ME); } catch {} };
  save();

  return {
    mode: "demo",
    async currentUser() { return db.members.find((m) => m.id === getMe()) || null; },
    async loginOptions() { return db.members; },
    async signInAs(id) { setMe(id); },
    async signOut() { setMe(null); },
    async loadAll() { return structuredClone({ steam_library: [], entry_likes: [], entry_comments: [], entry_reactions: [], ...db }); },
    async toggleReaction(game_id, entry_user, emoji) {
      db.entry_reactions ||= [];
      const me = getMe(), i = db.entry_reactions.findIndex((r) => r.game_id === game_id && r.entry_user === entry_user && r.user_id === me && r.emoji === emoji);
      i >= 0 ? db.entry_reactions.splice(i, 1) : db.entry_reactions.push({ game_id, entry_user, user_id: me, emoji, created_at: now() });
      save();
    },
    async toggleLike(game_id, entry_user) {
      db.entry_likes ||= [];
      const me = getMe(), i = db.entry_likes.findIndex((l) => l.game_id === game_id && l.entry_user === entry_user && l.user_id === me);
      i >= 0 ? db.entry_likes.splice(i, 1) : db.entry_likes.push({ game_id, entry_user, user_id: me, created_at: now() });
      save();
    },
    async addFeedComment(game_id, entry_user, body) {
      (db.entry_comments ||= []).push({ id: uid(), game_id, entry_user, user_id: getMe(), body, created_at: now() }); save();
    },
    async deleteFeedComment(id) { db.entry_comments = (db.entry_comments || []).filter((c) => c.id !== id); save(); },
    async steam() { throw new Error("A integração com a Steam só funciona no site online."); },
    async saveLibrary() {},
    async addGame(g) {
      const game = { id: uid(), cover_url: "", ...g, created_by: getMe(), created_at: now() };
      db.games.push(game); save(); return game;
    },
    async updateGame(id, patch) { Object.assign(db.games.find((g) => g.id === id), patch); save(); },
    async deleteGame(id) {
      db.games = db.games.filter((g) => g.id !== id);
      db.entries = db.entries.filter((e) => e.game_id !== id);
      db.comments = db.comments.filter((c) => c.game_id !== id);
      save();
    },
    async saveEntry(game_id, patch) {
      const me = getMe();
      db.entries = db.entries.filter((e) => !(e.game_id === game_id && e.user_id === me));
      if (!isEmptyEntry(patch)) db.entries.push({ game_id, user_id: me, ...patch, updated_at: now() });
      else { // como no banco: apagar a atividade apaga curtidas e comentários dela
        db.entry_likes = (db.entry_likes || []).filter((l) => !(l.game_id === game_id && l.entry_user === me));
        db.entry_comments = (db.entry_comments || []).filter((c) => !(c.game_id === game_id && c.entry_user === me));
      }
      save();
    },
    async addComment(game_id, body) {
      db.comments.push({ id: uid(), game_id, user_id: getMe(), body, created_at: now() }); save();
    },
    async deleteComment(id) { db.comments = db.comments.filter((c) => c.id !== id); save(); },
    async updateMe(patch) { Object.assign(db.members.find((m) => m.id === getMe()), patch); save(); },
    async resetDemo() { db = seed(); save(); },
  };
}

export function isEmptyEntry(p) {
  return p.rating == null && !p.status && p.hours == null && !(p.review || "").trim() && !p.favorite &&
    p.rating_story == null && p.rating_gameplay == null && p.rating_graphics == null && !p.started_on && !p.finished_on;
}

/* ---------------- Supabase (online) ---------------- */

async function createSupabaseStore() {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
  let meId = null;
  const ok = ({ data, error }) => { if (error) throw error; return data; };

  return {
    mode: "supabase",
    async currentUser() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const user = session.user;
      const m = ok(await sb.from("members").select("*").eq("id", user.id).maybeSingle());
      if (!m) {
        const meta = user.user_metadata || {};
        return { needsCode: true, suggestedName: (meta.full_name || meta.name || user.email || "").split(/[\s@]/)[0] };
      }
      meId = m.id;
      return m;
    },
    async joinGroup(code, name) { return ok(await sb.rpc("join_group", { code, display_name: name })); },
    async signInGoogle() {
      ok(await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } }));
    },
    async sendMagicLink(email) {
      ok(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }));
    },
    async signOut() { await sb.auth.signOut(); },
    async loadAll() {
      const [members, games, entries, comments] = await Promise.all([
        sb.from("members").select("*"),
        sb.from("games").select("*"),
        sb.from("entries").select("*"),
        sb.from("comments").select("*"),
      ]).then((rs) => rs.map(ok));
      // a biblioteca da Steam vem à parte: se a tabela ainda não existir, o resto do site funciona
      // tabelas opcionais: se ainda não existirem, o resto do site funciona
      const [lib, likes, fcomments, reactions] = await Promise.all([
        sb.from("steam_library").select("user_id,appid,name,playtime,last_played").limit(20000),
        sb.from("entry_likes").select("*"),
        sb.from("entry_comments").select("*"),
        sb.from("entry_reactions").select("*"),
      ]);
      // sem a tabela de reações (antes da atualização 7), as curtidas antigas viram ❤️
      const rx = reactions.error ? (likes.error ? [] : likes.data.map((l) => ({ ...l, emoji: "❤️" }))) : reactions.data;
      return { members, games, entries, comments, steam_library: lib.error ? [] : lib.data, entry_likes: likes.error ? [] : likes.data, entry_comments: fcomments.error ? [] : fcomments.data, entry_reactions: rx, hasReactions: !reactions.error };
    },
    async addGame(g) { return ok(await sb.from("games").insert({ ...g, created_by: meId }).select().single()); },
    async updateGame(id, patch) { ok(await sb.from("games").update(patch).eq("id", id)); },
    async deleteGame(id) { ok(await sb.from("games").delete().eq("id", id)); },
    async saveEntry(game_id, patch) {
      if (isEmptyEntry(patch)) {
        ok(await sb.from("entries").delete().eq("game_id", game_id).eq("user_id", meId));
      } else {
        ok(await sb.from("entries").upsert({ game_id, user_id: meId, ...patch, updated_at: now() }));
      }
    },
    async addComment(game_id, body) { ok(await sb.from("comments").insert({ game_id, user_id: meId, body })); },
    async toggleLike(game_id, entry_user) {
      const mine = ok(await sb.from("entry_likes").select("user_id").eq("game_id", game_id).eq("entry_user", entry_user).eq("user_id", meId));
      if (mine.length) ok(await sb.from("entry_likes").delete().eq("game_id", game_id).eq("entry_user", entry_user).eq("user_id", meId));
      else ok(await sb.from("entry_likes").insert({ game_id, entry_user, user_id: meId }));
    },
    async addFeedComment(game_id, entry_user, body) { ok(await sb.from("entry_comments").insert({ game_id, entry_user, user_id: meId, body })); },
    async toggleReaction(game_id, entry_user, emoji) {
      const q = () => sb.from("entry_reactions").select("user_id").eq("game_id", game_id).eq("entry_user", entry_user).eq("user_id", meId).eq("emoji", emoji);
      const mine = await q();
      if (mine.error) { // tabela ainda não criada: usa as curtidas antigas para o ❤️
        if (emoji !== "❤️") throw new Error("Rode a atualização 7 do banco para usar as outras reações.");
        return this.toggleLike(game_id, entry_user);
      }
      if (mine.data.length) ok(await sb.from("entry_reactions").delete().eq("game_id", game_id).eq("entry_user", entry_user).eq("user_id", meId).eq("emoji", emoji));
      else ok(await sb.from("entry_reactions").insert({ game_id, entry_user, user_id: meId, emoji }));
    },
    async deleteFeedComment(id) { ok(await sb.from("entry_comments").delete().eq("id", id)); },
    async deleteComment(id) { ok(await sb.from("comments").delete().eq("id", id)); },
    async updateMe(patch) { ok(await sb.from("members").update(patch).eq("id", meId)); },
    // chama a função "steam" do Supabase (preços e biblioteca)
    async steam(action, body = {}) {
      const { data, error } = await sb.functions.invoke("steam", { body: { action, ...body } });
      if (error) {
        let msg = error.message;
        try { msg = (await error.context.json()).error || msg; } catch {}
        if (/Failed to send|not found|404/i.test(msg)) msg = "A função da Steam ainda não foi instalada no Supabase.";
        throw new Error(msg);
      }
      return data;
    },
    async saveLibrary(games) {
      ok(await sb.from("steam_library").delete().eq("user_id", meId));
      const rows = games.map((g) => ({ user_id: meId, appid: g.appid, name: g.name.slice(0, 200), playtime: g.playtime || 0, last_played: g.last_played }));
      for (let i = 0; i < rows.length; i += 500) ok(await sb.from("steam_library").insert(rows.slice(i, i + 500)));
    },
    onAuthChange(cb) {
      let last;
      sb.auth.onAuthStateChange((_ev, session) => {
        const id = session?.user?.id ?? null;
        if (last !== undefined && id !== last) cb();
        last = id;
      });
    },
  };
}
