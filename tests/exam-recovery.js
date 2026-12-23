import assert from 'node:assert/strict';
import {createStorage} from '../src/services/storage.js';
const data=new Map([['lingua-pilot-v1','{broken']]);
const raw={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const storage=createStorage(raw,null,'/Lingua/');
await assert.rejects(storage.initialize(),/copies de sécurité préservées/);
await assert.rejects(storage.checkpoint(),/Sauvegarde invalide/);
assert.equal(raw.getItem('lingua-pilot-v1'),'{broken');
console.log('Récupération : sauvegarde brute préservée, checkpoint invalide refusé.');

await assert.rejects(storage.recoverPilot('latest','different'),/non autorisée/);
await assert.rejects(storage.recoverPilot('latest','{broken'),/IndexedDB indisponible/);
assert.equal(raw.getItem('lingua-pilot-v1'),'{broken');
console.log('Récupération guidée : refus des états obsolètes et conservation sans IndexedDB.');
