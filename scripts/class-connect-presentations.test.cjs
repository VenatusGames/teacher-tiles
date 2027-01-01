const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.cwd(),token='t'.repeat(43),room='a'.repeat(64),base='https://tiles.test/';
const deck={schemaVersion:1,title:'Our Lesson',theme:'gray',slides:[
 {id:'a',background:'#ffffff',themeLayout:'title',transition:{id:'fade',duration:250},elements:[{id:'t1',type:'text',x:100,y:90,w:700,h:140,fontSize:60,color:'#273448',text:'Welcome, class!',align:'center',rich:[{tag:'p',children:[{text:'Welcome, class!'}]}]},{id:'gif',type:'image',asset:'picture',x:400,y:300,w:120,h:120},{id:'sticker',type:'shape',shape:'ellipse',color:'#ffcc44',x:700,y:300,w:120,h:120}]},
 {id:'b',background:'#ffffff',themeLayout:'content',transition:{id:'push',duration:250},elements:[{id:'t2',type:'text',x:100,y:150,w:700,h:140,fontSize:64,color:'#273448',text:'Slide Two',align:'center'}]},
 {id:'c',background:'#ffffff',themeLayout:'discussion',elements:[{id:'t3',type:'text',x:100,y:150,w:700,h:140,fontSize:64,color:'#273448',text:'Slide Three',align:'center'}]}
]};
const gif='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 const context=await browser.newContext({viewport:{width:1400,height:900}}),pages=[],errors=[],calls=[];let status=null;
 const push=async()=>{for(const p of pages)await p.evaluate(s=>{window.__currentRoom=s;window.__pushRoom?.(s);},status).catch(()=>{});};
 const api=async(name,data)=>{calls.push({name,...data});
  if(name==='classConnectView')return {boardRoom:room,view:{name:'Owls',students:[{id:'alice',name:'Alice',initials:'A',hue:140,rewards:{}}]}};
  if(name==='presentations'){if(data.action==='list')return {items:[{id:'lesson',title:deck.title}],cursor:null};if(data.action==='load')return {title:deck.title,document:deck,revision:2};if(data.action==='asset')return {image:gif};throw Error('Unexpected presentation action '+data.action);}
  assert.equal(name,'classConnectBoard');
  if(data.action==='start'){assert.equal(data.mode,'presentation');assert.equal(data.presentation.id,'lesson');status={active:true,mode:'presentation',sessionId:'live-one',revision:1,slideCount:3,slideIndex:data.slideIndex,lastInput:Date.now(),until:Date.now()+600000};await push();return {room,status};}
  if(data.action==='slide'){assert.equal(data.expectedRevision,status.revision);await new Promise(r=>setTimeout(r,90));status={...status,revision:status.revision+1,slideIndex:data.slideIndex};await push();return {status};}
  if(data.action==='teacherGet')return {room,status};
  if(data.action==='join')return {room,status,presentation:deck,allowedTypes:[],snapshot:null};
  if(data.action==='presentationAsset'){assert.equal(data.asset,'picture');return {image:gif};}
  if(data.action==='end'){status={...status,active:false};await push();return {status};}
  throw Error('Unexpected session action '+data.action);
 };await context.exposeBinding('__api',(_,name,data)=>api(name,data));
 const exitRequests=[];await context.route('**/*',async route=>{const url=new URL(route.request().url());
  if(url.pathname==='/classConnectBoard'){const request=route.request();const headers={'access-control-allow-origin':base.slice(0,-1),'access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST,OPTIONS'};if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});assert.equal(request.headers().authorization,'Bearer test-owner-token');const data=request.postDataJSON().data;exitRequests.push(data);return route.fulfill({headers,json:{result:await api('classConnectBoard',data)}});}
  if(url.hostname==='www.gstatic.com')return route.fulfill({contentType:'text/javascript',body:url.pathname.endsWith('firebase-app.js')?'const app={name:"[DEFAULT]"};export const getApps=()=>[app];export const initializeApp=()=>app;':url.pathname.endsWith('firebase-firestore.js')?'export const getFirestore=()=>({});export const doc=()=>({});export function onSnapshot(_,options,next){window.__roomListeners??=new Set();window.__roomListeners.add(next);window.__pushRoom=s=>{window.__currentRoom=s;for(const f of window.__roomListeners)f({data:()=>s})};next({data:()=>window.__currentRoom});return()=>window.__roomListeners.delete(next)}':'export const getFunctions=()=>({});export const httpsCallable=(_,name)=>async data=>({data:await window.__api(name,data)});'});
  if(url.hostname==='tiles.test'&&url.pathname==='/left.html')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Left board</title><p>Left board</p>'});
  if(url.pathname.endsWith('/shopManagement'))return route.fulfill({json:{revision:0,products:{},bundles:{},sales:{},banners:{hidden:[],removed:[],custom:[]},serverTime:Date.now()}});
  if(url.hostname!=='tiles.test')return route.abort();
  const file=path.join(root,decodeURIComponent(url.pathname));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
  if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(file,'utf8').replace(/<script[^>]+src="(?:firebase-auth|sandbox\/board-gate)[^"]*"[^>]*><\/script>/g,'')});
  return route.fulfill({path:file});
 });
 const teacher=await context.newPage();pages.push(teacher);teacher.on('pageerror',e=>errors.push('Teacher: '+e.message));await teacher.addInitScript(()=>{window.TeacherTilesAccount={state:{subscriptionActive:false}};window.TeacherTilesAuth={user:{uid:'owner',getIdToken:async()=>'test-owner-token'},call:async(name,data)=>({data:await window.__api(name,data)})};});
 await teacher.goto(base+'index.html');await teacher.waitForFunction(()=>window.TeacherTilesPresentations&&window.TeacherTilesBoardSessions);await teacher.evaluate(()=>{document.getElementById('teachertiles-intro')?.remove();document.getElementById('profile-modal').hidden=true;window.readClassRosters=()=>[{id:'class',name:'Owls',logo:'🦉',students:['Alice']}];TeacherTilesClassConnectUI.ensureLink=async()=>({active:true});TeacherTilesBoard.load(TeacherTilesBoard.blank());Object.assign(boardCamera,{x:0,y:0,scale:1});applyBoardCamera();const m=createModule('presentation',500,150,{record:false});m._boardSetState({presentationId:'lesson'});});
 const tile=teacher.locator('.presentation-module');
 await teacher.waitForFunction(()=>document.querySelector('.presentation-tile-count')?.textContent==='1 / 3');
 // Basic users can place and play a presentation. Only the live session is gated.
 assert.equal(await tile.locator('.halloween-locked').count(),0);
 await tile.hover();
 await tile.locator('[data-player=next]').click();
 assert.equal(await tile.locator('.presentation-tile-count').textContent(),'2 / 3');
 await tile.locator('[data-player=previous]').click();
 assert.equal(await tile.locator('.presentation-tile-count').textContent(),'1 / 3');
 await tile.getByRole('button',{name:'ClassConnect presentation',exact:true}).click();
 const paywall=teacher.locator('.halloween-subscription-dialog');
 await paywall.getByText('ClassConnect is for subscribers only at this time. This is subject to change in the future!',{exact:true}).waitFor();
 await paywall.getByRole('button',{name:'Back'}).click();
 for(const type of ['respond','wordcloud','livepolls','moodcheckin']){
  assert.equal(await teacher.evaluate(type=>createModule(type,100,100),type),null);
  await paywall.getByRole('button',{name:'Back'}).click();
 }
 await teacher.evaluate(()=>{TeacherTilesAccount.state.subscriptionActive=true;window.dispatchEvent(new Event('teachertiles:accountchange'));});
 await teacher.waitForFunction(()=>document.querySelector('.presentation-tile-count')?.textContent==='1 / 3',null,{timeout:15000}).catch(async error=>{console.log(errors,calls,await tile.innerText());throw error;});await tile.hover();
 await tile.locator('[data-player=next]').click();
 assert.equal(await tile.locator('.presentation-tile-count').textContent(),'2 / 3');
 await tile.locator('[data-player=previous]').click();
 await tile.getByRole('button',{name:'ClassConnect presentation',exact:true}).click();assert(await teacher.getByRole('button',{name:/Join Code/}).isDisabled());await teacher.screenshot({path:path.join(process.env.TEMP,'classconnect-presentation-options.png')});await teacher.getByRole('button',{name:/ClassConnect Start a class session/}).click();await teacher.getByRole('button',{name:/Owls.*1 students/}).click();await tile.locator('.presentation-classconnect-button').waitFor();await teacher.waitForFunction(()=>document.querySelector('.presentation-module')._classConnectSession?.active);console.log('Teacher started presentation session');
 const student=await context.newPage();pages.push(student);student.on('pageerror',e=>errors.push('Student: '+e.message));await student.addInitScript(s=>window.__currentRoom=s,status);await student.goto(base+'class-connect.html#'+token);await student.getByRole('button',{name:'Open Alice',exact:true}).click();await student.getByRole('button',{name:'Enter Board',exact:true}).click();
 const viewer=student.locator('.cc-presentation-viewer'),slide=viewer.locator('.cc-presentation-slide:not(.pres-transition-outgoing)');await slide.getByText('Welcome, class!',{exact:true}).waitFor();await slide.locator('img').waitFor();await student.waitForFunction(()=>document.querySelector('.cc-presentation-slide img')?.src.startsWith('blob:'));assert.equal(await student.locator('iframe,#presentations-tool').count(),0);
 assert(await viewer.evaluate(el=>{const r=el.getBoundingClientRect();return r.left===0&&r.top===0&&Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1}));
 await student.screenshot({path:path.join(process.env.TEMP,'classconnect-live-presentation.png')});
 await tile.locator('[data-player=next]').evaluate(b=>b.click());await slide.getByText('Slide Two',{exact:true}).waitFor({timeout:15000});
 await tile.locator('[data-player=previous]').evaluate(b=>b.click());await slide.getByText('Welcome, class!',{exact:true}).waitFor();
 assert.equal(calls.filter(c=>c.action==='join').length,1,'deck loaded once');assert.equal(calls.filter(c=>c.action==='presentationAsset').length,1,'media cached across navigation');
 await viewer.locator('.cc-presentation-viewport').click();await student.keyboard.press('ArrowRight');assert.equal(status.slideIndex,0);assert.equal(await slide.getByText('Welcome, class!',{exact:true}).count(),1);
 await teacher.evaluate(()=>{const m=document.querySelector('.presentation-module');m.querySelector('[data-player=next]').click();m.querySelector('[data-player=next]').click();m.querySelector('[data-player=previous]').click();m.querySelector('[data-player=next]').click();});await slide.getByText('Slide Three',{exact:true}).waitFor();assert.equal(status.slideIndex,2);
 await teacher.bringToFront();await tile.locator('[data-player=present]').click({force:true});await teacher.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('.presentation-module').classList.contains('is-tile-fullscreen'));await tile.locator('[data-player=previous]').evaluate(b=>b.click());await student.bringToFront();await slide.getByText('Slide Two',{exact:true}).waitFor();await teacher.evaluate(()=>document.fullscreenElement?document.exitFullscreen():null);
 await teacher.evaluate(()=>{const m=document.querySelector('.presentation-module');m.querySelector('[data-player=next]').click();m.querySelector('[data-player-setting=loop]').click();m.querySelector('.presentation-interval').value='2';m.querySelector('.presentation-interval').dispatchEvent(new Event('change'));m.querySelector('[data-player=play]').click();});await slide.getByText('Welcome, class!',{exact:true}).waitFor({timeout:10000});await tile.locator('[data-player=play]').evaluate(b=>b.click());
 // A late join immediately receives the current slide, not slide one.
 await tile.locator('[data-player=next]').evaluate(b=>b.click());await slide.getByText('Slide Two',{exact:true}).waitFor();await student.getByRole('button',{name:'Back to Profile',exact:true}).click();await student.getByRole('button',{name:'Enter Board',exact:true}).click();await slide.getByText('Slide Two',{exact:true}).waitFor();
 await student.setViewportSize({width:390,height:844});assert(await viewer.evaluate(el=>el.scrollWidth<=el.clientWidth));
 await teacher.evaluate(()=>document.querySelector('.presentation-module')._classConnectSession.end());await viewer.waitFor({state:'detached'});await student.getByRole('button',{name:'Enter Board',exact:true}).waitFor();assert(!await student.getByRole('button',{name:'Enter Board',exact:true}).evaluate(b=>b.classList.contains('is-live')));
 await teacher.evaluate(()=>{const m=document.querySelector('.presentation-module');m.style.width='300px';m.style.height='230px';});await tile.hover();assert(await tile.evaluate(m=>{const r=m.getBoundingClientRect(),c=m.querySelector('.presentation-tile-controls').getBoundingClientRect();return c.left>=r.left&&c.right<=r.right;}));assert.equal(await tile.locator('.presentation-classconnect-button').innerText(),'','tile control is icon only');
 async function restart(){await teacher.evaluate(()=>TeacherTilesBoardSessions.presentation(document.querySelector('.presentation-module')));await teacher.getByRole('button',{name:/ClassConnect Start a class session/}).click();await teacher.getByRole('button',{name:/Owls.*1 students/}).click();await teacher.waitForFunction(()=>document.querySelector('.presentation-module')._classConnectSession?.active);await student.getByRole('button',{name:'Enter Board',exact:true}).click();await viewer.waitFor();}
 // Deleting is undoable in the app: cleanup is deferred, so observe actual removal.
 await restart();await tile.locator('.module-delete').evaluate(b=>b.click());await viewer.waitFor({state:'detached'});assert.equal(status.active,false);assert.equal(await tile.count(),0);
 await teacher.evaluate(()=>{const m=createModule('presentation',500,150,{record:false});m._boardSetState({presentationId:'lesson'});});await teacher.waitForFunction(()=>document.querySelector('.presentation-tile-count')?.textContent==='1 / 3');
 await restart();await teacher.bringToFront();await teacher.goto(base+'left.html');await student.bringToFront();await viewer.waitFor({state:'detached'});assert.equal(status.active,false);assert.equal(exitRequests.length,1,'navigation sends exactly one authenticated exit request');
 assert.deepEqual(errors,[]);console.log('Live presentation browser checks passed: deletion, page departure, icon-only button, choice UI, shared renderer, media cache, forward/back, rapid navigation, fullscreen, autoplay loop, late join, mobile, end.');
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exit(1)});
