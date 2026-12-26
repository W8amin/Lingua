import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,statSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {checkInventory,inspectRun} from './benchmark-playwright-b6.mjs';
import {digestInventory} from './profile-ci-c1.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const cli=resolve(root,'node_modules/@playwright/test/cli.js');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const hash=b=>createHash('sha256').update(b).digest('hex');
const hashFile=p=>hash(readFileSync(p));
const compare=(a,b)=>a<b?-1:a>b?1:0;
const projects=['desktop','mobile','compact'];
export const SHARDS=3,WORKERS=2;
const check=(condition,message)=>{if(!condition)throw Error(message);};
function fileOK(f){return typeof f==='string'&&f.endsWith('.spec.js')&&f.split('/').every(x=>/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(x));}
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

// Une simulation indicative : groupes fichier/profil dans l'ordre de découverte
// habituel, deux slots, affectation au premier libre. Aucun changement de
// l'ordonnanceur Playwright ; les délais de nettoyage sont des hypothèses.
export function simulateShard(files,scenario='blend'){
 const slots=Array(WORKERS).fill(0);
 const ordered=[...files].sort((a,b)=>compare(a.file,b.file));
 for(const project of projects)for(const f of ordered){
  if(!f.profiles[project])continue;
  const cost=f.profiles[project];
  const i=slots.indexOf(Math.min(...slots));
  slots[i]+=cost[scenario];
 }
 return Math.max(...slots);
}
const scenarios=['blend','recent','reference'];
const complete=files=>projects.every(p=>files.some(f=>f.profiles[p]));
const score=shards=>{
 const walls=scenarios.map(k=>shards.map(s=>simulateShard(s,k)));
 return [Math.max(...walls.flat()),Math.max(...walls[0]),walls[0].reduce((a,b)=>a+b,0)];
};
const better=(a,b)=>{for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]<b[i];}return false;};

// Recherche locale bornée et déterministe : déplacements et échanges de fichiers
// entiers. Ne retient que des améliorations du modèle multi-scénarios.
export function improveShards(initial){
 let shards=initial.map(s=>[...s]);
 for(let step=0;step<8;step++){
  let best=score(shards),next=null;
  const consider=candidate=>{
   if(candidate.some(s=>!complete(s)))return;
   const value=score(candidate);
   if(better(value,best)){best=value;next=candidate;}
  };
  const ordered=shards.map(s=>[...s].sort((a,b)=>compare(a.file,b.file)));
  for(let i=0;i<SHARDS;i++)for(let j=i+1;j<SHARDS;j++){
   for(const a of ordered[i])for(const b of ordered[j]){
    const c=shards.map(s=>[...s]);
    c[i]=c[i].filter(f=>f!==a).concat(b);c[j]=c[j].filter(f=>f!==b).concat(a);
    consider(c);
   }
   for(const [from,to] of [[i,j],[j,i]])for(const f of ordered[from]){
    if(shards[from].length<=1)continue;
    const c=shards.map(s=>[...s]);
    c[from]=c[from].filter(x=>x!==f);c[to].push(f);
    consider(c);
   }
  }
  if(!next)break;
  shards=next;
 }
 return shards;
}

// Pondération C.3.C : 75 % du profil récent, 25 % de C.1, et un coût fixe
// par groupe connu pour le nettoyage hors durée du test. Teste également les
// deux profils séparés (C.1 ramené au volume temporel récent).
// Les nouveaux scénarios utilisent la moyenne de leur profil ; le coût fixe
// s'applique une seule fois par groupe, indépendamment du nombre de tests.
export function makePlan(inventory,weights){
 check(weights?.schema===2&&Array.isArray(weights.files)&&weights.files.length>0,'Historique de durées invalide');
 const byFile=new Map(),totals=Object.fromEntries(projects.map(p=>[p,{tests:0,ms:0,referenceMs:0}]));
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 for(const f of weights.files){
  check(fileOK(f.file)&&!byFile.has(f.file)&&f.profiles&&Object.keys(f.profiles).length===projects.length,'Poids de fichier invalide ou dupliqué');
  for(const p of projects){
   const w=f.profiles[p];
   check(w&&positive(w.tests)&&positive(w.ms)&&positive(w.referenceMs)&&Number.isSafeInteger(w.afterMs)&&w.afterMs>=0,'Poids de profil invalide : '+f.file+' / '+p);
   for(const k of ['tests','ms','referenceMs'])totals[p][k]+=w[k];
  }
  byFile.set(f.file,f.profiles);
 }
 const sum=k=>projects.reduce((n,p)=>n+totals[p][k],0);
 const scale=sum('ms')/sum('referenceMs');
 const groups=new Map();
 for(const [id,{spec,test}] of inventory){
  check(fileOK(spec.file)&&projects.includes(test.projectName),'Nom de fichier ou profil de test non autorisé : '+spec.file);
  const g=groups.get(spec.file)??{ids:[],counts:{}};
  g.ids.push(id);g.counts[test.projectName]=(g.counts[test.projectName]??0)+1;groups.set(spec.file,g);
 }
 check(groups.size>=SHARDS,'Pas assez de fichiers pour trois lots');
 const files=[...groups].map(([file,g])=>{
  const profiles={};
  for(const p of projects){
   const count=g.counts[p]??0;if(!count)continue;
   const w=byFile.get(file)?.[p]??{...totals[p],afterMs:0};
   const recent=count*w.ms/w.tests,ref=count*w.referenceMs/w.tests;
   profiles[p]={
    blend:Math.max(1,Math.round(.75*recent+.25*ref))+w.afterMs,
    recent:Math.max(1,Math.round(recent))+w.afterMs,
    reference:Math.max(1,Math.round(ref*scale))+w.afterMs
   };
  }
  return {file,ids:g.ids.sort(compare),profiles,ms:Object.values(profiles).reduce((n,p)=>n+p.blend,0)};
 }).sort((a,b)=>b.ms-a.ms||compare(a.file,b.file));
 const seeds=Array.from({length:SHARDS},(_,i)=>({id:i,files:[],ms:0}));
 for(const f of files){
  const s=[...seeds].sort((a,b)=>a.ms-b.ms||a.id-b.id)[0];
  s.files.push(f);s.ms+=f.ms;
 }
 const shards=improveShards(seeds.map(s=>s.files));
 check(shards.every(complete),'Un lot ne couvre pas les trois profils');
 return {schema:1,workers:WORKERS,total:inventory.size,inventorySha256:digestInventory(inventory),
  shards:shards.map((s,i)=>{
   const ids=s.flatMap(f=>f.ids).sort(compare);
   return {id:i+1,files:s.map(f=>f.file).sort(compare),count:ids.length,estimatedMs:s.reduce((n,f)=>n+f.ms,0),
    simulatedMs:simulateShard(s),modeledMaxMs:Math.max(...scenarios.map(k=>simulateShard(s,k))),
    inventorySha256:hash(JSON.stringify(ids))};
  })};
}
export function filtersFor(shard){return shard.files.map(f=>'[\\\\/]tests[\\\\/]browser[\\\\/]'+escapeRegex(f).replaceAll('/','[\\\\/]')+'$');}
const planHash=p=>hash(JSON.stringify(p));

export function verifyShard(report,shard,wallMs){
 const inv=checkInventory(report,projects);
 check(inv.size===shard.count&&digestInventory(inv)===shard.inventorySha256,'Lot '+shard.id+' : identité ou nombre de tests divergent');
 const run=inspectRun({report,inventory:inv,workers:WORKERS,exitCode:0,wallMs});
 check(run.valid&&run.passed===shard.count&&run.skipped===0,'Lot '+shard.id+' invalide : '+run.errors.join('; '));
 for(const {test} of inv.values())check(Number.isFinite(test.results[0].duration)&&test.results[0].duration>=0,'Durée de test invalide');
 return {inv,run};
}

// La provenance et les empreintes des deux rapports lient chaque preuve à la même
// tentative et au plan redécouvert par le job d'agrégation.
export function verifyProvenance(meta,context,plan,shard,jsonHash,blobHash){
 check(meta?.schema===1&&meta.id===shard.id&&meta.commit===context.commit&&meta.runId===context.runId&&meta.attempt===context.attempt&&meta.planSha256===planHash(plan)&&meta.exitCode===0,'Provenance invalide pour le lot '+shard.id);
 check(meta.jsonSha256===jsonHash&&meta.blobSha256===blobHash,'Rapport altéré pour le lot '+shard.id);
 check(Number.isFinite(meta.wallMs)&&meta.wallMs>0,'Durée réelle invalide');
}
export function verifyCoverage(plan,items){
 check(items.length===SHARDS,'Nombre de lots inattendu');
 const union=new Map(),seen=new Set(),results=[];
 for(const item of items){
  const s=plan.shards.find(s=>s.id===item.id);
  check(s&&!seen.has(s.id),'Lot absent ou dupliqué');seen.add(s.id);
  const {inv,run}=verifyShard(item.report,s,item.wallMs);
  for(const [id,entry] of inv){check(!union.has(id),'Scénario présent dans deux lots : '+id);union.set(id,entry);}
  results.push({id:s.id,files:s.files,count:s.count,estimatedMs:s.estimatedMs,simulatedMs:s.simulatedMs,modeledMaxMs:s.modeledMaxMs,wallMs:run.wallMs,playwrightMs:run.playwrightMs,slots:run.slots,passed:run.passed});
 }
 check(union.size===plan.total&&digestInventory(union)===plan.inventorySha256,'Union des lots différente de la découverte complète');
 return {schema:1,total:union.size,inventorySha256:plan.inventorySha256,shards:results.sort((a,b)=>a.id-b.id)};
}

// Le merge blob lui-même doit reproduire tous les résultats ; ses indices workers sont
// propres au merge et ne remplacent pas le contrôle par runner ci-dessus.
export function verifyMerged(report,plan){
 const inv=checkInventory(report,projects);
 check(inv.size===plan.total&&digestInventory(inv)===plan.inventorySha256,'Rapport fusionné : couverture divergente');
 check(report.stats.expected===plan.total&&report.stats.skipped===0&&report.stats.unexpected===0&&report.stats.flaky===0,'Rapport fusionné : statistiques divergentes');
 for(const {test} of inv.values()){
  const a=test.results??[];
  check(test.expectedStatus==='passed'&&test.status==='expected'&&a.length===1&&a[0].status==='passed'&&a[0].retry===0,'Rapport fusionné : résultat inattendu');
 }
 return inv.size;
}
function context(){
 const {GITHUB_SHA:commit,GITHUB_RUN_ID:runId,GITHUB_RUN_ATTEMPT:attempt}=process.env;
 check(/^[a-f0-9]{40}$/.test(commit??'')&&/^\d+$/.test(runId??'')&&/^\d+$/.test(attempt??''),'Provenance GitHub manquante');
 return {commit,runId,attempt};
}
function execute(args,env){
 const p=spawnSync(process.execPath,[cli,...args],{cwd:root,env:{...process.env,...env},stdio:'inherit'});
 if(p.error)throw p.error;
 return p.status??1;
}
function discover(directory){
 mkdirSync(directory,{recursive:true});
 const file=resolve(directory,'inventory.json');
 const status=execute(['test','--list','--reporter=json','--workers=2','--forbid-only'],{PLAYWRIGHT_JSON_OUTPUT_FILE:file});
 check(status===0,'Découverte complète en échec');
 const report=read(file);
 check(report.config.workers===WORKERS,'Découverte : workers divergents');
 return makePlan(checkInventory(report,projects),read(resolve(root,'scripts/browser-shard-weights.json')));
}
function main(){
 const [mode,arg,out,extra]=process.argv.slice(2);
 if(mode==='run'){
  const ctx=context(),id=Number(arg),directory=resolve(out??'');
  check(out&&/^[123]$/.test(arg??''),'Lot invalide');
  const plan=discover(resolve(directory,'discovery')),shard=plan.shards[id-1];
  const json=resolve(directory,'report.json'),blob=resolve(directory,'report-'+id+'.zip');
  console.log('Lot '+id+' / 3 : '+shard.count+' tests, '+shard.files.length+' fichiers, '+shard.estimatedMs+' ms de charge estimée ; simulation '+shard.simulatedMs+' ms');
  const start=performance.now();
  const exitCode=execute(['test','--workers=2','--forbid-only','--reporter=list,blob,json',...filtersFor(shard)],{PLAYWRIGHT_JSON_OUTPUT_FILE:json,PLAYWRIGHT_BLOB_OUTPUT_FILE:blob});
  const wallMs=performance.now()-start;
  if(exitCode!==0)return exitCode;
  verifyShard(read(json),shard,wallMs);
  check(statSync(blob).size>0,'Blob absent ou vide');
  write(resolve(directory,'provenance.json'),{schema:1,...ctx,id,planSha256:planHash(plan),exitCode,wallMs,jsonSha256:hashFile(json),blobSha256:hashFile(blob)});
  return 0;
 }
 if(mode==='prepare'){
  check(arg&&out,'Répertoires de rapports manquants');
  const ctx=context(),input=resolve(arg),directory=resolve(out),plan=discover(resolve(directory,'discovery'));
  const expected=plan.shards.map(s=>'browser-shard-'+s.id+'-attempt-'+ctx.attempt).sort(compare);
  check(JSON.stringify(readdirSync(input).sort(compare))===JSON.stringify(expected),'Artefacts de la tentative manquants ou supplémentaires : relancer tous les jobs');
  const items=[];
  for(const s of plan.shards){
   const d=resolve(input,'browser-shard-'+s.id+'-attempt-'+ctx.attempt),json=resolve(d,'report.json'),blob=resolve(d,'report-'+s.id+'.zip');
   const meta=read(resolve(d,'provenance.json'));
   verifyProvenance(meta,ctx,plan,s,hashFile(json),hashFile(blob));
   check(statSync(blob).size>0,'Blob vide');
   items.push({id:s.id,report:read(json),wallMs:meta.wallMs});
  }
  const coverage=verifyCoverage(plan,items),mergeDir=resolve(directory,'blobs');
  mkdirSync(mergeDir,{recursive:true});
  for(const s of plan.shards)copyFileSync(resolve(input,'browser-shard-'+s.id+'-attempt-'+ctx.attempt,'report-'+s.id+'.zip'),resolve(mergeDir,'report-'+s.id+'.zip'));
  write(resolve(directory,'plan.json'),plan);
  write(resolve(directory,'coverage.json'),{...ctx,...coverage});
  console.log('Couverture complète vérifiée : '+coverage.total+' tests');
  return 0;
 }
 if(mode==='finalize'){
  check(arg&&out&&extra,'Rapport fusionné ou preuve absente');
  const ctx=context(),directory=resolve(arg),plan=read(resolve(directory,'plan.json')),coverage=read(resolve(directory,'coverage.json'));
  check(coverage.commit===ctx.commit&&coverage.runId===ctx.runId&&coverage.attempt===ctx.attempt&&coverage.total===plan.total&&coverage.inventorySha256===plan.inventorySha256,'Preuve de couverture incohérente');
  const count=verifyMerged(read(out),plan);
  check(statSync(resolve(extra,'index.html')).size>0,'HTML fusionné absent');
  copyFileSync(resolve(directory,'coverage.json'),resolve(extra,'coverage.json'));
  console.log('Rapport fusionné vérifié : '+count+' tests réussis, aucun doublon ni omission.');
  return 0;
 }
 throw Error('Mode attendu : run, prepare ou finalize');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{process.exitCode=main();}catch(e){console.error(e.message);process.exitCode=1;}}
