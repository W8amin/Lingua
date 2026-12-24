import assert from 'node:assert/strict';
import fs from 'node:fs';
let words=0,phrases=0;const map=new Map();
for(let n=1;n<=5;n++){
 const m=JSON.parse(fs.readFileSync(`content/ja/A1/module-0${n}.json`));
 for(const v of m.vocabulary){assert.match(v.romaji,/^[A-Za-zāīūēōĀĪŪĒŌ ]+$/u);words++;}
 for(const l of m.lessons){assert.equal(l.audioRomaji.length,l.audioExamples.length);for(const [i,r] of l.audioRomaji.entries()){assert.match(r,/^[A-Za-zāīūēōĀĪŪĒŌ ,.]+$/u);const k=l.audioExamples[i];if(map.has(k))assert.equal(map.get(k),r);map.set(k,r);phrases++;}}
}
assert.equal(words,240);assert.equal(map.get('こんにちは'),'konnichiwa');assert.equal(map.get('こんばんは'),'konbanwa');assert([...map.values()].includes('gakkō e ikimasu.'));assert([...map.values()].includes('hon o yomimasu.'));console.log(`Romaji: ${words} words, ${phrases} audio examples; contextual particle controls passed`);

let inline=0,forms=0;const runs=/[\u3041-\u3096\u30a1-\u30fa\u30fc\u4e00-\u9fff]+/gu;
for(let n=1;n<=5;n++){const m=JSON.parse(fs.readFileSync(`content/ja/A1/module-0${n}.json`));for(const l of m.lessons){for(const k of new Set((l.title+' '+l.text).match(runs)||[])){assert(l.inlineRomaji[k],k);inline++;}}for(const g of m.grammar){for(const k of g.title.match(runs)||[])assert(g.inlineRomaji[k],k);for(const f of g.forms){assert(f.romaji,f.target);forms++;}}}console.log(`Inline readings: ${inline}; grammar forms: ${forms}`);
