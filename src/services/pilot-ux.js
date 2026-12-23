/* Mélange une copie des éléments. */ export function shuffled(items,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export const locales={'pt-BR':'pt-BR',es:'es-ES',en:'en-GB',ja:'ja-JP'};
export const accents={'pt-BR':'áàâãéêíóôõúç',es:'áéíóúüñ¿¡',en:'’',ja:''};
