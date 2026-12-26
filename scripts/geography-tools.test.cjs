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
const names=["timeline","globe","communitybuilder"]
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
const tile=page.locator('.geography-lab')
const get=()=>page.evaluate(()=>m._boardGetState())
const key=k=>tile.locator('[data-key="'+k+'"]')
const action=k=>tile.locator('[data-act="'+k+'"]')
const assert=require('node:assert/strict')
const saved=[]
const pause=()=>page.waitForTimeout(330)
const tap=async k=>key(k).tap()
const hit=async k=>action(k).click()
const choose=async n=>{
 const button=tile.locator('[data-picker="labels"]')
 await button.click()
 const options=tile.locator('.activity-shelf[data-kind=globe]:popover-open button')
 assert.deepEqual(await options.locator('span').allTextContents(),['No Labels','Continents','Countries','Oceans'])
 await options.nth(n).click()
 assert.equal(await button.locator('span').textContent(),'Countries')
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
 case 'timeline':{
  assert.equal(await tile.locator('[data-act=example]').count(),0)
  await page.evaluate(()=>m._boardSetState({events:['1957','1961','1969','1997'].map(date=>({title:'Event '+date,date}))}))
  const ev=n=>tile.locator('[data-event="'+n+'"]')
  await move(ev(0),ev(2));assert.equal((await get()).events[2].date,'1957')
  await hit('sort')
  await ev(1).tap();await hit('edit')
  await tile.locator('[name=title]').fill('My Test');await tile.locator('textarea').fill('Details')
  await tile.locator('input[type=file]').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:await tile.screenshot()})
  await tile.locator('.geo-thumb img').waitFor()
  await hit('save')
  const edited=(await get()).events[1]
  assert.equal(edited.title,'My Test');assert.equal(edited.details,'Details');assert(edited.image.startsWith('data:image/webp'))
  await hit('add');await tile.locator('[name=date]').fill('1789');await tile.locator('[name=title]').fill('Test Event')
  await hit('save');await hit('sort');assert.equal((await get()).events[0].date,'1789')
  await ev(0).click();await hit('trash');assert.equal((await get()).events.length,4)
  await hit('undo');assert.equal((await get()).events.length,5)
  break
 }
 case 'globe':{
  const c=tile.locator('canvas')
  assert(await c.evaluate(el=>el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3]>0))
  const b=await c.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
  const start=(await get()).lon
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-95,y+15,{steps:12});await page.mouse.up()
  assert((await get()).lon>start)
  await choose(2);await hit('grid');await hit('plus')
  assert.equal((await get()).labels,2);assert.equal((await get()).grid,true);assert.equal((await get()).zoom,1)
  await c.hover();await page.mouse.wheel(0,-110);await pause()
  assert.equal((await get()).zoom,2)
  await page.evaluate(()=>m._boardSetState({lon:-52,lat:-12}))
  await pause();await c.tap()
  assert.equal((await get()).place,'Brazil')
  break
 }
 case 'communitybuilder':{
  const part=n=>tile.locator('[data-part="'+n+'"]')
  const at=n=>tile.locator('.geo-town>g').nth(n)
  await move(at(10),at(15));assert.deepEqual((await get()).cells.slice(10,16),[1,1,1,1,1,1])
  await move(part(3),at(24));assert.equal((await get()).cells[24],3)
  await move(at(24),at(25));assert.equal((await get()).cells[25],3)
  await move(at(25),part(3));assert.equal((await get()).cells[25],0)
  await hit('undo');assert.equal((await get()).cells[25],3)
  await hit('group');await part(7).tap();await at(33).tap();assert.equal((await get()).cells[33],7)
  await hit('erase');await at(33).tap();assert.equal((await get()).cells[33],0)
  await hit('undo');assert.equal((await get()).cells[33],7)
  await hit('trash');assert(!(await get()).cells.some(Boolean));await hit('undo')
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
   if(!mini.querySelector('.geo-surface')?.childElementCount)throw Error('Missing preview '+state.type)
   return m._boardGetState()
 })
},saved)
assert.deepEqual(restored,saved.map(t=>t.special))
await openTile('worldmap')
const wm=page.locator('.worldmap-module')
const loc=name=>wm.locator('[data-country-name="'+name+'"]')
await loc("Brazil").waitFor()
await page.mouse.move(600,142)
await page.waitForTimeout(500)
await loc("Brazil").focus()
await page.keyboard.press('Enter')
await page.waitForTimeout(350)
assert.equal((await get()).selectedCountry,'076')
assert.equal(await loc('Brazil').evaluate(p=>getComputedStyle(p).fill),'rgb(255, 152, 101)')

await wm.locator('[data-map-legend=europe]').click()
assert.equal((await get()).selected,'europe')
assert((await get()).zoom>2)
await wm.locator('[data-map-zoom=reset]').click()
assert.equal((await get()).zoom,1)
const ocean=await wm.locator('.worldmap-stage').evaluate(el=>getComputedStyle(el).backgroundImage)
const landColors=()=>wm.locator('[data-country-name]').evaluateAll(nodes=>nodes.slice(0,7).map(el=>getComputedStyle(el).getPropertyValue('--country-color')))
const palette=await landColors()
await openTile('usstates')
await loc('Iowa').waitFor()
assert.equal(await wm.locator('[data-country-name]').count(),50)
assert.equal(await wm.locator('.worldmap-stage').evaluate(el=>getComputedStyle(el).backgroundImage),ocean)
const stateColors=await wm.locator('[data-country-name]').evaluateAll(nodes=>
 Object.fromEntries(nodes.map(el=>[el.dataset.countryId,getComputedStyle(el).getPropertyValue('--country-color')]))
)
assert.deepEqual(new Set(Object.values(stateColors)),new Set(palette))
const borders=new Map()
for(const {id,arcs} of require('../assets/us-states-albers-10m.json').objects.states.geometries){
 if(!stateColors[id])continue
 for(const ref of arcs.flat(2)){
   const edge=ref<0?~ref:ref,neighbor=borders.get(edge)
   if(neighbor&&neighbor!==id)assert.notEqual(stateColors[id],stateColors[neighbor])
   borders.set(edge,id)
 }
}
await loc('Iowa').focus()
await page.keyboard.press('Enter')
await page.waitForTimeout(300)
assert.equal(await loc('Iowa').evaluate(p=>getComputedStyle(p).fill),'rgb(255, 152, 101)')
assert.equal(await wm.locator('select[aria-label="Choose a state"]').inputValue(),(await get()).selectedCountry)
assert.deepEqual(errors,[]);console.log("PASS geography activities, restore, template sharing, World Map and 50 States")

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})