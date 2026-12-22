-- Atualização 15: limite de tentativas no código de convite.
-- Cada conta pode errar 5 vezes por hora, e o site todo, 50 vezes por dia.
-- Rode no Supabase (SQL Editor → Run). Pode rodar mais de uma vez.
-- Não muda o código de convite nem mexe em quem já é do grupo.

-- só as tentativas erradas; sem regras de acesso, ninguém lê nem apaga pelo site
create table if not exists join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
alter table join_attempts enable row level security;
revoke all on join_attempts from public, anon, authenticated;

create or replace function public.join_group(code text, display_name text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  colors text[] := array['#8b5cf6','#06b6d4','#f43f5e','#f59e0b','#22c55e','#ec4899','#3b82f6','#a3e635'];
begin
  if auth.uid() is null then
    raise exception 'Faça login primeiro';
  end if;
  if exists (select 1 from members where id = auth.uid()) then
    return true;
  end if;
  -- uma tentativa por vez: várias ao mesmo tempo não furam o limite
  perform pg_advisory_xact_lock(hashtext('join_group'));
  delete from join_attempts where created_at < now() - interval '1 day';
  if (select count(*) from join_attempts where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Muitas tentativas. Espere 1 hora e confira o código com o grupo.';
  end if;
  if (select count(*) from join_attempts) >= 50 then
    raise exception 'Muitas tentativas de entrada hoje. Tente amanhã ou fale com quem te convidou.';
  end if;
  if not exists (select 1 from settings where lower(trim(invite_code)) = lower(trim(code))) then
    insert into join_attempts (user_id) values (auth.uid());
    return false;
  end if;
  delete from join_attempts where user_id = auth.uid();
  insert into members (id, name, color)
  values (
    auth.uid(),
    coalesce(nullif(left(trim(display_name), 30), ''), 'Jogador'),
    colors[1 + floor(random() * array_length(colors, 1))::int]
  );
  return true;
end;
$$;

revoke execute on function public.join_group(text, text) from public, anon;
grant execute on function public.join_group(text, text) to authenticated;

-- avisa a API do Supabase sobre as mudanças
notify pgrst, 'reload schema';
