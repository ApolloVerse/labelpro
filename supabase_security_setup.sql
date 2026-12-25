-- ============================================================================
-- APOLLO — Migração de Segurança (Supabase Auth + RLS)
-- Administrador único: linobotelho2020@gmail.com
--
-- COMO EXECUTAR:
-- 1. Primeiro, crie o usuário linobotelho2020@gmail.com em:
--    Supabase Dashboard → Authentication → Users → Add user (marque "Auto Confirm User")
-- 2. Depois, cole este arquivo inteiro em:
--    Supabase Dashboard → SQL Editor → New query → Run
-- 3. Por fim, avise no chat para fazermos o deploy da nova versão do app.
-- ============================================================================

begin;

-- 1. Tabela privada para observações / comentários dos produtos
create table if not exists public.product_observations (
  product_id uuid primary key references public.products(id) on delete cascade,
  observations jsonb not null default '[]'::jsonb,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 2. Tabela privada para histórico da aba Faca
create table if not exists public.knife_history (
  id uuid primary key,
  records jsonb not null default '[]'::jsonb,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 3. Migrar observações/comentários reais (exceto SYS_METADATA) para product_observations
insert into public.product_observations (product_id, observations, updated_at)
select
  p.id,
  coalesce(
    (
      select jsonb_agg(elem)
      from jsonb_array_elements(coalesce(p.observations, '[]'::jsonb)) as elem
      where coalesce(elem->>'id', '') <> 'SYS_METADATA'
    ),
    '[]'::jsonb
  ) as observations,
  (extract(epoch from now()) * 1000)::bigint
from public.products p
where p.id <> '00000000-0000-0000-0000-00000000faca'
on conflict (product_id) do update
set
  observations = excluded.observations,
  updated_at = excluded.updated_at;

-- 4. Migrar histórico da aba Faca para knife_history
insert into public.knife_history (id, records, updated_at)
select
  '00000000-0000-0000-0000-00000000faca'::uuid,
  coalesce(
    (
      select (elem->>'text')::jsonb
      from jsonb_array_elements(coalesce(p.observations, '[]'::jsonb)) as elem
      where elem->>'id' = 'KNIFE_HISTORY'
      limit 1
    ),
    '[]'::jsonb
  ),
  (extract(epoch from now()) * 1000)::bigint
from public.products p
where p.id = '00000000-0000-0000-0000-00000000faca'
on conflict (id) do update
set
  records = excluded.records,
  updated_at = excluded.updated_at;

-- 5. Garantir que exista o registro inicial na knife_history mesmo se vazio
insert into public.knife_history (id, records, updated_at)
values ('00000000-0000-0000-0000-00000000faca'::uuid, '[]'::jsonb, (extract(epoch from now()) * 1000)::bigint)
on conflict (id) do nothing;

-- 6. Limpar comentários privados de public.products (mantém apenas SYS_METADATA público)
update public.products p
set observations = coalesce(
  (
    select jsonb_agg(elem)
    from jsonb_array_elements(coalesce(p.observations, '[]'::jsonb)) as elem
    where elem->>'id' = 'SYS_METADATA'
  ),
  '[]'::jsonb
)
where p.id <> '00000000-0000-0000-0000-00000000faca';

-- 7. Remover linha antiga do histórico de facas de public.products
delete from public.products
where id = '00000000-0000-0000-0000-00000000faca';

-- 8. Ativar RLS em todas as tabelas
alter table public.products enable row level security;
alter table public.product_observations enable row level security;
alter table public.knife_history enable row level security;

-- 9. Limpar políticas antigas abertas em public.products (se existirem)
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'products'
  loop
    execute format('drop policy if exists %I on public.products', pol.policyname);
  end loop;
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'product_observations'
  loop
    execute format('drop policy if exists %I on public.product_observations', pol.policyname);
  end loop;
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'knife_history'
  loop
    execute format('drop policy if exists %I on public.knife_history', pol.policyname);
  end loop;
end $$;

-- 10. Políticas de public.products
-- Leitura pública (apenas dados básicos + SYS_METADATA; SEM comentários)
create policy "products_public_read"
  on public.products for select
  using (true);

-- Escrita apenas para o admin autenticado
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com');

create policy "products_admin_update"
  on public.products for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com');

create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com');

-- 11. Políticas de public.product_observations (100% PRIVADO)
create policy "observations_admin_all"
  on public.product_observations for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com');

-- 12. Políticas de public.knife_history (100% PRIVADO)
create policy "knife_admin_all"
  on public.knife_history for all
  to authenticated
  using ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com');

-- 13. Storage (bucket product-images): leitura pública, upload/exclusão apenas admin
do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname ilike '%product%'
  loop
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;
end $$;

create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "product_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com'
  );

create policy "product_images_admin_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com'
  );

create policy "product_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (auth.jwt() ->> 'email') = 'linobotelho2020@gmail.com'
  );

-- 14. Habilitar Realtime nas novas tabelas privadas
alter publication supabase_realtime add table public.product_observations;
alter publication supabase_realtime add table public.knife_history;

commit;

-- Verificação rápida após executar:
select
  (select count(*) from public.products) as produtos_publicos,
  (select count(*) from public.product_observations) as registros_comentarios_privados,
  (select jsonb_array_length(records) from public.knife_history where id = '00000000-0000-0000-0000-00000000faca') as registros_faca_privados;
