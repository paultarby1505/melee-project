-- =====================================================================
-- Journal des connexions (Mêlée)
--
-- Chaque connexion réussie (nouvelle session Supabase Auth) est notée
-- dans public.melee_login_log. Seul un admin peut lire ce journal.
-- Rien ne change pour la personne qui se connecte : l'écriture se fait
-- côté serveur, et une erreur ici n'empêche jamais la connexion.
--
-- À exécuter dans l'éditeur SQL de Supabase. Peut être relancé sans
-- risque.
-- =====================================================================

create table if not exists public.melee_login_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  auth_id uuid,
  username text,
  display_name text,
  role text,
  user_agent text,
  ip text,
  -- rempli quand l'alerte a été envoyée à l'admin
  notified_at timestamptz
);

create index if not exists melee_login_log_at_idx
  on public.melee_login_log (at desc);

alter table public.melee_login_log enable row level security;

drop policy if exists melee_login_log_admin_read on public.melee_login_log;
create policy melee_login_log_admin_read on public.melee_login_log
  for select to authenticated
  using (public.melee_is_admin());

revoke all on public.melee_login_log from anon, authenticated;
grant select on public.melee_login_log to authenticated;

-- ---------------------------------------------------------------------
-- Trigger sur auth.sessions : une ligne par connexion réussie.
-- (Le rafraîchissement d'une session existante ne crée pas de ligne.)
-- ---------------------------------------------------------------------

create or replace function public.melee_log_login()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  begin
    insert into public.melee_login_log
      (auth_id, username, display_name, role, user_agent, ip)
    select
      new.user_id, u.username, u.display_name, u.role,
      left(new.user_agent, 300), host(new.ip)
    from (select 1) one
    left join public.users u on u.auth_id = new.user_id;
  exception when others then
    -- Ne jamais bloquer une connexion à cause du journal.
    raise warning 'melee_log_login: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.melee_log_login() from public, anon, authenticated;

drop trigger if exists melee_log_login on auth.sessions;
create trigger melee_log_login
  after insert on auth.sessions
  for each row execute function public.melee_log_login();

-- On garde un an d'historique.
select cron.unschedule('melee-login-log-purge')
  where exists (select 1 from cron.job where jobname = 'melee-login-log-purge');
select cron.schedule(
  'melee-login-log-purge',
  '30 3 * * *',
  $$delete from public.melee_login_log where at < now() - interval '1 year'$$
);
