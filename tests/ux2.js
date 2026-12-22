import assert from 'node:assert/strict';import fs from 'node:fs';
for(const lang of ['pt-BR','es','en','ja'])for(const n of ['01','02']){const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-${n}.json`));for(const l of m.lessons){assert.equal(l.audioTranslations.length,l.audioExamples.length);assert(l.audioTranslations.every(x=>typeof x==='string'&&x.trim()));}}
console.log('UX2: alignement des traductions audio des 8 modules OK');
