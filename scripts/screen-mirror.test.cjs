const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']})
try{
const context=await browser.newContext({hasTouch:true,viewport:{width:1366,height:800}})
const page=await context.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.context().route('**/*',r=>{
 const url=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(url.pathname))
 if(url.hostname!=='tiles.test')return r.abort()
 if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''})
 if(url.pathname==='/index.html')return r.fulfill({contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')})
 return r.fulfill({path:f})
})
await page.context().addInitScript(()=>{window.TeacherTilesAccount={state:{userId:'test-user',ready:true,signedIn:true,subscriptionActive:true}}})
await page.goto('https://tiles.test/index.html')
await page.evaluate(()=>{document.getElementById('teachertiles-intro')?.remove();window.TeacherTilesAccount={state:{userId:'test-user',signedIn:true,ready:true,subscriptionActive:true}};applyMenuView();document.querySelector('#profile-modal').hidden=true;document.querySelector('#boards-view').hidden=true;clearTeacherTilesBoard()
Object.assign(boardCamera,{x:0,y:0,scale:1});applyBoardCamera()
})
page.setDefaultTimeout(3000)

const assert=require('node:assert/strict')
const testPlan=async paid=>page.evaluate(paid=>{
  TeacherTilesAccount.state.subscriptionActive=paid
  window.dispatchEvent(new Event('teachertiles:accountchange'))
},paid)
const button=page.locator('#gadgets-toggle'),panel=page.locator('#gadgets-toolbar')
const launch=async()=>{await page.mouse.move(90,775);await button.click();await page.waitForTimeout(450)}
const press=id=>panel.locator('[data-do="'+id+'"]').click()
const wait=t=>page.waitForTimeout(t)
const setup=async()=>{await testPlan(true)
await page.evaluate(()=>{
  for(const [type,x,y] of [['materialsneeded',70,98],['firstthen',718,102]]){
    const m=createModule(type,350,210,{record:false})
    m.style.left=x+'px';m.style.top=y+'px';bringToFront(m)
  }
})
await wait(560)
}

await setup()
await page.evaluate(()=>{TeacherTilesBoard.setActiveBoardId('board-1')})

await testPlan(false)
await launch()
const mirror=panel.locator('[data-do=mirror]')
assert.equal(await mirror.getAttribute('aria-label'),'Screen Mirroring')
assert.equal(await mirror.evaluate(el=>el.nextElementSibling.className),'ttg-collapse')
assert.ok(await mirror.locator('.subscriber-crown').isVisible())
await press('mirror')
const upsell=page.locator('.shop-support-dialog[open]')
await upsell.locator('[data-back]').click()
assert.equal(context.pages().length,1)
await testPlan(true)
assert.equal(await mirror.locator('.subscriber-crown').count(),0)
await page.evaluate(()=>{window.savedOpen=window.open;window.open=()=>null})
await press('mirror')
assert.match(await page.locator('#mirror-notice').innerText(),/Allow pop-ups/)
assert.equal(await page.locator('#workspace .module').count(),2)
await page.evaluate(()=>{window.open=window.savedOpen})
const openMirror=async()=>{
 const next=page.waitForEvent('popup',{timeout:10000})
 await press('mirror')
 const editor=await next
 editor.on('pageerror',e=>{errors.push(e.message);console.log('editor error',e.message.slice(0,200))})
 editor.setDefaultTimeout(4500)
 await page.locator('#mirror-display iframe').waitFor({timeout:16000})
 await editor.locator('#mirror-controls').waitFor()
 return editor
}
const frame=page.frameLocator('#mirror-display iframe')
const editor=await openMirror()
const tiles=frame.locator('#workspace .module')
const controls=editor.locator('#mirror-controls')
const drawer=editor.locator('#gadgets-toolbar')
const boardCount=()=>page.evaluate(()=>TeacherTilesBoard.capture().objects.length)
assert.equal(await tiles.count(),2)
assert.equal(await boardCount(),2)
assert.equal(await frame.locator('script,#gadgets-toolbar,#mirror-controls,.board-tool-actions').count(),0)
assert.equal(await page.locator('#mirror-display iframe').getAttribute('sandbox'),'allow-same-origin')
await page.keyboard.press('Escape')
assert.ok(await page.locator('#mirror-display').isVisible())

// The class sees live tools, but no buttons, picker or teacher settings.
await drawer.locator('[data-gadget=spot]').click()
await editor.mouse.move(385,350)
await frame.locator('#gadgets-stage .ttg-lens').waitFor()
assert.equal(await frame.locator('#gadgets-toolbar,.ttg-settings').count(),0)
await drawer.locator('[data-gadget=annotate]').click()
await editor.mouse.move(735,381);await editor.mouse.down()
await editor.mouse.move(960,381,{steps:9});await editor.mouse.up()
await frame.locator('#gadgets-stage polyline').waitFor({state:'attached'})
await drawer.locator('[data-do=close]').click()
await frame.locator('#gadgets-stage').waitFor({state:'detached'})

// Editing a classroom widget keeps its previous contents visible until saved.
const material=editor.locator('.materialsneeded-module')
const projected=frame.locator('.materialsneeded-module')
const first=projected.locator('.wid-item').first()
const before=await first.innerText()
await material.locator('[data-act=edit]').click()
await material.locator('input[aria-label="Item Name"]').fill('New material')
assert.equal(await first.innerText(),before)
assert.equal(await projected.locator('.wid-editor').count(),0)
await material.locator('[data-act=save]').click()
await projected.getByText('New material').waitFor()

// Pause freezes the display while the teacher browses and adds a real tile.
await controls.getByText('Pause Display').click()
await editor.mouse.click(1080,580,{button:'right'})
await editor.locator('#context-menu-search').fill('Clock')
assert.equal(await frame.locator('#context-menu').count(),0)
await editor.locator('#context-menu .context-menu__tile-grid [data-module="clock"]').click()
await editor.locator('#workspace .clock-module').waitFor()
assert.equal(await tiles.count(),2)
assert.equal(await boardCount(),3)
await controls.getByText('Resume Display').click()
await frame.locator('.clock-module').waitFor()
assert.equal(await tiles.count(),3)

// Even a loaded PBIS Console and a specific student's records stay private.
await editor.evaluate(()=>{
  localStorage.setItem(classRostersStorageKey(),JSON.stringify([{id:'test-pbis',name:'Teacher Class',students:['Private Student','Hidden Person']}]))
  createModule('pbisconsole',420,375)
})
const pbis=editor.locator('.pbisconsole-module')
await pbis.locator('.tile-class-loader select').selectOption('test-pbis')
await pbis.locator('.tile-class-loader button').click()
await pbis.locator('.pbisconsole-student').selectOption({label:'Hidden Person'})
assert.match(await pbis.innerText(),/Hidden Person/)
assert.equal(await tiles.count(),3)
assert.equal(await frame.locator('.pbisconsole-module,.tile-class-loader').count(),0)
assert.doesNotMatch(await frame.locator('body').textContent(),/Teacher Class|Private Student|Hidden Person/)
assert.equal(await boardCount(),4)

// Closing the editor must include the final position before the debounce fires.
await editor.evaluate(()=>{document.querySelector('#workspace .clock-module').style.left='417px'})
await editor.close()
await page.locator('#mirror-display').waitFor({state:'detached'})
assert.equal(await page.locator('#workspace .module').count(),4)
assert.equal(await page.locator('#workspace .clock-module').evaluate(el=>el.style.left),'417px')
assert.equal(await page.evaluate(()=>TeacherTilesMirror.displaying),false)

// Manual stop also works when a display is paused. Pairings can be repeated.
await launch()
const again=await openMirror()
await again.locator('#mirror-controls').getByText('Pause Display').click()
await again.locator('#mirror-controls').getByText('Stop Mirroring').click()
await page.locator('#mirror-display').waitFor({state:'detached'})
assert.equal(await boardCount(),4)

// With the display gone the editor is a normal standalone board.
await launch()
const remaining=await openMirror()
await remaining.evaluate(()=>{createModule('date',260,260)})
await frame.locator('.date-module').waitFor({state:'attached'})
await page.close()
await remaining.locator('#mirror-controls').waitFor({state:'detached'})
assert.equal(await remaining.evaluate(()=>TeacherTilesMirror.editing),false)
assert.equal(await remaining.locator('#gadgets-toolbar').count(),0)
assert.equal(await remaining.evaluate(()=>TeacherTilesBoard.activeBoardId),'board-1')
assert.equal(await remaining.locator('#workspace .module').count(),5)
await remaining.evaluate(()=>{createModule('clock',575,175)})
assert.equal(await remaining.evaluate(()=>TeacherTilesBoard.capture().objects.length),6)
assert.deepEqual(errors,[]);console.log('mirror checks passed')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
