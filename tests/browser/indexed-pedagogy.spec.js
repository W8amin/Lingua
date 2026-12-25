import {test} from './isolated-test.js';
import {exerciseIndexedPedagogy} from '../indexed-pedagogy-browser.mjs';
// Recette native : les moteurs restent locaux ; aucun CDN ni réseau externe n’est nécessaire.
test('D.1 IndexedDB natif : migration et concurrence',async({browser})=>{await exerciseIndexedPedagogy(browser)});
