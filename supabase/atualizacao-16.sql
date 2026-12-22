-- Atualização 16: ligar a lista de desejos da Steam ao "Quero comprar".
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.
-- Guarda quais jogos já vieram da lista da Steam. Não muda nada do que já existe.

alter table members add column if not exists steam_wish jsonb;
alter table members drop constraint if exists members_steam_wish_size;
alter table members add constraint members_steam_wish_size check (steam_wish is null or (jsonb_typeof(steam_wish) = 'array' and length(steam_wish::text) <= 60000));

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
