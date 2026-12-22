(() => {
  'use strict';
  if (window.TeacherTilesScale) return;
  const weights = {apple:1, cube:2, ball:5, bell:10};
  const names = {apple:'Apple',cube:'Block',ball:'Basketball',bell:'Kettlebell',custom:'Custom weight'};
  const sides = ['left','right'];
  const capacity = 30;
  const customValue = n => Number.isFinite(n) ? Math.min(9999.99,Math.max(.01,Math.round(n*100)/100)) : 3;
  const value = piece => typeof piece==='number' ? piece : weights[piece];
  function normalize(data) {
    const pan = list => (Array.isArray(list) ? list : []).slice(0,capacity)
      .filter(v => Number.isFinite(v) || typeof v==='string' && Object.hasOwn(weights,v))
      .map(v => typeof v==='number' ? customValue(v) : v);
    return {left:pan(data?.left),right:pan(data?.right),custom:customValue(data?.custom),totals:data?.totals!==false};
  }

  function art(kind) {
    if (kind==='apple') return `<path d="M32 23Q30 10 36 5" fill="none" stroke="#69432d" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M32 16Q15 18 13 4Q31 1 32 16" fill="#3ca367"/>
      <path d="M32 19C8 7 0 32 13 52Q21 65 32 59Q45 65 53 49C63 25 53 9 32 19" fill="#d53745"/>
      <path d="M32 19C10 8 2 28 12 44C26 62 52 49 52 26Q52 10 32 19" fill="#fa5255"/>
      <path d="M16 32Q17 25 23 25" stroke="#ffb8ad" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    if (kind==='cube') return `<path d="M5 16L32 5 59 16V51L32 62 5 51Z" fill="#167859" stroke="#167859" stroke-width="2" stroke-linejoin="round"/>
      <path d="M5 16L32 5 59 16 32 28Z" fill="#85e3ad"/>
      <path d="M5 16L32 28V61L5 50Z" fill="#40c68d"/><path d="M32 28L59 16V50L32 61Z" fill="#1ba473"/>
      <path d="M9 17L32 27 54 18M32 27V56" stroke="#c2f6cf" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    if (kind==='ball') return `<circle cx="32" cy="34" r="28" fill="#df6c21"/><circle cx="29" cy="30" r="24" fill="#ff993a"/>
      <path d="M10 17L54 51M15 56L49 12M6 44Q30 40 23 8M41 60Q35 25 58 24" fill="none" stroke="#8b401e" stroke-width="3"/>
      <path d="M12 30L14 26" stroke="#ffd095" stroke-width="5" stroke-linecap="round"/>`;
    if (kind==='bell') return `<rect x="16" y="7" width="32" height="29" rx="13" fill="none" stroke="#2452a3" stroke-width="8"/>
      <path d="M16 60Q0 45 11 30Q18 20 32 20T53 30Q64 45 48 60Q32 64 16 60" fill="#2257b7"/>
      <ellipse cx="30" cy="39" rx="21" ry="18" fill="#448bf0"/>
      <path d="M17 37Q18 32 23 30" stroke="#a2d8ff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return `<path d="M23 10Q32 2 41 10V24H23Z" fill="#7148aa"/>
      <rect x="17" y="4" width="30" height="10" rx="5" fill="#ab87f3"/>
      <path d="M21 19H43Q49 19 50 25L59 53Q61 62 52 62H12Q3 62 5 53L14 25Q15 19 21 19" fill="#7041b1"/>
      <path d="M21 19H42L49 48Q50 56 43 56H12Q4 56 7 48L14 25Q15 19 21 19" fill="#9766e7"/>
      <path d="M17 36L20 26" stroke="#c9b2ff" stroke-width="4" stroke-linecap="round"/>`;
  }
  function icon(kind) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${art(kind)}</svg>`;
  }
  function panArt(side) {
    return `<g data-pan="${side}">
      <g class="balance-target" role="button" tabindex="0">
        <path d="M-106 164L-7 10Q0 0 7 10L106 164" stroke="#ad7130" stroke-width="5" fill="none"/>
        <path d="M-106 162L-7 8Q0 -2 7 8L106 162" stroke="#ffc458" stroke-width="3.5" fill="none"/>
        <rect x="-117" y="31" width="234" height="178" rx="28" class="balance-zone"/>
        <g class="balance-plus" transform="translate(0 75)">
          <circle r="22" fill="#e9f3ff" stroke="#8cb4ea" stroke-width="2.6" stroke-dasharray="6 5"/>
          <path d="M-9 0H9M0 -9V9" stroke="#4476b9" stroke-width="5" stroke-linecap="round"/>
        </g>
        <path d="M-112 166H112Q104 205 63 205H-63Q-104 205 -112 166" fill="#da852e"/>
        <path d="M-112 164H112Q99 200 62 200H-62Q-99 200 -112 164" fill="#ffbf45"/>
        <rect x="-118" y="160" width="236" height="12" rx="6" fill="#e79732"/>
        <rect x="-118" y="158" width="236" height="10" rx="5" fill="#ffdb79"/>
        <text class="balance-total" y="194" text-anchor="middle" fill="#53300f" font-weight="800" font-size="26"></text>
      </g>
      <g class="balance-load"></g>
    </g>`;
  }
  function scaleArt() {
    return `<g aria-hidden="true">
      <ellipse cx="320" cy="301" rx="86" ry="9" fill="#132842" opacity=".11"/>
      <path d="M307 66H333L345 284H295Z" fill="#263d62"/>
      <path d="M308 66H322L321 284H301Z" fill="#476b9a"/>
      <rect x="268" y="271" width="104" height="25" rx="12" fill="#567cac"/>
      <rect x="245" y="281" width="150" height="20" rx="10" fill="#253958"/>
      <rect x="247" y="281" width="146" height="10" rx="5" fill="#3b5883"/>
      <path d="M274 32Q320 -4 366 32L320 75Z" fill="#e0eeff" stroke="#344c74" stroke-width="5"/>
      <path d="M320 19V29M298 23L301 31M342 23L339 31" stroke="#5678a3" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="balance-beam" aria-hidden="true">
      <path d="M-4 -42Q0 -49 4 -42L6 0H-6Z" fill="#eb5448"/>
      <rect x="-198" y="-9" width="396" height="20" rx="10" fill="#243e61"/>
      <rect x="-197" y="-9" width="394" height="12" rx="6" fill="#4b73ac"/>
      <path d="M-169 -5H169" stroke="#80a8d7" stroke-width="2" stroke-linecap="round"/>
      <circle r="23" fill="#263f63"/><circle r="17" fill="#5981b8"/>
      <circle r="10" fill="#eba439"/><circle cy="-2" r="8" fill="#ffdb78"/>
    </g>
    ${sides.map(panArt).join('')}
    <g class="balance-pins" aria-hidden="true">
      ${[-190,190].map(x=>`<circle cx="${x}" r="12" fill="#293e61"/><circle cx="${x}" r="6.5" fill="#ffd275"/>`).join('')}
    </g>
    <g class="balance-result" transform="translate(320 211)">
      <circle r="33" fill="#233956"/><circle r="28" fill="#f4f9ff"/>
      <text text-anchor="middle" font-size="40" font-weight="800" y="13"></text>
    </g>`;
  }

  function build(tile, data, interactive) {
    const scene = tile.querySelector('.balance-scene');
    const tray = tile.querySelector('.balance-tray');
    const stage = tile.querySelector('.board-tool-stage');
    const editor = tile.querySelector('.balance-editor');
    const field = editor.querySelector('input');
    const action = key => tile.querySelector('[data-weight-action='+key+']');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let state = normalize(data), chosen = 'apple', editing, drag;
    scene.innerHTML = scaleArt();
    const pans = Object.fromEntries(sides.map(side=>[side,scene.querySelector('[data-pan='+side+']')]));
    const beam = scene.querySelector('.balance-beam');
    const pins = scene.querySelector('.balance-pins');
    const result = scene.querySelector('.balance-result text');
    tray.innerHTML = [...Object.keys(weights),'custom'].map(kind=>
      `<button type="button" data-kind="${kind}">${icon(kind)}<span></span></button>`).join('') +
      '<button type="button" class="board-tool-button balance-edit" title="Edit Custom Weight" aria-label="Edit custom weight"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 16 3Q18 1 21 5L9 18 3 20ZM14 6l4 4"/></svg></button>';
    const choices = [...tray.querySelectorAll('[data-kind]')];
    const full = side => state[side].length >= capacity;
    const pieceFor = kind => kind==='custom' ? state.custom : kind;
    function select(kind) {
      chosen = kind;
      for (const button of choices) {
        const k = button.dataset.kind, n = value(pieceFor(k));
        button.lastElementChild.textContent = n;
        button.title = names[k]+' ('+n+')';
        button.setAttribute('aria-label',button.title);
        button.setAttribute('aria-pressed',k===kind);
      }
    }

    // The beam and its suspended pans share the same pivot. Rotate the endpoints,
    // keeping both trays horizontal even while the beam rebounds.
    let angle = 0, target = 0, velocity = 0, frame = 0, last = 0;
    function pose() {
      const a = angle*Math.PI/180;
      const transform = 'translate(320 65) rotate('+angle+')';
      beam.setAttribute('transform',transform);
      pins.setAttribute('transform',transform);
      for (const side of sides) {
        const arm = side==='left' ? -190 : 190;
        pans[side].setAttribute('transform',`translate(${320+arm*Math.cos(a)} ${65+arm*Math.sin(a)})`);
      }
    }
    function settle(now) {
      // Integrate in short steps so rapid drops and low frame rates stay stable.
      let dt = Math.min(.05,(now-last)/1000);
      last = now;
      while (dt>0) {
        const step = Math.min(dt,.008);
        velocity += ((target-angle)*175-velocity*17)*step;
        angle += velocity*step;
        dt -= step;
      }
      if (!tile.isConnected || (Math.abs(target-angle)<.01 && Math.abs(velocity)<.1)) {
        angle = target;
        frame = velocity = 0;
      } else frame = requestAnimationFrame(settle);
      pose();
    }
    function balance(animate) {
      // Add integer hundredths so e.g. 0.1 + 0.2 balances 0.3 exactly.
      const [left,right] = sides.map(side=>{
        const total = state[side].reduce((sum,v)=>sum+Math.round(value(v)*100),0);
        const pan = pans[side], label = pan.querySelector('.balance-total');
        label.textContent = state.totals ? total/100 : '';
        pan.querySelector('.balance-target').setAttribute('aria-disabled',full(side));
        pan.querySelector('.balance-target').setAttribute('aria-label',
          'Add to '+side+' pan'+(state.totals?', total '+total/100:'')+(full(side)?', full':''));
        pan.querySelector('.balance-plus').style.display = state[side].length > 4 ? 'none' : '';
        return total;
      });
      result.textContent = left===right ? '=' : left<right ? '<' : '>';
      result.setAttribute('fill',left===right ? '#16835d' : '#29476b');
      action('totals').textContent = state.totals ? 'Hide Totals' : 'Show Totals';
      const diff = right-left;
      target = diff ? Math.sign(diff)*(2+10*Math.sqrt(Math.abs(diff)/(left+right+200))) : 0;
      if (!animate || motion.matches) {
        cancelAnimationFrame(frame);
        frame = velocity = 0;
        angle = target;
        pose();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(settle);
      }
    }

    function drawPan(side,added=false) {
      const pieces = state[side], n = pieces.length;
      const cols = Math.min(7,Math.max(4,Math.ceil(Math.sqrt(n*1.45))));
      const size = Math.min(216/cols,146/Math.ceil(n/cols),57);
      pans[side].querySelector('.balance-load').innerHTML = pieces.map((piece,i)=>{
        const col = i%cols, row = Math.floor(i/cols);
        const width = Math.min(cols,n-row*cols);
        const kind = typeof piece==='number' ? 'custom' : piece;
        const x = (col-width/2)*size, y = 159-(row+1)*size;
        return `<g role="button" tabindex="0" data-index="${i}" transform="translate(${x} ${y}) scale(${size/64})"
          aria-label="${kind==='custom'?'Edit':'Remove'} ${names[kind]}, ${value(piece)}">
          <title>${names[kind]} · ${value(piece)}</title>
          <rect width="64" height="64" fill="transparent"/>
          <g class="${added && i===n-1 ? 'balance-drop':''}">${art(kind)}
            ${kind==='custom' ? `<text x="32" y="47" font-size="${Math.min(21,70/String(piece).length)}" font-weight="800" text-anchor="middle" fill="white">${piece}</text>` : ''}
          </g>
        </g>`;
      }).join('');
    }
    function render() {
      select(chosen);
      for (const side of sides) drawPan(side);
      balance(false);
    }
    render();
    if (!interactive) return;
    const trash = manipulativeTrash(stage);
    const notify = () => notifyBoardChanged('scale');
    function place(to, piece, from, index) {
      if (to===from || (to && full(to))) return;
      if (from) {
        state[from].splice(index,1);
        drawPan(from);
      }
      if (to) {
        state[to].push(piece);
        drawPan(to,true);
      }
      balance(true);
      notify();
    }
    function edit(side,index) {
      field.setCustomValidity('');
      editing = {side,index};
      field.value = side ? state[side][index] : state.custom;
      editor.hidden = false;
      tray.hidden = true;
      field.focus();
      field.select();
    }
    function closeEditor() {
      field.setCustomValidity('');
      editing = null;
      editor.hidden = true;
      tray.hidden = false;
    }
    tray.querySelector('.balance-edit').onclick = () => edit();
    action('cancel').onclick = closeEditor;
    field.addEventListener('input',()=>field.setCustomValidity(''));
    action('apply').onclick = () => {
      if (!editing) return;
      if (!field.validity.valid) field.setCustomValidity('Enter a weight from 0.01 to 9999.99 with up to two decimal places.');
      if (!field.reportValidity()) return;
      const {side,index} = editing;
      const n = customValue(field.valueAsNumber);
      if (side) {
        state[side][index] = n;
        drawPan(side);
        balance(true);
      } else {
        state.custom = n;
        select('custom');
      }
      closeEditor();
      notify();
    };
    field.onkeydown = e => {
      e.stopPropagation();
      if (e.key==='Enter') action('apply').click();
      if (e.key==='Escape') closeEditor();
    };
    action('totals').onclick = () => { state.totals = !state.totals; balance(true); notify(); };
    action('reset').onclick = () => {
      cancelDrag();
      closeEditor();
      state.left = [];
      state.right = [];
      for (const side of sides) drawPan(side);
      balance(true);
      notify();
    };

    function tap(source) {
      if (editing) return;
      if (source.dataset.kind) return select(source.dataset.kind);
      const side = source.closest('[data-pan]').dataset.pan;
      if (!source.hasAttribute('data-index')) return place(side,pieceFor(chosen));
      const i = Number(source.dataset.index);
      if (typeof state[side][i]==='number') edit(side,i);
      else place(null,null,side,i);
    }
    const selector = '[data-index],[data-kind],.balance-target';
    function cancelDrag() {
      if (!drag) return;
      drag.preview?.remove();
      drag.source.classList.remove('balance-held');
      for (const side of sides) pans[side].classList.remove('balance-over');
      trash.close();
      drag = null;
    }
    stage.addEventListener('pointerdown', e=>{
      const source = e.target.closest(selector);
      if (!source || drag || editing || e.button || !e.isPrimary) return;
      e.preventDefault();
      const from = source.closest('[data-pan]')?.dataset.pan;
      const index = Number(source.dataset.index);
      const piece = from ? state[from][index] : pieceFor(source.dataset.kind);
      drag = {id:e.pointerId,source,from,index,piece,x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    });
    function follow(e) {
      if (drag?.id!==e.pointerId || drag.piece===undefined) return;
      if (!drag.preview) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        drag.preview = document.createElement('div');
        drag.preview.className = 'balance-ghost';
        drag.preview.innerHTML = icon(typeof drag.piece==='number'?'custom':drag.piece);
        stage.append(drag.preview);
        if (drag.from) {
          drag.source.classList.add('balance-held');
          trash.show();
        }
      }
      const r = stage.getBoundingClientRect();
      drag.preview.style.left = 100*(e.clientX-r.left)/r.width+'%';
      drag.preview.style.top = 100*(e.clientY-r.top)/r.height+'%';
      trash.move(e);
      drag.to = sides.find(side=>{
        const zone = pans[side].querySelector('.balance-zone').getBoundingClientRect();
        return e.clientX>=zone.left && e.clientX<=zone.right && e.clientY>=zone.top && e.clientY<=zone.bottom;
      });
      for (const side of sides) pans[side].classList.toggle('balance-over',side===drag.to && side!==drag.from && !full(side));
    }
    stage.addEventListener('pointermove',follow);
    stage.addEventListener('pointerup',e=>{
      if (drag?.id!==e.pointerId) return;
      follow(e);
      const {source,from,index,to,piece,preview,x,y} = drag;
      const remove = from && trash.finish(e);
      cancelDrag();
      if (!preview) {
        if (Math.hypot(e.clientX-x,e.clientY-y)<5) tap(source);
      } else if (remove || to) place(remove ? null : to,piece,from,index);
    });
    for (const event of ['pointercancel','lostpointercapture']) stage.addEventListener(event,e=>{
      if (drag?.id===e.pointerId) cancelDrag();
    });
    stage.addEventListener('click',e=>{
      const source = e.target.closest(selector);
      if (source && !e.detail) tap(source);
    });
    scene.addEventListener('keydown',e=>{
      const source = e.target.closest(selector);
      if (!source || editing) return;
      const side = source.closest('[data-pan]').dataset.pan;
      const i = Number(source.dataset.index);
      if (e.key==='Enter'||e.key===' ') tap(source);
      else if (Number.isInteger(i) && ['Delete','Backspace','ArrowLeft','ArrowRight'].includes(e.key)) {
        const to = e.key==='ArrowLeft'?'left':e.key==='ArrowRight'?'right':null;
        place(to,state[side][i],side,i);
        pans[to || side].querySelector('.balance-target').focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    tile._boardGetState = () => ({...state,left:state.left.slice(),right:state.right.slice()});
    tile._boardSetState = data => { cancelDrag(); closeEditor(); state = normalize(data); render(); };
    const cleanup = tile._cleanup;
    tile._cleanup = () => { cancelDrag(); cancelAnimationFrame(frame); cleanup?.(); };
  }
  window.TeacherTilesScale = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();
