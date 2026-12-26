# V0.83 D.1.B — Instrumentation de référence

Statut : patch de diagnostic, recette navigateur à effectuer. Source inspectée : archive develop C.3.C (483 fichiers). Aucun fichier existant remplacé ; aucune modification applicative, pédagogique, graphique ou de publication.

## Protocole
Workflow manuel sur develop, Ubuntu 24.04, Node 24, Playwright du package existant, Chromium avec SwiftShader. Cinq répétitions séquentielles par profil (desktop 1440×900, Pixel 7 émulé 390×844). Contexte neuf par répétition, rechargement dans le même contexte pour le chaud. Profil fictif initialisé une seule fois avant migration ; aucun profil réel. Serveur de test dynamique existant, chemin /Lingua-dev/ pour le véritable adaptateur IndexedDB. Service workers bloqués volontairement : cette référence isole le chargement réseau et le moteur, ne mesure pas le précache PWA. Aucun throttling CPU/réseau. Les dépendances CDN réelles restent actives.

Mesures : navigation visible et marqueur runtime, rechargement, Formation, Personnage, Animations, première leçon, durée des tâches du renderer et callbacks RAF sur une fenêtre d'environ deux secondes en Animations, heap JS, écriture/lecture IndexedDB réelle avec vérification de la réponse, Resource Timing et Navigation Timing. Les octets transferSize sont observables seulement (cache et restrictions cross-origin peuvent donner zéro) ; ne pas assimiler au trafic total. RAF n'est pas le FPS GPU, TaskDuration n'est pas le CPU système, heap JS n'est pas la mémoire totale. Mobile émulé, pas appareil physique. Pas de mesure GPU directe. Pas de benchmark PWA/offline dans ce lot ; à compléter avant clôture D.1.

Rapports raw.json et summary.json : commit, tentative, navigateur, environnement, valeurs brutes, min/médiane/max. Un échec empêche la synthèse complète ; les mesures partielles restent diagnostiques. Comparer uniquement à protocole identique, idéalement plusieurs runs sur même type de runner.

## Audit local
Six tests unitaires de synthèse exécutés avec Node 22 : succès (médiane, manque, doublon, NaN, négatif, profil). Syntaxe JS contrôlée. Pas de recette navigateur Node/Playwright locale : dépendance npm non installée dans cet environnement. Node 24 et Chromium CI à confirmer. Aucun résultat de performance inventé. Workflow Validation et publication inchangés. Commentaires français présents. Aucun test historique supprimé.

Bloquant pour la clôture D.1 : exécution GitHub et rapport complet ; complément PWA et mesures physiques si nécessaires. Aucun blocage applicatif établi par ce patch documentaire et diagnostique.
