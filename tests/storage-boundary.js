import assert from 'node:assert/strict';
import {createStorage} from '../src/services/storage.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const s=createStorage(raw,null,'/Lingua/',{request:async(n,o,fn)=>fn({name:n})},true);
// Une autorisation active ne dispense jamais de la validation des données.
await s.withPilotWrite(tx=>{for(const k of ['lingua-pilot-v1','lingua-review-v1','unknown'])assert.throws(()=>tx.setItem(k,'{}'),/invalides/);tx.setItem('lingua-pilot-v1','{"schema":1,"answers":{},"earned":[]}');});
assert.throws(()=>s.setItem('lingua23completed','99'),/invalides/);assert.throws(()=>s.setItem('unknown','{}'),/invalides/);assert.equal(map.size,1);
console.log('D : validation des mutations publiques et du contexte actif.');
