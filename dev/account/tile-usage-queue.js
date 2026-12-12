// Transactions keep an outgoing presence batch immutable across tabs and retries.
// A separate database prevents legacy observation counts from entering this metric.
let opening;
function database() {
  if (!opening) opening = new Promise((resolve,reject) => {
    const request = indexedDB.open('teacherTilesTileUserDays',1);
    request.onupgradeneeded = () => request.result.createObjectStore('counts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { opening = null; reject(request.error); };
  });
  return opening;
}
async function update(uid, change) {
  const db = await database();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('counts','readwrite'), store = tx.objectStore('counts');
    const get = store.get(uid);
    let result;
    get.onsuccess = () => {
      const state = get.result || {days:{}};
      const edit = change(state);
      if (edit?.save) store.put(state,uid);
      result = edit?.value;
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
  });
}
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
// One account/type/day, shared across tabs. Never count duplicate tile instances.
export function sampleBoard(uid,types,now=Date.now()) {
  const ids=[...new Set(types.filter(id=>/^[a-z][a-z0-9_-]{0,79}$/.test(id)))];
  if(!ids.length)return;
  return update(uid,state=>{
    if(now-(state.sampledAt||0)<300000)return;
    state.sampledAt=now;
    const day=dayFormat.format(now);
    const today=state.days[day] || {};
    for(const id of ids)today[id]=true;
    state.days[day]=today;
    const cutoff=dayFormat.format(now-8*86400000);
    for(const date of Object.keys(state.days))if(date<cutoff)delete state.days[date];
    return {save:true};
  });
}
// The same IndexedDB transaction owns observations and action counts across tabs.
export function recordImpact(uid, action, boardId, createdAt, now=Date.now()) {
  const day=dayFormat.format(now);
  const monday=new Date(day+'T12:00:00Z');
  monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
  const week=monday.toISOString().slice(0,10);
  return update(uid,state=>{
    if(action==='boards'){
      if(!boardId || !createdAt || dayFormat.format(createdAt)>=day)return;
      if(state.reuseDay!==day){state.reuseDay=day;state.reused=[];}
      if(state.reused.includes(boardId))return;
      state.reused.push(boardId);
    }
    state.impact ||= {};
    const counts=state.impact[week] ||= {};
    if((counts[action]||0)>=5000)return;
    counts[action]=(counts[action]||0)+1;
    state.impactDays ||= {};
    const daily=state.impactDays[day] ||= {};
    daily[action]=(daily[action]||0)+1;
    return {save:true};
  });
}
// No student, class, tile or audio information is needed to count awards or time.
export function recordClassroom(uid, metric, count, now = Date.now()) {
  if (!['pbis', 'quietSeconds', 'ambientSeconds', 'timerSeconds'].includes(metric) || !Number.isSafeInteger(count) || count <= 0) return;
  const day = dayFormat.format(now);
  return update(uid, state => {
    state.classroomDays ||= {};
    const bucket = state.classroomDays[day] ||= {};
    if (metric !== 'pbis') {
      // Shared across tabs. A simultaneous timer and microphone each get a
      // mode observation but together contribute just one second to the total.
      const second = Math.floor(now / 1000);
      state.lastMeterSecond ||= {};
      if (second <= (state.lastMeterSecond[metric] || 0)) return;
      state.lastMeterSecond[metric] = second;
      if (second > (state.lastMeterSecond.all || 0)) {
        state.lastMeterSecond.all = second;
        bucket.activitySeconds = (bucket.activitySeconds || 0) + 1;
      }
    }
    bucket[metric] = (bucket[metric] || 0) + count;
    return {save: true};
  });
}

export function pendingPlacements(uid) {
  return update(uid,state => {
    if (Date.now() < (state.nextAt || 0)) return;
    if (state.flight) return {value:state.flight};
    if (!Object.keys(state.days).length && !state.impact && !state.classroomDays) return;
    state.flight = {id:crypto.randomUUID(),kind:'board-user-days',days:Object.fromEntries(Object.entries(state.days).map(([day,types])=>[day,Object.keys(types)]))};
    if (state.classroomDays) {
      state.flight.classroomDays = state.classroomDays;
      delete state.classroomDays;
    }
    if(state.impactDays){state.flight.impactDays=state.impactDays;delete state.impactDays;}
    if(state.impact){state.flight.impact=state.impact;delete state.impact;}
    state.days = {};
    return {save:true,value:state.flight};
  });
}
export function finishPlacementBatch(uid,id,reply) {
  return update(uid,state => {
    if (state.flight?.id !== id) return;
    if (reply.placementAck) delete state.flight;
    state.nextAt = Number(reply.nextPlacementAt) || 0;
    return {save:true};
  });
}

// Profile counts measure explicit additions, even when the same type is added twice.
// A retry keeps its original ID and counts. New additions wait for the next batch.
export function recordProfilePlacement(uid, tiles, stickers) {
  return update(uid, state => {
    const counts = state.profilePending ||= {tiles: 0, stickers: 0};
    counts.tiles += tiles;
    counts.stickers += stickers;
    return {save: true, value: {...counts}};
  });
}

// The Add Tile menu already stores successful additions for this account and browser.
// Freeze the pre-update total before the first new placement can change it.
export function importMenuHistory(uid) {
  let tiles = 0;
  try {
    const history = JSON.parse(localStorage.getItem('teacherTiles.placements.v1.' + uid) || '{}');
    for (const entry of Object.values(history)) {
      if (Number.isSafeInteger(entry?.count) && entry.count > 0) tiles += entry.count;
    }
  } catch {}
  return update(uid, state => {
    if (state.profileStarted) return;
    state.profileStarted = true;
    const pending = state.profilePending ||= {tiles: 0, stickers: 0};
    pending.tiles += Math.min(tiles, 999000);
    pending.initial = true;
    return {save: true};
  });
}

export function pendingProfilePlacements(uid) {
  return update(uid, state => {
    if (state.profileFlight) return {value: state.profileFlight};
    const pending = state.profilePending;
    if (!pending?.initial && !pending?.tiles && !pending?.stickers) return;
    const batch = {id: crypto.randomUUID(), tiles: Math.min(pending.tiles, 5000), stickers: Math.min(pending.stickers, 5000)};
    if (pending.initial) {
      batch.initial = true;
      batch.tiles = Math.min(1000000, pending.tiles);
      delete pending.initial;
    }
    pending.tiles -= batch.tiles;
    pending.stickers -= batch.stickers;
    state.profileFlight = batch;
    return {save: true, value: batch};
  });
}

export function finishProfilePlacements(uid, ack) {
  return update(uid, state => {
    if (ack && state.profileFlight?.id === ack) {
      delete state.profileFlight;
      return {save: true};
    }
  });
}
