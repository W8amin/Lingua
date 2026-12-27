// Façade historique : seul ce chemin utilise le référentiel synchrone.
import {valid} from './storage.js';
import {officialGrade} from './official-grading.js';
import {createPilotStorageCore} from './pilot-storage-core.js';
export {pilotKey,pilotReader} from './pilot-storage-core.js';
export const pilotStorage=(raw,path,onError,options)=>createPilotStorageCore(raw,path,onError,options,{valid,officialGrade});
