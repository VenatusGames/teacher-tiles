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
      const rosterCount=Math.max(1,roster.children.length);
      const rosterColumns=Math.max(1,Math.min(Math.ceil(rosterCount/12),Math.floor(roster.clientWidth/45)));
      roster.style.setProperty('--sl-roster-columns',rosterColumns);
      roster.style.setProperty('--sl-roster-rows',Math.ceil(rosterCount/rosterColumns));
      const rosterRows=Math.ceil(rosterCount/rosterColumns);
      measure.font='650 100px '+getComputedStyle(roster).fontFamily;
      const rosterLongest=Math.max(3,...[...roster.children].map(chip=>measure.measureText(chip.textContent).width/100));
      const rosterCell=(roster.clientWidth-(rosterColumns-1)*2)/rosterColumns-8;
      let rosterFont=Math.max(4,Math.min(17,rosterCell/rosterLongest,((roster.clientHeight-(rosterRows-1)*2)/rosterRows-4)/1.2));
      roster.style.setProperty('--sl-roster-font',rosterFont+'px');
      while(roster.scrollHeight>roster.clientHeight+1&&rosterFont>4){rosterFont=Math.max(4,rosterFont-.5);roster.style.setProperty('--sl-roster-font',rosterFont+'px');}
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
