-- Atualização 11: platinas.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
