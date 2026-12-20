-- Atualização 14: novos tipos de meta (começar jogos, comentar, listas e meta livre)
-- e o progresso marcado à mão na meta livre.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.

alter table goals drop constraint if exists goals_kind_check;
alter table goals add constraint goals_kind_check check (kind in ('zerar', 'avaliar', 'platinar', 'reviews', 'genero', 'jogo', 'comecar', 'comentar', 'listas', 'livre'));

-- na meta livre, cada participante marca o próprio progresso (só a própria linha: regra "responder convite")
alter table goal_members add column if not exists progress int not null default 0;
alter table goal_members drop constraint if exists goal_members_progress_check;
alter table goal_members add constraint goal_members_progress_check check (progress between 0 and 100000);

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
