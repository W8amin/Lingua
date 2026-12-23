// Télécharge une sauvegarde JSON sans modifier aucune source locale.
export function downloadStorageCopy(data,label){
  const blob=new Blob([JSON.stringify({app:'Lingua',schema:3,exportedAt:new Date().toISOString(),data},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='lingua-'+label+'-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
// Mode bloqué : on conserve les deux sources et laisse l'utilisateur récupérer chaque copie séparément.
export function storageFailure(container,storage,error){
  container.replaceChildren();const title=document.createElement('h2');title.textContent='Sauvegarde à protéger';container.append(title);
  const text=document.createElement('p');text.textContent=error?.message||'Stockage indisponible.';container.append(text);
  const explanation=document.createElement('p');explanation.textContent='Aucune fusion ni suppression automatique. Ferme les anciennes pages de Língua. Exporte les copies avant toute restauration.';container.append(explanation);
  const status=document.createElement('p');status.setAttribute('role','status');container.append(status);
  for(const [kind,label] of [['historical','Exporter la source historique'],['indexed','Exporter la source IndexedDB']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{const copies=await storage.emergencyCopies();if(!copies[kind])throw Error(copies[kind+'Error']||'Copie indisponible');downloadStorageCopy(copies[kind],kind);status.textContent='Export préparé.';}catch(e){status.textContent=e.message;}finally{b.disabled=false;}};container.append(b);
  }
  const retry=document.createElement('button');retry.type='button';retry.textContent='Recharger';retry.onclick=()=>location.reload();container.append(retry);
}
