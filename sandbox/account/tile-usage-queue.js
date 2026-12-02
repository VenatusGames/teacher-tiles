// Transactions keep the outgoing batch immutable while new board observations accumulate across tabs.
let opening;
function database() {
  if (!opening) opening = new Promise((resolve,reject) => {
    const request = indexedDB.open('teacherTilesBoardUsage',1);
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
      const state = get.result || {counts:{}};
      const edit = change(state);
      if (edit?.save) store.put(state,uid);
      result = edit?.value;
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
  });
}
// One observation per visible board every five minutes, shared across tabs.
export function sampleBoard(uid,types,now=Date.now()) {
  const counts={};
  for(const id of types)if(/^[a-z][a-z0-9_-]{0,79}$/.test(id))counts[id]=Math.min(5000,(counts[id]||0)+1);
  if(!Object.keys(counts).length)return;
  return update(uid,state=>{
    if(now-(state.sampledAt||0)<300000)return;
    state.sampledAt=now;
    for(const [id,n] of Object.entries(counts))state.counts[id]=Math.min(5000,(state.counts[id]||0)+n);
    return {save:true};
  });
}
export function pendingPlacements(uid) {
  return update(uid,state => {
    if (Date.now() < (state.nextAt || 0)) return;
    if (state.flight) return {value:state.flight};
    if (!Object.keys(state.counts).length) return;
    state.flight = {id:crypto.randomUUID(),kind:'board',counts:state.counts};
    state.counts = {};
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
