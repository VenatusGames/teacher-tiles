(() => {
  'use strict';
  const colors=['#88bdf0','#b9a2e7','#83cbb8','#edbc7b','#e9a3b6','#9fc681'];
  const strips=new Map();
  let frame=0;
  const schedule=()=>{if(strips.size&&!frame)frame=requestAnimationFrame(position)};
  const sizes=new ResizeObserver(schedule);
  // Watch only the board transform and active tab hosts. A subtree observer
  // would also receive every style/class change inside unrelated animated tiles.
  const geometryAttributes={attributes:true,attributeFilter:['style','class']};
  new MutationObserver(schedule).observe(document.getElementById('workspace'),geometryAttributes);
  const hostObservers=new WeakMap();
  // The idle shield can leave :hover active without a pointer boundary event.
  new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
  for(const event of ['pointerover','pointerout','focusin','focusout','fullscreenchange'])document.addEventListener(event,schedule,{passive:true});
  window.addEventListener('resize',schedule);

  const clone=value=>structuredClone(value);
  function label(snapshot,index){return snapshot.tabLabel||document.querySelector(`.context-menu__item[data-module="${CSS.escape(snapshot.type)}"] strong`)?.textContent||`Tab ${index+1}`;}
  function bare(snapshot){const copy=clone(snapshot);delete copy.tabs;copy.classes=(copy.classes||[]).filter(name=>name!=='is-tabbed-tile');return copy;}
  function capture(m,base){
    if(!m._tileTabs)return base;
    const state=clone(m._tileTabs);
    state.items[state.active]={...bare(base),tabLabel:state.items[state.active]?.tabLabel||''};
    base.tabs=state;
    return base;
  }
  function pages(snapshot){return snapshot.tabs?clone(snapshot.tabs.items):[bare(snapshot)];}
  function compose(before,items,active){
    const selected=bare(items[active]);
    selected.id=before.id;selected.transform=clone(before.transform);selected.zIndex=before.zIndex;
    for(const key of ['tilePinned','tileLocked','pinScreenX','pinScreenY']){
      if(before.dataset[key]!==undefined)selected.dataset[key]=before.dataset[key];else delete selected.dataset[key];
    }
    const current=[...workspace.querySelectorAll('.module')].find(m=>m.dataset.boardObjectId===before.id);
    const style=current?getComputedStyle(current):null;
    const minimum=before.tabs?.minimum||{width:parseFloat(style?.minWidth)||220,height:parseFloat(style?.minHeight)||180};
    selected.tabs={active,items:clone(items),minimum,minimumVersion:4};
    return selected;
  }
  function replace(m,snapshot,{history=true}={}){
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m);
    const next=restoreTileEdit(m,snapshot);
    if(next===m)return m;
    if(history)recordHistory({type:'tile-edit',entries:[{el:next,before,after:serializeBoardModule(next)}]});
    notifyBoardChanged('tile-tabs');
    return next;
  }
  function switchTo(m,index){
    if(window.ClassConnectPolicy?.student||!m.isConnected||document.fullscreenElement===m)return;
    const before=serializeBoardModule(m),items=pages(before);
    if(index<0||index>=items.length||index===before.tabs?.active)return;
    const keyboardFocus=strips.get(m)?.contains(document.activeElement);
    const next=replace(m,compose(before,items,index),{history:false});
    if(keyboardFocus)strips.get(next)?.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
  }
  function add(m){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(document.fullscreenElement===m)return;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m),items=pages(before);
    const fresh=withBoardChangesSuspended(()=>m.dataset.type==='sticker'?restoreTeacherTilesBoardObject(bare(before)):createModule(m.dataset.type,0,0,{record:false}));
    if(!fresh)return;
    const item=bare(serializeBoardModule(fresh));item.id=makeBoardObjectId();
    fresh._deactivate?.();fresh._cleanup?.();fresh.remove();
    items.push(item);
    replace(m,compose(before,items,items.length-1));
  }
  function merge(target,source){
    if(window.ClassConnectPolicy?.student)return;
    if(target?._planLocked||source?._planLocked||target?.dataset.type==='sticker'||source?.dataset.type==='sticker')return false;
    if(!target?.isConnected||!source?.isConnected||target===source||document.fullscreenElement?.classList?.contains('module'))return false;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(target),sourceSnapshot=serializeBoardModule(source);
    if(!before||!sourceSnapshot)return false;
    const items=[...pages(before),...pages(sourceSnapshot)];
    const next=replace(target,compose(before,items,pages(before).length+(sourceSnapshot.tabs?.active||0)),{history:false});
    if(next===target)return false;
    const sibling=source.nextSibling;
    detachHistoryElements([source]);
    recordHistory({type:'tab-merge',entries:[{el:next,before,after:serializeBoardModule(next)},{el:source,nextSibling:sibling,before:sourceSnapshot}]});
    notifyBoardChanged('tile-tab-merge');
    return true;
  }
  function remove(m,index){
    if(window.ClassConnectPolicy?.student)return;
    const before=serializeBoardModule(m),items=pages(before);
    if(items.length<2)return;
    items.splice(index,1);
    const active=Math.max(0,Math.min(items.length-1,before.tabs.active-(index<before.tabs.active?1:0)));
    const after=compose(before,items,active);
    if(items.length===1)delete after.tabs;
    replace(m,after);
  }
  function reorder(m,from,to){
    if(window.ClassConnectPolicy?.student||!m.isConnected||from===to||!m._tileTabs)return;
    window.TeacherTilesEditHistory?.flush();
    const before=serializeBoardModule(m),state=clone(before.tabs);
    if(from<0||to<0||from>=state.items.length||to>=state.items.length)return;
    const active=state.items[state.active],item=state.items.splice(from,1)[0];
    state.items.splice(to,0,item);state.active=state.items.indexOf(active);
    m._tileTabs=state;render(m);
    recordHistory({type:'tile-edit',entries:[{el:m,before,after:serializeBoardModule(m)}]});
    notifyBoardChanged('tile-tab-order');
    strips.get(m)?.querySelectorAll('.tile-tab')[to]?.focus({preventScroll:true});
  }
  function bindReorder(m,strip,button,row,index){
    let drag=null,suppressClick=false;
    button.style.touchAction='none';
    button.addEventListener('pointerdown',event=>{
      if(event.button!==0||window.ClassConnectPolicy?.student)return;
      event.stopPropagation();drag={id:event.pointerId,y:event.clientY,to:index,started:false};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove',event=>{
      if(!drag||event.pointerId!==drag.id)return;
      if(!drag.started&&Math.abs(event.clientY-drag.y)<5)return;
      drag.started=true;row.classList.add('is-tab-reordering');strip.classList.add('is-tab-reordering');
      const rows=[...strip.children];
      let distance=Infinity;
      rows.forEach((r,i)=>{const rect=r.getBoundingClientRect(),next=Math.abs(event.clientY-(rect.top+rect.height/2));if(next<distance){distance=next;drag.to=i;}});
      rows.forEach((r,i)=>r.classList.toggle('is-tab-insert-target',i===drag.to));
      const bounds=strip.getBoundingClientRect();if(event.clientY<bounds.top+18)strip.scrollTop-=10;else if(event.clientY>bounds.bottom-18)strip.scrollTop+=10;
    });
    const end=event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const current=drag;drag=null;
      try{button.releasePointerCapture(event.pointerId)}catch{}
      row.classList.remove('is-tab-reordering');strip.classList.remove('is-tab-reordering');
      for(const r of strip.children)r.classList.remove('is-tab-insert-target');
      if(current.started){suppressClick=true;if(event.type==='pointerup')reorder(m,index,current.to);setTimeout(()=>suppressClick=false,0);}
    };
    button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);
    button.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();}},true);
    button.addEventListener('keydown',event=>{if(event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();reorder(m,index,Math.max(0,Math.min(m._tileTabs.items.length-1,index+(event.key==='ArrowDown'?1:-1))));}},true);
  }
  function release(m){
    hostObservers.get(m)?.disconnect();
    hostObservers.delete(m);
    strips.get(m)?.remove();
    strips.delete(m);
    sizes.unobserve(m);
  }
  function position(){
    frame=0;
    const updates=[];
    const board=workspace.getBoundingClientRect();
    for(const [m,strip] of strips){
      if(!m.isConnected){release(m);continue;}
      const tileFullscreen=document.fullscreenElement===m;
      const idle=document.body.classList.contains('is-board-idle')||m.classList.contains('is-idle-unhovered');
      const stripHot=strip.matches(':hover')||strip.matches(':has(:focus-visible)');
      strip.classList.toggle('is-idle-unhovered',idle);
      strip.classList.toggle('is-expanded',!idle&&(tileFullscreen?stripHot:m.matches(':hover')||stripHot));
      strip.classList.toggle('is-tile-fullscreen-strip',tileFullscreen);
      const parent=tileFullscreen?m:workspace;
      if(strip.parentElement!==parent)parent.append(strip);

      const rect=m.getBoundingClientRect();
      const scale=tileFullscreen?1:rect.width/Math.max(1,m.offsetWidth)/boardCamera.scale;
      const left=tileFullscreen?0:(rect.left-board.left)/boardCamera.scale;
      const top=tileFullscreen?0:(rect.top-board.top)/boardCamera.scale;
      const height=m.offsetHeight,count=strip.children.length;
      const fullscreenMode=tileFullscreen?'tile':document.fullscreenElement?'board':'none';
      const signature=`${left},${top},${scale},${height},${count},${m.style.zIndex},${fullscreenMode}`;
      if(strip.dataset.position===signature)continue;
      updates.push({m,strip,signature,height,count,tileFullscreen,left,top,scale});
    }
    // Apply all positions before checking scroll offsets in the resized strips.
    for(const {m,strip,signature,height,count,tileFullscreen,left,top,scale} of updates){
      strip.dataset.position=signature;
      strip.hidden=false;
      // Compress first, then scroll rather than letting bookmarks leave the tile.
      const available=Math.max(24,height-55),gap=count*37>available?2:5;
      const rowHeight=Math.max(24,Math.min(32,(available-4-gap*(count-1))/count));
      strip.style.maxHeight=`${available}px`;
      strip.style.setProperty('--tab-gap',`${gap}px`);
      strip.style.setProperty('--tab-height',`${rowHeight}px`);
      if(tileFullscreen){
        Object.assign(strip.style,{left:'0px',top:'43px',transform:'none',transformOrigin:'left top',zIndex:'10020'});
      }else{
        Object.assign(strip.style,{left:`${left}px`,top:`${top+43*scale}px`,transform:`translateX(-100%) scale(${scale})`,transformOrigin:'right top',zIndex:m.style.zIndex});
      }
    }
    for(const {strip} of updates){
      const selected=strip.querySelector('[aria-selected="true"]')?.parentElement;
      if(selected){
        if(selected.offsetTop<strip.scrollTop)strip.scrollTop=selected.offsetTop;
        else if(selected.offsetTop+selected.offsetHeight>strip.scrollTop+strip.clientHeight)strip.scrollTop=selected.offsetTop+selected.offsetHeight-strip.clientHeight;
      }
    }

  }
  function render(m){
    release(m);
    if(!m._tileTabs||m._tileTabs.items.length<2)return;
    const strip=document.createElement('div');strip.className='tile-tab-strip';strip.setAttribute('role','tablist');strip.setAttribute('aria-label','Tile tabs');strip.setAttribute('aria-orientation','vertical');
    m._tileTabs.items.forEach((item,index)=>{
      const row=document.createElement('div');row.className='tile-tab-bookmark';row.style.setProperty('--tab-color',colors[index%colors.length]);
      const button=document.createElement('button');button.type='button';button.className='tile-tab';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(index===m._tileTabs.active));button.textContent=String(index+1);button.title=`${label(item,index)} · Drag to reorder · Right-click to rename`;button.setAttribute('aria-label',label(item,index));
      if(m._planLocked)button.title=label(item,index);
      else bindReorder(m,strip,button,row,index);
      button.addEventListener('click',()=>switchTo(m,index));
      button.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();if(m._planLocked)return;const current=[...workspace.querySelectorAll('.module')].find(el=>el.dataset.boardObjectId===m.dataset.boardObjectId)||m;const name=window.prompt('Tab name',label(item,index));if(name?.trim()){current._tileTabs.items[index].tabLabel=name.trim().slice(0,40);render(current);notifyBoardChanged('tile-tab-name');}});
      button.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const n=m._tileTabs.items.length;switchTo(m,event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowDown'?1:-1)+n)%n);}});
      const close=document.createElement('button');close.type='button';close.className='tile-tab-close';close.textContent='×';close.title=`Close ${label(item,index)}`;close.setAttribute('aria-label',close.title);close.addEventListener('click',()=>remove(m,index));
      row.append(button,close);strip.append(row);
    });
    strip.addEventListener('pointerdown',event=>event.stopPropagation());
    strip.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    const observer=new MutationObserver(schedule);
    observer.observe(m,geometryAttributes);
    hostObservers.set(m,observer);
    workspace.append(strip);strips.set(m,strip);sizes.observe(m);schedule();
  }
  function restore(m,state){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(!state||!Array.isArray(state.items)||state.items.length<2)return;
    // Inactive pages stay as snapshots: they cannot play audio or run timers.
    const style=getComputedStyle(m);
    m._tileTabs={active:Math.max(0,Math.min(state.items.length-1,Number(state.active)||0)),items:state.items.map(bare),minimum:{...m._resizeMinimum},minimumVersion:4};
    m.classList.add('is-tabbed-tile');render(m);
    const deactivate=m._deactivate,reactivate=m._reactivate,cleanup=m._cleanup;
    m._deactivate=()=>{release(m);deactivate?.();};
    m._reactivate=()=>{reactivate?.();render(m);};
    m._cleanup=()=>{release(m);cleanup?.();};
  }
  function setup(m){
    if(window.ClassConnectPolicy?.student||m.dataset.type==='sticker')return;
    if(m.querySelector(':scope>.module-tab-add'))return;
    const button=document.createElement('button');button.type='button';button.className='module-tab-add';button.title='Add a tab · Drop another tile here to combine';button.setAttribute('aria-label','Add tile tab');
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5V3H3v13h2M7 7h6l2 2h6v12H7Z"/><path d="M14 12v6m-3-3h6"/></svg>';
    button.addEventListener('pointerdown',event=>event.stopPropagation());button.addEventListener('click',event=>{event.stopPropagation();add(m);});m.append(button);
  }
  function dropTarget(source,x,y){
    if(window.ClassConnectPolicy?.student||source._planLocked||source.dataset.type==='sticker')return null;
    let target=null;
    for(const m of workspace.querySelectorAll('.module')){
      if(m===source||m._planLocked||isTilePinned(m)||isTileLocked(m))continue;
      const rect=m.querySelector(':scope>.module-tab-add')?.getBoundingClientRect();
      if(rect&&x>=rect.left-12&&x<=rect.right+12&&y>=rect.top-12&&y<=rect.bottom+12&&(!target||Number(m.style.zIndex)>Number(target.style.zIndex)))target=m;
    }
    workspace.querySelectorAll('.is-tab-drop-target').forEach(m=>m.classList.toggle('is-tab-drop-target',m===target));
    target?.classList.add('is-tab-drop-target');return target;
  }
  window.TeacherTilesTabs=Object.freeze({setup,capture,restore,add,switchTo,merge,dropTarget,render,reorder});
})();
