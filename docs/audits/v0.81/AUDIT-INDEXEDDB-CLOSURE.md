# Audit transversal de clôture — IndexedDB / RC2.19
23 décembre 2026. Base exacte : archive complète RC2.19, qui inclut le correctif CI RC2.18. L'utilisateur confirme que les tests RC2.19 sont passés sur GitHub (journaux/identifiant de workflow non fournis). Aucun déploiement ni activation production.

## Décision de clôture
GO poursuite des développements fonctionnels et pédagogiques sur develop. Le lot de construction du stockage IndexedDB est gelé : on ne prolonge pas les RC techniques pour des tests déjà validés. NO GO activation IndexedDB en production. Le code d'exploitation et le contenu de la RC2.19 restent identiques ; livraison de clôture uniquement : documentation, fixtures et tests. Version applicative et cache inchangés.

## Vérification des scénarios
| Domaine | Résultat et preuve |
|---|---|
| Migration historique et conservation du fichier de référence | RC2.16–19 : migration/idempotence, données historiques intactes, transactions atomiques |
| Écritures pédagogiques et concurrence | Matrices natives précédentes, tests runtime : CAS, génération, verrou, réponse ciblée |
| Examens officiels | 24/24 à 100 dans le double Node, 24 preuves et récompenses uniques, restauration exacte ; pas 24 examens complets joués par clics sur appareils physiques |
| Charge logique | 1 000 tentatives, 14 605 401 octets, dix historiques de 100 ; zéro lecture globale lors des écritures ciblées de pratique/révision/préférence/brouillon (double Node) |
| Réconciliation et récupération externe | RC2.17/19 : choix explicite, source obsolète refusée, archives transactionnelles, examen suspendu repris, base non vide jamais écrasée |
| Résilience | RC2.18/19 : transaction native annulée, crash rendu confirmé localement avec reprise, garde témoin et diagnostic, blocage après disparition ; pas de garantie contre effacement complet |
| Service Worker / rollback | RC2.19 : transition native locale RC2.18 → RC2.19 → RC2.18, ancienne ressource isolée, cache unique, réponse conservée. Pas une recette sur GitHub Pages |
| Isolation production / develop | Nouveau scénario navigateur sur la même origine : données LocalStorage production et IndexedDB develop distinctes après rechargement, historique develop inchangé |
| Quota | Pannes injectées dans le double Node ; quota artificiel Chromium abaissé mais commit accepté. Le probe facultatif échoue explicitement : incertitude sur le mécanisme de quota natif, pas une preuve de défaut de rollback |
| Déploiement physique | Appareils Safari iOS / Android réels, vrai profil PWA, éviction et perte complète non vérifiés |

## Correction de la recette
Dans l'archive de référence, les deux scripts indépendants runtime-exams et runtime-volume utilisaient un double LocalStorage sans setItem. L'exécution du premier sur la base exacte reproduit TypeError lors de l'écriture du témoin. Le journal GitHub de l'utilisateur n'étant pas fourni, on ne déduit pas la configuration du dépôt réel. Nouveau double complet avec Map et comportement de chaînes, partagé par les deux scripts, sans modifier l'application. Les assertions fonctionnelles et les objectifs des tests sont conservés.

## Audit qualité
- Pédagogique et linguistique : contenus, référentiels, barèmes et moteurs byte-identiques par rapport à RC2.19 ; aucun nouveau module, aucune nouvelle analyse linguistique. Le manifeste pédagogique enrichi de cette base contient 20 modules (5 A1 chacun pour pt-BR, es, en, ja) et 4 bilans cumulatifs ; les 518 modules sont l'objectif produit, pas un catalogue complet livré.
- Technique : commentaires français pour les nouveaux tests, CI native élargie à l'isolation, aucun fichier supprimé, aucun changement de code d'exploitation.
- Gravité négligeable : ordre JSON à la restitution, équivalence sémantique vérifiée.
- Important / non bloquant pour develop : performances de montée en charge plus grande, quota réel et éviction (AUD-22/AUD-30 atténués, non clos intégralement). Le produit local nécessite des exports indépendants.
- Bloquant production : preuve sur appareils réels, traitement des anciennes versions déjà installées lors de la bascule réelle, effacement total de l'origine non détectable, test de quota natif effectif, procédure de migration vers le namespace production non implémentée et GO explicite. Voir INDEXEDDB-PRODUCTION-GATE.md.

## Suite recommandée
Reprendre les évolutions pédagogiques sur develop en laissant le stockage gelé. Proposition de premier incrément : module A1-6 portugais brésilien, puis alignement espagnol/anglais/japonais, avec audit pédagogique, linguistique et technique par module et prérequis maintenus. Le choix du contenu reste à cadrer ; français/italien et les niveaux supérieurs demeurent dans la roadmap, non livrés par cette clôture.

## Recette exécutée sur la livraison de clôture
| Commande / scénario | Résultat |
|---|---|
| npm test | 89 commandes, code 0 |
| npm run test:runtime-exams | 24/24 examens, 24 preuves, récompenses uniques, restauration exacte |
| npm run test:volume | 1 000 tentatives, 14 605 401 octets, dix historiques, aucune lecture globale des chemins ciblés |
| Isolation UI Chromium | 3/3 desktop, mobile émulé et compact |
| Matrice native Chromium | 17/17, crash rendu confirmé |
| Charge native dans cette matrice | 1 000 tentatives, 14 605 401 octets, restauration 2 366,5 ms, écriture 1 ms, historiques conservés. Indication locale, pas une SLA |
| Probe optionnel quota | NON CONCLUANT, code 1 volontaire : en profil jetable persistant, limite demandée et rapportée 70 773 octets, l'écriture test a malgré tout été commitée. La tentative en contexte isolé non persistant avait également accepté l'écriture. Le test ne démontre ni quota effectif ni perte de données ; la panne native et l'éviction restent des risques ouverts. |

La suite CI complète, Firefox/WebKit de la livraison de clôture et appareils réels n'ont pas été rejoués localement. Les logs GitHub RC2.19 déclarés passants par l'utilisateur ne constituent pas une preuve indépendante de cette livraison. 
