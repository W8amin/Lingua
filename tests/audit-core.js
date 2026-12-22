import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assess,validateModule} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
const cases=[['I am a student',"I'm a student",'I am not a student'],['Infirmier','Il est infirmier','Il est médecin'],['二人','2人','三人'],['友達','友だち','先生'],['Tengo dos nietos','Ella tiene dos nietos','Tiene tres nietos'],['Minha irmã','A minha irmã','Meu irmão']];
for(const [a,b,c] of cases){const activity={kind:'text',answers:[a],correctionPolicy:{objective:'meaning',equivalences:[[a,b]]}};assert.equal(assess(activity,b).status,'correct');assert.equal(assess(activity,c).status,'incorrect');assert.equal(assess({...activity,correctionPolicy:undefined},b).status,'incorrect');}
const a={kind:'text',answers:['妹が二人います。母は先生です。'],units:[['妹が二人います'],['母は先生です']],correctionPolicy:{objective:'meaning',equivalences:[['妹が二人います','妹が2人います']]}};
assert.equal(assess(a,'妹が2人います\n母は先生です').status,'correct');assert.equal(assess(a,'妹が2人います。母は学生です。').fraction,.5);assert.equal(assess(a,'妹が2人います。母は先生です。余計な文。').status,'incorrect');
assert.throws(()=>assess({kind:'text',answers:['二人'],correctionPolicy:{objective:'script',equivalences:[['二人','2人']]}},'2人'));
for(const lang of ['pt-BR','es','en','ja'])for(const n of [1,2]){const m=validateModule(JSON.parse(fs.readFileSync(`content/${lang}/A1/module-0${n}.json`)));const r=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));assert.equal(gradeExam(m.exam,r,m).total,100);}
console.log('Audit Core: 6 positive/negative/scoping triplets, 4 policy/unit checks, 8 reference exams OK');
