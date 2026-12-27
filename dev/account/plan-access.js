// One private document of IDs, opened only for accounts with an over-limit library.
// Never store roster names, lesson content or presentation files here.
(()=>{
  const limits={classes:1,boards:2,planners:2,presentations:5,documents:5};
  const premiumLimits={classes:15,boards:20,planners:10,presentations:Infinity,documents:Infinity};
  const titles={classes:'Class',boards:'Boards',planners:'Planners',presentations:'Presentations',documents:'Forms & Documents'};
  const premium=()=>{
    const s=window.TeacherTilesAccount?.state;
    return Boolean(s?.subscriptionActive||s?.subscriptionOverride||s?.districtPremium);
  };
  function upgrade(kind){
    const label=kind==='classes'?'Classes':kind==='documents'?'Documents':titles[kind];
    const message=kind==='documents'
      ? 'Basic includes five files across documents, spreadsheets, forms and presets. Subscribe for unlimited files.'
      : 'Premium includes '+(Number.isFinite(premiumLimits[kind])?'up to '+premiumLimits[kind]:'unlimited')+' '+kind+'.';
    return window.TeacherTilesShop?.requestMembership({title:'Save More '+label,message});
  }
  // Keep the library counters and the creation checks on the same allowances.
  // Only use the count already loaded by the library, including its pagination hint.
  function renderLimit(host,kind,count,{paid=premium(),more=false}={}){
    const max=premiumLimits[kind],limit=paid?max:limits[kind];
    const unit=kind==='documents'?'files':kind==='classes'&&limit!==1?'Classes':titles[kind];
    const crown='<svg viewBox="0 0 48 48" aria-hidden="true"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg>';
    const used=document.createElement('strong');
    used.textContent=count+(more?'+':'')+' / '+(limit===Infinity?'∞':limit)+' '+unit;
    used.setAttribute('aria-live','polite');
    const badge=document.createElement('span');
    badge.className='library-plan';
    badge.innerHTML=paid?crown+'Premium':'Basic';
    host.classList.add('library-capacity');
    host.replaceChildren(used,badge);
    if(paid)return;
    const perk=document.createElement('span');
    perk.className='library-perk';
    perk.innerHTML=crown+(max===Infinity?'Unlimited':'Up to '+max+' '+kind)+' with Premium';
    const button=document.createElement('button');
    button.type='button';
    button.className='library-upgrade';
    button.textContent='Upgrade';
    button.onclick=()=>upgrade(kind);
    host.append(perk,button);
  }
  const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 15v2"/></svg>';
  let uid='',sdk,db,ref,unsubscribe,choices={},ready=true,failed=false,resetting=false,dialog;
  const prompted=new Set();
  const notify=()=>window.dispatchEvent(new Event('teachertiles:planchoices'));
  function setUser(id,firestore,database){
    if(id===uid)return;
    unsubscribe?.();unsubscribe=null;dialog?.close();prompted.clear();
    uid=id;sdk=firestore;db=database;choices={};failed=false;resetting=false;
    ref=id&&sdk&&db?sdk.doc(db,'users',id,'private','basicChoices'):null;
    ready=!ref;
  }
  function watch(){
    if(!ref||unsubscribe||failed)return;
    const target=ref;
    unsubscribe=sdk.onSnapshot(target,snap=>{
      if(target!==ref)return;
      choices=snap.data()||{};ready=true;
      refreshPlan();notify();
    },()=>{
      if(target!==ref)return;
      failed=true;unsubscribe=null;notify();
    });
  }
  function refreshPlan(){
    if(!premium()||window.TeacherTilesAccount?.state?.accessVerified===false)return;
    dialog?.close();prompted.clear();
    if(!Object.keys(choices).length||resetting)return;
    if(!ref){choices={};return;}
    const target=ref;
    resetting=true;
    sdk.deleteDoc(target).catch(()=>{}).finally(()=>{if(ref===target)resetting=false;});
  }
  window.addEventListener('teachertiles:accountchange',refreshPlan);
  function get(kind,rows,more=false){
    const limit=limits[kind],over=rows.length>limit||Boolean(more);
    if(over)watch();
    const limited=over&&!premium();
    const ids=new Set(rows.map(row=>row.id));
    const saved=Array.isArray(choices[kind])?choices[kind].slice(0,limit):[];
    const kept=new Set(saved.filter(id=>more||ids.has(id)));
    const pending=limited&&kept.size<limit;
    const allowed=id=>!limited||kept.has(id);
    function offer(container){
      if(!pending||!ready||prompted.has(kind)||window.TeacherTilesAccount?.state?.ready===false)return;
      requestAnimationFrame(()=>{
        if(dialog?.open||!container.isConnected||!container.getClientRects().length||
          prompted.has(kind)||premium()||container.closest('[hidden]'))return;
        if(document.querySelector('dialog[open]')&&!container.closest('dialog[open]'))return;
        action();
      });
    }
    function action(){
      if(!limited)return;
      if(failed){failed=false;watch();notify();return;}
      if(!ready||dialog?.open||premium())return;
      if(!pending){
        window.TeacherTilesShop?.requestMembership({title:'Unlock Your '+(kind==='classes'?'Classes':titles[kind]),
          message:'Your work is saved. Upgrade to Premium to unlock all your '+kind+'.'});
        return;
      }
      prompted.add(kind);
      choose(kind,rows,kept,more);
    }
    function decorate(card,row){
      if(allowed(row.id))return;
      card.classList.add('plan-locked-card');
      for(const node of card.children){
        node.inert=true;
        node.setAttribute('aria-hidden','true');
      }
      const b=document.createElement('button');
      b.type='button';b.className='plan-card-action';
      const text=failed?'Retry':!ready?'Checking…':pending?'Choose':'Upgrade';
      b.innerHTML=lock+'<span>'+text+'</span>';
      b.setAttribute('aria-label',text+' · '+(row.name||row.title));
      b.disabled=!failed&&!ready;
      b.onclick=e=>{e.stopPropagation();action();};
      card.append(b);
    }
    return {allowed,offer,action,decorate,pending};
  }
  function choose(kind,rows,kept,more){
    const count=limits[kind],selected=new Set(kept),user=uid,before=JSON.stringify(choices[kind]||[]);
    const noun=kind==='documents'?'files':count===1?'class':kind;
    const d=document.createElement('dialog');dialog=d;
    d.className='basic-choices';
    d.setAttribute('aria-labelledby','basic-choice-title');
    d.innerHTML='<header><small>TEACHERTILES BASIC</small><h2 id="basic-choice-title">Choose Your '+titles[kind]+'</h2>'+
      '<p>Choose '+count+' '+noun+' to keep unlocked. Everything else stays saved and locked until you resubscribe.</p></header>'+
      '<section></section><p role="status"></p><footer><button type="button">Later</button><button type="button" class="basic-confirm">Keep Unlocked</button></footer>';
    const list=d.querySelector('section'),status=d.querySelector('[role=status]'),save=d.querySelector('.basic-confirm');
    const buttons=new Map();
    function paint(){
      for(const [id,b] of buttons){
        b.setAttribute('aria-pressed',String(selected.has(id)));
        b.disabled=kept.has(id)||(!selected.has(id)&&selected.size>=count&&count>1);
      }
      save.disabled=selected.size!==count;
      status.textContent=selected.size+' of '+count+' selected'+(more?' · Choose Later and load more to see other '+kind+'.':'');
    }
    rows.forEach((row,i)=>{
      const b=document.createElement('button');b.type='button';
      const name=document.createElement('strong'),hint=document.createElement('small');
      name.textContent=row.name||row.title||titles[kind]+' '+(i+1);
      hint.textContent=kind==='classes'?row.students.length+' students':kind==='presentations'?row.slideCount+' slides':
        kind==='planners'?row.blocks.length+' lessons':kind==='documents'&&row.kind==='preset'?'Form Preset':row.updatedAt&&Number.isFinite(+row.updatedAt)?new Date(+row.updatedAt).toLocaleDateString():'Board '+(i+1);
      b.append(name,hint);buttons.set(row.id,b);list.append(b);
      b.onclick=()=>{
        if(selected.has(row.id))selected.delete(row.id);
        else{if(count===1)selected.clear();selected.add(row.id);}
        paint();
      };
    });
    d.querySelector('footer button').onclick=()=>d.close();
    save.onclick=async()=>{
      if(user!==uid||premium()||selected.size!==count)return;
      const value=[...selected];
      save.disabled=true;list.inert=true;d.querySelector('footer button').disabled=true;status.textContent='Saving your choices…';
      try{
        if(before!==JSON.stringify(choices[kind]||[]))throw Error('Choices changed');
        if(ref){
          const target=ref;
          await sdk.runTransaction(db,async tx=>{
            const snap=await tx.get(target);
            if(user!==uid||premium()||JSON.stringify(snap.data()?.[kind]||[])!==before)throw Error('Choices changed');
            tx.set(target,{[kind]:value},{merge:true});
          });
        }
        if(user!==uid||premium())return;
        choices[kind]=value;d.close();notify();
      }catch{
        list.inert=false;save.disabled=false;d.querySelector('footer button').disabled=false;
        status.textContent='Could not save. Check your connection and reopen the chooser.';
      }
    };
    d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};
    d.onkeydown=e=>e.stopPropagation();
    d.oncancel=event=>{if(list.inert)event.preventDefault();};
    paint();document.body.append(d);d.showModal();
  }
  window.TeacherTilesPlanAccess={setUser,get,premium,limits,premiumLimits,renderLimit,upgrade,lock};
})();
