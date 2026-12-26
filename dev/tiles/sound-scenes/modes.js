(() => {
  'use strict';
  const names={noise:'Noise Meter',timer:'Timer',ambient:'Ambient'};
  const normalize=value=>value==='ambient'||value==='timer'?value:'microphone';
  function picker(container,change){
    const tabs=document.createElement('div');
    tabs.className='qs-modes';
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Meter Mode');
    tabs.innerHTML=Object.entries(names).map(([key,name])=>
      '<button type="button" data-mode="'+key+'">'+name+'</button>').join('');
    tabs.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button&&button.getAttribute('aria-pressed')!=='true')change(button.dataset.mode);
    });
    container.prepend(tabs);
    return mode=>{
      for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.mode===(mode==='microphone'?'noise':mode)));
    };
  }

  // Existing scenes drive this clock from their own visible animation frames.
  // A paused timer never advances the scene or contributes activity samples.
  function classic(tile,change,wake){
    const panel=tile.querySelector('.tile-settings-panel');
    const settings=document.createElement('div');
    settings.className='qs-settings';
    panel.querySelector('.qs-mode-slot').replaceWith(settings);
    const select=picker(settings,value=>change(normalize(value)));
    const timeSetting=document.createElement('label');
    timeSetting.className='qs-time-setting';
    timeSetting.innerHTML='Duration (Minutes)<input type="number" class="qs-duration" step="0.25" min="0.25" max="120">';
    // Append the new field after legacy inputs to preserve saved field indexes.
    panel.append(timeSetting);
    const input=timeSetting.querySelector('input');
    const status=tile.querySelector('.fish-status,.sleepymonster-status,.butterflygarden-status,.quietcritters-status,.patch-status,.nm-status');
    const bar=document.createElement('div');
    bar.className='qs-timer';
    bar.innerHTML='<span class="qs-clock"></span><span class="qs-progress"></span><button type="button" class="tile-action qs-play"></button>'+
      '<button class="tile-action qs-reset" type="button" aria-label="Reset Timer" title="Reset Timer">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3.5 10a9 9 0 1 1 .8 6"/></svg></button>';
    status.after(bar);
    const [clock,progress,play,reset]=bar.children;
    let duration=300,elapsed=0,running=false,mode='',last=0,painted=-1;
    const changed=()=> (tile._presentationChanged||window.notifyBoardChanged)?.('meter-timer');
    function paint(){
      const seconds=Math.ceil(duration-elapsed);
      clock.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      play.textContent=running?'Pause':seconds===0?'Again':elapsed?'Resume':'Start';
      progress.style.setProperty('--fill',elapsed/duration*100+'%');
      painted=seconds;
    }
    function sync(next){
      if(mode!==next){elapsed=0;running=false}
      mode=next;
      select(mode);
      bar.hidden=timeSetting.hidden=mode!=='timer';
      status.classList.toggle('qs-replaced',mode==='timer');
      input.value=duration/60;
      paint();
    }
    function restore(state){
      running=false;
      sync(normalize(state?.mode));
      duration=Math.max(15,Math.min(7200,Math.round(Number(state?.duration)||300)));
      elapsed=mode==='timer'?Math.max(0,Math.min(duration,Number(state?.timerElapsed)||0)):0;
      input.value=duration/60;
      paint();
      return mode;
    }
    function rewind(){running=false;elapsed=0;paint();wake()}
    input.onchange=()=>{
      duration=Math.max(15,Math.min(7200,Math.round(Number(input.value)*60)||duration));
      input.value=duration/60;
      rewind();changed();
    };
    play.onclick=()=>{
      if(elapsed>=duration)elapsed=0;
      running=!running;
      last=performance.now();
      paint();wake();changed();
    };
    reset.onclick=()=>{rewind();changed()};
    tile.querySelector('.fish-reset,.sleepymonster-reset,.quietcritters-reset,.butterflygarden-reset,.patch-reset')?.addEventListener('click',rewind);
    function tick(now){
      if(mode!=='timer')return true;
      if(!running)return false;
      elapsed=Math.min(duration,elapsed+Math.max(0,Math.min(.5,(now-last)/1000)));
      last=now;
      if(elapsed>=duration){
        running=false;paint();changed();
        window.launchConfetti?.(tile);
        window.playUiSfx?.('tile-effect',1,tile);
        return false;
      }
      if(painted!==Math.ceil(duration-elapsed))paint();
      return true;
    }
    return {sync,restore,tick,get progress(){return elapsed/duration},
      save:()=>({duration,timerElapsed:Math.round(elapsed*100)/100})};
  }
  window.TeacherTilesMeterModes=Object.freeze({classic,picker,normalize,names});
})();
