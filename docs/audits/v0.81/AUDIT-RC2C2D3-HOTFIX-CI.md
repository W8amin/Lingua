# RC2.18 — correctif ciblé du test de résilience Chromium

## Constat
Le rapport GitHub transmis par l'utilisateur indique 150 tests réussis, trois échecs (desktop, mobile, compact) sur la même injection CDP. La sauvegarde était annoncée avant l'injection ; le délai de 60 s s'écoulait sur `page.waitForEvent('crash')` et la vérification après redémarrage n'était pas exécutée. Le code ignorait les erreurs de la commande CDP, donc la cause exacte de l'absence de signal n'est pas établie.

## Correctif et limites
La fenêtre d'observation du crash est bornée à 5 s. Le rapport distingue explicitement le crash signalé et la fermeture forcée de l'onglet sans beforeunload si l'injection n'est pas observable. Dans les deux cas, la réouverture d'une nouvelle page et les assertions sur l'identifiant de réponse et sa valeur sauvegardée sont impératives. Aucun échec de persistance n'est ignoré. Le mode strict exige un crash confirmé et échoue sinon, même si la donnée est récupérée :
```sh
LINGUA_REQUIRE_RENDERER_CRASH=1 npm run test:browser -- --grep 'reprise après interruption Chromium'
```
Le mode CI normal ne certifie pas un crash si seul le repli est exécuté ; les annotations et la console permettent de le constater. La fermeture forcée ne remplace pas une coupure de courant ni un crash au milieu d'un commit. Aucun changement de code applicatif, de stockage, de barème ni de contenu pédagogique. Aucun fichier supprimé. La version applicative reste RC2.18.

## Audit qualité
Pédagogique et linguistique : inchangés. Technique : correction de l'instrumentation CI, pas de régression applicative identifiée dans les résultats fournis. Le défaut de signal CDP est bloquant pour la recette stricte sur ce runner, mais le repli permet d'exécuter la vérification de persistance. GO recette develop après validation des tests ; NO GO production.

## Vérification locale
- Mode strict : 3/3 tests, événement crash confirmé dans les trois profils Chromium, récupération vérifiée.
- Simulation de refus CDP : 3/3 tests avec une copie temporaire du scénario appelant une méthode inexistante ; erreur explicite et fermeture sans beforeunload, réouverture et valeur contrôlées. La copie de simulation est exclue de la livraison.
- Suite résilience complète : 21/21, code 0. Tous les scénarios d'interruption ont confirmé un crash sur cet environnement.
- Suite GitHub complète non relancée localement ; les tests Node et le code applicatif sont inchangés.
