import {test,expect} from './isolated-test.js';
import {readFile} from 'node:fs/promises';

const nav=page=>page.getByRole('navigation',{name:'Navigation principale'});
const account=page=>page.getByRole('dialog',{name:'Mon compte'});
// Les données restent dans un contexte de test jetable ; ne réinitialise pas un profil réel.
async function open(page,path='/Lingua/'){
  await page.addInitScript(()=>{
    const prefix=location.pathname.startsWith('/Lingua-dev/')?'lingua-dev:':'';
    if(!localStorage.getItem(prefix+'lingua37intro'))localStorage.setItem(prefix+'lingua37intro',JSON.stringify({done:true,created:true}));
    if(!localStorage.getItem(prefix+'lingua32profiles'))localStorage.setItem(prefix+'lingua32profiles',JSON.stringify({0:{domain:'',job:'Métier PT',goal:'Voyage',time:'3–5 h',level:'A0'},1:{domain:'',job:'Métier ES',goal:'Voyage',time:'3–5 h',level:'A0'}}));
  });
  await page.goto(path);
  await expect(nav(page)).toBeVisible({timeout:30000});
  await nav(page).getByRole('button',{name:'Compte',exact:true}).click();
  await expect(account(page).getByRole('heading',{name:'Mon compte'})).toBeFocused();
}
test('V0.82.E : compte responsive, clavier, changement de langue et profil confirmé',async({page})=>{
  test.setTimeout(120000);
  await open(page);
  const dialog=account(page),job=dialog.getByLabel('Métier',{exact:true}),lang=dialog.getByLabel('Langue du profil');
  await expect(job).toHaveValue('Métier PT');
  for(const width of [320,390,768,850,1024,1280,1440,1920,2560,3840]){
    await page.setViewportSize({width,height:900});
    const dim=await dialog.evaluate(e=>{
      const sheet=e.querySelector('.sheet35'),a=e.querySelector('.account82-profile').getBoundingClientRect(),b=e.querySelector('.account82-data').getBoundingClientRect();
      return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,sheet:sheet.clientWidth,inner:sheet.scrollWidth,right:a.right,left:b.left,bottom:a.bottom,top:b.top};
    });
    expect(dim.scroll).toBeLessThanOrEqual(dim.viewport+1);
    expect(dim.inner).toBeLessThanOrEqual(dim.sheet+1);
    if(width>850)expect(dim.right).toBeLessThanOrEqual(dim.left+1);else expect(dim.bottom).toBeLessThanOrEqual(dim.top+1);
  }
  await job.fill('Non enregistré');
  page.once('dialog',d=>d.dismiss());await lang.selectOption('1');await expect(lang).toHaveValue('0');await expect(job).toHaveValue('Non enregistré');
  page.once('dialog',d=>d.accept());await lang.selectOption('1');await expect(job).toHaveValue('Métier ES');
  await job.fill('Analyste espagnol');await dialog.getByRole('button',{name:'Enregistrer',exact:true}).click();
  await expect(dialog).toHaveCount(0);await expect(page.locator('#notice38')).toHaveText('Profil enregistré.');
  await page.reload();await expect(nav(page)).toBeVisible({timeout:30000});
  await nav(page).getByRole('button',{name:'Compte',exact:true}).click();
  await expect(job).toHaveValue('Métier PT');await lang.selectOption('1');await expect(job).toHaveValue('Analyste espagnol');
  await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(nav(page).getByRole('button',{name:'Compte',exact:true})).toBeFocused();
});

test('V0.82.E develop : export, copie manuelle, retour local et annulation de réinitialisation',async({page})=>{
  test.setTimeout(120000);
  await open(page,'/Lingua-dev/');
  const dialog=account(page);
  await expect(dialog.getByRole('heading',{name:'Diagnostic et archives'})).toBeVisible();
  await expect(dialog.getByRole('heading',{name:'Réinitialisation'})).toBeVisible();
  const file=page.waitForEvent('download');await dialog.getByRole('button',{name:'Exporter ma progression',exact:true}).click();
  const exported=await file;const data=JSON.parse(await readFile(await exported.path(),'utf8'));
  expect(data.app).toBe('Lingua');expect(data.schema).toBe(3);expect(JSON.parse(data.data.lingua32profiles)[0].job).toBe('Métier PT');
  await dialog.getByRole('button',{name:'Créer une sauvegarde IndexedDB',exact:true}).click();
  await expect(page.locator('#notice38')).toHaveText('Sauvegarde créée');
  await dialog.getByLabel('Ton retour').fill('Retour de recette E');
  await dialog.getByRole('button',{name:'Enregistrer le retour sur cet appareil'}).click();await expect(dialog.getByLabel('Ton retour')).toHaveValue('');
  await expect(page.locator('#notice38')).toContainText('Retour enregistré localement');
  const resetPrompt=page.waitForEvent('dialog').then(async d=>{expect(d.message()).toContain('Effacer toute ta progression');await d.dismiss()});
  await dialog.getByRole('button',{name:'Réinitialiser mes données'}).click();await resetPrompt;
  await expect(dialog).toBeVisible();await expect(dialog.getByLabel('Métier',{exact:true})).toHaveValue('Métier PT');
  // La restauration d'un export valide doit rester confirmée avant toute écriture.
  const restorePrompt=page.waitForEvent('dialog').then(async d=>{expect(d.message()).toContain('Remplacer la progression locale');await d.dismiss()});
  await dialog.locator('input[type=file]').setInputFiles({name:'copie.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await restorePrompt;
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:'Annuler',exact:true}).click();await expect(dialog).toHaveCount(0);
  await expect(nav(page)).toBeVisible();
});

test('V0.82.E : réglages audio et aide à la lecture sur mobile et ordinateur',async({page})=>{
  await page.goto('/Lingua/pilot.html?lang=ja');
  await expect(page.getByRole('button',{name:'Aides à la lecture'})).toBeVisible({timeout:30000});
  const settings=page.locator('.pilot-audio-settings');
  await settings.getByText('Réglages audio et lecture',{exact:true}).click();
  const voice=settings.getByLabel('Voix de lecture');
  await expect(voice).toBeVisible();
  for(const width of [320,390,768,1440,2560]){
    await page.setViewportSize({width,height:900});
    expect(await settings.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
    await expect(settings.getByRole('button',{name:'Actualiser les voix'})).toBeVisible();
  }
  await settings.getByRole('button',{name:'Actualiser les voix'}).click();
  await expect(voice).toBeVisible();
  const reading=page.getByRole('button',{name:'Aides à la lecture'});
  const before=await reading.getAttribute('aria-pressed');
  await reading.click();await expect(reading).toHaveAttribute('aria-pressed',String(before!=='true'));
});
