-- Évaluations : postes joués (plusieurs possibles) et âge en texte libre.
-- Sans risque pour les données existantes : les âges déjà saisis (12, 9…)
-- sont conservés tels quels, en texte.

alter table public.players
  add column if not exists positions text[] not null default '{}';

alter table public.players
  alter column age type text using age::text;
