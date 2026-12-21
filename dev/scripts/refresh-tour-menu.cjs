// Record the Board chapter directly from the current Add Tile menu and live tiles.
// Run with Playwright, Edge and an FFmpeg executable in FFMPEG or on PATH.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'), path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const ff=(...args)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y',...args],{windowsHide:true});
const work=fs.mkdtempSync(path.join(os.tmpdir(),'tt-tour-'));
console.log(work);
async function record(browser,portrait){
  const width=portrait?900:1440,height=portrait?1050:744;
  const name='tour-board'+(portrait?'-portrait':'');
  const page=await browser.newPage({viewport:{width,height},timezoneId:'UTC'});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='tiles.test'||/firebase-auth|sandbox\/board-gate/.test(url.pathname))return route.abort();
    const file=path.join(root,decodeURIComponent(url.pathname==='/'?'index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  await page.goto('https://tiles.test/');
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.waitForTimeout(3500);
  const startTime=new Date('2026-12-16T08:15:00Z').getTime();
  await page.clock.setFixedTime(startTime);
  await page.evaluate(async()=>{
    document.getElementById('teachertiles-intro')?.remove();
    document.getElementById('profile-modal').hidden=true;
    document.getElementById('boards-view').hidden=true;
    document.documentElement.classList.remove('sandbox-access-locked');
    window.TeacherTilesAccount={state:{ready:true,signedIn:true,subscriptionActive:false}};
    clearTeacherTilesBoard();
    applyMenuView();
    boardCamera.scale=innerWidth<1000?1.07:1.16;
    boardCamera.x=-2000;
    boardCamera.y=-2000;
    applyBoardCamera();
    updateWorkspaceEmptyState();
    const pointer=document.createElement('div');
    pointer.id='tour-pointer';
    pointer.innerHTML='<svg viewBox="0 0 28 32" width="28" height="32"><path d="M2 2L25 18L13 19L8 29Z" fill="#1d2534" stroke="white" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    pointer.style.cssText='position:fixed;transform-origin:top left;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 2px #0004)';
    document.body.append(pointer);
    await document.fonts.ready;
  });
  const menu=page.locator('#context-menu');
  const field=menu.locator('#context-menu-search');
  const tile=type=>page.locator('#workspace .module[data-type="'+type+'"]');
  const timer=tile('timer'),schedule=tile('visualschedule');
  const fps=25;
  let frame=0,x=width*.68,y=height*.64;
  async function capture(){
    await page.clock.setFixedTime(startTime+frame*1000/fps);
    await page.screenshot({path:path.join(work,name+'-'+frame+'.png'),caret:'hide'});
    frame++;
    if(frame%120===0)console.log(name,frame);
  }
  async function hold(count){
    for(let i=0;i<count;i++)await capture();
  }
  async function move(toX,toY,count=13){
    const fromX=x,fromY=y;
    for(let i=1;i<=count;i++){
      const t=i/count,f=t*t*(3-2*t);
      x=fromX+(toX-fromX)*f;
      y=fromY+(toY-fromY)*f;
      await page.mouse.move(x,y);
      await page.evaluate(([x,y])=>{
        const p=document.getElementById('tour-pointer');
        p.style.left=x+'px';p.style.top=y+'px';
      },[x,y]);
      await capture();
    }
  }
  async function click(button='left'){
    await hold(3);
    await page.mouse.down({button});
    await page.evaluate(()=>document.getElementById('tour-pointer').style.scale='.82');
    await hold(2);
    await page.mouse.up({button});
    await page.evaluate(()=>document.getElementById('tour-pointer').style.scale='1');
    await hold(8);
  }
  async function choose(locator,steps=12){
    await locator.waitFor({state:'visible'});
    const box=await locator.boundingBox();
    assert(box&&box.y>0&&box.y+box.height<height,'Control must be on camera');
    await move(box.x+box.width*.55,box.y+box.height*.55,steps);
    await click();
  }
  async function resize(module,edge,dy){
    const box=await module.boundingBox();
    await move(box.x+box.width/2,box.y+box.height/2,9);
    const handle=await module.locator('[data-resize="'+edge+'"]').boundingBox();
    const cx=handle.x+handle.width/2,cy=handle.y+handle.height/2;
    await move(cx,cy,12);
    await hold(3);
    await page.mouse.down();
    await move(cx,cy+dy,21);
    await page.mouse.up();
    await hold(7);
    const after=await module.boundingBox();
    assert(Math.abs(after.height-box.height)>Math.abs(dy)*.65,'Resize must be visible');
  }
  async function add(type,point,query){
    await move(...point,15);
    await click('right');
    await menu.waitFor({state:'visible'});
    if(query){
      await choose(field);
      for(const ch of query){await field.pressSequentially(ch);await hold(3);}
    }else{
      await choose(menu.locator('[data-browse="featured"]'));
    }
    await hold(5);
    await choose(menu.locator('[data-module="'+type+'"]'));
    await tile(type).waitFor();
  }
  assert.equal(await page.locator('#workspace .module').count(),0);
  await move(x,y,1);
  await hold(18);
  await add('timer',portrait?[235,293]:[263,175]);
  await move(...(portrait?[235,530]:[263,368]));
  await hold(9);
  await choose(timer.locator('[data-add-seconds="300"]'));
  await choose(timer.locator('.timer-start'));
  assert(await timer.evaluate(el=>el.classList.contains('is-running')));
  await hold(8);
  await resize(timer,'b',portrait?-104:-144);
  await add('clock',portrait?[650,270]:[711,217]);
  await hold(9);
  await resize(tile('clock'),portrait?'t':'b',portrait?-95:85);
  await add('visualschedule',portrait?[650,537]:[1173,196],'schedule');
  await hold(10);
  await choose(schedule.locator('.visual-schedule-complete').first(),15);
  await move(width*.93,height*.87,16);
  await hold(51);
  assert.deepEqual(await page.locator('#workspace .module').evaluateAll(ms=>ms.map(m=>m.dataset.type)),['timer','clock','visualschedule']);
  assert.equal(await schedule.locator('.is-complete').count(),1);
  assert.match(await timer.locator('.timer-remaining').textContent(),/^04:/);
  console.log(name,frame,await timer.locator('.timer-remaining').textContent());
  assert.deepEqual(errors,[]);
  await page.close();
  const output=path.join(work,name+'.mp4');
  ff('-framerate',String(fps),'-i',path.join(work,name+'-%d.png'),
    '-an','-vf','scale=out_color_matrix=bt709','-c:v','libx264','-pix_fmt','yuv420p',
    '-preset','fast','-crf','16','-colorspace','bt709','-movflags','+faststart',output);
  for(let i=0;i<frame;i++)fs.unlinkSync(path.join(work,name+'-'+i+'.png'));
  console.log('Review',output);
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{await Promise.all([record(browser,false),record(browser,true)]);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
