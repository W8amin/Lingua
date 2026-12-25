# Língua V0.83 — B.7 : activation hybride des workers CI

Date : 25 décembre 2026. Base : B.5 validée sur develop, complétée par les cinq fichiers du patch B.6. Référence réelle du workflow complet B.5 : 7 min 19 s (8 min 55 s avant optimisation).

## Décision fondée sur le benchmark B.6

Source : benchmark-v083-b6-synthesis-1.zip fourni par l'utilisateur, SHA-256 `75ecda3940d4a68fafa717e5223e44576db57fe6e256d17a12840a7a2c96737b`.
Run 51836103477, tentative 1, commit e9b18c5497eab2b8baad35511bd59cdce9355b80, ordre 2 → 3 → 4, quatre CPU sur chaque runner. Les sept suites et leurs trois variantes sont valides selon la synthèse détaillée : 837 scénarios recensés, 831 réussis, six exclusions CDP attendues (Firefox et WebKit), aucun échec.

| Job | 2 workers | 3 workers | 4 workers | B.7 | Gain vs 2 |
|---|---:|---:|---:|---:|---:|
| Browser | 339,27 s | 312,48 s | 307,63 s | 4 | 9,32 % |
| Chromium | 65,27 s | 64,08 s | 66,32 s | 2 | 0 % |
| Firefox | 42,47 s | 43,96 s | 45,87 s | 2 | 0 % |
| WebKit | 42,74 s | 40,14 s | 39,27 s | 4 | 8,11 % |

Les durées des moteurs additionnent leurs suites stockage et production. Chromium ne gagne que 1,19 s avec trois workers ; on conserve deux pour limiter la charge. Firefox est plus rapide à deux. Browser et WebKit stockage ont utilisé les quatre slots ; la suite production a au plus trois slots utiles dans ce benchmark.

La phase Playwright du chemin critique passe de 339,27 à 307,63 s, soit environ 31,63 s économisées. Si le reste du workflow demeure constant, 7 min 19 s pourraient devenir environ 6 min 47 s. Ce serait environ 24 % de moins que les 8 min 55 s initiales. Il s'agit d'une estimation, non d'une mesure du workflow B.7 ; une seule tentative de benchmark, dans un ordre donné, ne prouve pas la stabilité des timings. Les coûts de runner, d'installation, de file d'attente et de packaging ne sont pas inclus dans le benchmark.

## Patch

- Le workflow Validation déclare les workers au niveau des jobs qui les utilisent : 4 pour browser et 4 uniquement pour WebKit dans storage-cross-browser, sinon 2. Les trois commandes Playwright sont identiques à B.5.
- La matrice des moteurs et les six noms de jobs attendus restent strictement identiques, notamment pour le vérificateur de publication V0.82.
- Les tests, configurations locales (1 worker par défaut), workflows de benchmark B.4/B.6 et publication, délais, conditions, artefacts et contrôles restent inchangés.
- Retour à B.5 : restaurer le workflow précédent ou remplacer les deux valeurs '4' par '2' (ou remettre la valeur de l'environnement du job storage à '2'). Aucun changement d'état applicatif.
- Aucun fichier supprimé. Pas de modification du numéro de version applicatif ni des manifestes.

## Vérifications réalisées

| Contrôle | Résultat |
|---|---|
| Comparaison YAML structurée avant/après | Seules les déclarations env changent |
| Inventaire Playwright des sept suites aux valeurs B.7 | 279 tests, identités de scénarios identiques à B.5 ; 4/2/2/4 workers configurés suivant les jobs |
| Tests Node des benchmarks B.4 et B.6 | 43/43 |
| Isolation et reset des serveurs workers | OK |
| Smoke local Chromium desktop/mobile/compact à 4 workers configurés, fichier worker-isolation.spec.js | 6/6 (trois groupes de projet) |
| Recette publication V0.82 | 34/34 |
| Images production et rollback | Strictement identiques fichier par fichier aux images B.5 |

Manifeste production : `a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907`.
Manifeste rollback : `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.

Le smoke utilise un exécutable Chromium headless local et une configuration temporaire non livrée. Les trois moteurs et tous les scénarios ont été exécutés avec les valeurs choisies en B.6 sur GitHub ; ils ne sont pas intégralement relancés localement en B.7. La suite Node applicative complète n'a pas été relancée (aucun fichier applicatif modifié). La validation GitHub officielle B.7 doit confirmer le fonctionnement de la nouvelle affectation.

## Audit et gravité

- Pédagogie / linguistique : contenus, exercices, examens et notation inchangés.
- Technique : aucune anomalie bloquante observée dans les contrôles ci-dessus. Risque résiduel : contention CPU/mémoire et variabilité des durées ; observer plusieurs runs avant clôture du chantier.
- Stockage, design et publication : inchangés, pas de migration supplémentaire.

## Intégration

1. Fusionner le ZIP à la racine de develop, en remplaçant .github/workflows/validate.yml et en ajoutant ce document. Aucun fichier à supprimer.
2. Commit : `ci: tune Playwright workers per browser after B6 benchmark`.
3. Le push déclenche Validation. Les changements ne correspondent pas aux filtres de déclenchement du benchmark B.6.
4. Attendre les six jobs verts. Relever la durée totale, celle de browser et si possible celles des trois jobs storage. Vérifier 277 réussites et deux skips CDP attendus au total sur les sept suites, sans échec, et la présence des artefacts habituels.
5. Confirmer la stabilité sur plusieurs exécutions (idéalement deux ou trois runs verts) avant de clôturer B et d'entamer la prochaine étape. Ne pas merger main à ce stade.

Modèle conseillé : GPT-6.2 Medium pour ce patch CI ciblé ; GPT-6.1 avec raisonnement standard suffit pour analyser les résultats si aucune erreur.
