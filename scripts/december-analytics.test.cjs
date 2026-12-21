const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1450,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=path.join(process.cwd(),decodeURIComponent(u.pathname));if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:'<div id="workspace"><section class="module" data-type="clock"></section><section class="module" data-type="clock"></section><section class="module" data-type="christmastimer"><button class="halloween-locked">Locked</button></section><section class="module" data-type="timer" hidden></section></div><button id="insights-refresh">Refresh Insights</button><div id="developer-insights"></div>'});return u.hostname==='tiles.test'&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()});
 await page.goto('https://tiles.test/fixture');await page.clock.install();
 await page.evaluate(async()=>{window.calls=[];const {startSiteActivity}=await import('/account/site-activity.js');window.stopActivity=startSiteActivity(()=>({uid:'teacher'}),async(name,data)=>{calls.push({name,data});return {data:{profileAck:data.profilePlacements?.id,placementAck:true,nextPlacementAt:Date.now()+3600000}}});});
 await page.waitForFunction(()=>calls.length===1);
 assert.deepEqual(await page.evaluate(()=>Object.values(calls[0].data.placements.days)[0]),['clock'],'restored tiles count without Add Tile events');
 await page.clock.runFor(30000);assert.equal(await page.evaluate(()=>calls.length),1,'no additional heartbeat');
 await page.clock.runFor(270000);await page.waitForFunction(()=>calls.length===2);
 assert.deepEqual(await page.evaluate(()=>calls[1].data),{},'usage batches remain hourly');
 await page.evaluate(()=>stopActivity());
 const queued=await page.evaluate(async()=>{const q=await import('/account/tile-usage-queue.js');await q.sampleBoard('retry',['timer','timer'],Date.now());const a=await q.pendingPlacements('retry');await q.sampleBoard('retry',['timer'],Date.now()+300000);const b=await q.pendingPlacements('retry');await q.finishPlacementBatch('retry',a.id,{placementAck:true});const c=await q.pendingPlacements('retry');return {a,b,c}});
 assert.equal(queued.a.id,queued.b.id);assert.deepEqual(Object.values(queued.a.days)[0],['timer']);assert.equal(queued.a.kind,'board-user-days');assert.deepEqual(Object.values(queued.c.days)[0],['timer']);
 await page.clock.resume();
 await page.addStyleTag({path:'sandbox/portal.css'});await page.addStyleTag({path:'sandbox/portal-theme.css'});await page.addStyleTag({path:'sandbox/overview.css'});
 await page.evaluate(async()=>{document.querySelector('#workspace').remove();const {createInsights}=await import('/sandbox/insights.js');window.insightCalls=0;const now=Date.now();window.insights=createInsights(async()=>{insightCalls++;return {data:{asOf:now,contentAsOf:now,totalBoards:42,totalPlanners:9,totalPresentations:7,subscriptionStatsVersion:2,paidSubscribers:4,trialSubscribers:2,orgSubscribers:5,total:80,online:8,active24Hours:17,rankings:{active:[],newest:[],tiles:[]},history:[{at:now-3600000,contentAsOf:now-3600000,totalBoards:40,totalPlanners:8,totalPresentations:6,online:6,paidSubscribers:4,trialSubscribers:1,orgSubscribers:5},{at:now,contentAsOf:now,totalBoards:42,totalPlanners:9,totalPresentations:7,online:8,paidSubscribers:4,trialSubscribers:2,orgSubscribers:5}]}}});await insights.load();});
 assert.equal(await page.locator('.overview-content .overview-type strong').allTextContents().then(x=>x.join(',')),'42,9,7');
 assert.equal(await page.locator('.overview-charts>article').last().getAttribute('aria-label'),'Saved Content');
 for(const type of ['boards','planners','presentations']){await page.locator('[data-control="contentType"][data-value="'+type+'"]').click();assert.equal(await page.locator('.overview-content .overview-plot svg').count(),1);}
 await page.locator('[data-control="contentStyle"][data-value="bar"]').click();assert.equal(await page.evaluate(()=>insightCalls),1,'all chart tabs use the same response');
 await page.screenshot({path:process.env.TEMP+'/dev-analytics-content.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('PASS: existing board usage, unchanged heartbeat cadence, immutable retries, and cached content chart tabs.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

