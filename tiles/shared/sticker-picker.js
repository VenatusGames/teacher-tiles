/* The shelf catalog owns artwork and purchase rights. Topics are only a browsing layer. */
const stickerPreviewWorkerURL=new URL('emoji-preview-worker.js',document.currentScript.src);
window.createStickerPicker=function({panel,packs,search,clear,status,shell,bindDrag,owns,require:requestAccess,entitlement,place}){
  const storageKey='teachertiles.sticker-favorites.v1',usageKey='teachertiles.sticker-usage.v1';
  const recentKey=()=> 'teachertiles.sticker-recent.v1.'+(window.TeacherTilesAccount?.state?.userId||'guest');
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  function readList(key){
    const list=read(key,[]);
    return Array.isArray(list)?list.filter(k=>typeof k==='string'):[];
  }
  const readUsage=()=>Object.fromEntries(Object.entries(read(usageKey,{})).filter(([,v])=>Number.isSafeInteger(v)&&v>0));
  const normalize=value=>String(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
  const controls=window.TeacherTilesCollectionControls;
  const catalog=packs.map(button=>{
    const drawer=document.getElementById(button.getAttribute('aria-controls'));
    const pack={id:button.id.replace(/-sticker-pack$/,''),name:button.querySelector('strong')?.textContent||'Stickers',holiday:button.dataset.holiday};
    pack.items=[...drawer.querySelectorAll('.sticker-shelf-item')].map(source=>({
      source,pack,family:source.stickerFamily||source.dataset.stickerSrc||source.dataset.stickerEmoji,
      variants:source.stickerVariants||[{name:source.dataset.stickerName,src:source.dataset.stickerSrc,emoji:source.dataset.stickerEmoji}],key:source.dataset.stickerSrc||source.dataset.stickerEmoji,name:source.dataset.stickerName||'Sticker',
      product:entitlement(source),text:normalize([pack.name,source.dataset.stickerName,source.dataset.stickerTags,source.stickerVariants?.map(v=>v.name).join(' '),pack.holiday].join(' '))
    }));
    return pack;
  });
  const library=catalog.flatMap(p=>p.items);
  // Shared sheets avoid repeatedly shaping and painting emoji while scrolling.
  const sheets=new Map();
  const glyphs=[...new Set(library.map(item=>item.source.dataset.stickerEmoji).filter(g=>g&&!/^[A-Za-z0-9]+$/.test(g)))];
  for(let i=0;i<glyphs.length;i+=48){
    const batch=glyphs.slice(i,i+48);
    const sheet={batch,start:i,targets:new Map(),url:null};
    batch.forEach((g,index)=>sheets.set(g,{sheet,index}));
  }
  let worker,activeSheet,failed=false;
  const queue=new Set(),upcoming=new Set();
  function nextSheet(){
    if(activeSheet||!worker)return;
    activeSheet=queue.values().next().value||upcoming.values().next().value;
    if(activeSheet){queue.delete(activeSheet);upcoming.delete(activeSheet);worker.postMessage(activeSheet.batch)}
  }
  function applySheet(el,entry){
    const {sheet,index}=entry,rows=Math.ceil(sheet.batch.length/8);
    el.textContent='';
    el.classList.add('sticker-sheet-glyph');
    el.style.backgroundImage='url('+sheet.url+')';
    el.style.backgroundSize='800% '+rows*100+'%';
    el.style.backgroundPosition=(index%8)*100/7+'% '+(rows===1?0:Math.floor(index/8)*100/(rows-1))+'%';
  }
  function displayEmoji(el,glyph){
    el.textContent=glyph;
    const entry=sheets.get(glyph);
    if(!entry||failed||!window.OffscreenCanvas||!window.Worker)return;
    if(entry.sheet.url){applySheet(el,entry);return}
    if(!worker){
      try{worker=new Worker(stickerPreviewWorkerURL)}catch{failed=true;return}
      worker.onerror=()=>{
        failed=true;worker.terminate();worker=null;
        activeSheet?.targets.clear();for(const sheet of queue)sheet.targets.clear();queue.clear();
      };
      worker.onmessage=({data:blob})=>{
        const sheet=activeSheet;
        if(blob){
          sheet.url=URL.createObjectURL(blob);
          for(const [target,entry] of sheet.targets)applySheet(target,entry);
        }
        sheet.targets.clear();activeSheet=null;nextSheet();
      };
    }
    entry.sheet.targets.set(el,entry);
    // Draw the next shelves before a fast scroll reaches them.
    for(let start=entry.sheet.start+48;start<=entry.sheet.start+144;start+=48){
      const ahead=sheets.get(glyphs[start])?.sheet;
      if(ahead&&!ahead.url&&ahead!==activeSheet)upcoming.add(ahead);
    }
    if(entry.sheet!==activeSheet)queue.add(entry.sheet);
    nextSheet();
  }
  const members=new Map(),byKey=new Map(),familyRoots=new Map(),selectedColors=new Map(),visibleVariants=new Map();
  const variantKey=v=>v.src||v.emoji;
  for(const item of library){
    if(!members.has(item.family))members.set(item.family,[]);
    members.get(item.family).push(item);
    if(!familyRoots.has(item.family))familyRoots.set(item.family,item.key);
    for(const v of item.variants)if(!byKey.has(variantKey(v)))byKey.set(variantKey(v),item);
  }
  const rootKey=key=>familyRoots.get(byKey.get(key)?.family)||key;
  for(const key of readList(recentKey())){
    const item=byKey.get(key);
    if(item&&!selectedColors.has(item.family))selectedColors.set(item.family,key);
  }
  function familyUsage(){
    const counts={};
    for(const [key,n] of Object.entries(readUsage())){
      const root=rootKey(key);
      counts[root]=(counts[root]||0)+n;
    }
    return counts;
  }
  const organizer=window.TeacherTilesShelfCategories;
  const originalText=new Map(library.map(item=>[item,item.text]));
  function getTopics(){
    const defaults=organizer.defaults('sticker',catalog);
    const topics=organizer.rows('sticker',catalog).map(({id,name,packs})=>{
      const {cover,tags}=organizer.artwork('sticker',id);
      const original=defaults.find(row=>row.id===id);
      const unchanged=original&&original.packs.length===packs.length&&packs.every(p=>original.packs.includes(p));
      const art=unchanged?cover:packs.slice(0,3).join(' ');
      const items=library.filter(item=>{
        if(!packs.includes(item.pack.id))return false;
        // Only the built-in topics split the mixed introductory emoji pack.
        if(id==='food'&&item.pack.id==='default')return item.name==='Apple';
        if(item.pack.id==='emoji'&&['faces','symbols','hearts'].includes(id)){
          return (({'❤️':'hearts','👍':'symbols','🎉':'symbols','⭐':'symbols'})[item.key]||'faces')===id;
        }
        return true;
      });
      return {topicId:id,name,items,art,tags};
    });
    for(const item of library)item.text=originalText.get(item);
    const foods=[
      ['Fruit',/apple|strawberry|food-fruit/],['Veggies',/food-vegetables/],
      ['Meals',/pizza|hamburger|fries|food-meals/],['Treats',/doughnut|cookie|cupcake|food-sweet-treats|thanksgiving-pies/]
    ].map(([name,match])=>({name,items:library.filter(i=>match.test(i.pack.id+' '+normalize(i.name)))}));
    const food=topics.find(t=>t.topicId==='food');
    if(food)food.filters=foods;
    const holidays=topics.find(t=>t.topicId==='holidays');
    const holidaySections=new Map();
    for(const item of holidays?.items||[]){
      const key=item.pack.holiday||item.pack.name;
      const name=key.replace(/[-_]/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
      if(!holidaySections.has(key))holidaySections.set(key,{name,items:[]});
      holidaySections.get(key).items.push(item);
    }
    if(holidays)holidays.filters=[...holidaySections.values()];
    const flags=topics.find(t=>t.topicId==='flags');
    if(flags)flags.filters=['A-D','E-H','I-L','M-P','Q-T','U-Z'].map(range=>{
      const initial=new RegExp('^['+range+']','i');
      return {name:range,items:flags.items.filter(item=>initial.test(item.name))};
    });
    for(const topic of topics){
      const sections=topic.filters||catalog;
      const remaining=new Set(topic.items);
      topic.sections=[];
      const addSection=(name,items)=>{
        const section={name,items:new Set(items)};
        topic.sections.push(section);
        for(const item of items)remaining.delete(item);
      };
      for(const section of sections){
        const items=section.items.filter(item=>remaining.has(item));
        if(items.length)addSection(section.name,items);
      }
      if(remaining.size)addSection('Other', [...remaining]);
    }
    for(const t of [...topics,...foods])for(const item of t.items)item.text+=' '+normalize(t.name+' '+(t.tags||''));

    return topics;
  }
  let topics=getTopics();
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  const arrows={next:icon('m9 6 6 6-6 6'),back:icon('M20 12H4m7-7-7 7 7 7')};
  const create=(tag,cls,text)=>{
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  };
  function button(cls,label,click){
    const b=create('button',cls,label);
    b.type='button';b.onclick=click;
    return b;
  }
  panel.querySelector('.asset-shelf__scroll').hidden=true;
  const root=create('div','sticker-picker');
  const results=create('div','sticker-picker-results');
  results.tabIndex=-1;results.setAttribute('aria-label','Stickers');
  const footer=create('footer','');
  const hint='Click or drag a sticker onto your board';
  footer.textContent=hint;
  const views=create('div','sticker-picker-views');
  const tabs=[
    ['browse','Browse','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    ['favorites','Favorites','m12 3 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.34l-5.63 2.96 1.08-6.27L2.9 9.6l6.3-.9Z'],
    ['recent','Recent','M4 10a8.5 8.5 0 1 1 1 7M1 7l3 4 4-3M12 7v5l3 2'],
    ['most','Most Used','M5 20v-7M12 20V4M19 20V9']
  ];
  for(const [id,label,path] of tabs){
    const b=button('','',()=>go(id));b.dataset.view=id;b.innerHTML=icon(path);b.append(label);views.append(b);
  }
  const shop=button('sticker-picker-shop','',()=>window.TeacherTilesShop.openPage('stickers'));
  shop.innerHTML=icon('M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5')+'Sticker Shop';
  const searchBox=search.closest('.sticker-shelf-search');
  searchBox.before(shop);searchBox.after(views);
  const tools=create('div','sticker-picker-tools');
  tools.innerHTML='<label class="sticker-picker-owned"><span>Owned Only</span><input type="checkbox" role="switch" aria-label="Owned Only"><i aria-hidden="true"></i></label><select aria-label="Sort stickers"><option value="">Default</option><option value="name">A–Z</option><option value="most">Most Used</option><option value="recent">Recent</option></select>';
  const owned=tools.querySelector('input'),sort=tools.querySelector('select');
  tools.prepend(status);
  const filters=create('div','sticker-picker-chips');
  root.append(tools,filters,results,footer);panel.append(root);
  let favorites=new Set(readList(storageKey).map(rootKey)),usage=familyUsage(),view='browse',group=null,sub=null,lastQuery='',frame=0;
  const access=new Map();
  function available(item){
    if(!access.has(item.product))access.set(item.product,owns(item.product));
    return access.get(item.product);
  }
  const known=keys=>{const seen=new Set();return keys.map(k=>byKey.get(k)).filter(item=>item&&!seen.has(item.family)&&seen.add(item.family))};
  const cachedCells=new Map();
  function go(next,choice=null){
    view=next;group=choice;sub=null;sort.value='';search.value='';
    render();results.scrollTop=0;results.focus({preventScroll:true});
  }
  function cell(item){
    const cached=cachedCells.get(item);
    const choices=visibleVariants.get(item)||item.variants.map(v=>({...v,key:variantKey(v),owner:item}));
    let index=choices.findIndex(v=>v.key===selectedColors.get(item.family));
    if(index<0)index=Math.max(0,choices.findIndex(v=>available(v.owner)));
    const color=choices[index],owner=color.owner;
    const allowed=available(owner);
    const favoriteKey=familyRoots.get(item.family);
    if(cached&&cached.allowed===allowed){
      controls.updateFavorite(cached.star,item.name,favorites.has(favoriteKey));
      return cached.el;
    }
    const el=create('div','sticker-picker-cell');
    const b=owner.source.cloneNode(true);
    b.dataset.stickerName=color.name;
    if(color.emoji){b.dataset.stickerEmoji=color.emoji;displayEmoji(b.querySelector('.sticker-shelf-emoji'),color.emoji)}
    if(color.src){b.dataset.stickerSrc=color.src;b.querySelector('img').src=color.src}
    delete b.dataset.stickerDragReady;
    b.removeAttribute('id');b.classList.remove('is-search-hidden','is-dragging','is-cosmetic-locked');
    b.dataset.entitlement=owner.product;
    b.querySelectorAll('img').forEach(window.prepareShopPreviewImage);
    b.querySelectorAll('.subscription-crown,.subscription-access-crown').forEach(n=>n.remove());
    b.title=color.name+' · '+owner.pack.name;
    b.setAttribute('aria-label',allowed?'Add '+color.name:'Unlock '+owner.pack.name+' pack for '+color.name);
    b.tabIndex=0;
    if(!allowed){
      const lock=create('span','sticker-picker-pack-lock');
      lock.innerHTML=icon('M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3');el.append(lock);
    }
    bindDrag(b,shell);
    b.onclick=e=>{
      if(performance.now()<(b._stickerDragUntil||0))return;
      if(!owns(owner.product)){if(!e.detail)requestAccess(b);return}
      const image=b.querySelector('img'),rect=shell.getBoundingClientRect();
      place({src:b.dataset.stickerSrc||'',emoji:b.dataset.stickerEmoji||'',name:color.name,aspect:image?.naturalWidth&&image?.naturalHeight?image.naturalWidth/image.naturalHeight:1},
        Math.min(innerWidth-80,rect.right+(innerWidth-rect.right)/2),innerHeight/2,{previewSize:b.dataset.stickerEmoji?132:146});
      footer.textContent=color.name+' added';
    };
    b.onpointerenter=b.onfocus=()=>footer.textContent=b.title;
    b.onpointerleave=b.onblur=()=>footer.textContent=hint;
    const star=controls.favoriteButton(item.name,favorites.has(favoriteKey),()=>{
      if(favorites.has(favoriteKey))favorites.delete(favoriteKey);else favorites.add(favoriteKey);
      window.TeacherTilesCollectionPreferences.write(storageKey,JSON.stringify([...favorites]));
      controls.updateFavorite(star,item.name,favorites.has(favoriteKey));
      if(view==='favorites'&&!search.value){render();views.querySelector('[data-view=favorites]').focus()}
    });
    star.classList.add('sticker-picker-favorite');
    el.append(b,star);
    if(choices.length>1){
      el.classList.add('has-color-variants');
      el.append(window.TeacherTilesStickerFamilies.selector(item.name,choices,index,next=>{
        selectedColors.set(item.family,choices[next].key);
        cachedCells.delete(item);
        const updated=cell(item);
        el.replaceWith(updated);
        updated.querySelector('.sticker-color-control').focus({preventScroll:true});
      }));
    }
    // Keep recently visited cells ready for reverse scrolling. Bound detached DOM.
    cachedCells.set(item,{el,star,allowed});
    if(cachedCells.size>240)cachedCells.delete(cachedCells.keys().next().value);
    return el;
  }
  function grid(items){
    const el=create('div','sticker-picker-grid');
    el.append(...items.map(cell));return el;
  }
  function artwork(spec){
    const art=create('span','sticker-picker-art');
    art.setAttribute('aria-hidden','true');
    for(const code of spec.split(' ')){
      const glyph=create('i','');
      const item=catalog.find(p=>p.id===code)?.items[0];
      if(item){
        const img=item.source.querySelector('img')?.cloneNode(true);
        if(img){img.alt='';window.prepareShopPreviewImage(img);glyph.append(img)}
        else glyph.textContent=item.key;
      }else glyph.textContent=code;
      glyph.classList.toggle('letter',/^[A-Za-z0-9]$/.test(code));
      art.append(glyph);
    }
    return art;
  }
  function cards(groups){
    const wrap=create('div','sticker-picker-categories');
    for(const t of groups){
      const pack=t.id;
      if(!t.items.length)continue;
      const b=button('sticker-picker-category','',()=>go(pack?'pack':t.view||'topic',t));
      b.append(artwork(t.art||t.id),create('span','',t.name));
      if(pack&&t.holiday)b.append(create('span','holiday-badge','Holiday'));
      if(pack&&!t.items.some(available))b.append(create('small','','Unlock Pack'));
      wrap.append(b);
    }
    return wrap;
  }
  function home(recent){
    const row=create('div','sticker-picker-recent'),heading=create('div','sticker-picker-heading');
    heading.append(create('h3','','Recently Used'));
    if(recent.length){
      const more=button('','See All',()=>go('recent'));more.insertAdjacentHTML('beforeend',arrows.next);
      heading.append(more);row.append(heading,grid(recent.slice(0,6)));
    }else row.append(heading,create('p','','Stickers you place will appear here.'));
    const title=create('div','sticker-picker-heading');
    const all=button('','All Stickers',()=>go('all'));all.insertAdjacentHTML('beforeend',arrows.next);
    title.append(create('h3','','Browse by Category'),all);
    results.replaceChildren(row,title,cards([{name:'All',view:'all',items:library,art:'😄 🍉 🌈'},...topics,{name:'All Packs',view:'packs',items:library,art:'quiet-critters ⭐ ☀️'}]));
  }
  const chunkItems=new WeakMap();
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!results.contains(target))continue;
      if(isIntersecting){
        if(!target.childElementCount)target.append(grid(chunkItems.get(target)));
      }else if(!target.contains(document.activeElement)){
        if(target.firstChild)target.replaceChildren();
      }
    }
  },{root:results,rootMargin:'240px 0px'});

  function appendItems(parent,items,virtual){
    if(!virtual){parent.append(grid(items));return}
    // Twenty cells make complete rows at both responsive column counts.
    for(let start=0;start<items.length;start+=20){
      const slice=items.slice(start,start+20);
      const chunk=create('div','sticker-picker-chunk');
      for(const columns of [4,5]){
        const rows=Math.ceil(slice.length/columns);
        // Reserve the grid's square cells and seven-pixel gaps while offscreen.
        chunk.style.setProperty('--height-'+columns,'calc('+rows*100/columns+'% + '+((rows/columns-1)*7)+'px)');
      }
      chunkItems.set(chunk,slice);
      parent.append(chunk);
      observer.observe(chunk);
    }
  }

  // The shelf stays mounted. Keep the current virtualized grid until its inputs change.
  let dirty=true,renderedState;
  const displayState=()=>JSON.stringify([search.value,sort.value,owned.checked,recentKey(),cosmeticAccessKey()]);
  function open(){
    if(dirty||renderedState!==displayState())render();
  }
  function render(){
    if(frame){cancelAnimationFrame(frame);frame=0}
    dirty=false;renderedState=displayState();
    observer.disconnect();
    cachedCells.clear();

    access.clear();
    footer.textContent=hint;
    const query=normalize(search.value).trim(),terms=query.split(/\s+/);
    clear.hidden=!search.value;
    const page=query?'search':view;
    if(query!==lastQuery)results.scrollTop=0;
    lastQuery=query;
    const recent=known(readList(recentKey())).map(item=>members.get(item.family).find(available)).filter(Boolean);
    const primary=['all','pack','packs','topic'].includes(page)?'browse':page;
    for(const b of views.children)b.setAttribute('aria-pressed',String(b.dataset.view===primary));
    results.classList.toggle('is-home',page==='browse');
    results.classList.toggle('sticker-picker-most-used',page==='most');
    tools.hidden=page==='browse';filters.hidden=true;filters.replaceChildren();
    if(page==='browse'){visibleVariants.clear();home(recent);return}
    const name={all:'All Stickers',search:'Results',favorites:'Favorites',recent:'Recently Used',most:'Most Used',packs:'All Packs'}[page]||group?.name;
    const back=button('sticker-picker-back','',()=>{
      if(page==='search'){search.value='';render();search.focus();return}
      go(page==='pack'?'packs':'browse');
    });
    back.innerHTML=arrows.back;back.setAttribute('aria-label','Back');
    status.replaceChildren(back,create('strong','',name));
    sort.hidden=page==='packs';
    owned.parentElement.hidden=['pack','recent','most'].includes(page);
    if(page==='packs'){
      results.replaceChildren(cards(catalog.filter(p=>!owned.checked||p.items.some(available))));
      return;
    }
    if(page==='topic'){
      const choices=group.sections;
      if(choices.length>1){
        filters.hidden=false;
        for(const t of [null,...choices]){
          const chip=button('',t?.name||'All',()=>{sub=t;render();results.scrollTop=0;filters.children[[null,...choices].indexOf(t)].focus()});
          chip.setAttribute('aria-pressed',String(sub===t));filters.append(chip);
        }
      }
    }
    const frequent=page==='most'?library.filter(i=>usage[rootKey(i.key)]&&available(i))
      .sort((a,b)=>usage[rootKey(b.key)]-usage[rootKey(a.key)]||a.name.localeCompare(b.name)):[];
    let pool=library;
    if(page==='topic')pool=sub?group.items.filter(i=>sub.items.has(i)):group.items;
    if(page==='pack')pool=group.items;
    if(page==='recent')pool=recent;
    if(page==='most')pool=frequent;
    if(page==='favorites')pool=known([...favorites]);
    if(['favorites','recent','most'].includes(page))pool=[...new Set(pool.flatMap(item=>members.get(item.family)))];
    const matched=pool.filter(i=>terms.every(term=>i.text.includes(term))&&(!owned.checked||page==='pack'||available(i)));
    visibleVariants.clear();
    const items=[],families=new Map();
    for(const item of matched){
      let first=families.get(item.family);
      if(!first){
        if(page==='most'&&items.length>=10)continue;
        first=item;families.set(item.family,item);items.push(item);visibleVariants.set(item,[]);
      }
      const choices=visibleVariants.get(first);
      for(const v of item.variants){
        const key=variantKey(v);
        const index=choices.findIndex(c=>c.key===key);
        if(index===-1)choices.push({...v,key,owner:item});
        else if(!available(choices[index].owner)&&available(item))choices[index].owner=item;
      }
    }
    if(sort.value==='name')items.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    if(sort.value==='most')items.sort((a,b)=>(usage[rootKey(b.key)]||0)-(usage[rootKey(a.key)]||0));
    if(sort.value==='recent'){
      const ranks=new Map(recent.map((v,i)=>[v,i]));
      items.sort((a,b)=>(ranks.get(a)??Infinity)-(ranks.get(b)??Infinity));
    }
    results.replaceChildren();
    if(page==='pack'&&items.length&&!items.some(available)){
      const unlock=button('sticker-picker-unlock','Unlock Pack',()=>requestAccess(unlock));
      unlock.dataset.entitlement=items[0].product;
      results.append(unlock);
    }
    const virtual=items.length>80;
    if(items.length&&(page==='all'||(page==='topic'&&!sub&&group.sections.length>1))){
      const sections=page==='all'?catalog:group.sections;
      const packsById=new Map();
      if(page==='all')for(const item of items){
        if(!packsById.has(item.pack))packsById.set(item.pack,[]);
        packsById.get(item.pack).push(item);
      }
      for(const section of sections){
        const matches=page==='all'?packsById.get(section):items.filter(item=>section.items.has(item));
        if(!matches?.length)continue;
        const block=create('section','sticker-picker-section');
        block.append(create('h3','',section.name));
        appendItems(block,matches,virtual);
        results.append(block);
      }
    }else if(items.length)appendItems(results,items,virtual);

    else {
      const empty=create('div','sticker-picker-empty');
      empty.append(create('strong','',page==='favorites'&&!favorites.size?'No Favorites Yet':'No Stickers Found'),
        create('p','',page==='favorites'?'Use the star on a sticker to save it here.':['recent','most'].includes(page)?'Place a sticker on the board to get started.':'Try another search or turn off Owned Only.'),
        button('','Browse Stickers',()=>{owned.checked=false;go('browse')}));
      results.append(empty);
    }
    footer.textContent=items.length+' sticker'+(items.length===1?'':'s')+' · '+hint;
  }
  for(const input of [sort,owned])input.onchange=()=>{render();results.scrollTop=0};
  results.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||!e.target.matches('.sticker-shelf-item'))return;
    const grid=e.target.closest('.sticker-picker-grid'),buttons=[...results.querySelectorAll('.sticker-shelf-item')];
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
    buttons[Math.max(0,Math.min(buttons.length-1,buttons.indexOf(e.target)+offset))]?.focus();e.preventDefault();
  });
  function schedule(){
    dirty=true;
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(!panel.hidden&&!panel.closest('[inert]'))render()});
  }
  window.addEventListener('teachertiles:shelfcategories',event=>{
    if(event.detail!=='sticker')return;
    topics=getTopics();
    if(view==='topic'){
      group=topics.find(t=>t.topicId===group?.topicId);
      if(!group)view='browse';
      sub=null;
    }
    schedule();
  });
  window.addEventListener('storage',e=>{
    if([storageKey,usageKey,recentKey()].includes(e.key)){favorites=new Set(readList(storageKey).map(rootKey));usage=familyUsage();schedule()}
  });
  window.addEventListener('teachertiles:stickerplaced',e=>{
    const key=e.detail?.key;if(!key||!byKey.has(key))return;
    usage=familyUsage();const root=rootKey(key);usage[root]=Math.min(Number.MAX_SAFE_INTEGER,(usage[root]||0)+1);
    window.TeacherTilesCollectionPreferences.write(usageKey,JSON.stringify(usage));
    const list=readList(recentKey()).filter(k=>rootKey(k)!==rootKey(key));
    try{localStorage.setItem(recentKey(),JSON.stringify([key,...list].slice(0,36)))}catch{}
    if((!search.value&&['browse','recent','most'].includes(view))||['most','recent'].includes(sort.value))schedule();
  });
  for(const event of ['teachertiles:shopownershipchange','teachertiles:accountchange'])window.addEventListener(event,schedule);
  render();return {open,render,schedule};
};