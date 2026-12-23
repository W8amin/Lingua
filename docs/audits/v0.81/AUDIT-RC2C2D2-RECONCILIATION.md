# V0.81.0-rc.2.17 — RC2.C.2.D.2 — réconciliation explicite

23 décembre 2026. Base : archive complète RC2.15 + archive Update RC2.16 exacte (4 fichiers). L'utilisateur indique que les tests GitHub RC2.16 sont passés ; les journaux de ce run ne sont pas fournis. Aucun déploiement effectué.

## Choix et invariants

- Runtime develop uniquement : aucune nouvelle activation en production, aucun changement de référentiel pédagogique, linguistique ou barème.
- Lorsque la source historique diverge, le mode bloqué permet de consulter des indicateurs descriptifs par source (clés, champs de réponse, preuves présentes), pas une certification du contenu. Deux choix explicites et confirmés : conserver IndexedDB ou réimporter la source historique valide. Aucun mélange ni déduction de source plus récente ; les données non choisies quittent la progression active, mais restent archivées.
- Diagnostic sous Web Locks ; contrôle de révision IndexedDB et comparaison exacte des chaînes historiques avant le commit. Une source devenue obsolète est refusée. Les clients actuels initialisés avant réconciliation doivent recharger (contrôle de génération dans les transactions et au rafraîchissement).
- Archivage de la paire avant remplacement, écriture des données et référence de migration dans une seule transaction IndexedDB. Échec de commit : aucun remplacement ni référence acceptée. Une écriture historique après commit peut bloquer de nouveau ; la paire reste archivée.
- Conservation de LocalStorage et de la copie brute `before-migration` originelle. La référence historique acceptée est désormais la copie d'une réconciliation numérotée. Pas de modification/destruction de LocalStorage ; archives précédentes conservées. Export de la dernière paire séparément dans Mon compte. Si la source historique est invalide, seule IndexedDB peut être conservée ; si un examen IndexedDB est actif (y compris suspendu), l'historique ne peut pas remplacer cet examen.
- Si IndexedDB est illisible, sans marqueur ou si Web Locks est absent, pas de réconciliation forcée : les exports disponibles restent proposés. La procédure de récupération de base illisible et la bascule des anciens service workers restent à réaliser.
- Les archives sont locales au navigateur ; aucune synchronisation externe. Retention non plafonnée dans cet incrément ; pas de suppression automatique. Un quota insuffisant bloque la transaction. L'export préalable vers un fichier indépendant reste recommandé.

## Tests effectivement exécutés

| Test | Résultat |
|---|---|
| npm test | 87 commandes, code 0 |
| Nouveau test Node de réconciliation | choix, confirmation par API, deux archives, rollback quota simulé, refus de révision obsolète et de modification historique, ancienne génération, rechargement, examen actif, source historique invalide, isolation prod : OK |
| Chromium ciblé (desktop/mobile/compact) | 12/12, 6 nouveaux parcours UI avec annulation/confirmation et contrôle des archives après reload |
| Dernière révision UI, Chromium desktop/mobile/compact | 6/6 nouveaux parcours après ajout des indicateurs de comparaison |
| Matrice native Chromium | 6/6, migration, concurrence, charge, écrans et deux choix |
| Charge native Chromium RC2.16 conservée | 1 000 tentatives, 14 605 401 octets de JSON pilote, 2 587,2 ms restauration, 1,4 ms écriture ponctuelle, historiques intacts et persistance après reload |
| Quota | estimation navigateur 568 793 106 octets, usage rapporté 3 040 260 octets ; mesure ponctuelle, non garantie de capacité ni mesure physique mobile |
| Firefox / WebKit sur RC2.17 | non exécutés localement ; CI existante les couvre |
| Suite UI complète RC2.17 | non exécutée localement ; reprise via GitHub |

Les durées de charge sont mesurées sur Chromium headless de cet environnement et ne constituent pas une SLA. Le quota réel en saturation et l'éviction n'ont pas été provoqués. Le double Node simule une panne d'écriture, et ne certifie pas la panne de quota native.

## Audit qualité

- Pédagogique et linguistique : fichiers de contenu et moteurs byte-identiques par rapport à RC2.16 ; pas de nouveau blocage identifié. Aucun nouvel exercice ni nouvelle relecture linguistique.
- Technique : commentaires français concis, tests nouveaux maintenus dans npm test et matrice native, cache versionné. Aucune suppression de fichiers.
- Gravité négligeable : réordonnancement JSON lors de la recomposition, équivalence sémantique vérifiée.
- Bloquants production : recette Firefox/WebKit de ce changement, suite GitHub complète, appareils physiques, éviction/quota natif, invalidation des anciens clients qui n'implémentent pas la nouvelle génération, récupération d'une base illisible, procédure de repli lors de la bascule main. AUD-22/AUD-30 non clos ; mesure indicative native obtenue pour Chromium.

GO develop pour recette ; NO GO production. Prochaine étape : confirmer les Actions, tester crash et service worker ancien, finaliser le repli et les cas de stockage inaccessible.
