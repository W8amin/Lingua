# V0.83 — D.2.C.3.D.2 hotfix : synchronisation et hydratation IndexedDB

## Constat et périmètre
Deux échecs signalés sur develop après D.2.C.3.D.2 :
- Firefox : examen terminé et résultat 100/100 visible dans le premier onglet ; le sélecteur de langue du second reste désactivé après 5 s.
- WebKit : après restauration native de 1 000 tentatives et rechargement, le statut initial reste affiché après 5 s au lieu de « IndexedDB active ».

La base de travail correspond au précédent ZIP D.2.C.3.D.2 appliqué à la source locale D.2.C.3.D.1 (SHA-256 du ZIP : bb4137dc7eaa5a477bfa9ef2b071dc2638b98274d1f8ab44beb16c4a6750fdaf). Les screenshots seuls ne permettent pas de certifier la cause exacte sur les deux moteurs ; les fragilités ci-dessous sont établies par inspection et les régressions de concurrence sont testées localement. Pas de modification du dépôt distant.

## Correctif
1. Le rafraîchissement et la lecture fraîche prennent le même Web Lock que les écritures. Pas de verrou imbriqué : un écrivain déjà sous verrou appelle directement le rafraîchissement interne. Le regroupement des notifications BroadcastChannel évite une file de lectures pour chaque brouillon, en conservant la dernière notification et une reprise bornée en cas de contention.
2. Un instantané obsolète à la suite de trois changements de révision n'est plus assimilé à une corruption lors d'un rafraîchissement : rejet de la lecture, cache antérieur intact, prochaine lecture possible. Les vraies erreurs d'intégrité et divergences historiques continuent de bloquer. Comparaison exacte des données à révision identique, et recontrôle de révision/époque avant adoption. Le CAS de mutation et le verrou d'examen restent obligatoires.
3. Les caches bornés de vérification synchrone et différée mémorisent la correction exacte (module, scores, réponses, détails, version), sans la date de tentative, qui est vérifiée séparément pour chaque ligne. Les 1 000 tentatives du scénario de volume contiennent 10 groupes de corrections identiques, avec dates différentes. Réduit les rejeux inutiles, sans faire d'une note seule une preuve ni élargir les corrections acceptées.
4. Supprime uniquement le travail redondant lors d'une lecture : validation synchrone de chaque clé et vérification différée obligatoires, sans construire des registres destinés à l'écriture ; adoption du résultat de l'instantané déjà vérifié sans répéter la validation synchrone. Les écritures gardent les validations et la construction des registres nécessaires.
5. Le nom du cache develop est incrémenté ; recette de publication réépinglée. Le test de volume journalise le temps jusqu'au statut prêt, sans changer l'assertion ni ses délais. Aucune modification du nombre de workers, shards ou tests existants.

## Tests locaux
- Node 24.24.0 : npm test réussi (102 commandes). 138 tests des six suites index/fragments/métadonnées/notation/preuves/transactions, dont quatre ajoutés à ce hotfix : verrou pendant le digest, notifications groupées, reprise après trois conflits de révision simulés, dates distinctes et altérations refusées.
- Deux nouveaux scénarios de synchronisation échouent lorsqu'ils sont exécutés sur la base D.2.C.3.D.2 sans correctif. Double IndexedDB et verrou simulés : ils établissent les propriétés de concurrence ciblées, pas la conformité native de Firefox ou WebKit.
- test:runtime-exams : 24/24 examens à 100, preuves/récompenses et restauration exacte.
- test:volume : 1 000 tentatives (14 605 401 octets), 10 historiques restaurés ; zéro lecture globale des écritures ciblées de pratique/révision/préférence/brouillons (double Node).
- Chromium local natif : 19/19 scénarios du profil cross-browser, y compris les cinq tests ciblés (dont les deux suites montrées en erreur sur d'autres moteurs), reprise après crash, récupération et isolation. Lors du run ciblé précédent : 5/5.
- Chromium local candidate : 4/4 scénarios, dont transition historique, rollback A→B→A→B et réouverture hors ligne.
- Deux contrôles d'isolation serveurs, 15/15 contrôles de sharding, 36 contrôles de publication : validés.

### Mesures indicatives Chromium local
Même exécutable local, un worker, 1 000 tentatives, 14 605 401 octets.
| Mesure | Avant (1 run) | Après (2 runs : ciblé / matrice locale) |
| --- | ---: | ---: |
| Restauration | 2 069,9 ms | 759,2 / 1 333,4 ms |
| Écriture ciblée | 0,9 ms | 0,7 / 1,2 ms |
| Rechargement jusqu'au statut IndexedDB actif | non instrumenté | 656 / 859 ms |
| Durée du scénario natif | 4,2 s | 2,1 / 3,0 s |

Ces observations ne constituent pas un benchmark stabilisé ni une mesure Safari/WebKit. Le Chromium local passait déjà avant correctif ; les deux symptômes originaux restent à vérifier sur leurs moteurs respectifs. Aucun timeout augmenté, aucune assertion remplacée, aucun skip ajouté.

## Empreintes du package
- Candidate : 111 fichiers au manifeste ; SHA-256 du manifeste : 686df8e09d9e62f0dc325d57800fa71da8c7ba0ddb8c0cc50652a358098a387e.
- Identité : v81-rc221-shellguard-d94417b116aca478676c3f424a0b6254c70de3bc12683891a4dff06029d6b02f.
- Rollback de référence : 76 fichiers, identité v81-rc221-shellguard ; SHA-256 du manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.

## Audit pédagogique, linguistique et technique
Aucun cours, exercice, règle pédagogique, barème, page, style, format de sauvegarde ou règle de validation des preuves modifié. Aucune migration supplémentaire. Commentaires courts en français sur les nouvelles règles. Aucune régression bloquante détectée localement. La CI native Firefox/WebKit reste un critère bloquant avant de reprendre D.2.C.3.D.3 et avant tout merge main. Si un échec persiste, fournir le trace.zip et error-context.md du job storage-cross-browser concerné pour diagnostiquer la cause exacte. La suppression des banques historiques reste hors périmètre.

## Installation
Patch différentiel à extraire à la racine du dépôt local develop : 11 fichiers remplacés, 3 nouveaux (deux vérificateurs de recette et cet audit), 0 suppression. Conserver les anciens vérificateurs. Ne pas imbriquer un dossier ZIP dans le projet.
Commit : `fix(storage): serialize refreshes and reuse verified corrections (V0.83 D2C3D2 hotfix)`.
Attendre les neuf jobs Validation, notamment les trois moteurs storage-cross-browser et production-package. Pas de merge main.
