-- =====================================================================
-- Comptes éducateurs (Mêlée) — ÉTAPE 2 / 2 : fermeture de l'accès public.
--
-- À exécuter JUSTE APRÈS la mise en ligne de la nouvelle version du
-- site (connexion via Supabase Auth). Après ce script, la clé publique
-- seule ne permet plus de lire ni de modifier les données de Mêlée.
-- Peut être relancé sans risque.
-- =====================================================================

-- Supprime toutes les anciennes règles « anon » des tables Mêlée.
do $$
declare
  t text;
  p record;
  tables text[] := array[
    'users', 'projects', 'tasks', 'task_comments', 'events', 'messages',
    'doc_folders', 'documents', 'players', 'evaluations', 'transactions',
    'workflow_boards', 'workflow_nodes', 'workflow_edges',
    'schools', 'school_classes', 'school_sessions', 'school_exercises',
    'edr_categories', 'edr_sessions', 'edr_exercises',
    'planning_weeks', 'planning_entries',
    'minibus_trips', 'minibus_vehicles', 'fuel_settings', 'fuel_history',
    'minibus_trips_backup_20261202'
  ];
begin
  foreach t in array tables loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;

    execute format('alter table public.%I enable row level security', t);

    for p in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = t
        and 'anon' = any (roles)
    loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;

    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Comptes : le hash de mot de passe n'est plus lisible par personne
-- depuis le navigateur.
revoke all on public.users from authenticated;
grant select (id, username, display_name, role, permissions, auth_id,
              created_at, last_seen)
  on public.users to authenticated;
grant update (role, permissions, display_name) on public.users to authenticated;

-- Fichiers : plus d'envoi ni de suppression sans être connecté.
-- (Le bucket reste « public » : un lien direct vers un fichier
-- continue de fonctionner, comme aujourd'hui.)
drop policy if exists "Allow anon select documents bucket" on storage.objects;
drop policy if exists "Allow anon insert documents bucket" on storage.objects;
drop policy if exists "Allow anon delete documents bucket" on storage.objects;

-- Prix du gazole : plus appelable sans être connecté.
revoke execute on function public.refresh_fuel_price() from anon;
revoke execute on function
  public.search_fuel_stations(text, double precision, double precision, int)
  from anon;
