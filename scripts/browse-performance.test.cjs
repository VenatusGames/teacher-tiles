const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Offline UI fixture: no auth/network requests or account mutations.
  await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
   if(u.hostname!=='tiles.test'||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   if(file.endsWith('index.html'))return r.fulfill({contentType:'text/html',body:fs.readFileSync(file,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')});
   return r.fulfill({path:file});
  });
  await page.goto('http://tiles.test/',{waitUntil:'load'});
  await page.evaluate(()=>document.getElementById('profile-modal').hidden=true);
  async function checkReopen(toggle,selector){
   const retained=await page.evaluate(({toggle,selector})=>{
    const first=document.querySelector(selector);
    document.getElementById('asset-shelf-close').click();
    document.getElementById(toggle).click();
    return !!first&&first===document.querySelector(selector);
   },{toggle,selector});
   assert(retained,selector+' stays mounted on an unchanged reopen');
  }
  async function scrollCheck(selector){
   const list=page.locator(selector);await list.waitFor({state:'visible'});
   await list.evaluate(async el=>{for(let i=0;i<30;i++){el.scrollTop=i*400;await new Promise(requestAnimationFrame)}el.scrollTop=0});
   await page.waitForTimeout(250);
   const height=await list.evaluate(el=>el.scrollHeight);
   await list.evaluate(async el=>{for(let i=0;i<30;i++){el.scrollTop=i/30*(el.scrollHeight-el.clientHeight);await new Promise(requestAnimationFrame)}});
   assert(await list.evaluate(el=>el.classList.contains('is-browse-scrolling')),'scroll work is paused during a gesture');
   await page.waitForTimeout(220);
   assert.equal(await list.evaluate(el=>el.classList.contains('is-browse-scrolling')),false,'hover work resumes at rest');
   assert(Math.abs(await list.evaluate(el=>el.scrollHeight)-height)<=2,'scroll height stays stable');
   assert(await list.evaluate(el=>el.scrollWidth<=el.clientWidth),'no horizontal overflow');
   await list.evaluate(el=>el.scrollTop=0);await page.waitForTimeout(220);
  }
  await page.locator('#sticker-shelf-toggle').evaluate(e=>e.click());await page.waitForTimeout(400);
  await page.getByRole('button',{name:'All Stickers',exact:true}).click();
  await checkReopen('sticker-shelf-toggle','.sticker-picker-chunk');
  await page.locator('#sticker-shelf-search').fill('nosuchsticker123');
  await page.locator('.sticker-picker-empty').waitFor();
  await page.evaluate(()=>{
   document.getElementById('asset-shelf-close').click();
   document.getElementById('sticker-shelf-toggle').click();
  });
  assert.equal(await page.locator('#sticker-shelf-search').inputValue(),'');
  assert(await page.locator('.sticker-picker-chunk').count(),'cleared search restores the gallery');
  await scrollCheck('.sticker-picker-results');
  const sticker=page.locator('.sticker-picker [data-sticker-src="assets/stickers/default/apple.png"]');
  assert.equal(await sticker.locator('img').getAttribute('src'),'assets/stickers/thumbnails/default/apple.webp');
  assert.equal(await sticker.getAttribute('data-sticker-src'),'assets/stickers/default/apple.png','full quality placement source is retained');
  await sticker.scrollIntoViewIfNeeded();await page.waitForTimeout(250);await sticker.hover();
  const favorite=sticker.locator('..').locator('.sticker-picker-favorite');await favorite.click();assert.equal(await favorite.getAttribute('aria-pressed'),'true');
  await page.locator('.sticker-picker-back').click();
  assert(await page.locator('.sticker-picker-categories').isVisible());
  await page.getByRole('button',{name:'All Stickers',exact:true}).click();
  assert.equal(await sticker.locator('..').locator('.sticker-picker-favorite').getAttribute('aria-pressed'),'true');
  await page.locator('#theme-shelf-toggle').evaluate(e=>e.click());await page.waitForTimeout(400);
  await page.locator('.theme-picker').getByText('All Themes',{exact:true}).click();
  await checkReopen('theme-shelf-toggle','.theme-picker-results .th-card');
  const access=await page.evaluate(()=>{
   const click=id=>document.getElementById(id).click();
   const crowns=()=>document.querySelectorAll('.theme-picker-results .th-card>.subscription-access-crown').length;
   const previous=window.TeacherTilesAccount;
   click('cursors-shelf-toggle');
   window.TeacherTilesAccount={state:{ready:true,subscriptionActive:true,ownedProductIds:[]}};
   window.dispatchEvent(new Event('teachertiles:shopownershipchange'));
   click('theme-shelf-toggle');
   const premium=crowns();
   click('asset-shelf-close');
   window.TeacherTilesAccount=previous;
   click('theme-shelf-toggle');
   return {premium,restored:crowns()};
  });
  assert(access.premium>0&&access.restored===0,'reopen reflects both gained and lost access');
  await scrollCheck('.theme-picker-results');
  await page.locator('.theme-picker-results .th-card').first().click();assert(await page.locator('.theme-pack-fan').isVisible());
  await page.locator('.theme-pack-fan [data-variation]').first().click();
  assert.equal(await page.locator('.theme-pack-fan [data-variation]').first().getAttribute('aria-pressed'),'true');
  await page.locator('.theme-pack-fan header button').click();
  await page.evaluate(()=>window.TeacherTilesShop.open());await page.waitForTimeout(400);await scrollCheck('.shop-content');
  assert.equal(await page.locator('.shop-content').evaluate(el=>getComputedStyle(el.querySelector('.shop-product__preview')).contain),'content');
  const visiblePreviews=await page.locator('.shop-content').evaluate(el=>{const viewport=el.getBoundingClientRect();return [...el.querySelectorAll('.shop-product__preview')].filter(p=>{const r=p.getBoundingClientRect();return r.height&&r.bottom>viewport.top&&r.top<viewport.bottom}).every(p=>getComputedStyle(p).contentVisibility!=='hidden')});assert(visiblePreviews,'visible shop artwork is restored');
  await page.screenshot({path:path.join(process.env.TEMP||'/tmp','browse-performance-shop.png')});
  await page.locator('#shop-close').click();
  await page.locator('#shop-modal[hidden]').waitFor({state:'attached'});
  const moved=await page.evaluate(()=>{
   const grid=document.querySelector('.shop-category-grid');
   const observer=new MutationObserver(()=>{});
   observer.observe(grid,{childList:true});
   window.TeacherTilesShop.open();
   const count=observer.takeRecords().length;
   observer.disconnect();return count;
  });
  assert.equal(moved,0,'reopening the shop keeps existing categories in place');
  await page.setViewportSize({width:375,height:800});await page.locator('.shop-close').click();
  await page.locator('#sticker-shelf-toggle').evaluate(e=>e.click());await page.waitForTimeout(450);await scrollCheck('.sticker-picker-results');
  await page.screenshot({path:path.join(process.env.TEMP||'/tmp','browse-performance-mobile.png')});
  assert.deepEqual(errors,[]);
  console.log('PASS: desktop/mobile scrolling, stable heights, scroll pause/resume, thumbnails with original placement sources, favorites, category navigation, and theme selection');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
