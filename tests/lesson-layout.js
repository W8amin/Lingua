import assert from 'node:assert/strict';import fs from 'node:fs';import {lessonBlocks} from '../src/services/lesson-layout.js';
let count=0,blocks=0,sections=0;
for(const lang of ['pt-BR','es','en','ja'])for(let n=1;n<=5;n++){
 const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-0${n}.json`));
 for(const l of m.lessons){count++;let end=0;for(const b of l.layoutBlocks){assert(b.start>=end&&b.end>b.start&&b.end<=l.text.length);assert(!l.text.slice(end,b.start).trim());end=b.end;if(b.label){assert(l.text.slice(b.start,b.end).startsWith(b.label));sections++;}}assert(!l.text.slice(end).trim());const rendered=lessonBlocks(l);assert.equal(rendered.map(b=>b.text).join(' ').replace(/\s+/g,' '),l.text.trim().replace(/\s+/g,' '));blocks+=rendered.length;}
}assert.equal(count,140);console.log(`Lesson layout: ${count} lessons, ${blocks} blocks, ${sections} labelled sections; text preserved`);
