const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(30000);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname!=='tiles.test')return r.abort();
    if(u.pathname==='/firebase-auth.js')return r.fulfill({contentType:'text/javascript',body:'export {}'});
    if(u.pathname==='/portal')return r.fulfill({contentType:'text/html',body:fs.readFileSync('sandbox/portal.html','utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')});
    const f=path.join(process.cwd(),u.pathname==='/'?'index.html':u.pathname);
    return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort();
  });
  await page.goto('https://tiles.test/portal',{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{
    document.querySelector('#portal-access-screen').hidden=true;
    const shell=document.querySelector('.portal-shell');
    shell.hidden=shell.inert=false;
    document.querySelector('#portal-home').hidden=false;
    await import('/sandbox/portal-sidebar.js');
    const {createInsights}=await import('/sandbox/insights.js');
    window.insightReads=0;
    const insights=createInsights(async name=>{
      if(name==='getDeveloperRevenue')return {data:{asOf:Date.now(),live:false,currencies:{}}};
      window.insightReads++;
      const asOf=Date.parse('2026-12-11T17:00Z');
      const history=[0,1,2,3,4,5,6,7,8,9,10,11,12,42,75,380].reverse().map((days,i)=>({
        at:asOf-days*86400000,online:i,paidSubscribers:i,trialSubscribers:1,orgSubscribers:2,
        contentAsOf:asOf-days*86400000,totalBoards:i,totalPlanners:3,totalPresentations:4
      }));
      return {data:{asOf,history,subscriptionStatsVersion:2,
      registrations:{'2026-11-05':6,'2026-12-10':2,'2026-12-11':4},
      dailyOnline:[{day:'2026-12-10',users:15},{day:'2026-12-11',users:3,partial:true}],
      impactDays:{'2026-12-11':{sets:5,completed:12},'2026-12-09':{activeDays:5,dayReports:2,more:1,less:1,unsure:2,surveys:2,minutes:90,spins:4,groups:6,boards:2,participants:8,roster:10,panels:1,interactions:17}},
      legacyImpact:{'2026-11-30':{surveys:1,minutes:60,participants:1,roster:10}},
      classroomDays:{
      '2026-12-11':{pbis:8,quietSeconds:120,timerSeconds:180,ambientSeconds:60,activitySeconds:300},
      '2026-12-07':{pbis:6},'2026-12-01':{pbis:5},'2026-11-30':{pbis:2}
    },classroomYears:{2026:{pbis:21},2025:{pbis:8}},impact:{
      '2026-12-07':{activeDays:5,dayReports:2,more:1,less:1,unsure:2,surveys:2,minutes:90,sets:5,completed:12,spins:4,groups:6,boards:2,participants:8,roster:10,panels:1,interactions:17},
      '2026-11-30':{surveys:1,minutes:60,participants:1,roster:10}
      }}};
    });
    await insights.load();
  });
  assert.equal(await page.locator('[data-portal-view=impact]').count(),0);
  assert(await page.locator('.insight-jumps [aria-controls=portal-revenue]').isEnabled());
  assert(await page.locator('#portal-revenue').isVisible());
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const id of ['portal-impact','developer-insights','portal-impact']){
    const jump=page.locator('.insight-jumps [aria-controls="'+id+'"]');
    await jump.click();
    await page.locator('.insight-jumps [aria-controls="'+id+'"][aria-current=location]').waitFor();
    assert(await page.evaluate(id=>document.getElementById(id).getBoundingClientRect().top>=document.querySelector('.insight-jumps').getBoundingClientRect().bottom,id));
  }
  assert.equal(await page.evaluate(()=>window.insightReads),1);
  const sidebar=page.locator('#portal-sidebar');
  const toggle=page.locator('#portal-sidebar-toggle');
  await toggle.click();
  assert(await sidebar.isHidden());
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await page.evaluate(()=>localStorage.getItem('teacherTilesPortalSidebarCollapsed')),'true');
  await toggle.click();
  assert(await sidebar.isVisible());
  const subscriptions=page.locator('.overview-memberships > .overview-segments');
  assert.deepEqual(await subscriptions.locator('button').allTextContents(),['Paid · 15','Trials · 1','Organization Seats · 2']);
  for(const [value,label] of [['trial','Trials'],['org','Organization Seats'],['paid','Paid']]){
    const tab=subscriptions.locator('[data-value='+value+']');
    await tab.click();
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    await page.locator('.overview-memberships .overview-plot svg[aria-label="'+label+'"]').waitFor();
  }
  assert.equal(await page.evaluate(()=>window.insightReads),1);
  for(const chart of ['activity','memberships','content']){
    const panel=page.locator('.overview-'+chart);
    for(const range of ['day','week','month','year','all']){
      await panel.locator('[data-range='+range+']').click();
      assert(await panel.locator('svg.overview-chart,.overview-plot svg').count());
      assert(await panel.getByLabel('Next period').isDisabled());
      if(range==='all')continue;
      await panel.getByLabel('Previous period').click();
      assert(await panel.getByLabel('Next period').isEnabled());
      await panel.getByLabel('Next period').click();
    }
  }
  await page.locator('[data-control=mode][data-value=accounts]').click();
  await page.locator('.overview-activity [data-range=day]').click();
  await page.locator('.overview-activity [aria-label="Previous period"]').click();
  assert.match(await page.getAttribute('.overview-activity .overview-dot','aria-label'),/Total Users .*8 /);
  await page.locator('[data-control=mode][data-value=daily]').click();
  assert.match(await page.getAttribute('.overview-activity .overview-dot','aria-label'),/Daily Users .*15 /);
  assert.equal(await page.evaluate(()=>window.insightReads),1);
  const cards=page.locator('.impact-grid strong');
  assert.deepEqual(await cards.allTextContents(),['1.5 hr','10','2','17','80%','17','2.5 / 7','50%','14','2','5']);
  const points=page.locator('[data-count="pbis"]');
  for(const [range,expected] of [['day',8],['month',19],['year',21],['all',29],['week',14]]){
    await page.locator('.impact-classroom [data-range="'+range+'"]').click();
    assert.equal(await points.textContent(),String(expected));
  }
  await page.locator('.impact-classroom').getByLabel('Previous period').click();
  assert.equal(await points.textContent(),'7');
  await page.locator('.impact-classroom').getByLabel('Next period').click();
  await page.screenshot({path:process.env.TEMP+'/impact-portal.png'});
  const calendar=page.locator('#portal-impact>.impact-calendar');
  await calendar.locator('[data-range=day]').click();
  assert.equal(await cards.nth(5).textContent(),'17');
  assert.equal(await cards.nth(1).textContent(),'0');
  await calendar.getByLabel('Previous period').click();
  await calendar.getByLabel('Previous period').click();
  assert.equal(await cards.nth(1).textContent(),'10');
  await calendar.locator('[data-range=month]').click();
  assert.equal(await cards.nth(4).textContent(),'80%');
  await calendar.locator('[data-range=all]').click();
  assert.equal(await cards.nth(4).textContent(),'45%');
  assert.equal(await page.evaluate(()=>window.insightReads),1);
  await page.setViewportSize({width:390,height:840});
  assert(await page.locator('#portal-impact').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.setViewportSize({width:1280,height:900});
  await page.goto('https://tiles.test/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.TeacherTilesShop?.openMembership);
  await page.evaluate(async()=>{
    document.getElementById('teachertiles-intro')?.remove();
    window.TeacherTilesAccount={state:{signedIn:true,ready:true,coinBalance:5,ownedProductIds:[],userId:'test'},
      createSubscriptionCheckout:async plan=>{window.selected=plan;throw new Error('Mock checkout');}};
    if(!document.querySelector('.impact-question')){
      const {setupImpactSurvey}=await import('/account/impact-survey.js');
      setupImpactSurvey(async(week,minutes,answers)=>{window.answers=answers;
        window.submitted=minutes;TeacherTilesAccount.state.impactSurveyWeek=week;
        window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:TeacherTilesAccount.state}));
        return {earned:25};
      },uid=>uid==="developer");
    }
    window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:TeacherTilesAccount.state}));
    TeacherTilesShop.openMembership();
  });
  await page.locator('#shop-subscribe-preview:focus').waitFor();
  await page.locator('[data-plan="annual"]').click();
  assert.match(await page.locator('#shop-subscribe-preview').textContent(),/25[.]99/);
  await page.locator('#shop-subscribe-preview').click();
  await page.waitForFunction(()=>window.selected==='annual');
  await page.locator('.shop-membership-card').screenshot({path:process.env.TEMP+'/impact-shop.png'});
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-plan="monthly"]').click();
  assert(await page.locator('.shop-membership-card').evaluate(el=>{
    const bounds=el.getBoundingClientRect();
    return [...el.querySelectorAll('button,span,strong,li,p')].every(node=>{
      const rect=node.getBoundingClientRect();
      return rect.width===0 || (rect.left>=bounds.left && rect.right<=bounds.right);
    });
  }));
  await page.locator('[data-shop-page="home"] .impact-invite').click();
  await page.locator('.impact-choices button').first().click();
  await page.locator('.impact-options [name=activeDays][value="0"]').check();
  await page.locator('.impact-options [value=less]').check();
  assert(await page.locator('.impact-question').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.locator('.impact-question [type=submit]').click();
  assert.deepEqual(await page.evaluate(()=>window.answers),{activeDays:0,engagement:'less'});
  assert.equal(await page.evaluate(()=>window.submitted),0);
  assert.equal(await page.locator('.impact-invite:disabled').count(),3);
  await page.clock.install();
  await page.evaluate(()=>{
    window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:{...TeacherTilesAccount.state,userId:'developer'}}));
  });
  const invite=page.locator('[data-shop-page="home"] .impact-invite');
  await invite.click();
  await page.fill('.impact-question input[name=minutes]','59');
  await page.click('.impact-question [type=submit]');
  assert.equal(await page.evaluate(()=>window.submitted),0);
  assert.equal(await page.locator('.impact-invite:disabled').count(),3);
  await page.clock.fastForward(60001);
  assert.equal(await page.locator('.impact-invite:enabled').count(),3);
  await page.clock.resume();
  const classroom=await page.evaluate(async()=>{
    const {quietTracker}=await import('/account/site-activity.js');
    const q=await import('/account/tile-usage-queue.js');
    const updates=[];
    const observe=quietTracker((uid,metric,time)=>updates.push(q.recordClassroom(uid,metric,1,time)));
    const mic={isConnected:true},secondMic={isConnected:true},ambient={isConnected:true},timer={isConnected:true};
    const audio={state:'running'},track={enabled:true,muted:false,readyState:'live'};
    const stream={getAudioTracks:()=>[track]};
    const now=Date.parse('2026-12-11T14:00:00Z');
    for(let ms=0;ms<=60000;ms+=250){
      track.muted=ms>30000;
      for(const tile of [mic,secondMic]) observe('teacher',tile,'microphone',audio,stream,ms<=40000,now+ms);
      observe('teacher',ambient,'ambient',null,null,false,now+ms);
      if(ms<=20000)observe('teacher',timer,'timer',null,null,false,now+ms);
    }
    await Promise.all(updates);
    await q.recordClassroom('teacher','ambientSeconds',1,now+60000);
    await q.recordClassroom('teacher','pbis',6,now);
    const outgoing=await q.pendingPlacements('teacher');
    await q.recordClassroom('teacher','pbis',3,now);
    const retry=await q.pendingPlacements('teacher');
    await q.finishPlacementBatch('teacher',retry.id,{placementAck:true});
    return {same:JSON.stringify(outgoing)===JSON.stringify(retry),counts:outgoing.classroomDays['2026-12-11']};
  });
  assert.deepEqual(classroom,{same:true,counts:{quietSeconds:30,timerSeconds:20,ambientSeconds:60,activitySeconds:60,pbis:6}});
  const batch=await page.evaluate(async()=>{
    const q=await import('/account/tile-usage-queue.js');
    await q.recordImpact('teacher','sets');
    await q.recordImpact('teacher','boards','old',Date.now()-86400000);
    await q.recordImpact('teacher','boards','old',Date.now()-86400000);
    return q.pendingPlacements('teacher');
  });
  assert.deepEqual(batch.classroomDays['2026-12-11'],{pbis:3});
  assert.deepEqual(Object.values(batch.impact)[0],{sets:1,boards:1});
  console.log('PASS: Impact ranges, responsive pricing, checkout selector, shared survey and action batching');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
