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
const names=["solarsystem","moonphases","circuitbuilder","microscope","humanbody","magnetlab"]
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
const tile=page.locator('.science-lab')
const get=()=>page.evaluate(()=>m._boardGetState())
const key=k=>tile.locator('[data-key="'+k+'"]')
const action=k=>tile.locator('[data-act="'+k+'"]')
const assert=require('node:assert/strict')
const saved=[]
const pause=()=>page.waitForTimeout(330)
const tap=async k=>key(k).tap()
const hit=async k=>action(k).click()
const choose=async n=>{
 if(await tile.locator('.activity-picker').count()){
  await tile.locator('.activity-picker').click()
  await tile.locator('.activity-shelf button').nth(n).click()
 }else{
  await tile.locator('.tt-format-select').click()
  await tile.getByRole('option').nth(n).click()
 }
}
const drag=async(a,b)=>{
 const xy=await tile.locator('.sci-art').first().evaluate((el,pts)=>pts.map(([x,y])=>{
  const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
  return [p.x,p.y]
 }),[a,b])
 await page.mouse.move(...xy[0]);await page.mouse.down()
 await page.mouse.move(...xy[1],{steps:8});await page.mouse.up()
}
const discard=async k=>{
 await key(k).hover();await page.mouse.down()
 const box=await tile.boundingBox()
 const before=await get()
 const x=box.x+box.width+60,y=box.y+box.height/2
 await page.mouse.move(x,y,{steps:8})
 const lift=await tile.locator('.sci-lift').boundingBox()
 assert(lift&&Math.abs(lift.x+lift.width/2-x)<14&&Math.abs(lift.y+lift.height/2-y)<14)
 assert.deepEqual(await get(),before)
 const bin=tile.locator('.money-piece-delete-zone')
 await page.waitForTimeout(180)
 const r=await bin.boundingBox()
 await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:10})
 assert(await bin.evaluate(b=>b.classList.contains('is-armed')))
 await page.mouse.up()
 assert.equal(await tile.locator('.sci-lift').count(),0)
}
const placeFromTray=async(k,x,y)=>{
 const xy=await tile.locator('.sci-art').first().evaluate((el,[x,y])=>{
  const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y]
 },[x,y])
 await key(k).hover();await page.mouse.down();await page.mouse.move(...xy,{steps:10});await page.mouse.up()
}
const caption=()=>tile.locator('.sci-tray>text').first().textContent()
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
 case 'solarsystem':{
  await pause()
  assert((await get()).day>0)
  await hit('pause');const frozen=await get()
  await pause();assert.deepEqual(await get(),frozen)
  await choose(5);assert((await get()).focus)
  await hit('out');await hit('speed')
  assert.equal((await get()).planet,5);assert.equal((await get()).speed,2)
  await tap('8');assert.equal((await get()).planet,8);await hit('out')
  break
 }
 case 'moonphases':
  await tile.locator('.tile-settings-toggle').click()
  const toggle=tile.getByRole('switch',{name:'Show Current Phase'})
  await toggle.click();assert.equal(await key('today').count(),0)
  await toggle.click();await tile.locator('.tile-settings-toggle').click()
  await tap('today');assert((await get()).phase>=0&&(await get()).phase<8)
  await drag([44,262],[380,262])
  assert.equal((await get()).phase,6)
  assert.match(await tile.textContent(),/Third Quarter/)
  await hit('labels');await hit('side')
  assert.doesNotMatch(await tile.textContent(),/Third Quarter/)
  await tap('7');await hit('next');assert.equal((await get()).phase,0);break
 case 'circuitbuilder':
  await drag([70,70],[70,192]);await tap('t1');await tap('t5')
  assert.equal(await caption(),'');assert.equal(await tile.locator('.sci-work circle[fill*=halo]').count(),1)
  await tap('t0');await tap('t1');assert.match(await caption(),/Short circuit/)
  await hit('series');assert.equal(await tile.locator('.sci-work circle[fill*=halo]').count(),2)
  await tap('p1');assert.equal(await tile.locator('.sci-work circle[fill*=halo]').count(),0)
  await hit('parallel');assert.equal(await tile.locator('.sci-work circle[fill*=halo]').count(),2)
  await drag([116,48],[135,70])
  assert.equal((await get()).parts[0].x,135)
  await drag([135,70],[135,273]);assert.equal((await get()).parts.length,4)
  await discard('p0');assert.equal((await get()).parts.length,3)
  await hit('clear');await tap('new0');await tap('new1');await placeFromTray('new2',315,135)
  assert.equal((await get()).parts.length,3);assert.equal((await get()).parts[2].x,315)
  await hit('series');await drag([240,56],[240,110])
  assert.equal((await get()).wires[1].length,4)
  break
 case 'microscope':
  await choose(2);await hit('zoom')
  await drag([149,150],[240,213])
  assert((await get()).x>30);assert((await get()).y>20)
  await hit('labels');assert.equal((await get()).labels,false);break
 case 'humanbody':
  assert.equal((await get()).showNudity,false)
  await tile.locator('.tile-settings-toggle').click()
  const nudity=tile.getByRole('switch',{name:'Show Nudity'})
  assert.equal(await nudity.getAttribute('aria-checked'),'false')
  await nudity.click();assert.equal((await get()).showNudity,true)
  await nudity.click();assert.equal((await get()).showNudity,false)
  await tile.locator('.tile-settings-toggle').click()
  await tap('2');assert.equal((await get()).selected,2)
  await hit('compare');await hit('right');await hit('zoom')
  assert.equal((await get()).second,5)
  assert.equal((await get()).zoom,1)
  break
 case 'magnetlab':
  await hit('auto')
  await drag([118,125],[205,125]);assert.equal((await get()).pieces[0].x,205)
  await hit('go');await page.waitForTimeout(875)
  const pair=(await get()).pieces
  assert.equal(pair[1].x-pair[0].x,104)
  await tap('p0');await hit('go')
  assert((await get()).pieces[0].x<pair[0].x)
  await hit('clear');await tap('new1');await placeFromTray('new2',315,135);await hit('rotate')
  assert.equal((await get()).pieces[1].turn,1);assert.equal((await get()).pieces[1].x,315)
  await discard('p1');assert.equal((await get()).pieces.length,1)
  break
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
   if(!mini.querySelector('.sci-surface')?.childElementCount)throw Error('Missing preview '+state.type)
   return m._boardGetState()
 })
},saved)
assert.deepEqual(restored,saved.map(t=>t.special))
const result=await page.evaluate(async()=>{
 const {createTileManagementPanel}=await import('/sandbox/tile-management.js')
 const panel=createTileManagementPanel(async()=>({revision:31,tiles:{}}))
 document.body.append(panel.element);panel.element.hidden=false
 await panel.load()
 const row=panel.element.querySelector('[data-tile-id="humanbody"]')
 const item=window.TeacherTilesTileMenu.items.find(i=>i.dataset.module==='humanbody')
 const matches=[]
 for(const b of document.querySelectorAll('.tile-filter-grades button[data-grade]')){
  b.click();if(window.TeacherTilesTileFilters.matches(item))matches.push(b.dataset.grade)
  b.click()
 }
 const tags=row?.querySelector('.tm-card-grades')?.textContent
 row?.click()
 const edit=panel.element.querySelector('dialog')?.textContent.includes('Grade 6')
 panel.element.remove()
 return {matches,tags,edit}
})
console.log('Grades',result)
assert.deepEqual(result.matches,['6','7','8','9','10','11','12','higher-ed'])
assert(result.edit&&result.tags.includes('Grade 6')&&!result.tags.includes('Grade 5'))
assert.deepEqual(errors,[])
console.log('PASS 6 science activities, mouse and touch, minimum sizes, fullscreen, restore, previews and template state')

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})