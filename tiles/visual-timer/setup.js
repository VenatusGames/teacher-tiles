function setupTimerSync(m){
  const toggle=document.createElement('button');toggle.type='button';toggle.className='timer-sync-toggle';toggle.setAttribute('role','switch');
  toggle.classList.add('timer-sync-toggle--labeled');
  toggle.innerHTML='<span>Sync Timers</span><span class="timer-sync-switch" aria-hidden="true"><i></i></span>';
  const refresh=()=>{const enabled=m.dataset.timerSync==='true';toggle.setAttribute('aria-checked',String(enabled));toggle.setAttribute('aria-label',`Sync all ${timerSyncType(m)==='visual'?'Visual':'Interactive'} Timers`);toggle.title=`Sync timers: ${enabled?'On':'Off'}`};
  const syncRow=m.querySelector('.timer-customization,.interactive-customization');
  m._refreshTimerSync=refresh;(syncRow||m).appendChild(toggle);refresh();
  const publish=()=>{
    if(m.dataset.timerSync!=='true')return;
    const state=m._boardTimerGetState();
    for(const peer of timerSyncPeers(m))if(peer!==m&&peer.dataset.timerSync==='true')peer._boardTimerSetState(state);
  };
  toggle.addEventListener('click',()=>{
    const enabled=m.dataset.timerSync!=='true';
    for(const peer of timerSyncPeers(m)){peer.dataset.timerSync=String(enabled);peer._refreshTimerSync?.()}
    if(enabled)publish();(m._presentationChanged||notifyBoardChanged)('timer-sync');
  });
  m.addEventListener('click',event=>{if(event.target.closest('.timer-start,.timer-reset,.timer-clear,.timer-set,[data-add-seconds]')){publish();(m._presentationChanged||notifyBoardChanged)('timer-controls')}});
  m.addEventListener('change',event=>{if(event.target instanceof Element&&event.target.closest('.timer-until')){publish();(m._presentationChanged||notifyBoardChanged)('timer-controls')}});
  queueMicrotask(()=>{
    if(!m.isConnected)return;
    const peer=timerSyncPeers(m).find(tile=>tile!==m&&tile.dataset.timerSync==='true');
    if(peer){m.dataset.timerSync='true';m._boardTimerSetState(peer._boardTimerGetState())}
    else if(m.dataset.timerSync==='true'){for(const tile of timerSyncPeers(m)){tile.dataset.timerSync='true';tile._refreshTimerSync?.()}publish()}
    refresh();
  });
}

function setupTimer(m){
  const pumpkin=m.dataset.type==='halloweentimer';
  const pie=m.dataset.type==='thanksgivingtimer';
  const ornament=m.dataset.type==='christmastimer';
  if(ornament){m.classList.add('timer-initializing');TeacherTilesChristmasTimer.render(m);}
  if(pie)TeacherTilesThanksgiving.timerArt(m);
  const ghost=pumpkin&&m.dataset.tileSkin==='halloweentimer-ghost';
  const stage=m.querySelector('.timer-stage'),visual=m.querySelector('.timer-visual'),readout=m.querySelector('.timer-readout'),controls=m.querySelector('.timer-controls'),clip=m.querySelector('.shape-clip'),clipPath=m.querySelector('.shape-clip path'),outline=m.querySelector('.shape-outline'),highlight=m.querySelector('.shape-highlight'),foreign=m.querySelector('.shape-foreign'),fill=m.querySelector('.shape-fill'),status=m.querySelector('.timer-status'),shapeSelect=m.querySelector('.timer-shape-select');
  const updateFace=()=>{if(pumpkin)TeacherTilesHalloween.timerFace(m,m.dataset.pumpkinFace);};updateFace();
  const liquid=document.createElement('div');liquid.className='timer-liquid-fill';liquid.setAttribute('aria-hidden','true');
  liquid.innerHTML='<svg class="timer-liquid-wave" viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 6 Q25 0 50 6 T100 6 T150 6 T200 6 V12 H0Z"/></svg><i></i><i></i><i></i>';
  fill.append(liquid);
  const clipId=`shape-clip-${++uid}`;
  clip.id=clipId;
  foreign.setAttribute('clip-path',`url(#${clipId})`);

  const setShape=(shape,animate=false)=>{
    if(ornament)shape='circle';
    const d=pumpkin?TeacherTilesHalloween.timerPath(m):shapePaths[shape]||shapePaths.circle;
    m.dataset.timerShape=shape;
    clipPath.setAttribute('d',d);
    outline.setAttribute('d',d);
    highlight?.setAttribute('d',d);
    if(readout){if(pumpkin||pie||(ornament&&TeacherTilesChristmasTimer.kind(m)!=='ornament'))stage.prepend(readout);else if(readout.parentElement!==visual)visual.appendChild(readout);}
    requestAnimationFrame(sizeVisual);
    if(animate&&visual?.animate)visual.animate([
      {transform:'scale(1) rotate(0deg)'},
      {transform:'scale(.965) rotate(-.6deg)',offset:.38},
      {transform:'scale(1.012) rotate(.25deg)',offset:.72},
      {transform:'scale(1) rotate(0deg)'}
    ],{duration:330,easing:'cubic-bezier(.2,.8,.2,1)'});
  };

  shapeSelect.addEventListener('change',()=>{setShape(shapeSelect.value,true);(m._presentationChanged||notifyBoardChanged)('timer-shape')});
  const shapeButton=document.createElement('button');shapeButton.type='button';shapeButton.className='custom-icon timer-shape-toggle';shapeButton.setAttribute('aria-label','Choose timer shape');shapeButton.setAttribute('aria-expanded','false');shapeButton.title='Choose timer shape';
  m.querySelector('.timer-shape-color').after(shapeButton);
  shapeSelect.closest('.timer-shape-setting').hidden=true;
  const shapeShelf=document.createElement('div');shapeShelf.className='timer-shape-shelf';shapeShelf.hidden=true;shapeShelf.setAttribute('role','group');shapeShelf.setAttribute('aria-label','Timer shape');if(ornament){shapeShelf.setAttribute('popover','manual');shapeShelf.style.margin='0';shapeShelf.style.inset='auto';m.append(shapeShelf);}else document.body.appendChild(shapeShelf);
  const shapeIcon=shape=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${shapePaths[shape]||shapePaths.circle}"/></svg>`;
  const refreshShape=()=>{shapeButton.innerHTML=shapeIcon(shapeSelect.value);shapeShelf.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shape===shapeSelect.value)))};
  const colorButton=m.querySelector('.timer-shape-color');colorButton.setAttribute('aria-expanded','false');colorButton.setAttribute('aria-label','Choose timer color');colorButton.title='Choose timer color';
  if(pumpkin){colorButton.title=ghost?'Choose Ghost Face':'Choose Pumpkin Face';colorButton.setAttribute('aria-label',ghost?'Choose Ghost Face':'Choose Pumpkin Face');colorButton.innerHTML=TeacherTilesHalloween.faceIcon(m.dataset.pumpkinFace,ghost);}
  if(pie){colorButton.title='Choose Pie';colorButton.setAttribute('aria-label','Choose Pie');colorButton.innerHTML=TeacherTilesThanksgiving.pieArt(m.dataset.pieFlavor);}
  if(ornament){colorButton.title='Choose '+TeacherTilesChristmasTimer.label(m);colorButton.setAttribute('aria-label',colorButton.title);colorButton.innerHTML=TeacherTilesChristmasTimer.icon(m.dataset.shapeColor,TeacherTilesChristmasTimer.kind(m));}
  let shelfAnchor=shapeButton;
  let shapeFrame=0;
  const closeShapes=()=>{if(ornament&&shapeShelf.matches(':popover-open'))shapeShelf.hidePopover();shapeShelf.hidden=true;shapeButton.setAttribute('aria-expanded','false');colorButton.setAttribute('aria-expanded','false');cancelAnimationFrame(shapeFrame);m.classList.remove('has-shape-shelf-open')};
  const positionShapes=()=>{
    if(!m.isConnected){closeShapes();return}
    const r=shelfAnchor.getBoundingClientRect(),w=shapeShelf.offsetWidth,h=shapeShelf.offsetHeight;
    shapeShelf.style.left=`${Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))}px`;
    shapeShelf.style.top=`${Math.max(8,Math.min(r.top-h-8,innerHeight-h-8))}px`;
    shapeFrame=requestAnimationFrame(positionShapes);
  };
  for(const option of shapeSelect.options){
    const button=document.createElement('button');button.type='button';button.dataset.shape=option.value;button.innerHTML=shapeIcon(option.value);const label=document.createElement('span');label.textContent=option.textContent;button.appendChild(label);
    button.addEventListener('click',()=>{shapeSelect.value=option.value;shapeSelect.dispatchEvent(new Event('change',{bubbles:true}));refreshShape();closeShapes();shapeButton.focus({preventScroll:true})});shapeShelf.appendChild(button);
  }
  const shapeChoices=[...shapeShelf.children];
  shapeButton.addEventListener('click',()=>{if(!shapeShelf.hidden&&shelfAnchor===shapeButton){closeShapes();return}closeShapes();shelfAnchor=shapeButton;shapeShelf.replaceChildren(...shapeChoices);shapeShelf.setAttribute('aria-label','Timer shape');refreshShape();shapeShelf.hidden=false;shapeButton.setAttribute('aria-expanded','true');m.classList.add('has-shape-shelf-open');positionShapes()});
  const outsideShapes=event=>{if(!shapeShelf.contains(event.target)&&!shapeButton.contains(event.target)&&!colorButton.contains(event.target))closeShapes()};
  const escapeShapes=event=>{if(event.key==='Escape'&&!shapeShelf.hidden){event.stopPropagation();closeShapes();shelfAnchor.focus({preventScroll:true})}};
  document.addEventListener('pointerdown',outsideShapes);document.addEventListener('keydown',escapeShapes,true);
  shapeShelf.addEventListener('pointerdown',event=>event.stopPropagation());
  shapeSelect.addEventListener('change',refreshShape);


  m.querySelector('.timer-font')?.addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.timer-text')?.addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m.querySelector('.timer-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  colorButton.addEventListener('click',()=>{
    if(!shapeShelf.hidden&&shelfAnchor===colorButton){closeShapes();return}
    closeShapes();shelfAnchor=colorButton;shapeShelf.replaceChildren();shapeShelf.setAttribute('aria-label','Timer color');
    if(ornament){
      shapeShelf.classList.add('ornament-color-shelf');shapeShelf.dataset.christmasArt=TeacherTilesChristmasTimer.kind(m);shapeShelf.setAttribute('aria-label',TeacherTilesChristmasTimer.label(m));
      for(const [id,option] of Object.entries(TeacherTilesChristmasTimer.choices(m))){
        const button=document.createElement('button');button.type='button';button.dataset.ornamentColor=id;
        button.setAttribute('aria-label',option.name);button.setAttribute('aria-pressed',String(m.dataset.shapeColor===id));
        button.innerHTML=TeacherTilesChristmasTimer.icon(id,TeacherTilesChristmasTimer.kind(m))+'<span>'+option.name+'</span>';
        button.addEventListener('click',()=>{m.dataset.shapeColor=id;TeacherTilesChristmasTimer.render(m);colorButton.innerHTML=TeacherTilesChristmasTimer.icon(id,TeacherTilesChristmasTimer.kind(m));closeShapes();(m._presentationChanged||notifyBoardChanged)('ornament-color');});
        shapeShelf.append(button);
      }
      shapeShelf.hidden=false;shapeShelf.showPopover();colorButton.setAttribute('aria-expanded','true');m.classList.add('has-shape-shelf-open');positionShapes();return;
    }
    if(pie){
      shapeShelf.classList.add('pie-style-shelf');shapeShelf.setAttribute('aria-label','Pie Styles');
      for(const [id,option] of Object.entries(TeacherTilesThanksgiving.pies)){
        const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',option.name);b.setAttribute('aria-pressed',String(m.dataset.pieFlavor===id));b.innerHTML='<i class="pie-choice-art">'+TeacherTilesThanksgiving.pieArt(id)+'</i><span>'+option.name+'</span>';
        b.onclick=()=>{m.dataset.pieFlavor=id;TeacherTilesThanksgiving.timerArt(m);colorButton.innerHTML=TeacherTilesThanksgiving.pieArt(id);closeShapes();(m._presentationChanged||notifyBoardChanged)('pie-style')};shapeShelf.append(b);
      }
      shapeShelf.hidden=false;colorButton.setAttribute('aria-expanded','true');m.classList.add('has-shape-shelf-open');positionShapes();return;
    }
    if(pumpkin){
      shapeShelf.classList.toggle('ghost-face-shelf',ghost);
      shapeShelf.setAttribute('aria-label',ghost?'Ghost Faces':'Pumpkin Faces');
      for(const [id,face] of Object.entries(ghost?TeacherTilesHalloween.ghostFaces:TeacherTilesHalloween.faces)){
        const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',face.name);b.setAttribute('aria-pressed',String((m.dataset.pumpkinFace||'classic')===id));b.innerHTML='<i class="pumpkin-face-swatch">'+TeacherTilesHalloween.faceIcon(id,ghost)+'</i><span>'+face.name+'</span>';
        b.onclick=()=>{m.dataset.pumpkinFace=id;updateFace();colorButton.innerHTML=TeacherTilesHalloween.faceIcon(id,ghost);closeShapes();(m._presentationChanged||notifyBoardChanged)('pumpkin-face')};shapeShelf.append(b);
      }
      shapeShelf.hidden=false;colorButton.setAttribute('aria-expanded','true');m.classList.add('has-shape-shelf-open');positionShapes();return;
    }
    const neon=m.dataset.tileSkin==='timer-neon';
    for(const [value,color] of Object.entries(neon?window.TeacherTilesNeonColors:window.TeacherTilesTimerColors)){
      const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed',String((m.dataset.shapeColor||'blue')===value));
      const swatch=document.createElement('i');swatch.className='timer-shelf-swatch';swatch.style.background=color;swatch.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.textContent=neon?window.TeacherTilesNeonColorLabels[value]:value[0].toUpperCase()+value.slice(1);button.append(swatch,label);
      button.addEventListener('click',()=>{m.dataset.shapeColor=value;(m._presentationChanged||notifyBoardChanged)('timer-color');closeShapes();colorButton.focus({preventScroll:true})});shapeShelf.appendChild(button);
    }
    shapeShelf.hidden=false;colorButton.setAttribute('aria-expanded','true');m.classList.add('has-shape-shelf-open');positionShapes();
  });

  const sizeVisual=()=>{
    if(!stage)return;
    const stageWidth=stage.clientWidth,stageHeight=stage.clientHeight;
    if(stageWidth<20||stageHeight<20)return;
    const holiday=pumpkin||pie||ornament;
    const artHeight=ornament?(TeacherTilesChristmasTimer.kind(m)==='ornament'?1.20:TeacherTilesChristmasTimer.kind(m)==='snowman'?1.30:1):pie?1:ghost?.93:.94;
    const gap=ornament?20:pie?18:10;
    const externalClock=readout?.parentElement===stage;
    const clockSpace=externalClock?(readout.offsetHeight+gap):0;
    const shortest=Math.min(stageWidth,Math.max(0,(stageHeight-clockSpace)/(holiday?artHeight:1)));
    const breathingRoom=holiday?0:Math.max(10,Math.min(28,shortest*.055));
    const size=Math.max(0,shortest-(breathingRoom*2));
    visual.style.setProperty('--timer-visual-size',`${size}px`);
    if(pumpkin||pie){
      stage.style.setProperty('--timer-visual-size',`${size}px`);
      const spareHeight=stageHeight-(size*(pie?1:ghost?.93:.94)+(readout?.offsetHeight||70)+(pie?18:10));
      stage.style.setProperty('--halloween-clock-lift',`${Math.min(24,Math.max(0,spareHeight/2))}px`);
    }
  };
  const previousResize=m._afterModuleResize;
  m._afterModuleResize=()=>{previousResize?.();sizeVisual()};
  const sizeObserver=new ResizeObserver(sizeVisual);
  if(stage)sizeObserver.observe(stage);
  if(readout)sizeObserver.observe(readout);
  document.fonts?.ready.then(()=>{if(m.isConnected)sizeVisual()});
  requestAnimationFrame(sizeVisual);

  let settingsHideTimer=0;
  const keepSettingsOpen=()=>{
    clearTimeout(settingsHideTimer);
    m.classList.add('is-settings-open');
  };
  const releaseSettings=()=>{
    clearTimeout(settingsHideTimer);
    settingsHideTimer=setTimeout(()=>{
      if(m.matches('.is-pointer-over,:has(:focus-visible)')||controls?.matches(':has(:focus-visible)'))return;
      m.classList.remove('is-settings-open');
    },520);
  };
  const releasePointerSettings=()=>{
    if(m.dataset.tileSkin==='timer-freestanding'){
      const active=document.activeElement;
      if(active instanceof HTMLElement&&controls?.contains(active))active.blur();
    }
    releaseSettings();
  };
  m.addEventListener('pointerenter',keepSettingsOpen);
  m.addEventListener('pointerleave',releasePointerSettings);
  m.addEventListener('focusin',keepSettingsOpen);
  m.addEventListener('focusout',releaseSettings);
  controls?.addEventListener('pointerenter',keepSettingsOpen);
  controls?.addEventListener('pointerleave',releaseSettings);

  const initialShape=!pie&&!ornament&&shapePaths[m.dataset.timerShape]?m.dataset.timerShape:'circle';
  shapeSelect.value=initialShape;refreshShape();
  setShape(initialShape);
  let visualFrame=0;
  const paintProgress=progress=>{
    fill.style.setProperty('--progress',`${progress*360}deg`);
    m.style.setProperty('--timer-progress-ratio',progress.toFixed(6));
    if(ornament)TeacherTilesChristmasTimer.updateProgress(m,progress);
    liquid.style.height=(progress*100)+'%';liquid.style.opacity=progress>0?'1':'0';
  };
  const stopTimer=bindTimerControls(m,({progress,running,left,total})=>{
    cancelAnimationFrame(visualFrame);paintProgress(progress);
    if(running&&left>0&&(pumpkin||pie||ornament||['timer-solid','timer-liquid'].includes(m.dataset.tileSkin))){
      const started=performance.now();
      const animate=now=>{
        if(!m.isConnected)return;
        paintProgress(total>0?clamp(1-(left-(now-started)/1000)/total,0,1):0);
        visualFrame=requestAnimationFrame(animate);
      };
      visualFrame=requestAnimationFrame(animate);
    }
    const complete=left<=.05;
    const paused=!running&&!complete&&left<total-.05;
    m.classList.toggle('timer-complete',complete);
    m.classList.toggle('timer-paused',paused);
    if(status){
      const label=complete?'DONE':running?'RUNNING':paused?'PAUSED':'READY';
      if(status.textContent!==label)status.textContent=label;
    }
  },{onFinish:()=>celebrateTimerFinish(m)});

  const previousDeactivate=m._deactivate;
  m._deactivate=()=>{closeShapes();previousDeactivate?.();};
  const previousCleanup=m._cleanup;
  m._cleanup=()=>{
    clearTimeout(settingsHideTimer);
    closeShapes();shapeShelf.remove();document.removeEventListener('pointerdown',outsideShapes);document.removeEventListener('keydown',escapeShapes,true);
    cancelAnimationFrame(visualFrame);stopTimer();
    sizeObserver.disconnect();previousCleanup?.();
  };
  window.TeacherTilesTimerPointer.attach(m);
  sizeVisual();
  if(ornament)requestAnimationFrame(()=>{if(!m.isConnected)return;sizeVisual();requestAnimationFrame(()=>m.classList.remove('timer-initializing'));});
}
