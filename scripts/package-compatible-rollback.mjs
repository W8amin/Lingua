import {mkdirSync,existsSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Restaure les octets exacts de la candidate IndexedDB de référence, sans rebuild
// ni dépendance à un fichier applicatif du checkout courant.
const root=resolve(process.argv[2]||'');
if(!process.argv[2]||existsSync(root))throw Error('Indiquer un dossier de sortie inexistant');
const fixture='tests/fixtures/v81-indexeddb-reference';
const manifest=JSON.parse(readFileSync(fixture+'-manifest.json'));
function list(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const p=join(dir,e.name);if(e.isDirectory())return list(p);if(!e.isFile())throw Error('Fichier non statique : '+p);return [relative(root,p).replaceAll('\\','/')];
});}
mkdirSync(root,{recursive:true});
try{
 execFileSync('tar',['-xzf',resolve(fixture+'.tar.gz'),'-C',root]);
 assert.deepEqual(list(root).sort(),Object.keys(manifest.files).sort(),'Contenu du repli inattendu');
 for(const [file,{sha256}] of Object.entries(manifest.files))
  assert.equal(createHash('sha256').update(readFileSync(join(root,file))).digest('hex'),sha256,file);
 console.log('Repli IndexedDB de référence restauré et vérifié : '+manifest.release);
}catch(e){rmSync(root,{recursive:true,force:true});throw e;}
