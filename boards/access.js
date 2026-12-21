import './cosmetics-policy.js?v=plan-recovery';
const catalog=await fetch(new URL('./cosmetics-catalog.json?v=20261026-ruler-skins',import.meta.url)).then(r=>{if(!r.ok)throw Error('Cosmetic catalog could not load.');return r.json();});
export const boardCosmetics=globalThis.TeacherTilesCosmeticsPolicy.policy({
  // Personal boards enforce tile access in place. Cosmetic recovery must never
  // remove a saved tile or a tab because its subscription has expired.
  ...catalog,tiles:{},subscriptionOnlyTiles:[]
},{includeSkins:false});

const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensureBoardShopStyles(){
 if(document.getElementById('board-shop-access-styles'))return;
 const style=document.createElement('style');style.id='board-shop-access-styles';style.textContent=`
 .shop-modal.board-access-shop{z-index:61000!important}
 .shop-membership-card.is-board-renew-target{outline:3px solid color-mix(in srgb,#d9a51d 55%,transparent);outline-offset:5px;box-shadow:0 18px 46px rgba(130,94,10,.16)}
 `;document.head.append(style);
}

function shopModal(){return document.getElementById('shop-modal')}
function liftShop(){ensureBoardShopStyles();shopModal()?.classList.add('board-access-shop')}
function releaseShop(){shopModal()?.classList.remove('board-access-shop')}
function openShopShell(){
 const shop=window.TeacherTilesShop;
 if(shop?.open){shop.open();return true}
 const toggle=document.getElementById('shop-toggle');if(toggle){toggle.click();return true}
 return false;
}
async function openSubscriptionShop(){
 await nextTask();
 liftShop();
 const shop=window.TeacherTilesShop;
 if(shop?.openMembership)shop.openMembership();else if(!openShopShell()){releaseShop();return}
 const modal=shopModal();if(!modal)return;
 const card=document.getElementById('shop-subscribe-preview')?.closest('.shop-membership-card');
 const button=document.getElementById('shop-subscribe-preview');
 if(card){card.classList.add('is-board-renew-target');card.scrollIntoView({block:'center',behavior:reducedMotion()?'auto':'smooth'});button?.focus({preventScroll:true});setTimeout(()=>card.classList.remove('is-board-renew-target'),1800)}
 const observer=new MutationObserver(()=>{if(modal.hidden){observer.disconnect();releaseShop()}});observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
}

export function cosmeticAccessDialog({importing=false}={}){
 const title=importing?'Unlock This Board':'Your plan has expired.';
 const message=importing?'This board uses cosmetics you don\'t own. Premium unlocks them all so you can import it.':
  'The cosmetics you do not own have been unselected. All paid tiles have been locked. Upgrade to unlock them again!';
 if(window.TeacherTilesShop?.requestMembership)return window.TeacherTilesShop.requestMembership({
  board:true,notice:!importing,title,message
 });
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='template-dialog board-access-dialog';d.setAttribute('aria-labelledby','board-access-title');
  const crown=document.createElement('div');crown.className='board-access-crown';crown.setAttribute('aria-hidden','true');crown.innerHTML='<svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg#crown"/></svg>';
  const h=document.createElement('h2');h.id='board-access-title';h.textContent=title;
  const p=document.createElement('p');p.textContent=message;
  const actions=document.createElement('div');actions.className='board-access-actions';let settled=false;
  const finish=value=>{if(settled)return;settled=true;resolve(value);d.close()};
  const button=(label,value)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className='board-access-'+value;b.onclick=event=>{event.preventDefault();event.stopPropagation();finish(value)};actions.append(b)};
  button('Subscribe','subscribe');button('Back','back');d.append(crown,h,p,actions);
  d.oncancel=e=>{e.preventDefault();finish('back')};d.onclose=()=>{d.remove();if(!settled){settled=true;resolve('back')}};document.body.append(d);d.showModal();
 });
}
export function openCosmeticShop(action){
 if(action==='subscribe'){void openSubscriptionShop();return}
 void nextTask().then(()=>{liftShop();openShopShell()});
}
