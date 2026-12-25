// Offline student-board exercise. Run from the project root. Compare timings
// on the same host. Only behavior and bounded work are pass/fail conditions.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname!=='tiles.test')return route.abort();
      if(url.pathname==='/test')return route.fulfill({contentType:'text/html',body:
        '<style>body{margin:0}iframe{width:100%;height:100%;border:0}#host{width:100vw;height:100vh}</style><div id="host"></div>'});
      const file=path.join(process.cwd(),decodeURIComponent(url.pathname));
      if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
      requests.push(url.pathname);
      return route.fulfill({path:file});
    });
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await cdp.send('Performance.enable');
    let previous={};
    async function report(label){
      const {metrics}=await cdp.send('Performance.getMetrics');
      const current=Object.fromEntries(metrics.map(m=>[m.name,m.value]));
      const delta=key=>current[key]-(previous[key]||0);
      console.log(label,{
        taskMs:Math.round(delta('TaskDuration')*1000),
        styleMs:Math.round(delta('RecalcStyleDuration')*1000),
        layouts:delta('LayoutCount')
      });
      previous=current;
    }

    const types=['clock','timer','sticky','dice','counters','calculator','tenframes','scale','shapes','numberline','hundredschart','timestables'];
    await page.goto('https://tiles.test/test');
    const start=Date.now();
    await page.evaluate(async types=>{
      const {boardFrame}=await import('/class-connect/board-host.js');
      window.session=await boardFrame(document.getElementById('host'),{
        mode:'free',teacher:false,allowedTypes:[...types,'sleepymonster'],student:{name:'Sample'}
      });
      session.update(null);
    },types);
    const frame=page.frames()[1];
    console.log('Session ready',Date.now()-start,'ms,',requests.length,'local requests');
    await report('Startup');
    await page.waitForTimeout(800);
    const sprites=/^\/tiles\/(quiet-critters|sleepy-monster|butterfly-garden)\/assets\/.*\.(png|webp)$/i;
    assert.deepEqual(requests.filter(url=>sprites.test(url)),[],'Unused sprite sets were preloaded');
    assert.equal(await frame.locator('#asset-shelf > *,#shop-modal > *').count(),0);
    await frame.evaluate(types=>{
      Object.assign(boardCamera,{x:0,y:0,scale:1});
      applyBoardCamera();
      for(const [i,type] of types.entries()){
        const tile=createModule(type,180+(i%4)*360,170+Math.floor(i/4)*340,{record:false});
        if(!tile)throw Error('Cannot create '+type);
        tile.style.left=(i%4)*360+20+'px';
        tile.style.top=Math.floor(i/4)*340+15+'px';
      }
    },types);
    await page.waitForTimeout(1100);
    await report('12 tiles');
    await page.waitForTimeout(2500);
    await report('Idle');
    await frame.evaluate(async()=>{
      for(let i=0;i<50;i++){
        await new Promise(requestAnimationFrame);
        boardCamera.x=-i*5;
        boardCamera.y=-i*3;
        applyBoardCamera();
      }
    });
    await report('Pan 50 frames');
    await page.mouse.move(50,50);
    await page.mouse.move(1230,560,{steps:100});
    await report('100 pointer moves');

    // Exercise the original clock fitting at multiple zoom levels.
    const fits=await frame.locator('.clock-module').evaluate(async tile=>{
      const display=tile.querySelector('.clock-display'),content=tile.querySelector('.clock-content');
      const results=[];
      for(const [width,height,scale] of [[250,160,.75],[830,500,1],[390,300,1.5],[230,400,1]]){
        boardCamera.scale=scale;
        applyBoardCamera();
        tile.style.width=width+'px';
        tile.style.height=height+'px';
        tile.querySelector('.clock-toggle-seconds').click();
        await new Promise(resolve=>setTimeout(resolve,350));
        const d=display.getBoundingClientRect(),v=content.getBoundingClientRect();
        results.push({extent:Math.max(v.width/d.width,v.height/d.height)});
      }
      return results;
    });
    for(const {extent} of fits){
      assert(extent>.8&&extent<=1,'Clock does not fit: '+extent);
    }
    await frame.evaluate(()=>createModule('sleepymonster',300,200,{record:false})!==null);
    await frame.waitForFunction(()=>document.querySelector('.sleepymonster-sprite')?.naturalWidth>0);
    assert(requests.some(url=>url.endsWith('/sleepy-monster/assets/walk-1.png')));
    await page.evaluate(()=>session.close());
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
