// Associe la validation provisoire au contexte révocable, jamais à une option de l’écran.
const validators=new WeakMap();
export function bindMutationValidator(context,validate){validators.set(context,validate);}
export function mutationValidator(context){return validators.get(context);}
