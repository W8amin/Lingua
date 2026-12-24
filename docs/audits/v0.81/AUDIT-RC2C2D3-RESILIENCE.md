# V0.81.0-rc.2.18 — RC2.C.2.D.3 — résilience
Base : archive complète RC2.17 ; l'utilisateur confirme le passage des tests GitHub RC2.17, sans journal fourni. Aucun déploiement.

## Invariants et décisions
- Le témoin `lingua-dev:indexed-runtime-established` est écrit après la migration transactionnelle, avant d'autoriser les écritures UI. Il ne fait pas partie des données pédagogiques exportables ni de la comparaison historique. La perte de la base avec témoin présent, ou la présence de données/archives sans marqueur, interdit une migration automatique. L'échec d'écriture du témoin bloque l'initialisation. La disparition simultanée d'IndexedDB et du témoin (effacement complet du site) reste indétectable. Une disparition avant le premier démarrage RC2.18 n'est pas couverte.
- La fermeture anormale ou le changement de version invalidant la connexion empêche la réouverture automatique depuis cette instance. Une version supérieure inconnue ne doit pas être rétrogradée. L'export technique requiert une base lisible au niveau IndexedDB, même si le marqueur ou le décodage sont invalides ; ce JSON n'est pas un format d'import et ne garantit pas la récupération de valeurs étrangères au schéma JSON.
- Le Service Worker develop installe ses ressources avec cache HTTP revalidé/contourné, sert les ressources connues uniquement depuis son propre cache, échoue si elles manquent ; aucune activation forcée, aucune réécriture du cache de shell en cours de vie. Le code de la version précédente, déjà installé, ne peut pas être modifié rétroactivement ; la première transition nécessite clôture des anciens clients. Les dépendances externes (dont Three.js sur la carte) ne sont pas garanties hors ligne ; le pilote est testé séparément. La production conserve sa stratégie précédente.
- Pas de fusion, de suppression de données ou de récupération automatique depuis LocalStorage. Les brouillons non confirmés ne sont pas garantis après crash.

## Repli opérationnel (develop)
1. Suspendre la recette et fermer les autres onglets/applications installées. Ne pas effacer les données du site, ni supprimer IndexedDB ou le témoin.
2. Si possible, exporter la progression standard IndexedDB depuis Mon compte, ou depuis l'écran de protection, puis exporter la source historique séparément ; conserver un fichier indépendant et, si nécessaire, le diagnostic brut. Vérifier la lisibilité et la présence des historiques et réponses attendus. Ne jamais importer le diagnostic brut.
3. En cas d'examen actif, privilégier la reprise et la clôture sur la source valide ; ne pas remplacer un examen en cours. Si les sources divergent, utiliser le diagnostic et la réconciliation RC2.17+ uniquement si la base est lisible et le choix explicite.
4. Si nécessaire, revenir au code RC2.17 sur develop sans suppression des données. Fermer tous les clients pour permettre la mise à jour normale du Service Worker. Vérifier sur un profil de recette isolé avant toute reprise. RC2.17 ne connaît pas le témoin : ne pas revenir à cette version si la base a disparu ou est inconnue. Ne jamais basculer simplement sur LocalStorage obsolète.
5. Si la base est inaccessible ou perdue, laisser la progression bloquée et travailler sur une copie de fichier indépendante ; la réparation/recréation avec import vérifié dans un profil neuf reste une opération supervisée, non automatisée. Aucun bouton destructif livré.

## Audit qualité
- Contenus, référentiels, barèmes et moteurs byte-identiques par rapport à RC2.17. Aucun nouveau module ni nouvelle relecture linguistique.
- Les nouvelles règles et interactions non triviales sont commentées en français. Aucun fichier supprimé.
- Négligeable : ordre des champs JSON lors du rechargement, équivalence sémantique vérifiée.
- Bloquants production : tests CI complets de cette release, appareils physiques, quota/éviction réelle, transition depuis un Service Worker antérieur (recette de déploiement), panne totale/effacement des deux stockages, import supervisé d'une sauvegarde indépendante, procédure de bascule main.

## Tests exécutés
| Test | Résultat |
|---|---|
| npm test | 88 commandes, code 0 |
| Recette des écrans RC2.17 sous RC2.18 | 12/12 desktop, mobile émulé, compact |
| Nouveaux scénarios RC2.18 finaux | 21/21 sur les trois profils Chromium, dont trois crashes de rendu CDP après commit |
| Matrice native Chromium finale | 13/13, migration, concurrence, charge, examen, réconciliation, résilience |
| Charge native Chromium | 1 000 tentatives, 14 605 401 octets de JSON pilote, 2 198,1 ms restauration, 1,2 ms écriture ponctuelle, historiques intacts et reload vérifié |

Le premier passage mixte (27 réussites, 3 échecs) utilisait un premier champ aléatoire différent après navigation dans le nouveau test d'annulation. Le scénario a été stabilisé avec le même ordre de questions dans les deux pages, sans modifier l'application ; tous les nouveaux tests et la matrice native sont ensuite passés. Les mesures ne sont pas une SLA. Un crash de rendu après commit ne reproduit pas une coupure de courant ou un crash durant le commit. Firefox/WebKit de RC2.18, suite UI complète et appareils réels non exécutés localement ; la matrice CI couvre les nouveaux tests, le crash CDP est limité à Chromium.

GO develop pour recette GitHub ; NO GO production. Prochaine étape : recette de transition réelle, récupération sur profil isolé à partir d'un export et clôture des risques de la bascule.
