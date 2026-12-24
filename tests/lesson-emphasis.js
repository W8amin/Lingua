import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LESSON_EMPHASIS} from '../content/lesson-emphasis.js';
import {lessonBlocks,validEmphasis,appendEmphasis,appendRomanized,renderLessonText} from '../src/services/lesson-layout.js';
// DOM minimal : compare le texte et les aides de prononciation au rendu historique.
const doc={createTextNode:text=>({textContent:text}),createElement:tag=>({tag,ownerDocument:doc,children:[],classList:{add(){}},append(...nodes){this.children.push(...nodes)},get textContent(){return this.value??this.children.map(n=>n.textContent).join('')},set textContent(v){this.value=v}})};
let lessons=0,marks=0,blocks=0;
for(const lang of ['pt-BR','es','en','ja'])for(let n=1;n<=5;n++){
 const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-0${n}.json`));
 for(const [i,l] of m.lessons.entries()){
  const annotations=LESSON_EMPHASIS[`${m.id}:${i}`];assert(annotations?.length);lessons++;
  const bs=lessonBlocks(l);blocks+=bs.length;
  for(const [j,b] of bs.entries()){
   const text=b.label?b.text.slice(b.label.length).replace(/^\s*:\s*/,''):b.text;
   const selected=annotations.filter(a=>a.block===j);assert.equal(validEmphasis(text,selected).length,selected.length);marks+=selected.length;
   const old=doc.createElement('p'),fresh=doc.createElement('p');appendRomanized(old,text,l.inlineRomaji);appendEmphasis(fresh,text,selected,l.inlineRomaji);assert.equal(fresh.textContent,old.textContent);
   assert.equal(fresh.children.filter(n=>['strong','em','u'].includes(n.tag)).length,selected.length);
  }
  const root=doc.createElement('section');renderLessonText(root,l,m.id,i);assert.equal(root.children[0].children.length,bs.length);
 }
}
assert.equal(lessons,140);assert.equal(marks,406);assert.equal(blocks,648);
assert.equal(validEmphasis('日本語',[{start:0,end:1,phrase:'日',type:'b'}]).length,0);
assert.equal(validEmphasis('abc',[{start:0,end:2,phrase:'xx',type:'b'}]).length,0);
assert.equal(validEmphasis('abc',[{start:0,end:2,phrase:'ab',type:'script'}]).length,0);
console.log(`Emphasis: ${lessons} lessons, ${blocks} blocks, ${marks} marks; canonical text and romaji preserved`);
