-- Banco de dados do site do grupo.
-- Cole TUDO isto no Supabase: menu "SQL Editor" → "New query" → "Run".
--
-- ⚠️ ANTES de rodar, troque o código de convite no final do arquivo
--    (procure por TROQUE-ESTE-CODIGO). Troque só no Supabase: não salve
--    o código verdadeiro neste arquivo, porque ele fica público no GitHub.

-- 1) Configurações do grupo (o código de convite fica aqui, invisível pelo site)
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  invite_code text not null
);

-- 2) Perfis dos membros. Quem tem perfil aqui é do grupo.
create table if not exists members (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (length(name) between 1 and 30),
  emoji text not null default '🎮',
  color text not null default '#8b5cf6',
  bio text check (length(bio) <= 300),
  platforms text,
  steam_id text,
  created_at timestamptz not null default now()
);

-- 3) Jogos
create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 100),
  platform text,
  genre text,
  cover_url text,
  rawg_id int,
  slug text,
  released date,
  metacritic int,
  playtime int,
  description text,
  developers text,
  background_url text,
  screenshots jsonb not null default '[]',
  stores jsonb not null default '[]',
  created_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table members add column if not exists banner_game uuid references games(id) on delete set null;

-- 4) Avaliação de cada pessoa em cada jogo (nota, status, horas, review)
create table if not exists entries (
  game_id uuid not null references games(id) on delete cascade,
  user_id uuid not null references members(id) on delete cascade,
  rating numeric(3,1) check (rating between 0 and 10),
  rating_story numeric(3,1) check (rating_story between 0 and 10),
  rating_gameplay numeric(3,1) check (rating_gameplay between 0 and 10),
  rating_graphics numeric(3,1) check (rating_graphics between 0 and 10),
  rating_immersion numeric(3,1) check (rating_immersion between 0 and 10),
  rating_content numeric(3,1) check (rating_content between 0 and 10),
  rating_experience numeric(3,1) check (rating_experience between 0 and 10),
  started_on date,
  finished_on date,
  status text constraint entries_status_check check (status in ('jogando', 'zerado', 'pausado', 'largado', 'quero', 'comprar')),
  hours numeric check (hours >= 0),
  review text check (length(review) <= 2000),
  favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (game_id, user_id)
);

-- 5) Comentários
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  user_id uuid not null references members(id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create unique index if not exists games_rawg_id_key on games (rawg_id) where rawg_id is not null;

-- A pessoa logada é do grupo?
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where id = auth.uid());
$$;

-- Entrar no grupo com o código de convite (usado no primeiro acesso)
-- só as tentativas erradas; sem regras de acesso, ninguém lê nem apaga pelo site
create table if not exists join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
alter table join_attempts enable row level security;
revoke all on join_attempts from public, anon, authenticated;

create or replace function public.join_group(code text, display_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  colors text[] := array['#8b5cf6','#06b6d4','#f43f5e','#f59e0b','#22c55e','#ec4899','#3b82f6','#a3e635'];
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro';
  end if;
  if exists (select 1 from members where id = auth.uid()) then
    return true;
  end if;
  -- uma tentativa por vez: várias ao mesmo tempo não furam o limite
  perform pg_advisory_xact_lock(hashtext('join_group'));
  delete from join_attempts where created_at < now() - interval '1 day';
  if (select count(*) from join_attempts where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Muitas tentativas. Espere 1 hora e confira o código com o grupo.';
  end if;
  if (select count(*) from join_attempts) >= 50 then
    raise exception 'Muitas tentativas de entrada hoje. Tente amanhã ou fale com quem te convidou.';
  end if;
  if not exists (select 1 from settings where lower(trim(invite_code)) = lower(trim(code))) then
    insert into join_attempts (user_id) values (auth.uid());
    return false;
  end if;
  delete from join_attempts where user_id = auth.uid();
  insert into members (id, name, color)
  values (
    auth.uid(),
    coalesce(nullif(left(trim(display_name), 30), ''), 'Jogador'),
    colors[1 + floor(random() * array_length(colors, 1))::int]
  );
  return true;
end;
$$;

revoke execute on function public.join_group(text, text) from public, anon;

-- Permissões: só quem está logado usa as tabelas (as regras abaixo decidem o quê)
grant usage on schema public to authenticated;
grant select, insert, update, delete on members, games, entries, comments to authenticated;
grant execute on function public.is_member() to authenticated;
grant execute on function public.join_group(text, text) to authenticated;

-- Segurança: só membros leem; cada um só mexe no que é seu.
alter table settings enable row level security;  -- sem regras: ninguém lê o código pelo site
alter table members  enable row level security;
alter table games    enable row level security;
alter table entries  enable row level security;
alter table comments enable row level security;

drop policy if exists "membros leem membros" on members;
create policy "membros leem membros" on members for select using (is_member());
drop policy if exists "editar o próprio perfil" on members;
create policy "editar o próprio perfil" on members for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "sair do grupo" on members;
create policy "sair do grupo" on members for delete using (id = auth.uid());

drop policy if exists "membros leem jogos" on games;
create policy "membros leem jogos" on games for select using (is_member());
drop policy if exists "membros adicionam jogos" on games;
create policy "membros adicionam jogos" on games for insert with check (is_member() and created_by = auth.uid());
drop policy if exists "membros editam jogos" on games;
create policy "membros editam jogos" on games for update using (is_member()) with check (is_member());
drop policy if exists "quem criou exclui" on games;
create policy "quem criou exclui" on games for delete using (is_member() and created_by = auth.uid());

drop policy if exists "membros leem notas" on entries;
create policy "membros leem notas" on entries for select using (is_member());
drop policy if exists "dar a própria nota" on entries;
create policy "dar a própria nota" on entries for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "editar a própria nota" on entries;
create policy "editar a própria nota" on entries for update using (is_member() and user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "apagar a própria nota" on entries;
create policy "apagar a própria nota" on entries for delete using (is_member() and user_id = auth.uid());

drop policy if exists "membros leem comentários" on comments;
create policy "membros leem comentários" on comments for select using (is_member());
drop policy if exists "comentar" on comments;
create policy "comentar" on comments for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "apagar o próprio comentário" on comments;
create policy "apagar o próprio comentário" on comments for delete using (is_member() and user_id = auth.uid());

-- Integração com a Steam
alter table games add column if not exists steam_appid int;
-- jogos que já têm capa da Steam ganham o número da Steam automaticamente
update games set steam_appid = substring(cover_url from '/apps/([0-9]+)/')::int
  where steam_appid is null and cover_url ~ '/apps/[0-9]+/';

create table if not exists steam_library (
  user_id uuid not null references members(id) on delete cascade,
  appid int not null,
  name text not null,
  playtime int not null default 0,   -- minutos jogados
  last_played timestamptz,
  primary key (user_id, appid)
);

alter table steam_library enable row level security;
grant select, insert, update, delete on steam_library to authenticated;

drop policy if exists "membros leem bibliotecas" on steam_library;
create policy "membros leem bibliotecas" on steam_library for select using (is_member());
drop policy if exists "importar a própria biblioteca" on steam_library;
create policy "importar a própria biblioteca" on steam_library for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "atualizar a própria biblioteca" on steam_library;
create policy "atualizar a própria biblioteca" on steam_library for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "apagar a própria biblioteca" on steam_library;
create policy "apagar a própria biblioteca" on steam_library for delete using (user_id = auth.uid());

-- Curtidas e comentários no feed
-- curtidas nas atividades (cada atividade é a avaliação de uma pessoa num jogo)
create table if not exists entry_likes (
  game_id uuid not null,
  entry_user uuid not null,
  user_id uuid not null references members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (game_id, entry_user, user_id),
  foreign key (game_id, entry_user) references entries(game_id, user_id) on delete cascade
);

-- comentários nas atividades do feed
create table if not exists entry_comments (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  entry_user uuid not null,
  user_id uuid not null references members(id) on delete cascade,
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  foreign key (game_id, entry_user) references entries(game_id, user_id) on delete cascade
);

alter table entry_likes enable row level security;
alter table entry_comments enable row level security;
grant select, insert, delete on entry_likes, entry_comments to authenticated;

drop policy if exists "membros leem curtidas" on entry_likes;
create policy "membros leem curtidas" on entry_likes for select using (is_member());
drop policy if exists "curtir" on entry_likes;
create policy "curtir" on entry_likes for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "descurtir" on entry_likes;
create policy "descurtir" on entry_likes for delete using (user_id = auth.uid());

drop policy if exists "membros leem comentários do feed" on entry_comments;
create policy "membros leem comentários do feed" on entry_comments for select using (is_member());
drop policy if exists "comentar no feed" on entry_comments;
create policy "comentar no feed" on entry_comments for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "apagar meu comentário do feed" on entry_comments;
create policy "apagar meu comentário do feed" on entry_comments for delete using (user_id = auth.uid());

-- Foto, capa e meta anual
alter table members add column if not exists avatar_url text;
alter table members add column if not exists cover_url text;
alter table members add column if not exists year_goal int not null default 12;

-- limites de tamanho (a foto e a capa são guardadas já reduzidas pelo site)
alter table members drop constraint if exists members_avatar_size;
alter table members add constraint members_avatar_size check (avatar_url is null or length(avatar_url) <= 150000);
alter table members drop constraint if exists members_cover_size;
alter table members add constraint members_cover_size check (cover_url is null or length(cover_url) <= 250000);
alter table members drop constraint if exists members_goal_range;
alter table members add constraint members_goal_range check (year_goal between 1 and 365);

-- Reações com emoji
create table if not exists entry_reactions (
  game_id uuid not null,
  entry_user uuid not null,
  user_id uuid not null references members(id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '❤️', '👍', '😮', '😂')),
  created_at timestamptz not null default now(),
  primary key (game_id, entry_user, user_id, emoji),
  foreign key (game_id, entry_user) references entries(game_id, user_id) on delete cascade
);
alter table entry_reactions enable row level security;
grant select, insert, delete on entry_reactions to authenticated;
drop policy if exists "membros leem reações" on entry_reactions;
create policy "membros leem reações" on entry_reactions for select using (is_member());
drop policy if exists "reagir" on entry_reactions;
create policy "reagir" on entry_reactions for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "tirar reação" on entry_reactions;
create policy "tirar reação" on entry_reactions for delete using (user_id = auth.uid());

-- as curtidas antigas viram reações ❤️
insert into entry_reactions (game_id, entry_user, user_id, emoji, created_at)
  select game_id, entry_user, user_id, '❤️', created_at from entry_likes
  on conflict do nothing;

-- 6) O código de convite do grupo. TROQUE antes de rodar!
insert into settings (id, invite_code) values (1, 'TROQUE-ESTE-CODIGO')
on conflict (id) do update set invite_code = excluded.invite_code;

-- Para trocar o código depois, rode só esta linha (com o código novo):
-- update settings set invite_code = 'codigo-novo';
-- Top 4 jogos favoritos fixos no perfil
alter table members add column if not exists top_games jsonb not null default '[]'::jsonb;

-- onde a pessoa jogou e se a review tem spoiler
alter table entries add column if not exists platform text check (char_length(platform) <= 30);
alter table entries add column if not exists review_spoiler boolean not null default false;

-- listas da galera (ex.: "Melhores coop")
create table if not exists lists (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  created_by uuid not null default auth.uid() references members(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists list_items (
  list_id uuid not null references lists(id) on delete cascade,
  game_id uuid not null references games(id) on delete cascade,
  added_by uuid not null default auth.uid() references members(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  primary key (list_id, game_id)
);
alter table lists enable row level security;
alter table list_items enable row level security;
grant select, insert, update, delete on lists, list_items to authenticated;

drop policy if exists "membros leem listas" on lists;
create policy "membros leem listas" on lists for select using (is_member());
drop policy if exists "criar lista" on lists;
create policy "criar lista" on lists for insert with check (is_member() and created_by = auth.uid());
drop policy if exists "editar a própria lista" on lists;
create policy "editar a própria lista" on lists for update using (is_member() and created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "apagar a própria lista" on lists;
create policy "apagar a própria lista" on lists for delete using (is_member() and created_by = auth.uid());

-- qualquer membro coloca jogos em qualquer lista; tira quem colocou ou o dono da lista
drop policy if exists "membros leem itens" on list_items;
create policy "membros leem itens" on list_items for select using (is_member());
drop policy if exists "colocar jogo na lista" on list_items;
create policy "colocar jogo na lista" on list_items for insert with check (is_member() and added_by = auth.uid());
drop policy if exists "tirar jogo da lista" on list_items;
create policy "tirar jogo da lista" on list_items for delete using (
  is_member() and (added_by = auth.uid() or exists (select 1 from lists l where l.id = list_id and l.created_by = auth.uid())));

-- platina na avaliação (marcada à mão ou sozinha pela Steam)
alter table entries add column if not exists platinum boolean not null default false;
alter table entries add column if not exists platinum_on date;
alter table entries add column if not exists platinum_difficulty smallint check (platinum_difficulty between 1 and 5);
alter table entries add column if not exists platinum_tip text check (char_length(platinum_tip) <= 300);

-- progresso de conquistas da Steam de cada pessoa
create table if not exists steam_achievements (
  user_id uuid not null default auth.uid() references members(id) on delete cascade,
  appid int not null,
  unlocked int not null default 0,
  total int not null default 0,
  last_unlock timestamptz,
  rarest_name text,
  rarest_pct numeric(5,2),
  half_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, appid)
);
alter table steam_achievements enable row level security;
grant select, insert, update, delete on steam_achievements to authenticated;
drop policy if exists "membros leem conquistas" on steam_achievements;
create policy "membros leem conquistas" on steam_achievements for select using (is_member());
drop policy if exists "salvar as próprias conquistas" on steam_achievements;
create policy "salvar as próprias conquistas" on steam_achievements for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "atualizar as próprias conquistas" on steam_achievements;
create policy "atualizar as próprias conquistas" on steam_achievements for update using (is_member() and user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "apagar as próprias conquistas" on steam_achievements;
create policy "apagar as próprias conquistas" on steam_achievements for delete using (is_member() and user_id = auth.uid());

-- título em destaque e até 3 tags escolhidas no perfil
alter table members add column if not exists featured_title text check (char_length(featured_title) <= 60);
alter table members add column if not exists title_tags jsonb not null default '[]'::jsonb;

-- acontecimentos que aparecem no feed: conquista desbloqueada, coroa tomada,
-- desafio do mês completo, linha do bingo
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references members(id) on delete cascade,
  kind text not null check (kind in ('achievement', 'crown', 'monthly', 'bingo')),
  key text not null check (char_length(key) <= 120),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create unique index if not exists events_once on events (user_id, kind, key);
alter table events enable row level security;
grant select, insert, delete on events to authenticated;
drop policy if exists "membros leem eventos" on events;
create policy "membros leem eventos" on events for select using (is_member());
drop policy if exists "registrar os próprios eventos" on events;
create policy "registrar os próprios eventos" on events for insert with check (is_member() and user_id = auth.uid());
drop policy if exists "apagar os próprios eventos" on events;
create policy "apagar os próprios eventos" on events for delete using (is_member() and user_id = auth.uid());

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references members(id) on delete cascade,
  scope text not null check (scope in ('pessoal', 'grupo')),
  kind text not null check (kind in ('zerar', 'avaliar', 'platinar', 'reviews', 'genero', 'jogo')),
  mode text not null default 'cada' check (mode in ('cada', 'juntos')),
  target int not null check (target between 1 and 1000),
  genre text check (char_length(genre) <= 40),
  game_id uuid references games(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  note text not null default '' check (char_length(note) <= 300),
  start_on date not null default current_date,
  end_on date not null,
  created_at timestamptz not null default now(),
  check (end_on >= start_on)
);
create table if not exists goal_members (
  goal_id uuid not null references goals(id) on delete cascade,
  user_id uuid not null references members(id) on delete cascade,
  status text not null default 'convidado' check (status in ('convidado', 'aceito', 'recusado')),
  invited_by uuid references members(id) on delete set null,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (goal_id, user_id)
);
alter table goals enable row level security;
alter table goal_members enable row level security;
grant select, insert, update, delete on goals, goal_members to authenticated;

drop policy if exists "membros leem metas" on goals;
create policy "membros leem metas" on goals for select using (is_member());
drop policy if exists "criar meta" on goals;
create policy "criar meta" on goals for insert with check (is_member() and created_by = auth.uid());
drop policy if exists "editar a própria meta" on goals;
create policy "editar a própria meta" on goals for update using (is_member() and created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "apagar a própria meta" on goals;
create policy "apagar a própria meta" on goals for delete using (is_member() and created_by = auth.uid());

drop policy if exists "membros leem participantes" on goal_members;
create policy "membros leem participantes" on goal_members for select using (is_member());
-- quem criou a meta convida; qualquer membro pode entrar numa meta do grupo por conta própria
drop policy if exists "convidar ou entrar" on goal_members;
create policy "convidar ou entrar" on goal_members for insert with check (is_member() and (
  user_id = auth.uid() or exists (select 1 from goals g where g.id = goal_id and g.created_by = auth.uid())));
-- cada um responde o próprio convite
drop policy if exists "responder convite" on goal_members;
create policy "responder convite" on goal_members for update using (is_member() and user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "sair ou tirar da meta" on goal_members;
create policy "sair ou tirar da meta" on goal_members for delete using (is_member() and (
  user_id = auth.uid() or exists (select 1 from goals g where g.id = goal_id and g.created_by = auth.uid())));

-- meta cumprida também aparece no feed
alter table events drop constraint if exists events_kind_check;
alter table events add constraint events_kind_check check (kind in ('achievement', 'crown', 'monthly', 'bingo', 'goal'));


-- Atualização 14: novos tipos de meta (começar jogos, comentar, listas e meta livre)
-- e o progresso marcado à mão na meta livre.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table goals drop constraint if exists goals_kind_check;
alter table goals add constraint goals_kind_check check (kind in ('zerar', 'avaliar', 'platinar', 'reviews', 'genero', 'jogo', 'comecar', 'comentar', 'listas', 'livre'));

-- na meta livre, cada participante marca o próprio progresso (só a própria linha: regra "responder convite")
alter table goal_members add column if not exists progress int not null default 0;
alter table goal_members drop constraint if exists goal_members_progress_check;
alter table goal_members add constraint goal_members_progress_check check (progress between 0 and 100000);

-- lista de desejos da Steam já trazida para o site (números dos jogos, na ordem da Steam)
alter table members add column if not exists steam_wish jsonb;
alter table members drop constraint if exists members_steam_wish_size;
alter table members add constraint members_steam_wish_size check (steam_wish is null or (jsonb_typeof(steam_wish) = 'array' and length(steam_wish::text) <= 60000));

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
