-- Atualização 13: metas pessoais e metas do grupo com convites.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
