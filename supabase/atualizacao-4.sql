-- Atualização 4: integração com a Steam (biblioteca importada e preços).
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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
