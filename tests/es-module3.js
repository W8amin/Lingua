import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule,assess,vocabularyActivities} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {accessible,certify,completionKey} from '../src/services/pilot-progression.js';
const m=validateModule(JSON.parse(fs.readFileSync('content/es/A1/module-03.json')));
assert.equal(m.lessons.length,7);assert.equal(m.vocabulary.length,48);
for(const [s,n] of Object.entries({grammar:24,conjugation:63,listening:10,speaking:8,writing:2}))assert.equal(m.activities.filter(a=>a.section===s).length,n);
for(const [s,n] of Object.entries({vocabulary:10,grammar:10,reading:10,writing:2,listening:5,speaking:5}))assert.equal(m.exam.filter(a=>a.section===s).length,n);
for(const l of m.lessons)assert.equal(l.audioExamples.length,l.audioTranslations.length);
let count=0;for(const a of [...m.activities,...m.exam,...vocabularyActivities(m,'mixed')]){for(const r of a.answers??[]){assert.equal(assess(a,r).status,'correct');count++;}if(a.kind!=='open')assert.equal(assess(a,'xyz impossible').status,'incorrect');}
const r=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));assert.equal(gradeExam(m.exam,r,m).total,100);
const earned=new Set(),store={earned:()=>earned,award:k=>{earned.add(k);return true}};assert.equal(accessible(store,m.id),false);assert.equal(certify(store,m,r),false);earned.add(completionKey('es-A1-2'));assert.equal(accessible(store,m.id),true);assert.equal(certify(store,m,r),true);
const cases=[['Tu vis à Madrid.','Vos vivís en Madrid.','Vos vive en Madrid.'],['à quelle heure rentre-t-elle ?','À 19 h','À 7 h du matin'],['à quelle heure se couche-t-il ?','À 22 h','À 10 h du matin'],['Je ne me couche pas tard.','Yo no me acuesto tarde.','Me acuesto tarde.'],['Avec qui marche Andrés ?','Il marche avec sa mère','Avec son père'],['Tu te lèves à huit heures.','Te levantás a las ocho.','Te levantás a las nueve.']];
for(const [q,yes,no] of cases){const a=m.exam.find(a=>a.prompt.endsWith(q));assert.equal(assess(a,yes).status,'correct',q);assert.equal(assess(a,no).status,'incorrect',q);r[a.id]=yes;}
assert.equal(gradeExam(m.exam,r,m).total,100);
assert.equal(assess(m.exam.find(a=>a.section==='writing'),'Me levanto a las nueve. Leo por la noche.').fraction,.5);
console.log('ES A1-03: '+count+' réponses déclarées, 6 variantes et 6 contresens, examen 100/100, volumes et déblocage OK');
import {readingGroups} from '../src/services/exam-display.js';
const reading=m.exam.filter(a=>a.section==='reading');assert.equal(readingGroups(reading).length,2);assert.deepEqual(readingGroups(reading).flatMap(g=>g.items.map(i=>i.activity)),reading);
const c=m.activities.filter(a=>a.section==='conjugation');for(const group of [['yo'],['tú'],['vos'],['él','ella','usted'],['nosotros','nosotras'],['vosotros','vosotras'],['ellos','ellas','ustedes']])assert.ok(c.some(a=>group.some(s=>a.prompt.includes('avec '+s+' (')||a.prompt.includes('avec '+s+' /'))));
const grammar=new Set(m.activities.filter(a=>a.section==='grammar').map(a=>a.prompt.split(' : ')[1]));assert.equal(m.activities.filter(a=>a.section==='speaking'&&grammar.has(a.prompt.split(' : ')[1])).length,2);
