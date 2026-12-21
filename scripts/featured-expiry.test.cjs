const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.hostname!=='tiles.test'||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill(f.endsWith('index.html')?{contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')}:{path:f})});
 await page.goto('http://tiles.test/');await page.waitForTimeout(4500);
 page.setDefaultTimeout(4500);
 const popup=page.locator('.shop-support-dialog[open]');
 const count=()=>page.locator('#workspace > .module').count();
 const update=tiles=>page.evaluate(async tiles=>{
   const {rememberTileMetadata}=await import('./tiles/shared/tile-metadata-client.js');
   rememberTileMetadata({revision:++window.revision,tiles});
 },tiles);
 const account=patch=>page.evaluate(patch=>{
   Object.assign(TeacherTilesAccount.state,patch);
   window.dispatchEvent(new Event('teachertiles:accountchange'));
 },patch);
 await page.evaluate(()=>{
   document.getElementById('teachertiles-intro')?.remove();
   document.getElementById('profile-modal').hidden=true;
   document.getElementById('boards-view').hidden=true;
   document.documentElement.classList.remove('sandbox-access-locked');
   applyMenuView();
   boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera();
   window.revision=0;
   window.TeacherTilesAccount={state:{signedIn:true,ready:true,userId:'fixture',accessVerified:true}};
   window.add=(type)=>createModule(type,450,300);
   window.snap=()=>TeacherTilesBoard.capture();
 });
 const featured={dice:{featured:true,premium:true}};
 const expired={dice:{featured:false,premium:true}};
 await update(featured);
 await page.evaluate(()=>{
   add('clock');add('dice');add('dice');
   window.example=snap();
 });
 const locks=page.locator('#workspace .plan-tile-action');
 await update(expired);
 await page.waitForFunction(()=>workspace.querySelectorAll('.plan-tile-action').length===2);
 assert.equal(await count(),3);
 assert.equal(await popup.count(),0);
 assert.match(await locks.last().evaluate(el=>getComputedStyle(el).backdropFilter),/blur/);
 await locks.last().click();
 await popup.waitFor();
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>snap().objects.length),3);
 await account({subscriptionActive:true});
 assert.equal(await locks.count(),0);
 await account({subscriptionActive:false});
 assert.equal(await locks.count(),2);
 await update(featured);
 assert.equal(await locks.count(),0);
 await page.evaluate(()=>{TeacherTilesBoard.load({objects:[example.objects[0]]});TeacherTilesTabs.merge(workspace.querySelector('.module'),add('dice'));});
 await update(expired);
 assert.equal(await page.evaluate(()=>snap().objects[0].tabs.items.length),2);
 await page.evaluate(()=>{const m=workspace.querySelector('.module');TeacherTilesTabs.switchTo(m,m._tileTabs.items.findIndex(p=>p.type==='dice'));});
 assert.equal(await locks.count(),1);
 await page.evaluate(()=>{const m=workspace.querySelector('.module');TeacherTilesTabs.switchTo(m,m._tileTabs.items.findIndex(p=>p.type==='clock'));});
 assert.equal(await locks.count(),0);
 assert.equal(await page.evaluate(()=>snap().objects[0].tabs.items.length),2);
 await page.evaluate(()=>TeacherTilesBoard.load(example));
 assert.equal(await locks.count(),2);
 await update({dice:{premium:false,featured:false}});
 assert.equal(await locks.count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: Premium and expired Featured tiles lock in place, survive restore, and preserve tabs.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
