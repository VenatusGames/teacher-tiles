const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1260,height:830}});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const u = new URL(route.request().url());
      if (u.hostname !== 'tiles.test') return route.abort();
      // Simulate a new shop pack with no corresponding change to the pop-up designer.
      if (u.pathname === '/shop/sticker-catalog.js') return route.fulfill({contentType:'text/javascript',
        body:fs.readFileSync('shop/sticker-catalog.js','utf8')+
          "window.TeacherTilesStickerPacks=[...window.TeacherTilesStickerPacks,{id:'future',name:'Future Pack',items:[{name:'Future sticker',emoji:'Z!'}]}];"});
      if (u.pathname === '/') return route.fulfill({contentType:'text/html',
        body:fs.readFileSync('sandbox/portal.html','utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')});
      if (u.pathname === '/banners/index.json') return route.fulfill({json:{images:[{name:'Test',path:'banners/test.png'},{name:'Second',path:'banners/second.png'}]}});
      if (u.pathname === '/banners/test.png' || u.pathname === '/banners/second.png') return route.fulfill({path:'assets/title-tile-light.png'});
      const file = path.join(process.cwd(),decodeURIComponent(u.pathname));
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path:file}) : route.abort();
    });
    await page.goto('https://tiles.test/');
    await page.evaluate(async()=>{
      const shell = document.querySelector('.portal-shell');
      shell.hidden = shell.inert = false;
      document.querySelector('body>main')?.remove();
      const {createAnnouncementsPanel} = await import('/sandbox/announcements.js');
      window.rows = [];
      window.admin = createAnnouncementsPanel(async (name,input)=>{
        if (name !== 'developerAnnouncements') throw Error(name);
        if (input.action === 'list') return {items:[],serverTime:Date.now()};
        if (input.action === 'listPopups') return {items:rows};
        rows = rows.filter(item=>item.id!==input.id);
        if (input.action === 'deletePopup') return {id:input.id};
        const item = {...input,createdAt:Date.now(),revision:input.expectedRevision+1};
        rows.push(item);
        return {item};
      });
      shell.querySelector('main').append(admin.element);
      admin.element.hidden = false;
      await admin.load();
    });
    await page.getByText('Entrance Pop-Ups',{exact:true}).first().click();
    assert.equal(await page.locator('.popup-starters button').count(),4);
    await page.click('.popup-starters button');
    await page.fill('.popup-manager input[name=heading]','Sale preview');
    await page.click('.popup-manager .banner-picker-controls button');
    await page.click('.popup-manager .banner-picker-option');
    assert.equal(await page.locator('.popup-preview img').count(),1);
    await page.click('.popup-manager .banner-picker-controls button');
    await page.locator('.popup-manager .banner-picker-option').nth(1).click();
    await page.click('[data-design-tab=graphics]');
    const stickerCount=await page.evaluate(()=>[...TeacherTilesStickerPacks,...TeacherTilesGeneratedStickerPacks]
      .reduce((sum,pack)=>sum+pack.items.length,0));
    assert.equal(await page.locator('.popup-palette [data-source^="sticker-"]').count(),stickerCount);
    await page.selectOption('.popup-graphic-search select','Future Pack Stickers');
    assert.equal(await page.locator('.popup-palette button').count(),1);
    await page.locator('.popup-palette [title="Future sticker"] img').evaluate(img=>img.decode());
    await page.selectOption('.popup-graphic-search select','');
    await page.locator('[data-source=coin]').dragTo(page.locator('.popup-preview .entrance-design'),{targetPosition:{x:62,y:80}});
    await page.fill('.popup-graphic-search input','Winking');
    await page.locator('.popup-palette [data-source]').first().click();
    assert.equal(await page.locator('.popup-preview [data-graphic]').count(),2);
    await page.click('.popup-manager input[name=active]');
    await page.click('.popup-manager button[type=submit]');
    assert.equal(await page.locator('.popup-actions button').nth(1).innerText(),'Disable');
    await page.click('.popup-actions button:nth-child(2)');
    assert.equal(await page.locator('.popup-actions button').nth(1).innerText(),'Activate');
    await page.click('.popup-actions button:nth-child(2)');
    await page.click('.popup-starters button:nth-child(3)');
    await page.click('.popup-manager .popup-toolbar button:text("Cancel")');
    await page.evaluate(async()=>{
      const {createEntrance} = await import('/support/entrance.js');
      const {createAnnouncementNotifications} = await import('/support/announcements.js');
      window.calls = [];
      window.uid = 'user-a';
      window.receipts = {};
      window.entrance = createEntrance(async (name,data)=>{calls.push(data);
        receipts.popups ||= {};
        receipts.popups[data.id] = data.id === one.id ? one.createdAt : two.createdAt;
        return {read:true}},()=>uid);
      window.inbox = createAnnouncementNotifications(null,()=>uid,()=>{},{
        entrance,subscribe(next){window.next = next;return ()=>{}},readReceipts:async()=>receipts
      });
      window.one = rows[0];
      window.two = {...one,id:'popup-other',createdAt:one.createdAt+1,title:'New feature',image:'',gallery:[],graphics:[]};
      await inbox.refresh();
      next({popups:{one,two}});
    });
    const got = page.locator('.entrance-dialog footer button');
    await page.waitForSelector('.entrance-dialog[open]');
    assert.equal(await page.innerText('.entrance-dialog h2'),'Sale preview');
    assert.equal(await page.innerText('.entrance-dialog small'),'This pop-up cannot be viewed here again. See your profile to revisit it temporarily.');
    assert.equal(await page.locator('.entrance-dialog [data-graphic]').count(),2);
    await page.click('.entrance-dialog [aria-label="Next image"]');
    assert.match(await page.getAttribute('.entrance-dialog .entrance-gallery img','src'),/second.png$/);
    await page.keyboard.press('Escape');
    await got.click();
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await got.click();
    await page.evaluate(async()=>{inbox.reset();await inbox.refresh();next({popups:{one,two}})});
    assert.equal(await got.count(),0);
    await page.evaluate(()=>entrance.replay());
    assert.equal(await page.innerText('.entrance-dialog h2'),'Sale preview');
    await page.evaluate(()=>next({popups:{two}}));
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await got.click();
    assert.equal(await page.evaluate(()=>calls.length),2);
    await page.evaluate(async()=>{
      inbox.reset();uid='user-b';receipts={popups:{[one.id]:one.createdAt}};
      await inbox.refresh();next({popups:{one,two}});
    });
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await page.evaluate(()=>next({popups:{}}));
    assert.equal(await got.count(),0);
    await page.evaluate(async()=>{
      admin.element.hidden = true;
      document.querySelector('#portal-home').hidden = false;
      const {createInsights} = await import('/sandbox/insights.js');
      const data = {asOf:Date.parse('2026-12-11T17:00Z'),registrations:{'2025-09-20':4,'2026-12-02':3,'2026-12-10':2},total:9};
      const insights = createInsights(async()=>({data}));
      await insights.load();
    });
    await page.click('[data-value=accounts]');
    await page.click('.overview-activity [data-range=all]');
    assert.match(await page.innerText('.overview-activity'),/9 all time/);
    await page.click('.overview-activity [data-range=month]');
    assert.match(await page.innerText('.overview-activity'),/5 joined in this period/);
    assert.equal(await page.locator('.overview-activity [aria-label^="Total Users · 9"]').count(),2);
    assert.deepEqual(errors,[]);
    console.log('PASS: editor, images, activation, acknowledgements, replay, live disabling and account cohorts.');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
