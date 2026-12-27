import {examIndex} from './exam-index.generated.js';

// Métadonnées indépendantes des questions complètes : ne constituent jamais une preuve de réussite.
const ids=Object.freeze(Object.keys(examIndex));
const rewards=new Set(ids.map(id=>examIndex[id].rewardKey));
const questions=new Map(ids.map(id=>[id,new Set(examIndex[id].questionIds)]));
export const examMetadataIds=ids;
export const examMetadata=id=>typeof id==='string'&&Object.hasOwn(examIndex,id)?examIndex[id]:null;
export const knownExamQuestion=(id,question)=>questions.get(id)?.has(question)===true;
export const knownExamReward=reward=>rewards.has(reward);
// Le contrôle des prérequis suppose un ensemble de récompenses déjà vérifiées par le stockage.
export function metadataPrerequisitesMet(id,earned){
 const meta=examMetadata(id);
 return !!meta&&earned instanceof Set&&meta.requiredRewards.every(reward=>earned.has(reward));
}

// Le bilan actuel est identifié par l'index, sans charger ses questions.
export function blockExamId(language,level='A1',number=1){
 if(typeof language!=='string'||typeof level!=='string'||!Number.isInteger(number))return null;
 const id=`${language}-${level}-block-${number}`;
 return examMetadata(id)?.kind==='block'?id:null;
}
