# V0.82.D — Personnage et animations
Base reconstruite : V0.81 complète + B + C + C.1, sans accès direct au dernier commit GitHub. Version 0.82.0-alpha.4.

## Modifications
- Déplacement des sections collection et laboratoire dans le main, sans dupliquer les nœuds ni le canvas partagé. Grille responsive dédiée, aperçu puis catalogue en lecture mobile. Les routes et règles de déblocage existantes sont conservées.
- Présentation des cartes et couleurs, titres et texte utilisateur, état aria-pressed des onglets et de l'animation sélectionnée. Le catalogue est reconstruit par labOpen : l'état est maintenant dérivé du lecteur plutôt que de l'ancien bouton détaché. Aucun changement de moteur 3D, de stockage ou de notation.
- Cache de développement renouvelé et feuille CSS précachée ; adaptation du constructeur de candidate.
- Test Playwright ajouté : équipement/retrait, animation marche, pause/reprise, ordre des panneaux et retour accueil. Non exécuté localement (dépendances Three.js/Playwright Node non disponibles).

## Vérifications
- Syntaxe et chemins : OK.
- npm test : exécution interrompue par limite de temps après indexed-pedagogy-transaction ; les tests restants ont été lancés séparément et réussis, y compris production-candidate et shell-navigation. 24 examens de référence validés par simulation.
- Chromium : 20 contrôles statiques (2 vues × 10 largeurs, 320–3840 px) réussis. HTML/CSS réel avec catalogue de démonstration, scripts retirés ; ne valide pas le rendu WebGL ni les interactions réelles.
- 26 fichiers de content/ identiques octet pour octet ; aucun fichier de stockage ou de moteur modifié.

## Risques et décision
Pédagogique et linguistique : négligeable, contenu intact. Technique : validation fonctionnelle CI obligatoire (majeure jusqu'à confirmation). Fidélité visuelle et WebGL : recette manuelle nécessaire. Aucun changement de main ni publication. 5 fichiers modifiés, 3 ajoutés, aucun supprimé. Commentaires courts en français.
