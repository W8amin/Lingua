import {test,expect} from './isolated-test.js';
// Vérifie le vrai parcours et l'ordre des widgets, sans simuler une réussite d'examen.
test('V0.82.C : reprise, carte interactive et ordre responsive des widgets',async({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>{
    localStorage.setItem('lingua37intro',JSON.stringify({done:true,created:true}));
    localStorage.setItem('lingua32profiles',JSON.stringify({0:{level:'A0',time:'3–5 h'}}));
  });
  await page.goto('/Lingua/');
  await expect(page.locator('#global-navigation')).toBeVisible({timeout:30000});
  await expect(page.locator('#resume82')).toBeVisible();
  await expect(page.locator('#languages27 button')).toHaveCount(6);
  await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('button',{name:'Formation',exact:true}).click();
  await expect(page.locator('#map25 svg')).toBeVisible();
  for(const width of [320,390,768,1024,1280,1440,1920,2560,3440,3840]){
    await page.setViewportSize({width,height:900});
    const boxes=await page.evaluate(()=>{const a=document.querySelector('#coursePanel').getBoundingClientRect(),b=document.querySelector('.course-map-panel').getBoundingClientRect();return {a:{right:a.right,bottom:a.bottom},b:{left:b.left,top:b.top},scroll:document.documentElement.scrollWidth,width:innerWidth}});
    expect(boxes.scroll).toBeLessThanOrEqual(boxes.width+1);
    if(width>1100)expect(boxes.a.right).toBeLessThanOrEqual(boxes.b.left);else expect(boxes.a.bottom).toBeLessThanOrEqual(boxes.b.top);
  }
  const svg=page.locator('#map25 svg');const before=await svg.getAttribute('viewBox');
  await page.locator('#map25 .mapTools button').nth(1).click();await expect(svg).not.toHaveAttribute('viewBox',before);
  await page.locator('#formation30').getByRole('button',{name:/A1 ·/}).click();
  // Le premier accès au niveau demande un choix d’immersion avant toute navigation.
  const guide=page.getByRole('dialog',{name:/Présentation du niveau A1/});
  await expect(guide).toBeVisible();
  await guide.getByRole('button',{name:'Suivre l’immersion recommandée',exact:true}).click();
  await expect(guide).toBeHidden();
  await expect(page.locator('#formation30').getByRole('button',{name:/Module 2 ·/})).toBeDisabled();
  await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('button',{name:'Accueil',exact:true}).click();
  await page.locator('#resume82-action').click();await expect(page).toHaveURL(/pilot\.html\?lang=pt-BR&level=A1&module=1/);
});
