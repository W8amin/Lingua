# V0.83 — D.2.C.3.D.3.C.3 : isolation des mutations synchrones

## Base
C.2 confirmée verte par l’utilisateur (archive SHA-256 8d7f25f1c4f7e30c30f2e866ab123fb6b7ac2bf1614165d1442cb080d92e3d66). Travail sur une copie locale reconstruite ; aucune modification du dépôt distant.

## Modifications
- Le pilote utilise la validation provisoire uniquement dans un contexte de mutation IndexedDB protégé et révocable. Le contexte est associé à son validateur par WeakMap, et non par un indicateur arbitraire fourni par l'écran. Les clients historiques non protégés conservent leur rejeu synchrone.
- Les contrôles structurels collectent les corrections des valeurs intermédiaires acceptées. Pour toute mutation non annulée, chaque correction collectée est rejouée sur fragment contrôlé avant le commit, y compris si sa valeur a ensuite été remplacée. La sortie entière est également validée. Un retour false annule sans écriture ; aucun contexte actif ne subsiste lors du digest.
- Contrôles de révision, époque, octets exacts et source historique inchangés. Aucun chargement de fragment dans une transaction d'écriture. Les callbacks ne sont pas rejoués.
- Le verrou d’examen est lu dans une copie intégralement vérifiée lors des restaurations, réconciliations et mutations. La récupération externe valide aussi l'état pédagogique historique par fragments avant d'évaluer le verrou (refus conservatoire si fragment indisponible). Les clés non officielles et révisions utilisent le validateur commun sans rejeu historique.
- Le pilote de l'interface transmet directement le contexte protégé non préfixé ; la correction officielle utilise toujours le fragment préparé, sans fallback historique. Le cache actif n'adopte que les sorties vérifiées du backend, y compris après annulation. Aucun changement de format, de règles de correction ou de seuils.
- Nouveau module précaché et recette de publication épinglée. Les recettes anciennes sont conservées.

## Recette locale
- Node 24.24.0 : npm test, 102 commandes validées, 153/153 tests des six suites dédiées. Deux nouveaux tests : correction intermédiaire falsifiée et remplacée (refus global, annulation et révocation) ; finalisation via contexte protégé et fragment préparé, indisponibilité du référentiel sans écriture puis succès.
- test:runtime-exams (double Node) : 24/24 examens à 100, brouillons ciblés, preuves et récompenses uniques, restauration exacte.
- test:volume (double Node) : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés, zéro lecture globale des écritures ciblées.
- Chromium local : 22/22 scénarios de stockage natif, 4/4 candidate et transitions historiques/rollback.
- Deux contrôles d’isolation serveurs, 15/15 contrôles de sharding, 36 contrôles de publication validés.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun test supprimé ou ignoré, aucun timeout augmenté.

## Empreintes
- Candidate : 116 fichiers au manifeste, SHA-256 0c9306e19cdd93e158a4dd2c253c563daae2c569e816f91df463f6299f6b2999.
- Identité : v81-rc221-shellguard-ebac691de7139e6a5c0960f9b96e7464f3c7f1e74c80568ac8d6083b62ffd8aa.
- Rollback : 76 fichiers, identité v81-rc221-shellguard, manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, réponse, correction, pondération, seuil, récompense ou design modifié ; commentaires courts en français. Aucun blocage local identifié. Validation GitHub complète bloquante avant D.3.D.
Limites : les imports statiques historiques existent encore pour les anciennes façades et les outils. Les fragments restent précachés comme précédemment ; aucun gain de démarrage, de poids transféré ou de temps d'exécution n'est revendiqué à cette étape. Les états intermédiaires sont contrôlés de manière conservatoire, ce qui peut ajouter du travail pour une mutation complexe. La suppression des imports monolithiques et la mesure comparative sont les jalons suivants.

## Installation
Patch différentiel à la racine de develop : 9 fichiers remplacés, 4 nouveaux, aucune suppression. Remplacer impérativement .github/workflows/validate.yml (dossier caché) ; ne pas modifier manuellement les empreintes des recettes historiques.
Commit : `refactor(storage): isolate synchronous mutations (V0.83 D2C3D3C3)`.
Attendre les neuf jobs de Validation et la recette épinglée C.3. Pas de merge main.
