# Língua Preview 0.63

Refactorisation de V0.62 : six modules ES dans src/engines (correction, exam, progression, rewards, animation, immersion). Les interfaces, le rendu Three.js, les sauvegardes et l'orchestration restent dans app.js. Aucun changement pédagogique voulu. Les clés de stockage restent inchangées.

## Test local
Node 24 recommandé : `npm test`. Puis `python3 -m http.server 8000` et ouvrir http://localhost:8000. Internet nécessaire pour Three.js et Urbanist.

## GitHub
Sur develop uniquement, importer index.html, README.md, package.json, sw.js, src/ et tests/ depuis cette archive à la racine. Le workflow .github/workflows/validate.yml de V0.62 reste inchangé. Commit V0.63 - Engine modules. Vérifier Actions, puis tester en navigateur. Ne pas fusionner main avant validation finale.

## Préproduction facultative
Créer un dépôt public Lingua-dev, importer l'archive complète (workflow caché facultatif pour ce dépôt de test), activer Settings > Pages > Deploy from a branch > main > / (root). URL attendue https://w8amin.github.io/Lingua-dev/ après publication. Synchronisation manuelle pour le moment. Les sauvegardes LocalStorage sont partagées entre chemins du même domaine : utiliser un profil navigateur distinct pour tester, sans effacer les données de production. Une synchronisation automatique inter-dépôts nécessitera une autorisation dédiée.

## Limites
Tests unitaires et structurels exécutés localement, pas de test complet navigateur ni de migration réelle des sauvegardes. Les moteurs sont partiellement isolés : le rendu, la validation des examens dans l'interface et les effets de progression restent dans app.js. Pas de certification linguistique exhaustive. Pas de Vite, TypeScript ou IndexedDB à ce stade.
