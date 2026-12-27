(() => {
  'use strict';
  const launcher=document.getElementById('gadgets-toggle');
  const board=document.getElementById('workspace');
  if(!launcher||!board)return;
  const premium=()=>!window.ClassConnectPolicy&&Boolean(window.TeacherTilesPlanAccess?.premium()||(window.TeacherTilesAdminAccess?.developer===true&&window.TeacherTilesSandbox?.subscriptionEnabled===true));
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Use the same die-cut illustration style as the Add Tile categories.
  const tools=[
    ['laser','Laser Pointer',{
      tint:'#f8b1b8',body:'M3 17 13 7l4 4L7 21a2.83 2.83 0 0 1-4-4Z',
      accent:'m10 10 3-3 4 4-3 3Z',detail:'m17.5 6.5 3-3M13 4V1.8M20 11h2',dots:[[9,15,1]]
    }],
    ['curtain','Curtain',{
      tint:'#eca2b8',body:'M3 4h18v17h-5l1.4-7Q12 11 12 4q0 7-5.4 10L8 21H3Z',
      accent:'M2 2h20v3H2Z',accentColor:'#ffdb94',detail:'M3 14h4m10 0h4'
    }],
    ['annotate','Annotate',{
      tint:'#ffd27b',body:'M3 21l1-6L16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20Z',
      accent:'m14 5 2-2q1.5-1.5 3 0l2 2q1.5 1.5 0 3l-2 2Z',accentColor:'#ffa8aa',
      detail:'m4 15 5 5m4 1h8'
    }],
    ['focus','Focus Mode',{
      tint:'#97dfc9',body:'M9 6.5h6q2.5 0 2.5 2.5v6q0 2.5-2.5 2.5H9q-2.5 0-2.5-2.5V9q0-2.5 2.5-2.5Z',
      detail:'M2 8V4q0-2 2-2h4m8 0h4q2 0 2 2v4M2 16v4q0 2 2 2h4m8 0h4q2 0 2-2v-4'
    }],
    ['shade','Screen Shade',{
      tint:'#a9cdf8',body:'M4 5h16v10H4Z',accent:'M2 2h20v4H2Z',
      detail:'M3 15h18M12 15v6m-2 0h4'
    }],
    ['spot','Spotlight',{
      tint:'#b9adf3',body:'M5 10l2.5-5Q9 2.5 12 2.5T16.5 5L19 10Z',
      accent:'M8 10h8l5 10Q12 23 3 20Z',accentColor:'#ffe19a',
      detail:'M9.5 14l-1 3m6-3 1 3'
    }]
  ];
  const svg=body=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const glyph={
    mirror:'M4 17H2V4H22V17H20 M7 17H17V8H7Z M12 17V20 M8 20H16',
    close:'M6 6l12 12M18 6 6 18',collapse:'m6 9 6 6 6-6',expand:'m6 15 6-6 6 6',
    reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 .8 6',
    undo:'M8 5 3 10l5 5M4 10h10a6 6 0 0 1 0 12',redo:'m16 5 5 5-5 5m4-5H10a6 6 0 0 0 0 12',
    clear:'M3 6h18M10 10v7m4-7v7M9 6V3h6v3M6 6l1 15h10l1-15',
    plus:'M5 12h14m-7-7v14',minus:'M5 12h14'
  };
  const control=(id,title,label,on)=>`<button type="button" data-do="${id}" title="${title}" aria-label="${title}" ${on===undefined?'':'aria-pressed="'+on+'"'}>${label??svg(`<path d="${glyph[id]}"/>`)}</button>`;
  const colors=['#ef3c50','#277cef','#0db884','#ffc330','#923de0','#20324d'];
  const edges=['Bottom','Left','Top','Right'];
  let panel,stage,settings,head,active='',session,mode,position,grab,selected;
  const defaultShadeEdge=edges.indexOf('Top');
  let hue=0,pen='pen',width=5,radius=19,edge=defaultShadeEdge,shade=.5;
  let ink,lines,redo=[],stroke;
  const coverActive=()=>['curtain','shade','spot','focus'].includes(active);
  const displayOnly=()=>window.TeacherTilesMirror?.editing&&coverActive();
  function syncCover(){
    const status=document.querySelector('#mirror-controls .ttg-audience');
    if(!status)return;
    status.hidden=!displayOnly();
    if(status.hidden)return;
    if(active==='curtain'){
      const open=stage.lastChild.classList.contains('ttg-reveal');
      status.textContent=open?'Close Curtain':'Open Curtain';
    }else if(active==='shade')status.textContent=shade?'Reveal ('+Math.round(shade*100)+'% Shaded)':'Cover Screen';
    else status.textContent=active==='spot'?'End Spotlight':'End Focus';
    status.onclick=()=>{
      if(active==='curtain')action('reveal');
      else if(active==='shade'){shade=shade?0:1;controls()}
      else choose('');
    };
  }
  const rootObserver=new MutationObserver(()=>{
    if(displayOnly())return;
    if(document.querySelector(':is(#boards-view,#profile-modal,#shop-modal,#settings-modal):not([hidden])'))close();
  });
  function sync(){
    if(!panel)return;
    const locked=!premium();
    // End any previously authorized effects and discard their ink on downgrade.
    if(window.ClassConnectPolicy||(locked&&stage)){close();return}
    const mirror=panel.querySelector('[data-do="mirror"]');
    const editing=window.TeacherTilesMirror?.editing;
    const title=editing?'Stop Mirroring':'Screen Mirroring';
    mirror.title=title;mirror.setAttribute('aria-label',title);
    mirror.querySelector('.ttg-mirror-label').textContent=title;
    mirror.setAttribute('aria-pressed',String(!!editing));
    for(const button of panel.querySelectorAll('[data-gadget],[data-do="mirror"]')){
      const crown=button.querySelector('.subscriber-crown');
      if(locked){
        if(!crown)button.insertAdjacentHTML('afterbegin','<span class="subscriber-crown" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg></span>');
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-description','Requires TeacherTiles Premium');
        button.removeAttribute('aria-pressed');
      }else{
        crown?.remove();
        button.removeAttribute('aria-haspopup');
        button.removeAttribute('aria-description');
        if(button.dataset.gadget)button.setAttribute('aria-pressed',button.dataset.gadget===active);
      }
    }
  }
  function close(){
    if(!panel)return;
    mode?.abort();session.abort();rootObserver.disconnect();
    panel.remove();stage?.remove();
    document.body.classList.remove('ttg-open','ttg-active');
    launcher.setAttribute('aria-expanded','false');
    panel=stage=mode=session=grab=position=stroke=ink=lines=selected=null;
    active='';redo=[];syncCover();
  }
  function place(){
    if(!position)return;
    const pad=8;
    position.left=limit(position.left,pad,innerWidth-panel.offsetWidth-pad);
    position.top=limit(position.top,pad,innerHeight-panel.offsetHeight-pad);
    Object.assign(panel.style,{bottom:'auto',left:position.left+'px',top:position.top+'px'});
  }
  function expanded(value){
    panel.classList.toggle('ttg-small',!value);
    panel.querySelector('.ttg-collapse').innerHTML=value?control('collapse','Minimize Gadgets'):control('expand','Expand Gadgets');
    place();
  }
  function open(event){
    if(panel){
      if(displayOnly())expanded(panel.classList.contains('ttg-small'));
      else close();
      return;
    }
    if(window.ClassConnectPolicy)return;
    if(document.querySelector('#asset-shelf.is-open'))document.getElementById('asset-shelf-close')?.click();
    if(typeof closeMenu==='function')closeMenu();
    session=new AbortController();
    const options={signal:session.signal};
    panel=document.createElement('section');
    panel.id='gadgets-toolbar';panel.setAttribute('aria-label','Gadgets');
    panel.innerHTML=`<header><strong>Gadgets</strong><span class="ttg-grip" title="Drag to move"></span>${control('mirror','Screen Mirroring',svg('<path d="'+glyph.mirror+'"/>')+'<span class="ttg-mirror-label"></span>')}<div class="ttg-collapse"></div>${control('close','Close Gadgets')}</header>
      <div class="ttg-tools" role="group" aria-label="Board Gadgets">${tools.map(([id,title,art],i)=>`<button type="button" data-gadget="${id}" aria-label="${title}" style="--i:${i}" aria-pressed="false"><span class="ttg-sticker">${renderMenuSticker(art)}</span><span aria-hidden="true">${title}</span></button>`).join('')}</div>
      <div class="ttg-settings"></div>`;
    settings=panel.lastChild;head=panel.querySelector('strong');
    sync();
    document.body.append(panel);
    launcher.setAttribute('aria-expanded','true');
    launcher.blur();
    document.body.classList.add('ttg-open');
    expanded(true);
    for(const el of document.querySelectorAll('#boards-view,#profile-modal,#shop-modal,#settings-modal'))rootObserver.observe(el,{attributes:true,attributeFilter:['hidden']});
    panel.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.gadget){choose(active===b.dataset.gadget?'':b.dataset.gadget);return}
      const k=b.dataset.do;
      if(k==='mirror'){
        if(!premium())return requestPremium();
        window.TeacherTilesMirror?.toggle();
        return;
      }
      if(k==='close'){close();launcher.focus({preventScroll:true});return}
      if(k==='collapse'||k==='expand'){expanded(k==='expand');panel.querySelector('.ttg-collapse button').focus({preventScroll:true});return}
      if(premium())action(k);
    };
    const header=panel.firstChild;
    header.onpointerdown=e=>{
      if(e.button||e.target.closest('button'))return;
      e.preventDefault();
      const r=panel.getBoundingClientRect();grab={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId};
      header.setPointerCapture(e.pointerId);
    };
    header.onpointermove=e=>{if(grab?.id===e.pointerId){position={left:e.clientX-grab.x,top:e.clientY-grab.y};place()}};
    header.onlostpointercapture=()=>{grab=null};
    window.addEventListener('resize',place,options);
    window.addEventListener('pagehide',close,options);
    document.addEventListener('fullscreenchange',()=>{if(!displayOnly()&&document.fullscreenElement?.classList.contains('module'))close()},options);
    document.addEventListener('pointerdown',e=>{
      if(e.target.closest('.shop-support-dialog,#mirror-controls'))return;
      if(!active&&!lines?.childElementCount&&!panel.contains(e.target)&&!launcher.contains(e.target))close();
    },{...options,capture:true});
    if(event.detail===0)panel.querySelector('[data-gadget]').focus({preventScroll:true});
  }
  // Browsing gadgets needs no board overlay or camera observer.
  function createStage(){
    stage=document.createElement('div');
    stage.id='gadgets-stage';
    stage.innerHTML='<svg class="ttg-ink" aria-hidden="true"><g></g></svg><div class="ttg-effect"></div>';
    ink=stage.firstChild;lines=ink.firstChild;
    panel.before(stage);
    stage.oncontextmenu=e=>e.preventDefault();
    const camera=()=>lines.setAttribute('transform',board.style.transform.replaceAll('px',''));
    const observer=new MutationObserver(camera);observer.observe(board,{attributes:true,attributeFilter:['style']});
    session.signal.addEventListener('abort',()=>observer.disconnect());camera();
  }
  function requestPremium(){
    sync();
    if(!window.ClassConnectPolicy)window.TeacherTilesShop?.requestMembership({title:'Unlock Gadgets',message:'Get TeacherTiles Premium to use Screen Mirroring, the laser pointer, curtain, board annotations, focus mode, screen shade and spotlight.',board:true});
  }
  function choose(id){
    if(id&&!premium())return requestPremium();
    if(!stage)createStage();
    mode?.abort();mode=new AbortController();stroke=null;selected=null;
    active=id;
    const effect=stage.lastChild;
    effect.className='ttg-effect';effect.replaceChildren();effect.removeAttribute('style');
    delete stage.dataset.edge;delete stage.dataset.pen;
    stage.dataset.active=id;stage.style.pointerEvents=id?'auto':'none';
    document.body.classList.toggle('ttg-active',!!id&&!displayOnly());
    for(const b of panel.querySelectorAll('[data-gadget]'))b.setAttribute('aria-pressed',b.dataset.gadget===id);
    head.textContent=tools.find(t=>t[0]===id)?.[1]||'Gadgets';
    panel.dataset.active=id;
    if(id==='laser')laser(effect);
    if(id==='spot')spotlight(effect);
    if(id==='shade'){edge=defaultShadeEdge;screenShade(effect)}
    if(id==='curtain')curtain(effect);
    if(id==='annotate')annotate(effect);
    if(id==='focus')focusTile(effect);
    controls();
  }
  function listen(el,event,fn,options={}){
    el.addEventListener(event,fn,{...options,signal:mode.signal});
  }
  function dragOn(el,move,finish){
    let id=null;
    listen(el,'pointerdown',e=>{
      if(e.button||!e.isPrimary)return;
      e.preventDefault();id=e.pointerId;el.setPointerCapture(id);move(e,true);
    });
    listen(el,'pointermove',e=>{if(e.pointerId===id)move(e,false)});
    listen(el,'lostpointercapture',e=>{if(id===e.pointerId){id=null;finish?.()}});
  }

  function laser(el){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const dot=document.createElement('div');dot.className='ttg-dot';
    el.append(canvas,dot);
    let frame=0,points=[],bounds;
    function resize(){
      canvas.width=innerWidth;canvas.height=innerHeight;
      points=[];bounds=null;
    }
    resize();listen(window,'resize',resize);
    function draw(now){
      frame=0;
      if(bounds)ctx.clearRect(...bounds);
      points=points.filter(p=>now-p.t<405);
      if(!points.length){bounds=null;return}
      const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
      const left=Math.min(...xs)-20,top=Math.min(...ys)-20;
      bounds=[left,top,Math.max(...xs)-left+20,Math.max(...ys)-top+20];
      ctx.lineCap='round';
      for(const [w,opacity,color] of [[17,.14,colors[hue]],[8,.34,colors[hue]],[4,.96,colors[hue]],[1.5,.88,'white']]){
        ctx.strokeStyle=color;
        for(let i=1;i<points.length;i++){
          const p=points[i-1],q=points[i],life=limit(1-(now-p.t)/405,0,1);
          if(q.t-p.t>95)continue;
          ctx.globalAlpha=life*opacity;ctx.lineWidth=Math.max(.2,w*life);
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        }
      }
      frame=requestAnimationFrame(draw);
    }
    function track(e){
      const x=e.clientX,y=e.clientY;
      dot.style.transform=`translate3d(${x}px,${y}px,0)`;dot.style.opacity='1';
      if(reduced.matches)return;
      points.push({x,y,t:performance.now()});
      if(points.length>84)points.shift();
      if(!frame)frame=requestAnimationFrame(draw);
    }
    listen(el,'pointerdown',track);listen(el,'pointermove',track);
    listen(el,'pointerleave',()=>dot.style.opacity='0');
    mode.signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
  }
  // Only the guide accepts input on the teacher board. Everything inside
  // the circle or behind the shade remains available for normal tile edits.
  function mirrorGuide(effect,label,icon){
    const guide=document.createElement('button');
    guide.type='button';
    guide.className='ttg-mirror-guide';
    guide.title=label;
    guide.setAttribute('aria-label',label);
    guide.innerHTML='<span class="ttg-guide-grip">'+svg('<path d="'+icon+'"/>')+'</span>';
    effect.before(guide);
    mode.signal.addEventListener('abort',()=>guide.remove(),{once:true});
    listen(guide,'keydown',e=>{
      const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(!x&&!y)return;
      e.preventDefault();e.stopPropagation();
      if(active==='spot')effect.dispatchEvent(new CustomEvent('gadgetarrow',{detail:{x,y}}));
      if(active==='shade'){
        const delta=[-y,x,y,-x][edge];
        if(delta)action(delta>0?'plus':'minus');
      }
    });
    return guide;
  }
  function spotlight(el){
    const lamp=document.createElement('div');lamp.className='ttg-light';
    const dust=Array.from({length:19},()=>`<i style="left:${18+Math.random()*64}%;top:${14+Math.random()*79}%;--duration:${4+Math.random()*5}s;animation-delay:-${Math.random()*8}s;--size:${1+Math.random()*2.1}px"></i>`).join('');
    lamp.innerHTML=`<div class="ttg-rays"><div>${dust}</div></div><div class="ttg-lens"></div>`;
    el.append(lamp);
    let x=.55,y=.5,guide,dragging=false;
    if(displayOnly()){
      guide=mirrorGuide(el,'Move Spotlight','M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3');
      // The wide transparent stroke makes the thin rim easy to grab on touchscreens.
      guide.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="none" stroke="transparent" stroke-width="24" vector-effect="non-scaling-stroke"/></svg>');
      let dx,dy;
      dragOn(guide,(e,start)=>{
        if(start){dragging=true;dx=e.clientX-x*innerWidth;dy=e.clientY-y*innerHeight}
        move(e.clientX-dx,e.clientY-dy);
      },()=>{dragging=false;paint()});
      listen(board,'click',e=>{
        if(e.target===board&&!e.shiftKey)move(e.clientX,e.clientY);
      });
    }
    function paint(){
      const px=x*innerWidth,py=y*innerHeight;
      const angle=Math.atan2(innerWidth*.27-px,py+90);
      lamp.style.transform=`translate3d(${px}px,${py}px,0)`;
      if(guide){
        guide.style.transform=lamp.style.transform;
        // Do not switch the grip to the opposite rim during a drag.
        if(!dragging)guide.classList.toggle('ttg-grip-left',px+radius*Math.min(innerWidth,innerHeight)/100>innerWidth-24);
      }
      lamp.style.setProperty('--angle',angle+'rad');
      lamp.style.setProperty('--length',Math.hypot(innerWidth*.27-px,py+90)+'px');
    }
    function move(px,py){x=limit(px/innerWidth,0,1);y=limit(py/innerHeight,0,1);paint()}
    listen(el,'gadgetsize',paint);
    paint();listen(window,'resize',paint);
    if(!guide)dragOn(el,e=>move(e.clientX,e.clientY));
    listen(el,'gadgetreset',()=>{x=.55;y=.5;paint()});
    listen(el,'gadgetarrow',e=>{x=limit(x+e.detail.x*.035,0,1);y=limit(y+e.detail.y*.035,0,1);paint()});
  }
  function screenShade(el){
    el.innerHTML='<div class="ttg-shade"><i></i></div>';
    const guide=displayOnly()?mirrorGuide(el,'Move Screen Shade','M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5'):null;
    let offset=0;
    dragOn(guide||el,(e,start)=>{
      const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
      const fraction=[1-y,x,y,1-x][edge];
      if(guide&&start){offset=fraction-shade;return}
      // A grip is inset at either limit. Let a drag still reach 0 and 100%
      // without the pointer having to leave the viewport.
      const margin=guide?8/(edge%2?innerWidth:innerHeight):0;
      shade=fraction<=margin?0:fraction>=1-margin?1:limit(fraction-offset,0,1);
      updateShade();
      if(guide){
        const slider=settings.querySelector('input'),percent=Math.round(shade*100);
        if(slider.valueAsNumber!==percent){slider.value=percent;syncCover()}
      }
    });
  }
  function updateShade(){
    stage.dataset.edge=edges[edge];
    stage.style.setProperty('--covered',100*shade+'%');
  }
  function curtain(el){
    el.innerHTML=['left','right'].map(side=>`<div class="ttg-drape ttg-${side}"><div class="ttg-valance"></div><i></i></div>`).join('');
    listen(el,'click',()=>action('reveal'));
  }
  function focusTile(el){
    stage.style.pointerEvents='none';
    const tint=document.createElement('div'),outline=document.createElement('div');
    tint.className='ttg-tint';outline.className='ttg-outline';outline.hidden=true;
    el.append(tint,outline);
    let raf=0;
    function paint(){
      raf=0;
      if(selected&&!selected.isConnected){select(null);return}
      if(!selected){tint.style.clipPath='';outline.hidden=true;return}
      const r=selected.getBoundingClientRect();
      const l=r.left-5,t=r.top-5,b=r.bottom+5,a=r.right+5;
      // The hole lets pointer input reach the original tile, including embedded content.
      const c=Math.min(22,(a-l)/2,(b-t)/2);
      const cutout=`M${l+c} ${t} H${a-c} Q${a} ${t} ${a} ${t+c} V${b-c} Q${a} ${b} ${a-c} ${b} H${l+c} Q${l} ${b} ${l} ${b-c} V${t+c} Q${l} ${t} ${l+c} ${t} Z`;
      tint.style.clipPath=`path(evenodd,"M0 0 H${innerWidth} V${innerHeight} H0 Z ${cutout}")`;
      outline.hidden=false;
      Object.assign(outline.style,{left:l+'px',top:t+'px',width:r.width+10+'px',height:r.height+10+'px'});
    }
    const refresh=()=>{if(!raf)raf=requestAnimationFrame(paint)};
    const changes=new MutationObserver(refresh),sizes=new ResizeObserver(refresh);
    function select(tile){
      changes.disconnect();sizes.disconnect();selected=tile;
      if(tile){
        changes.observe(tile,{attributes:true,attributeFilter:['style','class']});
        changes.observe(board,{attributes:true,childList:true,attributeFilter:['style']});
        sizes.observe(tile);
        if(!reduced.matches)outline.animate([{opacity:.25,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:260});
      }
      paint();controls();
    }
    function tiles(){
      return [...board.querySelectorAll('.module')].filter(tile=>{
        const r=tile.getBoundingClientRect();
        if(displayOnly()&&tile.matches('.pbisconsole-module'))return false;
        return r.width&&r.height&&r.left<innerWidth&&r.top<innerHeight&&r.bottom>0&&r.right>0;
      });
    }
    const available=tiles();
    select(available.find(t=>t.classList.contains('is-selected'))||available.sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))[0]||null);
    if(displayOnly())listen(board,'pointerdown',e=>{
      const tile=e.target.closest('.module');
      if(!e.button&&tile&&!tile.matches('.pbisconsole-module'))select(tile);
    },{capture:true});
    listen(tint,'pointerdown',e=>{
      e.preventDefault();
      const tile=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest('.module')).find(t=>t&&board.contains(t));
      if(tile)select(tile);
    });
    listen(el,'gadgetcycle',()=>{
      const all=tiles();select(all[(all.indexOf(selected)+1)%all.length]||null);
    });
    listen(window,'resize',refresh);
    mode.signal.addEventListener('abort',()=>{changes.disconnect();sizes.disconnect();cancelAnimationFrame(raf)});
  }
  function annotate(el){
    const ns='http://www.w3.org/2000/svg';
    const erase=e=>{
      const hit=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.parentNode===lines);
      if(hit){hit.remove();updateInkButtons()}
    };
    dragOn(el,(e,begin)=>{
      if(pen==='eraser'){erase(e);return}
      const {x,y}=screenToBoard(e.clientX,e.clientY);
      const point=ink.createSVGPoint();point.x=x;point.y=y;
      if(begin){
        redo=[];stroke=document.createElementNS(ns,'polyline');
        stroke.setAttribute('stroke',colors[hue]);
        stroke.setAttribute('stroke-width',width*(pen==='marker'?4:1)/boardCamera.scale);
        stroke.setAttribute('opacity',pen==='marker'?'.4':'1');
        stroke.points.appendItem(point);
        const end=ink.createSVGPoint();end.x=x+.01;end.y=y;stroke.points.appendItem(end);
        lines.append(stroke);updateInkButtons();
      }else if(stroke){
        stroke.points.appendItem(point);
      }
    },()=>{stroke=null});
  }
  function updateInkButtons(){
    for(const b of settings.querySelectorAll('[data-do]')){
      if(b.dataset.do==='undo'||b.dataset.do==='clear')b.disabled=!lines.childElementCount;
      if(b.dataset.do==='redo')b.disabled=!redo.length;
    }
  }

  function controls(){
    const swatches=colors.map((color,i)=>control('color'+i,['Red','Blue','Green','Gold','Purple','Ink'][i],`<i style="--swatch:${color}"></i>`,hue===i)).join('');
    const reset=control('reset','Reset');
    const adjust=control('minus','Decrease Size')+control('plus','Increase Size')+reset;
    let html='';
    stage.style.setProperty('--beam',colors[hue]);
    stage.style.setProperty('--radius',radius+'vmin');
    if(active==='laser')html=swatches;
    if(active==='shade'){
      updateShade();html=control('edge','Change Shade Edge',edges[edge])+adjust;
      if(displayOnly())html+='<input type="range" aria-label="Screen Shade Coverage" min="0" max="100" value="'+Math.round(shade*100)+'">';
    }
    if(active==='spot'){
      stage.lastChild.dispatchEvent(new Event('gadgetsize'));
      html='<span>'+(displayOnly()?'Drag the ring':'Drag to move')+'</span>'+adjust;
    }
    if(active==='focus')html=selected?'<span>Click a tile to focus</span>'+control('cycle','Next Tile','Next Tile'):'<span>Add a tile to use Focus Mode</span>';
    if(active==='curtain'){
      const label=stage.lastChild.classList.contains('ttg-reveal')?'Close Curtain':'Open Curtain';
      html=control('reveal',label,label);
    }
    if(active==='annotate'){
      const modes=[['pen','Pen','brush'],['marker','Highlighter','highlighter'],['eraser','Eraser','eraser']];
      html=`<div class="draw-pen-rack" role="group" aria-label="Annotation Tools">
        ${modes.map(([id,title,art])=>control(id,title,drawInstrumentArt(art),pen===id)).join('')}
      </div>
      <div><input aria-label="Line Width" type="range" min="2" max="18" value="${width}">${control('undo','Undo')}${control('redo','Redo')}${control('clear','Clear Ink')}</div>
      <div>${swatches}<span>Temporary ink</span></div>`;
    }
    settings.innerHTML=(displayOnly()?'<span class="ttg-students">Student Display</span>':'')+html;
    syncCover();
    if(displayOnly()&&active==='shade')settings.querySelector('input').oninput=e=>{
      shade=Number(e.target.value)/100;updateShade();syncCover();
    };
    if(active==='annotate'){
      settings.querySelector('input').oninput=e=>width=Number(e.target.value);
      syncAnnotation();
    }
    place();
  }
  function syncAnnotation(){
    stage.dataset.pen=pen;
    settings.style.setProperty('--ink',colors[hue]);
    for(const button of settings.querySelectorAll('[aria-pressed]')){
      const id=button.dataset.do;
      button.setAttribute('aria-pressed',id===pen||id==='color'+hue);
    }
    updateInkButtons();
  }
  function action(k){
    const effect=stage.lastChild;
    const restoreFocus=document.activeElement?.dataset.do===k&&document.activeElement.matches(':focus-visible');
    if(k.startsWith('color')){hue=Number(k.slice(5));if(active==='annotate'&&pen==='eraser')pen='pen'}
    if(k==='reveal'){
      const open=effect.classList.toggle('ttg-reveal');
      stage.style.pointerEvents=open?'none':'auto';
    }
    if(k==='edge')edge=(edge+1)%4;
    if(k==='cycle')effect.dispatchEvent(new Event('gadgetcycle'));
    if(k==='plus'||k==='minus'){
      const d=k==='plus'?1:-1;
      if(active==='shade')shade=limit(shade+d*.1,0,1);
      if(active==='spot')radius=limit(radius+d*4,6,48);
    }
    if(k==='reset'){
      if(active==='spot'){radius=19;effect.dispatchEvent(new Event('gadgetreset'))}
      else{shade=.5;edge=defaultShadeEdge}
    }
    if(['pen','eraser','marker'].includes(k))pen=k;
    if(k==='undo'&&lines.lastChild){redo.push(lines.lastChild);lines.lastChild.remove()}
    if(k==='redo'&&redo.length)lines.append(redo.pop());
    if(k==='clear'){lines.replaceChildren();redo=[]}
    // Keep the instrument elements mounted so the active pen can slide up.
    if(active==='annotate'){syncAnnotation();return}
    controls();
    if(restoreFocus)settings.querySelector('[data-do="'+k+'"]')?.focus({preventScroll:true});
  }
  function keydown(e){
    if(!panel||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    // Never reveal the class display when a teacher dismisses an editor or
    // uses normal board shortcuts. Covers change via explicit controls.
    if(displayOnly())return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      if(active){const was=active;choose('');expanded(true);panel.querySelector('[data-gadget="'+was+'"]').focus({preventScroll:true})}
      else{close();launcher.focus({preventScroll:true})}
      return;
    }
    const inside=panel.contains(e.target);
    if(inside&&e.code==='Space'){e.stopImmediatePropagation();return}
    if(!active||selected?.contains(e.target)||e.key==='Tab'||e.target.matches('input,textarea,[contenteditable=true]'))return;
    if((e.ctrlKey||e.metaKey)&&!['z','y'].includes(e.key.toLowerCase()))return;
    e.stopImmediatePropagation();
    if(inside&&e.key==='Enter')return;
    if(active==='annotate'&&(e.ctrlKey||e.metaKey)){
      e.preventDefault();action(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo');
    }
    if(active==='curtain'&&e.code==='Space'&&!e.repeat){e.preventDefault();action('reveal')}
    const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    if(x||y){
      e.preventDefault();
      if(active==='spot')stage.lastChild.dispatchEvent(new CustomEvent('gadgetarrow',{detail:{x,y}}));
      const delta=[-y,x,y,-x][edge];
      if(active==='shade'&&delta)action(delta>0?'plus':'minus');
      if(active==='focus')action('cycle');
    }
  }
  window.addEventListener('keydown',keydown,true);
  launcher.addEventListener('click',open);
  for(const event of ['teachertiles:accountchange','teachertiles:shopownershipchange','teachertiles:planchoices'])window.addEventListener(event,sync);
  function cover(){
    if(!stage||!coverActive())return null;
    return {active,edge,shade,radius,revealed:stage.lastChild.classList.contains('ttg-reveal')};
  }
  function restoreCover(saved){
    if(!saved||!premium())return;
    if(!panel)open({detail:1});
    if(!panel)return;
    choose(saved.active);
    edge=saved.edge;shade=saved.shade;radius=saved.radius;
    if(saved.active==='curtain'&&saved.revealed)action('reveal');
    controls();
    if(!displayOnly()){
      // Returning from a mirror must not animate a closed cover from open.
      stage.classList.add('ttg-restoring');
      void stage.offsetHeight;
      stage.classList.remove('ttg-restoring');
      expanded(false);
    }
  }
  window.TeacherTilesGadgets={close,premium,cover,restoreCover};
})();
