# V0.83 — D.2.C.3.D.3.D : suppression du chargement systématique des banques historiques

## Base et périmètre
C.3 confirmée verte par l’utilisateur (archive SHA-256 23d95d893cd957ad553a8be4e6eb325f49b82ed676b20d0059a8d1e8eae4fee7). Travail sur une copie locale reconstruite ; aucune modification du dépôt distant. Intégration dans develop exclusivement.

## Architecture et compatibilité
- Séparation des services historiques et des noyaux de stockage/indexation/progression : six nouveaux fichiers, façades historiques conservées pour les outils et clients non protégés.
- Les écrans protégés ne dépendent plus statiquement des deux banques monolithiques ; chargement dynamique de la façade historique uniquement en environnement non protégé. Le moteur protégé exige toujours les fragments préparés et vérifiés, sans repli sur la correction monolithique.
- Import de sauvegarde : validation provisoire suivie du rejeu obligatoire des preuves avant acceptation, puis nouvelle validation par le backend avant écriture. Parité des schémas 1, 2 et 3 et refus des preuves invalides vérifiés.
- Un seul stockage de page pour le pilote ; gardes d'environnement déplacées avec adaptation du générateur de production.
- Service worker : les banques historiques ne sont plus précachées ni servies depuis le cache protégé ; elles restent présentes dans le dépôt et le paquet pour compatibilité historique et outils en ligne. Les 24 fragments vérifiés restent précachés afin de garantir les examens hors connexion. Aucun fichier supprimé.
- Audit pédagogique et linguistique : contenu canonique, barèmes, seuils, XP, preuves, textes et mise en forme des cours inchangés. Aucun changement de design. Audit technique : commentaires courts en français pour les nouvelles interactions non évidentes ; vérifications de stockage, migration et rollback conservées.

## Mesures reproductibles
Graphe statique des importations et réexportations JavaScript, fichiers uniques, octets bruts, hors imports dynamiques, compression HTTP, CDN et temps d'exécution. Pour la carte : union de app.js et exam-entry.js ; pour la formation : pilot.js.
| Indicateur | C.3 | D.3.D | Réduction |
|---|---:|---:|---:|
| JS statiquement référencé, carte | 962 268 octets (41 fichiers) | 434 693 octets (37 fichiers) | 54,83 % |
| JS statiquement référencé, formation | 815 564 octets (41 fichiers) | 287 785 octets (37 fichiers) | 64,72 % |
| Précache protégé (somme des tailles des ressources) | 5 395 230 octets (115 entrées) | 4 880 595 octets (119 entrées) | 9,54 % |

Les banques représentent ensemble 517 821 octets bruts. Ces mesures ne sont ni des volumes effectivement transférés sur le réseau ni des durées observées. La prochaine étape doit mesurer à environnement identique le démarrage à froid/chaud et les navigations vers l'examen.

## Recette locale
- npm test : 102 commandes validées, 154/154 tests des six suites dédiées. Nouveau contrôle du graphe d'importation des écrans ; après ajout des assertions supplémentaires de parité des sauvegardes, suite ciblée rejouée : 19/19.
- test:runtime-exams (double Node) : 24/24 examens à 100, brouillons ciblés, preuves et récompenses uniques, restauration exacte.
- test:volume (double Node) : 1 000 tentatives, 14 605 401 octets, dix historiques restaurés, zéro lecture globale des écritures ciblées.
- Chromium local : 22/22 scénarios de stockage natif ; 8/8 scénarios historiques du pilote et des examens sur profil desktop ; 4/4 scénarios candidate et transitions historiques/rollback validés lors du dernier rejeu complet (19,6 s). Un premier essai avait révélé une erreur dans le test renforcé : accès à la propriété Request.url native corrigé, sans modification supplémentaire du moteur.
- Le test de production bloque les URL des deux banques, observe les requêtes et le CacheStorage, démarre la formation, ouvre l'examen et la carte hors ligne.
- Deux contrôles d'isolation serveurs, 15 contrôles de sharding et 36 contrôles de publication validés.
- Firefox, WebKit natifs et matrice intégrale CI : à valider sur GitHub Actions. Aucun test supprimé ou ignoré et aucun timeout augmenté.

## Empreintes épinglées
- Candidate : 122 fichiers au manifeste, SHA-256 558aa89be2c1e632f0a169388964764b58b4ec69eae4d5f769f77319a0b05ec8.
- Identité : v81-rc221-shellguard-b9a60bbf4edf4b471ed1a215d5daa568d945dcc480e88cb7050d20015cf1af60.
- Rollback : 76 fichiers, identité v81-rc221-shellguard, manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.
- Vérification de publication stricte conservée, nouvelle recette versionnée ; ne pas remplacer manuellement les anciennes empreintes.

## Intégration
18 fichiers remplacés, 9 ajoutés, 0 supprimé. Copier également le dossier caché .github : le workflow validate.yml doit appeler la nouvelle recette D.3.D.
Commit proposé : perf(exams): remove eager legacy bank loading (V0.83 D2C3D3D).
Validation GitHub Actions sur develop avant toute étape suivante. Aucune anomalie bloquante locale restante ; validation multinavigateur encore requise.
