const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.hostname!=='tiles.test'||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill(f.endsWith('index.html')?{contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')}:{path:f})});page.setDefaultTimeout(5000);await page.goto('http://tiles.test/');await page.evaluate(()=>{document.getElementById('profile-modal').hidden=true;window.drawTile=createModule('draw',BOARD_WIDTH/2,BOARD_HEIGHT/2);const p=screenToBoard(100,100);drawTile.style.left=p.x+'px';drawTile.style.top=p.y+'px';bringToFront(drawTile);});await page.addStyleTag({content:'.draw-rebuilt summary,.draw-rebuilt summary *{cursor:auto!important}'});const tile=page.locator('.draw-rebuilt'),custom=tile.locator('.draw-custom-colors'),settings=tile.locator('.draw-settings-drawer');await page.waitForTimeout(550);const initial=await tile.boundingBox();assert(initial.width<=340&&initial.height<=280,'compact default');assert.equal(await tile.locator('[data-draw-tool]').count(),9,'all nine tools remain available');await tile.screenshot({path:path.join(process.env.TEMP,'draw-palette-compact.png')});
const rack=tile.locator('.draw-pen-rack');
const reveal=async()=>{
 await rack.hover();
 await tile.locator('.draw-history').waitFor({state:'visible',timeout:2500});
};
const checkFolded=async()=>{
 await tile.locator('.draw-history').waitFor({state:'hidden',timeout:2500});
 await page.waitForTimeout(300);
 assert(await rack.isVisible());
 assert(await tile.evaluate(m=>{
   const r=m.getBoundingClientRect();
   return !m.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-36));
 }),'folded controls release the canvas');
};
await checkFolded();
const penBounds=await rack.boundingBox();
await reveal();
assert.deepEqual(await rack.boundingBox(),penBounds,'pens stay under the pointer');
const corner=await tile.locator('[data-resize=br]').boundingBox();await page.mouse.move(corner.x+corner.width/2,corner.y+corner.height/2);await page.mouse.down();await page.mouse.move(corner.x-80,corner.y-60,{steps:8});await page.mouse.up();await page.waitForTimeout(180);assert((await tile.boundingBox()).width<initial.width-15,'corner resize makes the palette narrower');assert(await tile.locator('.draw-palette').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'resized palette fits horizontally');
const original=await tile.boundingBox();const colors=tile.locator('.draw-colors-drawer');await colors.locator(':scope>summary').click();
await page.mouse.move(800,300);
await page.waitForTimeout(320);
assert(await tile.locator('.draw-history').isVisible(),'stays open while using color flyout');
await custom.locator('summary svg').click();assert(await custom.evaluate(e=>e.open));assert(await custom.locator('input[type=color]').isVisible());await custom.locator('input[type=color]').fill('#123abc');await page.screenshot({path:path.join(process.env.TEMP,'draw-palette-colors.png')});await settings.locator('summary').click();assert(await settings.evaluate(e=>e.open));await page.waitForTimeout(50);assert(!(await custom.evaluate(e=>e.open)),'only one drawer open');assert(await settings.locator('.draw-options').isVisible());await settings.locator('summary').click();assert(!(await settings.evaluate(e=>e.open)),'click toggles closed');await colors.locator(':scope>summary').click();await custom.locator('summary').focus();await page.keyboard.press('Space');assert(await custom.evaluate(e=>e.open),'keyboard opens');await page.keyboard.press('Enter');assert(!(await custom.evaluate(e=>e.open)),'keyboard closes');await colors.locator(':scope>summary').click();const after=await tile.boundingBox();assert(Math.abs(after.x-original.x)<1&&Math.abs(after.y-original.y)<1,'disclosures never drag tile');
await tile.locator('[data-draw-tool=brush]').click();await page.mouse.move(800,300);await page.mouse.down();await page.mouse.move(920,380,{steps:12});await page.mouse.up();assert.equal(await tile.evaluate(e=>e._boardGetState().actions.length),1,'drawing still works');
await checkFolded();
await reveal();
await tile.locator('[data-draw-tool=select]').click();await page.mouse.click(860,340);await reveal();assert(await tile.locator('.draw-selection-tools').isVisible());
for(const width of [320,280,450]){await tile.evaluate((e,w)=>{e.style.width=w+'px';e.style.height='100px'},width);await page.waitForTimeout(150);assert(await tile.locator('.draw-palette').evaluate(e=>e.scrollHeight<=e.clientHeight+1&&getComputedStyle(e).overflowY==='visible'),'no scrolling with active notice, recent colors and selection at '+width);assert(await tile.evaluate(e=>{const t=e.getBoundingClientRect(),f=e.querySelector('footer').getBoundingClientRect();return f.bottom<t.bottom-20}),'footer stays inside tile');}
await tile.evaluate(e=>{e.style.width='280px';e.style.height='220px'});await settings.locator('summary').click();await page.waitForTimeout(150);await tile.screenshot({path:path.join(process.env.TEMP,'draw-palette-compact-settings.png')});
const saved=await page.evaluate(()=>TeacherTilesBoard.capture());await page.evaluate(s=>TeacherTilesBoard.load(s),saved);await page.waitForTimeout(150);assert.equal(await page.locator('.draw-rebuilt').evaluate(e=>e._boardGetState().actions.length),1,'saved drawing survives reload');assert.deepEqual(errors,[]);console.log('PASS mouse/SVG and keyboard disclosures, no accidental dragging, compact default, content-fit sizing without scrolling, drawing/selection and save/reload.');
// Exercise individual pens and restyling in the real board, including undo after restore.
await page.evaluate(()=>{
  clearTeacherTilesBoard();
  Object.assign(boardCamera,{x:0,y:0,scale:1});applyBoardCamera();
  const m=createModule('draw',300,100);
  m.style.left='55px';m.style.top='65px';bringToFront(m);
});
const pen=async id=>tile.locator('[data-pen="'+id+'"]').click()
const swatch=async hex=>tile.locator('.draw-quick [data-ink="'+hex+'"]').click()
const state=()=>tile.evaluate(t=>t._boardGetState())
const line=async y=>{
 await page.mouse.move(710,y)
 await page.mouse.down()
 await page.mouse.move(980,y+70,{steps:12})
 await page.mouse.up()
}
await pen('fine')
await swatch('#2774ed')
await tile.locator('.draw-size').fill('11')
await line(130)
await pen('marker')
await swatch('#ff9140')
await line(240)
await pen('fine')
assert.equal((await state()).size,'11')
assert.equal((await state()).color,'#2774ed')
await tile.locator('[data-draw-tool=select]').click()
await page.mouse.click(845,165)
await reveal()
await tile.locator('.draw-selection-tools').waitFor()
await swatch('#1eb584')
await tile.locator('.draw-size').fill('18')
assert.equal((await state()).actions.at(-1).s.z,18)
assert.equal((await state()).actions.at(-1).s.c,'#1eb584')
await tile.locator('.draw-undo').click()
assert.equal((await state()).actions.at(-1).s.z,11)
// Undo clears the selection row, leaving the cursor below the resized palette.
await reveal()
await tile.locator('.draw-redo').click()
assert.equal((await state()).actions.at(-1).s.z,18)
await tile.locator('[data-draw-tool=rectangle]').click()
await tile.locator('.draw-settings-drawer>summary').click()
await tile.locator('.draw-fill').check()
await page.keyboard.press('Escape')
await line(350)
assert.equal((await state()).actions.at(-1).f,true)
await pen('highlighter')
await line(480)
await checkFolded()
await reveal()
await tile.locator('.draw-mode').click()
assert(!await page.locator('.board-drawing-canvas').evaluate(c=>c.classList.contains('is-active')))
const snap=await page.evaluate(()=>TeacherTilesBoard.capture())
await page.evaluate(s=>TeacherTilesBoard.load(s),snap)
await pen('fine')
assert.equal((await state()).color,'#2774ed')
assert.equal((await state()).size,'11')
await pen('marker')
assert.equal((await state()).color,'#ff9140')
await tile.locator('.draw-clear').click()
assert.equal((await state()).actions.at(-1).t,'c')
await tile.locator('.draw-undo').click()
assert.equal((await state()).actions.at(-1).k,'highlighter')
await tile.evaluate(t=>{t.style.left='1090px';t.style.top='680px'})
await reveal()
await tile.locator('.draw-colors-drawer>summary').click()
await tile.locator('.draw-custom-colors>summary').click()
await page.waitForTimeout(400)
const box=await tile.locator('.draw-color-section').boundingBox()
assert(box.x>0&&box.y>0&&box.x+box.width<1440&&box.y+box.height<1000)
assert.deepEqual(errors,[]);
console.log('PASS individual inks, selection styling, history, fill, restore and edge positioning.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
