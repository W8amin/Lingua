# Língua V0.83 — C.1 : audit du chemin critique et profil des tests

Date : 26 décembre 2026. Base : B.8 (deux workers dans Validation). Mesures utilisateur : B.8 8 min sur deux runs, B.5 7 min 19 s sur un run, B.7 7 min 32 s / 7 min 54 s / 7 min 35 s. Référence historique 8 min 55 s. Les mesures ne suffisent pas à établir une supériorité statistique des configurations. B.8 est conservée.

## Diagnostic architectural

Validation comporte six jobs, répartis en trois phases : checks ; Browser + trois moteurs storage-cross-browser en parallèle ; production-package si toutes les vérifications sont vertes sur un push develop. La publication repose notamment sur les noms et conclusions de ces jobs.

La capture du premier run B.7 (commit 848fcbf) indique checks 75 s, Browser 359 s, packaging 11 s et durée globale 452 s. Les trois jobs de stockage étaient verts, mais leurs durées ne sont pas visibles. Browser est le goulot observé dans cette capture. Le total des trois durées est 445 s, laissant 7 s d'intervalles/arrondis si ce chemin est bien le chemin critique. Ce découpage n'est pas une mesure de B.8.

Constats statiques :
- La phase checks retarde quatre jobs potentiellement indépendants ; le packaging doit impérativement continuer à attendre tous les contrôles.
- Chaque job navigateur installe npm et ses binaires/OS dependencies Playwright séparément. Quatre installations npm, quatre installations de moteur. Aucun cache explicite ; pas de package-lock.json dans la base reconstruite. Ne pas introduire npm ci ou un cache qui suppose un lockfile sans d'abord le créer et vérifier la reproductibilité.
- Browser parcourt 210 scénarios (trois profils). Les 69 scénarios des six suites natives stockage/production complètent la couverture. Total 279, dont deux skips CDP attendus (FireFox et WebKit).
- Les deux suites par moteur partagent le même job et s'exécutent séquentiellement. Leur découpage doit être évalué en tenant compte du coût des installations supplémentaires ; le job Browser demeure la priorité.
- Les suites diagnostic B.4/B.6 restent inchangées.

## Profil local des 94 commandes Node

Mesure séquentielle des commandes exactes de npm test (chaîne &&, commandes simples node, arrêt sur premier échec), sans instrumentation applicative. Node v24.24.0, environnement local avec 9 CPU annoncés disponibles, très différent des runners GitHub. Les 94 commandes réussissent. Temps cumulé 67,37 s, hors enveloppe npm et interface GitHub. Détail complet : V083-C1-node-profile.tsv.

| Commande | Temps local | Part |
|---|---:|---:|
| tests/indexed-pedagogy-exams.js | 22,58 s | 33,5 % |
| tests/v80-f3.js | 16,82 s | 25,0 % |
| tests/validate.js | 13,25 s | 19,7 % |
| tests/exam-permanent.js | 2,13 s | 3,2 % |
| Autres 90 commandes | 12,59 s | 18,7 % |

Les trois premières concentrent 52,64 s (78,14 %). Les deux premières parcourent chacune 24 examens, mais vérifient des couches différentes : gestion historique et restauration côté F3, transactions et preuves IndexedDB côté D.1. Elles ne doivent pas être considérées comme des doublons supprimables. Le validateur de syntaxe lance un processus Node par fichier JS et vérifie aussi les chemins HTML ; le coût de lancement des processus mérite une mesure spécifique. Ces résultats locaux ne sont pas extrapolés aux runners GitHub.

## Profil distant C.1

Le nouveau workflow « Profil CI V0.83.C.1 » reproduit la structure et les commandes de Validation sur develop, avec deux workers, et des reporters JSON supplémentaires pour chacune des sept suites Playwright. Le workflow Validation reste strictement inchangé. Les artefacts de profil ont leur propre préfixe et ne sont pas des artefacts de release. Le packaging diagnostique reproduit les contrôles existants sans déploiement. L'exécution supplémentaire consomme des minutes runner et ajoute des exports JSON.

La synthèse utilise les dates de début/fin des jobs et des étapes de la tentative exacte via l'API GitHub Actions (permission actions: read limitée au job de synthèse). Elle sépare installations npm, navigateur, exécutions, packaging, uploads, temps des jobs, intervalles et chemin critique. Elle fournit les durées des 277 tests réussis, en distinguant somme des tests et temps mural par suite. Classement des dix tests/fichiers les plus longs pour chaque suite. Les étapes Node sont mesurées à l'échelle GitHub (npm test agrégé) ; le détail des 94 commandes provient du profil local.

Contrôles : sept inventaires épinglés par empreinte des identités B.8, deux workers, slots, 277 succès / 2 skips CDP connus, absence de retries/échecs/flaky ; provenance des jobs, état et étapes requis. Aucun profil partiel n'est déclaré valide. Les empreintes doivent être actualisées explicitement si la couverture change ultérieurement.

Le temps du profil n'est pas équivalent à celui de Validation : reporters, exports JSON et synthèse ajoutent un coût. Le chemin critique rapporté exclut la file initiale et le job de synthèse mais inclut les exports JSON. Pas de gain promis par C.1. Le workflow se déclenche au push des fichiers diagnostic sur develop (Validation démarre aussi). Si un rerun est nécessaire, utiliser Re-run all jobs pour que les rapports soient issus de la même tentative.

## Vérifications faites localement

| Contrôle | Résultat |
|---|---|
| Comparaison du YAML C.1 et Validation | Commandes, dépendances, matrice et workers conservés ; reporters et artefacts diagnostic séparés |
| Inventaires B.8 de référence | 7 empreintes vérifiées, 279 scénarios |
| Tests Node diagnostic et benchmarks B.4/B.6 | 53/53 dont 10 nouveaux |
| Chaîne Node applicative mesurée | 94/94 |
| Isolation et reset | OK |
| Smoke local Chromium desktop/mobile/compact à 2 workers, reporters HTML et JSON | 6/6, inventaire list/résultat concordant |
| Simulation des sept rapports complets à partir des inventaires | 277 résultats simulés + 2 skips, contrôles acceptés (pas une exécution réelle) |
| Recette publication | 34/34 |
| Images production et rollback | Identiques fichier par fichier à B.8 |

Aucun test applicatif n'a été modifié. Les trois moteurs et toutes les suites n'ont pas été relancés localement ; le workflow de profilage GitHub doit désormais être exécuté et validé. Aucune anomalie bloquante connue localement. Pas de changement pédagogique, linguistique, design, stockage ou publication.

## Intégration

1. Fusionner les cinq fichiers du ZIP à la racine de develop. Aucun remplacement du workflow Validation, aucun fichier à supprimer.
2. Commit : `ci: profile validation critical path and Playwright test timings`.
3. Le push lance Validation et Profil CI V0.83.C.1. Attendre les deux résultats ; seul Validation est la recette officielle.
4. Dans Actions > Profil CI V0.83.C.1 > dernier run > Summary > Artifacts, récupérer c1-profile-synthesis-1 (ou suffixe de tentative correspondant). Transmettre le ZIP de synthèse, la durée de Validation et, si échec du profil, ses logs. Ne pas utiliser les images diagnostic en production.
5. C.2 : décision sur le cache npm / Playwright basée sur les temps d'installation. C.3 : étudier la suppression de la dépendance checks pour démarrer les jobs navigateur plus tôt *tout en conservant le verrou final de publication*. C.4 : optimiser les tests dominants sur mesures, sans retrait de couverture. Puis benchmark de non-régression.

Modèle conseillé : GPT-6.2 High pour C.1/C.3 ; GPT-6.1 Standard suffit pour lire la synthèse si tous les contrôles sont verts.
