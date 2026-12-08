-- APROVA AI · Etapa 5 · Estrutura do banco
-- Cole tudo no Supabase: SQL Editor > New query > Run.

-- Perfil de cada usuário (criado automaticamente no cadastro)
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  area text not null default 'Administrativa',
  cargo text not null default '',
  banca text not null default 'FGV',
  data_prova date,
  horas_dia numeric(3,1) not null default 3 check (horas_dia between 1 and 10),
  estado jsonb not null default '{}'::jsonb,   -- plano do edital, blocos marcados, último simulado
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Banco de questões. autor vazio = questão do banco público; autor preenchido = gerada pela IA para aquele usuário
create table if not exists public.questoes (
  id text primary key,
  materia text not null,
  assunto text not null,
  banca text not null,
  nivel text not null check (nivel in ('Fácil','Média','Difícil')),
  tipo text not null check (tipo in ('me','ce')),
  enunciado text not null,
  alternativas jsonb not null,
  gabarito int not null check (gabarito >= 0),
  explicacao text not null,
  origem text not null default 'banco' check (origem in ('banco','ia')),
  autor uuid references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
create index if not exists questoes_materia_idx on public.questoes (materia, assunto);
create index if not exists questoes_autor_idx on public.questoes (autor);

-- Cada resposta dada (questões avulsas e simulados)
create table if not exists public.respostas (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  questao_id text not null references public.questoes(id) on delete cascade,
  resposta int not null,
  acertou boolean not null default false,
  origem text not null default 'questoes' check (origem in ('questoes','simulado')),
  criado_em timestamptz not null default now()
);
create index if not exists respostas_user_idx on public.respostas (user_id, criado_em);

create table if not exists public.favoritos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  questao_id text not null references public.questoes(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (user_id, questao_id)
);

-- Contador diário de uso da IA
create table if not exists public.uso_ia (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  total int not null default 0,
  primary key (user_id, dia)
);

-- Segurança: cada pessoa só vê e mexe no que é dela
alter table public.perfis    enable row level security;
alter table public.questoes  enable row level security;
alter table public.respostas enable row level security;
alter table public.favoritos enable row level security;
alter table public.uso_ia    enable row level security;

drop policy if exists "perfil: ver o meu" on public.perfis;
create policy "perfil: ver o meu" on public.perfis for select to authenticated using (id = auth.uid());
drop policy if exists "perfil: alterar o meu" on public.perfis;
create policy "perfil: alterar o meu" on public.perfis for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "questoes: banco e as minhas" on public.questoes;
create policy "questoes: banco e as minhas" on public.questoes for select to authenticated using (autor is null or autor = auth.uid());

drop policy if exists "respostas: ver as minhas" on public.respostas;
create policy "respostas: ver as minhas" on public.respostas for select to authenticated using (user_id = auth.uid());
drop policy if exists "respostas: registrar as minhas" on public.respostas;
create policy "respostas: registrar as minhas" on public.respostas for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "favoritos: os meus" on public.favoritos;
create policy "favoritos: os meus" on public.favoritos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "uso_ia: ver o meu" on public.uso_ia;
create policy "uso_ia: ver o meu" on public.uso_ia for select to authenticated using (user_id = auth.uid());

-- O servidor confere o gabarito (o app não consegue marcar acerto falso)
create or replace function public.corrigir_resposta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select new.resposta = q.gabarito into new.acertou from public.questoes q where q.id = new.questao_id;
  new.acertou := coalesce(new.acertou, false);
  new.criado_em := now();
  return new;
end $$;
drop trigger if exists respostas_corrigir on public.respostas;
create trigger respostas_corrigir before insert on public.respostas
  for each row execute function public.corrigir_resposta();

-- Cria o perfil quando alguém se cadastra
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- Limite diário da IA: devolve o novo total, ou -1 se o limite acabou
create or replace function public.consumir_ia(p_user uuid, p_limite int) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  insert into public.uso_ia (user_id, dia, total)
  values (p_user, (now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (user_id, dia) do update set total = uso_ia.total + 1
    where uso_ia.total < p_limite
  returning total into v;
  return coalesce(v, -1);
end $$;

-- Devolve um uso quando a IA falha
create or replace function public.devolver_ia(p_user uuid) returns void
language sql security definer set search_path = public as $$
  update public.uso_ia set total = greatest(total - 1, 0)
  where user_id = p_user and dia = (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Só o servidor (Edge Function) pode chamar estas funções
revoke all on function public.consumir_ia(uuid, int) from public, anon, authenticated;
revoke all on function public.devolver_ia(uuid) from public, anon, authenticated;
grant execute on function public.consumir_ia(uuid, int) to service_role;
grant execute on function public.devolver_ia(uuid) to service_role;
-- APROVA AI · Permissões de acesso às tabelas
grant usage on schema public to authenticated, service_role;
grant select, update on public.perfis to authenticated;
grant select on public.questoes to authenticated;
grant select, insert on public.respostas to authenticated;
grant select, insert, delete on public.favoritos to authenticated;
grant select on public.uso_ia to authenticated;
grant usage on all sequences in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
