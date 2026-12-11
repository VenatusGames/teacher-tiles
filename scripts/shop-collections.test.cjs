const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--unsafely-treat-insecure-origin-as-secure=http://tiles.test']});try{
const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{localStorage.setItem('teacherTilesSandboxCoinsEnabled','true');window.Audio=class extends EventTarget{constructor(src){super();Object.assign(this,{src,paused:true,volume:1,currentTime:0,duration:20})}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}load(){}removeAttribute(){}cloneNode(){return new Audio(this.src)}};window.notices=[];window.Notification=class{static permission='granted';constructor(title,options){notices.push({title,...options})}}});
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(process.cwd(),decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(u.pathname==='/firebase-auth.js')return r.fulfill({contentType:'text/javascript',body:'export {}'});return u.hostname==='tiles.test'&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
await page.goto('http://tiles.test/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.TeacherTilesShop);

await page.evaluate(()=>{
  document.getElementById('teachertiles-intro')?.remove();
  window.TeacherTilesAccount={state:{signedIn:true,ready:true,coinBalance:100,ownedProductIds:[],userId:'test'}};
  window.TeacherTilesShop.open();
});
await page.locator('#shop-modal.is-open').waitFor();
async function checkShop(){
  assert(await page.locator('.shop-panel').evaluate(el=>el.offsetWidth===innerWidth&&el.offsetHeight===innerHeight));
  const search=page.locator('.shop-header [data-shop-search]');
  await search.fill('snow');
  await page.locator('.shop-global-results .shop-product').first().waitFor();
  assert(await page.locator('.shop-promotions').isHidden());
  await page.locator('.shop-header [data-shop-search-clear]').click();
  assert.equal(await page.locator('.shop-category:visible').count(),8);
  await page.locator('.shop-category--themes').click();
  await page.locator('[data-shop-page=themes]').waitFor();
  await page.locator('.shop-brand').click();
  await search.waitFor();
}
await checkShop();

await page.locator('.shop-category-grid').scrollIntoViewIfNeeded();
await page.locator('.shop-category-grid').screenshot({path:path.join(require('node:os').tmpdir(),'shop-collections.png')});
for(const card of await page.locator('.shop-category-grid > .shop-category').all()){const b=await card.boundingBox();assert(b.height>=235);assert(b.width/b.height<1.2)}
await page.setViewportSize({width:390,height:844});await checkShop();await page.locator('.shop-category-grid').scrollIntoViewIfNeeded();await page.locator('.shop-category-grid').screenshot({path:path.join(require('node:os').tmpdir(),'shop-collections-mobile.png')});
assert.equal(await page.evaluate(()=>document.querySelector('.shop-category-grid').scrollWidth>document.querySelector('.shop-category-grid').clientWidth),false);
assert.deepEqual(errors,[]);console.log('Collection layout passed on desktop and mobile');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});