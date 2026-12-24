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

## Bascule de GitHub Pages — W8amin/Lingua

État confirmé par le responsable : GitHub Pages sert actuellement la branche main depuis / (root) en mode Deploy from a branch. L'archive main est déclarée inchangée et les deux artefacts du dernier run Validation vert de develop sont présents. L'empreinte du site actuellement servi n'a pas été vérifiée indépendamment.

La méthode retenue est GitHub Actions, avec un workflow manuel et spécifique à la V0.81. Le run de publication ne reconstruit pas l'application : il télécharge les deux artefacts immuables d'un même run Validation, dont le SHA et les empreintes des manifestes sont contrôlés, puis publie uniquement l'image choisie. Le code source brut et les archives de tests ne seront pas envoyés à Pages.

### Installation sans publication automatique

1. Télécharger et archiver les deux artefacts du run validé de develop, avec son identifiant numérique visible dans l'adresse du run (/actions/runs/ID) et le SHA du commit.
2. Ajouter ce lot sur develop (le workflow sous .github/workflows, les deux scripts, ce document). Le workflow Validation reste inchangé. Attendre la CI verte de ce commit. Les images statiques attendues sont strictement les mêmes que celles de la dernière recette. Si la CI est verte, retenir l'ID du run de develop qui comporte les deux artefacts.
3. **Avant de fusionner develop vers main**, dans Settings → Pages → Build and deployment → Source, remplacer Deploy from a branch par GitHub Actions. Ne pas utiliser un modèle Jekyll ou Static HTML, et ne pas créer un workflow de déploiement automatique. Une interruption temporaire est possible pendant le changement de mode ; préparer la bascule à un moment adapté.
4. Vérifier que la source est bien GitHub Actions, puis fusionner develop dans main (branche par défaut). Le nouveau workflow est exclusivement déclenché manuellement et le workflow Validation ne déploie rien. Inspecter le contenu de la PR et résoudre les éventuels conflits sans modifier les images testées.
5. Dans Settings → Environments → github-pages, conserver ou configurer une protection de déploiement limitée à main si disponible. Ne pas supprimer l'environnement Pages ou désactiver ses protections pour contourner un refus.
6. Dans Actions → Publication manuelle V0.81 → Run workflow : choisir main, entrer l'ID du run Validation retenu, operation = verify, laisser confirm_publication décoché. Le job verify doit être vert ; deploy et live-check doivent être ignorés. Ce mode ne publie rien.
7. Si verify échoue, ne pas forcer : transmettre le log. Le workflow refuse notamment une différence d'empreinte, les artefacts expirés, les runs PR, les jobs ignorés et le mauvais dépôt. Ne pas recalculer puis remplacer les empreintes attendues sans auditer la différence et relancer la recette.

### Mise en ligne et contrôles

Une fois le mode verify vert, valider explicitement les risques résiduels (quota réel et appareils physiques non certifiés si les tests correspondants n'ont pas été réalisés). Faire exporter les sauvegardes existantes si possible et demander aux utilisateurs de fermer les anciens onglets avant la bascule.

Lancer le **même workflow** depuis main avec le **même ID de run** et operation = production, puis cocher confirm_publication uniquement après décision GO. Aucun push ou merge seul ne déclenche la publication. Le job deploy utilise l'environnement github-pages ; live-check vérifie les 76 fichiers statiques et le manifeste réellement accessibles via HTTPS, avec des reprises bornées pour la propagation.

Si live-check est rouge, la publication a néanmoins pu avoir lieu. Ne pas conclure automatiquement à un retour arrière ni relancer à l'aveugle. Examiner le résultat du job deploy et les fichiers signalés. Aucun repli automatique.

Sur un profil de test isolé, vérifier ensuite :
- https://w8amin.github.io/Lingua/ reste l'adresse du site ; ouvrir l'accueil et pilot.html ; attendre le statut IndexedDB actif et fermer les autres onglets si l'application le demande.
- Saisir une réponse en vocabulaire, attendre « Réponses sauvegardées. », recharger et vérifier la valeur ; commencer un examen de test, enregistrer un brouillon, fermer/réouvrir et vérifier la reprise.
- Vérifier une navigation et une sauvegarde hors ligne, l'export et la restauration dans un **profil de test**.
- Sur iOS Safari/PWA et Android Chrome/PWA, refaire les scénarios essentiels sans utiliser de progression personnelle pour les essais destructeurs. Les tests Playwright ne remplacent pas cette recette matérielle.
- Ne pas supprimer caches, LocalStorage, IndexedDB ou les témoins de protection sur le profil d'un utilisateur.

Le contrôle HTTP de tous les octets ne certifie pas la migration d'un navigateur réel et n'élimine pas les risques de délai de propagation CDN ou d'ancien Service Worker.

### Repli manuel

Si nécessaire après activation IndexedDB, utiliser la même procédure avec operation = rollback et le même ID validé. Le workflow refait toutes les vérifications, déploie l'image A épinglée et contrôle le site réellement servi. Ne jamais repasser Pages en mode Deploy from a branch ni republier l'ancienne main LocalStorage après la migration. Ce workflow est volontairement spécifique à la V0.81 ; pour une future version, mettre à jour les empreintes et requalifier le contrat de repli avant utilisation.

Les artefacts GitHub Actions peuvent expirer : conserver une copie hors CI, ainsi que l'ID de run et le SHA Git. Si l'artefact n'est plus disponible, le workflow échoue ; ne pas contourner le contrôle par une archive d'une autre version. Il faut à cet instant préparer une nouvelle livraison ou faire vérifier explicitement une archive conservée.

### Empreintes autorisées

| Image | Manifest SHA256SUMS.txt |
|---|---|
| production | bba1d7f5faca15dfaa5766feff94052535b3f80611590c998a8c956d832ecd1e |
| rollback | d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104 |

Les 152 fichiers statiques (76 dans chaque image) sont vérifiés contre ces manifestes. Le workflow est testé localement avec les deux images et des cas de refus, mais une exécution réelle sur GitHub reste à réaliser.

Références : [GitHub Pages — workflows personnalisés](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [workflow manuel](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [artefacts entre runs](https://github.com/actions/download-artifact).
