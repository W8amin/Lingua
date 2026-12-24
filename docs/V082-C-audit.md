# V0.82.C — lot initial accueil et formation
Base reconstruite : V0.81 complète + patch V0.82.B. Version 0.82.0-alpha.3.

## Modifications
- Accueil : cartes aérées et reprise du prochain module accessible pour la langue sélectionnée si profil existant. Pas de mémorisation supplémentaire de la dernière langue ; pas de reprise automatique du dernier onglet de leçon.
- Formation : grille modules à gauche / carte à droite au-dessus de 1100 px, empilement modules puis carte en dessous. Réutilisation du SVG et des commandes historiques, sans changement des règles d'accès. Les compteurs et représentations historiques de la carte restent à harmoniser avec le catalogue réel ; pas de nouvelle carte.
- CSS isolé de pilot.html, cache de développement renouvelé et script candidat adapté. Commentaires français pour la nouvelle fonction et les règles de disposition.

## Contrôles
- npm test : code retour 0. 26 fichiers de contenu identiques octet pour octet ; pilot.html, pilot.js et styles pédagogiques inchangés. 140 leçons, 648 blocs, 122 sections, texte préservé ; tests romaji et navigation réussis.
- Chromium : 10/10 contrôles de géométrie sur le HTML réel et CSS avec état DOM simulé, de 320 à 3840 px ; pas de débordement horizontal et ordre correct. Ce n'est pas un test de l'application initialisée.
- Nouveau scénario Playwright course-v082c.spec.js : syntaxe vérifiée, exécution réelle à faire en CI (dépendances Three.js/Playwright JS non disponibles localement). Vérifie reprise, zoom, verrouillage et ordre responsive. Pas de validation visuelle exhaustive, ni Firefox/WebKit.

## Audit
Pédagogique et linguistique : aucune modification, risque résiduel négligeable pour les textes. Technique : suite Node verte ; interactions réelles carte et reprise non validées localement, risque majeur jusqu'à CI et recette manuelle. Publication V0.82 bloquée par la recette et la chaîne de publication encore V0.81. Le gras/italique/soulignement reste prévu au lot F. Le lot C est une première intégration et non une reproduction pixel à pixel de la maquette.

5 fichiers modifiés, 3 ajoutés (rapport compris), 0 supprimé. GO develop uniquement pour validation, NO GO main. Commit : feat(ui): refactor home and course layout (V0.82.C).
