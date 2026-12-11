// One lightweight activity update per account per five minutes, shared across tabs.
export function startSiteActivity(getUser,call) {
  let pending=false;
  const queue = 'indexedDB' in window ? import('./tile-usage-queue.js?v=20261211-impact').catch(()=>null) : Promise.resolve(null);
  const track=(action,boardId,createdAt)=>{
    const uid=getUser()?.uid;
    if(!uid || window.ClassConnectPolicy || document.hidden)return;
    queue.then(store=>store?.recordImpact(uid,action,boardId,createdAt)).catch(()=>{});
  };
  window.TeacherTilesImpact=track;
  const tick=async()=>{
    const user=getUser();if(!user||document.hidden||pending)return;
    const store=await queue;
    // Restored boards count too. Ignore student sessions, previews, and hidden boards.
    const workspace=document.getElementById('workspace');
    if(!window.ClassConnectPolicy&&workspace?.getClientRects().length&&getComputedStyle(workspace).visibility!=='hidden'){
      const types=[...workspace.querySelectorAll(':scope > .module[data-type]')]
        .filter(tile=>!tile.hidden&&!tile.querySelector('.halloween-locked:not([hidden])')&&tile.getClientRects().length&&getComputedStyle(tile).visibility!=='hidden')
        .map(tile=>tile.dataset.type);
      try{await store?.sampleBoard(user.uid,types)}catch{}
    }
    const key='teacherTilesActivity:'+user.uid;
    const send=async()=>{
      let last=0;try{last=Number(localStorage.getItem(key)||0)}catch{}
      if(Date.now()-last<300000)return;
      // Reserve the interval before sending, including failures, to avoid retry storms.
      try{localStorage.setItem(key,String(Date.now()))}catch{}
      let batch;
      try { batch = await store?.pendingPlacements(user.uid); } catch {}
      try {
        const result = await call('recordSiteActivity',batch ? {placements:batch} : {});
        if (batch && result?.data) await store.finishPlacementBatch(user.uid,batch.id,result.data);
      } catch {}
    };
    pending=true;
    try{if(navigator.locks)await navigator.locks.request(key,{ifAvailable:true},lock=>lock?send():undefined);else await send();}finally{pending=false;}
  };
  const timer=setInterval(tick,30000);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('teachertiles:authchange',tick);
  void tick();
  return ()=>{if(window.TeacherTilesImpact===track)delete window.TeacherTilesImpact;clearInterval(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('teachertiles:authchange',tick);};
}
