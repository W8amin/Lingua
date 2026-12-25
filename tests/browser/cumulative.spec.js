import {test,expect} from './isolated-test.js';
import {seedProofs} from './seed-proof.js';
test('bilan cumulatif : accès, notation et historique',async({page})=>{
 await seedProofs(page,'en',5);
 await page.goto('/Lingua/pilot.html?lang=en&module=5');
 await page.getByRole('button',{name:'Examen',exact:true}).click();
 await page.getByRole('button',{name:'Bilan des modules 1 à 5',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await page.getByRole('button',{name:'Terminer l’examen'}).click();
 await expect(page.getByRole('heading',{name:'60 réponse(s) manquante(s)'})).toBeVisible();
 const m=await page.evaluate(async()=> (await import('./content/cumulative-exams.js')).blocks.en);
 for(const [i,s] of ['vocabulary','grammar','reading','writing','listening','speaking'].entries()){if(i)await page.getByRole('button',{name:'Étape suivante'}).click();for(const a of m.exam.filter(a=>a.section===s))await page.locator(`[data-exam-id="${a.id}"]`).fill(a.answers[0]);}
 await page.getByRole('button',{name:'Terminer l’examen'}).click();
 await expect(page.getByRole('heading',{name:'Résultat : 100.0/100'})).toBeVisible();
 await expect(page.getByText('Bilan validé — premier bloc terminé.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Terminer l’examen'})).toHaveCount(0);
 await page.getByRole('button',{name:'Retour aux cours'}).click();await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Historique du bilan',exact:true}).click();
 await expect(page.getByRole('heading',{name:'100.0/100 — Réussi'})).toHaveCount(1);
 await page.getByText('Consulter mes réponses et corrections',{exact:true}).click();
 await expect(page.getByText('Ta réponse : '+m.exam[0].answers[0],{exact:true}).first()).toBeVisible();
 await page.getByRole('button',{name:'Bilan des modules 1 à 5',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Tentative terminée'})).toBeVisible();
 await page.getByRole('button',{name:'Nouvelle tentative'}).click();
 await expect(page.locator('[data-exam-id]').first()).toHaveValue('');
 await page.getByRole('button',{name:'Terminer l’examen'}).click();
 await expect(page.getByRole('heading',{name:'60 réponse(s) manquante(s)'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
