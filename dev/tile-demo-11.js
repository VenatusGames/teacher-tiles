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

;
(() => {
  'use strict';
  function names(value){return [...new Set((Array.isArray(value)?value:[]).filter(name=>typeof name==='string').map(name=>name.trim().slice(0,80)).filter(Boolean))].slice(0,80);}
  function normalize(raw={}){if(!raw||typeof raw!=='object')raw={};const students=names(raw.students);return {title:String(raw.title||"Santa's List").slice(0,80),classId:String(raw.classId||'').slice(0,120),className:String(raw.className||'').slice(0,100),students,drawerOpen:raw.drawerOpen===true,listed:names(raw.listed).filter(name=>students.includes(name))};}
  function setup(tile){
    let state=normalize(),drag=null,pickingClass=true,fitFrame=0,disposed=false,layoutUntil=0;
    const roster=tile.querySelector('.sl-roster'),paper=tile.querySelector('.sl-paper'),list=tile.querySelector('.sl-names'),title=tile.querySelector('.sl-title'),intro=tile.querySelector('.sl-class-import'),dashboard=tile.querySelector('.sl-dashboard'),drawer=tile.querySelector('.sl-students'),toggle=tile.querySelector('.sl-students-toggle'),status=tile.querySelector('.sl-status'),input=tile.querySelector('.sl-add-name');
    function changed(){(tile._presentationChanged||window.notifyBoardChanged)?.('santas-list');}
    function close(){pickingClass=false;render();}
    function scheduleFit(){
      if(!fitFrame&&!disposed)fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitList()});
    }
    function fitList(){
      if(disposed||pickingClass||!tile.isConnected)return;
      if(performance.now()<layoutUntil){scheduleFit();return;}
      const ink=tile.querySelector('.sl-ink');
      if(ink.clientWidth<20||ink.clientHeight<20)return;
      const count=Math.max(1,list.children.length);
      const available=Math.max(30,ink.clientHeight-title.offsetHeight-8);
      const textStyle=getComputedStyle(list.firstElementChild||list);
      const measure=document.createElement('canvas').getContext('2d');
      measure.font='500 100px '+textStyle.fontFamily;
      const longest=Math.max(3,...state.listed.map(name=>measure.measureText(name).width/100));
      let columns=1,font=0;
      for(let n=1;n<=Math.min(count,8);n++){
        const cellWidth=(ink.clientWidth-(n-1)*12)/n-22;
        const rows=Math.ceil(count/n);
        const size=Math.min(64,cellWidth/longest,((available-(rows-1)*2)/rows-2)/1.25);
        if(size>font){font=size;columns=n;}
      }
      list.style.setProperty('--sl-columns',columns);
      list.style.setProperty('--sl-rows',Math.ceil(count/columns));
      list.style.setProperty('--sl-name-font',font+'px');
      while(list.scrollHeight>available+1&&font>7){font=Math.max(7,font-.5);list.style.setProperty('--sl-name-font',font+'px');}
      // The list scales inside the tile; growing its minimum from its previous
      // height made every populated list permanently impossible to shrink.
      tile.style.removeProperty('min-height');
    }

    function setDrawer(open){
      if(open!==tile.classList.contains('sl-drawer-open'))layoutUntil=performance.now()+280;
      cancelDrag();state.drawerOpen=open;tile.classList.toggle('sl-drawer-open',open);drawer.inert=!open;drawer.setAttribute('aria-hidden',String(!open));toggle.setAttribute('aria-expanded',String(open));scheduleFit();
    }
    function cancelDrag(){if(!drag)return;drag.ghost?.remove();try{drag.chip.releasePointerCapture(drag.id)}catch{}drag=null;tile.classList.remove('sl-dragging');paper.classList.remove('sl-drop-target');}
    function add(name){if(state.listed.includes(name))return;state.listed.push(name);render(name);changed();playUiSfx?.('pop');}
    function remove(name){state.listed=state.listed.filter(value=>value!==name);render();changed();}
    function chipFor(name){
      const chip=document.createElement('div');chip.className='sl-student';chip.tabIndex=0;chip.setAttribute('role','button');chip.setAttribute('aria-label','Add '+name+' to the list');chip.textContent=name;
      chip.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();add(name)}});
      chip.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();event.stopPropagation();cancelDrag();drag={id:event.pointerId,x:event.clientX,y:event.clientY,chip,name,ghost:null};chip.setPointerCapture(event.pointerId)});
      chip.addEventListener('pointermove',event=>{
        if(!drag||drag.id!==event.pointerId)return;event.stopPropagation();
        if(!drag.ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5)return;
        if(!drag.ghost){tile.classList.add('sl-dragging');drag.ghost=document.createElement('div');drag.ghost.className='student-drag-ghost sl-drag-ghost';drag.ghost.textContent=name;(document.fullscreenElement===tile?tile:document.body).append(drag.ghost);}
        drag.ghost.style.left=event.clientX+'px';drag.ghost.style.top=event.clientY+'px';
        const rect=paper.getBoundingClientRect();paper.classList.toggle('sl-drop-target',event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom);
      });
      chip.addEventListener('pointerup',event=>{if(!drag||drag.id!==event.pointerId)return;event.stopPropagation();const rect=paper.getBoundingClientRect(),accept=!drag.ghost||(event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom);cancelDrag();if(accept)add(name)});
      chip.addEventListener('pointercancel',cancelDrag);return chip;
    }
    function render(animatedName=''){
      intro.hidden=!pickingClass;dashboard.hidden=pickingClass;tile.querySelector('.sl-back').hidden=!state.classId&&!state.students.length;
      setDrawer(!pickingClass&&state.drawerOpen);
      title.value=state.title;tile.querySelector('.sl-class-name').textContent=state.className;
      roster.replaceChildren();
      for(const name of state.students.filter(name=>!state.listed.includes(name)))roster.append(chipFor(name));
      if(!roster.children.length){const empty=document.createElement('p');empty.className='sl-empty';empty.textContent=state.students.length?'Everyone is on the list':'Load a class or add a name';roster.append(empty);}
      list.replaceChildren();
      for(const name of state.listed){
        const row=document.createElement('li');row.className='sl-entry';
        const word=document.createElement('span');word.textContent=name;
        if(name===animatedName)row.classList.add('sl-writing');
        const removeButton=document.createElement('button');removeButton.type='button';removeButton.className='sl-remove';removeButton.textContent='×';removeButton.setAttribute('aria-label','Remove '+name);removeButton.addEventListener('click',()=>remove(name));
        row.append(word,removeButton);list.append(row);

      }
      tile.querySelector('.sl-paper-empty').hidden=state.listed.length>0;
      status.textContent=state.listed.length?`${state.listed.length} on the list`:'';scheduleFit();
    }
    const detach=attachClassRosterLoader(tile.querySelector('.sl-loader-anchor'),(_,value)=>{
      cancelDrag();state.classId=String(value.id);state.className=String(value.name);state.students=names(value.students);state.listed=[];state.drawerOpen=true;close();changed();
    });
    tile.querySelector('.sl-load-class').addEventListener('click',()=>{cancelDrag();pickingClass=true;render();});
    tile.querySelector('.sl-back').addEventListener('click',close);
    tile.querySelector('.sl-manual').addEventListener('click',()=>{state.drawerOpen=true;close();input.focus();});
    toggle.addEventListener('click',()=>{setDrawer(!state.drawerOpen);changed();});
    tile.querySelector('.sl-drawer-close').addEventListener('click',()=>{setDrawer(false);toggle.focus({preventScroll:true});changed();});
    const outside=event=>{if(state.drawerOpen&&!drag&&!event.composedPath().includes(drawer)&&!event.composedPath().includes(toggle)&&!event.composedPath().includes(intro)&&!event.target.closest('.sl-load-class')){setDrawer(false);changed();}};
    const escape=event=>{if(event.key==='Escape'&&state.drawerOpen){event.preventDefault();event.stopPropagation();setDrawer(false);toggle.focus({preventScroll:true});changed();}};
    document.addEventListener('click',outside);tile.addEventListener('keydown',escape);
    title.addEventListener('input',()=>{state.title=title.value.slice(0,80);changed()});title.addEventListener('blur',()=>{if(!title.value.trim()){state.title="Santa's List";title.value=state.title;changed()}});
    tile.querySelector('.sl-add-form').addEventListener('submit',event=>{event.preventDefault();const name=input.value.trim().slice(0,80);if(!name)return;if(state.students.length>=80){status.textContent='This list supports up to 80 names';return;}if(!state.students.includes(name))state.students.push(name);input.value='';render();changed();});
    tile.querySelector('.sl-reset').addEventListener('click',()=>{cancelDrag();state.listed=[];render();changed()});
    function syncClass(){if(!state.classId)return;const found=readClassRosters().find(roster=>String(roster.id)===state.classId);if(!found)return;cancelDrag();state.className=found.name;state.students=names(found.students);state.listed=state.listed.filter(name=>state.students.includes(name));render();changed();}
    window.addEventListener('teachertiles:classeschange',syncClass);
    for(const element of [roster,list])element.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    tile._boardGetState=()=>normalize(state);
    tile._boardSetState=value=>{cancelDrag();state=normalize(value);pickingClass=!state.classId&&!state.students.length;render();};
    const sizing=new ResizeObserver(scheduleFit);sizing.observe(paper);sizing.observe(list);sizing.observe(title);
    document.fonts?.ready.then(scheduleFit);
    document.addEventListener('fullscreenchange',scheduleFit);
    const deactivate=tile._deactivate,cleanup=tile._cleanup;
    tile._deactivate=()=>{cancelDrag();setDrawer(false);deactivate?.()};tile._cleanup=()=>{disposed=true;cancelAnimationFrame(fitFrame);sizing.disconnect();document.removeEventListener('fullscreenchange',scheduleFit);cancelDrag();document.removeEventListener('click',outside);tile.removeEventListener('keydown',escape);detach();window.removeEventListener('teachertiles:classeschange',syncClass);cleanup?.()};
    render();
  }
  function preview(tile,raw){const state=normalize(raw);tile.querySelector('.sl-class-import').hidden=true;tile.querySelector('.sl-dashboard').hidden=false;tile.querySelector('.sl-title').value=state.title;const list=tile.querySelector('.sl-names');list.replaceChildren();state.listed.forEach(name=>{const row=document.createElement('li');row.className='sl-entry';row.textContent=name;list.append(row)});tile.querySelector('.sl-paper-empty').hidden=Boolean(state.listed.length);}
  window.TeacherTilesSantasList=Object.freeze({setup,preview,normalize});
})();

;
/* One small GPU surface supplies turbulent, non-repeating flame motion. */
(()=>{'use strict';
 function softwareFlame(){
  const c=document.createElement('canvas');c.width=96;c.height=144;const g=c.getContext('2d'),pixels=g.createImageData(c.width,c.height),grid=new Float32Array(4096);
  for(let i=0;i<grid.length;i++){const v=Math.sin(i*127.1)*43758.5453;grid[i]=v-Math.floor(v)}
  const lerp=(a,b,t)=>a+(b-a)*t;
  function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y);let fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const at=(x,y)=>grid[((y&63)*64)+(x&63)];return lerp(lerp(at(ix,iy),at(ix+1,iy),fx),lerp(at(ix,iy+1),at(ix+1,iy+1),fx),fy)}
  const smooth=(a,b,v)=>{const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x)};
  return {draw(t){for(let y=0;y<144;y++)for(let x=0;x<96;x++){
   const yy=1-y/143,xx=x/95*2-1,n=noise(xx*4,yy*4-t*1.5)*.7+noise(xx*9,yy*8-t*2.3)*.3,q=(xx+(n-.5)*(.1+yy*.8))/(1-yy*.57);
   const density=Math.exp(-Math.pow(q*2.9,2))*(1-yy*.7)+(n-.48)*.66-yy*.49,heat=Math.max(0,Math.min(1,density*1.4-yy*.24)),alpha=smooth(.035,.22,density)*smooth(0,.065,yy)*(1-smooth(.85,1,yy))*.86,i=(y*96+x)*4;
   pixels.data[i]=255;pixels.data[i+1]=66+heat*181;pixels.data[i+2]=3+heat*170;pixels.data[i+3]=alpha*255;
  }g.putImageData(pixels,0,0);return c},dispose(){c.width=c.height=1}};
 }

 window.TeacherTilesFlameRenderer=()=>{
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=384;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
  if(!gl)return softwareFlame();
  const vertex='attribute vec2 a; varying vec2 uv; void main(){uv=(a+1.)*.5;gl_Position=vec4(a,0.,1.);}';
  const fragment=`precision mediump float;
   varying vec2 uv;uniform float time;
   uniform bool woodFire;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,-1.2,1.2,1.6)*p+7.3;a*=.5;}return v;}
   void main(){
    float y=uv.y,x=uv.x*2.-1.;
    if(woodFire){
     // Convect broad lobes of heat upwards, then shear the edges on a finer scale.
     float tick=time*1.45;
     float height=y*4.3-tick;
     float plume=fbm(vec2(2.7*x,height));
     float u=x+(plume-.5)*(.19+.69*y)+y*.105*sin(3.*y-1.8*time);
     float curl=fbm(vec2(7.*u+plume,1.47*height+plume));
     float streak=noise(vec2(22.*u+curl*3.,height*4.5));
     float fuel=1.18-abs(u)*(1.70+.42*y)-y*1.33;
     float heat=fuel+(plume-.50)*.57+(curl-.49)*.71+(streak-.5)*.15;
     float opacity=smoothstep(.04,.29,heat)*smoothstep(0.,.09,y)*(1.-smoothstep(.69,.96,y));
     opacity*=1.-smoothstep(.62,.96,abs(x));
     vec3 flame=mix(vec3(.98,.17,.008),vec3(1.,.57,.045),smoothstep(.04,.45,heat));
     flame=mix(flame,vec3(1.,.90,.47),smoothstep(.31,.82,heat));
     gl_FragColor=vec4(flame,opacity*.91);
     return;
    }
    vec2 flow=vec2(x*3.1,y*3.6-time*.83);
    float curl=fbm(flow+vec2(0.,time*.18));
    float fine=fbm(vec2(x*9.+curl*2.,y*7.-time*1.8));
    float drift=(curl-.5)*(.10+y*.94);
    float xx=(x+drift)/(1.-y*.57);
    float source=.56*exp(-pow((xx+.49)*8.4,2.))+.75*exp(-pow((xx+.25)*8.1,2.))+.92*exp(-pow(xx*7.1,2.))+.69*exp(-pow((xx-.26)*8.2,2.))+.51*exp(-pow((xx-.49)*9.8,2.));
    float rise=source*(1.-y*.70)+(curl-.48)*.56+(fine-.48)*.26-y*.49;
    float mask=smoothstep(.035,.22,rise)*smoothstep(0.,.065,y)*(1.-smoothstep(.85,1.,y));
    mask*=1.-smoothstep(.75,1.,abs(x));
    float heat=clamp(rise*1.4-y*.24,0.,1.);
    vec3 color=mix(vec3(1.,.26,.012),vec3(1.,.66,.065),smoothstep(.06,.40,heat));
    color=mix(color,vec3(1.,.88,.35),smoothstep(.32,.8,heat));
    color=mix(color,vec3(1.,.97,.77),smoothstep(.75,1.,heat));
    gl_FragColor=vec4(color,mask*.86);
   }`;
  function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);return null}return shader}
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);if(!vs||!fs)return softwareFlame();
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return softwareFlame();
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const location=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);const clock=gl.getUniformLocation(program,'time'),woodFire=gl.getUniformLocation(program,'woodFire');
  let lost=false,fallback=null;canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true});canvas.addEventListener('webglcontextrestored',()=>{lost=true});
  return {draw(t,wood=false){if(lost){fallback??=softwareFlame();return fallback.draw(t)}gl.viewport(0,0,384,384);gl.uniform1f(clock,t);gl.uniform1i(woodFire,wood?1:0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return canvas},dispose(){fallback?.dispose();gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}};
 };
})();

;
/* Photo motion for water and forest. Share one GPU surface and keep a 2D fallback. */
(()=>{'use strict';
 let renderer;
 window.TeacherTilesForestMotion=()=>{
  if(renderer===undefined)renderer=createRenderer();
  return renderer;
 };
 function createRenderer(){
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});if(!gl)return null;
  const sources=[['VERTEX_SHADER','attribute vec2 a;varying vec2 uv;void main(){uv=(a+1.)*.5;gl_Position=vec4(a,0.,1.);}'],['FRAGMENT_SHADER',`
   #ifdef GL_FRAGMENT_PRECISION_HIGH
   precision highp float;
   #else
   precision mediump float;
   #endif
   varying vec2 uv;
   uniform sampler2D plate;
   uniform float time;
   uniform int scene;

   // Shallow waves speed up over the sand. The image supplies both the foam
   // texture and the tint so static and animated frames share one coastline.
   float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float foam(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
   }
   vec3 coastLight(vec3 base){
    float x=uv.x,y=1.-uv.y;
    if(y<=.409||y>.70)return base;
    float wet=smoothstep(.409,.424,y)*(1.-smoothstep(.625,.694,y));
    float depth=clamp((y-.409)*5.,0.,1.);
    float swash=smoothstep(.512,.61,y)*wet;
    float incoming=time*.83+1.9*x+.84*foam(vec2(x*9.,time*.25));
    float lap=(.78*sin(incoming)+.22*sin(.632*time-2.4*x))*.011;
    float curl=foam(vec2(x*27.+time*.25,y*42.-time*.59))-.5;
    float ripple=foam(vec2(x*85.-time*.29,128.*y-time*1.27))-.5;
    float foamShift=swash*(lap+.006*curl+.002*ripple);
    vec2 sampleUV=uv+vec2(ripple*.00125,foamShift+wet*(curl*.004+ripple*.002));
    vec3 surface=texture2D(plate,sampleUV).rgb;
    float glint=smoothstep(.30,.49,ripple)*smoothstep(.0,.35,curl);
    float light=.084*curl+.096*ripple;
    return surface*(1.+wet*light)+vec3(.98,.99,1.)*glint*.38*depth*wet;
   }
   // Refract the photographed highlights in two crossing surface ripples.
   // The distortion fades into the open water well above the reef.
   vec3 reefSurface(){
    vec2 p=vec2(uv.x,1.-uv.y);
    float depth=1.-smoothstep(.025,.20,p.y);
    float swell=foam(p*vec2(13.,36.)+vec2(time*.45,-time*.28))-.5;
    float chop=foam(p*vec2(29.,67.)+vec2(-time*.73,time*.42)+swell*.6)-.5;
    vec2 offset=vec2(.009*chop+.006*swell,.014*swell+.008*chop);
    vec3 surface=texture2D(plate,uv+offset*depth).rgb;
    return surface*(1.+depth*(.15*swell+.08*chop));
   }
   void main(){
    vec3 color=texture2D(plate,uv).rgb;
    if(scene==2){
     color=reefSurface();
    }else if(scene==1){
     color=coastLight(color);
    }else{
     // Moving light through the canopy. Tree trunks and the distant moon stay still.
     float x=uv.x,y=uv.y;
     float light=foam(vec2(x*8.,y*6.)+vec2(time*.21,-time*.108))-.5;
     float g=clamp((color.g-color.r)*11.,0.,1.);
     float foliage=g*(1.-smoothstep(.64,.88,y));
     color*=1.+.38*light*foliage;
    }
    gl_FragColor=vec4(color,1.);
   }`]];
  const shaders=sources.map(([type,source])=>{const s=gl.createShader(gl[type]);gl.shaderSource(s,source);gl.compileShader(s);return s});
  if(shaders.some(s=>!gl.getShaderParameter(s,gl.COMPILE_STATUS)))return null;
  const program=gl.createProgram();shaders.forEach(s=>gl.attachShader(program,s));gl.linkProgram(program);shaders.forEach(s=>gl.deleteShader(s));if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const clock=gl.getUniformLocation(program,'time'),mode=gl.getUniformLocation(program,'scene');let image=null,lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
  return {draw(next,t,theme){
    if(lost)return null;
    if(image!==next){
      image=next;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,next);
    }
    gl.uniform1f(clock,t);
    const reef=theme==='underwater-ocean';
    gl.uniform1i(mode,reef?2:theme==='beach'?1:0);
    gl.viewport(0,0,1600,900);
    if(reef){
      gl.enable(gl.SCISSOR_TEST);
      // Leave a sampling margin below the 184px crop at fractional board sizes.
      gl.scissor(0,900-192,1600,192);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(reef)gl.disable(gl.SCISSOR_TEST);
    return canvas;
  }};
 }
})();
