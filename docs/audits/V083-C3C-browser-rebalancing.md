# Língua V0.83 — C.3.C : rééquilibrage des lots Browser

Date : 26 décembre 2026. Base : C.3.B sur develop (commit 32add3a pour le premier run).

## Recette C.3.B et diagnostic

| Validation | Durée |
|---|---:|
| V0.82, référence initiale | 8 min 55 s |
| C.3.A | 6 min 31 s |
| C.3.B, run 1 | 4 min 28 s |
| C.3.B, run 2 (rapport utilisateur) | 4 min 23 s |
| C.3.B, run 3 (rapport utilisateur) | 4 min 09 s |
| Moyenne C.3.B | 4 min 20 s |
| Réduction vs V0.82 | 51,4 % |

Le seul rapport détaillé disponible pour C.3.B est celui du premier run : commit 32add3ac9ab247bf876ca65c29e2124ce2e29bd3, run 51868194247, tentative 1, SHA-256 de playwright-report.zip cce42daf65e23d1fedc56f2d2d5c8525f8e0d7d1275b36c5e0376a0e7e2eaca7. Le rapport HTML embarque les résultats individuels horodatés. Sa preuve coverage.json et ses statistiques se recoupent : 210 attendus, 210 réussis, zéro échec, skip ou flaky, 70 tests pour chaque profil, 37 fichiers. L'empreinte globale des identités est celle de C.1.

| Lot C.3.B | Tests | Temps cumulé des scénarios | Durée Playwright | Durée job (capture) |
|---|---:|---:|---:|---:|
| 1 | 87 | 233,365 s | 184,691 s | 234 s |
| 2 | 63 | 199,077 s | 106,227 s | 145 s |
| 3 | 60 | 208,831 s | 109,484 s | 142 s |

Les intervalles des tests du lot 1 montrent environ 73,5 s avec un seul test actif (contre 11,6 s et 7,7 s). Ce chiffre décrit l'activité des tests enregistrée : il ne prouve pas qu'un worker CPU est inactif, car un worker peut nettoyer ses ressources en dehors d'un scénario. On observe des intervalles d'environ 30 s après les interruptions Chromium dans les groupes desktop et mobile et un délai d'environ 30 s entre le dernier scénario compact et la fin Playwright. Le modèle retient par prudence 30 s de coût supplémentaire par groupe fichier/profil de storage-resilience.spec.js. Il s'agit d'une hypothèse de nettoyage d'après les horodatages, non d'une preuve de causalité ; pas de modification des délais, du crash, des assertions ni du nettoyage.

## Pondération et simulation

- Les poids version 2 proviennent des deux rapports identifiés par leurs empreintes : C.3.B, ci-dessus, et C.1 (run 51863050379, commit 2a9c8e1efafbd729b2b0dfcd4f7820dca89f0925, tentative 1, SHA-256 d9e8e47e4f1721563b4db5d712d91260d6d60335a8330df56a0a661b50c4ce5c). Les deux jeux couvrent les mêmes 37 fichiers et 210 scénarios. Durées cumulées : 641,273 s et 782,153 s respectivement.
- La charge de départ est calculée par fichier et profil (desktop, mobile, compact) : 75 % de la mesure récente + 25 % de C.1, ajustée au nombre de scénarios actuel. Les nouveaux fichiers utilisent la moyenne par scénario de chaque profil. Le coût fixe après test (90 s cumulés pour les trois groupes résilience) est compté une seule fois par groupe présent, jamais par scénario.
- C.3.B distribuait les fichiers par somme des temps individuels. C.3.C initialise de la même façon, puis simule une file ordonnée par profil et fichier, avec deux slots et attribution au premier libre. Recherche déterministe bornée à huit itérations : déplacements ou échanges de fichiers complets. Objectif lexicographique : minimiser la durée maximale simulée sur trois modèles (mixte, récent, C.1 ramené au volume temporel récent), puis le maximum et la somme du modèle mixte. Une candidate qui omet un profil ou ne réduit pas ce score est refusée. Aucun changement de l'ordonnanceur réel.
- Le calcul reste dynamique à partir de la découverte complète Playwright à chaque commit. La simulation ne tient pas compte de la totalité des redémarrages de workers, timings des fixtures, contention CPU, ordre réel des groupes, temps d'installation, attente GitHub et artefacts. La sortie ne prétend donc pas prévoir une durée réelle exacte ; modeledMaxMs est le maximum des trois modèles, pas une borne garantie du temps mural.
- Le rapport coverage.json conserve la provenance, l'empreinte, les résultats et les temps réels et ajoute simulatedMs et modeledMaxMs. estimatedMs représente maintenant la charge mixte cumulée avec le coût fixe, et non le seul temps historique des tests.

### Comparaison sous les mêmes hypothèses

| Lot | Tests C.3.B | Mixte simulé C.3.B | Tests C.3.C | Mixte simulé C.3.C |
|---|---:|---:|---:|---:|
| 1 | 87 | 182,046 s | 54 | 132,367 s |
| 2 | 63 | 111,033 s | 84 | 132,347 s |
| 3 | 60 | 113,298 s | 72 | 132,539 s |
| Max | — | 182,046 s | — | 132,539 s |

Gain théorique sur le chemin critique Browser : 49,507 s (27,2 %). Avec le modèle récent seul, l'ancien maximum est 178,135 s, le nouveau 130,345 s ; avec C.1 normalisé, 168,607 s contre 130,103 s. La charge mixte cumulée des nouveaux lots est de 238,765 s / 264,210 s / 263,533 s. Le nombre de scénarios est volontairement inégal : ce sont les durées, non les quantités, que l'on répartit. L'installation et les autres étapes GitHub restent identiques. Objectif indicatif du workflow : 3 min 30 à 4 min ; ne retenir C.3.C qu'après comparaison de trois runs complets avec la moyenne C.3.B (4 min 20), couverture inchangée et coûts/variabilité acceptables.

## Non-régression et recette locale

| Contrôle | Résultat |
|---|---|
| Diff C.3.B -> C.3.C | Seulement les poids, le script de planification, ses tests et cet audit |
| Découverte Playwright complète + trois vrais filtres CLI | 54 + 84 + 72 = 210, 70 par profil ; aucun doublon ni omission |
| Empreinte de l'inventaire | dbcabd6120b37d88a59e055b9be481c458f8ca36c2f0b2c75b70228e3532dc87 |
| Tests Node de diagnostic, de benchmark et d'agrégation | 68/68, dont 4 nouveaux |
| Smoke réel Chromium sur trois lots | 15/15, 3 + 6 + 6, 3 profils, 2 workers, preuve de provenance, fusion HTML/JSON et contrôle de couverture |
| Contrôles négatifs sur les vrais rapports du smoke | Lot absent refusé, JSON altéré refusé |
| Isolation et reset serveurs | OK |
| Recette publication | 34/34 |
| Images production et repli | Octet pour octet identiques à C.3.B |

Les scénarios du smoke sont palettes.spec.js, storage.spec.js et worker-isolation.spec.js, exécutés séquentiellement par lot dans une copie à configuration Chromium locale temporaire. Pas d'exécution locale intégrale des 210 Browser, des 69 scénarios natifs (dont deux skips CDP historiques) ni des 94 commandes Node applicatives. Les configurations, le workflow, les fichiers de test applicatifs, versions et images sont inchangés. La recette intégrale GitHub reste le verrou. Les tests de sûreté de la partition, d'intégrité des rapports, d'absence de .only / retry / skip / doublon et de provenance de C.3.B sont conservés. Une matrice complète de trois lots est requise avant la fusion Browser et la publication des archives. Deux workers par runner, trois runners Browser. Aucun changement de capacité, cache ni dépendance. Coût runner agrégé à relever : il peut varier même si le temps de bout en bout diminue.

Manifeste production : a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907.
Manifeste rollback : d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

Audit pédagogique, linguistique, design, stockage et application : hors périmètre, aucun fichier modifié ; aucune anomalie bloquante connue localement. Risque non bloquant : précision du modèle sur un seul rapport C.3.B détaillé et dérive des poids. Risque bloquant si constaté lors de la recette : réduction de couverture, échec/instabilité nouvelle ou preuve absente.

## Intégration et décision

1. Extraire le ZIP à la racine de develop (trois fichiers remplacés, un nouvel audit, aucun fichier supprimé). Ne pas remplacer validate.yml ; il est inchangé.
2. Commit : `ci: rebalance Browser shards using measured profile durations`.
3. Attendre les neuf jobs verts (210 Browser + 67 réussites natives et 2 skips CDP historiques attendus), les archives de production/repli et les artefacts vérifiés.
4. Effectuer trois mesures complètes sur ce même code, envoyer les durées totales, les durées par job et idéalement le rapport playwright-report du run représentatif. Pour relancer, utiliser Re-run all jobs (preuves liées à la tentative). Si conflit de nom d'artefact historique, déclencher un nouveau run par push plutôt que détendre les garanties.
5. Conserver C.3.C si couverture et stabilité identiques, gain significatif de la moyenne et coût global raisonnable ; sinon revenir aux trois fichiers C.3.B. Pas de merge sur main avant la clôture de la recette V0.83.

Modèle recommandé : GPT-6.2 High pour l'implémentation, GPT-6.1 Standard pour la lecture des résultats.
