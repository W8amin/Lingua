import {test,expect} from './isolated-test.js';
test('session examen : verrouillage et reprise',async({page})=>{
 await page.goto('/Lingua/pilot.html');await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await expect(page.getByRole('button',{name:'Apprendre',exact:true})).toHaveCount(0);await expect(page.locator('#language')).toBeDisabled();
 await page.getByRole('button',{name:'Étape suivante'}).click();await expect(page.getByText('Étape 2 / 6',{exact:true})).toBeVisible();const field=page.locator('[data-exam-id]').first(),qid=await field.getAttribute('data-exam-id');await field.fill('brouillon');await expect(page.locator('#save-status')).toHaveText('Réponses sauvegardées.');
 await expect.poll(()=>page.evaluate(id=>JSON.parse(localStorage.getItem('lingua-pilot-v1')||'{}').answers?.[JSON.stringify(['pt-BR-A1-1','exam',id])],qid)).toBe('brouillon');await page.reload();
 await expect(page.getByText('Étape 2 / 6',{exact:true})).toBeVisible();await expect(page.locator('[data-exam-id]').first()).toHaveAttribute('data-exam-id',qid);await expect(page.locator('[data-exam-id]').first()).toHaveValue('brouillon');
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Abandonner l’examen'}).click();await expect(page.getByRole('button',{name:'Apprendre',exact:true})).toBeVisible();
});
test('suspension et verrouillage des autres onglets',async({page,context})=>{
 await page.goto('/Lingua/pilot.html');const other=await context.newPage();await other.goto('/Lingua/pilot.html?lang=ja');
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 await expect(other.locator('#language')).toBeDisabled();await page.locator('[data-exam-id]').first().fill('brouillon');
 await page.getByRole('button',{name:'Suspendre l’examen'}).click();await expect(page.getByRole('heading',{name:'Examen suspendu'})).toBeVisible();
 await page.goto('/Lingua/index.html');await expect(page).toHaveURL(/pilot.html/);await page.getByRole('button',{name:'Reprendre mon examen'}).click();await expect(page.locator('[data-exam-id]').first()).toHaveValue('brouillon');
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Abandonner l’examen'}).click();await expect(other.locator('#language')).toBeEnabled();
});
