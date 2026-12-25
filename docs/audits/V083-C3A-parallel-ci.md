# Língua V0.83 — C.3.A : démarrage parallèle des contrôles

Date : 26 décembre 2026. Base : C.1 intégrée sur develop et profil distant valide, Validation B.8 à deux workers.

## Décision C.2 et mesures C.1

Source : c1-profile-synthesis-1.zip fourni par l'utilisateur, SHA-256 `d9e8e47e4f1721563b4db5d712d91260d6d60335a8330df56a0a661b50c4ce5c`, commit 2a9c8e1efafbd729b2b0dfcd4f7820dca89f0925, run 51863050379, tentative 1. Profil valide : 277 réussites et deux skips CDP attendus, 279 scénarios au total.

| Job | Temps mesuré |
|---|---:|
| checks | 90 s |
| browser | 447 s |
| storage-cross-browser (chromium) | 111 s |
| storage-cross-browser (firefox) | 71 s |
| storage-cross-browser (webkit) | 96 s |
| production-package | 19 s |

Le chemin critique observé est checks → browser → production-package : 561 s au total, dont 5 s d'intervalles. Le temps d'installation npm + navigateur dans Browser est de 25 s (2 + 23 s) et les tests Browser durent 416 s. Les autres installations sont hors chemin critique dans ce run. C.2 est donc clôturée sans mise en cache : le gain maximal théorique sur cette observation est faible, et les installations OS ne seraient pas éliminées par un cache des binaires. Référence : https://playwright.dev/docs/ci#caching-browsers. Pas de changement npm, de lockfile, de cache ni de version navigateur.

## Changement C.3.A

Avant : checks doit réussir, puis browser et les trois jobs storage démarrent ; production-package attend les cinq jobs de recette.
Après : les cinq jobs de recette deviennent éligibles dès le lancement. Le job production-package conserve ses dépendances directes [checks, browser, storage-cross-browser], son filtre push develop, ses permissions, sa recette V0.82 épinglée et ses deux artefacts.

Le seul changement fonctionnel de .github/workflows/validate.yml est la suppression de `needs: checks` dans les jobs browser et storage-cross-browser. Les noms de jobs, les étapes, les commandes, les deux workers, les matrices et les contrôles ne sont pas modifiés. Les jobs disposent de leurs propres checkouts et serveurs, et ne consommaient pas de sortie du job checks. L'ordre entre les deux suites par moteur reste inchangé. Aucun workflow de publication modifié.

Les cinq jobs de recette doivent tous réussir ; une erreur, annulation ou exclusion de l'un empêche le packaging. GitHub Actions applique par défaut la condition de réussite des dépendances : https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds. Le vérificateur V0.82 continue à exiger le succès de chacun des six jobs, y compris le packaging, le succès du run issu d'un push develop et la vérification des empreintes.

Coût : cinq runners peuvent être actifs simultanément si la capacité est disponible. Les minutes consommées en cas de checks en échec peuvent augmenter, puisque les jobs navigateur peuvent avoir démarré ; la publication reste bloquée. Les temps d'attente et la charge des runners peuvent limiter le gain. Aucun nombre de workers augmenté.

## Estimation de performance

Sur le profil C.1, le potentiel d'économie est de l'ordre de 90 s en faisant chevaucher checks et browser. En conservant les autres temps et intervalles, 561 s deviendraient environ 471 s (7 min 51 s) sur un profil comparable. Si les deux runs Validation B.8 d'environ 8 min bénéficiaient du même gain, la durée serait de l'ordre de 6 min 30 s. Ce ne sont pas des mesures C.3.A. Le profil diagnostic et Validation sont différents ; le gain réel doit être mesuré sur Validation et peut être inférieur.

Le workflow Profil CI V0.83.C.1 reste figé comme référence séquentielle. Il ne doit pas servir à mesurer C.3.A tel quel : son agrégateur attend précisément l'ancien ordre. Aucun benchmark supplémentaire ne se déclenche sur ce patch ; le seul workflow attendu au push est Validation.

## Vérifications locales

| Contrôle | Résultat |
|---|---|
| Comparaison structurée YAML C.1/C.3.A | Strictement identique après suppression des deux dépendances ; commentaires ajoutés |
| Modèle local de porte du packaging | 6144 combinaisons (4 statuts pour chacun des cinq jobs × 2 événements × 3 branches) ; seule la réussite complète sur push develop est autorisée |
| Inventaire Playwright des sept suites | 279 identités épinglées B.8/C.1, deux workers partout |
| Tests Node diagnostic B.4/B.6/C.1 | 53/53 |
| Isolation et reset serveurs | OK |
| Recette publication V0.82 | 34/34 |
| Images production et rollback | Identiques fichier par fichier à C.1 |

Le modèle de porte est un contrôle logique local, pas une exécution réelle du planificateur GitHub. Les 279 scénarios ont été recensés, non rejoués localement ; aucun test applicatif n'a changé. Les 94 commandes Node ont déjà été exécutées en C.1, non relancées intégralement ici. La recette officielle doit être exécutée sur GitHub.

Manifeste production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
Manifeste rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

Audit pédagogique, linguistique, design, stockage et application : inchangés. Aucun blocage connu dans les contrôles effectués. Risques résiduels : disponibilité des runners, durée variable et consommation de minutes en cas d'échec précoce ; non bloquants pour l'intégration sur develop sous réserve de recette.

## Intégration et validation

1. Fusionner les deux fichiers du ZIP à la racine de develop : remplacement de .github/workflows/validate.yml, ajout de ce document. Aucun fichier à supprimer.
2. Commit : `ci: run Node and browser validation jobs concurrently`.
3. Attendre les six jobs verts du workflow Validation. Vérifier visuellement le démarrage indépendant de checks, browser et de la matrice, le démarrage différé du packaging, les 277 réussites et deux skips CDP attendus, et les artefacts production/rollback. Ne pas utiliser les artefacts du profil C.1 pour publier.
4. Transmettre durée totale et capture du diagramme des jobs. Si possible, relever deux ou trois runs pour estimer la stabilité.
5. Retour en arrière : restaurer le validate.yml de B.8/C.1 (ou remettre needs: checks dans browser et storage-cross-browser).
6. Après validation, C.3.B peut étudier le sharding équilibré de Browser (210 tests) en maintenant le job de validation browser et la preuve de couverture agrégée. Pas de merge main avant recette globale.

Modèle conseillé : GPT-6.2 High pour C.3.A/C.3.B ; GPT-6.1 Standard pour lire les temps.
