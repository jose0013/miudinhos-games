-- Atualização 9: novo critério de nota "Experiência" (bugs, desempenho, estado do jogo).
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table entries add column if not exists rating_experience numeric(3,1) check (rating_experience between 0 and 10);

-- avisa a API do Supabase sobre a coluna nova
notify pgrst, 'reload schema';
