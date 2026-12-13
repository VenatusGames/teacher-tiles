// Run from the repository root with Playwright and Edge. Serve only local files.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1366,height:768}});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      const file=url.pathname==='/dev/home.html'?'home-site/index.html':
        decodeURIComponent(url.pathname.replace(/^\/dev\//,'/')).replace('/board.html','/index.html');
      const local=path.join(process.cwd(),file);
      // Serve byte ranges as the static site does so the browser can seek.
      if(url.hostname==='tiles.test'&&file.endsWith('.mp4')&&route.request().headers().range){
        const data=fs.readFileSync(local);
        const start=Number(route.request().headers().range.match(/\d+/)[0]);
        return route.fulfill({status:206,headers:{
          'Content-Range':'bytes '+start+'-'+(data.length-1)+'/'+data.length,
          'Accept-Ranges':'bytes','Content-Type':'video/mp4'
        },body:data.subarray(start)});
      }
      if(url.hostname==='tiles.test'&&fs.existsSync(local)&&fs.statSync(local).isFile())return route.fulfill({path:local});
      errors.push('Unexpected request '+url.pathname);
      return route.abort();
    });
    await page.goto('https://tiles.test/dev/home.html');
    await page.locator('.hero-actions a[href="#board-demo"]').click();
    await page.locator('.tour-stage iframe.ready').waitFor({state:'attached'});
    const tour=page.frameLocator('.tour-stage iframe');
    const progress=page.locator('.tour-controls input');
    const seek=seconds=>progress.evaluate((input,t)=>{
      const video=document.querySelector('.tour-stage video');
      input.value=Math.round(t*1000/(video.hidden?11:video.duration));
      input.dispatchEvent(new Event('input'));
    },seconds);
    const select=id=>page.locator('[data-chapter="'+id+'"]').click();
    assert.equal(await progress.inputValue(),'1000');
    for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
      await page.setViewportSize(viewport);
      await page.locator('#board-demo').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
      await page.waitForFunction(width=>document.querySelector('.tour-stage iframe').contentWindow.innerWidth===width,viewport.width<680?720:1200);
      await select('board');
      const controls=await page.locator('.tour-controls').boundingBox();
      assert.ok(controls.y+controls.height<=viewport.height+1,'Controls fit after the tour jump');
      await page.waitForFunction(width=>{
        const video=document.querySelector('.tour-stage video');
        return video.readyState>=2&&video.videoWidth===width;
      },viewport.width<680?900:1440);
      assert.ok(await page.locator('.tour-stage video').isVisible());
      assert.equal(await page.locator('.tour-caption').count(),0);
      for(const t of [6,10,1]){
        await seek(t);
        await page.waitForFunction(t=>{
          const video=document.querySelector('.tour-stage video');
          return video.paused&&!video.seeking&&Math.abs(video.currentTime-t)<.05;
        },t);
      }
      await select('planning');
      await seek(3);
      assert.ok(await tour.locator('.tour-lesson').isVisible());
      await seek(9);
      assert.ok(await tour.getByText('Forest Life',{exact:true}).isVisible());
      await select('class');
      await seek(3);
      assert.equal(await tour.locator('.tc-grid .cs-student-card').count(),8);
      for(const [t,total] of [[6,3],[9,4],[5,3]]){
        await seek(t);
        assert.equal(await tour.locator('.tc-profile strong').textContent(),String(total));
        assert.equal(await tour.locator('[aria-label="Award a star to Avery"] b').textContent(),String(total));
      }
      await select('connect');
      for(let i=0;i<=13;i++){
        await seek(5+i/3);
        assert.ok(await tour.locator('.tc-words').evaluate(host=>{
          const area=host.getBoundingClientRect();
          return [...host.querySelectorAll('text')].every(word=>{
            const r=word.getBoundingClientRect();
            return r.left>=area.left&&r.right<=area.right&&r.top>=area.top&&r.bottom<=area.bottom;
          });
        }),'Each word fits within the cloud');
      }
      await seek(10);
      assert.equal(await tour.locator('text[data-word="foxes"]').getAttribute('data-count'),'6');
      await seek(1);
      assert.equal(await tour.locator('text[data-word="foxes"]').getAttribute('data-count'),'1');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
    }
    await page.locator('.tour-replay').click();
    await page.waitForFunction(()=>Number(document.querySelector('.tour-controls input').value)>10);
    await page.locator('.tour-play').click();
    assert.equal(await page.locator('.tour-play').getAttribute('aria-label'),'Play tour');
    assert.deepEqual(errors,[]);
    console.log('Homepage tour passed on desktop and mobile.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
