const counts39=[[10,12,14,18,18],[10,10,12,16,16],[12,14,16,18,20]], levels39=['A1','A2','B1','B2','C1'];
export { counts39, levels39 };
/* Construit la chaîne de progression. */ export function chain(i, passed39){let n=0,total=counts39[i]?.reduce((a,b)=>a+b,0)||0;while(n<total&&passed39(i,n+1))n++;return n}
/* Vérifie l’accès au parcours. */ export function access(i,n,passed39){if(!counts39[i]||!Number.isInteger(n)||n<1)return false;let done=chain(i,passed39);if(n>=101){let limits=[[22,54],[20,36,52],[26,44,62]][i];return n-101<limits.length&&done>=limits[n-101]}return n<=counts39[i].reduce((a,b)=>a+b,0)&&n<=done+1}
