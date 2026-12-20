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
        if (input.action === 'findPopupUsers') {
          const users = [{uid:'alice',displayName:'Alice',email:'alice@example.com'},
            {uid:'bob',displayName:'Bob',email:'bob@example.com'}];
          return {users:users.filter(user=>input.uids ? input.uids.includes(user.uid) : user.email.includes(input.query))};
        }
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
    await page.evaluate(()=>import('/sandbox/portal-sidebar.js'));
    const handle = page.locator('#portal-sidebar-toggle'), sidebar = page.locator('#portal-sidebar');
    const edge = async () => {
      const side = await sidebar.boundingBox(), tab = await handle.boundingBox();
      assert(Math.abs(side.x+side.width-tab.x)<2,JSON.stringify({side,tab}));
    };
    await edge();
    await handle.click();
    assert(await sidebar.isHidden());
    assert.equal((await handle.boundingBox()).x,0);
    await handle.click();
    await edge();
    await page.getByText('Entrance Pop-Ups',{exact:true}).first().click();
    assert.equal(await page.locator('.popup-starters button').count(),4);
    await page.click('.popup-starters button');
    await page.fill('.popup-manager input[name=heading]','Sale preview');
    await page.click('.popup-manager .banner-picker-controls button');
    await page.click('.popup-manager .banner-picker-option');
    assert.equal(await page.locator('.popup-preview img').count(),1);
    await page.click('.popup-manager .banner-picker-controls button');
    await page.locator('.popup-manager .banner-picker-option').nth(1).click();
    const dimensions = element => [element.clientHeight, element.scrollHeight, element.clientWidth, element.scrollWidth];
    const fits = async selector => {
      const [height, content, width, scrollWidth] = await page.locator(selector).evaluate(dimensions);
      assert(height > 0 && content <= height + 1 && scrollWidth <= width + 1,
        selector+' exceeds '+width+'x'+height+' with '+scrollWidth+'x'+content);
    };
    for (const [width,height] of [[1366,720],[390,800],[1260,830]]) {
      await page.setViewportSize({width,height});
      await fits('.popup-manager dialog');
      await fits('.popup-preview .entrance-scroll');
    }
    const message = page.locator('.popup-manager textarea[name=message]');
    const originalText = await message.inputValue();
    await message.fill('Long announcement with multiple paragraphs. '.repeat(26));
    const previewBody = page.locator('.popup-preview .entrance-scroll');
    const footer = page.locator('.popup-preview footer');
    const beforeScroll = await footer.boundingBox();
    await previewBody.evaluate(el => {el.scrollTop = el.scrollHeight;});
    assert(await previewBody.evaluate(el => el.scrollTop > 0));
    assert.deepEqual(await footer.boundingBox(), beforeScroll);
    assert(await previewBody.evaluate(el => el.querySelector('p').getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom));
    await fits('.popup-preview');
    await message.fill(originalText);
    await page.click('[data-design-tab=graphics]');
    const stickerCount=await page.evaluate(()=>[...TeacherTilesStickerPacks,...TeacherTilesGeneratedStickerPacks]
      .reduce((sum,pack)=>sum+pack.items.length,0));
    const graphics = page.locator('.popup-palette [data-source]');
    await graphics.first().waitFor();
    assert(stickerCount>1000 && await graphics.count()<150);
    const graphicFields = page.locator('.popup-fields');
    await graphicFields.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await page.locator('.popup-palette section:last-child div:last-child button').last().waitFor();
    assert(await graphics.count()<150);
    await graphicFields.evaluate(el=>{el.scrollTop=0;});
    await page.selectOption('.popup-graphic-search select','Future Pack Stickers');
    await page.locator('.popup-palette [title="Future sticker"]').waitFor();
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
      window.delivery = [];
      const targeted = (name,input)=>new Promise(resolve=>{
        if(name!=='myAnnouncements'||input.action!=='targetedPopups')throw Error('Unexpected call');
        delivery.push(resolve);
      });
      window.inbox = createAnnouncementNotifications(targeted,()=>uid,()=>{},{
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
    await page.setViewportSize({width:1366,height:720});
    await fits('.entrance-dialog');
    await fits('.entrance-dialog .entrance-scroll');
    await page.setViewportSize({width:1260,height:830});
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
    // Wait for both sources before opening the queue. Ignore unrelated snapshots
    // and late responses for a prior account or a withdrawn design.
    await page.evaluate(async()=>{
      inbox.reset();uid='fresh';receipts={};await inbox.refresh();
      next({popups:{two},popupAudienceVersion:'one'});
      next({items:{},popups:{two},popupAudienceVersion:'one'});
    });
    assert.equal(await page.evaluate(()=>delivery.length),1);
    assert.equal(await got.count(),0);
    await page.evaluate(()=>delivery[0]({popups:{one}}));
    await page.waitForSelector('.entrance-dialog[open]');
    assert.equal(await page.innerText('.entrance-dialog h2'),'Sale preview');
    await got.click();
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await got.click();
    await page.evaluate(()=>entrance.replay());
    assert.equal(await page.innerText('.entrance-dialog h2'),'Sale preview');
    await page.evaluate(()=>next({popups:{two},popupAudienceVersion:'changed'}));
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await got.click();
    await page.evaluate(async()=>{
      inbox.reset();uid='new-account';receipts={};await inbox.refresh();
      next({popups:{},popupAudienceVersion:'changed'});
      delivery[1]({popups:{one}});
      delivery[2]({popups:{}});
      await Promise.resolve();
      entrance.replay();
    });
    assert.equal(await page.innerText('.entrance-dialog h2'),'You’re caught up!');
    await got.click();
    await page.evaluate(async()=>{
      const plan = subscriptionActive=>window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{
        detail:{userId:uid,signedIn:true,ready:true,subscriptionActive}
      }));
      plan(false);
      plan(false);
      plan(true);
      if (delivery.length !== 4) throw Error('Only a change in plan should refresh delivery');
      delivery.at(-1)({popups:{two}});
      await Promise.resolve();
      await Promise.resolve();
      entrance.replay();
    });
    await page.waitForSelector('.entrance-dialog[open]');
    assert.equal(await page.innerText('.entrance-dialog h2'),'New feature');
    await page.evaluate(()=>inbox.reset());
    await page.click('.popup-starters button:nth-child(4)');
    await page.fill('.popup-manager input[name=heading]','');
    await page.fill('.popup-manager textarea[name=message]','');
    await page.uncheck('.popup-manager input[name=icon]');
    await page.click('[data-design-tab=layout]');
    await page.click('[aria-label="Hide Category Label"]');
    await page.check('.popup-manager input[name=wide]');
    await page.locator('input[name=canvasHeight]').fill('85');
    await page.click('.popup-manager button[type=submit]');
    assert.match(await page.innerText('.popup-manager dialog .popup-toolbar [role=status]'),/Add visible text/);
    await page.click('[data-add-block=heading]');
    await page.fill('.popup-block-list textarea','Special offer');
    await page.click('[aria-label="Move Heading up"]');
    await page.click('[data-add-block=space]');
    await page.click('[data-add-block=divider]');
    await page.click('[data-add-block=text]');
    await page.fill('.popup-block-list [aria-label=Text]','Details');
    await page.click('[data-design-tab=graphics]');
    await page.click('[data-source=coin]');
    await page.click('[data-design-tab=layout]');
    const canvas = await page.locator('.popup-preview .entrance-design').boundingBox();
    assert(canvas.width>550 && canvas.height>=canvas.width*.85-1,JSON.stringify(canvas));
    await page.screenshot({path:path.join(process.env.TEMP,'popLayout.png')});
    await page.click('.popup-manager button[type=submit]');
    await page.locator('.popup-actions button:text("Edit")').last().click();
    assert.equal(await page.innerText('.popup-preview .entrance-heading'),'Special offer');
    assert.equal(await page.innerText('.popup-preview .entrance-text'),'Details');
    assert(await page.locator('.popup-preview h2').isHidden());
    assert.equal(await page.locator('.popup-preview .entrance-wide [data-graphic]').count(),1);
    await page.click('.popup-manager .popup-toolbar button:text("Cancel")');
    await page.click('.popup-starters button:nth-child(2)');
    await page.click('[data-design-tab=audience]');
    const audience = page.locator('[data-design-pane=audience]');
    await audience.getByText('Selected Users',{exact:true}).click();
    await page.click('.popup-manager button[type=submit]');
    assert.match(await page.innerText('.popup-manager dialog .popup-toolbar [role=status]'),/Select at least/);
    await audience.locator('.popup-users button[value=alice]').click();
    await audience.locator('input').fill('bob');
    await audience.locator('input').press('Enter');
    assert.equal(await audience.locator('.popup-users button').count(),1);
    await audience.locator('.popup-users button[value=bob]').click();
    assert.equal(await page.innerText('.popup-audience-summary'),'2 Selected Users');
    await page.click('.popup-manager button[type=submit]');
    const widget = page.locator('.popup-widget').filter({hasText:'2 Selected Users'});
    await widget.getByText('Activate',{exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>rows.at(-1).audience),{type:'selected',uids:['alice','bob']});
    assert.equal(await page.evaluate(()=>rows.at(-1).action),'saveAudiencePopup');
    await widget.getByText('Edit',{exact:true}).click();
    await page.click('.popup-audience-summary');
    assert.equal(await page.getAttribute('[data-design-tab=audience]','aria-pressed'),'true');
    await audience.getByRole('button',{name:/Remove Alice/}).click();
    assert.equal(await page.innerText('.popup-audience-summary'),'1 Selected User');
    await audience.getByText('Subscribers Only',{exact:true}).click();
    await page.click('.popup-manager button[type=submit]');
    assert.deepEqual(await page.evaluate(()=>rows.at(-1).audience),{type:'subscribers'});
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
    await page.setViewportSize({width:390,height:740});
    const top = await sidebar.boundingBox(), grip = await handle.boundingBox();
    assert(Math.abs(grip.y - top.y - top.height)<2,JSON.stringify({grip,top}));
    await handle.click();
    assert(await sidebar.isHidden());
    await handle.click();
    assert(await sidebar.isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS: editor, audience selection, private delivery, images, activation, acknowledgements, replay, live disabling and account cohorts.');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
