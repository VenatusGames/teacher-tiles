const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1350,height:920}}),errors=[];
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  let config={revision:1,shelfCategories:{},products:{},bundles:{},banners:{hidden:[],custom:[]}};
  await page.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.pathname.endsWith('/shopManagement'))return r.fulfill({json:config});
   if(url.hostname!=='tiles.test')return r.abort();
   if(url.pathname==='/dev/editor')return r.fulfill({contentType:'text/html',body:'<link rel="stylesheet" href="sandbox/portal.css"><link rel="stylesheet" href="sandbox/product-management.css"><body></body>'});
   if(url.pathname.endsWith('/firebase-auth.js'))return r.fulfill({contentType:'text/javascript',body:'export {}'});
   const local=url.pathname==='/dev/home'?'/home-site/index.html':decodeURIComponent(url.pathname.replace(/^\/dev\//,'/')).replace('/board.html','/index.html');
   const file=path.join(process.cwd(),local);
   // Emulate Pages reusing shared preview files from the root deployment.
   if(url.pathname.startsWith('/dev/assets/themes/previews/'))return r.abort();
   if(['/assets/themes/baked.css','/assets/themes/basic-bamboo.css'].includes(local)){
    return r.fulfill({contentType:'text/css',body:fs.readFileSync(file,'utf8').replace(/(["'])(?:assets\/themes\/)?previews\//g,'$1/assets/themes/previews/')});
   }
   return fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort();
  });
  await page.goto('https://tiles.test/dev/editor');
  await page.evaluate(async initial=>{
   window.settings=initial;
   const {createProductManagementPanel}=await import('./sandbox/product-management.js');
   const panel=createProductManagementPanel(async(name,req)=>{
    if(req.action==='list')return {config:structuredClone(settings),catalog:[]};
    if(req.action!=='saveShelfCategories'||req.expectedRevision!==settings.revision)throw Error('Invalid request');
    settings.shelfCategories[req.id]=req.categories;
    settings.revision++;
    return structuredClone(settings);
   });
   document.body.append(panel.element);panel.element.hidden=false;await panel.load();
  },config);
  await page.locator('[data-tab=shelves]').click();
  const button=name=>page.getByRole('button',{name,exact:true});
  const choices={theme:'wood',cursor:'pixel',effect:'confetti',sticker:'presents'};
  for(const [type,id] of Object.entries(choices)){
   await page.locator('[data-shelf='+type+']').click();
   await button('Add Category').click();
   await page.locator('[name=categoryName]').fill('Custom '+type);
   await page.locator('.pm-pack-list input[value="'+id+'"]').check();
   await button('Save Changes').click();
   await page.locator('dialog').waitFor({state:'hidden'});
   await button('Move Custom '+type+' Earlier').click();
   assert.equal(await page.locator('.pm-shelf-card strong').nth(-2).textContent(),'Custom '+type);
  }
  await page.locator('[data-shelf=theme]').click();
  await page.locator('.pm-shelf-card').filter({hasText:'Custom theme'}).getByText('Edit').click();
  await page.locator('[name=categoryName]').fill('Grain');
  await page.locator('.pm-pack-list input[value=bamboo]').check();
  await button('Save Changes').click();
  config=await page.evaluate(()=>settings);
  assert.equal(config.revision,10);
  await page.goto('https://tiles.test/dev/board.html');
  await page.evaluate(()=>{document.querySelector('#teachertiles-intro')?.remove();document.querySelector('#profile-modal').hidden=true});
  for(const [type,toggle] of Object.entries({theme:'theme',cursor:'cursors',effect:'tile-effects',sticker:'sticker'})){
   await page.locator('#'+toggle+'-shelf-toggle').evaluate(b=>b.click());
   const root=page.locator('.'+type+'-picker').first();
   const cards=root.locator(type==='sticker'?'.sticker-picker-category':'.th-category');
   await cards.filter({hasText:type==='theme'?'Grain':'Custom '+type}).first().waitFor();
   assert.equal(await cards.first().locator(type==='sticker'?':scope > span:last-child':'.th-caption').evaluate(el=>el.firstChild.textContent),'All');
   const covers=type==='sticker'?cards.filter({hasText:/All/}):cards.first();
   assert.equal(await covers.count(),type==='sticker'?2:1);
   for(const card of await covers.all()){
    assert.equal(await card.locator(type==='sticker'?'.sticker-picker-art i':'.th-cover .th-art').count(),3);
    assert.doesNotMatch(await card.innerHTML(),/christmas|menorah|halloween|thanksgiving|presents|pumpkin|candy-corn|snowmen|jack-o-lantern/i);
   }
   if(type==='theme'){
    await cards.first().click();
    assert(await root.locator('[data-pack-id="menorah-window"]').isVisible());
    const media=await root.locator('.th-card').evaluateAll(async cards=>{
     const urls=[];
     for(const card of cards){
      const id=card.dataset.packId;
      if(!['wood','bamboo','cosmos','corkboard','metal','cardboard'].includes(id))continue;
      const url=getComputedStyle(card.querySelector('.th-art')).backgroundImage;
      if(!url.startsWith('url('))throw Error(id+' has no preview: '+url);
      const img=new Image();img.src=url.slice(5,-2);await img.decode();urls.push(img.src);
     }
     return urls;
    });
    assert.equal(media.length,6);
    await root.locator('.th-back').click();
   }
   await cards.filter({hasText:type==='theme'?'Grain':'Custom '+type}).first().click();
   if(type==='sticker')assert(await root.locator('.sticker-picker-cell').count()>0);
   else assert.deepEqual((await root.locator('[data-pack-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.packId))).sort(),type==='theme'?['bamboo','wood']:[choices[type]]);
  }
  for(const area of ['.profile-web-links','.footer-socials']){
   if(area==='.footer-socials')await page.goto('https://tiles.test/dev/home',{waitUntil:'domcontentloaded'});
   if(area==='.footer-socials')assert.equal(await page.locator('.footer-socials svg').first().evaluate(e=>getComputedStyle(e).width),'22px');
   assert.deepEqual(await page.locator(area+' .tt-social').evaluateAll(links=>links.map(a=>a.href)),['https://www.instagram.com/teachertiles/','https://www.tiktok.com/@teachertiles']);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS shelf editor, saved assignments, All, shared preview assets and social links');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
