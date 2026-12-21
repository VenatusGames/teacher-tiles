const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.hostname!=='tiles.test'||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill(f.endsWith('index.html')?{contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')}:{path:f})});
 await page.goto('https://tiles.test/');await page.waitForTimeout(4500);
page.setDefaultTimeout(6500);
await page.evaluate(()=>{
 document.getElementById('teachertiles-intro')?.remove()
 window.TeacherTilesAccount={state:{signedIn:true,ready:true,subscriptionActive:true}}
 applyMenuView()
 document.querySelector('#profile-modal').hidden=true
 document.querySelector('#boards-view').hidden=true
 clearTeacherTilesBoard()
 boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera()
})
const at=type=>page.locator('.module[data-type="'+type+'"]').first();
const board=page.locator('#workspace');
const score=at('scoreboard'),qr=at('qrcode'),embed=at('embed'),pdf=at('pdf');
const state=tile=>tile.evaluate(m=>m._boardGetState());
const add=async(type,x,y)=>page.evaluate(({type,x,y})=>{
 const m=createModule(type,x,y,{record:false});
 m.style.left=x+'px';m.style.top=y+'px';
},{type,x,y});
await add('scoreboard',70,80);
await add('qrcode',580,80);
await add('embed',70,445);
await add('pdf',935,70);
await page.waitForTimeout(400);
const names=score.locator('.score-team input');
const card=score.locator('.score-card');
const minus=score.locator('.score-minus');
await score.hover();
await page.waitForTimeout(300);
const swatches=score.locator('.score-color');
const palette=score.locator('.score-palette');
await swatches.first().click();
await palette.getByRole('button',{name:'Green'}).click();
assert(await palette.isHidden());
await swatches.last().click();
await palette.locator('input').fill('#ffe680');
assert.deepEqual((await state(score)).colors,['#16804c','#ffe680']);
assert.equal(await card.last().locator('span').evaluate(el=>getComputedStyle(el).color),'rgb(16, 20, 29)');
await swatches.first().click();
await page.keyboard.press('Escape');
assert(await palette.isHidden());
await swatches.last().click();
await page.mouse.click(40,450);
assert(await palette.isHidden());
await score.hover();
await page.waitForTimeout(350);
const activeSize=await card.first().boundingBox();
const visible=()=>score.locator('.score-minus,.score-color,.score-reset').evaluateAll(els=>els.some(el=>Number(getComputedStyle(el).opacity)>0));
assert(await visible());
await page.mouse.move(40,450);
await page.waitForTimeout(400);
assert(!(await visible()),'Controls fade on unhover');
assert((await card.first().boundingBox()).height>activeSize.height+30,'Cards expand when controls hide');
await score.hover();
await page.waitForTimeout(350);
assert(await visible());
await swatches.first().click();
await score.evaluate(m=>{
 m.dispatchEvent(new Event('teachertiles:idle'));
 m.classList.add('is-idle-unhovered');
});
await page.waitForTimeout(320);
assert(await palette.isHidden());
assert(!(await visible()),'Idle closes the palette and hides the controls');
await score.evaluate(m=>m.classList.remove('is-idle-unhovered'));
await page.waitForTimeout(300);
await names.first().fill('Tigers');
await card.first().click({clickCount:3});
await card.last().click();
await minus.first().click();
assert.deepEqual((await state(score)).scores,[2,1]);
await score.locator('.score-reset').click();
assert.deepEqual((await state(score)).scores,[0,0]);
await card.first().click();
await qr.locator('form input').fill('example.com/class?step=1&x=2');
await qr.locator('form button[type=submit]').click();
await qr.locator('.url-display img').waitFor();
assert.equal((await state(qr)).url,'https://example.com/class?step=1&x=2');
await qr.locator('.url-edit').click();
await qr.locator('form input').fill('javascript:alert(1)');
await qr.locator('form button[type=submit]').click();
assert(await qr.locator('form small').isVisible());
await qr.locator('.url-cancel').click();
const code=embed.locator('textarea');
const show=embed.locator('form button[type=submit]');
await code.fill('<iframe src="javascript:alert(1)"></iframe>');
await show.click();
assert.equal(await embed.locator('iframe').count(),0);
await page.route('https://example.org/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Test interactive content</h1>'}));
await code.fill('<iframe src="https://example.org/chart?a=1&amp;b=2" onload="window.bad=1"></iframe><script>window.bad=2</script>');
await show.click();
assert.equal(await embed.locator('iframe').getAttribute('sandbox'),'allow-scripts');
assert.equal(await embed.locator('iframe').getAttribute('src'),'https://example.org/chart?a=1&b=2');
assert.equal(await page.evaluate(()=>window.bad),undefined);
const {jsPDF}=require('../presentations/vendor/jspdf-4.2.1.umd.min.js');
const sample=new jsPDF();
sample.text('First Page',30,40);sample.addPage();sample.text('Second Page',30,40);
const dataTransfer=await page.evaluateHandle(bytes=>{
 const transfer=new DataTransfer();
 transfer.items.add(new File([Uint8Array.from(bytes)],'example.pdf',{type:'application/pdf'}));
 return transfer;
},Array.from(new Uint8Array(sample.output('arraybuffer'))));
await pdf.dispatchEvent('drop',{dataTransfer});
await pdf.locator('.pdf-view canvas[aria-label]').waitFor();
await pdf.hover();
await pdf.locator('[data-pdf=next]').click();
await pdf.locator('[data-pdf=fit]').click();
await pdf.locator('canvas[aria-label*="page 2"]').waitFor();
assert.equal((await state(pdf)).page,2);
await page.waitForTimeout(500);
for(const [tile,selector] of [[qr,'.url-display img'],[pdf,'.pdf-view canvas'],[embed,'.url-display iframe']]){
  const row=tile.locator('.board-tool-stage > .board-tool-actions');
  const content=tile.locator(selector);
  const controlsShown=()=>row.evaluate(el=>getComputedStyle(el).opacity==='1'&&getComputedStyle(el).pointerEvents==='auto');
  const controlsHidden=()=>row.evaluate(el=>getComputedStyle(el).opacity==='0'&&getComputedStyle(el).pointerEvents==='none'&&!el.offsetHeight);
  const bounds=await tile.boundingBox();
  await page.mouse.move(bounds.x+40,bounds.y+10,{steps:10});
  await page.waitForTimeout(420);
  assert(await controlsShown(),selector+' hover shows controls');
  const active=await content.boundingBox();
  await page.mouse.move(40,450);
  await page.waitForTimeout(420);
  assert(await controlsHidden(),selector+' controls collapse on leave');
  const expanded=await content.boundingBox();
  assert(expanded.width>active.width+5&&expanded.height>active.height+5,selector+' expands on leave');
  await page.mouse.move(bounds.x+40,bounds.y+10,{steps:10});
  await page.waitForTimeout(320);
  await tile.evaluate(m=>m.classList.add('is-idle-unhovered'));
  await page.waitForTimeout(320);
  assert(await controlsHidden(),selector+' controls collapse on inactivity');
  await tile.evaluate(m=>m.classList.remove('is-idle-unhovered'));
}
if(process.env.TILE_SCREENSHOT)await page.screenshot({path:process.env.TILE_SCREENSHOT});
for(const tile of [score,qr,pdf,embed]){
  await tile.evaluate(m=>{
    m.style.width=getComputedStyle(m).minWidth;
    m.style.height=getComputedStyle(m).minHeight;
    m.querySelector('.tile-heading-visibility-setting button').click();
  });
  await tile.hover({position:{x:40,y:10}});
  await page.waitForTimeout(350);
  const conflict=await tile.evaluate(m=>{
    const corners=[...m.querySelectorAll('.tile-settings-toggle,.tile-skins-toggle,.tile-appearance-toggle,.module-delete,.module-pin,.module-fullscreen,.module-tab-add,.customization-toggle,.tile-lock-toggle,.module-lock')];
    const conflicts=[];
    const box=m.getBoundingClientRect();
    for(const el of m.querySelectorAll('.board-tool-stage :is(button,a,iframe,.pdf-view,img,input)')){
      const a=el.getBoundingClientRect();
      if(!a.width)continue;
      if(a.left<box.left||a.right>box.right+1||a.bottom>box.bottom+1)conflicts.push('overflow '+el.className);
      for(const c of corners){
        const b=c.getBoundingClientRect();
        if(b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)conflicts.push([el.className,c.className]);
      }
    }
    return [m.dataset.type,...conflicts];
  });
  assert.deepEqual(conflict.slice(1),[],conflict.join(' '));
  const fullscreen=tile.locator('.module-fullscreen');
  await fullscreen.evaluate(button=>button.click());
  await page.waitForTimeout(550);
  assert((await tile.boundingBox()).width>1100);
  await fullscreen.evaluate(button=>button.click());
  await page.waitForTimeout(380);
}
const original=await page.evaluate(()=>{
 const saved=[...workspace.querySelectorAll('.module')].map(m=>serializeBoardModule(m));
 clearTeacherTilesBoard();
 saved.forEach(s=>restoreTeacherTilesBoardObject(s));
 return saved;
});
assert.equal(original.length,4);
const shared=require('../templates/contract.js').sanitize({objects:original});
assert.equal(shared.snapshot.objects.length,4);
assert(!/Tigers|example\.com|example\.org|example\.pdf/.test(JSON.stringify(shared.snapshot)));
await pdf.locator('canvas[aria-label*="page 2"]').waitFor();
await qr.locator('.url-display img').waitFor();
assert.equal(await embed.locator('iframe').count(),1);
assert.deepEqual(await state(score),{names:['Tigers','Away'],scores:[1,0],colors:['#16804c','#ffe680']});
await board.dispatchEvent('drop',{dataTransfer,clientX:440,clientY:180});
await page.locator('.pdf-module canvas[aria-label]').nth(1).waitFor();
assert.equal(await page.locator('.pdf-module').count(),2);
assert.deepEqual(errors,[]);
console.log('PASS: Scoreboard, QR Code, Embed and PDF, local file drop and board restore');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});