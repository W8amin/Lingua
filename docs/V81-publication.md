# V0.81 — Publication conditionnelle

Base RC2.22, CI déclarée verte par le responsable. Ne pas fusionner automatiquement.

1. Sur le checkout develop exact validé, exécuter `node scripts/package-production.mjs /tmp/lingua-v81-candidate` (dossier inexistant). Vérifier `sha256sum -c SHA256SUMS.txt` depuis ce dossier. Conserver cette copie et le SHA Git.
2. Sur une origine HTTPS jetable, servir le véritable commit actuellement déployé sous `/Lingua/`. Installer la PWA, créer progression et examen suspendu, exporter une sauvegarde. Fermer tous les clients avant remplacement des fichiers par la candidate. Vérifier activation du nouveau SW, migration, reprise, nouvelle écriture, fermeture/réouverture et hors ligne. Répéter sur iOS et Android physiques. Ne pas utiliser les données personnelles pour les essais destructeurs.
3. Vérifier le refus d'écriture sur quota réel ou documenter explicitement l'absence de preuve et décider du risque avant publication. Ne pas effacer les stockages pour contourner un échec.
4. Publier uniquement la copie activée et vérifiée, après GO explicite. Une fusion develop seule ne suffit pas. Adapter la publication GitHub Pages à la copie statique ou intégrer les deux fichiers activés après vérification ; ne pas publier les deux variantes simultanément.
5. En cas d'incident, suspendre les nouvelles écritures et conserver les sauvegardes. Ne jamais republier un runtime exclusivement LocalStorage après migration. Un rollback fonctionnel doit conserver le runtime IndexedDB et ses protections ; aucune image de rollback production distincte n'est certifiée ici. Tester cette image avant bascule.

Critères ouverts : transition depuis le vrai main, quota réel, appareils physiques, image de rollback production. Aucun GO main automatique. Aucun changement pédagogique ou linguistique.
