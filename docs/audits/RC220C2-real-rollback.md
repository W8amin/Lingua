# RC2.20.C.2 — Recette de rollback réel

Le workflow manuel « Rollback réel IndexedDB » doit être lancé sur develop avec le SHA de la RC2.19 consolidée. Il sert les deux révisions sur la même origine et le même chemin develop, conserve le profil navigateur et vérifie une réponse avant/après chaque transition. Les Service Workers sont désactivés pour isoler le stockage ; ce test ne valide ni le cache PWA ni la migration de main. Le retour vers un moteur exclusivement LocalStorage demeure interdit.

Validation locale : syntaxe Node et test synthétique de migration réussis. Tentative Chromium locale bloquée par ERR_BLOCKED_BY_ADMINISTRATOR ; résultat navigateur non acquis. Aucun changement applicatif ou pédagogique. La recette PWA, le quota réel et les appareils physiques restent ouverts. NO GO main.
