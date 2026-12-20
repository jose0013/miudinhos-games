-- Atualização 3: notas por categoria, datas, "quero comprar" e perfil personalizado.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table entries add column if not exists rating_story numeric(3,1) check (rating_story between 0 and 10);
alter table entries add column if not exists rating_gameplay numeric(3,1) check (rating_gameplay between 0 and 10);
alter table entries add column if not exists rating_graphics numeric(3,1) check (rating_graphics between 0 and 10);
alter table entries add column if not exists started_on date;
alter table entries add column if not exists finished_on date;

alter table entries drop constraint if exists entries_status_check;
alter table entries add constraint entries_status_check
  check (status in ('jogando', 'zerado', 'largado', 'quero', 'comprar'));

alter table members add column if not exists banner_game uuid references games(id) on delete set null;
alter table members add column if not exists platforms text;
alter table members add column if not exists steam_id text;
