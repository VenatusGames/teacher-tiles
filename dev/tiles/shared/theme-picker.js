window.createThemePicker=function({panel,packs,usesDarkThemeUI,owns,entitlement,requestAccess,apply,crown}){
  panel.querySelector('.asset-shelf__scroll').hidden=true;
  const controls=window.TeacherTilesCollectionControls;
  const favoriteKey='teacherTilesThemeFavorites';
  const categories=[
    ['Nature','beach fireflies clouds underwater autumn-forest leaves frosted-window rainy-window campfire','beach-light fireflies-light clouds'],
    ['Colors','pastel pastels2 basic deep','pastel-red pastel-yellow pastel-green pastel-blue pastel-lilac'],
    ['Patterns','flowers stripes polka-dot drifting-dots soap-bubbles','flowers-rose stripes-sage polka-sky'],
    ['Space & Sky','aurora cosmos outer-space','aurora-borealis cosmos-nebula'],
    ['Materials','wood corkboard bamboo cardboard metal notebook','wood-oak corkboard-blue bamboo-green'],
    ['Holidays','','outdoor-christmas-tree pumpkin-orange menorah-window'],
    ['Digital','matrix screensaver programmer','matrix-green matrix-purple'],
    ['Cozy','fireplace campfire rainy-window','fireplace-light rainy-window-light']
  ];
  const colors={red:'#f16a6a',orange:'#ffad61',yellow:'#ffdc66',green:'#7ace91',blue:'#6aa9f9',purple:'#ae8dea',pink:'#f49cbd',neutral:'#dfd6c7',dark:'#384459'};
  const icons={shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5',star:'m12 2.7 3 6 6.6 1-4.8 4.6 1.1 6.6-5.9-3.1-5.9 3.1 1.1-6.6-4.8-4.6 6.6-1Z',clock:'M4 10a8.5 8.5 0 1 1 1 7M1 7l3 4 4-3M12 7v5l3 2',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7h-7zM14 14h7v7h-7z',pack:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',close:'M6 6l12 12M18 6 6 18',chev:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',back:'M20 12H4m7-7-7 7 7 7',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',sort:'M3 6h12M3 11h9M3 16h5m7 0 3 3 3-3m-3 3V7',check:'m4 12 5 5L20 6',play:'M7 4v16l13-8Z',filters:'M3 7h4m6 0h8M7 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM3 17h8m6 0h4m-10 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',image:'M3 5h18v14H3zm0 11 5-5 4 4 3-3 6 6M16 8h.01'};
  const ic=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  // Match dominant artwork colors by variation ID, independent of pack order.
  const palette={
    neutral:'light gray pastels2-mint wood-spruce notebook-black cardboard-white metal-iron',
    dark:'dark menorah-window outdoor-christmas-tree falling-snow-midnight screensaver deep-cosmic-depths metal-dark-steel webbed-light webbed haunted-house outer-space rainy-window',
    blue:'menorah-window-day outdoor-christmas-tree-day falling-snow-blue frosted-ice drifting-dots-blue matrix-blue soap-bubbles aurora-glacier clouds stripes-blue deep-midnight-blue pastels2-aqua flowers-sky pastel-blue basic-blue polka-sky programmer-blue notebook-blue cardboard-blue metal-cobalt cosmos-milky-way beach-light beach outer-space-light frosted-window-light frosted-window underwater-ocean-light underwater-ocean rainy-window-light corkboard-blue',
    purple:'falling-snow-lavender frosted-lilac drifting-dots-lilac matrix-purple aurora-violet stripes-lilac deep-aurora-purple flowers-lilac pastel-lilac basic-indigo basic-violet polka-lavender cosmos-nebula haunted-house-light',
    green:'falling-snow-evergreen drifting-dots-mint matrix-green aurora-borealis stripes-sage flowers-sage pastel-green basic-green polka-mint programmer-green bamboo-green fireflies-light fireflies christmas-tree corkboard-green',
    pink:'frosted-rose drifting-dots-rose aurora-rose stripes-rose pastels2-blush flowers-rose polka-berry cardboard-rose',
    orange:'drifting-dots-apricot stripes-peach autumn-forest-light autumn-forest feast-light feast leaves-light leaves pastels2-peach pastels2-apricot basic-orange bamboo-brown wood-oak cardboard-kraft metal-copper cosmos-pulsar pumpkin-orange fireplace-light fireplace campfire-light campfire',
    red:'matrix-red pastel-red basic-red programmer-red wood-redwood wood-cherry notebook-red cosmos-red-dwarf christmas-tree-light corkboard-red',
    yellow:'stripes-gold flowers-buttercream pastel-yellow basic-yellow polka-sunshine programmer-yellow bamboo-yellow pumpkin-yellow corkboard-gold'
  };
  const colorMap=new Map(Object.entries(palette).flatMap(([color,ids])=>ids.split(' ').map(id=>[id,color])));
  const groups=packs.map(pack=>{
    const slug=pack.id.replace(/-theme-pack$/,'');
    const name=pack.querySelector('strong').textContent.trim().replace(/ Pack$/i,'');
    const fan=document.getElementById(pack.getAttribute('aria-controls'));
    const holiday=pack.dataset.holiday||'';
    const animated=!!fan.querySelector('.animated-theme-preview')&&slug!=='pumpkin';
    const group={slug,name,holiday,animated};
    const sources=[...fan.querySelectorAll('[data-theme-choice]')];
    group.items=sources.map(source=>{
      const id=source.dataset.themeChoice,raw=source.querySelector('strong').textContent.trim();
      const label=sources.length===1?'':raw.replace(/^(?:Pastels? II|Pastel|Basic|Programmer|Polka Dot|Deep|Corkboard|Pumpkin|Bamboo)\s+/i,'')
        .replace(/^.+ (Light|Dark)$/,'$1').replace(/ (Wood|Bamboo|Garden)$/i,'');
      const color=colorMap.get(id)||Object.keys(colors).find(key=>id.split('-').includes(key))||'neutral';
      const title=label?name+' — '+label:name;
      const text=[title,raw,id,holiday,color,animated?'animated':'still',holiday?'holiday':''].join(' ').toLowerCase();
      return {id,group,source,label,color,title,text,product:entitlement(source)};
    });
    return group;
  });
  const all=groups.flatMap(group=>group.items);
  const byId=new Map(all.map(item=>[item.id,item]));
  const collections=categories.map(([name,slugs,cover])=>{
    const keys=slugs.split(' ');
    const items=all.filter(({group})=>name==='Holidays'?group.holiday:keys.includes(group.slug));
    return {name,items,cover:cover.split(' ').map(id=>byId.get(id)).filter(Boolean)};
  }).filter(section=>section.items.length);
  const other=all.filter(item=>item.group.slug!=='default'&&!collections.some(c=>c.items.includes(item)));
  if(other.length)collections.push({name:'More Themes',items:other,cover:other.slice(0,3)});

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
  const recentKey=()=>'teacherTilesThemeRecent:'+ (window.TeacherTilesAccount?.state?.userId||'guest');
  let favorites=new Set(read(favoriteKey));
  let view='browse',section=null,color='',kind='all',sort='organized',owned=false,selected=null;
  const canUse=item=>!item.product||owns(item.product);
  const current=()=>byId.get(document.body.dataset.theme)||byId.get('light');
  const recent=()=>read(recentKey()).map(id=>byId.get(id)).filter(Boolean);
  const root=element('div','theme-picker');
  root.innerHTML='<div class="th-tools"><label class="theme-picker-search">'+
    '<input type="search" autocomplete="off" aria-label="Search Themes and Packs" placeholder="Search themes and packs…"></label>'+
    '<button class="th-filter" type="button" aria-label="Filters" aria-expanded="false">'+ic('filters')+'</button></div>'+
    '<div class="th-filters" hidden><div class="th-row"><strong>Filters</strong><button type="button" class="th-link">Reset</button></div>'+
    '<div class="th-types"></div><label>Sort By<select><option value="organized">Suggested</option><option value="az">A–Z</option><option value="owned">Owned First</option></select></label>'+
    '<label>Owned Only<input type="checkbox"></label></div>'+
    '<nav class="th-tabs" aria-label="Theme Collections"></nav><div class="theme-picker-results"></div><footer></footer>';
  panel.append(root);
  const shop=button('th-shop','Theme Shop',()=>window.TeacherTilesShop.openPage('themes'),'shop');
  panel.closest('.asset-shelf__shell').querySelector('.asset-shelf__header').append(shop);
  const find=s=>root.querySelector(s);
  const results=find('.theme-picker-results'),search=find('input'),filter=find('.th-filter'),options=find('.th-filters');
  const tabs=find('.th-tabs'),footer=find('footer');
  const types=[['all','All'],['animated','Animated'],['solid','Still'],['holiday','Holiday']];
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
  function navigate(next,category=null){
    close();
    section=category;view=next;search.value='';
    resetFilters();render(true);
  }
  for(const [key,name,icon] of [['browse','Browse','grid'],['favorites','Favorites','star'],['recent','Recent','clock']]){
    const tab=button('',name,()=>navigate(key),icon);
    tab.dataset.themeView=key;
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

  function art(item){
    const el=element('span','th-art '+[...item.source.classList].filter(c=>c.startsWith('theme-card--')).join(' '));
    el.setAttribute('aria-hidden','true');
    const slug=item.group.slug;
    if(['basic','default','pastel','pastels2','deep'].includes(slug))el.classList.add('th-dots');
    else if(['bamboo','wood','corkboard','cosmos','cardboard','metal'].includes(slug)){
      el.style.background='url("assets/themes/previews/'+item.id+'.webp") center / cover';
    }else if(slug!=='flowers'){
      const preview=item.source.querySelector('.theme-card__preview');
      if(preview)el.append(preview.cloneNode(false));
    }
    if(item.group.animated&&item.label==='Dark'&&item.group.items[0]!==item)el.classList.add('th-night');
    return el;
  }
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
  function tile(item){
    const cell=element('div','theme-picker-cell');
    const card=button('th-card','',()=>preview(item));
    card.setAttribute('aria-label','Preview '+item.title);
    card.dataset.themeChoice=item.id;
    card.dataset.entitlement=item.product||'';
    card.setAttribute('aria-pressed',String(item===current()));
    const picture=art(item);
    if(item.group.animated){
      const play=element('span','th-play');
      play.innerHTML=ic('play');picture.append(play);
    }
    const copy=element('span','th-copy');
    copy.append(element('strong','',item.group.name),element('small','',item.label||(item.group.animated?'Animated':'Still')));
    card.append(picture,copy);
    if(!canUse(item)){
      const lock=element('span','theme-picker-lock');
      lock.innerHTML=ic('lock');lock.title='Unlock Pack';card.append(lock);
      card.setAttribute('aria-label','Preview '+item.title+' (Locked)');
    }else if(item.product)crown(card,item.product);
    cell.append(card,star(item));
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
    strip.append(history.length?samples:element('p','','Themes you apply will appear here.'));
    const grid=element('div','th-categories');
    for(const category of collections){
      const card=button('th-category','',()=>navigate('browse',category));
      const cover=element('span','th-cover');
      cover.append(...category.cover.map(art));
      const caption=element('span','th-caption',category.name);
      caption.append(element('small','',String(category.items.length)));
      card.append(cover,caption);grid.append(card);
    }
    results.append(strip,heading('Browse by Category',()=>navigate('browse',{name:'All Themes',items:all}),'All Themes'),grid);
  }

  function gallery(terms){
    const base=view==='recent'?recent():view==='favorites'?[...favorites].map(id=>byId.get(id)).filter(Boolean):section?.items||all;
    const matches=base.filter(item=>
      (!owned||canUse(item))&&terms.every(term=>item.text.includes(term))&&
      (kind==='all'||(kind==='animated'&&item.group.animated)||(kind==='solid'&&!item.group.animated)||(kind==='holiday'&&item.group.holiday)));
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
    const list=matches.filter(item=>!color||item.color===color);
    const name=view==='favorites'?'Favorites':view==='recent'?'Recent':section?.name||'All Themes';
    const row=heading(name);
    if(view==='browse'){
      const back=button('th-back','',()=>navigate('browse'),'back');
      back.setAttribute('aria-label','Back to Categories');row.prepend(back);
    }
    if(view!=='favorites')row.append(element('small','',String(list.length)));
    row.append(button('th-link th-sort',options.querySelector('select').selectedOptions[0].textContent,
      ()=>{setFilters(true);options.querySelector('select').focus()},'sort'));
    results.append(typeRow,dots,row);
    const az=(a,b)=>a.title.localeCompare(b.title,undefined,{numeric:true});
    if(sort==='az')list.sort(az);
    if(sort==='owned')list.sort((a,b)=>Number(canUse(b))-Number(canUse(a)));
    function grid(items){
      const grid=element('div','th-grid'+(view==='favorites'?' theme-favorites-grid':''));
      grid.append(...items.map(tile));results.append(grid);
    }
    if(!list.length){
      const empty=element('div','th-empty');
      if(!base.length)empty.textContent=view==='favorites'?'Star a theme to keep it here.':'Themes you apply will appear here.';
      else empty.append('No matching themes.',button('th-link','Clear Search and Filters',()=>{
        search.value='';resetFilters();render(true);
      }));
      results.append(empty);
    }else if(sort==='organized'&&(section?.name==='Holidays'||kind==='holiday')&&view==='browse'){
      for(const holiday of new Set(list.map(item=>item.group.holiday))){
        results.append(element('h4','th-holiday',holiday[0].toUpperCase()+holiday.slice(1)));
        grid(list.filter(item=>item.group.holiday===holiday));
      }
    }else grid(list);
  }

  // Preview only. The live board changes on an explicit Apply.
  const fan=element('section','theme-pack-fan');
  fan.hidden=true;footer.before(fan);
  const back=button('th-link','Back',()=>close(true),'back');
  const board=element('div','th-board'),swatches=element('div','th-swatches'),actions=element('div','th-actions');
  const packName=element('h3','');
  const header=element('header','th-row');header.append(back,packName);
  board.innerHTML='<div class="th-sample-clock"><small>Tuesday</small>9:15</div><div><span>5:00</span></div>';
  board.setAttribute('aria-hidden','true');
  const related=element('div','th-related');
  fan.append(header,board,swatches,actions,related);
  let anchor=null;
  function preview(item){
    if(!selected)anchor=document.activeElement;
    selected=item;
    setFilters(false);
    results.hidden=true;fan.hidden=false;
    packName.textContent=item.group.name;
    swatches.replaceChildren(...item.group.items.map(option=>{
      const el=choice('th-swatch','',()=>{selected=option;updatePreview()},option===item);
      el.dataset.variation=option.id;el.title=option.label||option.title;
      el.setAttribute('aria-label',el.title);el.append(art(option));
      return el;
    }));
    const category=collections.find(c=>c.items.includes(item));
    const suggestions=category?.items.filter(t=>t.group!==item.group)||[];
    related.replaceChildren();
    if(suggestions.length){
      related.append(heading('More in '+category.name));
      for(const group of new Set(suggestions.map(t=>t.group))){
        const row=button('th-pack','',()=>preview(group.items[0]));
        const text=element('span','',group.name);
        text.append(element('small','',group.items.length+(group.items.length===1?' Theme':' Themes')+(group.animated?' · Animated':'')));
        row.append(art(group.items[0]),text);
        row.insertAdjacentHTML('beforeend',ic('chev'));related.append(row);
      }
    }
    updatePreview();fan.scrollTop=0;back.focus({preventScroll:true});
  }
  function updatePreview(){
    const item=selected;
    const focused=actions.querySelector('.cosmetic-favorite:focus');
    board.classList.toggle('th-board-dark',usesDarkThemeUI(item.id));
    board.querySelector('.th-art')?.remove();board.prepend(art(item));
    for(const el of swatches.children)el.setAttribute('aria-pressed',String(el.dataset.variation===item.id));
    const use=button('th-use',!canUse(item)?'Unlock Pack':item===current()?'Applied':'Apply Theme',()=>{
      if(!canUse(item)){requestAccess(use);return}
      apply(item.id);
      if(current()===item){
        try{localStorage.setItem(recentKey(),JSON.stringify([item.id,...recent().map(t=>t.id).filter(id=>id!==item.id)].slice(0,18)))}catch{}
        close(true);
      }
    });
    use.dataset.entitlement=item.product||'';
    use.disabled=item===current()&&canUse(item);
    actions.replaceChildren(star(item),element('strong','',item.label||item.group.name),use);
    if(focused)actions.firstChild.focus({preventScroll:true});
  }
  function close(restore=false){
    setFilters(false);
    if(!selected)return;
    selected=null;fan.hidden=true;results.hidden=false;
    if(restore){
      const id=anchor?.dataset.themeChoice;
      render();
      const target=id&&[...results.querySelectorAll('.th-card')].find(card=>card.dataset.themeChoice===id);
      (target||tabs.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
    }
    anchor=null;
  }
  function render(reset=false){
    if(selected){updatePreview();return}
    const focus=document.activeElement;
    const scroll=results.scrollTop;
    const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered=owned||kind!=='all'||color||sort!=='organized';
    filter.classList.toggle('is-active',!!filtered);
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.themeView===view));
    options.querySelector('.th-types').replaceChildren(...typeButtons());
    results.replaceChildren();
    if(!terms.length&&!section&&view==='browse'&&!filtered)home();
    else gallery(terms);
    const applied=current();
    const defaults=button('th-link','Default Themes',()=>preview(applied.group.slug==='default'?applied:byId.get('light')));
    defaults.insertAdjacentHTML('beforeend',ic('chev'));
    footer.replaceChildren(art(applied),element('strong','',applied.title),defaults);
    results.scrollTop=reset?0:scroll;
    if(focus&&!focus.isConnected){
      const key=['themeChoice','favoriteId','category'].find(key=>focus.dataset[key]);
      const label=focus.getAttribute('aria-label');
      const target=[...root.querySelectorAll('button')].find(el=>el.offsetWidth&&
        (key?el.dataset[key]===focus.dataset[key]:label&&el.getAttribute('aria-label')===label));
      (target||tabs.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
    }
  }
  function refresh(){if(!panel.hidden)render()}
  document.addEventListener('pointerdown',event=>{
    if(!options.hidden&&!options.contains(event.target)&&!filter.contains(event.target))setFilters(false);
  });
  root.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    if(!options.hidden){setFilters(false);filter.focus()}
    else if(selected)close(true);
    else if(!search.value&&(section||view!=='browse'))navigate('browse');
    else return;
    event.stopPropagation();event.preventDefault();
  });
  window.addEventListener('teachertiles:collectionpreferences',()=>{favorites=new Set(read(favoriteKey));refresh()});
  for(const event of ['teachertiles:accountchange','teachertiles:shopownershipchange','teachertiles:themechange'])window.addEventListener(event,refresh);
  return {refresh,close,open(){close();render();tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})}};
};
