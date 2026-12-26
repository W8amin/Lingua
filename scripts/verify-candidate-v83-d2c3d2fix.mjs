import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// V0.83 D.2.C.3.D.2 hotfix : épinglage des images réellement reçues construites localement pour la recette, sans autorisation de publication.
// Le vérificateur V0.81 reste indépendant pour préserver sa procédure historique.
export const IMAGES=Object.freeze({
 production:Object.freeze({
  prefix:'lingua-v81-production-',
  manifest:'686df8e09d9e62f0dc325d57800fa71da8c7ba0ddb8c0cc50652a358098a387e',
  files:111,
  release:'v81-rc221-shellguard-d94417b116aca478676c3f424a0b6254c70de3bc12683891a4dff06029d6b02f'
 }),
 rollback:Object.freeze({
  prefix:'lingua-v81-compatible-rollback-',
  manifest:'d661152e79240433776b587abe523176076eb65d6ffdcffd61d0c828f2397104',
  files:76,
  release:'v81-rc221-shellguard'
 })
});
export const SITE='https://w8amin.github.io/Lingua/';
export const JOBS=['checks','browser','browser-shard (1)','browser-shard (2)','browser-shard (3)','storage-cross-browser (chromium)','storage-cross-browser (firefox)','storage-cross-browser (webkit)','production-package'];
export const PREFLIGHT='Recette publication V0.83 D.2.C.3.D.2 hotfix épinglée';
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const image=kind=>{assert(Object.hasOwn(IMAGES,kind),'Image non autorisée');return IMAGES[kind];};
const sameRepo=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();

// Les artefacts doivent appartenir au même run réussi, sur develop et dans ce dépôt.
// Un run PR, un test ignoré ou un artefact expiré ne constituent pas une recette.
export function verifyRun(run,jobs,artifacts,runId,repo){
 assert(/^\d+$/.test(runId)&&String(run.id)===runId,'Run ID inattendu');
 assert(sameRepo(repo,'W8amin/Lingua'),'Dépôt de publication inattendu');
 assert(sameRepo(run.repository?.full_name,repo)&&sameRepo(run.head_repository?.full_name,repo),'Dépôt source inattendu');
 assert.equal(run.name,'Validation','Nom du workflow inattendu');
 assert(['.github/workflows/validate.yml','.github/workflows/validate.yml@develop','.github/workflows/validate.yml@refs/heads/develop'].includes(run.path),'Workflow source inattendu');
 assert.equal(run.event,'push','Le run doit venir d’un push');
 assert.equal(run.head_branch,'develop','Le run doit venir de develop');
 assert.equal(run.status,'completed','Run non terminé');
 assert.equal(run.conclusion,'success','Run non validé');
 assert.match(run.head_sha,/^[a-f0-9]{40}$/,'SHA du commit invalide');
 for(const name of JOBS){
  const found=jobs.jobs.filter(job=>job.name===name);
  assert.equal(found.length,1,'Job manquant ou ambigu : '+name);
  assert.equal(found[0].status,'completed','Job non terminé : '+name);
  assert.equal(found[0].conclusion,'success','Job non validé : '+name);
 }
 // Un run antérieur au lot G ne suffit pas : la recette des empreintes doit avoir réussi.
 const packageJob=jobs.jobs.find(j=>j.name==='production-package');
 const gate=(packageJob.steps||[]).filter(step=>step.name===PREFLIGHT);
 assert.equal(gate.length,1,'Recette publication V0.83 D.2.C.3.D.2 hotfix absente ou ambiguë');
 assert.equal(gate[0].status,'completed','Recette publication V0.83 D.2.C.3.D.2 hotfix non terminée');
 assert.equal(gate[0].conclusion,'success','Recette publication V0.83 D.2.C.3.D.2 hotfix non validée');
 for(const kind of Object.keys(IMAGES)){
  const name=image(kind).prefix+run.head_sha;
  const found=artifacts.artifacts.filter(a=>a.name===name);
  assert.equal(found.length,1,'Artefact manquant ou ambigu : '+name);
  assert.equal(found[0].expired,false,'Artefact expiré : '+name);
  if(found[0].workflow_run){
   assert.equal(String(found[0].workflow_run.id),runId,'Run de l’artefact inattendu');
   assert.equal(found[0].workflow_run.head_sha,run.head_sha,'SHA de l’artefact inattendu');
  }
 }
 return run.head_sha;
}

// Le manifeste est lui-même épinglé, puis chaque fichier est contrôlé.
// La liste exacte empêche de publier des tests, sauvegardes, fichiers étrangers ou liens.
function entries(bytes,kind){
 const expected=image(kind);
 assert.equal(sha256(bytes),expected.manifest,'Empreinte du manifeste différente pour '+kind);
 const lines=bytes.toString('utf8').trimEnd().split('\n'),map=new Map();
 for(const line of lines){
  const m=line.match(/^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/);
  assert(m,'Ligne du manifeste invalide');
  const [,digest,file]=m;
  assert(file.split('/').every(part=>part!==''&&part!=='.'&&part!=='..'&&!part.startsWith('.')),'Chemin non statique : '+file);
  assert(!map.has(file)&&file!=='SHA256SUMS.txt','Entrée dupliquée ou invalide : '+file);
  map.set(file,digest);
 }
 assert.equal(map.size,expected.files,'Nombre de fichiers statiques inattendu');
 return map;
}
function inventory(root){
 const out=[];
 function walk(dir,prefix=''){
  for(const name of readdirSync(dir)){
   const relative=prefix+name,p=join(dir,name),s=lstatSync(p);
   if(s.isDirectory())walk(p,relative+'/');
   else{
    assert(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1,'Fichier non statique ou lien : '+relative);
    out.push(relative);
   }
  }
 }
 const s=lstatSync(root);
 assert(s.isDirectory()&&!s.isSymbolicLink(),'Dossier de publication attendu');
 walk(root);
 return out.sort();
}
export function verifyPackage(root,kind){
 const files=inventory(root),manifest=join(root,'SHA256SUMS.txt');
 const map=entries(readFileSync(manifest),kind);
 assert.deepEqual(files,[...map.keys(),'SHA256SUMS.txt'].sort(),'Inventaire de publication inattendu');
 for(const [file,digest] of map)
  assert.equal(sha256(readFileSync(join(root,file))),digest,'Fichier altéré : '+file);
 const shell=readFileSync(join(root,'src/services/production-shell.js'),'utf8');
 assert(shell.includes('const PRODUCTION_CANDIDATE=true;')&&shell.includes("const RELEASE='"+image(kind).release+"';"),'Protection IndexedDB ou identité inattendue');
 return {kind,files:map.size,manifest:image(kind).manifest,release:image(kind).release};
}

export function verifySite(base){
 assert.equal(base.replace(/\/$/,'')+'/',SITE,'Origine ou chemin GitHub Pages inattendu');
 return SITE;
}

// Contrôle HTTP après publication, sans Service Worker et sans données utilisateur.
// Les reprises sont bornées pour laisser le temps à la distribution de se propager.
export async function verifyLive(base,kind,{fetchImpl=fetch,attempts=6,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 verifySite(base);image(kind);
 assert(Number.isInteger(attempts)&&attempts>0,'Nombre de tentatives invalide');
 let last;
 for(let attempt=1;attempt<=attempts;attempt++){
  try{
   const nonce=Date.now()+'-'+attempt;
   const load=async file=>{
    const url=new URL(file,SITE);
    url.searchParams.set('lingua-verify',nonce);
    const res=await fetchImpl(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    assert(res.ok,'HTTP '+res.status+' : '+file);
    return Buffer.from(await res.arrayBuffer());
   };
   const map=entries(await load('SHA256SUMS.txt'),kind);
   const list=[...map];
   for(let i=0;i<list.length;i+=8){
    await Promise.all(list.slice(i,i+8).map(async([file,digest])=>{
     assert.equal(sha256(await load(file)),digest,'Fichier servi différent : '+file);
    }));
   }
   return {kind,files:map.size,manifest:image(kind).manifest,release:image(kind).release,attempt};
  }catch(error){
   last=error;
   if(attempt<attempts)await wait(8000);
  }
 }
 throw new Error('Contrôle après publication non confirmé : '+last?.message,{cause:last});
}

const json=path=>JSON.parse(readFileSync(path,'utf8'));
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [command,...args]=process.argv.slice(2);
 if(command==='run'){
  const [run,jobs,artifacts,runId,repo]=args;
  console.log(verifyRun(json(run),json(jobs),json(artifacts),runId,repo));
 }else if(command==='pair'){
  console.log(JSON.stringify(verifyPackage(args[0],'production')));
  console.log(JSON.stringify(verifyPackage(args[1],'rollback')));
 }else if(command==='site'){
  console.log(verifySite(args[0]));
 }else if(command==='live'){
  console.log(JSON.stringify(await verifyLive(args[1],args[0])));
 }else throw new Error('Utiliser run, pair, site ou live');
}
