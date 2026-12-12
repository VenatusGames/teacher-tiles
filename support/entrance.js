import {artFor, graphicLayer, imageGallery} from './popup-art.js?v=20261211-layout';

const designs = {
  sale: ['Sale', 'M3 4h9l9 9-8 8-10-10z M8 8h.1'],
  plan: ['Subscription Changes', 'M3 6l5 5 4-8 4 8 5-5-2 12H5z M6 21h12'],
  feature: ['Feature Preview', 'M13 3l2.5 7L22 13l-6.5 2.5L13 22l-2.5-6.5L4 13l6.5-3z M5 2v6M2 5h6'],
  news: ['News', 'M3 5h14v13a3 3 0 0 0 6 0V8h-6 M3 5v13a3 3 0 0 0 3 3h14 M7 9h6 M7 13h6 M7 17h3']
};
export function popupCard(item, options = {}) {
  const article = document.createElement('article');
  const [label, path] = designs[item.kind] || designs.news;
  article.className = 'entrance-card';
  article.dataset.color = item.color;
  article.innerHTML = `<div class="entrance-art">
    <span><svg viewBox="0 0 25 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg></span>
    </div><div class="entrance-copy"><b>${label}</b><h2></h2><p></p></div>`;
  const {gallery, graphics, showIcon, layout} = artFor(item);
  const design = document.createElement('div');
  design.className = 'entrance-design';
  const [icon,copy] = article.children;
  const [badge,title,message] = copy.children;
  copy.replaceChildren();
  // Keep the entire artwork and its positioned graphics in one scrollable area.
  const body = document.createElement('div');
  body.className = 'entrance-scroll';
  body.append(design);
  article.replaceChildren(body);
  if (showIcon && !gallery.length) design.append(icon);
  title.textContent = item.title?.trim() || label;
  message.textContent = item.message?.trim() || '';
  title.hidden = !item.title?.trim();
  message.hidden = !message.textContent;
  copy.style.textAlign = layout.align;
  design.style.justifyContent = layout.position;
  design.style.minHeight = layout.height + 'cqw';
  article.classList.toggle('entrance-wide',layout.wide);
  for (const block of layout.blocks) {
    if (block.type === 'gallery') {
      if (gallery.length) {
        const target = copy.querySelector(':not([hidden])') ? copy : design;
        target.append(imageGallery(gallery,options));
      }
      continue;
    }
    const original = {label:badge,title,message}[block.type];
    if (original) {
      original.hidden ||= !block.visible;
      copy.append(original);
      continue;
    }
    const node = document.createElement('div');
    node.className = 'entrance-block entrance-' + block.type;
    if (block.type === 'space') node.style.height = block.size + 'cqw';
    else if (block.type !== 'divider') {
      node.textContent = block.text.trim();
      node.hidden = !node.textContent;
    }
    copy.append(node);
  }
  copy.hidden = !copy.querySelector(':not([hidden])');
  if (copy.hidden && !design.childElementCount) design.style.minHeight = (layout.height || 65) + 'cqw';
  design.append(copy,graphicLayer(graphics));
  // Keep the color under a native scrollbar aligned with the moving header.
  if (design.firstElementChild.matches('.entrance-art,.entrance-gallery')) {
    body.addEventListener('scroll', () => {
      body.style.backgroundPositionY = -body.scrollTop + 'px';
    }, {passive:true});
  }
  return article;
}

export function createEntrance(call, getUid) {
  let active = [], seen = {}, queue = [], manual = false, started = false;
  let dialog, timer, rendered, requested = false, ready = false;
  const key = item => item.id + '/' + item.createdAt;
  const acknowledged = item => seen[item.id] === item.createdAt;
  const storageKey = () => 'tt-entrance/' + new URL('.',import.meta.url).pathname + getUid();

  let openedOn = '';
  const today = () => new Date().toDateString();

  function record(item) {
    // If the tab closes mid-request, the next receipt snapshot reconciles the local copy.
    void call('myAnnouncements', {action:'readPopup',id:item.id,revision:item.revision}).catch(() => {});
  }

  function close() {
    clearTimeout(timer);
    dialog?.close();
    dialog?.remove();
    dialog = rendered = null;
    requested = false;
    queue = [];
  }

  function show() {
    clearTimeout(timer);
    if (!getUid() || !ready) return;
    if (!started || requested) {
      openedOn = today();
      if (!requested && !active.some(item => !acknowledged(item))) {
        started = true;
        return;
      }
      if (!requested && (document.hidden || document.querySelector(
        '#teachertiles-intro:not([hidden]),dialog[open],#settings-modal:not([hidden]),#profile-modal:not([hidden]),#shop-modal:not([hidden])'
      ))) {
        timer = setTimeout(show, 650);
        return;
      }
      manual = requested;
      started = true;
      requested = false;
      queue = active.filter(item => manual || !acknowledged(item)).map(key);
    } else if (!dialog) return;
    const current = new Map(active.map(item => [key(item), item]));
    queue = queue.filter(id => current.has(id) && (manual || !acknowledged(current.get(id))));
    const item = current.get(queue[0]);
    if (!item && (!manual || dialog)) return close();
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'entrance-dialog';
      dialog.setAttribute('aria-labelledby', 'entrance-heading');
      dialog.addEventListener('cancel', event => event.preventDefault());
      dialog.addEventListener('keydown', event => event.stopPropagation());
      document.body.append(dialog);
    }
    const signature = [queue.join(','),item?.revision].join(':');
    if (rendered === signature) return;
    rendered = signature;
    const card = popupCard(item || {kind:'news', color:'ocean', title:'You’re caught up!', message:'There are no active announcements right now.'});
    card.querySelector('h2').id = 'entrance-heading';
    const foot = document.createElement('footer');
    foot.innerHTML = '<button type="button">Got it!</button>';
    if (queue.length > 1) {
      const count = document.createElement('span');
      count.textContent = queue.length + ' left';
      foot.prepend(count);
    }
    if (!manual) {
      const note = document.createElement('small');
      note.textContent = 'This pop-up cannot be viewed here again. See your profile to revisit it temporarily.';
      foot.append(note);
    }
    card.append(foot);
    const button = foot.querySelector('button');
    button.onclick = () => {
      if (!item) return close();
      if (!acknowledged(item)) {
        seen[item.id] = item.createdAt;
        // Keep a device copy for fast reloads, including a refresh before the write resolves.
        try { localStorage.setItem(storageKey(), JSON.stringify(seen)); } catch {}
        record(item);
      }
      queue.shift();
      show();
    };
    dialog.replaceChildren(card);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    button.focus({preventScroll:true});
  }

  // A tab left open overnight gets the new day's queue when the teacher returns.
  function resume() {
    if (document.hidden || !ready || dialog || today() === openedOn) return;
    started = false;
    show();
  }
  window.addEventListener('focus', resume);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('storage', event => {
    if (event.key !== storageKey() || !event.newValue) return;
    try { Object.assign(seen,JSON.parse(event.newValue)); } catch {}
    if (!manual && dialog) show();
  });

  return {
    update(items, receipts) {
      active = Object.values(items || {}).filter(item => item.active).sort((a,b) => a.createdAt - b.createdAt);
      if (receipts) {
        try { Object.assign(seen, JSON.parse(localStorage.getItem(storageKey()))); } catch {}
        for (const item of active) {
          if (receipts[item.id] === item.createdAt) seen[item.id] = item.createdAt;
          else if (acknowledged(item)) record(item);
        }
        // Include receipts of disabled designs in case they are reactivated later.
        for (const [id, stamp] of Object.entries(receipts)) seen[id] ??= stamp;
      }
      ready = true;
      show();
    },
    replay() {
      requested = true;
      show();
    },
    reset() {
      close();
      ready = started = manual = false;
      openedOn = '';
      active = [];
      seen = {};
    }
  };
}
