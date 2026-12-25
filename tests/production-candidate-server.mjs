import {mkdtempSync,cpSync,rmSync,readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Quatre sources sur une origine jetable : candidate, repli IndexedDB et deux références historiques.
const workspace=mkdtempSync(join(tmpdir(),'lingua-native-prod-')),root=join(workspace,'candidate'),rollback=join(workspace,'rollback');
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
 // Utilise exactement les constructeurs des deux artefacts de CI.
 execFileSync(process.execPath,['scripts/package-production.mjs',root]);
 execFileSync(process.execPath,['scripts/package-compatible-rollback.mjs',rollback]);
 const legacy=historical('rc215-complete-reference'),observed=historical('main-rc215-observed');
 child=spawn(process.execPath,[resolve('tests/server.js')],{cwd:root,stdio:'inherit',env:{...process.env,LINGUA_LEGACY_ROOT:legacy,LINGUA_OBSERVED_ROOT:observed,LINGUA_ROLLBACK_ROOT:rollback}});
 child.on('exit',code=>{rmSync(workspace,{recursive:true,force:true});process.exit(code??0);});
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
 // Si le worker Playwright disparaît, arrêter aussi le serveur et nettoyer les images.
 if(process.connected)process.once('disconnect',()=>child.kill('SIGTERM'));
}catch(e){rmSync(workspace,{recursive:true,force:true});throw e;}
