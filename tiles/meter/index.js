(() => {
  'use strict';
  const format=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function normalize(raw={}){
    if(!raw||typeof raw!=='object')raw={};
    const goal=Number.isFinite(Number(raw.goal))&&Number(raw.goal)>0?clamp(Number(raw.goal),.01,1000000):100;
    return {title:String(raw.title||'Our Goal').slice(0,100),showGoalTitle:raw.showGoalTitle!==false,goal,value:clamp(Number(raw.value)||0,0,goal),style:raw.style==='square'?'square':'thermometer',color:/^#[0-9a-f]{6}$/i.test(raw.color||'')?raw.color:'#549de3'};
  }
  let artworkId=0;
  function artwork(tile,state){
    const track=tile.querySelector('.meter-track');
    let svg=track.querySelector('.meter-art');
    if(!svg){
      const id='standalone-meter-'+(++artworkId);
      svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.classList.add('meter-art');svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','none');
      svg.innerHTML=`<defs><clipPath id="${id}"><path class="meter-silhouette"/></clipPath><linearGradient id="${id}-glass" x2="1" y2="1"><stop stop-color="var(--meter-glass-top)"/><stop offset="1" stop-color="var(--meter-glass-bottom)"/></linearGradient><linearGradient id="${id}-water" x2=".5" y2="1"><stop stop-color="var(--meter-light)"/><stop offset=".42" stop-color="var(--meter-color)"/><stop offset="1" stop-color="var(--meter-deep)"/></linearGradient><pattern id="${id}-bubbles" width="150" height="160" patternUnits="userSpaceOnUse"><circle cx="22" cy="120" r="4" fill="#fff" opacity=".32"/><circle cx="88" cy="65" r="3" fill="#fff" opacity=".25"/><circle cx="120" cy="140" r="5" fill="#fff" opacity=".24"/><circle cx="54" cy="30" r="2" fill="#fff" opacity=".3"/></pattern><clipPath id="${id}-liquid-window"><rect class="meter-bubble-window"/></clipPath></defs><path class="meter-shell" fill="url(#${id}-glass)"/><g clip-path="url(#${id})"><g class="meter-water"><rect class="meter-water-level" fill="url(#${id}-water)"/><path class="meter-wave" fill="var(--meter-light)"/><path class="meter-water-shine" fill="#ffffff" opacity=".13"/><g clip-path="url(#${id}-liquid-window)"><rect class="meter-bubbles" fill="url(#${id}-bubbles)"/></g><path class="meter-fill-line" fill="none"/></g><path class="meter-glass-shine" fill="white" opacity=".45"/></g><path class="meter-rim" fill="none"/>`;
      track.prepend(svg);
    }
    const width=track.clientWidth||300,height=track.clientHeight||360;
    const inset=5,cx=width/2,bottom=height-inset;
    let path,shineX,readoutWidth=width*.5;
    if(state.style==='square'){
      const r=Math.min(30,width*.09,height*.09),right=width-inset;
      path=`M${inset+r} ${inset}H${right-r}Q${right} ${inset} ${right} ${inset+r}V${bottom-r}Q${right} ${bottom} ${right-r} ${bottom}H${inset+r}Q${inset} ${bottom} ${inset} ${bottom-r}V${inset+r}Q${inset} ${inset} ${inset+r} ${inset}Z`;
      shineX=inset+width*.04;
    }else{
      const radius=Math.min(width*.43,height*.18),stem=radius*.72,cy=bottom-radius,neck=cy-Math.sqrt(radius*radius-stem*stem);
      path=`M${cx-stem} ${inset+stem}A${stem} ${stem} 0 0 1 ${cx+stem} ${inset+stem}V${neck}A${radius} ${radius} 0 1 1 ${cx-stem} ${neck}Z`;
      shineX=cx-stem+9;readoutWidth=stem*1.6;
    }
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    for(const el of svg.querySelectorAll('.meter-silhouette,.meter-shell,.meter-rim'))el.setAttribute('d',path);
    const top=bottom-(height-inset*2)*state.value/state.goal;
    const water=svg.querySelector('.meter-water-level');
    water.setAttribute('x',0);water.setAttribute('y',0);water.setAttribute('width',width);water.setAttribute('height',height);
    for(const el of svg.querySelectorAll('.meter-bubble-window,.meter-bubbles')){el.setAttribute('x',0);el.setAttribute('y',0);el.setAttribute('width',width);el.setAttribute('height',el.classList.contains('meter-bubbles')?height+160:height);}
    let wave=`M-48 0`;
    for(let x=-48;x<width+48;x+=48)wave+=`q12 -6 24 0t24 0`;
    wave+=`V10H-48Z`;svg.querySelector('.meter-wave').setAttribute('d',wave);
    svg.querySelector('.meter-fill-line').setAttribute('d',`M0 0H${width}`);
    svg.querySelector('.meter-water-shine').setAttribute('d',`M${width*.2} 12h${width*.09}v${height}h-${width*.09}Z`);
    svg.querySelector('.meter-glass-shine').setAttribute('d',`M${shineX} ${inset+26}q${width*.025} -6 ${width*.04} 0v${height*.42}q-${width*.02} 8 -${width*.04} 0Z`);
    track.style.setProperty('--meter-surface-y',top+'px');
    const digits=Math.max(2,format.format(state.value).length);
    track.style.setProperty('--meter-number-size',Math.max(18,Math.min(88,readoutWidth/(digits*.62)))+'px');
  }
  function render(tile,state){
    tile.dataset.meterStyle=state.style;
    tile.classList.toggle('has-meter-fill',state.value>0);
    tile.style.setProperty('--meter-fill',(state.value/state.goal*100)+'%');
    tile.style.setProperty('--meter-color',state.color);
    tile.style.setProperty('--meter-label-space',Math.max(46,format.format(state.goal).length*10+18)+'px');
    const title=tile.querySelector('.meter-title');title.hidden=!state.showGoalTitle;if(document.activeElement!==title)title.value=state.title;
    tile.querySelector('.meter-value').textContent=format.format(state.value);
    tile.querySelector('.meter-total').textContent='/ '+format.format(state.goal);
    const track=tile.querySelector('.meter-track');
    track.setAttribute('aria-valuemax',String(state.goal));track.setAttribute('aria-valuenow',String(state.value));track.setAttribute('aria-valuetext',format.format(state.value)+' of '+format.format(state.goal));
    track.setAttribute('aria-label',state.title);
    const marks=tile.querySelector('.meter-marks');marks.replaceChildren();
    for(let i=0;i<=5;i++){const mark=document.createElement('span');mark.style.bottom=(i*20)+'%';mark.textContent=format.format(state.goal*i/5);marks.append(mark);}
    artwork(tile,state);
  }
  function setup(tile){
    const storageKey='teacherTiles.meter.last.v1:'+String(window.TeacherTilesAccount?.state?.userId||'local');
    const canRemember=!window.ClassConnectPolicy&&!tile.dataset.presentationEmbedded;
    let state=normalize(),drag=null;
    if(canRemember&&!tile._isBoardRestore)try{state=normalize(JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{}
    const track=tile.querySelector('.meter-track'),title=tile.querySelector('.meter-title');
    function remember(){
      if(canRemember&&!tile._isBoardRestore)try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}
    }
    function changed(){
      if(tile._isBoardRestore)return;
      remember();
      (tile._presentationChanged||window.notifyBoardChanged)?.('meter');
    }
    function value(next,{persist=true,celebrate=true}={}){
      const before=state.value;state.value=Math.round(clamp(next,0,state.goal)*100)/100;
      render(tile,state);
      if(celebrate&&before<state.goal&&state.value>=state.goal){launchConfetti(tile);playUiSfx('tile-effect',1,tile);}
      if(persist)changed();
    }
    for(const button of tile.querySelectorAll('[data-meter-add]'))button.onclick=()=>value(state.value+Number(button.dataset.meterAdd));
    const amount=tile.querySelector('.meter-amount');
    tile.querySelector('.meter-add-form').onsubmit=event=>{event.preventDefault();const n=Number(amount.value);if(amount.value!==''&&Number.isFinite(n))value(state.value+n);};
    tile.querySelector('.meter-reset').onclick=()=>value(0,{celebrate:false});
    title.addEventListener('input',()=>{state.title=title.value.slice(0,100);track.setAttribute('aria-label',state.title);});
    title.addEventListener('change',()=>{state.title=title.value.trim()||'Our Goal';render(tile,state);changed();});
    function pointerValue(event){
      const rect=track.getBoundingClientRect();
      const border=5;
      const scale=rect.height/track.offsetHeight;
      const ratio=clamp((rect.bottom-border*scale-event.clientY)/(rect.height-2*border*scale),0,1);
      const step=state.goal<10?.01:1;
      value(Math.round(ratio*state.goal/step)*step,{persist:false,celebrate:false});
    }
    track.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;event.preventDefault();event.stopPropagation();
      drag={id:event.pointerId,value:state.value};track.setPointerCapture(event.pointerId);tile.classList.add('meter-dragging');pointerValue(event);
    });
    track.addEventListener('pointermove',event=>{if(drag?.id===event.pointerId){event.preventDefault();event.stopPropagation();pointerValue(event);}});
    function stop(event){
      if(drag?.id!==event.pointerId)return;const previous=drag.value;drag=null;tile.classList.remove('meter-dragging');
      try{track.releasePointerCapture(event.pointerId)}catch{}
      if(event.type==='pointercancel'){value(previous,{persist:false,celebrate:false});return;}
      if(previous<state.goal&&state.value>=state.goal){launchConfetti(tile);playUiSfx('tile-effect',1,tile);}changed();
    }
    track.addEventListener('pointerup',stop);track.addEventListener('pointercancel',stop);
    track.addEventListener('keydown',event=>{
      const step=state.goal<10?.01:1;let next;
      if(['ArrowUp','ArrowRight'].includes(event.key))next=state.value+step;
      if(['ArrowDown','ArrowLeft'].includes(event.key))next=state.value-step;
      if(event.key==='Home')next=0;if(event.key==='End')next=state.goal;
      if(next!==undefined){event.preventDefault();event.stopPropagation();value(next);}
    });
    TeacherTilesSettings.ensure(tile);
    const settings=document.createElement('div');settings.className='meter-settings';
    settings.innerHTML='<label>Goal<input class="meter-goal-input" type="number" min="0.01" max="1000000" step="any" aria-label="Meter Goal"></label><div class="tile-settings-switch-row"><span>Show Goal Title</span><button type="button" class="tile-settings-switch meter-title-toggle" role="switch" aria-label="Show Goal Title"><i aria-hidden="true"></i></button></div>';
    tile.querySelector('.tile-settings-panel').append(settings);
    const goal=settings.querySelector('.meter-goal-input'),titleToggle=settings.querySelector('.meter-title-toggle');
    titleToggle.onclick=()=>{state.showGoalTitle=!state.showGoalTitle;sync();changed();};
    const colorButton=tile.querySelector('.meter-color-toggle'),shapeButton=tile.querySelector('.meter-shape-toggle');
    const drawer=document.createElement('div');drawer.className='meter-drawer';drawer.setAttribute('popover','manual');drawer.setAttribute('role','group');tile.append(drawer);
    const shapeIcons={thermometer:'<path d="M9 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z"/><path d="M12 7v11"/>',square:'<rect x="3" y="2" width="18" height="20" rx="4"/><path d="M3 13q3-3 6 0t6 0t6 0"/>'};
    const icon=shape=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">'+shapeIcons[shape]+'</svg>';
    let anchor=null,drawerFrame=0;
    function closeDrawer(){
      cancelAnimationFrame(drawerFrame);drawerFrame=0;
      if(drawer.matches(':popover-open'))drawer.hidePopover();
      shapeButton.setAttribute('aria-expanded','false');colorButton.setAttribute('aria-expanded','false');tile.classList.remove('has-meter-drawer');anchor=null;
    }
    function positionDrawer(){
      if(!tile.isConnected||!anchor){closeDrawer();return;}
      const r=anchor.getBoundingClientRect(),width=drawer.offsetWidth,height=drawer.offsetHeight;
      drawer.style.left=Math.max(8,Math.min(r.left+r.width/2-width/2,innerWidth-width-8))+'px';
      drawer.style.top=Math.max(8,Math.min(r.top-height-8,innerHeight-height-8))+'px';
      drawerFrame=requestAnimationFrame(positionDrawer);
    }
    function sync(){
      render(tile,state);goal.value=state.goal;titleToggle.setAttribute('aria-checked',String(state.showGoalTitle));shapeButton.innerHTML=icon(state.style);
      colorButton.style.setProperty('--meter-swatch',state.color);
      drawer.querySelectorAll('[data-meter-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.meterStyle===state.style)));
      drawer.querySelectorAll('[data-meter-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.meterColor===state.color)));
    }
    function openDrawer(button,kind){
      if(anchor===button){closeDrawer();return;}
      closeDrawer();anchor=button;drawer.dataset.kind=kind;drawer.replaceChildren();
      drawer.setAttribute('aria-label',kind==='shape'?'Meter Shape':'Fill Color');
      if(kind==='shape'){
        for(const [style,label] of [['thermometer','Thermometer'],['square','Square']]){
          const choice=document.createElement('button');choice.type='button';choice.dataset.meterStyle=style;choice.innerHTML=icon(style)+'<span>'+label+'</span>';
          choice.onclick=()=>{state.style=style;sync();changed();closeDrawer();button.focus({preventScroll:true});};drawer.append(choice);
        }
      }else{
        for(const [color,label] of [['#549de3','Blue'],['#7768d7','Purple'],['#e56c97','Pink'],['#df6262','Red'],['#edaa50','Orange'],['#dfc154','Gold'],['#64b27c','Green'],['#4cb6b1','Teal']]){
          const choice=document.createElement('button');choice.type='button';choice.dataset.meterColor=color;choice.setAttribute('aria-label',label);choice.title=label;choice.style.setProperty('--swatch',color);
          choice.onclick=()=>{state.color=color;sync();changed();closeDrawer();button.focus({preventScroll:true});};drawer.append(choice);
        }
        const label=document.createElement('label');label.className='meter-custom-color';label.textContent='Custom Color';const color=document.createElement('input');color.type='color';color.value=state.color;color.setAttribute('aria-label','Custom Fill Color');color.oninput=()=>{state.color=color.value;sync();};color.onchange=changed;label.append(color);drawer.append(label);
      }
      sync();tile.classList.add('has-meter-drawer');button.setAttribute('aria-expanded','true');drawer.showPopover();positionDrawer();
    }
    colorButton.onclick=()=>openDrawer(colorButton,'color');shapeButton.onclick=()=>openDrawer(shapeButton,'shape');
    const outside=event=>{if(!drawer.contains(event.target)&&!shapeButton.contains(event.target)&&!colorButton.contains(event.target))closeDrawer();};
    const escape=event=>{if(event.key==='Escape'&&anchor){const button=anchor;event.preventDefault();closeDrawer();button.focus({preventScroll:true});}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);tile.addEventListener('teachertiles:idle',closeDrawer);document.addEventListener('fullscreenchange',closeDrawer);
    drawer.addEventListener('pointerdown',event=>event.stopPropagation());
    goal.onchange=()=>{const n=Number(goal.value);if(!Number.isFinite(n)||n<=0){goal.value=state.goal;return;}state=normalize({...state,goal:n});sync();changed();};
    const resize=new ResizeObserver(()=>artwork(tile,state));resize.observe(track);
    tile._boardGetState=()=>({...state});
    tile._boardSetState=raw=>{state=normalize(raw);sync();};
    const deactivate=tile._deactivate;tile._deactivate=()=>{remember();closeDrawer();deactivate?.();};
    const cleanup=tile._cleanup;tile._cleanup=()=>{if(tile.isConnected)remember();drag=null;closeDrawer();resize.disconnect();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);document.removeEventListener('fullscreenchange',closeDrawer);tile.removeEventListener('teachertiles:idle',closeDrawer);cleanup?.();};
    sync();
  }
  window.TeacherTilesMeter=Object.freeze({setup,normalize,preview:(tile,state)=>render(tile,normalize(state))});
})();
