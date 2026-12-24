import assert from 'node:assert/strict';
import {groups,matches,choices} from '../src/services/japanese-writing.js';
for(const k of ['hiragana','katakana']){assert.equal(groups[k].length,46);assert.equal(new Set(groups[k].map(x=>x.symbol)).size,46);assert.equal(groups[k].at(-1).reading,'n')}
for(const items of Object.values(groups))for(const [i,item] of items.entries()){assert(matches(item,item.reading));assert(!matches(item,''));assert.equal(new Set(choices(items,i)).size,4);assert(choices(items,i).includes(item));}
assert.equal(groups.kanji.length,5);assert(groups.kanji.every(x=>x.romaji&&!x.strokes));console.log('Japanese writing: 92 kana, 5 kanji, recognition checks OK');
