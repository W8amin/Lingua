import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const langs=['pt-BR','es','en']; const counts=[72,64,80];
for (let i=0;i<3;i++){for(const n of ['tracks52','context54','pedagogy57']){const d=(await import(`../content/${langs[i]}/${n}.js`)).default; assert.equal(d.length,counts[i],`${langs[i]} ${n}`); assert.ok(d.every(Boolean));} const sec=(await import(`../content/${langs[i]}/secretContext54.js`)).default;assert.equal(sec.length,[2,3,3][i]);}
for(const dir of ['src','content','tests'])for(const f of fs.readdirSync(dir,{recursive:true}).filter(x=>x.endsWith('.js')))execFileSync(process.execPath,['--check',`${dir}/${f}`]);
execFileSync(process.execPath,['--check','sw.js']);
for(const m of fs.readFileSync('index.html','utf8').matchAll(/(?:src|href)="(\.\/[^" ]+)"/g))assert.ok(fs.existsSync(m[1]),m[1]);
console.log('216 modules, 8 descriptions secrètes, syntaxe et chemins : OK');
