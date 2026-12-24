# RC2.21 — Candidate production (préparation)

Le dépôt develop conserve son comportement actuel. Le script `node scripts/prepare-production.mjs /chemin/vers/copie --candidate` modifie uniquement une copie de release explicitement désignée : active IndexedDB et ses protections sur main, active le shell versionné et change son identifiant de cache. Ne pas exécuter sur le dépôt de travail ni publier cette copie avant recette. Le script vérifie les motifs attendus avant toute écriture ; il ne constitue pas un déploiement atomique.

Test automatisé : `node tests/production-candidate.js` crée une copie temporaire, active la candidate, vérifie la migration des clés historiques non préfixées, le témoin, la persistance, l'isolation develop, le refus après divergence et la disparition de la base. IndexedDB est simulé. Le test est intégré à npm test.

## Portes restantes
- Tester la candidate sur une origine HTTPS jetable reproduisant le chemin /Lingua/, avec une sauvegarde synthétique historique et un ancien onglet.
- Tester le Service Worker réel, les imports hors ligne, la transition et le retour arrière compatible IndexedDB ; ne jamais désactiver le moteur après migration.
- Vérifier récupération externe, quota réel et appareils iOS/Android physiques. Ne pas utiliser les sauvegardes réelles pour les tests destructifs.
- Contre-audit indépendant et décision explicite avant publication. Aucun changement pédagogique ou linguistique.

GO develop pour tests ; NO GO main. Version applicative du dépôt inchangée.
