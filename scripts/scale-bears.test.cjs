const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const hasTouch=!process.argv.includes('--desktop')
 const page=await browser.newPage({hasTouch,viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.hostname!=='tiles.test'||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill(f.endsWith('index.html')?{contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')}:{path:f})});
 await page.goto('http://tiles.test/');await page.waitForTimeout(4500);
page.setDefaultTimeout(3500);
await page.evaluate(()=>{
 document.getElementById('teachertiles-intro')?.remove()
 window.TeacherTilesAccount={state:{signedIn:true,ready:true,subscriptionActive:true}}
 applyMenuView()
 document.querySelector('#profile-modal').hidden=true
 document.querySelector('#boards-view').hidden=true
 clearTeacherTilesBoard()
 boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera()
 for (const [type,x] of [['scale',80],['counters',665]]) {
   const tile=createModule(type,x,150,{record:false})
   tile.id=type
   tile.style.left=x+'px'
   tile.style.top='140px'
 }
})
const scale=page.locator('#scale'),bears=page.locator('#workspace .counters-module')
const state=tile=>tile.evaluate(m=>m._boardGetState())
const kind=k=>scale.locator('[data-kind='+k+']')
const act=k=>scale.locator('[data-weight-action='+k+']')
const zone=s=>scale.locator('[data-pan='+s+'] .balance-zone')
const load=s=>scale.locator('[data-pan='+s+'] [data-index]')
const pause=()=>page.waitForTimeout(460)
const center=async el=>{const b=await el.boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
const drag=async(source,dest)=>{
 const [x,y]=await center(source)
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-10)
 await page.mouse.move(...await center(dest),{steps:9});await page.mouse.up()
}
await pause()
await scale.hover()
await pause()
const tray=scale.locator('.balance-tray')
const scene=scale.locator('.balance-scene')
const shownHeight=(await scene.boundingBox()).height
await page.mouse.move(20,850)
await pause()
assert.equal(await tray.evaluate(el=>getComputedStyle(el).opacity),hasTouch?'1':'0')
if(!hasTouch){
 assert.equal((await tray.boundingBox()).height,0)
 assert((await scene.boundingBox()).height>shownHeight)
}
await scale.hover()
await pause()
assert.equal(await tray.evaluate(el=>getComputedStyle(el).opacity),'1')
const totals=()=>scale.locator('.balance-total').allTextContents()
const comparison=()=>scale.locator('.balance-result text').textContent()
const edit=async n=>{
 const input=scale.locator('.balance-editor input')
 await input.fill(String(n))
 await act('apply').click()
}
assert(await scale.locator('h2').isHidden())
await drag(kind('apple'),zone('left'))
assert.deepEqual(await totals(),['1','0'])
await pause()
assert((await zone('left').boundingBox()).y>(await zone('right').boundingBox()).y)
await kind('cube').click()
for(let i=0;i<3;i++){
 const point=await center(scale.locator('[data-pan=right] .balance-plus'))
 if(hasTouch)await page.touchscreen.tap(...point)
 else await page.mouse.click(...point)
}
assert.deepEqual(await totals(),['1','6'])
assert.equal(await comparison(),'<')
await pause()
await drag(load('right').first(),zone('left'))
assert.deepEqual(await totals(),['3','4'])
await pause()
await load('left').first().click()
assert.deepEqual(await totals(),['2','4'])
await scale.locator('.balance-edit').click()
await edit(2)
await page.mouse.click(...await center(scale.locator('[data-pan=left] .balance-total')))
assert.deepEqual(await totals(),['4','4'])
await page.waitForTimeout(1200)
assert.equal(await comparison(),'=')
assert.equal((await zone('left').boundingBox()).y,(await zone('right').boundingBox()).y)
await load('left').last().click()
await edit(2.75)
assert.deepEqual(await totals(),['4.75','4'])
await pause()
await drag(load('left').last(),scale.locator('.manipulative-trash'))
assert.deepEqual(await totals(),['2','4'])
await act('reset').click()
assert.deepEqual(await totals(),['0','0'])
for(const [side,n] of [['left',.1],['left',.2],['right',.3]]){
 await scale.locator('.balance-edit').click()
 await edit(n)
 await drag(kind('custom'),zone(side))
}
assert.deepEqual(await totals(),['0.3','0.3'])
assert.equal(await comparison(),'=')
await act('totals').click()
assert.deepEqual(await totals(),['',''])
const before=await state(scale)
const saved=await scale.evaluate(m=>serializeBoardModule(m))
const contract=require('../templates/contract.js')
assert.deepEqual(contract.sanitize({objects:[saved]},{knownTypes:['scale']}).snapshot.objects[0].special,before)
await page.evaluate(snapshot=>{
 document.querySelector('#scale').remove()
 restoreTeacherTilesBoardObject(snapshot).id='scale'
},saved)
await pause()
assert.deepEqual(await state(scale),before)
const preview=await page.evaluate(async saved=>{
 const {createMiniObject}=await import('/boards/preview.js')
 return createMiniObject({state:saved}).querySelectorAll('.balance-load [data-index]').length
},saved)
assert.equal(preview,3)
await scale.hover()
await pause()
await act('totals').click()
await scale.evaluate(m=>{m.style.width='352px';m.style.height='306px'})
await scale.hover()
await pause()

await scale.locator('.balance-edit').click()
await edit(9999.99)
await pause()
assert(await scale.evaluate(tile=>{
 const r=tile.getBoundingClientRect()
 return [...tile.querySelectorAll('.balance-tray button,.board-tool-actions button')].every(el=>{
   const b=el.getBoundingClientRect()
   return b.left>=r.left && b.right<=r.right && b.top>=r.top && b.bottom<=r.bottom && el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
 })
}))
await scale.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(600)
assert((await scale.boundingBox()).width>1100)
await scale.hover()
await pause()
await drag(kind('apple'),zone('right'))
assert.deepEqual(await totals(),['0.3','1.3'])
await scale.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(600)
await bears.hover()
await pause()
const colors=bears.locator('.counter-palette .counter-disc')
await colors.first().click()
const counters=await state(bears)
const skin=async name=>{
 await bears.hover()
 await pause()
 await bears.locator('.tile-skins-toggle').click()
 const option=page.locator('.tile-skins-choice').filter({hasText:name})
 await option.click()
 await pause()
}
await skin('Math Bears')
assert.deepEqual(await state(bears),counters)
assert.equal(await bears.getAttribute('data-tile-skin'),'counters-bears')
const hand=await center(colors.nth(1))
await page.mouse.move(...hand)
await page.mouse.down()
await page.mouse.move(hand[0],hand[1]-90,{steps:4})
const ghost=page.locator('.counter-drag-preview')
assert.match(await ghost.evaluate(el=>getComputedStyle(el).backgroundImage),/math-bears.svg#blue/)
await page.mouse.up()
const moved=await state(bears)
assert.equal(moved.pieces.length,2)
await skin('Default')
assert.deepEqual(await state(bears),moved)
assert.equal(await colors.nth(1).evaluate(el=>getComputedStyle(el).backgroundImage),'none')
assert.deepEqual(errors,[])
console.log('PASS: balancing, decimal weights, moves, totals, edits, deletion, restore, fullscreen, Math Bears skin and drag preview')
}finally{await browser.close()}})()
