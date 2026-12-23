import assert from 'node:assert/strict';
import {createStorage,parseBackup} from '../src/services/storage.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {fill} from './official-fixture.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const key='lingua-pilot-v1',review='lingua-review-v1',m='pt-BR-A1-1';
const manager={request:async(n,o,fn)=>fn({name:n})};
const s=createStorage(raw,null,'/Lingua/',manager,true),degraded=createStorage(raw,null,'/Lingua/',undefined,true),pilot=pilotStorage(s,'/Lingua/');
for(const target of [s,degraded])for(const k of [key,review]){assert.throws(()=>target.setItem(k,'{}'),/sans verrou/);assert.throws(()=>target.removeItem(k),/sans verrou/);}
let called=false;await assert.rejects(degraded.withPilotWrite(()=>{called=true},{practice:true}),/indisponible/);assert(!called);
await s.withPilotWrite(tx=>assert(pilotStorage(tx,'/Lingua/').beginExam(m)));await assert.rejects(s.withPilotWrite(tx=>tx.removeItem(key)),/Examen actif/);await assert.rejects(s.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').set(m,'navigation','lesson','1'),{practice:true}),/Examen actif/);
await s.withPilotWrite(tx=>{const p=pilotStorage(tx,'/Lingua/');assert(p.finishExam(m,fill(p,m),{generation:'0'}))});
const old=JSON.parse(raw.getItem(key));delete old.successProofs;const migrated=JSON.parse(parseBackup({app:'Lingua',schema:3,data:{[key]:JSON.stringify(old)}})[key]);assert(migrated.successProofs[m]);
await s.withPilotWrite(tx=>assert(pilotStorage(tx,'/Lingua/').set(m,'navigation','lesson','2')),{practice:true});assert.equal(pilot.get(m,'navigation','lesson'),'2');
await s.withPilotWrite(tx=>tx.removeItem(key));assert.equal(raw.getItem(key),null);
console.log('C : suppressions, navigation, refus sans Web Locks et migration des preuves.');
