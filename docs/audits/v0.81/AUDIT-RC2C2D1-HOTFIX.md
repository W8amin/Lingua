# Audit RC2.C.2.D.1 — correctif 0.81.0-rc.2.15

Date : 23 décembre 2026. Base exacte : archive complète 0.81.0-rc.2.14.
Le rapport GitHub de l'utilisateur montre 112 tests réussis, 11 échoués (123 au total).
Aucun test supprimé, désactivé ou rendu facultatif. Aucun changement de programme, référentiel ou moteur de notation.

## Diagnostic et traitement

| Échec signalé | Nombre | Cause identifiée / déduite | Correctif |
|---|---:|---|---|
| develop IndexedDB : écrans, examen, concurrence, reprise et preuve | 3 | Comparaison du premier exercice de vocabulaire après une permutation aléatoire : la question peut être différente | Fixe le hasard uniquement en test, compare l'identifiant exact et contrôle la réponse directement dans IndexedDB avant reload |
| Session examen : verrouillage et reprise | 2 | Risque de course lors du changement de section : le champ précédent peut rester présent pendant le commit | Désactivation native des contrôles, restauration idempotente, vérification de l'étape et du champ, contrôle direct de LocalStorage |
| Navigation RC11.4 pt-BR et EN | 4 | Même risque de course ; compteur lié à l'ancien formulaire | Attend l'état aria-pressed de la compétence et conserve les assertions de compteur et de réponse |
| Réponses et XP persistants | 2 | Recharge immédiatement après l'action d'attribution XP asynchrone | Indicateur d'enregistrement, suivi des mutations historiques et protection avant fermeture. Test attend l'attribution confirmée puis vérifie encore après reload. |

Les captures indiquent des symptômes ; la cause de chaque course mobile n'a pas été instrumentée dans la RC2.14 déployée. Le succès de la recette corrigée valide le comportement observable, pas une preuve exhaustive de la cause initiale.
Le mélange du vocabulaire est conservé dans l'application ; la stabilisation du hasard ne concerne que le test. Aucune modification du moteur de stockage IndexedDB lui-même ; pas d'augmentation artificielle des délais d'assertion.
Les contrôles natifs sont désactivés pendant les mutations officielles, en plus de inert et aria-busy ; le nettoyage rétablit l'état antérieur une seule fois avant le nouvel écran. Les rafraîchissements inter-onglets sont différés pendant la commande locale puis repris. Ne signale pas une sauvegarde de réponses si aucune réponse n'a été validée. Les mutations historiques signalent également leur attente à beforeunload. L'échec d'une attribution XP est signalé sans annoncer un gain non acquis.

## Résultats

- `npm test` : 86 commandes, code de retour 0, dont nouveau test des contrôles désactivés et des écritures asynchrones historiques.
- `npm run test:browser -- --grep 'session examen : verrouillage et reprise|réponses et XP persistent|RC11.4 navigation accessible (pt-BR|en)|develop IndexedDB : écrans' --workers=2` : **15/15 réussis**, Chromium 141 natif headless, desktop/mobile/compact. Les 11 scénarios en échec chez l'utilisateur passent tous dans ce nouvel environnement.
- Suite complète `npm run test:browser -- --workers=3` : **120/123 réussis** (2,5 min). Trois échecs du même scénario Formation espagnole (desktop/mobile/compact) avant l'examen : `#languages27 button` introuvable, moteur 3D indisponible. Trace réseau du desktop : les modules Three.js et OrbitControls sur cdn.jsdelivr.net échouent (status -1), l'écran indique encore « Chargement du moteur 3D… ». 
- Rejeu des trois scénarios avec **Three.js 0.170.0 identique, servi localement depuis npm**, en remplaçant temporairement les seules URL d'import dans l'HTML de test : **3/3 réussis**. Les six scénarios japonais de reconnaissance et de persistance des XP sont également repassés après une petite consolidation de la déduplication des gains concurrents : **9/9 au total** (24,6 s). L'HTML de livraison a été restauré et contrôlé : les importations CDN restent inchangées, aucune nouvelle dépendance n'est livrée. 
- Les 123 scénarios ont donc chacun réussi au moins une fois dans ces deux conditions de recette, mais pas dans un unique run intact à 123/123. La confirmation d'une suite GitHub entièrement verte reste obligatoire. 
- Tests vérifiés sur émulation de profils mobiles Chromium, non sur un mobile physique.

## Gravité et décision

| Périmètre | Gravité / statut |
|---|---|
| Pédagogie et linguistique | Aucun nouveau blocage identifié : contenus et moteurs byte-identiques ; aucun exercice changé |
| Tests signalés | Les 11 passent sur Chromium natif, confirmation GitHub nécessaire |
| Dépendance CDN Three.js | Échec d’accès local, 3/3 réussis avec miroir identique ; disponibilité CDN reste à contrôler |
| Documentation technique | Commentaires français concis sur les nouvelles règles, cache versionné |
| Firefox et WebKit natifs, Safari iOS et Android physiques | Recette restante, bloquant production |
| Quota, éviction et réconciliation d'anciens clients / reprise d'une base illisible | Bloquants production du lot D non clos par ce hotfix |

GO pour nouvelle recette develop ; NO GO main / production. Aucune fusion ou déploiement effectués.
