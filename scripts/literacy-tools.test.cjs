const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true})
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
const names=["magneticletters","sentencebuilder","phonicsboard","syllablesplitter","wordfamilies","handwritingmodel"]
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
const tile=page.locator('.literacy-lab')
const get=()=>page.evaluate(()=>m._boardGetState())
const key=k=>tile.locator('[data-drag="'+k+'"]')
const action=k=>tile.locator('[data-act="'+k+'"]')
const assert=require('node:assert/strict')
const saved=[]
const pause=()=>page.waitForTimeout(330)
const tap=async k=>key(k).tap()
const hit=async k=>action(k).click()
const choose=async n=>{
 await tile.locator('.activity-picker').click()
 await tile.locator('.activity-shelf button').nth(n).click()
}
const drag=async(k,selector)=>{
 const r=await tile.locator(selector).boundingBox()
 await key(k).hover();await page.mouse.down()
 await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:12});await page.mouse.up()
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
 case 'magneticletters':
  const space=tile.locator('.lit-magnet-board')
  assert.equal(await space.evaluate(el=>getComputedStyle(el,'::before').content),'none')
  await tap('new-0')
  const area=await space.boundingBox()
  await key('piece-0').hover()
  await page.mouse.down()
  await page.mouse.move(area.x+area.width*.28,area.y+area.height*.38,{steps:8})
  await page.mouse.up()
  assert(Math.abs((await get()).pieces[0].y-380)<12)
  await choose(1);await tap('new-1')
  await choose(2);await drag('new-1','.lit-magnet-board')
  assert.deepEqual((await get()).pieces.map(p=>p.value),['a','B','sh'])
  assert(Math.abs((await get()).pieces[2].x-500)<10)
  const before=await get()
  await drag('piece-1','.lit-rack')
  assert.deepEqual(await get(),before)
  await key('piece-1').hover();await page.mouse.down()
  await page.mouse.move(area.x+area.width+90,area.y+40,{steps:8})
  await pause()
  const zone=tile.locator('.money-piece-delete-zone')
  const z=await zone.boundingBox()
  await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:8})
  assert(await zone.evaluate(el=>el.classList.contains('is-armed')))
  await page.mouse.up()
  assert.equal(await tile.locator('.lit-ghost').count(),0)
  assert.deepEqual((await get()).pieces.map(p=>p.value),['a','sh'])
  break
 case 'sentencebuilder':
  await hit('edit');await tile.locator('textarea').fill('Can we play?');await hit('apply')
  await drag('0','.lit-line');await tap('2');await tap('1')
  await key('1').press('ArrowLeft')
  assert.deepEqual((await get()).placed,[0,1,2])
  await action('mark').nth(0).click();await action('mark').nth(2).click();await hit('check')
  assert.equal(await tile.locator('.lit-note').textContent(),'That matches!')
  break
 case 'phonicsboard':
  for(let i=0;i<6;i++){
   await choose(i);await action('pick').last().tap()
   assert.equal((await get()).sound,await action('pick').count()-1)
   assert.equal((await get()).group,i)
  }
  break
 case 'syllablesplitter':
  await hit('edit');await tile.locator('input').fill('ba-na-na');await hit('apply')
  assert.deepEqual((await get()).cuts,[2,4])
  await action('cut').nth(1).tap()
  assert.deepEqual((await get()).cuts,[4]);await hit('reset');await hit('next')
  assert.deepEqual(await action('beat').allTextContents(),['ba','na','na']);break
 case 'wordfamilies':
  await hit('next');assert.equal(await tile.locator('.lit-rime').textContent(),'bat')
  await choose(2);await action('swap').nth(1).tap()
  assert.equal(await tile.locator('.lit-rime').textContent(),'cap')
  break
 case 'handwritingmodel':
  assert.equal(await tile.evaluate(m=>{
   let n=0
   for(const lower of [true,false])for(let letter=25;letter>=0;letter--){
    m._boardSetState({lower,letter})
    const paths=[...m.querySelectorAll('.lit-stroke')]
    const counts=lower?[1,1,1,1,1,2,1,1,2,2,2,1,1,1,1,1,1,1,1,2,1,1,1,2,2,1]:[3,2,1,2,4,3,1,3,3,2,2,1,2,2,1,2,2,2,1,2,1,1,1,2,2,1]
    if(paths.length!==counts[letter])throw Error('Unexpected pen lift at '+letter+' '+lower)
    const dots=[...m.querySelectorAll('g[transform]')].map(g=>g.transform.baseVal[0].matrix)
    if(!paths.length||paths.some(p=>p.getTotalLength()<=0)||dots.some((a,i)=>dots.slice(i+1).some(b=>Math.hypot(a.e-b.e,a.f-b.f)<22)))throw Error('Stroke or label error '+letter+' '+lower)
    n++
   }
   return n
  }),52)
  await hit('step')
  await tile.locator('[data-act=play][aria-label=Play]').waitFor()
  assert.equal(await tile.locator('.lit-stroke').nth(1).evaluate(el=>el.style.opacity),'0')
  await hit('speed');await hit('play');await pause();await hit('play')
  assert.equal(await action('play').getAttribute('aria-label'),'Play')
  await hit('case');await choose(6);break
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
   if(!mini.querySelector('.lit-surface')?.childElementCount)throw Error('Missing preview '+state.type)
   return m._boardGetState()
 })
},saved)
assert.deepEqual(restored,saved.map(t=>t.special))
assert.deepEqual(errors,[])
console.log('PASS 6 literacy activities, mouse and touch, minimum sizes, fullscreen, restore, previews and template state')

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})