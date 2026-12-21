import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {counts39} from '../src/engines/progression.js';
const source=fs.readFileSync('src/app.js','utf8');
const extract=(name)=>{const start=source.indexOf(name+'='); assert.ok(start>=0,name);const s=source.slice(start+name.length+1);return JSON.parse(s.slice(0,s.indexOf(';')))};
const verbs44=extract('verbs44'),secretRows40=extract('secretRows40');
const ctx=vm.createContext({counts39,verbs44});
for(const name of ['rowIndex44','gap44']){const line=source.split('\n').find(s=>s.startsWith('function '+name+'('));assert.ok(line,name);vm.runInContext(line,ctx)}
let modules=0,secrets=0,tables=0;
for(const [i,lang] of ['pt-BR','es','en'].entries()){
 const rows=(await import(`../content/${lang}/tracks52.js`)).default;
 const pedagogy=(await import(`../content/${lang}/pedagogy57.js`)).default;
 const check=(d,n)=>{assert.equal(d.length,8,`${lang}/${n}`);assert.ok(d.every(x=>typeof x==='string'&&x.trim()),`${lang}/${n} empty`);const [prompt,answer]=ctx.gap44(i,n,d);assert.equal(prompt.split('___').length,2,`${lang}/${n} gap`);assert.ok(answer.trim());assert.equal(prompt.replace('___',answer).toLocaleLowerCase(),d[3].toLocaleLowerCase(),`${lang}/${n} reconstruction`)};
 rows.forEach((d,j)=>{check(d,j+1);modules++;const p=pedagogy[j];assert.ok(typeof p.usage==='string'&&p.usage.trim());assert.ok(Array.isArray(p.forms));for(const [title,forms] of p.forms){assert.ok(title.trim());assert.equal(forms.length,i===0?4:6,`${lang}/${j+1}: ${title}`);assert.ok(forms.every(x=>typeof x==='string'&&x.trim()));tables++;}});
 secretRows40[i].forEach((r,j)=>{check([r[0],r[1],r[2],r[3+i],r[6],r[7+i],r[2],r[3+i]],101+j);secrets++});
}
console.log(`Contenu : ${modules} modules, ${secrets} secrets, ${tables} tableaux et reconstruction des lacunes : OK (structure, pas certification linguistique)`);
