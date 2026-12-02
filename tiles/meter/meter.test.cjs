const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'index.html':u.pathname));return u.hostname==='tiles.test'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
 await page.goto('https://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForTimeout(900);
 await page.evaluate(()=>{document.getElementById('profile-modal').hidden=true;document.querySelector('#teachertiles-intro')?.remove();window.TeacherTilesAccount={state:{ready:true,subscriptionActive:true,userId:'test'}};boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera();window.m=createModule('meter',100,80,{record:false});});
 const tile=page.locator('.meter-module');await tile.hover();await page.waitForTimeout(300);
 assert.equal(await page.evaluate(()=>m._boardGetState().goal),100);
 assert.equal(await tile.locator('.meter-water').evaluate(e=>getComputedStyle(e).opacity),'0','empty thermometer has no colored liquid in its bulb');
 assert.equal(await tile.locator('.tile-settings-panel [data-meter-style],.tile-settings-panel input[type=color]').count(),0,'shape and fill are outside settings');
 await tile.locator('.meter-color-toggle').click();assert(await tile.locator('.meter-drawer').evaluate(e=>e.matches(':popover-open')));await tile.locator('.meter-color-toggle').click();assert(!await tile.locator('.meter-drawer').evaluate(e=>e.matches(':popover-open')));
 await tile.locator('.meter-color-toggle').click();await tile.locator('[data-meter-color="#64b27c"]').click();assert.equal(await page.evaluate(()=>m._boardGetState().color),'#64b27c');
 for(const n of [1,5,10])await tile.locator('[data-meter-add="'+n+'"]').click();
 assert.equal(await page.evaluate(()=>m._boardGetState().value),16);
 await tile.locator('.meter-amount').fill('12.5');await tile.locator('.meter-add-form button[type=submit]').click();assert.equal(await page.evaluate(()=>m._boardGetState().value),28.5);
 await tile.screenshot({path:process.env.TEMP+'/meter-thermometer.png'});
 await page.evaluate(()=>{m.querySelector('.meter-goal-input').value=200;m.querySelector('.meter-goal-input').dispatchEvent(new Event('change'));});
 await tile.locator('.meter-shape-toggle').click();await tile.locator('button[data-meter-style="square"]').click();
 await page.waitForTimeout(350);let r=await tile.locator('.meter-track').boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height*.8);await page.mouse.down();await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:8});await page.mouse.up();
 assert(Math.abs(await page.evaluate(()=>m._boardGetState().value)-100)<=1);
 await page.waitForTimeout(300);await tile.screenshot({path:process.env.TEMP+'/meter-square.png'});
 assert(await tile.evaluate(e=>{const track=e.querySelector('.meter-track').getBoundingClientRect(),stage=e.querySelector('.meter-stage').getBoundingClientRect();return track.width>stage.width*.95&&track.height>stage.height*.95;}),'square fills the available stage');
 const saved=await page.evaluate(()=>serializeBoardModule(m));await page.evaluate(s=>{m._cleanup?.();m.remove();window.m=createModule('meter',100,80,{record:false,boardState:s});},saved);assert.equal(await page.evaluate(()=>m._boardGetState().value),100);
 await page.evaluate(()=>{m._cleanup?.();m.remove();window.m=createModule('meter',100,80,{record:false});});assert.equal(await page.evaluate(()=>m._boardGetState().value),100,'accidentally closed progress retained');
 await tile.evaluate(e=>e.requestFullscreen());await page.waitForTimeout(350);await tile.screenshot({path:process.env.TEMP+'/meter-fullscreen.png'});
 assert(await page.evaluate(()=>{const r=m.querySelector('.meter-track').getBoundingClientRect();return r.height>=400&&r.bottom<innerHeight&&r.top>0;}));
 await tile.hover();await tile.locator('.meter-shape-toggle').click();assert(await tile.locator('.meter-drawer').evaluate(e=>{const r=e.getBoundingClientRect();return e.matches(':popover-open')&&r.top>=0&&r.bottom<=innerHeight}),'drawer usable in fullscreen');await page.keyboard.press('Escape');
 await page.evaluate(()=>document.exitFullscreen());await tile.hover();await tile.locator('.meter-reset').click();assert.equal(await page.evaluate(()=>m._boardGetState().value),0);
 for(const style of ['thermometer','square'])for(const [width,height] of [[300,380],[800,450],[500,850]]){
  await page.evaluate(({style,width,height})=>{m._boardSetState({...m._boardGetState(),style,value:0});m.style.width=width+'px';m.style.height=height+'px';},{style,width,height});await page.waitForTimeout(300);
  assert(await tile.evaluate(el=>{const track=el.querySelector('.meter-track'),art=el.querySelector('.meter-art'),r=track.getBoundingClientRect(),bounds=el.getBoundingClientRect();return Math.abs(art.viewBox.baseVal.width-track.clientWidth)<1&&Math.abs(art.viewBox.baseVal.height-track.clientHeight)<1&&r.top>=bounds.top&&r.bottom<=bounds.bottom;}),'art scales to the available tile space');
 }
 await tile.locator('.meter-color-toggle').click();await page.mouse.click(1200,900);assert(!await tile.locator('.meter-drawer').evaluate(e=>e.matches(':popover-open')),'outside click closes drawer');
 assert.deepEqual(errors,[]);console.log('PASS Meter: custom amounts, shortcuts, drag, goal/style, saved board/reopen progress, reset and fullscreen.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
