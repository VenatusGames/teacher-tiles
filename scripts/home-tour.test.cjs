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
    let tryingMonster=false;
    page.on('pageerror',error=>errors.push(error.message));
    const bundles=new Map();
    const demoHtml=require('./build-site.cjs').buildTileDemo(fs.readFileSync('index.html','utf8'),process.cwd(),
      (name,body)=>bundles.set('/dev/'+name,{body,contentType:name.endsWith('.css')?'text/css':'text/javascript'}));
    assert.ok((demoHtml.match(/<(script|link) /g)||[]).length<60,'Demo bundles local scripts and styles');
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(bundles.has(url.pathname))return route.fulfill(bundles.get(url.pathname));
      if(url.pathname==='/dev/tile-demo.html')return route.fulfill({contentType:'text/html',body:demoHtml});
      if(url.pathname==='/dev/firebase-config.js')return route.fulfill({contentType:'text/javascript',body:'export const firebaseConfig={projectId:"sample"}'});
      if(url.pathname==='/tileMetadata')return route.fulfill({json:{revision:1,tiles:{}}});
      const sprite=url.pathname.match(/^\/dev\/tiles\/(sleepy-monster|quiet-critters|butterfly-garden)\/assets/);
      const inFrame=route.request().frame()!==page.mainFrame();
      if(url.hostname==='flagcdn.io'||(sprite&&inFrame&&!(tryingMonster&&sprite[1]==='sleepy-monster'))){
        errors.push('Unnecessary demo preload '+url.pathname);
      }
      if(url.hostname!=='tiles.test')return route.abort();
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
    // Observe actual audio attempts, including hidden frames, even when the
    // browser's autoplay policy would have suppressed the sound.
    await page.addInitScript(()=>{
      const play=HTMLMediaElement.prototype.play;
      window.audioAttempts=[];
      HTMLMediaElement.prototype.play=function(...args){
        if(this.tagName==='AUDIO')window.audioAttempts.push(this.src);
        return play.apply(this,args);
      };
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
      assert.ok(await tour.locator('#lesson-planner-editor .planner-notes-input').isVisible());
      await seek(9);
      const lesson=tour.locator('.lesson-schedule-block[data-lesson-block="d1b2"]');
      assert.ok(await lesson.isVisible());
      assert.equal(await lesson.locator('strong').textContent(),'Forest Life');
      const view=viewport.width<680?'day':'week';
      assert.equal(await tour.locator('[data-planner-view="'+view+'"]').getAttribute('aria-selected'),'true');
      await select('class');
      await seek(1);
      assert.ok(await tour.locator('.cs-class-open').isVisible());
      await seek(3);
      assert.equal(await tour.locator('.cs-student-card').count(),8);
      await seek(4.6);
      assert.ok(await tour.locator('.cs-detail[open]').isVisible());
      await seek(5.5);
      assert.ok(await tour.locator('.cs-detail[open] .cs-profile-section').first().isVisible());
      await seek(6.3);
      assert.equal(await tour.locator('.cs-detail[open]').count(),0);
      assert.ok(await tour.locator('.starchart-module').isVisible());
      for(const [t,total] of [[7.5,3],[9,4],[7.1,3]]){
        await seek(t);
        const stars=tour.locator('.starchart-star-stage[aria-label$="earned by Avery"]');
        assert.equal(await stars.getAttribute('data-total'),String(total));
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
      await page.locator('.demo-launch').click();
      const dialog=await page.locator('#tile-playground[open]').boundingBox();
      assert.ok(dialog.x>0&&dialog.y>0&&dialog.width<viewport.width&&dialog.height<viewport.height);
      assert.equal(page.context().pages().length,1);
      await page.locator('.demo-canvas iframe.loaded').waitFor({state:'attached',timeout:15000});
      const demo=page.frameLocator('.demo-canvas iframe');
      assert.equal(await demo.locator('[data-module][data-tile-disabled=true]:visible').count(),0);
      assert.equal(await demo.locator('#workspace>.module').count(),0);
      await demo.locator('[data-module=calculator]').click();
      await demo.locator('.module[data-type=calculator]').waitFor();
      await page.locator('.demo-plus').click();
      await demo.locator('[data-module=clock]').click();
      await demo.locator('.module[data-type=clock]').waitFor();
      for(const type of ['visualdirections','starchart']){
        await page.locator('.demo-plus').click();
        await demo.locator('[data-module="'+type+'"]').click();
        const tile=demo.locator('.module[data-type="'+type+'"]');
        await tile.waitFor();
        const bounds=await tile.boundingBox();
        assert.ok(bounds.x>=0&&bounds.x+bounds.width<=viewport.width,type+' fits on the board');
      }
      if(viewport.width<680){
        tryingMonster=true;
        await page.locator('.demo-plus').click();
        await demo.locator('[data-module=sleepymonster]').click();
        await demo.locator('.sleepymonster-sprite').evaluate(image=>image.decode());
      }
      await page.locator('.demo-exit').click();
      await page.locator('.demo-canvas iframe').waitFor({state:'detached'});
    }
    await page.locator('.tour-replay').click();
    await page.waitForFunction(()=>Number(document.querySelector('.tour-controls input').value)>10);
    await page.locator('.tour-play').click();
    assert.equal(await page.locator('.tour-play').getAttribute('aria-label'),'Play tour');
    await page.locator('#features').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
    await page.locator('#planning-preview iframe.is-ready').waitFor();
    await page.locator('#pbis-preview iframe.is-ready').waitFor({state:'attached'});
    const planning=page.frameLocator('#planning-preview iframe');
    await planning.locator('.lesson-plan-tile__edit').click();
    await planning.locator('#lesson-planner-panel').waitFor();
    await planning.locator('#lesson-planner-close').click();
    const planningFrame=await page.locator('#planning-preview iframe').elementHandle();
    for(const width of [390,1366]){
      await page.setViewportSize({width,height:820});
      for(const step of ['planningboard','lesson']){
        await page.locator('[data-planning='+step+']').click();
        const options=page.locator('.planning-tools:not([hidden]) button');
        assert.equal(await options.count(),4);
        for(const option of await options.all()){
          await option.click();
          const type=await option.getAttribute('data-example');
          const tile=planning.locator('#workspace>.module:not([hidden])');
          assert.equal(await tile.getAttribute('data-type'),type);
          await page.waitForFunction(()=>{
            const win=document.querySelector('#planning-preview iframe').contentWindow;
            const box=win.document.querySelector('#workspace>.module:not([hidden])').getBoundingClientRect();
            return box.width>=win.innerWidth*.78&&box.left>=-1&&box.top>=-1&&box.right<=win.innerWidth+1&&box.bottom<=win.innerHeight+1;
          });
        }
      }
      await page.locator('[data-planning=planning]').click();
      assert.ok(await planning.locator('.lesson-plan-tile__edit').isVisible());
    }
    assert.ok(await planningFrame.evaluate(el=>el.isConnected&&el.src.includes('/tile-demo.html?mode=planning')));
    await page.locator('#pbis').click();
    const pbis=page.frameLocator('#pbis-preview iframe');
    const award=pbis.locator('[aria-label="Award a star to Avery"]');
    await award.click();
    await pbis.locator('.starchart-star-stage[aria-label$="earned by Avery"][data-total="4"]').waitFor();
    await page.locator('[data-pbis=meter]').click();
    assert.ok(await pbis.locator('.classmeter-module').isVisible());
    await page.locator('[data-pbis=stars]').click();
    assert.ok(await pbis.locator('.starchart-star-stage[aria-label$="earned by Avery"][data-total="4"]').isVisible());
    assert.equal(await page.locator('#features [role=tab]').count(),2);
    assert.ok(await page.locator('#effective-practices-panel').isVisible());
    await page.locator('#screen-time').click();
    assert.ok(await page.locator('#purpose').isVisible());
    assert.ok(await page.locator('#pbis-panel').isVisible());
    await page.keyboard.press('ArrowLeft');
    assert.ok(await page.locator('#effective-practices-panel').isVisible());
    const link=page.locator('#navigation').getByRole('link',{name:'Effective Practices',exact:true});
    await link.click();
    assert.equal(new URL(page.url()).hash,'#effective-practices');
    assert.equal(await page.locator('.classroom-launch').count(),3);
    assert.equal(await page.locator('.demo-launch').evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.demo-launch')).animationName==='demo-invite');
    for(const width of [1366,390]){
      await page.setViewportSize({width,height:800});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      if(await page.locator('.menu-toggle').isVisible())await page.locator('.menu-toggle').click();
      await link.click();
      await page.waitForFunction(()=>scrollY>0&&document.getElementById('effective-practices').getBoundingClientRect().top>200);
      await page.waitForFunction(()=>document.activeElement.id==='effective-practices'&&
        Math.abs(document.activeElement.getBoundingClientRect().top-parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))<2);
      const section=await page.locator('#effective-practices').boundingBox();
      const header=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
      assert.ok(Math.abs(section.y-header)<2,'Section clears the sticky header');
      await page.locator('.site-header .brand').click();
      await page.waitForFunction(()=>scrollY===0);
    }
    // Scroll past the hero in one gesture per section, even on short screens.
    for(const [width,height] of [[390,844],[375,667],[360,640],[320,568],[768,1024],[1280,720],[1440,900],[1366,768]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const overflow=await page.evaluate(()=>{
        const header=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
        const tooTall=()=>[...document.querySelectorAll('main > section')].filter(section=>{
          const top=section.id==='top'?section.offsetTop:header;
          const footer=section.matches('.closing')?document.querySelector('.site-footer').offsetHeight:0;
          return top+section.offsetHeight+footer>innerHeight+1;
        }).map(section=>section.id||'closing');
        const issues=[];
        for(const id of ['planning','routines','pbis','screen-time']){
          document.getElementById(id).click();
          issues.push(...tooTall());
        }
        return [...new Set(issues)];
      });
      assert.deepEqual(overflow,[],`Every section fits at ${width}x${height}`);
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await page.mouse.move(12,420);
    const aligned=selector=>page.waitForFunction(s=>Math.abs(document.querySelector(s).getBoundingClientRect().top-110)<2,selector);
    await page.mouse.wheel(0,120);
    await aligned('.tour');
    assert(await page.locator('.demo-launch').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    await page.mouse.wheel(0,120);
    await aligned('#testimonials');
    await page.keyboard.press('PageDown');
    await aligned('#tools');
    await page.keyboard.press('PageUp');
    await aligned('#testimonials');
    await page.mouse.wheel(0,-120);
    await aligned('.tour');
    await page.mouse.wheel(0,-120);
    await page.waitForFunction(()=>scrollY===0);
    // Reversing while the board is moving should cancel the previous target.
    await page.mouse.wheel(0,120);
    await page.waitForFunction(()=>scrollY>10);
    await page.mouse.wheel(0,-120);
    await page.waitForFunction(()=>scrollY===0);
    // A second, separate gesture during the first animation should advance
    // exactly one more section. Neither demo should boot while passing by.
    await page.goto('https://tiles.test/dev/home.html?check=steps');
    await page.mouse.move(12,420);
    await page.mouse.wheel(0,120);
    await page.waitForFunction(()=>scrollY>10);
    await page.waitForTimeout(180);
    await page.mouse.wheel(0,120);
    await aligned('#testimonials');
    await page.waitForTimeout(240);
    assert.equal(await page.locator('.tour-stage iframe,.demo-canvas iframe').count(),0);
    await page.keyboard.press('PageUp');
    await aligned('#board-demo');
    await page.keyboard.press('PageUp');
    await page.waitForFunction(()=>scrollY===0);
    // A burst of small trackpad deltas is one step, not several chapters.
    await page.evaluate(()=>{
      for(const deltaY of [4,8,12,18,30,22,13,9,3]){
        window.dispatchEvent(new WheelEvent('wheel',{deltaY,cancelable:true}));
      }
    });
    await aligned('.tour');
    await page.waitForTimeout(180);
    await aligned('.tour');
    const wheelCaptured=()=>page.evaluate(()=>!document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:120,cancelable:true,bubbles:true})));
    await page.locator('#open-library').evaluate(node=>node.click());
    assert.equal(await wheelCaptured(),false,'The tile library keeps its own scroll');
    await page.keyboard.press('Escape');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(()=>document.body.classList.contains('motion-paused'));
    assert.equal(await wheelCaptured(),false,'Reduced motion uses native scrolling');
    // Start the preview frames with normal motion so an accidental board
    // intro would run. Verify both scroll directions inside the live tiles.
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto('https://tiles.test/dev/home.html?check=audio#features');
    await page.locator('#planning-preview iframe.is-ready').waitFor();
    await page.locator('#pbis-preview iframe.is-ready').waitFor({state:'attached'});
    await page.waitForTimeout(1000);
    for(const frame of page.frames().filter(frame=>frame.url().includes('/tile-demo.html'))){
      assert.deepEqual(await frame.evaluate(()=>window.audioAttempts),[],'No background demo sounds');
      assert.equal(await frame.evaluate(()=>Boolean(window.TeacherTilesShop)),false,'Preview boards skip shop initialization');
    }
    await page.frameLocator('#planning-preview iframe').locator('.lesson-plan-tile__body').hover();
    await page.mouse.wheel(0,120);
    await aligned('#effective-practices');
    await page.keyboard.press('PageUp');
    await aligned('#features');
    await page.evaluate(()=>document.querySelector('#planning').click());
    assert.deepEqual(await page.evaluate(()=>window.audioAttempts),[],'Scrolling and automatic clicks stay silent');
    await page.locator('#pbis').click();
    assert.deepEqual(await page.evaluate(()=>window.audioAttempts.map(src=>new URL(src).pathname)),['/dev/assets/ui/pop.mp3']);
    const star=page.frameLocator('#pbis-preview iframe').locator('[aria-label="Award a star to Avery"]');
    await star.click();
    assert(await star.evaluate(()=>window.audioAttempts.some(url=>url.endsWith('/pop.mp3'))),'Real button presses keep their sound');
    await page.mouse.wheel(0,-120);
    await aligned('#tools');
    await page.evaluate(()=>localStorage.setItem('teachertiles-app-preferences-v1',JSON.stringify({uiMuted:true})));
    await page.locator('#open-library').click();
    assert.equal(await page.evaluate(()=>window.audioAttempts.length),1,'Muted UI stays silent');
    // Exercise native touch scrolling, including an upward swipe over the
    // testimonial cards. Resizing a desktop page alone doesn't test this.
    await page.setViewportSize({width:390,height:844});
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await page.goto('https://tiles.test/dev/home.html?check=swipes');
    await page.waitForFunction(()=>matchMedia('(pointer:coarse)').matches);
    for(const [direction,selector] of [[1,'#board-demo'],[1,'#testimonials'],[-1,'#board-demo']]){
      const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{
        type,touchPoints:y?[{x:192,y}]:[]
      });
      const start=direction===1?676:225;
      await touch('touchStart',start);
      for(let i=1;i<=15;i++){
        await touch('touchMove',start-direction*i*28);
        await page.waitForTimeout(13);
      }
      await touch('touchEnd');
      await page.waitForFunction(s=>Math.abs(document.querySelector(s).getBoundingClientRect().top-
        parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop))<2,selector);
      await page.waitForTimeout(150);
    }
    assert.deepEqual(errors,[]);
    console.log('Homepage tour passed on desktop and mobile.');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
