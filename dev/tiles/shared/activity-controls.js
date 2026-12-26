(() => {
  'use strict';
  function selectors(container) {
    const toolbar=window.TeacherTilesFormattingToolbar;
    if(!toolbar||!HTMLElement.prototype.showPopover)return;
    for(const input of container.querySelectorAll('select')){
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
