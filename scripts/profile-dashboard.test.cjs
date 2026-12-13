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
      .replace('setupProfileStats(() => currentUser, callShopFunction,',
        "setupProfileStats(() => currentUser, async (name,data) => {window.likesCalls.push([name,data]);return {likes:1234,earnedPatches:{beloved:{awardedAt:Date.now()}}}},")
      .replace('setupSubscriptionManagement(callShopFunction,', 'setupSubscriptionManagement(async () => ({subscriptions: []}),');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname !== 'tiles.test') return route.abort();
      if (url.pathname === '/firebase-auth.js') {
        return route.fulfill({contentType: 'text/javascript', body: auth + `
          window.submitTemplate = async (patch = 'template-creator') => {
            const original = {functionsSdk, cloudFunctions};
            functionsSdk = {httpsCallable: () => async () => ({data: {
              status:'pending', earnedPatches:{[patch]:{awardedAt:Date.now()}}
            }})};
            cloudFunctions = {};
            try { await callShopFunction('boardTemplates', {action:'submit'}); }
            finally { ({functionsSdk,cloudFunctions} = original); }
          };
          window.likesCalls=[];
          window.batches=[];
          window.startProfileFixture=()=>startSiteActivity(()=>currentUser,async(name,data)=>{
            if(name!=='recordSiteActivity')throw Error(name);
            const batch=data.profilePlacements;
            if(!batch)return {data:{}};
            if(!batch.tiles && !batch.stickers)return {data:{profileAck:batch.id}};
            window.batches.push(batch);
            return {data:{profileTotals:{tiles:100,stickers:1000},profileAck:batch.id,
              earnedPatches:{'tile-layer':{awardedAt:Date.now()},stickerer:{awardedAt:Date.now()}}}};
          },profileStats);
          window.setAnnouncements = items => entrance.update(items, {first:1,second:2});
          window.showTestAccount = (subscriptionActive) => {
            currentUser = {uid: 'fixture',metadata:{creationTime:'2025-03-01T12:00:00Z'}};
            profileStats.update('fixture',{profileTotals:{tiles:99,stickers:999}});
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
    const creator = page.locator('.profile-badge--template-creator');
    assert.doesNotMatch(await creator.getAttribute('class'), /coming-soon/);
    assert.match(await creator.getAttribute('aria-label'), /Locked/);
    await page.evaluate(() => window.submitTemplate());
    assert.match(await creator.getAttribute('aria-label'), /Earned/);
    const artist = page.locator('.profile-badge--template-artist');
    assert.doesNotMatch(await artist.getAttribute('class'), /coming-soon/);
    assert.doesNotMatch(await artist.getAttribute('aria-label'), /Coming Soon/);
    assert.match(await artist.getAttribute('aria-label'), /Locked/);
    await page.evaluate(() => window.submitTemplate('template-artist'));
    assert.match(await artist.getAttribute('aria-label'), /Earned/);
    await page.click('#profile-display-name');
    const stats = page.locator('#profile-stats');
    assert.equal(await stats.locator('[data-likes]').innerText(), '1,234');
    assert.equal(await stats.locator('[data-tiles]').innerText(), '99');
    assert.equal(await stats.locator('[data-stickers]').innerText(), '999');
    assert.match(await stats.locator('[data-joined]').innerText(), /March 1, 2025/);
    await page.keyboard.press('Escape');
    assert(await page.isVisible('#profile-modal'));
    await page.evaluate(()=>{
      window.stopProfileFixture=window.startProfileFixture();
      createModule('clock',110,110);
      createStickerModule({emoji:'⭐'},120,120);
      undoBoardAction();
      redoBoardAction();
    });
    await page.waitForFunction(()=>window.batches.length);
    assert.deepEqual(await page.evaluate(()=>window.batches.map(b=>[b.tiles,b.stickers])),[[1,1]]);
    await page.click('#profile-avatar');
    assert.equal(await stats.locator('[data-tiles]').innerText(), '100');
    assert.equal(await stats.locator('[data-stickers]').innerText(), '1,000');
    assert.deepEqual(await page.evaluate(()=>window.likesCalls),[['boardTemplates',{action:'profile-likes',hasTemplateCreator:true,hasTemplateArtist:true}]]);
    for (const patch of ['tile-layer','stickerer','beloved','template-creator','template-artist']) {
      const badge = page.locator('.profile-badge--'+patch);
      assert.doesNotMatch(await badge.getAttribute('class'), /locked|coming-soon/);
      assert.match(await badge.getAttribute('aria-label'), /Earned/);
    }
    await stats.locator('button').click();
    await page.evaluate(()=>window.stopProfileFixture());
    // Exercise the shared appearance document without making network requests.
    const original=await page.evaluate(async()=>{
      const initial=document.querySelector('#profile-avatar').src;
      const docs={fixture:{frameId:'ruby'}};
      window.photoStore={docs,reads:0,writes:0,offline:false};
      const sdk={
        doc:(_,collection,id,scope,name)=>[collection,id,scope,name].join('/'),
        async getDoc(path){
          photoStore.reads++;
          const data=docs[path.split('/')[1]];
          return {exists:()=>!!data,data:()=>data};
        },
        deleteField:()=>null,
        async setDoc(path,patch,options){
          if(path!=='users/fixture/private/profileAppearance'||!options.merge)throw Error('Wrong photo target');
          if(photoStore.offline)throw Error('offline');
          photoStore.writes++;
          if(patch.picture===null)delete docs.fixture.picture;
          else Object.assign(docs.fixture,patch);
        }
      };
      window.loadAppearance=id=>TeacherTilesProfileFrames.setUser(id,sdk,{},initial);
      loadAppearance('fixture');
      return initial;
    });
    const photo=page.locator('#profile-photo-dialog');
    const edit=page.locator('#profile-photo-edit');
    const file=photo.locator('input[type=file]');
    const savePhoto=photo.locator('[data-save]');
    const avatars=()=>page.locator('#profile-avatar,#profile-launch-avatar').evaluateAll(nodes=>nodes.map(node=>node.src));
    const cameraVisible = visible => page.waitForFunction(show => {
      const style = getComputedStyle(document.querySelector('#profile-photo-edit'));
      return Number(style.opacity) === Number(show) && (style.pointerEvents !== 'none') === show;
    }, visible);
    await page.hover('#profile-display-name');
    await cameraVisible(false);
    await page.hover('#profile-avatar');
    await cameraVisible(true);
    await edit.hover();
    await cameraVisible(true);
    await page.hover('#profile-display-name');
    await cameraVisible(false);
    await page.locator('#profile-nickname-edit').focus();
    await page.keyboard.press('Shift+Tab');
    await cameraVisible(true);
    await page.keyboard.press('Enter');
    await file.setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from('invalid')});
    await photo.getByText(/Could not open/).waitFor();
    assert(await savePhoto.isDisabled());
    const sample=await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=720;canvas.height=400;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='teal';ctx.fillRect(0,0,360,400);
      ctx.fillStyle='salmon';ctx.fillRect(360,0,360,400);
      return canvas.toDataURL().split(',')[1];
    });
    const upload=()=>file.setInputFiles({name:'picture.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')});
    await upload();
    const crop=photo.locator('canvas');
    await crop.waitFor();
    await photo.locator('input[type=range]').fill('1.5');
    const pixels=()=>crop.evaluate(el=>el.toDataURL());
    const before=await pixels();
    await crop.press('ArrowRight');
    assert.notEqual(await pixels(),before);
    await photo.getByText('Cancel').click();
    assert.deepEqual(await avatars(),[original,original]);
    await page.hover('#profile-avatar');
    await edit.click();
    await upload();
    await crop.waitFor();
    await page.evaluate(()=>photoStore.offline=true);
    await savePhoto.click();
    await photo.getByText(/Could not save/).waitFor();
    assert.deepEqual(await avatars(),[original,original]);
    await page.evaluate(()=>photoStore.offline=false);
    await savePhoto.click();
    await photo.waitFor({state:'hidden'});
    const store=await page.evaluate(()=>photoStore);
    assert.equal(store.reads,1);
    assert.equal(store.writes,1);
    assert.equal(store.docs.fixture.frameId,'ruby');
    const picture=store.docs.fixture.picture;
    assert.match(picture,/^data:image\/(webp|jpeg);base64,/);
    assert(picture.length<=131072);
    assert.deepEqual(await avatars(),[picture,picture]);
    assert.deepEqual(await page.locator('#profile-avatar').evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]}),[320,320]);
    await page.evaluate(()=>loadAppearance('other'));
    assert.deepEqual(await avatars(),[original,original]);
    await page.evaluate(()=>loadAppearance('fixture'));
    assert.deepEqual(await avatars(),[picture,picture]);
    await page.setViewportSize({width:360,height:740});
    await page.hover('#profile-avatar');
    await edit.click();
    assert(await photo.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await photo.getByRole('button',{name:'Use Default Picture'}).click();
    await savePhoto.click();
    await photo.waitFor({state:'hidden'});
    assert.deepEqual(await avatars(),[original,original]);
    assert.deepEqual(await page.evaluate(()=>photoStore.docs.fixture),{frameId:'ruby'});
    await page.setViewportSize({width:1280,height:900});
    const homepage=page.getByRole('link',{name:'TeacherTiles Homepage'});
    assert.equal(await homepage.getAttribute('href'),'https://teachertiles.com/');
    assert.equal(await homepage.getAttribute('target'),'_blank');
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
    const survey=page.locator('#profile-signed-in .impact-invite');
    await survey.evaluate(button=>button.hidden=false);
    for (const width of [2560, 960, 781, 720, 621, 620, 531, 390, 320]) {
      await page.setViewportSize({width, height: 800});
      const [homeBox,surveyBox]=await Promise.all([homepage.boundingBox(),survey.boundingBox()]);
      assert(homeBox.x+homeBox.width<=surveyBox.x && Math.abs(homeBox.y-surveyBox.y)<5,'Homepage left of survey at '+width+'px');
      const links=await page.locator('.profile-web-links > *').evaluateAll(nodes=>nodes.map(n=>{
        const r=n.getBoundingClientRect();
        return {id:n.id||n.hostname,left:r.left,right:r.right,center:r.y+r.height/2};
      }));
      assert.deepEqual(links.map(link=>link.id),['profile-redeem-code','www.instagram.com','www.tiktok.com']);
      assert(links.slice(1).every((link,i)=>link.left>=links[i].right&&Math.abs(link.center-links[0].center)<2&&link.right<=width),'Social buttons follow Redeem Code at '+width+'px');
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
