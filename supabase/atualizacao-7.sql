-- Atualização 7: reações com emoji no feed (🔥 ❤️ 👍 😮 😂).
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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
