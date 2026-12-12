function normalizeBoardFrames(value){
  if(!Array.isArray(value))return[];
  return value.slice(0,BOARD_FRAME_LIMIT).map((frame,index)=>{
    const data=frame&&typeof frame==='object'?frame:{};
    const name=String(data.name||'').replace(/\s+/g,' ').trim().slice(0,40)||`Frame ${index+1}`;
    const centerX=Number(data.centerX),centerY=Number(data.centerY),scale=Number(data.scale);
    return{
      id:String(data.id||`frame-${Date.now().toString(36)}-${index}`),
      name,
      centerX:Number.isFinite(centerX)?centerX:BOARD_WIDTH/2,
      centerY:Number.isFinite(centerY)?centerY:BOARD_HEIGHT/2,
      scale:clamp(Number.isFinite(scale)?scale:1,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM)
    };
  });
}

function closeBoardFrameMenu({force=false}={}){
  const isRenaming=Boolean(boardFrameMenu?.querySelector('.board-frame-name-input'));
  if(!boardFrameMenu||(!force&&(boardFrameKeyHeld||boardFrameMenu.matches(':hover')||isRenaming||boardFrameDragId)))return;
  clearTimeout(boardFrameCloseTimer);
  boardFrameMenu.hidden=true;
  boardFrameMenu.setAttribute('aria-hidden','true');
}

function scheduleBoardFrameMenuClose(delay=100){
  clearTimeout(boardFrameCloseTimer);
  boardFrameCloseTimer=setTimeout(()=>closeBoardFrameMenu(),delay);
}

function openBoardFrameMenu(){
  if(!boardFrameMenu)return;
  clearTimeout(boardFrameCloseTimer);
  boardFrameMenu.hidden=false;
  boardFrameMenu.setAttribute('aria-hidden','false');
}

function nextBoardFrameName(){
  const used=new Set(boardFrames.map(frame=>frame.name));
  for(let number=1;number<=BOARD_FRAME_LIMIT;number++)if(!used.has(`Frame ${number}`))return`Frame ${number}`;
  return`Frame ${boardFrames.length+1}`;
}

function jumpToBoardFrame(frame){
  if(!frame)return;
  const centerX=Number(frame.centerX),centerY=Number(frame.centerY);
  boardCamera.scale=clamp(Number(frame.scale)||1,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  boardCamera.x=innerWidth/2-(Number.isFinite(centerX)?centerX:BOARD_WIDTH/2)*boardCamera.scale;
  boardCamera.y=innerHeight/2-(Number.isFinite(centerY)?centerY:BOARD_HEIGHT/2)*boardCamera.scale;
  boardZoomIntentPercent=Math.round(boardCamera.scale*100);
  applyBoardCamera();
  showZoomIndicator(boardCamera.scale,{precise:false});
  clearTimeout(boardFrameJumpTimer);
  workspace.classList.remove('is-frame-jump');
  void workspace.offsetWidth;
  workspace.classList.add('is-frame-jump');
  boardFrameJumpTimer=setTimeout(()=>workspace.classList.remove('is-frame-jump'),190);
}

function beginBoardFrameRename(frame,button){
  clearTimeout(Number(button.dataset.jumpTimer)||0);
  const input=document.createElement('input');
  input.type='text';
  input.maxLength=40;
  input.className='board-frame-name-input';
  input.value=frame.name;
  input.setAttribute('aria-label',`Rename ${frame.name}`);
  button.replaceWith(input);
  let finished=false;
  const commit=()=>{
    if(finished)return;
    finished=true;
    const next=input.value.replace(/\s+/g,' ').trim().slice(0,40)||frame.name;
    if(next!==frame.name){frame.name=next;persistBoardFrameChange('board-frame-rename')}
    renderBoardFrames();
  };
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();input.blur()}
    if(event.key==='Escape'){event.preventDefault();input.value=frame.name;input.blur()}
    event.stopPropagation();
  });
  input.addEventListener('blur',commit,{once:true});
  input.focus({preventScroll:true});
  input.select();
}

function persistBoardFrameChange(reason){
  notifyBoardChanged(reason);
  const save=window.TeacherTilesCloudBoards?.save;
  if(typeof save==='function'){
    Promise.resolve(save()).catch(error=>console.warn('TeacherTiles could not save board frames immediately',error));
  }
}

function renderBoardFrames(){
  if(!boardFrameList)return;
  boardFrameList.replaceChildren();
  boardFrames.forEach((frame,index)=>{
    const row=document.createElement('div');
    row.className='board-frame-row';
    row.dataset.frameId=frame.id;
    row.style.setProperty('animation-delay',`${index*18}ms`);
    const drag=document.createElement('button');
    drag.type='button';
    drag.className='board-frame-drag';
    drag.draggable=true;
    drag.title=`Drag to reorder ${frame.name}`;
    drag.setAttribute('aria-label',drag.title);
    drag.innerHTML='<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
    drag.addEventListener('click',event=>event.preventDefault());
    drag.addEventListener('dragstart',event=>{
      boardFrameDragId=frame.id;
      row.classList.add('is-dragging');
      boardFrameList.classList.add('is-reordering');
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('text/plain',frame.id);
      try{event.dataTransfer.setDragImage(row,18,Math.min(20,row.offsetHeight/2))}catch{}
    });
    drag.addEventListener('dragend',()=>{
      row.classList.remove('is-dragging');
      boardFrameList.classList.remove('is-reordering');
      boardFrameList.querySelectorAll('.board-frame-row').forEach(item=>item.classList.remove('is-drop-before','is-drop-after'));
      boardFrameDragId='';
      scheduleBoardFrameMenuClose(120);
    });
    const button=document.createElement('button');
    button.type='button';
    button.className='board-frame-button';
    button.textContent=frame.name;
    button.title=`Jump to ${frame.name} · Double-click to rename`;
    button.addEventListener('click',event=>{
      if(event.detail===0){jumpToBoardFrame(frame);return}
      clearTimeout(Number(button.dataset.jumpTimer)||0);
      const timer=setTimeout(()=>jumpToBoardFrame(frame),220);
      button.dataset.jumpTimer=String(timer);
    });
    button.addEventListener('dblclick',event=>{
      event.preventDefault();
      event.stopPropagation();
      beginBoardFrameRename(frame,button);
    });
    const remove=document.createElement('button');
    remove.type='button';
    remove.className='board-frame-delete';
    remove.title=`Delete ${frame.name}`;
    remove.setAttribute('aria-label',`Delete ${frame.name}`);
    remove.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    remove.addEventListener('click',()=>{
      boardFrames=boardFrames.filter(item=>item.id!==frame.id);
      renderBoardFrames();
      persistBoardFrameChange('board-frame-delete');
    });
    row.append(drag,button,remove);
    boardFrameList.appendChild(row);
  });
  if(boardFrameEmpty)boardFrameEmpty.hidden=boardFrames.length>0;
  if(boardFrameCount)boardFrameCount.textContent=`${boardFrames.length} / ${BOARD_FRAME_LIMIT}`;
  if(boardFrameCapture){
    const full=boardFrames.length>=BOARD_FRAME_LIMIT;
    boardFrameCapture.disabled=full;
    const strong=boardFrameCapture.querySelector('strong');
    const small=boardFrameCapture.querySelector('small');
    if(strong)strong.textContent=full?'Frame limit reached':'Capture frame';
    if(small)small.textContent=full?'Delete a frame to capture another.':'Save the current board view';
  }
}

function isVisibleTypingTarget(target){
  if(!isTypingTarget(target)||!(target instanceof HTMLElement)||!target.isConnected)return false;
  if(target.closest('[hidden],[aria-hidden="true"]'))return false;
  const style=getComputedStyle(target);
  if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')return false;
  return target.getClientRects().length>0;
}

function resetBoardFrameHotkey({blurTypingFocus=false}={}){
  boardFrameKeyHeld=false;
  clearTimeout(boardFrameCloseTimer);
  closeBoardFrameMenu({force:true});
  if(!blurTypingFocus)return;
  const active=document.activeElement;
  if(active instanceof HTMLElement&&isTypingTarget(active))active.blur();
}

function drawBoardMinimap(){
  boardMinimapFrame=0;
  if(!boardMinimap?.classList.contains('is-visible')||!boardMinimapCanvas)return;
  const ctx=boardMinimapCanvas.getContext('2d');
  if(!ctx)return;
  const width=boardMinimapCanvas.width,height=boardMinimapCanvas.height,pad=12;
  const scale=Math.min((width-pad*2)/BOARD_WIDTH,(height-pad*2)/BOARD_HEIGHT);
  const boardWidth=BOARD_WIDTH*scale,boardHeight=BOARD_HEIGHT*scale;
  const ox=(width-boardWidth)/2,oy=(height-boardHeight)/2;
  const bodyStyle=getComputedStyle(document.body);
  const background=bodyStyle.getPropertyValue('--bg').trim()||'#edf1f5';
  const surface=bodyStyle.getPropertyValue('--surface-solid').trim()||'#ffffff';
  const accent=bodyStyle.getPropertyValue('--accent').trim()||'#4c8ed9';
  const text=bodyStyle.getPropertyValue('--text').trim()||'#17191d';
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle=surface;ctx.fillRect(0,0,width,height);
  ctx.fillStyle=background;ctx.fillRect(ox,oy,boardWidth,boardHeight);

  for(const module of workspace.querySelectorAll('.module')){
    const left=Number.parseFloat(module.style.left)||module.offsetLeft;
    const top=Number.parseFloat(module.style.top)||module.offsetTop;
    const moduleWidth=tileDisplayWidth(module);
    const moduleHeight=tileDisplayHeight(module);
    ctx.globalAlpha=module.dataset.type==='sticker'?.62:.82;
    ctx.fillStyle=module.dataset.type==='sticker'?'#f2b84b':accent;
    ctx.fillRect(ox+left*scale,oy+top*scale,Math.max(3,moduleWidth*scale),Math.max(3,moduleHeight*scale));
  }
  ctx.globalAlpha=1;

  const bounds=visibleBoardBounds();
  const left=clamp(bounds.left,0,BOARD_WIDTH);
  const top=clamp(bounds.top,0,BOARD_HEIGHT);
  const right=clamp(bounds.right,0,BOARD_WIDTH);
  const bottom=clamp(bounds.bottom,0,BOARD_HEIGHT);
  ctx.fillStyle='rgba(255,255,255,.13)';
  ctx.strokeStyle=text;
  ctx.lineWidth=4;
  ctx.fillRect(ox+left*scale,oy+top*scale,Math.max(8,(right-left)*scale),Math.max(8,(bottom-top)*scale));
  ctx.strokeRect(ox+left*scale,oy+top*scale,Math.max(8,(right-left)*scale),Math.max(8,(bottom-top)*scale));
  ctx.strokeStyle='rgba(255,255,255,.62)';
  ctx.lineWidth=1.5;
  ctx.strokeRect(ox+left*scale+2,oy+top*scale+2,Math.max(4,(right-left)*scale-4),Math.max(4,(bottom-top)*scale-4));
}

function requestBoardMinimapDraw(){
  if(boardMinimapFrame||!boardMinimap?.classList.contains('is-visible'))return;
  boardMinimapFrame=requestAnimationFrame(drawBoardMinimap);
}

function showBoardMinimap(){
  if(!boardMinimap)return;
  clearTimeout(boardMinimapHideTimer);
  boardMinimap.classList.add('is-visible');
  boardMinimap.setAttribute('aria-hidden','false');
  requestBoardMinimapDraw();
}

function beginBoardMinimapDelay(){
  clearTimeout(boardMinimapShowTimer);
  clearTimeout(boardMinimapHideTimer);
  boardMinimapShowTimer=setTimeout(showBoardMinimap,900);
}

function scheduleBoardMinimapHide(delay=1100){
  clearTimeout(boardMinimapShowTimer);
  clearTimeout(boardMinimapHideTimer);
  boardMinimapShowTimer=0;
  boardMinimapHideTimer=setTimeout(()=>{
    boardMinimap?.classList.remove('is-visible');
    boardMinimap?.setAttribute('aria-hidden','true');
  },delay);
}

function centerBoardFromMinimapPointer(event){
  if(!boardMinimapCanvas)return;
  const rect=boardMinimapCanvas.getBoundingClientRect();
  const canvasX=(event.clientX-rect.left)/rect.width*boardMinimapCanvas.width;
  const canvasY=(event.clientY-rect.top)/rect.height*boardMinimapCanvas.height;
  const x=clamp((canvasX-12)/(boardMinimapCanvas.width-24),0,1)*BOARD_WIDTH;
  const y=clamp((canvasY-12)/(boardMinimapCanvas.height-24),0,1)*BOARD_HEIGHT;
  boardCamera.x=innerWidth/2-x*boardCamera.scale;
  boardCamera.y=innerHeight/2-y*boardCamera.scale;
  applyBoardCamera();
}

function showZoomIndicator(scale=boardCamera.scale,{precise=boardZoomPrecision}={}){
  if(!zoomIndicator)return;
  zoomIndicator.replaceChildren();
  const value=document.createElement('strong');
  value.textContent=`${Math.round(scale*100)}%`;
  zoomIndicator.appendChild(value);
  if(precise){
    const hint=document.createElement('small');
    hint.textContent='SHIFT · 1% STEPS';
    zoomIndicator.appendChild(hint);
  }
  zoomIndicator.classList.toggle('is-precise',precise);
  zoomIndicator.classList.add('is-visible');
  clearTimeout(zoomIndicatorTimer);
  if(!precise)zoomIndicatorTimer=setTimeout(()=>zoomIndicator.classList.remove('is-visible'),720);
}

function clampBoardCamera(){
  const scaledW=BOARD_WIDTH*boardCamera.scale;
  const scaledH=BOARD_HEIGHT*boardCamera.scale;
  const minX=Math.min(BOARD_OVERSCROLL,innerWidth-scaledW-BOARD_OVERSCROLL);
  const minY=Math.min(BOARD_OVERSCROLL,innerHeight-scaledH-BOARD_OVERSCROLL);
  boardCamera.x=clamp(boardCamera.x,minX,BOARD_OVERSCROLL);
  boardCamera.y=clamp(boardCamera.y,minY,BOARD_OVERSCROLL);
}

function renderedBoardCameraOffset(){
  const pixelRatio=window.devicePixelRatio||1;
  return{
    x:Math.round(boardCamera.x*pixelRatio)/pixelRatio,
    y:Math.round(boardCamera.y*pixelRatio)/pixelRatio
  };
}

function isTilePinned(m){return Boolean(m&&m.dataset.tilePinned==='true')}

function syncTilePinControl(m){
  if(!m)return;
  const button=m.querySelector('.module-pin-action');
  const pinned=isTilePinned(m);
  m.querySelector(':scope>.module-pin')?.setAttribute('aria-pressed',String(pinned||isTileLocked(m)));
  m.classList.toggle('is-tile-pinned',pinned);
  if(!button)return;
  button.setAttribute('aria-pressed',String(pinned));
  button.setAttribute('aria-label',pinned?'Unpin tile from camera':'Pin tile to camera');
  button.title=pinned?'Unpin tile':'Pin tile';
  button.querySelector('span').textContent=pinned?'Unpin':'Pin';
}

function snapScreenCoordinate(value){
  const pixelRatio=window.devicePixelRatio||1;
  return Math.round(Number(value)*pixelRatio)/pixelRatio;
}

function capturePinnedTileScreenAnchor(m){
  if(!m?.isConnected)return;
  const rect=m.getBoundingClientRect();
  m.dataset.pinScreenX=String(snapScreenCoordinate(rect.left+rect.width/2));
  m.dataset.pinScreenY=String(snapScreenCoordinate(rect.top+rect.height/2));
}

function tileUniformScale(m){return clamp(Number(m?.dataset.uniformScale)||1,.85,1);}

function tileDisplayWidth(m){return m.offsetWidth*tileUniformScale(m);}

function tileDisplayHeight(m){return m.offsetHeight*tileUniformScale(m);}

function setTileUniformScale(m,value=1){
  const scale=clamp(Number(value)||1,.85,1);
  if(scale<.999)m.dataset.uniformScale=String(scale);else delete m.dataset.uniformScale;
  m.style.scale=String(scale/(isTilePinned(m)?Math.max(.05,boardCamera.scale):1));
}

function fitTileDisplaySize(m,width,height){
  const safe=m._resizeMinimum;
  if(!safe){m.style.width=width+'px';m.style.height=height+'px';setTileUniformScale(m);return;}
  width=Math.max(safe.width*.85,width);height=Math.max(safe.height*.85,height);
  const scale=Math.min(1,width/safe.width,height/safe.height);
  m.style.width=width/scale+'px';m.style.height=height/scale+'px';setTileUniformScale(m,scale);
}

function moduleViewportScale(m){
  if(m?._presentationViewportScale)return m._presentationViewportScale();
  if(!m)return Math.max(.05,boardCamera.scale||1);
  if(document.fullscreenElement===m)return 1;
  if(isTilePinned(m))return tileUniformScale(m);
  return Math.max(.05,boardCamera.scale||1)*tileUniformScale(m);
}

function syncPinnedTileToCamera(m,rendered=renderedBoardCameraOffset()){
  if(!m?.isConnected||m._tileFullscreenGeometry||document.fullscreenElement===m)return;
  if(!isTilePinned(m)){
    setTileUniformScale(m,tileUniformScale(m));
    syncTilePinControl(m);
    return;
  }
  let screenX=Number(m.dataset.pinScreenX),screenY=Number(m.dataset.pinScreenY);
  if(!Number.isFinite(screenX)||!Number.isFinite(screenY)){
    capturePinnedTileScreenAnchor(m);
    screenX=Number(m.dataset.pinScreenX);screenY=Number(m.dataset.pinScreenY);
  }
  const currentScale=Math.max(.05,boardCamera.scale||1);
  m.style.left=`${(screenX-rendered.x)/currentScale-m.offsetWidth/2}px`;
  m.style.top=`${(screenY-rendered.y)/currentScale-m.offsetHeight/2}px`;
  m.style.scale=String(tileUniformScale(m)/currentScale);
  syncTilePinControl(m);
}

function syncPinnedTilesToCamera(rendered=renderedBoardCameraOffset()){
  const pinned=[...workspace.querySelectorAll('.module[data-tile-pinned="true"]')];
  workspace.classList.toggle('has-pinned-tiles',pinned.length>0);
  pinned.forEach(m=>syncPinnedTileToCamera(m,rendered));
}

function setTilePinned(m,pinned){
  if(!m?.isConnected)return;
  const next=Boolean(pinned);
  if(next===isTilePinned(m)){syncTilePinControl(m);return}
  const rect=m.getBoundingClientRect();
  const screenX=rect.left+rect.width/2,screenY=rect.top+rect.height/2;
  const rendered=renderedBoardCameraOffset();
  if(next){
    clearSnapGroupMember(m,{notify:false});
    m.dataset.tilePinned='true';
    m.dataset.pinScreenX=String(snapScreenCoordinate(screenX));
    m.dataset.pinScreenY=String(snapScreenCoordinate(screenY));
    delete m.dataset.pinBaseScale;
    bringToFront(m);
    syncPinnedTileToCamera(m,rendered);
  }else{
    delete m.dataset.tilePinned;delete m.dataset.pinScreenX;delete m.dataset.pinScreenY;delete m.dataset.pinBaseScale;
    setTileUniformScale(m,tileUniformScale(m));
    const scale=Math.max(.05,boardCamera.scale||1);
    m.style.left=`${(screenX-rendered.x)/scale-tileDisplayWidth(m)/2}px`;
    m.style.top=`${(screenY-rendered.y)/scale-tileDisplayHeight(m)/2}px`;
    syncTilePinControl(m);
  }
  syncPinnedTilesToCamera(rendered);
  layoutTileOptionControls(m);
  notifyBoardChanged(next?'pin':'unpin');
}

function applyBoardCamera(){
  clampBoardCamera();
  const rendered=renderedBoardCameraOffset();
  workspace.style.transform=`translate(${rendered.x}px,${rendered.y}px) scale(${boardCamera.scale})`;
  workspace.style.setProperty('--board-zoom',boardCamera.scale);
  workspace.style.setProperty('--board-edge-width',`${2.5/boardCamera.scale}px`);
  syncPinnedTilesToCamera(rendered);
  requestAnimationFrame(()=>updateWorkspaceEmptyState());
  requestBoardMinimapDraw();
  notifyBoardChanged('camera');
}

function screenToBoard(clientX,clientY){
  const rendered=renderedBoardCameraOffset();
  return{x:(clientX-rendered.x)/boardCamera.scale,y:(clientY-rendered.y)/boardCamera.scale};
}

function visibleBoardBounds(){
  const tl=screenToBoard(0,0),br=screenToBoard(innerWidth,innerHeight);
  return{left:tl.x,top:tl.y,right:br.x,bottom:br.y};
}

function centerBoardCamera(){
  boardCamera.x=(innerWidth-BOARD_WIDTH*boardCamera.scale)/2;
  boardCamera.y=(innerHeight-BOARD_HEIGHT*boardCamera.scale)/2;
  applyBoardCamera();
}

function isSpaceTypingTarget(target){if(target instanceof Element&&target.closest('summary,.dreidel-spin,.menorah-candle'))return true;const field=target instanceof Element?target.closest('input,textarea,[contenteditable]:not([contenteditable="false"])'):null;return !!field&&!(field.dataset.textEditMode==='double'&&!field.classList.contains('module-text-edit-active'))&&(!(field instanceof HTMLInputElement)||!['button','submit','reset','checkbox','radio','range','color','file','image','hidden'].includes(field.type))}

function beginBoardPan(e){
  closeMenu();
  e.preventDefault();
  workspace.classList.add('is-panning');
  workspace.setPointerCapture(e.pointerId);
  const sx=e.clientX,sy=e.clientY,startX=boardCamera.x,startY=boardCamera.y;
  let minimapDelayStarted=false;
  const move=ev=>{
    if(!minimapDelayStarted&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>=5){
      minimapDelayStarted=true;
      beginBoardMinimapDelay();
    }
    boardCamera.x=startX+(ev.clientX-sx);
    boardCamera.y=startY+(ev.clientY-sy);
    applyBoardCamera();
  };
  const end=()=>{
    workspace.classList.remove('is-panning');
    scheduleBoardMinimapHide();
    workspace.removeEventListener('pointermove',move);
    workspace.removeEventListener('pointerup',end);
    workspace.removeEventListener('pointercancel',end);
  };
  workspace.addEventListener('pointermove',move);
  workspace.addEventListener('pointerup',end);
  workspace.addEventListener('pointercancel',end);
}

function boardKeyboardPanBlocked(space=false){
  if(document.body.classList.contains('presentations-open'))return true;
  if(space?isSpaceTypingTarget(document.activeElement):isTypingTarget(document.activeElement))return true;
  const shop=document.getElementById('shop-modal');
  if(shop&&!shop.hidden)return true;
  const profile=document.getElementById('profile-modal');
  if(profile&&!profile.hidden)return true;
  const settings=document.getElementById('settings-modal');
  if(settings&&!settings.hidden)return true;
  const boards=document.getElementById('boards-view');
  if(boards&&!boards.hidden)return true;
  return false;
}

function stopBoardKeyboardPan(){
  boardPanKeys.clear();
  if(boardKeyboardPanFrame)cancelAnimationFrame(boardKeyboardPanFrame);
  boardKeyboardPanFrame=0;
  boardKeyboardPanTime=0;
  workspace.classList.remove('is-keyboard-panning');
}

function runBoardKeyboardPan(now){
  if(!boardPanKeys.size||boardKeyboardPanBlocked()){stopBoardKeyboardPan();return}
  if(!boardKeyboardPanTime)boardKeyboardPanTime=now;
  const dt=Math.min(.04,(now-boardKeyboardPanTime)/1000);
  boardKeyboardPanTime=now;
  let dx=0,dy=0;
  for(const key of boardPanKeys){
    const dir=boardPanKeyDirection[key];
    if(dir){dx+=dir[0];dy+=dir[1]}
  }
  if(dx||dy){
    if(dx&&dy){const inv=Math.SQRT1_2;dx*=inv;dy*=inv}
    boardCamera.x+=dx*BOARD_KEYBOARD_PAN_SPEED*dt;
    boardCamera.y+=dy*BOARD_KEYBOARD_PAN_SPEED*dt;
    applyBoardCamera();
  }
  boardKeyboardPanFrame=requestAnimationFrame(runBoardKeyboardPan);
}

function startBoardKeyboardPan(key){
  boardPanKeys.add(key);
  workspace.classList.add('is-keyboard-panning');
  if(!boardKeyboardPanFrame){
    boardKeyboardPanTime=0;
    boardKeyboardPanFrame=requestAnimationFrame(runBoardKeyboardPan);
  }
}

function beginBoardSelection(e){
  if(e.button!==0||!e.shiftKey||e.target!==workspace)return;
  closeMenu();
  e.preventDefault();
  workspace.setPointerCapture(e.pointerId);
  const sx=e.clientX,sy=e.clientY;
  const base=new Set(selectedModules);
  let dragging=false;

  const draw=ev=>{
    const left=Math.min(sx,ev.clientX),top=Math.min(sy,ev.clientY);
    const right=Math.max(sx,ev.clientX),bottom=Math.max(sy,ev.clientY);
    Object.assign(selectionMarquee.style,{left:`${left}px`,top:`${top}px`,width:`${right-left}px`,height:`${bottom-top}px`});
    const hits=[];
    for(const m of workspace.querySelectorAll('.module')){
      const r=m.getBoundingClientRect();
      if(r.right>=left&&r.left<=right&&r.bottom>=top&&r.top<=bottom)hits.push(m);
    }
    clearSelection();
    for(const m of base)selectModule(m);
    for(const m of hits)selectModule(m);
  };

  const move=ev=>{
    if(!dragging&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<4)return;
    if(!dragging){dragging=true;selectionMarquee.hidden=false;document.body.classList.add('is-board-selecting')}
    draw(ev);
  };
  const cleanup=()=>{
    selectionMarquee.hidden=true;
    selectionMarquee.style.width='0px';
    selectionMarquee.style.height='0px';
    document.body.classList.remove('is-board-selecting');
    workspace.removeEventListener('pointermove',move);
    workspace.removeEventListener('pointerup',end);
    workspace.removeEventListener('pointercancel',cancel);
  };
  const end=ev=>{if(dragging)draw(ev);cleanup()};
  const cancel=()=>cleanup();
  workspace.addEventListener('pointermove',move);
  workspace.addEventListener('pointerup',end);
  workspace.addEventListener('pointercancel',cancel);
}

function cloneBoardClipboardValue(value){
  if(typeof structuredClone==='function'){
    try{return structuredClone(value)}catch{}
  }
  return JSON.parse(JSON.stringify(value));
}

function selectedBoardModules(){
  return [...workspace.querySelectorAll('.module')]
    .filter(module=>selectedModules.has(module))
    .sort((a,b)=>(Number(a.style.zIndex)||0)-(Number(b.style.zIndex)||0));
}

function copyBoardSelection(){
  const modules=selectedBoardModules();
  if(!modules.length)return false;
  const objects=modules.map(serializeBoardModule).filter(Boolean);
  if(!objects.length)return false;
  boardClipboard={
    schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
    objects:cloneBoardClipboardValue(objects)
  };
  boardClipboardPasteCount=0;
  return true;
}

function boardDuplicateOffset(objects,distance=34){
  if(!objects.length)return{x:distance,y:distance};
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const object of objects){
    const t=object?.transform||{};
    const l=Number(t.left)||0;
    const tt=Number(t.top)||0;
    const w=Math.max(1,Number(t.width)||160);
    const h=Math.max(1,Number(t.height)||120);
    left=Math.min(left,l);top=Math.min(top,tt);right=Math.max(right,l+w);bottom=Math.max(bottom,tt+h);
  }
  let x=distance,y=distance;
  if(right+x>BOARD_WIDTH&&left-distance>=0)x=-distance;
  if(bottom+y>BOARD_HEIGHT&&top-distance>=0)y=-distance;
  return{x,y};
}

function duplicateBoardObjects(objects,{distance=34,record=true}={}){
  if(!Array.isArray(objects)||!objects.length)return[];
  const source=cloneBoardClipboardValue(objects);
  const offset=boardDuplicateOffset(source,distance);
  const snapGroupCounts=new Map();
  for(const state of source){
    const id=state?.dataset?.snapGroup;
    if(id)snapGroupCounts.set(id,(snapGroupCounts.get(id)||0)+1);
  }
  const duplicatedSnapGroups=new Map();
  const states=source.map(state=>{
    const next=cloneBoardClipboardValue(state);
    next.id=makeBoardObjectId();
    delete next.zIndex;
    const priorGroup=next?.dataset?.snapGroup;
    if(priorGroup){
      if((snapGroupCounts.get(priorGroup)||0)<2)delete next.dataset.snapGroup;
      else{
        if(!duplicatedSnapGroups.has(priorGroup))duplicatedSnapGroups.set(priorGroup,makeSnapGroupId());
        next.dataset.snapGroup=duplicatedSnapGroups.get(priorGroup);
      }
    }
    const t=next.transform||{};
    const width=Math.max(1,Number(t.width)||160);
    const height=Math.max(1,Number(t.height)||120);
    next.transform={
      ...t,
      left:clamp((Number(t.left)||0)+offset.x,0,BOARD_WIDTH-width),
      top:clamp((Number(t.top)||0)+offset.y,0,BOARD_HEIGHT-height),
      width,
      height
    };
    return next;
  });

  const created=[];
  withBoardChangesSuspended(()=>{
    for(const state of states){
      try{
        const module=restoreTeacherTilesBoardObject(state);
        if(module){bringToFront(module);created.push(module)}
      }catch(error){
        console.warn('TeacherTiles could not duplicate board object',state?.type,error);
      }
    }
  });

  if(!created.length)return[];
  normalizeSnapGroups();
  selectModules(created);
  if(record)recordHistory({type:'add',elements:created});
  updateWorkspaceEmptyState();
  return created;
}

function pasteBoardClipboard(){
  if(!boardClipboard?.objects?.length)return[];
  boardClipboardPasteCount+=1;
  return duplicateBoardObjects(boardClipboard.objects,{distance:34*Math.min(boardClipboardPasteCount,8)});
}

function duplicateBoardSelection(){
  const modules=selectedBoardModules();
  if(!modules.length)return[];
  const objects=modules.map(serializeBoardModule).filter(Boolean);
  return duplicateBoardObjects(objects,{distance:34});
}

function keepTileMenuOnScreen(){
  const viewport=window.visualViewport;
  const left=viewport?.offsetLeft||0,top=viewport?.offsetTop||0,width=viewport?.width||innerWidth,height=viewport?.height||innerHeight;
  menu.style.setProperty('--tile-menu-available-width',`${Math.max(0,width-16)}px`);
  menu.style.setProperty('--tile-menu-available-height',`${Math.max(0,height-16)}px`);
  if(!menu.classList.contains('is-open'))return;
  menu.style.left=`${Math.max(left+8,Math.min(parseFloat(menu.style.left)||left+8,left+width-menu.offsetWidth-8))}px`;
  menu.style.top=`${Math.max(top+8,Math.min(parseFloat(menu.style.top)||top+8,top+height-menu.offsetHeight-8))}px`;
}

function menuCategoryLabel(category){
  if(category.startsWith('holiday:'))return menuHolidays[Number(category.slice(8))];
  if(category==='classconnect')return 'ClassConnect';
  if(category==='pbis'||category==='sel')return category.toUpperCase();
  const text=menu.querySelector('[data-category-drawer-filter="'+category+'"]')?.textContent.trim()||category;
  return text.toLowerCase().replace(/(^|\s)\p{L}/gu,c=>c.toUpperCase());
}

function normalizeMenuSearch(value=''){
  return value.toLowerCase().replace(/[-‐‑–—]/g,' ').trim().replace(/\s+/g,' ');
}

function menuItemPassesFilters(item){return item.dataset.tileDisabled!=='true'&&(window.TeacherTilesTileFilters?.matches(item)??true);}
function menuTileMatches(item,id){
  if(id==='favorites')return menuFavorites.has(menuItemKey(item));
  return (item.dataset.category||'').split(/\s+/).includes(id);
}

function menuHasSubscription(){
  const state=window.TeacherTilesAccount?.state;
  return Boolean(state?.subscriptionActive||state?.subscriptionOverride);
}
function menuViewKey(){return menuGroup?.id||'home';}
function browseMenu(group,category='all',back=false){
  const list=menu.querySelector('.context-menu__list');
  if(!back)menuScrollPositions.set(menuViewKey(),list.scrollTop);
  menuGroup=group;
  menuSearch.value='';
  setMenuCategory(category);
  if(back)list.scrollTop=menuScrollPositions.get(menuViewKey())||0;
  (menuBack.hidden?menuSearch:menuBack).focus({preventScroll:true});
}
function backInMenu(){
  if(menuSearch.value){clearMenuSearch();menuSearch.focus();return;}
  browseMenu(activeMenuCategory!=='all'&&menuGroup?.children?menuGroup:null,'all',true);
}
function menuGlyph(path){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
}
// Consistent line art, independent of which tiles pass the current filters.
const menuSubjectSymbols={
  games:'M8 6h8q4 0 5 6l1 6q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-6q1-6 5-6ZM6 11h4M8 9v4m7-1h.1m2.9-2h.1',
  accessibility:'M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM3 8l9 2 9-2m-9 2v5m0 0-4 7m4-7 4 7',
  audio:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  classconnect:'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2m0-18a4 4 0 0 1 0 8m2 3q4 1 4 6',
  media:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM10 8v8l6-4z',
  text:'M4 8V4h16v4m-8-4v16m-4 0h8',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 3',
  tools:'M21 4l-5 5-2-2 5-5a6 6 0 0 0-8 8l-8 8a2 2 0 0 0 3 3l8-8a6 6 0 0 0 7-9Z',
  basics:'M3 3h7v7H3zM3 14h7v7H3zM14 14h7v7h-7zM17 3v7m-3-3.5h7',
  planning:'M5 4h15v17H5zM9 4v17M3 8h3m-3 5h3m-3 4h3m6-9h5m-5 4h3',
  misc:'M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM13 9l4-7 4 7zM2 14h7v7H2zm11 3 4-4 4 4-4 4z',
  art:'M12 2a10 10 0 0 0 0 20c4 0-1-6 4-6 8 0 7-14-4-14ZM7 10h.3M11 6.8h.3M16 8h.3M6.5 14.5h.3',
  geography:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z',
  language:'M2 5h12M8 2v3M3 17q8-4 9-12M5 9l5 6m2 6 5-12 5 12m-8-4h6',
  literacy:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  math:'M3 7h7M6.5 3.5v7M14 7h7M4 15l5 5m0-5-5 5m10-4h7m-7 4h7',
  music:'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Zm11-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
  pbis:'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM7 16l-1 6 6-2 6 2-1-6M9 10l2 2 4-4',
  science:'M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  sel:'M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z',
  'holiday:0':'M12 2 6 9h3l-5 6h3l-5 5h20l-5-5h3l-5-6h3ZM12 20v2',
  'holiday:1':'M12 2v19m-5 0h10M3 6q0 11 9 11t9-11M6 6q0 8 6 8t6-8M9 6q0 5 3 5t3-5',
  'holiday:2':'M3 20V11a9 9 0 0 1 18 0v9l-5-3-4 4-4-4zM9 10v1m6-1v1',
  'holiday:3':'M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z',
  'holiday:4':'M12 12C1 4 9 0 12 4c3-4 11 0 0 8 8-11 12-3 8 0 4 3 0 11-8 0-8 11-12 3-8 0-4-3 0-11 8 0Zm0 0q0 7 4 10',
  'holiday:5':'M4 21 16 9M6 19C-2 4 14 6 21 2c-2 7 1 23-15 17Zm5-5V9m0 5h5'
};
function categorySticker(key,path){
  const shades={all:'#ccd2e0',favorites:'#ebd49e',featured:'#bcd9cc',basic:'#bfceeb',plan:'#d2c9e5',
    academics:'#bbd9db',holidays:'#e6c2c9',activities:'#e6c9b1'};
  // A second stroke makes a continuous white die-cut edge even on open line icons.
  const tint=shades[key]||'#cdd6e5';
  return '<svg viewBox="-3 -3 30 30" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+
    '<path d="'+path+'" stroke="white" fill="white" stroke-width="5.2"/>'+
    '<path d="'+path+'" stroke="#393c50" fill="'+tint+'" stroke-width="1.85"/></svg>';
}
function menuCategoryGrid(items){
  const nav=document.createElement('nav');
  nav.className='tile-browser-grid';
  nav.setAttribute('aria-label',menuGroup?'Subcategories':'Tile categories');
  const counts=new Map();
  for(const item of items)for(const id of item.dataset.category.split(/\s+/))counts.set(id,(counts.get(id)||0)+1);
  const filtered=window.TeacherTilesTileFilters?.active||menuItems.some(item=>item.dataset.tileDisabled==='true');
  function add(group,id){
    const child=!!id;
    const key=id||group.id;
    const label=child?menuCategoryLabel(id):group.label;
    const wrap=document.createElement('div');
    wrap.className='tile-browser-choice';
    const button=document.createElement('button');
    button.type='button';
    button.dataset.browse=key;
    button.className='tile-browser-button';
    const picture=document.createElement('span');
    picture.className='tile-browser-symbol';
    picture.innerHTML=categorySticker(key,menuSubjectSymbols[key]||group.path);
    const name=document.createElement('span');
    name.textContent=label;
    button.append(picture,name);
    button.onclick=()=>browseMenu(group,child?id:group.children?'all':key);
    wrap.append(button);
    if(child){
      const star=document.createElement('button');
      const favorite=menuFavoriteCategories.has(id);
      star.type='button';star.dataset.categoryFavorite=id;
      star.title=(favorite?'Remove ':'Add ')+label+(favorite?' from':' to')+' favorite categories';
      star.setAttribute('aria-label',star.title);
      star.setAttribute('aria-pressed',String(favorite));
      star.innerHTML=menuGlyph('m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1z');
      wrap.append(star);
    }
    nav.append(wrap);
  }
  if(menuGroup){
    const children=[...menuGroup.children];
    if(menuGroup.id==='all')children.sort((a,b)=>menuCategoryLabel(a).localeCompare(menuCategoryLabel(b)));
    children.sort((a,b)=>Number(menuFavoriteCategories.has(b))-Number(menuFavoriteCategories.has(a)));
    for(const id of children)if(counts.has(id)||!filtered)add(menuGroup,id);
  }else{
    for(const group of menuGroups){
      if(group.id==='featured'&&menuHasSubscription())continue;
      if(group.children&&filtered&&!group.children.some(id=>counts.has(id)))continue;
      add(group);
    }
  }
  return nav;
}
function syncMenuResetSize(){
  const width=parseFloat(menu.style.getPropertyValue('--tile-menu-width'))||620,height=parseFloat(menu.style.getPropertyValue('--tile-menu-height'))||530;
  menuResetSize.hidden=Math.abs(width-620)<1&&Math.abs(height-530)<1;
}

function sizeTileMenu(width,height){
  const rect=menu.getBoundingClientRect();
  const w=Math.max(0,Math.min(width,Math.max(0,innerWidth-rect.left-8))),h=Math.max(0,Math.min(height,Math.max(0,innerHeight-rect.top-8)));
  menu.style.setProperty('--tile-menu-width',`${w}px`);menu.style.setProperty('--tile-menu-height',`${h}px`);syncMenuResetSize();
}

function saveTileMenuSize(){try{const rect=menu.getBoundingClientRect();localStorage.setItem('teacherTiles.menuSize.v1',JSON.stringify({width:rect.width,height:rect.height}))}catch{}}

function menuSearchRank(item,query){
  if(!query)return 0;
  const name=normalizeMenuSearch(item.querySelector('strong')?.textContent||'');
  const aliases=normalizeMenuSearch(item.dataset.searchAliases||'').split(/\s+/).filter(Boolean);
  if(name===query||aliases.includes(query))return 0;
  if(name.startsWith(query)||aliases.some(alias=>alias.startsWith(query)))return 1;
  if(name.split(' ').some(word=>word.startsWith(query)))return 2;
  if(name.includes(query)||aliases.some(alias=>alias.includes(query)))return 3;
  const moduleName=normalizeMenuSearch(item.dataset.module||'');
  if(moduleName===query)return 4;
  if(moduleName.startsWith(query)||moduleName.includes(query))return 5;
  return 6;
}

function orderMenuTiles(matches,query){
  const names=new Map(matches.map(item=>[item,item.querySelector('strong')?.textContent||'']));
  const filters=window.TeacherTilesTileFilters;
  const sort=filters?.sort||'alpha';
  const collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
  const rank=item=>{
    if(sort==='recent'||sort==='most')return -filters.usage(item.dataset.module,sort);
    if(sort==='favorites')return menuFavorites.has(menuItemKey(item))?0:1;
    return query?menuSearchRank(item,query):0;
  };
  const ranks=new Map(matches.map(item=>[item,rank(item)]));
  matches.sort((a,b)=>ranks.get(a)-ranks.get(b)||(sort==='reverse'?-1:1)*collator.compare(names.get(a),names.get(b)));
  return names;
}

function applyMenuView(){
  menuDice.disabled=!randomTileChoices().length;
  menuDice.title=menuDice.disabled?'No available tiles match these filters':'Add a random tile';
  if(window.ClassConnectPolicy?.student){
    const query=normalizeMenuSearch(menuSearch?.value),grid=document.createElement('div');grid.className='context-menu__tile-grid';
    menu.classList.toggle('is-searching',Boolean(query));menuSearchClear?.classList.toggle('is-visible',Boolean(query));
    const matches=menuItems.filter(item=>ClassConnectPolicy.allowed.includes(item.dataset.module)&&item.dataset.comingSoon!=='true'&&!item.disabled&&menuItemPassesFilters(item)&&normalizeMenuSearch(item.textContent).includes(query));
    orderMenuTiles(matches,query);
    for(const item of matches){item.hidden=false;grid.append(item);}
    menuNoResults.hidden=matches.length>0;menuNoResults.querySelector('strong').textContent='No matching tiles';menuNoResults.querySelector('small').textContent='Try another search.';
    menu.querySelector('.context-menu__list').replaceChildren(grid,menuNoResults);return;
  }

  const query=normalizeMenuSearch(menuSearch.value);
  const searching=!!query;
  const list=menu.querySelector('.context-menu__list');
  const items=menuItems.filter(menuItemPassesFilters);
  if(menuGroup?.id==='featured'&&menuHasSubscription()){
    menuGroup=null;activeMenuCategory='all';
  }
  const categories=!searching&&activeMenuCategory==='all';
  const home=categories&&!menuGroup;
  menuBack.hidden=menuHeading.hidden=home;
  menuHomeTitle.hidden=!home;
  menuHeading.textContent=searching?'Search Results':categories?menuGroup?.label||'':menuCategoryLabel(activeMenuCategory);
  menuBack.setAttribute('aria-label',searching?'Clear search':categories||!menuGroup?.children?'Back to categories':'Back to '+menuGroup.label);
  menu.classList.toggle('is-searching',searching);
  menuSearchClear.classList.toggle('is-visible',searching);
  const hidden=document.createElement('div');
  hidden.hidden=true;
  const content=categories?menuCategoryGrid(items):document.createElement('div');
  const visible=new Set();
  if(!categories){
    content.className='context-menu__tile-grid';
    const matches=items.filter(item=>{
      if(!searching)return menuTileMatches(item,activeMenuCategory);
      const tags=item.dataset.category.split(/\s+/).map(menuCategoryLabel);
      return normalizeMenuSearch([item.querySelector('strong')?.textContent,item.querySelector('small')?.textContent,
        item.dataset.module,item.dataset.category,item.dataset.searchAliases,...tags].join(' ')).includes(query);
    });
    const names=orderMenuTiles(matches,query);
    for(const item of matches){
      visible.add(item);
      item.hidden=false;
      const wrap=document.createElement('div');wrap.className='context-menu__card-wrap';
      const star=document.createElement('button');star.type='button';star.className='context-menu__favorite';
      const id=menuItemKey(item),favorite=menuFavorites.has(id);
      star.dataset.tileFavorite=id;star.textContent=favorite?'★':'☆';
      star.setAttribute('aria-pressed',String(favorite));
      star.title=(favorite?'Remove ':'Add ')+names.get(item)+(favorite?' from':' to')+' favorites';
      star.setAttribute('aria-label',star.title);wrap.append(item,star);content.append(wrap);
    }
  }
  // The portal, localization, and metadata tools still read the original buttons.
  for(const item of menuItems)if(!visible.has(item)){item.hidden=true;hidden.append(item);}
  menuNoResults.hidden=content.childElementCount>0;
  menuNoResults.querySelector('strong').textContent=searching?translateAppText('context.none'):menuHeading.textContent;
  menuNoResults.querySelector('small').textContent=window.TeacherTilesTileFilters?.active?'Try another option or clear the filters.':
    searching?translateAppText('context.try'):activeMenuCategory==='favorites'?'Star a tile to keep it here.':
    activeMenuCategory==='featured'?'Featured tiles coming soon.':'No tiles here yet.';
  list.replaceChildren(content,hidden,menuNoResults);
  list.scrollTop=0;
}

function setMenuCategory(category='all'){
  activeMenuCategory=category;
  applyMenuView();
}

function clearMenuSearch(){
  if(!menuSearch)return;
  menuSearch.value='';
  applyMenuView();
}

function closeMenu(){
  menu.classList.remove('is-open');
  menu.setAttribute('aria-hidden','true');
}
