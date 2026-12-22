import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule,assess,vocabularyActivities} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {accessible,certify,completionKey} from '../src/services/pilot-progression.js';
const m=validateModule(JSON.parse(fs.readFileSync('content/pt-BR/A1/module-05.json')));
assert.equal(m.lessons.length,7);assert.equal(m.vocabulary.length,48);
for(const [s,n] of Object.entries({grammar:24,conjugation:36,listening:10,speaking:8,writing:2}))assert.equal(m.activities.filter(a=>a.section===s).length,n);
for(const [s,n] of Object.entries({vocabulary:10,grammar:10,reading:10,writing:2,listening:5,speaking:5}))assert.equal(m.exam.filter(a=>a.section===s).length,n);
for(const l of m.lessons)assert.equal(l.audioExamples.length,l.audioTranslations.length);
let count=0;for(const a of [...m.activities,...m.exam,...vocabularyActivities(m,'mixed')]){for(const r of a.answers??[]){assert.equal(assess(a,r).status,'correct');count++;}if(a.kind!=='open')assert.equal(assess(a,'xyz impossible').status,'incorrect');}
const r=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));assert.equal(gradeExam(m.exam,r,m).total,100);
const earned=new Set(),store={earned:()=>earned,award:k=>{earned.add(k);return true}};assert.equal(accessible(store,m.id),false);assert.equal(certify(store,m,r),false);earned.add(completionKey('pt-BR-A1-4'));assert.equal(accessible(store,m.id),true);assert.equal(certify(store,m,r),true);
for(const [q,yes,no] of [['Je vais à l’aéroport.','Vou pro aeroporto.','Vou de aeroporto.'],['Tu prends le métro (tu).','Pegas o metrô.','Tu pega o metrô.'],['Nous allons en train.','A gente vai de trem.','A gente vão de trem.'],['À quelle heure part le train ? Réponds en français.','18 h','6 h du matin'],['Quel est le prix du billet ? Réponds en français.','12.50 reais','12 reais']]){const a=m.exam.find(a=>a.prompt.endsWith(q)&&assess(a,yes).status==='correct');assert.ok(a,q);assert.equal(assess(a,no).status,'incorrect');r[a.id]=yes;}
assert.equal(gradeExam(m.exam,r,m).total,100);assert.equal(assess(m.exam.find(a=>a.section==='writing'),'Eu vou ao centro. Eu pego o trem.').fraction,.5);console.log('PT M5 : '+count+' réponses déclarées, 5 variantes et 5 contresens, examen et déblocage OK');
