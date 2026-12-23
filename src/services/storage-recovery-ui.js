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
  if(storage.rawDiagnostic){
    const b=document.createElement('button');b.type='button';b.textContent='Exporter le diagnostic IndexedDB brut';
    b.onclick=async()=>{b.disabled=true;try{
      const data=await storage.rawDiagnostic();
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
      a.href=url;a.download='lingua-indexed-diagnostic.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent='Diagnostic préparé. Ce fichier technique ne peut pas être importé comme progression.';
    }catch(e){status.textContent=e.message;}finally{b.disabled=false;}};container.append(b);
  }
  // Un diagnostic explicite fige la révision et la copie historique avant tout choix.
  if(storage.indexed&&storage.lockSupported&&storage.previewReconciliation){
    const choices=document.createElement('section'),diagnostic=document.createElement('button');
    diagnostic.type='button';diagnostic.textContent='Comparer et réconcilier les sauvegardes';container.append(diagnostic,choices);
    diagnostic.onclick=async()=>{
      diagnostic.disabled=true;choices.replaceChildren();status.textContent='Comparaison en cours…';
      try{
        const preview=await storage.previewReconciliation();
        const description=document.createElement('p');description.textContent='Le choix conserve une source entière, sans fusion. Les deux copies seront archivées localement.';choices.append(description);
        // Les chiffres sont descriptifs, pas une certification de la source historique.
        for(const [kind,label] of [['indexed','IndexedDB'],['historical','Historique']]){
          const data=preview[kind],line=document.createElement('p');let detail='';
          try{const p=JSON.parse(data['lingua-pilot-v1']||'{"answers":{},"successProofs":{}}');const fields=Object.keys(p.answers||{}).filter(k=>['practice','exam'].includes(JSON.parse(k)[1])).length;detail=' · '+fields+' champs de réponse · '+Object.keys(p.successProofs||{}).length+' preuves présentes';}catch{detail=' · détails pédagogiques illisibles';}
          line.textContent=label+' : '+Object.keys(data).length+' clés'+detail;choices.append(line);
        }
        if(preview.indexedExam||preview.historicalProblem){const warning=document.createElement('p');warning.textContent=preview.indexedExam?'Un examen est actif dans IndexedDB : seule sa conservation est autorisée.':'La source historique est invalide : seule IndexedDB peut être conservée.';choices.append(warning);}
        for(const [kind,label] of [['indexed','Conserver IndexedDB'],['historical','Utiliser la source historique']]){
          const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=kind==='historical'&&(preview.indexedExam||!!preview.historicalProblem);
          b.onclick=async()=>{
            if(!window.confirm('Confirmer : '+label+' ? La source non choisie ne sera plus utilisée pour la progression active. Les deux copies seront archivées.'))return;
            diagnostic.disabled=true;for(const btn of choices.querySelectorAll('button'))btn.disabled=true;status.textContent='Réconciliation en cours…';
            try{await storage.reconcile(kind,preview);status.textContent='Réconciliation enregistrée. Recharge Língua pour reprendre.';choices.replaceChildren();}
            catch(e){status.textContent=e.message;choices.replaceChildren();}
            finally{diagnostic.disabled=false;}
          };choices.append(b);
        }
        status.textContent='Choisis une source après avoir exporté les deux copies.';
      }catch(e){status.textContent=e.message;}finally{diagnostic.disabled=false;}
    };
  }
  // Le fichier doit être sélectionné et confirmé explicitement ; le service refuse toute base non vide.
  if(storage.indexed&&storage.lockSupported&&storage.previewExternalRecovery&&/IndexedDB disparue|sans marqueur/.test(error?.message||'')){
    const section=document.createElement('section'), heading=document.createElement('h3');
    heading.textContent='Récupérer une sauvegarde externe';section.append(heading);
    const help=document.createElement('p');help.textContent='Uniquement si la base IndexedDB est vide. Choisis un export JSON Lingua valide. Les données plus récentes que ce fichier ne pourront pas être récupérées.';section.append(help);
    const picker=document.createElement('input');picker.type='file';picker.accept='.json,application/json';picker.setAttribute('aria-label','Sauvegarde externe JSON');section.append(picker);
    const previewButton=document.createElement('button');previewButton.type='button';previewButton.textContent='Vérifier la sauvegarde externe';section.append(previewButton);
    const result=document.createElement('p');result.setAttribute('role','status');section.append(result);
    const accept=document.createElement('button');accept.type='button';accept.textContent='Restaurer la sauvegarde externe';accept.disabled=true;section.append(accept);
    picker.onchange=()=>{accept.disabled=true;result.textContent='';};
    previewButton.onclick=async()=>{
      accept.disabled=true;picker.disabled=true;previewButton.disabled=true;
      try{
        const file=picker.files?.[0];if(!file||file.size>64*1024*1024)throw Error('Fichier absent ou trop volumineux (64 Mio maximum)');
        const preview=await storage.previewExternalRecovery(JSON.parse(await file.text()));
        result.textContent=preview.keys+' clés valides · '+preview.historicalKeys+' clés historiques conservées'+(preview.activeExam?' · examen à reprendre':'');accept.disabled=false;
      }catch(e){result.textContent=e.message;}finally{picker.disabled=false;previewButton.disabled=false;}
    };
    accept.onclick=async()=>{
      if(!window.confirm('Restaurer ce fichier dans la base vide ? La progression postérieure à cet export ne sera pas récupérable.'))return;
      picker.disabled=true;previewButton.disabled=true;accept.disabled=true;
      try{await storage.recoverExternal();result.textContent='Sauvegarde externe enregistrée. Recharge Língua pour reprendre.';}
      catch(e){result.textContent=e.message;picker.disabled=false;previewButton.disabled=false;}
    };container.append(section);
  }
  const retry=document.createElement('button');retry.type='button';retry.textContent='Recharger';retry.onclick=()=>location.reload();container.append(retry);
}
