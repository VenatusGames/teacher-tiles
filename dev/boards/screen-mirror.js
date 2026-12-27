// A mirror is a pair of same-origin tabs, scoped to one board. Only the
// original tab saves the board. No server channel or shared room identifier.
(() => {
  'use strict';
  const marker='#tt-screen-mirror';
  let pair=null,display=null,tools=null,monitor=0,priorTitle='',noticeTimer=0;
  let editorOwner='',editorBoard='',departing=null;
  const account=()=>window.TeacherTilesAccount?.state;
  const uid=()=>account()?.userId||window.TeacherTilesAuth?.user?.uid||'';
  const premium=()=>window.TeacherTilesGadgets?.premium()===true;
  const api=()=>window.TeacherTilesBoard;
  function notice(message,persist=false){
    clearTimeout(noticeTimer);
    let el=document.getElementById('mirror-notice');
    if(!el){
      el=document.createElement('div');el.id='mirror-notice';el.setAttribute('role','status');
      document.body.append(el);
    }
    el.textContent=message;
    if(!persist)noticeTimer=setTimeout(()=>el.remove(),5500);
  }
  function start(){
    if(!premium()||!api()||window.ClassConnectPolicy)return;
    if(pair){pair.teacher.focus();return}
    const url=new URL(location.href);
    url.hash=marker;
    const teacher=window.open(url.href,'_blank');
    if(!teacher){
      notice('Allow pop-ups for TeacherTiles, then try Screen Mirroring again.');
      return;
    }
    const state=pair={teacher,uid:uid(),id:api().activeBoardId,started:Date.now(),title:document.title};
    // A modal makes the original board inert. Also stop app-wide shortcuts
    // while retaining browser shortcuts such as closing the tab or F11.
    state.input=new AbortController();
    for(const type of ['keydown','keyup','pointerdown','pointerup','wheel','contextmenu','drop','click','dblclick']){
      window.addEventListener(type,event=>{
        event.stopImmediatePropagation();
        if(!type.startsWith('key'))event.preventDefault();
      },{capture:true,passive:false,signal:state.input.signal});
    }
    document.body.classList.add('tt-mirror-connecting');
    state.cover=window.TeacherTilesGadgets.cover();
    if(!state.cover)window.TeacherTilesGadgets.close();
    state.monitor=setInterval(()=>{
      if(pair!==state)return;
      try{
        if(teacher.closed){end(state);return}
        if(!premium()||uid()!==state.uid||api().activeBoardId!==state.id){
          end(state,'Screen Mirroring ended because board access changed.');return;
        }
        if(!state.view){
          if(Date.now()-state.started>45000){end(state,'The teacher tab did not finish opening. Please try again.');return}
          if(!state.paired||!teacher.TeacherTilesMirror?.ready(state.uid))return;
          begin(state);
        }else if(!teacher.TeacherTilesMirror?.editing)end(state);
        else state.media?.check();
      }catch(error){
        console.warn('TeacherTiles could not connect the screen display',error);
        end(state,'Screen Mirroring ended. Please reopen it from Gadgets.');
      }
    },250);
  }
  function begin(state){
    const board=api(),teacher=state.teacher;
    const initial=board.capture();
    teacher.TeacherTilesMirror.install(initial,state.id,state.cover);
    const screen=state.screen=document.createElement('dialog');
    screen.id='mirror-display';screen.setAttribute('aria-label','Student display');
    screen.addEventListener('cancel',e=>e.preventDefault());
    document.body.append(screen);screen.showModal();
    state.media=TeacherTilesMirrorMedia.connect(teacher);
    state.view=TeacherTilesMirrorDisplay.project(teacher,screen,state.media);
    state.last=initial;
    // Keep live players attached and let only the teacher run other tiles.
    withBoardChangesSuspended(()=>clearTeacherTilesBoard(state.media.retained));
    document.title='Class Display · TeacherTiles';
    document.body.classList.replace('tt-mirror-connecting','tt-mirror-displaying');
  }
  function capture(state){
    try{
      if(state.teacher.TeacherTilesMirror?.editing&&state.teacher.TeacherTilesMirror.owner===state.uid&&
         state.teacher.TeacherTilesBoard.activeBoardId===state.id){
        state.last=structuredClone(state.teacher.TeacherTilesBoard.capture());
      }
    }catch{} // A closed tab may already have lost its JS context.
    return state.last;
  }
  function end(state,message='',leaving=false,final){
    if(!state||state!==pair)return;
    clearInterval(state.monitor);state.input.abort();
    if(state.view){
      if(final)state.last=structuredClone(final);
      else capture(state);
    }
    // Closing the teacher tab during preparation must not uncover the board.
    let cover=null;
    if(state.view&&!leaving){
      try{cover=state.teacher.TeacherTilesGadgets.cover()}catch{}
    }
    pair=null;
    document.body.classList.remove('tt-mirror-displaying','tt-mirror-connecting');
    document.title=state.title;
    state.view?.close();
    let returnMemos;
    try{returnMemos=state.media?.close(leaving)}catch(error){
      document.body.classList.remove('tt-mirror-media');
      console.warn('Could not finish the media handoff',error);
    }
    if(state.screen){state.screen.close();state.screen.remove()}
    if(state.view&&uid()===state.uid&&api().activeBoardId===state.id){
      // A normal close returns the latest edit, even if its debounced change
      // event hasn't run yet. On pagehide preserve it for the usual backup.
      if(leaving)departing={uid:state.uid,id:state.id,last:state.last,liveMedia:state.media?.retained};
      else{
        api().load(state.last,{liveMedia:state.media?.retained});
        returnMemos?.(workspace);
        if((cover?.active==='curtain'&&!cover.revealed)||(cover?.active==='shade'&&cover.shade>0)){
          window.TeacherTilesGadgets.restoreCover(cover);
        }
        api().markChanged('mirror-end');
      }
    }
    try{
      if(!state.teacher.closed){
        if(leaving)state.teacher.TeacherTilesMirror?.detach();
        else if(!final&&state.teacher.TeacherTilesMirror?.editing)state.teacher.close();
      }
    }catch{}
    if(message)notice(message);
  }
  function ready(owner){
    if(!display||document.readyState!=='complete'||!api()||!account()?.ready)return false;
    if(uid()!==owner||!premium()||window.ClassConnectPolicy)throw Error('Board access differs in teacher tab');
    return !document.documentElement.classList.contains('sandbox-access-locked');
  }
  function install(snapshot,id,cover){
    if(!display||tools||!premium())throw Error('Teacher tab not available');
    document.body.classList.remove('boards-screen-open','tt-mirror-waiting');
    document.getElementById('mirror-notice')?.remove();
    document.getElementById('boards-view').hidden=true;
    editorOwner=uid();editorBoard=id;
    api().setActiveBoardId(id);
    const result=api().load(structuredClone(snapshot));
    if(result?.locked||result?.removedObjectIds?.length)throw Error('Board could not be restored in teacher tab');
    priorTitle=document.title;
    document.title='Teacher Controls · TeacherTiles';
    document.body.classList.add('tt-mirror-editing');
    tools=document.createElement('div');
    tools.id='mirror-controls';tools.setAttribute('role','group');tools.setAttribute('aria-label','Screen Mirroring');
    tools.innerHTML='<strong>Live</strong><button type="button" aria-pressed="false">Pause Display</button><button type="button">Stop Mirroring</button>';
    document.body.append(tools);
    const [pause,stop]=tools.querySelectorAll('button');
    const audience=document.createElement('button');
    audience.type='button';audience.className='ttg-audience';audience.hidden=true;
    pause.before(audience);
    pause.onclick=()=>{
      const hold=!tools.classList.contains('is-paused');
      display.TeacherTilesMirror.pause(window,hold);
      tools.classList.toggle('is-paused',hold);
      tools.firstChild.textContent=hold?'Paused':'Live';
      pause.textContent=hold?'Resume Display':'Pause Display';
      pause.setAttribute('aria-pressed',String(hold));
    };
    stop.onclick=stopEditing;
    document.getElementById('gadgets-toggle').click();
    window.TeacherTilesGadgets.restoreCover(cover);
  }
  function currentBoard(){
    return tools&&uid()===editorOwner&&api().activeBoardId===editorBoard?api().capture():null;
  }
  function stopEditing(){
    if(!display)return;
    try{display.TeacherTilesMirror.finish(window,currentBoard())}
    finally{window.close()}
  }
  function detach(){
    if(!display)return;
    document.body.classList.remove('tt-mirror-waiting');
    document.getElementById('mirror-notice')?.remove();
    let boards;
    try{
      if(tools&&uid()===editorOwner&&display.TeacherTilesMirror?.owner===editorOwner){
        boards=display.TeacherTilesCloudBoards?.boards;
      }
    }catch{} // The browser may have disposed of the display already.
    display=null;clearInterval(monitor);
    if(tools){
      tools.remove();tools=null;
      document.body.classList.remove('tt-mirror-editing');
      document.title=priorTitle;
      window.TeacherTilesGadgets.close();
      notice('Screen Mirroring ended. You’re editing your board here.');
    }
    window.dispatchEvent(new CustomEvent('teachertiles:displayclosed',{detail:{boards}}));
  }
  window.TeacherTilesMirror={
    get editing(){return !!display},
    get owner(){return uid()},
    get displaying(){return !!pair},
    toggle(){if(display)stopEditing();else start()},
    accept(teacher){
      if(!pair||pair.paired||teacher!==pair.teacher||!premium())return false;
      pair.paired=true;return true;
    },
    ready,install,detach,
    pause(teacher,hold){if(pair?.teacher===teacher)pair.view?.pause(hold)},
    finish(teacher,final){if(pair?.teacher===teacher)end(pair,'',false,final)},
    snapshot(){return pair?.view?capture(pair):departing?.last||null},
    changed(teacher,reason){
      if(pair?.teacher!==teacher||!pair.view)return;
      // The display's debounced autosave will pull a fresh editor snapshot.
      api().markChanged(reason);
    }
  };
  if(location.hash===marker&&window.opener){
    try{
      if(window.opener.TeacherTilesMirror?.accept(window))display=window.opener;
    }catch{}
    history.replaceState(history.state,'',location.pathname+location.search);
  }
  if(display){
    // Skip a second splash and its sound while the normal account and plan
    // checks finish. Do not let a blank startup board accept edits.
    document.getElementById('teachertiles-intro')?.remove();
    document.body.classList.add('tt-mirror-waiting');
    notice('Connecting to your board…',true);
    monitor=setInterval(()=>{
      try{
        if(!display||display.closed||!display.TeacherTilesMirror?.displaying){detach();return}
        if(tools&&(!premium()||uid()!==editorOwner||api().activeBoardId!==editorBoard))stopEditing();
      }catch{detach()}
    },500);
    window.addEventListener('teachertiles:boardchange',event=>{
      if(tools&&display&&!display.closed)display.TeacherTilesMirror.changed(window,event.detail?.reason||'mirror');
    });
  }
  window.addEventListener('pageshow',()=>{
    // A tab restored from the back/forward cache must be a standalone board.
    const state=departing;departing=null;
    if(state&&uid()===state.uid&&api().activeBoardId===state.id)api().load(state.last,{liveMedia:state.liveMedia});
  });
  window.addEventListener('pagehide',()=>{
    if(pair)end(pair,'',true);
    if(display){
      if(!display.closed)try{display.TeacherTilesMirror.finish(window,currentBoard())}catch{}
      clearInterval(monitor);display=null;
    }
  });
})();
