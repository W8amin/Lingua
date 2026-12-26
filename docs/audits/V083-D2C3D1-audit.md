# V0.83 — D.2.C.3.D.1 : intégration des métadonnées au runtime

## Périmètre et base
Archive complète develop `Lingua-develop (1)(1).zip`, puis les correctifs D.2.C.3.A, B et C appliqués dans cet ordre. Empreinte SHA du dépôt GitHub distant non vérifiée. Aucune modification du dépôt distant, ni publication. La branche cible reste develop.

## Modifications
- Génération déterministe des deux copies de l’index (outils et runtime), contrôlées octet pour octet par `--check`. Le shell reçoit seulement l’index et sa façade ; les fragments et les prototypes différés ne sont pas publiés.
- `storage.js` utilise désormais l’index pour l’inventaire des examens, les contrôles d'identifiants de question et de récompense. Les questions sont indexées dans des ensembles par examen, au lieu du parcours de la banque à chaque contrôle.
- Contrôles de cohérence, prérequis, transactions et migrations conservés. Les banques complètes restent importées pour la notation et le rejeu strict des preuves. Une récompense connue ne donne aucun droit en l’absence de preuve.
- Deux nouveaux fichiers précachés. Identité de cache de développement renouvelée ; identité de la candidate dérivée de son contenu. Pas de changement du protocole d'activation, des namespaces ou du format de sauvegarde.
- Recette épinglée mise à jour dans Validation ; les jobs, workers, shards et tests historiques sont conservés. Le rollback et les anciens vérificateurs ne sont pas modifiés.
- Aucun changement des modules pédagogiques, de leurs réponses, des pages ni de leur design. Commentaires courts en français pour les nouveaux contrats.

## Vérifications locales
Node 24.24.0 :
- `npm test` : réussi intégralement (101 commandes enchaînées), dont les 24 examens de référence réussis, les preuves et récompenses uniques, et la restauration exacte.
- Suites index, fragments, métadonnées, notation et preuves : 129/129 tests réussis, inclus dans la suite complète. Ajout d'un test de validation effective des 1 080 brouillons, des récompenses archivées, des récompenses non prouvées et des identifiants invalides. Parité des questions comparée à la banque complète, et non à la façade elle-même.
- `build-exam-index.mjs --check` et `build-exam-chunks.mjs --check` : 24 examens, 1 080 questions, 24 fragments.
- `npm run test:runtime-exams` : 24/24 examens à 100, 24 preuves et récompenses uniques, restauration exacte. `npm run test:volume` : 1 000 tentatives, 14 605 401 octets simulés, zéro lecture globale des réponses et 10 historiques restaurés (double Node, aucun quota natif certifié).
- `tests/server-isolation.mjs` et `tests/worker-server-isolation.mjs` : réussis ; `tests/ci-browser-shards.test.mjs` : 15/15.
- Production : 36 contrôles d’intégrité et d’épinglage réussis ; manifeste de la candidate et du rollback vérifiés intégralement. Import ESM de l'index depuis le package et précache vérifiés par le test de production.
- Playwright/Chromium local : 9/9 tests issus des suites existantes (session examen / reprise, parcours IndexedDB / concurrence / preuve, PWA hors ligne), chacun en desktop, mobile et compact.
- Playwright/Chromium local sous chemin production : 4/4 (candidate, rollback A→B→A→B, transition RC2.15 avec ancien onglet, archive main historique sans ancien onglet contrôlé).
- Les navigateurs locaux emploient Chromium embarqué ; Firefox, WebKit et l’ensemble des shards Browser restent à valider sur GitHub Actions. Aucun test ignoré ou désactivé dans le workflow.

## Empreintes de release
Candidate : 84 fichiers au manifeste (au lieu de 82).
- SHA-256 du manifeste : `2583e162e113c3b769a1ac1178a9c9dce34e337253ca23812300b0f13a17d5f6`
- Release : `v81-rc221-shellguard-ac8292b3e1d8dda7eabec1538db3150c3843cf344ed4417c0121aeef4008a921`
Rollback : 76 fichiers, identité historique `v81-rc221-shellguard`, manifeste inchangé : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

## Bilan et limites
- Pédagogique et linguistique : aucune divergence introduite dans les contenus (aucun fichier content modifié).
- Technique : aucun défaut bloquant détecté par les contrôles locaux pour l'intégration limitée des métadonnées. Validation GitHub requise avant la suite.
- Coût transitoire : 22 703 octets pour l'index runtime et 911 octets pour la façade, soit +23 614 octets statiques non compressés. Les banques complètes demeurent chargées. Aucun gain réseau revendiqué ; le benchmark global sera réalisé après la séparation effective.
- Éléments bloquants pour le chargement différé complet, mais non pour D.1 : orchestration asynchrone des validations de preuves, contrôle de révision transactionnelle et traitement des erreurs au démarrage. Ne pas supprimer les banques avant cette intégration. Le chargeur prototype doit également garantir l'immutabilité des octets vérifiés avant le calcul asynchrone de l'empreinte.
- Les vérificateurs de déploiement historiques restent inchangés : cette étape ne constitue pas une autorisation de publier.

## Installation
Appliquer le ZIP à la racine du dépôt local develop (pas de sous-dossier supplémentaire). Ne supprimer aucun fichier. 9 fichiers remplacés, 5 nouveaux (dont cet audit), 0 suppression. Commit proposé :
`refactor(exams): integrate runtime metadata index (V0.83 D2C3D1)`
Après le push, attendre le succès des neuf jobs Validation, y compris production-package. Ne pas merger main. Étape suivante : D.2.C.3.D.2 — intégration progressive des validations de preuves et des transactions avec contrôle de révision.
