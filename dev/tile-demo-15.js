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

;
function setupHourglass(m){window.TeacherTilesInteractiveTimers.setup(m)}

;
(()=>{'use strict';
let pointerInteraction=true;
document.addEventListener('pointerdown',()=>{pointerInteraction=true;},{capture:true,passive:true});
document.addEventListener('keydown',()=>{pointerInteraction=false;},{capture:true});
let sequence=0;
function setup(m,{panel,title,icon}){
  panel.classList.add('tile-display-menu');panel.setAttribute('popover','auto');panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);panel.id='tile-display-menu-'+(++sequence);
  const heading=document.createElement('strong');heading.className='tile-display-menu-title';heading.textContent=title;panel.prepend(heading);
  const trigger=document.createElement('button');trigger.type='button';trigger.className='tile-display-toggle';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',panel.id);trigger.popoverTargetElement=panel;trigger.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg><span>Display</span>';m.append(trigger);
  const closeButton=document.createElement('button');closeButton.type='button';closeButton.className='tile-display-menu-close';closeButton.setAttribute('aria-label','Close '+title.toLowerCase());closeButton.textContent='×';panel.prepend(closeButton);
  const open=()=>panel.matches(':popover-open');
  const close=()=>{if(open())panel.hidePopover();};
  function position(){if(!open())return;const r=trigger.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(r.right-panel.offsetWidth,innerWidth-panel.offsetWidth-8))+'px';panel.style.top=Math.max(8,Math.min(r.top-panel.offsetHeight-8,innerHeight-panel.offsetHeight-8))+'px';}
  // Let the browser toggle its associated popover, including a second click to close.
  trigger.onclick=e=>e.stopPropagation();
  closeButton.onclick=()=>{close();trigger.focus({preventScroll:true});};
  panel.addEventListener('toggle',()=>{const visible=open();trigger.setAttribute('aria-expanded',String(visible));m.classList.toggle('tile-display-open',visible);if(!visible&&pointerInteraction&&document.activeElement===trigger)trigger.blur();position();});
  panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){close();trigger.focus({preventScroll:true});}});
  const observer=new ResizeObserver(position);observer.observe(panel);observer.observe(trigger);
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
  const prior=m._cleanup;m._cleanup=()=>{close();observer.disconnect();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);prior?.();};
  return {trigger,close};
}
window.TeacherTilesDisplayMenu=Object.freeze({setup});
})();

;
function setupClock(m){
  const skinMode=m.dataset.tileSkin==='clock-analog-clear'?'analog':m.dataset.tileSkin==='clock-digital'?'digital':null;
  const isAnalog=()=>skinMode?skinMode==='analog':m.dataset.clockMode==='analog';
  const display=m.querySelector('.clock-display');
  const content=m.querySelector('.clock-content');
  const main=m.querySelector('.clock-main');
  const sec=m.querySelector('.clock-seconds');
  const period=m.querySelector('.clock-period');
  const secondsBtn=m.querySelector('.clock-toggle-seconds');
  const periodBtn=m.querySelector('.clock-toggle-period');
  const modeBtn=m.querySelector('.clock-toggle-mode');
  const options=document.createElement('div');options.append(modeBtn,secondsBtn,periodBtn);m.append(options);
  const {trigger:displayTrigger}=TeacherTilesDisplayMenu.setup(m,{panel:options,title:'Clock Display',icon:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'});
  const hourHand=m.querySelector('.analog-hour');
  const minuteHand=m.querySelector('.analog-minute');
  const secondHand=m.querySelector('.analog-second');

  const fit=()=>{
    if(isAnalog())return;
    const aw=Math.max(30,display.clientWidth-12),ah=Math.max(30,display.clientHeight-12);
    const renderedScale=moduleViewportScale(m);
    let lo=12,hi=1200,best=12;
    for(let n=0;n<18;n++){
      const mid=(lo+hi)/2;
      // Only the digits use the trial size. Keep the original search and
      // final tile property without restyling all controls on every probe.
      content.style.setProperty('--clock-size',`${mid}px`);
      const r=content.getBoundingClientRect();
      if(r.width/renderedScale<=aw&&r.height/renderedScale<=ah){best=mid;lo=mid}else hi=mid;
    }
    m.style.setProperty('--clock-size',`${Math.max(12,best*.975)}px`);
    content.style.removeProperty('--clock-size');
  };
  let fitFrame=0;
  const refit=()=>{if(!fitFrame)fitFrame=requestAnimationFrame(()=>{fitFrame=0;if(m.isConnected)fit()})};

  m.querySelector('.clock-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.clock-font').addEventListener('click',()=>{cycleData(m,'font',FONT_OPTIONS);refit()});
  m.querySelector('.clock-text').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const modeChoices=[...modeBtn.querySelectorAll('[data-clock-choice]')];
  const syncModeControls=()=>{
    const analog=isAnalog();
    modeBtn.hidden=Boolean(m.dataset.tileSkin);
    modeBtn.dataset.mode=analog?'analog':'digital';
    modeChoices.forEach(button=>{
      const active=button.dataset.clockChoice===(analog?'analog':'digital');
      button.hidden=false;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    secondsBtn.hidden=analog;
    periodBtn.hidden=analog;
    displayTrigger.hidden=modeBtn.hidden&&secondsBtn.hidden&&periodBtn.hidden;
  };

  modeChoices.forEach(button=>button.addEventListener('click',()=>{
    m.dataset.clockMode=button.dataset.clockChoice==='analog'?'analog':'digital';
    syncModeControls();tick();
    refit();notifyBoardChanged('clock-display');
  }));

  secondsBtn.addEventListener('click',()=>{
    m.classList.toggle('show-seconds');
    const active=m.classList.contains('show-seconds');
    tick();
    secondsBtn.classList.toggle('is-active',active);
    secondsBtn.setAttribute('aria-pressed',String(active));
    refit();notifyBoardChanged('clock-display');
  });
  periodBtn.addEventListener('click',()=>{
    m.classList.toggle('hide-period');
    const active=!m.classList.contains('hide-period');
    periodBtn.classList.toggle('is-active',active);
    periodBtn.setAttribute('aria-pressed',String(active));
    refit();notifyBoardChanged('clock-display');
  });

  const formatter=new Intl.DateTimeFormat([],{hour:'numeric',minute:'2-digit',hour12:true});
  let lastMinute=-1,lastSecond=-1;
  const update=()=>{
    if(document.hidden)return;
    const d=new Date(),minuteStamp=Math.floor(d.getTime()/60000),second=d.getSeconds();
    if(minuteStamp!==lastMinute){
      lastMinute=minuteStamp;
      const parts=formatter.formatToParts(d);
      main.textContent=parts.find(p=>p.type==='hour')?.value+':'+parts.find(p=>p.type==='minute')?.value;
      period.textContent=parts.find(p=>p.type==='dayPeriod')?.value||'';
      refit();
    }
    if(second!==lastSecond){lastSecond=second;sec.textContent=':'+String(second).padStart(2,'0')}
    if(isAnalog()){
      const seconds=second+d.getMilliseconds()/1000,minutes=d.getMinutes()+seconds/60,hours=(d.getHours()%12)+minutes/60;
      hourHand.style.transform='translateX(-50%) rotate('+hours*30+'deg)';
      minuteHand.style.transform='translateX(-50%) rotate('+minutes*6+'deg)';
      secondHand.style.transform='translateX(-50%) rotate('+seconds*6+'deg)';
    }
  };

  if(m.dataset.presentationEmbedded==='true')m._presentationRefit=refit;
  const ro=new ResizeObserver(refit);
  ro.observe(m);
  ro.observe(display);
  syncModeControls();
  const secondsActive=m.classList.contains('show-seconds');
  const periodActive=!m.classList.contains('hide-period');
  secondsBtn.classList.toggle('is-active',secondsActive);
  secondsBtn.setAttribute('aria-pressed',String(secondsActive));
  periodBtn.classList.toggle('is-active',periodActive);
  periodBtn.setAttribute('aria-pressed',String(periodActive));
  let id;
  function tick(){
    clearTimeout(id);
    if(document.hidden)return;
    const started=Date.now();
    update();
    const cadence=isAnalog()?100:m.classList.contains('show-seconds')?1000:60000;
    id=setTimeout(tick,Math.max(1,cadence-started%cadence-(Date.now()-started)));
  }
  const activate=()=>{
    document.addEventListener('visibilitychange',tick);
    tick();
  };
  const stop=()=>{
    clearTimeout(id);
    document.removeEventListener('visibilitychange',tick);
    cancelAnimationFrame(fitFrame);
    fitFrame=0;
  };
  activate();
  // Deleted tiles are kept for undo. Don't keep their hands running.
  const priorDeactivate=m._deactivate,priorReactivate=m._reactivate,previousCleanup=m._cleanup;
  m._deactivate=()=>{stop();priorDeactivate?.()};
  m._reactivate=()=>{priorReactivate?.();activate();refit()};
  m._cleanup=()=>{stop();ro.disconnect();previousCleanup?.()};
}

;
function setupWritingLines(m){
  const paper=m.querySelector('.writinglines-paper');
  const rows=[...m.querySelectorAll('.writinglines-row')];
  const entries=[...m.querySelectorAll('.writinglines-entry')];
  const toggle=m.querySelector('.writinglines-toggle-type');
  const countBtn=m.querySelector('.writinglines-count');
  const countLabel=countBtn?.querySelector('span');
  const clear=m.querySelector('.writinglines-clear');
  const resizeHandles=[...m.querySelectorAll('[data-resize]')];
  const maxLines=12;
  let disposed=false;
  let fitFrame=0;
  let preferredHeight=m.offsetHeight;
  let userSizingHeight=false;

  const visibleRows=()=>rows.filter(row=>!row.hidden);
  const visibleEntries=()=>entries.filter(entry=>!entry.closest('.writinglines-row')?.hidden);

  const fitAll=()=>{
    if(disposed)return;
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(()=>{
      if(disposed||!m.isConnected||!paper?.clientHeight)return;
      const fullscreen=document.fullscreenElement===m;
      const activeRows=visibleRows();
      const activeEntries=visibleEntries();
      if(!paper||!activeRows.length)return;

      const paperStyle=getComputedStyle(paper);
      const padY=(parseFloat(paperStyle.paddingTop)||0)+(parseFloat(paperStyle.paddingBottom)||0);
      const borderY=Math.max(0,paper.offsetHeight-paper.clientHeight);
      const moduleChrome=Math.max(0,m.offsetHeight-paper.offsetHeight);

      const targetModuleHeight=fullscreen||userSizingHeight?m.offsetHeight:preferredHeight;
      const targetPaperOuter=Math.max(10,targetModuleHeight-moduleChrome);
      const targetPaperInner=Math.max(10,targetPaperOuter-borderY-padY);
      const baseRowHeight=targetPaperInner/activeRows.length;

      paper.style.setProperty('--writing-text-scale','1');
      paper.style.setProperty('--writing-row-height',`${baseRowHeight}px`);

      const innerWidth=Math.max(10,
        paper.clientWidth-
        (parseFloat(paperStyle.paddingLeft)||0)-
        (parseFloat(paperStyle.paddingRight)||0)
      );
      const availableTextWidth=Math.max(10,innerWidth-10);
      let sharedScale=1;

      activeEntries.forEach(entry=>{
        const naturalWidth=Math.max(entry.clientWidth,entry.scrollWidth);
        if(naturalWidth>availableTextWidth){
          sharedScale=Math.min(sharedScale,availableTextWidth/naturalWidth);
        }
      });

      sharedScale=Math.max(.22,Math.min(1,sharedScale));
      if(fullscreen){paper.style.setProperty('--writing-text-scale',String(sharedScale));return;}
      const finalRowHeight=baseRowHeight*sharedScale;
      paper.style.setProperty('--writing-row-height',`${finalRowHeight}px`);

      if(!userSizingHeight){
        const desiredPaperOuter=finalRowHeight*activeRows.length+padY+borderY;
        const desiredModuleHeight=moduleChrome+desiredPaperOuter;
        if(Math.abs(m.offsetHeight-desiredModuleHeight)>.75){
          m.style.height=`${desiredModuleHeight}px`;
        }
      }
    });
  };

  const setLineCount=count=>{
    const next=Math.max(1,Math.min(maxLines,Math.round(Number(count)||3)));
    m.dataset.lineCount=String(next);
    paper.style.setProperty('--writing-line-count',String(next));
    rows.forEach((row,index)=>{
      row.hidden=index>=next;
    });
    if(countLabel)countLabel.textContent=String(next);
    countBtn?.setAttribute('aria-label',`${next} writing ${next===1?'line':'lines'}; click to change`);
    countBtn?.setAttribute('title',`${next} writing ${next===1?'line':'lines'} — click to change`);
    fitAll();
  };

  const setMode=(typing,{focus=false}={})=>{
    m.dataset.writingMode=typing?'type':'practice';
    toggle.classList.toggle('is-active',typing);
    toggle.setAttribute('aria-pressed',String(typing));
    entries.forEach(entry=>{
      entry.setAttribute('contenteditable',typing?'true':'false');
      entry.tabIndex=typing&&!entry.closest('.writinglines-row')?.hidden?0:-1;
    });
    fitAll();
    if(typing&&focus)requestAnimationFrame(()=>{if(m.isConnected)visibleEntries()[0]?.focus({preventScroll:true})});
  };

  toggle.addEventListener('click',()=>setMode(m.dataset.writingMode!=='type',{focus:true}));

  countBtn?.addEventListener('click',()=>{
    const current=Number(m.dataset.lineCount)||3;
    const limit=document.fullscreenElement===m?maxLines:Math.max(4,current);
    const next=current>=limit?1:current+1;
    setLineCount(next);
    setMode(m.dataset.writingMode==='type');
  });

  clear.addEventListener('click',()=>{
    entries.forEach(entry=>entry.textContent='');
    fitAll();
    if(m.dataset.writingMode==='type')visibleEntries()[0]?.focus({preventScroll:true});
  });

  entries.forEach(entry=>{
    entry.addEventListener('input',fitAll);

    entry.addEventListener('keydown',e=>{
      const visible=visibleEntries();
      const index=visible.indexOf(entry);
      if(index<0)return;

      if(e.key==='Enter'){
        e.preventDefault();
        visible[Math.min(visible.length-1,index+1)]?.focus({preventScroll:true});
      }else if(e.key==='ArrowDown'&&index<visible.length-1){
        e.preventDefault();
        visible[index+1].focus({preventScroll:true});
      }else if(e.key==='ArrowUp'&&index>0){
        e.preventDefault();
        visible[index-1].focus({preventScroll:true});
      }
    });

    entry.addEventListener('paste',e=>{
      e.preventDefault();
      const text=(e.clipboardData||window.clipboardData)?.getData('text/plain')||'';
      document.execCommand('insertText',false,text.replace(/[\r\n]+/g,' '));
      requestAnimationFrame(fitAll);
    });
  });

  m.querySelector('.writinglines-bg').addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  m.querySelector('.writinglines-text').addEventListener('click',()=>{
    cycleData(m,'text',['dark','soft','blue','rose','white','cream']);
  });

  resizeHandles.forEach(handle=>{
    const direction=handle.dataset.resize||'';
    if(!/[tb]/.test(direction))return;

    const begin=()=>{
      userSizingHeight=true;
    };
    const finish=()=>{
      preferredHeight=m.offsetHeight;
      userSizingHeight=false;
      fitAll();
    };

    handle.addEventListener('pointerdown',begin,true);
    handle.addEventListener('pointerup',finish,true);
    handle.addEventListener('pointercancel',finish,true);
  });

  document.addEventListener('fullscreenchange',fitAll);
  const resizeObserver=new ResizeObserver(fitAll);
  resizeObserver.observe(m);
  if(paper)resizeObserver.observe(paper);

  if(document.fonts?.ready){
    document.fonts.ready.then(fitAll);
  }

  setLineCount(Number(m.dataset.lineCount)||3);
  setMode(m.dataset.writingMode==='type');
  fitAll();

  // Keep all lines when a skin rebuilds the tile, even with Typing switched off.
  m._boardGetState=()=>({lines:entries.map(entry=>entry.textContent||''),mode:m.dataset.writingMode,lineCount:Number(m.dataset.lineCount)||3,preferredHeight});
  m._boardSetState=state=>{
    if(!state)return;
    if(Array.isArray(state.lines))entries.forEach((entry,index)=>entry.textContent=String(state.lines[index]||''));
    if(Number.isFinite(state.preferredHeight))preferredHeight=Math.max(140,Math.min(4000,state.preferredHeight));
    setLineCount(state.lineCount??m.dataset.lineCount);
    setMode((state.mode??m.dataset.writingMode)==='type');
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    disposed=true;
    prior?.();
    document.removeEventListener('fullscreenchange',fitAll);
    cancelAnimationFrame(fitFrame);
    resizeObserver.disconnect();
  };
}

;
function setupStopwatch(m){
  const display=m.querySelector('.stopwatch-display');
  const start=m.querySelector('.stopwatch-start');
  const lap=m.querySelector('.stopwatch-lap');
  const clear=m.querySelector('.stopwatch-clear');
  const laps=m.querySelector('.stopwatch-laps');
  const bgBtn=m.querySelector('.stopwatch-bg');
  const fontBtn=m.querySelector('.stopwatch-font');
  const textBtn=m.querySelector('.stopwatch-text');
  const modeBtn=m.querySelector('.stopwatch-toggle-mode');
  const analogHand=m.querySelector('.analog-stopwatch-hand');
  const subdialHand=m.querySelector('.analog-stopwatch-subdial-hand');

  let running=false,startedAt=0,elapsed=0,raf=0,lapCount=0;

  const format=ms=>{
    const total=Math.max(0,ms);
    const minutes=Math.floor(total/60000);
    const seconds=Math.floor(total/1000)%60;
    const hundredths=Math.floor(total/10)%100;
    return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${String(hundredths).padStart(2,'0')}`;
  };

  const current=()=>elapsed+(running?performance.now()-startedAt:0);

  const render=()=>{
    const now=current();
    display.textContent=format(now);

    const totalSeconds=now/1000;
    const seconds=totalSeconds%60;
    const minutes=(totalSeconds/60)%30;

    analogHand.style.transform=`translateX(-50%) rotate(${seconds*6}deg)`;
    subdialHand.style.transform=`translateX(-50%) rotate(${minutes*12}deg)`;

    if(running)raf=requestAnimationFrame(render);
  };

  start.addEventListener('click',()=>{
    if(running){
      elapsed=current();
      running=false;
      cancelAnimationFrame(raf);
      start.textContent='Start';
      render();
    }else{
      startedAt=performance.now();
      running=true;
      start.textContent='Pause';
      render();
    }
  });

  lap.addEventListener('click',()=>{
    if(!running&&elapsed<=0)return;
    lapCount++;
    const row=document.createElement('div');
    row.className='stopwatch-lap-row';
    row.innerHTML=`<span>Lap ${lapCount}</span><strong>${format(current())}</strong>`;
    laps.prepend(row);
  });

  clear.addEventListener('click',()=>{
    running=false;
    cancelAnimationFrame(raf);
    startedAt=0;
    elapsed=0;
    lapCount=0;
    display.textContent='00:00.00';
    laps.replaceChildren();
    start.textContent='Start';
    analogHand.style.transform='translateX(-50%) rotate(0deg)';
    subdialHand.style.transform='translateX(-50%) rotate(0deg)';
  });

  bgBtn?.addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  fontBtn?.addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
  });

  textBtn?.addEventListener('click',()=>{
    cycleData(m,'text',['dark','soft','blue','rose','white','cream']);
  });

  const syncModeControl=()=>{
    const analog=m.dataset.stopwatchMode==='analog';
    modeBtn?.classList.toggle('is-active',analog);
    const icon=modeBtn?.querySelector('span');
    if(icon)icon.textContent=analog?'◴':'◷';
  };

  modeBtn?.addEventListener('click',()=>{
    const analog=m.dataset.stopwatchMode!=='analog';
    m.dataset.stopwatchMode=analog?'analog':'digital';
    syncModeControl();
    render();
  });

  m._boardGetState=()=>({
    elapsed:current(),
    running,
    laps:[...laps.querySelectorAll('.stopwatch-lap-row')].reverse().map(row=>({
      label:row.querySelector('span')?.textContent||'',
      time:row.querySelector('strong')?.textContent||''
    }))
  });
  m._boardSetState=state=>{
    if(!state)return;
    cancelAnimationFrame(raf);
    running=false;
    elapsed=Math.max(0,Number(state.elapsed)||0);
    startedAt=0;
    lapCount=0;
    laps.replaceChildren();
    for(const item of Array.isArray(state.laps)?state.laps:[]){
      lapCount++;
      const row=document.createElement('div');
      row.className='stopwatch-lap-row';
      row.innerHTML=`<span>${item.label||`Lap ${lapCount}`}</span><strong>${item.time||format(elapsed)}</strong>`;
      laps.prepend(row);
    }
    if(state.running&&elapsed>0){
      startedAt=performance.now();
      running=true;
      start.textContent='Pause';
    }else start.textContent=elapsed>0?'Start':'Start';
    render();
  };

  syncModeControl();
  render();
  m._cleanup=()=>cancelAnimationFrame(raf);
}

;
function setupMagnifier(m){
  const lens=m.querySelector('.magnifier-lens');
  const liveView=m.querySelector('.magnifier-live-view');
  const zoomValue=m.querySelector('.magnifier-zoom-value');
  const handleValue=m.querySelector('.magnifier-handle span');
  const zoomOut=m.querySelector('.magnifier-zoom-out');
  const zoomIn=m.querySelector('.magnifier-zoom-in');
  let zoom=clamp(Number(m.dataset.zoom)||2,1.5,3);
  let target=null;
  let clone=null;
  let lastCloneAt=0;
  let raf=0;
  let dead=false;

  const lensCenter=()=>{
    const rect=lens.getBoundingClientRect();
    return screenToBoard(rect.left+rect.width/2,rect.top+rect.height/2);
  };

  const targetUnderLens=()=>{
    const center=lensCenter();
    const candidates=[...workspace.querySelectorAll('.module')].filter(module=>{
      if(module===m||module.dataset.type==='magnifier'||!module.isConnected)return false;
      const left=module.offsetLeft,top=module.offsetTop;
      return center.x>=left&&center.x<=left+module.offsetWidth&&center.y>=top&&center.y<=top+module.offsetHeight;
    });
    return candidates.sort((a,b)=>{
      const z=(Number(a.style.zIndex)||0)-(Number(b.style.zIndex)||0);
      return z||([...workspace.children].indexOf(a)-[...workspace.children].indexOf(b));
    }).at(-1)||null;
  };

  const copyLiveState=(source,next)=>{
    const sourceFields=[...source.querySelectorAll('input,textarea,select')];
    const nextFields=[...next.querySelectorAll('input,textarea,select')];
    sourceFields.forEach((field,index)=>{
      const copy=nextFields[index];
      if(!copy)return;
      copy.value=field.value;
      if('checked'in field)copy.checked=field.checked;
    });
    next.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
    next.removeAttribute('id');
    next.querySelectorAll('button,input,textarea,select,a,[contenteditable]').forEach(control=>{
      control.tabIndex=-1;
      control.setAttribute('aria-hidden','true');
    });
  };

  const rebuildClone=nextTarget=>{
    liveView.replaceChildren();
    clone=null;
    if(!nextTarget)return;
    const next=nextTarget.cloneNode(true);
    next.classList.remove('is-selected','is-dragging','is-over-trash','is-snap-target','snap-pop');
    next.classList.add('magnifier-source-clone');
    next.setAttribute('aria-hidden','true');
    copyLiveState(nextTarget,next);
    next.style.width=`${nextTarget.offsetWidth}px`;
    next.style.height=`${nextTarget.offsetHeight}px`;
    next.style.minWidth='0';
    next.style.minHeight='0';
    next.style.maxWidth='none';
    next.style.maxHeight='none';
    next.style.margin='0';
    next.style.zIndex='1';
    next.style.pointerEvents='none';
    liveView.appendChild(next);
    const sourceCanvases=[...nextTarget.querySelectorAll('canvas')];
    const nextCanvases=[...next.querySelectorAll('canvas')];
    sourceCanvases.forEach((source,index)=>{
      const copy=nextCanvases[index];
      if(!copy)return;
      try{copy.getContext('2d')?.drawImage(source,0,0)}catch{}
    });
    clone=next;
  };

  const syncZoom=()=>{
    zoom=clamp(Math.round(zoom*4)/4,1.5,3);
    m.dataset.zoom=String(zoom);
    const label=`${Number.isInteger(zoom)?zoom:zoom.toFixed(2).replace(/0$/,'')}×`;
    zoomValue.textContent=label;
    m.querySelector('.magnifier-zoom-readout').textContent=label;
    handleValue.textContent=label;
    zoomOut.disabled=zoom<=1.5;
    zoomIn.disabled=zoom>=3;
    notifyBoardChanged('magnifier-zoom');
  };

  const positionClone=()=>{
    if(!clone||!target)return;
    const center=lensCenter();
    clone.style.setProperty('left',`${liveView.offsetWidth/2+(target.offsetLeft-center.x)*zoom}px`,'important');
    clone.style.setProperty('top',`${liveView.offsetHeight/2+(target.offsetTop-center.y)*zoom}px`,'important');
    clone.style.setProperty('transform-origin','0 0','important');
    clone.style.setProperty('transform',`scale(${zoom})`,'important');
  };

  const loop=now=>{
    if(dead||!m.isConnected)return;
    const nextTarget=targetUnderLens();
    if(nextTarget!==target||now-lastCloneAt>220){
      target=nextTarget;
      rebuildClone(target);
      lastCloneAt=now;
      m.classList.toggle('has-magnified-target',Boolean(target));
    }
    positionClone();
    raf=requestAnimationFrame(loop);
  };

  zoomOut.addEventListener('click',()=>{zoom-=.25;syncZoom()});
  zoomIn.addEventListener('click',()=>{zoom+=.25;syncZoom()});
  syncZoom();
  raf=requestAnimationFrame(loop);

  m._boardGetState=()=>({zoom});
  m._boardSetState=state=>{zoom=clamp(Number(state?.zoom)||2,1.5,3);syncZoom()};
  const priorCleanup=m._cleanup;
  m._cleanup=()=>{dead=true;cancelAnimationFrame(raf);priorCleanup?.()};
}

;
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

;
function setupStarChart(m){
  const importView=m.querySelector('.starchart-import');
  const dashboard=m.querySelector('.starchart-dashboard');
  const className=m.querySelector('.starchart-class-name');
  const wholeClassName=m.querySelector('.starchart-whole-class-name');
  const wholeClassLogo=m.querySelector('.starchart-whole-badge');
  const changeClass=m.querySelector('.starchart-change-class');
  const modeToggle=m.querySelector('.pbis-scope-toggle');
  const studentView=m.querySelector('.starchart-student-view');
  const wholeView=m.querySelector('.starchart-whole-view');
  const studentGrid=m.querySelector('.starchart-student-grid');
  const noStudents=m.querySelector('.starchart-no-students');
  const wholeCount=m.querySelector('.starchart-whole-count b');
  const wholeBundles=m.querySelector('.starchart-whole-bundles');
  const wholeAdd=m.querySelector('.starchart-whole-add');
  const wholeRemove=m.querySelector('.starchart-whole-remove');
  const showAllButton=m.querySelector('.starchart-show-all');
  const search=document.createElement('input');search.type='search';search.className='starchart-search';search.placeholder='Find a student';search.setAttribute('aria-label','Find a student');
  m.querySelector('.starchart-student-toolbar').prepend(search);
  const filterStudents=()=>{
    const query=search.value.trim().toLocaleLowerCase();let visible=0;
    studentGrid.querySelectorAll('.starchart-student-row').forEach(row=>{row.hidden=!row.querySelector('strong').textContent.toLocaleLowerCase().includes(query);if(!row.hidden)visible++});
    noStudents.hidden=visible>0;
    noStudents.textContent=roster?.students?.length?'No students match your search.':'Add students in Class View to begin awarding stars.';
    if(showAllStudents)scheduleShowAllSize();
  };
  search.addEventListener('input',filterStudents);
  let activeClassId='';
  let pendingClassId='';
  let roster=null;
  let progress=normalizeStarChartProgress(null,[]);
  let showAllStudents=false;
  let collapsedHeight=Math.max(380,m.offsetHeight||560);
  let collapsedWidth=Math.max(380,m.offsetWidth||700);
  let showAllFrame=0;
  const flyingStars=new Set();
  const awardFrames=new Set();
  const studentRows=new Map();
  let awardFrame=0;
  const pendingAwards=new Map();
  const displayedCount=(key,total)=>Math.max(0,normalizeStarChartCount(total)-(pendingAwards.get(key)||0));
  const clearAwards=()=>{
    cancelAnimationFrame(awardFrame);awardFrame=0;awardFrames.clear();
    flyingStars.forEach(star=>star.remove());flyingStars.clear();pendingAwards.clear();
  };
  const bundleLevels=[
    {weight:1000,level:3,label:'1K'},
    {weight:100,level:2,label:'100'},
    {weight:10,level:1,label:'10'},
    {weight:1,level:0,label:'1'}
  ];

  const currentRoster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;

  const syncShowAllSize=()=>{
    showAllFrame=0;
    if(document.fullscreenElement===m)return;
    if(!showAllStudents||progress.mode!=='student'||studentView.hidden||studentGrid.hidden){
      if(showAllStudents){m.style.height=`${collapsedHeight}px`;m.style.width=`${collapsedWidth}px`;}
      return;
    }
    // Natural height follows the shelf and padding together, without a second resize on landing.
    m.style.width=`${Math.max(1000,collapsedWidth)}px`;
    m.style.height='auto';
  };

  const scheduleShowAllSize=()=>{
    if(showAllFrame)cancelAnimationFrame(showAllFrame);
    showAllFrame=requestAnimationFrame(syncShowAllSize);
  };

  const setShowAllStudents=(show,{notify=false,captureHeight=true}={})=>{
    const next=Boolean(show);
    if(next&&!showAllStudents&&captureHeight){collapsedHeight=Math.max(380,m.offsetHeight||collapsedHeight);collapsedWidth=Math.max(380,m.offsetWidth||collapsedWidth);}
    showAllStudents=next;
    m.classList.toggle('is-showing-all-students',showAllStudents);
    showAllButton.setAttribute('aria-pressed',String(showAllStudents));
    if(roster)renderStudentGrid();
    if(showAllStudents)scheduleShowAllSize();
    else{
      if(showAllFrame)cancelAnimationFrame(showAllFrame);
      showAllFrame=0;
      if(document.fullscreenElement!==m){m.style.height=`${collapsedHeight}px`;m.style.width=`${collapsedWidth}px`;}
    }
    if(notify)notifyBoardChanged('star-chart-show-all');
  };

  const renderStarBundles=(container,total,ownerLabel)=>{
    const count=normalizeStarChartCount(total);
    if(container.dataset.total===String(count)&&container._starOwner===ownerLabel)return;
    container._starOwner=ownerLabel;
    container.querySelector('.is-award-slot')?.remove();
    const previous=[...container.children];let position=0;
    container.dataset.total=String(count);
    if(!count){
      container.replaceChildren();
      const empty=document.createElement('span');
      empty.className='starchart-star-empty';
      empty.textContent='No stars yet';
      container.append(empty);
      return;
    }

    let remaining=count;
    bundleLevels.forEach(level=>{
      const quantity=Math.floor(remaining/level.weight);
      for(let index=0;index<quantity&&remaining>0;index++){
        const value=level.weight;
        remaining-=value;
        const old=previous[position++];
        if(old?.dataset.bundleValue===String(value))continue;
        const token=document.createElement('span');
        token.className=`starchart-star-token starchart-star-token--level-${level.level}`;
        if(value>level.weight)token.classList.add('is-bundle');
        token.dataset.bundleValue=String(value);
        const represented=value===1?'1 star':`${value.toLocaleString()} stars`;
        token.setAttribute('role','img');token.setAttribute('aria-label',`${represented} for ${ownerLabel}`);
        token.title=`${represented}${value>1?' grouped together':''}`;
        const icon=document.createElement('span');icon.textContent='★';icon.setAttribute('aria-hidden','true');
        const badge=document.createElement('small');badge.textContent=value>=1000&&value%1000===0?`${value/1000}K`:value.toLocaleString();badge.setAttribute('aria-hidden','true');
        token.append(icon,badge);if(old)old.replaceWith(token);else container.append(token);
      }
    });
    previous.slice(position).forEach(node=>node.remove());
  };

  const tokenCount=(total,whole=false)=>{
    let remaining=total,count=0;
    for(const level of bundleLevels){count+=Math.floor(remaining/level.weight);remaining%=level.weight;}
    return count;
  };
  const reserveLandingSlot=(container,count,key)=>{
    const existing=container.querySelector('.is-award-slot');
    if(!pendingAwards.has(key)||tokenCount(count+1)<=tokenCount(count)){existing?.remove();return;}
    if(existing)return;
    container.querySelector('.starchart-star-empty')?.remove();
    const slot=document.createElement('span');slot.className='starchart-star-token is-award-slot';slot.style.visibility='hidden';slot.setAttribute('aria-hidden','true');container.append(slot);
  };
  const landingTargetFor=(studentKey,includePending=true)=>{
    const container=studentKey==='__whole__'?wholeBundles:studentRows.get(studentKey)?.stage;
    if(!container)return null;
    const tokens=container.querySelectorAll('.starchart-star-token');
    const total=studentKey==='__whole__'?progress.wholeClassStars:progress.studentStars[studentKey];
    const next=displayedCount(studentKey,total)+(includePending&&pendingAwards.has(studentKey)?1:0);
    return tokens[Math.min(tokens.length,tokenCount(next,studentKey==='__whole__'))-1]||container;
  };

  // One read phase followed by one transform-only write phase for all concurrent stars.
  const tickAwards=now=>{
    awardFrame=0;
    const targets=new Map(),finished=[];
    for(const flight of awardFrames){
      if(targets.has(flight.key))continue;
      const target=landingTargetFor(flight.key);
      targets.set(flight.key,target?.isConnected?target.getBoundingClientRect():null);
    }
    for(const flight of awardFrames){
      const rect=targets.get(flight.key),age=Math.min(1,(now-flight.started)/620);
      if(!rect){finished.push(flight);continue;}
      const endX=rect.left+rect.width/2,endY=rect.top+rect.height/2;
      if(!flight.path){
        const rise=Math.min(44,Math.abs(endX-flight.x)*.22+20);
        flight.path={x:flight.x,y:flight.y,cx:flight.x+(endX-flight.x)*.25,cy:Math.min(flight.y,endY)-rise,ex:endX,ey:endY,start:flight.started,end:flight.started+620};
      }
      let path=flight.path;
      const sample=()=>{
        const duration=path.end-path.start,t=Math.min(1,(now-path.start)/duration),u=1-t;
        return {t,x:u*u*u*path.x+3*u*u*t*path.cx+(3*u*t*t+t*t*t)*path.ex,y:u*u*u*path.y+3*u*u*t*path.cy+(3*u*t*t+t*t*t)*path.ey,
          vx:(3*u*u*(path.cx-path.x)+6*u*t*(path.ex-path.cx))/duration,vy:(3*u*u*(path.cy-path.y)+6*u*t*(path.ey-path.cy))/duration};
      };
      let point=sample();
      if(Math.hypot(endX-path.ex,endY-path.ey)>1){
        // Continue from the current position and velocity when a row slides or stars regroup.
        // Retargeting must never teleport every in-flight star to the new layout.
        const duration=Math.max(90,path.end-now);
        path=flight.path={x:point.x,y:point.y,cx:point.x+point.vx*duration/3,cy:point.y+point.vy*duration/3,ex:endX,ey:endY,start:now,end:now+duration};
        point=sample();
      }
      if(point.t>=1){finished.push(flight);continue;}
      flight.star.style.opacity=String(Math.min(1,age/.12));
      flight.star.style.transform=`translate3d(${point.x}px,${point.y}px,0) translate(-50%,-50%) scale(${.7+Math.sin(age*Math.PI)*.4}) rotate(${-18+36*age}deg)`;
    }
    const landed=new Set();
    for(const flight of finished){
      awardFrames.delete(flight);flyingStars.delete(flight.star);flight.star.remove();
      flight.complete();landed.add(flight.key);
    }
    if(finished.length){
      renderCounts();
      for(const key of landed){
        const target=landingTargetFor(key,false);if(!target)continue;
        target._awardPop?.cancel();
        target._awardPop=target.animate([{transform:'scale(1)'},{transform:'scale(1.18)',offset:.35},{transform:'scale(1)'}],{duration:240,easing:'cubic-bezier(.2,.7,.3,1)'});
      }
    }
    if(awardFrames.size)awardFrame=requestAnimationFrame(tickAwards);
  };
  const animateStarAward=(sourceRect,studentKey,complete)=>{
    if(!sourceRect||!landingTargetFor(studentKey)||matchMedia('(prefers-reduced-motion: reduce)').matches){complete();renderCounts();return;}
    const star=document.createElement('span');star.className='starchart-flying-star';star.textContent='★';star.setAttribute('aria-hidden','true');
    const x=sourceRect.left+sourceRect.width*.65,y=sourceRect.top+sourceRect.height*.5;
    star.style.cssText=`left:0;top:0;opacity:0;will-change:transform,opacity;transform:translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    (document.fullscreenElement===m?m:document.body).append(star);flyingStars.add(star);
    awardFrames.add({star,key:studentKey,x,y,started:performance.now(),complete});
    if(!awardFrame)awardFrame=requestAnimationFrame(tickAwards);
  };

  const setSubtractPanelOpen=(card,open)=>{
    studentGrid.querySelectorAll('.starchart-subtract-panel').forEach(panel=>panel.hidden=true);
    studentGrid.querySelectorAll('.starchart-subtract-toggle').forEach(button=>button.setAttribute('aria-expanded','false'));
    studentGrid.querySelectorAll('.starchart-student-row.is-subtract-open').forEach(row=>row.classList.remove('is-subtract-open'));
    const panel=card?.querySelector('.starchart-subtract-panel');
    const toggle=card?.querySelector('.starchart-subtract-toggle');
    if(!panel||!toggle||!open){if(showAllStudents)scheduleShowAllSize();return}
    panel.hidden=false;
    card.classList.add('is-subtract-open');
    toggle.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>{const input=panel.querySelector('input');input?.focus({preventScroll:true});input?.select()});
    if(showAllStudents)scheduleShowAllSize();
  };

  const fitOverviewStars=stage=>{
    if(!showAllStudents||!stage.isConnected)return;
    const width=stage.clientWidth,count=stage.querySelectorAll('.starchart-star-token').length;if(!width||!count)return;
    let bestSize=0,columns=5;
    for(let cols=5;cols<=Math.max(5,count);cols++){
      const rows=Math.ceil(count/cols),size=Math.min(40,(width-(cols-1)*2)/cols,(64-(rows-1)*2)/rows);
      if(size>bestSize){bestSize=size;columns=cols;}
    }
    stage.style.setProperty('--star-columns',String(columns));
    stage.style.setProperty('--overview-star-size',`${Math.max(1,Math.floor(bestSize*10)/10)}px`);
  };
  const starLayoutObserver=new ResizeObserver(entries=>entries.forEach(entry=>fitOverviewStars(entry.target)));
  const renderStudentGrid=()=>{
    starLayoutObserver.disconnect();
    const focused=document.activeElement;
    const focusedKey=studentGrid.contains(focused)?focused.closest('[data-student-key]')?.dataset.studentKey:null;
    const focusedAction=focused?.dataset.starAction;
    studentGrid.replaceChildren();studentRows.clear();
    const students=roster?.students||[];
    studentGrid.style.setProperty('--starchart-student-count',String(students.length));
    noStudents.hidden=students.length>0;
    studentGrid.hidden=!students.length;

    students.forEach(name=>{
      const key=starChartStudentKey(name);
      const count=displayedCount(key,progress.studentStars[key]);
      const row=document.createElement('article');
      row.className='starchart-student-row';
      row.dataset.studentKey=key;

      const main=document.createElement('div');main.className='starchart-student-row__main';
      const nameButton=document.createElement('button');
      nameButton.type='button';nameButton.className='starchart-student-name';nameButton.dataset.starAction='add';nameButton.setAttribute('aria-label',`Award a star to ${name}`);nameButton.title=`Click to award a star to ${name}`;
      const label=document.createElement('strong');label.textContent=name;label.title=name;
      const exact=document.createElement('span');
      const exactNumber=document.createElement('b');exactNumber.textContent=count.toLocaleString();
      exact.append(exactNumber,document.createTextNode(` ${count===1?'star':'stars'} total`));
      const avatar=document.createElement('span');avatar.className='starchart-student-avatar';avatar.setAttribute('aria-hidden','true');
      const profile=roster.studentProfiles?.[key],visual=studentProfileVisual(name,roster.id);
      avatar.style.setProperty('--avatar-hue',visual.hue);
      if(profile?.image){const image=document.createElement('img');image.src=profile.image;image.alt='';image.decoding='async';avatar.append(image);}
      else avatar.textContent=profile?.emoji||visual.initials;
      exact.className='starchart-student-total';
      nameButton.append(avatar,label);

      const starStage=document.createElement('div');starStage.className='starchart-star-stage';starStage.setAttribute('aria-label',`${count} stars earned by ${name}`);
      renderStarBundles(starStage,count,name);
      reserveLandingSlot(starStage,count,key);

      const subtractToggle=document.createElement('button');
      subtractToggle.type='button';subtractToggle.className='starchart-subtract-toggle';subtractToggle.dataset.subtractToggle='';subtractToggle.disabled=count===0;subtractToggle.setAttribute('aria-expanded','false');subtractToggle.setAttribute('aria-label',`Subtract multiple stars from ${name}`);
      subtractToggle.title='Remove Stars';
      subtractToggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
      const stars=document.createElement('div');stars.className='starchart-student-stars';stars.append(starStage,exact);
      main.append(nameButton,stars,subtractToggle);

      const panel=document.createElement('div');panel.className='starchart-subtract-panel';panel.hidden=true;
      const prompt=document.createElement('span');prompt.textContent=`Take stars away from ${name}`;
      const form=document.createElement('form');form.className='starchart-subtract-form';
      const input=document.createElement('input');input.type='number';input.min='1';input.max=String(count);input.step='1';input.value='1';input.inputMode='numeric';input.setAttribute('aria-label',`Number of stars to subtract from ${name}`);
      const takeAway=document.createElement('button');takeAway.type='submit';takeAway.textContent='Take Away';
      const reset=document.createElement('button');reset.type='button';reset.className='starchart-subtract-reset';reset.textContent='Reset';reset.title='Reset stars to 0';reset.setAttribute('aria-label',`Reset stars for ${name} to zero`);
      reset.addEventListener('click',event=>{event.stopPropagation();if(!activeClassId)return;clearAwards();progress.studentStars[key]=0;persistProgress()});
      const cancel=document.createElement('button');cancel.type='button';cancel.className='starchart-subtract-cancel';cancel.dataset.subtractCancel='';cancel.textContent='Cancel';
      subtractToggle.addEventListener('click',event=>{
        event.stopPropagation();
        setSubtractPanelOpen(row,subtractToggle.getAttribute('aria-expanded')!=='true');
      });
      cancel.addEventListener('click',event=>{event.stopPropagation();setSubtractPanelOpen(row,false)});
      form.addEventListener('submit',event=>{
        event.preventDefault();event.stopPropagation();
        if(!activeClassId)return;
        const currentValue=normalizeStarChartCount(progress.studentStars[key]);
        const requestedValue=Math.round(Number(input.value));
        if(!currentValue||!Number.isFinite(requestedValue)||requestedValue<1)return;
        clearAwards();
        progress.studentStars[key]=normalizeStarChartCount(currentValue-Math.min(currentValue,requestedValue));
        persistProgress();
        if(showAllStudents)scheduleShowAllSize();
      });
      form.append(input,takeAway,reset,cancel);panel.append(prompt,form);
      row.append(main,panel);studentGrid.append(row);
      studentRows.set(key,{stage:starStage,total:exact,remove:subtractToggle,input,name,signature:`${count}:${pendingAwards.has(key)}`});
      starLayoutObserver.observe(starStage);fitOverviewStars(starStage);
      if(focusedKey===key&&focusedAction)row.querySelector(`[data-star-action="${focusedAction}"]`)?.focus({preventScroll:true});
    });
    filterStudents();
  };

  // Preserve portraits, focused inputs, and existing stars on score-only updates.
  const renderCounts=()=>{
    if(!roster)return;
    const shownWhole=displayedCount('__whole__',progress.wholeClassStars);
    wholeCount.textContent=String(shownWhole);wholeRemove.disabled=progress.wholeClassStars===0;
    renderStarBundles(wholeBundles,shownWhole,roster.name);
    reserveLandingSlot(wholeBundles,shownWhole,'__whole__');
    for(const [key,row] of studentRows){
      const count=displayedCount(key,progress.studentStars[key]),signature=`${count}:${pendingAwards.has(key)}`;
      if(row.signature===signature)continue;
      row.signature=signature;
      row.total.querySelector('b').textContent=count.toLocaleString();
      row.total.lastChild.textContent=` ${count===1?'star':'stars'} total`;
      row.remove.disabled=count===0;row.input.max=String(count);
      row.stage.setAttribute('aria-label',`${count} stars earned by ${row.name}`);
      renderStarBundles(row.stage,count,row.name);reserveLandingSlot(row.stage,count,key);
      fitOverviewStars(row.stage);
    }
  };

  const render=()=>{
    const hasClass=Boolean(roster&&activeClassId);
    importView.hidden=hasClass;
    dashboard.hidden=!hasClass;
    modeToggle.hidden=!hasClass;
    if(!hasClass)return;
    className.textContent=roster.name;
    wholeClassName.textContent=roster.name;
    wholeClassLogo.replaceChildren();
    wholeClassLogo.style.setProperty('--avatar-hue',String(studentProfileVisual(roster.name,roster.id).hue));
    if(roster.logoImage){const image=document.createElement('img');image.src=roster.logoImage;image.alt='';wholeClassLogo.append(image);}else wholeClassLogo.textContent=normalizeClassLogo(roster.logo);
    const mode=progress.mode==='whole'?'whole':'student';
    modeToggle.textContent=mode==='whole'?'Whole Class':'Student';
    modeToggle.setAttribute('aria-pressed',String(mode==='whole'));
    modeToggle.setAttribute('aria-label',mode==='whole'?'Whole Class mode: switch to Student':'Student mode: switch to Whole Class');
    studentView.hidden=mode!=='student';
    wholeView.hidden=mode!=='whole';
    renderStudentGrid();renderCounts();
    if(showAllStudents)scheduleShowAllSize();
  };

  const loadClass=(classId,{notify=false}={})=>{
    const next=readPbisClassRosters().find(item=>item.id===classId);
    if(!next){
      clearAwards();activeClassId='';roster=null;progress=normalizeStarChartProgress(null,[]);render();return false;
    }
    if(activeClassId!==next.id){clearAwards();search.value='';}
    activeClassId=next.id;
    pendingClassId='';
    localStorage.setItem(starChartLastClassStorageKey(),activeClassId);
    roster=next;
    progress=normalizeStarChartProgress(next.starChart,next.students);
    render();
    if(notify)notifyBoardChanged('star-chart-class');
    return true;
  };

  const persistProgress=()=>{
    const saved=writeClassStarChart(activeClassId,progress);
    if(saved)progress=saved;
  };

  const awardStar=(key,source)=>{
    const whole=key==='__whole__',current=normalizeStarChartCount(whole?progress.wholeClassStars:progress.studentStars[key]),next=normalizeStarChartCount(current+1);
    if(!activeClassId||next===current)return;
    const classId=activeClassId;
    pendingAwards.set(key,(pendingAwards.get(key)||0)+1);
    if(whole)progress.wholeClassStars=next;else progress.studentStars[key]=next;
    // Save immediately; only the visible total is held back while the star travels.
    persistProgress();playUiSfx('star-award',1,m);
    animateStarAward(source,key,()=>{
      if(activeClassId!==classId||!pendingAwards.has(key))return;
      const left=pendingAwards.get(key)-1;if(left)pendingAwards.set(key,left);else pendingAwards.delete(key);
    });
  };

  modeToggle.addEventListener('click',()=>{
    clearAwards();
    progress.mode=progress.mode==='whole'?'student':'whole';
    persistProgress();
    notifyBoardChanged('star-chart-mode');
  });

  studentGrid.addEventListener('click',event=>{
    const target=event.target instanceof Element?event.target:null;
    const row=target?.closest('[data-student-key]');
    if(!row||!activeClassId)return;
    if(target.closest('[data-subtract-toggle],.starchart-subtract-panel,.starchart-star-token'))return;
    const action=target.closest('[data-star-action]');
    const key=row.dataset.studentKey;
    awardStar(key,(action||row).getBoundingClientRect());
  });

  studentGrid.addEventListener('wheel',event=>{
    if(studentGrid.scrollHeight>studentGrid.clientHeight+1)event.stopPropagation();
  },{passive:true});
  showAllButton.addEventListener('click',()=>setShowAllStudents(!showAllStudents,{notify:true}));

  wholeAdd.addEventListener('click',()=>{
    awardStar('__whole__',wholeAdd.getBoundingClientRect());
  });
  wholeView.querySelector('.starchart-whole-card').addEventListener('click',event=>{if(!event.target.closest('button,.starchart-star-token'))wholeAdd.click()});
  wholeRemove.addEventListener('click',()=>{
    clearAwards();
    progress.wholeClassStars=normalizeStarChartCount(progress.wholeClassStars-1);
    persistProgress();
  });
  changeClass.addEventListener('click',()=>{
    clearAwards();
    activeClassId='';pendingClassId='';roster=null;progress=normalizeStarChartProgress(null,[]);localStorage.removeItem(starChartLastClassStorageKey());render();notifyBoardChanged('star-chart-class');
  });

  m.querySelector('.starchart-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.starchart-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.starchart-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachRosterLoader=attachClassRosterLoader(m.querySelector('.starchart-loader-anchor'),(_names,selectedRoster)=>loadClass(selectedRoster.id,{notify:true}));
  const syncRosterProgress=next=>{
    const fresh=normalizeStarChartProgress(next.starChart,next.students);
    // A reset/removal from another tile cancels flights instead of hiding the new score.
    if([...pendingAwards.keys()].some(key=>(key==='__whole__'?fresh.wholeClassStars:fresh.studentStars[key]||0)<(key==='__whole__'?progress.wholeClassStars:progress.studentStars[key]||0)))clearAwards();
    roster=next;progress=fresh;render();
  };
  const handleClassesChange=()=>{
    if(!activeClassId){if(pendingClassId)loadClass(pendingClassId);return}
    const next=currentRoster();
    if(!next){clearAwards();activeClassId='';roster=null;progress=normalizeStarChartProgress(null,[]);localStorage.removeItem(starChartLastClassStorageKey());render();return}
    syncRosterProgress(next);
  };
  const handleStarChartChange=event=>{
    if(event.detail?.classId!==activeClassId)return;
    const fresh=normalizeStarChartProgress(event.detail.progress,roster?.students||[]);
    if([...pendingAwards.keys()].some(key=>(key==='__whole__'?fresh.wholeClassStars:fresh.studentStars[key]||0)<(key==='__whole__'?progress.wholeClassStars:progress.studentStars[key]||0)))clearAwards();
    const modeChanged=fresh.mode!==progress.mode;
    progress=fresh;
    if(modeChanged||studentView.hidden!==(progress.mode!=='student'))render();else renderCounts();
  };
  window.addEventListener('teachertiles:classeschange',handleClassesChange);
  window.addEventListener('teachertiles:starchartchange',handleStarChartChange);

  m._boardGetState=()=>({classId:activeClassId,showAllStudents,collapsedHeight,collapsedWidth});
  m._boardSetState=state=>{
    if(Number.isFinite(Number(state?.collapsedHeight)))collapsedHeight=clamp(Number(state.collapsedHeight),380,BOARD_HEIGHT);
    if(Number.isFinite(Number(state?.collapsedWidth)))collapsedWidth=clamp(Number(state.collapsedWidth),380,BOARD_WIDTH);
    setShowAllStudents(Boolean(state?.showAllStudents),{captureHeight:false});
    const classId=String(state?.classId||'');
    if(!classId)return;
    if(!loadClass(classId))pendingClassId=classId;
  };
  const lastClassId=localStorage.getItem(starChartLastClassStorageKey())||'';
  if(!lastClassId||!loadClass(lastClassId))render();

  let lastWidth=m.clientWidth;
  const overviewResize=new ResizeObserver(()=>{const width=m.clientWidth;if(width===lastWidth)return;lastWidth=width;if(showAllStudents)scheduleShowAllSize();});
  overviewResize.observe(m);
  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();detachRosterLoader();overviewResize.disconnect();starLayoutObserver.disconnect();
    clearAwards();
    flyingStars.forEach(star=>star.remove());flyingStars.clear();
    if(showAllFrame)cancelAnimationFrame(showAllFrame);
    window.removeEventListener('teachertiles:classeschange',handleClassesChange);
    window.removeEventListener('teachertiles:starchartchange',handleStarChartChange);
  };
}

;
function setupClassMeter(m){
  const importView=m.querySelector('.classmeter-import');
  const dashboard=m.querySelector('.classmeter-dashboard');
  const className=m.querySelector('.classmeter-class-name');
  const classLogo=m.querySelector('.classmeter-class-logo');
  const changeClass=m.querySelector('.classmeter-change-class');
  const meter=m.querySelector('.classmeter-meter');
  const percent=m.querySelector('.classmeter-percent');
  const winCount=m.querySelector('.classmeter-win-count b');
  const headerActions=document.createElement('div');headerActions.className='pbis-header-actions';changeClass.before(headerActions);headerActions.append(m.querySelector('.classmeter-win-count'),changeClass);
  movePbisClassHeaderToFooter(m,'.classmeter-header');
  const fillButton=m.querySelector('.classmeter-fill');
  const decreaseButton=m.querySelector('.classmeter-decrease');
  const orientationButton=m.querySelector('.classmeter-orientation');
  const orientationIcon=orientationButton.querySelector('span');
  const orientationLabel=orientationButton.querySelector('strong');
  const settingsToggle=m.querySelector('.classmeter-settings-toggle');
  const settings=m.querySelector('.classmeter-settings');
  const removeWin=m.querySelector('.classmeter-remove-win');
  const resetWins=m.querySelector('.classmeter-reset-wins');

  const resetProgress=m.querySelector('.classmeter-reset-progress');
  m.querySelector('.classmeter-hover-tools').insertBefore(resetProgress,m.querySelector('.classmeter-orientation'));resetProgress.textContent='Reset';resetProgress.title='Reset current meter; keep earned fills';
  const popup=m.querySelector('.classmeter-win-popup');
  let activeClassId='';
  let pendingClassId='';
  let roster=null;
  let progress=normalizeClassMeterProgress(null);
  let holding=false;
  let holdFrame=0;
  let lastFrameAt=0;
  let celebrationTimer=0;
  let celebrating=false;
  let stopFillSfx=null;

  const currentRoster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const renderProgress=()=>{
    const fill=Math.max(0,Math.min(100,Number(progress.fill)||0));
    m.style.setProperty('--classmeter-fill',`${fill}%`);
    m.classList.toggle('has-meter-fill',fill>0);
    meter.setAttribute('aria-valuenow',String(Math.round(fill)));
    percent.textContent=`${Math.round(fill)}%`;
    winCount.textContent=String(normalizeStarChartCount(progress.wins));
    decreaseButton.disabled=fill<=0||celebrating;

    resetProgress.disabled=fill<=0||celebrating;
    removeWin.disabled=progress.wins<=0;
    resetWins.disabled=progress.wins<=0;
  };

  const render=()=>{
    const hasClass=Boolean(roster&&activeClassId);
    importView.hidden=hasClass;
    dashboard.hidden=!hasClass;
    if(!hasClass)return;
    className.textContent=roster.name;
    classLogo.textContent=normalizeClassLogo(roster.logo);
    renderProgress();
  };

  const persistProgress=()=>{
    const saved=writeClassMeter(activeClassId,progress);
    if(saved)progress=saved;
    renderProgress();
  };

  const setSettingsOpen=open=>{
    const show=Boolean(open);
    settings.hidden=!show;
    settingsToggle.setAttribute('aria-expanded',String(show));
  };

  const setOrientation=(orientation,{resize=false,notify=false}={})=>{
    const horizontal=orientation==='horizontal';
    m.dataset.orientation=horizontal?'horizontal':'vertical';
    orientationIcon.textContent=horizontal?'↕':'↔';
    orientationLabel.textContent=horizontal?'Vertical':'Horizontal';
    orientationButton.setAttribute('aria-label',`Switch to ${horizontal?'vertical':'horizontal'} meter`);
    if(resize){
      const width=horizontal?680:420;
      const height=horizontal?360:610;
      m.style.width=`${width}px`;
      m.style.height=`${height}px`;
      m.style.left=`${clamp(m.offsetLeft,0,BOARD_WIDTH-width)}px`;
      m.style.top=`${clamp(m.offsetTop,0,BOARD_HEIGHT-height)}px`;
    }
    if(notify)notifyBoardChanged('class-meter-orientation');
  };

  const stopHolding=({persist=true}={})=>{
    stopFillSfx?.();
    stopFillSfx=null;
    if(!holding)return;
    holding=false;
    m.classList.remove('is-meter-filling');
    if(holdFrame)cancelAnimationFrame(holdFrame);
    holdFrame=0;
    if(persist&&activeClassId&&!celebrating)persistProgress();
  };

  const celebrateFilledMeter=()=>{
    stopHolding({persist:false});
    celebrating=true;
    const saved=writeClassMeter(activeClassId,{fill:0,wins:normalizeStarChartCount(progress.wins+1)})||normalizeClassMeterProgress({fill:0,wins:progress.wins+1});
    progress={...saved,fill:100};
    renderProgress();
    m.classList.add('is-meter-filled');
    popup.hidden=false;
    launchConfetti(m);
    playUiSfx('tile-effect',1,m);
    clearTimeout(celebrationTimer);
    celebrationTimer=setTimeout(()=>{
      celebrating=false;
      progress=normalizeClassMeterProgress(saved);
      m.classList.remove('is-meter-filled');
      popup.hidden=true;
      renderProgress();
    },1500);
  };

  const fillTick=timestamp=>{
    if(!holding||celebrating)return;
    if(!lastFrameAt)lastFrameAt=timestamp;
    const elapsed=Math.min(50,Math.max(0,timestamp-lastFrameAt));
    lastFrameAt=timestamp;
    progress.fill=Math.min(100,progress.fill+elapsed*.022);
    renderProgress();
    if(progress.fill>=100){celebrateFilledMeter();return}
    holdFrame=requestAnimationFrame(fillTick);
  };

  const startHolding=()=>{
    if(holding||celebrating||!activeClassId)return;
    holding=true;
    lastFrameAt=performance.now();
    m.classList.add('is-meter-filling');
    stopFillSfx=startClassMeterFillSfx(m);
    holdFrame=requestAnimationFrame(fillTick);
  };

  const loadClass=(classId,{notify=false}={})=>{
    stopHolding({persist:false});
    clearTimeout(celebrationTimer);celebrating=false;m.classList.remove('is-meter-filled');popup.hidden=true;
    const next=readPbisClassRosters().find(item=>item.id===classId);
    if(!next){activeClassId='';roster=null;progress=normalizeClassMeterProgress(null);render();return false}
    activeClassId=next.id;pendingClassId='';roster=next;progress=normalizeClassMeterProgress(next.classMeter);
    localStorage.setItem(classMeterLastClassStorageKey(),activeClassId);
    render();
    if(notify)notifyBoardChanged('class-meter-class');
    return true;
  };

  fillButton.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.preventDefault();
    try{fillButton.setPointerCapture(event.pointerId)}catch{}
    startHolding();
  });
  fillButton.addEventListener('pointerup',event=>{try{fillButton.releasePointerCapture(event.pointerId)}catch{}stopHolding()});
  fillButton.addEventListener('pointercancel',()=>stopHolding());
  fillButton.addEventListener('lostpointercapture',()=>stopHolding());
  fillButton.addEventListener('keydown',event=>{
    if((event.key===' '||event.key==='Enter')&&!event.repeat){event.preventDefault();startHolding()}
  });
  fillButton.addEventListener('keyup',event=>{
    if(event.key===' '||event.key==='Enter'){event.preventDefault();stopHolding()}
  });
  fillButton.addEventListener('blur',()=>stopHolding());

  settingsToggle.addEventListener('click',()=>setSettingsOpen(settings.hidden));
  orientationButton.addEventListener('click',()=>setOrientation(m.dataset.orientation==='horizontal'?'vertical':'horizontal',{resize:true,notify:true}));
  m.addEventListener('pointerdown',event=>{if(!settings.hidden&&!event.target.closest('.classmeter-settings-wrap'))setSettingsOpen(false)});
  m.addEventListener('pointerleave',()=>{
    if(holding)stopHolding();
    setSettingsOpen(false);
  });
  const decreaseProgress=()=>{if(!activeClassId||celebrating||progress.fill<=0)return;stopHolding({persist:false});progress.fill=Math.max(0,(Number(progress.fill)||0)-5);persistProgress()};
  decreaseButton.addEventListener('click',decreaseProgress);

  resetProgress.addEventListener('click',()=>{if(!activeClassId||celebrating||progress.fill<=0)return;stopHolding({persist:false});progress.fill=0;persistProgress();setSettingsOpen(false)});
  removeWin.addEventListener('click',()=>{if(!activeClassId||!progress.wins)return;progress.wins=normalizeStarChartCount(progress.wins-1);persistProgress()});
  resetWins.addEventListener('click',()=>{if(!activeClassId||!progress.wins)return;progress.wins=0;persistProgress();flushPbisCloudSave();setSettingsOpen(false)});
  changeClass.addEventListener('click',()=>{
    stopHolding();activeClassId='';pendingClassId='';roster=null;progress=normalizeClassMeterProgress(null);localStorage.removeItem(classMeterLastClassStorageKey());setSettingsOpen(false);render();notifyBoardChanged('class-meter-class');
  });

  m.querySelector('.classmeter-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.classmeter-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.classmeter-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachRosterLoader=attachClassRosterLoader(m.querySelector('.classmeter-loader-anchor'),(_names,selectedRoster)=>loadClass(selectedRoster.id,{notify:true}));
  const handleClassesChange=()=>{
    if(!activeClassId){if(pendingClassId)loadClass(pendingClassId);return}
    const next=currentRoster();
    if(!next){activeClassId='';roster=null;progress=normalizeClassMeterProgress(null);localStorage.removeItem(classMeterLastClassStorageKey());render();return}
    roster=next;
    if(!holding&&!celebrating)progress=normalizeClassMeterProgress(next.classMeter);
    render();
  };
  const handleMeterChange=event=>{
    if(event.detail?.classId!==activeClassId||celebrating||holding)return;
    const next=currentRoster();if(!next)return;
    roster=next;progress=normalizeClassMeterProgress(next.classMeter);render();
  };
  window.addEventListener('teachertiles:classeschange',handleClassesChange);
  window.addEventListener('teachertiles:classmeterchange',handleMeterChange);

  m._boardGetState=()=>({classId:activeClassId,orientation:m.dataset.orientation==='horizontal'?'horizontal':'vertical'});
  m._boardSetState=state=>{
    setOrientation(state?.orientation==='horizontal'?'horizontal':'vertical');
    const classId=String(state?.classId||'');
    if(classId&&!loadClass(classId))pendingClassId=classId;
  };
  setOrientation(m.dataset.orientation);
  const lastClassId=localStorage.getItem(classMeterLastClassStorageKey())||'';
  if(!lastClassId||!loadClass(lastClassId))render();

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();stopHolding();clearTimeout(celebrationTimer);detachRosterLoader();
    window.removeEventListener('teachertiles:classeschange',handleClassesChange);
    window.removeEventListener('teachertiles:classmeterchange',handleMeterChange);
  };
}

;
function setupPrizeBoard(m){
  const importView=m.querySelector('.prizeboard-import'),dashboard=m.querySelector('.prizeboard-dashboard'),loaderAnchor=m.querySelector('.prizeboard-loader-anchor');
  const className=m.querySelector('.prizeboard-class-name'),classLogo=m.querySelector('.prizeboard-class-logo'),changeClass=m.querySelector('.prizeboard-change-class');
  const tabs=[...m.querySelectorAll('[data-prize-scope]')],grid=m.querySelector('.prizeboard-grid'),add=m.querySelector('.prizeboard-add');
  let activeClassId='',scope='student',prizes=[];const modal=makePrizeModal();
  const currentRoster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const statDefinition=id=>PRIZE_STAT_OPTIONS.find(item=>item.id===id)||PRIZE_STAT_OPTIONS[0];
  const notify=reason=>notifyBoardChanged(`prizeboard-${reason}`);
  const syncModuleSize=()=>requestAnimationFrame(()=>{
    if(!dashboard||dashboard.hidden||document.fullscreenElement===m)return;const count=Math.max(1,prizes.filter(p=>p.scope===scope).length);const width=Math.max(340,m.clientWidth-28);const cols=Math.max(1,Math.floor(width/190));const rows=Math.ceil(count/cols);const needed=245+rows*165;
    if(m.offsetHeight<needed)m.style.height=`${Math.min(BOARD_HEIGHT-m.offsetTop,needed)}px`;
  });
  const setClass=id=>{
    const roster=readPbisClassRosters().find(item=>item.id===id);activeClassId=roster?.id||'';importView.hidden=Boolean(roster);dashboard.hidden=!roster;
    if(roster){className.textContent=roster.name;classLogo.textContent=normalizeClassLogo(roster.logo)}render();
  };
  const closeEditor=()=>modal.close();
  const openEditor=(existing=null)=>{
    const editing=existing?normalizePrize(existing):null;const working=editing||normalizePrize({scope,title:'',description:'',cost:1,image:prizePresetImage('gift')});
    (document.fullscreenElement===m?m:document.body).append(modal.overlay);modal.overlay.hidden=false;modal.panel.innerHTML=`<button class="prize-modal-close" type="button" aria-label="Close">×</button><div class="prize-editor"><div><small>${editing?'EDIT PRIZE':'NEW PRIZE'}</small><h2>${editing?'Update Prize':'Create a Prize'}</h2></div><label>Category<select class="prize-editor-scope"><option value="student">Prizes</option><option value="class">Whole Class Prizes</option></select></label><label>Title<input class="prize-editor-title" maxlength="80" placeholder="Prize Title"></label><label>Description<textarea class="prize-editor-description" maxlength="400" rows="3" placeholder="What does the student earn?"></textarea></label><div class="prize-editor-row"><label>Cost<input class="prize-editor-cost" type="number" min="0" max="9999" step="1"></label><label>PBIS Stat<select class="prize-editor-stat"></select></label></div><div><span class="prize-editor-label">Prize Image</span><div class="prize-preset-grid"></div><label class="prize-upload">Upload Your Own<input type="file" accept="image/*"></label><div class="prize-editor-preview"><img alt="Prize Preview"></div></div><div class="prize-editor-actions">${editing?'<button class="prize-editor-delete" type="button">Delete Prize</button>':''}<button class="prize-editor-cancel" type="button">Cancel</button><button class="prize-editor-save" type="button">Save Prize</button></div></div>`;
    const q=s=>modal.panel.querySelector(s),scopeSelect=q('.prize-editor-scope'),title=q('.prize-editor-title'),desc=q('.prize-editor-description'),cost=q('.prize-editor-cost'),stat=q('.prize-editor-stat'),preview=q('.prize-editor-preview img');
    scopeSelect.value=working.scope;title.value=working.title==='New Prize'?'':working.title;desc.value=working.description;cost.value=working.cost;preview.src=working.image;
    let selectedImage=working.image;
    const fillStats=()=>{const options=scopeSelect.value==='student'?PRIZE_STAT_OPTIONS.filter(item=>item.scope==='student'):PRIZE_STAT_OPTIONS.filter(item=>item.scope==='class');const wanted=stat.value||working.costStat;stat.replaceChildren(...options.map(item=>new Option(`${item.icon} ${item.label}`,item.id)));stat.value=options.some(item=>item.id===wanted)?wanted:options[0].id};fillStats();scopeSelect.addEventListener('change',fillStats);
    const presets=q('.prize-preset-grid');['gift','game','snack','choice','break','music','helper','mystery'].forEach(kind=>{const b=document.createElement('button');b.type='button';b.innerHTML=`<img src="${prizePresetImage(kind)}" alt="${kind[0].toUpperCase()+kind.slice(1)} Preset">`;b.addEventListener('click',()=>{selectedImage=prizePresetImage(kind);preview.src=selectedImage});presets.append(b)});
    q('.prize-upload input').addEventListener('change',event=>{const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{selectedImage=String(reader.result||selectedImage);preview.src=selectedImage};reader.readAsDataURL(file)});
    q('.prize-modal-close').addEventListener('click',closeEditor);q('.prize-editor-cancel').addEventListener('click',closeEditor);
    q('.prize-editor-delete')?.addEventListener('click',()=>{if(!confirm(`Delete ${working.title}?`))return;prizes=prizes.filter(item=>item.id!==working.id);closeEditor();render();notify('delete')});
    q('.prize-editor-save').addEventListener('click',()=>{const titleValue=title.value.trim();if(!titleValue){title.focus();return}const next=normalizePrize({id:editing?.id||prizeId(),scope:scopeSelect.value,title:titleValue,description:desc.value,cost:Number(cost.value),costStat:stat.value,image:selectedImage});if(editing)prizes=prizes.map(item=>item.id===editing.id?next:item);else prizes.push(next);scope=next.scope;closeEditor();render();notify('save')});
  };
  const openPrize=(prize)=>{
    const roster=currentRoster();if(!roster)return;const stat=statDefinition(prize.costStat);(document.fullscreenElement===m?m:document.body).append(modal.overlay);modal.overlay.hidden=false;
    const students=roster.students;modal.panel.innerHTML=`<button class="prize-modal-close" type="button" aria-label="Close">×</button><div class="prize-detail"><img class="prize-detail-image" src="${prize.image}" alt=""><div class="prize-detail-copy"><small>${prize.scope==='class'?'WHOLE CLASS PRIZE':'STUDENT PRIZE'}</small><h2></h2><p></p><div class="prize-detail-cost"><span>${stat.icon}</span><strong>${prize.cost}</strong><small>${stat.label}</small></div><div class="prize-redeem-target"></div><div class="prize-detail-balance"></div><div class="prize-detail-actions"><button class="prize-edit" type="button">Edit</button><button class="prize-redeem" type="button">Redeem Prize</button></div></div></div>`;
    modal.panel.querySelector('h2').textContent=prize.title;modal.panel.querySelector('.prize-detail-copy>p').textContent=prize.description||'No description added.';
    const targetWrap=modal.panel.querySelector('.prize-redeem-target'),balance=modal.panel.querySelector('.prize-detail-balance'),redeem=modal.panel.querySelector('.prize-redeem');let student='';
    if(prize.scope==='student'){
      const label=document.createElement('label');label.innerHTML='<span>Redeem For</span>';const select=document.createElement('select');select.append(new Option(students.length?'Choose a student…':'No students in this class',''));students.forEach(name=>select.add(new Option(name,name)));label.append(select);targetWrap.append(label);select.addEventListener('change',()=>{student=select.value;refreshBalance()});
    }else{targetWrap.innerHTML=`<div class="prize-class-target"><span aria-hidden="true">${normalizeClassLogo(roster.logo)}</span><strong>${roster.name}</strong><small>Whole Class Redemption</small></div>`}
    const refreshBalance=()=>{const targetStudent=stat.scope==='student'?student:'';const amount=pbisBalance(currentRoster(),prize.costStat,targetStudent);const missing=amount<prize.cost;balance.innerHTML=`<span>Available Balance</span><strong>${amount} ${stat.label}</strong>${missing?'<small>Not enough credit for this reward.</small>':''}`;redeem.disabled=missing||(prize.scope==='student'&&!student)};refreshBalance();
    modal.panel.querySelector('.prize-modal-close').addEventListener('click',()=>modal.close());modal.panel.querySelector('.prize-edit').addEventListener('click',()=>openEditor(prize));
    redeem.addEventListener('click',async()=>{const recipient=prize.scope==='class'?roster.name:student;if(!recipient)return;const spendStudent=stat.scope==='student'?student:'';if(pbisBalance(currentRoster(),prize.costStat,spendStudent)<prize.cost){refreshBalance();return}adjustPbisBalance(activeClassId,prize.costStat,-prize.cost,{studentName:spendStudent});modal.panel.innerHTML=`<button class="prize-modal-close" type="button" aria-label="Close">×</button><div class="prize-redeemed"><span aria-hidden="true">🎉</span><small>PRIZE REDEEMED</small><h2>${prize.title}</h2><p><strong>${recipient}</strong> redeemed this prize for ${prize.cost} ${stat.label}.</p><div class="prize-redeemed-actions"><button class="prize-coupon" type="button">Download Prize Coupon PNG</button><button class="prize-done" type="button">Done</button></div></div>`;modal.panel.querySelector('.prize-modal-close').addEventListener('click',()=>modal.close());modal.panel.querySelector('.prize-done').addEventListener('click',()=>modal.close());modal.panel.querySelector('.prize-coupon').addEventListener('click',()=>downloadPrizeCoupon(prize,roster,recipient,stat.label));});
  };
  const render=()=>{
    tabs.forEach(tab=>{const on=tab.dataset.prizeScope===scope;tab.classList.toggle('is-active',on);tab.setAttribute('aria-selected',String(on))});grid.replaceChildren();
    const visible=prizes.filter(item=>item.scope===scope);if(!visible.length){const empty=document.createElement('button');empty.type='button';empty.className='prizeboard-empty';empty.innerHTML=`<span aria-hidden="true">${scope==='class'?'🎉':'🎁'}</span><strong>No ${scope==='class'?'whole-class prizes':'prizes'} yet</strong><small>Add your first reward to this board.</small>`;empty.addEventListener('click',()=>openEditor());grid.append(empty)}
    visible.forEach(prize=>{const stat=statDefinition(prize.costStat);const card=document.createElement('article');card.className='prize-card';card.innerHTML=`<button class="prize-card-open" type="button"><img alt=""><span class="prize-card-copy"><strong></strong><small></small></span><span class="prize-card-cost"><i>${stat.icon}</i><b>${prize.cost}</b></span></button><button class="prize-card-delete" type="button" title="Delete Prize">×</button>`;const openButton=card.querySelector('.prize-card-open'),deleteButton=card.querySelector('.prize-card-delete');openButton.setAttribute('aria-label',`Open ${prize.title}`);deleteButton.setAttribute('aria-label',`Delete ${prize.title}`);card.querySelector('img').src=prize.image;card.querySelector('.prize-card-copy strong').textContent=prize.title;card.querySelector('.prize-card-copy small').textContent=prize.description||stat.label;openButton.addEventListener('click',()=>openPrize(prize));deleteButton.addEventListener('click',event=>{event.stopPropagation();if(!confirm(`Delete ${prize.title}?`))return;prizes=prizes.filter(item=>item.id!==prize.id);render();notify('delete')});grid.append(card)});syncModuleSize();
  };
  tabs.forEach(tab=>tab.addEventListener('click',()=>{scope=tab.dataset.prizeScope;render();notify('tab')}));add.addEventListener('click',()=>openEditor());changeClass.addEventListener('click',()=>{activeClassId='';importView.hidden=false;dashboard.hidden=true;render();notify('class')});
  const detach=attachClassRosterLoader(loaderAnchor,(_,roster)=>{setClass(roster.id);notify('class')});
  m.querySelector('.prizeboard-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));m.querySelector('.prizeboard-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));m.querySelector('.prizeboard-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const ro=new ResizeObserver(syncModuleSize);ro.observe(m);
  const refresh=()=>{if(activeClassId&&!currentRoster())setClass('');else render()};window.addEventListener('teachertiles:classeschange',refresh);window.addEventListener('teachertiles:starchartchange',refresh);window.addEventListener('teachertiles:classmeterchange',refresh);window.addEventListener('teachertiles:collectionchange',refresh);window.addEventListener('teachertiles:punchcardchange',refresh);window.addEventListener('teachertiles:racerchange',refresh);
  m._boardGetState=()=>({activeClassId,scope,prizes:prizes.map(normalizePrize)});m._boardSetState=state=>{if(!state)return;scope=state.scope==='class'?'class':'student';prizes=Array.isArray(state.prizes)?state.prizes.map(normalizePrize):[];setClass(String(state.activeClassId||''));render()};
  const prior=m._cleanup;m._cleanup=()=>{prior?.();detach();ro.disconnect();modal.overlay.remove();window.removeEventListener('teachertiles:classeschange',refresh);window.removeEventListener('teachertiles:starchartchange',refresh);window.removeEventListener('teachertiles:classmeterchange',refresh);window.removeEventListener('teachertiles:collectionchange',refresh);window.removeEventListener('teachertiles:punchcardchange',refresh);window.removeEventListener('teachertiles:racerchange',refresh)};
  render();
}

;
function setupPbisConsole(m){
  const importView=m.querySelector('.pbisconsole-import'),dashboard=m.querySelector('.pbisconsole-dashboard'),loaderAnchor=m.querySelector('.pbisconsole-loader-anchor'),className=m.querySelector('.pbisconsole-class-name'),classLogo=m.querySelector('.pbisconsole-class-logo'),changeClass=m.querySelector('.pbisconsole-change-class'),studentSelect=m.querySelector('.pbisconsole-student'),studentToolbar=m.querySelector('.pbisconsole-student-toolbar'),stats=m.querySelector('.pbisconsole-stats'),tabs=[...m.querySelectorAll('[data-pbisconsole-view]')];
  let activeClassId='',student='',view='students';
  const roster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const studentDefinitions=[{id:'studentEggPoints',label:'Egg Hatching Points',icon:'🥚'},{id:'studentFlowerPoints',label:'Flower Pot Points',icon:'🌷'},{id:'studentStars',label:'Student Stars',icon:'★'},{id:'studentPunchcardPoints',label:'Punchcard Points',icon:'●'},{id:'studentRaceWins',label:'Race Wins',icon:'🏁'}];
  const classDefinitions=[{id:'classStars',label:'Whole-class Stars',icon:'★'},{id:'meterWins',label:'Class Meter Wins',icon:'🏆'},{id:'jarsFilled',label:'Jars Filled',icon:'🫙'},{id:'classPunchcardPoints',label:'Whole-class Punchcard Points',icon:'●'},{id:'meterFill',label:'Current Meter Fill',icon:'💧',suffix:'%'},{id:'jarItems',label:'Items in Current Jar',icon:'○'}];
  const setClass=id=>{
    const r=readPbisClassRosters().find(item=>item.id===id);
    activeClassId=r?.id||'';
    importView.hidden=Boolean(r);dashboard.hidden=!r;
    if(r){
      className.textContent=r.name;classLogo.textContent=normalizeClassLogo(r.logo);
      const prior=student;
      studentSelect.replaceChildren(new Option(r.students.length?'Choose a student…':'No students',''));
      r.students.forEach(name=>studentSelect.add(new Option(name,name)));
      student=r.students.includes(prior)?prior:(r.students[0]||'');studentSelect.value=student;
    }
    render();
  };
  const render=()=>{
    const r=roster();if(!r)return;
    tabs.forEach(tab=>{const active=tab.dataset.pbisconsoleView===view;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active))});
    studentToolbar.hidden=view!=='students';
    stats.replaceChildren();
    const definitions=view==='students'?studentDefinitions:classDefinitions;
    definitions.forEach(def=>{
      const value=pbisBalance(r,def.id,student);
      const row=document.createElement('section');row.className='pbisconsole-stat';
      if(view==='students'){
        row.innerHTML=`<div class="pbisconsole-stat-copy"><span>${def.icon}</span><div><strong>${def.label}</strong><small>${student||'Choose a student'}</small></div></div><div class="pbisconsole-stat-value"><strong>${value}${def.suffix||''}</strong></div><div class="pbisconsole-reset"><button type="button" ${student&&value>0?'':'disabled'}>Reset</button></div>`;
        row.querySelector('button').addEventListener('click',()=>{if(!student)return;if(!confirm(`Reset ${def.label} for ${student}?`))return;adjustPbisBalance(activeClassId,def.id,0,{studentName:student,mode:'set'});render();notifyBoardChanged('pbis-console-student-reset')});
      }else{
        row.innerHTML=`<div class="pbisconsole-stat-copy"><span>${def.icon}</span><div><strong>${def.label}</strong><small>Whole class</small></div></div><div class="pbisconsole-stat-value"><strong>${value}${def.suffix||''}</strong></div><div class="pbisconsole-adjust"><input type="number" min="1" max="9999" step="1" value="1" aria-label="Adjustment amount"><button type="button" data-op="remove">Remove</button><button type="button" data-op="add">Add</button><button type="button" data-op="clear">Clear</button></div>`;
        const input=row.querySelector('input');
        row.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{const amount=Math.max(1,Math.round(Number(input.value)||1));if(button.dataset.op==='clear')adjustPbisBalance(activeClassId,def.id,0,{mode:'set'});else adjustPbisBalance(activeClassId,def.id,button.dataset.op==='add'?amount:-amount);render();notifyBoardChanged('pbis-console-class-adjust')}));
      }
      const modules={studentEggPoints:'egghatching',studentFlowerPoints:'flowerpots',studentStars:'starchart',classStars:'starchart',studentPunchcardPoints:'punchcards',classPunchcardPoints:'punchcards',studentRaceWins:'racer',meterWins:'classmeter',meterFill:'classmeter',jarsFilled:'collections',jarItems:'collections'};
      const symbol=document.querySelector(`.context-menu__item[data-module="${modules[def.id]}"] .context-menu__icon svg`);
      if(symbol)row.querySelector('.pbisconsole-stat-copy>span').replaceChildren(symbol.cloneNode(true));
      stats.append(row);
    });
  };
  tabs.forEach(tab=>tab.addEventListener('click',()=>{view=tab.dataset.pbisconsoleView==='class'?'class':'students';render();notifyBoardChanged('pbis-console-view')}));
  studentSelect.addEventListener('change',()=>{student=studentSelect.value;render();notifyBoardChanged('pbis-console-student')});
  changeClass.addEventListener('click',()=>{activeClassId='';student='';importView.hidden=false;dashboard.hidden=true;notifyBoardChanged('pbis-console-class')});
  const detach=attachClassRosterLoader(loaderAnchor,(_,r)=>{setClass(r.id);notifyBoardChanged('pbis-console-class')});
  m.querySelector('.pbisconsole-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.pbisconsole-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.pbisconsole-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const refresh=()=>{if(activeClassId&&!roster())setClass('');else render()};
  ['teachertiles:classeschange','teachertiles:starchartchange','teachertiles:classmeterchange','teachertiles:collectionchange','teachertiles:punchcardchange','teachertiles:racerchange'].forEach(name=>window.addEventListener(name,refresh));
  m._boardGetState=()=>({activeClassId,student,view});
  m._boardSetState=state=>{student=String(state?.student||'');view=state?.view==='class'?'class':'students';setClass(String(state?.activeClassId||''))};
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();detach();['teachertiles:classeschange','teachertiles:starchartchange','teachertiles:classmeterchange','teachertiles:collectionchange','teachertiles:punchcardchange','teachertiles:racerchange'].forEach(name=>window.removeEventListener(name,refresh))};
}

;
// Shared hill-course artwork and racer layout for live tiles and saved previews.
(function(){
  function visual(name,classId){
    if(typeof studentProfileVisual==='function')return studentProfileVisual(name,classId);
    let hash=0;for(const c of `${classId}:${name}`)hash=(hash*31+c.codePointAt(0))>>>0;
    return{hue:hash%360,initials:name.trim().slice(0,1).toLocaleUpperCase()};
  }
  function layout(container){
    const tracks=[...container.querySelectorAll('.racer-track')];if(!tracks.length)return;
    const width=container.parentElement?.clientWidth||parseFloat(container.closest('.module')?.style.width)||680;
    const height=container.clientHeight||440;
    container.style.minWidth='0';
    const large=width>=1000;
    const token=large?94:64;
    const avatar=Math.max(20,Math.min(large?58:40,token-12,height/tracks.length*.68-36));
    container.style.setProperty('--racer-token-width',token+'px');container.style.setProperty('--racer-avatar-size',avatar+'px');
    tracks.forEach(track=>{
      const nodes=[...track.querySelectorAll('.racer-standee')],edge=token/2+26,room=width-2*edge;
      // Keep progress anchored to the course; fan nearby standees without changing distance.
      const ordered=nodes.map(node=>({node,x:edge+room*Number(node.dataset.progress||0)})).sort((a,b)=>a.x-b.x),groups=[];
      for(const item of ordered){const group=groups[groups.length-1];if(group&&item.x-group[group.length-1].x<token*.55)group.push(item);else groups.push([item]);}
      for(const group of groups)group.forEach(({node,x},i)=>{
        const fan=group.length>1?(i/(group.length-1)-.5)*2:0,t=x/width;
        node.style.left=`${t*100}%`;node.style.top=`${84.375-62.5*t*(1-t)}%`;
        node.style.setProperty('--racer-fan-angle',`${fan*12}deg`);
        node.style.setProperty('--racer-fan-offset',`${fan*10}px`);
      });
    });
  }
  function render(container,roster,progress={},keyFor=name=>'student:'+name.trim().toLowerCase()){
    const names=roster.students||[],count=names.length<=9?3:4;
    const previous=new Map([...container.querySelectorAll('.racer-standee')].map(n=>[n.dataset.student,n]));
    if(container.querySelectorAll('.racer-track').length!==count){
      container.replaceChildren();
      const scene=document.createElementNS('http://www.w3.org/2000/svg','svg');scene.classList.add('racer-course-art');scene.setAttribute('viewBox','0 0 1000 600');scene.setAttribute('preserveAspectRatio','none');scene.setAttribute('aria-hidden','true');
      const colors=['#e0eac3','#d0e2ad','#bdd69b','#a9c88a'];
      scene.innerHTML=Array.from({length:count},(_,i)=>{const h=600/count,y=i*h+135/160*h,control=i*h+35/160*h,curve=`M0 ${y}Q500 ${control} 1000 ${y}`;return `<path fill="${colors[i]}" d="${curve}V600H0Z"/><path class="racer-hill-edge" d="${curve}"/><path class="racer-hill-path" d="${curve}"/><path class="racer-hill-dashes" d="${curve}"/>`;}).join('');
      container.append(scene);
      for(let i=0;i<count;i++){
        const track=document.createElement('div');track.className='racer-track';track.style.setProperty('--hill-index',i);
        track.innerHTML='<span class="racer-track-flag" aria-hidden="true"></span>';
        container.append(track);
      }
    }
    container.style.setProperty('--racer-tracks',count);
    const tracks=[...container.querySelectorAll('.racer-track')],wanted=new Set(names);
    for(const [name,node] of previous)if(!wanted.has(name))node.remove();
    names.forEach((name,index)=>{
      const key=keyFor(name),percent=Math.max(0,Math.min(100,Number(progress.positions?.[key])||0));
      let node=previous.get(name);
      if(!node){
        node=document.createElement('button');node.type='button';node.className='racer-standee is-ready';node.dataset.student=name;
        node.innerHTML='<span class="racer-character"><span class="racer-student-avatar" aria-hidden="true"></span><strong class="racer-rider-name"></strong></span><span class="racer-stick" aria-hidden="true"></span><span class="racer-winner-mark" aria-hidden="true">★</span>';
        node.querySelector('.racer-rider-name').textContent=name;
      }
      const track=tracks[index%count];if(node.parentElement!==track)track.append(node);
      const profile=roster.studentProfiles?.[key],v=visual(name,roster.id||'');
      const image=profile?.image||'',symbol=profile?.emoji||v.initials;
      node.style.setProperty('--avatar-hue',String(v.hue));
      if(node._profileImage!==image||node._profileSymbol!==symbol){
        const avatar=node.querySelector('.racer-student-avatar');avatar.replaceChildren();
        if(image){const img=document.createElement('img');img.src=image;img.alt='';img.decoding='async';avatar.append(img)}else avatar.textContent=symbol;
        node._profileImage=image;node._profileSymbol=symbol;
      }
      node.dataset.progress=String(percent/100);
      const wins=progress.studentWins?.[key]||0,finished=Boolean(progress.finished?.[key]);
      node.classList.toggle('is-finished',finished);
      node.title=`${name} • ${Math.round(percent)}% • ${wins} Race ${wins===1?'Win':'Wins'}`;
      node.setAttribute('aria-label',`Select ${name}, ${Math.round(percent)}% complete, ${wins} Race ${wins===1?'Win':'Wins'}`);
    });
    container.querySelector('.racer-empty')?.remove();
    if(!names.length){const empty=document.createElement('p');empty.className='racer-empty';empty.textContent='Add students to this class to start the race';container.append(empty)}
    layout(container);
  }
  window.TeacherTilesRacerVisuals={render,layout};
})();

;
function setupRacer(m){
  const importView=m.querySelector('.racer-import'),dashboard=m.querySelector('.racer-dashboard'),loaderAnchor=m.querySelector('.racer-loader-anchor');
  const className=m.querySelector('.racer-class-name'),classLogo=m.querySelector('.racer-class-logo'),changeClass=m.querySelector('.racer-change-class');
  const racers=m.querySelector('.racer-standees'),studentSelect=m.querySelector('.racer-student'),distanceInput=m.querySelector('.racer-distance'),moveButton=m.querySelector('.racer-move'),reset=m.querySelector('.racer-reset');
  const status=m.querySelector('.racer-status'),win=m.querySelector('.racer-win'),winName=m.querySelector('.racer-win-name'),winTotal=m.querySelector('.racer-win-total'),winDone=m.querySelector('.racer-win-done');
  movePbisClassHeaderToFooter(m,'.racer-header');
  let activeClassId='',selectedStudent='';
  const roster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const progress=()=>{const r=roster();return normalizeRacerProgress(r?.racer,r?.students||[])};
  const keyFor=name=>starChartStudentKey(name);
  const updateStatus=()=>{
    const r=roster();if(!r){status.textContent='';return}
    const p=progress(),finishers=r.students.filter(name=>p.finished[keyFor(name)]).length;
    status.textContent=selectedStudent?`${selectedStudent} · ${Math.round(p.positions[keyFor(selectedStudent)]||0)}% · ${p.studentWins[keyFor(selectedStudent)]||0} race wins`:finishers?`${finishers} ${finishers===1?'finisher':'finishers'} • Race continues until you reset`:'Move a student forward to begin the race';
  };
  const renderSelection=()=>{
    const r=roster();if(!r)return;
    const p=progress(),key=keyFor(selectedStudent),done=Boolean(p.finished[key]);
    racers.querySelectorAll('.racer-standee').forEach(node=>{const selected=node.dataset.student===selectedStudent;node.classList.toggle('is-selected',selected);node.setAttribute('aria-pressed',String(selected))});
    updateStatus();
    moveButton.disabled=!selectedStudent||done;distanceInput.disabled=!selectedStudent||done;
    moveButton.textContent=done?'Finished':'Add Distance';
  };
  const renderTrack=()=>{
    const r=roster();if(!r)return;
    window.TeacherTilesRacerVisuals.render(racers,r,progress(),keyFor);
    renderSelection();
  };
  racers.addEventListener('click',event=>{
    const node=event.target.closest('.racer-standee');if(!node||!racers.contains(node))return;
    selectedStudent=node.dataset.student;studentSelect.value=selectedStudent;renderSelection();
    notifyBoardChanged('racer-student');
  });
  // Scrolling a large class must not pan or zoom the board behind the tile.
  m.querySelector('.racer-course-scroll').addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  const render=()=>{
    const r=roster();if(!r)return;
    className.textContent=r.name;classLogo.textContent=normalizeClassLogo(r.logo);
    const prior=selectedStudent;studentSelect.replaceChildren(new Option(r.students.length?'Choose a student…':'No students',''));
    r.students.forEach(name=>studentSelect.add(new Option(name,name)));
    selectedStudent=r.students.includes(prior)?prior:(r.students[0]||'');studentSelect.value=selectedStudent;
    renderTrack();
  };
  const showWin=(name,total)=>{
    winName.textContent=name;winTotal.textContent=String(total);win.hidden=false;launchConfetti(m);playUiSfx('tile-effect',1,m);requestAnimationFrame(()=>winDone.focus({preventScroll:true}));
  };
  const moveStudent=()=>{
    const r=roster(),name=selectedStudent;if(!r||!name)return;
    const p=progress(),key=keyFor(name);if(p.finished[key])return;
    const amount=Math.max(1,Math.min(100,Math.round(Number(distanceInput.value)||1))),before=p.positions[key]||0,next=Math.min(100,before+amount),won=before<100&&next>=100;
    p.positions[key]=next;
    if(won){p.finished[key]=true;p.studentWins[key]=normalizeStarChartCount((p.studentWins[key]||0)+1)}
    writeClassRacer(activeClassId,p);if(won)flushPbisCloudSave();notifyBoardChanged('racer-distance');renderTrack();
    if(won)setTimeout(()=>showWin(name,p.studentWins[key]),520);
  };
  const resetRace=()=>{
    const r=roster();if(!r||!r.students.length)return;if(!confirm(`Reset the race board for ${r.name}? Race Win totals will be kept.`))return;
    const p=progress();r.students.forEach(name=>{const key=keyFor(name);p.positions[key]=0;p.finished[key]=false});writeClassRacer(activeClassId,p);flushPbisCloudSave();win.hidden=true;renderTrack();notifyBoardChanged('racer-reset');
  };
  const setClass=id=>{
    const r=readPbisClassRosters().find(item=>item.id===id);activeClassId=r?.id||'';importView.hidden=Boolean(r);dashboard.hidden=!r;win.hidden=true;
    if(r)selectedStudent=r.students.includes(selectedStudent)?selectedStudent:(r.students[0]||'');else selectedStudent='';render();
  };
  studentSelect.addEventListener('change',()=>{selectedStudent=studentSelect.value;renderSelection();notifyBoardChanged('racer-student')});
  distanceInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();moveStudent()}});
  moveButton.addEventListener('click',moveStudent);reset.addEventListener('click',resetRace);winDone.addEventListener('click',()=>{win.hidden=true;moveButton.focus({preventScroll:true})});
  changeClass.addEventListener('click',()=>{activeClassId='';selectedStudent='';win.hidden=true;importView.hidden=false;dashboard.hidden=true;notifyBoardChanged('racer-class')});
  const detach=attachClassRosterLoader(loaderAnchor,(_,r)=>{setClass(r.id);notifyBoardChanged('racer-class')});
  m.querySelector('.racer-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.racer-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.racer-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const refresh=()=>{if(activeClassId&&!roster())setClass('');else render()};
  ['teachertiles:classeschange','teachertiles:racerchange'].forEach(name=>window.addEventListener(name,refresh));
  const ro=new ResizeObserver(()=>window.TeacherTilesRacerVisuals.layout(racers));ro.observe(racers);
  m._boardGetState=()=>({activeClassId,selectedStudent});
  m._boardSetState=state=>{selectedStudent=String(state?.selectedStudent||'');setClass(String(state?.activeClassId||''))};
  const prior=m._cleanup;m._cleanup=()=>{prior?.();detach();ro.disconnect();['teachertiles:classeschange','teachertiles:racerchange'].forEach(name=>window.removeEventListener(name,refresh))};
  render();
}

;
function setupPunchcards(m){
  const importView=m.querySelector('.punchcard-import'),dashboard=m.querySelector('.punchcard-dashboard'),loaderAnchor=m.querySelector('.punchcard-loader-anchor');
  const className=m.querySelector('.punchcard-class-name'),classLogo=m.querySelector('.punchcard-class-logo'),changeClass=m.querySelector('.punchcard-change-class');
  const scopeToggle=m.querySelector('.pbis-scope-toggle'),studentWrap=m.querySelector('.punchcard-student-wrap'),studentSelect=m.querySelector('.punchcard-student');
  const card=m.querySelector('.punchcard-card'),cardName=m.querySelector('.punchcard-name'),cardType=m.querySelector('.punchcard-type'),holes=m.querySelector('.punchcard-holes'),points=m.querySelector('.punchcard-points-value');
  const reset=m.querySelector('.punchcard-reset'),complete=m.querySelector('.punchcard-complete'),completeName=m.querySelector('.punchcard-complete-name'),completePoints=m.querySelector('.punchcard-complete-points'),completeDone=m.querySelector('.punchcard-complete-done');
  movePbisClassHeaderToFooter(m,'.punchcard-header');
  let activeClassId='',scope='student',student='',busy=false;
  scopeToggle.hidden=true;
  const roster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const targetKey=()=>starChartStudentKey(student);
  const currentProgress=()=>{
    const r=roster();if(!r)return 0;const progress=normalizePunchcardProgress(r.punchcards,r.students);
    return scope==='class'?progress.wholeClassProgress:(progress.studentProgress[targetKey()]||0);
  };
  const currentPoints=()=>{
    const r=roster();if(!r)return 0;const progress=normalizePunchcardProgress(r.punchcards,r.students);
    return scope==='class'?progress.wholeClassPoints:(progress.studentPoints[targetKey()]||0);
  };
  const persistProgress=value=>{
    const r=roster();if(!r)return;const progress=normalizePunchcardProgress(r.punchcards,r.students);const next=Math.max(0,Math.min(9,Math.round(Number(value)||0)));
    if(scope==='class')progress.wholeClassProgress=next;else if(student)progress.studentProgress[targetKey()]=next;
    writeClassPunchcards(activeClassId,progress);notifyBoardChanged('punchcard-progress');
  };
  const awardPoint=()=>{
    const r=roster();if(!r)return;const progress=normalizePunchcardProgress(r.punchcards,r.students);
    if(scope==='class'){progress.wholeClassPoints=normalizeStarChartCount(progress.wholeClassPoints+1);progress.wholeClassProgress=0}
    else if(student){const key=targetKey();progress.studentPoints[key]=normalizeStarChartCount((progress.studentPoints[key]||0)+1);progress.studentProgress[key]=0}
    writeClassPunchcards(activeClassId,progress);flushPbisCloudSave();notifyBoardChanged('punchcard-complete');
  };
  const render=()=>{
    const r=roster();scopeToggle.hidden=!r;if(!r)return;
    scopeToggle.textContent=scope==='class'?'Whole Class':'Student';
    scopeToggle.setAttribute('aria-pressed',String(scope==='class'));
    scopeToggle.setAttribute('aria-label',scope==='class'?'Whole Class mode: switch to Student':'Student mode: switch to Whole Class');
    studentWrap.hidden=scope!=='student';
    const prior=student;studentSelect.replaceChildren(new Option(r.students.length?'Choose a student…':'No students in this class',''));r.students.forEach(name=>studentSelect.add(new Option(name,name)));
    student=r.students.includes(prior)?prior:(r.students[0]||'');studentSelect.value=student;
    const target=scope==='class'?r.name:(student||'Choose a student');cardName.textContent=target;cardType.textContent=scope==='class'?'WHOLE CLASS PUNCHCARD':'STUDENT PUNCHCARD';points.textContent=String(currentPoints());
    card.classList.toggle('is-disabled',scope==='student'&&!student);holes.replaceChildren();const punched=currentProgress();
    for(let i=0;i<10;i++){
      const hole=document.createElement('button');hole.type='button';hole.className='punchcard-hole';hole.dataset.index=String(i);hole.setAttribute('aria-label',i<punched?`Punch ${i+1} completed`:`Punch hole ${i+1}`);hole.disabled=busy||i<punched||(scope==='student'&&!student);if(i<punched)hole.classList.add('is-punched');
      hole.addEventListener('click',event=>punch(hole,i,event));holes.append(hole);
    }
    reset.disabled=currentProgress()===0||(scope==='student'&&!student);
  };
  const punch=(hole,index,event)=>{
    if(busy||index!==currentProgress())return;
    busy=true;
    playUiSfx('hole-punch',1,m);
    const cardRect=card.getBoundingClientRect(),holeRect=hole.getBoundingClientRect();
    const disk=document.createElement('span');
    disk.className='punchcard-punched-disk';
    const size=Math.max(12,holeRect.width);
    const clickX=Number.isFinite(event?.clientX)?event.clientX:holeRect.left+holeRect.width/2;
    const clickY=Number.isFinite(event?.clientY)?event.clientY:holeRect.top+holeRect.height/2;
    disk.style.left=`${clickX-cardRect.left-size/2}px`;
    disk.style.top=`${clickY-cardRect.top-size/2}px`;
    disk.style.width=`${size}px`;
    disk.style.height=`${size}px`;
    disk.style.setProperty('--punch-fall-distance',`${Math.max(150,cardRect.bottom-clickY+size+86)}px`);
    disk.style.setProperty('--punch-drift-x',`${Math.round((Math.random()-.5)*42)}px`);
    disk.style.setProperty('--punch-drift-mid',`${Math.round((Math.random()-.5)*18)}px`);
    disk.style.setProperty('--punch-spin',`${Math.round((Math.random()>.5?1:-1)*(150+Math.random()*150))}deg`);
    card.append(disk);
    disk.addEventListener('animationend',()=>disk.remove(),{once:true});
    setTimeout(()=>disk.remove(),1250);
    hole.classList.add('is-punching');
    setTimeout(()=>{
      if(index===9){const target=scope==='class'?roster()?.name:student;awardPoint();completeName.textContent=target||'Punchcard';completePoints.textContent=String(currentPoints());complete.hidden=false;completeDone.focus({preventScroll:true})}
      else persistProgress(index+1);
      busy=false;render();
    },260);
  };
  const setClass=id=>{
    const r=readPbisClassRosters().find(item=>item.id===id);activeClassId=r?.id||'';importView.hidden=Boolean(r);dashboard.hidden=!r;
    if(r){className.textContent=r.name;classLogo.textContent=normalizeClassLogo(r.logo);student=r.students.includes(student)?student:(r.students[0]||'')}
    render();
  };
  scopeToggle.addEventListener('click',()=>{scope=scope==='class'?'student':'class';complete.hidden=true;render();notifyBoardChanged('punchcard-scope')});
  studentSelect.addEventListener('change',()=>{student=studentSelect.value;complete.hidden=true;render();notifyBoardChanged('punchcard-student')});
  reset.addEventListener('click',()=>{const target=scope==='class'?roster()?.name:student;if(!target||currentProgress()===0)return;if(!confirm(`Reset the current Punchcard for ${target}?`))return;persistProgress(0);render()});
  completeDone.addEventListener('click',()=>{complete.hidden=true;render()});
  changeClass.addEventListener('click',()=>{activeClassId='';student='';complete.hidden=true;importView.hidden=false;dashboard.hidden=true;scopeToggle.hidden=true;notifyBoardChanged('punchcard-class')});
  const detach=attachClassRosterLoader(loaderAnchor,(_,r)=>{setClass(r.id);notifyBoardChanged('punchcard-class')});
  m.querySelector('.punchcard-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.punchcard-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.punchcard-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const refresh=()=>{if(activeClassId&&!roster())setClass('');else render()};
  ['teachertiles:classeschange','teachertiles:punchcardchange'].forEach(name=>window.addEventListener(name,refresh));
  m._boardGetState=()=>({activeClassId,scope,student});
  m._boardSetState=state=>{scope=state?.scope==='class'?'class':'student';student=String(state?.student||'');setClass(String(state?.activeClassId||''))};
  const prior=m._cleanup;m._cleanup=()=>{prior?.();detach();['teachertiles:classeschange','teachertiles:punchcardchange'].forEach(name=>window.removeEventListener(name,refresh))};
  render();
}

;
function setupCollections(m){
  const importView=m.querySelector('.collection-import'),dashboard=m.querySelector('.collection-dashboard'),className=m.querySelector('.collection-class-name'),classLogo=m.querySelector('.collection-class-logo'),changeClass=m.querySelector('.collection-change-class');
  const canvas=m.querySelector('.collection-canvas'),ctx=canvas.getContext('2d'),fillHandle=m.querySelector('.collection-fill-line-handle'),add=m.querySelector('.collection-add'),typeBtn=m.querySelector('.collection-type'),typeLabel=m.querySelector('.collection-type-label'),picker=m.querySelector('.collection-picker'),pickerButtons=[...m.querySelectorAll('[data-collection-type]')],countEl=m.querySelector('.collection-count'),bgBtn=m.querySelector('.collection-bg');
  const filledBanner=m.querySelector('.collection-filled-banner'),restart=m.querySelector('.collection-restart'),bannerRestart=m.querySelector('.collection-banner-restart'),settingsToggle=m.querySelector('.collection-settings-toggle'),settings=m.querySelector('.collection-settings'),jarsFilledEl=m.querySelector('.collection-jars-filled'),emptyCurrent=m.querySelector('.collection-empty-current'),addFill=m.querySelector('.collection-add-fill'),removeFill=m.querySelector('.collection-remove-fill'),resetFills=m.querySelector('.collection-reset-fills');
  const headerActions=document.createElement('div');headerActions.className='pbis-header-actions';changeClass.before(headerActions);
  const fillCounter=document.createElement('span');fillCounter.className='collection-win-count';fillCounter.innerHTML='<span aria-hidden="true">🏆</span><strong><b>0</b> Fills</strong>';headerActions.append(fillCounter,changeClass);
  movePbisClassHeaderToFooter(m,'.collection-class-header');
  const types=[
    {id:'pompom',label:'Pom Poms'},{id:'candy',label:'Candies'},{id:'star',label:'Stars'},
    {id:'jellybean',label:'Jellybeans'},{id:'fruit',label:'Fruits'},{id:'coin',label:'Coins'}
  ];
  const colors=['#ef7e91','#70bce9','#f1c858','#72c58a','#9a82d8','#ef9b61'];
  const jarBehind=new Image();
  jarBehind.src='assets/jar-behind.png';
  let typeIndex=0,bodies=[],particles=[],raf=0,last=performance.now(),cw=260,ch=320,dpr=1,dead=false,currentJar=null;
  let activeClassId='',pendingClassId='',roster=null,progress=normalizeCollectionProgress(null),writing=false,fillArmedAt=0,fillReachedAt=0,draggingFillLine=false;

  const jarRectFor=(w,h)=>{const size=Math.max(140,Math.min(w*.96,h*.98));return{x:(w-size)/2,y:(h-size)/2,w:size,h:size}};
  const jarBounds=()=>{const j=currentJar||jarRectFor(cw,ch);return{floor:j.y+j.h*.895,top:j.y+j.h*.105,neckL:j.x+j.w*.285,neckR:j.x+j.w*.715,bodyL:j.x+j.w*.215,bodyR:j.x+j.w*.785,shoulderTop:j.y+j.h*.205,shoulderBottom:j.y+j.h*.31,bottomCurve:j.y+j.h*.765,bottomL:j.x+j.w*.265,bottomR:j.x+j.w*.735,j}};
  const fillLineY=()=>{const j=jarBounds().j;return j.y+j.h*progress.fillLine};
  const wallsAt=y=>{const b=jarBounds();if(y<b.shoulderTop)return[b.neckL,b.neckR];if(y<b.shoulderBottom){const t=clamp((y-b.shoulderTop)/(b.shoulderBottom-b.shoulderTop),0,1),ease=t*t*(3-2*t);return[b.neckL+(b.bodyL-b.neckL)*ease,b.neckR+(b.bodyR-b.neckR)*ease]}if(y>b.bottomCurve){const t=clamp((y-b.bottomCurve)/(b.floor-b.bottomCurve),0,1),ease=t*t*(3-2*t);return[b.bodyL+(b.bottomL-b.bodyL)*ease,b.bodyR+(b.bottomR-b.bodyR)*ease]}return[b.bodyL,b.bodyR]};
  const positionFillHandle=()=>{if(!fillHandle)return;const line=fillLineY(),[,lineR]=wallsAt(line);fillHandle.style.left=`${lineR+8}px`;fillHandle.style.top=`${line}px`};

  function resizeCanvas(){
    const nw=Math.max(220,canvas.clientWidth),nh=Math.max(210,canvas.clientHeight),old=currentJar||jarRectFor(cw,ch),next=jarRectFor(nw,nh),scale=next.w/old.w;
    if(bodies.length)for(const b of bodies){b.x=next.x+(b.x-old.x)*scale;b.y=next.y+(b.y-old.y)*scale;b.r*=scale}
    if(particles.length)for(const p of particles){p.x=next.x+(p.x-old.x)*scale;p.y=next.y+(p.y-old.y)*scale;p.r*=scale}
    cw=nw;ch=nh;currentJar=next;dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);positionFillHandle();draw()
  }
  const ro=new ResizeObserver(resizeCanvas);ro.observe(canvas);resizeCanvas();

  function burst(body,n=7){
    for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=18+Math.random()*48;particles.push({type:body.type,variant:body.variant,color:body.color,x:body.x+(Math.random()-.5)*body.r*.5,y:body.y+body.r*.4,vx:Math.cos(a)*s,vy:Math.sin(a)*s-18,life:.38+Math.random()*.28,max:.66,r:Math.max(1.4,body.r*(.11+Math.random()*.08)),rot:Math.random()*Math.PI*2,av:(Math.random()-.5)*4})}
  }

  function addItem({persist=true,detect=true}={}){
    if(bodies.length>=80||progress.filled||!activeClassId)return;
    const t=types[typeIndex],b=jarBounds(),r=Math.max(9,Math.min(16,b.j.w*.036))*(.88+Math.random()*.22);
    bodies.push({type:t.id,x:(b.neckL+b.neckR)/2+(Math.random()-.5)*(b.neckR-b.neckL)*.28,y:b.top-r-22,vx:(Math.random()-.5)*20,vy:18+Math.random()*12,r,rot:(Math.random()-.5)*.4,av:(Math.random()-.5)*1.25,color:colors[bodies.length%colors.length],variant:Math.floor(Math.random()*4),impact:false,onFloor:false,bornAt:detect?performance.now():performance.now()-1200});
    if(detect)fillArmedAt=performance.now()+300;
    updateCount();
    if(persist)persistProgress();
  }
  function updateCount(){
    countEl.textContent=`${bodies.length} item${bodies.length===1?'':'s'}`;
    jarsFilledEl.textContent=String(normalizeStarChartCount(progress.jarsFilled));fillCounter.querySelector('b').textContent=jarsFilledEl.textContent;
    emptyCurrent.disabled=bodies.length<=0&&!progress.filled;
    removeFill.disabled=progress.jarsFilled<=0;
    resetFills.disabled=progress.jarsFilled<=0;
  }

  function physics(dt){
    const floor=jarBounds().floor;
    for(const b of bodies){
      b.vy+=650*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.av*dt;
      b.vx*=Math.pow(.985,dt*60);b.av*=Math.pow(.94,dt*60);b.av=clamp(b.av,-2.25,2.25);b.onFloor=false;
      const [wl,wr]=wallsAt(b.y),edgeR=b.r*(b.type==='candy'?1.13:1.07);
      if(b.x-edgeR<wl){b.x=wl+edgeR;b.vx=Math.abs(b.vx)*.38;b.av=clamp(b.av+.18,-1.6,1.6)}
      if(b.x+edgeR>wr){b.x=wr-edgeR;b.vx=-Math.abs(b.vx)*.38;b.av=clamp(b.av-.18,-1.6,1.6)}
      if(b.y+b.r>floor){
        const impact=Math.abs(b.vy);b.y=floor-b.r;b.vy=-Math.abs(b.vy)*.14;b.vx*=.72;b.av*=.35;b.onFloor=true;
        if(impact>105&&!b.impact){burst(b,5);b.impact=true}
        if(Math.abs(b.vy)<18)b.vy=0;if(Math.abs(b.vx)<2.2)b.vx=0;if(Math.abs(b.av)<.12)b.av=0;
      }else b.impact=false;
    }
    for(let pass=0;pass<3;pass++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const a=bodies[i],b=bodies[j],dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r,d2=dx*dx+dy*dy;if(d2<=0||d2>=rr*rr)continue;
      const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,over=rr-d;a.x-=nx*over*.5;a.y-=ny*over*.5;b.x+=nx*over*.5;b.y+=ny*over*.5;
      const rvx=b.vx-a.vx,rvy=b.vy-a.vy,rel=rvx*nx+rvy*ny;if(rel<0){const imp=-(1.08)*rel*.46;a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny;const spin=clamp(rel*.0007,-.13,.13);a.av=clamp(a.av-spin,-1.5,1.5);b.av=clamp(b.av+spin,-1.5,1.5)}
    }
    for(const b of bodies){
      const [wl,wr]=wallsAt(b.y),edgeR=b.r*(b.type==='candy'?1.13:1.07);
      if(b.x-edgeR<wl){b.x=wl+edgeR;b.vx=Math.max(0,b.vx)*.3}
      if(b.x+edgeR>wr){b.x=wr-edgeR;b.vx=Math.min(0,b.vx)*.3}
      if(b.y+b.r>floor){b.y=floor-b.r;b.vy=Math.min(0,b.vy)*.15}
      if(b.y+b.r>=floor-.8){b.vx*=Math.pow(.88,dt*60);b.av*=Math.pow(.72,dt*60);if(Math.abs(b.vx)<1.5)b.vx=0;if(Math.abs(b.av)<.09)b.av=0}
      const supported=b.y+b.r>=floor-2||bodies.some(other=>other!==b&&other.y>b.y+b.r*.25&&Math.hypot(other.x-b.x,other.y-b.y)<=other.r+b.r+2);
      if(supported){b.av=0;}
      if(Math.hypot(b.vx,b.vy)<2.2&&Math.abs(b.av)<.1){b.vx=0;if(Math.abs(b.vy)<2)b.vy=0;b.av=0}
    }
    for(const p of particles){p.vy+=180*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.av*dt;p.life-=dt}
    particles=particles.filter(p=>p.life>0);
    checkJarFilled();
  }

  function checkJarFilled(){
    const now=performance.now();
    if(progress.filled||!activeClassId||now<fillArmedAt){fillReachedAt=0;return}
    const line=fillLineY(),bounds=jarBounds(),tolerance=Math.max(3,bounds.j.h*.012);
    const pileTop=bodies.reduce((top,body)=>{
      const age=now-(Number(body.bornAt)||0);
      const settledEnough=age>=450&&Math.abs(body.vy)<180&&Math.abs(body.vx)<100;
      const insideJar=body.y>=bounds.shoulderTop&&body.y<=bounds.floor;
      return settledEnough&&insideJar?Math.min(top,body.y-body.r):top;
    },Infinity);
    const reached=Number.isFinite(pileTop)&&pileTop<=line+tolerance;
    if(!reached){
      if(fillReachedAt&&now-fillReachedAt<140)return;
      fillReachedAt=0;
      return;
    }
    if(!fillReachedAt){fillReachedAt=now;return}
    if(now-fillReachedAt<180)return;
    fillReachedAt=0;
    progress.filled=true;
    progress.jarsFilled=normalizeStarChartCount(progress.jarsFilled+1);
    persistProgress();
    renderFilledState();
    launchConfetti(m);
    playUiSfx('tile-effect',1,m);
  }

  function starPath(r,target=ctx){target.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.46:r,px=Math.cos(a)*rad,py=Math.sin(a)*rad;i?target.lineTo(px,py):target.moveTo(px,py)}target.closePath()}
  function drawPompom(b,ctx){
    const r=b.r;ctx.save();ctx.shadowColor='rgba(0,0,0,.13)';ctx.shadowBlur=r*.22;ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(0,0,r*.7,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    for(let i=0;i<34;i++){const a=i*Math.PI*2/34+(b.variant*.17),dist=r*(.58+((i*17)%7)/34),fr=r*(.15+((i*13)%5)/42);ctx.globalAlpha=.78+.18*((i%3)/2);ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(Math.cos(a)*dist,Math.sin(a)*dist,fr,0,Math.PI*2);ctx.fill()}
    ctx.globalAlpha=.35;ctx.strokeStyle='#ffffffaa';ctx.lineWidth=.65;for(let i=0;i<70;i++){const a=i*2.39996,d=Math.sqrt(i/70)*r*.92;ctx.beginPath();ctx.moveTo(Math.cos(a)*d,Math.sin(a)*d);ctx.lineTo(Math.cos(a)*(d+r*.12),Math.sin(a)*(d+r*.12));ctx.stroke()}ctx.globalAlpha=.28;ctx.fillStyle='#fff';for(let i=0;i<8;i++){const a=(i+.3)*Math.PI*2/8;ctx.beginPath();ctx.arc(Math.cos(a)*r*.42-r*.08,Math.sin(a)*r*.42-r*.1,r*.085,0,Math.PI*2);ctx.fill()}ctx.restore()
  }
  function drawBody(b,target=ctx){
    target.save();target.translate(b.x,b.y);target.rotate(b.rot);const r=b.r;
    if(b.type==='pompom')drawPompom(b,target);
    else if(b.type==='candy'){
      const candyGlow=target.createLinearGradient(0,-r*.6,0,r*.6);candyGlow.addColorStop(0,'#fff1f2');candyGlow.addColorStop(.3,b.color);candyGlow.addColorStop(1,'#a7466888');target.fillStyle=candyGlow;target.beginPath();target.roundRect(-r*.64,-r*.48,r*1.28,r*.96,r*.25);target.fill();target.beginPath();target.moveTo(-r*.62,-r*.32);target.lineTo(-r*1.05,-r*.62);target.lineTo(-r*.98,0);target.lineTo(-r*1.05,r*.62);target.lineTo(-r*.62,r*.32);target.closePath();target.fill();target.beginPath();target.moveTo(r*.62,-r*.32);target.lineTo(r*1.05,-r*.62);target.lineTo(r*.98,0);target.lineTo(r*1.05,r*.62);target.lineTo(r*.62,r*.32);target.closePath();target.fill();target.strokeStyle='rgba(255,255,255,.5)';target.lineWidth=1.5;target.beginPath();target.moveTo(-r*.3,-r*.35);target.lineTo(r*.35,r*.28);target.stroke()
    }else if(b.type==='star'){
      target.fillStyle='#f0bd47';target.strokeStyle='#d39a25';target.lineWidth=1.2;starPath(r,target);target.fill();target.stroke();target.fillStyle='rgba(255,255,255,.32)';target.beginPath();target.arc(-r*.18,-r*.2,r*.16,0,Math.PI*2);target.fill()
    }else if(b.type==='jellybean'){
      target.scale(1.08,.86);const bean=target.createRadialGradient(-r*.3,-r*.4,0,0,0,r);bean.addColorStop(0,'#ffeef6');bean.addColorStop(.35,['#ae8ee5','#f28fab','#87d99a','#ffd678'][b.variant%4]);bean.addColorStop(1,['#6652aa','#b54670','#3b9156','#cb8532'][b.variant%4]);target.fillStyle=bean;target.beginPath();target.moveTo(-r*.75,-r*.1);target.bezierCurveTo(-r*.92,-r*.72,-r*.18,-r*.92,r*.3,-r*.66);target.bezierCurveTo(r*.95,-r*.32,r*.87,r*.5,r*.28,r*.72);target.bezierCurveTo(-r*.28,r*.92,-r*.52,r*.44,-r*.75,-r*.1);target.fill();target.fillStyle='rgba(255,255,255,.3)';target.beginPath();target.ellipse(-r*.23,-r*.38,r*.25,r*.1,-.35,0,Math.PI*2);target.fill()
    }else if(b.type==='fruit'){
      const fc=['#ef6b62','#f09a47','#e9c64e','#8cc765'][b.variant%4];const fruit=target.createRadialGradient(-r*.25,-r*.3,0,0,0,r);fruit.addColorStop(0,'#ffedbb');fruit.addColorStop(.4,fc);fruit.addColorStop(1,['#b93f43','#c36c22','#b49528','#508f41'][b.variant%4]);target.fillStyle=fruit;target.beginPath();if(b.variant%4===2){target.ellipse(0,r*.08,r*.85,r*.59,-.25,0,Math.PI*2)}else{target.moveTo(0,-r*.55);target.bezierCurveTo(-r,-r*.95,-r,r*.75,-r*.2,r*.82);target.quadraticCurveTo(0,r*.65,r*.2,r*.82);target.bezierCurveTo(r,r*.75,r,-r*.95,0,-r*.55)}target.fill();target.fillStyle='#5e8f4f';target.beginPath();target.ellipse(r*.22,-r*.74,r*.34,r*.13,-.45,0,Math.PI*2);target.fill();target.strokeStyle='#75543b';target.lineWidth=1.7;target.beginPath();target.moveTo(0,-r*.55);target.lineTo(r*.08,-r*.92);target.stroke();target.fillStyle='rgba(255,255,255,.24)';target.beginPath();target.arc(-r*.27,-r*.18,r*.18,0,Math.PI*2);target.fill()
    }else{
      target.fillStyle='#e5b23e';target.strokeStyle='#b98220';target.lineWidth=1.6;target.beginPath();target.arc(0,0,r*.78,0,Math.PI*2);target.fill();target.stroke();target.strokeStyle='rgba(255,244,180,.7)';target.lineWidth=1.2;target.beginPath();target.arc(0,0,r*.56,0,Math.PI*2);target.stroke();target.fillStyle='#a9781d';target.font=`700 ${r*.7}px system-ui`;target.textAlign='center';target.textBaseline='middle';target.fillText('¢',0,0)
    }
    target.restore()
  }
  function drawParticle(p){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=Math.max(0,p.life/p.max);const r=p.r;
    if(p.type==='pompom'){ctx.fillStyle=p.color;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(a)*r*.4,Math.sin(a)*r*.4,r*.55,0,Math.PI*2);ctx.fill()}}
    else if(p.type==='candy'){ctx.fillStyle=p.color;ctx.fillRect(-r*.7,-r*.38,r*1.4,r*.76);ctx.beginPath();ctx.moveTo(-r*.7,0);ctx.lineTo(-r*1.25,-r*.55);ctx.lineTo(-r*1.25,r*.55);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(r*.7,0);ctx.lineTo(r*1.25,-r*.55);ctx.lineTo(r*1.25,r*.55);ctx.closePath();ctx.fill()}
    else if(p.type==='star'){ctx.fillStyle='#f0bd47';starPath(r*1.1);ctx.fill()}
    else if(p.type==='jellybean'){ctx.fillStyle=['#8f78d8','#e7728b','#65b97d','#efb74e'][p.variant%4];ctx.beginPath();ctx.ellipse(0,0,r*1.15,r*.72,.45,0,Math.PI*2);ctx.fill()}
    else if(p.type==='fruit'){ctx.fillStyle=['#ef6b62','#f09a47','#e9c64e','#8cc765'][p.variant%4];ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#5e8f4f';ctx.beginPath();ctx.ellipse(r*.35,-r*.75,r*.55,r*.22,-.45,0,Math.PI*2);ctx.fill()}
    else{ctx.fillStyle='#e5b23e';ctx.strokeStyle='#b98220';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
    ctx.restore()
  }
  function draw(){
    ctx.clearRect(0,0,cw,ch);const j=currentJar||jarRectFor(cw,ch);
    if(jarBehind.complete)ctx.drawImage(jarBehind,j.x,j.y,j.w,j.h);
    const line=fillLineY(),[lineL,lineR]=wallsAt(line);
    ctx.save();ctx.strokeStyle=progress.filled?'rgba(50,159,105,.9)':'rgba(77,145,223,.78)';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=Math.max(1.5,j.w*.006);ctx.setLineDash([Math.max(5,j.w*.02),Math.max(4,j.w*.014)]);ctx.beginPath();ctx.moveTo(lineL+5,line);ctx.lineTo(lineR-5,line);ctx.stroke();ctx.setLineDash([]);ctx.font=`900 ${Math.max(7,j.w*.025)}px Inter,system-ui,sans-serif`;ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(progress.filled?'FILLED':'FILL LINE',lineR-5,line-5);ctx.restore();
    for(const b of bodies)drawBody(b);for(const p of particles)drawParticle(p);
    if(jarBehind.complete){ctx.save();ctx.beginPath();ctx.rect(j.x+j.w*.205,j.y+j.h*.092,j.w*.59,j.h*.078);ctx.clip();ctx.drawImage(jarBehind,j.x,j.y,j.w,j.h);ctx.restore()}
  }
  function loop(now){if(dead)return;const dt=Math.min(.025,(now-last)/1000||.016);last=now;physics(dt);draw();raf=requestAnimationFrame(loop)}
  function itemPreview(host,type){host.className='collectible-preview collection-art-preview'+(host.classList.contains('collection-current-preview')?' collection-current-preview':'');const icon=document.createElement('canvas');icon.width=96;icon.height=96;icon.setAttribute('aria-hidden','true');const paint=icon.getContext('2d');drawBody({type,x:48,y:48,r:34,rot:0,color:colors[0],variant:0},paint);host.replaceChildren(icon);}
  for(const button of pickerButtons)itemPreview(button.querySelector('.collectible-preview'),button.dataset.collectionType);
  function renderType(){const t=types[typeIndex];m.dataset.item=t.id;typeLabel.textContent=t.label;const preview=m.querySelector('.collection-current-preview');itemPreview(preview,t.id);pickerButtons.forEach(b=>b.classList.toggle('is-active',b.dataset.collectionType===t.id))}
  function closePicker(){picker.hidden=true;typeBtn.setAttribute('aria-expanded','false')}
  function togglePicker(){picker.hidden=!picker.hidden;typeBtn.setAttribute('aria-expanded',String(!picker.hidden))}

  const currentRoster=()=>readPbisClassRosters().find(item=>item.id===activeClassId)||null;
  const setSettingsOpen=open=>{const show=Boolean(open);settings.hidden=!show;settingsToggle.setAttribute('aria-expanded',String(show))};
  const renderFilledState=()=>{
    const filled=Boolean(progress.filled);
    m.classList.toggle('is-collection-filled',filled);
    filledBanner.hidden=!filled;
    restart.hidden=!filled;
    add.hidden=filled;
    typeBtn.disabled=filled;
    fillHandle.disabled=filled;
    canvas.setAttribute('aria-disabled',String(filled));
    positionFillHandle();
    updateCount();
  };
  const render=()=>{
    const hasClass=Boolean(roster&&activeClassId);
    importView.hidden=hasClass;
    dashboard.hidden=!hasClass;
    if(!hasClass)return;
    className.textContent=roster.name;
    classLogo.textContent=normalizeClassLogo(roster.logo);
    renderType();renderFilledState();
  };
  const persistProgress=()=>{
    if(!activeClassId)return;
    progress.item=types[typeIndex]?.id||'pompom';
    progress.count=bodies.length;
    writing=true;
    const saved=writeClassCollection(activeClassId,progress);
    writing=false;
    if(saved)progress=saved;
    updateCount();
  };
  const rebuildBodies=count=>{
    bodies=[];particles=[];
    const filled=progress.filled;
    progress.filled=false;
    const safeCount=Math.max(0,Math.min(80,Math.round(Number(count)||0)));
    for(let i=0;i<safeCount;i++)addItem({persist:false,detect:false});
    progress.filled=filled;
    fillArmedAt=performance.now()+450;fillReachedAt=0;
    updateCount();
  };
  const applyRosterProgress=next=>{
    roster=next;
    progress=normalizeCollectionProgress(next.collectionJar);
    const nextIndex=types.findIndex(type=>type.id===progress.item);
    typeIndex=nextIndex>=0?nextIndex:0;
    rebuildBodies(progress.count);
    render();
  };
  const loadClass=(classId,{notify=false}={})=>{
    const next=readPbisClassRosters().find(item=>item.id===classId);
    if(!next){activeClassId='';roster=null;progress=normalizeCollectionProgress(null);bodies=[];particles=[];render();return false}
    activeClassId=next.id;pendingClassId='';
    localStorage.setItem(collectionsLastClassStorageKey(),activeClassId);
    applyRosterProgress(next);
    if(notify)notifyBoardChanged('collection-class');
    return true;
  };

  const updateFillLineFromPointer=e=>{if(progress.filled)return;const r=canvas.getBoundingClientRect(),scale=r.height/canvas.clientHeight||1,y=(e.clientY-r.top)/scale,j=jarBounds().j;progress.fillLine=clamp((y-j.y)/j.h,.24,.72);fillArmedAt=performance.now()+250;fillReachedAt=0;positionFillHandle()};
  fillHandle.addEventListener('pointerdown',e=>{if(progress.filled)return;e.preventDefault();e.stopPropagation();draggingFillLine=true;m.classList.add('is-moving-fill-line');try{fillHandle.setPointerCapture(e.pointerId)}catch{}updateFillLineFromPointer(e)});
  fillHandle.addEventListener('pointermove',e=>{if(!draggingFillLine)return;e.preventDefault();updateFillLineFromPointer(e)});
  const finishFillLineDrag=e=>{if(!draggingFillLine)return;draggingFillLine=false;m.classList.remove('is-moving-fill-line');try{if(e&&fillHandle.hasPointerCapture(e.pointerId))fillHandle.releasePointerCapture(e.pointerId)}catch{}persistProgress()};
  fillHandle.addEventListener('pointerup',finishFillLineDrag);fillHandle.addEventListener('pointercancel',finishFillLineDrag);fillHandle.addEventListener('lostpointercapture',()=>{if(draggingFillLine){draggingFillLine=false;m.classList.remove('is-moving-fill-line');persistProgress()}});
  canvas.addEventListener('pointerdown',e=>{if(progress.filled||draggingFillLine)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.clientWidth/r.width,y=(e.clientY-r.top)*canvas.clientHeight/r.height,[l,rr]=wallsAt(y),b=jarBounds();if(x>=l&&x<=rr&&y>b.top&&y<b.floor+8)addItem()});
  add.addEventListener('click',()=>addItem());
  typeBtn.addEventListener('click',e=>{e.stopPropagation();togglePicker()});
  picker.addEventListener('click',e=>{const b=e.target.closest('[data-collection-type]');if(!b)return;const i=types.findIndex(t=>t.id===b.dataset.collectionType);if(i>=0){typeIndex=i;renderType();persistProgress();closePicker()}});
  document.addEventListener('pointerdown',e=>{if(!m.contains(e.target)||!e.target.closest('.collection-picker-wrap'))closePicker()});
  bgBtn.addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  const emptyJar=()=>{
    if(!activeClassId)return;
    bodies=[];particles=[];progress.count=0;progress.filled=false;fillArmedAt=performance.now()+450;fillReachedAt=0;persistProgress();renderFilledState();
  };
  m.querySelector('.collection-controls').insertBefore(emptyCurrent,m.querySelector('.collection-picker-wrap'));emptyCurrent.textContent='Reset';emptyCurrent.title='Empty current jar; keep completed jar rewards';
  restart.addEventListener('click',emptyJar);
  bannerRestart.addEventListener('click',emptyJar);
  emptyCurrent.addEventListener('click',()=>{emptyJar();setSettingsOpen(false)});
  settingsToggle.addEventListener('click',()=>setSettingsOpen(settings.hidden));
  m.addEventListener('pointerdown',event=>{if(!settings.hidden&&!event.target.closest('.collection-settings-wrap'))setSettingsOpen(false)});
  m.addEventListener('pointerleave',()=>{setSettingsOpen(false);closePicker()});
  addFill.addEventListener('click',()=>{progress.jarsFilled=normalizeStarChartCount(progress.jarsFilled+1);persistProgress();renderFilledState()});
  removeFill.addEventListener('click',()=>{if(progress.jarsFilled<=0)return;progress.jarsFilled=normalizeStarChartCount(progress.jarsFilled-1);persistProgress();renderFilledState()});
  resetFills.addEventListener('click',()=>{if(progress.jarsFilled<=0)return;progress.jarsFilled=0;persistProgress();renderFilledState();setSettingsOpen(false)});
  changeClass.addEventListener('click',()=>{activeClassId='';pendingClassId='';roster=null;progress=normalizeCollectionProgress(null);bodies=[];particles=[];localStorage.removeItem(collectionsLastClassStorageKey());setSettingsOpen(false);render();notifyBoardChanged('collection-class')});

  const detachRosterLoader=attachClassRosterLoader(m.querySelector('.collection-loader-anchor'),(_names,selectedRoster)=>loadClass(selectedRoster.id,{notify:true}));
  const handleClassesChange=()=>{
    if(!activeClassId){if(pendingClassId)loadClass(pendingClassId);return}
    const next=currentRoster();
    if(!next){activeClassId='';roster=null;progress=normalizeCollectionProgress(null);bodies=[];particles=[];localStorage.removeItem(collectionsLastClassStorageKey());render();return}
    applyRosterProgress(next);
  };
  const handleCollectionChange=event=>{
    if(writing||event.detail?.classId!==activeClassId)return;
    const next=currentRoster();if(next)applyRosterProgress(next);
  };
  window.addEventListener('teachertiles:classeschange',handleClassesChange);
  window.addEventListener('teachertiles:collectionchange',handleCollectionChange);

  renderType();updateCount();raf=requestAnimationFrame(loop);
  m._boardGetState=()=>({classId:activeClassId});
  m._boardSetState=state=>{
    const classId=String(state?.classId||'');
    if(classId&&!loadClass(classId))pendingClassId=classId;
  };
  const lastClassId=localStorage.getItem(collectionsLastClassStorageKey())||'';
  if(!lastClassId||!loadClass(lastClassId))render();
  m._cleanup=()=>{dead=true;draggingFillLine=false;cancelAnimationFrame(raf);ro.disconnect();detachRosterLoader();window.removeEventListener('teachertiles:classeschange',handleClassesChange);window.removeEventListener('teachertiles:collectionchange',handleCollectionChange)}
}

;
/* Polls and Lunch Count retain their roster controls inside a compact drawer. */
function setupChoiceRosterDrawer(m){
  const toggle=m.querySelector('.choice-students-toggle'),drawer=m.querySelector('.choice-roster-drawer');
  const close=()=>{m.classList.remove('is-roster-open','is-roster-dragging');toggle.setAttribute('aria-expanded','false')};
  toggle.addEventListener('click',()=>{const open=!m.classList.contains('is-roster-open');m.classList.toggle('is-roster-open',open);toggle.setAttribute('aria-expanded',String(open));if(open)drawer.querySelector('input')?.focus({preventScroll:true})});
  drawer.querySelector('.choice-roster-close').addEventListener('click',close);
  const outside=e=>{if(!drawer.contains(e.target)&&!toggle.contains(e.target))close()};
  const escape=e=>{if(e.key==='Escape'&&m.classList.contains('is-roster-open')){e.stopPropagation();close();toggle.focus({preventScroll:true})}};
  let dragFrame=0;
  const dragStart=e=>{if(e.target.closest('.choice-student-chip'))dragFrame=requestAnimationFrame(()=>{if(m.isConnected&&m.classList.contains('is-roster-open'))m.classList.add('is-roster-dragging')})};
  const dragEnd=()=>{cancelAnimationFrame(dragFrame);m.classList.remove('is-roster-dragging')};
  drawer.addEventListener('dragstart',dragStart);m.addEventListener('dragend',dragEnd);m.addEventListener('drop',dragEnd);
  document.addEventListener('pointerdown',outside);m.addEventListener('keydown',escape);
  m.querySelectorAll('[data-voting-mode-button],[data-lunch-mode-button]').forEach(b=>b.addEventListener('click',close));
  const cleanup=m._cleanup,deactivate=m._deactivate;
  m._cleanup=()=>{dragEnd();close();drawer.removeEventListener('dragstart',dragStart);m.removeEventListener('dragend',dragEnd);m.removeEventListener('drop',dragEnd);document.removeEventListener('pointerdown',outside);m.removeEventListener('keydown',escape);cleanup?.()};
  m._deactivate=()=>{close();deactivate?.()};
}

;
function setupLunchCount(m){
  const grid=m.querySelector('.lunchcount-grid');
  const pool=m.querySelector('.lunchcount-name-pool');
  const poolList=m.querySelector('.lunchcount-pool-list');
  const summary=m.querySelector('.lunchcount-summary');
  const modeButtons=[...m.querySelectorAll('[data-lunch-mode-button]')];
  const nameInput=m.querySelector('.lunchcount-name-input');
  const addNameButton=m.querySelector('.lunchcount-add-name');
  const resetCounts=m.querySelector('.lunchcount-reset-counts');
  const resetNames=m.querySelector('.lunchcount-reset-names');
  const inlineActions=m.querySelector('.lunchcount-inline-actions');
  const picker=m.querySelector('.lunchcount-icon-picker');
  const pickerGrid=m.querySelector('.lunchcount-icon-picker__grid');
  const pickerClose=m.querySelector('.lunchcount-icon-picker__close');
  const pickerTitle=m.querySelector('.lunchcount-icon-picker__head strong');
  const iconUpload=m.querySelector('.lunchcount-icon-upload');

  let students=[];
  let draggedStudent='';
  let activeCategoryId='';
  let categoryId=0;

  const createCategory=(name,iconSrc,{kind='normal'}={})=>({
    id:`lunch-${++categoryId}`,name,iconSrc,kind,tally:0,students:[]
  });

  const categories=[
    createCategory('Absent','',{kind:'absent'}),
    createCategory('Main','assets/lunch-icons/30.png'),
    createCategory('Hot','assets/lunch-icons/33.png'),
    createCategory('Yogurt','assets/lunch-icons/34.png'),
    createCategory('PB&J','assets/lunch-icons/35.png'),
    createCategory('Packer','assets/lunch-icons/lunchbox.png',{kind:'packer'})
  ];

  const findCategory=id=>categories.find(category=>category.id===id);
  const assignment=name=>categories.find(category=>category.students.includes(name))?.id||'';

  const setMode=mode=>{
    const next=mode==='names'?'names':'tally';
    m.dataset.lunchMode=next;
    modeButtons.forEach(button=>{
      const active=button.dataset.lunchModeButton===next;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    summary.textContent=next==='tally'
      ?'Tap a category to add a tally'
      :'Open Students, then drag names to a lunch choice';
    pool.hidden=next!=='names';
    resetCounts.hidden=next!=='tally';
    resetNames.hidden=next!=='names';
    inlineActions.classList.toggle('is-names',next==='names');
    renderCategories();
    renderPool();
  };

  const addStudent=()=>{
    const value=nameInput.value.trim().replace(/\s+/g,' ');
    if(!value)return;
    if(students.some(name=>name.toLocaleLowerCase()===value.toLocaleLowerCase())){
      nameInput.select();
      return;
    }
    students.push(value);
    nameInput.value='';
    renderPool();
    nameInput.focus({preventScroll:true});
  };

  const removeStudent=name=>{
    categories.forEach(category=>{
      category.students=category.students.filter(student=>student!==name);
    });
    students=students.filter(student=>student!==name);
    renderCategories();
    renderPool();
    notifyBoardChanged('lunch-count-remove-student');
  };

  const assign=(name,targetId='')=>{
    categories.forEach(category=>{
      category.students=category.students.filter(student=>student!==name);
    });
    if(targetId){
      const target=findCategory(targetId);
      if(target&&!target.students.includes(name))target.students.push(name);
    }
    renderCategories();
    renderPool();
    notifyBoardChanged('lunch-count-assignment');
  };

  const studentChip=(name,{removable=false,unassignOnly=false}={})=>{
    const chip=document.createElement('div');
    chip.className='lunchcount-student-chip choice-student-chip';
    chip.draggable=true;

    const text=document.createElement('span');
    text.textContent=name;
    chip.appendChild(text);

    chip.addEventListener('dragstart',event=>{
      draggedStudent=name;
      chip.classList.add('is-dragging');
      event.dataTransfer?.setData('text/plain',name);
      if(event.dataTransfer)event.dataTransfer.effectAllowed='move';
    });

    chip.addEventListener('dragend',()=>{
      draggedStudent='';
      chip.classList.remove('is-dragging');
      m.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
    });

    if(removable){
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='×';
      remove.setAttribute('aria-label',unassignOnly?`Return ${name} to unassigned`:`Remove ${name}`);
      remove.addEventListener('click',event=>{
        event.stopPropagation();
        if(unassignOnly)assign(name,'');
        else removeStudent(name);
      });
      chip.appendChild(remove);
    }

    return chip;
  };

  const wireDrop=(element,targetId='')=>{
    element.addEventListener('dragover',event=>{
      if(m.dataset.lunchMode!=='names')return;
      event.preventDefault();
      element.classList.add('is-drop-target');
    });
    element.addEventListener('dragleave',event=>{
      if(!element.contains(event.relatedTarget))element.classList.remove('is-drop-target');
    });
    element.addEventListener('drop',event=>{
      if(m.dataset.lunchMode!=='names')return;
      event.preventDefault();
      element.classList.remove('is-drop-target');
      const name=draggedStudent||event.dataTransfer?.getData('text/plain');
      if(name&&students.includes(name))assign(name,targetId);
    });
  };

  const closePicker=()=>{
    activeCategoryId='';
    picker.hidden=true;
  };

  const openPicker=id=>{
    const category=findCategory(id);
    if(!category||category.kind!=='normal')return;
    activeCategoryId=id;
    pickerGrid.querySelectorAll('.lunchcount-icon-option').forEach(button=>{
      button.classList.toggle('is-selected',button.dataset.iconSrc===category.iconSrc);
    });
    picker.hidden=false;
  };

  const renderCategories=()=>{
    grid.replaceChildren();
    const namesMode=m.dataset.lunchMode==='names';

    categories.forEach((category,index)=>{
      const card=document.createElement('section');
      card.className='lunchcount-category choice-card';
      card.dataset.categoryKind=category.kind;
      if(namesMode)wireDrop(card,category.id);

      const controls=document.createElement('div');
      controls.className='lunchcount-category-controls';

      if(category.kind==='normal'){
        const remove=document.createElement('button');
        remove.type='button';
        remove.className='lunchcount-category-remove choice-remove';
        remove.textContent='×';
        remove.title='Remove category';
        remove.setAttribute('aria-label',`Remove ${category.name}`);
        remove.addEventListener('click',event=>{
          event.stopPropagation();
          category.students.forEach(name=>assign(name,''));
          const categoryIndex=categories.indexOf(category);
          if(categoryIndex>=0)categories.splice(categoryIndex,1);
          renderCategories();
          renderPool();
        });
        controls.appendChild(remove);
      }

      const icon=document.createElement(category.kind==='normal'?'button':'div');
      if(category.kind==='normal')icon.type='button';
      icon.className='lunchcount-category-icon';

      if(category.kind==='absent'){
        icon.classList.add('is-empty');
        icon.innerHTML='<span aria-hidden="true">—</span>';
        icon.title='Absent does not use an icon';
      }else{
        const image=document.createElement('img');
        image.src=category.iconSrc;
        image.alt='';
        image.draggable=false;
        icon.appendChild(image);
      }

      if(category.kind==='normal'){
        icon.title='Change category icon';
        icon.addEventListener('click',event=>{
          event.stopPropagation();
          openPicker(category.id);
        });
      }
      if(category.kind==='packer')icon.title='Packer always uses the lunch box';

      const title=document.createElement('input');
      title.type='text';
      title.className='lunchcount-category-name choice-name';
      title.maxLength=22;
      title.value=category.name;
      title.addEventListener('click',event=>event.stopPropagation());
      title.addEventListener('input',()=>category.name=title.value);
      title.addEventListener('blur',()=>{
        category.name=title.value.trim()||`Choice ${index+1}`;
        title.value=category.name;
      });

      const count=document.createElement('strong');
      count.className='lunchcount-category-count choice-count';
      count.textContent=String(namesMode?category.students.length:category.tally);

      const content=document.createElement('div');
      content.className='lunchcount-category-content choice-content';

      if(namesMode){
        if(category.students.length){
          category.students.forEach(name=>content.appendChild(studentChip(name,{removable:true,unassignOnly:true})));
        }else{
          const empty=document.createElement('span');
          empty.className='lunchcount-category-empty';
          empty.textContent='Drop names here';
          content.appendChild(empty);
        }
      }else{
        const label=document.createElement('span');
        label.className='lunchcount-tally-label';
        label.textContent=category.tally===1?'student':'students';
        content.appendChild(label);

        const minus=document.createElement('button');
        minus.type='button';
        minus.className='lunchcount-tally-minus choice-tally-minus';
        minus.textContent='−';
        minus.disabled=category.tally<=0;
        minus.setAttribute('aria-label',`Remove one ${category.name} tally`);
        minus.addEventListener('click',event=>{
          event.stopPropagation();
          category.tally=Math.max(0,category.tally-1);
          renderCategories();
        });
        content.appendChild(minus);

        card.classList.add('is-tally');
        card.tabIndex=0;
        card.setAttribute('role','button');
        card.setAttribute('aria-label',`${category.name}: ${category.tally} students. Add one tally.`);

        const add=()=>{
          category.tally++;
          renderCategories();
        };

        card.addEventListener('click',event=>{
          if(!event.target.closest('input,button'))add();
        });
        card.addEventListener('keydown',event=>{
          if(event.key==='Enter'||event.key===' '){
            event.preventDefault();
            add();
          }
        });
      }

      card.append(controls,icon,title,count,content);
      grid.appendChild(card);
    });

    const addCard=document.createElement('button');
    addCard.type='button';
    addCard.className='lunchcount-add-category-card choice-add-card';
    addCard.setAttribute('aria-label','Add lunch category');
    addCard.title='Add category';
    addCard.innerHTML='<span aria-hidden="true">+</span><small>Add Category</small>';
    addCard.addEventListener('click',()=>{
      categories.push(createCategory(`Choice ${categories.length+1}`,'assets/lunch-icons/30.png'));
      renderCategories();
      requestAnimationFrame(()=>{
        const titles=[...grid.querySelectorAll('.lunchcount-category-name')];
        titles.at(-1)?.focus({preventScroll:true});
        titles.at(-1)?.select();
      });
    });
    grid.appendChild(addCard);
  };

  const renderPool=()=>{
    requestAnimationFrame(()=>fitNameModuleToRoster(m,students.length,{namesPerRow:6,rowHeight:30,threshold:12}));
    poolList.replaceChildren();
    if(m.dataset.lunchMode!=='names')return;

    const unassigned=students.filter(name=>!assignment(name));

    if(!students.length){
      const empty=document.createElement('span');
      empty.className='lunchcount-pool-empty';
      empty.textContent='Add student names above';
      poolList.appendChild(empty);
      return;
    }

    if(!unassigned.length){
      const empty=document.createElement('span');
      empty.className='lunchcount-pool-empty';
      empty.textContent='Everyone has a lunch choice';
      poolList.appendChild(empty);
      return;
    }

    unassigned.forEach(name=>{
      poolList.appendChild(studentChip(name,{removable:true}));
    });
  };

  const uploadOption=document.createElement('button');
  uploadOption.type='button';
  uploadOption.className='lunchcount-icon-option lunchcount-icon-option--upload';
  uploadOption.innerHTML='<span class="lunchcount-upload-art" aria-hidden="true">↑</span><span>Upload image</span>';
  uploadOption.addEventListener('click',()=>iconUpload?.click());
  pickerGrid.appendChild(uploadOption);

  iconUpload?.addEventListener('change',async()=>{
    const file=iconUpload.files?.[0];
    const categoryId=activeCategoryId;
    iconUpload.value='';
    if(!file||!categoryId)return;
    pickerTitle.textContent='Preparing image…';
    const data=await fileToBoardImageData(file,{maxSide:480,maxLength:70000,quality:.72,minSide:180});
    const category=findCategory(categoryId);
    if(data&&category?.kind==='normal'){
      category.iconSrc=data;
      closePicker();
      renderCategories();
      notifyBoardChanged('lunch-count-image');
    }else{
      pickerTitle.textContent='Choose a smaller image';
      window.setTimeout(()=>{pickerTitle.textContent='Choose an icon';},1800);
    }
  });

  LUNCH_COUNT_ICONS.forEach(icon=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='lunchcount-icon-option';
    button.dataset.iconSrc=icon.src;

    const image=document.createElement('img');
    image.src=icon.src;
    image.alt='';
    image.draggable=false;

    const caption=document.createElement('span');
    caption.textContent=icon.label;

    button.append(image,caption);
    button.addEventListener('click',()=>{
      const category=findCategory(activeCategoryId);
      if(category&&category.kind==='normal'){
        category.iconSrc=icon.src;
        closePicker();
        renderCategories();
        notifyBoardChanged('lunch-count-image');
      }
    });
    pickerGrid.appendChild(button);
  });

  wireDrop(poolList,'');

  modeButtons.forEach(button=>{
    button.addEventListener('click',()=>setMode(button.dataset.lunchModeButton));
  });

  addNameButton.addEventListener('click',addStudent);
  nameInput.addEventListener('keydown',event=>{
    if(event.key==='Enter'){
      event.preventDefault();
      addStudent();
    }
  });

  resetCounts.addEventListener('click',()=>{
    categories.forEach(category=>category.tally=0);
    renderCategories();
  });

  resetNames.addEventListener('click',()=>{
    categories.forEach(category=>category.students=[]);
    renderCategories();
    renderPool();
  });

  pickerClose.addEventListener('click',closePicker);
  picker.addEventListener('pointerdown',event=>{
    if(event.target===picker)closePicker();
  });
  picker.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});

  m.querySelector('.lunchcount-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.lunchcount-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.lunchcount-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachRosterLoader=attachClassRosterLoader(nameInput.closest('.lunchcount-name-entry'),rosterNames=>{
    students=normalizeRosterNames(rosterNames);
    categories.forEach(category=>category.students=[]);
    setMode('names');
    renderCategories();
    renderPool();
  });

  m._boardGetState=()=>({
    mode:m.dataset.lunchMode||'tally',
    students:[...students],
    categories:categories.map(category=>({
      name:category.name,
      iconSrc:category.iconSrc,
      kind:category.kind,
      tally:category.tally,
      students:[...category.students]
    }))
  });
  m._boardSetState=state=>{
    if(!state)return;
    students=Array.isArray(state.students)?state.students.map(String):[];
    if(Array.isArray(state.categories)&&state.categories.length){
      categories.splice(0,categories.length);
      categoryId=0;
      for(const saved of state.categories){
        const category=createCategory(saved.name||'Choice',saved.iconSrc||'',{kind:saved.kind||'normal'});
        category.tally=Math.max(0,Math.round(Number(saved.tally)||0));
        category.students=Array.isArray(saved.students)?saved.students.filter(name=>students.includes(name)):[];
        categories.push(category);
      }
    }
    setMode(state.mode==='names'?'names':'tally');
    renderCategories();
    renderPool();
  };

  setupChoiceRosterDrawer(m);
  setMode('tally');
  const priorCleanup=m._cleanup;
  m._cleanup=()=>{priorCleanup?.();detachRosterLoader()};
}

;
function setupVoting(m){
  const grid=m.querySelector('.voting-grid');
  const pool=m.querySelector('.voting-name-pool');
  const poolList=m.querySelector('.voting-pool-list');
  const summary=m.querySelector('.voting-summary');
  const modeButtons=[...m.querySelectorAll('[data-voting-mode-button]')];
  const nameInput=m.querySelector('.voting-name-input');
  const addNameButton=m.querySelector('.voting-add-name');
  const resetCounts=m.querySelector('.voting-reset-counts');
  const resetNames=m.querySelector('.voting-reset-names');
  const inlineActions=m.querySelector('.voting-inline-actions');
  const imageInput=m.querySelector('.voting-image-input');

  let students=[];
  let draggedStudent='';
  let activeChoiceId='';
  let choiceId=0;

  const createChoice=name=>({
    id:`vote-${++choiceId}`,
    name,
    imageSrc:'',
    tally:0,
    students:[]
  });

  const choices=[
    createChoice('Choice 1'),
    createChoice('Choice 2')
  ];

  const findChoice=id=>choices.find(choice=>choice.id===id);
  const assignment=name=>choices.find(choice=>choice.students.includes(name))?.id||'';

  const setMode=mode=>{
    const next=mode==='names'?'names':'tally';
    m.dataset.votingMode=next;

    modeButtons.forEach(button=>{
      const active=button.dataset.votingModeButton===next;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });

    summary.textContent=next==='tally'
      ?'Tap a choice to add a vote'
      :'Open Students, then drag names to a choice';

    pool.hidden=next!=='names';
    resetCounts.hidden=next!=='tally';
    resetNames.hidden=next!=='names';
    inlineActions.classList.toggle('is-names',next==='names');

    renderChoices();
    renderPool();
  };

  const addStudent=()=>{
    const value=nameInput.value.trim().replace(/\s+/g,' ');
    if(!value)return;

    if(students.some(name=>name.toLocaleLowerCase()===value.toLocaleLowerCase())){
      nameInput.select();
      return;
    }

    students.push(value);
    nameInput.value='';
    renderPool();
    nameInput.focus({preventScroll:true});
  };

  const removeStudent=name=>{
    choices.forEach(choice=>{
      choice.students=choice.students.filter(student=>student!==name);
    });
    students=students.filter(student=>student!==name);
    renderChoices();
    renderPool();
    notifyBoardChanged('voting-remove-student');
  };

  const assign=(name,targetId='')=>{
    choices.forEach(choice=>{
      choice.students=choice.students.filter(student=>student!==name);
    });
    if(targetId){
      const target=findChoice(targetId);
      if(target&&!target.students.includes(name))target.students.push(name);
    }
    renderChoices();
    renderPool();
    notifyBoardChanged('voting-assignment');
  };

  const studentChip=(name,{removable=false,unassignOnly=false}={})=>{
    const chip=document.createElement('div');
    chip.className='voting-student-chip choice-student-chip';
    chip.draggable=true;

    const text=document.createElement('span');
    text.textContent=name;
    chip.appendChild(text);

    chip.addEventListener('dragstart',event=>{
      draggedStudent=name;
      chip.classList.add('is-dragging');
      event.dataTransfer?.setData('text/plain',name);
      if(event.dataTransfer)event.dataTransfer.effectAllowed='move';
    });

    chip.addEventListener('dragend',()=>{
      draggedStudent='';
      chip.classList.remove('is-dragging');
      m.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
    });

    if(removable){
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='×';
      remove.setAttribute('aria-label',unassignOnly?`Return ${name} to unassigned`:`Remove ${name}`);
      remove.addEventListener('click',event=>{
        event.stopPropagation();
        if(unassignOnly)assign(name,'');
        else removeStudent(name);
      });
      chip.appendChild(remove);
    }

    return chip;
  };

  const wireDrop=(element,targetId='')=>{
    element.addEventListener('dragover',event=>{
      if(m.dataset.votingMode!=='names')return;
      event.preventDefault();
      element.classList.add('is-drop-target');
    });

    element.addEventListener('dragleave',event=>{
      if(!element.contains(event.relatedTarget))element.classList.remove('is-drop-target');
    });

    element.addEventListener('drop',event=>{
      if(m.dataset.votingMode!=='names')return;
      event.preventDefault();
      element.classList.remove('is-drop-target');
      const name=draggedStudent||event.dataTransfer?.getData('text/plain');
      if(name&&students.includes(name))assign(name,targetId);
    });
  };

  const openImagePicker=id=>{
    activeChoiceId=id;
    imageInput.value='';
    imageInput.click();
  };

  const renderChoices=()=>{
    grid.replaceChildren();
    const namesMode=m.dataset.votingMode==='names';

    choices.forEach((choice,index)=>{
      const card=document.createElement('section');
      card.className='voting-choice choice-card';
      if(namesMode)wireDrop(card,choice.id);

      const controls=document.createElement('div');
      controls.className='voting-choice-controls';

      const remove=document.createElement('button');
      remove.type='button';
      remove.className='voting-choice-remove choice-remove';
      remove.textContent='×';
      remove.title='Remove choice';
      remove.setAttribute('aria-label',`Remove ${choice.name}`);
      remove.disabled=choices.length<=1;
      remove.addEventListener('click',event=>{
        event.stopPropagation();
        if(choices.length<=1)return;
        choice.students.forEach(name=>assign(name,''));
        const choiceIndex=choices.indexOf(choice);
        if(choiceIndex>=0)choices.splice(choiceIndex,1);
        renderChoices();
        renderPool();
      });
      controls.appendChild(remove);

      const imageButton=document.createElement('button');
      imageButton.type='button';
      imageButton.className='voting-choice-image';
      imageButton.setAttribute('aria-label',choice.imageSrc?`Change image for ${choice.name}`:`Add image for ${choice.name}`);
      imageButton.title=choice.imageSrc?'Change image':'Add image';

      if(choice.imageSrc){
        const image=document.createElement('img');
        image.src=choice.imageSrc;
        image.alt='';
        image.draggable=false;
        imageButton.appendChild(image);
      }else{
        imageButton.innerHTML='<span aria-hidden="true">＋</span><small>Add Image</small>';
      }

      imageButton.addEventListener('click',event=>{
        event.stopPropagation();
        openImagePicker(choice.id);
      });

      const title=document.createElement('input');
      title.type='text';
      title.className='voting-choice-name choice-name';
      title.maxLength=30;
      title.value=choice.name;
      title.setAttribute('aria-label',`Poll choice ${index+1}`);
      title.addEventListener('click',event=>event.stopPropagation());
      title.addEventListener('input',()=>choice.name=title.value);
      title.addEventListener('blur',()=>{
        choice.name=title.value.trim()||`Choice ${index+1}`;
        title.value=choice.name;
      });

      const count=document.createElement('strong');
      count.className='voting-choice-count choice-count';
      count.textContent=String(namesMode?choice.students.length:choice.tally);

      const content=document.createElement('div');
      content.className='voting-choice-content choice-content';

      if(namesMode){
        if(choice.students.length){
          choice.students.forEach(name=>content.appendChild(studentChip(name,{removable:true,unassignOnly:true})));
        }else{
          const empty=document.createElement('span');
          empty.className='voting-choice-empty';
          empty.textContent='Drop names here';
          content.appendChild(empty);
        }
      }else{
        const label=document.createElement('span');
        label.className='voting-tally-label';
        label.textContent=choice.tally===1?'vote':'votes';
        content.appendChild(label);

        const minus=document.createElement('button');
        minus.type='button';
        minus.className='voting-tally-minus choice-tally-minus';
        minus.textContent='−';
        minus.disabled=choice.tally<=0;
        minus.setAttribute('aria-label',`Remove one vote from ${choice.name}`);
        minus.addEventListener('click',event=>{
          event.stopPropagation();
          choice.tally=Math.max(0,choice.tally-1);
          renderChoices();
        });
        content.appendChild(minus);

        card.classList.add('is-tally');
        card.tabIndex=0;
        card.setAttribute('role','button');
        card.setAttribute('aria-label',`${choice.name}: ${choice.tally} votes. Add one vote.`);

        const add=()=>{
          choice.tally++;
          renderChoices();
        };

        card.addEventListener('click',event=>{
          if(!event.target.closest('input,button'))add();
        });

        card.addEventListener('keydown',event=>{
          if(event.key==='Enter'||event.key===' '){
            event.preventDefault();
            add();
          }
        });
      }

      card.append(controls,imageButton,title,count,content);
      grid.appendChild(card);
    });

    const addCard=document.createElement('button');
    addCard.type='button';
    addCard.className='voting-add-choice-card choice-add-card';
    addCard.setAttribute('aria-label','Add voting choice');
    addCard.title='Add choice';
    addCard.innerHTML='<span aria-hidden="true">+</span><small>Add Choice</small>';
    addCard.addEventListener('click',()=>{
      choices.push(createChoice(`Choice ${choices.length+1}`));
      renderChoices();
    });
    grid.appendChild(addCard);
  };

  const renderPool=()=>{
    requestAnimationFrame(()=>fitNameModuleToRoster(m,students.length,{namesPerRow:6,rowHeight:30,threshold:12}));
    poolList.replaceChildren();
    if(m.dataset.votingMode!=='names')return;

    const unassigned=students.filter(name=>!assignment(name));

    if(!students.length){
      const empty=document.createElement('span');
      empty.className='voting-pool-empty';
      empty.textContent='Add student names above';
      poolList.appendChild(empty);
      return;
    }

    if(!unassigned.length){
      const empty=document.createElement('span');
      empty.className='voting-pool-empty';
      empty.textContent='Everyone has voted';
      poolList.appendChild(empty);
      return;
    }

    unassigned.forEach(name=>{
      poolList.appendChild(studentChip(name,{removable:true}));
    });
  };

  wireDrop(poolList,'');

  modeButtons.forEach(button=>{
    button.addEventListener('click',()=>setMode(button.dataset.votingModeButton));
  });

  addNameButton.addEventListener('click',addStudent);
  nameInput.addEventListener('keydown',event=>{
    if(event.key==='Enter'){
      event.preventDefault();
      addStudent();
    }
  });

  resetCounts.addEventListener('click',()=>{
    choices.forEach(choice=>choice.tally=0);
    renderChoices();
  });

  resetNames.addEventListener('click',()=>{
    choices.forEach(choice=>choice.students=[]);
    renderChoices();
    renderPool();
  });

  imageInput.addEventListener('change',()=>{
    const file=imageInput.files?.[0];
    const choice=findChoice(activeChoiceId);
    if(!file||!choice)return;

    const reader=new FileReader();
    reader.addEventListener('load',()=>{
      if(typeof reader.result==='string'){
        choice.imageSrc=reader.result;
        renderChoices();
        notifyBoardChanged('voting-image');
      }
    },{once:true});
    reader.readAsDataURL(file);
  });

  m.querySelector('.voting-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.voting-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.voting-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachRosterLoader=attachClassRosterLoader(nameInput.closest('.voting-name-entry'),rosterNames=>{
    students=normalizeRosterNames(rosterNames);
    choices.forEach(choice=>choice.students=[]);
    setMode('names');
    renderChoices();
    renderPool();
  });

  m._boardGetState=()=>({
    mode:m.dataset.votingMode||'tally',
    students:[...students],
    choices:choices.map(choice=>({
      name:choice.name,
      imageSrc:choice.imageSrc,
      tally:choice.tally,
      students:[...choice.students]
    }))
  });
  m._boardSetState=state=>{
    if(!state)return;
    students=Array.isArray(state.students)?state.students.map(String):[];
    if(Array.isArray(state.choices)&&state.choices.length){
      choices.splice(0,choices.length);
      choiceId=0;
      for(const saved of state.choices){
        const choice=createChoice(saved.name||'Choice');
        choice.imageSrc=saved.imageSrc||'';
        choice.tally=Math.max(0,Math.round(Number(saved.tally)||0));
        choice.students=Array.isArray(saved.students)?saved.students.filter(name=>students.includes(name)):[];
        choices.push(choice);
      }
    }
    setMode(state.mode==='names'?'names':'tally');
    renderChoices();
    renderPool();
  };

  const priorCleanup=m._cleanup;
  m._cleanup=()=>{priorCleanup?.();detachRosterLoader()};

  setupChoiceRosterDrawer(m);
  setMode('tally');
}

;
/* Keep every group visible without stretching cards beyond their contents. */
function createGroupMakerLayout(results){
  let frame=0,disposed=false;
  function fit(){
    frame=0;
    if(disposed||!results.isConnected)return;
    const grid=results.querySelector('.groupmaker-grid');if(!grid)return;
    const count=grid.children.length,width=results.clientWidth-4,height=results.clientHeight-4;
    if(!count||width<=0||height<=0)return;
    let best=null;
    // Test column counts against actual wrapped text, rather than estimating names' heights.
    for(let columns=1;columns<=count;columns++){
      const naturalWidth=columns*200+(columns-1)*8;
      grid.style.width=`${naturalWidth}px`;
      grid.style.gridTemplateColumns=`repeat(${columns},minmax(0,1fr))`;
      const naturalHeight=grid.offsetHeight;
      const scale=Math.min(width/naturalWidth,height/Math.max(1,naturalHeight));
      const cardWidth=(naturalWidth-(columns-1)*8)/columns*scale;
      const penalty=Math.abs(cardWidth-200);
      if(!best||scale>best.scale+.005||(Math.abs(scale-best.scale)<=.005&&penalty<best.penalty))best={columns,naturalWidth,scale,penalty};
      // More columns cannot improve once width alone makes them smaller than the best fit.
      if(width/((columns+1)*200+columns*8)<best.scale-.005)break;
    }
    grid.style.width=`${best.naturalWidth}px`;
    grid.style.gridTemplateColumns=`repeat(${best.columns},minmax(0,1fr))`;
    grid.style.transform=`scale(${best.scale})`;
    grid.style.left=`${2+(width-best.naturalWidth*best.scale)/2}px`;
  }
  const refresh=()=>{if(disposed)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(fit)};
  const observer=new ResizeObserver(refresh);observer.observe(results);
  document.fonts?.ready.then(refresh);
  document.fonts?.addEventListener('loadingdone',refresh);
  return {refresh,cleanup(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();document.fonts?.removeEventListener('loadingdone',refresh)}};
}

;
function setupGroupMaker(m){
  const nameInput=m.querySelector('.groupmaker-name-input');
  const addNameBtn=m.querySelector('.groupmaker-add-name');
  const nameList=m.querySelector('.groupmaker-name-list');
  const sizeInput=m.querySelector('.groupmaker-size');
  const makeBtn=m.querySelector('.groupmaker-make');
  const shuffleBtn=m.querySelector('.groupmaker-shuffle');
  const editBtn=m.querySelector('.groupmaker-edit-names');
  const results=m.querySelector('.groupmaker-results');
  const countLabel=m.querySelector('.groupmaker-name-count');
  const summary=m.querySelector('.groupmaker-summary');
  const bg=m.querySelector('.groupmaker-bg');
  const font=m.querySelector('.groupmaker-font');
  const textColor=m.querySelector('.groupmaker-text-color');
  const editor=m.querySelector('.groupmaker-setup');
  const footer=m.querySelector('.groupmaker-footer');
  const actions=m.querySelector('.groupmaker-actions');
  const empty=results.querySelector('.groupmaker-empty');
  const editorHeading=document.createElement('strong');editorHeading.className='groupmaker-editor-heading';editorHeading.textContent='Names';
  editor.prepend(editorHeading);
  const sizeControl=m.querySelector('.groupmaker-size-control');
  sizeControl.querySelector('span').textContent='Students Per Group';
  const sizePanel=document.createElement('div');sizePanel.className='groupmaker-size-panel';sizePanel.hidden=true;sizePanel.append(sizeControl);m.append(sizePanel);
  const sizeButton=document.createElement('button');sizeButton.type='button';sizeButton.className='groupmaker-size-button';sizeButton.setAttribute('aria-expanded','false');
  sizeButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 13a5 5 0 0 1 3 4v3"/></svg><span class="groupmaker-size-button-label">Students Per Group</span><span class="groupmaker-size-value">4</span>';
  actions.prepend(sizeButton);
  const layout=createGroupMakerLayout(results);
  editor.hidden=true;m.append(editor);
  footer.querySelector('.groupmaker-balance-note')?.remove();
  footer.prepend(actions);
  const listIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>';
  editBtn.innerHTML=listIcon+'<span>Names</span>';editBtn.setAttribute('aria-expanded','false');
  shuffleBtn.classList.remove('primary');makeBtn.classList.remove('primary');
  shuffleBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3.5-2 5-4m2-4c1.5-2 3-4 5-4h3m-4-4 4 4-4 4"/></svg><span>Shuffle</span>';
  const startButton=document.createElement('button');startButton.type='button';startButton.className='groupmaker-start';startButton.innerHTML=listIcon+'<span>Add Names</span>';empty.append(startButton);
  function closeEditor(){
    if(editor.contains(document.activeElement))document.activeElement.blur();
    editor.hidden=true;editBtn.setAttribute('aria-expanded','false');
  }
  function closeSize(){sizePanel.hidden=true;sizeButton.setAttribute('aria-expanded','false');if(sizePanel.contains(document.activeElement))document.activeElement.blur()}
  function syncSize(){sizeButton.querySelector('.groupmaker-size-value').textContent=sizeInput.value;sizeButton.setAttribute('aria-label',`Students Per Group: ${sizeInput.value}`)}
  sizeButton.addEventListener('click',()=>{const open=sizePanel.hidden;closeSize();closeEditor();if(open){sizePanel.hidden=false;sizeButton.setAttribute('aria-expanded','true');sizeInput.focus({preventScroll:true});sizeInput.select()}});
  sizePanel.addEventListener('keydown',event=>{if(event.key==='Escape'||event.key==='Enter'){event.stopPropagation();if(event.key==='Enter')sizeInput.dispatchEvent(new Event('change'));closeSize();sizeButton.focus({preventScroll:true})}});
  function openEditor(){closeSize();editor.hidden=false;editBtn.setAttribute('aria-expanded','true');nameInput.focus({preventScroll:true})}
  function showEmpty(){results.replaceChildren(empty);m.classList.remove('has-groups');summary.textContent=names.length?`${names.length} names ready`:'Add names to get started'}
  startButton.addEventListener('click',openEditor);
  const outsideEditor=event=>{
    if(!editor.contains(event.target)&&!editBtn.contains(event.target)&&!startButton.contains(event.target))closeEditor();
    if(!sizePanel.contains(event.target)&&!sizeButton.contains(event.target))closeSize();
  };
  const closePopups=()=>{closeEditor();closeSize()};
  document.addEventListener('pointerdown',outsideEditor,true);
  m.addEventListener('pointerleave',closePopups);
  editor.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeEditor();editBtn.focus({preventScroll:true})}});
  for(const scroll of [editor,results])scroll.addEventListener('wheel',event=>{if(!event.ctrlKey)event.stopPropagation()},{passive:true});


  let names=[];
  let groupTitles=[];
  let shuffleTimer=0;

  const normalizeName=value=>value.trim().replace(/\s+/g,' ');

  const updateCount=()=>{
    const count=names.length;
    countLabel.textContent=`${count} ${count===1?'name':'names'}`;
    makeBtn.disabled=count<2;shuffleBtn.disabled=count<2;
    editBtn.querySelector('span').textContent=`Names · ${count}`;
  };

  const renderNameList=()=>{
    nameList.replaceChildren();

    names.forEach((name,index)=>{
      const chip=document.createElement('div');
      chip.className='groupmaker-name-chip';

      const text=document.createElement('span');
      text.textContent=name;

      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='×';
      remove.setAttribute('aria-label',`Remove ${name}`);
      remove.addEventListener('click',()=>{
        names.splice(index,1);
        renderNameList();
        updateCount();
        if(m.classList.contains('has-groups')){
          if(names.length>=2){
            makeGroups(true);
          }else{
            showEmpty();
          }
        }
        notifyBoardChanged('groupmaker-names');
      });

      chip.append(text,remove);
      nameList.appendChild(chip);
    });

    nameList.classList.toggle('is-empty',names.length===0);
  };

  const addName=()=>{
    const value=normalizeName(nameInput.value);
    if(!value)return;

    const exists=names.some(name=>name.toLocaleLowerCase()===value.toLocaleLowerCase());
    if(exists){
      nameInput.select();
      return;
    }

    names.push(value);
    nameInput.value='';
    renderNameList();
    updateCount();
    nameInput.focus({preventScroll:true});
    notifyBoardChanged('groupmaker-names');
  };

  const shuffleNames=list=>{
    const copy=[...list];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  };

  const balanceGroups=(list,targetSize)=>{
    if(!list.length)return [];
    const groupCount=Math.max(1,Math.ceil(list.length/targetSize));
    const groups=Array.from({length:groupCount},()=>[]);
    list.forEach((name,index)=>{
      groups[index%groupCount].push(name);
    });
    return groups;
  };

  const ensureGroupTitles=count=>{
    while(groupTitles.length<count){
      groupTitles.push(`Group ${groupTitles.length+1}`);
    }
    if(groupTitles.length>count){
      groupTitles=groupTitles.slice(0,count);
    }
  };

  const renderGroups=(groups,{animate=false}={})=>{
    ensureGroupTitles(groups.length);
    results.replaceChildren();
    results.classList.toggle('is-shuffling',animate);

    const grid=document.createElement('div');
    grid.className='groupmaker-grid';
    grid.style.setProperty('--group-count',String(groups.length));

    groups.forEach((group,index)=>{
      const card=document.createElement('section');
      card.className='groupmaker-group';
      card.style.setProperty('--group-accent',['#6b9bd2','#8eaf8a','#bc91bb','#d4ab68'][index%4]);
      if(animate)card.style.setProperty('--group-delay',`${index*55}ms`);

      const title=document.createElement('input');
      title.className='groupmaker-group-title-input';
      title.type='text';
      title.maxLength=28;
      title.value=groupTitles[index]||`Group ${index+1}`;
      title.setAttribute('aria-label',`Edit name for group ${index+1}`);
      title.addEventListener('input',()=>{
        groupTitles[index]=title.value;
      });
      title.addEventListener('blur',()=>{
        const fallback=`Group ${index+1}`;
        const value=title.value.trim();
        groupTitles[index]=value||fallback;
        title.value=groupTitles[index];
      });

      const list=document.createElement('ol');
      list.className='groupmaker-group-list';

      group.forEach((name,nameIndex)=>{
        const item=document.createElement('li');
        item.textContent=name;
        if(animate)item.style.setProperty('--name-delay',`${index*55+nameIndex*38}ms`);
        list.appendChild(item);
      });

      card.append(title,list);
      grid.appendChild(card);
    });

    results.appendChild(grid);
    layout.refresh();
    const total=groups.reduce((sum,group)=>sum+group.length,0);
    summary.textContent=`${total} students · ${groups.length} ${groups.length===1?'group':'groups'}`;
    m.classList.add('has-groups');

    if(animate){
      clearTimeout(shuffleTimer);
      shuffleTimer=setTimeout(()=>results.classList.remove('is-shuffling'),750);
    }
  };

  const makeGroups=(animate=true)=>{
    if(names.length<2){
      m.classList.remove('has-groups');
      updateCount();
      return;
    }

    const targetSize=Math.max(2,Math.min(12,Math.round(Number(sizeInput.value)||4)));
    sizeInput.value=String(targetSize);syncSize();
    renderGroups(balanceGroups(shuffleNames(names),targetSize),{animate});
    window.TeacherTilesImpact?.('groups');
    notifyBoardChanged('groupmaker-groups');
  };

  addNameBtn.addEventListener('click',addName);
  nameInput.addEventListener('keydown',e=>{
    if(e.key==='Enter'){
      e.preventDefault();
      addName();
    }
  });

  sizeInput.addEventListener('change',()=>{
    sizeInput.value=String(Math.max(2,Math.min(12,Math.round(Number(sizeInput.value)||4))));syncSize();
    notifyBoardChanged('groupmaker-size');
    if(m.classList.contains('has-groups'))makeGroups(true);
  });

  makeBtn.addEventListener('click',()=>{makeGroups(true);closeEditor()});

  shuffleBtn.addEventListener('click',()=>{
    if(names.length<2){
      m.classList.remove('has-groups');
      nameInput.focus({preventScroll:true});
      return;
    }
    makeGroups(true);closeEditor();
  });

  editBtn.addEventListener('click',()=>{
    if(editor.hidden)openEditor();else closeEditor();
  });

  bg.addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  font.addEventListener('click',()=>{cycleData(m,'font',FONT_OPTIONS);layout.refresh()});
  textColor.addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  renderNameList();
  updateCount();

  const detachRosterLoader=attachClassRosterLoader(nameInput.closest('.groupmaker-name-entry'),rosterNames=>{
    names=normalizeRosterNames(rosterNames);
    groupTitles=[];
    showEmpty();
    summary.textContent='Class roster loaded';
    notifyBoardChanged('groupmaker-roster');
    renderNameList();
    updateCount();
  });

  m._boardGetState=()=>({
    names:[...names],
    groupTitles:[...groupTitles],
    targetSize:Number(sizeInput.value)||4,
    groups:[...results.querySelectorAll('.groupmaker-group')].map(card=>
      [...card.querySelectorAll('.groupmaker-group-list li')].map(item=>item.textContent||'')
    )
  });
  m._boardSetState=state=>{
    if(!state)return;
    names=Array.isArray(state.names)?state.names.map(String):[];
    groupTitles=Array.isArray(state.groupTitles)?state.groupTitles.map(String):[];
    sizeInput.value=String(Math.max(2,Math.min(12,Math.round(Number(state.targetSize)||4))));syncSize();
    renderNameList();
    updateCount();
    if(Array.isArray(state.groups)&&state.groups.length&&names.length>=2)renderGroups(state.groups,{animate:false});
    else showEmpty();
  };

  const priorDeactivate=m._deactivate;
  m._deactivate=()=>{closePopups();priorDeactivate?.()};
  const prior=m._cleanup;
  m._cleanup=()=>{
    closePopups();layout.cleanup();
    document.removeEventListener('pointerdown',outsideEditor,true);
    m.removeEventListener('pointerleave',closePopups);
    prior?.();
    detachRosterLoader();
    clearTimeout(shuffleTimer);
  };
}

;
function setupStoplight(m){
  const stage=m.querySelector('.stoplight-stage');
  const img=m.querySelector('.stoplight-image');
  const label=m.querySelector('.stoplight-label');
  const bg=m.querySelector('.stoplight-bg');
  const modeButton=m.querySelector('.stoplight-mode-button');
  const modeCurrent=m.querySelector('.stoplight-mode-button__current');
  const modeMenu=m.querySelector('.stoplight-mode-menu');
  const modeOptions=[...m.querySelectorAll('[data-stoplight-mode-option]')];

  const modes={
    voice:{
      name:'Voice Level',
      summary:'Normal · Whisper · Zero',
      labels:['NORMAL','WHISPER','ZERO']
    },
    choice:{
      name:'Yes / Maybe / No',
      summary:'Yes · Maybe · No',
      labels:['YES','MAYBE','NO']
    },
    classic:{
      name:'Classic',
      summary:'Go · Listen · Stop',
      labels:['GO','LISTEN','STOP']
    }
  };

  const simplistic=m.dataset.tileSkin==='stoplight-simplistic';
  const states=[
    {id:'green',src:simplistic?'assets/stoplight-simplistic-green.svg':'assets/stoplight-green.png',alt:'Green stoplight'},
    {id:'yellow',src:simplistic?'assets/stoplight-simplistic-yellow.svg':'assets/stoplight-yellow.png',alt:'Yellow stoplight'},
    {id:'red',src:simplistic?'assets/stoplight-simplistic-red.svg':'assets/stoplight-red.png',alt:'Red stoplight'}
  ];

  let i=0;
  let mode=m.dataset.stoplightMode||'voice';
  if(!modes[mode])mode='voice';

  const closeModeMenu=()=>{
    modeMenu.hidden=true;
    modeButton.setAttribute('aria-expanded','false');
  };

  const render=(animate=true)=>{
    const state=states[i];
    const config=modes[mode];
    m.dataset.stoplight=state.id;
    m.dataset.stoplightMode=mode;
    label.textContent=config.labels[i];
    img.src=state.src;
    img.alt=state.alt;
    modeCurrent.textContent=config.summary;
    modeOptions.forEach(option=>{
      option.classList.toggle('is-active',option.dataset.stoplightModeOption===mode);
    });
    stage.setAttribute('aria-label',`${config.labels[i]}. Click to change stoplight state.`);
    modeButton.setAttribute('aria-label',`Change stoplight mode. Current mode: ${config.name}, ${config.summary}.`);
    if(animate){
      stage.classList.remove('stoplight-pop');
      void stage.offsetWidth;
      stage.classList.add('stoplight-pop');
      setTimeout(()=>stage.classList.remove('stoplight-pop'),220);
    }
  };

  stage.addEventListener('click',()=>{
    i=(i+1)%states.length;
    render(true);
  });

  modeButton.addEventListener('click',e=>{
    e.stopPropagation();
    const opening=modeMenu.hidden;
    modeMenu.hidden=!opening;
    modeButton.setAttribute('aria-expanded',String(opening));
  });

  modeOptions.forEach(option=>{
    option.addEventListener('click',e=>{
      e.stopPropagation();
      mode=option.dataset.stoplightModeOption;
      closeModeMenu();
      render(true);
    });
  });

  m.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.stoplight-mode-wrap'))closeModeMenu();
  });

  bg.addEventListener('click',e=>{
    e.stopPropagation();
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  m._boardGetState=()=>({index:i,mode});
  m._boardSetState=state=>{
    if(!state)return;
    mode=modes[state.mode]?state.mode:'voice';
    i=Math.max(0,Math.min(states.length-1,Math.round(Number(state.index)||0)));
    render(false);
  };

  render(false);
}

;
function setupImage(m){
  const stage=m.querySelector('.image-stage'),img=m.querySelector('.image-display'),input=m.querySelector('.image-input'),replace=m.querySelector('.image-replace'),borderStyle=m.querySelector('.image-border-style'),borderColor=m.querySelector('.image-border-color');
  let objectUrl='';
  let boardImageSrc='';
  let boardImagePreviewSrc='';
  let attribution=null;
  const credit=document.createElement('a');
  credit.className='image-source-credit';credit.target='_blank';credit.rel='noopener noreferrer';credit.hidden=true;
  credit.addEventListener('click',event=>event.stopPropagation());
  credit.draggable=false;m.appendChild(credit);
  const setAttribution=value=>{
    attribution=window.TeacherTilesImageSearch?.normalizeResult(value) || null;
    credit.hidden=!attribution;
    if(attribution){
      credit.href=attribution.sourceUrl;
      credit.textContent=[attribution.creator,attribution.license].filter(Boolean).join(' · ');
      credit.title=`${attribution.title} — View source and license`;
      credit.setAttribute('aria-label',credit.title);
    }else credit.removeAttribute('href');
  };

  const applyBorder=()=>{
    const style=borderStyle?.value||'none';
    const color=borderColor?.value||'#17191d';
    m.dataset.imageBorder=style;
    m.style.setProperty('--image-border-color',color);
  };
  applyBorder();

  const fitModule=()=>{
    const ratio=(img.naturalWidth||1)/(img.naturalHeight||1);
    m._imageRatio=ratio;
    const maxW=Math.min(680,innerWidth-36),maxH=Math.min(560,innerHeight-36);
    let w=Math.min(560,maxW),h=w/ratio;
    if(h>maxH){h=maxH;w=h*ratio}
    w=Math.max(220,w);h=w/ratio;
    if(h<150){h=150;w=h*ratio}
    m.style.width=`${w}px`;m.style.height=`${h}px`;
    m.style.left=`${clamp(m.offsetLeft,0,BOARD_WIDTH-w)}px`;
    m.style.top=`${clamp(m.offsetTop,0,BOARD_HEIGHT-h)}px`;
  };

  const setSrc=(src,alt='Board image',{fit=true}={})=>{
    img.onload=()=>{
      const ratio=(img.naturalWidth||1)/(img.naturalHeight||1);
      m._imageRatio=ratio;
      if(fit)fitModule();
    };
    img.onerror=()=>{img.hidden=true;m.classList.remove('has-image')};
    img.src=src;img.alt=alt;img.hidden=false;m.classList.add('has-image');
  };

  const setFile=file=>{
    if(!file||!file.type?.startsWith('image/'))return;
    setAttribution(null);
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(file);
    setSrc(objectUrl,file.name||'Board image');
    fileToBoardImageData(file).then(data=>{
      if(data){
        boardImageSrc=data;
        return boardImagePreviewData(data).then(preview=>{
          boardImagePreviewSrc=preview;
          notifyBoardChanged('image');
        });
      }
    }).catch(()=>{});
  };

  const setUrl=(url,{notify=true,fit=true,previewSrc='',attribution:sourceCredit=null}={})=>{
    if(!url)return;
    setAttribution(sourceCredit);
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=''}
    boardImageSrc=url;
    boardImagePreviewSrc=previewSrc||(!url.startsWith('data:image/')?url:'');
    setSrc(url,attribution?.title||'Board image',{fit});
    if(url.startsWith('data:image/')&&!boardImagePreviewSrc){
      boardImagePreviewData(url).then(preview=>{
        if(!preview)return;
        boardImagePreviewSrc=preview;
        notifyBoardChanged('image-preview');
      }).catch(()=>{});
    }
    if(notify)notifyBoardChanged('image');
  };

  m._setImage=setFile;
  m._setImageUrl=setUrl;
  m._boardGetState=()=>({src:boardImageSrc||(!img.src.startsWith('blob:')?img.src:''),previewSrc:boardImagePreviewSrc,border:borderStyle?.value||'none',borderColor:borderColor?.value||'#17191d',attribution});
  m._boardSetState=state=>{
    if(!state)return;
    if(borderStyle)borderStyle.value=['none','thin','medium','thick','double'].includes(state.border)?state.border:'none';
    if(borderColor&&/^#[0-9a-f]{6}$/i.test(state.borderColor||''))borderColor.value=state.borderColor;
    applyBorder();
    if(state.src)setUrl(state.src,{notify:false,fit:false,previewSrc:String(state.previewSrc||''),attribution:state.attribution});
  };

  stage.addEventListener('click',()=>input.click());
  replace?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();input.click()});
  borderStyle?.addEventListener('change',()=>{applyBorder();notifyBoardChanged('image-border')});
  borderColor?.addEventListener('input',applyBorder);
  borderColor?.addEventListener('change',()=>{applyBorder();notifyBoardChanged('image-border')});
  input.addEventListener('change',()=>{setFile(input.files?.[0]);input.value=''});
  stage.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation();stage.classList.add('is-dragover')});
  stage.addEventListener('dragleave',()=>stage.classList.remove('is-dragover'));
  stage.addEventListener('drop',e=>{
    e.preventDefault();e.stopPropagation();stage.classList.remove('is-dragover');
    const src=getDraggedImageSource(e.dataTransfer);
    if(src?.file)setFile(src.file);else if(src?.url)setUrl(src.url,{attribution:src.attribution});
  });

  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();if(objectUrl)URL.revokeObjectURL(objectUrl)}
}

;
function setupYoutube(m){
  m.addEventListener('pointerleave',()=>{if(m.querySelector('.youtube-controls')?.contains(document.activeElement))document.activeElement.blur()});
  const frame=m.querySelector('.youtube-frame'),empty=m.querySelector('.youtube-empty'),input=m.querySelector('.youtube-url'),load=m.querySelector('.youtube-load'),error=m.querySelector('.youtube-error');
  m.querySelector('.youtube-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  const getId=value=>{
    const raw=(value||'').trim();if(!raw)return null;if(/^[A-Za-z0-9_-]{11}$/.test(raw))return raw;
    try{const u=new URL(raw);const host=u.hostname.replace(/^www\./,'').toLowerCase();if(host==='youtu.be')return u.pathname.split('/').filter(Boolean)[0]||null;if(host.endsWith('youtube.com')){const v=u.searchParams.get('v');if(v)return v;const parts=u.pathname.split('/').filter(Boolean);if(['embed','shorts','live'].includes(parts[0])&&parts[1])return parts[1]}}catch{}
    return null
  };
  let current='';
  const loadVideo=()=>{
    const id=getId(input.value);
    if(!id){error.textContent='Enter a valid YouTube link.';return}
    if(location.protocol==='file:'){
      error.textContent='YouTube embeds require localhost or HTTPS. Run the included site through a local server.';
      frame.hidden=true;m.classList.remove('has-video');return;
    }
    error.textContent='';
    if(current!==id){
      current=id;
      const params=new URLSearchParams({rel:'0',enablejsapi:'1',playsinline:'1'});
      if(location.protocol==='http:'||location.protocol==='https:')params.set('origin',location.origin);
      if(window.TeacherTilesMirror?.editing)params.set('mute','1');
      frame.src='https://www.youtube.com/embed/'+encodeURIComponent(id)+'?'+params;
    }
    frame.hidden=false;m.classList.add('has-video');
  };
  load.addEventListener('click',loadVideo);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();loadVideo()}});
  m._boardGetState=()=>({url:input.value,loaded:m.classList.contains('has-video'),videoId:current});
  m._boardSetState=state=>{
    if(!state)return;
    const draft=state.url||'';
    input.value=state.videoId||draft;
    if(state.loaded&&input.value)loadVideo();
    input.value=draft;
  };
  const prior=m._cleanup;m._cleanup=()=>{prior?.();frame.src=''}
}

;
function setupAmbienceVideo(m){
  const frame=m.querySelector('.ambience-video-frame');
  const title=m.querySelector('.ambience-video-title');
  const message=m.querySelector('.ambience-video-message');
  const channelButtons=[...m.querySelectorAll('[data-ambience-channel-button]')];

  const channels={
    campfire:{
      title:'Campfire',
      id:'E77jmtut1Zc'
    },
    fireplace:{
      title:'Fireplace',
      id:'mSX3OyW9Rao'
    },
    aquarium:{
      title:'Aquarium',
      id:'W0u-7lgWXpw'
    }
  };

  const loadChannel=channel=>{
    const key=channel in channels?channel:'campfire';
    const config=channels[key];

    m.dataset.ambienceChannel=key;
    title.textContent=config.title;
    frame.title=`${config.title} ambience video`;

    channelButtons.forEach(button=>{
      const active=button.dataset.ambienceChannelButton===key;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });

    message.textContent='';
    frame.hidden=false;

    const params=new URLSearchParams({
      autoplay:'1',
      mute:'1',
      rel:'0',
      playsinline:'1'
    });

    if(location.protocol==='http:'||location.protocol==='https:'){
      params.set('origin',location.origin);
    }

    params.set('enablejsapi','1');
    const src=`https://www.youtube.com/embed/${encodeURIComponent(config.id)}?${params.toString()}`;
    if(frame.src!==src)frame.src=src;
  };

  channelButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      loadChannel(button.dataset.ambienceChannelButton);
    });
  });

  m.querySelector('.ambience-video-font').addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
  });

  m._setAmbienceChannel=loadChannel;
  loadChannel(m.dataset.ambienceChannel||'campfire');

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    frame.src='';
  };
}

;
function setupWindowShare(m){
  const video=m.querySelector('.windowshare-video');
  const empty=m.querySelector('.windowshare-empty');
  const startButton=m.querySelector('.windowshare-start');
  const changeButton=m.querySelector('.windowshare-change');
  const stopButton=m.querySelector('.windowshare-stop');
  const audioButton=m.querySelector('.windowshare-audio');
  const bgButton=m.querySelector('.windowshare-bg');
  const liveBadge=m.querySelector('.windowshare-live-badge');
  const message=m.querySelector('.windowshare-message');

  let stream=null;
  let messageTimer=0;

  function showMessage(text,hold=2600){
    clearTimeout(messageTimer);
    message.textContent=text;
    message.classList.add('is-visible');
    if(hold){
      messageTimer=setTimeout(()=>message.classList.remove('is-visible'),hold);
    }
  }

  function setAudioButton(){
    if(!stream){
      audioButton.textContent='🔊';
      audioButton.disabled=true;
      audioButton.title='No shared audio';
      return;
    }
    const tracks=stream.getAudioTracks();
    audioButton.disabled=!tracks.length;
    if(!tracks.length){
      audioButton.textContent='🔇';
      audioButton.title='This source is not sharing audio';
      return;
    }
    const enabled=tracks.some(t=>t.enabled);
    audioButton.textContent=enabled?'🔊':'🔇';
    audioButton.title=enabled?'Mute shared audio':'Unmute shared audio';
    audioButton.setAttribute('aria-label',audioButton.title);
  }

  function clearStreamTracks(){
    if(!stream)return;
    stream.getTracks().forEach(track=>{
      track.onended=null;
      try{track.stop()}catch{}
    });
    stream=null;
  }

  function resetShare({ended=false}={}){
    clearStreamTracks();
    video.pause();
    video.srcObject=null;
    m.classList.remove('is-sharing');
    liveBadge.hidden=true;
    setAudioButton();
    if(ended)showMessage('Sharing ended.',1800);
  }

  m._mirrorStream=next=>next?beginShare(next):resetShare();
  async function beginShare(existing){
    if(!navigator.mediaDevices?.getDisplayMedia){
      showMessage('Window sharing is not supported here. Open TeacherTiles through HTTPS or localhost.',4200);
      return;
    }

    if(!window.isSecureContext){
      showMessage('Window Share requires HTTPS or localhost.',4200);
      return;
    }

    try{
      const nextStream=existing?.getVideoTracks?existing:await navigator.mediaDevices.getDisplayMedia({
        video:{
          frameRate:{ideal:30,max:60},
          cursor:'always'
        },
        audio:true,
        preferCurrentTab:false,
        selfBrowserSurface:'exclude',
        surfaceSwitching:'include',
        systemAudio:'include'
      });

      clearStreamTracks();
      stream=nextStream;

      const videoTrack=stream.getVideoTracks()[0];
      if(!videoTrack){
        resetShare();
        showMessage('No video source was selected.',2600);
        return;
      }

      videoTrack.onended=()=>resetShare({ended:true});
      stream.getAudioTracks().forEach(track=>{
        track.onended=()=>setAudioButton();
      });

      video.srcObject=stream;
      video.muted=Boolean(existing?.getVideoTracks&&window.TeacherTilesMirror?.editing);
      try{await video.play()}catch{}

      m.classList.add('is-sharing');
      liveBadge.hidden=false;
      setAudioButton();

      const settings=videoTrack.getSettings?.()||{};
      const surface=settings.displaySurface;
      if(surface){
        const label=surface==='browser'?'Chrome tab':surface==='window'?'window':surface==='monitor'?'screen':surface;
        showMessage(`Sharing ${label}.`,1400);
      }
    }catch(err){
      if(err?.name==='NotAllowedError'||err?.name==='AbortError'){
        showMessage('Share cancelled.',1600);
      }else{
        console.error('Window Share error:',err);
        showMessage('Could not start sharing. Try selecting the source again.',3200);
      }
    }
  }

  startButton.addEventListener('click',beginShare);
  changeButton.addEventListener('click',beginShare);
  stopButton.addEventListener('click',()=>resetShare());

  audioButton.addEventListener('click',()=>{
    if(!stream)return;
    const tracks=stream.getAudioTracks();
    if(!tracks.length)return;
    const shouldEnable=!tracks.some(t=>t.enabled);
    tracks.forEach(t=>t.enabled=shouldEnable);
    setAudioButton();
  });

  bgButton.addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  setAudioButton();

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    clearTimeout(messageTimer);
    clearStreamTracks();
    video.pause();
    video.srcObject=null;
  };
}

;
function setupTextBubble(m){
  const text=m.querySelector('.textbubble-text');m.querySelector('.textbubble-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));m.querySelector('.textbubble-font').addEventListener('click',()=>{cycleData(m,'font',FONT_OPTIONS);requestAnimationFrame(()=>text.dispatchEvent(new Event('input')))});m.querySelector('.textbubble-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));const cleanup=fitTextBubbleText(text,m);m._cleanup=cleanup
}

// Fit actual content in local layout coordinates, independent of board zoom and skin.
function fitTextBubbleText(text,m){
  let frame=0,disposed=false;
  const fit=()=>{
    frame=0;
    if(disposed||!m.isConnected||!text.clientWidth||!text.clientHeight)return;
    let low=8,high=800;
    for(let i=0;i<16;i++){
      const size=(low+high)/2;
      m.style.setProperty('--bubble-size',size+'px');
      if(text.scrollHeight<=text.clientHeight&&text.scrollWidth<=text.clientWidth)low=size;
      else high=size;
    }
    m.style.setProperty('--bubble-size',Math.max(8,low*.97)+'px');
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fit)};
  const observer=new ResizeObserver(schedule);observer.observe(m);observer.observe(text);
  const contentObserver=new MutationObserver(schedule);contentObserver.observe(text,{childList:true,subtree:true,characterData:true,attributes:true});
  text.addEventListener('input',schedule);document.fonts?.addEventListener('loadingdone',schedule);schedule();
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();contentObserver.disconnect();text.removeEventListener('input',schedule);document.fonts?.removeEventListener('loadingdone',schedule)};
}

;
function setupDictionary(m){
  const form=m.querySelector('.dictionary-search');
  const input=m.querySelector('.dictionary-input');
  const submit=m.querySelector('.dictionary-submit');
  const status=m.querySelector('.dictionary-status');
  const content=m.querySelector('.dictionary-content');
  const welcome=m.querySelector('.dictionary-welcome');
  const results=m.querySelector('.dictionary-results');
  let entries=[];
  let requestController=null;
  let activeAudio=null;

  const cleanText=(value,max=5000)=>String(value||'').trim().slice(0,max);
  const uniqueWords=(values,max=28)=>[...new Set((Array.isArray(values)?values:[]).map(value=>cleanText(value,80)).filter(Boolean))].slice(0,max);
  const normalizeEntries=data=>(Array.isArray(data)?data:[]).slice(0,4).map(entry=>({
    word:cleanText(entry?.word,120),
    phonetic:cleanText(entry?.phonetic,180),
    phonetics:(Array.isArray(entry?.phonetics)?entry.phonetics:[]).map(item=>({
      text:cleanText(item?.text,180),
      audio:cleanText(item?.audio,1000)
    })).filter(item=>item.text||item.audio).slice(0,10),
    origin:cleanText(entry?.origin,3000),
    sourceUrls:(Array.isArray(entry?.sourceUrls)?entry.sourceUrls:[]).map(url=>cleanText(url,1000)).filter(url=>/^https?:\/\//i.test(url)).slice(0,5),
    meanings:(Array.isArray(entry?.meanings)?entry.meanings:[]).map(meaning=>({
      partOfSpeech:cleanText(meaning?.partOfSpeech,80),
      synonyms:uniqueWords(meaning?.synonyms),
      antonyms:uniqueWords(meaning?.antonyms),
      definitions:(Array.isArray(meaning?.definitions)?meaning.definitions:[]).map(definition=>({
        definition:cleanText(definition?.definition),
        example:cleanText(definition?.example,2000),
        synonyms:uniqueWords(definition?.synonyms),
        antonyms:uniqueWords(definition?.antonyms)
      })).filter(definition=>definition.definition)
    })).filter(meaning=>meaning.partOfSpeech||meaning.definitions.length)
  })).filter(entry=>entry.word||entry.meanings.length);

  const createChipGroup=(label,words)=>{
    if(!words.length)return null;
    const row=document.createElement('div');
    row.className='dictionary-word-row';
    const heading=document.createElement('span');
    heading.textContent=label;
    const chips=document.createElement('div');
    chips.className='dictionary-chips';
    words.forEach(word=>{
      const chip=document.createElement('button');
      chip.type='button';
      chip.textContent=word;
      chip.title=`Look up ${word}`;
      chip.addEventListener('click',()=>{
        input.value=word;
        lookup(word);
      });
      chips.appendChild(chip);
    });
    row.append(heading,chips);
    return row;
  };

  const playPronunciation=(url,button,word)=>{
    if(activeAudio){activeAudio.pause();activeAudio=null}
    button.classList.add('is-playing');
    const finish=()=>button.classList.remove('is-playing');
    if(url){
      const resolved=url.startsWith('//')?`https:${url}`:url;
      const audio=new Audio(resolved);
      audio.volume=masterAudioLevel();
      activeAudio=audio;
      const finishAudio=()=>{finish();if(activeAudio===audio)activeAudio=null};
      audio.addEventListener('ended',finishAudio,{once:true});
      audio.addEventListener('error',finishAudio,{once:true});
      audio.play().catch(finishAudio);
      return;
    }
    if('speechSynthesis'in window&&word){
      speechSynthesis.cancel();
      const utterance=new SpeechSynthesisUtterance(word);
      utterance.rate=.82;
      utterance.volume=masterAudioLevel();
      utterance.addEventListener('end',finish,{once:true});
      utterance.addEventListener('error',finish,{once:true});
      speechSynthesis.speak(utterance);
    }else finish();
  };

  const onDictionaryAudioPreferences=()=>{if(activeAudio)activeAudio.volume=masterAudioLevel()};
  window.addEventListener('teachertiles:audiopreferenceschange',onDictionaryAudioPreferences);

  const renderEntries=(animate=true)=>{
    results.replaceChildren();
    welcome.hidden=Boolean(entries.length);
    results.hidden=!entries.length;
    if(!entries.length)return;

    entries.forEach((entry,entryIndex)=>{
      const article=document.createElement('article');
      article.className='dictionary-entry';

      const head=document.createElement('header');
      head.className='dictionary-entry-head';
      const identity=document.createElement('div');
      const word=document.createElement('strong');
      word.textContent=entry.word||input.value;
      const phoneticText=entry.phonetic||entry.phonetics.find(item=>item.text)?.text||'';
      if(phoneticText){
        const phonetic=document.createElement('span');
        phonetic.textContent=phoneticText;
        identity.append(word,phonetic);
      }else identity.append(word);
      head.appendChild(identity);

      const audioUrl=entry.phonetics.find(item=>item.audio)?.audio||'';
      if(entry.word){
        const audioButton=document.createElement('button');
        audioButton.type='button';
        audioButton.className='dictionary-audio';
        audioButton.setAttribute('aria-label',`Hear ${entry.word} pronounced`);
        audioButton.title='Hear pronunciation';
        audioButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v4h3l4 3V7L8 10H5Z" fill="currentColor"/><path d="M15 9.2a4 4 0 0 1 0 5.6M17.5 6.8a7.3 7.3 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
        audioButton.addEventListener('click',()=>playPronunciation(audioUrl,audioButton,entry.word));
        head.appendChild(audioButton);
      }
      article.appendChild(head);

      if(entry.origin){
        const origin=document.createElement('p');
        origin.className='dictionary-origin';
        const originLabel=document.createElement('strong');
        originLabel.textContent='Origin';
        origin.append(originLabel,document.createTextNode(` ${entry.origin}`));
        article.appendChild(origin);
      }

      entry.meanings.forEach(meaning=>{
        const section=document.createElement('section');
        section.className='dictionary-meaning';
        const part=document.createElement('div');
        part.className='dictionary-part';
        const partName=document.createElement('strong');
        partName.textContent=meaning.partOfSpeech||'meaning';
        const line=document.createElement('i');
        part.append(partName,line);
        section.appendChild(part);

        const list=document.createElement('ol');
        meaning.definitions.forEach(definition=>{
          const item=document.createElement('li');
          const copy=document.createElement('p');
          copy.textContent=definition.definition;
          item.appendChild(copy);
          if(definition.example){
            const example=document.createElement('blockquote');
            example.textContent=`“${definition.example}”`;
            item.appendChild(example);
          }
          const synonymRow=createChipGroup('Similar',uniqueWords(definition.synonyms));
          const antonymRow=createChipGroup('Opposite',uniqueWords(definition.antonyms));
          if(synonymRow)item.appendChild(synonymRow);
          if(antonymRow)item.appendChild(antonymRow);
          list.appendChild(item);
        });
        section.appendChild(list);
        const meaningSynonyms=createChipGroup('Synonyms',uniqueWords(meaning.synonyms));
        const meaningAntonyms=createChipGroup('Antonyms',uniqueWords(meaning.antonyms));
        if(meaningSynonyms)section.appendChild(meaningSynonyms);
        if(meaningAntonyms)section.appendChild(meaningAntonyms);
        article.appendChild(section);
      });

      if(entry.sourceUrls.length){
        const source=document.createElement('a');
        source.className='dictionary-source';
        source.href=entry.sourceUrls[0];
        source.target='_blank';
        source.rel='noopener noreferrer';
        source.textContent='View source entry ↗';
        article.appendChild(source);
      }
      results.appendChild(article);
      if(entryIndex<entries.length-1){
        const divider=document.createElement('div');
        divider.className='dictionary-entry-divider';
        results.appendChild(divider);
      }
    });

    if(animate&&results.animate)results.animate([
      {opacity:0,transform:'translateY(8px)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
  };

  const showMessage=(title,message)=>{
    entries=[];
    results.replaceChildren();
    results.hidden=true;
    welcome.hidden=false;
    welcome.querySelector('.dictionary-welcome-icon').textContent='?';
    welcome.querySelector('strong').textContent=title;
    welcome.querySelector('p').textContent=message;
  };

  const setLoading=loading=>{
    m.classList.toggle('is-loading',loading);
    submit.disabled=loading;
    input.disabled=loading;
  };

  const datamusePartNames={n:'noun',v:'verb',adj:'adjective',adv:'adverb',u:'word'};
  const datamuseEntry=(result,synonyms=[],antonyms=[])=>{
    if(!result||typeof result!=='object')return[];
    const meaningMap=new Map();
    for(const raw of Array.isArray(result.defs)?result.defs:[]){
      const [code,...definitionParts]=String(raw).split('\t');
      const definition=cleanText(definitionParts.join(' ').trim());
      if(!definition)continue;
      const partOfSpeech=datamusePartNames[code]||code||'word';
      if(!meaningMap.has(partOfSpeech))meaningMap.set(partOfSpeech,[]);
      meaningMap.get(partOfSpeech).push({definition,example:'',synonyms:[],antonyms:[]});
    }
    const tags=Array.isArray(result.tags)?result.tags.map(String):[];
    const ipa=tags.find(tag=>tag.startsWith('ipa_pron:'))?.slice(9).trim()||'';
    const pronunciation=ipa||tags.find(tag=>tag.startsWith('pron:'))?.slice(5).trim()||'';
    const syllables=Math.max(0,Number(result.numSyllables)||0);
    const word=cleanText(result.word,120);
    const meanings=[...meaningMap.entries()].map(([partOfSpeech,definitions],meaningIndex)=>({
      partOfSpeech,
      definitions,
      synonyms:meaningIndex===0?uniqueWords(synonyms.map(item=>item?.word)):[],
      antonyms:meaningIndex===0?uniqueWords(antonyms.map(item=>item?.word)):[]
    }));
    if(!meanings.length)return[];
    return normalizeEntries([{
      word,
      phonetic:pronunciation?`/${pronunciation}/`:syllables?`${syllables} ${syllables===1?'syllable':'syllables'}`:'',
      phonetics:pronunciation?[{text:`/${pronunciation}/`,audio:''}]:[],
      origin:'',
      sourceUrls:[],
      meanings
    }]);
  };

  async function lookup(value){
    const query=String(value||input.value).trim().replace(/\s+/g,' ');
    if(!query){input.focus();return}
    input.value=query;
    requestController?.abort();
    const controller=new AbortController();
    requestController=controller;
    let timedOut=false;
    const requestTimeout=window.setTimeout(()=>{
      timedOut=true;
      controller.abort();
    },12000);
    setLoading(true);
    status.textContent=`Looking up “${query}”…`;
    try{
      const exactUrl=`https://api.datamuse.com/words?sp=${encodeURIComponent(query)}&md=dpsr&ipa=1&max=10`;
      const synonymUrl=`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(query)}&max=28`;
      const antonymUrl=`https://api.datamuse.com/words?rel_ant=${encodeURIComponent(query)}&max=28`;
      const [exactResponse,synonymResponse,antonymResponse]=await Promise.all([
        fetch(exactUrl,{signal:controller.signal}),
        fetch(synonymUrl,{signal:controller.signal}),
        fetch(antonymUrl,{signal:controller.signal})
      ]);
      if(!exactResponse.ok)throw new Error(`request-${exactResponse.status}`);
      const [matches,synonyms,antonyms]=await Promise.all([
        exactResponse.json(),
        synonymResponse.ok?synonymResponse.json():[],
        antonymResponse.ok?antonymResponse.json():[]
      ]);
      const exact=(Array.isArray(matches)?matches:[]).find(item=>String(item?.word||'').toLocaleLowerCase()===query.toLocaleLowerCase())||matches?.[0];
      entries=datamuseEntry(exact,synonyms,antonyms);
      if(!entries.length)throw new Error('not-found');
      status.textContent='';
      welcome.querySelector('.dictionary-welcome-icon').textContent='A';
      welcome.querySelector('strong').textContent='Discover a word';
      welcome.querySelector('p').textContent='Search to see pronunciation, meanings, examples, synonyms, antonyms, and more.';
      renderEntries(true);
      notifyBoardChanged('dictionary-result');
    }catch(error){
      if(error?.name==='AbortError'&&!timedOut)return;
      status.textContent='';
      if(error?.message==='not-found')showMessage('Word not found','Check the spelling or try a different form of the word.');
      else showMessage('Lookup unavailable','The dictionary could not be reached. Check your connection and try again.');
      notifyBoardChanged('dictionary-result');
    }finally{
      window.clearTimeout(requestTimeout);
      if(requestController===controller){
        requestController=null;
        setLoading(false);
      }
    }
  }

  form.addEventListener('submit',event=>{
    event.preventDefault();
    lookup(input.value);
  });
  m.querySelector('.dictionary-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.dictionary-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.dictionary-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({query:input.value,entries});
  m._boardSetState=state=>{
    if(!state)return;
    input.value=cleanText(state.query,80);
    entries=normalizeEntries(state.entries);
    renderEntries(false);
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    requestController?.abort();
    activeAudio?.pause();
    window.removeEventListener('teachertiles:audiopreferenceschange',onDictionaryAudioPreferences);
    if('speechSynthesis'in window)speechSynthesis.cancel();
  };
}

;
function setupTranslation(m){
  const tileTitle=bindEditableModuleTitle(m,'.translation-title','Language bridge');
  const source=m.querySelector('.translation-source');
  const target=m.querySelector('.translation-target');
  const sourcePickerRoot=m.querySelector('[data-language-picker="source"]');
  const targetPickerRoot=m.querySelector('[data-language-picker="target"]');
  const input=m.querySelector('.translation-input');
  const output=m.querySelector('.translation-output');
  const count=m.querySelector('.translation-count');
  const status=m.querySelector('.translation-status');
  const submit=m.querySelector('.translation-submit');
  const swap=m.querySelector('.translation-swap');
  const mic=m.querySelector('.translation-mic');
  const speak=m.querySelector('.translation-speak');
  const copy=m.querySelector('.translation-copy');
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let translatedText='';
  let requestController=null;
  let recognition=null;
  let listening=false;

  const languageFor=code=>TRANSLATION_LANGUAGES.find(language=>language.code===code)||TRANSLATION_LANGUAGES[0];
  const setupLanguagePicker=(root,field,defaultCode)=>{
    const search=root.querySelector('.translation-language-search');
    const menu=root.querySelector('.translation-language-menu');
    let visibleLanguages=[...TRANSLATION_LANGUAGES];
    let activeIndex=-1;

    const currentLanguage=()=>languageFor(field.value||defaultCode);
    const close=({restore=true}={})=>{
      root.classList.remove('is-open');
      search.setAttribute('aria-expanded','false');
      activeIndex=-1;
      if(restore)search.value=currentLanguage().name;
    };
    const choose=(code,{announce=true}={})=>{
      const language=languageFor(code);
      field.value=language.code;
      search.value=language.name;
      close({restore:false});
      if(announce){status.textContent='';(m._presentationChanged||notifyBoardChanged)('translation-language')}
    };
    const render=(query='')=>{
      const normalized=query.trim().toLocaleLowerCase();
      visibleLanguages=TRANSLATION_LANGUAGES.filter(language=>!normalized||language.name.toLocaleLowerCase().includes(normalized)||language.code.toLocaleLowerCase().includes(normalized));
      activeIndex=visibleLanguages.length?0:-1;
      menu.replaceChildren();
      if(!visibleLanguages.length){
        const empty=document.createElement('span');
        empty.className='translation-language-empty';
        empty.textContent='No languages found';
        menu.appendChild(empty);
        return;
      }
      visibleLanguages.forEach((language,index)=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='translation-language-option';
        button.setAttribute('role','option');
        button.dataset.languageCode=language.code;
        button.setAttribute('aria-selected',String(language.code===field.value));
        const name=document.createElement('strong');
        const codeLabel=document.createElement('small');
        name.textContent=language.name;
        codeLabel.textContent=language.code;
        button.append(name,codeLabel);
        button.classList.toggle('is-keyboard-active',index===activeIndex);
        button.addEventListener('pointerdown',event=>event.preventDefault());
        button.addEventListener('click',()=>{choose(language.code);search.focus({preventScroll:true})});
        menu.appendChild(button);
      });
    };
    const syncActiveOption=()=>{
      const options=[...menu.querySelectorAll('.translation-language-option')];
      options.forEach((option,index)=>option.classList.toggle('is-keyboard-active',index===activeIndex));
      options[activeIndex]?.scrollIntoView({block:'nearest'});
    };
    const open=()=>{
      root.classList.add('is-open');
      search.setAttribute('aria-expanded','true');
      render(search.value===currentLanguage().name?'':search.value);
    };
    search.addEventListener('focus',()=>{search.select();open()});
    search.addEventListener('input',()=>{open();render(search.value)});
    search.addEventListener('keydown',event=>{
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        event.preventDefault();
        if(!root.classList.contains('is-open'))open();
        if(visibleLanguages.length)activeIndex=(activeIndex+(event.key==='ArrowDown'?1:-1)+visibleLanguages.length)%visibleLanguages.length;
        syncActiveOption();
      }else if(event.key==='Enter'){
        if(root.classList.contains('is-open')&&visibleLanguages[activeIndex]){event.preventDefault();choose(visibleLanguages[activeIndex].code)}
      }else if(event.key==='Escape'){
        event.preventDefault();
        close();
        search.blur();
      }
    });
    search.addEventListener('blur',()=>setTimeout(()=>{if(!root.contains(document.activeElement))close()},0));
    menu.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    choose(defaultCode,{announce:false});
    render();
    return{
      get:()=>field.value||defaultCode,
      set:(code,options={})=>choose(code,{announce:options.announce??false}),
      setDisabled:disabled=>{if(disabled)close();search.disabled=disabled;root.classList.toggle('is-disabled',disabled)}
    };
  };
  const sourcePicker=setupLanguagePicker(sourcePickerRoot,source,'en');
  const targetPicker=setupLanguagePicker(targetPickerRoot,target,'es');
  const renderOutput=(value,placeholder='Your translation will appear here.')=>{
    translatedText=String(value||'');
    output.replaceChildren();
    if(translatedText)output.textContent=translatedText;
    else{const span=document.createElement('span');span.textContent=placeholder;output.appendChild(span)}
    speak.disabled=!translatedText;
    copy.disabled=!translatedText;
  };
  const updateCount=()=>{count.textContent=`${input.value.length} / 450`};
  const setLoading=loading=>{
    m.classList.toggle('is-translating',loading);
    submit.disabled=loading;
    sourcePicker.setDisabled(loading);
    targetPicker.setDisabled(loading);
  };

  async function translate(){
    const text=input.value.trim();
    if(!text){status.textContent='Enter something to translate.';input.focus();return}
    if(new TextEncoder().encode(text).length>480){status.textContent='Please shorten the text slightly.';return}
    requestController?.abort();
    const controller=new AbortController();
    requestController=controller;
    status.textContent='Translating…';
    setLoading(true);
    try{
      if(sourcePicker.get()===targetPicker.get()){renderOutput(text);status.textContent='Languages match — no translation needed.';return}
      const url=`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sourcePicker.get())}&tl=${encodeURIComponent(targetPicker.get())}&dt=t&q=${encodeURIComponent(text)}`;
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw new Error(`translation-${response.status}`);
      const data=await response.json();
      const result=Array.isArray(data?.[0])?data[0].map(segment=>Array.isArray(segment)?String(segment[0]||''):'').join('').trim():'';
      if(!result||/^[\s\-–—_.]+$/.test(result)||/^(testvalue|null|undefined)$/i.test(result))throw new Error('translation-unavailable');
      renderOutput(result);
      status.textContent='Translated';
      (m._presentationChanged||notifyBoardChanged)('translation-result');
    }catch(error){
      if(error?.name==='AbortError')return;
      status.textContent='Translation is unavailable right now. Try again.';
      renderOutput('', 'Could not translate this text.');
    }finally{
      if(requestController===controller){requestController=null;setLoading(false)}
    }
  }

  input.addEventListener('input',()=>{updateCount();status.textContent=''});
  input.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();translate()}});
  submit.addEventListener('click',translate);
  swap.addEventListener('click',()=>{
    const priorSource=sourcePicker.get();
    sourcePicker.set(targetPicker.get());
    targetPicker.set(priorSource);
    if(translatedText){const priorInput=input.value;input.value=translatedText;renderOutput(priorInput);updateCount()}
    status.textContent='Languages swapped';
    (m._presentationChanged||notifyBoardChanged)('translation-swap');
  });

  if(!SpeechRecognition){
    mic.disabled=true;
    mic.title='Speech input is not supported in this browser';
  }else{
    mic.addEventListener('click',()=>{
      if(listening){recognition?.stop();return}
      recognition=new SpeechRecognition();
      recognition.lang=languageFor(sourcePicker.get()).speech;
      recognition.interimResults=true;
      recognition.continuous=false;
      recognition.maxAlternatives=1;
      recognition.onstart=()=>{listening=true;m.classList.add('is-listening');status.textContent='Listening…'};
      recognition.onresult=event=>{
        let transcript='';
        for(let i=event.resultIndex;i<event.results.length;i++)transcript+=event.results[i][0]?.transcript||'';
        if(transcript){input.value=transcript.trim();updateCount()}
      };
      recognition.onerror=event=>{status.textContent=event.error==='not-allowed'?'Microphone permission was not granted.':'Speech input could not start.'};
      recognition.onend=()=>{listening=false;m.classList.remove('is-listening');if(input.value.trim()){status.textContent='Speech captured';(m._presentationChanged||notifyBoardChanged)('translation-speech')}};
      try{recognition.start()}catch{status.textContent='Speech input could not start.'}
    });
  }

  speak.addEventListener('click',()=>{
    if(!translatedText||!('speechSynthesis'in window))return;
    speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(translatedText);
    utterance.lang=languageFor(targetPicker.get()).speech;
    speechSynthesis.speak(utterance);
  });
  copy.addEventListener('click',async()=>{
    if(!translatedText)return;
    try{await navigator.clipboard.writeText(translatedText);status.textContent='Copied translation'}
    catch{status.textContent='Could not copy automatically.'}
  });
  m.querySelector('.translation-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.translation-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.translation-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  renderOutput('');
  updateCount();
  m._boardGetState=()=>({title:tileTitle.get(),source:sourcePicker.get(),target:targetPicker.get(),input:input.value,output:translatedText});
  m._boardSetState=state=>{
    if(!state)return;
    tileTitle.set(state.title);
    sourcePicker.set(TRANSLATION_LANGUAGES.some(language=>language.code===state.source)?state.source:'en');
    targetPicker.set(TRANSLATION_LANGUAGES.some(language=>language.code===state.target)?state.target:'es');
    input.value=String(state.input||'').slice(0,450);
    renderOutput(String(state.output||''));
    updateCount();
  };
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();requestController?.abort();recognition?.abort();if('speechSynthesis'in window)speechSynthesis.cancel()};
}

;
function setupAttendance(m){
  const loaderAnchor=m.querySelector('.attendance-loader-anchor');
  const classNameNode=m.querySelector('.attendance-class-name');
  const classLogoNode=m.querySelector('.attendance-class-logo');
  const summaryValue=m.querySelector('.attendance-summary strong');
  const summaryLabel=m.querySelector('.attendance-summary span');
  const resetButton=m.querySelector('.attendance-reset');
  const emptyState=m.querySelector('.attendance-empty-state');
  const statusNode=m.querySelector('.attendance-status');
  const worldImage=m.querySelector('.attendance-world__main');
  const jungleLeaves=m.querySelector('.attendance-jungle-leaves');
  const stages=Object.fromEntries([...m.querySelectorAll('[data-attendance-stage]')].map(stage=>[stage.dataset.attendanceStage,stage]));
  const counts=Object.fromEntries([...m.querySelectorAll('[data-attendance-count]')].map(count=>[count.dataset.attendanceCount,count]));
  const orderedStatuses=['default','present'];
  const skinArt={
    'attendance-beehive':'assets/attendance/bee.png',
    'attendance-monkeys':'assets/attendance/monkey.png',
    'attendance-froggies':'assets/attendance/froggie.png',
    'attendance-bubble-tea':'assets/attendance/boba.png'
  };
  const sceneArt={
    'attendance-beehive':'assets/attendance/scene-hive.png',
    'attendance-monkeys':'assets/attendance/scene-tree.png',
    'attendance-froggies':'assets/attendance/scene-lily-pads.png',
    'attendance-bubble-tea':'assets/attendance/scene-boba-cup.png'
  };
  let activeClassId='';
  let pendingClassId='';
  let activeClassName='';
  let activeClassLogo='👥';
  let students=[];
  let assignments=Object.create(null);
  let positions=Object.create(null);
  let arrivingStudent='';

  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const normalizeStatus=value=>value==='present'?'present':'default';
  const normalizeAssignments=(value,names)=>{
    const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
    const next=Object.create(null);
    names.forEach(name=>next[name]=normalizeStatus(source[name]));
    return next;
  };
  const normalizePositions=(value,names,nextAssignments)=>{
    const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
    const next=Object.create(null);
    names.forEach(name=>{
      const saved=source[name];
      if(!saved||!Number.isFinite(Number(saved.x))||!Number.isFinite(Number(saved.y)))return;
      next[name]={
        zone:normalizeStatus(saved.zone||saved.status||nextAssignments[name]),
        x:clamp(Number(saved.x),.18,.82),
        y:clamp(Number(saved.y),.14,.86)
      };
      if(next[name].zone!==nextAssignments[name])next[name].zone=nextAssignments[name];
    });
    return next;
  };
  const magnetFootprint=()=>{
    const sizes={
      'attendance-beehive':[108,83],
      'attendance-monkeys':[82,108],
      'attendance-froggies':[100,88],
      'attendance-bubble-tea':[64,64]
    };
    const density=students.length>24?.78:students.length>12?.9:1;
    return(sizes[m.dataset.tileSkin||'']||[126,48]).map(value=>value*density);
  };
  const placementRange=(status,insetX,insetY)=>{
    const sceneBounds=status==='present'&&m.dataset.tileSkin==='attendance-bubble-tea'
      ?{minX:.18,maxX:.82,minY:.4,maxY:.86}
      :{minX:0,maxX:1,minY:0,maxY:1};
    let minX=Math.max(insetX,sceneBounds.minX);
    let maxX=Math.min(1-insetX,sceneBounds.maxX);
    let minY=Math.max(insetY,sceneBounds.minY);
    let maxY=Math.min(1-insetY,sceneBounds.maxY);
    if(minX>maxX)minX=maxX=.5;
    if(minY>maxY)minY=maxY=.5;
    return{minX,maxX,minY,maxY};
  };
  const gridPosition=(index,total,status='default')=>{
    const stage=stages[status];
    const stageWidth=stage?.clientWidth||400;
    const stageHeight=stage?.clientHeight||340;
    const [pieceWidth,pieceHeight]=magnetFootprint();
    const insetX=clamp((pieceWidth/2+7)/stageWidth,.16,.3);
    const insetY=clamp((pieceHeight/2+7)/stageHeight,.14,.32);
    const range=placementRange(status,insetX,insetY);
    const preferred=total<=8?3:total<=16?4:total<=25?5:6;
    const fits=Math.max(1,Math.floor((stageWidth*(range.maxX-range.minX))/Math.max(44,pieceWidth*.9))+1);
    const columns=Math.max(1,Math.min(total||1,preferred,fits));
    const rows=Math.max(1,Math.ceil(total/columns));
    const column=index%columns;
    const row=Math.floor(index/columns);
    return{
      x:columns===1?(range.minX+range.maxX)/2:range.minX+(column/(columns-1))*(range.maxX-range.minX),
      y:rows===1?(range.minY+range.maxY)/2:range.minY+(row/(rows-1))*(range.maxY-range.minY)
    };
  };
  const ensurePositions=grouped=>{
    orderedStatuses.forEach(status=>grouped[status].forEach((name,index)=>{
      const saved=positions[name];
      if(saved&&saved.zone===status)return;
      positions[name]={zone:status,...gridPosition(index,grouped[status].length,status)};
    }));
  };
  const currentRoster=id=>readClassRosters().find(item=>item.id===id)||null;
  const setRoster=(roster,{reset=false,notify=true}={})=>{
    if(!roster)return false;
    const nextStudents=normalizeRosterNames(roster.students);
    const priorAssignments=assignments;
    const priorPositions=positions;
    activeClassId=String(roster.id||'');
    pendingClassId='';
    activeClassName=String(roster.name||'Class').trim()||'Class';
    activeClassLogo=normalizeClassLogo(roster.logo);
    students=nextStudents;
    assignments=reset?normalizeAssignments({},students):normalizeAssignments(priorAssignments,students);
    positions=reset?Object.create(null):normalizePositions(priorPositions,students,assignments);
    render();
    if(notify)notifyBoardChanged('attendance-class');
    return true;
  };
  const openPosition=(name,status)=>{
    const peers=students.filter(student=>student!==name&&normalizeStatus(assignments[student])===status);
    return{zone:status,...gridPosition(peers.length,peers.length+1,status)};
  };
  const positionFromDrop=(name,status,detail)=>{
    const stage=stages[status];
    if(!stage||!detail||!Number.isFinite(detail.clientX)||!Number.isFinite(detail.clientY))return openPosition(name,status);
    const rect=stage.getBoundingClientRect();
    if(!rect.width||!rect.height)return openPosition(name,status);
    const chip=[...m.querySelectorAll('.attendance-student')].find(item=>item.dataset.studentName===name);
    const chipRect=chip?.getBoundingClientRect();
    const insetX=clamp(((chipRect?.width||72)/2+5)/rect.width,.09,.3);
    const insetY=clamp(((chipRect?.height||55)/2+5)/rect.height,.1,.32);
    const range=placementRange(status,insetX,insetY);
    const baseX=clamp((detail.clientX-rect.left)/rect.width,range.minX,range.maxX);
    const baseY=clamp((detail.clientY-rect.top)/rect.height,range.minY,range.maxY);
    const peers=students.filter(student=>student!==name&&normalizeStatus(assignments[student])===status).map(student=>positions[student]).filter(Boolean);
    const minDistance=m.dataset.attendanceDensity==='dense'?48:m.dataset.attendanceDensity==='compact'?58:68;
    for(let attempt=0;attempt<42;attempt++){
      const ring=Math.ceil(attempt/6);
      const angle=attempt*2.399963;
      const radius=ring*15;
      const x=clamp(baseX+(Math.cos(angle)*radius)/rect.width,range.minX,range.maxX);
      const y=clamp(baseY+(Math.sin(angle)*radius)/rect.height,range.minY,range.maxY);
      const collides=peers.some(peer=>Math.hypot((peer.x-x)*rect.width,(peer.y-y)*rect.height)<minDistance);
      if(!collides)return{zone:status,x,y};
    }
    return{zone:status,x:baseX,y:baseY};
  };
  const place=(name,status,detail)=>{
    if(!students.includes(name))return;
    const next=normalizeStatus(status);
    const changedColumn=assignments[name]!==next;
    const nextPosition=positionFromDrop(name,next,detail);
    const prior=positions[name];
    if(!changedColumn&&prior&&Math.abs(prior.x-nextPosition.x)<.001&&Math.abs(prior.y-nextPosition.y)<.001)return;
    assignments[name]=next;
    positions[name]=nextPosition;
    const hasDropPoint=detail&&Number.isFinite(detail.clientX)&&Number.isFinite(detail.clientY);
    if(changedColumn&&!hasDropPoint){
      orderedStatuses.forEach(zone=>{
        const group=students.filter(student=>normalizeStatus(assignments[student])===zone);
        group.forEach((student,index)=>positions[student]={zone,...gridPosition(index,group.length,zone)});
      });
    }
    arrivingStudent=changedColumn?name:'';
    render();
    arrivingStudent='';
    notifyBoardChanged(changedColumn?'attendance-status':'attendance-position');
  };
  const makeStudent=(name,status)=>{
    const chip=document.createElement('div');
    chip.className=`attendance-student${arrivingStudent===name?' is-arriving':''}`;
    chip.dataset.studentName=name;
    chip.tabIndex=0;
    chip.setAttribute('role','button');
    chip.setAttribute('aria-label',`${name}: ${status==='present'?'present':'not checked in'}. Drag anywhere in either side, or use the left and right arrow keys.`);
    chip.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight D P');
    chip.title='Drag this magnet anywhere · D default · P present';
    const art=document.createElement('span');art.className='attendance-student-art';art.setAttribute('aria-hidden','true');
    const asset=skinArt[m.dataset.tileSkin||''];
    if(asset){
      const image=document.createElement('img');image.src=asset;image.alt='';image.draggable=false;art.appendChild(image);
    }else art.innerHTML='<i></i><b></b>';
    const label=document.createElement('span');label.className='attendance-student-name';label.textContent=name;
    chip.append(art,label);
    const position=positions[name]||{x:.5,y:.5};
    chip.style.left=`${position.x*100}%`;
    chip.style.top=`${position.y*100}%`;
    const tilt=[...name].reduce((total,letter)=>total+letter.codePointAt(0),0)%7-3;
    chip.style.setProperty('--attendance-tilt',`${tilt}deg`);
    chip.addEventListener('keydown',event=>{
      let next='';
      if(event.key==='ArrowLeft'||event.key.toLocaleLowerCase()==='d')next='default';
      else if(event.key==='ArrowRight')next='present';
      else if(event.key.toLocaleLowerCase()==='p')next='present';
      else if(event.key==='Enter')next=status==='default'?'present':'default';
      if(!next||next===status)return;
      event.preventDefault();event.stopPropagation();place(name,next);
      requestAnimationFrame(()=>[...m.querySelectorAll('.attendance-student')].find(item=>item.dataset.studentName===name)?.focus({preventScroll:true}));
    });
    bindStudentPointerDrag(chip,name,m,(target,detail)=>place(name,target,detail),{ghostClass:'attendance-student-ghost',skinId:m.dataset.tileSkin||''});
    return chip;
  };
  function render(){
    const grouped={default:[],present:[]};
    students.forEach(name=>grouped[normalizeStatus(assignments[name])].push(name));
    ensurePositions(grouped);
    m.dataset.attendanceDensity=students.length>24?'dense':students.length>12?'compact':'comfortable';
    orderedStatuses.forEach(status=>{
      const stage=stages[status];if(!stage)return;
      stage.replaceChildren();
      grouped[status].forEach(name=>stage.appendChild(makeStudent(name,status)));
      if(!grouped[status].length){
        const hint=document.createElement('span');hint.className='attendance-stage-empty';
        hint.textContent=status==='present'?'Drop students anywhere here':students.length?'Every student is present':'No students in this class';
        stage.appendChild(hint);
      }
      if(counts[status])counts[status].textContent=String(grouped[status].length);
    });
    const hasClass=Boolean(activeClassId||students.length);
    m.classList.toggle('has-attendance-class',hasClass);
    m.dataset.attendanceReady=String(hasClass);
    classNameNode.textContent=hasClass?activeClassName:'No class loaded';
    classLogoNode.textContent=hasClass?activeClassLogo:'👥';
    summaryValue.textContent=`${grouped.present.length}/${students.length}`;
    summaryLabel.textContent='present';
    emptyState.hidden=hasClass;
    resetButton.hidden=!hasClass;
    resetButton.disabled=!students.length;
    statusNode.textContent=!hasClass?'Choose a saved class above to begin.':!students.length?'This class does not have any students yet.':grouped.present.length===students.length?`Check-in complete · all ${students.length} students present`:`${grouped.default.length} not checked in · ${grouped.present.length} present`;
  }

  resetButton.addEventListener('click',()=>{
    assignments=normalizeAssignments({},students);
    positions=Object.create(null);
    render();
    notifyBoardChanged('attendance-reset');
  });
  m.querySelector('.attendance-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.attendance-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.attendance-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const sceneSource=sceneArt[m.dataset.tileSkin||'']||'';
  if(worldImage){worldImage.src=sceneSource;worldImage.hidden=!sceneSource}
  if(jungleLeaves){
    jungleLeaves.replaceChildren();
    if(m.dataset.tileSkin==='attendance-monkeys'){
      const leafSources=['assets/attendance/jungle-leaf.png','assets/attendance/jungle-leaf-cluster.png'];
      for(let index=0;index<14;index++){
        const leaf=document.createElement('img');
        leaf.src=leafSources[index%leafSources.length];
        leaf.alt='';
        leaf.draggable=false;
        leaf.style.setProperty('--jungle-leaf-x',`${-15+Math.random()*105}%`);
        leaf.style.setProperty('--jungle-leaf-y',`${-12+Math.random()*93}%`);
        leaf.style.setProperty('--jungle-leaf-size',`${20+Math.random()*28}%`);
        leaf.style.setProperty('--jungle-leaf-turn',`${-44+Math.random()*88}deg`);
        leaf.style.setProperty('--jungle-leaf-scale',`${.72+Math.random()*.56}`);
        leaf.style.setProperty('--jungle-leaf-opacity',`${.36+Math.random()*.32}`);
        jungleLeaves.appendChild(leaf);
      }
    }
  }
  let resizeFrame=0;
  const keepMagnetsVisible=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      orderedStatuses.forEach(status=>{
        const stage=stages[status];
        const stageRect=stage?.getBoundingClientRect();
        if(!stageRect?.width||!stageRect.height)return;
        stage.querySelectorAll('.attendance-student').forEach(chip=>{
          const name=chip.dataset.studentName;
          const position=positions[name];
          if(!position)return;
          const chipRect=chip.getBoundingClientRect();
          const insetX=clamp((chipRect.width/2+5)/stageRect.width,.09,.3);
          const insetY=clamp((chipRect.height/2+5)/stageRect.height,.1,.32);
          const range=placementRange(status,insetX,insetY);
          position.x=clamp(position.x,range.minX,range.maxX);
          position.y=clamp(position.y,range.minY,range.maxY);
          chip.style.left=`${position.x*100}%`;
          chip.style.top=`${position.y*100}%`;
        });
      });
    });
  };
  const magnetResizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(keepMagnetsVisible):null;
  magnetResizeObserver?.observe(m);

  const detachRosterLoader=attachClassRosterLoader(loaderAnchor,(_names,roster)=>setRoster(roster,{reset:true}));
  const handleClassesChange=()=>{
    const wanted=pendingClassId||activeClassId;
    if(!wanted)return;
    const roster=currentRoster(wanted);
    if(roster)setRoster(roster,{reset:false,notify:false});
  };
  window.addEventListener('teachertiles:classeschange',handleClassesChange);

  m._boardGetState=()=>({
    classId:activeClassId,
    className:activeClassName,
    classLogo:activeClassLogo,
    students:[...students],
    assignments:{...assignments},
    positions:Object.fromEntries(students.map(name=>{
      const position=positions[name]||{zone:normalizeStatus(assignments[name]),x:.5,y:.5};
      return[name,{zone:normalizeStatus(position.zone),x:Number(position.x.toFixed(4)),y:Number(position.y.toFixed(4))}];
    }))
  });
  m._boardSetState=state=>{
    if(!state)return;
    const classId=String(state.classId||'');
    const savedStudents=normalizeRosterNames(state.students);
    const roster=classId?currentRoster(classId):null;
    if(roster){
      setRoster(roster,{reset:true,notify:false});
      assignments=normalizeAssignments(state.assignments,students);
      positions=normalizePositions(state.positions,students,assignments);
    }else{
      activeClassId=classId;
      pendingClassId=classId;
      activeClassName=String(state.className||'Saved Class').trim()||'Saved Class';
      activeClassLogo=normalizeClassLogo(state.classLogo);
      students=savedStudents;
      assignments=normalizeAssignments(state.assignments,students);
      positions=normalizePositions(state.positions,students,assignments);
    }
    render();
  };
  render();
  const priorCleanup=m._cleanup;
  m._cleanup=()=>{priorCleanup?.();detachRosterLoader();magnetResizeObserver?.disconnect();cancelAnimationFrame(resizeFrame);window.removeEventListener('teachertiles:classeschange',handleClassesChange)};
}

;
function setupLiveCaption(m){
  const tileTitle=bindEditableModuleTitle(m,'.livecaption-title','Live Captions');
  const toggle=m.querySelector('.livecaption-toggle');
  const toggleLabel=toggle.querySelector('span');
  const stateLabel=m.querySelector('.livecaption-state b');
  const message=m.querySelector('.livecaption-message');
  const current=m.querySelector('.livecaption-current-text');
  const historyEl=m.querySelector('.livecaption-history');
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let recognition=null;
  let wantsListening=false;
  let isListening=false;
  let restartTimer=0;
  let history=[];
  let pendingInterim='';
  let currentFitFrame=0;

  const segmentCaptionText=value=>{
    const normalized=String(value||'').replace(/\s+/g,' ').trim();
    if(!normalized)return[];
    const sentences=normalized.match(/[^.!?]+(?:[.!?]+|$)/g)||[normalized];
    const segments=[];
    for(const sentence of sentences){
      const words=sentence.trim().split(/\s+/).filter(Boolean);
      let chunk=[];
      for(const word of words){
        const candidate=[...chunk,word].join(' ');
        if(chunk.length&&(chunk.length>=14||candidate.length>88)){
          segments.push(chunk.join(' '));
          chunk=[word];
        }else chunk.push(word);
      }
      if(chunk.length)segments.push(chunk.join(' '));
    }
    return segments.filter(Boolean);
  };
  const fitCurrentText=()=>{
    cancelAnimationFrame(currentFitFrame);
    currentFitFrame=requestAnimationFrame(()=>{
      let low=16,high=56,best=16;
      while(high-low>.5){
        const size=(low+high)/2;
        current.style.fontSize=`${size}px`;
        if(current.scrollHeight<=current.clientHeight+1&&current.scrollWidth<=current.clientWidth+1){best=size;low=size}else high=size;
      }
      current.style.fontSize=`${best}px`;
    });
  };
  const displayCurrent=value=>{
    const phrase=segmentCaptionText(value).at(-1)||'Listening…';
    current.textContent=phrase;
    fitCurrentText();
  };

  const renderHistory=()=>{
    historyEl.replaceChildren();
    if(!history.length){
      const empty=document.createElement('p');
      empty.className='livecaption-empty';
      empty.textContent='Your caption history will appear here.';
      historyEl.appendChild(empty);
      return;
    }
    history.forEach((caption,index)=>{
      const row=document.createElement('p');
      const number=document.createElement('span');
      const text=document.createElement('strong');
      number.textContent=String(index+1).padStart(2,'0');
      text.textContent=caption;
      row.append(number,text);
      historyEl.appendChild(row);
    });
    requestAnimationFrame(()=>{historyEl.scrollTop=historyEl.scrollHeight});
  };
  const setListeningUI=listening=>{
    isListening=listening;
    m.classList.toggle('is-listening',listening);
    m.classList.toggle('is-paused',!listening);
    toggle.setAttribute('aria-pressed',String(listening));
    toggleLabel.textContent=listening?'Pause captions':'Start captions';
    stateLabel.textContent=listening?'ON':'OFF';
    if(!listening)renderHistory();
  };
  const addCaption=value=>{
    const segments=segmentCaptionText(value);
    if(!segments.length)return;
    for(const text of segments)if(history[history.length-1]!==text)history.push(text);
    if(history.length>100)history=history.slice(-100);
    displayCurrent(segments.at(-1));
    notifyBoardChanged('live-caption');
  };
  const commitPending=()=>{
    if(!pendingInterim)return;
    addCaption(pendingInterim);
    pendingInterim='';
  };
  const startRecognition=()=>{
    if(!SpeechRecognition||!wantsListening)return;
    clearTimeout(restartTimer);
    recognition=new SpeechRecognition();
    recognition.continuous=true;
    recognition.interimResults=true;
    recognition.maxAlternatives=1;
    recognition.lang=document.documentElement.lang==='es'?'es-US':'en-US';
    recognition.onstart=()=>{
      if(!wantsListening){recognition.stop();return}
      setListeningUI(true);
      message.textContent='Listening clearly…';
      if(!history.length)displayCurrent('Listening… start speaking when you’re ready.');
    };
    recognition.onresult=event=>{
      if(!wantsListening&&!isListening)return;
      let interim='';
      for(let index=event.resultIndex;index<event.results.length;index++){
        const transcript=event.results[index][0]?.transcript||'';
        if(event.results[index].isFinal){addCaption(transcript);pendingInterim=''}
        else interim+=transcript;
      }
      const cleanInterim=interim.replace(/\s+/g,' ').trim();
      if(cleanInterim){pendingInterim=cleanInterim;displayCurrent(cleanInterim)}
    };
    recognition.onerror=event=>{
      if(event.error==='no-speech'){message.textContent='Still listening — no speech detected yet.';return}
      commitPending();
      wantsListening=false;
      const denied=event.error==='not-allowed'||event.error==='service-not-allowed';
      message.textContent=denied?'Microphone permission was not granted.':'Live captions could not continue. Try again.';
      setListeningUI(false);
    };
    recognition.onend=()=>{
      recognition=null;
      if(wantsListening){restartTimer=setTimeout(startRecognition,220);return}
      if(isListening){commitPending();setListeningUI(false)}
    };
    try{recognition.start()}catch{
      wantsListening=false;
      message.textContent='Live captions could not start. Try again.';
      setListeningUI(false);
    }
  };
  const start=()=>{
    if(!SpeechRecognition)return;
    wantsListening=true;
    setListeningUI(true);
    pendingInterim='';
    displayCurrent('Starting microphone…');
    message.textContent='Starting live captions…';
    startRecognition();
  };
  const pause=()=>{
    wantsListening=false;
    clearTimeout(restartTimer);
    commitPending();
    try{recognition?.stop()}catch{}
    setListeningUI(false);
    message.textContent=history.length?'Paused — scroll to review the caption history.':'Captions are paused.';
  };

  if(!SpeechRecognition){
    toggle.disabled=true;
    message.textContent='Live captions are not supported in this browser.';
    displayCurrent('This browser does not provide speech recognition.');
  }else toggle.addEventListener('click',()=>wantsListening||isListening?pause():start());

  historyEl.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  const captionResizeObserver=new ResizeObserver(fitCurrentText);
  captionResizeObserver.observe(m.querySelector('.livecaption-current'));
  m.querySelector('.livecaption-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.livecaption-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.livecaption-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  renderHistory();
  setListeningUI(false);
  m._boardGetState=()=>({title:tileTitle.get(),history:[...history]});
  m._boardSetState=state=>{
    tileTitle.set(state?.title);
    history=Array.isArray(state?.history)?state.history.map(value=>String(value||'').trim()).filter(Boolean).slice(-100):[];
    if(history.length)displayCurrent(history[history.length-1]);
    renderHistory();
    setListeningUI(false);
  };
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();wantsListening=false;clearTimeout(restartTimer);cancelAnimationFrame(currentFitFrame);captionResizeObserver.disconnect();try{recognition?.abort()}catch{}};
}

;
function setupVoiceMemo(m){
  const tileTitle=bindEditableModuleTitle(m,'.voicememo-title','Voice Memos');
  const recordButton=m.querySelector('.voicememo-record');
  const recordLabel=recordButton.querySelector('span');
  const timeEl=m.querySelector('.voicememo-time');
  const message=m.querySelector('.voicememo-message');
  const list=m.querySelector('.voicememo-list');
  const count=m.querySelector('.voicememo-count');
  let memos=[];
  let recorder=null;
  let stream=null;
  let chunks=[];
  let startedAt=0;
  let timerId=0;
  let disposed=false;

  const formatDuration=seconds=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
  const setRecordingUI=recording=>{
    m.classList.toggle('is-recording',recording);
    recordButton.setAttribute('aria-pressed',String(recording));
    recordLabel.textContent=recording?'Stop Recording':'Record Memo';
  };
  const stopTracks=()=>{stream?.getTracks().forEach(track=>track.stop());stream=null};
  const render=()=>{
    count.textContent=`${memos.length} / 5`;
    list.replaceChildren();
    if(!memos.length){
      const empty=document.createElement('p');
      empty.className='voicememo-empty';
      empty.textContent='Your recordings will appear here.';
      list.appendChild(empty);
      return;
    }
    memos.forEach((memo,index)=>{
      const row=document.createElement('article');
      row.className='voicememo-item';
      const meta=document.createElement('div');
      const title=document.createElement('input');
      const duration=document.createElement('small');
      title.type='text';
      title.className='voicememo-name';
      title.maxLength=40;
      title.value=String(memo.name||`Memo ${index+1}`).slice(0,40);
      title.setAttribute('aria-label',`Rename Memo ${index+1}`);
      title.addEventListener('input',()=>{memo.name=title.value.slice(0,40);(m._presentationChanged||notifyBoardChanged)('voice-memo-rename')});
      title.addEventListener('blur',()=>{if(!title.value.trim()){memo.name=`Memo ${index+1}`;title.value=memo.name}});
      duration.textContent=formatDuration(memo.duration||0);
      meta.append(title,duration);
      const audio=document.createElement('audio');
      audio.controls=true;
      audio.preload='metadata';
      audio.src=memo.dataUrl;
      audio.setAttribute('controlsList','nodownload');
      audio.setAttribute('aria-label',`Play Memo ${index+1}`);
      audio.addEventListener('play',()=>list.querySelectorAll('audio').forEach(other=>{if(other!==audio)other.pause()}));
      const remove=document.createElement('button');
      remove.type='button';
      remove.className='voicememo-remove';
      remove.setAttribute('aria-label',`Delete Memo ${index+1}`);
      remove.textContent='×';
      remove.addEventListener('click',()=>{memos.splice(index,1);render();message.textContent='Memo deleted.';(m._presentationChanged||notifyBoardChanged)('voice-memo-delete')});
      row.append(meta,audio,remove);
      list.appendChild(row);
    });
  };
  const finishRecording=()=>{
    clearInterval(timerId);
    timerId=0;
    if(recorder?.state==='recording')recorder.stop();
  };
  const beginRecording=async()=>{
    if(memos.length>=5){message.textContent='Delete a memo before recording another.';return}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){message.textContent='Audio recording is not supported in this browser.';return}
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
      if(disposed){stopTracks();return;}
      const preferred=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(type=>MediaRecorder.isTypeSupported?.(type));
      recorder=new MediaRecorder(stream,preferred?{mimeType:preferred,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
      chunks=[];
      startedAt=performance.now();
      recorder.ondataavailable=event=>{if(event.data?.size)chunks.push(event.data)};
      recorder.onerror=()=>{message.textContent='Recording stopped because of an audio error.';stopTracks();setRecordingUI(false)};
      recorder.onstop=()=>{
        const duration=Math.min(30,(performance.now()-startedAt)/1000);
        const blob=new Blob(chunks,{type:recorder?.mimeType||chunks[0]?.type||'audio/webm'});
        chunks=[];
        stopTracks();
        if(disposed)return;
        setRecordingUI(false);
        timeEl.textContent='0:00';
        if(!blob.size){message.textContent='No audio was captured.';return}
        const reader=new FileReader();
        reader.onload=()=>{
          memos.push({name:`Memo ${memos.length+1}`,dataUrl:String(reader.result||''),duration});
          render();
          message.textContent='Memo saved and ready to play.';
          (m._presentationChanged||notifyBoardChanged)('voice-memo-add');
        };
        reader.onerror=()=>{message.textContent='The recording could not be prepared.'};
        reader.readAsDataURL(blob);
      };
      recorder.start(500);
      setRecordingUI(true);
      message.textContent='Recording… tap Stop when finished.';
      timerId=setInterval(()=>{
        const elapsed=Math.min(30,(performance.now()-startedAt)/1000);
        timeEl.textContent=formatDuration(elapsed);
        if(elapsed>=30)finishRecording();
      },200);
    }catch(error){
      stopTracks();
      setRecordingUI(false);
      message.textContent=error?.name==='NotAllowedError'?'Microphone permission was not granted.':'The microphone could not be started.';
    }
  };

  recordButton.addEventListener('click',()=>recorder?.state==='recording'?finishRecording():beginRecording());
  list.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  m.querySelector('.voicememo-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.voicememo-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.voicememo-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  render();
  m._boardGetState=()=>({title:tileTitle.get(),memos:memos.map(memo=>({...memo}))});
  m._boardSetState=state=>{tileTitle.set(state?.title);memos=Array.isArray(state?.memos)?state.memos.filter(memo=>typeof memo?.dataUrl==='string'&&memo.dataUrl.startsWith('data:audio/')).slice(0,5):[];render()};
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();disposed=true;clearInterval(timerId);try{if(recorder?.state==='recording')recorder.stop()}catch{}stopTracks()};
}

;
function setupPhotobooth(m){
  setupBoardPhotoDrop();
  const tileTitle=bindEditableModuleTitle(m,'.photobooth-title','Photobooth');
  const video=m.querySelector('.photobooth-video');
  const toggle=m.querySelector('.photobooth-camera-toggle');
  const shutter=m.querySelector('.photobooth-shutter');
  const state=m.querySelector('.photobooth-camera-state b');
  const message=m.querySelector('.photobooth-message');
  const list=m.querySelector('.photobooth-photo-list');
  const count=m.querySelector('.photobooth-photo-count');
  const drawerToggle=m.querySelector('.photobooth-drawer-toggle');
  const placeholder=m.querySelector('.photobooth-placeholder');
  const flash=m.querySelector('.photobooth-flash');
  let stream=null;
  let filter='normal';
  let photos=[];
  let disposed=false;
  let cameraAttempt=0;
  let cameraAbort=null;

  const stopCamera=()=>{
    cameraAttempt++;
    cameraAbort?.abort();
    cameraAbort=null;
    releaseCameraStream(stream);
    stream=null;
    video.pause();
    video.srcObject=null;
    m.classList.remove('has-camera');
    toggle.textContent='Start camera';
    toggle.disabled=false;
    shutter.disabled=true;
    state.textContent='OFF';
  };
  m._mirrorStream=next=>next?startCamera(next):stopCamera();
  const startCamera=async(existing)=>{
    if(stream?.getVideoTracks().some(track=>track.readyState==='live')){stopCamera();message.textContent='Camera is off.';return}
    if(stream)stopCamera();
    const attempt=++cameraAttempt;
    const controller=new AbortController();
    cameraAbort=controller;
    toggle.disabled=true;
    message.textContent='Starting the camera…';
    let next=null;
    try{
      if(existing?.getVideoTracks){next=existing;activeCameraStreams.set(next,m)}
      else next=await requestFrontCamera(m);
      if(disposed||!m.isConnected||attempt!==cameraAttempt||controller.signal.aborted){releaseCameraStream(next);return}
      stream=next;
      await attachCameraPreview(video,stream,controller.signal);
      if(disposed||!m.isConnected||attempt!==cameraAttempt||controller.signal.aborted){releaseCameraStream(next);return}
      m.classList.add('has-camera');
      toggle.textContent='Stop camera';
      shutter.disabled=false;
      state.textContent='ON';
      message.textContent='Choose a filter, then take a photo.';
      stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===next)stopCamera()},{once:true}));
    }catch(error){
      if(stream===next){releaseCameraStream(next);stream=null;video.pause();video.srcObject=null}
      if(attempt===cameraAttempt&&!disposed){
        m.classList.remove('has-camera');toggle.textContent='Start camera';shutter.disabled=true;state.textContent='OFF';message.textContent=cameraStartMessage(error);
      }
    }finally{if(attempt===cameraAttempt){cameraAbort=null;toggle.disabled=false}}
  };
  const setFilter=value=>{
    filter=PHOTOBOOTH_FILTERS[value]?value:'normal';
    m.dataset.photoFilter=filter;
    video.style.filter=PHOTOBOOTH_FILTERS[filter];
    m.querySelectorAll('[data-photo-filter-choice]').forEach(button=>button.classList.toggle('is-active',button.dataset.photoFilterChoice===filter));
  };
  const renderPhotos=()=>{
    count.textContent=String(photos.length);
    list.replaceChildren();
    if(!photos.length){
      const empty=document.createElement('p');
      empty.className='photobooth-photo-empty';
      empty.textContent='Your photos will appear here.';
      list.appendChild(empty);
      return;
    }
    photos.forEach((photo,index)=>{
      const card=document.createElement('div');
      card.className='photobooth-photo-card';
      card.draggable=true;
      card.tabIndex=0;
      card.setAttribute('role','img');
      card.setAttribute('aria-label',`Photo ${index+1}. Drag onto the board.`);
      const img=document.createElement('img');
      img.src=photo;
      img.alt='';
      img.draggable=false;
      const actions=document.createElement('div');
      actions.className='photobooth-photo-actions';
      const download=document.createElement('button');
      download.type='button';download.className='photobooth-photo-download';download.textContent='↓';download.title='Download photo';download.setAttribute('aria-label',`Download photo ${index+1}`);
      download.addEventListener('pointerdown',event=>event.stopPropagation());
      download.addEventListener('click',event=>{
        event.stopPropagation();
        const link=document.createElement('a');
        link.href=photo;link.download=`teachertiles-photo-${index+1}.jpg`;link.click();
      });
      const remove=document.createElement('button');
      remove.type='button';remove.className='photobooth-photo-delete';
      remove.textContent='×';
      remove.setAttribute('aria-label',`Delete photo ${index+1}`);
      remove.addEventListener('pointerdown',event=>event.stopPropagation());
      remove.addEventListener('click',event=>{event.stopPropagation();photos.splice(index,1);renderPhotos();notifyBoardChanged('photobooth-delete')});
      actions.append(download,remove);
      card.addEventListener('dragstart',event=>{
        event.stopPropagation();
        event.dataTransfer?.setData('application/x-teachertiles-photo',photo);
        if(event.dataTransfer)event.dataTransfer.effectAllowed='copy';
        card.classList.add('is-dragging');
      });
      card.addEventListener('dragend',()=>card.classList.remove('is-dragging'));
      card.append(img,actions);
      list.appendChild(card);
    });
  };
  const takePhoto=()=>{
    if(!stream||!video.videoWidth||photos.length>=8){message.textContent=photos.length>=8?'The drawer holds up to 8 photos. Delete one to take another.':'The camera is still getting ready.';return}
    const sourceW=video.videoWidth,sourceH=video.videoHeight;
    const scale=Math.min(1,960/Math.max(sourceW,sourceH));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(sourceW*scale));
    canvas.height=Math.max(1,Math.round(sourceH*scale));
    const ctx=canvas.getContext('2d');
    ctx.save();
    ctx.filter=PHOTOBOOTH_FILTERS[filter];
    ctx.translate(canvas.width,0);
    ctx.scale(-1,1);
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    ctx.restore();
    photos.unshift(canvas.toDataURL('image/jpeg',.8));
    renderPhotos();
    m.classList.add('is-drawer-open');
    drawerToggle.setAttribute('aria-expanded','true');
    flash.classList.remove('is-flashing');void flash.offsetWidth;flash.classList.add('is-flashing');
    message.textContent='Photo saved. Drag it from the drawer onto the board.';
    notifyBoardChanged('photobooth-photo');
  };

  toggle.addEventListener('click',startCamera);
  placeholder?.addEventListener('click',startCamera);
  shutter.addEventListener('click',takePhoto);
  drawerToggle.addEventListener('click',()=>{const open=m.classList.toggle('is-drawer-open');drawerToggle.setAttribute('aria-expanded',String(open))});
  m.querySelectorAll('[data-photo-filter-choice]').forEach(button=>button.addEventListener('click',()=>setFilter(button.dataset.photoFilterChoice)));
  list.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  m.querySelector('.photobooth-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.photobooth-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.photobooth-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  setFilter(filter);renderPhotos();
  m._boardGetState=()=>({title:tileTitle.get(),filter,photos:[...photos]});
  m._boardSetState=saved=>{tileTitle.set(saved?.title);photos=Array.isArray(saved?.photos)?saved.photos.filter(src=>typeof src==='string'&&src.startsWith('data:image/')).slice(0,8):[];setFilter(saved?.filter);renderPhotos()};
  m._deactivate=stopCamera;
  const prior=m._cleanup;
  m._cleanup=()=>{disposed=true;stopCamera();prior?.()};
}

;
function setupMirror(m){
  const tileTitle=bindEditableModuleTitle(m,'.mirror-title','Mirror');
  const video=m.querySelector('.mirror-video');
  const toggle=m.querySelector('.mirror-toggle');
  const placeholder=m.querySelector('.mirror-placeholder');
  const state=m.querySelector('.mirror-camera-state b');
  const message=m.querySelector('.mirror-message');
  let stream=null;
  let disposed=false;
  let cameraAttempt=0;
  let cameraAbort=null;
  const stop=()=>{
    cameraAttempt++;cameraAbort?.abort();cameraAbort=null;releaseCameraStream(stream);stream=null;video.pause();video.srcObject=null;
    m.classList.remove('has-camera');toggle.textContent='Start mirror';toggle.disabled=false;state.textContent='OFF';message.textContent='Camera is off.';
  };
  m._mirrorStream=next=>next?start(next):stop();
  const start=async(existing)=>{
    if(stream?.getVideoTracks().some(track=>track.readyState==='live')){stop();return}
    if(stream)stop();
    const attempt=++cameraAttempt;
    const controller=new AbortController();
    cameraAbort=controller;
    toggle.disabled=true;message.textContent='Starting your mirror…';
    let next=null;
    try{
      if(existing?.getVideoTracks){next=existing;activeCameraStreams.set(next,m)}
      else next=await requestFrontCamera(m);
      if(disposed||!m.isConnected||attempt!==cameraAttempt||controller.signal.aborted){releaseCameraStream(next);return}
      stream=next;await attachCameraPreview(video,stream,controller.signal);
      if(disposed||!m.isConnected||attempt!==cameraAttempt||controller.signal.aborted){releaseCameraStream(next);return}
      m.classList.add('has-camera');toggle.textContent='Stop mirror';state.textContent='ON';message.textContent='Mirror is on. Video stays on this device.';
      stream.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===next)stop()},{once:true}));
    }catch(error){
      if(stream===next){releaseCameraStream(next);stream=null;video.pause();video.srcObject=null}
      if(attempt===cameraAttempt&&!disposed){m.classList.remove('has-camera');toggle.textContent='Start mirror';state.textContent='OFF';message.textContent=cameraStartMessage(error)}
    }
    finally{if(attempt===cameraAttempt){cameraAbort=null;toggle.disabled=false}}
  };
  toggle.addEventListener('click',start);
  placeholder?.addEventListener('click',start);
  m.querySelector('.mirror-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.mirror-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.mirror-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m._boardGetState=()=>({title:tileTitle.get()});
  m._boardSetState=saved=>tileTitle.set(saved?.title);
  m._deactivate=stop;
  const prior=m._cleanup;
  m._cleanup=()=>{disposed=true;stop();prior?.()};
}

;
function setupWeather(m){
  const tileTitle=bindEditableModuleTitle(m,'.weather-title','Weather');
  const segments=m.querySelector('.weather-segments');
  const form=m.querySelector('.weather-place-form');
  const input=m.querySelector('.weather-place-input');
  const useLocation=m.querySelector('.weather-use-location');
  const message=m.querySelector('.weather-message');
  const controller=new AbortController();
  let unit='f';
  let locations=[];
  let restored=false;
  let disposed=false;
  let autoFitComplete=Boolean(m._isBoardRestore);

  const fitNewWeatherTile=()=>{
    if(autoFitComplete||disposed)return;
    requestAnimationFrame(()=>{
      if(autoFitComplete||disposed||!locations.some(location=>location.current))return;
      const cards=[...segments.querySelectorAll('.weather-card')];
      if(!cards.length)return;
      const fullCardHeight=Math.max(...cards.map(card=>card.scrollHeight));
      const fixedHeight=Math.max(0,m.offsetHeight-segments.clientHeight);
      const neededHeight=Math.ceil(fixedHeight+fullCardHeight+4);
      if(neededHeight>m.offsetHeight){
        m.style.height=`${Math.min(neededHeight,BOARD_HEIGHT-m.offsetTop)}px`;
        notifyBoardChanged('weather-auto-fit');
      }
      autoFitComplete=true;
    });
  };

  const setMessage=value=>message.textContent=value;
  const render=()=>{
    segments.replaceChildren();
    segments.dataset.count=String(locations.length);
    for(const location of locations){
      const card=document.createElement('article');
      card.className='weather-card';
      if(location.loading)card.classList.add('is-loading');
      const head=document.createElement('header');
      const icon=document.createElement('span');
      const place=document.createElement('strong');
      place.textContent=location.name;
      const info=weatherCodeInfo(location.current?.code);
      icon.textContent=location.loading?'…':location.error?'!':info[1];
      head.append(icon,place);
      if(locations.length>1||!location.isLocal){
        const remove=document.createElement('button');
        remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${location.name}`);
        remove.addEventListener('click',()=>{locations=locations.filter(item=>item!==location);render();notifyBoardChanged('weather-remove')});
        head.appendChild(remove);
      }
      const temp=document.createElement('div');
      temp.className='weather-card-temperature';
      temp.textContent=location.loading?'—':displayTemperature(location.current?.tempC,unit);
      const condition=document.createElement('p');
      condition.textContent=location.loading?'Loading current conditions…':location.error||info[0];
      const metrics=document.createElement('div');
      metrics.className='weather-card-metrics';
      if(location.current){
        const today=location.current.forecast?.[0]||{};
        const aqi=airQualityInfo(location.current.air?.aqi);
        const addMetric=(label,text,className='')=>{
          const item=document.createElement('span');
          if(className)item.className=className;
          const key=document.createElement('b');key.textContent=label;
          const val=document.createElement('em');val.textContent=text;
          item.append(key,val);metrics.appendChild(item);
          return item;
        };
        addMetric('Feels',displayTemperature(location.current.apparentC,unit));
        addMetric('Humidity',`${Math.round(location.current.humidity)}%`);
        addMetric('Precipitation',`${Math.round(today.precipitationProbability||0)}% · ${Number(today.precipitation||0).toFixed(1)} mm`);
        addMetric('Wind',`${Math.round(location.current.wind)} km/h`);
        addMetric('UV',Number.isFinite(today.uv)?today.uv.toFixed(1):'—');
        const airItem=addMetric('Air quality',aqi.value===null?'Unavailable':`${aqi.label} · AQI ${aqi.value}`,`weather-aqi weather-aqi--${aqi.className}`);
        if(Number.isFinite(location.current.air?.pm25))airItem.title=`PM2.5: ${location.current.air.pm25.toFixed(1)} µg/m³`;
        addMetric('Sunrise',weatherClockLabel(today.sunrise));
        addMetric('Sunset',weatherClockLabel(today.sunset));
      }
      const weekly=document.createElement('div');
      weekly.className='weather-weekly';
      for(const [index,day] of (location.current?.forecast||[]).entries()){
        const forecast=document.createElement('article');
        forecast.className='weather-forecast-day';
        const dayName=document.createElement('strong');dayName.textContent=day.label||weatherDayLabel(day.date,index);
        const dayIcon=document.createElement('span');dayIcon.textContent=weatherCodeInfo(day.code)[1];dayIcon.setAttribute('aria-label',weatherCodeInfo(day.code)[0]);
        const high=document.createElement('b');high.textContent=displayTemperature(day.highC,unit).replace(/[FC]$/,'');
        const low=document.createElement('small');low.textContent=displayTemperature(day.lowC,unit).replace(/[FC]$/,'');
        const rain=document.createElement('em');rain.textContent=`${Math.round(day.precipitationProbability||0)}%`;
        rain.title=`${Number(day.precipitation||0).toFixed(1)} mm precipitation`;
        forecast.append(dayName,dayIcon,high,low,rain);
        weekly.appendChild(forecast);
      }
      card.append(head,temp,condition,metrics,weekly);
      segments.appendChild(card);
    }
    if(!locations.length){
      const empty=document.createElement('div');empty.className='weather-empty';empty.textContent='Add a place or use your location.';segments.appendChild(empty);
    }
    m.querySelectorAll('[data-weather-unit]').forEach(button=>button.classList.toggle('is-active',button.dataset.weatherUnit===unit));
    fitNewWeatherTile();
  };
  const refresh=async location=>{
    if(!Number.isFinite(location.lat)||!Number.isFinite(location.lon))return;
    location.loading=true;location.error='';render();
    try{location.current=await fetchCurrentConditions(location,controller.signal);setMessage(`Updated ${location.name}.`)}
    catch(error){if(error?.name==='AbortError')return;location.error='Weather is unavailable right now.';setMessage('Current weather could not be loaded.')}
    finally{location.loading=false;if(!disposed)render()}
  };
  const loadLocal=async({replace=true}={})=>{
    useLocation.disabled=true;setMessage('Finding your local weather…');
    let location=locations.find(item=>item.isLocal);
    if(!location){location=makeWeatherLocation({name:'My location',isLocal:true});if(replace)locations.unshift(location);else locations.push(location)}
    location.loading=true;location.error='';render();
    try{
      const coords=await requestLocalCoordinates();
      location.lat=coords.lat;location.lon=coords.lon;location.loading=false;
      await refresh(location);
      notifyBoardChanged('weather-local');
    }catch(error){
      location.loading=false;location.error=error?.code===1?'Location permission is needed.':'Your location could not be found.';
      render();setMessage('Use the city box if you prefer not to share location.');
    }finally{useLocation.disabled=false}
  };
  const addPlace=async query=>{
    if(locations.length>=4){setMessage('This tile can compare up to 4 places.');return}
    setMessage('Finding that place…');
    try{
      const result=await geocodeWeatherPlace(query,controller.signal);
      if(locations.some(item=>Math.abs(item.lat-result.lat)<.001&&Math.abs(item.lon-result.lon)<.001)){setMessage('That place is already on this tile.');return}
      const location=makeWeatherLocation(result);locations.push(location);input.value='';render();await refresh(location);notifyBoardChanged('weather-place');
    }catch(error){if(error?.name!=='AbortError')setMessage(error?.message==='not-found'?'No matching place was found.':'That place could not be loaded.')}
  };

  form.addEventListener('submit',event=>{event.preventDefault();const query=input.value.trim();if(query)addPlace(query)});
  useLocation.addEventListener('click',()=>loadLocal());
  m.querySelectorAll('[data-weather-unit]').forEach(button=>button.addEventListener('click',()=>{unit=button.dataset.weatherUnit;render();notifyBoardChanged('weather-unit')}));
  segments.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  m.querySelector('.weather-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.weather-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.weather-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  render();
  m._boardGetState=()=>({title:tileTitle.get(),unit,locations:locations.map(location=>location.isLocal?{name:location.name,isLocal:true}:{name:location.name,lat:location.lat,lon:location.lon,isLocal:false})});
  m._boardSetState=saved=>{
    restored=true;tileTitle.set(saved?.title);unit=saved?.unit==='c'?'c':'f';
    const savedLocations=Array.isArray(saved?.locations)?saved.locations.slice(0,4):[];
    locations=savedLocations.map(makeWeatherLocation);render();
    locations.forEach(location=>location.isLocal?loadLocal():refresh(location));
    if(!locations.length)loadLocal();
  };
  queueMicrotask(()=>{if(!restored)loadLocal()});
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();disposed=true;controller.abort()};
}

;
function setupChoiceWheel(m,{items}){
  const face=m.querySelector('.choicewheel-face');
  const options=m.querySelector('.choicewheel-options');
  const pointer=m.querySelector('.choicewheel-pointer');
  const selectionDisplay=m.querySelector('.choicewheel-selection-display');
  const selectionIcon=m.querySelector('.choicewheel-selection-icon');
  const selectionName=m.querySelector('.choicewheel-selection-name');
  const hint=m.querySelector('.choicewheel-hint');
  const sector=360/items.length;
  let selected=0;
  let resizeFrame=0;

  const syncWheelSize=()=>{
    resizeFrame=0;
    const style=getComputedStyle(m);
    const number=value=>Number.parseFloat(value)||0;
    const width=m.clientWidth-number(style.paddingLeft)-number(style.paddingRight);
    const reservedHeight=selectionDisplay.offsetHeight+hint.offsetHeight+(number(style.rowGap)||number(style.gap)||5)*2;
    const height=m.clientHeight-number(style.paddingTop)-number(style.paddingBottom)-reservedHeight;
    const size=Math.max(160,Math.min(560,width,height));
    m.style.setProperty('--choicewheel-size',`${Math.floor(size)}px`);
  };
  const scheduleWheelSize=()=>{
    if(resizeFrame)return;
    resizeFrame=requestAnimationFrame(syncWheelSize);
  };
  const wheelResizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(scheduleWheelSize):null;
  wheelResizeObserver?.observe(m);
  queueMicrotask(scheduleWheelSize);

  m.style.setProperty('--choicewheel-count',String(items.length));
  m.style.setProperty('--choicewheel-offset',`${-sector/2}deg`);
  m.style.setProperty('--choicewheel-colors',items.map((item,index)=>`${item.color} ${index*sector}deg ${(index+1)*sector}deg`).join(','));

  const renderSelection=(index,{angle=index*sector,notify=false}={})=>{
    selected=(Math.round(Number(index))%items.length+items.length)%items.length;
    pointer.style.setProperty('--pointer-angle',`${angle}deg`);
    pointer.setAttribute('aria-valuenow',String(selected));
    pointer.setAttribute('aria-valuetext',items[selected].name);
    options.querySelectorAll('.choicewheel-option').forEach((option,optionIndex)=>option.classList.toggle('is-active',optionIndex===selected));
    selectionIcon.textContent=items[selected].icon;
    selectionName.textContent=items[selected].name;
    if(notify)notifyBoardChanged(`${m.dataset.type}-selection`);
  };

  items.forEach((item,index)=>{
    const angle=index*sector*Math.PI/180;
    const button=document.createElement('button');
    button.type='button';
    button.className='choicewheel-option';
    button.style.left=`${50+Math.sin(angle)*35}%`;
    button.style.top=`${50-Math.cos(angle)*35}%`;
    button.style.setProperty('--choice-color',item.color);
    button.setAttribute('aria-label',`Point to ${item.name}`);
    const icon=document.createElement('span');icon.textContent=item.icon;icon.setAttribute('aria-hidden','true');
    const label=document.createElement('strong');label.textContent=item.name;
    button.append(icon,label);
    button.addEventListener('click',event=>{event.stopPropagation();renderSelection(index,{notify:true})});
    options.appendChild(button);
  });

  const indexFromPointer=event=>{
    const rect=face.getBoundingClientRect();
    const dx=event.clientX-(rect.left+rect.width/2);
    const dy=event.clientY-(rect.top+rect.height/2);
    const angle=(Math.atan2(dy,dx)*180/Math.PI+90+360)%360;
    return{angle,index:Math.round(angle/sector)%items.length};
  };
  face.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('.choicewheel-option'))return;
    event.preventDefault();event.stopPropagation();
    pointer.focus({preventScroll:true});
    const pointerId=event.pointerId;
    face.setPointerCapture?.(pointerId);
    m.classList.add('is-wheel-dragging');
    const move=moveEvent=>{
      if(moveEvent.pointerId!==pointerId)return;
      moveEvent.preventDefault();moveEvent.stopPropagation();
      const next=indexFromPointer(moveEvent);
      renderSelection(next.index,{angle:next.angle});
    };
    const end=endEvent=>{
      if(endEvent.pointerId!==pointerId)return;
      face.removeEventListener('pointermove',move);
      face.removeEventListener('pointerup',end);
      face.removeEventListener('pointercancel',end);
      m.classList.remove('is-wheel-dragging');
      renderSelection(selected,{notify:true});
    };
    move(event);
    face.addEventListener('pointermove',move);
    face.addEventListener('pointerup',end);
    face.addEventListener('pointercancel',end);
  });
  pointer.addEventListener('keydown',event=>{
    let next=null;
    if(event.key==='ArrowRight'||event.key==='ArrowDown')next=selected+1;
    if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=selected-1;
    if(event.key==='Home')next=0;
    if(event.key==='End')next=items.length-1;
    if(next===null)return;
    event.preventDefault();event.stopPropagation();
    renderSelection(next,{notify:true});
  });
  m.querySelector('.choicewheel-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.choicewheel-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.choicewheel-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  renderSelection(0);
  const prior=m._cleanup;
  m._cleanup=()=>{wheelResizeObserver?.disconnect();if(resizeFrame)cancelAnimationFrame(resizeFrame);prior?.()};
  return{
    getState:()=>({selected}),
    setState(saved){selected=clamp(Math.round(Number(saved?.selected)||0),0,items.length-1);renderSelection(selected)}
  };
}

;
function setupWeatherWheel(m){
  const wheel=setupChoiceWheel(m,{items:WEATHER_WHEEL_ITEMS});
  m._boardGetState=()=>wheel.getState();
  m._boardSetState=saved=>wheel.setState(saved);
}

;
function setupSeasonWheel(m){
  const wheel=setupChoiceWheel(m,{items:SEASON_WHEEL_ITEMS});
  m._boardGetState=()=>wheel.getState();
  m._boardSetState=saved=>wheel.setState(saved);
}

;
function setupTemperature(m){
  const tileTitle=bindEditableModuleTitle(m,'.temperature-title','Temperature');
  const value=m.querySelector('.temperature-value');
  const verticalValue=m.querySelector('.temperature-vertical-value');
  const horizontalValue=m.querySelector('.temperature-horizontal-value');
  const condition=m.querySelector('.temperature-condition');
  const verticalCondition=m.querySelector('.temperature-vertical-condition');
  const horizontalCondition=m.querySelector('.temperature-horizontal-condition');
  const icon=m.querySelector('.temperature-weather-icon');
  const form=m.querySelector('.temperature-place-form');
  const input=m.querySelector('.temperature-place-input');
  const useLocation=m.querySelector('.temperature-use-location');
  const message=m.querySelector('.temperature-message');
  const controller=new AbortController();
  let unit='f';
  let mode='number';
  let location=null;
  let current=null;
  let restored=false;
  let disposed=false;

  const render=()=>{
    m.dataset.temperatureMode=mode;
    const text=displayTemperature(current?.tempC,unit);
    value.textContent=text;verticalValue.textContent=text;horizontalValue.textContent=text;
    const info=weatherCodeInfo(current?.code);
    icon.textContent=current?info[1]:'○';
    const conditionText=current?`${location?.name||'Outside'} · ${info[0]}`:'Finding local temperature…';
    condition.textContent=conditionText;
    verticalCondition.textContent=conditionText;
    horizontalCondition.textContent=conditionText;
    const level=Number.isFinite(current?.tempC)?clamp((current.tempC+20)/70*100,4,96):4;
    m.style.setProperty('--temperature-level',`${level}%`);
    m.querySelectorAll('[data-temperature-unit]').forEach(button=>button.classList.toggle('is-active',button.dataset.temperatureUnit===unit));
    m.querySelectorAll('[data-temperature-mode-choice]').forEach(button=>button.classList.toggle('is-active',button.dataset.temperatureModeChoice===mode));
  };
  const load=async next=>{
    location=makeWeatherLocation(next);current=null;render();message.textContent=`Loading temperature for ${location.name}…`;
    try{current=await fetchCurrentConditions(location,controller.signal,{extended:false});message.textContent=`Current outdoor temperature for ${location.name}.`;notifyBoardChanged('temperature-place')}
    catch(error){if(error?.name!=='AbortError')message.textContent='Current temperature could not be loaded.'}
    finally{if(!disposed)render()}
  };
  const loadLocal=async()=>{
    useLocation.disabled=true;message.textContent='Finding your local temperature…';
    try{const coords=await requestLocalCoordinates();await load({name:'My location',isLocal:true,...coords})}
    catch(error){message.textContent=error?.code===1?'Location permission was not granted. Search for a city instead.':'Your location could not be found.'}
    finally{useLocation.disabled=false}
  };
  form.addEventListener('submit',async event=>{
    event.preventDefault();const query=input.value.trim();if(!query)return;
    message.textContent='Finding that place…';
    try{const result=await geocodeWeatherPlace(query,controller.signal);input.value='';await load(result)}
    catch(error){if(error?.name!=='AbortError')message.textContent=error?.message==='not-found'?'No matching place was found.':'That place could not be loaded.'}
  });
  useLocation.addEventListener('click',loadLocal);
  m.querySelectorAll('[data-temperature-unit]').forEach(button=>button.addEventListener('click',()=>{unit=button.dataset.temperatureUnit;render();notifyBoardChanged('temperature-unit')}));
  m.querySelectorAll('[data-temperature-mode-choice]').forEach(button=>button.addEventListener('click',()=>{mode=['number','vertical','horizontal'].includes(button.dataset.temperatureModeChoice)?button.dataset.temperatureModeChoice:'number';render();notifyBoardChanged('temperature-mode')}));
  m.querySelector('.temperature-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.temperature-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.temperature-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  render();
  m._boardGetState=()=>({title:tileTitle.get(),unit,mode,location:location?.isLocal?{name:location.name,isLocal:true}:location?{name:location.name,lat:location.lat,lon:location.lon,isLocal:false}:null});
  m._boardSetState=saved=>{
    restored=true;tileTitle.set(saved?.title);unit=saved?.unit==='c'?'c':'f';mode=['number','vertical','horizontal'].includes(saved?.mode)?saved.mode:'number';render();
    if(saved?.location?.isLocal)loadLocal();else if(saved?.location&&Number.isFinite(Number(saved.location.lat))&&Number.isFinite(Number(saved.location.lon)))load(saved.location);else loadLocal();
  };
  queueMicrotask(()=>{if(!restored)loadLocal()});
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();disposed=true;controller.abort()};
}

;
function setupWorldMap(m){
  const states=m.dataset.type==='usstates';
  const tileTitle=bindEditableModuleTitle(m,'.worldmap-title',states?'50 States':'Explore the World');
  const stage=m.querySelector('.worldmap-stage');
  const mapLayer=m.querySelector('.worldmap-map-layer');
  const countries=m.querySelector('.worldmap-countries');
  const legend=m.querySelector('.worldmap-legend');
  const kicker=m.querySelector('.worldmap-kicker');
  const name=m.querySelector('.worldmap-name');
  const hemisphere=m.querySelector('.worldmap-hemisphere');
  const fact=m.querySelector('.worldmap-fact');
  let selected='';
  let selectedCountry='';
  let zoom=1;
  let centerX=500;
  let centerY=260;
  let pendingCountry='';
  let suppressMapClickUntil=0;
  const controller=new AbortController();
  const continentViews={
    'north-america':{x:205,y:145,zoom:1.65},'south-america':{x:300,y:330,zoom:1.75},europe:{x:515,y:145,zoom:2.35},africa:{x:520,y:285,zoom:1.8},asia:{x:710,y:165,zoom:1.5},australia:{x:825,y:350,zoom:2.05},antarctica:{x:500,y:462,zoom:1.55}
  };
  const constrainCenter=()=>{
    const halfWidth=500/zoom;
    const halfHeight=260/zoom;
    centerX=clamp(centerX,halfWidth,1000-halfWidth);
    centerY=clamp(centerY,halfHeight,520-halfHeight);
  };
  const applyZoom=()=>{
    constrainCenter();
    mapLayer.setAttribute('transform',`translate(${500-centerX*zoom} ${260-centerY*zoom}) scale(${zoom})`);
  };
  const selectRegion=(id,{animate=true}={})=>{
    const region=WORLD_MAP_REGIONS.find(item=>item.id===id);
    if(!region)return;
    selected=region.id;
    selectedCountry='';
    countries.querySelectorAll('[data-country-id]').forEach(path=>path.classList.remove('is-selected'));
    legend.querySelectorAll('[data-map-legend]').forEach(button=>button.classList.toggle('is-active',button.dataset.mapLegend===selected));
    kicker.textContent='CONTINENT VIEW';
    name.textContent=region.name;
    hemisphere.textContent=region.hemisphere;
    fact.textContent=region.fact;
    const view=continentViews[id];
    if(view){centerX=view.x;centerY=view.y;zoom=view.zoom;applyZoom()}
    if(animate&&m.querySelector('.worldmap-info')?.animate)m.querySelector('.worldmap-info').animate([{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
    notifyBoardChanged('world-map-region');
  };
  const selectCountry=(id,countryName,{notify=true}={})=>{
    selectedCountry=String(id||'');
    selected='';
    legend.querySelectorAll('[data-map-legend]').forEach(button=>button.classList.remove('is-active'));
    countries.querySelectorAll('[data-country-id]').forEach(path=>path.classList.toggle('is-selected',path.dataset.countryId===selectedCountry));
    if(states)legend.querySelector('select').value=selectedCountry;
    kicker.textContent=states?'STATE':'COUNTRY';
    name.textContent=countryName||'Country';
    hemisphere.textContent=states?'United States of America':'Natural Earth country boundary';
    fact.textContent=states?'Scroll to zoom, drag to explore, or choose another state. Alaska and Hawaii appear as insets.':'';
    if(notify)notifyBoardChanged('world-map-country');
  };
  const project=point=>states?[point[0]*.8+110,point[1]*.8+16]:[(point[0]+180)/360*1000,(90-point[1])/180*480+20];
  const renderTopology=topology=>{
    const scale=topology.transform?.scale||[1,1];
    const translate=topology.transform?.translate||[0,0];
    const decoded=topology.arcs.map(arc=>{
      let x=0,y=0;
      return arc.map(delta=>{x+=delta[0];y+=delta[1];return[x*scale[0]+translate[0],y*scale[1]+translate[1]]});
    });
    const pointsForArc=reference=>{
      const points=decoded[reference<0?~reference:reference]||[];
      return reference<0?[...points].reverse():points;
    };
    const ringPoints=references=>references.flatMap((reference,index)=>{const points=pointsForArc(reference);return index?points.slice(1):points});
    const ringPath=references=>{
      const points=ringPoints(references);
      if(!points.length)return'';
      const projected=points.map(project);
      for(let index=1;index<projected.length;index++){
        while(projected[index][0]-projected[index-1][0]>500)projected[index][0]-=1000;
        while(projected[index-1][0]-projected[index][0]>500)projected[index][0]+=1000;
      }
      return(states?[0]:[-1000,0,1000]).map(offset=>projected.map((point,index)=>`${index?'L':'M'}${(point[0]+offset).toFixed(2)} ${point[1].toFixed(2)}`).join('')+'Z').join('');
    };
    const geometryPath=geometry=>{
      const polygons=geometry.type==='Polygon'?[geometry.arcs]:geometry.type==='MultiPolygon'?geometry.arcs:[];
      return polygons.map(polygon=>polygon.map(ringPath).join('')).join('');
    };
    const svgNs='http://www.w3.org/2000/svg';
    const fragment=document.createDocumentFragment();
    // US Census state codes grouped by Globe palette slot. Adjacent states
    // have different colors, independent of the order in the topology file.
    const stateColors=[
      [9,19,21,33,37,42,48],
      [15,17,23,44,45,46,50],
      [12,22,25,30,31,40],
      [20,24,28,32,35,38,39,53],
      [1,5,6,8,16,26,34,51],
      [4,10,13,18,27,29,36,56],
      [2,41,47,49,54,55]
    ];
    for(const geometry of (states?topology.objects?.states:topology.objects?.countries)?.geometries||[]){
      if(states&&(Number(geometry.id)===11||Number(geometry.id)>56))continue;
      const path=document.createElementNS(svgNs,'path');
      const countryName=geometry.properties?.name||'Country';
      path.setAttribute('d',geometryPath(geometry));
      path.dataset.countryId=String(geometry.id||countryName);
      path.dataset.countryName=countryName;
      if(states){
        const slot=stateColors.findIndex(group=>group.includes(Number(geometry.id)));
        if(slot>=0)path.style.setProperty('--country-color',`var(--geo-land-${slot})`);
      }
      path.setAttribute('tabindex','0');
      path.setAttribute('role','button');
      path.setAttribute('aria-label',countryName);
      path.addEventListener('click',()=>{if(performance.now()>=suppressMapClickUntil)selectCountry(path.dataset.countryId,countryName)});
      path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectCountry(path.dataset.countryId,countryName)}});
      fragment.appendChild(path);
    }
    countries.replaceChildren(fragment);
    if(states){const select=document.createElement('select');select.setAttribute('aria-label','Choose a state');select.innerHTML='<option value="">Choose a state…</option>';[...countries.children].sort((a,b)=>a.dataset.countryName.localeCompare(b.dataset.countryName)).forEach(path=>select.add(new Option(path.dataset.countryName,path.dataset.countryId)));select.onchange=()=>{const path=[...countries.children].find(p=>p.dataset.countryId===select.value);if(path)selectCountry(select.value,path.dataset.countryName)};legend.replaceChildren(select);}
    if(pendingCountry){
      const path=countries.querySelector(`[data-country-id="${CSS.escape(pendingCountry)}"]`);
      if(path)selectCountry(pendingCountry,path.dataset.countryName,{notify:false});
    }
  };
  (states?[]:WORLD_MAP_REGIONS).forEach(region=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.mapLegend=region.id;
    button.textContent=region.name;
    button.addEventListener('click',()=>selectRegion(region.id));
    legend.appendChild(button);
  });
  m.querySelectorAll('[data-map-zoom]').forEach(button=>button.addEventListener('click',()=>{
    const action=button.dataset.mapZoom;
    if(action==='reset'){zoom=1;centerX=500;centerY=260;selected='';legend.querySelectorAll('[data-map-legend]').forEach(item=>item.classList.remove('is-active'))}
    else zoom=clamp(zoom+(action==='in' ? .2 : -.2),1,3.2);
    applyZoom();
    notifyBoardChanged('world-map-zoom');
  }));
  stage?.addEventListener('wheel',event=>{
    if(event.ctrlKey)return;
    event.preventDefault();
    event.stopPropagation();
    const rect=stage.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const pointerX=clamp((event.clientX-rect.left)/rect.width*1000,0,1000);
    const pointerY=clamp((event.clientY-rect.top)/rect.height*520,0,520);
    const mapX=centerX+(pointerX-500)/zoom;
    const mapY=centerY+(pointerY-260)/zoom;
    const delta=event.deltaMode===1?event.deltaY*16:event.deltaMode===2?event.deltaY*rect.height:event.deltaY;
    const next=clamp(Math.round(zoom*Math.exp(-delta*.0017)*20)/20,1,3.2);
    if(Math.abs(next-zoom)<.001)return;
    centerX=clamp(mapX-(pointerX-500)/next,0,1000);
    centerY=clamp(mapY-(pointerY-260)/next,0,520);
    zoom=next;
    applyZoom();
    notifyBoardChanged('world-map-wheel-zoom');
  },{passive:false});
  stage?.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.stopPropagation();
    const rect=stage.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const pointerId=event.pointerId;
    const startX=event.clientX;
    const startY=event.clientY;
    const startCenterX=centerX;
    const startCenterY=centerY;
    let moved=false;
    const move=moveEvent=>{
      if(moveEvent.pointerId!==pointerId)return;
      const dx=moveEvent.clientX-startX;
      const dy=moveEvent.clientY-startY;
      if(!moved&&Math.hypot(dx,dy)<4)return;
      if(!moved){
        moved=true;
        stage.setPointerCapture?.(pointerId);
      }
      moveEvent.preventDefault();
      moveEvent.stopPropagation();
      m.classList.add('is-map-panning');
      centerX=startCenterX-dx/rect.width*1000/zoom;
      centerY=startCenterY-dy/rect.height*520/zoom;
      applyZoom();
    };
    const end=endEvent=>{
      if(endEvent.pointerId!==pointerId)return;
      stage.removeEventListener('pointermove',move);
      stage.removeEventListener('pointerup',end);
      stage.removeEventListener('pointercancel',end);
      m.classList.remove('is-map-panning');
      if(moved){
        suppressMapClickUntil=performance.now()+250;
        notifyBoardChanged('world-map-pan');
      }
    };
    stage.addEventListener('pointermove',move);
    stage.addEventListener('pointerup',end);
    stage.addEventListener('pointercancel',end);
  });
  m.querySelector('.worldmap-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.worldmap-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.worldmap-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  applyZoom();
  name.textContent=states?'Loading states…':'Loading world map…';
  fetch(states?'assets/us-states-albers-10m.json':'assets/world-countries-110m.json',{signal:controller.signal}).then(response=>{if(!response.ok)throw new Error('map-data');return response.json()}).then(topology=>{
    renderTopology(topology);
    if(!selected&&!pendingCountry&&states){
      name.textContent='50 States';
      hemisphere.textContent='United States of America';
      fact.textContent='Alaska and Hawaii are shown as insets.';
    }else if(!selected&&!pendingCountry)name.textContent='World Map';
  }).catch(error=>{if(error?.name!=='AbortError'){name.textContent='Map unavailable';fact.textContent='The geographic boundary file could not be loaded.'}});
  m._boardGetState=()=>({title:tileTitle.get(),selected,selectedCountry,zoom,centerX,centerY});
  m._boardSetState=state=>{
    tileTitle.set(state?.title);
    zoom=clamp(Number(state?.zoom)||1,1,3.2);
    centerX=Number.isFinite(Number(state?.centerX))?Number(state.centerX):500;
    centerY=Number.isFinite(Number(state?.centerY))?Number(state.centerY):260;
    pendingCountry=String(state?.selectedCountry||'');
    applyZoom();
    if(state?.selected)selectRegion(state.selected,{animate:false});
  };
  const prior=m._cleanup;
  m._cleanup=()=>{prior?.();controller.abort()};
}

;
function setupCompass(m){
  const tileTitle=bindEditableModuleTitle(m,'.compass-title','Compass Explorer');
  const svg=m.querySelector('.compass-face');
  const ticks=m.querySelector('.compass-ticks');
  const needle=m.querySelector('.compass-needle');
  const output=m.querySelector('.compass-heading');
  const partName=m.querySelector('.compass-part-name');
  const partCopy=m.querySelector('.compass-part-copy');
  let heading=0;
  let part='needle';
  const svgNs='http://www.w3.org/2000/svg';
  for(let degree=0;degree<360;degree+=5){
    const line=document.createElementNS(svgNs,'line');
    const major=degree%45===0;
    line.setAttribute('x1','210');line.setAttribute('x2','210');line.setAttribute('y1',major?'32':'36');line.setAttribute('y2',major?'50':'44');line.setAttribute('transform',`rotate(${degree} 210 210)`);line.classList.toggle('is-major',major);ticks.appendChild(line);
  }
  const directionFor=value=>['North','Northeast','East','Southeast','South','Southwest','West','Northwest'][Math.round(value/45)%8];
  const setHeading=(value,{notify=true}={})=>{
    heading=(Math.round(Number(value))%360+360)%360;
    needle.style.transform=`rotate(${heading}deg)`;
    output.textContent=`${heading}° · ${directionFor(heading)}`;
    if(notify)notifyBoardChanged('compass-heading');
  };
  const setPart=(next,{notify=true}={})=>{
    part=COMPASS_PARTS[next]?next:'needle';
    m.dataset.compassPart=part;
    partName.textContent=COMPASS_PARTS[part].name;
    partCopy.textContent=COMPASS_PARTS[part].copy;
    m.querySelectorAll('[data-compass-part]').forEach(button=>button.classList.toggle('is-active',button.dataset.compassPart===part));
    if(notify)notifyBoardChanged('compass-part');
  };
  m.querySelectorAll('[data-compass-part]').forEach(button=>button.addEventListener('click',()=>setPart(button.dataset.compassPart)));
  const pointerAngle=event=>{
    const rect=svg.getBoundingClientRect();
    const x=event.clientX-(rect.left+rect.width/2);
    const y=event.clientY-(rect.top+rect.height/2);
    return Math.atan2(x,-y)*180/Math.PI;
  };
  let spin=null;
  svg.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.preventDefault();
    event.stopPropagation();
    spin={pointerId:event.pointerId,lastAngle:pointerAngle(event)};
    svg.setPointerCapture?.(event.pointerId);
    svg.classList.add('is-spinning');
  });
  svg.addEventListener('pointermove',event=>{
    if(!spin||event.pointerId!==spin.pointerId)return;
    event.preventDefault();
    const angle=pointerAngle(event);
    let delta=angle-spin.lastAngle;
    if(delta>180)delta-=360;
    else if(delta<-180)delta+=360;
    spin.lastAngle=angle;
    setHeading(heading+delta);
  });
  const endSpin=event=>{
    if(!spin||event.pointerId!==spin.pointerId)return;
    try{svg.releasePointerCapture?.(event.pointerId)}catch{}
    spin=null;
    svg.classList.remove('is-spinning');
  };
  svg.addEventListener('pointerup',endSpin);
  svg.addEventListener('pointercancel',endSpin);
  svg.addEventListener('lostpointercapture',()=>{spin=null;svg.classList.remove('is-spinning')});
  svg.addEventListener('keydown',event=>{
    const step=event.shiftKey?15:5;
    if(event.key==='ArrowRight'||event.key==='ArrowUp'){event.preventDefault();setHeading(heading+step)}
    else if(event.key==='ArrowLeft'||event.key==='ArrowDown'){event.preventDefault();setHeading(heading-step)}
    else if(event.key==='Home'){event.preventDefault();setHeading(0)}
  });
  m.querySelector('.compass-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.compass-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.compass-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  setHeading(0,{notify:false});setPart('needle',{notify:false});
  m._boardGetState=()=>({title:tileTitle.get(),heading,part});
  m._boardSetState=state=>{tileTitle.set(state?.title);setHeading(state?.heading||0,{notify:false});setPart(state?.part||'needle',{notify:false})};
}

;
function setupShapes(m){
  const picker=m.querySelector('.shapes-picker');
  const path=m.querySelector('.shapes-path');
  const visual=m.querySelector('.shapes-visual');
  const title=m.querySelector('.shapes-title');
  const index=m.querySelector('.shapes-index');
  const name=m.querySelector('.shapes-name');
  const sides=m.querySelector('.shapes-sides');
  const vertices=m.querySelector('.shapes-vertices');
  const family=m.querySelector('.shapes-family');
  const fact=m.querySelector('.shapes-fact');
  const svgNs='http://www.w3.org/2000/svg';

  const setShape=(shapeId,{animate=true}={})=>{
    const shape=SHAPES_TILE_DATA.find(item=>item.id===shapeId)||SHAPES_TILE_DATA[0];
    m.dataset.shape=shape.id;
    path.setAttribute('d',shape.path);
    visual.setAttribute('aria-label',shape.name);
    title.textContent=shape.name;
    name.textContent=shape.name;
    index.textContent=`${SHAPES_TILE_DATA.indexOf(shape)+1} / ${SHAPES_TILE_DATA.length}`;
    sides.textContent=shape.sides;
    vertices.textContent=shape.vertices;
    family.textContent=shape.family;
    fact.textContent=shape.fact;
    picker.querySelectorAll('[data-shape-choice]').forEach(button=>{
      const active=button.dataset.shapeChoice===shape.id;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    if(animate&&visual.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)visual.animate([
      {opacity:.55,transform:'scale(.94) translateY(4px)'},
      {opacity:1,transform:'scale(1.015) translateY(0)',offset:.72},
      {opacity:1,transform:'scale(1) translateY(0)'}
    ],{duration:330,easing:'cubic-bezier(.2,.85,.25,1)'});
  };

  SHAPES_TILE_DATA.forEach(shape=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='shapes-choice';
    button.dataset.shapeChoice=shape.id;
    button.setAttribute('aria-label',`Show ${shape.name}`);
    const icon=document.createElementNS(svgNs,'svg');
    icon.setAttribute('viewBox','0 0 240 200');
    icon.setAttribute('aria-hidden','true');
    const iconPath=document.createElementNS(svgNs,'path');
    iconPath.setAttribute('d',shape.path);
    icon.appendChild(iconPath);
    const label=document.createElement('span');
    label.textContent=shape.name;
    button.append(icon,label);
    button.addEventListener('click',()=>setShape(shape.id));
    picker.appendChild(button);
  });

  m.querySelector('.shapes-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.shapes-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.shapes-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m.querySelector('.shapes-color').addEventListener('click',()=>cycleData(m,'shapeColor',['blue','green','amber','rose','purple','teal']));

  setShape(m.dataset.shape,{animate:false});
  m._boardGetState=()=>({shape:m.dataset.shape||'circle'});
  m._boardSetState=state=>setShape(state?.shape||m.dataset.shape,{animate:false});
}

;
function setupDate(m){
  const display=m.querySelector('.date-display');
  const weekday=m.querySelector('.date-weekday');
  const main=m.querySelector('.date-main');
  const year=m.querySelector('.date-year');
  const styleBtn=m.querySelector('.date-style');
  const layoutBtn=m.querySelector('.date-layout');
  const weekdayBtn=m.querySelector('.date-weekday-toggle');
  const yearBtn=m.querySelector('.date-year-toggle');

  TeacherTilesDisplayMenu.setup(m,{panel:m.querySelector('.date-options'),title:'Date Display',icon:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18"/>'});
  let fitFrame=0;

  const fit=()=>{
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(()=>{
      const availableWidth=Math.max(1,display.clientWidth);
      const availableHeight=Math.max(1,display.clientHeight);

      let lo=10,hi=700,best=10;
      for(let i=0;i<18;i++){
        const mid=(lo+hi)/2;
        m.style.setProperty('--date-size',`${mid}px`);
        const parts=[weekday,main,year].filter(el=>!el.hidden),horizontal=m.classList.contains('is-horizontal');
        const gap=parseFloat(getComputedStyle(display).gap)||0;
        const width=horizontal?parts.reduce((sum,el)=>sum+el.scrollWidth,0)+gap*(parts.length-1):Math.max(...parts.map(el=>el.scrollWidth));
        const height=horizontal?Math.max(...parts.map(el=>el.scrollHeight)):parts.reduce((sum,el)=>sum+el.scrollHeight,0)+gap*(parts.length-1);
        const fits=width<=availableWidth&&height<=availableHeight;
        if(fits){best=mid;lo=mid}else hi=mid;
      }
      m.style.setProperty('--date-size',`${Math.max(10,best*.97)}px`);
    });
  };

  const render=()=>{
    const d=new Date();
    const numeric=m.dataset.dateStyle==='numbers';
    const horizontal=m.dataset.dateLayout==='horizontal';
    const showWeekday=m.dataset.showWeekday!=='false';
    const showYear=m.dataset.showYear!=='false';

    m.classList.toggle('is-numeric',numeric);
    m.classList.toggle('is-horizontal',horizontal);

    weekday.hidden=!showWeekday;
    year.hidden=numeric||!showYear;

    const weekdayText=new Intl.DateTimeFormat([],{weekday:'long'}).format(d);
    const monthDayText=new Intl.DateTimeFormat([],{month:'long',day:'numeric'}).format(d);
    const numericText=new Intl.DateTimeFormat([],{month:'2-digit',day:'2-digit',year:'numeric'}).format(d);

    if(horizontal&&!numeric){
      weekday.textContent=showWeekday?`${weekdayText},`:'';
      main.textContent=showYear?`${monthDayText},`:monthDayText;
      year.textContent=String(d.getFullYear());
    }else{
      weekday.textContent=weekdayText.toUpperCase();
      main.textContent=numeric?numericText:monthDayText;
      year.textContent=String(d.getFullYear());
    }

    const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
    styleBtn.innerHTML=icon('M4 5h16M12 5v14M8 19h8')+'<span>'+(numeric?'Numbers':'Text')+'</span>';
    layoutBtn.innerHTML=icon(horizontal?'M4 5h6v14H4zM14 5h6v14h-6z':'M4 5h16v5H4zM4 14h16v5H4z')+'<span>'+(horizontal?'Horizontal':'Stacked')+'</span>';
    weekdayBtn.setAttribute('aria-pressed',String(showWeekday));
    yearBtn.setAttribute('aria-pressed',String(showYear));

    weekdayBtn.classList.toggle('is-active',showWeekday);
    yearBtn.classList.toggle('is-active',showYear);
    yearBtn.disabled=numeric;
    yearBtn.hidden=numeric;
    yearBtn.setAttribute('aria-disabled',String(numeric));

    fit();
  };

  styleBtn.addEventListener('click',()=>{
    m.dataset.dateStyle=m.dataset.dateStyle==='numbers'?'text':'numbers';
    render();
    notifyBoardChanged('date-options');
  });

  layoutBtn.addEventListener('click',()=>{
    m.dataset.dateLayout=m.dataset.dateLayout==='horizontal'?'stacked':'horizontal';
    render();
    notifyBoardChanged('date-options');
  });

  weekdayBtn.addEventListener('click',()=>{
    m.dataset.showWeekday=m.dataset.showWeekday==='false'?'true':'false';
    render();
    notifyBoardChanged('date-options');
  });

  yearBtn.addEventListener('click',()=>{
    if(m.dataset.dateStyle==='numbers')return;
    m.dataset.showYear=m.dataset.showYear==='false'?'true':'false';
    render();
    notifyBoardChanged('date-options');
  });

  m.querySelector('.date-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.date-font').addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
    fit();
  });
  m.querySelector('.date-text').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const observer=new ResizeObserver(fit);
  observer.observe(m);
  observer.observe(display);

  const id=setInterval(render,30*1000);
  render();

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    clearInterval(id);
    cancelAnimationFrame(fitFrame);
    observer.disconnect();
  };
}

;
function setupCalendar(m){
  const grid=m.querySelector('.calendar-grid');
  const monthLabel=m.querySelector('.calendar-month');
  const yearLabel=m.querySelector('.calendar-year');
  const prev=m.querySelector('.calendar-prev');
  const next=m.querySelector('.calendar-next');
  const monthButton=m.querySelector('.calendar-month-label');
  const todayButton=m.querySelector('.calendar-today');
  const addButton=m.querySelector('.calendar-add-event');

  const eventPopover=m.querySelector('.calendar-event-popover');
  const eventForm=m.querySelector('.calendar-event-form');
  const eventDate=m.querySelector('.calendar-event-date');
  const eventTitle=m.querySelector('.calendar-event-title');
  const eventType=m.querySelector('.calendar-event-type');
  const eventRecurring=m.querySelector('.calendar-event-recurring');
  const eventClose=m.querySelector('.calendar-event-close');

  const dayPopover=m.querySelector('.calendar-day-popover');
  const dayPopoverTitle=m.querySelector('.calendar-day-popover-title');
  const dayPopoverSubtitle=m.querySelector('.calendar-day-popover-subtitle');
  const dayEvents=m.querySelector('.calendar-day-events');
  const dayClose=m.querySelector('.calendar-day-popover-close');
  const dayAdd=m.querySelector('.calendar-day-add');

  const now=new Date();
  let viewYear=now.getFullYear();
  let viewMonth=now.getMonth();
  let selectedDate=calendarDateKey(now);
  let events=getStoredCalendarEvents();

  const allEventsForYear=year=>[...events,...usCalendarHolidays(year)];

  const eventMatchesDate=(event,dateKey)=>{
    if(event.recurring){
      return event.date.slice(5)===dateKey.slice(5);
    }
    return event.date===dateKey;
  };

  const eventsForDate=dateKey=>{
    const y=Number(dateKey.slice(0,4));
    return allEventsForYear(y).filter(event=>eventMatchesDate(event,dateKey));
  };

  const closeEventPopover=()=>eventPopover.hidden=true;
  const closeDayPopover=()=>dayPopover.hidden=true;

  const openEventPopover=(dateKey=selectedDate)=>{
    selectedDate=dateKey||selectedDate;
    eventDate.value=selectedDate;
    eventTitle.value='';
    eventType.value='event';
    eventRecurring.checked=false;
    eventPopover.hidden=false;
    closeDayPopover();
    requestAnimationFrame(()=>eventTitle.focus({preventScroll:true}));
  };

  const deleteEvent=id=>{
    events=events.filter(event=>event.id!==id);
    saveStoredCalendarEvents(events);
    render();
    openDayPopover(selectedDate);
  };

  const openDayPopover=dateKey=>{
    selectedDate=dateKey;
    const d=new Date(`${dateKey}T12:00:00`);
    dayPopoverTitle.textContent=new Intl.DateTimeFormat([],{weekday:'long',month:'long',day:'numeric'}).format(d);
    dayPopoverSubtitle.textContent=String(d.getFullYear());
    dayEvents.innerHTML='';

    const rows=eventsForDate(dateKey);
    if(!rows.length){
      const empty=document.createElement('div');
      empty.className='calendar-day-empty';
      empty.textContent='Nothing added yet.';
      dayEvents.appendChild(empty);
    }else{
      rows.forEach(event=>{
        const row=document.createElement('div');
        row.className=`calendar-day-event calendar-day-event--${event.type||'event'}`;

        const dot=document.createElement('span');
        dot.className='calendar-day-event-dot';

        const copy=document.createElement('div');
        copy.className='calendar-day-event-copy';
        const strong=document.createElement('strong');
        strong.textContent=event.title;
        const small=document.createElement('small');
        if(event.type==='birthday')small.textContent=event.recurring?'Birthday • repeats yearly':'Birthday';
        else if(event.type==='holiday')small.textContent='Holiday';
        else if(event.type==='reminder')small.textContent=event.recurring?'Reminder • repeats yearly':'Reminder';
        else small.textContent=event.recurring?'Event • repeats yearly':'Event';
        copy.append(strong,small);

        row.append(dot,copy);

        if(!event.builtIn){
          const remove=document.createElement('button');
          remove.type='button';
          remove.className='calendar-day-event-remove';
          remove.setAttribute('aria-label',`Delete ${event.title}`);
          remove.textContent='×';
          remove.addEventListener('click',e=>{
            e.stopPropagation();
            deleteEvent(event.id);
          });
          row.appendChild(remove);
        }

        dayEvents.appendChild(row);
      });
    }

    closeEventPopover();
    dayPopover.hidden=false;
  };

  const render=()=>{
    monthLabel.textContent=new Intl.DateTimeFormat([],{month:'long'}).format(new Date(viewYear,viewMonth,1));
    yearLabel.textContent=String(viewYear);
    grid.innerHTML='';

    const firstDay=new Date(viewYear,viewMonth,1).getDay();
    const daysInMonth=new Date(viewYear,viewMonth+1,0).getDate();
    const prevMonthDays=new Date(viewYear,viewMonth,0).getDate();
    const todayKey=calendarDateKey(new Date());

    for(let cellIndex=0;cellIndex<42;cellIndex++){
      let date;
      let outside=false;

      if(cellIndex<firstDay){
        date=new Date(viewYear,viewMonth-1,prevMonthDays-firstDay+cellIndex+1);
        outside=true;
      }else if(cellIndex>=firstDay+daysInMonth){
        date=new Date(viewYear,viewMonth+1,cellIndex-firstDay-daysInMonth+1);
        outside=true;
      }else{
        date=new Date(viewYear,viewMonth,cellIndex-firstDay+1);
      }

      const dateKey=calendarDateKey(date);
      const rows=eventsForDate(dateKey);
      const button=document.createElement('button');
      button.type='button';
      button.className='calendar-day';
      button.dataset.date=dateKey;
      button.setAttribute('role','gridcell');
      if(outside)button.classList.add('is-outside');
      if(dateKey===todayKey)button.classList.add('is-today');
      if(dateKey===selectedDate)button.classList.add('is-selected');

      const number=document.createElement('span');
      number.className='calendar-day-number';
      number.textContent=String(date.getDate());
      button.appendChild(number);

      if(rows.length){
        const dots=document.createElement('span');
        dots.className='calendar-day-dots';
        rows.slice(0,3).forEach(event=>{
          const dot=document.createElement('i');
          dot.className=`calendar-dot calendar-dot--${event.type||'event'}`;
          dots.appendChild(dot);
        });
        button.appendChild(dots);

        const firstLabel=document.createElement('span');
        firstLabel.className='calendar-day-label';
        firstLabel.textContent=rows[0].title;
        button.appendChild(firstLabel);
      }

      button.addEventListener('click',()=>{
        const target=new Date(`${dateKey}T12:00:00`);
        if(target.getMonth()!==viewMonth||target.getFullYear()!==viewYear){
          viewMonth=target.getMonth();
          viewYear=target.getFullYear();
        }
        selectedDate=dateKey;
        render();
        openDayPopover(dateKey);
      });

      grid.appendChild(button);
    }
  };

  prev.addEventListener('click',()=>{
    viewMonth--;
    if(viewMonth<0){viewMonth=11;viewYear--}
    closeDayPopover();
    closeEventPopover();
    render();
  });

  next.addEventListener('click',()=>{
    viewMonth++;
    if(viewMonth>11){viewMonth=0;viewYear++}
    closeDayPopover();
    closeEventPopover();
    render();
  });

  const goToday=()=>{
    const d=new Date();
    viewYear=d.getFullYear();
    viewMonth=d.getMonth();
    selectedDate=calendarDateKey(d);
    closeDayPopover();
    closeEventPopover();
    render();
  };

  todayButton.addEventListener('click',goToday);
  monthButton.addEventListener('click',goToday);
  addButton.addEventListener('click',()=>openEventPopover(selectedDate));
  dayAdd.addEventListener('click',()=>openEventPopover(selectedDate));
  eventClose.addEventListener('click',closeEventPopover);
  dayClose.addEventListener('click',closeDayPopover);

  eventPopover.addEventListener('pointerdown',e=>{
    if(e.target===eventPopover)closeEventPopover();
  });
  dayPopover.addEventListener('pointerdown',e=>{
    if(e.target===dayPopover)closeDayPopover();
  });

  eventForm.addEventListener('submit',e=>{
    e.preventDefault();
    const title=eventTitle.value.trim();
    const date=eventDate.value;
    if(!title||!date)return;

    events.push({
      id:`evt-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      date,
      title,
      type:eventType.value,
      recurring:eventRecurring.checked
    });
    saveStoredCalendarEvents(events);

    const d=new Date(`${date}T12:00:00`);
    viewYear=d.getFullYear();
    viewMonth=d.getMonth();
    selectedDate=date;
    closeEventPopover();
    render();
    openDayPopover(date);
  });

  m.querySelector('.calendar-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.calendar-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.calendar-text').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  render();
}

;
function setupProgressBarDrawers(m,{styles,colors,onStyle}){
 const color=m.querySelector('.progress-bar-color'),style=m.querySelector('.progress-bar-style'),controls=m.querySelector('.progress-bar-controls');
 const palette={blue:'#74b4f0',green:'#74c69d',amber:'#e9b44c',rose:'#ed8ba3',purple:'#ac8de3',aqua:'#65ccd1'};
 color.classList.remove('tile-appearance-original');color.removeAttribute('aria-hidden');color.tabIndex=0;
 color.innerHTML='<span class="progress-bar-color-dot"></span>';style.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M9 6v12M15 6v12"/></svg>';
 for(const [button,label]of [[style,'Bar Style'],[color,'Bar Color']]){button.hidden=false;button.classList.add('progress-bar-drawer-toggle');button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-expanded','false');controls.prepend(button);}
 const shelf=document.createElement('div');shelf.className='timer-shape-shelf progress-bar-choice-shelf';shelf.setAttribute('popover','manual');shelf.setAttribute('role','group');shelf.hidden=true;document.body.append(shelf);let anchor=null,frame=0;
 const close=()=>{cancelAnimationFrame(frame);if(shelf.matches(':popover-open'))shelf.hidePopover();shelf.hidden=true;[style,color].forEach(b=>b.setAttribute('aria-expanded','false'));m.classList.remove('has-bar-shelf-open');anchor=null;};
 const position=()=>{if(!m.isConnected)return close();const r=anchor.getBoundingClientRect();shelf.style.left=Math.max(8,Math.min(innerWidth-shelf.offsetWidth-8,r.left+r.width/2-shelf.offsetWidth/2))+'px';shelf.style.top=Math.max(8,Math.min(innerHeight-shelf.offsetHeight-8,r.top-shelf.offsetHeight-8))+'px';frame=requestAnimationFrame(position);};
 function open(button,isColor){if(anchor===button)return close();close();anchor=button;shelf.replaceChildren();shelf.setAttribute('aria-label',isColor?'Bar Color':'Bar Style');
  for(const item of isColor?colors.map(key=>({key,label:key[0].toUpperCase()+key.slice(1)})):styles){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',item.label);b.setAttribute('aria-pressed',String(m.dataset[isColor?'barColor':'barStyle']===item.key));const sample=document.createElement('span');sample.className=isColor?'bar-color-sample':'bar-style-sample';sample.dataset.style=item.key;sample.style.setProperty('--bar-sample-color',palette[isColor?item.key:m.dataset.barColor]||palette.blue);const label=document.createElement('span');label.textContent=item.label;b.append(sample,label);b.onclick=()=>{m.dataset[isColor?'barColor':'barStyle']=item.key;onStyle();notifyBoardChanged(isColor?'progress-bar-color':'progress-bar-style');close();button.focus({preventScroll:true});};shelf.append(b);}
  shelf.hidden=false;shelf.showPopover();button.setAttribute('aria-expanded','true');m.classList.add('has-bar-shelf-open');position();
 }
 style.onclick=()=>open(style,false);color.onclick=()=>open(color,true);
 const outside=e=>{if(!shelf.contains(e.target)&&!style.contains(e.target)&&!color.contains(e.target))close();};
 const escape=e=>{if(e.key==='Escape'&&anchor){const b=anchor;e.stopPropagation();close();b.focus({preventScroll:true});}};
 shelf.addEventListener('pointerdown',e=>e.stopPropagation());document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape,true);
 const cleanup=m._cleanup;m._cleanup=()=>{close();shelf.remove();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape,true);cleanup?.();};
}

;
function setupProgressBar(m,{onRender,onFinish}={}){
  const remaining=m.querySelector('.progress-bar-remaining');
  const endLabel=m.querySelector('.progress-bar-end-label');
  const track=m.querySelector('.progress-bar-track');
  const fill=m.querySelector('.progress-bar-fill');
  const endInput=m.querySelector('.progress-bar-end-time');
  const setEndButton=m.querySelector('.progress-bar-set-end');
  const resetButton=m.querySelector('.progress-bar-reset');
  const orientationButton=m.querySelector('.progress-bar-orientation');
  const styleButton=m.querySelector('.progress-bar-style');
  const iconStart=m.querySelector('.progress-bar-icon-start');
  const iconEnd=m.querySelector('.progress-bar-icon-end');
  const picker=m.querySelector('.progress-bar-picker');
  const pickerGrid=m.querySelector('.progress-bar-picker__grid');
  const pickerClose=m.querySelector('.progress-bar-picker__close');
  const customImageInput=m.querySelector('.progress-bar-custom-image-input');

  const colors=['blue','green','amber','rose','purple','aqua'];
  const styles=[
    {key:'glass',label:'Glass'},
    {key:'striped',label:'Striped'},
    {key:'segmented',label:'Segments'},
    {key:'soft',label:'Soft'}
  ];

  let initializedAt=Date.now();
  let targetAt=initializedAt+60*60*1000;
  let activeIconSlot=null;
  let interval=0;
  let orientationSelect;
  let completed=false;
  let running=false;

  const pad=n=>String(n).padStart(2,'0');
  const formatInputTime=date=>`${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const formatClock=date=>date.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});

  const formatRemaining=ms=>{
    const total=Math.max(0,Math.ceil(ms/1000));
    const hours=Math.floor(total/3600);
    const minutes=Math.floor((total%3600)/60);
    const seconds=total%60;
    return hours>0?`${hours}:${pad(minutes)}:${pad(seconds)}`:`${pad(minutes)}:${pad(seconds)}`;
  };

  const setSlotIcon=(slot,icon)=>{
    const image=slot.querySelector('img');
    image.src=icon.src;
    image.alt=icon.label;
    slot.dataset.iconSrc=icon.src;
    slot.classList.add('has-icon');
  };

  const clearSlotIcon=slot=>{
    const image=slot.querySelector('img');
    image.removeAttribute('src');
    image.alt='';
    delete slot.dataset.iconSrc;
    slot.classList.remove('has-icon');
  };

  const restoreSlotIcon=(slot,src)=>{
    const icon=resolveVisualScheduleIcon(src);
    if(icon)setSlotIcon(slot,icon);
    else if(typeof src==='string'&&src.startsWith('data:image/'))setSlotIcon(slot,{src,label:'Custom image'});
    else clearSlotIcon(slot);
  };

  const refreshPickerSelection=()=>{
    const current=activeIconSlot?.dataset.iconSrc||'';
    pickerGrid.querySelectorAll('.progress-bar-icon-option').forEach(button=>{
      button.classList.toggle('is-selected',button.dataset.iconSrc===current);
    });
  };

  const openPicker=slot=>{
    activeIconSlot=slot;
    refreshPickerSelection();
    picker.hidden=false;
    requestAnimationFrame(()=>pickerClose.focus({preventScroll:true}));
  };

  const closePicker=()=>{
    picker.hidden=true;
    activeIconSlot=null;
  };

  const uploadOption=document.createElement('button');
  uploadOption.type='button';
  uploadOption.className='progress-bar-icon-option progress-bar-icon-option--upload';
  uploadOption.innerHTML='<span class="custom-image-upload-mark" aria-hidden="true">+</span><span>Upload yours</span>';
  uploadOption.setAttribute('aria-label','Upload a custom progress bar image');
  uploadOption.addEventListener('click',()=>customImageInput?.click());
  pickerGrid.appendChild(uploadOption);

  customImageInput?.addEventListener('change',async()=>{
    const file=customImageInput.files?.[0];
    if(!file||!activeIconSlot)return;
    const data=await fileToBoardImageData(file,{maxSide:420,maxLength:70000,quality:.72,minSide:160});
    if(data){setSlotIcon(activeIconSlot,{src:data,label:file.name||'Custom image'});notifyBoardChanged('progress-bar-image')}
    customImageInput.value='';
    closePicker();
  });

  VISUAL_SCHEDULE_ICONS.forEach(icon=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='progress-bar-icon-option';
    button.dataset.iconSrc=icon.src;
    button.setAttribute('aria-label',`Use ${icon.label} image`);

    const image=document.createElement('img');
    image.src=icon.src;
    image.alt='';
    image.draggable=false;

    const caption=document.createElement('span');
    caption.textContent=icon.label;

    button.append(image,caption);
    button.addEventListener('click',()=>{
      if(activeIconSlot){
        setSlotIcon(activeIconSlot,icon);
        notifyBoardChanged('progress-bar-image');
      }
      closePicker();
    });
    pickerGrid.appendChild(button);
  });

  const render=()=>{
    const now=Date.now();
    const duration=Math.max(1,targetAt-initializedAt);
    const elapsed=completed?duration:(running?Math.max(0,now-initializedAt):0);
    const progress=clamp(elapsed/duration,0,1);

    const vertical=m.dataset.orientation==='vertical';
    const trackLength=vertical?track.clientHeight:track.clientWidth;
    const trueLength=Math.max(0,trackLength*progress);
    const visibleLength=progress>0&&progress<1?Math.max(6,trueLength):trueLength;

    if(vertical){
      fill.style.width='';
      fill.style.height=`${Math.min(trackLength,visibleLength)}px`;
    }else{
      fill.style.height='';
      fill.style.width=`${Math.min(trackLength,visibleLength)}px`;
    }

    m.style.setProperty('--progress',`${(progress*100).toFixed(4)}%`);
    remaining.textContent=formatRemaining(completed?0:(running?targetAt-now:duration));
    endLabel.textContent=`until ${formatClock(new Date(targetAt))}`;

    const isComplete=progress>=1;
    m.classList.toggle('is-complete',isComplete);
    if(isComplete&&!completed){
      completed=true;
      running=false;
      celebrateTimerFinish(m);
      onFinish?.();
    }
    onRender?.({progress,running,completed});
  };

  const targetFromInput=()=>{
    if(!endInput.value)return;
    const [hour,minute]=endInput.value.split(':').map(Number);
    if(!Number.isFinite(hour)||!Number.isFinite(minute))return;

    const now=new Date();
    const target=new Date(now);
    target.setHours(hour,minute,0,0);
    if(target.getTime()<=now.getTime())target.setDate(target.getDate()+1);
    return target.getTime();
  };

  const syncTimeFromInput=()=>{
    const nextTarget=targetFromInput();
    if(!nextTarget)return;
    if(!running)initializedAt=Date.now();
    targetAt=nextTarget;
    completed=false;
    m.classList.remove('is-complete');
    render();
    notifyBoardChanged('progress-bar-time');
  };

  const start=()=>{
    const nextTarget=targetFromInput();
    if(!nextTarget)return;
    initializedAt=Date.now();
    targetAt=nextTarget;
    completed=false;
    running=true;
    m.classList.remove('is-complete');
    render();
    notifyBoardChanged('progress-bar-start');
  };

  const reset=()=>{
    const nextTarget=targetFromInput();
    initializedAt=Date.now();
    if(nextTarget)targetAt=nextTarget;
    completed=false;
    running=false;
    m.classList.remove('is-complete');
    render();
    notifyBoardChanged('progress-bar-reset');
  };

  const setOrientation=orientation=>{
    const vertical=orientation==='vertical';
    m.dataset.orientation=orientation;
    if(orientationSelect)orientationSelect.value=orientation;
    orientationButton.textContent=vertical?'↕':'↔';
    orientationButton.title=vertical?'Switch to horizontal':'Switch to vertical';

    const centerX=m.offsetLeft+m.offsetWidth/2;
    const centerY=m.offsetTop+m.offsetHeight/2;

    if(vertical){
      m.style.width='250px';
      m.style.height='700px';
    }else{
      m.style.width='760px';
      m.style.height='190px';
    }

    const w=m.offsetWidth,h=m.offsetHeight;
    m.style.left=`${clamp(centerX-w/2,0,BOARD_WIDTH-w)}px`;
    m.style.top=`${clamp(centerY-h/2,0,BOARD_HEIGHT-h)}px`;
    render();
    updateWorkspaceEmptyState();
  };

  const cycleStyle=()=>{
    const current=m.dataset.barStyle||'glass';
    const index=styles.findIndex(option=>option.key===current);
    const next=styles[(index+1)%styles.length];
    m.dataset.barStyle=next.key;
    styleButton.textContent=next.label;
  };

  const syncVisualControls=()=>{
    const vertical=m.dataset.orientation==='vertical';
    orientationButton.textContent=vertical?'↕':'↔';
    orientationButton.title=vertical?'Switch to horizontal':'Switch to vertical';
    const style=styles.find(option=>option.key===m.dataset.barStyle)||styles[0];
    m.dataset.barStyle=style.key;
    styleButton.dataset.selectedStyle=style.key;

    if(orientationSelect)orientationSelect.value=vertical?'vertical':'horizontal';
  };

  m.querySelector('.progress-bar-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.progress-bar-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.progress-bar-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));


  setEndButton.addEventListener('click',start);
  resetButton.addEventListener('click',reset);
  endInput.addEventListener('input',syncTimeFromInput);
  endInput.addEventListener('keydown',e=>{
    if(e.key==='Enter'){
      e.preventDefault();
      syncTimeFromInput();
      endInput.blur();
    }
  });

  orientationButton.addEventListener('click',()=>{
    setOrientation(m.dataset.orientation==='vertical'?'horizontal':'vertical');
  });


  iconStart.addEventListener('click',()=>openPicker(iconStart));
  iconEnd.addEventListener('click',()=>openPicker(iconEnd));
  pickerClose.addEventListener('click',closePicker);
  picker.addEventListener('pointerdown',e=>{
    if(e.target===picker)closePicker();
  });
  picker.addEventListener('wheel',e=>{
    e.preventDefault();
    e.stopPropagation();
    pickerGrid.scrollTop+=e.deltaY;
  },{passive:false});

  // The same floating settings and appearance drawers used by the other board tiles.
  const settings=m.querySelector('.tile-settings-panel')||createStandardTileSettingsPanel(m,m.dataset.type);
  const addSelect=(label,options)=>{const row=document.createElement('label');row.className='tile-setting progress-bar-setting';const caption=document.createElement('span');caption.textContent=label;const select=document.createElement('select');select.setAttribute('aria-label',label);for(const [value,text] of options){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}row.append(caption,select);settings.append(row);return select;};

  if(m.dataset.type!=='cookafeast'){
    orientationSelect=addSelect('Orientation',[['horizontal','Horizontal'],['vertical','Vertical']]);
    orientationSelect.addEventListener('change',()=>{setOrientation(orientationSelect.value);notifyBoardChanged('progress-bar-orientation');});
  }
  orientationButton.hidden=true;
  setupProgressBarDrawers(m,{styles,colors,onStyle:()=>syncVisualControls()});
  setEndButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z"/></svg><span>Start</span>';
  resetButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9a8 8 0 1 1 0 6M4 3v6h6"/></svg><span>Reset</span>';
  const hover=document.createElement('div');hover.className='progress-bar-hover';const inner=document.createElement('div');inner.className='progress-bar-hover-inner';m.querySelector('.progress-bar-controls').before(hover);inner.append(m.querySelector('.progress-bar-controls'));hover.append(inner);

  const defaultEnd=new Date(Date.now()+30*60*1000);
  endInput.value=formatInputTime(defaultEnd);
  syncTimeFromInput();
  syncVisualControls();

  interval=window.setInterval(render,200);
  render();

  m._boardGetState=()=>({
    title:m.querySelector(".progress-bar-title")?.value||"",
    initializedAt,
    targetAt,
    completed,
    running,
    orientation:m.dataset.orientation||'horizontal',
    barStyle:m.dataset.barStyle||'glass',
    startIconSrc:iconStart.dataset.iconSrc||'',
    endIconSrc:iconEnd.dataset.iconSrc||''
  });
  m._boardSetState=state=>{
    if(!state)return;
    if(typeof state.title==="string")m.querySelector(".progress-bar-title").value=state.title;
    initializedAt=Number(state.initializedAt)||Date.now();
    targetAt=Number(state.targetAt)||Date.now()+30*60*1000;
    completed=Boolean(state.completed);
    running=state.running===undefined?!completed:Boolean(state.running);
    if(state.orientation==='vertical'||state.orientation==='horizontal')m.dataset.orientation=state.orientation;
    if(styles.some(option=>option.key===state.barStyle))m.dataset.barStyle=state.barStyle;
    syncVisualControls();
    restoreSlotIcon(iconStart,state.startIconSrc||state.startIcon||'');
    restoreSlotIcon(iconEnd,state.endIconSrc||state.endIcon||'');
    endInput.value=formatInputTime(new Date(targetAt));
    render();
  };

  const priorDeactivate=m._deactivate,priorReactivate=m._reactivate;
  m._deactivate=()=>{running=false;window.clearInterval(interval);interval=null;priorDeactivate?.()};
  m._reactivate=()=>{priorReactivate?.();if(!interval)interval=window.setInterval(render,200);render()};
  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    window.clearInterval(interval);
  };
}

;
function setupVisualSchedule(m){
  const settings=document.createElement('div');settings.className='tile-settings-wrap';settings.innerHTML='<button type="button" class="custom-icon tile-settings-toggle" aria-label="Visual Schedule settings" aria-expanded="false">⚙</button><div class="tile-settings-panel" hidden><strong>Visual Schedule settings</strong></div>';
  const dock=m.querySelector('.visual-schedule-scale-dock');settings.querySelector('.tile-settings-panel').append(dock);m.querySelector('.visual-schedule-customization').append(settings);
  m.querySelector('.visual-schedule-row-size-input').value='44';

  const timesRow=document.createElement('div');timesRow.className='tile-settings-switch-row';
  timesRow.innerHTML='<span>Show Times</span><button type="button" class="tile-settings-switch visual-schedule-times-toggle" role="switch" aria-label="Show Times"><i aria-hidden="true"></i></button>';
  settings.querySelector('.tile-settings-panel').append(timesRow);
  const timesToggle=timesRow.querySelector('button');
  const syncTimes=()=>timesToggle.setAttribute('aria-checked',String(m.dataset.scheduleTimesHidden!=='true'));
  syncTimes();
  timesToggle.addEventListener('click',()=>{
    const hide=m.dataset.scheduleTimesHidden!=='true';
    if(hide)m.dataset.scheduleTimedWidth=String(m.offsetWidth);
    else if(Number(m.dataset.scheduleTimedWidth)>0)m.style.width=m.dataset.scheduleTimedWidth+'px';
    m.dataset.scheduleTimesHidden=String(hide);syncTimes();autoSize();notifyBoardChanged('visual-schedule-times');
  });
  setupClassroomTileControls(m);
  const list=m.querySelector('.visual-schedule-list');
  const add=m.querySelector('.visual-schedule-add');
  add.textContent='+';
  const reset=m.querySelector('.visual-schedule-reset');
  const count=m.querySelector('.visual-schedule-count');
  const rowSizeInput=m.querySelector('.visual-schedule-row-size-input');
  const rowSizeOutput=m.querySelector('.visual-schedule-row-size-output');
  const rowSizeSync=m.querySelector('.visual-schedule-row-size-sync');
  const picker=m.querySelector('.visual-schedule-picker');
  const pickerGrid=m.querySelector('.visual-schedule-picker__grid');
  const pickerClose=m.querySelector('.visual-schedule-picker__close');
  const customImageInput=m.querySelector('.visual-schedule-custom-image-input');
  let activeSegment=null;
  let autoSizeFrame=0;
  let addExpanded=false;

  m.querySelector('.visual-schedule-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.visual-schedule-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.visual-schedule-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const updateSummary=()=>{
    const rows=[...list.querySelectorAll('.visual-schedule-segment')];
    const complete=rows.filter(row=>row.classList.contains('is-complete')).length;
    count.textContent=`${rows.length} ${rows.length===1?'activity':'activities'}${complete?` · ${complete} done`:''}`;
    reset.disabled=!complete;
  };

  const autoSize=()=>{
    cancelAnimationFrame(autoSizeFrame);
    autoSizeFrame=requestAnimationFrame(()=>{
      updateSummary();
      if(m.dataset.scheduleTimesHidden==='true'){
        const context=document.createElement('canvas').getContext('2d');
        const textWidth=input=>{if(!input)return 0;const css=getComputedStyle(input);context.font=css.font;return context.measureText(input.value||input.placeholder||'').width+8};
        const padding=element=>{const css=getComputedStyle(element);return (parseFloat(css.paddingLeft)||0)+(parseFloat(css.paddingRight)||0)+(parseFloat(css.borderLeftWidth)||0)+(parseFloat(css.borderRightWidth)||0)};
        let contentWidth=0;
        list.querySelectorAll('.visual-schedule-segment').forEach(row=>{
          const css=getComputedStyle(row);
          contentWidth=Math.max(contentWidth,row.querySelector('.visual-schedule-image').offsetWidth+textWidth(row.querySelector('.visual-schedule-segment-title'))+row.querySelector('.visual-schedule-segment-actions').offsetWidth+2*(parseFloat(css.columnGap)||0)+padding(row));
        });
        const header=m.querySelector('.visual-schedule-header');
        if(header&&getComputedStyle(header).display!=='none')contentWidth=Math.max(contentWidth,textWidth(m.querySelector('.visual-schedule-title')));
        const minWidth=parseFloat(getComputedStyle(m).minWidth)||240;
        const maxWidth=Math.max(minWidth,Math.min(720,(innerWidth-48)/boardCamera.scale));
        m.style.width=clamp(Math.ceil(contentWidth+padding(m)+padding(list)+4),minWidth,maxWidth)+'px';
      }
      const top=m.offsetTop;
      m.classList.add('is-measuring-rest');
      m.style.height='auto';
      const desired=Math.ceil(m.scrollHeight);
      m.classList.remove('is-measuring-rest');
      const minHeight=parseFloat(getComputedStyle(m).minHeight)||160;
      const viewportHeight=Math.max(minHeight,(innerHeight-96)/boardCamera.scale);
      const maxHeight=Math.max(minHeight,Math.min(720,viewportHeight,BOARD_HEIGHT-top));
      m.style.height=`${clamp(desired,minHeight,maxHeight)}px`;
    });
  };

  const expandAddFooter=()=>{
    if(addExpanded)return;
    addExpanded=true;
    m.classList.add('is-add-expanded');
  };
  const collapseAddFooter=()=>{
    if(!addExpanded)return;
    addExpanded=false;
    m.classList.remove('is-add-expanded');
  };
  const onPointerEnter=()=>expandAddFooter();
  const onPointerLeave=()=>{if(!m.classList.contains('is-resizing'))collapseAddFooter()};
  const onFocusIn=()=>expandAddFooter();
  const onFocusOut=()=>requestAnimationFrame(()=>{
    if(!m.matches(':hover')&&!m.contains(document.activeElement))collapseAddFooter();
  });
  m._afterModuleResize=()=>{
    if(addExpanded&&!m.matches(':hover'))collapseAddFooter();
  };
  m.addEventListener('pointerenter',onPointerEnter);
  m.addEventListener('pointerleave',onPointerLeave);
  m.addEventListener('focusin',onFocusIn);
  m.addEventListener('focusout',onFocusOut);

  const closePicker=()=>{
    picker.hidden=true;
    activeSegment=null;
  };

  const refreshPickerSelection=()=>{
    const current=activeSegment?.dataset.iconSrc||'';
    pickerGrid.querySelectorAll('.visual-schedule-icon-option').forEach(button=>{
      button.classList.toggle('is-selected',button.dataset.iconSrc===current);
    });
  };

  const uploadOption=document.createElement('button');
  uploadOption.type='button';
  uploadOption.className='visual-schedule-icon-option visual-schedule-icon-option--upload';
  uploadOption.innerHTML='<span class="custom-image-upload-mark" aria-hidden="true">+</span><span>Upload yours</span>';
  uploadOption.setAttribute('aria-label','Upload a custom visual schedule image');
  uploadOption.addEventListener('click',()=>customImageInput?.click());
  pickerGrid.appendChild(uploadOption);

  customImageInput?.addEventListener('change',async()=>{
    const file=customImageInput.files?.[0];
    if(!file||!activeSegment)return;
    const data=await fileToBoardImageData(file,{maxSide:420,maxLength:70000,quality:.72,minSide:160});
    if(data){
      const targetImage=activeSegment.querySelector('.visual-schedule-image img');
      targetImage.src=data;
      targetImage.alt=file.name||'Custom image';
      activeSegment.dataset.iconSrc=data;
      notifyBoardChanged('visual-schedule-image');
    }
    customImageInput.value='';
    closePicker();
  });

  VISUAL_SCHEDULE_ICONS.forEach(icon=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='visual-schedule-icon-option';
    button.dataset.iconSrc=icon.src;
    button.setAttribute('aria-label',`Use ${icon.label} image`);
    const image=document.createElement('img');
    image.src=icon.src;
    image.alt='';
    image.draggable=false;
    const caption=document.createElement('span');
    caption.textContent=icon.label;
    button.append(image,caption);
    button.addEventListener('click',()=>{
      if(!activeSegment)return;
      const targetImage=activeSegment.querySelector('.visual-schedule-image img');
      targetImage.src=icon.src;
      targetImage.alt=icon.label;
      activeSegment.dataset.iconSrc=icon.src;
      notifyBoardChanged('visual-schedule-image');
      closePicker();
    });
    pickerGrid.appendChild(button);
  });

  const openPicker=segment=>{
    activeSegment=segment;
    refreshPickerSelection();
    picker.hidden=false;
    requestAnimationFrame(()=>pickerClose.focus({preventScroll:true}));
  };

  pickerClose.addEventListener('click',closePicker);
  picker.addEventListener('pointerdown',e=>{
    if(e.target===picker)closePicker();
  });
  picker.addEventListener('wheel',e=>{
    e.stopPropagation();
  },{passive:true});
  list.addEventListener('wheel',event=>{
    if(list.scrollHeight<=list.clientHeight+1)return;
    const wheelDelta=event.deltaY||event.deltaX;
    if(!wheelDelta)return;
    event.preventDefault();
    event.stopPropagation();
    const delta=event.deltaMode===1?wheelDelta*16:event.deltaMode===2?wheelDelta*list.clientHeight:wheelDelta;
    list.scrollTop+=delta;
  },{passive:false});

  const setSegmentSize=(row,value)=>{
    const size=clamp(Math.round(Number(value)||44),44,220);
    row.dataset.segmentSize=String(size);
    row.style.setProperty('--visual-segment-size',`${size}px`);
  };
  const syncRowSizeControl=()=>{
    const sizes=[...list.querySelectorAll('.visual-schedule-segment')].map(row=>Number(row.dataset.segmentSize)||44);
    const unique=[...new Set(sizes)];
    const representative=unique.length===1?unique[0]:Math.round((sizes.reduce((sum,size)=>sum+size,0)/(sizes.length||1))/4)*4||44;
    rowSizeInput.value=String(clamp(representative,44,220));
    rowSizeOutput.value=unique.length>1?'Mixed':`${representative} px`;
    rowSizeOutput.textContent=rowSizeOutput.value;
    rowSizeSync.hidden=unique.length<=1;
  };

  const addSegment=(data={},focus=false)=>{
    const segmentCount=list.querySelectorAll('.visual-schedule-segment').length;
    const fallbackIcon=VISUAL_SCHEDULE_ICONS[data.iconIndex??(segmentCount%VISUAL_SCHEDULE_ICONS.length)]||VISUAL_SCHEDULE_ICONS[0];
    const icon=resolveVisualScheduleIcon(data.iconSrc)||(typeof data.iconSrc==='string'&&data.iconSrc.startsWith('data:image/')?{src:data.iconSrc,label:'Custom image'}:fallbackIcon);
    const row=document.createElement('div');
    row.className='visual-schedule-segment';
    row.dataset.iconSrc=icon.src;
    row.innerHTML=`
      <button class="visual-schedule-image" type="button" aria-label="Change segment image" title="Change image">
        <img src="${icon.src}" alt="${icon.label}" draggable="false">
      </button>
      <div class="visual-schedule-segment-copy"><input class="visual-schedule-segment-title" type="text" aria-label="Activity title" data-text-edit-mode="double"><span class="visual-schedule-divider" aria-hidden="true"></span><input class="visual-schedule-segment-time" type="text" aria-label="Activity time" data-text-edit-mode="double"></div>
      <div class="visual-schedule-segment-actions">
        <button class="visual-schedule-complete" type="button" aria-pressed="false" aria-label="Mark segment complete"><span aria-hidden="true">✓</span></button>
        <button class="visual-schedule-remove" type="button" aria-label="Remove segment" title="Remove segment">×</button>
      </div>
      <button class="visual-schedule-resize" type="button" aria-label="Resize this schedule segment" title="Drag to resize segment"></button>
    `;
    setSegmentSize(row,data.size??(Number(rowSizeInput.value)||44));
    const title=row.querySelector('.visual-schedule-segment-title');
    const time=row.querySelector('.visual-schedule-segment-time');
    title.value=data.title??'New Activity';
    time.value=data.time??'';
    const fitCopy=()=>{title.style.width=Math.max(4,title.value.length+.5)+'ch';time.style.width=Math.max(5,time.value.length+.5)+'ch'};
    title.addEventListener('input',()=>{fitCopy();if(m.dataset.scheduleTimesHidden==='true')autoSize()});time.addEventListener('input',fitCopy);fitCopy();
    row.classList.toggle('is-complete',Boolean(data.complete));
    const completeButton=row.querySelector('.visual-schedule-complete');
    const syncCompleteButton=()=>{
      const complete=row.classList.contains('is-complete');
      completeButton.setAttribute('aria-pressed',String(complete));
      completeButton.setAttribute('aria-label',complete?'Mark segment incomplete':'Mark segment complete');
      completeButton.title=complete?'Mark segment incomplete':'Mark segment complete';
    };
    row._syncCompleteButton=syncCompleteButton;
    syncCompleteButton();

    completeButton.addEventListener('click',()=>{
      row.classList.toggle('is-complete');
      syncCompleteButton();
      updateSummary();
      notifyBoardChanged('visual-schedule-complete');
    });
    title.addEventListener('change',()=>notifyBoardChanged('visual-schedule-text'));
    time.addEventListener('change',()=>notifyBoardChanged('visual-schedule-text'));
    row.querySelector('.visual-schedule-image').addEventListener('click',()=>openPicker(row));
    row.querySelector('.visual-schedule-remove').addEventListener('click',()=>{
      if(activeSegment===row)closePicker();
      row.remove();
      syncRowSizeControl();
      autoSize();
      notifyBoardChanged('visual-schedule-remove');
    });
    const resizeHandle=row.querySelector('.visual-schedule-resize');
    resizeHandle.addEventListener('keydown',event=>{
      if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
      event.preventDefault();
      setSegmentSize(row,(Number(row.dataset.segmentSize)||44)+(event.key==='ArrowDown'?8:-8));
      syncRowSizeControl();
      autoSize();
      notifyBoardChanged('visual-schedule-resize');
    });
    resizeHandle.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();
      event.stopPropagation();
      const startY=event.clientY;
      const startSize=Number(row.dataset.segmentSize)||44;
      resizeHandle.setPointerCapture(event.pointerId);

      const move=moveEvent=>{
        moveEvent.preventDefault();
        moveEvent.stopPropagation();
        setSegmentSize(row,startSize+(moveEvent.clientY-startY)/boardCamera.scale);
        syncRowSizeControl();
      };
      const finish=finishEvent=>{
        finishEvent.stopPropagation();
        resizeHandle.removeEventListener('pointermove',move);
        resizeHandle.removeEventListener('pointerup',finish);
        resizeHandle.removeEventListener('pointercancel',finish);
        autoSize();
        notifyBoardChanged('visual-schedule-resize');
      };

      resizeHandle.addEventListener('pointermove',move);
      resizeHandle.addEventListener('pointerup',finish);
      resizeHandle.addEventListener('pointercancel',finish);
    });

    list.insertBefore(row,add);
    syncRowSizeControl();
    autoSize();
    if(focus)requestAnimationFrame(()=>{title.focus();title.select()});
  };

  add.addEventListener('click',()=>{
    addSegment({},true);
    notifyBoardChanged('visual-schedule-add');
  });
  const setAllSegmentSizes=value=>{
    const rows=[...list.querySelectorAll('.visual-schedule-segment')];
    if(!rows.length)return;
    rows.forEach(row=>setSegmentSize(row,value));
    syncRowSizeControl();
  };
  rowSizeInput.addEventListener('input',()=>setAllSegmentSizes(Number(rowSizeInput.value)||44));
  rowSizeInput.addEventListener('change',()=>{
    autoSize();
    notifyBoardChanged('visual-schedule-resize-all');
  });
  rowSizeSync.addEventListener('click',()=>{
    setAllSegmentSizes(Number(rowSizeInput.value)||44);
    autoSize();
    notifyBoardChanged('visual-schedule-resize-all');
  });
  reset.addEventListener('click',()=>{
    const completed=[...list.querySelectorAll('.visual-schedule-segment.is-complete')];
    if(!completed.length)return;
    completed.forEach(row=>{
      row.classList.remove('is-complete');
      row._syncCompleteButton?.();
    });
    updateSummary();
    notifyBoardChanged('visual-schedule-reset');
  });

  addSegment({title:'Arrival',time:'8:00 AM',iconIndex:7});
  addSegment({title:'Morning Work',time:'8:15 AM',iconIndex:6});
  addSegment({title:'Reading',time:'9:00 AM',iconIndex:2});

  m._boardGetState=()=>({segments:[...list.querySelectorAll('.visual-schedule-segment')].map(row=>({
    title:row.querySelector('.visual-schedule-segment-title')?.value||'',
    time:row.querySelector('.visual-schedule-segment-time')?.value||'',
    iconSrc:row.dataset.iconSrc||row.querySelector('.visual-schedule-image img')?.getAttribute('src')||'',
    complete:row.classList.contains('is-complete'),
    size:Number(row.dataset.segmentSize)||44
  }))});
  m._boardSetState=state=>{
    syncTimes();
    closePicker();
    list.querySelectorAll('.visual-schedule-segment').forEach(row=>row.remove());
    const segments=Array.isArray(state?.segments)?state.segments:[];
    segments.forEach(segment=>addSegment(segment,false));
    syncRowSizeControl();
    autoSize();
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    cancelAnimationFrame(autoSizeFrame);
    m.removeEventListener('pointerenter',onPointerEnter);
    m.removeEventListener('pointerleave',onPointerLeave);
    m.removeEventListener('focusin',onFocusIn);
    m.removeEventListener('focusout',onFocusOut);
    delete m._afterModuleResize;
  };

  autoSize();
  requestAnimationFrame(()=>{if(m.matches(':hover'))expandAddFooter()});
}

;
function setupLessonPlannerTile(m){
  const body=m.querySelector('.lesson-plan-tile__body');
  const title=m.querySelector('.lesson-plan-tile__title');
  const range=m.querySelector('.lesson-plan-tile__range');
  const plannerSelect=m.querySelector('.lesson-plan-tile__planner');
  const viewButtons=[...m.querySelectorAll('[data-lesson-plan-tile-view]')];
  const colorMap={sun:['#f3bd3d','#563b00'],sky:['#5ca7e8','#0c355a'],mint:['#61bf9a','#0b4433'],coral:['#ee7b68','#5b1e18'],grape:['#a883dc','#352050'],rose:['#dc79a6','#561b36'],ocean:['#397db9','#f4fbff'],slate:['#718096','#fff']};
  let mode=m.dataset.plannerTileView==='week'?'week':'day';
  let plannerId=String(m.dataset.plannerTilePlanner||'');
  const atNoon=date=>{const next=new Date(date);next.setHours(12,0,0,0);return next};
  const addDays=(date,amount)=>{const next=atNoon(date);next.setDate(next.getDate()+amount);return next};
  const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const startOfWeek=date=>addDays(date,date.getDay()===0?-6:1-date.getDay());
  const timeLabel=value=>{const [hours,minutes]=String(value||'00:00').split(':').map(Number);return `${hours%12||12}:${String(minutes||0).padStart(2,'0')} ${hours<12?'AM':'PM'}`};
  const getPlanners=()=>{
    const api=window.TeacherTilesLessonPlanner?.getPlanners?.();
    if(Array.isArray(api))return api;
    try{const value=JSON.parse(localStorage.getItem('teachertiles-lesson-planners-v2')||'[]');return Array.isArray(value)?value:[]}catch{return[]}
  };
  const syncPlannerPicker=()=>{
    const planners=getPlanners();
    const locked=window.TeacherTilesLessonPlanner?.isLocked?.(plannerId);
    const valid=planners.some(planner=>planner.id===plannerId);
    if(!locked&&!valid)plannerId=planners[0]?.id||'';
    plannerSelect.replaceChildren();
    if(locked)plannerSelect.add(new Option('Locked planner',plannerId));
    if(!locked&&!planners.length){const option=new Option('No planners yet','');plannerSelect.append(option);plannerSelect.disabled=true;plannerId=''}
    else{
      plannerSelect.disabled=false;
      planners.forEach(planner=>plannerSelect.add(new Option(String(planner.name||'Untitled Planner'),String(planner.id||''))));
      plannerSelect.value=plannerId;
    }
    if(plannerId)m.dataset.plannerTilePlanner=plannerId;else delete m.dataset.plannerTilePlanner;
    return planners;
  };
  const getBlocks=()=>{
    const apiBlocks=window.TeacherTilesLessonPlanner?.getBlocks?.(plannerId);
    if(Array.isArray(apiBlocks))return apiBlocks;
    const planner=getPlanners().find(item=>item.id===plannerId);
    return Array.isArray(planner?.blocks)?planner.blocks:[];
  };
  const renderEmpty=message=>{
    const empty=document.createElement('div');empty.className='lesson-plan-tile__empty';empty.innerHTML='<span aria-hidden="true">✎</span><strong>No plans yet</strong><small></small>';empty.querySelector('small').textContent=message;body.append(empty);
  };
  const makeBlock=block=>{
    const [color,ink]=colorMap[block.color]||colorMap.sun;
    const card=document.createElement('article');card.className='lesson-plan-tile__block';card.style.setProperty('--lesson-color',color);card.style.setProperty('--lesson-ink',ink);
    const time=document.createElement('span');time.className='lesson-plan-tile__time';time.textContent=`${timeLabel(block.start)}–${timeLabel(block.end)}`;
    const label=document.createElement('strong');label.textContent=String(block.label||'Untitled lesson');
    card.append(time,label);
    if(block.description){const description=document.createElement('p');description.textContent=String(block.description);card.append(description)}
    return card;
  };
  const render=()=>{
    const planners=syncPlannerPicker();
    const today=atNoon(new Date());
    // Group only visible dates. A full school year may have thousands of blocks.
    const first=mode==='day'?today:startOfWeek(today);
    const byDay=new Map();
    for(let i=0;i<(mode==='day'?1:7);i++)byDay.set(dateKey(addDays(first,i)),[]);
    for(const block of getBlocks())byDay.get(block?.date)?.push(block);
    for(const plans of byDay.values())plans.sort((a,b)=>String(a.start).localeCompare(String(b.start)));
    const plannerName=planners.find(planner=>planner.id===plannerId)?.name||'';
    body.replaceChildren();m.dataset.plannerTileView=mode;
    viewButtons.forEach(button=>{const active=button.dataset.lessonPlanTileView===mode;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active))});
    if(window.TeacherTilesLessonPlanner?.isLocked?.(plannerId)){
      title.textContent='Planner Locked';range.textContent='';
      renderEmpty('Choose your planners in Profile & Tools or upgrade to Premium.');
      return;
    }
    if(mode==='day'){
      const plans=byDay.get(dateKey(today));
      title.textContent='Today’s Plans';range.textContent=`${new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(today)}${plannerName?` · ${plannerName}`:''}`;
      if(!plans.length)renderEmpty(plannerName?'Open this planner to plan today.':'Create a planner to get started.');else plans.forEach(plan=>body.append(makeBlock(plan)));
      return;
    }
    const last=addDays(first,6);title.textContent='This Week’s Plans';
    range.textContent=`${new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(first)}–${new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(last)}${plannerName?` · ${plannerName}`:''}`;
    let count=0;
    for(let index=0;index<7;index++){
      const date=addDays(first,index);const plans=byDay.get(dateKey(date));if(!plans.length)continue;count+=plans.length;
      const group=document.createElement('section');group.className='lesson-plan-tile__day-group';
      const heading=document.createElement('header');heading.innerHTML='<strong></strong><span></span>';heading.querySelector('strong').textContent=new Intl.DateTimeFormat(undefined,{weekday:'long'}).format(date);heading.querySelector('span').textContent=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(date);
      group.append(heading);plans.forEach(plan=>group.append(makeBlock(plan)));body.append(group);
    }
    if(!count)renderEmpty(plannerName?'Open this planner to build this week.':'Create a planner to get started.');
  };
  plannerSelect.addEventListener('change',()=>{plannerId=plannerSelect.value;render();notifyBoardChanged('lesson-planner-tile-planner')});
  viewButtons.forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.lessonPlanTileView==='week'?'week':'day';render();notifyBoardChanged('lesson-planner-tile-view')}));
  m.querySelector('.lesson-plan-tile__edit').addEventListener('click',()=>{if(window.TeacherTilesLessonPlanner?.open)window.TeacherTilesLessonPlanner.open(plannerId);else document.getElementById('profile-lesson-planner-button')?.click()});
  m.querySelector('.lesson-plan-tile__bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.lesson-plan-tile__font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.lesson-plan-tile__text').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const handleChange=()=>render();window.addEventListener('teachertiles:lessonplannerchange',handleChange);
  m._refreshLessonPlans=render;
  const dateTimer=setInterval(render,60000);
  m._boardGetState=()=>({mode,plannerId});m._boardSetState=state=>{mode=state?.mode==='week'?'week':'day';plannerId=String(state?.plannerId||m.dataset.plannerTilePlanner||'');render()};
  const prior=m._cleanup;m._cleanup=()=>{prior?.();clearInterval(dateTimer);window.removeEventListener('teachertiles:lessonplannerchange',handleChange);delete m._refreshLessonPlans};
  render();
}

;
function setupTableMaker(m){
  const EDITOR_WIDTH=248;
  const EDITOR_HEIGHT=120;
  const COMPACT_WIDTH=520;
  const COMPACT_HEIGHT=450;
  const chart=m.querySelector('.table-maker-chart');
  const legend=m.querySelector('.table-maker-legend');
  const empty=m.querySelector('.table-maker-empty');
  const editor=m.querySelector('.table-maker-editor');
  const dataRows=m.querySelector('.table-maker-data-rows');
  const dataToggle=m.querySelector('.table-maker-data-toggle');
  const dataCount=dataToggle.querySelector('b');
  const addRowButton=m.querySelector('.table-maker-add-row');
  const totalNode=m.querySelector('.table-maker-summary strong');
  const status=m.querySelector('.table-maker-status');
  const typeButtons=[...m.querySelectorAll('[data-chart-type]')];
  let chartType='bar';
  let editorOpen=true;
  let expandedWidth=null;
  let expandedHeight=null;
  let resizeTimer=0;
  let rows=[
    {label:'Reading',value:18,color:TABLE_MAKER_COLORS[0]},
    {label:'Math',value:24,color:TABLE_MAKER_COLORS[1]},
    {label:'Science',value:14,color:TABLE_MAKER_COLORS[2]},
    {label:'Writing',value:20,color:TABLE_MAKER_COLORS[3]}
  ];

  const normalizeRows=value=>(Array.isArray(value)?value:[]).slice(0,12).map((row,index)=>({
    label:String(row?.label||`Category ${index+1}`).slice(0,28),
    value:Math.max(0,Math.min(999999,Number(row?.value)||0)),
    color:/^#[0-9a-f]{6}$/i.test(String(row?.color||''))?String(row.color):TABLE_MAKER_COLORS[index%TABLE_MAKER_COLORS.length]
  }));
  const displayLabel=value=>String(value||'Untitled').trim().slice(0,12)||'Untitled';
  const animateEditorSize=(targetWidth,targetHeight)=>{
    if(m.dataset.presentationEmbedded==='true')return;
    const width=Math.max(COMPACT_WIDTH,Math.round(Number(targetWidth)||m.offsetWidth));
    const height=Math.max(COMPACT_HEIGHT,Math.round(Number(targetHeight)||m.offsetHeight));
    if(Math.abs(m.offsetWidth-width)<1&&Math.abs(m.offsetHeight-height)<1)return;
    m.classList.remove('is-editor-resizing');
    void m.offsetWidth;
    m.classList.add('is-editor-resizing');
    m.style.width=`${width}px`;
    m.style.height=`${height}px`;
    m.style.left=`${clamp(m.offsetLeft,0,Math.max(0,BOARD_WIDTH-width))}px`;
    m.style.top=`${clamp(m.offsetTop,0,Math.max(0,BOARD_HEIGHT-height))}px`;
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(()=>m.classList.remove('is-editor-resizing'),260);
  };
  const setEditorOpen=(open,{resize=false}={})=>{
    const next=Boolean(open);
    if(resize){
      const current=m.offsetWidth;
      const currentHeight=m.offsetHeight;
      if(next){
        const target=Math.max(Number(expandedWidth)||0,current);
        const targetHeight=Math.max(Number(expandedHeight)||0,currentHeight);
        expandedWidth=target;
        expandedHeight=targetHeight;
        animateEditorSize(target,targetHeight);
      }else{
        expandedWidth=current;
        expandedHeight=currentHeight;
        animateEditorSize(Math.max(COMPACT_WIDTH,current-EDITOR_WIDTH),Math.max(COMPACT_HEIGHT,currentHeight-EDITOR_HEIGHT));
      }
    }
    editorOpen=next;
    m.dataset.editorOpen=String(editorOpen);
    editor.hidden=!editorOpen;
    dataToggle.classList.toggle('is-active',editorOpen);
    dataToggle.setAttribute('aria-expanded',String(editorOpen));
    dataToggle.querySelector('span').textContent=editorOpen?'Hide Data':'Edit Data';
  };
  const addAxis=(maxValue,{left=54,right=22,top=22,bottom=53,width=600,height=340}={})=>{
    const plotWidth=width-left-right,plotHeight=height-top-bottom;
    for(let tick=0;tick<=4;tick++){
      const ratio=tick/4,y=top+plotHeight-(plotHeight*ratio);
      chart.appendChild(makeChartSvgNode('line',{x1:left,y1:y,x2:width-right,y2:y,class:'table-maker-grid-line'}));
      chart.appendChild(makeChartSvgNode('text',{x:left-10,y:y+4,'text-anchor':'end',class:'table-maker-axis-label'},Math.round(maxValue*ratio*100)/100));
    }
    chart.appendChild(makeChartSvgNode('line',{x1:left,y1:top,x2:left,y2:height-bottom,class:'table-maker-axis-line'}));
    chart.appendChild(makeChartSvgNode('line',{x1:left,y1:height-bottom,x2:width-right,y2:height-bottom,class:'table-maker-axis-line'}));
    return{left,right,top,bottom,width,height,plotWidth,plotHeight};
  };
  const renderLegend=activeRows=>{
    legend.replaceChildren();
    activeRows.forEach(row=>{
      const item=document.createElement('span');
      item.innerHTML='<i></i><b></b>';
      item.querySelector('i').style.background=row.color;
      item.querySelector('b').textContent=row.label||'Untitled';
      legend.appendChild(item);
    });
  };
  const renderChart=()=>{
    chart.replaceChildren();
    const activeRows=rows.filter(row=>row.value>0);
    const total=rows.reduce((sum,row)=>sum+row.value,0);
    totalNode.textContent=Number.isInteger(total)?total.toLocaleString():total.toLocaleString(undefined,{maximumFractionDigits:2});
    dataCount.textContent=String(rows.length);
    status.textContent=`${rows.length} ${rows.length===1?'category':'categories'} · ${chartType==='donut'?'donut':chartType} chart`;
    empty.hidden=activeRows.length>0;
    chart.hidden=activeRows.length===0;
    renderLegend(activeRows);
    if(!activeRows.length)return;
    chart.setAttribute('aria-label',`${chartType} chart with ${activeRows.length} categories and total ${total}`);
    if(chartType==='bar'||chartType==='line'){
      const maxValue=chartNiceMaximum(Math.max(...activeRows.map(row=>row.value)));
      const frame=addAxis(maxValue);
      if(chartType==='bar'){
        const slot=frame.plotWidth/activeRows.length;
        const barWidth=Math.min(76,Math.max(16,slot*.62));
        activeRows.forEach((row,index)=>{
          const height=Math.max(2,(row.value/maxValue)*frame.plotHeight);
          const x=frame.left+slot*index+(slot-barWidth)/2,y=frame.top+frame.plotHeight-height;
          const group=makeChartSvgNode('g',{class:'table-maker-bar-group'});
          group.style.setProperty('--chart-delay',`${index*45}ms`);
          const rect=makeChartSvgNode('rect',{x,y,width:barWidth,height,rx:Math.min(9,barWidth/4),fill:row.color,class:'table-maker-bar'});
          const value=makeChartSvgNode('text',{x:x+barWidth/2,y:y-8,'text-anchor':'middle',class:'table-maker-value-label'},Number(row.value).toLocaleString());
          const label=makeChartSvgNode('text',{x:x+barWidth/2,y:frame.height-28,'text-anchor':'middle',class:'table-maker-x-label'},displayLabel(row.label));
          group.append(rect,value,label);chart.appendChild(group);
        });
      }else{
        const slot=activeRows.length===1?0:frame.plotWidth/(activeRows.length-1);
        const points=activeRows.map((row,index)=>({row,x:activeRows.length===1?frame.left+frame.plotWidth/2:frame.left+slot*index,y:frame.top+frame.plotHeight-(row.value/maxValue)*frame.plotHeight}));
        const linePath=points.map((point,index)=>`${index?'L':'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');
        const areaPath=`M${points[0].x} ${frame.height-frame.bottom} ${points.map(point=>`L${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ')} L${points.at(-1).x} ${frame.height-frame.bottom} Z`;
        const area=makeChartSvgNode('path',{d:areaPath,fill:points[0].row.color,class:'table-maker-line-area'});
        const line=makeChartSvgNode('path',{d:linePath,fill:'none',stroke:points[0].row.color,class:'table-maker-line'});
        chart.append(area,line);
        points.forEach((point,index)=>{
          const dot=makeChartSvgNode('circle',{cx:point.x,cy:point.y,r:6,fill:point.row.color,class:'table-maker-point'});dot.style.setProperty('--chart-delay',`${index*55}ms`);
          chart.append(dot,makeChartSvgNode('text',{x:point.x,y:point.y-12,'text-anchor':'middle',class:'table-maker-value-label'},Number(point.row.value).toLocaleString()),makeChartSvgNode('text',{x:point.x,y:frame.height-28,'text-anchor':'middle',class:'table-maker-x-label'},displayLabel(point.row.label)));
        });
      }
      return;
    }
    const cx=300,cy=165,r=124;
    let angle=-Math.PI/2;
    activeRows.forEach((row,index)=>{
      const share=row.value/total;
      const next=angle+share*Math.PI*2;
      if(chartType==='donut'){
        const inner=75;
        if(share>.9999){
          const circle=makeChartSvgNode('circle',{cx,cy,r,fill:row.color,class:'table-maker-donut-segment'});
          circle.style.setProperty('--chart-delay',`${index*55}ms`);chart.appendChild(circle);
        }else{
          const outerStartX=cx+r*Math.cos(angle),outerStartY=cy+r*Math.sin(angle),outerEndX=cx+r*Math.cos(next),outerEndY=cy+r*Math.sin(next);
          const innerStartX=cx+inner*Math.cos(angle),innerStartY=cy+inner*Math.sin(angle),innerEndX=cx+inner*Math.cos(next),innerEndY=cy+inner*Math.sin(next);
          const path=makeChartSvgNode('path',{d:`M${outerStartX} ${outerStartY} A${r} ${r} 0 ${share>.5?1:0} 1 ${outerEndX} ${outerEndY} L${innerEndX} ${innerEndY} A${inner} ${inner} 0 ${share>.5?1:0} 0 ${innerStartX} ${innerStartY} Z`,fill:row.color,class:'table-maker-donut-segment'});
          path.style.setProperty('--chart-delay',`${index*55}ms`);chart.appendChild(path);
        }
      }else if(share>.9999){
        chart.appendChild(makeChartSvgNode('circle',{cx,cy,r,fill:row.color,class:'table-maker-pie-slice'}));
      }else{
        const startX=cx+r*Math.cos(angle),startY=cy+r*Math.sin(angle),endX=cx+r*Math.cos(next),endY=cy+r*Math.sin(next);
        const path=makeChartSvgNode('path',{d:`M${cx} ${cy} L${startX} ${startY} A${r} ${r} 0 ${share>.5?1:0} 1 ${endX} ${endY} Z`,fill:row.color,class:'table-maker-pie-slice'});
        path.style.setProperty('--chart-delay',`${index*55}ms`);chart.appendChild(path);
      }
      angle=next;
    });
    if(chartType==='donut'){
      chart.append(makeChartSvgNode('circle',{cx,cy,r:76,class:'table-maker-donut-hole'}),makeChartSvgNode('text',{x:cx,y:cy-3,'text-anchor':'middle',class:'table-maker-donut-total'},Number(total).toLocaleString()),makeChartSvgNode('text',{x:cx,y:cy+22,'text-anchor':'middle',class:'table-maker-donut-caption'},'TOTAL'));
    }
  };
  const renderEditor=()=>{
    dataRows.replaceChildren();
    rows.forEach((row,index)=>{
      const item=document.createElement('div');item.className='table-maker-data-row';
      const color=document.createElement('input');color.type='color';color.value=row.color;color.setAttribute('aria-label',`Color for ${row.label}`);
      const label=document.createElement('input');label.type='text';label.maxLength=28;label.value=row.label;label.placeholder=`Category ${index+1}`;label.setAttribute('aria-label',`Label for row ${index+1}`);
      const value=document.createElement('input');value.type='number';value.min='0';value.max='999999';value.step='any';value.value=String(row.value);value.setAttribute('aria-label',`Value for ${row.label}`);
      const remove=document.createElement('button');remove.type='button';remove.className='table-maker-remove-row';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${row.label}`);
      color.addEventListener('input',()=>{row.color=color.value;renderChart();(m._presentationChanged||notifyBoardChanged)('table-maker-color')});
      label.addEventListener('input',()=>{row.label=label.value.slice(0,28);renderChart()});
      value.addEventListener('input',()=>{row.value=Math.max(0,Math.min(999999,Number(value.value)||0));renderChart()});
      remove.addEventListener('click',()=>{rows.splice(index,1);renderEditor();renderChart();(m._presentationChanged||notifyBoardChanged)('table-maker-remove-row')});
      item.append(color,label,value,remove);dataRows.appendChild(item);
    });
    addRowButton.disabled=rows.length>=12;
    addRowButton.textContent=rows.length>=12?'12 row limit':'+ Add Data Row';
  };
  typeButtons.forEach(button=>button.addEventListener('click',()=>{
    chartType=['bar','line','pie','donut'].includes(button.dataset.chartType)?button.dataset.chartType:'bar';
    m.dataset.chartType=chartType;typeButtons.forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active))});renderChart();(m._presentationChanged||notifyBoardChanged)('table-maker-type');
  }));
  dataToggle.addEventListener('click',()=>{setEditorOpen(!editorOpen,{resize:true});(m._presentationChanged||notifyBoardChanged)('table-maker-editor')});
  m.querySelector('.table-maker-editor-close').addEventListener('click',()=>{setEditorOpen(false,{resize:true});(m._presentationChanged||notifyBoardChanged)('table-maker-editor')});
  dataRows.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  addRowButton.addEventListener('click',()=>{
    if(rows.length>=12)return;
    rows.push({label:`Category ${rows.length+1}`,value:10,color:TABLE_MAKER_COLORS[rows.length%TABLE_MAKER_COLORS.length]});renderEditor();renderChart();(m._presentationChanged||notifyBoardChanged)('table-maker-add-row');
    requestAnimationFrame(()=>{const field=dataRows.lastElementChild?.querySelector('input[type="text"]');if(field){enterModuleTextEdit(field);field.select()}});
  });
  m.querySelector('.table-maker-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.table-maker-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.table-maker-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m._boardGetState=()=>({chartType,editorOpen,expandedWidth:Math.round(Number(expandedWidth)||m.offsetWidth),expandedHeight:Math.round(Number(expandedHeight)||m.offsetHeight),rows:rows.map(row=>({...row}))});
  m._boardSetState=state=>{
    rows=normalizeRows(state?.rows);if(!rows.length&&Array.isArray(state?.rows))rows=[];
    chartType=['bar','line','pie','donut'].includes(state?.chartType)?state.chartType:'bar';
    expandedWidth=Number.isFinite(Number(state?.expandedWidth))?Math.max(COMPACT_WIDTH,Number(state.expandedWidth)):null;
    expandedHeight=Number.isFinite(Number(state?.expandedHeight))?Math.max(COMPACT_HEIGHT,Number(state.expandedHeight)):null;
    editorOpen=state?.editorOpen!==false;typeButtons.forEach(button=>{const active=button.dataset.chartType===chartType;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active))});m.dataset.chartType=chartType;setEditorOpen(editorOpen);renderEditor();renderChart();
    if(!editorOpen&&(!expandedWidth||!expandedHeight))requestAnimationFrame(()=>{if(!editorOpen&&m.isConnected){expandedWidth=expandedWidth||m.offsetWidth;expandedHeight=expandedHeight||m.offsetHeight;animateEditorSize(Math.max(COMPACT_WIDTH,expandedWidth-EDITOR_WIDTH),Math.max(COMPACT_HEIGHT,expandedHeight-EDITOR_HEIGHT))}});
  };
  const previousCleanup=m._cleanup;
  m._cleanup=()=>{clearTimeout(resizeTimer);previousCleanup?.()};
  expandedWidth=m.offsetWidth;expandedHeight=m.offsetHeight;typeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.chartType===chartType)));setEditorOpen(true);renderEditor();renderChart();
}

;
function setupTallyChart(m){
  const list=m.querySelector('.tally-chart-rows');
  const empty=m.querySelector('.tally-chart-empty');
  const totalNode=m.querySelector('.tally-chart-total strong');
  const sortButton=m.querySelector('.tally-chart-sort');
  const addButton=m.querySelector('.tally-chart-add');
  const resetButton=m.querySelector('.tally-chart-reset');
  const viewButtons=[...m.querySelectorAll('[data-tally-view]')];
  let view='tallies',sort='added';
  let rows=[
    {label:'Option A',count:3,color:TABLE_MAKER_COLORS[0]},
    {label:'Option B',count:5,color:TABLE_MAKER_COLORS[1]},
    {label:'Option C',count:2,color:TABLE_MAKER_COLORS[3]}
  ];
  const normalizeRows=value=>(Array.isArray(value)?value:[]).slice(0,16).map((row,index)=>({label:String(row?.label||`Category ${index+1}`).slice(0,28),count:Math.max(0,Math.min(999,Math.round(Number(row?.count)||0))),color:/^#[0-9a-f]{6}$/i.test(String(row?.color||''))?String(row.color):TABLE_MAKER_COLORS[index%TABLE_MAKER_COLORS.length]}));
  const renderTallies=(target,count)=>{
    target.replaceChildren();
    if(!count){const hint=document.createElement('small');hint.textContent='Click to tally';target.appendChild(hint);return}
    for(let remaining=count;remaining>0;remaining-=5){
      const amount=Math.min(5,remaining),group=document.createElement('span');group.className=`tally-mark-group${amount===5?' is-five':''}`;
      for(let index=0;index<Math.min(4,amount);index++)group.appendChild(document.createElement('i'));
      if(amount===5)group.appendChild(document.createElement('b'));
      target.appendChild(group);
    }
  };
  const updateTotal=()=>{totalNode.textContent=rows.reduce((sum,row)=>sum+row.count,0).toLocaleString()};
  const items=new Map();
  const renderRows=({animate=true}={})=>{
    items.clear();list.replaceChildren();empty.hidden=rows.length>0;list.hidden=rows.length===0;updateTotal();addButton.disabled=rows.length>=16;addButton.textContent=rows.length>=16?'16 category limit':'+ Add Category';resetButton.disabled=!rows.some(row=>row.count>0);
    const ordered=rows.map((row,index)=>({row,index}));if(sort==='highest')ordered.sort((a,b)=>b.row.count-a.row.count||a.index-b.index);
    const max=Math.max(1,...rows.map(row=>row.count));
    ordered.forEach(({row,index},visualIndex)=>{
      const item=document.createElement('div');item.className=`tally-chart-row${animate?'':' is-count-update'}`;item.style.setProperty('--tally-color',row.color);item.style.setProperty('--tally-delay',`${visualIndex*35}ms`);
      const category=document.createElement('div');category.className='tally-chart-category';
      const color=document.createElement('input');color.type='color';color.value=row.color;color.setAttribute('aria-label',`Color for ${row.label}`);
      const label=document.createElement('input');label.type='text';label.maxLength=28;label.value=row.label;label.setAttribute('aria-label',`Tally category ${index+1}`);
      category.append(color,label);
      let display;
      if(view==='bars'){
        display=document.createElement('div');display.className='tally-chart-bar';display.innerHTML='<span></span>';display.querySelector('span').style.width=`${(row.count/max)*100}%`;
      }else{
        display=document.createElement('button');display.type='button';display.className='tally-chart-marks';display.setAttribute('aria-label',`Add one tally to ${row.label}`);renderTallies(display,row.count);
        display.addEventListener('click',()=>adjust(index,1));
      }
      const count=document.createElement('strong');count.className='tally-chart-count';count.textContent=String(row.count);
      const actions=document.createElement('div');actions.className='tally-chart-row-actions';
      const minus=document.createElement('button');minus.type='button';minus.textContent='−';minus.disabled=row.count===0;minus.setAttribute('aria-label',`Remove one tally from ${row.label}`);
      const plus=document.createElement('button');plus.type='button';plus.textContent='+';plus.setAttribute('aria-label',`Add one tally to ${row.label}`);
      const remove=document.createElement('button');remove.type='button';remove.className='tally-chart-remove';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${row.label}`);
      minus.addEventListener('click',()=>adjust(index,-1));plus.addEventListener('click',()=>adjust(index,1));remove.addEventListener('click',()=>{rows.splice(index,1);renderRows();(m._presentationChanged||notifyBoardChanged)('tally-remove-category')});
      color.addEventListener('input',()=>{row.color=color.value;item.style.setProperty('--tally-color',row.color);(m._presentationChanged||notifyBoardChanged)('tally-color')});
      label.addEventListener('input',()=>{row.label=label.value.slice(0,28)});
      items.set(index,{item,display,count,minus,plus});
      plus.disabled=row.count>=999;
      actions.append(minus,plus,remove);item.append(category,display,count,actions);list.appendChild(item);
    });
  };
  const adjust=(index,amount)=>{
    const row=rows[index];
    if(!row||row.count+amount<0||row.count+amount>999)return;
    row.count+=amount;
    const {item,display,count,minus,plus}=items.get(index);
    item.classList.add('is-count-update');
    count.textContent=String(row.count);
    minus.disabled=!row.count;
    plus.disabled=row.count>=999;
    if(view==='bars'){
      const max=Math.max(1,...rows.map(r=>r.count));
      items.forEach((entry,i)=>entry.display.firstElementChild.style.width=100*rows[i].count/max+'%');
    }else if(!row.count||row.count===1&&amount>0){
      renderTallies(display,row.count);
    }else if(amount>0){
      if(row.count%5===1){
        const group=document.createElement('span');
        group.className='tally-mark-group';
        display.append(group);
      }
      const group=display.lastElementChild;
      group.classList.toggle('is-five',row.count%5===0);
      group.append(document.createElement(row.count%5===0?'b':'i'));
    }else{
      const group=display.lastElementChild;
      group.lastElementChild.remove();
      group.classList.remove('is-five');
      if(!group.childElementCount)group.remove();
    }
    if(view==='tallies'&&row.count){
      display.lastElementChild.lastElementChild.classList.toggle('tally-new',amount>0);
      display.scrollLeft=display.scrollWidth;
    }
    if(sort==='highest'){
      const ordered=[...items.keys()].sort((a,b)=>rows[b].count-rows[a].count||a-b);
      const position=ordered.indexOf(index);
      if(list.children[position]!==item){
        const focused=document.activeElement;
        list.insertBefore(item,items.get(ordered[position+1])?.item||null);
        if(item.contains(focused))focused.focus({preventScroll:true});
      }
    }
    updateTotal();
    resetButton.disabled=!rows.some(r=>r.count>0);
    (m._presentationChanged||notifyBoardChanged)('tally-count');
  };
  list.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  viewButtons.forEach(button=>button.addEventListener('click',()=>{view=button.dataset.tallyView==='bars'?'bars':'tallies';m.dataset.tallyView=view;viewButtons.forEach(item=>{const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active))});renderRows();(m._presentationChanged||notifyBoardChanged)('tally-view')}));
  sortButton.addEventListener('click',()=>{sort=sort==='added'?'highest':'added';m.dataset.tallySort=sort;sortButton.lastChild.textContent=sort==='highest'?' Highest First':' Added Order';sortButton.classList.toggle('is-active',sort==='highest');sortButton.setAttribute('aria-pressed',String(sort==='highest'));renderRows();(m._presentationChanged||notifyBoardChanged)('tally-sort')});
  addButton.addEventListener('click',()=>{
    if(rows.length>=16)return;rows.push({label:`Category ${rows.length+1}`,count:0,color:TABLE_MAKER_COLORS[rows.length%TABLE_MAKER_COLORS.length]});sort='added';m.dataset.tallySort=sort;sortButton.lastChild.textContent=' Added Order';sortButton.classList.remove('is-active');renderRows();(m._presentationChanged||notifyBoardChanged)('tally-add-category');
    requestAnimationFrame(()=>{const field=list.lastElementChild?.querySelector('.tally-chart-category input[type="text"]');if(field){enterModuleTextEdit(field);field.select()}});
  });
  resetButton.addEventListener('click',()=>{rows.forEach(row=>row.count=0);renderRows({animate:false});(m._presentationChanged||notifyBoardChanged)('tally-reset')});
  m.querySelector('.tally-chart-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.tally-chart-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.tally-chart-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  m._boardGetState=()=>({view,sort,rows:rows.map(row=>({...row}))});
  m._boardSetState=state=>{rows=normalizeRows(state?.rows);view=state?.view==='bars'?'bars':'tallies';sort=state?.sort==='highest'?'highest':'added';m.dataset.tallyView=view;m.dataset.tallySort=sort;viewButtons.forEach(button=>{const active=button.dataset.tallyView===view;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active))});sortButton.lastChild.textContent=sort==='highest'?' Highest First':' Added Order';sortButton.classList.toggle('is-active',sort==='highest');sortButton.setAttribute('aria-pressed',String(sort==='highest'));renderRows()};
  viewButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.tallyView===view)));sortButton.setAttribute('aria-pressed','false');renderRows();
}

;
function setupTodo(m){
  const list=m.querySelector('.todo-list'),add=m.querySelector('.todo-add');
  add.textContent='+';add.setAttribute('aria-label','Add step');list.appendChild(add);
  m.querySelector('.todo-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));m.querySelector('.todo-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));m.querySelector('.todo-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const addRow=(value='New step',checked=false,focus=true,afterRow=null)=>{
    const row=document.createElement('div');
    row.className='todo-row';
    row.innerHTML='<input class="todo-check" type="checkbox" aria-label="Complete step"><input class="todo-item-text" type="text" aria-label="Checklist step"><button class="todo-remove" type="button" aria-label="Remove step">×</button>';
    const check=row.querySelector('.todo-check'),text=row.querySelector('.todo-item-text');
    text.value=value;
    check.checked=Boolean(checked);
    row.classList.toggle('is-done',check.checked);
    check.addEventListener('change',()=>row.classList.toggle('is-done',check.checked));
    text.addEventListener('keydown',event=>{
      if(event.key!=='Enter'||event.isComposing)return;
      event.preventDefault();
      addRow('',false,true,row);
      notifyBoardChanged('todo-add-step');
    });
    row.querySelector('.todo-remove').addEventListener('click',()=>row.remove());
    if(afterRow?.parentElement===list)afterRow.after(row);
    else list.insertBefore(row,add);
    if(focus)requestAnimationFrame(()=>{
      enterModuleTextEdit(text);
      if(value)text.select();
    });
  };
  add.addEventListener('click',()=>addRow());
  addRow('First step',false,false);
  m._boardGetState=()=>({rows:[...list.querySelectorAll('.todo-row')].map(row=>({text:row.querySelector('.todo-item-text')?.value||'',checked:Boolean(row.querySelector('.todo-check')?.checked)}))});
  m._boardSetState=state=>{list.replaceChildren(add);const rows=Array.isArray(state?.rows)?state.rows:[];if(rows.length)rows.forEach(row=>addRow(row.text||'',Boolean(row.checked),false));};
}

;
function setupCVCWord(m){
  const card=m.querySelector('.cvcword-card');
  const wordEl=m.querySelector('.cvcword-word');
  const vowelLabel=m.querySelector('.cvcword-vowel-label');
  const categoryLabel=m.querySelector('.cvcword-category-label');
  const categorySelect=m.querySelector('.cvcword-category');
  const nextButton=m.querySelector('.cvcword-next');

  const categoryNames={
    all:'All Short Vowels',
    a:'Short A',
    e:'Short E',
    i:'Short I',
    o:'Short O',
    u:'Short U'
  };

  let currentWord='';
  let currentCategory='a';
  let remainingWords=[];
  let completed=false;
  let animating=false;
  let resizeFrame=0;

  const measurer=document.createElement('span');
  measurer.className='cvcword-word cvcword-measurer';
  measurer.setAttribute('aria-hidden','true');
  card.appendChild(measurer);

  const completion=createFlashcardCompletePopup(card,()=>resetDeck({animate:true}));

  const getAvailableSpace=()=>{
    const cardRect=flashcardContentBox(card);

    return {
      maxWidth:Math.max(80,cardRect.width),
      maxHeight:Math.max(48,cardRect.height-20)
    };
  };

  const measureWordSize=word=>{
    const {maxWidth,maxHeight}=getAvailableSpace();

    measurer.textContent=word;
    measurer.style.fontFamily=getComputedStyle(wordEl).fontFamily;
    measurer.style.fontWeight=getComputedStyle(wordEl).fontWeight;
    measurer.style.letterSpacing=getComputedStyle(wordEl).letterSpacing;

    let low=18;
    let high=Math.max(24,Math.min(240,Math.floor(maxHeight*.9)));
    let best=low;

    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;

      const rect={width:measurer.offsetWidth,height:measurer.offsetHeight};
      const fitsWidth=rect.width<=maxWidth+1;
      const fitsHeight=rect.height<=maxHeight+1;

      if(fitsWidth&&fitsHeight){
        best=mid;
        low=mid+1;
      }else{
        high=mid-1;
      }
    }

    return best;
  };

  const fitCurrentWord=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      if(!currentWord)return;
      const size=measureWordSize(currentWord);
      wordEl.style.fontSize=`${size}px`;
      wordEl.classList.remove('is-fitting');
    });
  };

  const getPool=category=>{
    if(category!=='all'){
      return CVC_WORD_SETS[category].map(word=>({word,category}));
    }

    return Object.entries(CVC_WORD_SETS).flatMap(([key,words])=>
      words.map(word=>({word,category:key}))
    );
  };

  const itemKey=item=>`${item.category}:${item.word}`;

  const prepareWord=item=>{
    if(!item)return null;
    return {
      ...item,
      fontSize:measureWordSize(item.word)
    };
  };

  const applyPreparedWord=prepared=>{
    if(!prepared)return;

    currentWord=prepared.word;
    currentCategory=prepared.category;
    completed=false;
    completion.hide();

    wordEl.classList.add('is-fitting');
    wordEl.textContent=prepared.word;
    wordEl.style.fontSize=`${prepared.fontSize}px`;

    vowelLabel.textContent=`short ${prepared.category}`;
    card.dataset.vowel=prepared.category;
    card.setAttribute('aria-label',`${prepared.word}. Click for another CVC word.`);

    requestAnimationFrame(()=>{
      wordEl.classList.remove('is-fitting');
    });
  };

  const showComplete=(celebrate=true)=>{
    completed=true;
    completion.show({celebrate});
    card.setAttribute('aria-label','Complete. Shuffle to begin the CVC set again.');
  };

  const showNext=({animate=true}={})=>{
    if(animating||completed)return;

    if(!remainingWords.length){
      if(currentWord)showComplete();
      return;
    }

    const next=remainingWords.shift();
    const prepared=prepareWord(next);
    if(!animate){
      applyPreparedWord(prepared);
      return;
    }

    animating=true;
    card.classList.remove('is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');

    window.setTimeout(()=>{
      applyPreparedWord(prepared);
    },180);

    window.setTimeout(()=>{
      card.classList.remove('is-flipping');
      animating=false;
    },430);
  };

  function resetDeck({animate=false}={}){
    completion.hide();
    completed=false;
    currentWord='';
    remainingWords=shuffleFlashcardDeck(getPool(m.dataset.cvcCategory||'all'));
    showNext({animate});
  }

  const setCategory=category=>{
    const next=category in categoryNames?category:'all';
    m.dataset.cvcCategory=next;
    categorySelect.value=next;
    categoryLabel.textContent=categoryNames[next];
    resetDeck({animate:false});
  };

  card.addEventListener('click',()=>showNext());
  nextButton.addEventListener('click',()=>showNext());

  categorySelect.addEventListener('change',()=>{
    setCategory(categorySelect.value);
  });

  m.querySelector('.cvcword-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.cvcword-font').addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
    fitCurrentWord();
  });
  m.querySelector('.cvcword-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachAutoFit=bindFlashcardAutoFit(m,card,()=>{
    if(currentWord)fitCurrentWord();
  });

  setCategory('all');

  m._boardGetState=()=>({
    category:m.dataset.cvcCategory||'all',
    currentWord,
    currentCategory,
    remainingWords:remainingWords.map(item=>({word:item.word,category:item.category})),
    completed
  });
  m._boardSetState=state=>{
    if(!state)return;
    const category=state.category in categoryNames?state.category:'all';
    m.dataset.cvcCategory=category;
    categorySelect.value=category;
    categoryLabel.textContent=categoryNames[category];
    const allowed=getPool(category);
    const byKey=new Map(allowed.map(item=>[itemKey(item),item]));
    const saved=String(state.currentWord||'');
    const savedCategory=String(state.currentCategory||'');
    const currentMatch=byKey.get(`${savedCategory}:${saved}`)||allowed.find(item=>item.word===saved);
    if(currentMatch){
      applyPreparedWord(prepareWord(currentMatch));
      const currentKey=itemKey(currentMatch);
      if(Array.isArray(state.remainingWords)){
        const seen=new Set([currentKey]);
        remainingWords=state.remainingWords
          .map(item=>byKey.get(itemKey(item||{})))
          .filter(item=>{
            if(!item)return false;
            const key=itemKey(item);
            if(seen.has(key))return false;
            seen.add(key);
            return true;
          });
      }else{
        remainingWords=shuffleFlashcardDeck(allowed.filter(item=>itemKey(item)!==currentKey));
      }
      if(state.completed){
        remainingWords=[];
        showComplete(false);
      }
    }else{
      resetDeck({animate:false});
    }
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    detachAutoFit();
    cancelAnimationFrame(resizeFrame);
    measurer.remove();
    completion.remove();
  };
}

;
function setupHighFrequencyWords(m){
  const card=m.querySelector('.highfrequency-card');
  const wordEl=m.querySelector('.highfrequency-word');
  const gradeLabel=m.querySelector('.highfrequency-grade-label');
  const gradeSelect=m.querySelector('.highfrequency-grade');
  const nextButton=m.querySelector('.highfrequency-next');
  const settingsButton=m.querySelector('.highfrequency-settings-button');
  const settings=m.querySelector('.highfrequency-settings');
  const settingsClose=m.querySelector('.highfrequency-settings-close');
  const settingsTitle=m.querySelector('.highfrequency-settings-title');
  const wordOptions=m.querySelector('.highfrequency-word-options');
  const enableAll=m.querySelector('.highfrequency-enable-all');
  const disableAll=m.querySelector('.highfrequency-disable-all');
  const enabledCount=m.querySelector('.highfrequency-enabled-count');

  const gradeNames={
    k:'Kindergarten',
    1:'Grade 1',
    2:'Grade 2',
    '3plus':'Grade 3+'
  };

  const enabledByGrade={};
  Object.entries(HIGH_FREQUENCY_WORD_SETS).forEach(([grade,words])=>{
    enabledByGrade[grade]=new Set(words);
  });

  let currentWord='';
  let remainingWords=[];
  let completed=false;
  let animating=false;
  let resizeFrame=0;

  const measurer=document.createElement('span');
  measurer.className='highfrequency-word highfrequency-measurer';
  measurer.setAttribute('aria-hidden','true');
  card.appendChild(measurer);

  const completion=createFlashcardCompletePopup(card,()=>resetDeck({animate:true}));

  const measureWordSize=word=>{
    const cardRect=flashcardContentBox(card);
    const maxWidth=Math.max(90,cardRect.width);
    const maxHeight=Math.max(54,cardRect.height);

    measurer.textContent=word;
    const computed=getComputedStyle(wordEl);
    measurer.style.fontFamily=computed.fontFamily;
    measurer.style.fontWeight=computed.fontWeight;
    measurer.style.letterSpacing=computed.letterSpacing;

    let low=18;
    let high=Math.max(24,Math.min(240,Math.floor(maxHeight*.9)));
    let best=low;

    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;

      const rect={width:measurer.offsetWidth,height:measurer.offsetHeight};
      if(rect.width<=maxWidth+1&&rect.height<=maxHeight+1){
        best=mid;
        low=mid+1;
      }else{
        high=mid-1;
      }
    }

    return best;
  };

  const enabledWords=grade=>HIGH_FREQUENCY_WORD_SETS[grade].filter(word=>enabledByGrade[grade].has(word));

  const applyWord=(word,size)=>{
    currentWord=word;
    completed=false;
    completion.hide();
    wordEl.classList.add('is-fitting');
    wordEl.textContent=word;
    wordEl.style.fontSize=`${size}px`;
    card.classList.remove('is-empty');
    card.setAttribute('aria-label',`${word}. Click for another high frequency word.`);
    requestAnimationFrame(()=>wordEl.classList.remove('is-fitting'));
  };

  const fitCurrentWord=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      if(!currentWord)return;
      wordEl.style.fontSize=`${measureWordSize(currentWord)}px`;
      wordEl.classList.remove('is-fitting');
    });
  };

  const showEmpty=()=>{
    completion.hide();
    completed=false;
    remainingWords=[];
    currentWord='';
    wordEl.classList.remove('is-fitting');
    wordEl.style.fontSize='';
    wordEl.textContent='No words enabled';
    card.classList.add('is-empty');
    card.setAttribute('aria-label','No high frequency words enabled.');
  };

  const showComplete=(celebrate=true)=>{
    completed=true;
    completion.show({celebrate});
    card.setAttribute('aria-label','Complete. Shuffle to begin the high frequency word set again.');
  };

  const showNext=({animate=true}={})=>{
    if(animating||completed)return;
    const grade=m.dataset.hfwGrade||'k';

    if(!enabledWords(grade).length){
      showEmpty();
      return;
    }

    if(!remainingWords.length){
      if(currentWord)showComplete();
      else resetDeck({animate});
      return;
    }

    const next=remainingWords.shift();
    const size=measureWordSize(next);
    if(!animate){
      applyWord(next,size);
      return;
    }

    animating=true;
    card.classList.remove('is-empty','is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');

    window.setTimeout(()=>applyWord(next,size),180);

    window.setTimeout(()=>{
      card.classList.remove('is-flipping');
      animating=false;
    },430);
  };

  function resetDeck({animate=false}={}){
    const grade=m.dataset.hfwGrade||'k';
    completion.hide();
    completed=false;
    currentWord='';
    remainingWords=shuffleFlashcardDeck(enabledWords(grade));
    if(!remainingWords.length){
      showEmpty();
      return;
    }
    showNext({animate});
  }

  const renderSettings=()=>{
    const grade=m.dataset.hfwGrade||'k';
    const words=HIGH_FREQUENCY_WORD_SETS[grade];
    const enabled=enabledByGrade[grade];

    settingsTitle.textContent=gradeNames[grade];
    enabledCount.textContent=`${enabled.size} of ${words.length} enabled`;
    wordOptions.replaceChildren();

    words.forEach(word=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='highfrequency-word-option';
      button.textContent=word;
      button.classList.toggle('is-enabled',enabled.has(word));
      button.setAttribute('aria-pressed',String(enabled.has(word)));

      button.addEventListener('click',()=>{
        if(enabled.has(word))enabled.delete(word);
        else enabled.add(word);

        renderSettings();
        resetDeck({animate:false});
      });

      wordOptions.appendChild(button);
    });
  };

  const setGrade=grade=>{
    const next=grade in gradeNames?grade:'k';
    m.dataset.hfwGrade=next;
    gradeSelect.value=next;
    gradeLabel.textContent=gradeNames[next];
    renderSettings();
    resetDeck({animate:false});
  };

  card.addEventListener('click',()=>showNext());
  nextButton.addEventListener('click',()=>showNext());

  gradeSelect.addEventListener('change',()=>setGrade(gradeSelect.value));

  setupFlashcardWordDrawer(m,{button:settingsButton,drawer:settings,closeButton:settingsClose,options:wordOptions,render:renderSettings});

  enableAll.addEventListener('click',()=>{
    const grade=m.dataset.hfwGrade||'k';
    enabledByGrade[grade]=new Set(HIGH_FREQUENCY_WORD_SETS[grade]);
    renderSettings();
    resetDeck({animate:false});
  });

  disableAll.addEventListener('click',()=>{
    const grade=m.dataset.hfwGrade||'k';
    enabledByGrade[grade].clear();
    renderSettings();
    resetDeck({animate:false});
  });

  m.querySelector('.highfrequency-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.highfrequency-font').addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
    fitCurrentWord();
  });
  m.querySelector('.highfrequency-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachAutoFit=bindFlashcardAutoFit(m,card,()=>{
    if(currentWord)fitCurrentWord();
  });

  setGrade('k');

  m._boardGetState=()=>({
    grade:m.dataset.hfwGrade||'k',
    currentWord,
    remainingWords:[...remainingWords],
    completed,
    enabledByGrade:Object.fromEntries(Object.entries(enabledByGrade).map(([grade,set])=>[grade,[...set]]))
  });
  m._boardSetState=state=>{
    if(!state)return;
    const savedEnabled=state.enabledByGrade&&typeof state.enabledByGrade==='object'?state.enabledByGrade:{};
    for(const [grade,words] of Object.entries(HIGH_FREQUENCY_WORD_SETS)){
      const allowed=new Set(words);
      const saved=Array.isArray(savedEnabled[grade])?savedEnabled[grade].filter(word=>allowed.has(word)):words;
      enabledByGrade[grade]=new Set(saved);
    }
    const grade=state.grade in gradeNames?state.grade:'k';
    m.dataset.hfwGrade=grade;
    gradeSelect.value=grade;
    gradeLabel.textContent=gradeNames[grade];
    renderSettings();
    const pool=enabledWords(grade);
    const allowed=new Set(pool);
    const savedWord=String(state.currentWord||'');
    if(savedWord&&allowed.has(savedWord)){
      applyWord(savedWord,measureWordSize(savedWord));
      if(Array.isArray(state.remainingWords)){
        const seen=new Set([savedWord]);
        remainingWords=state.remainingWords.filter(word=>{
          if(!allowed.has(word)||seen.has(word))return false;
          seen.add(word);
          return true;
        });
      }else{
        remainingWords=shuffleFlashcardDeck(pool.filter(word=>word!==savedWord));
      }
      if(state.completed){
        remainingWords=[];
        showComplete(false);
      }
    }else{
      resetDeck({animate:false});
    }
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    detachAutoFit();
    cancelAnimationFrame(resizeFrame);
    measurer.remove();
    completion.remove();
  };
}

;
function setupRobotHfw(m){
  const stage=m.querySelector('.robothfw-stage');
  const timebar=m.querySelector('.robothfw-timebar');
  const robot=m.querySelector('.robothfw-robot');
  const face=m.querySelector('.robothfw-face-sprite');
  const wordTag=m.querySelector('.robothfw-word-tag');
  const wordEl=m.querySelector('.robothfw-word');
  const statusEl=m.querySelector('.robothfw-status');
  const gradeLabel=m.querySelector('.robothfw-grade-label');
  const gradeSelect=m.querySelector('.robothfw-grade');
  const leftCount=m.querySelector('.robothfw-left-count');
  const scoreCount=m.querySelector('.robothfw-score-count');
  const healthText=m.querySelector('.robothfw-health-text');
  const healthFill=m.querySelector('.robothfw-health-fill');
  const settingsButton=m.querySelector('.robothfw-settings-button');
  const settings=m.querySelector('.robothfw-settings');
  const settingsClose=m.querySelector('.robothfw-settings-close');
  const settingsTitle=m.querySelector('.robothfw-settings-title');
  const wordOptions=m.querySelector('.robothfw-word-options');
  const enableAll=m.querySelector('.robothfw-enable-all');
  const disableAll=m.querySelector('.robothfw-disable-all');
  const enabledCount=m.querySelector('.robothfw-enabled-count');
  const endcard=m.querySelector('.robothfw-endcard');
  const endcardTitle=m.querySelector('.robothfw-endcard-title');
  const endcardCopy=m.querySelector('.robothfw-endcard-copy');
  const resetButtons=m.querySelectorAll('.robothfw-reset');
  const startButtons=m.querySelectorAll('.robothfw-start');

  const gradeNames={k:'Kindergarten Pack',1:'Grade 1 Pack',2:'Grade 2 Pack','3plus':'Grade 3+ Pack'};
  const faceMap={
    idle:'0% 0%',happy:'33.333% 0%',alert:'66.666% 0%',
    exclaim:'100% 50%',warn:'33.333% 50%',angry:'33.333% 100%',
    furious:'66.666% 100%',blast:'100% 100%',dizzy:'66.666% 50%'
  };

  const enabledByGrade={};
  Object.entries(HIGH_FREQUENCY_WORD_SETS).forEach(([grade,words])=>{enabledByGrade[grade]=new Set(words)});

  const timers=new Set();
  const maxHealth=5;
  const laserPrototype=new Audio('tiles/robot-hfw/assets/laser.mp3');
  const explodePrototype=new Audio('tiles/robot-hfw/assets/explode.mp3');
  const explodeLayerPrototype=new Audio('tiles/robot-hfw/assets/explode-layer.mp3');
  const rocketLoop=new Audio('tiles/robot-hfw/assets/rocket-loop.mp3');
  laserPrototype.preload='auto';
  explodePrototype.preload='auto';
  explodeLayerPrototype.preload='auto';
  rocketLoop.preload='auto';
  rocketLoop.loop=true;

  let health=maxHealth;
  let currentWord='';
  let incomingWord='';
  let queue=[];
  let completed=0;
  let totalWords=0;
  let phase='ready';
  let wordVisible=false;
  let resizeFrame=0;
  let started=false;
  let disposed=false;

  const measurer=document.createElement('span');
  measurer.className='robothfw-word robothfw-measurer';
  measurer.setAttribute('aria-hidden','true');
  stage.appendChild(measurer);

  const schedule=(fn,delay)=>{
    const timer=window.setTimeout(()=>{timers.delete(timer);if(!disposed&&m.isConnected)fn()},delay);
    timers.add(timer);
    return timer;
  };
  const clearTimers=()=>{for(const timer of timers)window.clearTimeout(timer);timers.clear()};
  const shuffle=list=>{
    const copy=[...list];
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
    return copy;
  };
  const enabledWords=grade=>HIGH_FREQUENCY_WORD_SETS[grade].filter(word=>enabledByGrade[grade].has(word));

  const measureWordSize=word=>{
    const rect=wordTag.getBoundingClientRect();
    const maxWidth=Math.max(84,rect.width-20);
    const maxHeight=Math.max(28,rect.height-10);
    measurer.textContent=word;
    const computed=getComputedStyle(wordEl);
    measurer.style.fontFamily=computed.fontFamily;
    measurer.style.fontWeight=computed.fontWeight;
    measurer.style.letterSpacing=computed.letterSpacing;
    let low=12,high=Math.max(18,Math.min(42,Math.floor(maxHeight*1.35))),best=low;
    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;
      const measured=measurer.getBoundingClientRect();
      if(measured.width<=maxWidth+1&&measured.height<=maxHeight+1){best=mid;low=mid+1}else high=mid-1;
    }
    return best;
  };

  const playTileAudio=(prototype,baseVolume=.4,playbackRate=1)=>{
    if(disposed||!m.isConnected)return;
    const level=tileAudioLevel(m);
    if(level<=0)return;
    try{
      const sound=prototype.cloneNode();
      setBoostedMediaVolume(sound,baseVolume*level);
      sound.playbackRate=playbackRate;
      sound.currentTime=0;
      const sounds=m._activeTileSounds||(m._activeTileSounds=new Set());
      sounds.add(sound);
      const release=()=>{releaseBoostedMedia(sound);sounds.delete(sound)};
      sound.addEventListener('ended',release,{once:true});
      sound.addEventListener('error',release,{once:true});
      sound.play().catch(release);
    }catch{}
  };

  const robotIsFlying=()=>!disposed&&m.isConnected&&started&&['intro','active','warn','angry','blasting','escaping'].includes(phase)&&!robot.classList.contains('is-hidden');
  const syncRocketLoop=()=>{
    const level=tileAudioLevel(m);
    rocketLoop.volume=clamp(.024*level,0,.04);
    if(robotIsFlying()&&rocketLoop.volume>0&&!document.hidden){
      rocketLoop.play().catch(()=>{});
    }else{
      rocketLoop.pause();
      if(!robotIsFlying()){try{rocketLoop.currentTime=0}catch{}}
    }
  };
  const onRobotAudioChange=()=>syncRocketLoop();
  m.addEventListener('teachertiles:tileaudiochange',onRobotAudioChange);
  window.addEventListener('teachertiles:audiopreferenceschange',onRobotAudioChange);
  document.addEventListener('visibilitychange',onRobotAudioChange);

  const setFace=key=>{face.style.backgroundPosition=faceMap[key]||faceMap.idle};
  const totalRemaining=()=>queue.length+((currentWord||incomingWord)&&phase!=='won'&&phase!=='lost'&&started?1:0);
  const updateHud=()=>{
    leftCount.textContent=String(totalRemaining());
    scoreCount.textContent=String(completed);
    healthText.textContent=`${health} / ${maxHealth}`;
    healthFill.style.width=`${Math.max(0,health/maxHealth)*100}%`;
    gradeLabel.textContent=gradeNames[m.dataset.hfwGrade||'k'];
  };
  const updateWordFit=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      if(!currentWord||wordTag.hidden)return;
      wordEl.style.fontSize=`${measureWordSize(currentWord)}px`;
    });
  };
  const setStatus=message=>{statusEl.textContent=message};

  const stopThreatTimer=()=>{
    stage.classList.remove('is-counting-down');
    timebar?.setAttribute('aria-valuenow','100');
  };
  const startThreatTimer=()=>{
    stage.classList.remove('is-counting-down');
    void timebar?.offsetWidth;
    stage.classList.add('is-counting-down');
    timebar?.setAttribute('aria-valuenow','100');
  };

  const showEndcard=(title,copy,{showStart=false,startLabel='Start',showReset=true}={})=>{
    stopThreatTimer();
    endcardTitle.textContent=title;
    endcardCopy.textContent=copy;
    endcard.hidden=false;
    robot.classList.add('is-hidden');
    syncRocketLoop();
    const endcardStart=endcard.querySelector('.robothfw-start');
    const endcardReset=endcard.querySelector('.robothfw-reset');
    if(endcardStart){endcardStart.textContent=startLabel;endcardStart.hidden=!showStart}
    if(endcardReset)endcardReset.hidden=!showReset;
  };
  const hideEndcard=()=>{endcard.hidden=true};

  const createParticle=(className,x,y,vars={},lifetime=900)=>{
    const node=document.createElement('span');
    node.className=className;
    node.style.left=`${x}px`;
    node.style.top=`${y}px`;
    for(const [key,value] of Object.entries(vars))node.style.setProperty(key,String(value));
    stage.appendChild(node);
    schedule(()=>node.remove(),lifetime);
    return node;
  };
  const playExplosionMix=(baseVolume=.52)=>{
    playTileAudio(explodePrototype,baseVolume,1);
    playTileAudio(explodeLayerPrototype,baseVolume*.48,1.02);
  };
  const createBurst=(x,y,{count=12,color='rgba(255,188,75,.95)',size=12,spread=82,className='robothfw-particle'}={})=>{
    for(let i=0;i<count;i++){
      const distance=spread*(.38+Math.random()*.9),angle=Math.random()*Math.PI*2;
      createParticle(className,x,y,{
        '--burst-size':`${Math.max(6,size+Math.random()*size)}px`,
        '--burst-color':i%4===0?'rgba(255,255,255,.98)':color,
        '--burst-x':`${Math.cos(angle)*distance}px`,
        '--burst-y':`${Math.sin(angle)*distance}px`,
        '--burst-rot':`${(Math.random()*620)-310}deg`
      },760);
    }
  };
  const createExplosion=(x,y,{power='pop'}={})=>{
    const popped=power==='pop';
    const warmColor=popped?'rgba(255,173,31,.98)':'rgba(248,113,113,.94)';
    const coolColor=popped?'rgba(191,219,254,.96)':'rgba(255,255,255,.95)';

    createParticle('robothfw-comic-burst robothfw-comic-burst--behind',x,y,{
      '--comic-burst-spin':`${Math.round(Math.random()*12-6)}deg`,
      '--comic-size':popped?'250px':'180px',
      '--comic-duration':popped?'.96s':'.76s'
    },1100);
    createParticle(`robothfw-comic-burst robothfw-comic-burst--front${popped?'':' robothfw-comic-burst--small'}`,x,y,{
      '--comic-burst-spin':`${Math.round(Math.random()*18-9)}deg`,
      '--comic-size':popped?'216px':'154px',
      '--comic-duration':popped?'.86s':'.72s'
    },1000);

    const miniCount=popped?3:2;
    for(let i=0;i<miniCount;i++){
      const angle=Math.random()*Math.PI*2;
      const distance=(popped?48:32)+Math.random()*(popped?82:48);
      const behind=i%2===0;
      const delay=55+i*42+Math.random()*65;
      createParticle(`robothfw-comic-burst robothfw-comic-burst--mini ${behind?'robothfw-comic-burst--behind':'robothfw-comic-burst--front'}`,
        x+Math.cos(angle)*distance,
        y+Math.sin(angle)*distance*.7,
        {
          '--comic-burst-spin':`${Math.round(Math.random()*34-17)}deg`,
          '--comic-size':`${Math.round((popped?58:42)+Math.random()*(popped?56:38))}px`,
          '--comic-duration':`${(.46+Math.random()*.24).toFixed(2)}s`,
          '--comic-delay':`${Math.round(delay)}ms`
        },1200);
    }

    createBurst(x,y,{count:popped?22:14,color:warmColor,size:popped?8:6,spread:popped?148:92,className:'robothfw-particle robothfw-particle--spark'});
    createBurst(x,y,{count:popped?12:8,color:coolColor,size:popped?11:8,spread:popped?112:62,className:'robothfw-particle robothfw-particle--metal'});
    createBurst(x,y,{count:popped?8:5,color:'rgba(71,85,105,.86)',size:popped?9:7,spread:popped?132:70,className:'robothfw-particle robothfw-particle--debris'});
    createParticle('robothfw-shockwave',x,y,{'--ring-color':warmColor},760);
    createParticle('robothfw-shockwave robothfw-shockwave--late',x,y,{'--ring-color':coolColor},900);
    createParticle('robothfw-flash',x,y,{'--flash-color':popped?'rgba(255,251,235,.98)':'rgba(254,202,202,.9)'},460);
    for(let i=0;i<(popped?8:3);i++){
      createParticle('robothfw-smoke',x+(Math.random()*28-14),y+(Math.random()*24-12),{
        '--smoke-x':`${(Math.random()*2-1)*(popped?46:22)}px`,
        '--smoke-y':`${-(28+Math.random()*(popped?70:34))}px`,
        '--smoke-scale':`${.9+Math.random()*1.65}`
      },1180);
    }
  };
  const robotCenter=()=>{
    const stageRect=stage.getBoundingClientRect(),rect=robot.getBoundingClientRect();
    const scaleX=stageRect.width/stage.offsetWidth||1,scaleY=stageRect.height/stage.offsetHeight||1;
    return{x:(rect.left-stageRect.left+rect.width*.5)/scaleX-stage.clientLeft,y:(rect.top-stageRect.top+rect.height*.5)/scaleY-stage.clientTop};
  };
  const clearEffects=()=>{
    stage.querySelectorAll('.robothfw-particle,.robothfw-shockwave,.robothfw-smoke,.robothfw-flash,.robothfw-comic-burst').forEach(node=>node.remove());
  };

  const applyWord=word=>{
    currentWord=word;
    wordEl.textContent=word;
    wordEl.style.fontSize=`${measureWordSize(word)}px`;
    robot.setAttribute('aria-label',`Tap the robot carrying ${word}`);
  };
  const clearRobotStateClasses=()=>robot.classList.remove('is-hidden','is-arriving','is-live','is-warning','is-angry','is-popped','is-blasting','is-escaping');
  const clearVisibleWord=()=>{
    wordTag.classList.remove('is-deploying');
    wordTag.hidden=true;
    wordVisible=false;
    wordEl.textContent='';
    wordEl.style.fontSize='';
    robot.setAttribute('aria-label','Tap the robot before it blasts you');
  };

  const startWarnings=()=>{
    startThreatTimer();
    schedule(()=>{
      if(phase!=='active')return;
      phase='warn';
      setFace('warn');
      robot.classList.add('is-warning');
      updateHud();
    },2200);
    schedule(()=>{
      if(phase!=='warn')return;
      phase='angry';
      setFace('furious');
      robot.classList.add('is-angry');
      updateHud();
    },4200);
    schedule(()=>{if(['active','warn','angry'].includes(phase))blastPlayer()},6200);
  };

  const spawnRobot=()=>{
    clearTimers();
    clearEffects();
    stopThreatTimer();
    hideEndcard();
    clearRobotStateClasses();
    robot.classList.add('is-hidden');
    robot.disabled=true;
    clearVisibleWord();
    currentWord='';
    incomingWord='';
    syncRocketLoop();
    updateHud();

    if(health<=0){
      started=false;
      phase='lost';
      setStatus('You are out of health. Press Start to try again.');
      showEndcard('Game over','The robots blasted through your health bar.',{showStart:true,startLabel:'Start Again',showReset:true});
      return;
    }
    if(!queue.length){
      started=false;
      phase='won';
      celebrateGameWin(m);
      setStatus('You cleared the whole pack!');
      showEndcard('Pack complete!','Every robot in this pack has been popped.',{showStart:true,startLabel:'Play Again',showReset:true});
      return;
    }

    const next=queue.shift();
    incomingWord=next;
    phase='intro';
    setFace('exclaim');
    setStatus('Incoming robot!');
    updateHud();

    schedule(()=>{
      robot.classList.remove('is-hidden');
      robot.classList.add('is-arriving');
      robot.disabled=false;
      syncRocketLoop();
    },90);

    schedule(()=>{
      if(phase!=='intro')return;
      applyWord(incomingWord||next);
      incomingWord='';
      wordTag.classList.remove('is-deploying');
      wordTag.hidden=false;
      void wordTag.offsetWidth;
      wordTag.classList.add('is-deploying');
      wordVisible=true;
      robot.classList.add('is-live');
      phase='active';
      setFace(Math.random()>.5?'idle':'happy');
      updateWordFit();
      updateHud();
      syncRocketLoop();
      schedule(()=>wordTag.classList.remove('is-deploying'),720);
      startWarnings();
    },790);
  };

  function blastPlayer(){
    clearTimers();
    stopThreatTimer();
    phase='blasting';
    health=Math.max(0,health-1);
    setFace('blast');
    robot.disabled=true;
    robot.classList.add('is-blasting');
    stage.classList.add('is-hit');
    setStatus(`${currentWord||incomingWord||'The robot'} blasted you.`);
    updateHud();
    syncRocketLoop();
    const {x,y}=robotCenter();
    playTileAudio(laserPrototype,.55,1);
    createExplosion(x,y,{power:'blast'});
    schedule(()=>stage.classList.remove('is-hit'),360);
    schedule(()=>{
      robot.classList.remove('is-blasting');
      robot.classList.add('is-escaping');
      phase='escaping';
      setFace('furious');
      syncRocketLoop();
    },180);
    schedule(()=>spawnRobot(),1080);
    notifyBoardChanged('robot-hfw-blast');
  }

  const popRobot=()=>{
    if(!['intro','active','warn','angry'].includes(phase))return;
    clearTimers();
    stopThreatTimer();
    const poppedWord=currentWord||incomingWord;
    phase='popped';
    completed+=1;
    robot.disabled=true;
    robot.classList.remove('is-live','is-warning','is-angry');
    robot.classList.add('is-popped');
    setFace('dizzy');
    clearVisibleWord();
    currentWord='';
    incomingWord='';
    syncRocketLoop();
    setStatus(`You popped ${poppedWord}.`);
    updateHud();
    const {x,y}=robotCenter();
    playExplosionMix(.52);
    createExplosion(x,y,{power:'pop'});
    schedule(()=>robot.classList.add('is-hidden'),700);
    schedule(()=>spawnRobot(),1080);
    notifyBoardChanged('robot-hfw-pop');
  };

  const renderSettings=()=>{
    const grade=m.dataset.hfwGrade||'k',words=HIGH_FREQUENCY_WORD_SETS[grade],enabled=enabledByGrade[grade];
    settingsTitle.textContent=gradeNames[grade];
    enabledCount.textContent=`${enabled.size} of ${words.length} enabled`;
    wordOptions.replaceChildren();
    words.forEach(word=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='robothfw-word-option';
      button.textContent=word;
      button.classList.toggle('is-enabled',enabled.has(word));
      button.setAttribute('aria-pressed',String(enabled.has(word)));
      button.addEventListener('click',()=>{
        if(enabled.has(word))enabled.delete(word);else enabled.add(word);
        button.classList.toggle('is-enabled',enabled.has(word));
        button.setAttribute('aria-pressed',String(enabled.has(word)));
        enabledCount.textContent=`${enabled.size} of ${words.length} enabled`;
        resetRound(false);
        renderSettings();
      });
      wordOptions.appendChild(button);
    });
  };

  const setReadyPanel=(copy='Press Start when you are ready.')=>{
    clearTimers();
    clearEffects();
    stopThreatTimer();
    started=false;
    phase='ready';
    clearRobotStateClasses();
    robot.classList.add('is-hidden');
    robot.disabled=true;
    clearVisibleWord();
    currentWord='';
    incomingWord='';
    setFace('alert');
    setStatus('Press Start to begin Robot HFW.');
    syncRocketLoop();
    showEndcard('Robot HFW',copy,{showStart:true,startLabel:'Start',showReset:true});
    updateHud();
  };

  const resetRound=(notify=true)=>{
    clearTimers();
    stopThreatTimer();
    const grade=m.dataset.hfwGrade||'k';
    queue=shuffle(enabledWords(grade));
    totalWords=queue.length;
    completed=0;
    health=maxHealth;
    started=false;
    renderSettings();
    if(!totalWords){
      phase='empty';
      clearRobotStateClasses();
      robot.classList.add('is-hidden');
      robot.disabled=true;
      clearVisibleWord();
      currentWord='';
      incomingWord='';
      setFace('alert');
      setStatus('No words are enabled for this pack.');
      syncRocketLoop();
      showEndcard('No words enabled','Choose Edit Words and turn on at least one word for this pack.',{showStart:false,showReset:true});
      updateHud();
    }else setReadyPanel(`Press Start to battle the ${gradeNames[grade]}.`);
    if(notify)notifyBoardChanged('robot-hfw-reset');
  };

  const startGame=()=>{
    if(disposed||!m.isConnected)return;
    if(['active','warn','angry','intro','blasting','escaping','popped'].includes(phase))return;
    if(phase==='won'||phase==='lost'||phase==='empty'||!queue.length)resetRound(false);
    if(!queue.length)return;
    started=true;
    hideEndcard();
    setStatus('Launching Robot HFW…');
    spawnRobot();
    notifyBoardChanged('robot-hfw-start');
  };

  const setGrade=grade=>{
    const next=grade in gradeNames?grade:'k';
    m.dataset.hfwGrade=next;
    gradeSelect.value=next;
    gradeLabel.textContent=gradeNames[next];
    resetRound(true);
  };

  robot.addEventListener('click',popRobot);
  gradeSelect.addEventListener('change',()=>setGrade(gradeSelect.value));
  setupFlashcardWordDrawer(m,{button:settingsButton,drawer:settings,closeButton:settingsClose,options:wordOptions,render:renderSettings});

  enableAll.addEventListener('click',()=>{
    const grade=m.dataset.hfwGrade||'k';enabledByGrade[grade]=new Set(HIGH_FREQUENCY_WORD_SETS[grade]);resetRound(true);
  });
  disableAll.addEventListener('click',()=>{
    const grade=m.dataset.hfwGrade||'k';enabledByGrade[grade].clear();resetRound(true);
  });
  resetButtons.forEach(button=>button.addEventListener('click',()=>resetRound(true)));
  startButtons.forEach(button=>button.addEventListener('click',startGame));

  m.querySelector('.robothfw-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.robothfw-font').addEventListener('click',()=>{cycleData(m,'font',FONT_OPTIONS);updateWordFit()});
  m.querySelector('.robothfw-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const ro=new ResizeObserver(()=>{if(wordVisible)updateWordFit()});
  ro.observe(stage);ro.observe(wordTag);

  resetRound(false);

  m._boardGetState=()=>({
    grade:m.dataset.hfwGrade||'k',
    enabledByGrade:Object.fromEntries(Object.entries(enabledByGrade).map(([grade,set])=>[grade,[...set]])),
    queue:[...queue],completed,totalWords,health,currentWord,incomingWord,phase,wordVisible,status:statusEl.textContent,started
  });
  m._boardSetState=state=>{
    if(!state)return;
    const savedEnabled=state.enabledByGrade&&typeof state.enabledByGrade==='object'?state.enabledByGrade:{};
    for(const [grade,words] of Object.entries(HIGH_FREQUENCY_WORD_SETS)){
      const allowed=new Set(words),saved=Array.isArray(savedEnabled[grade])?savedEnabled[grade].filter(word=>allowed.has(word)):words;
      enabledByGrade[grade]=new Set(saved);
    }
    const grade=state.grade in gradeNames?state.grade:'k';
    m.dataset.hfwGrade=grade;gradeSelect.value=grade;gradeLabel.textContent=gradeNames[grade];
    queue=Array.isArray(state.queue)?state.queue.filter(word=>enabledByGrade[grade].has(word)):shuffle(enabledWords(grade));
    completed=Math.max(0,Number(state.completed)||0);
    totalWords=Math.max(completed+queue.length+((state.currentWord||state.incomingWord)?1:0),Number(state.totalWords)||0);
    health=Math.max(0,Math.min(maxHealth,Number(state.health)||maxHealth));
    currentWord=String(state.currentWord||'');
    incomingWord=String(state.incomingWord||'');
    phase=String(state.phase||'ready');wordVisible=Boolean(state.wordVisible);started=Boolean(state.started);
    statusEl.textContent=String(state.status||'Press Start to begin Robot HFW.');
    renderSettings();clearTimers();stopThreatTimer();clearRobotStateClasses();clearVisibleWord();robot.disabled=true;

    if(!enabledWords(grade).length){resetRound(false);return}
    if(phase==='lost')showEndcard('Game over','The robots blasted through your health bar.',{showStart:true,startLabel:'Start Again',showReset:true});
    else if(phase==='won')showEndcard('Pack complete!','Every robot in this pack has been popped.',{showStart:true,startLabel:'Play Again',showReset:true});
    else if(!started||phase==='ready'||phase==='empty')setReadyPanel(`Press Start to battle the ${gradeNames[grade]}.`);
    else if(currentWord||incomingWord){
      hideEndcard();
      robot.classList.remove('is-hidden');
      robot.disabled=false;
      if(currentWord){
        applyWord(currentWord);
        wordTag.hidden=!wordVisible;
        if(wordVisible)updateWordFit();
        robot.classList.add('is-live');
        if(phase==='warn'){setFace('warn');robot.classList.add('is-warning')}
        else if(phase==='angry'){setFace('furious');robot.classList.add('is-warning','is-angry')}
        else{phase='active';setFace('idle')}
        syncRocketLoop();startWarnings();
      }else{
        clearVisibleWord();
        robot.classList.add('is-arriving');
        setFace('exclaim');
        syncRocketLoop();
      }
    }else setReadyPanel(`Press Start to battle the ${gradeNames[grade]}.`);
    updateHud();
  };

  const stopSounds=()=>{
    rocketLoop.pause();try{rocketLoop.currentTime=0}catch{}
    for(const sound of m._activeTileSounds||[]){sound.pause();releaseBoostedMedia(sound);try{sound.currentTime=0}catch{}}
    m._activeTileSounds?.clear();
  };
  const priorDeactivate=m._deactivate;
  m._deactivate=()=>{
    const pending=currentWord||incomingWord;
    if(pending&&['intro','active','warn','angry'].includes(phase))queue.unshift(pending);
    setReadyPanel('Press Start to continue your word pack.');
    stage.classList.remove('is-hit');
    cancelAnimationFrame(resizeFrame);
    stopSounds();
    priorDeactivate?.();
  };
  const prior=m._cleanup;
  m._cleanup=()=>{
    disposed=true;started=false;
    stopSounds();
    prior?.();
    clearTimers();clearEffects();stopThreatTimer();
    ro.disconnect();cancelAnimationFrame(resizeFrame);measurer.remove();
    m.removeEventListener('teachertiles:tileaudiochange',onRobotAudioChange);
    window.removeEventListener('teachertiles:audiopreferenceschange',onRobotAudioChange);
    document.removeEventListener('visibilitychange',onRobotAudioChange);
    rocketLoop.pause();try{rocketLoop.currentTime=0}catch{}
  };
}

;
function setupABC(m){
  const card=m.querySelector('.abc-card');
  const letterEl=m.querySelector('.abc-letter');
  const modeLabel=m.querySelector('.abc-mode-label');
  const modeSelect=m.querySelector('.abc-mode');
  const nextButton=m.querySelector('.abc-next');

  const uppercase='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const lowercase='abcdefghijklmnopqrstuvwxyz'.split('');
  const settings=document.createElement('div');settings.className='tile-settings-wrap';
  settings.innerHTML='<button type="button" class="custom-icon tile-settings-toggle" aria-label="ABC Settings" aria-expanded="false">⚙</button><div class="tile-settings-panel" hidden><strong>ABC Settings</strong><div class="tile-settings-switch-row"><span>Red Vowels</span><button type="button" role="switch" class="tile-settings-switch abc-red-vowels" aria-label="Red Vowels" aria-checked="true"><i aria-hidden="true"></i></button></div></div>';
  m.querySelector('.customization-bar').append(settings);
  bindGeneratedTileSettings(m,settings.querySelector('.tile-settings-toggle'),settings.querySelector('.tile-settings-panel'));
  const vowelToggle=settings.querySelector('.abc-red-vowels');
  vowelToggle.setAttribute('aria-checked',String(m.dataset.redVowels!=='false'));
  vowelToggle.addEventListener('click',()=>{
    const enabled=m.dataset.redVowels==='false';
    m.dataset.redVowels=String(enabled);
    vowelToggle.setAttribute('aria-checked',String(enabled));
    letterEl.classList.toggle('is-vowel',enabled&&vowels.has(current.toLowerCase()));
    notifyBoardChanged('abc-vowels');
  });
  const vowels=new Set(['a','e','i','o','u','y']);

  const modeNames={
    uppercase:'Uppercase Letters',
    lowercase:'Lowercase Letters',
    both:'Uppercase + Lowercase'
  };

  let current='';
  let remaining=[];
  let completed=false;
  let animating=false;
  let resizeFrame=0;

  const measurer=document.createElement('span');
  measurer.className='abc-letter abc-measurer';
  measurer.setAttribute('aria-hidden','true');
  card.appendChild(measurer);

  const completion=createFlashcardCompletePopup(card,()=>resetDeck({animate:true}));

  const measureLetterSize=letter=>{
    const rect=flashcardContentBox(card);
    const maxWidth=Math.max(80,rect.width);
    const maxHeight=Math.max(80,rect.height);

    measurer.textContent=letter;

    let low=28;
    let high=Math.max(36,Math.min(720,Math.floor(maxHeight*1.35)));
    let best=low;

    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;
      const measured={width:measurer.offsetWidth,height:measurer.offsetHeight};

      if(measured.width<=maxWidth+1&&measured.height<=maxHeight+1){
        best=mid;
        low=mid+1;
      }else{
        high=mid-1;
      }
    }

    return best;
  };

  const poolForMode=mode=>{
    if(mode==='lowercase')return lowercase;
    if(mode==='both')return [...uppercase,...lowercase];
    return uppercase;
  };

  const applyLetter=(letter,size)=>{
    current=letter;
    completed=false;
    completion.hide();
    letterEl.classList.add('is-fitting');
    letterEl.classList.toggle('is-vowel',m.dataset.redVowels!=='false'&&vowels.has(letter.toLowerCase()));
    letterEl.textContent=letter;
    letterEl.style.fontSize=`${size}px`;
    card.setAttribute('aria-label',`${letter}. Click for another letter.`);
    requestAnimationFrame(()=>letterEl.classList.remove('is-fitting'));
  };

  const fitCurrent=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      if(!current)return;
      letterEl.style.fontSize=`${measureLetterSize(current)}px`;
      letterEl.classList.remove('is-fitting');
    });
  };

  const showComplete=(celebrate=true)=>{
    completed=true;
    completion.show({celebrate});
    card.setAttribute('aria-label','Complete. Shuffle to begin the alphabet set again.');
  };

  const showNext=({animate=true}={})=>{
    if(animating||completed)return;
    if(!remaining.length){
      if(current)showComplete();
      return;
    }

    const next=remaining.shift();
    const size=measureLetterSize(next);
    if(!animate){
      applyLetter(next,size);
      return;
    }

    animating=true;
    card.classList.remove('is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');

    window.setTimeout(()=>applyLetter(next,size),180);
    window.setTimeout(()=>{
      card.classList.remove('is-flipping');
      animating=false;
    },430);
  };

  function resetDeck({animate=false}={}){
    completion.hide();
    completed=false;
    current='';
    remaining=shuffleFlashcardDeck(poolForMode(m.dataset.abcMode||'uppercase'));
    showNext({animate});
  }

  const setMode=mode=>{
    const next=mode in modeNames?mode:'uppercase';
    m.dataset.abcMode=next;
    modeSelect.value=next;
    modeLabel.textContent=modeNames[next];
    resetDeck({animate:false});
  };

  card.addEventListener('click',()=>showNext());
  nextButton.addEventListener('click',()=>showNext());
  modeSelect.addEventListener('change',()=>setMode(modeSelect.value));

  m.querySelector('.abc-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.abc-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachAutoFit=bindFlashcardAutoFit(m,card,()=>{
    if(current)fitCurrent();
  });

  setMode('uppercase');

  m._boardGetState=()=>({
    redVowels:m.dataset.redVowels!=='false',
    mode:m.dataset.abcMode||'uppercase',
    current,
    remaining:[...remaining],
    completed
  });
  m._boardSetState=state=>{
    if(!state)return;
    m.dataset.redVowels=String(state.redVowels??(m.dataset.redVowels!=='false'));vowelToggle.setAttribute('aria-checked',String(m.dataset.redVowels!=='false'));
    const mode=state.mode in modeNames?state.mode:'uppercase';
    m.dataset.abcMode=mode;
    modeSelect.value=mode;
    modeLabel.textContent=modeNames[mode];
    const pool=poolForMode(mode);
    const allowed=new Set(pool);
    const saved=String(state.current||'');
    if(saved&&allowed.has(saved)){
      applyLetter(saved,measureLetterSize(saved));
      if(Array.isArray(state.remaining)){
        const seen=new Set([saved]);
        remaining=state.remaining.filter(letter=>{
          if(!allowed.has(letter)||seen.has(letter))return false;
          seen.add(letter);
          return true;
        });
      }else{
        remaining=shuffleFlashcardDeck(pool.filter(letter=>letter!==saved));
      }
      if(state.completed){
        remaining=[];
        showComplete(false);
      }
    }else{
      resetDeck({animate:false});
    }
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    detachAutoFit();
    cancelAnimationFrame(resizeFrame);
    measurer.remove();
    completion.remove();
  };
}

;
function setupNumberFlashcards(m){
  const card=m.querySelector('.number-flashcards-card');
  const valueEl=m.querySelector('.number-flashcards-value');
  const modeLabel=m.querySelector('.number-flashcards-mode-label');
  const modeSelect=m.querySelector('.number-flashcards-mode');
  const nextButton=m.querySelector('.number-flashcards-next');
  const modes={
    '10':{max:10,label:'Numbers 1–10'},
    '25':{max:25,label:'Numbers 1–25'},
    '100':{max:100,label:'Numbers 1–100'}
  };
  let current='';
  let remaining=[];
  let completed=false;
  let animating=false;
  let resizeFrame=0;

  const measurer=document.createElement('span');
  measurer.className='abc-letter abc-measurer';
  measurer.setAttribute('aria-hidden','true');
  card.appendChild(measurer);

  const completion=createFlashcardCompletePopup(card,()=>resetDeck({animate:true}));

  const measureValueSize=value=>{
    const rect=flashcardContentBox(card);
    const maxWidth=Math.max(80,rect.width);
    const maxHeight=Math.max(80,rect.height);
    measurer.textContent=value;
    let low=28;
    let high=Math.max(36,Math.min(720,Math.floor(maxHeight*1.35)));
    let best=low;
    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;
      const measured={width:measurer.offsetWidth,height:measurer.offsetHeight};
      if(measured.width<=maxWidth+1&&measured.height<=maxHeight+1){best=mid;low=mid+1}
      else high=mid-1;
    }
    return best;
  };

  const poolForMode=mode=>{
    const max=modes[mode]?.max||10;
    return Array.from({length:max},(_,index)=>String(index+1));
  };

  const applyValue=(value,size)=>{
    current=value;
    completed=false;
    completion.hide();
    valueEl.classList.add('is-fitting');
    valueEl.textContent=value;
    valueEl.style.fontSize=`${size}px`;
    card.setAttribute('aria-label',`${value}. Click for another number.`);
    requestAnimationFrame(()=>valueEl.classList.remove('is-fitting'));
  };

  const fitCurrent=()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      if(!current)return;
      valueEl.style.fontSize=`${measureValueSize(current)}px`;
      valueEl.classList.remove('is-fitting');
    });
  };

  const showComplete=(celebrate=true)=>{
    completed=true;
    completion.show({celebrate});
    card.setAttribute('aria-label','Complete. Shuffle to begin the number set again.');
  };

  const showNext=({animate=true}={})=>{
    if(animating||completed)return;
    if(!remaining.length){
      if(current)showComplete();
      return;
    }

    const next=remaining.shift();
    const size=measureValueSize(next);
    if(!animate){
      applyValue(next,size);
      return;
    }

    animating=true;
    card.classList.remove('is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');
    window.setTimeout(()=>applyValue(next,size),180);
    window.setTimeout(()=>{card.classList.remove('is-flipping');animating=false},430);
  };

  function resetDeck({animate=false}={}){
    completion.hide();
    completed=false;
    current='';
    remaining=shuffleFlashcardDeck(poolForMode(m.dataset.numberFlashcardsMode||'10'));
    showNext({animate});
  }

  const setMode=mode=>{
    const next=mode in modes?mode:'10';
    m.dataset.numberFlashcardsMode=next;
    modeSelect.value=next;
    modeLabel.textContent=modes[next].label;
    resetDeck({animate:false});
  };

  card.addEventListener('click',()=>showNext());
  nextButton.addEventListener('click',()=>showNext());
  modeSelect.addEventListener('change',()=>setMode(modeSelect.value));
  m.querySelector('.number-flashcards-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.number-flashcards-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachAutoFit=bindFlashcardAutoFit(m,card,()=>{
    if(current)fitCurrent();
  });
  setMode('10');

  m._boardGetState=()=>({
    mode:m.dataset.numberFlashcardsMode||'10',
    current,
    remaining:[...remaining],
    completed
  });
  m._boardSetState=state=>{
    if(!state)return;
    const mode=state.mode in modes?state.mode:'10';
    m.dataset.numberFlashcardsMode=mode;
    modeSelect.value=mode;
    modeLabel.textContent=modes[mode].label;
    const pool=poolForMode(mode);
    const allowed=new Set(pool);
    const saved=String(state.current||'');
    if(allowed.has(saved)){
      applyValue(saved,measureValueSize(saved));
      if(Array.isArray(state.remaining)){
        const seen=new Set([saved]);
        remaining=state.remaining.map(String).filter(value=>{
          if(!allowed.has(value)||seen.has(value))return false;
          seen.add(value);
          return true;
        });
      }else{
        remaining=shuffleFlashcardDeck(pool.filter(value=>value!==saved));
      }
      if(state.completed){
        remaining=[];
        showComplete(false);
      }
    }else{
      resetDeck({animate:false});
    }
  };
  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    detachAutoFit();
    cancelAnimationFrame(resizeFrame);
    measurer.remove();
    completion.remove();
  };
}

;
function setupCustomFlashcards(m){
  const card=m.querySelector('.customflashcards-card');
  const image=m.querySelector('.customflashcards-image');
  const textEl=m.querySelector('.customflashcards-text');
  const setLabel=m.querySelector('.customflashcards-set-label');
  const setSelect=m.querySelector('.customflashcards-set-select');
  const nextButton=m.querySelector('.customflashcards-next');
  const manageButton=m.querySelector('.customflashcards-manage');
  const editor=m.querySelector('.customflashcards-editor');
  const editorClose=m.querySelector('.customflashcards-editor-close');
  const setList=m.querySelector('.customflashcards-set-list');
  const addSetButton=m.querySelector('.customflashcards-add-set');
  const setNameInput=m.querySelector('.customflashcards-set-name');
  const deleteSetButton=m.querySelector('.customflashcards-delete-set');
  const cardList=m.querySelector('.customflashcards-card-list');
  const addCardButton=m.querySelector('.customflashcards-add-card');
  const imageInput=m.querySelector('.customflashcards-image-input');
  const status=m.querySelector('.customflashcards-editor-status');

  let serial=0;
  const makeId=prefix=>`${prefix}-${Date.now().toString(36)}-${(++serial).toString(36)}`;
  const makeSet=(name='My Cards')=>({id:makeId('set'),name,cards:[]});
  const makeCard=()=>({id:makeId('card'),text:'',imageSrc:'',imageName:''});

  let sets=[makeSet()];
  let activeSetId=sets[0].id;
  let currentCardId='';
  let remainingCardIds=[];
  let completed=false;
  let uploadTargetId='';
  let animating=false;
  let resizeFrame=0;
  let flipTimer=0;
  let finishTimer=0;
  let statusTimer=0;

  const measurer=document.createElement('span');
  measurer.className='customflashcards-text customflashcards-measurer';
  measurer.setAttribute('aria-hidden','true');
  card.appendChild(measurer);

  const completion=createFlashcardCompletePopup(card,()=>resetDeck({animate:true}));

  const activeSet=()=>sets.find(set=>set.id===activeSetId)||sets[0];
  const currentCard=()=>activeSet()?.cards.find(item=>item.id===currentCardId)||null;

  const setStatus=(message='',isError=false)=>{
    clearTimeout(statusTimer);
    status.textContent=message;
    status.classList.toggle('is-error',isError);
    if(message)statusTimer=window.setTimeout(()=>{
      status.textContent='';
      status.classList.remove('is-error');
    },2600);
  };

  const measureTextSize=(value,hasImage)=>{
    const rect=flashcardContentBox(card);
    const maxWidth=Math.max(100,rect.width);
    const maxHeight=Math.max(44,hasImage?rect.height*.28:rect.height);
    const computed=getComputedStyle(textEl);
    measurer.textContent=value||' ';
    measurer.style.width=`${maxWidth}px`;
    measurer.style.fontFamily=computed.fontFamily;
    measurer.style.fontWeight=computed.fontWeight;
    measurer.style.letterSpacing=computed.letterSpacing;

    let low=16;
    let high=Math.max(24,Math.min(150,Math.floor(maxHeight*.92)));
    let best=low;
    while(low<=high){
      const mid=Math.floor((low+high)/2);
      measurer.style.fontSize=`${mid}px`;
      const measured={width:Math.max(measurer.offsetWidth,measurer.scrollWidth),height:measurer.offsetHeight};
      if(measured.width<=maxWidth+1&&measured.height<=maxHeight+1){
        best=mid;
        low=mid+1;
      }else high=mid-1;
    }
    return best;
  };

  const applyCardContent=item=>{
    currentCardId=item?.id||'';
    const hasCard=Boolean(item);
    const hasImage=Boolean(item?.imageSrc);
    const value=String(item?.text||'').trim();
    card.classList.toggle('is-empty',!hasCard);
    card.classList.toggle('has-image',hasImage);
    card.classList.toggle('has-text',Boolean(value));

    if(hasImage){
      image.src=item.imageSrc;
      image.alt=value?`${value} flashcard image`:'Flashcard image';
      image.hidden=false;
    }else{
      image.removeAttribute('src');
      image.alt='';
      image.hidden=true;
    }

    textEl.textContent=hasCard?(value||'Untitled card'):'Add your first card';
    textEl.style.fontSize=hasCard?`${measureTextSize(textEl.textContent,hasImage)}px`:'';
    card.setAttribute('aria-label',hasCard
      ?`${value||'Image flashcard'}. Click for another card.`
      :'Open the set editor to add a flashcard.');
  };

  const displayCard=(item,{animate=true}={})=>{
    clearTimeout(flipTimer);
    clearTimeout(finishTimer);
    if(!animate){
      animating=false;
      card.classList.remove('is-flipping');
      applyCardContent(item);
      return;
    }
    if(animating)return;
    animating=true;
    card.classList.remove('is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');
    flipTimer=window.setTimeout(()=>applyCardContent(item),180);
    finishTimer=window.setTimeout(()=>{
      card.classList.remove('is-flipping');
      animating=false;
    },430);
  };

  const showComplete=(celebrate=true)=>{
    completed=true;
    completion.show({celebrate});
    card.setAttribute('aria-label','Complete. Shuffle to begin this flashcard set again.');
  };

  const showNext=({animate=true}={})=>{
    if(animating||completed)return;
    const pool=activeSet()?.cards||[];
    if(!pool.length){
      remainingCardIds=[];
      currentCardId='';
      completion.hide();
      completed=false;
      displayCard(null,{animate:false});
      return;
    }

    const byId=new Map(pool.map(item=>[item.id,item]));
    const seen=new Set();
    remainingCardIds=remainingCardIds.filter(id=>{
      if(!byId.has(id)||id===currentCardId||seen.has(id))return false;
      seen.add(id);
      return true;
    });

    if(!remainingCardIds.length){
      if(currentCardId&&byId.has(currentCardId))showComplete();
      else resetDeck({animate});
      return;
    }

    completion.hide();
    completed=false;
    const next=byId.get(remainingCardIds.shift());
    if(next)displayCard(next,{animate});
  };

  function resetDeck({animate=false,focusId=''}={}){
    const pool=activeSet()?.cards||[];
    completion.hide();
    completed=false;
    if(!pool.length){
      remainingCardIds=[];
      currentCardId='';
      displayCard(null,{animate:false});
      return;
    }

    const focused=focusId&&pool.find(item=>item.id===focusId);
    if(focused){
      remainingCardIds=shuffleFlashcardDeck(pool.filter(item=>item.id!==focusId).map(item=>item.id));
      displayCard(focused,{animate});
      return;
    }

    currentCardId='';
    remainingCardIds=shuffleFlashcardDeck(pool.map(item=>item.id));
    showNext({animate});
  }

  const updateSetControls=()=>{
    const selected=activeSet();
    setSelect.replaceChildren();
    sets.forEach(set=>{
      const option=document.createElement('option');
      option.value=set.id;
      option.textContent=set.name;
      setSelect.appendChild(option);
    });
    if(selected){
      setSelect.value=selected.id;
      setLabel.textContent=selected.name;
      m.dataset.customFlashcardSet=selected.id;
    }
  };

  const renderSetList=()=>{
    setList.replaceChildren();
    sets.forEach(set=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='customflashcards-set-item';
      button.classList.toggle('is-active',set.id===activeSetId);
      button.innerHTML='<span></span><small></small>';
      button.querySelector('span').textContent=set.name;
      button.querySelector('small').textContent=`${set.cards.length} ${set.cards.length===1?'card':'cards'}`;
      button.addEventListener('click',()=>{
        if(set.id===activeSetId)return;
        activeSetId=set.id;
        updateSetControls();
        renderEditor();
        resetDeck({animate:false});
      });
      setList.appendChild(button);
    });
  };

  const totalImageLength=(exceptId='')=>sets.reduce((total,set)=>total+set.cards.reduce((sum,item)=>
    sum+(item.id===exceptId?0:String(item.imageSrc||'').length),0),0);

  const renderCardList=()=>{
    cardList.replaceChildren();
    const selected=activeSet();
    if(!selected?.cards.length){
      const empty=document.createElement('div');
      empty.className='customflashcards-editor-empty';
      empty.innerHTML='<strong>No cards yet</strong><span>Add a flashcard, then type text or upload an image.</span>';
      cardList.appendChild(empty);
      return;
    }

    selected.cards.forEach((item,index)=>{
      const row=document.createElement('article');
      row.className='customflashcards-card-row';
      row.dataset.cardId=item.id;

      const number=document.createElement('span');
      number.className='customflashcards-card-number';
      number.textContent=String(index+1);

      const media=document.createElement('button');
      media.type='button';
      media.className='customflashcards-card-media';
      media.title=item.imageSrc?'Replace image':'Upload image';
      media.setAttribute('aria-label',item.imageSrc?'Replace card image':'Upload a card image');
      if(item.imageSrc){
        const preview=document.createElement('img');
        preview.src=item.imageSrc;
        preview.alt='';
        media.appendChild(preview);
      }else media.innerHTML='<span aria-hidden="true">＋</span><small>Image</small>';
      media.addEventListener('click',()=>{
        uploadTargetId=item.id;
        imageInput.click();
      });

      const field=document.createElement('textarea');
      field.className='customflashcards-card-text-input';
      field.maxLength=180;
      field.rows=2;
      field.placeholder='Type the word, question, or answer shown on this card';
      field.value=item.text;
      field.setAttribute('aria-label',`Flashcard ${index+1} text`);
      field.addEventListener('input',()=>{
        item.text=field.value;
        if(item.id===currentCardId)applyCardContent(item);
      });

      const actions=document.createElement('div');
      actions.className='customflashcards-card-row-actions';
      if(item.imageSrc){
        const removeImage=document.createElement('button');
        removeImage.type='button';
        removeImage.textContent='Remove image';
        removeImage.addEventListener('click',()=>{
          item.imageSrc='';
          item.imageName='';
          if(item.id===currentCardId)applyCardContent(item);
          renderCardList();
          notifyBoardChanged('custom-flashcard-image');
        });
        actions.appendChild(removeImage);
      }

      const remove=document.createElement('button');
      remove.type='button';
      remove.className='customflashcards-remove-card';
      remove.textContent='Delete';
      remove.addEventListener('click',()=>{
        selected.cards=selected.cards.filter(cardItem=>cardItem.id!==item.id);
        updateSetControls();
        renderEditor();
        resetDeck({animate:false});
      });
      actions.appendChild(remove);

      row.append(number,media,field,actions);
      cardList.appendChild(row);
    });
  };

  function renderEditor(){
    const selected=activeSet();
    updateSetControls();
    renderSetList();
    setNameInput.value=selected?.name||'';
    deleteSetButton.disabled=sets.length<=1;
    renderCardList();
  }

  const openEditor=()=>{
    renderEditor();
    editor.hidden=false;
  };

  const closeEditor=()=>{
    editor.hidden=true;
    setStatus('');
  };

  card.addEventListener('click',()=>{
    if(activeSet()?.cards.length)showNext();
    else openEditor();
  });
  nextButton.addEventListener('click',()=>{
    if(activeSet()?.cards.length)showNext();
    else openEditor();
  });
  manageButton.addEventListener('click',openEditor);
  editorClose.addEventListener('click',closeEditor);
  editor.addEventListener('pointerdown',event=>{if(event.target===editor)closeEditor();});
  editor.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});

  setSelect.addEventListener('change',()=>{
    if(!sets.some(set=>set.id===setSelect.value))return;
    activeSetId=setSelect.value;
    updateSetControls();
    resetDeck({animate:true});
  });

  addSetButton.addEventListener('click',()=>{
    const set=makeSet(`Card Set ${sets.length+1}`);
    sets.push(set);
    activeSetId=set.id;
    renderEditor();
    resetDeck({animate:false});
    requestAnimationFrame(()=>{
      setNameInput.focus({preventScroll:true});
      setNameInput.select();
    });
  });

  setNameInput.addEventListener('input',()=>{
    const selected=activeSet();
    if(!selected)return;
    selected.name=setNameInput.value.replace(/\s+/g,' ').slice(0,40)||'Untitled Set';
    updateSetControls();
    renderSetList();
  });
  setNameInput.addEventListener('blur',()=>{
    const selected=activeSet();
    if(!selected)return;
    selected.name=setNameInput.value.trim().replace(/\s+/g,' ')||'Untitled Set';
    setNameInput.value=selected.name;
    updateSetControls();
    renderSetList();
  });

  deleteSetButton.addEventListener('click',()=>{
    if(sets.length<=1)return;
    const index=Math.max(0,sets.findIndex(set=>set.id===activeSetId));
    sets=sets.filter(set=>set.id!==activeSetId);
    activeSetId=sets[Math.min(index,sets.length-1)].id;
    renderEditor();
    resetDeck({animate:false});
  });

  addCardButton.addEventListener('click',()=>{
    const selected=activeSet();
    if(!selected||selected.cards.length>=60){
      setStatus('Each set can hold up to 60 cards.',true);
      return;
    }
    const item=makeCard();
    selected.cards.push(item);
    renderEditor();
    resetDeck({animate:false,focusId:item.id});
    requestAnimationFrame(()=>cardList.querySelector(`[data-card-id="${item.id}"] textarea`)?.focus({preventScroll:true}));
  });

  imageInput.addEventListener('change',async()=>{
    const file=imageInput.files?.[0];
    const targetId=uploadTargetId;
    imageInput.value='';
    uploadTargetId='';
    if(!file||!targetId)return;
    setStatus('Preparing image…');
    const data=await fileToBoardImageData(file,{maxSide:720,maxLength:85000,quality:.72,minSide:200});
    const item=sets.flatMap(set=>set.cards).find(cardItem=>cardItem.id===targetId);
    if(!item)return;
    if(!data){
      setStatus('That image could not be prepared. Try a smaller file.',true);
      return;
    }
    if(totalImageLength(targetId)+data.length>620000){
      setStatus('This tile has reached its image storage limit. Remove an image first.',true);
      return;
    }
    item.imageSrc=data;
    item.imageName=file.name||'Flashcard image';
    if(item.id===currentCardId)applyCardContent(item);
    renderCardList();
    setStatus('Image added.');
    notifyBoardChanged('custom-flashcard-image');
  });

  m.querySelector('.customflashcards-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.customflashcards-font').addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
    if(currentCard())applyCardContent(currentCard());
  });
  m.querySelector('.customflashcards-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const detachAutoFit=bindFlashcardAutoFit(m,card,()=>{
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      const item=currentCard();
      if(item)applyCardContent(item);
    });
  });

  updateSetControls();
  resetDeck({animate:false});

  m._boardGetState=()=>(
    {
      activeSetId,
      currentCardId,
      remainingCardIds:[...remainingCardIds],
      completed,
      sets:sets.map(set=>({
        id:set.id,
        name:set.name,
        cards:set.cards.map(item=>({id:item.id,text:item.text,imageSrc:item.imageSrc,imageName:item.imageName}))
      }))
    }
  );
  m._boardSetState=state=>{
    if(!state)return;
    const usedIds=new Set();
    const restored=[];
    for(const savedSet of Array.isArray(state.sets)?state.sets.slice(0,20):[]){
      const setId=String(savedSet?.id||makeId('set'));
      const uniqueSetId=usedIds.has(setId)?makeId('set'):setId;
      usedIds.add(uniqueSetId);
      const restoredSet={
        id:uniqueSetId,
        name:String(savedSet?.name||'Untitled Set').trim().slice(0,40)||'Untitled Set',
        cards:[]
      };
      for(const savedCard of Array.isArray(savedSet?.cards)?savedSet.cards.slice(0,60):[]){
        const cardId=String(savedCard?.id||makeId('card'));
        const uniqueCardId=usedIds.has(cardId)?makeId('card'):cardId;
        usedIds.add(uniqueCardId);
        const imageSrc=String(savedCard?.imageSrc||'');
        restoredSet.cards.push({
          id:uniqueCardId,
          text:String(savedCard?.text||'').slice(0,180),
          imageSrc:/^data:image\//i.test(imageSrc)?imageSrc:'',
          imageName:String(savedCard?.imageName||'').slice(0,120)
        });
      }
      restored.push(restoredSet);
    }
    sets=restored.length?restored:[makeSet()];
    activeSetId=sets.some(set=>set.id===state.activeSetId)?state.activeSetId:sets[0].id;
    const selected=activeSet();
    const savedCurrent=String(state.currentCardId||'');
    const item=selected.cards.find(cardItem=>cardItem.id===savedCurrent)||null;
    renderEditor();
    completion.hide();
    completed=false;
    if(item){
      currentCardId=item.id;
      const allowed=new Set(selected.cards.map(cardItem=>cardItem.id));
      if(Array.isArray(state.remainingCardIds)){
        const seen=new Set([item.id]);
        remainingCardIds=state.remainingCardIds.filter(id=>{
          if(!allowed.has(id)||seen.has(id))return false;
          seen.add(id);
          return true;
        });
      }else{
        remainingCardIds=shuffleFlashcardDeck(selected.cards.filter(cardItem=>cardItem.id!==item.id).map(cardItem=>cardItem.id));
      }
      displayCard(item,{animate:false});
      if(state.completed){
        remainingCardIds=[];
        showComplete(false);
      }
    }else{
      resetDeck({animate:false});
    }
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    detachAutoFit();
    cancelAnimationFrame(resizeFrame);
    clearTimeout(flipTimer);
    clearTimeout(finishTimer);
    clearTimeout(statusTimer);
    measurer.remove();
    completion.remove();
  };
}

;
(()=>{'use strict';
const config=unit=>unit==='cm'?{max:30,divisions:10}:{max:12,divisions:8};
function formatValue(unit,value){
 if(unit==='cm')return Number((Math.round(value*10)/10).toFixed(1))+' cm';
 const eighths=Math.round(value*8),whole=Math.floor(eighths/8),remainder=eighths%8;
 if(!remainder)return whole+' in';
 const divisor=remainder%4===0?4:remainder%2===0?2:1;
 return (whole?whole+' ':'')+(remainder/divisor)+'/'+(8/divisor)+' in';
}
function drawScale(m,unit){
 const face=m.querySelector('.ruler-face'),stage=m.querySelector('.ruler-stage'),svg=m.querySelector('.ruler-svg');
      const {max,divisions}=config(unit);
      const total=max*divisions;

      const width=Math.max(320,Math.round(face.clientWidth||stage.clientWidth||760));
      const height=Math.max(82,Math.round(face.clientHeight||98));
      const baseline=height;
      const labelY=Math.max(17,Math.round(height*.22));

      svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
      svg.replaceChildren();

      const make=(tag,attrs={})=>{
        const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
        Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));
        return el;
      };

      const cmLabelEvery=width<590?5:width<820?2:1;

      for(let step=0;step<=total;step++){
        const x=step/total*width;
        const fraction=step/divisions;
        const isMajor=step%divisions===0;

        let tickHeight;
        if(unit==='in'){
          const eighth=step%8;
          tickHeight=isMajor
            ?Math.round(height*.55)
            :eighth===4
              ?Math.round(height*.40)
              :eighth%2===0
                ?Math.round(height*.30)
                :Math.round(height*.22);
        }else{
          const tenth=step%10;
          tickHeight=isMajor
            ?Math.round(height*.55)
            :tenth===5
              ?Math.round(height*.38)
              :Math.round(height*.23);
        }

        svg.appendChild(make('line',{
          x1:x,
          x2:x,
          y1:baseline-tickHeight,
          y2:baseline,
          class:isMajor?'ruler-tick ruler-tick--major':'ruler-tick'
        }));

        const showLabel=isMajor&&(
          unit==='in'||
          Math.round(fraction)%cmLabelEvery===0
        );

        if(showLabel){
          const label=make('text',{
            x,
            y:labelY,
            'text-anchor':step===0?'start':step===total?'end':'middle',
            class:'ruler-scale-label'
          });
          label.textContent=String(Math.round(fraction));
          svg.appendChild(label);
        }
      }
}
function preview(m,state={}){
 m.classList.add('ruler-preview');const unit=state.unit==='cm'?'cm':'in',max=config(unit).max;
 const a=Number.isFinite(Number(state.a))?Math.max(0,Math.min(1,Number(state.a))):0,b=Number.isFinite(Number(state.b))?Math.max(0,Math.min(1,Number(state.b))):1;
 m.dataset.rulerUnit=unit;
 m.querySelector('.ruler-measurement').textContent=formatValue(unit,Math.abs(b-a)*max);
 for(const [which,value]of [['a',a],['b',b]]){m.querySelector('[data-ruler-handle="'+which+'"]').style.setProperty('--ruler-position',value*100+'%');m.querySelector('.ruler-'+which+'-value').textContent=formatValue(unit,value*max);}
 requestAnimationFrame(()=>{if(m.isConnected)drawScale(m,unit)});
}
window.TeacherTilesRulerVisuals=Object.freeze({drawScale,formatValue,preview});
})();

;
function setupRuler(m){
  const stage=m.querySelector('.ruler-stage');
  const face=m.querySelector('.ruler-face');
  const measurement=m.querySelector('.ruler-measurement');
  const handles={
    a:m.querySelector('[data-ruler-handle="a"]'),
    b:m.querySelector('[data-ruler-handle="b"]')
  };
  const readouts={
    a:m.querySelector('.ruler-a-value'),
    b:m.querySelector('.ruler-b-value')
  };
  const selectButtons=[...m.querySelectorAll('[data-ruler-select]')];
  const unitButtons=[...m.querySelectorAll('[data-ruler-unit-option]')];
  const resetButton=m.querySelector('.ruler-reset');
  const shelf=document.createElement('div');shelf.className='ruler-tools';
  const clip=document.createElement('div');clip.className='ruler-tools-clip';
  const toolbar=document.createElement('div');toolbar.className='ruler-toolbar';
  const readoutRow=m.querySelector('.ruler-point-readouts');readoutRow.before(shelf);shelf.append(clip);clip.append(toolbar);toolbar.append(readoutRow,m.querySelector('.ruler-controls'));
  resetButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/></svg><span>Reset</span>';


  let unit='in';
  let a=0;
  let b=1;
  let active='a';
  let dragging=null;
  let scaleFrame=0;

  const config=()=>unit==='cm'
    ?{max:30,divisions:10}
    :{max:12,divisions:8};

  const formatValue=value=>TeacherTilesRulerVisuals.formatValue(unit,value);

  const valueFromFraction=fraction=>{
    const {max,divisions}=config();
    const steps=max*divisions;
    return Math.round(Math.max(0,Math.min(1,fraction))*steps)/divisions;
  };

  const renderScale=()=>{
    cancelAnimationFrame(scaleFrame);
    scaleFrame=requestAnimationFrame(()=>{
      TeacherTilesRulerVisuals.drawScale(m,unit);
    });
  };

  const render=()=>{
    const {max}=config();
    const aValue=a*max;
    const bValue=b*max;
    const distance=Math.abs(bValue-aValue);

    handles.a.style.setProperty('--ruler-position',`${a*100}%`);
    handles.b.style.setProperty('--ruler-position',`${b*100}%`);

    handles.a.classList.toggle('is-active',active==='a');
    handles.b.classList.toggle('is-active',active==='b');

    selectButtons.forEach(button=>{
      button.classList.toggle('is-active',button.dataset.rulerSelect===active);
      button.setAttribute('aria-pressed',String(button.dataset.rulerSelect===active));
    });

    unitButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.rulerUnitOption===unit)));
    readouts.a.textContent=formatValue(aValue);
    readouts.b.textContent=formatValue(bValue);
    measurement.textContent=formatValue(distance);

    handles.a.setAttribute('aria-label',`Point A at ${formatValue(aValue)}`);
    handles.b.setAttribute('aria-label',`Point B at ${formatValue(bValue)}`);
  };

  const setHandleFromClient=(which,clientX)=>{
    const rect=stage.getBoundingClientRect();
    if(!rect.width)return;

    const raw=(clientX-rect.left)/rect.width;
    const {max}=config();
    const snapped=valueFromFraction(raw);
    const fraction=snapped/max;

    if(which==='a')a=fraction;
    else b=fraction;

    render();
  };

  const select=which=>{
    active=which==='b'?'b':'a';
    render();
  };

  Object.entries(handles).forEach(([which,handle])=>{
    handle.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();
      event.stopPropagation();

      dragging=which;
      select(which);
      handle.setPointerCapture(event.pointerId);
      setHandleFromClient(which,event.clientX);
    });

    handle.addEventListener('pointermove',event=>{
      if(dragging!==which)return;
      event.preventDefault();
      setHandleFromClient(which,event.clientX);
    });

    const stop=event=>{
      if(dragging!==which)return;
      dragging=null;
      notifyBoardChanged('ruler-measurement');
      try{handle.releasePointerCapture(event.pointerId)}catch{}
    };

    handle.addEventListener('pointerup',stop);
    handle.addEventListener('pointercancel',stop);
  });

  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('.ruler-handle'))return;
    event.preventDefault();
    setHandleFromClient(active,event.clientX);
    notifyBoardChanged('ruler-measurement');
  });

  selectButtons.forEach(button=>{
    button.addEventListener('click',()=>{select(button.dataset.rulerSelect);notifyBoardChanged('ruler-point')});
  });

  unitButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      unit=button.dataset.rulerUnitOption==='cm'?'cm':'in';
      m.dataset.rulerUnit=unit;

      unitButtons.forEach(item=>{
        item.classList.toggle('is-active',item.dataset.rulerUnitOption===unit);
      });

      renderScale();
      render();
      notifyBoardChanged('ruler-units');
    });
  });

  resetButton.addEventListener('click',()=>{
    a=0;
    b=1;
    active='a';
    render();
    notifyBoardChanged('ruler-reset');
  });

  m.querySelector('.ruler-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.ruler-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.ruler-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const rulerResizeObserver=new ResizeObserver(renderScale);
  rulerResizeObserver.observe(face);

  renderScale();
  render();

  m._boardGetState=()=>({unit,a,b,active});
  m._boardSetState=state=>{
    if(!state)return;
    unit=state.unit==='cm'?'cm':'in';
    a=clamp(Number(state.a)||0,0,1);
    b=Number.isFinite(Number(state.b))?clamp(Number(state.b),0,1):1;
    active=state.active==='b'?'b':'a';
    m.dataset.rulerUnit=unit;
    unitButtons.forEach(item=>item.classList.toggle('is-active',item.dataset.rulerUnitOption===unit));
    renderScale();
    render();
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    rulerResizeObserver.disconnect();
    cancelAnimationFrame(scaleFrame);
  };
}

;
function setupCalculator(m){
  const expressionEl=m.querySelector('.calculator-expression');
  const valueEl=m.querySelector('.calculator-value');
  const valueButtons=[...m.querySelectorAll('[data-calc-value]')];
  const actionButtons=[...m.querySelectorAll('[data-calc-action]')];

  let expression='';
  let justEvaluated=false;

  const displayExpression=value=>value
    .replace(/\*/g,'×')
    .replace(/\//g,'÷');

  const evaluate=()=>{
    if(!expression)return 0;
    const tokens=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[^\s]/gi)||[];
    let position=0;

    function factor(){
      const token=tokens[position++];
      if(token==='-')return -factor();
      if(token==='+')return factor();
      if(token==='('){
        const value=sum();
        if(tokens[position++]!==')')throw new Error('Missing closing parenthesis');
        return value;
      }
      if(!token||!/^([0-9]|\.)/.test(token))throw new Error('Expected a number');
      return Number(token);
    }

    function product(){
      let value=factor();
      while(tokens[position]==='*'||tokens[position]==='/'){
        const operator=tokens[position++];
        const right=factor();
        value=operator==='*'?value*right:value/right;
      }
      return value;
    }

    function sum(){
      let value=product();
      while(tokens[position]==='+'||tokens[position]==='-'){
        const operator=tokens[position++];
        const right=product();
        value=operator==='+'?value+right:value-right;
      }
      return value;
    }

    const result=sum();
    if(position!==tokens.length)throw new Error('Unexpected input');
    if(typeof result!=='number'||!Number.isFinite(result))throw new Error('Invalid result');
    return Math.round((result+Number.EPSILON)*1e12)/1e12;
  };

  const render=()=>{
    expressionEl.textContent=displayExpression(expression);
    if(!expression){
      valueEl.textContent='0';
      return;
    }
    try{
      const endsWithOperator=/[+\-*/.(]$/.test(expression);
      if(!endsWithOperator)valueEl.textContent=String(evaluate());
    }catch{
      valueEl.textContent='…';
    }
  };

  const append=value=>{
    if(justEvaluated&&/[0-9.]/.test(value)){
      expression='';
    }
    justEvaluated=false;

    if(/[+\-*/]/.test(value)){
      if(!expression&&value!=='-')return;
      if(/[+\-*/]$/.test(expression)){
        expression=expression.slice(0,-1)+value;
        render();
        return;
      }
    }

    if(value==='.'){
      const tail=expression.split(/[+\-*/()]/).at(-1)||'';
      if(tail.includes('.'))return;
      if(!tail)expression+='0';
    }

    expression+=value;
    render();
  };

  const equals=()=>{
    if(!expression)return;
    try{
      const result=evaluate();
      expression=String(result);
      valueEl.textContent=String(result);
      expressionEl.textContent='';
      justEvaluated=true;
    }catch{
      valueEl.textContent='Error';
      justEvaluated=true;
    }
  };

  const percent=()=>{
    const match=expression.match(/(-?\d*\.?\d+)$/);
    if(!match)return;
    const value=Number(match[1])/100;
    expression=expression.slice(0,-match[1].length)+String(value);
    render();
  };

  const toggleSign=()=>{
    const match=expression.match(/(-?\d*\.?\d+)$/);
    if(!match)return;
    const raw=match[1];
    const replacement=raw.startsWith('-')?raw.slice(1):`-${raw}`;
    expression=expression.slice(0,-raw.length)+replacement;
    render();
  };

  valueButtons.forEach(button=>button.addEventListener('click',()=>append(button.dataset.calcValue)));

  actionButtons.forEach(button=>button.addEventListener('click',()=>{
    switch(button.dataset.calcAction){
      case 'clear':
        expression='';
        justEvaluated=false;
        render();
        break;
      case 'backspace':
        expression=expression.slice(0,-1);
        justEvaluated=false;
        render();
        break;
      case 'percent':
        percent();
        break;
      case 'sign':
        toggleSign();
        break;
      case 'equals':
        equals();
        break;
    }
  }));

  m.addEventListener('pointerdown',event=>{
    if(!event.target.closest('.module-delete,.resize-handle'))m.focus({preventScroll:true});
  });

  m.addEventListener('keydown',event=>{
    if(event.target.closest('input,textarea'))return;

    if(/^[0-9.]$/.test(event.key)){
      event.preventDefault();
      append(event.key);
    }else if(['+','-','*','/','(',')'].includes(event.key)){
      event.preventDefault();
      append(event.key);
    }else if(event.key==='Enter'||event.key==='='){
      event.preventDefault();
      equals();
    }else if(event.key==='Backspace'){
      event.preventDefault();
      expression=expression.slice(0,-1);
      render();
    }else if(event.key==='Escape'){
      expression='';
      render();
    }
  });

  m.querySelector('.calculator-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.calculator-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.calculator-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({expression,justEvaluated});
  m._boardSetState=state=>{
    expression=typeof state?.expression==='string'?state.expression:'';
    justEvaluated=Boolean(state?.justEvaluated);
    render();
  };

  render();
}

;
function setupGrapher(m){
  const svg=m.querySelector('.grapher-svg');
  const equationInput=m.querySelector('.grapher-equation');
  const graphButton=m.querySelector('.grapher-graph-equation');
  const pointX=m.querySelector('.grapher-point-x');
  const pointY=m.querySelector('.grapher-point-y');
  const addPointButton=m.querySelector('.grapher-add-point');
  const clearPoints=m.querySelector('.grapher-clear-points');
  const coordinateReadout=m.querySelector('.grapher-coordinate-readout');
  const xminInput=m.querySelector('.grapher-xmin');
  const xmaxInput=m.querySelector('.grapher-xmax');
  const yminInput=m.querySelector('.grapher-ymin');
  const ymaxInput=m.querySelector('.grapher-ymax');
  const applyRange=m.querySelector('.grapher-apply-range');
  const error=m.querySelector('.grapher-error');

  let range={xmin:-10,xmax:10,ymin:-10,ymax:10};
  let points=[];
  let equation='x';

  const W=700,H=480,pad=34;
  const mapX=x=>pad+(x-range.xmin)/(range.xmax-range.xmin)*(W-pad*2);
  const mapY=y=>H-pad-(y-range.ymin)/(range.ymax-range.ymin)*(H-pad*2);
  const unmapX=px=>range.xmin+(px-pad)/(W-pad*2)*(range.xmax-range.xmin);
  const unmapY=py=>range.ymin+(H-pad-py)/(H-pad*2)*(range.ymax-range.ymin);

  const niceStep=span=>{
    const raw=span/10;
    const power=Math.pow(10,Math.floor(Math.log10(raw)));
    const normalized=raw/power;
    const nice=normalized<=1?1:normalized<=2?2:normalized<=5?5:10;
    return nice*power;
  };

  const compileEquation=raw=>{
    const source=String(raw||'').trim().toLowerCase().replace(/^y\s*=\s*/,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');
    const invalid=()=>{throw Error('Use x, numbers, arithmetic, and functions such as sin(x).')};
    if(!source || source.length>320)invalid();
    const tokens=source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|\*\*|[^\s]/g)||[];
    const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,abs:Math.abs,log:Math.log,ln:Math.log,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round};
    let index=0;
    function atom(){
      const token=tokens[index++];
      if(token==='x')return x=>x;
      if(token==='pi')return ()=>Math.PI;
      if(token==='e')return ()=>Math.E;
      if(token && /^[.\d]/.test(token))return ()=>Number(token);
      const fn=Object.hasOwn(functions,token)?functions[token]:null;
      if(token!=='(' && (!fn || tokens[index++]!=='('))invalid();
      const argument=sum();
      if(tokens[index++]!==')')invalid();
      return fn?x=>fn(argument(x)):argument;
    }
    function unary(){
      if(tokens[index]==='-'){index++;const value=unary();return x=>-value(x);}
      if(tokens[index]==='+'){index++;return unary();}
      const base=atom();
      if(['^','**'].includes(tokens[index])){index++;const exponent=unary();return x=>base(x)**exponent(x);}
      return base;
    }
    function product(){
      let lhs=unary();
      while(['*','/'].includes(tokens[index])){const op=tokens[index++],a=lhs,b=unary();lhs=op==='*'?x=>a(x)*b(x):x=>a(x)/b(x);}
      return lhs;
    }
    function sum(){
      let lhs=product();
      while(['+','-'].includes(tokens[index])){const op=tokens[index++],a=lhs,b=product();lhs=op==='+'?x=>a(x)+b(x):x=>a(x)-b(x);}
      return lhs;
    }
    const evaluate=sum();
    if(index!==tokens.length)invalid();
    return evaluate;
  };

  const makeSvg=(tag,attrs={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,String(value)));
    return el;
  };

  // Point edits leave the plotted function and the other points in place.
  function drawPoint(point,added=false){
    const x=mapX(point.x),y=mapY(point.y);
    const group=makeSvg('g',{class:'grapher-point',tabindex:'0',role:'button'});
    const circle=makeSvg('circle',{cx:x,cy:y,r:7});
    const flip=x>W-120;
    const label=makeSvg('text',{x:x+(flip?-11:11),y:y<pad+10?y+18:y-11,'text-anchor':flip?'end':'start'});
    label.textContent=`(${Number(point.x.toFixed(2))}, ${Number(point.y.toFixed(2))})`;
    group.setAttribute('aria-label','Remove point '+label.textContent);
    group.append(circle,label);
    if(added)group.classList.add('math-plot-new');
    const remove=event=>{
      event.stopPropagation();
      const index=points.indexOf(point);
      if(index<0)return;
      points.splice(index,1);
      group.remove();
      const last=points.at(-1);
      coordinateReadout.textContent=last?`Last point: (${Number(last.x.toFixed(2))}, ${Number(last.y.toFixed(2))})`:'Click the plane to place points';
    };
    group.addEventListener('click',remove);
    group.addEventListener('keydown',event=>{
      if(['Enter',' ','Delete','Backspace'].includes(event.key)){event.preventDefault();remove(event)}
    });
    svg.appendChild(group);
  }

  const render=()=>{
    svg.replaceChildren();

    const plot=makeSvg('rect',{x:pad,y:pad,width:W-pad*2,height:H-pad*2,class:'grapher-plot-bg'});
    svg.appendChild(plot);

    const xStep=niceStep(range.xmax-range.xmin);
    const yStep=niceStep(range.ymax-range.ymin);

    const firstX=Math.ceil(range.xmin/xStep)*xStep;
    for(let x=firstX;x<=range.xmax+1e-9;x+=xStep){
      const px=mapX(x);
      const line=makeSvg('line',{x1:px,x2:px,y1:pad,y2:H-pad,class:Math.abs(x)<1e-9?'grapher-axis':'grapher-grid-line'});
      svg.appendChild(line);
      const label=makeSvg('text',{x:px,y:Math.min(H-pad+20,Math.max(pad+14,mapY(0)+18)),class:'grapher-axis-label','text-anchor':'middle'});
      label.textContent=Number(x.toFixed(6)).toString();
      svg.appendChild(label);
    }

    const firstY=Math.ceil(range.ymin/yStep)*yStep;
    for(let y=firstY;y<=range.ymax+1e-9;y+=yStep){
      const py=mapY(y);
      const line=makeSvg('line',{x1:pad,x2:W-pad,y1:py,y2:py,class:Math.abs(y)<1e-9?'grapher-axis':'grapher-grid-line'});
      svg.appendChild(line);
      if(Math.abs(y)>1e-9){
        const label=makeSvg('text',{x:Math.min(W-pad-4,Math.max(pad+4,mapX(0)+7)),y:py-5,class:'grapher-axis-label'});
        label.textContent=Number(y.toFixed(6)).toString();
        svg.appendChild(label);
      }
    }

    try{
      const fn=compileEquation(equation);
      let d='';
      let drawing=false;

      for(let px=pad;px<=W-pad;px+=2){
        const x=unmapX(px);
        let y;
        try{y=fn(x)}catch{y=NaN}

        if(Number.isFinite(y)&&y>=range.ymin-(range.ymax-range.ymin)*.2&&y<=range.ymax+(range.ymax-range.ymin)*.2){
          const py=mapY(y);
          d+=`${drawing?'L':'M'}${px.toFixed(2)},${py.toFixed(2)}`;
          drawing=true;
        }else{
          drawing=false;
        }
      }

      if(d){
        const path=makeSvg('path',{d,class:'grapher-function'});
        svg.appendChild(path);
      }
      error.textContent='';
    }catch(err){
      error.textContent=err.message||'Could not graph that equation.';
    }

    points.forEach(point=>drawPoint(point));

    svg.setAttribute('aria-label',`Coordinate plane from x ${range.xmin} to ${range.xmax} and y ${range.ymin} to ${range.ymax}.`);
  };

  const addPoint=(x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    if(x<range.xmin||x>range.xmax||y<range.ymin||y>range.ymax){
      error.textContent='That point is outside the current graph range.';
      return;
    }
    points.push({x,y});
    coordinateReadout.textContent=`Last point: (${Number(x.toFixed(2))}, ${Number(y.toFixed(2))})`;
    error.textContent='';
    drawPoint(points.at(-1),true);
  };

  svg.addEventListener('click',event=>{
    if(event.target.closest?.('.grapher-point'))return;
    // Account for the SVG letterboxing as the controls expand or collapse.
    const matrix=svg.getScreenCTM();if(!matrix)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const px=point.x,py=point.y;
    if(px<pad||px>W-pad||py<pad||py>H-pad)return;
    addPoint(unmapX(px),unmapY(py));
  });

  addPointButton.addEventListener('click',()=>addPoint(Number(pointX.value),Number(pointY.value)));
  clearPoints.addEventListener('click',()=>{
    points=[];
    coordinateReadout.textContent='Click the plane to place points';
    svg.querySelectorAll('.grapher-point').forEach(node=>node.remove());
  });

  const graphEquation=()=>{
    equation=equationInput.value.trim()||'x';
    render();
  };
  graphButton.addEventListener('click',graphEquation);
  equationInput.addEventListener('keydown',event=>{
    if(event.key==='Enter'){event.preventDefault();graphEquation();}
  });

  applyRange.addEventListener('click',()=>{
    const next={
      xmin:Number(xminInput.value),xmax:Number(xmaxInput.value),
      ymin:Number(yminInput.value),ymax:Number(ymaxInput.value)
    };
    if(!Object.values(next).every(Number.isFinite)||next.xmin>=next.xmax||next.ymin>=next.ymax){
      error.textContent='Use valid minimum and maximum values.';
      return;
    }
    range=next;
    points=points.filter(p=>p.x>=range.xmin&&p.x<=range.xmax&&p.y>=range.ymin&&p.y<=range.ymax);
    error.textContent='';
    render();
  });

  m.querySelector('.grapher-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.grapher-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.grapher-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({range:{...range},points:points.map(point=>({...point})),equation});
  m._boardSetState=state=>{
    if(!state)return;
    if(state.range&&['xmin','xmax','ymin','ymax'].every(key=>Number.isFinite(Number(state.range[key])))){
      range={xmin:Number(state.range.xmin),xmax:Number(state.range.xmax),ymin:Number(state.range.ymin),ymax:Number(state.range.ymax)};
      xminInput.value=String(range.xmin);xmaxInput.value=String(range.xmax);yminInput.value=String(range.ymin);ymaxInput.value=String(range.ymax);
    }
    points=Array.isArray(state.points)?state.points.filter(point=>Number.isFinite(Number(point.x))&&Number.isFinite(Number(point.y))).map(point=>({x:Number(point.x),y:Number(point.y)})):[];
    equation=typeof state.equation==='string'?state.equation:'x';
    equationInput.value=equation;
    render();
  };

  render();
}

;
function setupPeriodicTable(m){
  const grid=m.querySelector('.periodic-grid');
  const legend=m.querySelector('.periodic-legend');
  const detail=m.querySelector('.periodic-detail');
  const closeButton=m.querySelector('.periodic-detail-close');
  const symbolEl=m.querySelector('.periodic-detail-symbol');
  const numberEl=m.querySelector('.periodic-detail-number');
  const nameEl=m.querySelector('.periodic-detail-name');
  const categoryEl=m.querySelector('.periodic-detail-category');
  const facts=m.querySelector('.periodic-detail-facts');

  const categoryOrder=[
    'Alkali metal','Alkaline earth metal','Transition metal','Post-transition metal',
    'Metalloid','Reactive nonmetal','Halogen','Noble gas','Lanthanide','Actinide'
  ];

  const openElement=element=>{
    symbolEl.textContent=element.symbol;
    symbolEl.dataset.category=element.categoryKey;
    numberEl.textContent=`Atomic number ${element.n}`;
    nameEl.textContent=element.name;
    categoryEl.textContent=element.category;

    const group=element.group===null?'f-block':`Group ${element.group}`;
    facts.replaceChildren();

    [
      ['Atomic mass',element.mass],
      ['Period',String(element.period)],
      ['Group',group],
      ['Block',`${element.block}-block`]
    ].forEach(([label,value])=>{
      const item=document.createElement('div');
      const small=document.createElement('span');
      small.textContent=label;
      const strong=document.createElement('strong');
      strong.textContent=value;
      item.append(small,strong);
      facts.appendChild(item);
    });

    detail.hidden=false;
    detail.classList.remove('periodic-detail-pop');
    void detail.offsetWidth;
    detail.classList.add('periodic-detail-pop');
  };

  PERIODIC_ELEMENTS.forEach(element=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='periodic-element';
    button.dataset.category=element.categoryKey;
    button.style.gridRow=String(element.row);
    button.style.gridColumn=String(element.col);
    button.setAttribute('aria-label',`${element.name}, atomic number ${element.n}`);

    const number=document.createElement('span');
    number.className='periodic-element-number';
    number.textContent=String(element.n);

    const symbol=document.createElement('strong');
    symbol.textContent=element.symbol;

    const name=document.createElement('span');
    name.className='periodic-element-name';
    name.textContent=element.name;

    button.append(number,symbol,name);
    button.addEventListener('click',()=>openElement(element));
    grid.appendChild(button);
  });

  categoryOrder.forEach(category=>{
    const sample=PERIODIC_ELEMENTS.find(element=>element.category===category);
    if(!sample)return;

    const item=document.createElement('span');
    item.className='periodic-legend-item';

    const swatch=document.createElement('i');
    swatch.dataset.category=sample.categoryKey;

    const text=document.createElement('span');
    text.textContent=category;

    item.append(swatch,text);
    legend.appendChild(item);
  });

  closeButton.addEventListener('click',()=>{detail.hidden=true;});
  detail.addEventListener('keydown',event=>{
    if(event.key==='Escape')detail.hidden=true;
  });

  m.querySelector('.periodic-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.periodic-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
}

;
function setupMoney(m){
  const workspaceEl=m.querySelector('.money-workspace');
  const palette=m.querySelector('.money-palette');
  const totalEl=m.querySelector('.money-total');
  const toggleTotal=m.querySelector('.money-toggle-total');
  const countEl=m.querySelector('.money-count');
  const clearButton=m.querySelector('.money-clear');
  const empty=m.querySelector('.money-workspace-empty');
  const pieceDeleteZone=m.querySelector('.money-piece-delete-zone');

  const denominations=[
    {id:'penny',label:'Penny',cents:1,src:'assets/money/penny.png'},
    {id:'nickel',label:'Nickel',cents:5,src:'assets/money/nickle.png'},
    {id:'dime',label:'Dime',cents:10,src:'assets/money/dime.png'},
    {id:'quarter',label:'Quarter',cents:25,src:'assets/money/quarter.png'},
    {id:'half-dollar',label:'Half Dollar',cents:50,src:'assets/money/half dollar.png'},
    {id:'dollar',label:'Dollar',cents:100,src:'assets/money/dollar.png'}
  ];

  let pieces=[];
  let nextId=0;
  let totalVisible=true;
  let paletteDragId='';

  const denom=id=>denominations.find(item=>item.id===id);

  const workspacePoint=(clientX,clientY)=>{
    const rect=workspaceEl.getBoundingClientRect();
    const scaleX=rect.width>0?workspaceEl.clientWidth/rect.width:1;
    const scaleY=rect.height>0?workspaceEl.clientHeight/rect.height:1;
    return{
      x:(clientX-rect.left)*scaleX,
      y:(clientY-rect.top)*scaleY
    };
  };

  const pieceSize=denomId=>denomId==='dollar'?{width:104,height:82}:{width:78,height:78};

  const updateSummary=()=>{
    const cents=pieces.reduce((sum,piece)=>sum+(denom(piece.denom)?.cents||0),0);
    totalEl.textContent=`$${(cents/100).toFixed(2)}`;
    totalEl.classList.toggle('is-hidden',!totalVisible);
    clearButton.disabled=pieces.length===0;
    toggleTotal.setAttribute('aria-pressed',String(totalVisible));
    toggleTotal.textContent=totalVisible?'Hide Total':'Show Total';
    countEl.textContent=`${pieces.length} ${pieces.length===1?'piece':'pieces'}`;
    empty.hidden=pieces.length>0;
  };

  const clampPiece=(piece,el)=>{
    const w=el?.offsetWidth||76;
    const h=el?.offsetHeight||76;
    piece.x=Math.max(0,Math.min(workspaceEl.clientWidth-w,piece.x));
    piece.y=Math.max(0,Math.min(workspaceEl.clientHeight-h,piece.y));
  };

  const addPiece=(denomId,x=null,y=null)=>{
    const d=denom(denomId);
    if(!d)return;

    const size=pieceSize(denomId);
    if(x===null||y===null){
      const occupied=pieces.map(p=>{
        const {width:w,height:h}=pieceSize(p.denom);
        return {x:p.x,y:p.y,w,h};
      });
      ({x,y}=TeacherTilesMathControls.placement(workspaceEl.clientWidth,workspaceEl.clientHeight,size.width,size.height,occupied));
    }
    const piece={id:++nextId,denom:denomId,x,y};
    piece.x=Math.max(0,Math.min(workspaceEl.clientWidth-size.width,x));
    piece.y=Math.max(0,Math.min(workspaceEl.clientHeight-size.height,y));
    pieces.push(piece);
    renderPieces();
    workspaceEl.querySelector(`[data-money-piece="${piece.id}"]`).classList.add('math-piece-new');
    playUiSfx('money',1,m);
  };

  const renderPieces=()=>{
    workspaceEl.querySelectorAll('.money-piece').forEach(el=>el.remove());

    pieces.forEach(piece=>{
      const d=denom(piece.denom);
      const el=document.createElement('button');
      el.type='button';
      el.className=`money-piece money-piece--${piece.denom}`;
      el.dataset.moneyPiece=String(piece.id);
      el.style.left=`${piece.x}px`;
      el.style.top=`${piece.y}px`;
      el.title=`${d.label} · drag to move · double-click to remove`;
      el.setAttribute('aria-label',`${d.label}. Drag to move. Double click to remove.`);

      const img=document.createElement('img');
      img.src=d.src;
      img.alt=d.label;
      img.draggable=false;
      el.appendChild(img);

      let dragging=false;
      let offsetX=0;
      let offsetY=0;

      el.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;
        event.stopPropagation();
        dragging=true;
        const point=workspacePoint(event.clientX,event.clientY);
        offsetX=point.x-piece.x;
        offsetY=point.y-piece.y;
        el.setPointerCapture(event.pointerId);
        el.classList.add('is-dragging');
        m.classList.add('is-dragging-money-piece');
      });

      el.addEventListener('pointermove',event=>{
        if(!dragging)return;
        const point=workspacePoint(event.clientX,event.clientY);
        piece.x=point.x-offsetX;
        piece.y=point.y-offsetY;
        clampPiece(piece,el);
        el.style.left=`${piece.x}px`;
        el.style.top=`${piece.y}px`;
        const deleteRect=pieceDeleteZone.getBoundingClientRect();
        const overDelete=event.clientX>=deleteRect.left&&event.clientX<=deleteRect.right&&event.clientY>=deleteRect.top&&event.clientY<=deleteRect.bottom;
        pieceDeleteZone.classList.toggle('is-armed',overDelete);
      });

      const stopDrag=(event,{cancelled=false}={})=>{
        if(!dragging)return;
        dragging=false;
        el.classList.remove('is-dragging');
        try{el.releasePointerCapture(event.pointerId)}catch{}
        const shouldDelete=!cancelled&&pieceDeleteZone.classList.contains('is-armed');
        pieceDeleteZone.classList.remove('is-armed');
        m.classList.remove('is-dragging-money-piece');
        if(shouldDelete){
          pieces=pieces.filter(item=>item.id!==piece.id);
          renderPieces();
        }
      };

      el.addEventListener('pointerup',stopDrag);
      el.addEventListener('pointercancel',event=>stopDrag(event,{cancelled:true}));

      el.addEventListener('dblclick',event=>{
        event.stopPropagation();
        pieces=pieces.filter(item=>item.id!==piece.id);
        renderPieces();
      });

      workspaceEl.appendChild(el);
    });

    updateSummary();
  };

  denominations.forEach(d=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='money-palette-item';
    button.dataset.denom=d.id;
    button.setAttribute('aria-label',`Add a ${d.label}`);

    const img=document.createElement('img');
    img.src=d.src;
    img.alt='';
    img.className='money-palette-piece';
    img.draggable=true;

    const text=document.createElement('span');
    const label=document.createElement('strong');
    label.textContent=d.label;
    const value=document.createElement('small');
    value.textContent=d.cents>=100?'$1.00':`${d.cents}¢`;
    text.append(label,value);

    button.append(img,text);

    button.addEventListener('click',()=>addPiece(d.id));
    img.addEventListener('dragstart',event=>{
      event.stopPropagation();
      paletteDragId=d.id;
      event.dataTransfer?.clearData();
      event.dataTransfer?.setData('text/plain',d.id);
      if(event.dataTransfer)event.dataTransfer.effectAllowed='copy';
    });
    img.addEventListener('dragend',()=>{paletteDragId='';});

    palette.appendChild(button);
  });

  workspaceEl.addEventListener('dragover',event=>{
    event.preventDefault();
    workspaceEl.classList.add('is-drop-target');
    if(event.dataTransfer)event.dataTransfer.dropEffect='copy';
  });

  workspaceEl.addEventListener('dragleave',event=>{
    if(!workspaceEl.contains(event.relatedTarget))workspaceEl.classList.remove('is-drop-target');
  });

  workspaceEl.addEventListener('drop',event=>{
    event.preventDefault();
    event.stopPropagation();
    workspaceEl.classList.remove('is-drop-target');

    const id=paletteDragId||event.dataTransfer?.getData('text/plain');
    if(!denom(id))return;

    const point=workspacePoint(event.clientX,event.clientY);
    const size=pieceSize(id);
    addPiece(id,point.x-size.width/2,point.y-size.height/2);
  });

  toggleTotal.addEventListener('click',()=>{
    totalVisible=!totalVisible;
    updateSummary();
  });

  clearButton.addEventListener('click',()=>{
    pieces=[];
    renderPieces();
  });

  m.querySelector('.money-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.money-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.money-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  const ro=new ResizeObserver(()=>{
    pieces.forEach(piece=>{
      const el=workspaceEl.querySelector(`[data-money-piece="${piece.id}"]`);
      if(el){
        clampPiece(piece,el);
        el.style.left=`${piece.x}px`;
        el.style.top=`${piece.y}px`;
      }
    });
  });
  ro.observe(workspaceEl);

  m._boardGetState=()=>({pieces:pieces.map(piece=>({...piece})),totalVisible});
  m._boardSetState=state=>{
    if(!state)return;
    pieces=Array.isArray(state.pieces)?state.pieces.filter(piece=>denom(piece.denom)).map((piece,index)=>({
      id:index+1,
      denom:piece.denom,
      x:Number(piece.x)||0,
      y:Number(piece.y)||0
    })):[];
    nextId=pieces.length;
    totalVisible=state.totalVisible!==false;
    renderPieces();
  };

  const prior=m._cleanup;
  m._cleanup=()=>{
    prior?.();
    ro.disconnect();
  };

  renderPieces();
}

;
function setupPatternMaker(m){
  const board=m.querySelector('.pattern-maker-board');
  const palette=m.querySelector('.pattern-maker-palette');
  const typeSelect=m.querySelector('.pattern-maker-type');
  const lengthSelect=m.querySelector('.pattern-maker-length');
  const applyButton=m.querySelector('.pattern-maker-apply');
  const addRowButton=m.querySelector('.pattern-maker-add-row');
  const clearButton=m.querySelector('.pattern-maker-clear');
  const colors=[
    {id:'red',label:'Red',value:'#ef4b45'},{id:'orange',label:'Orange',value:'#f58a3c'},
    {id:'yellow',label:'Yellow',value:'#f2cf45'},{id:'green',label:'Green',value:'#32a875'},
    {id:'blue',label:'Blue',value:'#3978cf'},{id:'purple',label:'Purple',value:'#8b5bc7'},
    {id:'pink',label:'Pink',value:'#e96f9e'},{id:'teal',label:'Teal',value:'#2aa8ad'}
  ];
  const patterns={ab:[0,1],aab:[0,0,1],abb:[0,1,1],abc:[0,1,2],abbc:[0,1,1,2]};
  let length=12;
  let rows=[Array(length).fill(''),Array(length).fill('')];
  let selectedColor='red';
  let painting=false;

  const colorById=id=>colors.find(color=>color.id===id);
  const normalizeRows=input=>{
    const source=Array.isArray(input)&&input.length?input.slice(0,4):[[]];
    return source.map(row=>Array.from({length},(_,index)=>colorById(row?.[index])?row[index]:''));
  };
  const notify=reason=>notifyBoardChanged(`pattern-maker-${reason}`);

  const paint=(rowIndex,cellIndex)=>{
    if(!rows[rowIndex]||cellIndex<0||cellIndex>=length)return;
    if(rows[rowIndex][cellIndex]===selectedColor)return;
    rows[rowIndex][cellIndex]=selectedColor;
    const cell=board.querySelector(`[data-pattern-row="${rowIndex}"][data-pattern-cell="${cellIndex}"]`);
    if(cell){
      const color=colorById(selectedColor);
      cell.classList.remove('pattern-built');
      cell.style.removeProperty('animation-delay');
      cell.dataset.color=selectedColor;
      cell.style.setProperty('--pattern-cell-color',color.value);
      cell.setAttribute('aria-label',`Row ${rowIndex+1}, square ${cellIndex+1}, ${color.label}`);
    }
  };

  const renderBoard=()=>{
    board.replaceChildren();
    rows.forEach((row,rowIndex)=>{
      const line=document.createElement('div');
      line.className='pattern-maker-row';
      const label=document.createElement('span');
      label.className='pattern-maker-row-label';
      label.textContent=`${rowIndex+1}`;
      const cells=document.createElement('div');
      cells.className='pattern-maker-cells';
      cells.style.gridTemplateColumns=`repeat(${length},minmax(18px,1fr))`;
      row.forEach((colorId,cellIndex)=>{
        const cell=document.createElement('button');
        cell.type='button';
        cell.className='pattern-maker-cell';
        cell.dataset.patternRow=String(rowIndex);
        cell.dataset.patternCell=String(cellIndex);
        cell.dataset.color=colorId;
        cell.style.setProperty('--pattern-cell-color',colorById(colorId)?.value||'transparent');
        cell.setAttribute('aria-label',`Row ${rowIndex+1}, square ${cellIndex+1}${colorId?`, ${colorById(colorId)?.label}`:''}`);
        cell.addEventListener('click',()=>{paint(rowIndex,cellIndex);notify('paint')});
        cell.addEventListener('contextmenu',event=>{
          event.preventDefault();event.stopPropagation();rows[rowIndex][cellIndex]='';
          cell.dataset.color='';
          cell.style.removeProperty('--pattern-cell-color');
          cell.setAttribute('aria-label',`Row ${rowIndex+1}, square ${cellIndex+1}`);
          notify('erase');
        });
        cells.appendChild(cell);
      });
      const remove=document.createElement('button');
      remove.type='button';
      remove.className='pattern-maker-remove-row';
      remove.textContent='×';
      remove.title='Remove row';
      remove.setAttribute('aria-label',`Remove pattern row ${rowIndex+1}`);
      remove.disabled=rows.length<=1;
      remove.addEventListener('click',()=>{if(rows.length<=1)return;rows.splice(rowIndex,1);renderBoard();notify('row')});
      line.append(label,cells,remove);
      board.appendChild(line);
    });
    addRowButton.disabled=rows.length>=4;
  };

  colors.forEach(color=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='pattern-maker-color';
    button.dataset.patternColor=color.id;
    button.style.setProperty('--pattern-swatch',color.value);
    button.title=color.label;
    button.setAttribute('aria-label',`Use ${color.label}`);
    button.addEventListener('click',()=>{
      selectedColor=color.id;
      palette.querySelectorAll('.pattern-maker-color').forEach(item=>item.classList.toggle('is-selected',item===button));
      notify('color');
    });
    palette.appendChild(button);
  });
  palette.querySelector('[data-pattern-color="red"]')?.classList.add('is-selected');

  board.addEventListener('pointerdown',event=>{
    const cell=event.target.closest('.pattern-maker-cell');
    if(!cell||event.button!==0)return;
    event.preventDefault();event.stopPropagation();painting=true;
    paint(Number(cell.dataset.patternRow),Number(cell.dataset.patternCell));
    try{board.setPointerCapture(event.pointerId)}catch{}
  });
  board.addEventListener('pointermove',event=>{
    if(!painting)return;
    const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest('.pattern-maker-cell');
    if(cell&&board.contains(cell))paint(Number(cell.dataset.patternRow),Number(cell.dataset.patternCell));
  });
  const stopPainting=event=>{
    if(!painting)return;
    painting=false;
    try{board.releasePointerCapture(event.pointerId)}catch{}
    notify('paint');
  };
  board.addEventListener('pointerup',stopPainting);
  board.addEventListener('pointercancel',stopPainting);

  const applyPattern=()=>{
    const sequence=patterns[typeSelect.value];
    if(!sequence)return;
    const start=Math.max(0,colors.findIndex(color=>color.id===selectedColor));
    const patternColors=[colors[start],colors[(start+1)%colors.length],colors[(start+2)%colors.length]];
    rows=rows.map(()=>Array.from({length},(_,index)=>patternColors[sequence[index%sequence.length]].id));
    renderBoard();
    board.querySelectorAll('.pattern-maker-cell').forEach(cell=>{
      cell.classList.add('pattern-built');
      cell.style.animationDelay=Number(cell.dataset.patternCell)*18+'ms';
    });
    notify('preset');
  };
  applyButton.addEventListener('click',applyPattern);
  typeSelect.addEventListener('change',()=>{applyButton.disabled=typeSelect.value==='free';notify('type')});
  lengthSelect.addEventListener('change',()=>{
    length=[8,12,16,20].includes(Number(lengthSelect.value))?Number(lengthSelect.value):12;
    rows=normalizeRows(rows);renderBoard();notify('length');
  });
  addRowButton.addEventListener('click',()=>{if(rows.length<4){rows.push(Array(length).fill(''));renderBoard();notify('row')}});
  clearButton.addEventListener('click',()=>{rows=rows.map(()=>Array(length).fill(''));renderBoard();notify('clear')});
  m.querySelector('.pattern-maker-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.pattern-maker-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.pattern-maker-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({length,rows:rows.map(row=>[...row]),selectedColor,patternType:typeSelect.value});
  m._boardSetState=state=>{
    if(!state)return;
    length=[8,12,16,20].includes(Number(state.length))?Number(state.length):12;
    lengthSelect.value=String(length);
    selectedColor=colorById(state.selectedColor)?state.selectedColor:'red';
    typeSelect.value=state.patternType in patterns||state.patternType==='free'?state.patternType:'free';
    applyButton.disabled=typeSelect.value==='free';
    rows=normalizeRows(state.rows);
    palette.querySelectorAll('.pattern-maker-color').forEach(item=>item.classList.toggle('is-selected',item.dataset.patternColor===selectedColor));
    renderBoard();
  };
  applyButton.disabled=true;
  renderBoard();
}

;
// Shared drop target for movable pieces. Hit-test the release position in screen coordinates.
function manipulativeTrash(parent) {
  const zone=document.createElement('div');
  zone.className='manipulative-trash';
  zone.innerHTML='<b aria-hidden="true">×</b> Drop to Delete';
  zone.hidden=true;
  parent.append(zone);
  const hit=event=>{
    const rect=zone.getBoundingClientRect();
    return !zone.hidden && event.clientX>=rect.left && event.clientX<=rect.right && event.clientY>=rect.top && event.clientY<=rect.bottom;
  };
  const close=()=>{zone.hidden=true;zone.classList.remove('is-armed');};
  return {zone,show(){zone.hidden=false;},move(e){zone.classList.toggle('is-armed',hit(e));},
    finish(e){const remove=e.type!=='pointercancel'&&hit(e);close();return remove;},close};
}

;
const counterColors=['red','blue','yellow','green'];
function counterDisc(color,label){
  const button=document.createElement('button');
  button.type='button';button.className='counter-disc';button.dataset.color=color;
  button.setAttribute('aria-label',label);return button;
}
const counterMaxX=480,counterMaxY=260;
const counterClamp=(n,max)=>Math.max(0,Math.min(max,n));
function counterLayout(state){
  const pieces=(Array.isArray(state?.pieces)?state.pieces:[]).slice(0,200)
    .filter(p=>counterColors.includes(p?.color)&&Number.isFinite(p.x)&&Number.isFinite(p.y))
    .map(({color,x,y})=>({color,x,y}));
  if(!pieces.length)return [];
  // Older boards stored unrestricted offsets from the palette. Fit the whole group into the work area.
  if(state.layoutVersion!==2){
    const xs=pieces.map(p=>p.x),ys=pieces.map(p=>p.y);
    const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
    const scale=Math.min(1,counterMaxX/(width||1),counterMaxY/(height||1));
    for(const p of pieces){
      p.x=(counterMaxX-width*scale)/2+(p.x-left)*scale;
      p.y=(counterMaxY-height*scale)/2+(p.y-top)*scale;
    }
  }
  for(const p of pieces){p.x=counterClamp(p.x,counterMaxX);p.y=counterClamp(p.y,counterMaxY);}
  return pieces;
}
function positionCounter(disc,piece){
  disc.style.left=(piece.x/counterMaxX*100)+'%';
  disc.style.top=(piece.y/counterMaxY*100)+'%';
}
function renderCounterPreview(tile,state){
  const area=tile.querySelector('.counter-pieces'),palette=tile.querySelector('.counter-palette');
  if(!palette.childElementCount)palette.replaceChildren(...counterColors.map(color=>counterDisc(color,'Add '+color+' counter')));
  area.replaceChildren();
  for(const piece of counterLayout(state)){
    const disc=counterDisc(piece.color,piece.color+' counter');
    positionCounter(disc,piece);area.append(disc);
  }
}
function setupCounters(tile){
  const area=tile.querySelector('.counter-pieces'),palette=tile.querySelector('.counter-palette');
  const stage=tile.querySelector('.counter-stage'),trash=manipulativeTrash(stage);
  stage.addEventListener('pointerdown',event=>event.stopPropagation());
  let pieces=[],drag=null;
  const notify=()=>notifyBoardChanged('counters');
  function render(){renderCounterPreview(tile,{layoutVersion:2,pieces});}
  function local(event){
    const rect=area.getBoundingClientRect();
    return {x:(event.clientX-rect.left)*counterMaxX/rect.width,y:(event.clientY-rect.top)*counterMaxY/rect.height};
  }
  function add(color,point){
    if(pieces.length>=200)return;
    const slot=pieces.length%40;
    pieces.push({color,...(point||{x:64+(slot%8)*48,y:46+Math.floor(slot/8)*42})});
    render();
    area.lastElementChild.classList.add('math-piece-new');
    return true;
  }
  function dropPoint(e,dx=0,dy=0){
    const at=local(e);
    return {x:counterClamp(Math.round(at.x-dx),counterMaxX),y:counterClamp(Math.round(at.y-dy),counterMaxY)};
  }
  function follow(preview,e){
    preview.style.left=e.clientX+'px';
    preview.style.top=e.clientY+'px';
  }
  function down(e){
    const disc=e.target.closest('.counter-disc');
    if(!disc||drag||e.button!==0)return;
    e.stopPropagation();e.preventDefault();
    if(palette.contains(disc)){
      if(pieces.length>=200)return;
      const preview=document.createElement('span'),size=disc.getBoundingClientRect();
      preview.className='counter-disc counter-drag-preview';
      preview.dataset.color=disc.dataset.color;
      if(tile.dataset.tileSkin==='counters-bears')preview.dataset.tileSkin='counters-bears';
      preview.setAttribute('aria-hidden','true');
      preview.setAttribute('popover','manual');
      preview.style.width=size.width+'px';preview.style.height=size.height+'px';
      follow(preview,e);
      (document.fullscreenElement||document.body).append(preview);
      preview.showPopover?.();
      drag={id:e.pointerId,preview,color:disc.dataset.color,startX:e.clientX,startY:e.clientY,moved:false};
    }else{
      const piece=pieces[[...area.children].indexOf(disc)];
      if(!piece)return;
      const at=local(e);
      drag={id:e.pointerId,piece,disc,dx:at.x-piece.x,dy:at.y-piece.y,startX:e.clientX,startY:e.clientY,moved:false};
      trash.show();
    }
    tile.setPointerCapture(e.pointerId);
  }
  palette.addEventListener('pointerdown',down);area.addEventListener('pointerdown',down);
  tile.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>=3)drag.moved=true;
    if(drag.preview){
      follow(drag.preview,e);
    }else{
      positionCounter(drag.disc,dropPoint(e,drag.dx,drag.dy));trash.move(e);
    }
  });
  function clearDrag(){
    if(!drag)return;
    const current=drag;drag=null;
    current.preview?.remove();
    trash.close();
    if(tile.hasPointerCapture(current.id))tile.releasePointerCapture(current.id);
    if(current.piece)positionCounter(current.disc,current.piece);
  }
  tile.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const current=drag;
    if(current.preview){
      const rect=stage.getBoundingClientRect();
      const inside=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom;
      const tap=!current.moved&&Math.hypot(e.clientX-current.startX,e.clientY-current.startY)<3;
      clearDrag();
      if((inside||tap)&&add(current.color,inside?dropPoint(e):null))notify();
    }else{
      const remove=trash.finish(e)&&current.moved,point=dropPoint(e,current.dx,current.dy);
      clearDrag();
      if(remove){pieces=pieces.filter(p=>p!==current.piece);render();}
      else{Object.assign(current.piece,point);positionCounter(current.disc,current.piece);}
      notify();
    }
  });
  for(const type of ['pointercancel','lostpointercapture']){
    tile.addEventListener(type,e=>{if(drag?.id===e.pointerId)clearDrag();});
  }
  palette.addEventListener('click',e=>{if(!e.detail&&e.target.matches('.counter-disc')&&add(e.target.dataset.color))notify();});
  area.addEventListener('keydown',e=>{
    const index=[...area.children].indexOf(e.target);if(index<0)return;
    const delta={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];
    if(delta){pieces[index].x=counterClamp(pieces[index].x+delta[0],counterMaxX);pieces[index].y=counterClamp(pieces[index].y+delta[1],counterMaxY);}
    else if(['Backspace','Delete'].includes(e.key))pieces.splice(index,1);else return;
    e.preventDefault();e.stopPropagation();render();(area.children[index]||palette.firstElementChild)?.focus();notify();
  });
  tile._boardGetState=()=>({layoutVersion:2,pieces:pieces.map(p=>({...p}))});
  tile._boardSetState=state=>{
    clearDrag();pieces=counterLayout(state);
    render();
  };
  const cleanup=tile._cleanup;
  tile._cleanup=()=>{clearDrag();cleanup?.();};
  render();
}

;
function setupShapeManipulatives(m){
  const workspaceEl=m.querySelector('.shape-manipulatives-workspace');
  const palette=m.querySelector('.shape-manipulatives-palette');
  const countEl=m.querySelector('.shape-manipulatives-count');
  const empty=m.querySelector('.shape-manipulatives-empty');
  const rotateButton=m.querySelector('.shape-manipulatives-rotate');
  const deleteButton=m.querySelector('.shape-manipulatives-delete');
  const clearButton=m.querySelector('.shape-manipulatives-clear');
  const trash=manipulativeTrash(workspaceEl);
  const SIDE=64;
  const TRI_HEIGHT=Math.sqrt(3)*SIDE/2;
  const TAN_WIDTH=2*SIDE*Math.cos(Math.PI/12);
  const TAN_HEIGHT=2*SIDE*Math.sin(Math.PI/12);
  // Every polygon is derived from the same 64px edge. This is what lets a
  // triangle, rhombus, trapezoid, and hexagon meet without visible gaps.
  const definitions=[
    {id:'triangle',label:'Triangle',color:'#15966f',width:SIDE,height:TRI_HEIGHT,vertices:[[SIDE/2,0],[SIDE,TRI_HEIGHT],[0,TRI_HEIGHT]]},
    {id:'square',label:'Square',color:'#ef6547',width:SIDE,height:SIDE,vertices:[[0,0],[SIDE,0],[SIDE,SIDE],[0,SIDE]]},
    {id:'hexagon',label:'Hexagon',color:'#f0ca35',width:SIDE*2,height:TRI_HEIGHT*2,vertices:[[SIDE/2,0],[SIDE*1.5,0],[SIDE*2,TRI_HEIGHT],[SIDE*1.5,TRI_HEIGHT*2],[SIDE/2,TRI_HEIGHT*2],[0,TRI_HEIGHT]]},
    {id:'trapezoid',label:'Trapezoid',color:'#ed463d',width:SIDE*2,height:TRI_HEIGHT,vertices:[[SIDE/2,0],[SIDE*1.5,0],[SIDE*2,TRI_HEIGHT],[0,TRI_HEIGHT]]},
    {id:'rhombus-blue',label:'Blue rhombus',color:'#315fae',width:SIDE*1.5,height:TRI_HEIGHT,vertices:[[SIDE/2,0],[SIDE*1.5,0],[SIDE,TRI_HEIGHT],[0,TRI_HEIGHT]]},
    {id:'rhombus-tan',label:'Tan rhombus',color:'#d4ae6c',width:TAN_WIDTH,height:TAN_HEIGHT,vertices:[[TAN_WIDTH/2,0],[TAN_WIDTH,TAN_HEIGHT/2],[TAN_WIDTH/2,TAN_HEIGHT],[0,TAN_HEIGHT/2]]}
  ];
  let pieces=[];
  let nextId=0;
  let selectedId=0;
  let paletteDragType='';
  let paletteDragImage=null;
  const definition=id=>definitions.find(item=>item.id===id);
  const clearPaletteDragImage=()=>{paletteDragImage?.remove();paletteDragImage=null};
  const createPaletteDragImage=def=>{
    const padding=10;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(def.width+padding*2);canvas.height=Math.ceil(def.height+padding*2);
    canvas.style.position='fixed';canvas.style.left='-10000px';canvas.style.top='-10000px';canvas.style.pointerEvents='none';
    const ctx=canvas.getContext('2d');if(!ctx)return canvas;
    const traceShape=()=>{
      ctx.beginPath();def.vertices.forEach(([x,y],index)=>index?ctx.lineTo(x+padding,y+padding):ctx.moveTo(x+padding,y+padding));ctx.closePath();
    };
    ctx.save();ctx.shadowColor='rgba(15,23,42,.3)';ctx.shadowBlur=8;ctx.shadowOffsetY=4;traceShape();ctx.fillStyle=def.color;ctx.fill();ctx.restore();
    const gradient=ctx.createLinearGradient(padding,padding,padding+def.width,padding+def.height);
    gradient.addColorStop(0,'rgba(255,255,255,.38)');gradient.addColorStop(.42,'rgba(255,255,255,.04)');gradient.addColorStop(1,'rgba(0,0,0,.22)');
    traceShape();ctx.fillStyle=def.color;ctx.fill();ctx.fillStyle=gradient;ctx.fill();
    return canvas;
  };
  const selectedPiece=()=>pieces.find(piece=>piece.id===selectedId);
  const notify=reason=>notifyBoardChanged(`shape-manipulatives-${reason}`);
  const workspacePoint=(clientX,clientY)=>{
    const rect=workspaceEl.getBoundingClientRect();
    return{x:(clientX-rect.left)*(workspaceEl.clientWidth/Math.max(1,rect.width)),y:(clientY-rect.top)*(workspaceEl.clientHeight/Math.max(1,rect.height))};
  };
  const clampPiece=piece=>{
    const def=definition(piece.type);if(!def)return;
    piece.x=clamp(Number(piece.x)||0,0,Math.max(0,workspaceEl.clientWidth-def.width));
    piece.y=clamp(Number(piece.y)||0,0,Math.max(0,workspaceEl.clientHeight-def.height));
  };
  const worldVertices=(piece,def=definition(piece.type))=>{
    if(!def)return[];
    const radians=(Number(piece.rotation)||0)*Math.PI/180;
    const cosine=Math.cos(radians),sine=Math.sin(radians),cx=def.width/2,cy=def.height/2;
    return def.vertices.map(([x,y])=>({
      x:piece.x+cx+(x-cx)*cosine-(y-cy)*sine,
      y:piece.y+cy+(x-cx)*sine+(y-cy)*cosine
    }));
  };
  const polygonEdges=piece=>{
    const vertices=worldVertices(piece);const edges=[];
    vertices.forEach((start,index)=>{
      const end=vertices[(index+1)%vertices.length];
      const length=Math.hypot(end.x-start.x,end.y-start.y);
      const sections=Math.max(1,Math.round(length/SIDE));
      for(let part=0;part<sections;part++)edges.push({
        a:{x:start.x+(end.x-start.x)*part/sections,y:start.y+(end.y-start.y)*part/sections},
        b:{x:start.x+(end.x-start.x)*(part+1)/sections,y:start.y+(end.y-start.y)*(part+1)/sections},
        length:length/sections
      });
    });
    return edges;
  };
  const snapTranslation=piece=>{
    let best=null;
    const movingEdges=polygonEdges(piece);
    pieces.filter(other=>other.id!==piece.id).forEach(other=>{
      polygonEdges(other).forEach(target=>movingEdges.forEach(moving=>{
        if(Math.abs(moving.length-target.length)>1.5)return;
        const movingDx=(moving.b.x-moving.a.x)/moving.length,movingDy=(moving.b.y-moving.a.y)/moving.length;
        const targetDx=(target.b.x-target.a.x)/target.length,targetDy=(target.b.y-target.a.y)/target.length;
        if(movingDx*targetDx+movingDy*targetDy>-.965)return;
        const dx=((target.b.x-moving.a.x)+(target.a.x-moving.b.x))/2;
        const dy=((target.b.y-moving.a.y)+(target.a.y-moving.b.y))/2;
        const distance=Math.hypot(dx,dy);if(distance>22)return;
        const residual=Math.hypot(moving.a.x+dx-target.b.x,moving.a.y+dy-target.b.y)+Math.hypot(moving.b.x+dx-target.a.x,moving.b.y+dy-target.a.y);
        if(residual>3)return;
        const translated=worldVertices(piece).map(point=>({x:point.x+dx,y:point.y+dy}));
        if(translated.some(point=>point.x<-.5||point.y<-.5||point.x>workspaceEl.clientWidth+.5||point.y>workspaceEl.clientHeight+.5))return;
        const score=distance+residual*2;
        if(!best||score<best.score)best={dx,dy,score};
      }));
    });
    return best;
  };
  const snapPiece=piece=>{
    const translation=snapTranslation(piece);if(!translation)return false;
    piece.x+=translation.dx;piece.y+=translation.dy;return true;
  };
  const syncPieceElement=(piece,el)=>{
    if(!el)return;
    el.style.left=`${piece.x}px`;el.style.top=`${piece.y}px`;el.style.transform=`rotate(${Number(piece.rotation)||0}deg)`;
  };
  const pulseSnap=el=>{
    if(!el)return;el.classList.remove('is-snapping');void el.offsetWidth;el.classList.add('is-snapping');
    setTimeout(()=>el.classList.remove('is-snapping'),240);
  };
  const updateSummary=()=>{
    countEl.textContent=`${pieces.length} ${pieces.length===1?'piece':'pieces'}`;
    empty.hidden=pieces.length>0;
    const hasSelection=Boolean(selectedPiece());
    rotateButton.disabled=!hasSelection;
    deleteButton.disabled=!hasSelection;
  };
  const selectPiece=id=>{
    selectedId=pieces.some(piece=>piece.id===id)?id:0;
    workspaceEl.querySelectorAll('.shape-manipulative-piece').forEach(el=>el.classList.toggle('is-selected',Number(el.dataset.shapePiece)===selectedId));
    updateSummary();
  };
  const rotateSelected=(amount=30)=>{
    const piece=selectedPiece();if(!piece)return;
    piece.rotation=((Number(piece.rotation)||0)+amount)%360;
    const el=workspaceEl.querySelector(`[data-shape-piece="${piece.id}"]`);
    const snapped=snapPiece(piece);
    syncPieceElement(piece,el);
    // Animate the incremental turn, including the step across 360 degrees.
    if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      el.animate([{rotate:`${-amount}deg`},{rotate:'0deg'}],{duration:190,easing:'cubic-bezier(.2,.82,.25,1)'});
    }
    if(snapped)pulseSnap(el);
    notify('rotate');
  };
  const removeSelected=()=>{
    if(!selectedId)return;
    pieces=pieces.filter(piece=>piece.id!==selectedId);selectedId=0;renderPieces();notify('delete');
  };

  const renderPieces=()=>{
    workspaceEl.querySelectorAll('.shape-manipulative-piece').forEach(el=>el.remove());
    pieces.forEach(piece=>{
      const def=definition(piece.type);if(!def)return;
      clampPiece(piece);
      const el=document.createElement('button');
      el.type='button';
      el.className=`shape-manipulative-piece shape-manipulative-piece--${piece.type}`;
      el.dataset.shapePiece=String(piece.id);
      el.style.left=`${piece.x}px`;el.style.top=`${piece.y}px`;
      el.style.width=`${def.width}px`;el.style.height=`${def.height}px`;
      el.style.transform=`rotate(${Number(piece.rotation)||0}deg)`;
      el.style.setProperty('--pattern-block-color',def.color);
      el.title=`${def.label} · drag to move · double-click to rotate`;
      el.setAttribute('aria-label',`${def.label}. Drag to move. Double click to rotate.`);
      const art=document.createElement('span');art.className='pattern-block-art';
      const rotateHandle=document.createElement('span');rotateHandle.className='shape-manipulative-rotate-handle';rotateHandle.textContent='↻';rotateHandle.setAttribute('aria-hidden','true');
      el.append(art,rotateHandle);
      el.classList.toggle('is-selected',piece.id===selectedId);
      let dragging=false,offsetX=0,offsetY=0;
      el.addEventListener('pointerdown',event=>{
        if(event.button!==0||event.target.closest('.shape-manipulative-rotate-handle'))return;
        event.preventDefault();event.stopPropagation();selectPiece(piece.id);dragging=true;trash.show();
        const point=workspacePoint(event.clientX,event.clientY);offsetX=point.x-piece.x;offsetY=point.y-piece.y;
        try{el.setPointerCapture(event.pointerId)}catch{}el.classList.add('is-dragging');
      });
      el.addEventListener('pointermove',event=>{
        if(!dragging)return;trash.move(event);
        const point=workspacePoint(event.clientX,event.clientY);
        piece.x=Math.round((point.x-offsetX)/4)*4;piece.y=Math.round((point.y-offsetY)/4)*4;clampPiece(piece);
        syncPieceElement(piece,el);
      });
      const stop=event=>{if(!dragging)return;dragging=false;el.classList.remove('is-dragging');try{el.releasePointerCapture(event.pointerId)}catch{}if(trash.finish(event)){selectPiece(piece.id);removeSelected();return;}const snapped=snapPiece(piece);syncPieceElement(piece,el);if(snapped)pulseSnap(el);notify('move')};
      el.addEventListener('pointerup',stop);el.addEventListener('pointercancel',stop);
      let rotating=false,startPointerAngle=0,startRotation=0;
      rotateHandle.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;event.preventDefault();event.stopPropagation();selectPiece(piece.id);rotating=true;
        const rect=el.getBoundingClientRect();startPointerAngle=Math.atan2(event.clientY-(rect.top+rect.height/2),event.clientX-(rect.left+rect.width/2));startRotation=Number(piece.rotation)||0;
        try{rotateHandle.setPointerCapture(event.pointerId)}catch{}
      });
      rotateHandle.addEventListener('pointermove',event=>{
        if(!rotating)return;event.preventDefault();event.stopPropagation();
        const rect=el.getBoundingClientRect();const angle=Math.atan2(event.clientY-(rect.top+rect.height/2),event.clientX-(rect.left+rect.width/2));
        piece.rotation=Math.round((startRotation+(angle-startPointerAngle)*180/Math.PI)/15)*15;syncPieceElement(piece,el);
      });
      const stopRotating=event=>{if(!rotating)return;rotating=false;try{rotateHandle.releasePointerCapture(event.pointerId)}catch{}const snapped=snapPiece(piece);syncPieceElement(piece,el);if(snapped)pulseSnap(el);notify('rotate')};
      rotateHandle.addEventListener('pointerup',stopRotating);rotateHandle.addEventListener('pointercancel',stopRotating);
      el.addEventListener('dblclick',event=>{event.preventDefault();event.stopPropagation();selectPiece(piece.id);rotateSelected()});
      el.addEventListener('keydown',event=>{
        if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();removeSelected();return}
        if(event.key.toLowerCase()==='r'){event.preventDefault();rotateSelected();return}
        const moves={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]};
        if(moves[event.key]){event.preventDefault();piece.x+=moves[event.key][0];piece.y+=moves[event.key][1];clampPiece(piece);syncPieceElement(piece,el);notify('move')}
      });
      workspaceEl.appendChild(el);
    });
    updateSummary();
  };
  const addPiece=(type,x=null,y=null)=>{
    const def=definition(type);if(!def)return;
    if(x===null||y===null){
      const occupied=pieces.map(p=>{
        const vertices=worldVertices(p);
        const xs=vertices.map(v=>v.x),ys=vertices.map(v=>v.y);
        const left=Math.min(...xs),top=Math.min(...ys);
        return {x:left,y:top,w:Math.max(...xs)-left,h:Math.max(...ys)-top};
      });
      ({x,y}=TeacherTilesMathControls.placement(workspaceEl.clientWidth,workspaceEl.clientHeight,def.width,def.height,occupied,30));
    }
    const piece={id:++nextId,type,x,y,rotation:0};
    clampPiece(piece);pieces.push(piece);selectedId=piece.id;renderPieces();
    workspaceEl.querySelector(`[data-shape-piece="${piece.id}"]`).classList.add('math-piece-new');
    playUiSfx('click',1,m);notify('add');
  };

  definitions.forEach(def=>{
    const button=document.createElement('button');button.type='button';button.className='shape-manipulatives-palette-item';button.draggable=true;button.dataset.shapeType=def.id;button.setAttribute('aria-label',`Add ${def.label}`);
    const art=document.createElement('span');art.className=`pattern-block-art pattern-block-art--${def.id}`;art.draggable=false;art.style.setProperty('--pattern-block-color',def.color);
    const label=document.createElement('small');label.textContent=def.label.replace(/ rhombus/i,'');button.append(art,label);
    button.addEventListener('click',()=>addPiece(def.id));
    button.addEventListener('dragstart',event=>{
      event.stopPropagation();paletteDragType=def.id;clearPaletteDragImage();paletteDragImage=createPaletteDragImage(def);document.body.appendChild(paletteDragImage);
      event.dataTransfer?.setData('text/plain',def.id);
      if(event.dataTransfer){event.dataTransfer.effectAllowed='copy';event.dataTransfer.setDragImage(paletteDragImage,paletteDragImage.width/2,paletteDragImage.height/2)}
    });
    button.addEventListener('dragend',()=>{paletteDragType='';clearPaletteDragImage()});palette.appendChild(button);
  });
  workspaceEl.addEventListener('pointerdown',event=>{if(event.target===workspaceEl||event.target===empty)selectPiece(0)});
  workspaceEl.addEventListener('dragover',event=>{event.preventDefault();workspaceEl.classList.add('is-drop-target');if(event.dataTransfer)event.dataTransfer.dropEffect='copy'});
  workspaceEl.addEventListener('dragleave',event=>{if(!workspaceEl.contains(event.relatedTarget))workspaceEl.classList.remove('is-drop-target')});
  workspaceEl.addEventListener('drop',event=>{
    event.preventDefault();event.stopPropagation();workspaceEl.classList.remove('is-drop-target');
    const type=paletteDragType||event.dataTransfer?.getData('text/plain');const def=definition(type);if(!def)return;
    const point=workspacePoint(event.clientX,event.clientY);addPiece(type,point.x-def.width/2,point.y-def.height/2);
  });
  rotateButton.addEventListener('click',()=>rotateSelected());deleteButton.addEventListener('click',removeSelected);
  clearButton.addEventListener('click',()=>{pieces=[];selectedId=0;renderPieces();notify('clear')});
  m.querySelector('.shape-manipulatives-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.shape-manipulatives-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.shape-manipulatives-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  // Keep focus and pointer capture while the palette animates the workspace height.
  const ro=new ResizeObserver(()=>{
    if(!workspaceEl.clientWidth||!workspaceEl.clientHeight)return;
    const elements=workspaceEl.querySelectorAll('.shape-manipulative-piece');
    pieces.forEach((piece,i)=>{
      const {x,y}=piece;
      clampPiece(piece);
      if(piece.x!==x||piece.y!==y)syncPieceElement(piece,elements[i]);
    });
  });
  ro.observe(workspaceEl);
  m._boardGetState=()=>({pieces:pieces.map(piece=>({...piece}))});
  m._boardSetState=state=>{
    pieces=Array.isArray(state?.pieces)?state.pieces.filter(piece=>definition(piece.type)).slice(0,80).map((piece,index)=>({id:index+1,type:piece.type,x:Number(piece.x)||0,y:Number(piece.y)||0,rotation:Number(piece.rotation)||0})):[];
    nextId=pieces.length;selectedId=0;renderPieces();
  };
  const prior=m._cleanup;m._cleanup=()=>{prior?.();ro.disconnect();clearPaletteDragImage()};renderPieces();
}

;
function setupNumberLine(m){
  const stage=m.querySelector('.numberline-stage');
  const svg=m.querySelector('.numberline-svg');
  const valueAEl=m.querySelector('.numberline-value-a');
  const valueBEl=m.querySelector('.numberline-value-b');
  const pointSelectors=[...m.querySelectorAll('[data-numberline-point-select]')];
  const hopCount=m.querySelector('.numberline-hop-count');
  const stepButtons=[...m.querySelectorAll('[data-numberline-step]')];
  const extendButtons=[...m.querySelectorAll('[data-numberline-extend]')];
  const secondPointButton=m.querySelector('.numberline-second-point');
  const resetButton=m.querySelector('.numberline-reset');

  const defaultStart=0;
  const defaultEnd=20;
  const defaultWidth=920;
  const sidePadding=58;

  let start=defaultStart;
  let end=defaultEnd;
  let valueA=0;
  let valueB=null;
  let activePoint='a';

  const clampValue=n=>Math.max(start,Math.min(end,n));

  const labelSpacing=()=>{
    const longest=Math.max(String(start).length,String(end).length);
    return Math.max(38,longest*12+10);
  };

  const geometry=()=>{
    const spacing=labelSpacing();
    const count=end-start+1;
    const right=sidePadding+(count-1)*spacing;
    const totalWidth=right+sidePadding;
    return {
      spacing,
      left:sidePadding,
      right,
      totalWidth,
      xFor:n=>sidePadding+(n-start)*spacing
    };
  };

  const fitModuleToRange=({resetWidth=false}={})=>{
    const {totalWidth}=geometry();
    const requiredOuter=Math.ceil(totalWidth+36);
    const width=resetWidth
      ?Math.max(defaultWidth,requiredOuter)
      :Math.max(defaultWidth,requiredOuter,m.offsetWidth);

    m.style.minWidth=`${Math.max(defaultWidth,requiredOuter)}px`;
    m.style.width=`${width}px`;

    const currentLeft=parseFloat(m.style.left)||m.offsetLeft||0;
    if(currentLeft+width>BOARD_WIDTH){
      m.style.left=`${Math.max(0,BOARD_WIDTH-width)}px`;
    }
  };

  const selectPoint=point=>{
    if(point==='b'&&valueB===null)return;
    activePoint=point==='b'?'b':'a';

    pointSelectors.forEach(button=>{
      button.classList.toggle('is-active',button.dataset.numberlinePointSelect===activePoint);
    });

    render({fit:false});
  };

  const makeMarker=(point,value,xFor)=>{
    const marker=document.createElementNS('http://www.w3.org/2000/svg','g');
    marker.setAttribute('class',`numberline-marker numberline-marker--${point}${activePoint===point?' is-active':''}`);
    marker.dataset.numberlineMarkerPoint=point;
    marker.style.setProperty('--numberline-x',`${xFor(value)}px`);

    const stem=document.createElementNS('http://www.w3.org/2000/svg','line');
    stem.setAttribute('x1','0');
    stem.setAttribute('x2','0');
    stem.setAttribute('y1','50');
    stem.setAttribute('y2','93');
    stem.setAttribute('class','numberline-marker-stem');

    const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
    circle.setAttribute('cx','0');
    circle.setAttribute('cy','38');
    circle.setAttribute('r','18');
    circle.setAttribute('class','numberline-marker-dot');

    const markerText=document.createElementNS('http://www.w3.org/2000/svg','text');
    markerText.setAttribute('x','0');
    markerText.setAttribute('y','44');
    markerText.setAttribute('text-anchor','middle');
    markerText.setAttribute('class','numberline-marker-text');
    markerText.textContent=String(value);

    marker.append(stem,circle,markerText);
    marker.addEventListener('click',event=>{
      event.stopPropagation();
      selectPoint(point);
    });

    return marker;
  };

  const renderHops=(xFor)=>{
    if(valueB===null||valueA===valueB)return;

    const direction=valueB>valueA?1:-1;
    const hops=Math.abs(valueB-valueA);

    const delay=Math.min(60,400/hops);
    for(let i=0;i<hops;i++){
      const from=valueA+i*direction;
      const to=from+direction;
      const x1=xFor(from);
      const x2=xFor(to);
      const mid=(x1+x2)/2;

      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',`M ${x1} 101 Q ${mid} 63 ${x2} 101`);
      path.setAttribute('class','numberline-hop');
      path.style.setProperty('--hop-delay',`${i*delay}ms`);
      svg.appendChild(path);

      const arrow=document.createElementNS('http://www.w3.org/2000/svg','path');
      arrow.setAttribute(
        'd',
        direction>0
          ?`M ${x2-8} 96 L ${x2} 101 L ${x2-8} 106`
          :`M ${x2+8} 96 L ${x2} 101 L ${x2+8} 106`
      );
      arrow.setAttribute('class','numberline-hop-arrow');
      arrow.style.setProperty('--hop-delay',`${i*delay+110}ms`);
      svg.appendChild(arrow);
    }
  };

  const render=({fit=true,resetWidth=false}={})=>{
    if(fit)fitModuleToRange({resetWidth});

    const {spacing,left,right,totalWidth,xFor}=geometry();
    // Keep the axis and marker nodes when stepping, so a second move can
    // continue smoothly from a marker that is already in motion.
    if(fit){
      svg.replaceChildren();

      svg.setAttribute('viewBox',`0 0 ${totalWidth} 200`);
      svg.style.width=`${totalWidth}px`;
      svg.style.minWidth=`${totalWidth}px`;
      svg.style.maxWidth=`${totalWidth}px`;

      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1',String(left));
      line.setAttribute('x2',String(right));
      line.setAttribute('y1','105');
      line.setAttribute('y2','105');
      line.setAttribute('class','numberline-axis');
      svg.appendChild(line);

      const leftArrow=document.createElementNS('http://www.w3.org/2000/svg','path');
      leftArrow.setAttribute('d',`M ${left} 105 l 15 -9 v 18 z`);
      leftArrow.setAttribute('class','numberline-arrow');
      svg.appendChild(leftArrow);

      const rightArrow=document.createElementNS('http://www.w3.org/2000/svg','path');
      rightArrow.setAttribute('d',`M ${right} 105 l -15 -9 v 18 z`);
      rightArrow.setAttribute('class','numberline-arrow');
      svg.appendChild(rightArrow);


      for(let n=start;n<=end;n++){
        const x=xFor(n);

        const tick=document.createElementNS('http://www.w3.org/2000/svg','line');
        tick.setAttribute('x1',String(x));
        tick.setAttribute('x2',String(x));
        tick.setAttribute('y1',n%5===0?'84':'91');
        tick.setAttribute('y2',n%5===0?'126':'119');
        tick.setAttribute('class','numberline-tick');
        tick.dataset.value=String(n);
        svg.appendChild(tick);

        const label=document.createElementNS('http://www.w3.org/2000/svg','text');
        label.setAttribute('x',String(x));
        label.setAttribute('y','158');
        label.setAttribute('text-anchor','middle');
        label.setAttribute('class','numberline-label');
        label.textContent=String(n);
        label.dataset.value=String(n);
        svg.appendChild(label);
      }

    }
    const hopsKey=`${start}:${valueA}:${valueB}`;
    if(fit||svg.dataset.hops!==hopsKey){
      svg.dataset.hops=hopsKey;
      svg.querySelectorAll('.numberline-hop,.numberline-hop-arrow').forEach(node=>node.remove());
      renderHops(xFor);
    }
    for(const [point,value] of [['a',valueA],['b',valueB]]){
      const marker=svg.querySelector(`[data-numberline-marker-point="${point}"]`);
      if(value===null)marker?.remove();
      else if(!marker)svg.appendChild(makeMarker(point,value,xFor));
      else{
        marker.classList.toggle('is-active',point===activePoint);
        marker.querySelector('text').textContent=String(value);
        marker.style.setProperty('--numberline-x',`${xFor(value)}px`);
      }
    }

    valueAEl.textContent=String(valueA);
    valueBEl.textContent=valueB===null?'':String(valueB);

    const bSelector=pointSelectors.find(button=>button.dataset.numberlinePointSelect==='b');
    if(bSelector)bSelector.hidden=valueB===null;

    pointSelectors.forEach(button=>{
      button.classList.toggle('is-active',button.dataset.numberlinePointSelect===activePoint);
    });

    secondPointButton.textContent=valueB===null?'+ Point':'Remove Point';

    if(valueB===null){
      hopCount.hidden=true;
      hopCount.textContent='';
    }else{
      const hops=Math.abs(valueB-valueA);
      hopCount.hidden=false;
      hopCount.textContent=`${hops} ${hops===1?'hop':'hops'}`;
    }

    const pointDescription=valueB===null
      ?`Point A is ${valueA}.`
      :`Point A is ${valueA}. Point B is ${valueB}. ${Math.abs(valueB-valueA)} hops between them.`;

    svg.setAttribute('aria-label',`Number line from ${start} to ${end}. ${pointDescription}`);
  };

  const moveActiveTo=next=>{
    const clamped=clampValue(Math.round(next));
    const current=activePoint==='b'?valueB:valueA;
    if(current===clamped)return;

    if(activePoint==='b'&&valueB!==null)valueB=clamped;
    else valueA=clamped;

    const readout=activePoint==='b'?valueBEl:valueAEl;
    readout.classList.remove('numberline-value-pop');
    void readout.offsetWidth;
    readout.classList.add('numberline-value-pop');

    render({fit:false});
  };

  svg.addEventListener('click',event=>{
    const marker=event.target.closest?.('[data-numberline-marker-point]');
    if(marker){
      selectPoint(marker.dataset.numberlineMarkerPoint);
      return;
    }

    const target=event.target.closest?.('[data-value]');
    if(target){
      moveActiveTo(Number(target.dataset.value));
      return;
    }

    const rect=svg.getBoundingClientRect();
    if(!rect.width)return;

    const {spacing}=geometry();
    const viewBox=svg.viewBox.baseVal;
    const x=((event.clientX-rect.left)/rect.width)*viewBox.width;
    const approx=start+(x-sidePadding)/spacing;
    moveActiveTo(Math.round(approx));
  });

  pointSelectors.forEach(button=>{
    button.addEventListener('click',()=>selectPoint(button.dataset.numberlinePointSelect));
  });

  stepButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      const current=activePoint==='b'&&valueB!==null?valueB:valueA;
      moveActiveTo(current+Number(button.dataset.numberlineStep));
    });
  });

  secondPointButton.addEventListener('click',()=>{
    if(valueB===null){
      valueB=valueA<end?Math.min(end,valueA+5):Math.max(start,valueA-5);
      activePoint='b';
    }else{
      valueB=null;
      activePoint='a';
    }

    render({fit:false});
  });

  extendButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      const nextStart=button.dataset.numberlineExtend==='left'?start-5:start;
      const nextEnd=button.dataset.numberlineExtend==='right'?end+5:end;

      const previousStart=start;
      const previousEnd=end;
      start=nextStart;
      end=nextEnd;

      const required=Math.ceil(geometry().totalWidth+36);
      if(required>BOARD_WIDTH-80){
        start=previousStart;
        end=previousEnd;
        return;
      }

      render();
    });
  });

  resetButton.addEventListener('click',()=>{
    start=defaultStart;
    end=defaultEnd;
    valueA=0;
    valueB=null;
    activePoint='a';
    m.style.minWidth='';
    m.style.width=`${defaultWidth}px`;
    render({fit:true,resetWidth:true});
  });

  m.addEventListener('pointerdown',event=>{
    if(!event.target.closest('button,input')){
      m.focus({preventScroll:true});
    }
  });

  m.addEventListener('keydown',event=>{
    if(event.target.closest('button,input'))return;

    const current=activePoint==='b'&&valueB!==null?valueB:valueA;

    if(event.key==='ArrowLeft'){
      event.preventDefault();
      moveActiveTo(current-1);
    }else if(event.key==='ArrowRight'){
      event.preventDefault();
      moveActiveTo(current+1);
    }
  });

  m.querySelector('.numberline-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.numberline-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.numberline-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({start,end,valueA,valueB,activePoint});
  m._boardSetState=state=>{
    if(!state)return;
    start=Number.isFinite(Number(state.start))?Number(state.start):defaultStart;
    end=Number.isFinite(Number(state.end))?Number(state.end):defaultEnd;
    if(end<=start)end=start+20;
    valueA=clampValue(Number.isFinite(Number(state.valueA))?Number(state.valueA):0);
    valueB=state.valueB===null||state.valueB===undefined?null:clampValue(Number(state.valueB));
    activePoint=state.activePoint==='b'&&valueB!==null?'b':'a';
    render({fit:true,resetWidth:false});
  };

  render({fit:true,resetWidth:true});
}

;
function setupHundredsChart(m){
  const grid=m.querySelector('.hundreds-grid');
  const toggleAll=m.querySelector('.hundreds-toggle-all');
  const highlightButton=m.querySelector('.hundreds-highlight');

  const hidden=new Set();
  let highlight='off';

  const isHighlighted=n=>{
    if(highlight==='5')return n%5===0;
    if(highlight==='10')return n%10===0;
    return false;
  };

  // Keep the cell buttons mounted so focus and reveal transitions survive each turn.
  const updateCell=(button,n)=>{
    const covered=hidden.has(n);
    button.setAttribute('aria-label',covered?'Reveal hidden number':`Hide ${n}`);
    button.classList.toggle('is-hidden',covered);
    button.classList.toggle('is-highlighted',isHighlighted(n));
  };
  const cells=Array.from({length:100},(_,index)=>{
    const n=index+1;
    const button=document.createElement('button');
    button.type='button';
    button.className='hundreds-cell';
    button.dataset.number=String(n);
    const span=document.createElement('span');
    span.textContent=String(n);
    button.appendChild(span);
    button.addEventListener('click',()=>{
      if(hidden.has(n))hidden.delete(n);
      else hidden.add(n);
      updateCell(button,n);
      updateControls();
    });
    return button;
  });
  grid.replaceChildren(...cells);
  const render=()=>{
    cells.forEach((button,index)=>updateCell(button,index+1));
    updateControls();
  };
  function updateControls(){
    toggleAll.textContent=hidden.size===100?'Show All':'Hide All';
    highlightButton.textContent=highlight==='off'
      ?'Highlight: Off'
      :highlight==='5'
        ?'Highlight: 5s'
        :'Highlight: 10s';

    m.dataset.highlight=highlight;
  };

  toggleAll.addEventListener('click',()=>{
    if(hidden.size===100)hidden.clear();
    else{
      hidden.clear();
      for(let n=1;n<=100;n++)hidden.add(n);
    }
    render();
  });

  highlightButton.addEventListener('click',()=>{
    highlight=highlight==='off'?'5':highlight==='5'?'10':'off';
    render();
  });

  m.querySelector('.hundreds-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.hundreds-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.hundreds-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({hidden:[...hidden],highlight});
  m._boardSetState=state=>{
    hidden.clear();
    for(const value of Array.isArray(state?.hidden)?state.hidden:[]){
      const n=Number(value);
      if(n>=1&&n<=100)hidden.add(n);
    }
    highlight=['off','5','10'].includes(state?.highlight)?state.highlight:'off';
    render();
  };

  render();
}

;
function setupTenFrames(m){
  const board=m.querySelector('.tenframes-board');
  const countEl=m.querySelector('.tenframes-count');
  const frameCountEl=m.querySelector('.tenframes-frame-count');
  const addFrameButton=m.querySelector('.tenframes-add-frame');
  const removeFrameButton=m.querySelector('.tenframes-remove-frame');
  const addButtons=[...m.querySelectorAll('[data-tenframes-add]')];
  const clearButton=m.querySelector('.tenframes-clear');

  const trash=manipulativeTrash(m);
  let frameCount=1;
  let placements=Array(10).fill(false);
  let drag,handledCounter=false;

  const capacity=()=>frameCount*10;
  const countCounters=()=>placements.slice(0,capacity()).filter(Boolean).length;

  const ensureCapacityFor=amount=>{
    const current=countCounters();
    const needed=current+amount;
    const framesNeeded=Math.min(10,Math.max(frameCount,Math.ceil(needed/10)));
    if(framesNeeded>frameCount){
      frameCount=framesNeeded;
      while(placements.length<capacity())placements.push(false);
    }
  };

  const addCounters=amount=>{
    ensureCapacityFor(amount);
    let remaining=amount;

    for(let i=0;i<capacity()&&remaining>0;i++){
      if(!placements[i]){
        placements[i]=true;
        remaining--;
      }
    }

    render();
  };

  // Touch, pen, and mouse share one drag path.
  const slotAt=e=>{
    const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tenframe-slot');
    return slot && board.contains(slot) ? slot : null;
  };
  const cancelDrag=()=>{
    if(!drag)return;
    drag.counter.classList.remove('is-dragging');
    drag.ghost?.remove();
    drag.target?.classList.remove('is-drop-target');
    trash.close();
    drag=null;
  };
  board.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    const counter=e.target.closest('.tenframe-counter');
    handledCounter=Boolean(counter);
    if(!counter)return;
    e.preventDefault();
    const slot=counter.parentElement;
    drag={id:e.pointerId,counter,from:Number(slot.dataset.slot),x:e.clientX,y:e.clientY};
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
      const ghost=document.createElement('span');
      ghost.className='tenframe-counter frame-drag-ghost';
      ghost.style.width=drag.counter.offsetWidth+'px';
      m.append(ghost);
      drag.ghost=ghost;
      drag.counter.classList.add('is-dragging');
      trash.show();
    }
    const rect=m.getBoundingClientRect();
    drag.ghost.style.left=100*(e.clientX-rect.left)/rect.width+'%';
    drag.ghost.style.top=100*(e.clientY-rect.top)/rect.height+'%';
    const target=slotAt(e);
    drag.target?.classList.remove('is-drop-target');
    drag.target=target && !placements[target.dataset.slot] ? target : null;
    drag.target?.classList.add('is-drop-target');
    trash.move(e);
  });
  board.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const {from,ghost}=drag;
    const target=slotAt(e);
    const remove=ghost ? trash.finish(e) : Number(target?.dataset.slot)===from;
    cancelDrag();
    if(!remove){
      if(!ghost||!target||placements[target.dataset.slot])return;
      placements[target.dataset.slot]=true;
    }
    placements[from]=false;
    render();
    notifyBoardChanged('tenframe-move');
  });
  for(const event of ['pointercancel','lostpointercapture']){
    board.addEventListener(event,e=>{if(drag?.id===e.pointerId)cancelDrag()});
  }
  const addFrame=()=>{
    const frame=document.createElement('section');
    const index=board.childElementCount;
    frame.className='tenframe';
    frame.setAttribute('aria-label',`Ten frame ${index+1}`);
    for(let cell=0;cell<10;cell++){
      const absolute=index*10+cell;
      const slot=document.createElement('button');
      slot.type='button';
      slot.className='tenframe-slot';
      slot.dataset.slot=String(absolute);
      slot.addEventListener('click',event=>{
        // Touch can dispatch a click on the vacated slot after pointer capture ends.
        if(event.detail && handledCounter)return;
        placements[absolute]=!placements[absolute];
        render();
      });
      frame.append(slot);
    }
    board.append(frame);
  };
  // Fit complete 5-by-2 frames. Keep a minimum tap size on crowded boards.
  const fit=()=>{
    const width=board.clientWidth-4,height=board.clientHeight-4;
    if(width<=0||height<=0)return;
    let best=0,columns=1;
    for(let cols=1;cols<=frameCount;cols++){
      const rows=Math.ceil(frameCount/cols);
      const available=(width-12*(cols-1))/cols;
      if(available<125)break;
      const size=Math.min(available,2.5*(height-12*(rows-1))/rows);
      if(size>best){columns=cols;best=size}
    }
    board.style.setProperty('--frame-width',Math.max(125,Math.floor(best))+'px');
    board.style.setProperty('--frame-columns',columns);
  };
  const resize=new ResizeObserver(fit);
  resize.observe(board);
  const cleanup=m._cleanup;
  m._cleanup=()=>{resize.disconnect();cancelDrag();cleanup?.()};
  const render=(restore=false)=>{
    cancelDrag();
    while(placements.length<capacity())placements.push(false);
    placements.length=capacity();
    const layoutChanged=board.childElementCount!==frameCount;
    while(board.childElementCount>frameCount)board.lastElementChild.remove();
    while(board.childElementCount<frameCount)addFrame();
    if(layoutChanged)fit();
    let added=0;
    board.querySelectorAll('.tenframe-slot').forEach((slot,i)=>{
      const filled=placements[i];
      slot.setAttribute('aria-label',filled?`Counter in box ${i+1}. Click to remove.`:`Empty box ${i+1}. Click to add counter.`);
      if(!filled)slot.firstElementChild?.remove();
      else if(!slot.firstElementChild){
        const counter=document.createElement('span');
        counter.className='tenframe-counter';
        counter.dataset.counter=String(i);
        if(restore)counter.style.animation='none';
        else counter.style.animationDelay=Math.min(added++*24,216)+'ms';
        slot.append(counter);
      }
    });

    const total=countCounters();
    countEl.textContent=String(total);
    frameCountEl.textContent=`${frameCount} ${frameCount===1?'frame':'frames'}`;
    removeFrameButton.disabled=frameCount<=1;
    addFrameButton.disabled=frameCount>=10;
    addButtons.forEach(button=>{
      button.disabled=total>=100;
    });
  };

  addFrameButton.addEventListener('click',()=>{
    if(frameCount>=10)return;
    frameCount++;
    while(placements.length<capacity())placements.push(false);
    render();
  });

  removeFrameButton.addEventListener('click',()=>{
    if(frameCount<=1)return;

    const removedStart=(frameCount-1)*10;
    const hasCounters=placements.slice(removedStart,removedStart+10).some(Boolean);

    if(hasCounters){
      const freeSlots=placements.slice(0,removedStart).reduce((sum,filled)=>sum+(filled?0:1),0);
      const removedCount=placements.slice(removedStart,removedStart+10).filter(Boolean).length;

      if(freeSlots<removedCount)return;

      let toMove=removedCount;
      for(let i=0;i<removedStart&&toMove>0;i++){
        if(!placements[i]){
          placements[i]=true;
          toMove--;
        }
      }
    }

    frameCount--;
    placements=placements.slice(0,capacity());
    render();
  });

  addButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      addCounters(Number(button.dataset.tenframesAdd));
    });
  });

  clearButton.addEventListener('click',()=>{
    placements=Array(capacity()).fill(false);
    render();
  });

  m.querySelector('.tenframes-bg').addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.tenframes-font').addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.tenframes-text-color').addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));

  m._boardGetState=()=>({frameCount,placements:[...placements]});
  m._boardSetState=state=>{
    frameCount=Math.max(1,Math.min(10,Math.round(Number(state?.frameCount)||1)));
    placements=Array.isArray(state?.placements)?state.placements.slice(0,frameCount*10).map(Boolean):Array(frameCount*10).fill(false);
    while(placements.length<frameCount*10)placements.push(false);
    render(true);
  };

  render();
}

;
function setupWordyPuzzle(m){
  const board=m.querySelector('.wordy-board');
  const keyboard=m.querySelector('.wordy-keyboard');
  const status=m.querySelector('.wordy-status');
  const guessCount=m.querySelector('.wordy-guess-count');
  const message=m.querySelector('.wordy-message');
  const setup=m.querySelector('.wordy-setup');
  const secretInput=m.querySelector('.wordy-secret-input');
  const setupError=m.querySelector('.wordy-setup-error');
  const startButton=m.querySelector('.wordy-start');
  const result=m.querySelector('.wordy-result');
  const resultLabel=m.querySelector('.wordy-result-label');
  const resultWord=m.querySelector('.wordy-result-word');
  const playAgain=m.querySelector('.wordy-play-again');
  const bgButton=m.querySelector('.wordy-bg');
  const fontButton=m.querySelector('.wordy-font');

  const keyboardRows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
  const maxGuesses=6;

  let secret='';
  let guesses=[];
  let current='';
  let finished=false;
  let revealing=false;
  let keyboardState={};
  let roundVersion=0;

  const normalizeWord=value=>(value||'')
    .toUpperCase()
    .replace(/[^A-Z]/g,'');

  const stateRank=state=>({absent:1,present:2,correct:3}[state]||0);

  function setKeyState(letter,state){
    if(stateRank(state)>stateRank(keyboardState[letter])){
      keyboardState[letter]=state;
    }
  }

  function clearAnimations(){
    board.querySelectorAll('.wordy-row,.wordy-tile').forEach(el=>{
      el.classList.remove('is-shaking','is-bouncing','is-flipping');
    });
  }

  function buildBoard(){
    board.replaceChildren();
    board.style.maxWidth=`${Math.min(590,secret.length*64)}px`;

    for(let rowIndex=0;rowIndex<maxGuesses;rowIndex++){
      const row=document.createElement('div');
      row.className='wordy-row';
      row.dataset.row=String(rowIndex);
      row.style.gridTemplateColumns=`repeat(${secret.length},minmax(0,1fr))`;

      for(let col=0;col<secret.length;col++){
        const tile=document.createElement('div');
        tile.className='wordy-tile';
        tile.setAttribute('aria-hidden','true');
        row.appendChild(tile);
      }

      board.appendChild(row);
    }
  }

  function buildKeyboard(){
    keyboard.replaceChildren();

    keyboardRows.forEach((letters,rowIndex)=>{
      const row=document.createElement('div');
      row.className='wordy-keyboard-row';

      if(rowIndex===2){
        const enter=document.createElement('button');
        enter.type='button';
        enter.className='wordy-key wordy-key--wide';
        enter.textContent='ENTER';
        enter.dataset.action='enter';
        enter.addEventListener('click',submitGuess);
        row.appendChild(enter);
      }

      [...letters].forEach(letter=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='wordy-key';
        button.textContent=letter;
        button.dataset.letter=letter;
        button.addEventListener('click',()=>typeLetter(letter));
        row.appendChild(button);
      });

      if(rowIndex===2){
        const backspace=document.createElement('button');
        backspace.type='button';
        backspace.className='wordy-key wordy-key--wide wordy-key--backspace';
        backspace.textContent='⌫';
        backspace.dataset.action='backspace';
        backspace.setAttribute('aria-label','Backspace');
        backspace.addEventListener('click',backspaceLetter);
        row.appendChild(backspace);
      }

      keyboard.appendChild(row);
    });
  }

  function renderKeyboard(){
    keyboard.querySelectorAll('.wordy-key[data-letter]').forEach(button=>{
      const keyState=keyboardState[button.dataset.letter]||'';
      button.dataset.state=keyState;
      button.disabled=finished||revealing||!secret;
    });

    keyboard.querySelectorAll('.wordy-key[data-action]').forEach(button=>{
      button.disabled=finished||revealing||!secret;
    });
  }

  function renderCurrent(){
    const row=board.querySelector(`.wordy-row[data-row="${guesses.length}"]`);
    if(!row)return;

    [...row.children].forEach((tile,index)=>{
      tile.textContent=current[index]||'';
      tile.classList.toggle('has-letter',Boolean(current[index]));
    });
  }

  function renderProgress(){
    status.textContent=finished?'ROUND COMPLETE':'GUESS THE WORD';
    guessCount.textContent=secret&&!finished
      ?`Guess ${Math.min(guesses.length+1,maxGuesses)} of ${maxGuesses}`
      :'';
    renderKeyboard();
  }

  function scoreGuess(guess){
    const states=Array(secret.length).fill('absent');
    const remaining={};

    for(let i=0;i<secret.length;i++){
      if(guess[i]===secret[i]){
        states[i]='correct';
      }else{
        remaining[secret[i]]=(remaining[secret[i]]||0)+1;
      }
    }

    for(let i=0;i<secret.length;i++){
      if(states[i]==='correct')continue;
      const letter=guess[i];
      if(remaining[letter]>0){
        states[i]='present';
        remaining[letter]--;
      }
    }

    return states;
  }

  function shakeCurrentRow(text){
    const row=board.querySelector(`.wordy-row[data-row="${guesses.length}"]`);
    if(!row)return;

    message.textContent=text;
    row.classList.remove('is-shaking');
    void row.offsetWidth;
    row.classList.add('is-shaking');
    setTimeout(()=>row.classList.remove('is-shaking'),420);
  }

  function revealGuess(guess,states){
    const version=roundVersion;
    revealing=true;
    renderKeyboard();

    const rowIndex=guesses.length-1;
    const row=board.querySelector(`.wordy-row[data-row="${rowIndex}"]`);
    const tiles=[...row.children];

    tiles.forEach((tile,index)=>{
      tile.textContent=guess[index];
      tile.classList.remove('has-letter');
      tile.classList.add('is-flipping');
      tile.style.setProperty('--wordy-delay',`${index*115}ms`);

      setTimeout(()=>{
        if(version!==roundVersion||!m.isConnected)return;
        tile.dataset.state=states[index];
        setKeyState(guess[index],states[index]);
      },index*115+170);
    });

    const duration=(secret.length-1)*115+560;

    setTimeout(()=>{
      if(version!==roundVersion||!m.isConnected)return;
      tiles.forEach(tile=>tile.classList.remove('is-flipping'));
      renderKeyboard();

      const won=guess===secret;
      const lost=!won&&guesses.length>=maxGuesses;

      if(won){
        row.classList.add('is-bouncing');
        setTimeout(()=>{if(version===roundVersion&&m.isConnected)finishRound(true)},430);
      }else if(lost){
        finishRound(false);
      }else{
        revealing=false;
        current='';
        message.textContent='';
        renderCurrent();
        renderProgress();
      }
    },duration);
  }

  function submitGuess(){
    if(!secret||finished||revealing)return;

    if(current.length!==secret.length){
      shakeCurrentRow(`Enter ${secret.length} letters`);
      return;
    }

    const guess=current;
    const states=scoreGuess(guess);
    guesses.push(guess);
    revealGuess(guess,states);
  }

  function typeLetter(letter){
    if(!secret||finished||revealing)return;
    if(current.length>=secret.length)return;

    current+=letter;
    message.textContent='';
    renderCurrent();

    const row=board.querySelector(`.wordy-row[data-row="${guesses.length}"]`);
    const tile=row?.children[current.length-1];
    if(tile){
      tile.classList.remove('wordy-pop');
      void tile.offsetWidth;
      tile.classList.add('wordy-pop');
    }
  }

  function backspaceLetter(){
    if(!secret||finished||revealing||!current.length)return;
    current=current.slice(0,-1);
    message.textContent='';
    renderCurrent();
  }

  function finishRound(won){
    finished=true;
    revealing=false;
    status.textContent=won?'YOU GOT IT!':'ROUND COMPLETE';
    guessCount.textContent='';
    renderKeyboard();

    resultLabel.textContent=won
      ?'You guessed the word'
      :'You ran out of guesses';
    resultWord.textContent=secret;
    result.hidden=false;

    if(won)celebrateGameWin(m);
  }

  function startGame(){
    const next=normalizeWord(secretInput.value);

    if(next.length<3||next.length>8){
      setupError.textContent='Enter a word from 3 to 8 letters.';
      secretInput.focus();
      return;
    }

    roundVersion++;
    secret=next;
    guesses=[];
    current='';
    finished=false;
    revealing=false;
    keyboardState={};

    setupError.textContent='';
    secretInput.value='';
    setup.hidden=true;
    result.hidden=true;
    resultLabel.textContent='';
    resultWord.textContent='';
    message.textContent='';

    buildBoard();
    renderProgress();

    requestAnimationFrame(()=>{
      m.focus({preventScroll:true});
    });
  }

  m.querySelector('.wordy-new-game')?.addEventListener('click',()=>{openSetup();notifyBoardChanged('wordy-new-game')});
  function openSetup(){
    roundVersion++;
    secret='';
    guesses=[];
    current='';
    finished=false;
    revealing=false;
    keyboardState={};

    clearAnimations();
    board.replaceChildren();
    message.textContent='';
    status.textContent='TEACHER SETUP';
    guessCount.textContent='';
    result.hidden=true;
    setup.hidden=false;
    setupError.textContent='';
    secretInput.value='';

    keyboard.querySelectorAll('.wordy-key').forEach(button=>{
      button.disabled=true;
      delete button.dataset.state;
    });

    if(!m._isBoardRestore)requestAnimationFrame(()=>{if(m.isConnected&&!setup.hidden)secretInput.focus({preventScroll:true})});
  }

  startButton.addEventListener('click',startGame);

  secretInput.addEventListener('input',()=>{
    const cleaned=normalizeWord(secretInput.value);
    if(secretInput.value!==cleaned)secretInput.value=cleaned;
    setupError.textContent='';
  });

  secretInput.addEventListener('keydown',event=>{
    if(event.key==='Enter'){
      event.preventDefault();
      startGame();
    }
  });

  playAgain.addEventListener('click',event=>{
    event.stopPropagation();
    openSetup();
    notifyBoardChanged('wordy-new-game');
  });

  m.addEventListener('pointerdown',event=>{
    if(setup.hidden&&result.hidden&&!event.target.closest('button,input')){
      m.focus({preventScroll:true});
    }
  });

  m.addEventListener('keydown',event=>{
    if(!secret||finished||revealing)return;
    if(event.target.closest('input'))return;

    if(/^[a-zA-Z]$/.test(event.key)){
      event.preventDefault();
      typeLetter(event.key.toUpperCase());
      return;
    }

    if(event.key==='Backspace'){
      event.preventDefault();
      backspaceLetter();
      return;
    }

    if(event.key==='Enter'){
      event.preventDefault();
      submitGuess();
    }
  });

  bgButton.addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  fontButton.addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
  });

  buildKeyboard();
  openSetup();

  m._boardGetState=()=>({
    secret,
    guesses:[...guesses],
    current,
    finished,
    setupOpen:!setup.hidden
  });
  m._boardSetState=state=>{
    roundVersion++;
    if(!state||state.setupOpen||!normalizeWord(state.secret||'')){
      openSetup();
      return;
    }
    secret=normalizeWord(state.secret);
    guesses=Array.isArray(state.guesses)
      ?state.guesses.map(normalizeWord).filter(guess=>guess.length===secret.length).slice(0,maxGuesses)
      :[];
    current=normalizeWord(state.current||'').slice(0,secret.length);
    finished=Boolean(state.finished);
    revealing=false;
    keyboardState={};
    setup.hidden=true;
    setupError.textContent='';
    result.hidden=true;
    resultLabel.textContent='';
    resultWord.textContent='';
    message.textContent='';
    buildBoard();
    guesses.forEach((guess,rowIndex)=>{
      const states=scoreGuess(guess);
      const row=board.querySelector(`.wordy-row[data-row="${rowIndex}"]`);
      [...(row?.children||[])].forEach((tile,index)=>{
        tile.textContent=guess[index]||'';
        tile.dataset.state=states[index]||'absent';
        setKeyState(guess[index],states[index]);
      });
    });
    if(!finished)renderCurrent();
    renderProgress();
    if(finished){
      const won=guesses.some(guess=>guess===secret);
      status.textContent=won?'YOU GOT IT!':'ROUND COMPLETE';
      guessCount.textContent='';
      resultLabel.textContent=won?'You guessed the word':'You ran out of guesses';
      resultWord.textContent=secret;
      result.hidden=false;
      renderKeyboard();
    }
  };
}

;
function setupMinesweeper(m){
  const board=m.querySelector('.minesweeper-board');
  const minesLeft=m.querySelector('.minesweeper-mines-left');
  const time=m.querySelector('.minesweeper-time');
  const status=m.querySelector('.minesweeper-status');
  const modeButton=m.querySelector('.minesweeper-mode');
  const modeLabel=modeButton.querySelector('span');
  const resetButton=m.querySelector('.minesweeper-reset');
  const resetFace=resetButton.querySelector('span');
  const levelButtons=[...m.querySelectorAll('[data-minesweeper-level]')];
  const levels={
    easy:{rows:9,cols:9,mines:10},
    medium:{rows:12,cols:12,mines:24},
    hard:{rows:16,cols:16,mines:40}
  };

  let level='easy';
  let rows=levels.easy.rows;
  let cols=levels.easy.cols;
  let mineTotal=levels.easy.mines;
  let cells=[];
  let cellButtons=[];
  let generated=false;
  let started=false;
  let finished=false;
  let won=false;
  let exploded=-1;
  let elapsed=0;
  let timerStart=0;
  let timerId=0;
  let mode='reveal';

  const validIndex=value=>Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<rows*cols;
  const neighborIndexes=index=>{
    const row=Math.floor(index/cols),col=index%cols,result=[];
    for(let rowOffset=-1;rowOffset<=1;rowOffset++){
      for(let colOffset=-1;colOffset<=1;colOffset++){
        if(!rowOffset&&!colOffset)continue;
        const nextRow=row+rowOffset,nextCol=col+colOffset;
        if(nextRow>=0&&nextRow<rows&&nextCol>=0&&nextCol<cols)result.push(nextRow*cols+nextCol);
      }
    }
    return result;
  };
  const currentElapsed=()=>started&&!finished?Math.max(0,Math.floor((Date.now()-timerStart)/1000)):elapsed;
  const formatTime=seconds=>{
    const safe=Math.max(0,Math.min(5999,Math.floor(Number(seconds)||0)));
    return `${Math.floor(safe/60)}:${String(safe%60).padStart(2,'0')}`;
  };
  const stopTimer=()=>{if(timerId){clearInterval(timerId);timerId=0}};
  const renderTime=()=>{elapsed=currentElapsed();time.textContent=formatTime(elapsed)};
  const startTimer=()=>{
    if(started||finished)return;
    started=true;
    timerStart=Date.now()-elapsed*1000;
    stopTimer();
    timerId=setInterval(renderTime,250);
    renderTime();
  };
  const syncLevels=()=>levelButtons.forEach(button=>{
    const active=button.dataset.minesweeperLevel===level;
    button.classList.toggle('is-active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  const syncMode=()=>{
    const flagging=mode==='flag';
    modeButton.dataset.mode=mode;
    modeButton.classList.toggle('is-flagging',flagging);
    modeButton.setAttribute('aria-pressed',String(flagging));
    modeLabel.textContent=flagging?'Flag':'Reveal';
  };
  const flaggedCount=()=>cells.reduce((total,cell)=>total+(cell.flagged?1:0),0);
  const safeLeft=()=>cells.reduce((total,cell)=>total+(!cell.mine&&!cell.revealed?1:0),0);

  function syncStatus(){
    minesLeft.textContent=String(Math.max(0,mineTotal-flaggedCount()));
    if(finished){
      status.textContent=won?'Board cleared — you won!':'Mine hit — try again';
      resetFace.textContent=won?'😎':'😵';
    }else if(started){
      const remaining=safeLeft();
      status.textContent=`${remaining} safe ${remaining===1?'square':'squares'} left`;
      resetFace.textContent='🙂';
    }else{
      status.textContent='Reveal a square to begin';
      resetFace.textContent='🙂';
    }
    renderTime();
  }

  function updateCell(index,{animate=false}={}){
    const cell=cells[index],button=cellButtons[index];
    if(!cell||!button)return;
    button.className='minesweeper-cell';
    button.textContent='';
    delete button.dataset.number;
    button.disabled=finished;
    button.setAttribute('aria-pressed',String(Boolean(cell.revealed)));

    if(cell.revealed){
      button.classList.add('is-revealed');
      if(cell.mine){
        button.classList.add('is-mine');
        if(index===exploded)button.classList.add('is-exploded');
        button.textContent='✹';
        button.setAttribute('aria-label',index===exploded?'Exploded mine':'Mine');
      }else if(cell.adjacent){
        button.dataset.number=String(cell.adjacent);
        button.textContent=String(cell.adjacent);
        button.setAttribute('aria-label',`${cell.adjacent} neighboring ${cell.adjacent===1?'mine':'mines'}`);
      }else{
        button.setAttribute('aria-label','Empty square');
      }
    }else if(cell.flagged){
      button.classList.add('is-flagged');
      if(finished&&!cell.mine){
        button.classList.add('is-wrong-flag');
        button.textContent='×';
        button.setAttribute('aria-label','Incorrect flag');
      }else{
        button.textContent='⚑';
        button.setAttribute('aria-label','Flagged square');
      }
    }else{
      button.setAttribute('aria-label',`Hidden square, row ${Math.floor(index/cols)+1}, column ${index%cols+1}`);
    }

    if(animate){
      button.classList.remove('is-popping');
      void button.offsetWidth;
      button.classList.add('is-popping');
    }
  }

  const updateAllCells=()=>{
    cells.forEach((_,index)=>updateCell(index));
    syncStatus();
  };

  function generateMines(firstIndex){
    const protectedIndexes=new Set([firstIndex,...neighborIndexes(firstIndex)]);
    let candidates=Array.from({length:cells.length},(_,index)=>index).filter(index=>!protectedIndexes.has(index));
    if(candidates.length<mineTotal)candidates=Array.from({length:cells.length},(_,index)=>index).filter(index=>index!==firstIndex);
    for(let index=candidates.length-1;index>0;index--){
      const swap=Math.floor(Math.random()*(index+1));
      [candidates[index],candidates[swap]]=[candidates[swap],candidates[index]];
    }
    candidates.slice(0,mineTotal).forEach(index=>{cells[index].mine=true});
    cells.forEach((cell,index)=>{cell.adjacent=neighborIndexes(index).reduce((sum,next)=>sum+(cells[next].mine?1:0),0)});
    generated=true;
  }

  function finishGame(didWin){
    const finalElapsed=currentElapsed();
    won=Boolean(didWin);
    finished=true;
    elapsed=finalElapsed;
    stopTimer();
    if(!won)cells.forEach(cell=>{if(cell.mine)cell.revealed=true});
    updateAllCells();
    if(won)celebrateGameWin(m);
  }

  function reveal(index,{notify=true}={}){
    if(finished||!validIndex(index))return;
    const cell=cells[index];
    if(cell.revealed||cell.flagged)return;
    if(!generated)generateMines(index);
    startTimer();

    if(cell.mine){
      cell.revealed=true;
      exploded=index;
      finishGame(false);
      if(notify)notifyBoardChanged('minesweeper-loss');
      return;
    }

    const queue=[index],seen=new Set();
    while(queue.length){
      const current=queue.shift();
      if(seen.has(current))continue;
      seen.add(current);
      const nextCell=cells[current];
      if(nextCell.revealed||nextCell.flagged||nextCell.mine)continue;
      nextCell.revealed=true;
      updateCell(current,{animate:true});
      if(nextCell.adjacent===0)neighborIndexes(current).forEach(next=>{if(!seen.has(next))queue.push(next)});
    }

    if(safeLeft()===0)finishGame(true);
    else syncStatus();
    if(notify)notifyBoardChanged('minesweeper-reveal');
  }

  function toggleFlag(index){
    if(finished||!validIndex(index)||cells[index].revealed)return;
    cells[index].flagged=!cells[index].flagged;
    updateCell(index,{animate:true});
    syncStatus();
    notifyBoardChanged('minesweeper-flag');
  }

  function chord(index){
    if(finished||!validIndex(index))return;
    const cell=cells[index];
    if(!cell.revealed||!cell.adjacent)return;
    const neighbors=neighborIndexes(index);
    if(neighbors.filter(next=>cells[next].flagged).length!==cell.adjacent)return;
    for(const next of neighbors){
      if(finished)break;
      if(!cells[next].flagged&&!cells[next].revealed)reveal(next,{notify:false});
    }
    notifyBoardChanged('minesweeper-chord');
  }

  function handleCellAction(index){
    if(mode==='flag')toggleFlag(index);
    else reveal(index);
  }

  function buildBoard(){
    board.replaceChildren();
    cellButtons=[];
    board.style.setProperty('--minesweeper-cols',String(cols));
    board.style.setProperty('--minesweeper-rows',String(rows));
    board.setAttribute('aria-label',`${level[0].toUpperCase()+level.slice(1)} Minesweeper board, ${rows} by ${cols}`);
    cells.forEach((_,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='minesweeper-cell';
      button.setAttribute('role','gridcell');
      button.addEventListener('click',()=>handleCellAction(index));
      button.addEventListener('dblclick',event=>{event.preventDefault();chord(index)});
      button.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();toggleFlag(index)});
      button.addEventListener('keydown',event=>{
        const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols};
        if(!(event.key in moves))return;
        event.preventDefault();
        const next=index+moves[event.key];
        if(validIndex(next)&&!(event.key==='ArrowLeft'&&index%cols===0)&&!(event.key==='ArrowRight'&&index%cols===cols-1))cellButtons[next]?.focus();
      });
      board.appendChild(button);
      cellButtons.push(button);
    });
    updateAllCells();
  }

  function newGame(nextLevel=level,{notify=true}={}){
    level=levels[nextLevel]?nextLevel:'easy';
    ({rows,cols,mines:mineTotal}=levels[level]);
    cells=Array.from({length:rows*cols},()=>({mine:false,revealed:false,flagged:false,adjacent:0}));
    generated=false;
    started=false;
    finished=false;
    won=false;
    exploded=-1;
    elapsed=0;
    timerStart=0;
    stopTimer();
    m.dataset.minesweeperLevel=level;
    syncLevels();
    buildBoard();
    if(notify)notifyBoardChanged('minesweeper-new-game');
  }

  levelButtons.forEach(button=>button.addEventListener('click',()=>newGame(button.dataset.minesweeperLevel)));
  modeButton.addEventListener('click',()=>{mode=mode==='reveal'?'flag':'reveal';syncMode()});
  resetButton.addEventListener('click',()=>newGame(level));
  m.querySelector('.minesweeper-bg')?.addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.minesweeper-font')?.addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));

  syncMode();
  newGame('easy',{notify:false});

  m._boardGetState=()=>({
    level,
    mode,
    generated,
    started,
    finished,
    won,
    exploded,
    elapsed:currentElapsed(),
    mines:cells.flatMap((cell,index)=>cell.mine?[index]:[]),
    revealed:cells.flatMap((cell,index)=>cell.revealed?[index]:[]),
    flagged:cells.flatMap((cell,index)=>cell.flagged?[index]:[])
  });
  m._boardSetState=state=>{
    const savedLevel=levels[state?.level]?state.level:'easy';
    newGame(savedLevel,{notify:false});
    if(!state)return;
    const mineIndexes=new Set(Array.isArray(state.mines)?state.mines.map(Number).filter(validIndex):[]);
    const revealedIndexes=new Set(Array.isArray(state.revealed)?state.revealed.map(Number).filter(validIndex):[]);
    const flaggedIndexes=new Set(Array.isArray(state.flagged)?state.flagged.map(Number).filter(validIndex):[]);
    generated=Boolean(state.generated)&&mineIndexes.size===mineTotal;
    if(generated){
      mineIndexes.forEach(index=>{cells[index].mine=true});
      cells.forEach((cell,index)=>{cell.adjacent=neighborIndexes(index).reduce((sum,next)=>sum+(cells[next].mine?1:0),0)});
    }
    revealedIndexes.forEach(index=>{cells[index].revealed=true});
    flaggedIndexes.forEach(index=>{if(!cells[index].revealed)cells[index].flagged=true});
    finished=Boolean(state.finished);
    won=finished&&Boolean(state.won);
    exploded=validIndex(state.exploded)?Number(state.exploded):-1;
    elapsed=Math.max(0,Math.floor(Number(state.elapsed)||0));
    started=Boolean(state.started)&&generated;
    mode=state.mode==='flag'?'flag':'reveal';
    syncMode();
    if(started&&!finished){
      timerStart=Date.now()-elapsed*1000;
      timerId=setInterval(renderTime,250);
    }
    updateAllCells();
  };

  const previousCleanup=m._cleanup;
  m._cleanup=()=>{stopTimer();previousCleanup?.()};
}

;
function setupHangman(m){
  const status=m.querySelector('.hangman-status');
  const wordEl=m.querySelector('.hangman-word');
  const wrongEl=m.querySelector('.hangman-wrong-letters');
  const keyboard=m.querySelector('.hangman-keyboard');
  const setup=m.querySelector('.hangman-setup');
  const input=m.querySelector('.hangman-word-input');
  const saveButton=m.querySelector('.hangman-save-word');
  const result=m.querySelector('.hangman-result');
  const resultLabel=m.querySelector('.hangman-result-label');
  const resultMessage=m.querySelector('.hangman-result-message');
  const bgButton=m.querySelector('.hangman-bg');
  const fontButton=m.querySelector('.hangman-font');
  const parts=[...m.querySelectorAll('.hangman-part')];

  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let secret='';
  let guessed=new Set();
  let wrong=[];
  let finished=false;
  const maxWrong=6;

  function normalizeWord(value){
    return value.toUpperCase().replace(/[^A-Z ]+/g,'').replace(/\s+/g,' ').trim();
  }

  function clearRound(){
    secret='';
    guessed=new Set();
    wrong=[];
    finished=false;
    m.classList.remove('is-finished');
    result.hidden=true;
    resultLabel.textContent='';
    resultMessage.textContent='';
    status.textContent='READY';
    wrongEl.textContent='—';

    parts.forEach(part=>part.classList.remove('is-visible'));

    wordEl.replaceChildren();
    const placeholder=document.createElement('div');
    placeholder.style.opacity='.35';
    placeholder.style.fontWeight='800';
    placeholder.style.fontSize='13px';
    placeholder.textContent='New round';
    wordEl.append(placeholder);

    keyboard.querySelectorAll('.hangman-key').forEach(b=>{
      b.disabled=true;
      b.classList.remove('is-correct','is-wrong');
    });
  }

  m.querySelector('.hangman-new-game')?.addEventListener('click',()=>{openSetup();notifyBoardChanged('hangman-new-game')});
  function openSetup(){
    clearRound();
    input.value='';
    setup.hidden=false;
    if(!m._isBoardRestore)requestAnimationFrame(()=>{if(m.isConnected&&!setup.hidden)input.focus({preventScroll:true})});
  }

  function closeSetup(){
    setup.hidden=true;
  }

  function buildKeyboard(){
    keyboard.replaceChildren();
    alphabet.forEach(letter=>{
      const b=document.createElement('button');
      b.className='hangman-key';
      b.type='button';
      b.textContent=letter;
      b.dataset.letter=letter;
      b.disabled=true;
      b.addEventListener('click',()=>guess(letter));
      keyboard.append(b);
    });
  }

  function renderFigure(){
    parts.forEach((part,i)=>part.classList.toggle('is-visible',i<wrong.length));
  }

  function renderWord(){
    wordEl.replaceChildren();

    if(!secret)return;

    [...secret].forEach(char=>{
      const slot=document.createElement('span');
      slot.className='hangman-letter-slot';

      if(char===' '){
        slot.classList.add('is-space');
      }else{
        slot.textContent=guessed.has(char)||finished?char:'';
      }

      wordEl.append(slot);
    });
  }

  function renderKeyboard(){
    keyboard.querySelectorAll('.hangman-key').forEach(b=>{
      const letter=b.dataset.letter;
      const used=guessed.has(letter);

      b.disabled=!secret||finished||used;
      b.classList.toggle('is-correct',used&&secret.includes(letter));
      b.classList.toggle('is-wrong',used&&!secret.includes(letter));
    });
  }

  function render(){
    renderWord();
    renderFigure();
    renderKeyboard();
    wrongEl.textContent=wrong.length?wrong.join(' '):'—';

    if(secret&&!finished){
      const tries=maxWrong-wrong.length;
      status.textContent=`${tries} ${tries===1?'TRY':'TRIES'} LEFT`;
    }
  }

  function checkWin(){
    const letters=[...new Set(secret.replace(/ /g,''))];
    return letters.every(letter=>guessed.has(letter));
  }

  function finish(won){
    finished=true;
    m.classList.add('is-finished');
    renderWord();
    renderKeyboard();

    if(won){
      status.textContent='YOU WON!';
      resultLabel.textContent='YOU WON!';
      resultMessage.textContent=`The word was ${secret}!`;
      celebrateGameWin(m);
    }else{
      status.textContent='TRY AGAIN!';
      resultLabel.textContent='TRY AGAIN!';
      resultMessage.textContent=`The word was ${secret}!`;
    }

    result.hidden=false;
  }

  function guess(letter){
    if(!secret||finished||guessed.has(letter))return;

    guessed.add(letter);

    if(!secret.includes(letter)){
      wrong.push(letter);
    }

    if(checkWin()){
      finish(true);
      return;
    }

    if(wrong.length>=maxWrong){
      finish(false);
      return;
    }

    render();
  }

  function startGame(){
    const next=normalizeWord(input.value);

    if(!next){
      input.focus();
      return;
    }

    secret=next;
    guessed=new Set();
    wrong=[];
    finished=false;
    m.classList.remove('is-finished');
    closeSetup();
    render();
  }

  saveButton.addEventListener('click',startGame);

  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){
      e.preventDefault();
      startGame();
    }
  });

  result.addEventListener('click',e=>{
    e.stopPropagation();
    if(result.hidden)return;
    openSetup();
    notifyBoardChanged('hangman-new-game');
  });

  bgButton.addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  fontButton.addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
  });

  buildKeyboard();
  openSetup();

  m._boardGetState=()=>({
    secret,
    guessed:[...guessed],
    wrong:[...wrong],
    finished,
    setupOpen:!setup.hidden
  });
  m._boardSetState=state=>{
    if(!state||state.setupOpen||!normalizeWord(state.secret||'')){
      openSetup();
      return;
    }
    secret=normalizeWord(state.secret);
    const allowed=new Set(alphabet);
    guessed=new Set(Array.isArray(state.guessed)?state.guessed.map(String).filter(letter=>allowed.has(letter)):[]);
    wrong=Array.isArray(state.wrong)?state.wrong.map(String).filter(letter=>allowed.has(letter)&&!secret.includes(letter)).slice(0,maxWrong):[];
    finished=Boolean(state.finished);
    setup.hidden=true;
    result.hidden=true;
    m.classList.toggle('is-finished',finished);
    render();
    if(finished){
      const won=checkWin();
      status.textContent=won?'YOU WON!':'TRY AGAIN!';
      resultLabel.textContent=won?'YOU WON!':'TRY AGAIN!';
      resultMessage.textContent=`The word was ${secret}!`;
      result.hidden=false;
      renderWord();
      renderKeyboard();
    }
  };
}

;
(()=>{
  const ns='http://www.w3.org/2000/svg';
  function create(m){
    const layer=document.createElement('div');layer.className='spinner-carnival-lights';layer.setAttribute('aria-hidden','true');
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 560 560');layer.append(svg);m.querySelector('.spinner-wheel-wrap').append(layer);
    let visible=false;
    const syncVisibility=()=>layer.classList.toggle('is-lit',visible&&!document.hidden);
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncVisibility()});observer.observe(m);
    document.addEventListener('visibilitychange',syncVisibility);
    function setNames(count){
      svg.replaceChildren();if(!count)return;
      const arc=2*Math.PI/count,perSegment=Math.max(1,Math.floor(arc*249/30));
      const radius=Math.min(5.3,arc*249*.22);
      const circle=(parent,x,y,r,attributes)=>{const el=document.createElementNS(ns,'circle');for(const [key,value] of Object.entries({cx:x,cy:y,r,...attributes}))el.setAttribute(key,String(value));parent.append(el)};
      for(let segment=0;segment<count;segment++){
        const group=document.createElementNS(ns,'g');group.dataset.segment=String(segment);svg.append(group);
        for(let i=0;i<perSegment;i++){
          const angle=-Math.PI/2+arc*(segment+(i+.5)/perSegment),x=280+249*Math.cos(angle),y=280+249*Math.sin(angle);
          const bulb=document.createElementNS(ns,'g');bulb.style.setProperty('--bulb-delay',`${-((segment*perSegment+i)%8)*.3}s`);group.append(bulb);
          circle(bulb,x,y,radius*2.5,{class:'spinner-carnival-bulb-glow'});
          circle(bulb,x,y,radius+1.8,{fill:'#845229',stroke:'#ffe3a1','stroke-width':1});
          circle(bulb,x,y,radius,{fill:'#e8b75b'});
          circle(bulb,x,y,radius,{class:'spinner-carnival-bulb-light'});
          circle(bulb,x-radius*.25,y-radius*.3,radius*.28,{fill:'#fffdf0',opacity:.9});
        }
      }
    }
    return {setNames,rotate:rotation=>{svg.style.transform=`rotate(${rotation}rad)`},cleanup:()=>{observer.disconnect();document.removeEventListener('visibilitychange',syncVisibility);layer.remove()}};
  }
  window.TeacherTilesCarnivalSpinner={create};
})();

;
function setupSpinner(m){
  const canvas=m.querySelector('.spinner-canvas');
  const ctx=canvas.getContext('2d');
  const carnival=m.dataset.tileSkin==='spinner-carnival';
  const lights=carnival?window.TeacherTilesCarnivalSpinner.create(m):null;
  const spinButton=m.querySelector('.spinner-spin-button');
  const winner=m.querySelector('.spinner-winner');
  const resultOverlay=m.querySelector('.spinner-result-overlay');
  const resultName=m.querySelector('.spinner-result-name');
  const spinAgainButton=m.querySelector('.spinner-spin-again');
  const confettiLayer=m.querySelector('.spinner-confetti-layer');
  const spinAudio=m.querySelector('.spinner-spin-audio');
  const input=m.querySelector('.spinner-name-input');
  const addButton=m.querySelector('.spinner-add-name');
  const list=m.querySelector('.spinner-name-list');
  const bgButton=m.querySelector('.spinner-bg');
  const fontButton=m.querySelector('.spinner-font');
  const settings=m.querySelector('.spinner-settings');
  const namesButton=document.createElement('button');
  namesButton.type='button';namesButton.className='spinner-names-toggle';
  namesButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg><span>Names</span>';
  namesButton.setAttribute('aria-label','Edit Spinner Names');
  namesButton.setAttribute('aria-expanded','false');
  const drawerTitle=document.createElement('strong');drawerTitle.className='spinner-drawer-title';drawerTitle.textContent='Spinner Names';
  settings.prepend(drawerTitle);settings.hidden=true;
  m.append(namesButton,settings);
  function closeNames(){
    if(settings.contains(document.activeElement))document.activeElement.blur();
    settings.hidden=true;namesButton.setAttribute('aria-expanded','false');
  }
  namesButton.addEventListener('click',event=>{
    event.stopPropagation();
    if(!settings.hidden){closeNames();return}
    settings.hidden=false;namesButton.setAttribute('aria-expanded','true');input.focus({preventScroll:true});
  });
  const outsideNames=event=>{if(!m.contains(event.target))closeNames()};
  const escapeNames=event=>{if(event.key==='Escape'&&!settings.hidden){event.stopPropagation();closeNames();namesButton.focus({preventScroll:true})}};
  document.addEventListener('pointerdown',outsideNames);
  settings.addEventListener('keydown',escapeNames);
  settings.addEventListener('wheel',event=>{if(!event.ctrlKey)event.stopPropagation()},{passive:true});
  m.addEventListener('pointerleave',closeNames);

  let names=['Alex','Jordan','Taylor','Morgan'];
  let rotation=0;
  let spinning=false;
  let raf=0;
  let winnerVisible=false;
  let spinGeneration=0,cancelMetadata=null;

  const syncSpinnerAudio=()=>{
    spinAudio.volume=clamp(.62*tileAudioLevel(m),0,1);
    if(spinAudio.volume<=0&&!spinAudio.paused)spinAudio.pause();
  };
  m.addEventListener('teachertiles:tileaudiochange',syncSpinnerAudio);
  window.addEventListener('teachertiles:audiopreferenceschange',syncSpinnerAudio);
  syncSpinnerAudio();

  const palette=carnival?[
    ['#ffe9b9','#eeae50'],['#ffd2d0','#e86e82'],['#c4eafa','#68abd4'],
    ['#d4eedb','#70b897'],['#e4d8fb','#b18cdd'],['#ffdebd','#f69765']
  ]:[
    ['#bcdcff','#91bdf5'],['#ffdad1','#f7a999'],['#fff0ba','#f1d17b'],['#c8eadb','#94cfb6'],
    ['#e1d4ff','#bfa6ed'],['#ffdae8','#eeacc5'],['#c7ecf1','#91cbd5'],['#e4edc0','#bed18e']
  ];

  const getWheelFont=()=>{
    const family=getComputedStyle(m).getPropertyValue('--module-font').trim();
    return family||'Inter,system-ui,sans-serif';
  };

  function renderNameList(){
    lights?.setNames(names.length);
    namesButton.querySelector('span').textContent=`Names · ${names.length}`;
    list.replaceChildren();
    names.forEach((name,i)=>{
      const chip=document.createElement('div');
      chip.className='spinner-name-chip';
      const text=document.createElement('span');
      text.textContent=name;
      const remove=document.createElement('button');
      remove.type='button';
      remove.setAttribute('aria-label',`Remove ${name}`);
      remove.textContent='×';
      remove.addEventListener('click',()=>{
        if(spinning)return;
        names.splice(i,1);
        renderNameList();
        drawWheel();
        winner.textContent=names.length?'CLICK TO SPIN':'ADD NAMES';
        notifyBoardChanged('spinner-names');
      });
      chip.append(text,remove);
      list.append(chip);
    });
  }

  function drawWheel(){
    lights?.rotate(rotation);
    const dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    const size=560;
    const wheelWrap=canvas.parentElement;
    const displaySize=Math.max(1,Math.min(wheelWrap.clientWidth,wheelWrap.clientHeight));
    m.style.setProperty('--spinner-wheel-size',`${displaySize}px`);
    m.style.setProperty('--spinner-wheel-radius',`${displaySize/2}px`);
    const resolution=Math.min(2048,Math.max(560,Math.round(displaySize*dpr)));
    if(canvas.width!==resolution||canvas.height!==resolution){
      canvas.width=resolution;
      canvas.height=resolution;
      canvas.style.aspectRatio='1';
    }
    ctx.setTransform(resolution/size,0,0,resolution/size,0,0);
    ctx.clearRect(0,0,size,size);

    const cx=size/2,cy=size/2,r=268;
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(rotation);

    if(!names.length){
      ctx.beginPath();
      ctx.arc(0,0,r,0,Math.PI*2);
      ctx.fillStyle='#ececef';
      ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.12)';
      ctx.lineWidth=3;
      ctx.stroke();
      ctx.restore();
      return;
    }

    const arc=Math.PI*2/names.length;
    const wheelFont=getWheelFont();
    const labelStart=68;
    const labelEnd=r-(carnival?46:16);
    const labelWidth=labelEnd-labelStart;

    const fitLabel=(name,maxFont)=>{
      const clean=String(name).trim()||'—';
      let lines=[clean];
      const words=clean.split(/\s+/);
      if(words.length>1){
        let best=[clean];
        let bestBalance=Infinity;
        for(let split=1;split<words.length;split++){
          const candidate=[words.slice(0,split).join(' '),words.slice(split).join(' ')];
          const balance=Math.max(...candidate.map(line=>line.length));
          if(balance<bestBalance){best=candidate;bestBalance=balance;}
        }
        lines=best;
      }
      let fontSize=maxFont;
      const fits=()=>{
        ctx.font=`700 ${fontSize}px ${wheelFont}`;
        return lines.every(line=>ctx.measureText(line).width<=labelWidth);
      };
      while(fontSize>7&&!fits())fontSize-=.5;
      if(!fits()&&lines.length===1&&clean.length>1){
        const split=Math.ceil(clean.length/2);
        lines=[clean.slice(0,split),clean.slice(split)];
        fontSize=maxFont;
        while(fontSize>7&&!fits())fontSize-=.5;
      }
      return{lines,fontSize};
    };

    names.forEach((name,i)=>{
      const start=-Math.PI/2+i*arc;
      const end=start+arc;
      const middle=start+arc/2;

      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.arc(0,0,r,start,end);
      ctx.closePath();
      const [innerColor,outerColor]=palette[i%palette.length];
      const fill=ctx.createRadialGradient(0,0,r*.08,0,0,r);
      fill.addColorStop(0,innerColor);
      fill.addColorStop(1,outerColor);
      ctx.fillStyle=fill;
      ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.82)';
      ctx.lineWidth=2.5;
      ctx.stroke();

      ctx.save();
      ctx.rotate(middle);
      const upsideDown=Math.cos(middle)<0;
      if(upsideDown)ctx.rotate(Math.PI);
      const labelCenter=(labelStart+labelEnd)/2;
      ctx.translate(upsideDown?-labelCenter:labelCenter,0);
      ctx.fillStyle='#243348';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      const maxFont=Math.max(10,Math.min(25,arc*112*.72));
      const fitted=fitLabel(name,maxFont);
      ctx.font=`700 ${fitted.fontSize}px ${wheelFont}`;
      ctx.lineJoin='round';
      ctx.shadowColor='rgba(255,255,255,.45)';
      ctx.shadowOffsetY=1;
      const lineHeight=fitted.fontSize*1.08;
      fitted.lines.forEach((line,lineIndex)=>{
        const y=(lineIndex-(fitted.lines.length-1)/2)*lineHeight;
        ctx.fillText(line,0,y);
      });
      ctx.restore();
    });

    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.strokeStyle=carnival?'#8b5734':'#fff';
    ctx.lineWidth=carnival?12:9;
    ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r-6,0,Math.PI*2);
    ctx.strokeStyle=carnival?'#ffe7a5':'rgba(35,52,77,.13)';ctx.lineWidth=carnival?5:1.5;ctx.stroke();
    if(carnival){
      ctx.beginPath();ctx.arc(0,0,249,0,Math.PI*2);ctx.strokeStyle='#b37e43';ctx.lineWidth=18;ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,238,0,Math.PI*2);ctx.strokeStyle='#ffe7a5';ctx.lineWidth=2;ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0,0,56,0,Math.PI*2);
    ctx.fillStyle='rgba(255,255,255,.2)';
    ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.72)';
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.restore();
  }

  function addName(){
    const value=input.value.trim();
    if(!value||spinning)return;
    names.push(value);
    input.value='';
    renderNameList();
    drawWheel();
    winner.textContent='CLICK TO SPIN';
    input.focus({preventScroll:true});
    notifyBoardChanged('spinner-names');
  }

  function fireSpinnerConfetti(){
    window.TeacherTilesTileEffects.launch(confettiLayer);
  }

  function dismissWinner(){
    if(!winnerVisible)return;
    winnerVisible=false;
    resultOverlay.classList.remove('is-visible');
    resultOverlay.hidden=true;
    winner.textContent=names.length?'CLICK TO SPIN':'ADD NAMES';
  }

  function showWinner(name){
    if(!m.isConnected)return;
    window.TeacherTilesImpact?.('spins');
    winnerVisible=true;
    winner.textContent=name;
    resultName.textContent=name;
    resultOverlay.hidden=false;
    resultOverlay.classList.remove('is-visible');
    void resultOverlay.offsetWidth;
    resultOverlay.classList.add('is-visible');

    m.classList.remove('spinner-pop');
    void m.offsetWidth;
    m.classList.add('spinner-pop');

    fireSpinnerConfetti();
    playUiSfx('tile-effect',1,m);
    playUiSfx('confetti-celebration',1,m);
  }

  async function spin(){
    if(!m.isConnected||spinning||winnerVisible||names.length<1)return;
    const generation=++spinGeneration;
    closeNames();

    spinning=true;
    m.classList.add('is-spinning');
    spinButton.disabled=true;
    winner.textContent='SPINNING…';

    resultOverlay.classList.remove('is-visible');
    resultOverlay.hidden=true;

    const arc=Math.PI*2/names.length;

    // Choose a target segment, but stop inside its safe center zone rather than on an edge.
    const targetIndex=Math.floor(Math.random()*names.length);
    const safety=arc*.18;
    const jitterRange=Math.max(0,arc/2-safety);
    const centerJitter=(Math.random()*2-1)*jitterRange*.55;

    // Segments are drawn starting at -PI/2 before wheel rotation.
    // The fixed pointer is at -PI/2, so solve the final rotation that places
    // the selected segment's interior point directly beneath the pointer.
    const targetLocalAngle=-Math.PI/2+(targetIndex+.5)*arc+centerJitter;
    const desiredRotation=-Math.PI/2-targetLocalAngle;

    const tau=Math.PI*2;
    const currentNorm=((rotation%tau)+tau)%tau;
    const desiredNorm=((desiredRotation%tau)+tau)%tau;

    let delta=desiredNorm-currentNorm;
    if(delta<0)delta+=tau;

    const turns=5+Math.floor(Math.random()*3);
    const total=turns*tau+delta;
    const startRotation=rotation;

    spinAudio.pause();
    spinAudio.currentTime=0;

    if(!Number.isFinite(spinAudio.duration)||spinAudio.duration<=0){
      await new Promise(resolve=>{
        const done=()=>{clearTimeout(timeout);spinAudio.removeEventListener('loadedmetadata',done);spinAudio.removeEventListener('error',done);cancelMetadata=null;resolve()};
        const timeout=setTimeout(done,2000);cancelMetadata=done;
        spinAudio.addEventListener('error',done,{once:true});
        spinAudio.addEventListener('loadedmetadata',done,{once:true});
        spinAudio.load();
      });
    }

    if(generation!==spinGeneration||!m.isConnected)return;
    const duration=Math.max(600,(Number.isFinite(spinAudio.duration)?spinAudio.duration:3.683)*1000);
    const start=performance.now();
    const ease=t=>1-Math.pow(1-t,4);

    syncSpinnerAudio();
    if(spinAudio.volume>0)spinAudio.play().catch(()=>{});

    cancelAnimationFrame(raf);
    const tick=now=>{
      if(generation!==spinGeneration||!m.isConnected)return;
      const t=Math.min(1,(now-start)/duration);
      rotation=startRotation+total*ease(t);
      drawWheel();

      if(t<1){
        raf=requestAnimationFrame(tick);
      }else{
        rotation=startRotation+total;
        drawWheel();

        spinning=false;
        m.classList.remove('is-spinning');
        spinButton.disabled=false;

        if(!spinAudio.paused){
          spinAudio.pause();
          spinAudio.currentTime=spinAudio.duration||0;
        }

        // Determine the actual winning segment from the wheel's final physical
        // position under the fixed pointer. This guarantees popup = landed tile.
        const finalNorm=((rotation%tau)+tau)%tau;
        const pointerLocal=(((-Math.PI/2-finalNorm)+tau)%tau);
        const segmentIndex=Math.floor(((pointerLocal+Math.PI/2+tau)%tau)/arc)%names.length;

        showWinner(names[segmentIndex]);
      }
    };

    raf=requestAnimationFrame(tick);
  }

  bgButton.addEventListener('click',()=>{
    cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);
  });

  fontButton.addEventListener('click',()=>{
    cycleData(m,'font',FONT_OPTIONS);
    requestAnimationFrame(drawWheel);
  });

  addButton.addEventListener('click',addName);
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){
      e.preventDefault();
      addName();
    }
  });

  spinButton.addEventListener('click',e=>{
    e.stopPropagation();
    spin();
  });

  spinAgainButton?.addEventListener('click',e=>{
    e.preventDefault();
    e.stopPropagation();
    dismissWinner();
    spin();
  });

  canvas.addEventListener('click',e=>{
    e.stopPropagation();
    spin();
  });

  m.addEventListener('click',e=>{
    if(!winnerVisible)return;
    if(e.target.closest('.module-delete,.spinner-customization,.spinner-settings,.spinner-names-toggle,.resize-handle'))return;
    dismissWinner();
  });

  const ro=new ResizeObserver(()=>drawWheel());
  ro.observe(m);
  ro.observe(canvas.parentElement);
  const refreshWheelLayout=()=>requestAnimationFrame(drawWheel);
  m.addEventListener('pointerenter',refreshWheelLayout);
  m.addEventListener('pointerleave',refreshWheelLayout);

  renderNameList();
  drawWheel();

  const detachRosterLoader=attachClassRosterLoader(input.closest('.spinner-name-entry'),rosterNames=>{
    if(spinning)return;
    names=normalizeRosterNames(rosterNames);
    notifyBoardChanged('spinner-names');
    dismissWinner();
    renderNameList();
    drawWheel();
    winner.textContent=names.length?'CLICK TO SPIN':'ADD NAMES';
  });

  m._boardGetState=()=>({names:[...names],rotation});
  m._boardSetState=state=>{
    if(!state)return;
    names=Array.isArray(state.names)?state.names.map(String):[];
    rotation=Number(state.rotation)||0;
    spinning=false;
    dismissWinner();
    renderNameList();
    drawWheel();
    winner.textContent=names.length?'CLICK TO SPIN':'ADD NAMES';
  };

  const priorDeactivate=m._deactivate;
  m._deactivate=()=>{
    closeNames();
    spinGeneration++;cancelMetadata?.();cancelAnimationFrame(raf);spinning=false;
    spinAudio.pause();spinAudio.currentTime=0;spinButton.disabled=false;m.classList.remove('is-spinning');
    dismissWinner();winner.textContent=names.length?'CLICK TO SPIN':'ADD NAMES';priorDeactivate?.();
  };
  const prior=m._cleanup;
  m._cleanup=()=>{
    m._deactivate();prior?.();
    document.removeEventListener('pointerdown',outsideNames);
    m.removeEventListener('pointerleave',closeNames);
    detachRosterLoader();
    cancelAnimationFrame(raf);
    ro.disconnect();
    lights?.cleanup();
    m.removeEventListener('pointerenter',refreshWheelLayout);
    m.removeEventListener('pointerleave',refreshWheelLayout);
    m.removeEventListener('teachertiles:tileaudiochange',syncSpinnerAudio);
    window.removeEventListener('teachertiles:audiopreferenceschange',syncSpinnerAudio);
    spinAudio.pause();
    spinAudio.currentTime=0;
  };
}

;
function clearSelection(){for(const el of selectedModules)el.classList.remove('is-selected');selectedModules.clear()}

function selectModule(m){if(!m||!m.isConnected)return;selectedModules.add(m);m.classList.add('is-selected')}

function toggleSelection(m){if(selectedModules.has(m)){selectedModules.delete(m);m.classList.remove('is-selected')}else selectModule(m)}

function selectModules(modules,{add=false}={}){if(!add)clearSelection();for(const m of modules)selectModule(m)}

function notifyBoardChanged(reason='change'){
  if(boardChangeSuspended)return;
  clearTimeout(boardChangeTimer);
  boardChangeTimer=setTimeout(()=>{
    window.dispatchEvent(new CustomEvent('teachertiles:boardchange',{detail:{reason}}));
  },90);
}

function withBoardChangesSuspended(fn){
  boardChangeSuspended++;
  try{return fn()}finally{boardChangeSuspended=Math.max(0,boardChangeSuspended-1)}
}

function isTypingTarget(target){
  if(!(target instanceof Element))return false;
  return Boolean(target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'));
}

function disableModuleSpellcheck(root){
  if(!(root instanceof Element))return;
  if(root.classList.contains('module'))root.setAttribute('spellcheck','false');
  const fields=[];
  if(root.matches('input,textarea,[contenteditable]'))fields.push(root);
  fields.push(...root.querySelectorAll('input,textarea,[contenteditable]'));
  for(const field of fields){
    if(field.dataset.spellcheckManaged==='true')continue;
    field.spellcheck=false;
    field.setAttribute('spellcheck','false');
  }
}

function captureModuleTransform(m){
  if(m?._tileFullscreenTransform)return {...m._tileFullscreenTransform};
  const restingHeight=Number(m?._transientRestingHeight);
  return{
    left:m.offsetLeft,
    top:m.offsetTop,
    width:m.offsetWidth,
    height:Number.isFinite(restingHeight)?restingHeight:m.offsetHeight,
    rotation:m.dataset.stickerRotation??null,
    snapGroup:m.dataset.snapGroup??null,
    uniformScale:tileUniformScale(m)
  };
}

function applyModuleTransform(m,state){
  if(!m||!state)return;
  const priorSnapGroup=m.dataset.snapGroup||'';
  const displayHeightOffset=Number(m._resizeDisplayHeightOffset)||0;
  const legacyScale=Math.max(.5,Math.min(1,Number(state.uniformScale)||1));
  const stateHeight=(Number(state.height)||m.offsetHeight)*legacyScale;
  if(displayHeightOffset)m._transientRestingHeight=stateHeight;
  Object.assign(m.style,{left:`${state.left}px`,top:`${state.top}px`,width:`${state.width*legacyScale}px`,height:`${stateHeight+displayHeightOffset}px`});
  fitTileDisplaySize(m,state.width*legacyScale,stateHeight+displayHeightOffset);
  if(state.rotation!==null){
    m.dataset.stickerRotation=String(state.rotation);
    m.style.setProperty('--sticker-rotation',`${state.rotation}deg`);
    const readout=m.querySelector('.sticker-rotation-readout');
    if(readout)readout.textContent=`${Math.round(((Number(state.rotation)%360)+360)%360)}°`;
  }
  if(state.snapGroup!==undefined){
    if(state.snapGroup)m.dataset.snapGroup=String(state.snapGroup);
    else delete m.dataset.snapGroup;
    if(priorSnapGroup)refreshSnapGroupState(priorSnapGroup);
    if(state.snapGroup)refreshSnapGroupState(String(state.snapGroup));
    else m.classList.remove('is-snap-grouped');
  }
  if(m.dataset.type==='sticker')updateStickerVisualSize(m);
}

function transformsDiffer(a,b){
  if(!a||!b)return true;
  if(Math.abs((a.uniformScale||1)-(b.uniformScale||1))>.001)return true;
  return Math.abs(a.left-b.left)>.1||Math.abs(a.top-b.top)>.1||Math.abs(a.width-b.width)>.1||Math.abs(a.height-b.height)>.1||String(a.rotation)!==String(b.rotation)||String(a.snapGroup)!==String(b.snapGroup);
}

function historyElements(action){
  if(action.type==='transform'||action.type==='tile-edit'||action.type==='tab-merge')return action.entries.map(entry=>entry.el);
  if(action.type==='delete')return action.entries.map(entry=>entry.el);
  if(action.type==='drawing'||action.type==='skin')return action.el?[action.el]:[];
  return action.elements||[];
}

function finalizeHistoryAction(action){
  if(!action)return;
  if(action.type==='drawing')return;
  for(const el of historyElements(action))if(el&&!el.isConnected)el._cleanup?.();
}

function recordHistory(action){
  if(applyingHistory||!action)return;
  if(action.type==='add' && !window.ClassConnectPolicy){
    let tiles=0,stickers=0;
    for(const element of action.elements){
      if(element.dataset.type==='sticker')stickers++;
      else if(element.dataset.type && element.classList.contains('module'))tiles++;
    }
    if(tiles||stickers)window.TeacherTilesPlacement?.(tiles,stickers);
  }
  undoStack.push(action);
  while(undoStack.length>HISTORY_LIMIT)finalizeHistoryAction(undoStack.shift());
  while(redoStack.length)finalizeHistoryAction(redoStack.pop());
  notifyBoardChanged(action.type||'history');
}

function recordTransformHistory(modules,before){
  if(applyingHistory)return;
  const entries=[];
  for(const el of modules){
    if(!el||!el.isConnected)continue;
    const prior=before.get(el);
    const after=captureModuleTransform(el);
    if(prior&&transformsDiffer(prior,after))entries.push({el,before:prior,after});
  }
  if(entries.length)recordHistory({type:'transform',entries});
}

function detachHistoryElements(elements){
  if(window.ClassConnectPolicy&&!ClassConnectPolicy.canDelete())return;
  const snapGroups=new Set(elements.map(el=>el?.dataset.snapGroup).filter(Boolean));
  for(const el of elements){
    selectedModules.delete(el);
    el.classList.remove('is-selected','is-over-trash','is-dragging');
    window.TeacherTilesBoardSessions?.historyDetach?.(el);
    el._deactivate?.();
    for(const media of el.querySelectorAll('audio,video'))media.pause();
    for(const sound of el._activeTileSounds||[]){sound.pause();releaseBoostedMedia(sound)}
    el._activeTileSounds?.clear();
    if(el.isConnected)el.remove();
  }
  for(const id of snapGroups)refreshSnapGroupState(id);
}

function reactivateHistoryTile(el){
  if(el._planLocked){window.TeacherTilesTabs?.render(el);return}
  if(el._planSnapshot)restoreUnlockedTile(el);
  el._reactivate?.();
  window.TeacherTilesBoardSessions?.historyRestore?.(el);
}

function restoreDeletedEntries(entries){
  const snapGroups=new Set();
  for(const entry of [...entries].reverse()){
    const {el,nextSibling}=entry;
    if(el.dataset.snapGroup)snapGroups.add(el.dataset.snapGroup);
    if(el.isConnected)continue;
    if(nextSibling?.parentNode===workspace)workspace.insertBefore(el,nextSibling);
    else workspace.appendChild(el);
    reactivateHistoryTile(el);
  }
  for(const id of snapGroups)refreshSnapGroupState(id);
}

function applyHistoryAction(action,direction){
  applyingHistory=true;
  try{
    if(action.type==='add'){
      if(direction==='undo')detachHistoryElements(action.elements);
      else for(const el of action.elements)if(!el.isConnected){workspace.appendChild(el);reactivateHistoryTile(el)}
    }else if(action.type==='delete'){
      if(direction==='undo')restoreDeletedEntries(action.entries);
      else detachHistoryElements(action.entries.map(entry=>entry.el));
    }else if(action.type==='transform'){
      for(const entry of action.entries){
        applyModuleTransform(entry.el,direction==='undo'?entry.before:entry.after);
        if(isTilePinned(entry.el))capturePinnedTileScreenAnchor(entry.el,{baseScale:Number(entry.el.dataset.pinBaseScale)||boardCamera.scale});
      }
     }else if(action.type==='tab-merge'){
      const [target,source]=action.entries;
      target.el=restoreTileEdit(target.el,direction==='undo'?target.before:target.after);
      if(direction==='undo'){
        restoreDeletedEntries([source]);
        source.el=restoreTileEdit(source.el,source.before);
      }else detachHistoryElements([source.el]);
    }else if(action.type==='tile-edit'){
      for(const entry of action.entries)entry.el=restoreTileEdit(entry.el,direction==='undo'?entry.before:entry.after);
    }else if(action.type==='skin'){
      action.el=applyTileSkinToModule(action.el,direction==='undo'?action.before:action.after,{record:false});
    }else if(action.type==='drawing'){
      action.el?._setDrawHistoryCursor?.(direction==='undo'?action.before:action.after);
    }
    const active=historyElements(action).filter(el=>el.isConnected);
    if(active.length)selectModules(active);
    else clearSelection();
    updateWorkspaceEmptyState();
  }finally{applyingHistory=false}
}

function undoBoardAction(){
  window.TeacherTilesEditHistory?.flush();
  const action=undoStack.pop();
  if(!action)return;
  applyHistoryAction(action,'undo');
  redoStack.push(action);
  notifyBoardChanged('undo');
}

function redoBoardAction(){
  window.TeacherTilesEditHistory?.flush();
  const action=redoStack.pop();
  if(!action)return;
  applyHistoryAction(action,'redo');
  undoStack.push(action);
  notifyBoardChanged('redo');
}

function deleteModules(modules,{record=true}={}){
  if(window.ClassConnectPolicy&&!ClassConnectPolicy.canDelete())return;
  const unique=[...new Set(modules)].filter(el=>el?.isConnected&&el.classList.contains('module'));
  if(!unique.length)return;
  const entries=unique.map(el=>({el,nextSibling:el.nextSibling}));
  if(record)recordHistory({type:'delete',entries});
  detachHistoryElements(unique);
  updateWorkspaceEmptyState();
}

;
globalThis.TeacherTilesClassGrades = Object.freeze({
  allowsPbis(grade) { return !['9', '10', '11', '12', 'Higher-Ed'].includes(String(grade)); }
});

;
const CLASS_CONNECT_PIN_EMOJIS=['😀','😊','😎','🤓','🥳','🦉','🐸','🦊','🐱','🐶','🐼','🐙','🦋','🌻','🌈','⭐','🚀','⚽','🎨','🎵','📚','🍀','🐢','🦖','🍎'];
function normalizeClassStudentPin(pin){return Array.isArray(pin)&&pin.length===3&&pin.every(n=>Number.isInteger(n)&&n>=0&&n<25)?[...pin]:null;}
function randomClassStudentPin(){const result=[];while(result.length<3){const n=crypto.getRandomValues(new Uint32Array(1))[0];if(n<4294967275)result.push(n%25);}return result;}
function ensureClassStudentPins(c){if(!c.requireStudentPin)return;c.studentProfiles ||= {};for(const name of c.students){const key=starChartStudentKey(name),profile=c.studentProfiles[key] ||= {id:key,avatarVersion:'',emoji:'',image:''};if(!normalizeClassStudentPin(profile.pin))profile.pin=randomClassStudentPin();}}
const CLASS_GRADE_LEVELS=Object.freeze(['Pre-K','K','1','2','3','4','5','6','7','8','9','10','11','12','Higher-Ed']);
function normalizeClassGradeLevel(value){return CLASS_GRADE_LEVELS.includes(String(value))?String(value):'';}
function defaultClassPbisEnabled(gradeLevel){return gradeLevel!=='Higher-Ed'&&!(Number(gradeLevel)>=7);}

function normalizeClassLogo(value){
  const logo=String(value||'').trim();
  return logo?Array.from(logo).slice(0,8).join(''):'👥';
}

function normalizeRosterNames(values){
  const names=[];
  const seen=new Set();
  for(const raw of Array.isArray(values)?values:[]){
    const name=String(raw||'').trim().replace(/\s+/g,' ');
    const key=name.toLocaleLowerCase();
    if(!name||seen.has(key))continue;
    seen.add(key);
    names.push(name.slice(0,60));
  }
  return names.slice(0,300);
}

function starChartStudentKey(name){
  return`student:${String(name||'').trim().toLocaleLowerCase()}`;
}

function normalizeStarChartCount(value){
  return Math.max(0,Math.min(9999,Math.round(Number(value)||0)));
}

function normalizeStarChartProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourceStudents=source.studentStars&&typeof source.studentStars==='object'&&!Array.isArray(source.studentStars)?source.studentStars:{};
  const studentStars={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    studentStars[key]=normalizeStarChartCount(sourceStudents[key]??sourceStudents[name]);
  });
  return{
    mode:source.mode==='whole'?'whole':'student',
    wholeClassStars:normalizeStarChartCount(source.wholeClassStars),
    studentStars
  };
}

function normalizeClassMeterProgress(value){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  return{
    fill:Math.max(0,Math.min(100,Number(source.fill)||0)),
    wins:normalizeStarChartCount(source.wins)
  };
}

function normalizeCollectionProgress(value){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const fillLineRaw=Number(source.fillLine);
  return{
    item:COLLECTION_ITEM_TYPES.has(source.item)?source.item:'pompom',
    count:Math.max(0,Math.min(80,Math.round(Number(source.count)||0))),
    filled:Boolean(source.filled),
    jarsFilled:normalizeStarChartCount(source.jarsFilled),
    fillLine:Number.isFinite(fillLineRaw)?Math.max(.24,Math.min(.72,fillLineRaw)):.32
  };
}

function normalizePunchcardProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourceStudentPoints=source.studentPoints&&typeof source.studentPoints==='object'&&!Array.isArray(source.studentPoints)?source.studentPoints:{};
  const sourceStudentProgress=source.studentProgress&&typeof source.studentProgress==='object'&&!Array.isArray(source.studentProgress)?source.studentProgress:{};
  const studentPoints={},studentProgress={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    studentPoints[key]=normalizeStarChartCount(sourceStudentPoints[key]??sourceStudentPoints[name]);
    studentProgress[key]=Math.max(0,Math.min(9,Math.round(Number(sourceStudentProgress[key]??sourceStudentProgress[name])||0)));
  });
  return{
    wholeClassPoints:normalizeStarChartCount(source.wholeClassPoints),
    wholeClassProgress:Math.max(0,Math.min(9,Math.round(Number(source.wholeClassProgress)||0))),
    studentPoints,
    studentProgress
  };
}

function normalizeRacerProgress(value,students=[]){
  const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  const sourcePositions=source.positions&&typeof source.positions==='object'&&!Array.isArray(source.positions)?source.positions:{};
  const sourceWins=source.studentWins&&typeof source.studentWins==='object'&&!Array.isArray(source.studentWins)?source.studentWins:{};
  const sourceFinished=source.finished&&typeof source.finished==='object'&&!Array.isArray(source.finished)?source.finished:{};
  const positions={},studentWins={},finished={};
  normalizeRosterNames(students).forEach(name=>{
    const key=starChartStudentKey(name);
    positions[key]=Math.max(0,Math.min(100,Number(sourcePositions[key]??sourcePositions[name])||0));
    studentWins[key]=normalizeStarChartCount(sourceWins[key]??sourceWins[name]);
    finished[key]=Boolean(sourceFinished[key]??sourceFinished[name])||positions[key]>=100;
    if(finished[key])positions[key]=100;
  });
  return{positions,studentWins,finished};
}

// Seating layouts share the existing account-scoped, encrypted class storage.
function normalizeSeatingChart(value,students){
  if(!value||!Array.isArray(value.desks))return null;
  const names=new Set(students),used=new Set();
  const bounded=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
  return {layout:['rows','groups','horseshoe'].includes(value.layout)?value.layout:'rows',desks:value.desks.filter(d=>d&&typeof d==='object').slice(0,80).map(d=>{
    const kind=['desk','table','teacher','large','square','crescent','trapezoid'].includes(d.kind)?d.kind:'desk';
    const name=kind==='desk'&&names.has(d.name)&&!used.has(d.name)?d.name:'';if(name)used.add(name);
    return {name,kind,x:bounded(d.x,-100,100),y:bounded(d.y,-100,100),angle:[0,90,180,270].includes(d.angle)?d.angle:0,pinned:kind==='desk'&&!!d.pinned&&(!d.name||!!name)};
  })};
}

function writeClassSeatingChart(classId,value,source){
  const classes=readClassRosters(),roster=classes.find(item=>item.id===classId);
  if(!roster)return null;
  const chart=normalizeSeatingChart(value,roster.students);
  if(JSON.stringify(chart)===JSON.stringify(roster.seatingChart))return chart;
  roster.seatingChart=chart;
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:seatingchange',{detail:{classId,chart,source}}));
  schedulePbisCloudSave();
  return chart;
}

function readClassRosters(){
  try{
    const value=JSON.parse(localStorage.getItem(classRostersStorageKey())||'[]');
    if(!Array.isArray(value))return [];
    return value.filter(Boolean).map((item,index)=>{
      const students=normalizeRosterNames(item.students);
      return{
        id:String(item.id||`class-${index+1}`),
        name:String(item.name||`Class ${index+1}`).trim().slice(0,50)||`Class ${index+1}`,
        logo:normalizeClassLogo(item.logo),
        logoImage:normalizeProfileImage(item.logoImage),
        gradeLevel:normalizeClassGradeLevel(item.gradeLevel),
        students,
        pbisEnabled:TeacherTilesClassGrades.allowsPbis(item.gradeLevel)&&(typeof item.pbisEnabled==='boolean'?item.pbisEnabled:defaultClassPbisEnabled(normalizeClassGradeLevel(item.gradeLevel))),
        showAddStudent:item.showAddStudent!==false,
        requireStudentPin:item.requireStudentPin===true,
        studentBoards:item.studentBoards===true,
        allowStudentEmojiEditing:item.allowStudentEmojiEditing===true,
        pbisStats:normalizeClassPbisPreferences(item.pbisStats),
        studentProfiles:normalizeStudentProfiles(item.studentProfiles,students,String(item.id||`class-${index+1}`)),
        seatingChart:normalizeSeatingChart(item.seatingChart,students),
        starChart:normalizeStarChartProgress(item.starChart,students),
        classMeter:normalizeClassMeterProgress(item.classMeter),
        collectionJar:normalizeCollectionProgress(item.collectionJar),
        punchcards:normalizePunchcardProgress(item.punchcards,students),
        eggHatching:normalizePunchcardProgress(item.eggHatching,students),
        flowerPots:normalizePunchcardProgress(item.flowerPots,students),
        racer:normalizeRacerProgress(item.racer,students)
      };
    });
  }catch{return []}
}

function markPbisLocalDirty(classes){
  const signature=JSON.stringify(Array.isArray(classes)?classes:[]);
  localStorage.setItem(pbisDirtyStorageKey(),signature);
  return signature;
}

function clearPbisLocalDirty(signature,scope=window.TeacherTilesClassScope||'local'){
  const key=pbisDirtyStorageKey(scope);
  if(localStorage.getItem(key)===signature)localStorage.removeItem(key);
}

function queueEncryptedClassSave(classes,description='classes'){
  const snapshot=structuredClone(Array.isArray(classes)?classes:[]);
  const scope=window.TeacherTilesClassScope||'local';
  const signature=JSON.stringify(snapshot);
  if(lastEncryptedClassSaveSignatureByScope.get(scope)===signature||pendingEncryptedClassSaveSignatureByScope.get(scope)===signature)return encryptedClassSaveQueue;
  pendingEncryptedClassSaveSignatureByScope.set(scope,signature);
  encryptedClassSaveQueue=encryptedClassSaveQueue.catch(()=>{}).then(()=>{
    if((window.TeacherTilesClassScope||'local')!==scope)return;
    const save=window.TeacherTilesEncryptedClasses?.save;
    if(typeof save!=='function')return;
    window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'saving'}}));
    return save(snapshot).then(()=>{
      window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'saved'}}));
      lastEncryptedClassSaveSignatureByScope.set(scope,signature);
      clearPbisLocalDirty(signature,scope);
    });
  }).catch(error=>{console.error(`TeacherTiles could not save encrypted ${description}`,error);window.dispatchEvent(new CustomEvent('teachertiles:classsavestatus',{detail:{scope,status:'error'}}));}).finally(()=>{
    if(pendingEncryptedClassSaveSignatureByScope.get(scope)===signature)pendingEncryptedClassSaveSignatureByScope.delete(scope);
  });
  return encryptedClassSaveQueue;
}

function cancelPendingPbisCloudSave(){
  clearTimeout(pbisCloudSaveTimer);
  pbisCloudSaveTimer=0;
  pbisCloudSaveScope='';
}

function flushPbisCloudSave(){
  if(!pbisCloudSaveTimer&&!pbisCloudSaveScope)return;
  clearTimeout(pbisCloudSaveTimer);
  pbisCloudSaveTimer=0;
  const scope=pbisCloudSaveScope;
  pbisCloudSaveScope='';
  if(!scope||(window.TeacherTilesClassScope||'local')!==scope)return;
  const latest=readClassRosters();
  queueEncryptedClassSave(latest,'PBIS stats');
}

function schedulePbisCloudSave(){
  const scope=window.TeacherTilesClassScope||'local';
  if(pbisCloudSaveScope&&pbisCloudSaveScope!==scope)cancelPendingPbisCloudSave();
  pbisCloudSaveScope=scope;
  if(!pbisCloudSaveTimer)pbisCloudSaveTimer=setTimeout(flushPbisCloudSave,PBIS_CLOUD_SAVE_INTERVAL);
}

function writeClassRosters(classes){
  for(const roster of classes){
    if(!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))roster.pbisEnabled=false;
    ensureClassStudentPins(roster);
  }
  cancelPendingPbisCloudSave();
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes}}));
  queueEncryptedClassSave(classes);
}

// Only compare redeemable balances at the local award boundary. Loading,
// roster edits, in-progress fills, and cloud reconciliation never award points.
function trackPbisAwards(before, after) {
  let earned = 0;
  for (const field of ['wholeClassStars', 'wholeClassPoints', 'wins', 'jarsFilled']) {
    earned += Math.max(0, (after[field] || 0) - (before[field] || 0));
  }
  for (const field of ['studentStars', 'studentPoints', 'studentWins']) {
    for (const [key, value] of Object.entries(after[field] || {})) {
      earned += Math.max(0, value - (before[field]?.[key] || 0));
    }
  }
  if (earned) window.TeacherTilesPbisAward?.(earned);
}

function writeClassStarChart(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.starChart;
  roster.starChart=normalizeStarChartProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.starChart);
  window.dispatchEvent(new CustomEvent('teachertiles:starchartchange',{detail:{classId,progress:roster.starChart}}));
  schedulePbisCloudSave();
  return roster.starChart;
}

function writeClassMeter(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.classMeter;
  roster.classMeter=normalizeClassMeterProgress(value);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.classMeter);
  window.dispatchEvent(new CustomEvent('teachertiles:classmeterchange',{detail:{classId,progress:roster.classMeter}}));
  schedulePbisCloudSave();
  return roster.classMeter;
}

function writeClassCollection(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.collectionJar;
  roster.collectionJar=normalizeCollectionProgress(value);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.collectionJar);
  window.dispatchEvent(new CustomEvent('teachertiles:collectionchange',{detail:{classId,progress:roster.collectionJar}}));
  schedulePbisCloudSave();
  return roster.collectionJar;
}

function writeClassPunchcards(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.punchcards;
  roster.punchcards=normalizePunchcardProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.punchcards);
  window.dispatchEvent(new CustomEvent('teachertiles:punchcardchange',{detail:{classId,progress:roster.punchcards}}));
  schedulePbisCloudSave();
  return roster.punchcards;
}

function writeClassGrowth(classId,kind,value){
  if(!['eggHatching','flowerPots'].includes(kind))return null;
  const classes=readClassRosters(),roster=classes.find(item=>item.id===classId);if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster[kind];
  roster[kind]=normalizePunchcardProgress(value,roster.students);
  markPbisLocalDirty(classes);localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster[kind]);
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes}}));schedulePbisCloudSave();return roster[kind];
}

function writeClassRacer(classId,value){
  const classes=readClassRosters();
  const roster=classes.find(item=>item.id===classId);
  if(!roster||!TeacherTilesClassGrades.allowsPbis(roster.gradeLevel))return null;
  const before=roster.racer;
  roster.racer=normalizeRacerProgress(value,roster.students);
  markPbisLocalDirty(classes);
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  trackPbisAwards(before,roster.racer);
  window.dispatchEvent(new CustomEvent('teachertiles:racerchange',{detail:{classId,progress:roster.racer}}));
  schedulePbisCloudSave();
  return roster.racer;
}

// Only filter the picker. Save and sync paths must retain every encrypted roster.
function availableClassRosters(){
  const rows=readClassRosters(),access=TeacherTilesPlanAccess.get('classes',rows);
  return rows.filter(row=>access.allowed(row.id));
}
function readPbisClassRosters(){
  return availableClassRosters().filter(roster=>TeacherTilesClassGrades.allowsPbis(roster.gradeLevel));
}

function classRosterId(){
  return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`class-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
}

function attachClassRosterLoader(anchor,onLoad){
  if(!anchor||typeof onLoad!=='function')return()=>{};
  const row=document.createElement('div');
  row.className='tile-class-loader class-roster-picker';
  const module=anchor.closest('.module');
  const pbisTypes=['starchart','classmeter','collections','prizeboard','pbisconsole','punchcards','racer','egghatching','flowerpots'];
  const isPbisTile=pbisTypes.includes(module?.dataset.type);
  const rosters=isPbisTile?readPbisClassRosters:availableClassRosters;
  if(isPbisTile){
    module.classList.add('pbis-tile');
    if(!module.classList.contains('growth-module'))movePbisClassActionsToFooter(module);
  }
  const intro=anchor.parentElement;
  if([...intro.classList].some(name=>name.endsWith('-import'))){
    intro.classList.add('class-roster-intro');
    let mark=intro.querySelector('[class$="import__mark"]');
    if(!mark){mark=document.createElement('div');intro.prepend(mark)}
    mark.classList.add('class-roster-intro__icon');mark.setAttribute('aria-hidden','true');
    const icon=document.querySelector(`#context-menu [data-module="${CSS.escape(module?.dataset.type||'')}"] .context-menu__icon svg`);
    if(icon)mark.replaceChildren(icon.cloneNode(true));
    const title=intro.querySelector(':scope>strong');if(title)title.textContent='Load a Class';
  }
  const select=document.createElement('select');
  select.setAttribute('aria-label','Choose a saved class roster');
  const load=document.createElement('button');
  load.type='button';
  load.textContent='Load Class';
  const refresh=()=>{
    const current=select.value;
    const classes=rosters();
    select.replaceChildren(new Option(classes.length?'Choose a class…':isPbisTile?'No eligible classes':'No saved classes',''));
    classes.forEach(item=>select.add(new Option(`${item.name} (${item.students.length})`,item.id)));
    if(classes.some(item=>item.id===current))select.value=current;
    load.disabled=!select.value;
  };
  load.addEventListener('click',()=>{
    const roster=rosters().find(item=>item.id===select.value);
    if(roster)onLoad([...roster.students],roster);
  });
  select.addEventListener('change',()=>load.disabled=!select.value);
  row.append(select,load);
  anchor.before(row);
  refresh();
  const events=['teachertiles:classeschange','teachertiles:planchoices','teachertiles:accountchange'];
  for(const event of events)window.addEventListener(event,refresh);
  return()=>{for(const event of events)window.removeEventListener(event,refresh);};
}

function fitNameModuleToRoster(module,count,{namesPerRow=5,rowHeight=31,threshold=10}={}){
  if(!module)return;
  if(!module.dataset.rosterBaseHeight)module.dataset.rosterBaseHeight=String(Math.max(module.offsetHeight,Number.parseFloat(getComputedStyle(module).height)||0));
  const base=Number(module.dataset.rosterBaseHeight)||module.offsetHeight;
  const extraRows=Math.max(0,Math.ceil((Math.max(0,count)-threshold)/namesPerRow));
  const desired=Math.min(Math.max(base,base+extraRows*rowHeight),Math.max(base,BOARD_HEIGHT-module.offsetTop));
  module.style.height=`${desired}px`;
}

function bindStudentPointerDrag(chip,name,module,onDrop,{ghostClass='',skinId=''}={}){
  let pointerId=null;
  let startX=0,startY=0;
  let active=false;
  let ghost=null;

  const cleanup=()=>{
    ghost?.remove();ghost=null;active=false;pointerId=null;
    chip.classList.remove('is-dragging');
    module.classList.remove('is-dragging-student');
    module.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
  };

  chip.draggable=false;
  chip.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    pointerId=event.pointerId;startX=event.clientX;startY=event.clientY;
    chip.setPointerCapture(pointerId);
  });
  chip.addEventListener('pointermove',event=>{
    if(event.pointerId!==pointerId)return;
    if(!active&&Math.hypot(event.clientX-startX,event.clientY-startY)<5)return;
    if(!active){
      active=true;chip.classList.add('is-dragging');module.classList.add('is-dragging-student');
      ghost=document.createElement('div');ghost.className=`student-drag-ghost${ghostClass?` ${ghostClass}`:''}`;
      if(skinId)ghost.dataset.tileSkin=skinId;
      const art=chip.querySelector('.attendance-student-art')?.cloneNode(true);
      const label=document.createElement('span');label.textContent=name;
      if(art)ghost.append(art,label);else ghost.textContent=name;
      document.body.appendChild(ghost);
    }
    ghost.style.left=`${event.clientX}px`;ghost.style.top=`${event.clientY}px`;
    ghost.hidden=true;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-student-drop-target]');
    ghost.hidden=false;
    module.querySelectorAll('.is-drop-target').forEach(node=>node.classList.remove('is-drop-target'));
    if(target&&module.contains(target))target.classList.add('is-drop-target');
  });
  const finish=event=>{
    if(event.pointerId!==pointerId)return;
    try{chip.releasePointerCapture(pointerId)}catch{}
    if(active){
      ghost.hidden=true;
      const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-student-drop-target]');
      if(target&&module.contains(target))onDrop(target.dataset.studentDropTarget||'',{
        clientX:event.clientX,
        clientY:event.clientY,
        target
      });
    }
    cleanup();
  };
  chip.addEventListener('pointerup',finish);
  chip.addEventListener('pointercancel',cleanup);
}

function readStudentViewStatPreferences(){
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(studentViewStatsStorageKey())||'{}')||{}}catch{}
  return Object.fromEntries(PBIS_STUDENT_STAT_DEFINITIONS.map(stat=>[stat.id,saved[stat.id]!==false]));
}

function writeStudentViewStatPreferences(preferences){
  localStorage.setItem(studentViewStatsStorageKey(),JSON.stringify(preferences));
  window.dispatchEvent(new CustomEvent('teachertiles:studentstatschange',{detail:{preferences}}));
}

function studentProfileVisual(name,classId=''){
  const clean=String(name||'Student').trim()||'Student';
  const parts=clean.split(/\s+/).filter(Boolean);
  const initials=((parts[0]?.[0]||'S')+(parts.length>1?(parts.at(-1)?.[0]||''):'')).toLocaleUpperCase();
  let hash=0;
  for(const character of`${classId}:${clean}`)hash=(hash*31+character.codePointAt(0))>>>0;
  return{initials:initials.slice(0,2),hue:hash%360};
}


function normalizeClassPbisPreferences(value){
  const saved=value&&typeof value==='object'?value:readStudentViewStatPreferences();
  return Object.fromEntries(PBIS_STUDENT_STAT_DEFINITIONS.map(stat=>[stat.id,saved[stat.id]!==false]));
}
const STUDENT_PROFILE_IMAGE_MAX_LENGTH=48000;
function normalizeProfileImage(image){
  return typeof image==='string'&&image.length<=STUDENT_PROFILE_IMAGE_MAX_LENGTH&&/^data:image\/(?:webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(image)?image:'';
}
function normalizeStudentProfiles(value,students,classId=''){
  const source=value&&typeof value==='object'?value:{};
  return Object.fromEntries(students.map(name=>{
    const key=starChartStudentKey(name),profile=source[key]||{};
    const image=normalizeProfileImage(profile.image);
    const normalized={pin:normalizeClassStudentPin(profile.pin),id:typeof profile.id==='string'&&profile.id.length<=100?profile.id:key,avatarVersion:typeof profile.avatarVersion==='string'&&profile.avatarVersion.length<=64?profile.avatarVersion:'',emoji:profile.emoji?normalizeClassLogo(profile.emoji):'',image};
    return [key,window.TeacherTilesClassConnect?.resolveProfile?.(classId,normalized) || normalized];
  }));
}
// Student names remain compatible with board tiles; carry every reward map along when renamed.
function renameClassStudent(roster,oldName,newName){
  const oldKey=starChartStudentKey(oldName),newKey=starChartStudentKey(newName);
  for(const [kind,fields] of [['starChart',['studentStars']],['punchcards',['studentPoints','studentProgress']],['eggHatching',['studentPoints','studentProgress']],['flowerPots',['studentPoints','studentProgress']],['racer',['positions','studentWins','finished']]]){
    for(const field of fields){const values=roster[kind]?.[field];if(values&&oldKey!==newKey){if(Object.hasOwn(values,oldKey))values[newKey]=values[oldKey];delete values[oldKey];}}
  }
  if(oldKey!==newKey){roster.studentProfiles[newKey]=roster.studentProfiles[oldKey]||{};delete roster.studentProfiles[oldKey];}
  roster.students=roster.students.map(name=>name===oldName?newName:name);
}

;
(() => {
  let dialog,body,activeClass='',uid='',entry=null,loaded=false,busy=false,error='',confirmation='',linkView=false,generation=0;
  const make=(tag,cls='',text='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;};
  const symbols={history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2"/>',templates:'<rect x="6" y="6" width="15" height="15" rx="2"/><path d="M17 3H5a2 2 0 0 0-2 2v12m3-6h15m-10 0v10"/>',back:'<path d="m14 6-6 6 6 6"/>',board:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4M8 21h8M10 7.5l6 3-6 3Z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',link:'<path d="m10 13 4-4m-6 1-2 2a4 4 0 0 0 6 6l2-2m2-2 2-2a4 4 0 0 0-6-6l-2 2"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 6M4 12l2 6a7 7 0 0 0 12-1"/>'};
  function button(label,action,cls='',symbol='') {
    const node=make('button',`cs-button ${cls}`);node.type='button';
    if(symbol){const icon=make('span','cs-icon');icon.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[symbol]}</svg>`;node.append(icon);}
    node.append(make('span','',label));node.addEventListener('click',action);return node;
  }
  function toolCard(label,description,symbol,action,cls='') {
    const card=button('',action,'cc-tool-card '+cls,symbol);
    const copy=card.lastElementChild;copy.className='cc-tool-copy';
    copy.append(make('strong','',label),make('small','',description));
    card.disabled=!action;
    return card;
  }
  const current=()=>readClassRosters().find(c=>c.id===activeClass);
  function service(){if(!window.TeacherTilesClassConnect)throw new Error('ClassConnect is still loading. Try again in a moment.');return window.TeacherTilesClassConnect;}
  function url(){const link=new URL('class-connect.html',document.baseURI);link.search='';link.hash=entry.token;return link.href;}
  function safeError(e){return String(e?.message || 'Unable to update ClassConnect. Please try again.').replace(/^Firebase:\s*/,'');}
  function ensureDialog() {
    if(dialog)return;
    dialog=make('dialog','cs-modal cc-panel');dialog.setAttribute('aria-labelledby','cc-title');
    const header=make('header','cs-modal-header'),title=make('h2','','ClassConnect');title.id='cc-title';
    const close=button('',()=>dialog.close(),'cs-close profile-panel__close','close');close.setAttribute('aria-label','Close ClassConnect');
    header.append(title,close);body=make('div','cc-panel-body');dialog.append(header,body);document.body.append(dialog);
    dialog.addEventListener('close',()=>{generation++;activeClass='';entry=null;body.replaceChildren();});
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
    document.getElementById('profile-classes-panel')?.addEventListener('close',()=>dialog.close());
    window.addEventListener('teachertiles:authchange',()=>{if(dialog.open && uid!==(window.TeacherTilesAuth?.user?.uid || ''))dialog.close();});
    window.addEventListener('teachertiles:accountchange',()=>{if(dialog.open&&!TeacherTilesConnectAccess.allowed())dialog.close();});
    window.addEventListener('teachertiles:classeschange',()=>{if(dialog.open){if(!current())dialog.close();else if(!busy)render();}});
    window.addEventListener('teachertiles:classconnectsync',event=>{
      if(!dialog.open || uid!==event.detail?.userId)return;
      const status=body.querySelector('.cc-sync');if(status)status.textContent=event.detail.status==='error'?event.detail.message:event.detail.status==='saving'?'Updating student view…':event.detail.status==='stale'?'A newer class save is available. Reopen Class View to refresh.':'Student view up to date';
    });
  }
  async function refresh() {
    const ticket=generation;busy=true;error='';render();
    try {
      await service().retry();
      const result=await service().list();if(ticket!==generation)return;
      entry=result.links.find(link=>link.classId===activeClass) || null;loaded=true;
    } catch(e){if(ticket===generation)error=safeError(e);}
    finally{if(ticket===generation){busy=false;render();}}
  }
  async function change(action) {
    const roster=current();if(!roster)return dialog.close();
    const ticket=generation;busy=true;error='';confirmation='';render();
    try {
      if(action!=='disable'){
        // Drain earlier private saves before publishing a newly created class link.
        await queueEncryptedClassSave(readClassRosters());
        if(ticket!==generation)return;
        if(localStorage.getItem(pbisDirtyStorageKey()))throw new Error('Your class is still waiting to save. Check your connection and try again.');
      }
      const latest=current();if(!latest)return dialog.close();
      const result=await service().change(action,latest,entry?.revision || 0);
      if(ticket!==generation)return;entry=result.link;loaded=true;
    } catch(e) {
      if(ticket!==generation)return;error=safeError(e);
      // A lost response must not leave an obsolete reset link visible or repeat a reset.
      try{const result=await service().list();if(ticket===generation){entry=result.links.find(link=>link.classId===activeClass) || null;loaded=true;}}catch{if(ticket===generation){loaded=false;entry=null;}}
    } finally{if(ticket===generation){busy=false;render();}}
  }
  function render() {
    const roster=current();if(!roster)return;
    body.replaceChildren();dialog.setAttribute('aria-busy',String(busy));
    const identity=make('div','cc-identity'),avatar=make('div','cc-class-avatar');
    if(roster.logoImage){const img=make('img');img.src=roster.logoImage;img.alt='';avatar.append(img);}else avatar.textContent=roster.logo || '👥';
    const info=make('div','cc-identity-info'),nameRow=make('div','cc-identity-heading');nameRow.append(make('h3','',roster.name));info.append(nameRow,make('p','cs-muted',`${roster.students.length} student${roster.students.length===1?'':'s'}`));identity.append(avatar,info);body.append(identity);
    if(!linkView){
      const tools=make('div','cc-tool-grid');
      const link=button('Student Link',()=>{linkView=true;render();body.querySelector('.cc-link-back')?.focus({preventScroll:true});},'cc-open-link','link');
      nameRow.append(link);
      const start=toolCard('Start Board Session','Controlled or Free Session','board',async()=>{start.disabled=true;try{if(!entry?.active)await change('create');if(entry?.active)await window.TeacherTilesBoardSessions.teacher({classId:activeClass,name:roster.name,roster:{name:roster.name,gradeLevel:roster.gradeLevel,students:roster.students.map(name=>{const visual=roster.studentProfiles?.[starChartStudentKey(name)]||{};return {name,emoji:visual.emoji||'',image:visual.image||''};})}});}catch(e){error=safeError(e);linkView=true;render();}finally{start.disabled=false;}},'cc-start-session');
      const templates=toolCard('Session Templates','Coming Soon','templates',null);
      const history=toolCard('Session History','Coming Soon','history',null);
      tools.append(start,templates,history);body.append(tools);return;
    }
    const back=button('ClassConnect',()=>{linkView=false;confirmation='';render();body.querySelector('.cc-open-link')?.focus({preventScroll:true});},'cc-link-back','back');back.setAttribute('aria-label','Back to ClassConnect');body.prepend(back);
    const card=make('section','cc-link-card'),cardHead=make('div','cc-section-heading');cardHead.append(make('h3','','Student Link'));card.append(cardHead,make('p','cs-muted','Keep this link private and only share with trusted members of your classroom community.'));
    if(!loaded){const status=make('p','cc-loading',busy?'Loading ClassConnect…':'ClassConnect is unavailable');status.setAttribute('role','status');card.append(status);if(!busy)card.append(button('Try Again',refresh));}
    else if(entry?.active) {
      cardHead.append(make('span','cc-active','Link active'));
      const row=make('div','cc-link-row'),input=make('input','cc-link-input');input.readOnly=true;input.value=url();input.setAttribute('aria-label','Student link');input.addEventListener('click',()=>input.select());
      const copy=button('Copy Link',async()=>{
        try{await navigator.clipboard.writeText(input.value);copy.lastElementChild.textContent='Copied!';setTimeout(()=>{if(copy.isConnected)copy.lastElementChild.textContent='Copy Link';},1800);}
        catch{input.focus();input.select();copy.lastElementChild.textContent='Select and copy link';}
      },'cs-primary','copy');row.append(input,copy);card.append(row);
      card.append(make('p','cc-link-hint','This link stays the same until you disable or reset it.'));
      const actions=make('div','cc-actions'),preview=make('a','cs-button','Open Student View');preview.href=url();preview.target='_blank';preview.rel='noopener noreferrer';
      actions.append(preview,button('Reset Link',()=>{confirmation='reset';render();},'','refresh'),button('Disable Link',()=>{confirmation='disable';render();},'cs-danger'));card.append(actions);
      const sync=make('p','cc-sync','Class and student changes update here after saving.');sync.setAttribute('role','status');card.append(sync);
    } else {
      card.append(make('p','cc-no-link',entry?'Student link disabled. Create a new link when you’re ready to share again.':'Create one link to share with your students. They can open it without an account.'));
      card.append(button('Create Student Link',()=>change('create'),'cs-primary','link'));
    }
    body.append(card);
    if(confirmation){
      const confirm=make('section','cc-confirm');confirm.setAttribute('role','alert');
      confirm.append(make('h3','',confirmation==='reset'?'Replace the student link?':'Disable the student link?'),make('p','',confirmation==='reset'?'The old link will stop working. Share the new link with your students.':'Students will no longer be able to open this link. Your class and students will stay saved.'));
      const actions=make('div','cc-actions');actions.append(button('Cancel',()=>{confirmation='';render();}),button(confirmation==='reset'?'Reset Link Now':'Disable Link Now',()=>change(confirmation),'cs-danger'));confirm.append(actions);body.append(confirm);
    }
    if(error){const alert=make('p','cc-error',error);alert.setAttribute('role','alert');body.append(alert);if(loaded)body.append(button('Refresh Link Status',refresh));}
    if(busy){body.querySelectorAll('button').forEach(b=>b.disabled=true);const status=make('p','cc-loading','Please wait…');status.setAttribute('role','status');if(loaded)body.append(status);}
  }
  window.TeacherTilesClassConnectUI={async ensureLink(classId){
    await service().retry();const result=await service().list(),existing=result.links.find(link=>link.classId===classId);if(existing?.active)return existing;
    await queueEncryptedClassSave(readClassRosters());if(localStorage.getItem(pbisDirtyStorageKey()))throw Error('Your class is still waiting to save. Check your connection and try again.');
    const roster=readClassRosters().find(c=>c.id===classId);if(!roster)throw Error('This class no longer exists.');
    return (await service().change('create',roster,existing?.revision||0)).link;
  },open(classId){if(!TeacherTilesConnectAccess.requireAccess())return;ensureDialog();generation++;activeClass=classId;uid=window.TeacherTilesAuth?.user?.uid || '';entry=null;loaded=false;confirmation='';linkView=false;error='';if(!dialog.open)dialog.showModal();refresh();}};
})();

;
/* Unified class library, student profiles, and per-class PBIS preferences. */
function setupClassesStudents(){
  const opener=document.getElementById('profile-classes-button');if(!opener)return;
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
  const icons={pbis:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',assessment:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',connect:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M2 21v-3a6 6 0 0 1 12 0v3m2-7a5 5 0 0 1 6 5v2"/>',extras:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 17.5h7m-3.5-3.5v7"/>',pet:'<ellipse cx="12" cy="16" rx="5" ry="4"/><ellipse cx="5" cy="10" rx="2" ry="2.5"/><ellipse cx="10" cy="5" rx="2" ry="2.5"/><ellipse cx="16" cy="5" rx="2" ry="2.5"/><ellipse cx="20" cy="11" rx="2" ry="2.5"/>',borders:'<rect x="3" y="3" width="18" height="18" rx="4"/><rect x="6" y="6" width="12" height="12" rx="2"/>',podium:'<path d="M3 21V14h6V10h6v7h6v4H3Zm6-7v7m6-4v4M12 2v3M5 5l2 2m12-2-2 2"/>',back:'<path d="m14 6-6 6 6 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',settings:'<path d="M9.6 3.8h4.8l.55 2.05c.55.2 1.08.5 1.55.88l2.05-.58 2.4 4.15-1.52 1.49c.05.3.07.61.07.93s-.02.63-.07.93l1.52 1.49-2.4 4.15-2.05-.58c-.47.38-1 .68-1.55.88l-.55 2.05H9.6l-.55-2.05a7 7 0 0 1-1.55-.88l-2.05.58-2.4-4.15 1.52-1.49a5.6 5.6 0 0 1 0-1.86L3.05 10.3l2.4-4.15 2.05.58c.47-.38 1-.68 1.55-.88l.55-2.05Z" fill="none" stroke="currentColor" stroke-width="1.55"/><circle cx="12" cy="12.72" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>'};
  const icon=name=>{const span=el('span','cs-icon');span.setAttribute('aria-hidden','true');if(name==='edit'){span.classList.add('cs-edit-pencil');span.textContent=document.getElementById('profile-nickname-edit')?.textContent.trim()||'✎';return span;}span.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]||icons.plus}</svg>`;return span;};
  const button=(label,action,cls='cs-button',symbol)=>{const b=el('button',cls);b.type='button';if(symbol)b.append(icon(symbol));b.append(el('span','',label));b.onclick=action;return b;};
  const panel=el('dialog','cs-tool');panel.id='profile-classes-panel';panel.setAttribute('aria-label','Class View');
  const top=el('header','cs-topbar'),brand=el('div','cs-brand');const brandIcon=opener.querySelector('.profile-tool-button__icon svg')?.cloneNode(true);if(brandIcon){brandIcon.classList.add('cs-tool-logo');brandIcon.setAttribute('aria-hidden','true');brand.append(brandIcon);}brand.append(el('strong','','Class View'),el('span','profile-tool-beta','BETA'));
  const topActions=el('div','cs-top-actions'),saveStatus=el('span','cs-save-status','Saved on this device');saveStatus.setAttribute('role','status');
  const profileBack=button('Profile',()=>{panel.addEventListener('close',()=>window.TeacherTilesAuth?.openProfile?.(),{once:true});panel.close();},'profile-tool-back','back');profileBack.setAttribute('aria-label','Back to profile');
  const exit=button('Back to Board',()=>panel.close(),'profile-tool-exit');topActions.append(saveStatus,exit);const topBrand=el('div','cs-top-brand');topBrand.append(profileBack,brand);top.append(topBrand,topActions);
  const basicLimit=TeacherTilesPlanAccess.limits.classes,premiumLimit=TeacherTilesPlanAccess.premiumLimits.classes;
  function classLimit(){
    return TeacherTilesPlanAccess.premium()?premiumLimit:basicLimit;
  }
  const capacity=el('div','cs-capacity');
  topBrand.append(capacity);
  let displayedLimit=classLimit();
  function showCapacity(count){
    displayedLimit=classLimit();
    TeacherTilesPlanAccess.renderLimit(capacity,'classes',count);
  }
  function limitMessage(){
    return classLimit()===basicLimit
      ? `Basic includes one class. Upgrade to Premium for up to ${premiumLimit} classes.`
      : `Premium includes up to ${premiumLimit} classes. Remove a class before adding another.`;
  }
  function showLimit(){
    if(classLimit()===basicLimit&&window.TeacherTilesShop?.requestMembership){
      window.TeacherTilesShop.requestMembership({title:'Class Limit Reached',message:limitMessage()});
    }else notify(limitMessage());
  }
  const content=el('main','cs-content'),classHeader=el('section','cs-class-header'),heading=el('div','cs-list-heading'),titleBox=el('div'),title=el('h1'),subtitle=el('p');titleBox.append(title,subtitle);
  const searchLabel=el('label','cs-search'),search=el('input');search.type='search';searchLabel.append(icon('search'),search);const listActions=el('div','cs-list-actions'),editRoster=button('Edit',e=>{e.stopPropagation();if(editMode||revealedStudent)endDeletion();else{editMode=true;syncDeletion();armDeletionIdle();}},'cs-button cs-roster-edit','edit');editRoster.setAttribute('aria-label','Edit students');listActions.append(searchLabel,editRoster);heading.append(titleBox,listActions);
  const grid=el('div','cs-grid');content.append(classHeader,heading,grid);panel.append(top,content);document.body.append(panel);
  const editor=el('dialog','cs-modal'),settings=el('dialog','cs-modal cs-settings'),detail=el('dialog','cs-modal cs-detail');document.body.append(editor,settings,detail);
  let editMode=false,revealedStudent='',holdTimer=0,deletionIdleTimer=0;
  const cancelHold=()=>{clearTimeout(holdTimer);holdTimer=0;};
  function syncDeletion(){
    editRoster.setAttribute('aria-pressed',String(editMode||Boolean(revealedStudent)));
    editRoster.lastElementChild.textContent=editMode||revealedStudent?'Done':'Edit';
    grid.querySelectorAll('.cs-student-entry').forEach(entry=>{
      const active=editMode||entry.dataset.studentKey===revealedStudent;
      entry.classList.toggle('is-removable',active);entry.querySelector('.cs-student-remove').hidden=!active;
    });
  }
  function endDeletion(){
    cancelHold();clearTimeout(deletionIdleTimer);deletionIdleTimer=0;editMode=false;revealedStudent='';syncDeletion();
  }
  function armDeletionIdle(){
    clearTimeout(deletionIdleTimer);deletionIdleTimer=0;
    if(editMode||revealedStudent)deletionIdleTimer=setTimeout(endDeletion,8000);
  }
  let visibleStudents=new Set(),activeClass='',activeStudent=null,scope=window.TeacherTilesClassScope||'local',photoTask=0;
  const notice=el('p','cs-notice');notice.setAttribute('role','status');panel.append(notice);let noticeTimer;
  function notify(message){clearTimeout(noticeTimer);notice.textContent=message;notice.classList.add('is-visible');noticeTimer=setTimeout(()=>notice.classList.remove('is-visible'),5000);}
  const current=()=>readClassRosters().find(c=>c.id===activeClass);
  function commit(change){
    try{
      if(scope!==(window.TeacherTilesClassScope||'local'))throw new Error('Your account changed. Reopen Class View to continue.');
      const classes=readClassRosters();change(classes);
      // Leave room for encrypted base64 overhead and future PBIS progress in the existing class document.
      if(new TextEncoder().encode(JSON.stringify(classes)).length>600000)throw new Error('Your class photo storage is full. Remove a photo or use an emoji to save this change.');
      writeClassRosters(classes);if(!window.TeacherTilesAuth?.user)saveStatus.textContent='Saved on this device';return true;
    }catch(error){return error.message||'Unable to save this change. Please try again.';}
  }
  const updateClass=change=>commit(classes=>{const c=classes.find(c=>c.id===activeClass);if(!c)throw new Error('This class is no longer available.');change(c);});
  function avatar(c,name,large=false){
    const profile=name?c.studentProfiles?.[starChartStudentKey(name)]:{image:c.logoImage},v=studentProfileVisual(name||c.name,c.id),node=el('span','cs-avatar'+(large?' cs-avatar-large':''));node.style.setProperty('--avatar-hue',v.hue);node.setAttribute('aria-hidden','true');
    if(profile?.image){const img=el('img');img.src=profile.image;img.alt='';img.decoding='async';img.loading='lazy';node.append(img);}else if(name&&!profile?.emoji){node.classList.add('cs-avatar-initials');node.append(el('span','cs-initials',v.initials));}else node.textContent=name?profile.emoji:normalizeClassLogo(c.logo);return node;
  }
  const statsFor=(c,whole=false)=>c.pbisEnabled===false?[]:PBIS_STUDENT_STAT_DEFINITIONS.filter(s=>c.pbisStats?.[s.id]!==false&&(!s.wholeClassOnly||whole)&&(!s.studentOnly||!whole));
  const statValue=(s,c,name)=>{if(!name)return s.wholeClassValue?.(c)||0;const key=starChartStudentKey(name),map={eggPoints:c.eggHatching?.studentPoints,flowerPoints:c.flowerPots?.studentPoints,stars:c.starChart?.studentStars,punchcardPoints:c.punchcards?.studentPoints,raceWins:c.racer?.studentWins};return normalizeStarChartCount(map[s.id]?.[key]);};
  function addCard(label,action){const b=button(label,action,'cs-add-card','plus');b.setAttribute('aria-label',label);return b;}
  function openClass(id){endDeletion();activeClass=id;search.value='';render();content.scrollTop=0;title.focus({preventScroll:true});if(id&&TeacherTilesConnectAccess.allowed())window.TeacherTilesClassConnect?.refreshAvatars?.(id).catch(()=>{});}
  title.tabIndex=-1;
  function render(){
    cancelHold();
    const rosters=readClassRosters();
    showCapacity(rosters.length);
    // Preserve overflow rosters on downgrade. Search must never change which classes are available.
    const access=TeacherTilesPlanAccess.get('classes',rosters);
    const available=new Set(rosters.filter(item=>access.allowed(item.id)));
    const c=rosters.find(item=>item.id===activeClass&&available.has(item));
    if(activeClass&&!c){
      for(const dialog of [editor,settings,detail])if(dialog.open)dialog.close();
      endDeletion();search.value='';
    }
    capacity.hidden=Boolean(c);
    profileBack.hidden=Boolean(c);if(activeClass&&!c)activeClass='';editRoster.hidden=!c;editRoster.setAttribute('aria-pressed',String(editMode||Boolean(revealedStudent)));editRoster.lastElementChild.textContent=editMode||revealedStudent?'Done':'Edit';classHeader.replaceChildren();classHeader.hidden=!c;grid.replaceChildren();
    title.textContent=c?'Students':'Your Classes';subtitle.textContent=c?`${c.students.length} ${c.students.length===1?'student':'students'}`:'';subtitle.hidden=!c;grid.classList.toggle('cs-students-grid',Boolean(c));search.placeholder=c?'Search students':'Search classes';search.setAttribute('aria-label',search.placeholder);
    if(c){
      const back=button('All Classes',()=>openClass(''),'cs-button cs-back','back');
      const info=el('div','cs-class-info'),copy=el('div');copy.append(el('h2','',c.name),el('p','',`${c.students.length} ${c.students.length===1?'student':'students'}`));const edit=button('',e=>{if(e.detail>0)editor.addEventListener('close',()=>{if(document.activeElement===edit)edit.blur();},{once:true});editClass(c.id);},'cs-class-info-edit profile-panel__close','edit');edit.setAttribute('aria-label','Edit Class');edit.title='Edit Class';info.append(avatar(c),copy,edit);
      const rewards=button('PBIS',()=>showDetail(null),'cs-button cs-class-pbis','pbis');rewards.setAttribute('aria-label','View whole-class PBIS rewards');rewards.hidden=c.pbisEnabled===false;
      const modules=el('div','cs-class-modules');
      const assessment=button('Assessment',null,'cs-button cs-class-coming-soon','assessment');assessment.disabled=true;assessment.append(el('small','','Coming soon'));modules.append(assessment,button('ClassConnect',()=>window.TeacherTilesClassConnectUI.open(c.id),'cs-button cs-class-connect','connect'));modules.lastElementChild.dataset.connectPerk='';
      if(TeacherTilesClassGrades.allowsPbis(c.gradeLevel))modules.append(rewards);
      const configure=button('',showSettings,'cs-button cs-class-settings','settings');configure.setAttribute('aria-label','Class Settings');configure.title='Class Settings';classHeader.append(back,info,modules,configure);
      const names=c.students.filter(n=>n.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
      for(const [index,name] of names.entries()){
        const entry=el('div','cs-student-entry'),key=starChartStudentKey(name);let suppressClick=false;
        const card=button('',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;return;}if(editMode||revealedStudent){endDeletion();return;}showDetail(name);},'cs-student-card');
        card.setAttribute('aria-label',`Open ${name}'s student profile`);card.replaceChildren(avatar(c,name),el('strong','cs-card-name',name));
        entry.dataset.studentKey=key;entry.classList.toggle('is-removable',editMode||revealedStudent===key);
        const remove=button('',e=>{e.stopPropagation();clearTimeout(deletionIdleTimer);removeStudent(c.id,name);armDeletionIdle();},'cs-student-remove profile-panel__close','close');remove.setAttribute('aria-label',`Remove ${name}`);remove.title=`Remove ${name}`;remove.hidden=!editMode&&revealedStudent!==key;
        let origin=null;
        card.addEventListener('pointerdown',e=>{
          if(e.button!==0||!e.isPrimary)return;cancelHold();suppressClick=false;origin={x:e.clientX,y:e.clientY};
          holdTimer=setTimeout(()=>{holdTimer=0;if(!card.isConnected||current()?.id!==c.id)return;suppressClick=true;revealedStudent=key;syncDeletion();armDeletionIdle();},650);
        });
        card.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10)cancelHold();});
        for(const event of ['pointerup','pointercancel','pointerleave','lostpointercapture'])card.addEventListener(event,cancelHold);
        card.addEventListener('contextmenu',e=>e.preventDefault());
        if(!visibleStudents.has(c.id+':'+key)){card.classList.add('is-entering');card.style.setProperty('--student-enter-delay',Math.min(index,6)*35+'ms');}
        entry.append(card,remove);grid.append(entry);
      }
      visibleStudents=new Set(names.map(name=>c.id+':'+starChartStudentKey(name)));
      if(c.showAddStudent!==false)grid.append(addCard('Add Student',()=>editStudent()));
      if(!names.length)grid.append(el('p','cs-empty',c.students.length?'No students match your search.':c.showAddStudent===false?'Turn on Show Add Student in Class Settings to add your first student.':'Add your first student using a first name or nickname.'));
    }else{
      visibleStudents.clear();
      const classes=rosters.filter(c=>c.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
      for(const c of classes){
        const card=el('article','cs-class-card'),open=button('',available.has(c)?()=>openClass(c.id):showLimit,'cs-class-open');open.setAttribute('aria-label',`Open ${c.name}`);open.replaceChildren(avatar(c),el('strong','cs-card-name',c.name),el('small','',`${c.students.length} ${c.students.length===1?'student':'students'}`));
        if(c.gradeLevel)open.append(el('small','cs-class-grade',/^\d+$/.test(c.gradeLevel)?`Grade ${c.gradeLevel}`:c.gradeLevel));
        const edit=button('',e=>{if(e.detail>0)editor.addEventListener('close',()=>{if(document.activeElement===edit)edit.blur();},{once:true});editClass(c.id);},'cs-card-edit','edit');edit.setAttribute('aria-label',`Edit ${c.name}`);edit.title='Edit Class';card.append(open,edit);access.decorate(card,c);grid.append(card);
      }
      grid.append(addCard('New Class',()=>editClass()));
      access.offer(grid);
      if(!classes.length)grid.append(el('p','cs-empty',search.value?'No classes match your search.':'Create your first class to get started.'));
    }
  }
  function removeStudent(classId,name){
    const c=current();if(!c||c.id!==classId||!c.students.includes(name))return;
    if(!confirm(`Remove ${name} from ${c.name}? ${TeacherTilesClassGrades.allowsPbis(c.gradeLevel)?'Their profile and individual PBIS progress will be deleted.':'Their profile will be deleted.'}`))return;
    const result=updateClass(target=>{
      if(target.id!==classId)throw new Error('The selected class changed. Reopen this student.');
      const key=starChartStudentKey(name);target.students=target.students.filter(n=>n!==name);delete target.studentProfiles[key];
      for(const [kind,fields] of [['starChart',['studentStars']],['punchcards',['studentPoints','studentProgress']],['eggHatching',['studentPoints','studentProgress']],['flowerPots',['studentPoints','studentProgress']],['racer',['positions','studentWins','finished']]]){
        for(const field of fields){const values=target[kind]?.[field];if(values){delete values[key];delete values[name];}}
      }
    });
    if(result!==true){notify(result);return;}revealedStudent='';render();editRoster.focus({preventScroll:true});notify(`${name} removed`);
  }
  function modalHeader(dialog,label){dialog.replaceChildren();dialog.setAttribute('aria-label',label);const head=el('header','cs-modal-header'),h=el('h2','',label),close=button('',()=>dialog.close(),'cs-close profile-panel__close','close');close.setAttribute('aria-label',`Close ${label}`);head.append(h,close);dialog.append(head);}
  function field(label,value,max){const holder=el('label','cs-field'),input=el('input');input.type='text';input.required=true;input.maxLength=max;input.value=value;input.setAttribute('aria-label',label);holder.append(el('span','',label),input);return{holder,input};}
  function emojiPicker(selected,onChange){
    const box=el('fieldset','cs-emoji-picker');box.append(el('legend','','Choose an emoji'));const choices=el('div','cs-emoji-options');
    const options=[...CLASS_LOGO_OPTIONS.map(o=>o.symbol),'🐸','🦋','🐱','🐶','🦊','🐼','🐙','🌻','🍀','⚽','🎵','📚'];
    for(const emoji of options){const b=button(emoji,()=>choose(emoji),'cs-emoji');b.setAttribute('aria-label',`Use ${emoji}`);b.dataset.emoji=emoji;b.setAttribute('aria-pressed',String(selected===emoji));choices.append(b);}
    const custom=field('Custom emoji',options.includes(selected)?'':selected,16);custom.input.required=false;custom.input.placeholder='Type or paste an emoji';custom.input.addEventListener('input',()=>choose(custom.input.value,false));
    function choose(value,reset=true){selected=value?normalizeClassLogo(value):'';choices.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emoji===selected)));if(reset)custom.input.value='';onChange(selected);}
    box.append(choices,custom.holder);return box;
  }
  function editClass(id=''){
    const rosters=readClassRosters();
    if(!id&&rosters.length>=classLimit()){showLimit();return;}
    const c=rosters.find(c=>c.id===id);if(id&&!c)return;modalHeader(editor,c?'Edit Class':'New Class');
    const form=el('form','cs-form'),name=field('Class name',c?.name||'',50),preview=el('div','cs-form-preview');let emoji=c?.logo||'👥',image=c?.logoImage||'';
    const gradeField=el('label','cs-field'),grade=el('select');grade.setAttribute('aria-label','Class grade level');gradeField.append(el('span','','Grade Level'),grade);
    const unset=el('option','','Not set');unset.value='';grade.append(unset);for(const value of CLASS_GRADE_LEVELS){const option=el('option','',value);option.value=value;grade.append(option);}grade.value=c?.gradeLevel||'';
    const gradeHint=el('small','cs-muted');gradeHint.hidden=Boolean(c);const updateGradeHint=()=>{gradeHint.hidden=Boolean(c)||!TeacherTilesClassGrades.allowsPbis(grade.value);gradeHint.textContent=defaultClassPbisEnabled(grade.value)?'PBIS starts on. You can change it in Class Settings.':'PBIS starts off for grades 7 and 8. You can turn it on in Class Settings.';};grade.addEventListener('change',updateGradeHint);updateGradeHint();gradeField.append(gradeHint);
    const paint=()=>{preview.replaceChildren();if(image){const img=el('img');img.src=image;img.alt='Class image preview';preview.append(img);}else preview.textContent=emoji;};paint();
    const error=el('p','cs-error');error.setAttribute('role','alert');const actions=el('div','cs-form-actions'),save=button(c?'Save Changes':'Create Class',null,'cs-button cs-primary');save.type='submit';actions.append(button('Cancel',()=>editor.close()),save);
    if(c)actions.prepend(button('Delete Class',()=>{if(!confirm(TeacherTilesClassGrades.allowsPbis(c.gradeLevel)?`Delete ${c.name}, its roster, and all saved PBIS history?`:`Delete ${c.name} and its roster?`))return;const result=commit(classes=>{const i=classes.findIndex(t=>t.id===c.id);if(i>=0)classes.splice(i,1);});if(result!==true){error.textContent=result;return;}editor.close();if(detail.open)detail.close();if(settings.open)settings.close();openClass('');notify('Class deleted');},'cs-button cs-danger'));
    const picker=emojiPicker(image?'':emoji,value=>{photoTask++;emoji=value||'👥';image='';file.value='';save.disabled=false;error.textContent='';paint();}),file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp,image/gif';file.hidden=true;file.setAttribute('aria-label','Upload class image');
    const photoActions=el('div','cs-photo-actions');photoActions.append(button('Upload Image',()=>file.click()),button('Use Emoji',()=>{photoTask++;image='';file.value='';save.disabled=false;error.textContent='';paint();picker.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emoji===emoji)));}),file);
    form.append(preview,name.holder,gradeField,picker,photoActions,el('small','cs-muted','Images are cropped to a square and resized automatically.'),error,actions);editor.append(form);
    file.onchange=async()=>{const chosen=file.files?.[0];if(!chosen)return;const task=++photoTask;save.disabled=true;error.textContent='Resizing image…';try{const data=await compactPhoto(chosen);if(task!==photoTask||!editor.open)return;image=data;paint();picker.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed','false'));error.textContent='';}catch(e){if(task===photoTask)error.textContent=e.message;}finally{if(task===photoTask)save.disabled=false;}};
    form.onsubmit=e=>{e.preventDefault();if(save.disabled)return;const clean=name.input.value.trim().replace(/\s+/g,' ');if(!clean){error.textContent='Enter a class name.';return;}
      const result=commit(classes=>{
        // Check the current roster and plan again in case either changed while editing.
        if(!c&&classes.length>=classLimit())throw new Error(limitMessage());
        if(c){const target=classes.find(v=>v.id===id);if(!target)throw new Error('This class is no longer available.');target.name=clean;target.logo=emoji;target.logoImage=image;target.gradeLevel=normalizeClassGradeLevel(grade.value);}else classes.push({id:classRosterId(),name:clean,logo:emoji,logoImage:image,gradeLevel:normalizeClassGradeLevel(grade.value),students:[],studentProfiles:{},pbisEnabled:defaultClassPbisEnabled(grade.value),pbisStats:readStudentViewStatPreferences()});});
      if(result!==true){error.textContent=result;return;}editor.close();render();renderDetail();notify(c?'Class updated':'Class created');};editor.showModal();name.input.focus();
  }
  async function compactPhoto(file){
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type))throw new Error('Choose a PNG, JPG, WebP, or GIF image.');if(file.size>12*1024*1024)throw new Error('Choose an image smaller than 12 MB.');
    const url=URL.createObjectURL(file),img=new Image();
    try{
      img.src=url;await img.decode();const size=Math.min(img.naturalWidth,img.naturalHeight),canvas=document.createElement('canvas');
      // Keep enough pixels for the enlarged profile on high-density displays.
      for(const edge of [256,224,192]){
        const pixels=Math.min(edge,size);canvas.width=canvas.height=pixels;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,pixels,pixels);
        for(const quality of [.92,.86,.8]){const data=canvas.toDataURL('image/webp',quality);if(data.length<=STUDENT_PROFILE_IMAGE_MAX_LENGTH)return data;}
      }
      throw new Error('This image could not be resized. Try another image.');
    }finally{URL.revokeObjectURL(url);}

  }
  function editStudent(oldName=''){
    const c=current();if(!c)return;if(oldName&&!c.students.includes(oldName))return;const classId=c.id,original=c.studentProfiles?.[starChartStudentKey(oldName)]||{};let emoji=original.emoji||'',image=original.image||'';
    modalHeader(editor,oldName?'Edit Student':'Add Student');const form=el('form','cs-form'),name=field('Student first name or nickname',oldName,60),preview=el('div','cs-form-preview'),error=el('p','cs-error');error.setAttribute('role','alert');
    const paint=()=>{preview.replaceChildren();preview.classList.toggle('cs-avatar-initials',!image&&!emoji);if(image){const img=el('img');img.src=image;img.alt='Student image preview';preview.append(img);}else if(emoji)preview.textContent=emoji;else preview.append(el('span','cs-initials',studentProfileVisual(name.input.value).initials));};paint();name.input.addEventListener('input',paint);
    const picker=emojiPicker(emoji,value=>{photoTask++;emoji=value;image='';file.value='';save.disabled=false;error.textContent='';paint();}),file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp,image/gif';file.hidden=true;file.setAttribute('aria-label','Upload student image');
    const photoActions=el('div','cs-photo-actions');photoActions.append(button('Upload Image',()=>file.click()),button('Use Initials',()=>{photoTask++;emoji='';image='';save.disabled=false;error.textContent='';paint();picker.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed','false'));}),file);
    const actions=el('div','cs-form-actions'),save=button(oldName?'Save Changes':'Add Student',null,'cs-button cs-primary');save.type='submit';actions.append(button('Cancel',()=>editor.close()),save);
    form.append(preview,name.holder,picker,photoActions,el('small','cs-muted','Images are cropped to a square and resized automatically.'),error,actions);editor.append(form);
    file.onchange=async()=>{const chosen=file.files?.[0];if(!chosen)return;const task=++photoTask;save.disabled=true;error.textContent='Resizing image…';try{const data=await compactPhoto(chosen);if(task!==photoTask||!editor.open)return;image=data;emoji='';paint();picker.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed','false'));error.textContent='';}catch(e){if(task===photoTask)error.textContent=e.message;}finally{if(task===photoTask)save.disabled=false;}};
    form.onsubmit=e=>{e.preventDefault();if(save.disabled)return;const clean=name.input.value.trim().replace(/\s+/g,' ');if(!clean){error.textContent='Enter a first name or nickname.';return;}
      const result=updateClass(target=>{if(target.id!==classId)throw new Error('The selected class changed. Reopen this student.');if(target.students.some(n=>n!==oldName&&n.toLocaleLowerCase()===clean.toLocaleLowerCase()))throw new Error('A student with that name already exists in this class.');if(!oldName&&target.students.length>=300)throw new Error('This class already has 300 students.');
        if(oldName){if(!target.students.includes(oldName))throw new Error('This student is no longer in the class.');renameClassStudent(target,oldName,clean);}else target.students.push(clean);
        const previous=target.studentProfiles[starChartStudentKey(clean)] || {};
        target.studentProfiles[starChartStudentKey(clean)]={pin:normalizeClassStudentPin(previous.pin),id:previous.id || crypto.randomUUID(),avatarVersion:emoji!==original.emoji||image!==original.image?crypto.randomUUID():(previous.avatarVersion || ''),emoji,image};});
      if(result!==true){error.textContent=result;return;}if(activeStudent?.name===oldName){activeStudent.name=clean;renderDetail();}editor.close();render();notify(oldName?'Student updated':'Student added');};
    editor.showModal();name.input.focus();
  }
  function editStudentPin(name){
    if(!TeacherTilesConnectAccess.requireAccess())return;
    const c=current();if(!c?.requireStudentPin)return;
    let pin=normalizeClassStudentPin(c.studentProfiles[starChartStudentKey(name)]?.pin)||randomClassStudentPin(),slot=0;
    modalHeader(editor,'Student Emoji PIN');const body=el('div','cs-form'),slots=el('div','cs-pin-slots'),board=el('div','cs-pin-board'),error=el('p','cs-error');error.setAttribute('role','alert');
    const save=button('Save PIN',()=>{if(!TeacherTilesConnectAccess.requireAccess())return;const result=updateClass(target=>{if(target.id!==c.id||!target.requireStudentPin||!target.students.includes(name))throw new Error('Reopen this student to change their PIN.');target.studentProfiles[starChartStudentKey(name)].pin=[...pin];});if(result!==true){error.textContent=result;return;}editor.close();renderDetail();},'cs-button cs-primary');
    function paint(){slots.replaceChildren();for(let i=0;i<3;i++){const b=button(pin[i]===undefined?'—':CLASS_CONNECT_PIN_EMOJIS[pin[i]],()=>{slot=i;paint();},'cs-pin-slot');b.setAttribute('aria-label',`PIN position ${i+1}`);b.setAttribute('aria-pressed',String(slot===i));slots.append(b);}save.disabled=!normalizeClassStudentPin(pin);}
    for(const [i,emoji]of CLASS_CONNECT_PIN_EMOJIS.entries()){const b=button(emoji,()=>{pin[slot]=i;slot=(slot+1)%3;paint();},'cs-pin-choice');b.setAttribute('aria-label',`Select ${emoji}`);board.append(b);}
    const actions=el('div','cs-form-actions');actions.append(button('Random PIN',()=>{pin=randomClassStudentPin();slot=0;paint();}),button('Cancel',()=>editor.close()),save);
    body.append(el('strong','',name),el('p','cs-muted','Choose three emojis in order. Click a position to change that part of the PIN.'),slots,board,error,actions);editor.append(body);paint();editor.showModal();
  }
  function toggle(label,checked,action,description='',connectPerk=false){
    const row=el('label','cs-toggle'),copy=el('span');copy.append(el('strong','',label));if(description)copy.append(el('small','',description));const input=el('input');input.type='checkbox';input.checked=checked;input.setAttribute('role','switch');input.setAttribute('aria-label',label);input.onchange=()=>action(input.checked,input);const track=el('i');track.setAttribute('aria-hidden','true');if(connectPerk)row.dataset.connectPerk='';row.append(copy,input,track);return row;
  }
  function showSettings(){
    const c=current();if(!c)return;modalHeader(settings,'Class Settings');
    const body=el('div','cs-settings-body'),pbisGroup=el('div','cs-pbis-group'),disclosure=el('details','cs-pbis-disclosure'),statOptions=el('fieldset','cs-pbis-options'),error=el('p','cs-error');
    error.setAttribute('role','alert');statOptions.setAttribute('aria-label','PBIS reward types');disclosure.open=true;disclosure.hidden=!c.pbisEnabled;
    const summary=el('summary','','Reward Types');disclosure.append(summary,statOptions);
    body.append(toggle('Show Add Student',c.showAddStudent!==false,(enabled,input)=>{const result=updateClass(target=>target.showAddStudent=enabled);if(result!==true){input.checked=!enabled;error.textContent=result;}},'Show the + outline at the end of the student list.'));
    body.append(toggle('Allow Student Emoji Editing',c.allowStudentEmojiEditing,(enabled,input)=>{const result=updateClass(target=>target.allowStudentEmojiEditing=enabled);if(result!==true){input.checked=!enabled;error.textContent=result;}},'Let students choose their profile emoji in ClassConnect. Turn on Student Emoji PINs below to protect student selection.',true));
    body.append(toggle('Student Emoji PINs',c.requireStudentPin,(enabled,input)=>{const result=updateClass(target=>{target.requireStudentPin=enabled;ensureClassStudentPins(target);});if(result!==true){input.checked=!enabled;error.textContent=result;}renderDetail();},'Require three emojis to open a student profile in ClassConnect. Random PINs are assigned automatically; view or change each PIN in the student’s card.',true));
    pbisGroup.append(toggle('Enable PBIS',c.pbisEnabled,(enabled,input)=>{const result=updateClass(target=>target.pbisEnabled=enabled);if(result!==true){input.checked=!enabled;error.textContent=result;return;}disclosure.hidden=!enabled;renderDetail();},'Show class and student reward totals. Turning this off keeps their saved progress.'),disclosure);
    for(const stat of PBIS_STUDENT_STAT_DEFINITIONS)statOptions.append(toggle(stat.label,c.pbisStats[stat.id]!==false,(enabled,input)=>{const result=updateClass(target=>target.pbisStats[stat.id]=enabled);if(result!==true){input.checked=!enabled;error.textContent=result;}renderDetail();},stat.wholeClassOnly?(stat.wholeClassDescription||stat.description):stat.description));
    const actions=el('div','cs-settings-actions');actions.append(button('Edit Class Name & Logo',()=>{settings.close();editClass(c.id);},'cs-button','edit'));
    if(TeacherTilesClassGrades.allowsPbis(c.gradeLevel))body.append(pbisGroup);body.append(error,actions);settings.append(body);settings.showModal();
  }
  function rewardIcon(stat){
    const holder=el('span','cs-stat-icon cs-reward-sticker');holder.setAttribute('aria-hidden','true');
    holder.innerHTML=`<svg viewBox="0 0 40 40"><use href="profile/reward-stickers.svg#${stat.id}"/></svg>`;
    return holder;
  }
  function setStatValue(target,stat,name,value){
    const key=starChartStudentKey(name),whole=!name;
    if(stat.id==='stars'){if(whole)target.starChart.wholeClassStars=value;else target.starChart.studentStars[key]=value;}
    else if(stat.id==='punchcardPoints'){if(whole)target.punchcards.wholeClassPoints=value;else target.punchcards.studentPoints[key]=value;}
    else if(stat.id==='eggPoints'||stat.id==='flowerPoints')target[stat.id==='eggPoints'?'eggHatching':'flowerPots'].studentPoints[key]=value;
    else if(stat.id==='raceWins')target.racer.studentWins[key]=value;
    else if(stat.id==='meterWins')target.classMeter.wins=value;
    else if(stat.id==='jarsFilled')target.collectionJar.jarsFilled=value;
  }
  function checkRewardTarget(target,c,stat,name){
    if(target.id!==c.id||(name&&!target.students.includes(name)))throw new Error('This profile is no longer available. Reopen it to continue.');
    if(!statsFor(target,!name).some(s=>s.id===stat.id))throw new Error('This reward is turned off in Class Settings.');
  }
  function adjustStat(stat,c,name,redeem=false){
    const action=redeem?'Redeem':'Add';modalHeader(editor,`${action} ${stat.label}`);
    const form=el('form','cs-form'),amount=field('Amount','1',4),error=el('p','cs-error');error.setAttribute('role','alert');
    amount.input.type='number';amount.input.min='1';amount.input.max='9999';amount.input.step='1';
    const balance=el('p','cs-reward-balance',`${name||c.name} · Current balance: ${statValue(stat,c,name)}`);
    const actions=el('div','cs-form-actions'),save=button(action,null,'cs-button cs-primary');save.type='submit';
    actions.append(button('Cancel',()=>editor.close()),save);form.append(balance,amount.holder,error,actions);editor.append(form);
    form.onsubmit=e=>{
      e.preventDefault();const quantity=Number(amount.input.value);
      if(!Number.isSafeInteger(quantity)||quantity<1||quantity>9999){error.textContent='Enter a whole number from 1 to 9999.';return;}
      const result=updateClass(target=>{
        checkRewardTarget(target,c,stat,name);
        // Read the latest earned balance; leave in-progress tile rewards untouched.
        const current=statValue(stat,target,name),next=current+(redeem?-quantity:quantity);
        if(next<0)throw new Error(`Only ${current} available to redeem.`);
        if(next>9999)throw new Error('The balance cannot exceed 9999.');
        setStatValue(target,stat,name,next);
      });
      if(result!==true){error.textContent=result;return;}
      if(!redeem)window.TeacherTilesPbisAward?.(quantity);
      editor.close();renderDetail();
    };
    editor.showModal();amount.input.focus();amount.input.select();
  }
  function resetStat(stat,c,name){
    if(!confirm(`Reset ${stat.label} for ${name||c.name}? This cannot be undone.`))return;
    const result=updateClass(target=>{checkRewardTarget(target,c,stat,name);setStatValue(target,stat,name,0);});
    if(result!==true)notify(result);else renderDetail();
  }
  function renderDetail(animate=false){
    if(!detail.open||!activeStudent)return;
    const c=current(),name=activeStudent.name;
    if(!c||(name&&!c.students.includes(name))||(!name&&!TeacherTilesClassGrades.allowsPbis(c.gradeLevel))){detail.close();return;}
    const focusKey=detail.contains(document.activeElement)?document.activeElement.dataset.detailFocus:null;
    const scroll=detail.scrollTop;
    modalHeader(detail,name?'Student Profile':'Whole-Class Rewards');
    const layout=el('div','cs-profile-layout'),hero=el('aside','cs-detail-hero');
    hero.append(avatar(c,name,true),el('h3','',name||c.name),el('p','cs-muted',name?c.name:'Whole class'));
    if(name){const edit=button('Edit Student',()=>editStudent(name),'cs-button cs-detail-edit','edit');edit.dataset.detailFocus='edit';hero.append(edit);}
    if(name&&c.requireStudentPin&&TeacherTilesConnectAccess.allowed()){const pin=c.studentProfiles[starChartStudentKey(name)]?.pin;hero.append(el('small','cs-muted','Student Emoji PIN'),el('div','cs-current-pin',pin?pin.map(n=>CLASS_CONNECT_PIN_EMOJIS[n]).join(' '):'Not set'),button('Change PIN',()=>editStudentPin(name),'cs-button'));}
    const body=el('section','cs-profile-body'+(animate?' is-entering':''));
    if(activeStudent.view==='pbis'&&!TeacherTilesClassGrades.allowsPbis(c.gradeLevel))activeStudent.view='home';
    const view=activeStudent.view||'home';
    function navigate(next){activeStudent.view=next;renderDetail(true);detail.querySelector('.cs-profile-title')?.focus({preventScroll:true});}
    const title=el('h3','cs-profile-title',view==='pbis'?'PBIS Rewards':view==='extras'?'Extras':'Student Profile');title.tabIndex=-1;
    if(name&&view!=='home'){const back=button('Student Profile',()=>navigate('home'),'cs-button cs-profile-back','back');back.dataset.detailFocus='back';back.setAttribute('aria-label','Student Profile');const head=detail.querySelector('.cs-modal-header');head.prepend(back);head.querySelector('h2').textContent=view==='pbis'?'PBIS Rewards':'Extras';}
    body.append(title);
    function sectionButton(label,symbol,action,status=''){
      const b=button('',action,'cs-profile-section',symbol),copy=el('span','cs-section-copy');
      b.lastElementChild.remove();copy.append(el('strong','',label));if(status)copy.append(el('small','cs-section-status',status));b.append(copy);
      b.dataset.detailFocus=symbol;b.disabled=!action;return b;
    }
    if(view==='home'){
      const sections=el('div','cs-profile-sections');
      if(TeacherTilesClassGrades.allowsPbis(c.gradeLevel))sections.append(sectionButton('PBIS','pbis',c.pbisEnabled?()=>navigate('pbis'):null,c.pbisEnabled?'View rewards':'Off in Class Settings'));
      sections.append(sectionButton('Assessments','assessment',null,'Coming soon'),sectionButton('ClassConnect','connect',null,'Coming soon'),sectionButton('Extras','extras',()=>navigate('extras')));
      body.append(sections);
    }else if(view==='extras'){
      const sections=el('div','cs-profile-sections');sections.append(sectionButton('Student Pets','pet',null,'Coming soon'),sectionButton('Profile Borders','borders',null,'Coming soon'),sectionButton('Podium Effects','podium',null,'Coming soon'));body.append(sections);
    }else if(c.pbisEnabled){
      const stats=el('div','cs-detail-stats');stats.setAttribute('aria-label','PBIS rewards');
      for(const [index,stat] of statsFor(c,!name).entries()){
        const row=el('article','cs-stat'),count=statValue(stat,c,name),label=el('h4','',stat.label),value=el('strong','cs-stat-value',String(count));
        row.style.setProperty('--stat-hue',[38,265,150,205,340,22,180][index%7]);
        row.setAttribute('aria-label',stat.label);value.setAttribute('aria-live','polite');
        const symbol=rewardIcon(stat),actions=el('div','cs-stat-actions');
        const add=button('Add',()=>adjustStat(stat,c,name),'cs-button'),redeem=button('Redeem',()=>adjustStat(stat,c,name,true),'cs-button');
        add.setAttribute('aria-label',`Add ${stat.label}`);redeem.setAttribute('aria-label',`Redeem ${stat.label}`);add.dataset.detailFocus='add-'+stat.id;redeem.dataset.detailFocus='redeem-'+stat.id;redeem.disabled=!count;add.disabled=count>=9999;
        const reset=button('Reset',()=>resetStat(stat,c,name),'cs-button');reset.disabled=!count;reset.setAttribute('aria-label',`Reset ${stat.label}`);reset.dataset.detailFocus='reset-'+stat.id;
        actions.append(add,redeem,reset);row.append(symbol,value,label,el('p','cs-stat-description',name?stat.description:stat.wholeClassDescription||stat.description),actions);stats.append(row);
      }
      if(!stats.children.length)stats.append(el('p','cs-muted','No reward types selected in Class Settings.'));
      body.append(stats);
    }else body.append(el('p','cs-muted','PBIS is turned off in Class Settings. Your saved progress is kept.'));
    layout.append(hero,body);detail.append(layout);detail.scrollTop=scroll;
    if(focusKey&&!animate)Array.from(detail.querySelectorAll('[data-detail-focus]')).find(b=>b.dataset.detailFocus===focusKey)?.focus({preventScroll:true});
  }
  function showDetail(name){activeStudent={name,view:name?'home':'pbis'};detail.showModal();renderDetail();detail.scrollTop=0;detail.querySelector('.cs-close')?.focus();}
  search.addEventListener('input',render);
  opener.addEventListener('click',()=>{document.querySelector('[data-profile-close]')?.click();scope=window.TeacherTilesClassScope||'local';activeClass='';editMode=false;revealedStudent='';search.value='';render();panel.showModal();opener.setAttribute('aria-expanded','true');document.body.classList.add('classes-tool-open');});
  content.addEventListener('scroll',cancelHold,{passive:true});
  window.addEventListener('focus',()=>{if(panel.open&&activeClass&&TeacherTilesConnectAccess.allowed())window.TeacherTilesClassConnect?.refreshAvatars?.(activeClass).catch(()=>{});});
  window.addEventListener('teachertiles:classconnectsync',event=>{if(event.detail?.status==='avatars')refresh();});
  window.addEventListener('blur',()=>{cancelHold();if(panel.open)endDeletion();});
  panel.addEventListener('click',e=>{if((editMode||revealedStudent)&&!e.target.closest('.cs-student-remove,.cs-roster-edit'))endDeletion();});
  for(const event of ['pointerdown','pointermove','keydown','input','wheel'])panel.addEventListener(event,()=>{if(editMode||revealedStudent)armDeletionIdle();},{passive:true});
  panel.addEventListener('close',()=>{endDeletion();for(const d of [editor,settings,detail])if(d.open)d.close();flushPbisCloudSave();document.body.classList.remove('classes-tool-open');opener.setAttribute('aria-expanded','false');document.getElementById('profile-toggle')?.focus({preventScroll:true});});
  panel.addEventListener('cancel',e=>{e.preventDefault();if(editMode||revealedStudent){endDeletion();return;}if(activeClass)openClass('');else panel.close();});
  for(const d of [panel,editor,settings,detail])d.addEventListener('keydown',e=>e.stopPropagation());
  for(const d of [editor,settings,detail])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});
  editor.addEventListener('close',()=>photoTask++);detail.addEventListener('close',()=>activeStudent=null);
  function refresh(){if(!panel.open)return;const next=window.TeacherTilesClassScope||'local';if(scope!==next){scope=next;activeClass='';endDeletion();for(const d of [editor,settings,detail])if(d.open)d.close();saveStatus.textContent='Saved on this device';}render();if(!editor.open)renderDetail();}
  for(const event of ['teachertiles:classeschange','teachertiles:starchartchange','teachertiles:classmeterchange','teachertiles:collectionchange','teachertiles:punchcardchange','teachertiles:racerchange'])window.addEventListener(event,refresh);
  window.addEventListener('teachertiles:planchoices',refresh);
  window.addEventListener('teachertiles:accountchange',()=>{if(displayedLimit!==classLimit())refresh();});
  window.addEventListener('teachertiles:classsavestatus',event=>{if(event.detail?.scope!==scope)return;saveStatus.textContent=({saving:'Saving…',saved:'Saved',error:'Saved on this device · sync pending'})[event.detail.status]||'';});
}

;
function normalizeAppPreferences(value={}){
  const source=value&&typeof value==='object'?value:{};
  const prefClamp=(number,min,max)=>Math.max(min,Math.min(max,number));
  const rawMasterVolume=Number(source.masterVolume);
  const rawVolume=Number(source.uiVolume);
  const rawScroll=Number(source.scrollSpeed);
  return{
    siteFont:['inter','system','arial','verdana','georgia'].includes(source.siteFont)?source.siteFont:'inter',
    siteFontSize:prefClamp(Number(source.siteFontSize)||100,100,150),
    squareCorners:Boolean(source.squareCorners),
    defaultSplashOnly:Boolean(source.defaultSplashOnly),
    disableTileSnapping:Boolean(source.disableTileSnapping),
    uiMuted:Boolean(source.uiMuted),
    masterVolume:prefClamp(Number.isFinite(rawMasterVolume)?rawMasterVolume:100,0,100),
    uiVolume:prefClamp(Number.isFinite(rawVolume)?rawVolume:100,0,100),
    scrollSpeed:prefClamp(Number.isFinite(rawScroll)?rawScroll:100,50,175),
    defaultViewSize:[75,100,125,150].includes(Number(source.defaultViewSize))?Number(source.defaultViewSize):100,
    language:APP_LANGUAGE_CODES.has(source.language)?source.language:'en',
    alwaysShowTileDeleteButtons:Boolean(source.alwaysShowTileDeleteButtons)
  };
}

function readStoredAppPreferences(){
  try{
    const saved=JSON.parse(localStorage.getItem(APP_PREFERENCES_KEY)||'null');
    if(saved&&typeof saved==='object')return normalizeAppPreferences({...DEFAULT_APP_PREFERENCES,...saved});
  }catch{}
  return normalizeAppPreferences({...DEFAULT_APP_PREFERENCES,uiMuted:localStorage.getItem(UI_SFX_KEY)==='true'});
}

function applyTileDeleteVisibilityPreference(){
  document.body?.classList.remove('tile-delete-always-visible');
  document.body?.classList.toggle('tile-options-always-visible',Boolean(appPreferences.alwaysShowTileDeleteButtons));
  requestAnimationFrame(()=>document.querySelectorAll('.workspace .module').forEach(module=>layoutTileOptionControls(module)));
}

function persistAppPreferences(){
  try{localStorage.setItem(APP_PREFERENCES_KEY,JSON.stringify(appPreferences))}catch{}
  try{localStorage.setItem(UI_SFX_KEY,String(appPreferences.uiMuted))}catch{}
}

function boardPreferenceSnapshot(){
  return{
    disableTileSnapping:Boolean(appPreferences.disableTileSnapping),
    uiMuted:Boolean(appPreferences.uiMuted),
    masterVolume:Number.isFinite(Number(appPreferences.masterVolume))?Number(appPreferences.masterVolume):100,
    uiVolume:Number.isFinite(Number(appPreferences.uiVolume))?Number(appPreferences.uiVolume):100,
    scrollSpeed:Number(appPreferences.scrollSpeed)||100,
    defaultViewSize:Number(appPreferences.defaultViewSize)||100,
    language:APP_LANGUAGE_CODES.has(appPreferences.language)?appPreferences.language:'en',
    alwaysShowTileDeleteButtons:Boolean(appPreferences.alwaysShowTileDeleteButtons)
  };
}

function normalizeTileAudioState(value){
  const source=value&&typeof value==='object'?value:{};
  return{
    enabled:source.enabled===undefined?true:Boolean(source.enabled),
    volume:clamp(Number.isFinite(Number(source.volume))?Number(source.volume):100,0,150)
  };
}

function tileAudioState(owner){
  if(!owner)return DEFAULT_TILE_AUDIO_STATE;
  if(!owner._tileAudioState)owner._tileAudioState=normalizeTileAudioState(null);
  return owner._tileAudioState;
}

function masterAudioLevel(){
  return clamp((Number(appPreferences.masterVolume)||0)/100,0,1);
}

function globalUiAudioLevel(){
  if(appPreferences.uiMuted)return 0;
  return masterAudioLevel()*clamp((Number(appPreferences.uiVolume)||0)/100,0,1);
}

function tileAudioLevel(owner){
  const masterLevel=masterAudioLevel();
  if(!owner)return masterLevel;
  const state=tileAudioState(owner);
  return state.enabled?masterLevel*clamp(Number(state.volume)/100,0,1.5):0;
}

function setTileAudioState(owner,value,{notify=true}={}){
  if(!owner)return normalizeTileAudioState(value);
  const next=normalizeTileAudioState({...tileAudioState(owner),...(value||{})});
  owner._tileAudioState=next;
  owner.dispatchEvent(new CustomEvent('teachertiles:tileaudiochange',{detail:{...next,level:tileAudioLevel(owner)}}));
  if((!next.enabled||next.volume<=0)&&owner._activeTileSounds){
    for(const sound of owner._activeTileSounds){try{sound.pause()}catch{}}
  }
  if(notify)notifyBoardChanged('tile-audio');
  return next;
}

function setBoostedMediaVolume(audio,volume){
  const value=Math.max(0,Number(volume)||0);let nodes=boostedMedia.get(audio);
  if(value>1&&!nodes){try{boostAudioContext||=new (window.AudioContext||window.webkitAudioContext)();const source=boostAudioContext.createMediaElementSource(audio),gain=boostAudioContext.createGain();source.connect(gain);gain.connect(boostAudioContext.destination);nodes={source,gain};boostedMedia.set(audio,nodes)}catch{}}
  audio.volume=Math.min(1,value);if(nodes){nodes.gain.gain.value=Math.max(1,value);if(boostAudioContext.state==='suspended')boostAudioContext.resume().catch(()=>{})}
}

function releaseBoostedMedia(audio){const nodes=boostedMedia.get(audio);if(nodes){nodes.source.disconnect();nodes.gain.disconnect();boostedMedia.delete(audio)}}

function playUiSfx(kind='click',volumeScale=1,owner=null){
  if(owner&&!owner.isConnected)return;
  if(kind==='tile-effect'){
    const effect=window.TeacherTilesTileEffects?.forOwner(owner)?.kind||'confetti';
    if(effect!=='confetti'&&effect!=='money-confetti'){
      playUiSfx('celebration',volumeScale*.75,owner);
      setTimeout(()=>playUiSfx(effect,volumeScale,owner),window.TeacherTilesTileEffects?.celebrationLeadMs??300);
      return;
    }
    kind=effect;
  }
  if(kind==='confetti-celebration'&&(window.TeacherTilesTileEffects?.forOwner(owner)?.kind||'confetti')!=='confetti')return;
  const effectiveLevel=kind==='click'?globalUiAudioLevel():tileAudioLevel(owner);
  if(effectiveLevel<=0)return;
  try{
    const prototype=kind==='frost'?frostSfxPrototype:kind==='christmas-lights'?christmasLightsSfxPrototype:kind==='star-award'?starAwardSfxPrototype:kind==='leaves'?leavesSfxPrototype:kind==='money-confetti'?moneyConfettiSfxPrototype:kind==='slime'?slimeSfxPrototype:kind==='rain'?rainSfxPrototype:kind==='smoke'?smokeSfxPrototype:kind==='fireworks'?fireworksSfxPrototype:kind==='explosion'?explosionSfxPrototype:kind==='lightning'?lightningSfxPrototype:kind==='confetti'?confettiSfxPrototype:(kind==='celebration'||kind==='confetti-celebration')?confettiCelebrationSfxPrototype:kind==='money'?moneySfxPrototype:kind==='hole-punch'?holePunchSfxPrototype:kind==='sticker-place'?stickerPlaceSfxPrototype:uiSfxPrototype;
    const sound=prototype.cloneNode();
    const base=kind==='frost'||kind==='christmas-lights'?.7:kind==='star-award'?.4:kind==='leaves'||kind==='money-confetti'||kind==='slime'||kind==='rain'||kind==='smoke'||kind==='fireworks'||kind==='explosion'||kind==='lightning'?.65:kind==='intro'?.62:kind==='confetti'?.72:(kind==='celebration'||kind==='confetti-celebration')?.16:kind==='money'?.5:kind==='hole-punch'?.12:kind==='sticker-place'?.28:kind==='collection'?.18:.11;
    setBoostedMediaVolume(sound,base*effectiveLevel*Math.max(0,Number(volumeScale)||0));
    sound.playbackRate=kind==='frost'||kind==='christmas-lights'||kind==='star-award'||kind==='leaves'||kind==='money-confetti'||kind==='slime'||kind==='rain'||kind==='smoke'||kind==='fireworks'||kind==='explosion'||kind==='lightning'||kind==='intro'||kind==='confetti'||kind==='confetti-celebration'||kind==='celebration'||kind==='money'||kind==='hole-punch'||kind==='sticker-place'?1:kind==='collection'?.92:1.35;
    sound.currentTime=0;
    if(owner){
      const sounds=owner._activeTileSounds||(owner._activeTileSounds=new Set());sounds.add(sound);
      const release=()=>{releaseBoostedMedia(sound);sounds.delete(sound)};sound.addEventListener('ended',release,{once:true});sound.addEventListener('error',release,{once:true});
      sound.play().catch(release);
    }else sound.play().catch(()=>{});
  }catch{}
}

function startClassMeterFillSfx(owner=null){
  const effectiveLevel=tileAudioLevel(owner);
  if(effectiveLevel<=0)return()=>{};
  try{
    const sound=classMeterFillSfxPrototype.cloneNode();
    const targetVolume=clamp(.34*effectiveLevel,0,1);
    const fadeDuration=180;
    let fadeFrame=0;
    let stopped=false;
    sound.volume=0;
    sound.currentTime=0;
    sound.loop=false;
    if(owner){
      const sounds=owner._activeTileSounds||(owner._activeTileSounds=new Set());
      sounds.add(sound);
      const release=()=>{releaseBoostedMedia(sound);sounds.delete(sound)};
      sound.addEventListener('ended',release,{once:true});
      sound.addEventListener('error',release,{once:true});
    }

    const fade=(from,to,duration,onDone)=>{
      if(fadeFrame)cancelAnimationFrame(fadeFrame);
      const startedAt=performance.now();
      const tick=now=>{
        const progress=clamp((now-startedAt)/duration,0,1);
        const eased=progress*progress*(3-2*progress);
        sound.volume=clamp(from+(to-from)*eased,0,1);
        if(progress<1)fadeFrame=requestAnimationFrame(tick);
        else{fadeFrame=0;onDone?.()}
      };
      fadeFrame=requestAnimationFrame(tick);
    };

    sound.play().then(()=>{
      if(stopped){sound.pause();sound.currentTime=0;return}
      fade(0,targetVolume,fadeDuration);
    }).catch(()=>{});
    return()=>{
      if(stopped)return;
      stopped=true;
      fade(sound.volume,0,240,()=>{sound.pause();sound.currentTime=0});
    };
  }catch{
    return()=>{};
  }
}

function readCachedInterfaceTranslations(language){
  try{
    const value=JSON.parse(localStorage.getItem(`tt-interface-${INTERFACE_TRANSLATION_CACHE_VERSION}-${language}`)||'null');
    return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
  }catch{return null}
}

function writeCachedInterfaceTranslations(language,value){
  try{localStorage.setItem(`tt-interface-${INTERFACE_TRANSLATION_CACHE_VERSION}-${language}`,JSON.stringify(value))}catch{}
}

async function translateInterfaceChunk(language,phrases){
  const marker='\uE000';
  const request=async values=>{
    const source=values.join(`\n${marker}\n`);
    const url=`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(language)}&dt=t&q=${encodeURIComponent(source)}`;
    const response=await fetch(url);
    if(!response.ok)throw new Error(`interface-translation-${response.status}`);
    const data=await response.json();
    const result=Array.isArray(data?.[0])?data[0].map(segment=>Array.isArray(segment)?String(segment[0]||''):'').join(''):'';
    return result.split(marker).map(value=>value.trim());
  };
  const translated=await request(phrases);
  if(translated.length===phrases.length)return translated;
  return Promise.all(phrases.map(async phrase=>(await request([phrase]))[0]||phrase));
}

async function loadInterfaceTranslations(language){
  if(language==='en'||language==='es')return;
  if(runtimeInterfaceTranslations[language])return;
  if(interfaceTranslationRequests.has(language))return interfaceTranslationRequests.get(language);
  const request=(async()=>{
    const cached=readCachedInterfaceTranslations(language);
    if(cached){runtimeInterfaceTranslations[language]=cached;return}
    const sources=[...new Set([
      ...Object.values(APP_TRANSLATIONS.en),
      ...Object.values(CONTEXT_MODULE_TRANSLATIONS.en).flat()
    ])];
    const chunks=[];
    for(let index=0;index<sources.length;){
      const chunk=[];
      let length=0;
      while(index<sources.length&&chunk.length<12&&length+sources[index].length<2400){
        chunk.push(sources[index]);
        length+=sources[index].length+3;
        index++;
      }
      chunks.push(chunk);
    }
    const translatedBySource={};
    for(let index=0;index<chunks.length;index+=4){
      const group=chunks.slice(index,index+4);
      const results=await Promise.all(group.map(chunk=>translateInterfaceChunk(language,chunk)));
      group.forEach((chunk,chunkIndex)=>chunk.forEach((source,itemIndex)=>translatedBySource[source]=results[chunkIndex][itemIndex]||source));
    }
    translatedBySource.TEACHERTILES='TEACHERTILES';
    translatedBySource['TEACHERTILES ACCOUNT']='TEACHERTILES ACCOUNT';
    runtimeInterfaceTranslations[language]=translatedBySource;
    writeCachedInterfaceTranslations(language,translatedBySource);
  })().finally(()=>interfaceTranslationRequests.delete(language));
  interfaceTranslationRequests.set(language,request);
  return request;
}

function translateAppText(key){
  const lang=APP_LANGUAGE_CODES.has(appPreferences.language)?appPreferences.language:'en';
  const english=APP_TRANSLATIONS.en[key];
  return APP_TRANSLATIONS[lang]?.[key]||runtimeInterfaceTranslations[lang]?.[english]||english||key;
}

function applyAppLanguage({load=true}={}){
  const lang=APP_LANGUAGE_CODES.has(appPreferences.language)?appPreferences.language:'en';
  document.documentElement.lang=lang;
  document.querySelectorAll('[data-i18n]').forEach(node=>{
    const key=node.getAttribute('data-i18n');
    const value=translateAppText(key);
    if(value)node.textContent=value;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node=>{
    const key=node.getAttribute('data-i18n-placeholder');
    const value=translateAppText(key);
    if(value)node.setAttribute('placeholder',value);
  });
  document.querySelectorAll('.context-menu__item[data-module]').forEach(item=>{
    const englishCopy=CONTEXT_MODULE_TRANSLATIONS.en[item.dataset.module];
    const copy=CONTEXT_MODULE_TRANSLATIONS[lang]?.[item.dataset.module]||(englishCopy?englishCopy.map(value=>runtimeInterfaceTranslations[lang]?.[value]||value):null);
    if(!copy)return;
    const strong=item.querySelector('strong');
    const small=item.querySelector('small');
    if(strong)strong.textContent=copy[0];
    if(small)small.textContent=copy[1];
  });
  settingsToggle?.setAttribute('aria-label',translateAppText('top.menu'));
  const shelfTitle=document.getElementById('asset-shelf-title');
  if(shelfTitle){
    const stickerPanel=document.getElementById('sticker-shelf-content');
    shelfTitle.textContent=stickerPanel&&!stickerPanel.hidden?translateAppText('top.stickers'):translateAppText('top.themes');
  }
  const settingsTitle=document.getElementById('settings-title');
  const activeSettingsTab=document.querySelector('[data-settings-tab].is-active [data-i18n]');
  if(settingsTitle&&activeSettingsTab)settingsTitle.textContent=activeSettingsTab.textContent.trim();
  window.dispatchEvent(new CustomEvent('teachertiles:languagechange',{detail:{language:lang}}));
  if(load&&lang!=='en'&&lang!=='es'&&!runtimeInterfaceTranslations[lang]){
    document.documentElement.dataset.interfaceLanguageLoading='true';
    loadInterfaceTranslations(lang).then(()=>{
      if(appPreferences.language===lang)applyAppLanguage({load:false});
    }).catch(()=>{}).finally(()=>{
      if(appPreferences.language===lang)delete document.documentElement.dataset.interfaceLanguageLoading;
    });
  }else delete document.documentElement.dataset.interfaceLanguageLoading;
}

function updateSettingsControls(){
  document.getElementById('settings-default-splash')?.setAttribute('aria-checked',String(appPreferences.defaultSplashOnly));
  document.getElementById('settings-disable-snapping')?.setAttribute('aria-checked',String(appPreferences.disableTileSnapping));
  const font=document.getElementById('settings-site-font'),fontSize=document.getElementById('settings-site-font-size'),corners=document.getElementById('settings-square-corners');
  if(font)font.value=appPreferences.siteFont||'inter';
  if(fontSize)fontSize.value=String(appPreferences.siteFontSize||100);
  if(corners)corners.setAttribute('aria-checked',String(!!appPreferences.squareCorners));
  window.TeacherTilesSiteAppearance?.apply(appPreferences);
  const mute=document.getElementById('settings-ui-sfx-toggle');
  const masterVolume=document.getElementById('settings-master-volume');
  const masterVolumeOut=document.getElementById('settings-master-volume-value');
  const volume=document.getElementById('settings-ui-volume');
  const volumeOut=document.getElementById('settings-ui-volume-value');
  const scroll=document.getElementById('settings-scroll-speed');
  const scrollOut=document.getElementById('settings-scroll-speed-value');
  const view=document.getElementById('settings-default-view');
  const language=document.getElementById('settings-language');
  const deleteButtons=document.getElementById('settings-tile-delete-toggle');
  if(mute){
    mute.setAttribute('aria-checked',String(Boolean(appPreferences.uiMuted)));
    mute.setAttribute('aria-label',appPreferences.uiMuted?'Turn UI sounds on':'Mute UI Sounds');
  }
  if(masterVolume)masterVolume.value=String(appPreferences.masterVolume);
  if(masterVolumeOut)masterVolumeOut.textContent=`${Math.round(appPreferences.masterVolume)}%`;
  if(volume)volume.value=String(appPreferences.uiVolume);
  if(volumeOut)volumeOut.textContent=`${Math.round(appPreferences.uiVolume)}%`;
  if(scroll)scroll.value=String(appPreferences.scrollSpeed);
  if(scrollOut)scrollOut.textContent=`${Math.round(appPreferences.scrollSpeed)}%`;
  if(view)view.value=String(appPreferences.defaultViewSize);
  if(language)language.value=appPreferences.language;
  if(deleteButtons){
    deleteButtons.setAttribute('aria-checked',String(Boolean(appPreferences.alwaysShowTileDeleteButtons)));
    deleteButtons.setAttribute('aria-label',appPreferences.alwaysShowTileDeleteButtons?'Only show tile options near their corners':'Always Show Tile Options');
  }
  applyTileDeleteVisibilityPreference();
  const volumeRow=volume?.closest('.settings-row');
  if(volumeRow)volumeRow.classList.toggle('is-disabled',Boolean(appPreferences.uiMuted));
}

function setCurrentBoardViewSize(percent){
  if(typeof boardCamera==='undefined')return;
  const next=clamp(Number(percent)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  const cx=innerWidth/2,cy=innerHeight/2;
  const anchor=screenToBoard(cx,cy);
  boardCamera.scale=next;
  boardCamera.x=cx-anchor.x*next;
  boardCamera.y=cy-anchor.y*next;
  applyBoardCamera();
}

function applyAppPreferences(value,{persist=true,notify=false,applyView=false}={}){
  appPreferences=normalizeAppPreferences({...appPreferences,...value});
  uiSfxMuted=appPreferences.uiMuted;
  if(persist)persistAppPreferences();
  updateSettingsControls();
  applyTileDeleteVisibilityPreference();
  applyAppLanguage();
  window.dispatchEvent(new CustomEvent('teachertiles:audiopreferenceschange',{detail:{masterVolume:appPreferences.masterVolume,uiMuted:appPreferences.uiMuted,uiVolume:appPreferences.uiVolume}}));
  if(applyView)setCurrentBoardViewSize(appPreferences.defaultViewSize);
  if(notify)notifyBoardChanged('preferences');
  return boardPreferenceSnapshot();
}

function setupSettingsHub(){
  const boardSettingsCard=document.getElementById('settings-scroll-speed')?.closest('.settings-card');
  if(boardSettingsCard&&!document.getElementById('settings-tile-delete-toggle')){
    const row=document.createElement('div');
    row.className='settings-row settings-row--switch';
    row.innerHTML='<div><strong data-i18n="settings.deleteButtons.title">Always Show Tile Options</strong><small data-i18n="settings.deleteButtons.copy">Show tabbing, fullscreen, pin, and delete controls whenever you hover over a tile, instead of only near its corners.</small></div><button id="settings-tile-delete-toggle" class="settings-switch" type="button" role="switch" aria-checked="false" aria-label="Show tile options always"><span></span></button>';
    boardSettingsCard.appendChild(row);
  }
  const modal=document.getElementById('settings-modal');
  const closeButtons=[...document.querySelectorAll('[data-settings-close]')];
  const tabs=[...document.querySelectorAll('[data-settings-tab]')];
  const panes=[...document.querySelectorAll('[data-settings-pane]')];
  const title=document.getElementById('settings-title');
  const mute=document.getElementById('settings-ui-sfx-toggle');
  const masterVolume=document.getElementById('settings-master-volume');
  const volume=document.getElementById('settings-ui-volume');
  const scroll=document.getElementById('settings-scroll-speed');
  const view=document.getElementById('settings-default-view');
  const language=document.getElementById('settings-language');
  const deleteButtons=document.getElementById('settings-tile-delete-toggle');
  if(!modal||!settingsToggle)return;
  let lastFocus=null;
  let currentTab='settings';

  const updateTitle=()=>{
    const active=tabs.find(tab=>tab.dataset.settingsTab===currentTab);
    const label=active?.lastElementChild?.textContent?.trim();
    if(title&&label)title.textContent=label;
    const mark=modal.querySelector('.settings-panel__mark');
    const icon=active?.querySelector('.settings-nav__icon');
    const symbol=icon?.querySelector('svg');
    if(mark&&symbol){mark.replaceChildren(symbol.cloneNode(true));mark.style.color=getComputedStyle(icon).color;}
  };

  const showTab=name=>{
    currentTab=name;
    modal.querySelector('.settings-panel__content')?.scrollTo(0,0);
    tabs.forEach(tab=>{
      const active=tab.dataset.settingsTab===name;
      tab.classList.toggle('is-active',active);
      tab.setAttribute('aria-selected',String(active));
    });
    panes.forEach(pane=>{
      const active=pane.dataset.settingsPane===name;
      pane.hidden=!active;
      pane.classList.toggle('is-active',active);
    });
    updateTitle();
    const selected=tabs.find(tab=>tab.dataset.settingsTab===name);
    if (!modal.hidden) selected?.scrollIntoView({block:'nearest',inline:'nearest'});
    window.dispatchEvent(new CustomEvent('teachertiles:settings-tab',{detail:{name}}));
  };
  const close=()=>{
    if(modal.hidden)return;
    modal.hidden=true;
    modal.setAttribute('aria-hidden','true');
    settingsToggle.setAttribute('aria-expanded','false');
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
    lastFocus=null;
  };
  const open=(tab='news')=>{
    if(!modal.hidden){close();return}
    document.getElementById('asset-shelf-close')?.click();
    document.getElementById('shop-close')?.click();
    document.querySelector('[data-profile-close]')?.click();
    lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    modal.hidden=false;
    modal.setAttribute('aria-hidden','false');
    settingsToggle.setAttribute('aria-expanded','true');
    updateSettingsControls();
    applyAppLanguage();
    showTab(tab);
    requestAnimationFrame(()=>modal.querySelector('.settings-panel__close')?.focus({preventScroll:true}));
  };

  document.getElementById('settings-site-font')?.addEventListener('change',event=>applyAppPreferences({siteFont:event.target.value}));
  document.getElementById('settings-site-font-size')?.addEventListener('change',event=>applyAppPreferences({siteFontSize:Number(event.target.value)}));
  document.getElementById('settings-disable-snapping')?.addEventListener('click',()=>applyAppPreferences({disableTileSnapping:!appPreferences.disableTileSnapping},{notify:true}));
  document.getElementById('settings-default-splash')?.addEventListener('click',()=>applyAppPreferences({defaultSplashOnly:!appPreferences.defaultSplashOnly}));
  document.getElementById('settings-square-corners')?.addEventListener('click',()=>applyAppPreferences({squareCorners:!appPreferences.squareCorners}));
  settingsToggle.addEventListener('click',()=>open('news'));
  document.querySelectorAll('[data-profile-page]').forEach(button => {
    button.addEventListener('click', () => {
      open(button.dataset.profilePage);
      if (button.dataset.profilePage === 'news') {
        const news = modal.querySelector('.community-news');
        if (!news) return;
        news.tabIndex = -1;
        news.focus({preventScroll:true});
        news.scrollIntoView({block:'nearest'});
      }
    });
  });
  document.getElementById('profile-settings-button')?.addEventListener('click',()=>open('settings'));
  closeButtons.forEach(button=>button.addEventListener('click',close));
  tabs.forEach(tab=>tab.addEventListener('click',()=>showTab(tab.dataset.settingsTab)));
  mute?.addEventListener('click',()=>{
    const wasMuted=appPreferences.uiMuted;
    applyAppPreferences({uiMuted:!wasMuted},{notify:true});
    if(wasMuted)playUiSfx('click');
  });
  masterVolume?.addEventListener('input',()=>{
    appPreferences=normalizeAppPreferences({...appPreferences,masterVolume:Number(masterVolume.value)});
    persistAppPreferences();
    updateSettingsControls();
    window.dispatchEvent(new CustomEvent('teachertiles:audiopreferenceschange',{detail:{masterVolume:appPreferences.masterVolume,uiMuted:appPreferences.uiMuted,uiVolume:appPreferences.uiVolume}}));
  });
  masterVolume?.addEventListener('change',()=>notifyBoardChanged('preferences'));
  volume?.addEventListener('input',()=>{
    appPreferences=normalizeAppPreferences({...appPreferences,uiVolume:Number(volume.value)});
    persistAppPreferences();
    updateSettingsControls();
    window.dispatchEvent(new CustomEvent('teachertiles:audiopreferenceschange',{detail:{masterVolume:appPreferences.masterVolume,uiMuted:appPreferences.uiMuted,uiVolume:appPreferences.uiVolume}}));
  });
  volume?.addEventListener('change',()=>notifyBoardChanged('preferences'));
  scroll?.addEventListener('input',()=>{
    appPreferences=normalizeAppPreferences({...appPreferences,scrollSpeed:Number(scroll.value)});
    persistAppPreferences();
    updateSettingsControls();
  });
  scroll?.addEventListener('change',()=>notifyBoardChanged('preferences'));
  view?.addEventListener('change',()=>applyAppPreferences({defaultViewSize:Number(view.value)},{notify:true,applyView:true}));
  language?.addEventListener('change',()=>{applyAppPreferences({language:language.value},{notify:true});updateTitle();setMenuCategory(activeMenuCategory)});
  deleteButtons?.addEventListener('click',()=>applyAppPreferences({alwaysShowTileDeleteButtons:!appPreferences.alwaysShowTileDeleteButtons},{notify:true}));

  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!modal.hidden){event.preventDefault();close()}
  });
  document.addEventListener('click',event=>{
    if(modal.hidden)return;
    const target=event.target instanceof Element?event.target.closest('#profile-toggle,#theme-shelf-toggle,#sticker-shelf-toggle,#shop-toggle,#boards-toggle'):null;
    if(target)close();
  },true);

  updateSettingsControls();
  applyAppLanguage();
  showTab('settings');
}

;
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

let cameraEmptyFrame=0;
function applyBoardCamera(){
  clampBoardCamera();
  const rendered=renderedBoardCameraOffset();
  workspace.style.transform=`translate(${rendered.x}px,${rendered.y}px) scale(${boardCamera.scale})`;
  workspace.style.setProperty('--board-zoom',boardCamera.scale);
  workspace.style.setProperty('--board-edge-width',`${2.5/boardCamera.scale}px`);
  syncPinnedTilesToCamera(rendered);
  if(!cameraEmptyFrame)cameraEmptyFrame=requestAnimationFrame(()=>{cameraEmptyFrame=0;updateWorkspaceEmptyState()});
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

function isSpaceTypingTarget(target){if(target instanceof Element&&target.closest('summary,.dreidel-spin,.menorah-candle,.classroom-widgets :is(button,input,select,.wid-reader)'))return true;const field=target instanceof Element?target.closest('input,textarea,[contenteditable]:not([contenteditable="false"])'):null;return !!field&&!(field.dataset.textEditMode==='double'&&!field.classList.contains('module-text-edit-active'))&&(!(field instanceof HTMLInputElement)||!['button','submit','reset','checkbox','radio','range','color','file','image','hidden'].includes(field.type))}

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
    .filter(module=>selectedModules.has(module)&&!module._planLocked)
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
  if(category==='all-tiles')return 'All Tiles';
  if(category==='featured')return 'Featured';
  if(category.startsWith('holiday:'))return menuHolidays[Number(category.slice(8))];
  if(category==='classconnect')return 'ClassConnect';
  if(category==='pbis'||category==='sel')return category.toUpperCase();
  const text=menu.querySelector('[data-category-drawer-filter="'+category+'"]')?.textContent.trim()||category;
  return text.toLowerCase().replace(/(^|\s)\p{L}/gu,c=>c.toUpperCase());
}

function normalizeMenuSearch(value=''){
  return value.toLowerCase().replace(/[-‐‑–—]/g,' ').trim().replace(/\s+/g,' ');
}

function menuSearchQuery(value){
  const query=normalizeMenuSearch(value);
  if(query.length<4||!query.endsWith('s'))return query;
  // Expand regular plurals only for known tile names or words, leaving e.g. PBIS intact.
  const singular=query.slice(0,-1);
  const matches=menuItems.some(item=>{
    if(!item.dataset.basicOrder&&item.dataset.premium!=='false')return false;
    const title=normalizeMenuSearch(item.querySelector('strong')?.textContent||'');
    return (' '+title+' ').includes(' '+singular+' ');
  });
  return matches?singular:query;
}

function menuItemPassesFilters(item){return item.dataset.tileDisabled!=='true'&&(window.TeacherTilesTileFilters?.matches(item)??true);}
function menuTileMatches(item,id){
  if(id==='all-tiles')return true;
  if(id==='featured')return !!item.dataset.module&&!item.disabled&&
    (item.dataset.featured==='true'||(!!item.dataset.basicOrder&&item.dataset.subscriberOnly!=='true'));
  if(id==='favorites')return menuFavorites.has(menuItemKey(item));
  return (item.dataset.category||'').split(/\s+/).includes(id);
}

function menuHasSubscription(){
  return Boolean(window.ClassConnectPolicy||TeacherTilesHalloween.hasAccess());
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
// Only closed silhouettes take a fill. Interior details are strokes, so they
// cannot punch a hole in the artwork or cut across an open curve.
const menuStickerArt={
  all:{
    tint:'#cbd5e6',body:'M3 3h18v5H3zM3 12h10v9H3zM17 12h4v9h-4z'
  },
  favorites:{
    tint:'#f1d894',body:'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 18l-6.2 3.1L7 14.2l-5-4.9 6.9-1Z'
  },
  featured:{
    tint:'#bbe0d0',body:'M9.5 4Q10.8 11.7 18 13Q10.8 14.3 9.5 22Q8.2 14.3 1 13Q8.2 11.7 9.5 4ZM19 1Q19.5 4.5 23 5Q19.5 5.5 19 9Q18.5 5.5 15 5Q18.5 4.5 19 1Z'
  },
  basic:{
    tint:'#bfceeb',body:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
  },
  plan:{
    tint:'#d2c9e5',body:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Z',
    detail:'M7 3v4m10-4v4M3 10h18M9 15l2 2 4-4'
  },
  academics:{
    tint:'#bbd9db',body:'M2 9 12 4l10 5-4 2v6q-6 5-12 0v-6Z',
    detail:'M6 11l6 3 6-3M22 9v7'
  },
  holidays:{
    tint:'#edc4c8',
    body:'M4 12h16v9H4zM2.5 7.5h19V12h-19zM12 7.5C4 8 3 2 7 2Q10 2 12 7.5C20 8 21 2 17 2Q14 2 12 7.5Z',
    accent:'M10 7.5h4V21h-4Z',accentColor:'#fff0c8'
  },
  activities:{
    tint:'#eccbb4',
    body:'M5 6H10C8 0 17 0 15 6H21V11C15 9 15 17.5 21 15.5V21H14.5C16.5 15.5 8 15.5 10 21H5V16C-1 18-1 9 5 11Z'
  },
  games:{
    tint:'#b4c6ed',
    body:'M7 5.5H17C20.5 5.5 21.4 10 22.4 16.2C23 20.2 20 21.5 17.6 18.4L15.2 15.5H8.8L6.4 18.4C4 21.5 1 20.2 1.6 16.2C2.6 10 3.5 5.5 7 5.5Z',
    detail:'M5.3 10.7H10M7.65 8.35v4.7',
    dots:[[15.2,11.8,1.2],[18,9.2,1.2]]
  },
  accessibility:{
    ink:'#415c7d',
    tint:'#9ed6ea',body:'M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    detail:'M3 8l9 2 9-2M12 10v5l-4 7m4-7 4 7'
  },
  noisemeters:{
    tint:'#9fdbcd',body:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0Z',
    detail:'M4 10v1a8 8 0 0 0 16 0v-1M12 19v3M9 22h6M8 7h2M8 10h2M14 7h2M14 10h2'
  },
  audio:{
    tint:'#f4cc98',body:'M3 9h4l5-5v16l-5-5H3Z',detail:'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14'
  },
  classconnect:{
    tint:'#efb8b6',body:'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1Z',
    detail:'M16 3a4 4 0 0 1 0 8m2 3q4 1 4 6'
  },
  media:{
    tint:'#cbbdec',body:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Z',
    accent:'M10 8v8l6-4Z'
  },
  text:{tint:'#b4caef',body:'M3 4h18v5h-3V7h-4v11h2v2H8v-2h2V7H6v2H3Z'},
  time:{tint:'#f4dc9e',body:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',detail:'M12 6v6l4 3'},
  tools:{tint:'#a9cbd7',body:'M21 4l-5 5-2-2 5-5a6 6 0 0 0-8 8l-8 8a2 2 0 0 0 3 3l8-8a6 6 0 0 0 7-9Z'},
  basics:{tint:'#b1c5ee',body:'M3 3h7v7H3zM3 14h7v7H3zM14 14h7v7h-7z',detail:'M17.5 3v7M14 6.5h7'},
  planning:{tint:'#c5b8e8',body:'M5 4h15v17H5Z',detail:'M9 4v17M3 8h3m-3 5h3m-3 4h3m6-9h5m-5 4h3'},
  misc:{tint:'#edc1a4',body:'M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM13 9l4-7 4 7zM2 14h7v7H2zm11 3 4-4 4 4-4 4z'},
  art:{
    tint:'#dbbce9',body:'M12 2a10 10 0 0 0 0 20c4 0-1-6 4-6 8 0 7-14-4-14Z',
    dots:[[7,10,1.2],[11,6.8,1.2],[16,8,1.2],[6.5,14.5,1.2]]
  },
  geography:{
    tint:'#a9d8e9',body:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
    detail:'M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20'
  },
  language:{ink:'#745784',detail:'M2 5h12M8 2v3M3 17q8-4 9-12M5 9l5 6m2 6 5-12 5 12m-8-4h6'},
  literacy:{tint:'#f2d3a3',body:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Z',detail:'M12 6v14'},
  math:{ink:'#386f72',detail:'M3 7h7M6.5 3.5v7M14 7h7M4 15l5 5m0-5-5 5m10-4h7m-7 4h7'},
  music:{
    tint:'#d4b8e7',body:'M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0ZM20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
    detail:'M9 17V6l11-3v12'
  },
  pbis:{
    tint:'#99bce9',body:'M7 15l-1 7 6-2 6 2-1-7Z',accent:'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z',
    accentColor:'#f5d58a',detail:'M9 10l2 2 4-4'
  },
  science:{
    tint:'#d7e8f5',body:'M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3Z',
    accent:'M7.3 14h9.4l3.3 5q1 2-2 2H6q-3 0-2-2Z',accentColor:'#91dac3',detail:'M8 3h8'
  },
  sel:{tint:'#edb8cf',body:'M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z'},
  'holiday:0':{tint:'#9ccfb8',body:'M12 2 6 9h3l-5 6h3l-5 5h20l-5-5h3l-5-6h3Z',detail:'M12 20v2'},
  'holiday:1':{ink:'#465f99',detail:'M12 2v19m-5 0h10M2 6q0 11 10 11T22 6M4.5 6q0 8 7.5 8T19.5 6M7 6q0 5 5 5t5-5M9.5 6q0 2.5 2.5 2.5T14.5 6'},
  'holiday:2':{tint:'#d7c7ed',body:'M3 20V11a9 9 0 0 1 18 0v9l-5-3-4 4-4-4Z',dots:[[9,10,1.3],[15,10,1.3]]},
  'holiday:3':{tint:'#f3b0bd',body:'M12 21 4 13C-3 5 7-1 12 6c5-7 15-1 8 7Z',detail:'M6 9q0-2 2-2'},
  'holiday:4':{
    tint:'#add99e',
    body:'M12 3C7-1 3 5 9 10C4 6-1 9 2.5 13C-1 18 6 21 12 14C18 21 25 18 21.5 13C25 9 20 6 15 10C21 5 17-1 12 3Z',
    detail:'M12 11.5V14Q12 19 15.5 22'
  },
  'holiday:5':{tint:'#f2be8f',body:'M6 19C-2 4 14 6 21 2c-2 7 1 23-15 17Z',detail:'M4 21 16 9M11 14V9m0 5h5'}
};

function categorySticker(key){return renderMenuSticker(menuStickerArt[key])}
function renderMenuSticker(art){
  const {body='',detail='',accent='',accentColor='white',tint='#cdd6e5',ink='#393c50',dots=[]}=art;
  // Keep the outer white edge separate from the face, including fine line work.
  return `<svg viewBox="-4 -4 32 32" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="white" stroke-width="5.3">
      <path d="${body}" fill="white"/><path d="${accent}" fill="white"/><path d="${detail}"/>
    </g>
    <g stroke="${ink}" stroke-width="1.8">
      <path d="${body}" fill="${tint}"/><path d="${accent}" fill="${accentColor}"/><path d="${detail}"/>
    </g>
    ${dots.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`).join('')}
  </svg>`;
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
    picture.innerHTML=categorySticker(key==='all-tiles'?'all':key);
    const name=document.createElement('span');
    name.textContent=label;
    button.append(picture,name);
    button.onclick=()=>browseMenu(group,child?id:group.children?'all':key);
    wrap.append(button);
    if(child && id!=='all-tiles'){
      const star=document.createElement('button');
      const favorite=menuFavoriteCategories.has(id);
      star.type='button';star.dataset.categoryFavorite=id;
      star.title=(favorite?'Remove ':'Add ')+label+(favorite?' from':' to')+' favorite categories';
      star.setAttribute('aria-label',star.title);
      star.setAttribute('aria-pressed',String(favorite));
      star.innerHTML=menuGlyph(menuStickerArt.favorites.body);
      wrap.append(star);
    }
    nav.append(wrap);
  }
  if(menuGroup){
    if(menuGroup.id==='all')add(menuGroup,'all-tiles');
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
  const width=parseFloat(menu.style.getPropertyValue('--tile-menu-width'))||620,height=parseFloat(menu.style.getPropertyValue('--tile-menu-height'))||620;
  menuResetSize.hidden=Math.abs(width-620)<1&&Math.abs(height-620)<1;
}

function sizeTileMenu(width,height){
  const rect=menu.getBoundingClientRect();
  const w=Math.max(0,Math.min(width,Math.max(0,innerWidth-rect.left-8))),h=Math.max(0,Math.min(height,Math.max(0,innerHeight-rect.top-8)));
  menu.style.setProperty('--tile-menu-width',`${w}px`);menu.style.setProperty('--tile-menu-height',`${h}px`);syncMenuResetSize();
}

function saveTileMenuSize(){try{const rect=menu.getBoundingClientRect();localStorage.setItem('teacherTiles.menuSize.v1',JSON.stringify({width:rect.width,height:rect.height}))}catch{}}

function menuSearchRank(item,query,name,basicPlan){
  // A Basic tile's own name takes priority over tiles that mention it as a feature.
  // A temporary promotion does not change a tile's underlying plan.
  if(item.dataset.premium==='false'&&item.dataset.comingSoon!=='true'){
    if(name===query||item.dataset.module===query)return -2;
    if(name.startsWith(query)||name.includes(' '+query))return -1;
  }
  if(!basicPlan)return 0;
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
  const sort=filters?.sort||'default';
  const basicPlan=!menuHasSubscription();
  const collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
  const rank=item=>{
    if(sort==='recent'||sort==='most')return -filters.usage(item.dataset.module,sort);
    if(sort==='favorites')return menuFavorites.has(menuItemKey(item))?0:1;
    if(sort!=='default'||!query)return 0;
    return menuSearchRank(item,query,normalizeMenuSearch(names.get(item)),basicPlan);
  };
  const ranks=new Map(matches.map(item=>[item,rank(item)]));
  // Basic accounts see all currently free tiles together, including temporary offers.
  const tier=item=>item.dataset.comingSoon==='true'?2:Number(item.dataset.subscriberOnly==='true');
  matches.sort((a,b)=>
    (sort==='default'&&basicPlan?tier(a)-tier(b):0)||
    ranks.get(a)-ranks.get(b)||
    (sort==='reverse'?-1:1)*collator.compare(names.get(a),names.get(b))
  );
  return names;
}

function applyMenuView(){
  menuDice.disabled=!randomTileChoices().length;
  menuDice.title=menuDice.disabled?'No available tiles match these filters':'Add a random tile';
  if(window.ClassConnectPolicy?.student){
    const query=menuSearchQuery(menuSearch?.value),grid=document.createElement('div');grid.className='context-menu__tile-grid';
    menu.classList.toggle('is-searching',Boolean(query));menuSearchClear?.classList.toggle('is-visible',Boolean(query));
    const matches=menuItems.filter(item=>ClassConnectPolicy.allowed.includes(item.dataset.module)&&item.dataset.comingSoon!=='true'&&!item.disabled&&menuItemPassesFilters(item)&&normalizeMenuSearch([item.textContent,item.dataset.searchAliases].join(' ')).includes(query));
    orderMenuTiles(matches,query);
    for(const item of matches){item.hidden=false;grid.append(item);}
    menuNoResults.hidden=matches.length>0;menuNoResults.querySelector('strong').textContent='No matching tiles';menuNoResults.querySelector('small').textContent='Try another search.';
    menu.querySelector('.context-menu__list').replaceChildren(grid,menuNoResults);return;
  }

  const query=menuSearchQuery(menuSearch.value);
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
    const featured=!searching&&activeMenuCategory==='featured';
    let divider;
    if(featured){
      divider=document.createElement('h3');
      divider.className='context-menu__featured-divider';
      divider.textContent='Featured Free Tiles';
      const order=item=>item.dataset.featured==='true'?Number.MAX_SAFE_INTEGER:Number(item.dataset.basicOrder);
      matches.sort((a,b)=>order(a)-order(b));
    }
    for(const item of matches){
      if(featured&&item.dataset.featured==='true'&&!divider.parentNode)content.append(divider);
      visible.add(item);
      item.hidden=false;
      const wrap=document.createElement('div');wrap.className='context-menu__card-wrap';
      const star=document.createElement('button');star.type='button';star.className='context-menu__favorite';
      const id=menuItemKey(item),favorite=menuFavorites.has(id);
      star.dataset.tileFavorite=id;star.innerHTML=menuGlyph(menuStickerArt.favorites.body);
      star.setAttribute('aria-pressed',String(favorite));
      star.title=(favorite?'Remove ':'Add ')+names.get(item)+(favorite?' from':' to')+' favorites';
      star.setAttribute('aria-label',star.title);wrap.append(item,star);content.append(wrap);
    }
    if(featured&&matches.length&&!divider.parentNode)content.append(divider);
  }
  // The portal, localization, and metadata tools still read the original buttons.
  for(const item of menuItems)if(!visible.has(item)){item.hidden=true;hidden.append(item);}
  menuNoResults.hidden=content.childElementCount>0;
  menuNoResults.querySelector('strong').textContent=searching?translateAppText('context.none'):menuHeading.textContent;
  menuNoResults.querySelector('small').textContent=window.TeacherTilesTileFilters?.active?'Try another option or clear the filters.':
    searching?translateAppText('context.try'):activeMenuCategory==='favorites'?'Star a tile to keep it here.':
    'No tiles here yet.';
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

;
function stickerOwnership(ids){return new Set([...ids,...ids.flatMap(id=>window.TeacherTilesStickerProductIds?.(id)||[id])]);}
function getOwnedShopProducts(){
  const accountState=window.TeacherTilesAccount?.state;
  if(accountState?.ready&&Array.isArray(accountState.ownedProductIds))return stickerOwnership(accountState.ownedProductIds);
  try{
    const value=JSON.parse(localStorage.getItem(SHOP_OWNED_PRODUCTS_KEY)||'[]');
    return Array.isArray(value)?stickerOwnership(value):new Set();
  }catch{return new Set()}
}

function migrateLegacyCursorOwnership(){
  const owned=getOwnedShopProducts();
  const legacy=['cursor-blue','cursor-red','cursor-green','cursor-purple','cursor-gold'];
  if(owned.has(CURSOR_COLOR_PACK_PRODUCT_ID)||!legacy.some(id=>owned.has(id)))return;
  legacy.forEach(id=>owned.delete(id));
  owned.add(CURSOR_COLOR_PACK_PRODUCT_ID);
  try{localStorage.setItem(SHOP_OWNED_PRODUCTS_KEY,JSON.stringify([...owned]))}catch{}
}

function tileSkinSupportsType(skin,type){return Boolean(skin&&(skin.tileType===type||skin.tileTypes?.includes(type)))}

function tileSkinById(id){return TILE_SKIN_CATALOG.find(skin=>skin.id===id)||null}

function hasCosmeticSubscription(){const state=window.TeacherTilesAccount?.state;return Boolean(state?.subscriptionActive||state?.subscriptionOverride||state?.districtPremium)}

function cosmeticIsAccessible(product){return !product||getOwnedShopProducts().has(product)||hasCosmeticSubscription()}

function markSubscriptionAccess(element,product){
  element.querySelector(':scope > .subscription-access-crown')?.remove();
  if(!product||!hasCosmeticSubscription()||getOwnedShopProducts().has(product))return;
  const crown=document.createElement('span');crown.className='subscription-access-crown';crown.title=window.TeacherTilesAccount?.state?.districtPremium?'Unlocked via Organization Seat':'Unlocked via subscription';crown.setAttribute('aria-label',crown.title);crown.tabIndex=0;crown.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg>';element.append(crown);
}

function tileSkinIsOwned(skin){if(window.ClassConnectPolicy)return Boolean(skin&&(skin.free===true||ClassConnectPolicy.skinOwned?.(skin)||ClassConnectPolicy.student&&ClassConnectPolicy.hydrating));return Boolean(skin&&(skin.free===true||cosmeticIsAccessible(skin.productId)))}

function cursorById(id){return CURSOR_CATALOG.find(cursor=>cursor.id===id)||CURSOR_CATALOG[0]}

function cursorIsOwned(cursor){return Boolean(cursor&&(!cursor.productId||cosmeticIsAccessible(cursor.productId)))}

function collectionPackIsOwned(pack){const product=COLLECTION_PACK_PRODUCTS[pack?.id];return cosmeticIsAccessible(product)}

function themeChoiceProduct(theme){const prefix=Object.keys(THEME_CHOICE_PRODUCTS).find(name=>(String(theme||'')===name||String(theme||'').startsWith(`${name}-`)));return prefix?THEME_CHOICE_PRODUCTS[prefix]:''}

function themeChoiceIsOwned(theme){const product=themeChoiceProduct(theme);return cosmeticIsAccessible(product)}

function applyAppCursor(id,{persist=true}={}){
  const equipGeneration=++cursorEquipGeneration;
  const requested=cursorById(id);
  const cursor=cursorIsOwned(requested)?requested:CURSOR_CATALOG[0];
  if(persist){try{localStorage.setItem(ACTIVE_CURSOR_KEY,cursor.id)}catch{}}
  document.body.dataset.appCursor=cursor.id;
  const cursorRoot=document.documentElement;
  if(cursor.id==='default'){
    document.body.classList.remove('has-custom-cursor');
    cursorRoot.style.removeProperty('--teacher-cursor-normal');
    cursorRoot.style.removeProperty('--teacher-cursor-point');
    cursorRoot.style.removeProperty('--teacher-cursor-open');
    cursorRoot.style.removeProperty('--teacher-cursor-grab');
  }
  else{
    const asset=state=>new URL(`assets/cursors/${cursor.runtimeDirectory||''}${cursor.id}-${state}.png?v=${cursor.assetVersion||'20260928-unified'}`,document.baseURI).href;
    const defaults={normal:[4,1],point:[10,1],open:[12,12],grab:[12,12]};
    const value=state=>`url("${asset(state)}") ${(cursor.hotspots?.[state]||defaults[state]).join(' ')}`;
    // Decode all states before activating the pack so the first grab cannot
    // lazily download its sprite and briefly show the operating system hand.
    if(!cursorSpriteLoads.has(cursor.id)){
      const images=['normal','point','open','grab'].map(state=>{const img=new Image();img.src=asset(state);return img});
      const ready=Promise.all(images.map(img=>img.decode()));
      cursorSpriteLoads.set(cursor.id,{images,ready,decoded:false});
      ready.then(()=>{cursorSpriteLoads.get(cursor.id).decoded=true}).catch(()=>cursorSpriteLoads.delete(cursor.id));
    }
    const applyStates=()=>{if(equipGeneration!==cursorEquipGeneration)return;for(const state of ['normal','point','open','grab'])cursorRoot.style.setProperty(`--teacher-cursor-${state}`,value(state));document.body.classList.add('has-custom-cursor')};
    const load=cursorSpriteLoads.get(cursor.id);
    if(load.decoded)applyStates();else load.ready.then(applyStates).catch(()=>{});
  }
  window.dispatchEvent(new CustomEvent('teachertiles:cursorchange',{detail:{cursorId:cursor.id}}));
  return cursor;
}

function restoreTileEdit(m,snapshot){
  if(!m?.isConnected)return m;
  for(const media of m.querySelectorAll('audio,video'))media.pause();
  for(const sound of m._activeTileSounds||[]){sound.pause();releaseBoostedMedia(sound)}
  m._activeTileSounds?.clear();
  const sibling=m.nextSibling;m._deactivate?.();m.remove();
  let next;
  const sessionPolicy=window.ClassConnectPolicy,wasReplacing=sessionPolicy?.replacing;
  if(sessionPolicy)sessionPolicy.replacing=true;
  try{next=withBoardChangesSuspended(()=>restoreTeacherTilesBoardObject(snapshot));}
  catch(error){console.error('Could not restore tile edit',error);}
  finally{if(sessionPolicy)sessionPolicy.replacing=wasReplacing;}
  if(!next){if(sibling?.parentNode===workspace)workspace.insertBefore(m,sibling);else workspace.append(m);m._reactivate?.();if(snapshot.timer)m._boardTimerSetState?.(snapshot.timer);return m;}
  if(sibling?.parentNode===workspace)workspace.insertBefore(next,sibling);
  for(const action of [...undoStack,...redoStack]){
    if(action.el===m)action.el=next;
    if(action.elements)action.elements=action.elements.map(el=>el===m?next:el);
    for(const entry of action.entries||[]){if(entry.el===m)entry.el=next;if(entry.nextSibling===m)entry.nextSibling=next;}
  }
  selectedModules.delete(m);m._cleanup?.();return next;
}

function applyTileSkinToModule(m,id,{record=true}={}){
  if(window.ClassConnectPolicy?.student)return m;
  const type=m.dataset.type,skin=id?tileSkinById(id):null;
  if(!m.isConnected||(id&&(!skin||!tileSkinSupportsType(skin,type)||!tileSkinIsOwned(skin))))return m;
  const before=m.dataset.tileSkin||'';if(before===id)return m;
  const snapshot=serializeBoardModule(m);if(!snapshot)return m;
  if(id)snapshot.dataset.tileSkin=id;else delete snapshot.dataset.tileSkin;
  if(skin?.preferredSize&&snapshot.transform){
    const prior=snapshot.transform,priorScale=Math.max(.5,Math.min(1,Number(prior.uniformScale)||1));
    const width=Math.max(1,Number(skin.preferredSize.width)||Number(prior.width)||m.offsetWidth);
    const height=Math.max(1,Number(skin.preferredSize.height)||Number(prior.height)||m.offsetHeight);
    const centerX=(Number(prior.left)||0)+(Number(prior.width)||m.offsetWidth)*priorScale/2;
    const centerY=(Number(prior.top)||0)+(Number(prior.height)||m.offsetHeight)*priorScale/2;
    snapshot.transform={...prior,left:clamp(centerX-width/2,0,Math.max(0,BOARD_WIDTH-width)),top:clamp(centerY-height/2,0,Math.max(0,BOARD_HEIGHT-height)),width,height,uniformScale:1};
  }
  const wasSelected=selectedModules.has(m),nextSibling=m.nextSibling;
  m._deactivate?.();m.remove();
  let next;
  try{next=restoreTeacherTilesBoardObject(snapshot);if(!next)throw Error('Could not restore tile skin')}
  catch(error){workspace.appendChild(m);m._boardTimerSetState?.(snapshot.timer);console.error(error);return m}
  if(nextSibling?.parentNode===workspace)workspace.insertBefore(next,nextSibling);
  for(const action of [...undoStack,...redoStack]){
    if(action.el===m)action.el=next;
    if(action.elements)action.elements=action.elements.map(el=>el===m?next:el);
    for(const entry of action.entries||[]){if(entry.el===m)entry.el=next;if(entry.nextSibling===m)entry.nextSibling=next}
  }
  selectedModules.delete(m);if(wasSelected)selectModules([next],{add:true});
  m._cleanup?.();
  if(record)recordHistory({type:'skin',el:next,before,after:id});
  notifyBoardChanged('tile-skin');return next;
}

function applyNewModuleTileSkin(m,type,requestedSkinId=''){
  const requested=tileSkinById(requestedSkinId);
  const skin=tileSkinSupportsType(requested,type)&&tileSkinIsOwned(requested)?requested:null;
  if(skin)m.dataset.tileSkin=skin.id;
}

;
function setupClassroomTileControls(m){
  m.querySelectorAll('.widget-scroll,.widget-editor,.tile-settings-panel,.google-content,textarea').forEach(surface=>{
    surface.addEventListener('wheel',event=>{
      if(!event.ctrlKey&&!event.shiftKey&&(surface.scrollHeight>surface.clientHeight||surface.scrollWidth>surface.clientWidth))event.stopPropagation();
    },{passive:true});
  });
  m.querySelector('.tile-bg')?.addEventListener('click',()=>cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']));
  m.querySelector('.tile-font')?.addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));
  m.querySelector('.tile-text')?.addEventListener('click',()=>cycleData(m,'text',['dark','soft','blue','rose','white','cream']));
  const toggle=m.querySelector('.tile-settings-toggle'),panel=m.querySelector('.tile-settings-panel');
  if(!toggle||!panel)return;
  const setOpen=open=>{panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));m.classList.toggle('has-tile-settings-open',open);if(open)m._positionTileSettings?.();};
  toggle.addEventListener('click',()=>setOpen(panel.hidden));
  const outside=event=>{if(!panel.hidden&&!toggle.parentElement.contains(event.target))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  m.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){setOpen(false);toggle.focus();event.stopPropagation();}});
  const prior=m._cleanup;m._cleanup=()=>{document.removeEventListener('pointerdown',outside);prior?.();};
}

function bindGeneratedTileSettings(m,toggle,panel){
  if(!toggle||!panel||toggle.dataset.tileSettingsBound==='true')return;
  toggle.dataset.tileSettingsBound='true';
  const setOpen=open=>{
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    m.classList.toggle('has-tile-settings-open',open);
    if(open)m._positionTileSettings?.();
  };
  const onToggle=()=>setOpen(panel.hidden);
  const onOutside=event=>{
    if(!panel.hidden&&!toggle.parentElement.contains(event.target))setOpen(false);
  };
  const onKey=event=>{
    if(event.key==='Escape'&&!panel.hidden){setOpen(false);toggle.focus();event.stopPropagation();}
  };
  toggle.addEventListener('click',onToggle);
  document.addEventListener('pointerdown',onOutside);
  m.addEventListener('keydown',onKey);
  const prior=m._cleanup;
  m._cleanup=()=>{
    document.removeEventListener('pointerdown',onOutside);
    toggle.removeEventListener('click',onToggle);
    m.removeEventListener('keydown',onKey);
    prior?.();
  };
}

function createStandardTileSettingsPanel(m,type){
  const title=TILE_AUDIO_TITLES[type]||'Tile';
  const host=m.querySelector(TILE_AUDIO_HOSTS[type]||'.customization-bar');
  if(!host)return null;
  const wrap=document.createElement('div');
  wrap.className='tile-settings-wrap tile-audio-settings-wrap';
  wrap.innerHTML=`<button class="custom-icon tile-settings-toggle" type="button" aria-expanded="false" aria-label="Open ${title} settings" title="${title} settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m9 3 6 0 .6 3 2 .9 2.6-1 3 5.2-2.3 2 .1 2.1 2.2 2-3 5.2-2.8-.9-1.8 1-.6 3H9l-.6-3-1.8-1-2.8.9-3-5.2 2.2-2 .1-2.1-2.3-2 3-5.2 2.6 1 2-.9Z" transform="translate(2 0) scale(.83)"/><circle cx="12" cy="12" r="3.2"/></svg></button><div class="tile-settings-panel" hidden><strong>${title} settings</strong></div>`;
  host.appendChild(wrap);
  const toggle=wrap.querySelector('.tile-settings-toggle');
  const panel=wrap.querySelector('.tile-settings-panel');
  bindGeneratedTileSettings(m,toggle,panel);
  return panel;
}

function setupTileAudioSettings(m,type){
  if(!TILE_AUDIO_SETTING_TYPES.has(type))return;

  let panel=null;
  if(type==='classmeter')panel=m.querySelector('.classmeter-settings');
  else if(type==='collections')panel=m.querySelector('.collection-settings');
  else panel=m.querySelector('.tile-settings-panel');
  if(!panel)panel=createStandardTileSettingsPanel(m,type);
  if(!panel||panel.querySelector('.tile-audio-settings-section'))return;

  const section=document.createElement('div');
  section.className='tile-audio-settings-section';
  section.innerHTML='<strong>Audio</strong><div class="tile-audio-toggle-row"><span>Sound effects</span><button class="tile-audio-toggle" type="button" role="switch" aria-checked="true" aria-label="Turn tile audio off"><i aria-hidden="true"></i></button></div><label class="tile-audio-volume-row"><span>Volume <output>100%</output></span><input class="tile-audio-volume" type="range" min="0" max="150" step="5" value="100" aria-label="Tile audio volume"></label><small>Master Volume still controls the overall output.</small>';
  panel.appendChild(section);

  const toggle=section.querySelector('.tile-audio-toggle');
  const volume=section.querySelector('.tile-audio-volume');
  const output=section.querySelector('output');

  const refresh=()=>{
    const state=tileAudioState(m);
    toggle.setAttribute('aria-checked',String(state.enabled));
    toggle.setAttribute('aria-label',state.enabled?'Turn tile audio off':'Turn tile audio on');
    volume.value=String(Math.round(state.volume));
    volume.disabled=!state.enabled;
    output.textContent=`${Math.round(state.volume)}%`;
    section.classList.toggle('is-disabled',!state.enabled);
  };

  toggle.addEventListener('click',()=>{
    const state=tileAudioState(m);
    setTileAudioState(m,{enabled:!state.enabled},{notify:true});
    refresh();
  });
  volume.addEventListener('input',()=>{
    output.textContent=`${Math.round(Number(volume.value)||0)}%`;
    setTileAudioState(m,{volume:Number(volume.value)||0},{notify:false});
  });
  volume.addEventListener('change',()=>{
    setTileAudioState(m,{volume:Number(volume.value)||0},{notify:true});
    refresh();
  });
  const onAudioChange=()=>refresh();
  m.addEventListener('teachertiles:tileaudiochange',onAudioChange);

  const priorGet=m._boardGetState;
  const priorSet=m._boardSetState;
  m._boardGetState=()=>{
    const base=priorGet?.();
    const audio={...tileAudioState(m)};
    if(base&&typeof base==='object'&&!Array.isArray(base))return{...base,tileAudio:audio};
    return{tileAudio:audio};
  };
  m._boardSetState=state=>{
    priorSet?.(state);
    let saved=state?.tileAudio;
    if(!saved&&type==='quietcritters'&&state?.soundDisabled!==undefined)saved={enabled:!Boolean(state.soundDisabled),volume:100};
    setTileAudioState(m,saved||DEFAULT_TILE_AUDIO_STATE,{notify:false});
    refresh();
  };

  const priorCleanup=m._cleanup;
  m._cleanup=()=>{
    m.removeEventListener('teachertiles:tileaudiochange',onAudioChange);
    priorCleanup?.();
  };

  setTileAudioState(m,tileAudioState(m),{notify:false});
  refresh();
}

// Keep class identity readable without reserving an entire activity header.
function movePbisClassHeaderToFooter(m,selector){
  const header=m.querySelector(selector);
  header.classList.add('pbis-class-footer');
  m.append(header);
}

// Shared bottom-right actions retain the original buttons and their handlers.
function movePbisClassActionsToFooter(m){
  let actions=m.querySelector('.pbis-footer-actions');
  if(!actions){actions=document.createElement('div');actions.className='pbis-footer-actions';actions.dataset.skipBoardSave='';m.append(actions);}
  const change=m.querySelector('.pbis-change-class'),reset=m.querySelector('.growth-reset,.racer-reset');
  if(m.dataset.type==='starchart'){const scope=m.querySelector('.pbis-scope-toggle');if(scope)actions.append(scope);}
  if(reset){reset.textContent='Reset';reset.setAttribute('aria-label',m.dataset.type==='racer'?'Reset Race':'Reset Progress');actions.append(reset);}
  if(change){
    change.classList.add('custom-icon','pbis-footer-change');
    change.setAttribute('aria-label','Change Class');change.title='Change Class';
    change.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3"/></svg>';
    actions.append(change);
  }
}

;
// ClassConnect boards use the host's entitlement and the session's allowlist.
function hasBoardTileAccess(type){
  return menuTilesByType.get(type)?.dataset.subscriberOnly!=='true'||menuHasSubscription()||window.TeacherTilesPlanAccess?.premium();
}

function requestBoardTileAccess(type){
  if(TeacherTilesConnectAccess.types.has(type))return TeacherTilesConnectAccess.request();
  TeacherTilesHalloween.requestAccess('Premium','Upgrade to TeacherTiles Premium to use this tile and unlock the full tile library.');
}

function canPlaceBoardTile(type,prompt=false){
  if(window.ClassConnectPolicy&&!ClassConnectPolicy.canCreate(type))return false;
  if(menuTilesByType.get(type)?.dataset.tileDisabled==='true')return false;
  if(hasBoardTileAccess(type))return true;
  if(prompt&&!window.ClassConnectPolicy)requestBoardTileAccess(type);
  return false;
}

function createModule(type,x,y,{record=true,boardState=null,tileSkin=''}={}){
  if(boardState ? window.ClassConnectPolicy&&!ClassConnectPolicy.canCreate(type) : !canPlaceBoardTile(type,true))return null;
  const t=document.getElementById(`${type}-template`);
  if(!t)return null;
  const m=t.content.firstElementChild.cloneNode(true);
  const pbisMenuItem=menu.querySelector(`[data-module="${CSS.escape(type)}"][data-pbis-tracking="true"]`);
  if(pbisMenuItem){
    const badge=document.createElement('span');
    badge.className='module-pbis-badge';
    badge.textContent='PBIS';
    badge.setAttribute('aria-label','PBIS tracking tile');
    m.appendChild(badge);
  }
  if(boardState)applyBoardPreSetupState(m,boardState);
  else applyNewModuleTileSkin(m,type,tileSkin);
  if(type==='christmastimer')TeacherTilesChristmasTimer.render(m);
  workspace.appendChild(m);
  const w=m.offsetWidth,h=m.offsetHeight;
  m.style.left=`${clamp(x-w/2,0,BOARD_WIDTH-w)}px`;
  m.style.top=`${clamp(y-18,0,BOARD_HEIGHT-h)}px`;
  bringToFront(m);
  m._isBoardRestore=Boolean(boardState);
  setupModuleByType(m,type);
  if(!boardState)window.TeacherTilesTileFilters?.applyDefault(m);
  m._defaultTileSize={width:m.offsetWidth,height:m.offsetHeight};
  if(boardState)applyBoardPostSetupState(m,boardState);
  if(!window.ClassConnectPolicy&&menuTilesByType.has(type)){
    TeacherTilesHalloween.guard(m,'Premium',()=>hasBoardTileAccess(type),()=>requestBoardTileAccess(type),boardState);
  }
  delete m._isBoardRestore;
  if(record)recordHistory({type:'add',elements:[m]});
  if(!boardState&&['respond','wordcloud','livepolls','moodcheckin'].includes(type))window.TeacherTilesBoardSessions?.tileReady?.(m);
  return m;
}

function moduleIntersectsViewport(m){
  const r=m.getBoundingClientRect();
  return r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
}

function updateWorkspaceEmptyState(){
  const modules=[...workspace.querySelectorAll('.module')];
  const hasModules=modules.length>0;
  const hasVisibleModule=modules.some(moduleIntersectsViewport);
  workspace.classList.toggle('has-modules',hasModules);
  workspaceEmptyHint?.classList.toggle('is-visible',!hasVisibleModule);
}

function makeSnapGroupId(){return`sg-${Date.now().toString(36)}-${(++snapGroupSequence).toString(36)}`}

function snapGroupMembers(m){
  const id=m?.dataset.snapGroup;
  if(!id)return m?[m]:[];
  return[...workspace.querySelectorAll('.module')].filter(module=>module.dataset.snapGroup===id);
}

function refreshSnapGroupState(id){
  if(!id)return[];
  const members=[...workspace.querySelectorAll('.module')].filter(module=>module.dataset.snapGroup===id);
  syncSnapGroupClass(members);
  if(members.length>1){
    const z=Math.max(...members.map(module=>Number(module.style.zIndex)||1));
    for(const module of members)module.style.zIndex=String(z);
  }
  return members;
}

function syncSnapGroupClass(modules){
  const list=[...new Set(modules.filter(Boolean))];
  const grouped=list.length>1;
  for(const module of list)module.classList.toggle('is-snap-grouped',grouped);
}

function clearSnapGroupMember(m,{notify=true}={}){
  const id=m?.dataset.snapGroup;
  if(!id)return false;
  const prior=snapGroupMembers(m);
  delete m.dataset.snapGroup;
  m.classList.remove('is-snap-grouped');
  const remaining=prior.filter(module=>module!==m&&module.isConnected);
  if(remaining.length<=1){
    for(const module of remaining){delete module.dataset.snapGroup;module.classList.remove('is-snap-grouped')}
  }else syncSnapGroupClass(remaining);
  if(notify)notifyBoardChanged('ungroup');
  return true;
}

function assignSnapGroup(modules){
  const connected=[...new Set(modules.filter(module=>module?.isConnected&&!isTileLocked(module)&&module.dataset.type!=='sticker'))];
  if(connected.length<2)return connected;
  const expanded=new Set(connected);
  for(const module of connected)for(const member of snapGroupMembers(module))if(member.dataset.type!=='sticker')expanded.add(member);
  const group=[...expanded];
  const id=group.map(module=>module.dataset.snapGroup).find(Boolean)||makeSnapGroupId();
  for(const module of group)module.dataset.snapGroup=id;
  syncSnapGroupClass(group);
  syncSnapGroupLayer(group);
  notifyBoardChanged('group');
  return group;
}

function syncSnapGroupLayer(modules){
  const group=[...new Set(modules.filter(module=>module?.isConnected))];
  if(!group.length)return;
  const tiles=group.filter(module=>module.dataset.type!=='sticker');
  if(tiles.length){
    tileZ=Math.min(tileZ+1,STICKER_Z_BASE-1);
    for(const module of tiles)module.style.zIndex=String(tileZ);
  }
}

function normalizeSnapGroups(){
  const groups=new Map();
  for(const module of workspace.querySelectorAll('.module')){
    if(isTileLocked(module)){delete module.dataset.snapGroup;module.classList.remove('is-snap-grouped');continue;}
    const id=module.dataset.snapGroup;
    if(id){if(!groups.has(id))groups.set(id,[]);groups.get(id).push(module)}
  }
  for(const modules of groups.values()){
    if(modules.length<2){delete modules[0]?.dataset.snapGroup;modules[0]?.classList.remove('is-snap-grouped');continue}
    syncSnapGroupClass(modules);
    const z=Math.max(...modules.map(module=>Number(module.style.zIndex)||1));
    for(const module of modules)module.style.zIndex=String(z);
    tileZ=Math.max(tileZ,z);
  }
}

function bringToFront(m){
  if(!m)return;
  if(m.dataset.type==='sticker'){m.style.zIndex=String(STICKER_Z_BASE+(++stickerZ));return}
  const group=snapGroupMembers(m);
  if(group.length>1){syncSnapGroupLayer(group);return}
  tileZ=Math.min(tileZ+1,STICKER_Z_BASE-1);m.style.zIndex=String(tileZ);
}

function collapseTextEntrySelection(field){
  if(!(field instanceof HTMLElement))return;
  if(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement){
    const end=Number.isFinite(field.selectionEnd)?field.selectionEnd:field.value.length;
    try{field.setSelectionRange(end,end)}catch{}
    return;
  }
  const selection=getSelection();
  if(selection)selection.removeAllRanges();
}

function findModuleTextEditTarget(target,m){
  if(!(target instanceof Element)||!m)return null;
  const field=target.closest(TEXT_ENTRY_SELECTOR);
  return field&&m.contains(field)?field:null;
}

function isDoubleClickModuleText(field){
  return field instanceof HTMLElement&&field.dataset.textEditMode==='double';
}

function isImmediateModuleInput(field){
  return !isDoubleClickModuleText(field);
}

function exitModuleTextEdit(field=activeModuleTextEditor){
  if(!field)return;
  collapseTextEntrySelection(field);
  field.classList.remove('module-text-edit-active');
  field.closest('.module')?.classList.remove('is-text-editing');
  if(document.activeElement===field)field.blur();
  if(activeModuleTextEditor===field)activeModuleTextEditor=null;
}

function enterModuleTextEdit(field){
  if(!(field instanceof HTMLElement))return;
  if(activeModuleTextEditor&&activeModuleTextEditor!==field)exitModuleTextEdit(activeModuleTextEditor);
  activeModuleTextEditor=field;
  field.classList.add('module-text-edit-active');
  field.closest('.module')?.classList.add('is-text-editing');
  field.focus({preventScroll:true});
  if(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement){
    const end=field.value.length;
    try{field.setSelectionRange(end,end)}catch{}
  }else if(field.isContentEditable){
    const selection=getSelection();
    if(selection){
      const range=document.createRange();
      range.selectNodeContents(field);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
}

function prepareModuleTextEditors(m){
  const selector=TEXT_ENTRY_SELECTOR;
  m.querySelectorAll(selector).forEach(field=>field.classList.add('module-text-edit-target'));
  const observer=new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes){
        if(!(node instanceof Element))continue;
        if(node.matches?.(selector))node.classList.add('module-text-edit-target');
        node.querySelectorAll?.(selector).forEach(field=>field.classList.add('module-text-edit-target'));
      }
    }
  });
  observer.observe(m,{childList:true,subtree:true});
  const previousCleanup=m._cleanup;
  m._cleanup=()=>{observer.disconnect();if(activeModuleTextEditor&&m.contains(activeModuleTextEditor))exitModuleTextEdit(activeModuleTextEditor);previousCleanup?.()};
}

function isInteractiveModuleTarget(target,m){
  if(!(target instanceof Element)||!m)return false;
  if(target.closest('[data-preserve-text-edit="true"]'))return true;
  if(target.closest('.module-drag-handle'))return false;
  if(target.closest('.magneticletters-module .lit-surface,.sentencebuilder-module .lit-surface,.geo-town,.circuitbuilder-module .sci-surface,.magnetlab-module .sci-surface,.geoboard-module .math-scene,.rekenrek-module .math-scene'))return true;
  if(m.dataset.type==='timer'&&target.closest('.timer-stage'))return false;
  if(m.dataset.type==='interactive'&&target.closest('.hourglass-stage,.candle-stage,.timer-story-stage'))return false;
  const textField=findModuleTextEditTarget(target,m);
  if(textField)return isImmediateModuleInput(textField)||textField.classList.contains('module-text-edit-active');
  if(target.closest('button,summary,input,select,textarea,[contenteditable],[draggable="true"],iframe,audio,video,canvas,a,label,[role="button"],[role="slider"],[role="textbox"],[data-resize],[data-sticker-resize],.resize-handle,.sticker-rotate-handle,.module-delete,.module-fullscreen,.module-pin,.ruler-handle'))return true;
  for(let el=target;el&&el!==m;el=el.parentElement){
    const cursor=getComputedStyle(el).cursor||'';
    if(cursor==='pointer'||cursor==='text'||cursor==='crosshair'||cursor==='not-allowed'||cursor.includes('resize'))return true;
  }
  return false;
}

function isFloatingTileSkinDragSurface(target,m){
  if(!(target instanceof Element)||!m||!FLOATING_TILE_SKIN_IDS.has(m.dataset.tileSkin))return false;
  if(target.closest('summary,input,select,textarea,[contenteditable],[draggable="true"],iframe,audio,video,canvas,a,label,[role="slider"],[role="textbox"],[data-resize],[data-sticker-resize],.resize-handle,.sticker-rotate-handle,.module-delete,.module-fullscreen,.module-pin,.ruler-handle'))return false;
  const action=target.closest('button,[role="button"]');
  return !action||(m.dataset.tileSkin==='stoplight-freestanding'&&action.classList.contains('stoplight-stage'));
}

function tileOptionImportantElements(m){
  return[...m.querySelectorAll(':scope>[data-yield-to-tile-options="true"]')].filter(el=>{
    const style=getComputedStyle(el);
    if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)return false;
    const rect=el.getBoundingClientRect();
    return rect.width>2&&rect.height>2;
  });
}

function rectsOverlap(a,b,pad=4){return a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad}

function clearTileOptionObstructionShift(m){
  m?.querySelectorAll('.is-shifted-for-tile-options').forEach(el=>{
    el.classList.remove('is-shifted-for-tile-options');
    el.style.removeProperty('--tile-option-shift-x');
    el.style.removeProperty('--tile-option-shift-y');
  });
}

function tileOptionsAreVisible(m){
  return Boolean(
    (document.body?.classList.contains('tile-options-always-visible')&&m?.matches(':hover'))||
    m?.classList.contains('is-tile-options-hotzone')||
    m?.querySelector(':scope>.module-delete:focus-visible,:scope>.module-fullscreen:focus-visible,:scope>.module-pin:focus-visible')
  );
}

function shiftTileControlsAwayFromOptions(m){
  const optionsActive=Boolean(m?.isConnected&&tileOptionsAreVisible(m));
  m?.classList.toggle('is-tile-options-active',optionsActive);
  clearTileOptionObstructionShift(m);
  if(!optionsActive||document.fullscreenElement===m)return;

  const options=[
    m.querySelector(':scope>.module-delete'),
    m.querySelector(':scope>.module-fullscreen'),
    m.querySelector(':scope>.module-pin')
  ].filter(Boolean);
  if(options.length<3)return;

  const optionRects=options.map(button=>button.getBoundingClientRect());
  const cluster={
    left:Math.min(...optionRects.map(rect=>rect.left))-5,
    top:Math.min(...optionRects.map(rect=>rect.top))-5,
    right:Math.max(...optionRects.map(rect=>rect.right))+5,
    bottom:Math.max(...optionRects.map(rect=>rect.bottom))+5
  };
  const candidates=tileOptionImportantElements(m);
  const overlapping=candidates.filter(el=>rectsOverlap(el.getBoundingClientRect(),cluster,2));
  if(!overlapping.length)return;

  const moduleRect=m.getBoundingClientRect();
  const gap=7;
  const rects=overlapping.map(el=>el.getBoundingClientRect());
  const groupLeft=Math.min(...rects.map(rect=>rect.left));
  const groupRight=Math.max(...rects.map(rect=>rect.right));
  const groupTop=Math.min(...rects.map(rect=>rect.top));
  const groupBottom=Math.max(...rects.map(rect=>rect.bottom));

  // First choice: move the tile's own controls left as a group, preserving their spacing.
  let dx=cluster.left-gap-groupRight;
  let dy=0;
  if(groupLeft+dx<moduleRect.left+5){
    // Very wide controls that cannot fit to the left move below the fixed corner cluster instead.
    dx=0;
    dy=cluster.bottom+gap-groupTop;
    if(groupBottom+dy>moduleRect.bottom-5){
      // Last-resort clamp: keep the corner cluster fixed and move the controls as far left as possible.
      dy=0;
      dx=(moduleRect.left+5)-groupLeft;
    }
  }

  for(const el of overlapping){
    el.classList.add('is-shifted-for-tile-options');
    el.style.setProperty('--tile-option-shift-x',`${dx}px`);
    el.style.setProperty('--tile-option-shift-y',`${dy}px`);
  }
}

function layoutTileOptionControls(m){
  if(!m?.isConnected)return;
  const del=m.querySelector(':scope>.module-delete'),pin=m.querySelector(':scope>.module-pin');
  if(!del||!pin)return;

  if(window.ClassConnectPolicy?.student){clearTileOptionObstructionShift(m);return;}

  // The universal corner cluster is always authoritative. Other tile controls move around it.
  if(document.fullscreenElement===m){
    m.style.setProperty('--tile-fullscreen-right','48px');
    m.style.setProperty('--tile-fullscreen-top','12px');
    m.style.setProperty('--tile-pin-right','12px');
    m.style.setProperty('--tile-pin-top','48px');
    clearTileOptionObstructionShift(m);
    return;
  }

  const delStyle=getComputedStyle(del);
  const delRight=parseFloat(delStyle.right)||0;
  const delTop=parseFloat(delStyle.top)||0;
  const delWidth=del.offsetWidth||28;
  const delHeight=del.offsetHeight||28;
  const gap=6;

  m.style.setProperty('--tile-fullscreen-right',`${delRight+delWidth+gap}px`);
  m.style.setProperty('--tile-fullscreen-top',`${delTop}px`);
  m.style.setProperty('--tile-pin-right',`${delRight}px`);
  m.style.setProperty('--tile-pin-top',`${delTop+delHeight+gap}px`);

  requestAnimationFrame(()=>shiftTileControlsAwayFromOptions(m));
}

function isTileLocked(m){return m?.dataset.tileLocked==='true'}

function syncTileLockControl(m){
  const locked=isTileLocked(m);
  m.querySelector(':scope>.module-pin')?.setAttribute('aria-pressed',String(locked||isTilePinned(m)));
  const button=m.querySelector('.module-lock-action');
  if(button){button.setAttribute('aria-pressed',String(locked));button.querySelector('span').textContent=locked?'Unlock':'Lock';}
}

function setTileLocked(m,locked){
  if(locked){clearSnapGroupMember(m);m.dataset.tileLocked='true';}
  else delete m.dataset.tileLocked;
  syncTileLockControl(m);
  notifyBoardChanged('tile-lock');
}

function ensureTilePinControl(m){
  let button=m.querySelector(':scope>.module-pin');
  if(button){syncTilePinControl(m);syncTileLockControl(m);return button;}
  const del=m.querySelector(':scope>.module-delete');if(!del)return null;
  button=document.createElement('button');button.className='module-pin';button.type='button';
  button.setAttribute('aria-label','Pin and Lock');button.setAttribute('aria-expanded','false');button.title='Pin and Lock';
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 7 0-1 4 2 2v2H2V9l2-2-1-4ZM6.5 11v6"/><rect x="12" y="12" width="10" height="9" rx="2"/><path d="M14 12V9a3 3 0 0 1 6 0v3M17 16v2"/></svg>';
  const drawer=document.createElement('div');drawer.className='module-position-drawer';drawer.hidden=true;
  drawer.setAttribute('role','group');drawer.setAttribute('aria-label','Tile Position');
  drawer.innerHTML=`<button type="button" class="module-pin-action" aria-pressed="false">${TILE_PIN_OFF_ICON}<span>Pin</span></button><button type="button" class="module-lock-action" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg><span>Lock</span></button>`;
  del.after(button,drawer);
  let controller;
  const close=()=>{drawer.hidden=true;button.setAttribute('aria-expanded','false');controller?.abort();};
  button.addEventListener('pointerdown',event=>event.stopPropagation());
  drawer.addEventListener('pointerdown',event=>event.stopPropagation());
  button.addEventListener('click',event=>{
    event.stopPropagation();if(!drawer.hidden){close();return;}
    drawer.hidden=false;button.setAttribute('aria-expanded','true');
    drawer.style.top=`${button.offsetTop+button.offsetHeight+7}px`;
    drawer.style.right=`${Math.max(8,m.clientWidth-button.offsetLeft-button.offsetWidth)}px`;
    controller=new AbortController();
    document.addEventListener('pointerdown',e=>{if(!drawer.contains(e.target)&&!button.contains(e.target))close();},{capture:true,signal:controller.signal});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();button.focus();}},{signal:controller.signal});
  });
  drawer.querySelector('.module-pin-action').addEventListener('click',()=>{setTilePinned(m,!isTilePinned(m));close();});
  drawer.querySelector('.module-lock-action').addEventListener('click',()=>{setTileLocked(m,!isTileLocked(m));close();});
  syncTilePinControl(m);syncTileLockControl(m);return button;
}

function syncTileFullscreenControls(){
  const active=document.fullscreenElement?.classList?.contains('module')?document.fullscreenElement:null;
  document.querySelectorAll('.module').forEach(module=>{
    const button=module.querySelector(':scope>.module-fullscreen');
    const isActive=module===active;
    module.classList.toggle('is-tile-fullscreen',isActive);
    if(!button)return;
    button.setAttribute('aria-pressed',String(isActive));
    button.setAttribute('aria-label',isActive?'Exit tile fullscreen':'View tile fullscreen');
    button.title=isActive?'Exit fullscreen':'Fullscreen';
    if(!isActive&&isTilePinned(module))syncPinnedTileToCamera(module);
    layoutTileOptionControls(module);
  });
}

function rememberTileFullscreenGeometry(m){
  if(!m?.isConnected||m._tileFullscreenGeometry)return;
  m._tileFullscreenTransform=captureModuleTransform(m);
  m._tileFullscreenGeometry={
    left:m.style.left,
    top:m.style.top,
    width:m.style.width,
    height:m.style.height
  };
}

function restoreTileFullscreenGeometry(m){
  const state=m?._tileFullscreenGeometry;
  if(!state||document.fullscreenElement===m)return;
  const apply=()=>{if(!m.isConnected||document.fullscreenElement===m||m._tileFullscreenGeometry!==state)return false;Object.assign(m.style,state);return true};
  apply();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!apply())return;delete m._tileFullscreenGeometry;delete m._tileFullscreenTransform;if(isTilePinned(m))syncPinnedTileToCamera(m);m._syncTransientResize?.();m._afterModuleResize?.()}));
}

function ensureTileFullscreenControl(m){
  let button=m.querySelector(':scope>.module-fullscreen');
  if(['magnifier','draw'].includes(m.dataset.type)){button?.remove();return null;}
  if(button)return button;
  const del=m.querySelector(':scope>.module-delete');
  if(!del)return null;
  button=document.createElement('button');
  button.className='module-fullscreen';
  button.type='button';
  button.setAttribute('aria-label','View tile fullscreen');
  button.setAttribute('aria-pressed','false');
  button.title='Fullscreen';
  button.innerHTML=`${TILE_FULLSCREEN_ENTER_ICON}${TILE_FULLSCREEN_EXIT_ICON}`;
  del.before(button);
  button.addEventListener('pointerdown',event=>{event.stopPropagation()});
  button.addEventListener('click',async event=>{
    event.preventDefault();
    event.stopPropagation();
    try{
      if(document.fullscreenElement===m){
        await document.exitFullscreen();
      }else{
        rememberTileFullscreenGeometry(m);
        try{await m.requestFullscreen({navigationUI:'hide'})}catch(error){restoreTileFullscreenGeometry(m);throw error}
      }
    }catch{}
  });
  return button;
}

function setupCommon(m){
  m._defaultTileSize={width:m.offsetWidth,height:m.offsetHeight};
  if(m.dataset.type!=='sticker'){
  const resetScale=document.createElement('button');
  resetScale.type='button';resetScale.className='tile-reset-scale';
  resetScale.title='Reset Scale';resetScale.setAttribute('aria-label','Reset Scale');
  resetScale.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M4 4l5 5M20 15v5h-5m5 0-5-5M14 4h6v6M4 14v6h6"/></svg>';
  resetScale.addEventListener('click',event=>{
    event.stopPropagation();
    window.TeacherTilesEditHistory?.flush();
    const before=captureModuleTransform(m),size=m._defaultTileSize;
    clearSnapGroupMember(m);
    m.style.width=size.width+'px';m.style.height=size.height+'px';setTileUniformScale(m,1);
    m._syncTransientResize?.();m._afterModuleResize?.();
    if(m.dataset.type==='sticker')updateStickerVisualSize(m);
    if(isTilePinned(m))capturePinnedTileScreenAnchor(m);
    recordTransformHistory([m],new Map([[m,before]]));notifyBoardChanged('reset-scale');
  });
  m.appendChild(resetScale);
  }
  disableModuleSpellcheck(m);
  prepareModuleTextEditors(m);
  if(m.dataset.type!=='sticker'){
    ensureTileFullscreenControl(m);
    ensureTilePinControl(m);
    window.TeacherTilesTabs?.setup(m);
  }
  layoutTileOptionControls(m);
  let optionFrame=0;
  const scheduleOptions=()=>{
    if(!optionFrame)optionFrame=requestAnimationFrame(()=>{
      optionFrame=0;
      if(m.isConnected)layoutTileOptionControls(m);
    });
  };
  const optionResizeObserver=new ResizeObserver(scheduleOptions);
  optionResizeObserver.observe(m);
  m.addEventListener('focusin',scheduleOptions);
  m.addEventListener('focusout',scheduleOptions);
  const priorOptionCleanup=m._cleanup;m._cleanup=()=>{cancelAnimationFrame(optionFrame);optionResizeObserver.disconnect();clearTileOptionObstructionShift(m);m.classList.remove('is-tile-options-active');priorOptionCleanup?.()};
  const updateDeleteHotzone=e=>{
    const rect=m.getBoundingClientRect();
    const proximityX=Math.max(88,Math.min(126,rect.width*.4));
    const proximityY=Math.max(90,Math.min(124,rect.height*.38));
    m.classList.toggle('is-tab-options-hotzone',e.clientX>=rect.left&&e.clientX<=rect.left+proximityX&&e.clientY>=rect.top&&e.clientY<=rect.top+proximityY);
    const nearCorner=e.clientX>=rect.right-proximityX&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.top+proximityY;
    if(nearCorner&&!m.classList.contains('is-tile-options-hotzone'))layoutTileOptionControls(m);
    const nearOption=[m.querySelector(':scope>.module-delete'),m.querySelector(':scope>.module-fullscreen'),m.querySelector(':scope>.module-pin')].filter(Boolean).some(button=>{
      const r=button.getBoundingClientRect(),pad=12;
      return e.clientX>=r.left-pad&&e.clientX<=r.right+pad&&e.clientY>=r.top-pad&&e.clientY<=r.bottom+pad;
    });
    const nearYieldingControl=[...m.querySelectorAll(':scope>[data-yield-to-tile-options="true"]')].some(control=>{
      const style=getComputedStyle(control);
      if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)return false;
      const r=control.getBoundingClientRect(),pad=14;
      return e.clientX>=r.left-pad&&e.clientX<=r.right+pad&&e.clientY>=r.top-pad&&e.clientY<=r.bottom+pad;
    });

    const interactionHold=Number(m.dataset.tileOptionsHoldUntil||0)>performance.now();
    const inside=nearCorner||nearOption||nearYieldingControl||interactionHold;
    const changed=m.classList.contains('is-tile-options-hotzone')!==inside;
    m.classList.toggle('is-delete-hotzone',inside);
    m.classList.toggle('is-tile-options-hotzone',inside);
    if(changed)requestAnimationFrame(()=>shiftTileControlsAwayFromOptions(m));
  };
  m.addEventListener('pointerenter',event=>{
    layoutTileOptionControls(m);
    updateDeleteHotzone(event);
  },{capture:true,passive:true});
  m.addEventListener('pointermove',updateDeleteHotzone,{capture:true,passive:true});
  m.addEventListener('pointerdown',event=>{
    const target=event.target instanceof Element?event.target.closest('[data-yield-to-tile-options="true"]'):null;
    if(!target||!m.contains(target))return;
    m.dataset.tileOptionsHoldUntil=String(performance.now()+900);
    m.classList.add('is-delete-hotzone','is-tile-options-hotzone');
    shiftTileControlsAwayFromOptions(m);
  },true);
  m.addEventListener('pointerleave',()=>{
    delete m.dataset.tileOptionsHoldUntil;
    m.classList.remove('is-delete-hotzone','is-tile-options-hotzone','is-tab-options-hotzone');
    requestAnimationFrame(()=>shiftTileControlsAwayFromOptions(m));
  });
  let grabCursorTarget=null;
  const clearGrabCursor=()=>{grabCursorTarget?.classList.remove('module-grab-cursor');grabCursorTarget=null};
  m.addEventListener('pointerover',e=>{
    const target=e.target instanceof Element?e.target:null;
    if(!target||findModuleTextEditTarget(target,m)||isInteractiveModuleTarget(target,m)){clearGrabCursor();return}
    if(grabCursorTarget!==target){clearGrabCursor();target.classList.add('module-grab-cursor');grabCursorTarget=target}
  });
  m.addEventListener('pointerleave',clearGrabCursor);
  m.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const field=findModuleTextEditTarget(e.target,m);
    if(!field)return;
    if(isImmediateModuleInput(field)){
      e.stopPropagation();
      enterModuleTextEdit(field);
      return;
    }
    if(field.classList.contains('module-text-edit-active'))return;
    const previous=moduleTextClickState.get(field);
    const now=performance.now();
    const isDouble=previous&&now-previous.time<=420&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<=8;
    moduleTextClickState.set(field,{time:now,x:e.clientX,y:e.clientY});
    if(isDouble){
      e.preventDefault();
      e.stopPropagation();
      moduleTextClickState.delete(field);
      enterModuleTextEdit(field);
    }
  },true);
  m.addEventListener('pointerdown',e=>{bringToFront(m);const interactive=isInteractiveModuleTarget(e.target,m);if(!e.shiftKey&&!interactive&&!selectedModules.has(m))clearSelection()});
  m.querySelector('.module-delete').addEventListener('click',e=>{e.stopPropagation();playUiSfx('click');deleteModules(selectedModules.has(m)?[...selectedModules]:[m])});
  setupDrag(m);
  if(m.dataset.type!=='sticker')setupResize(m)
}

// Trace just the outside of the two tiles, including steps where their edges differ.
// Swapping x and y lets the same outline handle both directions.
function drawSnapPreview(landing,m,snap){
  const unit=1/boardCamera.scale,pad=6*unit,view=visibleBoardBounds();
  const target=snap.targetX||snap.targetY;
  const vertical=snap.top!==null;
  function bounds(tile,x=tile.offsetLeft,y=tile.offsetTop){
    const right=x+tileDisplayWidth(tile),bottom=y+tileDisplayHeight(tile);
    return vertical?[y,x,bottom,right]:[x,y,right,bottom];
  }
  const moving=bounds(m,snap.left??m.offsetLeft,snap.top??m.offsetTop);
  let a=moving,b=target?bounds(target):moving;
  if(a[0]>b[0])[a,b]=[b,a];
  const left=a[0]-pad,right=b[2]+pad,join=a[2];
  const t1=a[1]-pad,t2=b[1]-pad,b1=a[3]+pad,b2=b[3]+pad;
  const points=[[left,t1]];
  if(t1!==t2)points.push([join,t1],[join,t2]);
  points.push([right,t2],[right,b2]);
  if(b1!==b2)points.push([join,b2],[join,b1]);
  points.push([left,b1]);
  if(vertical)points.forEach(point=>point.reverse());

  const path=landing.querySelector('path');
  const corners=points.map(([x,y],i)=>{
    const near=([tx,ty])=>{
      const fraction=Math.min(.5,22*unit/Math.hypot(tx-x,ty-y));
      return [x+(tx-x)*fraction,y+(ty-y)*fraction];
    };
    return {start:near(points.at(i-1)),end:near(points[(i+1)%points.length]),point:[x,y]};
  });
  path.setAttribute('d',corners.map(({start,end,point},i)=>
    (i?'L':'M')+start+'Q'+point+' '+end).join('')+'Z');
  const top=vertical?left:Math.min(t1,t2),bottom=vertical?right:Math.max(b1,b2);
  const center=vertical?(snap.yStart+snap.yLength/2):target?join:(moving[0]+moving[2])/2;
  const hintY=top-view.top>=36*unit?top-20*unit:
    view.bottom-bottom>=36*unit?bottom+20*unit:view.top+23*unit;
  Object.assign(landing.querySelector('span').style,{
    left:clamp(center,view.left+58*unit,view.right-58*unit)+'px',top:hintY+'px'
  });
  landing.classList.add('is-visible');
}

function setupDrag(m){
  const h=m,guideX=workspace.querySelector('.snap-guide-x'),guideY=workspace.querySelector('.snap-guide-y');
  const pulse=mods=>{const unique=[...new Set(mods.filter(Boolean))];for(const el of unique){el.classList.remove('snap-pop');void el.offsetWidth;el.classList.add('snap-pop');setTimeout(()=>el.classList.remove('snap-pop'),240)}};
  let landing=workspace.querySelector('.snap-landing');
  if(!landing){landing=document.createElement('div');landing.className='snap-landing';landing.setAttribute('aria-hidden','true');
    landing.innerHTML='<svg><path/></svg><span>Shift to Skip</span>';
    workspace.appendChild(landing)}
  const clearPreview=()=>{landing.classList.remove('is-visible');guideX.classList.remove('is-visible');guideY.classList.remove('is-visible');workspace.querySelectorAll('.module.is-snap-target').forEach(x=>x.classList.remove('is-snap-target'))};
  const findSnap=(left,top)=>{
    const SNAP=6/boardCamera.scale,EDGE_SNAP=4/boardCamera.scale;
    const w=tileDisplayWidth(m),hh=tileDisplayHeight(m),right=left+w,bottom=top+hh;
    let sx=null,sy=null,bestX=SNAP,bestY=SNAP,targetX=null,targetY=null,seamX=0,seamY=0,xStart=0,xLength=0,yStart=0,yLength=0;
    for(const o of workspace.querySelectorAll('.module')){
      if(o===m||o._planLocked||isTileLocked(o)||selectedModules.has(o)||o.dataset.type==='sticker')continue;
      const ol=o.offsetLeft,ot=o.offsetTop,ow=tileDisplayWidth(o),oh=tileDisplayHeight(o),or=ol+ow,ob=ot+oh;
      const vStart=Math.max(top,ot),vEnd=Math.min(bottom,ob),vOverlap=vEnd-vStart,hStart=Math.max(left,ol),hEnd=Math.min(right,or),hOverlap=hEnd-hStart;
      if(vOverlap>28){
        const a=Math.abs(left-or),b=Math.abs(right-ol);
        if(a<bestX){bestX=a;sx=or;targetX=o;seamX=or;xStart=vStart;xLength=vOverlap}
        if(b<bestX){bestX=b;sx=ol-w;targetX=o;seamX=ol;xStart=vStart;xLength=vOverlap}
      }
      if(hOverlap>28){
        const a=Math.abs(top-ob),b=Math.abs(bottom-ot);
        if(a<bestY){bestY=a;sy=ob;targetY=o;seamY=ob;yStart=hStart;yLength=hOverlap}
        if(b<bestY){bestY=b;sy=ot-hh;targetY=o;seamY=ot;yStart=hStart;yLength=hOverlap}
      }
    }
    const view=visibleBoardBounds();
    const edgeCandidatesX=[
      {distance:Math.abs(left-view.left),value:view.left,seam:view.left},
      {distance:Math.abs(right-view.right),value:view.right-w,seam:view.right}
    ];
    for(const edge of edgeCandidatesX)if(edge.distance<=EDGE_SNAP&&edge.distance<bestX){
      bestX=edge.distance;sx=edge.value;targetX=null;seamX=edge.seam;xStart=Math.max(top,view.top);xLength=Math.max(32,Math.min(hh,view.bottom-view.top));
    }
    const edgeCandidatesY=[
      {distance:Math.abs(top-view.top),value:view.top,seam:view.top},
      {distance:Math.abs(bottom-view.bottom),value:view.bottom-hh,seam:view.bottom}
    ];
    for(const edge of edgeCandidatesY)if(edge.distance<=EDGE_SNAP&&edge.distance<bestY){
      bestY=edge.distance;sy=edge.value;targetY=null;seamY=edge.seam;yStart=Math.max(left,view.left);yLength=Math.max(32,Math.min(w,view.right-view.left));
    }
    // Commit to one seam: never pull a tile into two unrelated groups at once.
    if(sx!==null&&sy!==null){
      if(bestX<=bestY){sy=null;targetY=null}else{sx=null;targetX=null}
    }
    return{left:sx,top:sy,targetX,targetY,seamX,seamY,xStart,xLength,yStart,yLength};
  };
  h.addEventListener('pointerdown',e=>{
    // Dragging the shield must not also trigger the tile's own pointer handler.
    if(m._planLocked)e.stopImmediatePropagation();
    const floatingDragSurface=isFloatingTileSkinDragSurface(e.target,m);
    if((isTileLocked(m)&&!m._planLocked)||e.button!==0||(isInteractiveModuleTarget(e.target,m)&&!floatingDragSurface))return;
    const clickableStoplightSurface=floatingDragSurface&&e.target instanceof Element&&Boolean(e.target.closest('.stoplight-stage'));
    if(!clickableStoplightSurface)e.preventDefault();
    m.classList.add('is-dragging');
    document.body.classList.add('is-module-dragging');
    bringToFront(m);
    const pinnedDrag=isTilePinned(m);
    if(pinnedDrag){clearSelection();selectedModules.add(m);m.classList.add('is-selected')}
    else if(!selectedModules.has(m)){if(!e.shiftKey)clearSelection();selectModule(m)}
    const selected=pinnedDrag?[m]:[...selectedModules];
    const connectedToAnchor=snapGroupMembers(m);
    const expanded=new Set();
    for(const selectedModule of selected){
      expanded.add(selectedModule);
      for(const member of snapGroupMembers(selectedModule))expanded.add(member);
    }
    let group=[...expanded].filter(module=>module._planLocked||!isTileLocked(module));
    let multi=group.length>1;
    let tugCandidate=selected.length===1&&selected[0]===m&&connectedToAnchor.length>1;
    let tugArmed=false;
    let tugged=false;
    let tugBreakDx=0,tugBreakDy=0,tugBreakVisualDx=0,tugBreakVisualDy=0;
    const dragStartGroup=[...group];
    const origins=new Map(group.map(g=>[g,captureModuleTransform(g)]));
    let dragCaptured=false;
    if(!clickableStoplightSurface){h.setPointerCapture(e.pointerId);dragCaptured=true}
    const sx=e.clientX,sy=e.clientY;
    const tugHoldTimer=tugCandidate?setTimeout(()=>{tugArmed=true;m.classList.add('is-tug-armed')},520):null;
    let pending=null,pendingTab=null,overTrash=false,dragMoved=false;
    let snappingDisabled=false;
    const trashHit=ev=>{if(!trashZone)return false;const b=trashZone.getBoundingClientRect();return ev.clientX>=b.left&&ev.clientX<=b.right&&ev.clientY>=b.top&&ev.clientY<=b.bottom};
    const setTrash=(visible,armed=false)=>{trashZone?.classList.toggle('is-visible',visible);trashZone?.classList.toggle('is-armed',visible&&armed);for(const g of dragStartGroup)g.classList.toggle('is-over-trash',visible&&armed)};
    const setSnappingDisabled=(disabled,ending=false)=>{
      snappingDisabled=!ending&&Boolean(disabled||appPreferences.disableTileSnapping);
      if(snappingDisabled){
        boardZoomPrecision=false;
        zoomIndicator?.classList.remove('is-precise','is-visible');
      }
      if(snapDisabledIndicator){
        snapDisabledIndicator.hidden=!snappingDisabled;
        snapDisabledIndicator.classList.toggle('is-visible',snappingDisabled);
      }
      if(snappingDisabled){pending=null;pendingTab=null;clearPreview();workspace.querySelectorAll('.is-tab-drop-target').forEach(el=>el.classList.remove('is-tab-drop-target'))}
    };
    const keyDown=event=>{if(event.key==='Shift')setSnappingDisabled(true)};
    const keyUp=event=>{if(event.key==='Shift')setSnappingDisabled(false)};
    const windowBlur=()=>setSnappingDisabled(false);
    setTrash(true,false);
    window.addEventListener('keydown',keyDown);
    window.addEventListener('keyup',keyUp);
    window.addEventListener('blur',windowBlur);
    setSnappingDisabled(e.shiftKey);
    const move=ev=>{
      setSnappingDisabled(ev.shiftKey);
      const dx=(ev.clientX-sx)/boardCamera.scale,dy=(ev.clientY-sy)/boardCamera.scale;
      const distance=Math.hypot(ev.clientX-sx,ev.clientY-sy);
      if(distance>=4){
        dragMoved=true;
        if(!dragCaptured){try{h.setPointerCapture(e.pointerId);dragCaptured=true}catch{}}
      }
      if(tugCandidate&&!tugArmed&&distance>8){clearTimeout(tugHoldTimer);tugCandidate=false}
      if(tugArmed&&!tugged&&distance>=36){
        tugBreakDx=dx;tugBreakDy=dy;
        tugBreakVisualDx=dx*.2;tugBreakVisualDy=dy*.2;
        for(const member of group)if(member!==m)applyModuleTransform(member,origins.get(member));
        clearSnapGroupMember(m);
        group=[m];multi=false;tugCandidate=false;tugged=true;
        tugArmed=false;m.classList.remove('is-tug-armed');
        bringToFront(m);
      }
      for(const g of group){
        const o=origins.get(g);
        let moveX=dx,moveY=dy;
        if(tugArmed&&!tugged&&g===m){moveX=dx*.2;moveY=dy*.2}
        else if(tugged&&g===m){moveX=tugBreakVisualDx+(dx-tugBreakDx);moveY=tugBreakVisualDy+(dy-tugBreakDy)}
        g.style.left=`${clamp(o.left+moveX,0,BOARD_WIDTH-tileDisplayWidth(g))}px`;
        g.style.top=`${clamp(o.top+moveY,0,BOARD_HEIGHT-tileDisplayHeight(g))}px`;
      }
      clearPreview();
      overTrash=trashHit(ev);
      setTrash(true,overTrash);
      if(m._planLocked||overTrash||multi||snappingDisabled||!dragMoved||pinnedDrag){pending=null;pendingTab=null;workspace.querySelectorAll('.is-tab-drop-target').forEach(el=>el.classList.remove('is-tab-drop-target'));return}
      pendingTab=window.TeacherTilesTabs?.dropTarget(m,ev.clientX,ev.clientY)||null;
      if(pendingTab){pending=null;return;}
      pending=findSnap(m.offsetLeft,m.offsetTop);
      workspace.style.setProperty('--snap-unit',`${1/boardCamera.scale}px`);
      if(pending.left!==null||pending.top!==null){
        drawSnapPreview(landing,m,pending);
      }
      if(pending.targetX)pending.targetX.classList.add('is-snap-target');
      if(pending.targetY)pending.targetY.classList.add('is-snap-target');
      if(pending.left!==null){
        const len=pending.xLength,st=pending.xStart+(pending.xLength-len)/2;
        Object.assign(guideX.style,{left:`${pending.seamX}px`,top:`${st}px`,height:`${len}px`});guideX.classList.toggle('is-linked',!!pending.targetX);guideX.classList.add('is-visible')
      }
      if(pending.top!==null){
        const len=pending.yLength,st=pending.yStart+(pending.yLength-len)/2;
        Object.assign(guideY.style,{top:`${pending.seamY}px`,left:`${st}px`,width:`${len}px`});guideY.classList.toggle('is-linked',!!pending.targetY);guideY.classList.add('is-visible')
      }
    };
    const dragEventTarget=clickableStoplightSurface?window:h;
    const cleanup=()=>{workspace.querySelectorAll('.is-tab-drop-target').forEach(el=>el.classList.remove('is-tab-drop-target'));clearTimeout(tugHoldTimer);m.classList.remove('is-dragging','is-tug-armed');document.body.classList.remove('is-module-dragging');setSnappingDisabled(false,true);clearPreview();setTrash(false,false);window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);window.removeEventListener('blur',windowBlur);dragEventTarget.removeEventListener('pointermove',move);dragEventTarget.removeEventListener('pointerup',end);dragEventTarget.removeEventListener('pointercancel',cancel)};
    const suppressPostDragClick=()=>{
      if(!dragMoved)return;
      const block=event=>{event.preventDefault();event.stopImmediatePropagation()};
      m.addEventListener('click',block,{capture:true,once:true});
      setTimeout(()=>m.removeEventListener('click',block,true),0);
    };
    const end=ev=>{
      setSnappingDisabled(Boolean(ev?.shiftKey));
      suppressPostDragClick();
      if(overTrash){cleanup();deleteModules(dragStartGroup.filter(module=>module.isConnected));return}
      if(tugArmed&&!tugged){for(const [module,origin] of origins)applyModuleTransform(module,origin);cleanup();return}
      let releaseTab=null;
      if(!multi&&!snappingDisabled&&dragMoved&&!pinnedDrag&&Number.isFinite(ev?.clientX)&&Number.isFinite(ev?.clientY)){
        releaseTab=window.TeacherTilesTabs?.dropTarget(m,ev.clientX,ev.clientY)||null;
      }else if(!ev&&pendingTab){
        releaseTab=pendingTab;
      }
      if(releaseTab){const target=releaseTab;cleanup();applyModuleTransform(m,origins.get(m));window.TeacherTilesTabs.merge(target,m);return;}
      let willSnap=false;
      if(!multi&&pending){
        willSnap=pending.left!==null||pending.top!==null;
        if(pending.left!==null)m.style.left=`${clamp(pending.left,0,BOARD_WIDTH-tileDisplayWidth(m))}px`;
        if(pending.top!==null)m.style.top=`${clamp(pending.top,0,BOARD_HEIGHT-tileDisplayHeight(m))}px`;
      }
      let joined=group;
      if(willSnap){
        const snapMembers=[m,...snapGroupMembers(pending.targetX||pending.targetY)].filter(Boolean);
        for(const member of snapMembers)if(!origins.has(member))origins.set(member,captureModuleTransform(member));
        joined=assignSnapGroup(snapMembers);
      }
      recordTransformHistory([...origins.keys()],origins);
      if(pinnedDrag)capturePinnedTileScreenAnchor(m);
      cleanup();
      if(willSnap)pulse(joined);
    };
    const cancel=()=>{for(const [g,origin] of origins)applyModuleTransform(g,origin);if(tugged)assignSnapGroup(connectedToAnchor);cleanup()};
    dragEventTarget.addEventListener('pointermove',move);
    dragEventTarget.addEventListener('pointerup',end);
    dragEventTarget.addEventListener('pointercancel',cancel);
  });
}

function setupResize(m){
  const tabbed=m.classList.contains('is-tabbed-tile');m.classList.remove('is-tabbed-tile');
  const cs=getComputedStyle(m);
  m._resizeMinimum={width:parseFloat(cs.minWidth)||220,height:parseFloat(cs.minHeight)||180};
  if(tabbed)m.classList.add('is-tabbed-tile');
  m.style.setProperty('min-width',m._resizeMinimum.width+'px','important');
  m.style.setProperty('min-height',m._resizeMinimum.height+'px','important');
  for(const d of (m.dataset.type==='draw'?['tl','tr','bl','br','t','r','b','l']:['t','r','b','l']))if(!m.querySelector('[data-resize="'+d+'"]')){const h=document.createElement('div');h.className='resize-handle resize-handle--'+d;h.dataset.resize=d;m.appendChild(h);}
  m.querySelectorAll('[data-resize]').forEach(h=>h.addEventListener('pointerdown',e=>{
    if(m._planLocked||isTileLocked(m)||e.button!==0)return;e.preventDefault();e.stopPropagation();
    const before=captureModuleTransform(m),d=h.dataset.resize,sx=e.clientX,sy=e.clientY,sl=m.offsetLeft,st=m.offsetTop,sw=tileDisplayWidth(m),sh=tileDisplayHeight(m);
    const minimum=m._resizeMinimum,mw=minimum.width*.85,mh=minimum.height*.85,viewportScale=moduleViewportScale(m)/tileUniformScale(m);
    clearTimeout(m._resizeLimitTimer);m.classList.remove('is-resize-threshold');
    m.querySelector(':scope > .tile-resize-limit')?.remove();
    const limitBorder=document.createElement('div');limitBorder.className='tile-resize-limit';limitBorder.setAttribute('aria-hidden','true');limitBorder.setAttribute('data-skip-board-save','');m.append(limitBorder);
    m.classList.add('is-resizing');clearSnapGroupMember(m);bringToFront(m);h.setPointerCapture(e.pointerId);
    const move=ev=>{
      const dx=(ev.clientX-sx)/viewportScale,dy=(ev.clientY-sy)/viewportScale;
      const horizontal=d.includes('l')||d.includes('r'),vertical=d.includes('t')||d.includes('b');
      const requestedW=d.includes('r')?sw+dx:d.includes('l')?sw-dx:sw;
      const requestedH=d.includes('b')?sh+dy:d.includes('t')?sh-dy:sh;
      let w=Math.max(mw,requestedW),height=Math.max(mh,requestedH);
      // Keep both axes independent, but prevent extreme strips in either direction.
      if(horizontal&&!vertical)w=clamp(w,Math.max(mw,height/3),Math.max(mw,height*3));
      else if(vertical&&!horizontal)height=clamp(height,Math.max(mh,w/3),Math.max(mh,w*3));
      else{w=Math.max(w,height/3);height=Math.max(height,w/3);}
      if(m._imageRatio){if(!horizontal)w=height*m._imageRatio;else height=w/m._imageRatio;}
      const left=d.includes('l')?sl+sw-w:sl,top=d.includes('t')?st+sh-height:st;
      Object.assign(m.style,{left:clamp(left,0,Math.max(0,BOARD_WIDTH-w))+'px',top:clamp(top,0,Math.max(0,BOARD_HEIGHT-height))+'px'});
      fitTileDisplaySize(m,w,height);
      const widthLimited=horizontal&&requestedW<sw&&(requestedW<=mw+.1||requestedW<tileDisplayWidth(m)-1);
      const heightLimited=vertical&&requestedH<sh&&(requestedH<=mh+.1||requestedH<tileDisplayHeight(m)-1);
      // Mark the opposing edge for each blocked axis, independently at corners.
      limitBorder.style.borderWidth=[heightLimited&&d.includes('b'),widthLimited&&d.includes('l'),heightLimited&&d.includes('t'),widthLimited&&d.includes('r')].map(blocked=>blocked?'3px':'0px').join(' ');
      m.classList.toggle('is-resize-threshold',widthLimited||heightLimited);
    };
    let finished=false;
    const finish=cancelled=>{
      if(finished)return;finished=true;
      if(cancelled)applyModuleTransform(m,before);
      else{m._syncTransientResize?.();m._afterModuleResize?.();recordTransformHistory([m],new Map([[m,before]]));}
      m.classList.remove('is-resizing');m._resizeLimitTimer=setTimeout(()=>{m.classList.remove('is-resize-threshold');limitBorder.remove()},250);if(isTilePinned(m))capturePinnedTileScreenAnchor(m);
      updateWorkspaceEmptyState();h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',cancel);h.removeEventListener('lostpointercapture',end);
    };
    const end=()=>finish(false),cancel=()=>finish(true);
    h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',cancel);h.addEventListener('lostpointercapture',end);
  }));
}

function updateStickerVisualSize(m){
  m.style.setProperty('--sticker-handle-radius',`${m.offsetHeight/2+26}px`);
  m.style.setProperty('--sticker-delete-x',`${m.offsetWidth/2-4}px`);
  const emoji=m.querySelector('.sticker-emoji');
  if(!emoji)return;
  const size=Math.max(38,Math.min(m.offsetWidth,m.offsetHeight)*.72);
  emoji.style.fontSize=`${size}px`;
  emoji.style.setProperty('--sticker-outline',`${Math.max(2.5,size*.052)}px`);
}

function setupStickerTransformControls(m){
  // A brief exit grace period bridges the raised X without covering resize handles.
  if(m&&!m._stickerDeleteHoverReady){
    m._stickerDeleteHoverReady=true;
    let exitTimer;
    m.addEventListener('pointerenter',()=>{clearTimeout(exitTimer);m.classList.add('is-sticker-delete-hover')});
    m.addEventListener('pointerleave',()=>{clearTimeout(exitTimer);exitTimer=setTimeout(()=>m.classList.remove('is-sticker-delete-hover'),220)});
  }

  if(!m||m.dataset.stickerTransformReady)return;
  m.dataset.stickerTransformReady='true';
  const ratio=m._stickerRatio||Math.max(.12,m.offsetWidth/Math.max(1,m.offsetHeight));
  m._stickerRatio=ratio;

  const rotate=document.createElement('button');
  rotate.type='button';
  rotate.className='sticker-rotate-handle';
  rotate.setAttribute('aria-label','Rotate sticker');
  rotate.innerHTML='<span aria-hidden="true">↻</span><b class="sticker-rotation-readout" aria-hidden="true">0°</b>';
  m.appendChild(rotate);

  for(const d of ['tl','tr','bl','br']){
    const h=document.createElement('button');
    h.type='button';
    h.className=`sticker-resize-handle sticker-resize-handle--${d}`;
    h.dataset.stickerResize=d;
    h.setAttribute('aria-label','Resize sticker');
    m.appendChild(h);
  }

  m.querySelectorAll('[data-sticker-resize]').forEach(h=>h.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();bringToFront(m);h.setPointerCapture(e.pointerId);
    const before=captureModuleTransform(m),d=h.dataset.stickerResize,sx=e.clientX,sy=e.clientY,sl=m.offsetLeft,st=m.offsetTop,sw=m.offsetWidth,sh=m.offsetHeight;
    const right=sl+sw,bottom=st+sh;
    const angle=(Number(m.dataset.stickerRotation)||0)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
    const signX=d.includes('r')?1:-1,signY=d.includes('b')?1:-1;
    const anchorX=sl+sw/2-cos*signX*sw/2+sin*signY*sh/2;
    const anchorY=st+sh/2-sin*signX*sw/2-cos*signY*sh/2;
    const minW=Math.max(52,52*ratio);
    const maxW=Math.max(minW,Math.min(d.includes('r')?BOARD_WIDTH-sl:right,(d.includes('b')?BOARD_HEIGHT-st:bottom)*ratio));
    m.classList.add('is-sticker-resizing');
    const move=ev=>{
      const screenDx=(ev.clientX-sx)/boardCamera.scale,screenDy=(ev.clientY-sy)/boardCamera.scale;
      const dx=cos*screenDx+sin*screenDy,dy=-sin*screenDx+cos*screenDy;
      const fromX=d.includes('r')?sw+dx:sw-dx;
      const fromY=(d.includes('b')?sh+dy:sh-dy)*ratio;
      let w=Math.abs(fromX-sw)>=Math.abs(fromY-sw)?fromX:fromY;
      w=clamp(w,minW,maxW);
      const hh=w/ratio;
      const l=anchorX+cos*signX*w/2-sin*signY*hh/2-w/2;
      const t=anchorY+sin*signX*w/2+cos*signY*hh/2-hh/2;
      Object.assign(m.style,{left:`${l}px`,top:`${t}px`,width:`${w}px`,height:`${hh}px`});
      updateStickerVisualSize(m);
    };
    const end=()=>{
      m.classList.remove('is-sticker-resizing');
      recordTransformHistory([m],new Map([[m,before]]));
      updateWorkspaceEmptyState();
      h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);
    };
    h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
  }));

  rotate.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();bringToFront(m);rotate.setPointerCapture(e.pointerId);
    const rect=m.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const angleOf=ev=>Math.atan2(ev.clientY-cy,ev.clientX-cx)*180/Math.PI;
    let lastAngle=angleOf(e),accumulated=0;
    const before=captureModuleTransform(m),startRotation=parseFloat(m.dataset.stickerRotation)||0;
    const readout=rotate.querySelector('.sticker-rotation-readout');
    m.classList.add('is-sticker-rotating');
    const move=ev=>{
      const angle=angleOf(ev);
      let delta=angle-lastAngle;
      if(delta>180)delta-=360;
      if(delta<-180)delta+=360;
      accumulated+=delta;
      lastAngle=angle;
      let next=startRotation+accumulated;
      if(ev.shiftKey)next=Math.round(next/15)*15;
      m.dataset.stickerRotation=String(next);
      m.style.setProperty('--sticker-rotation',`${next}deg`);
      if(readout)readout.textContent=`${Math.round(((next%360)+360)%360)}°`;
    };
    const end=()=>{
      m.classList.remove('is-sticker-rotating');
      recordTransformHistory([m],new Map([[m,before]]));
      rotate.removeEventListener('pointermove',move);rotate.removeEventListener('pointerup',end);rotate.removeEventListener('pointercancel',end);
    };
    rotate.addEventListener('pointermove',move);rotate.addEventListener('pointerup',end);rotate.addEventListener('pointercancel',end);
  });

  updateStickerVisualSize(m);
}

;
// Ambiguous 12-hour times choose the next AM or PM occurrence in local time.
function timerUntilTarget(value,now=new Date()){
  const match=/^(\d{1,2})(?::(\d{2}))?\s*([ap]\.?m\.?)?$/i.exec(String(value||'').trim());
  if(!match)return null;
  const hours=Number(match[1]),minutes=Number(match[2]||0),period=match[3]?.[0].toLowerCase();
  if(minutes>59||hours>23||(period&&(hours<1||hours>12)))return null;
  const candidates=period?[hours%12+(period==='p'?12:0)]:hours>=1&&hours<=12?[hours%12,hours%12+12]:[hours];
  const targets=candidates.map(hour=>{
    const target=new Date(now);
    target.setHours(hour,minutes,0,0);
    if(target<=now)target.setDate(target.getDate()+1);
    return target;
  });
  return new Date(Math.min(...targets.map(target=>target.getTime())));
}

function launchConfetti(m){
  if(!m)return;
  let layer=m.querySelector('.confetti-layer');
  if(!layer){layer=document.createElement('div');layer.className='confetti-layer';layer.setAttribute('aria-hidden','true');m.append(layer);}
  window.TeacherTilesTileEffects.launch(layer);
}

function celebrateGameWin(tile){
  if(!tile.isConnected)return;
  // Launch first so random effects and sounds use the same selection for this tile.
  launchConfetti(tile);
  playUiSfx('tile-effect',1,tile);
  playUiSfx('confetti-celebration',1,tile);
}

function timerSyncType(m){return m.classList.contains('interactive-module')?'interactive':'visual'}

function timerSyncPeers(m){if(m.dataset.presentationEmbedded==='true')return [m];return [...workspace.querySelectorAll(timerSyncType(m)==='interactive'?'.interactive-module':'.timer-module')].filter(tile=>typeof tile._boardTimerGetState==='function')}

function celebrateTimerFinish(m){
  if(!m.isConnected)return;
  launchConfetti(m);
  if(m.dataset.timerSync==='true'){
    const key=timerSyncType(m),end=m._boardTimerGetState?.().endAt;
    if(end&&timerSyncSoundEnds.get(key)===end)return;
    if(end)timerSyncSoundEnds.set(key,end);
  }
  playUiSfx('tile-effect',1,m);
  playUiSfx('confetti-celebration',1,m);
}

function bindTimerControls(m,onRender,{onFinish}={}){
  const remain=m.querySelector('.timer-remaining, .hourglass-countdown, .candle-countdown');
  const addButtons=[...m.querySelectorAll('[data-add-seconds]')];
  const input=m.querySelector('.timer-custom');
  const untilInput=m.querySelector('.timer-until');
  const set=m.querySelector('.timer-set');
  const untilSet=m.querySelector('.timer-until-set');
  const clear=m.querySelector('.timer-clear');
  const start=m.querySelector('.timer-start');
  const reset=m.querySelector('.timer-reset');
  const initialSeconds=m.classList.contains('timer-module')?0:300;
  let total=initialSeconds,left=initialSeconds,running=false,end=0,interval=null,finished=false;

  const renderFinishTime=window.TeacherTilesTimerFinish.setup(m);
  const render=()=>{
    const label=formatCountdown(left);
    if(remain.textContent!==label)remain.textContent=label;
    const progress=total>0?1-clamp(left/total,0,1):0;
    onRender({progress,running,left,total});
    renderFinishTime({running,left,total,endAt:end});
  };
  const stop=()=>{if(interval){clearInterval(interval);interval=null}};
  const clearUntil=()=>{if(untilInput)untilInput.value=''};
  const setDurationSeconds=seconds=>{
    const n=Number(seconds);
    if(!Number.isFinite(n)||n<=0)return false;
    running=false;finished=false;stop();
    m.classList.remove('is-running','candle-finished');
    total=Math.max(1,Math.round(n));left=total;end=0;
    start.textContent='Start';
    render();
    return true;
  };
  const setDuration=min=>{
    const n=Number(min);
    if(!Number.isFinite(n)||n<=0)return false;
    clearUntil();
    return setDurationSeconds(n*60);
  };
  const addTime=seconds=>{
    const n=Math.max(1,Math.round(Number(seconds)||0));
    if(!n)return;
    clearUntil();
    finished=false;m.classList.remove('candle-finished');
    if(left<=.05&&!running){
      total=n;left=n;end=0;start.textContent='Start';
    }else{
      total=Math.max(1,total+n);
      left=Math.max(0,left+n);
      if(running&&end>0)end+=n*1000;
    }
    render();
  };
  const applyUntil=()=>{
    const now=new Date(),target=timerUntilTarget(untilInput?.value,now);
    untilInput?.setCustomValidity(target?'':'Enter a time such as 3:30 or 3:30 PM.');
    if(!target){untilInput?.reportValidity();return false}
    const seconds=Math.max(1,Math.round((target-now)/1000));
    untilInput.value=target.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    if(input)input.value='';
    return setDurationSeconds(seconds);
  };
  untilInput?.addEventListener('input',()=>untilInput.setCustomValidity(''));

  addButtons.forEach(button=>button.addEventListener('click',()=>addTime(button.dataset.addSeconds)));
  clear?.addEventListener('click',()=>{
    running=false;finished=false;stop();total=0;left=0;end=0;clearUntil();
    if(input)input.value='';
    m.classList.remove('is-running','candle-finished');
    start.textContent='Start';
    render();
  });
  set.addEventListener('click',()=>{if(input.value)setDuration(input.value)});
  input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();set.click()}});
  untilSet?.addEventListener('click',applyUntil);
  untilInput?.addEventListener('keydown',event=>{
    if(event.key!=='Enter')return;
    event.preventDefault();
    untilSet?.click();
  });

  let pointerFocusedField=null;
  const pointerFocus=event=>{pointerFocusedField=event.currentTarget};
  const clearPointerFocus=event=>{if(pointerFocusedField===event.currentTarget)pointerFocusedField=null};
  [input,untilInput].filter(Boolean).forEach(field=>{
    field.addEventListener('pointerdown',pointerFocus);
    field.addEventListener('blur',clearPointerFocus);
  });
  const releasePointerFocusedField=()=>{
    if(pointerFocusedField&&document.activeElement===pointerFocusedField)pointerFocusedField.blur();
    pointerFocusedField=null;
  };
  m.addEventListener('pointerleave',releasePointerFocusedField);

  const tick=()=>{
    if(!m.isConnected){pauseDeletedTimer();return}
    if(!running)return;
    left=Math.max(0,(end-Date.now())/1000);
    render();
    if(left<=0){
      running=false;stop();m.classList.remove('is-running');start.textContent='Start';
      if(!finished){
        finished=true;
        onFinish?.();
        m.animate([{transform:'scale(1)'},{transform:'scale(1.025)'},{transform:'scale(1)'}],{duration:500});
      }
    }
  };

  start.addEventListener('click',()=>{
    if(running){
      left=Math.max(0,(end-Date.now())/1000);
      running=false;stop();m.classList.remove('is-running');start.textContent='Resume';render();
      return;
    }
    if(total<=0)return;
    if(left<=0){left=total;finished=false;m.classList.remove('candle-finished')}
    if(left<=0)return;
    running=true;end=Date.now()+left*1000;m.classList.add('is-running');start.textContent='Pause';
    interval=setInterval(tick,80);tick();
  });
  reset.addEventListener('click',()=>{
    running=false;finished=false;stop();left=total;end=0;clearUntil();m.classList.remove('is-running','candle-finished');start.textContent='Start';render();
  });

  m._boardTimerGetState=()=>({total,left:running?Math.max(0,(end-Date.now())/1000):left,running,finished,endAt:end});
  m._boardTimerSetState=state=>{
    if(!state)return;
    stop();
    const restoredTotal=Number(state.total);
    total=Number.isFinite(restoredTotal)&&restoredTotal>=0?restoredTotal:300;
    const restoredLeft=Number(state.left);
    left=Math.max(0,Math.min(total,Number.isFinite(restoredLeft)?restoredLeft:total));
    finished=Boolean(state.finished);
    running=Boolean(state.running)&&left>0;
    m.classList.toggle('is-running',running);
    start.textContent=running?'Pause':left<total&&left>0?'Resume':'Start';
    if(running){
      end=Number.isFinite(state.endAt)&&state.endAt>0?state.endAt:Date.now()+left*1000;
      interval=setInterval(tick,80);
    }else end=0;
    clearUntil();
    render();
  };

  setupTimerSync(m);
  const priorDeactivate=m._deactivate;
  const pauseDeletedTimer=()=>{
    if(running)left=Math.max(0,(end-Date.now())/1000);
    running=false;stop();end=0;m.classList.remove('is-running');
    start.textContent=left<total?'Resume':'Start';render();
  };
  m._deactivate=()=>{pauseDeletedTimer();priorDeactivate?.()};
  render();
  return()=>{
    stop();
    m.removeEventListener('pointerleave',releasePointerFocusedField);
    [input,untilInput].filter(Boolean).forEach(field=>{
      field.removeEventListener('pointerdown',pointerFocus);
      field.removeEventListener('blur',clearPointerFocus);
    });
    delete m._boardTimerGetState;
    delete m._boardTimerSetState;
  };
}

function cycleData(m,key,values){const choice=m._appearanceChoice;if(choice?.key===key&&(values.includes(choice.value)||(key==='bg'&&choice.value==='orange')||(key==='font'&&['dm','space','mono'].includes(choice.value))||(key==='text'&&['cream','red','orange','gold','green','teal','purple','brown'].includes(choice.value)))){m.dataset[key]=choice.value;return}const current=m.dataset[key]||values[0],i=values.indexOf(current);m.dataset[key]=values[(i+1)%values.length]}

;
function prizePresetImage(kind='gift'){
  const presets={
    gift:['#6c7be8','#8f6ad8','🎁'],game:['#3ea886','#74c86b','🎮'],snack:['#ee835e','#f0ba4a','🍿'],choice:['#4d91df','#7dc5f2','⭐'],break:['#6c8db7','#9bb9d5','🛋️'],music:['#b66bc6','#e58db5','🎵'],helper:['#e0a13e','#f5cf67','👑'],mystery:['#4d566e','#828ba2','❓']
  };
  const [a,b,emoji]=presets[kind]||presets.gift;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="360" rx="46" fill="url(#g)"/><circle cx="520" cy="55" r="110" fill="white" opacity=".11"/><circle cx="60" cy="330" r="130" fill="white" opacity=".08"/><text x="300" y="215" text-anchor="middle" font-size="150" font-family="Arial, sans-serif">${emoji}</text></svg>`;
  return`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function prizeId(){return globalThis.crypto?.randomUUID?crypto.randomUUID():`prize-${Date.now()}-${Math.random().toString(36).slice(2,8)}`}

function normalizePrize(value){
  const source=value&&typeof value==='object'?value:{};
  const scope=source.scope==='class'?'class':'student';
  const allowed=scope==='student'?['studentStars','studentPunchcardPoints','studentRaceWins','studentEggPoints','studentFlowerPoints']:['classStars','meterWins','jarsFilled','classPunchcardPoints'];
  return{
    id:String(source.id||prizeId()),scope,title:String(source.title||'New Prize').trim().slice(0,80)||'New Prize',
    description:String(source.description||'').trim().slice(0,400),costStat:allowed.includes(source.costStat)?source.costStat:allowed[0],
    cost:Math.max(0,Math.min(9999,Math.round(Number(source.cost)||1))),image:String(source.image||prizePresetImage('gift'))
  };
}

function pbisBalance(roster,statId,studentName=''){
  if(!roster)return 0;
  if(statId==='studentEggPoints'||statId==='studentFlowerPoints')return normalizePunchcardProgress(roster[statId==='studentEggPoints'?'eggHatching':'flowerPots'],roster.students).studentPoints[starChartStudentKey(studentName)]||0;
  if(statId==='studentStars')return normalizeStarChartCount(roster.starChart?.studentStars?.[starChartStudentKey(studentName)]);
  if(statId==='classStars')return normalizeStarChartCount(roster.starChart?.wholeClassStars);
  if(statId==='studentPunchcardPoints')return normalizePunchcardProgress(roster.punchcards,roster.students).studentPoints[starChartStudentKey(studentName)]||0;
  if(statId==='classPunchcardPoints')return normalizePunchcardProgress(roster.punchcards,roster.students).wholeClassPoints;
  if(statId==='studentRaceWins')return normalizeRacerProgress(roster.racer,roster.students).studentWins[starChartStudentKey(studentName)]||0;
  if(statId==='meterWins')return normalizeClassMeterProgress(roster.classMeter).wins;
  if(statId==='jarsFilled')return normalizeCollectionProgress(roster.collectionJar).jarsFilled;
  if(statId==='meterFill')return Math.round(normalizeClassMeterProgress(roster.classMeter).fill);
  if(statId==='jarItems')return normalizeCollectionProgress(roster.collectionJar).count;
  return 0;
}

function adjustPbisBalance(classId,statId,amount,{studentName='',mode='delta'}={}){
  const roster=readPbisClassRosters().find(item=>item.id===classId);if(!roster)return null;
  const current=pbisBalance(roster,statId,studentName);
  let next=mode==='set'?Number(amount):current+Number(amount);
  if(statId==='meterFill')next=Math.max(0,Math.min(100,next));else if(statId==='jarItems')next=Math.max(0,Math.min(80,Math.round(next)));else next=normalizeStarChartCount(next);
  if(statId==='studentEggPoints'||statId==='studentFlowerPoints'){
    const kind=statId==='studentEggPoints'?'eggHatching':'flowerPots',progress=normalizePunchcardProgress(roster[kind],roster.students);progress.studentPoints[starChartStudentKey(studentName)]=next;writeClassGrowth(classId,kind,progress);
  }else if(statId==='studentStars'||statId==='classStars'){
    const progress=normalizeStarChartProgress(roster.starChart,roster.students);
    if(statId==='studentStars')progress.studentStars[starChartStudentKey(studentName)]=next;else progress.wholeClassStars=next;
    writeClassStarChart(classId,progress);
  }else if(statId==='studentPunchcardPoints'||statId==='classPunchcardPoints'){
    const progress=normalizePunchcardProgress(roster.punchcards,roster.students);
    if(statId==='studentPunchcardPoints')progress.studentPoints[starChartStudentKey(studentName)]=next;else progress.wholeClassPoints=next;
    writeClassPunchcards(classId,progress);
  }else if(statId==='studentRaceWins'){
    const progress=normalizeRacerProgress(roster.racer,roster.students);
    progress.studentWins[starChartStudentKey(studentName)]=next;
    writeClassRacer(classId,progress);
  }else if(statId==='meterWins'||statId==='meterFill'){
    const progress=normalizeClassMeterProgress(roster.classMeter);
    if(statId==='meterWins')progress.wins=next;else progress.fill=next;
    writeClassMeter(classId,progress);
  }else if(statId==='jarsFilled'||statId==='jarItems'){
    const progress=normalizeCollectionProgress(roster.collectionJar);
    if(statId==='jarsFilled')progress.jarsFilled=next;else{progress.count=next;progress.filled=false}
    writeClassCollection(classId,progress);
  }
  flushPbisCloudSave();
  return next;
}

function makePrizeModal(){
  const overlay=document.createElement('div');overlay.className='prize-modal-overlay';overlay.hidden=true;
  const panel=document.createElement('section');panel.className='prize-modal';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
  overlay.append(panel);document.body.append(overlay);
  overlay.addEventListener('pointerdown',event=>{if(event.target===overlay)overlay.hidden=true});
  return{overlay,panel,close:()=>{overlay.hidden=true;panel.replaceChildren()}};
}

async function downloadPrizeCoupon(prize,roster,recipient,statLabel){
  const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=760;const ctx=canvas.getContext('2d');
  const draw=async()=>{
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const grad=ctx.createLinearGradient(0,0,1500,760);grad.addColorStop(0,'#edf6ff');grad.addColorStop(1,'#f4edff');ctx.fillStyle=grad;ctx.fillRect(0,0,1500,760);
    ctx.save();ctx.strokeStyle='#4d91df';ctx.lineWidth=8;ctx.setLineDash([24,18]);ctx.strokeRect(36,36,1428,688);ctx.restore();
    ctx.fillStyle='#1e4168';ctx.font='900 34px Arial';ctx.fillText('TEACHERTILES PRIZE COUPON',82,105);
    ctx.fillStyle='#132238';ctx.font='900 70px Arial';ctx.fillText(prize.title,82,205);
    ctx.fillStyle='#526174';ctx.font='600 29px Arial';
    const words=(prize.description||'Classroom reward').split(/\s+/);let line='',y=270;
    for(const word of words){const test=`${line}${word} `;if(ctx.measureText(test).width>790){ctx.fillText(line.trim(),82,y);line=`${word} `;y+=42}else line=test}if(line)ctx.fillText(line.trim(),82,y);
    ctx.fillStyle='#fff';ctx.strokeStyle='#d4dfed';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(82,470,850,190,28);ctx.fill();ctx.stroke();
    ctx.fillStyle='#6a7788';ctx.font='800 23px Arial';ctx.fillText('REDEEMED BY',120,525);ctx.fillStyle='#14243a';ctx.font='900 38px Arial';ctx.fillText(recipient,120,570);
    ctx.fillStyle='#6a7788';ctx.font='800 23px Arial';ctx.fillText('CLASS',510,525);ctx.fillStyle='#14243a';ctx.font='900 34px Arial';ctx.fillText(roster.name,510,570);
    ctx.fillStyle='#6a7788';ctx.font='800 23px Arial';ctx.fillText('COST',120,625);ctx.fillStyle='#286fb8';ctx.font='900 30px Arial';ctx.fillText(`${prize.cost} ${statLabel}`,220,625);
    try{
      const img=new Image();img.src=prize.image;await img.decode();
      const boxX=1000,boxY=130,boxW=390,boxH=390;
      const imageW=img.naturalWidth||img.width||boxW,imageH=img.naturalHeight||img.height||boxH;
      const scale=Math.min(boxW/imageW,boxH/imageH);
      const drawW=imageW*scale,drawH=imageH*scale,drawX=boxX+(boxW-drawW)/2,drawY=boxY+(boxH-drawH)/2;
      ctx.drawImage(img,drawX,drawY,drawW,drawH);
    }catch{}
    ctx.fillStyle='#53647a';ctx.font='700 21px Arial';ctx.fillText('Redeemed with TeacherTiles PBIS',1005,575);ctx.font='600 18px Arial';ctx.fillText(new Date().toLocaleDateString(),1005,612);
  };
  await draw();
  const link=document.createElement('a');link.download=`${prize.title.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()||'prize'}-coupon.png`;link.href=canvas.toDataURL('image/png');link.click();
}

;
function getDraggedImageSource(dt){
  if(window.TeacherTilesImageSearch && [...dt.types].includes(window.TeacherTilesImageSearch.DRAG_TYPE)){
    const item=window.TeacherTilesImageSearch.readDrag(dt);
    return item?{url:item.url,attribution:item}:null;
  }
  const file=[...dt.files].find(f=>f.type.startsWith('image/'));if(file)return{file};
  const uri=(dt.getData('text/uri-list')||'').split(/\r?\n/).find(x=>x&&!x.startsWith('#'));
  const html=dt.getData('text/html')||'';const match=html.match(/<img[^>]+src=["']([^"']+)["']/i);
  const plain=(dt.getData('text/plain')||'').trim();
  const url=match?.[1]||uri||(/^https?:\/\//i.test(plain)||/^data:image\//i.test(plain)?plain:'');
  return url?{url}:null
}

async function fileToBoardImageData(file,{maxSide=1200,maxLength=760000,quality=.78,minSide=240}={}){
  if(!file||!file.type?.startsWith('image/'))return'';
  const raw=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(typeof reader.result==='string'?reader.result:'');
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  if(!raw)return'';
  try{
    const source=new Image();
    source.src=raw;
    await source.decode();
    let scale=Math.min(1,maxSide/Math.max(source.naturalWidth||1,source.naturalHeight||1));
    const canvas=document.createElement('canvas');
    let data='';
    let nextQuality=quality;
    for(let attempt=0;attempt<7;attempt++){
      canvas.width=Math.max(1,Math.round((source.naturalWidth||1)*scale));
      canvas.height=Math.max(1,Math.round((source.naturalHeight||1)*scale));
      const ctx=canvas.getContext('2d');
      ctx.drawImage(source,0,0,canvas.width,canvas.height);
      data=canvas.toDataURL('image/webp',nextQuality);
      if(data.length<=maxLength)break;
      const longest=Math.max(canvas.width,canvas.height);
      if(longest<=minSide)break;
      scale*=.78;
      nextQuality=Math.max(.46,nextQuality-.07);
    }
    return data.length<=maxLength?data:'';
  }catch{
    return raw.length<maxLength?raw:'';
  }
}

async function boardImagePreviewData(src,{maxSide=220,maxLength=28000}={}){
  if(typeof src!=='string'||!src.startsWith('data:image/'))return src||'';
  try{
    const source=new Image();
    source.src=src;
    await source.decode();
    const ratio=Math.min(1,maxSide/Math.max(source.naturalWidth||1,source.naturalHeight||1));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round((source.naturalWidth||1)*ratio));
    canvas.height=Math.max(1,Math.round((source.naturalHeight||1)*ratio));
    canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
    for(const quality of [.68,.56,.44]){
      const preview=canvas.toDataURL('image/webp',quality);
      if(preview.length<=maxLength)return preview;
    }
  }catch{}
  return'';
}

function fitEditableText(el,m,cssVar){
  const measure=document.createElement('div');measure.className='text-fit-measure';m.appendChild(measure);
  const fit=()=>{const aw=Math.max(30,el.clientWidth-12),ah=Math.max(26,el.clientHeight-12);measure.style.width=`${aw}px`;measure.style.fontFamily=getComputedStyle(el).fontFamily;measure.style.fontWeight=getComputedStyle(el).fontWeight;measure.style.lineHeight=getComputedStyle(el).lineHeight;measure.textContent=el.innerText||' ';let lo=10,hi=800,best=10;for(let i=0;i<18;i++){const mid=(lo+hi)/2;measure.style.fontSize=`${mid}px`;if(measure.scrollHeight<=ah&&measure.scrollWidth<=aw){best=mid;lo=mid}else hi=mid}m.style.setProperty(cssVar,`${Math.max(10,best*.97)}px`)};
  const ro=new ResizeObserver(()=>requestAnimationFrame(fit));ro.observe(m);ro.observe(el);el.addEventListener('input',fit);requestAnimationFrame(fit);return()=>{ro.disconnect();measure.remove()}
}

function bindEditableModuleTitle(m,selectorOrElement,fallback){
  const title=selectorOrElement instanceof Element?selectorOrElement:m.querySelector(selectorOrElement);
  if(!title)return{get:()=>fallback,set:()=>{}};
  if(title._teacherTilesTitleBinding)return title._teacherTilesTitleBinding;
  const normalize=value=>String(value||'').replace(/[\r\n]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60);
  const set=value=>{title.textContent=normalize(value)||fallback};
  const placeCaretAtEnd=()=>{
    if(document.activeElement!==title||!title.isContentEditable)return;
    const selection=getSelection();
    if(!selection)return;
    const range=document.createRange();
    range.selectNodeContents(title);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  };
  title.addEventListener('keydown',event=>{
    if(event.key===' '){event.stopPropagation();return}
    if(event.key==='Enter'){event.preventDefault();event.stopPropagation();exitModuleTextEdit(title)}
  });
  title.addEventListener('input',()=>{
    const clean=String(title.textContent||'').replace(/[\r\n]+/g,' ').slice(0,60);
    if(title.textContent!==clean){title.textContent=clean;placeCaretAtEnd()}
    notifyBoardChanged('module-title');
  });
  title.addEventListener('blur',()=>set(title.textContent));
  const binding={get:()=>normalize(title.textContent)||fallback,set};
  title._teacherTilesTitleBinding=binding;
  return binding;
}

;
function setupEditableTileHeading(m,type){
  const selector=EDITABLE_TILE_HEADINGS[type];
  if(!selector)return;
  const title=m.querySelector(selector);
  if(!title)return;
  const fallback=String(title.textContent||'Tile').replace(/\s+/g,' ').trim()||'Tile';
  title.contentEditable='true';
  title.dataset.textEditMode='double';
  title.classList.add('module-text-edit-target','editable-tile-heading');
  title.setAttribute('role','textbox');
  title.setAttribute('aria-label','Tile title');
  bindEditableModuleTitle(m,title,fallback);
}

function setupTileHeadingVisibility(m,type){
  const selector=TILE_HEADING_VISIBILITY_SELECTORS[type];
  if(!selector)return;
  const heading=m.querySelector(selector);
  if(!heading)return;
  window.TeacherTilesSettings?.addHeadingToggle?.(m,heading);
}

;
function setupBoardPhotoDrop(){
  if(boardPhotoDropReady)return;
  boardPhotoDropReady=true;
  const hasPhoto=event=>Array.from(event.dataTransfer?.types||[]).includes('application/x-teachertiles-photo');
  workspace.addEventListener('dragover',event=>{
    if(!hasPhoto(event))return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect='copy';
  });
  workspace.addEventListener('drop',event=>{
    if(!hasPhoto(event))return;
    event.preventDefault();
    event.stopPropagation();
    const src=event.dataTransfer?.getData('application/x-teachertiles-photo')||'';
    if(!src.startsWith('data:image/'))return;
    const point=screenToBoard(event.clientX,event.clientY);
    const imageTile=createModule('image',point.x,point.y);
    imageTile?._setImageUrl?.(src);
    notifyBoardChanged('photobooth-drop');
  });
}

function releaseCameraStream(stream){
  if(!stream)return;
  stream.getTracks().forEach(track=>track.stop());
  activeCameraStreams.delete(stream);
}

function releaseAllCameraStreams(){
  for(const stream of [...activeCameraStreams.keys()])releaseCameraStream(stream);
}

function deactivateOtherCameraTiles(owner){
  document.querySelectorAll('.photobooth-module,.mirror-module,.documentcamera-module').forEach(tile=>{
    if(tile!==owner)tile._deactivate?.();
  });
  for(const [stream,streamOwner] of [...activeCameraStreams]){
    if(streamOwner!==owner)releaseCameraStream(stream);
  }
}

async function requestFrontCamera(owner){
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('unsupported');
  deactivateOtherCameraTiles(owner);
  const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
  activeCameraStreams.set(stream,owner);
  const track=stream.getVideoTracks()[0];
  track?.applyConstraints({width:{ideal:1280},height:{ideal:720},facingMode:{ideal:'user'}}).catch(()=>{});
  track?.addEventListener('ended',()=>activeCameraStreams.delete(stream),{once:true});
  return stream;
}

function cameraPreviewError(){
  const error=new Error('camera-preview');
  error.name='CameraPreviewError';
  return error;
}

function cameraAbortError(){
  try{return new DOMException('Camera startup was cancelled.','AbortError')}
  catch{const error=new Error('Camera startup was cancelled.');error.name='AbortError';return error}
}

async function attachCameraPreview(video,stream,signal){
  video.pause();
  video.srcObject=null;
  video.autoplay=true;
  video.muted=true;
  video.playsInline=true;
  video.setAttribute('autoplay','');
  video.setAttribute('muted','');
  video.setAttribute('playsinline','');
  video.srcObject=stream;

  const track=stream.getVideoTracks()[0];
  if(!track||track.readyState!=='live')throw cameraPreviewError();

  const frameReady=new Promise((resolve,reject)=>{
    let settled=false;
    let frameCallback=null;
    const timeout=window.setTimeout(()=>finish(reject,cameraPreviewError()),8000);
    const events=['loadeddata','canplay','playing','resize'];
    const finish=(callback,value)=>{
      if(settled)return;
      settled=true;
      window.clearTimeout(timeout);
      events.forEach(name=>video.removeEventListener(name,onReady));
      track.removeEventListener('ended',onEnded);
      signal?.removeEventListener('abort',onAbort);
      if(frameCallback!==null&&typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(frameCallback);
      callback(value);
    };
    const onFrame=()=>{frameCallback=null;finish(resolve)};
    const onReady=()=>{
      if(video.readyState<2||video.videoWidth<1||video.videoHeight<1)return;
      if(typeof video.requestVideoFrameCallback==='function'){
        if(frameCallback===null)frameCallback=video.requestVideoFrameCallback(onFrame);
      }else finish(resolve);
    };
    const onEnded=()=>finish(reject,cameraPreviewError());
    const onAbort=()=>finish(reject,cameraAbortError());
    events.forEach(name=>video.addEventListener(name,onReady));
    track.addEventListener('ended',onEnded,{once:true});
    signal?.addEventListener('abort',onAbort,{once:true});
    if(signal?.aborted){onAbort();return}
    onReady();
  });

  let playback;
  try{playback=video.play()}
  catch{throw cameraPreviewError()}
  try{await Promise.all([Promise.resolve(playback),frameReady])}
  catch(error){
    if(error?.name==='AbortError')throw error;
    throw cameraPreviewError();
  }
}

function cameraStartMessage(error){
  if(error?.name==='NotAllowedError'||error?.name==='SecurityError')return'Camera permission was not granted. Allow camera access, then try again.';
  if(error?.name==='NotFoundError'||error?.name==='DevicesNotFoundError')return'No camera was found on this device.';
  if(error?.name==='NotReadableError'||error?.name==='TrackStartError')return'The browser found your camera but could not open it. Reload this page to release a stuck camera session, then try again.';
  if(error?.name==='OverconstrainedError'||error?.name==='ConstraintNotSatisfiedError')return'This camera could not use the requested video settings. Reload the page, then try again.';
  if(error?.name==='CameraPreviewError')return'Chrome opened the camera, but no video reached this tile. Reload this tab and try again.';
  if(error?.name==='AbortError')return'The camera stopped while starting. Wait a moment, then try again.';
  if(error?.message==='unsupported')return'Camera access is not supported in this browser.';
  return'The camera could not be started. Reload this page, then try again.';
}

;
function weatherCodeInfo(code){return WEATHER_CODES[Number(code)]||['Current conditions','○']}

function airQualityInfo(value){
  const aqi=Math.round(Number(value));
  if(!Number.isFinite(aqi))return{label:'Unavailable',className:'unknown',value:null};
  if(aqi<=50)return{label:'Good',className:'good',value:aqi};
  if(aqi<=100)return{label:'Moderate',className:'moderate',value:aqi};
  if(aqi<=150)return{label:'Sensitive groups',className:'sensitive',value:aqi};
  if(aqi<=200)return{label:'Unhealthy',className:'unhealthy',value:aqi};
  if(aqi<=300)return{label:'Very unhealthy',className:'very-unhealthy',value:aqi};
  return{label:'Hazardous',className:'hazardous',value:aqi};
}

function weatherDayLabel(value,index){
  if(index===0)return'Today';
  const date=new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime())?'Day':date.toLocaleDateString(undefined,{weekday:'short',timeZone:'UTC'});
}

function weatherClockLabel(value){
  const match=String(value||'').match(/T(\d{2}):(\d{2})/);
  if(!match)return'—';
  const hour=Number(match[1]);
  return`${hour%12||12}:${match[2]} ${hour>=12?'PM':'AM'}`;
}

function displayTemperature(celsius,unit){
  const value=unit==='f'?Number(celsius)*9/5+32:Number(celsius);
  return Number.isFinite(value)?`${Math.round(value)}°${unit.toUpperCase()}`:'—';
}

function requestLocalCoordinates(){
  if(localCoordinatesPromise)return localCoordinatesPromise;
  localCoordinatesPromise=new Promise((resolve,reject)=>{
    if(!navigator.geolocation){reject(new Error('unsupported'));return}
    navigator.geolocation.getCurrentPosition(
      position=>resolve({lat:position.coords.latitude,lon:position.coords.longitude}),
      error=>reject(error),
      {enableHighAccuracy:false,timeout:12000,maximumAge:10*60*1000}
    );
  }).catch(error=>{localCoordinatesPromise=null;throw error});
  return localCoordinatesPromise;
}

async function geocodeWeatherPlace(query,signal){
  const response=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,{signal});
  if(!response.ok)throw new Error('geocoding');
  const result=(await response.json())?.results?.[0];
  if(!result)throw new Error('not-found');
  return{name:[result.name,result.admin1||result.country].filter(Boolean).join(', '),lat:Number(result.latitude),lon:Number(result.longitude),isLocal:false};
}

async function fetchCurrentConditions(location,signal,{extended=true}={}){
  const weatherQuery={
    latitude:String(location.lat),longitude:String(location.lon),
    current:'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,is_day',
    timezone:'auto'
  };
  if(extended){
    weatherQuery.daily='weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset';
    weatherQuery.forecast_days='7';
  }
  const params=new URLSearchParams(weatherQuery);
  const airParams=new URLSearchParams({
    latitude:String(location.lat),longitude:String(location.lon),
    current:'us_aqi,pm2_5',timezone:'auto'
  });
  const [response,airResult]=await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?${params}`,{signal}),
    extended?fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${airParams}`,{signal}).then(async airResponse=>airResponse.ok?airResponse.json():null).catch(error=>{if(error?.name==='AbortError')throw error;return null}):Promise.resolve(null)
  ]);
  if(!response.ok)throw new Error('forecast');
  const data=await response.json();
  if(!data?.current)throw new Error('forecast');
  const daily=data.daily||{};
  const days=Array.isArray(daily.time)?daily.time.slice(0,7).map((date,index)=>({
    date,
    label:weatherDayLabel(date,index),
    code:Number(daily.weather_code?.[index]),
    highC:Number(daily.temperature_2m_max?.[index]),
    lowC:Number(daily.temperature_2m_min?.[index]),
    precipitationProbability:Number(daily.precipitation_probability_max?.[index]),
    precipitation:Number(daily.precipitation_sum?.[index]),
    wind:Number(daily.wind_speed_10m_max?.[index]),
    uv:Number(daily.uv_index_max?.[index]),
    sunrise:daily.sunrise?.[index]||'',
    sunset:daily.sunset?.[index]||''
  })):[];
  return{
    tempC:Number(data.current.temperature_2m),
    apparentC:Number(data.current.apparent_temperature),
    humidity:Number(data.current.relative_humidity_2m),
    wind:Number(data.current.wind_speed_10m),
    code:Number(data.current.weather_code),
    precipitation:Number(data.current.precipitation),
    isDay:Boolean(data.current.is_day),
    time:data.current.time||'',
    forecast:days,
    air:{aqi:Number(airResult?.current?.us_aqi),pm25:Number(airResult?.current?.pm2_5)}
  };
}

function makeWeatherLocation(raw={}){
  return{
    id:String(raw.id||`weather-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`),
    name:String(raw.name||'My location').slice(0,80),
    lat:Number(raw.lat),lon:Number(raw.lon),isLocal:Boolean(raw.isLocal),
    loading:false,error:'',current:null
  };
}

;
function resolveVisualScheduleIcon(src){
  const value=String(src||'').trim();
  if(!value)return null;
  const direct=VISUAL_SCHEDULE_ICONS.find(icon=>icon.src===value);
  if(direct)return direct;
  try{
    const wanted=new URL(value,document.baseURI).href;
    return VISUAL_SCHEDULE_ICONS.find(icon=>new URL(icon.src,document.baseURI).href===wanted)||null;
  }catch{return null}
}

function getStoredCalendarEvents(){
  try{
    const parsed=JSON.parse(localStorage.getItem(CALENDAR_STORAGE_KEY)||'[]');
    return Array.isArray(parsed)?parsed:[];
  }catch{
    return [];
  }
}

function saveStoredCalendarEvents(events){
  try{localStorage.setItem(CALENDAR_STORAGE_KEY,JSON.stringify(events))}catch{}
  notifyBoardChanged('calendar');
}

function calendarDateKey(date){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function calendarObservedDate(date){
  const d=new Date(date);
  if(d.getDay()===6)d.setDate(d.getDate()-1);
  if(d.getDay()===0)d.setDate(d.getDate()+1);
  return d;
}

function nthWeekdayOfMonth(year,month,weekday,n){
  const d=new Date(year,month,1);
  const offset=(weekday-d.getDay()+7)%7;
  d.setDate(1+offset+(n-1)*7);
  return d;
}

function lastWeekdayOfMonth(year,month,weekday){
  const d=new Date(year,month+1,0);
  const offset=(d.getDay()-weekday+7)%7;
  d.setDate(d.getDate()-offset);
  return d;
}

function usCalendarHolidays(year){
  const rows=[];
  const add=(date,title)=>rows.push({date:calendarDateKey(date),title,type:'holiday',builtIn:true});

  add(new Date(year,0,1),"New Year's Day");
  add(nthWeekdayOfMonth(year,0,1,3),'Martin Luther King Jr. Day');
  add(nthWeekdayOfMonth(year,1,1,3),"Presidents' Day");
  add(lastWeekdayOfMonth(year,4,1),'Memorial Day');
  add(new Date(year,5,19),'Juneteenth');
  add(new Date(year,6,4),'Independence Day');
  add(nthWeekdayOfMonth(year,8,1,1),'Labor Day');
  add(nthWeekdayOfMonth(year,9,1,2),'Columbus Day');
  add(new Date(year,10,11),"Veterans Day");
  add(nthWeekdayOfMonth(year,10,4,4),'Thanksgiving');
  add(new Date(year,11,25),'Christmas Day');

  [
    [new Date(year,0,1),"New Year's Day (Observed)"],
    [new Date(year,5,19),'Juneteenth (Observed)'],
    [new Date(year,6,4),'Independence Day (Observed)'],
    [new Date(year,10,11),"Veterans Day (Observed)"],
    [new Date(year,11,25),'Christmas Day (Observed)']
  ].forEach(([date,title])=>{
    const observed=calendarObservedDate(date);
    if(observed.getTime()!==date.getTime())add(observed,title);
  });

  return rows;
}

function makeChartSvgNode(tag,attributes={},text=''){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  Object.entries(attributes).forEach(([key,value])=>node.setAttribute(key,String(value)));
  if(text!==''&&text!==undefined)node.textContent=String(text);
  return node;
}

function chartNiceMaximum(value){
  const max=Math.max(1,Number(value)||0);
  const magnitude=10**Math.floor(Math.log10(max));
  const fraction=max/magnitude;
  const nice=fraction<=1?1:fraction<=2?2:fraction<=5?5:10;
  return nice*magnitude;
}

;
// Only the explicit selection can expire. Random effects already draw from owned items.
function syncEquippedCosmetics(){
  let changed=false;
  const cursor=cursorById(localStorage.getItem(ACTIVE_CURSOR_KEY)||'default');
  if(!cursorIsOwned(cursor)){applyAppCursor('default');changed=true}
  else if(document.body.dataset.appCursor!==cursor.id)applyAppCursor(cursor.id,{persist:false});
  const effects=window.TeacherTilesTileEffects;
  if(effects&&!effects.isRandom()){
    const equipped=effects.get(localStorage.getItem('teacherTilesActiveTileEffect'));
    if(!cosmeticIsAccessible(equipped.productId)){effects.equip(effects.all[0].id);changed=true}
  }
  return changed;
}

function updateThemeControls(theme){
  const current=TEACHERTILES_THEMES.has(theme)?theme:'light';
  document.querySelectorAll('[data-theme-choice]').forEach(card=>{
    const selected=card.dataset.themeChoice===current;
    card.classList.toggle('is-selected',selected);
    card.setAttribute('aria-pressed',String(selected));
  });
}

function themeEntitlement(theme){
  return THEME_ENTITLEMENT_PREFIXES.find(([prefix])=>String(theme||'').startsWith(prefix))?.[1]||'';
}

function shelfEntitlement(element){
  if(!element)return'';
  if(element.dataset?.entitlement)return element.dataset.entitlement;
  const owner=element.closest?.('[data-entitlement],.theme-fan,.sticker-pack-drawer,[data-theme-pack],[data-sticker-pack]');
  const pack=owner?.matches('.sticker-pack-drawer')?document.querySelector(`[data-sticker-pack][aria-controls="${owner.id}"]`):owner;
  return owner?.dataset?.entitlement||COLLECTION_PACK_PRODUCTS[pack?.id]||SHELF_ENTITLEMENTS[owner?.id]||SHELF_ENTITLEMENTS[element.id]||'';
}

function ownsCosmetic(productId){return cosmeticIsAccessible(productId)}

function requestCosmeticPurchase(productId){
  if(productId)window.dispatchEvent(new CustomEvent('teachertiles:shoprequest',{detail:{productId}}));
}

function requireCosmetic(element){
  const productId=shelfEntitlement(element);
  if(ownsCosmetic(productId))return true;
  requestCosmeticPurchase(productId);
  return false;
}

function syncCosmeticEntitlements(){
  Object.entries(SHELF_ENTITLEMENTS).forEach(([id,productId])=>{
    const element=document.getElementById(id);
    if(!element)return;
    element.dataset.entitlement=productId;
    if(element.matches('.theme-fan')){
      element.querySelector(':scope > .subscription-access-crown')?.remove();
      element.querySelectorAll('.theme-card').forEach(card=>markSubscriptionAccess(card,productId));
    }else markSubscriptionAccess(element,productId);
    const locked=!ownsCosmetic(productId);
    element.classList.toggle('is-cosmetic-locked',locked);
    if(element.matches('button')){
      if(!element.dataset.unlockedLabel)element.dataset.unlockedLabel=element.getAttribute('aria-label')||'';
      element.setAttribute('aria-label',locked?`${element.dataset.unlockedLabel} — locked; purchase in Shop`:element.dataset.unlockedLabel);
    }
  });
  document.querySelectorAll('.sticker-pack-drawer').forEach(drawer=>{
    const productId=shelfEntitlement(drawer);
    const locked=Boolean(productId)&&!ownsCosmetic(productId);
    drawer.querySelectorAll('[data-sticker-src],[data-sticker-emoji]').forEach(item=>{
      if(productId&&item.dataset.entitlement!==productId)item.dataset.entitlement=productId;
      item.classList.toggle('is-cosmetic-locked',locked);
    });
  });

  const state=window.TeacherTilesAccount?.state;
  if(state?.ready&&!state.loading&&!window.TeacherTilesBoardAccessCheck){
    const activeTheme=window.TeacherTilesTheme?.selected||'light';
    const required=themeEntitlement(activeTheme);
    if(required&&!ownsCosmetic(required))applyTeacherTheme('light');
  }
}

function applyMaterialThemeArtwork(){
  // Artwork is shared with the shelf and board previews through theme CSS.
  // Clear older inline artwork when switching themes or restoring a board.
  for(const property of ['background-image','background-size','background-repeat','background-position']){
    workspace.style.removeProperty(property);
  }
}

function usesDarkThemeUI(next){
  return window.TeacherTilesMotionScenes.choices.some(v=>v.id===next&&v.dark)||["autumn-forest","feast","leaves","webbed", "haunted-house", "fireplace", "campfire", "fireflies", "beach", "christmas-tree"].includes(next)||next==='outer-space'||next==='frosted-window'||next==='underwater-ocean'||next==='rainy-window'||next==='dark'||next.startsWith('deep-')||next.startsWith('programmer-')||next.startsWith('cosmos-')||next.startsWith('metal-');
}

function applyTeacherTheme(theme,{persist=true,presentation=false,restoring=false}={}){
  const requested=TEACHERTILES_THEMES.has(theme)?theme:'light';
  let next=themeChoiceIsOwned(requested)?requested:'light';
  // A local board can be restored before its account has finished loading.
  if(!presentation)activeBoardTheme=restoring&&window.TeacherTilesBoardAccessCheck?requested:next;
  if(document.body.classList.contains('boards-screen-open'))next='light';
  document.body.classList.remove(...THEME_BODY_CLASSES);
  if(next==='dark')document.body.classList.add('dark');
  else if(next==='gray')document.body.classList.add('theme-gray');
  else if(next!=='light')document.body.classList.add(`theme-${next}`);
  document.body.dataset.theme=next;
  const darkTheme=usesDarkThemeUI(next);
  if(darkTheme&&next!=='dark')document.body.classList.add('dark');
  document.documentElement.style.colorScheme=darkTheme?'dark':'light';
  applyMaterialThemeArtwork(next);

  updateThemeControls(next);
  window.dispatchEvent(new CustomEvent('teachertiles:themechange'));
  if(persist)notifyBoardChanged('theme');
}

function createStickerModule({src='',emoji='',name='Sticker',aspect=1},clientX,clientY,{record=true,animate=true,objectId='',previewSize=0}={}){
  if(window.ClassConnectPolicy&&!ClassConnectPolicy.hydrating)return null;
  if(!src&&!emoji)return null;
  if(window.TeacherTilesPresentations?.active)return window.TeacherTilesPresentations.addSticker({src,emoji,name,aspect},clientX,clientY);
  const isFlag=/flagcdn\.io\/flags\//i.test(src);
  const isTextSticker=Boolean(emoji&&/^[A-Za-z0-9]+$/.test(emoji));
  const p=screenToBoard(clientX,clientY);
  const ratio=emoji?1:(Number.isFinite(aspect)&&aspect>0?aspect:1);
  let width=180,height=180;
  if(ratio>=1){width=ratio>2?230:180;height=width/ratio}else{height=180;width=height*ratio}
  if(previewSize>0){
    const extent=previewSize/boardCamera.scale;
    width=ratio>=1?extent:extent*ratio;
    height=ratio>=1?extent/ratio:extent;
  }
  width=Math.max(60,width);
  height=Math.max(60,height);
  const m=document.createElement('section');
  m.className=`module sticker-module${isFlag?' sticker-module--flag':''}${isTextSticker?' sticker-module--text':''}${animate?' sticker-placed':''}`;
  m.dataset.type='sticker';
  m.dataset.stickerSrc=src;
  m.dataset.stickerEmoji=emoji;
  m.dataset.stickerName=name||'Sticker';
  m.dataset.stickerAspect=String(ratio);
  if(objectId)m.dataset.boardObjectId=objectId;
  m.dataset.stickerRotation='0';
  m._stickerRatio=ratio;
  m.setAttribute('aria-label',`${name||'Sticker'} sticker`);
  m.style.width=`${width}px`;
  m.style.height=`${height}px`;
  m.style.left=`${clamp(p.x-width/2,0,BOARD_WIDTH-width)}px`;
  m.style.top=`${clamp(p.y-height/2,0,BOARD_HEIGHT-height)}px`;

  const drag=document.createElement('div');
  drag.className='module-drag-handle';
  drag.setAttribute('aria-hidden','true');
  const del=document.createElement('button');
  del.className='module-delete';del.type='button';del.setAttribute('aria-label','Delete sticker');del.textContent='×';
  const art=document.createElement('div');art.className='sticker-art';
  const visual=document.createElement('div');visual.className=`sticker-visual${emoji?' sticker-visual--emoji':''}${isFlag?' sticker-visual--flag':''}${isTextSticker?' sticker-visual--text':''}`;
  if(emoji){
    const glyph=document.createElement('span');
    glyph.className=`sticker-emoji${isTextSticker?' sticker-emoji--text':''}`;glyph.setAttribute('aria-hidden','true');glyph.textContent=emoji;
    visual.appendChild(glyph);
  }else{
    const img=document.createElement('img');img.src=src;img.alt=name||'Sticker';img.draggable=false;
    visual.appendChild(img);
  }
  art.appendChild(visual);
  const pop=document.createElement('span');pop.className='sticker-stick-pop';pop.setAttribute('aria-hidden','true');
  m.append(drag,del,art,pop);
  workspace.appendChild(m);
  bringToFront(m);
  setupCommon(m);
  setupStickerTransformControls(m);
  if(record)recordHistory({type:'add',elements:[m]});
  if(record&&previewSize>0)window.dispatchEvent(new CustomEvent('teachertiles:stickerplaced',{detail:{key:src||emoji}}));
  if(animate){
    playUiSfx('sticker-place');
    setTimeout(()=>m.classList.remove('sticker-placed'),620);
  }
  return m;
}

function setupShelfStickerDrag(item,shelfShell){
  if(!item||item.dataset.stickerDragReady)return;
  item.dataset.stickerDragReady='true';
  item.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(!requireCosmetic(item)){
      e.preventDefault();e.stopPropagation();return;
    }
    const src=item.dataset.stickerSrc||'';
    const emoji=item.dataset.stickerEmoji||'';
    const isTextSticker=Boolean(emoji&&/^[A-Za-z0-9]+$/.test(emoji));
    const isFlag=/flagcdn\.io\/flags\//i.test(src);
    const name=item.dataset.stickerName||'Sticker';
    const preview=item.querySelector('img');
    const aspect=emoji?1:(preview?.naturalWidth&&preview?.naturalHeight?preview.naturalWidth/preview.naturalHeight:1);
    if(!src&&!emoji)return;
    e.preventDefault();
    e.stopPropagation();
    item.setPointerCapture(e.pointerId);
    const startX=e.clientX,startY=e.clientY;
    let dragging=false;
    let ghost=null;
    let canDrop=false;
    let ghostFrame=0,pendingPointer=null;
    const shellRect=shelfShell.getBoundingClientRect();

    const ensureGhost=()=>{
      if(ghost)return;
      ghost=document.createElement('div');
      ghost.className=`sticker-drag-ghost${emoji?' sticker-drag-ghost--emoji':''}${isFlag?' sticker-drag-ghost--flag':''}${isTextSticker?' sticker-drag-ghost--text':''}`;
      if(emoji){
        const glyph=document.createElement('span');glyph.className=`sticker-emoji sticker-emoji--ghost${isTextSticker?' sticker-emoji--text':''}`;glyph.textContent=emoji;ghost.appendChild(glyph);
      }else{
        const img=document.createElement('img');img.src=src;img.alt='';img.draggable=false;ghost.appendChild(img);
      }
      document.body.appendChild(ghost);
    };
    const updateGhost=ev=>{
      ensureGhost();
      ghost.style.left=`${ev.clientX}px`;
      ghost.style.top=`${ev.clientY}px`;
      const insideShelf=ev.clientX>=shellRect.left&&ev.clientX<=shellRect.right&&ev.clientY>=shellRect.top&&ev.clientY<=shellRect.bottom;
      const blocked=document.elementsFromPoint(ev.clientX,ev.clientY).some(el=>el.closest?.('.workspace-controls,.workspace-upcoming-controls,.context-menu'));
      canDrop=!insideShelf&&!blocked&&ev.clientX>=0&&ev.clientX<=innerWidth&&ev.clientY>=0&&ev.clientY<=innerHeight;
      ghost.classList.toggle('can-drop',canDrop);
    };
    const move=ev=>{
      if(!dragging&&Math.hypot(ev.clientX-startX,ev.clientY-startY)<5)return;
      if(!dragging){
        dragging=true;
        item.classList.add('is-dragging');
        document.body.classList.add('is-dragging-shelf-sticker');
      }
      pendingPointer=ev;
      if(!ghostFrame)ghostFrame=requestAnimationFrame(()=>{ghostFrame=0;updateGhost(pendingPointer)});
    };
    const cleanup=()=>{
      cancelAnimationFrame(ghostFrame);
      item.classList.remove('is-dragging');
      document.body.classList.remove('is-dragging-shelf-sticker');
      ghost?.remove();
      item.removeEventListener('pointermove',move);
      item.removeEventListener('pointerup',end);
      item.removeEventListener('pointercancel',cancel);
    };
    const end=ev=>{
      if(dragging){updateGhost(ev);item._stickerDragUntil=performance.now()+500}
      if(dragging&&canDrop)createStickerModule({src,emoji,name,aspect},ev.clientX,ev.clientY,{previewSize:emoji?132:146});
      cleanup();
    };
    const cancel=()=>cleanup();
    item.addEventListener('pointermove',move);
    item.addEventListener('pointerup',end);
    item.addEventListener('pointercancel',cancel);
  });
}

function setupCollectionShelf(){
  const shelf=document.getElementById('asset-shelf');
  const title=document.getElementById('asset-shelf-title');
  const closeButton=document.getElementById('asset-shelf-close');
  const themeButton=document.getElementById('theme-shelf-toggle');
  const stickerButton=document.getElementById('sticker-shelf-toggle');
  const cursorsButton=document.getElementById('cursors-shelf-toggle');
  const themePanel=document.getElementById('theme-shelf-content');
  const stickerPanel=document.getElementById('sticker-shelf-content');
  const cursorsPanel=document.getElementById('cursors-shelf-content');
  const effectsButton=document.getElementById('tile-effects-shelf-toggle'),effectsPanel=document.createElement('div');effectsPanel.id='tile-effects-shelf-content';effectsPanel.className='asset-shelf__content';effectsPanel.hidden=true;cursorsPanel.after(effectsPanel);
  const cursorsGrid=document.getElementById('cursors-shelf-grid');
  const cursorsStatus=document.getElementById('cursors-shelf-status');
  const stickerSearch=document.getElementById('sticker-shelf-search');
  const stickerSearchClear=document.getElementById('sticker-shelf-search-clear');
  const stickerSearchStatus=document.getElementById('sticker-shelf-search-status');
  const packs=[...document.querySelectorAll('[data-theme-pack]')];
  const stickerPacks=[...document.querySelectorAll('[data-sticker-pack]')];
  const stickerItems=[...document.querySelectorAll('[data-sticker-src],[data-sticker-emoji]')];
  const stickerPackTags={
    'default-sticker-drawer':'classroom teacher school sticker stickers',
    'emoji-sticker-drawer':'emoji emojis face faces reaction reactions expression expressions celebration',
    'nature-emojis-sticker-drawer':'nature outdoors plant plants botanical botanicals weather sky',
    'weather-emojis-sticker-drawer':'weather forecast climate sun sunny cloud cloudy rain rainy storm thunder lightning snow snowy fog foggy wind windy tornado rainbow',
    'animal-emojis-sticker-drawer':'animal animals pet pets wildlife insect insects critter critters',
    'more-faces-sticker-drawer':'emoji emojis face faces reaction reactions expression expressions emotion emotions',
    'symbols-sticker-drawer':'symbol symbols classroom math mark marks sign signs',
    'food-sticker-drawer':'food foods snack snacks meal meals lunch dessert desserts treat treats',
    'colored-hearts-sticker-drawer':'heart hearts love color colors colored',
    'decorative-hearts-sticker-drawer':'heart hearts love decorative decoration decorations',
    'country-flags-sticker-drawer':'country countries nation nations flag flags geography world international'
  };
  stickerItems.forEach(item=>{
    const drawerId=item.closest('.sticker-pack-drawer')?.id||'';
    item.dataset.stickerTags=[item.dataset.stickerTags||'',stickerPackTags[drawerId]||''].join(' ').trim();
  });
  const bottomTray=document.querySelector('.workspace-upcoming-controls');
  const shelfScroll=themePanel?.querySelector('.asset-shelf__scroll');
  const stickerScroll=stickerPanel?.querySelector('.asset-shelf__scroll');
  stickerPanel?.querySelectorAll('.sticker-pack-drawer').forEach(drawer=>drawer.style.setProperty('--sticker-count',String(drawer.querySelectorAll('.sticker-shelf-item').length)));
  const shelfShell=shelf.querySelector('.asset-shelf__shell');
  if(!shelf||!title||!closeButton||!themeButton||!stickerButton||!cursorsButton||!themePanel||!stickerPanel||!cursorsPanel||!shelfShell||!packs.length)return;

  let stickerPicker=null;
  let themePicker=null;
  let activeShelf=null;
  let activePack=null;
  let activeFan=null;
  let activeStickerPack=null;
  let activeStickerDrawer=null;

  const syncCollectionOwnership=()=>{
    [...packs,...stickerPacks].forEach(pack=>{
      const owned=collectionPackIsOwned(pack);
      markSubscriptionAccess(pack,COLLECTION_PACK_PRODUCTS[pack.id]);
      const wrapper=pack.closest('.theme-pack-wrap,.sticker-pack-wrap');
      pack.dataset.shopLocked=String(!owned);
      pack.setAttribute('aria-disabled',String(!owned));
      wrapper?.classList.toggle('is-shop-locked',!owned);
      const drawerId=pack.getAttribute('aria-controls');
      document.getElementById(drawerId)?.classList.toggle('is-shop-locked',!owned);
      let badge=wrapper?.querySelector(':scope > .collection-pack-lock');
      if(!badge&&wrapper){
        badge=document.createElement('span');badge.className='collection-pack-lock';badge.setAttribute('aria-hidden','true');wrapper.appendChild(badge);
      }
      if(badge){badge.innerHTML=owned?'✓ Owned':'<img src="assets/ui/lock.svg?v=20260927-gold" alt="">Shop';badge.hidden=owned}
    });
    if(!window.TeacherTilesBoardAccessCheck&&!themeChoiceIsOwned(document.body.dataset.theme||'light'))applyTeacherTheme('light');
  };

  const openLockedCollection=pack=>{
    closeShelf();
    window.TeacherTilesShop?.openProduct(COLLECTION_PACK_PRODUCTS[pack.id]||shelfEntitlement(pack));
  };

  const cursorPicker=window.TeacherTilesCursorPicker.create({panel:cursorsPanel,catalog:CURSOR_CATALOG,packs:[{name:'Default',productId:''},{name:'Colored Cursors',productId:CURSOR_COLOR_PACK_PRODUCT_ID},...window.TeacherTilesCursorPacks],owned:cosmeticIsAccessible,active:()=>cursorById(localStorage.getItem(ACTIVE_CURSOR_KEY)||'default').id,apply:applyAppCursor,unlock:product=>{closeShelf();window.TeacherTilesShop?.openProduct(product)}});
  const effectPicker=window.TeacherTilesTileEffects.picker(effectsPanel,product=>{closeShelf();window.TeacherTilesShop?.openProduct(product)});

  const positionThemeFan=()=>{
    if(!activePack||!activeFan||!activeFan.classList.contains('is-open'))return;
    const packRect=activePack.getBoundingClientRect();
    const fanRect=activeFan.getBoundingClientRect();
    const width=fanRect.width||98;
    const height=fanRect.height||318;
    const left=clamp(packRect.left+(packRect.width-width)/2,10,Math.max(10,innerWidth-width-10));
    const top=Math.max(10,packRect.top-height-11);
    activeFan.style.left=`${left}px`;
    activeFan.style.top=`${top}px`;
  };

  const closeThemeFan=()=>{
    if(activePack){
      activePack.classList.remove('is-open');
      activePack.setAttribute('aria-expanded','false');
    }
    if(activeFan){
      activeFan.classList.remove('is-open');
      activeFan.setAttribute('aria-hidden','true');
    }
    activePack=null;
    activeFan=null;
  };

  const toggleThemeFan=pack=>{
    if(pack.dataset.shopLocked==='true'){openLockedCollection(pack);return}
    const fanId=pack.getAttribute('aria-controls');
    const fan=fanId?document.getElementById(fanId):null;
    if(!fan)return;
    if(activePack===pack&&fan.classList.contains('is-open')){
      closeThemeFan();
      return;
    }
    closeThemeFan();
    activePack=pack;
    activeFan=fan;
    pack.classList.add('is-open');
    pack.setAttribute('aria-expanded','true');
    fan.classList.add('is-open');
    fan.setAttribute('aria-hidden','false');
    positionThemeFan();
    requestAnimationFrame(positionThemeFan);
  };

  const closeStickerPack=()=>{
    if(activeStickerPack){
      activeStickerPack.classList.remove('is-open');
      activeStickerPack.setAttribute('aria-expanded','false');
    }
    if(activeStickerDrawer){
      activeStickerDrawer.classList.remove('is-open');
      activeStickerDrawer.setAttribute('aria-hidden','true');
    }
    activeStickerPack=null;
    activeStickerDrawer=null;
  };

  const normalizeStickerSearch=value=>String(value||'').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim();
  const updateStickerSearch=()=>{
    if(stickerPicker){stickerPicker.render();return}
    const query=normalizeStickerSearch(stickerSearch?.value);
    const terms=query.split(/\s+/).filter(Boolean);
    const searching=terms.length>0;
    if(searching)closeStickerPack();
    stickerPanel.classList.toggle('is-searching',searching);
    let resultCount=0;
    stickerPacks.forEach(pack=>{
      const drawerId=pack.getAttribute('aria-controls');
      const drawer=drawerId?document.getElementById(drawerId):null;
      const wrapper=pack.closest('.sticker-pack-wrap');
      const items=drawer?[...drawer.querySelectorAll('.sticker-shelf-item')]:[];
      let packMatches=0;
      items.forEach(item=>{
        const haystack=normalizeStickerSearch(`${item.dataset.stickerName||''} ${item.dataset.stickerTags||''}`);
        const matches=!searching||terms.every(term=>haystack.includes(term));
        item.classList.toggle('is-search-hidden',!matches);
        if(searching&&matches){packMatches++;resultCount++}
      });
      const show=!searching||packMatches>0;
      wrapper?.classList.toggle('is-search-hidden',!show);
      drawer?.classList.toggle('is-search-hidden',!show);
      drawer?.classList.toggle('is-search-open',searching&&show);
      if(drawer)drawer.setAttribute('aria-hidden',searching?String(!show):String(!(drawer===activeStickerDrawer&&drawer.classList.contains('is-open'))));
    });
    if(stickerSearchClear)stickerSearchClear.hidden=!searching;
    if(stickerSearchStatus)stickerSearchStatus.textContent=searching?(resultCount?`${resultCount} ${resultCount===1?'sticker':'stickers'} found`:'No stickers found'):'Search every sticker pack';
    if(searching)requestAnimationFrame(()=>{if(stickerScroll)stickerScroll.scrollLeft=0});
  };

  const clearStickerSearch=({focus=false}={})=>{
    if(stickerSearch)stickerSearch.value='';
    updateStickerSearch();
    if(focus)stickerSearch?.focus();
  };

  const toggleStickerPack=pack=>{
    if(pack.dataset.shopLocked==='true'){openLockedCollection(pack);return}
    if(stickerPanel.classList.contains('is-searching'))return;
    const drawerId=pack.getAttribute('aria-controls');
    const drawer=drawerId?document.getElementById(drawerId):null;
    if(!drawer)return;
    if(activeStickerPack===pack&&drawer.classList.contains('is-open')){
      closeStickerPack();
      return;
    }
    closeStickerPack();
    activeStickerPack=pack;
    activeStickerDrawer=drawer;
    pack.classList.add('is-open');
    pack.setAttribute('aria-expanded','true');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden','false');
    requestAnimationFrame(()=>{
      const left=Math.max(0,pack.parentElement.offsetLeft-12);
      stickerScroll?.scrollTo({left,behavior:'smooth'});
    });
  };

  const syncShelfButtons=()=>{
    themeButton.classList.toggle('is-active',activeShelf==='themes');
    stickerButton.classList.toggle('is-active',activeShelf==='stickers');
    cursorsButton.classList.toggle('is-active',activeShelf==='cursors');
    themeButton.setAttribute('aria-expanded',String(activeShelf==='themes'));
    stickerButton.setAttribute('aria-expanded',String(activeShelf==='stickers'));
    cursorsButton.setAttribute('aria-expanded',String(activeShelf==='cursors'));
    effectsButton.classList.toggle('is-active',activeShelf==='effects');effectsButton.setAttribute('aria-expanded',String(activeShelf==='effects'));
    bottomTray?.classList.toggle('has-shelf-open',Boolean(activeShelf));
    const customize=document.getElementById('customize-toggle');customize?.setAttribute('aria-expanded',String(Boolean(activeShelf)&&activeShelf!=='stickers'));customize?.classList.toggle('is-active',Boolean(activeShelf)&&activeShelf!=='stickers');
  };

  const closeShelf=()=>{
    themePicker?.close();
    cursorPicker.close();
    effectPicker.close();
    if(!activeShelf)return;
    activeShelf=null;
    closeThemeFan();
    closeStickerPack();
    if(stickerSearch)stickerSearch.value='';
    shelf.classList.remove('is-open');
    shelf.inert=true;
    shelf.setAttribute('aria-hidden','true');
    syncShelfButtons();
  };

  const openShelf=type=>{
    if(activeShelf===type)return;
    window.TeacherTilesShelfCategories.refresh();
    themePicker?.close();
    cursorPicker.close();
    effectPicker.close();
    activeShelf=type;
    closeThemeFan();
    if(type!=='stickers')closeStickerPack();
    const themes=type==='themes';
    const stickers=type==='stickers';
    const cursors=type==='cursors';
    effectsPanel.hidden=type!=='effects';effectsPanel.classList.toggle('is-active',type==='effects');shelf.classList.toggle('is-effects-mode',type==='effects');
    themePanel.hidden=!themes;
    stickerPanel.hidden=!stickers;
    cursorsPanel.hidden=!cursors;
    themePanel.classList.toggle('is-active',themes);
    stickerPanel.classList.toggle('is-active',stickers);
    cursorsPanel.classList.toggle('is-active',cursors);
    shelf.classList.toggle('is-sticker-mode',stickers);
    shelf.classList.toggle('is-theme-mode',themes);
    shelf.classList.toggle('is-cursors-mode',cursors);
    title.textContent=themes?(window.TeacherTilesI18n?.t('top.themes')||'Themes'):stickers?(window.TeacherTilesI18n?.t('top.stickers')||'Stickers'):type==='effects'?'Tile Effects':'Cursors';
    shelf.inert=false;
    shelf.classList.add('is-open');
    shelf.setAttribute('aria-hidden','false');
    if(themes)themePicker?.open();
    if(cursors)cursorPicker.open();
    if(type==='effects')effectPicker.open();
    if(stickers){stickerPicker?.render();stickerSearch?.focus({preventScroll:true})}
    syncShelfButtons();
  };

  themeButton.addEventListener('click',e=>{e.stopPropagation();openShelf('themes')});
  stickerButton.addEventListener('click',e=>{e.stopPropagation();if(activeShelf==='stickers')closeShelf();else openShelf('stickers')});
  cursorsButton.addEventListener('click',e=>{e.stopPropagation();openShelf('cursors')});
  effectsButton.addEventListener('click',e=>{e.stopPropagation();openShelf('effects')});
  closeButton.addEventListener('click',closeShelf);
  packs.forEach(pack=>pack.addEventListener('click',e=>{e.stopPropagation();if(requireCosmetic(pack))toggleThemeFan(pack)}));
  stickerPacks.forEach(pack=>pack.addEventListener('click',e=>{e.stopPropagation();if(requireCosmetic(pack))toggleStickerPack(pack)}));
  // The picker binds drag to visible cells. The source drawers stay hidden.
  stickerSearch?.addEventListener('input',()=>{if(stickerPicker)stickerPicker.schedule();else updateStickerSearch()});
  stickerSearch?.addEventListener('keydown',e=>{if(e.key==='Escape'&&stickerSearch.value){e.stopPropagation();clearStickerSearch({focus:true})}});
  stickerSearchClear?.addEventListener('click',()=>clearStickerSearch({focus:true}));
  window.addEventListener('teachertiles:shopownershipchange',()=>{
    syncCollectionOwnership();
    if(!window.TeacherTilesBoardAccessCheck)syncEquippedCosmetics();
  });
  window.addEventListener('teachertiles:accountchange',()=>{
    syncCollectionOwnership();
    syncCosmeticEntitlements();
    if(!window.TeacherTilesBoardAccessCheck)syncEquippedCosmetics();
  });

  document.querySelectorAll('.theme-fan [data-theme-choice]').forEach(card=>{
    card.addEventListener('click',()=>{if(requireCosmetic(card))applyTeacherTheme(card.dataset.themeChoice)});
  });

  shelfScroll?.addEventListener('scroll',positionThemeFan,{passive:true});
  shelfScroll?.addEventListener('wheel',e=>{
    if(shelfScroll.scrollWidth<=shelfScroll.clientWidth)return;
    if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    shelfScroll.scrollLeft+=e.deltaY*(appPreferences.scrollSpeed/100);
    e.preventDefault();
  },{passive:false});

  stickerScroll?.addEventListener('wheel',e=>{
    if(stickerScroll.scrollWidth<=stickerScroll.clientWidth)return;
    if(Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    stickerScroll.scrollLeft+=e.deltaY*(appPreferences.scrollSpeed/100);
    e.preventDefault();
  },{passive:false});

  window.addEventListener('resize',positionThemeFan,{passive:true});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeShelf){closeShelf();document.getElementById('customize-toggle')?.focus()}});
  document.addEventListener('pointerdown',e=>{
    if(!activeShelf||['stickers','themes','cursors','effects'].includes(activeShelf))return;
    const target=e.target;
    if(!(target instanceof Element))return;
    if(target.closest('#asset-shelf,.theme-fan,.workspace-upcoming-controls'))return;
    closeShelf();
  });

  updateThemeControls(document.body.dataset.theme||'light');
  syncCollectionOwnership();
  syncCosmeticEntitlements();
  themePicker=window.createThemePicker({panel:themePanel,packs,usesDarkThemeUI,owns:ownsCosmetic,entitlement:shelfEntitlement,requestAccess:requireCosmetic,apply:applyTeacherTheme,crown:markSubscriptionAccess});
  stickerPicker=window.createStickerPicker({panel:stickerPanel,packs:stickerPacks,search:stickerSearch,clear:stickerSearchClear,status:stickerSearchStatus,shell:shelfShell,bindDrag:setupShelfStickerDrag,owns:ownsCosmetic,require:requireCosmetic,entitlement:shelfEntitlement,place:createStickerModule});
  shelf.inert=true;
}

function createAdditionalStickerPackUi(){
  const shelfRow=document.querySelector('#sticker-shelf-content .sticker-shelf__row');
  const shopGrid=document.querySelector('[data-shop-page="stickers"] .shop-product-grid');
  const sampleClasses=['one','two','three','four'];
  ADDITIONAL_STICKER_PACKS.forEach(pack=>{
    const isImagePack=pack.items.some(item=>Boolean(item.src));
    const isTextPack=pack.items.every(item=>/^[A-Za-z0-9]+$/.test(item.emoji || ''));
    if(shelfRow&&!document.getElementById(`${pack.id}-sticker-pack`)){
      const wrap=document.createElement('div');
      wrap.className='sticker-pack-wrap';
      const button=document.createElement('button');
      button.id=`${pack.id}-sticker-pack`;
      button.className=`theme-pack sticker-pack ${isImagePack?'sticker-pack--image-collection':'sticker-pack--emoji sticker-pack--emoji-collection'}${isTextPack?' sticker-pack--text':''}`;
      button.type='button';
      button.dataset.stickerPack='';
      if(pack.holiday)button.dataset.holiday=pack.holiday;
      button.setAttribute('aria-expanded','false');
      button.setAttribute('aria-controls',`${pack.id}-sticker-drawer`);
      const stack=document.createElement('span');
      stack.className=`sticker-pack__stack ${isImagePack?'sticker-pack__stack--image':'sticker-pack__stack--emoji'}`;
      stack.setAttribute('aria-hidden','true');
      pack.items.slice(0,4).forEach((item,index)=>{
        const sample=document.createElement(isImagePack?'img':'span');
        sample.className=`${isImagePack?'sticker-pack__image-sample':'sticker-pack__emoji-sample'} ${isImagePack?'sticker-pack__image-sample':'sticker-pack__emoji-sample'}--${sampleClasses[index]}`;
        if(isImagePack){sample.src=item.src;sample.alt='';sample.draggable=false}else sample.textContent=item.emoji;
        stack.appendChild(sample);
      });
      const meta=document.createElement('span');
      meta.className='theme-pack__meta';
      const name=document.createElement('strong');
      name.textContent=pack.name;
      const count=document.createElement('small');
      count.dataset.generatedStickerCount=pack.id;
      count.textContent=`${pack.items.length} stickers`;
      meta.append(name,count);
      const chevron=document.createElement('span');
      chevron.className='theme-pack__chevron';
      chevron.setAttribute('aria-hidden','true');
      chevron.textContent='⌃';
      button.append(stack,meta,chevron);
      wrap.appendChild(button);
      const drawer=document.createElement('div');
      drawer.id=`${pack.id}-sticker-drawer`;
      drawer.className=`sticker-pack-drawer${pack.items.length>8?' sticker-pack-drawer--scrollable':''}${isTextPack?' sticker-pack-drawer--text':''}`;
      drawer.setAttribute('aria-hidden','true');
      drawer.setAttribute('role','group');
      drawer.setAttribute('aria-label',`${pack.name} sticker pack`);
      const track=document.createElement('div');
      track.className='sticker-pack-drawer__track';
      track.dataset.generatedStickers=pack.id;
      const hint=document.createElement('span');
      hint.className='sticker-pack-drawer__hint';
      hint.textContent='Drag a sticker onto the board';
      drawer.append(track,hint);
      const anchorId=pack.category==='faces'?'symbols-sticker-pack':'colored-hearts-sticker-pack';
      const anchor=document.getElementById(anchorId)?.closest('.sticker-pack-wrap');
      if(anchor)anchor.before(wrap,drawer);else shelfRow.append(wrap,drawer);
    }
    if(shopGrid&&!shopGrid.querySelector(`[data-shop-product="${pack.productId}"]`)){
      const article=document.createElement('article');
      article.className='shop-product';
      article.dataset.shopProduct=pack.productId;
      article.dataset.shopPrice=String(pack.price);
      if(pack.holiday)article.dataset.shopHoliday=pack.holiday;
      const preview=document.createElement('div');
      preview.className=`shop-product__preview ${isImagePack?'shop-product__preview--image-stickers':'shop-product__preview--emoji'}${isTextPack?' shop-product__preview--text-stickers':''}`;
      preview.setAttribute('aria-hidden','true');
      pack.items.slice(0,4).forEach(item=>{
        const sample=document.createElement(isImagePack?'img':'span');
        if(isImagePack){sample.src=item.src;sample.alt='';sample.draggable=false}else sample.textContent=item.emoji;
        preview.appendChild(sample);
      });
      const body=document.createElement('div');
      body.className='shop-product__body';
      const copy=document.createElement('div');
      const type=document.createElement('span');
      type.className='shop-product__type';
      type.textContent='STICKER PACK';
      const title=document.createElement('h3');
      title.textContent=pack.name;
      const description=document.createElement('p');
      description.textContent=pack.description;
      copy.append(type,title,description);
      const buy=document.createElement('button');
      buy.className='shop-buy';
      buy.type='button';
      buy.dataset.shopBuy='';
      const coin=document.createElement('span');
      coin.className='shop-coin-icon shop-coin-icon--small';
      coin.setAttribute('aria-hidden','true');
      const coinImage=document.createElement('img');
      coinImage.src='assets/shop/coin.png';
      coinImage.alt='';
      coin.appendChild(coinImage);
      const price=document.createElement('strong');
      price.textContent=String(pack.price);
      buy.append(coin,price);
      body.append(copy,buy);
      article.append(preview,body);
      const anchorProduct=pack.category==='faces'?'sticker-symbols':'sticker-colored-hearts';
      const anchor=shopGrid.querySelector(`[data-shop-product="${anchorProduct}"]`);
      if(anchor)anchor.before(article);else shopGrid.appendChild(article);
    }
  });
}

function syncStickerShopPackCounts(){
  const productToPack=new Map(Object.entries(COLLECTION_PACK_PRODUCTS).map(([packId,productId])=>[productId,packId]));
  document.querySelectorAll('.shop-product[data-shop-product^="sticker-"]').forEach(product=>{
    const packId=productToPack.get(product.dataset.shopProduct||'');
    const packButton=packId?document.getElementById(packId):null;
    const drawerId=packButton?.getAttribute('aria-controls')||'';
    const stickerCount=drawerId?document.getElementById(drawerId)?.querySelectorAll('.sticker-shelf-item').length:0;
    const preview=product.querySelector('.shop-product__preview');
    if(!preview||!stickerCount)return;
    let badge=preview.querySelector('.shop-sticker-count');
    if(!badge){badge=document.createElement('span');badge.className='shop-sticker-count';preview.appendChild(badge)}
    badge.textContent=String(stickerCount);
    badge.title=`${stickerCount} sticker${stickerCount===1?'':'s'} in this pack`;
  });
}

function populateGeneratedStickerPacks(){
  createAdditionalStickerPackUi();
  const makeStickerButton=({emoji='',src='',name,tags='',family,variants})=>{
    const button=document.createElement('button');
    const isText=!src&&/^[A-Za-z0-9]+$/.test(emoji);
    const isFlag=/flagcdn\.io\/flags\//i.test(src);
    button.className=`sticker-shelf-item ${src?(isFlag?'sticker-shelf-item--flag':'sticker-shelf-item--image'):'sticker-shelf-item--emoji'}${isText?' sticker-shelf-item--text':''}`;
    button.type='button';
    if(src)button.dataset.stickerSrc=src;
    else button.dataset.stickerEmoji=emoji;
    button.dataset.stickerName=name;
    button.stickerFamily=family;
    button.stickerVariants=variants;
    if(tags)button.dataset.stickerTags=tags;
    button.setAttribute('aria-label',`Drag ${name} sticker onto the board`);
    if(src){
      const image=document.createElement('img');
      image.loading='lazy';
      image.decoding='async';
      image.src=src;
      image.alt='';
      image.draggable=false;
      button.appendChild(image);
    }else{
      const glyph=document.createElement('span');
      glyph.className=`sticker-shelf-emoji${isText?' sticker-shelf-emoji--text':''}`;
      glyph.setAttribute('aria-hidden','true');
      glyph.textContent=emoji;
      button.appendChild(glyph);
    }
    return button;
  };
  const fill=(key,items)=>{
    const track=document.querySelector(`[data-generated-stickers="${key}"]`);
    if(!track||track.childElementCount)return;
    track.append(...items.map(makeStickerButton));
    const count=document.querySelector(`[data-generated-sticker-count="${key}"]`);
    if(count)count.textContent=`${items.length} sticker${items.length===1?'':'s'}`;
  };

  for(const pack of window.TeacherTilesGeneratedStickerPacks) fill(pack.id,pack.items);
  ADDITIONAL_STICKER_PACKS.forEach(pack=>fill(pack.id,pack.items.map(item=>({...item,tags:`${item.tags||''} ${pack.tags}`.trim()}))));

  syncStickerShopPackCounts();
}

function setupCustomizeLauncher(){
  const toggle=document.getElementById('customize-toggle');
  const shelf=document.getElementById('asset-shelf');
  const tabs=document.createElement('nav');tabs.className='collection-category-tabs';tabs.setAttribute('aria-label','Customization categories');
  for(const [id,label] of [['theme-shelf-toggle','Themes'],['cursors-shelf-toggle','Cursors'],['tile-effects-shelf-toggle','Tile Effects']]){
    const button=document.getElementById(id);button.className='collection-category-tab';
    button.querySelector('.upcoming-control__tooltip').remove();
    const text=document.createElement('span');text.textContent=label;button.append(text);tabs.append(button);
  }
  shelf.querySelector('.asset-shelf__header').after(tabs);
  const stickers=document.getElementById('sticker-shelf-toggle');stickers.classList.remove('shelf-launch-control');
  (document.getElementById('gadgets-toggle')||document.getElementById('shop-toggle')).before(stickers);
  document.getElementById('customize-launch-menu').hidden=true;
  toggle.setAttribute('aria-controls','asset-shelf');
  toggle.addEventListener('click',event=>{event.stopPropagation();if(shelf.classList.contains('is-open')&&!shelf.classList.contains('is-sticker-mode'))document.getElementById('asset-shelf-close').click();else document.getElementById('theme-shelf-toggle').click()});
}

;
// Measure in layout pixels so board zoom and fullscreen use the same safe content area.
function flashcardContentBox(card){
  const style=getComputedStyle(card);
  return {width:Math.max(1,card.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)),height:Math.max(1,card.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom))};
}

function shuffleFlashcardDeck(values){
  const deck=[...values];
  for(let index=deck.length-1;index>0;index--){
    const swap=Math.floor(Math.random()*(index+1));
    [deck[index],deck[swap]]=[deck[swap],deck[index]];
  }
  return deck;
}

function bindFlashcardAutoFit(m,card,fit){
  let settleFrame=0;
  let finalFrame=0;
  const queue=()=>{
    cancelAnimationFrame(settleFrame);
    cancelAnimationFrame(finalFrame);
    settleFrame=requestAnimationFrame(()=>{
      finalFrame=requestAnimationFrame(()=>{
        settleFrame=0;
        finalFrame=0;
        if(m.isConnected)fit();
      });
    });
  };
  const ro=new ResizeObserver(queue);
  ro.observe(card);
  const onFontsLoaded=()=>queue();
  document.fonts?.addEventListener?.('loadingdone',onFontsLoaded);
  document.fonts?.ready?.then(()=>{if(m.isConnected)queue()});
  const priorAfterResize=m._afterModuleResize;
  m._afterModuleResize=()=>{priorAfterResize?.();queue()};
  queue();
  return()=>{
    ro.disconnect();
    cancelAnimationFrame(settleFrame);
    cancelAnimationFrame(finalFrame);
    document.fonts?.removeEventListener?.('loadingdone',onFontsLoaded);
  };
}

function createFlashcardCompletePopup(card,onShuffle){
  const popup=document.createElement('span');
  popup.className='flashcard-complete';
  popup.hidden=true;
  popup.setAttribute('aria-live','polite');
  popup.innerHTML='<strong>Complete!</strong><span class="flashcard-shuffle" role="button" tabindex="0">Shuffle</span>';
  const shuffleButton=popup.querySelector('.flashcard-shuffle');
  const shuffle=event=>{
    event?.preventDefault();
    event?.stopPropagation();
    onShuffle();
  };
  popup.addEventListener('pointerdown',event=>event.stopPropagation());
  popup.addEventListener('click',event=>event.stopPropagation());
  shuffleButton.addEventListener('click',shuffle);
  shuffleButton.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){
      shuffle(event);
    }
  });
  card.appendChild(popup);
  return{
    show({celebrate=true}={}){
      const fresh=popup.hidden;
      popup.hidden=false;
      if(fresh&&celebrate){window.TeacherTilesImpact?.('sets');const tile=card.closest('.module');if(tile){launchConfetti(tile);playUiSfx('tile-effect',1,tile);}}
      card.classList.add('is-complete');
    },
    hide(){
      popup.hidden=true;
      card.classList.remove('is-complete');
    },
    remove(){popup.remove()}
  };
}

;
(() => {
  'use strict';let serial=0;
  window.setupFlashcardWordDrawer=(m,{button,drawer,closeButton,options,render})=>{
    const life=new AbortController(),events={signal:life.signal};
    const settings=document.createElement('div');settings.className='tile-settings-panel';settings.hidden=true;
    const title=document.createElement('strong');title.textContent='Tile Settings';
    const launch=document.createElement('button');launch.type='button';launch.className='flashcard-words-open';
    launch.innerHTML='<span>Choose Words</span><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>';
    launch.setAttribute('aria-expanded','false');launch.setAttribute('aria-haspopup','dialog');
    settings.append(title,launch);drawer.before(settings);
    button.classList.add('tile-settings-toggle');button.setAttribute('aria-expanded','false');
    drawer.classList.add('flashcard-word-drawer');drawer.setAttribute('popover','manual');drawer.setAttribute('role','dialog');drawer.setAttribute('aria-label','Choose Words');drawer.id=`flashcard-word-drawer-${++serial}`;launch.setAttribute('aria-controls',drawer.id);
    const content=drawer.firstElementChild;content.classList.add('flashcard-word-drawer__content');
    const header=content.firstElementChild;header.classList.add('flashcard-word-drawer__header');header.querySelector('span').textContent='Choose Words';
    closeButton.setAttribute('aria-label','Close Choose Words');closeButton.classList.add('flashcard-word-drawer__close');
    const back=document.createElement('button');back.type='button';back.className='flashcard-word-drawer__back';back.setAttribute('aria-label','Back to Tile Settings');back.title='Back to Tile Settings';back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m14 5-7 7 7 7"/></svg>';header.prepend(back);
    const actions=content.querySelector('[class$="-settings-actions"]');actions.classList.add('flashcard-word-drawer__actions');
    const search=document.createElement('input');search.type='search';search.className='flashcard-word-drawer__search';search.placeholder='Find a word…';search.setAttribute('aria-label','Find a word');options.before(search);
    options.classList.add('flashcard-word-drawer__options');
    const empty=document.createElement('p');empty.className='flashcard-word-drawer__empty';empty.textContent='No matching words';empty.hidden=true;options.after(empty);
    const filter=()=>{const term=search.value.trim().toLocaleLowerCase();let found=0;for(const word of options.children){word.hidden=!word.textContent.toLocaleLowerCase().includes(term);if(!word.hidden)found++}empty.hidden=found>0};
    const observer=new MutationObserver(filter);observer.observe(options,{childList:true});search.addEventListener('input',filter,events);
    function close(focus=false){if(drawer.matches(':popover-open'))drawer.hidePopover();drawer.hidden=true;launch.setAttribute('aria-expanded','false');if(focus&&m.isConnected)button.focus({preventScroll:true})}
    function openSettings(){close();settings.hidden=false;button.setAttribute('aria-expanded','true');m.classList.add('has-tile-settings-open');m._positionTileSettings?.()}
    button.addEventListener('click',()=>{if(settings.hidden)openSettings();else{settings.hidden=true;button.setAttribute('aria-expanded','false');m.classList.remove('has-tile-settings-open')}},events);
    launch.addEventListener('click',()=>{
      settings.hidden=true;button.setAttribute('aria-expanded','false');m.classList.remove('has-tile-settings-open');
      document.dispatchEvent(new CustomEvent('teachertiles:word-drawer-open',{detail:m}));
      render();search.value='';filter();options.scrollTop=0;drawer.hidden=false;drawer.showPopover();launch.setAttribute('aria-expanded','true');search.focus({preventScroll:true});
    },events);
    back.addEventListener('click',()=>{openSettings();launch.focus({preventScroll:true})},events);
    closeButton.addEventListener('click',()=>close(true),events);
    drawer.addEventListener('wheel',e=>e.stopPropagation(),{...events,passive:true});
    drawer.addEventListener('pointerdown',e=>e.stopPropagation(),events);
    drawer.addEventListener('click',e=>{
      const word=e.target.closest('[aria-pressed]'),bulk=e.target.closest('[class$="-enable-all"],[class$="-disable-all"]');
      if(!word&&!bulk)return;const name=word?.textContent;
      queueMicrotask(()=>{filter();if(word&&e.detail===0)[...options.children].find(el=>el.textContent===name)?.focus({preventScroll:true});notifyBoardChanged('flashcard-word-selection')});
    },events);
    document.addEventListener('pointerdown',e=>{if(!drawer.hidden&&!drawer.contains(e.target)&&!launch.contains(e.target))close()},events);
    document.addEventListener('keydown',e=>{if(!drawer.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}},events);
    document.addEventListener('teachertiles:word-drawer-open',e=>{if(e.detail!==m)close()},events);
    const deactivate=m._deactivate;m._deactivate=()=>{close();deactivate?.()};
    const cleanup=m._cleanup;m._cleanup=()=>{close();life.abort();observer.disconnect();cleanup?.()};
  };
})();

;
function makeBoardObjectId(){
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
  return`obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
}

function ensureBoardObjectId(m){
  if(!m.dataset.boardObjectId)m.dataset.boardObjectId=makeBoardObjectId();
  return m.dataset.boardObjectId;
}

function boardTypeAvailable(type){
  return type==='sticker'||Boolean(document.getElementById(`${type}-template`));
}

function boardStickerAvailable(sticker){
  if(!sticker||typeof sticker!=='object')return false;
  const wantedEmoji=String(sticker.emoji||'');
  const wantedSrc=String(sticker.src||'');
  if(!wantedEmoji&&!wantedSrc)return false;
  return[...document.querySelectorAll('[data-sticker-src],[data-sticker-emoji]')].some(item=>{
    if(wantedEmoji&&String(item.dataset.stickerEmoji||'')===wantedEmoji)return true;
    if(wantedSrc&&String(item.dataset.stickerSrc||'')===wantedSrc)return true;
    return false;
  });
}

function captureBoardDataset(m){
  const data={};
  for(const [key,value] of Object.entries(m.dataset)){
    if(['type','boardObjectId','stickerDragReady'].includes(key))continue;
    data[key]=value;
  }
  return data;
}

function restoreBoardDataset(m,dataset){
  if(!dataset||typeof dataset!=='object')return;
  for(const [key,value] of Object.entries(dataset)){
    if(key==='type'||key==='boardObjectId')continue;
    m.dataset[key]=String(value);
  }
}

function captureBoardFields(m){
  return[...m.querySelectorAll('input,textarea,select')].map((field,index)=>{
    if(field instanceof HTMLInputElement&&field.type==='file')return null;
    const saved={index,value:field.value};
    if('checked'in field)saved.checked=Boolean(field.checked);
    return saved;
  }).filter(Boolean);
}

function restoreBoardFields(m,fields,{dispatch=false}={}){
  if(!Array.isArray(fields))return;
  const controls=[...m.querySelectorAll('input,textarea,select')];
  for(const saved of fields){
    const field=controls[saved.index];
    if(!field||(field instanceof HTMLInputElement&&field.type==='file'))continue;
    if(typeof saved.value==='string')field.value=saved.value;
    if(saved.checked!==undefined&&'checked'in field)field.checked=Boolean(saved.checked);
    if(dispatch){
      field.dispatchEvent(new Event('input',{bubbles:true}));
      field.dispatchEvent(new Event('change',{bubbles:true}));
    }
  }
}

function captureBoardEditables(m){
  return[...m.querySelectorAll('[contenteditable]:not([contenteditable="false"])')].map((el,index)=>({index,html:el.innerHTML}));
}

function restoreBoardEditables(m,editables,{dispatch=false}={}){
  if(!Array.isArray(editables))return;
  const elements=[...m.querySelectorAll('[contenteditable]:not([contenteditable="false"])')];
  for(const saved of editables){
    const el=elements[saved.index];
    if(!el)continue;
    el.innerHTML=typeof saved.html==='string'?saved.html:'';
    if(dispatch)el.dispatchEvent(new Event('input',{bubbles:true}));
  }
}

function captureBoardClasses(m){
  return[...m.classList].filter(name=>
    !BOARD_TRANSIENT_CLASSES.has(name)&&
    name!=='module'&&
    !name.endsWith('-module')
  );
}

function applyBoardPreSetupState(m,state){
  if(!state)return;
  if(state.id)m.dataset.boardObjectId=state.id;
  restoreBoardDataset(m,state.dataset);
  if(m.dataset.type==='boombox'&&!m.dataset.tileSkin){
    const legacyStyle=m.dataset.playerStyle||state.special?.playerStyle||'';
    const legacySkinId={vinyl:'soundscapes-vinyl',music:'soundscapes-music-player',ipod:'soundscapes-ipod'}[legacyStyle]||'';
    const legacySkin=legacySkinId?tileSkinById(legacySkinId):null;
    if(legacySkin&&tileSkinIsOwned(legacySkin))m.dataset.tileSkin=legacySkinId;
  }
  if(m.dataset.type==='boombox')delete m.dataset.playerStyle;
  for(const cls of Array.isArray(state.classes)?state.classes:[]){
    if(!BOARD_TRANSIENT_CLASSES.has(cls))m.classList.add(cls);
  }
  restoreBoardFields(m,state.fields,{dispatch:false});
  restoreBoardEditables(m,state.editables,{dispatch:false});
}

function applyBoardPostSetupState(m,state,{live=false}={}){
  if(!m||!state)return;
  // Setup routines may establish their own default data attributes while they
  // wire controls. Reapply the saved customization after setup so colors,
  // fonts, layouts, styles, and other dataset-backed choices always survive.
  restoreBoardDataset(m,state.dataset);
  if(m.dataset.type==='boombox')delete m.dataset.playerStyle;
  restoreBoardFields(m,state.fields,{dispatch:true});
  restoreBoardEditables(m,state.editables,{dispatch:true});

  if(live&&m._resumeMirrorState){
    m._resumeMirrorState(state.special);
  }else if(state.special&&typeof m._boardSetState==='function'){
    try{m._boardSetState(state.special)}catch(error){console.warn('TeacherTiles could not restore module state',state.type,error)}
  }
  if(state.timer&&typeof m._boardTimerSetState==='function'){
    try{m._boardTimerSetState(state.timer)}catch(error){console.warn('TeacherTiles could not restore timer state',error)}
  }

  if(m.dataset.type==='sticker'){
    delete m.dataset.tilePinned;delete m.dataset.pinScreenX;delete m.dataset.pinScreenY;
    m.classList.remove('is-tile-pinned','is-tabbed-tile');
  }else if(state.tabs)window.TeacherTilesTabs?.restore(m,state.tabs);
  if(state.transform)applyModuleTransform(m,state.transform);
  if(state.zIndex!==undefined&&Number.isFinite(Number(state.zIndex))){
    const saved=Math.max(1,Math.round(Number(state.zIndex)));
    if(m.dataset.type==='sticker'){
      const local=saved>=STICKER_Z_BASE?saved-STICKER_Z_BASE:saved;
      stickerZ=Math.max(stickerZ,local);
      m.style.zIndex=String(STICKER_Z_BASE+local);
    }else{
      const local=Math.min(STICKER_Z_BASE-1,saved);
      tileZ=Math.max(tileZ,local);
      m.style.zIndex=String(local);
    }
  }

  disableModuleSpellcheck(m);
  syncTilePinControl(m);
  syncTileLockControl(m);
  if(isTilePinned(m)){
    delete m.dataset.pinBaseScale;
    syncPinnedTileToCamera(m);
  }
  layoutTileOptionControls(m);
  // Skin-derived geometry must follow the selected skin, not a previous snapshot.
  if(m.dataset.type==='christmastimer'){TeacherTilesChristmasTimer.render(m);m._afterModuleResize?.();}
}

// Deactivation can stop timers, close editors or reset a tile's working state.
// Save the original content while tracking placement separately during the lock.
function rememberLockedTile(m,original){
  const saved=structuredClone(original||serializeBoardModule(m));
  if(!saved)return;
  if(saved.timer?.running){
    saved.timer.running=false;
    saved.timer.endAt=0;
    if(saved.classes)saved.classes=saved.classes.filter(name=>name!=='is-running');
  }
  m._planSnapshot=saved;
}

function lockedTileSnapshot(m){
  const saved=structuredClone(m._planSnapshot);
  saved.id=ensureBoardObjectId(m);
  saved.transform=captureModuleTransform(m);
  saved.zIndex=Number(m.style.zIndex)||0;
  saved.dataset??={};
  for(const key of ['snapGroup','pinScreenX','pinScreenY','pinBaseScale']){
    if(m.dataset[key]===undefined)delete saved.dataset[key];
    else saved.dataset[key]=m.dataset[key];
  }
  return window.TeacherTilesTabs?.capture(m,saved)||saved;
}

function restoreUnlockedTile(m){
  if(!m._planSnapshot)return;
  const saved=lockedTileSnapshot(m);
  delete m._planSnapshot;
  // Leave unchanged editors and media in place. Only reapply values that
  // drifted during deactivation or while a cached board was loading.
  withBoardChangesSuspended(()=>{
    const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
    restoreBoardDataset(m,saved.dataset);
    if(saved.fields&&changed(saved.fields,captureBoardFields(m)))restoreBoardFields(m,saved.fields,{dispatch:true});
    if(saved.editables&&changed(saved.editables,captureBoardEditables(m)))restoreBoardEditables(m,saved.editables,{dispatch:true});
    if(saved.special&&m._boardSetState&&changed(saved.special,m._boardGetState?.()))m._boardSetState(saved.special);
    if(saved.timer&&m._boardTimerSetState)m._boardTimerSetState(saved.timer);
  });
}

function serializeBoardModule(m){
  if(m._planSnapshot)return lockedTileSnapshot(m);
  const type=m.dataset.type||'';
  if(!type||!boardTypeAvailable(type))return null;
  const id=ensureBoardObjectId(m);
  const base={
    id,
    schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
    type,
    transform:captureModuleTransform(m),
    zIndex:Number(m.style.zIndex)||0,
    dataset:captureBoardDataset(m),
    fields:captureBoardFields(m),
    editables:captureBoardEditables(m),
    classes:captureBoardClasses(m)
  };

  if(type==='sticker'){
    base.sticker={
      src:m.dataset.stickerSrc||m.querySelector('.sticker-visual img')?.getAttribute('src')||'',
      emoji:m.dataset.stickerEmoji||m.querySelector('.sticker-emoji')?.textContent||'',
      name:m.dataset.stickerName||m.getAttribute('aria-label')?.replace(/\s+sticker$/i,'')||'Sticker',
      aspect:Number(m.dataset.stickerAspect)||m._stickerRatio||1
    };
  }

  if(typeof m._boardGetState==='function'){
    try{base.special=m._boardGetState()}catch(error){console.warn('TeacherTiles could not capture module state',type,error)}
  }
  if(typeof m._boardTimerGetState==='function'){
    try{base.timer=m._boardTimerGetState()}catch(error){console.warn('TeacherTiles could not capture timer state',error)}
  }

  return window.TeacherTilesTabs?.capture(m,base)||base;
}

function buildBoardPreview(objects){
  const list=(Array.isArray(objects)?objects:[]).filter(Boolean).slice(0,48);
  if(!list.length)return[];
  const boxes=list.map(object=>{
    const t=object.transform||{};
    return{
      object,
      left:Number(t.left)||0,
      top:Number(t.top)||0,
      width:Math.max(24,(Number(t.width)||160)*(Number(t.uniformScale)||1)),
      height:Math.max(24,(Number(t.height)||120)*(Number(t.uniformScale)||1))
    };
  });
  let minX=Math.min(...boxes.map(box=>box.left));
  let minY=Math.min(...boxes.map(box=>box.top));
  let maxX=Math.max(...boxes.map(box=>box.left+box.width));
  let maxY=Math.max(...boxes.map(box=>box.top+box.height));
  const pad=Math.max(120,Math.max(maxX-minX,maxY-minY)*.08);
  minX-=pad;minY-=pad;maxX+=pad;maxY+=pad;
  let spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY);
  const previewAspect=16/10,contentAspect=spanX/spanY;
  if(contentAspect>previewAspect){
    const fittedHeight=spanX/previewAspect;
    minY-=(fittedHeight-spanY)/2;
    spanY=fittedHeight;
  }else{
    const fittedWidth=spanY*previewAspect;
    minX-=(fittedWidth-spanX)/2;
    spanX=fittedWidth;
  }

  return boxes.map(({object,left,top,width,height})=>({
    type:object.type,
    x:clamp((left-minX)/spanX,0,1),
    y:clamp((top-minY)/spanY,0,1),
    w:clamp(width/spanX,.001,1),
    h:clamp(height/spanY,.001,1),
    zIndex:Number(object.zIndex)||0,
    emoji:object.sticker?.emoji||'',
    src:object.sticker?.src&&!String(object.sticker.src).startsWith('data:')?object.sticker.src:''
  }));
}

function captureTeacherTilesBoard(){
  // The display tab continues to own autosave while its workspace is projected.
  const projected=window.TeacherTilesMirror?.snapshot();
  if(projected)return projected;
  const objects=[...workspace.querySelectorAll('.module')].map(serializeBoardModule).filter(Boolean);
  objects.push(...unrestoredBoardObjects);
  return{
    schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
    theme:activeBoardTheme||'light',
    camera:{x:boardCamera.x,y:boardCamera.y,scale:boardCamera.scale},
    frames:boardFrames.map(frame=>({...frame})),
    preferences:boardPreferenceSnapshot(),
    calendarEvents:getStoredCalendarEvents(),
    objects,
    preview:buildBoardPreview(objects)
  };
}

function clearTeacherTilesBoard(retained){
  window.TeacherTilesGadgets?.close();
  clearSelection();
  unrestoredBoardObjects=[];
  boardFrames=[];
  renderBoardFrames();
  for(const m of [...workspace.querySelectorAll('.module')]){
    if(retained?.get(m.dataset.boardObjectId)===m)continue;
    try{m._cleanup?.()}catch{}
    m.remove();
  }
  workspace.querySelectorAll('.board-drawing-canvas').forEach(canvas=>canvas.remove());
  undoStack.splice(0,undoStack.length);
  redoStack.splice(0,redoStack.length);
  tileZ=10;
  stickerZ=10;
  updateWorkspaceEmptyState();
}

function restoreTeacherTilesBoardObject(state){
  if(!state||!boardTypeAvailable(state.type))return null;
  const t=state.transform||{};
  if(state.type==='sticker'){
    const sticker=state.sticker||{};
    if(!boardStickerAvailable(sticker))return null;
    const centerX=(Number(t.left)||BOARD_WIDTH/2)+(Number(t.width)||180)/2;
    const centerY=(Number(t.top)||BOARD_HEIGHT/2)+(Number(t.height)||180)/2;
    const clientX=boardCamera.x+centerX*boardCamera.scale;
    const clientY=boardCamera.y+centerY*boardCamera.scale;
    const m=createStickerModule({
      src:sticker.src||'',
      emoji:sticker.emoji||'',
      name:sticker.name||'Sticker',
      aspect:Number(sticker.aspect)||1
    },clientX,clientY,{record:false,animate:false,objectId:state.id||makeBoardObjectId()});
    if(!m)return null;
    applyBoardPreSetupState(m,state);
    applyBoardPostSetupState(m,state);
    return m;
  }

  const x=(Number(t.left)||BOARD_WIDTH/2)+(Number(t.width)||320)/2;
  const y=(Number(t.top)||BOARD_HEIGHT/2)+18;
  return createModule(state.type,x,y,{record:false,boardState:state});
}

function loadTeacherTilesBoard(snapshot,{liveMedia}={}){
  const checked=window.TeacherTilesBoardAccessCheck?.(snapshot);
  if(checked===false)return {locked:true};
  if(checked&&typeof checked==='object')snapshot=checked;
  const data=snapshot&&typeof snapshot==='object'?snapshot:{};
  const removedObjectIds=[];
  withBoardChangesSuspended(()=>{
    if(liveMedia){
      const ids=new Map(data.objects?.map(o=>[o.id,o.type])||[]);
      for(const [id,m] of liveMedia)if(!m.isConnected||ids.get(id)!==m.dataset.type)liveMedia.delete(id);
    }
    clearTeacherTilesBoard(liveMedia);
    if(data.preferences&&typeof data.preferences==='object')applyAppPreferences(data.preferences,{persist:true,notify:false,applyView:false});
    applyTeacherTheme(TEACHERTILES_THEMES.has(data.theme)?data.theme:'light',{persist:false,restoring:true});
    if(Array.isArray(data.calendarEvents)){
      try{localStorage.setItem(CALENDAR_STORAGE_KEY,JSON.stringify(data.calendarEvents))}catch{}
    }

    const camera=data.camera||{};
    boardCamera.scale=clamp(Number(camera.scale)||1,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
    boardCamera.x=Number.isFinite(Number(camera.x))?Number(camera.x):(innerWidth-BOARD_WIDTH*boardCamera.scale)/2;
    boardCamera.y=Number.isFinite(Number(camera.y))?Number(camera.y):(innerHeight-BOARD_HEIGHT*boardCamera.scale)/2;
    applyBoardCamera();
    boardFrames=normalizeBoardFrames(data.frames);
    renderBoardFrames();

    for(const object of Array.isArray(data.objects)?data.objects:[]){
      if(!boardTypeAvailable(object?.type)){
        unrestoredBoardObjects.push(object);
        if(object?.id)removedObjectIds.push(object.id);
        continue;
      }
      try{
        const live=liveMedia?.get(object.id);
        if(live){
          applyBoardPostSetupState(live,object,{live:true});
          continue;
        }
        const restored=restoreTeacherTilesBoardObject(object);
        if(!restored&&object?.id){removedObjectIds.push(object.id);unrestoredBoardObjects.push(object)}
      }catch(error){
        console.warn('TeacherTiles skipped a saved board object',object?.type,error);
        unrestoredBoardObjects.push(object);
        if(object?.id)removedObjectIds.push(object.id);
      }
    }
    normalizeSnapGroups();
    clearSelection();
    undoStack.splice(0,undoStack.length);
    redoStack.splice(0,redoStack.length);
    updateWorkspaceEmptyState();
  });
  window.dispatchEvent(new CustomEvent('teachertiles:boardloaded',{detail:{removedObjectIds}}));
  return{removedObjectIds};
}

function blankTeacherTilesBoard(){
  const scale=clamp((Number(appPreferences.defaultViewSize)||100)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  return{
    schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
    theme:'light',
    camera:{
      x:(innerWidth-BOARD_WIDTH*scale)/2,
      y:(innerHeight-BOARD_HEIGHT*scale)/2,
      scale
    },
    frames:[],
    preferences:boardPreferenceSnapshot(),
    calendarEvents:[],
    objects:[],
    preview:[]
  };
}
