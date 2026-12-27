const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.hostname!=='tiles.test'||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill(f.endsWith('index.html')?{contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')}:{path:f})});
 await page.goto('http://tiles.test/');await page.waitForTimeout(4500);
 const menu=page.locator('#context-menu'),reset=menu.locator('.context-menu__reset-size');
 async function open(){await page.evaluate(()=>{document.getElementById('profile-modal').hidden=true;document.getElementById('workspace').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:100,clientY:100}))});await page.waitForTimeout(250)}
 await open();let rect=await menu.boundingBox();assert.equal(rect.width,620);assert.equal(rect.height,620);assert(await reset.isHidden());
 page.setDefaultTimeout(4000);
 const choices=()=>menu.locator('[data-browse]').evaluateAll(buttons=>buttons.map(b=>b.dataset.browse));
 const browse=id=>menu.locator('[data-browse="'+id+'"]').click(),back=()=>menu.locator('.tile-browser-back').click();
 await menu.screenshot({path:path.join(process.env.TEMP,'categories.png')});
 assert.deepEqual(await choices(),['featured','all','favorites','basic','plan','academics','holidays','activities']);
 async function checkLastRow(count){
   const offset=await menu.locator('.tile-browser-grid').evaluate((grid,count)=>{
     const cells=[...grid.children].slice(-count);
     const rect=grid.getBoundingClientRect();
     return (cells[0].getBoundingClientRect().left+cells.at(-1).getBoundingClientRect().right-rect.left-rect.right)/2;
   },count);
   assert(Math.abs(offset)<1,'center incomplete rows');
 }
 await checkLastRow(2);
 assert(await menu.locator('.context-menu__list').evaluate(el=>el.scrollHeight<=el.clientHeight),'home fits without scrolling');
 const card=await menu.locator('[data-browse=basic]').boundingBox();
 assert(Math.abs(card.width/card.height-1.25)<.02);
 const lineup='timer clock date draw windowshare calculator sticky textbubble image richtext visualdirections visualschedule writinglines youtube spinner groupmaker starchart presentation'.split(' ');
 const basicAdditions='pbisconsole prizeboard collections calendar progressbar noise fishtank'.split(' ');
 const temporary=['christmastimer','sleepymonster'];
 lineup.push(...basicAdditions,...temporary);
 const featuredItems=()=>menu.locator('.context-menu__tile-grid [data-module]').evaluateAll(items=>items.map(item=>item.dataset.module));
 await browse('featured');
 assert.deepEqual(await featuredItems(),lineup);
 const presentation=menu.locator('[data-module=presentation]');
 assert.equal(await presentation.getAttribute('data-premium'),'false');
 assert.equal(await presentation.getAttribute('data-featured'),'false');
 assert.equal(await presentation.locator('.holiday-subscriber-crown').count(),0);
 assert.equal(await presentation.locator('.context-menu__connect-badge').count(),1);
 assert.equal(await menu.locator('.context-menu__featured-divider').innerText(),'Featured Free Tiles');
 assert.deepEqual((await page.evaluate(()=>randomTileChoices().map(item=>item.dataset.module))).sort(),[...lineup].sort());
 assert.deepEqual(await page.evaluate(()=>menuItems.filter(item=>item.dataset.module&&item.querySelectorAll('.holiday-subscriber-crown').length!==Number(!item.dataset.basicOrder)).map(item=>item.dataset.module)),[]);
 for(const type of temporary){
   const crown=menu.locator('[data-module="'+type+'"] .holiday-subscriber-crown');
   assert.match(await crown.getAttribute('aria-label'),/Temporarily free/);
   assert.notEqual(await crown.evaluate(el=>getComputedStyle(el,'::after').backgroundImage),'none');
   assert(await page.evaluate(type=>{
     const tile=createModule(type,100,100,{record:false});
     const unlocked=tile&&!tile.querySelector('.halloween-locked');
     tile?._cleanup?.();tile?.remove();
     return unlocked;
   },type),type+' is playable on Basic');
 }
 await menu.locator('.context-menu__featured-divider').scrollIntoViewIfNeeded();
 await menu.screenshot({path:path.join(process.env.TEMP,'featured-season.png')});
 await back();
 await browse('plan');assert.deepEqual(await choices(),['basics','planning','tools','misc']);await back();
 await browse('academics');assert.deepEqual(await choices(),['art','classconnect','geography','language','literacy','math','music','pbis','science','sel']);
 async function selTiles(){
   await browse('sel');
   const tiles=await featuredItems();
   await back();
   return tiles;
 }
 const academicSEL=await selTiles();
 assert(academicSEL.includes('fishtank'));
 await browse('pbis');assert(await menu.locator('.context-menu__tile-grid .context-menu__tracking-badge').count()>0);await back();await back();
 await browse('activities');assert.deepEqual(await choices(),['misc','games','noisemeters','sel']);
 assert.deepEqual(await selTiles(),academicSEL);
 await browse('noisemeters');
 assert.equal(await menu.locator('.tile-browser-heading').innerText(),'Noise Meters');
 const noiseCategory=await featuredItems();
 assert.deepEqual(noiseCategory.slice(0,3),['fishtank','noise','sleepymonster'],'Basic and featured tiles lead the subcategory');
 await back();
 const favoriteGames=menu.locator('[data-category-favorite=games]');
 const opacity=loc=>loc.evaluate(b=>getComputedStyle(b).opacity);
 await menu.locator('[data-browse=games]').hover();await page.waitForTimeout(180);
 assert.equal(await opacity(favoriteGames),'0','category hover alone keeps the star hidden');
 await favoriteGames.hover();await page.waitForTimeout(180);
 assert.equal(await opacity(favoriteGames),'1','corner hover reveals the favorite star');
 await menu.screenshot({path:path.join(process.env.TEMP,'activities-stars.png')});
 await favoriteGames.click();
 await page.mouse.move(20,20);await page.waitForTimeout(180);
 assert.equal(await opacity(favoriteGames),'0','selected category star hides off hover');
 await menu.locator('[data-browse=games]').focus();
 await page.keyboard.press('Tab');await page.waitForTimeout(180);
 assert.equal(await opacity(favoriteGames),'1','keyboard focus reveals the star');
 assert.deepEqual(await choices(),['games','misc','noisemeters','sel']);await back();
 await browse('all');
 const all=await choices();
 assert(all.includes('noisemeters'));
 const clipped=await menu.locator('.tile-browser-symbol svg').evaluateAll(icons=>icons.filter(svg=>{
   const view=svg.viewBox.baseVal,box=svg.getBBox(),edge=2.65;
   return !box.width||!box.height||box.x-edge<view.x||box.y-edge<view.y||
     box.x+box.width+edge>view.x+view.width||box.y+box.height+edge>view.y+view.height;
 }).map(svg=>svg.closest('button').dataset.browse));
 assert.deepEqual(clipped,[],'sticker faces and outlines fit the viewport');
 assert.deepEqual(all.slice(0,2),['all-tiles','games']);
 await browse('all-tiles');
 const tiers=await menu.locator('.context-menu__tile-grid .context-menu__item').evaluateAll(tiles=>
   tiles.map(item=>item.dataset.comingSoon==='true'?2:Number(item.dataset.subscriberOnly==='true')));
 assert.deepEqual(tiers,[...tiers].sort(),'All Tiles groups free, Premium and coming soon in that order');
 assert.equal(await menu.locator('.context-menu__tile-grid .context-menu__item').count(),await page.evaluate(()=>menuItems.filter(menuItemPassesFilters).length));
 await back();assert.equal(new Set(all).size,all.length);
 assert.equal(all.filter(id=>id.startsWith('holiday:')).length,6);
 await menu.locator('[data-category-favorite=games]').click();await back();
 await browse('basic');
 assert.deepEqual(await choices(),['basics','accessibility','audio','classconnect','media','noisemeters','sel','text','time','tools']);
 await page.waitForTimeout(200);await menu.screenshot({path:path.join(process.env.TEMP,'basic.png')});
 await checkLastRow(1);
 await browse('noisemeters');
 assert.deepEqual(await featuredItems(),noiseCategory);
 await back();
 assert.deepEqual(await selTiles(),academicSEL);
 await browse('time');
 const timer=menu.locator('[data-tile-favorite=timer]');
 await timer.click();
 await back();await back();await browse('favorites');
 assert.equal(await timer.getAttribute('aria-pressed'),'true');
 await timer.click();assert.equal(await timer.count(),0);
 await back();await browse('holidays');assert.equal((await choices()).length,6);
 await browse('holiday:0');await menu.screenshot({path:path.join(process.env.TEMP,'christmas.png')});
 const search=menu.locator('#context-menu-search');
 await page.waitForFunction(()=>document.querySelector('#context-menu-search').placeholder.includes('noise meters'),null,{timeout:7500});
 assert.equal(await search.inputValue(),'');
 await search.fill('Noise Meter');
 const results=()=>menu.locator('.context-menu__tile-grid [data-module]').evaluateAll(items=>items.map(item=>item.dataset.module));
 const noiseTiles=await results();
 assert.deepEqual(noiseTiles.slice(0,3).sort(),['fishtank','noise','sleepymonster'],'free noise meters lead by default');
 await search.fill('noise meters');
 assert.deepEqual(await results(),noiseTiles);
 assert.equal(noiseTiles[0],'noise');
 assert.deepEqual([...noiseCategory].sort(),[...noiseTiles].sort());
 assert.deepEqual(noiseTiles.sort(),['allaboard', 'balloon', 'beehive', 'bouncingballs', 'butterflygarden', 'chickencoop', 'christmastree', 'constellations', 'constructionsite', 'fishtank', 'mysteryegg', 'noise', 'pumpkinpatch', 'quietcritters', 'sleepymonster', 'volcano', 'wobblytower']);
 for(const text of ['timer','  TIMERS  ','visual timers']){
   await search.fill(text);
   assert.equal((await results())[0],'timer','Visual Timer leads '+text);
 }
 await search.fill('timers');
 // A featured tile with the same exact search alias cannot outrank Visual Timer.
 await page.evaluate(()=>{applyMenuTileAccess(menuTilesByType.get('allaboard'),{featured:true});applyMenuView()});
 assert.deepEqual((await results()).slice(0,3),['timer','allaboard','christmastimer']);
 await page.evaluate(()=>{applyMenuTileAccess(menuTilesByType.get('allaboard'));applyMenuView()});
 assert.deepEqual((await results()).slice(0,2),['timer','christmastimer']);
 const sortPanel=page.locator('#tile-filter-panel');
 const setSort=async id=>{
   await menu.locator('.context-menu__filter-toggle').click();
   await sortPanel.locator('[data-sort="'+id+'"]').click();
   await sortPanel.locator('[data-close]').click();
 };
 const names=()=>menu.locator('.context-menu__tile-grid [data-module] strong').allTextContents();
 const alphabetical=items=>items.slice().sort(new Intl.Collator(undefined,{sensitivity:'base',numeric:true}).compare);
 const byName=alphabetical(await names());
 const basicTitles=await page.evaluate(()=>menuItems
   .filter(item=>item.dataset.module&&item.dataset.premium==='false')
   .map(item=>[item.dataset.module,item.querySelector('strong').textContent.trim()]));
 const checkBasicSearch=async()=>{
   for(const [id,text] of [...basicTitles,['clock','clocks'],['sticky','sticky notes'],['timer','timers'],
     ['noise','NOISE-METERS'],['visualschedule','schedules'],['pbisconsole','PBIS']]){
     await search.fill(text);
     assert.equal((await results())[0],id,'Basic tile leads for '+text);
   }
   await search.fill('timers');
 };
 await checkBasicSearch();
 await setSort('alpha');
 assert.deepEqual(await names(),byName);
 await setSort('reverse');
 assert.deepEqual(await names(),byName.slice().reverse());
 await setSort('default');
 assert.equal((await results())[0],'timer');
 await search.fill('calculator');
 assert(await menu.locator('[data-module=calculator]').isVisible());
 await back();await back();await back();
 const filters=menu.locator('.context-menu__filter-toggle'), filterPanel=page.locator('#tile-filter-panel');
 assert(await page.evaluate(()=>randomTileChoices().every(b=>!['wordcloud','respond','moodcheckin','livepolls','christmascarols','dreidel','thanksgivingtimer','halloweentimer'].includes(b.dataset.module)&&!b.disabled)));
 await filters.click();
 await filterPanel.screenshot({path:path.join(process.env.TEMP,'filter-options.png')});
 assert(await page.locator('#filter-sort').isVisible());
 assert.equal(await filterPanel.locator('[data-sort=free]').count(),0);
 assert.equal(await filterPanel.locator('[data-sort=default]').getAttribute('aria-pressed'),'true');
 await filterPanel.locator('[data-close]').click();
 const changePlan=subscriptionActive=>page.evaluate(subscriptionActive=>{
   window.TeacherTilesAccount={state:{subscriptionActive}};
   window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:TeacherTilesAccount.state}));
 },subscriptionActive);
 await browse('basic');await browse('noisemeters');
 const noiseByName=alphabetical(await names());
 await setSort('alpha');
 assert.deepEqual(await names(),noiseByName,'Alphabetical overrides Basic ordering');
 await setSort('default');
 assert.deepEqual(await results(),noiseCategory);
 await changePlan(true);
 assert.deepEqual(await names(),noiseByName,'Premium defaults to A–Z in the open subcategory');
 await checkBasicSearch();
 await search.fill('Noise Meter');
 assert.equal((await results())[0],'noise');
 assert.deepEqual((await names()).slice(1),noiseByName.filter(name=>name!=='Noise Meter'));
 await search.fill('timers');
 assert.equal((await results())[0],'timer');
 assert.deepEqual((await names()).slice(1),byName.filter(name=>name!=='Visual Timer'),'other Premium matches stay alphabetical');
 await setSort('alpha');
 assert.deepEqual(await names(),byName,'explicit A–Z overrides the Basic tile match');
 await setSort('reverse');
 await changePlan(false);
 assert.deepEqual(await names(),byName.slice().reverse(),'explicit sort survives a plan change');
 await setSort('default');
 assert.equal((await results())[0],'timer','Basic defaults to Visual Timer');
 await back();await back();await back();
 await filters.click();
 await page.locator('#filter-tab-use').click();
 assert.equal(await page.locator('#filter-use button:disabled').count(),12);
 assert.equal(await page.locator('#filter-use .tile-filter-soon').innerText(),'Coming Soon');
 assert.equal(await page.evaluate(()=>TeacherTilesTileFilters.active),false);
 await filterPanel.screenshot({path:path.join(process.env.TEMP,'use-case-preview.png')});
 await page.locator('#filter-tab-grades').click();
 await page.evaluate(()=>menuItems.find(item=>item.dataset.module==='fishtank').dataset.gradeLevels='3');
 await filterPanel.locator('[data-grade="3"]').click();
 assert(await page.evaluate(()=>randomTileChoices().every(b=>b.dataset.gradeLevels.split(' ').some(g=>['all','3'].includes(g)))));
 await filterPanel.locator('[data-clear]').click();
 await filterPanel.locator('[data-close]').click();
 await page.evaluate(()=>{window.ClassConnectPolicy={student:true,allowed:['clock'],canCreate(t){return t==='clock'}};applyMenuView()});
 assert.deepEqual(await page.evaluate(()=>randomTileChoices().map(b=>b.dataset.module)),['clock']);
 await page.evaluate(()=>ClassConnectPolicy.allowed.push('fishtank'));
 await search.fill('noise-meter');
 assert.deepEqual(await results(),['fishtank']);
 await search.fill('');
 await page.evaluate(()=>ClassConnectPolicy.allowed.pop());
 await menu.locator('.context-menu__dice').click();
 assert.equal(await page.locator('#workspace .clock-module').count(),1);
 await page.evaluate(()=>{delete window.ClassConnectPolicy;applyMenuView()});
 assert.equal(await page.locator('#workspace .module').count(),1);
 await open();
 await page.evaluate(()=>{const f=TeacherTilesTileFilters;f.record('clock');f.record('clock');f.record('clock')});
 await page.waitForTimeout(15);
 await page.evaluate(()=>TeacherTilesTileFilters.record('timer'));
 await browse('basic');await browse('time');await filters.click();
 assert(await page.locator('#filter-sort').isVisible());
 const firstTile=()=>menu.locator('.context-menu__tile-grid [data-module]').first().getAttribute('data-module');
 await filterPanel.locator('[data-sort=recent]').click();assert.equal(await firstTile(),'timer');
 await filterPanel.locator('[data-sort=most]').click();assert.equal(await firstTile(),'clock');
 await filterPanel.locator('[data-clear]').click();
 assert.equal(await filterPanel.locator('[data-sort=default]').getAttribute('aria-pressed'),'true');
 await filterPanel.locator('[data-close]').click();
 await back();await back();
 await page.evaluate(()=>{window.TeacherTilesAccount={state:{subscriptionActive:true}};applyMenuView()});
 assert(!(await choices()).includes('featured'));
 async function controls(){const positions=await menu.locator('.context-menu__actions').evaluate(el=>[...el.children].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect(),s=getComputedStyle(b);return {x:r.x,y:r.y,w:r.width,h:r.height,border:s.borderRadius,bg:s.backgroundColor}}));assert.equal(positions.length,5,'dice, help, filters, reset and close');for(let i=0;i<positions.length;i++){assert.equal(positions[i].w,32);assert.equal(positions[i].h,32);assert.equal(positions[i].y,positions[0].y);assert.equal(positions[i].border,positions[0].border);assert.equal(positions[i].bg,positions[0].bg);if(i)assert(Math.abs(positions[i].x-positions[i-1].x-39)<1,'controls remain adjacent')};}
 const grip=menu.locator('.context-menu__resize');await grip.focus();await grip.press('ArrowRight');await controls();assert(await reset.isVisible());assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('teacherTiles.menuSize.v1'))).width,640);
 await page.evaluate(()=>sizeTileMenu(900,700));await controls();await menu.locator('.context-menu__filter-toggle').click();assert(await page.locator('#tile-filter-panel').evaluate(p=>p.matches(':popover-open')));await page.evaluate(()=>sizeTileMenu(760,620));await page.waitForTimeout(150);const trigger=await menu.locator('.context-menu__filter-toggle').boundingBox(),panel=await page.locator('#tile-filter-panel').boundingBox();assert(Math.abs(panel.x+panel.width-trigger.x-trigger.width)<2,'filter panel follows resize');await page.locator('#tile-filter-panel [data-close]').click();
 await page.evaluate(()=>sizeTileMenu(360,300));await controls();await reset.click();rect=await menu.boundingBox();assert.equal(rect.width,620);assert.equal(rect.height,620);assert(await reset.isHidden());assert.equal(await page.evaluate(()=>localStorage.getItem('teacherTiles.menuSize.v1')),null);
 await page.screenshot({path:path.join(process.env.TEMP,'tile-menu-default.png')});
 await verifyTilePlans(page,menu,open,featuredItems,lineup,temporary,basicAdditions);
 await page.setViewportSize({width:375,height:650});await page.waitForTimeout(250);rect=await menu.boundingBox();assert(rect.x>=8&&rect.x+rect.width<=367&&rect.y+rect.height<=642,'mobile stays on screen');await grip.focus();await grip.press('ArrowUp');await controls();
 assert.deepEqual(errors,[]);console.log('PASS: centered categories, favorites, search, usage sorts, filters, random placement, premium and featured overrides, saved tile locks, plan visibility, grouped matching controls across sizes, reset and persistence, filter popover anchoring, mobile bounds');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

async function verifyTilePlans(page,menu,open,featuredItems,lineup,temporary,basicAdditions){
 await page.route('http://tiles.test/board.html',route=>route.fulfill({path:path.join(process.cwd(),'index.html')}));
 await page.evaluate(async()=>{
   window.TeacherTilesAccount.state.subscriptionActive=false;
   applyMenuView();
   const {createTileManagementPanel}=await import('/sandbox/tile-management.js');
   const metadata={revision:1,tiles:{}};
   const panel=createTileManagementPanel(async(name,{action,tileId,expectedRevision,...settings})=>{
     if(name!=='developerTileManagement')throw Error(name);
     if(action==='save'){
       if(expectedRevision!==(metadata.tiles[tileId]?.revision||0))throw Error('stale revision');
       metadata.tiles[tileId]={...settings,revision:expectedRevision+1};
       metadata.revision++;
     }
     return structuredClone(metadata);
   });
   document.body.append(panel.element);await panel.load();
 });
 const toggle=async (type,field,before)=>{
   const checked=await page.evaluate(async ({type,field})=>{
     const panel=document.querySelector('#portal-tile-management');
     const card=panel.querySelector('[data-tile-id="'+type+'"]');
     if(!card)throw Error(panel.querySelector('.tm-status').textContent);
     card.click();
     const dialog=panel.querySelector('dialog'),control=dialog.querySelector('[data-'+field+']');
     const old=control.getAttribute('aria-checked');
     control.click();
     await dialog.querySelector('form').onsubmit({preventDefault(){}});
     if(dialog.open)throw Error(dialog.querySelector('.tm-editor-status').textContent);
     return old;
   },{type,field});
   assert.equal(checked,String(before));
 };
 const canPlace=type=>page.evaluate(type=>canPlaceBoardTile(type),type);
 // Basic access persists across a board reload, independent of featured promotions.
 const restoredBasic=await page.evaluate(types=>{
   const original=TeacherTilesBoard.capture();
   try{
     for(const type of types){
       const item=menuTilesByType.get(type);
       if(item.dataset.premium!=='false'||item.dataset.featured!=='false'||!canPlaceBoardTile(type))throw Error(type+' must be free by default');
       const tile=createModule(type,320,260,{record:false});
       if(!tile||tile.querySelector('.halloween-locked'))throw Error(type+' was locked on placement');
     }
     TeacherTilesBoard.load(TeacherTilesBoard.capture());
     return [...document.querySelectorAll('#workspace > .module')]
       .filter(tile=>types.includes(tile.dataset.type)&&!tile.querySelector('.halloween-locked'))
       .map(tile=>tile.dataset.type).sort();
   }finally{TeacherTilesBoard.load(original);}
 },basicAdditions);
 assert.deepEqual(restoredBasic,[...basicAdditions].sort());
 assert.equal(await canPlace('quietcritters'),false);
 assert.equal(await page.evaluate(()=>createModule('quietcritters',0,0)===null),true);
 await page.locator('.halloween-subscription-dialog [data-back]').click();
 await page.evaluate(()=>createModule('dice',100,100,{boardState:{type:'dice'}})?.dataset.type);
 const lock=page.locator('#workspace [data-type=dice] .halloween-locked');
 assert.equal(await lock.count(),1);
 await toggle('dice','featured',false);
 assert.equal(await lock.count(),0);
 assert.equal(await canPlace('dice'),true);
 assert.match(await menu.locator('[data-module=dice] .holiday-subscriber-crown').getAttribute('title'),/Temporarily free/);
 await open();await menu.locator('[data-browse=featured]').click();
 assert.deepEqual(await featuredItems(),[...lineup.slice(0,-1),'dice',lineup.at(-1)]);
 assert.equal(await menu.locator('.context-menu__featured-divider + .context-menu__card-wrap [data-module]').getAttribute('data-module'),'christmastimer');
 await menu.locator('.context-menu__featured-divider').scrollIntoViewIfNeeded();
 await menu.screenshot({path:path.join(process.env.TEMP,'featured-free-tiles.png')});
 await toggle('dice','featured',true);
 assert.equal(await lock.count(),1);
 assert.equal(await canPlace('dice'),false);
 await toggle('dice','premium',true);
 assert.equal(await canPlace('dice'),true);
 assert.deepEqual(await featuredItems(),lineup);
 for(const type of temporary){
   await toggle(type,'featured',true);
   assert.equal(await canPlace(type),false);
   assert(!(await featuredItems()).includes(type));
   const restored=menu.locator('[data-module="'+type+'"] .holiday-subscriber-crown');
   assert.equal(await restored.getAttribute('title'),'Subscriber only');
   assert.equal(await restored.evaluate(el=>getComputedStyle(el,'::after').backgroundImage),'none');
   await toggle(type,'featured',false);
   assert.equal(await canPlace(type),true);
 }
 await toggle('clock','premium',false);
 assert.equal(await canPlace('clock'),false);
 assert.equal((await featuredItems()).includes('clock'),false);
 await toggle('adventcalendar','featured',false);
 assert.equal(await canPlace('adventcalendar'),true);
 await page.evaluate(()=>{window.ClassConnectPolicy={controlled:true,canCreate(){return false}};});
 assert.equal(await canPlace('quietcritters'),false);
 assert.equal(await page.evaluate(()=>hasBoardTileAccess('quietcritters')),true);
 await page.evaluate(()=>{delete window.ClassConnectPolicy;});
 await page.evaluate(()=>{window.TeacherTilesAccount.state.subscriptionActive=true;window.dispatchEvent(new Event('teachertiles:accountchange'));});
 assert.equal(await canPlace('clock'),true);
 assert.equal(await canPlace('quietcritters'),true);
 await page.evaluate(()=>{document.querySelector('#portal-tile-management').remove();});
 await open();
}
