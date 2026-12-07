# Dewem

[![CI](https://github.com/Taha-Bchir-Horizon/dewem-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Taha-Bchir-Horizon/dewem-app/actions/workflows/ci.yml)

Dewem est un concept de produit mobile-first dédié au fitness et au coaching.
Ce dépôt fournit les bases de son application web et de ses services partagés ;
les fonctionnalités du produit ne sont volontairement pas encore développées.

## Technologies

- **Espace de travail :** pnpm + Turborepo
- **Web :** Next.js App Router, React, TypeScript
- **Fondation UI :** Tailwind CSS et configuration compatible avec shadcn/ui
- **Navigation et thème :** barre latérale desktop, navigation mobile en bas
  et bouton persistant pour le mode clair/sombre
- **Backend API :** service séparé prévu dans `apps/api` (framework pas encore choisi)
- **Backend-for-Frontend web :** Route Handlers Next.js pour les endpoints propres au site
- **Données et identité :** Supabase (PostgreSQL, Auth et Storage si nécessaire)
- **Validation :** Zod
- **Qualité :** ESLint, Prettier, TypeScript strict

## Organisation du dépôt

```text
apps/
  web/                 Frontend Next.js et endpoints propres au site
    src/components/app-sidebar.tsx  Shell partagé avec barre latérale
    src/components/ui/              Composants shadcn/ui partagés
    src/app/train/                   Page Entraînement
    src/app/nutrition/               Page Nutrition
    src/app/progress/                Page Progression
    src/app/profile/                 Page Profil
  api/                 Dossier réservé au backend (README uniquement pour le moment)
packages/
  auth/                Helpers partagés de session et d'autorisation Supabase
  config/              Configurations partagées TypeScript, ESLint et Prettier
  database/            Clients Supabase, types de base de données et intégration
  ui/                  Utilitaires UI partagés et fondation shadcn/ui
  utils/               Petits utilitaires indépendants des frameworks
  validators/          Schémas de validation Zod réutilisables
supabase/
  migrations/          Modifications SQL versionnées pour le projet hébergé
docs/
  ARCHITECTURE-GUIDE.fr.md Guide d'architecture pour débutants
  SETUP.fr.md             Installation et configuration pour l'équipe
  TESTING-GUIDE.fr.md     Tests manuels et automatisés après l'installation
```

Les maquettes et aperçus visuels existants sont conservés dans le dossier
frère `HTML Tmeplate` et ne font pas partie de cet espace de travail.

## Prérequis

- Node.js 22.12 ou version ultérieure
- pnpm 10.33 ou version ultérieure
- Accès au projet Supabase de l'équipe pour les tâches d'intégration

## Démarrage

Installez les dépendances depuis la racine du dépôt :

```sh
pnpm install
```

Copiez `apps/web/.env.example` vers `apps/web/.env.local`. Configurez
`NEXT_PUBLIC_API_BASE_URL` avec l'adresse du backend (par défaut
`http://localhost:3001`) et, si nécessaire, renseignez l'URL Supabase hébergée
et sa clé publique anon/publishable. Ces valeurs Supabase peuvent être
utilisées côté navigateur et ne sont pas des identifiants service-role. Le
service API n'est pas encore implémenté ; le shell frontend peut fonctionner
sans lui. Supabase est hébergé : aucun service local ni Docker n'est utilisé.

Démarrez l'application web :

```sh
pnpm dev
```

L'application est disponible à l'adresse
[http://localhost:3000](http://localhost:3000).

La page d'accueil utilise le shell partagé shadcn `sidebar-07` comme base de
travail frontend. Étendez la barre latérale et sa navigation existantes au
lieu de créer un shell différent pour chaque fonctionnalité.

Les nouveaux membres de l'équipe peuvent commencer par le
[guide d'installation](docs/SETUP.fr.md), puis consulter le
[guide d'architecture](docs/ARCHITECTURE-GUIDE.fr.md) et le
[guide de test](docs/TESTING-GUIDE.fr.md).

La documentation interactive des endpoints système du site est disponible à
[http://localhost:3000/api-docs](http://localhost:3000/api-docs), et le
document OpenAPI 3.0 à
[http://localhost:3000/api/openapi.json](http://localhost:3000/api/openapi.json).
Le document présente les endpoints système du site (`/api/health` et
`/api/health/supabase`), pas le backend API séparé. L'adresse de ce backend
est configurée avec `NEXT_PUBLIC_API_BASE_URL` ; utilisez `getApiUrl()` dans
`apps/web/src/lib/api-client.ts` pour construire les futures requêtes du
frontend. L'équipe backend peut choisir son framework et initialiser
`apps/api` indépendamment.

## Commandes de l'espace de travail

| Commande            | Utilité                                                |
| ------------------- | ------------------------------------------------------ |
| `pnpm dev`          | Démarrer l'application Next.js en développement        |
| `pnpm build`        | Construire les packages et l'application avec Turbo    |
| `pnpm lint`         | Exécuter ESLint sur les packages                       |
| `pnpm typecheck`    | Vérifier les types TypeScript dans l'espace de travail |
| `pnpm format`       | Formater les fichiers avec Prettier                    |
| `pnpm format:check` | Vérifier le formatage sans modifier les fichiers       |
| `pnpm dev:api`      | Démarrer l'API backend en développement                |
| `pnpm test`         | Exécuter les tests automatisés                         |
| `pnpm db:status`    | Lister les migrations appliquées et en attente         |
| `pnpm db:migrate`   | Appliquer les migrations en attente                    |

## Style de code et CI

Chaque pull request et chaque push sur `main` lance la [CI](.github/workflows/ci.yml) : vérification du formatage, lint, vérification des types, tests et build. Une étape en échec apparaît comme une vérification rouge sur la pull request ; ouvrez-la pour voir l'étape concernée. Lancez les mêmes vérifications en local avec `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

Pour que le formatage soit identique sur toutes les machines :

- Prettier et son plugin sont fixés à des versions exactes. Utilisez `pnpm format`, ou l'extension Prettier de VS Code, que les paramètres de l'espace de travail font pointer vers le Prettier du dépôt.
- `.gitattributes` extrait tous les fichiers texte avec des fins de ligne LF, quel que soit votre réglage Git `core.autocrlf`.
- `pnpm-lock.yaml` est écrit uniquement par pnpm ; Prettier l'ignore.

## Variables d'environnement et secrets

L'application web utilise actuellement uniquement `NEXT_PUBLIC_SUPABASE_URL`
et `NEXT_PUBLIC_SUPABASE_ANON_KEY`. La clé publique anon est prévue pour être
utilisée côté navigateur ; les futures tables applicatives devront être
protégées par des politiques Row Level Security (RLS). N'ajoutez jamais une
clé Supabase service-role à une variable `NEXT_PUBLIC_*` ni au code client.
Aucune clé service-role n'est nécessaire pour cette fondation.

## Périmètre et prochaines étapes

Ce dépôt contient une structure d'application et des bases d'intégration
partagées, et non les fonctionnalités métier de Dewem. Le service API séparé,
les tables spécifiques au produit, les politiques, les données initiales, les écrans
d'authentification, les tableaux de bord et les fonctionnalités PWA sont
volontairement reportés. Consultez le
[guide d'architecture](docs/ARCHITECTURE-GUIDE.fr.md) et le
[guide d'installation](docs/SETUP.fr.md) avant d'étendre l'espace de travail.
