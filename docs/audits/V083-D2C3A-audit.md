# V0.83 D.2.C.3.A — Contrat de métadonnées
Base : archive Lingua-develop (1)(1).zip fournie par l'utilisateur.

Ajout d'une façade de métadonnées indépendante des banques complètes, dans scripts uniquement. Identifiants, questions connues, récompenses connues et prérequis directs. Les récompenses fournies doivent déjà être vérifiées ; cette façade ne valide ni une preuve ni une note. Les ensembles internes ne sont pas exposés.

Tests locaux Node 22.16.0 : 26/26 nouveaux tests (24 examens, toutes combinaisons de prérequis directs), 50/50 tests index/fragments, deux générateurs en mode check (24 examens, 1080 questions). Six scripts ciblés réussis : official-grading, pilot-progression, storage, exam-state-integrity, exam-permanent, production-candidate. Suite intégrale et navigateurs non exécutés ; validation CI Node 24 requise.

Audit pédagogique/linguistique : corpus inchangé. Audit technique : aucun fichier runtime, service worker ou packaging modifié. Aucun gain réseau attendu. Blocage pour activation : validation synchrone des preuves et intégration du chargeur restent à traiter. Les commentaires des nouvelles fonctions sont en français. Aucun changement de schéma ni de notation.

Patch : 3 ajouts (façade, test, audit), 1 modification (package.json), 0 suppression. Étape préparatoire uniquement ; ne pas publier sur main.
