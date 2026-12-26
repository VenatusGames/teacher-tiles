const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
const page=await browser.newPage({hasTouch:false,viewport:{width:1366,height:800}}),errors=[],requests=[]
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

const tile=page.locator('#workspace .module').first(), assert=require('node:assert/strict')
async function create(type,data){
 await page.evaluate(({type,data})=>{
 clearTeacherTilesBoard()
 const m=window.m=createModule(type,350,210,{record:false})
 m.style.left='165px';m.style.top='110px';bringToFront(m)
 if(data)m._boardSetState(data)
 },{type,data})
 await page.mouse.move(40,80);await page.mouse.move(391,177,{steps:3})
 await page.waitForTimeout(430)
}

await page.evaluate(()=>{
 window.input='quiet';window.tracks=[]
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
   if(input==='deny')throw new Error('denied')
   if(input==='pending')await new Promise(resolve=>window.permit=resolve)
   const track={readyState:'live',enabled:true,muted:false,stop(){this.readyState='ended'}}
   tracks.push(track)
   return {getTracks:()=>[track],getAudioTracks:()=>[track]}
 }}})
 window.AudioContext=class {
   state='running'
   createAnalyser(){return {getByteTimeDomainData:arr=>arr.fill(input==='loud'?192:128)}}
   createMediaStreamSource(){return{connect(){}}}
   async resume(){}
   async close(){this.state='closed'}
 }
 window.launchConfetti=()=>{};window.playUiSfx=()=>{}
})
const play=()=>tile.locator('.qs-play').click(),state=()=>tile.evaluate(m=>m._boardGetState())
const setInput=val=>page.evaluate(val=>window.input=val,val)
const released=async()=>assert.ok(await page.evaluate(()=>tracks.every(t=>t.readyState==='ended')))
for(const type of ["mysteryegg","beehive","allaboard","constructionsite","chickencoop","bouncingballs","volcano","balloon","wobblytower","constellations"]){
 const hazard=['volcano','balloon','wobblytower'].includes(type)
 await create(type,{duration:15,risk:hazard?.95:0,seed:44})
 assert.ok(await tile.locator('.qs-art').isVisible())
 await setInput('loud');await play()
 await page.waitForFunction(()=>m.querySelector('.qs-status').textContent!=='Noise Meter' && m.querySelector('.qs-play').textContent!=='Cancel')
 if(hazard){
   await page.waitForFunction(()=>m._boardGetState().failed)
   await released()
 }else{
   await page.waitForTimeout(150)
   const a=await state()
   await page.waitForTimeout(300)
   const b=await state()
   if(type==='bouncingballs')assert.ok(b.elapsed>a.elapsed)
   else assert.equal(b.elapsed,a.elapsed)
   await play();await released()
 }
 await setInput('quiet')
 await tile.evaluate(m=>m._boardSetState({seed:123,elapsed:14.9,duration:15}))
 await play()
 await page.waitForFunction(()=>m.querySelector('.qs-status').textContent==='Complete')
 await released()
 assert.equal((await state()).elapsed,15)
 await tile.locator('.qs-reset').click()
 assert.equal((await state()).elapsed,0)
 console.log(type,'OK')
}
await setInput('deny');await play()
await page.waitForFunction(()=>m.querySelector('.qs-status').textContent==='Mic Unavailable')
await setInput('pending');await play();await play();await page.evaluate(()=>permit());await released()
for(const mode of ['timer','ambient']){
 await tile.locator('.tile-settings-toggle').click()
 await tile.locator('[data-mode='+mode+']').click()
 await tile.locator('.tile-settings-toggle').click()
 await play()
 await page.waitForFunction(()=>m._boardGetState().elapsed>0)
 await play()
 assert.equal((await state()).mode,mode)
 await released()
}
await create('bouncingballs')
await setInput('loud')
await tile.evaluate(m=>{m.dataset.tileSkin='bouncingballs-popcorn';m._boardSetState({seed:44,duration:15,elapsed:1.2})})
assert.equal(await tile.locator('.qs-hot').count(),0)
await play()
await page.waitForFunction(()=>m.querySelector('.qs-hot .qs-popped'))
await play()
await tile.evaluate(m=>m._boardSetState({mode:'timer',seed:44,duration:15,elapsed:7.5}))
const middle=await tile.locator('.qs-hot').count(),total=await tile.locator('.qs-ball').count()
assert.ok(middle>0 && middle<total)
await tile.evaluate(m=>m._boardSetState({mode:'timer',seed:44,duration:15,elapsed:14.8}))
await play()
await page.waitForFunction(()=>m._boardGetState().elapsed===15)
assert.equal(await tile.locator('.qs-hot').count(),total)
assert.equal(await tile.locator('.qs-kernel:visible').count(),0)
await tile.locator('.qs-reset').click()
assert.equal(await tile.locator('.qs-hot').count(),0)
await page.evaluate(()=>clearTeacherTilesBoard())
await page.waitForTimeout(160)
await released()
const types=["mysteryegg","beehive","allaboard","constructionsite","chickencoop","bouncingballs","volcano","balloon","wobblytower","constellations"]
const saved=await page.evaluate(types=>{
 const items=types.map(type=>{
   const tile=createModule(type,350,210,{record:false})
   if(type==='bouncingballs')tile.dataset.tileSkin='bouncingballs-popcorn'
   tile._boardSetState({duration:135,elapsed:29,seed:42,threshold:53,sensitivity:93,risk:.2,color:'purple'})
   return serializeBoardModule(tile)
 })
 clearTeacherTilesBoard()
 for(const item of items){
   const tile=restoreTeacherTilesBoardObject(item)
   const restored=tile._boardGetState()
   if(JSON.stringify(restored)!==JSON.stringify(item.special))throw Error(item.type+' failed to restore')
   if(item.type==='bouncingballs'&&!tile.querySelector('.qs-kernel'))throw Error('skin missing')
 }
 return items
},types)
const contract=require('../templates/contract.js')
const shared=contract.sanitize({objects:saved},{knownTypes:types})
assert.equal(shared.snapshot.objects.length,10)
for(const item of shared.snapshot.objects){
 assert.equal(item.special.duration,135)
 if(item.type==='balloon')assert.equal(item.special.color,'purple')
 assert.equal(item.special.threshold,53)
 assert.equal(item.special.elapsed,0)
 assert.equal(item.special.risk,0)
}

const classics=['noise','fishtank','sleepymonster','quietcritters','butterflygarden','pumpkinpatch','christmastree']
await page.evaluate(()=>{window.samplesSeen=new Set()
 window.TeacherTilesQuietSample=(_,mode)=>samplesSeen.add(mode)
})
const elapsed=s=>s.timerElapsed??s.elapsed
const before=await page.evaluate(()=>tracks.length)
for(const type of classics){
 await create(type)
 const controls=tile.locator('.qs-modes button')
 assert.deepEqual(await controls.allTextContents(),['Noise Meter','Timer','Ambient'])
 assert.equal(await controls.first().getAttribute('aria-pressed'),'true')
 assert.ok(['noise','microphone'].includes((await state()).mode))
 await tile.locator('.tile-settings-toggle').click()
 await controls.nth(1).click()
 await tile.locator('.tile-settings-toggle').click()
 const toggle=tile.locator('.qs-play,.ct-start')
 await page.evaluate(()=>samplesSeen.clear())
 await toggle.click()
 await page.waitForFunction(()=>samplesSeen.has('timer'))
 await page.waitForTimeout(160)
 await toggle.click()
 const timer=await state()
 assert.equal(timer.mode,'timer')
 assert.ok(elapsed(timer)>0)
 await tile.evaluate(m=>{
   const snapshot=serializeBoardModule(m)
   clearTeacherTilesBoard()
   window.m=restoreTeacherTilesBoardObject(snapshot)
 })
 await page.waitForTimeout(100)
 assert.equal((await state()).mode,'timer')
 assert.equal(elapsed(await state()),elapsed(timer))
 await tile.hover()
 await tile.locator('.tile-settings-toggle').click()
 await page.evaluate(()=>samplesSeen.clear())
 await controls.last().click()
 await tile.locator('.tile-settings-toggle').click()
 if(type==='christmastree')await toggle.click()
 await page.waitForFunction(()=>samplesSeen.has('ambient'))
 assert.equal((await state()).mode,'ambient')
 await tile.evaluate(m=>m._boardSetState({mode:'timer',duration:15,timerElapsed:14.8,elapsed:14.8}))
 await toggle.click()
 await page.waitForFunction(()=>{const s=m._boardGetState();return (s.timerElapsed??s.elapsed)===15})
 console.log(type,'three modes OK')
}
assert.equal(await page.evaluate(()=>tracks.length),before)
// A landed worker folds both wing pairs back along its own side.
await create('beehive')
const wings=await tile.evaluate(tile=>{
  const draw=TeacherTilesSoundArt.create(tile,'beehive',44)
  const bee=tile.querySelector('.qs-bee')
  function pose(u){
    draw(.5,0,0,1/60,(1+u-.31)*10.8,false)
    const at=(cls,x,y)=>Array.from(bee.querySelectorAll(cls),wing=>{
      const matrix=bee.getScreenCTM().inverse().multiply(wing.getScreenCTM())
      const p=new DOMPoint(x,y).matrixTransform(matrix)
      return {x:p.x,y:p.y}
    })
    return {fore:at('.qs-wing',42,-4),hind:at('.qs-hindwing',31,-1)}
  }
  return [pose(.17),pose(.5),pose(.82)]
})
const [arrival,crawling,departure]=wings
for(const pair of [crawling.fore,crawling.hind]){
  assert.equal(pair.length,2)
  assert.ok(pair[0].x>0&&pair[1].x<0&&pair.every(tip=>tip.y>13))
}
assert.ok(crawling.fore[0].y>crawling.hind[0].y)
for(const flight of [arrival,departure])assert.ok(flight.fore[0].x>crawling.fore[0].x*1.7)
// A trip can return to a place. Its saved seed must reproduce the same stops.
await create('allaboard')
const trip=seed=>tile.evaluate((tile,seed)=>{
 const draw=TeacherTilesSoundArt.create(tile,'allaboard',seed,300)
 const parts=tile.querySelectorAll('.qs-horizon')
 const stops=[]
 for(let i=0;i<17;i++){
   const p=i*.98/17
   draw(p,0,0,0,0,false)
   stops.push(parts[1].dataset.place)
   for(const part of parts){
     if(!tile.querySelector(part.getAttribute('href')))throw Error('Missing scenery')
   }
   // Adjacent sections must meet as they move from right to left.
   const at=node=>node.transform.baseVal.getItem(0).matrix.e
   if(Math.abs(at(parts[2])-at(parts[1])-520)>.01)throw Error('Track gap')
 }
 draw(1,0,0,0,0,false)
 return {stops,station:tile.querySelector('.qs-station').transform.baseVal.getItem(0).matrix.e}
},seed)
const journey=await trip(44)
assert.equal(journey.station,0)
assert.ok(new Set(journey.stops).size>=4)
assert.deepEqual(await trip(44),journey)
assert.notDeepEqual((await trip(3909)).stops,journey.stops)
await create('constellations')
const map=seed=>tile.evaluate((tile,seed)=>{
 const draw=TeacherTilesSoundArt.create(tile,'constellations',seed)
 draw(1,0,0,0,0,false)
 return Array.from(tile.querySelectorAll('.qs-stars path[pathLength]'),p=>p.getAttribute('d'))
},seed)
const sky=await map(44)
assert.ok(sky.length>0)
assert.deepEqual(await map(44),sky)
assert.notDeepEqual(await map(3909),sky)
await create('volcano',{risk:.76})
assert.equal(await tile.locator('.qs-spill').evaluate(el=>getComputedStyle(el).opacity),'0')
await setInput('loud')
const cone=tile.locator('.qs-cone')
const startPose=await cone.getAttribute('transform')
await play()
await page.waitForFunction(pose=>m.querySelector('.qs-cone').getAttribute('transform')!==pose,startPose)
await page.waitForFunction(()=>m._boardGetState().failed)
await released()
await page.waitForFunction(()=>getComputedStyle(m.querySelector('.qs-spill')).opacity==='1')
await create('balloon',{risk:.64})
const colorButton=tile.locator('[data-picker=balloonColor]')
await colorButton.click()
await tile.locator('.activity-shelf:popover-open').getByRole('button',{name:'Blue'}).click()
assert.equal((await state()).color,'blue')
assert.equal((await state()).risk,.64)
assert.equal(await tile.locator('.qs-string').evaluate(el=>el.getPointAtLength(0).x),260)
const cloudStart=await tile.locator('.qs-high-clouds').evaluate(el=>getComputedStyle(el).transform)
await play()
await page.waitForFunction(start=>getComputedStyle(m.querySelector('.qs-high-clouds')).transform!==start,cloudStart)
await page.waitForFunction(()=>m._boardGetState().failed)
await released()
await tile.locator('.qs-bits').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)))
await page.waitForFunction(()=>[...m.querySelectorAll('.qs-flash,.qs-bits,.qs-burst')].every(el=>getComputedStyle(el).opacity==='0'))
await create('mysteryegg')
const animals=await tile.evaluate(tile=>{
 const variants=new Set()
 for(let seed=1;seed<=30;seed++){
   const draw=TeacherTilesSoundArt.create(tile,'mysteryegg',seed)
   draw(.999,0,0,0,0,false,299)
   if(getComputedStyle(tile.querySelector('.qs-final-crack')).opacity!=='0')throw Error('Early hatch')
   draw(1,0,0,0,0,false,300)
   const baby=tile.querySelector('.qs-hatch')
   if(!baby.querySelector('.qs-blink'))throw Error('Hatchling missing eyes')
   variants.add(baby.innerHTML.replace(/qs[0-9]+-/g,''))
 }
 return variants.size
})
assert.equal(animals,30)
await create('bouncingballs')
assert.ok((await tile.boundingBox()).width>=780)
await setInput('quiet')
const height=()=>tile.evaluate(m=>Math.min(...Array.from(m.querySelectorAll('.qs-ball'),b=>b.transform.baseVal.getItem(0).matrix.f)))
await play()
await page.waitForTimeout(250)
assert.ok(await height()>185)
await setInput('loud')
await page.waitForFunction(()=>Array.from(m.querySelectorAll('.qs-ball')).some(b=>b.transform.baseVal.getItem(0).matrix.f<150))
await setInput('quiet')
// A real pile can be more than four balls high. Verify that the pile
// settles and does not gain height from an idle animation.
await page.waitForFunction(()=>Array.from(m.querySelectorAll('.qs-ball')).every(b=>b.transform.baseVal.getItem(0).matrix.f>150))
await page.waitForTimeout(1500)
const settled=await height()
await page.waitForTimeout(300)
assert.ok(settled>150 && await height()>150)
await play()
await released()
// Exercise collisions in both skins with a single impulse and no mic.
// Only floor pieces can launch. The upper rows can only rise
// by receiving an impulse through contact.
for(const popcorn of [false,true]){
  const physics=await tile.evaluate((tile,popcorn)=>{
    tile.dataset.tileSkin=popcorn?'bouncingballs-popcorn':''
    const draw=TeacherTilesSoundArt.create(tile,'bouncingballs',44)
    const balls=Array.from(tile.querySelectorAll('.qs-ball'))
    const y=b=>b.transform.baseVal.getItem(0).matrix.f
    draw(0,0,0,0,0,false,0)
    const top=balls.slice(popcorn?17:13)
    const initial=Math.min(...top.map(y))
    draw(0,0,1,.008,.008,false,0)
    let high=initial
    for(let i=0;i<180;i++){
      draw(0,0,0,1/60,i/60,false,0)
      high=Math.min(high,...top.map(y))
    }
    return {initial,high,final:Math.min(...balls.map(y))}
  },popcorn)
  assert.ok(physics.high<physics.initial-16)
  assert.ok(physics.final>150)
}
assert.deepEqual(errors,[])

console.log('errors',errors)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})