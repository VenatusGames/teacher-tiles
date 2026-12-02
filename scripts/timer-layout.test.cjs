const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'index.html':u.pathname));return u.hostname==='tiles.test'&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()});
 await page.goto('https://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForTimeout(800);
 await page.evaluate(()=>{document.getElementById('profile-modal').hidden=true;window.TeacherTilesAccount={state:{subscriptionActive:true}};boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera();});
 for(const [type,skin] of [['timer',''],['halloweentimer',''],['thanksgivingtimer',''],['christmastimer',''],['christmastimer','christmastimer-snowman'],['christmastimer','christmastimer-cookies']]){
  await page.evaluate(([type,skin])=>{window.t=createModule(type,80,70,{record:false,tileSkin:skin});t._boardTimerSetState({total:36600,left:36599,running:false});},[type,skin]);
  for(const [width,height] of [[370,500],[800,500],[400,900]]){
   await page.evaluate(([width,height])=>{t.style.width=width+'px';t.style.height=height+'px';},[width,height]);
   for(const hover of [true,false]){
    await page.evaluate(hover=>{t.classList.toggle('is-settings-open',hover);t.classList.toggle('is-pointer-over',hover);},hover);await page.waitForTimeout(650);
    const bounds=await page.evaluate(()=>{const read=t.querySelector('.timer-readout').getBoundingClientRect(),clock=t.querySelector('.timer-remaining').getBoundingClientRect(),stage=t.querySelector('.timer-stage').getBoundingClientRect(),visual=t.querySelector('.timer-visual').getBoundingClientRect();return {read:read.toJSON(),clock:clock.toJSON(),stage:stage.toJSON(),visual:visual.toJSON(),internal:t.querySelector('.timer-readout').parentElement.matches('.timer-visual')};});
    assert(bounds.read.top>=bounds.stage.top-1&&bounds.read.bottom<=bounds.stage.bottom+1&&bounds.clock.left>=bounds.stage.left-1&&bounds.clock.right<=bounds.stage.right+1,JSON.stringify({type,skin,width,height,hover,bounds}));
    if(type==='christmastimer'&&!skin){assert(bounds.internal);assert(Math.abs((bounds.read.top+bounds.read.bottom-bounds.visual.top-bounds.visual.bottom)/2)<1,'ornament clock stays centered');}
    if(skin.startsWith('christmastimer-'))assert(!bounds.internal,'character clocks remain above');
   }
  }
  await page.evaluate(()=>{t.style.display='none';});await page.waitForTimeout(60);await page.evaluate(()=>{t.style.display='';boardCamera.scale=.6;applyBoardCamera()});await page.waitForTimeout(350);
  await page.locator('.module[data-type="'+type+'"]').last().evaluate(e=>e.requestFullscreen());await page.waitForTimeout(400);
  assert(await page.evaluate(()=>{const r=t.querySelector('.timer-readout').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}),'fullscreen clock stays on screen');
  await page.evaluate(()=>document.exitFullscreen());await page.waitForTimeout(100);await page.evaluate(()=>{t._cleanup?.();t.remove();boardCamera.scale=1;applyBoardCamera()});
 }
 assert.deepEqual(errors,[]);console.log('PASS: timer clocks stay in bounds after resizing, hover transitions, hide/show, camera zoom, and fullscreen across visual/holiday timers.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
