import {assess} from './pedagogy.js';
export const correctionConfig=Object.freeze({provider:'rules',aiEnabled:false,contractVersion:1});
/* Prépare les données nécessaires à la correction. */ export function correctionRequest(activity,response,module={},mode='practice'){
 return {contractVersion:1,moduleId:module.id??null,language:module.language??null,level:module.level??null,objectives:[...(module.objectives??[])],mode,activityId:activity.id,skill:activity.section,kind:activity.kind,instruction:activity.prompt,acceptedAnswers:[...(activity.answers??[])],reference:activity.reference??null,audio:activity.audio??null,response:String(response??'')};
}
/* Oriente la réponse vers le correcteur local. */ export function routeCorrection(activity,response,module={},mode='practice'){
 const request=correctionRequest(activity,response,module,mode);
 const result=assess(activity,request.response);
 return {...result,contractVersion:1,provider:'rules',providerVersion:'1',activityId:request.activityId,score:null,requiresSemanticEvaluation:activity.kind==='open'};
}

// Async extension point; no external provider enabled.
/* Expose la correction via une interface asynchrone. */ export async function routeCorrectionAsync(activity,response,module={},mode='practice'){return routeCorrection(activity,response,module,mode)}
