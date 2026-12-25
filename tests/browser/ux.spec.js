import {test,expect} from './isolated-test.js';
test('Navigation UX, tableaux et réglages',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=pt-BR');
 await expect(page.getByRole('button',{name:'Apprendre',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByText('Réglages audio et lecture',{exact:true}).click();
 await expect(page.locator('main details select')).toBeVisible();
 await page.getByRole('button',{name:'Grammaire',exact:true}).click();
 await page.locator('main details:has(table) summary').first().click();await expect(page.locator('table').first()).toBeVisible();
 await page.getByRole('button',{name:'Pratiquer',exact:true}).click();
 await expect(page.getByRole('button',{name:'Révisions',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await expect(page.getByRole('button',{name:'Terminer l’examen'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('UX 09–12 : audio, règles, vocabulaire et progression',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=es');
 await expect(page.getByRole('button',{name:'Écouter : Hola',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Grammaire',exact:true}).click();
 await expect(page.locator('main details:has(table)').first()).not.toHaveAttribute('open','');
 await page.getByRole('button',{name:'Exercices',exact:true}).click();
 await expect(page.getByRole('button',{name:'Vérifier',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await expect(page.getByRole('button',{name:'Traduire en espagnol',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await expect(page.getByRole('progressbar',{name:'Progression dans les compétences de l’examen',exact:true})).toHaveAttribute('value','1');
 await page.getByRole('button',{name:'Étape suivante'}).click();
 await expect(page.getByRole('progressbar',{name:'Progression dans les compétences de l’examen',exact:true})).toHaveAttribute('value','2');
});
