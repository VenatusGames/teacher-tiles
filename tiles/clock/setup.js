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
