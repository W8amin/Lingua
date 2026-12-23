import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assess} from '../src/services/pedagogy.js';
const cases=[["pt-BR", 1, "exam-r2", ["Elle est brésilienne", "Du Brésil"], "Elle est portugaise"], ["pt-BR", 2, "v80-el3", ["Avec son mari", "Avec son époux", "Son époux", "Elle vit avec son mari"], "Avec sa femme"], ["es", 2, "v80-er6", ["Dans un hôpital", "À l’hôpital", "Elle travaille dans un hôpital"], "Dans une école"], ["en", 1, "exam-r7", ["D’Australie", "Il vient d’Australie", "Il est australien"], "D’Irlande"], ["en", 2, "v80-er3", ["Non, elle n’a pas d’enfants", "Elle n’a pas d’enfants", "Non, elle n’en a pas"], "Oui, elle a des enfants"]];
for(const [lang,n,id,good,bad] of cases){const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-${String(n).padStart(2,'0')}.json`));const a=m.exam.find(a=>a.id===id);for(const r of good)assert.equal(assess(a,r).status,'correct',id+': '+r);assert.equal(assess(a,bad).status,'incorrect',id+': '+bad);}
console.log('Recette : 15 variantes contextuelles et 5 contresens contrôlés');
