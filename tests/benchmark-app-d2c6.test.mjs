import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,counts} from '../scripts/benchmark-app-d2c6-fixtures.mjs';
for(const [profile,n,a] of [['new',0,0],['regular',5,5],['advanced',24,24],['intensive',24,1000]])test(profile,()=>assert.deepEqual(counts(fixture(profile)),{rewards:n,proofs:n,attempts:a}));
test('profil inconnu refusé',()=>assert.throws(()=>fixture('unknown')));
