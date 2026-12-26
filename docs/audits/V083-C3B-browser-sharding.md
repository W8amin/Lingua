# Língua V0.83 — C.3.B : répartition pondérée des tests Browser

Date : 26 décembre 2026. Base : C.3.A validée sur develop (capture GitHub commit cbc5ec7, six jobs verts, 6 min 31 s). Browser 6 min 18 s, checks 1 min 02 s, trois moteurs 1 min 28 s / 1 min 08 s / 1 min 33 s (noms tronqués dans la capture), packaging 7 s. Gain observé depuis 8 min 55 s : 26,9 % ; depuis B.8 à 8 min : 89 s (18,5 %). Une seule mesure C.3.A : référence indicative.

## Partition pondérée

Source de pondération : profil C.1 valide, commit 2a9c8e1efafbd729b2b0dfcd4f7820dca89f0925, run 51863050379, tentative 1, SHA-256 du ZIP : d9e8e47e4f1721563b4db5d712d91260d6d60335a8330df56a0a661b50c4ce5c. Les 37 fichiers Browser ont 210 tests et 782,153 s de durée cumulée, mesurée avec deux workers. Les poids sont des temps cumulés de scénarios, pas des durées murales.

Les lots sont calculés de manière déterministe à chaque commit à partir de la découverte Playwright complète. L'algorithme regroupe tous les tests d'un fichier et leur applique un poids issu du profil C.1, ajusté au nombre actuel de scénarios. Les nouveaux fichiers reçoivent le poids moyen par scénario. Les fichiers sont distribués par poids décroissant au lot actuellement le moins chargé. Pas de découpage des groupes d'un fichier, ni de suppression d'un profil. Les filtres Playwright sont ancrés sur le chemin du fichier, échappés et contrôlés par la découverte réelle. Pas d'option fullyParallel ni modification des tests.

| Lot | Fichiers | Tests | Temps historique cumulé | Deux workers, borne idéale |
|---|---:|---:|---:|---:|
| 1 | 12 | 87 | 260,194 s | 130,097 s |
| 2 | 12 | 63 | 260,094 s | 130,047 s |
| 3 | 13 | 60 | 261,865 s | 130,933 s |
| Total | 37 | 210 | 782,153 s | — |

L'écart maximal entre lots est de 1,771 s (<0,7 % du poids moyen). Une répartition uniforme par nombre de tests aurait ignoré leur durée. Le poids historique peut dériver (runner, versions, évolution des tests). L'algorithme équilibre une estimation, pas une garantie de temps mural. C.1 reste la référence figée, sans relance automatique par ce patch.

## Chaîne de validation

- Job matrice browser-shard, trois runners, deux workers chacun (six workers Browser potentiellement simultanés), fail-fast false. Tous les jobs de recette continuent à démarrer indépendamment de checks. Le workflow conserve deux workers pour les six suites natives ; les nouveaux lots Browser imposent eux aussi deux workers dans le script.
- Chaque lot redécouvre le périmètre complet, interdit les .only, calcule le plan, exécute uniquement ses fichiers avec reporters list, blob et JSON. Une preuve relie SHA du commit, run, tentative, lot, empreinte du plan et SHA-256 des deux rapports. Le lot échoue si ses résultats ou son inventaire divergent. Les blobs contiennent les pièces jointes (traces, captures) des tests exécutés. En cas d'échec, les rapports disponibles sont conservés sans rendre le job vert.
- Job historique browser (agrégateur) dépend de la matrice entière browser-shard. Il ne démarre qu'après réussite des trois lots. Il redécouvre les tests indépendamment, vérifie les trois artefacts de la tentative exacte, leurs empreintes, identités par lot, résultats, absence de skips, doublons, retries/flaky, et deux slots. Il vérifie l'union exacte des identités par rapport à la découverte complète, puis fusionne les blobs avec Playwright merge-reports (HTML + JSON) et contrôle à nouveau le rapport fusionné. Il publie un seul artefact historique playwright-report avec rapport HTML et coverage.json. Si des tests sont ajoutés, le périmètre est recalculé automatiquement ; cette preuve garantit la couverture des tests découverts du commit, pas la conservation de scénarios supprimés du dépôt. À C.3.B, la découverte locale est exactement la référence C.1.
- Le packaging attend toujours checks, browser et storage-cross-browser. Aucun contournement de succès implicite, aucun continue-on-error. Un lot en échec bloque browser, puis packaging ; une preuve manquante ou un merge incohérent fait échouer browser. Neuf jobs développés (checks, trois lots, browser, trois moteurs, packaging : neuf au total). Les six noms historiques vérifiés par la publication restent présents, les trois nouveaux jobs sont en amont du verrou browser. Le vérificateur de publication reste inchangé et exige le succès du run, de ces six jobs et des empreintes de release.
- Ni cache, ni dépendance npm, ni version, ni procédure de publication modifiés. Les nombres de workers locaux restent inchangés. Le rapport unifié n'est généré qu'après trois lots verts ; en cas d'échec, ouvrir les artefacts browser-shard-*-attempt-* disponibles pour consulter les traces.

Référence technique de la fusion Playwright : https://playwright.dev/docs/test-sharding#merging-reports-from-multiple-shards .

## Performance et coût

C.1 donne une borne de travail idéale d'environ 131 s pour le lot le plus long à deux workers, hors installations, découverte, ordonnanceur, démarrage des workers, exports, fusion et packaging. Les temps de C.3.A et C.1 diffèrent ; aucune durée murale C.3.B ne peut être annoncée avant recette GitHub. Objectif V0.83 : 4 min 28 s. Le temps global pourrait baisser sensiblement, mais les trois installations navigateur au lieu d'une, la nouvelle agrégation et l'occupation éventuelle des runners augmentent potentiellement les minutes GitHub Actions. C.3.A total des durées affichées des six jobs : 696 s (~11 min 36 s cumulées ; pas une mesure facturée). Pour comparer, relever la durée de bout en bout et la somme des durées des neuf jobs C.3.B. Les temps par lot sont consignés dans coverage.json.

## Recette réalisée localement

| Contrôle | Résultat |
|---|---|
| Comparaison YAML | Checks, stockage natif, packaging, branche et variables identiques ; nouveau graphe Browser |
| Découverte avec les trois vrais filtres CLI | 87 + 63 + 60 = 210, empreinte globale identique à C.1 ; aucun doublon/omission |
| Couverture native | Suites, commandes et configurations inchangées (69 scénarios de référence, deux skips CDP attendus) |
| Tests Node des benchmarks et de l'agrégation | 64/64 (11 nouveaux) |
| Vérifications d'isolation/reset | OK |
| Smoke réel Chromium sur trois lots | 15/15 (6 + 6 + 3), trois profils, deux workers, découverte, preuves, blobs, merge HTML/JSON et validation finale |
| Contrôles négatifs sur vrais rapports du smoke | Lot manquant et rapport JSON altéré refusés |
| Recette publication V0.82 | 34/34 |
| Images production et rollback | Octet pour octet identiques à C.3.A |

Les 15 scénarios ont été exécutés localement sur un Chromium headless, configuration temporaire limitée à trois fichiers, lots exécutés séquentiellement pour valider la mécanique de preuve et fusion. Ni les 210 Browser ni les 69 natifs n'ont été intégralement exécutés localement ; la suite Node applicative de 94 commandes n'a pas été relancée (aucun fichier applicatif changé). La concurrence réelle des trois runners et le fonctionnement GitHub des artefacts restent à confirmer.

Manifeste production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
Manifeste rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

Audit : pédagogie, linguistique, design, stockage et application inchangés ; aucune anomalie bloquante connue localement. Risques à suivre : file d'attente et quotas de runners, temps des lots, coût agrégé, artefacts incomplets. La recette officielle reste obligatoire. La vérification est volontairement stricte : en cas de relance, les trois lots doivent appartenir à la même tentative ; utiliser Re-run all jobs, pas seulement les jobs en échec. En cas de conflit d'artefact historique lors d'une relance, déclencher un nouveau run par push plutôt que détendre le contrôle.

## Intégration

1. Fusionner le ZIP à la racine de develop : remplacement de validate.yml seul, ajout des quatre autres fichiers. Aucun fichier à supprimer.
2. Commit : `ci: shard Browser tests across three balanced runners with coverage gate`.
3. Attendre les neuf jobs verts de Validation : checks, trois browser-shard, browser (fusion), trois storage-cross-browser, production-package. Vérifier que le rapport unifié contient 210 réussites et la preuve coverage.json ; stockage/production native : 67 réussites et deux skips CDP historiques. Total 277 réussites + 2 skips.
4. Transmettre la durée totale et une capture du diagramme ; si possible le ZIP playwright-report (coverage.json contient les durées des lots) et les durées des jobs. Vérifier les artefacts production/rollback habituels. Ne pas merger main avant recette globale.
5. Retour en arrière : restaurer le validate.yml de C.3.A. Les fichiers de diagnostic ajoutés restent inactifs si le workflow précédent est restauré.

Modèle conseillé : GPT-6.2 High pour C.3.B ; GPT-6.1 Standard pour la lecture des résultats verts.
