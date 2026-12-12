const {chromium}=require(process.env.PLAYWRIGHT_MODULE),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.hostname!=='tiles.test')return route.abort();
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head>'+[...html.matchAll(/<link [^>]*rel="stylesheet"[^>]*>/g)].map(m=>m[0]).join('')+'</head><body></body></html>'});
  const f=path.join(root,url.pathname);
  return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.abort();
 });
 await page.goto('https://tiles.test/');
 await page.evaluate(async html=>{
  const modal=new DOMParser().parseFromString(html,'text/html').getElementById('settings-modal');
  document.body.append(modal);
  modal.hidden=false;
  modal.removeAttribute('aria-hidden');
  document.getElementById('settings-title').textContent='Support';
  for(const el of modal.querySelectorAll('[data-settings-pane]'))el.hidden=el.dataset.settingsPane!=='bug-reports';
  for(const el of modal.querySelectorAll('[data-settings-tab]'))el.classList.toggle('is-active',el.dataset.settingsTab==='bug-reports');
  const {setupBugReports}=await import('./support/tickets.js'),{createTicketNotifications}=await import('./support/notifications.js');
  const now=Date.now(),day=86400000;
  const items=[['Board template missing','Boards & templates','complete','I can’t find a template I saved earlier this week.'],['Class timer sound','Tiles & tools','new','My timer finishes without playing the bell.'],['Restoring a purchase','Purchases & coins','in-progress','Can you help me find my planner skin?']].map(([title,category,status,description],i)=>({id:String(i+1).repeat(64),title,category,status,description,createdAt:now-day*(5-i),updatedAt:now-day*(2-i),revision:2}));
  window.calls=[];
  const call=async (name,d)=>{
   calls.push({name,...d});
   if(d.action==='notifications')return {items:[{...items[2],at:now,message:'Can you confirm which planner skin you purchased?'}]};
   if(d.action==='acknowledge')return {ok:true};
   if(d.action==='detail')return {report:items.find(x=>x.id===d.id),events:[{at:now,role:'developer',message:'Can you confirm which planner skin you purchased?',statusChanged:true,status:'in-progress',fromStatus:'new'}]};
   if(d.action==='reply'){const r=items.find(x=>x.id===d.id);r.revision++;r.status='new';r.updatedAt=Date.now();return {status:r.status,revision:r.revision};}
   if(name==='submitBugReport')return {id:'a'.repeat(64),submitted:true};
   if(window.deferList)await new Promise(resolve=>window.finishList=resolve);
   if(d.cursor)return {items:structuredClone(items.slice(2)),cursor:null};
   return {items:structuredClone(items.slice(0,2)),cursor:items[1].id};
  };
  const inbox=createTicketNotifications(call,()=>1,()=>ui.syncInbox(),r=>ui.updateReport(r));
  const ui=setupBugReports(call,inbox);
  window.resetDesk=()=>{ui.reset();inbox.reset()};
  await inbox.refresh();
 },html);
 const tickets=page.locator('.desk-ticket');
 const search=page.getByRole('searchbox',{name:'Search tickets'});
 const list=page.locator('[data-support-tab=tickets]');
 const countCalls=action=>page.evaluate(action=>calls.filter(d=>d.name==='mySupportTickets'&&d.action===action).length,action);
 assert.equal(await countCalls(),0);
 await list.click();
 await tickets.nth(2).waitFor();
 assert.equal(await countCalls(),1);
 assert.match(await tickets.first().innerText(),/Restoring a purchase/);
 await page.locator('[data-filter=complete]').click();
 assert.equal(await tickets.count(),1);
 assert.equal(await tickets.locator('.ticket-status-badge').textContent(),'Closed');
 await search.fill('missing');
 assert.equal(await tickets.count(),1);
 await search.fill('#22222222');
 await page.getByText('No Matching Tickets').waitFor();
 await page.locator('[data-filter=all]').click();
 assert.equal(await tickets.count(),1);
 assert.match(await tickets.first().innerText(),/Class timer sound/);
 await search.clear();
 assert.equal(await countCalls(),1);
 await tickets.first().click();
 await page.locator('#support-unread').waitFor({state:'hidden'});
 assert.equal(await countCalls('acknowledge'),1);
 await page.getByLabel('Ticket reply').fill('It was the snowflake planner.');
 await page.getByRole('button',{name:'Send Reply'}).click();
 await page.locator('.ticket-thread-meta [data-status=new]').waitFor();
 await page.locator('.ticket-thread-close').click();
 assert.equal(await countCalls('reply'),1);
 assert.equal(await countCalls('acknowledge'),1);
 assert.equal(await tickets.count(),3);
 await page.locator('#desk-more').click();
 await page.locator('#desk-more').waitFor({state:'hidden'});
 assert.equal(await tickets.count(),3);
 assert.equal(await countCalls(),2);
 await page.locator('[data-support-tab=new]').click();
 const category=page.getByLabel('Category',{exact:true});
 assert.equal(await category.evaluate(el=>el.validity.valueMissing),true);
 if(await page.evaluate(()=>CSS.supports('appearance','base-select'))){
  await category.click();
  await category.locator('option[value="Tiles & tools"]').click();
  assert.equal(await category.inputValue(),'Tiles & tools');
  await category.click();
  await page.keyboard.press('Escape');
  assert.equal(await category.inputValue(),'Tiles & tools');
 }
 await category.selectOption('Other');
 await page.getByLabel('Title',{exact:true}).fill('Test new ticket');
 await page.getByLabel('What happened?').fill('A test message to the support team.');
 await page.getByRole('button',{name:'Submit Ticket'}).click();
 await page.getByRole('button',{name:'View #AAAAAAAA'}).waitFor();
 await list.click();
 assert.equal(await tickets.count(),4);
 assert.equal(await countCalls(),2);
 for(const width of [390,1280,1920]){
  await page.setViewportSize({width,height:780});
  assert(await page.locator('.support-desk').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 await page.evaluate(()=>window.deferList=true);
 await page.locator('#desk-refresh').click();
 await page.waitForFunction(()=>!!window.finishList);
 await page.evaluate(()=>{resetDesk();finishList()});
 assert.equal(await tickets.count(),0);
 assert(await page.locator('#support-new-ticket').isVisible());
 assert.deepEqual(errors,[]);
 console.log('PASS: Support inbox, local filters, notification reads, replies, paging, submission, menu widths and account reset');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
