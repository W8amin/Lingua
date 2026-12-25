# Língua V0.83 — B.4 : benchmark des workers

Date : 25 décembre 2026. Base : B.3 validée sur GitHub par l'utilisateur.

## Périmètre et méthode

- Nouveau workflow indépendant `Benchmark V0.83.B.4`, exécuté uniquement sur develop lors d'un push modifiant le lot benchmark. Il n'a aucun droit de publication. Les configurations Playwright et le workflow Validation restent strictement inchangés (1 worker officiel).
- Quatre jobs comparent exactement les suites officielles sur un seul et même runner par job : browser (210 tests, trois profils), storage (19 tests) et production (4 tests) pour chaque moteur Chromium, Firefox, WebKit. 279 tests recensés par variante, 558 sur les deux variantes ; seuls les deux skips CDP historiques par variante sont permis, soit 277 réussites attendues par variante.
- Chaque job installe les dépendances/navigateur une fois, découvre le périmètre complet, puis exécute les commandes à 1 et 2 workers, sans filtre de fichier/titre et sans retry. Le temps réel inclut démarrage et arrêt des workers. Les rapports JSON, traces d'échec, commandes exécutées, versions et caractéristiques du runner sont isolés par suite et variante.
- Même nombre de tests, identités exactes, mêmes dérogations, zéro erreur globale, zéro flaky, zéro reprise et utilisation effective des slots sont exigés. Un échec empêche le calcul du gain correspondant. L'agrégation refuse les jobs incomplets, les duplications, les commits/tentatives/ordres divergents et ne calcule aucun chemin critique global si une comparaison échoue.
- L'ordre de mesure est 1 puis 2 lors de la première tentative ; un Re-run all jobs sur la tentative suivante inverse l'ordre pour limiter l'effet d'échauffement. Le reporter list + JSON est identique dans les deux variantes. Les temps ne comprennent pas la file GitHub, les installations, les tests Node, ni le packaging.
- La synthèse unique estime le chemin critique Playwright via le maximum des quatre jobs mesurés. Ce n'est pas la durée réelle du workflow Validation et ne doit pas être comparé directement à sa référence historique de 8 min 55 s.

## Contrôles effectués

| Contrôle | Résultat |
|---|---|
| Node, tests de validation des rapports et de la synthèse | 18/18 |
| Découverte des suites officielles (210 + 3 × 23) | 279 tests par variante |
| Rapport Playwright réel de skip CDP simulé (sans exécuter Firefox) | Contrat JSON vérifié |
| Chromium local : stockage, 1 et 2 workers | 19/19 pour chaque variante |
| Chromium local : production/transition/rollback, 1 et 2 workers | 4/4 pour chaque variante |
| Chromium local, smoke desktop/mobile/compact, ordre inversé | 6/6 pour chaque variante (uniquement les tests d'isolation B.3) |
| CLI de synthèse avec jeux de rapports synthétiques complets/incomplets | Agrégation valide / refus explicite |
| Validation YAML et vérification des fichiers inchangés | OK |
| Recette publication V0.82 | 34/34 |
| Artefacts production et rollback | Identiques fichier par fichier à la base B.3 |

### Mesures locales réelles (indicatives)

Chromium headless disponible dans l'environnement local, Node 24.24.0, Playwright 1.56.1, 9 CPU disponibles. Le moteur local diffère des installations de GitHub, donc seul le rapport CI guidera la B.5.

| Suite | 1 worker | 2 workers | Gain |
|---|---:|---:|---:|
| Stockage | 24,17 s | 14,71 s | 39,1 % |
| Production | 19,59 s | 12,25 s | 37,5 % |
| Total Chromium mesuré | 43,76 s | 26,96 s | 38,4 % |

Le smoke local de l'interface (6 tests, ordre 2 puis 1) a donné 4,69 s contre 4,01 s. Il valide la mécanique du benchmark mais ne mesure pas les 210 tests de la suite browser. Il ne faut pas extrapoler ces timings aux runners GitHub.

## Audit de non-régression et limites

- Pédagogique et linguistique : aucun module, examen, correction, contenu ou règle pédagogique modifié.
- Technique : uniquement un workflow de mesure, deux scripts de benchmark et synthèse, un fichier de tests et cette documentation. Aucun scénario officiel, port, worker officiel, format de stockage, design ou comportement de l'application modifié. La suite Node applicative de B.3 n'a pas été relancée intégralement, puisqu'elle a déjà été validée et n'est pas modifiée.
- Publication : production 82 fichiers et rollback 76 fichiers plus leurs manifestes, strictement identiques à B.3. Empreintes des manifestes : production `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907` ; rollback `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.
- Gravité : aucune anomalie bloquante observée localement. Recette distante obligatoire avant de décider d'activer des workers : les 210 tests browser complets, Firefox et WebKit natifs n'ont pas été exécutés localement. Les deux workflows peuvent allonger temporairement la consommation CI, sans changer les contrôles de publication.

## Intégration / restitution

1. Fusionner les cinq fichiers du ZIP à la racine de develop dans un unique commit. Aucun fichier à supprimer.
2. Nom du commit : `test(ci): benchmark one versus two Playwright workers`.
3. Le push lance Validation et le nouveau workflow Benchmark V0.83.B.4 automatiquement.
4. Attendre la fin des deux workflows. Dans Actions > Benchmark V0.83.B.4 > Summary > Artifacts, télécharger `benchmark-v083-b4-synthesis-1` (ou le numéro de tentative affiché), transmettre le ZIP ou son `summary.json`/ `summary.md`. Si une comparaison échoue, transmettre le rapport brut du moteur concerné. Le déclenchement manuel depuis GitHub dépend de la présence du workflow sur la branche par défaut ; inutile pour ce commit, qui déclenche le benchmark sur develop.
5. Pour une seconde mesure, utiliser Re-run all jobs dans le workflow Benchmark, afin que les quatre jobs appartiennent à la même tentative et que l'ordre soit inversé.

B.5 : analyser la synthèse, vérifier la reproductibilité, puis choisir le nombre de workers par famille de tests. Ne pas merger main ni modifier la CI officielle avant décision. Modèle conseillé : GPT-6.2 High pour l'analyse technique et le changement de CI.
