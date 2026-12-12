const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1450,height:1000}});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname!=='tiles.test')return route.abort();
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:
        fs.readFileSync('sandbox/portal.html','utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')});
      const file=path.join(process.cwd(),url.pathname);
      return fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.abort();
    });
    await page.goto('https://tiles.test/');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.setFixedTime(new Date('2026-12-11T16:00:00Z'));
    await page.evaluate(async()=>{
      document.getElementById('portal-access-screen').hidden=true;
      const shell=document.querySelector('.portal-shell');
      shell.hidden=shell.inert=false;
      document.getElementById('portal-home').hidden=false;
      const {createInsights}=await import('/sandbox/insights.js');
      window.requests=[];
      window.insights=createInsights(async(name,input)=>{
        if(name==='getDeveloperInsights')return {data:{asOf:Date.now()}};
        if(name!=='getDeveloperRevenue')throw Error(name);
        requests.push(input);
        if(window.fail)throw Error('Stripe failure');
        if(window.waiting)return new Promise(resolve=>window.resolveReport=resolve);
        const days={};
        [1,0,7,2,5,0,9,3,5,8,6].forEach((payments,index)=>{
          const day='2026-12-'+String(index+1).padStart(2,'0');
          if(day<input.from&&input.from!=='all'||day>input.through)return;
          const gross=payments*299,fees=payments*-39,refunds=index===3?-1495:0;
          days[day]={payments,gross,fees,refunds,disputes:0,net:gross+fees+refunds};
        });
        return {data:{live:!!window.live,asOf:Date.now(),currencies:{
          usd:{available:15209,pending:1452,days},eur:{available:832,pending:0,days:{}}
        }}};
      });
      await insights.load();
    });
    const pageRoot=page.locator('#portal-revenue');
    const tab=id=>page.locator('.insight-jumps [aria-controls='+id+']');
    const amount=key=>pageRoot.locator('[data-metric='+key+'] strong').innerText();
    const count=()=>page.evaluate(()=>requests.length);
    assert.equal(await count(),0);
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await pageRoot.locator('.revenue-cards').waitFor();
    assert(await page.locator('#portal-impact').isVisible());
    assert(await page.locator('#developer-insights').isVisible());
    assert(await pageRoot.evaluate(el=>el.getBoundingClientRect().top>=document.getElementById('portal-impact').getBoundingClientRect().bottom));
    await tab('portal-revenue').click();
    await page.locator('.insight-jumps [aria-controls=portal-revenue][aria-current=location]').waitFor();
    assert.equal(await amount('net'),'$104.65');
    assert.equal(await amount('gross'),'$137.54');
    assert.equal(await amount('refunds'),'-$14.95');
    assert.match(await pageRoot.innerText(),/Test Mode/);
    assert.equal(await pageRoot.locator('.revenue-column').count(),11);
    await pageRoot.locator('.revenue-column').nth(3).hover();
    assert.match(await pageRoot.locator('output').innerText(),/-\$9\.75/);
    await pageRoot.screenshot({path:path.join(process.env.TEMP,'tt-revenue.png')});
    await pageRoot.locator('[data-metric=fees]').click();
    assert.match(await pageRoot.locator('.revenue-chart h3').innerText(),/Fees/);
    await pageRoot.locator('select').selectOption('eur');
    assert.equal(await amount('net'),'€0.00');
    await pageRoot.locator('select').selectOption('usd');
    await tab('developer-insights').click();
    assert(await pageRoot.isVisible());
    await tab('portal-revenue').click();
    assert.equal(await count(),1);
    for(const range of ['day','week','year','all','month']){
      await pageRoot.locator('[data-range='+range+']').click();
      await pageRoot.locator('.revenue-chart').waitFor();
    }
    assert.equal(await count(),5);
    await pageRoot.getByLabel('Previous period').click();
    assert.equal(await amount('net'),'$0.00');
    await pageRoot.getByLabel('Next period').click();
    await page.evaluate(()=>window.live=true);
    await pageRoot.getByRole('button',{name:'Refresh Revenue'}).click();
    assert.match(await pageRoot.innerText(),/Stripe · Live/);
    await page.setViewportSize({width:390,height:880});
    await page.evaluate(()=>document.documentElement.dataset.portalTheme='dark');
    await pageRoot.screenshot({path:path.join(process.env.TEMP,'tt-revenue-mobile.png')});
    assert(await pageRoot.evaluate(root=>root.scrollWidth<=root.clientWidth+1));
    await page.evaluate(()=>window.fail=true);
    await pageRoot.getByRole('button',{name:'Refresh Revenue'}).click();
    assert.match(await pageRoot.innerText(),/unavailable/);
    assert.equal(await pageRoot.locator('.revenue-cards').count(),0);
    await page.evaluate(()=>{window.fail=false;window.waiting=true;});
    await pageRoot.getByRole('button',{name:'Refresh Revenue'}).click();
    await page.evaluate(()=>{insights.reset();resolveReport({data:{live:true,currencies:{}}});});
    assert(await pageRoot.isHidden());
    assert.equal(await pageRoot.locator('.revenue-cards').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS: revenue totals, mode, dates, currencies, negative bars, mobile, retries, cache and sign-out.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
