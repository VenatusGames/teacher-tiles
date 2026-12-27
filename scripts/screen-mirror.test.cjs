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
assert.equal(await page.locator('.workspace-empty-messages').evaluate(el=>getComputedStyle(el).opacity),'0')
assert.equal(await frame.locator('script,#gadgets-toolbar,#mirror-controls,.board-tool-actions').count(),0)
assert.equal(await page.locator('#mirror-display iframe').getAttribute('sandbox'),'allow-same-origin')
await page.keyboard.press('Escape')
assert.ok(await page.locator('#mirror-display').isVisible())

// The class sees live tools, but no buttons, picker or teacher settings.
await drawer.locator('[data-gadget=spot]').click()
const guide=editor.locator('#gadgets-stage .ttg-mirror-guide')
const dragGuide=async(dx,dy,rim=false)=>{
  const rect=await (rim?guide:guide.locator('.ttg-guide-grip')).boundingBox()
  const x=rect.x+rect.width/2,y=rect.y+(rim?0:rect.height/2)
  await editor.mouse.move(x,y)
  await editor.mouse.down()
  await editor.mouse.move(x+dx,y+dy,{steps:8})
  await editor.mouse.up()
}
const lens=frame.locator('#gadgets-stage .ttg-lens')
await lens.waitFor()
assert.equal(await frame.locator('#gadgets-toolbar,.ttg-settings,.ttg-mirror-guide').count(),0)
const spotlight=()=>frame.locator('.ttg-light').evaluate(el=>{
  const m=new DOMMatrix(getComputedStyle(el).transform)
  return [Math.round(m.m41),Math.round(m.m42)]
})
const [sx,sy]=await spotlight()
await dragGuide(138,-108)
assert.deepEqual(await spotlight(),[sx+138,sy-108])
await dragGuide(-40,60,true)
assert.deepEqual(await spotlight(),[sx+98,sy-48],'the outline itself is draggable')
assert.equal(await editor.locator('#gadgets-stage').evaluate(el=>{
  const r=el.querySelector('.ttg-mirror-guide').getBoundingClientRect()
  return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('#gadgets-stage')===null
}),true,'the spotlight center lets teachers interact with the board')
await drawer.locator('[data-gadget=shade]').click()
assert.equal(await frame.locator('.ttg-mirror-guide').count(),0)
const coverage=()=>frame.locator('#gadgets-stage').evaluate(el=>parseFloat(el.style.getPropertyValue('--covered')))
const slider=drawer.getByLabel('Screen Shade Coverage')
for(const [edge,dx,dy,target] of [['Top',0,80,60],['Right',136,0,50],['Bottom',0,80,40],['Left',136,0,50]]){
  assert.equal(await frame.locator('#gadgets-stage').getAttribute('data-edge'),edge)
  await dragGuide(dx,dy)
  assert.equal(Math.round(await coverage()),target,edge+' shade follows the grip')
  assert.equal(await slider.inputValue(),String(target))
  await drawer.locator('[data-do=edge]').click()
}
await slider.fill('0')
await dragGuide(0,780)
assert.equal(await coverage(),100)
await dragGuide(0,-780)
assert.equal(await coverage(),0)
await drawer.locator('[data-do=reset]').click()
await drawer.locator('[data-gadget=annotate]').click()
assert.equal(await guide.count(),0)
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

// Keep real audio, a synthetic stream and two isolated frames alive through a session.
{
  const saved=await page.evaluate(()=>{
    const state=TeacherTilesBoard.capture()
    clearTeacherTilesBoard()
    return state
  })

  // Two mock cross-origin pages make unexpected iframe reloads countable.
  const visits={youtube:0,embed:0}
  await context.route(/^https:\/\/(www\.youtube\.com\/embed\/|media\.example\/)/,route=>{
    const name=route.request().url().includes('media.example')?'embed':'youtube'
    if(route.request().frame().page()===page)visits[name]++
    return route.fulfill({contentType:'text/html',body:'<style>body{background:'+(name==='youtube'?'#c94357':'#2559aa')+';color:white;margin:0;display:grid;height:100vh;place-items:center;font: bold 26px system-ui}</style><main>'+name+' test frame</main>'})
  })
  function mockPlayer(){
    window.YT={Player:class {
      constructor(frame,config){this.frame=frame;this.state=1;this.time=window.opener?0:35;this.muted=false;this.vol=60;this.rate=1;frame.player=this;config.events.onReady({target:this})}
      playVideo(){this.state=1} pauseVideo(){this.state=2}
      seekTo(t){this.time=t} getCurrentTime(){return this.time}
      getPlayerState(){return this.state}
      mute(){this.muted=true} unMute(){this.muted=false} isMuted(){return this.muted}
      getVolume(){return this.vol} setVolume(v){this.vol=v}
      getPlaybackRate(){return this.rate} setPlaybackRate(v){this.rate=v}
    }}
  }
  await page.evaluate(mockPlayer)
  await context.addInitScript(mockPlayer)
  await page.evaluate(()=>{
    TeacherTilesBoard.setActiveBoardId('board-1')
    const place=(type,x,y)=>{
      const m=createModule(type,x,y)
      m.style.left=x+'px';m.style.top=y+'px'
      return m
    }
    const yt=place('youtube',70,60)
    yt.querySelector('.youtube-url').value='abcdefghijk'
    yt.querySelector('.youtube-load').click()
    const embed=place('embed',650,60)
    embed._boardSetState({url:'https://media.example/demo'})
    const box=place('boombox',685,516)
    window.player=box.querySelector('audio')
    const share=place('windowshare',60,430)
    const canvas=document.createElement('canvas')
    canvas.width=160;canvas.height=90
    window.testStream=canvas.captureStream(5)
    share._mirrorStream(testStream)
    canvas.getContext('2d').fillRect(0,0,160,90)
    window.originalTrack=testStream.getVideoTracks()[0]
    window.originalFrames=[yt,embed].map(m=>m.querySelector('iframe'))
  })
  // A short silent PCM fixture exercises native memo controls without microphone access.
  const pcm=Buffer.alloc(44+8000*24,128)
  pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8)
  pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22)
  pcm.writeUInt32LE(8000,24);pcm.writeUInt32LE(8000,28);pcm.writeUInt16LE(1,32);pcm.writeUInt16LE(8,34)
  pcm.write('data',36);pcm.writeUInt32LE(pcm.length-44,40)
  await page.evaluate(src=>{
    const tile=createModule('voicememo',1230,720)
    tile._boardSetState({title:'Voice Memos',memos:[{name:'Test',duration:24,dataUrl:src}]})
  },'data:audio/wav;base64,'+pcm.toString('base64'))
  await page.waitForFunction(()=>player.readyState>=1&&document.querySelector('.voicememo-module audio').readyState>=1)
  await page.evaluate(async()=>{
    const memo=document.querySelector('.voicememo-module audio')
    memo.currentTime=4
    await Promise.all([player.play(),memo.play()])
  })
  await page.waitForFunction(()=>player.currentTime>.65)
  const position=await page.evaluate(()=>{
    window.resets=0
    player.addEventListener('emptied',()=>resets++)
    player.addEventListener('pause',()=>resets++)
    return player.currentTime
  })
  await launch()
  await panel.locator('[data-gadget=curtain]').click()
  const editor=await openMirror()
  const drawer=editor.locator('#gadgets-toolbar')
  const controls=editor.locator('#mirror-controls')
  const stage=frame.locator('#gadgets-stage')
  const cover=controls.locator('.ttg-audience')
  const teacherStage=editor.locator('#gadgets-stage')
  const editable=async()=>{
    assert.ok(await teacherStage.locator('.ttg-effect').isHidden())
    assert.equal(await teacherStage.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
    assert.ok(await stage.locator('.ttg-effect').isVisible())
  }
  await editable()
  await editor.waitForFunction(()=>{
    const memo=document.querySelector('.voicememo-module audio')
    return memo&&!memo.paused&&memo.currentTime>4.5
  })
  await frame.locator('html.tt-mirror-initial').waitFor({state:'detached'})
  assert.equal(await cover.innerText(),'Open Curtain')
  await editor.waitForFunction(()=>document.querySelector('.youtube-frame')?.player?.time===35)
  assert.equal(await editor.locator('.youtube-frame').evaluate(f=>f.player.muted),true)
  assert.equal(await page.locator('#workspace .tt-live-frame iframe').count(),2)
  assert.equal(await page.locator('#workspace .embed-module iframe').getAttribute('sandbox'),'allow-scripts')
  assert.equal(await frame.locator('iframe,script').count(),0)
  assert.equal(await editor.locator('.windowshare-video').evaluate(v=>v.srcObject.active),true)
  assert.equal(await editor.locator('.windowshare-video').evaluate(v=>v.muted),true)
  assert.ok(await page.evaluate(start=>player.currentTime>start&&!player.paused&&player.isConnected&&resets===0,position))
  await editor.mouse.click(594,491,{button:'right'})
  await editor.locator('#context-menu-search').fill('Clock')
  assert.ok(await stage.locator('.ttg-drape').first().isVisible())
  assert.equal(await frame.locator('#context-menu').count(),0)
  await editor.locator('#context-menu .context-menu__tile-grid [data-module="clock"]').click()
  await frame.locator('.clock-module').waitFor({state:'attached'})
  await editor.keyboard.press('Escape')
  assert.equal(await stage.locator('.ttg-reveal').count(),0)
  await cover.click()
  await stage.locator('.ttg-reveal').waitFor()
  await drawer.locator('[data-gadget=shade]').click()
  await editable()
  await drawer.locator('input[aria-label="Screen Shade Coverage"]').fill('100')
  await page.waitForFunction(()=>document.querySelector('#mirror-display iframe').contentDocument.getElementById('gadgets-stage').style.getPropertyValue('--covered')==='100%')
  await cover.click()
  assert.equal(await stage.evaluate(el=>el.style.getPropertyValue('--covered')),'0%')
  for(const type of ['spot','focus']){
    await drawer.locator('[data-gadget="'+type+'"]').click()
    await editable()
  }
  await cover.click()
  await editor.locator('.youtube-frame').evaluate(f=>{f.player.seekTo(75);f.player.pauseVideo()})
  await page.waitForFunction(()=>originalFrames[0].player.time===75&&originalFrames[0].player.state===2)
  await editor.locator('.youtube-frame').evaluate(f=>f.player.playVideo())
  await page.waitForFunction(()=>originalFrames[0].player.state===1)
  await controls.getByText('Pause Display').click()
  await editor.evaluate(()=>{document.querySelector('.embed-module').style.left='516px'})
  await drawer.locator('[data-gadget=curtain]').click()
  await stage.locator('.ttg-drape').first().waitFor()
  assert.equal(await cover.innerText(),'Open Curtain')
  assert.equal(await stage.locator('.ttg-effect').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)')
  assert.equal(await page.locator('#workspace .embed-module').evaluate(el=>el.style.left),'650px')
  await controls.getByText('Resume Display').click()
  await page.waitForFunction(()=>document.querySelector('#workspace .embed-module').style.left==='516px')
  assert.equal(await stage.locator('.ttg-reveal').count(),0)
  await cover.click()
  await stage.locator('.ttg-reveal').waitFor()
  await editor.evaluate(()=>{const n=createModule('embed',350,260);n._boardSetState({url:'https://media.example/new'})})
  await page.locator('#workspace .tt-live-frame iframe[src*="/new"]').waitFor({state:'attached',timeout:5000})
  await editor.evaluate(()=>{document.querySelector('#workspace .embed-module iframe[src*="/new"]').closest('.embed-module')._boardSetState({url:'https://media.example/changed'})})
  await page.locator('#workspace .tt-live-frame iframe[src*="/changed"]').waitFor({state:'attached',timeout:5000})
  await cover.click()
  assert.equal(await cover.innerText(),'Open Curtain')
  const lastMemo=await editor.locator('.voicememo-module audio').evaluate(audio=>audio.currentTime)
  const last=await page.evaluate(()=>player.currentTime)
  await editor.close()
  await page.locator('#mirror-display').waitFor({state:'detached'})
  await wait(300)
  await page.locator('#gadgets-stage[data-active=curtain] .ttg-drape').first().waitFor()
  assert.equal(await page.locator('#gadgets-stage .ttg-reveal').count(),0)
  await page.waitForFunction(time=>{
    const memo=document.querySelector('.voicememo-module audio')
    return memo&&!memo.paused&&memo.currentTime>=time
  },lastMemo)
  assert.deepEqual(visits,{youtube:1,embed:3})
  assert.equal(await page.locator('#workspace .embed-module iframe[src*="/changed"]').count(),1)
  assert.ok(await page.evaluate(last=>
    originalFrames.every(f=>f.isConnected)&&originalFrames[0].player.time===75&&
    player.isConnected&&!player.paused&&player.currentTime>last&&resets===0&&
    document.querySelector('.windowshare-video').srcObject===testStream&&originalTrack.readyState==='live',last))

  await page.evaluate(state=>TeacherTilesBoard.load(state),saved)
}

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
