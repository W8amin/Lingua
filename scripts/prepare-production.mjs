import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
// Active les protections ensemble dans une copie de release, jamais via un réglage utilisateur.
const root=resolve(process.argv[2]||'.');
if(!process.argv[2]||!process.argv.includes('--candidate'))throw Error('Indiquer une copie de release et --candidate');
const changes=[['src/services/storage.js',"export const protectedIndexedPath=path=>storageEnvironment(path)!=='prod';","export const protectedIndexedPath=path=>{assertProductionShell();return true;};"],['sw.js',"const DEVELOP=/^\\/Lingua-(?:dev|preprod)(?:\\/|$)/i.test(new URL(self.registration.scope).pathname);","const DEVELOP=true;"],['sw.js','lingua-shell-v81-rc220b-shellguard-preprod-','lingua-shell-v81-rc221-shellguard-'],['src/services/production-shell.js','const PRODUCTION_CANDIDATE=false;','const PRODUCTION_CANDIDATE=true;']];
const files=new Map();
for(const [file,before,after] of changes){const path=resolve(root,file),source=files.get(path)??readFileSync(path,'utf8');if(source.split(before).length!==2)throw Error('Source inattendue : '+file);files.set(path,source.replace(before,after));}
for(const [path,source] of files)writeFileSync(path,source);
console.log('Candidate production préparée : stockage et shell cohérent. Ne pas publier avant recette.');
