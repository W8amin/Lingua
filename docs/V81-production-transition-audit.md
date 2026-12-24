# V0.81 — Protection de la transition vers la production
24 décembre 2026 · Correctif incrémental sur develop, RC2.20 + correction CI + hotfix WebKit.
 
## 1. Sources et périmètre
- Archive main reçue (RC2.15) : SHA-256 `d826b1ae40caea4f5d836394cdb4c242fc4a3e6916cdf94b7a6764663d9eefcd`.
- Archive develop reçue (RC2.20) : SHA-256 `1052c8dce2c965ebba042e333ff855bc76f9c9801c0521853afa2769a1619ca5`, complétée par les deux derniers correctifs déjà validés par l'utilisateur.
- Ancien livrable RC2.15 hotfix complet : SHA-256 `b675ae552d759192a2e3e9439810ea9a8176e972ae96cf533575765e1c409f19`. Ce n'est pas l'archive main reçue : 23 fichiers applicatifs communs identiques, 43 différents, 10 absents côté main.
- Les deux références historiques sont des fixtures statiques, sans sauvegardes personnelles. Les 66 / 76 fichiers des références sont vérifiés par SHA-256. L'unique image lourde, identique dans les trois sources, est copiée depuis le dépôt puis vérifiée : elle n'est pas dupliquée.
- Aucun changement de programme pédagogique, de notation ou de données de production. Aucun push, merge, déploiement ou changement de workflow GitHub.

## 2. AUD-PROD-02 : migration et shell
Majeur : l'ancien SW privilégie le réseau et peut livrer des fichiers de la candidate à un client historique. Le constructeur de candidate active ensemble IndexedDB, le shell versionné et le garde de démarrage. Le garde atteste l'identité et le scope du contrôleur par MessageChannel ; il contrôle aussi les clients du scope qui ne sont pas contrôlés par ce SW. La candidate n'ouvre pas le stockage tant que ce contrôle échoue. Le point d'entrée de storage.js refuse également un appel non confirmé : une combinaison ancien/nouveau module ne doit pas déclencher IndexedDB.

Première installation : enregistrement, activation naturelle, rechargement contrôlé. Si un ancien client reste ouvert, message demandant de fermer les pages. Pas de skipWaiting ou clients.claim, pas d'effacement du cache historique par le code de l'interface, pas de réinitialisation de LocalStorage. La candidate exige un service worker fonctionnel ; en l'absence de support ou lors d'une installation impossible, le chargement est bloqué plutôt que de migrer sans contrôle. Le mode normal de develop et de préproduction ne change pas. Le cache de shell change de nom pour éviter une collision pendant l'installation.

Une écriture tardive depuis un ancien moteur qui échapperait à la fermeture reste traitée par la protection de divergence existante. Aucune fusion automatique. Le test de shell concerne la formation et ses ressources locales, pas la disponibilité hors ligne des CDN externes de la carte.

## 3. AUD-PROD-03 : main reçu incomplet (bloquant pour certifier un rollback vers main)
Dix ressources référencées dans sw.js sont absentes de l'archive main :
- content/official-exams.js
- src/exam-entry.js
- src/services/exam-lock.js
- src/services/indexed-pedagogy.js
- src/services/japanese-strokes.js
- src/services/lesson-layout.js
- src/services/official-grading.js
- src/services/page-storage.js
- src/services/storage-recovery-ui.js
- src/services/stroke-guide.js

Le test natif confirme que cette archive ne peut pas installer son SW ; le pilot ne démarre pas avec ses imports manquants. Cela n'établit pas à lui seul l'état du site réellement servi sur GitHub Pages : vérifier que l'archive correspond bien au HEAD publié. Ne pas injecter dix fichiers à l'aveugle dans l'ancien main : d'autres modules historiques diffèrent.
La recette utilise séparément le service de sauvegarde réellement présent dans cette archive pour générer une réponse historique, puis vérifie la migration après fermeture de l'ancien onglet non contrôlé. Le scénario contrôlé est testé avec le précédent livrable RC2.15 complet, pas présenté comme le main reçu.

## 4. Résultats locaux
- npm test : succès (suite Node, stockage simulé).
- test:runtime-exams : 24/24 examens à 100, 24 preuves et récompenses uniques, restauration exacte (double Node).
- test:volume : 1 000 tentatives, 14 605 401 octets, restauration de 10 historiques, aucun quota natif certifié.
- Chromium natif : 3/3 tests candidate/transition. Première installation contrôlée, ancien SW en attente, refus d'appel mixte, dernière réponse historique et brouillon d'examen conservés, preuve EN officielle à 100 % et récompense intactes, écriture IndexedDB persistante hors ligne, source historique inchangée, isolation develop, divergence tardive refusée ; archive main incomplète testée séparément.
- Chromium natif : 7/7 tests ciblés de non-régression (PWA préproduction, runtime IndexedDB, réconciliation, isolation et migration des espaces).
- Contrôle syntaxique des 13 scripts touchés, génération de la candidate isolée et vérification de son manifeste SHA-256 : OK.
- Firefox, WebKit : non exécutés localement. Le workflow actif existant exécute automatiquement les trois tests de production sur chaque moteur, en plus de la suite cross-browser. L'intégralité de la suite navigateur classique n'a pas été relancée localement.
- Sauvegarde/quota réel et appareils physiques iOS/Android : non certifiés lors de cette étape.

## 5. Audit pédagogique, linguistique et technique
Pédagogique et linguistique : aucun contenu actif modifié ; aucune nouvelle incohérence introduite dans les contenus. Les différences JA signalées dans l'audit final antérieur ne sont pas déclarées résolues par ce correctif.
Technique : AUD-PROD-02 réduit avec tests Chromium réussis ; certification multi-moteur encore ouverte. AUD-PROD-03 reste bloquant pour une restauration de main historique, mais la migration des données d'essai de cette archive fonctionne. Le retour vers RC2.15 LocalStorage après une écriture IndexedDB n'est pas un rollback compatible. Conserver une candidate testée à moteur IndexedDB et son manifeste ; un vrai rollback de production vers un ancien moteur IndexedDB n'est pas démontré par cette recette.

## 6. Intégration
Mettre les fichiers de l'archive de mise à jour sur develop, aux chemins indiqués. Laisser les deux archives tar.gz de fixtures intactes dans tests/fixtures (ne pas les décompresser dans la racine). Aucun fichier à supprimer pour ce correctif. Les deux fichiers racine workflows/validate.yml et workflows/rollback-real.yml sont identiques aux copies actives .github/workflows/ : suppression facultative et séparée, jamais les copies actives.

Commit : `fix(pwa): guard production storage migration until shell activation`.

GO develop pour recette CI. NO GO main : attendre les jobs Chromium, Firefox, WebKit ; vérifier la branche main réellement publiée et conserver un plan de rollback compatible IndexedDB. Aucune commande de publication automatique.
