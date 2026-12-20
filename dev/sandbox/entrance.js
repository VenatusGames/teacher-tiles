import {createPopupAudience, audienceLabel} from './popup-audience.js?v=20261211-audience';
import {el} from '../community/shared.js?v=20261021-banner-library';
import {popupCard} from '../support/entrance.js?v=20261212-scroll';
import {createDesigner} from './popup-designer.js?v=windowed-graphics';
import {artFor} from '../support/popup-art.js?v=20261211-layout';

const templates = [
  ['sale','Sales','berry','A little treat for your board','Our sale is live! Open the Shop to see which classroom favorites are on sale.'],
  ['plan','Subscription Changes','violet','Your plan is changing','Visit Manage Plan in your profile to review your subscription and see what’s included.'],
  ['feature','Update Released','mint','Try our latest feature','Open Updates to see what’s new and learn how to try it on your board.'],
  ['news','News','ocean','A note from TeacherTiles','We’ve shared a new story with our classroom community. Find it under News in your profile.']
];

export function entrancePanel(request) {
  const element = el('section','popup-manager');
  element.hidden = true;
  element.innerHTML = `
    <div class="popup-toolbar"><h2>Entrance Pop-Ups</h2><button type="button" class="quiet">Refresh</button></div>
    <p>Only active pop-ups appear at sign-in or refresh. Editing a pop-up keeps previous acknowledgements.</p>
    <div class="popup-starters"></div>
    <p role="status"></p><div class="popup-library"></div>
    <dialog aria-labelledby="popup-editor-title">
      <form>
        <div class="popup-toolbar"><h2 id="popup-editor-title">Design Pop-Up</h2><button type="button" class="quiet">Cancel</button></div>
        <div class="popup-columns">
          <div class="popup-tools">
            <nav aria-label="Design tools">
              <button type="button" data-design-tab="content">Message &amp; Gallery</button>
              <button type="button" data-design-tab="layout">Layout</button>
              <button type="button" data-design-tab="graphics">Graphics</button>
              <button type="button" data-design-tab="audience">Audience</button>
            </nav>
            <div class="popup-inspector" hidden>
              <label>Size <output data-size></output><input type="range" name="graphicSize" min="4" max="65"></label>
              <label>Rotation <output data-angle></output><input type="range" name="graphicAngle" min="-180" max="180"></label>
              <div>
                <button type="button" data-back>Send to Back</button>
                <button type="button" data-front>Bring to Front</button>
                <button type="button" data-copy-art>Duplicate</button>
                <button type="button" data-delete-art>Remove</button>
              </div>
            </div>
            <div class="popup-fields">
              <section data-design-pane="audience" hidden></section>
              <section data-design-pane="content">
                <label>Pop-Up Title<input name="heading" maxlength="90"></label>
                <label>Description<textarea name="message" maxlength="1200" rows="4"></textarea></label>
                <fieldset><legend>Accent Color</legend></fieldset>
                <label class="popup-icon-toggle popup-switch"><input type="checkbox" name="icon" role="switch"> Show Header Icon</label>
                <div class="popup-image"></div>
                <div class="popup-slides"></div>
                <p>Move the gallery and show or hide sections in Layout.</p>
              </section>
              <section data-design-pane="layout" hidden>
                <label class="popup-switch"><input name="wide" type="checkbox" role="switch"> Wide Pop-Up</label>
                <label>Minimum Height <output data-height></output>
                  <input name="canvasHeight" type="range" min="0" max="140" step="5">
                </label>
                <div class="popup-align">
                  <label>Align Text<select name="align"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
                  <label>Content Position<select name="position"><option value="flex-start">Top</option><option value="center">Center</option><option value="flex-end">Bottom</option></select></label>
                </div>
                <strong>Content Blocks</strong>
                <div class="popup-block-list"></div>
                <div class="popup-add-blocks">
                  <button type="button" data-add-block="heading">+ Heading</button>
                  <button type="button" data-add-block="text">+ Text</button>
                  <button type="button" data-add-block="space">+ Space</button>
                  <button type="button" data-add-block="divider">+ Divider</button>
                </div>
              </section>
              <section data-design-pane="graphics" hidden>
                <p>Drag onto the preview or tap to add. Select a graphic to adjust it.</p>
                <div class="popup-graphic-search">
                  <input type="search" placeholder="Search graphics and stickers…" aria-label="Search graphics and stickers">
                  <select aria-label="Sticker pack or graphic collection"><option value="">All Graphics</option></select>
                </div>
                <div class="popup-palette"></div>
              </section>
            </div>
            <div class="popup-design-status" aria-live="polite"></div>
          </div>
          <div class="popup-workspace">
            <div class="popup-preview"></div>
          </div>
        </div>
        <div class="popup-toolbar"><label class="popup-switch"><input name="active" type="checkbox" role="switch"> Active</label><button class="popup-audience-summary" type="button" title="Edit Audience"></button><p role="status"></p><button class="primary" type="submit">Save Pop-Up</button></div>
      </form>
    </dialog>`;
  const grid = element.querySelector('.popup-library');
  const dialog = element.querySelector('dialog');
  const form = dialog.querySelector('form');
  const status = element.querySelector('p[role=status]');
  const feedback = form.querySelector('[role=status]');
  const fields = form.elements;
  const colors = {berry:'#c33563',violet:'#7043cc',mint:'#087769',ocean:'#1465c4',honey:'#a9520a'};
  const audience = createPopupAudience(form,request);
  const designer = createDesigner(form, preview);
  let items = [], draft, busy = false, epoch = 0, retry;

  for (const [color, hex] of Object.entries(colors)) {
    const input = el('input');
    input.type = 'radio';
    input.name = 'color';
    input.value = color;
    input.setAttribute('aria-label', color);
    input.style.setProperty('--swatch',hex);
    form.querySelector('fieldset').append(input);
  }
  for (const [kind,label,color,title,message] of templates) {
    const button = el('button','quiet','+ ' + label);
    button.style.setProperty('--accent',colors[color]);
    button.onclick = () => open({id:'popup-'+crypto.randomUUID(),revision:0,kind,color,title,message,active:false,image:''});
    element.querySelector('.popup-starters').append(button);
  }
  function values() {
    return {...draft, audience:audience.value(), title:fields.heading.value, message:fields.message.value,
      ...designer.values(), color:fields.color.value, active:fields.active.checked};
  }
  function preview() {
    if (!busy) feedback.textContent = '';
    const item = values();
    const card = popupCard(item,designer.options());
    const foot = el('footer');
    const button = el('button','','Got it!');
    button.type = 'button';
    button.disabled = true;
    foot.append(button,el('small','','This pop-up cannot be viewed here again. See your profile to revisit it temporarily.'));
    card.append(foot);
    const preview = form.querySelector('.popup-preview');
    const scrollTop = preview.querySelector('.entrance-scroll')?.scrollTop || 0;
    preview.style.setProperty('--canvas-ratio', String(item.layout.height / 100));
    preview.replaceChildren(card);
    card.querySelector('.entrance-scroll').scrollTop = scrollTop;
    designer.refresh();
  }
  function open(item) {
    if (busy) return;
    draft = item;
    feedback.textContent = '';
    fields.heading.value = item.title;
    fields.message.value = item.message;
    fields.color.value = item.color;
    fields.active.checked = item.active;
    audience.open(item.audience);
    designer.open(item);
    dialog.showModal();
    dialog.scrollTop = 0;
    fields.heading.focus();
  }
  function render() {
    grid.replaceChildren();
    for (const active of [true,false]) {
      const group = items.filter(item => item.active === active).sort((a,b)=>a.createdAt-b.createdAt);
      grid.append(el('h3','',(active?'Active':'Inactive')+' · '+group.length));
      const cards = el('div','popup-grid');
      for (const item of group) {
        const widget = el('div','popup-widget');
        const actions = el('div','popup-actions');
        const edit = el('button','quiet','Edit');
        const toggle = el('button',active?'quiet':'primary',active?'Disable':'Activate');
        const remove = el('button','quiet','Delete');
        edit.onclick = () => open(item);
        toggle.onclick = () => save({...item,active:!active});
        remove.onclick = () => {
          if (confirm('Delete “'+(item.title || item.message.slice(0,50) || 'this pop-up')+'” permanently?')) save(item,true);
        };
        actions.append(edit,toggle,remove);
        widget.append(popupCard(item),el('div','popup-audience-badge',audienceLabel(item.audience)),actions);
        cards.append(widget);
      }
      grid.append(cards);
    }
  }
  function lock(value) {
    busy = value;
    element.querySelectorAll('.popup-actions button,.popup-starters button,.popup-toolbar button').forEach(b=>b.disabled=value);
  }
  async function save(item, remove=false) {
    if (busy) return;
    const token = epoch;
    const output = dialog.open ? feedback : status;
    const {id,revision,title,message,color,kind,image,active} = item;
    const audience = item.audience || {type:'everyone'};
    if (!remove && audience.type === 'selected' && !audience.uids.length) {
      form.querySelector('[data-design-tab=audience]').click();
      output.textContent = 'Select at least one user.';
      return;
    }
    const action = remove ? 'deletePopup' : audience.type === 'everyone' ? 'savePopup' : 'saveAudiencePopup';
    const input = {action,audience,id,expectedRevision:revision,title,message,color,kind,image,active,...artFor(item)};
    const visible = input.layout.blocks.some(block =>
      block.text?.trim() || (block.visible && ['title','message'].includes(block.type) && input[block.type].trim()));
    if (!remove && !visible && !input.gallery.length && !input.graphics.length) {
      output.textContent = 'Add visible text, an image or a graphic before saving.';
      return;
    }
    const payload = JSON.stringify(input);
    if (retry?.payload !== payload) retry = {payload,requestId:crypto.randomUUID()};
    lock(true);
    output.textContent = 'Saving…';
    try {
      const result = await request({...input,requestId:retry.requestId});
      if (token !== epoch) return;
      if (!remove && !Array.isArray(result.item?.gallery)) {
        output.textContent = 'Only the cover image was saved. Update the dev Functions build to save the full design.';
        return;
      }
      if (!remove && !result.item?.layout) {
        output.textContent = 'Layout was not saved. Update dev Functions before editing pop-ups.';
        return;
      }
      retry = null;
      items = items.filter(row=>row.id!==id);
      if (result.item) items.push(result.item);
      dialog.close();
      render();
      status.textContent = remove ? 'Pop-up deleted.' : active ? 'Pop-up is active.' : 'Saved as inactive.';
    } catch(error) {
      if (token === epoch) output.textContent = error.message || 'Could not save this pop-up.';
    } finally {
      if (token === epoch) lock(false);
    }
  }
  async function load() {
    if (busy) return;
    const token = epoch;
    lock(true);
    status.textContent = 'Loading pop-ups…';
    try {
      const result = await request({action:'listPopups'});
      if (token !== epoch) return;
      items = result.items;
      render();
      status.textContent = items.length ? '' : 'Choose a starter above to design your first pop-up.';
    } catch(error) {
      if (token === epoch) status.textContent = error.message || 'Unable to load pop-ups.';
    } finally {
      if (token === epoch) lock(false);
    }
  }
  element.querySelector('.popup-toolbar button').onclick = load;
  form.querySelector('.popup-toolbar button').onclick = () => dialog.close();
  for (const field of [fields.heading,fields.message,...fields.color]) field.oninput = preview;
  form.addEventListener('invalid',()=>form.querySelector('[data-design-tab=content]').click(),true);
  form.onsubmit = event => {event.preventDefault(); save(values());};
  dialog.oncancel = event => {if (busy) event.preventDefault();};
  return {element,load,reset() {
    epoch++;
    dialog.close();
    audience.open();
    items = [];
    retry = null;
    grid.replaceChildren();
    status.textContent = '';
    lock(false);
  }};
}
