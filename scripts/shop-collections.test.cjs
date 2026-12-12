const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--unsafely-treat-insecure-origin-as-secure=http://tiles.test']});try{
const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{localStorage.setItem('teacherTilesSandboxCoinsEnabled','true');window.Audio=class extends EventTarget{constructor(src){super();Object.assign(this,{src,paused:true,volume:1,currentTime:0,duration:20})}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}load(){}removeAttribute(){}cloneNode(){return new Audio(this.src)}};window.notices=[];window.Notification=class{static permission='granted';constructor(title,options){notices.push({title,...options})}}});
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.pathname.includes('shopManagement'))return r.fulfill({json:{revision:1,products:{},bundles:{},sales:{},banners:{hidden:[],removed:[],custom:[]},serverTime:Date.now()}});if(u.pathname==='/firebase-auth.js')return r.fulfill({contentType:'text/javascript',body:'export {}'});return u.hostname==='tiles.test'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
await page.goto('http://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TeacherTilesShop);

await page.evaluate(()=>{
  document.getElementById('teachertiles-intro')?.remove();
  window.TeacherTilesAccount={state:{signedIn:true,ready:true,coinBalance:100,ownedProductIds:[],userId:'test'}};
  window.TeacherTilesShop.open();
});
await page.locator('#shop-modal.is-open').waitFor();
async function checkShop(){
  assert(await page.locator('.shop-panel').evaluate(el=>el.offsetWidth===innerWidth&&el.offsetHeight===innerHeight));
  const toggle=page.locator('.shop-drawer-toggle');
  const donate=page.locator('#shop-drawer .shop-buy-coins + .shop-donate-link');
  for(const trigger of [page.locator('.shop-add-coins + .shop-donate'),donate]){
    if(trigger===donate&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
    await trigger.click();
    const dialog=page.locator('.shop-donation-dialog[open]');
    await dialog.getByText('$10',{exact:true}).click();
    assert(await dialog.getByRole('button',{name:'Donate $10'}).isDisabled());
    const donateAction=dialog.locator('[data-donate]');
    const custom=dialog.getByRole('textbox',{name:'Custom Amount'});
    assert.equal(await donateAction.getAttribute('data-amount-cents'),'1000');
    await custom.fill('12.34');
    assert.equal(await donateAction.getAttribute('data-amount-cents'),'1234');
    assert.equal(await donateAction.textContent(),'Donate $12.34');
    assert(await donateAction.isDisabled());
    assert.equal(await dialog.locator('input:checked').count(),0);
    for(const invalid of ['0','-2','1.234','abc','']){
      await custom.fill(invalid);
      assert.equal(await donateAction.getAttribute('data-amount-cents'),null);
    }
    await custom.fill('0.29');
    assert.equal(await donateAction.getAttribute('data-amount-cents'),'29');
    await dialog.getByText('$5',{exact:true}).click();
    assert.equal(await custom.inputValue(),'');
    assert.equal(await donateAction.getAttribute('data-amount-cents'),'500');
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert(await page.locator('#shop-modal').isVisible());
  }
  if(page.viewportSize().width<1040&&await toggle.getAttribute('aria-expanded')==='true')await toggle.click();
  const drawer=page.locator('#shop-drawer');
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  await drawer.locator('[data-shop-open-page=themes]').click();
  await page.locator('[data-shop-page=themes]').waitFor();
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  const search=drawer.locator('[data-shop-search]');
  await search.fill('snow');
  await page.locator('.shop-global-results .shop-product').first().waitFor();
  assert(await page.locator('.shop-promotions').isHidden());
  if(page.viewportSize().width<1040){
    await search.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    await toggle.click();
  }
  await drawer.locator('[data-shop-search-clear]').click();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await page.locator('.shop-category:visible').count(),8);
  await page.locator('.shop-category--themes').click();
  await page.locator('[data-shop-page=themes]').waitFor();
  await page.locator('.shop-brand').click();
  await page.locator('.shop-promotions').waitFor();
  const [banner,collections,plan]=await Promise.all(['.shop-banner','.shop-discovery','.shop-membership-grid'].map(s=>page.locator(s).boundingBox()));
  assert(banner.y+banner.height<=collections.y+1);
  if(page.viewportSize().width>1040){
    assert(plan.x>=collections.x+collections.width);
    assert(Math.abs(collections.y-plan.y)<1);
    assert(Math.abs(banner.width-(plan.x+plan.width-collections.x))<2);
  }else{
    assert(plan.y>=collections.y+collections.height);
  }
  assert.equal(await page.locator('.shop-promo').count(),7);
  assert.equal(await page.locator('.shop-promo--premium .shop-promo-copy span').innerText(),
    '500 coins, every month, all year & access to ALL app features');
  assert(await page.locator('.shop-promo--premium .shop-promo-copy span').isVisible());
  assert(await page.locator('.shop-promo--stickers img').evaluateAll(images =>
    images.every(image => !/snowmen-faces|presents/.test(image.src))));
  const shelves=page.locator('.shop-library-shelves');
  await page.waitForFunction(()=>{
    const shelf=document.querySelector('.shop-library-shelves');
    return shelf.childElementCount===(shelf.clientWidth>=630?6:4);
  },null,{timeout:4000});
  assert.equal(await shelves.evaluate(el=>new Set([...el.children].map(card=>card.offsetTop)).size),2);
  const premiumArt=page.locator('.shop-promo--premium .shop-promo-art > *');
  assert(await premiumArt.evaluateAll(items=>items.length>0&&items.every(el=>el.getAttribute('src')==='assets/shop/coin.png')));
  for(const dot of await page.locator('[data-shop-banner-dot]').all()){
    await dot.click();
    const slide=page.locator('.shop-banner__slide.is-active');
    await slide.locator('.shop-promo-copy b').waitFor();
    assert(await slide.evaluate(async el=>{
      await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode()));
      const bounds=el.getBoundingClientRect();
      const cta=el.querySelector('.shop-promo-copy b').getBoundingClientRect();
      const dots=document.querySelector('.shop-banner__dots').getBoundingClientRect();
      return cta.bottom<=bounds.bottom && (cta.bottom<=dots.top||cta.right<=dots.left);
    }),await slide.getAttribute('data-banner-id'));
  }
}
await checkShop();

// The price, preview and shelf request all lead to a confirmation, never a direct charge.
await page.evaluate(()=>{
  window.purchases=[];
  TeacherTilesAccount.state.coinBalance=1000;
  TeacherTilesAccount.purchase=async(id,price)=>{
    purchases.push([id,price]);
    TeacherTilesAccount.state.ownedProductIds.push(id);
    return {};
  };
});
await page.locator('.shop-category--themes').click();
const product=page.locator('[data-shop-page="themes"] [data-shop-product="theme-cosmos"]');
const popup=page.locator('.shop-product-popup[open]');
await page.evaluate(()=>TeacherTilesShop.openProduct('sticker-emoji'));
await popup.locator('.shop-sticker-count').waitFor();
assert(await popup.evaluate(dialog=>{
  const count=dialog.querySelector('.shop-sticker-count').getBoundingClientRect();
  const close=dialog.querySelector('.support-close').getBoundingClientRect();
  const preview=dialog.querySelector('.shop-product__preview').getBoundingClientRect();
  return count.top>close.bottom && count.bottom<=preview.bottom;
}),'sticker count stays inside the preview and clear of the close button');
await popup.getByRole('button',{name:'Close product details'}).click();
await popup.waitFor({state:'hidden'});
const price=Number(await product.getAttribute('data-shop-price'));
await product.locator('[data-shop-buy]').click();
await popup.locator('.shop-product__preview').waitFor();
assert.equal(await popup.locator('h2').innerText(),'Cosmos');
assert.equal(await popup.locator('.unlock-buy strong').innerText(),String(price));
await popup.getByRole('button',{name:'Subscribe'}).click();
const plans=page.locator('.halloween-subscription-dialog[open]');
await plans.locator('[data-plan=annual]').waitFor();
await page.keyboard.press('Escape');
await popup.waitFor();
await page.keyboard.press('Escape');
await popup.waitFor({state:'hidden'});
assert.deepEqual(await page.evaluate(()=>purchases),[]);
await product.locator('.shop-product__preview').click();
await popup.locator('.unlock-buy').evaluate(button=>{button.click();button.click()});
await popup.getByText('Owned',{exact:true}).waitFor();
assert.deepEqual(await page.evaluate(()=>purchases),[['theme-cosmos',price]]);
assert(await popup.locator('[data-subscribe]').isHidden());
await page.keyboard.press('Escape');
await page.evaluate(()=>window.dispatchEvent(new CustomEvent('teachertiles:shoprequest',{detail:{productId:'theme-basic'}})));
await popup.locator('[data-shop-product="theme-basic"]').waitFor();
await page.keyboard.press('Escape');
await page.locator('.shop-brand').click();

await page.locator('.shop-category-grid').scrollIntoViewIfNeeded();
await page.locator('.shop-category-grid').screenshot({path:path.join(require('node:os').tmpdir(),'shop-collections.png')});
for(const card of await page.locator('.shop-category-grid > .shop-category').all()){const b=await card.boundingBox();assert(b.height>=235);assert(b.width/b.height<1.2)}
await page.setViewportSize({width:390,height:844});await checkShop();await page.locator('.shop-category-grid').scrollIntoViewIfNeeded();await page.locator('.shop-category-grid').screenshot({path:path.join(require('node:os').tmpdir(),'shop-collections-mobile.png')});
assert.equal(await page.evaluate(()=>document.querySelector('.shop-category-grid').scrollWidth>document.querySelector('.shop-category-grid').clientWidth),false);
assert.deepEqual(errors,[]);console.log('Collection layout passed on desktop and mobile');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});