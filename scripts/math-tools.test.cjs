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
const names=["fractionbars","geoboard","numberbonds","rekenrek","placevalue","arrays","protractor","measuringcups","solids","longdivision","probabilitybag"]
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
const tile=page.locator('.math-lab')
const get=()=>page.evaluate(()=>m._boardGetState())
const key=k=>tile.locator('[data-key="'+k+'"]')
const action=k=>tile.locator('[data-math="'+k+'"]')
const assert=require('node:assert/strict')
const saved=[]
const pause=()=>page.waitForTimeout(330)
const tap=async k=>key(k).tap()
const hit=async k=>action(k).click()
const loc=async(x,y)=>tile.locator('svg.math-scene').evaluate((el,[x,y])=>{
 const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
 return [p.x,p.y]
},[x,y])
const drag=async (a,b)=>{
 await page.mouse.move(...await loc(...a));await page.mouse.down()
 await page.mouse.move(...await loc(...b),{steps:10});await page.mouse.up()
}
const title=()=>tile.locator('output').textContent()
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
 if(type==='geoboard'||type==='rekenrek'){
  const r=await tile.locator('.math-scene').boundingBox()
  await page.mouse.move(r.x+4,r.y+6);await page.mouse.down()
  await page.mouse.move(r.x+68,r.y+42,{steps:6});await page.mouse.up()
  assert.equal((await tile.boundingBox()).x,xy.x)
 }
 switch(type){
 case 'fractionbars':
  assert.equal(await key('add2').count(),1)
  await tap('add2');await drag([260,218],[55,84]);await tap('add4')
  assert.deepEqual((await get()).pieces,[{d:2,row:0,x:0},{d:4,row:1,x:0},{d:4,row:0,x:60}])
  await tap('part1');assert.equal((await get()).pieces.length,2)
  await hit('addRow');await hit('addRow');assert(await action('addRow').isDisabled())
  await hit('removeRow');assert.equal((await get()).rows,4)
  await hit('undo');assert.equal((await get()).rows,5)
  await page.mouse.move(20,20);await pause()
  assert.equal(await key('add2').count(),0)
  await tile.hover();await pause();break
 case 'geoboard':
  await tap('p0');await tap('p4');await tap('p16');await tap('p0')
  await drag([112,210],[304,210]);assert.deepEqual((await get()).bands[0].points,[0,4,16])
  assert.equal((await get()).bands.length,2)
  await hit('next')
  await drag([144,30],[112,90])
  assert.deepEqual((await get()).bands[0].points,[0,8,4,16])
  await tap('p8');assert.deepEqual((await get()).bands[0].points,[0,4,16])
  await hit('undo');assert.deepEqual((await get()).bands[0].points,[0,8,4,16])
  await drag([112,90],[176,90]);assert.deepEqual((await get()).bands[0].points,[0,9,4,16]);break
 case 'numberbonds':
  const counter=await key('move0-0').evaluate(el=>{
    const {x,y,width,height}=el.getBBox()
    return [x+width/2,y+height/2]
  })
  await drag(counter,[330,223]);assert.equal((await get()).left,4)
  for(let i=0;i<3;i++)await hit('moreGroups')
  assert(await action('moreGroups').isDisabled())
  await tap('move0-0')
  await hit('fewer');await hit('moreGroups')
  const parts=(await get()).parts
  assert.equal(parts.length,5);assert.equal(parts.reduce((v,t)=>v+t,0),10)
  await tap('hide0');assert.equal((await get()).hide,0);break
 case 'rekenrek':
  await drag([300,119],[151,119]);assert.equal((await get()).beads[0],5)
  assert.equal(await title(),'')
  await drag([384,119],[333,119])
  assert.deepEqual((await get()).offsets.slice(5,10),[97,97,97,148,148])
  await drag([333,119],[357,119])
  assert.deepEqual((await get()).offsets.slice(5,10),[97,97,121,148,148])
  await hit('less');assert.equal((await get()).rows,1)
  for(let i=0;i<9;i++)await hit('more')
  assert((await tile.boundingBox()).height>xy.height+200)
  await tile.locator('.activity-picker').first().click()
  const charcoal=tile.getByRole('button',{name:'Charcoal',exact:true})
  assert(await charcoal.evaluate(b=>b.scrollWidth<=b.clientWidth&&b.querySelector('span').getClientRects().length===1))
  await tile.getByRole('button',{name:'Purple',exact:true}).click()
  await tile.locator('.activity-picker').last().click()
  await tile.getByRole('button',{name:'Blue',exact:true}).click()
  assert.equal((await get()).colors[1],2)
  assert.equal((await get()).colors[0],5)
  await tap('9-9');assert.equal((await get()).beads[9],10);break
 case 'placevalue':
  await drag([99,156],[231,156]);assert.deepEqual((await get()).digits,[0,5,2,3,4,0,0])
  await tap('up6');await hit('notation');assert.equal(await title(),'523.401')
  await tap('card2');await page.keyboard.type('8');await page.keyboard.press('Enter')
  assert.equal(await title(),'583.401')
  await tile.getByRole('switch',{name:'Show Value',includeHidden:true}).evaluate(b=>b.click())
  assert.equal(await title(),'');break
 case 'arrays':
  await drag([220,109],[304,190]);assert.equal(await title(),'7 × 9 = 63')
  await hit('mode');assert.equal(await title(),'63 ÷ 7 = 9');break
 case 'protractor':
  await drag([302,112],[240,95]);assert.equal(await title(),'90°')
  await drag([327,219],[240,132]);assert.equal((await get()).base,90);await hit('show');assert.equal((await get()).show,false);break
 case 'measuringcups':
  assert.deepEqual((await get()).levels,[8,0]);assert(await action('less').isDisabled())
  await drag([100,116],[300,118]);assert.deepEqual((await get()).levels,[7,1])
  await hit('more');await hit('more');await hit('more');assert(await action('more').isDisabled())
  await tap('cup0');await tap('cup4');assert.deepEqual((await get()).levels,[6,1,0,0,1])
  await drag([400,404],[500,118]);await hit('less')
  assert.deepEqual((await get()).levels,[6,1,1,0]);await hit('units');break
 case 'solids':
  await drag([210,128],[289,198]);assert.notEqual((await get()).yaw,32)
  for(let i=0;i<4;i++){
   await tile.locator('.activity-picker').click();await tile.locator('.activity-shelf button').nth(i).click()
   await hit('net');await page.waitForTimeout(680)
   assert.equal(await tile.locator('polygon').count(),i<2?6:5)
   assert.equal((await get()).net,true)
   await hit('reset')
  }
  for(let i=4;i<=7;i++){
   await tile.locator('.activity-picker').click();await tile.locator('.activity-shelf button').nth(i).click()
   assert.equal((await get()).shape,i)
   if(i===4)assert.equal(await action('net').count(),0)
   else {await hit('net');assert((await get()).net)}
  }
  break
 case 'longdivision':
  for(const [name,value] of [['dividend','8007'],['divisor','13']]){
   await tile.locator('input[name='+name+']').fill(value)
   await page.keyboard.press('Enter')
  }
  for(let n=0;n<11;n++)await hit('next')
  assert.equal(await title(),'615 remainder 12');await hit('back');break
 case 'probabilitybag':
  await hit('replace');await hit('ten')
  assert.deepEqual((await get()).results,[4,3,2,1]);assert(await action('draw').isDisabled())
  await tap('add2');assert.deepEqual((await get()).results,[0,0,0,0]);await tap('draw');break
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
   if(!mini.querySelector('.math-art')?.childElementCount)throw Error('Missing preview '+state.type)
   return m._boardGetState()
 })
},saved)
assert.deepEqual(restored,saved.map(t=>t.special))
assert.deepEqual(errors,[])
console.log('PASS 11 math activities, mouse and touch, minimum sizes, fullscreen, restore, previews and template state')

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})