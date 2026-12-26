# Língua Preview — V0.83 C.5 : clôture du chantier CI

26 décembre 2026 — référence technique, non publication.

## Référence figée

Branche develop, commit `b7ff4dd42493c92ea955960c4969b07c1e06ba59`, workflow Validation 51873555056, tentatives 1–3. Archive source : 483 fichiers. SHA-256 archive : `94754d5c2feddea6aebcce4ab831c9633f947c912cbe260f94aa93b7241c84f1`. Rapport tentative 3 : `e2b6c53f2df3624ba9951ad2073d170caa2ad48549cc2ca8bcba039131a2dbba`.

| Indicateur | Référence |
|---|---|
| Temps mural V0.82 | 535 s |
| C.3.C (trois tentatives) | 199 / 208 / 217 s |
| Moyenne et médiane | 208 s |
| Gain | 327 s (61,1 %) |
| Temps cumulé des jobs | 866 / 873 / 885 s ; moyenne 874,7 s |
| Jobs réussis | 27/27 |
| Browser | 210/210, lots 54/84/72, deux workers chacun |
| Matrice native | 69 scénarios recensés, deux exclusions historiques ; jobs verts |

## Contrat de maintien

Conserver Node 24, ubuntu-24.04, trois lots Browser indépendants, deux workers par lot et par moteur natif. Checks, lots et matrice native démarrent indépendamment ; browser agrège les trois lots ; production-package attend checks, browser et storage-cross-browser. Aucun contournement du vérificateur de publication. Les preuves doivent appartenir au même commit, run et tentative : relancer tous les jobs si nécessaire.

Les sept empreintes d'inventaire et les deux empreintes de manifestes sont conservées dans `V083-C4-audit-final.md` joint au patch. Toute évolution du périmètre doit être explicitement justifiée ; l'agrégateur ne protège pas à lui seul contre une suppression de tests dans un futur commit. Les nouveaux modules peuvent légitimement augmenter les durées et les inventaires.

## Surveillance proposée

À chaque changement significatif de la CI : trois exécutions complètes sur un même commit, comparer médiane, temps cumulé, couverture, exclusions, retries et erreurs. Seuil indicatif de réexamen : médiane supérieure à 240 s à périmètre comparable, ou déséquilibre des lots supérieur à 30 s sur plusieurs runs. Ces seuils sont des alertes de maintenance proposées, pas des conditions automatiques de publication. Toute perte de couverture non justifiée ou preuve incohérente est bloquante indépendamment du temps. Archiver les rapports avant expiration (7 jours pour les preuves Browser). Vérifier la consommation réelle GitHub si les quotas deviennent contraignants ; le temps cumulé n'est pas une facture.

## Retour arrière CI

Ne pas confondre rollback du workflow et rollback du site. En cas de régression CI, créer une branche de correction depuis develop, comparer les fichiers de CI avec le commit de référence, restaurer uniquement les changements CI responsables (workflow, scripts, pondérations et tests associés de manière cohérente). Ne jamais réinitialiser les fichiers applicatifs ni supprimer les nouveaux tests pour retrouver un ancien inventaire. Faire relire le diff, exécuter la validation complète et contrôler les preuves avant intégration. En cas de problème de publication, utiliser séparément la procédure de publication/rollback existante avec autorisation explicite. Aucun merge main ni déploiement dans C.5.

## Audit C.5

Les archives source et rapport ont été rouvertes, leurs SHA-256 et la provenance coverage.json vérifiés. Les dépendances du workflow ont été relues. Ce patch ajoute uniquement deux documents sous docs/audits ; aucun fichier historique modifié ou supprimé. Les résultats d'exécution cités proviennent de C.4 et des captures, pas d'une nouvelle recette. Aucun changement pédagogique, linguistique, graphique, fonctionnel ou de sécurité. Aucun nouveau code à commenter. Pas de nouveau test local exécuté pour cette clôture documentaire. Les rapports natifs individuels et la facturation exacte restent non vérifiés, limites non bloquantes pour cette clôture.

## Suite proposée

Clôturer A–C (industrialisation CI) après intégration documentaire. D : profilage applicatif initial sans changement de comportement (chargement à froid/chaud, JS, contenu, IndexedDB, rendu et mémoire), puis choix des optimisations sur mesures. Conserver les étapes de validation, sécurité et audit final de la V0.83 avant toute publication. La numérotation détaillée des étapes restantes doit être réconciliée avec la roadmap initiale ; D est ici le nom du prochain chantier proposé, pas une suppression des contrôles prévus.
