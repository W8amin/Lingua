# Língua Preview — audit V0.82.B

Date : 24 décembre 2026. Version source : `0.82.0-alpha.2`. Lot de développement, non publiable en l'état.

## 1. Périmètre et référence

Base : archive complète V0.81 fournie dans la conversation, SHA-256 `4843f763a11dc1a94f91d772f2537f5261333844a17c8bd4b5785b2c8c424f76`. Maquette V0.82.A validée avec demandes de conservation des paragraphes aérés, inversion carte/module et mise en valeur éditoriale.

Le lot B est le socle technique commun, non la refonte finale de l'ensemble des écrans. Les deux entrées historiques restent fonctionnelles. Les cinq destinations relient les écrans et composants en service, pas des données fictives. Aucun nouveau système de progression ou de stockage n'est ajouté.

## 2. Implémentation

- `styles/shell.css` : rail latéral à partir de 701 px, barre basse à 700 px et moins ; conteneurs fluides, maximum 1560 px pour l'accueil et 1100 px pour le pilote ; largeur de lecture pédagogique de 68 caractères typographiques (`ch`) conservée. Navigation et zones de contenu se redimensionnent avec la fenêtre, sans dépendre de la taille physique de l'écran.
- `src/services/shell-navigation.js` : cinq destinations, liste blanche des vues/langues, URL relative aux deux entrées, sélection active `aria-current`, contrôle de la disponibilité de la navigation.
- `index.html`, `src/app.js` : intégration des destinations aux fonctions existantes, accès direct filtré, dialogue Compte existant avec gestion du focus et Échap, onglet Animations existant. Tutoriel conservé.
- `pilot.html`, `src/pilot.js` : navigation commune de la formation, langue propagée vers l'accueil, verrouillage de la navigation pendant l'examen (y compris suspendu/état corrompu ou commande en cours), garde d'entrée historique toujours active. Évite une sortie ordinaire par la nouvelle navigation tant que les écritures sont en attente ou non confirmées.
- `sw.js` et `scripts/prepare-production.mjs` : préchargement des deux nouvelles ressources, nouveau namespace de shell de développement et adaptation de la construction candidate. Le contrat IndexedDB, le code de migration et le rollback V0.81 restent intacts.
- `package.json`, tests : incrément alpha et test de contrat, quatre nouveaux scénarios navigateur exécutés pour les trois projets Chromium usuels.

## 3. Contrôles de non-régression

Comparaison binaire avec la V0.81 : 26 fichiers de contenu inchangés, moteur pédagogique, correcteurs, barèmes, progression, garde `src/exam-entry.js`, services de stockage/examen, CSS du pilote et découpage des leçons inchangés. Aucun fichier existant supprimé. La vérification du découpage confirme 140 leçons, 648 blocs et 122 sections annotées, texte préservé. Les aides japonaises (romaji, lectures inline et formes grammaticales) sont conservées. Pas de modification linguistique ou de réécriture du contenu dans ce lot.

### Recette exécutée localement

| Vérification | Résultat |
| --- | --- |
| Suite `npm test` (incluant le nouveau contrat de navigation) | Réussie |
| `npm run test:runtime-exams` | 24/24 examens à 100, preuves/récompenses uniques et restauration exacte (double Node) |
| `npm run test:volume` | 1 000 tentatives, 14 605 401 octets, aucune lecture globale des réponses/brouillons, 10 historiques restaurés (double Node) |
| Nouveau socle : 4 scénarios × desktop/mobile/compact | 12/12 |
| Examen historique espagnol, session et suspension inter-onglets, préproduction PWA hors ligne : 4 scénarios × 3 | 12/12 |
| Comparaison de la version cible : architecture, stockage candidat, découpage, romaji, contrat navigation | Réussie |
| Construction des deux artefacts statiques CI et vérification SHA256SUMS | Réussie localement, sans déploiement |

Total ciblé navigateur sur l'état final : **24/24**, en Chromium local, configuration sur une seule origine de test, trois profils d'écran. Le scénario de formation teste les blocs japonais réellement rendus, les destinations et la langue ; la vérification responsive du pilote couvre dix largeurs de 320 à 2560 px. Contrôles visuels sur captures accueil et formation desktop, formation mobile. Le modèle Three.js exact utilisé par la V0.81 a été fourni localement au navigateur de test et la police externe a utilisé son repli local (CDN non disponible dans cet environnement). Les fichiers de test de livraison n'introduisent pas ces adaptations locales.

Une première vérification de parcours a détecté une ambiguïté de nom accessible sur le lien de retour d'examen ; le libellé historique a été rétabli et le parcours repasse sur les trois profils. Les fixtures et tests historiques livrés restent inchangés. La matrice complète de GitHub Actions (dont Firefox/WebKit) n'a pas été exécutée dans cet environnement ; les vrais appareils et la police Urbanist chargée depuis le réseau restent à vérifier.

## 4. Audit des écarts

| Écart / risque | Gravité | Décision |
| --- | --- | --- |
| Intégration de la nouvelle navigation avec examens et sauvegardes | Critique ; aucun échec résiduel constaté dans la recette ciblée | CI complète sur develop avant étape C |
| Matrice Firefox/WebKit et appareils physiques non exécutée localement | Bloquant pour publication, pas pour remise sur develop | Lancer les workflows existants |
| Accueil, carte et fiche de module encore en présentation historique, certains titres/logo historiques subsistent | Non bloquant pour B | Refonte C, avec inversion carte/module validée |
| Compte en dialogue et Animations dans le catalogue historique | Non bloquant pour B | Refonte détaillée C–E suivant le plan validé |
| Gras/italique/soulignement éditorial sur les termes importants pas encore intégrés | Non bloquant pour B | Lot F, sans modifier l'espacement ni le texte pédagogique ; contrôle par module |
| Publication manuelle V0.81 verrouillée par empreintes historiques ; noms d'artefacts CI encore V81 | Bloquant pour publication V0.82 | Ne pas publier ces artefacts ; adapter et valider la chaîne de publication lors du lot final |

## 5. Installation et suite

Décompresser l'archive de mise à jour à la racine de `develop` au-dessus de la V0.81 complète. Elle contient uniquement les huit fichiers modifiés et cinq fichiers nouveaux, dont ce rapport, sans suppression. Aucun workflow ne doit être déplacé ni remplacé par ce lot. Vérifier le diff avant commit ; conserver les éventuelles modifications locales sans rapport avec le lot.

Commit conseillé : `feat(ui): add responsive shell and shared navigation (V0.82.B)`.

Ne pas fusionner dans main, ne pas lancer le workflow de publication. Après validation de tous les tests CI sur develop, passer à C : refonte de l'accueil et du parcours de formation/carte selon la maquette validée.
