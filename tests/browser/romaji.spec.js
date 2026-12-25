import {test,expect} from './isolated-test.js';
test('romanisation japonaise distincte et désactivable',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=ja');
 await page.getByRole('combobox',{name:'Sommaire des leçons'}).selectOption('0');
 const hint=page.locator('.ja-romaji').filter({hasText:/^konnichiwa$/});
 await expect(hint).toBeVisible();
 await expect(page.locator('.ja-inline-romaji').first()).toBeVisible();
 await page.getByRole('button',{name:'Aides à la lecture'}).click();await expect(hint).toBeHidden();await expect(page.locator('.ja-inline-romaji').first()).toBeHidden();await page.reload();await expect(hint).toBeHidden();
 await page.getByRole('button',{name:'Aides à la lecture'}).click();await expect(hint).toBeVisible();
 await page.getByRole('button',{name:'Grammaire',exact:true}).click();await page.locator('details').filter({has:page.locator('.grammar-table')}).first().locator('summary').click();await expect(page.locator('.grammar-table .ja-romaji').first()).toBeVisible();
 await page.getByRole('button',{name:'Examen',exact:true}).click();await expect(page.locator('.ja-romaji,.ja-inline-romaji')).toHaveCount(0);
});
