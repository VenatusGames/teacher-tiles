'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Run from the project root. Use counts, not machine-dependent time, as the gate.
(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve('.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if(url.hostname !== 'tiles.test' || !file.startsWith(process.cwd()+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto('http://tiles.test/',{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(1600);
    await require('./fixtures/subscriber.cjs')(page);
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    const counts = async () => Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value]));
    await page.evaluate(() => {
      TeacherTilesBoard.load(TeacherTilesBoard.blank());
      document.querySelector('#profile-modal').hidden = true;
      document.body.classList.remove('boards-screen-open');
      Object.assign(boardCamera,{x:-1800,y:-1600,scale:1});
      applyBoardCamera();
      const tiles = Array.from({length:48}, (_,i) => {
        const m = createModule(['sticky','textbubble','stoplight','calculator'][i%4], 1950+i%8*355,1660+Math.floor(i/8)*275,{record:false});
        if (m.dataset.type==='textbubble') m.querySelector('.textbubble-text').textContent='Group '+(i+1);
        return m;
      });
      for (const m of tiles.slice(0,12)) setTilePinned(m,true);
      window.testTiles = tiles;
    });
    await page.waitForTimeout(800);
    const rate = Number(process.env.MOTION_CPU || 4);
    await session.send('Emulation.setCPUThrottlingRate',{rate});
    const samples = {};
    for (const mode of ['pan','zoom','drag']) {
      const start = await counts();
      const result = await page.evaluate(async mode => {
        const tiles = window.testTiles;
        const rect = m => {
          const r = m.getBoundingClientRect();
          return [r.left,r.top,r.width,r.height];
        };
        const pinned = tiles.slice(0,12);
        const group = tiles.slice(16,32);
        const anchor = group[0];
        const pointer = (type,i) => anchor.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,clientX:100+i*2,clientY:120+i,buttons:type==='pointerup'?0:1}));
        if(mode==='drag'){
          selectModules(group);
          // Synthetic pointer events have no native capture session.
          anchor.setPointerCapture = anchor.releasePointerCapture = () => {};
          pointer('pointerdown',0);
        }
        const before = pinned.map(rect);
        const origins = group.map(rect);
        const timings = [];
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        for(let i=1;i<=30;i++){
          await frame();
          const t = performance.now();
          if(mode==='drag') pointer('pointermove',i);
          else {
            boardCamera.x-=2;
            boardCamera.y-=1;
            if(mode==='zoom') boardCamera.scale=1-i*.01;
            applyBoardCamera();
          }
          void workspace.offsetWidth;
          timings.push(performance.now()-t);
        }
        if(mode==='drag'){
          pointer('pointerup',30);
          delete anchor.setPointerCapture;
          delete anchor.releasePointerCapture;
        }
        await frame();
        const maxError = Math.max(...pinned.flatMap((m,i)=>rect(m).map((v,j)=>Math.abs(v-before[i][j]))));
        const travel = group.map((m,i)=>rect(m).slice(0,2).map((v,j)=>Math.round(v-origins[i][j])));
        timings.sort((a,b)=>a-b);
        return {maxError,travel,ms:timings.reduce((a,b)=>a+b,0),median:timings[15],p95:timings[28]};
      },mode);
      const end = await counts();
      const {travel,maxError,...time} = result;
      samples[mode] = {layouts:end.LayoutCount-start.LayoutCount,styles:end.RecalcStyleCount-start.RecalcStyleCount,...time};
      console.log({mode,rate,...samples[mode],maxError});
      assert(maxError<0.1,'Pinned tiles drifted');
      if(mode==='drag') for(const delta of travel) assert.deepEqual(delta,[60,30]);
    }
    assert.deepEqual(errors,[]);
    if(!process.env.MOTION_BASELINE){
      for (const [name,sample] of Object.entries(samples)) assert(sample.layouts<180,name+' forced repeated layout per tile');
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
