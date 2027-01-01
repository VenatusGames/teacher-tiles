function setupTeacherTilesShop(){
  // Homepage frames have no storefront. Building every cosmetic preview
  // here would block scrolling each time an example board loads.
  if(window.TeacherTilesDemo)return;
  const modal=document.getElementById('shop-modal');
  const toggle=document.getElementById('shop-toggle');
  const close=document.getElementById('shop-close');
  if(!modal||!toggle||!close)return;

  setupShopExtras(modal);
  // Explicit seasonal metadata also powers search and the Halloween collection.
  modal.querySelectorAll('[data-shop-product][data-shop-holiday]').forEach(card=>{
    const badge=document.createElement('span');badge.className='holiday-badge shop-holiday-badge';badge.textContent='Holiday';
    badge.title=({halloween:'Halloween',thanksgiving:'Thanksgiving',christmas:'Christmas',hanukkah:'Hanukkah'})[card.dataset.shopHoliday]||'Holiday';
    card.querySelector('.shop-product__preview')?.append(badge);
  });
  const thanksgivingProducts=new Set(["theme-autumn-forest", "theme-feast", "theme-leaves", "cursor-leaf-pack", "cursor-candy-corn-pack", "cursor-veggie-pack", "planner-skin-autumn", "tile-effect-windy-leaves", "tile-effect-green-windy-leaves", "tile-effect-brown-windy-leaves", "sticker-thankful-turkeys", "sticker-thanksgiving-pies"]);
  modal.querySelectorAll('[data-shop-product]').forEach(card=>{if(thanksgivingProducts.has(card.dataset.shopProduct))card.dataset.shopSeason='thanksgiving';});
  modal.querySelectorAll('[data-shop-product]').forEach(card=>{if(['christmas','hanukkah'].includes(card.dataset.shopHoliday)||['planner-skin-snowflake','tile-effect-frost'].includes(card.dataset.shopProduct))card.dataset.shopSeason='winter-holidays';});
  let activeHoliday='';
  const shopHome=modal.querySelector('[data-shop-page="home"]');
  const header = modal.querySelector('.shop-header');
  const homeSearch = shopHome.querySelector('[data-shop-search]');
  const shopArt = document.querySelector('#profile-open-shop .profile-shop-art');
  if (shopArt) header.querySelector('.shop-brand__mark').append(shopArt.cloneNode(true));
  shopHome.append(shopHome.querySelector('.shop-featured-library'));
  const landing=document.createElement('div');landing.className='shop-landing';
  const promotions=document.createElement('div');promotions.className='shop-promotions';
  const discovery=document.createElement('div');discovery.className='shop-discovery';
  promotions.append(shopHome.querySelector('.shop-banner'));
  discovery.append(shopHome.querySelector('.shop-home-heading'),shopHome.querySelector('[data-shop-browser]'),shopHome.querySelector('.shop-category-grid'));
  const explore=document.createElement('button');explore.type='button';explore.className='shop-explore-packs';explore.innerHTML='Featured Library <span aria-hidden="true">↓</span>';
  explore.addEventListener('click',()=>shopHome.querySelector('.shop-featured-library')?.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'start'}));
  const heading = discovery.querySelector('.shop-home-heading');
  const resultCount = document.createElement('output');
  heading.append(resultCount, explore);
  discovery.querySelector('.shop-category-grid').after(shopHome.querySelector('.impact-invite'));
  landing.append(promotions,discovery,shopHome.querySelector('.shop-membership-grid'));
  shopHome.prepend(landing);
  const content = modal.querySelector('.shop-content');
  const navigation = document.createElement('nav');
  navigation.id = 'shop-drawer';
  navigation.setAttribute('aria-label','Shop pages');
  const icon = path => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const links = [
    ['home','Shop Home','M3 10 12 3l9 7M5 9v12h14V9M10 21v-8h4v8'],
    ['themes','Themes','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1'],
    ['stickers','Sticker Packs','M21 12a9 9 0 1 0-9 9c5 0 9-5 9-9Zm0 0h-5a4 4 0 0 0-4 4v5M8 9v.5M12 8v.5'],
    ['tile-skins','Tile Skins','M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
    ['cursors','Cursors','M4 3l16 10-8 1-4 7z'],
    ['planner-skins','Planner Skins','M5 3h15v18H5zM3 8h4M3 16h4M11 8h5'],
    ['presentations','Presentations','M3 4h18v13H3zM12 17v5M8 22l4-4 4 4M10 8l5 3-5 3z'],
    ['profile-cosmetics','Profile Cosmetics','M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5 21a7 7 0 0 1 14 0'],
    ['tile-effects','Tile Effects','M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6M16 5h6']
  ];
  navigation.innerHTML = links.map(([id,title,path]) =>
    `<button type="button" data-shop-open-page="${id}">${icon(path)}${title}</button>`).join('');
  const drawerToggle = document.createElement('button');
  drawerToggle.type='button';
  drawerToggle.className='shop-drawer-toggle';
  drawerToggle.setAttribute('aria-label','Shop menu and search');
  drawerToggle.setAttribute('aria-controls',navigation.id);
  drawerToggle.innerHTML=icon('M3 6h18M3 12h18M3 18h18');
  header.prepend(drawerToggle);
  const shade=document.createElement('div');
  shade.className='shop-drawer-shade';
  content.before(shade,navigation);
  const compact=matchMedia('(max-width: 1040px)');
  function setDrawer(open,returnFocus=false){
    navigation.inert=!open;
    if(open)navigation.scrollTop=0;
    drawerToggle.setAttribute('aria-expanded',String(open));
    modal.classList.toggle('shop-drawer-open',open);
    content.inert=compact.matches&&open;
    if(returnFocus)drawerToggle.focus({preventScroll:true});
  }
  compact.addEventListener('change',()=>setDrawer(!compact.matches));
  drawerToggle.onclick=()=>{
    closeCoins(false);
    setDrawer(navigation.inert);
    if(!navigation.inert&&compact.matches)navigation.querySelector('[aria-current]')?.focus({preventScroll:true});
  };
  shade.onclick=()=>setDrawer(false,true);
  const redeemTrigger=document.createElement('button');redeemTrigger.type='button';redeemTrigger.className='shop-redeem-trigger';redeemTrigger.textContent='Redeem Code';redeemTrigger.setAttribute('aria-haspopup','dialog');redeemTrigger.setAttribute('aria-expanded','false');
  const planLink = document.createElement('button');
  planLink.type='button';
  planLink.innerHTML=icon('M2 6l5 4 5-7 5 7 5-4-2 11H4zM5 21h14')+'Premium';
  planLink.onclick=()=>window.TeacherTilesShop.openMembership();
  navigation.append(planLink);
  header.querySelector('.shop-header__actions').prepend(redeemTrigger);
  const redeemDialog=document.createElement('dialog');redeemDialog.className='shop-redeem-dialog';redeemDialog.setAttribute('aria-labelledby','shop-redeem-title');
  const redeemDismiss=document.createElement('button');redeemDismiss.type='button';redeemDismiss.className='shop-redeem-dismiss';redeemDismiss.setAttribute('aria-label','Close code redemption');redeemDismiss.textContent='×';
  redeemDialog.append(redeemDismiss,shopHome.querySelector('.shop-redeem-card'));modal.querySelector('.shop-panel').append(redeemDialog);
  redeemTrigger.addEventListener('click',()=>{closeCoins(false);stopBannerTimer();redeemDialog.showModal();redeemTrigger.setAttribute('aria-expanded','true');redeemDialog.querySelector('input')?.focus()});
  document.getElementById('profile-redeem-code')?.addEventListener('click',()=>{
    document.querySelector('[data-profile-close]')?.click();
    openShop();
    redeemTrigger.click();
  });
  redeemDismiss.addEventListener('click',()=>redeemDialog.close());
  redeemDialog.addEventListener('close',()=>{redeemTrigger.setAttribute('aria-expanded','false');if(!modal.hidden)startBannerTimer()});
  redeemDialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation()});
  redeemDialog.addEventListener('click',event=>{if(event.target!==redeemDialog)return;const rect=redeemDialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)redeemDialog.close()});
  for(const name of ['themes','stickers','cursors','planner-skins','presentation-themes','presentation-transitions','profile-cosmetics','tile-effects']){
    const page=modal.querySelector('[data-shop-page="'+name+'"]');
    if(page.querySelector('[data-shop-browser]'))continue;
    const toolbar=shopHome.querySelector('[data-shop-browser]').cloneNode(true);
    toolbar.dataset.shopBrowser=name;
    const input=toolbar.querySelector('[data-shop-search]');
    input.placeholder='Search '+name.replaceAll('-',' ');input.setAttribute('aria-label','Search '+name.replaceAll('-',' '));
    page.querySelector('.shop-page-heading').after(toolbar);
  }
  const dealsButton=document.createElement('button');dealsButton.type='button';dealsButton.className='shop-deals-trigger';dealsButton.dataset.shopOpenPage='sales-bundles';dealsButton.textContent='Sales & Bundles';dealsButton.hidden=true;navigation.append(dealsButton);
  const dealsPage=document.createElement('section');dealsPage.className='shop-page';dealsPage.dataset.shopPage='sales-bundles';dealsPage.hidden=true;
  dealsPage.innerHTML='<div class="shop-page-heading"><button type="button" class="shop-back" data-shop-open-page="home" aria-label="Back to Shop Home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><h2>Sales &amp; Bundles</h2></div><div data-deals-mount></div><p data-deals-empty hidden>No sales or bundles are available right now.</p>';
  modal.querySelector('.shop-content').append(dealsPage);
  const pages=[...modal.querySelectorAll('[data-shop-page]')];
  const pageButtons=[...modal.querySelectorAll('[data-shop-open-page]')];
  const balanceNode=document.getElementById('shop-coin-balance');
  const coinButton=document.getElementById('shop-coins-button');
  const profileCoinCard=document.getElementById('profile-coin-card');
  const coinMenu=document.getElementById('shop-coin-menu');
  const coinMenuClose=document.getElementById('shop-coin-menu-close');
  const buyCoins=document.createElement('button');
  buyCoins.type='button';
  buyCoins.className='shop-buy-coins';
  buyCoins.innerHTML='<img src="assets/shop/coin.png" alt="">Buy Coins'+icon('m9 6 6 6-6 6');
  navigation.append(buyCoins);
  const coinTriggers=[coinButton,buyCoins,modal.querySelector('.shop-add-coins')].filter(Boolean);
  let coinReturnFocus=coinButton, coinHideTimer;
  for(const button of coinTriggers){
    button.setAttribute('aria-controls','shop-coin-menu');
    button.setAttribute('aria-expanded','false');
    button.addEventListener('click',()=>openCoins(button));
  }
  const toast=document.getElementById('shop-toast');
  const coinCelebration=document.getElementById('shop-coin-celebration');
  const coinCelebrationCoins=coinCelebration?.querySelector('.shop-coin-celebration__coins');
  const coinCelebrationAmount=document.getElementById('shop-coin-celebration-amount');
  const coinCelebrationBalance=document.getElementById('shop-coin-celebration-balance');
  const coinCelebrationClose=document.getElementById('shop-coin-celebration-close');
  let banners=[...modal.querySelectorAll('[data-shop-banner]')];
  let dots=[...modal.querySelectorAll('[data-shop-banner-dot]')];
  const products=[...modal.querySelectorAll('[data-shop-product]')];
  const catalogProducts=[...products];
  const featuredLibrary=createShopFeaturedLibrary({modal,sources:catalogProducts,
    mount:card=>{bindProduct(card);products.push(card)},
    unmount:card=>{previewVisibility.unobserve(card);const index=products.indexOf(card);if(index>=0)products.splice(index,1)},
    sync:syncProducts,canRotate:()=>!productPopup&&!redeemDialog.open&&(!coinMenu||coinMenu.hidden)
  });
  const redeemForm=document.getElementById('shop-redeem-form');
  const redeemInput=document.getElementById('shop-redeem-code');
  const redeemStatus=document.getElementById('shop-redeem-status');
  const subscribePreview=document.getElementById('shop-subscribe-preview');
  const membershipCard=subscribePreview?.closest('.shop-membership-card');
  const membershipTitle=membershipCard?.querySelector('h3');
  const membershipDefaultTitle=membershipTitle?.textContent;
  let membershipCheckoutBusy=false;
  if(membershipCard)membershipCard.tabIndex=-1;
  const coinPacks=[...modal.querySelectorAll('[data-coin-pack]')];
  const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const coinCheckoutStorageKey='teacherTilesPendingCoinCheckout';
  let activePage='home',bannerIndex=0,bannerTimer=0,toastTimer=0,coinCelebrationTimer=0,coinCelebrationFrame=0,lastFocus=null,checkoutHandled=false,pendingCoinCelebration=null,pendingMembershipConfirmation=false;

  const shopBrowserClean=value=>String(value||'').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim();
  const setupShopSelect=select=>{
    if(!select||select.dataset.customized==='true')return;
    const host=select.closest('.shop-browser-sort');
    if(!host)return;
    select.dataset.customized='true';
    select.hidden=true;
    select.tabIndex=-1;
    select.setAttribute('aria-hidden','true');
    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='shop-select-button';
    trigger.setAttribute('aria-haspopup','listbox');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label',select.getAttribute('aria-label')||'Choose an option');
    const value=document.createElement('b');
    const chevron=document.createElement('i');
    chevron.setAttribute('aria-hidden','true');
    chevron.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    trigger.append(value,chevron);
    const menu=document.createElement('div');
    menu.className='shop-select-menu';
    menu.setAttribute('role','listbox');
    menu.hidden=true;
    const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');host.classList.remove('is-select-open')};
    const sync=()=>{
      value.textContent=select.selectedOptions[0]?.textContent||'';
      menu.querySelectorAll('button').forEach(option=>{
        const selected=option.dataset.value===select.value;
        option.classList.toggle('is-selected',selected);
        option.setAttribute('aria-selected',String(selected));
      });
    };
    [...select.options].forEach(nativeOption=>{
      const option=document.createElement('button');
      option.type='button';
      option.dataset.value=nativeOption.value;
      option.setAttribute('role','option');
      option.innerHTML=`<span>${nativeOption.textContent}</span><i aria-hidden="true">✓</i>`;
      option.addEventListener('click',event=>{
        event.preventDefault();
        event.stopPropagation();
        select.value=nativeOption.value;
        sync();
        select.dispatchEvent(new Event('change',{bubbles:true}));
        close();
        trigger.focus();
      });
      menu.appendChild(option);
    });
    trigger.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      const open=menu.hidden;
      document.querySelectorAll('.shop-select-menu:not([hidden])').forEach(other=>{
        if(other===menu)return;
        other.hidden=true;
        other.previousElementSibling?.setAttribute('aria-expanded','false');
        other.closest('.shop-browser-sort')?.classList.remove('is-select-open');
      });
      menu.hidden=!open;
      trigger.setAttribute('aria-expanded',String(open));
      host.classList.toggle('is-select-open',open);
      if(open)menu.querySelector('.is-selected')?.focus();
    });
    trigger.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close()}});
    select.addEventListener('change',sync);
    document.addEventListener('click',event=>{if(!host.contains(event.target))close()});
    host.append(trigger,menu);
    sync();
  };
  const setupShopBrowser=toolbar=>{
    const page=toolbar.closest('[data-shop-page]');
    const pageName=toolbar.dataset.shopBrowser;
    const container=pageName==='home'?page?.querySelector('.shop-category-grid'):page?.querySelector('.shop-product-grid');
    const search=toolbar.querySelector('[data-shop-search]');
    const clearButton=toolbar.querySelector('[data-shop-search-clear]');
    const sort=toolbar.querySelector('[data-shop-sort]');
    const filter=toolbar.querySelector('[data-shop-filter]');
    const result=toolbar.querySelector('[data-shop-results]');
    if(!container||!search||!sort)return()=>{};
    setupShopSelect(filter);
    setupShopSelect(sort);
    const items=[...container.children].filter(item=>item.matches(pageName==='home'?'.shop-category':'.shop-product'));
    const globalResults=pageName==='home'?document.createElement('div'):null;
    const holidayFilter=pageName==='home'?document.createElement('button'):null;
    if(holidayFilter){holidayFilter.type='button';holidayFilter.className='shop-holiday-filter';holidayFilter.hidden=true;holidayFilter.textContent='Halloween ×';holidayFilter.setAttribute('aria-label','Remove Halloween filter');toolbar.before(holidayFilter);holidayFilter.addEventListener('click',()=>{activeHoliday='';render();search.focus()});}
    if(globalResults){globalResults.className='shop-global-results';globalResults.hidden=true;toolbar.insertAdjacentElement('afterend',globalResults)}
    const empty=document.createElement('div');
    empty.className='shop-browser-empty';
    empty.innerHTML='<span aria-hidden="true">⌕</span><strong>No matches</strong><small>Try a different name or keyword.</small>';
    empty.hidden=true;
    container.insertAdjacentElement('afterend',empty);
    const nameOf=item=>item.querySelector('h3,.shop-category__copy strong')?.textContent?.trim()||'';
    const searchText=item=>shopBrowserClean(`${item.dataset.shopProduct||''} ${item.dataset.shopHoliday||''} ${nameOf(item)} ${item.querySelector('.shop-product__type')?.textContent||''} ${item.querySelector('p')?.textContent||''}`);
    const render=()=>{
      const terms=shopBrowserClean(search.value).split(/\s+/).filter(Boolean);
      const mode=sort.value;
      const tileType=filter?.value||'all';
      if(holidayFilter){holidayFilter.hidden=!activeHoliday;const name=activeHoliday==='winter-holidays'?'Christmas & Hanukkah':activeHoliday==='thanksgiving'?'Fall & Thanksgiving':'Halloween';holidayFilter.textContent=name+' ×';holidayFilter.setAttribute('aria-label','Remove '+name+' filter');}
      if(pageName==='home'&&(terms.length||activeHoliday||mode!=='featured')){
        const matched=catalogProducts.filter(item=>(!activeHoliday||item.dataset.shopHoliday===activeHoliday||item.dataset.shopSeason===activeHoliday)&&terms.every(term=>searchText(item).includes(term))).sort((a,b)=>{
          if(mode==='name-asc')return nameOf(a).localeCompare(nameOf(b));
          if(mode==='name-desc')return nameOf(b).localeCompare(nameOf(a));
          if(mode==='price-asc')return Number(a.dataset.shopPrice||0)-Number(b.dataset.shopPrice||0)||nameOf(a).localeCompare(nameOf(b));
          if(mode==='price-desc')return Number(b.dataset.shopPrice||0)-Number(a.dataset.shopPrice||0)||nameOf(a).localeCompare(nameOf(b));
          if(mode==='newest')return products.indexOf(b)-products.indexOf(a);
          return products.indexOf(a)-products.indexOf(b);
        });
        globalResults.replaceChildren();
        globalResults.classList.toggle('is-empty',matched.length===0);
        matched.forEach(source=>{
          const card=source.cloneNode(true);resetAnimatedPreviews(card);
          card.classList.add('shop-search-result');card.hidden=false;card.classList.remove('shop-filter-hidden','is-shop-highlighted');card.tabIndex=0;
          card.removeAttribute('data-shop-product');
          const action=card.querySelector('[data-shop-buy]');
          const view=()=>openProduct(source.dataset.shopProduct);
          if(action){action.disabled=false;action.removeAttribute('data-shop-buy');action.className='shop-search-result__view';action.textContent='View';action.addEventListener('click',event=>{event.stopPropagation();view()});}
          card.setAttribute('aria-label','View '+nameOf(source));
          card.addEventListener('click',event=>{if(!event.target.closest('button'))view()});
          card.addEventListener('keydown',event=>{if(event.target===card&&['Enter',' '].includes(event.key)){event.preventDefault();view()}});
          globalResults.appendChild(card);
        });
        page.classList.add('is-global-searching');
        if(!matched.length)globalResults.innerHTML='<span aria-hidden="true">⌕</span><strong>No shop items found</strong><small>Try another product name, collection, or keyword.</small>';
        globalResults.hidden=false;
        empty.hidden=true;
        clearButton.hidden=!search.value;
        resultCount.textContent = `${matched.length} ${matched.length === 1 ? 'result' : 'results'}`;
        return;
      }
      if(pageName==='home'){resultCount.textContent='';page.classList.remove('is-global-searching');globalResults.hidden=true;globalResults.replaceChildren()}
      const ordered=mode==='featured'?items:[...items].sort((a,b)=>{
        if(mode==='name-asc')return nameOf(a).localeCompare(nameOf(b));
        if(mode==='name-desc')return nameOf(b).localeCompare(nameOf(a));
        if(mode==='price-asc')return Number(a.dataset.shopPrice||0)-Number(b.dataset.shopPrice||0)||nameOf(a).localeCompare(nameOf(b));
        if(mode==='price-desc')return Number(b.dataset.shopPrice||0)-Number(a.dataset.shopPrice||0)||nameOf(a).localeCompare(nameOf(b));
        if(mode==='newest')return items.indexOf(b)-items.indexOf(a);
        return items.indexOf(a)-items.indexOf(b);
      });
      let visible=0;
      ordered.forEach((item,index)=>{
        const searchMatch=terms.every(term=>searchText(item).includes(term));
        const typeMatch=tileType==='all'||item.dataset.shopTileType===tileType;
        const match=searchMatch&&typeMatch;
        if(item.hidden===match)item.hidden=!match;
        item.classList.toggle('shop-filter-hidden',!match);
        if(match)visible++;
        if(container.children[index]!==item)container.insertBefore(item,container.children[index]||null);
      });
      clearButton.hidden=!search.value;
      empty.hidden=visible>0;
      if(result)result.textContent=`${visible} ${pageName==='home'?(visible===1?'category':'categories'):(visible===1?'item':'items')}`;
    };
    search.addEventListener('input',()=>{
      if(pageName==='home'){
        content.scrollTop=0;
        if(activePage!=='home'||activeHoliday){
          activeHoliday='';
          showPage('home');
          return;
        }
      }
      render();
    });
    search.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();search.value='';if(pageName==='home')activeHoliday='';render();search.focus()}});
    clearButton.addEventListener('click',()=>{search.value='';if(pageName==='home')activeHoliday='';render();search.focus()});
    sort.addEventListener('change',render);
    filter?.addEventListener('change',render);
    render();
    render.pageName=pageName;return render;
  };
  const refreshShopBrowsers=[...modal.querySelectorAll('[data-shop-browser]')].map(setupShopBrowser);

  // Move the wired search control after the category toolbars have been cloned.
  const globalSearch = homeSearch.closest('.shop-browser-search');
  navigation.prepend(globalSearch);
  homeSearch.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing&&compact.matches){
      event.preventDefault();
      setDrawer(false,true);
    }
  });
  homeSearch.addEventListener('focus', () => closeCoins(false));

  const accountState=()=>window.TeacherTilesAccount?.state||{ready:false,loading:true,signedIn:false,coinBalance:0,ownedProductIds:[]};
  const errorMessage=(error,fallback)=>{
    const raw=String(error?.message||'').replace(/^Firebase:\s*/i,'').replace(/^Error:\s*/i,'').trim();
    return raw||fallback;
  };
  function syncBalance(){
    const state=accountState();
    const formattedBalance=(Number(state.coinBalance)||0).toLocaleString();
    if(balanceNode)balanceNode.textContent=formattedBalance;
    if(coinButton){
      coinButton.dataset.coinDigits=String(formattedBalance.length);
      coinButton.classList.toggle('is-wide-balance',formattedBalance.length>9);
      coinButton.classList.toggle('is-extra-wide-balance',formattedBalance.length>13);
    }
    coinButton?.classList.toggle('is-loading',Boolean(state.loading));
    coinPacks.forEach(button=>{button.disabled=state.loading||!state.signedIn||button.dataset.checkoutBusy==='true'});
  }
  const productDisplayState=new WeakMap();
  const ownsProduct=(card,owned)=>card.dataset.bundleItems
    ? JSON.parse(card.dataset.bundleItems).every(id=>owned.has(id))
    : owned.has(card.dataset.shopProduct);
  function syncProducts(cards=products){
    const state=accountState();
    const owned=stickerOwnership(state.ownedProductIds||[]);
    cards.forEach(card=>{
      const isOwned=ownsProduct(card,owned);
      const signature=JSON.stringify([isOwned,Boolean(state.subscriptionActive),Boolean(state.subscriptionOverride),Boolean(state.districtPremium),card.dataset.shopPrice,card.querySelector('h3')?.textContent]);
      if(productDisplayState.get(card)===signature)return;productDisplayState.set(card,signature);
      markSubscriptionAccess(card,card.dataset.shopProduct);
      card.classList.toggle('is-owned',isOwned);
      const button=card.querySelector('[data-shop-buy]');
      if(!button)return;
      button.innerHTML=isOwned?'<strong>Owned</strong>':`<span class="shop-coin-icon shop-coin-icon--small" aria-hidden="true"><img src="assets/shop/coin.png" alt=""></span><strong>${Number(card.dataset.shopPrice||0).toLocaleString()}</strong>`;
      button.setAttribute('aria-label',isOwned?`${card.querySelector('h3')?.textContent||'Pack'} owned`:`Buy ${card.querySelector('h3')?.textContent||'pack'} for ${card.dataset.shopPrice||0} coins`);
      button.disabled=isOwned;
      button.setAttribute('aria-haspopup','dialog');
    });
  }
  function selectedPlan(){
    return membershipCard?.querySelector('[data-plan][aria-pressed="true"]')?.dataset.plan || 'monthly';
  }
  function syncMembership(){
    const state=accountState(),active=Boolean(state.subscriptionActive||state.subscriptionOverride);
    membershipCard?.classList.toggle('is-subscription-active',active);
    const summerNotice=membershipCard?.querySelector('.free-summer');
    if(summerNotice)summerNotice.hidden=active&&!state.subscriptionActive;
    if(membershipTitle)membershipTitle.textContent=active?(state.districtPremium?'Subscription Active (Through Organization!)':'Subscription Active!'):membershipDefaultTitle;
    for(const selector of ['.shop-membership-price','.shop-membership-card__foot']){
      const element=membershipCard?.querySelector(selector);if(element)element.hidden=active;
    }
    if(subscribePreview){
      subscribePreview.hidden=active;
      subscribePreview.disabled=active||Boolean(state.loading)||!state.ready||membershipCheckoutBusy;
      const annual=selectedPlan()==='annual';
      const amount=annual?'$25.99/year':'$2.99/mo';
      const month=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric'}).format(Date.now());
      const summer=month==='6'||month==='7';
      subscribePreview.textContent=membershipCheckoutBusy?'Opening…':(summer?'Start Free · '+amount+' from Aug 1':'Subscribe · '+amount);
      for(const choice of membershipCard.querySelectorAll('[data-plan]'))choice.disabled=membershipCheckoutBusy;
    }
  }
  function syncShop(){syncBalance();syncProducts();syncMembership();productPopup?.refresh()}
  function showToast(message){
    if(!toast)return;
    toast.textContent=message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),2300);
  }
  function closeCoinCelebration(){
    if(!coinCelebration||coinCelebration.hidden)return;
    coinCelebration.classList.remove('is-visible');
    coinButton?.classList.remove('is-celebrating');
    clearTimeout(coinCelebrationTimer);
    cancelAnimationFrame(coinCelebrationFrame);
    setTimeout(()=>{if(!coinCelebration.classList.contains('is-visible'))coinCelebration.hidden=true},reduceMotion?0:260);
  }
  function showCoinCelebration(previousBalance,currentBalance){
    if(!coinCelebration||!coinCelebrationAmount||!coinCelebrationBalance)return;
    const from=Math.max(0,Number(previousBalance)||0);
    const to=Math.max(from,Number(currentBalance)||0);
    const added=to-from;
    if(added<1)return;

    clearTimeout(coinCelebrationTimer);
    cancelAnimationFrame(coinCelebrationFrame);
    coinCelebrationAmount.textContent=`+${added.toLocaleString()}`;
    coinCelebrationBalance.textContent=from.toLocaleString();
    coinCelebrationCoins?.replaceChildren();
    for(let index=0;index<22;index++){
      const particle=document.createElement('i');
      const image=document.createElement('img');
      const angle=Math.PI*2*index/22+(index%3)*.08;
      const distance=145+(index%5)*19;
      particle.style.setProperty('--coin-x',`${Math.cos(angle)*distance}px`);
      particle.style.setProperty('--coin-y',`${Math.sin(angle)*distance}px`);
      particle.style.setProperty('--coin-r',`${(index%2?-1:1)*(150+index*29)}deg`);
      particle.style.setProperty('--coin-delay',`${(index%7)*18}ms`);
      particle.style.setProperty('--coin-size',`${22+(index%4)*5}px`);
      image.src='assets/shop/coin.png';image.alt='';image.draggable=false;
      particle.appendChild(image);coinCelebrationCoins?.appendChild(particle);
    }

    coinCelebration.hidden=false;
    coinCelebration.classList.remove('is-visible');
    void coinCelebration.offsetWidth;
    coinCelebration.classList.add('is-visible');
    coinButton?.classList.add('is-celebrating');
    playUiSfx('money',.72);
    setTimeout(()=>playUiSfx('confetti',.68),120);

    if(reduceMotion){coinCelebrationBalance.textContent=to.toLocaleString()}
    else{
      const started=performance.now();
      const duration=1250;
      const tick=now=>{
        const progress=Math.min(1,(now-started)/duration);
        const eased=1-Math.pow(1-progress,4);
        coinCelebrationBalance.textContent=Math.round(from+added*eased).toLocaleString();
        if(progress<1)coinCelebrationFrame=requestAnimationFrame(tick);
        else coinCelebrationBalance.textContent=to.toLocaleString();
      };
      coinCelebrationFrame=requestAnimationFrame(tick);
    }
    coinCelebrationTimer=setTimeout(closeCoinCelebration,4600);
  }
  function readPendingCoinCheckout(){
    try{
      const value=JSON.parse(sessionStorage.getItem(coinCheckoutStorageKey)||'null');
      if(!value||Date.now()-Number(value.startedAt||0)>2*60*60*1000)return null;
      return value;
    }catch{return null}
  }
  function maybeCelebrateCoinCheckout(){
    if(!pendingCoinCelebration)return;
    const current=Number(accountState().coinBalance)||0;
    const previous=Number(pendingCoinCelebration.balance)||0;
    if(current<=previous)return;
    showCoinCelebration(previous,current);
    pendingCoinCelebration=null;
    try{sessionStorage.removeItem(coinCheckoutStorageKey)}catch{}
  }
  function resetHomeSort(){const sort=shopHome.querySelector('[data-shop-sort]');sort.value='featured';sort.dispatchEvent(new Event('change',{bubbles:true}))}
  function showPage(name,opening=false){
    closeCoins(false);
    if(!pages.some(page=>page.dataset.shopPage===name))name='home';
    activePage=name;
    if(name!=='home'){
      homeSearch.value='';
      globalSearch.querySelector('[data-shop-search-clear]').hidden=true;
      activeHoliday='';
    }
    managedShop?.setPage(name);
    featuredLibrary.setActive(name==='home'&&!modal.hidden);
    navigation.querySelectorAll('button').forEach(button=>{if(button.dataset.shopOpenPage===name)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')});
    pages.forEach(page=>{
      const active=page.dataset.shopPage===name;
      // The first visible frame must already contain the original artwork.
      if(active&&page.querySelector('[data-pending-effect]'))resetAnimatedPreviews(page);
      if(page.hidden===active)page.hidden=!active;
      page.classList.toggle('is-active',active);
    });
    if(!opening)content.scrollTo({top:0,behavior:reduceMotion?'auto':'smooth'});
    refreshShopBrowsers.forEach(render=>{if(render.pageName===activePage)render()});
  }
  function showBanner(index,restart=true){
    if(!banners.length)return;
    bannerIndex=(index+banners.length)%banners.length;
    banners.forEach((slide,i)=>{const active=i===bannerIndex;slide.classList.toggle('is-active',active);slide.inert=!active;slide.setAttribute('aria-hidden',String(!active))});
    dots.forEach((dot,i)=>{
      const active=i===bannerIndex;
      dot.classList.toggle('is-active',active);
      dot.setAttribute('aria-pressed',String(active));
    });
    if(restart)startBannerTimer();
  }
  function stopBannerTimer(){if(bannerTimer){clearInterval(bannerTimer);bannerTimer=0}}
  function startBannerTimer(){
    stopBannerTimer();
    if(banners.length<2||reduceMotion||modal.hidden||redeemDialog.open||coinMenu&&!coinMenu.hidden)return;
    bannerTimer=setInterval(()=>{if(!modal.querySelector('.shop-banner')?.contains(document.activeElement))showBanner(bannerIndex+1,false)},7500);
  }
  function openCoins(source=coinButton){
    if(!coinMenu)return;
    clearTimeout(coinHideTimer);
    coinReturnFocus=source===buyCoins&&compact.matches?drawerToggle:source;
    if(compact.matches)setDrawer(false);
    coinMenu.hidden=false;
    coinMenu.setAttribute('aria-hidden','false');
    for(const button of coinTriggers)button.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>coinMenu.classList.add('is-open'));
    stopBannerTimer();
    coinMenuClose?.focus({preventScroll:true});
  }
  function closeCoins(restoreFocus=true){
    if(!coinMenu||coinMenu.hidden)return;
    coinMenu.classList.remove('is-open');
    coinMenu.setAttribute('aria-hidden','true');
    for(const button of coinTriggers)button.setAttribute('aria-expanded','false');
    coinHideTimer=setTimeout(()=>{coinMenu.hidden=true;if(!modal.hidden)startBannerTimer()},reduceMotion?0:220);
    if(restoreFocus)coinReturnFocus?.focus({preventScroll:true});
  }
  let managedShop;
  const managedReady=import('./managed-shop.js?v=menu-open-1').then(({setupManagedShop})=>{managedShop=setupManagedShop({modal,products,catalogProducts,bindProduct,openProduct,getPage:()=>activePage,sync:()=>{syncShop();refreshShopBrowsers.forEach(render=>{if(render.pageName===activePage)render()})},replaceBanners:slides=>{
    stopBannerTimer();const track=modal.querySelector('.shop-banner__track'),dotParent=dots[0]?.parentElement;
    track.replaceChildren(...slides);banners=slides;dots=[];if(dotParent)dotParent.replaceChildren();
    slides.forEach((slide,i)=>{const button=slide.querySelector('[data-shop-banner-target]');if(button)button.onclick=()=>{const target=button.dataset.shopBannerTarget;if(target==='membership')window.TeacherTilesShop.openMembership();else if(target==='halloween'||target==='thanksgiving'||target==='winter-holidays'){activeHoliday=target;homeSearch.value='';showPage('home')}else showPage(target)};if(dotParent){const dot=document.createElement('button');dot.type='button';dot.dataset.shopBannerDot=String(i);dot.setAttribute('aria-label',button?.getAttribute('aria-label')||`Show banner ${i+1}`);dot.onclick=()=>showBanner(i);dotParent.append(dot);dots.push(dot)}});
    if(dotParent)dotParent.hidden=slides.length<2;
    modal.querySelector('.shop-banner').hidden=!slides.length;showBanner(0);startBannerTimer();
  }});if(!modal.hidden)return managedShop.refresh()}).catch(error=>console.warn('Shop management could not initialize',error));
  function openShop(initialPage='home'){
    if(managedShop)void managedShop.refresh();
    else{
      const banner=modal.querySelector('.shop-banner');
      banner.classList.add('is-loading');banner.setAttribute('aria-busy','true');
      void managedReady.then(()=>{if(!managedShop)banner.hidden=true});
    }
    lastFocus=document.activeElement;
    const shelf=document.getElementById('asset-shelf');
    if(shelf?.classList.contains('is-open'))document.getElementById('asset-shelf-close')?.click();
    setDrawer(!compact.matches);
    // Prepare the target page before revealing the modal so focus and scroll share a layout.
    showPage(typeof initialPage==='string'?initialPage:'home',true);
    featuredLibrary.refresh();
    syncShop();
    syncStickerShopPackCounts();
    showBanner(0,false);
    modal.hidden=false;
    modal.setAttribute('aria-hidden','false');
    toggle.setAttribute('aria-expanded','true');
    content.scrollTop=0;
    featuredLibrary.setActive(activePage==='home');
    requestAnimationFrame(()=>modal.classList.add('is-open'));
    startBannerTimer();
    close.focus({preventScroll:true});
  }
  function closeShop(){
    featuredLibrary.setActive(false);
    if(redeemDialog.open)redeemDialog.close();
    closeProduct();
    closeCoins(false);
    closeCoinCelebration();
    stopBannerTimer();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden','true');
    toggle.setAttribute('aria-expanded','false');
    setTimeout(()=>{if(!modal.classList.contains('is-open'))modal.hidden=true},reduceMotion?0:220);
    if(lastFocus&&typeof lastFocus.focus==='function')lastFocus.focus({preventScroll:true});else toggle.focus({preventScroll:true});
  }
  let productPopup=null;
  const pendingPurchases=new Set();
  function closeProduct(){
    productPopup?.dialog.close();
    productPopup=null;
  }
  function openProduct(id){
    const findProduct=()=>catalogProducts.find(card=>card.dataset.shopProduct===id);
    const source=findProduct();
    if(!source)return;
    closeProduct();
    const name=source.querySelector('h3').textContent;
    const {dialog,options,action,status}=supportDialog('cosmetic',name,'');
    const closeButton=dialog.querySelector('[data-back]');
    closeButton.classList.add('shop-product-popup__close');
    closeButton.setAttribute('aria-label','Close product details');
    const preview=source.querySelector('.shop-product__preview').cloneNode(true);
    preview.querySelectorAll('.shop-theme-preview-canvas').forEach(canvas=>canvas.remove());
    preview.querySelectorAll('img').forEach(img=>img.loading='eager');
    resetAnimatedPreviews(preview);
    dialog.querySelector('.entrance-art').replaceWith(preview);
    const copy=dialog.querySelector('.entrance-copy');
    copy.dataset.shopProduct=id;
    const type=source.querySelector('.shop-product__type')?.cloneNode(true);
    if(type)copy.prepend(type);
    const description=copy.querySelector('p');
    const includes=source.querySelector('.shop-bundle-includes');
    if(includes)copy.append(includes.cloneNode(true));
    options.remove();
    const buy=document.createElement('button');
    buy.type='button';
    buy.className='unlock-buy';
    buy.innerHTML='<span>Buy With Coins</span><strong><img src="assets/shop/coin.png" alt=""><span></span></strong>';
    const divider=document.createElement('span');
    divider.className='unlock-or';divider.textContent='or';
    action.before(buy,divider);
    action.innerHTML=crown+'Subscribe';
    action.querySelector('svg').setAttribute('aria-hidden','true');
    action.dataset.subscribe='';
    action.setAttribute('aria-haspopup','dialog');
    const note=document.createElement('small');
    action.after(note);
    let price,confirmed=false;
    function refresh(){
      const card=findProduct();
      const state=accountState();
      const owned=confirmed||ownsProduct(source,stickerOwnership(state.ownedProductIds||[]));
      const subscribed=state.subscriptionActive||state.subscriptionOverride;
      const pending=pendingPurchases.has(id);
      const unavailable=!card||!Number.isSafeInteger(Number(card.dataset.shopPrice));
      const busy=state.loading||!state.ready||pending;
      const signedOut=!busy&&!state.signedIn;
      price=Number(card?.dataset.shopPrice);
      description.textContent=card?.querySelector('p')?.textContent||'';
      const sale=card?.querySelector('.managed-sale-label');
      copy.querySelector('.managed-sale-label')?.remove();
      if(sale)copy.append(sale.cloneNode(true));
      buy.querySelector('strong span').textContent=price.toLocaleString();
      buy.querySelector('strong').hidden=owned||unavailable||pending;
      buy.firstElementChild.textContent=owned?'Owned':pending?'Unlocking…':unavailable?'Unavailable':'Buy With Coins';
      buy.disabled=owned||unavailable||busy||signedOut;
      action.hidden=divider.hidden=owned||Boolean(subscribed)||unavailable;
      action.disabled=busy||signedOut;
      note.textContent=owned?(confirmed?'':'In your collection'):unavailable?'This item is no longer available.':signedOut?'Sign in to buy cosmetics or subscribe.':
        subscribed?'Included in your plan. Buy with coins to keep it permanently.':'Keep it with coins or access all cosmetics while subscribed.';
    }
    action.onclick=async()=>{
      closeProduct();
      const result=await requestMembership({title:'Subscribe to TeacherTiles',message:'Get access to all cosmetics and premium tiles while subscribed.'});
      if(result==='back')openProduct(id);
    };
    buy.onclick=async()=>{
      if(buy.disabled||pendingPurchases.has(id))return;
      if(!window.TeacherTilesAccount?.purchase){status.textContent='The secure shop is still loading.';return}
      // Send the exact price shown when the user confirmed, even if a sale just ended.
      const expectedPrice=price;
      pendingPurchases.add(id);
      status.textContent='';
      refresh();
      try{
        const result=await window.TeacherTilesAccount.purchase(id,expectedPrice);
        confirmed=true;
        syncShop();
        status.textContent=result.alreadyOwned?'Already owned.':name+' added to your collection.';
        if(!dialog.open&&!modal.hidden)showToast(status.textContent);
      }catch(error){
        if(error?.details?.reason==='price-changed')await managedShop?.refresh(true);
        const shortfall=Number(error?.details?.shortfall);
        if(Number.isFinite(shortfall)&&shortfall>0){
          status.textContent='You need '+shortfall.toLocaleString()+' more coins. ';
          const coins=document.createElement('button');coins.type='button';coins.textContent='Buy Coins';
          coins.onclick=()=>{closeProduct();if(modal.hidden)openShop();openCoins()};
          status.append(coins);
        }else status.textContent=errorMessage(error,'The purchase could not be completed.');
      }finally{
        pendingPurchases.delete(id);
        productPopup?.refresh();
      }
    };
    productPopup={dialog,refresh};
    dialog.addEventListener('close',()=>{if(productPopup?.dialog===dialog)productPopup=null},{once:true});
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
    if(!modal.hidden)modal.querySelector('.shop-panel').append(dialog);
    else void managedReady.then(()=>managedShop?.refresh());
    refresh();
    dialog.showModal();
  }
  async function startCoinCheckout(button){
    if(!window.TeacherTilesAccount?.createCoinCheckout){showToast('The secure coin store is still loading.');return}
    const original=button.textContent;
    button.dataset.checkoutBusy='true';button.disabled=true;button.textContent='Opening…';
    try{
      const {url}=await window.TeacherTilesAccount.createCoinCheckout(button.dataset.coinPack);
      try{sessionStorage.setItem(coinCheckoutStorageKey,JSON.stringify({balance:Number(accountState().coinBalance)||0,packId:button.dataset.coinPack,startedAt:Date.now()}))}catch{}
      window.location.assign(url);
    }catch(error){
      showToast(errorMessage(error,'Stripe Checkout could not be opened.'));
      delete button.dataset.checkoutBusy;button.disabled=!accountState().signedIn;button.textContent=original;
    }
  }
  function cleanCheckoutQuery(){
    const url=new URL(window.location.href);url.searchParams.delete('tt_checkout');url.searchParams.delete('tt_checkout_kind');
    history.replaceState(history.state,'',`${url.pathname}${url.search}${url.hash}`);
  }
  // A checkout in another tab only signals a refresh. Entitlements always
  // come from the account service, never from the message itself.
  let renewalChannel;
  try{renewalChannel=new BroadcastChannel('teachertiles-membership')}catch{}
  renewalChannel?.addEventListener('message',({data})=>{
    const state=accountState();
    if(!state.signedIn||!state.userId||data?.userId!==state.userId||state.subscriptionActive||state.loading)return;
    if(document.querySelector('#workspace .plan-tile-shield'))window.TeacherTilesAccount.refresh?.().catch(()=>{});
  });
  let subscriptionDialog=null;
  function showMembershipNotice(message){
    let notice=document.getElementById('shop-membership-notice');
    if(!notice){notice=document.createElement('div');notice.id='shop-membership-notice';notice.className='shop-membership-notice';notice.setAttribute('role','status');document.body.append(notice)}
    notice.textContent=message;
    if(!pendingMembershipConfirmation)setTimeout(()=>notice.remove(),6000);
  }
  function showSubscriptionActivated(){
    renewalChannel?.postMessage({userId:accountState().userId});
    cleanCheckoutQuery();
    if(!modal.hidden)closeShop();
    const profile=document.getElementById('profile-modal');
    if(profile&&!profile.hidden)profile.querySelector('[data-profile-close]')?.click();
    document.getElementById('shop-membership-notice')?.remove();
    if(!subscriptionDialog){
      subscriptionDialog=document.createElement('dialog');
      subscriptionDialog.className='shop-subscription-success';
      subscriptionDialog.setAttribute('aria-labelledby','shop-subscription-success-title');
      subscriptionDialog.innerHTML='<span class="shop-success-crown" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg></span><small>WELCOME TO MEMBERSHIP</small><h2 id="shop-subscription-success-title">Subscription Activated!</h2><p>Your subscriber features are ready to use on your board. Thanks for supporting TeacherTiles!</p><button type="button">Back to My Board</button>';
      document.body.append(subscriptionDialog);
      subscriptionDialog.querySelector('button').addEventListener('click',()=>subscriptionDialog.close());
      subscriptionDialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation()});
    }
    if(!subscriptionDialog.open)subscriptionDialog.showModal();
  }
  function handleCheckoutReturn(){
    if(pendingMembershipConfirmation&&accountState().subscriptionActive){
      pendingMembershipConfirmation=false;
      showSubscriptionActivated();
    }
    if(checkoutHandled)return;
    const params=new URLSearchParams(window.location.search);
    const status=params.get('tt_checkout');
    if(!status||!accountState().signedIn)return;
    checkoutHandled=true;
    if(['membership','membership_trial'].includes(params.get('tt_checkout_kind'))){
      if(status==='success'){
        pendingMembershipConfirmation=!accountState().subscriptionActive;
        if(pendingMembershipConfirmation)showMembershipNotice('Confirming your subscription…');
        else showSubscriptionActivated();
        [500,1600,3600,7000,15000,30000,60000].forEach(delay=>setTimeout(()=>{
          if(pendingMembershipConfirmation&&accountState().signedIn)window.TeacherTilesAccount?.refresh?.().catch(()=>{});
        },delay));
        setTimeout(()=>{if(pendingMembershipConfirmation)showMembershipNotice('Still confirming your subscription. Your tiles will unlock automatically once confirmed.');},65000);
      }else showMembershipNotice('Subscription checkout cancelled. Your membership has not started.');
      if(!pendingMembershipConfirmation)cleanCheckoutQuery();
      return;
    }
    openShop();openCoins();
    if(status==='success'){
      pendingCoinCelebration=readPendingCoinCheckout()||{balance:Number(accountState().coinBalance)||0,startedAt:Date.now()};
      showToast('Payment complete. Your coin balance will update momentarily.');
      maybeCelebrateCoinCheckout();
      [500,1600,3600,7000].forEach(delay=>setTimeout(()=>window.TeacherTilesAccount?.refresh?.().catch(()=>{}),delay));
    }else{
      try{sessionStorage.removeItem(coinCheckoutStorageKey)}catch{}
      showToast('Checkout cancelled — you were not charged.');
    }
    cleanCheckoutQuery();
  }

  toggle.addEventListener('click',openShop);
  close.addEventListener('click',closeShop);
  modal.querySelectorAll('[data-shop-close]').forEach(node=>node.addEventListener('click',closeShop));
  pageButtons.forEach(button=>button.addEventListener('click',()=>{if(button.dataset.shopOpenPage==='home'){activeHoliday='';homeSearch.value='';resetHomeSort()}showPage(button.dataset.shopOpenPage);if(compact.matches)setDrawer(false,navigation.contains(button))}));
  profileCoinCard?.addEventListener('click',()=>{
    document.querySelector('[data-profile-close]')?.click();
    openShop();
    openCoins();
  });
  coinMenuClose?.addEventListener('click',()=>closeCoins());
  coinCelebrationClose?.addEventListener('click',closeCoinCelebration);
  modal.querySelectorAll('[data-shop-banner-target]').forEach(button=>button.addEventListener('click',()=>{
    const target=button.dataset.shopBannerTarget;
    if(target==='membership'){window.TeacherTilesShop.openMembership();return}
    if(target==='halloween'||target==='thanksgiving'||target==='winter-holidays'){
      activeHoliday=target;homeSearch.value='';showPage('home');
      shopHome.querySelector('.shop-holiday-filter')?.focus({preventScroll:true});
    }else showPage(target);
  }));
  dots.forEach(dot=>dot.addEventListener('click',()=>showBanner(Number(dot.dataset.shopBannerDot)||0)));
  function resetAnimatedPreviews(card){
    card.querySelectorAll('[data-transition-preview]').forEach(p=>p.replaceWith(window.TeacherTilesPresentationTransitions.preview(p.dataset.transitionPreview)));
    card.querySelectorAll('[data-effect-preview]').forEach(p=>p.replaceWith(window.TeacherTilesTileEffects.preview(p.dataset.effectPreview)));
  }
  const previewVisibility=new IntersectionObserver(entries=>{for(const {target,isIntersecting} of entries){if(!target.isConnected){previewVisibility.unobserve(target);continue;}target.classList.toggle('is-preview-offscreen',!isIntersecting);}},{root:modal.querySelector('.shop-content')||null,rootMargin:'150px'});
  // Category artwork also animates; pause it when the category leaves the viewport.
  modal.querySelectorAll('.shop-category').forEach(card=>{card.classList.add('is-preview-offscreen');previewVisibility.observe(card)});
  function bindProduct(card){
    card.querySelectorAll('img').forEach(window.prepareShopPreviewImage);
    card.classList.add('is-preview-offscreen');previewVisibility.observe(card);
    card.tabIndex=0;card.setAttribute('aria-label',`View ${card.querySelector('h3')?.textContent||'product'}`);
    card.querySelector('[data-shop-buy]')?.addEventListener('click',event=>{event.stopPropagation();openProduct(card.dataset.shopProduct)});
    card.addEventListener('click',event=>{if(!event.target.closest('button,.subscription-access-crown'))openProduct(card.dataset.shopProduct)});
    card.addEventListener('keydown',event=>{if(event.target===card&&['Enter',' '].includes(event.key)){event.preventDefault();openProduct(card.dataset.shopProduct)}});
  }
  products.forEach(bindProduct);
  coinPacks.forEach(button=>button.addEventListener('click',()=>startCoinCheckout(button)));
  redeemInput?.addEventListener('input',()=>{
    const start=redeemInput.selectionStart;
    redeemInput.value=redeemInput.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,32);
    try{redeemInput.setSelectionRange(start,start)}catch{}
    if(redeemStatus)redeemStatus.textContent='';
  });
  redeemForm?.addEventListener('submit',async event=>{
    event.preventDefault();
    const code=redeemInput?.value.trim()||'';
    if(!redeemStatus)return;
    if(!code){redeemStatus.textContent='Enter a code to continue.';redeemStatus.classList.add('is-error');redeemInput?.focus();return}
    const button=redeemForm.querySelector('button[type="submit"]');
    redeemStatus.classList.remove('is-error');redeemStatus.textContent='Checking code…';
    if(button)button.disabled=true;
    try{
      const previousBalance=Number(accountState().coinBalance)||0;
      const result=await window.TeacherTilesAccount.redeem(code);
      redeemInput.value='';
      const coins=Number(result.coinsAwarded)||0;
      if(result.status==='already_owned')redeemStatus.textContent=result.rewardType==='patch'?'You already have this patch. The code was not used.':'You already own this cosmetic. The code was not used.';
      else if(result.duplicate)redeemStatus.textContent='You have already redeemed this code.';
      else if(result.rewardType==='patch')redeemStatus.textContent='Patch unlocked! Find it in your profile.';
      else if(result.rewardType==='cosmetic')redeemStatus.textContent='Cosmetic unlocked!';
      else if(result.rewardType==='membership_trial')redeemStatus.textContent='Membership trial redeemed. Your membership is being confirmed.';
      else redeemStatus.textContent=`Added ${coins.toLocaleString()} coins to your account.`;
      showToast(redeemStatus.textContent);syncShop();
      if(coins>0&&!result.duplicate){redeemDialog.close();showCoinCelebration(previousBalance,previousBalance+coins);}
    }catch(error){
      redeemStatus.classList.add('is-error');redeemStatus.textContent=errorMessage(error,'That code could not be redeemed.');
    }finally{if(button)button.disabled=false}
  });
  // Keep the same plan choice and checkout safeguards in the shop and in access prompts.
  function selectPlan(plan){
    for(const option of membershipCard.querySelectorAll('[data-plan]'))option.setAttribute('aria-pressed',String(option.dataset.plan===plan));
    syncMembership();
  }
  async function startMembershipCheckout(report=showToast){
    const state=accountState();
    if(state.subscriptionActive||state.subscriptionOverride){syncMembership();report('Your subscription is already active.');return}
    if(membershipCheckoutBusy)return;
    if(state.loading||!state.ready||!window.TeacherTilesAccount?.createSubscriptionCheckout){report('The subscription store is still loading. Please try again.');return}
    if(!state.signedIn){report('Sign in to TeacherTiles to subscribe.');return}
    membershipCheckoutBusy=true;syncMembership();
    try{
      const {url}=await window.TeacherTilesAccount.createSubscriptionCheckout(selectedPlan());
      if(!accountState().subscriptionActive&&!accountState().subscriptionOverride)window.location.assign(url);
    }catch(error){
      report(errorMessage(error,'Subscription checkout could not be opened.'));
    }finally{membershipCheckoutBusy=false;syncMembership()}
  }
  membershipCard?.querySelectorAll('[data-plan]').forEach(choice=>choice.onclick=()=>selectPlan(choice.dataset.plan));
  subscribePreview?.addEventListener('click',()=>startMembershipCheckout());

  const donate=modal.querySelector('.shop-donate');
  const heart=donate.querySelector('.shop-donate-heart').outerHTML;
  const crown=membershipCard.querySelector('.shop-membership-crown svg').outerHTML;
  function supportDialog(kind,title,message){
    const gift=kind==='donation';
    const dialog=document.createElement('dialog');
    const kindClass={donation:'shop-donation-dialog',cosmetic:'shop-product-popup',membership:'halloween-subscription-dialog'};
    dialog.className='entrance-dialog shop-support-dialog '+kindClass[kind];
    dialog.setAttribute('aria-labelledby','shop-support-title');
    dialog.setAttribute('aria-describedby','shop-support-copy');
    dialog.innerHTML=`<article class="entrance-card" data-color="${gift?'berry':'blue'}">
      <div class="entrance-art"><span>${gift?heart:crown}</span></div>
      <button type="button" class="support-close" data-back aria-label="Back"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
      <div class="entrance-copy"><h2 id="shop-support-title"></h2><p id="shop-support-copy"></p></div>
      <div class="support-options"></div>
      <footer><button type="button" class="support-action"></button><small role="status"></small></footer>
    </article>`;
    dialog.querySelector('h2').textContent=title;
    dialog.querySelector('p').textContent=message;
    dialog.querySelector('[data-back]').onclick=()=>dialog.close('back');
    dialog.onkeydown=event=>{if(event.key==='Escape')event.stopPropagation()};
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    return {dialog,options:dialog.querySelector('.support-options'),action:dialog.querySelector('.support-action'),status:dialog.querySelector('[role=status]')};
  }
  function requestMembership({title='Subscription Required',message,board=false,notice=false,products=[]}={}){
    if(document.querySelector('.shop-support-dialog[open]'))return Promise.resolve('back');
    const {dialog,options,action,status}=supportDialog('membership',title,message);
    if(board)dialog.classList.add('board-access-dialog');
    const plans=membershipCard.querySelector('.plan-options').cloneNode(true);
    const summer=membershipCard.querySelector('.free-summer').cloneNode(true);
    summer.hidden=false;
    const labels=products;
    if(labels.length){
      const list=document.createElement('ul');list.className='support-products';
      for(const product of labels){
        const item=document.createElement('li');item.textContent=product;list.append(item);
      }
      options.append(list);
    }
    if(notice)options.hidden=true;else options.append(plans,summer);
    action.dataset.subscribe='';
    const refresh=()=>{
      for(const choice of plans.querySelectorAll('[data-plan]')){
        choice.setAttribute('aria-pressed',String(choice.dataset.plan===selectedPlan()));
        choice.disabled=membershipCheckoutBusy;
      }
      action.disabled=membershipCheckoutBusy;
      action.textContent=notice?'Subscribe':subscribePreview.textContent;
    };
    for(const choice of plans.querySelectorAll('[data-plan]'))choice.onclick=()=>{
      selectPlan(choice.dataset.plan);status.textContent='';refresh();
    };
    action.onclick=async()=>{
      if(notice){dialog.close('subscribe');return}
      status.textContent='';
      const checkout=startMembershipCheckout(text=>{status.textContent=text});
      refresh();
      await checkout;
      refresh();
    };
    function addOption(value,label){
      const button=document.createElement('button');button.type='button';button.className='support-secondary';
      button.textContent=label;button.onclick=()=>dialog.close(value);action.parentElement.append(button);
    }
    if(products.length)addOption('shop','Shop Cosmetics');
    syncMembership();refresh();
    dialog.showModal();
    return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue||'back'),{once:true}));
  }
  const drawerDonate=document.createElement('button');
  drawerDonate.type='button';
  drawerDonate.className='shop-donate-link';
  drawerDonate.setAttribute('aria-haspopup','dialog');
  drawerDonate.innerHTML=heart+'Donate'+icon('m9 6 6 6-6 6');
  buyCoins.after(drawerDonate);
  drawerDonate.onclick=donate.onclick=()=>{
    closeCoins(false);
    stopBannerTimer();
    const {dialog,options,action,status}=supportDialog('donation','Help Keep the Lights On','Your donation helps keep TeacherTiles running and lets us offer more tools for free to teachers and their students.');
    options.innerHTML=`<fieldset>
      <legend>One-Time Donation</legend>
      <div class="donation-amounts"></div>
      <label class="donation-custom">
        <span>Custom Amount</span>
        <span class="donation-money"><span aria-hidden="true">$</span><input type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" aria-describedby="donation-error"></span>
      </label>
      <small id="donation-error" role="status"></small>
    </fieldset>`;
    const amounts=options.querySelector('.donation-amounts');
    for(const amount of [3,5,10,25]){
      const label=document.createElement('label');
      label.innerHTML=`<input type="radio" name="donation" value="${amount}"><span>$${amount}</span>`;
      amounts.append(label);
    }
    const custom=options.querySelector('.donation-money input');
    const error=options.querySelector('#donation-error');
    const updateAmount=()=>{
      const preset=amounts.querySelector('input:checked');
      const value=preset?.value??custom.value.trim();
      // Parse directly into cents to avoid rounding a typed amount.
      const match=/^\$?(\d*)(?:[.,](\d{0,2}))?$/.exec(value);
      const cents=match?Number(match[1]+(match[2]||'').padEnd(2,'0')):0;
      const valid=Number.isSafeInteger(cents)&&cents>0;
      const invalid=!valid&&value!=='';
      custom.setAttribute('aria-invalid',String(invalid));
      error.textContent=invalid?'Enter a positive amount with up to two decimal places.':'';
      if(!valid){
        delete action.dataset.amountCents;
        action.textContent='Donate';
        return;
      }
      action.dataset.amountCents=String(cents);
      action.textContent='Donate $'+(cents/100).toLocaleString('en-US',{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2});
    };
    dialog.addEventListener('close',startBannerTimer,{once:true});
    amounts.querySelector('[value="5"]').checked=true;
    amounts.onchange=()=>{custom.value='';updateAmount()};
    custom.oninput=()=>{
      const selected=amounts.querySelector('input:checked');
      if(selected)selected.checked=false;
      updateAmount();
    };
    updateAmount();
    // Visual preview only. Connect a separate donation checkout here before enabling.
    action.dataset.donate='';action.disabled=true;
    status.textContent='Donations are coming soon. Thank you for your support!';
    dialog.showModal();
  };
  modal.querySelector('.shop-banner')?.addEventListener('pointerenter',stopBannerTimer);
  modal.querySelector('.shop-banner')?.addEventListener('pointerleave',startBannerTimer);
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||modal.hidden||document.querySelector('.impact-question[open]'))return;
    if(redeemDialog.open||document.querySelector('.shop-support-dialog[open]'))return;
    if(coinMenu&&!coinMenu.hidden){closeCoins();return}
    if(compact.matches&&!navigation.inert){setDrawer(false,true);return}
    closeShop();
  });
  window.addEventListener('teachertiles:accountchange',()=>{syncShop();handleCheckoutReturn();maybeCelebrateCoinCheckout()});
  window.addEventListener('teachertiles:shoprequest',event=>{
    const productId=event.detail?.productId;
    openProduct(productId);
  });
  syncStickerShopPackCounts();
  window.TeacherTilesShop={
    open:openShop,
    requestMembership,
    openMembership:()=>{activeHoliday='';homeSearch.value='';resetHomeSort();openShop();closeProduct();closeCoins(false);requestAnimationFrame(()=>{membershipCard?.scrollIntoView({block:'center',behavior:'smooth'});(subscribePreview&&!subscribePreview.disabled&&!subscribePreview.hidden?subscribePreview:membershipCard)?.focus({preventScroll:true});});},
    openProduct,
    openCoins:()=>{openShop();openCoins()},
    openPage:name=>openShop(name),
    previewCoinCelebration:(amount=500)=>{
      const added=Math.max(1,Math.floor(Number(amount)||500));
      const current=Number(accountState().coinBalance)||0;
      openShop();
      requestAnimationFrame(()=>showCoinCelebration(current,current+added));
    },
    sync:()=>{syncShop();syncStickerShopPackCounts();refreshShopBrowsers.forEach(render=>{if(render.pageName===activePage)render()})}
  };
  syncShop();handleCheckoutReturn();
}
