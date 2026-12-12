const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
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
 const m=createModule('soundboxes',480,160,{record:false})
 m.id='boxes';m.style.left='200px';m.style.top='140px'
})
const tile=page.locator('#boxes')
const state=()=>tile.evaluate(m=>m._boardGetState())
const action=id=>tile.locator('[data-sound='+id+']')
const chips=tile.locator('.soundbox-chip')
const inputs=tile.locator('.soundbox-cell input')
const center=async ele=>{const b=await ele.boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
const drag=async(a,b)=>{await page.mouse.move(...await center(a));await page.mouse.down();await page.mouse.move(...await center(b),{steps:12});await page.mouse.up();await page.waitForTimeout(250)}
await page.waitForTimeout(500)
await tile.hover()
const heading=tile.locator('.soundboxes-title')
const checkLayout=async()=>{
  await tile.hover()
  await page.waitForTimeout(250)
  const conflict=await tile.evaluate(m=>{
    const controls=[...m.querySelectorAll('.soundboxes-actions button,.tile-settings-toggle,.tile-skins-toggle,.tile-appearance-toggle,.module-delete,.module-pin,.module-fullscreen,.module-tab-add')]
    const r=m.getBoundingClientRect()
    for(const b of controls) {
      const a=b.getBoundingClientRect()
      if(!a.width)continue
      if(a.left<r.left||a.top<r.top||a.right>r.right||a.bottom>r.bottom||b.scrollWidth>b.clientWidth+1)return b.outerHTML.slice(0,140)
      for(const el of [...controls,...m.querySelectorAll('.soundbox-cell,.soundbox-chip,.soundboxes-arrow input')]){
        const c=el.getBoundingClientRect()
        if(b!==el&&c.width&&a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)return [b.className,el.className]
      }
    }
    return null
  })
  assert.equal(conflict,null)
}
assert(await heading.isHidden())
assert.equal((await state()).count,3)
await tile.evaluate(m=>{m.dataset.bg='charcoal';m.dataset.text='white'})
assert.deepEqual(await tile.evaluate(m=>[getComputedStyle(m).backgroundColor,getComputedStyle(m.querySelector('.soundbox-cell input')).color]),['rgb(37, 40, 46)','rgb(247, 248, 250)'])
await tile.evaluate(m=>{m.dataset.bg='white';m.dataset.text='dark'})
await checkLayout()
await inputs.first().fill('sh')
await inputs.nth(1).fill('i')
await inputs.nth(2).fill('ghts')
assert.deepEqual((await state()).letters.slice(0,3),['sh','i','ght'])
const sizes=await inputs.evaluateAll(fields=>fields.slice(0,3).map(f=>parseFloat(getComputedStyle(f).fontSize)/f.clientWidth))
assert(sizes[1]>.6&&sizes[0]>.45&&sizes[2]>.36,'letters fill the available width')
await inputs.nth(2).fill('WWW')
assert(await inputs.nth(2).evaluate(f=>f.scrollWidth<=f.clientWidth+1))
await inputs.nth(2).fill('ght')
await drag(chips.first(),inputs.first())
await drag(chips.nth(1),inputs.nth(1))
await drag(chips.first(),inputs.nth(1))
assert.deepEqual((await state()).slots.slice(0,3),[1,0,-1])
await tile.locator('.tile-settings-toggle').click()
await tile.locator('.soundboxes-settings [role=switch]').click()
const colors=tile.locator('.soundboxes-colors input:visible')
assert.equal(await colors.count(),3)
await colors.nth(1).fill('#008866')
await tile.locator('.tile-heading-visibility-setting button').click()
await page.keyboard.press('Escape')
assert(await heading.isVisible())
assert.equal((await state()).colors[1],'#008866')
await action('mode').click()
const range=tile.locator('input[type=range]')
const line=await range.boundingBox()
await page.mouse.move(line.x+20,line.y+line.height/2)
await page.mouse.down()
await page.mouse.move(line.x+line.width*.72,line.y+line.height/2,{steps:14})
await page.mouse.up()
const before=await state()
assert(before.slider&&before.progress>650&&before.progress<900)
const exported=await tile.evaluate(m=>{
  const saved=serializeBoardModule(m)
  clearTeacherTilesBoard()
  restoreTeacherTilesBoardObject(saved).id='boxes'
  return saved
})
const shared=require('../templates/contract.js').sanitize({objects:[exported]},{knownTypes:['soundboxes']})
assert.deepEqual(shared.snapshot.objects[0].special,before)
await page.waitForTimeout(500)
assert.deepEqual(await state(),before)
assert(await heading.isVisible())
await tile.hover()
await action('reset').click()
const reset=await state()
assert(reset.letters.every(v=>v==='')&&reset.slots.every(v=>v===-1)&&reset.progress===0)
await tile.evaluate(m=>{m.style.width='330px';m.style.height='226px'})
await checkLayout()
await action('mode').click()
for(const n of [4,5,2,3]){
  await action('count').click()
  assert.equal((await state()).count,n)
  assert.equal(await tile.locator('.soundbox-cell:visible').count(),n)
  await checkLayout()
}
await tile.locator('.module-fullscreen').evaluate(b=>b.click())
await page.waitForTimeout(600)
assert((await tile.boundingBox()).width>1100)
await checkLayout()
await drag(chips.nth(2),inputs.first())
assert.equal((await state()).slots[2],0)
assert.deepEqual(errors,[])
console.log('PASS: Sound Boxes controls, typing, chip swaps, colors, slider, board restore, reset, sizing and fullscreen')
}finally{await browser.close()}})()
