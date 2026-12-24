import assert from 'node:assert/strict';
import {valid,parseBackup} from '../src/services/storage.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {fill} from './official-fixture.js';
const m='pt-BR-A1-1',h=JSON.stringify([m,'history','attempts']),reward=`official:${m}:v1`,key='lingua-pilot-v1';
let saved=null;const s=pilotStorage({getItem:()=>saved,setItem:(_,v)=>saved=v},'/Lingua');
assert(s.beginExam(m));assert(s.finishExam(m,fill(s,m),{generation:'0'}));
const original=JSON.parse(saved);const old=JSON.parse(saved);delete old.successProofs;const row=JSON.parse(old.answers[h])[0];delete row.snapshot;delete row.proofVersion;delete row.referenceVersion;old.answers[h]=JSON.stringify([row]);
const imported=JSON.parse(parseBackup({app:'Lingua',schema:3,data:{[key]:JSON.stringify(old)}})[key]);assert(imported.legacyRewards.includes(reward));assert(!imported.earned.includes(reward));
// Simule la rotation d'un historique ancien sans registre permanent.
assert(s.resetExam(m,'0'));assert(s.beginExam(m));assert(s.finishExam(m,fill(s,m,false),{generation:'1'}));
const x=JSON.parse(saved),rows=JSON.parse(x.answers[h]);delete x.successProofs;x.answers[h]=JSON.stringify([rows[0],...Array(99).fill(rows[1])]);saved=JSON.stringify(x);assert(valid(key,saved));assert(s.resetExam(m,'1'));assert(s.beginExam(m));assert(s.finishExam(m,fill(s,m,false),{generation:'2'}));assert.equal(s.history(m).length,100);assert(s.history(m).every(r=>!r.passed));assert(s.earned().has(reward));assert.deepEqual(JSON.parse(saved).successProofs[m],original.successProofs[m]);
console.log('B.3 : import ancien, rotation 101, preuve permanente et récompense conservées.');
