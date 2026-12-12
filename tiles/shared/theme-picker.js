window.createThemePicker=function({panel,packs,usesDarkThemeUI,owns,entitlement,requestAccess,apply,crown}){
  panel.querySelector('.asset-shelf__scroll').hidden=true;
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
      const label=sources.length===1?'':id==='programmer-green'?'Green':raw.replace(/^(?:Pastels? II|Pastel|Basic|Programmer|Polka Dot|Deep|Corkboard|Pumpkin|Bamboo)\s+/i,'')
        .replace(/^.+ (Light|Dark)$/,'$1').replace(/ (Wood|Bamboo|Garden)$/i,'');
      const color=colorMap.get(id)||Object.keys(colors).find(key=>id.split('-').includes(key))||'neutral';
      const title=label?name+' — '+label:name;
      const text=[title,raw,id,holiday,color,animated?'animated':'still',holiday?'holiday':''].join(' ').toLowerCase();
      return {id,group,source,label,color,title,text,product:entitlement(source)};
    });
    return group;
  });
  function art(item){
    const el=document.createElement('span');
    el.className='th-art '+[...item.source.classList].filter(c=>c.startsWith('theme-card--')).join(' ');
    el.setAttribute('aria-hidden','true');
    const slug=item.group.slug;
    if(['default','pastel','pastels2','deep','basic'].includes(slug))el.classList.add('th-dots');
    if(slug==='basic')el.classList.add('board-preview-theme-'+item.id);
    else if(['bamboo','wood','corkboard','cosmos','cardboard','metal'].includes(slug)){
      el.style.background='url("assets/themes/previews/'+item.id+'.webp") center / cover';
    }else if(!el.classList.contains('th-dots')&&slug!=='flowers'){
      const preview=item.source.querySelector('.theme-card__preview');
      if(preview)el.append(preview.cloneNode(slug==='programmer'));
    }
    if(slug==='corkboard')el.classList.add('th-pin');
    if(item.group.animated&&item.label==='Dark'&&item.group.items[0]!==item)el.classList.add('th-night');
    return el;
  }
  // Use the same variation artwork for the fanned pack cover and the swatches.
  function packCover(item){
    const cover=document.createElement('span');cover.className='th-pack-cover';
    const samples=[item,...item.group.items.filter(t=>t!==item).slice(0,2)];
    for(const sample of samples)cover.append(art(sample));
    return cover;
  }
  return window.createCollectionPicker({
    panel,groups,categories,favoriteKey,owns,apply,crown,requestAccess,art,packCover,
    type:'theme',name:'Theme',page:'themes',defaultId:'light',active:()=>document.body.dataset.theme,
    defaultLabel:'Default Themes',
    setupBoard(board){
      board.innerHTML='<div class="th-sample-clock"><small>Tuesday</small>9:15</div><div><span>5:00</span></div>';
      board.setAttribute('aria-hidden','true');
    },
    showPreview(board,item){
      board.classList.toggle('th-board-dark',usesDarkThemeUI(item.id));
      board.querySelector('.th-art')?.remove();board.prepend(art(item));
    }
  });
};
