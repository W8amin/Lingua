// Les destinations de la navigation ne sont ni des routes de données ni des droits d'accès.
export const shellViews=Object.freeze([
  ['home','⌂','Accueil'],['course','▤','Formation'],['character','♙','Personnage'],
  ['animations','✧','Animations'],['account','⚙','Compte']
].map(Object.freeze));

// N'accepte que les destinations internes ; ne redirige jamais vers une URL fournie.
export function requestedShellView(search){
  const value=new URLSearchParams(search).get('view');
  return shellViews.some(([id])=>id===value)?value:'home';
}
const shellLanguages=['pt-BR','es','en','fr','it','ja'];
export function requestedShellLanguage(search){
  const value=new URLSearchParams(search).get('lang');
  return shellLanguages.includes(value)?value:null;
}
export function shellHref(view,language){
  const params=new URLSearchParams();
  if(view!=='home'&&shellViews.some(([id])=>id===view))params.set('view',view);
  if(shellLanguages.includes(language))params.set('lang',language);
  return './index.html'+(params.size?'?'+params:'');
}
// Les liens traversant les deux entrées conservent la langue choisie, sans créer de nouvelle clé.
export function setShellLanguage(nav,language){
  for(const link of nav.querySelectorAll('a[data-shell-view]'))link.href=shellHref(link.dataset.shellView,language);
}

// Navigation commune : actions locales sur l'accueil, liens vers l'entrée protégée depuis pilot.
export function mountShellNavigation(nav,{onView,onFollow,current='home'}={}){
  const doc=nav.ownerDocument;
  nav.replaceChildren();
  for(const [id,icon,label] of shellViews){
    const control=doc.createElement(onView?'button':'a');
    control.dataset.shellView=id;
    if(onView){
      control.type='button';
      control.dataset.page=id;
      control.addEventListener('click',()=>onView(id,control));
    }else{
      control.href=shellHref(id);
      if(onFollow)control.addEventListener('click',e=>onFollow(e,control));
    }
    if(id==='account'&&onView)control.setAttribute('aria-haspopup','dialog');
    const glyph=doc.createElement('span');glyph.className='shell-icon';glyph.setAttribute('aria-hidden','true');glyph.textContent=icon;
    control.append(glyph,doc.createTextNode(label));nav.append(control);
  }
  setShellCurrent(nav,current);
}

// Une seule destination courante, sauf le compte qui reste provisoirement une boîte de dialogue.
export function setShellCurrent(nav,view){
  for(const control of nav.querySelectorAll('[data-shell-view]')){
    const active=control.dataset.shellView===view;
    control.classList.toggle('active',active);
    if(active)control.setAttribute('aria-current','page');else control.removeAttribute('aria-current');
  }
}

// Le shell n'est rendu disponible qu'après lecture de l'état réel. Aucun contrôle de métier ici.
export function setShellAvailable(nav,available){
  nav.hidden=!available;
  nav.inert=!available;
  nav.ownerDocument.body.dataset.shellNav=available?'ready':'locked';
}
