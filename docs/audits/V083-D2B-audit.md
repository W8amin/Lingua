# Língua Preview — V0.83 D.2.B : chargement différé de Three.js

## Périmètre et décision
Base reconstruite depuis l'archive develop du commit C.3.C b7ff4dd, puis les mises à jour C.5, D.1.B et D.2.A. Les éventuels changements manuels postérieurs du dépôt ne sont pas inclus ; la recette GitHub doit confirmer les empreintes. Aucun changement de données, de contenu pédagogique, de calcul des preuves ou de règle d'examen.

- Suppression des deux imports statiques de Three.js 0.170.0 et OrbitControls ; import dynamique partagé par une promesse unique.
- Aucun contexte WebGL, géométrie 3D, miniature 3D ou boucle de rendu au démarrage de l'accueil.
- Initialisation au premier accès Personnage/Animations ou Formation si le parcours brésilien contient des récompenses acquises. La carte SVG et le compte restent indépendants.
- En attente, la carte utilise des icônes SVG existantes ; les miniatures 3D d'origine remplacent ces icônes après chargement. Les actions du catalogue et du laboratoire restent inertes jusqu'à disponibilité. En cas d'échec CDN/WebGL, message dans l'aperçu ; la navigation reste accessible, rechargement manuel pour réessayer.
- Pas de changement des modèles, caméras, animations, cosmétiques ni de l'import map. Une fois initialisé, le moteur conserve son fonctionnement et sa boucle historique : optimisation de la boucle et libération mémoire réservées à D.5. Le CDN reste requis pour le premier rendu 3D ; le hors-ligne complet des modèles n'est pas garanti.
- Cache de develop renouvelé ; mécanisme de verrouillage/activation SW inchangé. Nouvelle empreinte candidate, repli historique inchangé. Aucun déploiement.

## Contrôles
- Node 24.24.0 : npm test terminé avec succès (94 commandes/scénarios historiques selon inventaire C.5 ; aucun script supprimé). Six tests d'agrégation du benchmark terminés avec succès.
- Chromium local (Three.js 0.170.0 réel servi depuis le paquet local via routage de test, car accès CDN non validé dans cet environnement) : 18 tests existants ciblés et 9 nouveaux tests réussis, répartis sur desktop, mobile et compact. Tests de CDN bloqué, chargement retardé et navigation concurrente, récompense acquise par preuve officielle. Première version du test d'animation attendait par erreur la visibilité des champs techniques volontairement masqués ; assertion corrigée pour vérifier la sélection et leur présence DOM, puis 9/9 réussis. Les modifications de routage local et de config Playwright sont exclues de la livraison.
- Inventaire Browser : 210 identités existantes conservées, 9 ajoutées, 219 au total (73 par profil). Aucun changement du sharding ni des workers.
- Tests Node de volume et examens : 24/24 examens officiels à 100, 24 preuves/récompenses uniques et restauration exacte ; 1000 tentatives synthétiques, aucune lecture globale des réponses ou brouillons dans les opérations ciblées. Double Node, aucun quota natif certifié.
- 36 contrôles de publication validés, package candidat 82 fichiers, SHA256 du manifeste e1d74fc2146b984d09b81a65ce2c341a0bc90c3648d9ff6f3d92df1a3dfd0d54 ; rollback 76 fichiers, SHA256 du manifeste d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104 (identique D.2.A).
- CI complète et tests natifs Firefox/WebKit à confirmer sur GitHub Actions. Aucun résultat de performance distant D.2.A ou D.2.B reçu lors de cette livraison.

## Benchmark
Conserve les métriques historiques de D.1 et ajoute characterRenderReadyMs (du clic Personnage jusqu'au canvas et à la miniature 3D visibles), en plus du délai d'affichage du panneau characterMs. Cet ancien indicateur ne représente plus la disponibilité graphique et ne doit pas être interprété comme tel. Le coût du premier rendu est déplacé vers la première utilisation ; aucune mesure de temps ne peut être annoncée avant exécution sur le même runner. Référence D.1 : environ 207 ko de transfert observable pour three.module.js sur accueil desktop; davantage peut être économisé en incluant les modules associés, selon cache et restrictions Resource Timing. D.2.A : 774 743 octets économisés sur le poids de l'illustration, non encore comparés au benchmark. La mesure de transfert n'est pas une simulation de mobile physique ni de réseau réel.

## Suite
Intégrer uniquement sur develop, valider Validation et lancer un nouveau benchmark D.1 sur le commit D.2.B. Transmettre raw.json et summary.json (ou l'artefact ZIP) pour comparaison avec la référence D.1.C. D.2.C : étudier le chargement du corpus d'examens sans affaiblir l'intégrité de l'IndexedDB. Pas de passage en main à ce stade.
