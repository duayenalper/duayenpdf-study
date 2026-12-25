import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const base = process.env.PILOT_URL ?? 'http://127.0.0.1:3000/';
const demo = fileURLToPath(new URL('../public/engine-pilot/demo.pdf',import.meta.url));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
try {
    for (const motor of ['rust','go']) {
        const browserPage=await browser.newPage({viewport:{width:390,height:844}});
        const writes=[];
        browserPage.on('request',req=>{if(!['GET','HEAD','OPTIONS'].includes(req.method()))writes.push(req.url());});
        await browserPage.goto(base);
        const panel=browserPage.locator('details').filter({has:browserPage.locator('summary',{hasText:'Güncel PDF motorunu dene'})});
        await panel.locator('summary').click();
        await panel.getByLabel('Motor',{exact:true}).selectOption(motor);
        await panel.getByLabel('İşlem',{exact:true}).selectOption('reverse');
        await panel.getByLabel('Pilot için PDF seç').setInputFiles(demo);
        await panel.getByRole('button',{name:'Motorla analiz et'}).click();
        await panel.getByText('3 soru adayı · 1 anahtar sayfası · 5 cevap hücresi · 2 bağlantı bekliyor',{exact:true}).waitFor({timeout:60_000});
        await panel.getByRole('button',{name:'Kırpımı önizle'}).click();
        const preview=panel.getByRole('img',{name:'Motorun kırptığı soru'});
        await preview.waitFor();
        assert.match(await preview.getAttribute('src'),/^data:image\/png;base64,/);
        assert.equal(await panel.getByLabel('Doğrulanmış cevap').inputValue(),'');
        await panel.getByLabel('Doğrulanmış cevap').selectOption('A');
        await panel.getByRole('button',{name:'Soruları Study’de aç'}).click();
        await browserPage.getByRole('button',{name:'Deneme başlat'}).click();
        await browserPage.getByRole('radio',{name:'A',exact:true}).waitFor();
        assert.deepEqual(writes,[]);
        console.log(motor,'reverse answers, preview, manual answer, Study solve, no upload: PASS');
        await browserPage.close();
    }
    const page=await browser.newPage();
    await page.goto(base);
    const panel=page.locator('details').filter({has:page.locator('summary',{hasText:'Güncel PDF motorunu dene'})});
    await panel.locator('summary').click();
    await panel.getByLabel('Pilot için PDF seç').setInputFiles(demo);
    await panel.getByRole('button',{name:'Motorla analiz et'}).click();
    await panel.getByText('3 soru adayı · Sayfa 1–2 · aralıktaki okunamayan sayfa 0 · aralık erişilebilir sayfalara kısaltıldı',{exact:true}).waitFor();
    await panel.locator('summary').click();
    assert.equal(await panel.getByLabel('Motor',{exact:true}).isVisible(),false);
    assert.ok(await page.getByRole('button',{name:'Kitabını ekle',exact:true}).isVisible());
    console.log('page range and return to existing PDF flow: PASS');
} finally {await browser.close();}
