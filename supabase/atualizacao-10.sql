-- Atualização 10: Top 4 no perfil, plataforma e spoiler nas avaliações, listas da galera.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
