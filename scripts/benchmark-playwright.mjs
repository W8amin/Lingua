import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {availableParallelism,cpus,totalmem} from 'node:os';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createRequire} from 'node:module';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
const cli=()=>require.resolve('@playwright/test/cli');
const targets=['browser','chromium','firefox','webkit'];

// Même périmètre que Validation : trois profils Chromium, ou stockage puis production pour un moteur.
export function suitesFor(target){
 if(!targets.includes(target))throw Error('Cible inconnue : '+target);
 return target==='browser'
  ?[{name:'browser',config:'playwright.config.js',projects:['desktop','mobile','compact']}]
  :[{name:'storage',config:'playwright.cross.config.js',projects:[target]},
    {name:'production',config:'playwright.production.config.js',projects:[target]}];
}

// Identité stable : fichier, groupes, titre, position et projet ; le report fusionne les projets.
export function collectTests(report){
 if(!Array.isArray(report?.suites)||!Array.isArray(report?.errors)||!report.stats)throw Error('Rapport Playwright incomplet');
 const tests=new Map();
 function visit(suite,parents=[]){
  const chain=[...parents,suite.title];
  for(const spec of suite.specs??[]){
   for(const test of spec.tests??[]){
    if(typeof test.projectName!=='string'||typeof spec.title!=='string'||typeof spec.file!=='string'||!Number.isInteger(spec.line)||!Number.isInteger(spec.column))throw Error('Identité de test incomplète');
    const key=JSON.stringify([test.projectName,spec.file,chain,spec.title,spec.line,spec.column]);
    if(tests.has(key))throw Error('Test dupliqué : '+key);
    tests.set(key,{test,spec});
   }
  }
  for(const child of suite.suites??[])visit(child,chain);
 }
 for(const suite of report.suites)visit(suite);
 if(!tests.size)throw Error('Aucun test recensé');
 return tests;
}

// Seule dérogation historique autorisée : l'injection CDP n'existe pas sur Firefox/WebKit.
function mustSkip({test,spec}){
 return ['firefox','webkit'].includes(test.projectName)
  && basename(spec.file)==='storage-resilience.spec.js'
  && spec.title==='develop résilience : reprise après interruption Chromium après commit';
}
export function checkInventory(report,projects){
 if(report.errors?.length)throw Error('Erreurs de découverte Playwright');
 const tests=collectTests(report);
 const actualProjects=[...new Set([...tests.values()].map(({test})=>test.projectName))].sort();
 if(JSON.stringify(actualProjects)!==JSON.stringify([...projects].sort()))throw Error('Projets de test divergents');
 return tests;
}

// Refuse les omissions, skips nouveaux, retries, résultats inattendus et absence de parallélisme effectif.
export function inspectRun({report,inventory,workers,exitCode,wallMs}){
 const errors=[],slots=new Set();
 const result={wallMs,playwrightMs:report?.stats?.duration??null,listed:inventory.size,reported:0,passed:0,skipped:0,failed:0,slots:[],exitCode,errors,valid:false};
 if(exitCode!==0)errors.push('Processus Playwright en échec : '+exitCode);
 if(!Number.isFinite(wallMs)||wallMs<=0)errors.push('Durée réelle invalide');
 if(!report){errors.push('Rapport absent ou illisible');return result;}
 if(report.config?.workers!==workers)errors.push('Nombre de workers configuré divergent');
 if(!Number.isFinite(result.playwrightMs)||result.playwrightMs<=0)errors.push('Durée Playwright invalide');
 if(report.errors?.length)errors.push('Erreurs globales Playwright : '+report.errors.length);
 let actual;
 try{actual=collectTests(report);}catch(error){errors.push(error.message);return result;}
 result.reported=actual.size;
 for(const key of inventory.keys())if(!actual.has(key))errors.push('Test manquant : '+key);
 for(const [key,entry] of actual){
  if(!inventory.has(key))errors.push('Test supplémentaire : '+key);
  const {test}=entry,attempts=test.results??[];
  if(attempts.length!==1||attempts[0].retry!==0){
   errors.push('Nombre de tentatives inattendu : '+key);result.failed++;continue;
  }
  const attempt=attempts[0];
  if(mustSkip(entry)){
   if(test.expectedStatus==='skipped'&&test.status==='skipped'&&attempt.status==='skipped'
      && (test.annotations??[]).some(a=>a.type==='skip'&&a.description==='Injection CDP, spécifique à Chromium'))result.skipped++;
   else{errors.push('Dérogation CDP inattendue : '+key);result.failed++;}
  }else if(test.expectedStatus==='passed'&&test.status==='expected'&&attempt.status==='passed'){
   result.passed++;
   if(Number.isInteger(attempt.parallelIndex)&&attempt.parallelIndex>=0)slots.add(attempt.parallelIndex);
   else errors.push('Worker non identifié : '+key);
  }else{
   errors.push('Résultat non conforme : '+key+' ('+attempt.status+')');result.failed++;
  }
 }
 result.slots=[...slots].sort((a,b)=>a-b);
 if(result.slots.length!==workers||result.slots.some(i=>i>=workers))errors.push('Slots de workers réellement utilisés divergents');
 const stats=report.stats;
 if(stats.expected!==result.passed||stats.skipped!==result.skipped||stats.unexpected!==0||stats.flaky!==0)
  errors.push('Statistiques Playwright non conformes');
 result.valid=errors.length===0;
 return result;
}

// Le gain n'est calculé que sur deux exécutions intégrales et valides.
export function compareRuns(one,two){
 if(!one?.valid||!two?.valid||one.listed!==two.listed||one.passed!==two.passed||one.skipped!==two.skipped)return null;
 return {oneMs:one.wallMs,twoMs:two.wallMs,gainPct:100*(one.wallMs-two.wallMs)/one.wallMs,speedup:one.wallMs/two.wallMs};
}

const seconds=ms=>Number.isFinite(ms)?(ms/1000).toFixed(2)+' s':'—';
const pct=n=>Number.isFinite(n)?n.toFixed(1)+' %':'—';
export function markdownSummary(report){
 const lines=[
  '# V0.83.B.4 — Benchmark '+report.target,
  '',
  'Commit : '+(report.environment.commit||'local')+' | ordre : '+report.order.join(' → ')+' | CPU disponibles : '+report.environment.parallelism,
  '',
  '| Suite | Workers | Tests réussis / recensés | Skips attendus | Slots | Temps réel | Temps Playwright | État |',
  '|---|---:|---:|---:|---|---:|---:|---|'
 ];
 for(const item of report.suites){
  for(const workers of [1,2]){
   const run=item.runs[workers];
   if(!run){lines.push('| '+item.name+' | '+workers+' | — | — | — | — | — | Non exécuté |');continue;}
   lines.push('| '+item.name+' | '+workers+' | '+run.passed+'/'+run.listed+' | '+run.skipped+' | '+run.slots.join(', ')+' | '+seconds(run.wallMs)+' | '+seconds(run.playwrightMs)+' | '+(run.valid?'OK':'ÉCHEC')+' |');
  }
 }
 lines.push('');
 for(const item of report.suites){
  if(item.comparison)lines.push('**Gain '+item.name+' : '+pct(item.comparison.gainPct)+'** (×'+item.comparison.speedup.toFixed(2)+').');
  else lines.push('**'+item.name+' : comparaison non valide.**');
  lines.push('');
 }
 if(report.total)lines.push('**Total mesuré du job (commandes Playwright) : '+seconds(report.total.oneMs)+' → '+seconds(report.total.twoMs)+' ; gain '+pct(report.total.gainPct)+'.**');
 else lines.push('**Total non comparable : au moins un contrôle a échoué.**');
 lines.push('','Les temps comprennent le démarrage et le nettoyage des workers, mais pas la file GitHub, le checkout, l’installation des navigateurs ou les tests Node. Il ne s’agit pas de la durée totale du workflow Validation.','');
 for(const item of report.suites)for(const workers of [1,2]){
  const errors=item.runs[workers]?.errors??[];
  if(errors.length){lines.push('### Erreurs '+item.name+' / '+workers+' worker(s)');for(const error of errors)lines.push('- '+error.replace(/[\r\n]/g,' '));lines.push('');}
 }
 if(report.error)lines.push('Erreur de benchmark : '+report.error.replace(/[\r\n]/g,' '),'');
 return lines.join('\n')+'\n';
}

// Chaque commande possède un fichier JSON et un répertoire de traces distincts.
function invoke({suite,workers,directory,list=false}){
 const reportFile=resolve(directory,'report.json');
 mkdirSync(directory,{recursive:true});
 const args=[cli(),'test','--config',suite.config,...suite.projects.map(project=>'--project='+project),
  '--workers='+workers,'--retries=0','--repeat-each=1','--forbid-only','--max-failures=0',
  '--reporter=list,json','--output',resolve(directory,'test-results')];
 // Le navigateur par défaut lance tous ses trois profils ; aucun filtre de titre ou de fichier.
 if(list)args.push('--list');
 writeFileSync(resolve(directory,'command.json'),JSON.stringify({command:process.execPath,args},null,2)+'\n');
 const start=performance.now();
 const child=spawnSync(process.execPath,args,{cwd:root,env:{...process.env,PLAYWRIGHT_JSON_OUTPUT_FILE:reportFile},stdio:'inherit'});
 const wallMs=performance.now()-start;
 let report=null,parseError=null;
 try{report=JSON.parse(readFileSync(reportFile,'utf8'));}catch(error){parseError=error.message;}
 return {report,wallMs,exitCode:child.status??-1,parseError,processError:child.error?.message??child.signal??null};
}

export function main(argv=process.argv.slice(2)){
 const [target,output,arg]=argv;
 if(!targets.includes(target)||!output||argv.length>3|| (arg!==undefined&&!['--order=1,2','--order=2,1'].includes(arg)))
  throw Error('Usage : node scripts/benchmark-playwright.mjs <browser|chromium|firefox|webkit> <nouveau-répertoire> [--order=1,2|--order=2,1]');
 const order=arg==='--order=2,1'?[2,1]:[1,2],directory=resolve(output);
 // Refuse un ancien dossier : impossible de réutiliser un rapport JSON obsolète.
 mkdirSync(directory);
 const environment={commit:process.env.GITHUB_SHA??null,runId:process.env.GITHUB_RUN_ID??null,runAttempt:process.env.GITHUB_RUN_ATTEMPT??null,
  runnerOS:process.env.RUNNER_OS??process.platform,imageOS:process.env.ImageOS??null,imageVersion:process.env.ImageVersion??null,
  node:process.version,playwright:require('@playwright/test/package.json').version,
  parallelism:availableParallelism(),logicalCpus:cpus().length,cpuModel:cpus()[0]?.model,totalMemoryBytes:totalmem()};
 const report={schema:1,target,order,environment,suites:suitesFor(target).map(suite=>({...suite,runs:{},comparison:null})),total:null,valid:false};
 const inventories=new Map();
 function persist(){
  writeFileSync(resolve(directory,'summary.json'),JSON.stringify(report,null,2)+'\n');
  writeFileSync(resolve(directory,'summary.md'),markdownSummary(report));
 }
 try{
  // La découverte de la suite complète, hors chronomètre, fournit la référence de couverture.
  for(const suite of report.suites){
   const discovery=invoke({suite,workers:1,directory:resolve(directory,suite.name,'inventory'),list:true});
   if(discovery.exitCode!==0||!discovery.report)throw Error('Inventaire Playwright indisponible : '+suite.name);
   inventories.set(suite.name,checkInventory(discovery.report,suite.projects));
  }
  // Pour chaque variante, conserve l'ordre de la CI officielle : storage puis production.
  for(const workers of order)for(const suite of report.suites){
   const execution=invoke({suite,workers,directory:resolve(directory,suite.name,'workers-'+workers)});
   const run=inspectRun({...execution,workers,inventory:inventories.get(suite.name)});
   if(execution.parseError||execution.processError){run.errors.push(execution.parseError??execution.processError);run.valid=false;}
   suite.runs[workers]=run;
   persist();
  }
  for(const suite of report.suites)suite.comparison=compareRuns(suite.runs[1],suite.runs[2]);
  report.valid=report.suites.every(s=>s.comparison!==null);
  if(report.valid){
   const oneMs=report.suites.reduce((sum,s)=>sum+s.comparison.oneMs,0);
   const twoMs=report.suites.reduce((sum,s)=>sum+s.comparison.twoMs,0);
   report.total={oneMs,twoMs,gainPct:100*(oneMs-twoMs)/oneMs,speedup:oneMs/twoMs};
  }
 }catch(error){report.error=error.message;report.valid=false;}
 finally{
  persist();
  const summary=markdownSummary(report);
  console.log(summary);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
 }
 return report.valid?0:1;
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{process.exitCode=main();}
 catch(error){console.error(error.message);process.exitCode=1;}
}
