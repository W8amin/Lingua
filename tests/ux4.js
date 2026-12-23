import assert from 'node:assert/strict';import {readingParts,kanaRows} from '../src/services/japanese-display.js';import {groups} from '../src/services/japanese-writing.js';
assert.deepEqual(readingParts('学生です。','がくせいです。').parts,[{text:'学生',reading:'がくせい'},{text:'です。'}]);
assert.equal(readingParts('私は学生です。','わたしはがくせいです。').fallback,'わたしはがくせいです。');
assert.equal(readingParts('こんにちは','こんにちは').fallback,'');
for(const g of Object.values(groups))assert.deepEqual(kanaRows(g).flat(),g);
console.log('UX4: conservative ruby and kana inventory OK');
