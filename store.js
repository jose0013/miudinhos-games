// Camada de dados: "demo" (salva no navegador) ou "supabase" (online, compartilhado).
// colunas que só existem depois das atualizações SQL mais novas: se o banco ainda não tiver,
// salvamos sem elas em vez de dar erro
const OPTIONAL_COLS = ["rating_immersion", "rating_content", "rating_experience", "platform", "review_spoiler", "top_games", "platinum_difficulty", "platinum_tip", "platinum_on", "platinum", "featured_title", "title_tags"];
async function writeTolerant(run, row) {
  let res = await run(row);
  for (let i = 0; i < 6 && res.error; i++) {
    const col = OPTIONAL_COLS.find((c) => c in row && (res.error.message || "").includes(c));
    if (!col) break;
    console.warn(`O banco ainda não tem a coluna ${col}: rode a atualização SQL mais nova.`);
    const { [col]: _omit, ...rest } = row; row = rest;
    res = await run(row);
  }
  return res;
}
import { CONFIG } from "./config.js?v=20261222zd";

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
  // artes reais dos jogos do exemplo (RAWG/Steam)
  const ART = {"g1": {"background_url": "https://media.rawg.io/media/games/1f4/1f47a270b8f241e4676b14d39ec620f7.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_600x900.jpg", "steam_appid": 1145360, "rawg_id": 274755, "screenshots": ["https://media.rawg.io/media/screenshots/256/2565225aa66cb2d213315135da2279e0.jpg", "https://media.rawg.io/media/screenshots/546/546826ed2cde2dec94e1b470c8cbb9ac.jpg", "https://media.rawg.io/media/screenshots/0aa/0aa5e778c3cf8f47e3ee7f8e0185eb16.jpg", "https://media.rawg.io/media/screenshots/a06/a0649473a36bb879cef146a244d9cb54.jpg"], "description": "Hades is a rogue-like dungeon crawler that combines the best aspects of Supergiant's critically acclaimed titles, including the fast-paced action of Bastion, the rich atmosphere and depth of Transistor, and the character-driven storytelling of Pyre.\n\nBATTLE OUT OF HELL\nAs the immortal Prince of the Underworld, you'll wield the powers and mythic weapons of Olympus to break free from the clutches of the god of the dead himself, while growing stronger and unraveling more of the story with each unique escape attempt.\n\nUNLEASH THE FURY OF OLYMPUS\nThe Olympians have your back! Meet Zeus, Athena, Pos"}, "g2": {"background_url": "https://media.rawg.io/media/games/713/713269608dc8f2f40f5a670a14b2de94.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/413150/library_600x900.jpg", "steam_appid": 413150, "rawg_id": 654, "screenshots": ["https://media.rawg.io/media/screenshots/62b/62b36b00ffc3052880176fa9d20f2741.jpg", "https://media.rawg.io/media/screenshots/b72/b722b1746256f64ce5e15558d1ac7613.jpg", "https://media.rawg.io/media/screenshots/733/7330aea66ef9de06bb201e1d3f10ff70.jpg", "https://media.rawg.io/media/screenshots/0a6/0a6dfc3ef9ac018b737427405e686e23.jpg"], "description": "The hero (in the beginning you can choose gender, name and appearance) - an office worker who inherited an abandoned farm. The landscape of the farm can also be selected. For example, you can decide whether there will be a river nearby for fishing.\nThe farm area needs to be cleared, and it will take time.\nThe hero has many different activities: plant and care for plants, raise livestock, practice crafts, extract ore, and also enter into relationships with residents of the neighbouring town to earn game money. Relationships with characters include communication, performing tasks for money, exch"}, "g3": {"background_url": "https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/library_600x900.jpg", "steam_appid": 1245620, "rawg_id": 326243, "screenshots": ["https://media.rawg.io/media/screenshots/ac2/ac2d75c1b2ed0db7f12528a77a15fcea.jpg", "https://media.rawg.io/media/screenshots/36f/36f941f72e2b2a41629f5fb3bd448688.jpg", "https://media.rawg.io/media/screenshots/290/29096848622521df7555850000236cb6.jpg", "https://media.rawg.io/media/screenshots/807/807685454ea8fb87363eedd49677f49b.jpg"], "description": "The Golden Order has been broken.\n\nRise, Tarnished, and be guided by grace to brandish the power of the Elden Ring and become an Elden Lord in the Lands Between.\n\nIn the Lands Between ruled by Queen Marika the Eternal, the Elden Ring, the source of the Erdtree, has been shattered.\n\nMarika's offspring, demigods all, claimed the shards of the Elden Ring known as the Great Runes, and the mad taint of their newfound strength triggered a war: The Shattering. A war that meant abandonment by the Greater Will.\n\nAnd now the guidance of grace will be brought to the Tarnished who were spurned by the grac"}, "g4": {"background_url": "https://media.rawg.io/media/games/d47/d479582ed0a46496ad34f65c7099d7e5.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/1426210/library_600x900.jpg", "steam_appid": 1426210, "rawg_id": 455597, "screenshots": ["https://media.rawg.io/media/screenshots/0da/0da98b6c57676f2f16cb6bf8818c8642.jpg", "https://media.rawg.io/media/screenshots/252/252844a85405a3147440806709a47f79.jpg", "https://media.rawg.io/media/screenshots/88a/88a0a4d7a1f4dbe78c2c34810afcaffa.jpg", "https://media.rawg.io/media/screenshots/bef/bef5d6085129fda4d26a2293b9edb30e.jpg"], "description": "Bring your favorite co-op partner and together step into the shoes of May and Cody. As the couple is going through a divorce, through unknown means their minds are transported into two dolls which their daughter, Rose, made to represent them. Now they must reluctantly find a way to get back into their bodies, a quest which takes them through the most wild, unexpected and fantastical journey imaginable.\r\n\r\nIt Takes Two further builds on Hazelight’s proven track record of making rich and engaging co-op experiences. While developing It Takes Two it has been the team’s number one priority to truly"}, "g5": {"background_url": "https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/367520/library_600x900.jpg", "steam_appid": 367520, "rawg_id": 9767, "screenshots": ["https://media.rawg.io/media/screenshots/ca4/ca4909c2379c114977b8b3309244e52a.jpg", "https://media.rawg.io/media/screenshots/6b3/6b309936c1fe07e9b7fa5e62a372790d.jpg", "https://media.rawg.io/media/screenshots/1a7/1a7a69db58c19d323f1dfbcc340d3f1e.jpg", "https://media.rawg.io/media/screenshots/723/7237d0c546b0d17a6a226f38823081d4.jpg"], "description": "Hollow Knight is a Metroidvania-type game developed by an indie studio named Team Cherry.\r\n\r\nMost of the game's story is told through the in-world items, tablets, and thoughts of other characters. Many plot aspects are told to the player indirectly or through the secret areas that provide a bit of lore in addition to an upgrade. At the beginning of the game, the player visits a town of Dirtmouth. A town built above the ruins of Hallownest. The players descend down into the ruins to find some answers to his questions.\r\n\r\nThe game revolves mainly around the exploration of the in-game world, whic"}, "g6": {"background_url": "https://media.rawg.io/media/games/699/69907ecf13f172e9e144069769c3be73.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/1086940/library_600x900.jpg", "steam_appid": 1086940, "rawg_id": 324997, "screenshots": ["https://media.rawg.io/media/screenshots/b15/b15ec0f9865be48fc6651773cd06a69a.jpg", "https://media.rawg.io/media/screenshots/a67/a676cdec0eadc42a133ac49e7f2e1aac.jpg", "https://media.rawg.io/media/screenshots/705/705846f6583a6da009a0ae7fcdece36d.jpg", "https://media.rawg.io/media/screenshots/d29/d29b1d2726d69432d2b4180a79b9ee9d.jpg"], "description": "Gather your party, and return to the Forgotten Realms in a tale of fellowship and betrayal, sacrifice and survival, and the lure of absolute power.\r\n\r\nMysterious abilities are awakening inside you, drawn from a Mind Flayer parasite planted in your brain. Resist, and turn darkness against itself. Or embrace corruption, and become ultimate evil.\r\n\r\nFrom the creators of Divinity: Original Sin 2 comes a next-generation RPG, set in the world of Dungeons and Dragons.\r\n\r\nChoose from a wide selection of D&D races and classes, or play as an origin character with a hand-crafted background. Adventure, lo"}, "g7": {"background_url": "https://media.rawg.io/media/games/594/59487800889ebac294c7c2c070d02356.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/504230/library_600x900.jpg", "steam_appid": 504230, "rawg_id": 22121, "screenshots": ["https://media.rawg.io/media/screenshots/7be/7be234128bb2d9b90b68954a05698066.jpg", "https://media.rawg.io/media/screenshots/587/5876e97af87c864b0d9cd19ca77568a5.jpg", "https://media.rawg.io/media/screenshots/a1b/a1bb2c2268db77533c09e231bf032d9f.jpg", "https://media.rawg.io/media/screenshots/031/031480a38e2e473baa13154acbbf4abc.jpg"], "description": "Celeste is a platformer about climbing a mountain, from the creators of TowerFall.\nExplore a sprawling mountain with over 500 levels bursting with secrets, across 8 unique areas. Unlock a hardcore Remix for each area, with completely new levels that will push your climbing skills to the limit.\nMadeline can air-dash and climb any surface to gain ground. Controls are simple and accessible, but super tight and expressive with layers of depth to master. Deaths are sudden and respawns are fast. You'll die a lot, but you'll learn something every time.\nMeet peculiar characters and climb through a per"}, "g8": {"background_url": "https://media.rawg.io/media/games/b4e/b4e4c73d5aa4ec66bbf75375c4847a2b.jpg", "cover_url": "", "steam_appid": null, "rawg_id": 22509, "screenshots": ["https://media.rawg.io/media/screenshots/e31/e31af2817843f56e90490e99b706e75c.jpg", "https://media.rawg.io/media/screenshots/324/32454b11adde40d87c046f310f0d710d.jpg", "https://media.rawg.io/media/screenshots/268/2689f04cbcabb467dd4948e30fe90f51.jpg", "https://media.rawg.io/media/screenshots/e83/e83fbaf3a8bdf1cdd855acf8fc90d2fe.jpg"], "description": "One of the most popular games of the 2010s, Minecraft allows you to rebuild the environment around you. The world of the game is open, infinitely wide, and procedurally generated. It is composed of small 3D cubes that represent specific types of materials or terrain. The gameplay is centered on mining and building various structures of your choice. You can also craft items like tools, weapons, and armor. There's an option to shift to the first or the third person view.\nMinecraft includes multiple modes that dramatically change the focus of the game. Survival and Adventure modes require the pla"}, "g9": {"background_url": "https://media.rawg.io/media/screenshots/2fa/2faa93b7882a018ac21a1f9cc5176579.jpg", "cover_url": "https://cdn.cloudflare.steamstatic.com/steam/apps/1966720/library_600x900.jpg", "steam_appid": 1966720, "rawg_id": 968329, "screenshots": ["https://media.rawg.io/media/screenshots/748/748f945e3494d20a1c72197d2ba76146.jpg", "https://media.rawg.io/media/screenshots/b89/b892618dfed156a1a8e7842816b80fc3.jpg", "https://media.rawg.io/media/screenshots/04a/04a72b208e7989696f363b3f432bb3a9.jpg", "https://media.rawg.io/media/screenshots/af1/af10e7490a0c6bdb724e3f5ff3ab273f.jpg"], "description": "You are a contracted worker for the Company. Your job is to collect scrap from abandoned, industrialized moons to meet the Company's profit quota. You can use the cash you earn to travel to new moons with higher risks and rewards--or you can buy fancy suits and decorations for your ship. Experience nature, scanning any creature you find to add them to your bestiary. Explore the wondrous outdoors and rummage through their derelict, steel and concrete underbellies. Just never miss the quota.\nThese dangers prey upon the vulnerable and lonesome, and the protection of your crew may be your only hop"}};
  games.forEach((g) => Object.assign(g, ART[g.id] || {}));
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
  const off = { g1: [1, 0, -1, 1, 0, 1], g2: [0, 1, -2, 1, 1, 1], g3: [1, 0, 1, 1, 1, -1], g4: [0, 1, -1, 0, -1, 0], g5: [-1, 1, 1, 1, 0, 1], g6: [1, 0, -1, 1, 1, -2], g7: [0, 1, -2, 0, -1, 1], g8: [-2, 1, -3, 0, 2, 0], g9: [0, 0, 0, 0, 0, 0] };
  const clamp = (v) => Math.max(1, Math.min(10, v));
  entries.forEach((e, i) => {
    if (e.rating != null) {
      const o = off[e.game_id] || [0, 0, 0, 0, 0, 0];
      const v = o.map((d) => clamp(Math.round(e.rating) + d));
      [e.rating_story, e.rating_gameplay, e.rating_graphics, e.rating_immersion, e.rating_content, e.rating_experience] = v;
      e.rating = Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10;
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
  const lists = [
    { id: "l1", title: "Melhores para jogar junto", description: "Coop e multiplayer que a galera curte.", created_by: "m2", created_at: ago(9) },
    { id: "l2", title: "Para zerar num fim de semana", description: "Jogos curtinhos.", created_by: "m1", created_at: ago(5) },
  ];
  const list_items = [
    { list_id: "l1", game_id: "g4", added_by: "m2", note: "Só dá pra jogar em dupla!", created_at: ago(9) },
    { list_id: "l1", game_id: "g8", added_by: "m3", note: "", created_at: ago(8) },
    { list_id: "l1", game_id: "g9", added_by: "m4", note: "", created_at: ago(3) },
    { list_id: "l2", game_id: "g7", added_by: "m1", note: "", created_at: ago(5) },
    { list_id: "l2", game_id: "g4", added_by: "m1", note: "", created_at: ago(5) },
  ];
  members[0].top_games = ["g6", "g1", "g3", "g7"];
  // platinas e conquistas da Steam para o exemplo
  const ach = (user_id, appid, unlocked, total, d, rarest_name, rarest_pct, half) => ({ user_id, appid, unlocked, total, last_unlock: ago(d), rarest_name, rarest_pct, half_at: half ? ago(half) : null, updated_at: ago(0) });
  const plat = (g, u, d, diff, tip) => { const e = entries.find((x) => x.game_id === g && x.user_id === u); if (e) Object.assign(e, { status: "zerado", platinum: true, platinum_on: ago(d).slice(0, 10), platinum_difficulty: diff, platinum_tip: tip }); };
  plat("g7", "m3", 12, 5, "Faz os lados B com calma e usa o modo assistido só para treinar.");
  plat("g1", "m2", 30, 3, "Pegue o Pacto do Castigo aos poucos.");
  const steam_achievements = [
    ach("m3", 504230, 32, 32, 12, "Pente-fino", 1.9), ach("m2", 1145360, 49, 49, 30, "Profundezas de Hades", 4.2),
    ach("m1", 1245620, 36, 42, 3, "Senhor Prístino", 7.5), ach("m1", 1145360, 27, 49, 2, "Amigo de Todos", 12.3, 2),
    ach("m1", 1086940, 41, 54, 1, "Honra", 2.1), ach("m4", 504230, 17, 32, 5, "Coração Carmesim", 14.8, 5), ach("m2", 413150, 20, 40, 8, "Lenda", 9.4),
  ];
  const yy = new Date().getFullYear();
  const goals = [
    { id: "go1", created_by: "m2", scope: "grupo", kind: "zerar", mode: "juntos", target: 15, title: "Zerar 15 jogos juntos até o fim do ano", note: "Vale qualquer jogo, desde que zere de verdade!", start_on: `${yy}-01-01`, end_on: `${yy}-12-31`, created_at: ago(20) },
    { id: "go2", created_by: "m3", scope: "grupo", kind: "jogo", mode: "cada", target: 1, game_id: "g3", title: "Todo mundo zerar Elden Ring", note: "", start_on: `${yy}-01-01`, end_on: `${yy}-12-31`, created_at: ago(6) },
    { id: "go3", created_by: "m1", scope: "pessoal", kind: "genero", mode: "cada", target: 3, genre: "RPG", title: "Zerar 3 RPGs", note: "", start_on: `${yy}-01-01`, end_on: `${yy}-12-31`, created_at: ago(30) },
  ];
  const goal_members = [
    ...["m1", "m2", "m3"].map((u) => ({ goal_id: "go1", user_id: u, status: "aceito", created_at: ago(20), responded_at: ago(19) })),
    { goal_id: "go1", user_id: "m4", status: "convidado", invited_by: "m2", created_at: ago(20) },
    { goal_id: "go2", user_id: "m3", status: "aceito", created_at: ago(6), responded_at: ago(6) },
    { goal_id: "go2", user_id: "m1", status: "convidado", invited_by: "m3", created_at: ago(6) },
    { goal_id: "go2", user_id: "m4", status: "aceito", invited_by: "m3", created_at: ago(6), responded_at: ago(5) },
    { goal_id: "go3", user_id: "m1", status: "aceito", created_at: ago(30), responded_at: ago(30) },
  ];
  return { members, games, entries, comments, entry_likes, entry_comments, entry_reactions, lists, list_items, steam_achievements, goals, goal_members };
}

function createLocalStore() {
  const KEY = "miudinhos-dados-v12";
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
    async loadAll() { return structuredClone({ steam_library: [], entry_likes: [], entry_comments: [], entry_reactions: [], lists: [], list_items: [], hasLists: true, steam_achievements: [], hasAchievements: true, events: [], hasEvents: true, goals: [], goal_members: [], hasGoals: true, ...db }); },
    async createGoal(g, invitees = []) { const me = getMe(), goal = { id: uid(), created_by: me, created_at: now(), note: "", mode: "cada", start_on: now().slice(0, 10), ...g }; (db.goals ||= []).push(goal); (db.goal_members ||= []).push({ goal_id: goal.id, user_id: me, status: "aceito", invited_by: me, created_at: now(), responded_at: now() }, ...invitees.map((u) => ({ goal_id: goal.id, user_id: u, status: "convidado", invited_by: me, created_at: now() }))); save(); return goal; },
    async inviteToGoal(goal_id, uids) { uids.forEach((u) => db.goal_members.push({ goal_id, user_id: u, status: "convidado", invited_by: getMe(), created_at: now() })); save(); },
    async respondGoal(goal_id, status) { const r = db.goal_members.find((x) => x.goal_id === goal_id && x.user_id === getMe()); if (r) Object.assign(r, { status, responded_at: now() }); save(); },
    async joinGoal(goal_id) { const me = getMe(); db.goal_members = (db.goal_members || []).filter((x) => !(x.goal_id === goal_id && x.user_id === me)); db.goal_members.push({ goal_id, user_id: me, status: "aceito", created_at: now(), responded_at: now() }); save(); },
    async goalProgress(goal_id, n) { const r = db.goal_members.find((x) => x.goal_id === goal_id && x.user_id === getMe()); if (r) r.progress = n; save(); },
    async leaveGoal(goal_id) { db.goal_members = db.goal_members.filter((x) => !(x.goal_id === goal_id && x.user_id === getMe())); save(); },
    async deleteGoal(id) { db.goals = db.goals.filter((g) => g.id !== id); db.goal_members = db.goal_members.filter((x) => x.goal_id !== id); save(); },
    async addEvents(rows) { db.events ||= []; const me = getMe(); rows.forEach((r) => { if (!db.events.some((e) => e.user_id === me && e.kind === r.kind && e.key === r.key)) db.events.unshift({ id: uid(), user_id: me, created_at: now(), data: {}, ...r }); }); save(); },
    async saveAchievements() {},
    async createList(l) { const x = { id: uid(), title: l.title, description: l.description || "", created_by: getMe(), created_at: now() }; (db.lists ||= []).push(x); save(); return x; },
    async updateList(id, patch) { Object.assign(db.lists.find((l) => l.id === id), patch); save(); },
    async deleteList(id) { db.lists = db.lists.filter((l) => l.id !== id); db.list_items = (db.list_items || []).filter((i) => i.list_id !== id); save(); },
    async addToList(list_id, game_id, note = "") { (db.list_items ||= []).push({ list_id, game_id, note, added_by: getMe(), created_at: now() }); save(); },
    async removeFromList(list_id, game_id) { db.list_items = db.list_items.filter((i) => !(i.list_id === list_id && i.game_id === game_id)); save(); },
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
    // silent: mudança automática (ex.: horas da Steam) que não deve mexer na ordem do feed
    async saveEntry(game_id, patch, { silent = false } = {}) {
      const me = getMe();
      db.entries = db.entries.filter((e) => !(e.game_id === game_id && e.user_id === me));
      if (!isEmptyEntry(patch)) db.entries.push({ game_id, user_id: me, ...patch, updated_at: silent && patch.updated_at ? patch.updated_at : now() });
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
    p.rating_story == null && p.rating_gameplay == null && p.rating_graphics == null && p.rating_immersion == null && p.rating_content == null && p.rating_experience == null && !p.started_on && !p.finished_on;
}

/* ---------------- Supabase (online) ---------------- */

// a biblioteca oficial fica no próprio site, em versão fixa (vendor/), sem depender de outro serviço
const SUPABASE_JS = "vendor/supabase-2.120.1.js";
const loadSupabase = () => window.supabase?.createClient ? Promise.resolve(window.supabase) : new Promise((done, fail) => {
  const s = document.createElement("script");
  s.src = SUPABASE_JS; s.onload = () => done(window.supabase); s.onerror = () => fail(new Error("Não consegui carregar o site por completo. Confira a internet e recarregue."));
  document.head.append(s);
});

async function createSupabaseStore() {
  const { createClient } = await loadSupabase();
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
      const [lib, likes, fcomments, reactions, lists, listItems, achs, events, goals, goalMembers] = await Promise.all([
        sb.from("steam_library").select("user_id,appid,name,playtime,last_played").limit(20000),
        sb.from("entry_likes").select("*"),
        sb.from("entry_comments").select("*"),
        sb.from("entry_reactions").select("*"),
        sb.from("lists").select("*"),
        sb.from("list_items").select("*"),
        sb.from("steam_achievements").select("*").limit(20000),
        sb.from("events").select("*").order("created_at", { ascending: false }).limit(500),
        sb.from("goals").select("*"),
        sb.from("goal_members").select("*"),
      ]);
      // sem a tabela de reações (antes da atualização 7), as curtidas antigas viram ❤️
      const rx = reactions.error ? (likes.error ? [] : likes.data.map((l) => ({ ...l, emoji: "❤️" }))) : reactions.data;
      return { members, games, entries, comments, steam_library: lib.error ? [] : lib.data, entry_likes: likes.error ? [] : likes.data, entry_comments: fcomments.error ? [] : fcomments.data, entry_reactions: rx, hasReactions: !reactions.error, lists: lists.error ? [] : lists.data, list_items: listItems.error ? [] : listItems.data, hasLists: !lists.error, steam_achievements: achs.error ? [] : achs.data, hasAchievements: !achs.error, events: events.error ? [] : events.data, hasEvents: !events.error, goals: goals.error ? [] : goals.data, goal_members: goalMembers.error ? [] : goalMembers.data, hasGoals: !goals.error };
    },
    async addGame(g) { return ok(await sb.from("games").insert({ ...g, created_by: meId }).select().single()); },
    async updateGame(id, patch) { ok(await sb.from("games").update(patch).eq("id", id)); },
    async deleteGame(id) { ok(await sb.from("games").delete().eq("id", id)); },
    // silent: mudança automática (ex.: horas da Steam) que não deve mexer na ordem do feed
    async saveEntry(game_id, patch, { silent = false } = {}) {
      if (isEmptyEntry(patch)) {
        ok(await sb.from("entries").delete().eq("game_id", game_id).eq("user_id", meId));
      } else {
        ok(await writeTolerant((row) => sb.from("entries").upsert(row), { game_id, user_id: meId, ...patch, updated_at: silent && patch.updated_at ? patch.updated_at : now() }));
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
    async updateMe(patch) { ok(await writeTolerant((row) => sb.from("members").update(row).eq("id", meId), patch)); },
    // metas pessoais e do grupo
    async createGoal(g, invitees = []) {
      const goal = ok(await sb.from("goals").insert({ ...g, created_by: meId }).select().single());
      ok(await sb.from("goal_members").insert([{ goal_id: goal.id, user_id: meId, status: "aceito", invited_by: meId, responded_at: now() }, ...invitees.map((u) => ({ goal_id: goal.id, user_id: u, status: "convidado", invited_by: meId }))]));
      return goal;
    },
    async inviteToGoal(goal_id, uids) { if (uids.length) ok(await sb.from("goal_members").insert(uids.map((u) => ({ goal_id, user_id: u, status: "convidado", invited_by: meId })))); },
    async respondGoal(goal_id, status) { ok(await sb.from("goal_members").update({ status, responded_at: now() }).eq("goal_id", goal_id).eq("user_id", meId)); },
    async joinGoal(goal_id) { ok(await sb.from("goal_members").upsert({ goal_id, user_id: meId, status: "aceito", responded_at: now() })); },
    async goalProgress(goal_id, n) { ok(await sb.from("goal_members").update({ progress: n }).eq("goal_id", goal_id).eq("user_id", meId)); },
    async leaveGoal(goal_id) { ok(await sb.from("goal_members").delete().eq("goal_id", goal_id).eq("user_id", meId)); },
    async deleteGoal(id) { ok(await sb.from("goals").delete().eq("id", id)); },
    // acontecimentos para o feed (conquista, coroa, desafio do mês, bingo); repetido é ignorado
    async addEvents(rows) { if (rows.length) ok(await sb.from("events").upsert(rows.map((r) => ({ ...r, user_id: meId })), { onConflict: "user_id,kind,key", ignoreDuplicates: true })); },
    // progresso de conquistas da Steam (as minhas)
    async saveAchievements(rows) { if (rows.length) ok(await sb.from("steam_achievements").upsert(rows.map((r) => ({ ...r, user_id: meId, updated_at: now() })))); },
    // listas da galera
    async createList(l) { return ok(await sb.from("lists").insert({ title: l.title, description: l.description || "", created_by: meId }).select().single()); },
    async updateList(id, patch) { ok(await sb.from("lists").update(patch).eq("id", id)); },
    async deleteList(id) { ok(await sb.from("lists").delete().eq("id", id)); },
    async addToList(list_id, game_id, note = "") { ok(await sb.from("list_items").insert({ list_id, game_id, note, added_by: meId })); },
    async removeFromList(list_id, game_id) { ok(await sb.from("list_items").delete().eq("list_id", list_id).eq("game_id", game_id)); },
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
    // quem está com o site aberto agora (Supabase Realtime Presence)
    trackPresence(uid, cb) {
      if (this._presence || typeof sb.channel !== "function") return;
      try {
        const ch = (this._presence = sb.channel("online", { config: { presence: { key: uid } } }));
        ch.on("presence", { event: "sync" }, () => cb(Object.keys(ch.presenceState())))
          .on("broadcast", { event: "mudou" }, () => this._onPing?.())
          .subscribe(async (st) => { if (st === "SUBSCRIBED") await ch.track({ at: Date.now() }).catch(() => {}); });
      } catch (e) { console.warn("Presença indisponível:", e.message); }
    },
    // avisa os outros membros online que algo mudou (comentário, reação, nota)
    ping() { try { this._presence?.send({ type: "broadcast", event: "mudou", payload: {} }); } catch {} },
    onPing(cb) { this._onPing = cb; },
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
