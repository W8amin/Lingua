import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {scoped,snapshot,replace,parseBackup} from '../src/services/storage.js';
import {registry} from '../src/services/module-registry.js';
import {accessible,completionKey,blockAccessible,blockCompleted} from '../src/services/pilot-progression.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {blocks} from '../content/cumulative-exams.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const prod=scoped(raw),dev=scoped(raw,'lingua-dev:');
const legacy={lingua23completed:'3',lingua38appearance:'{"color":"blue"}',lingua39progress:'{"1":{"1":{"passed":true}}}',lingua60immersion:'{"1":"fr"}'};
replace(prod,parseBackup({app:'Lingua',schema:1,data:legacy}));
const store=pilotStorage(raw,'/Lingua/');let count=0;
function finish(m,reward,required=[]){assert(store.beginExam(m.id));const g=store.examGeneration(m.id),responses=Object.fromEntries(m.exam.map(a=>[a.id,a.answers[0]]));for(const [id,v] of Object.entries(responses))assert(store.set(m.id,'exam',id,v,g));const result=gradeExam(m.exam,responses,m);assert.equal(result.total,100);assert(store.finishExam(m.id,result,{generation:g,responses,reward,required,snapshot:m.exam.map(a=>({id:a.id,response:responses[a.id]}))}));assert(!store.finishExam(m.id,result,{generation:g,responses,reward}));assert.equal(store.history(m.id).length,1);count++;}
for(const lang of ['pt-BR','es','en','ja']){const entries=registry.list(lang);assert(!blockAccessible(store,lang));for(const e of entries){assert(accessible(store,e.id));const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-0${e.number}.json`));finish(m,completionKey(e.id),e.prerequisite?[completionKey(e.prerequisite)]:[]);}assert(blockAccessible(store,lang));finish(blocks[lang],`official:block:${lang}:A1:1:v1`,entries.map(e=>completionKey(e.id)));assert(blockCompleted(store,lang));}
assert.equal(count,24);assert.equal(store.earned().size,24);const saved=snapshot(prod);for(const [k,v] of Object.entries(legacy))assert.equal(saved[k],v);replace(dev,parseBackup({app:'Lingua',schema:3,data:saved}));assert.deepEqual(snapshot(dev),saved);replace(dev,{});assert.deepEqual(snapshot(prod),saved);replace(prod,{});replace(prod,parseBackup({app:'Lingua',schema:3,data:saved}));assert.deepEqual(snapshot(prod),saved);assert.equal(store.earned().size,24);for(const lang of ['pt-BR','es','en','ja'])assert(blockCompleted(store,lang));console.log('F3: 24 completed exams, 24 unique rewards, legacy data preserved, backup roundtrip and environment isolation OK');
