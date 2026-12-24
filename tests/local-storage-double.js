// Double LocalStorage complet : conserve les valeurs et le témoin de migration entre lectures.
export function localStorageDouble(){
 const data=new Map();
 return {get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k))};
}
