import {enterProductionShell} from './services/production-shell.js';
import {pilotReader} from './services/pilot-storage-core.js';
import {getPageStorage,usesIndexedRuntime,preparePageRuntime} from './services/page-storage.js';
import {storageFailure} from './services/storage-recovery-ui.js';

await enterProductionShell();
const legacy=await preparePageRuntime();
// Le garde d'entrée consulte la même source de vérité que les écrans de formation.
const indexed=usesIndexedRuntime(location.pathname),runtime=indexed?getPageStorage():null;
let store,failed=false;
if(indexed){try{await runtime.initialize();store=pilotReader(()=>runtime.readPilot());}catch(e){failed=true;storageFailure(document.body,runtime,e);}}
else store=legacy.pilotStorage(localStorage,location.pathname);
function guard(){if(store?.activeExam()){document.body.inert=true;location.replace('./pilot.html');return true;}return false;}
function refresh(){if(runtime)runtime.refresh().then(guard).catch(()=>{});else guard();}
if(!failed){runtime?.subscribe(guard);window.addEventListener('storage',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh);if(!guard())import('./app.js');}
