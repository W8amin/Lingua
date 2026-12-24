/* Vérifie les conditions de réussite historiques. */ function pass43(scores){return scores.length===6&&scores.every((v,j)=>Number.isFinite(v)&&v>=[12,15,12,9,6,9][j]&&v<=[20,20,20,15,10,15][j])&&scores.reduce((a,b)=>a+b,0)>=80}

export { pass43 };
