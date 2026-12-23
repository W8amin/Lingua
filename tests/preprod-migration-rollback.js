import assert from 'node:assert/strict';
import {createRuntimeStorage} from '../src/services/runtime-storage.js';
import {pilotStorage,pilotReader} from '../src/services/pilot-storage.js';
import {idbDouble} from './idb-double.js';
import {fill} from './official-fixture.js';
import {officialModules} from '../content/official-exams.js';
const map=new Map(),raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
const path='/Lingua-preprod/',prefix='lingua-preprod:',db=idbDouble(),locks={request:async(n,o,fn)=>fn({name:n})};
const make=()=>createRuntimeStorage(raw,db,path,locks),mid='pt-BR-A1-1',next='pt-BR-A1-2',qid=officialModules[next].exam[0].id;
// Construit une sauvegarde historique synthétique avec une vraie preuve et un examen suspendu.
const old=pilotStorage(raw,path);assert(old.beginExam(mid));assert(old.finishExam(mid,fill(old,mid),{generation:'0'}));assert(old.beginExam(next));assert(old.set(next,'exam',qid,'brouillon','0'));assert(old.setExamStatus(next,'0','paused'));
raw.setItem(prefix+'lingua23completed','2');raw.setItem(prefix+'lingua38appearance','{"color":"blue"}');raw.setItem('lingua23completed','4');
const historical=raw.getItem(prefix+'lingua-pilot-v1');let a=make();await a.initialize();let view=pilotReader(()=>a.readPilot());assert(view.earned().has('official:'+mid+':v1'));assert.equal(view.activeExam(),next);assert.equal(view.get(next,'exam',qid),'brouillon');assert.equal(a.getItem('lingua38appearance'),'{"color":"blue"}');assert.equal((await a.read('before-migration')).data['lingua-pilot-v1'],historical);
assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').setExamStatus(next,'0','running')));await a.saveExamDraft(next,'exam',qid,'nouvelle réponse','0');assert(await a.withPilotWrite(tx=>pilotStorage(tx,'/Lingua/').setExamStatus(next,'0','paused')));const latest=await a.snapshotFresh();a.close();
// Un retour compatible conserve le moteur IndexedDB ; un ancien moteur local ne constitue pas un rollback sûr.
a=make();await a.initialize();assert.deepEqual(await a.snapshotFresh(),latest);assert.equal(raw.getItem(prefix+'lingua-pilot-v1'),historical);assert.equal(raw.getItem('lingua23completed'),'4');
raw.setItem(prefix+'lingua23completed','3');await assert.rejects(a.saveExamDraft(next,'exam',qid,'ancien onglet','0'),/Source historique modifiée/);assert.deepEqual((await a.emergencyCopies()).indexed,latest);a.close();
console.log('RC2.20.C : migration preuve et examen suspendu, réouverture IndexedDB, divergence historique et isolation.');
