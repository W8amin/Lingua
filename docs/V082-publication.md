# V0.82 — Recette finale et publication manuelle (lot G)

## 1. Intégrer le lot G sur develop

Le lot est différentiel, à extraire **dans la racine du dépôt**, en fusionnant les dossiers existants. Sous macOS, afficher les fichiers cachés pour copier `.github` (Cmd + Maj + .). Ne pas remplacer intégralement les dossiers `tests`, `docs`, `scripts` ou `.github`.

Le dossier parasite `lingua-v082-d-character-update/` était présent à la racine de l'archive develop reçue. Le test et l'audit D ont été réintégrés à leurs chemins normaux ; les six autres fichiers présents dans ce dossier ont déjà leurs versions actives à la racine. Après intégration du lot, supprimer **uniquement ce dossier imbriqué** :

```sh
git switch develop
git rm -r -- lingua-v082-d-character-update
git add .github/workflows/validate.yml .github/workflows/publish-v82.yml scripts/verify-publication-v82.mjs tests/verify-publication-v82.mjs tests/browser/character-v082d.spec.js tests/browser/release-v082g.spec.js docs/V082-D-audit.md docs/V082-publication.md docs/audits/V082-G-release-audit.md
git diff --cached --stat
git commit -m "chore(release): prepare V0.82 publication and restore final checks"
git push origin develop
```

Si le dossier est déjà absent, ignorer la commande git rm. Examiner les modifications avant le commit ; ne pas supprimer les autres dossiers de tests ou les workflows V0.81.

## 2. Attendre la nouvelle CI

Dans Actions → Validation, choisir le run déclenché par le **nouveau push develop**. Les six jobs doivent réussir : checks, browser, les trois storage-cross-browser, production-package. Ce dernier doit afficher l'étape réussie `Recette publication V0.82 épinglée` avant les deux uploads.

Dans Summary → Artifacts, télécharger les deux nouveaux ZIP et conserver le SHA et l'ID numérique du run. Les noms techniques, historiques et conservés volontairement, commencent par `lingua-v81-production-` et `lingua-v81-compatible-rollback-`, suivis du **nouveau** SHA Git. Le contenu statique de la candidate V0.82 et du repli doit être exactement celui déjà reçu, et leurs manifestes sont épinglés :

| Image | Fichiers statiques hors manifeste | SHA-256 de SHA256SUMS.txt |
|---|---:|---|
| Candidate V0.82 | 82 | a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907 |
| Repli compatible de référence | 76 | d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104 |

Le run historique 36c82ddb92fc04db2fbe6f4cf2edfbb520295fab est la source des empreintes, mais **ne doit pas être utilisé** pour lancer le nouveau workflow : il ne contient pas la recette G. Les noms techniques et la version source 0.82.0-alpha.6 n'ont pas été renommés pour ne pas modifier la candidate que l'on vient de qualifier.

En cas d'erreur, ne pas augmenter arbitrairement les délais ni remplacer les empreintes attendues. Examiner le log et les différences.

## 3. Préparer main sans mettre en ligne

Après confirmation de la CI verte, avant toute fusion, vérifier dans Settings → Pages que Source = **GitHub Actions**, et non Deploy from a branch. Si ce n'est pas le cas, arrêter : une fusion brute pourrait mettre en ligne une image non préparée. Ne pas créer de workflow de déploiement automatique. Maintenir les protections de github-pages et conserver les anciens artifacts.

Fusionner develop dans main seulement après accord. Le workflow Validation ne déploie rien ; le nouveau workflow `Publication manuelle V0.82` est exclusivement manuel, comme celui de la V0.81.

Dans Actions → Publication manuelle V0.82 → Run workflow, sélectionner main :
- run_id : ID numérique du nouveau run Validation vert de develop ;
- operation : verify ;
- confirm_publication : **décoché**.

Le job verify doit être vert ; deploy et live-check doivent être ignorés. Cette opération vérifie la provenance du run, les jobs, les deux images complètes et la configuration Pages ; elle ne publie rien.

## 4. GO production distinct

Après verify vert, préparer les sauvegardes et demander aux utilisateurs de fermer les anciens onglets. Valider explicitement les risques résiduels (appareils physiques, quota réel, propagation Service Worker). Lancer le même workflow, depuis main et avec le même run_id, operation = production, confirm_publication coché uniquement après accord.

Le job deploy publie uniquement les fichiers statiques vérifiés ; live-check contrôle le manifeste et les 82 fichiers servis via HTTPS, sans Service Worker. Un live-check rouge n'implique pas que le déploiement n'a pas eu lieu : examiner les logs avant toute nouvelle opération.

Sur l'adresse réelle https://w8amin.github.io/Lingua/, vérifier dans un profil de test séparé l'accueil, la formation, le personnage, les animations, le compte, la reprise d'un brouillon et le statut IndexedDB, le hors ligne, l'export et la restauration. Faire également une recette iOS et Android physiques.

## 5. Repli compatible

Ne jamais revenir à une ancienne image exclusivement LocalStorage, supprimer les données utilisateur ou repasser Pages en mode branche brute. En cas d'incident, conserver les sauvegardes, fermer les anciens clients et diagnostiquer.

Si un repli est nécessaire et autorisé, le nouveau workflow permet operation = rollback avec le même run G (confirm_publication coché), pour l'image compatible A épinglée qui a été reçue et vérifiée. Cette image est la référence IndexedDB RC221, pas exactement la dernière candidate V0.81 publiée ; le scénario local a aussi vérifié le retour vers l'image V0.81 reconstruite selon son empreinte historique. Le workflow V0.81 reste inchangé et conserve ses propres empreintes.

Les archives peuvent expirer : conserver une copie indépendante. Ne pas contourner les contrôles si le run ou les artefacts ne sont plus disponibles. Toute modification du contrat de stockage, des preuves ou du contenu statique nécessite une nouvelle qualification.

Aucune modification de GitHub, de Pages ou des données réelles n'a été effectuée dans ce lot.
