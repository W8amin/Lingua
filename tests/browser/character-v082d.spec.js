import {test,expect} from './isolated-test.js';
// Le catalogue réel et le même canvas sont utilisés sur les deux vues.
test('V0.82.D : personnage, équipement, animations et responsive',async({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>{localStorage.setItem('lingua37intro',JSON.stringify({done:true,created:true}));localStorage.setItem('lingua32profiles',JSON.stringify({0:{level:'A0',time:'3–5 h'}}));});
  await page.goto('/Lingua/');
  const nav=page.getByRole('navigation',{name:'Navigation principale'});
  await expect(nav).toBeVisible({timeout:30000});
  await nav.getByRole('button',{name:'Personnage',exact:true}).click();
  await expect(page.locator('#collection')).toBeVisible();
  await expect(page.locator('#view canvas')).toBeVisible();
  const shirt=page.locator('#collectionGrid article').filter({has:page.getByText('T-shirt',{exact:true})});
  await expect(shirt).toHaveCount(1);
  await shirt.getByRole('button',{name:'Équiper',exact:true}).click();
  await expect(shirt.getByRole('button',{name:'Retirer',exact:true})).toBeVisible();
  await shirt.getByRole('button',{name:'Retirer',exact:true}).click();
  await expect(shirt.getByRole('button',{name:'Équiper',exact:true})).toBeVisible();
  for(const width of [320,390,768,1024,1280,1440,1920,2560,3440,3840]){
    await page.setViewportSize({width,height:900});
    const dimensions=await page.evaluate(()=>{const a=document.querySelector('.layout').getBoundingClientRect(),b=document.querySelector('#collection').getBoundingClientRect();return {right:a.right,bottom:a.bottom,left:b.left,top:b.top,scroll:document.documentElement.scrollWidth,width:innerWidth}});
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width+1);
    if(width>1100)expect(dimensions.right).toBeLessThanOrEqual(dimensions.left);else expect(dimensions.bottom).toBeLessThanOrEqual(dimensions.top);
  }
  await nav.getByRole('button',{name:'Animations',exact:true}).click();
  await expect(page.locator('#lab')).toBeVisible();
  await expect(page.locator('#collection')).toBeHidden();
  const walk=page.locator('#labCatalog').getByRole('button',{name:'Marche',exact:true});
  await walk.click();await expect(walk).toHaveAttribute('aria-pressed','true');
  await page.locator('#labPlay').click();await expect(page.locator('#labPlay')).toContainText('Reprendre');
  await page.locator('#labPlay').click();await expect(page.locator('#labPlay')).toContainText('Pause');
  await page.locator('#cos27').click();await expect(page.locator('#collection')).toBeVisible();
  await nav.getByRole('button',{name:'Accueil',exact:true}).click();await expect(page.locator('#collection')).toBeHidden();await expect(page.locator('#lab')).toBeHidden();
});
