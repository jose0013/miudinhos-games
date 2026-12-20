-- Atualização 6: foto de perfil, capa e meta anual de cada membro.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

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
