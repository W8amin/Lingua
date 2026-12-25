import {test,expect} from './isolated-test.js';
for(const lang of ['pt-BR','es','en','ja']) test('RC11.4 navigation accessible '+lang,async({page})=>{
 await page.goto('/Lingua/pilot.html?lang='+lang);
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 const nav=page.getByRole('navigation',{name:'Compétences de l’examen'});
 await nav.getByRole('button',{name:'Compréhension écrite',exact:true}).click();
 await expect(nav.getByRole('button',{name:'Compréhension écrite',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('heading',{name:'Compréhension écrite — 20 pts'})).toBeFocused();
 await nav.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await expect(nav.getByRole('button',{name:'Vocabulaire',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.locator('[data-exam-id]').first().fill('test');
 await expect(page.locator('.exam-count')).toContainText('1 / 42');
 await nav.getByRole('button',{name:'Grammaire',exact:true}).click();
 await expect(nav.getByRole('button',{name:'Grammaire',exact:true})).toHaveAttribute('aria-pressed','true');
 await nav.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await expect(nav.getByRole('button',{name:'Vocabulaire',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('[data-exam-id]').first()).toHaveValue('test');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('RC11.4b feedback et filtre des corrections archivées',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=en');
 await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await page.locator('#pilot input').first().fill('zzzz');
 await page.getByRole('button',{name:'Vérifier',exact:true}).click();
 await expect(page.locator('.feedback')).toContainText('Réponse de référence');
 await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Commencer l’examen'}).click();
 const m=await page.evaluate(async()=>await (await fetch('./content/en/A1/module-01.json')).json());
 for(const [i,s] of ['vocabulary','grammar','reading','writing','listening','speaking'].entries()){if(i)await page.getByRole('button',{name:'Étape suivante'}).click();for(const a of m.exam.filter(a=>a.section===s))await page.locator(`[data-exam-id="${a.id}"]`).fill(a.id===m.exam[0].id?'zzzz':a.answers[0]);}
 await page.getByRole('button',{name:'Terminer l’examen'}).click();
 await page.getByRole('button',{name:'Erreurs à revoir'}).click();
 await expect(page.locator('.correction-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Retour aux cours'}).click();await page.getByRole('button',{name:'Examen',exact:true}).click();await page.getByRole('button',{name:'Historique des examens',exact:true}).click();
 await page.getByText('Consulter mes réponses et corrections',{exact:true}).click();
 await page.getByRole('button',{name:'Erreurs à revoir'}).click();
 await expect(page.locator('.correction-card')).toHaveCount(1);
 await expect(page.locator('.correction-card')).toContainText('zzzz');
});

test('RC11.4c modes vocabulaire et audio grammatical',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=en');
 await page.getByRole('button',{name:'Vocabulaire',exact:true}).click();
 await page.getByRole('button',{name:'Liste des mots',exact:true}).click();
 await expect(page.getByRole('button',{name:'Liste des mots',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.vocab-card')).toHaveCount(48);
 await expect(page.locator('.vocab-card .audio-icon').first()).toHaveAccessibleName(/Écouter le mot/);
 await page.getByRole('button',{name:'Grammaire',exact:true}).click();
 await page.locator('#pilot details:has(.grammar-table) summary').first().click();
 await expect(page.locator('.grammar-audio').first()).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('RC11.4c laboratoire japonais conserve le focus',async({page})=>{
 await page.goto('/Lingua/pilot.html?lang=ja');
 await page.getByRole('button',{name:'Pratiquer',exact:true}).click();
 await page.getByRole('button',{name:'Laboratoires japonais',exact:true}).click();
 await page.locator('.kana-grid button').nth(1).click();
 await expect(page.locator('.kana-grid button').nth(1)).toBeFocused();
 await expect(page.locator('.kana-grid button').nth(1)).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Katakana',exact:true}).click();
 await expect(page.getByRole('button',{name:'Katakana',exact:true})).toHaveAttribute('aria-pressed','true');
});
