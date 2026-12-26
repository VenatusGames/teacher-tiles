(() => {
  'use strict';
  function layout(count,kind){
    return Array.from({length:count},(_,i)=>{
      if(kind==='groups'){const group=Math.floor(i/4),cols=Math.max(1,Math.ceil(Math.sqrt(Math.ceil(count/4)*1.4))),rows=Math.ceil(Math.ceil(count/4)/cols);return {x:6+(group%cols)*84/cols+(i%2)*38/cols,y:16+Math.floor(group/cols)*72/rows+Math.floor(i%4/2)*Math.min(11,26/rows)};}
      if(kind==='horseshoe'){const side=Math.ceil(count/3);if(i<side)return{x:5,y:17+i*68/side};if(i<side*2)return{x:86,y:17+(i-side)*68/side};return{x:18+(i-side*2)*62/Math.max(1,count-side*2),y:82};}
      const cols=Math.max(1,Math.ceil(Math.sqrt(count*1.5))),rows=Math.ceil(count/cols);return{x:5+(i%cols)*84/cols,y:17+Math.floor(i/cols)*68/rows};
    });
  }
  function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function setup(m){
    const furniture=window.TeacherTilesSeatingFurniture;
    const room=m.querySelector('.seating-room'),status=m.querySelector('.seating-status'),assignment=m.querySelector('.seating-assignment'),layoutSelect=m.querySelector('.seating-layout');
    const editor=m.querySelector('.seating-editor'),importPanel=m.querySelector('.seating-class-import'),dashboard=m.querySelector('.seating-dashboard');
    const changeClass=m.querySelector('.seating-change-class');
    changeClass.classList.remove('tile-action');changeClass.classList.add('pbis-change-class');
    movePbisClassActionsToFooter(m);
    const footer=m.querySelector('.pbis-footer-actions');
    footer.prepend(m.querySelector('.seating-randomize'),m.querySelector('.seating-reset'));
    const printButton=document.createElement('button');printButton.type='button';printButton.className='seating-print tile-action';printButton.title='Print Seating Chart';printButton.setAttribute('aria-label','Print Seating Chart');printButton.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/></svg>';
    printButton.onclick=()=>{if(classReady)window.TeacherTilesSeatingPrint.open({className,desks:desks.map(d=>({...d})),sizeOf,aspect:room.clientHeight/Math.max(1,room.clientWidth)})};footer.prepend(printButton);

    const layoutWrap=document.createElement('div');layoutWrap.className='seating-layout-wrap';layoutWrap.dataset.skipBoardSave='';
    layoutWrap.innerHTML='<button type="button" class="seating-layout-toggle tile-action" aria-expanded="false" title="Layout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>Layout</span></button><div class="seating-layout-panel" hidden><header><strong>Layout</strong><button type="button" class="custom-icon seating-layout-close" aria-label="Close Layout">×</button></header><small>Arrange student desks. Furniture stays in place.</small></div>';
    footer.prepend(layoutWrap);
    const layoutToggle=layoutWrap.querySelector('.seating-layout-toggle'),layoutPanel=layoutWrap.querySelector('.seating-layout-panel');
    layoutToggle.setAttribute('aria-label','Layout');layoutSelect.hidden=true;layoutPanel.append(layoutSelect);
    const setLayoutOpen=open=>{layoutPanel.hidden=!open;layoutToggle.setAttribute('aria-expanded',String(open));m.classList.toggle('is-layout-open',open)};
    layoutToggle.addEventListener('click',()=>setLayoutOpen(layoutPanel.hidden));
    layoutWrap.querySelector('.seating-layout-close').addEventListener('click',()=>{setLayoutOpen(false);layoutToggle.focus({preventScroll:true})});
    for(const [value,label] of [['rows','Rows'],['groups','Groups of Four'],['horseshoe','Horseshoe']]){
      const button=document.createElement('button');button.type='button';button.className='seating-layout-choice';button.dataset.layout=value;
      const cells=layout(12,value).map(p=>`<rect x="${p.x}" y="${p.y}" width="9" height="9" rx="2"/>`).join('');
      button.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${cells}</svg><span>${label}</span>`;
      button.addEventListener('click',()=>{layoutSelect.value=value;arrange();setLayoutOpen(false);layoutToggle.focus({preventScroll:true})});layoutPanel.append(button);
    }
    const tools=document.createElement('div'),clip=document.createElement('div'),content=document.createElement('div');
    tools.className='seating-hover-tools';clip.className='seating-hover-clip';content.className='seating-hover-content';
    room.after(tools);tools.append(clip);clip.append(content);content.append(editor,status);
    window.TeacherTilesMathControls.bindHover(m,'is-seating-controls-open');
    let names=[],desks=[],selected='',className='',classId='',classLogo='👥',classReady=false,serial=0,cancelDrag=null;
    let scope=window.TeacherTilesClassScope||'local';
    const saveLayout=()=>{if(classReady&&classId&&scope===(window.TeacherTilesClassScope||'local'))writeClassSeatingChart(classId,{layout:layoutSelect.value,desks},m);};
    const changed=()=>{saveLayout();notifyBoardChanged('seating-chart');};
    const selectedDesk=()=>desks.find(d=>d.id===selected);
    function dimensions(count,kind){
      count=Math.max(1,count);const cols=Math.ceil(Math.sqrt(count*1.5));
      const width=layoutSelect.value==='groups'?Math.min(9,34/Math.ceil(Math.sqrt(Math.ceil(count/4)*1.4))):Math.min(9,78/cols);
      const height=layoutSelect.value==='horseshoe'?Math.min(9,60/Math.ceil(count/3)):Math.min(9,60/Math.ceil(count/cols));
      return furniture.catalog[kind]?.size||[width,height];
    }
    const sizeOf=kind=>dimensions(desks.filter(d=>d.kind==='desk').length||names.length,kind);
    const geometry=()=>room.getBoundingClientRect();
    function placeElement(el,desk){const [w,h]=sizeOf(desk.kind);Object.assign(el.style,{left:desk.x+'%',top:desk.y+'%',width:w+'%',height:h+'%',transform:`rotate(${desk.angle}deg)`})}
    function makeElement(desk,preview=false){
      const el=document.createElement(preview?'div':'button');if(!preview)el.type='button';
      el.className=`seating-desk seating-${desk.kind}${preview?' seating-placement-preview':''}`;el.dataset.id=desk.id;
      el.innerHTML=furniture.art(desk.kind);placeElement(el,desk);
      if(desk.kind==='desk'){const label=document.createElement('span');label.textContent=desk.name||'Empty';label.style.transform=`rotate(${-desk.angle}deg)`;el.append(label);}
      el.setAttribute('aria-label',`${desk.name||furniture.catalog[desk.kind].name}${desk.pinned?', assignment locked':''}. Drag to move or use arrow keys`);
      return el;
    }
    function drawGuides(guides){
      room.querySelectorAll('.seating-snap-guide').forEach(e=>e.remove());
      for(const guide of guides){const el=document.createElement('i');el.className=`seating-snap-guide seating-snap-guide--${guide.axis}`;el.style[guide.axis==='x'?'left':'top']=guide.at+'%';room.append(el)}
    }
    function clearPreview(){room.querySelectorAll('.seating-placement-preview,.seating-snap-guide').forEach(e=>e.remove())}
    function placement(kind,event){
      const r=geometry();if(!classReady||desks.length>=80||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)return null;
      const [w,h]=sizeOf(kind),desk={id:'preview',kind,name:'',x:(event.clientX-r.left)/r.width*100-w/2,y:(event.clientY-r.top)/r.height*100-h/2,angle:0,pinned:false};
      if(event.autoPlace){
        const fits=candidate=>{const b=furniture.bounds(candidate,[w,h],r);return desks.every(other=>{const t=furniture.bounds(other,sizeOf(other.kind),r);return b.x+b.w+2<=t.x||t.x+t.w+2<=b.x||b.y+b.h+2<=t.y||t.y+t.h+2<=b.y})};
        if(!fits(desk)){let found=false;for(let y=12;y<=98-h&&!found;y+=8)for(let x=3;x<=97-w;x+=8){const candidate={...desk,x,y};if(fits(candidate)){Object.assign(desk,candidate);found=true;break}}}
      }
      return furniture.snap(desk,desks,sizeOf,r,event.altKey);
    }
    function selectDesk(id){selected=id;room.querySelectorAll('.seating-desk').forEach(el=>el.classList.toggle('is-selected',el.dataset.id===id));updateEditor()}
    const furnitureUI=furniture.drawer(m,{room,
      preview(kind,event){clearPreview();const result=placement(kind,event);if(result){room.append(makeElement(result.item,true));drawGuides(result.guides)}},
      clearPreview,
      add(kind,event){const result=placement(kind,event);if(!result)return;const desk={...result.item,id:`seat-${++serial}`};desks.push(desk);selected=desk.id;render();changed()}
    });
    const outside=e=>{if(!layoutWrap.contains(e.target))setLayoutOpen(false);if(selected&&!(m.contains(e.target)&&e.target.closest('.seating-desk,.seating-editor')))selectDesk('')};
    document.addEventListener('pointerdown',outside,true);
    const escape=e=>{if(e.key==='Escape'){cancelDrag?.();clearPreview();selectDesk('');setLayoutOpen(false)}};
    m.addEventListener('keydown',escape);
    function render(){
      layoutPanel.querySelectorAll('[data-layout]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.layout===layoutSelect.value)));
      importPanel.hidden=classReady;dashboard.hidden=!classReady;if(!classReady){furnitureUI.close();setLayoutOpen(false)}
      m.querySelector('.seating-clear').disabled=desks.length===0;
      m.querySelector('.seating-class-name').textContent=className||'Class';
      m.querySelector('.seating-class-logo').textContent=classLogo;
      room.replaceChildren();const front=document.createElement('div');front.className='seating-front';front.textContent='FRONT OF CLASSROOM';room.append(front);
      for(const desk of desks){
        const el=makeElement(desk);el.classList.toggle('is-selected',selected===desk.id);el.classList.toggle('is-pinned',desk.pinned);
        el.addEventListener('click',()=>{selectDesk(desk.id);el.focus({preventScroll:true})});
        el.addEventListener('pointerdown',event=>{
          if(event.button!==0)return;event.stopPropagation();event.preventDefault();cancelDrag?.();selected=desk.id;
          room.querySelectorAll('.seating-desk').forEach(e=>e.classList.toggle('is-selected',e===el));
          const startX=event.clientX,startY=event.clientY,x=desk.x,y=desk.y;
          const controller=new AbortController();el.setPointerCapture(event.pointerId);m.classList.add('is-seating-dragging');
          cancelDrag=()=>{controller.abort();cancelDrag=null;drawGuides([]);m.classList.remove('is-seating-dragging');};
          el.addEventListener('pointermove',e=>{
            const rect=geometry(),result=furniture.snap({...desk,x:x+(e.clientX-startX)/rect.width*100,y:y+(e.clientY-startY)/rect.height*100},desks,sizeOf,rect,e.altKey);
            Object.assign(desk,{x:result.item.x,y:result.item.y});placeElement(el,desk);drawGuides(result.guides);
          },{signal:controller.signal});
          const done=()=>{cancelDrag?.();updateEditor();changed();};el.addEventListener('pointerup',done,{signal:controller.signal});el.addEventListener('pointercancel',done,{signal:controller.signal});
        });
        el.addEventListener('keydown',e=>{const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!moves[e.key])return;e.preventDefault();e.stopPropagation();const [dx,dy]=moves[e.key],step=e.shiftKey?5:1;const next=furniture.contain({...desk,x:desk.x+dx*step,y:desk.y+dy*step},sizeOf(desk.kind),geometry());Object.assign(desk,{x:next.x,y:next.y});placeElement(el,desk);changed();});
        room.append(el);
      }
      updateEditor();const seated=new Set(desks.filter(d=>d.kind==='desk').map(d=>d.name).filter(Boolean));
      status.textContent=names.length?`${seated.size}/${names.length} seated · Drag desks to arrange`:'This class has no students yet. Add students in your class roster.';
    }
    function updateEditor(){
      const desk=selectedDesk();editor.hidden=!desk;
      assignment.replaceChildren(new Option('Empty seat',''));names.forEach(name=>assignment.add(new Option(name,name)));assignment.value=desk?.name||'';
      const student=desk?.kind==='desk';assignment.closest('label').hidden=!student;assignment.disabled=!student;
      m.querySelector('.seating-pin').hidden=!student;m.querySelector('.seating-pin').textContent=desk?.pinned?'Unlock Student':'Keep Student';
      m.querySelector('.seating-delete').textContent=student?'Remove Desk':'Remove Furniture';
    }
    function arrange(){const seats=desks.filter(d=>d.kind==='desk'),positions=layout(seats.length,layoutSelect.value);seats.forEach((d,i)=>Object.assign(d,positions[i],{angle:0}));render();changed();}
    function restoreLayout(value){
      const chart=normalizeSeatingChart(value,names);if(!chart)return false;
      layoutSelect.value=chart.layout;
      desks=chart.desks.map(d=>({...d,id:`seat-${++serial}`}));
      selected='';return true;
    }
    function defaultLayout(){
      cancelDrag?.();layoutSelect.value='rows';
      const positions=layout(names.length,'rows');desks=names.map((name,i)=>({id:`seat-${++serial}`,name,kind:'desk',angle:0,pinned:false,...positions[i]}));selected='';
    }
    function load(students,roster){
      cancelDrag?.();saveLayout();scope=window.TeacherTilesClassScope||'local';
      names=normalizeRosterNames(students).slice(0,80);className=String(roster.name||'').slice(0,80);classId=roster.id;classLogo=normalizeClassLogo(roster.logo);classReady=true;
      if(!restoreLayout(readClassRosters().find(r=>r.id===classId)?.seatingChart))defaultLayout();
      render();changed();
    }
    const detach=attachClassRosterLoader(m.querySelector('.seating-loader-anchor'),load);
    m.querySelector('.seating-change-class').addEventListener('click',()=>{cancelDrag?.();saveLayout();classId='';classReady=false;className='';names=[];desks=[];selected='';render();changed();});
    function syncClass(){
      if(!classId||scope!==(window.TeacherTilesClassScope||'local'))return;
      const roster=readClassRosters().find(r=>r.id===classId);
      if(!roster){classReady=false;render();return;}
      names=normalizeRosterNames(roster.students).slice(0,80);className=roster.name;classLogo=normalizeClassLogo(roster.logo);classReady=true;
      if(roster.seatingChart)restoreLayout(roster.seatingChart);
      else desks.forEach(d=>{if(d.name&&!names.includes(d.name)){d.name='';d.pinned=false;}});
      // Keep teacher-created desk locations and locked assignments when the
      // shared class roster changes. New students can be placed in empty desks.
      render();
    }
    const syncLayout=event=>{if(event.detail?.classId===classId&&event.detail.source!==m){cancelDrag?.();syncClass();}};
    window.addEventListener('teachertiles:classeschange',syncClass);
    window.addEventListener('teachertiles:seatingchange',syncLayout);
    m.querySelector('.seating-reset').addEventListener('click',()=>{defaultLayout();render();changed();});
    layoutSelect.addEventListener('change',changed);
    m.querySelector('.seating-randomize').addEventListener('click',()=>{
      const pinned=new Set(desks.filter(d=>d.pinned).map(d=>d.name));const available=shuffle(names.filter(n=>!pinned.has(n)));
      desks.filter(d=>!d.pinned&&d.kind==='desk').forEach(d=>{d.name=available.shift()||'';});render();changed();
    });
    assignment.addEventListener('change',()=>{const d=selectedDesk();if(!d||d.kind!=='desk')return;const other=desks.find(s=>s!==d&&s.name&&s.name===assignment.value);if(other)other.name=d.name;d.name=assignment.value;render();changed();});
    m.querySelector('.seating-rotate').addEventListener('click',()=>{const d=selectedDesk();if(d){d.angle=(d.angle+90)%360;Object.assign(d,furniture.contain(d,sizeOf(d.kind),geometry()));render();changed();}});
    m.querySelector('.seating-pin').addEventListener('click',()=>{const d=selectedDesk();if(d?.kind==='desk'){d.pinned=!d.pinned;render();changed();}});
    m.querySelector('.seating-delete').addEventListener('click',()=>{desks=desks.filter(d=>d.id!==selected);selected='';render();changed();});
    m.querySelector('.seating-clear').addEventListener('click',()=>{cancelDrag?.();desks=[];selected='';render();changed();});
    m._boardGetState=()=>({classId,names:[...names],desks:desks.map(d=>({...d})),className,layout:layoutSelect.value});
    m._boardSetState=s=>{
      cancelDrag?.();names=[...new Set((Array.isArray(s?.names)?s.names:[]).map(n=>String(n).slice(0,80)))].filter(Boolean).slice(0,80);
      layoutSelect.value=['rows','groups','horseshoe'].includes(s?.layout)?s.layout:'rows';
      desks=(normalizeSeatingChart(s,names)?.desks||[]).map(d=>({...d,id:`seat-${++serial}`}));
      className=String(s?.className||'').slice(0,80);classId=String(s?.classId||'').slice(0,160);classReady=!classId&&names.length>0;selected='';
      if(classId)syncClass();else render();
    };
    const prior=m._cleanup;m._cleanup=()=>{cancelDrag?.();furnitureUI.cleanup();document.removeEventListener('pointerdown',outside,true);m.removeEventListener('keydown',escape);detach();window.removeEventListener('teachertiles:classeschange',syncClass);window.removeEventListener('teachertiles:seatingchange',syncLayout);prior?.();};render();
  }
  window.TeacherTilesSeating=Object.freeze({setup,layout,shuffle});
})();

;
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

;
(() => {
  'use strict';
  const species=[
    ['blue-fish','Blue fish',0,1],['pink-clownfish','Pink clownfish',0,1],['striped-fish','Striped fish',0,1],['goldfish','Goldfish',0,1],['red-fish','Red fish',0,1],['butterfly-fish','Butterfly fish',0,1],['clownfish','Clownfish',0,1],
    ['tuna','Tuna',30,-1],['pufferfish','Pufferfish',60,1],['tilapia','Tilapia',90,1],['anglerfish','Anglerfish',120,1],['shark','Shark',180,-1]
  ];
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const eligible=seconds=>species.filter(s=>s[2]<=seconds);
  function ecology(state,level,threshold,dt){
    dt=clamp(dt,0,.2);
    if(level>threshold+5){state.loud+=dt;state.quiet=0;if(state.loud>.3)state.scared=3;}
    else {state.loud=Math.max(0,state.loud-dt*2);state.scared=Math.max(0,state.scared-dt);if(level<threshold-5)state.quiet+=dt;}
    return state;
  }
  function advance(state,{mode,listening,level=0,threshold=45},dt){
    if(mode==='ambient'||mode==='timer')ecology(state,0,threshold,dt);
    else if(listening)ecology(state,level,threshold,dt);
    return mode==='ambient'||mode==='timer'||listening;
  }
  function setup(m){
    const canvas=m.querySelector('canvas'),ctx=canvas.getContext('2d'),button=m.querySelector('.fish-mic'),resetButton=m.querySelector('.fish-reset'),status=m.querySelector('.fish-status'),meter=m.querySelector('meter'),threshold=m.querySelector('.fish-threshold'),sensitivity=m.querySelector('.fish-sensitivity'),collection=m.querySelector('.fish-collection');
    let fishes=[],food=[],frame=0,last=0,time=0,active=false,pending=false,disposed=false,visible=true,stream=null,audio=null,analyser=null,samples=null,request=0,level=0,nextArrival=8,nextSwap=24+Math.random()*14,lastFeed=0,lastStatus='',lastNotify=0,mode='microphone';
    const environment={quiet:0,loud:0,scared:0};
    const images=species.map(s=>{const img=new Image();img.src=`tiles/fish-tank/assets/${s[0]}.png`;img.onload=()=>{if(!disposed)draw();};return img;});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function addFish(index,inside=false){
      const s=species[index],direction=Math.random()<.5?1:-1;
      const fish={index,x:inside?.15+Math.random()*.7:direction>0?-.14:1.14,y:.2+Math.random()*.52,dir:direction,speed:.022+Math.random()*.025,size:s[0]==='shark'?.22:s[2]>0?.17:.12,phase:Math.random()*6.28,age:0,leaving:false,replacementIndex:null,meal:null};
      fishes.push(fish);return fish;
    }
    function chooseReplacement(excludedIndex=-1){
      const pool=eligible(environment.quiet).map(s=>species.indexOf(s)).filter(index=>index!==excludedIndex);
      if(!pool.length)return excludedIndex>=0?excludedIndex:0;
      const counts=new Map();
      fishes.forEach(f=>{if(!f.leaving)counts.set(f.index,(counts.get(f.index)||0)+1);});
      const minimum=Math.min(...pool.map(index=>counts.get(index)||0));
      const choices=pool.filter(index=>(counts.get(index)||0)===minimum);
      return choices[Math.floor(Math.random()*choices.length)];
    }
    function beginDeparture(fish,replacementIndex=chooseReplacement(fish?.index??-1)){
      if(!fish||fish.leaving)return false;
      fish.leaving=true;fish.replacementIndex=replacementIndex;fish.meal=null;fish.dir=fish.x<.5?-1:1;return true;
    }
    function scheduleSwap(delay=18+Math.random()*18){nextSwap=time+delay;}
    function maybeSwapFish(){
      if(time<nextSwap||environment.scared>0||fishes.length<4||fishes.some(f=>f.leaving))return;
      const candidates=fishes.filter(f=>!f.leaving&&f.age>12);
      if(!candidates.length){scheduleSwap(6);return;}
      beginDeparture(candidates[Math.floor(Math.random()*candidates.length)]);scheduleSwap();
    }
    function nearestMeal(fish){
      if(fish.meal&&food.includes(fish.meal))return fish.meal;
      let best=null,bestScore=Infinity;
      for(const pellet of food){
        const dx=Math.abs(pellet.x-fish.x);if(dx>.38)continue;
        const score=dx+Math.abs(pellet.y-fish.y)*.18;if(score<bestScore){best=pellet;bestScore=score;}
      }
      fish.meal=best;return best;
    }
    [0,3,5,6].forEach(i=>addFish(i,true));
    function say(text){if(text!==lastStatus){status.textContent=text;lastStatus=text;}}
    function stop(message='Microphone off · Enable it or choose Ambient mode'){
      ++request;active=false;pending=false;stream?.getTracks().forEach(t=>t.stop());stream=null;
      if(audio&&audio.state!=='closed')audio.close().catch(()=>{});audio=analyser=samples=null;level=0;environment.quiet=environment.loud=environment.scared=0;nextArrival=8;scheduleSwap(20+Math.random()*14);
      button.disabled=false;button.textContent='Enable microphone';button.setAttribute('aria-pressed','false');meter.value=0;say(message);
    }
    const timer=TeacherTilesMeterModes.classic(m,setMode,wake);
    function setMode(next,{notify=true}={}){
      next=TeacherTilesMeterModes.normalize(next);
      if(mode!==next){stop();mode=next;}
      timer.sync(mode);
      m.dataset.fishMode=mode;button.hidden=mode!=='microphone';meter.hidden=mode!=='microphone';
      m.querySelectorAll('.fish-mic-setting').forEach(el=>el.hidden=mode!=='microphone');
      say(mode!=='microphone'?'Ambient mode · Visitors arrive over time':'Microphone off · Enable it to listen');
      if(notify)notifyBoardChanged('fish-mode');wake();
    }
    button.addEventListener('click',async()=>{
      if(mode!=='microphone')return;
      if(active||pending){stop();return;}
      if(!navigator.mediaDevices?.getUserMedia){say('Microphone unavailable. You can still feed the fish.');return;}
      pending=true;button.textContent='Cancel microphone request';say('Allow microphone access to invite more fish.');const token=++request;
      try{
        const incoming=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
        if(disposed||token!==request){incoming.getTracks().forEach(t=>t.stop());return;}
        stream=incoming;audio=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();
        if(disposed||token!==request)return;
        analyser=audio.createAnalyser();analyser.fftSize=1024;samples=new Uint8Array(analyser.fftSize);audio.createMediaStreamSource(stream).connect(analyser);
        active=true;pending=false;button.textContent='Turn microphone off';button.setAttribute('aria-pressed','true');last=0;
        stream.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{if(active)stop('Microphone disconnected. Enable it to try again.');},{once:true}));wake();
      }catch(error){if(token!==request||disposed)return;stop(error?.name==='NotAllowedError'?'Microphone permission was declined. You can still feed the fish.':'Could not start microphone. Check your device and try again.');}
    });
    function resetTank(){
      food=[];
      fishes=[];
      [0,3,5,6].forEach(index=>addFish(index,true));
      environment.quiet=0;
      environment.loud=0;
      environment.scared=0;
      nextArrival=8;
      scheduleSwap(24+Math.random()*14);
      lastNotify=time;
      collection.textContent='4 fish · 4 species';
      lastStatus='';
      if(mode!=='microphone')say('Ambient mode · Tank reset. Visitors will arrive over time.');
      else if(active)say('Tank reset · Keep the room quiet to invite new fish.');
      else say('Tank reset · Enable the microphone when you are ready to listen.');
      notifyBoardChanged('fish-reset');
      draw();
      wake();
    }
    function feed(x=.2+Math.random()*.6){const now=performance.now();if(now-lastFeed<200)return;lastFeed=now;for(let i=0;i<8&&food.length<48;i++)food.push({x:clamp(x+(Math.random()-.5)*.1,.04,.96),y:.04,life:0});wake();}
    m.querySelector('.fish-feed').addEventListener('click',()=>feed());
    resetButton?.addEventListener('click',()=>{resetTank();resetButton.blur();});
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();const r=canvas.getBoundingClientRect();feed((e.clientX-r.left)/r.width);});
    function settings(){threshold.value=String(clamp(Number(threshold.value)||45,15,85));sensitivity.value=String(clamp(Number(sensitivity.value)||100,30,200));m.querySelector('.fish-threshold-value').textContent=`${threshold.value}%`;notifyBoardChanged('fish-settings');}
    threshold.addEventListener('input',settings);sensitivity.addEventListener('input',settings);
    function update(dt){
      if(mode==='microphone'&&active&&analyser){
        analyser.getByteTimeDomainData(samples);let sum=0;for(const v of samples)sum+=((v-128)/128)**2;
        const raw=clamp((20*Math.log10(Math.sqrt(sum/samples.length)||.00001)+60)/60*100,0,100)*Number(sensitivity.value)/100;
        level+= (clamp(raw,0,100)-level)*Math.min(1,dt*9);meter.value=level;
      }
      const wasScared=environment.scared>0;
      window.TeacherTilesQuietSample?.(m, mode, audio, stream, level<Number(threshold.value)-5);
      if(advance(environment,{mode,listening:active,level,threshold:Number(threshold.value)},dt)){
        if(!wasScared&&environment.scared>0){
          for(const fish of fishes){fish.leaving=true;fish.scaredDeparture=true;fish.replacementIndex=null;fish.meal=null;fish.dir=fish.x<.5?-1:1}
          food=[];nextArrival=8;scheduleSwap(24);notifyBoardChanged('fish-scared');
        }
        if(environment.quiet>=nextArrival){
          nextArrival=environment.quiet+8;
          const unlocked=eligible(environment.quiet);const visitor=[...unlocked].reverse().find(s=>s[2]>0&&!fishes.some(f=>!f.leaving&&species[f.index]===s));
          const departureInProgress=fishes.some(f=>f.leaving),activeFish=fishes.filter(f=>!f.leaving);
          if(visitor&&fishes.length>=18&&!departureInProgress){const common=activeFish.find(f=>species[f.index][2]===0);if(common)beginDeparture(common,species.indexOf(visitor));}
          else if(fishes.length<18&&!departureInProgress){addFish(species.indexOf(visitor||unlocked[Math.floor(Math.random()*Math.min(7,unlocked.length))]));notifyBoardChanged('fish-visitor');}
        }
        if(environment.quiet===0)nextArrival=8;
        say(mode!=='microphone'?`Ambient · ${Math.floor(environment.quiet)}s · ${environment.quiet<30?'Visitors on their way':'Rare visitors are exploring'}`:environment.scared>0?'A little loud — the fish are finding shelter.':`Quiet for ${Math.floor(environment.quiet)}s · ${environment.quiet<30?'More fish are on their way':environment.quiet<180?'Keep it calm for rare visitors':'Rare visitors feel at home'}`);
      }
      maybeSwapFish();
      const motionScale=reduced.matches?.35:1;
      for(const f of fishes.slice()){
        f.age+=dt;
        if(f.leaving){
          f.meal=null;f.x+=f.dir*(f.scaredDeparture?.45:Math.max(.08,f.speed*2.6))*dt*motionScale;
          if(f.x<-.24||f.x>1.24){
            const replacementIndex=f.replacementIndex,index=fishes.indexOf(f);if(index>=0)fishes.splice(index,1);
            if(Number.isInteger(replacementIndex)&&fishes.filter(other=>!other.leaving).length<18)addFish(replacementIndex);
          }
          continue;
        }
        if(environment.scared>0){f.meal=null;f.dir=f.x<.5?-1:1;f.x+=f.dir*.45*dt;f.x=clamp(f.x,-.3,1.3);continue;}
        if(f.x<-.2||f.x>1.2){if(active&&environment.quiet<5)continue;f.dir=f.x<0?1:-1;}
        let speed=f.speed;
        const meal=nearestMeal(f);
        if(meal){
          const dx=meal.x-f.x,dy=meal.y-f.y;
          if(Math.abs(dx)>.025)f.dir=dx>0?1:-1;
          speed*=1.7;
          if(Math.abs(dx)>.006)f.x+=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt*motionScale);
          f.y=clamp(f.y+clamp(dy,-.08,.08)*Math.min(1,dt*2.6),.1,.8);
          if(Math.hypot(meal.x-f.x,meal.y-f.y)<.035){const mealIndex=food.indexOf(meal);if(mealIndex>=0)food.splice(mealIndex,1);f.meal=null;}
        }else{
          f.x+=f.dir*speed*dt*motionScale;
          if(f.x>1.08)f.dir=-1;if(f.x<-.08)f.dir=1;
          f.y=clamp(f.y+Math.sin(time*.4+f.phase)*dt*.005,.1,.8);
        }
      }
      for(const p of food){p.y+=dt*.055;p.life+=dt;}food=food.filter(p=>p.life<10&&p.y<.91);
      if(time-lastNotify>1){lastNotify=time;collection.textContent=`${fishes.length} fish · ${new Set(fishes.map(f=>f.index)).size} species`;} 
    }
    function draw(){
      if(disposed||!ctx)return;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
      const water=ctx.createLinearGradient(0,0,0,h);water.addColorStop(0,'#a6e8ec');water.addColorStop(.28,'#3facca');water.addColorStop(1,'#164d78');ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#ffffff0e';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(w*(i*.24-.1),0);ctx.lineTo(w*(i*.24+.02),0);ctx.lineTo(w*(i*.24+.4),h);ctx.lineTo(w*(i*.24+.05),h);ctx.fill();}
      ctx.fillStyle='#d6c894';ctx.beginPath();ctx.moveTo(0,h*.93);ctx.quadraticCurveTo(w*.5,h*.86,w,h*.93);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
      for(let i=0;i<11;i++){
        const x=w*(i<6?.03+i*.028:.78+(i-6)*.043),height=h*(.16+(i%4)*.055),sway=reduced.matches?0:Math.sin(time*.7+i)*w*.012;
        ctx.beginPath();ctx.moveTo(x,h*.94);ctx.bezierCurveTo(x-w*.04,h*.94-height*.4,x+w*.025+sway,h*.94-height*.8,x+sway,h*.94-height);ctx.strokeStyle=i%2?'#419c81':'#226e69';ctx.lineWidth=w*.012;ctx.lineCap='round';ctx.stroke();
      }
      ctx.strokeStyle='#d3fbfb60';ctx.lineWidth=1.2;for(let i=0;i<8;i++){const phase=(time*.032+i*.13)%1;ctx.beginPath();ctx.arc(w*(.06+(i*37%89)/100),h*(1-phase),2+(i%3)*1.5,0,Math.PI*2);ctx.stroke();}
      for(const f of fishes){const img=images[f.index];if(!img.complete||!img.naturalWidth)continue;const size=Math.min(w*f.size,h*.28);ctx.save();ctx.translate(f.x*w,(f.y+(reduced.matches?0:Math.sin(time*1.5+f.phase)*.009))*h);ctx.scale(f.dir*species[f.index][3],1);ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();}
      ctx.fillStyle='#9a6030';for(const p of food){ctx.beginPath();ctx.arc(p.x*w,p.y*h,Math.max(1.5,w*.003),0,Math.PI*2);ctx.fill();}
    }
    function tick(now){frame=0;if(disposed||document.hidden||!visible||!timer.tick(now))return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;time+=dt;update(dt);draw();frame=requestAnimationFrame(tick);}
    function wake(){if(!disposed&&!document.hidden&&visible&&!frame){last=0;frame=requestAnimationFrame(tick);}}
    const resize=new ResizeObserver(entries=>{const r=entries[0].contentRect,ratio=Math.min(devicePixelRatio||1,2);if(r.width&&r.height){canvas.width=Math.round(r.width*ratio);canvas.height=Math.round(r.height*ratio);draw();}});resize.observe(canvas);
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0;last=0;}else wake();});observer.observe(canvas);
    function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;if(active||pending)stop('Microphone paused while the tab is hidden.');}else wake();}
    document.addEventListener('visibilitychange',visibility);
    m._boardGetState=()=>({...timer.save(),mode,threshold:Number(threshold.value),sensitivity:Number(sensitivity.value),fish:fishes.filter(f=>!f.scaredDeparture).map(f=>f.leaving&&Number.isInteger(f.replacementIndex)?f.replacementIndex:f.index)});
    m._boardSetState=s=>{stop();setMode(timer.restore(s),{notify:false});food=[];threshold.value=String(clamp(Number(s?.threshold)||45,15,85));sensitivity.value=String(clamp(Number(s?.sensitivity)||100,30,200));m.querySelector('.fish-threshold-value').textContent=`${threshold.value}%`;fishes=[];const stock=(Array.isArray(s?.fish)?s.fish:[0,3,5,6]).filter(i=>Number.isInteger(i)&&i>=0&&i<species.length).slice(0,18);stock.forEach(i=>addFish(i,true));scheduleSwap(22+Math.random()*14);draw();};
    const prior=m._cleanup;m._cleanup=()=>{disposed=true;stop();cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',visibility);images.forEach(img=>img.onload=null);prior?.();};setMode('microphone',{notify:false});wake();
  }
  window.TeacherTilesFishTank=Object.freeze({setup,eligible,ecology,advance});
})();

;
(() => {
  'use strict';

  const ASSET_BASE='tiles/sleepy-monster/assets';
  const SPRITES=Object.freeze({
    idle:`${ASSET_BASE}/idle.png`,
    walk:[`${ASSET_BASE}/walk-1.png`,`${ASSET_BASE}/walk-2.png`,`${ASSET_BASE}/walk-3.png`,`${ASSET_BASE}/walk-2.png`],
    angry:`${ASSET_BASE}/angry.png`,
    wakeStand:`${ASSET_BASE}/wake-stand.png`,
    wakeBack:`${ASSET_BASE}/wake-back.png`,
    sleepStand:[`${ASSET_BASE}/sleep-stand-1.png`,`${ASSET_BASE}/sleep-stand-2.png`,`${ASSET_BASE}/sleep-stand-3.png`,`${ASSET_BASE}/sleep-stand-2.png`],
    sleepBack:[`${ASSET_BASE}/sleep-back-1.png`,`${ASSET_BASE}/sleep-back-2.png`,`${ASSET_BASE}/sleep-back-3.png`,`${ASSET_BASE}/sleep-back-2.png`]
  });

  const STATES=new Set(['idle','walk','sleep-stand','sleep-back','wake-stand','wake-back','angry','grumpy-walk']);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const random=(min,max)=>min+Math.random()*(max-min);

  // Preload once on first use, including restores, rather than on every board.
  let preloaded=false;
  function preloadFrames(){
    if(preloaded)return;
    preloaded=true;
    const preload=[SPRITES.idle,SPRITES.angry,SPRITES.wakeStand,SPRITES.wakeBack,...SPRITES.walk,...SPRITES.sleepStand,...SPRITES.sleepBack];
    [...new Set(preload)].forEach(src=>{const image=new Image();image.src=src;});
  }

  function setup(m){
    preloadFrames();
    const actor=m.querySelector('.sleepymonster-actor');
    const sprite=m.querySelector('.sleepymonster-sprite');
    const stage=m.querySelector('.sleepymonster-stage');
    const status=m.querySelector('.sleepymonster-status');
    const stateLabel=m.querySelector('.sleepymonster-state');
    const meter=m.querySelector('.sleepymonster-meter');
    const micButton=m.querySelector('.sleepymonster-mic');
    const thresholdInput=m.querySelector('.sleepymonster-threshold');
    const thresholdValue=m.querySelector('.sleepymonster-threshold-value');
    const sensitivityInput=m.querySelector('.sleepymonster-sensitivity');
    const sensitivityValue=m.querySelector('.sleepymonster-sensitivity-value');
    const delayInput=m.querySelector('.sleepymonster-delay');
    const delayValue=m.querySelector('.sleepymonster-delay-value');
    const zzz=m.querySelector('.sleepymonster-zzz');
    const scribble=m.querySelector('.sleepymonster-scribble');
    const sleepTime=m.querySelector('.sleepymonster-sleep-time');
    const goalText=m.querySelector('.sleepymonster-goal-text');
    const goalTrack=m.querySelector('.sleepymonster-goal-track');
    const goalFill=m.querySelector('.sleepymonster-goal-fill');
    const goalInput=m.querySelector('.sleepymonster-goal-input');
    const goalEnabledInput=m.querySelector('.sleepymonster-goal-enabled');
    const goalWrap=m.querySelector('.sleepymonster-goal');
    const resetButton=m.querySelector('.sleepymonster-reset');

    let state='idle';
    let sleepVariant=1;
    let x=.28;
    let direction=1;
    let stateTimer=random(1.6,3.2);
    let quietTime=0;
    let loudTime=0;
    let animationTime=0;
    let frame=0;
    let last=0;
    let visible=true;
    let disposed=false;
    let active=false;
    let pending=false;
    let stream=null;
    let audio=null;
    let analyser=null;
    let samples=null;
    let request=0;
    let level=0;
    let lastSprite='';
    let pulseTimer=0;
    let cycleSleepSeconds=0;
    let sleepCycleActive=false;
    let goalReached=false;
    let goalEnabled=true;
    let goalSeconds=300;
    let mode='microphone';

    function threshold(){return clamp(Number(thresholdInput.value)||45,15,85)}
    function sensitivity(){return clamp(Number(sensitivityInput.value)||100,30,200)}
    function quietDelay(){return clamp(Number(delayInput.value)||4.5,1.5,12)}
    function sleepGoalMinutes(){return goalSeconds/60}

    function parseGoalTime(value){
      const raw=String(value??'').trim();
      if(!raw)return null;
      if(!/^\d+(?::\d{1,2}){0,2}$/.test(raw))return null;
      const parts=raw.split(':').map(Number);
      if(parts.some(part=>!Number.isFinite(part)))return null;
      let seconds=0;
      if(parts.length===1)seconds=parts[0]*60;
      else if(parts.length===2){
        if(parts[1]>59)return null;
        seconds=parts[0]*60+parts[1];
      }else{
        if(parts[1]>59||parts[2]>59)return null;
        seconds=parts[0]*3600+parts[1]*60+parts[2];
      }
      return clamp(Math.round(seconds),30,3600);
    }

    function formatGoalInput(seconds){
      const safe=clamp(Math.round(Number(seconds)||300),30,3600);
      const hours=Math.floor(safe/3600);
      const minutes=Math.floor((safe%3600)/60);
      const remainder=safe%60;
      return hours?`${hours}:${String(minutes).padStart(2,'0')}:${String(remainder).padStart(2,'0')}`:`${minutes}:${String(remainder).padStart(2,'0')}`;
    }

    function formatDuration(totalSeconds){
      const seconds=Math.max(0,Math.floor(Number(totalSeconds)||0));
      const hours=Math.floor(seconds/3600);
      const minutes=Math.floor((seconds%3600)/60);
      const remainder=seconds%60;
      return hours?`${hours}:${String(minutes).padStart(2,'0')}:${String(remainder).padStart(2,'0')}`:`${minutes}:${String(remainder).padStart(2,'0')}`;
    }

    function updateGoalUI(){
      const currentGoalSeconds=goalSeconds;
      const progress=clamp(cycleSleepSeconds/currentGoalSeconds,0,1);
      const reached=goalEnabled&&cycleSleepSeconds>=currentGoalSeconds;
      sleepTime.textContent=formatDuration(cycleSleepSeconds);
      goalWrap.classList.toggle('is-disabled',!goalEnabled);
      goalTrack.hidden=!goalEnabled;
      goalText.textContent=!goalEnabled?'Goal off':(reached?'Goal reached!':`Goal ${formatDuration(currentGoalSeconds)}`);
      goalFill.style.width=`${goalEnabled?progress*100:0}%`;
      goalTrack.setAttribute('aria-valuemax',String(Math.round(currentGoalSeconds)));
      goalTrack.setAttribute('aria-valuenow',String(Math.round(Math.min(cycleSleepSeconds,currentGoalSeconds))));
      goalTrack.setAttribute('aria-hidden',goalEnabled?'false':'true');
      goalWrap.classList.toggle('is-complete',reached);
      if(reached&&!goalReached){
        goalReached=true;
        goalWrap.classList.remove('sleepymonster-goal-pop');
        void goalWrap.offsetWidth;
        goalWrap.classList.add('sleepymonster-goal-pop');
      }else if(!reached){
        goalReached=false;
      }
    }

    function updateSettingLabels(){
      thresholdValue.textContent=`${Math.round(threshold())}%`;
      sensitivityValue.textContent=`${Math.round(sensitivity())}%`;
      delayValue.textContent=`${quietDelay().toFixed(1)}s`;
      goalEnabledInput.checked=goalEnabled;
      goalInput.disabled=!goalEnabled;
      updateGoalUI();
    }

    function say(text){status.textContent=text}

    const timer=TeacherTilesMeterModes.classic(m,setMode,wake);
    function setMode(next,{notify=true}={}){
      const normalized=TeacherTilesMeterModes.normalize(next);
      if(mode!==normalized){
        stop();
        mode=normalized;
      }
      timer.sync(mode);
      m.dataset.sleepyMode=mode;
      micButton.hidden=mode!=='microphone';
      meter.hidden=mode!=='microphone'||!active;
      m.querySelectorAll('.sleepymonster-mic-setting').forEach(element=>{element.hidden=mode!=='microphone';});
      if(mode!=='microphone')say('Ambient mode · He will doze off on his own after a little time.');
      else if(!active)say('Noise Meter mode · Enable it so room noise can wake him up.');
      if(notify)notifyBoardChanged('sleepy-monster-mode');
      wake();
    }

    function setSprite(src){
      if(lastSprite===src)return;
      lastSprite=src;
      sprite.src=src;
    }

    function pulse(){
      clearTimeout(pulseTimer);
      actor.classList.remove('sleepymonster-state-pulse');
      void actor.offsetWidth;
      actor.classList.add('sleepymonster-state-pulse');
      pulseTimer=setTimeout(()=>actor.classList.remove('sleepymonster-state-pulse'),360);
    }

    function setState(next,{announce=true}={}){
      if(!STATES.has(next))next='idle';
      const changed=state!==next;
      state=next;
      stage.dataset.state=state;
      actor.classList.toggle('is-idle',state==='idle');
      actor.classList.toggle('is-sleeping',state==='sleep-stand'||state==='sleep-back');
      actor.classList.toggle('is-walking',state==='walk'||state==='grumpy-walk');
      actor.classList.toggle('is-angry',state==='angry');
      zzz.hidden=!(state==='sleep-stand'||state==='sleep-back');
      scribble.hidden=state!=='angry';

      if(state==='idle')stateLabel.textContent='AWAKE';
      else if(state==='walk')stateLabel.textContent='WANDERING';
      else if(state==='sleep-stand'||state==='sleep-back')stateLabel.textContent='SLEEPING';
      else if(state==='wake-stand'||state==='wake-back')stateLabel.textContent='WAKING';
      else if(state==='angry')stateLabel.textContent='ANGRY';
      else stateLabel.textContent='GRUMPY';

      if(changed)pulse();
      if(!announce)return;
      if(state==='idle')say('Awake and resting. Keep it quiet and he may doze off.');
      else if(state==='walk')say('Awake and wandering around the tile.');
      else if(state==='sleep-stand'||state==='sleep-back')say('Shhh... the monster fell asleep.');
      else if(state==='wake-stand'||state==='wake-back')say('Noise detected. He is waking up...');
      else if(state==='angry')say('Too noisy! The sleepy monster is not happy.');
      else say('Still grumpy. He is stomping around for a bit.');
    }

    function chooseAwakeState(){
      if(state==='wake-stand'||state==='wake-back')sleepCycleActive=false;
      stateTimer=random(1.7,3.6);
      setState(Math.random()<.58?'walk':'idle');
    }

    function fallAsleep(){
      const resumingCycle=state==='wake-stand'||state==='wake-back';
      if(!resumingCycle){
        cycleSleepSeconds=0;
        sleepCycleActive=true;
        goalReached=false;
        updateGoalUI();
      }else{
        sleepCycleActive=true;
      }
      sleepVariant=resumingCycle?sleepVariant:(Math.random()<.5?1:2);
      quietTime=0;
      loudTime=0;
      animationTime=0;
      setState(sleepVariant===1?'sleep-stand':'sleep-back');
    }

    function startWaking(){
      stateTimer=1.45;
      quietTime=0;
      loudTime=0;
      animationTime=0;
      setState(sleepVariant===1?'wake-stand':'wake-back');
    }

    function getAngry(){
      sleepCycleActive=false;
      stateTimer=1.15;
      animationTime=0;
      setState('angry');
    }

    function startGrumpyWalk(){
      stateTimer=random(4.2,6.2);
      animationTime=0;
      setState('grumpy-walk');
    }

    function stop(message='Microphone off · Enable it so the monster can react to room noise.'){
      ++request;
      active=false;
      pending=false;
      stream?.getTracks().forEach(track=>track.stop());
      stream=null;
      if(audio&&audio.state!=='closed')audio.close().catch(()=>{});
      audio=analyser=samples=null;
      level=0;
      quietTime=0;
      loudTime=0;
      meter.value=0;
      meter.hidden=mode!=='microphone'||!active;
      micButton.disabled=false;
      micButton.textContent='Enable microphone';
      micButton.setAttribute('aria-pressed','false');
      if(mode==='microphone')say(message);
    }

    async function startMicrophone(){
      if(mode!=='microphone')return;
      if(active||pending){stop();return}
      if(!navigator.mediaDevices?.getUserMedia){say('Microphone unavailable in this browser.');return}
      pending=true;
      micButton.textContent='Cancel microphone request';
      micButton.disabled=false;
      say('Allow microphone access so the monster can listen to the room.');
      const token=++request;
      try{
        const incoming=await navigator.mediaDevices.getUserMedia({
          audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},
          video:false
        });
        if(disposed||token!==request){incoming.getTracks().forEach(track=>track.stop());return}
        stream=incoming;
        audio=new (window.AudioContext||window.webkitAudioContext)();
        await audio.resume();
        if(disposed||token!==request)return;
        analyser=audio.createAnalyser();
        analyser.fftSize=1024;
        analyser.smoothingTimeConstant=.78;
        samples=new Uint8Array(analyser.fftSize);
        audio.createMediaStreamSource(stream).connect(analyser);
        active=true;
        pending=false;
        meter.hidden=false;
        micButton.textContent='Turn microphone off';
        micButton.setAttribute('aria-pressed','true');
        say('Listening now. Quiet helps him sleep; noise wakes him up.');
        stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>{if(active)stop('Microphone disconnected. Enable it to try again.');},{once:true}));
        wake();
      }catch(error){
        if(disposed||token!==request)return;
        stop(error?.name==='NotAllowedError'?'Microphone permission was declined.':'Could not start the microphone. Check your device and try again.');
      }
    }

    micButton.addEventListener('click',startMicrophone);

    function updateAudio(dt){
      if(active&&analyser&&samples){
        analyser.getByteTimeDomainData(samples);
        let sum=0;
        for(const value of samples)sum+=((value-128)/128)**2;
        const raw=clamp((20*Math.log10(Math.sqrt(sum/samples.length)||.00001)+60)/60*100,0,100)*sensitivity()/100;
        level+=(clamp(raw,0,100)-level)*Math.min(1,dt*9);
        meter.value=level;
      }else{
        level+=(0-level)*Math.min(1,dt*7);
        meter.value=level;
      }
    }

    function updateNoiseTimers(dt){
      if(mode!=='microphone'){
        if(state==='idle'||state==='walk'||state==='grumpy-walk')quietTime+=dt;
        else quietTime=0;
        loudTime=0;
        return;
      }
      if(!active){
        quietTime=0;
        loudTime=0;
        return;
      }
      const high=threshold()+4;
      const low=threshold()-4;
      if(level>=high){
        loudTime+=dt;
        quietTime=0;
      }else if(level<=low){
        quietTime+=dt;
        loudTime=Math.max(0,loudTime-dt*2.4);
      }else{
        loudTime=Math.max(0,loudTime-dt*.8);
        quietTime=Math.max(0,quietTime-dt*.35);
      }
    }

    function updateState(dt){
      if(sleepCycleActive&&(state==='sleep-stand'||state==='sleep-back')){
        cycleSleepSeconds+=dt;
        updateGoalUI();
      }
      updateNoiseTimers(dt);
      const delay=quietDelay();

      if(state==='idle'||state==='walk'){
        stateTimer-=dt;
        if(quietTime>=delay){fallAsleep();return}
        if(stateTimer<=0)chooseAwakeState();
        return;
      }

      if(state==='sleep-stand'||state==='sleep-back'){
        if(mode==='microphone'&&active&&loudTime>=.22)startWaking();
        return;
      }

      if(state==='wake-stand'||state==='wake-back'){
        stateTimer-=dt;
        if(mode==='microphone'&&active&&quietTime>=.62){fallAsleep();return}
        if(stateTimer<=0){
          if(mode==='microphone'&&active&&level>=threshold())getAngry();
          else chooseAwakeState();
        }
        return;
      }

      if(state==='angry'){
        if(mode!=='microphone'||!active){startGrumpyWalk();return}
        if(level<threshold()){startGrumpyWalk();return}
        return;
      }

      if(state==='grumpy-walk'){
        stateTimer-=dt;
        if(quietTime>=delay){fallAsleep();return}
        if(stateTimer<=0)chooseAwakeState();
      }
    }

    function updateMovement(dt){
      let speed=0;
      if(state==='walk')speed=.09;
      else if(state==='grumpy-walk')speed=.135;
      if(speed){
        x+=direction*speed*dt;
        if(x<=.16){x=.16;direction=1}
        else if(x>=.84){x=.84;direction=-1}
      }
      actor.style.setProperty('--sleepy-x',`${x*100}%`);
      actor.style.setProperty('--sleepy-facing',direction>0?'-1':'1');
    }

    function updateSprite(dt){
      animationTime+=dt;
      if(state==='idle')setSprite(SPRITES.idle);
      else if(state==='walk')setSprite(SPRITES.walk[Math.floor(animationTime*5.2)%SPRITES.walk.length]);
      else if(state==='grumpy-walk')setSprite(SPRITES.walk[Math.floor(animationTime*6.4)%SPRITES.walk.length]);
      else if(state==='angry')setSprite(SPRITES.angry);
      else if(state==='wake-stand')setSprite(SPRITES.wakeStand);
      else if(state==='wake-back')setSprite(SPRITES.wakeBack);
      else if(state==='sleep-stand')setSprite(SPRITES.sleepStand[Math.floor(animationTime*2.05)%SPRITES.sleepStand.length]);
      else if(state==='sleep-back')setSprite(SPRITES.sleepBack[Math.floor(animationTime*1.8)%SPRITES.sleepBack.length]);
    }

    function tick(now){
      frame=0;
      if(disposed||document.hidden||!visible)return;
      if(!timer.tick(now))return;
      const dt=last?Math.min(.08,(now-last)/1000):0;
      last=now;
      updateAudio(dt);
      window.TeacherTilesQuietSample?.(m, mode, audio, stream, level<=threshold()-4);
      updateState(dt);
      updateMovement(dt);
      updateSprite(dt);
      frame=requestAnimationFrame(tick);
    }

    function wake(){
      if(!disposed&&!document.hidden&&visible&&!frame){last=0;frame=requestAnimationFrame(tick)}
    }

    function updateSettings(){
      thresholdInput.value=String(threshold());
      sensitivityInput.value=String(sensitivity());
      delayInput.value=String(quietDelay());
      updateSettingLabels();
      notifyBoardChanged('sleepy-monster-settings');
    }

    function resetGoalProgress(){
      cycleSleepSeconds=0;
      goalReached=false;
      sleepCycleActive=state==='sleep-stand'||state==='sleep-back';
      goalWrap.classList.remove('sleepymonster-goal-pop');
      updateGoalUI();
      say('Sleep goal reset to 0:00.');
      notifyBoardChanged('sleepy-monster-goal-reset');
      wake();
    }

    function commitGoalTime(){
      const parsed=parseGoalTime(goalInput.value);
      if(parsed===null){
        goalInput.setCustomValidity('Enter a time like 5:00 or 1:00:00.');
        goalInput.reportValidity();
        goalInput.value=formatGoalInput(goalSeconds);
        goalInput.setCustomValidity('');
        return;
      }
      goalSeconds=parsed;
      goalInput.value=formatGoalInput(goalSeconds);
      updateGoalUI();
      notifyBoardChanged('sleepy-monster-goal-time');
    }

    resetButton?.addEventListener('click',()=>{resetGoalProgress();resetButton.blur();});
    thresholdInput.addEventListener('input',updateSettings);
    sensitivityInput.addEventListener('input',updateSettings);
    delayInput.addEventListener('input',updateSettings);
    goalEnabledInput.addEventListener('change',()=>{
      goalEnabled=goalEnabledInput.checked;
      goalInput.disabled=!goalEnabled;
      updateGoalUI();
      notifyBoardChanged('sleepy-monster-goal-toggle');
    });
    goalInput.addEventListener('change',commitGoalTime);
    goalInput.addEventListener('keydown',event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        commitGoalTime();
        goalInput.blur();
      }
    });

    const observer=new IntersectionObserver(entries=>{
      visible=entries[0]?.isIntersecting!==false;
      if(!visible){cancelAnimationFrame(frame);frame=0;last=0}
      else wake();
    });
    observer.observe(stage);

    function onVisibility(){
      if(document.hidden){
        cancelAnimationFrame(frame);frame=0;last=0;
        if(active||pending)stop('Microphone paused while the tab is hidden.');
      }else wake();
    }
    document.addEventListener('visibilitychange',onVisibility);

    m._boardGetState=()=>({...timer.save(),
      threshold:threshold(),
      sensitivity:sensitivity(),
      quietDelay:quietDelay(),
      goalEnabled,
      sleepGoalSeconds:goalSeconds,
      sleepGoalMinutes:sleepGoalMinutes(),
      cycleSleepSeconds,
      sleepCycleActive,
      mode,
      state:state==='sleep-stand'||state==='sleep-back'?state:(state==='idle'||state==='walk'?state:'idle'),
      sleepVariant,
      x,
      direction
    });

    m._boardSetState=s=>{
      stop();
      mode=timer.restore(s);
      thresholdInput.value=String(clamp(Number(s?.threshold)||45,15,85));
      sensitivityInput.value=String(clamp(Number(s?.sensitivity)||100,30,200));
      delayInput.value=String(clamp(Number(s?.quietDelay)||4.5,1.5,12));
      goalEnabled=s?.goalEnabled!==false;
      goalSeconds=clamp(Math.round(Number(s?.sleepGoalSeconds)||(Number(s?.sleepGoalMinutes)*60)||300),30,3600);
      goalEnabledInput.checked=goalEnabled;
      goalInput.value=formatGoalInput(goalSeconds);
      goalInput.disabled=!goalEnabled;
      cycleSleepSeconds=Math.max(0,Number(s?.cycleSleepSeconds)||0);
      sleepVariant=s?.sleepVariant===2?2:1;
      x=clamp(Number(s?.x)||.28,.16,.84);
      direction=Number(s?.direction)<0?-1:1;
      const restored=STATES.has(s?.state)&&['idle','walk','sleep-stand','sleep-back'].includes(s.state)?s.state:'idle';
      sleepCycleActive=restored==='sleep-stand'||restored==='sleep-back'?s?.sleepCycleActive!==false:false;
      goalReached=goalEnabled&&cycleSleepSeconds>=goalSeconds;
      stateTimer=random(1.8,3.4);
      quietTime=0;
      loudTime=0;
      animationTime=0;
      setState(restored,{announce:false});
      setMode(mode,{notify:false});
      updateSettingLabels();
      updateMovement(0);
      updateSprite(0);
      if(mode==='microphone')say(restored.startsWith('sleep-')?'Still asleep. Enable the microphone so room noise can wake him.':'Noise Meter mode · Enable it so the monster can react to room noise.');
      else say(restored.startsWith('sleep-')?'Still asleep in Ambient mode.':'Ambient mode · He will doze off on his own after a little time.');
      wake();
    };

    const priorDeactivate=m._deactivate;
    const priorReactivate=m._reactivate;
    m._deactivate=()=>{
      priorDeactivate?.();
      cancelAnimationFrame(frame);frame=0;last=0;
      if(active||pending)stop('Microphone off · Enable it again when the tile is restored.');
    };
    m._reactivate=()=>{priorReactivate?.();wake()};

    const priorCleanup=m._cleanup;
    m._cleanup=()=>{
      disposed=true;
      clearTimeout(pulseTimer);
      stop();
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange',onVisibility);
      priorCleanup?.();
    };

    goalInput.value=formatGoalInput(goalSeconds);
    goalEnabledInput.checked=goalEnabled;
    goalInput.disabled=!goalEnabled;
    updateSettingLabels();
    setMode('microphone',{notify:false});
    setState('idle',{announce:false});
    updateMovement(0);
    updateSprite(0);
    wake();
  }

  window.TeacherTilesSleepyMonster=Object.freeze({setup});
})();
