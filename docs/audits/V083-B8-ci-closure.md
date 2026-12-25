# Língua V0.83 — B.8 : stabilisation des workers et bilan du chantier B

Date : 25 décembre 2026. Base : B.7 intégrée et validée fonctionnellement sur develop. Ce lot clôt l'expérimentation sur le nombre de workers après validation du workflow B.8 ; il ne clôt pas l'objectif global de performance V0.83.

## Bilan mesuré

Les mesures du workflow complet ont été communiquées par l'utilisateur. La première exécution B.7 (commit 848fcbf, capture GitHub Actions) montre les six jobs réussis. Les deux relances sont renseignées par l'utilisateur, sans détail des étapes ni vérification indépendante des statuts.

| Configuration | Durée | Écart vs référence initiale |
|---|---:|---:|
| Référence initiale avant optimisation | 8 min 55 s | — |
| B.5 : deux workers | 7 min 19 s | -17,94 % |
| B.7 : hybride, exécution initiale | 7 min 32 s | -15,51 % |
| B.7 : relance 1 | 7 min 54 s | -11,40 % |
| B.7 : relance 2 | 7 min 35 s | -14,95 % |
| B.7 : médiane des trois | 7 min 35 s | -14,95 % |

B.7 : moyenne 460,33 s (7 min 40 s), médiane 455 s, amplitude 22 s. La médiane est 16 s plus lente que la seule mesure B.5 (439 s), soit +3,64 %.

Le benchmark isolé B.6 favorisait quatre workers pour Browser et WebKit ; les temps du workflow complet ne confirment pas ce gain. Une seule mesure B.5 et trois mesures B.7 ne constituent pas une démonstration statistique ; la charge des runners, les installations et les files d'attente peuvent varier. La décision pragmatique est de conserver deux workers pour limiter la contention et simplifier la configuration. Les données B.4, B.6 et B.7 restent documentées, et les benchmarks restent disponibles à la demande.

## Patch B.8

- Restauration de la structure exacte du workflow Validation B.5, avec un commentaire mis à jour en français.
- Une variable au niveau du workflow : LINGUA_CI_WORKERS: '2', qui alimente les trois commandes Playwright. Browser, Chromium, Firefox, WebKit utilisent donc deux workers.
- Conservation de la matrice, des noms des six jobs, des contrôles, dépendances, timeouts, artefacts, publication et permissions.
- Aucun changement des tests, configurations locales (un worker par défaut), workflows de benchmark ou fichiers d'application. Aucun fichier à supprimer.
- Le retour à un worker est possible en modifiant la variable unique, sans migration.

## Recette locale B.8

| Contrôle | Résultat |
|---|---|
| Comparaison YAML avec B.5 | Identique structurellement ; commentaire actualisé |
| Inventaire Playwright des sept suites | 279 scénarios, identités identiques à B.7, deux workers partout |
| Tests Node des benchmarks B.4 et B.6 | 43/43 |
| Isolation et reset des serveurs workers | OK |
| Smoke local Chromium (desktop, mobile, compact) sur worker-isolation.spec.js | 6/6 à deux workers |
| Recette publication V0.82 | 34/34 |
| Images production et rollback | Octet pour octet identiques à B.7 |

Manifeste production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
Manifeste rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

Le smoke Chromium utilise une configuration et un exécutable headless locaux non livrés. Les 279 scénarios ont été recensés, pas intégralement exécutés localement ; la suite Node applicative complète n'a pas été relancée. La recette GitHub officielle doit confirmer la nouvelle livraison. Aucun changement pédagogique, linguistique, de design, de stockage ou de publication. Aucune anomalie bloquante connue dans les contrôles effectivement réalisés ; incertitude sur le temps réel B.8.

## Intégration et clôture

1. Fusionner les deux fichiers du ZIP à la racine de develop : remplacement de .github/workflows/validate.yml, ajout de ce document. Aucun fichier à supprimer.
2. Commit : `ci: restore two Playwright workers and close parallelism experiment`.
3. Attendre les six jobs Validation verts, vérifier 277 réussites et deux exclusions CDP attendues au total, les artefacts production/rollback et les rapports habituels lorsqu'ils sont générés.
4. Relever la durée complète et celle du job Browser ; au besoin relever les timings des étapes. Après un run B.8 vert, clôturer l'expérimentation sur les workers et conserver la mesure comme nouvelle référence. Ne pas merger main avant la recette globale V0.83.

## Suite proposée

La référence B.5 économise 96 s (17,94 %), soit 35,89 % du gain nécessaire à une réduction de 50 % sur la référence initiale de 535 s. L'objectif 4 min 27,5 s, arrondi à 4 min 28 s, reste à atteindre ; ce n'est pas une performance mesurée.

Le chemin critique observé lors de la première B.7 comprend checks (75 s), Browser (359 s), packaging (11 s), plus les délais d'orchestration. La prochaine optimisation doit mesurer séparément l'installation de Node/dépendances/navigateur et l'exécution Playwright, puis évaluer le découpage des jobs, les dépendances, le cache et le coût des tests, sans réduire la couverture ni désactiver les contrôles de publication. Aucun de ces changements n'est inclus dans B.8.

Modèle conseillé : GPT-6.2 Medium pour ce patch CI ciblé ; GPT-6.1 Standard pour la lecture de la prochaine mesure, en l'absence de régression.
