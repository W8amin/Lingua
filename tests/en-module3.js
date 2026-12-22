import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule,assess,vocabularyActivities} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {accessible,certify,completionKey} from '../src/services/pilot-progression.js';
const m=validateModule(JSON.parse(fs.readFileSync('content/en/A1/module-03.json')));
assert.equal(m.lessons.length,7);assert.equal(m.vocabulary.length,48);
for(const [s,n] of Object.entries({grammar:24,conjugation:36,listening:10,speaking:8,writing:2}))assert.equal(m.activities.filter(a=>a.section===s).length,n);
for(const [s,n] of Object.entries({vocabulary:10,grammar:10,reading:10,writing:2,listening:5,speaking:5}))assert.equal(m.exam.filter(a=>a.section===s).length,n);
for(const l of m.lessons)assert.equal(l.audioExamples.length,l.audioTranslations.length);
let count=0;for(const a of [...m.activities,...m.exam,...vocabularyActivities(m,'mixed')]){for(const r of a.answers??[]){assert.equal(assess(a,r).status,'correct');count++;}if(a.kind!=='open')assert.equal(assess(a,'xyz impossible').status,'incorrect');}
const r=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));assert.equal(gradeExam(m.exam,r,m).total,100);
const earned=new Set(),store={earned:()=>earned,award:k=>{earned.add(k);return true}};assert.equal(accessible(store,m.id),false);assert.equal(certify(store,m,r),false);earned.add(completionKey('en-A1-2'));assert.equal(accessible(store,m.id),true);assert.equal(certify(store,m,r),true);
const cases=[['Je ne me couche pas tard.','I don’t go to bed late.','I go to bed late.'],['Est-ce qu’elle conduit ?','Does she drive?','Does she drives?'],['À quelle heure rentre-t-elle ?','À 19 h','À 7 h du matin'],['Avec qui marche-t-il ?','Il marche avec sa mère','Avec son père'],['Elle est toujours à la maison.','She’s always at home.','She always is home yesterday.']];
for(const [q,yes,no] of cases){const a=m.exam.find(a=>a.prompt.endsWith(q));assert.equal(assess(a,yes).status,'correct',q);assert.equal(assess(a,no).status,'incorrect',q);r[a.id]=yes;}
assert.equal(gradeExam(m.exam,r,m).total,100);
assert.equal(assess(m.exam.find(a=>a.section==='writing'),'I wake up at nine. I read in the evening.').fraction,.5);
console.log('EN A1-03: '+count+' réponses déclarées, 5 variantes et 5 contresens, examen 100/100, volumes et déblocage OK');
import {readingGroups} from '../src/services/exam-display.js';
assert.equal(readingGroups(m.exam.filter(a=>a.section==='reading')).length,2);
for(const s of ['I','you (singulier)','he','we','you (pluriel)','they'])assert.equal(m.activities.filter(a=>a.section==='conjugation'&&a.prompt.includes('avec '+s+' (verbe')).length,6);
const grammar=new Set(m.activities.filter(a=>a.section==='grammar').map(a=>a.prompt.split(' : ')[1]));assert.equal(m.activities.filter(a=>a.section==='speaking'&&grammar.has(a.prompt.split(' : ')[1])).length,2);
for(const [q,yes,no] of [['Il étudie tous les jours.','He studies daily.','He study daily.'],['Elle regarde la télévision le soir.','She watches television in the evening.','She watches television in the morning.'],['Ils lisent souvent.','They read often.','They never read.'],['À quelle heure Emma se lève-t-elle ?','Emma se lève à six heures et demie','À sept heures et demie']]){const a=m.exam.find(a=>a.prompt.endsWith(q));assert.equal(assess(a,yes).status,'correct');assert.equal(assess(a,no).status,'incorrect');r[a.id]=yes;}
assert.equal(gradeExam(m.exam,r,m).total,100);console.log('EN M3 : 4 variantes supplémentaires, 4 contresens, 6 groupes × 6, 2 reprises orales et 2 textes groupés OK');
