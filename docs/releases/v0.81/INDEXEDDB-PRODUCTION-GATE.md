# Conditions de bascule IndexedDB — RC2.19
Décision : GO développements sur develop, NO GO activation production. Aucun déploiement, tag, merge ou changement de source effectué.

## Périmètre et responsabilité
La source active est sélectionnée par le chemin : /Lingua-dev/ utilise IndexedDB, /Lingua/ utilise LocalStorage historique. Cette séparation est intentionnelle. Un merge de fichiers ne suffit donc pas à activer IndexedDB en production. Ne pas modifier le préfixe, supprimer les clés historiques ou changer le gate sans une release de migration dédiée, revue et GO explicite.

## Avant toute activation production
- Confirmer les jobs CI de la release candidate (Node, 24 examens runtime, volume, Chromium, matrice Firefox et WebKit) et le commit exact ; conserver les logs. Un test d'émulation mobile ne remplace pas un appareil.
- Tester sur Safari iOS et Chromium Android réels, navigateur et PWA installée : création/connexion du profil local, leçon, révision, examen complet et suspendu, rechargement, multi-onglets, hors ligne, réexport/import.
- Qualifier la panne de quota native, le refus d'une écriture et la reprise avec état antérieur ; tester l'éviction sans destruction de données réelles. Le test Chromium avec quota artificiellement réduit ne suffit pas tant qu'il ne déclenche pas la panne.
- Revoir le gate et le namespace production : nouveau backend et témoin dédiés, conservation du LocalStorage, preuve d'absence de migration entre environnements, contrôles d'examens et validation des sauvegardes. Adapter les protections aujourd'hui limitées à develop avant toute activation.
- Tester la transition depuis la vraie version déployée sur GitHub Pages et PWA installée. Les clients très anciens ne connaissent pas les gardes actuels. Planifier fermeture des autres clients, conserver les sauvegardes hors navigateur. Vérifier le retour arrière dans un profil de recette uniquement.
- Valider les fichiers/règles de la version candidate et documenter les preuves de validation. Obtenir l'accord explicite du responsable (utilisateur) avant d'activer la production.

## Marche arrière / incident
1. Stopper la diffusion de la release concernée ; bloquer les écritures si l'intégrité est douteuse.
2. Fermer les anciennes pages/clients, ne jamais effacer les données du site. Exporter IndexedDB et l'ancienne source séparément ; conserver hors navigateur avec date, environnement et version. Si l'export normal est impossible, conserver le diagnostic brut comme pièce technique.
3. Vérifier les sauvegardes en profil isolé : nombre d'historiques, réponses, XP et preuves ; préserver les examens en cours. Ne pas importer le diagnostic brut.
4. Si la base est valide, tester le rollback du code uniquement dans le profil de recette ; attendre l'activation naturelle du Service Worker. Vérifier la dernière donnée commitée. La source historique peut être obsolète, ne jamais la réactiver automatiquement.
5. Base perdue et témoin présent : la restauration externe develop RC2.19 nécessite une base vide, un export schema 3 valide, une confirmation et un diagnostic frais. Si une ancienne version ne connaît pas la protection, ne pas y revenir. Base non vide/illisible ou perte simultanée du témoin : récupération supervisée sur une copie de fichier indépendante ; ne pas effacer l'original.
6. Reprendre uniquement après vérification des données et décision explicite. Les données plus récentes qu'un export peuvent être irrécupérables.

## Critères d'arrêt
Une divergence inexpliquée, un examen actif perdu, une transaction annoncée réussie avant commit, un fichier de sauvegarde invalide activé, ou une incohérence entre environnements sont des blocages. Ne pas réduire les tests pour faire passer la CI. Le développement pédagogique sur develop peut continuer tant que les protections et l'architecture sont inchangées.
