-- =====================================================================
-- Refonte de l'onglet Scolaire (Mêlée)
-- Ajouts seulement : l'ancienne version du site continue de fonctionner.
-- À exécuter AVANT de mettre en ligne la nouvelle version.
-- Peut être relancé sans risque.
-- =====================================================================

-- Écoles : type, adresse, contacts, convention
alter table public.schools
  add column if not exists kind text,
  add column if not exists address text,
  add column if not exists contacts text,
  add column if not exists notes text,
  -- aucune : pas encore envoyée ; envoyee : en attente de signature ;
  -- signee : signée ; expiree : à renouveler
  add column if not exists convention_status text not null default 'aucune',
  add column if not exists convention_sent_on date,
  add column if not exists convention_signed_on date,
  add column if not exists convention_valid_until date;

alter table public.schools drop constraint if exists schools_convention_status_check;
alter table public.schools
  add constraint schools_convention_status_check
  check (convention_status in ('aucune', 'envoyee', 'signee', 'expiree'));

-- Classes : enseignant, lieu, points d'attention
alter table public.school_classes
  add column if not exists teacher text,
  add column if not exists location text,
  add column if not exists notes text;

-- Séances : thème, objectif, encadrant, bilan
alter table public.school_sessions
  add column if not exists title text,
  add column if not exists objective text,
  add column if not exists coach text,
  add column if not exists review text;

-- Exercices : durée, objectif, matériel, variante, ordre
alter table public.school_exercises
  add column if not exists duration_minutes integer,
  add column if not exists objective text,
  add column if not exists material text,
  add column if not exists variant text,
  add column if not exists position integer;

-- Documents échangés avec les écoles (convention, projet pédagogique…)
create table if not exists public.school_documents (
  id text primary key,
  school_id text not null references public.schools (id) on delete cascade,
  class_id text references public.school_classes (id) on delete set null,
  name text not null,
  kind text not null default 'autre',
  -- envoye : envoyé à l'école ; recu : reçu de l'école ; interne
  direction text not null default 'interne'
    check (direction in ('envoye', 'recu', 'interne')),
  doc_date date,
  storage_path text not null,
  mime_type text,
  size bigint,
  uploaded_by text,
  created_at timestamptz not null default now()
);

create index if not exists school_documents_school_idx
  on public.school_documents (school_id);

alter table public.school_documents enable row level security;

drop policy if exists "melee select" on public.school_documents;
create policy "melee select" on public.school_documents
  for select to authenticated using (public.melee_can('cycles', 'view'));

drop policy if exists "melee insert" on public.school_documents;
create policy "melee insert" on public.school_documents
  for insert to authenticated with check (public.melee_can('cycles', 'create'));

drop policy if exists "melee update" on public.school_documents;
create policy "melee update" on public.school_documents
  for update to authenticated
  using (public.melee_can('cycles', 'edit'))
  with check (public.melee_can('cycles', 'edit'));

drop policy if exists "melee delete" on public.school_documents;
create policy "melee delete" on public.school_documents
  for delete to authenticated using (public.melee_can('cycles', 'delete'));

-- Fichiers : rangés dans le bucket documents, sous scolaire/
drop policy if exists "melee insert scolaire files" on storage.objects;
create policy "melee insert scolaire files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and name like 'scolaire/%'
    and public.melee_can('cycles', 'create')
  );

drop policy if exists "melee delete scolaire files" on storage.objects;
create policy "melee delete scolaire files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and name like 'scolaire/%'
    and public.melee_can('cycles', 'delete')
  );
