import {cpSync,rmSync,mkdirSync,existsSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
// Produit un dossier statique neuf, sans toucher au checkout ni aux sauvegardes.
const root=resolve(process.argv[2]||'');
if(!process.argv[2]||existsSync(root))throw Error('Indiquer un dossier de sortie inexistant');
mkdirSync(root,{recursive:true});
for(const name of ['src','content','styles','assets','index.html','pilot.html','sw.js','manifest.webmanifest','icon-192.png','icon-512.png'])cpSync(name,join(root,name),{recursive:true});
// Le PNG historique reste dans le dépôt pour les tests de migration, pas dans la candidate.
rmSync(join(root,'assets/concept.png'));
execFileSync(process.execPath,['scripts/prepare-production.mjs',root,'--candidate'],{stdio:'inherit'});
// Le manifeste permet de comparer exactement la copie testée et celle publiée.
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
const manifest=files(root).sort().map(p=>`${createHash('sha256').update(readFileSync(p)).digest('hex')}  ${relative(root,p).replaceAll('\\','/')}`).join('\n')+'\n';
writeFileSync(join(root,'SHA256SUMS.txt'),manifest);
console.log('Copie candidate prête pour recette, pas pour publication automatique.');
