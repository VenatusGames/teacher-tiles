// Sample the running mode at second boundaries. Require consecutive frames so
// starts, stalls and hidden time cannot create a backlog of unobserved minutes.
export function quietTracker(onSecond) {
  const sources = new WeakMap();
  const credited = new Map();
  let owner;
  return (uid, tile, mode, context, stream, quiet, now = Date.now()) => {
    if (!uid || !tile) return;
    const second = Math.floor(now / 1000);
    const previous = sources.get(tile);
    if (previous && previous.second === second && now - previous.time < 200) return;
    sources.set(tile, {uid, mode, time: now, second});
    if (!previous || previous.uid !== uid || previous.mode !== mode ||
        previous.second === second || now - previous.time > 750) return;
    if (owner !== uid) { owner = uid; credited.clear(); }
    const metric = mode === 'ambient' ? 'ambientSeconds' : mode === 'timer' ? 'timerSeconds' : 'quietSeconds';
    if (credited.get(metric) === second) return;
    if (metric === 'quietSeconds') {
      const track = stream?.getAudioTracks?.()[0];
      if (!quiet || context?.state !== 'running' || track?.readyState !== 'live' ||
          !track.enabled || track.muted) return;
    }
    if (!tile.isConnected || tile.hidden || tile.checkVisibility?.({visibilityProperty:true}) === false) return;
    credited.set(metric, second);
    onSecond(uid, metric, now);
  };
}

// One lightweight activity update per account per five minutes, shared across tabs.
export function startSiteActivity(getUser,call) {
  let pending=false;
  const queue = 'indexedDB' in window ? import('./tile-usage-queue.js?v=20261211-classroom').catch(()=>null) : Promise.resolve(null);
  const track=(action,boardId,createdAt)=>{
    const uid=getUser()?.uid;
    if(!uid || window.ClassConnectPolicy || document.hidden)return;
    queue.then(store=>store?.recordImpact(uid,action,boardId,createdAt)).catch(()=>{});
  };
  window.TeacherTilesImpact=track;
  const record = (uid, metric, count, now = Date.now()) => {
    queue.then(store => store?.recordClassroom(uid, metric, count, now)).catch(() => {});
  };
  const award = count => {
    const uid = getUser()?.uid;
    if (uid && !window.ClassConnectPolicy) record(uid, 'pbis', count);
  };
  const sample = quietTracker((uid, metric, now) => record(uid, metric, 1, now));
  const listen = (tile, mode, context, stream, quiet) => {
    if (!document.hidden && !window.ClassConnectPolicy) sample(getUser()?.uid, tile, mode, context, stream, quiet);
  };
  window.TeacherTilesPbisAward = award;
  window.TeacherTilesQuietSample = listen;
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
  return ()=>{
    if(window.TeacherTilesImpact===track)delete window.TeacherTilesImpact;
    if(window.TeacherTilesPbisAward===award)delete window.TeacherTilesPbisAward;
    if(window.TeacherTilesQuietSample===listen)delete window.TeacherTilesQuietSample;
    clearInterval(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('teachertiles:authchange',tick);};
}
