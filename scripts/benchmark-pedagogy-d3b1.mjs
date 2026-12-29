import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(process.argv[2]||'');
assert(process.argv[2]&&!existsSync(out),'Dossier de sortie neuf requis');
const tmp=mkdtempSync(join(tmpdir(),'lingua-d3b1-'));
// Expérience uniquement : réutilise les normalisations dans un appel, sans cache persistant.
function optimize(source){
 const edits=[
 ['const answers=activity.answers.map(normalize);const status=activity.answers.some(a=>matches(a,response,activity.correctionPolicy,normalize))?', 'const answers=activity.answers.map(normalize);const status=answers.some(a=>matches(a,n,activity.correctionPolicy,x=>x))?'],
 ];
 // Les équivalences doivent toujours être normalisées ; seules les deux entrées déjà normalisées sont réutilisées.
 const before=edits[0][0];assert.equal(source.split(before).length,2);
 return source.replace(before,'const answers=activity.answers.map(normalize);const status=answers.some(a=>{if(a===n)return true;const policy=activity.correctionPolicy;if(!policy)return false;validatePolicy(policy);return (policy.equivalences??[]).some(g=>{const values=g.map(normalize);return values.includes(a)&&values.includes(n);});})?').replace("answers.some(a=>accents(a)===accents(n))","answers.some(a=>accents(a)===unaccented())").replace('const answers=activity.answers.map(normalize);','let accentValue;const unaccented=()=>accentValue??=accents(n);const answers=activity.answers.map(normalize);');
}
try{
 for(const variant of ['baseline','candidate']){
  const dir=join(tmp,variant);mkdirSync(dir);
  for(const name of ['src','content','package.json','scripts'])cpSync(join(root,name),join(dir,name),{recursive:true});
  if(variant==='candidate'){const p=join(dir,'src/services/pedagogy.js');writeFileSync(p,optimize(readFileSync(p,'utf8')));}
 }
 mkdirSync(out,{recursive:true});const reports=[];
 // Alterne l’ordre pour limiter les biais de chauffe et de charge du runner.
 for(let round=0;round<2;round++)for(const variant of round===0?['baseline','candidate']:['candidate','baseline']){
  const dir=join(tmp,variant),dest=join(out,`${round}-${variant}`);
  execFileSync(process.execPath,[join(dir,'scripts/benchmark-pedagogy-d3a.mjs'),dest],{cwd:dir,stdio:'inherit'});
  reports.push({round,variant,report:JSON.parse(readFileSync(join(dest,'pedagogy-report.json'),'utf8'))});
 }
 const ref=reports[0].report;
 for(const {report} of reports){assert.deepEqual(report.corpus,ref.corpus);assert.deepEqual(report.rows.map(r=>[r.id,r.units,r.resultSha256]),ref.rows.map(r=>[r.id,r.units,r.resultSha256]));}
 const rows=ref.rows.map(r=>{const values=v=>reports.filter(x=>x.variant===v).flatMap(x=>x.report.rows.find(y=>y.id===r.id).samplesMs).sort((a,b)=>a-b);const median=a=>(a[6]+a[7])/2;const baseline=median(values('baseline')),candidate=median(values('candidate'));return {id:r.id,baseline,candidate,gainPercent:100*(1-candidate/baseline),resultSha256:r.resultSha256};});
 writeFileSync(join(out,'comparison.json'),JSON.stringify({parity:true,rows},null,2)+'\n');console.table(rows.map(({resultSha256,...r})=>r));
}finally{rmSync(tmp,{recursive:true,force:true});}
