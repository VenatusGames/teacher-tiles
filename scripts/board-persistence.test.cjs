const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../firebase-auth.js'), 'utf8');
const storage = () => {
  const entries = new Map();
  return { getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) };
};
function harness() {
  const docs = new Map();
  let nextId = 0;
  let failCommit = false;
  const snap = ref => ({ id: ref.id, exists: () => docs.has(ref.path), data: () => docs.get(ref.path) });
  const sdk = {
    collection: (_, ...parts) => ({ path: parts.join('/') }),
    doc: (parent, ...parts) => {
      const path = parts.length ? parts.join('/') : `${parent.path}/recovered-${++nextId}`;
      return { path, id: path.split('/').pop() };
    },
    serverTimestamp: () => 100,
    deleteField: () => null,
    getDoc: async ref => snap(ref),
    getDocs: async ref => ({ docs: [...docs.keys()].filter(path => path.startsWith(ref.path + '/') && !path.slice(ref.path.length + 1).includes('/')).map(path => snap({ path, id: path.split('/').pop() })) }),
    runTransaction: async (_, callback) => {
      const writes = [];
      await callback({ get: async ref => snap(ref), set: (ref, value) => writes.push(() => docs.set(ref.path, { ...docs.get(ref.path), ...value })), delete: ref => writes.push(() => docs.delete(ref.path)) });
      if (failCommit) throw new Error('Offline');
      writes.forEach(write => write());
    }
  };
  sdk.getDocFromServer = sdk.getDoc;
  sdk.getDocsFromServer = sdk.getDocs;
  const context = vm.createContext({ console: { ...console, error() {} }, TextEncoder, localStorage: storage(), sessionStorage: storage(),
    window: { setTimeout: () => 1 }, clearTimeout() {}, firestoreSdk: sdk, db: {}, currentUser: { uid: 'teacher' },
    boardList: [], activeBoardId: 'one', boardLoading: false, boardSaving: false, boardSavePromise: null,
    boardLocalHashes: new Map(), localBoardMemory: new Map(), localBoardDbPromise: null, cloudBoardSaveTimers: new Map(),
    localBoardSaveTimer: 0, boardsView: { hidden: true }, boardsSaveStatus: {}, pendingBoardChangeReason: '',
    INLINE_OBJECT_BUDGET: 560000, CHUNK_OBJECT_BUDGET: 520000, MAX_SINGLE_OBJECT_BYTES: 900000, PREVIEW_OBJECT_BUDGET: 90000,
    CLOUD_SAVE_DELAY: 8000, LOCAL_SAVE_DELAY: 280, BOARD_LIBRARY_RECHECK_TTL: 60000, ACTIVE_BOARD_CLOUD_RECHECK_TTL: 600000,
    boardListLoadedFromNetwork: false, boardLibraryCheckedAt: 0,
    setBoardStatus: message => { context.status = message; }, renderBoards() {}, markBoardCloudLoadedForSession() {},
    checkActiveCosmetics() {},
    boardApi: () => ({ setActiveBoardId() {}, capture: () => context.workspace || context.localBoardMemory.get(`teacher:${context.activeBoardId}`)?.snapshot, load: snapshot => { context.workspace = snapshot; } }), activeBoardStorageKey: uid => `active-${uid}` });
  vm.runInContext(source.slice(source.indexOf('function boardCollection('), source.indexOf('function beginBoardRename(')), context);
  vm.runInContext(source.slice(source.indexOf('function backupCurrentBoard('), source.indexOf('window.addEventListener("beforeunload", backupCurrentBoard)')), context);
  // Preview rendering is unrelated to persistence.
  context.buildCompactPreviewObjects = objects => objects;
  const base = context.cleanBoardSnapshot({ frames: [{ id: 'frame-a', name: 'Morning', centerX: 12, centerY: 34, scale: 1 }], objects: [] });
  const hash = context.contentHashForSnapshot(base);
  const metadata = { name: 'Board 1', ...base, inlineObjects: [], storageFormat: 'inline-v2', revision: 1, contentHash: hash, stateChunkCount: 0, stateChunkHashes: [] };
  docs.set('users/teacher/boards/one', metadata);
  context.boardList = [context.normalizeBoardMetadata(snap({ path: 'users/teacher/boards/one', id: 'one' }))];
  return { c: context, docs, base, offline: value => { failCommit = value; } };
}
(async () => {
  for(const choice of ['cloud','merge']){
    const {c,docs,base}=harness();
    const local={...base,objects:[{id:'shared',type:'text',special:{text:'local'}},{id:'local-only',type:'text'}]};
    await c.cacheSnapshotLocally('one',local);
    Object.assign(docs.get('users/teacher/boards/one'),{revision:2,contentHash:'remote',inlineObjects:[{id:'shared',type:'text',special:{text:'cloud'}},{id:'cloud-only',type:'text'}]});
    await c.saveCachedBoardToCloud('one');
    c.localBoardMemory.delete('teacher:conflict/one');assert((await c.readLocalBoardSnapshot('teacher','conflict/one')).pending,'review survives reload');
    const review=await c.readBoardConflictReview('one');
    await c.resolveBoardConflict(review,choice);
    assert.equal(docs.size,1);assert.equal(docs.get('users/teacher/boards/one').inlineObjects.length,choice==='merge'?4:2);
    assert.equal(c.boardHasConflict(c.boardList[0]),false);
  }
  {
    const { c, docs, base } = harness();
    const local = { ...base, frames: [{ id: 'reviewed-local-frame' }] };
    await c.cacheSnapshotLocally('one', local);
    const cloud = { ...base, frames: [{ id: 'cloud-frame' }] };
    Object.assign(docs.get('users/teacher/boards/one'), cloud, {
      revision: 2,
      contentHash: c.contentHashForSnapshot(cloud),
      inlineObjects: cloud.objects
    });
    await c.saveCachedBoardToCloud('one');
    const review = await c.readBoardConflictReview('one');
    c.workspace = { ...local, frames: [{ id: 'live-tile-drift' }] };
    await c.resolveBoardConflict(review, 'local');
    assert.equal(docs.get('users/teacher/boards/one').frames[0].id, 'reviewed-local-frame', 'local resolution must keep the reviewed snapshot instead of recapturing live drift');
    assert.equal(c.boardHasConflict(c.boardList[0]), false);
  }
  {
    const { c, docs, base } = harness();
    const local = { ...base, frames: [{ id: 'local-before-cloud-choice' }] };
    await c.cacheSnapshotLocally('one', local);
    const cloud = { ...base, frames: [{ id: 'cloud-kept' }] };
    Object.assign(docs.get('users/teacher/boards/one'), cloud, {
      revision: 2,
      contentHash: c.contentHashForSnapshot(cloud),
      inlineObjects: cloud.objects
    });
    await c.saveCachedBoardToCloud('one');
    const review = await c.readBoardConflictReview('one');
    c.sessionStorage.setItem('teachertiles-last-local-board-teacher', JSON.stringify({ boardId: 'one', snapshot: local, savedAt: Date.now(), revision: 1, cloudContentHash: c.contentHashForSnapshot(base) }));
    c.workspace = { ...local, frames: [{ id: 'drift-that-should-be-discarded' }] };
    await c.resolveBoardConflict(review, 'cloud');
    const clean = await c.readLocalBoardSnapshot('teacher', 'one');
    assert.equal(clean.dirty, false);
    assert.equal(clean.snapshot.frames[0].id, 'cloud-kept');
    assert.equal(c.sessionStorage.getItem('teachertiles-last-local-board-teacher'), null, 'cloud resolution must clear stale emergency backup state');
    c.workspace = clean.snapshot;
    await c.cacheSnapshotLocally('one', { ...clean.snapshot, frames: [...clean.snapshot.frames, { id: 'after-resolution-edit' }] });
    await c.saveCachedBoardToCloud('one');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, false, 'the next save after keeping cloud must not inherit stale conflict metadata');
  }
  {
    const {c,docs,base,offline}=harness();await c.cacheSnapshotLocally('one',{...base,frames:[]});docs.get('users/teacher/boards/one').revision=2;
    await c.saveCachedBoardToCloud('one');const review=await c.readBoardConflictReview('one');
    docs.get('users/teacher/boards/one').revision=3;await assert.rejects(c.resolveBoardConflict(review,'local'),/cloud board changed/);
    docs.get('users/teacher/boards/one').revision=2;offline(true);await assert.rejects(c.resolveBoardConflict(review,'local'),/Offline/);
    assert(c.boardHasConflict(c.boardList[0]));assert.equal((await c.readLocalBoardSnapshot('teacher','one')).snapshot.frames.length,0);assert.equal(docs.size,1);
  }

  {
    const { c, docs, base } = harness();
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'unsaved-local-frame' }] });
    const original = c.boardList[0];
    docs.set('users/teacher/boards/last-night', { ...docs.get('users/teacher/boards/one'), name: 'Last night' });
    Object.assign(docs.get('users/teacher/boards/one'), { revision: 10, contentHash: 'another-device' });
    await c.refreshBoardLibrary();
    assert(c.boardList.some(board => board.id === 'last-night'), 'server-only board must appear despite cached library');
    assert.equal(c.boardList.find(board => board.id === 'one'), original, 'library refresh must not replace active metadata');
    assert.equal(original.revision, 1, 'library refresh must not rebase unsaved work');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).snapshot.frames[0].id, 'unsaved-local-frame');
    c.firestoreSdk.getDocsFromServer = async () => { throw new Error('Offline'); };
    await assert.rejects(() => c.refreshBoardLibrary({ force: true }), /Offline/);
    assert(c.boardList.some(board => board.id === 'last-night'), 'network failure must retain visible library');
  }
  {
    const { c, base } = harness();
    const reordered = JSON.parse(c.stableBoardJson(base));
    assert.equal(c.contentHashForSnapshot(base), c.contentHashForSnapshot(reordered), 'Firestore field ordering must not create false edits');
  }
  {
    const { c, docs, base } = harness();
    c.workspace = base;
    await c.cacheSnapshotLocally('one', base, { dirty: false });
    const newer = { ...base, frames: [{ id: 'focus-synced-frame' }] };
    Object.assign(docs.get('users/teacher/boards/one'), newer, { revision: 2, contentHash: c.contentHashForSnapshot(newer) });
    await c.refreshActiveBoardFromCloud();
    assert.equal(c.workspace.frames[0].id, 'focus-synced-frame');
  }
  {
    const { c, docs, base } = harness();
    const originalTransaction = c.firestoreSdk.runTransaction;
    let release, entered;
    const started = new Promise(resolve => { entered = resolve; });
    const gate = new Promise(resolve => { release = resolve; });
    let first = true;
    c.firestoreSdk.runTransaction = async (...args) => {
      if (first) { first = false; entered(); await gate; }
      return originalTransaction(...args);
    };
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'first-edit' }] });
    const saving = c.saveCachedBoardToCloud('one');
    await started;
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'edit-during-save' }] });
    release();
    await saving;
    assert.equal(docs.get('users/teacher/boards/one').frames[0].id, 'edit-during-save');
    assert.equal(docs.get('users/teacher/boards/one').revision, 3);
  }
  {
    const { c, docs, base } = harness();
    const changed = { ...base, frames: [...base.frames, { id: 'frame-b', name: 'Afternoon', centerX: 90, centerY: 80, scale: 2 }] };
    await c.cacheSnapshotLocally('one', changed);
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.get('users/teacher/boards/one').frames.length, 2);
    assert.equal(docs.get('users/teacher/boards/one').revision, 2);
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, false);
    assert.equal(c.sessionStorage.getItem('teacher:one'), null);
  }
  {
    const { c, docs, base } = harness();
    await c.cacheSnapshotLocally('one', { ...base, frames: [] });
    docs.get('users/teacher/boards/one').revision = 2;
    docs.get('users/teacher/boards/one').contentHash = 'other-device';
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.get('users/teacher/boards/one').frames.length, 1, 'stale deletion must not wipe cloud frames');
    assert.equal((await c.readLocalBoardSnapshot('teacher', c.boardConflictKey('one'))).snapshot.frames.length,0);
    assert.equal(c.activeBoardId,'one');assert.equal(docs.size,1);
    assert(c.boardHasConflict(c.boardList[0]));
    const review=await c.readBoardConflictReview('one');await c.resolveBoardConflict(review,'local');
    assert.equal(docs.get('users/teacher/boards/one').frames.length,0);assert.equal(c.boardHasConflict(c.boardList[0]),false);assert.equal(docs.size,1);
  }
  {
    const { c, docs, base } = harness();
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'local-edit' }] });
    c.localBoardMemory.clear();
    docs.get('users/teacher/boards/one').revision = 7;
    docs.get('users/teacher/boards/one').contentHash = 'new-cloud';
    const restored = await c.resolveBoardSnapshot('one');
    assert.equal(restored.snapshot.frames[0].id, 'local-edit', 'refresh must retain dirty older local edits');
    assert.equal(c.boardList[0].revision, 1, 'dirty edits retain their original base revision');
  }
  {
    const { c, docs, base, offline } = harness();
    const large = { ...base, objects: [{ id: 'large', text: 'x'.repeat(600000) }] };
    await c.cacheSnapshotLocally('one', large);
    offline(true);
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.size, 1, 'failed atomic save must leave no partially written chunks');
    assert.equal(docs.get('users/teacher/boards/one').revision, 1);
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, true);
    offline(false);
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.size, 2);
    const restored = await c.readCloudBoardSnapshot(c.boardList[0]);
    assert.equal(restored.snapshot.objects[0].text.length, 600000);
    docs.delete('users/teacher/boards/one/state/chunk-000');
    await assert.rejects(() => c.readCloudBoardSnapshot(c.boardList[0]), /chunks changed/);
  }
  {
    const { c, base } = harness();
    c.workspace = { ...base, frames: [{ id: 'last-millisecond' }] };
    c.backupCurrentBoard();
    await c.restoreEmergencyBoardSnapshot('teacher');
    const local = await c.readLocalBoardSnapshot('teacher', 'one');
    assert.equal(local.snapshot.frames[0].id, 'last-millisecond');
    assert.equal(local.dirty, true);
    c.boardLoading = true;
    c.workspace = { frames: [] };
    c.backupCurrentBoard();
    assert.equal(c.sessionStorage.getItem('teachertiles-last-local-board-teacher'), null, 'loading UI must never become an emergency save');
  }
  {
    const { c, docs, base } = harness();
    await c.cacheSnapshotLocally('one', base, { dirty: false });
    const newer = { ...base, frames: [{ id: 'new-device-frame' }] };
    Object.assign(docs.get('users/teacher/boards/one'), newer, { revision: 2, contentHash: c.contentHashForSnapshot(newer) });
    const restored = await c.resolveBoardSnapshot('one');
    assert.equal(restored.snapshot.frames[0].id, 'new-device-frame', 'reopening must check cloud rather than stale metadata');
  }
  {
    const { c } = harness();
    let scans = 0;
    const originalGetDocsFromServer = c.firestoreSdk.getDocsFromServer;
    c.firestoreSdk.getDocsFromServer = async ref => { scans += 1; return originalGetDocsFromServer(ref); };
    await c.refreshBoardLibrary({ force: true });
    await c.refreshBoardLibrary();
    await c.refreshBoardLibrary();
    assert.equal(scans, 1, 'reopening Boards inside the freshness window must not rescan Firestore');
  }
  {
    const { c, base } = harness();
    c.workspace = base;
    await c.cacheSnapshotLocally('one', base, { dirty: false });
    let reads = 0;
    const originalGetDocFromServer = c.firestoreSdk.getDocFromServer;
    c.firestoreSdk.getDocFromServer = async ref => { reads += 1; return originalGetDocFromServer(ref); };
    c.boardList[0].cloudCheckedAt = 0;
    await c.refreshActiveBoardFromCloud();
    for (let i = 0; i < 100; i += 1) await c.refreshActiveBoardFromCloud();
    assert.equal(reads, 1, 'repeated focus checks inside the active-board freshness window must collapse to one Firestore read');
  }
  {
    const { c, base } = harness();
    await c.cacheSnapshotLocally('one', base, { dirty: false });
    c.markBoardMetadataChecked(c.boardList[0]);
    let reads = 0;
    const originalGetDocFromServer = c.firestoreSdk.getDocFromServer;
    c.firestoreSdk.getDocFromServer = async ref => { reads += 1; return originalGetDocFromServer(ref); };
    const restored = await c.resolveBoardSnapshot('one');
    assert.equal(restored.fromLocal, true);
    assert.equal(reads, 0, 'a board whose metadata was just fetched must not immediately reread the same document');
  }
  {
    const { c, docs, base } = harness();
    const timers = [];
    c.window.setTimeout = (callback, delay) => { timers.push({ callback, delay }); return timers.length; };
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'first' }] });
    await c.saveCachedBoardToCloud('one', { automatic: true });
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'second' }] });
    await c.saveCachedBoardToCloud('one', { automatic: true });
    assert.equal(docs.get('users/teacher/boards/one').frames[0].id, 'first');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, true);
    assert(timers.at(-1).delay > 29000, 'automatic follow-up must wait for the per-board write interval');
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.get('users/teacher/boards/one').frames[0].id, 'second', 'explicit navigation/sign-out flush must bypass automatic throttling');
  }
  {
    const { c, docs, base } = harness();
    const transaction = c.firestoreSdk.runTransaction;
    let calls = 0;
    c.firestoreSdk.runTransaction = async (...args) => {
      calls++;
      await transaction(...args);
      if (calls === 1) await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'edited-during-save' }] });
    };
    await c.cacheSnapshotLocally('one', { ...base, frames: [{ id: 'before-save' }] });
    await c.saveCachedBoardToCloud('one', { automatic: true });
    assert.equal(calls, 1, 'automatic save must not loop into another transaction for every arriving edit');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).snapshot.frames[0].id, 'edited-during-save');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, true);
    await c.saveCachedBoardToCloud('one');
    assert.equal(docs.get('users/teacher/boards/one').frames[0].id, 'edited-during-save');
  }
  {
    const { c, base } = harness();
    const delays = [];
    c.window.setTimeout = (_, delay) => { delays.push(delay); return delays.length; };
    c.firestoreSdk.runTransaction = async () => { throw Object.assign(new Error('Unavailable'), { code: 'unavailable' }); };
    await c.cacheSnapshotLocally('one', { ...base, frames: [] });
    for (let i = 0; i < 3; i++) await c.saveCachedBoardToCloud('one');
    assert.deepEqual(delays, [15000, 30000, 60000], 'network failures must back off instead of repeating every 15 seconds forever');
    c.firestoreSdk.runTransaction = async () => { throw Object.assign(new Error('Denied'), { code: 'permission-denied' }); };
    await c.saveCachedBoardToCloud('one');
    assert.equal(delays.length, 3, 'permanent errors must not schedule a retry loop');
    assert.equal((await c.readLocalBoardSnapshot('teacher', 'one')).dirty, true);
  }
  {
    const { c, base } = harness();
    await c.cacheSnapshotLocally('one', base, { dirty: false });
    c.markBoardMetadataChecked(c.boardList[0]);
    let reads = 0;
    const read = c.firestoreSdk.getDocFromServer;
    c.firestoreSdk.getDocFromServer = async ref => { reads++; return read(ref); };
    await c.resolveBoardSnapshot('one', { forceCloudCheck: c.boardNeedsOpenCloudCheck('one') });
    assert.equal(reads, 0, 'opening immediately after a library fetch must reuse that document');
    c.boardList[0].cloudCheckedAt = Date.now() - 16000;
    await c.resolveBoardSnapshot('one', { forceCloudCheck: c.boardNeedsOpenCloudCheck('one') });
    assert.equal(reads, 1, 'an explicit open of older data must still check the server');
  }
  const workloads = [];
  for (const tileCount of [1, 30]) {
    const { c, base } = harness();
    let now = Date.now(), timerId = 0, reads = 0;
    const timers = new Map();
    c.Date = class extends Date { static now() { return now; } };
    c.window.setTimeout = (callback, delay) => { const id = ++timerId; timers.set(id, { callback, at: now + delay }); return id; };
    c.clearTimeout = id => timers.delete(id);
    const transaction = c.firestoreSdk.runTransaction;
    c.firestoreSdk.runTransaction = (...args) => { reads++; return transaction(...args); };
    async function advance(milliseconds) {
      const end = now + milliseconds;
      for (;;) {
        const next = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at; timers.delete(next[0]); next[1].callback();
        if (c.boardSavePromise) await c.boardSavePromise;
      }
      now = end;
    }
    const board = { ...base, objects: Array.from({ length: tileCount }, (_, i) => ({ id: `tile-${i}`, type: 'text', special: { text: 'Hello' } })) };
    await c.cacheSnapshotLocally('one', board, { dirty: false });
    for (let edit = 0; edit < 60; edit++) {
      board.objects[0].special.text = `Edit ${edit}`;
      c.workspace = board;
      await c.saveCurrentBoard();
      await advance(10000);
    }
    const automaticReads = reads;
    assert(automaticReads <= 20, 'ten minutes of edits every ten seconds must use at most twenty automatic transaction reads');
    await c.saveCurrentBoard({ immediate: true });
    const flushedReads = reads;
    for (let i = 0; i < 60; i++) {
      c.workspace = { ...board, camera: { x: i, y: i, scale: 1 } };
      await c.saveCurrentBoard();
      await advance(10000);
    }
    assert.equal(reads, flushedReads, 'ten minutes of unchanged content and camera movement must add zero transaction reads');
    workloads.push(automaticReads);
  }
  assert.equal(workloads[0], workloads[1], 'thirty tiles must not multiply board save reads');
  console.log(`Read workload: 60 edits / 10 minutes = ${workloads[0]} automatic reads with either 1 or 30 tiles; unchanged content / camera movement = 0 extra reads.`);
  assert(harness().c.CLOUD_SAVE_DELAY >= 5000, 'cloud debounce should combine rapid board edits before starting a transaction');
  console.log('Board persistence: frame round-trip, conflict recovery, refresh recovery, offline retry, atomic chunks, fresh cloud reads, and read throttling passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
