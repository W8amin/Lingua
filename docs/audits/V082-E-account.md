# Língua Preview — V0.82.E, compte et réglages

Version : 0.82.0-alpha.5. Base reconstruite : V0.81 complète + V0.82.B + V0.82.C + correctif C.1 + V0.82.D. Les tests de D sont confirmés par l'utilisateur ; le dernier commit distant n'a pas été consulté.

## Périmètre réalisé

- Le bouton de profil historique et la destination Compte ouvrent le même dialogue réel. Grille profil/données sur grand écran, empilement sous 851 px, en-tête fixe dans la zone défilante, contrôles d'au moins 44 px.
- Profil indépendant pour les six langues historiques ; les mêmes champs, valeurs et clé de stockage sont conservés. Le changement de langue ne modifie pas la destination de formation. Confirmation si un brouillon non enregistré est abandonné lors d'un changement de langue.
- La confirmation du profil attend désormais la réussite de la persistance ; le dialogue reste ouvert en cas d'échec. Pas de modification des règles d'accès, du calcul d'XP ou des preuves d'examen.
- Sauvegarde/exports/imports, copies de sécurité, diagnostics et archives develop, retours locaux et réinitialisation sont regroupés par fonction. Les actions destructives gardent les confirmations et contrôles de révision existants. Pas de changement de schéma ni de nouvelle clé de stockage.
- Navigation clavier : focus initial, confinement dans le dialogue, Échap (hors sauvegarde en cours), restitution du focus et arrière-plan inerte pendant l'ouverture.
- Formulaire de personnalisation et détail audio/lecture du vrai pilote harmonisés visuellement. Les gestionnaires audio, choix de voix et aides japonaises restent identiques. Les réglages audio restent dans Formation, pas dans le compte.
- Cache de développement renouvelé et feuille CSS commune précachée ; générateur de candidate adapté. Aucun changement de workflow, de référence historique ou de rollback V0.81.

## Audit de non-régression

| Domaine | Résultat et gravité |
|---|---|
| Pédagogique | 26 fichiers de contenu strictement identiques, aucun moteur ni barème modifié ; risque résiduel négligeable. |
| Linguistique | Aucun texte de leçon, exemple, correction, aide à la lecture ou traduction modifié ; risque résiduel négligeable. |
| Technique | Tests Node historiques, recette navigateur ciblée et contrôles des artefacts ci-dessous ; CI réelle et recette manuelle encore nécessaires, notamment Firefox/WebKit. Risque résiduel majeur avant cette validation, pas de publication. |
| Accessibilité | Libellés explicites, contrôles tactiles, focus initial/restauré, arrière-plan inerte. Pas de certification WCAG complète ni de recette lecteur d'écran. |
| Documentation | Commentaires courts en français pour les nouvelles fonctions et règles non évidentes ; CSS scindée sans réécriture générale. |

## Contrôles locaux

- `npm test` : 93 commandes historiques, code retour 0 sur les deux exécutions, dont la version finale, dont contrôles de sauvegarde, architecture, leçons, examens et candidate.
- `npm run test:runtime-exams` : 24/24 examens de référence, 24 preuves et récompenses uniques, restauration exacte (double Node).
- `npm run test:volume` : 1000 tentatives, 14 605 401 octets, dix historiques restaurés (double Node, pas de quota natif certifié).
- Candidate statique construite, toutes les empreintes SHA-256 vérifiées ; rollback V0.81 restauré depuis la référence immuable et vérifié.
- Chromium local réel : test du compte (10 largeurs, 320–3840 px), profil, annulation du changement de langue, persistance après rechargement, export format 3, checkpoint IndexedDB, retour local, annulation de réinitialisation et d'import, paramètres audio/lecture. Comparaison réelle des mises en page bureau 1440 × 900 et mobile 390 × 844 par capture. 15/15 scénarios passent sur les trois configurations Playwright (desktop, mobile, compact : 9 tests E + 6 tests C/D) ; le CDN Three.js indisponible dans cet environnement a été servi localement avec le paquet exact 0.170.0, les polices distantes ne sont pas chargées. Ce sont des tests Chromium, pas trois moteurs de navigateur distincts.
- 4/4 scénarios B de navigation/verrouillage passent également sur desktop ; première exécution combinée 6/6 avec deux tests E. Les copies locales des tests et configuration Chromium ne sont PAS dans la mise à jour ; les fichiers de tests existants sont inchangés.

## Limites et décision

Le compte conserve le modèle de dialogue historique, plutôt qu'une route propre. Les actions de récupération gardent leur fonctionnement initial ; les scénarios E annulent les opérations destructives, ils ne certifient pas un rétablissement de bout en bout sur un appareil réel. Les voix et les polices dépendent de l'environnement navigateur. La mise en valeur éditoriale des paragraphes (gras, italique, soulignement) reste prévue au lot F, avec contrôle du texte original et de l'aération.

**GO uniquement develop pour recette CI. NO GO main / publication V0.82.** Le workflow de publication existant demeure dédié à V0.81 ; ne pas l'utiliser avec les nouveaux artefacts.

Mise à jour : 8 fichiers modifiés et 3 ajoutés (rapport compris), aucun supprimé. Commit proposé : `feat(ui): refactor account and settings (V0.82.E)`.
