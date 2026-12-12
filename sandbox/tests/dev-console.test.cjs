const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE||'playwright');

const root=path.resolve(__dirname,'../..');
(async () => {
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Use real board and shop controls with an isolated developer account.
    const auth = fs.readFileSync(path.join(root,'firebase-auth.js'), 'utf8')
      .replace(/^initializeFirebaseAuth\(\);/m, '')
      .replace('setupSubscriptionManagement(callShopFunction,', 'setupSubscriptionManagement(async () => ({subscriptions: []}),');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'tiles.test') return route.abort();
      if (url.pathname === '/firebase-auth.js') {
        return route.fulfill({contentType: 'text/javascript', body: auth + `
          window.previewCalls=[];
          window.TeacherTilesAuth.call=async (...args)=>previewCalls.push(args);
          window.showTestAccount = (subscriptionActive) => {
            currentUser = {uid: 'fixture'};
            document.getElementById('profile-auth-loading').hidden = true;
            signedInState.hidden = false;
            profileCoinCard.hidden = false;
            profileDisplayName.textContent = 'Jordan Parker-Sanchez Williams';
            profileEmail.textContent = 'jordan.parker-sanchez.williams@school.example.org';
            profileAvatar.src = fallbackAvatarData(profileDisplayName.textContent);
            publishShopAccount({ready: true, signedIn: true, subscriptionActive, coinBalance: 2710});
          };
        `});
      }
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path: file}) : route.abort();
    });

    const panel=page.locator('#sandbox-dev-console');
    async function loadBoard(){
      await page.goto('https://tiles.test/',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.showTestAccount);
      await page.evaluate(async()=>{
        document.getElementById('teachertiles-intro')?.remove();
        window.showTestAccount(false);
        window.TeacherTilesAdminAccess={required:true,developer:true};
        await import('/sandbox/dev-console.js');
      });
      await page.click('#sandbox-dev-console-toggle');
      await panel.waitFor();
    }
    async function balance(expected){
      const balances=await page.evaluate(()=>[TeacherTilesAccount.state.coinBalance,
        ...['profile','shop'].map(id=>document.getElementById(id+'-coin-balance').textContent)]);
      assert.deepEqual(balances,[expected,expected.toLocaleString(),expected.toLocaleString()]);
    }
    await loadBoard();
    const homepage=panel.getByRole('link',{name:'Preview Dev Homepage'});
    assert.equal(await homepage.getAttribute('href'),'./home.html');
    assert.equal(await homepage.getAttribute('target'),'_blank');
    assert(await homepage.evaluate(link=>link.previousElementSibling.matches('.sandbox-portal-return')));
    // The preview opens a new tab. Keep its requests within this fixture.
    await page.context().route('**/*',route=>route.request().url()==='https://tiles.test/home.html'
      ? route.fulfill({path:path.join(root,'home-site/index.html')}) : route.abort());
    const [preview]=await Promise.all([page.waitForEvent('popup'),homepage.click()]);
    await preview.waitForURL('https://tiles.test/home.html',{waitUntil:'domcontentloaded'});
    assert(await preview.locator('.hero-brand-art').count());
    assert(await panel.isVisible());
    await preview.close();
    await balance(2710);
    await page.click('#sandbox-reset-coins');
    await balance(0);
    await page.evaluate(()=>{window.showTestAccount(false);window.dispatchEvent(new Event('teachertiles:shopownershipchange'));});
    await balance(0);
    assert.equal(await page.evaluate(async()=>{
      try{await TeacherTilesAccount.purchase('example',125);}catch(error){return error.details?.shortfall;}
    }),125);
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    await loadBoard();
    await balance(0);
    await page.click('#sandbox-reset-coins');
    await balance(999999);
    await page.evaluate(()=>TeacherTilesAccount.purchase('example',125));
    assert(await page.evaluate(()=>TeacherTilesAccount.owns('example')));
    await page.click('#sandbox-reset-coins');
    await balance(0);
    assert(await page.evaluate(()=>TeacherTilesAccount.owns('example')));
    await page.click('#sandbox-reset-owned-items');
    assert(!await page.evaluate(()=>TeacherTilesAccount.owns('example')));
    await balance(0);
    await page.click('label[for=sandbox-unlimited-coins]');
    await balance(2710);
    await page.click('label[for=sandbox-test-members]');
    assert(await page.evaluate(()=>TeacherTilesSandbox.testMembersEnabled));
    await page.click('label[for=sandbox-active-subscription]');
    assert(await page.evaluate(()=>TeacherTilesAccount.state.subscriptionActive));
    assert(await page.evaluate(()=>previewCalls.every(([name])=>name==='setDeveloperSubscriptionPreview')));
    for(const [width,height] of [[390,750],[320,540],[780,380]]){
      await page.setViewportSize({width,height});
      assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await homepage.scrollIntoViewIfNeeded();
      const portalBox=await panel.locator('.sandbox-portal-return').boundingBox();
      const homepageBox=await homepage.boundingBox();
      assert(homepageBox.y>=portalBox.y+portalBox.height);
      assert.equal(homepageBox.width,portalBox.width);
    }
    await page.click('.sandbox-dev-console__close');
    await page.setViewportSize({width:1280,height:900});
    await page.evaluate(()=>{TeacherTilesShop.previewCoinCelebration=value=>{window.testPreview=value};});
    await page.click('#sandbox-dev-console-toggle');
    await page.click('#sandbox-play-coin-animation');
    await page.waitForFunction(()=>window.testPreview===500);
    await balance(2710);
    assert(await panel.isHidden());
    assert.deepEqual(errors,[]);
    console.log('PASS: Dev Console controls, zero balance, refresh, refill, account restoration and mobile layout');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
