const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

// Exercise the live board, shop, shelf and recovery listeners with a local
// account instead of signing in, writing a real board or starting checkout.
const auth=fs.readFileSync('firebase-auth.js','utf8');
const recovery=auth.slice(auth.indexOf('let pendingBoardCosmetics='),auth.indexOf('setInterval(()=>{if(currentUser&&activeBoardId'));
assert.ok(recovery.includes('function checkActiveCosmetics()'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1400,height:950}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='tiles.test')return route.abort();
    const file=path.join(process.cwd(),decodeURIComponent(url.pathname==='/'?'index.html':url.pathname));
    if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:fs.readFileSync(file,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')});
    return route.fulfill({path:file});
  });
  await page.goto('http://tiles.test/');
  await page.waitForFunction(()=>window.TeacherTilesShop&&window.TeacherTilesBoard);
  await page.evaluate(()=>{
    document.getElementById('teachertiles-intro')?.remove();
    document.getElementById('profile-modal').hidden=true;
    document.getElementById('boards-view').hidden=true;
    document.documentElement.classList.remove('sandbox-access-locked');
    window.TeacherTilesAccount={state:{ready:true,loading:false,signedIn:true,userId:'demo',ownedProductIds:[],accessVerified:true}};
    window.updateAccess=patch=>{
      Object.assign(TeacherTilesAccount.state,patch);
      window.dispatchEvent(new Event('teachertiles:accountchange'));
    };
    window.saves=0;
    window.base=TeacherTilesBoard.capture();
    window.base.theme='light';
    window.base.objects=[{id:'paid',type:'dice',transform:{left:100,top:100,width:400,height:300}}];
    window.holiday={...base,theme:'bamboo-green',objects:[...base.objects,{id:'bulb',type:'sticker',sticker:{src:'assets/stickers/christmas-lights/red.webp',name:'Red'}}]};
  });
  await page.addScriptTag({type:'module',content:`
    import {boardCosmetics,cosmeticAccessDialog,openCosmeticShop} from './boards/access.js';
    const currentUser={uid:'demo'},activeBoardId='a',boardLoading=false;
    const scheduleBoardSave=()=>window.saves++,boardApi=()=>window.TeacherTilesBoard;
    ${recovery}
  `});
  await page.waitForFunction(()=>typeof window.TeacherTilesBoardAccessCheck==='function');
  const notice=page.locator('.board-access-dialog[open]');
  const close=async()=>{
    await notice.getByRole('heading',{name:'Your plan has expired.'}).waitFor();
    await notice.getByRole('button',{name:'Back'}).click();
    await notice.waitFor({state:'hidden'});
  };
  const capture=()=>page.evaluate(()=>TeacherTilesBoard.capture());
  await page.evaluate(()=>TeacherTilesBoard.load({...base,objects:[...base.objects,
    {id:'note',type:'sticky',dataset:{tileSkin:'sticky-taped'}}]}));
  assert.equal(await notice.count(),0);
  assert.equal(await page.locator('#workspace .plan-tile-action').count(),1);
  assert.equal(await page.evaluate(()=>saves),0);
  await page.evaluate(()=>{updateAccess({accessVerified:false});TeacherTilesBoard.load(holiday)});
  assert.equal((await capture()).objects.length,2);
  assert.equal((await capture()).theme,'bamboo-green');
  assert.equal(await notice.count(),0);
  await page.evaluate(()=>updateAccess({accessVerified:true,ownedProductIds:['theme-bamboo','sticker-christmas-lights']}));
  assert.equal((await capture()).objects.length,2);
  assert.equal(await page.evaluate(()=>document.body.dataset.theme),'bamboo-green');
  assert.equal(await notice.count(),0);
  await page.evaluate(()=>updateAccess({ownedProductIds:['theme-bamboo']}));
  await close();
  assert.deepEqual((await capture()).objects.map(o=>o.type),['dice']);
  assert.equal((await capture()).theme,'bamboo-green');
  await page.evaluate(()=>updateAccess({ownedProductIds:[]}));
  await close();
  assert.equal((await capture()).theme,'light');
  await page.evaluate(()=>TeacherTilesBoard.load(holiday));
  await close();
  assert.deepEqual((await capture()).objects.map(o=>o.type),['dice']);
  assert.equal(await page.evaluate(()=>saves),3);
  await page.evaluate(()=>{
    updateAccess({subscriptionActive:true});
    TeacherTilesBoard.load(holiday);
    applyAppCursor(CURSOR_CATALOG.find(c=>c.productId).id);
    TeacherTilesTileEffects.equip('frost');
  });
  assert.equal(await page.locator('#workspace .plan-tile-action').count(),0);
  assert.equal(await notice.count(),0);
  assert.equal(await page.evaluate(()=>TeacherTilesTileEffects.selected().id),'frost');
  await page.evaluate(()=>{TeacherTilesBoard.load(base);updateAccess({subscriptionActive:false})});
  await close();
  assert.equal(await page.evaluate(()=>localStorage.getItem(ACTIVE_CURSOR_KEY)),'default');
  assert.equal(await page.evaluate(()=>localStorage.getItem('teacherTilesActiveTileEffect')),'rainbow');
  await page.evaluate(()=>updateAccess({}));
  assert.equal(await notice.count(),0);
  assert.equal(await page.evaluate(()=>saves),3);
  await page.evaluate(()=>TeacherTilesBoard.load(holiday));
  await notice.getByRole('button',{name:'Subscribe',exact:true}).click();
  const monthly=notice.locator('[data-plan="monthly"]');
  const annual=notice.locator('[data-plan="annual"]');
  await monthly.waitFor();
  assert.equal(await monthly.locator('strong').textContent(),'$2.99');
  assert.equal(await annual.locator('strong').textContent(),'$25.99');
  await annual.click();
  assert.equal(await annual.getAttribute('aria-pressed'),'true');
  assert(await page.locator('#shop-modal').isHidden());
  await notice.locator('[data-back]').click();
  await notice.waitFor({state:'hidden'});
  assert(await page.locator('#shop-modal').isHidden());
  assert(await page.locator('#workspace .plan-tile-action').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS: paid tiles alone, cached restore, owned cosmetics, live expiry, board reopen, cursor and effect resets.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
