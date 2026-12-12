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
export function startSiteActivity(getUser,call,profile) {
  let pending=false;
  const queue = 'indexedDB' in window ? import('./tile-usage-queue.js?v=20261211-placements').catch(()=>null) : Promise.resolve(null);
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
  let milestoneTimer;
  let importedUid;
  function importHistory() {
    const uid = getUser()?.uid;
    if (!uid || uid === importedUid || window.ClassConnectPolicy) return;
    importedUid = uid;
    queue.then(store => store?.importMenuHistory(uid)).catch(() => { importedUid = null; });
  }
  window.addEventListener('teachertiles:authchange', importHistory);
  importHistory();
  const place = (tiles, stickers) => {
    const uid = getUser()?.uid;
    if (!uid || window.ClassConnectPolicy) return;
    importHistory();
    queue.then(async store => {
      const counts = await store?.recordProfilePlacement(uid, tiles, stickers);
      const saved = profile?.totals(uid);
      if (!counts || !saved || uid !== getUser()?.uid) return;
      if ((saved.tiles < 100 && saved.tiles + counts.tiles >= 100) ||
          (saved.stickers < 1000 && saved.stickers + counts.stickers >= 1000)) {
        clearTimeout(milestoneTimer);
        milestoneTimer = setTimeout(() => flush(uid).catch(() => {}), 300);
      }
    }).catch(() => {});
  };
  window.TeacherTilesPlacement = place;

  // Share an in-flight check-in with the dialog. Only send an extra request
  // when there are unsynced additions at a milestone or when viewing the profile.
  let sending;
  async function sendActivity(uid, heartbeat) {
    const store = await queue;
    let batch, additions;
    try {
      additions = await store?.pendingProfilePlacements(uid);
      if (heartbeat) batch = await store?.pendingPlacements(uid);
    } catch {}
    if ((!heartbeat && !additions) || getUser()?.uid !== uid) return;
    const data = {};
    if (batch) data.placements = batch;
    if (additions) data.profilePlacements = additions;
    const result = await call('recordSiteActivity', data);
    const response = result?.data;
    if (response?.profileTotals && getUser()?.uid === uid) profile?.update(uid, response);
    if (batch && response) await store.finishPlacementBatch(uid, batch.id, response);
    if (additions) {
      if (response?.profileAck !== additions.id) throw new Error('Placement sync pending');
      await store.finishProfilePlacements(uid, additions.id);
    }
    return !!additions;
  }
  function flush(uid, heartbeat = false) {
    const next = async () => {
      const sent = await sendActivity(uid, heartbeat);
      // Include any additions queued behind an earlier failed attempt.
      if (sent && !heartbeat) await sendActivity(uid, false);
    };
    sending = (sending || Promise.resolve()).then(next, next);
    return sending;
  }
  profile?.connect(flush);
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
      try { await flush(user.uid, true); } catch {}
    };
    pending=true;
    try{if(navigator.locks)await navigator.locks.request(key,{ifAvailable:true},lock=>lock?send():undefined);else await send();}finally{pending=false;}
  };
  const timer=setInterval(tick,30000);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('teachertiles:authchange',tick);
  void tick();
  return ()=>{
    window.removeEventListener('teachertiles:authchange', importHistory);
    clearTimeout(milestoneTimer);
    if(window.TeacherTilesPlacement===place)delete window.TeacherTilesPlacement;
    if(window.TeacherTilesImpact===track)delete window.TeacherTilesImpact;
    if(window.TeacherTilesPbisAward===award)delete window.TeacherTilesPbisAward;
    if(window.TeacherTilesQuietSample===listen)delete window.TeacherTilesQuietSample;
    clearInterval(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('teachertiles:authchange',tick);};
}
