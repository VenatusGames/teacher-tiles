const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
const page=await browser.newPage({hasTouch:true,viewport:{width:1366,height:800}}),errors=[],requests=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/*',r=>{
 const url=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(url.pathname))
 if(url.pathname==='/test')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{width:100%;height:100%;border:0}#host{width:100vw;height:100vh}</style><div id="host"></div>'})
 if(url.hostname!=='tiles.test')return r.abort()
 if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''})
 requests.push(url.pathname);if(url.pathname==='/index.html')return r.fulfill({contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')})
 return r.fulfill({path:f})
})
await page.goto('https://tiles.test/index.html')
const f=page.mainFrame()
await f.evaluate(()=>{document.getElementById('teachertiles-intro')?.remove();window.TeacherTilesAccount={state:{signedIn:true,ready:true,subscriptionActive:true}};applyMenuView();document.querySelector('#profile-modal').hidden=true;document.querySelector('#boards-view').hidden=true;clearTeacherTilesBoard()
Object.assign(boardCamera,{x:0,y:0,scale:1});applyBoardCamera()
})
page.setDefaultTimeout(3000)
const names=["stationrotation","firstthen","materialsneeded","mustdomaydo","documentcamera"]
async function openTile(type,state){
 await page.evaluate(([type,state])=>{
   clearTeacherTilesBoard()
   const m=window.m=createModule(type,350,210,{record:false})
   m.style.left='165px';m.style.top='110px';bringToFront(m)
   if(state)m._boardSetState(state)
 },[type,state])
 await page.mouse.move(391,177)
 await page.waitForTimeout(440)
}
const tile=page.locator('.classroom-widgets')
const get=()=>page.evaluate(()=>m._boardGetState())
const key=k=>tile.locator('[data-key="'+k+'"]')
const action=k=>tile.locator('[data-act="'+k+'"]')
const assert=require('node:assert/strict')
const saved=[]
const pause=()=>page.waitForTimeout(330)
const tap=async k=>key(k).tap()
const hit=async k=>action(k).click()
const choose=async n=>{
 await tile.locator('.tt-format-select').click()
 await tile.getByRole('option').nth(n).click()
}
const move=async (a,b)=>{
 const pos=await a.boundingBox(),to=await b.boundingBox()
 await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);await page.mouse.down()
 await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:12});await page.mouse.up()
}
const geometry=async()=>{
 await tile.hover();await pause()
 const conflicts=await tile.evaluate(m=>{
  const boxes=[...m.querySelectorAll('.board-tool-actions button,.board-tool-actions input,.board-tool-actions select,.tile-settings-toggle,.tile-skins-toggle,.tile-appearance-toggle,.module-delete,.module-pin,.module-fullscreen,.module-tab-add,output')].filter(b=>b.getBoundingClientRect().width)
  const r=m.getBoundingClientRect(),issues=[]
  for(const b of boxes){
   const a=b.getBoundingClientRect()
   if(a.left<r.left||a.top<r.top||a.right>r.right||a.bottom>r.bottom||b.scrollWidth>b.clientWidth+1)issues.push(b.className+' '+b.textContent+' overflow')
   for(const el of boxes){
    const c=el.getBoundingClientRect()
    if(b!==el&&a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)issues.push([b.className,el.className])
   }
  }
  return issues
 })
 assert.deepEqual(conflicts,[])
}
for(const type of names){
 console.log(type)
 await openTile(type)
 assert(await tile.locator('.board-tool-title').isHidden())
 const xy=await tile.boundingBox()
 switch(type){
 case 'stationrotation':{
   await hit('edit')
   await tile.locator('textarea').first().fill('Reading\nWriting')
   await tile.locator('textarea').last().fill('Foxes\nHawks')
   await tile.locator('input[type=number]').fill('5')
   await hit('save')
   await hit('toggle')
   await page.waitForFunction(()=>m._boardGetState().round===1,null,{timeout:6800})
   assert((await tile.locator('.wid-station').first().innerText()).includes('Hawks'))
   await hit('toggle')
   await hit('reset');await hit('next');assert.equal((await get()).round,1)
   await tile.locator('.tile-settings-toggle').click()
   await tile.getByRole('switch',{name:'Show Timer'}).click()
   assert.equal((await get()).timed,false);assert(await tile.locator('.wid-dial').isHidden())
   await tile.locator('.tile-settings-toggle').click()
   await hit('back');assert.equal((await get()).round,0)
   break
 }
 case 'documentcamera':{
   assert.equal(await page.evaluate(()=>activeCameraStreams.size),0)
   await hit('start')
   await action('freeze').waitFor({timeout:11000})
   await hit('freeze')
   assert(await tile.locator('.wid-still').isVisible())
   await geometry()
   await hit('rotate');await hit('plus')
   const c=tile.locator('.wid-ink')
   const b=await tile.locator('.wid-camera').boundingBox()
   await page.mouse.move(b.x+b.width*.44,b.y+b.height*.37);await page.mouse.down();await page.mouse.move(b.x+b.width*.55,b.y+b.height*.52,{steps:12});await page.mouse.up()
   await hit('undo')
   await hit('freeze');assert(await tile.locator('video').isVisible())
   assert.deepEqual(await get(),{})
   await tile.evaluate(m=>{m.style.width='1px';m.style.height='1px'})
   await geometry()
   await hit('stop')
   assert.equal(await page.evaluate(()=>activeCameraStreams.size),0)
   await hit('example')
   assert(await tile.locator('.wid-still').isVisible())
   await hit('stop')
   break
 }
 default:{
   await action('check').first().tap()
   assert((await get()).items[0].done)
   await hit('reset');assert(!(await get()).items[0].done)
   await hit('edit')
   if(type==='mustdomaydo')await hit('switch')
   if(type!=='firstthen')await hit('add')
   await action('picture').nth(9).click()
   await tile.locator('.wid-editor input').fill('Laptop')
   await hit('save')
   const a=await get()
   assert((a.extra||a.items).some(x=>x.label==='Laptop'&&x.icon===9))
   if(type==='materialsneeded'){
     await tile.evaluate(m=>m._boardSetState({items:Array.from({length:14},(_,i)=>({label:'Item '+i,icon:1}))}))
     await hit('edit')
     const scale=await page.evaluate(()=>boardCamera.scale)
     await tile.locator('.wid-pictures').hover()
     await page.mouse.wheel(0,140)
     await pause()
     assert(await tile.locator('.wid-rows').evaluate(el=>el.scrollTop>0))
     assert.equal(await page.evaluate(()=>boardCamera.scale),scale)
     await hit('cancel')
   }
   await hit('edit');await hit('cancel')
   await action('check').last().click()
 }
 }
 const now=await tile.boundingBox()
 assert.equal(xy.x,now.x);assert.equal(xy.y,now.y)
 saved.push(await page.evaluate(()=>serializeBoardModule(m)))
 await tile.evaluate(m=>{m.style.width='1px';m.style.height='1px'})
 await geometry()
 const fsButton=tile.locator('.module-fullscreen')
 await fsButton.evaluate(b=>b.click());await page.waitForTimeout(540)
 assert((await tile.boundingBox()).width>1050)
 await geometry()
 await fsButton.evaluate(b=>b.click());await page.waitForTimeout(510)
}
const shared=require('../templates/contract.js').sanitize({objects:saved},{knownTypes:names})
assert.deepEqual(shared.warnings,[])
assert.deepEqual(shared.snapshot.objects.map(t=>t.special),saved.map(t=>t.special))
const restored=await page.evaluate(async saved=>{
 clearTeacherTilesBoard()
 const {createMiniObject}=await import('/boards/preview.js')
 return saved.map(state=>{
   const m=restoreTeacherTilesBoardObject(state)
   const mini=createMiniObject({state})
   if(!mini.querySelector('.wid-surface')?.childElementCount)throw Error('Missing preview '+state.type)
   return m._boardGetState()
 })
},saved)
assert.deepEqual(restored,saved.map(t=>t.special))
assert.deepEqual(errors,[]);console.log("PASS all classroom widgets, camera stream, mobile inputs, fullscreen, restore and sharing")

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})