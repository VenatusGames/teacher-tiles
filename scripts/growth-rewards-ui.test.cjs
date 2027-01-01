const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--unsafely-treat-insecure-origin-as-secure=http://tiles.test']});try{
const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{localStorage.setItem('teacherTilesSandboxCoinsEnabled','true');window.Audio=class extends EventTarget{constructor(src){super();Object.assign(this,{src,paused:true,volume:1,currentTime:0,duration:20})}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}load(){}removeAttribute(){}cloneNode(){return new Audio(this.src)}};window.notices=[];window.Notification=class{static permission='granted';constructor(title,options){notices.push({title,...options})}}});
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));return u.hostname==='tiles.test'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
await page.goto('http://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForTimeout(1800);
await require('./fixtures/subscriber.cjs')(page);






await page.evaluate(()=>{
 document.getElementById('profile-modal').hidden=true;
 localStorage.setItem(classRostersStorageKey(),JSON.stringify([{id:'test-growth',name:'Garden Class',students:['Alex','Sam']} ]));
 for(const [type,x] of [['egghatching',80],['flowerpots',750]]){const p=screenToBoard(x,180);const m=createModule(type,p.x,p.y);m._boardSetState({activeClassId:'test-growth',goal:type==='egghatching'?5:3});}
});
assert.equal(await page.locator('.growth-student').count(),4);
assert(await page.locator('.growth-show-all').evaluateAll(inputs=>inputs.every(input=>input.checked)));
await page.evaluate(()=>document.querySelector('.flowerpots-module .tile-settings-toggle').click());
assert.equal(await page.locator('.flowerpots-module .tile-settings-panel').evaluate(el=>el.hidden),false);
await page.evaluate(()=>document.querySelector('.flowerpots-module .tile-settings-toggle').click());
await page.evaluate(()=>window.samCard=document.querySelectorAll('.egghatching-module .growth-student')[1]);
await page.evaluate(()=>{for(let i=0;i<4;i++)document.querySelector('.egghatching-module .growth-student').click()});
assert.equal(await page.evaluate(()=>readClassRosters()[0].eggHatching.studentPoints['student:alex']),0);
assert(await page.evaluate(()=>samCard===document.querySelectorAll('.egghatching-module .growth-student')[1]));
assert(await page.locator('.egghatching-module .growth-particle.shell').count()>0);
await page.evaluate(()=>document.querySelector('.egghatching-module .growth-student').click());
assert.equal(await page.evaluate(()=>readClassRosters()[0].eggHatching.studentPoints['student:alex']),1);
await page.evaluate(()=>{for(let i=0;i<3;i++)document.querySelector('.flowerpots-module .growth-student').click()});
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),1);
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:sam']),0);
assert.equal(await page.evaluate(()=>pbisBalance(readClassRosters()[0],'studentEggPoints','Alex')),1);
assert.equal(await page.locator('.growth-student.is-complete').count(),2);
await page.evaluate(()=>document.querySelector('.egghatching-module .growth-student').click());
assert.equal(await page.evaluate(()=>readClassRosters()[0].eggHatching.studentProgress['student:alex']),0);
await page.evaluate(()=>{window.wheelEscaped=false;window.addEventListener('wheel',()=>window.wheelEscaped=true,{once:true});document.querySelector('.growth-grid').dispatchEvent(new WheelEvent('wheel',{bubbles:true,deltaY:100}))});
assert.equal(await page.evaluate(()=>window.wheelEscaped),false);
await page.evaluate(()=>{const m=document.querySelector('.flowerpots-module');m._boardSetState({activeClassId:'test-growth',goal:10});for(let i=0;i<9;i++)m.querySelector('.growth-student').click()});
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),1);
await page.evaluate(()=>document.querySelector('.flowerpots-module .growth-student').click());
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),2);
await page.evaluate(()=>{const m=document.querySelector('.flowerpots-module');m._boardSetState({activeClassId:'test-growth',goal:1});m.querySelector('.growth-student').click()});
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),3);
await page.evaluate(()=>{for(const m of document.querySelectorAll('.growth-module')){m._boardSetState({activeClassId:'test-growth',goal:5});m.querySelectorAll('.growth-student').forEach(card=>card.click());}});
await page.evaluate(()=>document.querySelector('.egghatching-module .growth-reset').click());
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentProgress['student:alex']),1);
await page.evaluate(()=>document.querySelector('.flowerpots-module .growth-reset').click());
assert(await page.evaluate(()=>['eggHatching','flowerPots'].every(kind=>Object.values(readClassRosters()[0][kind].studentProgress).every(value=>value===0))));
assert.equal(await page.evaluate(()=>readClassRosters()[0].eggHatching.studentPoints['student:alex']),1);
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),3);

await page.evaluate(()=>{const classes=readClassRosters();classes[0].students=Array.from({length:30},(_,i)=>'Student '+i);localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));document.querySelector('.flowerpots-module')._boardSetState({activeClassId:'test-growth',goal:5,showAll:true})});await page.waitForTimeout(300);
assert(await page.locator('.flowerpots-module .growth-grid').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1));
assert.equal(await page.locator('.flowerpots-module .growth-student').count(),30);
assert(await page.locator('.flowerpots-module .growth-student').evaluateAll(cards=>cards.every(card=>{const art=card.querySelector('svg').getBoundingClientRect(),label=card.querySelector('strong').getBoundingClientRect();return art.height>15&&art.bottom<=label.top+1})));
for(const showAll of [false,true]){
 await page.evaluate(showAll=>{const classes=JSON.parse(localStorage.getItem(classRostersStorageKey()));classes[0].students=Array.from({length:16},(_,i)=>'Student '+i);localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));document.querySelectorAll('.growth-module').forEach(m=>m._boardSetState({activeClassId:'test-growth',showAll}));},showAll);await page.waitForTimeout(150);
 assert(await page.locator('.growth-student').evaluateAll(cards=>cards.every(card=>{const art=card.querySelector('svg').getBoundingClientRect(),label=card.querySelector('strong').getBoundingClientRect();return art.height>20&&art.bottom<=label.top+1})));
}

await page.screenshot({path:path.join(process.env.TEMP,'growth-fit.png')});
await page.evaluate(()=>{const classes=JSON.parse(localStorage.getItem(classRostersStorageKey()));classes[0].students=['Alex','Sam'];localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));});
await page.evaluate(()=>{document.querySelectorAll('.growth-module').forEach(m=>{m._cleanup?.();m.remove()});const p=screenToBoard(350,180);window.med=createModule('meditation',p.x,p.y)});
assert.equal(await page.locator('.meditation-count svg').count(),1);
await page.screenshot({path:path.join(process.env.TEMP,'meditation-lotus.png')});
await page.evaluate(()=>med.querySelector('.meditation-toggle').click());
await page.mouse.move(1400,50);await page.waitForTimeout(450);
assert.equal(await page.locator('.meditation-count').evaluate(el=>getComputedStyle(el).opacity),'1');
assert.match(await page.locator('.meditation-count').innerText(),/\d/);
await page.evaluate(()=>document.getElementById('profile-classes-button').click());
await page.locator('.cs-class-open').first().click();
assert(await page.getByRole('button',{name:"Open Alex's student profile",exact:true}).isVisible());
await page.getByRole('button',{name:'Class Settings',exact:true}).click();await page.waitForTimeout(200);
await page.screenshot({path:path.join(process.env.TEMP,'pbis-settings.png')});
await page.getByRole('button',{name:'Close Class Settings',exact:true}).click();
await page.getByRole('button',{name:"Open Alex's student profile",exact:true}).click();
await page.getByRole('button',{name:'PBIS View rewards',exact:true}).click();
assert.equal(await page.locator('.cs-stat[aria-label="Egg Hatching"] .cs-stat-value').innerText(),'1');
assert.equal(await page.locator('.cs-stat[aria-label="Flower Pots"] .cs-stat-value').innerText(),'3');
assert.equal(await page.locator('.cs-detail .cs-stat').count(),5);assert(await page.getByRole('dialog',{name:'Student Profile',exact:true}).isVisible());await page.waitForTimeout(300);
await page.screenshot({path:path.join(process.env.TEMP,'student-view-growth.png')});
await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(600);
assert.equal(await page.evaluate(()=>readClassRosters()[0].flowerPots.studentPoints['student:alex']),3);
assert.equal(await page.evaluate(()=>readClassRosters()[0].eggHatching.studentPoints['student:alex']),1);
assert.deepEqual(errors,[]);console.log('PBIS thresholds, independent students, balances, and meditation hover passed');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
