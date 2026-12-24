import { counts39 } from "./progression.js";
/* Détermine le niveau d’immersion. */ function level58(i,n){let end=0;for(let j=0;j<5;j++){end+=counts39[i][j];if(n<=end)return j}return 0}

export { level58 };
