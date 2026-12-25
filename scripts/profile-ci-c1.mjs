import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {checkInventory,inspectRun} from './benchmark-playwright-b6.mjs';

// Empreintes des sept inventaires B.8 : même couverture, pas seulement même nombre de tests.
export const baseline={
 browser:[210,'dbcabd6120b37d88a59e055b9be481c458f8ca36c2f0b2c75b70228e3532dc87'],
 'storage-chromium':[19,'c4d1e904b3b75bebeb6cbeb45fa68f06f13c9c91661786a52e4ccb15af7f7583'],
 'production-chromium':[4,'229a35f8e8e4b008a8c24f7c73b574a71b6c0a511b517e9922aa57d0d7bde8b5'],
 'storage-firefox':[19,'a74568a3bef6ceb2e8a3ca5fca1cbd755cdbd6350ae805167f70b988fa3f81fe'],
 'production-firefox':[4,'ad5a31df3f435ec996d12597a291ca10e43f217a18580382c6a6428b5fd7cd0d'],
 'storage-webkit':[19,'06d80904300026ba638229b7c44fed2b9dcacc357631b8e06706628af0ed9d76'],
 'production-webkit':[4,'6a2adeed78c9e8e9263460b71f836b58abfaa81ebb4d2ac2e35d542bd672424a'],
};
const engines=['chromium','firefox','webkit'];
const matrixJob=engine=>'storage-cross-browser ('+engine+')';
const parallel=['browser',...engines.map(matrixJob)];
const expectedSteps={
 checks:['Tests Node','Runtime exams','Volume','Isolation serveur','Isolation workers'],
 browser:['Installation npm','Installation navigateur','Tests Browser','Rapports habituels','Export JSON diagnostic'],
 ...Object.fromEntries(engines.map(e=>[matrixJob(e),['Installation npm','Installation navigateur','Tests stockage','Tests production','Rapports habituels','Export JSON diagnostic']])),
 'production-package':['Construire et vérifier les deux images statiques','Recette publication V0.82 épinglée','Export image candidate diagnostic','Export image rollback diagnostic'],
};
const stamp=s=>{
 if(typeof s!=='string'||!Number.isFinite(Date.parse(s)))throw Error('Horodatage invalide');
 return Date.parse(s);
};
function span(start,end){
 const a=stamp(start),b=stamp(end);
 if(b<a)throw Error('Durée négative');
 return {start:a,end:b,ms:b-a};
}
export function digestInventory(inventory){
 return createHash('sha256').update(JSON.stringify([...inventory.keys()].sort())).digest('hex');
}
function suiteInfo(name){
 if(name==='browser')return {job:'browser',step:'Tests Browser',projects:['desktop','mobile','compact'],target:'browser'};
 const [kind,engine]=name.split('-');
 if(!['storage','production'].includes(kind)||!engines.includes(engine))throw Error('Suite inconnue : '+name);
 return {job:matrixJob(engine),step:kind==='storage'?'Tests stockage':'Tests production',projects:[engine],target:engine};
}

// La provenance est limitée à une tentative GitHub ; les étapes non exécutées ne deviennent jamais des zéros valides.
export function inspectJobs(payload,{commit,runId,runAttempt}){
 if(!Array.isArray(payload?.jobs)||payload.total_count!==payload.jobs.length)throw Error('Liste jobs incomplète');
 const jobs=[];
 for(const [name,required] of Object.entries(expectedSteps)){
  const matches=payload.jobs.filter(j=>j.name===name),j=matches[0];
  if(matches.length!==1||j.status!=='completed'||j.conclusion!=='success'||j.head_sha!==commit||String(j.run_id)!==String(runId)||(j.run_attempt!=null&&String(j.run_attempt)!==String(runAttempt)))throw Error('Job absent, incomplet ou de provenance divergente : '+name);
  const timing=span(j.started_at,j.completed_at);
  if(!Array.isArray(j.steps))throw Error('Étapes absentes : '+name);
  const steps=j.steps.map(s=>{
   if(s.status!=='completed'||s.conclusion!=='success')return {name:s.name,status:s.conclusion??s.status,ms:null};
   const t=span(s.started_at,s.completed_at);
   if(t.start<timing.start||t.end>timing.end)throw Error('Étape hors job : '+s.name);
   return {name:s.name,status:'success',...t};
  });
  for(const key of required){
   const found=steps.filter(s=>s.name===key);
   if(found.length!==1||found[0].status!=='success')throw Error('Étape requise absente ou non réussie : '+name+' / '+key);
  }
  jobs.push({name,...timing,steps});
 }
 const byName=Object.fromEntries(jobs.map(j=>[j.name,j]));
 const checks=byName.checks,pkg=byName['production-package'];
 const blocking=parallel.map(n=>byName[n]).reduce((a,b)=>a.end>=b.end?a:b);
 if(parallel.some(n=>byName[n].start<checks.end)||pkg.start<blocking.end)throw Error('Dépendances temporelles incohérentes');
 return {jobs,critical:{blockingJob:blocking.name,checksMs:checks.ms,blockingMs:blocking.ms,packageMs:pkg.ms,
  gapAfterChecksMs:blocking.start-checks.end,gapBeforePackageMs:pkg.start-blocking.end,
  spanMs:pkg.end-checks.start,activeMs:checks.ms+blocking.ms+pkg.ms}};
}

// Réutilise les règles B.6 sur résultat, skips CDP, retries et slots effectifs.
export function inspectSuite(name,report,wallMs,expected=baseline[name]){
 const {projects}=suiteInfo(name),inventory=checkInventory(report,projects);
 if(!expected||inventory.size!==expected[0]||digestInventory(inventory)!==expected[1])throw Error('Inventaire B.8 divergent : '+name);
 const run=inspectRun({report,inventory,workers:2,exitCode:0,wallMs});
 if(!run.valid)throw Error(name+' : '+run.errors.join('; '));
 const tests=[];
 for(const [id,{test,spec}] of inventory){
  const attempt=test.results[0];
  if(attempt.status==='skipped')continue;
  if(!Number.isFinite(attempt.duration)||attempt.duration<0)throw Error('Durée de test invalide : '+id);
  tests.push({id,project:test.projectName,file:spec.file,title:spec.title,ms:attempt.duration,slot:attempt.parallelIndex});
 }
 tests.sort((a,b)=>b.ms-a.ms||a.id.localeCompare(b.id));
 const files=new Map();
 for(const t of tests){
  const f=files.get(t.file)??{file:t.file,tests:0,ms:0}; f.tests++; f.ms+=t.ms; files.set(t.file,f);
 }
 return {name,...run,tests,files:[...files.values()].sort((a,b)=>b.ms-a.ms),sumTestMs:tests.reduce((n,t)=>n+t.ms,0)};
}
export function aggregate({payload,reports,commit,runId,runAttempt}){
 const result={schema:1,commit,runId,runAttempt,valid:false,errors:[],jobs:[],critical:null,suites:[]};
 try{Object.assign(result,inspectJobs(payload,{commit,runId,runAttempt}));}catch(e){result.errors.push(e.message);}
 for(const name of Object.keys(baseline)){
  try{
   const {job,step}=suiteInfo(name);
   const elapsed=result.jobs.find(j=>j.name===job)?.steps.find(s=>s.name===step)?.ms;
   result.suites.push(inspectSuite(name,reports[name],elapsed));
  }catch(e){result.errors.push(name+': '+e.message);}
 }
 result.valid=result.errors.length===0&&result.suites.length===7;
 return result;
}
const sec=ms=>Number.isFinite(ms)?(ms/1000).toFixed(2)+' s':'—';
const clean=s=>String(s).replace(/[\r\n|]/g,' ');
export function markdown(r){
 const lines=['# V0.83.C.1 — Profil CI','','Commit : '+r.commit+' | Run : '+r.runId+' | Tentative : '+r.runAttempt,'',r.valid?'**Profil complet et valide**':'**Profil incomplet : aucune conclusion de performance.**',...r.errors.map(e=>'- '+clean(e)),'','## Chemin critique'];
 const c=r.critical;
 if(c)lines.push('Job bloquant : '+c.blockingJob+'. Durée checks → fin packaging : '+sec(c.spanMs)+'. Temps des trois jobs : '+sec(c.activeMs)+'. Intervalles : '+sec(c.gapAfterChecksMs)+' + '+sec(c.gapBeforePackageMs)+'.');
 lines.push('','| Job | Temps |','|---|---:|',...r.jobs.map(j=>'| '+j.name+' | '+sec(j.ms)+' |'),'','## Étapes des jobs');
 for(const j of r.jobs)lines.push('','### '+j.name,'','| Étape | Temps | Statut |','|---|---:|---|',...j.steps.map(s=>'| '+clean(s.name)+' | '+sec(s.ms)+' | '+s.status+' |'));
 lines.push('','## Suites Playwright','','| Suite | Temps étape | Temps Playwright | Réussis | Skips | Somme durées tests |','|---|---:|---:|---:|---:|---:|');
 for(const s of r.suites)lines.push('| '+s.name+' | '+sec(s.wallMs)+' | '+sec(s.playwrightMs)+' | '+s.passed+' | '+s.skipped+' | '+sec(s.sumTestMs)+' |');
 for(const s of r.suites){
  lines.push('','### '+s.name+' — tests les plus longs','','| Projet | Fichier | Test | Durée |','|---|---|---|---:|',...s.tests.slice(0,10).map(t=>'| '+t.project+' | '+clean(t.file)+' | '+clean(t.title)+' | '+sec(t.ms)+' |'));
  lines.push('','| Fichier | Tests | Temps cumulé |','|---|---:|---:|',...s.files.slice(0,10).map(f=>'| '+clean(f.file)+' | '+f.tests+' | '+sec(f.ms)+' |'));
 }
 lines.push('','Les sommes des temps de tests peuvent dépasser la durée du job (parallélisme). Les étapes GitHub sont à la seconde ; Playwright fournit les durées fines. Le chemin critique inclut les exports JSON de diagnostic et exclut la file initiale et le job de synthèse. Le profil est distinct de Validation ; aucune mesure de gain ne peut être déduite d’un seul run.');
 return lines.join('\n')+'\n';
}
function main(){
 const [jobsPath,input,output]=process.argv.slice(2);
 const commit=process.env.GITHUB_SHA,runId=process.env.GITHUB_RUN_ID,runAttempt=process.env.GITHUB_RUN_ATTEMPT;
 if(!jobsPath||!input||!output||!commit||!/^\d+$/.test(runId??'')||!/^\d+$/.test(runAttempt??''))throw Error('Paramètres GitHub manquants');
 const reports={};
 for(const n of Object.keys(baseline)){
  const {target}=suiteInfo(n);
  try{reports[n]=JSON.parse(readFileSync(resolve(input,'c1-profile-'+target+'-raw-'+runAttempt,n+'.json'),'utf8'));}catch(e){console.error(n+': '+e.message);}
 }
 const r=aggregate({payload:JSON.parse(readFileSync(jobsPath,'utf8')),reports,commit,runId,runAttempt});
 mkdirSync(output,{recursive:true});
 const md=markdown(r);writeFileSync(resolve(output,'summary.json'),JSON.stringify(r,null,2)+'\n');writeFileSync(resolve(output,'summary.md'),md);
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
 console.log(md);
 return r.valid?0:1;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{process.exitCode=main();}catch(e){console.error(e.message);process.exitCode=1;}}
