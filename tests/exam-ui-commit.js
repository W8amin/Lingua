import assert from 'node:assert/strict';
import {lockExamControls} from '../src/services/exam-display.js';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
// Les champs et boutons sont désactivés pendant le commit, y compris les contrôles déjà désactivés.
const fields=[{disabled:false},{disabled:true},{disabled:false}],attrs=new Map();
const panel={inert:false,querySelectorAll:()=>fields,getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
const release=lockExamControls(panel);
assert(panel.inert);assert.equal(attrs.get('aria-busy'),'true');assert(fields.every(f=>f.disabled));
release();assert.deepEqual(fields.map(f=>f.disabled),[false,true,false]);assert(!panel.inert);assert(!attrs.has('aria-busy'));
fields[0].disabled=true;release();assert(fields[0].disabled,'Un second nettoyage ne doit pas annuler le nouvel état de navigation.');
const rawMap=new Map(),raw={get length(){return rawMap.size},key:i=>[...rawMap.keys()][i],getItem:k=>rawMap.get(k)??null,setItem:(k,v)=>rawMap.set(k,String(v)),removeItem:k=>rawMap.delete(k)};
let allow;const gate=new Promise(r=>allow=r),locks={request:async(n,o,fn)=>{await gate;return fn({name:n});}};
const legacy=createRuntimeStorage(raw,null,'/Lingua/',locks);
const write=legacy.savePractice('pt-BR-A1-1','practice','fixture','olá');
assert.equal(legacy.pending(),1);assert.equal(raw.getItem('lingua-pilot-v1'),null);
allow();assert(await write);assert.equal(legacy.pending(),0);assert.equal(JSON.parse(raw.getItem('lingua-pilot-v1')).answers[JSON.stringify(['pt-BR-A1-1','practice','fixture'])],'olá');
await assert.rejects(legacy.withPilotWrite(()=>{throw Error('refus');}),/refus/);assert.equal(legacy.pending(),0);
console.log('Hotfix : contrôles bloqués pendant commit, restauration idempotente et attente des écritures historiques, y compris en erreur.');
