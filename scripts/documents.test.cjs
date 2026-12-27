const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:1366,height:824}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,190));});
  page.setDefaultTimeout(4000);
  try{
    await page.route('**/*',r=>{
      const u=new URL(r.request().url()),f=path.resolve('.','.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
      return u.hostname==='localhost'&&f.startsWith(process.cwd()+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort();
    });
    await page.goto('http://localhost/',{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(2200);
    // Exercise the real envelope code with a disposable key. No Firebase calls.
    const auth=fs.readFileSync('firebase-auth.js','utf8');
    await page.addScriptTag({content:'(async()=>{const currentUser={uid:"local-owner"}, key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]), requestAutomaticClassKey=async()=>{}, getClassEncryptionKey=async()=>key;'+
      auth.slice(auth.indexOf('function base64ToBytes'),auth.indexOf('function legacyClassEncryptionKeyBytes'))+
      auth.slice(auth.indexOf('async function documentCipher'),auth.indexOf('async function decryptClassesValue'))+
      'window.testDocumentCipher=documentCipher;})();'});
    await page.waitForFunction(()=>!!window.testDocumentCipher);
    await page.evaluate(()=>{
      const items=new Map();window.testFiles=items;
      const user={uid:'local-owner'};
      window.TeacherTilesAccount={state:{ready:true,signedIn:true,userId:user.uid,subscriptionActive:false}};
      window.TeacherTilesAuth={user,documentCipher:testDocumentCipher,openProfile:()=>{document.getElementById('profile-modal').hidden=false;},
        async call(name,{action,id,body,title,kind,expectedRevision}){
          if(name!=='documents')throw Error(name);
          if(action==='list')return {data:{items:[...items.values()].map(({body,...metadata})=>metadata),cursor:null}};
          if(action==='load')return {data:items.get(id)};
          if(action==='delete'){items.delete(id);return {data:{}};}
          if(action==='save'&&expectedRevision!==items.get(id).revision)throw Error('Revision conflict');
          const data={id,title,kind,revision:expectedRevision+1,updatedAt:Date.now()};
          items.set(id,{...data,body});
          return {data};
        }};
      window.TeacherTilesPlanAccess.setUser(user.uid);
      document.getElementById('profile-forms-documents-button').click();
    });
    const tool=page.locator('#documents-tool');
    const btn=name=>tool.getByRole('button',{name,exact:true});
    const template=name=>tool.locator('.docs-templates').getByRole('button',{name,exact:true}).click();
    const back=()=>tool.locator('header button').first().click();
    const rename=name=>tool.getByLabel('File name').fill(name);
    const first=()=>tool.locator('.docs-card-open').first().click();
    await tool.locator('.docs-template:enabled').first().waitFor();

    await page.evaluate(()=>{window.print=()=>{window.printOutput=document.querySelector('.docs-print')?.textContent;};});
    const checkPrint=async expected=>{
      await btn('Print').click();
      assert.ok(await page.evaluate(text=>window.printOutput?.includes(text),expected));
    };


    const presets=tool.locator('.docs-templates');
    const rowCapacity=()=>presets.evaluate(n=>Number(getComputedStyle(n).getPropertyValue('--preset-count')));
    assert.equal(await rowCapacity(),8);
    assert.ok(await presets.evaluate(n=>{
      const a=n.children[8].getBoundingClientRect(),b=n.getBoundingClientRect();
      return a.top<b.bottom&&a.bottom>b.bottom;
    }));
    await btn('Next presets').click();
    await tool.locator('.docs-vertical-pager span').getByText('2 / 2').waitFor();
    await btn('Services').click();
    for(const name of ['IEP Builder','504 Builder'])assert.ok(await btn(name+' · Coming Soon').isDisabled());
    await btn('Blank Templates').click();
    assert.equal(await presets.locator('button').count(),3);
    await btn('Upgrade').click();
    await page.getByText('Save More Documents',{exact:true}).waitFor();
    await page.locator('.support-close:visible').click();
    await btn('Privacy & Guidance').click();
    const terms=await page.locator('#terms-forms-documents p').allTextContents();
    assert.equal(terms.length,3);
    assert.deepEqual(await page.locator('.docs-dialog p').allTextContents(),terms);
    await page.locator('.docs-dialog').getByLabel('Close').click();
    await page.setViewportSize({width:390,height:820});
    await btn('Checklists').click();
    assert.equal(await rowCapacity(),3);
    await template('Weekly Tracker');
    await page.setViewportSize({width:1366,height:824});
    const marked=()=>tool.locator('.docs-matrix input:checked');
    const row=tool.locator('.docs-matrix tbody tr').first();
    await row.locator('input').nth(1).check();
    await row.locator('input').nth(2).check();
    await btn('Edit Fields').click();
    await tool.getByLabel('Row 1',{exact:true}).fill('Independent reading');
    await btn('Fill In').click();
    assert.equal(await marked().count(),2);
    await btn('Preview').click();
    const preview=tool.locator('.docs-preview .docs-page');
    assert.equal(await preview.count(),1);
    assert.match(await preview.textContent(),/Independent reading/);
    await checkPrint('Independent reading');
    const downloaded=page.waitForEvent('download',{timeout:10000});
    await btn('Save PDF').click();
    const download=await downloaded;
    assert.equal(download.suggestedFilename(),'Weekly Tracker.pdf');
    assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-');
    await back();
    await first();
    assert.equal(await marked().count(),2);
    await back();
    await btn('Use as Template').click();
    assert.equal(await marked().count(),0);
    assert.match(await row.innerText(),/Independent reading/);
    await back();
    await tool.locator('.docs-card').first().getByLabel('Delete',{exact:true}).click();
    await page.locator('.docs-dialog').getByText('Delete File',{exact:true}).click();
    await page.waitForFunction(()=>testFiles.size===0);
    await btn('Observations').click();
    await template('Observation Checklist');
    await row.locator('input').nth(1).check();
    await row.locator('input').nth(2).check();
    assert.equal(await marked().count(),1);
    await tool.getByLabel('Notes',{exact:true}).fill('Line of notes\n'.repeat(80)+'End of notes');
    await btn('Preview').click();
    assert.ok(await preview.count()>=3);
    assert.match(await preview.last().textContent(),/End of notes/);
    await back();
    await tool.locator('.docs-card').first().getByLabel('Delete',{exact:true}).click();
    await page.locator('.docs-dialog').getByText('Delete File',{exact:true}).click();
    await page.waitForFunction(()=>testFiles.size===0);
    await btn('All').click();
    console.log('Preset shelf, privacy, check grids, preview, print and PDF ok');
    await template('FBA Worksheet');
    await rename('Reading supports');
    await tool.getByLabel('Student reference',{exact:true}).fill('Example-4');
    await btn('+ Add Entry').click();
    await tool.getByLabel('Observed behavior',{exact:true}).nth(1).fill('Raised hand');
    await btn('Edit Fields').click();
    await btn('+ Checkbox').click();
    await tool.getByLabel('Field label').last().fill('Follow-up scheduled');
    await btn('Fill In').click();
    await tool.getByLabel('Follow-up scheduled').check();
    await checkPrint('Raised hand');
    await btn('Save').click();
    await tool.getByText('Saved',{exact:true}).waitFor();
    await back();
    await first();
    assert.equal(await tool.getByLabel('Student reference',{exact:true}).inputValue(),'Example-4');
    assert.equal(await tool.getByLabel('Observed behavior',{exact:true}).nth(1).inputValue(),'Raised hand');
    assert.equal(await tool.getByLabel('Follow-up scheduled').isChecked(),true);
    await back();
    await btn('Use as Template').click();
    assert.equal(await tool.getByLabel('Student reference',{exact:true}).inputValue(),'');
    assert.equal(await tool.getByLabel('Follow-up scheduled').isChecked(),false);
    await back();
    console.log('forms ok');
    await template('Blank Document');
    await rename('Morning routine');
    const text=tool.locator('.richtext-editor');
    await text.fill('First step');
    await text.press('Control+a');
    await tool.locator('[data-rich-command=bold]').click();
    await back();
    await tool.locator('.docs-card-open').first().waitFor();
    await first();
    await checkPrint('First step');
    assert.equal(await text.innerText(),'First step');
    assert.match(await text.innerHTML(),/bold|<b>|strong|700/i);
    await back();
    console.log('text ok');
    await template('Spreadsheet');
    await rename('Weekly totals');
    const cell=ref=>tool.locator('[data-cell="'+ref+'"]');
    await cell('A1').fill('12');
    await cell('B1').fill('=A1*2');
    await cell('C1').click();
    await checkPrint('24');
    assert.equal(await cell('B1').inputValue(),'24');
    await back();
    await first();
    assert.equal(await cell('B1').inputValue(),'24');
    await back();
    console.log('sheet ok');

    await template('BOSS-Style');
    await rename('Morning engagement');
    await btn('Start Timer').click();
    await btn('Active').click();
    await btn('Preview').click();
    await btn('Fill In').click();
    assert.equal(await btn('Active').getAttribute('aria-pressed'),'true');
    assert.ok(await btn('Start Timer').isVisible());
    await btn('Start Timer').click();
    for(let i=0;i<5;i++){
      await btn(i%2?'Neither':'Active').click();
      if(i===1)await btn('Verbal').click();
      if(i===4)await btn('Direct instruction').click();
      await btn('Record & Next').click();
    }
    await btn('Pause').click();
    await btn('Skip').click();
    assert.match(await tool.innerText(),/50% engaged/);
    assert.match(await tool.innerText(),/100% engaged/);
    await back();
    await first();
    assert.match(await tool.innerText(),/Skipped · 1/);
    await back();
    console.log('intervals ok');

    await template('Observation');
    await rename('Observation copy');
    await back();
    await template('Blank Document');
    await page.getByText('Save More Documents',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>testFiles.size),5);
    await page.locator('.support-close:visible').click();
    await tool.locator('.docs-card').first().getByLabel('Delete',{exact:true}).click();
    await page.locator('.docs-dialog').getByText('Delete File',{exact:true}).click();
    await page.waitForFunction(()=>testFiles.size===4);
    assert.equal(await tool.locator('.docs-card').count(),4);
    await back();
    console.log('Basic shared limit ok');

    await page.evaluate(()=>{
      document.getElementById('profile-modal').hidden=true;
      boardCamera.x=0;boardCamera.y=0;boardCamera.scale=1;applyBoardCamera();
      window.TeacherTilesAccount.state.subscriptionActive=true;
      window.richTest=createModule('richtext',360,340);
      window.sheetTest=createModule('spreadsheet',950,340);
      Object.assign(richTest.style,{left:'40px',top:'80px',width:'560px'});
      Object.assign(sheetTest.style,{left:'680px',top:'80px',width:'600px'});
    });
    for(const kind of ['richtext','spreadsheet']){
      const tile=page.locator('.module.'+kind+'-module').first();
      await tile.hover();
      await tile.locator('.docs-tile-button').click();
      await page.locator('.docs-dialog').getByText('Open from Documents').click();
      if(kind==='richtext')await btn('Morning routine').click();
      else await btn('Weekly totals').click();
      await tool.waitFor({state:'hidden'});
      if(kind==='richtext')assert.match(await tile.locator('.richtext-editor').innerHTML(),/First step/);
      else assert.equal(await tile.locator('[data-cell=B1]').inputValue(),'24');
      await tile.hover();
      await tile.locator('.docs-tile-button').click();
      await page.locator('.docs-dialog input').fill('Board '+kind);
      await page.locator('.docs-dialog').getByText('Save to Documents').click();
      await page.locator('.docs-dialog').getByText('Saved to your private library.').waitFor();
      await page.locator('.docs-dialog').getByLabel('Close').click();
    }
    assert.equal(await page.evaluate(()=>testFiles.size),6);
    console.log('board ok');

    const capture=await page.evaluate(()=>JSON.stringify(TeacherTilesBoard.capture()));
    assert.ok(capture.includes('First step'));
    assert.ok(capture.includes('=A1*2'));
    assert.ok(!capture.includes('Example-4'));
    assert.equal(await page.evaluate(()=>JSON.stringify([...testFiles.values()]).includes('Morning routine')),false);
    await page.evaluate(()=>TeacherTilesDocuments.open());
    await btn('Reading supports').click();
    await tool.getByLabel('Student reference',{exact:true}).waitFor();
    await page.evaluate(()=>{
      window.TeacherTilesAuth.user=null;
      window.dispatchEvent(new Event('teachertiles:authchange'));
    });
    await tool.waitFor({state:'hidden'});
    assert.equal(await tool.innerText(),'');
    console.log('private library and board separated');

    await page.route('http://localhost/portal.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('sandbox/portal.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')}));
    await page.goto('http://localhost/portal.html',{waitUntil:'domcontentloaded'});
    await page.evaluate(async()=>{
      const shell=document.querySelector('.portal-shell');
      shell.hidden=false;shell.inert=false;
      document.getElementById('portal-home').hidden=false;
      document.getElementById('portal-status').closest('main').hidden=true;
      const {createInsights}=await import('/sandbox/insights.js');
      window.insightCalls=0;
      const now=Date.now();
      const dashboard=createInsights(async name=>{
        window.insightCalls++;
        return {data:{asOf:now,contentAsOf:now,totalDocuments:42,totalBoards:90,totalPresentations:17,totalPlanners:85,history:[{at:now-3600000,contentAsOf:now-3600000,totalDocuments:39}]}};
      });
      await dashboard.load();
    });
    const chart=page.locator('.overview-content');
    const tab=chart.locator('[data-value=documents]');
    assert.equal(await tab.locator('strong').innerText(),'42');
    await tab.click();
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    assert.match(await chart.innerText(),/Documents, spreadsheets and forms/);
    assert.equal(await page.evaluate(()=>window.insightCalls),1);
    console.log('Saved Content tab ok');

    assert.deepEqual(errors,[]);
    console.log('PASS Documents workflow');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
