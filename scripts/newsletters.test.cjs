'use strict';

const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname,'..');

(async()=>{
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1260,height:890}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname!=='tiles.test') return route.abort();
      if(url.pathname==='/') return route.fulfill({contentType:'text/html',
        body:fs.readFileSync(path.join(root,'sandbox/portal.html'),'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')});
      const file=path.join(root,url.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.abort();
    });
    await page.goto('https://tiles.test/');
    await page.evaluate(async()=>{
      const {createNewsletterPanel}=await import('/sandbox/newsletters.js');
      document.querySelector('#portal-access-screen').hidden=true;
      const shell=document.querySelector('.portal-shell');
      shell.hidden=shell.inert=false;
      window.calls=[];
      let campaign;
      const panel=createNewsletterPanel(async input=>{
        calls.push(input);
        if(input.action==='list') return {items:campaign?[campaign]:[]};
        if(input.action==='test') return {sent:true};
        if(input.action==='create') {
          campaign={id:input.id,subject:input.newsletter.subject,audience:input.newsletter.audience,
            created:Date.now(),sent:0,skipped:0,uncertain:0,done:false};
          return campaign;
        }
        if(input.action!=='send'||input.id!==campaign.id) throw Error('Invalid action');
        await new Promise(resolve=>setTimeout(resolve,360));
        campaign={...campaign,sent:campaign.sent+1,done:campaign.sent===1};
        return campaign;
      },()=> 'tester');
      shell.querySelector('main').replaceChildren(panel.element);
      panel.element.hidden=false;
      panel.load();
      window.panel=panel;
    });
    const q=s=>page.locator('.nl '+s);
    page.on('dialog',d=>d.accept());
    await q('[data-id=digest]').click();
    await q('[name=audience]').selectOption('basic');
    await q('[name=address]').fill('PO Box 1, Example City');
    await q('.nl-rich').first().fill('Test <b>plain</b> text');
    await page.keyboard.press('Control+a');
    await q('button[aria-label=Bold]').first().click();
    assert.equal(await q('.nl-message p b').first().textContent(),'Test <b>plain</b> text');
    const img=fs.readFileSync(path.join(root,'assets/profile/teachertiles-profile-logo.png'));
    for(const type of ['image','attachment']) {
      const chooser=page.waitForEvent('filechooser');
      await q('[data-type='+type+']').click();
      await (await chooser).setFiles({name:'example.png',mimeType:'image/png',buffer:img});
      await q('.nl-block img').nth(type==='image'?0:1).waitFor();
    }
    assert.equal(await q('.nl-message img').count(),1);
    await q('[aria-label="Move Up Image"]').click();
    await q('[data-width]').click();
    assert.ok((await q('.nl-message').boundingBox()).width<=341);
    await q('[data-save]').click();
    await page.evaluate(()=>{panel.reset();panel.load();});
    assert.equal(await q('.nl-block img').count(),2);
    await q('[data-test]').click();
    assert.deepEqual(await page.evaluate(()=>calls.map(c=>c.action)),['test']);
    await q('[data-review]').click();
    assert(await q('[data-confirm]').isDisabled());
    await q('[data-cancel]').click();
    assert.equal(await page.evaluate(()=>calls.length),1);
    await q('[data-review]').click();
    await q('dialog input').check();
    await q('[data-confirm]').click();
    await q('[data-list] button').click();
    await page.getByText('Campaign paused.',{exact:false}).waitFor();
    await q('[data-list] button').click();
    await q('dialog input').check();
    await q('[data-confirm]').click();
    await page.getByText('Campaign complete.',{exact:false}).waitFor();
    assert.deepEqual(await page.evaluate(()=>calls.map(c=>c.action)),['test','create','send','send']);
    const d=await page.evaluate(()=>calls[1].newsletter);
    assert.equal(d.audience,'basic');
    assert.equal(d.blocks[3].type,'image');
    assert.equal(d.blocks[5].attachment,true);
    assert.ok(d.blocks[0].runs[0].bold);
    await q('[data-compose]').click();
    for(const width of [390,768,1400]){
      await page.setViewportSize({width,height:800});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: newsletter templates, rich text, images, draft, confirmation, pause/resume and responsive layout.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
