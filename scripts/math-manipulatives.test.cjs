const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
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
 for (const [type,x] of [['manipulativeclock',160],['pieslicer',620]]) {
   const tile=createModule(type,x,150,{record:false})
   tile.id=type
   tile.style.left=x+'px'
   tile.style.top='140px'
 }
})
const clock=page.locator('#manipulativeclock'),pie=page.locator('#pieslicer')
const state=tile=>tile.evaluate(m=>m._boardGetState())
const action=name=>pie.locator('[data-pie='+name+']')
const pause=()=>page.waitForTimeout(380)
await pause()
const point=(tile,selector,r,degrees)=>tile.locator(selector).evaluate((el,[radius,d])=>{
  const a=d*Math.PI/180
  const p=new DOMPoint(radius*Math.sin(a),-radius*Math.cos(a)).matrixTransform(el.getScreenCTM())
  return [p.x,p.y]
},[r,degrees])
const slice=a=>point(pie,'.pie-plate',85,a)
const dial=(r,a)=>point(clock,'.practice-dial',r,a)
const arc=async(fn,a,b)=>{
 await page.mouse.move(...await fn(a))
 await page.mouse.down()
 for(let i=1;i<=12;i++)await page.mouse.move(...await fn(a+(b-a)*i/12))
 await page.mouse.up()
 await pause()
}
const layout=async tile=>{
 await tile.hover()
 await pause()
 const conflict=await tile.evaluate(m=>{
   const buttons=[...m.querySelectorAll('.board-tool-actions button,.tile-settings-toggle,.tile-skins-toggle,.tile-appearance-toggle,.module-delete,.module-pin,.module-fullscreen,.module-tab-add')]
   const r=m.getBoundingClientRect()
   for(const b of buttons){
     const a=b.getBoundingClientRect()
     if(!a.width)continue
     if(a.left<r.left||a.top<r.top||a.right>r.right||a.bottom>r.bottom||b.scrollWidth>b.clientWidth+1)return b.outerHTML.slice(0,140)
     for(const el of [...buttons,m.querySelector('output')]){
       const c=el.getBoundingClientRect()
       if(b!==el&&c.width&&a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)return [b.className,el.className]
     }
   }
   return null
 })
 assert.equal(conflict,null)
}
assert(await clock.locator('.board-tool-title').isHidden())
assert(await pie.locator('.board-tool-title').isHidden())
await layout(pie)
await page.touchscreen.tap(...await slice(45))
assert.equal(await pie.locator('output').textContent(),'1/4 selected')
await action('reset').click()
await arc(slice,45,135)
assert.deepEqual((await state(pie)).selected,[true,true,false,false])
await action('shape').click()
await pause()
assert.equal((await state(pie)).donut,true)
assert.equal(await pie.locator('output').textContent(),'2/4 selected')
await page.mouse.click(...await slice(45))
assert.equal(await pie.locator('output').textContent(),'1/4 selected')
await action('reset').click()
assert.equal(await pie.locator('output').textContent(),'0/4 selected')
for(let i=3;i>=1;i--){
  await action('less').click()
  assert.equal((await state(pie)).parts,i)
}
assert(await action('less').isDisabled())
await page.mouse.click(...await slice(90))
assert.equal(await pie.locator('output').textContent(),'1/1 selected')
for(let i=2;i<=16;i++){
  await action('more').click()
  assert.equal(await pie.locator('.pie-piece').count(),i)
}
assert(await action('more').isDisabled())
await pause()
await page.mouse.click(...await slice(11))
assert.equal(await pie.locator('output').textContent(),'1/16 selected')
await layout(clock)
await arc(a=>dial(92,a),60,-6)
assert.equal((await state(clock)).minutes,599)
await arc(a=>dial(92,a),354,360)
assert.equal((await state(clock)).minutes,600)
await arc(a=>dial(60,a),300,360)
assert.equal(await clock.locator('output').textContent(),'12:00')
await arc(a=>dial(50,a),0,60)
assert.equal((await state(clock)).minutes,120)
await clock.locator('[data-clock-toggle]').click()
assert(await clock.locator('output').isHidden())
await pause()
await arc(a=>dial(96,a),0,90)
assert.equal((await state(clock)).minutes,135)
const before=[await state(clock),await state(pie)]
const previews=await page.evaluate(async()=>{
 const {createMiniObject}=await import('/boards/preview.js')
 return ['manipulativeclock','pieslicer'].map(id=>{
   const el=createMiniObject({state:serializeBoardModule(document.getElementById(id))})
   return el.querySelector('output')?.textContent
 })
})
assert.deepEqual(previews,['2:15','1/16 selected'])
const exported=await page.evaluate(()=>{
 const saved=['manipulativeclock','pieslicer'].map(id=>serializeBoardModule(document.getElementById(id)))
 clearTeacherTilesBoard()
 for(const item of saved) restoreTeacherTilesBoardObject(item).id=item.type
 return saved
})
await pause()
assert.deepEqual([await state(clock),await state(pie)],before)
const shared=require('../templates/contract.js').sanitize({objects:exported},{knownTypes:exported.map(t=>t.type)})
assert.deepEqual(shared.snapshot.objects.map(t=>t.special),before)
await clock.hover()
await pause()
await clock.locator('[data-clock-toggle]').click()
for(const tile of [clock,pie]){
 await tile.evaluate(m=>{m.style.width='1px';m.style.height='1px'})
 await layout(tile)
}
await clock.hover()
await pause()
await clock.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(620)
assert((await clock.boundingBox()).width>1100)
await layout(clock)
await arc(a=>dial(90,a),90,180)
assert.equal((await state(clock)).minutes,150)
await clock.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(620)
await pie.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(620)
assert((await pie.boundingBox()).width>1100)
await layout(pie)
await action('shape').click()
await page.waitForTimeout(620)
await page.mouse.click(...await slice(100))
assert.equal(await pie.locator('output').textContent(),'2/16 selected')
assert.deepEqual(errors,[])
console.log('PASS: clock rollover and overlapping hands, practice mode, 1-16 slices, sweep, switching, save/restore, shared templates, minimum sizes and fullscreen')
}finally{await browser.close()}})()
