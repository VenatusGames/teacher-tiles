(() => {
  'use strict';
  const forms=window.TeacherTilesDocumentForms;
  const templates=forms.templates;
  const $=(selector,host=document)=>host.querySelector(selector);
  const user=()=>window.TeacherTilesAuth?.user?.uid||'';
  const membership=()=>window.TeacherTilesPlanAccess.premium();
  const labels={document:'Document',form:'Form',sheet:'Spreadsheet'};
  const paths={
    back:'M15 6l-6 6 6 6',
    folder:'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    document:'M5 3h9l5 5v13H5z M14 3v5h5M8 12h8M8 16h6',
    sheet:'M3 4h18v16H3z M3 9h18M3 14h18M9 9v11M15 9v11',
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
    window.TeacherTilesShop?.requestMembership({title:'Save More Documents',message:'Basic includes five documents, forms and spreadsheets in total. Subscribe for unlimited files.'});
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
      const note=(heading,text)=>d.append(el('h3','',heading),el('p','',text));
      note('Student Privacy','Check district approval before entering student information. Use student codes and only the details you need. Keep sensitive notes off shared boards. Review your district’s retention and deletion rules.');
      note('Observation & FBA','These U.S. planning aids are editable. Follow your district’s evaluation, notice and consent procedures. IDEA evaluation or reevaluation consent rules apply when an FBA serves that role. Work with your team to document any required plan or review.');
      note('BOSS-Style Sampling','Use this informal engagement log with your school’s protocol. Record engagement at the start of each 15-second interval and any off-task behaviors during it. On every fifth interval observe a comparison peer. A full run is 60 intervals. Skips are excluded. This tool does not provide standardized scores.');
      for(const [text,url] of [
        ['IDEA · Observation for Specific Learning Disabilities','https://sites.ed.gov/idea/regs/b/d/300.310'],
        ['U.S. Department of Education · FBA Guidance','https://sites.ed.gov/idea/idea-files/using-functional-behavioral-assessments-to-create-supportive-learning-environments/'],
        ['IDEA · Disciplinary Procedures','https://www.law.cornell.edu/cfr/text/34/300.530'],
        ['U.S. Department of Education · FERPA & Apps','https://studentprivacy.ed.gov/faq/i-want-use-online-tool-or-application-part-my-course-however-i-am-worried-it-violation-ferpa'],
        ['Systematic Direct Observation · Sampling Methods','https://gato-docs.its.txst.edu/jcr%3Aa137bf9a-b01a-4535-bf34-5c9eefd49986/Best%20Practices%20in%20the%20Systematic%20Direct%20Observation%20of%20Student%20Behavior%202002.pdf#page=10']
      ]){
        const a=el('a','',text+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';d.append(a);
      }
    });
  }
  function heading(back,action){
    const bar=el('header','docs-header');
    bar.append(button(back,'back',action,'profile-tool-back'));
    notice=el('div','docs-notice');
    notice.setAttribute('role','status');notice.hidden=true;
    root.replaceChildren(bar,notice);
    return bar;
  }
  function thumbnail(key){
    const [,,color]=templates[key];
    const scene=el('div','docs-art docs-art-'+color);
    scene.dataset.art=key;
    const paper=el('span','docs-paper');
    paper.innerHTML=symbol(key)+'<i></i><i></i><i></i><i></i>';
    scene.append(paper);
    return scene;
  }
  function buildLibrary(){
    const bar=heading(picker?'Board':'Profile',leave);
    const brand=el('strong','docs-brand');
    brand.innerHTML=symbol('folder')+'Forms &amp; Documents';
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
    }else{
      const cards=el('div','docs-templates');
      for(const [key,[label,description]] of Object.entries(templates)){
        const card=button(label,'',()=>create(key),'docs-template',true);
        card.title=description;card.disabled=true;
        card.append(thumbnail(key),el('b','',label));
        cards.append(card);
      }
      library.append(cards);
    }
    const shelf=el('div','docs-between docs-shelf');
    const tabs=el('div','docs-tabs');
    if(!picker){
      for(const [key,label] of Object.entries({all:'All Files',document:'Documents',form:'Forms',sheet:'Spreadsheets'})){
        const tab=button(label,'',()=>{filter=key;paintLibrary();});
        tab.dataset.filter=key;
        tabs.append(tab);
      }
    }
    const search=el('label','docs-search');
    search.innerHTML=symbol('search')+'<input type="search" aria-label="Search files" placeholder="Search files…">';
    $('input',search).value=query;
    $('input',search).oninput=e=>{query=e.target.value;paintLibrary();};
    shelf.append(tabs,search);
    grid=el('div','docs-grid');
    library.append(shelf,grid);
    paintLibrary();
  }
  function paintLibrary(){
    if(editor||root.hidden||!library)return;
    const premium=membership(),policy=access();
    limit.replaceChildren(el('strong','',items.length+(cursor?'+':'')+' / '+(premium?'∞':'5')+' files'),el('span','',premium?'Premium':'Basic'));
    for(const button of library.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter));
    for(const card of library.querySelectorAll('.docs-template'))card.disabled=!ready;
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
        if(item.kind==='form')tools.append(button('Use as Template','plus',()=>openItem(item,'blank'),'docs-quiet'));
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
    if(working||!canCreate())return;
    const kind=['document','sheet'].includes(key)?key:'form';
    const body=kind==='form'?forms.blank(key):kind==='sheet'?{rows:32,cols:14}:{html:''};
    edit({id:crypto.randomUUID(),revision:0,title:kind==='form'?templates[key][0]:'Untitled '+labels[kind],kind,body});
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
        if(mode==='blank')file.body.answers={};
        else file.title=('Copy of '+file.title).slice(0,100);
      }
      edit(file);
      if(mode==='copy')await saveFromEditor();
    });
  }

  function edit(file){
    const state={file,token:epoch,dirty:false,version:0,cleanup:null,save:null};
    editor=state;
    const bar=heading('Documents',backToLibrary);
    const title=el('input','docs-title');
    title.value=file.title;title.maxLength=100;title.placeholder='Untitled '+labels[file.kind];
    title.setAttribute('aria-label','File name');
    const status=el('span','docs-status',file.revision?'Saved':'New file');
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
    bar.append(title,status,button('Print','print',printFile,'docs-icon',true),save);
    if(file.kind==='form'){
      const tools=el('div','docs-form-tools docs-between');
      const tabs=el('div','docs-tabs');
      const stage=el('div','docs-scroll');
      const page=el('section','docs-form');
      const fields=el('div','docs-fields');
      const heading=el('h2','',title.value);
      title.addEventListener('input',()=>{heading.textContent=title.value.trim()||'Untitled Form';});
      function render(design){
        state.cleanup?.();
        state.cleanup=null;
        fields.replaceChildren();
        page.classList.toggle('is-designing',design);
        fill.setAttribute('aria-pressed',String(!design));
        customize.setAttribute('aria-pressed',String(design));
        if(design)forms.design(fields,file.body,changed);
        else state.cleanup=forms.fill(fields,file.body,changed);
      }
      const fill=button('Fill In','',()=>render(false)),customize=button('Edit Fields','',()=>render(true));
      tabs.append(fill,customize);
      tools.append(tabs,button('Privacy & Guidance','privacy',info,'docs-quiet'));
      page.append(heading,el('p','docs-note','Use a student code. Check district approval and consent requirements before recording student data.'));
      if(file.body.template==='boss')page.append(el('p','docs-note','Informal sampling · 15 seconds per interval. Record engagement at the start and off-task behavior during the interval. Observe a peer every fifth interval.'));
      if(file.body.template==='fba')page.append(el('p','docs-note','Working notes for the team. Complete any required evaluation, notices and consent records through your school.'));
      page.append(fields);
      stage.append(page);root.append(tools,stage);
      state.read=()=>file.body;
      render(file.body.template==='custom'&&!file.revision);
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
    else if(file.kind==='form')bar.firstElementChild.focus({preventScroll:true});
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
    output.append(el('h1','',file.title));
    if(file.kind==='form')forms.printFields(file.body,output);
    else if(file.kind==='sheet'){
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
    }else{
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
    dialog?.close();disposeEditor();
    root.hidden=true;root.replaceChildren();root.removeAttribute('aria-busy');
    document.body.classList.remove('documents-open');
    working=ready=false;items=[];owner='';cursor=library=picker=grid=limit=notice=null;
  }
  function open(target=null){
    if(!root.hidden)return;
    owner=user();++epoch;
    picker=target;filter='all';query='';ready=false;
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
