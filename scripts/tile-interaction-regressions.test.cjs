const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'index.html':u.pathname));return u.hostname==='tiles.test'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
 await page.goto('https://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForTimeout(900);
 await page.evaluate(()=>{document.getElementById('profile-modal').hidden=true;document.querySelector('#teachertiles-intro')?.remove();window.TeacherTilesAccount={state:{ready:true,subscriptionActive:true}};boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera();window.effects=[];const launch=window.launchConfetti;window.launchConfetti=m=>{effects.push(m.dataset.type);launch(m);};window.playUiSfx=()=>{};});
 for(const [type,button] of [['abc','.flashcard-forward'],['numberflashcards','.flashcard-forward'],['cvcword','.flashcard-forward'],['highfrequency','.flashcard-forward'],['customflashcards','.flashcard-forward']]){
  await page.evaluate(({type,button})=>{window.t=createModule(type,200,150,{record:false});let state=t._boardGetState();if(type==='customflashcards')state={sets:[{id:'set',name:'Test',cards:[{id:'card',text:'Hello'}]}],activeSetId:'set',currentCardId:'card'};state={...state,remaining:[],remainingWords:[],remainingCardIds:[],completed:false};delete state.cardNavigation;t._boardSetState(state);t.querySelector(button).click();}, {type,button});
  assert.equal(await page.evaluate(()=>effects.at(-1)),type,'set completion celebrates '+type);
  await page.waitForTimeout(450);
  assert(await page.evaluate(()=>{const c=t.querySelector('.confetti-layer canvas');return c&&c.width>0&&c.height>0&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>0);}),type+' draws visible effect pixels');
  if(type==='abc')await page.locator('.abc-module').screenshot({path:process.env.TEMP+'/flashcard-visible-effect.png'});
  const count=await page.evaluate(()=>effects.length);
  await page.evaluate(button=>{t.querySelector(button).click();t._boardSetState(t._boardGetState());},button);
  assert.equal(await page.evaluate(()=>effects.length),count,'repeated clicks and restored completed decks do not celebrate again');
  await page.evaluate(()=>{t._cleanup?.();t.remove()});
 }
 // Compare the first animation frame with later frames for freshly-created and switched skins.
 const metrics=await page.evaluate(async()=>{
  window.t=createModule('christmastimer',300,200,{record:false});
  const read=()=>{const c=t.querySelector('.timer-readout').getBoundingClientRect(),v=t.querySelector('.timer-visual').getBoundingClientRect(),s=t.querySelector('.timer-stage').getBoundingClientRect();return {stage:s.toJSON(),read:c.toJSON(),visual:v.toJSON(),style:t.querySelector('.timer-visual').getAttribute('style'),init:t.classList.contains('timer-initializing'),cx:(c.left+c.right)/2,cy:(c.top+c.bottom)/2,vx:(v.left+v.right)/2,vy:(v.top+v.bottom)/2,inside:c.top>=s.top-1&&c.bottom<=s.bottom+1&&c.left>=s.left-1&&c.right<=s.right+1}};
  const frames=[];for(let i=0;i<5;i++){await new Promise(requestAnimationFrame);frames.push(read())}
  t=applyTileSkinToModule(t,'christmastimer-cookies');const cookies=[];for(let i=0;i<5;i++){await new Promise(requestAnimationFrame);cookies.push(read())}t._cleanup?.();t.remove();return {frames,cookies};
 });
 assert(metrics.frames.every(m=>m.inside&&Math.abs(m.cx-m.vx)<1&&Math.abs(m.cy-m.vy)<1),JSON.stringify(metrics));assert(metrics.cookies.every(m=>m.inside),JSON.stringify(metrics.cookies));
 await page.evaluate(()=>{let t=createModule('clock',450,220,{record:false});TeacherTilesTabs.add(t);t=workspace.querySelector('.module');TeacherTilesTabs.add(t);t=workspace.querySelector('.module');window.t=t;t._tileTabs.items.forEach((item,i)=>item.tabLabel=['First','Second','Third'][i]);TeacherTilesTabs.reorder(t,0,1);TeacherTilesTabs.reorder(t,1,0);});
 await page.locator('.clock-module').hover();await page.waitForTimeout(300);
 let buttons=page.locator('.tile-tab-strip .tile-tab'),a=await buttons.nth(0).boundingBox(),b=await buttons.nth(2).boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height-2,{steps:12});await page.mouse.up();await page.waitForTimeout(200);
 assert.deepEqual(await page.evaluate(()=>t._tileTabs.items.map(x=>x.tabLabel)),['Second','Third','First']);assert.equal(await page.evaluate(()=>t._tileTabs.active),1,'drag keeps Third active');
 await page.locator('.tile-tab-strip .tile-tab').nth(2).focus();await page.keyboard.press('Alt+ArrowUp');assert.deepEqual(await page.evaluate(()=>t._tileTabs.items.map(x=>x.tabLabel)),['Second','First','Third']);
 await page.evaluate(()=>undoBoardAction());assert.deepEqual(await page.evaluate(()=>workspace.querySelector('.module')._tileTabs.items.map(x=>x.tabLabel)),['Second','Third','First'],'Undo restores order');
 assert.deepEqual(errors,[]);console.log('PASS flashcard completion effects (all five types), silent restores, first-frame timer placement, bookmark pointer and keyboard reordering.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
