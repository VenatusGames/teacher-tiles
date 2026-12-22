const presets = {
  update: ['Product Update','#2258bf','What’s New in TeacherTiles','A quick look at this month’s updates.','See What’s New'],
  digest: ['Newsletter','#08796e','The TeacherTiles Roundup','A few ideas for your classroom this week.','Explore TeacherTiles'],
  feature: ['Feature Spotlight','#7143bc','Feature Spotlight','Try this in your next lesson.','Try It Now'],
  offer: ['Special Offer','#b34724','A Special Offer for Teachers','Here’s what’s included and when the offer ends.','View Offer']
};
const groups = {all:'All Users',subscribers:'Premium Subscribers',basic:'Non-Subscribers'};
const create = (tag,cls,text) => {
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  if(text!==undefined) el.textContent=text;
  return el;
};
function button(text,action,cls='quiet') {
  const b=create('button',cls,text);
  b.type='button';
  b.onclick=action;
  return b;
}
function validLink(value) {
  try {
    const url=new URL(value);
    return url.protocol==='https:' && !url.username && !url.password;
  } catch {return false;}
}
function textRuns(editor) {
  const runs=[];
  function read(n,format={}) {
    if(n.nodeType===Node.TEXT_NODE) {
      if(n.data) runs.push({...format,text:n.data});
      return;
    }
    if(n.nodeType!==Node.ELEMENT_NODE) return;
    if(n.tagName==='BR') {runs.push({text:'\n'});return;}
    if(n!==editor && ['DIV','P'].includes(n.tagName) && runs.length) runs.push({text:'\n'});
    const style={...format};
    if(['B','STRONG'].includes(n.tagName)) style.bold=true;
    if(['I','EM'].includes(n.tagName)) style.italic=true;
    if(n.tagName==='U') style.underline=true;
    if(n.tagName==='A') style.href=n.getAttribute('href');
    for(const child of n.childNodes) read(child,style);
  }
  read(editor);
  return runs;
}
function appendRuns(el,runs) {
  for(const run of runs) {
    let child=document.createTextNode(run.text);
    for(const [key,tag] of [['bold','b'],['italic','i'],['underline','u'],['href','a']]) {
      if(!run[key]) continue;
      const outer=create(tag);
      if(key==='href') {
        if(!validLink(run.href)) continue;
        outer.href=run.href;
        outer.target='_blank';
        outer.rel='noopener noreferrer';
      }
      outer.append(child);
      child=outer;
    }
    el.append(child);
  }
}

async function encodeImage(file) {
  if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>12000000)
    throw Error('Choose a PNG, JPEG or WebP up to 12 MB.');
  const bitmap=await createImageBitmap(file);
  try {
    const canvas=create('canvas');
    const scale=Math.min(1,1080/bitmap.width,1300/bitmap.height);
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.81).split(',')[1];
  } finally {bitmap.close();}
}

export function createNewsletterPanel(call,getUid) {
  const element=create('section','nl');
  element.hidden=true;
  element.innerHTML=`
    <header class="tm-heading"><div><p class="eyebrow">Community</p><h1>Newsletters</h1></div>
      <div class="community-admin-actions"><button class="quiet" data-save>Save Draft</button><button class="primary" data-new>New Newsletter</button></div>
    </header>
    <nav class="announcement-tabs" aria-label="Email tools"><button class="quiet" aria-pressed="true" data-compose>Compose</button><button class="quiet" aria-pressed="false" data-history>Campaigns</button></nav>
    <div class="nl-notice" role="status"></div>
    <div class="nl-history" hidden><div class="nl-row"><h2>Recent Campaigns</h2><button class="quiet" data-refresh>Refresh</button></div>
      <p>Keep this page open while sending. You can pause after the current batch and resume later. Unconfirmed messages are never retried automatically.</p><div data-list></div></div>
    <div data-editor>
      <div class="nl-templates" aria-label="Newsletter templates"></div>
      <div class="nl-layout">
        <section class="nl-paper nl-fields">
          <div class="nl-row"><h2>Message</h2><span>From teachertiles@gmail.com</span></div>
          <label>Recipients<select name="audience"></select></label>
          <small>Only verified, enabled accounts receive newsletters. Email opt-outs are always excluded. Active and trial plans count as subscribers.</small>
          <label>Subject<input name="subject" maxlength="140" placeholder="Email subject"></label>
          <label>Inbox Preview<input name="preheader" maxlength="160" placeholder="Optional text after the subject"></label>
          <label>Headline<input name="title" maxlength="120"></label>
          <div class="nl-blocks"></div>
          <div class="nl-add"><button data-type="text">+ Text</button><button data-type="heading">+ Heading</button><button data-type="button">+ Button</button><button data-type="image">+ Image</button><button data-type="attachment">+ Attach Image</button></div>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden>
          <small data-size></small>
          <div class="nl-row nl-send"><button class="quiet" data-test>Send Test to Me</button><button class="primary" data-review>Review &amp; Send</button></div>
        </section>
        <aside class="nl-paper nl-preview">
          <div class="nl-row"><h2>Live Preview</h2><button class="quiet" data-width aria-pressed="false">Mobile</button></div>
          <div class="nl-inbox"></div><div class="nl-message"></div>
        </aside>
      </div>
    </div>
    <dialog aria-labelledby="nl-check-title"><h2 id="nl-check-title"></h2><p data-summary></p>
      <label class="nl-consent"><input type="checkbox"> I’ve checked the audience and permission to email these users.</label>
      <div class="nl-row"><button class="quiet" data-cancel>Cancel</button><button class="primary" data-confirm>Send Newsletter</button></div>
    </dialog>`;
  const q=s=>element.querySelector(s);
  const field=name=>q('[name='+name+']');
  const editor=q('[data-editor]'), history=q('.nl-history'), blocks=q('.nl-blocks'), dialog=q('dialog');
  const file=q('[type=file]');
  let template='update', dirty=false, generation=0, busy=false, paused=false, loaded=false, sending='', items=[];
  const draftKey=()=> 'tt.newsletter.'+getUid();
  for(const [value,label] of Object.entries(groups)) field('audience').add(new Option(label,value));

  function notify(text,problem=false) {
    const notice=q('.nl-notice');
    notice.textContent=text;
    notice.classList.toggle('problem',problem);
    if(text && notice.getBoundingClientRect().top<0) notice.scrollIntoView({block:'nearest'});
  }
  function data() {
    return {template, ...Object.fromEntries(['subject','preheader','title','audience'].map(k=>[k,field(k).value.trim()])),
      blocks:[...blocks.children].map(el=>el.readBlock())};
  }
  function preview() {
    const d=data(), mail=q('.nl-message');
    mail.style.setProperty('--nl-accent',presets[template][1]);
    const inbox=q('.nl-inbox');
    inbox.replaceChildren(create('strong','',d.subject||'Email Subject'),create('span','',d.preheader));
    mail.dataset.template=d.template;
    const header=create('header');
    const brand=create('div','nl-brand'),logo=create('img');
    logo.src='home-site/assets/teacher-tiles-logo.png';
    logo.alt='';
    const wordmark=create('span');
    wordmark.append(create('b','','Teacher'),'Tiles',create('b','','.'));
    brand.append(logo,wordmark);
    header.append(create('span','',presets[d.template][0]));
    header.append(create('h2','',d.title||'Headline'));
    const content=create('div'),footer=create('footer');
    let files=0;
    for(const block of d.blocks) {
      if(block.type==='text') {
        const p=create('p');
        appendRuns(p,block.runs);
        content.append(p);
      } else if(block.type==='heading') content.append(create('h3','',block.text));
      else if(block.type==='button') {
        const a=create('a','nl-cta',block.text||'Button');
        if(validLink(block.href)) a.href=block.href;
        a.target='_blank';
        a.rel='noopener noreferrer';
        content.append(a);
      } else if(block.attachment) files++;
      else {
        const img=create('img');
        img.src='data:image/jpeg;base64,'+block.data;
        img.alt=block.alt;
        content.append(img);
      }
    }
    footer.append('TeacherTiles',create('br'),create('u','','Unsubscribe from TeacherTiles newsletters'));
    if(files) footer.append(create('div','',files+' attached image'+(files===1?'':'s')));
    const letter=create('div','nl-letter');
    letter.append(header,content,footer);
    mail.replaceChildren(brand,letter);
    const bytes=new Blob([JSON.stringify(d.blocks)]).size;
    q('[data-size]').textContent=Math.ceil(bytes/1000)+' / 780 KB · Up to 6 images. Images are resized and converted to JPEG.';
    q('[data-size]').classList.toggle('problem',bytes>780000);
  }
  function edit(event){
    if(!event || event.target===invalidField) clearIssue();
    dirty=true;
    preview();
  }
  editor.addEventListener('input',edit);
  function addBlock(block) {
    if(blocks.children.length>=24) {notify('A newsletter can have up to 24 blocks.',true);return;}
    const el=create('section','nl-block');
    const type=block.type;
    const row=create('div','nl-row');
    const actions=create('div','nl-move');
    const label=block.attachment?'Attachment':type[0].toUpperCase()+type.slice(1);
    for(const [glyph,name,fn] of [
      ['↑','Move Up',()=>{if(el.previousElementSibling) blocks.insertBefore(el,el.previousElementSibling);}],
      ['↓','Move Down',()=>{if(el.nextElementSibling) el.nextElementSibling.after(el);}],
      ['×','Remove',()=>el.remove()]
    ]) {
      const b=button(glyph,()=>{fn();edit();},'');
      b.title=name;
      b.setAttribute('aria-label',name+' '+label);
      actions.append(b);
    }
    row.append(create('b','',label),actions);
    el.append(row);
    function input(value,placeholder,max) {
      const i=create('input');
      i.placeholder=placeholder;i.setAttribute('aria-label',placeholder);
      i.value=value||'';i.maxLength=max;
      el.append(i);
      return i;
    }
    if(type==='text') {
      const rich=create('div','nl-rich'),bar=create('div','nl-format');
      rich.contentEditable='true';
      rich.setAttribute('role','textbox');
      rich.setAttribute('aria-label','Paragraph');
      rich.setAttribute('aria-multiline','true');
      appendRuns(rich,block.runs||[]);
      rich.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));};
      rich.ondrop=e=>e.preventDefault();
      rich.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();document.execCommand('insertLineBreak');}};
      for(const [cmd,text,title] of [['bold','B','Bold'],['italic','I','Italic'],['underline','U','Underline'],['createLink','Link','Add Link'],['unlink','Unlink','Remove Link']]) {
        const b=button(text,()=>{
          rich.focus();
          let arg=null;
          if(cmd==='createLink') {
            if(!getSelection().toString()) return notify('Select the text to link first.',true);
            arg=prompt('Link to an HTTPS address','https://');
            if(!arg) return;
            if(!validLink(arg)) return notify('Enter a full HTTPS address.',true);
          }
          document.execCommand(cmd,false,arg);
          edit();
        },'');
        b.title=title;
        b.setAttribute('aria-label',title);
        b.onmousedown=e=>e.preventDefault();
        bar.append(b);
      }
      el.append(bar,rich);
      el.readBlock=()=>({type,runs:textRuns(rich)});
    } else if(type==='image') {
      const img=create('img');
      img.src='data:image/jpeg;base64,'+block.data;
      img.alt='';
      el.append(img);
      const alt=input(block.alt,'Image description',160);
      el.readBlock=()=>({...block,alt:alt.value.trim()});
    } else {
      const text=input(block.text,type==='button'?'Button text':'Heading',type==='button'?70:150);
      const link=type==='button'?input(block.href,'https://',1024):null;
      el.readBlock=()=>({type,text:text.value.trim(),...(link?{href:link.value.trim()}: {})});
    }
    blocks.append(el);
  }
  function loadDraft(d) {
    clearIssue();
    template=d.template;
    for(const key of ['subject','preheader','title','audience']) field(key).value=d[key]||'';
    blocks.replaceChildren();
    d.blocks.forEach(addBlock);
    for(const b of q('.nl-templates').children) b.setAttribute('aria-pressed',String(b.dataset.id===template));
    preview();
    dirty=false;
  }
  function preset(id) {
    const [, ,title,intro,cta]=presets[id];
    const sections=[{type:'text',runs:[{text:intro}]}];
    if(id==='digest') sections.push({type:'heading',text:'This Week’s Highlights'},{type:'text',runs:[{text:'Share your favorite tips and updates here.'}]});
    if(id==='feature') sections.push({type:'heading',text:'How It Works'},{type:'text',runs:[{text:'Explain the feature in a few simple steps.'}]});
    sections.push({type:'button',text:cta,href:'https://teachertiles.com/'});
    loadDraft({template:id,title,subject:title,audience:'all',blocks:sections});
  }
  for(const [id,[label,color]] of Object.entries(presets)) {
    const b=button('',()=>{
      if(!confirm('Use the '+label+' template? This replaces your current message.')) return;
      preset(id);dirty=true;
    },'');
    b.dataset.id=id;
    b.style.setProperty('--nl-accent',color);
    b.append(create('i'),create('span','',label));
    q('.nl-templates').append(b);
  }
  for(const b of q('.nl-add').children) b.onclick=()=>{
    const type=b.dataset.type;
    if(type==='image'||type==='attachment'){file.dataset.kind=type;file.click();return;}
    addBlock({type});
    edit();
    blocks.lastElementChild?.querySelector('input,.nl-rich')?.focus();
  };
  file.onchange=async()=>{
    const token=generation, attach=file.dataset.kind==='attachment';
    const files=[...file.files];
    file.value='';
    try {
      for(const f of files) {
        if(data().blocks.filter(b=>b.type==='image').length>=6) throw Error('Use up to six images.');
        const encoded=await encodeImage(f);
        if(token!==generation) return;
        addBlock({type:'image',data:encoded,alt:'',attachment:attach});
        edit();
      }
    } catch(e){notify(e.message,true);}
  };
  q('[data-width]').onclick=e=>{
    const mobile=q('.nl-message').classList.toggle('mobile');
    e.currentTarget.setAttribute('aria-pressed',String(mobile));
    e.currentTarget.textContent=mobile?'Desktop':'Mobile';
  };
  function showHistory(show) {
    history.hidden=!show;editor.hidden=show;
    q('[data-compose]').setAttribute('aria-pressed',String(!show));
    q('[data-history]').setAttribute('aria-pressed',String(show));
    q('[data-save]').hidden=show;
    notify('');
  }
  function setBusy(value) {
    busy=value;
    for(const el of element.querySelectorAll('[data-save],[data-new],[data-review],[data-test],[data-refresh]')) el.disabled=value;
  }
  const issue=create('small','nl-validation problem');
  issue.id='nl-validation';
  issue.setAttribute('role','alert');
  let invalidField=null;
  function clearIssue() {
    if(!invalidField) return;
    invalidField.removeAttribute('aria-invalid');
    invalidField.removeAttribute('aria-errormessage');
    invalidField=null;
    issue.remove();
  }
  function flag(control,message) {
    invalidField=control;
    control.setAttribute('aria-invalid','true');
    control.setAttribute('aria-errormessage',issue.id);
    issue.textContent=message;
    (control.closest('label,.nl-add')||control).after(issue);
    control.focus({preventScroll:true});
    control.scrollIntoView({block:'center',behavior:'instant'});
    return false;
  }
  function review(d) {
    clearIssue();
    notify('');
    if(!d.subject) return flag(field('subject'),'Enter an email subject.');
    if(!d.title) return flag(field('title'),'Enter a headline for the newsletter.');
    if(!d.blocks.length) return flag(q('[data-type=text]'),'Add a message using the buttons above.');
    for(const [i,block] of d.blocks.entries()) {
      const el=blocks.children[i];
      if(block.type==='text'&&!block.runs.some(r=>r.text.trim())) return flag(el.querySelector('.nl-rich'),'Write a message here or remove this empty paragraph.');
      if(block.type==='heading'&&!block.text) return flag(el.querySelector('input'),'Enter a heading or remove this block.');
      if(block.type==='button') {
        if(!block.text) return flag(el.querySelector('input'),'Enter the text for this button.');
        if(!validLink(block.href)) return flag(el.lastElementChild,'Enter a full HTTPS link for this button.');
      }
    }
    if(new Blob([JSON.stringify(d.blocks)]).size>780000) return flag(q('[data-type=image]'),'The email is too large. Remove an image or use a smaller one.');
    return true;
  }
  function confirmAction(title,summary,label,action) {
    q('#nl-check-title').textContent=title;
    q('[data-summary]').textContent=summary;
    const check=q('dialog input'),confirmButton=q('[data-confirm]');
    check.checked=false;
    confirmButton.disabled=true;
    confirmButton.textContent=label;
    check.onchange=()=>{confirmButton.disabled=!check.checked;};
    confirmButton.onclick=()=>{if(check.checked){dialog.close();action();}};
    dialog.showModal();
  }
  function displayHistory() {
    const list=q('[data-list]');
    list.replaceChildren();
    if(!items.length) list.append(create('p','','No campaigns yet.'));
    for(const item of items) {
      const card=create('article','nl-paper nl-row');
      const details=create('div');
      const active=sending===item.id;
      const state=item.done?'Completed':active?'Sending':item.busy?'Batch in Progress':'Paused';
      details.append(create('h3','',item.subject),
        create('small','',groups[item.audience]+' · '+new Date(item.created).toLocaleString()),
        create('p','',state+' · '+item.sent+' accepted by Gmail · '+item.skipped+' skipped · '+item.uncertain+' unconfirmed'));
      card.append(details);
      if(active) {
        const stop=button(paused?'Pausing…':'Pause',()=>{paused=true;displayHistory();});
        stop.disabled=paused;card.append(stop);
      } else if(!item.done) {
        const resume=button('Resume',()=>confirmAction('Resume Newsletter?',item.subject+' · '+groups[item.audience]+'. Continue sending to the remaining users only.','Resume Sending',()=>deliver(item.id)),'primary');
        resume.disabled=busy||item.busy;card.append(resume);
      }
      list.append(card);
    }
  }
  async function fetchList() {
    const token=generation;
    if(busy) return displayHistory();
    setBusy(true);
    notify('Loading campaigns…');
    try {
      const result=await call({action:'list'});
      if(token!==generation) return;
      items=result.items;
      notify('');
    } catch(e){if(token===generation) notify(e.message,true);}
    finally{if(token===generation){setBusy(false);displayHistory();}}
  }
  function sendError(error) {
    const message=String(error.message||'Unable to send the newsletter.').replace(/\s*\[\d{3}\]\s*$/,'');
    if(message.includes('The contact Gmail sender must be configured')) {
      return 'The contact form uses a different Gmail account. Configure NEWSLETTER_SMTP_PASSWORD for teachertiles@gmail.com and deploy the updated Functions.';
    }
    return message;
  }
  async function deliver(id,newsletter) {
    if(busy) return;
    const token=generation;
    let created=!newsletter;
    sending=id;paused=false;setBusy(true);showHistory(true);
    notify('Preparing newsletter…');
    try {
      let item;
      if(newsletter) {
        item=await call({action:'create',id,newsletter,confirmed:true});
        created=true;
        if(token!==generation) return;
        items=[item,...items.filter(i=>i.id!==id)];
      }
      displayHistory();
      while(!paused && !item?.done && token===generation) {
        notify('Sending in batches. Keep this page open.');
        item=await call({action:'send',id});
        if(token!==generation) return;
        items=[item,...items.filter(i=>i.id!==id)];
        displayHistory();
      }
      notify(item?.done?'Campaign complete. Check the counts below.':'Campaign paused. Resume it from Campaigns.');
    } catch(e) {
      if(token!==generation) return;
      const message=sendError(e);
      if(!created && (e.code==='functions/failed-precondition' || /NEWSLETTER_SMTP_PASSWORD|invalid-argument/.test(message))) {
        showHistory(false);
        notify(message,true);
        return;
      }
      notify(message,true);
      try {
        const result=await call({action:'list'});
        if(token===generation) items=result.items;
      } catch {}
    } finally {
      if(token===generation){sending='';setBusy(false);displayHistory();}
    }
  }
  q('[data-cancel]').onclick=()=>dialog.close();
  q('[data-review]').onclick=()=>{
    const d=data();
    if(!review(d)) return;
    const summary='“'+d.subject+'”\nFrom teachertiles@gmail.com to '+groups[d.audience]+
      '.\n\nThis sends real email to eligible users in this Firebase project. Email opt-outs are excluded. Keep this page open while sending. The portal limits sending to 450 messages per rolling day.';
    const id=Array.from(crypto.getRandomValues(new Uint8Array(18)),byte=>byte.toString(16).padStart(2,'0')).join('');
    confirmAction('Send to '+groups[d.audience]+'?',summary,'Send Newsletter',()=>deliver(id,d));
  };
  q('[data-test]').onclick=async()=>{
    const d=data();
    if(!review(d)) return;
    const token=generation;
    setBusy(true);notify('Sending a test to your admin email…');
    try {
      await call({action:'test',newsletter:d});
      if(token===generation) notify('Test accepted by Gmail. Check your admin inbox.');
    } catch(e) {if(token===generation) notify(sendError(e),true);}
    finally {if(token===generation) setBusy(false);}
  };
  q('[data-compose]').onclick=()=>showHistory(false);
  q('[data-history]').onclick=()=>{showHistory(true);fetchList();};
  q('[data-refresh]').onclick=fetchList;
  q('[data-new]').onclick=()=>{
    if(dirty&&!confirm('Discard unsaved changes and start a new newsletter?')) return;
    showHistory(false);
    preset('update');
    dirty=true;
  };
  q('[data-save]').onclick=()=>{
    try {
      localStorage.setItem(draftKey(),JSON.stringify(data()));
      dirty=false;
      notify('Draft saved in this browser for your admin account.');
    } catch {notify('Unable to save the draft. Check browser storage.',true);}
  };
  window.addEventListener('beforeunload',event=>{
    if(dirty||sending){event.preventDefault();event.returnValue='';}
  });
  function load() {
    if(loaded) return;
    loaded=true;
    try {
      const draft=JSON.parse(localStorage.getItem(draftKey()));
      if(draft){loadDraft(draft);notify('Restored your saved draft.');return;}
    } catch {}
    preset('update');
  }
  function reset() {
    clearIssue();
    generation++;sending='';loaded=false;dirty=false;items=[];setBusy(false);showHistory(false);
    if(dialog.open) dialog.close();
    blocks.replaceChildren();
    q('[data-list]').replaceChildren();
    q('.nl-message').replaceChildren();
    q('.nl-inbox').replaceChildren();
    q('[data-confirm]').onclick=null;
    q('[data-summary]').textContent='';
    for(const input of element.querySelectorAll('input,select')) input.value='';
  }
  return {element,load,reset};
}
