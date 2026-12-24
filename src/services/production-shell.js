// Ce mode est activé uniquement par le constructeur de la candidate de production.
const PRODUCTION_CANDIDATE=false;
const RELEASE='v81-rc221-shellguard';
let confirmedController;
const inBrowser=()=>typeof document!=='undefined';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const workerUrl=()=>new URL('../../sw.js',import.meta.url);
function exchange(worker){
  if(!worker)return Promise.resolve(null);
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
    const timer=setTimeout(()=>finish(null),1500);
    channel.port1.onmessage=e=>finish(e.data);
    try{worker.postMessage({type:'lingua-shell-identity'},[channel.port2]);}catch{finish(null);}
  });
}
function matches(worker,reply){
  return worker?.scriptURL===workerUrl().href&&reply?.release===RELEASE&&reply?.scope===new URL('./',workerUrl()).href;
}
// Un ancien module chargé par le SW historique ne peut pas déclencher IndexedDB
// simplement parce qu'il reçoit le nouveau storage.js depuis le réseau.
export function assertProductionShell(){
  if(PRODUCTION_CANDIDATE&&inBrowser()&&(!confirmedController||confirmedController!==navigator.serviceWorker?.controller))
    throw Error('Mise à jour de Língua : shell de production non confirmé.');
}
function show(message){
  const host=document.querySelector('#pilot')||document.body;
  const title=document.createElement('h2');title.textContent='Mise à jour de Língua';
  const info=document.createElement('p');info.setAttribute('role','status');info.textContent=message;
  const retry=document.createElement('button');retry.type='button';retry.textContent='Réessayer la mise à jour';retry.onclick=()=>{try{sessionStorage.removeItem('lingua-shell-reload');}catch{}location.reload();};
  host.replaceChildren(title,info,retry);
  const status=document.querySelector('#save-status');if(status)status.textContent=message;
  const language=document.querySelector('#language');if(language)language.disabled=true;
}
// Aucune donnée n'est ouverte avant le contrôle du SW et des clients hors de son contrôle.
export async function enterProductionShell(){
  if(!PRODUCTION_CANDIDATE||!inBrowser())return;
  const sw=navigator.serviceWorker;
  const block=message=>{show(message);throw Error(message);};
  if(!sw)return block('Le service worker est indisponible. Aucune migration n’a été lancée.');
  const controller=sw.controller,reply=await exchange(controller);
  if(matches(controller,reply)){
    if(reply.uncontrolled!==0)return block('Ferme toutes les autres pages de Língua, puis réessaie. Aucune migration n’a été lancée sur cette page.');
    if(controller!==sw.controller)return block('Le shell vient de changer. Réessaie la mise à jour.');
    try{sessionStorage.removeItem('lingua-shell-reload');}catch{}confirmedController=controller;return;
  }
  show('Installation de la nouvelle version. Aucune migration n’a été lancée.');
  try{
    const registration=await Promise.race([sw.register(workerUrl(),{updateViaCache:'none'}),delay(12000).then(()=>{throw Error('installation trop longue');})]);
    // Sans ancien contrôleur, un premier chargement doit être suivi d'un chargement contrôlé.
    // Ne jamais forcer skipWaiting : la version historique conserve ses clients jusqu'à leur fermeture.
    if(!controller){
      const ready=await Promise.race([sw.ready,delay(12000).then(()=>null)]);
      const active=ready?.active;
      if(matches(active,await exchange(active))&&!sessionStorage.getItem('lingua-shell-reload')){sessionStorage.setItem('lingua-shell-reload','1');location.reload();await new Promise(()=>{});}
    }else{
      // register() peut renvoyer une inscription existante sans avoir fini la recherche de mise à jour.
      await Promise.race([registration.update(),delay(12000)]).catch(()=>{});
    }
  }catch{return block('Installation indisponible. Vérifie la connexion puis réessaie. Aucune migration n’a été lancée.');}
  return block('Ferme toutes les pages et fenêtres de Língua, puis rouvre l’application. Aucune migration n’a été lancée sur cette page.');
}
