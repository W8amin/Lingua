import {test} from 'node:test';import assert from 'node:assert/strict';import {summarize} from '../scripts/benchmark-app-d1-summary.mjs';
const metrics=['coldReadyMs','warmReadyMs','lessonReadyMs','courseMs','characterMs','characterRenderReadyMs','animationsMs','idleTaskMs','idleFrames','indexedWriteMs','indexedReadMs','coldTransferBytes','warmTransferBytes'];
const rows=()=>['desktop','mobile'].flatMap(profile=>Array.from({length:5},(_,i)=>({profile,iteration:i+1,...Object.fromEntries(metrics.map(m=>[m,i+1]))})));
test('médiane et bornes',()=>assert.deepEqual(summarize(rows()).desktop.coldReadyMs,{min:1,median:3,max:5}));
test('mesure manquante',()=>assert.throws(()=>summarize(rows().slice(1))));
test('doublon',()=>{const r=rows();r[0].iteration=2;assert.throws(()=>summarize(r));});
test('NaN',()=>{const r=rows();r[0].coldReadyMs=NaN;assert.throws(()=>summarize(r));});
test('négatif',()=>{const r=rows();r[0].idleTaskMs=-1;assert.throws(()=>summarize(r));});
test('profil inconnu',()=>{const r=rows();r[0].profile='unknown';assert.throws(()=>summarize(r));});
