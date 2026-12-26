# V0.83 — D.2.C.3.D.2 : vérification différée et commits protégés

## Base et périmètre
Copie indépendante reconstituée à partir de la base D.2.C.3.C et du ZIP D.2.C.3.D.1 (SHA-256 : fe7d57f5da861795e219e71c766c91dabce11d33de58750509a3f7b96be1451a), dont l'utilisateur confirme le succès de la CI. Aucun contrôle du SHA distant. Aucun déploiement, merge ou modification du dépôt distant.

## Contrat effectivement intégré
- Les 24 fragments (1 080 questions) sont générés à l'identique du corpus officiel et contrôlés dans les deux destinations (outils et shell). Chargement à la demande du fragment nécessaire à une preuve détaillée ; copie figée avant le digest SHA-256, puis égalité avec l'index. Le résultat ne peut plus être modifié pendant le calcul asynchrone de l'empreinte.
- Les prototypes de chargement et de vérification délèguent aux mêmes modules que le runtime. Les preuves détaillées sont rejouées ; les notes historiques seules restent informatives ; une preuve permanente doit être une réussite rejouée. Échec de chargement distinct d'une invalidité : aucune preuve ne devient valide par défaut, aucun effacement.
- Protection supplémentaire du runtime IndexedDB (develop, préproduction et candidate) : migration initiale, hydratation et rafraîchissement du cache, mutation générale et restauration/reset. Le validateur synchrone complet reste obligatoire. La source locale historique et les chemins prototype non protégés restent sur le contrat précédent.
- La mutation générale prépare une copie privée sur un instantané lu, vérifie les preuves avant et après le callback synchrone, révoque le contexte, puis ouvre la transaction d'écriture. Contrôle de révision, époque de réconciliation, égalité de tous les compartiments et source historique avant commit. Le callback n'est jamais rejoué automatiquement après un conflit et aucun effet n'est livré avant la fin de transaction.
- Migration : état normalisé et preuves vérifiés avant écriture ; source historique comparée à nouveau avant le commit. Restauration : entrée capturée et vérifiée avant la transaction, instantané initial/revision comparés, archive atomique conservée.
- Les écritures ciblées de brouillons, de pratique, de révisions et de préférences restent ciblées ; aucun nouveau chargement de preuve sur ces chemins lorsque le cache est à jour.
- Précache de tous les fragments et des trois nouveaux services, sans changer l'activation du SW ni les formats de données. Le vérificateur de candidate est réépinglé ; jobs, workers, shards et déclencheurs inchangés.

## Résultats
Node 24.24.0 : npm test réussi, 102 commandes enchaînées.
- 134/134 tests des six suites index, fragments, métadonnées, notation, preuves et nouvelles transactions (129 précédemment). Cinq nouveaux tests : capture avant digest, indisponibilité initiale sans migration ni témoin et reprise intacte, changement de source pendant migration, révision concurrente pendant finalisation et restauration.
- test:runtime-exams : 24/24 examens à 100, réponse ciblée, 24 preuves et récompenses uniques, restauration exacte.
- test:volume : 1 000 tentatives, 14 605 401 octets simulés, zéro lecture globale des réponses et 10 historiques restaurés (double Node, aucun quota natif certifié).
- Contrôles d'isolation serveurs réussis ; 15/15 contrôles de sharding ; 36 contrôles de publication réussis.
- Chromium local : 9/9 scénarios ciblés sur desktop/mobile/compact ; reprise d'examen, concurrence, preuve, shell hors ligne.
- Chromium local production : 4/4 scénarios, dont transition historique, rollback A→B→A→B et réouverture hors ligne.
- Les tests de concurrence synthétiques utilisent un double Node et bloquent réellement la promesse de digest pendant une autre mutation ; ils ne constituent pas une certification complète du cycle de vie navigateur. Firefox et WebKit natifs et l'intégralité des shards doivent être validés en CI. Aucun test supprimé, ignoré ni désactivé.

## Empreintes du package
- Candidate : 111 fichiers au manifeste (84 auparavant).
- SHA-256 du manifeste : 36f82dcb8189b731a67888f1dbeef60c219255543007019b0fe09eb91c76e000
- Identité : v81-rc221-shellguard-5829c8c9a96d05f6751c8cfadb281511bfbb9ca46754c79967ad87efc1866998
- Rollback : 76 fichiers, identité v81-rc221-shellguard, manifeste inchangé d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104.
- Différence brute des fichiers statiques de la candidate, hors manifeste : 388 602 octets supplémentaires par rapport à D.1, dont 377 393 pour les fragments. Ce coût temporaire est attendu : les anciennes banques et les fragments coexistent. Aucun gain réseau ou de temps d'exécution n'est revendiqué à ce stade.

## Audit pédagogique, linguistique et technique
Aucun fichier de contenu, page, style, règle de notation ou libellé de cours modifié. Les fragments sont générés, non réécrits. Commentaires courts en français sur les nouvelles règles. Aucun défaut bloquant détecté localement pour le périmètre D.2.
- Décision de sécurité : double validation pendant la transition, plutôt que suppression prématurée du validateur historique. Une vérification devenue obsolète bloque le commit. Si l'instantané change à trois lectures de vérification consécutives, le runtime refuse de publier le cache : une réouverture peut être nécessaire ; à surveiller sous forte concurrence.
- La réconciliation, le diagnostic/récupération externe et le checkpoint utilisent toujours la validation synchrone complète. Leurs contrats d'écriture/validation ne sont pas affaiblis ; ils doivent encore être découplés avant la suppression des banques.
- La notation interactive demeure synchrone, et les anciens consommateurs importent les banques complètes. Le chargeur asynchrone n'enlève pas encore ces dépendances.
- Bloquant pour la suppression des banques : migration des consommateurs de notation, des parcours d'import/récupération et de la validation de cohérence vers des contrats indépendants du référentiel chargé, adaptation de l'interface et recette hors ligne / migration. La prochaine étape D.2.C.3.D.3 porte sur ces consommateurs ; procéder par petites étapes si nécessaire.
- Pas de publication avant recette et audit final.

## Installation
Patch différentiel à la racine du dépôt local develop : 11 fichiers remplacés, 31 nouveaux dont 24 fragments et le présent audit, 0 suppression. Conserver les anciens vérificateurs de publication. Les chemins commencent directement à la racine.
Commit : `refactor(exams): verify deferred proofs before indexed commits (V0.83 D2C3D2)`
Attendre les neuf jobs Validation, y compris production-package. Ne pas merger main.
