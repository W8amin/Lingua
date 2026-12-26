import {test,expect} from './isolated-test.js';
import {seedProofs} from './seed-proof.js';
const cdn='**/three@0.170.0/**';
const nav=page=>page.getByRole('navigation',{name:'Navigation principale'});
async function open(page){
  await page.addInitScript(()=>{if(sessionStorage.getItem('d2b-seeded'))return;sessionStorage.setItem('d2b-seeded','1');localStorage.setItem('lingua-dev:lingua37intro',JSON.stringify({done:true,created:true}));localStorage.setItem('lingua-dev:lingua32profiles',JSON.stringify({0:{level:'A0',time:'3–5 h'}}));});
  await page.goto('/Lingua-dev/');
  await expect(page.locator('#runtime-ready')).toBeAttached();
  await expect(nav(page)).toBeVisible();
}
// Interdit le CDN : la carte SVG, le compte et l'accès au vrai pilote restent indépendants.
test('D.2.B : accueil et formation accessibles sans Three.js',async({page})=>{
  const requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(cdn,route=>{requests.push(route.request().url());return route.abort();});
  await open(page);
  await expect(page.locator('#view canvas')).toHaveCount(0);
  await nav(page).getByRole('button',{name:'Compte',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Mon compte'})).toBeVisible();
  await page.keyboard.press('Escape');
  await nav(page).getByRole('button',{name:'Formation',exact:true}).click();
  await expect(page.locator('#map25 svg')).toBeVisible();
  await expect(page.locator('#formation30')).toBeVisible();
  expect(requests).toEqual([]);
  await nav(page).getByRole('button',{name:'Personnage',exact:true}).click();
  await expect(page.locator('#error')).toContainText('Moteur 3D indisponible');
  expect(requests.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
  await nav(page).getByRole('button',{name:'Accueil',exact:true}).click();
  await expect(page.locator('#languages27')).toBeVisible();
  await nav(page).getByRole('button',{name:'Formation',exact:true}).click();
  await expect(page.locator('#map25 svg')).toBeVisible();
  await page.goto('/Lingua-dev/pilot.html');
  await expect(page.locator('#save-status')).toContainText('IndexedDB active');
});
// Dépendance retardée : changer de vue pendant son chargement ne réactive pas le personnage.
test('D.2.B : chargement unique, navigation concurrente et rendu 3D réel',async({page})=>{
  test.setTimeout(120000);
  let release;const gate=new Promise(resolve=>{release=resolve;});
  let requested=0;await page.route(cdn,async route=>{requested++;await gate;await route.continue();});
  try{
    await open(page);
    expect(requested).toBe(0);
    await nav(page).getByRole('button',{name:'Personnage',exact:true}).click();
    await expect.poll(()=>requested).toBeGreaterThan(0);
    await expect(page.locator('#view')).toHaveAttribute('aria-busy','true');
    await nav(page).getByRole('button',{name:'Accueil',exact:true}).click();
    release();
    await expect(page.locator('#view canvas')).toHaveCount(1,{timeout:30000});
    await expect(page.locator('#view')).not.toHaveAttribute('aria-busy','true');
    await expect(nav(page).locator('[aria-current="page"]')).toHaveAttribute('data-shell-view','home');
    const count=requested;
    await nav(page).getByRole('button',{name:'Personnage',exact:true}).click();
    await expect(page.locator('#view canvas')).toBeVisible();
    await expect(page.locator('#collectionGrid img').first()).toHaveAttribute('src',/^data:image\/png/);
    await nav(page).getByRole('button',{name:'Animations',exact:true}).click();
    const walk=page.locator('#labCatalog').getByRole('button',{name:'Marche',exact:true});
    await walk.click();
    await expect(walk).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#labAngles input').first()).toBeAttached();
    expect(requested).toBe(count);
  }finally{release();}
});

// Le parcours ayant une preuve officielle conserve la miniature et le lien de récompense.
test('D.2.B : carte brésilienne avec récompense acquise',async({page})=>{
  test.setTimeout(120000);
  let requested=0;page.on('request',r=>{if(r.url().includes('three@0.170.0/'))requested++;});
  await seedProofs(page,'pt-BR',1,'/Lingua-dev/');
  await open(page);
  expect(requested).toBe(0);
  await nav(page).getByRole('button',{name:'Formation',exact:true}).click();
  const reward=page.locator('#map25 [data-reward="0"] image');
  await expect(reward).toHaveAttribute('href',/^data:image\/png/,{timeout:30000});
  expect(requested).toBeGreaterThan(0);
  await expect(page.locator('#map25 svg')).toBeVisible();
});
