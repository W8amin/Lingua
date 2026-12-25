import {test,expect} from './isolated-test.js';
// Vérifie les sept écrans réels à chaque largeur, sans valider artificiellement de module.
const widths=[320,390,700,768,1024,1100,1440,1920,2560,3840];
const nav=page=>page.getByRole('navigation',{name:'Navigation principale'});
async function check(page,name,selector){
  await expect(page.locator(selector).first(),name).toBeVisible();
  for(const width of widths){
    await page.setViewportSize({width,height:900});
    const dim=await page.locator(selector).first().evaluate(e=>{
      const r=e.getBoundingClientRect();
      return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,left:r.left,right:r.right,width:r.width};
    });
    expect(dim.scroll,name+' à '+width+' px : document').toBeLessThanOrEqual(dim.viewport+1);
    expect(dim.left,name+' à '+width+' px : bord gauche').toBeGreaterThanOrEqual(-1);
    expect(dim.right,name+' à '+width+' px : bord droit').toBeLessThanOrEqual(dim.viewport+1);
    expect(dim.width).toBeGreaterThan(0);
  }
  await page.setViewportSize({width:1440,height:900});
}
test('V0.82.G : sept écrans réels, de 320 à 3840 px',async({page})=>{
  test.setTimeout(180000);
  await page.addInitScript(()=>{
    if(!localStorage.getItem('lingua37intro'))localStorage.setItem('lingua37intro',JSON.stringify({done:true,created:true}));
    if(!localStorage.getItem('lingua32profiles'))localStorage.setItem('lingua32profiles',JSON.stringify({0:{level:'A0',time:'3–5 h'}}));
  });
  await page.goto('/Lingua/');
  await expect(nav(page)).toBeVisible({timeout:30000});
  await check(page,'Accueil','#languages27');
  for(const [name,selector] of [['Formation','#coursePanel'],['Personnage','#collection'],['Animations','#lab']]){
    await nav(page).getByRole('button',{name,exact:true}).click();
    await check(page,name,selector);
  }
  const account=nav(page).getByRole('button',{name:'Compte',exact:true});await account.click();
  const dialog=page.getByRole('dialog',{name:'Mon compte'});
  await check(page,'Compte','.account82 .sheet35');
  // Le focus reste dans le dialogue et revient au déclencheur.
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(e=>e.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(account).toBeFocused();
  await page.goto('/Lingua/pilot.html?lang=ja');
  await expect(page.locator('.lesson-body')).toBeVisible();
  await expect(page.locator('.ja-inline-romaji').first()).toBeVisible();
  await check(page,'Leçon japonaise','.lesson-body');
  await page.getByRole('button',{name:'Examen',exact:true}).click();
  await page.getByRole('button',{name:'Commencer l’examen'}).click();
  await expect(nav(page)).toBeHidden();
  await check(page,'Examen actif','[data-exam-id]');
  await expect(page.locator('#language')).toBeDisabled();
});
