-- Évaluations : taille (cm) et poids (kg) du joueur.

alter table public.players
  add column if not exists height_cm numeric,
  add column if not exists weight_kg numeric;
