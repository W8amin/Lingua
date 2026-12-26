# Língua Preview — V0.83 D.2.C.1 : index léger des examens

26 décembre 2026 — Préparation du chargement différé, sans changement du runtime.

## Périmètre et choix d'architecture

Base locale : D.2.B reconstruite à partir de la source C.3.C et des patchs précédents. La dernière mesure distante D.2.B a été associée au commit `947534d835caeb6ecbc16f4e091253025199dce2` ; le checkout de ce commit n'a pas été récupéré à nouveau pour cette étape. Les éventuels changements manuels postérieurs ne sont pas inclus dans le patch. Le contenu exact de package.json est celui de la base reconstituée, enrichi de deux commandes.

- Un générateur déterministe lit le manifeste des modules, le référentiel officiel et les bilans cumulatifs. Le référentiel officiel reste contrôlé en amont par le générateur historique.
- Le fichier généré contient uniquement le type, la langue, le niveau, les identifiants de questions en ordre source, la clé de récompense, les récompenses prérequises et une empreinte SHA-256 de chaque référence complète (JSON.stringify).
- Les identifiants de questions restent locaux à chaque examen ; les 24 clés de récompense sont distinctes. Les objets et tableaux sont gelés ; le dictionnaire ne possède pas de prototype.
- La génération bloque sur une référence absente/supplémentaire, une incohérence d'identité ou de manifeste, une question dupliquée ou invalide, ou un prérequis sans référence. Le contrat cumulatif couvre actuellement A1, modules 1 à 5, pour pt-BR, es, en, ja ; tout nouveau type de bilan nécessite une adaptation et des tests.
- L'empreinte détecte une évolution du référentiel, y compris une correction dont l'identifiant ne change pas. Elle ne constitue ni une preuve de réussite, ni une signature de sécurité, ni un substitut à la correction complète.

**Décision pour limiter le risque :** l'index reste dans scripts/generated/ et n'est pas encore importé dans l'application. Aucun changement de src/, content/, styles/, HTML, service worker, stockage, examens, migration, verrou, notation, preuve ou chargement actuel. Le déplacement dans une zone distribuée et le précache seront traités quand il sera utilisé par le runtime. Les scripts de packaging et de vérification D.2.B restent donc strictement valides.

## Taille constatée

| Élément | Octets non compressés | Octets gzip (Node zlib, par fichier) |
|---|---:|---:|
| Banque officielle + cumulatifs | 517 821 | 66 533 |
| Index généré | 22 712 | 3 583 |
| Différence théorique | 495 109 (95,6 %) | 62 950 (94,6 %) |

SHA-256 de l'index généré : `e2a930205408a31205802623c2fd1e3e84e6c8c64e39b3ecc1a0ec2f450b12a1`.

Ces chiffres comparent des fichiers, pas un démarrage mesuré. Les banques restent chargées comme avant en D.2.C.1. Une partie ou la totalité du référentiel peut rester nécessaire au démarrage des profils possédant des preuves. Le gain réel et le coût de la première utilisation seront à mesurer après raccordement.

## Contrôles et non-régression

- 21 nouveaux tests Node réussis : inventaire exhaustif (20 examens de module, 4 bilans, 1 080 questions), parité avec `examIds` et `questionKnown` sur toutes les combinaisons de questions/identifiants, prérequis évalués pour toutes les combinaisons pertinentes de récompenses et comparaison avec la progression active, empreintes et données minimales, immutabilité, reproductibilité, modification de correction sans changement d'identifiant, 15 cas négatifs.
- Vérification CLI sur un index volontairement périmé : refus ; restauration des octets puis contrôle à jour réussi.
- npm test : 96 commandes désormais (94 existantes + contrôle de génération et suite de tests). Résultat final : succès local sous Node 24.24.0, code de sortie 0.
- test:runtime-exams : 24/24 examens officiels à 100, 24 preuves/récompenses uniques et restauration exacte ; test:volume : 1 000 tentatives synthétiques, aucune lecture globale des réponses ou brouillons dans les opérations ciblées. Double Node, aucun quota natif certifié.
- 36 contrôles de publication D.2.B réussis. Fichiers et manifestes de la candidate (82 fichiers) et du rollback (76 fichiers) comparés octet pour octet avec les images D.2.B locales : identiques. SHA-256 manifestes : candidate `e1d74fc2146b984d09b81a65ce2c341a0bc90c3648d9ff6f3d92df1a3dfd0d54` ; rollback `d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104`.
- Aucun test Browser ni natif supprimé ou modifié ; aucune nouvelle exécution navigateur locale pour cette étape puisque les images distribuées sont identiques. Validation complète GitHub Actions à confirmer, y compris la matrice native. Layouts, contenus pédagogiques et linguistiques inchangés.

## Maintenance et suite

Lors d'une évolution des examens : régénérer le référentiel officiel (si concerné) avec `node scripts/build-official-exams.js`, puis l'index avec `node scripts/build-exam-index.mjs`, committer les fichiers générés et exécuter `npm test`. Ne pas éditer l'index manuellement. Les deux vérifications de fraîcheur sont bloquantes dans checks.

D.2.C.2 : isoler le référentiel détaillé et préparer son chargement différé. D.2.C.3 : adapter la validation des preuves sans accepter une preuve avant le recalcul complet officiel, ni effacer/archiver une preuve parce qu'une ressource est temporairement indisponible. D.2.C.4 : valider le hors-ligne, la migration et l'accès concurrent. D.2.C.5 : benchmark comparatif et audit de clôture.

Aucun déploiement, aucun passage en main. Le benchmark D.1 n'est pas nécessaire pour cette étape de préparation seule.
