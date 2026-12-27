# V0.83 — D.2.C.3.D.3.B : découplage des métadonnées et des règles historiques

## Base et périmètre
D.2.C.3.D.3.A confirmée verte par l'utilisateur (archive différentielle SHA-256 7a43095ed1e1d912ba7ed6bb2b7ad7de0e113495668e5478e45b2258da366d09). Copie locale reconstituée, pas de contrôle du dépôt distant ni de modification distante.

## Modifications
- Un seul adaptateur importe désormais les banques historiques complètes. L'identification des bilans, les prérequis, les récompenses, l'ouverture et la reprise de session, la cohérence du stockage et la migration s'appuient sur l'index léger.
- La règle de forme des tentatives et la reproduction exacte de la correction sont communes aux validateurs synchrones et différés. Les scores, seuils, réponses et instantanés restent contrôlés. Les notes anciennes sans détail restent informatives, jamais une preuve de réussite.
- Conservation du chemin historique pour les utilisateurs existants ; le chemin protégé exige toujours le fragment vérifié pour la notation et la transaction. Aucun changement de format de données, de génération, de verrou, de récompense ou de règle pédagogique.
- Deux nouveaux services précachés ; cache et empreinte de la candidate actualisés. Les anciens vérificateurs de recette sont conservés. Neuf jobs et trois shards inchangés.

## Recette locale
- Node 24.24.0 : npm test, 102 commandes validées, 141/141 tests des six suites dédiées. Références historiques exactes, 128 combinaisons de prérequis des quatre bilans, contrôle de l'absence d'autres imports directs des banques dans src. Les tests existants de migration, intégrité, cohérence et transactions sont conservés.
- test:runtime-exams (double Node) : 24/24 examens à 100, brouillons ciblés, preuves et récompenses uniques, restauration exacte.
- test:volume (double Node) : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés, zéro lecture globale des écritures ciblées.
- Chromium local : 21/21 scénarios de la matrice native finale, dont un nouveau scénario de bilan cumulatif avec vrais prérequis, suspension, rechargement, brouillon et verrou conservés. Une première relance a révélé une course dans le test entre le clic de suspension et le rechargement : le test attend désormais la confirmation de la suspension. Aucun délai augmenté ; nouvelle matrice complète réussie.
- Chromium desktop/mobile/compact : 27/27 scénarios examen et accessibilité RC11.
- Bilan historique desktop : 1/1, notation complète à 100, historique détaillé et nouvelle tentative.
- Recette candidate/rollback Chromium : 4/4, migration, hors ligne, réouverture et aller-retour du rollback.
- Isolation serveurs : deux contrôles ; sharding : 15/15 ; publication : 36 contrôles.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun timeout augmenté, aucun test supprimé ou ignoré.

## Empreintes
- Candidate : 114 fichiers au manifeste, SHA-256 f3b92c5ea3fcc72eb056f6fb6ef0c11dab8d0070c9baa8bd1d491575034b4288.
- Identité : v81-rc221-shellguard-172ce2c94a85bf5fcafb332144bde0ba56190834efb517dcb03c36740b6c3859.
- Rollback : 76 fichiers, identité v81-rc221-shellguard et manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, question, réponse, correction, pondération, seuil, design ou format de données modifié. Les textes et contenus restent identiques. Commentaires courts en français ; aucun blocage détecté dans les validations réussies. CI Firefox et WebKit reste bloquante avant la prochaine sous-étape.
La banque complète est encore importée transitivement par l'adaptateur : aucune revendication de gain de démarrage ou de suppression physique. D.3.C devra traiter les derniers chemins de validation et de récupération historiques, avant la suppression effective et la mesure de performance.

## Installation
Patch différentiel à la racine de develop : 12 fichiers remplacés, 5 nouveaux (deux services, deux vérificateurs de recette, audit), zéro suppression. Conserver les anciens vérificateurs.
Commit : `refactor(exams): decouple metadata and historical proof rules (V0.83 D2C3D3B)`.
Attendre les neuf jobs Validation, notamment les trois moteurs storage-cross-browser et production-package. Pas de merge main.
