# Língua V0.83 — B.5 : activation des deux workers de CI

Date : 25 décembre 2026. Base : B.4 validée sur GitHub par l'utilisateur.

## Preuves du benchmark distant

Source : archive de synthèse B.4 fournie par l'utilisateur, SHA-256 `d88f440e71d3a4ada5baba305ad2d7b2355e22b89b775ad76780a736c7c0a0b9`.
Commit `d56ca74250a7bd9a8a12f207c33cc56647c85a38`, run `51826647810`, tentative 1, ordre 1 puis 2. Les données de la synthèse ont été recomputées à partir des sept comparaisons détaillées : mêmes résultats, mêmes métadonnées et aucun contrôle invalide. Les quatre runners avaient quatre CPU disponibles.

| Job / suite | 1 worker | 2 workers | Gain |
|---|---:|---:|---:|
| Browser (210 tests) | 407,20 s | 337,67 s | 17,1 % |
| Chromium stockage | 57,04 s | 50,74 s | 11,0 % |
| Chromium production | 19,02 s | 13,09 s | 31,2 % |
| Firefox stockage | 34,31 s | 25,68 s | 25,2 % |
| Firefox production | 21,75 s | 16,39 s | 24,7 % |
| WebKit stockage | 37,10 s | 27,68 s | 25,4 % |
| WebKit production | 15,96 s | 13,17 s | 17,5 % |

Les 279 scénarios recensés par variante sont intacts : 277 réussis et 2 exclusions CDP attendues (Firefox et WebKit), soit 554 réussites sur les 558 exécutions recensées. Aucun échec, aucune perte de couverture. Les deux slots ont été effectivement utilisés dans chacune des sept exécutions à deux workers.

Par job, le gain est de 17,1 % (browser), 16,1 % (Chromium), 25,0 % (Firefox), 23,0 % (WebKit). Le maximum des jobs (estimation de la phase Playwright) diminue de 69,53 s. À autres durées identiques, la référence historique de 8 min 55 s pourrait devenir environ 7 min 45 s. Ce n'est pas une mesure du workflow complet : les installations, tests Node, file et packaging ne sont pas inclus dans le benchmark. Le rapport est issu d'une première tentative, avec ordre 1 puis 2 ; une mesure inversée confirmerait la reproductibilité, mais les sept gains positifs et l'absence de régression justifient une activation réversible à deux workers. Aucun résultat ne justifie encore trois ou quatre workers.

## Décision de mise en œuvre

- Dans `.github/workflows/validate.yml`, une variable unique `LINGUA_CI_WORKERS: '2'` est transmise explicitement aux trois commandes Playwright (browser, storage, production).
- Les trois configurations locales restent inchangées à un worker par défaut ; le workflow benchmark B.4 est inchangé.
- Aucun changement des jobs, noms, dépendances, timeouts, retries, reporters, contrôles, versions de navigateurs, packaging, artefacts ou workflows de publication.
- Le retour à un worker ne nécessite qu'un changement de valeur : `LINGUA_CI_WORKERS: '1'`. Aucun changement applicatif ni migration de données.

## Contrôles de livraison

| Contrôle | Résultat |
|---|---|
| Comparaison structurée du YAML avant/après | Seule la variable CI et les trois options workers changent |
| Découverte avec les commandes de Validation réelles, sur les sept suites | 279 tests, 2 workers configurés partout |
| Tests Node du benchmark | 18/18 |
| Isolation et reset des serveurs workers | OK |
| Smoke local Chromium desktop/mobile/compact à 2 workers | 6/6 |
| Chromium local stockage à 2 workers | 19/19 |
| Chromium local transition/production/rollback à 2 workers | 4/4 |
| Recette publication V0.82 | 34/34 |
| Images production et rollback | Identiques fichier par fichier à la base B.4 |

Les mesures locales utilisent l'exécutable Chromium headless disponible, uniquement pour confirmer le passage du paramètre CI ; les scénarios complets et les trois moteurs ont déjà été exécutés à deux workers dans le benchmark GitHub B.4. La recette officielle après changement sur develop reste à faire. La suite Node applicative de 94 commandes n'a pas été relancée intégralement puisqu'elle et ses entrées sont inchangées.

Empreinte du manifeste production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
Empreinte du manifeste rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

## Audit et gravité

- Pédagogique et linguistique : aucun contenu, niveau, examen ni notation modifié.
- Technique : aucune anomalie bloquante observée dans le benchmark distant ni la recette locale. Le risque résiduel est la variabilité de la charge des runners et la reproductibilité des timings ; la recette complète après activation reste obligatoire.
- Design, stockage utilisateur et publication : inchangés. Aucun risque de migration supplémentaire généré par ce lot.

## Intégration et validation

1. Fusionner les deux fichiers du ZIP à la racine de develop ; aucun fichier à supprimer.
2. Commit proposé : `ci: enable two Playwright workers after validated benchmark`.
3. Le push déclenche le workflow Validation habituel. Le benchmark indépendant n'est pas relancé par ces seuls changements.
4. Attendre la validation de tous les jobs. Transmettre la durée totale du workflow et, si possible, la durée du job browser et des étapes storage/production. Si une anomalie spécifique à la parallélisation apparaît, conserver les traces ; la variable CI permet un retour immédiat à un worker.
5. Clôturer le chantier B uniquement après la recette officielle et la mesure réelle de la durée. Ne pas merger main avant validation.

Modèle conseillé : GPT-6.2 High pour l'activation ; GPT-6.1 avec raisonnement standard suffit pour lire et comparer les durées, tant qu'aucune régression n'est détectée.
