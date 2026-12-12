// Use the existing catalog refresh and account events. A stale cache can render
// the menu offline, but must never be the basis for deleting board content.
export function watchFeaturedTiles(){
  if(window.ClassConnectPolicy)return ()=>{};
  let verified=false,scheduled=false,prompt=null;
  const legacy=new Set();

  function schedule(){
    if(scheduled)return;
    scheduled=true;
    queueMicrotask(()=>{scheduled=false;review();});
  }

  function affected(){
    const rows=[];
    for(const module of workspace.querySelectorAll(':scope > .module')){
      const tabs=module._tileTabs;
      const pages=tabs?tabs.items.map((page,i)=>i===tabs.active?module:page):[module];
      const expired=new Map();
      pages.forEach((page,index)=>{
        const type=page===module?module.dataset.type:page.type;
        const item=menuTilesByType.get(type);
        if(!item)return;
        const plan=item.dataset;
        // Older saves predate the grant marker. Recognize the original lineup
        // and entries observed as featured before this catalog update.
        const dataset=page.dataset??={};
        if(plan.featured==='true'&&plan.premium==='true'){
          dataset.featuredFree='true';
        }else if(plan.premium==='false'){
          if(dataset.featuredFree==='true')dataset.featuredFree='false';
        }else if(plan.subscriberOnly==='true'&&
          (dataset.featuredFree==='true'||(dataset.featuredFree==null&&legacy.has(type)))){
          expired.set(index,type);
        }
      });
      if(expired.size)rows.push({module,expired,total:pages.length});
    }
    return rows;
  }

  function sameBoard(before,after){
    return before.length===after.length&&before.every(({module,expired,total},i)=>{
      const row=after[i];
      return module===row.module&&total===row.total&&expired.size===row.expired.size&&
        [...expired].every(([index,type])=>row.expired.get(index)===type);
    });
  }

  function eligible(){
    const state=window.TeacherTilesAccount?.state;
    return verified&&state?.ready&&state.signedIn&&state.accessVerified&&!state.loading&&
      !state.districtPremium&&!menuHasSubscription()&&!workspace.inert&&!window.ClassConnectPolicy;
  }

  async function review(){
    const account=window.TeacherTilesAccount?.state;
    const rows=eligible()?affected():[];
    if(prompt){
      if(account?.userId!==prompt.uid||!sameBoard(prompt.rows,rows))prompt.cancel.abort();
      return;
    }
    if(!rows.length||!window.TeacherTilesShop?.requestMembership)return;
    const other=document.querySelector('.shop-support-dialog[open]');
    if(other){
      other.addEventListener('close',schedule,{once:true});
      return;
    }
    const expiredTiles=rows.flatMap(row=>[...row.expired.values()].map(type=>
      menuTilesByType.get(type).querySelector('strong')?.textContent.trim()||type));
    const cancel=new AbortController();
    prompt={uid:account.userId,rows,cancel};
    try{
      const action=await window.TeacherTilesShop.requestMembership({
        title:'Featured Free Access Ended',
        message:'A featured free tile on your board is not longer featured. It will be removed from your board after this message unless you subscribe!',
        expiredTiles,signal:cancel.signal
      });
      if(action==='remove'&&!cancel.signal.aborted&&eligible()&&
          window.TeacherTilesAccount.state.userId===account.userId&&sameBoard(rows,affected())){
        removeExpired(rows);
      }
    }finally{
      prompt=null;
      if(cancel.signal.aborted)schedule();
    }
  }

  for(const event of ['teachertiles:boardloaded','teachertiles:accountchange','teachertiles:authchange',
    'teachertiles:shopownershipchange','teachertiles:tileaccesschange'])window.addEventListener(event,schedule);
  new MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.classList?.contains('module'))))schedule();
  }).observe(workspace,{childList:true,attributes:true,attributeFilter:['inert']});

  return data=>{
    verified=Number.isFinite(data.fetchedAt)&&Date.now()-data.fetchedAt<60000;
    for(const [type,item] of menuTilesByType){
      if(item.dataset.featuredDefault==='true'||item.dataset.featured==='true')legacy.add(type);
    }
    schedule();
  };
}

function removeExpired(rows){
  window.TeacherTilesEditHistory?.flush();
  const affected=new Set(rows.map(row=>row.module));
  // A tab merge or edit can also restore an expired page. Discard only the
  // history involving these tiles, keeping unrelated edits available to Undo.
  for(const stack of [undoStack,redoStack]){
    for(let i=stack.length-1;i>=0;i--){
      const action=stack[i];
      if(!historyElements(action).some(el=>affected.has(el)))continue;
      if(action.elements)action.elements=action.elements.filter(el=>!affected.has(el));
      if(action.entries&&action.type!=='tab-merge')action.entries=action.entries.filter(e=>!affected.has(e.el));
      if(action.type==='tab-merge'||!historyElements(action).length||affected.has(action.el)){
        stack.splice(i,1);
      }
    }
  }
  for(const {module,expired,total} of rows){
    if(total>expired.size){
      window.TeacherTilesTabs.removeExpired(module,new Set(expired.keys()));
    }else{
      deleteModules([module],{record:false});
      module._cleanup?.();
    }
  }
  normalizeSnapGroups();
  notifyBoardChanged('featured-free-expired');
}
