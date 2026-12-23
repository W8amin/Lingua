import assert from 'node:assert/strict';
import {groups} from '../src/services/japanese-writing.js';
import {strokeData} from '../src/services/japanese-strokes.js';
import {strokesFor} from '../src/services/stroke-guide.js';
assert.deepEqual(strokesFor({symbol:'?',strokes:['M0 0 L1 1']}),[]);
for(const items of Object.values(groups))for(const item of items){const d=strokeData[item.symbol];assert(d,`Données officielles manquantes : ${item.symbol}. Exécuter tools/import-kanjivg.py`);assert(d.paths.length>0);assert.equal(d.paths.length,d.labels.length);assert(d.paths.every(p=>/^M/i.test(p)));assert(d.labels.every(p=>p.length===2&&p.every(Number.isFinite)));}
assert.equal(Object.keys(strokeData).length,97);
console.log('97 guides de référence présents.');
