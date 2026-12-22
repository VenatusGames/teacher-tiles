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
