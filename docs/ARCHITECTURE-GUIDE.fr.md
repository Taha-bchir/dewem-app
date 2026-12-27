# Architecture de Dewem : guide pour débutants

Ce guide explique comment les principales parties de Dewem s'articulent,
sans supposer de connaissances préalables sur les monorepos, Next.js ou
Supabase. Pour installer le projet, commencez par le
[guide d'installation](./SETUP.fr.md).

## En bref

Dewem est un dépôt unique qui contient une application web, un dossier réservé
à un service API séparé et du code réutilisable. L'application web utilise
Next.js ; le framework du backend n'a pas encore été choisi. Supabase est un
service hébergé prévu pour l'authentification, PostgreSQL et le stockage de
fichiers lorsque ces fonctionnalités seront développées.

```mermaid
flowchart LR
    Person[Équipe ou utilisateur] --> Browser[Navigateur]
    Browser --> Web[apps/web<br/>Pages et interface Next.js]
    Web --> API[apps/api<br/>Backend API, framework à définir]
    API --> Shared[Packages partagés<br/>auth, database, validators, utils]
    Shared --> Supabase[Supabase hébergé<br/>Auth et PostgreSQL]
    Web --> WebHealth[Endpoints de santé Next.js]
    Web --> UI[packages/ui<br/>Fondation UI partagée]
```

Le diagramme montre les limites prévues entre les composants. Toutes les
fonctionnalités et tous les flux de données ne sont pas encore implémentés.

## Que signifie « monorepo » ?

Un **monorepo** est un dépôt Git unique qui contient plusieurs applications
et packages associés. Dewem utilise les **workspaces pnpm** pour installer
et relier ces éléments, et **Turborepo** pour exécuter des commandes comme
les vérifications de code, de types et de build sur l'ensemble du dépôt.

Cela permet à l'équipe de gérer l'application et le code partagé au même
endroit, sans recopier les mêmes fonctionnalités dans plusieurs dossiers.
Cela ne signifie pas que chaque dossier est une application : `apps/web` est
l'application web déployable, tandis que `packages/*` contient du code qu'elle
peut réutiliser.

## Les dossiers principaux

```text
apps/
  web/                 Frontend Next.js et endpoints propres au site
    src/components/app-sidebar.tsx  Shell partagé avec barre latérale
    src/components/ui/              Composants shadcn/ui partagés
    src/app/train/                   Page Entraînement
    src/app/nutrition/               Page Nutrition
    src/app/progress/                Page Progression
    src/app/profile/                 Page Profil
  api/                 Point de départ backend (README uniquement, non implémenté)
packages/
  auth/                Helpers partagés pour l'identité Supabase
  config/              Configurations TypeScript, ESLint et Prettier
  database/            Clients Supabase et types de base de données
  ui/                  Utilitaires UI partagés et fondation de composants
  utils/               Petits utilitaires généraux
  validators/          Schémas de validation Zod réutilisables
supabase/
  migrations/          Modifications SQL relues pour Supabase hébergé
docs/                  Guides d'installation, d'architecture et de test
```

### `apps/web` : le frontend web

C'est le site que les utilisateurs ouvrent dans leur navigateur. Il utilise
Next.js App Router et contient ses pages. Quelques Route Handlers restent
propres au site pour sa disponibilité, la connexion Supabase et la
documentation OpenAPI ; ils ne constituent pas le futur backend métier.

- `apps/web/src/lib/api-client.ts` construit les URL backend à partir de
  `NEXT_PUBLIC_API_BASE_URL`.
- Les futures opérations produit doivent appeler le service API séparé au
  lieu d'être implémentées comme Route Handlers métier ou Server Actions dans
  l'application web.
- À mesure que le produit grandit, le code des fonctionnalités peut être
  organisé sous `apps/web/src/features/<fonctionnalite>`.

La page d'accueil utilise le bloc shadcn `sidebar-07` comme shell commun de
l'application. La navigation Dewem se trouve dans
`apps/web/src/components/app-sidebar.tsx` et les composants shadcn réutilisables
dans `apps/web/src/components/ui`. Les membres de l'équipe doivent étendre ces
éléments communs au lieu de créer un shell distinct pour chaque fonctionnalité.

Les cinq sections principales sont de vraies routes Next.js : `/`,
`/train`, `/nutrition`, `/progress` et `/profile`. Sur ordinateur, elles
utilisent la barre latérale partagée ; sur mobile, une barre d'onglets est
affichée en bas. Le bouton de thème alterne entre le mode clair et sombre et
mémorise le choix.

L'application gère sa présentation et ses tokens de design dans
`apps/web/src/app/globals.css`. Les contrôles réutilisables et les composants
partagés entre fonctionnalités vont dans `packages/ui` ; les écrans propres
aux fonctionnalités et la navigation des espaces restent dans l'application web.

### `apps/api` : le backend séparé

Ce dossier sert de point de départ à l'équipe backend. Pour le moment, il
contient uniquement un README : aucun serveur API, manifeste de package,
framework ou environnement d'exécution n'est installé. HonoJS est une option
possible, mais aucune décision n'a été prise. L'équipe backend pourra choisir
son framework et initialiser cette application sans abandonner le monorepo.

Le futur backend possédera les endpoints métier HTTP, la validation côté
serveur, les décisions d'authentification et d'autorisation, ainsi que les
opérations de données de confiance. Lorsqu'un manifeste et des outils seront
ajoutés, intégrez ses scripts aux workflows pnpm/Turbo à la racine et
documentez son démarrage.

### `packages/` : le code réutilisé par l'application

Chaque package a une responsabilité :

- `auth` fournit des helpers communs pour identifier un utilisateur connecté
  à Supabase. Connaître l'identité d'une personne ne signifie pas qu'elle a
  automatiquement le droit d'accéder à une ressource donnée.
- `database` crée les clients Supabase typés et contient les types de la base
  de données. Le client navigateur n'utilise que l'URL publique du projet et
  la clé anon/publishable.
- `validators` contient des schémas Zod pour vérifier la forme des données
  reçues. La validation ne remplace pas l'autorisation.
- `ui` et `utils` contiennent des éléments réutilisables de présentation et
  des utilitaires généraux.
- `config` centralise les paramètres des outils afin de les garder cohérents.

Les packages partagés peuvent être utilisés par l'application, mais ne
devraient pas importer des fonctionnalités propres à `apps/web`. Cela garde
les dépendances dans une direction facile à comprendre.

### `supabase/migrations` : historique des changements de base de données

Ce projet ne possède pas de stack Supabase locale. Les changements SQL sont
conservés sous forme de fichiers relus dans `supabase/migrations/`, puis
appliqués au projet hébergé via l'éditeur SQL du tableau de bord Supabase.
Gardez ces fichiers et la base hébergée synchronisés ; ne faites pas de
modifications non documentées uniquement dans le tableau de bord.

La fondation actuelle ne contient aucune table métier Dewem, donnée initiale
ni politique Row Level Security.

## Comment une future requête devrait circuler

Par exemple, lorsqu'une future fonctionnalité enverra un formulaire pour
enregistrer des données :

1. Le frontend construit une URL avec `getApiUrl()` dans
   `apps/web/src/lib/api-client.ts` et appelle l'API configurée par
   `NEXT_PUBLIC_API_BASE_URL`.
2. L'API valide les données, en utilisant les schémas Zod partagés lorsque
   c'est pertinent.
3. L'API identifie l'appelant et vérifie ses autorisations.
4. L'API lit ou écrit les données du projet Supabase hébergé via une
   intégration côté serveur.
5. L'API renvoie une réponse documentée que le frontend peut afficher.

Il s'agit du modèle prévu, pas d'une fonctionnalité métier déjà développée.
Le service API ne pourra pas être démarré tant que l'équipe backend n'aura pas
choisi une stack et ajouté ses fichiers. Lorsque les tables métier seront
créées, ajoutez des politiques Row Level Security (RLS) dans Supabase comme
couche de contrôle d'accès supplémentaire.

## Supabase hébergé et identifiants

L'API locale de chaque développeur pourra se connecter au projet de
développement Supabase hébergé et partagé par l'équipe lorsque l'intégration
sera implémentée. Pour la fondation web actuelle, l'URL du projet et la clé
publique anon/publishable sont configurées dans le fichier
`apps/web/.env.local` de chaque développeur, ignoré par Git ; l'équipe backend
documentera les futures variables propres à l'API. La production devrait
utiliser un projet Supabase séparé, configuré dans la plateforme d'hébergement.

La clé publique est conçue pour la configuration du client ; elle ne donne pas
un accès automatique à toutes les données. Les politiques RLS doivent protéger
les données applicatives. Ne placez jamais une clé Supabase `service_role` ou
secrète dans une variable `NEXT_PUBLIC_*`, dans le code navigateur ou dans un
fichier versionné.

## Pourquoi une application API séparée ?

L'équipe souhaite séparer clairement le frontend web du backend API et leur
permettre d'être développés par des équipes différentes. Les garder tous deux
sous `apps/` permet de conserver un monorepo pnpm/Turborepo, tout en laissant
l'équipe backend choisir le framework, l'environnement d'exécution et le
déploiement. Le dossier API ne contient volontairement qu'un README en
attendant ces décisions.

Le frontend lit l'adresse du backend dans `NEXT_PUBLIC_API_BASE_URL`
(valeur par défaut : `http://localhost:3001`). Lorsque le service sera créé,
configurez CORS pour autoriser uniquement les origines web nécessaires.
N'autorisez pas toutes les origines avec des identifiants.

## Ce qui reste volontairement à développer

La fondation prépare les évolutions futures sans implémenter les fonctionnalités
du produit. Les éléments suivants restent à concevoir et à développer :

- Écrans d'inscription, de connexion et de gestion de compte
- Framework, implémentation du service API et contrats des endpoints
- Tables Dewem, politiques et données initiales
- Tableaux de bord et parcours fitness/coaching
- Buckets de stockage de fichiers et règles d'accès
- Manifest PWA, service worker, mode hors ligne et expérience d'installation
- Application mobile native, si le produit en a besoin

## Pour continuer

- Suivez le [guide d'installation](./SETUP.fr.md) pour configurer le projet.
- Suivez le [guide de test](./TESTING-GUIDE.fr.md) après l'installation.
- Consultez le [README à la racine](../README.fr.md) pour les commandes et le
  périmètre du projet.
