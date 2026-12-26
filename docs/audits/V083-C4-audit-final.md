# Língua — V0.83.C.4 : contre-audit final de non-régression CI

Date : 26 décembre 2026  
Branche : develop — commit b7ff4dd42493c92ea955960c4969b07c1e06ba59  
Workflow Validation : run 51873555056, trois tentatives ; rapport détaillé Browser de la tentative 3.

**Décision : GO pour clôturer l'audit C.4 et passer à C.5.** Le périmètre des tests est conservé, les trois tentatives sont vertes et la moyenne du workflow atteint 3 min 28. Les minutes runner augmentent ; la mesure exacte de facturation et les logs natifs détaillés restent hors preuve fournie. Aucun changement de code ni de configuration n'est réalisé par cet audit.

## 1. Provenance et comparaison de l'archive réelle

L'archive GitHub fournie Lingua-develop(1).zip contient le SHA complet dans son commentaire ZIP ; celui-ci correspond à coverage.json de playwright-report (1).zip et au SHA court b7ff4dd visible sur les trois captures. SHA-256 des fichiers reçus :

- Archive develop : 94754d5c2feddea6aebcce4ab831c9633f947c912cbe260f94aa93b7241c84f1.
- Rapport Playwright : e2b6c53f2df3624ba9951ad2073d170caa2ad48549cc2ca8bcba039131a2dbba.

Comparaison par SHA-256 de chaque fichier : **483/483 fichiers identiques** entre l'archive réelle et la reconstruction C.3.C locale ; aucun fichier manquant, supplémentaire ou divergent. La provenance est cohérente au sein des pièces fournies, sans interrogation indépendante de l'API GitHub.

Comparaison avec la V0.82 complète (452 fichiers initiaux) : 31 ajouts, 45 fichiers historiques modifiés, zéro suppression. Correction du comptage préliminaire qui indiquait 43 fichiers modifiés : le calcul automatisé sur les deux archives donne 45. Les modifications portent sur 39 fichiers spec historiques, deux serveurs de tests, trois configurations Playwright et validate.yml. Les ajouts sont les outils de diagnostic, de CI et d'isolation, les audits et un fichier spec supplémentaire. Aucun fichier applicatif, contenu pédagogique, dépendance npm ou vérificateur de publication modifié.

## 2. Couverture réelle et intégrité des preuves

Découverte locale via le véritable CLI Playwright de l'archive fournie (Node 24.24.0, Playwright 1.56.1, --list, --workers=2, --forbid-only). Les sept inventaires retrouvent exactement les empreintes C.1 épinglées :

| Suite | Scénarios recensés | SHA-256 des identités |
|---|---:|---|
| Browser | 210 | dbcabd6120b37d88a59e055b9be481c458f8ca36c2f0b2c75b70228e3532dc87 |
| Stockage Chromium | 19 | c4d1e904b3b75bebeb6cbeb45fa68f06f13c9c91661786a52e4ccb15af7f7583 |
| Production Chromium | 4 | 229a35f8e8e4b008a8c24f7c73b574a71b6c0a511b517e9922aa57d0d7bde8b5 |
| Stockage Firefox | 19 | a74568a3bef6ceb2e8a3ca5fca1cbd755cdbd6350ae805167f70b988fa3f81fe |
| Production Firefox | 4 | ad5a31df3f435ec996d12597a291ca10e43f217a18580382c6a6428b5fd7cd0d |
| Stockage WebKit | 19 | 06d80904300026ba638229b7c44fed2b9dcacc357631b8e06706628af0ed9d76 |
| Production WebKit | 4 | 6a2adeed78c9e8e9263460b71f836b58abfaa81ebb4d2ac2e35d542bd672424a |
| **Total** | **279** | Sept identités de suite concordantes |

Les filtres CLI du plan C.3.C redécouvert donnent 54 + 84 + 72 = 210, sans chevauchement ni omission ; les trois lots correspondent aux fichiers, effectifs et estimations de coverage.json. Chaque lot confirme deux slots 0 et 1 et toutes ses réussites. Les données internes du rapport HTML fusionné ont été décodées et comparées à la découverte locale par identité (projet, fichier, groupes, titre, ligne/colonne) : 210/210 mêmes identités, 70 par profil desktop/mobile/compact, 37 fichiers, aucun doublon. Chaque résultat individuel est réussi, une seule tentative de test, retry 0 ; statistiques : 0 échec, skip ou flaky, aucune erreur globale. Le rapport C.3.C correspond à la tentative GitHub 3, pas à l'ensemble des trois.

Les trois jobs natifs sont verts à chaque tentative. Leurs 69 scénarios recensés et la dérogation historique CDP spécifique à Chromium sont inchangés : 67 réussites + 2 skips attendus. Les logs individuels de ces jobs ne sont pas inclus dans le rapport Browser, donc ces nombres de résultats natifs C.3.C ne sont pas vérifiés ligne par ligne ; la preuve est la découverte complète, la conservation de la configuration et le statut vert des jobs.

## 3. Recette sur le code exact transmis (Node 24)

| Contrôle réexécuté | Résultat |
|---|---|
| npm test (94 commandes enchaînées) | Succès |
| npm run test:runtime-exams | 24/24 examens, 24 preuves et récompenses uniques |
| npm run test:volume | 1000 tentatives, 14 605 401 octets ; simulation Node, non quota navigateur |
| Isolation réseau et versions | Succès |
| Isolation workers, reset historique/rollback | Succès |
| Quatre suites Node benchmark/profil/shards | 68/68 |
| Recette V0.82 publication | 34/34 |
| Image production (82 fichiers hors manifeste) | Empreinte épinglée concordante |
| Image rollback (76 fichiers hors manifeste) | Empreinte épinglée concordante |

Les deux images regénérées sont identiques octet pour octet aux images C.3.C locales. Manifeste production a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907 ; rollback d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104. Aucun déploiement effectué. Les garanties restent : trois lots requis pour l'agrégateur browser, provenance liée commit/run/tentative, contrôle couverture et intégrité, packaging dépendant checks + browser + storage-cross-browser. Publication uniquement via procédure existante ; ne pas confondre succès du packaging et déploiement Pages.

La recette Node ferme la limite du précédent audit concernant Node 22. Les suites Browser natives et complètes n'ont pas été relancées localement : les rapports et captures de la CI constituent la preuve d'exécution.

## 4. Performance et occupation des runners

Temps affichés sur les captures (secondes). Les noms natifs étant tronqués, conserver l'ordre d'affichage plutôt que d'attribuer une durée spécifique à un moteur.

| Job | Tentative 1 | Tentative 2 | Tentative 3 |
|---|---:|---:|---:|
| Browser shard 1 | 176 | 152 | 167 |
| Browser shard 2 | 171 | 174 | 181 |
| Browser shard 3 | 165 | 165 | 169 |
| Browser (agrégation) | 11 | 15 | 15 |
| Storage 1 | 91 | 100 | 110 |
| Storage 2 | 92 | 73 | 66 |
| Storage 3 | 95 | 92 | 89 |
| Checks | 57 | 94 | 79 |
| Production-package | 8 | 8 | 9 |
| **Somme des neuf jobs** | **866** | **873** | **885** |
| **Temps mural Validation** | **199** | **208** | **217** |

27/27 jobs verts, sur trois tentatives d'un même workflow et SHA, non sur trois commits indépendants. Moyenne et médiane du temps mural : **208 s (3:28)**, plage 199–217 s (18 s). Référence V0.82 : 535 s ; gain 327 s (5:27), 61,1 %, facteur 2,57. C.3.B moyenne : 260 s ; gain additionnel 52 s (20,0 %). La cible est atteinte et conservée sur les trois runs (<4 min).

Dernier rapport C.3.C : temps de processus Playwright mesuré par le script (wallMs) 117,473 / 121,575 / 121,166 s (écart max-min 4,101 s) ; C.3.B rapport run 1 : 185,629 / 107,080 / 110,310 s (écart 78,548 s). Le plus long lot est 34,5 % plus court sur cette comparaison ponctuelle. Les temps jobs des trois lots ne divergent que de 11, 22 et 14 s selon les tentatives, contre 92 s sur la capture C.3.B initiale (234,145,142 s). Aucun gain supplémentaire exigé.

Somme des temps de jobs : 14:26 / 14:33 / 14:45, moyenne **14:34,7**. C.3.A : 11:36 (une capture) ; hausse 2:58,7 soit 25,7 %, pour 3:03 de délai mural économisé vs C.3.A. Diagnostic C.1 : somme 13:54, hausse 4,9 % vs ce profil (non comparaison stricte, car workflow diagnostique). Impossible de calculer la variation vs V0.82 et C.3.B en minutes runner complètes : durées détaillées de référence incomplètes. Ces sommes ne sont pas des minutes facturées : arrondis, quotas gratuits et règles tarifaires GitHub ne sont pas mesurés. Recommandation : conserver 3 runners Browser / 2 workers chacun ; examiner consommation GitHub en exploitation si quota ou facture deviennent contraignants.

## 5. Conclusion, anomalies et limites

- Bloquant actuel détecté : aucun sur le périmètre C.4.
- Pédagogie, linguistique, design, stockage et application : mêmes fichiers ; tests Node réussis, notamment 140 leçons, 648 blocs et 406 marques. Pas de relecture linguistique ni visuelle exhaustive nouvelle.
- Non bloquant : les résultats individuels natifs de C.3.C ne sont pas inclus ; la matrice native est verte et la découverte identique. Les trois tentatives démontrent stabilité observée, non absence garantie de futurs tests instables.
- Non bloquant : agrégation relative au périmètre découvert du commit ; elle ne détecte pas automatiquement une suppression intentionnelle de tests dans un futur commit. Conserver les inventaires C.1/C.4 comme référence d'audit et justifier toute variation future.
- Non bloquant : coûts réellement facturés inconnus ; dérive possible des poids, à surveiller si volume évolue. Les temps ne constituent pas un SLA.
- Aucun patch, commit ou rerun supplémentaire n'est nécessaire pour C.4. GO C.5 : documenter la référence de 3:28 (3 essais), les empreintes, les critères de maintien et la méthode de retour arrière, sans nouvelle optimisation de vitesse. Aucun merge main ou publication réalisé ni recommandé avant décision de clôture de la version.
