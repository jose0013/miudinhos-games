-- Atualização 2: dados dos jogos (capa, arte, fotos, lojas...), favoritos e bio.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table games add column if not exists rawg_id int;
alter table games add column if not exists slug text;
alter table games add column if not exists released date;
alter table games add column if not exists metacritic int;
alter table games add column if not exists playtime int;
alter table games add column if not exists description text;
alter table games add column if not exists developers text;
alter table games add column if not exists background_url text;
alter table games add column if not exists screenshots jsonb not null default '[]';
alter table games add column if not exists stores jsonb not null default '[]';
create unique index if not exists games_rawg_id_key on games (rawg_id) where rawg_id is not null;

alter table entries add column if not exists favorite boolean not null default false;

alter table members add column if not exists bio text check (length(bio) <= 300);
