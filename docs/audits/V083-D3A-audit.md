# Língua — V0.83 D.3.A : référence du moteur pédagogique

## Décision

Diagnostic uniquement. Aucun changement de comportement, d'interface, de contenu, de sauvegarde ou de publication. À intégrer sur develop. La V0.82 en production reste inchangée. Ne pas merger main à ce jalon.

## Base contrôlée

Reconstruction de l'archive utilisateur Lingua-develop (2)(1).zip (SHA-256 3124eac04104a99b6f9996610ee86a68de52e211e709b987f4466d54f7f48391), puis D2C6 (d54c43226228594f37f980e2e7d408882c506c4e2e8c53aa3cc946309b930425), puis D2C6.1 (207f8ccf86cbf3aad4b41d35ced0dac01348c8d3e3de928c72cf59893daf1776). 614 fichiers préexistants contrôlés par empreinte. Aucun modifié ou retiré. Le commit distant n'est pas vérifié directement.

## Protocole reproductible

- 20 modules A1 réels, 4 langues (PT-BR, ES, EN, JA), 140 leçons, 24 examens dont 4 bilans, 1080 questions officielles, 12699 cas de correction : réponses de référence, variantes, accents, vides, erreurs, crédit partiel et réponses ouvertes. Préparation et vérification via les fragments officiels, avec prérequis réels. Profils de progression 0, 5 et 24 récompenses ; ensembles synthétiques en mémoire, non sauvegardés.
- Neuf scénarios isolés. Sept échantillons par scénario, moyenne par lot à l'intérieur de chaque échantillon, pour amortir la résolution du chronomètre. Nombre d'itérations fixe dans le TSV. Warm-up puis validation de l'empreinte hors du chronomètre. La génération du corpus, les lectures disque et la préparation des fragments ne sont pas incluses. Le scénario de lecture module parse le JSON et exécute la validation réelle en mémoire ; ni réseau ni cache HTTP. Notation officielle préparée et vérification de preuve chaude excluent le premier chargement et son contrôle cryptographique. Le rejeu direct mesure le calcul hors cache.
- Rapports JSON (échantillons bruts, environnement, corpus, empreinte SHA-256 des résultats) et TSV. Empreinte du corpus : 08749f31626b5da454371dccf690a4b66d4c3aae3c19f367adf226c35f389a3e. Les deux exécutions du corpus final ont donné neuf empreintes de résultat identiques. Pour la D.3.B, comparer les empreintes exactes, pas uniquement les notes. Ne pas comparer des corpus différents ; mêmes runner, version Node, paramètres et conditions autant que possible.
- Node v24.24.0, Linux x64, AMD EPYC 9V74 80-Core Processor, parallélisme annoncé 9. Mesure locale de référence répétée hors de la suite npm test. Les temps sont descriptifs, ne sont pas des budgets bloquants et ne prédisent ni la latence utilisateur, ni celle du workflow GitHub. Les lots ne sont pas directement comparables sans considérer leur taille. Les assertions portent sur l'intégrité fonctionnelle. Toutes les mesures sont en millisecondes par LOT.

## Résultats locaux

| Scénario | Taille du lot | Min (ms) | Médiane (ms) | Max (ms) |
|---|---:|---:|---:|---:|
| Lecture JSON + validation | 20 modules | 5.934 | 7.335 | 12.417 |
| Génération vocabulaire | 60 ensembles vocabulaire | 0.556 | 0.866 | 3.025 |
| Correction entraînement | 12699 réponses | 22.923 | 24.014 | 29.105 |
| Notation examen | 96 examens | 15.962 | 16.755 | 17.539 |
| Notation officielle préparée | 24 examens | 4.304 | 4.670 | 4.973 |
| Rejeu direct des preuves | 24 preuves | 4.988 | 5.160 | 5.896 |
| Vérification preuve en cache | 24 preuves | 2.073 | 2.205 | 2.286 |
| Contrôles progression | 216 contrôles | 0.082 | 0.087 | 0.102 |
| Préparation des leçons | 140 leçons | 0.407 | 0.430 | 0.569 |

Profil CPU exploratoire séparé (80 lots de correction, échantillonnage V8, incluant la préparation du corpus) : fonction normalize dans pedagogy.js ~1143 ms de temps échantillonné propre, accents ~186 ms, assess ~108 ms, correctionRequest ~82 ms. Le profil confirme une piste de normalisation redondante plutôt qu'une justification de modifier les règles. Ces temps échantillonnés ne sont pas des latences unitaires ni des gains attendus.

## Retours d'audit et priorisation

| Constat | Risque | Décision |
|---|---|---|
| assess normalise la saisie et toutes les réponses, puis matches renormalise chaque paire ; la validation d'équivalence peut aussi être répétée. correctionRequest construit des copies des objectifs/réponses alors que le chemin synchrone exploite principalement response et activityId. | Optimisation potentielle ; changement linguistique bloquant si les variantes, accents, script, crédit partiel ou explications divergent. | D.3.B : factoriser les calculs purs au sein d'une correction ; conserver le contrat de correctionRequest et le contexte d'évaluation. Vérifier les six statuts et toutes empreintes. Pas de cache global non borné. |
| gradeExam valide puis filtre les six sections plusieurs fois. La notation sur réponses persistées et rejeu des preuves répètent des calculs par conception. | Toucher aux contrôles indépendants serait bloquant (falsification de notes, preuves ou récompenses). | Regrouper éventuellement les parcours internes sans supprimer de garde. Maintenir les frontières UI/transaction, prérequis, digest, intégrité, historique. |
| render() dans pilot.js relance loadPilot, parse et valide à chaque reconstruction ; 20 modules en ~7 ms au CPU local, mais le coût réseau et l'attente de navigation ne sont pas mesurés ici. | Modéré : invalidation de contenu lors d'une nouvelle version, erreurs de requête et isolation des onglets. | D.3.C : mesurer appels et cache local borné, avec contrôle d'identité/version et test d'échec/récupération. Ne pas réutiliser un référentiel non vérifié. |
| registry.list reconstruit un tableau et accessible recrée un Set via pilotReader. | Négligeable pour 20 modules (216 contrôles en <0,1 ms médian). | D.3.D : différer ou limiter à une adaptation mesurée pour un catalogue élargi ; pas de contournement des règles de progression. |
| lessonBlocks/validEmphasis et parcours des activités récurrents ; préparation 140 leçons ~0,43 ms, DOM non mesuré. Les leçons comportent des repères éditoriaux et aides japonaises. | Faible côté CPU ; régression visuelle ou de lisibilité bloquante côté rendu. | D.3.E : mesurer rendu navigateur et navigation avant adaptation ; conserver le texte, l'aération, les repères et romaji. |
| Restauration de l'historique intensif D.2.C.6 (~1,9 s pour 1000 tentatives) est une mesure app différente du présent diagnostic. | Priorité réelle pour sauvegardes volumineuses. | D.4 : étude stockage séparée, maintien de la preuve permanente et migrations non destructives. |

Audit pédagogique/linguistique : tous les fichiers de contenu et fonctions de correction originaux inchangés ; aucune nouvelle leçon ni règle ajoutée, pas de réécriture spécialisée. Les tests existants de variantes, leçons, preuves et examens passent. Ce diagnostic ne remplace pas une nouvelle relecture linguistique exhaustive. Audit technique : aucun défaut bloquant détecté dans le périmètre mesuré ; pas d'optimisation appliquée et aucun gain utilisateur revendiqué.

## Vérifications réalisées

- Deux tests dédiés réussis : matrice complète, déterminisme, résultats officiels, six statuts, et échec explicite sur divergence.
- npm test intégral terminé avec code 0 (tests Node existants, dont les tests d'intégrité et de leçon).
- Reconstruction candidate et rollback, validation épinglée et 36 scénarios de publication validés. Manifestes production 558aa89be2c1e632f0a169388964764b58b4ec69eae4d5f769f77319a0b05ec8 (122 fichiers), rollback d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104 (76 fichiers).
- Aucun test Playwright navigateur exécuté localement à ce jalon : la CI validate.yml reste inchangée et doit être verte après intégration. Le benchmark GitHub n'a pas encore été exécuté.

## Intégration et prochaine étape

Quatre nouveaux fichiers uniquement : script, test, workflow et audit. Aucun fichier à supprimer/remplacer. Le workflow indépendant se déclenche au push des fichiers diagnostic sur develop (ou déclenchement manuel si visible). Pas d'installation npm ni de navigateur nécessaire pour ce workflow. Il ne modifie aucun contrôle de publication.

Commit conseillé : test(perf): profile pedagogy engine (V0.83 D3A)

Récupérer l'artefact benchmark-v083-d3a-attempt-1 (JSON et TSV) après le run, même si validate.yml est déjà vert. Si le workflow n'apparaît pas dans la liste Actions, ouvrir le run déclenché par le commit sur develop, sans modifier main. Une fois la référence CI reçue : sélectionner la D.3.B, objectif de réduction du coût de correction mesuré à corpus et résultats strictement identiques, sans seuil arbitraire et sans supprimer une validation de sécurité.
