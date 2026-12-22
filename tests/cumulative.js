import assert from 'node:assert/strict';
import {blocks} from '../content/cumulative-exams.js';
import {blockAccessible,certifyBlock,blockCompleted,completionKey,accessible} from '../src/services/pilot-progression.js';
import {registry} from '../src/services/module-registry.js';
import {gradeExam} from '../src/services/pilot-exam.js';
for(const [l,m] of Object.entries(blocks)){
 const earned=new Set(),store={earned:()=>earned,award:k=>{earned.add(k);return true}};
 assert.equal(m.exam.length,60);assert.equal(new Set(m.exam.map(a=>a.id)).size,60);
 const answers=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));
 assert.equal(gradeExam(m.exam,answers,m).total,100);assert.equal(certifyBlock(store,l,answers),false);
 for(let i=1;i<=5;i++)earned.add(completionKey(`${l}-A1-${i}`));
 assert.equal(blockAccessible(store,l),true);assert.equal(certifyBlock(store,l,{}),false);
 const wrong=Object.fromEntries(m.exam.map(a=>[a.id,'xyzxyz']));assert.equal(certifyBlock(store,l,wrong),false);
 const id=`${l}-A1-6`,catalog={get:k=>k===id?{id,prerequisite:`${l}-A1-5`}:registry.get(k)};
 assert.equal(accessible(store,id,catalog),false);assert.equal(certifyBlock(store,l,answers),true);assert.equal(blockCompleted(store,l),true);assert.equal(accessible(store,id,catalog),true);assert.equal(certifyBlock(store,l,answers),true);
}
console.log('4 bilans de 60 questions : notation, accès, échec et validation OK');
