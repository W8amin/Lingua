import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {idbDouble} from './idb-double.js';
const root=mkdtempSync(join(tmpdir(),'lingua-prod-'));
try{
 for(const name of ['src','content','sw.js','package.json'])cpSync(name,join(root,name),{recursive:true});
 execFileSync(process.execPath,['scripts/prepare-production.mjs',root,'--candidate']);
 const {createRuntimeStorage}=await import(pathToFileURL(join(root,'src/services/runtime-storage.js')));
 const map=new Map([['lingua23completed','4'],['lingua-dev:lingua23completed','7']]);
 const raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const db=idbDouble(),locks={request:async(n,o,fn)=>fn({name:n})},make=()=>createRuntimeStorage(raw,db,'/Lingua/',locks);
 // La candidate utilise les clés historiques de main sans importer celles de develop.
 let s=make();assert(s.indexed);await s.initialize();assert.equal(s.getItem('lingua23completed'),'4');assert.equal(raw.getItem('indexed-runtime-established'),'1');await s.setItemAsync('lingua23completed','5');assert.equal(raw.getItem('lingua23completed'),'4');s.close();
 s=make();await s.initialize();assert.equal(s.getItem('lingua23completed'),'5');assert.equal(raw.getItem('lingua-dev:lingua23completed'),'7');raw.setItem('lingua23completed','6');await assert.rejects(s.setItemAsync('lingua23completed','8'),/Source historique modifiée/);s.close();
 const lost=createRuntimeStorage(raw,idbDouble(),'/Lingua/',locks);await assert.rejects(lost.initialize(),/disparue/);lost.close();
 console.log('Candidate production : migration, persistance, isolation, divergence et disparition simulées validées.');
}finally{rmSync(root,{recursive:true,force:true});}
