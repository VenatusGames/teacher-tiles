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

;
(() => {
  'use strict';
  const limit=999,values=[1,10,100];
  function art(value){
    const columns=value===100?10:1,rows=value===1?1:10,w=columns*14,h=rows*14,d=6;
    let grid='';for(let x=14;x<w;x+=14)grid+=`M${x} 6v${h}`;
    for(let y=14;y<h;y+=14)grid+=`M0 ${y+6}h${w}`;
    const top=Array.from({length:columns-1},(_,i)=>`M${(i+1)*14} 6l6-6`).join('');
    const side=Array.from({length:rows-1},(_,i)=>`M${w} ${(i+1)*14+6}l6-6`).join('');
    return `<svg viewBox="-1 -1 ${w+d+2} ${h+d+2}" role="img" aria-label="${value===1?'One cube':value===10?'Ten stick':'Hundred block'}"><path d="M0 6 6 0h${w}l-6 6Z" fill="#35c8e8"/><path d="M${w} 6l6-6v${h}l-6 6Z" fill="#0787b0"/><path d="M0 6h${w}v${h}H0Z" fill="#10afd6"/><path d="${grid}" stroke="#078eb9" stroke-width=".8"/><path d="${top}${side}" stroke="#128faf" stroke-width=".65"/><path d="M.7 7h${w-1}M.7 7v${h-1}" fill="none" stroke="#8aeeff" stroke-opacity=".7"/><path d="M0 6 6 0h${w}v${h}l-6 6H0Z" fill="none" stroke="#067fa5" stroke-width=".65"/></svg>`;
  }
  const dimensions=(value,scale=1)=>({w:(value===100?148:22)*scale,h:(value===1?22:148)*scale});
  function normalize(raw){return {pieces:(Array.isArray(raw?.pieces)?raw.pieces:[]).slice(0,120).filter(p=>p&&values.includes(Number(p.value))).map((p,i)=>({id:i+1,value:Number(p.value),scale:p.scale===.7?.7:1,x:Math.max(0,Math.min(640-dimensions(Number(p.value),p.scale===.7?.7:1).w,Number(p.x)||0)),y:Math.max(0,Math.min(340-dimensions(Number(p.value),p.scale===.7?.7:1).h,Number(p.y)||0))}))}}
  function render(m,state){
    const area=m.querySelector('.tens-workspace');area.replaceChildren();
    const pieces=normalize(state).pieces;
    for(const p of pieces){const el=document.createElement('button'),size=dimensions(p.value,p.scale);el.type='button';el.className='tens-piece';el.dataset.piece=p.id;el.style.cssText=`left:${p.x}px;top:${p.y}px;width:${size.w}px;height:${size.h}px`;el.setAttribute('aria-label',`${p.value} block. Drag to move; arrow keys to adjust; Delete to remove.`);el.innerHTML=art(p.value);area.append(el)}
    m.querySelector('.tens-total').textContent=pieces.reduce((n,p)=>n+p.value,0).toLocaleString();
    m.querySelector('.tens-empty').hidden=pieces.length>0;
  }
  function setupBlock(m){
    let value=values.includes(Number(m.dataset.blockValue))?Number(m.dataset.blockValue):1;
    m.dataset.blockValue=value;m.querySelector('.tens-block-art').innerHTML=art(value);
    m._boardGetState=()=>({value});m._boardSetState=s=>{if(values.includes(Number(s?.value))){value=Number(s.value);m.dataset.blockValue=s.value;m.querySelector('.tens-block-art').innerHTML=art(Number(s.value))}};
  }
  function setup(m){
    let pieces=[],nextId=0,selected=0,drag=null;
    const stage=m.querySelector('.tens-stage'),area=m.querySelector('.tens-workspace'),form=m.querySelector('.tens-number-form'),input=form.elements.number;
    const trash=manipulativeTrash(stage);
    const notify=()=>notifyBoardChanged('tens-sticks');
    stage.addEventListener('pointerdown',e=>e.stopPropagation());
    stage.addEventListener('dblclick',e=>e.stopPropagation());
    function fit(){const scale=Math.min(stage.clientWidth/640,stage.clientHeight/340);area.style.transform=`translate(-50%,-50%) scale(${scale})`;}
    const point=e=>{const r=area.getBoundingClientRect();return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*340/r.height}};
    const clampPiece=p=>{const size=dimensions(p.value,p.scale);p.x=Math.max(0,Math.min(640-size.w,p.x));p.y=Math.max(0,Math.min(340-size.h,p.y))};
    function refresh(){render(m,{pieces});m.querySelector('.tens-remove').disabled=!pieces.some(p=>p.id===selected);area.querySelectorAll('.tens-piece').forEach((el,i)=>{el.dataset.piece=pieces[i].id;el.classList.toggle('is-selected',pieces[i].id===selected)});fit()}
    function add(value){
      if(pieces.length>=120)return;
      const {w,h}=dimensions(value);
      const occupied=pieces.map(p=>({...p,...dimensions(p.value,p.scale)}));
      const position=TeacherTilesMathControls.placement(640,340,w,h,occupied);
      const p={id:++nextId,value,...position};
      clampPiece(p);
      pieces.push(p);
      selected=p.id;
      refresh();
      area.lastElementChild.classList.add('math-piece-new');
      notify();
    }
    m.querySelectorAll('[data-tens-add]').forEach(button=>{button.innerHTML=art(Number(button.dataset.tensAdd))+`<span>${button.dataset.tensAdd}</span>`;button.addEventListener('click',()=>add(Number(button.dataset.tensAdd)))});
    form.addEventListener('submit',e=>{
      e.preventDefault();if(!form.reportValidity())return;const number=Number(input.value);if(!Number.isInteger(number)||number<0||number>limit)return;
      pieces=[];selected=0;let remainder=number;const scale=number>=300?.7:1,cols=3;
      // Hundreds occupy two tidy rows; rods and units have their own lanes.
      for(const value of [100,10,1]){const count=Math.floor(remainder/value);remainder%=value;for(let i=0;i<count;i++){
        const x=value===100?12+(i%cols)*(scale===1?156:112):value===10?350+i*29:358+(i%5)*32;
        const y=value===100?10+Math.floor(i/cols)*112:value===10?12:205+Math.floor(i/5)*32;
        pieces.push({id:++nextId,value,scale,x,y});
      }}
      refresh();
      area.querySelectorAll('.tens-piece').forEach((el,i)=>{
        el.classList.add('math-piece-new');
        el.style.animationDelay=Math.min(220,i*22)+'ms';
      });
      notify();input.blur();
    });
    const remove=()=>{if(!selected)return;pieces=pieces.filter(p=>p.id!==selected);selected=0;refresh();notify()};
    m.querySelector('.tens-remove').addEventListener('click',remove);
    m.querySelector('.tens-clear').addEventListener('click',()=>{pieces=[];selected=0;refresh();notify()});
    area.addEventListener('pointerdown',e=>{
      const el=e.target.closest('.tens-piece');if(!el||e.button!==0)return;e.preventDefault();e.stopPropagation();
      const p=pieces.find(p=>p.id===Number(el.dataset.piece));selected=p.id;m.querySelector('.tens-remove').disabled=false;area.querySelectorAll('.tens-piece').forEach(n=>n.classList.toggle('is-selected',n===el));
      trash.show();const at=point(e);drag={p,el,dx:at.x-p.x,dy:at.y-p.y,moved:false};area.setPointerCapture(e.pointerId);el.focus({preventScroll:true});
    });
    area.addEventListener('pointermove',e=>{if(!drag)return;trash.move(e);e.stopPropagation();const at=point(e);drag.p.x=at.x-drag.dx;drag.p.y=at.y-drag.dy;drag.moved=true;drag.el.style.left=drag.p.x+'px';drag.el.style.top=drag.p.y+'px'});
    function stop(e){if(!drag)return;const current=drag;drag=null;try{area.releasePointerCapture(e.pointerId)}catch{}
      const r=stage.getBoundingClientRect(),outside=e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
      if(trash.finish(e)&&current.moved){selected=current.p.id;remove();return;}
      if(e.type!=='pointercancel'&&current.moved&&outside){
        const pos=screenToBoard(e.clientX,e.clientY),tile=createModule('tensblock',pos.x,pos.y,{record:false,boardState:{dataset:{blockValue:String(current.p.value)}}});
        if(tile){pieces=pieces.filter(p=>p.id!==current.p.id);recordHistory({type:'add',elements:[tile]});}
      }else clampPiece(current.p);
      refresh();notify();
    }
    area.addEventListener('pointerup',stop);area.addEventListener('pointercancel',stop);
    area.addEventListener('keydown',e=>{const el=e.target.closest('.tens-piece'),p=pieces.find(p=>p.id===Number(el?.dataset.piece));if(!p)return;selected=p.id;
      if(['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopPropagation();remove();return}
      const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();p.x+=delta[0];p.y+=delta[1];clampPiece(p);el.style.left=p.x+'px';el.style.top=p.y+'px';notify();
    });
    m.querySelectorAll('.tile-bg,.tile-font,.tile-text').forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('tile-bg'))cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);else if(b.classList.contains('tile-font'))cycleData(m,'font',FONT_OPTIONS);else cycleData(m,'text',['dark','soft','blue','rose','white','cream'])}));
    const ro=new ResizeObserver(fit);ro.observe(stage);
    m._boardGetState=()=>({pieces:pieces.map(p=>({...p}))});m._boardSetState=s=>{pieces=normalize(s).pieces;pieces.forEach(clampPiece);nextId=pieces.length;refresh()};
    const cleanup=m._cleanup;m._cleanup=()=>{ro.disconnect();drag=null;cleanup?.()};refresh();
  }
  window.TeacherTilesTensSticks={setup,setupBlock,render,art};
})();

;
(() => {
  'use strict';
  const palette=window.TeacherTilesTimerColors;
  const aliases={violet:'purple',sunset:'amber',ocean:'teal',lime:'green',gold:'amber'};
  const normalizeColor=key=>Object.hasOwn(palette,key)?key:(aliases[key]||'purple');
  const colors=Object.fromEntries(Object.entries(palette).map(([key,hex])=>[key,{label:key[0].toUpperCase()+key.slice(1),wax:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),liquid:key==='midnight'?'#a2afc4':'#211e38'}]));
  const neonPalette=window.TeacherTilesNeonColors;
  const neonLabels=window.TeacherTilesNeonColorLabels;
  const neonColors=Object.fromEntries(Object.entries(neonPalette).map(([key,hex])=>[key,{label:neonLabels[key],wax:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),liquid:'#161027'}]));
  function createRenderer(canvas,neon=false){
    const ctx=canvas.getContext('2d'),buffer=document.createElement('canvas');buffer.width=152;buffer.height=280;
    const wax=buffer.getContext('2d'),pixels=wax.createImageData(152,280);
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=360*dpr;canvas.height=540*dpr;ctx.scale(dpr,dpr);
    const vessel=new Path2D('M139 68Q135 116 117 198L81 387Q76 413 97 427Q180 449 263 427Q284 413 279 387L243 198Q225 116 221 68Z');
    function gradient(x,y,x2,y2,stops){const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([at,color])=>g.addColorStop(at,color));return g}
    function draw(time=0,key='purple'){
      const options=neon?neonColors:colors,color=options[key]||options.purple;
      ctx.clearRect(0,0,360,540);
      const shadow=ctx.createRadialGradient(180,498,5,180,498,122);shadow.addColorStop(0,'#28334828');shadow.addColorStop(1,'#28334800');ctx.fillStyle=shadow;ctx.save();ctx.translate(0,379);ctx.scale(1,.24);ctx.fillRect(50,0,260,540);ctx.restore();
      if(neon){ctx.save();ctx.shadowColor=`rgba(${color.wax.join(',')},.45)`;ctx.shadowBlur=24;ctx.fillStyle='#171327';ctx.fill(vessel);ctx.restore();}
      ctx.save();ctx.clip(vessel);
      ctx.fillStyle=gradient(80,80,280,440,[[0,color.liquid],[.5,'#121428'],[1,color.liquid]]);ctx.fillRect(70,60,220,390);
      const glow=ctx.createRadialGradient(180,420,5,180,340,220);glow.addColorStop(0,`rgba(${color.wax.join(',')},.65)`);glow.addColorStop(.45,`rgba(${color.wax.join(',')},.12)`);glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(70,60,220,390);
      const blobs=Array.from({length:7},(_,i)=>{
        const phase=time*(.115+i*.007)+i*1.73;
        return {x:76+Math.sin(phase*.78+i*.7)*(19+i%3*7),y:144+Math.cos(phase)*(89+i%2*15),rx:16+i%3*4+Math.sin(phase*1.4)*3,ry:24+i%3*5+Math.cos(phase*.9)*6};
      });
      blobs.push({x:76+Math.sin(time*.15)*13,y:293,rx:82,ry:24},{x:76,y:-12,rx:28,ry:11});
      // A shared density field lets rising wax merge, stretch, and separate.
      const data=pixels.data;
      for(let y=0;y<280;y++)for(let x=0;x<152;x++){
        let field=0,nx=0,ny=0;
        for(const b of blobs){const dx=(x-b.x)/b.rx,dy=(y-b.y)/b.ry,d=dx*dx+dy*dy+.08,inv=1/d;field+=inv;nx+=dx*inv*inv/b.rx;ny+=dy*inv*inv/b.ry;}
        const alpha=Math.max(0,Math.min(1,(field-1.65)*7)),offset=(y*152+x)*4;
        if(alpha===0){data[offset+3]=0;continue;}
        const length=Math.hypot(nx,ny)||1,edge=Math.min(1,Math.max(0,(2.9-field)/1.3));
        const light=(neon?1.02:.78)+(-nx/length*.12-ny/length*.16)*edge+(y/280)*.14;
        const highlight=Math.max(0,(-nx-ny*.6)/length)*edge*36;
        data[offset]=Math.min(255,color.wax[0]*light+highlight);data[offset+1]=Math.min(255,color.wax[1]*light+highlight);data[offset+2]=Math.min(255,color.wax[2]*light+highlight);data[offset+3]=alpha*255;
      }
      wax.putImageData(pixels,0,0);ctx.imageSmoothingEnabled=true;
      if(neon){ctx.save();ctx.globalAlpha=.7;ctx.filter='blur(11px)';ctx.drawImage(buffer,78,72,204,365);ctx.restore();}
      ctx.drawImage(buffer,78,72,204,365);
      const glass=gradient(78,0,282,0,[[0,'#ffffff55'],[.05,'#ffffff12'],[.21,'#ffffff03'],[.67,'#ffffff00'],[.92,'#00000039'],[1,'#ffffff65']]);ctx.fillStyle=glass;ctx.fillRect(70,60,220,390);
      ctx.strokeStyle='#ffffff38';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(141,92);ctx.bezierCurveTo(132,169,105,283,98,354);ctx.stroke();ctx.strokeStyle='#ffffff18';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(150,95);ctx.bezierCurveTo(139,169,113,287,108,343);ctx.stroke();
      ctx.restore();ctx.strokeStyle='#a2bbd55c';ctx.lineWidth=1.3;ctx.stroke(vessel);
      const metal=gradient(87,0,275,0,[[0,'#555e6c'],[.13,'#aeb9c7'],[.31,'#eef3f8'],[.48,'#a7b2c1'],[.69,'#6e798b'],[.85,'#c7d0dc'],[1,'#596576']]);
      ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(134,68);ctx.lineTo(144,34);ctx.quadraticCurveTo(180,23,216,34);ctx.lineTo(226,68);ctx.quadraticCurveTo(180,78,134,68);ctx.fill();
      ctx.strokeStyle='#eef5ff88';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(136,67);ctx.quadraticCurveTo(180,76,224,67);ctx.stroke();
      ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(91,421);ctx.quadraticCurveTo(180,444,269,421);ctx.lineTo(233,468);ctx.lineTo(263,502);ctx.quadraticCurveTo(180,522,97,502);ctx.lineTo(127,468);ctx.closePath();ctx.fill();
      ctx.fillStyle=gradient(0,434,0,509,[[0,'#00000000'],[.5,'#17203644'],[1,'#ffffff00']]);ctx.fill();ctx.strokeStyle='#eef5ff55';ctx.beginPath();ctx.moveTo(98,501);ctx.quadraticCurveTo(180,518,262,501);ctx.stroke();
    }
    return {draw};
  }
  function render(m,state={}){const key=normalizeColor(state.color);m.dataset.lavaColor=key;createRenderer(m.querySelector('canvas'),m.dataset.tileSkin==='lavalamp-neon').draw(12,key);}
  function setup(m){
    const neon=m.dataset.tileSkin==='lavalamp-neon',activePalette=neon?neonPalette:palette,activeColors=neon?neonColors:colors;
    const renderer=createRenderer(m.querySelector('canvas'),neon),toggle=m.querySelector('.lava-colors-toggle'),drawer=m.querySelector('.lava-color-drawer');
    let color='purple',raf=0,visible=true,disposed=false,elapsed=12,last=0,painted=0;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function choose(key){color=normalizeColor(key);m.dataset.lavaColor=color;toggle.querySelector('.timer-color-swatch').style.background=activePalette[color];drawer.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));renderer.draw(elapsed,color)}
    let drawerFrame=0;
    drawer.className='timer-shape-shelf lava-color-drawer';drawer.setAttribute('popover','manual');
    function close(){cancelAnimationFrame(drawerFrame);if(drawer.matches(':popover-open'))drawer.hidePopover();drawer.hidden=true;toggle.setAttribute('aria-expanded','false')}
    function position(){if(!m.isConnected){close();return}const rect=toggle.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(rect.left+rect.width/2-drawer.offsetWidth/2,innerWidth-drawer.offsetWidth-8))+'px';drawer.style.top=Math.max(8,rect.top-drawer.offsetHeight-8)+'px';drawerFrame=requestAnimationFrame(position)}
    for(const [key,option] of Object.entries(activeColors)){
      const b=document.createElement('button');b.type='button';b.dataset.color=key;b.title=option.label;b.setAttribute('aria-label',option.label);b.innerHTML='<i></i><span></span>';b.querySelector('i').className='timer-shelf-swatch';b.querySelector('i').style.background=activePalette[key];b.querySelector('span').textContent=option.label;
      b.addEventListener('click',()=>{choose(key);close();notifyBoardChanged('lava-color')});drawer.append(b);
    }
    toggle.addEventListener('click',()=>{if(!drawer.hidden){close();return}drawer.hidden=false;drawer.showPopover();toggle.setAttribute('aria-expanded','true');position()});
    const outside=e=>{if(!drawer.contains(e.target)&&!toggle.contains(e.target))close()};const escape=e=>{if(e.key==='Escape'&&!drawer.hidden){e.stopPropagation();close();toggle.focus({preventScroll:true})}};
    document.addEventListener('pointerdown',outside);m.addEventListener('keydown',escape);drawer.addEventListener('pointerdown',e=>e.stopPropagation());
    function frame(now){raf=0;if(disposed||!visible||document.hidden||reduced.matches)return;if(now-painted>=32){elapsed+=last?Math.min((now-last)/1000,.1):0;last=now;painted=now;renderer.draw(elapsed,color)}raf=requestAnimationFrame(frame)}
    function resume(){cancelAnimationFrame(raf);raf=0;last=0;if(!disposed&&visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);else renderer.draw(elapsed,color)}
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume()});observer.observe(m);
    document.addEventListener('visibilitychange',resume);reduced.addEventListener('change',resume);
    m._boardGetState=()=>({color});m._boardSetState=s=>choose(s?.color);
    const cleanup=m._cleanup;m._cleanup=()=>{close();disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',resume);document.removeEventListener('pointerdown',outside);reduced.removeEventListener('change',resume);cleanup?.()};
    const deactivate=m._deactivate;m._deactivate=()=>{close();deactivate?.()};
    choose(m.dataset.lavaColor||'purple');resume();
  }
  window.TeacherTilesLavaLamp={setup,render};
})();

;
(() => {
  'use strict';
  if(window.TeacherTilesAdvent)return;
  const themes={cranberry:['#7b2134','#ae384c','#e5ba77'],evergreen:['#174f44','#2e7964','#e1c58c'],midnight:['#233858','#3e5980','#d7c38d'],frost:['#5b839b','#a3c5d6','#f5ead5'],sugarplum:['#634674','#96729d','#f2d1b0']};
  const icons=['🎁','⭐','❄️','🎄','🍪','🎨','📚','🎉'];
  const imagePattern=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const safeText=(v,n)=>String(v??'').slice(0,n);
  function dayCount(value){return Number.isFinite(Number(value))?Math.max(1,Math.min(24,Math.round(Number(value)))):24;}
  function normalize(raw={}) {
    if(!raw||typeof raw!=='object')raw={};
    return {version:1,title:safeText(raw.title||'Advent Calendar',60),days:dayCount(raw.days),theme:Object.hasOwn(themes,raw.theme)?raw.theme:'cranberry',style:['panels','ribbons','stars'].includes(raw.style)?raw.style:'panels',font:['classic','elegant','playful'].includes(raw.font)?raw.font:'elegant',seed:Math.max(0,Math.min(99999,Math.floor(Number(raw.seed)||0))),cards:Array.from({length:24},(_,i)=>{
      const c=raw.cards?.[i]||{},image=String(c.image||'');
      return {title:safeText(c.title,80),text:safeText(c.text,500),image:image.length<=18000&&imagePattern.test(image)?image:'',emoji:icons.includes(c.emoji)?c.emoji:'🎁',color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'',layout:['portrait','postcard','spotlight'].includes(c.layout)?c.layout:'portrait',fit:c.fit==='cover'?'cover':'contain',opened:c.opened===true};
    })};
  }
  function random(seed){let n=seed+31;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function layout(count) {
    const rects=[{x:0,y:0,w:12,h:12}],rng=random(7);
    while(rects.length<count){
      rects.sort((a,b)=>b.w*b.h-a.w*a.h);
      const index=rects.findIndex(r=>r.w>=4||r.h>=4),r=rects.splice(index,1)[0];
      const vertical=r.w>=4&&(r.h<4||r.w>r.h||r.w===r.h&&rng()>.45);
      const length=vertical?r.w:r.h,cut=Math.max(2,Math.min(length-2,Math.round(length/4)*2+(length>=8&&rng()>.55?2:0)));
      rects.push(vertical?{...r,w:cut}:{...r,h:cut},vertical?{...r,x:r.x+cut,w:r.w-cut}:{...r,y:r.y+cut,h:r.h-cut});
    }
    return rects.sort((a,b)=>a.y-b.y||a.x-b.x);
  }
  function order(state){const ids=Array.from({length:state.days},(_,i)=>i);if(state.seed){const rng=random(state.seed);for(let i=ids.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}}return ids;}
  function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
  function button(text,cls){const el=make('button',cls,text);el.type='button';return el;}
  function paint(m,state,select) {
    const [dark,main,gold]=themes[state.theme];m.style.setProperty('--advent-dark',dark);m.style.setProperty('--advent-main',main);m.style.setProperty('--advent-gold',gold);m.dataset.adventStyle=state.style;m.dataset.adventFont=state.font;
    m.querySelector('.advent-heading').textContent=state.title;
    const grid=m.querySelector('.advent-grid');grid.replaceChildren();const positions=layout(state.days),numbers=order(state);
    positions.forEach((r,i)=>{
      const index=numbers[i],card=state.cards[index],door=button('','advent-door');door.dataset.day=index;door.style.gridArea=`${r.y+1} / ${r.x+1} / span ${r.h} / span ${r.w}`;
      door.setAttribute('aria-label',`December ${index+1}${card.opened?', Opened':''}`);door.classList.toggle('is-opened',card.opened);if(card.color)door.style.setProperty('--door-color',card.color);
      const inside=make('span','advent-door-inside',card.opened?'✓':'✦'),front=make('span','advent-door-front');front.append(make('span','advent-day',index+1),make('i','advent-handle'));door.append(inside,front);
      if(select)door.onclick=()=>select(index,door);else door.tabIndex=-1;
      grid.append(door);
    });
  }
  function prizeCard(host,card,day) {
    host.replaceChildren();host.dataset.layout=card.layout;host.style.setProperty('--prize-color',card.color||'#ac384d');
    const art=make('div','advent-prize-art');
    if(card.image){const img=make('img');img.src=card.image;img.alt=card.title||`Day ${day}`;img.style.objectFit=card.fit;art.append(img);}else art.append(make('span','advent-prize-emoji',card.emoji));
    const copy=make('div','advent-prize-copy');copy.append(make('small','',`DECEMBER ${day}`),make('h3','',card.title||'A Little Surprise'));if(card.text)copy.append(make('p','',card.text));host.append(art,copy);
  }
  async function shrinkImage(file) {
    if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPG, or WebP image');
    if(file.size>10*1024*1024)throw Error('Choose an image under 10 MB');
    const bitmap=await createImageBitmap(file);
    try{for(const size of [480,360,240,160]){const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);for(const quality of [.85,.65,.45]){const data=canvas.toDataURL('image/webp',quality);if(data.length<=18000)return data;}}throw Error('This image is too detailed; try cropping it first');}finally{bitmap.close();}
  }
  function setup(m) {
    let state=normalize(),timeout=0,disposed=false,revision=0,selected=0,draft=null,opener=null,openIndex=null,resetPending=false;
    const reveal=m.querySelector('.advent-reveal'),result=m.querySelector('.advent-prize'),close=m.querySelector('.advent-reveal-close'),editor=m.querySelector('.advent-editor'),form=editor.querySelector('form'),error=editor.querySelector('.advent-error');
    const field=name=>form.elements.namedItem(name);
    function changed(){(m._presentationChanged||notifyBoardChanged)('advent-calendar');}
    function closeReveal(){clearTimeout(timeout);timeout=0;reveal.hidden=true;openIndex=null;m.classList.remove('advent-revealing');m.querySelector('.is-opening')?.classList.remove('is-opening');}
    function render(){paint(m,state,openDay);}
    function openDay(index,door){
      if(timeout||!hasBoardTileAccess(m.dataset.type))return;
      const card=state.cards[index];if(!card.title&&!card.text&&!card.image){if(!window.ClassConnectPolicy?.student)edit(index);return;}
      closeReveal();opener=door;openIndex=index;
      const already=card.opened;
      if(!already)door.classList.add('is-opening');
      // Start the prize at the selected drawer, then smoothly expand into the cabinet.
      const drawerRect=door.getBoundingClientRect(),cabinet=m.querySelector('.advent-cabinet').getBoundingClientRect();
      reveal.style.setProperty('--prize-x',`${(drawerRect.left+drawerRect.width/2-cabinet.left-cabinet.width/2)/cabinet.width*100}%`);
      reveal.style.setProperty('--prize-y',`${(drawerRect.top+drawerRect.height/2-cabinet.top-cabinet.height/2)/cabinet.height*100}%`);
      reveal.style.setProperty('--prize-scale',Math.max(.15,Math.min(.5,drawerRect.width/cabinet.width)));

      timeout=setTimeout(()=>{timeout=0;if(disposed||!m.isConnected)return;card.opened=true;door.classList.add('is-opened');door.classList.remove('is-opening');door.setAttribute('aria-label',`December ${index+1}, Opened`);door.querySelector('.advent-door-inside').textContent='✓';prizeCard(result,card,index+1);reveal.hidden=false;m.classList.add('advent-revealing');close.focus({preventScroll:true});if(!already){launchConfetti(m);playUiSfx('tile-effect',1,m);playUiSfx('confetti-celebration',1,m);changed();}},matchMedia('(prefers-reduced-motion: reduce)').matches||already?0:320);
    }
    close.onclick=()=>{closeReveal();opener?.focus({preventScroll:true});};
    function resetDrawers(index){
      if(window.ClassConnectPolicy?.student)return;
      closeReveal();
      if(Number.isInteger(index))state.cards[index].opened=false;
      else state.cards.forEach(card=>card.opened=false);
      render();changed();
      if(Number.isInteger(index))m.querySelector(`.advent-cabinet [data-day="${index}"]`)?.focus({preventScroll:true});
    }
    m.querySelector('.advent-reset-all').onclick=()=>resetDrawers();
    m.querySelector('.advent-reset-day').onclick=()=>resetDrawers(openIndex);

    m.addEventListener('keydown',event=>{if(event.key==='Escape'&&!reveal.hidden){event.stopPropagation();close.click();}});
    function stash(){if(!draft)return;const c=draft.cards[selected];c.title=field('prizeTitle').value;c.text=field('prizeText').value;c.layout=field('prizeLayout').value;c.fit=field('imageFit').value;}
    function designPreview(){draft.title=field('calendarTitle').value;draft.theme=field('calendarTheme').value;draft.style=field('drawerStyle').value;draft.font=field('titleFont').value;paint(editor.querySelector('.advent-design-preview'),draft);}
    function previewDraft(){stash();designPreview();prizeCard(editor.querySelector('.advent-card-preview'),draft.cards[selected],selected+1);}
    function choose(index,save=true){if(save)stash();selected=index;const c=draft.cards[index];field('prizeTitle').value=c.title;field('prizeText').value=c.text;field('prizeColor').value=c.color||themes[draft.theme][1];field('prizeLayout').value=c.layout;field('imageFit').value=c.fit;editor.querySelector('.advent-edit-day').textContent=`December ${index+1}`;editor.querySelectorAll('[data-edit-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.editDay)===index)));editor.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emoji===c.emoji)));field('prizeImage').value='';error.textContent='';prizeCard(editor.querySelector('.advent-card-preview'),c,index+1);designPreview();}
    function dayButtons(save=true){const list=editor.querySelector('.advent-edit-days');list.replaceChildren();for(let i=0;i<draft.days;i++){const b=button(i+1);b.dataset.editDay=i;b.onclick=()=>choose(i);list.append(b);}choose(Math.min(selected,draft.days-1),save);}
    function closeEditor(){revision++;if(editor.open)editor.close();draft=null;resetPending=false;editor.querySelector('.advent-reset').textContent='Reset All Drawers';}
    function edit(index=0){if(window.ClassConnectPolicy?.student)return;closeReveal();draft=normalize(state);selected=index;field('calendarTitle').value=draft.title;field('calendarDays').value=draft.days;field('calendarTheme').value=draft.theme;field('drawerStyle').value=draft.style;field('titleFont').value=draft.font;form.querySelector('[type="submit"]').disabled=false;editor.showModal();dayButtons(false);}
    const emojis=editor.querySelector('.advent-emoji-options');for(const icon of icons){const b=button(icon);b.dataset.emoji=icon;b.setAttribute('aria-label',`Use ${icon}`);b.onclick=()=>{draft.cards[selected].emoji=icon;editor.querySelectorAll('[data-emoji]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));previewDraft();};emojis.append(b);}
    m.querySelector('.advent-edit').onclick=()=>edit();
    editor.querySelectorAll('[data-advent-close]').forEach(b=>b.onclick=closeEditor);
    editor.addEventListener('cancel',e=>{e.preventDefault();closeEditor();});
    editor.addEventListener('click',e=>{if(e.target===editor){const r=editor.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeEditor();}});
    editor.addEventListener('pointerdown',e=>e.stopPropagation());editor.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    form.addEventListener('input',e=>{if(!draft||e.target.type==='file')return;if(e.target.name==='calendarDays'){draft.days=Math.max(1,Math.min(24,Number(field('calendarDays').value)||1));dayButtons();}if(e.target.name==='calendarTheme'){draft.theme=field('calendarTheme').value;if(!draft.cards[selected].color)field('prizeColor').value=themes[draft.theme][1];}if(e.target.name==='prizeColor')draft.cards[selected].color=field('prizeColor').value;previewDraft();});
    field('prizeImage').addEventListener('change',async()=>{const file=field('prizeImage').files[0];if(!file)return;const token=++revision,index=selected;error.textContent='Preparing image…';form.querySelector('[type="submit"]').disabled=true;try{const image=await shrinkImage(file);if(token!==revision||!draft)return;draft.cards[index].image=image;if(selected===index)previewDraft();error.textContent='';}catch(e){if(token===revision)error.textContent=e.message;}finally{if(token===revision)form.querySelector('[type="submit"]').disabled=false;}});
    editor.querySelector('.advent-remove-image').onclick=()=>{revision++;draft.cards[selected].image='';field('prizeImage').value='';form.querySelector('[type="submit"]').disabled=false;previewDraft();};
    editor.querySelector('.advent-apply-style').onclick=()=>{stash();const source=draft.cards[selected];for(const card of draft.cards){card.color=source.color;card.layout=source.layout;card.fit=source.fit;}designPreview();error.textContent='Card style applied to all drawers';};
    editor.querySelector('.advent-mix').onclick=()=>{draft.seed=1+Math.floor(Math.random()*99998);designPreview();error.textContent='Drawer numbers will be mixed when saved';};
    editor.querySelector('.advent-order').onclick=()=>{draft.seed=0;designPreview();error.textContent='Drawer numbers will be in order when saved';};
    editor.querySelector('.advent-reset').onclick=event=>{if(!resetPending){resetPending=true;event.currentTarget.textContent='Confirm Reset';return;}draft.cards.forEach(c=>c.opened=false);resetPending=false;event.currentTarget.textContent='Reset All Drawers';error.textContent='All drawers will be closed when saved';};
    form.addEventListener('submit',event=>{event.preventDefault();stash();draft.title=field('calendarTitle').value;draft.days=Number(field('calendarDays').value);draft.theme=field('calendarTheme').value;draft.style=field('drawerStyle').value;draft.font=field('titleFont').value;state=normalize(draft);closeEditor();render();settingsDays.value=state.days;changed();});
    TeacherTilesSettings.ensure(m);const settings=m.querySelector('.tile-settings-panel'),row=make('label','advent-days-setting');row.append(make('span','','Days in Calendar'));const settingsDays=make('input');settingsDays.type='number';settingsDays.min='1';settingsDays.max='24';settingsDays.value='24';settingsDays.setAttribute('aria-label','Days in Calendar');row.append(settingsDays);settings.append(row);settingsDays.onchange=()=>{state.days=dayCount(settingsDays.value);settingsDays.value=state.days;closeReveal();render();changed();};const editButton=button('Edit Calendar','advent-settings-edit');editButton.onclick=()=>edit();settings.append(editButton);
    m.querySelector('.advent-heading').addEventListener('input',e=>{state.title=safeText(e.currentTarget.textContent,60);});
    m._boardGetState=()=>normalize(state);
    m._boardSetState=value=>{closeReveal();closeEditor();state=normalize(value);settingsDays.value=state.days;render();};
    const deactivate=m._deactivate,cleanup=m._cleanup;m._deactivate=()=>{closeReveal();closeEditor();deactivate?.();};m._cleanup=()=>{disposed=true;closeReveal();closeEditor();cleanup?.();};
    if(window.ClassConnectPolicy?.student)m.querySelectorAll('.advent-edit,.advent-reset-all,.advent-reset-day').forEach(button=>button.hidden=true);
    render();
  }
  function preview(m,state){paint(m,normalize(state));}
  window.TeacherTilesAdvent=Object.freeze({setup,preview,normalize,layout});
})();

;
(() => {
  'use strict';
  const snowmen = Object.freeze({
    classic:{name:'Classic',accent:'#d84b56'}, cheerful:{name:'Cheerful',accent:'#4c9b79'},
    sleepy:{name:'Sleepy',accent:'#8293d4'}, wink:{name:'Wink',accent:'#d576a2'},
    surprised:{name:'Surprised',accent:'#52a7bc'}, rosy:{name:'Rosy',accent:'#dc9a3e'}
  });
  const cookies = Object.freeze({
    gingerbread:{name:'Gingerbread',accent:'#b8793d'}, tree:{name:'Christmas Tree',accent:'#479774'},
    star:{name:'Santa Suit',accent:'#e7b746'}, snowflake:{name:'Snowflake',accent:'#79b5cf'},
    stocking:{name:'Christmas Elf',accent:'#cc5263'}, bell:{name:'Christmas Lights',accent:'#dfa549'}
  });
  const circle = 'M50 3a47 47 0 1 1-.001 0Z';
  const paths = Object.freeze(Object.fromEntries(Object.keys(cookies).map(key=>[key,circle])));
  function coal(x,y,r=2) {return `<circle cx="${x}" cy="${y}" r="${r}" fill="#354458"/>`;}
  function snowman(key,id) {
    const v=snowmen[key]||snowmen.classic;
    let eyes=coal(34,44,3)+coal(66,44,3);
    if(key==='sleepy')eyes='<path d="M29 45q5-6 10 0m22 0q5-6 10 0" fill="none" stroke="#354458" stroke-width="2.5" stroke-linecap="round"/>';
    if(key==='wink')eyes=coal(34,44,3)+'<path d="M61 45q5-6 10 0" fill="none" stroke="#354458" stroke-width="2.5" stroke-linecap="round"/>';
    const mouth=key==='surprised'?'<ellipse cx="50" cy="73" rx="5" ry="7" fill="#354458"/>':[[33,66],[40,72],[50,74],[60,72],[67,66]].map(([x,y])=>coal(x,y,key==='cheerful'?2.8:2)).join('');
    return `<defs><radialGradient id="${id}-snow" cx=".32" cy=".25" r=".8"><stop stop-color="#fff"/><stop offset=".6" stop-color="#f2f8fc"/><stop offset="1" stop-color="#bad2e4"/></radialGradient><clipPath id="${id}-head"><path d="${circle}"/></clipPath></defs><path d="${circle}" fill="url(#${id}-snow)"/><g clip-path="url(#${id}-head)"><ellipse cx="24" cy="60" rx="8" ry="4.5" fill="#eea8ad" opacity="${key==='rosy'?'.9':'.45'}"/><ellipse cx="76" cy="60" rx="8" ry="4.5" fill="#eea8ad" opacity="${key==='rosy'?'.9':'.45'}"/>${eyes}<path d="M47 51Q41 57 47 61L66 55Z" fill="#ed953d" stroke="#d47a2d" stroke-width=".6"/>${mouth}</g>`;
  }
  function snowHat(key) {
    const v=snowmen[key]||snowmen.classic;
    if(key==='classic'||key==='surprised')return `<path d="M20 21L23-22Q50-27 77-22L80 21Z" fill="#304358" stroke="#233549" stroke-width="1.3"/><path d="M21 9Q50 13 79 9L80 20H20Z" fill="${v.accent}"/><path d="M8 21Q50 29 92 21" fill="none" stroke="#233549" stroke-width="7" stroke-linecap="round"/><path d="M29-17L27 5" stroke="#6f8295" stroke-width="3" stroke-linecap="round" opacity=".45"/>`;
    return `<path d="M9 23C6-1 20-20 48-20C75-20 91-2 91 23Z" fill="${v.accent}" stroke="${v.accent}" stroke-width="2"/><circle cx="48" cy="-23" r="6" fill="${v.accent}"/><path d="M25-11Q20 0 21 17M37-17Q33 0 34 19M50-18V20M63-15Q67 1 66 19M75-8Q80 4 79 17" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2"/><path d="M9 18Q50 10 91 18L92 28Q50 20 8 28Z" fill="${v.accent}" stroke="${v.accent}" stroke-width="2"/><path d="M10 20Q50 13 90 20" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="2"/><path d="M9 28Q50 20 91 28" fill="none" stroke="#142c4b" stroke-opacity=".16" stroke-width="2"/>`;
  }
  function cookie(key,id) {
    const frosting={gingerbread:['#dba273','#b97043'],tree:['#80bc85','#408760'],star:['#f16b72','#c42f43'],snowflake:['#c4eaf1','#76bad1'],stocking:['#9ac872','#5a9a53'],bell:['#fffdf0','#eae2cc']}[key]||['#dba273','#b97043'];
    const pipe='fill="none" stroke="#fff9e8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
    const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="3.8" ry="5" fill="#302622"/><circle cx="${x-1}" cy="${y-1.8}" r="1.1" fill="#fff9ee"/>`;
    let icing='';
    if(key==='gingerbread')icing=`<path d="M10 30C22 40 26 20 36 25S48 36 56 25S69 20 75 27S86 34 90 26" ${pipe}/>${eye(34,47)}${eye(66,47)}<ellipse cx="22" cy="63" rx="6" ry="4.5" fill="#f0a2ad"/><ellipse cx="78" cy="63" rx="6" ry="4.5" fill="#f0a2ad"/><ellipse cx="50" cy="61" rx="7" ry="5" fill="#e86d69"/><path d="M31 69Q50 91 70 68" fill="none" stroke="#58362d" stroke-width="2.1" stroke-linecap="round"/>`;
    else if(key==='tree')icing=`<path d="M50 25L40 39H45L32 53H39L23 68H32L18 79Q50 85 82 79L68 68H77L61 53H68L55 39H60Z" ${pipe}/><path d="M41 46Q50 50 59 46M33 61Q50 67 67 61M28 75Q50 81 72 75M50 84v5" ${pipe}/><path d="m50 13 2.6 5.4 6 .8-4.3 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.3-4.1 6-.8Z" fill="#f8d56b"/><g fill="#fff8e9"><circle cx="24" cy="30" r="1.5"/><circle cx="76" cy="29" r="1.5"/><circle cx="17" cy="52" r="1.4"/><circle cx="83" cy="51" r="1.4"/></g>`;
    else if(key==='star')icing=`<path d="M9 44Q50 48 91 44V61Q50 65 9 61Z" fill="#342d2a"/><rect x="35" y="33" width="30" height="36" rx="7" fill="#f4cd55" stroke="#d8a434" stroke-width="1"/><rect x="42" y="40" width="16" height="22" rx="2" fill="#322b28"/><path d="M40 37H59" stroke="#ffe793" stroke-width="2" stroke-linecap="round"/>`;
    else if(key==='snowflake')icing=`<g ${pipe}>${[0,60,120].map(a=>`<g transform="rotate(${a} 50 50)"><path d="M50 19v62M43 25l7 7 7-7M41 36l9 8 9-8M43 75l7-7 7 7M41 64l9-8 9 8"/></g>`).join('')}</g><g fill="#fff9e8">${[[22,31],[78,31],[21,68],[79,68],[50,12],[50,88]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`;
    else if(key==='stocking')icing=`<path d="M8 39Q8 8 50 8Q92 8 92 39L77 49Q70 33 63 42L51 54Q41 35 34 43L23 52Q17 38 8 39Z" fill="#dc4653"/><g fill="#f7d55e" stroke="#d6aa3e" stroke-width=".7"><circle cx="23" cy="52" r="4"/><circle cx="51" cy="54" r="4"/><circle cx="77" cy="49" r="4"/></g><path d="M20 70Q50 77 80 70M27 81Q50 85 73 81" ${pipe}/>`;
    else icing=`<path d="M10 37Q47 69 89 30" fill="none" stroke="#37483d" stroke-width="2.2"/>${[[22,46,'#d94755'],[39,53,'#eebd45'],[57,52,'#4d9c6f'],[74,44,'#d94755']].map(([x,y,c])=>`<g transform="translate(${x} ${y})"><path d="M-3 1Q-9 12 0 16Q9 12 3 1Z" fill="${c}"/><path d="M-2 0h4v4h-4Z" fill="#37483d"/><path d="M-3 7v3" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/></g>`).join('')}`;
    return `<defs><radialGradient id="${id}-baked" cx=".35" cy=".25" r=".85"><stop stop-color="#f6dc9f"/><stop offset=".8" stop-color="#d8a565"/><stop offset="1" stop-color="#ac703e"/></radialGradient><radialGradient id="${id}-icing" cx=".35" cy=".24" r=".85"><stop stop-color="${frosting[0]}"/><stop offset="1" stop-color="${frosting[1]}"/></radialGradient><clipPath id="${id}-frost"><circle cx="50" cy="49" r="41.5"/></clipPath></defs><circle cx="50" cy="50" r="47" fill="url(#${id}-baked)"/><circle cx="50" cy="51.5" r="42.5" fill="#956334" opacity=".32"/><circle cx="50" cy="49" r="42" fill="url(#${id}-icing)" stroke="${frosting[0]}" stroke-width="1.3"/><path d="M14 32A40 40 0 0 1 72 15" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.7" stroke-linecap="round"/><g clip-path="url(#${id}-frost)">${icing}</g>`;
  }
  window.TeacherTilesChristmasArt=Object.freeze({snowmen,cookies,circle,paths,snowman,snowHat,cookie});
})();

;
(() => {
  'use strict';
  if(window.TeacherTilesChristmasTimer)return;
  const colors = Object.freeze({
    red:{name:'Red',light:'#ffb0a0',color:'#d72d41',dark:'#750d27'},
    green:{name:'Green',light:'#b0e4bb',color:'#278d5d',dark:'#0d4437'},
    blue:{name:'Blue',light:'#b2dafa',color:'#357fcb',dark:'#163b78'},
    gold:{name:'Gold',light:'#fff0b0',color:'#dca837',dark:'#8b5712'},
    silver:{name:'Silver',light:'#ffffff',color:'#b4c3d2',dark:'#566779'},
    purple:{name:'Purple',light:'#e1baf6',color:'#9861c0',dark:'#4b286c'},
    pink:{name:'Pink',light:'#ffd0e3',color:'#db679e',dark:'#842c64'},
    teal:{name:'Teal',light:'#adf1e5',color:'#329d9c',dark:'#14585e'}
  });
  function colorKey(value) {return Object.hasOwn(colors,value) ? value : 'red';}
  let serial = 0;
  function ball(color) {
    const option = colors[colorKey(color)], id = 'ornament-glass-'+(++serial);
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
      '<radialGradient id="'+id+'" cx=".3" cy=".23" r=".78"><stop stop-color="'+option.light+'"/><stop offset=".35" stop-color="'+option.color+'"/><stop offset=".78" stop-color="'+option.dark+'"/><stop offset="1" stop-color="'+option.color+'"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="47" fill="url(#'+id+')" stroke="'+option.dark+'" stroke-width="1.2"/></svg>';
  }
  function cap() {
    const id = 'ornament-cap-'+(++serial);
    return '<svg viewBox="0 0 100 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="'+id+'"><stop stop-color="#b78c3c"/><stop offset=".32" stop-color="#edd18c"/><stop offset=".62" stop-color="#dfbd6d"/><stop offset="1" stop-color="#aa7f31"/></linearGradient></defs>' +
      '<path d="M46 12V6a4 4 0 0 1 8 0v6" fill="none" stroke="#a7833b" stroke-width="2"/>' +
      '<path d="M40 12Q50 9 60 12L63 21Q50 25 37 21Z" fill="url(#'+id+')" stroke="#9e7836" stroke-width=".65"/>' +
      '<path d="M43 13l-1 8m5-9-.3 10m6-10 .3 10m4-9 1 8" fill="none" stroke="#9c7535" stroke-opacity=".4" stroke-width=".8"/>' +
      '<path d="M37 21Q50 25 63 21" fill="none" stroke="#8e682e" stroke-opacity=".55" stroke-width=".9"/></svg>';
  }
  function kind(m) {
    if(m.dataset.tileSkin==='christmastimer-snowman')return 'snowman';
    if(m.dataset.tileSkin==='christmastimer-cookies')return 'cookies';
    return 'ornament';
  }
  function choices(m) {
    const type=kind(m);
    return type==='snowman'?TeacherTilesChristmasArt.snowmen:type==='cookies'?TeacherTilesChristmasArt.cookies:colors;
  }
  function contents(svg) {return svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');}
  function sweep(progress) {
    const p=Math.max(0,Math.min(1,Number(progress)||0));
    if(p>=1)return 'M-40-40H140V140H-40Z';
    if(p<=0)return 'M50 50Z';
    const a=-Math.PI+p*Math.PI*2;
    return 'M50 50L-30 50A80 80 0 '+(p>.5?1:0)+' 1 '+(50+80*Math.cos(a))+' '+(50+80*Math.sin(a))+'Z';
  }
  function artwork(type,key,progress=1) {
    const art=TeacherTilesChristmasArt,id='christmas-art-'+(++serial);
    const options=type==='snowman'?art.snowmen:type==='cookies'?art.cookies:colors;
    key=Object.hasOwn(options,key)?key:Object.keys(options)[0];
    const body=type==='snowman'?art.snowman(key,id):type==='cookies'?art.cookie(key,id):contents(ball(key));
    const base=type==='snowman'?art.snowman(key,id+'-base'):type==='cookies'?art.cookie(key,id+'-base'):contents(ball(key));
    const path=type==='cookies'?art.paths[key]:art.circle;
    const edge=type==='ornament'?colors[key].dark:type==='snowman'?'#7d9bb3':'#94602f';
    const top=type==='ornament'?'<g class="ornament-cap" transform="translate(0 -14) translate(50 18) scale(1.42) translate(-50 -18)">'+contents(cap())+'</g>':type==='snowman'?'<g class="snowman-hat">'+art.snowHat(key)+'</g>':'';
    const hideBehindHat=type==='snowman'&&['classic','surprised'].includes(key);
    const headClip=hideBehindHat?'<clipPath id="'+id+'-hat-edge"><path d="M0 21Q50 29 100 21V110H0Z"/></clipPath>':'';
    return '<svg class="christmas-art-svg" viewBox="'+(type==='ornament'?'0 -20 100 120':type==='snowman'?'0 -30 100 130':'0 0 100 100')+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="'+id+'-sweep"><path class="christmas-sweep" d="'+sweep(progress)+'"/></clipPath>'+headClip+'</defs><g'+(hideBehindHat?' class="snowman-visible-head" clip-path="url(#'+id+'-hat-edge)"':'')+'><g class="christmas-base" opacity=".27">'+base+'</g><g clip-path="url(#'+id+'-sweep)">'+body+'</g><path class="christmas-outline" d="'+path+'" fill="none" stroke="'+edge+'" stroke-width="1.2"/></g>'+top+'</svg>';
  }
  function icon(key,type='ornament') {
    return '<span class="ornament-mini'+(type==='ornament'?'':type==='snowman'?' ornament-mini--snowman':' ornament-mini--round')+'">'+artwork(type,key)+'</span>';
  }
  function label(m) {return kind(m)==='snowman'?'Snowman Face':kind(m)==='cookies'?'Christmas Cookie':'Ornament Color';}
  function updateProgress(m,progress) {
    m.querySelector('.ornament-timer-art .christmas-sweep')?.setAttribute('d',sweep(progress));
  }
  function render(m) {
    const type=kind(m),options=choices(m);
    const key=Object.hasOwn(options,m.dataset.shapeColor)?m.dataset.shapeColor:Object.keys(options)[0];
    m.dataset.shapeColor=key;m.dataset.christmasArt=type;
    m.style.setProperty('--timer',options[key].color||options[key].accent);
    const visual=m.querySelector('.timer-visual');
    let art=visual.querySelector('.ornament-timer-art');
    if(!art){art=document.createElement('div');art.className='ornament-timer-art';art.setAttribute('aria-hidden','true');visual.append(art);}
    art.innerHTML=artwork(type,key,m.style.getPropertyValue('--timer-progress-ratio'));
    const readout=m.querySelector('.timer-readout');
    if(readout){
      if(type==='ornament')visual.append(readout);
      else m.querySelector('.timer-stage').prepend(readout);
    }
  }
  function preview(m) {
    render(m);

  }
  window.TeacherTilesChristmasTimer = Object.freeze({colors,render,preview,icon,kind,choices,label,artwork,updateProgress});
})();

;
(() => {
  'use strict';
  const sides = Object.freeze([
    {letter:'נ', name:'Nun'}, {letter:'ג', name:'Gimel'},
    {letter:'ה', name:'Hei'}, {letter:'ש', name:'Shin'}
  ]);
  const types = new Set(['dreidel', 'menorah']);
  let artId = 0;
  const colors = Object.freeze({
    blue:[210,62,'#367bbc'], red:[3,65,'#c74740'], orange:[28,80,'#df8a31'],
    yellow:[45,83,'#dab231'], green:[142,43,'#389d65'], purple:[273,48,'#9560bf'],
    pink:[329,62,'#d45d9a'], charcoal:[218,12,'#657184']
  });
  function colorKey(value) {
    return Object.hasOwn(colors, value) ? value : 'blue';
  }
  function applyColor(m, value) {
    const color = colors[colorKey(value)];
    const body = m.querySelector('.dreidel-object');
    body.style.setProperty('--dreidel-hue', color[0]);
    body.style.setProperty('--dreidel-saturation', color[1]+'%');
  }
  function setupColorDrawer(m, choose) {
    const toggle = m.querySelector('.dreidel-colors-toggle');
    const drawer = m.querySelector('.dreidel-color-drawer');
    let frame = 0;
    function close() {
      cancelAnimationFrame(frame);
      if (drawer.matches(':popover-open')) drawer.hidePopover();
      drawer.hidden = true;
      toggle.setAttribute('aria-expanded','false');
    }
    function position() {
      if (!m.isConnected || drawer.hidden) {close();return;}
      const rect = toggle.getBoundingClientRect();
      drawer.style.left = Math.max(8,Math.min(rect.right-drawer.offsetWidth,innerWidth-drawer.offsetWidth-8))+'px';
      drawer.style.top = Math.max(8,Math.min(rect.top-drawer.offsetHeight-8,innerHeight-drawer.offsetHeight-8))+'px';
      frame = requestAnimationFrame(position);
    }
    for (const [key, color] of Object.entries(colors)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.color = key;
      button.setAttribute('aria-label',key[0].toUpperCase()+key.slice(1));
      button.innerHTML = '<i class="timer-shelf-swatch"></i><span></span>';
      button.querySelector('i').style.background = color[2];
      button.querySelector('span').textContent = key[0].toUpperCase()+key.slice(1);
      button.addEventListener('click', () => {choose(key);close();notifyBoardChanged('dreidel-color');});
      drawer.append(button);
    }
    toggle.addEventListener('click', () => {
      if (!drawer.hidden) {close();return;}
      drawer.hidden = false;drawer.showPopover();
      toggle.setAttribute('aria-expanded','true');position();
    });
    const outside = event => {if (!drawer.contains(event.target)&&!toggle.contains(event.target)) close();};
    const escape = event => {
      if (event.key === 'Escape'&&!drawer.hidden) {
        event.stopPropagation();close();toggle.focus({preventScroll:true});
      }
    };
    drawer.addEventListener('pointerdown', event => event.stopPropagation());
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    const cleanup = m._cleanup, deactivate = m._deactivate;
    m._cleanup = () => {close();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);cleanup?.();};
    m._deactivate = () => {close();deactivate?.();};
    return key => {
      toggle.querySelector('.timer-color-swatch').style.background = colors[key][2];
      drawer.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.color === key)));
    };
  }

  function sideIndex(value) {
    return Number.isInteger(value) && value >= 0 && value < 4 ? value : 0;
  }
  function candlesFrom(state) {
    return Array.from({length:9}, (_, i) => state?.candles?.[i] === true);
  }
  function dreidelArt() {
    return '<span class="dreidel-shadow"></span><span class="dreidel-object" aria-hidden="true">' +
      sides.map((side, i) => '<span class="dreidel-face" style="--face:'+i+'"><b lang="he">'+side.letter+'</b></span><span class="dreidel-tip" style="--face:'+i+'"></span><span class="dreidel-stem" style="--face:'+i+'"></span>').join('') +
      '<span class="dreidel-top"></span><span class="dreidel-stem-top"></span></span>';
  }
  function renderDreidel(m, state = {}) {
    const button = m.querySelector('.dreidel-spin');
    if (!button.firstElementChild) button.innerHTML = dreidelArt();
    applyColor(m, state.color);
    const result = sideIndex(state.result), side = sides[result];
    button.querySelector('.dreidel-object').style.transform = 'rotateX(-12deg) rotateY('+(18-result*90)+'deg)';
    button.setAttribute('aria-label', side.name + '. Spin dreidel');
    button.removeAttribute('aria-busy');
    m.querySelector('.dreidel-result').textContent = side.name;
  }
  function setupDreidel(m) {
    const button = m.querySelector('.dreidel-spin');
    const popup = m.querySelector('.dreidel-result-popup');
    let result = 0, spin = null, zoom = null, color = 'blue';
    renderDreidel(m);
    const body = button.querySelector('.dreidel-object');
    const syncDrawer = setupColorDrawer(m, key => {color = colorKey(key);applyColor(m,color);syncDrawer(color);});
    syncDrawer(color);
    function dismissResult() {
      zoom?.cancel();zoom = null;
      popup.hidden = true;
      m.classList.remove('is-dreidel-result');
      body.style.transform = 'rotateX(-12deg) rotateY('+(18-result*90)+'deg)';
    }
    function settle(showResult = false) {
      spin?.cancel();
      spin = null;
      m.classList.remove('is-dreidel-spinning');
      renderDreidel(m, {result, color});
      if (showResult) {
        zoom?.cancel();
        const from = body.style.transform;
        const to = 'translateY(-35%) rotateX(-2deg) rotateY('+(2-result*90)+'deg) scale(1.25)';
        body.style.transform = to;
        m.classList.add('is-dreidel-result');
        popup.hidden = false;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          zoom = body.animate([{transform:from},{transform:to}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
        }
      } else dismissResult();
    }
    function startSpin() {
      if (spin) return;
      dismissResult();
      const previous = result;
      result = crypto.getRandomValues(new Uint32Array(1))[0] % 4;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        settle(true);
      } else {
        button.setAttribute('aria-busy', 'true');
        m.classList.add('is-dreidel-spinning');
        m.querySelector('.dreidel-result').textContent = 'Spinning…';
        const from = 18 - previous * 90;
        const to = from + 1800 + ((previous - result + 4) % 4) * 90;
        spin = body.animate([
          {transform:'rotateX(-12deg) rotateY('+from+'deg) rotateZ(0deg)'},
          {transform:'rotateX(-8deg) rotateY('+(from+(to-from)*.72)+'deg) rotateZ(-4deg)', offset:.46},
          {transform:'rotateX(-16deg) rotateY('+(from+(to-from)*.96)+'deg) rotateZ(3deg)', offset:.8},
          {transform:'rotateX(-12deg) rotateY('+to+'deg) rotateZ(0deg)'}
        ], {duration:2400, easing:'cubic-bezier(.18,.65,.28,1)'});
        spin.onfinish = () => settle(true);
      }
      notifyBoardChanged('dreidel-spin');
    }
    button.addEventListener('click', event => {event.stopPropagation();startSpin();});
    popup.querySelector('.dreidel-spin-again').addEventListener('click', event => {event.stopPropagation();startSpin();});
    popup.querySelector('.dreidel-result-close').addEventListener('click', event => {event.stopPropagation();dismissResult();button.focus({preventScroll:true});});
    const outside = event => {if (!popup.contains(event.target)&&!button.contains(event.target)) dismissResult();};
    const escape = event => {if (event.key === 'Escape'&&!popup.hidden) {event.stopPropagation();dismissResult();button.focus({preventScroll:true});}};
    m.addEventListener('click', event => {if (!popup.contains(event.target)) dismissResult();});
    m.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    m._boardGetState = () => ({result, color});
    m._boardSetState = state => {result = sideIndex(state?.result);color = colorKey(state?.color);syncDrawer(color);settle();};
    const deactivate = m._deactivate, cleanup = m._cleanup;
    m._deactivate = () => {settle(); deactivate?.();};
    m._cleanup = () => {settle();document.removeEventListener('pointerdown',outside);cleanup?.();};
  }
  function menorahArt() {
    const id = 'hanukkah-art-' + (++artId);
    const positions = [45,94,143,192,240,288,337,386,435];
    const wax = [
      ['#a42123','#e85039','#ffb28b'], ['#bb650c','#f5a125','#ffe293'],
      ['#145573','#318eb0','#9cdbec'], ['#27645c','#579e87','#b9e1c4'],
      ['#c7ac6c','#f5e3ac','#fffbee'], ['#bb650c','#f5a125','#ffe293'],
      ['#a42123','#e85039','#ffb28b'], ['#195c64','#368d96','#a4d9d6'],
      ['#a42123','#e85039','#ffb28b']
    ];
    // Every branch rises continuously from the central stem to its candle cup.
    const arms = [0,1,2,3].map(i => {
      const x = positions[i], join = 440-i*27;
      return '<path d="M240 '+join+' C'+(210-i*8)+' '+(join-48)+' '+x+' '+(join-43)+' '+x+' 249"/>' +
        '<path d="M240 '+join+' C'+(270+i*8)+' '+(join-48)+' '+(480-x)+' '+(join-43)+' '+(480-x)+' 249"/>';
    }).join('');
    const gradients = wax.map((color,i) =>
      '<linearGradient id="'+id+'-wax-'+i+'"><stop stop-color="'+color[0]+'"/><stop offset=".28" stop-color="'+color[1]+'"/><stop offset=".48" stop-color="'+color[2]+'"/><stop offset=".75" stop-color="'+color[1]+'"/><stop offset="1" stop-color="'+color[0]+'"/></linearGradient>'
    ).join('');
    const candles = positions.map((x, i) => {
      const y = i === 4 ? 77 : 121, length = 218-y;
      const name = i === 4 ? 'Shamash' : 'Candle '+(i < 4 ? i+1 : i);
      const spiral = 'M-8 0 C-16 6-14 13-9 19 C-15 25-15 33-9 39 C-15 45-15 53-9 59 C-15 65-15 73-9 79 C-14 86-12 92-8 97 L8 97 C16 91 14 84 9 79 C15 73 15 65 9 59 C15 53 15 45 9 39 C15 33 15 25 9 19 C14 12 14 5 8 0Z';
      const waxBody = i === 4
        ? '<rect x="-11" y="0" width="22" height="'+length+'" rx="8" fill="url(#'+id+'-wax-'+i+')"/><path d="M-5 9v'+(length-18)+'" stroke="#fff8df" opacity=".6" stroke-width="2" stroke-linecap="round"/>'
        : '<path d="'+spiral+'" fill="url(#'+id+'-wax-'+i+')"/>' +
          Array.from({length:5},(_,j) => '<path d="M-8 '+(j*20+4)+' C-12 '+(j*20+14)+' 9 '+(j*20+11)+' 9 '+(j*20+20)+'" fill="none" stroke="'+wax[i][0]+'" stroke-opacity=".5" stroke-width="3"/><path d="M-5 '+(j*20+3)+'q-7 7-2 12" fill="none" stroke="'+wax[i][2]+'" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>').join('');
      return '<g class="menorah-candle" data-candle="'+i+'" role="button" tabindex="0" aria-label="Light '+name+'" aria-pressed="false" style="--flicker-delay:-'+(i*.23)+'s">' +
        '<title>'+name+'</title><rect class="menorah-hit" x="'+(x-22)+'" y="'+(y-57)+'" width="44" height="'+(length+81)+'" rx="18"/>' +
        '<g class="menorah-flame" transform="translate('+x+' '+(y-5)+')"><ellipse class="menorah-glow" cy="-23" rx="24" ry="34" fill="#ffc65d" opacity=".12"/>' +
        '<g class="menorah-flame-dance"><path d="M0-51C-4-36-19-29-16-15C-13 4 13 4 16-15C19-29 4-38 0-51Z" fill="#ffcc32"/><path d="M0-41C-4-29-13-24-10-12C-7 1 9 0 11-13C12-24 3-30 0-41Z" fill="#f88716"/><path d="M0-30C-2-20-8-14-6-7C-4 2 5 2 7-7C9-15 3-21 0-30Z" fill="#ffe36d"/><path d="M0-17C-2-11-5-6-3-2Q0 3 4-2C5-7 2-11 0-17Z" fill="#fff9d9"/></g></g>' +
        '<g transform="translate('+x+' '+y+')"><path d="M0 3v-8" stroke="#655037" stroke-width="2.7" stroke-linecap="round"/>'+waxBody+'</g>' +
        '<g fill="url(#'+id+'-gold)" stroke="#b77b1b" stroke-width="1.2"><path d="M'+(x-18)+' 219h36l-4 13q-14 10-28 0Z"/><rect x="'+(x-20)+'" y="216" width="40" height="5" rx="2.5"/><rect x="'+(x-12)+'" y="239" width="24" height="7" rx="3"/><rect x="'+(x-14)+'" y="248" width="28" height="5" rx="2"/><rect x="'+(x-12)+'" y="255" width="24" height="5" rx="2"/></g>' +
        '</g>';
    }).join('');
    return '<svg class="menorah-art" viewBox="0 0 480 535" xmlns="http://www.w3.org/2000/svg" aria-label="Menorah with eight candles and a taller shamash">' +
      '<defs><linearGradient id="'+id+'-gold"><stop stop-color="#a76113"/><stop offset=".18" stop-color="#eaa327"/><stop offset=".38" stop-color="#ffe89b"/><stop offset=".52" stop-color="#fff2b6"/><stop offset=".68" stop-color="#f4bb3d"/><stop offset="1" stop-color="#b67515"/></linearGradient>' +
      '<linearGradient id="'+id+'-base" x2="0" y2="1"><stop stop-color="#ffe4a0"/><stop offset=".4" stop-color="#edb53d"/><stop offset=".75" stop-color="#d08b17"/><stop offset="1" stop-color="#a36213"/></linearGradient>'+gradients+'</defs>' +
      '<ellipse cx="240" cy="517" rx="121" ry="8" fill="#573c18" opacity=".10"/>' +
      '<g fill="none" stroke="#af7219" stroke-width="17" stroke-linecap="round">'+arms+'</g>' +
      '<g fill="none" stroke="url(#'+id+'-gold)" stroke-width="13" stroke-linecap="round">'+arms+'</g>' +
      '<path d="M181 443C166 436 179 419 196 427L240 449L284 427C301 419 314 436 299 443" fill="none" stroke="#b97c1c" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M181 441C170 431 182 423 196 430L240 452L284 430C298 423 310 431 299 441" fill="none" stroke="url(#'+id+'-gold)" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M232 242h16v210h-16Z" fill="url(#'+id+'-gold)" stroke="#b97c1c" stroke-width="1"/>' +
      '<g fill="url(#'+id+'-gold)" stroke="#ac7019" stroke-width="1.2"><ellipse cx="240" cy="453" rx="23" ry="8"/><rect x="213" y="456" width="54" height="8" rx="4"/><ellipse cx="240" cy="466" rx="31" ry="7"/></g>' +
      '<path d="M205 473Q240 463 275 473L311 502H169Z" fill="url(#'+id+'-base)" stroke="#a76814" stroke-width="2"/>' +
      '<path d="M175 496Q193 473 209 483C227 494 193 503 191 491C191 484 207 484 211 492M305 496Q287 473 271 483C253 494 287 503 289 491C289 484 273 484 269 492M228 497Q240 473 252 497M235 498l5-13 5 13" fill="none" stroke="#a86a16" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M161 501h158l19 9H142Z" fill="url(#'+id+'-gold)" stroke="#bd841b" stroke-width="2"/><rect x="138" y="509" width="204" height="7" rx="3" fill="#8f5814"/>' +
      candles + '</svg>';
  }
  function renderCandles(m, state = {}) {
    const lit = candlesFrom(state);
    m.querySelectorAll('[data-candle]').forEach((candle, i) => {
      const name = i === 4 ? 'Shamash' : 'Candle ' + (i < 4 ? i+1 : i);
      candle.classList.toggle('is-lit', lit[i]);
      candle.setAttribute('aria-pressed', String(lit[i]));
      candle.setAttribute('aria-label', (lit[i] ? 'Extinguish ' : 'Light ') + name);
    });
  }
  function renderMenorah(m, state = {}) {
    m.querySelector('.menorah-stage').innerHTML = menorahArt();
    renderCandles(m, state);
  }
  function setupMenorah(m) {
    let candles = candlesFrom();
    renderMenorah(m);
    function toggle(candle) {
      const index = Number(candle.dataset.candle);
      candles[index] = !candles[index];
      renderCandles(m, {candles});
      notifyBoardChanged('menorah-candle');
    }
    m.querySelectorAll('[data-candle]').forEach(candle => {
      candle.addEventListener('pointerdown', event => event.stopPropagation());
      candle.addEventListener('click', event => {event.stopPropagation(); toggle(candle);});
      candle.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation(); toggle(candle);
        }
      });
    });
    m._boardGetState = () => ({candles:[...candles]});
    m._boardSetState = state => {candles = candlesFrom(state); renderCandles(m, {candles});};
  }
  function setup(m) {
    if (m.dataset.type === 'dreidel') setupDreidel(m);
    else setupMenorah(m);
  }
  function preview(m, state) {
    if (state.type === 'dreidel') renderDreidel(m, state.special);
    else renderMenorah(m, state.special);
    m.querySelector('.hanukkah-heading').classList.toggle('tile-heading-hidden',state.dataset?.tileHeadingHidden !== 'false');
    m.classList.add('hanukkah-static-preview');
  }
  window.TeacherTilesHanukkah = Object.freeze({types, setup, preview});
})();

;
(()=>{'use strict';
function setup(m){
  const button=m.querySelector('.coinflip-coin'),label=m.querySelector('.coinflip-result');
  button.innerHTML='<span class="coinflip-body" aria-hidden="true"><span class="coinflip-face coinflip-heads"><svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg></span><span class="coinflip-face coinflip-tails"><img src="assets/stickers/default/tiles.png" alt=""></span></span>';
  const body=button.querySelector('.coinflip-body');
  let result='heads',animation=null,running=false;
  function render(){button.dataset.side=result;body.style.transform=`rotateY(${result==='tails'?180:0}deg)`;label.textContent=result==='heads'?'Heads':'Tails';button.setAttribute('aria-label',`${label.textContent}. Flip coin`)}
  function flip(){
    if(running)return;
    const start=result==='tails'?180:0;
    result=(crypto.getRandomValues(new Uint32Array(1))[0]&1)?'tails':'heads';
    notifyBoardChanged('coin-flip');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){render();return}
    running=true;button.setAttribute('aria-busy','true');label.textContent='Flipping…';
    const end=1080+(result==='tails'?180:0);
    animation=body.animate([{transform:`translateY(0) rotateY(${start}deg)`},{transform:`translateY(-24px) rotateY(${start+(end-start)*.45}deg)`,offset:.45},{transform:`translateY(0) rotateY(${end}deg)`}],{duration:1050,easing:'cubic-bezier(.2,.65,.35,1)'});
    animation.onfinish=()=>{running=false;button.removeAttribute('aria-busy');render()};
  }
  button.addEventListener('click',flip);
  m._boardGetState=()=>({result});m._boardSetState=state=>{animation?.cancel();running=false;button.removeAttribute('aria-busy');result=state?.result==='tails'?'tails':'heads';render()};
  const cleanup=m._cleanup;m._cleanup=()=>{animation?.cancel();cleanup?.()};
  const deactivate=m._deactivate;
  m._deactivate=()=>{deactivate?.();animation?.cancel();running=false;button.removeAttribute('aria-busy');render()};render();
}
window.TeacherTilesCoinFlip=Object.freeze({setup});})();

;
(()=>{'use strict';
 const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.34l-5.63 2.96 1.08-6.27L2.9 9.6l6.3-.9L12 3Z"/></svg>';
 function updateFavorite(button,name,active){
   button.setAttribute('aria-pressed',String(active));
   button.setAttribute('aria-label',(active?'Unfavorite ':'Favorite ')+name);
   button.title=active?'Remove from Favorites':'Add to Favorites';
 }
 function favoriteButton(name,active,onToggle){
   const button=document.createElement('button');button.type='button';button.className='cosmetic-favorite';button.innerHTML=star;
   updateFavorite(button,name,active);button.addEventListener('click',event=>{event.stopPropagation();onToggle()});return button;
 }
 window.TeacherTilesCollectionControls=Object.freeze({favoriteButton,updateFavorite});
})();

;
(()=>{'use strict';
function create({panel,catalog,packs,owned,active,apply,unlock}){
  panel.replaceChildren();
  const palettes={
    default:'dark',color:'blue red green purple yellow',pixel:'red green blue purple yellow',
    soft:'purple pink green blue neutral',fluid:'orange pink blue green purple',toon:'pink blue green purple yellow',
    pickaxe:'neutral yellow red green blue',gauntlet:'neutral yellow orange purple dark',
    halloween:'neutral green neutral orange dark purple',leaf:'orange red yellow green neutral',
    'candy-corn':'orange neutral purple green',veggie:'yellow orange neutral',christmas:'red red green'
  };
  const groups=packs.map(pack=>{
    const product=pack.productId;
    const slug=product?product.replace(/^cursor-|-pack$/g,''):'default';
    const source=product?document.querySelector('[data-shop-product="'+CSS.escape(product)+'"] .shop-product__preview'):null;
    const images=source?[...source.querySelectorAll('img')]:[];
    const group={slug,name:pack.name,holiday:pack.holiday,source,images};
    const colors=palettes[slug]?.split(' ');
    group.items=catalog.filter(cursor=>cursor.productId===product).map((cursor,index)=>{
      const {id,name:label}=cursor;
      const display=images.find(img=>[id+'-normal-preview.png',id+'-preview.png',id+'-normal.png'].includes(img.src.split('/').pop().split('?')[0]));
      const src=slug==='color'?'assets/cursors/display/'+id+'-normal.svg?v='+cursor.assetVersion:
        display?.getAttribute('src')||'assets/cursors/'+id+'-normal.png?v='+(cursor.assetVersion||'20260927-packs');
      const color=colors?.[index]||'neutral';
      const text=[pack.name,label,id,color,pack.holiday,cursor.description].join(' ').toLowerCase();
      return {group,id,label,product,src,color,text,title:label,cursor};
    });
    return group;
  }).filter(group=>group.items.length);

  function art(item){
    const box=document.createElement('span'),img=new Image();
    box.className='th-art cursor-art';box.style.setProperty('--ink',item.cursor.color);
    img.alt='';img.src=item.src;img.draggable=false;
    if(item.id.startsWith('pixel-'))img.className='is-pixel-art';
    box.append(img);
    return box;
  }
  function packCover(item){
    const {source,images}=item.group;
    if(!source||!images.length)return art(item);
    // Preserve the shop composition, scaled to the width of the card.
    const holder=document.createElement('span'),copy=source.cloneNode(false);
    holder.className='cursor-pack-preview';holder.setAttribute('aria-hidden','true');
    copy.removeAttribute('id');copy.classList.add('cursor-shop-preview');
    for(const image of images){
      const img=image.cloneNode(false);img.removeAttribute('id');img.alt='';img.draggable=false;
      copy.append(img);
    }
    holder.append(copy);return holder;
  }
  function showPreview(board,item){
    board.replaceChildren(art(item));
  }
  return window.createCollectionPicker({
    panel,groups,active,apply,art,packCover,showPreview,
    type:'cursor',name:'Cursor',page:'cursors',defaultId:'default',defaultLabel:'Default Cursor',
    favoriteKey:'teacherTilesCursorFavorites',owns:owned,crown:markSubscriptionAccess,
    requestAccess:button=>unlock(button.dataset.entitlement)
  });
}
window.TeacherTilesCursorPicker=Object.freeze({create});
})();

;
(()=>{'use strict';
const presets=[['Line Leader','🚶'],['Door Holder','🚪'],['Light Monitor','💡'],['Paper Passer','📄'],['Librarian','📚'],['Plant Caretaker','🌱'],['Board Cleaner','🧽'],['Technology Helper','💻'],['Supply Manager','✏️'],['Calendar Helper','📅'],['Weather Reporter','🌤️'],['Class Messenger','✉️'],['Recycling Helper','♻️'],['Cleanup Captain','🧹'],['Lunch Helper','🍎'],['Attendance Helper','📋'],['Kindness Ambassador','💛'],['Pet Caretaker','🐠']];
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
const btn=(text,fn)=>{const b=el('button','',text);b.type='button';b.onclick=fn;return b;};
function setup(m){
 let jobs=[],classId='',assignments={},selected='',dragged='',editor=null,allowMultiple=false;
 const grid=m.querySelector('.jobs-grid'),intro=m.querySelector('.jobs-intro'),label=m.querySelector('.jobs-class');
 const add=m.querySelector('.jobs-add');add.classList.add('jobs-add-card');
 const roster=()=>readClassRosters().find(c=>c.id===classId);
 const names=()=>[...new Set(roster()?.students||[])];
 const save=()=>notifyBoardChanged('classroom-jobs');
 function reconcile(){if(!roster())return;const next=Object.assign(Object.create(null),assignments[classId]||{});for(const name of Object.keys(next))if(!jobs.some(j=>j.id===next[name]))delete next[name];if(!allowMultiple){const used=new Set();for(const name of names()){const id=next[name];if(!id)continue;if(used.has(id))delete next[name];else used.add(id);}}assignments[classId]=next;}
 function move(name,id){if(!names().includes(name)||!jobs.some(j=>j.id===id))return;const current=assignments[classId]||(assignments[classId]={});if(!allowMultiple){const previous=current[name];for(const other of names())if(other!==name&&current[other]===id){if(previous&&previous!==id)current[other]=previous;else delete current[other];}}current[name]=id;selected='';render();save();}
 function render(){reconcile();const r=roster();intro.hidden=!!r;label.textContent=r?r.name:'No class selected';grid.replaceChildren();m.querySelectorAll('[data-jobs-action]').forEach(b=>b.disabled=!r||!names().length||!jobs.length);if(!r){grid.append(add);return;}
 for(const job of jobs){const card=el('section','jobs-card');card.dataset.job=job.id;const head=el('div','jobs-card-head'),art=el('span','jobs-art');if(job.image){const img=el('img');img.src=job.image;img.alt='';art.append(img);}else art.textContent=job.icon||'⭐';const target=btn(job.title,()=>{if(selected)move(selected,job.id);});target.className='jobs-target';target.title='Select a student, then click a job to move them';const edit=btn('⋯',()=>editJob(job));edit.className='jobs-edit';edit.setAttribute('aria-label','Edit '+job.title);head.append(art,target,edit);card.append(head);const remove=btn('×',()=>{jobs=jobs.filter(j=>j.id!==job.id);selected='';render();save();});remove.className='jobs-delete';remove.setAttribute('aria-label','Delete '+job.title);card.append(remove);
 const students=names().filter(n=>assignments[classId]?.[n]===job.id),assigned=el('div','jobs-assigned');card.append(assigned);for(const name of students){const chip=btn(name,()=>{selected=selected===name?'':name;render();});chip.className='jobs-student';chip.draggable=true;chip.setAttribute('aria-pressed',String(selected===name));chip.ondragstart=e=>{dragged=name;e.dataTransfer.setData('text/plain',name);e.dataTransfer.effectAllowed='move';e.stopPropagation();};chip.ondragend=()=>{dragged='';grid.querySelectorAll('.is-drop-target').forEach(c=>c.classList.remove('is-drop-target'));};assigned.append(chip);}if(!students.length)assigned.append(el('span','jobs-vacancy','No student assigned'));
 const select=el('select','jobs-student-select');select.setAttribute('aria-label','Assign a student to '+job.title);select.append(new Option('Assign student…',''));for(const name of names()){if(students.includes(name))continue;const current=jobs.find(j=>j.id===assignments[classId]?.[name]);select.append(new Option(name+(current?' · '+current.title:''),name));}select.disabled=select.options.length===1;select.onchange=()=>{if(select.value)move(select.value,job.id);};select.addEventListener('pointerdown',e=>e.stopPropagation());card.append(select);
 card.ondragover=e=>{if(!dragged)return;e.preventDefault();e.stopPropagation();card.classList.add('is-drop-target');e.dataTransfer.dropEffect='move';};card.ondragleave=e=>{if(!card.contains(e.relatedTarget))card.classList.remove('is-drop-target');};card.ondrop=e=>{if(!dragged)return;e.preventDefault();e.stopPropagation();move(dragged,job.id);dragged='';};grid.append(card);}
 grid.append(add);
 }
 function rotate(shuffle){if(!roster()||!jobs.length)return;const list=names();if(shuffle){for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}assignments[classId]={};(allowMultiple?list:list.slice(0,jobs.length)).forEach((n,i)=>assignments[classId][n]=jobs[i%jobs.length].id);}else for(const n of list){const i=jobs.findIndex(j=>j.id===assignments[classId][n]);if(i>=0)assignments[classId][n]=jobs[(i+1)%jobs.length].id;}selected='';render();save();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)grid.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240});}
 function editJob(job){if(editor)return;editor=el('dialog','jobs-editor');const d=editor,form=el('form'),title=el('input'),file=el('input'),notice=el('p'),heading=el('h2','',job?'Edit job':'Create a job');let image=job?.image||'',processing=false;title.value=job?.title||'';title.maxLength=60;title.required=true;file.type='file';file.accept='image/png,image/jpeg,image/webp';const tl=el('label','','Job title'),il=el('label','','Job image');tl.append(title);il.append(file);const preview=el('img','jobs-image-preview');preview.hidden=!image;preview.src=image;const submit=btn('Save job',()=>{});submit.type='submit';file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>8*1024*1024){notice.textContent='Choose an image under 8 MB.';return;}processing=true;submit.disabled=true;try{const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas'),scale=Math.min(1,192/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();image=canvas.toDataURL('image/webp',.8);preview.src=image;preview.hidden=false;notice.textContent='';}catch{notice.textContent='That image could not be opened.';}finally{processing=false;submit.disabled=false;}};
 const actions=el('div','jobs-editor-actions');actions.append(btn('Cancel',()=>d.close()),submit);form.append(heading,tl,il,preview,btn('Remove image',()=>{image='';preview.hidden=true;file.value='';}),notice,actions);if(job){const remove=btn('Delete job',()=>{jobs=jobs.filter(j=>j.id!==job.id);render();save();d.close();});form.append(remove);}form.onsubmit=e=>{e.preventDefault();if(processing)return;const value=title.value.trim();if(!value){notice.textContent='Enter a job title.';return;}if(job){job.title=value;job.image=image;}else jobs.push({id:crypto.randomUUID(),title:value,icon:'⭐',image});render();save();d.close();};d.append(form);document.body.append(d);d.onclose=()=>{d.remove();editor=null;};d.showModal();title.focus();}
 const picker=el('div','jobs-picker');picker.hidden=true;picker.setAttribute('aria-label','Add classroom job');
 picker.append(el('strong','jobs-picker-title','Choose a classroom job'));const options=el('div','jobs-preset-grid');
 presets.forEach(([title,icon],i)=>{const choice=btn('',()=>{jobs.push({id:crypto.randomUUID(),title,icon,image:''});picker.hidden=true;add.setAttribute('aria-expanded','false');render();save();});choice.append(el('span','',icon),el('span','',title));options.append(choice);});picker.append(options,btn('+ Create your own',()=>{picker.hidden=true;editJob();}));m.append(picker);
 const closeControls=()=>{if(m.contains(document.activeElement)&&document.activeElement.matches('button'))document.activeElement.blur();picker.hidden=true;intro.hidden=!!roster();selected='';grid.querySelectorAll('[aria-pressed=true]').forEach(c=>c.setAttribute('aria-pressed','false'));add.setAttribute('aria-expanded','false');};m.addEventListener('pointerleave',closeControls);
 const detach=attachClassRosterLoader(m.querySelector('.jobs-loader'),(_,c)=>{classId=c.id;selected='';render();save();});
 m.querySelector('.jobs-change').onclick=()=>{intro.hidden=!intro.hidden;};add.onclick=()=>{picker.hidden=!picker.hidden;add.setAttribute('aria-expanded',String(!picker.hidden));};m.querySelector('.jobs-shuffle').onclick=()=>rotate(true);m.querySelector('.jobs-shift').onclick=()=>rotate(false);
 m.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});m.querySelector('.jobs-grid').addEventListener('pointerdown',e=>e.stopPropagation());
 for(const [selector,key,values] of [['.tile-bg','bg',['white','cream','blue','pink','green','lavender','charcoal']],['.tile-font','font',FONT_OPTIONS],['.tile-text','text',['dark','soft','blue','rose','white','cream']]])m.querySelector(selector).onclick=()=>cycleData(m,key,values);
 const settings=createStandardTileSettingsPanel(m,'classroomjobs');
 const multiRow=el('div','tile-settings-switch-row jobs-multiple-setting'),multiLabel=el('span','','Allow multiple students per job'),multiToggle=btn('',()=>{allowMultiple=!allowMultiple;syncMultiple();render();save();});
 multiToggle.className='tile-settings-switch';multiToggle.setAttribute('role','switch');multiToggle.setAttribute('aria-label','Allow multiple students per job');multiToggle.append(el('i'));multiRow.append(multiLabel,multiToggle);settings.append(multiRow);
 function syncMultiple(){multiToggle.setAttribute('aria-checked',String(allowMultiple));}syncMultiple();
 m._boardGetState=()=>JSON.parse(JSON.stringify({version:1,classId,jobs,assignments,allowMultiple}));
 m._boardSetState=s=>{allowMultiple=s?.allowMultiple===true;syncMultiple();if(Array.isArray(s?.jobs)){const seen=new Set();jobs=s.jobs.filter(j=>j&&typeof j.id==='string'&&!seen.has(j.id)&&seen.add(j.id)).slice(0,100).map(j=>({id:j.id,title:String(j.title||'Job').slice(0,60),icon:String(j.icon||'⭐').slice(0,12),image:/^data:image\/(png|jpeg|webp);base64,/.test(j.image||'')?j.image:''}));}classId=String(s?.classId||'');assignments=s?.assignments&&typeof s.assignments==='object'?JSON.parse(JSON.stringify(s.assignments)):{};selected='';render();};
 const onClasses=()=>{const before=JSON.stringify(assignments);render();if(before!==JSON.stringify(assignments))save();};window.addEventListener('teachertiles:classeschange',onClasses);const prior=m._cleanup;m._cleanup=()=>{detach();editor?.close();window.removeEventListener('teachertiles:classeschange',onClasses);prior?.();};const deactivate=m._deactivate;m._deactivate=()=>{editor?.close();deactivate?.();};render();
}
window.TeacherTilesClassroomJobs={setup};})();

;
(()=>{'use strict';
  function setup(m){
    const eggs=m.dataset.type==='egghatching',kind=eggs?'eggHatching':'flowerPots';
    const intro=m.querySelector('.growth-import'),panel=m.querySelector('.growth-dashboard'),grid=m.querySelector('.growth-grid');
    let goalInput=m.querySelector('.growth-goal');
    const header=m.querySelector('.growth-header'),heading=m.querySelector('.growth-heading'),classLabel=m.querySelector('.growth-class');
    m.insertBefore(header,heading);header.prepend(heading);heading.after(classLabel);
    let activeClassId='',goal=5,showAll=true;const completed=new Set();
    const roster=()=>readPbisClassRosters().find(r=>r.id===activeClassId);
    const goalValue=()=>goal;
    const art=(step,done)=>{
      if(eggs)return `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="116" rx="31" ry="6" fill="#9a765219"/>${done?'<text x="60" y="94" text-anchor="middle" font-size="62">😊</text><path d="M26 97 37 104 46 97 58 106 71 99 82 106 94 98Q88 125 60 121Q32 123 26 97" fill="#f3dfb4" stroke="#c8aa7b" stroke-width="2"/>':`<path d="M60 13C35 13 19 65 23 88C28 126 95 126 98 88C101 63 84 13 60 13Z" fill="#f6e8c9" stroke="#cbb68e" stroke-width="2"/><ellipse cx="46" cy="44" rx="10" ry="18" fill="#fff8e8" transform="rotate(22 46 44)"/><g fill="#c9ac7a" opacity=".42"><circle cx="74" cy="49" r="3"/><circle cx="37" cy="84" r="2.5"/><circle cx="83" cy="85" r="4"/></g>${step?`<path d="M60 18 52 40 66 49 49 62${step>1?' 65 75 48 90':''}${step>2?' 63 104 58 120':''}M49 62 34 57${step>3?'M65 75 86 70':''}" fill="none" stroke="#977b51" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`:''}`}</svg>`;
      const h=done?58:12+step/goalValue()*43,y=92-h;
      return `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="117" rx="35" ry="6" fill="#9a765219"/><path d="M60 94V${y}" stroke="#568c65" stroke-width="5" stroke-linecap="round"/><path d="M59 ${y+22}Q28 ${y+7} 39 ${y+29}Q50 ${y+38} 59 ${y+31}M62 ${y+13}Q91 ${y-1} 81 ${y+21}Q70 ${y+28} 62 ${y+23}" fill="#77ad78"/>${done?`<g fill="#ed9aaf">${[0,60,120,180,240,300].map(a=>`<ellipse cx="60" cy="${y-13}" rx="9" ry="15" transform="rotate(${a} 60 ${y})"/>`).join('')}<circle cx="60" cy="${y}" r="10" fill="#f3ce68"/></g>`:`<ellipse cx="60" cy="${y}" rx="6" ry="9" fill="#90bd7d"/>`}<path d="M31 88H89L81 116H39Z" fill="#c98767"/><rect x="26" y="82" width="68" height="12" rx="4" fill="#e3a889"/><path d="M44 97v12" stroke="#e8b89b" stroke-width="4" stroke-linecap="round"/></svg>`;
    };
    function render(){
      const r=roster(),focus=document.activeElement?.dataset.student;
      intro.hidden=Boolean(r);panel.hidden=!r;header.classList.toggle('has-class',Boolean(r));classLabel.hidden=!r;if(!r){grid.replaceChildren();return;}
      const names=new Set(r.students);for(const card of [...grid.children])if(!names.has(card.dataset.student))card.remove();
      m.querySelector('.growth-class').textContent=r.name;
      const progress=normalizePunchcardProgress(r[kind],r.students);
      if(!r.students.length){const empty=document.createElement('p');empty.textContent='Add students to this class to begin.';grid.append(empty)}
      for(const name of r.students){const key=starChartStudentKey(name),step=Math.min(goalValue()-1,progress.studentProgress[key]||0),done=completed.has(key),card=[...grid.children].find(c=>c.dataset.student===name)||document.createElement('button');card.type='button';card.classList.add('growth-student');card.classList.toggle('is-complete',done);card.dataset.student=name;card.setAttribute('aria-label',`${name}: ${done?'Point earned':step+' of '+goalValue()+' clicks'}, ${progress.studentPoints[key]||0} PBIS points. ${eggs?'Crack egg':'Water flower'}.`);
        const signature=goalValue()+':'+step+':'+done+':'+(progress.studentPoints[key]||0);if(card.dataset.signature===signature)continue;card.dataset.signature=signature;card.replaceChildren();
        const visual=document.createElement('span');visual.className='growth-art';visual.innerHTML=art(step,done);const label=document.createElement('strong');label.textContent=name;
        const total=progress.studentPoints[key]||0,badge=document.createElement('span');badge.className='growth-win-count';badge.textContent=String(total);badge.dataset.digits=String(total).length;badge.title=`${total} total ${total===1?'win':'wins'}`;badge.setAttribute('aria-hidden','true');
        card.append(visual,label,badge);card.onclick=()=>advance(name);if(!card.isConnected)grid.append(card);if(focus===name)card.focus({preventScroll:true});
      }
      fit();
    }
    function advance(name){const r=roster();if(!r||!r.students.includes(name))return;const progress=normalizePunchcardProgress(r[kind],r.students),key=starChartStudentKey(name);if(completed.has(key)){completed.delete(key);render();return;}const next=Math.min(goalValue()-1,progress.studentProgress[key]||0)+1;if(next>=goalValue()){progress.studentProgress[key]=0;progress.studentPoints[key]=(progress.studentPoints[key]||0)+1;completed.add(key)}else progress.studentProgress[key]=next;writeClassGrowth(r.id,kind,progress);burst(name);}
    function fit(){
      grid.classList.toggle('show-all',showAll);if(!showAll)return;
      const n=grid.children.length;if(!n)return;let cols=1,best=0;
      for(let c=1;c<=n;c++){const scale=Math.min((grid.clientWidth-8*(c-1))/c/100,(grid.clientHeight-8*(Math.ceil(n/c)-1))/Math.ceil(n/c)/120);if(scale>best){best=scale;cols=c;}}
      // Fit artwork first; preserve readable names and scroll only for unusually large rosters.
      const fits=best>=.6;
      grid.style.setProperty('--growth-cols',fits?cols:Math.max(1,Math.floor(grid.clientWidth/115)));
      grid.classList.toggle('needs-scroll',!fits);
      grid.style.setProperty('--growth-scale',Math.max(.6,Math.min(document.fullscreenElement===m?2.6:1.6,best)));
    }
    function burst(name){const card=[...grid.children].find(c=>c.dataset.student===name),art=card?.querySelector('.growth-art');if(!art)return;
      for(let i=0;i<10;i++){const p=document.createElement('i');p.className='growth-particle '+(eggs?'shell':'water');p.style.setProperty('--dx',(Math.random()*70-35)+'px');p.style.setProperty('--dy',(20+Math.random()*40)+'px');p.style.setProperty('--turn',(Math.random()*240-120)+'deg');p.style.animationDelay=i*15+'ms';art.append(p);p.addEventListener('animationend',()=>p.remove(),{once:true});}
    }
    const observer=new ResizeObserver(fit);observer.observe(grid);
    m.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    const selectClass=id=>{activeClassId=String(id||'');completed.clear();render()};
    const detach=attachClassRosterLoader(m.querySelector('.growth-loader'),(_,r)=>{selectClass(r.id);notifyBoardChanged('growth-class')});
    const reset=document.createElement('button');reset.type='button';reset.className='growth-reset';reset.textContent='Reset progress';
    reset.title=eggs?'Start current eggs over; keep earned PBIS points':'Start current flowers over; keep earned PBIS points';
    m.querySelector('.growth-header').insertBefore(reset,m.querySelector('.growth-change'));
    movePbisClassActionsToFooter(m);
    reset.onclick=()=>{const r=roster();if(!r)return;const progress=normalizePunchcardProgress(r[kind],r.students);for(const key of Object.keys(progress.studentProgress))progress.studentProgress[key]=0;completed.clear();writeClassGrowth(r.id,kind,progress);window.dispatchEvent(new CustomEvent('teachertiles:growthreset',{detail:{classId:r.id,kind}}));};
    const onReset=event=>{if(event.detail?.classId===activeClassId&&event.detail?.kind===kind){completed.clear();grid.querySelectorAll('.growth-particle').forEach(p=>p.remove());render();}};
    window.addEventListener('teachertiles:growthreset',onReset);
    m.querySelector('.growth-change').onclick=()=>{selectClass('');notifyBoardChanged('growth-class')};

    for(const [selector,key,values] of [['.tile-bg','bg',['white','cream','blue','pink','green','lavender','charcoal']],['.tile-font','font',FONT_OPTIONS],['.tile-text','text',['dark','soft','blue','rose','white','cream']]])m.querySelector(selector).onclick=()=>cycleData(m,key,values);
    const settings=m.querySelector('.tile-settings-panel')||createStandardTileSettingsPanel(m,m.dataset.type);
    settings.querySelector('strong').textContent=eggs?'Egg Hatching Settings':'Flower Pots Settings';
    if(!goalInput){const setting=document.createElement('label');setting.className='tile-setting growth-goal-setting';setting.innerHTML='<span>Clicks per Egg</span><input class="growth-goal" type="number" min="1" max="10" step="1" value="5">';settings.append(setting);goalInput=setting.querySelector('input');}
    goalInput.closest('label').classList.add('growth-goal-setting');
    goalInput.setAttribute('aria-label',eggs?'Clicks per Egg':'Waterings per Flower');
    goalInput.addEventListener('change',()=>{goal=Math.max(1,Math.min(10,Math.round(Number(goalInput.value)||5)));goalInput.value=goal;render();notifyBoardChanged('growth-goal')});
    const fitLabel=document.createElement('label');fitLabel.className='tile-setting growth-fit-setting';fitLabel.innerHTML='<span>Show All Students</span><input class="growth-show-all" type="checkbox" role="switch"><i aria-hidden="true"></i>';settings.append(fitLabel);const fitInput=fitLabel.querySelector('input');fitInput.checked=showAll;fitInput.onchange=()=>{showAll=fitInput.checked;fit();notifyBoardChanged('growth-layout')};
    window.addEventListener('teachertiles:classeschange',render);
    m._boardGetState=()=>({activeClassId,goal,showAll});m._boardSetState=s=>{showAll=s?.showAll!==false;fitInput.checked=showAll;goal=Math.max(1,Math.min(10,Math.round(Number(s?.goal)||5)));if(goalInput)goalInput.value=goal;selectClass(s?.activeClassId)};
    bindGeneratedTileSettings(m,m.querySelector('.tile-settings-toggle'),m.querySelector('.tile-settings-panel'));
    const prior=m._cleanup;m._cleanup=()=>{observer.disconnect();detach();window.removeEventListener('teachertiles:growthreset',onReset);window.removeEventListener('teachertiles:classeschange',render);prior?.()};render();
  }
  window.TeacherTilesGrowthRewards={setup};
})();

;
function setupSticky(m){if(['sticky-taped','sticky-pinned'].includes(m.dataset.tileSkin)){const fastener=document.createElement('span');fastener.className='sticky-fastener';fastener.setAttribute('aria-hidden','true');m.appendChild(fastener)}const ed=m.querySelector('.sticky-editor'),bar=m.querySelector('.sticky-toolbar'),size=m.querySelector('.sticky-font-size'),cycle=m.querySelector('.sticky-color-cycle'),font=m.querySelector('.sticky-font-cycle'),dot=cycle.querySelector('span'),colors=['yellow','pink','blue','green','lavender'],hex={yellow:'#fff2aa',pink:'#ffdbe5',blue:'#dbeeff',green:'#ddf4df',lavender:'#eadfff'};let i=Math.max(0,colors.indexOf(m.dataset.color));m.dataset.color=colors[i];dot.style.background=hex[colors[i]];bar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});bar.addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(!b)return;ed.focus();document.execCommand(b.dataset.command,false,null)});size.addEventListener('change',()=>{ed.focus();document.execCommand('fontSize',false,'7');ed.querySelectorAll('font[size="7"]').forEach(f=>{f.removeAttribute('size');f.style.fontSize=`${size.value}px`})});font.addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));cycle.addEventListener('click',()=>{i=m._appearanceChoice?.key==='color'&&colors.includes(m._appearanceChoice.value)?colors.indexOf(m._appearanceChoice.value):(i+1)%colors.length;m.dataset.color=colors[i];dot.style.background=hex[colors[i]]})}

;
(function(){
'use strict';
const types=new Set(['thankfulturkey','thanksgivingtimer','cookafeast']);
const pies={pumpkin:{name:'Pumpkin',color:'#de8136'},apple:{name:'Apple',color:'#e6b35f'},cherry:{name:'Cherry',color:'#b93745'},blueberry:{name:'Blueberry',color:'#625293'},pecan:{name:'Pecan',color:'#a96332'},lemon:{name:'Lemon',color:'#f4d76e'}};
const svg=body=>'<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+body+'</svg>';
const whippedCream='<g class="pie-whipped-cream"><path d="M79 105Q72 94 86 88Q82 76 96 77Q107 62 113 79Q129 81 121 95Q133 107 117 114Q106 128 95 117Q78 121 79 105Z" fill="#b6854c" opacity=".2" transform="translate(0 3)"/><path d="M79 105Q72 94 86 88Q82 76 96 77Q107 62 113 79Q129 81 121 95Q133 107 117 114Q106 128 95 117Q78 121 79 105Z" fill="#fff7e4"/><path d="M86 100Q105 112 116 94M92 88Q103 95 111 82M94 113Q109 118 119 105" fill="none" stroke="#e8d8b9" stroke-width="3" stroke-linecap="round"/></g>';
function pieArt(id='pumpkin',muted=false,layer='all'){
 const pie=pies[id]||pies.pumpkin;let topping='';
 if(['apple','cherry','blueberry'].includes(id)){
  for(let i=0;i<17;i++){const a=i*2.4,r=18+((i*19)%58);topping+=`<circle cx="${100+Math.cos(a)*r}" cy="${100+Math.sin(a)*r}" r="9" fill="${id==='apple'?'#f6d798':id==='cherry'?'#e15c60':'#9281c0'}"/>`;}
  for(let x=44;x<=156;x+=28){const dy=Math.sqrt(85*85-(x-100)**2);topping+=`<path d="M${x} ${100-dy}V${100+dy}M${100-dy} ${x}H${100+dy}" stroke="#efbe73" stroke-width="9"/>`;}
 }else if(id==='pecan'){
  for(let i=0;i<24;i++){const a=i*2.4,r=20+((i*17)%54);topping+=`<g transform="translate(${100+Math.cos(a)*r} ${100+Math.sin(a)*r}) rotate(${i*49})"><ellipse rx="6" ry="13" fill="#704124" stroke="#d3985f" stroke-width="2"/><path d="M0-9V9" stroke="#b67b47" stroke-width="2"/></g>`;}
 }
 let rim='';for(let i=0;i<36;i++){const a=i*Math.PI/18,x=100+86*Math.cos(a),y=100+86*Math.sin(a);rim+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="9" transform="rotate(${i*10} ${x} ${y})" fill="#e5af67" stroke="#c48b45" stroke-width="1.4"/>`;}
 const filling=`<circle cx="100" cy="100" r="84" fill="${muted?'#f6ead6':pie.color}"/><g opacity="${muted?'.22':'1'}">${topping}</g>`;
 const crust=`<path fill="#dda35b" fill-rule="evenodd" d="M100 7a93 93 0 1 1 0 186a93 93 0 1 1 0-186M100 20a80 80 0 1 0 0 160a80 80 0 1 0 0-160"/>${rim}<circle cx="100" cy="100" r="80" fill="none" stroke="#bd823f" stroke-width="4"/>`;
 return svg(layer==='filling'?filling:layer==='top'?crust+whippedCream:filling+crust+whippedCream);
}
function timerArt(m){const id=pies[m.dataset.pieFlavor]?m.dataset.pieFlavor:'pumpkin';m.dataset.pieFlavor=id;let art=m.querySelector('.pie-timer-art');if(!art){art=document.createElement('div');art.className='pie-timer-art';m.querySelector('.timer-visual')?.prepend(art);}art.innerHTML=pieArt(id,true,'filling')+'<div class="pie-timer-filled">'+pieArt(id,false,'filling')+'</div><div class="pie-timer-top">'+pieArt(id,false,'top')+'</div>';m.querySelector('.timer-stage')?.prepend(m.querySelector('.timer-readout'));}
const ns='http://www.w3.org/2000/svg';let featherArtId=0;
function turkeyArt(host,feathers=[],animate=false,onRead){
 host.innerHTML=`<svg viewBox="0 0 760 580" xmlns="${ns}" role="group" aria-label="Thankful turkey"><ellipse cx="380" cy="540" rx="94" ry="13" fill="#8e5d2a" opacity=".1"/><g class="turkey-sway"><g class="turkey-feathers"></g><g transform="translate(216.2 282.6) scale(.78)"><g class="turkey-body${animate?' is-bouncing':''}"><path d="M151 216Q112 218 114 259Q90 299 126 289Q119 321 153 304L176 258M269 216Q308 218 306 259Q330 299 294 289Q301 321 267 304L244 258" fill="#98572f"/><ellipse cx="210" cy="261" rx="73" ry="65" fill="#ce8c5b"/><ellipse cx="210" cy="278" rx="48" ry="44" fill="#dc9c69"/><path d="M152 185Q143 144 168 123Q171 97 202 100Q195 86 216 76Q204 96 231 103Q263 109 267 141Q288 155 274 190Q265 217 214 220Q163 218 152 185Z" fill="#ce8c5b"/><g class="turkey-eyes" fill="#241a17"><ellipse cx="186" cy="153" rx="5.5" ry="12"/><ellipse cx="236" cy="153" rx="5.5" ry="12"/></g><path d="M207 176Q181 179 190 204Q200 219 208 203Z" fill="#bd3030"/><path d="M194 175Q211 151 229 175L211 195Z" fill="#ffd34b"/><path d="M194 175L211 184L229 175L211 195Z" fill="#efae25"/><g fill="#edb432"><path d="M166 320Q148 300 153 322Q124 320 143 331Q154 338 177 333Q190 329 178 321Q186 302 175 311Z"/><path d="M254 320Q272 300 267 322Q296 320 277 331Q266 338 243 333Q230 329 242 321Q234 302 245 311Z"/></g></g></g></g></svg>`;
 const extent={left:286,top:342,right:474,bottom:545};
 const fan=host.querySelector('.turkey-feathers'),artId=++featherArtId,colors=['#e8a749','#e47e3f','#bd5a3c','#d4b44e','#d18b55','#a6ad62'];
 // Start at the front. New tiers grow behind the earlier feathers.
 feathers.map((label,i)=>({label,i})).reverse().forEach(({label,i})=>{
  // Alternate seven/eight centered feathers so full rows sit between their neighbors.
  // A 70-degree limit keeps even the outermost feathers pointing above the feet.
  const row=i<7?0:i<15?1:i<22?2:3,start=[0,7,15,22][row],capacity=row%2?8:7;
  const count=Math.min(capacity,feathers.length-start),column=i-start;
  const fullness=(Math.min(7,feathers.length)-1)/6,step=row?20:30-10*fullness;
  const angle=(column-(count-1)/2)*step,length=270+40*fullness+row*110,labelInset=55,labelLength=68;
  // Keep broad, rounded feathers at every count; spacing and staggered tiers make room for captions.
  const widthScale=1.3+row*.15;
  const radians=angle*Math.PI/180,halfWidth=48*widthScale;
  for(const x of [-halfWidth,halfWidth])for(const y of [-length,8]){const px=380+x*Math.cos(radians)-y*Math.sin(radians),py=480+x*Math.sin(radians)+y*Math.cos(radians);extent.left=Math.min(extent.left,px);extent.right=Math.max(extent.right,px);extent.top=Math.min(extent.top,py);extent.bottom=Math.max(extent.bottom,py);}
  const g=document.createElementNS(ns,'g');g.setAttribute('transform',`translate(380 480) rotate(${angle})`);g.dataset.featherRow=String(row);
  const inner=document.createElementNS(ns,'g');if(animate&&i===feathers.length-1)inner.classList.add('turkey-feather-new');
  inner.innerHTML=`<path d="M0 8C-12-55-48-${length-110}-40-${length-60}C-36-${length-20}-15-${length} 0-${length}C15-${length} 36-${length-20} 40-${length-60}C48-${length-110} 12-55 0 8Z" fill="${colors[i%colors.length]}" stroke="#fff5df" stroke-width="3"/><path d="M0-8V-${length-20}" stroke="#7b452c" stroke-width="1.5" opacity=".16"/>`;
  inner.firstElementChild.setAttribute('transform',`scale(${widthScale},1)`);
  const text=document.createElementNS(ns,'text');text.setAttribute('transform',`translate(0 ${-length+labelInset}) rotate(${angle<0?90:-90})`);text.setAttribute('text-anchor','middle');text.setAttribute('fill','#352116');text.setAttribute('font-family','Inter, sans-serif');text.setAttribute('font-weight','800');text.setAttribute('font-size','22');text.setAttribute('stroke','#fff4da');text.setAttribute('stroke-width','2.5');text.setAttribute('paint-order','stroke');text.setAttribute('stroke-linejoin','round');
  const visible=[label.length>12?label.slice(0,11).trimEnd()+'…':label];
  visible.forEach((line,j)=>{const t=document.createElementNS(ns,'tspan');t.setAttribute('x','0');t.setAttribute('y',String((j-(visible.length-1)/2)*21+6));if(line.length>5){t.setAttribute('textLength',String(labelLength));t.setAttribute('lengthAdjust','spacingAndGlyphs');}t.textContent=line;text.append(t);});
  const clip=document.createElementNS(ns,'clipPath');clip.id=`turkey-feather-${artId}-${i}`;clip.append(inner.firstElementChild.cloneNode());const defs=document.createElementNS(ns,'defs');defs.append(clip);inner.prepend(defs);const caption=document.createElementNS(ns,'g');caption.setAttribute('clip-path',`url(#${clip.id})`);caption.classList.add('turkey-feather-label');caption.append(text);inner.append(caption);
  const title=document.createElementNS(ns,'title');title.textContent=label;inner.append(title);g.append(inner);fan.append(g);
  if(onRead){g.dataset.featherIndex=String(i);g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label','Read feather: '+label);g.addEventListener('pointerdown',e=>e.stopPropagation());g.addEventListener('click',e=>{e.stopPropagation();onRead(label,colors[i%colors.length],g,angle);});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onRead(label,colors[i%colors.length],g,angle);}});}
 });
 // Crop to the growing fan: the featherless turkey fills the tile, then makes room naturally.
 const pad=22;host.querySelector('svg').setAttribute('viewBox',`${extent.left-pad} ${extent.top-pad} ${extent.right-extent.left+pad*2} ${extent.bottom-extent.top+pad*2}`);
}
function setupTurkey(m){
 let feathers=[];const host=m.querySelector('.thankful-turkey-art'),form=m.querySelector('.thankful-turkey-form'),input=form.querySelector('input'),message=m.querySelector('.thankful-turkey-message');
 const render=(animate=false)=>{closeFeather();turkeyArt(host,feathers,animate,openFeather);message.textContent=feathers.length?`${feathers.length} thankful ${feathers.length===1?'feather':'feathers'}`:'What are you thankful for?';input.disabled=feathers.length>=30;form.querySelector('button').disabled=input.disabled;input.placeholder=input.disabled?'A full heart! Undo or reset to add more.':'I’m thankful for…';m.querySelector('[data-turkey-undo]').disabled=!feathers.length;};
 let returnFeather=null,readerResize=null;
 const closeFeather=(restoreFocus=false)=>{readerResize?.disconnect();readerResize=null;host.querySelector('.thankful-feather-reader')?.remove();if(restoreFocus&&returnFeather?.isConnected)returnFeather.focus({preventScroll:true});returnFeather=null;};
 function openFeather(label,color,source,angle){
  closeFeather();returnFeather=source;
  const reader=document.createElement('div');reader.className='thankful-feather-reader';reader.setAttribute('role','dialog');reader.setAttribute('aria-label','Thankful feather');
  reader.innerHTML=`<div class="thankful-feather-card"><svg viewBox="0 0 630 240" preserveAspectRatio="none" aria-hidden="true"><path d="M24 120C80 70 170 22 320 25C460 12 550 52 606 120C550 188 460 228 320 215C170 218 80 170 24 120Z" fill="${color}" stroke="#fff5df" stroke-width="5"/><path d="M30 120H580" stroke="#7b452c" stroke-width="2" opacity=".13"/></svg><p></p></div><button type="button" aria-label="Return feather to turkey">×</button>`;
  reader.querySelector('p').textContent=label;host.append(reader);reader.addEventListener('pointerdown',e=>e.stopPropagation());reader.addEventListener('click',e=>{if(e.target===reader)closeFeather(true);});reader.querySelector('button').onclick=()=>closeFeather(true);
  const card=reader.querySelector('.thankful-feather-card'),from=source.getBoundingClientRect(),to=card.getBoundingClientRect();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate([{transform:`translate(${from.left+from.width/2-to.left-to.width/2}px,${from.top+from.height/2-to.top-to.height/2}px) rotate(${angle+(angle<0?90:-90)}deg) scale(.35)`},{transform:'translate(0,0) rotate(0) scale(1)'}],{duration:430,easing:'cubic-bezier(.2,.8,.2,1)'});
  const text=reader.querySelector('p');const fit=()=>{let size=Math.min(80,card.clientWidth*.13);text.style.fontSize=size+'px';while(size>24&&(text.scrollHeight>text.clientHeight+1||text.scrollWidth>text.clientWidth+1)){size-=2;text.style.fontSize=size+'px';}};readerResize=new ResizeObserver(fit);readerResize.observe(card);fit();
  reader.querySelector('button').focus({preventScroll:true});
 }
 const outsideFeather=e=>{if(!host.querySelector('.thankful-feather-reader')?.contains(e.target)&&!e.target.closest?.('[data-feather-index]'))closeFeather();};
 const escapeFeather=e=>{if(e.key==='Escape'&&host.querySelector('.thankful-feather-reader')){e.stopPropagation();closeFeather(true);}};
 document.addEventListener('pointerdown',outsideFeather);document.addEventListener('keydown',escapeFeather,true);
 const cleanup=m._cleanup;m._cleanup=()=>{document.removeEventListener('pointerdown',outsideFeather);document.removeEventListener('keydown',escapeFeather,true);closeFeather();cleanup?.();};
 form.addEventListener('submit',e=>{e.preventDefault();const value=input.value.trim().slice(0,60);if(!value||feathers.length>=30)return;feathers.push(value);input.value='';render(true);notifyBoardChanged('thankful-feather');});
 m.querySelector('[data-turkey-undo]').onclick=()=>{feathers.pop();render();notifyBoardChanged('thankful-undo');};m.querySelector('[data-turkey-reset]').onclick=()=>{feathers=[];render();notifyBoardChanged('thankful-reset');};
 m._boardGetState=()=>({feathers:[...feathers],title:m.querySelector('.thanksgiving-heading').textContent});m._boardSetState=s=>{if(typeof s?.title==='string')m.querySelector('.thanksgiving-heading').textContent=s.title;feathers=Array.isArray(s?.feathers)?s.feathers.filter(v=>typeof v==='string').map(v=>v.trim().slice(0,60)).filter(Boolean).slice(0,30):[];render();};render();
}
const dishes=[{id:'turkey-dinner',name:'Roast turkey',box:'100 310 880 500'},{id:'mashed-potatoes',name:'Mashed potatoes',box:'100 240 890 610'},{id:'stuffing',name:'Stuffing',box:'130 280 825 520'},{id:'pie',name:'Freshly baked pie',box:'125 290 825 480'}];
const ovenArt=`<svg viewBox="0 0 320 300" xmlns="${ns}" aria-hidden="true"><ellipse cx="160" cy="280" rx="126" ry="12" fill="#704029" opacity=".12"/><rect x="51" y="250" width="24" height="30" rx="5" fill="#81543e"/><rect x="245" y="250" width="24" height="30" rx="5" fill="#81543e"/><rect x="35" y="28" width="250" height="239" rx="22" fill="#c57c52"/><rect x="35" y="22" width="250" height="230" rx="20" fill="#f4dfbc" stroke="#b77f53" stroke-width="3"/><rect x="34" y="21" width="252" height="12" rx="6" fill="#84523c"/><rect x="48" y="43" width="224" height="49" rx="10" fill="#e7bf8b"/><g fill="#faf0d9" stroke="#b77f53" stroke-width="3"><circle cx="72" cy="67" r="13"/><circle cx="248" cy="67" r="13"/></g><path d="M72 58V65M248 58V65" stroke="#81543e" stroke-width="3" stroke-linecap="round"/><rect x="110" y="52" width="100" height="29" rx="6" fill="#4d4335"/><text x="160" y="72" text-anchor="middle" font-family="monospace" font-size="15" fill="#ffe3a2">BAKE</text><rect x="51" y="106" width="218" height="130" rx="13" fill="#382b28"/><rect class="feast-oven-glow" x="61" y="115" width="198" height="111" rx="8" fill="#eda14a"/><path d="M64 191H256M64 205H256" stroke="#a69b86" stroke-width="3"/><g class="feast-oven-door"><rect x="51" y="103" width="218" height="133" rx="13" fill="#d5aa7b" stroke="#ae794e" stroke-width="3"/><rect class="feast-window" x="67" y="132" width="186" height="87" rx="9" fill="#44362e"/><path class="feast-heating-coil" d="M81 201h20l8-7 12 10 12-10 12 10 12-10 12 10 12-10 12 10 12-10 8 7h20" fill="none" stroke="#ffad3e" stroke-width="3" stroke-linecap="round"/><circle class="feast-interior-light" cx="234" cy="145" r="6" fill="#fff5be"/><path d="M77 140H239L77 198Z" fill="#fce8bb" opacity=".1"/><rect x="80" y="113" width="160" height="8" rx="4" fill="#83533c"/><path d="M89 112H231" stroke="#fff4da" stroke-width="2" opacity=".6"/></g></svg>`;
function dishArt(id,base){const dish=dishes.find(d=>d.id===id);return dish?`<svg viewBox="${dish.box}" xmlns="${ns}" role="img" aria-label="${dish.name}"><image href="${base?new URL(`tiles/thanksgiving/assets/${dish.id}.png`,base).href:`tiles/thanksgiving/assets/${dish.id}.png`}" width="1080" height="1080"/></svg>`:'';}
function renderFeast(m,id,base){const container=m.querySelector('.feast-dish');if(container.dataset.dish!==id){container.innerHTML=dishArt(id,base);container.dataset.dish=id;}const dish=dishes.find(d=>d.id===id);m.querySelector('.feast-caption').textContent=dish?dish.name+' is ready!':m.classList.contains('is-cooking')?'Something delicious is on the way…':'Set an end time. Let’s cook!';}
function setupFeast(m){
 m.querySelector('.feast-oven').innerHTML=ovenArt;let dish='',restoring=false;
 setupProgressBar(m,{onRender:({running,completed})=>{m.classList.toggle('is-cooking',running&&!completed);if(!completed)dish='';renderFeast(m,dish);},onFinish:()=>{if(!restoring||!dish){dish=dishes[Math.floor(Math.random()*dishes.length)].id;renderFeast(m,dish);}if(!restoring)notifyBoardChanged('feast-ready');}});
 const get=m._boardGetState,set=m._boardSetState;m._boardGetState=()=>({...get(),dish});m._boardSetState=s=>{restoring=true;dish=dishes.some(d=>d.id===s?.dish)?s.dish:'';try{set({...s,orientation:'horizontal'});if(s?.completed&&!dish)dish=dishes[0].id;renderFeast(m,dish);}finally{restoring=false;}};
}
function preview(m,state,base){if(state.type==='thanksgivingtimer')timerArt(m);if(state.type==='thankfulturkey'){turkeyArt(m.querySelector('.thankful-turkey-art'),(state.special?.feathers||[]).slice(0,30));m.querySelector('.thanksgiving-heading').classList.toggle('tile-heading-hidden',m.dataset.tileHeadingHidden!=='false');}if(state.type==='cookafeast')m.querySelector('.progress-bar-title').classList.toggle('tile-heading-hidden',m.dataset.tileHeadingHidden==='true');if(state.type==='cookafeast'){m.querySelector('.feast-oven').innerHTML=ovenArt;m.classList.toggle('is-complete',!!state.special?.completed);renderFeast(m,state.special?.completed?state.special.dish:'',base);m.querySelector('.progress-bar-fill').style.width=state.special?.completed?'100%':'0';}}
window.TeacherTilesThanksgiving={types,pies,pieArt,timerArt,setupTurkey,setupFeast,preview};
})();

;
(() => {
  const message = 'ClassConnect is for subscribers only at this time. This is subject to change in the future!';
  const types = new Set(['wordcloud', 'respond', 'livepolls', 'moodcheckin']);
  // The host's subscription authorizes everyone inside an admitted classroom board.
  const allowed = () => Boolean(window.ClassConnectPolicy || window.TeacherTilesHalloween?.hasAccess());
  const request = () => window.TeacherTilesHalloween.requestAccess('ClassConnect', message);
  function requireAccess() {
    if (allowed()) return true;
    request();
    return false;
  }
  window.TeacherTilesConnectAccess = {allowed, types, requireAccess, request};
  function intercept(event) {
    if(event.type==='keydown' && event.key!==' ' && event.key!=='Enter')return;
    if (!event.target.closest?.('[data-connect-perk]') || allowed()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!event.repeat)request();
  }
  window.addEventListener('click',intercept,true);
  window.addEventListener('keydown',intercept,true);
})();

;
// One private document of IDs, opened only for accounts with an over-limit library.
// Never store roster names, lesson content or presentation files here.
(()=>{
  const limits={classes:1,boards:2,planners:2,presentations:5,documents:5};
  const premiumLimits={classes:15,boards:20,planners:10,presentations:Infinity,documents:Infinity};
  const titles={classes:'Class',boards:'Boards',planners:'Planners',presentations:'Presentations',documents:'Forms & Documents'};
  const premium=()=>{
    const s=window.TeacherTilesAccount?.state;
    return Boolean(s?.subscriptionActive||s?.subscriptionOverride||s?.districtPremium);
  };
  function upgrade(kind){
    const label=kind==='classes'?'Classes':kind==='documents'?'Documents':titles[kind];
    const message=kind==='documents'
      ? 'Basic includes five files across documents, spreadsheets, forms and presets. Subscribe for unlimited files.'
      : 'Premium includes '+(Number.isFinite(premiumLimits[kind])?'up to '+premiumLimits[kind]:'unlimited')+' '+kind+'.';
    return window.TeacherTilesShop?.requestMembership({title:'Save More '+label,message});
  }
  // Keep the library counters and the creation checks on the same allowances.
  // Only use the count already loaded by the library, including its pagination hint.
  function renderLimit(host,kind,count,{paid=premium(),more=false}={}){
    const max=premiumLimits[kind],limit=paid?max:limits[kind];
    const unit=kind==='documents'?'files':kind==='classes'&&limit!==1?'Classes':titles[kind];
    const crown='<svg viewBox="0 0 48 48" aria-hidden="true"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg>';
    const used=document.createElement('strong');
    used.textContent=count+(more?'+':'')+' / '+(limit===Infinity?'∞':limit)+' '+unit;
    used.setAttribute('aria-live','polite');
    const badge=document.createElement('span');
    badge.className='library-plan';
    badge.innerHTML=paid?crown+'Premium':'Basic';
    host.classList.add('library-capacity');
    host.replaceChildren(used,badge);
    if(paid)return;
    const perk=document.createElement('span');
    perk.className='library-perk';
    perk.innerHTML=crown+(max===Infinity?'Unlimited':'Up to '+max+' '+kind)+' with Premium';
    const button=document.createElement('button');
    button.type='button';
    button.className='library-upgrade';
    button.textContent='Upgrade';
    button.onclick=()=>upgrade(kind);
    host.append(perk,button);
  }
  const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 15v2"/></svg>';
  let uid='',sdk,db,ref,unsubscribe,choices={},ready=true,failed=false,resetting=false,dialog;
  const prompted=new Set();
  const notify=()=>window.dispatchEvent(new Event('teachertiles:planchoices'));
  function setUser(id,firestore,database){
    if(id===uid)return;
    unsubscribe?.();unsubscribe=null;dialog?.close();prompted.clear();
    uid=id;sdk=firestore;db=database;choices={};failed=false;resetting=false;
    ref=id&&sdk&&db?sdk.doc(db,'users',id,'private','basicChoices'):null;
    ready=!ref;
  }
  function watch(){
    if(!ref||unsubscribe||failed)return;
    const target=ref;
    unsubscribe=sdk.onSnapshot(target,snap=>{
      if(target!==ref)return;
      choices=snap.data()||{};ready=true;
      refreshPlan();notify();
    },()=>{
      if(target!==ref)return;
      failed=true;unsubscribe=null;notify();
    });
  }
  function refreshPlan(){
    if(!premium()||window.TeacherTilesAccount?.state?.accessVerified===false)return;
    dialog?.close();prompted.clear();
    if(!Object.keys(choices).length||resetting)return;
    if(!ref){choices={};return;}
    const target=ref;
    resetting=true;
    sdk.deleteDoc(target).catch(()=>{}).finally(()=>{if(ref===target)resetting=false;});
  }
  window.addEventListener('teachertiles:accountchange',refreshPlan);
  function get(kind,rows,more=false){
    const limit=limits[kind],over=rows.length>limit||Boolean(more);
    if(over)watch();
    const limited=over&&!premium();
    const ids=new Set(rows.map(row=>row.id));
    const saved=Array.isArray(choices[kind])?choices[kind].slice(0,limit):[];
    const kept=new Set(saved.filter(id=>more||ids.has(id)));
    const pending=limited&&kept.size<limit;
    const allowed=id=>!limited||kept.has(id);
    function offer(container){
      if(!pending||!ready||prompted.has(kind)||window.TeacherTilesAccount?.state?.ready===false)return;
      requestAnimationFrame(()=>{
        if(dialog?.open||!container.isConnected||!container.getClientRects().length||
          prompted.has(kind)||premium()||container.closest('[hidden]'))return;
        if(document.querySelector('dialog[open]')&&!container.closest('dialog[open]'))return;
        action();
      });
    }
    function action(){
      if(!limited)return;
      if(failed){failed=false;watch();notify();return;}
      if(!ready||dialog?.open||premium())return;
      if(!pending){
        window.TeacherTilesShop?.requestMembership({title:'Unlock Your '+(kind==='classes'?'Classes':titles[kind]),
          message:'Your work is saved. Upgrade to Premium to unlock all your '+kind+'.'});
        return;
      }
      prompted.add(kind);
      choose(kind,rows,kept,more);
    }
    function decorate(card,row){
      if(allowed(row.id))return;
      card.classList.add('plan-locked-card');
      for(const node of card.children){
        node.inert=true;
        node.setAttribute('aria-hidden','true');
      }
      const b=document.createElement('button');
      b.type='button';b.className='plan-card-action';
      const text=failed?'Retry':!ready?'Checking…':pending?'Choose':'Upgrade';
      b.innerHTML=lock+'<span>'+text+'</span>';
      b.setAttribute('aria-label',text+' · '+(row.name||row.title));
      b.disabled=!failed&&!ready;
      b.onclick=e=>{e.stopPropagation();action();};
      card.append(b);
    }
    return {allowed,offer,action,decorate,pending};
  }
  function choose(kind,rows,kept,more){
    const count=limits[kind],selected=new Set(kept),user=uid,before=JSON.stringify(choices[kind]||[]);
    const noun=kind==='documents'?'files':count===1?'class':kind;
    const d=document.createElement('dialog');dialog=d;
    d.className='basic-choices';
    d.setAttribute('aria-labelledby','basic-choice-title');
    d.innerHTML='<header><small>TEACHERTILES BASIC</small><h2 id="basic-choice-title">Choose Your '+titles[kind]+'</h2>'+
      '<p>Choose '+count+' '+noun+' to keep unlocked. Everything else stays saved and locked until you resubscribe.</p></header>'+
      '<section></section><p role="status"></p><footer><button type="button">Later</button><button type="button" class="basic-confirm">Keep Unlocked</button></footer>';
    const list=d.querySelector('section'),status=d.querySelector('[role=status]'),save=d.querySelector('.basic-confirm');
    const buttons=new Map();
    function paint(){
      for(const [id,b] of buttons){
        b.setAttribute('aria-pressed',String(selected.has(id)));
        b.disabled=kept.has(id)||(!selected.has(id)&&selected.size>=count&&count>1);
      }
      save.disabled=selected.size!==count;
      status.textContent=selected.size+' of '+count+' selected'+(more?' · Choose Later and load more to see other '+kind+'.':'');
    }
    rows.forEach((row,i)=>{
      const b=document.createElement('button');b.type='button';
      const name=document.createElement('strong'),hint=document.createElement('small');
      name.textContent=row.name||row.title||titles[kind]+' '+(i+1);
      hint.textContent=kind==='classes'?row.students.length+' students':kind==='presentations'?row.slideCount+' slides':
        kind==='planners'?row.blocks.length+' lessons':kind==='documents'&&row.kind==='preset'?'Form Preset':row.updatedAt&&Number.isFinite(+row.updatedAt)?new Date(+row.updatedAt).toLocaleDateString():'Board '+(i+1);
      b.append(name,hint);buttons.set(row.id,b);list.append(b);
      b.onclick=()=>{
        if(selected.has(row.id))selected.delete(row.id);
        else{if(count===1)selected.clear();selected.add(row.id);}
        paint();
      };
    });
    d.querySelector('footer button').onclick=()=>d.close();
    save.onclick=async()=>{
      if(user!==uid||premium()||selected.size!==count)return;
      const value=[...selected];
      save.disabled=true;list.inert=true;d.querySelector('footer button').disabled=true;status.textContent='Saving your choices…';
      try{
        if(before!==JSON.stringify(choices[kind]||[]))throw Error('Choices changed');
        if(ref){
          const target=ref;
          await sdk.runTransaction(db,async tx=>{
            const snap=await tx.get(target);
            if(user!==uid||premium()||JSON.stringify(snap.data()?.[kind]||[])!==before)throw Error('Choices changed');
            tx.set(target,{[kind]:value},{merge:true});
          });
        }
        if(user!==uid||premium())return;
        choices[kind]=value;d.close();notify();
      }catch{
        list.inert=false;save.disabled=false;d.querySelector('footer button').disabled=false;
        status.textContent='Could not save. Check your connection and reopen the chooser.';
      }
    };
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};
    d.onkeydown=e=>e.stopPropagation();
    d.oncancel=event=>{if(list.inert)event.preventDefault();};
    paint();document.body.append(d);d.showModal();
  }
  window.TeacherTilesPlanAccess={setUser,get,premium,limits,premiumLimits,renderLimit,upgrade,lock};
})();
