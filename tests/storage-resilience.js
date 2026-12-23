import assert from 'node:assert/strict';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {idbDouble} from './idb-double.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const path='/Lingua-dev/',prefix='lingua-dev:',locks={request:async(n,o,fn)=>fn({name:n})},idb=idbDouble(),make=(db=idb,r=raw)=>createRuntimeStorage(r,db,path,locks);
raw.setItem(prefix+'lingua23completed','2');
let runtime=make();await runtime.initialize();assert.equal(raw.getItem(prefix+'indexed-runtime-established'),'1');
await runtime.savePractice('pt-BR-A1-1','practice','resilience','olá');const prior=await runtime.snapshotFresh();runtime.close();
runtime=make();await runtime.initialize();assert.deepEqual(JSON.parse((await runtime.snapshotFresh())['lingua-pilot-v1']),JSON.parse(prior['lingua-pilot-v1']));
const diagnostic=await runtime.rawDiagnostic();assert.equal(diagnostic.format,'lingua-indexed-diagnostic-v1');assert(diagnostic.stores.records.length);assert(diagnostic.stores.backups.some(([key])=>key==='before-migration'));runtime.close();
// Le double ne fournit pas la transaction d'upgrade native ; la vérification du marqueur
// empêche aussi la migration si la base vient d'être recréée vide.
runtime=make(idbDouble());await assert.rejects(runtime.initialize(),/disparue|sans marqueur/);assert(runtime.blocked);await assert.rejects(runtime.savePractice('pt-BR-A1-1','practice','x','x'));assert.equal(raw.getItem(prefix+'lingua23completed'),'2');
runtime=make(null);await assert.rejects(runtime.initialize(),/indisponible/);const copies=await runtime.emergencyCopies();assert.equal(copies.historical.lingua23completed,'2');assert.equal(copies.indexed,null);
const denied=new Proxy({}, {get(){throw Error('LocalStorage interdit');}});runtime=make(idb,denied);await assert.rejects(runtime.initialize(),/LocalStorage interdit/);assert.equal((await runtime.emergencyCopies()).historical,null);assert((await runtime.rawDiagnostic()).stores.records.length);
console.log('D.3 : témoin, perte de base, copie brute, stockage interdit, reprise des écritures confirmées.');
