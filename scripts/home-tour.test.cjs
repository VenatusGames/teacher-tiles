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
      if(url.hostname==='tiles.test'&&fs.existsSync(local)&&fs.statSync(local).isFile())return route.fulfill({path:local});
      errors.push('Unexpected request '+url.pathname);
      return route.abort();
    });
    await page.goto('https://tiles.test/dev/home.html');
    await page.locator('.hero-actions a[href="#board-demo"]').click();
    await page.locator('.tour-stage iframe.ready').waitFor();
    const tour=page.frameLocator('.tour-stage iframe');
    const progress=page.locator('.tour-controls input');
    const seek=seconds=>progress.evaluate((input,t)=>{
      input.value=Math.round(t*1000/11);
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
      await seek(2.6);
      const timer=tour.locator('.module[data-type="timer"]');
      const before=await timer.boundingBox();
      await seek(10);
      assert.ok((await timer.boundingBox()).width>before.width);
      assert.equal(await timer.getAttribute('data-shape-color'),'teal');
      const done=tour.locator('.visual-schedule-complete').first();
      assert.equal(await done.getAttribute('aria-pressed'),'true');
      await seek(1);
      assert.equal(await done.getAttribute('aria-pressed'),'false');
      await select('planning');
      await seek(3);
      assert.ok(await tour.locator('.tour-lesson').isVisible());
      await seek(9);
      assert.ok(await tour.getByText('Forest Habitats',{exact:true}).isVisible());
      await select('class');
      await seek(3);
      assert.equal(await tour.locator('.tc-grid .cs-student-card').count(),8);
      for(const [t,total] of [[6,3],[9,4],[5,3]]){
        await seek(t);
        assert.equal(await tour.locator('.tc-profile strong').textContent(),String(total));
        assert.equal(await tour.locator('[aria-label="Award a star to Avery"] b').textContent(),String(total));
      }
      await select('connect');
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
