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
          if(window.unconfigured) throw Error('The contact Gmail sender must be configured for teachertiles@gmail.com. [400]');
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
    async function expectIssue(selector,pattern) {
      await q('[data-review]').click();
      assert.match(await q('.nl-validation').innerText(),pattern);
      assert.ok(await q(selector).first().evaluate(el=>el===document.activeElement &&
        el.getAttribute('aria-invalid')==='true' && el.getBoundingClientRect().top>=0 &&
        el.getBoundingClientRect().bottom<=innerHeight));
      assert.equal(await q('dialog').isVisible(),false);
      assert.equal(await page.evaluate(()=>calls.length),0);
    }
    assert.equal(await q('[name=address]').count(),0);
    await q('[data-review]').click();
    assert.ok(await q('dialog').isVisible());
    await q('[data-cancel]').click();
    for(const [key,pattern] of [['subject',/subject/],['title',/headline/]]) {
      const selector='[name='+key+']';
      await q(selector).fill('   ');
      await expectIssue(selector,pattern);
      await q(selector).fill('Example');
      assert.equal(await q('[aria-invalid=true]').count(),0);
    }
    await q('.nl-rich').first().fill('');
    await expectIssue('.nl-rich',/empty paragraph/);
    while(await q('.nl-block').count()) await q('.nl-block [aria-label^=Remove]').first().click();
    await expectIssue('[data-type=text]',/Add a message/);
    for(const id of ['offer','feature','update','digest']) {
      await q('[data-id='+id+']').click();
      await q('.nl-brand img').evaluate(img=>img.decode());
      assert.equal(await q('.nl-brand').innerText(),'TeacherTiles.');
      assert.match(await q('.nl-message').evaluate(el=>getComputedStyle(el).backgroundImage),/radial-gradient/);
    }
    await page.evaluate(()=>{window.unconfigured=true;});
    await q('[data-review]').click();
    await q('dialog input').check();
    await q('[data-confirm]').click();
    await q('[data-editor]').waitFor();
    assert.match(await q('.nl-notice').innerText(),/NEWSLETTER_SMTP_PASSWORD/);
    assert.doesNotMatch(await q('.nl-notice').innerText(),/Refresh Campaigns|400/);
    assert.deepEqual(await page.evaluate(()=>calls.map(c=>c.action)),['create']);
    await page.evaluate(()=>{window.unconfigured=false;calls.length=0;});
    await q('[name=audience]').selectOption('basic');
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
    assert.equal(await q('.nl-letter img').count(),1);
    await q('[aria-label="Move Up Image"]').click();
    await q('[data-width]').click();
    assert.ok((await q('.nl-message').boundingBox()).width<=341);
    await q('[data-save]').click();
    await page.evaluate(()=>{
      const key=Object.keys(localStorage).find(k=>k.startsWith('tt.newsletter.'));
      const oldDraft={...JSON.parse(localStorage.getItem(key)),address:'Old mailing address'};
      localStorage.setItem(key,JSON.stringify(oldDraft));
      panel.reset();
      panel.load();
    });
    assert.doesNotMatch(await q('.nl-message').innerText(),/Old mailing address/);
    assert.equal(await q('.nl-block img').count(),2);
    await q('[data-test]').click();
    assert.deepEqual(await page.evaluate(()=>calls.map(c=>c.action)),['test']);
    assert.equal(await page.evaluate(()=>'address' in calls[0].newsletter),false);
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
    assert.equal('address' in d,false);
    assert.equal(d.blocks[3].type,'image');
    assert.equal(d.blocks[5].attachment,true);
    assert.ok(d.blocks[0].runs[0].bold);
    await q('[data-compose]').click();
    for(const width of [390,768,1400]){
      await page.setViewportSize({width,height:800});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: newsletter field validation, address-free drafts and sends, templates, rich text, images, draft, confirmation, pause/resume and responsive layout.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
