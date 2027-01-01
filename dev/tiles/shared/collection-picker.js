// Shared category → pack → variation navigation. Each catalog owns its art and entitlement rules.
window.createCollectionPicker=function({
  panel,groups,favoriteKey,owns,apply,crown,requestAccess,art,packCover,
  type,name,page,defaultId,active,defaultLabel,setupBoard,showPreview,stopPreview,random
}){
  const controls=window.TeacherTilesCollectionControls;
  const plural=name+'s',noun=name.toLowerCase(),choiceKey=type+'Choice';
  const packSize=group=>group.items.length+' '+(group.items.length===1?name:plural);
  const unlockLabel=type==='effect'?'Unlock Effect':'Unlock Pack';
  const colors={red:'#f16a6a',orange:'#ffad61',yellow:'#ffdc66',green:'#7ace91',blue:'#6aa9f9',purple:'#ae8dea',pink:'#f49cbd',neutral:'#dfd6c7',dark:'#384459'};
  const icons={shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5',star:'m12 2.7 3 6 6.6 1-4.8 4.6 1.1 6.6-5.9-3.1-5.9 3.1 1.1-6.6-4.8-4.6 6.6-1Z',clock:'M4 10a8.5 8.5 0 1 1 1 7M1 7l3 4 4-3M12 7v5l3 2',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7h-7zM14 14h7v7h-7z',pack:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',close:'M6 6l12 12M18 6 6 18',chev:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',back:'M20 12H4m7-7-7 7 7 7',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',sort:'M3 6h12M3 11h9M3 16h5m7 0 3 3 3-3m-3 3V7',check:'m4 12 5 5L20 6',play:'M7 4v16l13-8Z',filters:'M3 7h4m6 0h8M7 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM3 17h8m6 0h4m-10 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',image:'M3 5h18v14H3zm0 11 5-5 4 4 3-3 6 6M16 8h.01'};
  const ic=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  const all=groups.flatMap(group=>group.items);
  const galleryItems=type==='cursor'?all.filter(item=>item.id!==defaultId):all;
  const byId=new Map(all.map(item=>[item.id,item]));
  const organizer=window.TeacherTilesShelfCategories;
  const packChoices=groups.filter(g=>g.slug!=='default').map(g=>({id:g.slug,holiday:g.holiday}));
  const allSamples={
    theme:['aurora-borealis','stripes-sage','flowers-rose'],
    cursor:['blue','pixel-grape','toon-honey'],
    effect:['rainbow','lightning','purple-smoke']
  };
  function getCollections(){
    const rows=organizer.rows(type,packChoices);
    return [{id:'all',name:'All'},...rows].map(({id,name,packs})=>{
      const items=packs?all.filter(item=>packs.includes(item.group.slug)):galleryItems;
      // All keeps every pack in its results, but only year-round art on its cover.
      const pool=id==='all'?items.filter(item=>!item.group.holiday&&item.group.slug!=='default'):items;
      const ids=id==='all'?allSamples[type]:organizer.artwork(type,id).cover.split(' ');
      const samples=ids.map(k=>byId.get(k)).filter(item=>pool.includes(item));
      const firsts=[...new Set(pool.map(item=>item.group))].map(group=>group.items[0]);
      const cover=id==='all'?[...samples,...firsts.filter(item=>!samples.some(s=>s.group===item.group))].slice(0,3)
        :samples.length?samples:firsts.slice(0,3);
      return {id,name,items,cover};
    }).filter(section=>section.items.length);
  }
  let collections=getCollections();

  function element(tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(cls,label,action,icon){
    const el=element('button',cls);
    el.type='button';
    if(icon)el.innerHTML=ic(icon);
    el.append(label);
    el.onclick=action;
    return el;
  }
  function read(key){
    try{
      const ids=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(ids))return ids.filter(id=>typeof id==='string');
    }catch{}
    return [];
  }
  const recentKey=()=>'teacherTiles'+name.replaceAll(' ','')+'Recent:'+ (window.TeacherTilesAccount?.state?.userId||'guest');
  let favorites=new Set(read(favoriteKey));
  let view='browse',section=null,color='',kind='all',sort='organized',owned=false,selected=null;
  const canUse=item=>!item.product||owns(item.product);
  const current=()=>byId.get(active())||byId.get(defaultId);
  const isCurrent=item=>!random?.enabled()&&item===current();
  const recent=()=>read(recentKey()).map(id=>byId.get(id)).filter(Boolean);
  const root=element('div','cosmetic-browser '+type+'-picker');
  const placeholder=type==='effect'?'Search tile effects…':'Search '+plural.toLowerCase()+' and packs…';
  root.innerHTML='<div class="th-tools"><label class="th-search '+type+'-picker-search" >'+
    '<input type="search" autocomplete="off" aria-label="Search '+plural+'" placeholder="'+placeholder+'" ></label>'+
    '<button class="th-filter" type="button" aria-label="Filters" aria-expanded="false">'+ic('filters')+'</button></div>'+
    '<div class="th-filters" hidden><div class="th-row"><strong>Filters</strong><button type="button" class="th-link">Reset</button></div>'+
    '<div class="th-types"></div><label>Sort By<select><option value="organized">Suggested</option><option value="az">A–Z</option><option value="owned">Owned First</option></select></label>'+
    '<label>Owned Only<input type="checkbox"></label></div>'+
    '<nav class="th-tabs" aria-label="'+name+' Collections" ></nav><div class="th-results '+type+'-picker-results" ></div><footer></footer>';
  panel.append(root);
  const shop=button('th-shop th-shop-'+type,(type==='effect'?'Effect':name)+' Shop',()=>window.TeacherTilesShop.openPage(page),'shop');
  panel.closest('.asset-shelf__shell')?.querySelector('.asset-shelf__header')?.append(shop);
  const find=s=>root.querySelector(s);
  const results=find('.th-results'),search=find('input'),filter=find('.th-filter'),options=find('.th-filters');
  const tabs=find('.th-tabs'),footer=find('footer');
  const types=type==='theme'?[['all','All'],['animated','Animated'],['solid','Still'],['holiday','Holiday']]:[['all','All'],['standard','Standard'],['holiday','Holiday']];
  const randomLabel=random&&element('label','th-random','Random');
  const randomSwitch=random&&element('input','');
  if(random){
    randomSwitch.type='checkbox';
    randomSwitch.setAttribute('role','switch');
    randomSwitch.setAttribute('aria-label','Random owned tile effects');
    randomSwitch.onchange=()=>random.set(randomSwitch.checked);
    randomLabel.append(randomSwitch);
  }
  function choice(cls,label,action,pressed,icon){
    const el=button(cls,label,action,icon);
    el.setAttribute('aria-pressed',String(pressed));
    return el;
  }
  function setFilters(open){
    options.hidden=!open;
    filter.setAttribute('aria-expanded',String(open));
  }
  function resetFilters(){
    color='';kind='all';sort='organized';owned=false;
    options.querySelector('select').value=sort;
    options.querySelector('input').checked=false;
  }
  let effectFamily=null;
  let familyScroll=0;
  function openEffectFamily(group){
    if(!effectFamily)familyScroll=results.scrollTop;
    close();
    effectFamily=group;
    render(true);
    results.querySelector('.th-back')?.focus({preventScroll:true});
  }
  function leaveEffectFamily(){
    const group=effectFamily;
    effectFamily=null;
    render();
    results.scrollTop=familyScroll;
    results.querySelector('[data-pack-id="'+group.slug+'"]')?.focus({preventScroll:true});
  }
  function navigate(next,category=null){
    effectFamily=null;
    close();
    section=category;view=next;search.value='';
    resetFilters();render(true);
  }
  for(const [key,name,icon] of [['browse','Browse','grid'],['favorites','Favorites','star'],['recent','Recent','clock']]){
    const tab=button('',name,()=>navigate(key),icon);
    tab.dataset[type+'View']=key;tab.dataset.view=key;
    tabs.append(tab);
  }
  function typeButtons(){
    return types.map(([key,label])=>{
      const el=choice('',label,()=>{kind=key;render(true)},key===kind,key==='animated'?'play':'');
      el.dataset.category=key;
      return el;
    });
  }
  filter.onclick=()=>{if(selected){close();render()}setFilters(options.hidden)};
  options.querySelector('button').onclick=()=>{resetFilters();render(true)};
  options.querySelector('select').onchange=e=>{sort=e.target.value;render(true)};
  options.querySelector('input').onchange=e=>{owned=e.target.checked;render(true)};
  search.oninput=()=>{close();render(true)};
  search.onfocus=()=>setFilters(false);

  function star(item){
    const el=controls.favoriteButton(item.title,favorites.has(item.id),()=>{
      if(favorites.has(item.id))favorites.delete(item.id);
      else favorites.add(item.id);
      try{
        const value=JSON.stringify([...favorites]);
        if(window.TeacherTilesCollectionPreferences)window.TeacherTilesCollectionPreferences.write(favoriteKey,value);
        else localStorage.setItem(favoriteKey,value);
      }catch{}
      render();
    });
    el.dataset.favoriteId=item.id;
    return el;
  }
  function galleryCard(item){
    const pack=view==='browse'&&!effectFamily;
    const group=item.group;
    const cell=element('div','th-cell '+type+'-picker-cell');
    const card=button('th-card','',()=>pack&&type==='effect'?openEffectFamily(group):preview(item));
    const label=pack?'Open '+group.name+' '+noun+' pack':'Preview '+item.title;
    card.setAttribute('aria-label',label);
    if(pack)card.dataset.packId=group.slug;
    else card.dataset[choiceKey]=item.id;
    card.dataset.entitlement=item.product||'';
    card.setAttribute('aria-pressed',String(pack?!random?.enabled()&&group===current().group:isCurrent(item)));
    const picture=pack?packCover(item):art(item);
    if(group.animated){
      const play=element('span','th-play');
      play.innerHTML=ic('play');picture.append(play);
    }
    const copy=element('span','th-copy');
    const description=pack?packSize(group):item.label;
    if(!pack&&type==='effect')copy.append(element('strong','',item.title));
    else copy.append(element('strong','',group.name),element('small','',description||(group.animated?'Animated':'Still')));
    card.append(picture,copy);
    if(group.holiday&&type!=='theme'){
      const badge=element('span','holiday-badge th-holiday-badge','Holiday');
      badge.title=group.holiday[0].toUpperCase()+group.holiday.slice(1);
      card.append(badge);
    }
    if(!canUse(item)){
      const lock=element('span','theme-picker-lock');
      lock.innerHTML=ic('lock');lock.title=unlockLabel;card.append(lock);
      card.setAttribute('aria-label',label+' (Locked)');
    }else if(item.product)crown(card,item.product);
    cell.append(card);
    if(!pack)cell.append(star(item));
    return cell;
  }
  function heading(title,action,label){
    const row=element('div','th-row');
    row.append(element('h3','',title));
    if(action){
      const link=button('th-link',label,action);
      link.insertAdjacentHTML('beforeend',ic('chev'));row.append(link);
    }
    return row;
  }
  function home(){
    const history=recent().slice(0,3);
    const strip=element('section','th-history');
    strip.append(heading('Recently Used',history.length?()=>navigate('recent'):null,'See All'));
    const samples=element('div','th-samples');
    for(const item of history){
      const sample=button('',item.group.name,()=>preview(item));
      sample.title=item.title;sample.prepend(art(item));samples.append(sample);
    }
    strip.append(history.length?samples:element('p','',plural+' you apply will appear here.'));
    const grid=element('div','th-categories');
    for(const category of collections){
      const card=button('th-category','',()=>navigate('browse',category));
      card.dataset.category=category.id;
      const cover=element('span','th-cover');
      cover.append(...category.cover.map(art));
      const caption=element('span','th-caption',category.name);
      caption.append(element('small','',String(new Set(category.items.map(item=>item.group)).size)));
      card.append(cover,caption);grid.append(card);
    }
    results.append(strip,heading('Browse by Category',()=>navigate('browse',{name:'All '+plural,items:galleryItems}),'All '+plural),grid);
  }

  function gallery(terms){
    const showPacks=view==='browse'&&!effectFamily;
    const base=effectFamily?effectFamily.items:view==='recent'?recent():view==='favorites'?[...favorites].map(id=>byId.get(id)).filter(Boolean):section?.items||galleryItems;
    const matches=base.filter(item=>
      (!owned||canUse(item))&&terms.every(term=>item.text.includes(term))&&
      (kind==='all'||(kind==='animated'&&item.group.animated)||(kind==='solid'&&!item.group.animated)||(kind==='standard'&&!item.group.holiday)||(kind==='holiday'&&item.group.holiday)));
    const typeRow=element('div','th-types');
    typeRow.append(...typeButtons());
    const dots=element('div','th-colors');
    for(const [key,hex] of [['',''],...Object.entries(colors)]){
      const swatch=choice('th-color','',()=>{color=key;render(true)},key===color,key===color?'check':'');
      swatch.title=key?key[0].toUpperCase()+key.slice(1):'All Colors';
      swatch.setAttribute('aria-label',swatch.title);
      if(hex)swatch.style.background=hex;
      dots.append(swatch);
    }
    const filtered=matches.filter(item=>!color||item.color===color||item.colors?.includes(color));
    // Match variations first so a color search opens the pack on the right swatch.
    const packsByGroup=new Map();
    if(showPacks){
      const applied=current();
      // Prefer an exact color over a multicolor match, then the current or an owned option.
      const rank=item=>(color&&item.color===color?4:0)+(item===applied?2:0)+(canUse(item)?1:0);
      for(const item of filtered){
        const previous=packsByGroup.get(item.group);
        if(!previous||rank(item)>rank(previous))packsByGroup.set(item.group,item);
      }
    }
    const list=showPacks?[...packsByGroup.values()]:filtered;
    const name=effectFamily?effectFamily.name:view==='favorites'?'Favorites':view==='recent'?'Recent':section?.name||'All '+plural;
    const row=heading(name);
    if(view==='browse'){
      const back=button('th-back','',effectFamily?leaveEffectFamily:()=>navigate('browse'),'back');
      back.setAttribute('aria-label',effectFamily?'Back to Effect Groups':'Back to Categories');row.prepend(back);
    }
    if(view!=='favorites')row.append(element('small','',list.length+(showPacks?(list.length===1?' Pack':' Packs'):'')));
    row.append(button('th-link th-sort',options.querySelector('select').selectedOptions[0].textContent,
      ()=>{setFilters(true);options.querySelector('select').focus()},'sort'));
    results.append(typeRow,dots,row);
    const sortName=item=>showPacks?item.group.name:item.title;
    const az=(a,b)=>sortName(a).localeCompare(sortName(b),undefined,{numeric:true});
    if(sort==='az')list.sort(az);
    if(sort==='owned')list.sort((a,b)=>Number(canUse(b))-Number(canUse(a)));
    function grid(items){
      const grid=element('div','th-grid'+(view==='favorites'?' '+type+'-favorites-grid':''));
      grid.append(...items.map(galleryCard));results.append(grid);
    }
    if(!list.length){
      const empty=element('div','th-empty');
      if(!base.length)empty.textContent=view==='favorites'?'Star a '+noun+' to keep it here.':plural+' you apply will appear here.';
      else empty.append('No matching '+plural.toLowerCase()+'.',button('th-link','Clear Search and Filters',()=>{
        search.value='';resetFilters();render(true);
      }));
      results.append(empty);
    }else if(sort==='organized'&&(section?.id==='holidays'||kind==='holiday')&&view==='browse'){
      for(const holiday of new Set(list.map(item=>item.group.holiday))){
        results.append(element('h4','th-holiday',holiday?holiday[0].toUpperCase()+holiday.slice(1):'Other'));
        grid(list.filter(item=>item.group.holiday===holiday));
      }
    }else grid(list);
  }

  // Preview only. The live board changes on an explicit Apply.
  const fan=element('section','th-fan '+type+'-pack-details'+(type==='theme'?' theme-pack-fan':''));
  fan.hidden=true;footer.before(fan);
  const back=button('th-link','Back',()=>close(true),'back');
  const board=element('div','th-board'),swatches=element('div','th-swatches'),actions=element('div','th-actions');
  const packName=element('h3','');
  const header=element('header','th-row');header.append(back,packName);
  setupBoard?.(board);
  const related=element('div','th-related');
  fan.append(header,board,swatches,actions,related);
  let anchor=null;
  function preview(item){
    stopPreview?.();
    if(!selected)anchor=document.activeElement;
    dirty=true;
    selected=item;
    setFilters(false);
    results.hidden=true;fan.hidden=false;
    fan.after(footer);
    if(random)options.append(randomLabel);
    footer.classList.remove('th-default-banner');
    footer.querySelector('.th-pack-cover')?.remove();
    packName.textContent=type==='effect'?item.title:item.group.name;
    if(item.group.holiday&&type!=='theme'){
      const badge=element('span','holiday-badge','Holiday');
      packName.append(badge);
    }
    swatches.hidden=type==='effect';
    swatches.replaceChildren(...(swatches.hidden?[]:item.group.items).map(option=>{
      const el=choice('th-swatch','',()=>{selected=option;updatePreview()},option===item);
      el.dataset.variation=option.id;el.title=option.label||option.title;
      el.setAttribute('aria-label',el.title);el.append(art(option));
      return el;
    }));
    const category=section?.cover&&section.id!=='all'&&section.items.includes(item)?section:collections.find(c=>c.id!=='all'&&c.items.includes(item));
    const suggestions=category?.items.filter(t=>t.group!==item.group)||[];
    related.replaceChildren();
    if(type!=='effect'&&suggestions.length){
      related.append(heading('More in '+category.name));
      for(const group of new Set(suggestions.map(t=>t.group))){
        const row=button('th-pack','',()=>preview(group.items[0]));
        const text=element('span','',group.name);
        text.append(element('small','',packSize(group)+(group.animated?' · Animated':'')));
        row.append(art(group.items[0]),text);
        row.insertAdjacentHTML('beforeend',ic('chev'));related.append(row);
      }
    }
    updatePreview();fan.scrollTop=0;back.focus({preventScroll:true});
  }
  function updatePreview(){
    const item=selected;
    const focused=actions.querySelector('.cosmetic-favorite:focus');
    showPreview(board,item);
    for(const el of swatches.children){
      const option=byId.get(el.dataset.variation);
      el.setAttribute('aria-pressed',String(option===item));
      if(type!=='effect')continue;
      const locked=!canUse(option);
      const lock=el.querySelector('.th-swatch-lock');
      if(locked&&!lock){
        const badge=element('span','th-swatch-lock');badge.innerHTML=ic('lock');el.append(badge);
      }else if(!locked)lock?.remove();
      el.setAttribute('aria-label',el.title+(locked?' (Locked)':''));
    }
    const use=button('th-use',!canUse(item)?unlockLabel:isCurrent(item)?'Applied':'Apply '+(type==='effect'?'Effect':name),()=>{
      if(!canUse(item)){requestAccess(use);return}
      apply(item.id);
      if(isCurrent(item)){
        try{localStorage.setItem(recentKey(),JSON.stringify([item.id,...recent().map(t=>t.id).filter(id=>id!==item.id)].slice(0,18)))}catch{}
        if(type==='theme'){
          // Keep the pack, scroll position and selected swatch while the board updates.
          footer.querySelector('.th-art')?.replaceWith(art(item));
          footer.querySelector('strong').textContent=item.title;
          if(actions.querySelector('.th-use')===use)updatePreview();
        }
        else close(true);
      }
    });
    use.dataset.entitlement=item.product||'';
    use.disabled=isCurrent(item)&&canUse(item);
    const caption=element('strong','',item.label||item.group.name);
    if(!canUse(item)&&item.price)caption.append(element('small','th-price',item.price+' Coins'));
    actions.replaceChildren(star(item),caption,use);
    if(focused)actions.firstChild.focus({preventScroll:true});
  }
  function close(restore=false){
    setFilters(false);
    stopPreview?.();
    if(!selected)return;
    selected=null;fan.hidden=true;results.hidden=false;
    if(restore){
      const key=anchor?.dataset.packId?'packId':choiceKey;
      const id=anchor?.dataset[key];
      render();
      const target=anchor?.closest('.th-defaults')?footer.querySelector('button'):
        id&&[...results.querySelectorAll('.th-card')].find(card=>card.dataset[key]===id);
      (target||tabs.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
    }
    anchor=null;
  }
  // Refresh events may arrive while another shelf is visible.
  let dirty=true,renderedState;
  const displayState=()=>JSON.stringify([active(),random?.enabled(),search.value,recentKey(),read(recentKey()),cosmeticAccessKey()]);
  function render(reset=false){
    if(selected){updatePreview();return}
    dirty=false;renderedState=displayState();
    stopPreview?.();
    const focus=document.activeElement;
    const scroll=reset||!results.childElementCount?0:results.scrollTop;
    const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered=owned||kind!=='all'||color||sort!=='organized';
    filter.classList.toggle('is-active',!!filtered);
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view));
    options.querySelector('.th-types').replaceChildren(...typeButtons());
    results.replaceChildren();
    const browsing=!effectFamily&&!terms.length&&!section&&view==='browse'&&!filtered;
    if(browsing)home();
    else gallery(terms);
    const applied=current();
    const defaultItem=type==='theme'&&applied.group.slug==='default'?applied:byId.get(defaultId);
    const defaults=button('th-link th-defaults',defaultLabel,()=>{
      if(type==='theme'){preview(defaultItem);return}
      close();apply(defaultId);render();
    });
    if(browsing)results.before(footer);
    else fan.after(footer);
    footer.classList.toggle('th-default-banner',browsing);
    if(browsing)defaults.prepend(type==='theme'?packCover(defaultItem):art(defaultItem));
    defaults.insertAdjacentHTML('beforeend',ic('chev'));
    footer.replaceChildren(art(applied),element('strong','',random?.enabled()?'Random':applied.title),defaults);
    if(random){
      randomSwitch.checked=random.enabled();
      if(browsing)footer.append(randomLabel);
      else options.append(randomLabel);
    }
    if(scroll||reset)results.scrollTop=scroll;
    if(focus&&!focus.isConnected){
      const key=['packId',choiceKey,'favoriteId','category'].find(key=>focus.dataset[key]);
      const label=focus.getAttribute('aria-label');
      const target=[...root.querySelectorAll('button')].find(el=>el.offsetWidth&&
        (key?el.dataset[key]===focus.dataset[key]:label&&el.getAttribute('aria-label')===label));
      (target||tabs.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
    }
  }
  window.addEventListener('teachertiles:shelfcategories',event=>{
    if(event.detail!==type)return;
    collections=getCollections();
    if(section?.id)section=collections.find(c=>c.id===section.id)||null;
    refresh();
  });
  function refresh(){
    dirty=true;
    if(!panel.hidden&&!panel.closest('[inert]'))render();
  }
  document.addEventListener('pointerdown',event=>{
    if(!options.hidden&&!options.contains(event.target)&&!filter.contains(event.target))setFilters(false);
  });
  root.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    if(!options.hidden){setFilters(false);filter.focus()}
    else if(selected)close(true);
    else if(effectFamily)leaveEffectFamily();
    else if(!search.value&&(section||view!=='browse'))navigate('browse');
    else return;
    event.stopPropagation();event.preventDefault();
  });
  window.addEventListener('teachertiles:collectionpreferences',()=>{favorites=new Set(read(favoriteKey));refresh()});
  for(const event of ['teachertiles:accountchange','teachertiles:shopownershipchange','teachertiles:'+(type==='effect'?'tileeffect':type)+'change'])window.addEventListener(event,refresh);
  window.addEventListener('storage',e=>{if(e.key===favoriteKey||e.key===recentKey()){favorites=new Set(read(favoriteKey));refresh()}});
  function open(){
    close();
    if(dirty||displayState()!==renderedState)render();
    tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  return {refresh,render:refresh,close,open};
};
