(() => {
  'use strict';
  const forms=window.TeacherTilesDocumentForms;
  const templates=forms.templates;
  const formOutput=window.TeacherTilesFormOutput;
  const $=(selector,host=document)=>host.querySelector(selector);
  const user=()=>window.TeacherTilesAuth?.user?.uid||'';
  const membership=()=>window.TeacherTilesPlanAccess.premium();
  const labels={document:'Document',form:'Form',sheet:'Spreadsheet',preset:'Form Preset'};
  const paths={
    back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    week:'M3 5h18v16H3z M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4',
    iep:'M4 4h16v16H4z M9 9h7M9 14h5M9 17h3',
    plan504:'M3 3h18v18H3z M7 9h10M7 13h10M7 17h6',
    folder:'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    document:'M5 3h9l5 5v13H5z M14 3v5h5M8 12h8M8 16h6',
    sheet:'M3 4h18v16H3z M3 9h18M3 14h18M9 9v11M15 9v11',
    preset:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5zM9 8h6M9 11h4',
    edit:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
    custom:'M5 4h14v16H5z M9 9h6M9 13h6M9 17h3',
    observation:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    abc:'M5 6h14M15 2l4 4-4 4M19 18H5M9 14l-4 4 4 4',
    fba:'M4 4h12v5M4 4v16h7M8 8h4M8 12h2M19 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 18l4 4',
    boss:'M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 14V9M9 2h6M12 2v4M18 8l2-2',
    intervention:'M4 3v17h17M7 15l4-5 3 2 6-8M15 4h5v5',
    copy:'M8 8h12v13H8z M4 16V3h11',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
    privacy:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',save:'M4 3h13l3 3v15H4z M8 3v6h8V3M8 21v-7h8v7'
  };
  const symbol=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[k]+'"/></svg>';
  function el(tag,cls,text){
    const node=document.createElement(tag);
    node.className=cls||'';
    if(text!=null)node.textContent=text;
    return node;
  }
  function button(label,icon,handler,cls='',compact=false){
    const b=el('button',cls);
    b.type='button';b.title=label;b.setAttribute('aria-label',label);
    if(icon)b.innerHTML=symbol(icon);
    if(!compact)b.append(document.createTextNode(label));
    b.addEventListener('click',handler);
    return b;
  }
  const root=el('section');
  root.id='documents-tool';
  root.hidden=true;
  root.setAttribute('role','dialog');root.setAttribute('aria-label','Forms & Documents');
  root.setAttribute('aria-modal','true');
  document.body.append(root);

  // Titles are decrypted only for this account's library. Never cache student
  // work in browser storage, board metadata, telemetry or developer reports.
  let owner='',epoch=0,items=[],cursor=null,ready=false,working=false,editor=null,picker=null;
  let filter='all',query='',notice,library,grid,limit,dialog;
  const access=()=>TeacherTilesPlanAccess.get('documents',items,Boolean(cursor));
  function active(token){return token===epoch&&owner&&user()===owner;}
  function check(token){
    if(!active(token))throw Error('Your account changed. Reopen Forms & Documents.');
  }
  async function request(data,token){
    check(token);
    const {data:result}=await TeacherTilesAuth.call('documents',data);
    check(token);
    return result;
  }
  async function cipher(token){
    check(token);
    const box=await TeacherTilesAuth.documentCipher(owner);
    check(token);
    return box;
  }
  async function decode(item,box,body=false){
    const {id,kind}=item;
    const file={...item,title:await box.open(id,kind,'title',item.title)};
    if(body)file.body=await box.open(id,kind,'body',item.body);
    return file;
  }
  function say(text='',error=false){
    notice.textContent=text;
    notice.hidden=!text;
    notice.classList.toggle('docs-error',error);
  }
  function displayError(e){
    if(e.details?.documentLimit)upgrade();
    say(e.message||'Could not save changes. Try again.',true);
  }
  function upgrade(){
    TeacherTilesPlanAccess.upgrade('documents');
  }
  function canCreate(){
    if(!ready)return false;
    if(!membership()&&items.length>=TeacherTilesPlanAccess.limits.documents){upgrade();return false;}
    return true;
  }
  async function busy(fn){
    if(working)return;
    const token=epoch;
    working=true;root.setAttribute('aria-busy','true');
    try{await fn(token);}
    catch(e){if(active(token))displayError(e);}
    finally{if(token===epoch){working=false;root.removeAttribute('aria-busy');}}
  }
  function updateItem(info){
    items=[info,...items.filter(item=>item.id!==info.id)];
  }
  async function write(file,body,token){
    const {kind,id,revision}=file;
    const title=file.title.trim()||'Untitled '+labels[kind];
    const box=await cipher(token);
    const data={action:revision?'save':'create',id,kind,expectedRevision:revision,
      title:await box.seal(id,kind,'title',title),body:await box.seal(id,kind,'body',body)};
    let saved;
    try{
      saved=await request(data,token);
    }catch(error){
      // A timeout may arrive after the write committed. Confirm this exact
      // encrypted revision before asking the teacher to save a second copy.
      if(!active(token)||!['functions/unavailable','functions/deadline-exceeded'].includes(error.code))throw error;
      const record=await request({action:'load',id},token).catch(()=>null);
      if(record?.title!==data.title||record.body!==data.body)throw error;
      saved={id,kind,revision:record.revision,updatedAt:record.updatedAt};
    }
    updateItem({...saved,title});
    return saved;
  }
  async function load(item,token){
    if(!access().allowed(item.id))throw Error('Choose your unlocked files before opening this item.');
    const record=await request({action:'load',id:item.id},token);
    const file=await decode(record,await cipher(token),true);
    check(token);
    if(!access().allowed(item.id))throw Error('This file is locked.');
    return file;
  }
  function modal(title,build){
    const d=el('dialog','docs-dialog');
    d.setAttribute('aria-label',title);
    const close=()=>d.close();
    const head=el('div','docs-between');
    head.append(el('h2','',title),button('Close','close',close,'docs-quiet',true));
    d.append(head);
    build(d,close);
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};
    d.onkeydown=e=>e.stopPropagation();
    (document.fullscreenElement||document.body).append(d);
    dialog=d;d.showModal();
  }
  function info(){
    modal('Privacy & Guidance',d=>{
      for(const p of document.querySelectorAll('#terms-forms-documents p')){
        d.append(el('p','',p.textContent));
      }
    });
  }
  const betaBadge=()=>el('span','profile-tool-beta','BETA');
  function heading(back,action){
    const bar=el('header','docs-header');
    bar.append(button(back,'back',action,'profile-tool-back'));
    notice=el('div','docs-notice');
    notice.setAttribute('role','status');notice.hidden=true;
    sizeWatcher?.disconnect();renderShelf=null;
    root.replaceChildren(bar,notice);
    return bar;
  }
  function thumbnail(key){
    const color=key==='preset'?'violet':templates[key][2];
    const scene=el('div','docs-art docs-art-'+color);
    scene.dataset.art=key;
    const paper=el('span','docs-paper');
    paper.innerHTML=symbol(key)+'<i></i><i></i><i></i><i></i>';
    scene.append(paper);
    return scene;
  }
  let sizeWatcher,renderShelf,presetStart=0,presetFilter='All';
  const presetGroups={
    All:Object.keys(templates).sort((a,b)=>Number(templates[a][3]==='soon')-Number(templates[b][3]==='soon')),
    'My Presets':[],
    'Blank Templates':['document','sheet','custom'],
    Observations:['observation','abc','boss'],
    Services:['fba','intervention','week','iep','plan504']
  };
  function personalCard(item,policy){
    const card=el('div','docs-personal-preset');
    const use=button('Use preset '+item.title,'',()=>openItem(item,'blank'),'docs-template',true);
    const caption=el('b');
    caption.append(el('span','',item.title));
    use.append(thumbnail('preset'),caption);
    card.append(use,button('Edit preset '+item.title,'edit',()=>openItem(item),'docs-edit-preset',true));
    policy.decorate(card,item);
    return card;
  }
  function presetShelf(){
    const nav=el('div','docs-preset-nav docs-between');
    const filters=el('div','docs-tabs');
    filters.setAttribute('role','group');filters.setAttribute('aria-label','Preset category');
    const shelf=el('div','docs-preset-shelf');
    const cards=el('div','docs-templates');
    const pager=el('div','docs-vertical-pager');
    const index=el('span');
    index.setAttribute('aria-live','polite');
    let columns=0,rows=0;
    function top(row){
      const target=cards.children[row*columns];
      return target?Math.min(target.offsetTop-cards.firstElementChild.offsetTop,cards.scrollHeight-cards.clientHeight):0;
    }
    function reflect(){
      if(!rows)return;
      let row=0;
      while(row<rows-1&&cards.scrollTop>=(top(row)+top(row+1))/2)row++;
      presetStart=row*columns;
      const text=(row+1)+' / '+rows;
      if(index.textContent!==text)index.textContent=text;
      prev.disabled=row===0;next.disabled=row===rows-1;
      cards.classList.toggle('docs-more-above',!prev.disabled);
      cards.classList.toggle('docs-more-below',!next.disabled);
    }
    function move(delta){
      const row=Math.max(0,Math.min(rows-1,Math.floor(presetStart/columns)+delta));
      cards.scrollTo({top:top(row),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    const prev=button('Previous presets','back',()=>move(-1),'docs-arrow',true);
    const next=button('Next presets','next',()=>move(1),'docs-arrow',true);
    function resize(){
      columns=Number(getComputedStyle(cards).getPropertyValue('--preset-count'))||8;
      rows=Math.ceil(cards.childElementCount/columns);
      pager.hidden=rows<=1;
      cards.scrollTop=top(Math.min(rows-1,Math.floor(presetStart/columns)));
      reflect();
    }
    function show(policy=access()){
      for(const tab of filters.children)tab.setAttribute('aria-pressed',String(tab.textContent===presetFilter));
      cards.replaceChildren();
      if(presetFilter==='My Presets'){
        const add=button('New Preset','',createPreset,'docs-template docs-new-preset',true);
        add.disabled=!ready;
        const art=el('span','docs-art docs-art-violet');
        art.innerHTML=symbol('plus');
        add.append(art,el('b','','New Preset'));
        cards.append(add);
      }
      for(const key of presetGroups[presetFilter]){
        const [label,description,,group]=templates[key];
        const card=button(label,'',()=>create(key),'docs-template',true);
        const soon=group==='soon';
        card.title=description;card.disabled=soon||!ready;
        const art=thumbnail(key);
        if(soon){
          card.classList.add('docs-soon');
          card.setAttribute('aria-label',label+' · Coming Soon');
          art.append(el('span','docs-soon-label','Coming Soon'));
        }
        card.append(art,el('b','',label));
        cards.append(card);
      }
      if(presetFilter==='My Presets'||presetFilter==='All'){
        const personal=items.filter(i=>i.kind==='preset').sort((a,b)=>b.updatedAt-a.updatedAt);
        for(const item of personal)cards.append(personalCard(item,policy));
        if(presetFilter==='My Presets'&&cursor)cards.append(button('Load More Files','folder',()=>fetchPage(true),'docs-template'));
      }
      resize();
    }
    for(const label of Object.keys(presetGroups)){
      filters.append(button(label,'',()=>{
        if(presetFilter===label)return;
        presetFilter=label;presetStart=0;show();
      }));
    }
    pager.append(prev,index,next);
    nav.append(el('h2','','Start New'),filters);
    shelf.append(cards,pager);library.append(nav,shelf);
    cards.addEventListener('scroll',reflect,{passive:true});
    cards.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        const current=e.target.closest('.docs-personal-preset')||e.target;
        const sibling=cards.children[[...cards.children].indexOf(current)+(e.key==='ArrowDown'?columns:-columns)];
        const target=sibling?.matches('button')?sibling:sibling?.querySelector('button:not([inert])');
        if(target&&!target.disabled){e.preventDefault();target.focus();}
      }
    });
    renderShelf=show;
    sizeWatcher=new ResizeObserver(resize);
    sizeWatcher.observe(cards);
  }
  function buildLibrary(){
    const bar=heading(picker?'Board':'Profile',leave);
    const brand=el('strong','docs-brand');
    brand.innerHTML=symbol('folder')+'Forms &amp; Documents';
    brand.append(betaBadge());
    bar.append(brand,button('Privacy & Guidance','privacy',info,'docs-guidance'));
    bar.firstElementChild.focus({preventScroll:true});
    library=el('main','docs-library');
    root.append(library);
    const intro=el('div','docs-between docs-intro');
    limit=el('div','docs-limit');
    intro.append(el('h1','',picker?'Open in '+(picker.kind==='sheet'?'Spreadsheet':'Rich Text'):'Your Documents'),limit);
    library.append(intro);
    if(picker){
      library.append(el('p','docs-warning','Opening a file replaces this tile’s content with a copy. Anyone who sees the board can see that copy.'));
    }else presetShelf();
    const shelf=el('div','docs-between docs-shelf');
    const tabs=el('div','docs-tabs');
    if(!picker){
      for(const [key,label] of Object.entries({all:'All Files',document:'Documents',form:'Forms',sheet:'Spreadsheets'})){
        const tab=button(label,'',()=>{filter=key;paintLibrary(false);});
        tab.dataset.filter=key;
        tabs.append(tab);
      }
    }
    const search=el('label','docs-search');
    search.innerHTML=symbol('search')+'<input type="search" aria-label="Search files" placeholder="Search files…">';
    $('input',search).value=query;
    $('input',search).oninput=e=>{query=e.target.value;paintLibrary(false);};
    shelf.append(tabs,search);
    grid=el('div','docs-grid');
    library.append(shelf,grid);
    paintLibrary();
  }
  function paintLibrary(refreshShelf=true){
    if(editor||root.hidden||!library)return;
    const policy=access();
    TeacherTilesPlanAccess.renderLimit(limit,'documents',items.length,{more:Boolean(cursor)});
    for(const button of library.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter));
    if(refreshShelf)renderShelf?.(policy);
    grid.replaceChildren();
    if(!owner){grid.textContent='Sign in to create and save files.';return;}
    const kind=picker?.kind||filter;
    const visible=items.filter(i=>(kind==='all'||i.kind===kind)&&i.title.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));
    for(const item of visible.sort((a,b)=>b.updatedAt-a.updatedAt)){
      const card=el('article','docs-card');
      const open=button(item.title,'',()=>openItem(item),'docs-card-open',true);
      const preview=thumbnail(item.kind==='form'?'custom':item.kind);
      open.append(preview,el('strong','',item.title),el('small','',labels[item.kind]+' · '+new Date(item.updatedAt).toLocaleDateString()));
      card.append(open);
      if(!picker){
        const tools=el('div','docs-card-tools');
        if(item.kind==='preset'||item.kind==='form'){
          const label=item.kind==='preset'?'Use Preset':'Use as Template';
          tools.append(button(label,'plus',()=>openItem(item,'blank'),'docs-quiet'));
        }
        tools.append(button('Duplicate','copy',()=>openItem(item,'copy'),'docs-quiet',true),
          button('Delete','trash',()=>remove(item),'docs-quiet',true));
        card.append(tools);
      }
      policy.decorate(card,item);
      grid.append(card);
    }
    if(!visible.length)grid.append(el('p','docs-empty',!ready?'Loading your library…':items.length?'No matching files.':'Your saved files will appear here.'));
    if(cursor)grid.append(button('Load More','',()=>fetchPage(true)));
    if(ready)policy.offer(grid);
  }
  async function fetchPage(more=false){
    const opened=epoch;
    await busy(async token=>{
      say();
      const page=await request({action:'list',cursor:more?cursor:null},token);
      const box=page.items.length?await cipher(token):null;
      const pageItems=await Promise.all(page.items.map(i=>decode(i,box)));
      check(token);
      if(!more)items=[];
      for(const item of pageItems)updateItem(item);
      ready=true;cursor=page.cursor;
      paintLibrary();
    });
    if(active(opened)&&!ready&&!working){
      grid.replaceChildren(button('Retry Loading Files','folder',()=>fetchPage()));
    }
  }
  function remove(item){
    modal('Delete File?',(d,close)=>{
      d.append(el('p','','“'+item.title+'” will be permanently deleted.'),
        button('Delete File','trash',()=>{
          close();
          busy(async token=>{
            await request({action:'delete',id:item.id,expectedRevision:item.revision},token);
            items=items.filter(row=>row.id!==item.id);
            paintLibrary();say('File deleted.');
          });
        },'docs-danger'));
    });
  }
  function create(key){
    if(working||templates[key]?.[3]==='soon'||!canCreate())return;
    const kind=['document','sheet'].includes(key)?key:'form';
    const body=kind==='form'?forms.blank(key):kind==='sheet'?{rows:32,cols:14}:{html:''};
    edit({id:crypto.randomUUID(),revision:0,title:kind==='form'?templates[key][0]:'Untitled '+labels[kind],kind,body},key==='custom');
  }
  // Definitions belong to the preset. Responses, check marks and timed observations
  // belong only to the completed form, even if we create a preset after filling it in.
  function blankCopy({template,fields}){
    return {template,fields:structuredClone(fields),answers:{}};
  }
  function createPreset(){
    if(working||!canCreate())return;
    edit({id:crypto.randomUUID(),revision:0,kind:'preset',title:'Untitled Preset',body:forms.blank('custom')});
  }
  function openItem(item,mode){
    if(mode&&!canCreate())return;
    busy(async token=>{
      const file=await load(item,token);
      if(picker){
        const {tile,kind}=picker;
        if(tile.isConnected&&kind===file.kind){
          if(kind==='sheet')tile._boardSetState(file.body);
          else tile._loadDocumentText(file.body);
          notifyBoardChanged('document-open');
        }
        leave();
        return;
      }
      if(mode){
        file.id=crypto.randomUUID();file.revision=0;
        if(mode==='blank'){
          file.kind='form';
          file.body=blankCopy(file.body);
        }
        else file.title=('Copy of '+file.title).slice(0,100);
      }
      edit(file);
      if(mode==='copy')await saveFromEditor();
    });
  }

  async function saveAsPreset(state){
    if(working||dialog?.open||state!==editor)return;
    state.cleanup?.pause?.();
    try{await flush();}
    catch(e){saveFailed(state,e);return;}
    if(state!==editor||dialog?.open||!canCreate())return;
    modal('Save as Preset',(d,close)=>{
      const label=el('label','','Preset name');
      const name=el('input');
      name.placeholder='e.g. Reading check-in';name.maxLength=100;name.autofocus=true;
      label.append(name);
      const note=el('p','docs-preset-note','Save the layout and fields without answers. Your original form stays unchanged. The preset counts as one file.');
      const status=el('p');
      status.setAttribute('role','status');
      const save=button('Save Preset','preset',async()=>{
        if(save.disabled||state!==editor)return;
        const cancel=$('button',d);
        save.disabled=name.disabled=cancel.disabled=true;
        d.oncancel=e=>e.preventDefault();
        status.classList.remove('docs-error');
        status.textContent='Saving…';
        const file={id:crypto.randomUUID(),kind:'preset',title:name.value.trim(),revision:0};
        try{
          await write(file,blankCopy(state.file.body),state.token);
          if(state!==editor)return;
          presetFilter='My Presets';presetStart=0;
          close();
          say('Preset saved to My Presets.');
        }catch(e){
          if(state!==editor)return;
          if(e.details?.documentLimit){close();upgrade();return;}
          d.oncancel=null;
          name.disabled=save.disabled=cancel.disabled=false;
          status.classList.add('docs-error');
          status.textContent=e.message||'Could not save this preset. Try again.';
        }
      },'docs-primary');
      save.disabled=true;
      name.oninput=()=>{save.disabled=!name.value.trim();};
      name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click();}};
      d.append(label,note,status,save);
    });
  }

  function edit(file,designNew=false){
    const state={file,token:epoch,dirty:false,version:0,cleanup:null,save:null};
    editor=state;
    const bar=heading('Documents',backToLibrary);
    const title=el('input','docs-title');
    title.value=file.title;title.maxLength=100;title.placeholder='Untitled '+labels[file.kind];
    title.setAttribute('aria-label','File name');
    const status=el('span','',file.revision?'Saved':'New file');
    const fileStatus=el('div','docs-status');
    fileStatus.append(betaBadge(),status);
    status.setAttribute('role','status');
    state.status=status;
    function changed(){
      if(state!==editor)return;
      state.dirty=true;
      state.version++;
      clearTimeout(state.timer);
      status.textContent='Unsaved';
      state.timer=setTimeout(saveFromEditor,1800);
    }
    title.oninput=()=>{file.title=title.value;changed();};
    title.onblur=()=>{title.value=file.title.trim()||'Untitled '+labels[file.kind];};
    const save=button('Save','save',saveFromEditor,'docs-primary');
    bar.append(title,fileStatus,button('Print','print',printFile,'docs-icon',true),save);
    const isPreset=file.kind==='preset';
    if(isPreset||file.kind==='form'){
      const tools=el('div','docs-form-tools docs-between');
      const tabs=el('div','docs-tabs');
      const stage=el('div','docs-scroll');
      const page=el('section','docs-form');
      const preview=el('div','docs-preview');
      const fields=el('div','docs-fields');
      const heading=el('h2','',title.value);
      const key=forms.templateKey(file.body.template);
      const preset=templates[key]||templates.custom;
      const mast=el('div','docs-mast docs-art-'+preset[2]);
      const mark=el('span','docs-mark');
      mark.innerHTML=symbol(templates[key]?key:'custom');
      const labels=el('div');
      const kind=isPreset?'Form Preset':key==='boss'?'Engagement Record':key==='custom'?'Custom Form':'Classroom Record';
      labels.append(el('small','',kind),heading);
      mast.append(mark,labels);
      page.append(mast,fields);
      const views={};
      let mode,visibleEditor,lastScroll=0;
      function show(view){
        if(view===mode)return;
        if(view==='preview')lastScroll=stage.scrollTop;
        mode=view;
        for(const [id,b] of Object.entries(views))b.setAttribute('aria-pressed',String(id===view));
        page.hidden=view==='preview';
        preview.hidden=!page.hidden;
        stage.scrollTop=0;
        if(view==='preview'){
          state.cleanup?.pause?.();
          formOutput.render(formOutput.layout(file),preview);
          return;
        }
        preview.replaceChildren();
        if(view===visibleEditor){stage.scrollTop=lastScroll;return;}
        visibleEditor=view;
        state.cleanup?.();state.cleanup=null;
        fields.replaceChildren();
        page.classList.toggle('is-designing',view==='design');
        if(view==='design')forms.design(fields,file.body,changed);
        else state.cleanup=forms.fill(fields,file.body,changed);
      }
      title.addEventListener('input',()=>{heading.textContent=title.value.trim()||'Untitled Form';});
      title.addEventListener('change',()=>{if(mode==='preview')formOutput.render(formOutput.layout(file),preview);});
      for(const [id,text] of Object.entries({fill:'Fill In',design:'Edit Fields',preview:'Preview'})){
        if(isPreset&&id==='fill')continue;
        views[id]=button(text,'',()=>show(id));
        tabs.append(views[id]);
      }
      const pdf=button('Save PDF','download',async()=>{
        if(pdf.disabled)return;
        pdf.disabled=true;
        state.cleanup?.pause?.();
        try{await formOutput.download(file,()=>editor===state&&active(state.token));}
        catch(error){if(editor===state)say(error.message||'Could not create PDF. Try Print instead.',true);}
        finally{pdf.disabled=false;}
      },'docs-pdf');
      const actions=el('div','docs-inline');
      actions.append(button('Privacy & Guidance','privacy',info,'docs-quiet docs-guidance'));
      if(!isPreset)actions.append(button('Save as Preset','preset',()=>saveAsPreset(state),'docs-save-preset'));
      actions.append(pdf);
      tools.append(tabs,actions);
      stage.append(page,preview);
      root.append(tools,stage);
      state.read=()=>isPreset?blankCopy(file.body):file.body;
      show(isPreset||designNew?'design':'fill');
    }else{
      // Reuse the exact board formatting, image handling and spreadsheet formula
      // engine without registering the editor as a board tile or writing board state.
      const sheet=file.kind==='sheet';
      const workspace=$('#'+(sheet?'spreadsheet':'richtext')+'-template').content.firstElementChild.cloneNode(true);
      workspace.classList.remove('module','classroom-widget');
      workspace.classList.add('docs-workspace');
      workspace.removeAttribute('data-type');
      workspace.querySelectorAll('.resize-handle,.module-delete,.module-drag-handle,.customization-bar,.sheet-heading').forEach(n=>n.remove());
      root.append(workspace);
      state.cleanup=()=>workspace._cleanup?.();
      if(sheet){
        TeacherTilesSpreadsheet.setup(workspace,changed);
        workspace._boardSetState(file.body);
        state.read=()=>workspace._boardGetState();
      }else{
        const area=$('.richtext-editor',workspace);
        area.removeAttribute('data-text-edit-mode');
        area.classList.add('module-text-edit-active');
        area.dataset.placeholder='Start writing…';
        $('.richtext-toolbar',workspace).hidden=false;
        TeacherTilesRichText.setup(workspace,changed);
        workspace._loadDocumentText(file.body);
        state.read=()=>workspace._documentText();
        area.focus();
      }
    }
    if(!file.revision){title.select();title.focus();}
    else if(file.kind==='form'||isPreset)bar.firstElementChild.focus({preventScroll:true});
  }
  async function flush(){
    const state=editor;
    if(!state)return;
    clearTimeout(state.timer);
    while(state.save)await state.save;
    if(state!==editor||!state.dirty)return;
    check(state.token);
    const file=state.file;
    const version=state.version;
    const body=structuredClone(state.read());
    const info={id:file.id,kind:file.kind,revision:file.revision,title:file.title};
    state.status.textContent='Saving…';
    state.save=write(info,body,state.token).then(saved=>{
      if(editor!==state)return;
      file.revision=saved.revision;
      state.dirty=version!==state.version;
      state.status.textContent=state.dirty?'Unsaved':'Saved';
      say();
    }).catch(e=>{
      if(editor===state)state.status.textContent='Unsaved';
      throw e;
    }).finally(()=>{state.save=null;});
    await state.save;
  }
  async function saveFromEditor(){
    if(!editor)return;
    const state=editor;
    if(!state.file.revision)state.dirty=true;
    try{await flush();}
    catch(e){saveFailed(state,e);}
  }
  function saveFailed(state,e){
    if(editor!==state)return;
    displayError(e);
    notice.append(button('Save a Copy','copy',()=>{
      if(state.save||!canCreate())return;
      state.file.id=crypto.randomUUID();state.file.revision=0;
      saveFromEditor();
    }),button('Discard Changes','',()=>{
      if(!state.save&&confirm('Discard your unsaved changes?')){disposeEditor();buildLibrary();fetchPage();}
    }));
  }
  async function backToLibrary(){
    if(!editor||working)return;
    const state=editor;
    try{
      await flush();
      if(state!==editor||state.dirty)return;
      disposeEditor();buildLibrary();
    }catch(e){saveFailed(state,e);}
  }
  function disposeEditor(){
    clearTimeout(editor?.timer);
    editor?.cleanup?.();
    editor=null;
  }
  function printFile(){
    if(!editor)return;
    const {file}=editor;
    const workspace=$('.docs-workspace',root);
    const output=el('article','docs-print');
    if(file.kind==='form'||file.kind==='preset'){
      editor.cleanup?.pause?.();
      output.classList.add('docs-print-form');
      formOutput.render(formOutput.layout(file),output);
    }else output.append(el('h1','',file.title));
    if(file.kind==='sheet'){
      const grid=$('.sheet-grid table',workspace).cloneNode(true);
      grid.querySelectorAll('button').forEach(n=>n.remove());
      const inputs=[...workspace.querySelectorAll('.sheet-grid textarea')];
      grid.querySelectorAll('textarea').forEach((cell,i)=>{
        const value=el('div','',inputs[i].value);
        value.style.cssText=inputs[i].style.cssText;
        value.style.height='auto';
        cell.replaceWith(value);
      });
      output.append(grid);
    }else if(file.kind==='document'){
      const page=el('div','richtext-editor');page.innerHTML=editor.read().html;
      output.append(page);
    }
    document.body.append(output);document.body.classList.add('docs-printing');
    try{window.print();}
    finally{output.remove();document.body.classList.remove('docs-printing');}
  }
  function leave(){
    const toProfile=!picker;
    clear();
    if(toProfile)TeacherTilesAuth.openProfile();
  }
  function clear(){
    ++epoch;
    dialog?.close();sizeWatcher?.disconnect();renderShelf=null;disposeEditor();
    root.hidden=true;root.replaceChildren();root.removeAttribute('aria-busy');
    document.body.classList.remove('documents-open');
    working=ready=false;items=[];owner='';cursor=library=picker=grid=limit=notice=null;
  }
  function open(target=null){
    if(!root.hidden)return;
    owner=user();++epoch;
    picker=target;filter='all';query='';ready=false;presetStart=0;presetFilter='All';
    const profile=$('#profile-modal');
    if(profile){profile.hidden=true;profile.setAttribute('aria-hidden','true');}
    root.hidden=false;document.body.classList.add('documents-open');
    buildLibrary();
    if(!owner)return;
    fetchPage();
  }
  function tileMenu(tile,kind){
    if(!root.hidden||dialog?.open)return;
    const account=user();
    modal('Forms & Documents',(d,close)=>{
      if(!account){d.append(el('p','','Sign in to save and open files.'));return;}
      const label=el('label','','Save a private copy');
      const name=el('input');name.maxLength=100;name.placeholder='File name';
      name.value=kind==='sheet'?'Untitled Spreadsheet':($('.richtext-editor',tile).innerText.trim().split('\n')[0].slice(0,70)||'Untitled Document');
      label.append(name);
      const status=el('p');status.setAttribute('role','status');
      const save=button('Save to Documents','save',async()=>{
        if(user()!==account||!tile.isConnected)return;
        save.disabled=load.disabled=true;
        status.textContent='Saving…';
        const token=++epoch;
        owner=account;
        try{
          const body=kind==='sheet'?tile._boardGetState():tile._documentText();
          await write({kind,id:crypto.randomUUID(),title:name.value,revision:0},body,token);
          status.textContent='Saved to your private library.';
          save.textContent='Saved';
        }catch(e){
          if(active(token)){
            status.textContent=e.message||'Could not save the file.';
            save.disabled=false;
            if(e.details?.documentLimit){close();upgrade();}
          }
        }finally{
          if(token===epoch){items=[];owner='';load.disabled=false;}
        }
      },'docs-primary');
      const load=button('Open from Documents','folder',async()=>{
        close();
        if(document.fullscreenElement===tile)await document.exitFullscreen();
        if(user()===account&&tile.isConnected)open({kind,tile});
      });
      d.append(label,save,status,load);
    });
  }
  function attach(tile,kind,toolbar){
    const b=button('Forms & Documents','folder',()=>tileMenu(tile,kind),'tt-format-button docs-tile-button',true);
    b.dataset.skipBoardSave='true';
    toolbar.prepend(b);
  }
  $('#profile-forms-documents-button').addEventListener('click',()=>open());
  root.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!dialog?.open){
      e.preventDefault();
      if(editor)backToLibrary();else leave();
    }
    if(editor&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'){e.preventDefault();printFile();}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveFromEditor();}
  });
  root.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  window.addEventListener('teachertiles:authchange',()=>{
    if(owner&&user()!==owner)clear();
    else if(!owner&&!root.hidden&&user()){
      owner=user();
      fetchPage();
    }else if(!owner&&dialog?.open)dialog.close();
  });
  for(const event of ['teachertiles:accountchange','teachertiles:planchoices']){
    window.addEventListener(event,paintLibrary);
  }
  window.addEventListener('beforeunload',e=>{
    if(!editor?.dirty)return;
    e.preventDefault();e.returnValue='';
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&editor?.dirty)saveFromEditor();
  });
  window.TeacherTilesDocuments={open,attach,flush};
})();
