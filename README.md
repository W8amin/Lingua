# Mise à jour V0.64 — Validation
Sur develop, importer les fichiers de l'archive de mise à jour, puis remplacer le contenu de `.github/workflows/validate.yml` via l'éditeur GitHub (le fichier caché est aussi fourni séparément dans l'archive complète). Le workflow comporte deux jobs : checks et browser. Les deux doivent être verts. Le rapport Playwright est disponible dans Artifacts sur la page du run, y compris en cas d'échec. Ne pas fusionner main.

`npm test` contrôle désormais aussi les 224 parcours, les lacunes et les 202 tableaux. Pour les tests navigateur : `npm install`, `npx playwright install chromium`, `npm run test:browser`. Trois profils Chromium (ordinateur, Pixel 7 émulé, 320 px) et deux scénarios par profil : navigation, conjugaisons, sauvegarde après rechargement ; examen espagnol avec refus de réponse vide, réussite et déblocage. Les notes ouvertes sont saisies manuellement dans le test. Le serveur local reproduit le chemin GitHub Pages `/Lingua/`. Les tests ne couvrent pas encore le micro réel, tous les examens, ni les comparaisons visuelles pixel à pixel. Les captures et traces sont collectées en cas d'échec. Internet est nécessaire pour Three.js. Les tests Node ont réussi localement ; Chromium a refusé la navigation locale (ERR_BLOCKED_BY_ADMINISTRATOR), et le CDN est inaccessible depuis cet environnement. Les scénarios Playwright restent donc à exécuter dans GitHub Actions. Aucun changement de contenu ni de moteur ; titre et cache versionnés. Les tests structurels ne certifient pas la qualité linguistique.

## V0.65 — sauvegardes
LocalStorage reste la source active, clés historiques conservées en production. IndexedDB conserve une copie initiale, une copie récente (différée), une copie manuelle et une copie avant restauration/réinitialisation. Mon compte permet export JSON schema 2, import schema 1/2 et récupération explicite. Exporter avant toute migration. Sur /Lingua-dev/ les clés sont préfixées et la base IndexedDB séparée ; les anciennes données de test non préfixées ne sont pas importées automatiquement. Pas de synchronisation distante. Si IndexedDB est bloquée, l'application conserve LocalStorage mais les opérations destructives sont bloquées. Les tests navigateur sont à exécuter dans Actions. Garder ubuntu-24.04 dans validate.yml.

## V0.66 — catalogues versionnés
Importer l'archive update sur develop, conserver le workflow Ubuntu 24.04. `content/manifest.json` liste les langues actives ; les trois catalogues JSON contiennent 216 modules avec identifiants stables, niveau, exemples, contexte et conjugaisons. `src/services/content.js` charge et valide les catalogues et adapte les données au moteur existant. Les trois catalogues sont encore chargés au démarrage pour préserver les accès synchrones ; le service permet un chargement individuel et met en cache les requêtes. Les anciens fichiers JS restent des références de comparaison : ne pas les supprimer. Les secrets et les ressources communes restent partiellement en JS. `schemas/catalog.schema.json` documente le format ; le validateur JS applique les règles spécifiques. Le fournisseur de correction local est un point d'extension non branché sur l'interface, aucune IA distante. Academy n'est pas encore intégrée. `npm test` vérifie la parité exacte avec les références V0.65. Les tests navigateur doivent passer dans GitHub Actions avant fusion. Exporter une sauvegarde V0.61 avant migration, tester en préproduction puis vérifier une restauration. Aucun changement de clés de stockage.

## V0.67 — laboratoire pédagogique
Nouveau format v2 expérimental dans content/pilot, quatre langues, page pilot.html accessible depuis Accueil. Aucun changement de progression officielle, examens, sauvegardes ou catalogues historiques. Japonais en laboratoire uniquement. Réponses ouvertes non notées. Pas de reconnaissance manuscrite ni de sauvegarde du pilote. Migration des modules historiques à venir.

## V0.68 — examens pilotes
Le laboratoire propose neuf activités distinctes dans six compétences pour chaque langue. Barème historique 100 points, seuil 80 et minima par compétence. Les productions libres restent non notées, sans autoévaluation. Le résultat partiel porte sur 70 points ; aucune note finale ni réussite ne sont déterminées et aucun résultat ne débloque un module officiel. Les variantes sont déclarées dans les données, les accents latins sont signalés sans accorder de point, les signes japonais ne sont pas assimilés. Pas de reconnaissance vocale ni de sauvegarde des examens pilotes. Les contenus sont des démonstrateurs courts, non des examens A1 complets.

## V0.69
Module pilote portugais enrichi : 7 leçons, 48 entrées lexicales, 9 verbes, 24 exercices de grammaire, 18 de conjugaison, 10 écoutes, 8 productions orales, 2 écrites et 42 questions d’examen. Parcours officiel et sauvegardes inchangés. Productions libres non notées.

## V0.70
Modules pilotes espagnol et anglais enrichis indépendamment : chacun 7 leçons, 48 entrées lexicales, 6 verbes, 24 exercices de grammaire, 18 de conjugaison, 10 écoutes, 8 productions orales, 2 écrites et 42 activités d’examen. Portugais et japonais inchangés. Productions libres non notées, aucun déblocage officiel. 

## V0.71
Module japonais enrichi dans le laboratoire : 7 leçons, 48 mots, 15 hiragana, 42 activités d’examen. Parcours officiel et sauvegardes inchangés. Écriture manuscrite reportée.

### V0.72
Laboratoires japonais facultatifs : 46 hiragana, 46 katakana, 5 kanji introductifs, reconnaissance visuelle et audio, dessin Canvas avec modèle et annulation. Ordre des traits schématique pour les cinq kanji uniquement. XP de session non persistants, sans effet sur la progression officielle. Aucun score de tracé ni reconnaissance manuscrite automatique. Audio dépendant des voix du navigateur.

### V0.73
Pilot answers and exam drafts persist in a separate versioned localStorage key, scoped like historical storage. Japanese laboratory XP persist across reopening. Historical progression is untouched. No official module migration, backup export integration, cross-device sync or handwriting persistence yet. Storage errors are displayed; invalid stored data is not overwritten.

### V0.76
Révisions locales par activité fermée vérifiée : erreurs et accents à revoir immédiatement, réussites espacées de 1, 3, 7, 14 et 30 jours. Onglet Révisions par module, carnet d’erreurs et sauvegarde isolée. Aucun import des anciennes réponses, aucun changement des examens, XP ou progression officielle. Les réponses de révision ne remplacent pas les brouillons. Export historique non intégré.

### V0.76
Pilot: individual exercises, shuffled vocabulary (stable within page session), word audio, voice preference, browser speech transcription, accent keys, Japanese vocabulary readings, automatic review refresh on success. Exam scoring and historical progression unchanged. Browser speech depends on platform and may use remote recognition. No automatic pronunciation scoring. Reading aids cover vocabulary, not all Japanese sentences. Linguistic variants expanded selectively, not certified exhaustively. Browser tests updated but not run locally.

## V0.77
Examen en six étapes, brouillons conservés, résultat partiel inchangé. Parcours professionnel facultatif (4 domaines, 3 activités chacun par langue), choix local indépendant. Productions libres non notées : validation officielle reportée.

## V0.78
Export schema 3: réponses, XP pilote, révisions et voix inclus dans les snapshots historiques. Import v1/v2 depuis le compte conserve les nouvelles clés. Les écritures pilote relisent le stockage avant modification; pas de verrou transactionnel multi-onglets. Accès complémentaire au module 1 depuis A1 PT/ES/EN, sans changement de validation officielle. Japonais toujours pilote. Pas de migration des réponses historiques ni de fusion des XP.

## V0.79 — Stabilisation intermédiaire
- Repères culturels dans les quatre pilotes, alphabet portugais audio, phonétique ES/EN et lectures kana des 27 exemples audio japonais.
- `tests/stabilization.js` vérifie les volumes, les variantes déclarées, les métadonnées audio et l'absence de réussite artificielle des examens.
- Aucun changement des identifiants d'activité, du schéma de sauvegarde ou des récompenses officielles.
- Limites : relecture linguistique non exhaustive, correction libre et migration officielle non résolues, concurrence transactionnelle non résolue, tests navigateur et appareils non exécutés localement. Pas de certification 90/100.

## V0.79.1 — audit correctif
- Relit les réponses sauvegardées avant la notation du pilote ; clavier accentué dans les examens.
- Révisions des exercices professionnels fermés, fusion des préférences vocales lors des écritures successives, rejet des transcriptions obsolètes et des variantes mal formées.
- Aucun changement des identifiants, du format de sauvegarde ou du barème.
- Limites : pas de notation fiable des productions libres, pas de migration officielle ni de récompenses officielles, pas de verrou transactionnel multi-onglets. Relecture linguistique exhaustive et tests physiques non réalisés. Nouveau scénario Playwright à exécuter sur GitHub.

## V0.79.2 — AI-ready (sans IA)
Le routeur `src/services/correction-router.js` est utilisé par les entraînements pilotes et les examens pilotes. `correctionRequest` expose le contexte existant sans modifier les catalogues. `routeCorrection` conserve les statuts historiques, ajoute la provenance et laisse le score individuel à null; le barème reste dans pilot-exam. Les productions libres restent non notées (manual en entraînement, pending-review en examen). Aucun fournisseur IA, appel réseau supplémentaire, modèle ou dépendance n'est ajouté. Le moteur historique des 216 modules reste inchangé. La future interface asynchrone, la persistance de la provenance et les objectifs spécifiques par activité restent à développer. Le test de parité constitue un corpus technique initial, non un benchmark sémantique annoté par des linguistes.

## V0.79.3
Examens pilotes guidés sur 100, seuil global 80 %, grammaire 75 %, autres compétences 60 %. Transcription évaluée, prononciation non évaluée. Les 28 questions modifiées ont de nouveaux identifiants suffixés -guided : anciens brouillons conservés mais non réutilisés pour ces nouvelles consignes. Productions libres en entraînement conservées. Aucun déblocage officiel, aucune IA. Variantes explicites, pas de correction sémantique.

## V0.79.4
Validation persistante du module 1 via le registre pilote existant. PT/ES/EN : progression et récompenses dérivées par le moteur historique. JA : validation seule, module 2 non disponible. Pas de nouvelle animation de récompense. Aucun changement de schéma.

## V0.79.5
- Chargement par langue/niveau/numéro : `content/<lang>/A1/module-01.json`. Les fichiers `content/pilot` restent des copies de compatibilité, contrôlées par test.
- Progression générique au sein de A1, clé historique du module 1 conservée. Les transitions inter-niveaux et l'intégration des modules suivants dans Formation restent à implémenter.
- Productions guidées multi-phrases : crédit proportionnel aux unités correctes, dans l'ordre et avec séparateurs de phrases. Pas de correction sémantique ni de notation de prononciation. Les réponses exactes historiques restent acceptées.
- Tests navigateur du parcours espagnol actualisés, non exécutés localement. Aucun modèle IA ni dépendance ajoutés.


## V0.79.6
28 compléments pédagogiques, historique des 100 dernières soumissions notées par module, conseils après échec par compétence, interface de correction asynchrone sans IA. Les anciennes validations sont conservées sans inventer de notes. Les soumissions ne sont pas des tentatives indépendantes. Les animations, la progression japonaise complète, la concurrence multi-onglets et la certification linguistique restent ouvertes.

## V0.79.7 — pilote réduit
Quatre modules 2 sur la famille : 4 leçons, 20 mots, 17 activités et 26 questions chacun. Navigation A1 1–2. Pas de transition A2 ni de parcours japonais au-delà de 2. Examens réutilisant des phrases du cours, pas de validation linguistique indépendante. Les modules 2 nécessitent une certification enrichie du module 1, même si une ancienne validation existe.

## V0.80 — chantier 1 (archive de travail, non release)
Le manifeste `content/enriched-manifest.js` déclare les huit modules enrichis et leurs prérequis. Les identifiants et clés de certification existants sont conservés. Les transitions entre niveaux sont testées avec des contenus synthétiques, pas avec un parcours A2 réel. Les anciens fichiers `content/pilot/` restent présents pour compatibilité mais ne sont plus nécessaires aux tests ni au précache. La navigation historique et ses validations restent en coexistence avec la certification enrichie. Playwright doit être exécuté sur GitHub ; aucune nouvelle leçon n'est incluse.

### V0.80 — étape 1, nettoyage intermédiaire
Le manifeste enrichi est la seule source des modules accessibles et de leur validation. Les anciens catalogues JSON/JS et les quatre copies `content/pilot` ont été retirés. `docs/releases/v0.80/REMOVALS.txt` indique les suppressions à reproduire dans Git (un simple upload ne les supprime pas). Les anciens champs de sauvegarde sont conservés sans donner accès aux modules enrichis. Les anciennes récompenses portugaises de parcours sont conservées via leur compteur historique; la conservation exhaustive des anciennes récompenses espagnoles/anglaises n'est pas garantie. Des fonctions historiques et données intégrées restent dans app.js pour éviter une suppression risquée des dépendances de l'avatar; elles ne constituent plus le parcours Formation. Les tests de parité des catalogues retirés sont remplacés par un contrôle de source unique. Tests navigateur à exécuter. Répartition japonaise provisoire 20/30/30/40/40 pour l'affichage des places futures.

### V0.80 — étape 2, lot portugais
Module A1-02 enrichi : 7 leçons, 48 mots, 24 exercices de grammaire, 18 de conjugaison, 10 d'écoute, 8 d'oral, 2 productions libres, 42 questions d'examen. Nouveaux identifiants d'examen ; anciennes réponses d'examen non réutilisées, certification existante conservée. Tests Node exécutés ; Playwright et relecture indépendante non effectués. Archive intermédiaire, pas une release.

### V0.80 — étape 2, lot ES
ES A1-02 enrichi : 7 leçons, 48 mots, 3 dialogues, 24 exercices de grammaire, 18 de conjugaison, 10 écoutes, 8 expressions orales, 2 productions libres, 42 questions d’examen. Identifiants d’examen renouvelés ; certifications conservées. Tests Node ajoutés ; Playwright et relecture indépendante restent à réaliser. Archive intermédiaire, pas une release finale.

### V0.80 — lot EN A1-02
Module famille enrichi : 7 leçons, 48 mots, 62 activités, 42 questions. 23 suites Node.js ; Playwright non exécuté. Relecture indépendante restante.

### V0.80 — étape 2, japonais
Module JA A1-02 enrichi : 7 leçons, 48 mots, 24 exercices de grammaire, 10 écoute, 8 oral, 15 hiragana et 2 productions libres, 42 questions. Nouveaux identifiants pour les examens. Tests Node exécutés ; Playwright et relecture indépendante non réalisés.

## Audit Core (intermédiaire)
Voir docs/audits/v0.80/AUDIT-CORE.md. Les contenus restent inchangés.

### V0.80 Audit Core — lot 2
Voir docs/audits/v0.80/AUDIT-CORE.md et docs/reports/v0.80/QUALITY-REPORT.json. Orthographe : variantes explicitement autorisées. Les avertissements de qualité sont des candidats à la revue, pas des erreurs confirmées. `npm test` régénère le rapport. Version intermédiaire, ne pas déployer.

Core 3 : voir docs/standards/PEDAGOGICAL-STANDARD.md et docs/reports/v0.80/STANDARD-REPORT.json. Version intermédiaire non destinée au déploiement.

Audit ES : voir docs/audits/v0.80/AUDIT-ES.md et docs/reports/v0.80/TEST-REPORT-ES.txt.
# UX-09 à UX-12
- Exemples audio compacts, libellés accessibles, traductions françaises alignées dans les huit modules, aides japonaises conservées.
- Grammaire : règles repliables et exercices accessibles directement.
- Vocabulaire : intitulés localisés, clés de sauvegarde inchangées.
- Examen du module : barre de progression par compétence (pas par réponse), barème inchangé.
- Cache renouvelé. Scénarios navigateur adaptés et ajoutés. Node : 30 suites réussies. Playwright non exécuté : commande test indisponible dans cet environnement. Pas de capture réelle ni validation linguistique indépendante des nouvelles traductions.

Audit EN : voir docs/audits/v0.80/AUDIT-EN.md et docs/reports/v0.80/TEST-REPORT-EN.txt.

UX3 : voir docs/audits/v0.80/AUDIT-UX3.md ; 32 suites Node réussies, navigateur non vérifié.

Audit JA: see docs/audits/v0.80/AUDIT-JA.md; 33 Node suites passed.

UX4 : voir docs/audits/v0.80/AUDIT-UX4.md.

## Stabilisation V0.80
Voir docs/audits/v0.80/AUDIT-STABILISATION.md et docs/reports/v0.80/TEST-REPORT-STABILISATION.txt.

## V0.80 RC1
Voir docs/reports/v0.80/RECETTE-RC1.md et docs/reports/v0.80/TEST-REPORT-RC1.txt.

RC2 : module PT A1-03, spécialisation masquée au A1, documentation dans docs/. Voir docs/audits/v0.80/AUDIT-PT3.md.

RC3 : module ES A1-03, voir docs/audits/v0.80/AUDIT-ES3.md et docs/reports/v0.80/TEST-REPORT-ES3.txt.

## V0.80.0 — livraison F4
20 modules A1, 24 examens, 4 langues. Voir docs/releases/v0.80/RELEASE-FINAL.md. Livraison pour recette develop ; certification pédagogique et UX non acquise.

## V0.81 RC2.C.2.D.1 — incrément de migration IndexedDB (0.81.0-rc.2.13)
Le nouveau service `src/services/indexed-pedagogy.js` est un **candidat isolé**, à valider avant le branchement des écrans. Le runtime de la RC précédente conserve sa source LocalStorage ; aucune migration destructive n'est déclenchée à l'ouverture. Le candidat copie et valide les sept clés critiques dans une base IndexedDB indépendante par environnement, conserve la copie brute et refuse une réouverture si la source historique a changé. Il dispose d'une lecture par module (avec ou sans historique), de transactions officielles via les moteurs v1, d'un chemin rapide pour les réponses non notées, d'une restauration et d'une réinitialisation transactionnelles. Le format d'échange pédagogique reste compatible avec schema 3 ; les préférences et la personnalisation ne font pas partie de cette base.

Tests : `npm test` ; pour la recette native, `npm install`, `npx playwright install --with-deps chromium`, `npm run test:browser -- --grep 'D.1 IndexedDB natif'` (ou `npm run test:indexed-browser`). Les anciens tests sont conservés. Ne pas fusionner main : le branchement UI, la stratégie de bascule/repli et les validations navigateur, charge et quota restent obligatoires. Voir `docs/audits/v0.81/AUDIT-RC2C2D1.md`.

## V0.81 RC2.C.2.D.1 — intégration des écrans (0.81.0-rc.2.14)

**Candidat pour develop uniquement, pas de fusion main.** À l'adresse `/Lingua-dev/`, les écrans utilisent désormais `runtime-storage.js` et IndexedDB (`lingua-active-dev`) pour l'ensemble des clés autorisées. La base du candidat isolé D.1 est conservée à part. La copie historique LocalStorage n'est jamais effacée ; toute divergence détectée bloque les écritures et propose d'exporter les deux sources. Le chemin de production garde le service historique.

Les commandes et réponses d'examen attendent la validation réelle de la transaction avant d'afficher leur réussite ou de changer d'écran. Restauration et réinitialisation globales sont atomiques. L'absence de Web Locks et les sources incompatibles déclenchent une récupération en lecture seule. La réconciliation des sources reste manuelle ; aucune fusion automatique ni suppression des clés historiques.

Recette : `npm test`, `npm run test:runtime-exams`, `npm run test:volume`, puis `npm install --no-audit --no-fund`, `npx playwright install --with-deps chromium firefox webkit`, `npm run test:browser`, `npm run test:browser:cross`. Le workflow GitHub prévoit la matrice native ; il n'a pas été exécuté ici. Les tests Node emploient un double IndexedDB, qui ne certifie ni le stockage réel ni les mobiles. Voir `docs/audits/v0.81/AUDIT-RC2C2D1-INTEGRATION.md` pour les limites et la décision GO/NO GO.

## V0.81.0-rc.2.15 — correctif de recette navigateur

À partir de la RC2.14 : protège les champs et boutons d'examen pendant les transactions et attend le commit avant leur réactivation ; le stockage historique suit aussi les écritures en attente. Le laboratoire japonais affiche le statut d'enregistrement des XP. Les tests de navigation attendent l'étape exacte et les tests de persistance contrôlent les identifiants des réponses et les valeurs sauvegardées. Aucun test désactivé et aucun changement aux contenus ou aux règles de notation. Voir `docs/audits/v0.81/AUDIT-RC2C2D1-HOTFIX.md`. Develop uniquement ; pas de fusion main avant la recette.

## V0.81.0-rc.2.17 — réconciliation explicite develop

Lorsqu'un ancien client modifie LocalStorage, l'écran « Sauvegarde à protéger » propose une comparaison, puis un choix explicite : conserver IndexedDB ou utiliser la source historique (si elle est valide et sans examen actif dans IndexedDB). La révision et la copie historique sont vérifiées à nouveau avant le commit. Les deux sources sont archivées dans IndexedDB, sans écrasement de LocalStorage et sans fusion. Fermer les anciennes pages, exporter les deux sources, confirmer puis recharger. Les dernières archives sont exportables séparément dans Mon compte. Les précédentes restent en base sous leur révision. La production reste sur le stockage historique. Voir `docs/audits/v0.81/AUDIT-RC2C2D2-RECONCILIATION.md`.

## V0.81.0-rc.2.18 — résilience develop
- Témoin local séparé de la progression : une base disparue après activation ne peut plus être remplacée silencieusement par l'historique.
- Export de diagnostic brut des magasins records/meta/backups si la base reste accessible ; format technique non importable.
- Connexions invalidées à la fermeture anormale ou au changement de version : rechargement requis.
- Cache du shell develop limité à sa version, sans activation forcée ; fermer les onglets pour laisser le nouveau Service Worker prendre le contrôle.
- Procédure de repli et limites : voir `docs/audits/v0.81/AUDIT-RC2C2D3-RESILIENCE.md`. Aucune bascule production.

## V0.81.0-rc.2.19 — récupération externe develop
- En cas de disparition IndexedDB avec témoin de migration présent, un export Lingua schema 3 valide peut être vérifié puis restauré explicitement dans une base dont les trois magasins sont vides.
- Aucun effacement de la base ni de LocalStorage. Une base non vide, un fichier technique/invalide, une historique pédagogique invalide ou un examen actif dans l'historique bloquent ce parcours.
- La sauvegarde importée et l'historique sont archivés dans la transaction ; rechargement requis. Un examen suspendu présent dans l'export peut être repris.
- Recette locale de transition/rollback avec la version antérieure : `node tools/release-transition-probe.mjs /chemin/vers/RC2.18` depuis la racine RC2.19 (Chromium Playwright installé). Voir l'audit RC2.C.2.D.4.

## Clôture technique de la RC2.19 (sans changement de version applicative)

Le lot de développement IndexedDB est gelé sur develop. Voir `docs/audits/v0.81/AUDIT-INDEXEDDB-CLOSURE.md` pour la matrice des décisions et `docs/releases/v0.81/INDEXEDDB-PRODUCTION-GATE.md` pour les conditions de mise en production. La production reste sur le stockage historique.

Les tests `npm run test:runtime-exams` et `npm run test:volume` utilisent maintenant un double LocalStorage complet (témoin de migration conservé). Un test navigateur vérifie la séparation des deux environnements sur la même origine. Le probe optionnel `node tools/native-quota-probe.mjs` utilise une limite de quota Chromium provoquée et un profil jetable ; si la limite ne provoque pas un rejet, il échoue explicitement, sans certifier la panne de quota réelle. Il n'est pas ajouté à la CI obligatoire.

## RC2.20.B — préproduction isolée
Le chemin `/Lingua-preprod/` active le même runtime protégé que develop, avec des clés `lingua-preprod:` et des bases `*-preprod`. Main reste sur le runtime historique. Le serveur de test expose les trois chemins ; aucun hébergement distant de préproduction n'est créé par cette release. Ne pas copier les données personnelles de main vers ce chemin : utiliser des fixtures anonymisées. La recette de transition réelle et le rollback restent à effectuer avant activation de main.

## V0.81 — préparation du repli de production (même contrat IndexedDB)

La candidate statique construit un identifiant de shell SHA-256 à partir des fichiers normalisés, afin de ne pas réutiliser le cache d'une version précédente. Une copie immuable de la candidate IndexedDB précédemment testée sert de repli technique, distinct de main historique. Les tests de recette contrôlent l'aller-retour A → B → A → B sur une même origine. Le job `production-package` génère les deux artefacts après validation de develop ; aucun déploiement n'est déclenché. Voir [la procédure de publication et repli](docs/V81-publication.md). Ne pas fusionner la source brute vers main avant validation du mode de publication.

## V0.82.B — socle de navigation et responsive (0.82.0-alpha.2)

**Développement uniquement : appliquer sur develop, ne pas publier ni fusionner vers main.** La V0.81 complète est la référence de départ.
- Navigation commune Accueil / Formation / Personnage / Animations / Compte, rail latéral sur ordinateur et barre basse sur petit écran. Les deux entrées `index.html` et `pilot.html` conservent leurs routes et moteurs réels ; les destinations sont filtrées et la langue est transportée dans l'URL.
- Animations utilise encore le catalogue de Personnage ; Compte ouvre encore le dialogue réel. La refonte détaillée de ces écrans et de la carte arrive dans les lots C à E.
- Le passage d'un examen masque la navigation générale. L'entrée historique protégée continue de rediriger vers la session active, y compris lors d'un accès direct. Les nouveaux liens n'autorisent pas une sortie ordinaire lorsque des sauvegardes sont en attente ou non confirmées.
- La formation s'élargit sur ordinateur ; les 648 blocs et les aides japonaises restent inchangés, avec une largeur de lecture maximale de 68 ch. L'emphase éditoriale de la maquette sera intégrée au lot F.
- Nouvelle feuille `styles/shell.css`, nouveau composant `src/services/shell-navigation.js`, nouveau cache de développement ; la construction candidate inclut ces dépendances. Les empreintes de publication V0.81 et du rollback sont inchangées. Les artefacts de CI conservent provisoirement leurs noms V0.81 : **ne pas utiliser ces nouveaux artefacts dans le workflow de publication manuelle V0.81**.
- Tests automatiques : `npm test` (inclut le contrat de navigation), `npm run test:runtime-exams`, `npm run test:volume` et les tests Playwright existants + `tests/browser/shell-v082b.spec.js`.

Voir `docs/audits/V082-B-responsive-navigation.md` pour la recette et les limites.

## V0.82.E — Mon compte et réglages (0.82.0-alpha.5)

- Refonte responsive du compte réel : profil indépendant par langue, export/import, sauvegardes et récupération, diagnostic develop et actions sensibles. Navigation clavier, focus restitué et confirmation de l'abandon d'un profil modifié.
- Le message de confirmation du profil attend l'enregistrement effectif. Les formats de sauvegarde et les mécanismes de protection existants restent inchangés.
- Présentation harmonisée du parcours de personnalisation et des réglages audio ; aucune modification des règles pédagogiques, de la sélection de voix ou des aides japonaises.
- Develop uniquement. Ne pas publier les artefacts V0.82 dans le workflow V0.81. Voir `docs/audits/V082-E-account.md`.
