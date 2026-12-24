# V0.81 — correctif de recette Firefox, transition de production

## Incident reproduit
Sur Firefox 142.0.1 (Playwright 1.56.1), les deux échecs remontés par GitHub Actions ont été reproduits sur le code livré :
- Après fermeture des anciens clients, la navigation de l'observateur vers /__test/observer renvoyait HTTP 404. Firefox restait en attente de l'événement load, puis le timeout global était signalé dans le finally de remise en état du serveur.
- Sur la page pilot de l'archive main incomplète, le chargement dynamique de pilot-storage.js échouait. Le graphe d'import de la page a déjà échoué en raison des fichiers manquants ; le service historique est pourtant présent sur le serveur.

## Correction
1. Le serveur de recette expose un document HTML neutre, HTTP 200, hors du scope /Lingua/, uniquement si les références historiques sont configurées. Le test vérifie explicitement le statut 200 et l'absence de contrôleur.
2. Le service pilot-storage.js de l'archive main reçue prépare sa réponse historique dans un autre document de la même origine, sans réparer artificiellement le graphe de modules incomplet. Le test vérifie que l'ancien document réel lit cette même donnée, reste ouvert et bloque la migration jusqu'à sa fermeture.
3. Le changement de version du serveur utilise la fixture API indépendante et un timeout de requête de 5 s. La remise en état passe dans afterEach, pour éviter de remplacer le diagnostic du scénario par celui du nettoyage. Les navigations et actions de ces deux tests sont bornées.

Aucun scénario désactivé ; aucune vérification métier supprimée ; aucun code applicatif, service worker, fixture historique ou workflow modifié. Les tests de transition contrôlée, preuve officielle, examen en cours, hors ligne, isolement, et divergence tardive restent obligatoires.

## Contrôles
- Firefox natif : 3/3 tests de la configuration production, incluant la candidate standard et les deux scénarios précédemment en échec.
- Chromium natif : 3/3 tests de la même configuration.
- Firefox natif : 2/2 tests ciblés de non-régression préproduction (PWA hors ligne et isolation/migration des espaces).
- Syntaxe des deux fichiers modifiés : OK.
- WebKit non réexécuté localement : bibliothèques système indisponibles. La CI doit confirmer le résultat.
- Audit pédagogique et linguistique : aucun contenu actif touché.
- Audit technique : défauts de recette corrigés et reproduits avant correctif ; pas de conclusion nouvelle sur le HEAD publié de main ni sur un rollback réel de production.

## Intégration
Deux fichiers de tests remplacés, ce document ajouté, aucun fichier supprimé. À intégrer uniquement sur develop après la mise à jour de transition précédente. Les autres fichiers, dont les fixtures tar.gz et les workflows, restent en place.

Commit : `fix(ci): stabilize Firefox production transition tests`.

GO develop pour relancer GitHub Actions, NO GO main avant confirmation de la CI et clôture des prérequis de publication.
