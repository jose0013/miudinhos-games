-- Atualização 8: novos critérios de nota.
-- História, Diversão, Beleza visual, Imersão e Conteúdo.
-- (Diversão usa a coluna antiga de Gameplay e Beleza visual a de Gráficos,
--  então as notas que vocês já deram continuam valendo.)
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table entries add column if not exists rating_immersion numeric(3,1) check (rating_immersion between 0 and 10);
alter table entries add column if not exists rating_content numeric(3,1) check (rating_content between 0 and 10);

-- avisa a API do Supabase sobre as colunas novas
notify pgrst, 'reload schema';
