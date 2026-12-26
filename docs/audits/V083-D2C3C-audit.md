# D.2.C.3.C — Prototype de vérification différée des preuves
Base : archive Lingua-develop (1)(1), patches C.3.A et C.3.B appliqués. SHA distant non contrôlé.

## Contrat
Entrée : identifiant et ligne historique JSON sérialisée. Sorties : verified (réussite rejouée), failed (échec authentique), informational (note seule), invalid (incohérence), unavailable (référentiel non vérifiable). Aucun droit ni écriture. La validation globale des sauvegardes, des prérequis et des transactions reste obligatoire. Le chargeur existant vérifie SHA-256. Cache de 128 entrées par contenu exact ; indisponibilité non mémorisée. Les commentaires français documentent les règles.

## Contrôles exécutés
Node 22.16.0 : 128/128 tests des cinq suites index, fragments, métadonnées, notation et preuves, dont 26 nouveaux. Comparaison avec validHistory pour les 24 examens, réussite/échec, anciennes preuves, six altérations par résultat ; test d'échec temporaire de digest puis reprise. Six scripts historiques réussis : exam-permanent, exam-coherence, exam-migration, exam-state-integrity, official-grading, production-candidate.

## Limites et gravité
Bloquant pour activation : validation globale asynchrone, contrôle de révision transactionnelle et traitement des erreurs au démarrage non intégrés. Le test d'indisponibilité simule une erreur de digest, pas une panne réseau navigateur. Mineur : Node 22 au lieu de 24. Suite complète et navigateurs non exécutés. Aucun changement de contenu, design, stockage ou runtime ; aucun gain réseau attendu. Le prototype ne constitue pas un validateur complet de sauvegarde. Aucun déploiement.
