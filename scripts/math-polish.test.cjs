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
 window.showMathTile=type=>{
   clearTeacherTilesBoard()
   const m=createModule(type,450,130,{record:false})
   m.id='activity'
   m.style.left='160px'
   m.style.top='140px'
 }
})
const tile=page.locator('#activity')
const find=selector=>tile.locator(selector)
const state=()=>tile.evaluate(m=>m._boardGetState())
const open=async type=>{
 await page.mouse.move(1300,870)
 await page.evaluate(t=>showMathTile(t),type)
 await tile.hover()
 await page.waitForTimeout(340)
}
const center=async el=>{const b=await el.boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
const drag=async(source,target)=>{
 const [x,y]=await center(source)
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x+12,y)
 await page.mouse.move(...await center(target),{steps:6})
 await page.mouse.up()
}
await open('tenframes')
const slot=i=>find('.tenframe-slot').nth(i)
const amount=async n=>assert.equal((await state()).placements.filter(Boolean).length,n)
await find('[data-tenframes-add="1"]').click()
await page.waitForTimeout(280)
await slot(0).click()
await amount(0)
await find('[data-tenframes-add="5"]').click()
await page.waitForTimeout(410)
await drag(slot(0),slot(1))
await amount(5)
await drag(slot(0),slot(7))
assert.equal((await state()).placements[7],true)
await amount(5)
await drag(slot(1),find('.manipulative-trash'))
await amount(4)
if(hasTouch)await slot(2).tap()
else await slot(2).click()
await amount(3)
await find('[data-tenframes-add="10"]').click()
await amount(13)
assert.equal(await find('.tenframe').count(),2)
await open('hundredschart')
const cell=find('[data-number="25"]')
await cell.focus()
await cell.press('Enter')
assert(await cell.evaluate(el=>el===document.activeElement&&el.classList.contains('is-hidden')))
await find('.hundreds-highlight').click()
assert.equal(await find('.hundreds-cell.is-highlighted').count(),20)
await open('numberline')
const marker=find('[data-numberline-marker-point=a]')
await marker.evaluate(el=>window.originalMarker=el)
await find('[data-numberline-step="1"]').click()
assert(await marker.evaluate(el=>el===window.originalMarker&&el.textContent==='1'))
await find('.numberline-second-point').click()
assert.equal(await find('.numberline-hop').count(),5)
await open('timestables')
assert(await find('.times-grid').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
await find('.times-hide').click()
await find('.times-fact').first().click()
assert.equal(await find('.times-fact[aria-pressed=true]').count(),1)
await tile.evaluate(m=>m._boardSetState({chartMode:true}))
await find('.times-chart tbody tr').nth(4).locator('td').nth(6).hover()
assert.equal(await find('.times-product').textContent(),'24')
assert.equal(await find('th.times-trace').count(),2)
await open('tallychart')
const first=find('.tally-chart-row').first()
const plus=first.locator('.tally-chart-row-actions button').nth(1)
await plus.click()
await plus.click()
assert.equal(await first.locator('.tally-mark-group b').count(),1)
await first.locator('.tally-chart-row-actions button').first().click()
assert.equal(await first.locator('.tally-mark-group b').count(),0)
await find('.tally-chart-sort').click()
assert.equal(await first.locator('.tally-chart-count').textContent(),'5')
await find('[data-tally-view=bars]').click()
await plus.click()
assert.equal(await first.locator('.tally-chart-count').textContent(),'6')
await open('grapher')
await find('.grapher-function').evaluate(el=>window.curve=el)
await find('.grapher-point-x').fill('2')
await find('.grapher-point-y').fill('3')
await find('.grapher-add-point').click()
await find('.grapher-point').press('Delete')
assert.equal(await find('.grapher-point').count(),0)
assert(await find('.grapher-function').evaluate(el=>el===window.curve))
const checkButtonsVisible=async selector=>{
 const buttons=find(selector)
 assert(await buttons.count(),selector)
 assert(await buttons.evaluateAll(elements=>elements.every(el=>{
   const b=el.getBoundingClientRect()
   return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
 })),selector)
}
const checkCollapse=async (row,workspace)=>{
 const controls=find(row),stage=find(workspace)
 const wait=()=>page.waitForTimeout(360)
 const visible=()=>controls.evaluate(el=>getComputedStyle(el).opacity==='1'&&el.offsetHeight>0)
 const before=await state(),height=(await stage.boundingBox()).height
 const checkHidden=async()=>{
   await wait()
   assert(await controls.evaluate(el=>getComputedStyle(el).opacity==='0'&&!el.offsetHeight),row+' should collapse')
   assert((await stage.boundingBox()).height>height+20,workspace+' should expand')
   assert.deepEqual(await state(),before)
 }
 assert(await visible(),row)
 await page.mouse.move(1300,870)
 if(hasTouch){
   await wait()
   assert(await visible(),row+' should stay available on touch')
   return
 }
 await checkHidden()
 await tile.hover()
 await wait()
 assert(await visible(),row+' on hover')
 await tile.evaluate(m=>m.classList.add('is-idle-unhovered'))
 await checkHidden()
 await tile.evaluate(m=>m.classList.remove('is-idle-unhovered'))
 await wait()
 assert(await visible(),row+' after idle')
 assert.deepEqual(await state(),before)
}
await open('dice')
await find('.dice-add').click()
assert.equal(await find('.dice-face').count(),2)
await find('.dice-roll').click()
await page.waitForTimeout(710)
assert.match(await find('.dice-result').textContent(),/ = /)
await checkCollapse('.dice-actions','.dice-faces')
await find('.dice-remove').click()
assert.equal(await find('.dice-face').count(),1)
await tile.evaluate(m=>m.dataset.tileSkin='dice-clear')
await checkCollapse('.dice-actions','.dice-faces')
for(const dimensions of [null,[240,270]]){
 if(dimensions)await tile.evaluate((m,[w,h])=>{m.style.width=w+'px';m.style.height=h+'px'},dimensions)
 await tile.hover()
 await page.waitForTimeout(350)
 await checkButtonsVisible('.dice-actions button')
}
for(const [type,button] of [['counters','.counter-palette button'],['tenssticks','[data-tens-add]'],['money','.money-palette-item'],['shapemanipulatives','.shape-manipulatives-palette-item']]){
 await open(type)
 await find(button).first().click()
 assert.equal(await find('.math-piece-new').count(),1,type)
 await find(button).first().click()
 await find(button).first().click()
 const pieces=(await state()).pieces
 assert.equal(pieces.length,3,type)
 assert.equal(new Set(pieces.map(p=>p.x)).size,3,type)
 if(type==='shapemanipulatives')await find('.shape-manipulatives-rotate').click()
 const stages={money:'.money-workspace',shapemanipulatives:'.shape-manipulatives-workspace',counters:'.counter-stage',tenssticks:'.tens-stage'}
 await checkCollapse(type==='tenssticks'?'.tens-palette':'.math-piece-tray',stages[type])
 if(type==='counters'){
   await tile.evaluate(m=>{m.style.width='280px';m.style.height='235px'})
   await tile.hover()
   await page.waitForTimeout(350)
   await checkButtonsVisible(button)
   await checkCollapse('.math-piece-tray',stages[type])
 }
 if(type==='money'||type==='shapemanipulatives'){
   await tile.evaluate(m=>{m.style.width='580px';m.style.height='470px'})
   await tile.hover()
   await page.waitForTimeout(350)
   await checkButtonsVisible(button)
 }
}
assert.deepEqual(errors,[])
console.log('PASS: frame drag, tap, delete, marker and curve reuse, chart focus, times tables, tally updates, dice controls, tray visibility, workspace expansion and manipulative placement')
}finally{await browser.close()}})()