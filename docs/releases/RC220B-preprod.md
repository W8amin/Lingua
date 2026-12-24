# RC2.20.B — Préproduction isolée
- Activation du runtime, du témoin de migration, de la réconciliation, de la récupération externe et du shell versionné sur `/Lingua-preprod/`.
- Namespaces, bases et verrous distincts des deux environnements existants. Main reste inchangé pour le choix du runtime.
- Tests ciblés Node : preprod-storage, runtime-storage, storage-resilience, external-recovery réussis. Quota injecté simulé uniquement.
- Nouveau scénario navigateur d'isolation et persistance ajouté ; syntaxe vérifiée, exécution native non réalisée ici.
- Contenus pédagogiques identiques ; pas de relecture linguistique exhaustive nécessaire pour ce changement.
- Préproduction locale uniquement : déploiement distant, transition depuis le service worker réellement en production, recette physique et quota réel restent à valider.
- GO develop pour recette ; NO GO main.
