# V0.83 — D.2.C.3.D.3.C.1 : preuves vérifiées sur les voies de récupération

## Base et périmètre
D.2.C.3.D.3.B confirmée verte par l'utilisateur (archive différentielle SHA-256 70c5e34aa80cb17d8a119102096db29fd8f825ee1f5e4e2d74de722fea3210bf). Copie locale reconstituée, pas de contrôle du dépôt distant ni de modification distante.
La phase C est scindée : C.1 sécurise les dernières voies de réconciliation/récupération avant C.2, qui devra isoler les validations synchrones historiques.

## Modifications
- Réconciliation : capture des deux sources et de la révision, validation historique existante et rejeu par fragments vérifiés hors transaction, diagnostic de nouveau comparé aux sources courantes. Une source historique invalide ou dont le référentiel manque est signalée ; elle peut être archivée mais pas activée. La source IndexedDB conservée est obligatoirement vérifiée.
- Confirmation : copie du diagnostic, nouvelle vérification indépendante des valeurs déclarées par l'appelant, contrôle exact des enregistrements, de la révision, de l'époque et de la source brute au commit. Aucune attente de digest dans une transaction d'écriture. Le verrou d'examen et les deux archives sont préservés.
- Récupération externe : diagnostic asynchrone, capture du fichier, vérification des preuves, refus si référentiel indisponible et contrôle des sources avant création d'une base exclusivement vide. Le diagnostic reste privé au runtime ; pas de restauration implicite.
- Aucun changement de format, récompense, seuil, contenu pédagogique ou publication. Cache actualisé et nouvelle recette épinglée ; anciens vérificateurs conservés.

## Recette locale
- Node 24.24.0 : npm test, 102 commandes validées, 147/147 tests de six suites dédiées. Six nouveaux cas de récupération : fragment indisponible, reprise, source modifiée lors du digest, révision concurrente, archivage de la source non activée et refus de création.
- test:runtime-exams (double Node) : 24/24 examens à 100, brouillons ciblés, preuves/récompenses uniques, restauration exacte.
- test:volume (double Node) : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés, zéro lecture globale des écritures ciblées.
- Chromium local : 22/22 scénarios de stockage natif, dont un nouveau scénario UI de récupération d'un export avec preuve réelle : échec du digest, bouton de restauration désactivé, nouvel essai réussi et preuve/récompense conservées.
- Candidate/rollback Chromium : 4/4 (migration, hors ligne, transition, aller-retour du rollback). Deux contrôles d'isolation serveurs, 15/15 contrôles de sharding, 36 contrôles de publication validés.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun timeout augmenté, aucun test supprimé ou ignoré. Les deux tests de refus en production ont été adaptés au contrat asynchrone, sans retirer leur assertion.

## Empreintes
- Candidate : 114 fichiers au manifeste, SHA-256 66f0132d74f92958b541bc10593512e32aedb22a67f031ffd3f52b805a15c0f8.
- Identité : v81-rc221-shellguard-a1063dd9fa576c3a1b71bebe5419d334818c924556468105bf7b7037ab04be44.
- Rollback : 76 fichiers, identité v81-rc221-shellguard et manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, question, réponse, correction, pondération, seuil ou design modifié. Commentaires courts en français ; aucun blocage local détecté. La vérification complète du pipeline GitHub reste bloquante avant C.2.
Le validateur synchrone historique reste obligatoire et charge encore les banques transitivement. Aucun gain de performance revendiqué. La sauvegarde manuelle et les autres consommateurs synchrones doivent encore être considérés lors de C.2. Cette étape renforce les garanties nécessaires avant d'enlever cette dépendance.

## Installation
Patch différentiel à la racine de develop : 9 fichiers remplacés, 3 nouveaux (deux vérificateurs et cet audit), zéro suppression.
Commit : `fix(storage): verify recovery proofs before commit (V0.83 D2C3D3C1)`.
Attendre les neuf jobs Validation, en particulier les trois moteurs storage-cross-browser et production-package. Pas de merge main.
