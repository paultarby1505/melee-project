-- Évaluations : taille (cm) et poids (kg) du joueur,
-- et axes de travail prioritaires de chaque évaluation.

alter table public.players
  add column if not exists height_cm numeric,
  add column if not exists weight_kg numeric;

alter table public.evaluations
  add column if not exists priorities text[] not null default '{}';
