// Agrège uniquement des mesures complètes et finies ; aucune valeur manquante n'est remplacée par zéro.
export function summarize(rows, repetitions=5){
 const profiles=['desktop','mobile']; const metrics=['coldReadyMs','warmReadyMs','lessonReadyMs','courseMs','characterMs','characterRenderReadyMs','animationsMs','idleTaskMs','idleFrames','indexedWriteMs','indexedReadMs','coldTransferBytes','warmTransferBytes'];
 if(rows.length!==profiles.length*repetitions)throw Error('Nombre de mesures incorrect');
 return Object.fromEntries(profiles.map(profile=>{
 const group=rows.filter(r=>r.profile===profile);
 if(group.length!==repetitions||new Set(group.map(r=>r.iteration)).size!==repetitions||group.some(r=>!Number.isInteger(r.iteration)||r.iteration<1||r.iteration>repetitions))throw Error('Répétitions invalides');
 return [profile,Object.fromEntries(metrics.map(metric=>{
 const values=group.map(r=>r[metric]);if(values.some(v=>!Number.isFinite(v)||v<0))throw Error('Mesure invalide : '+metric);
 values.sort((a,b)=>a-b);const middle=Math.floor(values.length/2);return [metric,{min:values[0],median:values.length%2?values[middle]:(values[middle-1]+values[middle])/2,max:values.at(-1)}];
 }))];
 }));
}
