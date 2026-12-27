# Installation de Dewem pour l'équipe

Ce guide accompagne les nouveaux membres de l'équipe pour installer Dewem
sous Windows, connecter l'application au projet Supabase hébergé de l'équipe,
démarrer le site et vérifier la fondation. Suivez les étapes dans l'ordre.
Docker et une installation locale de Supabase ne sont pas nécessaires.

## Ce que vous allez installer

Dewem est un monorepo pnpm/Turborepo. L'application web actuelle se trouve
dans `apps/web` et utilise Next.js App Router. Un backend séparé est réservé
dans `apps/api` ; ce dossier contient uniquement un README et le service
n'est pas encore exécutable. Le framework backend n'a pas encore été choisi.
Le code partagé se trouve dans `packages/`. Supabase est le service hébergé
prévu pour la base de données, l'authentification et le futur stockage de
fichiers.

Ce dépôt est une fondation, pas un produit terminé. Il ne contient pas encore
d'écrans de connexion, de tables métier Dewem, de tableaux de bord, de
parcours fitness ni d'installation PWA.

### Configuration Supabase de l'équipe

- Commencez par utiliser un projet Supabase **de développement** partagé.
  Chaque membre peut y connecter son application locale et conserve son propre
  fichier `.env.local`, ignoré par Git.
- Gardez la production dans un projet Supabase séparé. Configurez ses valeurs
  dans la plateforme de déploiement, et non dans le fichier local d'un
  développeur.
- Les membres ont besoin d'un accès au tableau de bord uniquement s'ils
  doivent gérer le projet, consulter les données ou appliquer du SQL relu.
  Pour démarrer l'application, l'URL du projet et la clé publique
  anon/publishable suffisent.
- Ce dépôt ne lance pas Supabase localement. N'utilisez ni Docker, ni les
  commandes de la CLI Supabase, ni les commandes `pnpm db:*` pour cette
  configuration.

## 1. Installer les prérequis

Installez les outils suivants sous Windows :

1. **Git** — pour cloner le dépôt.
2. **Node.js 22.12 ou version ultérieure** — conformément au `package.json` à
   la racine.
3. **pnpm 10.33.0** — cette version est indiquée dans le `package.json`.
4. **VS Code** (recommandé) — ouvrez le dépôt et utilisez son terminal
   PowerShell.
5. L'accès au projet Supabase de l'équipe si vous devez vérifier la connexion
   hébergée.

Ouvrez PowerShell et vérifiez les versions installées :

```powershell
git --version
node --version
pnpm --version
```

Si `pnpm` n'est pas disponible et que votre installation de Node.js inclut
Corepack, activez la version pnpm du projet :

```powershell
corepack enable
corepack prepare pnpm@10.33.0 --activate
pnpm --version
```

Si votre organisation gère Node.js ou les gestionnaires de paquets de manière
centralisée, utilisez sa méthode d'installation approuvée. La version pnpm
attendue est `10.33.0`.

## 2. Cloner le dépôt et installer les dépendances

Remplacez `<repository-url>` par l'URL Git communiquée par l'équipe :

```powershell
git clone <repository-url> dewem
Set-Location .\dewem
```

Vérifiez que vous êtes à la racine du dépôt. Vous devriez voir `package.json`,
`pnpm-workspace.yaml`, `pnpm-lock.yaml`, `apps` et `packages` :

```powershell
Get-Location
Get-ChildItem
```

Installez les versions exactes des dépendances enregistrées dans le fichier
lock :

```powershell
pnpm install --frozen-lockfile
```

Cette installation ne devrait pas modifier le fichier lock. En cas d'échec,
vérifiez d'abord que votre branche contient le fichier `pnpm-lock.yaml`
correspondant. Ne supprimez et ne régénérez pas ce fichier uniquement pour
contourner l'erreur.

## 3. Configurer la connexion Supabase hébergée

La structure de l'application peut démarrer sans les valeurs Supabase, mais
la vérification `/api/health/supabase` et les futures fonctionnalités Supabase
en ont besoin.

### Récupérer les valeurs du projet

Demandez au responsable de l'équipe les informations du projet de
**développement** :

- L'URL du projet, généralement sous la forme
  `https://<project-ref>.supabase.co`
- La clé publique anon ou publishable

Ces valeurs sont des paramètres publics du client. N'utilisez pas de clé
`service_role` ou secrète. Ne placez jamais une clé privilégiée dans une
variable `NEXT_PUBLIC_*`, dans le code source, dans une conversation ou dans un
fichier versionné. L'accès aux données doit être protégé par des politiques
Row Level Security (RLS) appropriées.

### Créer votre fichier d'environnement local

Exécutez ceci depuis la racine du dépôt. La commande copie
[l'exemple d'environnement](../apps/web/.env.example) uniquement si vous
n'avez pas déjà de fichier local :

```powershell
if (-not (Test-Path .\apps\web\.env.local)) {
  Copy-Item .\apps\web\.env.example .\apps\web\.env.local
}
notepad .\apps\web\.env.local
```

Remplacez les valeurs d'exemple par celles du projet de développement hébergé
de l'équipe :

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Enregistrez le fichier. N'ajoutez pas de guillemets sauf si la valeur
elle-même en a besoin. Le nom de variable reste
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, que le tableau de bord fournisse une clé anon
ou publishable. `NEXT_PUBLIC_API_BASE_URL` est l'origine publique du futur
backend ; l'adresse locale par défaut est `http://localhost:3001`. Le shell web
peut démarrer sans service API. Aucun endpoint métier n'existe tant que
l'équipe backend n'a pas initialisé `apps/api`.

Le `.gitignore` à la racine exclut `.env.local`. Gardez vos vraies valeurs dans
ce fichier local ; ne remplacez pas les valeurs d'exemple dans
`apps/web/.env.example` par des identifiants du projet. Si vous modifiez
`.env.local` pendant que l'application tourne, arrêtez puis redémarrez le
serveur de développement pour que Next.js relise les valeurs.

### Configurer un environnement déployé

Lors du déploiement, ajoutez les mêmes noms de variables dans les paramètres
d'environnement de la plateforme d'hébergement :

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_BASE_URL`

Utilisez les valeurs du projet de développement pour les déploiements de
développement ou de prévisualisation, et celles du projet de production séparé
pour la production. Configurez l'URL de base de l'API selon l'environnement
backend correspondant. Redéployez après toute modification des variables afin
que l'application les prenne en compte. N'ajoutez jamais de clé service-role
ou secrète sous un nom `NEXT_PUBLIC_*`.

## 4. Démarrer l'application web

Depuis la racine du dépôt, exécutez :

```powershell
pnpm dev
```

Laissez ce terminal ouvert pendant que vous utilisez l'application. La
commande de l'espace de travail prépare les fichiers de Swagger UI avant de
démarrer Next.js ; utilisez cette commande au lieu d'exécuter directement
`next dev`.
Le service API séparé n'est pas encore implémenté ; aucun serveur n'est donc
attendu sur le port 3001.

Ouvrez ces adresses dans votre navigateur :

| Utilité                                        | Adresse                                                                                |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| Page d'accueil de Dewem                        | [http://localhost:3000](http://localhost:3000)                                         |
| Documentation interactive Swagger              | [http://localhost:3000/api-docs](http://localhost:3000/api-docs)                       |
| JSON OpenAPI                                   | [http://localhost:3000/api/openapi.json](http://localhost:3000/api/openapi.json)       |
| Vérification de disponibilité de l'application | [http://localhost:3000/api/health](http://localhost:3000/api/health)                   |
| Vérification de connexion Supabase hébergée    | [http://localhost:3000/api/health/supabase](http://localhost:3000/api/health/supabase) |

Si Next.js indique que le port 3000 est déjà utilisé, il peut démarrer sur un
autre port. Utilisez l'adresse et le port affichés dans le terminal.

## 5. Vérifier l'installation

### Vérifier l'application

1. Ouvrez la page d'accueil et vérifiez que l'interface Dewem s'affiche.
2. Ouvrez `/api-docs` et vérifiez que les endpoints système sont listés.
3. Ouvrez `/api/health`. Résultat attendu : HTTP `200` et :

   ```json
   { "status": "ok" }
   ```

### Vérifier la connexion Supabase

Après avoir configuré le fichier d'environnement, ouvrez
`/api/health/supabase`. Si l'URL et la clé du projet sont valides et que le
service Auth hébergé est accessible, le résultat attendu est HTTP `200` :

```json
{ "status": "ok" }
```

Si le service Auth hébergé ne peut pas être contacté ou renvoie une erreur,
l'endpoint renvoie HTTP `503` :

```json
{ "status": "unavailable" }
```

Si les variables d'environnement sont absentes, l'endpoint signale plutôt une
erreur de configuration du serveur. Vérifiez les noms et les valeurs dans
`apps/web/.env.local`, enregistrez le fichier et redémarrez `pnpm dev`.

Cette vérification contacte uniquement l'endpoint de santé Auth de Supabase.
Elle ne consulte pas les tables applicatives et ne teste ni les permissions de
la base ni les politiques RLS. La fondation actuelle ne contient aucune table
métier Dewem ni parcours de connexion.

Après l'installation, suivez le
[guide de test détaillé](./TESTING-GUIDE.fr.md).

## 6. Exécuter les vérifications qualité du projet

Arrêtez le serveur de développement avec Ctrl+C avant de lancer un build, afin
que les processus de développement et de production ne se disputent pas le
même dossier de sortie Next.js. Depuis la racine du dépôt, exécutez :

```powershell
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

Toutes les commandes devraient réussir. Pour formater les fichiers après des
modifications, exécutez :

```powershell
pnpm format
```

La réussite du build de production ne prouve pas que le projet Supabase
hébergé est accessible ; utilisez `/api/health/supabase` pour vérifier cela.

### Facultatif : exécuter le build de production localement

Après la réussite de `pnpm build`, démarrez le serveur de production :

```powershell
pnpm --filter @dewem/web exec next start --port 3000
```

Visitez les adresses de la section précédente, puis appuyez sur Ctrl+C pour
arrêter le serveur.

## 7. Workflow de changement de la base Supabase

Le tableau de bord Supabase est l'interface de gestion de la base hébergée. Ce
dépôt n'utilise ni base locale, ni CLI Supabase, ni Docker.

Lorsque le schéma sera développé :

1. Créez un fichier SQL relu et horodaté sous `supabase/migrations/`.
2. Faites relire la modification avant de l'appliquer au projet hébergé partagé.
3. Appliquez le SQL approuvé avec l'éditeur SQL du tableau de bord Supabase.
4. Vérifiez le résultat dans le tableau de bord et gardez le fichier de
   migration versionné cohérent avec la modification appliquée.
5. Mettez à jour `packages/database/src/database.types.ts` lorsque des tables
   applicatives sont ajoutées.
6. Concevez et testez les politiques RLS avant d'exposer des données
   utilisateur aux clients navigateur.

N'effectuez pas de modifications non documentées uniquement dans le tableau
de bord. Gardez les changements SQL relus et protégez les données applicatives
avec des politiques RLS appropriées. Le rôle du backend est décrit dans
[apps/api/README.md](../apps/api/README.md).

## 8. Plan du dépôt et emplacement des modifications

```text
apps/web/                 Frontend Next.js et endpoints propres au site
apps/web/src/app/page.tsx Shell Dewem partagé basé sur shadcn sidebar-07
apps/web/src/app/train/ Page Entraînement
apps/web/src/app/nutrition/ Page Nutrition
apps/web/src/app/progress/ Page Progression
apps/web/src/app/profile/ Page Profil
apps/web/src/components/app-sidebar.tsx  Barre latérale et navigation partagées
apps/web/src/components/workspace-shell.tsx Shell responsive et thème partagés
apps/web/src/components/ui/ Composants shadcn/ui utilisés par le site
apps/api/                 Point de départ backend ; README uniquement pour l'instant
packages/auth/            Helpers partagés d'identité et de session Supabase
packages/config/          Configurations TypeScript, ESLint et Prettier
packages/database/        Clients Supabase et types de base de données
packages/ui/              Utilitaires UI partagés et fondation de composants
packages/utils/           Utilitaires indépendants des frameworks
packages/validators/      Schémas de validation Zod réutilisables
supabase/migrations/      Changements SQL relus pour le projet hébergé
docs/                     Guides d'architecture, d'installation et d'équipe
```

- **Pages et endpoints propres au site :** `apps/web/src/app`. Limitez ces
  routes à l'affichage, la santé du site et la documentation web.
- **API métier :** `apps/api`. Le service n'est pas encore implémenté ;
  l'équipe backend documentera son framework et ses commandes dans
  `apps/api/README.md`.
- **Code métier :** à mesure que les fonctionnalités grandissent, organisez
  le code associé sous `apps/web/src/features/<fonctionnalite>`.
- **Interface partagée :** `packages/ui` exporte les contrôles réutilisables et
  les composants communs à plusieurs fonctionnalités. Gardez les écrans
  spécifiques et la navigation des espaces dans l'application.
- **Tokens du thème :** `apps/web/src/app/globals.css` est la source de vérité
  pour les couleurs, la typographie et les espacements partagés ; Tailwind y
  analyse également les sources du package UI.
- **Shell web et composants shadcn :** étendez la barre latérale partagée dans
  `apps/web/src/components/app-sidebar.tsx` ; les composants générés se
  trouvent dans `apps/web/src/components/ui`. Pour ajouter un composant shadcn,
  exécutez `npx shadcn@latest add <component>` depuis `apps/web`. Ne créez pas
  une navigation distincte pour chaque fonctionnalité.
- **Pages principales :** `/`, `/train`, `/nutrition`, `/progress` et
  `/profile`. Le shell partagé fournit une barre latérale sur ordinateur, des
  onglets en bas sur mobile et un bouton de thème clair/sombre persistant.
- **Clients et types Supabase :** `packages/database`.
- **Helpers d'authentification :** `packages/auth`. L'identité ne remplace
  pas les vérifications d'autorisation sur les ressources.
- **Validation réutilisable :** `packages/validators` ; gardez les schémas
  ponctuels près de leur fonctionnalité.
- **Requêtes frontend vers l'API :** utilisez `getApiUrl()` dans
  `apps/web/src/lib/api-client.ts` pour utiliser `NEXT_PUBLIC_API_BASE_URL`.
  Cette configuration définit l'origine de l'API ; aucun endpoint métier
  n'existe encore.
- **Documentation système du site :** les endpoints de santé web et leur
  document OpenAPI sont servis par `apps/web`. Définissez le contrat OpenAPI
  métier avec l'équipe backend.
- **Changements de base de données :** suivez le workflow de migration de
  l'étape 7 et les consignes dans
  [supabase/migrations/README.fr.md](../supabase/migrations/README.fr.md).

Les packages partagés ne doivent pas importer de code depuis `apps/web`.
Autant que possible, séparez la logique métier et l'accès aux données des
composants de présentation.

## 9. Workflow de l'équipe avec GitHub

Chaque membre de l'équipe doit travailler sur sa propre branche. Ne faites
pas de modifications de fonctionnalité directement sur `main`. Envoyez votre
branche sur GitHub et ouvrez une pull request ; après la revue et la réussite
des vérifications, fusionnez la pull request dans `main`. Cette méthode
préserve la stabilité de la branche partagée et facilite la revue du travail
de chacun.

### Créer votre branche

Exécutez ces commandes dans PowerShell depuis la racine du dépôt. Remplacez
`feature/description-courte` par un nom bref décrivant votre changement, par
exemple `feature/page-profil` ou `fix/navigation-mobile`.

Vérifiez d'abord que vous n'avez pas de modifications non enregistrées, puis
mettez à jour votre branche locale `main` :

```powershell
git status
git switch main
git pull --ff-only origin main
```

Créez votre branche et basculez dessus :

```powershell
git switch -c feature/description-courte
```

Vous travaillez maintenant sur cette branche. Pour vérifier à tout moment la
branche active :

```powershell
git branch --show-current
```

Si Git indique que des modifications non enregistrées vous empêchent de
changer de branche, faites d'abord un commit sur la branche actuelle ou
demandez de l'aide à un membre de l'équipe. Ne supprimez pas les modifications
dont vous avez encore besoin.

### Enregistrer votre travail et ouvrir une pull request

Lorsque votre modification est prête :

1. Vérifiez les fichiers modifiés :

   ```powershell
   git status
   ```

2. Exécutez les vérifications du projet de
   [l'étape 6](#6-exécuter-les-vérifications-qualité-du-projet) et corrigez
   les erreurs.
3. Ajoutez les fichiers voulus à l'index. Remplacez le chemin par le fichier
   ou dossier réellement modifié ; n'ajoutez ni `.env.local` ni identifiants :

   ```powershell
   git add <chemin-vers-les-fichiers-modifies>
   ```

4. Créez un commit avec un court message descriptif :

   ```powershell
   git commit -m "Décrire votre modification"
   ```

5. Envoyez votre branche sur GitHub en utilisant le même nom que lors de sa
   création :

   ```powershell
   git push --set-upstream origin feature/description-courte
   ```

6. Sur GitHub, ouvrez une pull request en choisissant `main` comme branche
   **base** et votre branche comme branche **compare**. Décrivez les
   changements et indiquez les vérifications exécutées.
7. Demandez une revue à un membre de l'équipe. Une fois les revues requises
   et les vérifications automatiques réussies, fusionnez la pull request dans
   `main` selon le workflow GitHub du dépôt. Ne poussez pas directement sur
   `main`.

Après la fusion de la pull request, mettez à jour votre `main` locale avant de
commencer une autre tâche :

```powershell
git switch main
git pull --ff-only origin main
```

Vous pouvez éventuellement supprimer la branche locale terminée :

```powershell
git branch -d feature/description-courte
```

Respectez toujours les règles de protection et de revue des branches du dépôt
si elles sont plus strictes. Ne versionnez jamais `.env.local`, une clé
service-role ou d'autres identifiants.

## Dépannage

### `pnpm` n'est pas reconnu

Vérifiez que Node.js est installé, puis activez la version pnpm du dépôt avec
Corepack comme indiqué à [l'étape 1](#1-installer-les-prérequis). Si
PowerShell bloque le script `pnpm`, essayez `pnpm.cmd` dans les mêmes
commandes.

### L'installation avec fichier lock figé échoue

Vérifiez que vous êtes à la racine du dépôt et que votre branche contient le
fichier `pnpm-lock.yaml` correspondant. Ne supprimez pas le fichier lock. Si
`package.json` a été modifié intentionnellement, la modification des
dépendances et la mise à jour du fichier lock doivent être relues ensemble.

### L'application ne démarre pas ou signale un package manquant

Vérifiez que vous avez exécuté `pnpm install --frozen-lockfile` depuis la
racine du dépôt. Repérez la première erreur dans le terminal au lieu de
réinstaller les dépendances à répétition.

### L'endpoint Supabase renvoie `503`

Vérifiez que `NEXT_PUBLIC_SUPABASE_URL` correspond à l'URL du projet hébergé
et que `NEXT_PUBLIC_SUPABASE_ANON_KEY` contient sa clé publique
anon/publishable. Vérifiez que le projet hébergé est disponible, puis
redémarrez `pnpm dev`. N'utilisez pas une clé service-role à la place.

### La route Supabase signale une erreur de configuration

Vérifiez la présence des deux variables dans `apps/web/.env.local` et
l'orthographe exacte des noms montrés dans `.env.example`. Remplacez les
valeurs fictives, puis redémarrez Next.js après avoir enregistré le fichier.

### Le port 3000 est déjà utilisé

Arrêtez l'autre serveur de développement ou utilisez le port alternatif
indiqué par Next.js. Ouvrez l'adresse affichée dans le terminal.

### Les fichiers Swagger UI ne sont pas disponibles

Arrêtez le serveur et lancez `pnpm dev` depuis la racine du dépôt. Le script de
l'espace de travail copie les fichiers nécessaires avant de démarrer Next.js.

## Pour aller plus loin

- [README du projet en français](../README.fr.md)
- [Guide d'architecture pour débutants](./ARCHITECTURE-GUIDE.fr.md)
- [Guide de test après installation](./TESTING-GUIDE.fr.md)
