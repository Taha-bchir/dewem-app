# Migrations de base de données

Migrations SQL du projet Supabase hébergé, appliquées dans l'ordre des noms de fichiers. Nommez les nouveaux fichiers `<AAAAMMJJHHMMSS>_<nom_en_snake_case>.sql`.

## Exécuter les migrations

Lancez ces commandes depuis la racine du dépôt. Elles utilisent `DATABASE_URL` de `apps/api/.env`.

| Commande                  | Rôle                                                                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| `pnpm db:status`          | Liste les migrations appliquées, en attente et modifiées. Lecture seule.                                  |
| `pnpm db:migrate:dry-run` | Applique les migrations en attente et exécute leurs vérifications, puis annule tout.                      |
| `pnpm db:migrate`         | Applique les migrations en attente, chacune dans sa propre transaction.                                   |
| `pnpm db:test`            | Exécute les scripts de vérification de `supabase/tests/` pour les migrations appliquées. Toujours annulé. |

Les migrations appliquées sont enregistrées dans `app_migrations.schema_migrations` avec une somme de contrôle. Ne modifiez jamais une migration déjà appliquée : l'outil refuse alors de continuer. Ajoutez plutôt une nouvelle migration.

Avant d'exécuter `pnpm db:migrate` sur le projet partagé, essayez `pnpm db:migrate:dry-run` et faites relire la migration. Ne faites pas de modifications de schéma non documentées uniquement dans le tableau de bord.

Mettez à jour `packages/database/src/database.types.ts` dans la même modification que la migration. Ce projet n'utilise ni génération de types avec la CLI Supabase ni stack Supabase locale.

## Vérifications

Chaque migration peut avoir un script de vérification dans `supabase/tests/`, nommé `<même horodatage>_<nom>.test.sql`. Il s'exécute dans une transaction annulée et ne laisse donc aucune donnée ; il se termine par le message « all checks passed » ou s'arrête à la première vérification échouée. Vous pouvez aussi coller un script de vérification dans l'éditeur SQL de Supabase.

## Modèle de données des routines

Voir [../../docs/ROUTINES-DATA-MODEL.fr.md](../../docs/ROUTINES-DATA-MODEL.fr.md) pour les colonnes de `public.routines`, la forme d'un exercice, les valeurs d'équipement, les données de départ et des exemples de requêtes.

## Réglages des utilisateurs

`public.user_settings` contient les réglages de chaque compte, pour l'instant seulement `time_zone` (un nom IANA, `UTC` par défaut). Ce réglage détermine à quel jour correspondent « aujourd'hui » et une séance terminée. Un compte sans ligne utilise les valeurs par défaut. Chacun ne peut lire, ajouter et modifier que sa propre ligne.

## Modèle de données de la nutrition

Voir [../../docs/NUTRITION-DATA-MODEL.md](../../docs/NUTRITION-DATA-MODEL.md) (en anglais) pour `public.foods`, `public.meal_entries`, `public.calorie_inputs` et `public.calorie_targets`.
