import assert from 'node:assert/strict';
import fs from 'node:fs';
import {blocks} from '../content/cumulative-exams.js';
import {assess} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
const modules=[];for(const l of ['pt-BR','es','en','ja'])for(let i=1;i<=5;i++)modules.push(JSON.parse(fs.readFileSync(`content/${l}/A1/module-0${i}.json`)));modules.push(...Object.values(blocks));
let count=0,variants=0;for(const m of modules){const responses={};for(const a of m.exam){count++;assert.ok(a.explanation.trim());for(const v of a.answers){assert.equal(assess(a,v).status,'correct',`${m.id}/${a.id}: ${v}`);variants++;}assert.notEqual(assess(a,'xyzxyzxyz').status,'correct');responses[a.id]=a.answers[0];}assert.equal(gradeExam(m.exam,responses,m).total,100);}
assert.equal(count,1080);const cases=JSON.parse(fs.readFileSync('docs/reports/v0.80/RC11-3-VARIANTS.json'));for(const [id,q,v] of cases)assert.equal(assess(modules.find(m=>m.id===id).exam.find(a=>a.id===q),v).status,'correct');console.log(`${count} questions, ${variants} réponses déclarées, 24 examens de référence, ${cases.length} variantes lexicales ciblées`);
