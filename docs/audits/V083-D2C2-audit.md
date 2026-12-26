# D.2.C.2 — Prototype de découpage des examens

Base : archive develop C.4 et patches C.5, D.1.B, D.2.A, D.2.B, D.2.C.1. Le déclencheur benchmark modifié manuellement n'est pas reconstitué ; aucun workflow n'est remplacé.

24 fragments générés (377 393 octets au total), 11 593 à 23 303 octets chacun. Référentiels historiques conservés. Le chargeur prototype ne charge qu'un identifiant autorisé, mutualise les appels concurrents, vérifie l'empreinte SHA-256 du contenu et renvoie une copie immuable. Une erreur libère la promesse applicative ; un échec d'import natif peut toutefois rester mémorisé par le navigateur jusqu'au rechargement. L'empreinte n'est pas une preuve de réussite ni une protection contre un client modifié.

Contrôles exécutés sous Node 22 : génération et vérification déterministe, 29/29 tests fragments, 21/21 tests index. Suite complète et navigateurs non exécutés. Aucun changement de src, content, assets, SW, notation, stockage, progression ou design. Le prototype reste dans scripts/ et n'est pas inclus par le constructeur de production. Aucun gain réseau applicatif encore mesuré.

Ajouts : 24 fragments, générateur, chargeur, test et présent rapport (28 fichiers). Modification : package.json (ajout des deux contrôles à la suite Node). Aucun retrait. CI develop obligatoire. Prochaine étape : intégration runtime et adaptation atomique des preuves en D.2.C.3, puis hors ligne. Blocage pour activation runtime : validation synchrone historique encore inchangée. Aucun blocage identifié pour le prototype testé.
