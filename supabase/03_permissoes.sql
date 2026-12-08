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
