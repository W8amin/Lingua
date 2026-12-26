import {mkdtempSync,cpSync,rmSync,readFileSync,appendFileSync,writeFileSync,symlinkSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {IMAGES,JOBS,SITE,PREFLIGHT,verifyRun,verifyPackage,verifyLive,verifySite} from '../scripts/verify-candidate-v83-d2c3d2fix.mjs';

const [production,rollback]=process.argv.slice(2).map(p=>resolve(p));
assert(production&&rollback,'Indiquer les deux dossiers statiques déjà construits');
let count=0;
function test(name,fn){fn();count++;console.log('OK : '+name);}
function reject(fn){assert.throws(fn);}
const repo='W8amin/Lingua',id='123456789',sha='a'.repeat(40);
function metadata(){
 const run={id:Number(id),name:'Validation',path:'.github/workflows/validate.yml',event:'push',head_branch:'develop',status:'completed',conclusion:'success',head_sha:sha,repository:{full_name:repo},head_repository:{full_name:repo}};
 const jobs={jobs:JOBS.map(name=>({name,status:'completed',conclusion:'success',steps:name==='production-package'?[{name:PREFLIGHT,status:'completed',conclusion:'success'}]:[]}))};
 const artifacts={artifacts:Object.values(IMAGES).map(v=>({name:v.prefix+sha,expired:false,workflow_run:{id:Number(id),head_sha:sha}}))};
 return [run,jobs,artifacts,id,repo];
}
// Le lot D était accidentellement imbriqué : la recette exige le vrai test à la racine.
test('lot D intégré à la racine, sans dossier archive dupliqué',()=>{
 assert(!existsSync('lingua-v082-d-character-update'),'Supprimer le dossier dupliqué lingua-v082-d-character-update/');
 assert(existsSync('tests/browser/character-v082d.spec.js'),'Test navigateur du personnage manquant');
 assert(existsSync('docs/V082-D-audit.md'),'Audit du personnage manquant');
});
test('run de develop et les neuf jobs attendus verts',()=>assert.equal(verifyRun(...metadata()),sha));
for(const [name,mutate] of [
 ['run en erreur',m=>m[0].conclusion='failure'],
 ['run non terminé',m=>m[0].status='in_progress'],
 ['pull request',m=>m[0].event='pull_request'],
 ['branche main',m=>m[0].head_branch='main'],
 ['autre workflow',m=>m[0].path='.github/workflows/other.yml'],
 ['dépôt source différent',m=>m[0].head_repository.full_name='other/Lingua'],
 ['run ID différent',m=>m[3]='999'],
 ['shard Browser absent',m=>m[1].jobs.splice(m[1].jobs.findIndex(j=>j.name==='browser-shard (2)'),1)],
 ['shard Browser en erreur',m=>m[1].jobs.find(j=>j.name==='browser-shard (2)').conclusion='failure'],
 ['job WebKit absent',m=>m[1].jobs.splice(m[1].jobs.findIndex(j=>j.name==='storage-cross-browser (webkit)'),1)],
 ['job WebKit ignoré',m=>m[1].jobs.find(j=>j.name==='storage-cross-browser (webkit)').conclusion='skipped'],
 ['job de packaging absent',m=>m[1].jobs.pop()],
 ['ancien run sans recette G',m=>m[1].jobs.at(-1).steps=[]],
 ['recette G ignorée',m=>m[1].jobs.at(-1).steps[0].conclusion='skipped'],
 ['recette G ambiguë',m=>m[1].jobs.at(-1).steps.push({...m[1].jobs.at(-1).steps[0]})],
 ['artefact manquant',m=>m[2].artifacts.pop()],
 ['artefact expiré',m=>m[2].artifacts[1].expired=true],
 ['artefact ambigu',m=>m[2].artifacts.push({...m[2].artifacts[0]})],
 ['SHA de l’artefact divergent',m=>m[2].artifacts[0].workflow_run.head_sha='b'.repeat(40)]
])test('refus : '+name,()=>{const m=metadata();mutate(m);reject(()=>verifyRun(...m));});

test('image B exacte',()=>assert.equal(verifyPackage(production,'production').files,111));
test('image A exacte',()=>assert.equal(verifyPackage(rollback,'rollback').files,76));
test('refus des images interverties',()=>{reject(()=>verifyPackage(rollback,'production'));reject(()=>verifyPackage(production,'rollback'));});
const temp=mkdtempSync(join(tmpdir(),'lingua-publication-test-'));
try{
 for(const [name,mutate] of [
  ['fichier modifié',p=>appendFileSync(join(p,'styles/pilot.css'),'\n/* altération */')],
  ['fichier manquant',p=>rmSync(join(p,'styles/pilot.css'))],
  ['fichier supplémentaire',p=>writeFileSync(join(p,'unexpected.txt'),'x')],
  ['manifeste modifié',p=>appendFileSync(join(p,'SHA256SUMS.txt'),'\n')],
  ['lien symbolique',p=>{rmSync(join(p,'styles/pilot.css'));symlinkSync(join(production,'styles/pilot.css'),join(p,'styles/pilot.css'));}]
 ]){
  const dir=join(temp,'package-'+count);cpSync(production,dir,{recursive:true});
  test('refus : '+name,()=>{mutate(dir);reject(()=>verifyPackage(dir,'production'));});
 }
}finally{rmSync(temp,{recursive:true,force:true});}
test('URL publique exacte, avec ou sans slash final',()=>{assert.equal(verifySite(SITE),SITE);assert.equal(verifySite(SITE.slice(0,-1)),SITE);});
test('refus d’une autre origine ou d’un autre chemin',()=>{reject(()=>verifySite('https://example.com/Lingua/'));reject(()=>verifySite('https://w8amin.github.io/Lingua-dev/'));});

// Simulation locale du serveur Pages : aucun accès au site réel ni donnée personnelle.
function fake(dir,{badFile}={}){
 return async url=>{
  assert.equal(url.origin,'https://w8amin.github.io');
  assert(url.pathname.startsWith('/Lingua/'));
  const file=url.pathname.slice('/Lingua/'.length);
  return new Response(file===badFile?Buffer.from('x'):readFileSync(join(dir,file)));
 };
}
for(const [kind,dir] of [['production',production],['rollback',rollback]]){
 const report=await verifyLive(SITE,kind,{fetchImpl:fake(dir),attempts:1});
 assert.equal(report.files,IMAGES[kind].files);count++;console.log('OK : HTTP simulé '+kind+' exact');
}
await assert.rejects(verifyLive(SITE,'production',{fetchImpl:fake(production,{badFile:'styles/pilot.css'}),attempts:1}),/non confirmé/);count++;console.log('OK : HTTP simulé fichier altéré refusé');
await assert.rejects(verifyLive(SITE,'production',{fetchImpl:fake(rollback),attempts:1}),/non confirmé/);count++;console.log('OK : HTTP simulé mauvaise image refusée');
let failed=false;
const good=fake(production);
const retry=await verifyLive(SITE,'production',{attempts:2,wait:async()=>{},fetchImpl:async url=>{
 if(!failed){failed=true;return new Response('temporaire',{status:503});}
 return good(url);
}});
assert.equal(retry.attempt,2);count++;console.log('OK : HTTP simulé reprise après propagation');
console.log(count+' contrôles de publication validés.');
