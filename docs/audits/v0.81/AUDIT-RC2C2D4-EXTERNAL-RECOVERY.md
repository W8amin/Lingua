# RC2.19 — RC2.C.2.D.4 — récupération externe et transition

Base : RC2.18 complète + correctif ciblé CI (l'utilisateur a autorisé l'étape suivante, mais le journal GitHub du correctif n'est pas fourni). Develop uniquement ; aucun déploiement.

## Règles de récupération
- Un témoin de migration develop ('1') est obligatoire. Parcours réservé à une initialisation bloquée sans cache actif. Seul un export JSON Lingua schema 3 non vide et strictement valide selon les règles de progression, preuves, réponses, historiques et préférences est admis. Le format diagnostic brut est refusé. Taille UI : 64 Mio maximum. Les exports plus anciens schema 1/2 nécessitent un autre parcours (import normal/migration supervisée). Le schema 3 historique ne porte pas de marqueur d'environnement : l'utilisateur choisit le bon fichier, l'opération ne touche néanmoins qu'à develop.
- Diagnostic en lecture seule sur le fichier et l'historique, confirmation obligatoire. Le diagnostic reste dans l'instance, comparé de nouveau à LocalStorage avant transaction. Un fichier importé avec examen suspendu peut être repris. Si l'historique comporte un examen en cours ou est pédagogiquement illisible, la récupération exige une intervention supervisée ; aucune substitution automatique. Une sauvegarde ancienne ne recrée pas les données postérieures à son export.
- Autorisation de création de la base uniquement lors d'une restauration explicite. Les trois magasins records, meta et backups doivent être vides dans la transaction ; si un seul contient des données, refus sans effacement. Une base de version supérieure ou inaccessible n'est pas réparée. Une base vide créée puis laissée par un échec reste bloquée ; on peut recommencer avec le témoin et le fichier.
- Le contenu validé, le marqueur de revision 1 et les archives 'before-migration' (historique), 'initial' et 'external-recovery' sont écrits atomiquement. LocalStorage historique et témoin ne sont pas modifiés. Le cache reste bloqué jusqu'au reload ; si l'historique change après le commit, le garde de divergence reste actif à l'ouverture. Web Locks + transaction protègent deux choix concurrents ; aucune restauration sur une base remplie.
- Si IndexedDB et le témoin ont tous deux disparu, le cas reste indétectable. Dans ce cas, utiliser un profil isolé et l'import normal. Ne pas effacer manuellement les données du site. La récupération ne promet ni reconstitution des archives perdues ni garantie de données postérieures au fichier.
- Rollback : ne jamais revenir simplement à LocalStorage obsolète. La recette locale a fait une transition réelle RC2.18 vers RC2.19 puis retour RC2.18 avec IndexedDB disponible : l'ancien client garde son shell tant que le nouveau attend ; fermeture du dernier client et activation naturelle, cache unique, réponse conservée à chaque transition. Ne pas revenir à RC2.18 lorsque la base est perdue/inconnue. Exporter d'abord la progression et fermer les clients ; production non activée.

## Résultats effectivement exécutés
| Scénario | Résultat |
|---|---|
| npm test | 89 commandes, code 0 |
| Nouveau test Node | refus fichier, obsolescence, quota injecté, concurrence, archive, examen historique et isolation prod |
| Nouveau test navigateur | 9/9, desktop, mobile émulé et compact |
| Matrice native Chromium | 16/16, incluant la non-régression IndexedDB, examens, réconciliation, résilience, récupération externe |
| Transition de Service Worker réelle sur origine locale isolée | RC2.18 → RC2.19 → RC2.18, réussite, valeur et identifiant conservés, ancien shell isolé et cache unique |
| Charge native Chromium | 1 000 tentatives, 14 605 401 octets JSON, restauration 1 857,6 ms, écriture 1 ms, historiques intacts |

Le double Node simule la panne de quota ; le navigateur réel ne l'a pas provoquée. Les temps ne sont pas une SLA. La transition est effectuée sur Chromium local avec un profil jetable, pas sur GitHub Pages ou un appareil physique. Le test strict de crash a été confirmé par Chromium dans la matrice ; le correctif CI précédent reste inclus.

## Audit transversal
- Pédagogique et linguistique : contenu et moteurs identiques ; aucun nouveau module, aucune nouvelle relecture linguistique.
- Technique : commentaire français des nouvelles règles, documentation, cache versionné, pas de suppression. La récupération est limitée en périmètre et n'écrase pas une base non vide. Les cas de restauration destructive ou de disque illisible restent supervisés.
- Négligeable : ordre des champs JSON lors du décodage.
- Bloquants production : CI complète et Firefox/WebKit RC2.19, appareils réels, éviction/quota natif, effacement total de l'origine, validation du déploiement sur GitHub Pages, stratégie de bascule main et retour arrière sur un vrai profil. Aucun nouveau blocage identifié pour la recette develop.

GO develop après intégration du correctif RC2.18 et validation GitHub ; NO GO production. Prochaine étape : clôture de la recette et décision explicite quant au périmètre de la bascule ou poursuite fonctionnelle en develop.
