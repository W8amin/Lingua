import {test,expect} from './isolated-test.js';
test('leçon structurée et titres pédagogiques visibles',async({page})=>{
 await page.goto('/Lingua/pilot.html');
 await page.locator('#language').selectOption('pt-BR');
 await page.getByRole('combobox',{name:'Sommaire des leçons'}).selectOption('1');
 await expect(page.locator('.lesson')).toHaveCount(1);
 await expect(page.getByRole('heading',{name:'À retenir',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Point de consolidation',exact:true})).toBeVisible();
 expect(await page.locator('.lesson-block').count()).toBeGreaterThan(4);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
