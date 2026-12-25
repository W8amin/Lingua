import {test,expect} from './isolated-test.js';

const targets=['home','course','character','animations','account'];
const names=['Accueil','Formation','Personnage','Animations','Compte'];
const shell=p=>p.getByRole('navigation',{name:'Navigation principale'});
const current=(p,id)=>expect(shell(p).locator('[aria-current="page"]')).toHaveAttribute('data-shell-view',id);
const profile={domain:'Data et IA',job:'',goal:'',time:'3–5 h',level:'A0'};

// Partir d'un profil anonyme initialisé pour tester la vraie interface sans le tutoriel.
async function openHome(page,path='/Lingua/'){
  await page.addInitScript(p=>{
    if(!localStorage.getItem('lingua37intro'))localStorage.setItem('lingua37intro',JSON.stringify({done:true,created:true}));
    if(!localStorage.getItem('lingua32profiles'))localStorage.setItem('lingua32profiles',JSON.stringify({0:p,1:p,2:p}));
  },profile);
  await page.goto(path);
  // L'interface attend le moteur Three.js réel.
  await expect(shell(page)).toBeVisible({timeout:30000});
}
async function dimensions(page){
  return page.evaluate(()=>{
    const nav=document.getElementById('global-navigation'),box=nav.getBoundingClientRect();
    return {width:innerWidth,scroll:document.documentElement.scrollWidth,left:box.left,right:box.right,bottom:box.bottom};
  });
}
async function fit(page){
  const d=await dimensions(page);
  expect(d.scroll).toBeLessThanOrEqual(d.width+1);
  if(d.width>700){expect(d.left).toBeLessThanOrEqual(1);expect(d.right).toBeLessThan(d.width);}
  else {expect(d.right).toBeGreaterThanOrEqual(d.width-1);expect(d.bottom).toBeGreaterThan(0);}
}

test('V0.82.B : cinq destinations, compte réel, navigation clavier et responsive',async({page})=>{
  test.setTimeout(120000);
  await openHome(page);
  await expect(shell(page).getByRole('button')).toHaveCount(names.length);for(const name of names)await expect(shell(page).getByRole('button',{name,exact:true})).toBeVisible();
  await current(page,'home');await fit(page);
  await shell(page).getByRole('button',{name:'Formation',exact:true}).focus();
  await page.keyboard.press('Enter');await expect(page.locator('#coursePanel')).toBeVisible();await current(page,'course');await fit(page);
  await expect(page.locator('#formation30').getByRole('button',{name:/A1 ·/})).toBeVisible();
  await shell(page).getByRole('button',{name:'Personnage',exact:true}).click();
  await expect(page.locator('#collection')).toBeVisible();await current(page,'character');await fit(page);
  await shell(page).getByRole('button',{name:'Animations',exact:true}).click();
  await expect(page.locator('#lab')).toBeVisible();await current(page,'animations');await fit(page);
  await page.locator('#cos27').click();await current(page,'character');
  await page.locator('#ani27').click();await current(page,'animations');
  const account=shell(page).getByRole('button',{name:'Compte',exact:true});
  await account.click();
  const dialog=page.getByRole('dialog',{name:'Mon compte'});
  await expect(dialog.getByRole('heading',{name:'Mon compte'})).toBeFocused();
  await expect(dialog.getByRole('heading',{name:'Sauvegarde et données'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);await expect(account).toBeFocused();
  await shell(page).getByRole('button',{name:'Accueil',exact:true}).click();
  await current(page,'home');await expect(page.locator('#languages27')).toBeVisible();
});

test('V0.82.B : liens depuis la formation réelle, conservation des blocs et route filtrée',async({page})=>{
  test.setTimeout(120000);
  await openHome(page);
  await page.goto('/Lingua/pilot.html?lang=ja');
  await expect(shell(page)).toBeVisible();
  await expect(shell(page).getByRole('link')).toHaveCount(names.length);for(const name of names)await expect(shell(page).getByRole('link',{name,exact:true})).toBeVisible();
  await current(page,'course');await fit(page);
  await expect(page.locator('.lesson-body .lesson-block').first()).toBeVisible();
  await expect(page.locator('.ja-inline-romaji').first()).toBeVisible();
  const width=await page.locator('.lesson-body').evaluate(e=>({width:e.clientWidth,max:getComputedStyle(e).maxWidth}));
  expect(parseFloat(width.max)).toBeGreaterThan(300);expect(parseFloat(width.max)).toBeLessThan(800);
  await shell(page).getByRole('link',{name:'Animations'}).click();
  await expect(page).toHaveURL(/index\.html\?view=animations&lang=ja$/);
  await expect(page.locator('#lab')).toBeVisible();await current(page,'animations');await expect(page.locator('#dest')).toHaveValue('🇯🇵 Tokyo');
  await page.goto('/Lingua/index.html?view=https%3A%2F%2Fexample.com');
  await current(page,'home');await expect(page.locator('#languages27')).toBeVisible();
});

test('V0.82.B : navigation verrouillée en examen, concurrence et reprise dans develop',async({page,context})=>{
  test.setTimeout(120000);
  const path='/Lingua-dev/';
  await page.goto(path+'pilot.html');await expect(shell(page)).toBeVisible();
  const other=await context.newPage();await other.goto(path+'pilot.html?lang=ja');await expect(shell(other)).toBeVisible();
  await page.getByRole('button',{name:'Examen',exact:true}).click();
  await page.getByRole('button',{name:'Commencer l’examen'}).click();
  const field=page.locator('[data-exam-id]').first();
  await expect(field).toBeVisible();await expect(shell(page)).toBeHidden();await expect(shell(other)).toBeHidden();
  await expect(page.locator('#language')).toBeDisabled();await expect(page.locator('#pilot-return')).toBeHidden();
  await field.fill('brouillon V0.82.B');
  await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
  await other.goto(path+'index.html?view=account');
  await expect(other).toHaveURL(/pilot\.html/);await expect(shell(other)).toBeHidden();
  await expect(other.locator('[data-exam-id]').first()).toHaveValue('brouillon V0.82.B');
  await page.reload();await expect(shell(page)).toBeHidden();await expect(page.locator('[data-exam-id]').first()).toHaveValue('brouillon V0.82.B');
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Abandonner l’examen'}).click();
  await expect(shell(page)).toBeVisible();await expect(shell(other)).toBeVisible();
  await expect(page.locator('#pilot-return')).toBeVisible();await expect(other.locator('#language')).toBeEnabled();
});

test('V0.82.B : socle responsive sur dix largeurs dans pilot',async({page})=>{
  await page.goto('/Lingua/pilot.html?lang=es');await expect(shell(page)).toBeVisible();
  for(const width of [320,360,390,700,768,1024,1280,1440,1920,2560]){
    await page.setViewportSize({width,height:900});await fit(page);
    const count=await shell(page).locator('[data-shell-view]').count();expect(count).toBe(targets.length);
  }
  await expect(page.locator('.lesson-body')).toBeVisible();
});
