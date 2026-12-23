# Audit RC2 — PT A1-03
Archive contrôlée : lingua-v80-rc2-pt3.zip. Audit sans modification du code.
## Preuves
npm test : 37 scripts réussis, 313 réponses déclarées PT3, 9 examens de référence, zéro avertissement automatique. unzip -tq : OK. Playwright : unknown command 'test', non exécuté. Les huit JSON précédents sont identiques à RC1. Six palettes présentes dans CSS. Parcours et révisions sectoriels exclus au A1. 24 fichiers documentaires à supprimer à la racine après import.
## Spécifique
- PT03-01 P1 : ex-reading-21 « Clara se réveille à sept heures », ex-reading-23 « Elle travaille le matin », tr-grammar-20 « A gente estuda todo dia », tr-grammar-19 « O que fazes à noite? », ex-speaking-40 « A gente descansa aos sábados » refusés. ex-writing-31 « Acordo às oito. Trabalho à tarde. », ex-writing-32 « Ela estuda de manhã. Não trabalha no domingo. » partiels.
- PT03-02 P1 : ex-reading-28 « À 20 heures », ex-reading-30 « À 22 h », ex-listening-37 « À 14 heures » refusés. Les interprétations 20h et 14h sont contextuelles, pas explicites dans l'audio/texte.
- PT03-03 P2 : Je étudie, Je ouvre.
- PT03-04 P2 : 18 exercices, 6 chacun eu/você/nós, aucun tu/vocês/a gente.
- PT03-05 P2 : huit phrases orales reprises à l'identique des huit premières phrases grammaticales.
- PT03-06 P2 : renforcer explications et tableaux des irréguliers/pronominaux.
- PT03-07 P2 : consignes audio vagues, notamment Quel jour ?
- PT03-08 P2 : phonétique limitée.
- PT03-09 P2 : corrections de compréhension répétant la réponse sans preuve textuelle.
## Commun
COM-01/03/13/18 : variantes, unités et heures contextuelles. COM-07 : couverture des pronoms et élisions françaises. COM-08 : phonétique. COM-12/15 : consignes et diversité. COM-09 : harmoniser standard avec spécialisation A2. COM-10/11 différés. TEC-10 : navigateur non exécuté; ajouter scénario PT3 complet et contrôle A1 quatre langues. Aucun nouveau moteur permissif proposé.
## Verdict
NO GO import RC2 en l'état. Corriger P1 et P2 recensés, relancer tests indépendants, puis recette develop. Pas de score certifié ni de validation visuelle. Aucun changement de code.
