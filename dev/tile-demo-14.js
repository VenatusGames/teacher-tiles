// Presentation only. Ad verification, daily limits and coin grants will be server-backed later.
(() => {
  const panel=document.querySelector('.shop-ad-rewards');
  if(!panel)return;
  const dailyLimit=5,coinsPerAd=5;
  function renderProgress(watchedToday=0){
    const count=Math.min(dailyLimit,Math.max(0,Math.floor(Number(watchedToday)||0)));
    panel.querySelector('#shop-ad-count').textContent=`${count} / ${dailyLimit} watched`;
    const progress=panel.querySelector('#shop-ad-progress');
    progress.max=dailyLimit;progress.value=count;progress.textContent=`${count} of ${dailyLimit} ads watched`;
    panel.querySelector('#shop-ad-remaining').textContent=count===dailyLimit?'Daily limit reached':`${dailyLimit-count} ads remaining`;
    panel.querySelector('#shop-ad-earned').textContent=`${count*coinsPerAd} / ${dailyLimit*coinsPerAd} coins earned`;
    panel.classList.toggle('is-complete',count===dailyLimit);
    // No ad provider is connected: rendering progress never enables rewards.
    panel.querySelector('#shop-watch-ad').disabled=true;
  }
  window.TeacherTilesAdRewards={renderProgress};
  renderProgress();
})();

;
(() => {
  const catalog = Object.freeze([
    Object.freeze({id:'snowflake',productId:'planner-skin-snowflake',name:'Snowflake Planner',description:'A crisp blue cover scattered with delicate white snowflakes.',price:250}),
    Object.freeze({id:'giftwrapped',productId:'planner-skin-giftwrapped',name:'Giftwrapped Planner',description:'Festive wrapping paper, a golden ribbon, and your planner title on a gift tag.',price:250,holiday:'christmas'}),
    Object.freeze({id:'thanksgiving',productId:'planner-skin-thanksgiving',name:'Thanksgiving Planner',description:'A cream harvest cover with a woven cornucopia, pumpkins, pears, autumn leaves, and warm bronze rings.',price:250,holiday:'thanksgiving'}),
    Object.freeze({id:'autumn',productId:'planner-skin-autumn',name:'Autumn Planner',description:'Warm autumn leaves, a cream title plaque, and antique gold rings.',price:250}),
    Object.freeze({id:'floral',productId:'planner-skin-floral',name:'Garden Bloom',description:'Pastel botanical flowers, golden rings, and a framed plaque for your planner title.',price:250}),
    Object.freeze({id:'leather',productId:'planner-skin-leather',name:'Classic Leather',description:'Warm textured leather, fine stitching, an embossed title, and a matching clasp.',price:250}),
    Object.freeze({id:'striped',productId:'planner-skin-striped',name:'Ribbon Stripes',description:'Burgundy and blush stripes, golden corners, and a mint title plaque.',price:250}),
    Object.freeze({id:'open',productId:'planner-skin-open',name:'Open Planner',description:'An open weekly spread with center rings, ruled pages, and colorful divider tabs.',price:250}),
    Object.freeze({id:'seabirds',productId:'planner-skin-seabirds',name:'Seabirds',description:'White seabirds across a soft blue cover with a golden title plate.',price:250}),
    Object.freeze({id:'space',productId:'planner-skin-space',name:'Outer Space',description:'A midnight sky with distant stars, colorful planets, and delicate orbital paths.',price:250}),
    Object.freeze({id:'notebook',productId:'planner-skin-notebook',name:'Composition Notebook',description:'A classic marbled notebook with a cloth spine and ruled title label.',price:250}),
    Object.freeze({id:'hardcover',productId:'planner-skin-hardcover',name:'Cloth Hardcover',description:'A ring-free clothbound book with a recessed spine groove and embossed lettering.',price:250})
  ]);
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 19h8a2 2 0 0 0 2-2V9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const normalize = id => catalog.some(skin=>skin.id===id)?id:'';
  const accessible = skin => !skin || cosmeticIsAccessible(skin.productId);
  const equipped = id => {const skin=catalog.find(item=>item.id===id);return skin&&accessible(skin)?skin.id:'';};
  let closeActive = null;
  function preview(id,title=id==='thanksgiving'?'Thanksgiving Planner':'My Planner',color=null) {
    const host=document.createElement('span');host.className='planner-skin-preview';host.dataset.plannerSkin=id||'';host.setAttribute('aria-hidden','true');
    host.innerHTML='<span class="planner-book-art"><span class="planner-book-loop"></span><span class="planner-book-cover"><span class="planner-book-cover-label"><b class="planner-book-embossed-title"></b><small>LESSON PLANNER</small></span><span class="planner-book-elastic"></span></span><span class="planner-book-binding">'+'<span></span>'.repeat(12)+'</span></span>';
    host.dataset.plannerColor=color?.id||'default';
    if(color){host.style.setProperty('--planner-book-color',color.value);host.style.setProperty('--planner-book-ink',color.ink);}
    host.querySelector('b').textContent=title;return host;
  }
  function mount(card,planner,{save,render,openShop,colorForSkin}) {
    card.dataset.plannerSkin=equipped(planner.skin);
    const button=document.createElement('button');button.type='button';button.className='planner-book-tool-button planner-book-skins';button.innerHTML=icon;button.title='Planner Skins';button.setAttribute('aria-label',`Change ${planner.name} skin`);button.setAttribute('aria-expanded','false');button.setAttribute('aria-haspopup','dialog');card.append(button);
    // Top-right tools share a hover zone; the skin control has its own corner.
    const controls=[...card.querySelectorAll('.planner-book-tool-button')];
    const topTools=controls.filter(control=>control.matches('.planner-book-customize,.planner-book-settings'));
    const hoverRadius=64;
    card.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch')return;
      const nearby=control=>{
        const r=control.getBoundingClientRect();
        const dx=Math.max(r.left-event.clientX,0,event.clientX-r.right);
        const dy=Math.max(r.top-event.clientY,0,event.clientY-r.bottom);
        return Math.hypot(dx,dy)<(control===button?108:hoverRadius);
      };
      const nearTop=topTools.some(nearby);
      topTools.forEach(control=>control.classList.toggle('is-near-pointer',nearTop));
      button.classList.toggle('is-near-pointer',nearby(button));
    });
    card.addEventListener('pointerleave',()=>controls.forEach(control=>control.classList.remove('is-near-pointer')));
    button.addEventListener('click',event=>{
      event.stopPropagation();if(button.getAttribute('aria-expanded')==='true'){closeActive?.();return;}closeActive?.();
      card.querySelectorAll('.planner-book-popover').forEach(el=>el.hidden=true);controls.forEach(el=>el.setAttribute('aria-expanded','false'));
      const drawer=document.createElement('section');drawer.className='tile-skins-drawer planner-skins-drawer';drawer.setAttribute('popover','manual');drawer.setAttribute('role','dialog');drawer.setAttribute('aria-label','Planner Skins');
      drawer.innerHTML='<header><strong>Planner Skins</strong><button type="button" aria-label="Close Planner Skins">×</button></header><div class="tile-skins-drawer-grid"></div>';
      document.body.append(drawer);drawer.showPopover();button.setAttribute('aria-expanded','true');
      const events=new AbortController();
      const close=(focus=false)=>{events.abort();drawer.remove();button.setAttribute('aria-expanded','false');if(closeActive===close)closeActive=null;if(focus&&button.isConnected)button.focus({preventScroll:true});};closeActive=close;
      const position=()=>{if(!card.isConnected){close();return;}const r=button.getBoundingClientRect(),d=drawer.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(innerWidth-d.width-8,r.left))+'px';drawer.style.top=Math.max(8,Math.min(innerHeight-d.height-8,r.top-d.height-8))+'px';};
      for(const skin of [null,...[...catalog].sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}))]){
        const id=skin?.id||'',locked=!accessible(skin),selected=equipped(planner.skin)===id;
        const choice=document.createElement('button');choice.type='button';choice.className='tile-skins-choice';choice.dataset.plannerSkinChoice=id;choice.classList.toggle('is-locked',locked);choice.setAttribute('aria-pressed',String(selected));
        const art=document.createElement('span');art.className='tile-skins-choice-preview';art.append(preview(id,planner.name,colorForSkin?.(id)));
        const name=document.createElement('strong');name.textContent=skin?.name||'Default';const status=document.createElement('small');status.textContent=locked?'Locked · 250 Coins':selected?'Applied':'Apply Skin';choice.append(art,name);if(skin?.holiday){const badge=document.createElement('span');badge.className='holiday-badge planner-skin-holiday-badge';badge.textContent='Holiday';badge.title=skin.holiday==='christmas'?'Christmas':'Thanksgiving';choice.append(badge)}choice.append(status);
        choice.addEventListener('click',()=>{close();if(locked){openShop(skin.productId);return;}planner.skin=id;save();render();document.querySelector(`[data-planner-id="${CSS.escape(planner.id)}"] .planner-book-skins`)?.focus({preventScroll:true});});
        drawer.querySelector('.tile-skins-drawer-grid').append(choice);if(skin)markSubscriptionAccess(choice,skin.productId);
      }
      drawer.querySelector('header button').onclick=()=>close(true);
      document.addEventListener('pointerdown',event=>{if(!drawer.contains(event.target)&&!button.contains(event.target))close();},{capture:true,signal:events.signal});
      document.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);}},{capture:true,signal:events.signal});
      window.addEventListener('resize',position,{signal:events.signal});document.addEventListener('scroll',position,{capture:true,passive:true,signal:events.signal});
      position();drawer.querySelector('header button').focus({preventScroll:true});
    });
  }
  window.TeacherTilesPlannerSkins={catalog,normalize,equipped,preview,mount,close:()=>closeActive?.()};
})();

;
/* Draw decoration along the actual rounded edge, at the same scale in every preview. */
(() => {
  const NS='http://www.w3.org/2000/svg';
  const supported=new Set(['garden','confetti','starlight','stitched','checker','notebook','terrazzo']);
  function node(tag,attrs={}){const n=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);return n;}
  function outline(w,h,r,inset){
    const x=inset,y=inset,right=w-inset,bottom=h-inset,rad=Math.max(0,r-inset);
    return `M ${x+rad} ${y} H ${right-rad} Q ${right} ${y} ${right} ${y+rad} V ${bottom-rad} Q ${right} ${bottom} ${right-rad} ${bottom} H ${x+rad} Q ${x} ${bottom} ${x} ${bottom-rad} V ${y+rad} Q ${x} ${y} ${x+rad} ${y} Z`;
  }
  // Sample the same rounded outline in memory; DOM geometry queries can force a
  // layout after every ornament is appended and make checker frames especially slow.
  function measureOutline(w,h,r,inset){
    const x=inset,y=inset,right=w-inset,bottom=h-inset,rad=Math.max(0,r-inset);
    const points=[{x:x+rad,y,length:0}];
    const add=(x,y)=>{const previous=points.at(-1);points.push({x,y,length:previous.length+Math.hypot(x-previous.x,y-previous.y)});};
    const curve=(cx,cy,x,y)=>{const start=points.at(-1);for(let i=1;i<=16;i++){const t=i/16,u=1-t;add(u*u*start.x+2*u*t*cx+t*t*x,u*u*start.y+2*u*t*cy+t*t*y);}};
    add(right-rad,y);curve(right,y,right,y+rad);
    add(right,bottom-rad);curve(right,bottom,right-rad,bottom);
    add(x+rad,bottom);curve(x,bottom,x,bottom-rad);
    add(x,y+rad);curve(x,y,x+rad,y);
    const length=points.at(-1).length;
    return {length,point(distance){
      const d=Math.max(0,Math.min(length,distance));let low=1,high=points.length-1;
      while(low<high){const middle=(low+high)>>1;if(points[middle].length<d)low=middle+1;else high=middle;}
      const a=points[low-1],b=points[low],t=(d-a.length)/(b.length-a.length||1);
      return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
    }};
  }
  // Bound the cache so resizing cannot retain unlimited artwork.
  const artworkCache=new Map();
  class FrameArt extends HTMLElement {
    connectedCallback(){
      this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(this);
    }
    disconnectedCallback(){this.observer?.disconnect();this.observer=null;}
    draw(){
      const id=this.getAttribute('frame');if(!supported.has(id))return;
      const w=this.clientWidth,h=this.clientHeight;if(!w||!h)return;
      const r=Math.min(parseFloat(getComputedStyle(this.parentElement).borderTopLeftRadius)||16,w/2,h/2);
      const key=[id,w,h,r].join(':');if(this.drawn===key)return;this.drawn=key;
      if(artworkCache.has(key)){const cached=artworkCache.get(key);artworkCache.delete(key);artworkCache.set(key,cached);this.replaceChildren(cached.cloneNode(true));return;}
      const svg=node('svg',{width:w,height:h,viewBox:`0 0 ${w} ${h}`,'aria-hidden':'true',focusable:'false'});
      const base={garden:'#d5e4d0',confetti:'#fff0d9',starlight:'#283654',stitched:'#466d98',checker:'#f1eaf9',notebook:'#fff9e9',terrazzo:'#eee1d1'}[id];
      const path=node('path',{d:outline(w,h,r,5),fill:'none',stroke:base,'stroke-width':10});svg.append(path);
      const geometry=measureOutline(w,h,r,5),length=geometry.length;
      const commit=()=>{
        artworkCache.set(key,svg.cloneNode(true));
        if(artworkCache.size>64)artworkCache.delete(artworkCache.keys().next().value);
        this.replaceChildren(svg);
      };
      const line=(inset,color,width,attrs={})=>svg.append(node('path',{d:outline(w,h,r,inset),fill:'none',stroke:color,'stroke-width':width,...attrs}));
      if(id==='checker'){
        // Both rows use the same centerline stations so squares align on every edge.
        const count=Math.max(8,Math.round(length/10)*2);
        const point=(distance,offset)=>{
          const d=(distance+length)%length,p=geometry.point(d);
          const before=geometry.point((d-.1+length)%length),after=geometry.point((d+.1)%length);
          const angle=Math.atan2(after.y-before.y,after.x-before.x);
          return `${p.x-Math.sin(angle)*offset},${p.y+Math.cos(angle)*offset}`;
        };
        for(let i=0;i<count;i++){
          const outer=i%2?0:-5,inner=outer+5,points=[];
          for(let j=0;j<=4;j++)points.push(point((i+j/4)*length/count,outer));
          for(let j=4;j>=0;j--)points.push(point((i+j/4)*length/count,inner));
          svg.append(node('polygon',{points:points.join(' '),fill:'#9584bd'}));
        }
        commit();return;
      }
      if(id==='stitched'){
        line(1,'#345779',1);line(9,'#345779',1);
        line(3,'#f9e7bb',1.2,{'stroke-dasharray':'3 3','stroke-linecap':'round'});
        line(7,'#f9e7bb',1.2,{'stroke-dasharray':'3 3','stroke-linecap':'round'});
        commit();return;
      }
      if(id==='notebook'){
        for(const y of [2.5,5.5,8.5,h-2.5,h-5.5,h-8.5])svg.append(node('path',{d:`M ${r+2} ${y} H ${w-r-2}`,stroke:'#a6c6dd','stroke-width':.65}));
        for(let y=r+5;y<h-r-2;y+=9){
          svg.append(node('path',{d:`M 1 ${y} H 9 M ${w-9} ${y} H ${w-1}`,stroke:'#a6c6dd','stroke-width':.8}));
          svg.append(node('circle',{cx:3.5,cy:y-3,r:1.2,fill:'#c6baa5'}));
        }
        svg.append(node('path',{d:`M 7.5 ${r} V ${h-r}`,stroke:'#db8793','stroke-width':1}));commit();return;
      }
      if(id==='garden')line(5,'#86a87a',.8);
      if(id==='starlight'){line(.6,'#657697',.7);line(9.4,'#657697',.7);}
      const spacing={garden:21,confetti:10,starlight:18,terrazzo:9}[id];
      const count=Math.max(4,Math.round(length/spacing));
      for(let i=0;i<count;i++){
        const distance=(i+.5)*length/count,p=geometry.point(distance),next=geometry.point(Math.min(length,distance+.5));
        const angle=Math.atan2(next.y-p.y,next.x-p.x)*180/Math.PI;
        const g=node('g',{transform:`translate(${p.x} ${p.y}) rotate(${angle})`});svg.append(g);
        if(id==='garden'){
          g.append(node('ellipse',{cx:-6,cy:-1.4,rx:3.4,ry:1.4,fill:'#568264',transform:'rotate(25 -6 -1.4)'}));
          g.append(node('ellipse',{cx:6,cy:1.5,rx:3.4,ry:1.4,fill:'#769867',transform:'rotate(25 6 1.5)'}));
          for(let petal=0;petal<5;petal++)g.append(node('ellipse',{cx:0,cy:-2,rx:1.65,ry:2,fill:i%2?'#efb2c1':'#f9d9de',transform:`rotate(${petal*72})`}));
          g.append(node('circle',{r:1.25,fill:'#c59c47'}));
        }else if(id==='starlight'){
          const points=Array.from({length:10},(_,j)=>{const a=j*Math.PI/5-Math.PI/2,rad=j%2?1.6:3.6;return `${Math.cos(a)*rad},${Math.sin(a)*rad}`;}).join(' ');
          g.append(node('polygon',{points,fill:i%3?'#f4d68e':'#d6c8ee'}));
          g.append(node('circle',{cx:8,cy:1.8,r:.75,fill:'#e8e9fc'}));
        }else if(id==='confetti'){
          const color=['#df7b95','#6aa5b4','#e0ae51','#a28ac6'][i%4];
          if(i%3===0)g.append(node('circle',{cy:-1,r:1.65,fill:color}));
          else g.append(node('rect',{x:-2.5,y:-1.2,width:5,height:2.4,rx:.6,fill:color,transform:`rotate(${i%2?35:-35})`}));
        }else{
          const colors=['#ba7f6b','#829f91','#c4aa84','#7c8c9e','#d6ad9b'];
          const shapes=['-3,-2 1,-3 3,0 0,2 -2,1','-2,-3 2,-1 1,3 -3,2','-3,-1 0,-3 3,1 1,3'];
          g.append(node('polygon',{points:shapes[i%3],fill:colors[i%5],transform:`translate(0 ${i%2?.6:-.6})`}));
          g.append(node('circle',{cx:4,cy:-2,r:.65,fill:'#9c8c7c'}));
        }
      }
      commit();
    }
  }
  customElements.define('tt-profile-frame-art',FrameArt);
})();

;
(() => {
  const catalog=Object.freeze([
  {
    "id": "ruby",
    "name": "Ruby",
    "tier": "basic",
    "color": "#cc5264",
    "description": "A clean ruby-red outline.",
    "price": 10,
    "productId": "profile-frame-ruby"
  },
  {
    "id": "coral",
    "name": "Coral",
    "tier": "basic",
    "color": "#ed8b72",
    "description": "A warm coral outline.",
    "price": 10,
    "productId": "profile-frame-coral"
  },
  {
    "id": "amber",
    "name": "Amber",
    "tier": "basic",
    "color": "#c99a3c",
    "description": "A sunny amber outline.",
    "price": 10,
    "productId": "profile-frame-amber"
  },
  {
    "id": "sage",
    "name": "Sage",
    "tier": "basic",
    "color": "#8aaf86",
    "description": "A soft sage-green outline.",
    "price": 10,
    "productId": "profile-frame-sage"
  },
  {
    "id": "emerald",
    "name": "Emerald",
    "tier": "basic",
    "color": "#369b79",
    "description": "A rich emerald outline.",
    "price": 10,
    "productId": "profile-frame-emerald"
  },
  {
    "id": "teal",
    "name": "Teal",
    "tier": "basic",
    "color": "#459eac",
    "description": "A cool teal outline.",
    "price": 10,
    "productId": "profile-frame-teal"
  },
  {
    "id": "sky",
    "name": "Sky",
    "tier": "basic",
    "color": "#76a9df",
    "description": "A soft sky-blue outline.",
    "price": 10,
    "productId": "profile-frame-sky"
  },
  {
    "id": "indigo",
    "name": "Indigo",
    "tier": "basic",
    "color": "#7879c7",
    "description": "A deep periwinkle outline.",
    "price": 10,
    "productId": "profile-frame-indigo"
  },
  {
    "id": "lavender",
    "name": "Lavender",
    "tier": "basic",
    "color": "#b092d2",
    "description": "A pastel lavender outline.",
    "price": 10,
    "productId": "profile-frame-lavender"
  },
  {
    "id": "rose",
    "name": "Rose",
    "tier": "basic",
    "color": "#d990b4",
    "description": "A soft rose-pink outline.",
    "price": 10,
    "productId": "profile-frame-rose"
  },
  {
    "id": "rainbow",
    "name": "Rainbow Ribbon",
    "tier": "decorative",
    "color": "#d990b4",
    "description": "A ribbon of soft rainbow colors.",
    "price": 25,
    "productId": "profile-frame-rainbow"
  },
  {
    "id": "candy",
    "name": "Candy Stripe",
    "tier": "decorative",
    "color": "#ed829d",
    "description": "Pink and cream candy stripes.",
    "price": 25,
    "productId": "profile-frame-candy"
  },
  {
    "id": "confetti",
    "name": "Confetti",
    "tier": "decorative",
    "color": "#719dc9",
    "description": "Tiny colorful confetti around every edge.",
    "price": 25,
    "productId": "profile-frame-confetti"
  },
  {
    "id": "garden",
    "name": "Garden Party",
    "tier": "decorative",
    "color": "#82ad88",
    "description": "Little blush blossoms and leafy greens.",
    "price": 25,
    "productId": "profile-frame-garden"
  },
  {
    "id": "starlight",
    "name": "Starlight",
    "tier": "decorative",
    "color": "#8584b5",
    "description": "Golden stars on a midnight-blue trim.",
    "price": 25,
    "productId": "profile-frame-starlight"
  },
  {
    "id": "gilded",
    "name": "Gilded",
    "tier": "decorative",
    "color": "#c8a454",
    "description": "Layered brushed-gold edges.",
    "price": 25,
    "productId": "profile-frame-gilded"
  },
  {
    "id": "stitched",
    "name": "Stitched Denim",
    "tier": "decorative",
    "color": "#6186aa",
    "description": "Blue fabric trim with a neat stitched edge.",
    "price": 25,
    "productId": "profile-frame-stitched"
  },
  {
    "id": "checker",
    "name": "Checkerboard",
    "tier": "decorative",
    "color": "#a39bc8",
    "description": "A playful lavender checkerboard.",
    "price": 25,
    "productId": "profile-frame-checker"
  },
  {
    "id": "notebook",
    "name": "Notebook",
    "tier": "decorative",
    "color": "#81acc9",
    "description": "Ruled paper trim with a red margin.",
    "price": 25,
    "productId": "profile-frame-notebook"
  },
  {
    "id": "terrazzo",
    "name": "Terrazzo",
    "tier": "decorative",
    "color": "#bc8f78",
    "description": "Warm stone flecks on a cream border.",
    "price": 25,
    "productId": "profile-frame-terrazzo"
  },
  {
    "id": "aurora",
    "name": "Aurora",
    "tier": "animated",
    "color": "#8ec4ac",
    "description": "Soft ribbons of northern lights drift around your profile.",
    "price": 40,
    "productId": "profile-frame-aurora"
  },
  {
    "id": "neon",
    "name": "Neon Pulse",
    "tier": "animated",
    "color": "#b28ddd",
    "description": "A violet glow that gently breathes.",
    "price": 40,
    "productId": "profile-frame-neon"
  },
  {
    "id": "orbit",
    "name": "Orbit",
    "tier": "animated",
    "color": "#80c4de",
    "description": "A luminous blue band travels around the edge.",
    "price": 40,
    "productId": "profile-frame-orbit"
  },
  {
    "id": "golden-hour",
    "name": "Golden Hour",
    "tier": "animated",
    "color": "#dfb35c",
    "description": "A glint of light sweeps across a golden frame.",
    "price": 40,
    "productId": "profile-frame-golden-hour"
  },
  {
    "id": "marquee",
    "name": "Marquee",
    "tier": "animated",
    "color": "#dba85c",
    "description": "A row of carnival lights twinkles around the border.",
    "price": 40,
    "productId": "profile-frame-marquee"
  }
].map(frame=>Object.freeze(frame)));
  const find=id=>catalog.find(frame=>frame.id===id);
  function decorate(host,id){
    const existing=host.querySelector(':scope > .profile-frame-outline');
    if(existing?.dataset.profileFrame===id)return;
    existing?.remove();
    const frame=find(id);if(!frame)return;
    const edge=document.createElement('span');edge.className='profile-frame-outline';edge.dataset.profileFrame=id;edge.style.setProperty('--frame-color',frame.color);edge.setAttribute('aria-hidden','true');host.append(edge);
    if(['garden','confetti','starlight','stitched','checker','notebook','terrazzo'].includes(id)){
      const art=document.createElement('tt-profile-frame-art');art.setAttribute('frame',id);edge.append(art);
    }
    if(id==='marquee'){
      // Draw bulbs along a rounded path instead of clipping a tiled pattern at the edges.
      edge.innerHTML='<svg class="profile-frame-marquee-lights" width="100%" height="100%" focusable="false"><rect x="4" y="4"/><rect x="4" y="4"/></svg>';
    }
  }
  function preview(id){
    const card=document.createElement('span');card.className='profile-frame-preview';card.setAttribute('aria-hidden','true');
    card.innerHTML='<span class="profile-frame-preview-avatar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg></span><span class="profile-frame-preview-copy"><b>TeacherTiles</b><i></i><i></i></span>';
    decorate(card,id);return card;
  }
  window.TeacherTilesProfileFrames={catalog,find,decorate,preview};
})();

;
/* Presentation cosmetic IDs and sticker ownership groups. Keep this catalog in sync with the functions copy. */
(function(root){'use strict';
const transitions=Object.freeze([{"id": "none", "name": "None", "description": "Switch slides instantly.", "price": 0}, {"id": "fade", "name": "Fade", "description": "A smooth crossfade between slides.", "price": 0}, {"id": "slide", "name": "Slide", "description": "The next slide glides into view.", "price": 0}, {"id": "push", "name": "Push", "description": "The next slide gently pushes the current slide away.", "price": 0}, {"id": "wipe", "name": "Wipe", "description": "Reveal the next slide from left to right.", "price": 0}, {"id": "zoom", "name": "Zoom", "description": "Bring the next slide forward with a soft zoom.", "price": 25, "productId": "presentation-transition-zoom"}, {"id": "flip", "name": "Flip", "description": "Turn the slide like a card.", "price": 25, "productId": "presentation-transition-flip"}, {"id": "iris", "name": "Iris", "description": "Open a circular window onto the next slide.", "price": 25, "productId": "presentation-transition-iris"}, {"id": "curtain", "name": "Curtain", "description": "Open from the center like stage curtains.", "price": 25, "productId": "presentation-transition-curtain"}, {"id": "diagonal", "name": "Diagonal Sweep", "description": "Reveal the next slide with a diagonal sweep.", "price": 25, "productId": "presentation-transition-diagonal"}, {"id": "rise", "name": "Rise", "description": "Lift the next slide into place.", "price": 25, "productId": "presentation-transition-rise"}, {"id": "spin", "name": "Spin", "description": "A playful quarter-turn into the next slide.", "price": 25, "productId": "presentation-transition-spin"}, {"id": "blur", "name": "Soft Focus", "description": "Drift through a soft blur into sharp focus.", "price": 25, "productId": "presentation-transition-blur"}, {"id": "bounce", "name": "Bounce", "description": "Slide in with a gentle bounce.", "price": 25, "productId": "presentation-transition-bounce"}, {"id": "fold", "name": "Fold", "description": "Unfold the next slide from its edge.", "price": 25, "productId": "presentation-transition-fold"}].map(Object.freeze));
// A sticker available in several packs needs any one of those packs, not all of them.
const stickerProducts={"assets/stickers/snowmen-faces/classic.webp":["sticker-snowmen-faces"],"assets/stickers/snowmen-faces/winking.webp":["sticker-snowmen-faces"],"assets/stickers/snowmen-faces/laughing.webp":["sticker-snowmen-faces"],"assets/stickers/snowmen-faces/sleepy.webp":["sticker-snowmen-faces"],"assets/stickers/snowmen-faces/surprised.webp":["sticker-snowmen-faces"],"assets/stickers/snowmen-faces/top-hat.webp":["sticker-snowmen-faces"],"assets/stickers/christmas-lights/red.webp":["sticker-christmas-lights"],"assets/stickers/christmas-lights/gold.webp":["sticker-christmas-lights"],"assets/stickers/christmas-lights/green.webp":["sticker-christmas-lights"],"assets/stickers/christmas-lights/blue.webp":["sticker-christmas-lights"],"assets/stickers/christmas-lights/purple.webp":["sticker-christmas-lights"],"assets/stickers/christmas-lights/pink.webp":["sticker-christmas-lights"],"assets/stickers/presents/red-square.webp":["sticker-presents"],"assets/stickers/presents/blue-tall.webp":["sticker-presents"],"assets/stickers/presents/green-wide.webp":["sticker-presents"],"assets/stickers/presents/lavender-small.webp":["sticker-presents"],"assets/stickers/presents/cream-tall.webp":["sticker-presents"],"assets/stickers/presents/pink-wide.webp":["sticker-presents"],"😀":["sticker-emoji"],"😂":["sticker-emoji"],"😍":["sticker-emoji"],"😎":["sticker-emoji"],"👍":["sticker-emoji"],"❤️":["sticker-colored-hearts","sticker-emoji"],"🎉":["sticker-emoji"],"⭐":["sticker-emoji"],"🌸":["sticker-nature-emojis"],"🌻":["sticker-nature-emojis"],"🌈":["sticker-nature-emojis"],"☀️":["sticker-nature-emojis","sticker-weather-emojis"],"🌙":["sticker-nature-emojis"],"☁️":["sticker-nature-emojis","sticker-weather-emojis"],"🌿":["sticker-nature-emojis"],"🍂":["sticker-nature-emojis"],"🌤️":["sticker-weather-emojis"],"⛅":["sticker-weather-emojis"],"🌥️":["sticker-weather-emojis"],"🌦️":["sticker-weather-emojis"],"🌧️":["sticker-weather-emojis"],"⛈️":["sticker-weather-emojis"],"🌩️":["sticker-weather-emojis"],"🌨️":["sticker-weather-emojis"],"❄️":["sticker-weather-emojis"],"🌫️":["sticker-weather-emojis"],"💨":["sticker-weather-emojis"],"🌪️":["sticker-weather-emojis"],"🐶":["sticker-animal-emojis"],"🐱":["sticker-animal-emojis"],"🐼":["sticker-animal-emojis"],"🦊":["sticker-animal-emojis"],"🐸":["sticker-animal-emojis"],"🐵":["sticker-animal-emojis"],"🦋":["sticker-animal-emojis"],"🐝":["sticker-animal-emojis"],"🥳":["sticker-more-faces"],"🤩":["sticker-more-faces"],"🤔":["sticker-more-faces"],"😭":["sticker-more-faces"],"😡":["sticker-more-faces"],"😴":["sticker-more-faces"],"🤓":["sticker-more-faces"],"🤪":["sticker-more-faces"],"😄":["sticker-faces-happy"],"😁":["sticker-faces-happy"],"😊":["sticker-faces-happy"],"🙂":["sticker-faces-happy"],"😇":["sticker-faces-happy"],"😌":["sticker-faces-happy"],"☺️":["sticker-faces-happy"],"🥰":["sticker-faces-happy"],"😛":["sticker-faces-silly"],"😜":["sticker-faces-silly"],"😝":["sticker-faces-silly"],"🤭":["sticker-faces-silly"],"🤫":["sticker-faces-silly"],"🤗":["sticker-faces-silly"],"🫠":["sticker-faces-silly"],"🙃":["sticker-faces-silly"],"😟":["sticker-faces-worried"],"😕":["sticker-faces-worried"],"🙁":["sticker-faces-worried"],"☹️":["sticker-faces-worried"],"😣":["sticker-faces-worried"],"😖":["sticker-faces-worried"],"😫":["sticker-faces-worried"],"😩":["sticker-faces-worried"],"😮":["sticker-faces-big-reactions"],"😯":["sticker-faces-big-reactions"],"😲":["sticker-faces-big-reactions"],"😳":["sticker-faces-big-reactions"],"🥺":["sticker-faces-big-reactions"],"😱":["sticker-faces-big-reactions"],"🤯":["sticker-faces-big-reactions"],"🥶":["sticker-faces-big-reactions"],"❗":["sticker-symbols"],"❓":["sticker-symbols"],"✅":["sticker-symbols"],"❌":["sticker-symbols"],"💯":["sticker-symbols"],"⚠️":["sticker-symbols"],"➕":["sticker-symbols"],"➖":["sticker-symbols"],"🍎":["sticker-food"],"🍕":["sticker-food"],"🍔":["sticker-food"],"🍟":["sticker-food"],"🍓":["sticker-food"],"🍩":["sticker-food"],"🍪":["sticker-food"],"🧁":["sticker-food"],"assets/stickers/jack-o-lanterns/pumpkin-01.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-02.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-03.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-04.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-05.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-06.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-07.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-08.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-09.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-10.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-11.webp":["sticker-jack-o-lanterns"],"assets/stickers/jack-o-lanterns/pumpkin-12.webp":["sticker-jack-o-lanterns"],"🍏":["sticker-food-fruit"],"🍐":["sticker-food-fruit"],"🍊":["sticker-food-fruit"],"🍋":["sticker-food-fruit"],"🍌":["sticker-food-fruit"],"🍉":["sticker-food-fruit"],"🍇":["sticker-food-fruit"],"🫐":["sticker-food-fruit"],"🥕":["sticker-food-vegetables"],"🌽":["sticker-food-vegetables"],"🥦":["sticker-food-vegetables"],"🥒":["sticker-food-vegetables"],"🫑":["sticker-food-vegetables"],"🍅":["sticker-food-vegetables"],"🍆":["sticker-food-vegetables"],"🥔":["sticker-food-vegetables"],"🌭":["sticker-food-meals"],"🌮":["sticker-food-meals"],"🌯":["sticker-food-meals"],"🥪":["sticker-food-meals"],"🍝":["sticker-food-meals"],"🍜":["sticker-food-meals"],"🍣":["sticker-food-meals"],"🍱":["sticker-food-meals"],"🍦":["sticker-food-sweet-treats"],"🍧":["sticker-food-sweet-treats"],"🍨":["sticker-food-sweet-treats"],"🍰":["sticker-food-sweet-treats"],"🎂":["sticker-food-sweet-treats"],"🍫":["sticker-food-sweet-treats"],"🍬":["sticker-food-sweet-treats"],"🍭":["sticker-food-sweet-treats"],"1":["sticker-numbers-1-25"],"2":["sticker-numbers-1-25"],"3":["sticker-numbers-1-25"],"4":["sticker-numbers-1-25"],"5":["sticker-numbers-1-25"],"6":["sticker-numbers-1-25"],"7":["sticker-numbers-1-25"],"8":["sticker-numbers-1-25"],"9":["sticker-numbers-1-25"],"10":["sticker-numbers-1-25"],"11":["sticker-numbers-1-25"],"12":["sticker-numbers-1-25"],"13":["sticker-numbers-1-25"],"14":["sticker-numbers-1-25"],"15":["sticker-numbers-1-25"],"16":["sticker-numbers-1-25"],"17":["sticker-numbers-1-25"],"18":["sticker-numbers-1-25"],"19":["sticker-numbers-1-25"],"20":["sticker-numbers-1-25"],"21":["sticker-numbers-1-25"],"22":["sticker-numbers-1-25"],"23":["sticker-numbers-1-25"],"24":["sticker-numbers-1-25"],"25":["sticker-numbers-1-25"],"a":["sticker-letters-lowercase"],"b":["sticker-letters-lowercase"],"c":["sticker-letters-lowercase"],"d":["sticker-letters-lowercase"],"e":["sticker-letters-lowercase"],"f":["sticker-letters-lowercase"],"g":["sticker-letters-lowercase"],"h":["sticker-letters-lowercase"],"i":["sticker-letters-lowercase"],"j":["sticker-letters-lowercase"],"k":["sticker-letters-lowercase"],"l":["sticker-letters-lowercase"],"m":["sticker-letters-lowercase"],"n":["sticker-letters-lowercase"],"o":["sticker-letters-lowercase"],"p":["sticker-letters-lowercase"],"q":["sticker-letters-lowercase"],"r":["sticker-letters-lowercase"],"s":["sticker-letters-lowercase"],"t":["sticker-letters-lowercase"],"u":["sticker-letters-lowercase"],"v":["sticker-letters-lowercase"],"w":["sticker-letters-lowercase"],"x":["sticker-letters-lowercase"],"y":["sticker-letters-lowercase"],"z":["sticker-letters-lowercase"],"A":["sticker-letters-uppercase"],"B":["sticker-letters-uppercase"],"C":["sticker-letters-uppercase"],"D":["sticker-letters-uppercase"],"E":["sticker-letters-uppercase"],"F":["sticker-letters-uppercase"],"G":["sticker-letters-uppercase"],"H":["sticker-letters-uppercase"],"I":["sticker-letters-uppercase"],"J":["sticker-letters-uppercase"],"K":["sticker-letters-uppercase"],"L":["sticker-letters-uppercase"],"M":["sticker-letters-uppercase"],"N":["sticker-letters-uppercase"],"O":["sticker-letters-uppercase"],"P":["sticker-letters-uppercase"],"Q":["sticker-letters-uppercase"],"R":["sticker-letters-uppercase"],"S":["sticker-letters-uppercase"],"T":["sticker-letters-uppercase"],"U":["sticker-letters-uppercase"],"V":["sticker-letters-uppercase"],"W":["sticker-letters-uppercase"],"X":["sticker-letters-uppercase"],"Y":["sticker-letters-uppercase"],"Z":["sticker-letters-uppercase"],"assets/stickers/quiet-critters/jump-lavender.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/jump-blue.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/sleep-mint.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/sway-rose.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/blink-amber.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/dance-moss.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/dance-sky.png":["sticker-quiet-critters"],"assets/stickers/quiet-critters/sway-lavender.png":["sticker-quiet-critters"],"🧡":["sticker-colored-hearts"],"💛":["sticker-colored-hearts"],"💚":["sticker-colored-hearts"],"💙":["sticker-colored-hearts"],"💜":["sticker-colored-hearts"],"🤎":["sticker-colored-hearts"],"🖤":["sticker-colored-hearts"],"🤍":["sticker-colored-hearts"],"🩷":["sticker-colored-hearts"],"🩵":["sticker-colored-hearts"],"🩶":["sticker-colored-hearts"],"💖":["sticker-decorative-hearts"],"💗":["sticker-decorative-hearts"],"💓":["sticker-decorative-hearts"],"💕":["sticker-decorative-hearts"],"💞":["sticker-decorative-hearts"],"💝":["sticker-decorative-hearts"],"💘":["sticker-decorative-hearts"],"💟":["sticker-decorative-hearts"],"❤️‍🔥":["sticker-decorative-hearts"],"❤️‍🩹":["sticker-decorative-hearts"],"https://flagcdn.io/flags/4x3/ad.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ae.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/af.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ag.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ai.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/al.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/am.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ao.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/aq.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ar.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/as.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/at.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/au.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/aw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ax.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/az.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ba.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bb.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bd.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/be.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bi.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bj.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bo.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bq.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/br.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bs.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/by.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/bz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ca.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cd.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ch.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ci.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ck.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/co.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cx.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cy.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/cz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/de.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/dj.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/dk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/dm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/do.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/dz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ec.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ee.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/eg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/eh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/er.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/es.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/et.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/eu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fi.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fj.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fo.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/fr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ga.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gb.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gd.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ge.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gi.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gp.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gq.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gs.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/gy.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/hk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/hm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/hn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/hr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ht.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/hu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/id.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ie.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/il.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/im.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/in.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/io.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/iq.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ir.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/is.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/it.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/je.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/jm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/jo.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/jp.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ke.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ki.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/km.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kp.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ky.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/kz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/la.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lb.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/li.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ls.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/lv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ly.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ma.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/md.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/me.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ml.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mo.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mp.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mq.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ms.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mx.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/my.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/mz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/na.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ne.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ng.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ni.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/no.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/np.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/nz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/om.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pa.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pe.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ph.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ps.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/pw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/py.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/qa.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/re.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ro.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/rs.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ru.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/rw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sa.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sb.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sd.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/se.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sh.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/si.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sj.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/so.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ss.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/st.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sx.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sy.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/sz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/td.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/th.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tj.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tl.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/to.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tr.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tv.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tw.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/tz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ua.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ug.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/um.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/un.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/us.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/uy.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/uz.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/va.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/vc.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ve.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/vg.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/vi.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/vn.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/vu.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/wf.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ws.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/xk.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/ye.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/yt.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/za.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/zm.svg":["sticker-country-flags"],"https://flagcdn.io/flags/4x3/zw.svg":["sticker-country-flags"],"assets/stickers/thankful-turkeys/classic.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/golden.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/winking.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/happy.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/cozy.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/blushing.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/harvest.svg":["sticker-thankful-turkeys"],"assets/stickers/thankful-turkeys/sleepy.svg":["sticker-thankful-turkeys"],"assets/stickers/thanksgiving-pies/pumpkin.svg":["sticker-thanksgiving-pies"],"assets/stickers/thanksgiving-pies/apple.svg":["sticker-thanksgiving-pies"],"assets/stickers/thanksgiving-pies/cherry.svg":["sticker-thanksgiving-pies"],"assets/stickers/thanksgiving-pies/blueberry.svg":["sticker-thanksgiving-pies"],"assets/stickers/thanksgiving-pies/pecan.svg":["sticker-thanksgiving-pies"],"assets/stickers/thanksgiving-pies/lemon.svg":["sticker-thanksgiving-pies"]};
function requirements(doc){
 const groups=[];
 if(doc?.theme&&!['none','white','gray','black'].includes(doc.theme))groups.push(['presentation-theme-'+doc.theme]);
 for(const slide of doc?.slides||[]){const transition=transitions.find(t=>t.id===slide.transition?.id);if(transition?.productId)groups.push([transition.productId]);
  for(const e of slide.elements||[])if(e.type==='sticker'){const products=stickerProducts[String(e.src||e.emoji||'').split('?')[0]];if(products?.length)groups.push(products);}
 }
 return [...new Map(groups.map(g=>[g.join('|'),g])).values()];
}
function missing(groups,owned=[],subscriber=false){const set=new Set(owned);return subscriber?[]:(groups||[]).filter(group=>!group.some(id=>set.has(id)));}
const api=Object.freeze({transitions,requirements,missing});
if(typeof module==='object'&&module.exports)module.exports=api;else root.TeacherTilesPresentationCatalog=api;
})(typeof window==='object'?window:globalThis);

;
/* One animation renderer for editor playback, board players, and shop previews. */
(()=>{'use strict';
const definitions=window.TeacherTilesPresentationCatalog.transitions,active=new WeakMap();
const get=id=>definitions.find(t=>t.id===id)||definitions[0];
// A slide's transition plays as it leaves; reverse navigation reverses the same boundary.
function between(slides,from,to,direction){return slides[direction<0?to:from]?.transition;}
function cancel(host){active.get(host)?.();}
function animate(host,transition,draw,direction=1){
 cancel(host);const t=get(transition?.id);
 if(!host.isConnected||!host.getClientRects().length||t.id==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches){draw();return;}
 const parent=host.parentElement,old=host.cloneNode(true);old.removeAttribute('id');old.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));old.setAttribute('aria-hidden','true');old.inert=true;
 Object.assign(old.style,{position:'absolute',left:host.offsetLeft+'px',top:host.offsetTop+'px',width:host.offsetWidth+'px',height:host.offsetHeight+'px',margin:'0',pointerEvents:'none',zIndex:'2',transform:'none'});
 old.classList.add('pres-transition-outgoing');
 host.querySelectorAll('canvas').forEach((source,i)=>{const target=old.querySelectorAll('canvas')[i];target?.getContext('2d')?.drawImage(source,0,0);});
 draw();parent.append(old);
 const d=direction<0?-1:1,origin=host.style.transformOrigin,frames={
  fade:[{opacity:0},{opacity:1}],slide:[{transform:`translateX(${d*100}%)`},{transform:'none'}],push:[{transform:`translateX(${d*100}%)`},{transform:'none'}],
  wipe:[{clipPath:`inset(0 ${d>0?'100% 0 0':'0 0 100%'})`},{clipPath:'inset(0 0 0 0)'}],
  zoom:[{transform:'scale(.65)',opacity:0},{transform:'none',opacity:1}],flip:[{transform:`perspective(1200px) rotateY(${d*90}deg)`,opacity:0},{transform:'perspective(1200px) rotateY(0deg)',opacity:1}],
  iris:[{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)'}],curtain:[{clipPath:'inset(0 50% 0 50%)'},{clipPath:'inset(0 0 0 0)'}],
  diagonal:[{clipPath:'polygon(0 0,0 0,0 0)'},{clipPath:'polygon(0 0,200% 0,0 200%)'}],
  rise:[{transform:'translateY(100%)',opacity:.5},{transform:'none',opacity:1}],spin:[{transform:`scale(.3) rotate(${d*-90}deg)`,opacity:0},{transform:'none',opacity:1}],
  blur:[{filter:'blur(16px)',opacity:0},{filter:'blur(0px)',opacity:1}],bounce:[{transform:`translateX(${d*100}%)`,offset:0},{transform:`translateX(${d*-4}%)`,offset:.72},{transform:`translateX(${d*1.5}%)`,offset:.88},{transform:'none',offset:1}],
  fold:[{transform:'perspective(1200px) rotateY(-90deg)',opacity:.3},{transform:'perspective(1200px) rotateY(0deg)',opacity:1}]
 };
 // The outgoing slide stays below the incoming slide; both are clipped by the viewport.
 old.style.zIndex='0';const z=host.style.zIndex;host.style.zIndex='1';if(t.id==='fold')host.style.transformOrigin='left center';
 const options={duration:Math.max(250,Math.min(2000,Number(transition.duration)||650)),easing:'cubic-bezier(.22,.7,.2,1)',fill:'both'};
 const outgoing=old.animate(t.id==='push'?[{transform:'none'},{transform:`translateX(${-d*100}%)`}]:[{opacity:1},{opacity:t.id==='fade'||t.id==='blur'?0:1}],options);
 const incoming=host.animate(frames[t.id],options);
 // Cancellation and hidden/replaced previews must release their snapshots too.
 let deadline;const cleanup=()=>{if(active.get(host)!==cleanup)return;active.delete(host);clearTimeout(deadline);outgoing.cancel();incoming.cancel();old.remove();host.style.zIndex=z;host.style.transformOrigin=origin;};active.set(host,cleanup);
 incoming.finished.then(cleanup,cleanup);outgoing.finished.catch(cleanup);deadline=setTimeout(cleanup,options.duration+120);
}
function preview(id){
 const box=document.createElement('div');box.className='pres-transition-preview';box.dataset.transitionPreview=id;box.setAttribute('aria-hidden','true');
 const stage=document.createElement('div');stage.className='pres-transition-preview-slide';box.append(stage);let alternate=false;
 const draw=()=>{stage.innerHTML='<span class="pres-transition-preview-dot"></span><b aria-hidden="true">Aa</b><i></i><i></i>';stage.style.background=alternate?'#eee5fb':'#e1eefb';stage.style.color=alternate?'#8865bd':'#5485b6';};draw();
 box.play=()=>{alternate=!alternate;animate(stage,{id,duration:850},draw);};return box;
}
window.TeacherTilesPresentationTransitions=Object.freeze({all:definitions,catalog:definitions.filter(t=>t.productId),get,between,animate,cancel,preview});
})();

;
/* Shared slide artwork: editor, shop previews and exports use the same SVG. */
(()=>{'use strict';
 const pastel=(id,name,base,accent,soft)=>({id,name,background:base,accent,soft,price:25,description:`Soft ${name.slice(7).toLowerCase()} curves and a clean, open canvas. Includes eight editable slide layouts.`});
 const catalog=Object.freeze([
  pastel('pastel-red','Pastel Red','#fff2ef','#d9817d','#f8d6d1'),
  pastel('pastel-blue','Pastel Blue','#eff6ff','#7c9fcd','#d5e5f7'),
  pastel('pastel-yellow','Pastel Yellow','#fffbeb','#d6b561','#f5e9b6'),
  pastel('pastel-green','Pastel Green','#f0f8ef','#82a989','#d7e9d5'),
  pastel('pastel-pink','Pastel Pink','#fff1f7','#cf90ad','#f4d6e5'),
  pastel('pastel-purple','Pastel Purple','#f6f1ff','#a28ac6','#e4d8f5'),
  {id:'construction-site',name:'Construction Site',background:'#fff8e8',accent:'#d7a745',soft:'#f3e4bc',price:30,description:'A tower crane, worksite details and striped borders. Includes eight editable slide layouts.'},
  {id:'notebook-paper',name:'Notebook Paper',background:'#fffef9',accent:'#83a6c7',soft:'#e7eff6',price:30,description:'Blue ruled paper, a red margin and punched holes. Includes eight editable slide layouts.'},
  {id:'cardboard',name:'Cardboard',background:'#dfc19b',accent:'#ab8058',soft:'#eddbc3',price:30,description:'Warm kraft paper with fine fibers, corrugated edges and tape details. Includes eight editable slide layouts.'}
 ].map(t=>Object.freeze({...t,productId:'presentation-theme-'+t.id})));
 const all=Object.freeze([{id:'none',name:'None',background:'#ffffff'},{id:'white',name:'White',background:'#ffffff',accent:'#829cc0',soft:'#e7eef7'},{id:'gray',name:'Gray',background:'#e9edf2',accent:'#657c96',soft:'#d5dfe9'},{id:'black',name:'Black',background:'#1c2330',accent:'#b9a8e8',soft:'#34394f'},...catalog]);
 const get=id=>all.find(t=>t.id===id)||all[0],urls=new Map(),images=new Map();

 const layoutIds=Object.freeze(['title','content','columns','section','image','quote','steps','discussion']);
 const layoutId=value=>layoutIds.includes(value)?value:'';
 // Artwork stays behind the editable objects; no bitmap assets or extra reads per slide.
 function variation(t,layout){
  const i=layoutIds.indexOf(layout),a=t.accent,s=t.soft;
  const path=(d,fill=s,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
  const rect=(x,y,w,h,fill=s,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const circle=(x,y,r,fill=s,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const line=(d,color=a,extra='')=>path(d,'none',`stroke="${color}" ${extra.includes('stroke-width=')?'':'stroke-width="2"'} ${extra}`);
  if(t.id.startsWith('pastel-')||['white','gray','black'].includes(t.id)){
   const arrangements=[
    path('M780 0H960V540H880C830 455 940 395 865 305S735 147 780 0Z')+circle(884,92,42,a,'opacity=".22"')+path('M0 480Q155 430 345 540H0Z'),
    path('M0 0H960V25Q735 63 480 26T0 42Z')+line('M65 504H895',''+a,'opacity=".35"')+circle(913,489,12),
    path('M0 0H210Q130 42 0 93Z')+path('M960 540H750Q830 498 960 447Z')+line('M472 165V465',a,'opacity=".18" stroke-dasharray="5 9"'),
    rect(0,0,960,540,s)+circle(927,490,255,t.background)+circle(927,490,212,'none',`stroke="${a}" stroke-width="2" opacity=".3"`)+rect(0,0,17,540,a),
    path('M625 0H960V540H728C650 450 705 330 650 215S598 60 625 0Z')+line('M625 38Q602 165 650 215',a,'opacity=".4"')+circle(905,488,16,a,'opacity=".25"'),
    circle(4,40,180)+circle(4,40,143,t.background)+line('M0 160Q95 167 135 73',a,'opacity=".3"')+path('M700 540Q828 435 960 440V540Z'),
    [0,1,2].map(n=>path(`M${n*320} 540V507Q${n*320+160} 465 ${n*320+320} 507V540Z`)+circle(n*320+160,510,5,a,'opacity=".5"')).join('')+line('M65 26H245',a,'opacity=".3"'),
    path('M0 0H960V64Q720 2 480 40T0 64Z')+path('M0 540V475Q240 540 480 505T960 475V540Z')+circle(911,105,22,'none',`stroke="${a}" stroke-width="2" opacity=".3"`)
   ];return arrangements[i];
  }
  if(t.id==='construction-site'){
   const stripe=(d)=>`<defs><pattern id="hazard" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="32" height="32" fill="#ebc367"/><rect width="16" height="32" fill="#46505b"/></pattern></defs>`+path(d,'url(#hazard)');
   const crane=(x,y,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="#b58e46" stroke-width="3" opacity=".65"><path d="M100 0v190M120 0v190M100 0l20 30-20 30 20 30-20 30 20 30-20 30M0 20h180v20H0ZM0 40l40-20 40 20 40-20 40 20M110 0l-55 20M110 0l55 20M25 40v64q0 10 10 10t10-10M90 190h40"/></g>`;
   const skyline=`<g fill="${s}" stroke="${a}" stroke-opacity=".35">${[0,1,2,3,4,5].map(n=>rect(n*175,500-(n%3)*12,130,40+(n%3)*12)).join('')}</g>`;
   const cone=(x,y)=>`<g transform="translate(${x} ${y})">${path('M0 34 13 0 26 34Z','#e3ad52')}${path('M6 18H20L23 26H3Z','#fff7df')}${rect(-4,34,34,5,'#62635a')}</g>`;
   return [
    crane(770,22,.95)+stripe('M0 524H960V540H0Z')+cone(900,474),
    stripe('M0 0H960V10H0Z')+line('M65 505H895',a,'stroke-dasharray="12 8"')+cone(910,461),
    rect(0,0,960,20,s)+stripe('M0 0H12V540H0Z')+line('M474 168V470',a,'stroke-dasharray="5 9" opacity=".3"')+cone(910,480),
    rect(0,0,960,540,s)+crane(750,265,1.25)+stripe('M0 0H960V16H0Z')+line('M20 515H730',a),
    rect(620,0,340,540,'#f4e7c8')+crane(800,16,.7)+stripe('M0 530H600V540H0Z'),
    skyline+stripe('M0 0H12V540H0Z')+line('M850 30h64v64M30 420v64h64',a),
    stripe('M0 526H960V540H0Z')+[135,425,715].map(x=>cone(x,474)).join('')+line('M70 28H890',a,'stroke-dasharray="8 8" opacity=".3"'),
    skyline+crane(800,16,.6)+stripe('M0 0H960V10H0Z')
   ][i];
  }
  if(t.id==='notebook-paper'){
   const rules=(x,y,w,h,step=32)=>`<g stroke="#9bbbd4" opacity=".4">${Array.from({length:Math.floor(h/step)},(_,n)=>line(`M${x} ${y+(n+1)*step}h${w}`,'#9bbbd4','stroke-width="1"')).join('')}</g>`;
   const holes=(x,ys)=>ys.map(y=>circle(x,y,6,'#edeee8',`stroke="#d8dcd5" stroke-width="1"`)).join('');
   const tab=(x,w,color)=>rect(x,0,w,14,color,'rx="3"');
   return [
    rules(0,350,960,190)+line('M46 0V540','#d99898')+holes(20,[70,270,470])+tab(740,95,'#efcfbe')+tab(841,95,'#c9dce8'),
    rules(0,0,960,540)+line('M46 0V540','#d99898')+holes(20,[70,270,470]),
    rules(60,135,385,370)+rules(500,135,385,370)+line('M472 145V505','#d99898')+tab(65,125,'#c9dce8')+tab(500,125,'#e5d7ee'),
    rect(0,0,960,540,'#e7eef3')+path('M34 10 940 28 928 525 20 507Z','#fffef9')+rules(56,350,820,150)+line('M57 30 43 490','#d99898')+tab(740,125,'#efcfbe'),
    rules(635,110,280,385)+line('M620 32V510','#d99898')+holes(20,[70,270,470])+path('M900 0h60v60Z','#e3e9df'),
    rules(40,30,880,460,48)+line('M40 38H920','#d99898')+path('M900 540h60v-60Z','#e3e9df')+tab(758,140,'#eed9ba'),
    [65,355,645].map((x,n)=>rect(x,140,250,365,'#fffdf5',`stroke="#dee3df"`)+rules(x+10,145,230,345)+rect(x+75,130,100,19,['#d8e8d1','#f0d8ba','#e4d8ed'][n])).join(''),
    `<g fill="#a5bdd0" opacity=".35">${Array.from({length:240},(_,n)=>circle(20+(n%30)*32,20+Math.floor(n/30)*72,1.5,'#a5bdd0')).join('')}</g>`+path('M0 0H960V32H0Z','#e2eaf1')+line('M0 505H960','#d99898')+holes(20,[100,270,440])
   ][i];
  }
  if(t.id==='cardboard'){
   const fibers=`<g stroke="#95704d" opacity=".18">${Array.from({length:200},(_,n)=>line(`m${(n*173+29)%960} ${(n*97+13)%540} ${3+n%7} ${n%3-1}`,'#95704d','stroke-width=".8"')).join('')}</g>`;
   const tape=(x,y,w,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle})">${path(`M0 0H${w}l-5 8 5 9-5 10H0l5-10-5-9Z`,'#f7e7c8','opacity=".8"')}</g>`;
   const stitch=(x,y,w,h)=>rect(x,y,w,h,'none',`rx="8" stroke="#b58d64" stroke-dasharray="5 6"`);
   const torn=(x,y,w,h)=>path(`M${x} ${y}l${w*.23} 4 ${w*.25}-6 ${w*.27} 5 ${w*.25}-3v${h}l-${w*.22}-4-${w*.26} 6-${w*.28}-5-${w*.24} 3Z`,'#eddbc3');
   return fibers+[
    stitch(22,22,916,496)+tape(775,12,145,8)+tape(16,481,135,-10),
    stitch(24,24,912,492)+rect(0,0,12,540,'#b78e60')+tape(780,12,140,0),
    torn(48,145,406,355)+torn(486,145,406,355)+tape(175,130,145,-4)+tape(620,130,145,4),
    path('M0 0H960V540H0Z','#d2ad80')+path('M710 0H960V540H830L770 280Z','#eddbc3')+line('M710 0 770 280 830 540','#ad835c','stroke-dasharray="5 7"')+tape(20,20,125,0),
    torn(48,130,567,345)+tape(50,117,125,-8)+tape(485,450,125,8)+stitch(632,145,270,325),
    torn(85,80,790,380)+tape(380,63,170,-3)+line('M115 440H845','#b58d64','stroke-dasharray="4 7"'),
    [65,355,645].map((x,n)=>torn(x,156,250,320)+tape(x+60,143,130,n===1?4:-4)).join('')+stitch(18,18,924,504),
    torn(55,145,850,300)+stitch(70,160,820,270)+tape(45,122,130,-7)+tape(795,428,125,7)
   ][i];
  }
  return '';
 }

 function artwork(id,layout){
  const t=get(id);let art='';
  if(id.startsWith('pastel-'))art=`<path d="M680 0H960V185C862 186 883 77 790 80S695 45 680 0Z" fill="${t.soft}"/><path d="M756 0C824 87 885 15 960 102" fill="none" stroke="${t.accent}" stroke-opacity=".35" stroke-width="2"/><path d="M0 427C84 410 113 505 210 490S343 518 380 540H0Z" fill="${t.soft}"/><circle cx="885" cy="58" r="13" fill="${t.accent}" opacity=".6"/><g fill="${t.accent}" opacity=".4"><circle cx="868" cy="495" r="3"/><circle cx="887" cy="495" r="3"/><circle cx="906" cy="495" r="3"/></g>`;
  if(id==='construction-site')art=`<defs><pattern id="stripes" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="36" height="36" fill="#e9bd5d"/><rect width="18" height="36" fill="#46505b"/></pattern></defs><path d="M0 523H960V540H0Z" fill="url(#stripes)"/><g stroke="#ba934c" stroke-width="3" fill="none" opacity=".7"><path d="M876 25V171M896 25V171M876 27l20 24-20 24 20 24-20 24 20 24M786 28H941V44H786ZM786 44l33-16 34 16 33-16 32 16M886 12l-40 16M886 12l32 16M805 45v44"/><path d="M799 89v8a6 6 0 0 0 12 0"/><path d="M867 171h38"/></g><g fill="#dcb66e" opacity=".45"><path d="M12 503h34v-25H12Zm40 0h34v-25H52Zm-20-32h34v-25H32Z"/><path d="m916 505 12-34 12 34Z"/></g>`;
  if(id==='notebook-paper')art=`<defs><pattern id="rules" width="960" height="32" patternUnits="userSpaceOnUse"><path d="M0 31.5H960" stroke="#adc8df" stroke-opacity=".55"/></pattern></defs><rect width="960" height="540" fill="url(#rules)"/><path d="M46 0V540" stroke="#da9898" stroke-width="2"/>${[70,270,470].map(y=>`<circle cx="20" cy="${y+2}" r="8" fill="#e3e4de"/><circle cx="20" cy="${y}" r="7" fill="#f6f6f1" stroke="#d6d8d1"/>`).join('')}<path d="M910 0h50v50Z" fill="#e7e8de"/>`;
  if(id==='cardboard'){
   const fibers=Array.from({length:230},(_,i)=>{const x=(i*173+29)%960,y=(i*97+13)%540;return `<path d="m${x} ${y} ${3+i%7} ${i%3-1}"/>`;}).join('');
   art=`<defs><pattern id="flutes" width="8" height="12" patternUnits="userSpaceOnUse"><path d="M0 12Q4-8 8 12" fill="none" stroke="#a67f55" stroke-width="1.5"/></pattern></defs><g stroke="#a5815c" stroke-width=".8" opacity=".2">${fibers}</g><path d="M0 0H960V12H0ZM0 528H960V540H0Z" fill="url(#flutes)"/><path d="M13 21H947V519H13Z" fill="none" stroke="#b68e66" stroke-opacity=".4" stroke-dasharray="4 5"/><path d="m803 18 113 0-5 11 7 9-5 10-111 0 5-10-7-8Z" fill="#f7e7c8" opacity=".65"/>`;
  }
  if(layoutId(layout))art=variation(t,layout);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><rect width="960" height="540" fill="${t.background}"/>${art}</svg>`;
 }
 function url(id,layout){const chosen=layoutId(layout),key=id+'/'+chosen;if(!catalog.some(t=>t.id===id)&&!(chosen&&['white','gray','black'].includes(id)))return '';if(!urls.has(key))urls.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artwork(id,chosen)));return urls.get(key);}
 async function draw(ctx,id,layout){const src=url(id,layout);if(!src)return;const key=id+'/'+layoutId(layout);if(!images.has(key)){const image=new Image();image.src=src;images.set(key,image.decode().then(()=>image).catch(error=>{images.delete(key);throw error;}));}ctx.drawImage(await images.get(key),0,0,960,540);}
 function preview(id){const t=get(id),host=document.createElement('span');host.className='presentation-theme-preview';host.style.backgroundColor=t.background;host.style.backgroundImage=`url("${url(id)}")`;host.style.setProperty('--presentation-preview-accent',t.accent);const title=document.createElement('strong');title.textContent=t.name;const lines=document.createElement('span');lines.className='presentation-theme-preview-lines';host.append(title,lines);return host;}
 window.TeacherTilesPresentationThemes={catalog,all,get,url,draw,preview,layoutIds};
})();

;
/* Coin-only cosmetics; keep prices and IDs aligned with functions/catalog.js. */
(function(root){
 const all=[{"id":"rainbow","name":"Rainbow Confetti","kind":"confetti","group":"Confetti","colors":["#ff6b7a","#ffd34e","#69c6ff","#7edc8b","#9d7cff","#ff9c5a"],"price":0,"productId":"","description":"The original rainbow celebration. Free for everyone."},{"id":"blue-confetti","name":"Blue Confetti","kind":"confetti","group":"Confetti","colors":["#3289e9","#83c9ff","#2361bc"],"price":50,"productId":"tile-effect-blue-confetti","description":"A burst of blue confetti when a tile celebrates."},{"id":"red-confetti","name":"Red Confetti","kind":"confetti","group":"Confetti","colors":["#ea4c58","#ff9297","#b72d43"],"price":50,"productId":"tile-effect-red-confetti","description":"A burst of red confetti when a tile celebrates."},{"id":"green-confetti","name":"Green Confetti","kind":"confetti","group":"Confetti","colors":["#36ac71","#8ce9a5","#238253"],"price":50,"productId":"tile-effect-green-confetti","description":"A burst of green confetti when a tile celebrates."},{"id":"pink-confetti","name":"Pink Confetti","kind":"confetti","group":"Confetti","colors":["#ef70ad","#ffb7db","#c44892"],"price":50,"productId":"tile-effect-pink-confetti","description":"A burst of pink confetti when a tile celebrates."},{"id":"orange-confetti","name":"Orange Confetti","kind":"confetti","group":"Confetti","colors":["#f58b36","#ffc375","#d55c25"],"price":50,"productId":"tile-effect-orange-confetti","description":"A burst of orange confetti when a tile celebrates."},{"id":"purple-confetti","name":"Purple Confetti","kind":"confetti","group":"Confetti","colors":["#9363d9","#cca5ff","#6b42b5"],"price":50,"productId":"tile-effect-purple-confetti","description":"A burst of purple confetti when a tile celebrates."},{"id":"yellow-confetti","name":"Yellow Confetti","kind":"confetti","group":"Confetti","colors":["#f1c82d","#fff295","#cba312"],"price":50,"productId":"tile-effect-yellow-confetti","description":"A burst of yellow confetti when a tile celebrates."},{"id":"black-confetti","name":"Black Confetti","kind":"confetti","group":"Confetti","colors":["#171b26","#555b68","#969caa"],"price":50,"productId":"tile-effect-black-confetti","description":"A burst of black confetti when a tile celebrates."},{"id":"brown-confetti","name":"Brown Confetti","kind":"confetti","group":"Confetti","colors":["#805235","#bd8b62","#573c30"],"price":50,"productId":"tile-effect-brown-confetti","description":"A burst of brown confetti when a tile celebrates."},{"id":"gold-confetti","name":"Gold Confetti","kind":"confetti","group":"Confetti","colors":["#d5a62d","#fff1a4","#aa7919"],"price":50,"productId":"tile-effect-gold-confetti","description":"A burst of gold confetti when a tile celebrates."},{"id":"silver-confetti","name":"Silver Confetti","kind":"confetti","group":"Confetti","colors":["#a7b2c2","#f7fbff","#717e94"],"price":50,"productId":"tile-effect-silver-confetti","description":"A burst of silver confetti when a tile celebrates."},{"id":"copper-confetti","name":"Copper Confetti","kind":"confetti","group":"Confetti","colors":["#b97545","#efb783","#865338"],"price":50,"productId":"tile-effect-copper-confetti","description":"A burst of copper confetti when a tile celebrates."},{"id":"rainbow-fireworks","name":"Rainbow Fireworks","kind":"fireworks","group":"Fireworks","colors":["#ff6b7a","#ffd34e","#69c6ff","#7edc8b","#9d7cff","#ff9c5a"],"price":50,"productId":"tile-effect-rainbow-fireworks","description":"Three sparkling bursts of rainbow colors for every tile celebration."},{"id":"ocean-fireworks","name":"Ocean Fireworks","kind":"fireworks","group":"Fireworks","colors":["#34cbeb","#4176ee","#b9f7ff"],"price":50,"productId":"tile-effect-ocean-fireworks","description":"Three sparkling bursts of ocean colors for every tile celebration."},{"id":"sunset-fireworks","name":"Sunset Fireworks","kind":"fireworks","group":"Fireworks","colors":["#ff7148","#ffc55a","#e366c9"],"price":50,"productId":"tile-effect-sunset-fireworks","description":"Three sparkling bursts of sunset colors for every tile celebration."},{"id":"berry-fireworks","name":"Berry Fireworks","kind":"fireworks","group":"Fireworks","colors":["#bc62ef","#f675ad","#6598ff"],"price":50,"productId":"tile-effect-berry-fireworks","description":"Three sparkling bursts of berry colors for every tile celebration."},{"id":"aurora-fireworks","name":"Aurora Fireworks","kind":"fireworks","group":"Fireworks","colors":["#4ae3ac","#4fb8f6","#b287fa"],"price":50,"productId":"tile-effect-aurora-fireworks","description":"Three sparkling bursts of aurora colors for every tile celebration."},{"id":"celebration-fireworks","name":"Celebration Fireworks","kind":"fireworks","group":"Fireworks","colors":["#ff5b75","#f9cf52","#fcf4cb"],"price":50,"productId":"tile-effect-celebration-fireworks","description":"Three sparkling bursts of celebration colors for every tile celebration."},{"id":"ice-fireworks","name":"Ice Fireworks","kind":"fireworks","group":"Fireworks","colors":["#83e3f0","#d0b6fa","#f7fcff"],"price":50,"productId":"tile-effect-ice-fireworks","description":"Three sparkling bursts of ice colors for every tile celebration."},{"id":"ember-fireworks","name":"Ember Fireworks","kind":"fireworks","group":"Fireworks","colors":["#ff8042","#e74952","#ffd877"],"price":50,"productId":"tile-effect-ember-fireworks","description":"Three sparkling bursts of ember colors for every tile celebration."},{"id":"explosion","name":"Explosion","kind":"explosion","group":"Special Effects","colors":["#ffec9c","#ffab34","#f45d32","#83554e"],"price":50,"productId":"tile-effect-explosion","description":"A bright expanding blast with glowing embers and a smoky finish."},{"id":"money-confetti","name":"Money Confetti","kind":"money-confetti","group":"Special Effects","colors":["#e0efba","#90b86e","#365f40"],"price":50,"productId":"tile-effect-money-confetti","description":"A burst of tumbling dollar bills with a money celebration sound."},{"id":"lightning","name":"Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#e5f8ff","#80cfff","#947cff"],"price":50,"productId":"tile-effect-lightning","description":"Branching chains of blue-violet lightning leap across the tile."},{"id":"red-lightning","name":"Red Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#ffe4e8","#ff687d","#d52c51"],"price":50,"productId":"tile-effect-red-lightning","description":"Branching chains of red lightning leap across the tile."},{"id":"gold-lightning","name":"Gold Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#fff9dc","#ffe16a","#d99826"],"price":50,"productId":"tile-effect-gold-lightning","description":"Branching chains of gold lightning leap across the tile."},{"id":"green-lightning","name":"Green Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#e1ffed","#6ef0ad","#29a877"],"price":50,"productId":"tile-effect-green-lightning","description":"Branching chains of green lightning leap across the tile."},{"id":"pink-lightning","name":"Pink Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#ffe6fc","#f69be5","#cb54b4"],"price":50,"productId":"tile-effect-pink-lightning","description":"Branching chains of pink lightning leap across the tile."},{"id":"orange-lightning","name":"Orange Lightning Bolts","kind":"lightning","group":"Lightning","colors":["#fff0d9","#ffb366","#eb6b2f"],"price":50,"productId":"tile-effect-orange-lightning","description":"Branching chains of orange lightning leap across the tile."},{"id":"rain-drops","name":"Rain Drops","kind":"rain","group":"Rain Drops","colors":["#c9f2ff","#69bfe9","#3489c9"],"price":50,"productId":"tile-effect-rain-drops","description":"Water droplets shower down across the tile."},{"id":"golden-rain","name":"Golden Rain","kind":"rain","group":"Rain Drops","colors":["#fff1ba","#edc04c","#c98a25"],"price":50,"productId":"tile-effect-golden-rain","description":"Water droplets shower down across the tile."},{"id":"smoke-poof","name":"Smoke Poof","kind":"smoke","group":"Smoke Poof","colors":["#e2e6ed","#a3acba","#68758a"],"price":50,"productId":"tile-effect-smoke-poof","description":"A billowing cloud covers the tile, then gently clears."},{"id":"purple-smoke","name":"Purple Smoke Poof","kind":"smoke","group":"Smoke Poof","colors":["#eadbff","#af86dc","#7251a6"],"price":50,"productId":"tile-effect-purple-smoke","description":"A billowing cloud covers the tile, then gently clears."},{"id":"blue-smoke","name":"Blue Smoke Poof","kind":"smoke","group":"Smoke Poof","colors":["#d8ecff","#7daedb","#426fba"],"price":50,"productId":"tile-effect-blue-smoke","description":"A billowing cloud covers the tile, then gently clears."},{"id":"pink-smoke","name":"Pink Smoke Poof","kind":"smoke","group":"Smoke Poof","colors":["#ffe0ef","#e496bc","#b85e8b"],"price":50,"productId":"tile-effect-pink-smoke","description":"A billowing cloud covers the tile, then gently clears."},{"id":"green-smoke","name":"Green Smoke Poof","kind":"smoke","group":"Smoke Poof","colors":["#dbf5df","#85c39b","#4d8e72"],"price":50,"productId":"tile-effect-green-smoke","description":"A billowing cloud covers the tile, then gently clears."},{"id":"green-slime","name":"Green Slime Explosion","kind":"slime","group":"Slime Explosions","colors":["#e6ff9b","#91d62e","#438b21"],"price":50,"productId":"tile-effect-green-slime","description":"Slime splats onto the screen, then slowly drips away."},{"id":"blue-slime","name":"Blue Slime Explosion","kind":"slime","group":"Slime Explosions","colors":["#c6f5ff","#47b9e6","#2273b2"],"price":50,"productId":"tile-effect-blue-slime","description":"Slime splats onto the screen, then slowly drips away."},{"id":"pink-slime","name":"Pink Slime Explosion","kind":"slime","group":"Slime Explosions","colors":["#ffd4ed","#ee77b7","#b93880"],"price":50,"productId":"tile-effect-pink-slime","description":"Slime splats onto the screen, then slowly drips away."},{"id":"purple-slime","name":"Purple Slime Explosion","kind":"slime","group":"Slime Explosions","colors":["#e9d0ff","#b17ae8","#763bb1"],"price":50,"productId":"tile-effect-purple-slime","description":"Slime splats onto the screen, then slowly drips away."},{"id":"orange-slime","name":"Orange Slime Explosion","kind":"slime","group":"Slime Explosions","colors":["#ffe5a9","#f5ad39","#ce7020"],"price":50,"productId":"tile-effect-orange-slime","description":"Slime splats onto the screen, then slowly drips away."}];
 all.push(...[{"id":"windy-leaves","name":"Windy Leaves","kind":"leaves","group":"Windy Leaves","colors":["#e89032","#b7492e","#d4af43","#a56c3c"],"price":50,"productId":"tile-effect-windy-leaves","description":"A gust of tumbling leaves sweeps across your tile with a soft wind sound."},{"id":"green-windy-leaves","name":"Green Windy Leaves","kind":"leaves","group":"Windy Leaves","colors":["#94bc5c","#528950","#bed681","#6b9e52"],"price":50,"productId":"tile-effect-green-windy-leaves","description":"A gust of tumbling leaves sweeps across your tile with a soft wind sound."},{"id":"brown-windy-leaves","name":"Brown Windy Leaves","kind":"leaves","group":"Windy Leaves","colors":["#bd8b55","#8f5d38","#dbb077","#70462d"],"price":50,"productId":"tile-effect-brown-windy-leaves","description":"A gust of tumbling leaves sweeps across your tile with a soft wind sound."}]);
 all.push(...[{"id": "frost", "credit": {"name":"Played N Faved", "url":"https://www.youtube.com/watch?v=AD_DoeXl9zU", "license":"CC BY 3.0", "licenseUrl":"https://creativecommons.org/licenses/by/3.0/", "changes":"Trimmed, normalized, and faded"}, "name": "Frost", "kind": "frost", "group": "Frost", "colors": ["#eefbff", "#b8def5", "#77b4dc"], "price": 50, "productId": "tile-effect-frost", "description": "Frost crystals spread over your tile, then gently melt away."}, {"id": "christmas-lights-rainbow", "name": "Rainbow Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#e74858", "#efbd47", "#52bd80", "#62b4ed", "#b291e3"], "price": 50, "productId": "tile-effect-christmas-lights-rainbow", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-red", "name": "Red Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#e45362", "#ffb8b1"], "price": 50, "productId": "tile-effect-christmas-lights-red", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-green", "name": "Green Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#54b687", "#b0efd1"], "price": 50, "productId": "tile-effect-christmas-lights-green", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-gold", "name": "Gold Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#ebba54", "#fff0b0"], "price": 50, "productId": "tile-effect-christmas-lights-gold", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-blue", "name": "Blue Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#62b2ec", "#d8f1ff"], "price": 50, "productId": "tile-effect-christmas-lights-blue", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-purple", "name": "Purple Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#a68be0", "#e8d6ff"], "price": 50, "productId": "tile-effect-christmas-lights-purple", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-pink", "name": "Pink Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#f197c2", "#ffe0ee"], "price": 50, "productId": "tile-effect-christmas-lights-pink", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}, {"id": "christmas-lights-warm-white", "name": "Warm White Christmas Lights", "kind": "christmas-lights", "group": "Christmas Lights", "holiday": "christmas", "colors": ["#fff0c2", "#fffaf0"], "price": 50, "productId": "tile-effect-christmas-lights-warm-white", "description": "Colorful lights pop around your tile edges and twinkle with a soft magical shimmer."}]);
 const api=Object.freeze({all,catalog:all.filter(e=>e.productId),get:id=>all.find(e=>e.id===id)||all[0]});
 if(typeof module==="object"&&module.exports)module.exports=api;else root.TeacherTilesTileEffectCatalog=api;
})(typeof window==="object"?window:globalThis);

;
/* Global celebration preference. No per-tile state or additional cloud reads. */
(()=>{'use strict';
 const catalog=window.TeacherTilesTileEffectCatalog,key='teacherTilesActiveTileEffect',running=new Map();
 const randomKey='teacherTilesRandomTileEffects',celebrations=new WeakMap();
 let randomEnabled=false,randomBag=[],randomPool='',lastRandom='';
 const readRandom=()=>{try{randomEnabled=localStorage.getItem(randomKey)==='true'}catch{randomEnabled=false}};readRandom();
 function setRandom(enabled){randomEnabled=Boolean(enabled);randomBag=[];randomPool='';try{localStorage.setItem(randomKey,String(randomEnabled))}catch{}window.dispatchEvent(new Event('teachertiles:tileeffectchange'));}
 function nextEffect(){
  if(!randomEnabled)return selected();
  const pool=catalog.all.filter(accessible),signature=pool.map(item=>item.id).join('|');
  if(signature!==randomPool||!randomBag.length){
   randomPool=signature;randomBag=[...pool];
   for(let i=randomBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[randomBag[i],randomBag[j]]=[randomBag[j],randomBag[i]];}
   if(randomBag.length>1&&randomBag.at(-1).id===lastRandom)[randomBag[0],randomBag[randomBag.length-1]]=[randomBag.at(-1),randomBag[0]];
  }
  const item=randomBag.pop()||catalog.all[0];lastRandom=item.id;return item;
 }
 const forOwner=owner=>owner&&celebrations.get(owner)||selected();
 const accessible=item=>!item.productId||typeof cosmeticIsAccessible==='function'&&cosmeticIsAccessible(item.productId);
 const selected=()=>{let id;try{id=localStorage.getItem(key)}catch{}const item=catalog.get(id);return accessible(item)?item:catalog.all[0];};
 function equip(id){const item=catalog.get(id);if(!accessible(item))return false;try{localStorage.setItem(key,item.id)}catch{}if(randomEnabled)setRandom(false);window.dispatchEvent(new Event('teachertiles:tileeffectchange'));return true;}
 function cancel(layer){running.get(layer)?.();}
 // One reusable bill sprite keeps dozens of spinning notes inexpensive to draw.
 const moneyBill=document.createElement('canvas');moneyBill.width=128;moneyBill.height=64;
 {const g=moneyBill.getContext('2d');g.fillStyle='#dcebb8';g.fillRect(1,1,126,62);g.strokeStyle='#386346';g.lineWidth=2;g.strokeRect(2,2,124,60);g.strokeRect(7,7,114,50);g.fillStyle='#adc78b';g.beginPath();g.ellipse(64,32,20,23,0,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#32573d';g.textAlign='center';g.textBaseline='middle';g.font='bold 34px Georgia';g.fillText('$',64,34);g.font='bold 15px Georgia';g.fillText('1',20,20);g.fillText('1',108,46);g.lineWidth=1;for(let i=0;i<4;i++){g.beginPath();g.moveTo(17,34+i*4);g.lineTo(36,34+i*4);g.moveTo(92,15+i*4);g.lineTo(111,15+i*4);g.stroke();}}
 const celebrationLeadMs=300;
 function launch(layer,id,ready=false,still=null){
  if(!layer)return;cancel(layer);const preview=layer.classList.contains('tile-effect-demo'),item=id?catalog.get(id):preview?selected():nextEffect();
  // Choose once for each celebration, so simultaneous tiles retain their own matching sound.
  if(!preview&&!ready&&still===null)celebrations.set(layer.closest('.module')||layer,item);
  if(still===null&&preview&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!preview&&!['confetti','money-confetti'].includes(item.kind)&&!ready){
    const timer=setTimeout(()=>{if(layer.isConnected)launch(layer,item.id,true);else cancel(layer);},celebrationLeadMs);
    const stop=()=>{clearTimeout(timer);if(running.get(layer)===stop)running.delete(layer);};running.set(layer,stop);return stop;
  }
  const canvas=document.createElement('canvas');canvas.className='tile-effect-stage';canvas.setAttribute('aria-hidden','true');
  const w=layer.clientWidth||400,h=layer.clientHeight||300,scale=Math.min(preview?1:1.5,devicePixelRatio||1);canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);layer.replaceChildren(canvas);if(item.kind==='slime')canvas.style.borderRadius=getComputedStyle(layer.closest('.module')||layer).borderRadius;
  const ctx=canvas.getContext('2d'),duration=item.kind==='frost'?5400:item.kind==='christmas-lights'?4400:item.kind==='leaves'?4000:item.kind==='slime'?5200:['confetti','money-confetti'].includes(item.kind)?1700:2800;let frame=0,finish=0,start=performance.now();
  const stop=()=>{cancelAnimationFrame(frame);clearTimeout(finish);canvas.remove();if(running.get(layer)===stop)running.delete(layer);};running.set(layer,stop);
  const rnd=(a,b)=>a+Math.random()*(b-a),colors=item.colors,particles=[],frostSeed=Math.random()*100000;
  const burstPoints=[[114,110,350],[285,90,850],[210,176,1350]];
  if(['confetti','money-confetti'].includes(item.kind))for(let i=0;i<(item.kind==='money-confetti'?(preview?22:40):(preview?32:60));i++){const a=rnd(0,Math.PI*2),v=rnd(75,190);particles.push({x:200,y:140,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,color:colors[i%colors.length],r:rnd(2,5),angle:rnd(0,6),spin:rnd(-8,8)});}
  if(item.kind==='fireworks')for(const [x,y,delay]of burstPoints)for(let i=0;i<(preview?42:68);i++){const a=rnd(0,Math.PI*2),speed=rnd(35,120);particles.push({x,y,delay,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color:colors[i%colors.length],size:rnd(1.4,2.4),life:rnd(950,1450)});}
  if(item.kind==='explosion')for(let i=0;i<65;i++){const a=rnd(0,Math.PI*2),speed=rnd(50,190);particles.push({vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color:colors[i%3],r:rnd(1,3),life:rnd(.7,1.8)});}
  if(item.kind==='leaves')for(let i=0;i<(preview?35:65);i++)particles.push({delay:rnd(-800,1800),y:rnd(-.1,1.1),size:rnd(.25,.65),speed:rnd(.75,1.2),phase:rnd(0,6),color:colors[i%colors.length],index:i});
  if(item.kind==='rain')for(let i=0;i<(preview?85:145);i++)particles.push({x:rnd(-.08,1.08),delay:rnd(0,1550),length:rnd(24,64),weight:rnd(.65,1.65),depth:rnd(.3,.85)});
  if(item.kind==='smoke')for(let i=0;i<28;i++)particles.push({x:rnd(-1,1),y:rnd(-1,1),r:rnd(.14,.26),phase:rnd(0,6),color:colors[i%colors.length]});
  // Several irregular, shaded cloud silhouettes avoid repeated stamped cloud icons.
  const smokeArts=[];
  if(item.kind==='smoke')for(let v=0;v<4;v++){
   const art=document.createElement('canvas');art.width=256;art.height=224;const g=art.getContext('2d'),cloud=new Path2D();
   const lobes=Array.from({length:9},(_,i)=>{const a=i*Math.PI*2/9;return [128+Math.cos(a)*(46+8*Math.sin(i*3+v)),112+Math.sin(a)*37,35+10*Math.sin(i*2.3+v)];});lobes.push([128,112,63]);
   for(const [x,y,r]of lobes){cloud.moveTo(x+r,y);cloud.arc(x,y,r,0,Math.PI*2);}
   const shade=g.createLinearGradient(70,35,155,190);shade.addColorStop(0,colors[0]);shade.addColorStop(.48,colors[1]);shade.addColorStop(1,colors[2]);g.fillStyle=shade;g.filter='blur(2px)';g.fill(cloud);g.filter='none';
   g.save();g.clip(cloud);for(const [x,y,r]of lobes){const light=g.createRadialGradient(x-r*.25,y-r*.4,0,x,y,r*1.3);light.addColorStop(0,colors[0]+'66');light.addColorStop(1,colors[0]+'00');g.fillStyle=light;g.fillRect(x-r*1.5,y-r*1.5,r*3,r*3);}g.restore();smokeArts.push(art);
  }
  const slimeArms=Array.from({length:9},(_,i)=>({a:i*Math.PI*2/9+rnd(-.18,.18),reach:rnd(.22,.55),width:rnd(.1,.2)}));
  const slimeLobes=Array.from({length:96},(_,i)=>{const a=i*Math.PI*2/96;return .73+slimeArms.reduce((v,p)=>{const d=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a));return v+p.reach*Math.exp(-d*d/(p.width*p.width));},0);});
  const slimeDrops=Array.from({length:12},(_,i)=>({a:i*Math.PI*2/12,r:rnd(.8,1.5),size:rnd(.05,.13),speed:rnd(.7,1.3)}));
  const bolts=Array.from({length:9},(_,i)=>{const a=i*Math.PI*2/9,pts=[[200,150]];for(let j=1;j<=7;j++)pts.push([200+Math.cos(a)*j*25+rnd(-13,13),150+Math.sin(a)*j*19+rnd(-10,10)]);return pts;});
  const glow=(x,y,r,color,alpha)=>{ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;};
  const dot=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  function paint(ms){
   // Keep particles circular at every tile aspect ratio, including a resize mid-effect.
   const width=layer.clientWidth||400,height=layer.clientHeight||300;
   if(canvas.width!==Math.ceil(width*scale)||canvas.height!==Math.ceil(height*scale)){canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);}
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
   const fit=Math.min(canvas.width/400,canvas.height/300);
   ctx.setTransform(fit,0,0,fit,(canvas.width-400*fit)/2,(canvas.height-300*fit)/2);
   const t=Math.max(0,ms)/1000;
   if(['confetti','money-confetti'].includes(item.kind))for(const p of particles){const f=Math.min(1,t/1.4),d=1-Math.pow(1-f,3);ctx.globalAlpha=Math.min(1,t*12)*(1-f*f);ctx.save();ctx.translate(p.x+p.vx*d,p.y+p.vy*d+65*t*t);ctx.rotate(p.angle+p.spin*t);ctx.scale(1,Math.cos(t*9+p.angle)*.5+.7);ctx.fillStyle=p.color;if(item.kind==='money-confetti'){const size=19+p.r*2;ctx.drawImage(moneyBill,-size/2,-size/4,size,size/2);}else ctx.fillRect(-p.r,-p.r*1.5,p.r*2,p.r*3);ctx.restore();}
   if(item.kind==='frost'){
    ctx.save();ctx.setTransform(scale,0,0,scale,0,0);
    ctx.globalAlpha=Math.max(0,Math.min(1,(duration-ms)/1700));
    window.TeacherTilesWinterScenes.frost(ctx,width,height,'#f4fcff',Math.min(1,ms/2400),frostSeed);ctx.restore();
   }
   if(item.kind==='christmas-lights'){
    ctx.save();ctx.setTransform(scale,0,0,scale,0,0);const size=Math.max(8,Math.min(width,height)*.045),fade=Math.max(0,Math.min(1,(duration-ms)/800));
    for(let i=0;i<24;i++){const age=ms-(i*173%1300);if(age<0)continue;const edge=i%4,u=(Math.floor(i/4)+.5)/6,x=edge===0?size:edge===1?width-size:u*width,y=edge===2?size:edge===3?height-size:u*height,angle=edge===0?-Math.PI/2:edge===1?Math.PI/2:edge===2?0:Math.PI;const pop=Math.min(1.12,age/150),pulse=.75+Math.sin(ms*.006+i)*.25;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(pop,pop);ctx.globalAlpha=fade;ctx.fillStyle='#334f48';ctx.fillRect(-size*.28,-size*.9,size*.56,size*.45);ctx.shadowColor=colors[i%colors.length];ctx.shadowBlur=size*.9*pulse;ctx.fillStyle=colors[i%colors.length];ctx.beginPath();ctx.moveTo(0,size);ctx.bezierCurveTo(-size*.9,size*.3,-size*.6,-size*.6,0,-size*.6);ctx.bezierCurveTo(size*.6,-size*.6,size*.9,size*.3,0,size);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffffffb0';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-size*.2,-size*.2);ctx.quadraticCurveTo(-size*.3,size*.15,-size*.1,size*.4);ctx.stroke();if(pulse>.88){ctx.strokeStyle='#fff8d8';ctx.beginPath();ctx.moveTo(size*.9,-size);ctx.lineTo(size*.9,-size*.4);ctx.moveTo(size*.6,-size*.7);ctx.lineTo(size*1.2,-size*.7);ctx.stroke()}ctx.restore();}ctx.restore();
   }
   if(item.kind==='leaves'){ctx.save();ctx.setTransform(scale,0,0,scale,0,0);for(const p of particles){const progress=(ms-p.delay)/(2300*p.speed);if(progress<0||progress>1)continue;const size=p.size*Math.min(width,height)/300;ctx.globalAlpha=Math.min(1,progress*9,(1-progress)*7,Math.max(0,(duration-ms)/500));window.TeacherTilesAutumnScenes.leaf(ctx,-45+progress*(width+90),p.y*height+Math.sin(progress*6+p.phase)*height*.12,size,progress*5+p.phase,p.color,p.index,Math.cos(progress*7+p.phase));}ctx.restore();}
   if(item.kind==='fireworks'){
    for(const [x,y,delay]of burstPoints){const age=ms-delay;if(age<0&&age>-350){const u=1+age/350,cy=300+(y-300)*u;ctx.globalAlpha=u;ctx.strokeStyle='#f5c566';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,cy+22);ctx.lineTo(x,cy);ctx.stroke();dot(x,cy,2,'#fff8cf');}if(age>=0&&age<300)glow(x,y,35*(1+age/300),colors[0],.45*(1-age/300));}
    for(const p of particles){const age=ms-p.delay;if(age<0||age>p.life)continue;const q=age/1000,k=1-Math.exp(-q*2.1),prev=1-Math.exp(-Math.max(0,q-.14)*2.1),x=p.x+p.vx*k,y=p.y+p.vy*k+35*q*q;ctx.globalAlpha=Math.pow(1-age/p.life,.75);ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(p.x+p.vx*prev,p.y+p.vy*prev+35*Math.max(0,q-.14)**2);ctx.lineTo(x,y);const brightness=ctx.globalAlpha;ctx.globalAlpha=brightness*.2;ctx.lineWidth=p.size*3;ctx.stroke();ctx.globalAlpha=brightness;ctx.lineWidth=p.size;ctx.stroke();dot(x,y,p.size,p.color);ctx.globalAlpha*=.8;dot(x,y,.55,'#fffbea');}
   }
   if(item.kind==='explosion'){
    const blast=Math.min(1,t/.28),fade=Math.max(0,1-t/1.1);
    // Rolling smoke behind a hot, scalloped fireball and an expanding pressure ring.
    for(let i=0;i<10;i++){const a=i*Math.PI/5,r=26+55*Math.min(1,t/1.3);ctx.globalAlpha=Math.max(0,Math.min(.5,t*.8)*(1-t/2.7));dot(200+Math.cos(a)*r,145+Math.sin(a)*r*.7-t*18,16+t*14,i%2?'#6c6677':'#89818a');}
    if(t<1.1){glow(200,150,130*blast,'#ff8b26',fade*.75);for(let i=0;i<12;i++){const a=i*Math.PI/6,r=(44+18*Math.sin(i*5))*blast;ctx.globalAlpha=fade;dot(200+Math.cos(a)*r,150+Math.sin(a)*r,36*blast,'#f46c24');dot(200+Math.cos(a)*r*.55,150+Math.sin(a)*r*.55,28*blast,'#ffb642');}ctx.globalAlpha=fade;dot(200,150,38*blast,'#fff2b2');}
    ctx.globalAlpha=Math.max(0,1-t/1.2)*.7;ctx.strokeStyle='#ffd48c';ctx.lineWidth=4*(1-Math.min(1,t/1.2));ctx.beginPath();ctx.ellipse(200,155,Math.max(1,175*Math.min(1,t/.8)),Math.max(1,104*Math.min(1,t/.8)),0,0,Math.PI*2);ctx.stroke();
    for(const p of particles){if(t>p.life)continue;ctx.globalAlpha=1-t/p.life;const x=200+p.vx*t,y=150+p.vy*t+65*t*t;ctx.strokeStyle=p.color;ctx.lineWidth=p.r;ctx.beginPath();ctx.moveTo(x-p.vx*.04,y-p.vy*.04);ctx.lineTo(x,y);ctx.stroke();}
   }
   if(item.kind==='lightning'){
    const strike=Math.floor(t/.75),phase=t% .75,alpha=strike<3?Math.max(0,1-phase/.62):0;if(alpha){glow(200,150,165,colors[2],alpha*.27);ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();for(let i=0;i<bolts.length;i++){if(i%3===strike%3&&phase<.1)continue;const pts=bolts[i];ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);const [x,y]=pts[4];ctx.moveTo(x,y);ctx.lineTo(x+18,y-22);ctx.lineTo(x+33,y-16);ctx.lineTo(x+46,y-38);}for(const [width,color,a]of [[13,colors[2],.12],[7,colors[1],.4],[3,colors[0],.95],[1.2,'#ffffff',1]]){ctx.globalAlpha=alpha*a;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}glow(200,150,32,colors[0],alpha*.7);}
   }
   if(item.kind==='rain'||item.kind==='smoke'){
    ctx.setTransform(scale,0,0,scale,0,0);
    if(item.kind==='rain'){
     // Fine wind-slanted streaks, with transparent tails instead of droplet silhouettes.
     const rainScale=Math.max(.6,Math.min(1.6,Math.min(width,height)/300));
     ctx.lineCap='round';
     for(const p of particles){
      const u=(ms-p.delay)/950;if(u<0||u>1.2)continue;
      const length=p.length*rainScale,y=-length+u*(height+length*2),x=p.x*width+y*.1;
      const tailX=x-length*.1,tailY=y-length;
      ctx.globalAlpha=p.depth*Math.min(1,u*10)*Math.max(0,1-(t-2.3)/.5);
      const streak=ctx.createLinearGradient(tailX,tailY,x,y);
      streak.addColorStop(0,colors[1]+'00');streak.addColorStop(.35,colors[1]+'88');streak.addColorStop(.85,colors[1]);streak.addColorStop(1,colors[0]);
      ctx.strokeStyle=streak;ctx.lineWidth=p.weight*rainScale;
      ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(x,y);ctx.stroke();
     }
    }
    if(item.kind==='smoke'){
     const spread=1-Math.exp(-t*5),fade=Math.min(1,t*9)*Math.max(0,1-(t-1.2)/1.6),radius=Math.hypot(width,height);
     for(const [i,p] of particles.entries()){const x=width/2+p.x*width*.65*spread+Math.sin(t+p.phase)*8,y=height/2+p.y*height*.6*spread-t*12,r=Math.max(1,radius*p.r*spread);ctx.globalAlpha=fade*.72;ctx.save();ctx.translate(x,y);ctx.rotate(p.phase*.4);ctx.drawImage(smokeArts[i%smokeArts.length],-r,-r*.875,r*2,r*1.75);ctx.restore();}
    }
   }
   if(item.kind==='slime'){
    ctx.setTransform(scale,0,0,scale,0,0);
    const cx=width/2,cy=height*.43;
    const radius=Math.min(width,height)*.31,grow=1-Math.pow(1-Math.min(1,t/.24),3),drip=Math.max(0,t-.6),slide=Math.pow(Math.max(0,t-1.8)/3.4,2)*height*1.1;
    ctx.globalAlpha=Math.min(1,t*15)*Math.max(0,1-(t-4.1)/1.1);ctx.save();ctx.translate(cx,cy+slide);ctx.scale(grow,grow);
    const splat=new Path2D(),points=slimeLobes.map((v,i)=>{const a=i/slimeLobes.length*Math.PI*2;return [Math.cos(a)*radius*v,Math.sin(a)*radius*v*.7];});const last=points.at(-1),first=points[0];splat.moveTo((last[0]+first[0])/2,(last[1]+first[1])/2);for(let i=0;i<points.length;i++){const p=points[i],n=points[(i+1)%points.length];splat.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2);}splat.closePath();
    // Thick rounded trails remain joined to the main splat as gravity pulls them down.
    for(let i=0;i<5;i++){const x=(i-2)*radius*.34,y=radius*.35,length=drip*radius*(.12+.06*(i%3)),thick=radius*(.08+.02*(i%2));splat.moveTo(x+thick*1.5,y-thick);splat.bezierCurveTo(x+thick*.55,y+length*.35,x+thick*.6,y+length*.75,x+thick,y+length);splat.bezierCurveTo(x+thick*1.4,y+length+thick*2,x-thick*1.4,y+length+thick*2,x-thick,y+length);splat.bezierCurveTo(x-thick*.6,y+length*.75,x-thick*.55,y+length*.35,x-thick*1.5,y-thick);splat.closePath();}
    const fill=ctx.createLinearGradient(-radius,-radius,radius,radius*1.4);fill.addColorStop(0,colors[0]);fill.addColorStop(.3,colors[1]);fill.addColorStop(1,colors[2]);ctx.fillStyle=fill;ctx.shadowColor=colors[2]+'66';ctx.shadowBlur=10;ctx.shadowOffsetY=5;ctx.fill(splat);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    for(const d of slimeDrops){const x=Math.cos(d.a)*radius*d.r*1.4,y=Math.sin(d.a)*radius*d.r+drip*radius*.15*d.speed;ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,radius*d.size,radius*d.size*(1+drip*.15),-.3,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle=colors[0]+'bb';ctx.lineWidth=radius*.055;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-radius*.65,-radius*.05);ctx.quadraticCurveTo(-radius*.65,-radius*.45,-radius*.2,-radius*.46);ctx.stroke();ctx.fillStyle='#ffffff99';ctx.beginPath();ctx.ellipse(radius*.3,-radius*.18,radius*.1,radius*.045,-.4,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   ctx.globalAlpha=1;
  }
  if(still!==null){paint(still);return stop;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){paint(550);finish=setTimeout(stop,400);return stop;}
  function tick(now){if(!layer.isConnected||document.hidden||layer.closest('[hidden],#asset-shelf[aria-hidden="true"]')||now-start>duration){stop();return;}paint(Math.max(0,now-start));frame=requestAnimationFrame(tick);}
  frame=requestAnimationFrame(tick);return stop;
 }
 const stillPreviews=new Map();
 function preview(id){const item=catalog.get(id),box=document.createElement('div');box.className='tile-effect-preview';box.dataset.effectPreview=item.id;box.setAttribute('aria-hidden','true');
  box.dataset.effectKind=item.kind;const colors=item.colors;let art='';
  if(item.kind==='confetti')for(let i=0;i<27;i++){const a=i*2.4,r=22+(i%5)*12;art+=`<rect x="${100+Math.cos(a)*r}" y="${64+Math.sin(a)*r*.65}" width="${4+i%3}" height="${8+i%5}" rx="1.4" fill="${colors[i%colors.length]}" transform="rotate(${i*31} ${100+Math.cos(a)*r} ${64+Math.sin(a)*r*.65})"/>`;}
  else if(item.kind==='lightning')art=`<path d="M77 34l-19-9 9 22-29 8M131 70l23 4-11 15 30 8" fill="none" stroke="${colors[2]}" stroke-width="5" stroke-linejoin="round"/><path d="m105 12-38 55h30l-9 44 48-63h-33l16-36Z" fill="${colors[0]}" stroke="${colors[1]}" stroke-width="5" stroke-linejoin="round"/>`;
  else if(item.kind==='explosion')art='<path d="m100 10 13 32 34-17-9 34 43 10-36 18 12 30-40-14-20 24-13-34-39 16 12-31-37-19 45-8-6-32 27 17Z" fill="#ff9e38"/><circle cx="103" cy="70" r="23" fill="#ffdd74"/>';
  else for(const [cx,cy,r]of [[69,57,36],[135,76,29]])for(let i=0;i<16;i++){const a=i*Math.PI/8;art+=`<path d="M${cx+Math.cos(a)*12} ${cy+Math.sin(a)*12}l${Math.cos(a)*(r-12)} ${Math.sin(a)*(r-12)}" stroke="${colors[i%colors.length]}" stroke-width="2.4" stroke-linecap="round"/>`;}
  const image=document.createElement('img');image.className='tile-effect-art';image.alt='';image.draggable=false;image.decoding='async';image.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">'+art+'</svg>');const demo=document.createElement('div');demo.className='tile-effect-demo';box.append(image,demo);if(['frost','christmas-lights','leaves','lightning','rain','smoke','slime','money-confetti'].includes(item.kind)){if(!stillPreviews.has(item.id)){const stop=launch(demo,item.id,true,item.kind==='lightning'?140:item.kind==='rain'?1100:item.kind==='frost'?2800:650);stillPreviews.set(item.id,demo.querySelector('canvas').toDataURL());stop();}image.src=stillPreviews.get(item.id);}box.play=()=>launch(box.lastElementChild,item.id);return box;
 }
 let hoverRun=null;
 function stopPreview(){if(!hoverRun)return;clearTimeout(hoverRun.timer);hoverRun.stop?.();hoverRun=null;}
 function bindPreviews(root){
  root.addEventListener('pointerover',event=>{const card=event.target.closest('[data-shop-product],.shop-search-result,.effect-picker .th-card,.shop-category--tile-effects');if(!card||card.contains(event.relatedTarget))return;const previews=[...card.querySelectorAll('[data-effect-preview]')];if(!previews.length)return;stopPreview();const run={card,timer:0,stop:null};hoverRun=run;run.start=()=>{if(hoverRun!==run)return;if(card.closest('.is-browse-scrolling')){run.timer=setTimeout(run.start,180);return;}if(!card.matches(':hover')||!card.isConnected||card.closest('[hidden]')){stopPreview();return;}const stops=previews.map(p=>launch(p.querySelector('.tile-effect-demo'),p.dataset.effectPreview));run.stop=()=>stops.forEach(stop=>stop?.());};run.timer=setTimeout(run.start,100);});
  root.addEventListener('pointerout',event=>{if(hoverRun&&hoverRun.card.contains(event.target)&&!hoverRun.card.contains(event.relatedTarget))stopPreview();});
  root.addEventListener('scroll',()=>{if(!hoverRun)return;hoverRun.stop?.();hoverRun.stop=null;clearTimeout(hoverRun.timer);hoverRun.timer=setTimeout(hoverRun.start,180);},true);
  const visibility=new MutationObserver(()=>{if(root.hidden||root.closest('[aria-hidden="true"]'))stopPreview();});visibility.observe(root,{attributes:true,attributeFilter:['hidden']});const shelf=root.closest('#asset-shelf');if(shelf)visibility.observe(shelf,{attributes:true,attributeFilter:['aria-hidden']});
 }
 function picker(panel,unlock){
  // These groups are for browsing only. Each effect keeps its own product ID.
  const families=new Map();
  const hues={ocean:'blue',sunset:'orange',berry:'pink',aurora:'purple',ice:'blue',ember:'red',
    gold:'yellow',golden:'yellow',black:'dark',brown:'neutral',silver:'neutral',copper:'orange',warm:'neutral',
    explosion:'orange',money:'green',lightning:'blue',rain:'blue',smoke:'neutral',windy:'orange',frost:'blue'};
  for(const effect of catalog.all){
    const {id,name,productId:product}=effect;
    const slug=effect.group.toLowerCase().replaceAll(' ','-');
    if(!families.has(slug))families.set(slug,{name:effect.group,slug,holiday:effect.holiday,items:[]});
    const group=families.get(slug);
    const shade=id.replace(/^christmas-lights-/,'').split('-')[0];
    const color=hues[shade]||shade;
    const label=name.replace(/ (Confetti|Fireworks|Lightning Bolts|Smoke Poof|Slime Explosion|Windy Leaves|Christmas Lights)$/,'');
    const colors=['rainbow','celebration'].includes(shade)?['red','orange','yellow','green','blue','purple','pink']:[color];
    const text=[name,id,group.name,group.holiday,color].join(' ').toLowerCase();
    group.items.push({id,product,group,colors,color,price:effect.price,text,label:slug==='special-effects'?name:label,title:name});
  }
  function art(item){
    const el=preview(item.id);el.classList.add('th-art');return el;
  }
  let stopDemo;
  function stop(){stopPreview();stopDemo?.();stopDemo=null}
  function showPreview(board,item){
    stop();
    const scene=art(item);
    const replay=document.createElement('button');
    replay.className='effect-replay';replay.type='button';replay.textContent='Replay';
    replay.setAttribute('aria-label','Replay '+item.title);
    replay.onclick=()=>{stopDemo?.();stopDemo=scene.play()};
    replay.hidden=matchMedia('(prefers-reduced-motion: reduce)').matches;
    board.replaceChildren(scene,replay);
    stopDemo=scene.play();
  }
  bindPreviews(panel);
  return window.createCollectionPicker({
    panel,groups:[...families.values()],art,packCover:art,showPreview,stopPreview:stop,
    type:'effect',name:'Tile Effect',page:'tile-effects',defaultId:'rainbow',defaultLabel:'Default Effect',
    favoriteKey:'teacherTilesEffectFavorites',active:()=>selected().id,apply:equip,
    owns:product=>cosmeticIsAccessible(product),crown:markSubscriptionAccess,
    requestAccess:button=>unlock(button.dataset.entitlement),random:{enabled:()=>randomEnabled,set:setRandom}
  });
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const stop of [...running.values()])stop();});
 window.addEventListener('storage',e=>{if(e.key===randomKey){readRandom();randomBag=[];randomPool='';}if(e.key===key||e.key===randomKey)window.dispatchEvent(new Event('teachertiles:tileeffectchange'));});
 window.TeacherTilesTileEffects=Object.freeze({...catalog,selected,forOwner,setRandom,isRandom:()=>randomEnabled,equip,launch,cancel,preview,picker,bindPreviews,celebrationLeadMs});
})();

;
function setupShopExtras(modal) {
  if(modal.querySelector('[data-shop-page="planner-skins"]'))return;
  const skins=window.TeacherTilesPlannerSkins,frames=window.TeacherTilesProfileFrames,themes=window.TeacherTilesPresentationThemes,transitions=window.TeacherTilesPresentationTransitions,effects=window.TeacherTilesTileEffects;
  function page(id,title,description){
    const section=document.createElement('section');section.className='shop-page';section.dataset.shopPage=id;section.hidden=true;
    section.innerHTML='<div class="shop-page-heading"><button class="shop-back" type="button" data-shop-open-page="home" aria-label="Back to shop home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><div><span>COLLECTION</span><h2></h2><p></p></div></div><div class="shop-product-grid shop-product-grid--extras"></div>';
    section.querySelector('h2').textContent=title;section.querySelector('p').textContent=description;modal.querySelector('.shop-content').append(section);return section;
  }
  function product(item,kind,preview){
    const card=document.createElement('article');card.className='shop-product shop-product--'+kind;card.dataset.shopProduct=item.productId;card.dataset.shopPrice=item.price;if(item.holiday)card.dataset.shopHoliday=item.holiday;
    card.innerHTML='<div class="shop-product__preview" aria-hidden="true"></div><div class="shop-product__body"><div><span class="shop-product__type"></span><h3></h3><p></p></div><button class="shop-buy" type="button" data-shop-buy><span class="shop-coin-icon shop-coin-icon--small" aria-hidden="true"><img src="assets/shop/coin.png" alt=""></span><strong></strong></button></div>';
    card.querySelector('h3').textContent=item.name;card.querySelector('p').textContent=item.description;card.querySelector('.shop-buy strong').textContent=item.price;
    card.querySelector('.shop-product__type').textContent=kind==='tile-effect'?'TILE EFFECT':kind==='presentation-transition'?'PRESENTATION TRANSITION':kind==='presentation-theme'?'PRESENTATION THEME':kind==='planner-skin'?'PLANNER SKIN':item.tier==='animated'?'ANIMATED PROFILE FRAME':'PROFILE FRAME';
    const art=card.querySelector('.shop-product__preview');art.classList.add('shop-product__preview--'+(kind.startsWith('presentation-')?'presentation':kind==='planner-skin'?'planner':'frame'));art.append(preview);
    if(kind==='presentation-transition'||kind==='profile-frame'&&item.tier==='animated'){
      const badge=document.createElement('span');badge.className='shop-animated-badge';badge.textContent='ANIMATED';art.append(badge);
    }
    if(item.credit){const credit=document.createElement('small');credit.className='shop-effect-credit';const source=document.createElement('a'),license=document.createElement('a');source.href=item.credit.url;source.textContent='Sound: '+item.credit.name;license.href=item.credit.licenseUrl;license.textContent=item.credit.license;for(const a of [source,license]){a.target='_blank';a.rel='noopener noreferrer'}credit.append(source,' · ',license);credit.title=item.credit.changes;card.querySelector('.shop-product__body>div').append(credit)}
    return card;
  }
  const effectsPage=page('tile-effects','Tile Effects','Change the ending effects for certain tiles!');
  for(const item of effects.catalog)effectsPage.querySelector('.shop-product-grid').append(product(item,'tile-effect',effects.preview(item.id)));
  effects.bindPreviews(modal);
  const planners=page('planner-skins','Planner Skins','A personal touch for your planning shelf. Choose a cover for each book.');
  for(const skin of skins.catalog)planners.querySelector('.shop-product-grid').append(product(skin,'planner-skin',skins.preview(skin.id)));
  const presentations=page('presentation-themes','Presentation Themes','');
  for(const theme of themes.catalog)presentations.querySelector('.shop-product-grid').append(product(theme,'presentation-theme',themes.preview(theme.id)));
  const transitionPage=page('presentation-transitions','Transitions','');
  for(const item of transitions.catalog)transitionPage.querySelector('.shop-product-grid').append(product(item,'presentation-transition',transitions.preview(item.id)));
  transitionPage.querySelector('.shop-back').dataset.shopOpenPage='presentations';
  for(const type of ['pointerover','focusin'])modal.addEventListener(type,event=>{const card=event.target.closest('[data-shop-product],.shop-search-result,.shop-category');if(!card||card.contains(event.relatedTarget))return;for(let preview of card.querySelectorAll('[data-transition-preview]')){if(!preview.play){const replacement=transitions.preview(preview.dataset.transitionPreview);preview.replaceWith(replacement);preview=replacement;}preview.play();}});
  const presentationHome=page('presentations','Presentations','');
  const collections=presentationHome.querySelector('.shop-product-grid');collections.className='shop-presentation-collections';
  for(const [title,kind] of [['Presentation Themes','themes'],['Transitions','transitions'],['Coming Soon','future'],['Coming Soon','future']]){
    const button=document.createElement('button');button.type='button';button.className='shop-category shop-presentation-collection';button.dataset.collectionKind=kind;
    button.innerHTML='<span class="shop-category__art shop-presentation-art" aria-hidden="true"></span><span class="shop-category__copy"><strong>'+title+'</strong>'+'</span>';
    const art=button.querySelector('.shop-category__art');
    if(kind==='themes')for(const id of ['pastel-blue','pastel-purple','notebook-paper'])art.append(themes.preview(id));
    else if(kind==='transitions'){art.classList.add('shop-presentation-showcase');art.append(transitions.preview('wipe'));}
    else art.innerHTML='<span class="shop-presentation-placeholder"></span><span class="shop-presentation-placeholder"></span>';
    if(kind==='themes')button.dataset.shopOpenPage='presentation-themes';else if(kind==='transitions')button.dataset.shopOpenPage='presentation-transitions';else{button.disabled=true;button.classList.add('shop-category--coming-soon');}collections.append(button);
  }
  const themesBack=presentations.querySelector('.shop-back');themesBack.dataset.shopOpenPage='presentations';themesBack.setAttribute('aria-label','Back to Presentations');
  const profiles=page('profile-cosmetics','Profile Cosmetics','Frame your profile border.');
  for(const frame of frames.catalog)profiles.querySelector('.shop-product-grid').append(product(frame,'profile-frame',frames.preview(frame.id)));
  const categories=[['planner-skins','Planner Skins','Covers for Your Plans'],['presentation-themes','Presentations','Cosmetics for your Presentations'],['profile-cosmetics','Profile Cosmetics','Frames for Your Profile'],['tile-effects','Tile Effects','Effects for your Tiles']];
  for(const [id,title,subtitle] of categories){
    const category=document.createElement('button');category.type='button';category.className='shop-category shop-category--'+id;category.dataset.shopCategory=id;
    category.innerHTML='<span class="shop-category__art shop-category__art--extras" aria-hidden="true"></span><span class="shop-category__copy"><strong></strong><em></em></span>';
    category.querySelector('strong').textContent=title;category.querySelector('em').textContent=subtitle;
    const art=category.querySelector('.shop-category__art');
    if(id==='planner-skins'){category.dataset.shopOpenPage=id;for(const skin of skins.catalog.filter(skin=>['floral','leather'].includes(skin.id)))art.append(skins.preview(skin.id));}
    else if(id==='presentation-themes'){category.dataset.shopOpenPage='presentations';art.classList.add('shop-presentation-showcase');art.append(transitions.preview('iris'));}
    else if(id==='tile-effects'){category.dataset.shopOpenPage=id;art.classList.add('shop-category-art-pair');art.append(effects.preview('rainbow-fireworks'),effects.preview('gold-confetti'));}
    else if(id==='profile-cosmetics'){category.dataset.shopOpenPage=id;art.append(frames.preview('aurora'));}
    else{category.disabled=true;category.classList.add('shop-category--coming-soon');art.innerHTML=id==='presentation-themes'?'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="10" width="46" height="32" rx="5"/><path d="M32 42v12M22 55l10-7 10 7M19 21h26M19 30h16"/></svg>':'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="13" y="22" width="30" height="30" rx="7"/><path d="m45 7 3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8ZM15 8v8M11 12h8M52 40v8M48 44h8"/></svg>';}
    modal.querySelector('.shop-category-grid').append(category);
  }
}

;
// A bounded, rotating display of the existing catalog. Purchases use the shop's normal flow.
function createShopFeaturedLibrary({modal, sources, mount, unmount, sync, canRotate}){
  const root=modal.querySelector('.shop-featured-library');
  const shelves=root.querySelector('.shop-library-shelves');
  const showcase=root.querySelector('.shop-library-showcase');
  const filters=root.querySelector('.shop-library-filters');
  const counter=root.querySelector('.shop-library-count');
  const pause=root.querySelector('[data-library-pause]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let columns=2;
  const categories=[['all','All Cosmetics'],['tile-effects','Tile Effects'],['themes','Themes'],['tile-skins','Tile Skins'],['stickers','Stickers'],['cursors','Cursors'],['planner-skins','Planners'],['presentation-themes','Presentations'],['profile-cosmetics','Profiles']];
  const accents={'tile-effects':'#9d8ad7','presentation-transitions':'#a28ac6','themes':'#809adc','tile-skins':'#a58bd0','stickers':'#dc9b72','cursors':'#7eafb2','planner-skins':'#85aa91','presentation-themes':'#a28ac6','profile-cosmetics':'#cd91b3'};
  let catalogSignature='';
  let catalog=[],pool=[],cards=[],index=0,filter='all',timer=0,active=false,inView=false,hover=false,paused=motion.matches;
  const count=()=>Math.min(1+2*columns,pool.length);
  function schedule(){
    clearTimeout(timer);
    if(!active||!inView||hover||paused||motion.matches||document.hidden||root.contains(document.activeElement)||pool.length<=count())return;
    timer=setTimeout(()=>{if(canRotate())move(count());else schedule()},12000);
  }
  function render(){
    for(const card of cards)unmount(card);
    cards=[];
    const fragment=document.createDocumentFragment();
    showcase.replaceChildren();
    root.classList.toggle('is-single-product',pool.length===1);
    for(let offset=0;offset<count();offset++){
      const source=pool[(index+offset)%pool.length];
      const card=source.cloneNode(true);
      // Clones must start idle rather than inherit an in-flight preview snapshot.
      card.querySelectorAll('[data-transition-preview]').forEach(p=>p.replaceWith(window.TeacherTilesPresentationTransitions.preview(p.dataset.transitionPreview)));
      card.querySelectorAll('[data-effect-preview]').forEach(p=>p.replaceWith(window.TeacherTilesTileEffects.preview(p.dataset.effectPreview)));
      card.hidden=false;card.classList.remove('shop-filter-hidden','is-shop-highlighted','is-purchasing');
      card.classList.add('shop-library-card');
      card.classList.toggle('shop-library-card--showcase',offset===0);
      card.classList.toggle('shop-library-card--medium',offset>0);
      card.style.setProperty('--library-accent',accents[source.closest('[data-shop-page]').dataset.shopPage]);
      card.style.setProperty('--library-order',offset);
      card.querySelectorAll('[id]').forEach(node=>{if(!node.closest('svg'))node.removeAttribute('id')});
      mount(card);cards.push(card);
      if(offset===0)showcase.append(card);else fragment.append(card);
    }
    shelves.replaceChildren(fragment);
    sync();
    counter.textContent=pool.length?`${index+1} / ${pool.length} cosmetics`:'Your collection is complete';
    root.querySelector('.shop-library-empty').hidden=pool.length>0;
    root.querySelectorAll('[data-library-step]').forEach(button=>button.disabled=pool.length<=count());
    pause.disabled=pool.length<=count()||motion.matches;
    pause.setAttribute('aria-pressed',String(paused||motion.matches));
    pause.setAttribute('aria-label',paused||motion.matches?'Resume featured rotation':'Pause featured rotation');
    pause.innerHTML=paused||motion.matches?'<svg viewBox="0 0 24 24"><path d="m9 5 10 7-10 7Z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>';
    schedule();
  }
  function move(amount){if(!pool.length)return;index=(index+amount+pool.length)%pool.length;render()}
  function select(value){
    filter=value;pool=catalog.filter(source=>filter==='all'||(source.closest('[data-shop-page]').dataset.shopPage===filter||filter==='presentation-themes'&&source.closest('[data-shop-page]').dataset.shopPage==='presentation-transitions'));index=0;
    filters.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.libraryFilter===filter)));
    render();
  }
  for(const [value,label] of categories){
    const button=document.createElement('button');button.type='button';button.dataset.libraryFilter=value;button.textContent=label;
    button.addEventListener('click',()=>select(value));filters.append(button);
  }
  root.querySelectorAll('[data-library-step]').forEach(button=>button.addEventListener('click',()=>move(Number(button.dataset.libraryStep)*count())));
  pause.addEventListener('click',()=>{paused=!paused;pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume featured rotation':'Pause featured rotation');pause.innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="m9 5 10 7-10 7Z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>';schedule()});
  root.addEventListener('pointerenter',()=>{hover=true;schedule()});root.addEventListener('pointerleave',()=>{hover=false;schedule()});
  root.addEventListener('focusin',schedule);root.addEventListener('focusout',()=>queueMicrotask(schedule));
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>{paused=motion.matches;render()});
  // The drawer can change the shelf width without a window resize.
  new ResizeObserver(([entry])=>{
    const width=entry.contentRect.width;
    if(!width)return;
    const next=width>=630?3:2;
    if(next===columns)return;
    columns=next;
    shelves.style.setProperty('--shelf-columns',columns);
    render();
  }).observe(shelves);
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;schedule()},{threshold:.25}).observe(root);
  return {
    refresh(){
      const owned=new Set(window.TeacherTilesAccount?.state?.ownedProductIds||[]);
      const signature=JSON.stringify(sources.map(s=>[s.dataset.shopProduct,s.dataset.shopPrice,owned.has(s.dataset.shopProduct),s.querySelector('p')?.textContent]));
      if(signature===catalogSignature){sync();schedule();return;}catalogSignature=signature;
      // Interleave categories so smaller collections get seen alongside large catalogs.
      const groups=categories.slice(1).map(([category])=>{
        const list=sources.filter(source=>(source.closest('[data-shop-page]').dataset.shopPage===category||category==='presentation-themes'&&source.closest('[data-shop-page]').dataset.shopPage==='presentation-transitions')&&!owned.has(source.dataset.shopProduct));
        for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list;
      });
      catalog=[];for(let row=0;groups.some(list=>row<list.length);row++)for(const list of groups)if(list[row])catalog.push(list[row]);
      select(filter);
    },
    setActive(value){active=value;schedule()}
  };
}
