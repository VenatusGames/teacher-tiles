const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.setDefaultTimeout(8000);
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
    const root=document.querySelector('#portal-impact');
    document.body.replaceChildren(root);document.body.style.overflow='auto';root.hidden=false;
    const {createImpact}=await import('/sandbox/impact.js');
    createImpact(root,()=>{})({asOf:Date.parse('2026-12-11T17:00Z'),impact:{
      '2026-12-07':{surveys:2,minutes:90,sets:5,completed:12,spins:4,groups:6,boards:2,participants:8,roster:10,panels:1,interactions:17},
      '2026-11-30':{surveys:1,minutes:60,participants:1,roster:10}
    }},false);
  });
  const cards=page.locator('.impact-grid strong');
  assert.deepEqual(await cards.allTextContents(),['1.5 hr','10','2','17','80%','17']);
  await page.screenshot({path:process.env.TEMP+'/impact-portal.png'});
  await page.locator('[data-weeks="4"]').click();assert.equal(await cards.nth(4).textContent(),'45%');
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
      setupImpactSurvey(async(week,minutes)=>{
        window.submitted=minutes;TeacherTilesAccount.state.impactSurveyWeek=week;
        window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:TeacherTilesAccount.state}));
        return {earned:25};
      });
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
  await page.locator('.impact-question [type=submit]').click();
  assert.equal(await page.evaluate(()=>window.submitted),0);
  assert.equal(await page.locator('.impact-invite:disabled').count(),3);
  const batch=await page.evaluate(async()=>{
    const q=await import('/account/tile-usage-queue.js');
    await q.recordImpact('teacher','sets');
    await q.recordImpact('teacher','boards','old',Date.now()-86400000);
    await q.recordImpact('teacher','boards','old',Date.now()-86400000);
    return q.pendingPlacements('teacher');
  });
  assert.deepEqual(Object.values(batch.impact)[0],{sets:1,boards:1});
  console.log('PASS: Impact ranges, responsive pricing, checkout selector, shared survey and action batching');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
