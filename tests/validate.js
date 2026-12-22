
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

for(const dir of ['src','content','tests'])
  for(const f of fs.readdirSync(dir,{recursive:true}).filter(x=>x.endsWith('.js')))
    execFileSync(process.execPath,['--check',`${dir}/${f}`]);

execFileSync(process.execPath,['--check','sw.js']);

for(const m of fs.readFileSync('index.html','utf8').matchAll(/(?:src|href)="(\.\/[^" ]+)"/g))
  assert.ok(fs.existsSync(m[1]),m[1]);

console.log('Syntaxe et chemins : OK');
