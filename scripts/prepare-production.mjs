import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
// Active les protections ensemble dans une copie statique de release.
const root=resolve(process.argv[2]||'.');
if(!process.argv[2]||!process.argv.includes('--candidate'))throw Error('Indiquer une copie de release et --candidate');
const marker='__LINGUA_RELEASE_ID__';
const changes=[
 ['src/services/storage.js',"export const protectedIndexedPath=path=>storageEnvironment(path)!=='prod';","export const protectedIndexedPath=path=>{assertProductionShell();return true;};"],
 ['sw.js',"const DEVELOP=/^\\/Lingua-(?:dev|preprod)(?:\\/|$)/i.test(new URL(self.registration.scope).pathname);","const DEVELOP=true;"],
 ['sw.js',"const RELEASE=null;","const RELEASE='"+marker+"';"],
 ['sw.js',"'lingua-shell-v81-rc220b-shellguard-preprod-'","'lingua-shell-'+RELEASE+'-'"],
 ['src/services/production-shell.js','const PRODUCTION_CANDIDATE=false;','const PRODUCTION_CANDIDATE=true;'],
 ['src/services/production-shell.js','const RELEASE=null;',"const RELEASE='"+marker+"';"]
];
const files=new Map();
for(const [file,before,after] of changes){
 const path=resolve(root,file),source=files.get(path)??readFileSync(path,'utf8');
 if(source.split(before).length!==2)throw Error('Source inattendue : '+file);
 files.set(path,source.replace(before,after));
}
// Empreinte du résultat normalisé (hors identifiant lui-même), chemins + octets.
// Un octet applicatif différent change le nom du cache AVANT installation du SW.
function list(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const p=join(dir,e.name);if(e.isDirectory())return list(p);if(!e.isFile())throw Error('Fichier non statique : '+p);return [p];
 });
}
const hash=createHash('sha256');
for(const p of list(root).sort()){
 const bytes=files.has(p)?Buffer.from(files.get(p),'utf8'):readFileSync(p);
 hash.update(JSON.stringify([relative(root,p).replaceAll('\\','/'),bytes.length])+'\n');
 hash.update(bytes);
}
const release='v81-rc221-shellguard-'+hash.digest('hex');
for(const [path,source] of files)writeFileSync(path,source.replaceAll(marker,release));
console.log('Candidate production préparée : '+release+'. Ne pas publier avant recette.');
