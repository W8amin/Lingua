# Língua Preview — Audit final V0.82.G
**24 décembre 2026 — Préparation de la publication, sans déploiement.**

## Périmètre et provenance

Les trois ZIP reçus sont la source develop et les deux artifacts de CI de la révision `36c82ddb92fc04db2fbe6f4cf2edfbb520295fab` (SHA présent dans le commentaire du ZIP source et les noms des deux artifacts). Le contrôle est réalisé sur les fichiers reçus, et non sur une interrogation directe du dépôt ou du site public.

Les constructeurs du dépôt ont régénéré les deux images dans des répertoires neufs. Comparaison exhaustive des chemins et des octets : aucune différence dans les deux images. Tous les fichiers du manifeste ont été contrôlés.

| Image | Fichiers hors manifeste | Avec manifeste | SHA-256 du manifeste |
|---|---:|---:|---|
| Candidate V0.82 | 82 | 83 | a33a550b771c7e30b465e899e8b7ecec3c568acb95f8adbc3148793f6e1f5907 |
| Repli compatible A | 76 | 77 | d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104 |

Identifiant de candidate : `v81-rc221-shellguard-f2552e59c42a0b536eb1db8398387c6562c65cad15aa66556ffc9f1e4d72c59b`.
Identifiant de repli : `v81-rc221-shellguard`.
Les préfixes v81 sont historiques ; ils ne changent pas le contenu V0.82 de la candidate.

Une seconde image V0.81 a été reconstruite depuis la source complète antérieure ; son manifeste `bba1d7f5faca15dfaa5766feff94052535b3f80611590c998a8c956d832ecd1e` correspond à la candidate V0.81 historiquement épinglée. Cette concordance ne constitue pas une lecture du site actuel.

## Audit pédagogique et linguistique

- Tous les 26 fichiers originaux de content/ de la V0.81 sont rigoureusement identiques. Le 27e fichier, content/lesson-emphasis.js, contient uniquement les annotations d'emphase du lot F.
- Test ciblé sur les 20 modules A1 disponibles (portugais brésilien, espagnol, anglais, japonais) : 140 leçons, 648 blocs, 406 repères de mise en forme (gras, italique, soulignement). Validation des plages, textes et aides de lecture conservés ; aucune insertion de balise arbitraire.
- Tests historiques de paragraphes, romaji, correction, progression, examens et preuves conservés. Le contrôle romaji couvre notamment 240 mots, 111 entrées audio, 558 aides intégrées et 75 formes grammaticales.
- Aucune réécriture de contenu, modification du moteur de correction, des règles de progression ou du schéma de stockage dans G. Ce contrôle de non-régression ne prétend pas constituer une nouvelle relecture linguistique exhaustive de tous les textes.
- France/Italie : restent annoncées comme à venir, aucun faux module ajouté.

**Gravité : négligeable pour G.** Pas de régression pédagogique ou linguistique détectée par les contrôles exécutés.

## Audit ergonomique et technique

| Vérification locale | Résultat |
|---|---|
| npm test (94 commandes enchaînées) | Réussi |
| Runtime develop simulé Node : examens | 24/24, preuves et récompenses uniques, restauration exacte |
| Volume logique simulé | 1 000 tentatives, 14 605 401 octets, 10 historiques restaurés ; aucun quota natif certifié |
| Test navigateur des étapes B–F, Chromium desktop | 10/10 |
| Géométrie G : 7 écrans × 10 largeurs × 3 profils | 210 combinaisons réussies ; largeur 320, 390, 700, 768, 1024, 1100, 1440, 1920, 2560, 3840 px |
| Repli réel IndexedDB, Chromium | 2/2 : A → B → A → B avec la référence reçue, puis la V0.81 précédemment épinglée comme A |
| Contrôles de publication | 34/34, dont refus de run antérieur, fichiers altérés, mauvais site et artifacts expirés |
| Syntaxe des deux workflows YAML | Réussie ; le workflow de publication est manuel uniquement |
| Reconstruction après intégration du lot G | Candidate et repli inchangés octet pour octet |

Les sept écrans sont Accueil, Formation, Personnage, Animations, Compte (dialogue), leçon japonaise et examen actif. Les tests contrôlent le débordement horizontal du document et des zones principales, le focus et Échap dans le dialogue Compte, le blocage de la navigation et du choix de langue en examen. Les scénarios B–F couvrent également l'ordre Formation puis carte sur ordinateur et mobile, l'équipement du personnage et les animations, la reprise, la sauvegarde, l'export et les repères éditoriaux.

Contrôle visuel des captures locales à 390 et 1440 px : hiérarchie attendue, navigation adaptée, carte après formation, personnage et catalogue, compte défilable. Le compte demeure un dialogue et la carte/le personnage utilisent les visuels existants (ni remplacement artistique ni reproduction au pixel près de la maquette). Le contrôle de géométrie ne constitue pas une certification du zoom système, de toutes les hauteurs, de l'accessibilité WCAG ou du rendu des polices sur chaque système.

Environnement local : Chromium avec WebGL logiciel, Three.js de la version prévue servi localement pour les vérifications, polices distantes indisponibles. Les trois profils sont émulés, et les vérifications de Firefox/WebKit de la nouvelle CI restent à effectuer. Les tests de transition utilisent les vraies images statiques, sans effacement de la base entre versions ; conservation des réponses, brouillons, preuves pédagogiques et XP, et navigation hors ligne dans les scénarios testés. Ne pas confondre le contrôle HTTP simulé avec le site public.

## Anomalie trouvée et réparée

Le dossier racine `lingua-v082-d-character-update/` contient les huit fichiers de l'ancien ZIP D. Six ont déjà un équivalent actif à la racine (cinq ont évolué depuis D, une feuille CSS est identique). Deux étaient seulement présents dans le dossier dupliqué : `tests/browser/character-v082d.spec.js` et `docs/V082-D-audit.md`. Le lot G les réintègre exactement à leurs chemins normaux, et exige la suppression du dossier imbriqué superflu dans le dépôt. Le scénario D restauré a réussi localement dans Chromium. L'audit D décrit son contexte de validation historique ; la présente recette apporte une preuve fonctionnelle supplémentaire.

**Gravité : majeure pour l'intégration CI tant que le dossier parasite existe.** Corrigé dans la reconstruction locale ; l'utilisateur doit effectuer la suppression dans son dépôt. Le nouveau contrôle CI refuse son maintien et vérifie les deux fichiers restaurés.

## Publication et décision

Le lot ajoute un workflow V0.82 dédié, un vérificateur de publication à empreintes épinglées, sa suite de refus et un test ergonomique transversal. Il ajoute une étape dans le packaging CI, avant les uploads. Le workflow et le vérificateur V0.81 sont conservés sans changement. Les fonctions nouvelles/ajustées utilisent des commentaires courts en français pour les règles non évidentes ; les fichiers restaurés sont repris sans réécriture.

La candidate n'est pas reconstruite lors de la publication : les artifacts d'un même nouveau run vert develop sont téléchargés et contrôlés. Le workflow vérifie les six jobs, la réussite de la nouvelle recette G, le dépôt, le run, les empreintes, l'inventaire exact et la source Pages. Les noms historiques d'artifacts et la version source 0.82.0-alpha.6 sont volontairement conservés pour ne pas modifier la candidate déjà reçue. Aucune modification du site ni de GitHub n'a été effectuée.

**Verdict local : GO pour intégrer le lot sur develop. NO GO publication immédiate.**

Conditions restant bloquantes avant publication :
1. Le nouveau run Validation de develop doit être intégralement vert, avec la recette G et les deux artifacts.
2. Confirmer le mode GitHub Actions pour Pages avant fusion ; après accord et fusion dans main, lancer la publication V0.82 en mode verify, sans confirmation de publication.
3. Recette sur appareils physiques et quota natif, ou acceptation explicite du risque résiduel. Sauvegardes et procédure de repli disponible.
4. GO production distinct, puis contrôle HTTP réel et recette post-déploiement.

Le run d'origine ne sera pas autorisé par le nouveau verrou. En cas de différence d'empreinte, ne pas la remplacer sans audit. Le document docs/V082-publication.md décrit l'intégration pas à pas.
