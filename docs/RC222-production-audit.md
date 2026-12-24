# RC2.22 — Contre-audit de la candidate production

Base : RC2.21, CI déclarée verte par le responsable du projet. Aucun accès direct aux résultats GitHub.

## Contrôles locaux
- Scripts production-candidate, preprod-migration-rollback, storage-resilience : 3/3 réussis (simulateur).
- Syntaxe des quatre fichiers JavaScript de recette/configuration : valide.
- Serveur isolé : démarrage et réponse HTTP contenant la politique IndexedDB activée vérifiés.
- Playwright absent localement : aucun résultat navigateur natif revendiqué.

## Risques et critères de publication
- Majeur : la candidate native n'était pas couverte directement. Nouveau job dans la matrice existante, à exécuter sur les trois moteurs.
- Majeur : transition depuis le véritable ancien Service Worker de main non vérifiée par ce scénario (profil neuf, données historiques synthétiques). Tester avec le commit réellement déployé, sur la même origine de recette, puis activer la candidate et vérifier les écritures et le rollback compatible IndexedDB.
- Majeur : quota réel et éviction non confirmés ; recette iOS et Android physiques à réaliser. Export externe préalable obligatoire pour la recette destructrice.
- Majeur : la candidate reste générée en copie ; une fusion seule ne l'active pas. Préparer et vérifier le contenu exact à publier, conserver une version de rollback compatible IndexedDB. Ne jamais revenir au moteur LocalStorage seul après de nouvelles écritures IndexedDB.
- Pédagogique et linguistique : aucun contenu modifié. Documentation : commentaires courts en français.

GO develop pour recette ; NO GO main jusqu'aux validations ci-dessus. Ce contrôle n'est pas un audit indépendant exhaustif.
