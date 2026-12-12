const SANDBOX_COIN_KEY='teacherTilesCoins';
const SANDBOX_COIN_TOGGLE_KEY='teacherTilesSandboxCoinsEnabled';
const SANDBOX_PREVIOUS_COINS_KEY='teacherTilesSandboxPreviousCoins';
const SANDBOX_SUBSCRIPTION_TOGGLE_KEY='teacherTilesSandboxSubscriptionEnabled:'+(window.TeacherTilesAuth?.user?.uid||'local');
const OWNED_PRODUCTS_KEY='teacherTilesOwnedShopPacks';
const DEFAULT_TILE_SKINS_KEY='teacherTilesDefaultTileSkins';
const SANDBOX_COIN_BALANCE=999999;

if(window.TeacherTilesAdminAccess?.required&&window.TeacherTilesAdminAccess.developer&&!window.__teacherTilesSandboxConsoleLoaded){
  window.__teacherTilesSandboxConsoleLoaded=true;
  const legacyPreview=localStorage.getItem('teacherTilesSandboxSubscriptionEnabled');
  if(legacyPreview!==null){if(localStorage.getItem(SANDBOX_SUBSCRIPTION_TOGGLE_KEY)===null)localStorage.setItem(SANDBOX_SUBSCRIPTION_TOGGLE_KEY,legacyPreview);localStorage.removeItem('teacherTilesSandboxSubscriptionEnabled');}

  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';
  const stylesheetUrl=new URL('./dev-console.css',import.meta.url);
  stylesheetUrl.searchParams.set('v','20261211-home-preview');
  stylesheet.href=stylesheetUrl.href;
  document.head.appendChild(stylesheet);
  document.body.classList.add('sandbox-mode');

  const workspace=document.getElementById('workspace');
  if(workspace&&!workspace.querySelector('.sandbox-watermark')){
    const watermark=document.createElement('div');
    watermark.className='sandbox-watermark';
    watermark.textContent='SANDBOX';
    watermark.setAttribute('aria-hidden','true');
    workspace.appendChild(watermark);
  }

  const boardButton=document.getElementById('boards-toggle');
  const devButton=document.createElement('button');
  devButton.id='sandbox-dev-console-toggle';
  devButton.className='workspace-control workspace-tooltip-control sandbox-dev-toggle';
  devButton.type='button';
  devButton.setAttribute('aria-label','Open Dev Console');
  devButton.setAttribute('aria-expanded','false');
  devButton.innerHTML=`
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.1 8.2 4.3 12l3.8 3.8M15.9 8.2l3.8 3.8-3.8 3.8M13.7 5.8l-3.4 12.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span class="upcoming-control__tooltip"><strong>Dev Console</strong></span>`;
  boardButton?.insertAdjacentElement('afterend',devButton);
  const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const resetIcon = icon('M3 4v6h6M3 10a9 9 0 1 1 2 8');
  const toggle = (id,label) => `<span class="sandbox-switch"><input type="checkbox" role="switch" id="${id}" aria-label="${label}"><i aria-hidden="true"></i></span>`;
  const consoleRoot=document.createElement('dialog');
  consoleRoot.id='sandbox-dev-console';
  consoleRoot.className='sandbox-dev-console';
  consoleRoot.setAttribute('aria-labelledby','sandbox-dev-console-title');
  devButton.setAttribute('aria-controls',consoleRoot.id);
  devButton.setAttribute('aria-haspopup','dialog');
  consoleRoot.innerHTML=`
    <div class="sandbox-dev-console__panel">
      <header class="sandbox-dev-console__header">
        ${devButton.querySelector('svg').outerHTML}
        <h2 id="sandbox-dev-console-title">Dev Console</h2>
        <span>Sandbox</span>
        <button class="sandbox-dev-console__close" type="button" aria-label="Close Dev Console">
          ${icon('M6 6l12 12M6 18 18 6')}
        </button>
      </header>
      <div class="sandbox-dev-console__body">
        <section class="sandbox-wallet" aria-label="Testing coins">
          <label for="sandbox-unlimited-coins">
            <img src="assets/shop/coin.png" alt="">
            <span><strong>Testing Coins</strong><output id="sandbox-coin-total" aria-live="polite"></output></span>
            ${toggle('sandbox-unlimited-coins','Testing Coins')}
          </label>
          <div class="sandbox-wallet__actions">
            <button type="button" id="sandbox-reset-coins">${resetIcon}<span>Reset Coins</span></button>
            <button type="button" id="sandbox-play-coin-animation" title="Preview the +500 coin animation without adding coins">
              ${icon('M8 5v14l11-7z')}Preview +500
            </button>
          </div>
          <small>Testing and resets leave your account balance unchanged.</small>
        </section>
        <label class="sandbox-dev-setting" for="sandbox-active-subscription">
          <span class="sandbox-dev-icon">${icon('M3 6l5 4 4-7 4 7 5-4-2 11H5zM6 21h12')}</span>
          <span><strong>Subscription Preview</strong><small>Try subscriber features and badges.</small></span>
          ${toggle('sandbox-active-subscription','Subscription Preview')}
        </label>
        <label class="sandbox-dev-setting" for="sandbox-test-members">
          <span class="sandbox-dev-icon">${icon('M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 20v-1a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v1M18 5a4 4 0 0 1 0 7M20 15q3 1 3 5')}</span>
          <span><strong>Test Members</strong><small>Add 10 sample members per organization.</small></span>
          ${toggle('sandbox-test-members','Test Members')}
        </label>
        <div class="sandbox-dev-setting">
          <span class="sandbox-dev-icon">${icon('M5 7h14l2 14H3zM8 10V6a4 4 0 1 1 8 0v4')}</span>
          <span><strong>Owned Items</strong><small>Clear local purchases and default skins.</small></span>
          <button id="sandbox-reset-owned-items" aria-label="Reset Owned Items" type="button">${resetIcon} Reset</button>
        </div>
        <div id="sandbox-dev-console-status" role="status" aria-live="polite"></div>
      </div>
      <footer>
        <a href="./" class="sandbox-portal-return">${icon('M20 12H4m7-7-7 7 7 7')}Developer Portal</a>
        <a href="./home.html" target="_blank" rel="noopener noreferrer" title="Opens in a new tab">
          ${icon('M3 10l9-7 9 7M5 9v12h5v-7h4v7h5V9')}Preview Dev Homepage
        </a>
      </footer>
    </div>`;
  document.body.appendChild(consoleRoot);
  const coinsToggle=consoleRoot.querySelector('#sandbox-unlimited-coins');
  const subscriptionToggle=consoleRoot.querySelector('#sandbox-active-subscription');
  const coinAnimationButton=consoleRoot.querySelector('#sandbox-play-coin-animation');
  const resetButton=consoleRoot.querySelector('#sandbox-reset-owned-items');
  const status=consoleRoot.querySelector('#sandbox-dev-console-status');
  const closeButton=consoleRoot.querySelector('.sandbox-dev-console__close');
  const resetCoins=consoleRoot.querySelector('#sandbox-reset-coins');
  const coinTotal=consoleRoot.querySelector('#sandbox-coin-total');

  const readCoins=()=>Math.max(0,Number.parseInt(localStorage.getItem(SANDBOX_COIN_KEY)||'0',10)||0);
  // Existing unlimited wallets predate the zero-balance test mode.
  const testingBalance=()=>localStorage.getItem(SANDBOX_COIN_KEY)==='0'?0:SANDBOX_COIN_BALANCE;
  const readOwned=()=>{try{const value=JSON.parse(localStorage.getItem(OWNED_PRODUCTS_KEY)||'[]');return Array.isArray(value)?[...new Set(value.map(String))]:[]}catch{return[]}};
  const writeOwned=owned=>localStorage.setItem(OWNED_PRODUCTS_KEY,JSON.stringify([...new Set(owned.map(String))]));
  const writeCoins=coins=>{
    const next=Math.max(0,Math.floor(Number(coins)||0));
    localStorage.setItem(SANDBOX_COIN_KEY,String(next));
    window.dispatchEvent(new CustomEvent('teachertiles:coinschange',{detail:{coins:next}}));
  };
  let statusTimer;
  const setStatus=message=>{
    clearTimeout(statusTimer);
    status.textContent=message;
    statusTimer=setTimeout(()=>{status.textContent=''},4500);
  };
  const coinsEnabled=()=>localStorage.getItem(SANDBOX_COIN_TOGGLE_KEY)==='true';
  const subscriptionEnabled=()=>localStorage.getItem(SANDBOX_SUBSCRIPTION_TOGGLE_KEY)==='true';
  const testMembersToggle=consoleRoot.querySelector('#sandbox-test-members');
  const testMembersKey='teacherTilesTestMembers:'+(window.TeacherTilesAuth?.user?.uid||'local');
  testMembersToggle.checked=sessionStorage.getItem(testMembersKey)==='true';
  testMembersToggle.onchange=()=>{sessionStorage.setItem(testMembersKey,String(testMembersToggle.checked));window.dispatchEvent(new Event('teachertiles:testmemberschange'));};
  window.TeacherTilesSandbox={get testMembersEnabled(){return testMembersToggle.checked},get coinsEnabled(){return coinsEnabled()},get subscriptionEnabled(){return subscriptionEnabled()}};

  window.dispatchEvent(new Event('teachertiles:testmemberschange'));
  function renderWallet(){
    coinsToggle.checked=coinsEnabled();
    const empty=coinsToggle.checked && testingBalance()===0;
    coinTotal.textContent=coinsToggle.checked ? testingBalance().toLocaleString() : 'Off';
    resetCoins.querySelector('span').textContent=empty?'Refill Coins':'Reset Coins';
    resetCoins.title=empty?'Set testing coins to 999,999':'Set testing coins to 0';
  }
  function syncBalance(state){
    const formatted=Number(state.coinBalance||0).toLocaleString();
    for(const id of ['profile-coin-balance','shop-coin-balance']){
      const balance=document.getElementById(id);
      if(!balance)continue;
      balance.textContent=formatted;
      const button=balance.closest('button');
      if(!button)continue;
      button.setAttribute('aria-label','Open the coin shop. Balance: '+formatted+' coins.');
      button.dataset.coinDigits=String(formatted.length);
      button.classList.toggle('is-wide-balance',formatted.length>9);
      button.classList.toggle('is-extra-wide-balance',formatted.length>13);
    }
  }
  // Account refreshes update the real balance underneath the sandbox preview.
  window.addEventListener('teachertiles:accountchange',()=>{
    if(coinsEnabled() && window.TeacherTilesAccount?.state)syncBalance(window.TeacherTilesAccount.state);
  });
  const syncSandboxAccount=()=>{
    renderWallet();
    const state=window.TeacherTilesAccount?.state;
    if(!state)return;
    syncBalance(state);
    const sandboxAccess=coinsEnabled();
    const sandboxLabels={
      'shop-toggle':['Open shop','Sign in to open shop'],'theme-shelf-toggle':['Open theme shelf','Sign in to open themes'],
      'sticker-shelf-toggle':['Open sticker shelf','Sign in to open stickers'],'tile-skins-shelf-toggle':['Open Tile Skins shelf','Sign in to open Tile Skins']
    };
    Object.entries(sandboxLabels).forEach(([id,labels])=>{
      const control=document.getElementById(id);
      if(control)control.setAttribute('aria-label',(sandboxAccess||state.signedIn)?labels[0]:labels[1]);
    });
    window.dispatchEvent(new CustomEvent('teachertiles:accountchange',{detail:state}));
    window.dispatchEvent(new CustomEvent('teachertiles:shopownershipchange',{detail:{owned:[...(state.ownedProductIds||[])]}}));
  };

  let accountBridgeInstalled=false;
  const installAccountBridge=()=>{
    const account=window.TeacherTilesAccount;
    if(!account||accountBridgeInstalled)return Boolean(accountBridgeInstalled);
    const stateDescriptor=Object.getOwnPropertyDescriptor(account,'state');
    const realState=stateDescriptor?.get?.bind(account);
    const realOwns=account.owns?.bind(account);
    const realPurchase=account.purchase?.bind(account);
    if(!realState||!realOwns||!realPurchase)return false;
    Object.defineProperty(account,'state',{configurable:true,get(){
      const state=realState();
      if(!coinsEnabled()&&!subscriptionEnabled())return state;
      return{
        ...state,
        ...(coinsEnabled()?{ready:true,loading:false,signedIn:true,coinBalance:testingBalance(),ownedProductIds:readOwned()}:{}),
        subscriptionActive:subscriptionEnabled()?true:Boolean(state.subscriptionActive)
      };
    }});
    account.owns=productId=>coinsEnabled()?readOwned().includes(String(productId||'')):realOwns(productId);
    account.purchase=async (productId,price)=>{
      if(!coinsEnabled())return realPurchase(productId,price);
      const id=String(productId||'');
      const owned=readOwned();
      const alreadyOwned=owned.includes(id);
      if(!alreadyOwned && testingBalance()===0 && price!==0){
        const error=new Error('Refill testing coins in the Dev Console.');
        if(price>0)error.details={shortfall:price};
        throw error;
      }
      if(id&&!alreadyOwned){owned.push(id);writeOwned(owned)}
      syncSandboxAccount();
      return{alreadyOwned,coinBalance:testingBalance(),ownedProductIds:readOwned()};
    };
    accountBridgeInstalled=true;
    syncSandboxAccount();
    return true;
  };
  if(!installAccountBridge()){
    let attempts=0;
    const bridgeTimer=setInterval(()=>{attempts++;if(installAccountBridge()||attempts>=80)clearInterval(bridgeTimer)},100);
  }

  const setTestingCoins=(enabled,balance=SANDBOX_COIN_BALANCE)=>{
    if(enabled){
      if(!coinsEnabled())localStorage.setItem(SANDBOX_PREVIOUS_COINS_KEY,String(readCoins()));
      localStorage.setItem(SANDBOX_COIN_TOGGLE_KEY,'true');
      writeCoins(balance);
    }else{
      const previous=Math.max(0,Number.parseInt(localStorage.getItem(SANDBOX_PREVIOUS_COINS_KEY)||'0',10)||0);
      localStorage.removeItem(SANDBOX_COIN_TOGGLE_KEY);
      localStorage.removeItem(SANDBOX_PREVIOUS_COINS_KEY);
      writeCoins(previous);
    }
    setStatus('');
    installAccountBridge();
    syncSandboxAccount();
  };

  let previewSync=Promise.resolve(),retryPreview=false;
  const syncSubscriptionPreview=enabled=>{
    previewSync=previewSync.catch(()=>{}).then(()=>window.TeacherTilesAuth.call('setDeveloperSubscriptionPreview',{enabled}));
    retryPreview=false;
    previewSync.catch(()=>{
      retryPreview=true;
      setStatus('Subscription preview is local. Reopen the console to retry syncing the badge.');
    });
  };
  const setTestingSubscription=enabled=>{
    if(enabled)localStorage.setItem(SANDBOX_SUBSCRIPTION_TOGGLE_KEY,'true');
    else localStorage.removeItem(SANDBOX_SUBSCRIPTION_TOGGLE_KEY);
    subscriptionToggle.checked=enabled;
    syncSubscriptionPreview(enabled);
    installAccountBridge();
    syncSandboxAccount();
  };

  const openConsole=()=>{
    if(retryPreview)syncSubscriptionPreview(subscriptionEnabled());
    renderWallet();
    consoleRoot.showModal();
    devButton.setAttribute('aria-expanded','true');
    closeButton.focus({preventScroll:true});
  };
  const closeConsole=()=>consoleRoot.close();
  consoleRoot.addEventListener('close',()=>{
    devButton.setAttribute('aria-expanded','false');
    devButton.focus({preventScroll:true});
  });
  consoleRoot.addEventListener('click',event=>{
    if(event.target===consoleRoot)closeConsole();
  });
  consoleRoot.addEventListener('keydown',event=>event.stopPropagation());
  devButton.addEventListener('click',openConsole);
  closeButton.addEventListener('click',closeConsole);
  resetCoins.addEventListener('click',()=>{
    const refill=coinsEnabled() && testingBalance()===0;
    setTestingCoins(true,refill?SANDBOX_COIN_BALANCE:0);
  });
  coinsToggle.addEventListener('change',()=>setTestingCoins(coinsToggle.checked));
  subscriptionToggle.addEventListener('change',()=>setTestingSubscription(subscriptionToggle.checked));
  coinAnimationButton.addEventListener('click',()=>{
    const preview=window.TeacherTilesShop?.previewCoinCelebration;
    if(typeof preview!=='function'){
      setStatus('The coin animation is still loading. Try again in a moment.');
      return;
    }
    closeConsole();
    window.setTimeout(()=>preview(500),190);
  });
  window.addEventListener('storage',event=>{
    if(event.key===SANDBOX_COIN_TOGGLE_KEY || event.key===SANDBOX_COIN_KEY)syncSandboxAccount();
  });
  resetButton.addEventListener('click',()=>{
    localStorage.removeItem(OWNED_PRODUCTS_KEY);
    localStorage.removeItem(DEFAULT_TILE_SKINS_KEY);
    window.dispatchEvent(new CustomEvent('teachertiles:shopownershipchange',{detail:{owned:[]}}));
    window.dispatchEvent(new CustomEvent('teachertiles:tileskinchange',{detail:{defaults:{}}}));
    syncSandboxAccount();
    setStatus('Local purchases and default skins cleared.');
  });
  if(boardButton){
    const syncVisibility=()=>{
      devButton.classList.toggle('is-revealed',boardButton.classList.contains('is-revealed'));
      devButton.classList.toggle('is-near',boardButton.classList.contains('is-near'));
    };
    new MutationObserver(syncVisibility).observe(boardButton,{attributes:true,attributeFilter:['class']});
    syncVisibility();
  }

  coinsToggle.checked=coinsEnabled();
  subscriptionToggle.checked=subscriptionEnabled();
  syncSubscriptionPreview(subscriptionToggle.checked);
  if(coinsToggle.checked)writeCoins(testingBalance());
}
