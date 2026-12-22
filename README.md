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
