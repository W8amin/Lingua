import assert from 'node:assert/strict';
import {equivalent46,openReview48} from '../src/engines/correction.js';
import {pass43} from '../src/engines/exam.js';
import {chain,access,counts39} from '../src/engines/progression.js';
import {level58} from '../src/engines/immersion.js';
import {catalog,angles} from '../src/engines/animation.js';
import {schedule} from '../src/engines/rewards.js';
import fs from 'node:fs';
for(const [a,b,l,strict,expected] of [['I am','I’m','en',false,true],['obrigada','obrigado','pt',false,true],['autobús','bus','es',false,true],['je voudrais','j’aimerais','fr',false,true],['I am','I’m','en',true,false],['I am','I am not','en',false,false],['','hola','es',false,false]])assert.equal(equivalent46(a,b,l,strict),expected);
assert.equal(openReview48('','en').score,0);
assert.equal(pass43([20,20,20,15,10,15]),true);assert.equal(pass43([20,14,20,15,10,15]),false);assert.equal(pass43([12,15,12,9,6,9]),false);assert.equal(pass43([20,20,20,15,10,16]),false);
for(let i=0;i<3;i++){let total=counts39[i].reduce((a,b)=>a+b);for(let n=0;n<=total;n++){let passed=(j,k)=>j===i&&k<=n;assert.equal(chain(i,passed),n);assert.equal(access(i,n+1,passed),n<total);assert.equal(access(i,n+2,passed),false);for(let j=0;j<3;j++)assert.equal(access(i,101+j,passed),n>=[[22,54,Infinity],[20,36,52],[26,44,62]][i][j]);}let start=1;for(let j=0;j<5;j++){assert.equal(level58(i,start),j);start+=counts39[i][j];assert.equal(level58(i,start-1),j);}}
for(let i=0;i<catalog.length;i++)for(let j=0;j<=20;j++){let pose=angles(i,catalog[i][2]*j/20);assert.ok(Object.values(pose).flat().every(Number.isFinite));}
assert.deepEqual(schedule(0,1,[{name:'Casquette',category:'Accessoires'},{name:'Bellingham',category:'Animations'}],{}).map(x=>x.slice(0,2)),[['Casquette','object'],['Bellingham','animation']]);
for(const f of fs.readdirSync('src/engines'))assert.ok(fs.readFileSync('sw.js','utf8').includes('./src/engines/'+f));
console.log('Moteurs : 7 corrections, 4 barèmes, 219 états de progression, 30 bornes de niveau, 525 poses, récompenses et cache : OK');
