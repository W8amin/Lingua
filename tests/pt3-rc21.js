import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assess} from '../src/services/pedagogy.js';
import {gradeExam} from '../src/services/pilot-exam.js';
const m=JSON.parse(fs.readFileSync('content/pt-BR/A1/module-03.json'));
const cases=[['ex-reading-21','Clara se réveille à sept heures','Clara se réveille à huit heures'],['ex-reading-23','Elle travaille le matin','Elle travaille le soir'],['ex-reading-28','À 20 heures','À 8 heures du matin'],['ex-reading-30','À 22 h','À 10 h du matin'],['ex-listening-37','À 14 heures','À 14 h 30'],['ex-writing-31','Acordo às oito. Trabalho à tarde.','Acordo às nove. Trabalho de manhã.'],['ex-writing-32','Ela estuda de manhã. Não trabalha no domingo.','Ela estuda à noite. Trabalha no domingo.'],['tr-grammar-20','A gente estuda todo dia.','A gente estudam todo dia.'],['tr-grammar-19','O que fazes à noite?','O que fazes de manhã?'],['ex-speaking-40','A gente descansa aos sábados.','A gente descansa aos domingos.']];
const responses=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));
for(const [id,yes,no] of cases){const a=[...m.activities,...m.exam].find(a=>a.id===id);assert.equal(assess(a,yes).status,'correct',id);assert.equal(assess(a,no).status,'incorrect',id);if(id.startsWith('ex-'))responses[id]=yes;}
assert.equal(gradeExam(m.exam,responses,m).total,100);
const c=m.activities.filter(a=>a.section==='conjugation'&&a.id.startsWith('rc21-'));const counts={};for(const a of c){const s=a.prompt.split(' avec ')[1].split(' (')[0];counts[s]=(counts[s]||0)+1;}assert.equal(Object.keys(counts).length,6);assert.ok(Object.values(counts).every(n=>n===3));
const g=new Set(m.activities.filter(a=>a.section==='grammar').map(a=>a.prompt.split(' : ')[1]));assert.equal(m.activities.filter(a=>a.section==='speaking'&&g.has(a.prompt.split(' : ')[1])).length,2);
assert.ok(!JSON.stringify(m).includes('Je étudie')&&!JSON.stringify(m).includes('Je ouvre'));
console.log('RC2.1: 10 variantes indépendantes, 10 contresens, examen 100/100, 6 pronoms × 3, 2 répétitions orales intentionnelles');
