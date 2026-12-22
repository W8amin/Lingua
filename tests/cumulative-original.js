import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blocks} from '../content/cumulative-exams.js';
import {assess,normalize} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
for(const [l,m] of Object.entries(blocks)){
 const prior=Array.from({length:5},(_,i)=>JSON.parse(fs.readFileSync(`content/${l}/A1/module-0${i+1}.json`))).flatMap(x=>[...x.exam,...x.activities]);
 for(const [s,n] of Object.entries({vocabulary:15,grammar:15,reading:10,writing:5,listening:8,speaking:7}))assert.equal(m.exam.filter(a=>a.section===s).length,n);
 assert.equal(new Set(m.exam.filter(a=>a.section==='reading').map(a=>a.prompt.split('\n')[0])).size,2);
 for(const a of m.exam){assert.ok(!prior.some(b=>normalize(a.prompt)===normalize(b.prompt)),a.prompt);if(a.audio)assert.ok(!prior.some(b=>normalize(a.audio)===normalize(b.audio)));for(const v of a.answers)assert.equal(assess(a,v).status,'correct');if(a.units){const sep=l==='ja'?'。':'. ';assert.equal(assess(a,a.units[0][0].replace(/[.。]+$/,'')+sep+'xyz').fraction,.5);}}
 const responses=Object.fromEntries(m.exam.map(a=>[a.id,a.answers.at(-1)]));assert.equal(gradeExam(m.exam,responses,m).total,100);
 for(const a of m.exam.filter(a=>a.section==='grammar').slice(0,4))responses[a.id]='xyz';assert.equal(gradeExam(m.exam,responses,m).passed,false);
 console.log(l+': 60 questions, nouvelles consignes/audio, variantes, crédit partiel et seuil grammatical OK');
}
