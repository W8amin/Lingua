# Audit RC2.C.2.D.1 — intégration des écrans, 0.81.0-rc.2.14

Date : 23 décembre 2026. Base exacte : archive complète 0.81.0-rc.2.13. Aucun déploiement effectué.

## Décision de release

**GO pour livraison en recette develop ; NO GO pour main, la clôture du lot D et une mise en production.** Le branchement de l'interface est réalisé, mais la recette native est bloquée dans cet environnement. Après déploiement volontaire sur develop, utiliser exclusivement des sauvegardes de test jusqu'à validation des scénarios réels. Aucun changement de programme, barème ou corrigé officiel ; aucune IA ni dépendance d'exploitation payante.

## Intégration et décisions

- Activation limitée au namespace develop, URL `/Lingua-dev/`. Le backend historique LocalStorage reste utilisé côté production ; les écrans partagent le nouvel adaptateur asynchrone, y compris sa façade de compatibilité historique. La base active `lingua-active-dev` est indépendante de la base candidate D.1 `lingua-pedagogy-dev`.
- Toutes les clés utilisateur autorisées (sept clés critiques plus préférences, personnage et autres données reconnues) sont migrées ensemble pour garantir une restauration et une réinitialisation atomiques. Aucun nettoyage de la source historique. Copie brute et sauvegarde initiale normalisée conservées. Les clés inconnues ne sont ni copiées ni supprimées.
- Les écrans pédagogiques, la carte, le compte, le garde d'entrée, le laboratoire japonais et l'historique lisent l'adaptateur. Les mutations passent par la file locale, Web Locks et des transactions IndexedDB. Protection contre les écritures concurrentes obsolètes, notamment les préférences et la restauration.
- Réponses non notées, brouillons officiels, révisions et préférences écrits de manière ciblée ; contrôle de session, génération et question autorisée. Les transitions d'examen et l'attribution de résultats attendent le commit. Les réponses en mémoire dont la sauvegarde échoue restent exportables/réessayables sur la page, avec avertissement de sortie.
- Actualisation inter-onglets (BroadcastChannel, focus, visibilité et pageshow) ; garde d'entrée redirige vers l'examen actif ou suspendu. La progression exige toujours les preuves officielles existantes.
- Toute dérive historique détectée avant ou après commit bloque les écritures et permet deux exports distincts. Aucune fusion automatique, aucune garantie de récupération automatique d'une base illisible, aucune suppression de LocalStorage. Détection ne vaut pas protocole de bascule final : un client ancien (cache, autre onglet) reste capable d'écrire hors du nouveau runtime.
- Export/import, restauration, reset et copie de sécurité sont liés à la source active. Limite d'import develop portée à 64 MiB (limite applicative, ni quota garanti ni test d'un fichier de cette taille). En cas d'absence de Web Locks ou de base inaccessible, refus d'activation avec possibilités d'export lorsque lisible.
- Cache offline versionné. Tests navigateur historiques conservés ; les fixtures qui octroyaient des récompenses sans preuve utilisent désormais des examens officiels validés pour construire les mêmes préconditions. Matrice native Chromium, Firefox, WebKit ajoutée au workflow de validation. Les fichiers de contenu et les moteurs pédagogiques n'ont pas changé.

## Vérifications réellement exécutées

| Test | Résultat |
|---|---|
| `npm test` | 85 commandes, code retour 0 |
| Syntaxe des scripts source et tests | OK |
| Moteur IndexedDB D.1 isolé | 24/24 examens de référence réussis, 24 preuves et récompenses uniques en double Node |
| Runtime develop : 24 examens de référence (`npm run test:runtime-exams`) | 24/24 à 100, réponse ciblée par examen, 24 preuves et récompenses uniques, restauration exacte en double Node ; pas de validation par clics navigateur |
| Runtime develop | 40 écritures concurrentes, CAS, migrations, réouverture, restaurations, reset, isolation, reprise et preuve ; OK en double Node |
| Échec de commit injecté | Brouillon, réponse, ouverture/transition d'examen : pas de réussite UI signalée par callback avant commit ; état conservé |
| Réponse officielle | Session, génération, pause, question inconnue : protections vérifiées en simulation |
| Charge runtime `npm run test:volume` | 1 000 tentatives, 14 605 401 octets de JSON pilote, 10 historiques de 100 tentatives restaurés ; zéro lecture globale des magasins lors des réponses non notées, révisions, préférences et brouillons officiels |
| Navigateurs natifs | NON EXÉCUTÉS : dépendance Playwright absente et binaire Chromium local indisponible. Scénarios de recette fournis ; aucune validation d'interface sur navigateur réel revendiquée. |

Le double ne certifie pas la vitesse, le quota, la persistance après fermeture du navigateur, les erreurs de transaction natives ou l'éviction. L'hydratation initiale, le rafraîchissement inter-onglets, l'import/export et les transitions officielles reconstituent encore des données globales. La charge synthétique concerne 10 historiques, non 518 modules terminés.

## Audit qualité et classification

| Sujet | Gravité | Conclusion |
|---|---|---|
| Pédagogie | Aucun nouveau blocage identifié | Contenus, référentiels et moteurs inchangés ; non-régression automatisée ; pas de nouvelle expertise manuelle des leçons |
| Linguistique | Aucun nouveau blocage identifié | Pas de nouvelles leçons ou réponses ; nouvelles chaînes UI français uniquement ; pas de recette d'affichage native |
| Transactions et données | Contrôlé sur simulateur | Concurrence et échecs injectés testés ; exigence de recette native maintenue |
| Ancien client / ancien service worker | Bloquant production | Source historique conservée ; divergence bloquée ; politique de réconciliation, de verrouillage des anciennes versions et de repli encore à définir |
| Web Locks / compatibilité | Bloquant production | Échec fermé, pas de réconciliation automatisée ; vérifier navigateurs et appareils réels |
| AUD-22 / AUD-30 charge et quota | Important, potentiellement bloquant | Chemins d'écriture ciblés validés au niveau logique ; quota et latence natifs inconnus, transitions globales non optimisées |
| Sauvegarde corrompue / base illisible | Bloquant production | Deux exports si lisibles, pas de restauration automatique d'une source inaccessible. Procédure guidée de récupération durable à compléter |
| Recette réelle de l'interface et de l'offline | Bloquant production | Tests livrés mais non exécutés ; pas de GO UX |
| Réordonnancement JSON | Négligeable | Équivalence sémantique vérifiée, source brute conservée |

Standard technique : commentaires courts en français sur les nouvelles fonctions et invariants, absence de commentaires ligne à ligne, scripts et cache versionnés, tests Node et CI native reproductibles. Les tests de compatibilité production doivent eux aussi être exécutés avant fusion : le stockage historique reste en place mais les appels d'interface ont changé.

## Recette à exécuter avant validation

1. Déployer cette archive sur develop exclusivement ; vérifier chemin, version, chargement, navigation et mode offline.
2. Exécuter le workflow Validation : suite Node, Chromium complet, puis matrice develop Chromium/Firefox/WebKit. Vérifier également Safari iOS et Android Chrome réels (WebKit Playwright n'est pas Safari sur appareil réel).
3. Rejouer parcours de création du profil, carte, leçon, révision, examen complet, suspension, reprise, abandon, multi-onglets, retour accueil, export/import/reset. Vérifier les 24 examens, durabilité après fermeture, absence de doublons et de perte d'XP.
4. Tester montée de version avec un ancien onglet/service worker, différentes tailles de sauvegarde et réconciliation, quotas, eviction, fermeture brutale, récupération progressive ; mesurer initialisation et finalisation d'examen sur mobile.
5. Formaliser la procédure de bascule/repli et lever les blocages AUD-22/AUD-30. Ne déployer main qu'après audit de recette validé et GO explicite.
