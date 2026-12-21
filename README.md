# Língua Preview 0.62

Migration conservatrice depuis V0.61. HTML, six couches CSS, image et sept ensembles de données extraits. Les moteurs restent dans src/app.js. Les données restent en modules JS pour éviter un changement de chargement asynchrone.

## Test local
Node 24 recommandé : `npm test`. Puis `python3 -m http.server 8000` et ouvrir http://localhost:8000. Internet nécessaire pour Three.js et Urbanist.

## Git
Conserver main en production. Créer develop depuis main, copier le contenu de cette archive à la racine du dépôt (y compris .github), commit et push. Ne pas changer la branche de publication Pages. Tester localement. À la V0.66, ouvrir une pull request develop vers main et fusionner après validation. Conserver la même URL et ne pas effacer les données du navigateur.

## Limites
Pas de migration IndexedDB, pas de Vite/TypeScript, pas de tests navigateur complets. Le cache PWA est versionné; fermer les anciens onglets après mise à jour. La validation linguistique exhaustive n'est pas certifiée.
