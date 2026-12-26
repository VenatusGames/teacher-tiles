(() => {
  'use strict';
  // Use the Visual Timer shelf for fixed sets of activity choices. Keep the
  // select as the state binding so each activity has only one change handler.
  function shelf(input,kind,preview) {
    if(input.hidden)return;
    const label=input.getAttribute('aria-label');
    const key=input.name||input.dataset.choice;
    const bar=input.parentElement;
    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='board-tool-button activity-picker';
    trigger.dataset.picker=key;
    trigger.setAttribute('aria-expanded','false');
    const current=input.selectedOptions[0];
    trigger.title=label;
    trigger.setAttribute('aria-label',label+': '+current.text);
    if(preview)trigger.innerHTML=preview(input.selectedIndex);
    const name=document.createElement('span');
    name.textContent=current.text;
    trigger.append(name);
    input.hidden=true;
    input.after(trigger);
    const drawer=document.createElement('div');
    drawer.className='timer-shape-shelf activity-shelf';
    drawer.dataset.kind=kind;
    drawer.setAttribute('role','group');
    drawer.setAttribute('aria-label',label);
    drawer.popover='auto';
    trigger.popoverTargetElement=drawer;
    trigger.after(drawer);
    drawer.onpointerdown=e=>e.stopPropagation();
    drawer.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    let frame;
    function position(){
      if(!drawer.matches(':popover-open'))return;
      const r=trigger.getBoundingClientRect(),w=drawer.offsetWidth,h=drawer.offsetHeight;
      const top=r.top-h-8;
      drawer.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';
      drawer.style.top=Math.max(8,Math.min(innerHeight-h-8,top<8&&r.bottom+h+8<innerHeight?r.bottom+8:top))+'px';
      frame=requestAnimationFrame(position);
    }
    drawer.addEventListener('beforetoggle',e=>{
      const open=e.newState==='open';
      trigger.setAttribute('aria-expanded',String(open));
      cancelAnimationFrame(frame);
      if(!open)return;
      drawer.replaceChildren(...Array.from(input.options,(option,i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.setAttribute('aria-pressed',String(option.selected));
        if(preview)b.innerHTML=preview(i);
        const text=document.createElement('span');
        text.textContent=option.text;b.append(text);
        b.onclick=()=>{
          drawer.hidePopover();
          input.selectedIndex=i;
          input.dispatchEvent(new Event('change',{bubbles:true}));
          bar.querySelector('[data-picker="'+key+'"]')?.focus({preventScroll:true});
        };
        return b;
      }));
      frame=requestAnimationFrame(()=>{
        position();
        drawer.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        const active=drawer.querySelector('[aria-pressed=true]');
        if(active)drawer.scrollTop=active.offsetTop-(drawer.clientHeight-active.offsetHeight)/2;
      });
    });
  }

  function selectors(container,preview) {
    const toolbar=window.TeacherTilesFormattingToolbar;
    if(!HTMLElement.prototype.showPopover)return;
    for(const input of container.querySelectorAll('select')){
      const type=input.closest('.module')?.dataset.type;
      if(['rekenrek','solids','magneticletters','phonicsboard','wordfamilies','handwritingmodel','solarsystem','globe','balloon'].includes(type)){
        shelf(input,type,preview);continue;
      }
      if(!toolbar)continue;
      if(input._formatControl){input._formatControl.sync();continue}
      toolbar.selectMenu(input,{kind:'activity'});
      const trigger=input.nextElementSibling;
      trigger.classList.add('board-tool-button');
      const menu=trigger.nextElementSibling;
      menu.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
      menu.addEventListener('toggle',()=>{
        if(menu.matches(':popover-open'))menu.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});
      });
      // A change can rebuild the complete control row.
      input.addEventListener('change',()=>{
        const label=input.getAttribute('aria-label');
        const tile=input.closest('.module');
        if(menu.contains(document.activeElement))queueMicrotask(()=>{
          const current=[...tile.querySelectorAll('select')].find(el=>el.getAttribute('aria-label')===label);
          current?.nextElementSibling?.focus({preventScroll:true});
        });
      });
    }
  }

  function setup(tile) {
    const stage=tile.querySelector('.board-tool-stage');
    if(!stage)return;
    stage.addEventListener('wheel',e=>{
      if(e.ctrlKey)return;
      // The editor has one scrolling list alongside a fixed picture palette.
      const editor=e.target.closest('.wid-editor');
      if(editor){
        const rows=editor.querySelector('.wid-rows');
        e.stopPropagation();
        if(rows&&!rows.contains(e.target)&&rows.scrollHeight>rows.clientHeight){
          e.preventDefault();
          rows.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rows.clientHeight:1);
        }
        return;
      }
      for(let el=e.target;el&&el!==stage;el=el.parentElement){
        if(el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)continue;
        const css=getComputedStyle(el);
        if(el.scrollHeight>el.clientHeight+1&&/auto|scroll/.test(css.overflowY)){
          e.stopPropagation();return;
        }
        if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(css.overflowX)){
          e.stopPropagation();
          if(!e.deltaX){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)}
          return;
        }
      }
    },{passive:false});
  }

  function setting(tile,title,read,change) {
    window.TeacherTilesSettings?.ensure(tile);
    const panel=tile.querySelector('.tile-settings-panel');
    if(!panel)return ()=>{};
    const row=document.createElement('div');
    row.className='tile-settings-switch-row';
    const label=document.createElement('span'),toggle=document.createElement('button');
    label.textContent=title;
    toggle.type='button';toggle.className='tile-settings-switch';
    toggle.setAttribute('aria-label',title);toggle.setAttribute('role','switch');
    toggle.append(document.createElement('i'));row.append(label,toggle);panel.append(row);
    const sync=()=>toggle.setAttribute('aria-checked',String(read()));
    toggle.onclick=()=>{change(!read());sync()};
    sync();return sync;
  }
  window.TeacherTilesActivities={selectors,setting,setup};
})();
