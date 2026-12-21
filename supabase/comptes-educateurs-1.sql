-- =====================================================================
-- Comptes éducateurs, droits par section et avis d'évaluation (Mêlée)
-- ÉTAPE 1 / 2 : ajouts sans rien casser.
--
-- À exécuter AVANT de mettre en ligne la nouvelle version du site.
-- L'ancienne version continue de fonctionner après ce script.
-- Peut être relancé sans risque.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Comptes : lien avec Supabase Auth, rôle éducateur, droits par section
-- ---------------------------------------------------------------------

alter table public.users
  add column if not exists auth_id uuid unique
    references auth.users (id) on delete set null,
  -- { "evaluations": { "view": true, "create": true, "edit": false, "delete": false }, ... }
  add column if not exists permissions jsonb not null default '{}'::jsonb;

alter table public.users alter column password_hash drop not null;

alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check
  check (role in ('admin', 'membre', 'educateur'));

-- ---------------------------------------------------------------------
-- Évaluations : avis des éducateurs et avis global
-- ---------------------------------------------------------------------

alter table public.evaluations
  -- evaluation : évaluation officielle ; avis : avis d'un éducateur
  add column if not exists kind text not null default 'evaluation'
    check (kind in ('evaluation', 'avis')),
  -- pour un avis : en_attente puis integre une fois l'avis global validé
  add column if not exists status text not null default 'en_attente'
    check (status in ('en_attente', 'integre')),
  add column if not exists author_id uuid
    references auth.users (id) on delete set null,
  -- pour une évaluation officielle : les avis qui ont servi à la composer
  add column if not exists source_ids text[] not null default '{}',
  add column if not exists validated_by text,
  add column if not exists validated_at timestamptz;

create index if not exists evaluations_player_idx
  on public.evaluations (player_id, kind);

-- ---------------------------------------------------------------------
-- Fonctions utilisées par les règles d'accès
-- ---------------------------------------------------------------------

create or replace function public.melee_role()
returns text
language sql stable security definer set search_path = ''
as $$
  select u.role from public.users u where u.auth_id = auth.uid()
$$;

create or replace function public.melee_is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.melee_role() = 'admin', false)
$$;

-- Vrai si le compte connecté est un compte Mêlée (quel que soit le rôle).
create or replace function public.melee_is_member()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.melee_role() is not null
$$;

-- p_action : view | create | edit | delete
-- Admin et membre : accès complet (comme aujourd'hui).
-- Éducateur : uniquement ce qui est coché pour lui.
create or replace function public.melee_can(p_section text, p_action text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select case
      when u.role in ('admin', 'membre') then true
      when u.role = 'educateur' then
        coalesce((u.permissions -> p_section ->> p_action)::boolean, false)
      else false
    end
    from public.users u
    where u.auth_id = auth.uid()
  ), false)
$$;

create or replace function public.melee_touch_presence()
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.users set last_seen = now() where auth_id = auth.uid()
$$;

-- L'écran de connexion doit savoir s'il faut créer le premier compte,
-- sans pouvoir lire la table des comptes.
create or replace function public.melee_needs_bootstrap()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.users)
$$;

revoke all on function public.melee_role() from public, anon;
revoke all on function public.melee_is_admin() from public, anon;
revoke all on function public.melee_is_member() from public, anon;
revoke all on function public.melee_can(text, text) from public, anon;
revoke all on function public.melee_touch_presence() from public, anon;
grant execute on function public.melee_role() to authenticated;
grant execute on function public.melee_is_admin() to authenticated;
grant execute on function public.melee_is_member() to authenticated;
grant execute on function public.melee_can(text, text) to authenticated;
grant execute on function public.melee_touch_presence() to authenticated;
grant execute on function public.melee_needs_bootstrap() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Règles d'accès pour les comptes connectés (authenticated).
-- Les anciennes règles « anon » restent en place jusqu'à l'étape 2.
-- ---------------------------------------------------------------------

do $$
declare
  m record;
begin
  for m in
    select * from (values
      ('projects', 'projects'),
      ('tasks', 'projects'),
      ('task_comments', 'projects'),
      ('workflow_boards', 'projects'),
      ('workflow_nodes', 'projects'),
      ('workflow_edges', 'projects'),
      ('events', 'planning'),
      ('planning_weeks', 'gestion-planning'),
      ('planning_entries', 'gestion-planning'),
      ('transactions', 'finance'),
      ('minibus_trips', 'minibus'),
      ('minibus_vehicles', 'minibus'),
      ('fuel_settings', 'minibus'),
      ('fuel_history', 'minibus'),
      ('players', 'evaluations'),
      ('edr_categories', 'seances'),
      ('edr_sessions', 'seances'),
      ('edr_exercises', 'seances'),
      ('schools', 'cycles'),
      ('school_classes', 'cycles'),
      ('school_sessions', 'cycles'),
      ('school_exercises', 'cycles')
    ) as t(tbl, section)
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', m.tbl);
    execute format('drop policy if exists "melee select" on public.%I', m.tbl);
    execute format('drop policy if exists "melee insert" on public.%I', m.tbl);
    execute format('drop policy if exists "melee update" on public.%I', m.tbl);
    execute format('drop policy if exists "melee delete" on public.%I', m.tbl);
    execute format(
      'create policy "melee select" on public.%I for select to authenticated using (public.melee_can(%L, ''view''))',
      m.tbl, m.section);
    execute format(
      'create policy "melee insert" on public.%I for insert to authenticated with check (public.melee_can(%L, ''create''))',
      m.tbl, m.section);
    execute format(
      'create policy "melee update" on public.%I for update to authenticated using (public.melee_can(%L, ''edit'')) with check (public.melee_can(%L, ''edit''))',
      m.tbl, m.section, m.section);
    execute format(
      'create policy "melee delete" on public.%I for delete to authenticated using (public.melee_can(%L, ''delete''))',
      m.tbl, m.section);
  end loop;
end $$;

-- Documents et dossiers : utilisés par Documents, mais aussi par la
-- gestion du planning (PDF des semaines) et la finance (justificatifs).
do $$
declare
  t text;
begin
  foreach t in array array['documents', 'doc_folders'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "melee select" on public.%I', t);
    execute format('drop policy if exists "melee insert" on public.%I', t);
    execute format('drop policy if exists "melee update" on public.%I', t);
    execute format('drop policy if exists "melee delete" on public.%I', t);
    execute format($p$
      create policy "melee select" on public.%I for select to authenticated
      using (public.melee_can('docs', 'view')
          or public.melee_can('gestion-planning', 'view')
          or public.melee_can('finance', 'view'))$p$, t);
    execute format($p$
      create policy "melee insert" on public.%I for insert to authenticated
      with check (public.melee_can('docs', 'create')
          or public.melee_can('gestion-planning', 'create')
          or public.melee_can('gestion-planning', 'edit')
          or public.melee_can('finance', 'create')
          or public.melee_can('finance', 'edit'))$p$, t);
    execute format($p$
      create policy "melee update" on public.%I for update to authenticated
      using (public.melee_can('docs', 'edit')
          or public.melee_can('gestion-planning', 'edit'))
      with check (public.melee_can('docs', 'edit')
          or public.melee_can('gestion-planning', 'edit'))$p$, t);
    execute format($p$
      create policy "melee delete" on public.%I for delete to authenticated
      using (public.melee_can('docs', 'delete')
          or public.melee_can('gestion-planning', 'delete')
          or public.melee_can('finance', 'delete'))$p$, t);
  end loop;
end $$;

-- Évaluations :
-- - admin / membre : tout, selon les droits de la section ;
-- - éducateur : voit les évaluations officielles et SES propres avis
--   (pas ceux des autres, pour que chaque avis reste indépendant),
--   ne peut créer que des avis à son nom, et ne peut modifier ou
--   supprimer que ses avis pas encore intégrés.
grant select, insert, update, delete on public.evaluations to authenticated;
drop policy if exists "melee select" on public.evaluations;
drop policy if exists "melee insert" on public.evaluations;
drop policy if exists "melee update" on public.evaluations;
drop policy if exists "melee delete" on public.evaluations;

create policy "melee select" on public.evaluations
  for select to authenticated
  using (
    public.melee_can('evaluations', 'view')
    and (
      public.melee_role() in ('admin', 'membre')
      or kind = 'evaluation'
      or author_id = (select auth.uid())
    )
  );

create policy "melee insert" on public.evaluations
  for insert to authenticated
  with check (
    public.melee_can('evaluations', 'create')
    and (
      public.melee_role() in ('admin', 'membre')
      or (kind = 'avis' and status = 'en_attente'
          and author_id = (select auth.uid()))
    )
  );

create policy "melee update" on public.evaluations
  for update to authenticated
  using (
    public.melee_role() in ('admin', 'membre')
      and public.melee_can('evaluations', 'edit')
    or (public.melee_can('evaluations', 'edit')
        and kind = 'avis' and status = 'en_attente'
        and author_id = (select auth.uid()))
  )
  with check (
    public.melee_role() in ('admin', 'membre')
      and public.melee_can('evaluations', 'edit')
    or (kind = 'avis' and status = 'en_attente'
        and author_id = (select auth.uid()))
  );

create policy "melee delete" on public.evaluations
  for delete to authenticated
  using (
    public.melee_role() in ('admin', 'membre')
      and public.melee_can('evaluations', 'delete')
    or (public.melee_can('evaluations', 'delete')
        and kind = 'avis' and status = 'en_attente'
        and author_id = (select auth.uid()))
  );

-- Messages (discussion) : tous les comptes Mêlée.
grant select, insert on public.messages to authenticated;
drop policy if exists "melee select" on public.messages;
drop policy if exists "melee insert" on public.messages;
create policy "melee select" on public.messages
  for select to authenticated using (public.melee_is_member());
create policy "melee insert" on public.messages
  for insert to authenticated with check (public.melee_is_member());

-- Comptes : lecture par tous les comptes Mêlée (sans le hash du mot de
-- passe, voir étape 2), modification du rôle et des droits par un admin.
-- Création, suppression et mots de passe passent par la fonction
-- melee-account (clé de service, jamais dans le navigateur).
drop policy if exists "melee select" on public.users;
drop policy if exists "melee update" on public.users;
create policy "melee select" on public.users
  for select to authenticated using (public.melee_is_member());
create policy "melee update" on public.users
  for update to authenticated
  using (public.melee_is_admin()) with check (public.melee_is_admin());

-- Fichiers (bucket documents) pour les comptes connectés.
drop policy if exists "melee select documents bucket" on storage.objects;
drop policy if exists "melee insert documents bucket" on storage.objects;
drop policy if exists "melee delete documents bucket" on storage.objects;
create policy "melee select documents bucket" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and public.melee_is_member());
create policy "melee insert documents bucket" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (
    public.melee_can('docs', 'create')
    or public.melee_can('gestion-planning', 'create')
    or public.melee_can('gestion-planning', 'edit')
    or public.melee_can('finance', 'create')
    or public.melee_can('finance', 'edit')));
create policy "melee delete documents bucket" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (
    public.melee_can('docs', 'delete')
    or public.melee_can('gestion-planning', 'delete')
    or public.melee_can('gestion-planning', 'edit')
    or public.melee_can('finance', 'delete')));

-- Prix du gazole : appel possible par les comptes connectés.
grant execute on function public.refresh_fuel_price() to authenticated;
grant execute on function public.search_fuel_stations(text, double precision, double precision, int) to authenticated;
