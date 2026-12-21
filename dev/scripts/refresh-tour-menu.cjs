// Refresh just the recorded Add Tile interaction in both existing board tours.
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
  const source=path.join(root,'home-site','assets',name+'.mp4');
  const background=path.join(work,name+'.png');
  // Use the last frame before the menu opens. Its pointer sits under the menu.
  ff('-ss','0.96','-i',source,'-frames:v','1',background);
  const page=await browser.newPage({viewport:{width,height}});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='tiles.test'||/firebase-auth|sandbox\/board-gate/.test(url.pathname))return route.abort();
    if(url.pathname==='/background.png')return route.fulfill({path:background});
    const file=path.join(root,decodeURIComponent(url.pathname==='/'?'index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  await page.goto('https://tiles.test/');
  await page.evaluate(async()=>{
    document.documentElement.classList.remove('sandbox-access-locked');
    for(const el of document.body.children){
      if(!['workspace','context-menu'].includes(el.id)&&!el.matches('svg,style,link'))el.style.setProperty('display','none','important');
      el.inert=false;
    }
    window.TeacherTilesAccount={state:{ready:true,signedIn:true,subscriptionActive:false}};
    clearTeacherTilesBoard();
    applyMenuView();
    const bg=new Image();
    bg.src='/background.png';
    await bg.decode();
    document.body.append(bg);
    bg.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1';
    workspace.style.opacity=0;
    const pointer=document.createElement('div');
    pointer.id='tour-pointer';
    pointer.innerHTML='<svg viewBox="0 0 28 32" width="28" height="32"><path d="M2 2L25 18L13 19L8 29Z" fill="#1d2534" stroke="white" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    pointer.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 2px #0004)';
    document.body.append(pointer);
    await document.fonts.ready;
  });
  const start=portrait?[342,464]:[902,98];
  await page.mouse.click(...start,{button:'right'});
  await page.locator('#context-menu.is-open').waitFor({timeout:4000});
  const field=page.locator('#context-menu-search');
  const timer=page.locator('#context-menu [data-module=timer]');
  const move=async(x,y)=>{
    await page.mouse.move(x,y);
    await page.evaluate(([x,y])=>{
      const p=document.querySelector('#tour-pointer');
      p.style.left=x+'px';p.style.top=y+'px';
    },[x,y]);
  };
  await move(...start);
  await page.waitForTimeout(400);
  const center=async el=>{const b=await el.boundingBox();return [b.x+b.width/2,b.y+b.height/2];};
  const search=await center(field);
  const query='visual timer';
  let target;
  function glide(a,b,t){
    const fraction=Math.max(0,Math.min(1,t));
    const f=fraction*fraction*(3-2*fraction);
    return a.map((value,i)=>value+(b[i]-value)*f);
  }
  // The original timer placement begins at frame 105 (25 fps).
  for(let i=0;i<80;i++){
    if(i===23)await field.click();
    if(i>=25&&i<61&&(i-25)%3===0){
      await field.pressSequentially(query[(i-25)/3]);
      await page.evaluate(()=>document.querySelectorAll('#context-menu *').forEach(el=>{
        for(const animation of el.getAnimations())if(isFinite(animation.effect.getTiming().iterations))animation.finish();
      }));
    }
    if(i===61){
      assert.equal(await field.inputValue(),query);
      target=await center(timer);
      target[0]+=10;
      target[1]+=10;
    }
    const where=i<61?glide(start,search,(i-8)/14):glide(search,target,(i-61)/13);
    await move(...where);
    if(i===78)await page.mouse.down();
    await page.screenshot({path:path.join(work,name+'-'+i+'.png'),caret:'hide'});
  }
  await page.mouse.up();
  await page.locator('#workspace [data-type=timer]').waitFor({timeout:3000});
  await page.close();
  const output=path.join(work,name+'.mp4');
  ff('-i',source,'-framerate','25','-i',path.join(work,name+'-%d.png'),
    '-filter_complex',"[1:v]scale=out_color_matrix=bt709,format=yuv420p,setpts=PTS+1/TB[menu];[0:v][menu]overlay=eof_action=pass:enable='between(n,25,104)'",
    '-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','14','-colorspace','bt709','-movflags','+faststart',output);
  for(let i=0;i<80;i++)fs.unlinkSync(path.join(work,name+'-'+i+'.png'));
  console.log('Review',output);
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{for(const portrait of [false,true])await record(browser,portrait);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
