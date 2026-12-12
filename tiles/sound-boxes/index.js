(() => {
  'use strict';
  if (window.TeacherTilesSoundBoxes) return;
  const palette = ['#fc628b', '#4697ef', '#36bf93', '#ffbb3e', '#ab81ef'];
  const five = fn => Array.from({length:5}, (_, i) => fn(i));
  const letters = value => Array.from(String(value ?? '').normalize('NFC').replace(/[^\p{L}\p{M}]/gu, '')).slice(0, 3).join('');
  function normalize(data) {
    data ??= {};
    const count = [2,3,4,5].includes(data.count) ? data.count : 3;
    const used = new Set();
    return {
      count,
      slider: data.slider === true,
      progress: Math.min(1000, Math.max(0, Number(data.progress) || 0)),
      multicolor: data.multicolor === true,
      colors: five(i => /^#[a-f0-9]{6}$/i.test(data.colors?.[i]) ? data.colors[i] : palette[i]),
      letters: five(i => letters(data.letters?.[i])),
      slots: five(i => {
        const slot = data.slots?.[i];
        if (i >= count || !Number.isInteger(slot) || slot < 0 || slot >= count || used.has(slot)) return -1;
        used.add(slot);
        return slot;
      })
    };
  }

  function build(tile, data) {
    let state = normalize(data);
    const row = tile.querySelector('.soundboxes-row');
    const board = row.parentElement;
    const tray = tile.querySelector('.soundboxes-chips');
    const arrow = tile.querySelector('.soundboxes-arrow');
    const range = arrow.querySelector('input');
    const countButton = tile.querySelector('[data-sound=count]');
    const mode = tile.querySelector('[data-sound=mode]');
    const inputs = five(i => {
      const box = document.createElement('div');
      box.className = 'soundbox-cell';
      const input = document.createElement('input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.maxLength = 3;
      input.setAttribute('aria-label', 'Sound ' + (i+1) + ', up to three letters');
      box.append(input);
      row.append(box);
      return input;
    });
    const chips = five(i => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'soundbox-chip';
      chip.dataset.chip = i;
      tray.append(chip);
      return chip;
    });
    // Measure at a fixed size so the fitted lettering scales with the box, even in fullscreen.
    const measure = document.createElement('canvas').getContext('2d');
    function fitLetters() {
      const style = getComputedStyle(inputs[0]);
      measure.font = (style.fontWeight || '650') + ' 100px ' + (style.fontFamily || 'Inter, system-ui, sans-serif');
      for (const field of inputs) {
        const metrics = measure.measureText(field.value);
        const width = Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight);
        field.style.setProperty('--letter-fit', Math.min(.67, 84 / Math.max(1,width)));
      }
    }
    function showProgress() {
      // Track the center of the range thumb, which spans 42% of a box.
      const active = Math.floor(.21 + state.progress / 1000 * (state.count - .42));
      arrow.style.setProperty('--knob', state.colors[state.multicolor ? active : 0]);
      inputs.forEach((field,i) => {
        field.parentElement.classList.toggle('is-current', state.slider && state.progress > 0 && i === active);
      });
      range.setAttribute('aria-valuetext', state.progress ? 'Sound ' + (active + 1) + ' of ' + state.count : 'Start');
    }
    function paint() {
      board.style.setProperty('--sounds', state.count);
      tray.hidden = state.slider;
      arrow.hidden = !state.slider;
      range.value = state.progress;
      inputs.forEach((field,i) => {
        const cell = field.parentElement;
        cell.hidden = chips[i].hidden = i >= state.count;
        if (field.value !== state.letters[i]) field.value = state.letters[i];
        const occupied = !state.slider && state.slots.includes(i);
        cell.classList.toggle('with-chip', occupied && !!field.value);
        const color = state.colors[state.multicolor ? i : 0];
        cell.style.setProperty('--sound-color', color);
        const chip = chips[i];
        const slot = state.slots[i];
        const placed = slot !== -1;
        chip.style.setProperty('--sound-color', color);
        chip.style.setProperty('--column', placed ? slot : i);
        chip.classList.toggle('placed', placed);
        chip.classList.toggle('with-letters', placed && !!state.letters[slot]);
        chip.setAttribute('aria-pressed', String(placed));
        chip.setAttribute('aria-label', placed ? 'Return chip from box ' + (slot+1) : 'Place chip ' + (i+1));
      });
      fitLetters();
      countButton.textContent = state.count + ' Boxes';
      mode.textContent = state.slider ? 'Chips' : 'Slider';
      mode.title = state.slider ? 'Switch to Chips' : 'Switch to Slider';
      showProgress();
    }
    paint();
    if (data) {
      // Board previews are built before the clone is attached and has a computed font.
      requestAnimationFrame(() => { if (tile.isConnected) fitLetters(); });
      return;
    }

    const fontObserver = new MutationObserver(fitLetters);
    fontObserver.observe(tile,{attributes:true,attributeFilter:['data-font']});
    document.fonts.addEventListener('loadingdone',fitLetters);
    const cleanup = tile._cleanup;
    tile._cleanup = () => {
      fontObserver.disconnect();
      document.fonts.removeEventListener('loadingdone',fitLetters);
      cleanup?.();
    };
    window.TeacherTilesSettings.ensure(tile);
    const panel = tile.querySelector('.tile-settings-panel');
    const options = document.createElement('div');
    options.className = 'soundboxes-settings';
    options.innerHTML = '<div class="tile-settings-switch-row"><span>Different Chip Colors</span><button type="button" class="tile-settings-switch" role="switch" aria-label="Different chip colors"><i></i></button></div><div class="soundboxes-colors"></div>';
    panel.querySelector('strong').after(options);
    const toggle = options.querySelector('button');
    const colors = five(i => {
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.addEventListener('input', () => {
        state.colors[i] = picker.value;
        paint();
      });
      picker.addEventListener('change', notify);
      options.lastElementChild.append(picker);
      return picker;
    });
    function syncOptions() {
      toggle.setAttribute('aria-checked',String(state.multicolor));
      colors.forEach((picker,i) => {
        picker.hidden = i >= (state.multicolor ? state.count : 1);
        picker.value = state.colors[i];
        picker.title = state.multicolor ? 'Sound '+(i+1)+' Color' : 'Chip Color';
        picker.setAttribute('aria-label',picker.title);
      });
    }
    function notify() { notifyBoardChanged('soundboxes'); }
    function update() { paint(); syncOptions(); notify(); }
    toggle.onclick = () => { state.multicolor = !state.multicolor; update(); };
    countButton.onclick = () => {
      state.count = state.count === 5 ? 2 : state.count+1;
      state.slots.fill(-1);
      state.progress = 0;
      update();
    };
    mode.onclick = () => { state.slider = !state.slider; update(); };
    tile.querySelector('[data-sound=reset]').onclick = () => {
      state.slots.fill(-1);
      state.progress = 0;
      state.letters.fill('');
      update();
    };
    inputs.forEach((field,i) => {
      const commit = () => {
        state.letters[i] = letters(field.value);
        paint();
        notify();
      };
      field.addEventListener('input', e => { if (!e.isComposing) commit(); });
      field.addEventListener('compositionend', commit);
      field.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (i+1 < state.count) inputs[i+1].focus();
        else field.blur();
      });
    });
    range.addEventListener('input', () => { state.progress = range.valueAsNumber; showProgress(); });
    range.addEventListener('change', notify);
    function place(i, target) {
      const other = state.slots.indexOf(target);
      if (target !== -1 && other >= 0) state.slots[other] = state.slots[i];
      state.slots[i] = target;
      paint();
      notify();
    }
    let drag;
    function cancel() {
      if (!drag) return;
      drag.chip.classList.remove('dragging');
      drag.chip.style.removeProperty('left');
      drag.chip.style.removeProperty('top');
      for (const field of inputs) field.parentElement.classList.remove('is-target');
      drag = null;
    }
    chips.forEach((chip,i) => {
      chip.addEventListener('pointerdown', e => {
        if (e.button || !e.isPrimary || drag) return;
        e.preventDefault();
        chip.setPointerCapture(e.pointerId);
        drag = {chip, id:e.pointerId, x:e.clientX, y:e.clientY, moving:false};
      });
      function move(e) {
        if (drag?.id !== e.pointerId) return;
        if (!drag.moving && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4) return;
        drag.moving = true;
        const rect = board.getBoundingClientRect();
        const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
        chip.classList.add('dragging');
        chip.style.left = x*100+'%';
        chip.style.top = y*100+'%';
        drag.target = x>=0 && x<1 && y>=0 && e.clientY<=row.getBoundingClientRect().bottom ? Math.floor(x*state.count) : -1;
        inputs.forEach((field,n) => field.parentElement.classList.toggle('is-target',n===drag.target));
      }
      chip.addEventListener('pointermove',move);
      chip.addEventListener('lostpointercapture',cancel);
      chip.addEventListener('pointercancel',cancel);
      chip.addEventListener('pointerup', e => {
        if (drag?.id !== e.pointerId) return;
        move(e);
        const {moving,target} = drag;
        cancel();
        if (moving) place(i,target);
        else tap();
      });
      function tap() {
        const free = inputs.findIndex((_,n) => n<state.count && !state.slots.includes(n));
        place(i,state.slots[i] !== -1 ? -1 : state.slots.includes(i) ? free : i);
      }
      chip.addEventListener('click',e=>{if (!e.detail) tap();});
    });
    tile._boardGetState = () => structuredClone(state);
    tile._boardSetState = data => { cancel(); state = normalize(data); paint(); syncOptions(); };
    syncOptions();
  }
  window.TeacherTilesSoundBoxes = {setup:tile=>build(tile), render:(tile,data)=>build(tile,data || {})};
})();
