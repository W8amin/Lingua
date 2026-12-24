import {mkdtempSync,cpSync,rmSync,readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Trois sources immuables sur une origine jetable : candidate, archive main reçue, RC2.15 complète de référence.
const workspace=mkdtempSync(join(tmpdir(),'lingua-native-prod-')),root=join(workspace,'candidate');
let child;
function historical(label){
 const dir=join(workspace,label);mkdirSync(dir);
 const manifest=JSON.parse(readFileSync(resolve('tests/fixtures',label+'-manifest.json')));
 execFileSync('tar',['-xzf',resolve('tests/fixtures',label+'.tar.gz'),'-C',dir]);
 // Le seul fichier lourd est identique dans les trois sources ; on le vérifie aussi.
 mkdirSync(join(dir,'assets'),{recursive:true});cpSync('assets/concept.png',join(dir,'assets/concept.png'));
 for(const [file,{sha256}] of Object.entries(manifest.files))
  assert.equal(createHash('sha256').update(readFileSync(join(dir,file))).digest('hex'),sha256,label+' : '+file);
 return dir;
}
try{
 mkdirSync(root);
 for(const name of ['src','content','styles','assets','index.html','pilot.html','sw.js','manifest.webmanifest','icon-192.png','icon-512.png'])cpSync(name,join(root,name),{recursive:true});
 execFileSync(process.execPath,['scripts/prepare-production.mjs',root,'--candidate']);
 const legacy=historical('rc215-complete-reference'),observed=historical('main-rc215-observed');
 child=spawn(process.execPath,[resolve('tests/server.js')],{cwd:root,stdio:'inherit',env:{...process.env,LINGUA_LEGACY_ROOT:legacy,LINGUA_OBSERVED_ROOT:observed}});
 child.on('exit',code=>{rmSync(workspace,{recursive:true,force:true});process.exit(code??0);});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
}catch(e){rmSync(workspace,{recursive:true,force:true});throw e;}
