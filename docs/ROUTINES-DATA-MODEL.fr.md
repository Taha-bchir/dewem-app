# Modèle de données des routines

Migrations : `20261216120000_create_routines.sql` (table) et `20261220100000_add_routine_equipment_and_seed.sql` (filtre d'équipement et contenu de départ). La validation est dans `packages/validators/src/routines.ts`. La version anglaise, [ROUTINES-DATA-MODEL.md](ROUTINES-DATA-MODEL.md), fait référence.

## Résumé

- `public.routines` : `title`, `description`, `level` (beginner/intermediate/advanced), `goal`, `duration_minutes` (5–240), `exercises` (jsonb, tableau ordonné de 1 à 50 exercices), `equipment` (text[], défaut `{}`), `status` (`draft`/`published`), `published_at`, colonnes d'audit.
- Exercice : `name` et `sets` obligatoires ; au moins `reps` ou `durationSeconds` ; `restSeconds` et `notes` facultatifs.
- Équipement : `none`, `dumbbells`, `kettlebell`, `resistance_band`, `barbell`, `pull_up_bar`, `bench`, `mat` (`none` ne peut pas être combiné à d'autres valeurs ; contrainte `routines_equipment_allowed`, index GIN partiel sur les routines publiées).
- Données de départ : sept routines publiées (ids `5eed0000-0000-4000-8000-00000000000N`), insérées une seule fois. Script de vérification : `supabase/tests/20261220100000_add_routine_equipment_and_seed.test.sql`.
- Requêtes d'exemple : voir la version anglaise.
