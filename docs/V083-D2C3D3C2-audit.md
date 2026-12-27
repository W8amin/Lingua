# V0.83 — D.2.C.3.D.3.C.2 : découplage du validateur historique

## Base et périmètre
C.1 confirmée verte par l'utilisateur, archive différentielle SHA-256 1ac324570778bc3de8a87fea1cfed2044669b81f70b132b2bba7ceadff20ff49. Copie locale reconstituée ; aucun changement distant. Préparation de la suppression progressive des banques monolithiques, sans supprimer leurs consommateurs historiques à ce stade.

## Modifications
- Règles structurelles communes extraites dans storage-validation.js, indépendantes du rejeu synchrone historique. Le validateur exige une réponse strictement vraie du contrôleur de correction ; sinon il refuse. La façade storage.js conserve le contrat synchrone et son rejeu exact.
- Le contrôleur différé collecte les instantanés à rejouer dans des fragments vérifiés : les historiques informatifs ne constituent jamais une preuve permanente. La normalisation privée est provisoire jusqu'à validation intégrale de la sortie ; elle n'est jamais retournée ni écrite avant cette étape.
- IndexedDB protégé : validation différée des lectures et des sorties de mutation, migration, restauration, réconciliation et récupération externe ; encodage interne réservé aux données vérifiées. La récupération externe valide le fichier avant normalisation. Révision, époque, comparaisons des octets et atomicité des écritures préservées. Aucun fragment attendu dans une transaction d'écriture.
- Sauvegarde manuelle : preuve vérifiée avant copie, contrôle de révision et de contenu au commit ; refus d'une sauvegarde obsolète ou d'un référentiel indisponible.
- Cache et recette de publication actualisés. Aucune modification du schéma, des données pédagogiques, du design ou des verrous métier. Les vérificateurs historiques sont conservés.

## Recette
- npm test : 102 commandes validées, 151/151 tests des six suites dédiées. Quatre nouveaux cas : contrôleur structurel obligatoire, indépendance des imports directs du gate, parité/migration et refus des preuves altérées, sauvegarde manuelle indisponible et reprise, concurrence lors de la sauvegarde (l'indépendance et le contrôleur sont vérifiés dans le même cas).
- test:runtime-exams : 24/24 examens à 100, brouillons ciblés, preuves et récompenses uniques, restauration exacte (double Node).
- test:volume : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés, zéro lecture globale des écritures ciblées (double Node).
- Chromium local : 22/22 scénarios de stockage natif ; 4/4 candidate, rollback et transitions historiques.
- Deux contrôles d'isolation serveurs, 15/15 contrôles de sharding, 36 contrôles de publication validés.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun test supprimé ou ignoré, aucun timeout augmenté.

## Empreintes
- Candidate : 115 fichiers, manifeste SHA-256 7933a4cf9908c0d836f8204b8fe53715a5f63ff72a258fb9cc4785b33ad3585b.
- Identité : v81-rc221-shellguard-731f9131470ef98fe26d5d7bc71fd3f1f2ad3775302f1a3b4c5bc5554ee7e9cd.
- Rollback : 76 fichiers, identité v81-rc221-shellguard, manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, réponse, correction, pondération, seuil, récompense ou design modifié. Documentation courte en français. Aucun blocage local détecté. La validation GitHub complète reste bloquante avant C.3.
Le contrôle d'examen actif et les mutations synchrones historiques, ainsi que d'autres consommateurs (progression, correction officielle, stockage historique), conservent leurs dépendances. Aucun gain réseau ou de démarrage revendiqué. La prochaine étape doit isoler les consommateurs synchrones avant de supprimer les imports monolithiques ; ne pas assimiler ce découplage à la suppression de la banque.

## Installation
Patch différentiel à la racine de develop : 8 fichiers remplacés, 4 nouveaux, aucune suppression. Remplacer impérativement le fichier caché .github/workflows/validate.yml par celui du patch. Ne pas modifier les empreintes des recettes historiques.
Commit : `refactor(storage): decouple validation from historical exam banks (V0.83 D2C3D3C2)`.
Attendre les neuf jobs de Validation et la recette épinglée C.2. Pas de merge main.
