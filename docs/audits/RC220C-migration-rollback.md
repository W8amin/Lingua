# RC2.20.C — Recette préparatoire migration et retour arrière

La RC2.20.B est déclarée validée sur GitHub. Cet incrément de tests ne change pas le runtime ni la version applicative.

## Résultat local
Le test `node tests/preprod-migration-rollback.js` passe avec le double IndexedDB. Il construit une sauvegarde synthétique comprenant une preuve officielle, un examen suspendu, des préférences et une progression ; vérifie l'archive historique, la reprise, une nouvelle réponse, la réouverture et le refus d'une écriture après divergence historique. La source main reste isolée.

## Retour arrière
Ne jamais redéployer une version exclusivement LocalStorage après activation IndexedDB : les écritures nouvelles ne sont pas répliquées dans la source historique. Un rollback doit conserver le runtime IndexedDB, le namespace, le format des données et les protections de récupération. Avant déploiement, exporter les données hors navigateur ; conserver la version compatible précédente ; tester la transition du Service Worker avec deux builds distincts sur la même origine et le même chemin. En cas de divergence, arrêter les écritures, exporter les deux sources et réconcilier explicitement. Ne pas supprimer la base ni le témoin.

## Limites et critères
La réouverture avec le même runtime n'est pas un test de rollback entre deux versions. Le test local ne remplace ni une sauvegarde réelle anonymisée, ni la recette native, ni le test de quota réel, ni les appareils physiques. La bascule main reste interdite jusqu'à validation de ces points et disponibilité d'un build de rollback compatible. Aucun contenu pédagogique ou linguistique modifié. Commentaires du test en français.
