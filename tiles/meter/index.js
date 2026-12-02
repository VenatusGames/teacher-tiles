(() => {
  'use strict';
  const format=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function normalize(raw={}){
    if(!raw||typeof raw!=='object')raw={};
    const goal=Number.isFinite(Number(raw.goal))&&Number(raw.goal)>0?clamp(Number(raw.goal),.01,1000000):100;
    return {title:String(raw.title||'Our Goal').slice(0,100),goal,value:clamp(Number(raw.value)||0,0,goal),style:raw.style==='square'?'square':'thermometer',color:/^#[0-9a-f]{6}$/i.test(raw.color||'')?raw.color:'#549de3'};
  }
  function render(tile,state){
    tile.dataset.meterStyle=state.style;
    tile.style.setProperty('--meter-fill',(state.value/state.goal*100)+'%');
    tile.style.setProperty('--meter-color',state.color);
    const title=tile.querySelector('.meter-title');if(document.activeElement!==title)title.value=state.title;
    tile.querySelector('.meter-value').textContent=format.format(state.value);
    tile.querySelector('.meter-total').textContent=' / '+format.format(state.goal);
    const track=tile.querySelector('.meter-track');
    track.setAttribute('aria-valuemax',String(state.goal));track.setAttribute('aria-valuenow',String(state.value));track.setAttribute('aria-valuetext',format.format(state.value)+' of '+format.format(state.goal));
    track.setAttribute('aria-label',state.title);
    const marks=tile.querySelector('.meter-marks');marks.replaceChildren();
    for(let i=0;i<=5;i++){const mark=document.createElement('span');mark.style.bottom=(i*20)+'%';mark.textContent=format.format(state.goal*i/5);marks.append(mark);}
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
      const border=parseFloat(getComputedStyle(track).borderTopWidth)||0;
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
    settings.innerHTML='<label>Goal<input class="meter-goal-input" type="number" min="0.01" max="1000000" step="any" aria-label="Meter Goal"></label><div><strong>Meter Style</strong><div class="meter-style-options"><button type="button" data-meter-style="thermometer">Thermometer</button><button type="button" data-meter-style="square">Square</button></div></div><label>Fill Color<input class="meter-color-input" type="color" aria-label="Meter Fill Color"></label>';
    tile.querySelector('.tile-settings-panel').append(settings);
    const goal=settings.querySelector('.meter-goal-input'),color=settings.querySelector('.meter-color-input');
    function sync(){render(tile,state);goal.value=state.goal;color.value=state.color;settings.querySelectorAll('[data-meter-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.meterStyle===state.style)));}
    goal.onchange=()=>{const n=Number(goal.value);if(!Number.isFinite(n)||n<=0){goal.value=state.goal;return;}state=normalize({...state,goal:n});sync();changed();};
    color.oninput=()=>{state.color=color.value;render(tile,state);};color.onchange=changed;
    for(const button of settings.querySelectorAll('[data-meter-style]'))button.onclick=()=>{state.style=button.dataset.meterStyle;sync();changed();};
    tile._boardGetState=()=>({...state});
    tile._boardSetState=raw=>{state=normalize(raw);sync();};
    const deactivate=tile._deactivate;tile._deactivate=()=>{remember();deactivate?.();};
    const cleanup=tile._cleanup;tile._cleanup=()=>{if(tile.isConnected)remember();drag=null;cleanup?.();};
    sync();
  }
  window.TeacherTilesMeter=Object.freeze({setup,normalize,preview:(tile,state)=>render(tile,normalize(state))});
})();
