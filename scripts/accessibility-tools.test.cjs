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
const names=["choiceboard","communicationboard","popits","texttospeech"]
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
await page.evaluate(()=>{
  window.spoken=[]
  const synth=window.speechSynthesis
  synth.speak=u=>{window.current=u;window.spoken.push(u.text)}
  synth.cancel=()=>{window.current=null}
})
for(const type of names){
 console.log(type)
 await openTile(type)
 assert(await tile.locator('.board-tool-title').isHidden())
 const xy=await tile.boundingBox()
 switch(type){
 case 'choiceboard':case 'communicationboard':{
  const item=n=>action('choose').nth(n)
  await item(0).tap()
  assert.equal(await item(0).getAttribute('aria-pressed'),'true')
  if(type==='communicationboard'){
   assert.equal(await page.evaluate(()=>spoken.at(-1)),'Yes')
   await hit('mode')
   await item(10).tap();await item(4).tap();await hit('say')
   assert.equal(await page.evaluate(()=>spoken.at(-1)),'I want Water')
   await hit('undo')
   assert.equal(await tile.locator('.wid-phrase').innerText(),'I want')
   await hit('reset')
  }
  await hit('edit')
  await hit('add')
  await action('picture').nth(7).click()
  await tile.locator('[aria-label=Label]').fill('My Picture')
  await tile.locator('input[type=file]').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:await tile.screenshot()})
  await tile.locator('.wid-rows img').waitFor()
  await hit('save')
  const row=(await get()).cards.at(-1)
  assert(row.image.startsWith('data:image/webp'))
  assert.equal(row.label,'My Picture')
  break
 }
 case 'popits':{
  const pop=n=>action('pop').nth(n)
  await move(pop(0),pop(3))
  assert.equal(await tile.locator('[data-act=pop][aria-pressed=true]').count(),4)
  await hit('reset');await pop(2).focus();await page.keyboard.press('Enter')
  assert.equal(await pop(2).getAttribute('aria-pressed'),'true')
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Space')
  assert.equal(await pop(6).getAttribute('aria-pressed'),'true')
  await pop(0).tap();assert.equal(await pop(0).getAttribute('aria-pressed'),'true')
  assert.equal(await tile.locator('.board-tool-actions button').count(),1)
  break
 }
 case 'texttospeech':{
  await hit('edit')
  await tile.locator('textarea').fill('Rain falls gently. Birds sing.')
  await tile.locator('.tt-format-select[aria-label="Reading Speed"]').click();await tile.getByRole('option').nth(3).click()
  await hit('save')
  const passage=tile.locator('.wid-reader')
  await passage.focus();await page.keyboard.press('End')
  assert.equal(await tile.locator('.wid-speaking').innerText(),'sing.')
  await page.keyboard.press('Home');await page.keyboard.press('Space')
  assert.equal(await page.evaluate(()=>current.text),'Rain falls gently.')
  await page.evaluate(()=>current.onboundary({charIndex:5,name:'word'}))
  assert.equal(await tile.locator('.wid-speaking').innerText(),'falls')
  await hit('read');await hit('read')
  assert.equal(await page.evaluate(()=>current.text),'falls gently.')
  await page.evaluate(()=>current.onend())
  assert.equal(await page.evaluate(()=>current.text),'Birds sing.')
  await hit('stop')
  await hit('edit');await tile.locator('input[type=checkbox]').check();await hit('save');await hit('read')
  assert.equal(await page.evaluate(()=>current.text),'Rain')
  await page.evaluate(()=>current.onend())
  assert.equal(await page.evaluate(()=>current.text),'falls')
  await hit('stop')
  break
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
assert.deepEqual(errors,[]);console.log("PASS accessibility widgets, speech events, touch and keyboard inputs, fullscreen, restore and sharing")

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})