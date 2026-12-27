// Façade synchrone conservée pour les anciens clients et les outils.
import {valid,parseBackup} from './storage.js';
import {createIndexedPedagogyCore,encodePedagogyWithValidator} from './indexed-pedagogy-core.js';
export {criticalKeys,decodePedagogy} from './indexed-pedagogy-core.js';
export const encodePedagogy=(data,options)=>encodePedagogyWithValidator(data,options,valid);
export const createIndexedPedagogy=(raw,idb,path,options)=>createIndexedPedagogyCore(raw,idb,path,options,{valid,parseBackup});
