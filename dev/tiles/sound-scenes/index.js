(() => {
  'use strict';
  if(window.TeacherTilesSoundScenes)return;
  const modes=window.TeacherTilesMeterModes.names;
  const failures={volcano:'Eruption!',balloon:'Pop!',wobblytower:'Tumbled!'};
  const seed=()=>1+Math.floor(Math.random()*2147483646);
  const format=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const clamp=(x,max=1)=>Math.max(0,Math.min(max,x));
  function setup(tile,type,data,preview=false){
    const get=name=>tile.querySelector('.qs-'+name);
    const normalize=window.TeacherTilesTemplateContract.getSoundSceneState;
    let state=normalize(data||{seed:seed()});
    let draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);
    const play=get('play'),reset=get('reset'),clock=get('clock'),levelBar=get('level'),progress=get('progress'),status=get('status');
    const reactive=type==='bouncingballs',hazard=!!failures[type];
    const animated=reactive||hazard||['allaboard','beehive','chickencoop','constructionsite'].includes(type);
    const samples=new Uint8Array(1024);
    let running=false,pending=false,disposed=false,level=0,context,stream,analyser,frame,last,paintTime,token=0,message='',time=state.elapsed;
    const changed=()=> (tile._presentationChanged||window.notifyBoardChanged)?.(type);
    const finished=()=>state.failed||state.elapsed>=state.duration;
    const label=(node,text)=>{if(node.textContent!==text)node.textContent=text};
    function update(dt=0,paint=true){
      const p=state.elapsed/state.duration,noise=state.mode==='noise',ambient=state.mode==='ambient';
      tile.classList.toggle('qs-running',running);
      tile.classList.toggle('qs-loud',noise&&level>=state.threshold);
      // Never inject motion into the microphone reading. The two mic-free
      // modes use a separate visual cycle and report only their own runtime.
      const sample=noise ? clamp((level-6)/Math.max(12,state.threshold-6))
        : running ? .46+.36*Math.sin(time*1.4) : 0;
      const danger=noise||state.failed?state.risk:ambient?.4+.34*Math.sin(time*.67):.8*Math.sin(p*Math.PI);
      draw(p,danger,sample,dt,time,state.failed,state.elapsed);
      if(!paint)return;
      label(clock,ambient?'':format(Math.ceil(state.duration-state.elapsed)));
      label(play,pending?'Cancel':running?'Pause':finished()?'Again':state.elapsed?'Resume':'Start');
      label(status,message||(state.failed?failures[type]:p>=1?'Complete':running&&noise&&level>=state.threshold?
        (hazard?'Too Loud':reactive?'Loud':'Paused for Noise'):modes[state.mode]));
      progress.hidden=ambient&&reactive;
      progress.style.setProperty('--fill',p*100+'%');
      levelBar.hidden=!noise;
      levelBar.style.setProperty('--fill',level+'%');
      levelBar.style.setProperty('--limit',state.threshold+'%');
      levelBar.setAttribute('aria-valuenow',Math.round(level));
    }
    if(preview){update();return}
    window.TeacherTilesSettings.ensure(tile);
    const fields=document.createElement('div');
    fields.className='qs-settings';
    fields.innerHTML='<label>Duration (Minutes)<input type="number" min="0.25" max="120" step="0.25" class="qs-duration"></label>'+
      '<label>Quiet Threshold <output></output><input class="qs-limit" type="range" min="10" max="95"></label>'+
      '<label>Microphone Sensitivity <output></output><input class="qs-gain" type="range" min="50" max="200"></label>';
    tile.querySelector('.tile-settings-panel').append(fields);
    const duration=get('duration'),limit=get('limit'),gain=get('gain');
    function sync(){
      select(state.mode);
      duration.value=+(state.duration/60).toFixed(2);
      duration.parentElement.hidden=state.mode==='ambient';
      limit.parentElement.hidden=gain.parentElement.hidden=state.mode!=='noise';
      limit.value=state.threshold;gain.value=state.sensitivity;
      for(const e of [limit,gain])e.previousElementSibling.textContent=e.value+'%';
    }
    function stop(note=''){
      token++;pending=running=false;cancelAnimationFrame(frame);
      stream?.getTracks().forEach(t=>t.stop());context?.close().catch(()=>{});
      context=stream=analyser=null;level=0;message=note;update();
    }
    function restart(){
      state.elapsed=state.risk=time=0;state.failed=false;state.seed=seed();
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);
      message='';update();
    }
    function tick(now){
      if(!running)return;
      if(!tile.isConnected||document.hidden){stop();return}
      frame=requestAnimationFrame(tick);
      if(now-last<(animated?7:30))return;
      const dt=Math.min(.25,(now-last)/1000);last=now;time+=dt;
      if(analyser){
        const track=stream.getAudioTracks()[0];
        if(track?.readyState!=='live'||track.muted||!track.enabled||context.state!=='running'){
          stop('Microphone Paused');changed();return;
        }
        analyser.getByteTimeDomainData(samples);
        let sum=0;
        for(const v of samples)sum+=((v-128)/128)**2;
        const db=20*Math.log10(Math.sqrt(sum/samples.length)||.00001);
        level+=(clamp((db+60)*state.sensitivity/60,100)-level)*(1-Math.exp(-dt*(reactive?24:10)));
      }
      const quiet=level<state.threshold;
      if(hazard&&analyser){
        state.risk=clamp(state.risk+dt*(quiet?-.35:.25));
        state.failed=state.risk>=1;
      }
      if(quiet||reactive)state.elapsed=Math.min(state.duration,state.elapsed+dt);
      window.TeacherTilesQuietSample?.(tile,state.mode,context,stream,quiet);
      if(finished()){
        if(state.mode==='ambient'){
          if(reactive)state.elapsed=0;
          else if(time>=state.duration+4)restart();
        }else{
          stop();
          if(!state.failed&&!reactive){
            window.launchConfetti?.(tile);
            window.playUiSfx?.('tile-effect',1,tile);
          }
          changed();return;
        }
      }
      const paint=now-paintTime>=75;
      if(animated||paint)update(dt,paint);
      if(paint)paintTime=now;
    }
    play.onclick=async()=>{
      if(pending||running){stop();changed();return}
      if(finished())restart();
      const id=++token;
      message='';
      if(state.mode==='noise'){
        pending=true;message='Waiting for Mic';update();
        try{
          const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
          if(id!==token||disposed||!tile.isConnected){mic.getTracks().forEach(t=>t.stop());return}
          stream=mic;
          context=new AudioContext();
          analyser=context.createAnalyser();analyser.fftSize=samples.length;
          context.createMediaStreamSource(mic).connect(analyser);
          await context.resume();
          if(id!==token)return;
        }catch{
          if(id===token)stop('Mic Unavailable');
          return;
        }
      }
      message='';pending=false;running=true;last=paintTime=performance.now();update();
      frame=requestAnimationFrame(tick);
    };
    reset.onclick=()=>{stop();restart();changed()};
    const select=window.TeacherTilesMeterModes.picker(fields,mode=>{
      if(!mode||mode===state.mode)return;
      stop();state.mode=mode;sync();restart();changed();
    });
    duration.onchange=()=>{
      if(!duration.value){sync();return}
      stop();state.duration=Math.min(7200,Math.max(15,Math.round(+duration.value*60)));
      sync();restart();changed();
    };
    for(const field of [limit,gain]){
      field.oninput=()=>{
        state[field===limit?'threshold':'sensitivity']=+field.value;
        field.previousElementSibling.textContent=field.value+'%';update();
      };
      field.onchange=changed;
    }
    const hidden=()=>{if(document.hidden&&(pending||running)){stop();changed()}};
    document.addEventListener('visibilitychange',hidden);
    tile._boardGetState=()=>({...state,elapsed:Math.round(state.elapsed*100)/100});
    tile._boardSetState=value=>{
      stop();state=normalize(value);time=state.elapsed;
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);sync();update();
    };
    const prior=tile._cleanup,deactivate=tile._deactivate;
    tile._deactivate=()=>{stop();deactivate?.()};
    tile._cleanup=()=>{disposed=true;stop();document.removeEventListener('visibilitychange',hidden);prior?.()};
    sync();update();
  }
  window.TeacherTilesSoundScenes={setup,preview:(tile,type,value)=>setup(tile,type,value,true)};
})();
