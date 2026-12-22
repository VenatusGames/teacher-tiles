(() => {
  'use strict';

  const AUDIO_SRC='tiles/chime/assets/chime.mp3';

  function setup(moduleElement){
    const stage=moduleElement.querySelector('.chime-stage');
    const strikeButton=moduleElement.querySelector('.chime-strike');
    const audio=new Audio(AUDIO_SRC);
    audio.preload='auto';
    audio.volume=.72;

    let strikeTimer=0;
    let disposed=false;

    const syncAudioVolume=()=>{
      const level=window.TeacherTilesTileAudio?.level?.(moduleElement);
      window.TeacherTilesTileAudio.mediaVolume(audio,0.72*(Number.isFinite(Number(level))?Math.max(0,Number(level)):1));
    };
    moduleElement.addEventListener('teachertiles:tileaudiochange',syncAudioVolume);
    window.addEventListener('teachertiles:audiopreferenceschange',syncAudioVolume);
    syncAudioVolume();

    function clearStrike(){
      clearTimeout(strikeTimer);
      strikeTimer=0;
      stage.classList.remove('is-striking');
    }

    function strike(){
      if(disposed)return;

      clearStrike();
      // Force a clean animation restart even on quick repeated strikes.
      void stage.offsetWidth;
      stage.classList.add('is-striking');
      strikeTimer=window.setTimeout(()=>{
        strikeTimer=0;
        stage.classList.remove('is-striking');
      },820);

      try{
        audio.pause();
        audio.currentTime=0;
      }catch{}
      syncAudioVolume();
      if(audio.volume>0)audio.play().catch(()=>{});
    }

    strikeButton.addEventListener('click',strike);

    const stopAudio=()=>{
      clearStrike();
      audio.pause();
      try{audio.currentTime=0}catch{}
    };
    const priorDeactivate=moduleElement._deactivate;
    moduleElement._deactivate=()=>{stopAudio();priorDeactivate?.()};

    const priorCleanup=moduleElement._cleanup;
    moduleElement._cleanup=()=>{
      disposed=true;window.TeacherTilesTileAudio.release(audio);
      stopAudio();
      strikeButton.removeEventListener('click',strike);
      moduleElement.removeEventListener('teachertiles:tileaudiochange',syncAudioVolume);
      window.removeEventListener('teachertiles:audiopreferenceschange',syncAudioVolume);
      priorCleanup?.();
    };
  }

  window.TeacherTilesChime=Object.freeze({setup});
})();

;
(() => {
  'use strict';

  const AUDIO_SRC='tiles/transition-bell/assets/bell.mp3';

  function setup(moduleElement){
    const stage=moduleElement.querySelector('.transition-bell-stage');
    const button=moduleElement.querySelector('.transition-bell-button');
    const audio=new Audio(AUDIO_SRC);
    audio.preload='auto';
    audio.volume=.9;

    let ringTimer=0;
    let disposed=false;

    const syncAudioVolume=()=>{
      const level=window.TeacherTilesTileAudio?.level?.(moduleElement);
      window.TeacherTilesTileAudio.mediaVolume(audio,0.9*(Number.isFinite(Number(level))?Math.max(0,Number(level)):1));
    };
    moduleElement.addEventListener('teachertiles:tileaudiochange',syncAudioVolume);
    window.addEventListener('teachertiles:audiopreferenceschange',syncAudioVolume);
    syncAudioVolume();

    const clearRing=()=>{
      clearTimeout(ringTimer);
      ringTimer=0;
      stage.classList.remove('is-ringing');
    };

    const ring=()=>{
      if(disposed)return;
      clearRing();
      void stage.offsetWidth;
      stage.classList.add('is-ringing');
      ringTimer=window.setTimeout(clearRing,1040);
      try{
        audio.pause();
        audio.currentTime=0;
      }catch{}
      syncAudioVolume();
      if(audio.volume>0)audio.play().catch(()=>{});
    };

    button.addEventListener('click',ring);

    const stopAudio=()=>{
      clearRing();
      audio.pause();
      try{audio.currentTime=0}catch{}
    };
    const priorDeactivate=moduleElement._deactivate;
    moduleElement._deactivate=()=>{stopAudio();priorDeactivate?.()};

    const priorCleanup=moduleElement._cleanup;
    moduleElement._cleanup=()=>{
      disposed=true;window.TeacherTilesTileAudio.release(audio);
      stopAudio();
      button.removeEventListener('click',ring);
      moduleElement.removeEventListener('teachertiles:tileaudiochange',syncAudioVolume);
      window.removeEventListener('teachertiles:audiopreferenceschange',syncAudioVolume);
      priorCleanup?.();
    };
  }

  window.TeacherTilesTransitionBell=Object.freeze({setup});
})();

;
(() => {
  'use strict';

  const QUESTION_MAX=280;
  const SUBHEADING_MAX=220;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

  const clean=(value,max,{stripQuotes=false,trim=true}={})=>{
    let text=String(value??'').replace(/[\r\n\t]+/g,' ').replace(/ {2,}/g,' ');
    if(stripQuotes)text=text.replace(/^["'“”‘’]+/g,'').replace(/["'“”‘’]+$/g,'');
    text=trim?text.trim():text.replace(/^ +/,'');
    return text.slice(0,max);
  };

  function placeCaretAtEnd(element){
    if(!(element instanceof HTMLElement))return;
    const selection=window.getSelection?.();
    if(!selection)return;
    const range=document.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function installPlainTextPaste(field){
    field.addEventListener('paste',event=>{
      event.preventDefault();
      const text=event.clipboardData?.getData('text/plain')||'';
      document.execCommand('insertText',false,text);
    });
  }

  function setup(moduleElement){
    const question=moduleElement.querySelector('.essential-question-question');
    const subheading=moduleElement.querySelector('.essential-question-subheading');
    const measure=document.createElement('div');
    measure.className='text-fit-measure text-fit-measure--essential-question';
    moduleElement.appendChild(measure);

    installPlainTextPaste(question);
    installPlainTextPaste(subheading);

    let frame=0;
    const fit=(field,cssVar,{min,max,emptySize,maxChars,stripQuotes=false})=>{
      const text=clean(field.textContent,maxChars,{stripQuotes,trim:false});
      const computed=getComputedStyle(field);
      const width=Math.max(24,field.clientWidth-4);
      const availableHeight=field===question?field.parentElement?.clientHeight:field.clientHeight;
      const height=Math.max(22,(availableHeight||field.clientHeight)-4);
      if(!text&&field!==question){moduleElement.style.setProperty(cssVar,`${emptySize}px`);return}
      measure.style.width=`${width}px`;
      measure.style.fontFamily=computed.fontFamily;
      measure.style.fontWeight=computed.fontWeight;
      measure.style.lineHeight=computed.lineHeight;
      measure.style.letterSpacing=computed.letterSpacing;
      measure.textContent=field===question?`“${text||(field.dataset.placeholder||'Type the essential question')}”`:text;
      let low=min,high=max,best=min;
      for(let i=0;i<18;i+=1){
        const mid=(low+high)/2;
        measure.style.fontSize=`${mid}px`;
        if(measure.scrollWidth<=width+1&&measure.scrollHeight<=height+1){best=mid;low=mid}else high=mid;
      }
      moduleElement.style.setProperty(cssVar,`${clamp(best,min,max)}px`);
    };

    const syncQuestionQuoteState=()=>{
      const hasText=Boolean(clean(question.textContent,QUESTION_MAX,{stripQuotes:true,trim:true}));
      question.classList.toggle('has-question-text',hasText);
      question.classList.toggle('is-empty-question',!hasText);
    };

    const scheduleFit=()=>{
      syncQuestionQuoteState();
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        fit(question,'--essential-question-size',{min:18,max:64,emptySize:40,maxChars:QUESTION_MAX,stripQuotes:true});
        fit(subheading,'--essential-subheading-size',{min:12,max:22,emptySize:17,maxChars:SUBHEADING_MAX});
      });
    };

    const syncLive=(field,max,{stripQuotes=false}={})=>{
      const next=clean(field.textContent,max,{stripQuotes,trim:false});
      if(field.textContent!==next||(!next&&field.innerHTML)){field.textContent=next;placeCaretAtEnd(field)}
      scheduleFit();
    };
    const syncFinal=(field,max,{stripQuotes=false}={})=>{
      const next=clean(field.textContent,max,{stripQuotes,trim:true});
      if(field.textContent!==next)field.textContent=next;
      scheduleFit();
    };

    question.addEventListener('input',()=>{syncLive(question,QUESTION_MAX,{stripQuotes:true});notifyBoardChanged('essential-question-question')});
    subheading.addEventListener('input',()=>{syncLive(subheading,SUBHEADING_MAX);notifyBoardChanged('essential-question-subheading')});
    question.addEventListener('blur',()=>syncFinal(question,QUESTION_MAX,{stripQuotes:true}));
    subheading.addEventListener('blur',()=>syncFinal(subheading,SUBHEADING_MAX));

    const ro=new ResizeObserver(scheduleFit);
    ro.observe(moduleElement);ro.observe(question);ro.observe(subheading);

    moduleElement._boardGetState=()=>({
      question:clean(question.textContent,QUESTION_MAX,{stripQuotes:true,trim:true}),
      subheading:clean(subheading.textContent,SUBHEADING_MAX,{trim:true})
    });
    moduleElement._boardSetState=state=>{
      question.textContent=clean(state?.question,QUESTION_MAX,{stripQuotes:true,trim:true});
      subheading.textContent=clean(state?.subheading,SUBHEADING_MAX,{trim:true});
      scheduleFit();
    };

    scheduleFit();
    const priorCleanup=moduleElement._cleanup;
    moduleElement._cleanup=()=>{cancelAnimationFrame(frame);ro.disconnect();measure.remove();priorCleanup?.()};
  }

  window.TeacherTilesEssentialQuestion=Object.freeze({setup});
})();

;
(() => {
  'use strict';

  const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
  const FLOWER_BASE_WIDTH=66;
  const GROWTH_INTERVAL_AMBIENT=18;
  const GROWTH_INTERVAL_QUIET=14;
  const GOLDEN_AMBIENT_DELAY=240;
  const GOLDEN_QUIET_DELAY=26;
  const FLOWER_SOURCES=Array.from({length:9},(_,index)=>`tiles/butterfly-garden/assets/flower-${String(index+1).padStart(2,'0')}.png`);
  const FLOWER_PROFILES=[
    {ratio:1.411,lift:.78,radius:.32,stem:.085},
    {ratio:1.409,lift:.78,radius:.32,stem:.085},
    {ratio:1.409,lift:.78,radius:.32,stem:.085},
    {ratio:1.409,lift:.78,radius:.32,stem:.085},
    {ratio:1.987,lift:.86,radius:.34,stem:.08},
    {ratio:1.246,lift:.74,radius:.39,stem:.12},
    {ratio:1.633,lift:.82,radius:.31,stem:.09},
    {ratio:1.318,lift:.72,radius:.34,stem:.10},
    {ratio:.670,lift:.58,radius:.43,stem:.24}
  ];
  const BUTTERFLY_VARIANTS=[
    {id:'blue',src:'tiles/butterfly-garden/assets/butterfly-blue.png'},
    {id:'mint',src:'tiles/butterfly-garden/assets/butterfly-mint.png'},
    {id:'pink',src:'tiles/butterfly-garden/assets/butterfly-pink.png'},
    {id:'purple',src:'tiles/butterfly-garden/assets/butterfly-purple.png'}
  ];
  const GOLDEN_VARIANT={id:'golden',src:'tiles/butterfly-garden/assets/butterfly-gold.png'};

  // The homepage loads several boards. Defer these frames there until
  // someone actually places this tile in the hands-on demo.
  let preloaded=false;
  function preloadFrames(){
    if(preloaded)return;
    preloaded=true;
    [...FLOWER_SOURCES,...BUTTERFLY_VARIANTS.map(item=>item.src),GOLDEN_VARIANT.src].forEach(src=>{
      const image=new Image();
      image.src=src;
    });
  }
  if(!window.TeacherTilesDemo)preloadFrames();

  function randomBetween(min,max){return min+Math.random()*(max-min)}
  function pick(list){return list[Math.floor(Math.random()*list.length)]}

  function setup(moduleElement){
    preloadFrames();
    const stage=moduleElement.querySelector('.butterflygarden-stage');
    const flowerLayer=moduleElement.querySelector('.butterflygarden-flowers');
    const butterflyLayer=moduleElement.querySelector('.butterflygarden-butterflies');
    const particlesCanvas=moduleElement.querySelector('.butterflygarden-particles');
    const particlesContext=particlesCanvas.getContext('2d');
    const counts=moduleElement.querySelector('.butterflygarden-counts');
    const status=moduleElement.querySelector('.butterflygarden-status');
    const meter=moduleElement.querySelector('.butterflygarden-meter');
    const micButton=moduleElement.querySelector('.butterflygarden-mic');
    const resetButton=moduleElement.querySelector('.butterflygarden-reset');
    const rareBadge=moduleElement.querySelector('.butterflygarden-rare');
    const thresholdInput=moduleElement.querySelector('.butterflygarden-threshold');
    const thresholdValue=moduleElement.querySelector('.butterflygarden-threshold-value');
    const sensitivityInput=moduleElement.querySelector('.butterflygarden-sensitivity');
    const sensitivityValue=moduleElement.querySelector('.butterflygarden-sensitivity-value');

    let flowers=[];
    let butterflies=[];
    let particles=[];
    let mode='ambient';
    let active=false;
    let pending=false;
    let disposed=false;
    let visible=true;
    let animationFrame=0;
    let lastFrameTime=0;
    let elapsed=0;
    let level=0;
    let quietRun=0;
    let veryQuietRun=0;
    let ambientRun=0;
    let growthCharge=0;
    let goldenCooldown=45;
    let nextButterflyArrival=randomBetween(2.2,3.8);
    let lastButterflyGoal=0;
    let loudRun=0;
    let returnQuietRun=0;
    let butterflyEvictionActive=false;
    let lastDepartedVariant='';
    let stream=null;
    let audioContext=null;
    let analyser=null;
    let samples=null;
    let requestToken=0;

    function notify(reason){window.notifyBoardChanged?.(`butterfly-garden-${reason}`)}
    function getThreshold(){return clamp(Number(thresholdInput.value)||45,15,85)}
    function getSensitivity(){return clamp(Number(sensitivityInput.value)||100,30,200)}
    function stageSize(){return{width:Math.max(240,stage.clientWidth||360),height:Math.max(120,stage.clientHeight||200)}}
    function maxFlowers(){
      const {width,height}=stageSize();
      return clamp(Math.round((width*height)/4000),18,32);
    }
    function regularButterflyTarget(){
      if(flowers.length<3)return 0;
      if(flowers.length<10)return 1;
      return Math.min(16,4+Math.floor((flowers.length-10)/1.5));
    }
    function chooseRegularVariant(){
      const activeCounts=new Map(BUTTERFLY_VARIANTS.map(variant=>[variant.id,0]));
      butterflies.forEach(butterfly=>{
        if(!butterfly.isGolden&&!butterfly.exiting)activeCounts.set(butterfly.id,(activeCounts.get(butterfly.id)||0)+1);
      });
      const minimum=Math.min(...activeCounts.values());
      let choices=BUTTERFLY_VARIANTS.filter(variant=>(activeCounts.get(variant.id)||0)===minimum&&variant.id!==lastDepartedVariant);
      if(!choices.length)choices=BUTTERFLY_VARIANTS.filter(variant=>variant.id!==lastDepartedVariant);
      if(!choices.length)choices=BUTTERFLY_VARIANTS;
      return pick(choices);
    }
    function say(text){if(status.textContent!==text)status.textContent=text}

    function refreshCounts(){
      const butterflyCount=butterflies.length;
      counts.textContent=`${flowers.length} ${flowers.length===1?'flower':'flowers'} · ${butterflyCount} ${butterflyCount===1?'butterfly':'butterflies'}`;
    }

    function clearFlowers(){
      flowers.forEach(flower=>flower.element.remove());
      flowers=[];
      refreshCounts();
    }

    function clearButterflies(){
      butterflies.forEach(butterfly=>butterfly.element.remove());
      butterflies=[];
      rareBadge.hidden=true;
      refreshCounts();
    }

    function flowerGeometry(candidate){
      const {width:stageWidth,height:stageHeight}=stageSize();
      const profile=FLOWER_PROFILES[candidate.assetIndex]||FLOWER_PROFILES[0];
      const width=FLOWER_BASE_WIDTH*candidate.scale;
      const height=width*profile.ratio;
      const groundX=candidate.x*stageWidth;
      const groundY=stageHeight-candidate.base*stageHeight;
      const bloomX=groundX;
      const bloomY=groundY-height*profile.lift;
      const bloomRadius=width*profile.radius;
      const stemHalf=width*profile.stem;
      return{width,height,groundX,groundY,bloomX,bloomY,bloomRadius,stemHalf,top:groundY-height};
    }

    function stemIntersectsBloom(stemFlower,bloomFlower){
      const stem=flowerGeometry(stemFlower);
      const bloom=flowerGeometry(bloomFlower);
      const stemTop=Math.min(stem.groundY,stem.bloomY+stem.bloomRadius*.15);
      const stemBottom=stem.groundY;
      const bloomTop=bloom.bloomY-bloom.bloomRadius*.78;
      const bloomBottom=bloom.bloomY+bloom.bloomRadius*.78;
      const verticalOverlap=Math.min(stemBottom,bloomBottom)-Math.max(stemTop,bloomTop);
      if(verticalOverlap<=0)return false;
      return Math.abs(stem.groundX-bloom.bloomX)<stem.stemHalf+bloom.bloomRadius*.70;
    }

    function spotIsSafe(candidate){
      const candidateGeometry=flowerGeometry(candidate);
      const {width:stageWidth,height:stageHeight}=stageSize();
      if(candidateGeometry.groundX-candidateGeometry.width*.48<4)return false;
      if(candidateGeometry.groundX+candidateGeometry.width*.48>stageWidth-4)return false;
      if(candidateGeometry.top<8)return false;
      if(candidateGeometry.groundY>stageHeight+2)return false;
      for(const flower of flowers){
        const existingGeometry=flowerGeometry(flower);
        const dx=candidateGeometry.bloomX-existingGeometry.bloomX;
        const dy=candidateGeometry.bloomY-existingGeometry.bloomY;
        const minBloomDistance=(candidateGeometry.bloomRadius+existingGeometry.bloomRadius)*.80;
        if(dx*dx+dy*dy<minBloomDistance*minBloomDistance)return false;
        if(stemIntersectsBloom(candidate,flower)||stemIntersectsBloom(flower,candidate))return false;
        const groundDx=Math.abs(candidateGeometry.groundX-existingGeometry.groundX);
        const groundDy=Math.abs(candidateGeometry.groundY-existingGeometry.groundY);
        if(groundDx<(candidateGeometry.stemHalf+existingGeometry.stemHalf)*1.15&&groundDy<34)return false;
      }
      return true;
    }

    function chooseFlowerSpot(assetIndex,preferred={}){
      const attempts=preferred.x==null?180:1;
      for(let attempt=0;attempt<attempts;attempt+=1){
        const candidate={
          assetIndex,
          x:preferred.x==null?randomBetween(.08,.92):clamp(Number(preferred.x)||.5,.05,.95),
          base:preferred.base==null?randomBetween(.015,.30):clamp(Number(preferred.base)||.08,.01,.31),
          scale:preferred.scale==null?randomBetween(.64,.96):clamp(Number(preferred.scale)||1,.60,1.04)
        };
        if(spotIsSafe(candidate))return candidate;
      }
      if(preferred.x!=null)return chooseFlowerSpot(assetIndex,{});
      return null;
    }

    function sortFlowers(){
      flowers.sort((a,b)=>b.base-a.base||a.x-b.x);
      flowers.forEach((flower,index)=>{flower.element.style.zIndex=String(2+index)});
    }

    function addFlower(seed={},notifyChange=true){
      if(flowers.length>=maxFlowers())return false;
      const assetIndex=Number.isInteger(seed.assetIndex)?((seed.assetIndex%FLOWER_SOURCES.length)+FLOWER_SOURCES.length)%FLOWER_SOURCES.length:Math.floor(Math.random()*FLOWER_SOURCES.length);
      const spot=chooseFlowerSpot(assetIndex,seed);
      if(!spot)return false;
      const image=document.createElement('img');
      image.className='butterflygarden-flower';
      image.src=FLOWER_SOURCES[assetIndex];
      image.alt='';
      image.draggable=false;
      image.decoding='async';
      flowerLayer.appendChild(image);
      flowers.push({
        element:image,
        assetIndex,
        x:spot.x,
        base:spot.base,
        scale:spot.scale,
        growth:clamp(Number(seed.growth)||0,0,1),
        growDuration:randomBetween(5.8,8.4),
        swaySeed:randomBetween(0,Math.PI*2)
      });
      sortFlowers();
      refreshCounts();
      if(notifyChange)notify('flower-grown');
      return true;
    }

    function getFlowerVisualMetrics(flower){
      const geometry=flowerGeometry(flower);
      return{
        nectarX:geometry.bloomX,
        nectarY:geometry.bloomY-geometry.bloomRadius*.15,
        groundX:geometry.groundX,
        groundY:geometry.groundY
      };
    }

    function updateFlowerStyles(dt){
      for(const flower of flowers){
        flower.growth=Math.min(1,flower.growth+dt/flower.growDuration);
        const sway=Math.sin(elapsed*.62+flower.swaySeed)*2.2;
        const rise=Math.sin(elapsed*.38+flower.swaySeed)*1.15;
        const visualScale=Math.max(.02,flower.growth*flower.scale);
        flower.element.style.left=`${(flower.x*100).toFixed(3)}%`;
        flower.element.style.bottom=`${(flower.base*100).toFixed(3)}%`;
        flower.element.style.transform=`translateX(-50%) translateY(${rise.toFixed(2)}px) rotate(${sway.toFixed(2)}deg) scale(${visualScale.toFixed(4)})`;
      }
    }

    function removeButterfly(target){
      const index=butterflies.indexOf(target);
      if(index>=0)butterflies.splice(index,1);
      target.element.remove();
      if(target.isGolden)rareBadge.hidden=true;
      else lastDepartedVariant=target.id;
      refreshCounts();
    }

    function chooseButterflyTarget(butterfly){
      if(!flowers.length){butterfly.target=null;return;}
      const choices=flowers.filter(flower=>flower.growth>.72&&flower!==butterfly.target);
      butterfly.target=pick(choices.length?choices:flowers);
      butterfly.state='travel';
      butterfly.hoverUntil=0;
    }

    function spawnButterfly(variant){
      const image=document.createElement('img');
      image.className=`butterflygarden-butterfly${variant.id==='golden'?' is-golden':''}`;
      image.src=variant.src;
      image.alt='';
      image.draggable=false;
      image.decoding='async';
      butterflyLayer.appendChild(image);
      const {width,height}=stageSize();
      const enterFromLeft=Math.random()<.5;
      const butterfly={
        element:image,
        id:variant.id,
        x:enterFromLeft?-54:width+54,
        y:randomBetween(height*.14,height*.56),
        phase:randomBetween(0,Math.PI*2),
        target:null,
        state:'travel',
        hoverUntil:0,
        facing:enterFromLeft?1:-1,
        isGolden:variant.id==='golden',
        particleClock:randomBetween(.08,.30),
        speed:variant.id==='golden'?randomBetween(22,28):randomBetween(25,32),
        exiting:false,
        exitX:0,
        exitY:0,
        entering:true,
        visitDuration:variant.id==='golden'?randomBetween(18,27):randomBetween(30,52),
        leaveAt:0
      };
      butterflies.push(butterfly);
      chooseButterflyTarget(butterfly);
      if(butterfly.isGolden)rareBadge.hidden=false;
      refreshCounts();
      return butterfly;
    }

    function sendButterflyAway(butterfly,{fast=false}={}){
      if(!butterfly||butterfly.exiting)return;
      const {width,height}=stageSize();
      butterfly.exiting=true;
      butterfly.entering=false;
      butterfly.target=null;
      butterfly.state='exit';
      butterfly.leaveAt=0;
      butterfly.exitX=butterfly.x<width*.5?-84:width+84;
      butterfly.exitY=clamp(butterfly.y+randomBetween(-42,28),8,height-8);
      if(fast)butterfly.speed=Math.max(butterfly.speed,randomBetween(54,68));
    }

    function scareAwayAllButterflies(){
      if(butterflyEvictionActive)return;
      butterflyEvictionActive=true;
      returnQuietRun=0;
      nextButterflyArrival=Infinity;
      butterflies.forEach(butterfly=>sendButterflyAway(butterfly,{fast:true}));
      goldenCooldown=Math.max(goldenCooldown,75);
    }

    function ensureButterflyPopulation(){
      const goal=regularButterflyTarget();
      if(goal>lastButterflyGoal)nextButterflyArrival=Math.max(nextButterflyArrival,elapsed+randomBetween(2.2,3.8));
      lastButterflyGoal=goal;
      const regular=butterflies.filter(butterfly=>!butterfly.isGolden&&!butterfly.exiting);
      const arrivalInProgress=butterflies.some(butterfly=>butterfly.entering&&!butterfly.exiting);
      const canInvite=!butterflyEvictionActive&&(mode!=='microphone'||!active||level<getThreshold());
      if(regular.length<goal&&!arrivalInProgress&&canInvite&&elapsed>=nextButterflyArrival){
        spawnButterfly(chooseRegularVariant());
        nextButterflyArrival=Infinity;
      }
      if(regular.length>goal){
        const extra=regular[regular.length-1];
        if(extra)sendButterflyAway(extra);
      }
      if(flowers.length<10){
        butterflies.filter(butterfly=>butterfly.isGolden).forEach(butterfly=>sendButterflyAway(butterfly));
      }
    }

    function maybeSpawnGoldenButterfly(dt){
      if(flowers.length<10||butterflyEvictionActive||butterflies.some(butterfly=>butterfly.isGolden&&!butterfly.exiting))return;
      if(butterflies.some(butterfly=>butterfly.entering&&!butterfly.exiting))return;
      goldenCooldown=Math.max(0,goldenCooldown-dt);
      if(goldenCooldown>0)return;
      const quietReady=mode==='microphone'&&active&&veryQuietRun>=GOLDEN_QUIET_DELAY;
      const ambientReady=mode==='ambient'&&ambientRun>=GOLDEN_AMBIENT_DELAY;
      if(!quietReady&&!ambientReady)return;
      const chance=quietReady?dt/18:dt/28;
      if(Math.random()<chance){
        spawnButterfly(GOLDEN_VARIANT);
        goldenCooldown=randomBetween(105,175);
        notify('golden-visitor');
      }
    }

    function spawnParticle(x,y,isGolden){
      particles.push({
        x,y,
        vx:randomBetween(-7,7),
        vy:randomBetween(12,24),
        size:isGolden?randomBetween(1.5,2.8):randomBetween(1.0,2.0),
        life:0,
        maxLife:isGolden?randomBetween(1.05,1.6):randomBetween(1.35,2.0),
        swaySeed:randomBetween(0,Math.PI*2),
        isGolden
      });
    }

    function moveToward(butterfly,destinationX,destinationY,dt){
      const dx=destinationX-butterfly.x;
      const dy=destinationY-butterfly.y;
      const distance=Math.hypot(dx,dy);
      if(distance<.001)return 0;
      const step=Math.min(distance,butterfly.speed*dt);
      butterfly.x+=dx/distance*step;
      butterfly.y+=dy/distance*step;
      butterfly.facing=dx>=0?1:-1;
      return distance;
    }

    function updateButterflies(dt){
      const {width,height}=stageSize();
      for(const butterfly of butterflies.slice()){
        if(butterfly.leaveAt&&elapsed>butterfly.leaveAt&&!butterfly.exiting)sendButterflyAway(butterfly);

        let destinationX=butterfly.x;
        let destinationY=butterfly.y;
        if(butterfly.exiting){
          destinationX=butterfly.exitX;
          destinationY=butterfly.exitY;
          const distance=moveToward(butterfly,destinationX,destinationY,dt);
          if(distance<8){removeButterfly(butterfly);continue;}
        }else{
          if(!butterfly.target||!flowers.includes(butterfly.target))chooseButterflyTarget(butterfly);
          const metrics=butterfly.target?getFlowerVisualMetrics(butterfly.target):null;
          if(metrics){
            destinationX=metrics.nectarX;
            destinationY=metrics.nectarY-(butterfly.isGolden?16:11);
            if(butterfly.state==='travel'){
              const distance=moveToward(butterfly,destinationX,destinationY,dt);
              if(distance<12){
                butterfly.state='hover';
                butterfly.hoverUntil=elapsed+randomBetween(2.7,5.1)+(butterfly.isGolden?1.2:0);
              }
            }else if(butterfly.state==='hover'){
              moveToward(butterfly,destinationX,destinationY,dt*.35);
              if(elapsed>=butterfly.hoverUntil)chooseButterflyTarget(butterfly);
            }
          }
        }

        const hover=Math.sin(elapsed*4.4+butterfly.phase)*(butterfly.isGolden?5.2:4.2);
        const drift=Math.cos(elapsed*1.8+butterfly.phase)*2.2;
        const flap=1+Math.sin(elapsed*14+butterfly.phase)*.035;
        const tilt=Math.sin(elapsed*2.7+butterfly.phase)*3.2;
        const drawX=butterfly.x+drift;
        const drawY=butterfly.y+hover;
        if(butterfly.entering&&drawX>10&&drawX<width-10){
          butterfly.entering=false;
          butterfly.leaveAt=elapsed+butterfly.visitDuration;
          nextButterflyArrival=elapsed+randomBetween(7.2,10.0);
        }
        butterfly.element.style.left=`${drawX.toFixed(2)}px`;
        butterfly.element.style.top=`${drawY.toFixed(2)}px`;
        butterfly.element.style.transform=`translate(-50%,-50%) scale(${(butterfly.facing*flap).toFixed(4)},${flap.toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`;
        butterfly.particleClock-=dt;
        if(!butterfly.exiting&&butterfly.particleClock<=0){
          const butterflyRect=butterfly.element.getBoundingClientRect();
          const stageRect=stage.getBoundingClientRect();
          const particleX=butterflyRect.left-stageRect.left+butterflyRect.width/2;
          const particleY=butterflyRect.top-stageRect.top+butterflyRect.height/2;
          spawnParticle(particleX,particleY,butterfly.isGolden);
          butterfly.particleClock=butterfly.isGolden?randomBetween(.07,.13):randomBetween(.19,.34);
        }
      }
    }

    function updateParticles(dt){
      const {height}=stageSize();
      for(const particle of particles){
        particle.life+=dt;
        particle.x+=particle.vx*dt+Math.sin(elapsed*2+particle.swaySeed)*2.3*dt;
        particle.y+=particle.vy*dt;
        particle.vy+=11*dt;
      }
      particles=particles.filter(particle=>particle.life<particle.maxLife&&particle.y<height+24);
    }

    function resizeCanvas(){
      const rect=particlesCanvas.getBoundingClientRect();
      const ratio=Math.min(window.devicePixelRatio||1,2);
      particlesCanvas.width=Math.max(1,Math.round(rect.width*ratio));
      particlesCanvas.height=Math.max(1,Math.round(rect.height*ratio));
      particlesContext.setTransform(ratio,0,0,ratio,0,0);
    }

    function drawParticles(){
      const rect=particlesCanvas.getBoundingClientRect();
      particlesContext.clearRect(0,0,rect.width,rect.height);
      for(const particle of particles){
        const alpha=1-particle.life/particle.maxLife;
        particlesContext.beginPath();
        particlesContext.fillStyle=particle.isGolden?`rgba(244,196,69,${(alpha*.9).toFixed(4)})`:`rgba(231,191,84,${(alpha*.42).toFixed(4)})`;
        particlesContext.shadowColor=particle.isGolden?'rgba(255,211,92,.6)':'rgba(245,223,141,.28)';
        particlesContext.shadowBlur=particle.isGolden?8:3;
        particlesContext.arc(particle.x,particle.y,particle.size,0,Math.PI*2);
        particlesContext.fill();
      }
      particlesContext.shadowBlur=0;
      particlesContext.shadowColor='transparent';
    }

    function stopMicrophone(message='Microphone off · Enable it so quiet voices help the garden grow.'){
      requestToken+=1;
      active=false;
      pending=false;
      stream?.getTracks().forEach(track=>track.stop());
      stream=null;
      if(audioContext&&audioContext.state!=='closed')audioContext.close().catch(()=>{});
      audioContext=null;
      analyser=null;
      samples=null;
      level=0;
      meter.value=0;
      micButton.disabled=false;
      micButton.textContent='Enable microphone';
      micButton.setAttribute('aria-pressed','false');
      if(mode==='microphone')say(message);
    }

    function applySettings(notifyChange=true){
      thresholdInput.value=String(getThreshold());
      thresholdValue.textContent=`${thresholdInput.value}%`;
      sensitivityInput.value=String(getSensitivity());
      sensitivityValue.textContent=`${sensitivityInput.value}%`;
      if(notifyChange)notify('settings');
    }

    function setMode(nextMode,{notifyChange=true}={}){
      const normalized=nextMode==='microphone'?'microphone':'ambient';
      if(mode!==normalized){
        stopMicrophone();
        mode=normalized;
      }
      meter.hidden=mode!=='microphone';
      micButton.hidden=mode!=='microphone';
      moduleElement.dataset.butterflyMode=mode;
      moduleElement.querySelectorAll('[data-butterfly-mode]').forEach(button=>{
        const selected=button.dataset.butterflyMode===mode;
        button.classList.toggle('is-active',selected);
        button.setAttribute('aria-pressed',String(selected));
      });
      moduleElement.querySelectorAll('.butterflygarden-mic-setting').forEach(element=>{element.hidden=mode!=='microphone'});
      if(mode==='ambient')say('No mic mode · Flowers grow over time and butterflies visit later.');
      else if(!active)say('Microphone off · Enable it so quiet voices help the garden grow.');
      if(notifyChange)notify('mode');
      wake();
    }

    async function startMicrophone(){
      if(active||pending||mode!=='microphone')return;
      if(!navigator.mediaDevices?.getUserMedia){
        say('Microphone unavailable on this device. You can still use No mic mode.');
        return;
      }
      pending=true;
      micButton.textContent='Cancel microphone request';
      say('Allow microphone access to let quiet voices grow the garden.');
      const token=++requestToken;
      try{
        const incoming=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
        if(disposed||token!==requestToken){incoming.getTracks().forEach(track=>track.stop());return;}
        stream=incoming;
        audioContext=new (window.AudioContext||window.webkitAudioContext)();
        await audioContext.resume();
        if(disposed||token!==requestToken)return;
        analyser=audioContext.createAnalyser();
        analyser.fftSize=1024;
        samples=new Uint8Array(analyser.fftSize);
        audioContext.createMediaStreamSource(stream).connect(analyser);
        active=true;
        pending=false;
        micButton.textContent='Turn microphone off';
        micButton.setAttribute('aria-pressed','true');
        stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{if(active)stopMicrophone('Microphone disconnected. Enable it again to keep using quiet mode.');},{once:true}));
        wake();
      }catch(error){
        if(token!==requestToken||disposed)return;
        pending=false;
        stopMicrophone(error?.name==='NotAllowedError'?'Microphone permission was declined. You can still use No mic mode.':'Could not start the microphone. Check your device and try again.');
      }
    }

    function updateAudio(dt){
      if(mode!=='microphone'||!active||!analyser||!samples)return;
      analyser.getByteTimeDomainData(samples);
      let sum=0;
      for(const value of samples)sum+=((value-128)/128)**2;
      const raw=clamp((20*Math.log10(Math.sqrt(sum/samples.length)||.00001)+60)/60*100,0,100)*getSensitivity()/100;
      level+=(clamp(raw,0,100)-level)*Math.min(1,dt*9);
      meter.value=level;
    }

    function updateButterflyNoiseBehavior(dt){
      if(mode!=='microphone'||!active){
        loudRun=0;
        if(butterflyEvictionActive){
          butterflyEvictionActive=false;
          returnQuietRun=0;
          nextButterflyArrival=Math.min(nextButterflyArrival,elapsed+4.2);
        }
        return;
      }
      const threshold=getThreshold();
      if(level>=threshold+7){
        loudRun+=dt;
        returnQuietRun=0;
        if(loudRun>=.65)scareAwayAllButterflies();
        return;
      }
      loudRun=Math.max(0,loudRun-dt*2.2);
      if(!butterflyEvictionActive)return;
      if(level<threshold){
        returnQuietRun+=dt;
        if(returnQuietRun>=2.4){
          butterflyEvictionActive=false;
          returnQuietRun=0;
          nextButterflyArrival=elapsed+randomBetween(3.4,4.8);
        }
      }else returnQuietRun=0;
    }

    function updateGrowth(dt){
      if(mode==='ambient'){
        ambientRun+=dt;
        quietRun+=dt;
        veryQuietRun+=dt;
        growthCharge+=dt/GROWTH_INTERVAL_AMBIENT;
      }else if(active){
        const threshold=getThreshold();
        if(level<threshold){
          quietRun+=dt;
          growthCharge+=dt/GROWTH_INTERVAL_QUIET;
          if(level<threshold*.52)veryQuietRun+=dt;
          else veryQuietRun=0;
        }else{
          quietRun=0;
          veryQuietRun=0;
        }
      }else{
        quietRun=0;
        veryQuietRun=0;
      }
      if(growthCharge>=1&&flowers.length<maxFlowers()){
        if(addFlower())growthCharge-=1;
        else growthCharge=Math.min(growthCharge,1.15);
      }
      if(flowers.length>=maxFlowers())growthCharge=Math.min(growthCharge,1.15);
    }

    function resetGarden(){
      particles=[];
      clearFlowers();
      clearButterflies();
      quietRun=0;
      veryQuietRun=0;
      ambientRun=0;
      growthCharge=0;
      goldenCooldown=45;
      nextButterflyArrival=elapsed+randomBetween(2.2,3.8);
      lastButterflyGoal=0;
      loudRun=0;
      returnQuietRun=0;
      butterflyEvictionActive=false;
      lastDepartedVariant='';
      rareBadge.hidden=true;
      particlesContext.clearRect(0,0,particlesCanvas.width,particlesCanvas.height);
      refreshCounts();
      if(mode==='ambient')say('Garden reset · Flowers will begin growing again over time.');
      else if(active)say('Garden reset · Keep the room calm to begin growing again.');
      else say('Garden reset · Enable the microphone when you are ready to grow again.');
      notify('reset');
      drawParticles();
      wake();
    }

    function updateStatus(){
      if(butterflies.some(butterfly=>butterfly.isGolden&&!butterfly.exiting)){
        say('Golden butterfly visiting · A very calm room brought a rare guest to the garden!');
        return;
      }
      if(mode==='ambient'){
        if(flowers.length<10)say(`No mic mode · ${flowers.length} flowers blooming · More will grow slowly over time.`);
        else say(`No mic mode · ${flowers.length} flowers blooming · Butterflies are visiting the garden.`);
        return;
      }
      if(!active&&!pending){say('Microphone off · Enable it so quiet voices help the garden grow.');return;}
      if(pending)return;
      if(butterflyEvictionActive&&level<getThreshold()){say('The room is calming down · Butterflies will return one by one.');return;}
      if(level<getThreshold()){
        if(flowers.length<10)say(`Quiet classroom · ${Math.floor(quietRun)}s calm · The garden is growing.`);
        else say(`Quiet classroom · ${Math.floor(quietRun)}s calm · Butterflies are happily visiting.`);
      }else if(butterflyEvictionActive||loudRun>=.65)say('Too loud · The butterflies are flying away. Stay quiet and they will return one by one.');
      else say('A little loud right now · Growth pauses until the room gets quieter.');
    }

    function tick(now){
      animationFrame=0;
      if(disposed||document.hidden||!visible)return;
      const dt=lastFrameTime?Math.min(.1,(now-lastFrameTime)/1000):0;
      lastFrameTime=now;
      elapsed+=dt;
      updateAudio(dt);
      window.TeacherTilesQuietSample?.(moduleElement, mode, audioContext, stream, level<getThreshold());
      updateButterflyNoiseBehavior(dt);
      updateGrowth(dt);
      ensureButterflyPopulation();
      maybeSpawnGoldenButterfly(dt);
      updateFlowerStyles(dt);
      updateButterflies(dt);
      updateParticles(dt);
      updateStatus();
      drawParticles();
      animationFrame=requestAnimationFrame(tick);
    }

    function wake(){
      if(disposed||document.hidden||!visible||animationFrame)return;
      lastFrameTime=0;
      animationFrame=requestAnimationFrame(tick);
    }

    thresholdInput.addEventListener('input',()=>{applySettings();wake()});
    sensitivityInput.addEventListener('input',()=>{applySettings();wake()});
    moduleElement.querySelectorAll('[data-butterfly-mode]').forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.butterflyMode)));
    resetButton?.addEventListener('click',()=>{resetGarden();resetButton.blur();});
    micButton.addEventListener('click',()=>{
      if(mode!=='microphone')return;
      if(active||pending)stopMicrophone('Microphone off · Flowers will pause until the room gets quieter again.');
      else startMicrophone();
    });

    const resizeObserver=new ResizeObserver(()=>{resizeCanvas();drawParticles()});
    resizeObserver.observe(stage);
    const intersectionObserver=new IntersectionObserver(entries=>{
      visible=Boolean(entries[0]?.isIntersecting);
      if(!visible){cancelAnimationFrame(animationFrame);animationFrame=0;lastFrameTime=0}
      else wake();
    });
    intersectionObserver.observe(stage);
    function handleVisibility(){
      if(document.hidden){
        cancelAnimationFrame(animationFrame);
        animationFrame=0;
        lastFrameTime=0;
        if(active||pending)stopMicrophone('Microphone paused while this tab is hidden.');
      }else wake();
    }
    document.addEventListener('visibilitychange',handleVisibility);

    moduleElement._boardGetState=()=>({
      mode,
      threshold:getThreshold(),
      sensitivity:getSensitivity(),
      ambientRun:Number(ambientRun.toFixed(2)),
      growthCharge:Number(growthCharge.toFixed(3)),
      goldenCooldown:Number(goldenCooldown.toFixed(2)),
      flowers:flowers.map(flower=>({
        assetIndex:flower.assetIndex,
        x:Number(flower.x.toFixed(4)),
        base:Number(flower.base.toFixed(4)),
        scale:Number(flower.scale.toFixed(4)),
        growth:1
      }))
    });

    moduleElement._boardSetState=state=>{
      stopMicrophone();
      particles=[];
      clearFlowers();
      clearButterflies();
      ambientRun=Math.max(0,Number(state?.ambientRun)||0);
      growthCharge=Math.max(0,Number(state?.growthCharge)||0);
      goldenCooldown=Math.max(20,Number(state?.goldenCooldown)||45);
      nextButterflyArrival=elapsed+randomBetween(2.2,3.8);
      lastButterflyGoal=0;
      thresholdInput.value=String(clamp(Number(state?.threshold)||45,15,85));
      sensitivityInput.value=String(clamp(Number(state?.sensitivity)||100,30,200));
      applySettings(false);
      setMode(state?.mode,{notifyChange:false});
      const savedFlowers=Array.isArray(state?.flowers)?state.flowers:[];
      savedFlowers.slice(0,maxFlowers()).forEach(savedFlower=>addFlower(savedFlower,false));
      flowers.forEach(flower=>{flower.growth=1});
      updateFlowerStyles(0);
      updateStatus();
      drawParticles();
    };

    const priorCleanup=moduleElement._cleanup;
    moduleElement._cleanup=()=>{
      disposed=true;
      stopMicrophone();
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange',handleVisibility);
      priorCleanup?.();
    };

    applySettings(false);
    setMode('ambient',{notifyChange:false});
    resizeCanvas();
    refreshCounts();
    drawParticles();
    wake();
  }

  window.TeacherTilesButterflyGarden=Object.freeze({setup});
})();

;
(() => {
 'use strict';
 // Only exact, reviewed entries may reach the board, including from old caches.
 const wordFields=['id','word','part','definition','example','level','source','credit'];
 const quoteFields=['id','text','author','work','source'];
 const wordBank=()=>Object.values(window.TeacherTilesWords).flat();
 const quoteBank=()=>window.TeacherTilesQuotes;
 const matches=(item,bank,fields)=>!!item&&bank.some(approved=>approved.id===item.id&&fields.every(field=>item[field]===approved[field]));
 const validWord=item=>matches(item,wordBank(),wordFields);
 const validQuote=item=>matches(item,quoteBank(),quoteFields);
 async function catalog(folder,key,validate){
   const response=await fetch(`tiles/${folder}/catalog.json`,{cache:'no-cache',credentials:'same-origin',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('Classroom collection unavailable');
   const data=await response.json();if(data.version!==1||!Array.isArray(data[key]))throw Error('Invalid classroom collection');
   const entries=[...new Map(data[key].filter(validate).map(item=>[item.id,item])).values()];
    const expected=key==='words'?wordBank().length:quoteBank().length;
    if(entries.length!==expected)throw Error('Incomplete classroom collection');return entries;
 }
 window.TeacherTilesLive=Object.freeze({validWord,validQuote,
   words:()=>catalog('word-of-the-day','words',validWord),
   quotes:()=>catalog('quote-of-the-day','quotes',validQuote)
 });
})();

;
/* Calendar-day rotation is local, deterministic, and available offline. */
(() => {
  'use strict';
  const dayKey=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const dayNumber=(date=new Date())=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
  const index=(length,offset=0,date=new Date())=>((dayNumber(date)+offset)%length+length)%length;
  // Sort by a stable, salted hash instead of the editorial/alphabetical file order.
  // This is a permutation: every entry still appears once before the cycle repeats.
  function mixed(entries,salt='classroom-v2'){
    const hash=id=>{let h=2166136261;for(const char of salt+id){h=Math.imul(h^char.charCodeAt(0),16777619);}return h>>>0;};
    return [...entries].sort((a,b)=>hash(a.id)-hash(b.id)||a.id.localeCompare(b.id));
  }
  function watch(m,render){
    let key='',lastRefresh=0;
    const refresh=()=>{const next=dayKey();if(next!==key||Date.now()-lastRefresh>60000){key=next;lastRefresh=Date.now();render(next);}};
    const timer=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    const prior=m._cleanup;m._cleanup=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);prior?.();};
    refresh();
  }

  let pending,retryAfter=0;
  async function feed(){
    let cached;try{cached=JSON.parse(localStorage.getItem('tt-daily-learning-reviewed-v2'));}catch{}
    if(cached&&typeof cached==='object'){cached.words=(Array.isArray(cached.words)?cached.words:[]).filter(window.TeacherTilesLive.validWord);cached.quotes=(Array.isArray(cached.quotes)?cached.quotes:[]).filter(window.TeacherTilesLive.validQuote);}else cached=null;
    if(cached){
      // A previously cached subset must never shorten the full-year rotation.
      cached.words=[...new Map(cached.words.map(item=>[item.id,item])).values()];
      cached.quotes=[...new Map(cached.quotes.map(item=>[item.id,item])).values()];
      if(new Set(cached.words.map(item=>item.id)).size!==Object.values(window.TeacherTilesWords).flat().length)cached.words=[];
      if(new Set(cached.quotes.map(item=>item.id)).size!==window.TeacherTilesQuotes.length)cached.quotes=[];
    }
    const today=dayKey();
    if(cached?.day===today&&cached.wordsDay===today&&cached.quotesDay===today&&cached.words.length&&cached.quotes.length)return cached;
    if(Date.now()<retryAfter&&!pending)return cached||null;
    if(!pending)pending=(async()=>{
      const result=await Promise.allSettled([window.TeacherTilesLive.words(),window.TeacherTilesLive.quotes()]);
      const freshWords=result[0].status==='fulfilled',freshQuotes=result[1].status==='fulfilled';
      let words=freshWords?result[0].value:(cached?.words||[]);
      let quotes=freshQuotes?result[1].value:(cached?.quotes||[]);
      const data={day:today,wordsDay:freshWords?today:cached?.wordsDay,quotesDay:freshQuotes?today:cached?.quotesDay,words,quotes};
      try{localStorage.setItem('tt-daily-learning-reviewed-v2',JSON.stringify(data));}catch{}
      retryAfter=Date.now()+60000;return data;
    })().finally(()=>{pending=null;});
    return pending;
  }
  window.TeacherTilesDaily=Object.freeze({dayKey,dayNumber,index,mixed,watch,feed});
})();

;
/* Reviewed advanced vocabulary; definitions are original TeacherTiles explanations. */
window.TeacherTilesWords=Object.freeze({
  "everyday": [
    {
      "word": "affable",
      "part": "adjective",
      "definition": "Friendly and easy to talk to.",
      "id": "affable",
      "level": "everyday",
      "example": "Try using “affable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/affable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "allocate",
      "part": "verb",
      "definition": "To set aside something for a particular use.",
      "id": "allocate",
      "level": "everyday",
      "example": "Try using “allocate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/allocate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "articulate",
      "part": "adjective",
      "definition": "Able to express ideas clearly in words.",
      "id": "articulate",
      "level": "everyday",
      "example": "Try using “articulate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/articulate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "authentic",
      "part": "adjective",
      "definition": "Real and true to what it claims to be.",
      "id": "authentic",
      "level": "everyday",
      "example": "Try using “authentic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/authentic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "coherent",
      "part": "adjective",
      "definition": "Organized so that the parts make sense together.",
      "id": "coherent",
      "level": "everyday",
      "example": "Try using “coherent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/coherent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "commence",
      "part": "verb",
      "definition": "To begin an activity or process.",
      "id": "commence",
      "level": "everyday",
      "example": "Try using “commence” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/commence",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "compelling",
      "part": "adjective",
      "definition": "Interesting or convincing enough to hold your attention.",
      "id": "compelling",
      "level": "everyday",
      "example": "Try using “compelling” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/compelling",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "complement",
      "part": "verb",
      "definition": "To add something that makes another thing more complete.",
      "id": "complement",
      "level": "everyday",
      "example": "Try using “complement” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/complement",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "concise",
      "part": "adjective",
      "definition": "Expressing the main ideas clearly in few words.",
      "id": "concise",
      "level": "everyday",
      "example": "Try using “concise” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/concise",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "contemplate",
      "part": "verb",
      "definition": "To think carefully about something for a while.",
      "id": "contemplate",
      "level": "everyday",
      "example": "Try using “contemplate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/contemplate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "credible",
      "part": "adjective",
      "definition": "Able to be believed because there is good reason or evidence.",
      "id": "credible",
      "level": "everyday",
      "example": "Try using “credible” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/credible",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cultivate",
      "part": "verb",
      "definition": "To help something grow or develop through care and effort.",
      "id": "cultivate",
      "level": "everyday",
      "example": "Try using “cultivate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cultivate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "diligent",
      "part": "adjective",
      "definition": "Working steadily with care and attention.",
      "id": "diligent",
      "level": "everyday",
      "example": "Try using “diligent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/diligent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "elaborate",
      "part": "verb",
      "definition": "To explain an idea with more detail.",
      "id": "elaborate",
      "level": "everyday",
      "example": "Try using “elaborate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/elaborate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "endeavor",
      "part": "noun",
      "definition": "A serious effort to accomplish something.",
      "id": "endeavor",
      "level": "everyday",
      "example": "Try using “endeavor” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/endeavor",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "equitable",
      "part": "adjective",
      "definition": "Fair while taking different needs and circumstances into account.",
      "id": "equitable",
      "level": "everyday",
      "example": "Try using “equitable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/equitable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "feasible",
      "part": "adjective",
      "definition": "Possible to do with the time and resources available.",
      "id": "feasible",
      "level": "everyday",
      "example": "Try using “feasible” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/feasible",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "flourish",
      "part": "verb",
      "definition": "To grow or develop in a healthy and successful way.",
      "id": "flourish",
      "level": "everyday",
      "example": "Try using “flourish” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/flourish",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "formulate",
      "part": "verb",
      "definition": "To develop an idea or plan carefully.",
      "id": "formulate",
      "level": "everyday",
      "example": "Try using “formulate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/formulate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fortitude",
      "part": "noun",
      "definition": "Courage and strength when facing a difficult situation.",
      "id": "fortitude",
      "level": "everyday",
      "example": "Try using “fortitude” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fortitude",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "frugal",
      "part": "adjective",
      "definition": "Careful to avoid wasting money or materials.",
      "id": "frugal",
      "level": "everyday",
      "example": "Try using “frugal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/frugal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "harmonious",
      "part": "adjective",
      "definition": "Working together in a peaceful or pleasing way.",
      "id": "harmonious",
      "level": "everyday",
      "example": "Try using “harmonious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/harmonious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "impartial",
      "part": "adjective",
      "definition": "Fair and not favoring one side over another.",
      "id": "impartial",
      "level": "everyday",
      "example": "Try using “impartial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/impartial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "implement",
      "part": "verb",
      "definition": "To put a plan into action.",
      "id": "implement",
      "level": "everyday",
      "example": "Try using “implement” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/implement",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "industrious",
      "part": "adjective",
      "definition": "Working hard and using time productively.",
      "id": "industrious",
      "level": "everyday",
      "example": "Try using “industrious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/industrious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ingenuity",
      "part": "noun",
      "definition": "Skill at finding clever ways to solve problems.",
      "id": "ingenuity",
      "level": "everyday",
      "example": "Try using “ingenuity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ingenuity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "initiative",
      "part": "noun",
      "definition": "The ability to begin useful action without being told.",
      "id": "initiative",
      "level": "everyday",
      "example": "Try using “initiative” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/initiative",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "innovative",
      "part": "adjective",
      "definition": "Using new ideas or methods.",
      "id": "innovative",
      "level": "everyday",
      "example": "Try using “innovative” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/innovative",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "insight",
      "part": "noun",
      "definition": "A clear understanding of something that was not obvious.",
      "id": "insight",
      "level": "everyday",
      "example": "Try using “insight” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/insight",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "integrity",
      "part": "noun",
      "definition": "Being honest and following your values through your actions.",
      "id": "integrity",
      "level": "everyday",
      "example": "Try using “integrity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/integrity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "intricate",
      "part": "adjective",
      "definition": "Containing many small parts arranged in a complex way.",
      "id": "intricate",
      "level": "everyday",
      "example": "Try using “intricate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/intricate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "invigorate",
      "part": "verb",
      "definition": "To give someone fresh energy or enthusiasm.",
      "id": "invigorate",
      "level": "everyday",
      "example": "Try using “invigorate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/invigorate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "methodical",
      "part": "adjective",
      "definition": "Doing things in a careful and organized order.",
      "id": "methodical",
      "level": "everyday",
      "example": "Try using “methodical” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/methodical",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "meticulous",
      "part": "adjective",
      "definition": "Paying close attention to even small details.",
      "id": "meticulous",
      "level": "everyday",
      "example": "Try using “meticulous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/meticulous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "objective",
      "part": "adjective",
      "definition": "Based on facts rather than personal preferences.",
      "id": "objective",
      "level": "everyday",
      "example": "Try using “objective” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/objective",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perceptive",
      "part": "adjective",
      "definition": "Good at noticing and understanding things.",
      "id": "perceptive",
      "level": "everyday",
      "example": "Try using “perceptive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perceptive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "persevere",
      "part": "verb",
      "definition": "To keep working toward a goal despite difficulties.",
      "id": "persevere",
      "level": "everyday",
      "example": "Try using “persevere” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/persevere",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perspective",
      "part": "noun",
      "definition": "A particular way of looking at or understanding something.",
      "id": "perspective",
      "level": "everyday",
      "example": "Try using “perspective” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perspective",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "plausible",
      "part": "adjective",
      "definition": "Reasonable enough to seem possible or believable.",
      "id": "plausible",
      "level": "everyday",
      "example": "Try using “plausible” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/plausible",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "proficient",
      "part": "adjective",
      "definition": "Skilled at doing a particular activity.",
      "id": "proficient",
      "level": "everyday",
      "example": "Try using “proficient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/proficient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "receptive",
      "part": "adjective",
      "definition": "Willing to listen to and consider new ideas.",
      "id": "receptive",
      "level": "everyday",
      "example": "Try using “receptive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/receptive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "aberration",
      "part": "noun",
      "definition": "A departure from what is usual or expected.",
      "id": "aberration",
      "level": "everyday",
      "example": "Try using “aberration” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/aberration",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "abeyance",
      "part": "noun",
      "definition": "A temporary pause in an activity or in the use of a rule.",
      "id": "abeyance",
      "level": "everyday",
      "example": "Try using “abeyance” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/abeyance",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "abstruse",
      "part": "adjective",
      "definition": "Difficult to understand because it involves complex ideas.",
      "id": "abstruse",
      "level": "everyday",
      "example": "Try using “abstruse” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/abstruse",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "accolade",
      "part": "noun",
      "definition": "An award or expression of praise for an achievement.",
      "id": "accolade",
      "level": "everyday",
      "example": "Try using “accolade” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/accolade",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "acquiesce",
      "part": "verb",
      "definition": "To accept something without protest, even if you are not enthusiastic.",
      "id": "acquiesce",
      "level": "everyday",
      "example": "Try using “acquiesce” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/acquiesce",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "acumen",
      "part": "noun",
      "definition": "The ability to understand a situation quickly and make good judgments.",
      "id": "acumen",
      "level": "everyday",
      "example": "Try using “acumen” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/acumen",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "adroit",
      "part": "adjective",
      "definition": "Skillful and clever, especially in handling a difficult task.",
      "id": "adroit",
      "level": "everyday",
      "example": "Try using “adroit” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/adroit",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "aesthetic",
      "part": "adjective",
      "definition": "Concerned with beauty or the appreciation of art.",
      "id": "aesthetic",
      "level": "everyday",
      "example": "Try using “aesthetic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/aesthetic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "alacrity",
      "part": "noun",
      "definition": "Cheerful readiness to do something.",
      "id": "alacrity",
      "level": "everyday",
      "example": "Try using “alacrity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/alacrity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "altruism",
      "part": "noun",
      "definition": "Concern for other people's well-being without expecting a reward.",
      "id": "altruism",
      "level": "everyday",
      "example": "Try using “altruism” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/altruism",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ameliorate",
      "part": "verb",
      "definition": "To make a difficult situation better.",
      "id": "ameliorate",
      "level": "everyday",
      "example": "Try using “ameliorate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ameliorate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "amiable",
      "part": "adjective",
      "definition": "Pleasant, friendly, and easy to get along with.",
      "id": "amiable",
      "level": "everyday",
      "example": "Try using “amiable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/amiable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "amorphous",
      "part": "adjective",
      "definition": "Having no definite shape or clear structure.",
      "id": "amorphous",
      "level": "everyday",
      "example": "Try using “amorphous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/amorphous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "anachronism",
      "part": "noun",
      "definition": "Something placed in a time period where it does not belong.",
      "id": "anachronism",
      "level": "everyday",
      "example": "Try using “anachronism” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/anachronism",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "analogous",
      "part": "adjective",
      "definition": "Similar in a way that makes a useful comparison possible.",
      "id": "analogous",
      "level": "everyday",
      "example": "Try using “analogous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/analogous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "anecdote",
      "part": "noun",
      "definition": "A short account of an interesting or amusing event.",
      "id": "anecdote",
      "level": "everyday",
      "example": "Try using “anecdote” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/anecdote",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "anomaly",
      "part": "noun",
      "definition": "Something that differs from the pattern you would normally expect.",
      "id": "anomaly",
      "level": "everyday",
      "example": "Try using “anomaly” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/anomaly",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "antithesis",
      "part": "noun",
      "definition": "The direct opposite of something.",
      "id": "antithesis",
      "level": "everyday",
      "example": "Try using “antithesis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/antithesis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "aplomb",
      "part": "noun",
      "definition": "Calm confidence when dealing with a challenging situation.",
      "id": "aplomb",
      "level": "everyday",
      "example": "Try using “aplomb” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/aplomb",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "apocryphal",
      "part": "adjective",
      "definition": "Widely repeated but probably not true or genuine.",
      "id": "apocryphal",
      "level": "everyday",
      "example": "Try using “apocryphal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/apocryphal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "arbitrary",
      "part": "adjective",
      "definition": "Based on personal choice or chance rather than a clear rule or reason.",
      "id": "arbitrary",
      "level": "everyday",
      "example": "Try using “arbitrary” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/arbitrary",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "arcane",
      "part": "adjective",
      "definition": "Known or understood by only a small number of people.",
      "id": "arcane",
      "level": "everyday",
      "example": "Try using “arcane” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/arcane",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "archetype",
      "part": "noun",
      "definition": "A typical example or original pattern of a particular kind of thing.",
      "id": "archetype",
      "level": "everyday",
      "example": "Try using “archetype” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/archetype",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "arduous",
      "part": "adjective",
      "definition": "Requiring a great deal of effort and determination.",
      "id": "arduous",
      "level": "everyday",
      "example": "Try using “arduous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/arduous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "assiduous",
      "part": "adjective",
      "definition": "Showing steady effort and close attention to a task.",
      "id": "assiduous",
      "level": "everyday",
      "example": "Try using “assiduous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/assiduous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "astute",
      "part": "adjective",
      "definition": "Quick to understand situations and judge what is important.",
      "id": "astute",
      "level": "everyday",
      "example": "Try using “astute” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/astute",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "audacious",
      "part": "adjective",
      "definition": "Willing to attempt something unusually bold or daring.",
      "id": "audacious",
      "level": "everyday",
      "example": "Try using “audacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/audacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "auspicious",
      "part": "adjective",
      "definition": "Suggesting that a good result is likely.",
      "id": "auspicious",
      "level": "everyday",
      "example": "Try using “auspicious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/auspicious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "autodidact",
      "part": "noun",
      "definition": "A person who learns a subject through their own study rather than formal instruction.",
      "id": "autodidact",
      "level": "everyday",
      "example": "Try using “autodidact” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/autodidact",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "axiom",
      "part": "noun",
      "definition": "A statement accepted as a starting point for reasoning.",
      "id": "axiom",
      "level": "everyday",
      "example": "Try using “axiom” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/axiom",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "beatific",
      "part": "adjective",
      "definition": "Showing a calm, deeply happy expression.",
      "id": "beatific",
      "level": "everyday",
      "example": "Try using “beatific” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/beatific",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "benevolent",
      "part": "adjective",
      "definition": "Kind and willing to help others.",
      "id": "benevolent",
      "level": "everyday",
      "example": "Try using “benevolent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/benevolent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "blithe",
      "part": "adjective",
      "definition": "Cheerful and carefree, sometimes without enough concern about a problem.",
      "id": "blithe",
      "level": "everyday",
      "example": "Try using “blithe” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/blithe",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "bucolic",
      "part": "adjective",
      "definition": "Relating to the peaceful life and scenery of the countryside.",
      "id": "bucolic",
      "level": "everyday",
      "example": "Try using “bucolic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/bucolic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "burgeon",
      "part": "verb",
      "definition": "To grow or develop rapidly.",
      "id": "burgeon",
      "level": "everyday",
      "example": "Try using “burgeon” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/burgeon",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cacophony",
      "part": "noun",
      "definition": "A mixture of loud, harsh sounds that do not blend well.",
      "id": "cacophony",
      "level": "everyday",
      "example": "Try using “cacophony” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cacophony",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "camaraderie",
      "part": "noun",
      "definition": "A feeling of friendship and trust among people who spend time together.",
      "id": "camaraderie",
      "level": "everyday",
      "example": "Try using “camaraderie” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/camaraderie",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "candor",
      "part": "noun",
      "definition": "The quality of being honest and direct when speaking.",
      "id": "candor",
      "level": "everyday",
      "example": "Try using “candor” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/candor",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "capacious",
      "part": "adjective",
      "definition": "Having plenty of space inside.",
      "id": "capacious",
      "level": "everyday",
      "example": "Try using “capacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/capacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "capricious",
      "part": "adjective",
      "definition": "Changing suddenly and unpredictably in mood or behavior.",
      "id": "capricious",
      "level": "everyday",
      "example": "Try using “capricious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/capricious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "circumspect",
      "part": "adjective",
      "definition": "Careful to consider possible problems before acting.",
      "id": "circumspect",
      "level": "everyday",
      "example": "Try using “circumspect” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/circumspect",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cogent",
      "part": "adjective",
      "definition": "Clear, logical, and convincing.",
      "id": "cogent",
      "level": "everyday",
      "example": "Try using “cogent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cogent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cognizant",
      "part": "adjective",
      "definition": "Aware of something and understanding it.",
      "id": "cognizant",
      "level": "everyday",
      "example": "Try using “cognizant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cognizant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "colloquial",
      "part": "adjective",
      "definition": "Used in ordinary conversation rather than formal writing.",
      "id": "colloquial",
      "level": "everyday",
      "example": "Try using “colloquial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/colloquial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "commensurate",
      "part": "adjective",
      "definition": "Matching something else in size, degree, or importance.",
      "id": "commensurate",
      "level": "everyday",
      "example": "Try using “commensurate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/commensurate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "concomitant",
      "part": "adjective",
      "definition": "Occurring along with something else, often as a related effect.",
      "id": "concomitant",
      "level": "everyday",
      "example": "Try using “concomitant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/concomitant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "confluence",
      "part": "noun",
      "definition": "A place where rivers meet, or a coming together of ideas or events.",
      "id": "confluence",
      "level": "everyday",
      "example": "Try using “confluence” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/confluence",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "congruent",
      "part": "adjective",
      "definition": "Matching or agreeing; in geometry, having the same shape and size.",
      "id": "congruent",
      "level": "everyday",
      "example": "Try using “congruent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/congruent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "connoisseur",
      "part": "noun",
      "definition": "Someone with detailed knowledge and good judgment in an art or subject.",
      "id": "connoisseur",
      "level": "everyday",
      "example": "Try using “connoisseur” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/connoisseur",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "conscientious",
      "part": "adjective",
      "definition": "Careful to do work thoroughly and fulfill responsibilities properly.",
      "id": "conscientious",
      "level": "everyday",
      "example": "Try using “conscientious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/conscientious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "consensus",
      "part": "noun",
      "definition": "General agreement among the members of a group.",
      "id": "consensus",
      "level": "everyday",
      "example": "Try using “consensus” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/consensus",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "conspicuous",
      "part": "adjective",
      "definition": "Easy to notice because it stands out from its surroundings.",
      "id": "conspicuous",
      "level": "everyday",
      "example": "Try using “conspicuous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/conspicuous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "convivial",
      "part": "adjective",
      "definition": "Friendly, lively, and enjoyable to spend time with.",
      "id": "convivial",
      "level": "everyday",
      "example": "Try using “convivial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/convivial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "copious",
      "part": "adjective",
      "definition": "Present or produced in very large amounts.",
      "id": "copious",
      "level": "everyday",
      "example": "Try using “copious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/copious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "corroborate",
      "part": "verb",
      "definition": "To support a statement with additional evidence.",
      "id": "corroborate",
      "level": "everyday",
      "example": "Try using “corroborate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/corroborate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cosmopolitan",
      "part": "adjective",
      "definition": "Including or being familiar with people and ideas from many countries.",
      "id": "cosmopolitan",
      "level": "everyday",
      "example": "Try using “cosmopolitan” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cosmopolitan",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "credence",
      "part": "noun",
      "definition": "Belief that a statement or idea is true.",
      "id": "credence",
      "level": "everyday",
      "example": "Try using “credence” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/credence",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "culminate",
      "part": "verb",
      "definition": "To reach a final or highest point after a series of events.",
      "id": "culminate",
      "level": "everyday",
      "example": "Try using “culminate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/culminate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "deference",
      "part": "noun",
      "definition": "Respectful consideration for another person's judgment or wishes.",
      "id": "deference",
      "level": "everyday",
      "example": "Try using “deference” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/deference",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "delineate",
      "part": "verb",
      "definition": "To describe or show the boundaries and details of something clearly.",
      "id": "delineate",
      "level": "everyday",
      "example": "Try using “delineate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/delineate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "demure",
      "part": "adjective",
      "definition": "Quiet and reserved in manner.",
      "id": "demure",
      "level": "everyday",
      "example": "Try using “demure” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/demure",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "denouement",
      "part": "noun",
      "definition": "The final part of a story where its main problems are resolved.",
      "id": "denouement",
      "level": "everyday",
      "example": "Try using “denouement” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/denouement",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "derivative",
      "part": "adjective",
      "definition": "Based on another work or idea, often without much originality.",
      "id": "derivative",
      "level": "everyday",
      "example": "Try using “derivative” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/derivative",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "desultory",
      "part": "adjective",
      "definition": "Moving from one thing to another without a clear plan or purpose.",
      "id": "desultory",
      "level": "everyday",
      "example": "Try using “desultory” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/desultory",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "dichotomy",
      "part": "noun",
      "definition": "A division into two sharply different groups or ideas.",
      "id": "dichotomy",
      "level": "everyday",
      "example": "Try using “dichotomy” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/dichotomy",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "diffident",
      "part": "adjective",
      "definition": "Lacking confidence and hesitant to speak or act.",
      "id": "diffident",
      "level": "everyday",
      "example": "Try using “diffident” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/diffident",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "discerning",
      "part": "adjective",
      "definition": "Able to notice important differences and judge quality well.",
      "id": "discerning",
      "level": "everyday",
      "example": "Try using “discerning” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/discerning",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "disparate",
      "part": "adjective",
      "definition": "So different in kind that comparison or combination is difficult.",
      "id": "disparate",
      "level": "everyday",
      "example": "Try using “disparate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/disparate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "disseminate",
      "part": "verb",
      "definition": "To spread information or ideas widely.",
      "id": "disseminate",
      "level": "everyday",
      "example": "Try using “disseminate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/disseminate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "distill",
      "part": "verb",
      "definition": "To draw out the most important ideas from a larger amount of information.",
      "id": "distill",
      "level": "everyday",
      "example": "Try using “distill” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/distill",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ebullient",
      "part": "adjective",
      "definition": "Overflowing with cheerful energy and excitement.",
      "id": "ebullient",
      "level": "everyday",
      "example": "Try using “ebullient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ebullient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "eclectic",
      "part": "adjective",
      "definition": "Drawing from a variety of different styles or sources.",
      "id": "eclectic",
      "level": "everyday",
      "example": "Try using “eclectic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/eclectic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "effervescent",
      "part": "adjective",
      "definition": "Giving off tiny bubbles, or showing lively enthusiasm.",
      "id": "effervescent",
      "level": "everyday",
      "example": "Try using “effervescent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/effervescent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "efficacious",
      "part": "adjective",
      "definition": "Successful in producing the intended result.",
      "id": "efficacious",
      "level": "everyday",
      "example": "Try using “efficacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/efficacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "effusive",
      "part": "adjective",
      "definition": "Expressing feelings or gratitude with great enthusiasm.",
      "id": "effusive",
      "level": "everyday",
      "example": "Try using “effusive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/effusive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "egalitarian",
      "part": "adjective",
      "definition": "Supporting equal rights and opportunities for all people.",
      "id": "egalitarian",
      "level": "everyday",
      "example": "Try using “egalitarian” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/egalitarian",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "elucidate",
      "part": "verb",
      "definition": "To explain something in a way that makes it easier to understand.",
      "id": "elucidate",
      "level": "everyday",
      "example": "Try using “elucidate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/elucidate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "eloquent",
      "part": "adjective",
      "definition": "Expressing ideas clearly, gracefully, and persuasively.",
      "id": "eloquent",
      "level": "everyday",
      "example": "Try using “eloquent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/eloquent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "elusive",
      "part": "adjective",
      "definition": "Difficult to find, catch, or fully understand.",
      "id": "elusive",
      "level": "everyday",
      "example": "Try using “elusive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/elusive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "embellish",
      "part": "verb",
      "definition": "To add decorative details; in a story, sometimes to add invented details.",
      "id": "embellish",
      "level": "everyday",
      "example": "Try using “embellish” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/embellish",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "emulate",
      "part": "verb",
      "definition": "To try to match the achievements or qualities of someone you admire.",
      "id": "emulate",
      "level": "everyday",
      "example": "Try using “emulate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/emulate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "enigma",
      "part": "noun",
      "definition": "A person, thing, or situation that is difficult to understand.",
      "id": "enigma",
      "level": "everyday",
      "example": "Try using “enigma” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/enigma",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ephemeral",
      "part": "adjective",
      "definition": "Lasting for only a short time.",
      "id": "ephemeral",
      "level": "everyday",
      "example": "Try using “ephemeral” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ephemeral",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "epiphany",
      "part": "noun",
      "definition": "A sudden moment of understanding something important.",
      "id": "epiphany",
      "level": "everyday",
      "example": "Try using “epiphany” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/epiphany",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "equanimity",
      "part": "noun",
      "definition": "Mental calmness, especially in a difficult situation.",
      "id": "equanimity",
      "level": "everyday",
      "example": "Try using “equanimity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/equanimity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "equivocal",
      "part": "adjective",
      "definition": "Unclear or open to more than one interpretation.",
      "id": "equivocal",
      "level": "everyday",
      "example": "Try using “equivocal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/equivocal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "erudite",
      "part": "adjective",
      "definition": "Having extensive knowledge gained through study.",
      "id": "erudite",
      "level": "everyday",
      "example": "Try using “erudite” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/erudite",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "esoteric",
      "part": "adjective",
      "definition": "Intended for or understood by a small group with specialized knowledge.",
      "id": "esoteric",
      "level": "everyday",
      "example": "Try using “esoteric” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/esoteric",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ethereal",
      "part": "adjective",
      "definition": "Extremely delicate and light, seeming almost otherworldly.",
      "id": "ethereal",
      "level": "everyday",
      "example": "Try using “ethereal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ethereal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "etymology",
      "part": "noun",
      "definition": "The study of where words come from and how their meanings change.",
      "id": "etymology",
      "level": "everyday",
      "example": "Try using “etymology” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/etymology",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "euphonious",
      "part": "adjective",
      "definition": "Pleasant in sound, especially when spoken or sung.",
      "id": "euphonious",
      "level": "everyday",
      "example": "Try using “euphonious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/euphonious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "evanescent",
      "part": "adjective",
      "definition": "Quickly fading or disappearing.",
      "id": "evanescent",
      "level": "everyday",
      "example": "Try using “evanescent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/evanescent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exemplary",
      "part": "adjective",
      "definition": "So good that it provides a model for others.",
      "id": "exemplary",
      "level": "everyday",
      "example": "Try using “exemplary” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exemplary",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exhaustive",
      "part": "adjective",
      "definition": "Covering all relevant details or possibilities thoroughly.",
      "id": "exhaustive",
      "level": "everyday",
      "example": "Try using “exhaustive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exhaustive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exigency",
      "part": "noun",
      "definition": "An urgent need or demand caused by a particular situation.",
      "id": "exigency",
      "level": "everyday",
      "example": "Try using “exigency” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exigency",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exonerate",
      "part": "verb",
      "definition": "To clear someone from blame after examining the evidence.",
      "id": "exonerate",
      "level": "everyday",
      "example": "Try using “exonerate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exonerate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "expedient",
      "part": "adjective",
      "definition": "Convenient for reaching an immediate goal, though not necessarily the best choice overall.",
      "id": "expedient",
      "level": "everyday",
      "example": "Try using “expedient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/expedient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "extrapolate",
      "part": "verb",
      "definition": "To use known information to estimate what may be true beyond it.",
      "id": "extrapolate",
      "level": "everyday",
      "example": "Try using “extrapolate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/extrapolate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exuberant",
      "part": "adjective",
      "definition": "Full of energy, excitement, and happiness.",
      "id": "exuberant",
      "level": "everyday",
      "example": "Try using “exuberant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exuberant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "facetious",
      "part": "adjective",
      "definition": "Treating a serious subject with humor that may be inappropriate.",
      "id": "facetious",
      "level": "everyday",
      "example": "Try using “facetious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/facetious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fastidious",
      "part": "adjective",
      "definition": "Very attentive to detail and difficult to satisfy.",
      "id": "fastidious",
      "level": "everyday",
      "example": "Try using “fastidious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fastidious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fathom",
      "part": "verb",
      "definition": "To understand something that is puzzling or complicated.",
      "id": "fathom",
      "level": "everyday",
      "example": "Try using “fathom” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fathom",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "felicitous",
      "part": "adjective",
      "definition": "Especially well chosen or suitable for a situation.",
      "id": "felicitous",
      "level": "everyday",
      "example": "Try using “felicitous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/felicitous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fervent",
      "part": "adjective",
      "definition": "Showing strong and sincere feeling.",
      "id": "fervent",
      "level": "everyday",
      "example": "Try using “fervent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fervent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "florid",
      "part": "adjective",
      "definition": "Highly decorated or elaborate in style.",
      "id": "florid",
      "level": "everyday",
      "example": "Try using “florid” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/florid",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "formidable",
      "part": "adjective",
      "definition": "Impressive in strength or ability and therefore challenging to face.",
      "id": "formidable",
      "level": "everyday",
      "example": "Try using “formidable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/formidable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fortuitous",
      "part": "adjective",
      "definition": "Happening by chance rather than by planning.",
      "id": "fortuitous",
      "level": "everyday",
      "example": "Try using “fortuitous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fortuitous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "garrulous",
      "part": "adjective",
      "definition": "Talking a great deal, especially about unimportant things.",
      "id": "garrulous",
      "level": "everyday",
      "example": "Try using “garrulous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/garrulous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "gregarious",
      "part": "adjective",
      "definition": "Enjoying the company of other people.",
      "id": "gregarious",
      "level": "everyday",
      "example": "Try using “gregarious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/gregarious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "halcyon",
      "part": "adjective",
      "definition": "Peaceful and happy, especially when remembering an earlier time.",
      "id": "halcyon",
      "level": "everyday",
      "example": "Try using “halcyon” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/halcyon",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "heuristic",
      "part": "noun",
      "definition": "A practical method for solving a problem that helps without guaranteeing the best answer.",
      "id": "heuristic",
      "level": "everyday",
      "example": "Try using “heuristic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/heuristic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "holistic",
      "part": "adjective",
      "definition": "Considering a whole system and how its parts work together.",
      "id": "holistic",
      "level": "everyday",
      "example": "Try using “holistic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/holistic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "idiosyncrasy",
      "part": "noun",
      "definition": "A distinctive habit or characteristic of a person or thing.",
      "id": "idiosyncrasy",
      "level": "everyday",
      "example": "Try using “idiosyncrasy” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/idiosyncrasy",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "immutable",
      "part": "adjective",
      "definition": "Not able to be changed.",
      "id": "immutable",
      "level": "everyday",
      "example": "Try using “immutable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/immutable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "impeccable",
      "part": "adjective",
      "definition": "Meeting a very high standard without faults or mistakes.",
      "id": "impeccable",
      "level": "everyday",
      "example": "Try using “impeccable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/impeccable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "implicit",
      "part": "adjective",
      "definition": "Suggested or understood without being stated directly.",
      "id": "implicit",
      "level": "everyday",
      "example": "Try using “implicit” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/implicit",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "inadvertent",
      "part": "adjective",
      "definition": "Happening by accident rather than on purpose.",
      "id": "inadvertent",
      "level": "everyday",
      "example": "Try using “inadvertent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/inadvertent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "incandescent",
      "part": "adjective",
      "definition": "Glowing because of intense heat.",
      "id": "incandescent",
      "level": "everyday",
      "example": "Try using “incandescent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/incandescent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "incipient",
      "part": "adjective",
      "definition": "Just beginning to exist or develop.",
      "id": "incipient",
      "level": "everyday",
      "example": "Try using “incipient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/incipient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "indefatigable",
      "part": "adjective",
      "definition": "Persisting with energy and determination despite sustained effort.",
      "id": "indefatigable",
      "level": "everyday",
      "example": "Try using “indefatigable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/indefatigable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ineffable",
      "part": "adjective",
      "definition": "Too great or unusual to express fully in words.",
      "id": "ineffable",
      "level": "everyday",
      "example": "Try using “ineffable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ineffable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "inexorable",
      "part": "adjective",
      "definition": "Impossible to stop or persuade to change.",
      "id": "inexorable",
      "level": "everyday",
      "example": "Try using “inexorable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/inexorable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "innocuous",
      "part": "adjective",
      "definition": "Not harmful or likely to cause offense.",
      "id": "innocuous",
      "level": "everyday",
      "example": "Try using “innocuous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/innocuous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "inscrutable",
      "part": "adjective",
      "definition": "Difficult to understand or interpret.",
      "id": "inscrutable",
      "level": "everyday",
      "example": "Try using “inscrutable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/inscrutable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "intrepid",
      "part": "adjective",
      "definition": "Brave and determined when facing unfamiliar challenges.",
      "id": "intrepid",
      "level": "everyday",
      "example": "Try using “intrepid” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/intrepid",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "intrinsic",
      "part": "adjective",
      "definition": "Belonging naturally to something as an essential quality.",
      "id": "intrinsic",
      "level": "everyday",
      "example": "Try using “intrinsic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/intrinsic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "juxtapose",
      "part": "verb",
      "definition": "To place things side by side so their differences or similarities become noticeable.",
      "id": "juxtapose",
      "level": "everyday",
      "example": "Try using “juxtapose” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/juxtapose",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "laconic",
      "part": "adjective",
      "definition": "Expressing an idea in very few words.",
      "id": "laconic",
      "level": "everyday",
      "example": "Try using “laconic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/laconic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "liminal",
      "part": "adjective",
      "definition": "Relating to a boundary or a transition between two states.",
      "id": "liminal",
      "level": "everyday",
      "example": "Try using “liminal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/liminal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "loquacious",
      "part": "adjective",
      "definition": "Tending to talk a great deal.",
      "id": "loquacious",
      "level": "everyday",
      "example": "Try using “loquacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/loquacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "lucid",
      "part": "adjective",
      "definition": "Clear and easy to understand.",
      "id": "lucid",
      "level": "everyday",
      "example": "Try using “lucid” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/lucid",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "magnanimous",
      "part": "adjective",
      "definition": "Generous and forgiving, especially toward someone who has opposed you.",
      "id": "magnanimous",
      "level": "everyday",
      "example": "Try using “magnanimous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/magnanimous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "manifold",
      "part": "adjective",
      "definition": "Numerous and varied.",
      "id": "manifold",
      "level": "everyday",
      "example": "Try using “manifold” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/manifold",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "mellifluous",
      "part": "adjective",
      "definition": "Having a smooth, pleasant, flowing sound.",
      "id": "mellifluous",
      "level": "everyday",
      "example": "Try using “mellifluous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/mellifluous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "mercurial",
      "part": "adjective",
      "definition": "Changing quickly and unpredictably in mood.",
      "id": "mercurial",
      "level": "everyday",
      "example": "Try using “mercurial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/mercurial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "microcosm",
      "part": "noun",
      "definition": "A small example that reflects the features of a much larger system.",
      "id": "microcosm",
      "level": "everyday",
      "example": "Try using “microcosm” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/microcosm",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "mitigate",
      "part": "verb",
      "definition": "To make something harmful or unpleasant less severe.",
      "id": "mitigate",
      "level": "everyday",
      "example": "Try using “mitigate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/mitigate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "munificent",
      "part": "adjective",
      "definition": "Extremely generous in giving.",
      "id": "munificent",
      "level": "everyday",
      "example": "Try using “munificent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/munificent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "myriad",
      "part": "noun",
      "definition": "A very large number of people or things.",
      "id": "myriad",
      "level": "everyday",
      "example": "Try using “myriad” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/myriad",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "nascent",
      "part": "adjective",
      "definition": "Just coming into existence and beginning to develop.",
      "id": "nascent",
      "level": "everyday",
      "example": "Try using “nascent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/nascent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "nebulous",
      "part": "adjective",
      "definition": "Unclear, vague, or not yet fully formed.",
      "id": "nebulous",
      "level": "everyday",
      "example": "Try using “nebulous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/nebulous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "nuance",
      "part": "noun",
      "definition": "A small but meaningful difference in expression, meaning, or feeling.",
      "id": "nuance",
      "level": "everyday",
      "example": "Try using “nuance” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/nuance",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "obfuscate",
      "part": "verb",
      "definition": "To make an idea harder to understand, often deliberately.",
      "id": "obfuscate",
      "level": "everyday",
      "example": "Try using “obfuscate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/obfuscate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "oblique",
      "part": "adjective",
      "definition": "Indirect rather than straightforward, or slanting at an angle.",
      "id": "oblique",
      "level": "everyday",
      "example": "Try using “oblique” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/oblique",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "obstinate",
      "part": "adjective",
      "definition": "Unwilling to change an opinion or action despite good reasons to do so.",
      "id": "obstinate",
      "level": "everyday",
      "example": "Try using “obstinate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/obstinate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "omnipresent",
      "part": "adjective",
      "definition": "Present everywhere or seeming to be everywhere.",
      "id": "omnipresent",
      "level": "everyday",
      "example": "Try using “omnipresent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/omnipresent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "opulent",
      "part": "adjective",
      "definition": "Rich and luxurious in appearance.",
      "id": "opulent",
      "level": "everyday",
      "example": "Try using “opulent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/opulent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "oscillate",
      "part": "verb",
      "definition": "To move repeatedly back and forth between positions or states.",
      "id": "oscillate",
      "level": "everyday",
      "example": "Try using “oscillate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/oscillate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ostensible",
      "part": "adjective",
      "definition": "Stated or appearing to be true, but not necessarily the real explanation.",
      "id": "ostensible",
      "level": "everyday",
      "example": "Try using “ostensible” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ostensible",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "palatable",
      "part": "adjective",
      "definition": "Pleasant to taste or acceptable to consider.",
      "id": "palatable",
      "level": "everyday",
      "example": "Try using “palatable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/palatable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "palpable",
      "part": "adjective",
      "definition": "So clear or strong that it seems almost possible to touch it.",
      "id": "palpable",
      "level": "everyday",
      "example": "Try using “palpable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/palpable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "paradigm",
      "part": "noun",
      "definition": "A model or pattern that shapes how people understand a subject.",
      "id": "paradigm",
      "level": "everyday",
      "example": "Try using “paradigm” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/paradigm",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "paradox",
      "part": "noun",
      "definition": "A statement or situation that seems contradictory but may reveal a truth.",
      "id": "paradox",
      "level": "everyday",
      "example": "Try using “paradox” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/paradox",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "parsimonious",
      "part": "adjective",
      "definition": "Extremely unwilling to spend money or use resources.",
      "id": "parsimonious",
      "level": "everyday",
      "example": "Try using “parsimonious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/parsimonious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "penchant",
      "part": "noun",
      "definition": "A strong liking or tendency toward something.",
      "id": "penchant",
      "level": "everyday",
      "example": "Try using “penchant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/penchant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perfunctory",
      "part": "adjective",
      "definition": "Done with little care or interest, simply to complete a duty.",
      "id": "perfunctory",
      "level": "everyday",
      "example": "Try using “perfunctory” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perfunctory",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "peripheral",
      "part": "adjective",
      "definition": "Located at the edge or only indirectly connected to the main subject.",
      "id": "peripheral",
      "level": "everyday",
      "example": "Try using “peripheral” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/peripheral",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perspicacious",
      "part": "adjective",
      "definition": "Quick to notice and understand things that others might miss.",
      "id": "perspicacious",
      "level": "everyday",
      "example": "Try using “perspicacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perspicacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "pertinent",
      "part": "adjective",
      "definition": "Directly related to the matter being considered.",
      "id": "pertinent",
      "level": "everyday",
      "example": "Try using “pertinent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/pertinent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "pervasive",
      "part": "adjective",
      "definition": "Spreading widely through a place or situation.",
      "id": "pervasive",
      "level": "everyday",
      "example": "Try using “pervasive” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/pervasive",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "pithy",
      "part": "adjective",
      "definition": "Expressing an important idea briefly and forcefully.",
      "id": "pithy",
      "level": "everyday",
      "example": "Try using “pithy” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/pithy",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "placid",
      "part": "adjective",
      "definition": "Calm and not easily disturbed.",
      "id": "placid",
      "level": "everyday",
      "example": "Try using “placid” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/placid",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "pragmatic",
      "part": "adjective",
      "definition": "Dealing with problems in a practical way that fits real conditions.",
      "id": "pragmatic",
      "level": "everyday",
      "example": "Try using “pragmatic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/pragmatic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "precarious",
      "part": "adjective",
      "definition": "Uncertain or unstable and likely to change for the worse.",
      "id": "precarious",
      "level": "everyday",
      "example": "Try using “precarious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/precarious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "precocious",
      "part": "adjective",
      "definition": "Showing an ability or level of understanding earlier than usual for one's age.",
      "id": "precocious",
      "level": "everyday",
      "example": "Try using “precocious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/precocious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "prescient",
      "part": "adjective",
      "definition": "Showing knowledge of events before they happen.",
      "id": "prescient",
      "level": "everyday",
      "example": "Try using “prescient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/prescient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "prodigious",
      "part": "adjective",
      "definition": "Remarkably great in size, amount, or ability.",
      "id": "prodigious",
      "level": "everyday",
      "example": "Try using “prodigious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/prodigious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "prolific",
      "part": "adjective",
      "definition": "Producing a large amount of work or many results.",
      "id": "prolific",
      "level": "everyday",
      "example": "Try using “prolific” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/prolific",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "propensity",
      "part": "noun",
      "definition": "A natural tendency to behave in a particular way.",
      "id": "propensity",
      "level": "everyday",
      "example": "Try using “propensity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/propensity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "prosaic",
      "part": "adjective",
      "definition": "Ordinary and lacking imagination or excitement.",
      "id": "prosaic",
      "level": "everyday",
      "example": "Try using “prosaic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/prosaic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "provenance",
      "part": "noun",
      "definition": "The origin and recorded history of an object or piece of information.",
      "id": "provenance",
      "level": "everyday",
      "example": "Try using “provenance” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/provenance",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "quandary",
      "part": "noun",
      "definition": "A state of uncertainty about which choice to make.",
      "id": "quandary",
      "level": "everyday",
      "example": "Try using “quandary” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/quandary",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "quiescent",
      "part": "adjective",
      "definition": "Quiet and inactive for a time.",
      "id": "quiescent",
      "level": "everyday",
      "example": "Try using “quiescent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/quiescent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "quintessential",
      "part": "adjective",
      "definition": "Representing the most typical or perfect example of something.",
      "id": "quintessential",
      "level": "everyday",
      "example": "Try using “quintessential” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/quintessential",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "quixotic",
      "part": "adjective",
      "definition": "Pursuing an admirable but highly impractical ideal.",
      "id": "quixotic",
      "level": "everyday",
      "example": "Try using “quixotic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/quixotic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "recalcitrant",
      "part": "adjective",
      "definition": "Stubbornly unwilling to follow instructions or accept guidance.",
      "id": "recalcitrant",
      "level": "everyday",
      "example": "Try using “recalcitrant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/recalcitrant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "reciprocity",
      "part": "noun",
      "definition": "An exchange in which people give similar help or benefits to each other.",
      "id": "reciprocity",
      "level": "everyday",
      "example": "Try using “reciprocity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/reciprocity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "reconcile",
      "part": "verb",
      "definition": "To bring differing ideas or people into agreement.",
      "id": "reconcile",
      "level": "everyday",
      "example": "Try using “reconcile” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/reconcile",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "redolent",
      "part": "adjective",
      "definition": "Having a strong smell or strongly reminding someone of something.",
      "id": "redolent",
      "level": "everyday",
      "example": "Try using “redolent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/redolent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "reiterate",
      "part": "verb",
      "definition": "To say something again for emphasis or clarity.",
      "id": "reiterate",
      "level": "everyday",
      "example": "Try using “reiterate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/reiterate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "relinquish",
      "part": "verb",
      "definition": "To give up possession or control of something.",
      "id": "relinquish",
      "level": "everyday",
      "example": "Try using “relinquish” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/relinquish",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "repertoire",
      "part": "noun",
      "definition": "The range of skills or works that someone can perform.",
      "id": "repertoire",
      "level": "everyday",
      "example": "Try using “repertoire” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/repertoire",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "replete",
      "part": "adjective",
      "definition": "Filled or well supplied with something.",
      "id": "replete",
      "level": "everyday",
      "example": "Try using “replete” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/replete",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "resplendent",
      "part": "adjective",
      "definition": "Shining brilliantly or looking magnificent.",
      "id": "resplendent",
      "level": "everyday",
      "example": "Try using “resplendent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/resplendent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "reticent",
      "part": "adjective",
      "definition": "Not readily sharing thoughts or feelings.",
      "id": "reticent",
      "level": "everyday",
      "example": "Try using “reticent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/reticent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "rudimentary",
      "part": "adjective",
      "definition": "Basic and not yet fully developed.",
      "id": "rudimentary",
      "level": "everyday",
      "example": "Try using “rudimentary” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/rudimentary",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "sagacious",
      "part": "adjective",
      "definition": "Showing wisdom and sound judgment.",
      "id": "sagacious",
      "level": "everyday",
      "example": "Try using “sagacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/sagacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "salient",
      "part": "adjective",
      "definition": "Most noticeable or important in a particular context.",
      "id": "salient",
      "level": "everyday",
      "example": "Try using “salient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/salient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "sanguine",
      "part": "adjective",
      "definition": "Confident and hopeful about a situation, even when difficulties exist.",
      "id": "sanguine",
      "level": "everyday",
      "example": "Try using “sanguine” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/sanguine",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "scrupulous",
      "part": "adjective",
      "definition": "Extremely careful to act honestly and correctly.",
      "id": "scrupulous",
      "level": "everyday",
      "example": "Try using “scrupulous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/scrupulous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "serendipity",
      "part": "noun",
      "definition": "The chance discovery of something valuable or pleasant while looking for something else.",
      "id": "serendipity",
      "level": "everyday",
      "example": "Try using “serendipity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/serendipity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "solicitous",
      "part": "adjective",
      "definition": "Showing care and concern for someone's comfort or well-being.",
      "id": "solicitous",
      "level": "everyday",
      "example": "Try using “solicitous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/solicitous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "sporadic",
      "part": "adjective",
      "definition": "Happening occasionally at irregular intervals.",
      "id": "sporadic",
      "level": "everyday",
      "example": "Try using “sporadic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/sporadic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "stupendous",
      "part": "adjective",
      "definition": "Extremely impressive in size, quality, or achievement.",
      "id": "stupendous",
      "level": "everyday",
      "example": "Try using “stupendous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/stupendous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "substantiate",
      "part": "verb",
      "definition": "To provide evidence that supports a statement.",
      "id": "substantiate",
      "level": "everyday",
      "example": "Try using “substantiate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/substantiate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "succinct",
      "part": "adjective",
      "definition": "Expressing an idea clearly in very few words.",
      "id": "succinct",
      "level": "everyday",
      "example": "Try using “succinct” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/succinct",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "superfluous",
      "part": "adjective",
      "definition": "More than is needed or useful.",
      "id": "superfluous",
      "level": "everyday",
      "example": "Try using “superfluous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/superfluous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "surreptitious",
      "part": "adjective",
      "definition": "Done secretly to avoid being noticed.",
      "id": "surreptitious",
      "level": "everyday",
      "example": "Try using “surreptitious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/surreptitious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "tacit",
      "part": "adjective",
      "definition": "Understood without being openly stated.",
      "id": "tacit",
      "level": "everyday",
      "example": "Try using “tacit” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/tacit",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "taciturn",
      "part": "adjective",
      "definition": "Usually quiet and not inclined to talk much.",
      "id": "taciturn",
      "level": "everyday",
      "example": "Try using “taciturn” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/taciturn",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "tangential",
      "part": "adjective",
      "definition": "Only slightly connected to the main subject.",
      "id": "tangential",
      "level": "everyday",
      "example": "Try using “tangential” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/tangential",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "temerity",
      "part": "noun",
      "definition": "Boldness that goes beyond what is sensible or respectful.",
      "id": "temerity",
      "level": "everyday",
      "example": "Try using “temerity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/temerity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "transient",
      "part": "adjective",
      "definition": "Lasting for only a short time.",
      "id": "transient",
      "level": "everyday",
      "example": "Try using “transient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/transient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ubiquitous",
      "part": "adjective",
      "definition": "Present or found almost everywhere.",
      "id": "ubiquitous",
      "level": "everyday",
      "example": "Try using “ubiquitous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ubiquitous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "unassuming",
      "part": "adjective",
      "definition": "Modest and not trying to draw attention to one's abilities.",
      "id": "unassuming",
      "level": "everyday",
      "example": "Try using “unassuming” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/unassuming",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "unequivocal",
      "part": "adjective",
      "definition": "Clear and leaving no doubt about what is meant.",
      "id": "unequivocal",
      "level": "everyday",
      "example": "Try using “unequivocal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/unequivocal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "venerable",
      "part": "adjective",
      "definition": "Respected because of age, experience, or long service.",
      "id": "venerable",
      "level": "everyday",
      "example": "Try using “venerable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/venerable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "veracity",
      "part": "noun",
      "definition": "Truthfulness or accuracy.",
      "id": "veracity",
      "level": "everyday",
      "example": "Try using “veracity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/veracity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "verbose",
      "part": "adjective",
      "definition": "Using more words than are needed.",
      "id": "verbose",
      "level": "everyday",
      "example": "Try using “verbose” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/verbose",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "verisimilitude",
      "part": "noun",
      "definition": "The appearance of being true or real, especially in a story.",
      "id": "verisimilitude",
      "level": "everyday",
      "example": "Try using “verisimilitude” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/verisimilitude",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "vestige",
      "part": "noun",
      "definition": "A small remaining trace of something that has mostly disappeared.",
      "id": "vestige",
      "level": "everyday",
      "example": "Try using “vestige” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/vestige",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "vicissitude",
      "part": "noun",
      "definition": "A change in circumstances, especially an unwelcome one.",
      "id": "vicissitude",
      "level": "everyday",
      "example": "Try using “vicissitude” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/vicissitude",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "virtuoso",
      "part": "noun",
      "definition": "A person with exceptional skill in an art, especially music.",
      "id": "virtuoso",
      "level": "everyday",
      "example": "Try using “virtuoso” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/virtuoso",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "vivacious",
      "part": "adjective",
      "definition": "Lively and full of energy.",
      "id": "vivacious",
      "level": "everyday",
      "example": "Try using “vivacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/vivacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "vociferous",
      "part": "adjective",
      "definition": "Expressing an opinion loudly and strongly.",
      "id": "vociferous",
      "level": "everyday",
      "example": "Try using “vociferous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/vociferous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "voluminous",
      "part": "adjective",
      "definition": "Very large in amount, size, or volume.",
      "id": "voluminous",
      "level": "everyday",
      "example": "Try using “voluminous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/voluminous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "whimsical",
      "part": "adjective",
      "definition": "Playfully imaginative or unusual.",
      "id": "whimsical",
      "level": "everyday",
      "example": "Try using “whimsical” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/whimsical",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "zealous",
      "part": "adjective",
      "definition": "Showing great energy and enthusiasm for a cause or activity.",
      "id": "zealous",
      "level": "everyday",
      "example": "Try using “zealous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/zealous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "abundance",
      "part": "noun",
      "definition": "A quantity that is more than enough.",
      "id": "abundance",
      "level": "everyday",
      "example": "Try using “abundance” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/abundance",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "accretion",
      "part": "noun",
      "definition": "Gradual growth through the addition of small amounts.",
      "id": "accretion",
      "level": "everyday",
      "example": "Try using “accretion” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/accretion",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "adumbrate",
      "part": "verb",
      "definition": "To outline an idea without explaining all its details.",
      "id": "adumbrate",
      "level": "everyday",
      "example": "Try using “adumbrate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/adumbrate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "affinity",
      "part": "noun",
      "definition": "A natural liking for someone or a close similarity between things.",
      "id": "affinity",
      "level": "everyday",
      "example": "Try using “affinity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/affinity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ambiguity",
      "part": "noun",
      "definition": "The possibility of more than one meaning or interpretation.",
      "id": "ambiguity",
      "level": "everyday",
      "example": "Try using “ambiguity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ambiguity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ambivalent",
      "part": "adjective",
      "definition": "Having mixed or conflicting feelings about something.",
      "id": "ambivalent",
      "level": "everyday",
      "example": "Try using “ambivalent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ambivalent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "anthropomorphic",
      "part": "adjective",
      "definition": "Giving human characteristics to something that is not human.",
      "id": "anthropomorphic",
      "level": "everyday",
      "example": "Try using “anthropomorphic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/anthropomorphic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "apotheosis",
      "part": "noun",
      "definition": "The highest or most developed example of something.",
      "id": "apotheosis",
      "level": "everyday",
      "example": "Try using “apotheosis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/apotheosis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "attenuate",
      "part": "verb",
      "definition": "To reduce the strength, force, or effect of something.",
      "id": "attenuate",
      "level": "everyday",
      "example": "Try using “attenuate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/attenuate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "autonomous",
      "part": "adjective",
      "definition": "Able to act or govern itself independently.",
      "id": "autonomous",
      "level": "everyday",
      "example": "Try using “autonomous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/autonomous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "bifurcate",
      "part": "verb",
      "definition": "To divide into two branches or parts.",
      "id": "bifurcate",
      "level": "everyday",
      "example": "Try using “bifurcate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/bifurcate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "concatenation",
      "part": "noun",
      "definition": "A series of things linked together.",
      "id": "concatenation",
      "level": "everyday",
      "example": "Try using “concatenation” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/concatenation",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "conjecture",
      "part": "noun",
      "definition": "An explanation based on incomplete evidence.",
      "id": "conjecture",
      "level": "everyday",
      "example": "Try using “conjecture” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/conjecture",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "contiguous",
      "part": "adjective",
      "definition": "Touching or sharing a boundary.",
      "id": "contiguous",
      "level": "everyday",
      "example": "Try using “contiguous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/contiguous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "desiccate",
      "part": "verb",
      "definition": "To remove moisture or become thoroughly dry.",
      "id": "desiccate",
      "level": "everyday",
      "example": "Try using “desiccate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/desiccate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "diaphanous",
      "part": "adjective",
      "definition": "So thin and delicate that light can pass through it.",
      "id": "diaphanous",
      "level": "everyday",
      "example": "Try using “diaphanous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/diaphanous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "dissonance",
      "part": "noun",
      "definition": "A lack of harmony between sounds, ideas, or expectations.",
      "id": "dissonance",
      "level": "everyday",
      "example": "Try using “dissonance” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/dissonance",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "equilibrium",
      "part": "noun",
      "definition": "A state of balance between opposing forces or influences.",
      "id": "equilibrium",
      "level": "everyday",
      "example": "Try using “equilibrium” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/equilibrium",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "homogeneous",
      "part": "adjective",
      "definition": "Made up of parts that are alike in kind or character.",
      "id": "homogeneous",
      "level": "everyday",
      "example": "Try using “homogeneous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/homogeneous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "heterogeneous",
      "part": "adjective",
      "definition": "Made up of different kinds of parts.",
      "id": "heterogeneous",
      "level": "everyday",
      "example": "Try using “heterogeneous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/heterogeneous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "intermittent",
      "part": "adjective",
      "definition": "Stopping and starting at intervals rather than continuing steadily.",
      "id": "intermittent",
      "level": "everyday",
      "example": "Try using “intermittent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/intermittent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "lexicon",
      "part": "noun",
      "definition": "The vocabulary of a language, person, or particular subject.",
      "id": "lexicon",
      "level": "everyday",
      "example": "Try using “lexicon” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/lexicon",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "luminescence",
      "part": "noun",
      "definition": "Light produced without the high temperature that causes something to glow from heat.",
      "id": "luminescence",
      "level": "everyday",
      "example": "Try using “luminescence” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/luminescence",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "mnemonic",
      "part": "noun",
      "definition": "A pattern or phrase that helps someone remember information.",
      "id": "mnemonic",
      "level": "everyday",
      "example": "Try using “mnemonic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/mnemonic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "obsolescence",
      "part": "noun",
      "definition": "The process of becoming outdated or no longer used.",
      "id": "obsolescence",
      "level": "everyday",
      "example": "Try using “obsolescence” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/obsolescence",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "polymath",
      "part": "noun",
      "definition": "A person with extensive knowledge in several different subjects.",
      "id": "polymath",
      "level": "everyday",
      "example": "Try using “polymath” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/polymath",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "refractile",
      "part": "adjective",
      "definition": "Able to bend light as it passes through.",
      "id": "refractile",
      "level": "everyday",
      "example": "Try using “refractile” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/refractile",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "epistemology",
      "part": "noun",
      "definition": "The study of knowledge, including how we gain it and how we decide what is justified.",
      "id": "epistemology",
      "level": "everyday",
      "example": "Try using “epistemology” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/epistemology",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "synecdoche",
      "part": "noun",
      "definition": "A figure of speech that uses a part to refer to a whole, such as hands for workers.",
      "id": "synecdoche",
      "level": "everyday",
      "example": "Try using “synecdoche” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/synecdoche",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "transcend",
      "part": "verb",
      "definition": "To go beyond an ordinary limit or level.",
      "id": "transcend",
      "level": "everyday",
      "example": "Try using “transcend” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/transcend",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "undulate",
      "part": "verb",
      "definition": "To move or rise and fall in a smooth, wave-like pattern.",
      "id": "undulate",
      "level": "everyday",
      "example": "Try using “undulate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/undulate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "vernal",
      "part": "adjective",
      "definition": "Relating to spring.",
      "id": "vernal",
      "level": "everyday",
      "example": "Try using “vernal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/vernal",
      "credit": "TeacherTiles definition · Dictionary reference"
    }
  ],
  "challenge": [
    {
      "word": "resilient",
      "part": "adjective",
      "definition": "Able to recover and adapt after difficulty.",
      "id": "resilient",
      "level": "challenge",
      "example": "Try using “resilient” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/resilient",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "resourceful",
      "part": "adjective",
      "definition": "Good at finding useful ways to solve problems.",
      "id": "resourceful",
      "level": "challenge",
      "example": "Try using “resourceful” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/resourceful",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "rigorous",
      "part": "adjective",
      "definition": "Very careful and thorough.",
      "id": "rigorous",
      "level": "challenge",
      "example": "Try using “rigorous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/rigorous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "serene",
      "part": "adjective",
      "definition": "Calm and peaceful.",
      "id": "serene",
      "level": "challenge",
      "example": "Try using “serene” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/serene",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "spontaneous",
      "part": "adjective",
      "definition": "Happening naturally without being planned in advance.",
      "id": "spontaneous",
      "level": "challenge",
      "example": "Try using “spontaneous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/spontaneous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "steadfast",
      "part": "adjective",
      "definition": "Remaining committed even when something becomes difficult.",
      "id": "steadfast",
      "level": "challenge",
      "example": "Try using “steadfast” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/steadfast",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "synthesize",
      "part": "verb",
      "definition": "To combine ideas into a new understanding.",
      "id": "synthesize",
      "level": "challenge",
      "example": "Try using “synthesize” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/synthesize",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "tenacious",
      "part": "adjective",
      "definition": "Holding firmly to a goal and not giving up easily.",
      "id": "tenacious",
      "level": "challenge",
      "example": "Try using “tenacious” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/tenacious",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "tranquil",
      "part": "adjective",
      "definition": "Quiet and peaceful.",
      "id": "tranquil",
      "level": "challenge",
      "example": "Try using “tranquil” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/tranquil",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "versatile",
      "part": "adjective",
      "definition": "Able to be useful in many different ways.",
      "id": "versatile",
      "level": "challenge",
      "example": "Try using “versatile” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/versatile",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "aerodynamic",
      "part": "adjective",
      "definition": "Shaped to move through air with less resistance.",
      "id": "aerodynamic",
      "level": "challenge",
      "example": "Try using “aerodynamic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/aerodynamic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ancestral",
      "part": "adjective",
      "definition": "Relating to people or organisms from earlier generations.",
      "id": "ancestral",
      "level": "challenge",
      "example": "Try using “ancestral” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ancestral",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "aperture",
      "part": "noun",
      "definition": "An opening that allows light or another thing to pass through.",
      "id": "aperture",
      "level": "challenge",
      "example": "Try using “aperture” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/aperture",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "archipelago",
      "part": "noun",
      "definition": "A group or chain of islands.",
      "id": "archipelago",
      "level": "challenge",
      "example": "Try using “archipelago” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/archipelago",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "biodiversity",
      "part": "noun",
      "definition": "The variety of living things in an area.",
      "id": "biodiversity",
      "level": "challenge",
      "example": "Try using “biodiversity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/biodiversity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "biodegradable",
      "part": "adjective",
      "definition": "Able to be broken down naturally by living organisms.",
      "id": "biodegradable",
      "level": "challenge",
      "example": "Try using “biodegradable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/biodegradable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "buoyant",
      "part": "adjective",
      "definition": "Able to float or rise in a fluid.",
      "id": "buoyant",
      "level": "challenge",
      "example": "Try using “buoyant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/buoyant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "catalyst",
      "part": "noun",
      "definition": "A substance that speeds a chemical reaction without being used up overall.",
      "id": "catalyst",
      "level": "challenge",
      "example": "Try using “catalyst” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/catalyst",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "celestial",
      "part": "adjective",
      "definition": "Relating to the sky or outer space.",
      "id": "celestial",
      "level": "challenge",
      "example": "Try using “celestial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/celestial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "cohesion",
      "part": "noun",
      "definition": "The tendency of parts to stick or work together.",
      "id": "cohesion",
      "level": "challenge",
      "example": "Try using “cohesion” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/cohesion",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "combustion",
      "part": "noun",
      "definition": "A chemical process that releases heat, often seen as burning.",
      "id": "combustion",
      "level": "challenge",
      "example": "Try using “combustion” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/combustion",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "condensation",
      "part": "noun",
      "definition": "The change from a gas into a liquid.",
      "id": "condensation",
      "level": "challenge",
      "example": "Try using “condensation” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/condensation",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "constellation",
      "part": "noun",
      "definition": "One of the named regions of the sky associated with a star pattern.",
      "id": "constellation",
      "level": "challenge",
      "example": "Try using “constellation” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/constellation",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "contour",
      "part": "noun",
      "definition": "The outline or shape of a surface.",
      "id": "contour",
      "level": "challenge",
      "example": "Try using “contour” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/contour",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "converge",
      "part": "verb",
      "definition": "To move toward the same point.",
      "id": "converge",
      "level": "challenge",
      "example": "Try using “converge” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/converge",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "correlation",
      "part": "noun",
      "definition": "A relationship in how two things vary, without necessarily causing each other.",
      "id": "correlation",
      "level": "challenge",
      "example": "Try using “correlation” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/correlation",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "crystalline",
      "part": "adjective",
      "definition": "Having an orderly structure made of crystals.",
      "id": "crystalline",
      "level": "challenge",
      "example": "Try using “crystalline” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/crystalline",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "decompose",
      "part": "verb",
      "definition": "To break down into simpler parts.",
      "id": "decompose",
      "level": "challenge",
      "example": "Try using “decompose” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/decompose",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "diffuse",
      "part": "verb",
      "definition": "To spread out over a wider area.",
      "id": "diffuse",
      "level": "challenge",
      "example": "Try using “diffuse” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/diffuse",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "dormant",
      "part": "adjective",
      "definition": "Temporarily inactive but able to become active again.",
      "id": "dormant",
      "level": "challenge",
      "example": "Try using “dormant” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/dormant",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "ecology",
      "part": "noun",
      "definition": "The study of how living things interact with their environment.",
      "id": "ecology",
      "level": "challenge",
      "example": "Try using “ecology” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/ecology",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "endemic",
      "part": "adjective",
      "definition": "Naturally found only in a particular geographic area.",
      "id": "endemic",
      "level": "challenge",
      "example": "Try using “endemic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/endemic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "exoskeleton",
      "part": "noun",
      "definition": "A hard outer covering that supports and protects an animal.",
      "id": "exoskeleton",
      "level": "challenge",
      "example": "Try using “exoskeleton” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/exoskeleton",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "fluctuate",
      "part": "verb",
      "definition": "To rise and fall or change repeatedly.",
      "id": "fluctuate",
      "level": "challenge",
      "example": "Try using “fluctuate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/fluctuate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "germinate",
      "part": "verb",
      "definition": "To begin growing from a seed.",
      "id": "germinate",
      "level": "challenge",
      "example": "Try using “germinate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/germinate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "hemisphere",
      "part": "noun",
      "definition": "Half of a sphere, such as half of Earth.",
      "id": "hemisphere",
      "level": "challenge",
      "example": "Try using “hemisphere” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/hemisphere",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "hibernate",
      "part": "verb",
      "definition": "To enter a prolonged state of reduced activity that conserves energy.",
      "id": "hibernate",
      "level": "challenge",
      "example": "Try using “hibernate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/hibernate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "hypothesis",
      "part": "noun",
      "definition": "A possible explanation that can be tested using evidence.",
      "id": "hypothesis",
      "level": "challenge",
      "example": "Try using “hypothesis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/hypothesis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "illuminate",
      "part": "verb",
      "definition": "To light up something or make an idea clearer.",
      "id": "illuminate",
      "level": "challenge",
      "example": "Try using “illuminate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/illuminate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "increment",
      "part": "noun",
      "definition": "A small increase in an amount.",
      "id": "increment",
      "level": "challenge",
      "example": "Try using “increment” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/increment",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "inertia",
      "part": "noun",
      "definition": "The tendency of an object to resist changes in its motion.",
      "id": "inertia",
      "level": "challenge",
      "example": "Try using “inertia” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/inertia",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "invertebrate",
      "part": "noun",
      "definition": "An animal without a backbone.",
      "id": "invertebrate",
      "level": "challenge",
      "example": "Try using “invertebrate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/invertebrate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "iridescent",
      "part": "adjective",
      "definition": "Showing colors that seem to change as the viewing angle changes.",
      "id": "iridescent",
      "level": "challenge",
      "example": "Try using “iridescent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/iridescent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "latitude",
      "part": "noun",
      "definition": "The angular distance of a place north or south of the equator.",
      "id": "latitude",
      "level": "challenge",
      "example": "Try using “latitude” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/latitude",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "longitude",
      "part": "noun",
      "definition": "The angular distance of a place east or west of the prime meridian.",
      "id": "longitude",
      "level": "challenge",
      "example": "Try using “longitude” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/longitude",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "luminous",
      "part": "adjective",
      "definition": "Giving off or reflecting light.",
      "id": "luminous",
      "level": "challenge",
      "example": "Try using “luminous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/luminous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "meander",
      "part": "verb",
      "definition": "To follow a winding path.",
      "id": "meander",
      "level": "challenge",
      "example": "Try using “meander” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/meander",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "meteorology",
      "part": "noun",
      "definition": "The scientific study of the atmosphere and weather.",
      "id": "meteorology",
      "level": "challenge",
      "example": "Try using “meteorology” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/meteorology",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "metamorphosis",
      "part": "noun",
      "definition": "A major change in body form during an animal's development.",
      "id": "metamorphosis",
      "level": "challenge",
      "example": "Try using “metamorphosis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/metamorphosis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "nocturnal",
      "part": "adjective",
      "definition": "Active mainly at night.",
      "id": "nocturnal",
      "level": "challenge",
      "example": "Try using “nocturnal” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/nocturnal",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "opaque",
      "part": "adjective",
      "definition": "Not allowing light to pass through.",
      "id": "opaque",
      "level": "challenge",
      "example": "Try using “opaque” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/opaque",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perennial",
      "part": "adjective",
      "definition": "Describing a plant that lives for more than two years.",
      "id": "perennial",
      "level": "challenge",
      "example": "Try using “perennial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perennial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "perpendicular",
      "part": "adjective",
      "definition": "Meeting at a right angle.",
      "id": "perpendicular",
      "level": "challenge",
      "example": "Try using “perpendicular” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/perpendicular",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "photosynthesis",
      "part": "noun",
      "definition": "The process by which plants and some other organisms use light to make food.",
      "id": "photosynthesis",
      "level": "challenge",
      "example": "Try using “photosynthesis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/photosynthesis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "porous",
      "part": "adjective",
      "definition": "Having tiny spaces that allow air or liquid to pass through.",
      "id": "porous",
      "level": "challenge",
      "example": "Try using “porous” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/porous",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "precipitation",
      "part": "noun",
      "definition": "Water falling from clouds as rain, snow, sleet, or hail.",
      "id": "precipitation",
      "level": "challenge",
      "example": "Try using “precipitation” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/precipitation",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "proportion",
      "part": "noun",
      "definition": "The relationship between a part and the whole or between different amounts.",
      "id": "proportion",
      "level": "challenge",
      "example": "Try using “proportion” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/proportion",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "prototype",
      "part": "noun",
      "definition": "An early model used to test and improve a design.",
      "id": "prototype",
      "level": "challenge",
      "example": "Try using “prototype” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/prototype",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "refraction",
      "part": "noun",
      "definition": "The change in direction of a wave as it enters a different medium.",
      "id": "refraction",
      "level": "challenge",
      "example": "Try using “refraction” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/refraction",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "replicate",
      "part": "verb",
      "definition": "To make a copy or repeat a process.",
      "id": "replicate",
      "level": "challenge",
      "example": "Try using “replicate” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/replicate",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "reservoir",
      "part": "noun",
      "definition": "A place where water or another supply is stored.",
      "id": "reservoir",
      "level": "challenge",
      "example": "Try using “reservoir” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/reservoir",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "seismic",
      "part": "adjective",
      "definition": "Relating to earthquakes or vibrations in the ground.",
      "id": "seismic",
      "level": "challenge",
      "example": "Try using “seismic” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/seismic",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "soluble",
      "part": "adjective",
      "definition": "Able to dissolve in a particular liquid.",
      "id": "soluble",
      "level": "challenge",
      "example": "Try using “soluble” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/soluble",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "spherical",
      "part": "adjective",
      "definition": "Shaped like a ball.",
      "id": "spherical",
      "level": "challenge",
      "example": "Try using “spherical” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/spherical",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "sustainable",
      "part": "adjective",
      "definition": "Able to continue without using resources faster than they can be replaced.",
      "id": "sustainable",
      "level": "challenge",
      "example": "Try using “sustainable” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/sustainable",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "symbiosis",
      "part": "noun",
      "definition": "A close, long-term relationship between organisms of different species.",
      "id": "symbiosis",
      "level": "challenge",
      "example": "Try using “symbiosis” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/symbiosis",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "symmetry",
      "part": "noun",
      "definition": "A matching arrangement of parts on either side of a line or around a center.",
      "id": "symmetry",
      "level": "challenge",
      "example": "Try using “symmetry” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/symmetry",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "terrestrial",
      "part": "adjective",
      "definition": "Relating to land or to planet Earth.",
      "id": "terrestrial",
      "level": "challenge",
      "example": "Try using “terrestrial” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/terrestrial",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "trajectory",
      "part": "noun",
      "definition": "The path followed by a moving object.",
      "id": "trajectory",
      "level": "challenge",
      "example": "Try using “trajectory” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/trajectory",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "translucent",
      "part": "adjective",
      "definition": "Allowing some light through without showing a clear image.",
      "id": "translucent",
      "level": "challenge",
      "example": "Try using “translucent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/translucent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "turbulent",
      "part": "adjective",
      "definition": "Moving in an irregular, swirling way.",
      "id": "turbulent",
      "level": "challenge",
      "example": "Try using “turbulent” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/turbulent",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "velocity",
      "part": "noun",
      "definition": "The speed of something in a particular direction.",
      "id": "velocity",
      "level": "challenge",
      "example": "Try using “velocity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/velocity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "viscosity",
      "part": "noun",
      "definition": "A measure of how much a fluid resists flowing.",
      "id": "viscosity",
      "level": "challenge",
      "example": "Try using “viscosity” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/viscosity",
      "credit": "TeacherTiles definition · Dictionary reference"
    },
    {
      "word": "zenith",
      "part": "noun",
      "definition": "The point in the sky directly above an observer.",
      "id": "zenith",
      "level": "challenge",
      "example": "Try using “zenith” in a sentence that shows its meaning.",
      "source": "https://dictionary.cambridge.org/dictionary/english/zenith",
      "credit": "TeacherTiles definition · Dictionary reference"
    }
  ]
});

;
/* Reviewed classroom excerpts. Anthology attributions are credited to their printed source; see REVIEW.md. */
window.TeacherTilesQuotes=Object.freeze([
  {
    "text": "I’m not afraid of storms, for I’m learning how to sail my ship.",
    "author": "Louisa May Alcott",
    "work": "Little Women",
    "source": "https://www.gutenberg.org/files/514/514-h/514-h.htm",
    "id": "classroom-quote-001"
  },
  {
    "text": "Nothing great was ever achieved without enthusiasm.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm",
    "id": "classroom-quote-002"
  },
  {
    "text": "Resolve to perform what you ought; perform without fail what you resolve.",
    "author": "Benjamin Franklin",
    "work": "Autobiography",
    "source": "https://www.gutenberg.org/files/20203/20203-h/20203-h.htm",
    "id": "classroom-quote-003"
  },
  {
    "text": "Books are the treasured wealth of the world and the fit inheritance of generations and nations.",
    "author": "Henry David Thoreau",
    "work": "Walden",
    "source": "https://www.gutenberg.org/files/205/205-h/205-h.htm",
    "id": "classroom-quote-004"
  },
  {
    "text": "I like good strong words that mean something.",
    "author": "Louisa May Alcott",
    "work": "Little Women",
    "source": "https://www.gutenberg.org/files/514/514-h/514-h.htm",
    "id": "classroom-quote-005"
  },
  {
    "text": "Let all your things have their places; let each part of your business have its time.",
    "author": "Benjamin Franklin",
    "work": "Autobiography",
    "source": "https://www.gutenberg.org/files/20203/20203-h/20203-h.htm",
    "id": "classroom-quote-006"
  },
  {
    "text": "And let your best be for your friend.",
    "author": "Kahlil Gibran",
    "work": "The Prophet",
    "source": "https://www.gutenberg.org/files/58585/58585-h/58585-h.htm",
    "id": "classroom-quote-007"
  },
  {
    "text": "Things do not change; we change.",
    "author": "Henry David Thoreau",
    "work": "Walden",
    "source": "https://www.gutenberg.org/files/205/205-h/205-h.htm",
    "id": "classroom-quote-008"
  },
  {
    "text": "I learned this, at least, by my experiment; that if one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours.",
    "author": "Henry David Thoreau",
    "work": "Walden",
    "source": "https://www.gutenberg.org/files/205/205-h/205-h.htm",
    "id": "classroom-quote-009"
  },
  {
    "text": "And in the sweetness of friendship let there be laughter, and sharing of pleasures.",
    "author": "Kahlil Gibran",
    "work": "The Prophet",
    "source": "https://www.gutenberg.org/files/58585/58585-h/58585-h.htm",
    "id": "classroom-quote-010"
  },
  {
    "text": "Marilla, isn’t it nice to think that tomorrow is a new day with no mistakes in it yet?",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-011"
  },
  {
    "text": "Kindred spirits are not so scarce as I used to think. It’s splendid to find out there are so many of them in the world.",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-012"
  },
  {
    "text": "I don’t know what lies around the bend, but I’m going to believe that the best does.",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-013"
  },
  {
    "text": "Next to trying and winning, the best thing is trying and failing.",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-014"
  },
  {
    "text": "You mayn’t get the things themselves; but nothing can prevent you from having the fun of looking forward to them.",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-015"
  },
  {
    "text": "There is then creative reading as well as creative writing.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm",
    "id": "classroom-quote-016"
  },
  {
    "text": "The only way to have a friend is to be one.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · Friendship (excerpt)",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm",
    "id": "classroom-quote-017"
  },
  {
    "text": "I will keep on trying, and not get tired, since I have you to help me.",
    "author": "Louisa May Alcott",
    "work": "Little Women · Jo March",
    "source": "https://www.gutenberg.org/files/514/514-h/514-h.htm",
    "id": "classroom-quote-018"
  },
  {
    "text": "I’m so glad I live in a world where there are Octobers.",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm",
    "id": "classroom-quote-019"
  },
  {
    "id": "classroom-quote-020",
    "text": "Isn’t it splendid to think of all the things there are to find out about?",
    "author": "L. M. Montgomery",
    "work": "Anne of Green Gables · Anne Shirley",
    "source": "https://www.gutenberg.org/files/45/45-h/45-h.htm"
  },
  {
    "text": "We judge ourselves by what we feel capable of doing, while others judge us by what we have already done.",
    "author": "Henry Wadsworth Longfellow",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_5",
    "id": "classroom-quote-021"
  },
  {
    "text": "Every person is responsible for all the good within the scope of his abilities, and for no more.",
    "author": "Gail Hamilton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_5",
    "id": "classroom-quote-022"
  },
  {
    "text": "An able man shows his spirit by gentle words and resolute actions.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_5",
    "id": "classroom-quote-023"
  },
  {
    "text": "The thing done avails, and not what is said about it.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_6",
    "id": "classroom-quote-024"
  },
  {
    "text": "Action may not always bring happiness; but there is no happiness without action.",
    "author": "Benjamin Disraeli",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_6",
    "id": "classroom-quote-025"
  },
  {
    "text": "Every man feels instinctively that all the beautiful sentiments in the world weigh less than a single lovely action.",
    "author": "James Russell Lowell",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_7",
    "id": "classroom-quote-026"
  },
  {
    "text": "Deliberate with caution, but act with decision; and yield with graciousness, or oppose with firmness.",
    "author": "Charles Caleb Colton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_7",
    "id": "classroom-quote-027"
  },
  {
    "text": "Our acts make or mar us,—we are the children of our own deeds.",
    "author": "Victor Hugo",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_7",
    "id": "classroom-quote-028"
  },
  {
    "text": "Man, being essentially active, must find in activity his joy, as well as his beauty and glory; and labor, like everything else that is good, is its own reward.",
    "author": "Edwin Percy Whipple",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_7",
    "id": "classroom-quote-029"
  },
  {
    "text": "Adversity has the effect of eliciting talents, which, in prosperous circumstances, would have lain dormant.",
    "author": "Horace",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_8",
    "id": "classroom-quote-030"
  },
  {
    "text": "A loving heart is the truest wisdom.",
    "author": "Charles Dickens",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_10",
    "id": "classroom-quote-031"
  },
  {
    "text": "If wrinkles must be written upon our brows, let them not be written upon the heart. The spirit should not grow old.",
    "author": "James A. Garfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_12",
    "id": "classroom-quote-032"
  },
  {
    "text": "We should be careful to deserve a good reputation by doing well; and when that care is once taken, not to be over anxious about the success.",
    "author": "Rochester",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_13",
    "id": "classroom-quote-033"
  },
  {
    "text": "When angry, count ten before you speak; if very angry, a hundred.",
    "author": "Jefferson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_16",
    "id": "classroom-quote-034"
  },
  {
    "text": "The perfection of art is to conceal art.",
    "author": "Quintilian",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_16",
    "id": "classroom-quote-035"
  },
  {
    "text": "Beauty is at once the ultimate principle and the highest aim of art.",
    "author": "Johann Wolfgang von Goethe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_17",
    "id": "classroom-quote-036"
  },
  {
    "text": "Art does not imitate, but interpret.",
    "author": "Giuseppe Mazzini",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_17",
    "id": "classroom-quote-037"
  },
  {
    "text": "Keep good company, and you shall be of the number.",
    "author": "George Herbert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_17",
    "id": "classroom-quote-038"
  },
  {
    "text": "The contemplation of celestial things will make a man both speak and think more sublimely and magnificently when he descends to human affairs.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_18",
    "id": "classroom-quote-039"
  },
  {
    "text": "Choose an author as you choose a friend.",
    "author": "Wentworth Dillon, Earl of Roscommon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_20",
    "id": "classroom-quote-040"
  },
  {
    "text": "He who proposes to be an author should first be a student.",
    "author": "John Dryden",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_20",
    "id": "classroom-quote-041"
  },
  {
    "text": "Never write on a subject without having first read yourself full on it; and never read on a subject till you have thought yourself hungry on it.",
    "author": "Jean Paul",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_21",
    "id": "classroom-quote-042"
  },
  {
    "text": "The two most engaging powers of an author are to make new things familiar, and familiar things new.",
    "author": "William Makepeace Thackeray",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_21",
    "id": "classroom-quote-043"
  },
  {
    "text": "To write well is to think well, to feel well, and to render well; it is to possess at once intellect, soul and taste.",
    "author": "Buffon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_21",
    "id": "classroom-quote-044"
  },
  {
    "text": "It is beauty that begins to please, and tenderness that completes the charm.",
    "author": "Fontenelle",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_23",
    "id": "classroom-quote-045"
  },
  {
    "text": "Happily there exists more than one kind of beauty. There is the beauty of infancy, the beauty of youth, the beauty of maturity, and, believe me, ladies and gentlemen, the beauty of age.",
    "author": "George Augustus Sala",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_23",
    "id": "classroom-quote-046"
  },
  {
    "text": "The most natural beauty in the world is honesty and moral truth.",
    "author": "Shaftesbury",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_24",
    "id": "classroom-quote-047"
  },
  {
    "text": "Every year of my life I grow more convinced that it is wisest and best to fix our attention on the beautiful and good and dwell as little as possible on the dark and the base.",
    "author": "Cecil",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_24",
    "id": "classroom-quote-048"
  },
  {
    "text": "Good nature will always supply the absence of beauty; but beauty cannot supply the absence of good nature.",
    "author": "Addison",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_24",
    "id": "classroom-quote-049"
  },
  {
    "text": "Never lose a chance of saying a kind word. As Collingwood never saw a vacant place in his estate but he took an acorn out of his pocket and popped it in, so deal with your compliments through life. An acorn costs nothing; but it may sprout into a prodigious bit of timber.",
    "author": "William Makepeace Thackeray",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_26",
    "id": "classroom-quote-050"
  },
  {
    "text": "Genuine benevolence is not stationary, but peripatetic. It goeth about doing good.",
    "author": "Nevins",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_26",
    "id": "classroom-quote-051"
  },
  {
    "text": "Good, the more communicated, more abundant grows.",
    "author": "John Milton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_29",
    "id": "classroom-quote-052"
  },
  {
    "text": "Bigotry dwarfs the soul by shutting out the truth.",
    "author": "Edwin Hubbell Chapin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_30",
    "id": "classroom-quote-053"
  },
  {
    "text": "The great lesson of biography is to show what man can be and do at his best. A noble life put fairly on record acts like an inspiration to others.",
    "author": "Samuel Smiles",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_30",
    "id": "classroom-quote-054"
  },
  {
    "text": "Biography, especially the biography of the great and good, who have risen by their own exertions from poverty and obscurity to eminence and usefulness, is an inspiring and ennobling study. Its direct tendency is to reproduce the excellence it records.",
    "author": "Horace Mann",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_30",
    "id": "classroom-quote-055"
  },
  {
    "text": "Where boasting ends, there dignity begins.",
    "author": "Young",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_31",
    "id": "classroom-quote-056"
  },
  {
    "text": "The less people speak of their greatness the more we think of it.",
    "author": "Francis Bacon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_31",
    "id": "classroom-quote-057"
  },
  {
    "text": "No book can be so good as to be profitable when negligently read.",
    "author": "Seneca",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_31",
    "id": "classroom-quote-058"
  },
  {
    "text": "I like books. I was born and bred among them, and have the easy feeling, when I get in their presence, that a stable-boy has among horses.",
    "author": "Oliver Wendell Holmes",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_31",
    "id": "classroom-quote-059"
  },
  {
    "text": "Nothing can supply the place of books. They are cheering or soothing companions in solitude, illness, affliction. The wealth of both continents would not compensate for the good they impart.",
    "author": "William Ellery Channing",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_32",
    "id": "classroom-quote-060"
  },
  {
    "text": "When a book raises your spirit, and inspires you with noble and courageous feelings, seek for no other rule to judge the work by; it is good, and made by a good workman.",
    "author": "Jean de La Bruyère",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_32",
    "id": "classroom-quote-061"
  },
  {
    "text": "The books which help you most are those which make you think the most. The hardest way of learning is by easy reading: but a great book that comes from a great thinker—it is a ship of thought, deep freighted with truth and with beauty.",
    "author": "Theodore Parker",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_33",
    "id": "classroom-quote-062"
  },
  {
    "text": "Brevity is the soul of wit, and tediousness the limbs and outward flourishes.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_33",
    "id": "classroom-quote-063"
  },
  {
    "text": "If you would be pungent, be brief; for it is with words as with sunbeams—the more they are condensed the deeper they burn.",
    "author": "Robert Southey",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_33",
    "id": "classroom-quote-064"
  },
  {
    "text": "The more an idea is developed the more concise becomes its expression; the more a tree is pruned, the better is the fruit.",
    "author": "Alfred Bougeant",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_33",
    "id": "classroom-quote-065"
  },
  {
    "text": "The more you say the less people remember. The fewer the words, the greater the profit.",
    "author": "François Fénelon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_33",
    "id": "classroom-quote-066"
  },
  {
    "text": "Brevity is the child of silence, and is a credit to its parentage.",
    "author": "Henry Wheeler Shaw",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_34",
    "id": "classroom-quote-067"
  },
  {
    "text": "When a man has no design but to speak plain truth, he may say a great deal in a very narrow compass.",
    "author": "Richard Steele",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_34",
    "id": "classroom-quote-068"
  },
  {
    "text": "Few people do business well who do nothing else.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_35",
    "id": "classroom-quote-069"
  },
  {
    "text": "It is a good thing to learn caution by the misfortunes of others.",
    "author": "Publius Syrus",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_35",
    "id": "classroom-quote-070"
  },
  {
    "text": "Caution is the eldest child of wisdom.",
    "author": "Victor Hugo",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_36",
    "id": "classroom-quote-071"
  },
  {
    "text": "The great hope of society is individual character.",
    "author": "William Ellery Channing",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_36",
    "id": "classroom-quote-072"
  },
  {
    "text": "Never does a man portray his own character more vividly than in his manner of portraying another.",
    "author": "Jean Paul",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_36",
    "id": "classroom-quote-073"
  },
  {
    "text": "There are beauties of character which, like the night-blooming cereus, are closed against the glare and turbulence of every-day life, and bloom only in shade and solitude, and beneath the quiet stars.",
    "author": "Henry Theodore Tuckerman",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_37",
    "id": "classroom-quote-074"
  },
  {
    "text": "There are many persons of whom it may be said that they have no other possession in the world but their character, and yet they stand as firmly upon it as any crowned king.",
    "author": "Samuel Smiles",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_37",
    "id": "classroom-quote-075"
  },
  {
    "text": "Every man has three characters—that which he exhibits, that which he has, and that which he thinks he has.",
    "author": "Alphonse Karr",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_37",
    "id": "classroom-quote-076"
  },
  {
    "text": "A good character is in all cases the fruit of personal exertion. It is not inherited from parents, it is not created by external advantages, it is no necessary appendage of birth, wealth, talents, or station; but it is the result of one's own endeavors.",
    "author": "Hawes",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_38",
    "id": "classroom-quote-077"
  },
  {
    "text": "Actions, looks, words, steps, form the alphabet by which you may spell characters.",
    "author": "Lavater",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_38",
    "id": "classroom-quote-078"
  },
  {
    "text": "We should give as we would receive, cheerfully, quickly, and without hesitation; for there is no grace in a benefit that sticks to the fingers.",
    "author": "Seneca",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_40",
    "id": "classroom-quote-079"
  },
  {
    "text": "As the purse is emptied the heart is filled.",
    "author": "Victor Hugo",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_41",
    "id": "classroom-quote-080"
  },
  {
    "text": "Inner sunshine warms not only the heart of the owner, but all who come in contact with it.",
    "author": "James Thomas Fields",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_42",
    "id": "classroom-quote-081"
  },
  {
    "text": "The way to cheerfulness is to keep our bodies in exercise and our minds at ease.",
    "author": "Richard Steele",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_42",
    "id": "classroom-quote-082"
  },
  {
    "text": "If I were to choose among all gifts and qualities that which, on the whole, makes life pleasantest, I should select the love of children. No circumstance can render this world wholly a solitude to one who has this possession.",
    "author": "T.W. Higginson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_42",
    "id": "classroom-quote-083"
  },
  {
    "text": "In trying to teach children a great deal in a short time, they are treated not as though the race they were to run was for life, but simply a three-mile heat.",
    "author": "Horace Mann",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_43",
    "id": "classroom-quote-084"
  },
  {
    "text": "Blessed be the hand that prepares a pleasure for a child, for there is no saying when and where it may bloom forth.",
    "author": "Douglas Jerrold",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_43",
    "id": "classroom-quote-085"
  },
  {
    "text": "Where children are there is the golden age.",
    "author": "Novalis",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_44",
    "id": "classroom-quote-086"
  },
  {
    "text": "The integrity of men is to be measured by their conduct, not by their professions.",
    "author": "Junius",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_49",
    "id": "classroom-quote-087"
  },
  {
    "text": "A man, like a watch, is to be valued for his manner of going.",
    "author": "William Penn",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_49",
    "id": "classroom-quote-088"
  },
  {
    "text": "Enjoy your own life without comparing it with that of another.",
    "author": "Condorcet",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_53",
    "id": "classroom-quote-089"
  },
  {
    "text": "Contentment is a pearl of great price, and whoever procures it at the expense of ten thousand desires makes a wise and a happy purchase.",
    "author": "Balguy",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_54",
    "id": "classroom-quote-090"
  },
  {
    "text": "He is richest who is content with the least; for content is the wealth of nature.",
    "author": "Socrates",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_54",
    "id": "classroom-quote-091"
  },
  {
    "text": "True contentment depends not upon what we have; a tub was large enough for Diogenes, but a world was too little for Alexander.",
    "author": "Charles Caleb Colton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-092"
  },
  {
    "text": "Unless we find repose within ourselves, it is vain to seek it elsewhere.",
    "author": "Hosea Ballou",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-093"
  },
  {
    "text": "The pith of conversation does not consist in exhibiting your own superior knowledge on matters of small consequence, but in enlarging, improving and correcting the information you possess by the authority of others.",
    "author": "Sir Walter Scott",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-094"
  },
  {
    "text": "There are three things in speech that ought to be considered before some things are spoken—the manner, the place and the time.",
    "author": "Robert Southey",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-095"
  },
  {
    "text": "He who sedulously attends, pointedly asks, calmly speaks, coolly answers, and ceases when he has no more to say, is in possession of some of the best requisites of man.",
    "author": "Lavater",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-096"
  },
  {
    "text": "Not only to say the right thing in the right place, but, far more difficult still, to leave unsaid the wrong thing at the tempting moment.",
    "author": "George Augustus Sala",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_55",
    "id": "classroom-quote-097"
  },
  {
    "text": "One thing which makes us find so few people who appear reasonable and agreeable in conversation is, that there is scarcely any one who does not think more of what he is about to say than of answering precisely what is said to him.",
    "author": "François de La Rochefoucauld",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_56",
    "id": "classroom-quote-098"
  },
  {
    "text": "I can easier teach twenty what were good to be done, than be one of the twenty to follow mine own teaching.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_57",
    "id": "classroom-quote-099"
  },
  {
    "text": "Never leave that till to-morrow which you can do to-day.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_235",
    "id": "classroom-quote-100"
  },
  {
    "text": "Consult your friend on all things, especially on those which respect yourself. His counsel may then be useful, where your own self-love might impair your judgment.",
    "author": "Seneca",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_57",
    "id": "classroom-quote-101"
  },
  {
    "text": "Courage consists not in blindly overlooking danger, but in seeing it and conquering it.",
    "author": "Jean Paul",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_58",
    "id": "classroom-quote-102"
  },
  {
    "text": "The truest courage is always mixed with circumspection; this being the quality which distinguishes the courage of the wise from the hardiness of the rash and foolish.",
    "author": "Jones of Nayland",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_58",
    "id": "classroom-quote-103"
  },
  {
    "text": "It is easy to criticise an author, but it is difficult to appreciate him.",
    "author": "Vauvenargues",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_61",
    "id": "classroom-quote-104"
  },
  {
    "text": "It is much easier to be critical than to be correct.",
    "author": "Benjamin Disraeli",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_61",
    "id": "classroom-quote-105"
  },
  {
    "text": "True delicacy, that most beautiful heart-leaf of humanity, exhibits itself most significantly in little things.",
    "author": "Mary Howitt",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_66",
    "id": "classroom-quote-106"
  },
  {
    "text": "Delicacy is to the mind what fragrance is to the fruit.",
    "author": "Achilles Poincelot",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_66",
    "id": "classroom-quote-107"
  },
  {
    "text": "Difficulties strengthen the mind, as well as labor does the body.",
    "author": "Seneca",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_67",
    "id": "classroom-quote-108"
  },
  {
    "text": "Our life is full of discord; but by forbearance and virtue this same discord can be turned to harmony.",
    "author": "James Ellis",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_68",
    "id": "classroom-quote-109"
  },
  {
    "text": "There are many more shining qualities in the mind of man, but there is none so useful as discretion.",
    "author": "Addison",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_68",
    "id": "classroom-quote-110"
  },
  {
    "text": "Discretion in speech is more than eloquence.",
    "author": "Francis Bacon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_68",
    "id": "classroom-quote-111"
  },
  {
    "text": "The better part of valor is discretion.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_69",
    "id": "classroom-quote-112"
  },
  {
    "text": "Discretion is the perfection of reason, and a guide to win all the duties of life.",
    "author": "Addison",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_69",
    "id": "classroom-quote-113"
  },
  {
    "text": "Duty grows everywhere, like children, like grass.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_72",
    "id": "classroom-quote-114"
  },
  {
    "text": "The true way to render ourselves happy is to love our duty and find in it our pleasure.",
    "author": "Mme. de Motteville",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_72",
    "id": "classroom-quote-115"
  },
  {
    "text": "There is no substitute for thorough-going, ardent and sincere earnestness.",
    "author": "Charles Dickens",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_76",
    "id": "classroom-quote-116"
  },
  {
    "text": "Beware of little expenses; a small leak will sink a great ship.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_76",
    "id": "classroom-quote-117"
  },
  {
    "text": "If you know how to spend less than you get you have the philosopher's stone.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_76",
    "id": "classroom-quote-118"
  },
  {
    "text": "Be saving, but not at the cost of all liberality. Have the soul of a king and the hand of a wise economist.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_76",
    "id": "classroom-quote-119"
  },
  {
    "text": "The true order of learning should be first, what is necessary; second, what is useful, and third, what is ornamental. To reverse this arrangement is like beginning to build at the top of the edifice.",
    "author": "Lydia Sigourney",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_77",
    "id": "classroom-quote-120"
  },
  {
    "text": "Next in importance to freedom and justice, is popular education, without which neither justice nor freedom can be permanently maintained.",
    "author": "James A. Garfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_78",
    "id": "classroom-quote-121"
  },
  {
    "text": "On the diffusion of education among the people rests the preservation and perpetuation of our free institutions.",
    "author": "Daniel Webster",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_78",
    "id": "classroom-quote-122"
  },
  {
    "text": "Do not ask if a man has been through college; ask if a college has been through him; if he is a walking university.",
    "author": "Edwin Hubbell Chapin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_78",
    "id": "classroom-quote-123"
  },
  {
    "text": "The aim of education should be to teach us rather how to think than what to think,—rather to improve our minds, so as to enable us to think for ourselves, than to load the memory with the thoughts of other men.",
    "author": "Beattie",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_79",
    "id": "classroom-quote-124"
  },
  {
    "text": "Into what boundless life does education admit us. Every truth gained through it expands a moment of time into illimitable being—positively enlarges our existence, and endows us with qualities which time cannot weaken or destroy.",
    "author": "Edwin Hubbell Chapin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_79",
    "id": "classroom-quote-125"
  },
  {
    "text": "True eloquence consists in saying all that is necessary, and nothing but what is necessary.",
    "author": "François de La Rochefoucauld",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_80",
    "id": "classroom-quote-126"
  },
  {
    "text": "There is as much eloquence in the tone of voice, in the eyes, and in the air of a speaker, as in his choice of words.",
    "author": "François de La Rochefoucauld",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_80",
    "id": "classroom-quote-127"
  },
  {
    "text": "The rust rots the steel which use preserves.",
    "author": "Edward Bulwer-Lytton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_81",
    "id": "classroom-quote-128"
  },
  {
    "text": "Every production of genius must be the production of enthusiasm.",
    "author": "Benjamin Disraeli",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_81",
    "id": "classroom-quote-129"
  },
  {
    "text": "Let us recognize the beauty and power of true enthusiasm; and whatever we may do to enlighten ourselves and others, guard against checking or chilling a single earnest sentiment.",
    "author": "Henry Theodore Tuckerman",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_81",
    "id": "classroom-quote-130"
  },
  {
    "text": "Every great and commanding movement in the annals of the world is the triumph of enthusiasm.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_81",
    "id": "classroom-quote-131"
  },
  {
    "text": "Let us beware of losing our enthusiasms. Let us ever glory in something, and strive to retain our admiration for all that would ennoble, and our interest in all that would enrich and beautify our life.",
    "author": "Phillips Brooks",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_81",
    "id": "classroom-quote-132"
  },
  {
    "text": "People seldom improve when they have no other model but themselves to copy after.",
    "author": "Oliver Goldsmith",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_85",
    "id": "classroom-quote-133"
  },
  {
    "text": "A wise and good man will turn examples of all sorts to his own advantage. The good he will make his patterns, and strive to equal or excel them. The bad he will by all means avoid.",
    "author": "Thomas à Kempis",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_85",
    "id": "classroom-quote-134"
  },
  {
    "text": "None preaches better than the ant, and she says nothing.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_85",
    "id": "classroom-quote-135"
  },
  {
    "text": "I am satisfied that we are less convinced by what we hear than by what we see.",
    "author": "Herodotus",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_85",
    "id": "classroom-quote-136"
  },
  {
    "text": "The best teachers of humanity are the lives of great men.",
    "author": "Samuel Johnson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_86",
    "id": "classroom-quote-137"
  },
  {
    "text": "Exercise is the chief source of improvement in all our faculties.",
    "author": "Blair",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_87",
    "id": "classroom-quote-138"
  },
  {
    "text": "To Truth's house there is a single door, which is experience.",
    "author": "Bayard Taylor",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_87",
    "id": "classroom-quote-139"
  },
  {
    "text": "Experience does take dreadfully high school-wages, but he teaches like no other.",
    "author": "Thomas Carlyle",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_87",
    "id": "classroom-quote-140"
  },
  {
    "text": "Experience is a grindstone; and it is lucky for us if we can get brightened by it, and not ground.",
    "author": "Henry Wheeler Shaw",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_87",
    "id": "classroom-quote-141"
  },
  {
    "text": "It may serve as a comfort to us in all our calamities and afflictions that he that loses anything and gets wisdom by it is a gainer by the loss.",
    "author": "L'Estrange",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_87",
    "id": "classroom-quote-142"
  },
  {
    "text": "Whatever may be the temporary applause of men, or the expressions of public opinion, it may be asserted without fear of contradiction, that no true and permanent fame can be founded, except in labors which promote the happiness of mankind.",
    "author": "Charles Sumner",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_90",
    "id": "classroom-quote-143"
  },
  {
    "text": "Write your name in kindness, love and mercy on the hearts of the thousands you come in contact with year by year, and you will never be forgotten.",
    "author": "Chalmers",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_90",
    "id": "classroom-quote-144"
  },
  {
    "text": "Nothing is more noble, nothing more venerable than fidelity. Faithfulness and truth are the most sacred excellences and endowments of the human mind.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_92",
    "id": "classroom-quote-145"
  },
  {
    "text": "He that cannot forgive others breaks the bridge over which he must pass himself; for every man has need to be forgiven.",
    "author": "Lord Herbert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_96",
    "id": "classroom-quote-146"
  },
  {
    "text": "They who forgive most shall be most forgiven.",
    "author": "Bailey",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_96",
    "id": "classroom-quote-147"
  },
  {
    "text": "Life, that ever needs forgiveness, has, for its first duty, to forgive.",
    "author": "Edward Bulwer-Lytton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_97",
    "id": "classroom-quote-148"
  },
  {
    "text": "Fortitude implies a firmness and strength of mind, that enables us to do and suffer as we ought. It rises upon an opposition, and, like a river, swells the higher for having its course stopped.",
    "author": "Jeremy Collier",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_97",
    "id": "classroom-quote-149"
  },
  {
    "text": "True fortitude I take to be the quiet possession of a man's self, and an undisturbed doing his duty, whatever evil besets or danger lies in his way.",
    "author": "Locke",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_97",
    "id": "classroom-quote-150"
  },
  {
    "text": "The prudent man really frames his own fortunes for himself.",
    "author": "Plautus",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_98",
    "id": "classroom-quote-151"
  },
  {
    "text": "Let fortune do her worst, whatever she makes us lose, so long as she never makes us lose our honesty and our independence.",
    "author": "Alexander Pope",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_98",
    "id": "classroom-quote-152"
  },
  {
    "text": "Every man is the architect of his own fortune.",
    "author": "Sallust",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_98",
    "id": "classroom-quote-153"
  },
  {
    "text": "Freedom is not caprice but room to enlarge.",
    "author": "C.A. Bartol",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_99",
    "id": "classroom-quote-154"
  },
  {
    "text": "The only freedom worth possessing is that which gives enlargement to a people's energy, intellect, and virtues.",
    "author": "William Ellery Channing",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_99",
    "id": "classroom-quote-155"
  },
  {
    "text": "Friendship is the only thing in the world concerning the usefulness of which all mankind are agreed.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_100",
    "id": "classroom-quote-156"
  },
  {
    "text": "He is a friend indeed who proves himself a friend in need.",
    "author": "Plautus",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_100",
    "id": "classroom-quote-157"
  },
  {
    "text": "A friendship that makes the least noise is very often the most useful; for which reason I should prefer a prudent friend to a zealous one.",
    "author": "Addison",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_100",
    "id": "classroom-quote-158"
  },
  {
    "text": "A slender acquaintance with the world must convince every man that actions, not words, are the true criterion of the attachment of friends; and that the most liberal professions of good-will are very far from being the surest marks of it.",
    "author": "George Washington",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_100",
    "id": "classroom-quote-159"
  },
  {
    "text": "Real friendship is a slow grower, and never thrives unless engrafted upon a stock of known and reciprocal merit.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_101",
    "id": "classroom-quote-160"
  },
  {
    "text": "Be slow to fall into friendship; but when thou art in continue firm and constant.",
    "author": "Socrates",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_101",
    "id": "classroom-quote-161"
  },
  {
    "text": "Be slow in choosing a friend, slower in changing.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-162"
  },
  {
    "text": "The greatest medicine is a true friend.",
    "author": "William Temple",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-163"
  },
  {
    "text": "True friends visit us in prosperity only when invited, but in adversity they come without invitation.",
    "author": "Theophrastus",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-164"
  },
  {
    "text": "True happiness consists not in the multitude of friends, but in the worth and choice.",
    "author": "Samuel Johnson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-165"
  },
  {
    "text": "Frugality is founded on the principle that all riches have limits.",
    "author": "Edmund Burke",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-166"
  },
  {
    "text": "The world has not yet learned the riches of frugality.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_102",
    "id": "classroom-quote-167"
  },
  {
    "text": "It is vain to be always looking toward the future and never acting toward it.",
    "author": "J.F. Boyes",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_103",
    "id": "classroom-quote-168"
  },
  {
    "text": "The best preparation for the future is the present well seen to, the last duty done.",
    "author": "George Macdonald",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_103",
    "id": "classroom-quote-169"
  },
  {
    "text": "All my experience of the world teaches me that in ninety-nine cases out of a hundred the safe side and the just side of a question is the generous side and the merciful side.",
    "author": "Anna Brownell Jameson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_104",
    "id": "classroom-quote-170"
  },
  {
    "text": "Generosity is only benevolence in practice.",
    "author": "Bishop Ken",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_104",
    "id": "classroom-quote-171"
  },
  {
    "text": "The secret pleasure of a generous act is the great mind's great bribe.",
    "author": "John Dryden",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_104",
    "id": "classroom-quote-172"
  },
  {
    "text": "Men of the noblest dispositions think themselves happiest when others share their happiness with them.",
    "author": "Duncan",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_105",
    "id": "classroom-quote-173"
  },
  {
    "text": "In giving, a man receives more than he gives; and the more is in proportion to the worth of the thing given.",
    "author": "George Macdonald",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_105",
    "id": "classroom-quote-174"
  },
  {
    "text": "Genius unexerted is no more genius than a bushel of acorns is a forest of oaks.",
    "author": "Henry Ward Beecher",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_105",
    "id": "classroom-quote-175"
  },
  {
    "text": "The first and last thing which is required of genius is the love of truth.",
    "author": "Johann Wolfgang von Goethe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_106",
    "id": "classroom-quote-176"
  },
  {
    "text": "Genius is the gold in the mine, talent is the miner who works and brings it out.",
    "author": "Marguerite Gardiner, Countess of Blessington",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_106",
    "id": "classroom-quote-177"
  },
  {
    "text": "I know no such thing as genius,—genius is nothing but labor and diligence.",
    "author": "William Hogarth",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_106",
    "id": "classroom-quote-178"
  },
  {
    "text": "Education begins the gentleman, but reading, good company, and reflection must finish him.",
    "author": "Locke",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_107",
    "id": "classroom-quote-179"
  },
  {
    "text": "Gentleman is a term which does not apply to any station, but to the mind and the feelings in every station.",
    "author": "Talfourd",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_108",
    "id": "classroom-quote-180"
  },
  {
    "text": "The road to glory would cease to be arduous if it were trite and trodden; and great minds must be ready not only to take opportunities but to make them.",
    "author": "Charles Caleb Colton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_109",
    "id": "classroom-quote-181"
  },
  {
    "text": "True glory consists in doing what deserves to be written, in writing what deserves to be read, and in so living as to make the world happier and better for our living in it.",
    "author": "Pliny",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_110",
    "id": "classroom-quote-182"
  },
  {
    "text": "A good deed is never lost; he who sows courtesy reaps friendship, and he who plants kindness gathers love.",
    "author": "Basil",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_114",
    "id": "classroom-quote-183"
  },
  {
    "text": "It is only great souls that know how much glory there is in being good.",
    "author": "Sophocles",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_114",
    "id": "classroom-quote-184"
  },
  {
    "text": "Do good by stealth, and blush to find it fame.",
    "author": "Alexander Pope",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_114",
    "id": "classroom-quote-185"
  },
  {
    "text": "Every day should be distinguished by at least one particular act of love.",
    "author": "Lavater",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_114",
    "id": "classroom-quote-186"
  },
  {
    "text": "He that does good for good's sake seeks neither praise nor reward, though sure of both at last.",
    "author": "William Penn",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_115",
    "id": "classroom-quote-187"
  },
  {
    "text": "Some good we all can do; and if we do all that is in our power, however little that power may be, we have performed our part, and may be as near perfection as those whose influence extends over kingdoms, and whose good actions are felt and applauded by thousands.",
    "author": "Bowdler",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_115",
    "id": "classroom-quote-188"
  },
  {
    "text": "Grace has been defined, the outward expression of the inward harmony of the soul.",
    "author": "Hazlitt",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_116",
    "id": "classroom-quote-189"
  },
  {
    "text": "He who receives a good turn, should never forget it: he who does one, should never remember it.",
    "author": "Charron",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_116",
    "id": "classroom-quote-190"
  },
  {
    "text": "A really great man is known by three signs,—generosity in the design, humanity in the execution, and moderation in success.",
    "author": "Bismarck",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_119",
    "id": "classroom-quote-191"
  },
  {
    "text": "Nothing is more simple than greatness; indeed, to be simple is to be great.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_119",
    "id": "classroom-quote-192"
  },
  {
    "text": "What an argument in favor of social connections is the observation that by communicating our grief we have less, and by communicating our pleasure we have more.",
    "author": "Greville",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_120",
    "id": "classroom-quote-193"
  },
  {
    "text": "The law of the harvest is to reap more than you sow. Sow an act, and you reap a habit; sow a habit, and you reap a character; sow a character, and you reap a destiny.",
    "author": "G.D. Boardman",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_122",
    "id": "classroom-quote-194"
  },
  {
    "text": "Happiness in this world, when it comes, comes incidentally. Make it the object of pursuit, and it leads us a wild-goose chase, and is never attained. Follow some other object, and very possibly we may find that we have caught happiness without dreaming of it.",
    "author": "Nathaniel Hawthorne",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_124",
    "id": "classroom-quote-195"
  },
  {
    "text": "The happiness of the tender heart is increased by what it can take away from the wretchedness of others.",
    "author": "J. Petit-Senn",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_124",
    "id": "classroom-quote-196"
  },
  {
    "text": "The happiness of life is made up of minute fractions,—the little, soon-forgotten charities of a kiss, a smile, a kind look, a heartfelt compliment in the disguise of a playful raillery, and the countless other infinitesimals of pleasant thought and feeling.",
    "author": "Samuel Taylor Coleridge",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_124",
    "id": "classroom-quote-197"
  },
  {
    "text": "A heart to resolve, a head to contrive, and a hand to execute.",
    "author": "Edward Gibbon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_127",
    "id": "classroom-quote-198"
  },
  {
    "text": "The heart that has once been bathed in love's pure fountain retains the pulse of youth forever.",
    "author": "Walter Savage Landor",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_127",
    "id": "classroom-quote-199"
  },
  {
    "text": "A loving heart carries with it, under every parallel of latitude, the warmth and light of the tropics. It plants its Eden in the wilderness and solitary place, and sows with flowers the gray desolation of rock and mosses.",
    "author": "John Greenleaf Whittier",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_127",
    "id": "classroom-quote-200"
  },
  {
    "text": "We can all be heroes in our virtues, in our homes, in our lives.",
    "author": "James Ellis",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_129",
    "id": "classroom-quote-201"
  },
  {
    "text": "Each man is a hero and an oracle to somebody; and to that person whatever he says has an enhanced value.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_130",
    "id": "classroom-quote-202"
  },
  {
    "text": "History maketh a young man to be old, without either wrinkles or gray hairs,—privileging him with the experience of age, without either the infirmities or inconveniences thereof.",
    "author": "Thomas Fuller",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_130",
    "id": "classroom-quote-203"
  },
  {
    "text": "I must do something to keep my thoughts fresh and growing. I dread nothing so much as falling into a rut and feeling myself becoming a fossil.",
    "author": "James A. Garfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_235",
    "id": "classroom-quote-204"
  },
  {
    "text": "History is the depository of great actions, the witness of what is past, the example and instructor of the present, and monitor to the future.",
    "author": "Cervantes",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_130",
    "id": "classroom-quote-205"
  },
  {
    "text": "He is happiest, be he king or peasant, who finds peace in his home.",
    "author": "Johann Wolfgang von Goethe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_131",
    "id": "classroom-quote-206"
  },
  {
    "text": "Honesty needs no disguise nor ornament; be plain.",
    "author": "Otway",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_133",
    "id": "classroom-quote-207"
  },
  {
    "text": "The first step toward greatness is to be honest, says the proverb; but the proverb fails to state the case strong enough. Honesty is not only \"the first step toward greatness,\"—it is greatness itself.",
    "author": "Christian Nestell Bovee",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_133",
    "id": "classroom-quote-208"
  },
  {
    "text": "No man is bound to be rich or great,—no, nor to be wise; but every man is bound to be honest.",
    "author": "Sir Benjamin Rudyard",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_133",
    "id": "classroom-quote-209"
  },
  {
    "text": "All other knowledge is hurtful to him who has not honesty and good-nature.",
    "author": "Montaigne",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_134",
    "id": "classroom-quote-210"
  },
  {
    "text": "What is becoming is honest, and whatever is honest must always be becoming.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_134",
    "id": "classroom-quote-211"
  },
  {
    "text": "It is not the quantity of the meat, but the cheerfulness of the guests, which makes the feast.",
    "author": "Clarendon",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_135",
    "id": "classroom-quote-212"
  },
  {
    "text": "There is an emanation from the heart in genuine hospitality which cannot be described, but is immediately felt and puts the stranger at once at his ease.",
    "author": "Washington Irving",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_135",
    "id": "classroom-quote-213"
  },
  {
    "text": "After crosses and losses men grow humbler and wiser.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_137",
    "id": "classroom-quote-214"
  },
  {
    "text": "Hypocrisy is folly. It is much easier, safer, and pleasanter to be the thing which a man aims to appear, than to keep up the appearance of being what he is not.",
    "author": "Cecil",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_138",
    "id": "classroom-quote-215"
  },
  {
    "text": "It is not the greatness of a man's means that makes him independent, so much as the smallness of his wants.",
    "author": "Cobbett",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_141",
    "id": "classroom-quote-216"
  },
  {
    "text": "Do we not all agree to call rapid thought and noble impulse by the name of inspiration?",
    "author": "George Eliot",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_146",
    "id": "classroom-quote-217"
  },
  {
    "text": "A lively and agreeable man has not only the merit of liveliness and agreeableness himself, but that also of awakening them in others.",
    "author": "Greville",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_146",
    "id": "classroom-quote-218"
  },
  {
    "text": "If a man empties his purse into his head, no one can take it from him.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_146",
    "id": "classroom-quote-219"
  },
  {
    "text": "Every mind was made for growth, for knowledge; and its nature is sinned against when it is doomed to ignorance.",
    "author": "William Ellery Channing",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_147",
    "id": "classroom-quote-220"
  },
  {
    "text": "To be able to discern that what is true is true, and that what is false is false,—this is the mark and character of intelligence.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_147",
    "id": "classroom-quote-221"
  },
  {
    "text": "The very society of joy redoubles it; so that, whilst it lights upon my friend it rebounds upon myself, and the brighter his candle burns the more easily will it light mine.",
    "author": "Robert South",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_149",
    "id": "classroom-quote-222"
  },
  {
    "text": "Without kindness, there can be no true joy.",
    "author": "Thomas Carlyle",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_149",
    "id": "classroom-quote-223"
  },
  {
    "text": "One man's word is no man's word; we should quietly hear both sides.",
    "author": "Johann Wolfgang von Goethe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_150",
    "id": "classroom-quote-224"
  },
  {
    "text": "Men are not to be judged by their looks, habits, and appearances; but by the character of their lives and conversations, and by their works.",
    "author": "L'Estrange",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_150",
    "id": "classroom-quote-225"
  },
  {
    "text": "Judge thyself with a judgment of sincerity, and thou wilt judge others with a judgment of charity.",
    "author": "Mason",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_150",
    "id": "classroom-quote-226"
  },
  {
    "text": "Justice discards party, friendship, kindred, and is always, therefore, represented as blind.",
    "author": "Addison",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_151",
    "id": "classroom-quote-227"
  },
  {
    "text": "The virtue of justice consists in moderation, as regulated by wisdom.",
    "author": "Aristotle",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_151",
    "id": "classroom-quote-228"
  },
  {
    "text": "Justice is the great interest of man on earth. It is the ligament which holds civilized beings and civilized nations together.",
    "author": "Daniel Webster",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-229"
  },
  {
    "text": "A more glorious victory cannot be gained over another man than this, that when the injury began on his part, the kindness should begin on ours.",
    "author": "Tillotson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-230"
  },
  {
    "text": "Life is made up, not of great sacrifices or duties, but of little things, in which smiles and kindness, and small obligations, given habitually, are what win and preserve the heart, and secure comfort.",
    "author": "Humphry Davy",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-231"
  },
  {
    "text": "How easy it is for one benevolent being to diffuse pleasure around him; and how truly is a kind heart a fountain of gladness, making everything in its vicinity to freshen into smiles!",
    "author": "Washington Irving",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-232"
  },
  {
    "text": "Always say a kind word if you can, if only that it may come in, perhaps, with singular opportuneness, entering some mournful man's darkened room, like a beautiful firefly, whose happy circumvolutions he cannot but watch, forgetting his many troubles.",
    "author": "Arthur Helps",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-233"
  },
  {
    "text": "We may scatter the seeds of courtesy and kindness around us at so little expense. Some of them will inevitably fall on good ground, and grow up into benevolence in the minds of others: and all of them will bear fruit of happiness in the bosom whence they spring.",
    "author": "Bentham",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-234"
  },
  {
    "text": "There is no beautifier of complexion or form or behavior like the wish to scatter joy, and not pain, around us.",
    "author": "Ralph Waldo Emerson",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_152",
    "id": "classroom-quote-235"
  },
  {
    "text": "If we do not plant knowledge when young, it will give us no shade when we are old.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_153",
    "id": "classroom-quote-236"
  },
  {
    "text": "The knowledge which we have acquired ought not to resemble a great shop without order, and without an inventory; we ought to know what we possess, and be able to make it serve us in need.",
    "author": "Gottfried Wilhelm Leibniz",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_154",
    "id": "classroom-quote-237"
  },
  {
    "text": "Knowledge is power as well as fame.",
    "author": "Rufus Choate",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_154",
    "id": "classroom-quote-238"
  },
  {
    "text": "That learning which thou gettest by thy own observation and experience, is far beyond that which thou gettest by precept; as the knowledge of a traveler exceeds that which is got by reading.",
    "author": "Thomas à Kempis",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_154",
    "id": "classroom-quote-239"
  },
  {
    "text": "If you have knowledge, let others light their candles at it.",
    "author": "Fuller",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_154",
    "id": "classroom-quote-240"
  },
  {
    "text": "Knowledge will not be acquired without pains and application. It is troublesome and deep, digging for pure waters; but when once you come to the spring, they rise up and meet you.",
    "author": "Felton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_154",
    "id": "classroom-quote-241"
  },
  {
    "text": "Knowledge is proud that he has learned so much; Wisdom is humble that he knows no more.",
    "author": "William Cowper",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_155",
    "id": "classroom-quote-242"
  },
  {
    "text": "Seldom ever was any knowledge given to keep, but to impart; the grace of this rich jewel is lost in concealment.",
    "author": "Bishop Hall",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_155",
    "id": "classroom-quote-243"
  },
  {
    "text": "If the power to do hard work is not talent, it is the best possible substitute for it.",
    "author": "James A. Garfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_155",
    "id": "classroom-quote-244"
  },
  {
    "text": "Genius may conceive, but patient labor must consummate.",
    "author": "Horace Mann",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_156",
    "id": "classroom-quote-245"
  },
  {
    "text": "Language is the picture and counterpart of thought.",
    "author": "Mark Hopkins",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_156",
    "id": "classroom-quote-246"
  },
  {
    "text": "A laugh is worth a hundred groans in any market.",
    "author": "Charles Lamb",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_157",
    "id": "classroom-quote-247"
  },
  {
    "text": "Wear your learning like your watch, in a private pocket; and do not pull it out and strike it, merely to show that you have one.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_157",
    "id": "classroom-quote-248"
  },
  {
    "text": "Learning makes a man fit company for himself.",
    "author": "Young",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_158",
    "id": "classroom-quote-249"
  },
  {
    "text": "He who has no inclination to learn more, will be very apt to think that he knows enough.",
    "author": "Powell",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_158",
    "id": "classroom-quote-250"
  },
  {
    "text": "Learning is better worth than house or land.",
    "author": "George Crabbe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_158",
    "id": "classroom-quote-251"
  },
  {
    "text": "We may make our future by the best use of the present. There is no moment like the present.",
    "author": "Miss Edgeworth",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_230",
    "id": "classroom-quote-252"
  },
  {
    "text": "Look up and not down; look forward and not back; look out and not in; and lend a hand.",
    "author": "E.E. Hale",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_235",
    "id": "classroom-quote-253"
  },
  {
    "text": "The spirit of liberty is not merely, as multitudes imagine, a jealousy of our own particular rights, but a respect for the rights of others, and an unwillingness that any man, whether high or low, should be wronged and trampled under foot.",
    "author": "William Ellery Channing",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_159",
    "id": "classroom-quote-254"
  },
  {
    "text": "Life appears to me too short to be spent in nursing animosity or registering wrongs.",
    "author": "Charlotte Brontë",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_161",
    "id": "classroom-quote-255"
  },
  {
    "text": "The light in the world comes principally from two sources,—the sun, and the student's lamp.",
    "author": "Christian Nestell Bovee",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_163",
    "id": "classroom-quote-256"
  },
  {
    "text": "No cord or cable can draw so forcibly, or bind so fast, as love can do with only a single thread.",
    "author": "Burton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_166",
    "id": "classroom-quote-257"
  },
  {
    "text": "Good manners is the art of making those people easy with whom we converse.",
    "author": "Jonathan Swift",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_168",
    "id": "classroom-quote-258"
  },
  {
    "text": "A man's worth is estimated in this world according to his conduct.",
    "author": "Jean de La Bruyère",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_168",
    "id": "classroom-quote-259"
  },
  {
    "text": "Good manners are a part of good morals.",
    "author": "Whatley",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_169",
    "id": "classroom-quote-260"
  },
  {
    "text": "Good breeding is the result of much good sense, some good nature, and a little self-denial for the sake of others, and with a view to obtain the same indulgence from them.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_169",
    "id": "classroom-quote-261"
  },
  {
    "text": "Let us be merciful as well as just.",
    "author": "Henry Wadsworth Longfellow",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_176",
    "id": "classroom-quote-262"
  },
  {
    "text": "Sweet mercy is nobility's true badge.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_177",
    "id": "classroom-quote-263"
  },
  {
    "text": "It is the mind that makes the body rich.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_178",
    "id": "classroom-quote-264"
  },
  {
    "text": "As the soil, however rich it may be, cannot be productive without culture, so the mind without cultivation can never produce good fruit.",
    "author": "Seneca",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_178",
    "id": "classroom-quote-265"
  },
  {
    "text": "Moderation is the silken string running through the pearl chain of all virtues.",
    "author": "Bishop Hall",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_182",
    "id": "classroom-quote-266"
  },
  {
    "text": "The superior man wishes to be slow in his words and earnest in his conduct.",
    "author": "Confucius",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_182",
    "id": "classroom-quote-267"
  },
  {
    "text": "To go beyond the bounds of moderation is to outrage humanity. The greatness of the human soul is shown by knowing how to keep within proper bounds. So far from greatness consisting in going beyond its limits, it really consists in keeping within it.",
    "author": "Pascal",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_182",
    "id": "classroom-quote-268"
  },
  {
    "text": "Make all you can, save all you can, give all you can.",
    "author": "John Wesley",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_184",
    "id": "classroom-quote-269"
  },
  {
    "text": "A wise man should have money in his head, but not in his heart.",
    "author": "Jonathan Swift",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_184",
    "id": "classroom-quote-270"
  },
  {
    "text": "Money is a good servant, but a dangerous master.",
    "author": "Bouhours",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_185",
    "id": "classroom-quote-271"
  },
  {
    "text": "Music is the medicine of an afflicted mind, a sweet sad measure is the balm of a wounded spirit; and joy is heightened by exultant strains.",
    "author": "Henry Giles",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_188",
    "id": "classroom-quote-272"
  },
  {
    "text": "Music cleanses the understanding, inspires it, and lifts it into a realm which it would not reach if it were left to itself.",
    "author": "Henry Ward Beecher",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_190",
    "id": "classroom-quote-273"
  },
  {
    "text": "Amongst the instrumentalities of love and peace, surely there can be no sweeter, softer, more effective voice than that of gentle, peace-breathing music.",
    "author": "Elihu Burritt",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_190",
    "id": "classroom-quote-274"
  },
  {
    "text": "It were happy if we studied nature more in natural things; and acted according to nature, whose rules are few, plain, and most reasonable. Let us begin where she begins, go her pace, and close always where she ends, and we cannot miss of being good naturalists.",
    "author": "William Penn",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_191",
    "id": "classroom-quote-275"
  },
  {
    "text": "Surely there is something in the unruffled calm of nature that overawes our little anxieties and doubts; the sight of the deep-blue sky and the clustering stars above seems to impart a quiet to the mind.",
    "author": "Tryon Edwards",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_191",
    "id": "classroom-quote-276"
  },
  {
    "text": "Nature and wisdom never are at strife.",
    "author": "Juvenal",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_193",
    "id": "classroom-quote-277"
  },
  {
    "text": "You will find something far greater in the woods than you will find in books. Stones and trees will teach you that which you will never learn from masters.",
    "author": "St. Bernard",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_193",
    "id": "classroom-quote-278"
  },
  {
    "text": "If a man be endued with a generous mind, this is the best kind of nobility.",
    "author": "Plato",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_194",
    "id": "classroom-quote-279"
  },
  {
    "text": "To maintain an opinion because it is thine, and not because it is true, is to prefer thyself above the truth.",
    "author": "Venning",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_197",
    "id": "classroom-quote-280"
  },
  {
    "text": "We should always keep a corner of our heads open and free, that we may make room for the opinions of our friends. Let us have heart and head hospitality.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_197",
    "id": "classroom-quote-281"
  },
  {
    "text": "No liberal man would impute a charge of unsteadiness to another for having changed his opinion.",
    "author": "Cicero",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_197",
    "id": "classroom-quote-282"
  },
  {
    "text": "In the minds of most men, the kingdom of opinion is divided into three territories,—the territory of yes, the territory of no, and a broad, unexplored middle ground of doubt.",
    "author": "James A. Garfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_197",
    "id": "classroom-quote-283"
  },
  {
    "text": "Do not wait for extraordinary circumstances to do good actions; try to use ordinary situations.",
    "author": "Jean Paul",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_198",
    "id": "classroom-quote-284"
  },
  {
    "text": "Nothing is so often irrevocably neglected as an opportunity of daily occurrence.",
    "author": "Marie Ebner-Eschenbach",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_198",
    "id": "classroom-quote-285"
  },
  {
    "text": "A certain amount of opposition is a great help to a man. Kites rise against and not with the wind. Even a head wind is better than none. No man ever worked his passage anywhere in a dead calm. Let no man wax pale, therefore, because of opposition.",
    "author": "John Neal",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_199",
    "id": "classroom-quote-286"
  },
  {
    "text": "Order is to arrangement what the soul is to the body, and what mind is to matter.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_200",
    "id": "classroom-quote-287"
  },
  {
    "text": "Gentleness and kindness will make our homes a paradise upon earth.",
    "author": "Bartol",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_200",
    "id": "classroom-quote-288"
  },
  {
    "text": "A genuine passion is like a mountain stream; it admits of no impediment; it cannot go backward; it must go forward.",
    "author": "Christian Nestell Bovee",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_203",
    "id": "classroom-quote-289"
  },
  {
    "text": "The present is only intelligible in the light of the past.",
    "author": "Trench",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_204",
    "id": "classroom-quote-290"
  },
  {
    "text": "Study the past if you would divine the future.",
    "author": "Confucius",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_204",
    "id": "classroom-quote-291"
  },
  {
    "text": "He that can have patience can have what he will.",
    "author": "Benjamin Franklin",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_205",
    "id": "classroom-quote-292"
  },
  {
    "text": "He that will have a cake of the wheat must needs tarry the grinding.",
    "author": "William Shakespeare",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_205",
    "id": "classroom-quote-293"
  },
  {
    "text": "Patience is a nobler motion than any deed.",
    "author": "C.A. Bartol",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_205",
    "id": "classroom-quote-294"
  },
  {
    "text": "There is no road too long to the man who advances deliberately and without undue haste; there are no honors too distant to the man who prepares himself for them with patience.",
    "author": "Jean de La Bruyère",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_206",
    "id": "classroom-quote-295"
  },
  {
    "text": "The noblest motive is the public good.",
    "author": "Virgil",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_207",
    "id": "classroom-quote-296"
  },
  {
    "text": "I hold a doctrine, to which I owe not much, indeed, but all the little I ever had, namely, that with ordinary talent and extraordinary perseverance, all things are attainable.",
    "author": "Thomas Fowell Buxton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_209",
    "id": "classroom-quote-297"
  },
  {
    "text": "Those who would attain to any marked degree of excellence in a chosen pursuit must work, and work hard for it, prince or peasant.",
    "author": "Bayard Taylor",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_210",
    "id": "classroom-quote-298"
  },
  {
    "text": "A falling drop at last will carve a stone.",
    "author": "Lucretius",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_210",
    "id": "classroom-quote-299"
  },
  {
    "text": "Press on! a better fate awaits thee.",
    "author": "Victor Hugo",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_210",
    "id": "classroom-quote-300"
  },
  {
    "text": "True philosophy is that which renders us to ourselves, and all others who surround us, better, and at the same time more content, more patient, more calm and more ready for all decent and pure enjoyment.",
    "author": "Lavater",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_211",
    "id": "classroom-quote-301"
  },
  {
    "text": "Whence? whither? why? how?—these questions cover all philosophy.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_211",
    "id": "classroom-quote-302"
  },
  {
    "text": "The scope of an intellect is not to be measured with a tape-string, or a character deciphered from the shape or length of a nose.",
    "author": "Christian Nestell Bovee",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_211",
    "id": "classroom-quote-303"
  },
  {
    "text": "The inward pleasure of imparting pleasure—that is the choicest of all.",
    "author": "Nathaniel Hawthorne",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_214",
    "id": "classroom-quote-304"
  },
  {
    "text": "Choose such pleasures as recreate much and cost little.",
    "author": "Fuller",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_214",
    "id": "classroom-quote-305"
  },
  {
    "text": "Mental pleasures never cloy; unlike those of the body, they are increased by repetition, approved of by reflection, and strengthened by enjoyment.",
    "author": "Charles Caleb Colton",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_215",
    "id": "classroom-quote-306"
  },
  {
    "text": "We tire of those pleasures we take, but never of those we give.",
    "author": "J. Petit-Senn",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_215",
    "id": "classroom-quote-307"
  },
  {
    "text": "Poetry is the blossom and the fragrance of all human knowledge, human thoughts, human passions, emotions, language.",
    "author": "Samuel Taylor Coleridge",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_216",
    "id": "classroom-quote-308"
  },
  {
    "text": "Poetry is the music of thought, conveyed to us in music of language.",
    "author": "Chatfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_216",
    "id": "classroom-quote-309"
  },
  {
    "text": "He who finds elevated and lofty pleasures in the feeling of poetry is a true poet, though he has never composed a line of verse in his entire lifetime.",
    "author": "George Sand",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_216",
    "id": "classroom-quote-310"
  },
  {
    "text": "Poetry is the record of the best and happiest moments of the happiest and best minds.",
    "author": "Percy Bysshe Shelley",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_216",
    "id": "classroom-quote-311"
  },
  {
    "text": "Poetry has been to me its own exceeding great reward; it has given me the habit of wishing to discover the good and beautiful in all that meets and surrounds me.",
    "author": "Samuel Taylor Coleridge",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_217",
    "id": "classroom-quote-312"
  },
  {
    "text": "Poetry is the music of the soul, and, above all, of great and feeling souls.",
    "author": "Voltaire",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_217",
    "id": "classroom-quote-313"
  },
  {
    "text": "The world is full of poetry. The air is living with its spirit; and the waves dance to the music of its melodies, and sparkle in its brightness.",
    "author": "Percival",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_217",
    "id": "classroom-quote-314"
  },
  {
    "text": "You will find poetry nowhere unless you bring some with you.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_217",
    "id": "classroom-quote-315"
  },
  {
    "text": "The poet may say or sing, not as things were, but as they ought to have been; but the historian must pen them, not as they ought to have been, but as they really were.",
    "author": "Cervantes",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_217",
    "id": "classroom-quote-316"
  },
  {
    "text": "True politeness is perfect ease and freedom. It simply consists in treating others just as you love to be treated yourself.",
    "author": "Philip Dormer Stanhope, Lord Chesterfield",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_218",
    "id": "classroom-quote-317"
  },
  {
    "text": "Politeness is to goodness what words are to thoughts.",
    "author": "Joseph Joubert",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_218",
    "id": "classroom-quote-318"
  },
  {
    "text": "Avoid all haste; calmness is an essential ingredient of politeness.",
    "author": "Alphonse Karr",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_218",
    "id": "classroom-quote-319"
  },
  {
    "text": "Politeness induces morality. Serenity of manners requires serenity of mind.",
    "author": "Julia Ward Howe",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_218",
    "id": "classroom-quote-320"
  },
  {
    "text": "Good-breeding is not confined to externals, much less to any particular dress or attitude of the body; it is the art of pleasing, or contributing as much as possible to the ease and happiness of those with whom you converse.",
    "author": "Fielding",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_219",
    "id": "classroom-quote-321"
  },
  {
    "text": "Words of praise, indeed, are almost as necessary to warm a child into a genial life as acts of kindness and affection. Judicious praise is to children what the sun is to flowers.",
    "author": "Christian Nestell Bovee",
    "work": "Collected in Many Thoughts of Many Minds (1896)",
    "source": "https://www.gutenberg.org/cache/epub/17112/pg17112-images.html#Page_222",
    "id": "classroom-quote-322"
  },
  {
    "text": "If you can't be a highway then just be a trail, If you can't be the sun be a star; It isn't by size that you win or you fail— Be the best of whatever you are!",
    "author": "Douglas Malloch",
    "work": "Be The Best Of Whatever You Are · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00041",
    "id": "classroom-quote-323"
  },
  {
    "text": "Good-morning, Brother Gladness, Good-morning, Sister Smile, They told me you were coming, So I waited on a while. I'm lonesome here without you, A weary while it's been, My heart is standing open, Won't you walk right in?",
    "author": "James W. Foley",
    "work": "Friends Of Mine · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00093",
    "id": "classroom-quote-324"
  },
  {
    "text": "Good-morning, Brother Kindness, Good-morning, Sister Cheer, I heard you were out calling, So I waited for you here. Some way, I keep forgetting I have to toil or spin When you are my companions, Won't you walk right in?",
    "author": "James W. Foley",
    "work": "Friends Of Mine · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00094",
    "id": "classroom-quote-325"
  },
  {
    "text": "With doubt and dismay you are smitten You think there's no chance for you, son? Why, the best books haven't been written The best race hasn't been run, The best score hasn't been made yet, The best song hasn't been sung, The best tune hasn't been played yet, Cheer up, for the world is young!",
    "author": "Berton Braley",
    "work": "Opportunity · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00131",
    "id": "classroom-quote-326"
  },
  {
    "text": "No chance? Why the world is just eager For things that you ought to create Its store of true wealth is still meagre Its needs are incessant and great, It yearns for more power and beauty More laughter and love and romance, More loyalty, labor and duty, No chance—why there's nothing but chance!",
    "author": "Berton Braley",
    "work": "Opportunity · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00132",
    "id": "classroom-quote-327"
  },
  {
    "text": "I'm glad the sky is painted blue; And the earth is painted green; And such a lot of nice fresh air All sandwiched in between.",
    "author": "Anonymous",
    "work": "I'M Glad · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00228",
    "id": "classroom-quote-328"
  },
  {
    "text": "I've squandered smiles to-day, And, strange to say, Altho' my frowns with care I've stowed away, To-night I'm poorer far in frowns than at the start; While in my heart, Wherein my treasures best I store, I find my smiles increased by several score.",
    "author": "John Kendrick Bangs",
    "work": "A Smiling Paradox · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00252",
    "id": "classroom-quote-329"
  },
  {
    "text": "Can you sing a song to greet the sun, Can you cheerily tackle the work to be done, Can you vision it finished when only begun, Can you sing a song?",
    "author": "Joseph Morris",
    "work": "Can You Sing A Song? · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00270",
    "id": "classroom-quote-330"
  },
  {
    "text": "Can you sing a song at the close of the day, When weary and tired, the work's put away, With the joy that it's done the best of the pay, Can you sing a song?",
    "author": "Joseph Morris",
    "work": "Can You Sing A Song? · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00272",
    "id": "classroom-quote-331"
  },
  {
    "text": "Too late to win? No! Not too late for me— He is the Man that Still I Mean to Be!",
    "author": "Everard Jack Appleton",
    "work": "The One · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00306",
    "id": "classroom-quote-332"
  },
  {
    "text": "The south wind is driving His splendid cloud-horses Through vast fields of blue. The bare woods are singing, The brooks in their courses Are bubbling and springing And dancing and leaping, The violets peeping. I'm glad to be living: Aren't you?",
    "author": "Gamaliel Bradford",
    "work": "The Joy Of Living · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00313",
    "id": "classroom-quote-333"
  },
  {
    "text": "The cynics say that every rose Is guarded by a thorn which grows To spoil our posies; But I no pleasure therefore lack; I keep my hands behind my back When smelling roses.",
    "author": "Ellen Thorneycroft Fowler",
    "work": "The Wisdom Of Folly · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00438",
    "id": "classroom-quote-334"
  },
  {
    "text": "Though outwardly a gloomy shroud The inner half of every cloud Is bright and shining: I therefore turn my clouds about, And always wear them inside out To show the lining.",
    "author": "Ellen Thorneycroft Fowler",
    "work": "The Wisdom Of Folly · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00439",
    "id": "classroom-quote-335"
  },
  {
    "text": "Ring out the old, ring in the new, Ring, happy bells, across the snow: The year is going, let him go; Ring out the false, ring in the true.",
    "author": "Alfred Tennyson",
    "work": "Ring Out, Wild Bells · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00459",
    "id": "classroom-quote-336"
  },
  {
    "text": "I built a chimney for a comrade old, I did the service not for hope or hire— And then I traveled on in winter's cold, Yet all the day I glowed before the fire.",
    "author": "Edwin Markham",
    "work": "Two At A Fireside · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00572",
    "id": "classroom-quote-337"
  },
  {
    "text": "I breathed a song into the air, It fell to earth, I knew not where; For who has sight so keen and strong, That it can follow the flight of song?",
    "author": "Henry Wadsworth Longfellow",
    "work": "The Arrow And The Song · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00584",
    "id": "classroom-quote-338"
  },
  {
    "text": "Long, long afterward, in an oak I found the arrow, still unbroke; And the song, from beginning to end, I found again in the heart of a friend.",
    "author": "Henry Wadsworth Longfellow",
    "work": "The Arrow And The Song · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00585",
    "id": "classroom-quote-339"
  },
  {
    "text": "Do you wish the world were wiser? Well, suppose you make a start, By accumulating wisdom In the scrapbook of your heart; Do not waste one page on folly; Live to learn, and learn to live. If you want to give men knowledge You must get it, ere you give.",
    "author": "Ella Wheeler Wilcox",
    "work": "Wishing · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00607",
    "id": "classroom-quote-340"
  },
  {
    "text": "Do you wish the world were happy? Then remember day by day Just to scatter seeds of kindness As you pass along the way, For the pleasures of the many May be ofttimes traced to one. As the hand that plants an acorn Shelters armies from the sun.",
    "author": "Ella Wheeler Wilcox",
    "work": "Wishing · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00608",
    "id": "classroom-quote-341"
  },
  {
    "text": "All in the dark we grope along, And if we go amiss We learn at least which path is wrong, And there is gain in this.",
    "author": "Ella Wheeler Wilcox",
    "work": "Life · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00995",
    "id": "classroom-quote-342"
  },
  {
    "text": "We do not always win the race By only running right, We have to tread the mountain's base Before we reach its height.",
    "author": "Ella Wheeler Wilcox",
    "work": "Life · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id00996",
    "id": "classroom-quote-343"
  },
  {
    "text": "Not enjoyment, and not sorrow, Is our destined end or way; But to act, that each to-morrow Find us farther than to-day.",
    "author": "Henry Wadsworth Longfellow",
    "work": "A Psalm Of Life · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id01045",
    "id": "classroom-quote-344"
  },
  {
    "text": "Let us, then, be up and doing, With a heart for any fate; Still achieving, still pursuing, Learn to labor and to wait.",
    "author": "Henry Wadsworth Longfellow",
    "work": "A Psalm Of Life · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id01051",
    "id": "classroom-quote-345"
  },
  {
    "text": "There is a destiny that makes us brothers: None goes his way alone: All that we send into the lives of others Comes back into our own.",
    "author": "Edwin Markham",
    "work": "A Creed · poetry excerpt",
    "source": "https://www.gutenberg.org/cache/epub/10763/pg10763-images.html#id01055",
    "id": "classroom-quote-346"
  },
  {
    "text": "The first in time and the first in importance of the influences upon the mind is that of nature.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-347"
  },
  {
    "text": "To the young mind everything is individual, stands by itself.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-348"
  },
  {
    "text": "The astronomer discovers that geometry, a pure abstraction of the human mind, is the measure of planetary motion.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-349"
  },
  {
    "text": "Each age, it is found, must write its own books; or rather, each generation for the next succeeding.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-350"
  },
  {
    "text": "Books are the best of things, well used; abused, among the worst.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-351"
  },
  {
    "text": "There are creative manners, there are creative actions, and creative words; manners, actions, words, that is, indicative of no custom or authority, but springing spontaneous from the mind's own sense of good and fair.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-352"
  },
  {
    "text": "It is remarkable, the character of the pleasure we derive from the best books.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-353"
  },
  {
    "text": "When the mind is braced by labor and invention, the page of whatever book we read becomes luminous with manifold allusion.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-354"
  },
  {
    "text": "History and exact science he must learn by laborious reading.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-355"
  },
  {
    "text": "A strange process too, this by which experience is converted into thought, as a mulberry-leaf is converted into satin.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-356"
  },
  {
    "text": "Life lies behind us as the quarry from whence we get tiles and copestones for the masonry of to-day.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-357"
  },
  {
    "text": "The mind now thinks, now acts, and each fit reproduces the other.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-358"
  },
  {
    "text": "A great soul will be strong to live, as well as strong to think.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-359"
  },
  {
    "text": "In self-trust all the virtues are comprehended.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-360"
  },
  {
    "text": "It is a mischievous notion that we are come late into nature; that the world was finished a long time ago.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-361"
  },
  {
    "text": "Not he is great who can alter matter, but he who can alter my state of mind.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-362"
  },
  {
    "text": "The day is always his who works in it with serenity and great aims.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-363"
  },
  {
    "text": "This time, like all times, is a very good one, if we but know what to do with it.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-364"
  },
  {
    "text": "Man is surprised to find that things near are not less beautiful and wondrous than things remote.",
    "author": "Ralph Waldo Emerson",
    "work": "Essays · The American Scholar",
    "source": "https://www.gutenberg.org/files/16643/16643-h/16643-h.htm#THE_AMERICAN_SCHOLAR",
    "id": "classroom-quote-365"
  }
]);

;
(() => {
  'use strict';
  function setup(m){
    const daily=window.TeacherTilesDaily,bank=window.TeacherTilesWords;
    let level='all',offset=0,day=daily.dayKey(),live=[],disposed=false;
    const credit=document.createElement('a');credit.className='widget-status';credit.target='_blank';credit.rel='noopener noreferrer';m.querySelector('.daily-content').append(credit);
    const wordsForDay=()=>{const pool=live.length?live:Object.values(bank).flat();return daily.mixed(level==='all'?pool:pool.filter(w=>w.level===level),'advanced-vocabulary-v2');};
    const choice=m.querySelector('.word-level');
    function render(){
      const today=daily.dayKey();if(day!==today){day=today;offset=0;}
      const words=wordsForDay(),item=words[daily.index(words.length,offset)];
      credit.textContent=item.credit||'TeacherTiles classroom definition';if(item.source?.startsWith('https://dictionary.cambridge.org/dictionary/english/'))credit.href=item.source;else credit.removeAttribute('href');
      m.querySelector('.daily-date').textContent=new Date().toLocaleDateString(undefined,{month:'long',day:'numeric'});
      m.querySelector('.daily-word').textContent=item.word;
      m.querySelector('.daily-part').textContent=item.part;
      m.querySelector('.daily-definition').textContent=item.definition;
      m.querySelector('.daily-example').textContent=item.example;
      m.querySelector('.daily-today').disabled=offset===0;
      choice.value=level;
    }
    choice.addEventListener('change',()=>{level=['everyday','challenge'].includes(choice.value)?choice.value:'all';offset=0;render();notifyBoardChanged('daily-word-level');});
    m.querySelector('.daily-next').addEventListener('click',()=>{offset=(offset+1)%wordsForDay().length;render();notifyBoardChanged('daily-word');});
    m.querySelector('.daily-today').addEventListener('click',()=>{offset=0;render();notifyBoardChanged('daily-word');});
    m._boardGetState=()=>({level,offset,day});
    m._boardSetState=s=>{level=['everyday','challenge'].includes(s?.level)?s.level:'all';day=daily.dayKey();offset=s?.day===day&&Number.isInteger(s.offset)?Math.min(1000,Math.max(0,s.offset)):0;render();};
    daily.watch(m,()=>{render();daily.feed().then(data=>{if(disposed)return;live=(data?.words||[]).filter(w=>window.TeacherTilesLive.validWord(w));render();});});
    const prior=m._cleanup;m._cleanup=()=>{disposed=true;prior?.();};
  }
  window.TeacherTilesWordOfTheDay=Object.freeze({setup});
})();

;
(() => {
  'use strict';
  function setup(m){
    const daily=window.TeacherTilesDaily,quotes=window.TeacherTilesQuotes;
    let offset=0,day=daily.dayKey(),live=[],disposed=false;
    const collection=()=>daily.mixed(live.length?live:quotes,'classroom-quotes-v2');
    function render(){
      const today=daily.dayKey();if(day!==today){day=today;offset=0;}
      const bank=collection(),item=bank[daily.index(bank.length,offset)];
      m.querySelector('.daily-date').textContent=new Date().toLocaleDateString(undefined,{month:'long',day:'numeric'});
      m.querySelector('.daily-quote').textContent=item.text;
      m.querySelector('.quote-author').textContent=item.author;
      const source=m.querySelector('.quote-source');source.textContent=item.work;source.href=item.source;
      m.querySelector('.daily-today').disabled=offset===0;
    }
    m.querySelector('.daily-next').addEventListener('click',()=>{offset=(offset+1)%collection().length;render();notifyBoardChanged('daily-quote');});
    m.querySelector('.daily-today').addEventListener('click',()=>{offset=0;render();notifyBoardChanged('daily-quote');});
    m._boardGetState=()=>({offset,day});
    m._boardSetState=s=>{day=daily.dayKey();offset=s?.day===day&&Number.isInteger(s.offset)?Math.min(1000,Math.max(0,s.offset)):0;render();};
    daily.watch(m,()=>{render();daily.feed().then(data=>{if(disposed)return;live=(data?.quotes||[]).filter(q=>window.TeacherTilesLive.validQuote(q));render();});});
    const prior=m._cleanup;m._cleanup=()=>{disposed=true;prior?.();};
  }
  window.TeacherTilesQuoteOfTheDay=Object.freeze({setup});
})();

;
(() => {
  'use strict';
  const clean=(value,max)=>String(value??'').trim().slice(0,max);
  const normalize=items=>(Array.isArray(items)?items:[]).slice(0,80).filter(x=>x&&typeof x==='object').map((x,i)=>({id:`word-${i}`,word:clean(x.word,60),definition:clean(x.definition,240)})).filter(x=>x.word);
  function setup(m){
    const wall=m.querySelector('.vocabulary-wall'),form=m.querySelector('.vocabulary-form'),word=m.querySelector('.vocabulary-word-input'),definition=m.querySelector('.vocabulary-definition-input'),status=m.querySelector('.vocabulary-status');
    let cards=[],editing=null,serial=0,showDefinitions=true,size='medium';
    const changed=()=>notifyBoardChanged('vocabulary');
    function close(){form.hidden=true;editing=null;form.reset();}
    function edit(card=null){editing=card?.id??null;word.value=card?.word||'';definition.value=card?.definition||'';form.hidden=false;form.querySelector('[type="submit"]').textContent=card?'Save card':'Add card';word.focus({preventScroll:true});}
    function render(){
      wall.replaceChildren();m.dataset.cardSize=size;
      m.querySelector('.vocabulary-definitions').checked=showDefinitions;m.querySelector('.vocabulary-size').value=size;
      if(!cards.length){const empty=document.createElement('div');empty.className='widget-empty';empty.textContent='Your word wall starts here. Add a word to hang your first card.';wall.append(empty);}
      cards.forEach((card,i)=>{
        const article=document.createElement('article');article.className='vocabulary-card';article.style.setProperty('--card-turn',`${[-1.2,.8,-.4,1.1][i%4]}deg`);article.dataset.tone=String(i%4);
        const open=document.createElement('button');open.type='button';open.className='vocabulary-card-content';open.setAttribute('aria-label',`Edit ${card.word}`);
        const title=document.createElement('strong');title.textContent=card.word;open.append(title);
        if(showDefinitions&&card.definition){const meaning=document.createElement('span');meaning.textContent=card.definition;open.append(meaning);}
        open.addEventListener('click',()=>edit(card));
        const remove=document.createElement('button');remove.type='button';remove.className='vocabulary-remove';remove.textContent='×';remove.setAttribute('aria-label',`Delete ${card.word}`);
        remove.addEventListener('click',()=>{cards=cards.filter(c=>c.id!==card.id);if(editing===card.id)close();render();changed();});
        article.append(open,remove);wall.append(article);
      });
      status.textContent=`${cards.length} / 80 cards`;m.querySelector('.vocabulary-add').disabled=cards.length>=80;
    }
    m.querySelector('.vocabulary-add').addEventListener('click',()=>edit());
    m.querySelector('.vocabulary-cancel').addEventListener('click',close);
    form.addEventListener('submit',event=>{event.preventDefault();const text=clean(word.value,60);if(!text){word.focus({preventScroll:true});return;}
      if(editing){const card=cards.find(c=>c.id===editing);if(card){card.word=text;card.definition=clean(definition.value,240);}}
      else if(cards.length<80)cards.push({id:`new-${++serial}`,word:text,definition:clean(definition.value,240)});
      close();render();changed();m.querySelector('.vocabulary-add').focus({preventScroll:true});
    });
    form.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();m.querySelector('.vocabulary-add').focus({preventScroll:true});}});
    m.querySelector('.vocabulary-definitions').addEventListener('change',e=>{showDefinitions=e.target.checked;render();changed();});
    m.querySelector('.vocabulary-size').addEventListener('change',e=>{size=e.target.value;render();changed();});
    m._boardGetState=()=>({cards:cards.map(({word,definition})=>({word,definition})),showDefinitions,size});
    m._boardSetState=s=>{cards=normalize(s?.cards);showDefinitions=s?.showDefinitions!==false;size=['small','medium','large'].includes(s?.size)?s.size:'medium';close();render();};
    render();
  }
  window.TeacherTilesVocabulary=Object.freeze({setup,normalize});
})();

;
(() => {
  'use strict';

  const MAX_NODES=60;
  const CENTER_MAX=64;
  const NODE_MAX=72;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const clean=(value,max)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);

  function normalizeNodes(items){
    if(!Array.isArray(items))return[];
    return items.slice(0,MAX_NODES).map((item,index)=>({
      id:clean(item?.id,48)||`restored-${index+1}`,
      text:clean(item?.text,NODE_MAX)
    })).filter(item=>item.text);
  }

  function setup(m){
    const stage=m.querySelector('.wordweb-stage');
    const center=m.querySelector('.wordweb-center');
    center.title='Double-click to edit';
    const nodeLayer=m.querySelector('.wordweb-nodes');
    const connectorLayer=m.querySelector('.wordweb-connectors');
    const form=m.querySelector('.wordweb-entry');
    const input=m.querySelector('.wordweb-input');
    const clearButton=m.querySelector('.wordweb-clear');
    const backgroundButton=m.querySelector('.tile-bg');
    const fontButton=m.querySelector('.tile-font');
    const textButton=m.querySelector('.tile-text');

    let nodes=[];
    let serial=0;
    let disposed=false;
    let resizeFrame=0;
    let connectorFollowFrame=0;
    let connectorFollowUntil=0;

    const changed=reason=>notifyBoardChanged(`word-web-${reason}`);
    const BACKGROUNDS=['white','cream','blue','pink','green','lavender','charcoal'];
    const FONTS=['inter','poppins','nunito','quicksand','oswald','lora','merriweather','playfair','caveat','phantom'];
    const TEXT_COLORS=['dark','soft','blue','rose','white'];

    function cycleStyle(key,values){
      const current=m.dataset[key]||values[0];
      const index=values.indexOf(current);
      m.dataset[key]=values[(index+1+values.length)%values.length];
      changed(`style-${key}`);
      if(key==='font')scheduleLayout();
    }

    function centerText(){
      return clean(center.textContent,CENTER_MAX)||'Main Idea';
    }

    function updateInputState(){
      input.disabled=nodes.length>=MAX_NODES;
      input.placeholder=nodes.length>=MAX_NODES?'Word web is full':'Add a connected word…';
      if(clearButton)clearButton.disabled=!nodes.length;
    }

    function getLayout(){
      const width=Math.max(1,stage.clientWidth);
      const height=Math.max(1,stage.clientHeight);
      const inputReserve=clamp(height*.15,48,78);
      const usableHeight=Math.max(170,height-inputReserve);
      const cx=width/2;
      const cy=clamp(usableHeight*.5,76,usableHeight-66);

      // Scale the visual language with the tile itself. As a web gets very dense,
      // connected bubbles gently compact so larger webs remain readable.
      const tileScale=clamp(Math.min(width/596,usableHeight/372),.66,1.8);
      const densityScale=clamp(1-Math.max(0,nodes.length-16)*.0095,.6,1);
      const nodeScale=tileScale*densityScale;
      const contentGrowth=clamp((centerText().length-12)/90,0,.3);
      const centerSize=clamp(144*tileScale*(1+contentGrowth),94,300);
      const nodeMinWidth=clamp(86*nodeScale,48,152);
      const nodeMaxWidth=clamp(154*nodeScale,76,270);
      const nodeMinHeight=clamp(46*nodeScale,28,82);
      const nodeFont=clamp(15*nodeScale,10,27);
      const nodePadX=clamp(17*nodeScale,8,30);
      const nodePadY=clamp(10*nodeScale,5,18);
      const centerFont=clamp(27*tileScale,17,46);
      const centerPad=clamp(Math.max(18*tileScale,centerSize*.16),11,48);
      const lineSize=clamp(2*tileScale,1.4,3.4);

      stage.style.setProperty('--wordweb-center-size',`${centerSize}px`);
      stage.style.setProperty('--wordweb-center-font',`${centerFont}px`);
      stage.style.setProperty('--wordweb-center-pad',`${centerPad}px`);
      // Measure wrapping without changing the editable DOM or caret.
      const probe=document.createElement('div');
      Object.assign(probe.style,{position:'fixed',visibility:'hidden',pointerEvents:'none',width:`${centerSize-centerPad*2-4}px`,fontFamily:getComputedStyle(center).fontFamily,fontWeight:'800',lineHeight:'1.1',overflowWrap:'anywhere',whiteSpace:'pre-wrap'});
      probe.textContent=centerText();document.body.append(probe);
      let fitted=centerFont;
      while(fitted>8){probe.style.fontSize=fitted+'px';if(probe.offsetHeight<=centerSize-centerPad*2-4&&probe.scrollWidth<=probe.clientWidth)break;fitted-=.5}
      probe.remove();stage.style.setProperty('--wordweb-center-font',`${fitted}px`);
      stage.style.setProperty('--wordweb-node-min-width',`${nodeMinWidth}px`);
      stage.style.setProperty('--wordweb-node-max-width',`${nodeMaxWidth}px`);
      stage.style.setProperty('--wordweb-node-min-height',`${nodeMinHeight}px`);
      stage.style.setProperty('--wordweb-node-font',`${nodeFont}px`);
      stage.style.setProperty('--wordweb-node-pad-x',`${nodePadX}px`);
      stage.style.setProperty('--wordweb-node-pad-y',`${nodePadY}px`);
      stage.style.setProperty('--wordweb-line-size',`${lineSize}px`);

      const outerRx=Math.max(58,width/2-nodeMaxWidth*.5-12);
      const outerRy=Math.max(48,usableHeight/2-nodeMinHeight*.58-13);
      const innerRx=Math.min(outerRx,centerSize*.5+nodeMaxWidth*.48+12);
      const innerRy=Math.min(outerRy,centerSize*.46+nodeMinHeight*.62+10);
      return{width,height,cx,cy,outerRx,outerRy,innerRx,innerRy,centerSize,nodeMinHeight,nodeMaxWidth};
    }

    function distributeAcrossRings(count,ringCount){
      const weights=Array.from({length:ringCount},(_,index)=>index+1);
      const weightTotal=weights.reduce((sum,value)=>sum+value,0);
      const counts=weights.map(weight=>Math.floor(count*weight/weightTotal));
      let assigned=counts.reduce((sum,value)=>sum+value,0);
      for(let index=ringCount-1;assigned<count;index=(index-1+ringCount)%ringCount){
        counts[index]+=1;
        assigned+=1;
      }
      return counts;
    }

    function positionsFor(count,layout){
      if(!count)return[];
      const result=[];
      const ringCount=count<=10?1:count<=22?2:count<=38?3:count<=52?4:5;
      const ringCounts=distributeAcrossRings(count,ringCount);
      let cursor=0;
      ringCounts.forEach((amount,ringIndex)=>{
        if(!amount)return;
        const t=ringCount===1?1:ringIndex/(ringCount-1);
        const rx=ringCount===1?layout.outerRx:layout.innerRx+(layout.outerRx-layout.innerRx)*t;
        const ry=ringCount===1?layout.outerRy:layout.innerRy+(layout.outerRy-layout.innerRy)*t;
        const phase=-Math.PI/2+(ringIndex%2?Math.PI/Math.max(2,amount):0)+(amount%2===0?Math.PI/Math.max(2,amount):0);
        for(let i=0;i<amount;i++){
          const angle=phase+(Math.PI*2*i/amount);
          result[cursor++]=xY(layout,rx,ry,angle);
        }
      });
      return result;
    }

    function xY(layout,rx,ry,angle){
      return{x:layout.cx+Math.cos(angle)*rx,y:layout.cy+Math.sin(angle)*ry};
    }

    function placeConnector(connector,origin,position){
      const dx=position.x-origin.x;
      const dy=position.y-origin.y;
      const distance=Math.hypot(dx,dy);
      connector.style.left=`${origin.x}px`;
      connector.style.top=`${origin.y}px`;
      connector.style.width=`${distance}px`;
      connector.style.setProperty('--wordweb-angle',`${Math.atan2(dy,dx)}rad`);
    }

    function elementCenterWithinStage(element,stageRect){
      const rect=element.getBoundingClientRect();
      // getBoundingClientRect() is in rendered/screen pixels, while connector
      // left/top/width are written in the stage's local CSS pixels. Convert the
      // rendered point back into local stage coordinates so board zoom and tile
      // scaling cannot pull the connector away from its bubble.
      const scaleX=stageRect.width>0?stage.clientWidth/stageRect.width:1;
      const scaleY=stageRect.height>0?stage.clientHeight/stageRect.height:1;
      return{
        x:(rect.left+rect.width/2-stageRect.left)*scaleX,
        y:(rect.top+rect.height/2-stageRect.top)*scaleY
      };
    }

    function syncConnectorsToRenderedBubbles(){
      if(disposed||!m.isConnected)return;
      const stageRect=stage.getBoundingClientRect();
      if(stageRect.width<=0||stageRect.height<=0)return;
      const origin=elementCenterWithinStage(center,stageRect);
      nodes.forEach(item=>{
        if(!item?.element?.isConnected||!item?.connector?.isConnected)return;
        placeConnector(item.connector,origin,elementCenterWithinStage(item.element,stageRect));
      });
    }

    function followConnectors(duration=760){
      cancelAnimationFrame(connectorFollowFrame);
      connectorFollowUntil=performance.now()+duration;
      const follow=now=>{
        connectorFollowFrame=0;
        if(disposed||!m.isConnected)return;
        syncConnectorsToRenderedBubbles();
        if(now<connectorFollowUntil)connectorFollowFrame=requestAnimationFrame(follow);
      };
      syncConnectorsToRenderedBubbles();
      connectorFollowFrame=requestAnimationFrame(follow);
    }

    function layoutWeb(){
      resizeFrame=0;
      if(disposed||!m.isConnected)return;
      const layout=getLayout();
      const positions=positionsFor(nodes.length,layout);
      center.style.left=`${layout.cx}px`;
      center.style.top=`${layout.cy}px`;
      nodes.forEach((item,index)=>{
        const position=positions[index];
        if(!position)return;
        item.element.style.left=`${position.x}px`;
        item.element.style.top=`${position.y}px`;
      });
      followConnectors();
    }

    function scheduleLayout(){
      cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(layoutWeb);
    }

    function removeNode(item){
      if(!item||item.removing)return;
      item.removing=true;
      nodes=nodes.filter(candidate=>candidate!==item);
      item.element.classList.add('is-removing');
      item.connector.classList.add('is-removing');
      changed('delete');
      updateInputState();
      scheduleLayout();
      setTimeout(()=>{
        item.element.remove();
        item.connector.remove();
      },220);
    }

    function createNode(data,{animate=false}={}){
      const item={id:data.id||`word-${Date.now().toString(36)}-${++serial}`,text:clean(data.text,NODE_MAX),element:null,connector:null,removing:false};
      if(!item.text)return null;

      const connector=document.createElement('div');
      connector.className='wordweb-connector';
      connector.setAttribute('aria-hidden','true');

      const bubble=document.createElement('div');
      bubble.className='wordweb-node';
      bubble.dataset.tone=String(nodes.length%6);
      bubble.dataset.wordwebId=item.id;
      bubble.setAttribute('role','group');
      bubble.setAttribute('aria-label',item.text);

      const label=document.createElement('span');
      label.className='wordweb-node-text';
      label.textContent=item.text;

      const remove=document.createElement('button');
      remove.type='button';
      remove.className='wordweb-node-delete';
      remove.textContent='×';
      remove.setAttribute('aria-label',`Delete ${item.text}`);
      remove.addEventListener('click',event=>{
        event.preventDefault();
        event.stopPropagation();
        removeNode(item);
      });

      bubble.append(label,remove);
      item.element=bubble;
      item.connector=connector;
      connectorLayer.append(connector);
      nodeLayer.append(bubble);
      nodes.push(item);

      if(animate){
        const layout=getLayout();
        bubble.classList.add('is-entering');
        bubble.style.left=`${layout.cx}px`;
        bubble.style.top=`${layout.cy}px`;
        connector.style.left=`${layout.cx}px`;
        connector.style.top=`${layout.cy}px`;
        connector.style.width='0px';
        connector.style.setProperty('--wordweb-angle','-1.5708rad');

        // The new bubble begins at the center. As it floats outward, the connector
        // follows its rendered center every frame, so the line literally grows out
        // from the center and remains attached throughout the entire reflow.
        void bubble.offsetWidth;
        requestAnimationFrame(()=>{
          bubble.classList.remove('is-entering');
          layoutWeb();
        });
      }
      return item;
    }

    function clearNodes(){
      for(const item of nodes){item.element.remove();item.connector.remove();}
      nodes=[];
      updateInputState();
    }

    function clearConnectedWords(){
      if(!nodes.length)return;
      const departing=nodes;
      nodes=[];
      input.value='';
      departing.forEach(item=>{
        item.removing=true;
        item.element.classList.add('is-removing');
        item.connector.classList.add('is-removing');
      });
      changed('clear');
      updateInputState();
      clearButton?.blur();
      setTimeout(()=>departing.forEach(item=>{item.element.remove();item.connector.remove();}),220);
    }

    function addFromInput(){
      const text=clean(input.value,NODE_MAX);
      if(!text||nodes.length>=MAX_NODES){
        if(!text)input.focus({preventScroll:true});
        return;
      }
      createNode({text},{animate:true});
      input.value='';
      updateInputState();
      changed('add');
      input.focus({preventScroll:true});
    }

    form.addEventListener('submit',event=>{
      event.preventDefault();
      addFromInput();
    });

    clearButton?.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      clearConnectedWords();
    });

    backgroundButton?.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      cycleStyle('bg',BACKGROUNDS);
    });
    fontButton?.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      cycleStyle('font',FONTS);
    });
    textButton?.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      cycleStyle('text',TEXT_COLORS);
    });

    input.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        input.value='';
        input.blur();
        event.stopPropagation();
      }
    });

    center.addEventListener('input',()=>{
      const raw=String(center.textContent??'');
      if(raw.length>CENTER_MAX){
        center.textContent=raw.slice(0,CENTER_MAX);
        const selection=getSelection();
        if(selection){
          const range=document.createRange();
          range.selectNodeContents(center);
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      scheduleLayout();changed('center');
    });

    center.addEventListener('keydown',event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        center.blur();
      }
    });

    center.addEventListener('blur',()=>{
      const text=centerText();
      if(center.textContent!==text)center.textContent=text;
      changed('center');
    });

    const resizeObserver=new ResizeObserver(scheduleLayout);
    resizeObserver.observe(stage);
    document.fonts?.addEventListener('loadingdone',scheduleLayout);

    m._boardGetState=()=>({
      center:centerText(),
      nodes:nodes.map(item=>({id:item.id,text:item.text}))
    });

    m._boardSetState=state=>{
      clearNodes();
      center.textContent=clean(state?.center,CENTER_MAX)||'Main Idea';
      const restored=normalizeNodes(state?.nodes);
      serial=restored.length;
      restored.forEach(item=>createNode(item,{animate:false}));
      updateInputState();
      scheduleLayout();
    };

    const priorCleanup=m._cleanup;
    m._cleanup=()=>{
      disposed=true;
      cancelAnimationFrame(resizeFrame);
      cancelAnimationFrame(connectorFollowFrame);
      resizeObserver.disconnect();
      document.fonts?.removeEventListener('loadingdone',scheduleLayout);
      priorCleanup?.();
    };

    updateInputState();
    scheduleLayout();
  }

  window.TeacherTilesWordWeb=Object.freeze({setup,normalizeNodes});
})();

;
(() => {
  'use strict';

  const MAX_ITEMS=48;
  const ITEM_MAX=72;
  const HEADING_MAX=40;
  const TITLE_MAX=60;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const clean=(value,max)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);

  const REGION_LABELS_2=[
    {value:1,label:'A'},
    {value:3,label:'Both'},
    {value:2,label:'B'}
  ];
  const REGION_LABELS_3=[
    {value:1,label:'A'},
    {value:3,label:'A+B'},
    {value:2,label:'B'},
    {value:5,label:'A+C'},
    {value:7,label:'All'},
    {value:6,label:'B+C'},
    {value:4,label:'C'}
  ];

  function normalizeItems(items,mode='2'){
    const valid=mode==='3'?new Set([1,2,3,4,5,6,7]):new Set([1,2,3]);
    if(!Array.isArray(items))return[];
    return items.slice(0,MAX_ITEMS).map((item,index)=>({
      id:clean(item?.id,48)||`restored-${index+1}`,
      text:clean(item?.text,ITEM_MAX),
      region:valid.has(Number(item?.region))?Number(item.region):1
    })).filter(item=>item.text);
  }

  function setup(m){
    const title=m.querySelector('.venn-title');
    const stage=m.querySelector('.venn-stage');
    const circleA=m.querySelector('.venn-circle--a');
    const circleB=m.querySelector('.venn-circle--b');
    const circleC=m.querySelector('.venn-circle--c');
    const itemLayer=m.querySelector('.venn-items');
    const headings={
      a:m.querySelector('.venn-heading--a'),
      b:m.querySelector('.venn-heading--b'),
      c:m.querySelector('.venn-heading--c')
    };
    const form=m.querySelector('.venn-entry');
    const input=m.querySelector('.venn-input');
    const regionPicker=m.querySelector('.venn-region-picker');
    const clearButton=m.querySelector('.venn-clear');
    const modeButtons=[...m.querySelectorAll('[data-venn-mode]')];

    let mode='2';
    let items=[];
    let serial=0;
    let selectedRegion=1;
    let disposed=false;
    let layoutFrame=0;
    let geometry=null;

    const changed=reason=>notifyBoardChanged(`venn-diagram-${reason}`);

    function titleText(){return clean(title?.textContent,TITLE_MAX)||'Venn Diagram'}

    function headingText(key){
      const fallback=key==='a'?'Set A':key==='b'?'Set B':'Set C';
      return clean(headings[key]?.textContent,HEADING_MAX)||fallback;
    }

    function updateClearState(){
      clearButton.disabled=!items.length;
      input.disabled=items.length>=MAX_ITEMS;
      input.placeholder=items.length>=MAX_ITEMS?'Venn diagram is full':'Add a word or phrase…';
    }

    function regionOptions(){return mode==='3'?REGION_LABELS_3:REGION_LABELS_2}

    function ensureSelectedRegion(){
      const valid=new Set(regionOptions().map(option=>option.value));
      if(!valid.has(selectedRegion))selectedRegion=1;
    }

    function renderRegionPicker(){
      ensureSelectedRegion();
      regionPicker.replaceChildren();
      regionOptions().forEach(option=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='venn-region-button';
        button.dataset.region=String(option.value);
        button.textContent=option.label;
        button.classList.toggle('is-active',option.value===selectedRegion);
        button.setAttribute('aria-pressed',String(option.value===selectedRegion));
        button.addEventListener('click',()=>{
          selectedRegion=option.value;
          renderRegionPicker();
          input.focus({preventScroll:true});
        });
        regionPicker.appendChild(button);
      });
    }

    function membershipArea(bit){
      let area=0;
      items.forEach(item=>{
        if(!(item.region&bit)||!item.element)return;
        const width=Math.max(52,item.element.offsetWidth||72);
        const height=Math.max(28,item.element.offsetHeight||32);
        area+=(width+10)*(height+8);
      });
      return area;
    }

    function applyVisualScale(metrics){
      const density=clamp(1-Math.max(0,items.length-12)*.008,.78,1);
      const itemFont=clamp(13*metrics.scale*density,9.5,22);
      const itemPadX=clamp(13*metrics.scale*density,7,24);
      const itemPadY=clamp(7*metrics.scale*density,4.5,14);
      const headingFont=clamp(15*metrics.scale,11,25);
      const titleFont=clamp(19*metrics.scale,15,27);
      metrics.itemBase={font:itemFont,padX:itemPadX,padY:itemPadY};
      stage.style.setProperty('--venn-item-font',`${itemFont}px`);
      stage.style.setProperty('--venn-item-pad-x',`${itemPadX}px`);
      stage.style.setProperty('--venn-item-pad-y',`${itemPadY}px`);
      stage.style.setProperty('--venn-heading-font',`${headingFont}px`);
      m.style.setProperty('--venn-title-font',`${titleFont}px`);
      stage.style.setProperty('--venn-line-size',`${clamp(2*metrics.scale,1.4,3.2)}px`);
    }

    function applyItemScale(item,factor,metrics){
      const base=metrics.itemBase||{font:13,padX:13,padY:7};
      const scale=clamp(factor,.12,1);
      item.visualScale=scale;
      item.element.style.fontSize=`${Math.max(4.8,base.font*scale)}px`;
      item.element.style.padding=`${Math.max(1,base.padY*scale)}px ${Math.max(1.8,base.padX*scale)}px`;
      item.element.style.minHeight=`${Math.max(9,30*scale)}px`;
      item.element.style.maxWidth=`${Math.max(28,170*scale)}px`;
    }

    function preferredRegionScale(region,count){
      const membership=((region&1)?1:0)+((region&2)?1:0)+((region&4)?1:0);
      const pressure=Math.max(0,count-(membership===1?4:membership===2?3:2));
      const rate=membership===1?.055:membership===2?.07:.085;
      return clamp(1-pressure*rate,.34,1);
    }

    function stageMetrics(){
      const width=Math.max(1,stage.clientWidth);
      const height=Math.max(1,stage.clientHeight);
      const scale=clamp(Math.min(width/650,height/365),.62,1.75);
      const pre={width,height,scale};
      applyVisualScale(pre);

      const areaA=membershipArea(1);
      const areaB=membershipArea(2);
      const areaC=mode==='3'?membershipArea(4):0;
      const maxArea=Math.max(areaA,areaB,areaC,0);
      const areaNeed=Math.sqrt(maxArea/(Math.PI*.42))+28*scale;
      const sideMargin=clamp(4*scale,3,8);
      const headingGap=clamp(12*scale,9,19);
      const headingReserve=clamp(31*scale,27,48);
      let circles;

      if(mode==='3'){
        const dxFactor=.50;
        const dyFactor=.33;
        const cYOffset=.92;
        const widthFactor=2+2*dxFactor;
        const heightFactor=2+dyFactor*(1+cYOffset);
        const compactHeadingReserve=clamp(22*scale,18,32);
        const topReserve=compactHeadingReserve;
        const bottomReserve=compactHeadingReserve;
        const maxRadius=Math.max(18,Math.min(
          (width-sideMargin*2)/widthFactor,
          (height-topReserve-bottomReserve)/heightFactor
        ));
        const minimumRadius=Math.max(18,maxRadius*.95);
        const r=clamp(Math.max(minimumRadius,areaNeed),minimumRadius,maxRadius);
        const dx=r*dxFactor;
        const dy=r*dyFactor;
        const usedHeight=heightFactor*r;
        const spare=Math.max(0,height-topReserve-bottomReserve-usedHeight);
        const top=topReserve+spare*.46;
        const centerY=top+r+dy;
        circles={
          a:{x:width/2-dx,y:centerY-dy,r},
          b:{x:width/2+dx,y:centerY-dy,r},
          c:{x:width/2,y:centerY+dy*cYOffset,r}
        };
      }else{
        const aspect=height/Math.max(1,width);
        const distanceFactor=clamp(1.04-Math.max(0,aspect-.56)*.62,.78,1.04);
        const widthFactor=2+distanceFactor;
        const topReserve=headingReserve;
        const bottomReserve=clamp(5*scale,3,9);
        const maxRadius=Math.max(18,Math.min(
          (width-sideMargin*2)/widthFactor,
          (height-topReserve-bottomReserve)/2
        ));
        const minimumRadius=Math.max(18,maxRadius*.97);
        const r=clamp(Math.max(minimumRadius,areaNeed),minimumRadius,maxRadius);
        const distance=r*distanceFactor;
        const spare=Math.max(0,height-topReserve-bottomReserve-r*2);
        const centerY=topReserve+r+spare*.48;
        circles={
          a:{x:width/2-distance/2,y:centerY,r},
          b:{x:width/2+distance/2,y:centerY,r},
          c:{x:width/2,y:centerY,r}
        };
      }
      return{width,height,scale,circles,headingGap};
    }

    function setCircleGeometry(element,circle,visible=true){
      element.style.left=`${circle.x-circle.r}px`;
      element.style.top=`${circle.y-circle.r}px`;
      element.style.width=`${circle.r*2}px`;
      element.style.height=`${circle.r*2}px`;
      element.classList.toggle('is-hidden',!visible);
    }

    function setHeadingGeometry(element,x,y,visible=true){
      element.style.left=`${x}px`;
      element.style.top=`${y}px`;
      element.classList.toggle('is-hidden',!visible);
    }

    function applyDiagramGeometry(metrics){
      const {a,b,c}=metrics.circles;
      setCircleGeometry(circleA,a,true);
      setCircleGeometry(circleB,b,true);
      setCircleGeometry(circleC,c,mode==='3');
      const gap=metrics.headingGap||clamp(12*metrics.scale,9,19);
      setHeadingGeometry(headings.a,a.x,a.y-a.r-gap,true);
      setHeadingGeometry(headings.b,b.x,b.y-b.r-gap,true);
      setHeadingGeometry(headings.c,c.x,c.y+c.r+gap,mode==='3');
      applyVisualScale(metrics);
    }

    function regionAnchor(region,metrics){
      const {a,b,c}=metrics.circles;
      const mid=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2});
      if(mode==='2'){
        if(region===1)return{x:a.x-a.r*.38,y:a.y+a.r*.03};
        if(region===2)return{x:b.x+b.r*.38,y:b.y+b.r*.03};
        return{x:(a.x+b.x)/2,y:(a.y+b.y)/2+a.r*.02};
      }
      if(region===1)return{x:a.x-a.r*.34,y:a.y-a.r*.06};
      if(region===2)return{x:b.x+b.r*.34,y:b.y-b.r*.06};
      if(region===4)return{x:c.x,y:c.y+c.r*.34};
      if(region===3){const p=mid(a,b);return{x:p.x,y:p.y-a.r*.18}}
      if(region===5){const p=mid(a,c);return{x:p.x-a.r*.13,y:p.y+a.r*.1}}
      if(region===6){const p=mid(b,c);return{x:p.x+b.r*.13,y:p.y+a.r*.1}}
      return{x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3+a.r*.04};
    }

    function exactRegionAtPoint(point,metrics){
      let region=0;
      const inside=circle=>Math.hypot(point.x-circle.x,point.y-circle.y)<=circle.r;
      if(inside(metrics.circles.a))region|=1;
      if(inside(metrics.circles.b))region|=2;
      if(mode==='3'&&inside(metrics.circles.c))region|=4;
      return region;
    }

    function candidatePoints(region,metrics){
      const anchor=regionAnchor(region,metrics);
      const step=clamp(9*metrics.scale,5,14);
      const points=[];
      for(let y=14;y<=metrics.height-14;y+=step){
        for(let x=14;x<=metrics.width-14;x+=step){
          const point={x,y};
          if(exactRegionAtPoint(point,metrics)!==region)continue;
          const distance=Math.hypot(x-anchor.x,y-anchor.y);
          points.push({x,y,score:distance+Math.abs(y-anchor.y)*.08});
        }
      }
      points.sort((a,b)=>a.score-b.score);
      return points;
    }

    function boxesOverlap(a,b,gap){
      return !(a.right+gap<=b.left||a.left>=b.right+gap||a.bottom+gap<=b.top||a.top>=b.bottom+gap);
    }

    function boxFor(point,item){
      const width=Math.max(44,item.element?.offsetWidth||72);
      const height=Math.max(26,item.element?.offsetHeight||32);
      return{
        left:point.x-width/2,
        right:point.x+width/2,
        top:point.y-height/2,
        bottom:point.y+height/2,
        width,
        height
      };
    }

    function boxFitsCircle(box,circle,inset=2){
      const points=[
        [box.left+inset,box.top+inset],[box.right-inset,box.top+inset],
        [box.left+inset,box.bottom-inset],[box.right-inset,box.bottom-inset],
        [(box.left+box.right)/2,box.top+inset],[(box.left+box.right)/2,box.bottom-inset],
        [box.left+inset,(box.top+box.bottom)/2],[box.right-inset,(box.top+box.bottom)/2]
      ];
      const radius=Math.max(0,circle.r-2);
      return points.every(([x,y])=>Math.hypot(x-circle.x,y-circle.y)<=radius);
    }

    function boxFitsRegion(box,region,metrics){
      if((region&1)&&!boxFitsCircle(box,metrics.circles.a))return false;
      if((region&2)&&!boxFitsCircle(box,metrics.circles.b))return false;
      if(mode==='3'&&(region&4)&&!boxFitsCircle(box,metrics.circles.c))return false;
      return true;
    }

    function pointFits(point,item,region,metrics,placed){
      const box=boxFor(point,item);
      const edge=5;
      if(box.left<edge||box.right>metrics.width-edge||box.top<edge||box.bottom>metrics.height-edge)return false;
      if(!boxFitsRegion(box,region,metrics))return false;
      const gap=clamp(6*metrics.scale*(item.visualScale||1),3.5,10);
      return !placed.some(other=>boxesOverlap(box,other.box,gap));
    }

    function placeRegionGroup(group,region,metrics,placed,candidates){
      const preferred=preferredRegionScale(region,group.length);
      const attempts=[];
      for(let factor=preferred;factor>=.12-.001;factor-=.045)attempts.push(Math.max(.12,factor));
      if(attempts.at(-1)!==.12)attempts.push(.12);

      for(const factor of attempts){
        group.forEach(item=>applyItemScale(item,factor,metrics));
        const tentative=[];
        let complete=true;
        for(const item of group){
          const point=candidates.find(candidate=>pointFits(candidate,item,region,metrics,[...placed,...tentative]));
          if(!point){complete=false;break}
          tentative.push({item,point,box:boxFor(point,item)});
        }
        if(complete)return tentative;
      }
      return[];
    }

    function calculatePlacements(metrics){
      const placed=[];
      const groups=new Map();
      items.forEach(item=>{
        if(!groups.has(item.region))groups.set(item.region,[]);
        groups.get(item.region).push(item);
      });
      const regions=[...groups.keys()].sort((a,b)=>{
        const bits=n=>((n&1)?1:0)+((n&2)?1:0)+((n&4)?1:0);
        return bits(b)-bits(a)||(groups.get(b).length-groups.get(a).length);
      });
      const cache=new Map();
      regions.forEach(region=>{
        const candidates=cache.get(region)||candidatePoints(region,metrics);
        cache.set(region,candidates);
        const group=groups.get(region);
        const fitted=placeRegionGroup(group,region,metrics,placed,candidates);
        if(fitted.length){placed.push(...fitted);return}

        group.forEach(item=>applyItemScale(item,.12,metrics));
        group.forEach(item=>{
          const point=candidates.find(candidate=>pointFits(candidate,item,region,metrics,placed));
          if(point){placed.push({item,point,box:boxFor(point,item)});return}
          const legal=candidates.filter(candidate=>boxFitsRegion(boxFor(candidate,item),region,metrics));
          const fallback=legal.find(candidate=>{
            const box=boxFor(candidate,item);
            return !placed.some(other=>boxesOverlap(box,other.box,1));
          })||legal[0]||regionAnchor(region,metrics);
          placed.push({item,point:fallback,box:boxFor(fallback,item)});
        });
      });
      return placed;
    }

    function layoutItems(){
      layoutFrame=0;
      if(disposed||!m.isConnected)return;
      geometry=stageMetrics();
      applyDiagramGeometry(geometry);
      const placements=calculatePlacements(geometry);
      placements.forEach(({item,point})=>{
        if(item.dragging)return;
        item.element.style.left=`${point.x}px`;
        item.element.style.top=`${point.y}px`;
      });
    }

    function scheduleLayout(){
      cancelAnimationFrame(layoutFrame);
      layoutFrame=requestAnimationFrame(layoutItems);
    }

    function pointInCircle(point,circle){return Math.hypot(point.x-circle.x,point.y-circle.y)<=circle.r}

    function regionAtPoint(point){
      const metrics=geometry||stageMetrics();
      let region=0;
      if(pointInCircle(point,metrics.circles.a))region|=1;
      if(pointInCircle(point,metrics.circles.b))region|=2;
      if(mode==='3'&&pointInCircle(point,metrics.circles.c))region|=4;
      const valid=new Set(regionOptions().map(option=>option.value));
      if(valid.has(region))return region;
      let nearest=regionOptions()[0].value;
      let nearestDistance=Infinity;
      regionOptions().forEach(option=>{
        const anchor=regionAnchor(option.value,metrics);
        const distance=Math.hypot(point.x-anchor.x,point.y-anchor.y);
        if(distance<nearestDistance){nearestDistance=distance;nearest=option.value}
      });
      return nearest;
    }

    function pointerToStage(event){
      const rect=stage.getBoundingClientRect();
      const scaleX=rect.width?stage.clientWidth/rect.width:1;
      const scaleY=rect.height?stage.clientHeight/rect.height:1;
      return{
        x:clamp((event.clientX-rect.left)*scaleX,0,stage.clientWidth),
        y:clamp((event.clientY-rect.top)*scaleY,0,stage.clientHeight)
      };
    }

    function removeItem(item){
      if(!item||item.removing)return;
      item.removing=true;
      items=items.filter(candidate=>candidate!==item);
      item.element.classList.add('is-removing');
      updateClearState();
      changed('delete-item');
      scheduleLayout();
      setTimeout(()=>item.element.remove(),220);
    }

    function beginDrag(event,item){
      if(event.button!==0||item.removing)return;
      if(event.target.closest('.venn-item-delete'))return;
      if(event.target.closest('.module-text-edit-active'))return;
      event.preventDefault();
      event.stopPropagation();
      const start=pointerToStage(event);
      const startLeft=parseFloat(item.element.style.left)||start.x;
      const startTop=parseFloat(item.element.style.top)||start.y;
      let moved=false;
      item.element.setPointerCapture?.(event.pointerId);

      const move=moveEvent=>{
        moveEvent.preventDefault();
        moveEvent.stopPropagation();
        const point=pointerToStage(moveEvent);
        if(!moved&&Math.hypot(moveEvent.clientX-event.clientX,moveEvent.clientY-event.clientY)>4){
          moved=true;
          item.dragging=true;
          item.element.classList.add('is-dragging');
        }
        if(!moved)return;
        const halfW=Math.max(22,item.element.offsetWidth/2);
        const halfH=Math.max(16,item.element.offsetHeight/2);
        item.element.style.left=`${clamp(startLeft+(point.x-start.x),halfW+4,stage.clientWidth-halfW-4)}px`;
        item.element.style.top=`${clamp(startTop+(point.y-start.y),halfH+4,stage.clientHeight-halfH-4)}px`;
      };

      const end=endEvent=>{
        endEvent.preventDefault();
        endEvent.stopPropagation();
        item.element.removeEventListener('pointermove',move);
        item.element.removeEventListener('pointerup',end);
        item.element.removeEventListener('pointercancel',end);
        try{item.element.releasePointerCapture?.(event.pointerId)}catch{}
        if(!moved)return;
        const point=pointerToStage(endEvent);
        const nextRegion=regionAtPoint(point);
        item.dragging=false;
        item.element.classList.remove('is-dragging');
        if(item.region!==nextRegion){item.region=nextRegion;changed('move-item')}
        scheduleLayout();
      };

      item.element.addEventListener('pointermove',move);
      item.element.addEventListener('pointerup',end);
      item.element.addEventListener('pointercancel',end);
    }

    function createItem(data,{animate=false}={}){
      const text=clean(data?.text,ITEM_MAX);
      if(!text||items.length>=MAX_ITEMS)return null;
      const valid=new Set(regionOptions().map(option=>option.value));
      const item={
        id:clean(data?.id,48)||`venn-${Date.now().toString(36)}-${++serial}`,
        text,
        region:valid.has(Number(data?.region))?Number(data.region):selectedRegion,
        element:null,
        removing:false,
        dragging:false
      };

      const bubble=document.createElement('div');
      bubble.className='venn-item';
      bubble.dataset.vennId=item.id;
      bubble.setAttribute('role','group');
      bubble.setAttribute('aria-label',text);

      const label=document.createElement('span');
      label.className='venn-item-text';
      label.contentEditable='true';
      label.dataset.textEditMode='double';
      label.setAttribute('role','textbox');
      label.setAttribute('aria-label','Venn diagram item. Double-click to edit.');
      label.textContent=text;

      const remove=document.createElement('button');
      remove.type='button';
      remove.className='venn-item-delete';
      remove.setAttribute('aria-label',`Delete ${text}`);
      remove.textContent='×';
      remove.addEventListener('pointerdown',event=>event.stopPropagation());
      remove.addEventListener('click',event=>{event.stopPropagation();removeItem(item)});

      label.addEventListener('keydown',event=>{
        if(event.key==='Enter'){event.preventDefault();label.blur()}
      });
      label.addEventListener('blur',()=>{
        const next=clean(label.textContent,ITEM_MAX)||item.text;
        label.textContent=next;
        if(next!==item.text){
          item.text=next;
          bubble.setAttribute('aria-label',next);
          remove.setAttribute('aria-label',`Delete ${next}`);
          changed('edit-item');
          scheduleLayout();
        }
      });
      bubble.addEventListener('pointerdown',event=>beginDrag(event,item));

      bubble.append(label,remove);
      item.element=bubble;
      itemLayer.appendChild(bubble);
      items.push(item);

      if(animate){
        const metrics=geometry||stageMetrics();
        const anchor=regionAnchor(item.region,metrics);
        bubble.style.left=`${metrics.width/2}px`;
        bubble.style.top=`${Math.min(metrics.height*.55,anchor.y)}px`;
        bubble.classList.add('is-entering');
        requestAnimationFrame(()=>requestAnimationFrame(()=>bubble.classList.remove('is-entering')));
      }
      updateClearState();
      scheduleLayout();
      return item;
    }

    function clearItems({notify=true,animate=true}={}){
      const old=items;
      items=[];
      old.forEach(item=>{
        if(animate){
          item.element.classList.add('is-removing');
          setTimeout(()=>item.element.remove(),220);
        }else item.element.remove();
      });
      updateClearState();
      scheduleLayout();
      if(notify)changed('clear');
    }

    function mapRegionToTwo(region){
      if(region===1||region===2||region===3)return region;
      if(region===5)return 1;
      if(region===6)return 2;
      return 3;
    }

    function setMode(next,{notify=true}={}){
      next=next==='3'?'3':'2';
      if(next==='2'&&mode==='3')items.forEach(item=>{item.region=mapRegionToTwo(item.region)});
      mode=next;
      m.dataset.vennMode=mode;
      ensureSelectedRegion();
      renderRegionPicker();
      modeButtons.forEach(button=>{
        const active=button.dataset.vennMode===mode;
        button.classList.toggle('is-active',active);
        button.setAttribute('aria-pressed',String(active));
      });
      scheduleLayout();
      if(notify)changed('mode');
    }

    function commitTitle(){
      const value=titleText();
      if(title.textContent!==value)title.textContent=value;
      changed('title');
    }

    title.addEventListener('keydown',event=>{
      if(event.key==='Enter'){event.preventDefault();title.blur()}
    });
    title.addEventListener('blur',commitTitle);

    function commitHeading(key){
      const value=headingText(key);
      if(headings[key].textContent!==value)headings[key].textContent=value;
      changed(`heading-${key}`);
    }

    Object.entries(headings).forEach(([key,element])=>{
      element.addEventListener('keydown',event=>{
        if(event.key==='Enter'){event.preventDefault();element.blur()}
      });
      element.addEventListener('blur',()=>commitHeading(key));
    });

    form.addEventListener('submit',event=>{
      event.preventDefault();
      const text=clean(input.value,ITEM_MAX);
      if(!text||items.length>=MAX_ITEMS)return;
      createItem({text,region:selectedRegion},{animate:true});
      input.value='';
      changed('add-item');
      input.focus({preventScroll:true});
    });

    clearButton.addEventListener('click',()=>{
      if(!items.length)return;
      clearItems();
      clearButton.blur();
    });

    modeButtons.forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.vennMode)));

    const resizeObserver=new ResizeObserver(scheduleLayout);
    resizeObserver.observe(stage);

    m._boardGetState=()=>({
      title:titleText(),
      mode,
      headings:{a:headingText('a'),b:headingText('b'),c:headingText('c')},
      selectedRegion,
      items:items.map(item=>({id:item.id,text:item.text,region:item.region}))
    });

    m._boardSetState=state=>{
      clearItems({notify:false,animate:false});
      title.textContent=clean(state?.title,TITLE_MAX)||'Venn Diagram';
      mode=state?.mode==='3'?'3':'2';
      m.dataset.vennMode=mode;
      headings.a.textContent=clean(state?.headings?.a,HEADING_MAX)||'Set A';
      headings.b.textContent=clean(state?.headings?.b,HEADING_MAX)||'Set B';
      headings.c.textContent=clean(state?.headings?.c,HEADING_MAX)||'Set C';
      selectedRegion=Number(state?.selectedRegion)||1;
      ensureSelectedRegion();
      renderRegionPicker();
      modeButtons.forEach(button=>{
        const active=button.dataset.vennMode===mode;
        button.classList.toggle('is-active',active);
        button.setAttribute('aria-pressed',String(active));
      });
      const restored=normalizeItems(state?.items,mode);
      serial=restored.length;
      restored.forEach(item=>createItem(item,{animate:false}));
      updateClearState();
      scheduleLayout();
    };

    const priorCleanup=m._cleanup;
    m._cleanup=()=>{
      disposed=true;
      cancelAnimationFrame(layoutFrame);
      resizeObserver.disconnect();
      priorCleanup?.();
    };

    renderRegionPicker();
    updateClearState();
    scheduleLayout();
  }

  window.TeacherTilesVennDiagrams=Object.freeze({setup,normalizeItems});
})();

;
(() => {
  'use strict';
  const bound=(v,fallback,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
  function normalize(s){
    const families=[...new Set((Array.isArray(s?.families)?s.families:[2,5,10]).filter(n=>Number.isInteger(n)&&n>=0&&n<=12))].sort((a,b)=>a-b);
    const start=bound(s?.start,1,0,20),end=Math.max(start,bound(s?.end,12,0,20));
    return {families,start,end,chartMode:!!s?.chartMode,practice:!!s?.practice,revealed:(Array.isArray(s?.revealed)?s.revealed:[]).filter(key=>typeof key==='string'&&/^\d{1,2}:\d{1,2}$/.test(key)).slice(0,273)};
  }
  function renderChart(grid){
    grid.classList.add('is-chart-mode');grid.replaceChildren();
    const table=document.createElement('table');table.className='times-chart';table.setAttribute('aria-label','Multiplication chart from 0 to 12');
    const head=table.createTHead().insertRow(),corner=document.createElement('th');corner.textContent='×';corner.setAttribute('aria-label','Multiply');head.append(corner);
    for(let x=0;x<=12;x++){const cell=document.createElement('th');cell.scope='col';cell.textContent=String(x);head.append(cell);}
    const body=table.createTBody();
    for(let y=0;y<=12;y++){
      const row=body.insertRow(),label=document.createElement('th');label.scope='row';label.textContent=String(y);row.append(label);
      for(let x=0;x<=12;x++){const cell=row.insertCell();cell.textContent=String(x*y);cell.setAttribute('aria-label',`${y} times ${x} equals ${y*x}`);}
    }
    // Trace a product back to its two factors without obscuring the numbers.
    let traced=[];
    const trace=cell=>{
      for(const item of traced)item.classList.remove('times-trace','times-product');
      traced=[];
      if(!cell)return;
      const row=cell.parentElement, column=cell.cellIndex;
      traced=[...row.cells,...Array.from(table.rows,r=>r.cells[column])];
      for(const item of traced)item.classList.add('times-trace');
      cell.classList.add('times-product');
    };
    table.addEventListener('pointerover',e=>trace(e.target.closest('td')));
    table.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')trace(null)});
    table.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')trace(e.target.closest('td'))});
    grid.append(table);
  }
  function setup(m){
    let state=normalize(),revealed=new Set();
    const grid=m.querySelector('.times-grid'),picker=m.querySelector('.times-families'),from=m.querySelector('.times-from'),to=m.querySelector('.times-to'),chartToggle=m.querySelector('.times-chart-toggle');
    const changed=()=>notifyBoardChanged('times-tables');
    for(let n=0;n<=12;n++){
      const button=document.createElement('button');button.type='button';button.className='times-family';button.textContent=String(n);button.setAttribute('aria-label',`${n} times table`);button.dataset.family=String(n);
      button.addEventListener('click',()=>{state.families=state.families.includes(n)?state.families.filter(x=>x!==n):[...state.families,n].sort((a,b)=>a-b);revealed.clear();render();changed();});picker.append(button);
    }
    function showAnswer(row,shown){
      const [family,multiplier]=row.dataset.fact.split(':').map(Number);
      const answer=family*multiplier;
      row.lastElementChild.textContent=shown?`= ${answer}`:'= ?';
      row.setAttribute('aria-label',`${family} times ${multiplier}${shown?` equals ${answer}`:'. Reveal answer'}`);
      row.setAttribute('aria-pressed',String(shown));
    }
    function render(){
      from.value=state.start;to.value=state.end;
      m.querySelector('.times-practice-legacy').checked=state.practice;
      chartToggle.setAttribute('aria-checked',String(state.chartMode));
      m.querySelector('.times-family-settings').hidden=state.chartMode;
      m.classList.toggle('is-chart-mode',state.chartMode);grid.classList.toggle('is-chart-mode',state.chartMode);
      for(const button of m.querySelectorAll('.times-reveal,.times-hide'))button.hidden=state.chartMode;
      picker.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(state.families.includes(Number(b.dataset.family)))));
      grid.replaceChildren();
      if(state.chartMode){renderChart(grid);m.querySelector('.times-summary').textContent='0–12 Multiplication Chart';return;}
      if(!state.families.length){const empty=document.createElement('div');empty.className='widget-empty';empty.textContent='Choose a fact family in settings to start practicing.';grid.append(empty);}
      state.families.forEach(family=>{
        const group=document.createElement('section');group.className='times-family-card';
        const heading=document.createElement('h3');heading.textContent=`${family}×`;group.append(heading);
        for(let multiplier=state.start;multiplier<=state.end;multiplier++){
          const key=`${family}:${multiplier}`,shown=!state.practice||revealed.has(key);
          const row=document.createElement('button');row.type='button';row.className='times-fact';
          const fact=document.createElement('span');fact.textContent=`${family} × ${multiplier}`;
          row.append(fact,document.createElement('strong'));
          row.dataset.fact=key;
          showAnswer(row,shown);
          row.addEventListener('click',()=>{
            if(!state.practice)return;
            if(revealed.has(key))revealed.delete(key);else revealed.add(key);
            showAnswer(row,revealed.has(key));
            changed();
          });
          group.append(row);
        }
        group.style.setProperty('--facts',state.end-state.start+1);
        grid.append(group);
      });
      m.querySelector('.times-summary').textContent=`${state.families.length} ${state.families.length===1?'family':'families'} · ×${state.start}–${state.end}${state.practice?' · Tap a fact to reveal':''}`;
      m.querySelector('.times-reveal').disabled=!state.practice||!state.families.length;
      m.querySelector('.times-hide').disabled=!state.families.length;
    }
    const range=()=>{if(from.value===''||to.value==='')return;state={...state,...normalize({...state,start:from.value,end:to.value})};revealed.clear();render();changed();};
    for(const field of [from,to]){field.addEventListener('input',range);field.addEventListener('change',range);}
    chartToggle.addEventListener('click',()=>{state.chartMode=!state.chartMode;render();changed();});
    m.querySelector('.times-reveal').addEventListener('click',()=>{for(const f of state.families)for(let n=state.start;n<=state.end;n++)revealed.add(`${f}:${n}`);render();changed();});
    m.querySelector('.times-hide').addEventListener('click',()=>{state.practice=true;revealed.clear();render();changed();});
    m._boardGetState=()=>({...state,revealed:[...revealed]});
    m._boardSetState=s=>{state=normalize(s);revealed=new Set(state.revealed);render();};render();
  }
  window.TeacherTilesTimesTables=Object.freeze({setup,normalize,renderChart});
})();

;
(() => {
  'use strict';
  function searchUrl(query){const url=new URL('https://www.google.com/search');url.searchParams.set('q',String(query??'').trim().slice(0,500));url.searchParams.set('safe','active');return url.href;}
  function setup(m){
    const form=m.querySelector('.google-form'),input=m.querySelector('.google-query'),last=m.querySelector('.google-last-search');
    let recent='';
    function render(){last.hidden=!recent;last.textContent=recent?`Open results: ${recent}`:'';if(recent)last.href=searchUrl(recent);else last.removeAttribute('href');}
    form.addEventListener('submit',event=>{event.preventDefault();const query=input.value.trim().slice(0,500);if(!query){input.focus({preventScroll:true});return;}
      recent=query;render();window.open(searchUrl(query),'_blank','noopener,noreferrer');notifyBoardChanged('google-search');
    });
    m._boardGetState=()=>({query:input.value.slice(0,500),recent});
    m._boardSetState=s=>{input.value=String(s?.query??'').slice(0,500);recent=String(s?.recent??'').slice(0,500);render();};render();
  }
  window.TeacherTilesGoogle=Object.freeze({setup,searchUrl});
})();

;
(() => {
  'use strict';
  function safeUrl(value){
    let text=String(value??'').trim();if(!text||text.length>4096)return'';
    if(!/^[a-z][a-z0-9+.-]*:/i.test(text))text=`https://${text}`;
    try{const url=new URL(text);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password&&url.hostname?url.href:'';}catch{return'';}
  }
  const safeImage=value=>typeof value==='string'&&value.length<=760000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)?value:'';
  function setup(m){
    const anchor=m.querySelector('.link-target'),image=m.querySelector('.link-image'),caption=m.querySelector('.link-caption'),form=m.querySelector('.link-form'),urlInput=m.querySelector('.link-url'),labelInput=m.querySelector('.link-label'),fileInput=m.querySelector('.link-file'),status=m.querySelector('.link-status');
    let url='',label='',imageData='',revision=0,disposed=false;
    const panel=m.querySelector('.tile-settings-panel');
    m._positionTileSettings=()=>{
      if(panel.hidden)return;
      const scale=m.getBoundingClientRect().width/m.offsetWidth||1;
      panel.style.transform='';panel.style.maxHeight=`${Math.max(100,(innerHeight-24)/scale)}px`;
      panel.style.maxWidth=`${Math.max(140,(innerWidth-24)/scale)}px`;
      const rect=panel.getBoundingClientRect();
      const dx=Math.max(12-rect.left,Math.min(0,innerWidth-12-rect.right));
      const dy=Math.max(12-rect.top,Math.min(0,innerHeight-12-rect.bottom));
      panel.style.transform=`translate(${dx/scale}px,${dy/scale}px)`;
    };
    const observer=new ResizeObserver(()=>m._positionTileSettings());observer.observe(m);
    window.addEventListener('resize',m._positionTileSettings);
    function render(syncFields=true){
      m.classList.toggle('has-link-image',!!imageData);m.classList.toggle('has-link-target',!!url);
      if(url)anchor.href=url;else anchor.removeAttribute('href');
      const text=label||(url?new URL(url).hostname:'Add a link');caption.textContent=text;
      anchor.setAttribute('aria-label',url?`Open ${text} in a new tab`:'Set up a link');anchor.title=url||'Set up a link';
      if(imageData)image.src=imageData;else image.removeAttribute('src');image.alt=label||'Linked image';image.hidden=!imageData;
      if(syncFields){urlInput.value=url;labelInput.value=label;}m.querySelector('.link-remove-image').disabled=!imageData;
    }
    form.addEventListener('submit',event=>{event.preventDefault();const next=safeUrl(urlInput.value);if(!next){status.textContent='Enter a valid website address, such as https://example.com.';urlInput.focus({preventScroll:true});return;}
      url=next;label=labelInput.value.trim().slice(0,100);render();status.textContent='Link saved.';notifyBoardChanged('link-target');m.querySelector('.tile-settings-toggle').click();
    });
    anchor.addEventListener('click',event=>{if(!url){event.preventDefault();const panel=m.querySelector('.tile-settings-panel');if(panel.hidden)m.querySelector('.tile-settings-toggle').click();urlInput.focus({preventScroll:true});}});
    anchor.addEventListener('keydown',event=>{if(!url&&(event.key==='Enter'||event.key===' ')){event.preventDefault();anchor.click();}});
    async function upload(file){
      if(!file)return;
      if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>10*1024*1024){status.textContent='Choose a PNG, JPEG, WebP, or GIF image under 10 MB.';return;}
      const token=++revision;status.textContent='Adding image…';
      try{const data=safeImage(await fileToBoardImageData(file));if(disposed||token!==revision)return;if(!data)throw Error('image');imageData=data;render(false);status.textContent='Image added.';notifyBoardChanged('link-image');}
      catch{if(!disposed&&token===revision)status.textContent='This image could not be opened. Try another image.';}
      finally{if(!disposed)fileInput.value='';}
    }
    fileInput.addEventListener('change',()=>upload(fileInput.files?.[0]));
    m.querySelector('.link-upload').addEventListener('click',()=>fileInput.click());
    m.querySelector('.link-remove-image').addEventListener('click',()=>{revision++;imageData='';render(false);status.textContent='Image removed.';notifyBoardChanged('link-image');});
    m.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();e.stopPropagation();}});
    m.addEventListener('drop',e=>{if(!e.dataTransfer?.files.length)return;e.preventDefault();e.stopPropagation();upload(e.dataTransfer.files[0]);});
    m._boardGetState=()=>({url,label,image:imageData});
    m._boardSetState=s=>{revision++;url=safeUrl(s?.url);label=String(s?.label??'').slice(0,100);imageData=safeImage(s?.image);render();};
    const prior=m._cleanup;m._cleanup=()=>{disposed=true;revision++;observer.disconnect();window.removeEventListener('resize',m._positionTileSettings);prior?.();};render();
  }
  window.TeacherTilesLink=Object.freeze({setup,safeUrl,safeImage});
})();
