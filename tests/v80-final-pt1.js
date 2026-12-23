import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assess} from '../src/services/pedagogy.js';
const m=JSON.parse(fs.readFileSync('content/pt-BR/A1/module-01.json'));
const oral=m.activities.filter(a=>a.section==='speaking');
assert.equal(oral.length,8);
const good=['bom dia','Obrigada','Me chamo Ana','Eu sou da França','Eu moro em Paris','Eu trabalho com dados','Eu falo francês','Eu gosto de música'];
const bad=['Boa noite','De nada','Meu nome é Pedro','Sou do Brasil','Moro em Roma','Trabalho com música','Falo inglês','Não gosto de música'];
for(let i=0;i<8;i++){assert.equal(oral[i].kind,'text');assert.equal(assess(oral[i],good[i]).status,'correct');assert.notEqual(assess(oral[i],bad[i]).status,'correct');}
assert.equal(m.activities.filter(a=>a.kind==='open'&&a.section==='writing').length,2);
console.log('PT1 oral: 8 guided tasks, 8 positive and 8 negative cases; free writing preserved');
