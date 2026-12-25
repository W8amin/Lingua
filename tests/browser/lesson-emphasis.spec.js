import {test,expect} from './isolated-test.js';
test('V0.82.F : repères éditoriaux et lecture responsive',async({page})=>{
 await page.goto('/Lingua/pilot.html');
 await page.locator('#language').selectOption('pt-BR');
 await page.getByRole('combobox',{name:'Sommaire des leçons'}).selectOption('0');
 await expect(page.locator('.lesson-body strong.lesson-emphasis').first()).toBeVisible();
 await expect(page.locator('.lesson-body em.lesson-emphasis').first()).toBeVisible();
 await expect(page.locator('.lesson-body u.lesson-emphasis').first()).toBeVisible();
 expect(await page.locator('.lesson-body').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBeTruthy();
});
