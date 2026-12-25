import {readFileSync,mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {suitesFor,compareRuns} from './benchmark-playwright.mjs';

const targets=['browser','chromium','firefox','webkit'];
const sec=n=>(n/1000).toFixed(2)+' s';
const gain=(a,b)=>100*(a-b)/a;

// Une synthèse ne mélange jamais les commits, les tentatives GitHub ou des jobs partiellement verts.
export function aggregateSummaries({summaries,commit,runId,runAttempt,order}){
 const errors=[],jobs=[];
 for(const target of targets){
  const matches=summaries.filter(s=>s?.target===target);
  if(matches.length!==1){errors.push(target+' : synthèse absente ou dupliquée');continue;}
  const report=matches[0];
  const expected=suitesFor(target);
  if(report.schema!==1||report.environment?.commit!==commit||report.environment?.runId!==runId||report.environment?.runAttempt!==runAttempt
     ||JSON.stringify(report.order)!==JSON.stringify(order)){
   errors.push(target+' : provenance ou ordre divergent');continue;
  }
  if(!report.valid||!Array.isArray(report.suites)||report.suites.length!==expected.length){
   errors.push(target+' : comparaison non valide');continue;
  }
  let oneMs=0,twoMs=0,passed=0,skipped=0,valid=true;
  for(const [i,suite] of expected.entries()){
   const actual=report.suites[i],one=actual?.runs?.[1],two=actual?.runs?.[2];
   if(actual?.name!==suite.name||actual.config!==suite.config||JSON.stringify(actual.projects)!==JSON.stringify(suite.projects)
      ||!compareRuns(one,two)||!Number.isFinite(one.wallMs)||one.wallMs<=0||!Number.isFinite(two.wallMs)||two.wallMs<=0){
    errors.push(target+' : périmètre ou mesures invalides ('+suite.name+')');valid=false;break;
   }
   oneMs+=one.wallMs;twoMs+=two.wallMs;passed+=one.passed;skipped+=one.skipped;
  }
  if(valid)jobs.push({target,oneMs,twoMs,gainPct:gain(oneMs,twoMs),passed,skipped});
 }
 const valid=errors.length===0&&jobs.length===targets.length;
 let criticalPath=null;
 if(valid){
  // Les jobs officiels sont parallèles : le plus long donne une estimation de la phase mesurée, pas du workflow complet.
  const oneMs=Math.max(...jobs.map(job=>job.oneMs)),twoMs=Math.max(...jobs.map(job=>job.twoMs));
  criticalPath={oneMs,twoMs,gainPct:gain(oneMs,twoMs)};
 }
 return {schema:1,commit,runId,runAttempt,order,valid,jobs,criticalPath,errors,summaries};
}

export function aggregateMarkdown(result){
 const lines=['# V0.83.B.4 — Synthèse des workers','','Commit : '+result.commit+' | Run : '+result.runId+' | Tentative : '+result.runAttempt+' | Ordre : '+result.order.join(' → '),'',
  '| Job | Tests réussis / variante | Skips attendus | 1 worker | 2 workers | Gain |',
  '|---|---:|---:|---:|---:|---:|'];
 for(const job of result.jobs)lines.push('| '+job.target+' | '+job.passed+' | '+job.skipped+' | '+sec(job.oneMs)+' | '+sec(job.twoMs)+' | '+job.gainPct.toFixed(1)+' % |');
 lines.push('');
 if(result.valid){
  const p=result.criticalPath;
  lines.push('**Estimation indicative du chemin critique Playwright (max des jobs) : '+sec(p.oneMs)+' → '+sec(p.twoMs)+' ; gain '+p.gainPct.toFixed(1)+' %.**');
 }else{
  lines.push('**Synthèse incomplète ou invalide : aucune recommandation de parallélisation.**','');
  for(const error of result.errors)lines.push('- '+error);
  lines.push('','Si seuls les jobs en échec ont été relancés, utiliser Re-run all jobs pour obtenir les quatre comparaisons sur la même tentative.');
 }
 lines.push('','Les mesures excluent la file GitHub, le checkout, l’installation des navigateurs, les tests Node et le packaging. Ce maximum théorique ne représente pas les 8 min 55 s du workflow Validation. L’activation des workers reste une décision séparée.','');
 return lines.join('\n')+'\n';
}

function main(argv){
 const [input,output]=argv,commit=process.env.GITHUB_SHA,runId=process.env.GITHUB_RUN_ID,runAttempt=process.env.GITHUB_RUN_ATTEMPT;
 if(!input||!output||argv.length!==2||!commit||!runId||!/^\d+$/.test(runAttempt??''))throw Error('Usage GitHub : node scripts/benchmark-playwright-summary.mjs <artefacts> <nouveau-répertoire>');
 const order=Number(runAttempt)%2===0?[2,1]:[1,2],summaries=[];
 for(const target of targets){
  try{summaries.push(JSON.parse(readFileSync(resolve(input,'benchmark-v083-b4-'+target+'-raw-'+runAttempt,'summary.json'),'utf8')));}
  catch(error){console.error(target+' : '+error.message);}
 }
 const result=aggregateSummaries({summaries,commit,runId,runAttempt,order});
 mkdirSync(resolve(output));
 const markdown=aggregateMarkdown(result);
 writeFileSync(resolve(output,'summary.json'),JSON.stringify(result,null,2)+'\n');
 writeFileSync(resolve(output,'summary.md'),markdown);
 console.log(markdown);
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,markdown);
 return result.valid?0:1;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{process.exitCode=main(process.argv.slice(2));}
 catch(error){console.error(error.message);process.exitCode=1;}
}
