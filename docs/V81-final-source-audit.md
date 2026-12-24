# V0.81 — audit des archives réelles

Main rc.2.15 : 298 fichiers. Develop rc.2.20 : 410 fichiers. 112 ajouts, 74 modifications, aucune suppression.

## AUD-PROD-01 (majeure)
Les workflows étendus sont dans workflows/ et non .github/workflows/. Le correctif copie les deux workflows dans le dossier actif. Conserver les originaux pour traçabilité. Le workflow manuel de rollback peut nécessiter sa présence sur la branche par défaut ; ne pas fusionner pour le rendre disponible.

## AUD-PROD-02 (majeure)
Le SW de main est network-first, la candidate cache-first pour le shell. Une transition directe ne garantit pas l'absence de mélange des modules anciens et nouveaux. Prévoir une transition contrôlée, tester sur origine jetable avec les deux versions réelles, puis valider le rollback qui conserve IndexedDB. Ne pas restaurer aveuglément le main rc.2.15 après migration.

## Résultats locaux
- Génération candidate et vérification SHA256 : réussies.
- production-candidate.js, preprod-migration-rollback.js, storage-resilience.js : réussis (simulation).
- Suite npm test : interrompue, pas de résultat global.
- Chromium réel : navigation bloquée ERR_BLOCKED_BY_ADMINISTRATOR, aucun résultat de migration native.
- 15 modules PT/ES/EN : différences limitées à layoutBlocks après comparaison JSON. 5 modules JA : autres différences, audit linguistique restant.
- Quota réel et appareils physiques : non confirmés.

GO develop pour activer la CI étendue. NO GO main. Aucun changement applicatif dans ce patch.
