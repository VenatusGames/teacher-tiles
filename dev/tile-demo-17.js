(() => {
  'use strict';
  const fonts={inter:'Inter,system-ui,sans-serif',system:'system-ui,-apple-system,"Segoe UI",sans-serif',arial:'Arial,Helvetica,sans-serif',verdana:'Verdana,Geneva,sans-serif',georgia:'Georgia,"Times New Roman",serif'};
  const roots='#settings-modal,#profile-modal,#context-menu,#boards-view,#boards-panel,#boards-modal,#asset-shelf,#shop-modal,#shop-shelf,#shop-panel,#shop-coin-menu,#board-frame-menu,.workspace-control,.theme-picker,.sticker-picker,.cursor-picker,.board-template-dialog,.template-library,.board-access-dialog,.board-template-report-dialog,.profile-patch-dialog,.profile-tool-panel,.board-menu,dialog,[role="dialog"]';
  const exclude='.settings-nav,.module,.board-mini-object,.board-preview,.board-card__preview,svg,script,style,.icon,[class*="__icon"],.help-section__heading>span,.settings-nav__icon,.settings-card__glyph,.help-mouse-icon';
  const pending=new Set();let frame=0,currentFont='inter',currentSize=100;
  function scan(){
    frame=0;document.body.removeAttribute('data-site-typography');
    if(currentFont==='inter'&&currentSize===100){pending.clear();return;}
    const targets=[];
    for(const root of pending){if(!root.isConnected||root.closest('[hidden]'))continue;for(const el of [root,...root.querySelectorAll('*')]){
      if(!(el instanceof HTMLElement)||el.closest(exclude))continue;
      if(!el.matches('input,select,textarea,button')&&![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
      targets.push([el,parseFloat(getComputedStyle(el).fontSize)||14]);
    }}
    for(const [el,size]of targets){el.style.setProperty('--site-base-font-size',size+'px');el.dataset.siteText='';}
    pending.clear();document.body.dataset.siteTypography='true';
  }
  const queue=root=>{if(currentFont==='inter'&&currentSize===100)return;pending.add(root);if(!frame)frame=requestAnimationFrame(scan)};
  const observer=new MutationObserver(records=>{for(const r of records){const target=r.target instanceof Element?r.target:r.target.parentElement;if(!target||target.closest(exclude))continue;const root=target.closest(roots);if(root&&(r.addedNodes.length||r.type==='characterData'||r.type==='attributes'))queue(root);for(const node of r.addedNodes)if(node instanceof Element&&node.matches(roots))queue(node)}});

  window.TeacherTilesSiteAppearance={apply(prefs){
    currentFont=fonts[prefs.siteFont]?prefs.siteFont:'inter';currentSize=Math.max(100,Math.min(150,Number(prefs.siteFontSize)||100));
    document.body.style.setProperty('--site-font-family',fonts[currentFont]);document.body.style.setProperty('--site-font-scale',currentSize/100);
    document.body.classList.toggle('site-square-corners',!!prefs.squareCorners);
    // Default typography has no custom sizes to maintain. Avoid visiting
    // every text and visibility mutation across the board and its tools.
    observer.disconnect();
    if(currentFont==='inter'&&currentSize===100){
      cancelAnimationFrame(frame);
      frame=0;
      pending.clear();
      document.body.removeAttribute('data-site-typography');
    }else{
      observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-hidden','open']});
      document.querySelectorAll(roots).forEach(queue);
    }
  }};
})();

;
(() => {
  'use strict';
  const fields={'teacherTilesEffectFavorites':'tileEffects','teachertiles.sticker-favorites.v1':'stickers','teacherTilesCursorFavorites':'cursors','teacherTilesThemeFavorites':'themes','teacherTiles.tileFavorites.v1':'tiles','teacherTiles.categoryPins.v1':'categories','teachertiles.sticker-usage.v1':'usage'};
  const prefix='teachertiles.collections.v1.';
  const parse=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  const guest=Object.fromEntries(Object.keys(fields).map(k=>[k,parse(prefix+'migrated',false)?parse(cacheGuest(),{})[k]??(fields[k]==='usage'?{}:[]):parse(k,fields[k]==='usage'?{}:[])]));
  function cacheGuest(){return prefix+'guest'}
  let state=null,scope='',sdk,db,timer,lastRead=0,loading=false;
  const cache=uid=>prefix+(uid||'guest');
  function publish(){
    for(const [key,field] of Object.entries(fields)){
      const value=scope?(field==='usage'?state.data[field]||{}:Object.keys(state.data[field]||{}).filter(k=>state.data[field][k]===true)):guest[key];
      save(key,value);
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:JSON.stringify(value)}));
    }
    window.dispatchEvent(new Event('teachertiles:collectionpreferences'));
  }
  function apply(data,ops){
    for(const [field,values] of Object.entries(ops||{})){
      data[field]??={};for(const [key,value] of Object.entries(values))data[field][key]=field==='usage'?Math.min(Number.MAX_SAFE_INTEGER,(Number(data[field][key])||0)+value):value;
    }
  }
  function seed(data,values){
    for(const [field,items] of Object.entries(values||{})){
      data[field]??={};for(const [key,value] of Object.entries(items)){
        if(field==='usage')data[field][key]=Math.max(Number(data[field][key])||0,value);
        else if(!(key in data[field]))data[field][key]=value;
      }
    }
  }
  const persist=()=>{if(scope)save(cache(scope),state)};
  function schedule(){if(scope&&!timer)timer=setTimeout(()=>{timer=null;void flush()},30000)}
  function write(key,text){
    const field=fields[key];if(!field)return;
    const value=JSON.parse(text),old=parse(key,field==='usage'?{}:[]);save(key,value);
    if(!scope){guest[key]=value;save(cache(''),guest);return;}
    const ops={};if(field==='usage'){
      for(const [id,count] of Object.entries(value))if(Number.isSafeInteger(count)&&count>(old[id]||0))ops[id]=count-(old[id]||0);
    }else{
      const next=new Set(value);for(const id of new Set([...old,...value]))if(next.has(id)!==old.includes(id))ops[id]=next.has(id);
    }
    state.pending[field]??={};for(const [id,v] of Object.entries(ops))state.pending[field][id]=field==='usage'?(state.pending[field][id]||0)+v:v;
    apply(state.data,{[field]:ops});persist();schedule();
  }
  async function flush(){
    if(!scope||loading||state.saving)return;
    const active=state,uid=scope;active.saving=true;
    try{
      if(!active.batch){
        if(!active.seed&&!Object.values(active.pending).some(v=>Object.keys(v).length))return;
        active.batch={id:crypto.randomUUID(),ops:active.pending,seed:active.seed||{}};active.pending={};delete active.seed;save(cache(uid),active);
      }
      const batch=active.batch,ref=sdk.doc(db,'users',uid,'private','collectionPreferences');
      const data=await sdk.runTransaction(db,async tx=>{
        const snapshot=await tx.get(ref),remote=snapshot.exists()?snapshot.data():{};
        const seen=remote.batches||[];
        if(!seen.includes(batch.id)){seed(remote,batch.seed);apply(remote,batch.ops);remote.batches=[...seen,batch.id].slice(-128);tx.set(ref,remote);}
        return remote;
      });
      active.batch=null;active.data=data;apply(active.data,active.pending);save(cache(uid),active);
      if(scope===uid&&state===active){publish();lastRead=Date.now();}
    }catch(error){console.warn('Collection preferences will retry syncing.',error);}
    finally{active.saving=false;save(cache(uid),active);if(state===active&&(active.batch||Object.values(active.pending).some(v=>Object.keys(v).length)))schedule();}
  }
  async function refresh(){
    if(!scope||loading||state.saving)return;
    loading=true;const active=state,uid=scope;
    try{
      const snapshot=await sdk.getDoc(sdk.doc(db,'users',uid,'private','collectionPreferences'));
      if(state!==active||scope!==uid)return;
      active.data=snapshot.exists()?snapshot.data():{};
      if(active.batch&&!active.data.batches?.includes(active.batch.id)){seed(active.data,active.batch.seed);apply(active.data,active.batch.ops);}
      seed(active.data,active.seed);
      apply(active.data,active.pending);persist();publish();lastRead=Date.now();
    }catch(error){console.warn('Collection preferences are using the saved local copy.',error);}
    finally{if(state===active){loading=false;schedule();}}
  }
  function setUser(uid,firestore,database){
    if(uid===scope&&state)return;
    clearTimeout(timer);timer=null;sdk=firestore;db=database;scope=uid||'';loading=false;lastRead=0;
    state=scope?parse(cache(scope),{data:{},pending:{},batch:null}):null;
    if(state){state.saving=false;
      // Import old browser-only choices once, into the first signed-in account.
      if(!parse(prefix+'migrated',false)){
        state.seed={};
        for(const [key,field] of Object.entries(fields)){
          const value=guest[key];state.seed[field]=field==='usage'?{...value}:Object.fromEntries(value.map(id=>[id,true]));
        }
        seed(state.data,state.seed);save(prefix+'migrated',true);persist();
      }
    }
    publish();if(scope)void refresh();
  }
  window.TeacherTilesCollectionPreferences={write,setUser,flush};
  window.addEventListener('online',()=>{void refresh();void flush()});
  window.addEventListener('focus',()=>{if(Date.now()-lastRead>300000)void refresh()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush()});
})();

;
(() => {
  'use strict';
  const configs={
    tenframes:{visual:'.tenframes-board',bottom:['.tenframes-controls']},
    timestables:{visual:'.times-grid',top:['.times-summary'],actions:['.times-hide','.times-reveal']},
    shapes:{visual:'.shapes-main',top:['.shapes-picker']},
    patternmaker:{visual:'.pattern-maker-board',top:['.pattern-maker-controls'],bottom:['.pattern-maker-palette','.pattern-maker-footer']},
    numberline:{visual:'.numberline-stage',bottom:['.numberline-controls']},
    hundredschart:{visual:'.hundreds-grid',bottom:['.hundreds-controls']},
    grapher:{visual:'.grapher-stage',bottom:['.grapher-equation-row','.grapher-point-row','.grapher-range-row']}
  };
  function setup(m){
    const config=configs[m.dataset.type];if(!config||m._mathControlsBound)return;
    m._mathControlsBound=true;m.classList.add('math-modern-tile');m.tabIndex=0;
    const visual=m.querySelector(config.visual);visual.classList.add('math-tile-visual');
    function group(selectors,before){
      const elements=selectors.map(selector=>m.querySelector(selector)).filter(Boolean);if(!elements.length)return;
      const row=document.createElement('div'),clip=document.createElement('div'),content=document.createElement('div');
      row.className='math-hover-group';clip.className='math-hover-clip';content.className='math-hover-content';
      m.insertBefore(row,before);row.append(clip);clip.append(content);content.append(...elements);
    }
    if(config.top)group(config.top,visual);
    if(config.bottom)group(config.bottom,visual.nextSibling);
    if(config.actions){
      const actions=document.createElement('div');actions.className='math-action-row';m.insertBefore(actions,visual.nextSibling);
      config.actions.forEach(selector=>actions.append(m.querySelector(selector)));group(['.math-action-row'],actions);
    }
    if(m.dataset.type==='grapher')m.querySelector('.grapher-point-row').append(m.querySelector('.grapher-clear-points'));
    m.querySelectorAll('.math-hover-group .primary').forEach(button=>{button.classList.remove('primary');button.classList.add('math-primary')});
    bindHover(m);
  }
  function bindHover(m,openClass='is-math-controls-open'){
    m.tabIndex=0;
    let hovered=false,dragging=false,keyboard=false;
    const controller=new AbortController(),options={signal:controller.signal};
    const refresh=()=>{
      const focus=document.activeElement,inside=m.contains(focus);
      const editing=inside&&focus.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]');
      m.classList.toggle(openClass,hovered||dragging||editing||(inside&&(keyboard||focus.matches(':focus-visible'))));
    };
    m.addEventListener('pointerenter',()=>{hovered=true;refresh()},options);
    m.addEventListener('pointerleave',()=>{
      hovered=false;
      const focus=document.activeElement;
      // Pointer-clicked controls must not hold the toolbar open after unhover.
      if(!keyboard&&m.contains(focus)&&focus.matches('button,select'))focus.blur();
      refresh();
    },options);
    m.addEventListener('pointerdown',()=>{keyboard=false;dragging=true;refresh()},{...options,capture:true});
    const release=()=>{if(dragging){dragging=false;refresh()}};
    window.addEventListener('pointerup',release,options);window.addEventListener('pointercancel',release,options);
    m.addEventListener('keydown',()=>{keyboard=true;refresh()},options);
    m.addEventListener('focusin',refresh,options);m.addEventListener('focusout',()=>queueMicrotask(refresh),options);
    document.addEventListener('pointerdown',event=>{
      if(m.contains(event.target))return;
      keyboard=false;if(m.contains(document.activeElement))document.activeElement.blur();refresh();
    },{...options,capture:true});
    const cleanup=m._cleanup;m._cleanup=()=>{controller.abort();cleanup?.()};
  }
  // Palette clicks fill open spaces in reading order. Explicit drops keep their coordinates.
  function placement(width,height,w,h,occupied,top=10){
    const gap=8;
    const startX=Math.min(10,Math.max(0,width-w));
    const startY=Math.min(top,Math.max(0,height-h));
    for(let y=startY;y+h<=height;y+=h+gap){
      for(let x=startX;x+w<=width;x+=w+gap){
        if(!occupied.some(p=>x<p.x+p.w+gap && x+w+gap>p.x && y<p.y+p.h+gap && y+h+gap>p.y))return {x,y};
      }
    }
    // A full workspace still accepts pieces. Offset them so the pile is visible.
    const offset=occupied.length%6*8;
    return {x:Math.max(0,(width-w)/2+offset-20),y:Math.max(0,(height-h)/2+offset-20)};
  }
  window.TeacherTilesMathControls=Object.freeze({setup,bindHover,placement});
})();

;
// Choice definitions are shared by the board, presentations and the session service.
(function(root){
 const isChoice=kind=>kind==='livepolls'||kind==='moodcheckin';
 const moods=['😊 Happy','😴 Sleepy','😐 Meh','😢 Sad'];
 function definition(kind,value={}){
  if(kind==='moodcheckin')return {prompt:'How are you feeling?',options:[...moods],multiple:false,allowResponseChange:value?.allowResponseChange!==false};
  const options=(Array.isArray(value?.options)?value.options:[]).slice(0,8).map(s=>String(s??'').trim().slice(0,80));
  return {prompt:String(value?.prompt||'Which option do you choose?').trim().slice(0,160)||'Which option do you choose?',options:options.length>=2?options:['Option A','Option B'],multiple:value?.multiple===true};
 }
 const api={isChoice,definition};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TeacherTilesChoice=api;
})(globalThis);
(() => {
 const api=window.TeacherTilesChoice;
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 function button(text){const b=make('button','tt-board-action',text);b.type='button';return b;}
 function moodLabel(label){
  const [emoji,name]=label.split(' ');
  const icon=make('span','cc-mood-emoji',emoji);
  icon.setAttribute('aria-hidden','true');
  return [icon,make('span','',name)];
 }
 api.form=(config,submit,previous,kind)=>{
  const mood=kind==='moodcheckin';
  const form=make('form','cc-choice-form'),options=make('div','cc-choice-options'),status=make('p'),send=button('Submit Vote');
  if(mood)form.classList.add('cc-mood-form');
  options.setAttribute('role','group');options.setAttribute('aria-label',config.prompt);status.setAttribute('role','status');
  const canChange=mood&&config.allowResponseChange!==false;
  let confirmed=previous,chosen=new Set(previous||[]),busy=false;
  const choices=config.options.map((label,i)=>{
   const b=button(label);
   if(mood){
    b.className='cc-mood-choice';
    b.replaceChildren(...moodLabel(label));
   }
   b.onclick=()=>{if(busy||(confirmed&&(!canChange||confirmed.includes(i))))return;if(!config.multiple)chosen.clear();if(chosen.has(i))chosen.delete(i);else chosen.add(i);paint();if(mood)form.requestSubmit();};options.append(b);return b;
  });
  function paint(){choices.forEach((b,i)=>{b.disabled=busy||!!confirmed&&(!canChange||confirmed.includes(i));b.setAttribute('aria-pressed',String(chosen.has(i)));});
   send.disabled=busy||!chosen.size;send.hidden=!!confirmed||mood;

  }
  if(config.multiple)form.append(make('small','','Select all that apply'));
  send.type='submit';form.append(options,send,status);paint();
  function showReceipt(){status.textContent='Your response: '+confirmed.map(i=>config.options[i]).join(', ');}
  if(confirmed)showReceipt();
  form.onsubmit=async e=>{e.preventDefault();if((confirmed&&!canChange)||busy||!chosen.size)return;busy=true;paint();status.textContent='Sending…';
   try{const result=await submit({choices:[...chosen],ballot:config});confirmed=result.choices;chosen=new Set(confirmed);showReceipt();}
   catch(err){if(mood)chosen=new Set(confirmed||[]);status.textContent=err.message||'Could not send your vote. Try again.';}
   finally{busy=false;paint();}
  };
  for(const type of ['pointerdown','click','keydown','wheel'])form.addEventListener(type,e=>e.stopPropagation());
  return form;
 };
 api.results=(host,config,counts=[],kind)=>{
  if(kind==='moodcheckin'){
   host.classList.add('cc-choice-results','cc-mood-results');
   host.setAttribute('aria-label','Mood check-in results');
   let grid=host.querySelector('.cc-mood-totals');
   if(!grid){
    grid=make('div','cc-mood-totals');
    for(const label of config.options){
     const item=make('div','cc-mood-result');
     item.append(...moodLabel(label),make('strong','cc-mood-count','0'));
     grid.append(item);
    }
    host.replaceChildren(grid);
   }
   Array.from(grid.children).forEach((item,i)=>{
    const count=String(counts[i]||0);
    if(item.lastChild.textContent!==count)item.lastChild.textContent=count;
   });
   return;
  }
  const max=Math.max(1,...counts);host.classList.add('cc-choice-results');host.setAttribute('aria-label','Vote counts');
  host.replaceChildren(...config.options.map((label,i)=>{const n=counts[i]||0,row=make('div','cc-choice-row'),caption=make('span','',label),count=make('strong','',String(n)),track=make('span','cc-choice-track'),bar=make('i');
   bar.style.width=(100*n/max)+'%';track.append(bar);row.append(caption,count,track);return row;}));
 };
 api.edit=(config,apply,host)=>{
  const dlg=make('dialog','cc-session-dialog cc-poll-editor'),form=make('form'),question=make('input'),fields=make('div','cc-poll-options');
  function field(label,input){const row=make('label','cc-poll-field');row.append(make('span','',label),input);return row;}
  question.required=true;question.maxLength=160;question.value=config.prompt;
  const add=button('Add Option'),multiple=make('button','tile-settings-switch');
  multiple.type='button';multiple.setAttribute('role','switch');
  multiple.setAttribute('aria-checked',String(config.multiple===true));
  multiple.append(make('i'));
  multiple.onclick=()=>multiple.setAttribute('aria-checked',String(multiple.getAttribute('aria-checked')!=='true'));
  function refresh(){[...fields.children].forEach((row,i)=>{row.firstChild.setAttribute('aria-label','Option '+(i+1));row.lastChild.disabled=fields.children.length<=2;});add.disabled=fields.children.length>=8;}
  function append(label){const row=make('div','cc-poll-option'),input=make('input'),remove=button('×');input.required=true;input.maxLength=80;input.value=label;remove.setAttribute('aria-label','Remove option');remove.onclick=()=>{row.remove();refresh();};row.append(input,remove);fields.append(row);refresh();return input;}
  config.options.forEach(append);add.onclick=()=>append('').focus();const cancel=button('Cancel'),save=button('Apply');save.type='submit';cancel.onclick=()=>dlg.close();
  const actions=make('div','cc-poll-actions');actions.append(cancel,save);
  const multi=make('label','tile-settings-switch-row cc-poll-multiple');multi.append(make('span','','Allow Multiple Selections'),multiple);
  form.append(make('h2','','Edit Live Poll'),field('Question',question),make('strong','','Poll Options'),fields,add,multi);
  if(host.classList.contains('is-classconnect-live'))form.append(make('small','','Changing the poll starts a new vote.'));
  form.append(actions);dlg.append(form);dlg.setAttribute('aria-label','Edit Live Poll');(document.fullscreenElement||document.body).append(dlg);dlg.showModal();
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});
  for(const type of ['pointerdown','click','keydown'])dlg.addEventListener(type,e=>e.stopPropagation());
  form.onsubmit=e=>{e.preventDefault();const inputs=[question,...fields.querySelectorAll('input')];const invalid=inputs.find(input=>!input.value.trim());if(invalid){invalid.focus();return;}
   apply({prompt:question.value.trim(),options:inputs.slice(1).map(i=>i.value.trim()),multiple:multiple.getAttribute('aria-checked')==='true'});dlg.close();
  };
 };
 api.setup=tile=>{
  const kind=tile.dataset.type,policy=window.ClassConnectPolicy,student=policy?.student&&policy.controlled;
  setupClassroomTileControls(tile);
  const prompt=tile.querySelector('.wordcloud-prompt'),stage=tile.querySelector('.wordcloud-stage'),connect=tile.querySelector('.wordcloud-connect'),status=tile.querySelector('.wordcloud-status'),edit=tile.querySelector('.cc-edit-poll');
  let config=api.definition(kind),counts=[],changeToggle;
  if(kind==='moodcheckin'&&!student){
   window.TeacherTilesSettings.ensure(tile);
   const panel=tile.querySelector('.tile-settings-panel');
   const row=make('label','tile-settings-switch-row'),label=make('span','','Allow Response Change');
   changeToggle=make('button','tile-settings-switch');changeToggle.type='button';
   changeToggle.setAttribute('role','switch');changeToggle.append(make('i'));
   changeToggle.onclick=()=>{
    config={...config,allowResponseChange:!config.allowResponseChange};
    changeToggle.setAttribute('aria-checked',String(config.allowResponseChange));
    prompt.dispatchEvent(new Event('change',{bubbles:true}));
    (tile._presentationChanged||window.notifyBoardChanged)?.('mood-settings');
   };
   row.append(label,changeToggle);panel.insertBefore(row,panel.querySelector('.tile-reset-scale'));
  }
  if(policy)tile._wordCloudInteractionId=crypto.randomUUID();
  function draw(){prompt.value=config.prompt;changeToggle?.setAttribute('aria-checked',String(config.allowResponseChange));
   if(!student){api.results(stage,config,counts,kind);return;}
   const key=tile.dataset.boardObjectId+':'+(tile._wordCloudInteractionId||tile.dataset.boardObjectId);
   stage.replaceChildren(api.form(config,async input=>{const result=await policy.submitWord(tile,input);policy.ownVotes[key]=result.choices;return result;},policy.ownVotes?.[key],kind));
  }
  if(edit){edit.hidden=!!student;edit.onclick=()=>api.edit(config,next=>{
   if(JSON.stringify(next)===JSON.stringify(config))return;
   config=next;counts=[];if(policy)tile._wordCloudInteractionId=crypto.randomUUID();draw();
   prompt.dispatchEvent(new Event('change',{bubbles:true}));(tile._presentationChanged||window.notifyBoardChanged)?.('poll-settings');
  },tile);}
  prompt.readOnly=true;connect.hidden=!!policy||tile.dataset.presentationEmbedded==='true';
  connect.onclick=()=>window.TeacherTilesBoardSessions.wordcloud(tile).catch(err=>status.textContent=err.message);
  tile._wordCloudStatus=(text,live)=>{status.textContent=text;tile.classList.toggle('is-classconnect-live',live);};
  tile._wordCloudInfo=()=>({...config});
  tile._wordCloudUpdate=value=>{counts=Array.isArray(value)?value:[];if(!student)draw();};
  tile._boardGetState=()=>({...config,...(policy?{interactionId:tile._wordCloudInteractionId}:{})});
  tile._boardSetState=value=>{config=api.definition(kind,value);if(policy&&value?.interactionId)tile._wordCloudInteractionId=value.interactionId;draw();};
  const cleanup=tile._cleanup;tile._cleanup=()=>{void tile._classConnectSession?.end();cleanup?.();};draw();
 };
})();

;
// A live frame cannot be copied into another document without navigation.
// Keep media in its original browsing context. Only the board's own, validated
// media tiles may use the live layer underneath the inert projection.
(() => {
  'use strict';
  const web=new Set(['youtube','ambiencevideo','embed']);
  const supported=new Set([...web,'boombox','christmascarols','windowshare','photobooth','mirror','documentcamera']);
  const frameTile=tile=>web.has(tile.dataset.type)&&tile.parentElement?.id==='workspace';
  const mediaTiles=board=>[...board.children].filter(el=>el.classList.contains('module')&&supported.has(el.dataset.type));
  const streamOf=m=>m.querySelector('video')?.srcObject;
  const playing=stream=>stream?.getVideoTracks().some(track=>track.readyState==='live');

  // Use the IFrame Player API on the existing player. The muted teacher
  // preview follows the display initially and supplies play/pause/seek input
  // after that. No re-navigation or second audible soundtrack.
  function youtubePlayer(frame){
    const host=frame.ownerDocument.defaultView;
    if(frame._ttPlayer)return frame._ttPlayer;
    if(!host.YT?.Player&&!host.__ttYoutubeReady){
      host.__ttYoutubeReady=new Promise((resolve,reject)=>{
        const previous=host.onYouTubeIframeAPIReady;
        host.onYouTubeIframeAPIReady=()=>{resolve();previous?.()};
        const script=host.document.createElement('script');
        script.src='https://www.youtube.com/iframe_api';
        script.onerror=()=>{delete host.__ttYoutubeReady;reject(Error('YouTube API unavailable'))};
        host.document.head.append(script);
      });
    }
    frame._ttPlayer=Promise.resolve(host.YT?.Player||host.__ttYoutubeReady).then(()=>new Promise((resolve,reject)=>{
      if(!frame.isConnected){reject(Error('Disconnected player'));return}
      new host.YT.Player(frame,{events:{onReady:e=>resolve(e.target),onError:()=>reject(Error('Player unavailable'))}});
    })).catch(error=>{delete frame._ttPlayer;throw error});
    return frame._ttPlayer;
  }
  function syncYoutube(screen,preview,held){
    let stopped=false,timer,teacher,player;
    Promise.all([youtubePlayer(screen),youtubePlayer(preview)]).then(([live,control])=>{
      if(stopped)return;
      teacher=control;player=live;
      control.mute();
      const time=live.getCurrentTime()||0,state=live.getPlayerState();
      if(time>0)control.seekTo(time,true);
      if(state===1||state===3)control.playVideo();
      else if(state===2)control.pauseVideo();
      let last=state,previous=time,rate=live.getPlaybackRate(),volume=control.getVolume(),changed=false;
      let aligning=time>0;
      if(rate!==1)control.setPlaybackRate(rate);
      timer=setInterval(()=>{
        if(stopped||!preview.isConnected||!screen.isConnected)return;
        const requested=control.getPlayerState();
        if(held()){changed=true;return}
        if(requested!==1&&requested!==2)return;
        const position=control.getCurrentTime();
        // seekTo is asynchronous. A buffering preview can still report zero
        // for several polls. Never use that as an instruction to rewind.
        if(aligning){
          if(Math.abs(position-time)>1.5&&Math.abs(position-live.getCurrentTime())>1.5)return;
          aligning=false;previous=position;
        }
        const jump=Math.abs(position-previous)>1.5||requested===2&&Math.abs(position-previous)>.3;
        if((jump||changed)&&Math.abs(position-live.getCurrentTime())>.35)live.seekTo(position,true);
        if(requested!==last||changed){
          if(requested===1&&live.getPlayerState()!==1)live.playVideo();
          if(requested===2&&live.getPlayerState()!==2)live.pauseVideo();
        }
        if(control.getPlaybackRate()!==rate){rate=control.getPlaybackRate();live.setPlaybackRate(rate)}
        if(!control.isMuted()){control.mute();live.unMute()}
        if(control.getVolume()!==volume){volume=control.getVolume();live.setVolume(volume)}
        previous=position;last=requested;changed=false;
      },250);
    }).catch(()=>{}); // The original frame still renders when the API is blocked.
    return leaving=>{
      stopped=true;clearInterval(timer);
      if(leaving&&teacher&&player){
        teacher.setVolume(player.getVolume());
        if(!player.isMuted())teacher.unMute();
      }
    };
  }

  // Voice memo rows are editable and rebuilt with their list. Pass only
  // playback information between the two copies, never save it to the board.
  function takeMemos(board){
    const positions=new Map();
    for(const tile of board.querySelectorAll(':scope > .voicememo-module')){
      const tracks=[];
      tile.querySelectorAll('audio').forEach((audio,index)=>{
        if(audio.ended||(!audio.currentTime&&audio.paused))return;
        tracks.push({index,time:audio.currentTime,playing:!audio.paused,
          muted:audio.muted,volume:audio.volume,rate:audio.playbackRate});
        audio.pause();
      });
      if(tracks.length)positions.set(tile.dataset.boardObjectId,tracks);
    }
    return target=>{
      if(!positions.size)return;
      for(const tile of target.querySelectorAll(':scope > .voicememo-module')){
        const tracks=positions.get(tile.dataset.boardObjectId);
        if(!tracks)continue;
        const players=tile.querySelectorAll('audio');
        for(const state of tracks){
          const audio=players[state.index];
          if(!audio)continue;
          audio.muted=state.muted;audio.volume=state.volume;audio.playbackRate=state.rate;
          audio.currentTime=state.time;
          if(state.playing)audio.play().catch(()=>{});
        }
      }
    };
  }

  function connect(editor){
    const remote=editor.document.getElementById('workspace');
    const retained=new Map(),pairs=new Map();
    let paused=false,closed=false,scale=1,offsetX=0,offsetY=0;
    for(const m of mediaTiles(workspace))retained.set(ensureBoardObjectId(m),m);

    function pairTile(tile){
      const id=editor.ensureBoardObjectId(tile);
      let live=retained.get(id);
      if(live&&live.dataset.type!==tile.dataset.type){
        release(id);
        live=null;
      }
      if(!live){
        const object=structuredClone(editor.serializeBoardModule(tile));
        live=withBoardChangesSuspended(()=>restoreTeacherTilesBoardObject(object));
        if(!live)return;
        retained.set(id,live);
      }
      const pair={id,tile,live};
      pairs.set(id,pair);
      if(tile._bindMirrorAudio)tile._bindMirrorAudio(live.querySelector('.boombox-audio'));
      const original=streamOf(live);
      if(tile._mirrorStream&&playing(original)){
        pair.preview=original.clone();
        tile._mirrorStream(pair.preview);
      }
      if(frameTile(tile)){
        live.classList.add('tt-live-frame');
        refreshFrame(pair);
      }
    }

    function release(id,leaving=false){
      const p=pairs.get(id);
      if(p){
        p.stopPlayer?.(leaving);
        p.tile._unbindMirrorAudio?.(leaving);
        if(leaving&&p.tile.dataset.type==='windowshare')p.tile.querySelector('video').muted=false;
        pairs.delete(id);
      }
      if(!closed){
        const m=retained.get(id);
        m?._cleanup?.();m?.remove();
        retained.delete(id);
      }
    }

    function refreshFrame(p){
      const {tile,live}=p;
      // Only replay a committed URL change through the real tile's parser.
      // Never copy srcdoc, sandbox permissions, or arbitrary frame attributes.
      if(tile.dataset.type==='ambiencevideo')live._setAmbienceChannel(tile.dataset.ambienceChannel);
      else{
        const state=tile._boardGetState();
        const current=live._boardGetState();
        if(tile.dataset.type==='embed'?state.url!==current.url:state.videoId!==current.videoId){
          live._boardSetState(state);
        }
      }
      const player=tile.querySelector('.youtube-frame,.ambience-video-frame');
      if(player?.getAttribute('src')&&player.src!==p.src){
        p.stopPlayer?.();p.src=player.src;
        p.stopPlayer=syncYoutube(live.querySelector('iframe'),player,()=>paused);
      }
      live.style.cssText=tile.style.cssText;
      for(const attr of ['data-bg','data-font','data-text','data-tile-skin']){
        if(tile.hasAttribute(attr))live.setAttribute(attr,tile.getAttribute(attr));
        else live.removeAttribute(attr);
      }
    }

    function syncStreams({tile,live,preview}){
      const stream=streamOf(tile);
      if(playing(preview)&&preview===stream){
        // Muting shared audio from the controller acts on the one audible tab.
        const tracks=streamOf(live)?.getAudioTracks();
        stream.getAudioTracks().forEach((t,i)=>{if(tracks?.[i])tracks[i].enabled=t.enabled});
      }else if(stream!==preview&&playing(streamOf(live)))live._mirrorStream(null);
    }
    function reconcile(){
      if(closed)return;
      const current=new Map(mediaTiles(remote).map(m=>[editor.ensureBoardObjectId(m),m]));
      for(const [id,p] of pairs){
        if(p.tile!==current.get(id)&&!(paused&&web.has(p.live.dataset.type)))release(id);
      }
      for(const [id,tile] of current){
        if(paused&&frameTile(tile))continue;
        if(!pairs.has(id))pairTile(tile);
      }
      if(!paused)layout();
    }
    function layout(){
      if(paused||closed)return;
      const hasFrames=[...pairs.values()].some(p=>frameTile(p.tile));
      document.body.classList.toggle('tt-mirror-media',hasFrames);
      const theme=editor.document.body.dataset.theme||'light';
      if(document.body.dataset.theme!==theme)applyTeacherTheme(theme,{persist:false,restoring:true});
      workspace.style.cssText=remote.style.cssText;
      workspace.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+scale+') '+remote.style.transform;
      for(const p of pairs.values())if(frameTile(p.tile))refreshFrame(p);
    }
    const changes=new MutationObserver(records=>{
      if(closed)return;
      let rows=false,position=false;
      for(const r of records){
        if(r.target===remote){
          if(r.type==='childList')rows=true;else position=true;
        }else if(!paused){
          const tile=r.target.closest?.('.module');
          const p=pairs.get(tile?.dataset.boardObjectId);
          if(p&&frameTile(tile))refreshFrame(p);
        }
      }
      if(rows)reconcile();
      else if(position)layout();
    });
    changes.observe(remote,{childList:true,subtree:true,attributes:true,
      attributeFilter:['src','style','data-tile-skin','data-font','data-bg','data-text','data-ambience-channel']});
    reconcile();
    const startMemos=takeMemos(workspace);
    startMemos(remote);
    return {
      retained,
      size(w,h){
        scale=Math.min(innerWidth/w,innerHeight/h);
        offsetX=(innerWidth-scale*w)/2;offsetY=(innerHeight-scale*h)/2;
        if(!paused)layout();
      },
      theme(){layout()},
      pause(hold){paused=hold;if(!hold)reconcile()},
      check(){for(const p of pairs.values())if(p.preview)syncStreams(p)},
      close(leaving){
        changes.disconnect();
        let returnMemos;
        if(!leaving&&!editor.closed){
          paused=false;
          reconcile();
          returnMemos=takeMemos(remote);
        }
        closed=true;
        for(const [id,p] of pairs){
          const {tile,live}=p;
          live.classList.remove('tt-live-frame');
          try{
            if(!leaving&&tile._mirrorStream){
              syncStreams(p);
              const stream=streamOf(tile);
              if(playing(stream)&&p.preview!==stream)live._mirrorStream(stream.clone());
            }
            release(id,leaving);
          }catch(error){console.warn('Could not hand off live media',error)}
        }
        document.body.classList.remove('tt-mirror-media');
        return returnMemos;
      }
    };
  }
  window.TeacherTilesMirrorMedia={connect,frameTile};
})();

;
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

;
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

;
(() => {
  'use strict';
  const launcher=document.getElementById('gadgets-toggle');
  const board=document.getElementById('workspace');
  if(!launcher||!board)return;
  const premium=()=>!window.ClassConnectPolicy&&Boolean(window.TeacherTilesPlanAccess?.premium()||(window.TeacherTilesAdminAccess?.developer===true&&window.TeacherTilesSandbox?.subscriptionEnabled===true));
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Use the same die-cut illustration style as the Add Tile categories.
  const tools=[
    ['laser','Laser Pointer',{
      tint:'#f8b1b8',body:'M3 17 13 7l4 4L7 21a2.83 2.83 0 0 1-4-4Z',
      accent:'m10 10 3-3 4 4-3 3Z',detail:'m17.5 6.5 3-3M13 4V1.8M20 11h2',dots:[[9,15,1]]
    }],
    ['curtain','Curtain',{
      tint:'#eca2b8',body:'M3 4h18v17h-5l1.4-7Q12 11 12 4q0 7-5.4 10L8 21H3Z',
      accent:'M2 2h20v3H2Z',accentColor:'#ffdb94',detail:'M3 14h4m10 0h4'
    }],
    ['annotate','Annotate',{
      tint:'#ffd27b',body:'M3 21l1-6L16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20Z',
      accent:'m14 5 2-2q1.5-1.5 3 0l2 2q1.5 1.5 0 3l-2 2Z',accentColor:'#ffa8aa',
      detail:'m4 15 5 5m4 1h8'
    }],
    ['focus','Focus Mode',{
      tint:'#97dfc9',body:'M9 6.5h6q2.5 0 2.5 2.5v6q0 2.5-2.5 2.5H9q-2.5 0-2.5-2.5V9q0-2.5 2.5-2.5Z',
      detail:'M2 8V4q0-2 2-2h4m8 0h4q2 0 2 2v4M2 16v4q0 2 2 2h4m8 0h4q2 0 2-2v-4'
    }],
    ['shade','Screen Shade',{
      tint:'#a9cdf8',body:'M4 5h16v10H4Z',accent:'M2 2h20v4H2Z',
      detail:'M3 15h18M12 15v6m-2 0h4'
    }],
    ['spot','Spotlight',{
      tint:'#b9adf3',body:'M5 10l2.5-5Q9 2.5 12 2.5T16.5 5L19 10Z',
      accent:'M8 10h8l5 10Q12 23 3 20Z',accentColor:'#ffe19a',
      detail:'M9.5 14l-1 3m6-3 1 3'
    }]
  ];
  const svg=body=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const glyph={
    mirror:'M4 17H2V4H22V17H20 M7 17H17V8H7Z M12 17V20 M8 20H16',
    close:'M6 6l12 12M18 6 6 18',collapse:'m6 9 6 6 6-6',expand:'m6 15 6-6 6 6',
    reset:'M4 4v6h6M4 10a8.3 8.3 0 1 1 .8 6',
    undo:'M8 5 3 10l5 5M4 10h10a6 6 0 0 1 0 12',redo:'m16 5 5 5-5 5m4-5H10a6 6 0 0 0 0 12',
    clear:'M3 6h18M10 10v7m4-7v7M9 6V3h6v3M6 6l1 15h10l1-15',
    plus:'M5 12h14m-7-7v14',minus:'M5 12h14'
  };
  const control=(id,title,label,on)=>`<button type="button" data-do="${id}" title="${title}" aria-label="${title}" ${on===undefined?'':'aria-pressed="'+on+'"'}>${label??svg(`<path d="${glyph[id]}"/>`)}</button>`;
  const colors=['#ef3c50','#277cef','#0db884','#ffc330','#923de0','#20324d'];
  const edges=['Bottom','Left','Top','Right'];
  let panel,stage,settings,head,active='',session,mode,position,grab,selected;
  const defaultShadeEdge=edges.indexOf('Top');
  let hue=0,pen='pen',width=5,radius=19,edge=defaultShadeEdge,shade=.5;
  let ink,lines,redo=[],stroke;
  const coverActive=()=>['curtain','shade','spot','focus'].includes(active);
  const displayOnly=()=>window.TeacherTilesMirror?.editing&&coverActive();
  function syncCover(){
    const status=document.querySelector('#mirror-controls .ttg-audience');
    if(!status)return;
    status.hidden=!displayOnly();
    if(status.hidden)return;
    if(active==='curtain'){
      const open=stage.lastChild.classList.contains('ttg-reveal');
      status.textContent=open?'Close Curtain':'Open Curtain';
    }else if(active==='shade')status.textContent=shade?'Reveal ('+Math.round(shade*100)+'% Shaded)':'Cover Screen';
    else status.textContent=active==='spot'?'End Spotlight':'End Focus';
    status.onclick=()=>{
      if(active==='curtain')action('reveal');
      else if(active==='shade'){shade=shade?0:1;controls()}
      else choose('');
    };
  }
  const rootObserver=new MutationObserver(()=>{
    if(displayOnly())return;
    if(document.querySelector(':is(#boards-view,#profile-modal,#shop-modal,#settings-modal):not([hidden])'))close();
  });
  function sync(){
    if(!panel)return;
    const locked=!premium();
    // End any previously authorized effects and discard their ink on downgrade.
    if(window.ClassConnectPolicy||(locked&&stage)){close();return}
    const mirror=panel.querySelector('[data-do="mirror"]');
    const editing=window.TeacherTilesMirror?.editing;
    const title=editing?'Stop Mirroring':'Screen Mirroring';
    mirror.title=title;mirror.setAttribute('aria-label',title);
    mirror.querySelector('.ttg-mirror-label').textContent=title;
    mirror.setAttribute('aria-pressed',String(!!editing));
    for(const button of panel.querySelectorAll('[data-gadget],[data-do="mirror"]')){
      const crown=button.querySelector('.subscriber-crown');
      if(locked){
        if(!crown)button.insertAdjacentHTML('afterbegin','<span class="subscriber-crown" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg></span>');
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-description','Requires TeacherTiles Premium');
        button.removeAttribute('aria-pressed');
      }else{
        crown?.remove();
        button.removeAttribute('aria-haspopup');
        button.removeAttribute('aria-description');
        if(button.dataset.gadget)button.setAttribute('aria-pressed',button.dataset.gadget===active);
      }
    }
  }
  function close(){
    if(!panel)return;
    mode?.abort();session.abort();rootObserver.disconnect();
    panel.remove();stage?.remove();
    document.body.classList.remove('ttg-open','ttg-active');
    launcher.setAttribute('aria-expanded','false');
    panel=stage=mode=session=grab=position=stroke=ink=lines=selected=null;
    active='';redo=[];syncCover();
  }
  function place(){
    if(!position)return;
    const pad=8;
    position.left=limit(position.left,pad,innerWidth-panel.offsetWidth-pad);
    position.top=limit(position.top,pad,innerHeight-panel.offsetHeight-pad);
    Object.assign(panel.style,{bottom:'auto',left:position.left+'px',top:position.top+'px'});
  }
  function expanded(value){
    panel.classList.toggle('ttg-small',!value);
    panel.querySelector('.ttg-collapse').innerHTML=value?control('collapse','Minimize Gadgets'):control('expand','Expand Gadgets');
    place();
  }
  function open(event){
    if(panel){
      if(displayOnly())expanded(panel.classList.contains('ttg-small'));
      else close();
      return;
    }
    if(window.ClassConnectPolicy)return;
    if(document.querySelector('#asset-shelf.is-open'))document.getElementById('asset-shelf-close')?.click();
    if(typeof closeMenu==='function')closeMenu();
    session=new AbortController();
    const options={signal:session.signal};
    panel=document.createElement('section');
    panel.id='gadgets-toolbar';panel.setAttribute('aria-label','Gadgets');
    panel.innerHTML=`<header><strong>Gadgets</strong><span class="ttg-grip" title="Drag to move"></span>${control('mirror','Screen Mirroring',svg('<path d="'+glyph.mirror+'"/>')+'<span class="ttg-mirror-label"></span>')}<div class="ttg-collapse"></div>${control('close','Close Gadgets')}</header>
      <div class="ttg-tools" role="group" aria-label="Board Gadgets">${tools.map(([id,title,art],i)=>`<button type="button" data-gadget="${id}" aria-label="${title}" style="--i:${i}" aria-pressed="false"><span class="ttg-sticker">${renderMenuSticker(art)}</span><span aria-hidden="true">${title}</span></button>`).join('')}</div>
      <div class="ttg-settings"></div>`;
    settings=panel.lastChild;head=panel.querySelector('strong');
    sync();
    document.body.append(panel);
    launcher.setAttribute('aria-expanded','true');
    launcher.blur();
    document.body.classList.add('ttg-open');
    expanded(true);
    for(const el of document.querySelectorAll('#boards-view,#profile-modal,#shop-modal,#settings-modal'))rootObserver.observe(el,{attributes:true,attributeFilter:['hidden']});
    panel.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.gadget){choose(active===b.dataset.gadget?'':b.dataset.gadget);return}
      const k=b.dataset.do;
      if(k==='mirror'){
        if(!premium())return requestPremium();
        window.TeacherTilesMirror?.toggle();
        return;
      }
      if(k==='close'){close();launcher.focus({preventScroll:true});return}
      if(k==='collapse'||k==='expand'){expanded(k==='expand');panel.querySelector('.ttg-collapse button').focus({preventScroll:true});return}
      if(premium())action(k);
    };
    const header=panel.firstChild;
    header.onpointerdown=e=>{
      if(e.button||e.target.closest('button'))return;
      e.preventDefault();
      const r=panel.getBoundingClientRect();grab={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId};
      header.setPointerCapture(e.pointerId);
    };
    header.onpointermove=e=>{if(grab?.id===e.pointerId){position={left:e.clientX-grab.x,top:e.clientY-grab.y};place()}};
    header.onlostpointercapture=()=>{grab=null};
    window.addEventListener('resize',place,options);
    window.addEventListener('pagehide',close,options);
    document.addEventListener('fullscreenchange',()=>{if(!displayOnly()&&document.fullscreenElement?.classList.contains('module'))close()},options);
    document.addEventListener('pointerdown',e=>{
      if(e.target.closest('.shop-support-dialog,#mirror-controls'))return;
      if(!active&&!lines?.childElementCount&&!panel.contains(e.target)&&!launcher.contains(e.target))close();
    },{...options,capture:true});
    if(event.detail===0)panel.querySelector('[data-gadget]').focus({preventScroll:true});
  }
  // Browsing gadgets needs no board overlay or camera observer.
  function createStage(){
    stage=document.createElement('div');
    stage.id='gadgets-stage';
    stage.innerHTML='<svg class="ttg-ink" aria-hidden="true"><g></g></svg><div class="ttg-effect"></div>';
    ink=stage.firstChild;lines=ink.firstChild;
    panel.before(stage);
    stage.oncontextmenu=e=>e.preventDefault();
    const camera=()=>lines.setAttribute('transform',board.style.transform.replaceAll('px',''));
    const observer=new MutationObserver(camera);observer.observe(board,{attributes:true,attributeFilter:['style']});
    session.signal.addEventListener('abort',()=>observer.disconnect());camera();
  }
  function requestPremium(){
    sync();
    if(!window.ClassConnectPolicy)window.TeacherTilesShop?.requestMembership({title:'Unlock Gadgets',message:'Get TeacherTiles Premium to use Screen Mirroring, the laser pointer, curtain, board annotations, focus mode, screen shade and spotlight.',board:true});
  }
  function choose(id){
    if(id&&!premium())return requestPremium();
    if(!stage)createStage();
    mode?.abort();mode=new AbortController();stroke=null;selected=null;
    active=id;
    const effect=stage.lastChild;
    effect.className='ttg-effect';effect.replaceChildren();effect.removeAttribute('style');
    delete stage.dataset.edge;delete stage.dataset.pen;
    stage.dataset.active=id;stage.style.pointerEvents=id?'auto':'none';
    document.body.classList.toggle('ttg-active',!!id&&!displayOnly());
    for(const b of panel.querySelectorAll('[data-gadget]'))b.setAttribute('aria-pressed',b.dataset.gadget===id);
    head.textContent=tools.find(t=>t[0]===id)?.[1]||'Gadgets';
    panel.dataset.active=id;
    if(id==='laser')laser(effect);
    if(id==='spot')spotlight(effect);
    if(id==='shade'){edge=defaultShadeEdge;screenShade(effect)}
    if(id==='curtain')curtain(effect);
    if(id==='annotate')annotate(effect);
    if(id==='focus')focusTile(effect);
    controls();
  }
  function listen(el,event,fn,options={}){
    el.addEventListener(event,fn,{...options,signal:mode.signal});
  }
  function dragOn(el,move,finish){
    let id=null;
    listen(el,'pointerdown',e=>{
      if(e.button||!e.isPrimary)return;
      e.preventDefault();id=e.pointerId;el.setPointerCapture(id);move(e,true);
    });
    listen(el,'pointermove',e=>{if(e.pointerId===id)move(e,false)});
    listen(el,'lostpointercapture',e=>{if(id===e.pointerId){id=null;finish?.()}});
  }

  function laser(el){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const dot=document.createElement('div');dot.className='ttg-dot';
    el.append(canvas,dot);
    let frame=0,points=[],bounds;
    function resize(){
      canvas.width=innerWidth;canvas.height=innerHeight;
      points=[];bounds=null;
    }
    resize();listen(window,'resize',resize);
    function draw(now){
      frame=0;
      if(bounds)ctx.clearRect(...bounds);
      points=points.filter(p=>now-p.t<405);
      if(!points.length){bounds=null;return}
      const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
      const left=Math.min(...xs)-20,top=Math.min(...ys)-20;
      bounds=[left,top,Math.max(...xs)-left+20,Math.max(...ys)-top+20];
      ctx.lineCap='round';
      for(const [w,opacity,color] of [[17,.14,colors[hue]],[8,.34,colors[hue]],[4,.96,colors[hue]],[1.5,.88,'white']]){
        ctx.strokeStyle=color;
        for(let i=1;i<points.length;i++){
          const p=points[i-1],q=points[i],life=limit(1-(now-p.t)/405,0,1);
          if(q.t-p.t>95)continue;
          ctx.globalAlpha=life*opacity;ctx.lineWidth=Math.max(.2,w*life);
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        }
      }
      frame=requestAnimationFrame(draw);
    }
    function track(e){
      const x=e.clientX,y=e.clientY;
      dot.style.transform=`translate3d(${x}px,${y}px,0)`;dot.style.opacity='1';
      if(reduced.matches)return;
      points.push({x,y,t:performance.now()});
      if(points.length>84)points.shift();
      if(!frame)frame=requestAnimationFrame(draw);
    }
    listen(el,'pointerdown',track);listen(el,'pointermove',track);
    listen(el,'pointerleave',()=>dot.style.opacity='0');
    mode.signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
  }
  // Only the guide accepts input on the teacher board. Everything inside
  // the circle or behind the shade remains available for normal tile edits.
  function mirrorGuide(effect,label,icon){
    const guide=document.createElement('button');
    guide.type='button';
    guide.className='ttg-mirror-guide';
    guide.title=label;
    guide.setAttribute('aria-label',label);
    guide.innerHTML='<span class="ttg-guide-grip">'+svg('<path d="'+icon+'"/>')+'</span>';
    effect.before(guide);
    mode.signal.addEventListener('abort',()=>guide.remove(),{once:true});
    listen(guide,'keydown',e=>{
      const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(!x&&!y)return;
      e.preventDefault();e.stopPropagation();
      if(active==='spot')effect.dispatchEvent(new CustomEvent('gadgetarrow',{detail:{x,y}}));
      if(active==='shade'){
        const delta=[-y,x,y,-x][edge];
        if(delta)action(delta>0?'plus':'minus');
      }
    });
    return guide;
  }
  function spotlight(el){
    const lamp=document.createElement('div');lamp.className='ttg-light';
    const dust=Array.from({length:19},()=>`<i style="left:${18+Math.random()*64}%;top:${14+Math.random()*79}%;--duration:${4+Math.random()*5}s;animation-delay:-${Math.random()*8}s;--size:${1+Math.random()*2.1}px"></i>`).join('');
    lamp.innerHTML=`<div class="ttg-rays"><div>${dust}</div></div><div class="ttg-lens"></div>`;
    el.append(lamp);
    let x=.55,y=.5,guide,dragging=false;
    if(displayOnly()){
      guide=mirrorGuide(el,'Move Spotlight','M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3');
      // The wide transparent stroke makes the thin rim easy to grab on touchscreens.
      guide.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="none" stroke="transparent" stroke-width="24" vector-effect="non-scaling-stroke"/></svg>');
      let dx,dy;
      dragOn(guide,(e,start)=>{
        if(start){dragging=true;dx=e.clientX-x*innerWidth;dy=e.clientY-y*innerHeight}
        move(e.clientX-dx,e.clientY-dy);
      },()=>{dragging=false;paint()});
      listen(board,'click',e=>{
        if(e.target===board&&!e.shiftKey)move(e.clientX,e.clientY);
      });
    }
    function paint(){
      const px=x*innerWidth,py=y*innerHeight;
      const angle=Math.atan2(innerWidth*.27-px,py+90);
      lamp.style.transform=`translate3d(${px}px,${py}px,0)`;
      if(guide){
        guide.style.transform=lamp.style.transform;
        // Do not switch the grip to the opposite rim during a drag.
        if(!dragging)guide.classList.toggle('ttg-grip-left',px+radius*Math.min(innerWidth,innerHeight)/100>innerWidth-24);
      }
      lamp.style.setProperty('--angle',angle+'rad');
      lamp.style.setProperty('--length',Math.hypot(innerWidth*.27-px,py+90)+'px');
    }
    function move(px,py){x=limit(px/innerWidth,0,1);y=limit(py/innerHeight,0,1);paint()}
    listen(el,'gadgetsize',paint);
    paint();listen(window,'resize',paint);
    if(!guide)dragOn(el,e=>move(e.clientX,e.clientY));
    listen(el,'gadgetreset',()=>{x=.55;y=.5;paint()});
    listen(el,'gadgetarrow',e=>{x=limit(x+e.detail.x*.035,0,1);y=limit(y+e.detail.y*.035,0,1);paint()});
  }
  function screenShade(el){
    el.innerHTML='<div class="ttg-shade"><i></i></div>';
    const guide=displayOnly()?mirrorGuide(el,'Move Screen Shade','M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5'):null;
    let offset=0;
    dragOn(guide||el,(e,start)=>{
      const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
      const fraction=[1-y,x,y,1-x][edge];
      if(guide&&start){offset=fraction-shade;return}
      // A grip is inset at either limit. Let a drag still reach 0 and 100%
      // without the pointer having to leave the viewport.
      const margin=guide?8/(edge%2?innerWidth:innerHeight):0;
      shade=fraction<=margin?0:fraction>=1-margin?1:limit(fraction-offset,0,1);
      updateShade();
      if(guide){
        const slider=settings.querySelector('input'),percent=Math.round(shade*100);
        if(slider.valueAsNumber!==percent){slider.value=percent;syncCover()}
      }
    });
  }
  function updateShade(){
    stage.dataset.edge=edges[edge];
    stage.style.setProperty('--covered',100*shade+'%');
  }
  function curtain(el){
    el.innerHTML=['left','right'].map(side=>`<div class="ttg-drape ttg-${side}"><div class="ttg-valance"></div><i></i></div>`).join('');
    listen(el,'click',()=>action('reveal'));
  }
  function focusTile(el){
    stage.style.pointerEvents='none';
    const tint=document.createElement('div'),outline=document.createElement('div');
    tint.className='ttg-tint';outline.className='ttg-outline';outline.hidden=true;
    el.append(tint,outline);
    let raf=0;
    function paint(){
      raf=0;
      if(selected&&!selected.isConnected){select(null);return}
      if(!selected){tint.style.clipPath='';outline.hidden=true;return}
      const r=selected.getBoundingClientRect();
      const l=r.left-5,t=r.top-5,b=r.bottom+5,a=r.right+5;
      // The hole lets pointer input reach the original tile, including embedded content.
      const c=Math.min(22,(a-l)/2,(b-t)/2);
      const cutout=`M${l+c} ${t} H${a-c} Q${a} ${t} ${a} ${t+c} V${b-c} Q${a} ${b} ${a-c} ${b} H${l+c} Q${l} ${b} ${l} ${b-c} V${t+c} Q${l} ${t} ${l+c} ${t} Z`;
      tint.style.clipPath=`path(evenodd,"M0 0 H${innerWidth} V${innerHeight} H0 Z ${cutout}")`;
      outline.hidden=false;
      Object.assign(outline.style,{left:l+'px',top:t+'px',width:r.width+10+'px',height:r.height+10+'px'});
    }
    const refresh=()=>{if(!raf)raf=requestAnimationFrame(paint)};
    const changes=new MutationObserver(refresh),sizes=new ResizeObserver(refresh);
    function select(tile){
      changes.disconnect();sizes.disconnect();selected=tile;
      if(tile){
        changes.observe(tile,{attributes:true,attributeFilter:['style','class']});
        changes.observe(board,{attributes:true,childList:true,attributeFilter:['style']});
        sizes.observe(tile);
        if(!reduced.matches)outline.animate([{opacity:.25,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:260});
      }
      paint();controls();
    }
    function tiles(){
      return [...board.querySelectorAll('.module')].filter(tile=>{
        const r=tile.getBoundingClientRect();
        if(displayOnly()&&tile.matches('.pbisconsole-module'))return false;
        return r.width&&r.height&&r.left<innerWidth&&r.top<innerHeight&&r.bottom>0&&r.right>0;
      });
    }
    const available=tiles();
    select(available.find(t=>t.classList.contains('is-selected'))||available.sort((a,b)=>Number(b.style.zIndex)-Number(a.style.zIndex))[0]||null);
    if(displayOnly())listen(board,'pointerdown',e=>{
      const tile=e.target.closest('.module');
      if(!e.button&&tile&&!tile.matches('.pbisconsole-module'))select(tile);
    },{capture:true});
    listen(tint,'pointerdown',e=>{
      e.preventDefault();
      const tile=document.elementsFromPoint(e.clientX,e.clientY).map(n=>n.closest('.module')).find(t=>t&&board.contains(t));
      if(tile)select(tile);
    });
    listen(el,'gadgetcycle',()=>{
      const all=tiles();select(all[(all.indexOf(selected)+1)%all.length]||null);
    });
    listen(window,'resize',refresh);
    mode.signal.addEventListener('abort',()=>{changes.disconnect();sizes.disconnect();cancelAnimationFrame(raf)});
  }
  function annotate(el){
    const ns='http://www.w3.org/2000/svg';
    const erase=e=>{
      const hit=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.parentNode===lines);
      if(hit){hit.remove();updateInkButtons()}
    };
    dragOn(el,(e,begin)=>{
      if(pen==='eraser'){erase(e);return}
      const {x,y}=screenToBoard(e.clientX,e.clientY);
      const point=ink.createSVGPoint();point.x=x;point.y=y;
      if(begin){
        redo=[];stroke=document.createElementNS(ns,'polyline');
        stroke.setAttribute('stroke',colors[hue]);
        stroke.setAttribute('stroke-width',width*(pen==='marker'?4:1)/boardCamera.scale);
        stroke.setAttribute('opacity',pen==='marker'?'.4':'1');
        stroke.points.appendItem(point);
        const end=ink.createSVGPoint();end.x=x+.01;end.y=y;stroke.points.appendItem(end);
        lines.append(stroke);updateInkButtons();
      }else if(stroke){
        stroke.points.appendItem(point);
      }
    },()=>{stroke=null});
  }
  function updateInkButtons(){
    for(const b of settings.querySelectorAll('[data-do]')){
      if(b.dataset.do==='undo'||b.dataset.do==='clear')b.disabled=!lines.childElementCount;
      if(b.dataset.do==='redo')b.disabled=!redo.length;
    }
  }

  function controls(){
    const swatches=colors.map((color,i)=>control('color'+i,['Red','Blue','Green','Gold','Purple','Ink'][i],`<i style="--swatch:${color}"></i>`,hue===i)).join('');
    const reset=control('reset','Reset');
    const adjust=control('minus','Decrease Size')+control('plus','Increase Size')+reset;
    let html='';
    stage.style.setProperty('--beam',colors[hue]);
    stage.style.setProperty('--radius',radius+'vmin');
    if(active==='laser')html=swatches;
    if(active==='shade'){
      updateShade();html=control('edge','Change Shade Edge',edges[edge])+adjust;
      if(displayOnly())html+='<input type="range" aria-label="Screen Shade Coverage" min="0" max="100" value="'+Math.round(shade*100)+'">';
    }
    if(active==='spot'){
      stage.lastChild.dispatchEvent(new Event('gadgetsize'));
      html='<span>'+(displayOnly()?'Drag the ring':'Drag to move')+'</span>'+adjust;
    }
    if(active==='focus')html=selected?'<span>Click a tile to focus</span>'+control('cycle','Next Tile','Next Tile'):'<span>Add a tile to use Focus Mode</span>';
    if(active==='curtain'){
      const label=stage.lastChild.classList.contains('ttg-reveal')?'Close Curtain':'Open Curtain';
      html=control('reveal',label,label);
    }
    if(active==='annotate'){
      const modes=[['pen','Pen','brush'],['marker','Highlighter','highlighter'],['eraser','Eraser','eraser']];
      html=`<div class="draw-pen-rack" role="group" aria-label="Annotation Tools">
        ${modes.map(([id,title,art])=>control(id,title,drawInstrumentArt(art),pen===id)).join('')}
      </div>
      <div><input aria-label="Line Width" type="range" min="2" max="18" value="${width}">${control('undo','Undo')}${control('redo','Redo')}${control('clear','Clear Ink')}</div>
      <div>${swatches}<span>Temporary ink</span></div>`;
    }
    settings.innerHTML=(displayOnly()?'<span class="ttg-students">Student Display</span>':'')+html;
    syncCover();
    if(displayOnly()&&active==='shade')settings.querySelector('input').oninput=e=>{
      shade=Number(e.target.value)/100;updateShade();syncCover();
    };
    if(active==='annotate'){
      settings.querySelector('input').oninput=e=>width=Number(e.target.value);
      syncAnnotation();
    }
    place();
  }
  function syncAnnotation(){
    stage.dataset.pen=pen;
    settings.style.setProperty('--ink',colors[hue]);
    for(const button of settings.querySelectorAll('[aria-pressed]')){
      const id=button.dataset.do;
      button.setAttribute('aria-pressed',id===pen||id==='color'+hue);
    }
    updateInkButtons();
  }
  function action(k){
    const effect=stage.lastChild;
    const restoreFocus=document.activeElement?.dataset.do===k&&document.activeElement.matches(':focus-visible');
    if(k.startsWith('color')){hue=Number(k.slice(5));if(active==='annotate'&&pen==='eraser')pen='pen'}
    if(k==='reveal'){
      const open=effect.classList.toggle('ttg-reveal');
      stage.style.pointerEvents=open?'none':'auto';
    }
    if(k==='edge')edge=(edge+1)%4;
    if(k==='cycle')effect.dispatchEvent(new Event('gadgetcycle'));
    if(k==='plus'||k==='minus'){
      const d=k==='plus'?1:-1;
      if(active==='shade')shade=limit(shade+d*.1,0,1);
      if(active==='spot')radius=limit(radius+d*4,6,48);
    }
    if(k==='reset'){
      if(active==='spot'){radius=19;effect.dispatchEvent(new Event('gadgetreset'))}
      else{shade=.5;edge=defaultShadeEdge}
    }
    if(['pen','eraser','marker'].includes(k))pen=k;
    if(k==='undo'&&lines.lastChild){redo.push(lines.lastChild);lines.lastChild.remove()}
    if(k==='redo'&&redo.length)lines.append(redo.pop());
    if(k==='clear'){lines.replaceChildren();redo=[]}
    // Keep the instrument elements mounted so the active pen can slide up.
    if(active==='annotate'){syncAnnotation();return}
    controls();
    if(restoreFocus)settings.querySelector('[data-do="'+k+'"]')?.focus({preventScroll:true});
  }
  function keydown(e){
    if(!panel||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    // Never reveal the class display when a teacher dismisses an editor or
    // uses normal board shortcuts. Covers change via explicit controls.
    if(displayOnly())return;
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      if(active){const was=active;choose('');expanded(true);panel.querySelector('[data-gadget="'+was+'"]').focus({preventScroll:true})}
      else{close();launcher.focus({preventScroll:true})}
      return;
    }
    const inside=panel.contains(e.target);
    if(inside&&e.code==='Space'){e.stopImmediatePropagation();return}
    if(!active||selected?.contains(e.target)||e.key==='Tab'||e.target.matches('input,textarea,[contenteditable=true]'))return;
    if((e.ctrlKey||e.metaKey)&&!['z','y'].includes(e.key.toLowerCase()))return;
    e.stopImmediatePropagation();
    if(inside&&e.key==='Enter')return;
    if(active==='annotate'&&(e.ctrlKey||e.metaKey)){
      e.preventDefault();action(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo');
    }
    if(active==='curtain'&&e.code==='Space'&&!e.repeat){e.preventDefault();action('reveal')}
    const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    if(x||y){
      e.preventDefault();
      if(active==='spot')stage.lastChild.dispatchEvent(new CustomEvent('gadgetarrow',{detail:{x,y}}));
      const delta=[-y,x,y,-x][edge];
      if(active==='shade'&&delta)action(delta>0?'plus':'minus');
      if(active==='focus')action('cycle');
    }
  }
  window.addEventListener('keydown',keydown,true);
  launcher.addEventListener('click',open);
  for(const event of ['teachertiles:accountchange','teachertiles:shopownershipchange','teachertiles:planchoices'])window.addEventListener(event,sync);
  function cover(){
    if(!stage||!coverActive())return null;
    return {active,edge,shade,radius,revealed:stage.lastChild.classList.contains('ttg-reveal')};
  }
  function restoreCover(saved){
    if(!saved||!premium())return;
    if(!panel)open({detail:1});
    if(!panel)return;
    choose(saved.active);
    edge=saved.edge;shade=saved.shade;radius=saved.radius;
    if(saved.active==='curtain'&&saved.revealed)action('reveal');
    controls();
    if(!displayOnly()){
      // Returning from a mirror must not animate a closed cover from open.
      stage.classList.add('ttg-restoring');
      void stage.offsetHeight;
      stage.classList.remove('ttg-restoring');
      expanded(false);
    }
  }
  window.TeacherTilesGadgets={close,premium,cover,restoreCover};
})();

;
const workspace=document.getElementById('workspace');
const snapDisabledIndicator=document.getElementById('snap-disabled-indicator');
const menu=document.getElementById('context-menu');
const settingsToggle=document.getElementById('settings-toggle');
const fullscreenToggle=document.getElementById('fullscreen-toggle');
const trashZone=document.getElementById('trash-zone');
const STICKER_Z_BASE=100000;
let tileZ=10,stickerZ=10,spawn={x:innerWidth/2,y:innerHeight/2},uid=0;
const selectedModules=new Set();


let boardChangeSuspended=0;
let boardChangeTimer=0;


const undoStack=[];
const redoStack=[];
const HISTORY_LIMIT=80;
let applyingHistory=false;


const FONT_OPTIONS=['inter','poppins','nunito','quicksand','oswald','lora','merriweather','playfair','caveat','phantom','lexend','pacifico','calibri'];

const UI_SFX_KEY='teachertiles-ui-sfx-muted';
const APP_PREFERENCES_KEY='teachertiles-app-preferences-v1';
const DEFAULT_APP_PREFERENCES=Object.freeze({
  uiMuted:false,
  masterVolume:100,
  uiVolume:100,
  scrollSpeed:100,
  defaultViewSize:100,
  language:'en',
  disableTileSnapping:false,
  defaultSplashOnly:false,
  alwaysShowTileDeleteButtons:false
});

const CLASS_ROSTERS_KEY='teachertiles-class-rosters-v1';
const classRostersStorageKey=()=>`${CLASS_ROSTERS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const STAR_CHART_LAST_CLASS_KEY='teachertiles-star-chart-last-class-v1';
const starChartLastClassStorageKey=()=>`${STAR_CHART_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const CLASS_METER_LAST_CLASS_KEY='teachertiles-class-meter-last-class-v1';
const classMeterLastClassStorageKey=()=>`${CLASS_METER_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const COLLECTIONS_LAST_CLASS_KEY='teachertiles-collections-last-class-v1';
const collectionsLastClassStorageKey=()=>`${COLLECTIONS_LAST_CLASS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const COLLECTION_ITEM_TYPES=new Set(['pompom','candy','star','jellybean','fruit','coin']);
const CLASS_LOGO_OPTIONS=Object.freeze([
  Object.freeze({symbol:'👥',label:'Class team'}),Object.freeze({symbol:'🌟',label:'Shining star'}),
  Object.freeze({symbol:'🚀',label:'Rocket'}),Object.freeze({symbol:'🦉',label:'Owl'}),
  Object.freeze({symbol:'🐯',label:'Tiger'}),Object.freeze({symbol:'🌈',label:'Rainbow'}),
  Object.freeze({symbol:'⚡',label:'Lightning'}),Object.freeze({symbol:'🏆',label:'Trophy'}),
  Object.freeze({symbol:'🧠',label:'Brain'}),Object.freeze({symbol:'🎨',label:'Art palette'}),
  Object.freeze({symbol:'🌱',label:'Growing plant'}),Object.freeze({symbol:'🐝',label:'Bee'})
]);


const PBIS_CLOUD_SAVE_INTERVAL=10*60*1000;
let pbisCloudSaveTimer=0;
let pbisCloudSaveScope='';
let encryptedClassSaveQueue=Promise.resolve();
const lastEncryptedClassSaveSignatureByScope=new Map();
const pendingEncryptedClassSaveSignatureByScope=new Map();

const pbisDirtyStorageKey=(scope=window.TeacherTilesClassScope||'local')=>`teachertiles-pbis-dirty:${scope}`;


window.addEventListener('pagehide',flushPbisCloudSave);

window.addEventListener('teachertiles:encryptedclassesloaded',event=>{
  const classes=Array.isArray(event.detail?.classes)?event.detail.classes:[];
  const scope=window.TeacherTilesClassScope||'local';
  const cloudSignature=JSON.stringify(classes);
  lastEncryptedClassSaveSignatureByScope.set(scope,cloudSignature);
  const localDirtySignature=localStorage.getItem(pbisDirtyStorageKey(scope));
  const localSnapshot=localStorage.getItem(classRostersStorageKey());
  if(localDirtySignature===cloudSignature)clearPbisLocalDirty(localDirtySignature,scope);
  else if(localDirtySignature&&localSnapshot!==null){
    const localClasses=readClassRosters();
    window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes:localClasses,source:'local-dirty'}}));
    queueEncryptedClassSave(localClasses,'pending PBIS stats');
    return;
  }
  localStorage.setItem(classRostersStorageKey(),JSON.stringify(classes));
  window.dispatchEvent(new CustomEvent('teachertiles:classeschange',{detail:{classes,source:'encrypted-cloud'}}));
});


const NAME_UI_MODULE_SELECTOR='.groupmaker-module,.lunchcount-module,.voting-module,.spinner-module';
document.addEventListener('pointerover',event=>{
  if(!(event.target instanceof Element))return;
  event.target.closest(NAME_UI_MODULE_SELECTOR)?.classList.remove('name-ui-force-hidden');
});
document.addEventListener('pointerout',event=>{
  if(!(event.target instanceof Element))return;
  const module=event.target.closest(NAME_UI_MODULE_SELECTOR);
  if(module&&!(event.relatedTarget instanceof Node&&module.contains(event.relatedTarget))){
    module.classList.add('name-ui-force-hidden');
  }
});




const STUDENT_VIEW_STATS_KEY='teachertiles-student-view-stats-v1';
const studentViewStatsStorageKey=()=>`${STUDENT_VIEW_STATS_KEY}:${window.TeacherTilesClassScope||'local'}`;
const PBIS_STUDENT_STAT_DEFINITIONS=Object.freeze([
  ...[['eggPoints','Egg Hatching','🥚','eggHatching'],['flowerPoints','Flower Pots','🌷','flowerPots']].map(([id,label,icon,key])=>Object.freeze({id,label,icon,studentOnly:true,description:label+' PBIS points',value:(roster,name)=>normalizePunchcardProgress(roster[key],roster.students).studentPoints[starChartStudentKey(name)]||0})),
  Object.freeze({
    id:'stars',
    label:'Stars',
    description:'Stars earned in Star Chart',
    wholeClassDescription:'Whole-class stars earned in Star Chart',
    icon:'★',
    value:(roster,name)=>normalizeStarChartCount(roster.starChart?.studentStars?.[starChartStudentKey(name)]),
    wholeClassValue:roster=>normalizeStarChartCount(roster.starChart?.wholeClassStars)
  }),
  Object.freeze({
    id:'punchcardPoints',
    label:'Punchcard Points',
    description:'Punchcards completed by this student',
    wholeClassDescription:'Whole-class Punchcards completed by this class',
    icon:'●',
    value:(roster,name)=>normalizePunchcardProgress(roster.punchcards,roster.students).studentPoints[starChartStudentKey(name)]||0,
    wholeClassValue:roster=>normalizePunchcardProgress(roster.punchcards,roster.students).wholeClassPoints
  }),
  Object.freeze({
    id:'raceWins',
    label:'Race Wins',
    description:'Racer finish-line wins earned by this student',
    icon:'🏁',
    studentOnly:true,
    value:(roster,name)=>normalizeRacerProgress(roster.racer,roster.students).studentWins[starChartStudentKey(name)]||0,
    wholeClassValue:()=>0
  }),
  Object.freeze({
    id:'meterWins',
    label:'Class Meter Wins',
    description:'Whole-class Class Meter fills',
    wholeClassDescription:'Times this class filled its Class Meter',
    icon:'🌡️',
    wholeClassOnly:true,
    value:()=>0,
    wholeClassValue:roster=>normalizeClassMeterProgress(roster.classMeter).wins
  }),
  Object.freeze({
    id:'jarsFilled',
    label:'Jars Filled',
    description:'Whole-class Collection Jars filled',
    wholeClassDescription:'Collection Jars filled by this class',
    icon:'🫙',
    wholeClassOnly:true,
    value:()=>0,
    wholeClassValue:roster=>normalizeCollectionProgress(roster.collectionJar).jarsFilled
  })
]);


if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupClassesStudents,{once:true});else setupClassesStudents();

const TRANSLATION_LANGUAGES=[
  {code:'en',name:'English',nativeName:'English',speech:'en-US'},
  {code:'es',name:'Spanish',nativeName:'Español',speech:'es-ES'},
  {code:'fr',name:'French',nativeName:'Français',speech:'fr-FR'},
  {code:'de',name:'German',nativeName:'Deutsch',speech:'de-DE'},
  {code:'it',name:'Italian',nativeName:'Italiano',speech:'it-IT'},
  {code:'pt',name:'Portuguese',nativeName:'Português',speech:'pt-BR'},
  {code:'zh-CN',name:'Chinese (Simplified)',nativeName:'中文（简体）',speech:'zh-CN'},
  {code:'ja',name:'Japanese',nativeName:'日本語',speech:'ja-JP'},
  {code:'ko',name:'Korean',nativeName:'한국어',speech:'ko-KR'},
  {code:'ar',name:'Arabic',nativeName:'العربية',speech:'ar-SA'},
  {code:'hi',name:'Hindi',nativeName:'हिन्दी',speech:'hi-IN'},
  {code:'ru',name:'Russian',nativeName:'Русский',speech:'ru-RU'},
  {code:'uk',name:'Ukrainian',nativeName:'Українська',speech:'uk-UA'},
  {code:'pl',name:'Polish',nativeName:'Polski',speech:'pl-PL'},
  {code:'nl',name:'Dutch',nativeName:'Nederlands',speech:'nl-NL'},
  {code:'tr',name:'Turkish',nativeName:'Türkçe',speech:'tr-TR'},
  {code:'vi',name:'Vietnamese',nativeName:'Tiếng Việt',speech:'vi-VN'},
  {code:'tl',name:'Filipino',nativeName:'Filipino',speech:'fil-PH'},
  {code:'ht',name:'Haitian Creole',nativeName:'Kreyòl ayisyen',speech:'ht-HT'},
  {code:'el',name:'Greek',nativeName:'Ελληνικά',speech:'el-GR'},
  {code:'he',name:'Hebrew',nativeName:'עברית',speech:'he-IL'},
  {code:'sv',name:'Swedish',nativeName:'Svenska',speech:'sv-SE'}
];
const APP_LANGUAGE_CODES=new Set(TRANSLATION_LANGUAGES.map(language=>language.code));


let appPreferences=readStoredAppPreferences();

applyTileDeleteVisibilityPreference();
let uiSfxMuted=appPreferences.uiMuted;
const uiSfxPrototype=new Audio('assets/ui/pop.mp3');
uiSfxPrototype.preload='auto';
const fireworksSfxPrototype=new Audio('assets/ui/tile-effect-fireworks.mp3');
fireworksSfxPrototype.preload='none';
const explosionSfxPrototype=new Audio('assets/ui/tile-effect-explosion.mp3');
explosionSfxPrototype.preload='none';
const slimeSfxPrototype=new Audio('assets/ui/tile-effect-slime.mp3');slimeSfxPrototype.preload='none';
const moneyConfettiSfxPrototype=new Audio('assets/ui/tile-effect-money-confetti.mp3');moneyConfettiSfxPrototype.preload='none';
const leavesSfxPrototype=new Audio('assets/ui/tile-effect-windy-leaves.wav');leavesSfxPrototype.preload='none';
const christmasLightsSfxPrototype=new Audio('assets/ui/tile-effect-christmas-lights.wav');christmasLightsSfxPrototype.preload='none';
const frostSfxPrototype=new Audio('assets/ui/tile-effect-frost.wav');frostSfxPrototype.preload='none';
const rainSfxPrototype=new Audio('assets/ui/tile-effect-rain.mp3');rainSfxPrototype.preload='none';
const smokeSfxPrototype=new Audio('assets/ui/tile-effect-smoke.mp3');smokeSfxPrototype.preload='none';
const lightningSfxPrototype=new Audio('assets/ui/tile-effect-lightning.mp3');
lightningSfxPrototype.preload='none';
const confettiSfxPrototype=new Audio('assets/ui/confetti-pop.mp3');
confettiSfxPrototype.preload='auto';
const confettiCelebrationSfxPrototype=new Audio('assets/ui/confetti-celebration.mp3');
confettiCelebrationSfxPrototype.preload='auto';
const moneySfxPrototype=new Audio('assets/ui/coin-drop.mp3');
moneySfxPrototype.preload='auto';
const starAwardSfxPrototype=new Audio('assets/ui/star-award.mp3');
starAwardSfxPrototype.preload='none';
const holePunchSfxPrototype=new Audio('assets/ui/hole-punch.mp3');
holePunchSfxPrototype.preload='auto';
const stickerPlaceSfxPrototype=new Audio('assets/ui/sticker-place.wav?v=20260904-2');
stickerPlaceSfxPrototype.preload='auto';


const DEFAULT_TILE_AUDIO_STATE=Object.freeze({enabled:true,volume:100});


window.TeacherTilesMasterAudioLevel=masterAudioLevel;
let boostAudioContext=null;const boostedMedia=new WeakMap();


window.TeacherTilesTileAudio=Object.freeze({
  mediaVolume:setBoostedMediaVolume,release:releaseBoostedMedia,
  level:tileAudioLevel,
  state:owner=>({...tileAudioState(owner)}),
  set:(owner,value,options)=>setTileAudioState(owner,value,options)
});


const classMeterFillSfxPrototype=new Audio('assets/ui/class-meter-fill.wav');
classMeterFillSfxPrototype.preload='auto';


document.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const target=e.target;
  if(!(target instanceof Element))return;
  if(target.closest('#settings-ui-sfx-toggle,.punchcard-hole,.piano-key,.module-delete,.squishy-canvas,.wid-bubbles [data-act=pop]'))return;
  const interactive=target.closest('button,[role="button"],input[type="checkbox"],input[type="radio"],select');
  if(interactive&&!interactive.disabled)playUiSfx('click',1,interactive.closest('.module'));
},true);


document.addEventListener('click',e=>{
  const t=e.target;
  if(!(t instanceof Element))return;
  if(t.closest('.collection-add,.collection-jar,.collection-canvas'))playUiSfx('collection',1,t.closest('.module'));
},true);

document.addEventListener('change',e=>{
  // Restoring saved slider values dispatches synthetic change events too.
  if(!e.isTrusted)return;
  const target=e.target;
  if(target instanceof HTMLInputElement&&target.type==='range')playUiSfx('click',1,target.closest('.module'));
},true);

// Pointer-clicked module controls should disappear again when the pointer leaves.
// Keyboard focus is preserved so the same controls remain accessible to tab users.
let lastUiInteractionWasKeyboard=false;
document.addEventListener('keydown',event=>{
  const typing=isTypingTarget(event.target)||isTypingTarget(document.activeElement);
  if(event.key==='Tab'||(event.key==='Enter'&&!typing)){
    lastUiInteractionWasKeyboard=true;
    document.body.classList.add('is-keyboard-navigation');
  }
},true);
document.addEventListener('pointerdown',event=>{
  lastUiInteractionWasKeyboard=false;
  document.body.classList.remove('is-keyboard-navigation');
},true);
document.addEventListener('pointerup',event=>{
  if(lastUiInteractionWasKeyboard||!(event.target instanceof Element))return;
  const control=event.target.closest('.customization-bar button,.lunchcount-inline-actions button');
  if(control instanceof HTMLElement)requestAnimationFrame(()=>control.blur());
},true);
document.addEventListener('change',event=>{
  if(lastUiInteractionWasKeyboard||!(event.target instanceof Element))return;
  const control=event.target.closest('.customization-bar input,.customization-bar select');
  if(control instanceof HTMLElement)requestAnimationFrame(()=>control.blur());
},true);

// Menu launchers use aria-expanded for their real open state. After a pointer
// closes a surface, release restored focus so the corner trays do not look active.
new MutationObserver(records=>{
  if(lastUiInteractionWasKeyboard)return;
  for(const record of records){
    const control=record.target;
    if(control instanceof HTMLElement&&control.matches('.workspace-control[aria-expanded="false"]')){
      requestAnimationFrame(()=>{
        if(!lastUiInteractionWasKeyboard&&control.matches(':focus'))control.blur();
      });
    }
  }
}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['aria-expanded']});

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const formatCountdown=s=>{s=Math.max(0,Math.ceil(s));const m=Math.floor(s/60),ss=s%60;return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`};

const APP_TRANSLATIONS={
  en:{
    'top.menu':'Menu','top.settings':'Settings','top.help':'Help','top.news':'News','top.fullscreen':'Fullscreen','top.profile':'Profile & Tools','top.themes':'Themes','top.stickers':'Stickers','top.shop':'Shop','top.boards':'Boards',
    'warning.signin':'Sign-in to save your board & more!','hint.addTile':'Right-click anywhere to add a tile',
    'boards.title':'Boards','boards.back':'Back to Board','boards.loading':'Loading boards…',
    'context.addTile':'Add Tile','context.all':'TILES','context.search':'Search tiles...','context.none':'No tiles found','context.try':'Try another search.',
    'context.cat.text':'TEXT','context.cat.media':'MEDIA','context.cat.tools':'TOOLS','context.cat.language':'LANGUAGE','context.cat.geography':'GEOGRAPHY','context.cat.accessibility':'ACCESSIBILITY','context.cat.time':'TIME','context.cat.audio':'AUDIO','context.cat.games':'GAMES','context.cat.noisemeters':'NOISE METERS','context.cat.literacy':'LITERACY','context.cat.math':'MATH','context.cat.science':'SCIENCE','context.cat.planning':'PLANNING','context.cat.pbis':'PBIS','context.cat.sel':'SEL','context.cat.classconnect':'CLASS CONNECT','context.cat.favorites':'FAVORITES','context.cat.basics':'BASICS',
    'settings.eyebrow':'TEACHERTILES','settings.title':'Settings & Help','settings.tab.settings':'Settings','settings.tab.help':'Help','settings.tab.news':'Community','settings.tab.announcements':'Updates','settings.tab.contact':'Contact Us','settings.tab.terms':'Terms & Conditions',
    'settings.preferences.kicker':'Preferences','settings.preferences.title':'Make TeacherTiles yours.','settings.preferences.copy':'These preferences are stored with the current board and sync in the same autosave.',
    'settings.sound.title':'Sound','settings.sound.copy':'Control TeacherTiles audio.','settings.mute.title':'Mute UI Sounds','settings.mute.copy':'Silence button clicks and interface effects.',
    'settings.masterVolume.title':'Master Volume','settings.masterVolume.copy':'Controls the overall volume of all TeacherTiles audio.','settings.volume.title':'UI Volume','settings.volume.copy':'Adjust the volume of interface sound effects.',
    'settings.board.title':'Board','settings.board.copy':'Tune how the canvas feels while you work.','settings.scroll.title':'Scroll Speed','settings.scroll.copy':'Changes mouse-wheel zoom and shelf scrolling sensitivity.',
    'settings.view.title':'Default View Size','settings.view.copy':'Sets your working zoom and the starting size for new boards.',
    'settings.deleteButtons.title':'Always Show Tile Options','settings.deleteButtons.copy':'Show tabbing, fullscreen, pin, and delete controls whenever you hover over a tile, instead of only near its corners.',
    'settings.language.title':'Language','settings.language.copy':'Choose the language used by TeacherTiles menus and controls.','settings.language.interface':'Interface Language','settings.language.note':'Your tile content is never translated or changed.',
    'settings.save.note':'Preference changes join the current board’s normal autosave—no extra Firestore save system.',
    'help.kicker':'HELP CENTER','help.title':'TeacherTiles Controls at a Glance','help.copy':'Keyboard shortcuts and mouse controls for moving quickly around your board.',
    'help.search':'Help search — coming soon','help.comingSoon':'COMING SOON','help.keyboard.title':'Keyboard Shortcuts','help.keyboard.copy':'Shortcuts are ignored while you are actively typing when appropriate.',
    'help.key.selectAll':'Select all tiles and stickers; press again to clear.','help.key.copy':'Copy the current board selection.','help.key.paste':'Paste copied tiles or stickers.','help.key.duplicate':'Duplicate the current selection.',
    'help.key.undo':'Undo the latest board action.','help.key.redo':'Redo an undone action. Ctrl/⌘ + Shift + Z also works.','help.key.delete':'Delete only the selected tile or sticker—even when it belongs to a snapped group.','help.key.arrows':'Navigate around the board.','help.key.noSnap':'Temporarily disable tile snapping while you drag.','help.key.frames':'Hold F to open Board Frames, capture views, and jump between saved areas.','help.key.escape':'Exit text editing or close the active overlay/menu.',
    'help.mouse.title':'Mouse & Trackpad','help.mouse.copy':'The board is designed to stay fast without switching tools.',
    'help.mouse.pan.title':'Pan the Board','help.mouse.pan.copy':'Left-drag empty board space or middle-mouse drag anywhere on the board.',
    'help.mouse.select.title':'Group Select','help.mouse.select.copy':'Hold Shift and left-drag empty space to draw a selection box.',
    'help.mouse.menu.title':'Add Tiles','help.mouse.menu.copy':'Right-click empty board space to open the Add Tile menu.',
    'help.mouse.zoom.title':'Zoom','help.mouse.zoom.copy':'Scroll over the board for fast zoom. Hold Shift while scrolling for precise 1% steps.',
    'help.mouse.move.title':'Move Tiles','help.mouse.move.copy':'Drag anywhere on a tile that is not an active button, slider, canvas, or other control.',
    'help.mouse.snap.title':'Snap & Group','help.mouse.snap.copy':'Place one tile against another to snap them into a group. Grouped tiles move together and share one layer.',
    'help.mouse.tug.title':'Hold, Then Tug','help.mouse.tug.copy':'Press and hold a grouped tile until it shakes, then pull through the resistance to detach and move it independently.',
    'help.mouse.text.title':'Edit Text','help.mouse.text.copy':'Double-click a text field to type. Click away from it to leave text-edit mode.',
    'help.mouse.sticker.title':'Transform Stickers','help.mouse.sticker.copy':'Use corner handles to resize and the round handle to rotate. Hold Shift while rotating to snap by 15°.',
    'help.mouse.trash.title':'Delete by Dragging','help.mouse.trash.copy':'Drag any snapped tile into the trash at the top of the board to delete its entire group.',
    'help.mouse.clear.title':'Clear Selection','help.mouse.clear.copy':'Click outside the current selection to deselect it.',
    'help.tutorial.kicker':'GUIDES','help.tutorial.title':'Watch a Board Walkthrough','help.tutorial.copy':'Choose a Mouse & Trackpad card above to watch a short demonstration with step-by-step instructions.',
    'profile.eyebrow':'TEACHERTILES ACCOUNT','profile.title':'Profile','profile.checking':'Checking your account…','profile.welcome':'WELCOME','profile.signinTitle':'Sign in to TeacherTiles','profile.signinCopy':'Log in to an account to save your TileSets, purchase optional cosmetics, access the full app, and explore all that TeacherTiles has to offer.','profile.google':'Continue with Google','profile.signedIn':'SIGNED IN','profile.coins':'COINS','profile.balance':'Account balance','profile.connectedTitle':'Your profile is connected.','profile.connectedCopy':'This account will be used for your saved TeacherTiles boards and account data.','profile.signout':'Sign out',
    'shop.title':'Shop','shop.coins':'Coins','shop.kicker':'MAKE IT YOURS','shop.customize':'Collections','shop.browse':'Browse visual packs made for TeacherTiles.','shop.collection':'COLLECTION','shop.themeCopy':'Color & board styles','shop.stickerPacks':'Sticker Packs','shop.stickerCopy':'Decorate your workspace','shop.coming':'COMING SOON','shop.tilePacks':'Tile Skins','shop.tileCopy':'Cosmetic Tile Skins','shop.comingTitle':'Coming Soon','shop.extras':'Extras','shop.extrasCopy':'More ways to customize',
    'boards.new':'New Board','boards.delete':'Delete board','boards.create':'Create new blank board'
  },
  es:{
    'top.menu':'Menú','top.settings':'Ajustes','top.help':'Ayuda','top.news':'Noticias','top.fullscreen':'Pantalla completa','top.profile':'Perfil y herramientas','top.themes':'Temas','top.stickers':'Pegatinas','top.shop':'Tienda','top.boards':'Tableros',
    'warning.signin':'¡Inicia sesión para guardar tu tablero y mucho más!','hint.addTile':'Haz clic derecho en cualquier lugar para añadir un tile',
    'boards.title':'Tableros','boards.back':'Volver al tablero','boards.loading':'Cargando tableros…',
    'context.addTile':'Añadir tile','context.all':'TILES','context.search':'Buscar tiles...','context.none':'No se encontraron tiles','context.try':'Prueba otra búsqueda.',
    'context.cat.text':'TEXTO','context.cat.media':'MULTIMEDIA','context.cat.tools':'HERRAMIENTAS','context.cat.language':'IDIOMAS','context.cat.geography':'GEOGRAFÍA','context.cat.accessibility':'ACCESIBILIDAD','context.cat.time':'TIEMPO','context.cat.audio':'AUDIO','context.cat.games':'JUEGOS','context.cat.noisemeters':'MEDIDORES DE RUIDO','context.cat.literacy':'LECTOESCRITURA','context.cat.math':'MATEMÁTICAS','context.cat.science':'CIENCIAS','context.cat.planning':'PLANIFICACIÓN','context.cat.pbis':'PBIS','context.cat.sel':'SEL','context.cat.classconnect':'CLASS CONNECT','context.cat.favorites':'FAVORITES','context.cat.basics':'BASICS',
    'settings.eyebrow':'TEACHERTILES','settings.title':'Ajustes y ayuda','settings.tab.settings':'Ajustes','settings.tab.help':'Ayuda','settings.tab.news':'Comunidad','settings.tab.announcements':'Actualizaciones','settings.tab.contact':'Contáctanos','settings.tab.terms':'Términos y condiciones',
    'settings.preferences.kicker':'Preferencias','settings.preferences.title':'Haz TeacherTiles a tu manera.','settings.preferences.copy':'Estas preferencias se guardan con el tablero actual y se sincronizan en el mismo autoguardado.',
    'settings.sound.title':'Sonido','settings.sound.copy':'Controla el audio de TeacherTiles.','settings.mute.title':'Silenciar sonidos de la interfaz','settings.mute.copy':'Silencia los clics de botones y los efectos de la interfaz.',
    'settings.masterVolume.title':'Volumen maestro','settings.masterVolume.copy':'Controla el volumen general de todo el audio de TeacherTiles.','settings.volume.title':'Volumen de la interfaz','settings.volume.copy':'Ajusta el volumen de los efectos de sonido de la interfaz.',
    'settings.board.title':'Tablero','settings.board.copy':'Ajusta cómo se siente el lienzo mientras trabajas.','settings.scroll.title':'Velocidad de desplazamiento','settings.scroll.copy':'Cambia la sensibilidad del zoom con la rueda y del desplazamiento de las estanterías.',
    'settings.view.title':'Tamaño de vista predeterminado','settings.view.copy':'Define el zoom de trabajo y el tamaño inicial de los tableros nuevos.',
    'settings.deleteButtons.title':'Mostrar siempre las opciones del tile','settings.deleteButtons.copy':'Mantiene visibles los controles de pantalla completa, fijar y eliminar en cada tile en vez de mostrarlos solo cerca de la esquina superior derecha.',
    'settings.language.title':'Idioma','settings.language.copy':'Elige el idioma de los menús y controles de TeacherTiles.','settings.language.interface':'Idioma de la interfaz','settings.language.note':'El contenido de tus tiles nunca se traduce ni se modifica.',
    'settings.save.note':'Los cambios de preferencias se incluyen en el autoguardado normal del tablero; no usan un sistema adicional de Firestore.',
    'help.kicker':'CENTRO DE AYUDA','help.title':'Controles de TeacherTiles de un vistazo.','help.copy':'Atajos de teclado y controles del ratón para moverte rápidamente por tu tablero.',
    'help.search':'Búsqueda de ayuda — próximamente','help.comingSoon':'PRÓXIMAMENTE','help.keyboard.title':'Atajos de teclado','help.keyboard.copy':'Los atajos se ignoran cuando estás escribiendo, cuando corresponde.',
    'help.key.selectAll':'Selecciona todos los tiles y pegatinas; vuelve a pulsar para limpiar la selección.','help.key.copy':'Copia la selección actual del tablero.','help.key.paste':'Pega tiles o pegatinas copiados.','help.key.duplicate':'Duplica la selección actual.',
    'help.key.undo':'Deshace la última acción del tablero.','help.key.redo':'Rehace una acción deshecha. Ctrl/⌘ + Shift + Z también funciona.','help.key.delete':'Elimina solo el tile o la pegatina seleccionada, incluso si pertenece a un grupo acoplado.','help.key.arrows':'Navega por el tablero.','help.key.noSnap':'Desactiva temporalmente el acoplamiento mientras arrastras un tile.','help.key.frames':'Mantén F para abrir Marcos del tablero, guardar vistas y saltar entre áreas guardadas.','help.key.escape':'Sale de la edición de texto o cierra el menú/superposición activo.',
    'help.mouse.title':'Ratón y trackpad','help.mouse.copy':'El tablero está diseñado para trabajar rápido sin cambiar de herramienta.',
    'help.mouse.pan.title':'Mover el tablero','help.mouse.pan.copy':'Arrastra con clic izquierdo un espacio vacío o arrastra con el botón central en cualquier parte del tablero.',
    'help.mouse.select.title':'Selección de grupo','help.mouse.select.copy':'Mantén Shift y arrastra con clic izquierdo un espacio vacío para dibujar un área de selección.',
    'help.mouse.menu.title':'Añadir tiles','help.mouse.menu.copy':'Haz clic derecho en un espacio vacío para abrir el menú Añadir tile.',
    'help.mouse.zoom.title':'Zoom','help.mouse.zoom.copy':'Desplázate sobre el tablero para usar el zoom rápido. Mantén Shift mientras te desplazas para ajustar en pasos precisos del 1 %.',
    'help.mouse.move.title':'Mover tiles','help.mouse.move.copy':'Arrastra cualquier parte de un tile que no sea un botón, deslizador, lienzo u otro control activo.',
    'help.mouse.snap.title':'Acoplar y agrupar','help.mouse.snap.copy':'Coloca un tile junto a otro para acoplarlos en un grupo. Los tiles agrupados se mueven juntos y comparten una capa.',
    'help.mouse.tug.title':'Mantener y tirar','help.mouse.tug.copy':'Mantén pulsado un tile agrupado hasta que tiemble y luego tira venciendo la resistencia para separarlo y moverlo de forma independiente.',
    'help.mouse.text.title':'Editar texto','help.mouse.text.copy':'Haz doble clic en un campo de texto para escribir. Haz clic fuera para salir del modo de edición.',
    'help.mouse.sticker.title':'Transformar pegatinas','help.mouse.sticker.copy':'Usa las esquinas para cambiar el tamaño y el control circular para rotar. Mantén Shift para ajustar la rotación en pasos de 15°.',
    'help.mouse.trash.title':'Eliminar arrastrando','help.mouse.trash.copy':'Arrastra cualquier tile acoplado a la papelera de la esquina para eliminar todo su grupo.',
    'help.mouse.clear.title':'Limpiar selección','help.mouse.clear.copy':'Haz clic fuera de la selección actual para deseleccionarla.',
    'help.tutorial.kicker':'GUÍAS','help.tutorial.title':'Próximamente habrá más tutoriales.','help.tutorial.copy':'Esta página tendrá guías paso a paso, recorridos de funciones y ayuda con búsqueda.',
    'profile.eyebrow':'CUENTA DE TEACHERTILES','profile.title':'Perfil','profile.checking':'Comprobando tu cuenta…','profile.welcome':'BIENVENIDO','profile.signinTitle':'Inicia sesión en TeacherTiles','profile.signinCopy':'Inicia sesión en una cuenta para guardar tus TileSets, comprar cosméticos opcionales, acceder a toda la aplicación y descubrir todo lo que TeacherTiles ofrece.','profile.google':'Continuar con Google','profile.signedIn':'SESIÓN INICIADA','profile.coins':'MONEDAS','profile.balance':'Saldo de la cuenta','profile.connectedTitle':'Tu perfil está conectado.','profile.connectedCopy':'Esta cuenta se usará para tus tableros guardados de TeacherTiles y los datos de tu cuenta.','profile.signout':'Cerrar sesión',
    'shop.title':'Tienda','shop.coins':'Monedas','shop.kicker':'HAZLO TUYO','shop.customize':'Colecciones','shop.browse':'Explora paquetes visuales creados para TeacherTiles.','shop.collection':'COLECCIÓN','shop.themeCopy':'Colores y estilos de tablero','shop.stickerPacks':'Paquetes de pegatinas','shop.stickerCopy':'Decora tu espacio de trabajo','shop.coming':'PRÓXIMAMENTE','shop.tilePacks':'Aspectos de tiles','shop.tileCopy':'Aspectos cosméticos para tiles','shop.comingTitle':'Próximamente','shop.extras':'Extras','shop.extrasCopy':'Más formas de personalizar',
    'boards.new':'Nuevo tablero','boards.delete':'Eliminar tablero','boards.create':'Crear un tablero nuevo en blanco'
  }
};

const CONTEXT_MODULE_TRANSLATIONS={
  en:{
    sticky:['Sticky Note','Write and format notes'],textbubble:['Text Bubble','Simple scalable text display'],todo:['To-Do','Build a customizable checklist'],visualschedule:['Visual Schedule','Build a picture-based daily schedule'],lessonplannertile:['Lesson Planner','Show today’s or this week’s lesson plans'],
    image:['Image','Display an image on the board'],youtube:['YouTube','Play a YouTube video'],windowshare:['Window Share','Share a tab, window, or screen'],timer:['Visual Timer','Shape-based progress timer'],
    dice:['Dice','Roll one to four dice'],seatingchart:['Seating Chart','Arrange your class and randomize seats'],fishtank:['Fish Tank','A quiet classroom brings more fish'],quietcritters:['Quiet Critters','Magical forest visitors appear when the room stays quiet'],chime:['Chime','Ring a meditation chime'],meditation:['Meditation','Follow a calming light as you breathe in and out'],transitionbell:['Transition Bell','Ring a classroom transition bell'],popsiclesticks:['Popsicle Sticks','Draw random student names from a cup'],
    interactive:['Interactive Timers','Hourglass, candle, rocket, and sunflower'],clock:['Clock','Current time display'],date:['Date','Today’s date in your chosen style'],calendar:['Calendar','Events, birthdays, holidays, and months'],
    stopwatch:['Stopwatch','Count up with lap times'],progressbar:['Progress Bar','Fill toward a set end time'],draw:['Draw','Draw freely across the board'],imagesearch:['Image Search','Find images and drag them onto the board'],dictionary:['Dictionary','Look up complete word entries'],translation:['Translation','Translate typed or spoken language'],attendance:['Attendance','Move student magnets for attendance check-ins'],writinglines:['Writing Lines','Handwriting practice template'],
    abc:['ABC','Animated alphabet flashcards'],numberflashcards:['Number Flashcards','Animated number cards from 1 to 100'],cvcword:['CVC Word','Random animated CVC flashcards'],highfrequency:['High Frequency Words','Grade-level animated word flashcards'],robothfw:['Robot HFW','Blast flying robots carrying sight words'],customflashcards:['Custom Flashcards','Create reusable text and image card sets'],wordweb:['Word Web','Connect related words around a central idea'],venndiagram:['Venn Diagrams','Compare ideas with editable, draggable sets'],essentialquestion:['Essential Question','Display a quoted essential question with an optional subheading'],shapes:['Shapes','Explore sides, vertices, and shape facts'],numberline:['Number Line','Interactive expandable number line'],
    hundredschart:['Hundreds Chart','Hide, reveal, and highlight 1–100'],tenframes:['Ten Frames','Build quantities with draggable counters'],ruler:['Ruler','Measure with draggable ruler points'],calculator:['Calculator','Basic classroom calculator'],
    grapher:['Graphing Tool','Plot points and graph equations'],tablemaker:['Table Maker','Turn your data into animated charts'],tallychart:['Tally Chart','Count and compare results in real time'],periodictable:['Periodic Table','Explore all 118 elements'],money:['Money','Drag money manipulatives and total them'],noise:['Noise Meter','Live microphone sound level'],
    collections:['Collections','Fill a class reward jar together'],prizeboard:['Prize Board','Create and redeem student or whole-class rewards'],pbisconsole:['PBIS Console','Manage every tracked PBIS stat in one place'],punchcards:['Punchcards','Punch reward cards for students or the whole class'],racer:['Racer','Move student racers toward the finish line'],meter:['Meter','Fill a thermometer or square meter toward your own goal'],stoplight:['Stoplight','Use a stoplight for various visual cues'],starchart:['Star Chart','Award stars to a class or individual students'],classmeter:['Class Meter','Hold to fill a whole-class reward meter'],classvsclass:['Class vs Class','Coming soon: class incentive competitions'],spinner:['Spinner','Spin a wheel to pick a name'],groupmaker:['Group Maker','Shuffle students into balanced groups'],
    lunchcount:['Lunch Count','Tally lunches or sort student names'],voting:['Polls','Tally votes or sort student names'],ambiencevideo:['Ambience Video','Campfire, fireplace, and aquarium scenes'],hangman:['Hangman','Guess the hidden word'],
    wordypuzzle:['Wordy Puzzle','Guess the teacher’s secret word'],minesweeper:['Minesweeper','Clear every safe square without hitting a mine'],boombox:['Soundscapes','Loop classroom soundscapes'],
    livecaption:['Live Captions','Display speech as clear, readable text'],voicememo:['Voice Memos','Record and replay short audio notes'],photobooth:['Photobooth','Take filtered photos with your camera'],backgroundremover:['Background Remover','Remove image backgrounds and save transparent cutouts'],mirror:['Mirror','Use the camera as a classroom mirror'],
    weather:['Weather','Compare current weather for several places'],weatherwheel:['Weather Wheel','Point to today’s weather'],seasonwheel:['Season Wheel','Explore spring, summer, fall, and winter'],temperature:['Temperature','Display the outdoor temperature your way'],worldmap:['World Map','Explore countries, continents, and hemispheres'],compass:['Compass','Explore directions and compass parts']
  },
  es:{
    sticky:['Nota adhesiva','Escribe y da formato a notas'],textbubble:['Burbuja de texto','Texto simple que se adapta de tamaño'],todo:['Lista de tareas','Crea una lista personalizable'],visualschedule:['Horario visual','Crea un horario diario con imágenes'],lessonplannertile:['Planificador de lecciones','Muestra los planes de hoy o de esta semana'],
    image:['Imagen','Muestra una imagen en el tablero'],youtube:['YouTube','Reproduce un video de YouTube'],windowshare:['Compartir ventana','Comparte una pestaña, ventana o pantalla'],timer:['Temporizador visual','Temporizador de progreso con formas'],
    dice:['Dados','Lanza de uno a cuatro dados'],seatingchart:['Plano de asientos','Organiza los asientos de tu clase'],fishtank:['Acuario','El silencio atrae más peces'],quietcritters:['Criaturas silenciosas','Visitantes mágicos aparecen cuando el salón está en silencio'],chime:['Campanilla','Haz sonar una campanilla de meditación'],meditation:['Meditación','Sigue una luz relajante al inhalar y exhalar'],transitionbell:['Campana de transición','Haz sonar una campana de transición del aula'],popsiclesticks:['Palitos de helado','Saca nombres de estudiantes al azar de un vaso'],
    interactive:['Temporizadores interactivos','Reloj de arena, vela, cohete y girasol'],clock:['Reloj','Muestra la hora actual'],date:['Fecha','La fecha de hoy en el estilo que elijas'],calendar:['Calendario','Eventos, cumpleaños, días festivos y meses'],
    stopwatch:['Cronómetro','Cuenta el tiempo con vueltas'],progressbar:['Barra de progreso','Avanza hasta una hora final'],draw:['Dibujar','Dibuja libremente por el tablero'],imagesearch:['Buscar imágenes','Busca imágenes y arrástralas al tablero'],dictionary:['Diccionario','Busca entradas completas de palabras'],translation:['Traducción','Traduce texto escrito o hablado'],attendance:['Asistencia','Mueve los imanes de estudiantes de Inicio a Presente'],writinglines:['Líneas de escritura','Plantilla para practicar la escritura'],
    abc:['ABC','Tarjetas animadas del alfabeto'],numberflashcards:['Tarjetas numéricas','Tarjetas animadas del 1 al 100'],cvcword:['Palabra CVC','Tarjetas animadas de palabras CVC'],highfrequency:['Palabras de alta frecuencia','Tarjetas animadas por nivel'],robothfw:['Robot HFW','Explota robots voladores con palabras de uso frecuente'],customflashcards:['Tarjetas personalizadas','Crea colecciones reutilizables con texto e imágenes'],wordweb:['Red de palabras','Conecta palabras relacionadas alrededor de una idea central'],venndiagram:['Diagramas de Venn','Compara ideas con conjuntos editables y arrastrables'],essentialquestion:['Pregunta esencial','Muestra una pregunta esencial entre comillas con un subtítulo opcional'],shapes:['Figuras','Explora lados, vértices y datos geométricos'],numberline:['Recta numérica','Recta numérica interactiva y ampliable'],
    hundredschart:['Tabla del 100','Oculta, revela y resalta del 1 al 100'],tenframes:['Marcos de diez','Construye cantidades con fichas arrastrables'],ruler:['Regla','Mide con puntos de regla arrastrables'],calculator:['Calculadora','Calculadora básica para el aula'],
    grapher:['Herramienta de gráficas','Traza puntos y grafica ecuaciones'],tablemaker:['Creador de tablas','Convierte tus datos en gráficas animadas'],tallychart:['Tabla de conteo','Cuenta y compara resultados en tiempo real'],periodictable:['Tabla periódica','Explora los 118 elementos'],money:['Dinero','Arrastra manipulativos de dinero y calcula el total'],noise:['Detector de ruido','Nivel de sonido en vivo con micrófono'],
    collections:['Colecciones','Llena en grupo el frasco de recompensas de la clase'],prizeboard:['Tablero de premios','Crea y canjea recompensas individuales o para toda la clase'],pbisconsole:['Consola PBIS','Administra todas las estadísticas PBIS en un solo lugar'],punchcards:['Tarjetas de puntos','Completa tarjetas para estudiantes o toda la clase'],racer:['Carrera','Mueve a los estudiantes hacia la meta'],meter:['Medidor','Llena un termómetro o medidor cuadrado hacia tu propia meta'],stoplight:['Semáforo','Señal visual de SIGUE, ESCUCHA y ALTO'],starchart:['Tabla de estrellas','Otorga estrellas a la clase o a estudiantes'],classmeter:['Medidor de clase','Mantén pulsado para llenar una meta de toda la clase'],classvsclass:['Clase contra clase','Próximamente: competencias de incentivos'],spinner:['Ruleta','Gira una ruleta para elegir un nombre'],groupmaker:['Creador de grupos','Mezcla estudiantes en grupos equilibrados'],
    lunchcount:['Conteo de almuerzo','Cuenta almuerzos u organiza nombres'],voting:['Votación','Cuenta votos u organiza nombres'],ambiencevideo:['Video ambiente','Escenas de fogata, chimenea y acuario'],hangman:['Ahorcado','Adivina la palabra oculta'],
    wordypuzzle:['Rompecabezas de palabras','Adivina la palabra secreta del docente'],minesweeper:['Buscaminas','Despeja cada casilla segura sin tocar una mina'],boombox:['Paisajes sonoros','Repite paisajes sonoros del aula'],
    livecaption:['Subtítulos en vivo','Muestra el habla como texto claro y legible'],voicememo:['Notas de voz','Graba y reproduce notas de audio cortas'],photobooth:['Fotomatón','Toma fotos con filtros usando tu cámara'],backgroundremover:['Quitar fondo','Elimina fondos de imágenes y guarda recortes transparentes'],mirror:['Espejo','Usa la cámara como espejo del aula'],
    weather:['Clima','Compara el clima actual de varios lugares'],weatherwheel:['Rueda del clima','Señala el clima de hoy'],seasonwheel:['Rueda de estaciones','Explora primavera, verano, otoño e invierno'],temperature:['Temperatura','Muestra la temperatura exterior a tu manera'],worldmap:['Mapa mundial','Explora países, continentes y hemisferios'],compass:['Brújula','Explora direcciones y partes de la brújula']
  }
};

const runtimeInterfaceTranslations={};
const interfaceTranslationRequests=new Map();
const INTERFACE_TRANSLATION_CACHE_VERSION='v5';


window.TeacherTilesPreferences={
  get(){return boardPreferenceSnapshot()},
  apply(value,options){return applyAppPreferences(value,options)},
  t:translateAppText
};
window.TeacherTilesI18n={t:translateAppText,get language(){return appPreferences.language},apply:applyAppLanguage};


setupSettingsHub();

const BOARD_WIDTH=12000;
const BOARD_HEIGHT=8000;
const boardCamera={x:0,y:0,scale:1};
const BOARD_MIN_ZOOM=.35;
const BOARD_MAX_ZOOM=1.8;
const BOARD_OVERSCROLL=120;
const zoomIndicator=document.getElementById('zoom-indicator');
const boardMinimap=document.getElementById('board-minimap');
const boardMinimapCanvas=document.getElementById('board-minimap-canvas');
const boardFrameMenu=document.getElementById('board-frame-menu');
const boardFrameCapture=document.getElementById('board-frame-capture');
const boardFrameList=document.getElementById('board-frame-list');
const boardFrameEmpty=document.getElementById('board-frame-empty');
const boardFrameCount=document.getElementById('board-frame-count');
const BOARD_FRAME_LIMIT=5;
let boardFrames=[];
let boardFrameKeyHeld=false;
let boardFrameCloseTimer=0;
let boardFrameJumpTimer=0;
let boardFrameDragId='';
let zoomIndicatorTimer=0;
let boardZoomIntentPercent=100;
let boardZoomWheelAt=0;
let boardZoomPrecision=false;
let boardMinimapShowTimer=0;
let boardMinimapHideTimer=0;
let boardMinimapFrame=0;


boardFrameList?.addEventListener('dragover',event=>{
  if(!boardFrameDragId)return;
  event.preventDefault();
  if(event.dataTransfer)event.dataTransfer.dropEffect='move';
  const dragged=boardFrameList.querySelector(`.board-frame-row[data-frame-id="${CSS.escape(boardFrameDragId)}"]`);
  const target=event.target instanceof Element?event.target.closest('.board-frame-row'):null;
  boardFrameList.querySelectorAll('.board-frame-row').forEach(item=>item.classList.remove('is-drop-before','is-drop-after'));
  if(!dragged||!target||target===dragged||!boardFrameList.contains(target))return;
  const rect=target.getBoundingClientRect();
  const after=event.clientY>rect.top+rect.height/2;
  target.classList.add(after?'is-drop-after':'is-drop-before');
  if(after)target.after(dragged);else target.before(dragged);
});

boardFrameList?.addEventListener('drop',event=>{
  if(!boardFrameDragId)return;
  event.preventDefault();
  const ids=[...boardFrameList.querySelectorAll('.board-frame-row')].map(row=>row.dataset.frameId).filter(Boolean);
  const byId=new Map(boardFrames.map(frame=>[frame.id,frame]));
  const reordered=ids.map(id=>byId.get(id)).filter(Boolean);
  if(reordered.length===boardFrames.length){
    const changed=reordered.some((frame,index)=>frame!==boardFrames[index]);
    boardFrames=reordered;
    if(changed)persistBoardFrameChange('board-frame-reorder');
  }
  boardFrameDragId='';
  renderBoardFrames();
});

boardFrameCapture?.addEventListener('click',()=>{
  if(boardFrames.length>=BOARD_FRAME_LIMIT)return;
  const center=screenToBoard(innerWidth/2,innerHeight/2);
  boardFrames.push({
    id:`frame-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,
    name:nextBoardFrameName(),
    centerX:center.x,
    centerY:center.y,
    scale:boardCamera.scale
  });
  renderBoardFrames();
  persistBoardFrameChange('board-frame-capture');
});

boardFrameMenu?.addEventListener('pointerenter',()=>clearTimeout(boardFrameCloseTimer));
boardFrameMenu?.addEventListener('pointerleave',()=>scheduleBoardFrameMenuClose(120));
boardFrameMenu?.addEventListener('focusin',()=>clearTimeout(boardFrameCloseTimer));
boardFrameMenu?.addEventListener('focusout',()=>scheduleBoardFrameMenuClose(120));


window.addEventListener('keydown',event=>{
  const isFrameKey=event.code==='KeyF'||String(event.key||'').toLowerCase()==='f';
  if(!isFrameKey||event.ctrlKey||event.metaKey||event.altKey)return;
  const boardsView=document.getElementById('boards-view');
  if(boardsView&&!boardsView.hidden)return;
  const target=event.target instanceof Element?event.target:null;
  if(isVisibleTypingTarget(target)||isVisibleTypingTarget(document.activeElement))return;
  event.preventDefault();
  event.stopPropagation();
  if(event.repeat)return;
  boardFrameKeyHeld=true;
  openBoardFrameMenu();
},{capture:true});

window.addEventListener('keyup',event=>{
  const isFrameKey=event.code==='KeyF'||String(event.key||'').toLowerCase()==='f';
  if(!isFrameKey)return;
  boardFrameKeyHeld=false;
  scheduleBoardFrameMenuClose(120);
},{capture:true});

window.addEventListener('blur',()=>resetBoardFrameHotkey());
window.addEventListener('pageshow',()=>resetBoardFrameHotkey({blurTypingFocus:true}));
window.addEventListener('teachertiles:boardloaded',()=>{
  // Board setup can queue focus() calls while restoring tiles. The boardloaded
  // event is dispatched on the next animation frame after restore, so clearing
  // typing focus here removes restore-created focus without affecting normal use.
  resetBoardFrameHotkey({blurTypingFocus:true});
});

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!boardFrameMenu?.hidden)closeBoardFrameMenu({force:true});
},{capture:true});

renderBoardFrames();


boardMinimapCanvas?.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  event.preventDefault();
  clearTimeout(boardMinimapHideTimer);
  boardMinimap?.classList.add('is-dragging');
  boardMinimapCanvas.setPointerCapture(event.pointerId);
  centerBoardFromMinimapPointer(event);
  const move=next=>centerBoardFromMinimapPointer(next);
  const end=()=>{
    boardMinimap?.classList.remove('is-dragging');
    boardMinimapCanvas.removeEventListener('pointermove',move);
    boardMinimapCanvas.removeEventListener('pointerup',end);
    boardMinimapCanvas.removeEventListener('pointercancel',end);
    scheduleBoardMinimapHide(1300);
  };
  boardMinimapCanvas.addEventListener('pointermove',move);
  boardMinimapCanvas.addEventListener('pointerup',end);
  boardMinimapCanvas.addEventListener('pointercancel',end);
});


workspace.style.width=`${BOARD_WIDTH}px`;
workspace.style.height=`${BOARD_HEIGHT}px`;
workspace.style.transformOrigin='0 0';
workspace.spellcheck=false;
workspace.setAttribute('spellcheck','false');


centerBoardCamera();

workspace.addEventListener('wheel',e=>{
  if(e.ctrlKey)return;
  e.preventDefault();
  const wheelDelta=e.deltaY||e.deltaX;
  if(!wheelDelta)return;
  const now=performance.now();
  let next;
  if(e.shiftKey){
    boardZoomPrecision=true;
    boardZoomIntentPercent=Math.round(boardCamera.scale*100);
    boardZoomWheelAt=now;
    const nextPercent=clamp(boardZoomIntentPercent+(wheelDelta<0?1:-1),BOARD_MIN_ZOOM*100,BOARD_MAX_ZOOM*100);
    boardZoomIntentPercent=nextPercent;
    next=nextPercent/100;
  }else{
    boardZoomPrecision=false;
    if(now-boardZoomWheelAt>220)boardZoomIntentPercent=Math.round(boardCamera.scale*100);
    boardZoomWheelAt=now;
    const delta=e.deltaMode===1?wheelDelta*16:e.deltaMode===2?wheelDelta*innerHeight:wheelDelta;
    boardZoomIntentPercent=clamp(boardZoomIntentPercent-delta*.12*(appPreferences.scrollSpeed/100),BOARD_MIN_ZOOM*100,BOARD_MAX_ZOOM*100);
    next=clamp(Math.round(boardZoomIntentPercent)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  }
  showZoomIndicator(next,{precise:e.shiftKey});
  if(Math.abs(next-boardCamera.scale)<.0001)return;
  const anchor=screenToBoard(e.clientX,e.clientY);
  boardCamera.scale=next;
  boardCamera.x=e.clientX-anchor.x*next;
  boardCamera.y=e.clientY-anchor.y*next;
  applyBoardCamera();
},{passive:false});

window.addEventListener('keydown',event=>{
  if(event.key!=='Shift'||event.repeat)return;
  if(document.body.classList.contains('is-module-dragging'))return;
  boardZoomPrecision=true;
  showZoomIndicator(boardCamera.scale,{precise:true});
});
window.addEventListener('keyup',event=>{
  if(event.key!=='Shift')return;
  boardZoomPrecision=false;
  if(document.body.classList.contains('is-module-dragging'))return;
  showZoomIndicator(boardCamera.scale,{precise:false});
});
window.addEventListener('blur',()=>{
  boardZoomPrecision=false;
  zoomIndicator?.classList.remove('is-precise','is-visible');
});


window.addEventListener('keyup',event=>{if(event.code==='Space'&&!isSpaceTypingTarget(event.target)&&!isSpaceTypingTarget(document.activeElement)&&!boardKeyboardPanBlocked(true)){event.preventDefault();event.stopImmediatePropagation()}},{capture:true});
window.addEventListener('keydown',event=>{
  if(event.code!=='Space'||event.ctrlKey||event.metaKey||event.altKey)return;
  const target=event.target instanceof Element?event.target:null;
  if(isSpaceTypingTarget(target)||isSpaceTypingTarget(document.activeElement))return;

  if(boardKeyboardPanBlocked(true))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  lastUiInteractionWasKeyboard=false;document.body.classList.remove('is-keyboard-navigation');
  if(document.activeElement instanceof HTMLElement&&!isSpaceTypingTarget(document.activeElement))document.activeElement.blur();
  if(event.repeat)return;
  const defaultScale=clamp((Number(appPreferences.defaultViewSize)||100)/100,BOARD_MIN_ZOOM,BOARD_MAX_ZOOM);
  setCurrentBoardViewSize(appPreferences.defaultViewSize);
  boardZoomIntentPercent=Math.round(defaultScale*100);
  showZoomIndicator(defaultScale,{precise:false});
},{capture:true});


const boardPanKeys=new Set();
let boardKeyboardPanFrame=0;
let boardKeyboardPanTime=0;
const BOARD_KEYBOARD_PAN_SPEED=720;
const boardPanKeyDirection={
  arrowup:[0,1],
  arrowdown:[0,-1],
  arrowleft:[1,0],
  arrowright:[-1,0]
};


window.addEventListener('blur',stopBoardKeyboardPan);
document.addEventListener('keyup',e=>{
  const key=e.key.toLowerCase();
  if(!boardPanKeyDirection[key])return;
  boardPanKeys.delete(key);
  if(!boardPanKeys.size)stopBoardKeyboardPan();
});

const selectionMarquee=document.createElement('div');
selectionMarquee.className='board-selection-marquee';
selectionMarquee.setAttribute('aria-hidden','true');
selectionMarquee.hidden=true;
document.body.appendChild(selectionMarquee);


workspace.addEventListener('pointerdown',e=>{
  if(e.target instanceof Element&&e.target.classList.contains('board-drawing-canvas'))return;
  if(e.button===1){beginBoardPan(e);return}
  if(e.button===0&&e.target===workspace){
    if(e.shiftKey)beginBoardSelection(e);
    else beginBoardPan(e);
  }
},true);

workspace.addEventListener('auxclick',e=>{
  if(e.button===1)e.preventDefault();
});

let boardClipboard=null;
let boardClipboardPasteCount=0;


document.addEventListener('keydown',e=>{
  if(isTypingTarget(e.target)||isTypingTarget(document.activeElement))return;
  const command=e.ctrlKey||e.metaKey;
  const key=e.key.toLowerCase();
  if(command&&!e.altKey&&!e.shiftKey&&key==='c'){
    if(selectedModules.size){
      e.preventDefault();
      copyBoardSelection();
    }
    return;
  }
  if(command&&!e.altKey&&!e.shiftKey&&key==='v'){
    if(boardClipboard?.objects?.length){
      e.preventDefault();
      pasteBoardClipboard();
    }
    return;
  }
  if(command&&!e.altKey&&!e.shiftKey&&key==='d'){
    e.preventDefault();
    if(selectedModules.size)duplicateBoardSelection();
    return;
  }
  if(command&&!e.altKey&&key==='a'&&!boardKeyboardPanBlocked()){
    e.preventDefault();
    const modules=[...workspace.querySelectorAll('.module')];
    const allSelected=modules.length>0&&modules.every(module=>selectedModules.has(module));
    if(allSelected){
      clearSelection();
    }else{
      clearSelection();
      for(const module of modules)selectModule(module);
    }
    return;
  }
  if(command&&!e.altKey&&(key==='z'||key==='y')){
    e.preventDefault();
    if(key==='y'||(key==='z'&&e.shiftKey))redoBoardAction();
    else undoBoardAction();
    return;
  }
  if((e.key==='Delete'||e.key==='Backspace')&&selectedModules.size){
    e.preventDefault();
    deleteModules([...selectedModules]);
    return;
  }
  if(!command&&!e.altKey&&boardPanKeyDirection[key]&&!boardKeyboardPanBlocked()){
    e.preventDefault();
    startBoardKeyboardPan(key);
  }
});

window.addEventListener('resize',applyBoardCamera);


workspace.addEventListener('contextmenu',e=>{
  if(e.target instanceof Element&&e.target.closest('.richtext-editor.module-text-edit-active'))return;
  e.preventDefault();spawn=screenToBoard(e.clientX,e.clientY);if(menuSearch)menuSearch.value='';menuGroup=null;menuScrollPositions.clear();setMenuCategory('all');menu.classList.remove('is-open');void menu.offsetWidth;menu.style.left=`${e.clientX}px`;menu.style.top=`${e.clientY}px`;menu.classList.add('is-open');const r={width:menu.offsetWidth,height:menu.offsetHeight};menu.style.left=`${clamp(e.clientX,8,innerWidth-r.width-8)}px`;menu.style.top=`${clamp(e.clientY,8,innerHeight-r.height-8)}px`;menu.setAttribute('aria-hidden','false');keepTileMenuOnScreen();
});
document.addEventListener('pointerdown',e=>{
  if(!menu.contains(e.target)&&!e.target.closest?.('.halloween-subscription-dialog[open]'))closeMenu();
});

document.addEventListener('pointerdown',e=>{
  if(e.button!==0||!selectedModules.size)return;
  if(e.shiftKey&&workspace.contains(e.target))return;
  const target=e.target instanceof Element?e.target:null;
  const module=target?.closest('.module');
  if(module&&selectedModules.has(module))return;
  clearSelection();
},true);


new ResizeObserver(keepTileMenuOnScreen).observe(menu);
window.addEventListener('resize',keepTileMenuOnScreen);
window.visualViewport?.addEventListener('resize',keepTileMenuOnScreen);
window.visualViewport?.addEventListener('scroll',keepTileMenuOnScreen);
keepTileMenuOnScreen();

const menuSearch=menu.querySelector('#context-menu-search');
const menuSearchClear=menu.querySelector('.context-menu__search-clear');
const menuNoResults=menu.querySelector('.context-menu__no-results');
const menuItems=[...menu.querySelectorAll('.context-menu__item[data-category]')];
menuItems.forEach(item=>{if(item.dataset.comingSoon==='true'||item.classList.contains('context-menu__item--coming-soon')||/coming soon/i.test(item.querySelector('small')?.textContent||'')){item.classList.add('context-menu__item--coming-soon');item.dataset.comingSoon='true';item.disabled=true;item.setAttribute('aria-disabled','true');item.setAttribute('aria-label',`${item.querySelector('strong')?.textContent}: Coming soon`)}});
// The board and portal both read the default free lineup from the Add Tile catalog.
const menuTilesByType=new Map(menuItems.filter(item=>item.dataset.module).map(item=>[item.dataset.module,item]));
const subscriberCrown=menu.querySelector('.holiday-subscriber-crown').cloneNode(true);
function applyMenuTileAccess(item,metadata){
  // Featured access is temporary. Preserve the underlying plan and crown.
  const featured=metadata?.featured??(item.dataset.featuredDefault==='true');
  const premium=metadata?.premium??!item.dataset.basicOrder;
  const locked=premium&&!featured;
  const changed=item.dataset.premium!==String(premium)||item.dataset.subscriberOnly!==String(locked)||item.dataset.featured!==String(featured);
  item.dataset.subscriberOnly=String(locked);
  item.dataset.featured=String(featured);
  item.dataset.premium=String(premium);
  let crown=item.querySelector('.holiday-subscriber-crown');
  if(!premium||window.ClassConnectPolicy)crown?.remove();
  else{
    if(!crown){
      crown=subscriberCrown.cloneNode(true);
      item.append(crown);
    }
    crown.title=featured?'Premium tile · Temporarily free while featured':subscriberCrown.title;
    crown.setAttribute('aria-label',crown.title);
  }
  return changed;
}
menuItems.forEach(item=>applyMenuTileAccess(item));
const menuBack=menu.querySelector('.tile-browser-back');
const menuHomeTitle=menu.querySelector('.context-menu__title');
const menuHeading=menu.querySelector('.tile-browser-heading');
const menuHolidays=['Christmas','Hanukkah','Halloween','Valentine’s Day','St. Patrick’s Day','Thanksgiving'];
const menuGroups=[
  {id:'favorites',label:'Favorites'},
  {id:'basic',label:'Basic',children:['basics','accessibility','audio','classconnect','media','noisemeters','sel','text','time','tools']},
  {id:'plan',label:'Planning',children:['basics','planning','tools','misc']},
  {id:'academics',label:'Academics',children:['art','classconnect','geography','language','literacy','math','music','pbis','science','sel']},
  {id:'holidays',label:'Holidays',children:menuHolidays.map((_,i)=>'holiday:'+i)},
  {id:'activities',label:'Misc & Activities',children:['misc','games','noisemeters','sel']},
];
const menuCategoryOrder=[...new Set(menuGroups.flatMap(group=>group.children||[]))];
menuGroups.unshift({id:'featured',label:'Featured'},{id:'all',label:'All',children:menuCategoryOrder});
let menuGroup=null, activeMenuCategory='all';
const menuScrollPositions=new Map();
const menuFavoritesStorageKey='teacherTiles.tileFavorites.v1';
const menuFavorites=new Set();
try{const saved=JSON.parse(localStorage.getItem(menuFavoritesStorageKey)||'[]');if(Array.isArray(saved))saved.filter(id=>typeof id==='string').forEach(id=>menuFavorites.add(id))}catch{}
const menuItemKey=item=>item.dataset.module||`coming-soon:${item.querySelector('strong')?.textContent.trim()}`;
menu.addEventListener('click',event=>{
  const star=event.target.closest('[data-tile-favorite]');if(!star)return;
  event.preventDefault();event.stopPropagation();
  const id=star.dataset.tileFavorite;
  if(menuFavorites.has(id))menuFavorites.delete(id);else menuFavorites.add(id);
  try{window.TeacherTilesCollectionPreferences.write(menuFavoritesStorageKey,JSON.stringify([...menuFavorites]))}catch{}
  const list=menu.querySelector('.context-menu__list'),scroll=list.scrollTop;
  applyMenuView();list.scrollTop=scroll;
  const next=[...menu.querySelectorAll('[data-tile-favorite]')].find(button=>button.dataset.tileFavorite===id);
  (next||menuBack)?.focus({preventScroll:true});
});

// Reuse the synced category IDs so existing pins carry over as favorites.
const menuFavoriteCategories=new Set();
try{const saved=JSON.parse(localStorage.getItem('teacherTiles.categoryPins.v1')||'[]');if(Array.isArray(saved))saved.filter(id=>(menuCategoryOrder.includes(id)||/^holiday:[0-5]$/.test(id))&&!['all','holidays'].includes(id)).forEach(id=>menuFavoriteCategories.add(id))}catch{}

menu.addEventListener('click',event=>{
  const button=event.target.closest('[data-category-favorite]');if(!button)return;
  event.preventDefault();event.stopPropagation();const id=button.dataset.categoryFavorite;if(['all','holidays'].includes(id))return;
  if(menuFavoriteCategories.has(id))menuFavoriteCategories.delete(id);else menuFavoriteCategories.add(id);
  try{window.TeacherTilesCollectionPreferences.write('teacherTiles.categoryPins.v1',JSON.stringify([...menuFavoriteCategories]))}catch{}
  const list=menu.querySelector('.context-menu__list'),scroll=list.scrollTop;
  applyMenuView();list.scrollTop=scroll;
  [...menu.querySelectorAll('[data-category-favorite]')].find(button=>button.dataset.categoryFavorite===id)?.focus({preventScroll:true});
});

// A keyboard-accessible corner grip resizes the catalog without changing board zoom.
const menuResizeGrip=document.createElement('button');menuResizeGrip.type='button';menuResizeGrip.className='context-menu__resize';menuResizeGrip.setAttribute('aria-label','Resize Add tile menu');menuResizeGrip.title='Drag to resize. Arrow keys adjust size.';menu.appendChild(menuResizeGrip);
const menuResetSize=document.createElement('button');menuResetSize.type='button';menuResetSize.className='context-menu__reset-size';menuResetSize.setAttribute('aria-label','Reset Scale');menuResetSize.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M3 3l6 6M16 21h5v-5m0 5-6-6M21 8V3h-5m5 0-6 6M3 16v5h5m-5 0 6-6"/></svg>';menuResetSize.title='Reset Scale';menuResetSize.hidden=true;
menu.querySelector('.context-menu__actions').insertBefore(menuResetSize,menu.querySelector('.context-menu__close'));

menuResetSize.addEventListener('click',event=>{
  event.stopPropagation();menu.style.removeProperty('--tile-menu-width');menu.style.removeProperty('--tile-menu-height');
  try{localStorage.removeItem('teacherTiles.menuSize.v1')}catch{}
  syncMenuResetSize();
  const rect=menu.getBoundingClientRect();menu.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-rect.width-8))}px`;menu.style.top=`${Math.max(8,Math.min(rect.top,innerHeight-rect.height-8))}px`;
  menu.querySelector('.context-menu__close')?.focus({preventScroll:true});
});


try{const saved=JSON.parse(localStorage.getItem('teacherTiles.menuSize.v1')||'null');if(saved&&Number.isFinite(saved.width)&&Number.isFinite(saved.height)){menu.style.setProperty('--tile-menu-width',`${Math.max(360,saved.width)}px`);menu.style.setProperty('--tile-menu-height',`${Math.max(280,saved.height)}px`)}}catch{}
syncMenuResetSize();
menuResizeGrip.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;event.preventDefault();event.stopPropagation();
  const rect=menu.getBoundingClientRect(),x=event.clientX,y=event.clientY;menuResizeGrip.setPointerCapture(event.pointerId);
  const move=e=>sizeTileMenu(Math.max(360,rect.width+e.clientX-x),Math.max(280,rect.height+e.clientY-y));
  const end=e=>{menuResizeGrip.removeEventListener('pointermove',move);menuResizeGrip.removeEventListener('pointerup',end);menuResizeGrip.removeEventListener('pointercancel',cancel);try{menuResizeGrip.releasePointerCapture(e.pointerId)}catch{}saveTileMenuSize()};
  const cancel=e=>{sizeTileMenu(rect.width,rect.height);end(e)};
  menuResizeGrip.addEventListener('pointermove',move);menuResizeGrip.addEventListener('pointerup',end);menuResizeGrip.addEventListener('pointercancel',cancel);
});
menuResizeGrip.addEventListener('keydown',event=>{
  const steps={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]},step=steps[event.key];if(!step)return;
  event.preventDefault();event.stopPropagation();const rect=menu.getBoundingClientRect();sizeTileMenu(Math.max(360,rect.width+step[0]),Math.max(280,rect.height+step[1]));saveTileMenuSize();
});
menu.querySelector('.context-menu__close')?.addEventListener('click',closeMenu);
const menuDragHeader=menu.querySelector('.context-menu__title-row');
menuDragHeader.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.target.closest('button,input'))return;
  event.preventDefault();event.stopPropagation();
  const rect=menu.getBoundingClientRect(),startX=event.clientX,startY=event.clientY;
  menuDragHeader.setPointerCapture(event.pointerId);menu.classList.add('is-menu-dragging');
  const move=e=>{
    if(e.pointerId!==event.pointerId)return;
    menu.style.left=`${Math.max(8,Math.min(rect.left+e.clientX-startX,innerWidth-menu.offsetWidth-8))}px`;
    menu.style.top=`${Math.max(8,Math.min(rect.top+e.clientY-startY,innerHeight-menu.offsetHeight-8))}px`;
  };
  const end=e=>{
    if(e.pointerId!==event.pointerId)return;
    menu.classList.remove('is-menu-dragging');
    menuDragHeader.removeEventListener('pointermove',move);
    menuDragHeader.removeEventListener('pointerup',end);
    menuDragHeader.removeEventListener('pointercancel',end);
    menuDragHeader.removeEventListener('lostpointercapture',end);
    if(menuDragHeader.hasPointerCapture(event.pointerId))menuDragHeader.releasePointerCapture(event.pointerId);
  };
  menuDragHeader.addEventListener('pointermove',move);
  menuDragHeader.addEventListener('pointerup',end);
  menuDragHeader.addEventListener('pointercancel',end);
  menuDragHeader.addEventListener('lostpointercapture',end);
});

menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closeMenu()}});


menuBack.addEventListener('click',backInMenu);
window.addEventListener('teachertiles:accountchange',()=>{
  if(menu.classList.contains('is-open')&&!window.ClassConnectPolicy?.student)applyMenuView();
});
// Cycle only while the open picker is idle. Keep the real value and accessible name stable.
(()=>{
  const examples=['noise meters','PBIS','Math'];
  let timer,index=0;
  function hint(){
    const language=document.documentElement.lang;
    const base=translateAppText('context.search');
    const prefix=language.startsWith('es')?'Prueba buscar':language.startsWith('en')?'Try searching':'';
    menuSearch.placeholder=index&&prefix?prefix+' - "'+examples[index-1]+'"':base;
  }
  function sync(){
    clearInterval(timer);
    index=0;
    hint();
    if(menu.classList.contains('is-open')&&!document.hidden&&!menuSearch.value&&!menuSearch.matches(':focus')){
      timer=setInterval(()=>{index=(index+1)%(examples.length+1);hint()},3500);
    }
  }
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class']});
  for(const event of ['focus','blur','input'])menuSearch.addEventListener(event,sync);
  document.addEventListener('visibilitychange',sync);
})();
menuSearch?.addEventListener('input',applyMenuView);
menuSearch?.addEventListener('pointerdown',e=>e.stopPropagation());
menuSearch?.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    e.stopPropagation();
    if(menuSearch.value){
      clearMenuSearch();
    }else{
      closeMenu();
    }
  }
});
menuSearchClear?.addEventListener('click',e=>{
  e.stopPropagation();
  clearMenuSearch();
  menuSearch?.focus();
});

const menuDice=menu.querySelector('.context-menu__dice');
function menuItemAvailable(item){
  const type=item.dataset.module;
  return !!type&&!item.disabled&&item.dataset.comingSoon!=='true'&&item.dataset.tileDisabled!=='true'&&
    !!document.getElementById(type+'-template')&&canPlaceBoardTile(type);
}
function randomTileChoices(){
  return menuItems.filter(item=>menuItemAvailable(item)&&menuItemPassesFilters(item));
}
function placeMenuTile(item){
  const type=item.dataset.module;
  const tile=createModule(type,spawn.x,spawn.y);
  if(!tile)return;
  window.TeacherTilesTileFilters?.record(type);
  if(!window.ClassConnectPolicy){
    window.dispatchEvent(new CustomEvent('teachertiles:placed-from-menu',{detail:type}));
  }
  closeMenu();
}
menuDice.addEventListener('click',()=>{
  const choices=randomTileChoices();
  if(choices.length)placeMenuTile(choices[Math.floor(Math.random()*choices.length)]);
});
menu.addEventListener('click',event=>{
  const item=event.target.closest('.context-menu__item[data-module]');
  if(item&&!item.disabled&&item.dataset.comingSoon!=='true'&&item.dataset.tileDisabled!=='true')placeMenuTile(item);
});

setMenuCategory('all');
window.addEventListener('teachertiles:languagechange',()=>requestAnimationFrame(applyMenuView));

const TILE_SKIN_CATALOG=Object.freeze([
  Object.freeze({id:'bouncingballs-popcorn',productId:'tile-skin-bouncingballs-popcorn',tileType:'bouncingballs',tileLabel:'Bouncing Balls',name:'Popcorn',description:'Pop fluffy popcorn as the room gets louder.',tags:'popcorn noise sound bouncing balls snack',released:92,preview:'tiles/sound-scenes/popcorn.svg'}),
  Object.freeze({id:'counters-bears',productId:'tile-skin-counters-bears',tileType:'counters',tileLabel:'Counters',name:'Math Bears',description:'Count, sort, and make patterns with four colors of little bears.',tags:'math bear counters counting sorting manipulatives teddy',released:91,preview:'tiles/counters/math-bears.svg'}),
  Object.freeze({id:'santaslist-frosted',productId:'tile-skin-santaslist-frosted',tileType:'santaslist',tileLabel:"Santa's List",name:'Frosted List',description:'An icy blue scroll with snowflakes and elegant winter lettering.',tags:'christmas holiday santa list frosted snowflakes',released:90,preview:'tiles/santas-list/assets/frosted-preview.png?v=20261127-wide-list'}),
  Object.freeze({"id": "christmastimer-snowman", "productId": "tile-skin-christmastimer-snowman", "tileType": "christmastimer", "tileLabel": "Christmas Timer", "name": "Snowman", "description": "Six cheerful snowman faces with cozy hats and frosty details.", "tags": "christmas holiday timer snowman", "released": 88, "preview": "tiles/christmas-timer/assets/snowman-preview.svg?v=4"}),
  Object.freeze({"id": "christmastimer-cookies", "productId": "tile-skin-christmastimer-cookies", "tileType": "christmastimer", "tileLabel": "Christmas Timer", "name": "Christmas Cookies", "description": "Six iced Christmas cookies, including a gingerbread friend.", "tags": "christmas holiday timer christmas cookies", "released": 89, "preview": "tiles/christmas-timer/assets/cookies-preview.svg?v=4"}),
  Object.freeze({"id":"ruler-clear","productId":"tile-skin-ruler-clear","tileType":"ruler","tileLabel":"Ruler","name":"No Background","description":"The classic ruler floats directly on your board without a tile background.","tags":"ruler measurement No Background","released":85,"preview":"tiles/ruler/assets/clear-preview.svg"}),
  Object.freeze({"id":"ruler-metal","productId":"tile-skin-ruler-metal","tileType":"ruler","tileLabel":"Ruler","name":"Brushed Metal","description":"A silver ruler with brushed metal texture and crisp dark measurement marks.","tags":"ruler measurement Brushed Metal","released":86,"preview":"tiles/ruler/assets/metal-preview.svg"}),
  Object.freeze({"id":"ruler-rainbow","productId":"tile-skin-ruler-rainbow","tileType":"ruler","tileLabel":"Ruler","name":"Rainbow Acrylic","description":"A pastel rainbow ruler with a glossy acrylic finish and clear measurement marks.","tags":"ruler measurement Rainbow Acrylic","released":87,"preview":"tiles/ruler/assets/rainbow-preview.svg"}),
  Object.freeze({"id":"date-desk","productId":"tile-skin-date-desk","tileType":"date","tileLabel":"Date","name":"Desk Calendar","description":"A coral desk calendar with cream pages and silver binding rings.","tags":"date calendar Desk Calendar","released":82,"preview":"tiles/date/assets/desk-preview.svg"}),
  Object.freeze({"id":"date-botanical","productId":"tile-skin-date-botanical","tileType":"date","tileLabel":"Date","name":"Botanical Calendar","description":"A soft sage calendar framed by delicate leafy corners.","tags":"date calendar Botanical Calendar","released":83,"preview":"tiles/date/assets/botanical-preview.svg?v=3"}),
  Object.freeze({"id":"date-midnight","productId":"tile-skin-date-midnight","tileType":"date","tileLabel":"Date","name":"Midnight Calendar","description":"A midnight-blue calendar with a golden moon and subtle star details.","tags":"date calendar Midnight Calendar","released":84,"preview":"tiles/date/assets/midnight-preview.svg"}),
  Object.freeze({"id":"writinglines-blocks","productId":"tile-skin-writinglines-blocks","tileType":"writinglines","tileLabel":"Writing Lines","name":"Alphabet Blocks","description":"Warm wood edging with colorful block corners for your handwriting practice.","tags":"writing lines handwriting Alphabet Blocks","released":77,"preview":"tiles/writing-lines/assets/blocks-preview.svg"}),
  Object.freeze({"id":"writinglines-storybook","productId":"tile-skin-writinglines-storybook","tileType":"writinglines","tileLabel":"Writing Lines","name":"Storybook","description":"Sage book covers and a warm illustrated page for every writing line.","tags":"writing lines handwriting Storybook","released":78,"preview":"tiles/writing-lines/assets/storybook-preview.svg"}),
  Object.freeze({"id":"writinglines-notebook","productId":"tile-skin-writinglines-notebook","tileType":"writinglines","tileLabel":"Writing Lines","name":"Spiral Notebook","description":"Cream notebook paper with a red margin and tidy spiral binding.","tags":"writing lines handwriting Spiral Notebook","released":79,"preview":"tiles/writing-lines/assets/notebook-preview.svg"}),
  Object.freeze({"id":"writinglines-arcade","productId":"tile-skin-writinglines-arcade","tileType":"writinglines","tileLabel":"Writing Lines","name":"Arcade","description":"A midnight writing board with cyan and violet arcade trim.","tags":"writing lines handwriting Arcade","released":80,"preview":"tiles/writing-lines/assets/arcade-preview.svg"}),
  Object.freeze({"id":"writinglines-index","productId":"tile-skin-writinglines-index","tileType":"writinglines","tileLabel":"Writing Lines","name":"Index Cards","description":"Crisp ivory cardstock with colorful stacked edges and clear writing guides.","tags":"writing lines handwriting Index Cards","released":81,"preview":"tiles/writing-lines/assets/index-preview.svg"}),
  Object.freeze({"id":"flashcard-blocks","productId":"tile-skin-flashcard-blocks","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Alphabet Blocks","description":"Colorful wooden edges frame a clean flashcard.","tags":"ABC Alphabet Blocks flashcards","released":67,"preview":"tiles/shared/flashcard-art/flashcard-blocks-preview.svg"}),
  Object.freeze({"id":"flashcard-storybook","productId":"tile-skin-flashcard-storybook","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Storybook","description":"An illustrated sage book frame with warm paper pages.","tags":"ABC Storybook flashcards","released":68,"preview":"tiles/shared/flashcard-art/flashcard-storybook-preview.svg"}),
  Object.freeze({"id":"flashcard-grid","productId":"tile-skin-flashcard-grid","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Counting Grid","description":"Blue graph paper with a counting-bead border.","tags":"Number Flashcards Counting Grid flashcards","released":69,"preview":"tiles/shared/flashcard-art/flashcard-grid-preview.svg"}),
  Object.freeze({"id":"flashcard-arcade","productId":"tile-skin-flashcard-arcade","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Arcade","description":"A midnight arcade display with cyan and violet trim.","tags":"Number Flashcards Arcade flashcards","released":70,"preview":"tiles/shared/flashcard-art/flashcard-arcade-preview.svg"}),
  Object.freeze({"id":"flashcard-notebook","productId":"tile-skin-flashcard-notebook","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Phonics Notebook","description":"Cream notebook paper, blue rules, and a red margin.","tags":"CVC Word Phonics Notebook flashcards","released":71,"preview":"tiles/shared/flashcard-art/flashcard-notebook-preview.svg"}),
  Object.freeze({"id":"flashcard-letter-tiles","productId":"tile-skin-flashcard-letter-tiles","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Letter Tiles","description":"A mint learning board with a warm letter-tile frame.","tags":"CVC Word Letter Tiles flashcards","released":72,"preview":"tiles/shared/flashcard-art/flashcard-letter-tiles-preview.svg"}),
  Object.freeze({"id":"flashcard-library","productId":"tile-skin-flashcard-library","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Library Card","description":"A classic library pocket with ruled ivory cardstock.","tags":"High Frequency Words Library Card flashcards","released":73,"preview":"tiles/shared/flashcard-art/flashcard-library-preview.svg"}),
  Object.freeze({"id":"flashcard-spotlight","productId":"tile-skin-flashcard-spotlight","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Spotlight","description":"Deep blue stage lighting and a soft golden frame.","tags":"High Frequency Words Spotlight flashcards","released":74,"preview":"tiles/shared/flashcard-art/flashcard-spotlight-preview.svg"}),
  Object.freeze({"id":"flashcard-photo","productId":"tile-skin-flashcard-photo","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Photo Frame","description":"A taped photo frame with a clean space for pictures and words.","tags":"Custom Flashcards Photo Frame flashcards","released":75,"preview":"tiles/shared/flashcard-art/flashcard-photo-preview.svg"}),
  Object.freeze({"id":"flashcard-index","productId":"tile-skin-flashcard-index","tileType":"flashcards","tileTypes":Object.freeze(["abc","numberflashcards","cvcword","highfrequency","customflashcards"]),"tileLabel":"Flashcard Tile","name":"Index Cards","description":"Crisp ruled cards with colorful stacked edges.","tags":"Custom Flashcards Index Cards flashcards","released":76,"preview":"tiles/shared/flashcard-art/flashcard-index-preview.svg"}),
  Object.freeze({"id": "sticky-taped", "productId": "tile-skin-sticky-taped", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Taped Up", "description": "A softly textured strip of tape holds your note on the board.", "tags": "Sticky Note Taped Up", "released": 21}),
  Object.freeze({"id": "sticky-ripped", "productId": "tile-skin-sticky-ripped", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Ripped-Edge", "description": "A paper note with a naturally torn bottom edge.", "tags": "Sticky Note Ripped-Edge", "released": 22}),
  Object.freeze({"id": "sticky-pinned", "productId": "tile-skin-sticky-pinned", "tileType": "sticky", "tileLabel": "Sticky Note", "name": "Pinned", "description": "A glossy red thumbtack pins your note in place.", "tags": "Sticky Note Pinned", "released": 23}),
  Object.freeze({id:'textbubble-speech',productId:'tile-skin-textbubble-speech',tileType:'textbubble',tileLabel:'Text Bubble',name:'Speech Bubble',description:'A rounded speech bubble with a playful pointed tail.',tags:'text bubble speech bubble',released:47}),
  Object.freeze({id:'textbubble-scrap',productId:'tile-skin-textbubble-scrap',tileType:'textbubble',tileLabel:'Text Bubble',name:'Scrap Paper',description:'A torn scrap of paper with soft fibers and uneven edges.',tags:'text bubble scrap paper',released:48}),
  Object.freeze({"id": "textbubble-clear", "productId": "tile-skin-textbubble-clear", "tileType": "textbubble", "tileLabel": "Text Bubble", "name": "No Background", "description": "Your text floats directly on the board.", "tags": "Text Bubble No Background", "released": 24}),
  Object.freeze({"id": "richtext-clear", "productId": "tile-skin-richtext-clear", "tileType": "richtext", "tileLabel": "Rich Text", "name": "No Background", "description": "Your formatted document floats directly on the board with no tile shell.", "tags": "Rich Text No Background transparent clear floating text document", "released": 27}),
  Object.freeze({id:'spinner-carnival',productId:'tile-skin-spinner-carnival',tileType:'spinner',tileLabel:'Spinner',name:'Carnival Spinner',description:'A colorful carnival wheel with golden trim and chasing lights on every segment.',tags:'spinner carnival fairground wheel lights marquee names',released:42}),
  Object.freeze({id:'popsicle-gumball',productId:'tile-skin-popsicle-gumball',tileType:'popsiclesticks',tileLabel:'Popsicle Sticks',name:'Gumball Machine',description:'Turn the handle and dispense a colorful gumball with a student’s name.',tags:'popsicle sticks gumball machine candy student name picker',released:44}),
  Object.freeze({id:'halloweentimer-ghost',tileType:'halloweentimer',tileLabel:'Halloween Timer',name:'Ghost',description:'A round little ghost with six expressive faces and a soft radial countdown.',productId:'tile-skin-halloweentimer-ghost',tags:'halloween ghost timer faces',released:66,preview:'tiles/halloween/assets/ghost-timer.svg?v=4'}),
  Object.freeze({id:'pumpkinpatch-graveyard',tileType:'pumpkinpatch',tileLabel:'Pumpkin Patch',name:'Graveyard',description:'A moonlit pumpkin garden with an old manor, weathered graves, and drifting fog.',productId:'tile-skin-pumpkinpatch-graveyard',tags:'halloween pumpkin patch graveyard haunted manor fog',released:65,preview:'tiles/halloween/assets/graveyard-scene.png'}),
  Object.freeze({id:'lavalamp-neon',productId:'tile-skin-lavalamp-neon',tileType:'lavalamp',tileLabel:'Lava Lamp',name:'Neon',description:'Electric colors and a soft neon glow.',tags:'lava lamp neon electric bright glowing',released:45}),
  Object.freeze({id:'lavalamp-clear',productId:'tile-skin-lavalamp-clear',tileType:'lavalamp',tileLabel:'Lava Lamp',name:'No Background',description:'A glowing lava lamp floating directly on your board.',tags:'lava lamp clear transparent no background',released:43}),
  Object.freeze({id:'spinner-clear',productId:'tile-skin-spinner-clear',tileType:'spinner',tileLabel:'Spinner',name:'No Background',description:'A colorful spinning wheel floating directly on your board.',tags:'spinner wheel clear transparent no background names',released:41}),
  Object.freeze({"id": "chime-clear", "productId": "tile-skin-chime-clear", "tileType": "chime", "tileLabel": "Chime", "name": "No Background", "description": "Let the classroom chime float directly on the board with no tile shell.", "tags": "Chime No Background clear transparent sel calm mindfulness mallet", "released": 28}),
  Object.freeze({"id": "clock-digital", "productId": "tile-skin-clock-digital", "tileType": "clock", "tileLabel": "Clock", "name": "Digital Clock", "description": "A bedside clock with a dark casing and glowing digital display.", "tags": "Clock Digital Clock", "released": 25}),
  Object.freeze({"id": "clock-analog-clear", "productId": "tile-skin-clock-analog-clear", "tileType": "clock", "tileLabel": "Clock", "name": "No Background Analog", "description": "A classic round analog clock floating directly on the board.", "tags": "Clock No Background Analog", "released": 26}),
  Object.freeze({id:'dice-clear',productId:'tile-skin-dice-clear',tileType:'dice',tileLabel:'Dice',name:'No Background',description:'Loose dice on the board, with no tile background.',tags:'dice clear transparent floating math tools',released:20}),
  Object.freeze({
    id:'magnifier-classic',
    productId:'tile-skin-magnifier-classic',
    tileType:'magnifier',
    tileLabel:'Magnifier',
    name:'Classic Magnifying Glass',
    description:'The original round lens with a steel rim and angled handle.',
    tags:'accessibility lens glass round classic original',
    released:1
  }),
  Object.freeze({
    id:'youtube-retro-tv',productId:'tile-skin-youtube-retro-tv',tileType:'youtube',tileLabel:'YouTube',
    name:'Vintage Television',description:'A woodgrain television with rounded glass, speaker vents, and tuning knobs.',
    tags:'youtube video tv television retro vintage old fashioned wood',released:2
  }),
  Object.freeze({
    id:'todo-clipboard',productId:'tile-skin-todo-clipboard',tileType:'todo',tileLabel:'To-Do',
    name:'Classroom Clipboard',description:'A paper checklist clipped onto a warm wooden board.',
    tags:'todo to-do checklist clipboard paper classroom office',released:3
  }),
  Object.freeze({
    id:'calendar-paper-stack',productId:'tile-skin-calendar-paper-stack',tileType:'calendar',tileLabel:'Calendar',
    name:'Page-Stack Calendar',description:'A bound paper calendar with dimensional pages layered underneath.',
    tags:'calendar paper pages stack realistic bound depth',released:4
  }),
  Object.freeze({
    id:'attendance-beehive',productId:'tile-skin-attendance-beehive',tileType:'attendance',tileLabel:'Attendance',
    name:'Beehive',description:'Students become busy bees that check in by flying into a warm classroom hive.',
    tags:'attendance bee bees beehive hive honey garden yellow classroom',magnetSrc:'assets/attendance/bee.png',released:5
  }),
  Object.freeze({
    id:'attendance-monkeys',productId:'tile-skin-attendance-monkeys',tileType:'attendance',tileLabel:'Attendance',
    name:'Monkeys',description:'Students become playful monkeys that check in on a leafy jungle tree.',
    tags:'attendance monkey monkeys jungle tree forest animal green',magnetSrc:'assets/attendance/monkey.png',released:6
  }),
  Object.freeze({
    id:'attendance-froggies',productId:'tile-skin-attendance-froggies',tileType:'attendance',tileLabel:'Attendance',
    name:'Froggies',description:'Students become little frogs that hop onto a giant lily pad in the pond.',
    tags:'attendance frog frogs froggies pond lily pad lilypad water animal',magnetSrc:'assets/attendance/froggie.png',released:7
  }),
  Object.freeze({
    id:'attendance-bubble-tea',productId:'tile-skin-attendance-bubble-tea',tileType:'attendance',tileLabel:'Attendance',
    name:'Bubble Tea',description:'Students become boba pearls that drop into a colorful bubble tea cup.',
    tags:'attendance bubble tea boba pearls drink cup cafe',magnetSrc:'assets/attendance/boba.png',released:8
  }),
  Object.freeze({
    id:'stoplight-freestanding',productId:'tile-skin-stoplight-freestanding',tileType:'stoplight',tileLabel:'Stoplight',
    name:'No Background',description:'The stoplight itself becomes the tile, floating cleanly on the board.',
    tags:'stoplight traffic light freestanding floating object sel',released:9
  }),
  Object.freeze({
    id:'stoplight-simplistic',productId:'tile-skin-stoplight-simplistic',tileType:'stoplight',tileLabel:'Stoplight',
    name:'Simplistic Stoplight',description:'A simplified version of the stoplight with minimalistic design.',
    tags:'stoplight traffic light simple simplistic classroom gray',released:10
  }),
  Object.freeze({
    id:'progressbar-capsule',productId:'tile-skin-progressbar-capsule',tileType:'progressbar',tileLabel:'Progress Bar',
    name:'No Background',description:'A large pill-shaped progress bar without a rectangular tile shell.',
    tags:'progress bar capsule pill floating freestanding timer',released:11
  }),
  Object.freeze({
    id:'timer-freestanding',productId:'tile-skin-timer-freestanding',tileType:'timer',tileLabel:'Visual Timer',
    name:'No Background',description:'The animated timer shape becomes the tile and floats directly on the board.',
    tags:'visual timer floating freestanding object clock countdown',released:12
  }),
  Object.freeze({id:'calculator-retro',productId:'tile-skin-calculator-retro',tileType:'calculator',tileLabel:'Calculator',name:'Retro Desk',description:'Cream keys, a sage display, and vintage desktop details.',tags:'calculator retro desk',released:49}),
  Object.freeze({id:'calculator-glass',productId:'tile-skin-calculator-glass',tileType:'calculator',tileLabel:'Calculator',name:'Midnight Glass',description:'Smoky glass keys with cool blue and violet accents.',tags:'calculator midnight glass',released:50}),
  Object.freeze({id:'timer-neon',productId:'tile-skin-timer-neon',tileType:'timer',tileLabel:'Visual Timer',name:'Neon',description:'Eight electric colors with luminous edges and a soft neon glow.',tags:'visual timer neon',released:46}),
  Object.freeze({id:'timer-solid',productId:'tile-skin-timer-solid',tileType:'timer',tileLabel:'Visual Timer',name:'Solid',description:'A bold timer that starts empty and fills with solid color as time passes.',tags:'visual timer solid vivid bold',released:13}),
  Object.freeze({id:'timer-liquid',productId:'tile-skin-timer-liquid',tileType:'timer',tileLabel:'Visual Timer',name:'Liquid Fill',description:'Your timer shape fills with gently moving liquid as time passes.',tags:'visual timer liquid fill water wave',released:14}),
  Object.freeze({id:'visualschedule-planner',productId:'tile-skin-visualschedule-planner',tileType:'visualschedule',tileLabel:'Visual Schedule',name:'Planner Book',description:'A spiral-bound blue planner with paper pages for your daily schedule.',tags:'visual schedule planner book spiral notebook',released:34}),
  Object.freeze({id:'interactive-wonders',productId:'tile-skin-interactive-wonders',tileType:'interactive',tileLabel:'Interactive Timers',name:'Interactive Pack I',description:'Four playful timers: Firework, Ice, Ice Cream, and Ants.',tags:'interactive timer firework ice cream ants pizza',released:40}),
  Object.freeze({id:'meditation-rainbow',productId:'tile-skin-meditation-rainbow',tileType:'meditation',tileLabel:'Meditation',name:'Rainbow Breath',description:'Translucent rainbow bands rise together on the inhale and recede on the exhale.',tags:'meditation rainbow breath breathing sel',released:33,preferredSize:Object.freeze({width:640,height:440})}),
  Object.freeze({id:'squishy-gel-cube',productId:'tile-skin-squishy-gel-cube',tileType:'squishy',tileLabel:'Squishy',name:'3D Squishy',description:'Grab, stretch, rotate, and toss a soft 3D gel cube with spring physics.',tags:'squishy gel cube 3d sensory',released:32}),
  Object.freeze({id:'soundscapes-vinyl',productId:'tile-skin-soundscapes-vinyl',tileType:'boombox',tileLabel:'Soundscapes',name:'Vinyl',description:'Turn Soundscapes into a spinning record player.',tags:'soundscapes audio vinyl record music ambient sound',released:29}),
  Object.freeze({id:'soundscapes-music-player',productId:'tile-skin-soundscapes-music-player',tileType:'boombox',tileLabel:'Soundscapes',name:'Music Player',description:'A polished modern music-player layout for classroom soundscapes.',tags:'soundscapes audio music player modern ambient sound',released:30}),
  Object.freeze({id:'soundscapes-ipod',productId:'tile-skin-soundscapes-ipod',tileType:'boombox',tileLabel:'Soundscapes',name:'iPod',description:'A classic click-wheel player look for your classroom soundscapes.',tags:'soundscapes audio ipod click wheel retro music ambient sound',released:31,preferredSize:Object.freeze({width:270,height:430})})
]);
const CURSOR_COLOR_PACK_PRODUCT_ID='cursor-color-pack';
const CURSOR_CATALOG=Object.freeze([
  Object.freeze({id:'default',productId:'',name:'Default',description:'Use your normal device cursor.',color:'#252a31'}),
  Object.freeze({id:'blue',productId:CURSOR_COLOR_PACK_PRODUCT_ID,name:'Electric Blue',description:'Bright and crisp.',color:'#3182f6'}),
  Object.freeze({id:'red',productId:CURSOR_COLOR_PACK_PRODUCT_ID,name:'Cherry Red',description:'Bold classroom red.',color:'#ef4444'}),
  Object.freeze({id:'green',productId:CURSOR_COLOR_PACK_PRODUCT_ID,name:'Marker Green',description:'Lively marker green.',color:'#22a860'}),
  Object.freeze({id:'purple',productId:CURSOR_COLOR_PACK_PRODUCT_ID,name:'Violet',description:'Rich violet purple.',color:'#8b5cf6'}),
  Object.freeze({id:'gold',productId:CURSOR_COLOR_PACK_PRODUCT_ID,name:'Golden Chalk',description:'Warm golden yellow.',color:'#e2a51f'}),
  ...window.TeacherTilesCursorPacks.flatMap(pack=>pack.cursors)
]);
const ACTIVE_CURSOR_KEY='teacherTilesActiveCursor';
const SHOP_OWNED_PRODUCTS_KEY='teacherTilesOwnedShopPacks';
const ADDITIONAL_STICKER_PACKS=window.TeacherTilesStickerPacks;
const COLLECTION_PACK_PRODUCTS=Object.freeze({
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.flatMap(p=>[[p.id+'-theme-pack',p.productId],[p.id+'-theme-fan',p.productId]])),
'autumn-forest-theme-pack':'theme-autumn-forest','autumn-forest-theme-fan':'theme-autumn-forest','feast-theme-pack':'theme-feast','feast-theme-fan':'theme-feast','leaves-theme-pack':'theme-leaves','leaves-theme-fan':'theme-leaves',

'deep-theme-pack':'theme-deep','deep-theme-fan':'theme-deep','pastels2-theme-pack':'theme-pastels2','pastels2-theme-fan':'theme-pastels2','flowers-theme-pack':'theme-flowers','flowers-theme-fan':'theme-flowers',
  'webbed-theme-pack':'theme-webbed','webbed-theme-fan':'theme-webbed','haunted-house-theme-pack':'theme-haunted-house','haunted-house-theme-fan':'theme-haunted-house','pumpkin-theme-pack':'theme-pumpkin','pumpkin-theme-fan':'theme-pumpkin',
  'fireplace-theme-pack':'theme-fireplace','campfire-theme-pack':'theme-campfire','fireflies-theme-pack':'theme-fireflies','beach-theme-pack':'theme-beach','christmas-tree-theme-pack':'theme-christmas-tree',
  'outer-space-theme-pack':'theme-outer-space','frosted-window-theme-pack':'theme-frosted-window',
  'basic-theme-pack':'theme-basic',
  'bamboo-theme-pack':'theme-bamboo',
  'underwater-theme-pack':'theme-underwater','rainy-window-theme-pack':'theme-rainy-window',
  'pastel-theme-pack':'theme-pastel',
  'polka-dot-theme-pack':'theme-polka-dot',
  'programmer-theme-pack':'theme-programmer',
  'wood-theme-pack':'theme-wood',
  'notebook-theme-pack':'theme-notebook',
  'cardboard-theme-pack':'theme-cardboard',
  'metal-theme-pack':'theme-metal',
  'cosmos-theme-pack':'theme-cosmos',
  'corkboard-theme-pack':'theme-corkboard',
  'emoji-sticker-pack':'sticker-emoji',
  'nature-emojis-sticker-pack':'sticker-nature-emojis',
  'weather-emojis-sticker-pack':'sticker-weather-emojis',
  'animal-emojis-sticker-pack':'sticker-animal-emojis',
  'more-faces-sticker-pack':'sticker-more-faces',
  'symbols-sticker-pack':'sticker-symbols',
  'food-sticker-pack':'sticker-food',
  'colored-hearts-sticker-pack':'sticker-colored-hearts',
  'decorative-hearts-sticker-pack':'sticker-decorative-hearts',
  'country-flags-sticker-pack':'sticker-country-flags',
  ...Object.fromEntries(ADDITIONAL_STICKER_PACKS.map(pack=>[`${pack.id}-sticker-pack`,pack.productId]))
});
const THEME_CHOICE_PRODUCTS=Object.freeze({
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.map(p=>[p.id,p.productId])),
'autumn-forest':'theme-autumn-forest','feast':'theme-feast','leaves':'theme-leaves',
'deep':'theme-deep','pastels2':'theme-pastels2','flowers':'theme-flowers',
  'webbed':'theme-webbed','haunted-house':'theme-haunted-house','pumpkin':'theme-pumpkin',
  'fireplace':'theme-fireplace','campfire':'theme-campfire','fireflies':'theme-fireflies','beach':'theme-beach','christmas':'theme-christmas-tree',
  outer:'theme-outer-space',frosted:'theme-frosted-window',
  basic:'theme-basic',
  bamboo:'theme-bamboo',
  underwater:'theme-underwater',rainy:'theme-rainy-window',
  pastel:'theme-pastel',polka:'theme-polka-dot',programmer:'theme-programmer',wood:'theme-wood',notebook:'theme-notebook',cardboard:'theme-cardboard',metal:'theme-metal',cosmos:'theme-cosmos',corkboard:'theme-corkboard'
});


// Render crown hints outside cards and drawers so overflow cannot clip them.
(()=>{
  let hint=null,anchor=null;
  function hide(){hint?.remove();hint=null;anchor=null}
  function show(target){
    if(anchor===target)return;
    hide();anchor=target;
    hint=document.createElement('div');hint.className='subscription-access-tooltip';
    hint.setAttribute('role','tooltip');hint.textContent=target.getAttribute('aria-label');
    (document.fullscreenElement||document.body).append(hint);
    const rect=target.getBoundingClientRect(),box=hint.getBoundingClientRect();
    hint.style.left=Math.max(8,Math.min(rect.left,innerWidth-box.width-8))+'px';
    hint.style.top=Math.max(8,rect.bottom+8+box.height<=innerHeight-8?rect.bottom+8:rect.top-box.height-8)+'px';
  }
  document.addEventListener('pointerover',event=>{const target=event.target.closest?.('.subscription-access-crown');if(target)show(target)});
  document.addEventListener('pointerout',event=>{if(anchor?.contains(event.target)&&!anchor.contains(event.relatedTarget))hide()});
  document.addEventListener('focusin',event=>{if(event.target.matches('.subscription-access-crown'))show(event.target)});
  document.addEventListener('focusout',event=>{if(event.target===anchor)hide()});
  document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
  document.addEventListener('pointerdown',hide,true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')hide()});
  new MutationObserver(()=>{if(anchor&&!anchor.isConnected)hide()}).observe(document.documentElement,{childList:true,subtree:true});
})();


const cursorSpriteLoads=new Map();
let cursorEquipGeneration=0;


migrateLegacyCursorOwnership();
applyAppCursor(localStorage.getItem(ACTIVE_CURSOR_KEY)||'default',{persist:false});


// Optional controls for standalone tile files use the board's existing
// palette, typography, state notification and keyboard interaction helpers.


const TILE_AUDIO_SETTING_TYPES=new Set([
  'hangman','wordypuzzle','minesweeper',
  'christmastimer','thanksgivingtimer','cookafeast','timer','halloweentimer','interactive','classmeter','racer','punchcards','collections','money','shapemanipulatives','spinner',
  'flyswat','quietcritters','trickortreat','pumpkinpatch','robothfw','chime','transitionbell','meditation','rainbowbreath','squishy'
]);
const TILE_AUDIO_TITLES=Object.freeze({
  hangman:'Hangman',wordypuzzle:'Wordy Puzzle',minesweeper:'Minesweeper',
  pumpkinpatch:'Pumpkin Patch',trickortreat:'Trick or Treat',
  christmastimer:'Christmas Timers',thanksgivingtimer:'Thanksgiving Timers',cookafeast:'Cook-A-Feast',halloweentimer:'Halloween Timer',squishy:'Squishy',timer:'Visual Timer',interactive:'Interactive Timers',classmeter:'Class Meter',meter:'Meter',racer:'Racer',punchcards:'Punchcards',
  collections:'Collections',money:'Money',shapemanipulatives:'Shape Manipulatives',spinner:'Spinner',flyswat:'Fly Swat',
  rainbowbreath:'Rainbow Breath',meditation:'Meditation',quietcritters:'Quiet Critters',robothfw:'Robot HFW',chime:'Chime',transitionbell:'Transition Bell'
});
const TILE_AUDIO_HOSTS=Object.freeze({
  pumpkinpatch:'.halloween-toolbar',trickortreat:'.trick-controls',
  christmastimer:'.timer-customization',thanksgivingtimer:'.timer-customization',cookafeast:'.progress-bar-customization',halloweentimer:'.timer-customization',timer:'.timer-customization',interactive:'.interactive-customization',racer:'.racer-customization',punchcards:'.punchcard-customization',
  money:'.money-customization',shapemanipulatives:'.shape-manipulatives-customization',spinner:'.spinner-customization',
  rainbowbreath:'.meditation-controls',meditation:'.meditation-controls',robothfw:'.robothfw-customization',chime:'.chime-controls',transitionbell:'.transition-bell-controls'
});


function setupModuleByType(m,type){
  setupCommon(m);
  if(type==='presentation')window.TeacherTilesPresentationTile.setup(m);
  if(window.TeacherTilesChoice.isChoice(type))TeacherTilesChoice.setup(m);
  if(type==='wordcloud'||type==='respond')window.TeacherTilesWordCloud.setup(m);
  if(type==='dice')window.TeacherTilesDice.setup(m);
  if(type==='flyswat')window.TeacherTilesFlySwat.setup(m);
  if(type==='seatingchart')window.TeacherTilesSeating.setup(m);
  if(type==='fishtank')window.TeacherTilesFishTank.setup(m);
  if(type==='sleepymonster')window.TeacherTilesSleepyMonster.setup(m);
  if(type==='quietcritters')window.TeacherTilesQuietCritters.setup(m);
  if(type==='chime')window.TeacherTilesChime.setup(m);
  if(type==='meditation'||type==='rainbowbreath')window.TeacherTilesMeditation.setup(m);
  if(type==='sentenceexpansion')window.TeacherTilesSentenceExpansion.setup(m);
  if(type==='spreadsheet')window.TeacherTilesSpreadsheet.setup(m);
  if(type==='reminders')window.TeacherTilesReminders.setup(m);
  if(type==='glitterjar')window.TeacherTilesGlitterJar.setup(m);
  if(type==='transitionbell')window.TeacherTilesTransitionBell.setup(m);
  if(type==='popsiclesticks')window.TeacherTilesPopsicleSticks.setup(m);
  if(type==='butterflygarden')window.TeacherTilesButterflyGarden.setup(m);
  if(type==='backgroundremover'){setupBoardPhotoDrop();window.TeacherTilesBackgroundRemover.setup(m);}
  if(type==='wordoftheday')window.TeacherTilesWordOfTheDay.setup(m);
  if(type==='quoteoftheday')window.TeacherTilesQuoteOfTheDay.setup(m);
  if(type==='visualdirections')window.TeacherTilesVisualDirections.setup(m);
  if(type==='colorpicker')window.TeacherTilesColorpicker.setup(m);
  if(type==='rainbow')window.TeacherTilesRainbow.setup(m);
  if(type==='piano')window.TeacherTilesPiano.setup(m);
  if(type==='musicscore')window.TeacherTilesMusicscore.setup(m);
  if(type==='richtext')window.TeacherTilesRichText.setup(m);
  if(type==='vocabulary')window.TeacherTilesVocabulary.setup(m);
  if(type==='essentialquestion')window.TeacherTilesEssentialQuestion.setup(m);
  if(type==='wordweb')window.TeacherTilesWordWeb.setup(m);
  if(type==='venndiagram')window.TeacherTilesVennDiagrams.setup(m);
  if(type==='timestables')window.TeacherTilesTimesTables.setup(m);
  if(type==='google')window.TeacherTilesGoogle.setup(m);
  if(type==='link')window.TeacherTilesLink.setup(m);
  if(m.classList.contains('classroom-widget')||['dice','seatingchart','fishtank','sleepymonster','quietcritters','butterflygarden','backgroundremover','boombox'].includes(type))setupClassroomTileControls(m);
  if(type==='sticky')setupSticky(m);
  if(type==='timer'||type==='halloweentimer'||type==='thanksgivingtimer'||type==='christmastimer')setupTimer(m);
  if(type==='pumpkincarving')window.TeacherTilesPumpkinCarving.setup(m);
  if(type==='pumpkinpatch')window.TeacherTilesPumpkinPatch.setup(m);
  if(type==='adventcalendar')window.TeacherTilesAdvent.setup(m);
  if(type==='trickortreat')window.TeacherTilesTrickOrTreat.setup(m);
  if(type==='interactive')setupHourglass(m);
  if(type==='clock')setupClock(m);
  if(type==='stopwatch')setupStopwatch(m);
  if(type==='draw')setupDraw(m);
  if(type==='magnifier')setupMagnifier(m);
  if(type==='dictionary')setupDictionary(m);
  if(type==='translation')setupTranslation(m);
  if(type==='attendance')setupAttendance(m);
  if(type==='livecaption')setupLiveCaption(m);
  if(type==='voicememo')setupVoiceMemo(m);
  if(type==='photobooth')setupPhotobooth(m);
  if(type==='mirror')setupMirror(m);
  if(type==='weather')setupWeather(m);
  if(type==='weatherwheel')setupWeatherWheel(m);
  if(type==='seasonwheel')setupSeasonWheel(m);
  if(type==='temperature')setupTemperature(m);
  if(type==='worldmap'||type==='usstates')setupWorldMap(m);
  if(type==='compass')setupCompass(m);
  if(type==='writinglines')setupWritingLines(m);
  if(type==='noise')window.TeacherTilesNoiseMeter.setup(m);
  if(type==='classroomjobs')window.TeacherTilesClassroomJobs.setup(m);
  if(type==='countdown')window.TeacherTilesCountdown.setup(m);
  if(type==='manipulativeclock')window.TeacherTilesPracticeClock.setup(m);
  if(m.classList.contains('sound-scene'))window.TeacherTilesSoundScenes.setup(m,type);
  if(m.classList.contains('math-lab'))window.TeacherTilesMath.setup(m,type);
  if(m.classList.contains('literacy-lab'))window.TeacherTilesLiteracy.setup(m,type);
  if(m.classList.contains('science-lab'))window.TeacherTilesScience.setup(m,type);
  if(m.classList.contains('geography-lab'))window.TeacherTilesGeography.setup(m,type);
  if(m.classList.contains('classroom-widgets'))window.TeacherTilesClassroom.setup(m,type);
  if(type==='pieslicer')window.TeacherTilesPieSlicer.setup(m);
  if(type==='scale')window.TeacherTilesScale.setup(m);
  if(type==='scoreboard')window.TeacherTilesScoreboard.setup(m);
  if(type==='qrcode'||type==='embed')window.TeacherTilesUrlTile.setup(m);
  if(type==='pdf')window.TeacherTilesPdf.setup(m);
  if(type==='soundboxes')window.TeacherTilesSoundBoxes.setup(m);
  if(type==='counters')setupCounters(m);
  if(type==='tenssticks')window.TeacherTilesTensSticks.setup(m);
  if(type==='tensblock')window.TeacherTilesTensSticks.setupBlock(m);
  if(type==='lavalamp')window.TeacherTilesLavaLamp.setup(m);
  if(window.TeacherTilesHanukkah.types.has(type))TeacherTilesHanukkah.setup(m);
  if(type==='coinflip')window.TeacherTilesCoinFlip.setup(m);
  if(type==='squishy')window.TeacherTilesSquishy.setup(m);
  if(type==='starchart')setupStarChart(m);
  if(type==='classmeter')setupClassMeter(m);
  if(type==='meter')TeacherTilesMeter.setup(m);
  if(type==='collections')setupCollections(m);
  if(type==='prizeboard')setupPrizeBoard(m);
  if(type==='pbisconsole')setupPbisConsole(m);
  if(type==='punchcards')setupPunchcards(m);
  if(type==='egghatching'||type==='flowerpots')window.TeacherTilesGrowthRewards.setup(m);
  if(type==='racer')setupRacer(m);
  if(type==='stoplight')setupStoplight(m);
  if(type==='groupmaker')setupGroupMaker(m);
  if(type==='lunchcount')setupLunchCount(m);
  if(type==='voting')setupVoting(m);
  if(type==='image')setupImage(m);
  if(type==='imagesearch')window.TeacherTilesImageSearch.setup(m);
  if(type==='youtube')setupYoutube(m);
  if(type==='ambiencevideo')setupAmbienceVideo(m);
  if(type==='windowshare')setupWindowShare(m);
  if(type==='boombox')window.TeacherTilesSoundscapes.setup(m);
  if(type==='christmastree')window.TeacherTilesChristmasTree.setup(m);
  if(type==='santaslist')window.TeacherTilesSantasList.setup(m);
  if(type==='christmascarols')window.TeacherTilesChristmasCarols.setup(m);
  if(type==='spinner')setupSpinner(m);
  if(type==='hangman')setupHangman(m);
  if(type==='wordypuzzle')setupWordyPuzzle(m);
  if(type==='minesweeper')setupMinesweeper(m);
  if(type==='cvcword')setupCVCWord(m);
  if(type==='highfrequency')setupHighFrequencyWords(m);
  if(type==='robothfw')setupRobotHfw(m);
  if(type==='customflashcards')setupCustomFlashcards(m);
  if(type==='abc')setupABC(m);
  if(type==='numberflashcards')setupNumberFlashcards(m);
  if(type==='ruler')setupRuler(m);
  if(type==='calculator')setupCalculator(m);
  if(type==='grapher')setupGrapher(m);
  if(type==='tablemaker')setupTableMaker(m);
  if(type==='tallychart')setupTallyChart(m);
  if(type==='periodictable')setupPeriodicTable(m);
  if(type==='money')setupMoney(m);
  if(type==='patternmaker')setupPatternMaker(m);
  if(type==='shapemanipulatives')setupShapeManipulatives(m);
  if(type==='shapes')setupShapes(m);
  if(type==='numberline')setupNumberLine(m);
  if(type==='hundredschart')setupHundredsChart(m);
  if(type==='tenframes')setupTenFrames(m);
  if(type==='textbubble')setupTextBubble(m);
  if(type==='todo')setupTodo(m);
  if(type==='visualschedule')setupVisualSchedule(m);
  if(type==='lessonplannertile')setupLessonPlannerTile(m);
  if(type==='progressbar')setupProgressBar(m);
  if(type==='thankfulturkey')TeacherTilesThanksgiving.setupTurkey(m);
  if(type==='cookafeast')TeacherTilesThanksgiving.setupFeast(m);
  if(type==='date')setupDate(m);
  if(type==='calendar')setupCalendar(m);
  setupTilePresentationControls(m,type);
  window.TeacherTilesMathControls.setup(m);
}


window.TeacherTilesPdf.enableBoardDrop(workspace);
const workspaceEmptyHint=document.getElementById('workspace-empty-hint');


const workspaceModuleObserver=new MutationObserver(updateWorkspaceEmptyState);
workspaceModuleObserver.observe(workspace,{childList:true,subtree:false});
updateWorkspaceEmptyState();

const workspaceSpellcheckObserver=new MutationObserver(records=>{
  for(const record of records){
    for(const node of record.addedNodes){
      if(node instanceof Element&&(node.classList.contains('module')||node.closest('.module')))disableModuleSpellcheck(node);
    }
  }
});
workspaceSpellcheckObserver.observe(workspace,{childList:true,subtree:true});

let snapGroupSequence=0;


const TEXT_ENTRY_SELECTOR='textarea,[contenteditable]:not([contenteditable="false"]),[role="textbox"],input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="url"],input[type="tel"],input[type="password"]';
let activeModuleTextEditor=null;
const moduleTextClickState=new WeakMap();


const FLOATING_TILE_SKIN_IDS=new Set(['stoplight-freestanding','progressbar-capsule','timer-freestanding','magnifier-classic']);

const TILE_FULLSCREEN_ENTER_ICON='<svg class="module-fullscreen-icon module-fullscreen-icon--enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5"/></svg>';
const TILE_FULLSCREEN_EXIT_ICON='<svg class="module-fullscreen-icon module-fullscreen-icon--exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h5V4M20 9h-5V4M15 20v-5h5M9 20v-5H4"/></svg>';
const TILE_PIN_OFF_ICON='<svg class="module-pin-icon module-pin-icon--off" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3-1-5Z"/><path d="M12 14v6"/></svg>';
const TILE_PIN_ON_ICON='<svg class="module-pin-icon module-pin-icon--on" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8l-1 5 3 3v2H6v-2l3-3-1-5Z" fill="currentColor"/><path d="M12 14v6"/></svg>';


document.addEventListener('pointerdown',event=>{
  if(!activeModuleTextEditor||!(event.target instanceof Node))return;
  if(event.target instanceof Element&&event.target.closest('[data-preserve-text-edit="true"]'))return;
  if(event.target===activeModuleTextEditor||activeModuleTextEditor.contains(event.target))return;
  exitModuleTextEdit(activeModuleTextEditor);
},true);

document.addEventListener('pointerdown',event=>{
  const field=document.activeElement;
  if(!(field instanceof HTMLElement)||!field.matches(TEXT_ENTRY_SELECTOR)||!(event.target instanceof Node))return;
  if(event.target instanceof Element&&event.target.closest('[data-preserve-text-edit="true"]'))return;
  if(event.target===field||field.contains(event.target))return;
  collapseTextEntrySelection(field);
},true);

document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&activeModuleTextEditor){
    event.preventDefault();
    exitModuleTextEdit(activeModuleTextEditor);
  }
},true);


const shapePaths={
  circle:'M50 4 A46 46 0 1 1 49.999 4 Z',
  triangle:'M50 5 L96 92 L4 92 Z',
  square:'M8 8 H92 V92 H8 Z',
  diamond:'M50 4 L96 50 L50 96 L4 50 Z',
  pentagon:'M50 4 L93.8 35.8 L77.1 87.2 H22.9 L6.2 35.8 Z',
  hexagon:'M25 6 H75 L96 50 L75 94 H25 L4 50 Z',
  star:'M50 4 L61.4 36.2 L95.5 36.9 L68.4 57.7 L78.2 90.4 L50 71 L21.8 90.4 L31.6 57.7 L4.5 36.9 L38.6 36.2 Z',
  heart:'M50 91 C42 82 10 63 7 35 C5 16 18 6 33 6 C42 6 48 11 50 18 C52 11 58 6 67 6 C82 6 95 16 93 35 C90 63 58 82 50 91 Z'
};


const timerSyncSoundEnds=new Map();


const PRIZE_STAT_OPTIONS=Object.freeze([
  Object.freeze({id:'studentEggPoints',label:'Egg Hatching Points',icon:'🥚',scope:'student'}),
  Object.freeze({id:'studentFlowerPoints',label:'Flower Pot Points',icon:'🌷',scope:'student'}),
  Object.freeze({id:'studentStars',label:'Student Stars',icon:'★',scope:'student'}),
  Object.freeze({id:'studentPunchcardPoints',label:'Punchcard Points',icon:'●',scope:'student'}),
  Object.freeze({id:'studentRaceWins',label:'Race Wins',icon:'🏁',scope:'student'}),
  Object.freeze({id:'classStars',label:'Whole-Class Stars',icon:'★',scope:'class'}),
  Object.freeze({id:'meterWins',label:'Class Meter Wins',icon:'🏆',scope:'class'}),
  Object.freeze({id:'jarsFilled',label:'Jars Filled',icon:'🫙',scope:'class'}),
  Object.freeze({id:'classPunchcardPoints',label:'Whole-Class Punchcard Points',icon:'●',scope:'class'})
]);


const LUNCH_COUNT_ICONS=[
  {src:'assets/lunch-icons/30.png',label:'Burger'},{src:'assets/lunch-icons/31.png',label:'Chicken sandwich'},
  {src:'assets/lunch-icons/32.png',label:'Pizza'},{src:'assets/lunch-icons/33.png',label:'Hot dog'},
  {src:'assets/lunch-icons/34.png',label:'Yogurt'},{src:'assets/lunch-icons/35.png',label:'Sandwich'},
  {src:'assets/lunch-icons/36.png',label:'Pasta'},{src:'assets/lunch-icons/37.png',label:'Spaghetti'},
  {src:'assets/lunch-icons/38.png',label:'Rice bowl'},{src:'assets/lunch-icons/39.png',label:'Snack'},
  {src:'assets/lunch-icons/40.png',label:'Chips'},{src:'assets/lunch-icons/41.png',label:'Taco'}
];


const EDITABLE_TILE_HEADINGS={
  livepolls:'.wordcloud-heading',moodcheckin:'.wordcloud-heading',respond:'.wordcloud-heading',wordcloud:'.wordcloud-heading',
  thankfulturkey:'.thanksgiving-heading',
  wordoftheday:'.widget-title',
  quoteoftheday:'.widget-title',
  colorpicker:'.widget-title',
  rainbow:'.widget-title',
  meditation:'.meditation-title',rainbowbreath:'.meditation-title',
  noise:'.nm-heading',
  squishy:'.squishy-heading',
  countdown:'.countdown-heading',
  mysteryegg:'.board-tool-title',beehive:'.board-tool-title',allaboard:'.board-tool-title',constructionsite:'.board-tool-title',chickencoop:'.board-tool-title',bouncingballs:'.board-tool-title',volcano:'.board-tool-title',balloon:'.board-tool-title',wobblytower:'.board-tool-title',constellations:'.board-tool-title',
  fractionbars:'.board-tool-title',geoboard:'.board-tool-title',numberbonds:'.board-tool-title',rekenrek:'.board-tool-title',placevalue:'.board-tool-title',arrays:'.board-tool-title',protractor:'.board-tool-title',measuringcups:'.board-tool-title',solids:'.board-tool-title',longdivision:'.board-tool-title',probabilitybag:'.board-tool-title',
  magneticletters:'.board-tool-title',sentencebuilder:'.board-tool-title',phonicsboard:'.board-tool-title',syllablesplitter:'.board-tool-title',wordfamilies:'.board-tool-title',handwritingmodel:'.board-tool-title',
  solarsystem:'.board-tool-title',moonphases:'.board-tool-title',circuitbuilder:'.board-tool-title',microscope:'.board-tool-title',humanbody:'.board-tool-title',magnetlab:'.board-tool-title',
  timeline:'.board-tool-title',globe:'.board-tool-title',communitybuilder:'.board-tool-title',
  stationrotation:'.board-tool-title',firstthen:'.board-tool-title',materialsneeded:'.board-tool-title',mustdomaydo:'.board-tool-title',documentcamera:'.board-tool-title',
  choiceboard:'.board-tool-title',communicationboard:'.board-tool-title',popits:'.board-tool-title',texttospeech:'.board-tool-title',
  manipulativeclock:'.board-tool-title',pieslicer:'.board-tool-title',scale:'.board-tool-title',
  scoreboard:'.board-tool-title',qrcode:'.board-tool-title',pdf:'.board-tool-title',embed:'.board-tool-title',
  soundboxes:'.soundboxes-title',tenssticks:'.tens-heading',counters:'.counter-title',
  lavalamp:'.lava-heading',
  pumpkincarving:'.halloween-heading',pumpkinpatch:'.halloween-heading',trickortreat:'.halloween-heading',
  adventcalendar:'.advent-heading',dreidel:'.hanukkah-heading',menorah:'.hanukkah-heading',
  coinflip:'.coinflip-heading',
  spreadsheet:'.sheet-heading',
  sentenceexpansion:'.sentence-heading',
  reminders:'.reminders-heading',
  glitterjar:'.glitter-jar-heading',
  piano:'.widget-title',
  musicscore:'.widget-title',
  vocabulary:'.widget-title',
  visualdirections:'.widget-title',
  timestables:'.widget-title',
  google:'.widget-title',
  link:'.widget-title',
  dice:'.dice-module h2',
  fishtank:'.fish-heading h2',
  sleepymonster:'.sleepymonster-heading h2',
  quietcritters:'.quietcritters-heading h2',
  chime:'.widget-title',
  butterflygarden:'.butterflygarden-heading h2',
  seatingchart:'.seating-title',
  imagesearch:'.image-search-header h2',

  collections:'.collection-title',
  groupmaker:'.groupmaker-heading strong',
  lunchcount:'.lunchcount-heading strong',
  voting:'.voting-heading strong',
  ruler:'.ruler-header>div>span',
  calculator:'.calculator-header>span',
  grapher:'.grapher-header strong',
  tablemaker:'.table-maker-title',
  tallychart:'.tally-chart-title',
  periodictable:'.periodic-header strong',
  money:'.money-header strong:first-of-type',
  cvcword:'.cvcword-header>div>span:first-child',
  highfrequency:'.highfrequency-header>div>span:first-child',
  customflashcards:'.customflashcards-header>div>span:first-child',
  abc:'.abc-header>div>span:first-child',
  numberflashcards:'.number-flashcards-header>div>span:first-child',
  numberline:'.numberline-heading>span:first-child',
  hundredschart:'.hundreds-header>div>span:first-child',
  tenframes:'.tenframes-heading>span:first-child',
  dictionary:'.dictionary-header strong',
  translation:'.translation-title',
  attendance:'.attendance-title',
  livecaption:'.livecaption-title',
  voicememo:'.voicememo-title',
  worldmap:'.worldmap-title',usstates:'.worldmap-title',
  compass:'.compass-title',
  shapes:'.shapes-header>div>span:first-child',
  hangman:'.hangman-kicker',
  wordypuzzle:'.wordy-kicker',
  photobooth:'.photobooth-title',
  backgroundremover:'.backgroundremover-title',
  mirror:'.mirror-title',
  weather:'.weather-title',
  temperature:'.temperature-title'
};

const TILE_HEADING_VISIBILITY_SELECTORS={
  livepolls:'.wordcloud-heading',moodcheckin:'.wordcloud-heading',respond:'.wordcloud-heading',wordcloud:'.wordcloud-heading',
  cookafeast:'.progress-bar-title',
  ...EDITABLE_TILE_HEADINGS,
  essentialquestion:'.widget-title',
  popsiclesticks:'.popsicle-sticks-title',
  ambiencevideo:'.ambience-video-heading',
  lessonplannertile:'.lesson-plan-tile__header>div',
  visualschedule:'.visual-schedule-title'
};


const PHOTOBOOTH_FILTERS={
  normal:'none',
  mono:'grayscale(1) contrast(1.12)',
  sepia:'sepia(.82) saturate(1.18) contrast(1.04)',
  pop:'saturate(1.75) contrast(1.18) brightness(1.04)',
  cool:'saturate(1.12) contrast(1.06) hue-rotate(176deg)',
  warm:'sepia(.24) saturate(1.32) contrast(1.05) brightness(1.04)'
};
let boardPhotoDropReady=false;


const activeCameraStreams=new Map();


window.addEventListener('pagehide',releaseAllCameraStreams);


const WEATHER_CODES={
  0:['Clear sky','☀'],1:['Mostly clear','🌤'],2:['Partly cloudy','⛅'],3:['Overcast','☁'],
  45:['Fog','≋'],48:['Icy fog','≋'],51:['Light drizzle','🌦'],53:['Drizzle','🌦'],55:['Heavy drizzle','🌧'],
  56:['Freezing drizzle','🌧'],57:['Freezing drizzle','🌧'],61:['Light rain','🌦'],63:['Rain','🌧'],65:['Heavy rain','🌧'],
  66:['Freezing rain','🌧'],67:['Freezing rain','🌧'],71:['Light snow','🌨'],73:['Snow','🌨'],75:['Heavy snow','❄'],77:['Snow grains','❄'],
  80:['Rain showers','🌦'],81:['Rain showers','🌧'],82:['Heavy showers','🌧'],85:['Snow showers','🌨'],86:['Heavy snow showers','❄'],
  95:['Thunderstorm','⛈'],96:['Thunderstorm with hail','⛈'],99:['Thunderstorm with hail','⛈']
};
let localCoordinatesPromise=null;


const WEATHER_WHEEL_ITEMS=[
  {name:'Sunny',icon:'☀️',color:'#ffd66b'},
  {name:'Partly cloudy',icon:'🌤️',color:'#bcdff4'},
  {name:'Cloudy',icon:'☁️',color:'#b8c3d1'},
  {name:'Rainy',icon:'🌧️',color:'#77b6df'},
  {name:'Stormy',icon:'⛈️',color:'#8b82b8'},
  {name:'Snowy',icon:'🌨️',color:'#d8edf7'},
  {name:'Windy',icon:'💨',color:'#9bd8d0'},
  {name:'Foggy',icon:'🌫️',color:'#c8ced3'}
];
const SEASON_WHEEL_ITEMS=[
  {name:'Spring',icon:'🌷',color:'#a9dfa9'},
  {name:'Summer',icon:'☀️',color:'#ffd66b'},
  {name:'Fall',icon:'🍂',color:'#e9a064'},
  {name:'Winter',icon:'❄️',color:'#a9d8ee'}
];


const WORLD_MAP_REGIONS=[
  {id:'north-america',name:'North America',hemisphere:'Northern and Western Hemispheres',fact:'North America stretches from the Arctic to the tropics and includes 23 independent countries.'},
  {id:'south-america',name:'South America',hemisphere:'Mostly Southern and Western Hemispheres',fact:'South America is home to the Andes, the world’s longest continental mountain range.'},
  {id:'europe',name:'Europe',hemisphere:'Northern Hemisphere; Eastern and Western Hemispheres',fact:'Europe and Asia share one large landmass called Eurasia.'},
  {id:'africa',name:'Africa',hemisphere:'All four hemispheres',fact:'Both the Equator and Prime Meridian cross Africa, placing it in all four hemispheres.'},
  {id:'asia',name:'Asia',hemisphere:'Mostly Northern and Eastern Hemispheres',fact:'Asia is the largest continent by both land area and population.'},
  {id:'australia',name:'Australia',hemisphere:'Southern and Eastern Hemispheres',fact:'Australia is the smallest continent and is surrounded by the Indian and Pacific Oceans.'},
  {id:'antarctica',name:'Antarctica',hemisphere:'Southern Hemisphere',fact:'Antarctica surrounds the South Pole and is the coldest continent on Earth.'}
];


const COMPASS_PARTS={
  needle:{name:'Direction needle',copy:'The colored end points toward the selected heading. Grab the compass and spin it to practice finding directions.'},
  cardinal:{name:'Cardinal directions',copy:'North, east, south, and west are the four main—or cardinal—directions.'},
  intercardinal:{name:'Intercardinal directions',copy:'Northeast, southeast, southwest, and northwest sit halfway between the cardinal directions.'},
  degrees:{name:'Degree ring',copy:'A full turn is 360°. North is 0°, east is 90°, south is 180°, and west is 270°.'}
};


const SHAPES_TILE_DATA=[
  {id:'circle',name:'Circle',path:'M44 100 A76 76 0 0 1 196 100 A76 76 0 0 1 44 100 Z',sides:'0',vertices:'0',family:'Curved shape',fact:'A circle is perfectly round. Every point on its edge is the same distance from its center.'},
  {id:'square',name:'Square',path:'M48 28 H192 V172 H48 Z',sides:'4',vertices:'4',family:'Quadrilateral',fact:'A square has four equal sides and four right angles. Opposite sides are parallel.'},
  {id:'star',name:'Star',path:'M120 14 L145 70 L206 75 L159 115 L176 177 L120 143 L64 177 L81 115 L34 75 L95 70 Z',sides:'10',vertices:'10',family:'Concave polygon',fact:'This five-point star has ten straight sides and ten vertices: five outer points and five inner corners.'},
  {id:'triangle',name:'Triangle',path:'M120 22 L218 174 H22 Z',sides:'3',vertices:'3',family:'Triangle',fact:'Every triangle has three straight sides, three vertices, and interior angles that add to 180°.'},
  {id:'oval',name:'Oval',path:'M20 100 A100 58 0 0 1 220 100 A100 58 0 0 1 20 100 Z',sides:'0',vertices:'0',family:'Curved shape',fact:'An oval is a closed curved shape that is longer in one direction. It has no straight sides or vertices.'},
  {id:'diamond',name:'Diamond',path:'M120 16 L222 100 L120 184 L18 100 Z',sides:'4',vertices:'4',family:'Rhombus',fact:'A diamond, or rhombus, has four equal sides. Its opposite sides are parallel and opposite angles are equal.'},
  {id:'hexagon',name:'Hexagon',path:'M72 18 H168 L216 100 L168 182 H72 L24 100 Z',sides:'6',vertices:'6',family:'Polygon',fact:'A hexagon has six straight sides and six vertices. A regular hexagon has six equal sides and angles.'},
  {id:'rectangle',name:'Rectangle',path:'M24 52 H216 V148 H24 Z',sides:'4',vertices:'4',family:'Quadrilateral',fact:'A rectangle has four right angles. Its opposite sides are equal in length and parallel.'},
  {id:'pentagon',name:'Pentagon',path:'M120 14 L210 80 L176 186 H64 L30 80 Z',sides:'5',vertices:'5',family:'Polygon',fact:'A pentagon has five straight sides and five vertices. A regular pentagon has five equal sides.'},
  {id:'octagon',name:'Octagon',path:'M70 14 H170 L226 70 V130 L170 186 H70 L14 130 V70 Z',sides:'8',vertices:'8',family:'Polygon',fact:'An octagon has eight straight sides and eight vertices. Stop signs are shaped like regular octagons.'}
];


const VISUAL_SCHEDULE_ICONS=[
  {src:'assets/schedule-icons/15.png',label:'Lunch'},
  {src:'assets/schedule-icons/16.png',label:'Math'},
  {src:'assets/schedule-icons/17.png',label:'Reading'},
  {src:'assets/schedule-icons/18.png',label:'Recess'},
  {src:'assets/schedule-icons/19.png',label:'Science'},
  {src:'assets/schedule-icons/20.png',label:'Celebration'},
  {src:'assets/schedule-icons/21.png',label:'Morning'},
  {src:'assets/schedule-icons/22.png',label:'Arrival'},
  {src:'assets/schedule-icons/23.png',label:'Spanish'},
  {src:'assets/schedule-icons/24.png',label:'Writing'},
  {src:'assets/schedule-icons/25.png',label:'Art'},
  {src:'assets/schedule-icons/26.png',label:'PE'},
  {src:'assets/schedule-icons/27.png',label:'Rest'},
  {src:'assets/schedule-icons/28.png',label:'Computer'},
  {src:'assets/schedule-icons/29.png',label:'Music'}
];


const CALENDAR_STORAGE_KEY='teachertiles-calendar-events-v1';


window.TeacherTilesRefreshLessonPlannerTiles=()=>{
  const tiles=[...document.querySelectorAll('.lesson-plan-tile')];
  tiles.forEach(tile=>tile._refreshLessonPlans?.());
  if(tiles.length)notifyBoardChanged('lesson-planner-plans');
};


const TABLE_MAKER_COLORS=['#4f8fe8','#ef6f78','#f0b44d','#55ae7b','#8d6bdd','#38aab7','#e47ca8','#7e91a8','#dd7a43','#74a84f','#5965c9','#c35c84'];


workspace.addEventListener('dragover',e=>{const types=[...e.dataTransfer.types];if(types.includes('Files')||types.includes('text/uri-list')||types.includes('text/html')||types.includes('text/plain'))e.preventDefault()});
workspace.addEventListener('drop',e=>{if(e.target.closest('.image-module'))return;const src=getDraggedImageSource(e.dataTransfer);if(!src)return;e.preventDefault();const p=screenToBoard(e.clientX,e.clientY);const m=createModule('image',p.x,p.y);if(src.file)m?._setImage?.(src.file);else if(src.url)m?._setImageUrl?.(src.url,{attribution:src.attribution})});

const THEME_STORAGE_KEY='modular-space-theme';
const TEACHERTILES_THEMES=new Set([
  ...window.TeacherTilesMotionScenes.choices.map(v=>v.id),
'autumn-forest','autumn-forest-light','feast','feast-light','leaves','leaves-light',
  'webbed-light','webbed','haunted-house-light','haunted-house','pumpkin-orange','pumpkin-yellow',
  'fireplace-light','fireplace','campfire-light','campfire','fireflies-light','fireflies','beach-light','beach','christmas-tree-light','christmas-tree',
  "outer-space-light","outer-space","frosted-window-light","frosted-window",
  "basic-red","basic-orange","basic-yellow","basic-green","basic-blue","basic-indigo","basic-violet","bamboo-yellow","bamboo-brown","bamboo-green",
  'underwater-ocean','rainy-window','underwater-ocean-light','rainy-window-light',
  'light','dark','gray',
'deep-midnight-blue','deep-aurora-purple','deep-cosmic-depths','pastels2-peach','pastels2-apricot','pastels2-mint','pastels2-aqua','pastels2-blush','flowers-rose','flowers-sage','flowers-sky','flowers-lilac','flowers-buttercream',
  'pastel-red','pastel-yellow','pastel-green','pastel-blue','pastel-lilac',
  'polka-berry','polka-sunshine','polka-mint','polka-sky','polka-lavender',
  'programmer-green','programmer-red','programmer-yellow','programmer-blue',
  'wood-oak','wood-spruce','wood-redwood','wood-cherry',
  'notebook-red','notebook-blue','notebook-black',
  'cardboard-kraft','cardboard-white','cardboard-blue','cardboard-rose',
  'metal-copper','metal-iron','metal-dark-steel','metal-cobalt',
  'cosmos-nebula','cosmos-pulsar','cosmos-milky-way','cosmos-red-dwarf',
  'corkboard-red','corkboard-blue','corkboard-green','corkboard-gold'
]);
const THEME_BODY_CLASSES=[
  ...window.TeacherTilesMotionScenes.choices.map(v=>'theme-'+v.id),
'theme-autumn-forest','theme-autumn-forest-light','theme-feast','theme-feast-light','theme-leaves','theme-leaves-light',
'theme-deep-midnight-blue','theme-deep-aurora-purple','theme-deep-cosmic-depths','theme-pastels2-peach','theme-pastels2-apricot','theme-pastels2-mint','theme-pastels2-aqua','theme-pastels2-blush','theme-flowers-rose','theme-flowers-sage','theme-flowers-sky','theme-flowers-lilac','theme-flowers-buttercream',
  'theme-webbed-light','theme-webbed','theme-haunted-house-light','theme-haunted-house','theme-pumpkin-orange','theme-pumpkin-yellow',
  'theme-fireplace-light','theme-fireplace','theme-campfire-light','theme-campfire','theme-fireflies-light','theme-fireflies','theme-beach-light','theme-beach','theme-christmas-tree-light','theme-christmas-tree',
  "theme-outer-space-light","theme-outer-space","theme-frosted-window-light","theme-frosted-window",
  "theme-basic-red","theme-basic-orange","theme-basic-yellow","theme-basic-green","theme-basic-blue","theme-basic-indigo","theme-basic-violet","theme-bamboo-yellow","theme-bamboo-brown","theme-bamboo-green",
  'theme-underwater-ocean','theme-rainy-window','theme-underwater-ocean-light','theme-rainy-window-light',
  'dark','theme-gray',
  'theme-pastel-red','theme-pastel-yellow','theme-pastel-green','theme-pastel-blue','theme-pastel-lilac',
  'theme-polka-berry','theme-polka-sunshine','theme-polka-mint','theme-polka-sky','theme-polka-lavender',
  'theme-programmer-green','theme-programmer-red','theme-programmer-yellow','theme-programmer-blue',
  'theme-wood-oak','theme-wood-spruce','theme-wood-redwood','theme-wood-cherry',
  'theme-notebook-red','theme-notebook-blue','theme-notebook-black',
  'theme-cardboard-kraft','theme-cardboard-white','theme-cardboard-blue','theme-cardboard-rose',
  'theme-metal-copper','theme-metal-iron','theme-metal-dark-steel','theme-metal-cobalt',
  'theme-cosmos-nebula','theme-cosmos-pulsar','theme-cosmos-milky-way','theme-cosmos-red-dwarf',
  'theme-corkboard-red','theme-corkboard-blue','theme-corkboard-green','theme-corkboard-gold'
];


const THEME_ENTITLEMENT_PREFIXES=[
  ...window.TeacherTilesMotionScenes.packs.map(p=>[p.id,p.productId]),
['autumn-forest','theme-autumn-forest'],['feast','theme-feast'],['leaves','theme-leaves'],
['deep-','theme-deep'],['pastels2-','theme-pastels2'],['flowers-','theme-flowers'],
  ['webbed','theme-webbed'],['haunted-house','theme-haunted-house'],['pumpkin','theme-pumpkin'],
  ['fireplace','theme-fireplace'],['campfire','theme-campfire'],['fireflies','theme-fireflies'],['beach','theme-beach'],['christmas-tree','theme-christmas-tree'],
  ['outer-space','theme-outer-space'],['frosted-window','theme-frosted-window'],
  ['basic-','theme-basic'],
  ['bamboo-','theme-bamboo'],
  ['underwater-','theme-underwater'],['rainy-','theme-rainy-window'],
  ['pastel-','theme-pastel'],['polka-','theme-polka-dot'],['programmer-','theme-programmer'],
  ['wood-','theme-wood'],['notebook-','theme-notebook'],['cardboard-','theme-cardboard'],
  ['metal-','theme-metal'],['cosmos-','theme-cosmos'],['corkboard-','theme-corkboard']
];
const SHELF_ENTITLEMENTS={
  ...Object.fromEntries(window.TeacherTilesMotionScenes.packs.flatMap(p=>[[p.id+'-theme-pack',p.productId],[p.id+'-theme-fan',p.productId]])),
'autumn-forest-theme-pack':'theme-autumn-forest','autumn-forest-theme-fan':'theme-autumn-forest','feast-theme-pack':'theme-feast','feast-theme-fan':'theme-feast','leaves-theme-pack':'theme-leaves','leaves-theme-fan':'theme-leaves',

'deep-theme-pack':'theme-deep','deep-theme-fan':'theme-deep','pastels2-theme-pack':'theme-pastels2','pastels2-theme-fan':'theme-pastels2','flowers-theme-pack':'theme-flowers','flowers-theme-fan':'theme-flowers',
  'webbed-theme-pack':'theme-webbed','webbed-theme-fan':'theme-webbed','haunted-house-theme-pack':'theme-haunted-house','haunted-house-theme-fan':'theme-haunted-house','pumpkin-theme-pack':'theme-pumpkin','pumpkin-theme-fan':'theme-pumpkin',
  'fireplace-theme-pack':'theme-fireplace','fireplace-theme-fan':'theme-fireplace','campfire-theme-pack':'theme-campfire','campfire-theme-fan':'theme-campfire','fireflies-theme-pack':'theme-fireflies','fireflies-theme-fan':'theme-fireflies','beach-theme-pack':'theme-beach','beach-theme-fan':'theme-beach','christmas-tree-theme-pack':'theme-christmas-tree','christmas-tree-theme-fan':'theme-christmas-tree',
  'outer-space-theme-pack':'theme-outer-space','outer-space-theme-fan':'theme-outer-space','frosted-window-theme-pack':'theme-frosted-window','frosted-window-theme-fan':'theme-frosted-window',
  'basic-theme-pack':'theme-basic','basic-theme-fan':'theme-basic',
  'bamboo-theme-pack':'theme-bamboo','bamboo-theme-fan':'theme-bamboo',
  'underwater-theme-pack':'theme-underwater','underwater-theme-fan':'theme-underwater',
  'rainy-window-theme-pack':'theme-rainy-window','rainy-window-theme-fan':'theme-rainy-window',
  'pastel-theme-pack':'theme-pastel','pastel-theme-fan':'theme-pastel',
  'polka-dot-theme-pack':'theme-polka-dot','polka-dot-theme-fan':'theme-polka-dot',
  'programmer-theme-pack':'theme-programmer','programmer-theme-fan':'theme-programmer',
  'wood-theme-pack':'theme-wood','wood-theme-fan':'theme-wood',
  'notebook-theme-pack':'theme-notebook','notebook-theme-fan':'theme-notebook',
  'cardboard-theme-pack':'theme-cardboard','cardboard-theme-fan':'theme-cardboard',
  'metal-theme-pack':'theme-metal','metal-theme-fan':'theme-metal',
  'cosmos-theme-pack':'theme-cosmos','cosmos-theme-fan':'theme-cosmos',
  'corkboard-theme-pack':'theme-corkboard','corkboard-theme-fan':'theme-corkboard',
  'emoji-sticker-pack':'sticker-emoji','emoji-sticker-drawer':'sticker-emoji',
  'nature-emojis-sticker-pack':'sticker-nature-emojis','nature-emojis-sticker-drawer':'sticker-nature-emojis',
  'animal-emojis-sticker-pack':'sticker-animal-emojis','animal-emojis-sticker-drawer':'sticker-animal-emojis',
  'more-faces-sticker-pack':'sticker-more-faces','more-faces-sticker-drawer':'sticker-more-faces',
  'symbols-sticker-pack':'sticker-symbols','symbols-sticker-drawer':'sticker-symbols',
  'food-sticker-pack':'sticker-food','food-sticker-drawer':'sticker-food',
  'colored-hearts-sticker-pack':'sticker-colored-hearts','colored-hearts-sticker-drawer':'sticker-colored-hearts',
  'decorative-hearts-sticker-pack':'sticker-decorative-hearts','decorative-hearts-sticker-drawer':'sticker-decorative-hearts',
  'country-flags-sticker-pack':'sticker-country-flags','country-flags-sticker-drawer':'sticker-country-flags'
};


window.addEventListener('teachertiles:accountchange',syncCosmeticEntitlements);


let activeBoardTheme='light';


applyTeacherTheme('light',{persist:false});
window.TeacherTilesTheme={get selected(){return activeBoardTheme},showBoard:()=>applyTeacherTheme(activeBoardTheme,{persist:false,presentation:true}),hideBoard:()=>applyTeacherTheme('light',{persist:false,presentation:true})};

fullscreenToggle.addEventListener('click',async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{}});
document.addEventListener('fullscreenchange',()=>{
  const fullscreenElement=document.fullscreenElement;
  const active=Boolean(fullscreenElement);
  fullscreenToggle.classList.toggle('is-fullscreen-active',active);
  fullscreenToggle.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
  syncTileFullscreenControls();syncPinnedTilesToCamera();
  {
    document.querySelectorAll('.module').forEach(module=>{
      if(module._tileFullscreenGeometry)restoreTileFullscreenGeometry(module);
    });
  }
});
// Viewport resizing does not change coordinates on the fixed-size board. Fullscreen
// layout can briefly report offsetLeft/Top as zero; never persist those offsets.
window.addEventListener('resize',()=>syncPinnedTilesToCamera());


// ClassConnect frames never expose the shop or collection shelves.
if(!window.ClassConnectPolicy){
  populateGeneratedStickerPacks();
  setupCollectionShelf();
  setupCustomizeLauncher();
}


const PERIODIC_ELEMENTS=[{"n":1,"symbol":"H","name":"Hydrogen","mass":"1.008","period":1,"group":1,"row":1,"col":1,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"s"},{"n":2,"symbol":"He","name":"Helium","mass":"4.003","period":1,"group":18,"row":1,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":3,"symbol":"Li","name":"Lithium","mass":"6.941","period":2,"group":1,"row":2,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":4,"symbol":"Be","name":"Beryllium","mass":"9.012","period":2,"group":2,"row":2,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":5,"symbol":"B","name":"Boron","mass":"10.812","period":2,"group":13,"row":2,"col":13,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":6,"symbol":"C","name":"Carbon","mass":"12.011","period":2,"group":14,"row":2,"col":14,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":7,"symbol":"N","name":"Nitrogen","mass":"14.007","period":2,"group":15,"row":2,"col":15,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":8,"symbol":"O","name":"Oxygen","mass":"15.999","period":2,"group":16,"row":2,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":9,"symbol":"F","name":"Fluorine","mass":"18.998","period":2,"group":17,"row":2,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":10,"symbol":"Ne","name":"Neon","mass":"20.18","period":2,"group":18,"row":2,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":11,"symbol":"Na","name":"Sodium","mass":"22.99","period":3,"group":1,"row":3,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":12,"symbol":"Mg","name":"Magnesium","mass":"24.305","period":3,"group":2,"row":3,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":13,"symbol":"Al","name":"Aluminium","mass":"26.982","period":3,"group":13,"row":3,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":14,"symbol":"Si","name":"Silicon","mass":"28.086","period":3,"group":14,"row":3,"col":14,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":15,"symbol":"P","name":"Phosphorus","mass":"30.974","period":3,"group":15,"row":3,"col":15,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":16,"symbol":"S","name":"Sulfur","mass":"32.067","period":3,"group":16,"row":3,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":17,"symbol":"Cl","name":"Chlorine","mass":"35.453","period":3,"group":17,"row":3,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":18,"symbol":"Ar","name":"Argon","mass":"39.948","period":3,"group":18,"row":3,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":19,"symbol":"K","name":"Potassium","mass":"39.098","period":4,"group":1,"row":4,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":20,"symbol":"Ca","name":"Calcium","mass":"40.078","period":4,"group":2,"row":4,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":21,"symbol":"Sc","name":"Scandium","mass":"44.956","period":4,"group":3,"row":4,"col":3,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":22,"symbol":"Ti","name":"Titanium","mass":"47.867","period":4,"group":4,"row":4,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":23,"symbol":"V","name":"Vanadium","mass":"50.944","period":4,"group":5,"row":4,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":24,"symbol":"Cr","name":"Chromium","mass":"51.996","period":4,"group":6,"row":4,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":25,"symbol":"Mn","name":"Manganese","mass":"54.938","period":4,"group":7,"row":4,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":26,"symbol":"Fe","name":"Iron","mass":"55.845","period":4,"group":8,"row":4,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":27,"symbol":"Co","name":"Cobalt","mass":"58.933","period":4,"group":9,"row":4,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":28,"symbol":"Ni","name":"Nickel","mass":"58.693","period":4,"group":10,"row":4,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":29,"symbol":"Cu","name":"Copper","mass":"63.546","period":4,"group":11,"row":4,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":30,"symbol":"Zn","name":"Zinc","mass":"65.39","period":4,"group":12,"row":4,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":31,"symbol":"Ga","name":"Gallium","mass":"69.723","period":4,"group":13,"row":4,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":32,"symbol":"Ge","name":"Germanium","mass":"72.61","period":4,"group":14,"row":4,"col":14,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":33,"symbol":"As","name":"Arsenic","mass":"74.922","period":4,"group":15,"row":4,"col":15,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":34,"symbol":"Se","name":"Selenium","mass":"78.96","period":4,"group":16,"row":4,"col":16,"category":"Reactive nonmetal","categoryKey":"reactive-nonmetal","block":"p"},{"n":35,"symbol":"Br","name":"Bromine","mass":"79.904","period":4,"group":17,"row":4,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":36,"symbol":"Kr","name":"Krypton","mass":"83.8","period":4,"group":18,"row":4,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":37,"symbol":"Rb","name":"Rubidium","mass":"85.468","period":5,"group":1,"row":5,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":38,"symbol":"Sr","name":"Strontium","mass":"87.62","period":5,"group":2,"row":5,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":39,"symbol":"Y","name":"Yttrium","mass":"88.906","period":5,"group":3,"row":5,"col":3,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":40,"symbol":"Zr","name":"Zirconium","mass":"91.224","period":5,"group":4,"row":5,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":41,"symbol":"Nb","name":"Niobium","mass":"92.906","period":5,"group":5,"row":5,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":42,"symbol":"Mo","name":"Molybdenum","mass":"95.94","period":5,"group":6,"row":5,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":43,"symbol":"Tc","name":"Technetium","mass":"98","period":5,"group":7,"row":5,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":44,"symbol":"Ru","name":"Ruthenium","mass":"101.07","period":5,"group":8,"row":5,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":45,"symbol":"Rh","name":"Rhodium","mass":"102.906","period":5,"group":9,"row":5,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":46,"symbol":"Pd","name":"Palladium","mass":"106.42","period":5,"group":10,"row":5,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":47,"symbol":"Ag","name":"Silver","mass":"107.868","period":5,"group":11,"row":5,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":48,"symbol":"Cd","name":"Cadmium","mass":"112.412","period":5,"group":12,"row":5,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":49,"symbol":"In","name":"Indium","mass":"114.818","period":5,"group":13,"row":5,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":50,"symbol":"Sn","name":"Tin","mass":"118.711","period":5,"group":14,"row":5,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":51,"symbol":"Sb","name":"Antimony","mass":"121.76","period":5,"group":15,"row":5,"col":15,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":52,"symbol":"Te","name":"Tellurium","mass":"127.6","period":5,"group":16,"row":5,"col":16,"category":"Metalloid","categoryKey":"metalloid","block":"p"},{"n":53,"symbol":"I","name":"Iodine","mass":"126.904","period":5,"group":17,"row":5,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":54,"symbol":"Xe","name":"Xenon","mass":"131.29","period":5,"group":18,"row":5,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":55,"symbol":"Cs","name":"Caesium","mass":"132.905","period":6,"group":1,"row":6,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":56,"symbol":"Ba","name":"Barium","mass":"137.328","period":6,"group":2,"row":6,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":57,"symbol":"La","name":"Lanthanum","mass":"138.906","period":6,"group":3,"row":6,"col":3,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":58,"symbol":"Ce","name":"Cerium","mass":"140.116","period":6,"group":null,"row":8,"col":4,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":59,"symbol":"Pr","name":"Praseodymium","mass":"140.908","period":6,"group":null,"row":8,"col":5,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":60,"symbol":"Nd","name":"Neodymium","mass":"144.24","period":6,"group":null,"row":8,"col":6,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":61,"symbol":"Pm","name":"Promethium","mass":"145","period":6,"group":null,"row":8,"col":7,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":62,"symbol":"Sm","name":"Samarium","mass":"150.36","period":6,"group":null,"row":8,"col":8,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":63,"symbol":"Eu","name":"Europium","mass":"151.964","period":6,"group":null,"row":8,"col":9,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":64,"symbol":"Gd","name":"Gadolinium","mass":"157.25","period":6,"group":null,"row":8,"col":10,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":65,"symbol":"Tb","name":"Terbium","mass":"158.925","period":6,"group":null,"row":8,"col":11,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":66,"symbol":"Dy","name":"Dysprosium","mass":"162.5","period":6,"group":null,"row":8,"col":12,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":67,"symbol":"Ho","name":"Holmium","mass":"164.93","period":6,"group":null,"row":8,"col":13,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":68,"symbol":"Er","name":"Erbium","mass":"167.26","period":6,"group":null,"row":8,"col":14,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":69,"symbol":"Tm","name":"Thulium","mass":"168.934","period":6,"group":null,"row":8,"col":15,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":70,"symbol":"Yb","name":"Ytterbium","mass":"173.04","period":6,"group":null,"row":8,"col":16,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":71,"symbol":"Lu","name":"Lutetium","mass":"174.967","period":6,"group":null,"row":8,"col":17,"category":"Lanthanide","categoryKey":"lanthanide","block":"f"},{"n":72,"symbol":"Hf","name":"Hafnium","mass":"178.49","period":6,"group":4,"row":6,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":73,"symbol":"Ta","name":"Tantalum","mass":"180.948","period":6,"group":5,"row":6,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":74,"symbol":"W","name":"Tungsten","mass":"183.84","period":6,"group":6,"row":6,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":75,"symbol":"Re","name":"Rhenium","mass":"186.207","period":6,"group":7,"row":6,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":76,"symbol":"Os","name":"Osmium","mass":"190.23","period":6,"group":8,"row":6,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":77,"symbol":"Ir","name":"Iridium","mass":"192.217","period":6,"group":9,"row":6,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":78,"symbol":"Pt","name":"Platinum","mass":"195.078","period":6,"group":10,"row":6,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":79,"symbol":"Au","name":"Gold","mass":"196.967","period":6,"group":11,"row":6,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":80,"symbol":"Hg","name":"Mercury","mass":"200.59","period":6,"group":12,"row":6,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":81,"symbol":"Tl","name":"Thallium","mass":"204.383","period":6,"group":13,"row":6,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":82,"symbol":"Pb","name":"Lead","mass":"207.2","period":6,"group":14,"row":6,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":83,"symbol":"Bi","name":"Bismuth","mass":"208.98","period":6,"group":15,"row":6,"col":15,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":84,"symbol":"Po","name":"Polonium","mass":"209","period":6,"group":16,"row":6,"col":16,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":85,"symbol":"At","name":"Astatine","mass":"210","period":6,"group":17,"row":6,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":86,"symbol":"Rn","name":"Radon","mass":"222","period":6,"group":18,"row":6,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"},{"n":87,"symbol":"Fr","name":"Francium","mass":"223","period":7,"group":1,"row":7,"col":1,"category":"Alkali metal","categoryKey":"alkali-metal","block":"s"},{"n":88,"symbol":"Ra","name":"Radium","mass":"226","period":7,"group":2,"row":7,"col":2,"category":"Alkaline earth metal","categoryKey":"alkaline-earth-metal","block":"s"},{"n":89,"symbol":"Ac","name":"Actinium","mass":"227","period":7,"group":3,"row":7,"col":3,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":90,"symbol":"Th","name":"Thorium","mass":"232.038","period":7,"group":null,"row":9,"col":4,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":91,"symbol":"Pa","name":"Protactinium","mass":"231.036","period":7,"group":null,"row":9,"col":5,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":92,"symbol":"U","name":"Uranium","mass":"238.029","period":7,"group":null,"row":9,"col":6,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":93,"symbol":"Np","name":"Neptunium","mass":"237","period":7,"group":null,"row":9,"col":7,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":94,"symbol":"Pu","name":"Plutonium","mass":"244","period":7,"group":null,"row":9,"col":8,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":95,"symbol":"Am","name":"Americium","mass":"243","period":7,"group":null,"row":9,"col":9,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":96,"symbol":"Cm","name":"Curium","mass":"247","period":7,"group":null,"row":9,"col":10,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":97,"symbol":"Bk","name":"Berkelium","mass":"247","period":7,"group":null,"row":9,"col":11,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":98,"symbol":"Cf","name":"Californium","mass":"251","period":7,"group":null,"row":9,"col":12,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":99,"symbol":"Es","name":"Einsteinium","mass":"252","period":7,"group":null,"row":9,"col":13,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":100,"symbol":"Fm","name":"Fermium","mass":"257","period":7,"group":null,"row":9,"col":14,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":101,"symbol":"Md","name":"Mendelevium","mass":"258","period":7,"group":null,"row":9,"col":15,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":102,"symbol":"No","name":"Nobelium","mass":"259","period":7,"group":null,"row":9,"col":16,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":103,"symbol":"Lr","name":"Lawrencium","mass":"262","period":7,"group":null,"row":9,"col":17,"category":"Actinide","categoryKey":"actinide","block":"f"},{"n":104,"symbol":"Rf","name":"Rutherfordium","mass":"267","period":7,"group":4,"row":7,"col":4,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":105,"symbol":"Db","name":"Dubnium","mass":"268","period":7,"group":5,"row":7,"col":5,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":106,"symbol":"Sg","name":"Seaborgium","mass":"269","period":7,"group":6,"row":7,"col":6,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":107,"symbol":"Bh","name":"Bohrium","mass":"270","period":7,"group":7,"row":7,"col":7,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":108,"symbol":"Hs","name":"Hassium","mass":"269","period":7,"group":8,"row":7,"col":8,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":109,"symbol":"Mt","name":"Meitnerium","mass":"278","period":7,"group":9,"row":7,"col":9,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":110,"symbol":"Ds","name":"Darmstadtium","mass":"281","period":7,"group":10,"row":7,"col":10,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":111,"symbol":"Rg","name":"Roentgenium","mass":"281","period":7,"group":11,"row":7,"col":11,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":112,"symbol":"Cn","name":"Copernicium","mass":"285","period":7,"group":12,"row":7,"col":12,"category":"Transition metal","categoryKey":"transition-metal","block":"d"},{"n":113,"symbol":"Nh","name":"Nihonium","mass":"284","period":7,"group":13,"row":7,"col":13,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":114,"symbol":"Fl","name":"Flerovium","mass":"289","period":7,"group":14,"row":7,"col":14,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":115,"symbol":"Mc","name":"Moscovium","mass":"288","period":7,"group":15,"row":7,"col":15,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":116,"symbol":"Lv","name":"Livermorium","mass":"293","period":7,"group":16,"row":7,"col":16,"category":"Post-transition metal","categoryKey":"post-transition-metal","block":"p"},{"n":117,"symbol":"Ts","name":"Tennessine","mass":"292","period":7,"group":17,"row":7,"col":17,"category":"Halogen","categoryKey":"halogen","block":"p"},{"n":118,"symbol":"Og","name":"Oganesson","mass":"294","period":7,"group":18,"row":7,"col":18,"category":"Noble gas","categoryKey":"noble-gas","block":"p"}];

const CVC_WORD_SETS={"a":["cab","dab","jab","lab","tab","nab","tad","bad","dad","had","lad","pad","mad","rad","sad","wag","bag","gag","lag","nag","sag","rag","tag","hag","Sam","dam","ham"],"e":["bed","wed","fed","led","red","Ted","zed","Jed","Ned","beg","leg","peg","keg","Meg","neg","Ben","den","men","pen","ten","hen","Zen","Ken","Yen","bet","get","jet"],"i":["bib","fib","rib","jib","sib","bid","did","hid","kid","lid","rid","big","dig","fig","pig","rig","wig","jig","zig","dim","him","Kim","rim","Tim","Jim","Vim","bin"],"o":["cob","gob","job","lob","mob","rob","sob","dog","fog","jog","log","cop","hop","mop","pop","top","cot","dot","hot","not","pot","God","rod","pod","mod","cod","bop"],"u":["cub","hub","rub","pug","sub","tub","nub","rug","pub","dub","bud","tug","dud","mud","cud","gum","bug","dug","hug","hum","jug","lug","mug","mum"]};


const HIGH_FREQUENCY_WORD_SETS={"k":["can","I","the","we","see","a","like","to","and","go","you","do","my","are","with","he","is","little","she","was","for","have","of","they","said","want","here","me","this","what","help","too","has","play","where","look","good","who","come","does"],"1":["a","can","do","go","has","the","I","like","to","you","this","is","my","look","little","where","here","play","we","one","me","she","with","for","and","have","said","see","was","does","not","school","what","down","out","up","very","be","come","good","pull","fun","make","they","too","jump","move","run","two","again","help","new","there","use","could","live","then","three","eat","no","of","under","who","all","call","day","her","want","around","by","many","place","walk","away","now","some","today","way","why","green","grow","pretty","should","together","water","any","from","happy","once","so","upon","ago","boy","girl","how","old","people","after","buy","done","every","soon","work","about","animal","carry","eight","give","our","because","blue","into","or","other","small","find","food","more","over","start","warm","caught","flew","know","laugh","listen","were","found","hard","near","woman","would","write","four","large","none","only","put","round","another","climb","full","great","poor","through","began","better","guess","learn","right","sure","color","early","instead","nothing","oh","thought","above","build","fall","knew","money","toward","answer","brought","busy","door","enough","eyes","brother","father","friend","love","mother","picture","been","children","month","question","their","year","before","front","heard","push","tomorrow","your","favorite","few","gone","surprise","wonder","young"],"2":["ball","blue","both","even","for","help","put","there","why","yellow","could","find","funny","green","how","little","one","or","see","sounds","boy","by","girl","he","here","she","small","want","were","what","another","done","into","move","now","show","too","water","year","your","all","any","goes","new","number","other","right","says","understands","work"],"3plus":["a","about","after","again","all","also","always","am","an","and","another","any","are","around","as","ask","at","ate","away","back","be","because","been","before","best","better","big","black","blue","both","think","this","those","three","through","time","today","together","under","upon","very","want","water","went","where","which","would","write","years","yellow","yes","you","your"]};


const BOARD_SAVE_SCHEMA_VERSION=2;
const BOARD_TRANSIENT_CLASSES=new Set([
  'is-resize-threshold',
  'is-selected','is-over-trash','is-dragging','trash-delete','sticker-placed',
  'is-sticker-resizing','is-sticker-rotating','is-snap-grouped','is-tug-armed','stoplight-pop','is-flipping',
  'is-appearance-open','is-fitting','is-shuffling','is-dragover','is-drop-target','is-meter-filling','is-meter-filled','is-collection-filled','has-tile-settings-open','is-pointer-over','has-keyboard-focus',
  'is-delete-hotzone','is-tile-options-hotzone','is-tab-options-hotzone','is-tile-fullscreen','is-tile-pinned','is-composing-reminder'
]);
let activeTeacherTilesBoardId='';


let unrestoredBoardObjects=[];


workspace.addEventListener('input',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))notifyBoardChanged('input');
},true);
workspace.addEventListener('change',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))notifyBoardChanged('change');
},true);
workspace.addEventListener('click',event=>{
  if(event.target instanceof Element&&event.target.closest('.module')&&!event.target.closest('[data-skip-board-save]'))setTimeout(()=>notifyBoardChanged('module-action'),0);
},true);
document.addEventListener('pointerup',event=>{
  const target=event.target;
  if(target instanceof Element&&!target.closest('[data-skip-board-save]')&&(target.closest('.module')||target.classList.contains('board-drawing-canvas')))notifyBoardChanged('pointer-action');
},true);

window.TeacherTilesBoard={
  schemaVersion:BOARD_SAVE_SCHEMA_VERSION,
  capture:captureTeacherTilesBoard,
  load:loadTeacherTilesBoard,
  blank:blankTeacherTilesBoard,
  clear:()=>withBoardChangesSuspended(clearTeacherTilesBoard),
  isTypeAvailable:boardTypeAvailable,
  isStickerAvailable:boardStickerAvailable,
  setActiveBoardId(id){activeTeacherTilesBoardId=String(id||'')},
  get activeBoardId(){return activeTeacherTilesBoardId},
  markChanged:notifyBoardChanged
};


if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',setupChangelog,{once:true});
}else{
  setupChangelog();
}

(async function setupTeacherTilesIntro() {
  const intro = document.getElementById('teachertiles-intro');
  if (!intro) return;
  // The homepage mounts several hidden boards. None should play the startup pop.
  if (window.TeacherTilesDemo) { intro.remove(); return; }

  await window.TeacherTilesSplashReady;
  intro.classList.remove('is-pending');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const holdTime = reduced ? 220 : 1260;

  if (!reduced) window.setTimeout(() => playUiSfx('intro'), 830);

  window.setTimeout(() => {
    intro.classList.add('is-leaving');
    window.setTimeout(() => intro.remove(), reduced ? 150 : 430);
  }, holdTime);
})();


// A captured pointer can keep sending events after leaving the browser.
function isBoardPointerInViewport(event) {
  return event.clientX >= 0 && event.clientX < window.innerWidth &&
    event.clientY >= 0 && event.clientY < window.innerHeight;
}

(() => {
  const topRightTray = document.querySelector('.workspace-controls');
  const bottomLeftTray = document.querySelector('.workspace-upcoming-controls');
  const topLeftButtons = [...document.querySelectorAll('#profile-toggle, #boards-toggle')];
  if (!topRightTray || !bottomLeftTray || !topLeftButtons.length) return;

  const FULL_X = 250;
  const FULL_Y = 175;
  const NEAR_X = 330;
  const NEAR_Y = 235;
  let pointerX = -1;
  let pointerY = -1;

  const setState = (target, full, near) => {
    target.classList.toggle('is-revealed', full);
    target.classList.toggle('is-near', !full && near);
  };

  const hasKeyboardFocus = target => lastUiInteractionWasKeyboard && target.matches(':focus-within');
  const update = () => {
    const pointerKnown = pointerX >= 0 && pointerY >= 0;
    const topRightFull = pointerKnown && pointerX >= window.innerWidth - FULL_X && pointerY <= FULL_Y;
    const topRightNear = pointerKnown && pointerX >= window.innerWidth - NEAR_X && pointerY <= NEAR_Y;
    const bottomLeftFull = pointerKnown && pointerX <= FULL_X && pointerY >= window.innerHeight - FULL_Y;
    const bottomLeftNear = pointerKnown && pointerX <= NEAR_X && pointerY >= window.innerHeight - NEAR_Y;
    const topLeftFull = pointerKnown && pointerX <= FULL_X && pointerY <= FULL_Y;
    const topLeftNear = pointerKnown && pointerX <= NEAR_X && pointerY <= NEAR_Y;

    setState(topRightTray, topRightFull || topRightTray.matches(':hover') || hasKeyboardFocus(topRightTray), topRightNear);
    setState(bottomLeftTray, bottomLeftFull || bottomLeftTray.matches(':hover') || hasKeyboardFocus(bottomLeftTray), bottomLeftNear);
    const revealLeft = topLeftFull || topLeftButtons.some(button => button.matches(':hover') || hasKeyboardFocus(button));
    topLeftButtons.forEach(button => setState(button, revealLeft, topLeftNear));
  };

  document.addEventListener('pointermove', event => {
    if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (!isBoardPointerInViewport(event)) return clearCornerProximity();
    pointerX = event.clientX;
    pointerY = event.clientY;
    update();
  }, { passive:true });

  document.addEventListener('pointerdown', event => {
    if (!event.pointerType || event.pointerType === 'mouse' || event.pointerType === 'pen') {
      pointerX = event.clientX;
      pointerY = event.clientY;
    }
    requestAnimationFrame(update);
  }, { passive:true });

  document.addEventListener('focusin', () => requestAnimationFrame(update));
  document.addEventListener('focusout', () => requestAnimationFrame(update));
  window.addEventListener('resize', update);
  function clearCornerProximity() {
    pointerX = -1;
    pointerY = -1;
    setState(topRightTray, false, false);
    setState(bottomLeftTray, false, false);
    topLeftButtons.forEach(button => setState(button, false, false));
  }
  window.addEventListener('blur', clearCornerProximity);
  document.addEventListener('pointerleave', clearCornerProximity);

  topRightTray.addEventListener('pointerenter', () => setState(topRightTray, true, true));
  bottomLeftTray.addEventListener('pointerenter', () => setState(bottomLeftTray, true, true));
  topLeftButtons.forEach(button => button.addEventListener('pointerenter', update));
  topRightTray.addEventListener('pointerleave', () => requestAnimationFrame(update));
  bottomLeftTray.addEventListener('pointerleave', () => requestAnimationFrame(update));
  topLeftButtons.forEach(button => button.addEventListener('pointerleave', () => requestAnimationFrame(update)));
})();

(() => {
  const IDLE_DELAY=10000;
  let idleTimer=0,lastInputAt=performance.now(),lastPointer=null;
  // Native fullscreen sits above the body's idle shield. Keep a shield inside
  // that top-layer element too, including over embedded content and controls.
  const fullscreenIdleShield=document.createElement('div');
  fullscreenIdleShield.id='fullscreen-idle-cursor-shield';
  fullscreenIdleShield.setAttribute('aria-hidden','true');
  const syncFullscreenIdleShield=()=>{
    const target=document.fullscreenElement;
    if(document.body.classList.contains('is-board-idle')&&target&&target!==document.documentElement&&target!==document.body){
      if(fullscreenIdleShield.parentElement!==target)target.append(fullscreenIdleShield);
    }else fullscreenIdleShield.remove();
  };
  document.addEventListener('fullscreenchange',syncFullscreenIdleShield);

  const clearIdleTimer=()=>{
    if(idleTimer)clearTimeout(idleTimer);
    idleTimer=0;
  };
  const boardHasTiles=()=>Boolean(workspace.querySelector('.module'));
  const clearIdleModuleState=()=>{
    workspace.querySelectorAll('.module.is-idle-unhovered').forEach(module=>module.classList.remove('is-idle-unhovered'));
  };
  const wake=()=>{
    clearIdleTimer();
    document.body.classList.remove('is-board-idle');
    fullscreenIdleShield.remove();
    clearIdleModuleState();
  };
  const enterIdle=()=>{
    idleTimer=0;
    if(!boardHasTiles()){
      wake();
      return;
    }
    if(activeModuleTextEditor)exitModuleTextEdit(activeModuleTextEditor);
    const active=document.activeElement;
    if(active instanceof HTMLElement&&workspace.contains(active))active.blur();
    clearSelection();
    for(const module of workspace.querySelectorAll('.module')){
      module.classList.remove('is-pointer-over','has-keyboard-focus','is-settings-open');
      module.dispatchEvent(new Event('teachertiles:idle'));
      module.classList.add('is-idle-unhovered');
    }
    document.body.classList.add('is-board-idle');
    syncFullscreenIdleShield();
  };
  const arm=()=>{
    clearIdleTimer();
    if(!boardHasTiles()){
      wake();
      return;
    }
    idleTimer=setTimeout(enterIdle,Math.max(0,IDLE_DELAY-(performance.now()-lastInputAt)));
  };
  const activity=event=>{
    if(event instanceof MouseEvent && !isBoardPointerInViewport(event)){
      lastPointer=null;
      return;
    }
    if(event?.type==='pointermove'){
      const point=event.clientX+','+event.clientY;
      if(point===lastPointer&&!event.movementX&&!event.movementY)return;
      lastPointer=point;
    }
    lastInputAt=performance.now();
    if(document.body.classList.contains('is-board-idle'))wake();
    // An armed timer already has a nonempty board. Avoid scanning the DOM
    // on every move. The workspace observer cancels it on last-tile removal.
    if(idleTimer){
      clearIdleTimer();
      idleTimer=setTimeout(enterIdle,IDLE_DELAY);
    }else arm();
  };

  document.addEventListener('pointerleave',()=>{lastPointer=null;});
  document.addEventListener('pointermove',activity,{capture:true,passive:true});
  document.addEventListener('pointerdown',activity,{capture:true,passive:true});
  document.addEventListener('wheel',activity,{capture:true,passive:true});
  document.addEventListener('keydown',activity,true);
  document.addEventListener('touchstart',activity,{capture:true,passive:true});
  document.addEventListener('focusin',activity,true);
  document.addEventListener('input',activity,true);
  window.addEventListener('focus',activity);
  window.addEventListener('blur',()=>{clearIdleTimer();enterIdle()});
  document.addEventListener('fullscreenchange',()=>{syncFullscreenIdleShield();arm();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)arm();});

  new MutationObserver(()=>{
    if(!boardHasTiles())wake();
    else if(!document.body.classList.contains('is-board-idle')&&!idleTimer)arm();
  }).observe(workspace,{childList:true});
  arm();
})();


if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupTeacherTilesShop,{once:true});else setupTeacherTilesShop();

window.addEventListener('teachertiles:collectionpreferences',()=>{
  for(const [set,key] of [[menuFavorites,menuFavoritesStorageKey],[menuFavoriteCategories,'teacherTiles.categoryPins.v1']]){
    set.clear();try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))set.add(id)}catch{}
  }
  applyMenuView();
});

// Keep the original catalog elements, including those currently hidden or cloned.
window.TeacherTilesTileMenu = {element:menu, items:menuItems, applyAccess:applyMenuTileAccess, hasSubscription:menuHasSubscription, available:menuItemAvailable, refresh(){applyMenuView();}};

// Shared native tile appearance and settings initialization for board and slide hosts.
function setupTilePresentationControls(m,type){
  window.TeacherTilesFlashcardNavigation?.setup(m);
  setupTileAudioSettings(m,type);
  setupEditableTileHeading(m,type);
  window.TeacherTilesAppearance.setup(m,{fonts:FONT_OPTIONS,onChange:m._presentationChanged||notifyBoardChanged});
  setupTileHeadingVisibility(m,type);
  if(!m.dataset.presentationEmbedded)window.TeacherTilesSkins.setup(m,{catalog:TILE_SKIN_CATALOG,owned:tileSkinIsOwned,apply:applyTileSkinToModule});
}
