import {assess} from './pedagogy.js';
export const correctionConfig=Object.freeze({provider:'rules',aiEnabled:false,contractVersion:1});
export function correctionRequest(activity,response,module={},mode='practice'){
 return {contractVersion:1,moduleId:module.id??null,language:module.language??null,level:module.level??null,objectives:[...(module.objectives??[])],mode,activityId:activity.id,skill:activity.section,kind:activity.kind,instruction:activity.prompt,acceptedAnswers:[...(activity.answers??[])],reference:activity.reference??null,audio:activity.audio??null,response:String(response??'')};
}
export function routeCorrection(activity,response,module={},mode='practice'){
 const request=correctionRequest(activity,response,module,mode);
 const result=assess(activity,request.response);
 return {...result,contractVersion:1,provider:'rules',providerVersion:'1',activityId:request.activityId,score:null,requiresSemanticEvaluation:activity.kind==='open'};
}

// Async extension point; no external provider enabled.
export async function routeCorrectionAsync(activity,response,module={},mode='practice'){return routeCorrection(activity,response,module,mode)}
