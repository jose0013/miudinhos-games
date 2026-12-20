-- Atualização 5: status "Pausado", curtidas e comentários no feed.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table entries drop constraint if exists entries_status_check;
alter table entries add constraint entries_status_check
  check (status in ('jogando', 'zerado', 'pausado', 'largado', 'quero', 'comprar'));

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
