# Guide de test de l'application Dewem

Utilisez ce guide **après avoir terminé le
[guide d'installation](./SETUP.fr.md)**. Il explique comment vérifier
l'application dans le navigateur et exécuter les contrôles automatisés du
dépôt.

Il s'agit de vérifier la fondation, et non les fonctionnalités métier de
Dewem. Il n'y a pas encore d'écrans de connexion, de tables métier Dewem
ni de routes API métier ou de parcours fitness. `apps/api` contient
uniquement un README et ne peut pas être démarré ; le framework backend n'a pas
encore été choisi.

## Avant de commencer

Vérifiez que vous avez :

- Installé les dépendances avec `pnpm install --frozen-lockfile`.
- Créé `apps/web/.env.local` si vous souhaitez tester la connexion Supabase
  hébergée.
- Ajouté dans ce fichier l'URL du projet de développement hébergé de l'équipe
  et sa clé publique anon/publishable, si vous testez Supabase.
- Conservé `NEXT_PUBLIC_API_BASE_URL` à sa valeur par défaut
  (`http://localhost:3001`) ou configuré l'origine backend de votre
  environnement.
- Ouvert PowerShell à la racine du dépôt.

Docker, une base de données locale et la CLI Supabase ne sont pas nécessaires.

## Test 1 : démarrer l'application en développement

Depuis la racine du dépôt, exécutez :

```powershell
pnpm dev
```

Laissez le terminal ouvert. Attendez que Next.js indique que le serveur est
prêt, puis ouvrez l'adresse locale affichée (généralement
`http://localhost:3000`).

La commande `pnpm dev` prépare les fichiers de Swagger UI avant de démarrer
Next.js. Utilisez cette commande de l'espace de travail plutôt que
`next dev` directement.
Cette commande démarre uniquement le site web, pas le futur service API.

## Test 2 : vérifier le site dans le navigateur

Ouvrez la page d'accueil :

```text
http://localhost:3000
```

Vérifiez que la page s'affiche sans page d'erreur Next.js. Si le navigateur ne
peut pas se connecter, vérifiez les erreurs dans le terminal et utilisez le
port indiqué par Next.js.

Si possible, vérifiez également la page sur un écran large et sur un écran
étroit/mobile. Cela vérifie uniquement la structure responsive ; les écrans
complets des fonctionnalités ne sont pas encore développés.

## Test 3 : vérifier l'endpoint de disponibilité

Ouvrez :

```text
http://localhost:3000/api/health
```

Résultat attendu : HTTP `200` et la réponse JSON :

```json
{ "status": "ok" }
```

Cela confirme que l'application Next.js peut répondre à une requête HTTP
simple. Ce test ne vérifie pas Supabase.

## Test 4 : vérifier OpenAPI et Swagger UI

Ouvrez le document OpenAPI :

```text
http://localhost:3000/api/openapi.json
```

Vérifiez qu'il affiche du JSON contenant `"openapi": "3.0.3"` ainsi que les
routes suivantes :

- `/api/health`
- `/api/health/supabase`

Ouvrez ensuite Swagger UI :

```text
http://localhost:3000/api-docs
```

Vérifiez que la page de l'API Dewem s'affiche et liste les endpoints de
disponibilité. Pour tester une route depuis Swagger, développez son opération
`GET`, choisissez **Try it out**, puis **Execute**. L'endpoint de disponibilité
de l'application devrait renvoyer HTTP `200` et `{"status":"ok"}`.

Les routes système présentées dans Swagger appartiennent au site web. Le
backend métier séparé n'est pas encore implémenté ; ce guide n'envoie donc
aucune requête à `localhost:3001` et ne teste aucun endpoint métier.

## Test 5 : vérifier la connexion Supabase hébergée

Ce test nécessite des valeurs valides du projet hébergé dans
`apps/web/.env.local`. Ouvrez :

```text
http://localhost:3000/api/health/supabase
```

Si l'URL et la clé sont valides et que le service Auth hébergé répond, le
résultat attendu est HTTP `200` :

```json
{ "status": "ok" }
```

Si le service Auth hébergé est indisponible, la route renvoie HTTP `503` :

```json
{ "status": "unavailable" }
```

En cas d'erreur de configuration, vérifiez que les deux noms de variables
correspondent exactement à ceux de `apps/web/.env.example`, remplacez les
valeurs fictives par celles du projet de développement, enregistrez le fichier
et redémarrez `pnpm dev`.

Cette route web vérifie que l'endpoint de santé Auth Supabase configuré répond.
Elle ne vérifie pas qu'une requête à la base de données fonctionne, que les
autorisations des utilisateurs sont correctes ou que les politiques RLS sont
valables. Cela nécessitera l'intégration backend, des schémas et des tests
propres aux fonctionnalités, qui ne font pas partie de cette fondation.

## Test 6 : exécuter les contrôles automatisés du projet

Après les tests dans le navigateur, revenez au terminal de développement et
appuyez sur Ctrl+C. Arrêtez le serveur avant le build, car les serveurs de
développement et de production utilisent le même dossier de sortie Next.js.

Depuis la racine du dépôt, exécutez :

```powershell
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

Chaque commande devrait se terminer sans erreur :

- `pnpm lint` vérifie le style et détecte des erreurs courantes avec ESLint.
- `pnpm typecheck` vérifie les types TypeScript sans générer de fichiers.
- `pnpm format:check` vérifie le formatage Prettier sans modifier les fichiers.
- `pnpm build` crée un build de production optimisé de l'application.

Si une commande échoue, lisez la première erreur dans le terminal, corrigez le
problème, puis relancez la commande concernée.

## Facultatif : tester le build de production

Après la réussite de `pnpm build`, démarrez le serveur de production :

```powershell
pnpm --filter @dewem/web exec next start --port 3000
```

Répétez les tests du navigateur sur le serveur de production. Arrêtez-le avec
Ctrl+C lorsque vous avez terminé. Si le port 3000 est déjà utilisé, choisissez
un autre port, par exemple :

```powershell
pnpm --filter @dewem/web exec next start --port 3100
```

Utilisez alors `http://localhost:3100`.

## Résultats courants et solutions

| Résultat                                              | Signification / action                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| La page d'accueil s'affiche et la santé renvoie `200` | L'application web fonctionne.                                                                                |
| Swagger UI est vide ou ses fichiers manquent          | Arrêtez le serveur et redémarrez avec `pnpm dev` depuis la racine du dépôt.                                  |
| La santé Supabase renvoie `503`                       | Vérifiez l'URL et la clé du projet hébergé, confirmez que le projet est disponible, puis redémarrez Next.js. |
| La route Supabase signale une configuration manquante | Vérifiez les deux variables dans `apps/web/.env.local`, enregistrez et redémarrez Next.js.                   |
| `pnpm build` échoue alors que `pnpm dev` est lancé    | Arrêtez le serveur de développement avec Ctrl+C, puis relancez le build.                                     |
| Le port 3000 est déjà utilisé                         | Utilisez l'autre adresse affichée par Next.js ou démarrez la production sur un autre port.                   |
| Rien n'écoute sur le port 3001                        | C'est attendu : le service API n'a pas encore été initialisé.                                                |
| Un autre test échoue                                  | Conservez le premier message d'erreur complet pour aider l'équipe à diagnostiquer le problème.               |

## Arrêter l'application

Dans le terminal qui exécute `pnpm dev` ou le serveur de production, appuyez
sur Ctrl+C. Cela arrête uniquement l'application web locale. Le projet
Supabase hébergé est géré séparément dans le tableau de bord Supabase.

## Ce que ce guide ne teste pas

La fondation actuelle ne contient volontairement aucun parcours produit. Ces
vérifications ne testent pas :

- L'inscription, la connexion ou les sessions utilisateur
- Les tables Dewem, les lectures/écritures en base ou les autorisations
- Les téléversements et téléchargements de fichiers
- L'installation PWA ou le mode hors ligne
- Un domaine de production déployé

Ajoutez des tests ciblés lorsque ces fonctionnalités seront développées.
