import test from 'node:test';
import assert from 'node:assert/strict';
import {checkInventory,collectTests,inspectRun,compareRuns,suitesFor,markdownSummary} from '../scripts/benchmark-playwright-b6.mjs';

const crash='develop résilience : reprise après interruption Chromium après commit';
const skipAnnotation={type:'skip',description:'Injection CDP, spécifique à Chromium'};
const makeTest=(projectName,slot=0,skip=false)=>({
 projectName,expectedStatus:skip?'skipped':'passed',status:skip?'skipped':'expected',
 annotations:skip?[skipAnnotation]:[],results:[{status:skip?'skipped':'passed',retry:0,parallelIndex:slot,duration:20}]
});
function fixture(workers=1,project='chromium'){
 const skip=project!=='chromium',file='storage-resilience.spec.js';
 return {config:{workers},errors:[],stats:{expected:skip?2:3,skipped:skip?1:0,unexpected:0,flaky:0,duration:400},
  suites:[{title:file,specs:[
   {title:'isolation',file,line:2,column:1,tests:[makeTest(project,0)]},
   {title:'migration',file,line:5,column:1,tests:[makeTest(project,workers-1)]},
   {title:crash,file,line:8,column:1,tests:[makeTest(project,0,skip)]}
  ]}]};
}
const inspect=(report,inventory=checkInventory(fixture(),['chromium']),workers=report.config.workers,exitCode=0)=>inspectRun({report,inventory,workers,exitCode,wallMs:1000/workers});

test('les cibles gardent le périmètre et les projets officiels',()=>{
 assert.deepEqual(suitesFor('browser')[0].projects,['desktop','mobile','compact']);
 assert.deepEqual(suitesFor('webkit').map(x=>[x.name,x.config,x.projects]),[
  ['storage','playwright.cross.config.js',['webkit']],['production','playwright.production.config.js',['webkit']]
 ]);
 assert.throws(()=>suitesFor('invalid'));
});
test('les deux variantes complètes sont comparables',()=>{
 const one=inspect(fixture(1)),two=inspect(fixture(2));
 assert.equal(one.valid,true);assert.equal(two.valid,true);
 assert.deepEqual(two.slots,[0,1]);assert.equal(two.passed,3);
 assert.deepEqual(compareRuns(one,two),{oneMs:1000,twoMs:500,gainPct:50,speedup:2});
});
test('un ralentissement valide reste un résultat mesurable',()=>{
 const one=inspect(fixture(1)),two={...inspect(fixture(2)),wallMs:1500};
 assert.equal(compareRuns(one,two).gainPct,-50);
});
test('découverte sans test, projet divergent et identité en double sont refusés',()=>{
 assert.throws(()=>checkInventory(fixture(),['webkit']));
 assert.throws(()=>collectTests({suites:[],errors:[],stats:{}}));
 const report=fixture();report.suites[0].specs.push(report.suites[0].specs[0]);
 assert.throws(()=>collectTests(report));
});
test('un scénario absent ne peut pas produire un gain',()=>{
 const report=fixture(2);report.suites[0].specs.pop();report.stats.expected--;
 const run=inspect(report);
 assert.equal(run.valid,false);assert.equal(compareRuns(inspect(fixture()),run),null);
 assert.ok(run.errors.some(e=>e.startsWith('Test manquant')));
});
test('un scénario remplacé par un autre reste invalide à couverture numérique égale',()=>{
 const report=fixture(2);report.suites[0].specs[0].title='autre';
 assert.equal(inspect(report).valid,false);
});
test('les deux dérogations CDP natives historiques sont acceptées',()=>{
 for(const project of ['firefox','webkit']){
  const one=fixture(1,project),two=fixture(2,project),inventory=checkInventory(one,[project]);
  const a=inspect(one,inventory),b=inspect(two,inventory);
  assert.equal(a.valid,true);assert.equal(b.valid,true);
  assert.equal(a.skipped,1);assert.equal(a.passed,2);
  assert.equal(compareRuns(a,b).gainPct,50);
 }
});
test('un skip nouveau ou non documenté est refusé',()=>{
 const report=fixture(2);
 report.suites[0].specs[0].tests=[makeTest('chromium',0,true)];
 report.stats.expected--;report.stats.skipped++;
 assert.equal(inspect(report).valid,false);
 const firefox=fixture(2,'firefox');
 firefox.suites[0].specs[2].tests[0].annotations=[];
 assert.equal(inspect(firefox,checkInventory(fixture(1,'firefox'),['firefox'])).valid,false);
});
test('un test attendu en échec ne vaut pas un test vert',()=>{
 const report=fixture();const t=report.suites[0].specs[0].tests[0];
 t.expectedStatus='failed';t.results[0].status='failed';
 assert.equal(inspect(report).valid,false);
});
test('un retry, un flaky ou un statut interrompu sont refusés',()=>{
 const retry=fixture();retry.suites[0].specs[0].tests[0].results.push({status:'passed',retry:1,parallelIndex:0});
 assert.equal(inspect(retry).valid,false);
 const flaky=fixture();flaky.stats.flaky=1;
 assert.equal(inspect(flaky).valid,false);
 const interrupted=fixture();interrupted.suites[0].specs[0].tests[0].results[0].status='interrupted';
 assert.equal(inspect(interrupted).valid,false);
});
test('un résultat manquant, un code non nul ou une erreur globale invalident le benchmark',()=>{
 const report=fixture();const inv=checkInventory(report,['chromium']);
 assert.equal(inspectRun({report:null,inventory:inv,workers:1,exitCode:0,wallMs:100}).valid,false);
 assert.equal(inspect(report,inv,1,1).valid,false);
 report.errors.push({message:'erreur'});
 assert.equal(inspect(report,inv).valid,false);
});
test('la configuration et l’usage effectif des deux slots sont vérifiés',()=>{
 const report=fixture(2),inventory=checkInventory(fixture(),['chromium']);
 assert.equal(inspect(report,inventory,1).valid,false);
 report.suites[0].specs[1].tests[0].results[0].parallelIndex=0;
 assert.equal(inspect(report,inventory,2).valid,false);
});
test('les statistiques de couverture doivent correspondre aux résultats',()=>{
 const report=fixture();report.stats.expected=42;assert.equal(inspect(report).valid,false);
});
test('le rapport ne présente aucun gain global si une suite a échoué',()=>{
 const good=inspect(fixture()),bad={...good,valid:false,errors:['échec']};
 const report={target:'chromium',order:[1,2],environment:{parallelism:2},
  suites:[{name:'storage',runs:{1:good,2:bad},comparison:null}],total:null};
 const md=markdownSummary(report);assert.match(md,/Total non comparable/);assert.match(md,/ÉCHEC/);
});

import {aggregate,markdown} from '../scripts/benchmark-playwright-b6-summary.mjs';
function input(){const environment={commit:'sha',runId:'123',runAttempt:'1'};return {...environment,order:[2,3,4],summaries:['browser','chromium','firefox','webkit'].map(target=>({schema:2,target,environment,order:[2,3,4],valid:true,suites:suitesFor(target).map(s=>({...s,runs:Object.fromEntries([2,3,4].map(w=>[w,{valid:true,listed:4,reported:4,passed:4,skipped:0,failed:0,exitCode:0,slots:Array.from({length:w},(_,i)=>i),wallMs:1000/w}]))}))}))};}
test('trois variantes et quatre jobs complets',()=>{const r=aggregate(input());assert.equal(r.valid,true);assert.equal(r.jobs.length,4);assert.match(markdown(r),/50.0 %/);});
for(const mode of ['missing','duplicate','wrongCommit','missingWorker','wrongSlots','failed','zeroTime','wrongOrder'])test('refuse '+mode,()=>{const x=input(),r=x.summaries[0],a=r.suites[0];if(mode==='missing')x.summaries.pop();if(mode==='duplicate')x.summaries.push(r);if(mode==='wrongCommit')r.environment={...r.environment,commit:'other'};if(mode==='missingWorker')delete a.runs[4];if(mode==='wrongSlots')a.runs[4].slots=[0,1,2];if(mode==='failed')a.runs[3].failed=1;if(mode==='zeroTime')a.runs[4].wallMs=0;if(mode==='wrongOrder')r.order=[4,3,2];assert.equal(aggregate(x).valid,false);assert.equal(aggregate(x).criticalPath,null);});
test('quatre slots réellement utilisés',()=>{const r=fixture(4);r.suites[0].specs[1].tests[0].results[0].parallelIndex=1;r.suites[0].specs[2].tests[0].results[0].parallelIndex=2;r.suites[0].specs.push({title:'extra',file:'storage-resilience.spec.js',line:9,column:1,tests:[makeTest('chromium',3)]});r.stats.expected=4;const inv=checkInventory(r,['chromium']);assert.equal(inspect(r,inv,4).valid,true);r.suites[0].specs[3].tests[0].results[0].parallelIndex=2;assert.equal(inspect(r,inv,4).valid,false);});
test('production peut laisser un slot libre sans masquer les slots utilisés',()=>{const r=fixture(4);r.suites[0].specs[1].tests[0].results[0].parallelIndex=1;const inventory=checkInventory(r,['chromium']);assert.equal(inspectRun({report:r,inventory,workers:4,exitCode:0,wallMs:100,allowIdleSlots:true}).valid,true);assert.equal(inspect(r,inventory,4).valid,false);const x=input();x.summaries[1].suites[1].runs[4].slots=[0,1,2];assert.equal(aggregate(x).valid,true);x.summaries[1].suites[0].runs[4].slots=[0,1,2];assert.equal(aggregate(x).valid,false);});
