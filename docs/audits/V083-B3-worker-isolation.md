# Língua V0.83 — B.3 : isolation des workers de recette

Date : 25 décembre 2026. Base : V0.82 validée + lot V0.83 B.1–B.2 validé par l'utilisateur.

## Périmètre
- Chaque worker Playwright lance son propre serveur HTTP sur une origine loopback ; le système réserve le port par `listen(0)`. Aucun calcul de port ni serveur web partagé entre workers.
- La fixture commune fournit la même URL dynamique à `page`, `context.request` et `request`. Les 39 suites existantes utilisent cette fixture ; seules leurs importations changent. Les scénarios et assertions existants sont conservés.
- Chaque scénario commence avec la version candidate et les coupures réseau désactivées. Les contextes natifs Playwright restent neufs par test. Les onglets d'un même contexte continuent de partager les données, conformément au comportement existant.
- Le serveur historique/production construit des images distinctes dans un répertoire temporaire par worker. Arrêt borné, nettoyage par le processus de recette et canal IPC pour réagir à la disparition du worker.
- Les commandes historiques de serveur à port fixe restent utilisables. Les variables de port fixes de la CI navigateur ne sont plus nécessaires.
- Aucun changement de code d'application, de données utilisateur, de CSS, de contenu pédagogique, de service worker publié, de packaging ou de workflow de publication. Les configurations officielles maintiennent `workers:1` et les mêmes projets, délais et retries.
- Les nouvelles vérifications Node lancent deux serveurs concurrents, testent l'absence de contamination et la réinitialisation des versions historiques et du rollback. Deux nouveaux tests Chromium sont exécutés sur chacun des trois profils et enregistrent l'origine réelle sous forme d'artefact de test.

## Résultats locaux
| Contrôle | Résultat |
|---|---|
| npm test (94 commandes Node) | OK |
| test:runtime-exams | 24/24 examens, 24 preuves et récompenses uniques |
| test:volume | 1000 tentatives, 14 605 401 octets, restauration et lectures ciblées OK |
| tests/server-isolation.mjs | OK |
| tests/worker-server-isolation.mjs | OK, deux ports distincts et reset des versions |
| Chromium ciblé, bureau, 2 workers | 8/8 (sessions, persistance, isolation séquentielle) |
| Chromium, test d'isolation sur desktop/mobile/compact, 2 workers et fully-parallel | 6/6, origines distinctes constatées |
| Chromium, matrice storage cross, 2 workers | 19/19 |
| Chromium, candidate + transition + rollback, 2 workers | 4/4 |
| Recette publication V0.82 | 34/34 contrôles |
| Comparaison artefacts V0.82 | 82 fichiers production et 76 fichiers rollback, plus leurs manifestes vérifiés séparément |

Chromium local utilise un exécutable headless disponible dans l'environnement ; la recette complète sur Chromium officiel, Firefox et WebKit reste à réaliser sur GitHub Actions. Aucun gain de durée global n'est affirmé : le lot B.3 prépare la parallélisation. Les quatre recettes Chromium ont été relancées après le dernier durcissement du cycle d'arrêt.

SHA-256 du manifeste de production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
SHA-256 du manifeste de rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

## Audit et gravité
- Pédagogique et linguistique : inchangés (aucune modification des modules, clés d'examen et corrections) ; contrôles Node et runtime validés.
- Technique : l'isolation test et serveur est vérifiée ; aucune anomalie bloquante observée localement. Risque résiduel : compatibilité réelle Firefox/WebKit et coût de démarrage de plusieurs serveurs en CI (recette distante obligatoire avant de faire évoluer le nombre de workers).
- Design, stockage utilisateur et publication : inchangés ; empreintes des artefacts identiques.
- Modèle conseillé : GPT-6.2 avec raisonnement High pour B.3 et pour le prochain jalon de parallélisation, GPT-6.1 suffisant pour lire ou synthétiser les timings à périmètre simple.

## Intégration
Appliquer le ZIP différentiel à la racine de develop, en fusionnant les répertoires ; aucun fichier à supprimer. Ne pas remplacer le dépôt par l'archive V0.82. Commit proposé : `test(ci): isolate Playwright workers and reset test servers`.

Le lot suivant comparera un worker et deux workers sur le runner GitHub, avec les mêmes tests, et vérifiera spécifiquement la transition, le hors-ligne et le rollback sous parallélisation. Activation officielle seulement après comparaison et recette verte.
