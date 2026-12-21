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
 assert.equal(await locks.last().textContent(),'Subscribe');
 const shield=page.locator('#workspace .plan-tile-shield').last();
 assert.match(await shield.evaluate(el=>getComputedStyle(el).backdropFilter),/blur/);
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
 assert.equal(await page.locator('#workspace .tile-tab').count(),2);
 await page.locator('#workspace .tile-tab').first().evaluate(button=>button.click());
 assert.equal(await locks.count(),0);
 assert.equal(await page.evaluate(()=>snap().objects[0].tabs.items.length),2);
 await page.evaluate(()=>TeacherTilesBoard.load(example));
 assert.equal(await locks.count(),2);
 const tile=shield.locator('..');
 const rect=await shield.boundingBox();
 await page.mouse.move(rect.x+40,rect.y+40);
 await page.mouse.down();
 await page.mouse.move(rect.x+180,rect.y+100,{steps:12});
 await page.mouse.up();
 await page.waitForTimeout(300);
 const after=await shield.boundingBox();
 assert.ok(Math.abs(after.x-rect.x-140)<2&&Math.abs(after.y-rect.y-60)<2,JSON.stringify({rect,after}));
 assert.equal(await popup.count(),0);
 await page.keyboard.press('Control+d');
 assert.equal(await count(),3);
 await page.mouse.move(after.x+after.width-22,after.y+22,{steps:5});
 await tile.locator(':scope > .module-delete').click();
 assert.equal(await count(),2);
 assert.equal(await locks.count(),1);
 await page.keyboard.press('Control+z');
 assert.equal(await count(),3);
 assert.equal(await locks.count(),2);
 assert.equal(await tile.evaluate(m=>[...m.children].filter(el=>!el.matches('.module-delete,.plan-tile-shield')).every(el=>el.inert)),true);
 await update({dice:{premium:false,featured:false}});
 assert.equal(await locks.count(),0);
 // Use real content, colors and saved settings, then simulate a tile that
 // resets itself as it shuts down. Its dormant controls must never win a save.
 await account({subscriptionActive:true});
 const original=await page.evaluate(()=>{
   TeacherTilesBoard.load({...example,objects:[]});
   const board=add('scoreboard'),meter=add('meter');
   board.dataset.bg='blue';
   board.dataset.font='mono';
   board._boardSetState({names:['Owls','Foxes'],scores:[19,23],colors:['#2b6133','#923fa2']});
   meter._boardSetState({title:'Class Books',goal:250,value:127,color:'#bc4a38',style:'square',showGoalTitle:false});
   const deactivate=board._deactivate;
   board._deactivate=()=>{deactivate?.();board._boardSetState({});};
   return snap().objects.map(o=>o.special);
 });
 await account({subscriptionActive:false});
 assert.equal(await locks.count(),2);
 const saved=await page.evaluate(()=>{
   const board=workspace.querySelector('.scoreboard-module');
   board.style.left='112px';
   return snap();
 });
 assert.deepEqual(saved.objects.map(o=>o.special),original);
 await account({subscriptionActive:true});
 assert.equal(await locks.count(),0);
 assert.deepEqual(await page.evaluate(()=>snap().objects.map(o=>o.special)),original);
 await account({subscriptionActive:false});
 await page.evaluate(state=>TeacherTilesBoard.load(state),saved);
 assert.equal(await locks.count(),2);
 const sizes=await page.evaluate(()=>{
   const shield=workspace.querySelector('.scoreboard-module .plan-tile-shield');
   const measure=(width,height)=>{
     shield.style.width=width+'px';shield.style.height=height+'px';
     const box=shield.getBoundingClientRect(),lock=shield.querySelector('svg').getBoundingClientRect();
     const button=shield.querySelector('button').getBoundingClientRect();
     return {width,height,icon:lock.width,button:button.width,fit:lock.top>=box.top&&button.bottom<=box.bottom&&button.width<=box.width&&lock.bottom<=button.top};
   };
   const sizes=[measure(140,90),measure(360,280),measure(840,540)];
   shield.removeAttribute('style');
   return sizes;
 });
 assert(sizes.every(s=>s.fit),JSON.stringify(sizes));
 assert(sizes[1].icon>65&&sizes[1].button>155,JSON.stringify(sizes));
 await account({subscriptionActive:true});
 assert.equal(await locks.count(),0);
 const renewed=await page.evaluate(()=>snap().objects);
 assert.deepEqual(renewed.map(o=>o.special),original);
 assert.equal(renewed[0].dataset.bg,'blue');
 assert.equal(renewed[0].dataset.font,'mono');
 assert.equal(renewed[0].transform.left,112);
 await page.evaluate(()=>workspace.querySelector('.scoreboard-module .score-card').click());
 assert.deepEqual(await page.evaluate(()=>snap().objects[0].special.scores),[20,23]);
 console.log('PASS: renewal restores scores, names, colors, goal progress, styling and placement.',sizes);
 // A successful checkout in a different tab requests fresh account data.
 // A signal alone must never grant access.
 await account({subscriptionActive:false});
 await page.evaluate(()=>{
   window.renewals=0;
   TeacherTilesAccount.refresh=async()=>{window.renewals++};
   const channel=new BroadcastChannel('teachertiles-membership');
   channel.postMessage({userId:'different-teacher'});
   channel.postMessage({userId:'fixture'});
   channel.close();
 });
 await page.waitForFunction(()=>window.renewals===1);
 assert.equal(await locks.count(),2);
 await account({subscriptionActive:true});
 assert.equal(await locks.count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: Premium and expired Featured tiles lock in place, survive restore, and preserve tabs.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
