# V0.81 — Publication conditionnelle et repli compatible IndexedDB

Cette procédure n'autorise aucun déploiement automatique. Le checkout develop conserve le comportement de la préproduction ; le contenu effectif à publier est la candidate statique construite et vérifiée.

## Préparer les deux images

Après un push sur develop, le job `production-package` du workflow Validation attend les suites Node, les tests navigateur desktop/mobile/compact et les trois moteurs Chromium, Firefox, WebKit (stockage et transition). Il produit deux artefacts distincts, identifiés par le SHA du commit :

- `lingua-v81-production-<SHA>` : candidate avec les protections IndexedDB activées, un cache propre à l'empreinte SHA-256 de son résultat statique normalisé.
- `lingua-v81-compatible-rollback-<SHA>` : archive exacte de la précédente candidate IndexedDB de référence (identifiant v81-rc221-shellguard), conservée comme image de repli technique. Cette image n'est pas la RC2.15 LocalStorage et n'a pas été déclarée publiée.

Télécharger les deux archives du même run vert et les conserver durablement avec le SHA Git. Les artefacts de CI peuvent expirer. Ne pas intervertir les deux images, ne pas déployer le ZIP de mise à jour des sources et ne pas déposer l'archive de référence dans le site.

Reproduction locale depuis le checkout exact :

```sh
node scripts/package-production.mjs /tmp/lingua-v81-candidate
node scripts/package-compatible-rollback.mjs /tmp/lingua-v81-rollback
(cd /tmp/lingua-v81-candidate && sha256sum -c SHA256SUMS.txt)
(cd /tmp/lingua-v81-rollback && sha256sum -c SHA256SUMS.txt)
```

Utiliser des dossiers inexistants. Les tests de transition utilisent ces mêmes constructeurs. Le manifeste ne contient pas de données utilisateur.

## Conditions avant publication

1. Confirmer le commit de main effectivement servi par GitHub Pages et le mode de publication (branche ou GitHub Actions). L'ancienne archive fournie de main comportait des fichiers manquants ; ne pas assimiler cette archive au site réellement servi sans confirmation.
2. Sur une origine HTTPS jetable, servir le commit effectivement déployé sous `/Lingua/`. Vérifier progression, examen suspendu, export, fermeture des clients, migration vers la candidate, reprise et hors ligne. Répéter sur iOS et Android physiques ; les tests Playwright mobile ne sont pas des appareils réels.
3. Vérifier le refus d'écriture sur quota réel ou prendre explicitement une décision de risque en l'absence de preuve.
4. Si Pages publie une branche brute, ne pas fusionner develop en supposant que cela publiera la candidate. Choisir et valider une procédure qui distribue uniquement l'image statique préparée. La source et l'image candidate sont différentes. Publication seulement après GO explicite.

## Repli après activation d'IndexedDB

- Arrêter la publication en cas d'incident, demander la fermeture des onglets et conserver les sauvegardes. Exporter une sauvegarde si le runtime le permet ; ne pas supprimer IndexedDB, LocalStorage, caches ou témoins pour forcer le retour.
- Republier sur la même origine et le même chemin uniquement une image compatible avec la version de stockage et les règles de preuve qui ont écrit les données. Ici, l'image de référence A est compatible avec B **dans le périmètre du même contrat de stockage et de notation** ; le scénario navigateur contrôle A → B → A → B, sans réinitialiser les stockages. Le cache de l'ancien shell reste en place tant que ses clients sont ouverts, puis l'activation naturelle du nouveau nettoie le cache précédent.
- Ne pas revenir au runtime exclusivement LocalStorage de l'ancienne main. Il n'est pas capable de lire les nouvelles écritures IndexedDB. En cas de divergence ou de base disparue, utiliser les procédures de récupération protégées, sans fusion ni effacement automatique.
- Après repli, contrôler le shell, la reprise des exercices et de l'examen, les preuves officielles, les récompenses et une écriture hors ligne. Réutiliser l'image de repli intacte, puis tester le redéploiement corrigé.
- Si une future version modifie le schéma, les règles de notation ou la structure des preuves, refaire la recette de compatibilité avec cette version exacte avant de la publier. La présente preuve ne certifie pas tous les downgrades futurs ni la récupération d'une panne du runtime commun aux deux images.

Aucun contenu pédagogique ou linguistique n'est modifié par ce lot. La dernière décision GO production dépend de la CI du commit exact et des critères ci-dessus.
