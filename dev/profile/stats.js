// Profile totals and the brief likes cache belong only to the current sign-in.
export function setupProfileStats(getUser, call, grant, hasPatchDecision) {
  const card = document.querySelector('.profile-account-card');
  const dialog = document.getElementById('profile-stats');
  const field = name => dialog.querySelector('[data-' + name + ']');
  const format = new Intl.NumberFormat();
  let owner, totals, flush, likes, generation = 0;

  function reset(uid) {
    if (owner === uid) return;
    if (dialog.open) dialog.close();
    owner = uid;
    totals = likes = null;
    generation++;
  }
  window.addEventListener('teachertiles:authchange', () => reset(getUser()?.uid));

  function renderCounts() {
    for (const key of ['tiles', 'stickers']) {
      field(key).textContent = totals ? format.format(totals[key]) : '—';
    }
  }

  function update(uid, response) {
    if (!uid || uid !== getUser()?.uid) return;
    reset(uid);
    const {tiles, stickers} = response.profileTotals;
    // An older account refresh can arrive after a successful placement batch.
    totals = {tiles: Math.max(tiles, totals?.tiles || 0), stickers: Math.max(stickers, totals?.stickers || 0)};
    if (response.earnedPatches) grant(response.earnedPatches);
    if (dialog.open) renderCounts();
  }

  function applyTemplateAwards(uid, result) {
    if (uid !== getUser()?.uid || !result.earnedPatches) return;
    const awards = {};
    for (const id of ['beloved', 'template-creator', 'template-artist']) {
      if (result.earnedPatches[id] && !hasPatchDecision(id)) awards[id] = result.earnedPatches[id];
    }
    if (Object.keys(awards).length) grant(awards);
  }

  async function open() {
    const user = getUser();
    if (!user || dialog.open) return;
    reset(user.uid);
    const token = ++generation;
    dialog.querySelector('img').src = card.querySelector('#profile-avatar').src;
    dialog.querySelector('h2').textContent = card.querySelector('#profile-display-name').textContent;
    field('nickname').textContent = card.querySelector('#profile-nickname').textContent;
    const joined = Date.parse(user.metadata?.creationTime);
    field('joined').textContent = Number.isFinite(joined)
      ? 'Joined TeacherTiles ' + new Date(joined).toLocaleDateString('en-US', {dateStyle:'long'}) : '';
    renderCounts();
    field('sync').textContent = '';
    field('likes').textContent = '…';
    dialog.showModal();
    flush?.(user.uid).catch(() => {
      if (token === generation) field('sync').textContent = 'Some placements are still syncing.';
    });
    if (!likes || likes.expires < Date.now()) {
      const options = {action:'profile-likes'};
      if (hasPatchDecision('beloved')) options.hasBeloved = true;
      if (hasPatchDecision('template-creator')) options.hasTemplateCreator = true;
      if (hasPatchDecision('template-artist')) options.hasTemplateArtist = true;
      const request = call('boardTemplates', options).then(result => {
        if (likes?.request === request) applyTemplateAwards(user.uid, result);
        return result;
      });
      likes = {expires: Date.now() + 60000, request};
    }
    try {
      const result = await likes.request;
      if (token === generation) {
        field('likes').textContent = Number.isFinite(result.likes) ? format.format(result.likes) : '—';
      }
    } catch {
      if (token !== generation) return;
      likes = null;
      field('likes').textContent = '—';
    }
  }

  document.getElementById('profile-stats-open').onclick = open;
  card.addEventListener('click', event => {
    if (!event.target.closest('button, a, input, form, label')) open();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  return {update, applyTemplateAwards, totals: uid => uid === owner ? totals : null, connect: send => {flush = send;}};
}
