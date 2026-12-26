import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {makePlan,simulateShard,improveShards,filtersFor,verifyShard,verifyCoverage,verifyProvenance,verifyMerged} from '../scripts/ci-browser-shards.mjs';
import {checkInventory} from '../scripts/benchmark-playwright-b6.mjs';

const projects=['desktop','mobile','compact'];
const names=['one.spec.js','two.spec.js','three.spec.js','four.spec.js','five.spec.js','six.spec.js'];
const weight=(file,ms=1000,afterMs=0)=>({file,profiles:Object.fromEntries(projects.map(p=>[p,{tests:1,ms,referenceMs:ms,afterMs}]))});
const weights={schema:2,files:names.map((file,i)=>weight(file,(6-i)*1000))};
function fixture(files=names){
 const suites=files.map(file=>({title:file,specs:[{file,title:'scenario',line:1,column:1,tests:projects.map((projectName,i)=>({projectName,expectedStatus:'passed',status:'expected',annotations:[],results:[{status:'passed',retry:0,parallelIndex:i%2,duration:100}]}))}]}));
 return {config:{workers:2},errors:[],stats:{expected:files.length*3,skipped:0,unexpected:0,flaky:0,duration:500},suites};
}
const inventory=r=>checkInventory(r,projects);
const plan=()=>makePlan(inventory(fixture()),weights);
const items=p=>p.shards.map(s=>({id:s.id,report:fixture(s.files),wallMs:1000}));
test('partition déterministe des fichiers entiers, sans omission ni doublon',()=>{
 const p=plan();
 assert.deepEqual(p,makePlan(inventory(fixture([...names].reverse())),weights));
 assert.equal(p.total,18);assert.equal(p.shards.length,3);
 assert.deepEqual(p.shards.flatMap(s=>s.files).sort(),[...names].sort());
 assert.equal(p.shards.reduce((n,s)=>n+s.count,0),18);
 assert.ok(p.shards.every(s=>s.estimatedMs===21000));
});
test('les nouveaux fichiers et le nombre actuel de scénarios entrent dans le plan',()=>{
 const r=fixture([...names,'new.spec.js']);
 const p=makePlan(inventory(r),weights);assert.equal(p.total,21);
 assert.ok(p.shards.some(s=>s.files.includes('new.spec.js')));
});
test('fichier invalide, poids incorrect ou dupliqué, ou plan trop petit refusés',()=>{
 assert.throws(()=>makePlan(inventory(fixture(['../a.spec.js',...names])),weights));
 assert.throws(()=>makePlan(inventory(fixture()),{schema:2,files:[...weights.files,weights.files[0]]}));
 assert.throws(()=>makePlan(inventory(fixture()),{schema:2,files:[weight('one.spec.js',0)]}));
 assert.throws(()=>makePlan(inventory(fixture(names.slice(0,2))),weights));
});
test('filtres Playwright ancrés sur le chemin exact',()=>{
 const [pattern]=filtersFor({files:['one.spec.js']});const r=new RegExp(pattern);
 assert.ok(r.test('/home/repo/tests/browser/one.spec.js'));
 assert.ok(!r.test('/home/repo/tests/browser/oneXspec.js'));assert.ok(!r.test('/home/repo/tests/browser/not-one.spec.js'));
});
test('les trois preuves valides couvrent toutes les identités',()=>{
 const p=plan(),r=verifyCoverage(p,items(p));assert.equal(r.total,18);assert.equal(r.shards.length,3);
});
test('lot absent, supplémentaire ou dupliqué est refusé',()=>{
 const p=plan();
 assert.throws(()=>verifyCoverage(p,items(p).slice(0,2)));
 assert.throws(()=>verifyCoverage(p,[...items(p),items(p)[0]]));
 const a=items(p);a[2]=a[1];assert.throws(()=>verifyCoverage(p,a));
});
test('répartition incorrecte à nombre de scénarios identique est refusée',()=>{
 const p=plan(),a=items(p);a[0].report.suites[0].specs[0].title='remplacement';
 assert.throws(()=>verifyCoverage(p,a),/identité/);
});
test('échec, skip, retry, worker incorrect ou durée invalide bloque un lot',()=>{
 for(const patch of [r=>r.suites[0].specs[0].tests[0].results[0].status='failed',r=>r.suites[0].specs[0].tests[0].results[0].status='skipped',r=>r.suites[0].specs[0].tests[0].results[0].retry=1,r=>r.config.workers=4,r=>r.suites[0].specs[0].tests[0].results[0].duration=-1]){
  const p=plan(),s=p.shards[0],r=fixture(s.files);patch(r);
  assert.throws(()=>verifyShard(r,s,1000));
 }
});
test('deux lots valides mais union incohérente refusée (empreinte globale)',()=>{
 const p=plan();p.inventorySha256='f'.repeat(64);assert.throws(()=>verifyCoverage(p,items(p)),/Union/);
});
test('provenance exacte, empreintes des rapports et statut du processus imposés',()=>{
 const p=plan(),s=p.shards[0],ctx={commit:'a'.repeat(40),runId:'12',attempt:'1'};
 const m={schema:1,...ctx,id:s.id,planSha256:createHash('sha256').update(JSON.stringify(p)).digest('hex'),exitCode:0,wallMs:200,jsonSha256:'j',blobSha256:'b'};
 assert.doesNotThrow(()=>verifyProvenance(m,ctx,p,s,'j','b'));
 for(const patch of [{attempt:'2'},{commit:'b'.repeat(40)},{runId:'13'},{id:2},{exitCode:1},{planSha256:'c'},{jsonSha256:'other'},{blobSha256:'other'},{wallMs:0}])
  assert.throws(()=>verifyProvenance({...m,...patch},ctx,p,s,'j','b'));
});
test('le rapport fusionné reproduit les identités, réussites et tentatives',()=>{
 const p=plan();assert.equal(verifyMerged(fixture(),p),18);
 for(const patch of [r=>r.suites.pop(),r=>r.suites.push(r.suites[0]),r=>r.stats.skipped=1,r=>r.suites[0].specs[0].tests[0].results[0].status='failed',r=>r.suites[0].specs[0].tests[0].results[0].retry=1]){
  const r=fixture();patch(r);assert.throws(()=>verifyMerged(r,p));
 }
});

test('simulation de deux slots : groupes complets et coût de nettoyage inclus',()=>{
 const f=(file,ms)=>({file,profiles:Object.fromEntries(projects.map(p=>[p,{blend:ms,recent:ms,reference:ms}]))});
 assert.equal(simulateShard([f('a.spec.js',1000),f('b.spec.js',2000)]),5000);
 assert.equal(simulateShard([f('a.spec.js',1000),f('b.spec.js',2000)].reverse()),5000);
 assert.equal(simulateShard([f('a.spec.js',1000)]),2000);
});
test('le coût de nettoyage est fixe par groupe et non multiplié par les nouveaux tests',()=>{
 const w={schema:2,files:names.map(n=>weight(n,1000, n==='one.spec.js'?30000:0))};
 const inv=inventory(fixture());
 const p=makePlan(inv,w);
 assert.equal(p.shards.reduce((n,s)=>n+s.estimatedMs,0),108000);
 const r=fixture();
 r.suites[0].specs.push({...r.suites[0].specs[0],title:'nouveau scénario',line:2});
 const q=makePlan(inventory(r),w);
 assert.equal(q.total,21);
 assert.equal(q.shards.reduce((n,s)=>n+s.estimatedMs,0),111000);
});
test('profil absent, référence nulle et coût négatif refusés avant la partition',()=>{
 for(const patch of [w=>delete w.files[0].profiles.desktop,w=>w.files[0].profiles.desktop.referenceMs=0,w=>w.files[0].profiles.desktop.afterMs=-1,w=>w.files[0].profiles.desktop.tests=0]){
  const w=structuredClone(weights);patch(w);
  assert.throws(()=>makePlan(inventory(fixture()),w),/Poids/);
 }
});
test('la recherche locale ne dégrade aucun critère prioritaire du modèle et conserve tous les fichiers',()=>{
 const f=(file,ms)=>({file,profiles:Object.fromEntries(projects.map(p=>[p,{blend:ms,recent:ms,reference:ms}]))});
 const initial=[[f('a.spec.js',8000),f('b.spec.js',6000)],[f('c.spec.js',1000),f('d.spec.js',1000)],[f('e.spec.js',1000),f('f.spec.js',1000)]];
 const next=improveShards(initial);
 const worst=ss=>Math.max(...ss.map(s=>simulateShard(s)));
 assert.ok(worst(next)<worst(initial));
 assert.deepEqual(next.flat().map(x=>x.file).sort(),initial.flat().map(x=>x.file).sort());
 assert.ok(next.every(s=>s.length>0));
 assert.deepEqual(next,improveShards(initial));
});
