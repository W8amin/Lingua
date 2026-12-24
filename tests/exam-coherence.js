import assert from 'node:assert/strict';
import {valid} from '../src/services/storage.js';
import {pilotStorage} from '../src/services/pilot-storage.js';
import {fill} from './official-fixture.js';
const m='pt-BR-A1-1',k=(...a)=>JSON.stringify(a),reward=`official:${m}:v1`;
let saved=null;const s=pilotStorage({getItem:()=>saved,setItem:(_,v)=>saved=v},'/Lingua');
const check=x=>valid('lingua-pilot-v1',JSON.stringify(x));
const empty=()=>({schema:1,answers:{},earned:[]});
// Vérifie les relations entre session, historique et récompense.
let x=empty();x.earned.push(reward);assert(!check(x));
x=empty();x.answers[k(m,'exam-state','finished')]='1';assert(!check(x));
x=empty();x.answers[k(m,'exam-session','status')]='running';assert(!check(x));
x=empty();x.answers[k(m,'exam-state','generation')]='000';assert(!check(x));
assert(!s.beginExam('pt-BR-A1-2'));assert(s.beginExam(m));assert(s.setExamStatus(m,'0','running'));assert(s.finishExam(m,fill(s,m),{generation:'0'}));assert(check(JSON.parse(saved)));assert(s.beginExam('pt-BR-A1-2'));
x=JSON.parse(saved);const h=k(m,'history','attempts');let rows=JSON.parse(x.answers[h]);rows[0].snapshot[0].status='incorrect';x.answers[h]=JSON.stringify(rows);assert(!check(x));
x=JSON.parse(saved);delete x.successProofs;rows=JSON.parse(x.answers[h]);delete rows[0].snapshot;delete rows[0].proofVersion;delete rows[0].referenceVersion;x.answers[h]=JSON.stringify(rows);assert(!check(x));
x.earned=[];delete x.answers[k('global','exam-session','active')];assert(check(x));
console.log('B.1 : cohérence récompenses, historique, sessions, générations, prérequis et compatibilité sans instantané.');
