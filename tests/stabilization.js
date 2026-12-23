import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule,assess,vocabularyActivities} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
for(const lang of ['pt-BR','es','en','ja']){
 const m=validateModule(JSON.parse(fs.readFileSync(new URL('../content/'+lang+'/A1/module-01.json',import.meta.url))));
 assert.equal(m.lessons.length,7);assert.equal(m.vocabulary.length,48);assert.equal(m.exam.length,42);
 for(const l of m.lessons){assert.ok(l.audioExamples.length);if(lang==='ja'){assert.equal(l.audioReadings.length,l.audioExamples.length);assert.ok(l.audioReadings.every(x=>typeof x==='string'&&x.trim()))}}
 assert.ok(m.lessons[0].text.includes('Repère culturel'));
 for(const a of [...m.activities,...m.exam,...vocabularyActivities(m,'mixed')])if(a.kind!=='open')for(const v of a.answers)assert.equal(assess(a,v).status,'correct');
 const r=gradeExam(m.exam,Object.fromEntries(m.exam.map(a=>[a.id,a.answers?.[0]??a.reference])));assert.equal(r.evaluatedTotal,100);assert.equal(r.passed,true);assert.equal(r.total,100);
}
console.log('V0.79 : quatre catalogues, audio, lectures, variantes et absence de validation artificielle OK');
