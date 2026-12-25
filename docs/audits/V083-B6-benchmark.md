# V0.83.B.6 — Benchmark 2, 3 et 4 workers
Référence utilisateur : Validation 7 min 19 s (V0.82 : 8 min 55 s).

Quatre jobs indépendants, variantes séquentielles sur le même runner, ordre inversé lors d'une tentative paire. Inventaire complet, aucun retry, exclusions CDP historiques uniquement. La suite production contient trois fichiers : elle peut laisser des slots inutilisés ; le rapport conserve les slots effectivement observés et exige au moins deux slots. Les autres suites exigent tous les slots. Aucun changement de Validation, des configurations Playwright ou du code applicatif. Les scripts B4 sont conservés ; B6 possède ses propres scripts pour ne pas modifier la référence historique.

Contrôles locaux : 25 tests Node synthétiques, syntaxe des scripts. Aucun benchmark navigateur réel exécuté ici. Les durées, stabilité et saturation sur GitHub restent à mesurer. Une seule tentative ne suffit pas à démontrer la stabilité ; répéter avec Re-run all jobs si les résultats sont proches ou avant activation. Le workflow expérimental a un timeout de 60 minutes par job, sans changement des délais de Validation. Le benchmark augmente temporairement la consommation CI.

Intégration : ajouter les cinq fichiers sur develop. Récupérer benchmark-v083-b6-synthesis-1. Ne pas modifier main. Aucun choix de workers avant analyse.
