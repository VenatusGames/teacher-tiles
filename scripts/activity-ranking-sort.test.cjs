const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/Jack/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1000,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),file=path.join(process.cwd(),decodeURIComponent(u.pathname));if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:'<div id="developer-insights"><section id="rankings" class="overview-panel" style="width:380px;margin:24px"></section></div>'});return u.hostname==='tiles.test'&&fs.existsSync(file)&&fs.statSync(file).isFile()?r.fulfill({path:file}):r.abort()});
 await page.goto('https://tiles.test/fixture');
 for(const file of ['sandbox/portal.css','sandbox/portal-theme.css','sandbox/overview.css'])await page.addStyleTag({path:file});
 await page.evaluate(async()=>{
  const {createRankings}=await import('/sandbox/overview-rankings.js');window.calls=[];window.fail=false;
  const now=Date.now(),user=(id,activeMs,days,lastSeen)=>({id,name:id,email:id+'@example.com',activeMs,days,lastSeen});
  window.total=[user('Lifetime Leader',100*3600000,100,now-90*86400000),user('Regular Teacher',30*3600000,30,now)];window.regular=[total[1],total[0]];
  window.ranking=createRankings(document.querySelector('#rankings'),async sort=>{calls.push(sort);if(window.fail)throw Error('offline');return sort==='regular'?regular:total;});
  window.snapshot={active:total,newest:[],tiles:[]};ranking.render(snapshot,false,true);
 });
 const group=page.locator('.overview-rank-group').first(),dialog=page.getByRole('dialog',{name:'Top 50 Most Active Users'});
 assert.equal(await group.locator('.user-info strong').first().textContent(),'Lifetime Leader');assert.equal(await page.evaluate(()=>calls.length),0);
 await group.getByRole('button',{name:'Regular Activity',exact:true}).click();await page.waitForFunction(()=>calls.length===1);await page.waitForTimeout(50);
 assert.equal(await group.locator('.user-info strong').first().textContent(),'Regular Teacher');assert.equal(await group.getByText('Loading Most Active Users…',{exact:true}).count(),0);
 await group.getByRole('button',{name:'View Top 50'}).click();assert.equal(await dialog.locator('.user-info strong').first().textContent(),'Regular Teacher');assert.equal(await page.evaluate(()=>calls.length),1);
 assert.equal(await dialog.getByRole('button',{name:'Regular Activity',exact:true}).getAttribute('aria-pressed'),'true');
 await dialog.getByRole('button',{name:'Total Activity',exact:true}).click();await page.waitForFunction(()=>calls.length===2);await page.waitForTimeout(50);
 assert.equal(await dialog.locator('.user-info strong').first().textContent(),'Lifetime Leader');
 await dialog.getByRole('button',{name:'Regular Activity',exact:true}).click();assert.equal(await page.evaluate(()=>calls.length),2,'cached sorts do not refetch');
 await page.screenshot({path:process.env.TEMP+'/activity-ranking-sort.png'});
 await dialog.getByRole('button',{name:'Close Top 50 Most Active Users'}).click();
 await page.evaluate(()=>{window.fail=true;ranking.render({...snapshot},false,true)});await page.waitForTimeout(100);assert(await group.getByRole('button',{name:'Try Again',exact:true}).isVisible());
 await page.evaluate(()=>{window.fail=false});await group.getByRole('button',{name:'Try Again',exact:true}).click();await page.waitForTimeout(100);assert.equal(await group.locator('.user-info strong').first().textContent(),'Regular Teacher');
 // A refresh invalidates pending requests; a late response cannot restore old users.
 await page.evaluate(async()=>{
  const {createRankings}=await import('/sandbox/overview-rankings.js');const panel=document.createElement('section');panel.id='race';document.body.append(panel);
  window.race=createRankings(panel,()=>new Promise(resolve=>window.finish=resolve));race.render(snapshot,false,true);
 });
 const race=page.locator('#race');await race.getByRole('button',{name:'Regular Activity',exact:true}).first().click();await page.waitForFunction(()=>typeof finish==='function');
 await page.evaluate(()=>{race.render(null,false,false);finish(regular)});await page.waitForTimeout(50);assert.equal(await race.locator('.user-card').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS: total/regular ordering, shared Top 50 controls, cached switching, retry, and stale response protection.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
