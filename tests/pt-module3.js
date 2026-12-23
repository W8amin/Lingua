import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule,assess,vocabularyActivities} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {accessible,certify,completionKey} from '../src/services/pilot-progression.js';
const m=validateModule(JSON.parse(fs.readFileSync('content/pt-BR/A1/module-03.json')));
assert.equal(m.lessons.length,7);assert.equal(m.vocabulary.length,48);
for(const [s,n] of Object.entries({grammar:24,conjugation:42,listening:10,speaking:8,writing:2}))assert.equal(m.activities.filter(a=>a.section===s).length,n);
for(const [s,n] of Object.entries({vocabulary:10,grammar:10,reading:10,writing:2,listening:5,speaking:5}))assert.equal(m.exam.filter(a=>a.section===s).length,n);
for(const l of m.lessons)assert.equal(l.audioExamples.length,l.audioTranslations.length);
let count=0;for(const a of [...m.activities,...m.exam,...vocabularyActivities(m,'mixed')]){for(const r of a.answers??[]){assert.equal(assess(a,r).status,'correct');count++;}if(a.kind!=='open')assert.equal(assess(a,'xyz impossible').status,'incorrect');}
const r=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));assert.equal(gradeExam(m.exam,r,m).total,100);
const earned=new Set(),store={earned:()=>earned,award:k=>{earned.add(k);return true}};assert.equal(accessible(store,m.id),false);assert.equal(certify(store,m,r),false);earned.add(completionKey('pt-BR-A1-2'));assert.equal(accessible(store,m.id),true);assert.equal(certify(store,m,r),true);
const g=m.exam.find(a=>a.prompt.endsWith('Je ne vais pas au parc.'));assert.equal(assess(g,'Vou ao parque.').status,'incorrect');
const w=m.exam.find(a=>a.section==='writing');assert.equal(assess(w,'Acordo às oito horas. Trabalho de manhã.').fraction,.5);
assert.equal(assess(m.exam.find(a=>a.prompt.endsWith('À une heure.')),'A uma hora').status,'accent');
console.log('PT A1-03: '+count+' réponses déclarées acceptées, volumes, contresens, unités et déblocage OK');
