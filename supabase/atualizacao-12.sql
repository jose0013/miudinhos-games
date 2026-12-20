-- Atualização 12: títulos no perfil e avisos de conquistas no feed.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
