import {test,expect} from './isolated-test.js';
import {seedProofs} from './seed-proof.js';
test('JA module 3 : accès, grammaire, A1 sans spécialisation et examen',async({page})=>{
 await seedProofs(page,'ja',2);
 await page.goto('/Lingua/pilot.html?lang=ja&module=3');
 await expect(page.getByRole('button',{name:'Apprendre',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Grammaire',exact:true}).click();
 await page.locator('main details:has(table) summary').first().click();
 await expect(page.locator('main table').first()).toBeVisible();
 await page.getByRole('button',{name:'Pratiquer',exact:true}).click();
 await expect(page.getByRole('button',{name:'Parcours professionnel',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Écritures',exact:true}).click();
 await expect(page.getByRole('button',{name:'Écouter ん (n)',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Écrire — exercices',exact:true}).click();
 await expect(page.locator('main input').first()).toBeVisible();
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 const m=await page.evaluate(async()=>await (await fetch('./content/ja/A1/module-03.json')).json());
 for(const [i,s] of ['vocabulary','grammar','reading','writing','listening','speaking'].entries()){if(i)await page.getByRole('button',{name:'Étape suivante'}).click();for(const a of m.exam.filter(a=>a.section===s))await page.locator(`[data-exam-id="${a.id}"]`).fill(a.answers[0]);}
 await page.getByRole('button',{name:'Terminer l’examen'}).click();
 await expect(page.getByRole('heading',{name:'Résultat : 100.0/100'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
