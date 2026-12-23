import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateModule} from '../src/services/pedagogy.js';
for(const lang of ['pt-BR','es','en','ja']){const m=JSON.parse(fs.readFileSync(`content/${lang}/A1/module-01.json`));for(const key of ['targetVariants','frVariants']){const bad=structuredClone(m);bad.vocabulary[0][key]='invalid';assert.throws(()=>validateModule(bad),/Variantes/);bad.vocabulary[0][key]=[''];assert.throws(()=>validateModule(bad),/Variantes/);}validateModule(m);}
console.log('V0.79.1 : rejet des variantes mal formées dans les quatre catalogues');
