# RC2.20.D — Recette finale (incrément 1)

La RC2.20.C.2 est déclarée réussie par le responsable du projet. Vérifier que le workflow manuel de rollback a bien été exécuté, indépendamment de Validation.

## Automatisation
Le scénario preprod-pwa vérifie le contrôle effectif par le service worker, la lecture et l'écriture hors ligne et la persistance après retour en ligne. Il est inclus dans la matrice native Chromium, Firefox, WebKit. Il ne valide pas la transition entre deux versions de service worker. Syntaxe vérifiée localement ; exécution navigateur non réalisée dans cet incrément.

## Recette physique — profil jetable uniquement
Pour chaque appareil, noter modèle, OS, navigateur, URL, version applicative, date et résultat de chaque étape. Utiliser une préproduction HTTPS effectivement hébergée ; le serveur local de test ne constitue pas un déploiement distant.

| Étape | Résultat attendu | iPhone Safari/PWA | Android Chrome/PWA |
|---|---|---|---|
| Ouvrir puis installer la PWA | Installation et lancement | À faire | À faire |
| Exporter une sauvegarde externe | Fichier accessible hors navigateur | À faire | À faire |
| Répondre, fermer et relancer | Réponse et XP conservés | À faire | À faire |
| Suspendre et reprendre un examen | Même session et réponses | À faire | À faire |
| Passer hors ligne puis relancer | Shell accessible et réponse persistée | À faire | À faire |
| Revenir en ligne | Dernière réponse conservée | À faire | À faire |
| Deux onglets | Pas d'écrasement de session | À faire | À faire |
| Récupération externe après effacement sur profil jetable | Progression restaurée | À faire | À faire |

Ne jamais effacer les données d'un utilisateur réel. Ne pas considérer WebKit automatisé comme un iPhone physique. Un refus de quota réel doit encore être observé ; le quota simulé ne suffit pas. La transition PWA entre versions et l'activation du runtime sur main restent à traiter. Aucun changement applicatif ni pédagogique dans cet incrément. NO GO main.
