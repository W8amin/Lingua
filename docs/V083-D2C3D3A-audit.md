# V0.83 — D.2.C.3.D.3.A : notation interactive sur référentiel vérifié

## Base et périmètre
Hotfix D.2.C.3.D.2 (ZIP SHA-256 b881d17b9e5077b200c861529b5daae5fcc4ec16d66719db80adaeeea255fa1a), dont l'utilisateur confirme la CI validée. Copie locale reconstituée, pas de contrôle du dépôt distant ni de modification distante. D.3 est découpé en sous-étapes afin de ne pas migrer simultanément l'interface et les validations historiques.

## Changements intégrés
- Le pilote protégé (develop, préproduction, candidate) ouvre uniquement le fragment de l'examen sélectionné, vérifié par le chargeur SHA-256 existant. Les écrans de début, reprise, suspendu, nouvelle tentative, résultat et bilan utilisent le référentiel immuable. La navigation vers un autre écran invalide un chargement en cours ; aucun écran obsolète ne peut remplacer la vue courante.
- Référentiel indisponible ou incohérent : aucun début/finalisation d'examen depuis cet écran. Une tentative existante garde ses réponses et son verrou. Réessai ou rechargement explicite ; aucun repli sur un référentiel non vérifié.
- Le moteur de notation différée précédent est déplacé dans le runtime. Les outils et le moteur partagent les mêmes fonctions. La préparation asynchrone du référentiel précède la transaction ; la notation officielle du pilote reste synchrone dans la transaction sur ses réponses fraîches, avec génération, prérequis, score, seuils et récompense contrôlés. Le mode protégé exige un fragment déjà vérifié ; aucun résultat issu de l'interface n'est accepté seul. Le mode synchrone historique reste intact pour la compatibilité et les autres consommateurs.
- La validation synchrone globale et la vérification différée des preuves de D.2.C.3.D.2 restent obligatoires lors des commits. Le service worker précache le nouveau service et conserve tous les fragments. Nouveau nom de cache develop et nouvelle recette épinglée, mêmes jobs et mêmes shards.

## Tests locaux
Node 24.24.0 : npm test (102 commandes) réussi, 139/139 tests des six suites dédiées. Parité des 24 examens (20 modules, quatre bilans) : 96 jeux de réponses (correctes, incorrectes, mixtes, manquantes), sur le moteur asynchrone et sur la notation préparée synchrone ; prérequis, identifiants invalides et capture avant attente. Test supplémentaire : refus de finaliser sans préparation ou après échec du digest, aucune modification persistée, notation falsifiée refusée, réussite exacte après préparation.
- test:runtime-exams : nouvelle route préparée pour les 24 examens ; 24/24 à 100, brouillons ciblés, preuves/récompenses uniques et restauration exacte (double Node).
- test:volume : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés ; zéro lecture globale des écritures ciblées (double Node).
- Chromium local : 20/20 scénarios de la matrice native. Nouveau scénario : empreinte invalide avant début, absence de mutation, navigation pendant chargement, reprise d'une tentative avec brouillon conservé et verrou après reload. Les cinq scénarios runtime ont été relancés après ajustement final du chemin d'affichage en erreur.
- Chromium desktop/mobile/compact : 27/27 scénarios examen et accessibilité RC11.
- Recette candidate/rollback Chromium : 4/4, dont ouverture de l'examen hors ligne (nouvelle assertion), transition historique, rollback A→B→A→B et réouverture hors ligne.
- Deux contrôles d'isolation serveurs, 15/15 contrôles de sharding, 36 contrôles de publication : validés.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun timeout augmenté, aucun test supprimé ou ignoré. Pas de revendication d'un gain de durée tant que les banques historiques et les JSON pédagogiques restent présents.

## Empreintes
- Candidate : 112 fichiers au manifeste, SHA-256 3b8e809243cae66357021e8d6299d0bc5b49f9d69355be87ecaaa90ec952b396.
- Identité : v81-rc221-shellguard-2f322553e65fff4214b29d6e8af7d7eecdf120fe5f7686fee9f5175767849cfd.
- Rollback : 76 fichiers, identité v81-rc221-shellguard et manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.
- Candidate : 3 158 octets supplémentaires hors manifeste ; coût temporaire. Aucun contenu pédagogique modifié.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, question, réponse, correction, pondération, seuil, progression, design ou format de données modifié. Les seuls nouveaux libellés sont ceux du chargement et du refus du référentiel. Commentaires courts en français ; pas de régression bloquante détectée localement. Le contrôle final Firefox et WebKit reste bloquant avant la prochaine sous-étape.
La banque complète reste importée pour le validateur synchrone, la cohérence historique, les anciens chemins de mutation et le bilan de progression. La suppression physique de ces banques et l'allègement final du shell ne sont donc pas réalisés. D.3.B : séparer les consommateurs de métadonnées et les opérations historiques de la banque complète, sans affaiblir les preuves. Puis mesurer le gain de chargement lors de la suppression effective.

## Installation
Patch différentiel à la racine de develop : 10 fichiers remplacés, 4 nouveaux (service de notation, deux vérificateurs de recette et audit), zéro suppression. Conserver les anciens vérificateurs.
Commit : `refactor(exams): use verified fragments in interactive grading (V0.83 D2C3D3A)`.
Attendre les neuf jobs Validation, notamment les trois moteurs storage-cross-browser et production-package. Pas de merge main.
