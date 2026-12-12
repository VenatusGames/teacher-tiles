const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    page.setDefaultTimeout(8000);
    // Exercise the real auth UI and dialog, replacing only Firebase startup and billing.
    const auth = fs.readFileSync('firebase-auth.js', 'utf8')
      .replace(/^initializeFirebaseAuth\(\);/m, '')
      .replace('setupSubscriptionManagement(callShopFunction,', 'setupSubscriptionManagement(async () => ({subscriptions: []}),');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'tiles.test') return route.abort();
      if (url.pathname === '/firebase-auth.js') {
        return route.fulfill({contentType: 'text/javascript', body: auth + `
          window.setAnnouncements = items => entrance.update(items, {first:1,second:2});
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
      const file = path.join(process.cwd(), url.pathname === '/' ? 'index.html' : url.pathname);
      return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({path: file}) : route.abort();
    });
    await page.goto('https://tiles.test/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.showTestAccount);
    await page.evaluate(() => {
      document.getElementById('teachertiles-intro')?.remove();
      window.showTestAccount(false);
    });
    const profile = page.locator('#profile-toggle');
    await profile.hover();
    await page.waitForFunction(()=>document.querySelector('#profile-toggle .upcoming-control__tooltip')?.innerText==='Profile & Tools');
    assert.equal(await profile.locator('.upcoming-control__tooltip').innerText(), 'Profile & Tools');
    const launch = await profile.boundingBox();
    const boards = await page.locator('#boards-toggle').boundingBox();
    assert(launch.y === boards.y && launch.x + launch.width <= boards.x);
    await profile.click();
    await page.evaluate(() => window.setAnnouncements([
      {id:'first',active:true,createdAt:1,title:'First announcement',message:'One'},
      {id:'second',active:true,createdAt:2,title:'Second announcement',message:'Two'}
    ]));
    await page.click('#profile-announcements');
    for (const title of ['First announcement','Second announcement']) {
      assert.equal(await page.innerText('.entrance-dialog h2'),title);
      assert(await page.isVisible('#profile-modal'));
      await page.click('.entrance-dialog footer button');
    }
    assert(await page.isHidden('.entrance-dialog'));
    assert(await page.isVisible('#profile-modal'));
    await page.evaluate(() => window.setAnnouncements([]));
    await page.click('#profile-announcements');
    await page.click('.entrance-dialog footer button');
    assert(await page.isVisible('#profile-modal'));
    const rows = await page.locator('.profile-tools .profile-tool-button').evaluateAll(buttons => buttons.map(b => b.offsetTop));
    assert.deepEqual(rows, [rows[0], rows[0], rows[0], rows[3], rows[3], rows[3]]);
    assert(rows[0] < rows[3]);
    assert.equal(await page.textContent('#profile-plan-name'), 'Basic');
    await page.click('#profile-manage-subscription');
    await page.waitForSelector('.subscription-dialog[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.subscription-dialog', {state: 'hidden'});
    assert(await page.isVisible('#profile-modal'));
    await page.click('#profile-manage-subscription');
    await page.waitForSelector('.subscription-upgrade:visible');
    assert.equal(await page.innerText('.subscription-current strong'), 'Basic');
    await page.click('.subscription-upgrade');
    await page.waitForSelector('#shop-subscribe-preview:focus');
    assert(await page.isHidden('#profile-modal'));
    await page.click('#shop-close');
    await page.waitForSelector('#shop-modal', {state:'hidden'});
    await profile.click();
    await page.evaluate(() => window.showTestAccount(true));
    await page.click('#profile-manage-subscription');
    await page.waitForSelector('.subscription-empty');
    assert.equal(await page.innerText('.subscription-current strong'), 'Premium');
    assert(await page.isHidden('.subscription-upgrade'));
    await page.keyboard.press('Escape');
    assert.equal(await page.textContent('#profile-plan-name'), 'Premium');
    await page.setViewportSize({width:1920,height:1080});
    assert((await page.locator('#profile-signed-in').boundingBox()).width>1450);
    await page.click('#profile-help-button');
    await page.waitForSelector('[data-settings-pane=help].is-active');
    assert((await page.locator('[data-settings-pane=help]').boundingBox()).width>1150);
    await page.click('.settings-panel__close');
    await profile.hover();
    await profile.click();
    const coinSize=el=>[el.offsetWidth,el.offsetHeight,el.textContent.trim()];
    const profileCoins=await page.locator('#profile-coin-card').evaluate(coinSize);
    await page.click('#profile-redeem-code');
    await page.waitForSelector('.shop-redeem-dialog[open]');
    await page.click('.shop-redeem-dismiss');
    assert.deepEqual(await page.locator('#shop-coins-button').evaluate(coinSize),profileCoins);
    await page.click('#shop-close');
    await profile.hover();
    await profile.click();
    for (const width of [2560, 960, 781, 620, 390, 320]) {
      await page.setViewportSize({width, height: 800});
      const overflow = await page.locator('.profile-panel__header,.profile-panel__body,.profile-tools,.profile-account-card,.profile-tool-button,.profile-link')
        .evaluateAll(nodes => nodes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className));
      assert.deepEqual(overflow, [], 'Profile overflow at ' + width + 'px');
    }
    const signOut=await page.locator('#profile-signout').boundingBox();
    const patches=await page.locator('.profile-badge-showcase').boundingBox();
    assert(signOut.y>=patches.y+patches.height);
    assert(Math.abs(signOut.x+signOut.width/2-patches.x-patches.width/2)<1);
    await page.click('#profile-open-shop');
    await page.waitForSelector('#shop-modal:not([hidden])');
    assert(await page.isHidden('#profile-modal'));
    console.log('PASS: profile launchers, tool grid, plan changes, dialog, responsive sizing and shop navigation');
  } finally {
    await browser.close();
  }
})();
