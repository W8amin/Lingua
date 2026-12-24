import assert from 'node:assert/strict';
import fs from 'node:fs';
import {shellViews,requestedShellView,requestedShellLanguage,shellHref} from '../src/services/shell-navigation.js';
assert.deepEqual(shellViews.map(([id])=>id),['home','course','character','animations','account']);
for(const [id] of shellViews){
 assert.equal(requestedShellView('?view='+id),id);
 assert.equal(shellHref(id),id==='home'?'./index.html':'./index.html?view='+id);
}
for(const input of ['','?view=explore','?view=https://example.com','?view=__proto__','?view=//example.com','?view=javascript:alert(1)']){
 assert.equal(requestedShellView(input),'home');
}
assert.equal(shellHref('https://example.com'),'./index.html');
assert.equal(shellHref('course','ja'),'./index.html?view=course&lang=ja');
assert.equal(requestedShellLanguage('?lang=ja'),'ja');
assert.equal(requestedShellLanguage('?lang=https://example.com'),null);
assert.equal(shellHref('course','javascript:alert(1)'),'./index.html?view=course');
for(const file of ['index.html','pilot.html']){
 const html=fs.readFileSync(file,'utf8');
 assert(html.includes('id="global-navigation"'));
 assert(html.includes('data-shell-nav="locked"'));
 assert(html.includes('./styles/shell.css'));
}
const sw=fs.readFileSync('sw.js','utf8');
for(const path of ['./styles/shell.css','./src/services/shell-navigation.js'])assert(sw.includes(JSON.stringify(path)));
console.log('Navigation commune : cinq destinations, liste blanche des routes et précache vérifiés.');
