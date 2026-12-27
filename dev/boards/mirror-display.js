// A read-only projection, not another board runtime. Keep the teacher's menus,
// class picker, and private PBIS console out of the display DOM entirely.
(() => {
  'use strict';
  const surfaces='#workspace,#gadgets-stage,.tile-effect-stage';
  const omit=[
    'script','template','audio','object','embed','link','base','meta','dialog','[role="dialog"]',
    '#gadgets-toolbar','.ttg-mirror-guide','.pbisconsole-module','[data-type="pbisconsole"]','.class-roster-picker',
    '.tile-class-loader','.pbis-footer-actions','.pbis-change-class','.module-pbis-badge',
    '.customization-bar','.module-delete','.module-fullscreen','.module-pin','.module-drag-handle',
    '.module-position-drawer','.tile-settings-wrap','.tile-appearance-toggle','.tile-skins-toggle',
    '.module-tab-add','.resize-handle','.snap-guide','.selection-marquee','.tile-settings-panel',
    '.board-tool-actions','.wid-editor','.class-roster-intro','.pbis-class-footer','.classmeter-hover-tools',
    '.module-pin-action','.module-lock-action','.timer-controls','.timer-customization','[popover]',
    '.tile-settings-floating','.appearance-panel','[role="menu"]','input[type="file"]','input[type="password"]'
  ].join(',');
  const editorClasses=['is-selected','is-pointer-over','has-keyboard-focus','is-tile-options-hotzone',
    'is-delete-hotzone','is-tab-options-hotzone','is-appearance-open','has-tile-settings-open',
    'is-dragging','is-over-trash','is-resizing','module-text-edit-active'];
  function project(source,screen,players){
    const from=source.document,frame=document.createElement('iframe');
    frame.title='Class display';
    frame.inert=true;
    frame.setAttribute('sandbox','allow-same-origin');
    screen.append(frame);
    const doc=frame.contentDocument;
    for(const link of from.querySelectorAll('head link[rel="stylesheet"],head style')){
      doc.head.append(doc.importNode(link,true));
    }
    const style=doc.createElement('style');
    style.textContent='html,body{width:100%;height:100%;overflow:hidden}body,body *{pointer-events:none!important;caret-color:transparent!important;cursor:none!important}'+
      'html,body,#workspace{background:transparent!important}body::before,body::after{display:none!important}'+
      'html.tt-mirror-initial{background:#101722!important}html.tt-mirror-initial body{opacity:0!important}'+
      'html.tt-mirror-initial #gadgets-stage *{transition:none!important;animation:none!important}'+
      '#gadgets-stage[data-active=shade] .ttg-shade{animation:none!important}';
    doc.head.append(style);
    let copies,media,observer,animation=0,lastPaint=0,holding=false;
    const watch={subtree:true,childList:true,characterData:true,attributes:true};
    const listeners=new AbortController(),options={signal:listeners.signal,capture:true};
    function size(){
      const w=holding?Number(frame.width):source.innerWidth;
      const h=holding?Number(frame.height):source.innerHeight;
      if(!w||!h)return;
      players.size(w,h);
      if(frame.width!==String(w))frame.width=w;
      if(frame.height!==String(h))frame.height=h;
      frame.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/w,innerHeight/h)+')';
    }
    function updateValue(node){
      const copy=copies.get(node);
      if(!copy)return;
      if(node.matches('input,textarea,select')){
        copy.value=node.value;
        if('checked' in node)copy.checked=node.checked;
      }
    }
    function paintAttribute(node,copy,key){
      if(/^on/i.test(key)||key==='autofocus'||key==='srcdoc'||key==='contenteditable')return;
      if(node.localName==='iframe')return;
      if(node.localName==='video'&&key!=='style'&&key!=='class'&&key!=='id')return;
      if(node.hasAttribute(key))copy.setAttribute(key,node.getAttribute(key));
      else copy.removeAttribute(key);
      if(key==='hidden'&&node.matches('canvas,video')){
        if(node.hidden)media.delete(node);else media.set(node,copy);
      }
      if(key==='class'&&node.matches('.module,.module-text-edit-active')){
        copy.classList.remove(...editorClasses);
      }
    }
    function copyNode(node){
      if(node.nodeType===3){
        const text=doc.createTextNode(node.data);copies.set(node,text);return text;
      }
      if(node.nodeType!==1||node.matches(omit))return null;
      // Live frame tiles stay underneath this transparent layer. Never import
      // arbitrary frame markup or relax this projection's sandbox.
      if(node.localName==='iframe'||TeacherTilesMirrorMedia.frameTile(node))return null;
      const copy=node.localName==='video'?doc.createElement('canvas'):doc.importNode(node,false);
      copies.set(node,copy);
      for(const key of copy.getAttributeNames()){
        if(/^on/i.test(key)||key==='autofocus'||key==='contenteditable')copy.removeAttribute(key);
      }
      if(node.localName==='video')for(const key of ['class','style','id'])paintAttribute(node,copy,key);
      if(node.matches('.module,.module-text-edit-active'))copy.classList.remove(...editorClasses);
      if(node.matches('canvas,video')){if(!node.hidden)media.set(node,copy)}
      else for(const child of node.childNodes){
        const next=copyNode(child);if(next)copy.append(next);
      }
      updateValue(node);
      return copy;
    }
    function drop(node){
      copies.get(node)?.remove();
      copies.delete(node);
      media.delete(node);
      if(node.nodeType===1)for(const child of node.childNodes)drop(child);
    }
    const held=new WeakMap();
    function changeChildren(change){
      const node=change.target,root=node===from.body;
      const parent=root?doc.body:copies.get(node);
      if(!parent||node.localName==='iframe')return;
      // Some tiles replace the whole public surface while their editor is open.
      // Hold its previous contents until the draft is committed or cancelled.
      if(!root&&node.classList?.contains('wid-surface')){
        if(node.querySelector('.wid-editor')){
          if(!held.has(node))held.set(node,Array.from(change.removedNodes));
          return;
        }
        if(held.has(node)){
          for(const old of held.get(node))drop(old);
          held.delete(node);
        }
      }
      for(const old of change.removedNodes){
        if(holding&&root&&old.id!=='gadgets-stage')continue;
        if(copies.has(old))drop(old);
      }
      for(const child of change.addedNodes){
        if(holding&&root&&child.id!=='gadgets-stage')continue;
        if(child.parentNode!==node||copies.has(child)||(root&&!child.matches?.(surfaces)))continue;
        const copy=copyNode(child);
        if(!copy)continue;
        let after=child.nextSibling;
        while(after&&copies.get(after)?.parentNode!==parent)after=after.nextSibling;
        parent.insertBefore(copy,after?copies.get(after):null);
      }
    }
    function theme(){
      players.theme();
      doc.documentElement.style.cssText=from.documentElement.style.cssText;
      doc.body.className=[...from.body.classList].filter(c=>c==='dark'||c.startsWith('theme-')||c==='ttg-active').join(' ');
      doc.body.style.cssText=from.body.style.cssText;
      doc.body.dataset.theme=from.body.dataset.theme||'light';
    }
    function draw(t){
      if(!observer)return;
      animation=0;
      if(!document.hidden&&t-lastPaint>32){
        lastPaint=t;
        for(const [node,canvas] of media){
          if(!node.isConnected||!canvas.isConnected){media.delete(node);continue}
          const bounds=node.getBoundingClientRect();
          if(!bounds.width||!bounds.height||bounds.right<=0||bounds.bottom<=0||
             bounds.left>=source.innerWidth||bounds.top>=source.innerHeight)continue;
          const w=node.videoWidth??node.width,h=node.videoHeight??node.height;
          if(!w||!h)continue;
          if(canvas.width!==w)canvas.width=w;
          if(canvas.height!==h)canvas.height=h;
          const ctx=canvas.getContext('2d');
          try{ctx.globalCompositeOperation='copy';ctx.drawImage(node,0,0,w,h)}catch{}
        }
      }
      if(media.size)animation=requestAnimationFrame(draw);
    }
    function observe(){
      copies=new WeakMap();media=new Map();
      doc.documentElement.classList.add('tt-mirror-initial');
      theme();doc.body.replaceChildren();
      // Observe only public roots. A change in an editor dialog should never
      // trigger another copy of the board or end up in a student window.
      observer=new MutationObserver(changes=>{
        for(const change of changes){
          const node=change.target;
          if(change.type==='childList'){
            changeChildren(change);
            if(node===from.body)for(const n of change.addedNodes){
              if(copies.has(n)&&(!holding||n.id==='gadgets-stage'))observer.observe(n,watch);
            }
          }else if(node===from.body||node===from.documentElement)theme();
          else{
            const copy=copies.get(node);
            if(!copy)continue;
            if(change.type==='characterData')copy.data=node.data;
            else if(node.matches(omit))drop(node);
            else paintAttribute(node,copy,change.attributeName);
          }
        }
        if(!animation&&media.size)animation=requestAnimationFrame(draw);
      });
      size();
      observer.observe(from.body,{attributes:true,childList:true});
      observer.observe(from.documentElement,{attributes:true,attributeFilter:['style']});
      for(const root of from.body.children){
        if(!root.matches(surfaces))continue;
        const copy=copyNode(root);
        if(copy){doc.body.append(copy);observer.observe(root,watch)}
      }
      // A cover restored during pairing or Resume must never animate from
      // an uncovered frame and briefly expose material behind it.
      function revealProjection(){
        void doc.body.offsetHeight;
        doc.documentElement.classList.remove('tt-mirror-initial');
      }
      const sheet=doc.head.querySelector('link[href*="boards/gadgets.css"]');
      if(sheet&&!sheet.sheet){
        sheet.addEventListener('load',revealProjection,{once:true,signal:listeners.signal});
      }else revealProjection();
      for(const el of from.querySelectorAll('#workspace *')){
        if(el.scrollTop||el.scrollLeft)scroll(el);
      }
      if(media.size)animation=requestAnimationFrame(draw);
    }
    function scroll(node){
      const copy=copies.get(node);
      if(copy){copy.scrollTop=node.scrollTop;copy.scrollLeft=node.scrollLeft}
    }
    function disconnect(){
      observer?.disconnect();observer=null;
      cancelAnimationFrame(animation);animation=0;
    }
    for(const event of ['input','change'])from.addEventListener(event,e=>{
      if(!holding&&e.target.nodeType===1)updateValue(e.target);
    },options);
    from.addEventListener('scroll',e=>{if(!holding)scroll(e.target)},options);
    source.addEventListener('resize',()=>{if(!holding)size()},options);
    window.addEventListener('resize',size,options);
    // A tab returning to view may have deferred the entire closing transition.
    // Settle the drapes before its first paint. A visible display closes normally.
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)return;
      const closed=doc.querySelector('#gadgets-stage[data-active=curtain] .ttg-effect:not(.ttg-reveal)');
      for(const animation of closed?.getAnimations({subtree:true})||[])animation.finish();
    },options);
    observe();
    return {
      pause(hold){
        holding=hold;
        players.pause(hold);
        if(hold){
          // Pause edits, but always let the teacher cover the class display.
          observer.disconnect();
          observer.observe(from.body,{childList:true});
          const stage=from.getElementById('gadgets-stage');
          if(stage)observer.observe(stage,watch);
          for(const node of media.keys())if(!stage?.contains(node))media.delete(node);
          for(const a of doc.getAnimations())if(!a.effect?.target?.closest?.('#gadgets-stage'))a.pause();
        }else{
          disconnect();
          observe();
        }
      },
      close(){disconnect();listeners.abort();frame.remove()}
    };
  }
  window.TeacherTilesMirrorDisplay={project};
})();
