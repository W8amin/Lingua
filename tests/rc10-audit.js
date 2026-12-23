import {fill} from './official-fixture.js';
import assert from 'node:assert/strict';
import {blocks} from '../content/cumulative-exams.js';
import {assess} from '../src/services/pedagogy.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {revisionSkills} from '../src/services/pilot-exam.js';
const cases=[["pt-BR", 39, "R$ 20", "20 euros"], ["pt-BR", 40, "Il paie par carte.", "En espèces"], ["pt-BR", 58, "A conta, por gentileza.", "A água, por favor."], ["pt-BR", 29, "Vou de ônibus até a estação.", "Vou a pé até a estação."], ["es", 17, "Vive en Madrid.", "Vive en Lima."], ["es", 22, "Yo me levanto a las siete.", "Me levanto a las ocho."], ["es", 27, "Nosotros queremos dos tés.", "Queremos tres tés."], ["es", 32, "Elle habite à Valence.", "Madrid"], ["en", 44, "I'd like a salad. I pay cash.", "I'd like a soup. I pay by card."], ["en", 37, "Il est en face de la gare.", "À côté de la gare."], ["en", 57, "Two cups of tea, please.", "Three teas, please."], ["en", 51, "11£", "11 USD"], ["ja", 7, "朝ごはん", "晩ご飯"], ["ja", 39, "９００円", "900 USD"], ["ja", 60, "切符を１枚お願いします。", "切符を２枚お願いします。"], ["ja", 33, "Avec sa grande sœur", "Avec son frère"]];
for(const [l,n,good,bad] of cases){const a=blocks[l].exam[n-1];assert.equal(assess(a,good).status,'correct',good);assert.equal(assess(a,bad).status,'incorrect',bad);}
for(const m of Object.values(blocks))for(const a of m.exam)assert.ok(a.sourceModules.length);
const data=new Map(),store=pilotStorage({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},'/Lingua');
store.beginExam('en-A1-1');assert(!store.set('en-A1-1','exam','a','test'));const r=fill(store,'en-A1-1',false);assert.ok(store.finishExam('en-A1-1',r,{generation:'0'}));assert.equal(store.finishExam('en-A1-1',r,{generation:'0'}),false);assert.equal(store.examFinished('en-A1-1'),true);assert.ok(store.resetExam('en-A1-1','0'));assert.equal(store.get('en-A1-1','exam','a'),'');assert.equal(store.history('en-A1-1').length,1);assert.equal(store.examFinished('en-A1-1'),false);
assert.ok(revisionSkills({vocabulary:14,grammar:16,reading:14,writing:12,listening:7.5,speaking:11}).length);
console.log('32 independent cases, 240 traceability entries, attempt lifecycle and revision fallback OK');
