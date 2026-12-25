import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInventory} from '../scripts/benchmark-playwright-b6.mjs';
import {digestInventory,inspectJobs,inspectSuite,aggregate,markdown,baseline} from '../scripts/profile-ci-c1.mjs';

const meta={commit:'a'.repeat(40),runId:'12',runAttempt:'1'};
const stepNames={
 checks:['Tests Node','Runtime exams','Volume','Isolation serveur','Isolation workers'],
 browser:['Installation npm','Installation navigateur','Tests Browser','Rapports habituels','Export JSON diagnostic'],
 ...Object.fromEntries(['chromium','firefox','webkit'].map(e=>['storage-cross-browser ('+e+')',['Installation npm','Installation navigateur','Tests stockage','Tests production','Rapports habituels','Export JSON diagnostic']])),
 'production-package':['Construire et vérifier les deux images statiques','Recette publication V0.82 épinglée','Export image candidate diagnostic','Export image rollback diagnostic'],
};
const iso=n=>new Date(Date.UTC(2026,11,26)+n*1000).toISOString();
function job(name,start,end){
 return {name,head_sha:meta.commit,run_id:12,run_attempt:1,status:'completed',conclusion:'success',started_at:iso(start),completed_at:iso(end),
  steps:stepNames[name].map((name,i)=>({name,status:'completed',conclusion:'success',started_at:iso(start+i),completed_at:iso(start+i+1)}))};
}
function payload(){
 const jobs=[job('checks',0,70),job('browser',73,420),job('storage-cross-browser (chromium)',72,130),job('storage-cross-browser (firefox)',72,140),job('storage-cross-browser (webkit)',72,150),job('production-package',425,437)];
 return {total_count:jobs.length,jobs};
}
function fixture(){
 const file='storage-resilience.spec.js',p='chromium';
 const spec=(title,line,slot,duration)=>({title,file,line,column:1,tests:[{projectName:p,expectedStatus:'passed',status:'expected',annotations:[],results:[{status:'passed',retry:0,parallelIndex:slot,duration}]}]});
 return {config:{workers:2},errors:[],stats:{expected:2,skipped:0,unexpected:0,flaky:0,duration:900},suites:[{title:file,specs:[spec('lent',1,0,800),spec('rapide',2,1,300)]}]};
}
const expected=r=>[2,digestInventory(checkInventory(r,['chromium']))];
test('six jobs et chemin critique calculés avec intervalles séparés',()=>{
 const r=inspectJobs(payload(),meta);
 assert.equal(r.jobs.length,6);assert.equal(r.critical.blockingJob,'browser');
 assert.equal(r.critical.spanMs,437000);assert.equal(r.critical.activeMs,429000);
 assert.equal(r.critical.gapAfterChecksMs,3000);assert.equal(r.critical.gapBeforePackageMs,5000);
});
test('job finissant en dernier même si un autre job est plus long',()=>{
 const p=payload();p.jobs[4]=job('storage-cross-browser (webkit)',400,423);
 assert.equal(inspectJobs(p,meta).critical.blockingJob,'storage-cross-browser (webkit)');
});
test('job manquant, dupliqué, échec ou autre tentative refusés',()=>{
 for(const change of [p=>p.jobs.pop(),p=>p.jobs.push(p.jobs[0]),p=>p.jobs[1].conclusion='failure',p=>p.jobs[1].run_attempt=2,p=>p.jobs[1].head_sha='b']){
  const p=payload();change(p);p.total_count=p.jobs.length;assert.throws(()=>inspectJobs(p,meta));
 }
});
test('étape requise absente, ignorée ou dupliquée refusée',()=>{
 for(const change of [p=>p.jobs[1].steps.pop(),p=>p.jobs[1].steps[0].conclusion='skipped',p=>p.jobs[1].steps.push(p.jobs[1].steps[0])]){
  const p=payload();change(p);assert.throws(()=>inspectJobs(p,meta));
 }
});
test('horodatages incohérents et dépendances violées refusés',()=>{
 const a=payload();a.jobs[1].started_at=iso(69);assert.throws(()=>inspectJobs(a,meta));
 const b=payload();b.jobs[0].steps[0].completed_at='inconnu';assert.throws(()=>inspectJobs(b,meta));
});
test('profil des tests trié et total cumulé distinct du temps réel',()=>{
 const r=fixture(),x=inspectSuite('storage-chromium',r,1000,expected(r));
 assert.equal(x.passed,2);assert.equal(x.tests[0].title,'lent');assert.equal(x.sumTestMs,1100);
 assert.equal(x.files[0].ms,1100);assert.equal(x.wallMs,1000);
});
test('changement de scénario à couverture numérique égale refusé',()=>{
 const r=fixture(),e=expected(r);r.suites[0].specs[1].title='remplacement';assert.throws(()=>inspectSuite('storage-chromium',r,1000,e),/Inventaire/);
});
test('workers, retries, skips inattendus et durées invalides refusés',()=>{
 for(const change of [r=>r.config.workers=4,r=>r.suites[0].specs[0].tests[0].results[0].retry=1,r=>r.suites[0].specs[0].tests[0].results[0].status='skipped',r=>r.suites[0].specs[0].tests[0].results[0].duration=-1]){
  const r=fixture(),e=expected(r);change(r);assert.throws(()=>inspectSuite('storage-chromium',r,1000,e));
 }
});
test('absence de rapport ne devient pas un résultat valide',()=>{
 const r=aggregate({payload:payload(),reports:{},...meta});assert.equal(r.valid,false);assert.equal(r.errors.length,7);
 assert.match(markdown(r),/Profil incomplet/);
});
test('inventaire épinglé à sept suites et 279 tests',()=>{
 assert.equal(Object.keys(baseline).length,7);
 assert.equal(Object.values(baseline).reduce((n,[v])=>n+v,0),279);
});
