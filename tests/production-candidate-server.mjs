import {mkdtempSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
// Sert une copie activée, sans modifier le checkout ni les données de develop.
const root=mkdtempSync(join(tmpdir(),'lingua-native-prod-'));
let child;
try {
 for(const name of ['src','content','styles','assets','index.html','pilot.html','sw.js','manifest.webmanifest','icon-192.png','icon-512.png'])cpSync(name,join(root,name),{recursive:true});
 execFileSync(process.execPath,['scripts/prepare-production.mjs',root,'--candidate']);
 child=spawn(process.execPath,[resolve('tests/server.js')],{cwd:root,stdio:'inherit'});
 child.on('exit',code=>{rmSync(root,{recursive:true,force:true});process.exit(code??0);});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
}catch(e){rmSync(root,{recursive:true,force:true});throw e;}
