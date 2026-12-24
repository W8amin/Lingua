import assert from 'node:assert/strict';
import {createStorage} from '../src/services/storage.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const manager={request:async(n,o,fn)=>fn({name:n})};
const s=createStorage(raw,null,'/Lingua/',manager,true),key='lingua-pilot-v1',review='lingua-review-v1';
let release,entered,ctx;const gate=new Promise(r=>release=r),ready=new Promise(r=>entered=r);
const job=s.withPilotWrite(async tx=>{ctx=tx;entered();await gate;tx.setItem(key,JSON.stringify({schema:1,answers:{},earned:[]}));});await ready;
for(const k of [key,review]){assert.throws(()=>s.setItem(k,'{}'),/sans verrou/);assert.throws(()=>s.removeItem(k),/sans verrou/);}
release();await job;assert.throws(()=>ctx.setItem(key,'{}'),/révoqué/);assert.throws(()=>ctx.removeItem(key),/révoqué/);
await assert.rejects(s.withPilotWrite(tx=>{ctx=tx;throw Error('interruption')}),/interruption/);assert.throws(()=>ctx.setItem(key,'{}'),/révoqué/);
const degraded=createStorage(raw,null,'/Lingua/',undefined,true);await degraded.initialize();assert.throws(()=>degraded.setItem(key,'{}'),/sans verrou/);
console.log('Contexte isolé, révocation après succès et erreur, initialisation en lecture seule.');
