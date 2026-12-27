// Local board shell with a private-document fixture. No calls reach Firebase.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='tiles.test'||/firebase-auth|sandbox\/board-gate/.test(url.pathname))return route.abort();
    const file=path.join(process.cwd(),url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
    if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  });
  await page.addInitScript(()=>{
    const books=Array.from({length:4},(_,i)=>({id:'book'+i,name:'Book '+i,blocks:[]}));
    localStorage.setItem('teachertiles-lesson-planners-v2',JSON.stringify(books));
  });
  await page.goto('https://tiles.test/');
  await page.waitForFunction(()=>window.TeacherTilesPresentations&&window.TeacherTilesLessonPlanner);
  await page.evaluate(()=>{
    document.querySelector('#teachertiles-intro')?.remove();
    document.documentElement.classList.remove('sandbox-access-locked');
    document.getElementById('profile-modal').hidden=true;
    window.TeacherTilesAccount={state:{ready:true,subscriptionActive:false}};
    window.store={};window.reads=0;
    window.sdk={
      doc:(_,users,id)=>id,
      onSnapshot:(target,fn)=>{
        reads++;window.listen=fn;
        queueMicrotask(()=>fn({data:()=>store[target]}));
        return ()=>{};
      },
      runTransaction:async(_,callback)=>callback({
        get:async target=>({data:()=>store[target]}),
        set:(target,patch)=>{store[target]={...store[target],...patch};listen({data:()=>store[target]});}
      }),
      deleteDoc:async target=>{delete store[target];listen({data:()=>null});}
    };
    TeacherTilesPlanAccess.setUser('one',sdk,{});
    TeacherTilesPlanAccess.get('boards',[{id:'a'},{id:'b'}]);
    if(reads!==0)throw Error('An under-limit library caused a read');
    TeacherTilesLessonPlanner.open();
  });
  const dialog=page.locator('.basic-choices[open]');
  async function choose(ids){
    await dialog.waitFor();
    for(const i of ids)await dialog.locator('section button').nth(i).click();
    await dialog.locator('.basic-confirm').click();
    await dialog.waitFor({state:'detached'});
  }
  async function checkUpgrade(selector,used,perk){
    const capacity=page.locator(selector);
    assert.equal(await capacity.locator('strong').innerText(),used);
    assert.equal(await capacity.locator('.library-plan').innerText(),'Basic');
    assert.equal(await capacity.locator('.library-perk').innerText(),perk);
    await capacity.getByRole('button',{name:'Upgrade',exact:true}).click();
    await page.locator('.shop-support-dialog[open] .plan-options').waitFor();
    await page.keyboard.press('Escape');
  }
  await choose([1,3]);
  await checkUpgrade('#lesson-planner-library-limit','4 / 2 Planners','Up to 10 planners with Premium');
  assert.deepEqual(await page.evaluate(()=>TeacherTilesLessonPlanner.getPlanners().map(p=>p.id)),['book1','book3']);
  assert.equal(await page.locator('.planner-book-card.plan-locked-card').count(),2);
  await page.evaluate(()=>{
    TeacherTilesLessonPlanner.close();
    const items=Array.from({length:7},(_,i)=>({id:'deck'+i,title:'Lesson '+i,slideCount:2}));
    window.TeacherTilesAuth={user:{uid:'one'},call:async(_,data)=>{
      if(data.action!=='list')throw Error('Unexpected deck read');
      return {data:{items}};
    }};
    return TeacherTilesPresentations.open();
  });
  await choose([0,2,3,4,6]);
  await checkUpgrade('#presentations-tool .pres-limit','7 / 5 Presentations','Unlimited with Premium');
  assert.equal(await page.locator('.pres-library-card.plan-locked-card').count(),2);
  assert.match(await page.evaluate(()=>TeacherTilesPresentations.viewerLoad('deck1').catch(e=>e.message)),/locked/);
  const src=fs.readFileSync('firebase-auth.js','utf8');
  const extract=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
  await page.addScriptTag({content:`(()=>{
    const boardList=[{id:'A',name:'Blue'},{id:'B',name:'Red'},{id:'C',name:'Green'}];
    const activeBoardId='A',boardsGrid=document.querySelector('#boards-grid'),boardsLoading=document.querySelector('#boards-loading');
    const boardUiText=(_,v)=>v,boardHasConflict=()=>false,sortBoards=a=>a,shopAccountState={};
    ${extract('function membershipBoardLimit()', '\n')}
    ${extract('function updateBoardCapacity()', 'window.addEventListener(')}
    const createBoardPreview=()=>document.createElement('div'),createNewBoardCard=()=>document.createElement('button');
    ${extract('function boardPlan()', 'function enforceBoardPlan()')}
    ${extract('function createBoardCard(board)', 'function createNewBoardCard()')}
    ${extract('function renderBoards()', 'async function openBoardsView()')}
    document.querySelector('#boards-view').hidden=false;
    document.querySelector('#boards-view').removeAttribute('aria-hidden');
    document.querySelector('#presentations-tool').hidden=true;
    window.addEventListener('teachertiles:accountchange',updateBoardCapacity);
    window.addEventListener('teachertiles:planchoices',renderBoards);
    renderBoards();
  })();`});
  await choose([1,2]);
  await checkUpgrade('#boards-capacity','3 / 2 Boards','Up to 20 boards with Premium');
  await page.evaluate(()=>{document.querySelector('#presentations-tool').hidden=false;});
  assert.equal(await page.locator('.board-card.plan-locked-card').count(),1);
  assert.deepEqual(await page.evaluate(()=>store.one.boards),['B','C']);
  assert.equal(await page.evaluate(()=>reads),1);
  await page.evaluate(()=>{
    TeacherTilesPlanAccess.setUser('two',sdk,{});
    TeacherTilesPlanAccess.setUser('one',sdk,{});
    TeacherTilesPlanAccess.get('boards',[{id:'C'},{id:'B'},{id:'A'}]);
  });
  assert.equal(await page.evaluate(()=>TeacherTilesPlanAccess.get('boards',[{id:'C'},{id:'B'},{id:'A'}]).allowed('A')),false);
  await page.evaluate(()=>{
    TeacherTilesAccount.state.subscriptionActive=true;
    window.dispatchEvent(new Event('teachertiles:accountchange'));
  });
  assert.equal(await page.evaluate(()=>store.one),undefined);
  assert.equal(await page.locator('#boards-capacity strong').textContent(),'3 / 20 Boards');
  assert.equal(await page.locator('#presentations-tool .pres-limit strong').textContent(),'7 / ∞ Presentations');
  assert.equal(await page.locator('#boards-capacity .library-upgrade,#presentations-tool .library-upgrade').count(),0);
  assert.equal(await page.locator('.board-card.plan-locked-card,.pres-library-card.plan-locked-card').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: Basic selections for planners, presentations and boards, private sync, reordering, renewal.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
