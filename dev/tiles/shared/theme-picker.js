window.createThemePicker=function({panel,packs,usesDarkThemeUI,owns,entitlement,requestAccess,apply,crown}){
  panel.querySelector('.asset-shelf__scroll').hidden=true;
  const favoriteKey='teacherTilesThemeFavorites';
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
    if(slug==='basic'||slug==='bamboo')el.classList.add('board-preview-theme-'+item.id);
    else if(['wood','corkboard','cosmos','cardboard','metal'].includes(slug)){
      el.classList.add('th-material');
    }else if(!el.classList.contains('th-dots')&&slug!=='flowers'&&slug!=='programmer'){
      const preview=item.source.querySelector('.theme-card__preview');
      if(preview)el.append(preview.cloneNode(false));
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
  // A script-free document keeps the preview's body theme independent of the
  // current board. Only the display portions of the two templates are needed.
  function makeBoard(board){
    const frame=document.createElement('iframe');
    frame.tabIndex=-1;
    frame.title='Theme preview';
    frame.inert=true;
    board.append(frame);
    const doc=frame.contentDocument;
    const width=1092,height=560;
    frame.width=width;frame.height=height;
    function fit(){frame.style.transform='scale('+board.clientWidth/width+')'}
    new ResizeObserver(fit).observe(board);
    fit();
    for(const link of document.querySelectorAll('link[rel="stylesheet"][href]')){
      const path=link.getAttribute('href').split('?')[0];
      if(path==='styles.css'||path.startsWith('assets/themes/')||
        /^tiles\/shared\/(appearance|controls|skins|.*-themes)\.css$/.test(path)){
        doc.head.append(link.cloneNode(false));
      }
    }
    const canvas=doc.createElement('canvas');
    canvas.className='animated-board-backdrop';
    const workspace=doc.createElement('main');
    workspace.id='workspace';workspace.className='workspace';
    Object.assign(workspace.style,{width:'100%',height:'100%',overflow:'hidden'});
    doc.body.append(canvas,workspace);
    function sample(type,display,x,y){
      const tile=document.getElementById(type+'-template').content.firstElementChild.cloneNode(true);
      tile.replaceChildren(tile.querySelector(display));
      tile.style.left=x+'px';tile.style.top=y+'px';
      workspace.append(tile);
      return tile;
    }
    const clock=sample('clock','.clock-display',76,165);
    clock.style.setProperty('--clock-size','140px');
    clock.querySelector('.clock-main').textContent='9:15';
    clock.querySelector('.clock-period').textContent='AM';
    const timer=sample('timer','.timer-stage',646,55);
    timer.style.height='450px';
    timer.dataset.timerShape='circle';
    timer.classList.add('timer-paused');
    timer.querySelector('.timer-visual').style.setProperty('--timer-visual-size','302px');
    timer.querySelector('.timer-remaining').textContent='05:00';
    timer.querySelector('.timer-status').textContent='PAUSED';
    timer.querySelector('.shape-clip').id='sample-circle';
    timer.querySelector('.shape-foreign').setAttribute('clip-path','url(#sample-circle)');
    for(const path of timer.querySelectorAll('.timer-shape-svg path'))path.setAttribute('d',shapePaths.circle);
    timer.querySelector('.shape-fill').style.setProperty('--progress','120deg');
    return {doc,canvas,renderer:TeacherTilesThemePreview.create(canvas)};
  }

  let sampleBoard,selected,animation,revision=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stopPreview(){
    ++revision;
    cancelAnimationFrame(animation);
    selected=null;
  }
  function showPreview(board,item){
    if(selected===item)return;
    stopPreview();
    const {doc,canvas,renderer}=sampleBoard??=makeBoard(board);
    const dark=usesDarkThemeUI(item.id);
    doc.body.className=dark?'dark':'';
    if(!['light','dark'].includes(item.id))doc.body.classList.add('theme-'+item.id);
    doc.body.dataset.theme=item.id;
    doc.documentElement.style.colorScheme=dark?'dark':'light';
    const scene=renderer.sceneFor(item.id);
    canvas.hidden=true;
    selected=item;
    if(!scene)return;
    const version=revision,start=performance.now();
    let last=0;
    function draw(now){
      if(version!==revision)return;
      if(!last||now-last>=40){
        renderer.render(scene,720,369,(now-start)/1000);
        canvas.hidden=false;
        last=now;
      }
      if(!reduced.matches)animation=requestAnimationFrame(draw);
    }
    renderer.prepare(scene).then(()=>draw(performance.now())).catch(()=>{
      if(version===revision)draw(performance.now());
    });
  }
  reduced.addEventListener('change',()=>{
    if(!selected)return;
    const item=selected;
    stopPreview();
    showPreview(panel.querySelector('.th-board'),item);
  });

  return window.createCollectionPicker({
    panel,groups,favoriteKey,owns,apply,crown,requestAccess,art,packCover,
    type:'theme',name:'Theme',page:'themes',defaultId:'light',active:()=>document.body.dataset.theme,
    defaultLabel:'Default Themes',
    showPreview,stopPreview
  });
};
