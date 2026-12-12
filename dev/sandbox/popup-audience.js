import {el} from '../community/shared.js?v=20261021-banner-library';

const labels = {
  everyone: 'Everyone',
  subscribers: 'Subscribers Only',
  nonSubscribers: 'Non-Subscribers',
  selected: 'Selected Users'
};

export function audienceLabel(audience) {
  if (audience?.type !== 'selected') return labels[audience?.type ?? 'everyone'];
  const count = audience.uids.length;
  return count + (count === 1 ? ' Selected User' : ' Selected Users');
}

export function createPopupAudience(form, request) {
  const pane = form.querySelector('[data-design-pane=audience]');
  const tab = form.querySelector('[data-design-tab=audience]');
  const summary = form.querySelector('.popup-audience-summary');
  pane.innerHTML = `
    <strong>Who Should See This Pop-Up?</strong>
    <div class="popup-audiences" role="group" aria-label="Audience"></div>
    <p class="popup-audience-info"></p>
    <div class="popup-directory" hidden>
      <div class="popup-picked"></div>
      <div class="popup-user-search">
        <input type="search" maxlength="254" aria-label="Find Users" placeholder="Name, email or user ID…">
        <button type="button">Search</button>
      </div>
      <p aria-live="polite"></p>
      <div class="popup-users"></div>
      <button type="button" class="quiet" hidden>Load More</button>
    </div>`;
  const choices = pane.querySelector('.popup-audiences');
  const directory = pane.querySelector('.popup-directory');
  const picked = directory.querySelector('.popup-picked');
  const results = directory.querySelector('.popup-users');
  const status = directory.querySelector('p');
  const search = directory.querySelector('input');
  const more = directory.querySelector('.quiet');
  const people = new Map();
  let selected, type, generation = 0, lookup = 0, cursor, query, loaded;
  summary.onclick = () => tab.click();

  function value() {
    return type === 'selected' ? {type, uids:[...selected]} : {type};
  }
  function render() {
    summary.textContent = audienceLabel(value());
    for (const option of choices.children) option.setAttribute('aria-pressed',String(option.value === type));
    directory.hidden = type !== 'selected';
    pane.querySelector('.popup-audience-info').textContent = {
      everyone:'Visible to all signed-in users.',
      subscribers:'Includes active subscriptions and trials.',
      nonSubscribers:'For accounts without an active subscription or trial.',
      selected:selected.size + ' of 100 users selected. Only these accounts will see this pop-up.'
    }[type];
    picked.replaceChildren();
    for (const uid of selected) {
      const user = people.get(uid);
      const label = user?.displayName || user?.email || uid;
      const remove = el('button','',label + ' ×');
      remove.type = 'button';
      remove.title = user?.email || uid;
      remove.setAttribute('aria-label','Remove ' + label + ' (' + remove.title + ')');
      remove.onclick = () => {selected.delete(uid);render();};
      picked.append(remove);
    }
    for (const row of results.children) {
      row.setAttribute('aria-pressed',String(selected.has(row.value)));
      row.disabled = selected.size >= 100 && !selected.has(row.value);
    }
  }
  function result(user) {
    people.set(user.uid,user);
    const row = el('button');
    row.type = 'button';
    row.value = user.uid;
    const name = user.displayName || user.email || user.uid;
    const info = el('span');
    info.append(el('strong','',name),el('small','',user.displayName && user.email || user.uid));
    row.append(el('span','popup-user-initial',name.slice(0,1).toUpperCase()),info);
    row.onclick = () => {
      if (selected.has(user.uid)) selected.delete(user.uid);
      else selected.add(user.uid);
      render();
    };
    return row;
  }
  async function find(append=false) {
    const attempt = ++lookup;
    if (!append) {
      query = search.value.trim();
      cursor = null;
      results.replaceChildren();
    }
    loaded = true;
    more.hidden = true;
    status.textContent = 'Finding users…';
    try {
      const data = await request({action:'findPopupUsers',query,...(cursor ? {pageToken:cursor} : {})});
      if (attempt !== lookup) return;
      results.append(...data.users.map(result));
      cursor = data.nextPageToken;
      more.hidden = !cursor;
      status.textContent = results.childElementCount ? '' : cursor ? 'No matches yet. Load more to continue searching.' : 'No matching users.';
      render();
    } catch (error) {
      if (attempt !== lookup) return;
      status.textContent = error.message || 'Unable to load users. Try searching again.';
      more.hidden = !cursor;
    }
  }
  for (const [id,label] of Object.entries(labels)) {
    const button = el('button','',label);
    button.type = 'button';
    button.value = id;
    button.onclick = () => {
      type = id;
      render();
      if (id === 'selected' && !loaded) void find();
    };
    choices.append(button);
  }
  tab.addEventListener('click',()=>{
    if (type === 'selected' && !loaded) void find();
  });
  search.onkeydown = event => {
    if (event.key === 'Enter') {event.preventDefault();void find();}
  };
  search.onsearch = () => {if (!search.value && query) void find();};
  directory.querySelector('.popup-user-search button').onclick = () => find();
  more.onclick = () => find(true);

  function open(audience) {
    const session = ++generation;
    lookup++;
    people.clear();
    selected = new Set(audience?.uids || []);
    type = audience?.type ?? 'everyone';
    loaded = false;
    results.replaceChildren();
    status.textContent = search.value = '';
    more.hidden = true;
    render();
    if (selected.size) {
      request({action:'findPopupUsers',uids:[...selected]}).then(data=>{
        if (generation !== session) return;
        for (const user of data.users) people.set(user.uid,user);
        render();
      }).catch(()=>{}); // Keep the original IDs visible and editable when lookup is unavailable.
    }
  }
  return {open,value};
}
