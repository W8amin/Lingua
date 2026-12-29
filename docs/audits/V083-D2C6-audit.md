# V0.83 D.2.C.6 — benchmark profils

Base : archive Lingua-develop (2)(1).zip fournie. Cinq nouveaux fichiers, aucune modification du runtime ni de Validation. Les quatre profils sont générés avec la correction officielle et validés par le validateur historique complet. Le profil intensif contient 24 réussites et 976 échecs synthétiques corrigés, répartis sans dépasser 100 tentatives par examen. Ce ne sont pas des parcours utilisateur réels.

80 scénarios (4 profils × 2 écrans × 2 configurations SW × 5 répétitions). Chaque contexte est isolé. Restauration IndexedDB mesurée séparément. Cache HTTP vidé avant le premier rechargement ; CacheStorage conservé lorsque le SW est actif. Ce n'est pas une mesure de première installation ni une comparaison directe avec D.1 (écran différent). Contrôle des preuves, historiques et compteurs après les mesures. Le test hors ligne mesure l'accès à l'écran de préparation de l'examen, pas la finalisation. Les résultats bruts sont conservés même en cas d'échec.

Validation locale : 5 tests de fixtures réussis sous Node 22.16.0 ; syntaxe des scripts contrôlée. Playwright non installé localement : exécution navigateur et Node 24 à confirmer sur GitHub. Aucun gain mesuré ni validation de release revendiqués. Le workflow indépendant est déclenché par son ajout sur develop.
