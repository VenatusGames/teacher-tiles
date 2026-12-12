const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1000,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=path.join(process.cwd(),decodeURIComponent(u.pathname));if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:'<div id="developer-insights"><section id="rankings" class="overview-panel" style="width:400px;margin:24px"></section></div>'});return u.hostname==='tiles.test'&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()});
 await page.goto('https://tiles.test/fixture');
 // Historical menu counts import once across tabs. An interrupted send must
 // preserve its ID on reload, keeping subsequent additions separate.
 await page.evaluate(async()=>{
  const q=await import('/account/tile-usage-queue.js');
  localStorage.setItem('teacherTiles.placements.v1.teacher',JSON.stringify({clock:{count:99},date:{count:1}}));
  await Promise.all([q.importMenuHistory('teacher'),q.importMenuHistory('teacher')]);
  const batch=await q.pendingProfilePlacements('teacher');
  sessionStorage.setItem('firstProfileBatch',JSON.stringify(batch));
  await q.recordProfilePlacement('teacher',2,1);
 });
 await page.reload();
 const saved=await page.evaluate(async()=>{
  const q=await import('/account/tile-usage-queue.js');
  await q.importMenuHistory('teacher');
  const retry=await q.pendingProfilePlacements('teacher');
  await q.finishProfilePlacements('teacher',retry.id);
  const next=await q.pendingProfilePlacements('teacher');
  await q.finishProfilePlacements('teacher',retry.id);
  return {first:JSON.parse(sessionStorage.firstProfileBatch),retry,next,again:await q.pendingProfilePlacements('teacher'),other:await q.pendingProfilePlacements('other')};
 });
 assert.deepEqual(saved.first,saved.retry);
 assert.equal(saved.first.tiles,100);
 assert.equal(saved.first.initial,true);
 assert.deepEqual(saved.next,saved.again);
 assert.deepEqual([saved.next.tiles,saved.next.stickers],[2,1]);
 assert.equal(saved.other,undefined);
 const result=await page.evaluate(async()=>{
  const q=await import('/account/tile-usage-queue.js');const at=Date.parse('2026-12-03T04:55:00Z');
  await Promise.all([q.sampleBoard('a',['clock','clock','timer'],at),q.sampleBoard('a',['clock'],at)]);
  const first=await q.pendingPlacements('a');await q.sampleBoard('a',['clock','clock'],at+600000);const retry=await q.pendingPlacements('a');
  await q.finishPlacementBatch('a',first.id,{placementAck:true,nextPlacementAt:0});const second=await q.pendingPlacements('a');return {first,retry,second};
 });
 assert.deepEqual(result.first.days,{'2026-12-02':['clock','timer']});assert.deepEqual(result.second.days,{'2026-12-03':['clock']});assert.equal(result.first.id,result.retry.id);
 for(const file of ['sandbox/portal.css','sandbox/portal-theme.css','sandbox/overview.css'])await page.addStyleTag({path:file});
 await page.evaluate(async()=>{const {createRankings}=await import('/sandbox/overview-rankings.js');window.rank=createRankings(document.querySelector('#rankings'),async()=>[]);rank.render({active:[],newest:[],tileMetric:'user-days',tiles:[{id:'christmastimer',count:14,recentCount:14}]},false,true)});
 assert.equal(await page.locator('.overview-rank-group .overview-tile-usage').textContent(),'14 user-days in last 7 days');
 await page.getByRole('button',{name:'View Top 20'}).click();const dialog=page.getByRole('dialog',{name:'Top 20 Most Used Tiles'});assert(await dialog.getByText(/Each account counts once per tile per day/).isVisible());
 await page.screenshot({path:process.env.TEMP+'/tile-user-days.png'});await dialog.getByRole('button',{name:'Close Top 20 Most Used Tiles'}).click();
 await page.evaluate(()=>rank.render({active:[],newest:[],tiles:[{id:'christmastimer',count:88,recentCount:88}]},false,true));
 assert.equal(await page.locator('.overview-rank-group .overview-tile-usage').textContent(),'88 board observations in last 7 days','old backend counts cannot masquerade as user-days');
 assert.deepEqual(errors,[]);console.log('PASS: duplicate/cross-tab collapse, Eastern midnight, immutable retries, user-day labels and legacy metric separation.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
