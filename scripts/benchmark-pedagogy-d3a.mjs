import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cpus,availableParallelism,platform,arch} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {languages,loadPilot,vocabularyActivities} from '../src/services/pedagogy.js';
import {routeCorrection} from '../src/services/correction-router.js';
import {gradeExam} from '../src/services/pilot-exam.js';
import {createExamChunkLoader} from '../src/services/exam-chunk-loader.js';
import {createDeferredOfficialGrader} from '../src/services/exam-grading-deferred.js';
import {createDeferredProofVerifier} from '../src/services/exam-proof-deferred.js';
import {replayExamCorrection,validAttemptShape} from '../src/services/exam-proof-rules.js';
import {examMetadataIds,examMetadata,metadataPrerequisitesMet} from '../src/services/exam-metadata.js';
import {registry} from '../src/services/module-registry.js';
import {accessible,completed,blockAccessible,blockCompleted} from '../src/services/pilot-progression-core.js';
import {pilotReader} from '../src/services/pilot-storage-core.js';
import {lessonBlocks,validEmphasis} from '../src/services/lesson-layout.js';
import {LESSON_EMPHASIS} from '../content/lesson-emphasis.js';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const modes=['fr-target','target-fr','mixed'];
const wrong='zzzzwrong';
const at='2025-01-01T00:00:00.000Z';

// Analyse les vrais modules, hors réseau ; chaque chargement parse et valide le JSON original.
export async function buildWorkloads(){
 const ids=languages.flatMap(lang=>registry.list(lang).map(e=>e.id));
 assert.equal(ids.length,20,'Le périmètre A1 de référence a changé : versionner le benchmark');
 const sources=new Map(ids.map(id=>{
  const e=registry.get(id),url=new URL('../content/'+e.language+'/'+e.level+'/module-'+String(e.number).padStart(2,'0')+'.json',import.meta.url);
  return [url.href,readFileSync(url,'utf8')];
 }));
 const fetcher=async url=>{
  assert(sources.has(url.href));
  return {ok:true,json:async()=>JSON.parse(sources.get(url.href))};
 };
 const readModules=()=>Promise.all(ids.map(id=>{const e=registry.get(id);return loadPilot(e.language,fetcher,e.level,e.number);}));
 const modules=await readModules();
 const load=createExamChunkLoader(),official=createDeferredOfficialGrader(),verify=createDeferredProofVerifier();
 assert.equal(examMetadataIds.length,24);
 const refs=await Promise.all(examMetadataIds.map(load));
 const rewardKeys=refs.map(m=>examMetadata(m.id).rewardKey);
 const cases=[];
 for(const m of modules){
  const activities=[...vocabularyActivities(m,'mixed'),...m.activities];
  for(const a of activities){
   if(a.kind==='open'){cases.push({m,a,response:a.reference});continue;}
   const correct=a.answers[0];
   cases.push({m,a,response:correct},{m,a,response:wrong},{m,a,response:''});
   if(a.answers.length>1)cases.push({m,a,response:a.answers.at(-1)});
   const unaccented=correct.normalize('NFD').replace(/[\u0300-\u036f]/gu,'').normalize('NFC');
   if(unaccented!==correct)cases.push({m,a,response:unaccented});
   // Ajoute les exemples de crédit partiel et les équivalences réellement déclarés.
   if(a.units)cases.push({m,a,response:a.units.map((u,i)=>i===0?u[0]:wrong).join('. ')});
   for(const group of a.correctionPolicy?.equivalences??[])for(const v of group)cases.push({m,a,response:v});
  }
 }
 const exams=[];
 for(const m of refs){
  const meta=examMetadata(m.id),earned=[...meta.requiredRewards];
  const responses=Object.fromEntries(m.exam.map(q=>[q.id,q.answers[0]]));
  const incorrect=Object.fromEntries(m.exam.map(q=>[q.id,wrong]));
  const mixed=Object.fromEntries(m.exam.map((q,i)=>[q.id,i%3===0?wrong:q.answers[0]]));
  const incomplete={...responses,[m.exam[0].id]:''};
  const {result,snapshot,reward}=await official(m.id,earned,q=>responses[q]);
  assert.equal(result.total,100);assert.equal(result.passed,true);assert.equal(reward,meta.rewardKey);
  const proof={at,total:result.total,passed:result.passed,scores:result.scores,proofVersion:1,referenceVersion:'v1',snapshot};
  assert(validAttemptShape(proof));assert(replayExamCorrection(m,proof));
  assert.equal(await verify(m.id,JSON.stringify(proof)),'verified');
  assert.equal(await verify(m.id,JSON.stringify({...proof,snapshot:proof.snapshot.slice(1)})),'invalid');
  assert.equal(await official(m.id,[],q=>responses[q])===null,earned.length>0);
  exams.push({m,earned,responses,incorrect,mixed,incomplete,proof,serialized:JSON.stringify(proof)});
 }
 const progression=[[],rewardKeys.slice(0,5),rewardKeys].map(earned=>{
  const state={schema:1,answers:{},earned};
  return {store:pilotReader(()=>state),earned};
 });
 const lessons=modules.flatMap(m=>m.lessons.map((lesson,i)=>({lesson,marks:LESSON_EMPHASIS[m.id+':'+i]??[]})));
 const jobs=[
  {id:'module-load-validate',units:modules.length,unit:'modules',iterations:5,run:readModules},
  {id:'vocabulary-generation',units:modules.length*modes.length,unit:'ensembles vocabulaire',iterations:25,run:()=>modules.flatMap(m=>modes.map(mode=>vocabularyActivities(m,mode)))},
  {id:'practice-correction',units:cases.length,unit:'réponses',iterations:4,run:()=>cases.map(({m,a,response})=>routeCorrection(a,response,m))},
  {id:'exam-grading',units:exams.length*4,unit:'examens',iterations:5,run:()=>exams.flatMap(({m,responses,incorrect,mixed,incomplete})=>[responses,incorrect,mixed,incomplete].map(r=>gradeExam(m.exam,r,m)))},
  {id:'official-grading-warm',units:exams.length,unit:'examens',iterations:8,run:()=>Promise.all(exams.map(({m,earned,responses})=>official(m.id,earned,q=>responses[q])))},
  {id:'proof-replay',units:exams.length,unit:'preuves',iterations:8,run:()=>exams.map(({m,proof})=>replayExamCorrection(m,proof))},
  {id:'proof-verification-warm',units:exams.length,unit:'preuves',iterations:8,run:()=>Promise.all(exams.map(({m,serialized})=>verify(m.id,serialized)))},
  {id:'progression-navigation',units:progression.length*(ids.length*2+languages.length*2+exams.length),unit:'contrôles',iterations:100,run:()=>progression.map(({store,earned})=>[...ids.flatMap(id=>[accessible(store,id),completed(store,id)]),...languages.flatMap(lang=>[blockAccessible(store,lang),blockCompleted(store,lang)]),...refs.map(m=>metadataPrerequisitesMet(m.id,new Set(earned)))])},
  {id:'lesson-text-preparation',units:lessons.length,unit:'leçons',iterations:30,run:()=>lessons.map(({lesson,marks})=>lessonBlocks(lesson).map((b,i)=>({kind:b.kind,label:b.label,text:b.text,marks:validEmphasis(b.label?b.text.slice(b.label.length).replace(/^\s*:\s*/,''):b.text,marks.filter(m=>m.block===i))})))}
 ];
 // Garantit que le corpus traverse bien les cas métier critiques, avant les mesures.
 const corrections=jobs[2].run(),statuses=[...new Set(corrections.map(r=>r.status))].sort();
 for(const s of ['correct','incorrect','empty','manual','partial','accent'])assert(statuses.includes(s),s);
 for(const {m,incorrect,incomplete} of exams){assert.equal(gradeExam(m.exam,incorrect,m).passed,false);assert.equal(gradeExam(m.exam,incomplete,m).status,'incomplete');}
 assert.equal(blockAccessible(progression[0].store,languages[0]),false);
 assert.equal(blockAccessible(progression[2].store,languages[0]),true);
 assert.equal(accessible(progression[0].store,ids[1]),false);
 assert.equal(accessible(progression[2].store,ids[1]),true);
 return {jobs,corpus:{modules:ids,exams:examMetadataIds,lessons:lessons.length,practiceCases:cases.length,statuses,officialQuestions:refs.reduce((n,m)=>n+m.exam.length,0),inputSha256:digest({modules,refs,cases:cases.map(({m,a,response})=>[m.id,a,response]),marks:LESSON_EMPHASIS})}};
}

// Mesure le lot entier ; les empreintes des résultats et les assertions restent hors chronométrage.
export async function measure(job,samples=7,iterations=job.iterations){
 assert(Number.isInteger(samples)&&samples>=1);assert(Number.isInteger(iterations)&&iterations>=1);
 const expected=digest(await job.run());
 const warm=await job.run();assert.equal(digest(warm),expected,job.id);
 const values=[];
 for(let sample=0;sample<samples;sample++){
  let last;const start=performance.now();
  for(let i=0;i<iterations;i++)last=await job.run();
  const elapsed=(performance.now()-start)/iterations;
  assert(Number.isFinite(elapsed)&&elapsed>=0);
  assert.equal(digest(last),expected,'Résultat divergent : '+job.id);
  values.push(elapsed);
 }
 const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
 return {id:job.id,units:job.units,unit:job.unit,iterations,samplesMs:values,minMs:sorted[0],medianMs:sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2,maxMs:sorted.at(-1),resultSha256:expected};
}

export async function runBenchmark(out){
 assert(out&&!existsSync(out),'Indiquer un dossier de sortie neuf');
 const {jobs,corpus}=await buildWorkloads(),rows=[];
 for(const job of jobs){const row=await measure(job);rows.push(row);console.log(job.id,row.medianMs.toFixed(3)+' ms/lot');}
 const report={schema:1,stage:'V083-D3A',environment:{node:process.version,v8:process.versions.v8,os:platform(),arch:arch(),cpu:cpus()[0]?.model,parallelism:availableParallelism(),commit:process.env.GITHUB_SHA??null},corpus,rows};
 mkdirSync(out,{recursive:true});
 writeFileSync(join(out,'pedagogy-report.json'),JSON.stringify(report,null,2)+'\n');
 writeFileSync(join(out,'pedagogy-summary.tsv'),['scenario\tunits\tunit\titerations_per_sample\tsamples\tmin_ms\tmedian_ms\tmax_ms\tresult_sha256',...rows.map(r=>[r.id,r.units,r.unit,r.iterations,r.samplesMs.length,r.minMs.toFixed(3),r.medianMs.toFixed(3),r.maxMs.toFixed(3),r.resultSha256].join('\t'))].join('\n')+'\n');
 return report;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(!process.argv[2])throw Error('Usage : node scripts/benchmark-pedagogy-d3a.mjs <dossier neuf>');
 await runBenchmark(resolve(process.argv[2]));
}
