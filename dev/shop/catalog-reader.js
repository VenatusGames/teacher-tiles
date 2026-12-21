// Read the app document, not the homepage used by deployed builds.
export async function readShopCatalog(){
 for(const name of ['board.html','index.html']){
  const response=await fetch(new URL(`../${name}`,import.meta.url),{cache:'no-cache'});if(!response.ok)continue;
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  if(!doc.querySelector('[data-shop-product]'))continue;
  const defaults=new Map([...doc.querySelectorAll('[data-shop-product]')].map(c=>[c.dataset.shopProduct,{name:c.querySelector('h3')?.textContent.trim()||'',description:c.querySelector('p')?.textContent.trim()||'',tags:`${c.dataset.shopHoliday||''} ${c.querySelector('.shop-product__type')?.textContent||''}`}]));
  await Promise.all([import('./tile-effects-catalog.js?v=20261126-winter'),import('../profile/frames-catalog.js'),import('../tiles/lesson-planner/skins.js?v=20261126-winter'),import('./sticker-catalog.js?v=individual-artwork'),import('../presentations/themes.js'),import('../presentations/catalog.js?v=20261126-winter').then(()=>import('../presentations/transitions.js'))]);
  for(const p of [...(window.TeacherTilesTileEffectCatalog?.catalog||[]),...(window.TeacherTilesProfileFrames?.catalog||[]),...(window.TeacherTilesPlannerSkins?.catalog||[]),...(window.TeacherTilesStickerPacks||[]),...(window.TeacherTilesPresentationThemes?.catalog||[]),...(window.TeacherTilesPresentationTransitions?.catalog||[])])defaults.set(p.productId,{name:p.name,description:p.description,tags:`${p.tags||''} ${p.holiday||''}`});
  const banners=[...doc.querySelectorAll('[data-shop-banner]')].map((b,i)=>{
   const art=(b.querySelector('.shop-promo')||b.querySelector('img'))?.cloneNode(true);
   // Resolve image URLs relative to the app, even when the portal is nested.
   for(const img of art?[...(art.matches('img')?[art]:[]),...art.querySelectorAll('img')]:[]){img.src=new URL(img.getAttribute('src'),response.url||new URL(`../${name}`,import.meta.url)).href;}
   return {id:`default-${b.querySelector('[data-shop-banner-target]')?.dataset.shopBannerTarget||i}`,title:b.querySelector('button')?.getAttribute('aria-label')||`Banner ${i+1}`,art,target:b.querySelector('button')?.dataset.shopBannerTarget};
  });
  const packs=(type)=>[...doc.querySelectorAll('[data-'+type+'-pack]')].map(button=>({
    id:button.id.replace('-'+type+'-pack',''),name:button.querySelector('strong').textContent.trim(),holiday:button.dataset.holiday
  }));
  const cursor=[...doc.querySelectorAll('[data-shop-product^="cursor-"]')].map(card=>({
    id:card.dataset.shopProduct.replace(/^cursor-|-pack$/g,''),name:card.querySelector('h3').textContent.trim(),holiday:card.dataset.shopHoliday
  }));
  const sticker=[...packs('sticker'),...(window.TeacherTilesStickerPacks||[])];
  const effects=window.TeacherTilesTileEffectCatalog.all.map(({group,holiday})=>({id:group.toLowerCase().replaceAll(' ','-'),name:group,holiday}));
  const unique=rows=>[...new Map(rows.map(row=>[row.id,row])).values()];
  const shelves={theme:packs('theme').filter(p=>p.id!=='default'),cursor:unique(cursor),sticker:unique(sticker),effect:unique(effects)};
  return {defaults,banners,shelves};
 }
 throw Error('The board shop catalog could not load. Refresh to try again.');
}
