// Shared by Draw and the board annotation controls.
function drawInstrumentArt(id){
  const tip={
    brush:`<path fill="var(--ink)" d="M12 21 14 6Q16 0 18 6L20 21Z"/><path fill="#424854" d="M10 27v-8h12v8Z"/>`,
    fine:`<path d="M16 5v9" stroke="var(--ink)" stroke-width="3.6" stroke-linecap="round"/><path fill="#b0b7c1" d="M11 25 13 9h6l2 16"/><path fill="#fafafa" d="M14 11h2v13h-3Z"/>`,
    marker:`<path fill="var(--ink)" d="M10 22V8l12-5v19Z"/><path d="M10 8l12-5v4l-12 5Z" fill="#0002"/><path fill="#465265" d="M8 25V14h16v11"/>`,
    highlighter:`<path fill="var(--ink)" stroke="#0002" d="M8 18V6l16 5v10Z"/><path fill="#0001" d="M8 6l16 5v3L8 9Z"/><path fill="#485565" d="M6 27V17h20v10Z"/>`
  };
  const barrel=id==='brush'?'#303442':id==='marker'?'#f3f6fa':'#fcfcfd';
  const width=id==='fine'?7:id==='brush'?9:id==='marker'?11:12;
  const art=id==='pencil'?`
    <path fill="#ffb634" d="M7 76V26L16 4l9 22v50Z"/>
    <path fill="#f08c1c" d="M19 24h6v52h-6Z"/><path fill="#ffe287" d="M7 24h5v52H7Z"/>
    <path fill="#f8d19e" d="M7 27 15 5q1-3 2 0l8 22q-3-6-6 0-3-6-7 0-2-6-5 0"/>
    <path fill="var(--ink)" d="M12.5 12 15 4q1-3 2 0l2.5 8Z"/><rect x="7" y="43" width="18" height="5" fill="var(--ink)"/>`
  :id==='eraser'?`
    <rect x="3" y="10" width="26" height="65" rx="5" fill="#fc8d9c"/><path fill="#fff5" d="M6 14q0-2 3-2h15q-2 3-6 3H6Z"/>
    <path fill="#fff" d="M2 34h28v42H2Z"/><path fill="#6d86ad" d="M2 38h28v38H2Z"/>
    <path d="m2 56 20-18h8v6L2 69Z" fill="#fff4"/>`
  :`<g fill="${barrel}" stroke="#24283c30">
      <path d="M${16-width} 76V34q0-5 5-12h${2*width-10}q5 7 5 12v42"/>
    </g>${tip[id]}
    <path d="M${16-width} 36h${2*width}v${id==='highlighter'?42:8}H${16-width}Z" fill="var(--ink)"/>
    <path d="M${16-width} 34h${2*width}" stroke="#0002"/>
    <path d="M${18-width} 46h${2*width-4}" stroke="var(--ink)" stroke-width="1.5"/>`;
  return `<svg class="draw-instrument" viewBox="0 0 32 76" aria-hidden="true">${art}
    <path d="M${id==='eraser'?5:18-width} 31v45" stroke="#fff" opacity=".26" stroke-width="2.5"/>
    <path d="M${id==='eraser'?27:14+width} 31v45" stroke="#11182a" opacity=".10" stroke-width="3"/>
  </svg>`;
}

function setupDraw(m){
  const svg=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  // Pens with different presets still use the existing serialized stroke types.
  const pens=[
    ['brush','Pen','brush','#222222',6],
    ['fine','Fine Pen','brush','#e74156',3],
    ['pencil','Pencil','pencil','#495363',5],
    ['marker','Marker','brush','#2774ed',13],
    ['highlighter','Highlighter','highlighter','#ffda29',9],
    ['eraser','Eraser','eraser','#fa8796',16]
  ];
  const tools=[
    ['select','Select and Move','<path d="M4 3.5 20 13l-7 1-3.5 7z"/>'],
    ['line','Line','<path d="M6 18 18 6"/><circle cx="5" cy="19" r="1.8"/><circle cx="19" cy="5" r="1.8"/>'],
    ['arrow','Arrow','<path d="M4 20 20 4M8 4h12v12"/>'],
    ['rectangle','Rectangle','<rect x="3" y="4" width="18" height="16" rx="2.5"/>'],
    ['ellipse','Ellipse','<circle cx="12" cy="12" r="9"/>']
  ];
  const body=document.createElement('div');
  body.className='draw-palette';
  const button=(cls,title,icon)=>`<button type="button" class="${cls}" aria-label="${title}" title="${title}">${svg(icon)}</button>`;
  body.innerHTML=`
    <header>
      <button type="button" class="draw-mode" aria-pressed="false"></button>
      <span class="draw-active-notice" aria-live="polite"></span>
    </header>
    <div class="draw-pen-rack" role="group" aria-label="Pens and eraser">
      ${pens.map(([id,name,kind,ink])=>`<button type="button" ${id===kind?`data-draw-tool="${kind}"`:''} data-pen="${id}" style="--ink:${ink}" title="${name}" aria-label="${name}" aria-pressed="false">${drawInstrumentArt(id)}</button>`).join('')}
    </div>
    <div class="draw-ink-row">
      <div class="draw-quick" role="group" aria-label="Quick colors"></div>
      <details class="draw-colors-drawer">
        <summary title="More Colors" aria-label="More Colors"><span class="draw-wheel"></span></summary>
        <section class="draw-color-section draw-flyout">
          <div class="draw-color-heading"><strong>Ink Color</strong><span class="draw-color-value"></span></div>
          <div class="draw-palette-colors" role="group" aria-label="Drawing colors"></div>
          <div class="draw-recent-colors" role="group" aria-label="Recently used colors"></div>
          <details class="draw-custom-colors">
            <summary>Custom Color${svg('<path d="m6 9 6 6 6-6"/>')}</summary>
            <div class="draw-color-editor">
              <input type="color" aria-label="Pick drawing color">
              <label>Hex<input class="draw-color-hex" type="text" maxlength="7" spellcheck="false" aria-label="Drawing color hex code"></label>
            </div>
          </details>
        </section>
      </details>
    </div>
    <label class="draw-width">
      <svg viewBox="0 0 42 26" aria-hidden="true"><path d="M5 17C14 -8 23 35 37 8" fill="none" stroke-linecap="round"/></svg>
      <input aria-label="Stroke width" class="draw-size" type="range" min="1" max="60" value="6">
      <output>6 px</output>
    </label>
    <div class="draw-selection-tools" hidden>
      <button type="button" data-edit="duplicate">Duplicate</button>
      <button type="button" data-edit="rotate">Rotate 15°</button>
      <button type="button" data-edit="delete">Delete</button>
    </div>
    <footer role="group" aria-label="Drawing controls">
      ${tools.map(([id,name,path])=>`<button type="button" data-draw-tool="${id}" aria-label="${name}" title="${name}" aria-pressed="false">${svg(path)}</button>`).join('')}
      <details class="draw-settings-drawer">
        <summary title="Drawing Settings" aria-label="Drawing Settings">${svg('<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>')}</summary>
        <div class="draw-options draw-flyout">
          <strong>Drawing Settings</strong>
          <label>Opacity <input class="draw-opacity" type="range" min="10" max="100" value="100"><output>100%</output></label>
          <label><span>Smooth Strokes</span><input class="draw-smooth" type="checkbox" role="switch" checked></label>
          <label><span>Fill Shape</span><input class="draw-fill" type="checkbox" role="switch"></label>
          <label class="draw-erase-mode" hidden>Eraser <select><option value="pixel">Partial stroke</option><option value="stroke">Whole stroke</option></select></label>
        </div>
      </details>
    </footer>
    <div class="draw-history" role="group" aria-label="Drawing history">
      ${button('draw-undo','Undo drawing','<path d="M3 4v7h7M3 11l4-4a8 8 0 1 1 1 12"/>')}
      ${button('draw-redo','Redo drawing','<path d="M21 4v7h-7m7 0-4-4a8 8 0 1 0-1 12"/>')}
      ${button('draw-clear','Clear drawing','<path d="M3 6h18M9 6V3h6v3M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7"/>')}
    </div>`;
  m.querySelector('.draw-tools')?.remove();
  m.append(body);
  m.classList.add('draw-rebuilt');
  m.style.setProperty('min-width','280px','important');
  m.style.width='336px';
  m.style.height='270px';
  m._resizeMinimum={width:280,height:220};
  let layoutFrame=0;
  const drawers=[...body.querySelectorAll('.draw-colors-drawer,.draw-settings-drawer')];
  const dismissDrawers=event=>{
    // Touch has no continuous hover. Stay open until a tap elsewhere or idle.
    if(!event || event.type==='pointerdown'){
      m.toggleAttribute('data-draw-touch',event?.pointerType==='touch' && m.contains(event.target));
    }
    for(const drawer of drawers){
      if(event&&drawer.contains(event.target))continue;
      drawer.open=false;
      drawer.querySelector('details')?.removeAttribute('open');
    }
  };
  function fitPalette(){
    layoutFrame=0;
    if(!m.isConnected)return;
    const edit=body.querySelector('.draw-selection-tools');
    const height=edit.hidden?270:310;
    const fitted=parseFloat(m.style.height)<=m._resizeMinimum.height+1;
    if(m._resizeMinimum.height!==height){
      m._resizeMinimum.height=height;
      m.style.setProperty('min-height',height+'px','important');
      if(fitted||parseFloat(m.style.height)<height)m.style.height=height+'px';
    }
    const drawer=drawers.find(d=>d.open);
    if(!drawer)return;
    const panel=drawer.querySelector('.draw-flyout');
    const rect=body.getBoundingClientRect(),anchor=drawer.querySelector('summary').getBoundingClientRect();
    const scale=rect.width/body.offsetWidth;
    if(!scale)return;
    const w=panel.offsetWidth*scale,h=panel.offsetHeight*scale;
    // Prefer the side nearest the color wheel. Flip or move above the rack
    // near a screen edge, accounting for board zoom and pinned tiles.
    const gap=22*scale;
    let x=rect.right+gap,y=anchor.top+anchor.height/2-h/2;
    if(x+w>innerWidth-8){
      if(rect.left-gap-w>=8)x=rect.left-gap-w;
      else{
        x=rect.right-w;
        y=rect.bottom+h+gap<innerHeight?rect.bottom+gap:rect.top-h-gap;
      }
    }
    panel.style.left=(Math.max(8,Math.min(x,innerWidth-w-8))-rect.left)/scale+'px';
    panel.style.top=(Math.max(8,Math.min(y,innerHeight-h-8))-rect.top)/scale+'px';
  }
  const queueLayout=()=>{if(!layoutFrame)layoutFrame=requestAnimationFrame(fitPalette)};
  const layoutObserver=new ResizeObserver(queueLayout);
  layoutObserver.observe(body);
  body.querySelectorAll('.draw-flyout').forEach(el=>layoutObserver.observe(el));
  body.querySelectorAll('details').forEach(details=>{
    details.addEventListener('toggle',()=>{
      if(details.open)dismissDrawers({target:details});
      queueLayout();
    });
    details.querySelector('summary').addEventListener('pointerdown',event=>{bringToFront(m);event.stopPropagation()});
  });
  m.addEventListener('teachertiles:idle',()=>dismissDrawers());
  document.addEventListener('pointerdown',dismissDrawers,true);
  queueLayout();

  const $=s=>body.querySelector(s),size=$('.draw-size'),opacity=$('.draw-opacity'),smooth=$('.draw-smooth'),fill=$('.draw-fill'),undo=$('.draw-undo'),redo=$('.draw-redo'),selectionTools=$('.draw-selection-tools');
  let color='#222222',tool='brush',enabled=false,actions=[],cursor=0,selected=-1,gesture=null,frame=0,baseImage=null,baseImageData='',loadToken=0,disposed=false,penUntil=0;
  const recent=[];
  const canvas=document.createElement('canvas');canvas.className='board-drawing-canvas';canvas.setAttribute('aria-label','Draw on board');workspace.append(canvas);const ctx=canvas.getContext('2d');
  let view={x:0,y:0,scale:1,ratio:1};
  // Retain settled strokes during pointer moves. Rebuild on edits and undo.
  let cachedScene;
  const scene=()=>{
    if(cachedScene)return cachedScene;
    const strokes=new Map();let cleared=false;
    actions.slice(0,cursor).forEach((a,i)=>{if(a.type==='clear'){strokes.clear();cleared=true;}else if(a.type==='edit'){if(a.stroke)strokes.set(a.index,a.stroke);else strokes.delete(a.index);}else strokes.set(i,a);});return cachedScene={strokes,cleared};
  };
  const presets=new Map(pens.map(([id,name,kind,ink,width])=>[id,{name,kind,color:ink,size:width,opacity:100}]));
  let current='brush';
  const toolName=()=>presets.get(current)?.name||tools.find(t=>t[0]===current)?.[1];
  const modeButton=$('.draw-mode'),notice=$('.draw-active-notice');
  const instruments=[...body.querySelectorAll('[data-pen],footer [data-draw-tool]')];
  const activeId=b=>b.dataset.pen||b.dataset.drawTool;
  const check=svg('<path d="m5 12 5 5L19 7"/>');
  const inkColors=[['Ink','#222222'],['Red','#e74156'],['Orange','#ff9140'],['Yellow','#ffda29'],['Green','#1eb584'],['Blue','#2774ed'],['Purple','#9055d9']];
  const swatches=[
    ...inkColors.slice(1,4),['Lime','#a3cd36'],['Mint','#5edec3'],
    ...inkColors.slice(4),['Pink','#f255a1'],['Coral','#fd746b'],
    ['Forest','#126859'],['Sky','#69c6ff'],['Navy','#2947a1'],['Berry','#982575'],['Brown','#995536'],
    inkColors[0],['Slate','#64748b'],['Silver','#b7c0ce'],['Cream','#ffedc6'],['White','#ffffff']
  ];
  const quick=$('.draw-quick'),allColors=$('.draw-palette-colors'),recentColors=$('.draw-recent-colors');
  const picker=$('.draw-color-editor input[type=color]'),hex=$('.draw-color-hex');
  const strokeSample=$('.draw-width path');
  let lastToolbarState='';
  function update(){
    const state=[current,enabled,selected,cursor,actions.length].join(':');
    if(state===lastToolbarState)return;
    lastToolbarState=state;
    undo.disabled=cursor===0;
    redo.disabled=cursor===actions.length;
    selectionTools.hidden=selected<0;
    canvas.style.pointerEvents=enabled?'auto':'none';
    canvas.classList.toggle('is-active',enabled);
    canvas.dataset.tool=tool;
    modeButton.setAttribute('aria-pressed',String(enabled));
    modeButton.textContent=enabled?'Done':'Draw';
    modeButton.title=enabled?'Stop drawing (Esc)':'Start drawing';
    notice.textContent=enabled?(selected>=0?'Selected':toolName()):'';
    for(const b of instruments)b.setAttribute('aria-pressed',String(enabled&&activeId(b)===current));
    $('.draw-erase-mode').hidden=tool!=='eraser';
    fill.closest('label').hidden=!['rectangle','ellipse'].includes(tool);
    smooth.closest('label').hidden=!['brush','pencil','highlighter'].includes(tool);
    queueLayout();
  }
  function syncInk(){
    const preset=presets.get(current);
    if(preset&&current!=='eraser'){
      preset.color=color;
      body.querySelector(`[data-pen="${current}"]`).style.setProperty('--ink',color);
    }
    body.style.setProperty('--draw-current-color',color);
    $('.draw-color-value').textContent=hex.value=color.toUpperCase();
    picker.value=color;
    for(const b of body.querySelectorAll('[data-ink]')){
      const on=b.dataset.ink===color;
      if(b.getAttribute('aria-pressed')===String(on))continue;
      b.setAttribute('aria-pressed',String(on));
      b.innerHTML=on?check:'';
    }
    syncStroke();
  }
  function syncStroke(){
    size.nextElementSibling.textContent=size.value+' px';
    opacity.nextElementSibling.textContent=opacity.value+'%';
    for(const input of [size,opacity])input.style.setProperty('--amount',100*(input.value-input.min)/(input.max-input.min)+'%');
    const preset=presets.get(current);
    if(preset)Object.assign(preset,{size:Number(size.value),opacity:Number(opacity.value)});
    const type=selected>=0?scene().strokes.get(selected)?.tool:tool;
    const width=Number(size.value)*(type==='highlighter'?3:type==='pencil'?.45:type==='eraser'?2:1);
    strokeSample.style.stroke=type==='eraser'?'#fc8d9c':color;
    strokeSample.style.strokeWidth=Math.max(1,Math.min(10,Math.sqrt(width)*1.8));
    strokeSample.style.opacity=type==='eraser'?1:(opacity.value/100)*(type==='highlighter'?.3:1);
  }
  function applyStyle(){
    if(selected>=0){
      const a=scene().strokes.get(selected);
      if(a&&(a.color!==color||a.size!==Number(size.value)||a.opacity!==Number(opacity.value)/100)){
        push({type:'edit',index:selected,stroke:{...a,color,size:Number(size.value),opacity:Number(opacity.value)/100}});
      }
    }else notifyBoardChanged('drawing-style');
  }
  function useColor(value){
    if(tool==='eraser')choose('brush');
    color=value;
    rememberColor();
    applyStyle();
  }
  function renderSwatches(host,values){
    host.replaceChildren();
    for(const [name,value]of values){
      const b=document.createElement('button');
      b.type='button';b.title=name;b.dataset.ink=value;
      b.style.setProperty('--swatch',value);b.setAttribute('aria-label',name);
      b.style.color=['#ffffff','#ffda29','#ffedc6','#b7c0ce','#a3cd36','#5edec3'].includes(value)?'#202431':'#fff';
      b.onclick=()=>useColor(value);
      host.append(b);
    }
    host.hidden=!values.length;
  }
  renderSwatches(quick,inkColors);
  renderSwatches(allColors,swatches);
  renderSwatches(recentColors,[]);
  picker.oninput=()=>{color=picker.value;syncInk()};
  picker.onchange=()=>useColor(picker.value);
  hex.onchange=()=>{
    const value=hex.value.trim();
    if(/^#?[0-9a-f]{6}$/i.test(value))useColor(('#'+value.replace('#','')).toLowerCase());
    else syncInk();
  };
  hex.onkeydown=e=>{if(e.key==='Enter')hex.blur()};
  function rememberColor(){
    if(!swatches.some(s=>s[1]===color)&&recent[0]!==color){
      const i=recent.indexOf(color);
      if(i>=0)recent.splice(i,1);
      recent.unshift(color);recent.length=Math.min(5,recent.length);
      renderSwatches(recentColors,recent.map(v=>['Recent '+v,v]));
    }
    syncInk();
  }
  function choose(id){
    const preset=presets.get(id);
    const turnOn=!enabled||id!==current;
    current=id;
    tool=preset?.kind||id;
    if(preset){
      if(id!=='eraser')color=preset.color;
      size.value=preset.size;opacity.value=preset.opacity;
    }
    activate(turnOn);
    syncInk();
    notifyBoardChanged('drawing-tool');
  }
  for(const b of instruments)b.onclick=()=>choose(activeId(b));
  modeButton.onclick=()=>activate(!enabled);
  for(const input of [size,opacity]){
    input.oninput=syncStroke;
    input.onchange=applyStyle;
  }
  undo.onclick=()=>history(cursor-1);
  redo.onclick=()=>history(cursor+1);
  $('.draw-clear').onclick=()=>{selected=-1;push({type:'clear'})};
  body.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(b.dataset.edit));

  function renderStroke(a){const ps=a.points||[];if(!ps.length)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation=a.tool==='eraser'?'destination-out':'source-over';ctx.globalAlpha=a.tool==='eraser'?1:(a.opacity??1)*(a.tool==='highlighter'?.3:1);ctx.strokeStyle=a.color||'#222222';ctx.fillStyle=a.color||'#222222';const width=Math.max(.5,(a.size||6)*(a.tool==='pencil'?.45:a.tool==='highlighter'?3:a.tool==='eraser'?2:1));ctx.lineWidth=width;
    if(a.pressure&&a.tool!=='highlighter'&&!a.fill&&ps.length>1){for(let i=1;i<ps.length;i++){ctx.lineWidth=width*(.35+.65*((ps[i].pressure??.5)*2));ctx.beginPath();ctx.moveTo(ps[i-1].x,ps[i-1].y);ctx.lineTo(ps[i].x,ps[i].y);ctx.stroke();}}
    else{ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);if(ps.length===1){ctx.lineTo(ps[0].x+.01,ps[0].y+.01);}else if(a.smooth&&ps.length>2){for(let i=1;i<ps.length-1;i++){const p=ps[i],q=ps[i+1];ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);}ctx.lineTo(ps.at(-1).x,ps.at(-1).y);}else for(const p of ps.slice(1))ctx.lineTo(p.x,p.y);if(a.fill){ctx.closePath();ctx.fill();}ctx.stroke();}ctx.restore();}
  const bounds=a=>{const xs=a.points.map(p=>p.x),ys=a.points.map(p=>p.y);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};};
  function redraw(){frame=0;if(disposed||!m.isConnected)return;const scale=boardCamera.scale,offset=renderedBoardCameraOffset(),ratio=Math.min(3,devicePixelRatio||1);view={x:-offset.x/scale,y:-offset.y/scale,scale,ratio};const w=Math.ceil(innerWidth*ratio),h=Math.ceil(innerHeight*ratio);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}Object.assign(canvas.style,{position:'absolute',inset:'auto',left:view.x+'px',top:view.y+'px',width:innerWidth/scale+'px',height:innerHeight/scale+'px'});ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.setTransform(ratio*scale,0,0,ratio*scale,-view.x*ratio*scale,-view.y*ratio*scale);const current=scene();if(baseImage&&!current.cleared)ctx.drawImage(baseImage,0,0,BOARD_WIDTH,BOARD_HEIGHT);for(const [id,a]of current.strokes)renderStroke(gesture?.mode==='transform'&&id===selected?gesture.preview:a);if(gesture?.stroke)renderStroke(gesture.stroke);
    const chosen=gesture?.mode==='transform'?gesture.preview:current.strokes.get(selected);if(enabled&&chosen){const b=bounds(chosen),pad=6/scale;ctx.save();ctx.strokeStyle='#538bd8';ctx.fillStyle='#fff';ctx.lineWidth=1.5/scale;ctx.setLineDash([4/scale,3/scale]);ctx.strokeRect(b.x-pad,b.y-pad,b.w+2*pad,b.h+2*pad);ctx.setLineDash([]);for(const [x,y]of [[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]]){ctx.fillRect(x-pad/2,y-pad/2,pad,pad);ctx.strokeRect(x-pad/2,y-pad/2,pad,pad);}ctx.restore();}if(!gesture)update();}
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(redraw);};
  function push(a){cachedScene=null;actions.splice(cursor);const before=cursor;actions.push(a);cursor=actions.length;recordHistory({type:'drawing',el:m,before,after:cursor});notifyBoardChanged('drawing');schedule();}
  function history(next){cachedScene=null;const before=cursor;cursor=clamp(next,0,actions.length);selected=-1;gesture=null;if(cursor!==before){recordHistory({type:'drawing',el:m,before,after:cursor});notifyBoardChanged('drawing');}schedule();}
  function hit(p){const tolerance=8/boardCamera.scale;for(const [id,a]of [...scene().strokes].reverse()){if(a.tool==='eraser')continue;const ps=a.points;if(a.fill){const b=bounds(a);if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)return id;}for(let i=0;i<ps.length;i++){const u=ps[Math.max(0,i-1)],v=ps[i],dx=v.x-u.x,dy=v.y-u.y,t=clamp(((p.x-u.x)*dx+(p.y-u.y)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy)<=tolerance+(a.size||6)/2)return id;}}return -1;}
  function edit(action){const a=scene().strokes.get(selected);if(!a)return;const b=bounds(a),cx=b.x+b.w/2,cy=b.y+b.h/2;if(action==='delete'){push({type:'edit',index:selected,stroke:null});selected=-1;}if(action==='duplicate'){push({...a,points:a.points.map(p=>({...p,x:p.x+20,y:p.y+20}))});selected=cursor-1;}if(action==='rotate'){const angle=Math.PI/12;push({type:'edit',index:selected,stroke:{...a,points:a.points.map(p=>({...p,x:cx+(p.x-cx)*Math.cos(angle)-(p.y-cy)*Math.sin(angle),y:cy+(p.x-cx)*Math.sin(angle)+(p.y-cy)*Math.cos(angle)}))}});}schedule();}
  function activate(value){if(value)window.dispatchEvent(new CustomEvent('teachertiles:drawing-active',{detail:m}));enabled=value;selected=-1;gesture=null;update();schedule();}
  const deactivateOther=e=>{if(e.detail!==m)activate(false);};window.addEventListener('teachertiles:drawing-active',deactivateOther);

  const point=e=>({...screenToBoard(e.clientX,e.clientY),pressure:e.pointerType==='pen'?e.pressure:.5});
  function shapePoints(start,end,kind,shift){let dx=end.x-start.x,dy=end.y-start.y;if(shift){if(['line','arrow'].includes(kind)){const angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4,length=Math.hypot(dx,dy);dx=Math.cos(angle)*length;dy=Math.sin(angle)*length;}else{const n=Math.max(Math.abs(dx),Math.abs(dy));dx=Math.sign(dx||1)*n;dy=Math.sign(dy||1)*n;}}const x=start.x+dx,y=start.y+dy;if(kind==='rectangle')return [start,{x,y:start.y},{x,y},{x:start.x,y},start];if(kind==='ellipse')return Array.from({length:65},(_,i)=>({x:start.x+dx/2+Math.cos(i/64*Math.PI*2)*dx/2,y:start.y+dy/2+Math.sin(i/64*Math.PI*2)*dy/2}));if(kind==='arrow'){const a=Math.atan2(dy,dx),n=Math.max(12,Number(size.value)*3);return [start,{x,y},{x:x-Math.cos(a-.5)*n,y:y-Math.sin(a-.5)*n},{x,y},{x:x-Math.cos(a+.5)*n,y:y-Math.sin(a+.5)*n}];}return [start,{x,y}];}
  canvas.onpointerdown=e=>{if(!enabled||e.button!==0||gesture||e.pointerType==='touch'&&performance.now()<penUntil)return;if(e.pointerType==='pen')penUntil=performance.now()+1200;const p=point(e);e.preventDefault();e.stopPropagation();canvas.setPointerCapture(e.pointerId);
    if(tool==='select'){let a=scene().strokes.get(selected),corner=-1;if(a){const b=bounds(a);corner=[[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]].findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<12/boardCamera.scale);}if(corner<0)selected=hit(p);a=scene().strokes.get(selected);
      if(a){color=a.color;size.value=a.size;opacity.value=Math.round((a.opacity??1)*100);syncInk();}
      update();
      if(a)gesture={mode:'transform',pointer:e.pointerId,start:p,original:structuredClone(a),preview:a,corner};schedule();return;}
    if(tool==='eraser'&&$('.draw-erase-mode select').value==='stroke'){const id=hit(p);if(id>=0)push({type:'edit',index:id,stroke:null});return;}
    const shape=['line','arrow','rectangle','ellipse'].includes(tool);gesture={pointer:e.pointerId,start:p,shape,stroke:{type:'stroke',tool:shape?'brush':tool,color,size:Number(size.value),opacity:Number(opacity.value)/100,smooth:!shape&&smooth.checked,pressure:!shape&&e.pointerType==='pen',fill:shape&&fill.checked&&['rectangle','ellipse'].includes(tool),points:[p]}};schedule();};
  canvas.onpointermove=e=>{if(!gesture||gesture.pointer!==e.pointerId)return;if(e.pointerType==='pen')penUntil=performance.now()+1200;e.preventDefault();const p=point(e),g=gesture;if(g.mode==='transform'){const dx=p.x-g.start.x,dy=p.y-g.start.y,b=bounds(g.original);if(g.corner>=0){const left=g.corner%2===0,top=g.corner<2,anchor={x:left?b.x+b.w:b.x,y:top?b.y+b.h:b.y};let sx=Math.max(.05,1+(left?-dx:dx)/Math.max(1,b.w)),sy=Math.max(.05,1+(top?-dy:dy)/Math.max(1,b.h));if(e.shiftKey)sx=sy=Math.max(sx,sy);g.preview={...g.original,points:g.original.points.map(q=>({...q,x:anchor.x+(q.x-anchor.x)*sx,y:anchor.y+(q.y-anchor.y)*sy}))};}else g.preview={...g.original,points:g.original.points.map(q=>({...q,x:q.x+dx,y:q.y+dy}))};}else if(g.shape)g.stroke.points=shapePoints(g.start,p,tool,e.shiftKey);else{const events=e.getCoalescedEvents?.()||[];for(const ev of events.length?events:[e]){const q=point(ev),last=g.stroke.points.at(-1);if(Math.hypot(q.x-last.x,q.y-last.y)>.35/boardCamera.scale)g.stroke.points.push(q);}}schedule();};
  const finish=(e,cancel=false)=>{if(!gesture||e.pointerId!==gesture.pointer)return;const g=gesture;gesture=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(!cancel){if(g.mode==='transform'){if(JSON.stringify(g.preview)!==JSON.stringify(g.original))push({type:'edit',index:selected,stroke:g.preview});}else push(g.stroke);}schedule();};canvas.onpointerup=e=>finish(e);canvas.onpointercancel=e=>finish(e,true);
  const keys=e=>{
    if(e.key==='Escape'&&drawers.some(d=>d.open)){
      e.preventDefault();e.stopImmediatePropagation();dismissDrawers();return;
    }
    if(!enabled||isTypingTarget(e.target))return;const command=e.ctrlKey||e.metaKey;if(command&&['z','y','d'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();if(e.key.toLowerCase()==='d')edit('duplicate');else history(cursor+(e.key.toLowerCase()==='y'||e.shiftKey?1:-1));}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();e.stopImmediatePropagation();edit('delete');}else if(e.key==='Escape'){e.preventDefault();activate(false);}};document.addEventListener('keydown',keys,true);
  const compact=a=>{if(a.type==='clear')return {t:'c'};if(a.type==='edit')return {t:'e',i:a.index,s:a.stroke?compact(a.stroke):null};return {t:'s',k:a.tool,c:a.color,z:a.size,o:a.opacity??1,f:!!a.fill,s:!!a.smooth,v:!!a.pressure,p:a.points.map(p=>[Math.round(p.x*10)/10,Math.round(p.y*10)/10,0,Math.round((p.pressure??.5)*100)/100])};};
  const expand=a=>{if(a?.t==='c'||a?.type==='clear')return {type:'clear'};if(a?.t==='e')return {type:'edit',index:Number(a.i),stroke:a.s?expand(a.s):null};if(a?.t!=='s'&&a?.type!=='stroke')return null;const points=(a.p||a.points||[]).map(p=>Array.isArray(p)?{x:Number(p[0]),y:Number(p[1]),pressure:Number(p[3]??.5)}:{x:Number(p.x),y:Number(p.y),pressure:Number(p.pressure??.5)}).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));return points.length?{type:'stroke',tool:a.k||a.tool||'brush',color:a.c||a.color||'#222222',size:Number(a.z??a.size)||6,opacity:Number(a.o??1),fill:!!a.f,smooth:!!a.s,pressure:!!a.v,points}:null;};
  m._setDrawHistoryCursor=next=>{cachedScene=null;cursor=clamp(Number(next)||0,0,actions.length);selected=-1;gesture=null;schedule();};
  m._boardGetState=()=>({
    image:baseImageData,actions:actions.slice(0,cursor).map(compact),
    tool,preset:current,color,size:size.value,opacity:opacity.value,smooth:smooth.checked,
    penStyles:Object.fromEntries([...presets].map(([id,{color,size,opacity}])=>[id,{color,size,opacity}]))
  });
  m._boardSetState=state=>{
    if(!state)return;
    cachedScene=null;
    lastToolbarState='';
    actions=(state.actions||[]).map(expand).filter(Boolean);
    cursor=actions.length;
    selected=-1;
    for(const [id,preset] of presets){
      const saved=state.penStyles?.[id];
      if(!saved||!/^#[0-9a-f]{6}$/i.test(saved.color))continue;
      preset.color=saved.color;
      preset.size=clamp(Number(saved.size)||preset.size,1,60);
      preset.opacity=clamp(Number(saved.opacity)||preset.opacity,10,100);
      body.querySelector(`[data-pen="${id}"]`).style.setProperty('--ink',preset.color);
    }
    color=state.color||'#222222';
    size.value=state.size||6;
    opacity.value=state.opacity||100;
    smooth.checked=state.smooth!==false;
    current=presets.has(state.preset)?state.preset:presets.has(state.tool)||tools.some(t=>t[0]===state.tool)?state.tool:'brush';
    tool=presets.get(current)?.kind||current;
    baseImageData=typeof state.image==='string'?state.image:'';baseImage=null;const token=++loadToken;if(baseImageData){const image=new Image();image.onload=()=>{if(token===loadToken&&!disposed){baseImage=image;schedule();}};image.src=baseImageData;}syncInk();schedule();};
  const reposition=()=>{schedule();if(drawers.some(d=>d.open))queueLayout()};
  const cameraObserver=new MutationObserver(reposition);cameraObserver.observe(workspace,{attributes:true,attributeFilter:['style']});window.addEventListener('resize',reposition);const priorCleanup=m._cleanup,priorDeactivate=m._deactivate,priorReactivate=m._reactivate;m._deactivate=()=>{dismissDrawers();activate(false);canvas.hidden=true;priorDeactivate?.();};m._reactivate=()=>{canvas.hidden=false;priorReactivate?.();schedule();};m._cleanup=()=>{document.removeEventListener('pointerdown',dismissDrawers,true);layoutObserver.disconnect();cancelAnimationFrame(layoutFrame);disposed=true;loadToken++;cancelAnimationFrame(frame);cameraObserver.disconnect();window.removeEventListener('resize',reposition);window.removeEventListener('teachertiles:drawing-active',deactivateOther);document.removeEventListener('keydown',keys,true);canvas.remove();priorCleanup?.();};syncInk();redraw();
}
