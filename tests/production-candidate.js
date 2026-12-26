import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,rmSync,readFileSync,appendFileSync,mkdirSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {idbDouble} from './idb-double.js';
const temp=mkdtempSync(join(tmpdir(),'lingua-prod-')),root=join(temp,'candidate');
try{
 const build=dir=>execFileSync(process.execPath,['scripts/package-production.mjs',dir]);
 const release=dir=>readFileSync(join(dir,'src/services/production-shell.js'),'utf8').match(/const RELEASE='([^']+)'/)[1];
 build(root);const second=join(temp,'duplicate');build(second);
 assert.match(release(root),/^v81-rc221-shellguard-[0-9a-f]{64}$/);
 assert.equal(release(root),release(second));
 assert.equal(readFileSync(join(root,'SHA256SUMS.txt'),'utf8'),readFileSync(join(second,'SHA256SUMS.txt'),'utf8'));
 assert(readFileSync(join(root,'sw.js'),'utf8').includes("const RELEASE='"+release(root)+"';"));
 // Le shell hors ligne et le manifeste incluent les deux dépendances runtime.
 for(const file of ['src/services/exam-index.generated.js','src/services/exam-metadata.js','src/services/exam-chunk-loader.js','src/services/exam-proof-deferred.js','src/services/pedagogy-proof-gate.js',...readdirSync('src/services/exam-chunks').map(name=>'src/services/exam-chunks/'+name)]){
  assert(readFileSync(join(root,'sw.js'),'utf8').includes('"./'+file+'"'));
  assert(readFileSync(join(root,'SHA256SUMS.txt'),'utf8').includes('  '+file+'\n'));
  assert.equal(readFileSync(join(root,file),'utf8'),readFileSync(file,'utf8'));
 }
 // Le même stockage mais une modification d'un fichier statique doit changer l'identité.
 const variant=join(temp,'variant');mkdirSync(variant);
 for(const name of ['src','content','styles','assets','index.html','pilot.html','sw.js','manifest.webmanifest','icon-192.png','icon-512.png'])cpSync(name,join(variant,name),{recursive:true});
 appendFileSync(join(variant,'styles/pilot.css'),'\n/* variante de test */\n');
 execFileSync(process.execPath,['scripts/prepare-production.mjs',variant,'--candidate']);
 assert.notEqual(release(root),release(variant));
 const rollback=join(temp,'rollback');
 execFileSync(process.execPath,['scripts/package-compatible-rollback.mjs',rollback]);
 assert.equal(release(rollback),'v81-rc221-shellguard');
 // package.json sert uniquement à importer le moteur ESM dans Node, hors manifest publié.
 cpSync('package.json',join(root,'package.json'));
 const {examMetadataIds,knownExamQuestion}=await import(pathToFileURL(join(root,'src/services/exam-metadata.js')));
 assert.equal(examMetadataIds.length,24);
 assert(knownExamQuestion('pt-BR-A1-1','exam-v1'));
 const {createRuntimeStorage}=await import(pathToFileURL(join(root,'src/services/runtime-storage.js')));
 const map=new Map([['lingua23completed','4'],['lingua-dev:lingua23completed','7']]);
 const raw={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const db=idbDouble(),locks={request:async(n,o,fn)=>fn({name:n})},make=()=>createRuntimeStorage(raw,db,'/Lingua/',locks);
 // La candidate utilise les clés historiques de main sans importer celles de develop.
 let s=make();assert(s.indexed);await s.initialize();assert.equal(s.getItem('lingua23completed'),'4');assert.equal(raw.getItem('indexed-runtime-established'),'1');await s.setItemAsync('lingua23completed','5');assert.equal(raw.getItem('lingua23completed'),'4');s.close();
 s=make();await s.initialize();assert.equal(s.getItem('lingua23completed'),'5');assert.equal(raw.getItem('lingua-dev:lingua23completed'),'7');raw.setItem('lingua23completed','6');await assert.rejects(s.setItemAsync('lingua23completed','8'),/Source historique modifiée/);s.close();
 const lost=createRuntimeStorage(raw,idbDouble(),'/Lingua/',locks);await assert.rejects(lost.initialize(),/disparue/);lost.close();
 console.log('Candidate production : migration, persistance, isolation, divergence et disparition simulées validées.');
}finally{rmSync(temp,{recursive:true,force:true});}
