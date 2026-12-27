(() => {
  'use strict';
  if(window.TeacherTilesGeography)return;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icons={
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4',close:'M5 5l14 14M19 5 5 19',
    grid:'M3 3H21V21H3ZM9 3V21M15 3V21M3 9H21M3 15H21',
    minus:'M5 12h14',plus:'M5 12h14M12 5v14',
    sort:'M5 3v18m-3-4 3 4 3-4M11 5h4m-4 6h7m-7 6h10'
  };
  const button=(key,title,label,on,disabled=false)=>`<button type="button" class="board-tool-button" data-act="${key}" title="${title}" aria-label="${title}" ${disabled?'disabled':''} ${on===undefined?'':'aria-pressed="'+on+'"'}>${label??`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`}</button>`;
  const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path=(d,c,w)=>`<path d="${d}" ${w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"':'fill="'+c+'"'}/>`;
  const labs={timeline,globe,communitybuilder};
  function build(m,type,data,live){
    const root=m.querySelector('.geo-surface'),bar=m.querySelector('.board-tool-actions');
    const state=v=>window.TeacherTilesTemplateContract.getGeographyState(type,v);
    const s=state(data);
    const changed=()=>notifyBoardChanged(type);
    const tool=labs[type](s,root,bar,changed,live);
    tool.render();
    if(!live)return;
    window.TeacherTilesActivities?.setup(m);
    const click=e=>{
      const b=e.target.closest('[data-act]');
      if(!b||b.disabled)return;
      const key=b.dataset.act;
      tool.act(key);
      if(!e.detail&&!b.isConnected)m.querySelector('[data-act="'+key+'"]')?.focus({preventScroll:true});
    };
    bar.addEventListener('click',click);
    root.addEventListener('click',click);
    m._boardGetState=()=>structuredClone(s);
    m._boardSetState=v=>{Object.assign(s,state(v));tool.restore?.();tool.render()};
    const cleanup=m._cleanup,deactivate=m._deactivate;
    m._deactivate=()=>{tool.cancel?.();deactivate?.()};
    m._cleanup=()=>{tool.destroy?.();cleanup?.()};
  }

  function illustration(ev,i){
    if(ev.image)return `<img draggable="false" src="${ev.image}" alt="">`;
    const art=[
      circle(70,50,28,'#ffffff8c')+`<text x="70" y="60" text-anchor="middle" font-size="29" font-weight="800" fill="#344768">${i+1}</text>`,
      path('M54 43L124 72M52 51L104 91M56 40L130 53','#becfea',2)+circle(53,41,24,'#91b3d6')+circle(50,37,20,'#d0e2fa')+circle(43,31,7,'white'),
      circle(70,50,37,'#f9f7e4')+rect(27,38,86,25,8,'#ef8650')+rect(37,28,66,45,22,'#f5b458')+rect(43,32,54,37,18,'#203450')+path('M51 49Q54 39 65 39','white',4)+rect(58,76,24,5,2,'#a9b5ce'),
      circle(70,181,134,'#e1e2ed')+circle(26,89,13,'#b4bfd4')+circle(88,73,8,'#b4bfd4')+path('M60 19V71','#8a9cb5',4)+path('M60 19Q71 13 82 19T106 18V42Q94 47 82 42T60 42','#f17360'),
      circle(70,214,153,'#d97750')+rect(34,44,72,22,5,'#ffdfac')+rect(30,39,80,8,2,'#a2cbe4')+path('M88 40V24','#e9edf9',5)+rect(78,17,21,10,3,'#fff')+repeat(3,k=>circle(42+k*28,68,11,'#233655')+circle(42+k*28,68,5,'#a8b3c5'))
    ];
    return `<svg viewBox="0 0 140 100" aria-hidden="true">${ev.art?rect(0,0,140,100,10,'#192e52')+repeat(21,k=>circle(7+k*71%128,6+k*k*11%88,k%2?1:1.5,'#ffffffa8')):''}${art[ev.art]}</svg>`;
  }
  function dateValue(date){
    const v=date.trim().toUpperCase();
    const year=v.match(/^(\d{1,6})\s*(BC|BCE|AD|CE)?$/);
    if(year)return Number(year[1])*(year[2]?.startsWith('B')?-1:1)*10000;
    const iso=v.match(/^(\d{1,4})-(\d{1,2})(?:-(\d{1,2}))?$/);
    if(iso)return Number(iso[1])*10000+Number(iso[2])*100+Number(iso[3]||0);
    const d=new Date(v+' UTC');
    return /\d{4}/.test(v)&&Number.isFinite(+d)?d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate():NaN;
  }

  function timeline(s,root,bar,changed,live){
    let offset=0,selected=-1,draft=null,drag=null,warning='',previous=null;
    const list=()=>s.events.slice(offset,offset+3).map((ev,n)=>{
      const i=offset+n;
      return `<button class="geo-event" type="button" data-event="${i}" style="--accent:var(--map-${i%4})">
        <span>${escape(ev.date)}</span><i></i><div>${illustration(ev,i)}</div><b>${escape(ev.title)}</b>
      </button>`;
    }).join('');
    const empty=()=>`<div class="geo-empty">${pathIcon()}${button('add','Add Event','Add Event')}</div>`;
    function pathIcon(){
      return `<svg viewBox="0 0 180 84">${path('M13 44H167M42 44V19M90 44V68M138 44V19','#92acce',4)}
        ${[42,90,138].map((x,i)=>circle(x,44,6,'#7190b7')+rect(x-16,i===1?60:6,32,21,6,['#83b1fa','#ffbb81','#60c7a0'][i])).join('')}</svg>`;
    }
    function render(){
      const count=s.events.length;
      offset=clamp(offset,0,Math.max(0,count-3));
      if(draft){
        root.innerHTML=`<div class="geo-form">
          <label>Date<input maxlength="28" name="date" placeholder="Year or date" value="${escape(draft.date)}"></label>
          <label>Event<input maxlength="68" name="title" placeholder="Event title" value="${escape(draft.title)}"></label>
          <label class="geo-wide">Details<textarea name="details" maxlength="500" placeholder="What happened?">${escape(draft.details)}</textarea></label>
          <div class="geo-wide geo-upload"><label class="board-tool-button">Choose Image<input type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
          <div class="geo-thumb"></div>${button('remove','Remove Image','Remove')}<span role="status"></span></div></div>`;
        bar.innerHTML=button('cancel','Cancel','Cancel')+button('save','Save Event','Save');
        thumbnail();root.querySelector('input').focus({preventScroll:true});return;
      }
      if(selected>=0){
        const e=s.events[selected];
        root.innerHTML=`<div class="geo-detail" style="--accent:var(--map-${selected%4})">
          <div>${illustration(e,selected)}</div><article><span>${escape(e.date)}</span><strong>${escape(e.title)}</strong><p>${escape(e.details)}</p></article>
          ${button('close','Back to Timeline')}</div>`;
        bar.innerHTML=button('back','Previous Event',undefined,undefined,selected===0)+button('next','Next Event',undefined,undefined,selected===count-1)+
          button('edit','Edit Event')+button('trash','Delete Event');return;
      }
      root.innerHTML=count?`<div class="geo-events">${list()}</div>
        <div class="geo-pager">${button('back','Earlier Events',undefined,undefined,!offset)}
        <span role="status">${warning||`${offset+1}–${Math.min(count,offset+3)} of ${count}`}</span>
        ${button('next','Later Events',undefined,undefined,offset+3>=count)}</div>`:empty();
      bar.innerHTML=(previous?button('undo','Undo Last Change'):'' )+
        (count?button('sort','Sort by Date',undefined,undefined,count<2)+button('add','Add Event','+ Event',undefined,count>=32):'');
    }
    function thumbnail(){
      root.querySelector('.geo-thumb').innerHTML=draft.image||draft.art?illustration(draft,0):'';
      bar.querySelector('[data-act=save]').disabled=!!draft.loading;
      root.querySelector('[data-act=remove]').hidden=!draft.image&&!draft.art;
    }
    async function upload(file){
      if(!file||!draft)return;
      const target=draft,token=Symbol();
      target.loading=token;thumbnail();
      const status=root.querySelector('[role=status]');
      status.textContent='Loading…';
      try{
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16000000)throw Error();
        const bitmap=await createImageBitmap(file);
        const canvas=document.createElement('canvas'),scale=Math.min(1,560/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        if(draft!==target||target.loading!==token)return;
        const image=canvas.toDataURL('image/webp',.76);
        const used=s.events.reduce((n,e,i)=>n+(i===selected?0:e.image.length),0);
        if(used+image.length>320000){status.textContent='Image limit reached. Remove a picture first.';return}
        target.image=image;target.art=0;status.textContent='';
      }catch{status.textContent='Choose a PNG, JPEG or WebP up to 16 MB.'}
      finally{if(draft===target&&target.loading===token){delete target.loading;thumbnail()}}
    }
    function record(){previous=s.events.slice()}
    function reorder(from,to){
      if(to<0||to>=s.events.length||from===to)return;
      record();s.events.splice(to,0,...s.events.splice(from,1));
      offset=clamp(offset,to-2,to);render();changed();
    }
    function act(k){
      warning='';
      switch(k){
        case 'add':draft={title:'',date:'',details:'',image:'',art:0};break;
        case 'edit':draft={...s.events[selected]};break;
        case 'remove':delete draft.loading;draft.image='';draft.art=0;thumbnail();return;
        case 'cancel':draft=null;break;
        case 'save':{
          if(!draft||draft.loading)return;
          for(const name of ['date','title','details'])draft[name]=root.querySelector('[name="'+name+'"]').value.trim().normalize('NFKC');
          if(!draft.title||!draft.date){root.querySelector('[role=status]').textContent='Enter a date and event title.';return}
          record();const i=selected<0?s.events.length:selected;
          s.events[i]=draft;offset=clamp(offset,i-2,i);draft=null;selected=-1;changed();break;
        }
        case 'sort':
          if(s.events.some(ev=>!Number.isFinite(dateValue(ev.date))))warning='Use years or YYYY-MM-DD';
          else{record();s.events.sort((a,b)=>dateValue(a.date)-dateValue(b.date));offset=0;changed()}
          break;
        case 'undo':s.events=previous;previous=null;changed();break;
        case 'trash':record();s.events.splice(selected,1);selected=-1;changed();break;
        case 'close':offset=clamp(offset,selected-2,selected);selected=-1;break;
        case 'back':case 'next':{
          const d=k==='next'?1:-1;
          if(selected<0)offset+=d;else selected+=d;
          break;
        }
      }
      render();
    }
    if(live){
      root.addEventListener('change',e=>{if(e.target.files)upload(e.target.files[0])});
      root.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&(draft||selected>=0)){e.stopPropagation();act(draft?'cancel':'close');return}
        if(!e.target.hasAttribute('data-event')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const i=+e.target.dataset.event,j=clamp(i+(e.key==='ArrowRight'?1:-1),0,s.events.length-1);
        reorder(i,j);root.querySelector('[data-event="'+j+'"]')?.focus();
      });
      root.addEventListener('click',e=>{
        if(e.detail||e.target.dataset.event==null)return;
        selected=+e.target.dataset.event;render();
      });
      root.addEventListener('pointerdown',e=>{
        const card=e.target.closest('[data-event]');
        if(!card||!e.isPrimary||e.button)return;
        e.stopPropagation();e.preventDefault();bringToFront(root.closest('.module'));
        drag={card,start:e.clientX,i:+card.dataset.event,pointer:e.pointerId};
        root.setPointerCapture(e.pointerId);
      });
      root.addEventListener('pointermove',e=>{
        if(drag?.pointer!==e.pointerId)return;
        const dx=e.clientX-drag.start;
        if(Math.abs(dx)<5&&!drag.moved)return;
        const r=drag.card.getBoundingClientRect();
        drag.moved=true;
        drag.card.style.transform=`translateX(${dx*drag.card.offsetWidth/r.width}px)`;
        drag.card.style.zIndex=3;
        const b=root.getBoundingClientRect();
        drag.to=e.clientX<b.left+10?offset-1:e.clientX>b.right-10?offset+3:
          offset+clamp(Math.floor((e.clientX-b.left)/b.width*Math.min(3,s.events.length)),0,2);
      });
      for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,e=>{
        if(drag?.pointer!==e.pointerId)return;
        const d=drag;drag=null;d.card.style.transform='';d.card.style.zIndex='';
        if(name!=='pointerup')return;
        if(d.moved)reorder(d.i,d.to);else{selected=d.i;render()}
      });
    }
    return {render,act,restore(){previous=draft=drag=null;offset=0;selected=-1;warning=''},destroy(){draft=null}};
  }

  const rad=Math.PI/180;
  function unit(lon,lat){
    const a=lon*rad,b=lat*rad;
    return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];
  }
  // Decode the local World Map topology once, keeping unit vectors for fast rotation.
  let earth;
  function countries(topology){
    const {scale,translate}=topology.transform;
    const arcs=topology.arcs.map(line=>{
      let x=0,y=0;
      return line.map(([dx,dy])=>unit((x+=dx)*scale[0]+translate[0],(y+=dy)*scale[1]+translate[1]));
    });
    return topology.objects.countries.geometries.map((g,i)=>{
      const polygons=g.type==='Polygon'?[g.arcs]:g.arcs;
      const rings=polygons.flat().map(ring=>ring.flatMap(n=>n<0?arcs[-n-1].slice().reverse():arcs[n]));
      const biggest=rings.reduce((a,b)=>a.length>b.length?a:b);
      const sum=biggest.reduce((a,p)=>a.map((v,k)=>v+p[k]),[0,0,0]);
      const center=sum.map(v=>v/Math.hypot(...sum));
      return {rings,center,name:g.properties.name,i,size:biggest.length};
    }).sort((a,b)=>b.size-a.size);
  }
  const continents=[['Africa',19,8],['South America',-57,-12],['North America',-100,46],['Europe',17,53],['Asia',90,44],['Australia',134,-26],['Antarctica',10,-84]];
  const oceans=[['Atlantic',-36,9],['Pacific',-150,0],['Indian',78,-19],['Arctic',20,83],['Southern',6,-63]];
  const lines=Array.from({length:17},(_,i)=>Array.from({length:181},(_,j)=>i<12?unit(i*30,j-90):unit(j*2,i*30-420)));
  function globe(s,root,bar,changed,live){
    let data,frame,dead,drag,shapes=[];
    const css=getComputedStyle(document.documentElement);
    const color=key=>css.getPropertyValue('--geo-'+key).trim();
    const greens=Array.from({length:7},(_,i)=>color('land-'+i));
    const [top,middle,bottom,coast,selected,polar]=['sea-top','sea-middle','sea-bottom','coast','selected-land','polar'].map(color);
    root.innerHTML='<canvas tabindex="0" aria-label="Drag to spin Earth, tap a country or use arrow keys"></canvas><output aria-live="polite"></output>';
    const canvas=root.firstChild,output=root.lastChild,ctx=canvas.getContext('2d');
    function draw(){
      frame=0;
      if(!data||dead)return;
      const w=canvas.clientWidth||480,h=canvas.clientHeight||325,d=Math.min(2,devicePixelRatio||1);
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
      const cx=w/2,cy=h/2,r=Math.min(cx,cy)*[.95,1.42,2.25,3.6][s.zoom];
      const a=Math.cos(s.lon*rad),b=Math.sin(s.lon*rad),u=Math.cos(s.lat*rad),v=Math.sin(s.lat*rad);
      const point=([x,y,z])=>{
        const depth=b*x+a*z;
        return [cx+r*(a*x-b*z),cy+r*(v*depth-u*y),u*depth+v*y];
      };
      ctx.save();
      ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
      const sea=ctx.createLinearGradient(cx,cy-r,cx,cy+r);
      sea.addColorStop(0,top);sea.addColorStop(.6,middle);sea.addColorStop(1,bottom);
      ctx.fillStyle=sea;ctx.fill();ctx.clip();
      shapes=[];
      ctx.lineWidth=.72;ctx.strokeStyle=coast;ctx.lineJoin='round';
      for(const country of data){
        const shape=new Path2D();
        let shown=false;
        for(const ring of country.rings){
          const p=ring.map(point),start=p.findIndex(q=>q[2]>=0);
          if(start<0)continue;
          shown=true;
          let last=p[start],exit=null;
          shape.moveTo(last[0],last[1]);
          // Close the hidden portion along the horizon instead of drawing a chord across Earth.
          for(let i=1;i<=p.length;i++){
            const next=p[(start+i)%p.length];
            if((last[2]<0)!==(next[2]<0)){
              const t=last[2]/(last[2]-next[2]);
              const angle=Math.atan2(last[1]-cy+t*(next[1]-last[1]),last[0]-cx+t*(next[0]-last[0]));
              if(next[2]<0)exit=angle;
              else shape.arc(cx,cy,r,exit,angle,Math.sin(angle-exit)<0);
            }
            if(next[2]>=0)shape.lineTo(next[0],next[1]);
            last=next;
          }
          shape.closePath();
        }
        if(!shown)continue;
        ctx.fillStyle=country.name===s.place?selected:country.name==='Antarctica'?polar:greens[country.i%greens.length];
        ctx.fill(shape,'evenodd');ctx.stroke(shape);shapes.push([country,shape]);
      }
      if(s.grid){
        ctx.strokeStyle='#14507e55';ctx.lineWidth=.8;ctx.beginPath();
        for(const line of lines){
          let drawing=false;
          for(const p of line){
            const [x,y,z]=point(p);
            if(z>=0){if(drawing)ctx.lineTo(x,y);else ctx.moveTo(x,y)}
            drawing=z>=0;
          }
        }
        ctx.stroke();
      }
      const shade=ctx.createRadialGradient(cx-r*.22,cy-r*.25,r*.08,cx,cy,r);
      shade.addColorStop(0,'#ffffff25');shade.addColorStop(.73,'#174d7e03');shade.addColorStop(.98,'#0f428455');shade.addColorStop(1,'#cbf5ff9e');
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      const size=clamp(Math.min(cx,cy)*.085,11,26),boxes=[];
      ctx.font=`bold ${size}px Inter,system-ui,sans-serif`;ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.lineWidth=3;ctx.strokeStyle='#ffffffdf';ctx.fillStyle='#15385b';
      function label(name,p){
        const [x,y,z]=point(p);
        if(z<.18||y<size||y>h-size)return;
        const half=ctx.measureText(name).width/2+3;
        if(x<half||x+half>w||Math.hypot(Math.abs(x-cx)+half,Math.abs(y-cy)+size*.55)>r)return;
        if(boxes.some(([mx,my,l])=>Math.abs(x-mx)<half+l&&Math.abs(y-my)<size*1.35))return;
        boxes.push([x,y,half]);ctx.strokeText(name,x,y);ctx.fillText(name,x,y);
      }
      if(s.labels===2){for(const [c] of shapes)label(c.name,c.center)}
      else if(s.labels)for(const [name,x,y] of s.labels===1?continents:oceans)label(name,unit(x,y));
      ctx.restore();
    }
    const refresh=()=>{if(!frame&&!dead)frame=requestAnimationFrame(draw)};
    const labelIcon=i=>`<svg aria-hidden="true" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="13" fill="#9bd6fd"/>
      <path d="M4 12Q6 4 17 3L15 9L10 12L11 17L6 16ZM17 16L24 12L28 17L21 26L18 24Z" fill="#6fc09b" stroke="none"/>
      ${[
        '<path d="M6 6L26 26" stroke="#fff" stroke-width="5"/><path d="M6 6L26 26" stroke-width="2"/>',
        '<path d="M5 12H15M12 18H25M16 22H22" stroke-linecap="round" stroke-width="2.5"/>',
        '<path d="M7 12h5m1-4h4m3 8h5m-8 4h3m-9 3h3" stroke-width="2" stroke-linecap="round"/>',
        '<path d="M7 15q3-3 6 0t6 0t6 0M7 20q3-3 6 0t6 0t6 0" fill="none" stroke-linecap="round" stroke-width="2"/>'
      ][i]}
    </svg>`;
    function render(){
      bar.innerHTML=`<select data-choice="labels" aria-label="Globe Labels">${['No Labels','Continents','Countries','Oceans'].map((v,i)=>`<option value="${i}" ${i===s.labels?'selected':''}>${v}</option>`).join('')}</select>`+
        button('grid','Latitude and Longitude',undefined,s.grid)+button('minus','Zoom Out',undefined,undefined,!s.zoom)+button('plus','Zoom In',undefined,undefined,s.zoom===3)+button('reset','Reset Globe');
      if(live)window.TeacherTilesActivities?.selectors(bar,labelIcon);
      output.textContent=s.place;
      refresh();
    }
    function act(k){
      if(k==='grid')s.grid=!s.grid;
      if(k==='plus'||k==='minus')s.zoom=clamp(s.zoom+(k==='plus'?1:-1),0,3);
      if(k==='reset')Object.assign(s,window.TeacherTilesTemplateContract.getGeographyState('globe',{}));
      render();changed();
    }
    const resize=new ResizeObserver(refresh);
    if(live){
      resize.observe(canvas);
      let wheel=0,when=0;
      root.closest('.module').addEventListener('wheel',e=>{
        if(e.ctrlKey||!e.deltaY||e.target.closest('[popover],.tile-settings-panel'))return;
        e.preventDefault();e.stopPropagation();
        const now=performance.now();
        if(now-when>180||Math.sign(wheel)!==Math.sign(e.deltaY))wheel=0;
        when=now;wheel+=e.deltaY*(e.deltaMode?24:1);
        if(Math.abs(wheel)<42)return;
        const direction=wheel<0?1:-1;
        wheel=0;
        if(s.zoom+direction>=0&&s.zoom+direction<=3)act(direction>0?'plus':'minus');
      },{passive:false});
      const rotate=(x,y)=>{s.lon=((x+180)%360+360)%360-180;s.lat=clamp(y,-90,90);refresh()};
      bar.addEventListener('change',e=>{s.labels=+e.target.value;render();changed()});
      canvas.addEventListener('keydown',e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        rotate(s.lon+(e.key==='ArrowLeft'?-8:e.key==='ArrowRight'?8:0),s.lat+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0));changed();
      });
      canvas.onpointerdown=e=>{
        if(e.button||!e.isPrimary)return;
        e.stopPropagation();bringToFront(root.closest('.module'));
        const b=canvas.getBoundingClientRect();
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,lon:s.lon,lat:s.lat,rate:135/(Math.min(b.width,b.height)*[1,1.5,2.4,3.8][s.zoom])};
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const x=e.clientX-drag.x,y=e.clientY-drag.y;
        if(Math.hypot(x,y)<4&&!drag.moving)return;
        drag.moving=true;rotate(drag.lon-x*drag.rate,drag.lat+y*drag.rate);
      };
      canvas.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        if(!drag.moving){
          const b=canvas.getBoundingClientRect();
          const hit=shapes.find(([,shape])=>ctx.isPointInPath(shape,(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height,'evenodd'));
          s.place=hit?.[0].name||'';output.textContent=s.place;refresh();
        }
        drag=null;changed();
      };
      canvas.onlostpointercapture=()=>{drag=null};
    }
    const source=earth??=fetch('assets/world-countries-110m.json').then(r=>r.json()).then(countries);
    source.then(v=>{data=v;refresh()}).catch(()=>{earth=null;output.textContent='Map unavailable. Reopen to retry.'});
    return {render,act,restore(){drag=null},destroy(){dead=true;cancelAnimationFrame(frame);resize.disconnect()}};
  }

  const parts=['Grass','Road','House','School','Shops','Park','Water','Hospital','Fire Station','Library','Tower','Tree','Monument'];
  function road(cells,i){
    const w=i%10&&cells[i-1]===1,e=i%10!==9&&cells[i+1]===1,n=cells[i-10]===1,s=cells[i+10]===1;
    const horizontal=!w&&!e&&!n&&!s;
    const d=(w||horizontal?'M25 25H0':'')+(e||horizontal?'M25 25H50':'')+(n?'M25 25V0':'')+(s?'M25 25V50':'');
    return [30,24].map((width,k)=>`<path d="${d}" fill="none" stroke="${k?'#66758b':'#f8edd6'}" stroke-width="${width}"/>`+circle(25,25,width/2,k?'#66758b':'#f8edd6')).join('')+
      `<path d="${d}" fill="none" stroke="#ffe08b" stroke-width="2" stroke-dasharray="6 5" stroke-dashoffset="-4"/>`;
  }
  const bush=(x,y,r)=>circle(x,y+2,r,'#26795b')+circle(x,y,r,'#40ad70')+circle(x-1,y-1,r*.6,'#89d557');
  const shade=rect(6,37,39,8,4,'#407d5045');
  const tree=shade+rect(22,23,6,19,2,'#995939')+bush(25,18,14)+bush(15,26,8)+bush(34,27,8);
  const blue='#5285ac',cream='#fff6db',red='#da5444';
  const door=rect(21,30,8,12,1,blue);
  const windows=repeat(2,k=>rect(11+k*21,30,6,7,1,blue));
  const buildings=[
    '',road([],0),
    shade+rect(9,20,32,22,2,cream)+rect(33,11,5,12,1,'#a94c34')+path('M3 23L25 5 47 23Z',red)+path('M6 23H44','#ae3c35',3)+windows+door+bush(41,39,5),
    shade+rect(4,24,42,18,1,'#e5794f')+rect(2,21,46,5,1,'#405579')+repeat(4,k=>rect(7+11*k,30,4,7,1,cream))+rect(17,17,16,25,1,'#ffbc62')+path('M25 14V3',blue,2)+path('M25 2L38 5 25 9',red)+path('M13 20L25 10 37 20','#405579')+circle(25,23,5,'white')+path('M25 20V23H27',blue,1.5)+door,
    shade+rect(6,15,38,27,2,cream)+rect(10,10,30,9,2,'#389ea6')+rect(9,26,17,12,1,'#77c3de')+rect(29,26,10,16,1,blue)+repeat(7,k=>rect(4+6*k,17,6,9,2,k%2?'#fff3cc':'#f3695c')),
    path('M4 40Q29 38 28 25T46 8','#ffe8b0',6)+bush(14,17,11)+bush(27,13,8)+bush(39,36,8)+circle(7,29,2,'white')+circle(17,31,2,'#ffcd40'),
    rect(0,0,50,50,0,'#67c4ea')+path('M7 18q4 4 8 0t8 0M25 35q4 4 8 0t8 0','#b0eafa',2),
    shade+rect(4,20,42,22,2,'#f3f9fc')+rect(14,8,22,29,2,'white')+windows+door+path('M25 13V25M19 19H31',red,4),
    shade+rect(6,17,38,25,1,red)+rect(4,14,42,5,2,'#48556e')+rect(11,24,18,18,1,'#344565')+rect(13,26,14,14,2,'#ffce68')+rect(14,27,12,7,1,blue)+rect(32,24,8,13,1,cream)+circle(20,11,4,red),
    shade+rect(7,18,36,23,0,blue)+repeat(4,k=>rect(8+k*10,21,4,19,0,cream))+path('M2 20L25 5 48 20','#c6835c')+circle(25,14,3,cream)+rect(3,39,44,4,1,cream),
    shade+rect(10,6,23,36,1,'#4f709c')+repeat(9,k=>rect(14+k%3*6,10+Math.floor(k/3)*8,4,5,1,'#a5deff'))+rect(28,21,13,21,1,'#8ab7cf')+door+bush(40,39,4),
    tree,
    shade+rect(10,36,30,6,2,'#8b99ac')+rect(15,31,20,6,2,cream)+path('M18 31L21 10 25 3 29 10 32 31','#fffbe6')+path('M25 3L29 10 32 31H25','#c1cad2')
  ];
  function communitybuilder(s,root,bar,changed,live){
    let choice=1,group=0,drag,focus=0;
    const history=[];
    root.innerHTML='<svg class="geo-town" tabindex="0" role="application" aria-label="Town map. Use arrows to move and space to place." viewBox="0 0 500 300"></svg><div class="geo-tray"></div>';
    const map=root.firstChild,tray=root.lastChild;
    function paint(){
      map.innerHTML=repeat(60,i=>{
        const kind=s.cells[i],x=i%10,y=Math.floor(i/10);
        return `<g transform="translate(${50*x} ${50*y})"><title>${parts[kind]}</title>
          ${rect(0,0,50.5,50.5,0,(x+y)%2?'#b6df93':'#bce59c')}
          ${kind===1?road(s.cells,i):buildings[kind]}
          ${s.grid?'<rect x=".5" y=".5" width="49" height="49" stroke="#48864744" stroke-dasharray="3 3" fill="none"/>':''}</g>`;
      })+`<rect class="geo-target" x="${focus%10*50+2}" y="${Math.floor(focus/10)*50+2}" width="46" height="46" rx="6" fill="#ffffff55" stroke="#236fe2" stroke-width="3"/>`;
      const target=drag?drag.to:-1;
      if(target>=0&&drag.kind&&(!drag.move||target!==drag.from))map.innerHTML+=`<g opacity=".8" transform="translate(${target%10*50} ${Math.floor(target/10)*50})">${buildings[drag.kind]}</g>`;
    }
    function render(){
      paint();
      tray.innerHTML=repeat(6,i=>{
        const k=group*6+i+1;
        return `<button data-part="${k}" type="button" aria-pressed="${choice===k}" title="${parts[k]}"><svg viewBox="0 0 50 50" aria-hidden="true">${buildings[k]}</svg>${parts[k]}</button>`;
      });
      bar.innerHTML=button('group','Change Pieces',group?'Basics':'Landmarks')+
        button('erase','Eraser','Erase',choice===0)+button('grid','Show Grid',undefined,s.grid)+button('undo','Undo',undefined,undefined,!history.length)+button('trash','Clear Map',undefined,undefined,!s.cells.some(Boolean));
    }
    function finish(before){
      if(before.some((v,i)=>s.cells[i]!==v)){
        history.push(before);
        if(history.length>50)history.shift();
        changed();
      }
      render();
    }
    function act(k){
      if(k==='group'){group=1-group;choice=group*6+1}
      if(k==='erase')choice=choice===0?group*6+1:0;
      if(k==='grid'){s.grid=!s.grid;changed()}
      if(k==='undo'&&history.length){s.cells=history.pop();changed()}
      if(k==='trash'){const before=s.cells.slice();s.cells.fill(0);finish(before);return}
      render();
    }
    function cell(e){
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse());
      return p.x>=0&&p.x<500&&p.y>=0&&p.y<300?Math.floor(p.x/50)+10*Math.floor(p.y/50):-1;
    }
    function cancel(){
      if(drag){root.classList.remove('activity-deleting','activity-moving');s.cells=drag.before;drag=null;paint()}
    }
    if(live){
      tray.onclick=e=>{
        const b=e.target.closest('[data-part]');
        if(b&&!e.detail){choice=+b.dataset.part;render();map.focus()}
      };
      map.onkeydown=e=>{
        const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-10,ArrowDown:10}[e.key];
        if(!d&&![' ','Enter','Backspace','Delete'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        if(d){focus=clamp(focus+d,0,59);paint();return}
        const before=s.cells.slice();s.cells[focus]=['Backspace','Delete'].includes(e.key)?0:choice;finish(before);
      };
      root.onpointerdown=e=>{
        if(e.button||!e.isPrimary)return;
        const b=e.target.closest('[data-part]'),from=cell(e);
        if(!b&&from<0)return;
        e.preventDefault();e.stopPropagation();bringToFront(root.closest('.module'));
        if(b){choice=+b.dataset.part;render()}
        const move=!b&&choice&&s.cells[from]!==0;
        drag={id:e.pointerId,from,to:from,move,kind:move?s.cells[from]:choice,before:s.cells.slice(),brush:!move&&!b&&[0,1,6,11].includes(choice)};
        if(drag.brush)s.cells[from]=choice;
        root.setPointerCapture(e.pointerId);paint();
      };
      root.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const next=cell(e),prev=drag.to;
        if(prev===next)return;
        drag.to=next;
        if(drag.brush&&next>=0){
          if(prev>=0&&Math.floor(prev/10)===Math.floor(next/10))s.cells.fill(choice,Math.min(next,prev),Math.max(next,prev)+1);
          if(prev>=0&&prev%10===next%10)for(let i=Math.min(prev,next);i<=Math.max(prev,next);i+=10)s.cells[i]=choice;
          s.cells[next]=choice;
        }
        if(drag.move){
          root.classList.add('activity-moving');
          s.cells[drag.from]=next===drag.from?drag.kind:0;
          root.classList.toggle('activity-deleting',next<0);
        }
        paint();
      };
      root.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        const {before,move,kind,from}=drag,to=cell(e);
        drag=null;root.classList.remove('activity-deleting','activity-moving');
        if(move&&from!==to)s.cells[from]=to<0?0:before[to];
        if(to>=0){focus=to;s.cells[to]=move?kind:choice}
        finish(before);
        if(to>=0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
          map.children[to].animate([{opacity:.4},{opacity:1}],{duration:185});
      };
      root.onlostpointercapture=cancel;
    }
    return {render,act,cancel,restore(){history.length=0;drag=null}};
  }
  window.TeacherTilesGeography={setup:(m,type)=>build(m,type,null,true),render:(m,type,data)=>build(m,type,data,false)};
})();

;
(() => {
  'use strict';
  if(window.TeacherTilesClassroom)return;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icons={
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4',close:'M5 5l14 14M19 5 5 19',
    grid:'M3 3H21V21H3ZM9 3V21M15 3V21M3 9H21M3 15H21',
    minus:'M5 12h14',plus:'M5 12h14M12 5v14',
    freeze:'M7 4v16M17 4v16',rotate:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    stop:'M5 5h14v14H5Z', play:'M6 3l14 9L6 21Z',
    camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
    sort:'M5 3v18m-3-4 3 4 3-4M11 5h4m-4 6h7m-7 6h10'
  };
  const button=(key,title,label,on,disabled=false)=>`<button type="button" class="board-tool-button" data-act="${key}" title="${title}" aria-label="${title}" ${disabled?'disabled':''} ${on===undefined?'':'aria-pressed="'+on+'"'}>${label??`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`}</button>`;
  const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path=(d,c,w)=>`<path d="${d}" ${w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"':'fill="'+c+'"'}/>`;
  const labs={stationrotation,firstthen:cards,materialsneeded:cards,mustdomaydo:cards,documentcamera,choiceboard:pictureBoard,communicationboard:pictureBoard,popits,texttospeech};
  function build(m,type,data,live){
    const root=m.querySelector('.wid-surface'),bar=m.querySelector('.board-tool-actions');
    const state=v=>window.TeacherTilesTemplateContract.getClassroomState(type,v);
    const s=state(data);
    const changed=()=>notifyBoardChanged(type);
    const tool=labs[type](s,root,bar,changed,live,type,m);
    tool.render();
    if(!live)return;
    window.TeacherTilesActivities?.setup(m);
    const click=e=>{
      const b=e.target.closest('[data-act]');
      if(!b||b.disabled)return;
      const key=b.dataset.act;
      tool.act(key,b);
      if(!e.detail&&!b.isConnected){
        const selector='[data-act="'+key+'"]'+(b.dataset.index?'[data-index="'+b.dataset.index+'"]':'');
        const target=m.querySelector(selector+':not(:disabled)')||m.querySelector('.wid-editor input,textarea')||bar.querySelector('button:not(:disabled)');
        target?.focus({preventScroll:true});
      }
    };
    bar.addEventListener('click',click);
    root.addEventListener('click',click);
    const syncTimer=type==='stationrotation'?window.TeacherTilesActivities?.setting(m,'Show Timer',()=>s.timed,value=>{
      tool.cancel();s.timed=value;tool.render();changed();
    }):null;
    m._boardGetState=()=>structuredClone(tool.snapshot?.()??s);
    m._boardSetState=v=>{tool.restore?.();Object.assign(s,state(v));syncTimer?.();tool.render()};
    const cleanup=m._cleanup,deactivate=m._deactivate;
    m._deactivate=()=>{tool.cancel?.();deactivate?.()};
    m._cleanup=()=>{tool.destroy?.();cleanup?.()};
  }

  const pictures=['Pencil','Book','Notebook','Scissors','Glue Stick','Ruler','Crayons','Folder','Dice','Computer','Headphones','Backpack','Paint','Break','Clock','Star','Yes','No','Help','Water','Bathroom','Snack','More','Stop','Quiet','Me','I Want','All Done'];
  const ink='#344967',yellow='#ffc452',blue='#70acf9',green='#67cfab',red='#ff8175',white='#fff';
  const strokes=(d,c=ink,w=3)=>path(d,c,w);
  const flip=(angle,body)=>`<g transform="rotate(${angle} 32 32)">${body}</g>`;
  const graphics=[
    flip(40,rect(24,4,16,45,3,yellow)+rect(24,4,16,10,3,red)+rect(24,13,16,5,0,'#d6e3f2')+path('M24 49h16l-8 12Z','#ffe6c2')+strokes('M32 23v20','#fff0af',4)+path('M29 57h6l-3 5Z',ink)),
    rect(3,14,58,40,4,blue)+path('M7 10Q20 6 32 15Q44 6 57 10V48Q43 44 32 52Q20 44 7 48Z','#fff9eb')+strokes('M32 15V51M13 21l12 2m-12 6 12 2m14-8 12-2M39 31l12-2','#91adcd',2),
    rect(10,5,44,54,5,green)+rect(17,5,4,54,0,'#37ab8d')+rect(25,15,23,15,2,white)+strokes('M29 21h15M29 25h9','#92a9c5',2)+repeat(5,i=>rect(6,11+i*10,9,3,1,ink)),
    path('M13 5Q20 3 24 10L46 46 38 48Z','#acc1dc')+path('M51 5Q44 3 40 10L18 46 26 48Z','#e0e9f2')+circle(32,33,3,ink)+[19,45].map(x=>circle(x,49,11,red)+circle(x,49,5,white)).join(''),
    rect(19,13,26,44,5,'#faf9ed')+rect(18,5,28,18,4,yellow)+rect(19,30,26,19,2,blue)+rect(18,52,28,7,2,yellow)+circle(32,39,5,white),
    flip(43,rect(21,3,22,58,3,yellow)+repeat(9,i=>strokes(`M22 ${9+i*5.5}h${i%2?5:10}`,ink,2))),
    [red,yellow,green,blue].map((c,i)=>`<g transform="translate(${6+13*i},${[4,0,5,2][i]})">${path('M0 16L6 4 12 16V54H0Z',c)+rect(0,22,12,23,0,'#ffffff69')+rect(0,19,12,3,0,ink)+rect(0,45,12,3,0,ink)}</g>`).join(''),
    path('M4 51V11H25L31 17H58V51Z','#e89538')+rect(10,20,44,26,2,white)+path('M4 52L9 25H61L56 52Z',yellow),
    flip(-13,rect(10,10,44,44,9,red)+[20,44].map(x=>circle(x,20,4,white)+circle(x,44,4,white)).join('')+circle(32,32,4,white)),
    rect(7,9,50,37,4,ink)+rect(11,13,42,29,2,'#94d9fc')+path('M7 46H57L62 53H2Z','#9cafcc')+rect(23,47,18,3,1,white),
    strokes('M10 39V27a22 22 0 0 1 44 0v12',ink,6)+rect(4,30,17,25,7,blue)+rect(43,30,17,25,7,blue),
    rect(24,3,16,13,6,ink)+rect(11,10,42,49,14,red)+rect(16,32,32,22,6,yellow)+strokes('M19 39h26',ink)+rect(26,17,12,9,2,white),
    path('M56 32C71 11 28-5 12 15S13 61 32 57C50 53 26 37 43 37Q51 39 56 32','#ffd6a0')+circle(18,23,5,red)+circle(32,15,5,blue)+circle(46,21,5,green)+circle(19,40,5,yellow),
    circle(32,32,27,yellow)+circle(23,26,3,ink)+circle(41,26,3,ink)+strokes('M20 37Q32 51 44 37',ink,4),
    circle(32,32,27,blue)+circle(32,32,22,white)+strokes('M32 16V32L44 37',ink,4),
    path('M32 3L41 21 61 25 46 39 50 59 32 49 14 59 18 39 3 25 23 21Z',yellow)+strokes('M24 31h.1M40 31h.1M27 37Q32 42 37 37',ink),
    circle(32,32,27,green)+strokes('M17 32l10 10 20-22',white,7),
    circle(32,32,27,red)+strokes('M21 21l22 22M43 21L21 43',white,7),
    path('M4 24Q4 6 22 6H43Q60 6 60 24V36Q60 50 44 50H28L14 60V49Q4 46 4 34Z',blue)+strokes('M24 22C25 11 45 14 40 24Q38 27 32 30V32',white,5)+circle(32,41,3,white),
    path('M32 3C24 17 11 31 11 40A21 21 0 0 0 53 40C53 30 40 16 32 3','#56baf6')+strokes('M20 38Q18 46 27 51',white,4),
    rect(9,5,24,30,4,'#8bbbea')+rect(14,9,9,4,2,white)+path('M11 34H55Q55 47 39 50L43 59H16L21 48Q11 43 11 34','#c0dafa')+rect(9,28,49,7,3,ink),
    path('M32 20C-2 2 5 55 24 58L32 56 40 58C59 55 66 2 32 20',red)+strokes('M32 20L29 7',ink,4)+path('M32 14Q35 2 49 5Q47 17 32 14',green)+strokes('M19 26L16 32',white,4),
    circle(32,32,27,'#9c91ef')+strokes('M32 17V47M17 32H47',white,7),
    path('M20 4H44L60 20V44L44 60H20L4 44V20Z','#ec6051')+rect(14,27,36,10,3,white),
    path('M5 24H15L31 11V53L15 40H5Z',blue)+strokes('M43 24L57 40M43 40L57 24',ink,5),
    circle(32,19,14,'#eeac6b')+path('M6 59Q6 36 32 36Q58 36 58 59Z',blue),
    path('M32 56C8 40 1 26 8 15Q19 2 32 18Q45 2 56 15C63 26 56 40 32 56','#ee729a'),
    rect(9,6,46,52,8,'#47b893')+strokes('M19 32l9 10 18-21',white,6)
  ];
  const pic=i=>`<svg aria-hidden="true" class="wid-pic" viewBox="0 0 64 64" stroke-linejoin="round">${graphics[i]}</svg>`;
  const saveBar=()=>button('cancel','Cancel','Cancel')+button('save','Save','Save');
  const editBar=()=>button('reset','Reset Checks')+button('edit','Edit','Edit');
  function cards(s,root,bar,changed,live,type){
    const pair=type==='firstthen',supplies=type==='materialsneeded',lists=pair||supplies?['items']:['items','extra'];
    let draft,section,active;
    function render(){
      if(draft){editor();return}
      const item=(row,i,key)=>`<button type="button" class="wid-item" data-act="check" data-key="${key}" data-index="${i}" aria-pressed="${row.done}">
        ${pair?`<strong>${i?'Then':'First'}</strong>`:''}${pic(row.icon)}<span>${escape(row.label)}</span><i aria-hidden="true"></i></button>`;
      const list=k=>s[k].map((r,i)=>item(r,i,k)).join('')||button('edit','Edit','+ Add');
      const count=s.items.length;
      if(pair)root.innerHTML=`<div class="wid-pair">${list('items')}</div>`;
      else if(supplies){
        const cols=count<=2?Math.max(1,count):count<=4?2:count<=6?3:4;
        root.innerHTML=`<div class="wid-supplies" style="--cols:${cols};--rows:${Math.ceil(count/cols)||1}">${list('items')}</div>`;
      }else root.innerHTML=`<div class="wid-lists">${lists.map((k,i)=>`<section><strong>${i?'May Do':'Must Do'}</strong><div>${list(k)}</div></section>`).join('')}</div>`;
      bar.innerHTML=editBar();
    }
    function editor(){
      const arr=draft[section],item=arr[active];
      root.innerHTML=`<div class="wid-editor">
        <div class="wid-rows">${lists.length===2?button('switch','Switch Task List',section==='items'?'Must Do ⇄':'May Do ⇄'):''}
        ${arr.map((r,i)=>`<button type="button" data-act="row" data-index="${i}" aria-pressed="${i===active}">${pic(r.icon)}<span>${pair?(i?'Then':'First'):escape(r.label)||'New Item'}</span></button>`).join('')}
        ${pair?'':button('add','Add Item','+ Add',undefined,arr.length>=(supplies?16:12))}</div>
        ${item?`<div class="wid-fields"><div><input aria-label="Item Name" maxlength="60" placeholder="Type a label" value="${escape(item.label)}">${pair?'':button('trash','Remove Item')}</div>
          <div class="wid-pictures">${repeat(16,i=>`<button type="button" data-act="picture" data-index="${i}" title="${pictures[i]}" aria-label="${pictures[i]}" aria-pressed="${i===item.icon}">${pic(i)}</button>`)}</div></div>`:'<b>Add an item to begin</b>'}</div>`;
      bar.innerHTML=saveBar();
      const input=root.querySelector('input');
      if(input)input.oninput=()=>{
        item.label=input.value;item.done=false;
        if(!pair)root.querySelector('.wid-rows [aria-pressed=true] span').textContent=item.label||'New Item';
      };
      root.querySelector('.wid-rows [aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    }
    function act(k,b){
      const i=Number(b.dataset.index);
      switch(k){
        case 'check':{
          const row=s[b.dataset.key][i];row.done=!row.done;b.setAttribute('aria-pressed',row.done);changed();return;
        }
        case 'reset':for(const key of lists)for(const row of s[key])row.done=false;changed();break;
        case 'edit':draft=structuredClone(s);section='items';active=0;break;
        case 'row':active=i;break;
        case 'switch':section=section==='items'?'extra':'items';active=0;break;
        case 'picture':{
          const row=draft[section][active];row.icon=i;
          if(supplies&&(!row.label||pictures.includes(row.label)))row.label=pictures[i];
          row.done=false;break;
        }
        case 'add':active=draft[section].push({label:'',done:false,icon:0})-1;break;
        case 'trash':draft[section].splice(active,1);active=Math.max(0,active-1);break;
        case 'cancel':draft=null;break;
        case 'save':
          for(const key of lists){
            const blank=draft[key].findIndex(r=>!r.label.trim());
            if(blank>=0){section=key;active=blank;editor();root.querySelector('input').focus();return}
          }
          Object.assign(s,window.TeacherTilesTemplateContract.getClassroomState(type,draft));
          draft=null;changed();break;
      }
      render();
      if(k==='add')root.querySelector('input')?.focus();
    }
    return {render,act,restore(){draft=null}};
  }

  function stationrotation(s,root,bar,changed){
    let editing=false,timer=0,deadline=0;
    const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    function render(){
      if(editing){
        root.innerHTML=`<div class="wid-rotation-edit">
          <label>Stations<textarea rows="3" placeholder="One station per line">${escape(s.stations.join('\n'))}</textarea></label>
          <label>Groups<textarea rows="3" placeholder="One group per line">${escape(s.groups.join('\n'))}</textarea></label>
          <label ${s.timed?'':'hidden'}>Seconds per Round<input type="number" min="5" max="5940" value="${s.seconds}"></label>
          <span role="status">Use 2–8 names per list, one per line.</span></div>`;
        bar.innerHTML=saveBar();return;
      }
      const count=s.stations.length;
      const rows=s.stations.map((label,i)=>`<div class="wid-station">
        <b>${escape(label)}</b><div>${s.groups.map((g,k)=>(s.round+k)%count===i?`<span style="--team:${['#d5eaff','#d7f6e7','#ffe6cc','#ebe2ff','#ffdbe5','#fff3bd','#bdeff2','#e8efc2'][k]}">${escape(g)}</span>`:'').join('')||'—'}</div></div>`).join('');
      root.innerHTML=`<div class="wid-rotation${s.timed?'':' wid-untimed'}" style="--count:${count}">
        <div class="wid-dial" ${s.timed?'':'hidden'}><div><span>${s.remaining?'Round '+(s.round+1)+' of '+count:'Complete'}</span><b>${format(s.remaining)}</b></div></div>
        <div class="wid-stations">${rows}</div></div>`;
      clock();
      bar.innerHTML=button('reset','Reset Rotation')+button('edit','Edit Stations')+
        button('back','Previous Round',undefined,undefined,!s.round)+button('next','Next Round',undefined,undefined,s.round===count-1)+
        (s.timed?button('toggle',deadline?'Pause':'Start',deadline?'Pause':s.remaining?'Start':'Restart'):'');
    }
    function clock(){
      const dial=root.querySelector('.wid-dial');
      if(!dial)return;
      dial.style.setProperty('--remaining',s.remaining/s.seconds*360+'deg');
      dial.querySelector('b').textContent=format(s.remaining);
    }
    function stop(){
      clearTimeout(timer);deadline=0;
    }
    function tick(){
      if(!deadline)return;
      const now=Date.now();
      let advanced=false;
      while(now>=deadline){
        advanced=true;
        if(s.round===s.stations.length-1){
          s.remaining=0;stop();render();changed();return;
        }
        s.round++;deadline+=1000*s.seconds;
      }
      s.remaining=Math.ceil((deadline-now)/1000);
      if(advanced){render();changed()}else clock();
      timer=setTimeout(tick,Math.max(20,deadline-now-(s.remaining-1)*1000+5));
    }
    function act(k){
      switch(k){
        case 'edit':stop();editing=true;break;
        case 'cancel':editing=false;break;
        case 'save':{
          const [stations,groups]=[...root.querySelectorAll('textarea')].map(t=>t.value.split('\n').map(v=>v.trim()).filter(Boolean));
          const seconds=root.querySelector('input').valueAsNumber;
          if(![stations,groups].every(a=>a.length>=2&&a.length<=8&&a.every(v=>v.length<=38))||!Number.isInteger(seconds)||seconds<5||seconds>5940){
            root.querySelector('[role=status]').textContent='Enter 2–8 names per list (38 characters each) and 5–5940 seconds.';return;
          }
          Object.assign(s,{stations,groups,seconds,round:0,remaining:seconds});editing=false;break;
        }
        case 'reset':stop();s.round=0;s.remaining=s.seconds;break;
        case 'back':case 'next':
          s.round=clamp(s.round+(k==='next'?1:-1),0,s.stations.length-1);
          s.remaining=s.seconds;
          if(deadline)deadline=Date.now()+s.remaining*1000;
          break;
        case 'toggle':
          if(deadline)stop();
          else{
            if(!s.remaining){s.round=0;s.remaining=s.seconds}
            deadline=Date.now()+s.remaining*1000;tick();
          }
          break;
      }
      render();changed();
    }
    return {render,act,restore(){stop();editing=false},cancel(){if(deadline){stop();render()}},destroy:stop};
  }

  // Browser speech is shared by the page. Hand it off without leaving another widget in a playing state.
  let currentReader=null;
  function reader(){
    let active=null;
    function stop(){
      if(!active)return;
      active=null;
      currentReader=null;
      window.speechSynthesis?.cancel();
    }
    function speak(text,{voice,rate=1,boundary,done,interrupted,fail}){
      stop();
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){fail();return}
      currentReader?.();
      const speech=new SpeechSynthesisUtterance(text);
      active=speech;
      const release=()=>{active=null;currentReader=null};
      currentReader=()=>{stop();interrupted()};
      speech.onboundary=e=>{if(active===speech&&e.name!=='sentence')boundary?.(e.charIndex)};
      speech.onend=()=>{if(active===speech){release();done()}};
      speech.onerror=e=>{
        if(active!==speech)return;
        release();
        if(e.error==='interrupted'||e.error==='canceled')interrupted();else fail();
      };
      speech.rate=rate;
      if(voice){speech.voice=voice;speech.lang=voice.lang}
      try{window.speechSynthesis.speak(speech)}
      catch{release();fail()}
    }
    return {speak,stop};
  }
  function texttospeech(s,root,bar,changed,live){
    const audio=reader();
    let playing=false,editing=false,at=0,tokens=[],voiceId='',index=-1;
    const voices=()=>window.speechSynthesis?.getVoices()||[];
    function buttons(){
      bar.innerHTML=button('read',playing?'Pause':'Read Aloud',playing?'Pause':at?'Resume':'Read Aloud',undefined,!tokens.length)+
        button('stop','Stop Reading',undefined,undefined,!playing&&index<0)+button('edit','Edit Text and Voice','Edit');
    }
    function render(){
      if(editing){
        root.innerHTML=`<div class="wid-tts-edit">
          <textarea aria-label="Text to Read" maxlength="4000" placeholder="Type or paste text here…">${escape(s.passage)}</textarea>
          <div><select aria-label="Voice"></select>
          <select aria-label="Reading Speed">${repeat(16,i=>`<option value="${5+i}" ${s.rate===i+5?'selected':''}>${(5+i)/10}×</option>`)}</select>
          <label><input type="checkbox" ${s.words?'checked':''}>Word by Word</label></div></div>`;
        updateVoices();bar.innerHTML=saveBar();return;
      }
      tokens=[];
      const html=s.passage.replace(/\S+|\s+/gu,(word,start)=>{
        if(!word.trim())return word;
        tokens.push({start,word});return `<span data-word="${tokens.length-1}">${escape(word)}</span>`;
      });
      root.innerHTML=`<div class="wid-reader" tabindex="0" aria-label="Reading passage. Use the left and right arrows to select a word. Press Space to read or pause."><div>${html.trim()?html:''}</div></div><span role="status" class="wid-status"></span>`;
      buttons();
    }
    function updateVoices(){
      const select=root.querySelector('select');
      if(!select)return;
      const chosen=select.options.length?select.value:voiceId;
      const list=voices();
      select.replaceChildren(new Option('Default Voice',''));
      list.forEach(v=>select.add(new Option(v.name+' · '+v.lang,v.voiceURI)));
      select.value=list.find(v=>v.voiceURI===chosen)?.voiceURI||list.find(v=>v.lang===s.language)?.voiceURI||'';
      window.TeacherTilesActivities?.selectors(root);
    }
    function mark(i){
      if(i===index)return;
      root.querySelector('.wid-speaking')?.classList.remove('wid-speaking');
      index=i;
      const el=root.querySelector('[data-word="'+i+'"]');
      if(el){
        el.classList.add('wid-speaking');
        const scroller=el.parentNode.parentNode;
        const h=scroller.clientHeight;
        if(el.offsetTop+el.offsetHeight>scroller.scrollTop+h-6||el.offsetTop<scroller.scrollTop)
          scroller.scrollTop=Math.max(0,el.offsetTop-h*.35);
      }
    }
    function pause(){
      audio.stop();playing=false;
      if(!editing)buttons();
    }
    function read(){
      if(!playing)return;
      if(at>=tokens.length){at=0;mark(-1);pause();return}
      const first=at;
      let end=first+1;
      if(!s.words){
        while(end<tokens.length&&end-first<26&&!/[.!?。！？]$/.test(tokens[end-1].word))end++;
      }
      const start=tokens[first].start;
      const segment=s.passage.slice(start,tokens[end-1].start+tokens[end-1].word.length);
      mark(first);
      const list=voices();
      audio.speak(segment,{
        voice:list.find(v=>v.voiceURI===voiceId)||list.find(v=>v.lang===s.language),rate:s.rate/10,
        boundary(pos){
          while(at+1<end&&tokens[at+1].start<=start+pos)at++;
          mark(at);
        },
        done(){at=end;read()},interrupted:pause,
        fail(){pause();root.querySelector('[role=status]').textContent='Speech unavailable. Try a different voice or device.'}
      });
    }
    function act(k){
      if(k==='read'){
        if(playing){pause();return}
        root.querySelector('[role=status]').textContent='';
        playing=true;buttons();read();return;
      }
      pause();at=0;index=-1;
      if(k==='save'){
        const [voice,speed]=root.querySelectorAll('select');
        voiceId=voice.value;s.language=voices().find(v=>v.voiceURI===voiceId)?.lang||'';
        s.rate=+speed.value;s.passage=root.querySelector('textarea').value;s.words=root.querySelector('input').checked;changed();
      }
      editing=k==='edit';render();
    }
    if(live){
      window.speechSynthesis?.addEventListener?.('voiceschanged',updateVoices);
      root.addEventListener('keydown',e=>{
        if(!e.target.matches('.wid-reader')||!tokens.length)return;
        if(!['ArrowLeft','ArrowRight',' ','Enter','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        if(e.key===' '||e.key==='Enter'){if(!e.repeat)act('read');return}
        pause();
        if(e.key==='Home')at=0;
        else if(e.key==='End')at=tokens.length-1;
        else at=clamp(index+(e.key==='ArrowRight'?1:-1),0,tokens.length-1);
        mark(at);buttons();
      });
      root.addEventListener('click',e=>{
        const word=e.target.closest('[data-word]');
        if(!word)return;
        pause();at=+word.dataset.word;mark(at);buttons();
      });
    }
    return {render,act,cancel:pause,restore(){audio.stop();playing=editing=false;at=0;index=-1;voiceId=''},
      destroy(){audio.stop();window.speechSynthesis?.removeEventListener?.('voiceschanged',updateVoices)}};
  }

  function pictureBoard(s,root,bar,changed,live,type){
    const communication=type==='communicationboard',audio=reader();
    let selected=-1,phrase=[],draft=null,active=0,loading=null;
    const image=r=>r.image?`<img class="wid-pic" draggable="false" alt="" src="${r.image}">`:pic(r.icon);
    function render(){
      if(draft){editor();return}
      const n=s.cards.length,cols=n<=2?n:n<=4?2:n<=6?3:n<=8?4:n===9?3:4;
      root.innerHTML=`<div class="wid-choices">
        ${s.build?'<div class="wid-phrase" aria-label="Your message"></div>':''}
        <div class="wid-options" style="--cols:${cols};--rows:${Math.ceil(n/cols)}">
        ${s.cards.map((r,i)=>`<button class="wid-option" type="button" data-act="choose" data-index="${i}" aria-pressed="${i===selected}" style="--tint:${['#9dcbff','#a4e5ca','#ffcf8c','#d1b3ff','#f9bace','#8de0eb'][i%6]}">${image(r)}<span style="--chars:${Math.max(1,Array.from(r.label).length)}">${escape(r.label)}</span></button>`).join('')}
        </div><span class="wid-status" role="status"></span></div>`;
      controls();
    }
    function controls(){
      if(s.build){
        const line=root.querySelector('.wid-phrase');
        line.textContent=phrase.map(i=>s.cards[i].label).join(' ');
        line.scrollLeft=line.scrollWidth;
      }
      bar.innerHTML=(communication?button('mode','Build a Message','Build',s.build):'')+
        (s.build?button('undo','Remove Last Word',undefined,undefined,!phrase.length)+button('say','Speak Message','Speak',undefined,!phrase.length):'')+
        button('reset','Clear Selection')+button('edit','Edit Pictures','Edit');
    }
    function speak(text){
      const status=root.querySelector('[role=status]');
      status.textContent='';
      const finish=()=>root.classList.remove('wid-talking');
      root.classList.add('wid-talking');
      audio.speak(text,{done:finish,interrupted:finish,fail(){finish();status.textContent='No speech available on this device.'}});
    }
    function editor(){
      const card=draft[active];
      root.innerHTML=`<div class="wid-editor wid-option-editor">
        <div class="wid-rows">${draft.map((r,i)=>`<button type="button" data-act="row" data-index="${i}" aria-pressed="${i===active}">${image(r)}<span>${escape(r.label)||'New Picture'}</span></button>`).join('')}
          ${button('add','Add Picture','+ Add',undefined,draft.length>=16)}</div>
        <div class="wid-fields"><div><input aria-label="Label" maxlength="48" placeholder="Enter a label" value="${escape(card.label)}">
          ${button('trash','Remove Picture',undefined,undefined,draft.length===1)}</div>
          <div class="wid-pictures">${repeat(pictures.length,i=>`<button type="button" data-act="picture" data-index="${i}" aria-label="${pictures[i]}" title="${pictures[i]}" aria-pressed="${!card.image&&card.icon===i}">${pic(i)}</button>`)}</div>
          <div class="wid-upload">${button('upload','Choose Image','Choose Image')}<input type="file" hidden accept="image/png,image/jpeg,image/webp"><span role="status"></span></div>
        </div></div>`;
      bar.innerHTML=saveBar();
      root.querySelector('input').oninput=e=>{
        card.label=e.target.value;root.querySelector('.wid-rows [aria-pressed=true] span').textContent=card.label||'New Picture';
      };
      const list=root.querySelector('.wid-rows'),row=list.children[active];
      list.scrollTop=row.offsetTop-list.offsetTop-list.clientHeight/2;
      root.querySelector('[type=file]').onchange=e=>upload(e.target.files[0],card);
    }
    async function upload(file,card){
      if(!file)return;
      const token=loading=Symbol(),status=root.querySelector('[role=status]');
      bar.querySelector('[data-act=save]').disabled=true;
      status.textContent='Loading…';
      try{
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16000000)throw Error();
        const bitmap=await createImageBitmap(file);
        const scale=Math.min(1,360/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        if(token!==loading)return;
        const encoded=canvas.toDataURL('image/webp',.75);
        if(draft.reduce((a,r)=>a+(r===card?0:r.image.length),encoded.length)>300000){
          status.textContent='Image limit reached. Choose a smaller image.';return;
        }
        card.image=encoded;editor();
      }catch{status.textContent='Choose a PNG, JPEG or WebP up to 16 MB.'}
      finally{if(token===loading){bar.querySelector('[data-act=save]').disabled=false;loading=null}}
    }
    function stop(){audio.stop();root.classList.remove('wid-talking')}
    function reset(){stop();phrase=[];selected=-1;loading=null;draft=null}
    function act(key,b){
      const i=Number(b.dataset.index);
      if(key==='choose'){
        if(s.build&&phrase.length>=24){root.querySelector('[role=status]').textContent='Message full. Speak or clear it first.';return}
        root.querySelector('.wid-option[aria-pressed=true]')?.setAttribute('aria-pressed','false');
        selected=!communication&&selected===i?-1:i;
        b.setAttribute('aria-pressed',selected===i);
        if(communication){
          if(s.build){root.querySelector('[role=status]').textContent='';phrase.push(i);controls()}
          else speak(s.cards[i].label);
        }
        return;
      }
      if(key==='say'){speak(phrase.map(i=>s.cards[i].label).join(' '));return}
      stop();loading=null;
      if(key==='mode'){s.build=!s.build;reset();changed()}
      if(key==='reset'||key==='cancel')reset();
      if(key==='undo'){phrase.pop();selected=phrase.at(-1)??-1}
      if(key==='edit'){draft=structuredClone(s.cards);active=0}
      if(key==='row')active=i;
      if(key==='add')active=draft.push({label:'',image:'',icon:15})-1;
      if(key==='upload'){bar.querySelector('[data-act=save]').disabled=false;root.querySelector('[type=file]').click();return}
      if(key==='picture'){
        const card=draft[active];
        if(!card.label.trim()||card.label===pictures[card.icon])card.label=pictures[i];
        card.icon=i;card.image='';
      }
      if(key==='trash'){draft.splice(active,1);active=Math.min(active,draft.length-1)}
      if(key==='save'){
        const blank=draft.findIndex(r=>!r.label.trim());
        if(blank>=0){active=blank;editor();root.querySelector('input').focus();return}
        s.cards=window.TeacherTilesTemplateContract.getClassroomState(type,{cards:draft}).cards;
        reset();changed();
      }
      render();if(key==='add')root.querySelector('input').focus();
    }
    return {render,act,cancel:stop,restore:reset,destroy:reset};
  }

  function popits(s,root,bar,changed,live){
    const pressed=new Set();
    let drag;
    const colors=['#ee7e89','#fcad64','#f9d45d','#69cfac','#6eb6ee','#af9de3'];
    function render(){
      bar.innerHTML=button('reset','Reset Pop-Its');
      root.innerHTML=`<div class="wid-bubbles">${repeat(6,i=>`<div style="--gum:${colors[i]}">${repeat(4,j=>`<button type="button" data-act="pop" data-index="${i*4+j}" aria-label="Bubble ${i*4+j+1}" aria-pressed="${pressed.has(i*4+j)}"></button>`)}</div>`)}</div>`;
      if(live)bind(root.firstChild);
    }
    function pop(b){
      const id=+b.dataset.index;
      if(typeof playUiSfx==='function')playUiSfx('bubble',pressed.has(id) ? .56 : .75,root.closest('.module'));
      if(pressed.has(id))pressed.delete(id);else pressed.add(id);
      b.setAttribute('aria-pressed',pressed.has(id));
    }
    function bind(el){
      const apply=e=>{
        const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-act=pop]');
        if(b&&el.contains(b)&&!drag.seen.has(b)){pop(b);drag.seen.add(b)}
      };
      el.onpointerdown=e=>{
        if(e.button||!e.isPrimary)return;
        e.preventDefault();e.stopPropagation();bringToFront(root.closest('.module'));
        drag={id:e.pointerId,seen:new Set()};el.setPointerCapture(e.pointerId);apply(e);
      };
      el.onpointermove=e=>{if(drag?.id===e.pointerId)apply(e)};
      el.onlostpointercapture=()=>{drag=null};
      // Pointer presses already toggle on contact. Keep synthesized keyboard clicks.
      el.onclick=e=>{if(e.detail)e.stopPropagation()};
      el.onkeydown=e=>{
        const i=+e.target.dataset.index;
        const next={ArrowLeft:i-4,ArrowRight:i+4,ArrowUp:i-1,ArrowDown:i+1}[e.key];
        if(next===undefined)return;
        e.preventDefault();e.stopPropagation();
        el.querySelector('[data-index="'+next+'"]')?.focus({preventScroll:true});
      };
    }
    function reset(){pressed.clear();drag=null}
    function act(key,b){
      if(key==='pop')pop(b);
      if(key==='reset'){reset();render()}
    }
    return {render,act,restore:reset};
  }

  function documentcamera(s,root,bar,changed,live,type,m){
    let stream,controller,generation=0,source='',frozen=false,zoom=1,turn=0,color=0,action='pen',draw,panX=0,panY=0;
    let strokes=[];
    const colors=['#f84450','#1974eb','#24b878','#ffc023'];
    root.innerHTML=`<div class="wid-camera">
      <div class="wid-view"><video muted playsinline hidden></video><canvas class="wid-still" hidden></canvas>
      <canvas class="wid-ink" aria-label="Draw on the camera image"></canvas></div>
      <div class="wid-cam-note"></div></div>`;
    const frame=root.querySelector('.wid-camera'),view=frame.querySelector('.wid-view');
    const video=view.querySelector('video'),still=view.querySelector('.wid-still'),ink=view.querySelector('.wid-ink'),note=frame.querySelector('.wid-cam-note');
    const context=ink.getContext('2d');
    const resize=new ResizeObserver(fit);
    if(live)resize.observe(frame);
    function fit(){
      if(!ink.width||note.hidden===false)return;
      const w=frame.clientWidth,h=frame.clientHeight;
      const ratio=Math.min((turn%2?h:w)/ink.width,(turn%2?w:h)/ink.height)*zoom;
      const width=ink.width*ratio,height=ink.height*ratio;
      const limitX=Math.max(0,((turn%2?height:width)-w)/2);
      const limitY=Math.max(0,((turn%2?width:height)-h)/2);
      panX=clamp(panX,-limitX,limitX);panY=clamp(panY,-limitY,limitY);
      Object.assign(view.style,{width:width+'px',height:height+'px',transform:`translate(-50%,-50%) translate(${panX}px,${panY}px) rotate(${turn*90}deg)`});
      ink.style.cursor=action==='pan'?'grab':'crosshair';
    }
    function render(message=''){
      if(!note.hidden){
        note.innerHTML=`<svg class="wid-cam-icon" viewBox="0 0 96 96" aria-hidden="true">
          <rect x="4" y="4" width="88" height="88" fill="#e2edff" rx="30"/>
          <path d="M25 68V31a6 6 0 0 1 6-6H57M17 71H80" stroke="#38577f" stroke-width="6" stroke-linecap="round" fill="none"/>
          <rect x="45" y="18" width="29" height="16" rx="6" fill="#6596ed"/><path d="M53 34h13v5H53Z" fill="#375678"/>
          <path d="M53 41h13l10 21H42Z" fill="#ffda80"/><path d="M40 64H77" stroke="#6499ef" stroke-width="4" stroke-linecap="round"/></svg>
          <strong>Document Camera</strong><span role="status">${escape(message)}</span>
          <div>${controller?button('stop','Cancel','Cancel'):button('start','Start Camera','Start Camera')}</div>`;
        bar.replaceChildren();return;
      }
      bar.innerHTML=button('freeze',frozen?'Resume Video':'Freeze Frame',frozen?'Live':'Freeze')+
        button('minus','Zoom Out',undefined,undefined,zoom<=1)+button('plus','Zoom In',undefined,undefined,zoom>=4)+
        button('rotate','Rotate Clockwise')+button('mode','Switch Between Pen and Pan',action==='pan'?'Pan':'Pen',action==='pen')+
        button('color','Change Ink Color',`<i style="background:${colors[color]}"></i>`)+button('undo','Undo Stroke',undefined,undefined,!strokes.length)+
        button('trash','Clear Ink',undefined,undefined,!strokes.length)+button('stop','Stop Camera');
      fit();
    }
    function stop(message=''){
      generation++;controller?.abort();controller=null;
      if(stream)releaseCameraStream(stream);
      video.pause();video.srcObject=null;video.hidden=true;still.hidden=true;
      stream=null;draw=null;frozen=false;turn=panX=panY=0;zoom=1;strokes=[];action='pen';
      still.width=ink.width=0;view.hidden=true;note.hidden=false;
      root.querySelector('select')?.remove();render(message);
    }
    function reveal(w,h){
      ink.width=still.width=w;ink.height=still.height=h;
      view.hidden=false;note.hidden=true;note.replaceChildren();render();
    }
    if(live)m._mirrorStream=next=>next?start(next):stop();
    async function start(existing){
      stop();
      const token=generation;
      if(!navigator.mediaDevices?.getUserMedia){render('Camera access needs a supported browser on a secure page.');return}
      controller=new AbortController();render('Waiting for your camera…');
      try{
        deactivateOtherCameraTiles(m);
        const videoInput={width:{ideal:1600},height:{ideal:1200},...(source?{deviceId:{exact:source}}:{facingMode:{ideal:'environment'}})};
        const next=existing||await navigator.mediaDevices.getUserMedia({video:videoInput,audio:false});
        if(generation!==token||!m.isConnected){releaseCameraStream(next);return}
        stream=next;activeCameraStreams.set(stream,m);
        const track=stream.getVideoTracks()[0];
        track.addEventListener('ended',()=>{if(stream===next)stop('Camera disconnected.')},{once:true});
        video.hidden=false;
        await attachCameraPreview(video,next,controller.signal);
        if(generation!==token)return;
        controller=null;reveal(video.videoWidth,video.videoHeight);
        const inputs=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput');
        if(token!==generation||inputs.length<2)return;
        const select=document.createElement('select');
        select.setAttribute('aria-label','Select Camera');
        inputs.forEach((device,i)=>select.add(new Option(device.label||'Camera '+(i+1),device.deviceId)));
        select.value=track.getSettings().deviceId||source;
        select.onchange=()=>{source=select.value;start()};
        window.TeacherTilesActivities?.selectors(root);
        frame.append(select);
      }catch(error){
        if(generation!==token)return;
        source='';stop(cameraStartMessage(error));
      }
    }
    function stroke(line,index){
      const a=line.points[Math.max(0,index-1)],b=line.points[index];
      context.lineWidth=ink.width*.007;context.strokeStyle=line.color;context.lineCap='round';
      context.beginPath();context.moveTo(a.x,a.y);context.lineTo(b.x+.01,b.y);context.stroke();
    }
    function redraw(){
      context.clearRect(0,0,ink.width,ink.height);
      for(const line of strokes)line.points.forEach((_,i)=>stroke(line,i));
    }
    function act(k){
      if(k==='start'){start();return}
      if(k==='stop'){stop();return}
      if(k==='freeze'){
        frozen=!frozen;
        if(frozen)still.getContext('2d').drawImage(video,0,0,still.width,still.height);
        still.hidden=!frozen;video.hidden=frozen;
      }
      if(k==='rotate'){turn=(turn+1)%4;panX=panY=0}
      if(k==='minus'||k==='plus')zoom=clamp(zoom+(k==='plus' ? .5 : -.5),1,4);
      if(k==='mode')action=action==='pen'?'pan':'pen';
      if(k==='color'){color=(color+1)%colors.length;action='pen'}
      if(k==='undo'){strokes.pop();redraw()}
      if(k==='trash'){strokes=[];redraw()}
      render();
    }
    function move(e){
      if(draw?.id!==e.pointerId)return;
      if(draw.line){
        const b=ink.getBoundingClientRect();
        const x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
        const [u,v]=[[x,y],[y,1-x],[1-x,1-y],[1-y,x]][turn];
        const i=draw.line.points.push({x:u*ink.width,y:v*ink.height})-1;
        stroke(draw.line,i);
      }else{
        const scale=frame.clientWidth/frame.getBoundingClientRect().width;
        panX=draw.px+(e.clientX-draw.x)*scale;panY=draw.py+(e.clientY-draw.y)*scale;fit();
      }
    }
    if(live){
      ink.onpointerdown=e=>{
        if(!e.isPrimary||e.button)return;
        e.stopPropagation();e.preventDefault();bringToFront(m);ink.setPointerCapture(e.pointerId);
        draw={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};
        if(action==='pen'){
          draw.line={points:[],color:colors[color]};strokes.push(draw.line);
          if(strokes.length>150){strokes.shift();redraw()}
        }
        move(e);
      };
      ink.onpointermove=move;
      ink.onlostpointercapture=()=>{draw=null;if(note.hidden)render()};
    }
    const leave=()=>{if(stream||controller)stop()};
    if(live)window.addEventListener('pagehide',leave);
    return {render,act,cancel:()=>stop(),restore:()=>stop(),destroy(){stop();resize.disconnect();window.removeEventListener('pagehide',leave)}};
  }
  window.TeacherTilesClassroom={setup:(m,type)=>build(m,type,null,true),render:(m,type,data)=>build(m,type,data,false)};
})();

;
(() => {
  'use strict';
  if (window.TeacherTilesPieSlicer) return;
  let serial = 0;
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const point = (r,a) => [r*Math.sin(a), -r*Math.cos(a)];
  const tau = Math.PI * 2;
  function normalize(data) {
    const parts = Math.min(16,Math.max(1,Number.isFinite(data?.parts) ? Math.round(data.parts) : 4));
    return {parts,donut:data?.donut === true,selected:Array.from({length:parts},(_,i)=>data?.selected?.[i] === true)};
  }

  // A single continuous pastry per tile keeps the frosting and lattice aligned across cuts.
  function pastry(id, donut) {
    const crust = `<radialGradient id="${id}-crust">
      <stop offset="70%" stop-color="#f4a146"/><stop offset="92%" stop-color="#ffce72"/>
      <stop offset="100%" stop-color="#dc782e"/></radialGradient>`;
    if (!donut) {
      const strips = repeat(2, side => `<g transform="rotate(${side ? -42 : 48})">` +
        repeat(7, i => {
          const x = 32*(i-3), y = Math.sqrt(119**2-x*x);
          return `<path d="M${x} ${-y}V${y}" stroke="#923029" stroke-width="17"/>
            <path d="M${x} ${-y}V${y}" stroke="#ffbe61" stroke-width="14"/>
            <path d="M${x-4} ${-y}V${y}" stroke="#ffde91" stroke-width="3"/>`;
        }) + '</g>');
      return `${crust}<g id="${id}">
        <circle r="131" fill="url(#${id}-crust)"/>
        <circle r="119" fill="#ae3448"/>
        ${repeat(52, i=>`<circle transform="rotate(${i*137.5})" cy="${Math.sqrt(i)*-15}" r="10" fill="#df4658"/>`)}
        ${strips}
        <circle r="123" fill="none" stroke="#f6aa47" stroke-width="15"/>
        ${repeat(36, i=>`<ellipse cy="-123" rx="12" ry="10" transform="rotate(${i*10})" fill="#db782e"/>
          <ellipse cy="-121" rx="11.5" ry="10" transform="rotate(${i*10})" fill="#ffca73"/>
          <path transform="rotate(${i*10})" d="M-6 -124q6-6 12 0" stroke="#ffdf94" stroke-linecap="round" fill="none" stroke-width="3"/>`)}
      </g>`;
    }
    const icing = (r,waves,amp) => repeat(180, i=>{
      const a = i*tau/180;
      return (i ? 'L':'M') + point(r+amp*Math.sin(waves*a)+2*Math.cos(7*a),a);
    })+'Z';
    const colors = ['#ffefad','#fff7e9','#8156bd','#71e4e1','#c13358','#fcf6fd'];
    return `${crust}<g id="${id}">
      <path fill="url(#${id}-crust)" fill-rule="evenodd" d="M0 -132a132 132 0 1 1 0 264a132 132 0 1 1 0 -264M0 -42a42 42 0 1 1 0 84a42 42 0 1 1 0 -84"/>
      <circle r="46" fill="none" stroke="#ce7431" stroke-width="8"/>
      <path fill-rule="evenodd" fill="#da5171" d="${icing(118,13,5)+icing(54,9,3)}"/>
      <path fill-rule="evenodd" fill="#fc8eae" d="${icing(115,13,5)+icing(55,9,3)}"/>
      <path d="M-98 -22A101 101 0 0 1 -41 -92M-28 -96L-17 -99" stroke="#ffc4d4" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${repeat(49,i=>`<path transform="rotate(${i*137.5}) translate(0 -${68+(i*17)%38}) rotate(${i*73})" d="M-4 0h8" stroke="${colors[i%colors.length]}" stroke-width="4.8" stroke-linecap="round"/>`)}
    </g>`;
  }

  function build(tile, data, interactive) {
    const id = 'pastry-' + (++serial);
    const plate = tile.querySelector('.pie-plate');
    const count = tile.querySelector('.pie-count');
    const actions = name => tile.querySelector('[data-pie='+name+']');
    let state = normalize(data), sweep;
    function paint() {
      const n = state.selected.filter(Boolean).length;
      count.innerHTML = `<b>${n}/${state.parts}</b> selected`;
      plate.querySelectorAll('.pie-piece').forEach((piece,i) => {
        piece.setAttribute('aria-pressed', state.selected[i]);
        piece.classList.toggle('pie-muted', n > 0 && !state.selected[i]);
      });
    }
    function draw(cutting=false) {
      const {parts,donut} = state;
      const angle = tau/parts;
      const inner = donut ? 42 : 0;
      plate.innerHTML = `<defs>${pastry(id,donut)}</defs>` + repeat(parts,i=>{
        const a = i*angle, b = (i+1)*angle, mid = a+angle/2;
        const cut = `M${point(inner,a)}L${point(139,a)}A139 139 0 0 1 ${point(139,b)}L${point(inner,b)}`+
          (donut ? `A42 42 0 0 0 ${point(inner,a)}` : '')+'Z';
        const clip = parts===1 ? '' : `<clipPath id="${id}-cut-${i}"><path d="${cut}"/></clipPath>`;
        const offset = parts===1 ? [0,0] : point(Math.min(7,1.4/Math.sin(angle/2)),mid);
        const lift = parts===1 ? [0,-4] : point(12,mid);
        return `${clip}<g class="pie-piece" role="button" tabindex="0" aria-label="Slice ${i+1} of ${parts}"
          style="--lift:translate(${lift[0]}px,${lift[1]}px);--delay:${i*14}ms">
          <g transform="translate(${offset})">
            <g class="${cutting?'pie-cutting':''}">
              <g ${clip ? 'clip-path="url(#'+id+'-cut-'+i+')"' : ''}><use href="#${id}"/></g>
            </g>
          </g>
        </g>`;
      });
      tile.querySelector('.pie-parts').textContent = parts + (parts===1?' Slice':' Slices');
      actions('shape').textContent = donut ? 'Pie' : 'Donut';
      actions('shape').title = donut ? 'Switch to Pie' : 'Switch to Donut';
      actions('less').disabled = parts===1;
      actions('more').disabled = parts===16;
      paint();
    }
    draw();
    if (!interactive) return;
    const notify = () => notifyBoardChanged('pieslicer');
    function divide(delta) {
      state = normalize({parts:state.parts+delta,donut:state.donut});
      draw(true);
      notify();
    }
    actions('more').onclick = () => divide(1);
    actions('less').onclick = () => divide(-1);
    actions('shape').onclick = () => { state.donut = !state.donut; draw(true); notify(); };
    actions('reset').onclick = () => { state.selected.fill(false); paint(); notify(); };

    // Pointer capture keeps a sweep going across the gaps between pieces.
    function indexOf(target) {
      const piece = target?.closest('.pie-piece');
      return piece && piece.ownerSVGElement === plate ? Array.from(plate.querySelectorAll('.pie-piece')).indexOf(piece) : -1;
    }
    plate.addEventListener('pointerdown', e => {
      const i = indexOf(e.target);
      if (i < 0 || e.button || !e.isPrimary || sweep) return;
      e.preventDefault();
      plate.setPointerCapture(e.pointerId);
      sweep = {id:e.pointerId, value:!state.selected[i], before:state.selected.slice()};
      state.selected[i] = sweep.value;
      paint();
    });
    plate.addEventListener('pointermove', e => {
      if (sweep?.id !== e.pointerId) return;
      const i = indexOf(document.elementFromPoint(e.clientX,e.clientY));
      if (i < 0 || state.selected[i] === sweep.value) return;
      state.selected[i] = sweep.value;
      paint();
    });
    function finish(e) {
      if (sweep?.id !== e.pointerId) return;
      if (e.type==='pointercancel') { state.selected = sweep.before; paint(); }
      else notify();
      sweep = null;
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) plate.addEventListener(name,finish);
    plate.addEventListener('keydown', e => {
      const i = indexOf(e.target);
      if (i < 0 || !['Enter',' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      state.selected[i] = !state.selected[i];
      paint();
      notify();
    });
    tile._boardGetState = () => ({...state,selected:state.selected.slice()});
    tile._boardSetState = saved => { sweep = null; state = normalize(saved); draw(); };
  }
  window.TeacherTilesPieSlicer = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();

;
(() => {
  'use strict';
  if (window.TeacherTilesScale) return;
  const weights = {apple:1, cube:2, ball:5, bell:10};
  const names = {apple:'Apple',cube:'Block',ball:'Basketball',bell:'Kettlebell',custom:'Custom weight'};
  const sides = ['left','right'];
  const capacity = 30;
  const customValue = n => Number.isFinite(n) ? Math.min(9999.99,Math.max(.01,Math.round(n*100)/100)) : 3;
  const value = piece => typeof piece==='number' ? piece : weights[piece];
  function normalize(data) {
    const pan = list => (Array.isArray(list) ? list : []).slice(0,capacity)
      .filter(v => Number.isFinite(v) || typeof v==='string' && Object.hasOwn(weights,v))
      .map(v => typeof v==='number' ? customValue(v) : v);
    return {left:pan(data?.left),right:pan(data?.right),custom:customValue(data?.custom),totals:data?.totals!==false};
  }

  function art(kind) {
    if (kind==='apple') return `<path d="M32 23Q30 10 36 5" fill="none" stroke="#69432d" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M32 16Q15 18 13 4Q31 1 32 16" fill="#3ca367"/>
      <path d="M32 19C8 7 0 32 13 52Q21 65 32 59Q45 65 53 49C63 25 53 9 32 19" fill="#d53745"/>
      <path d="M32 19C10 8 2 28 12 44C26 62 52 49 52 26Q52 10 32 19" fill="#fa5255"/>
      <path d="M16 32Q17 25 23 25" stroke="#ffb8ad" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    if (kind==='cube') return `<path d="M5 16L32 5 59 16V51L32 62 5 51Z" fill="#167859" stroke="#167859" stroke-width="2" stroke-linejoin="round"/>
      <path d="M5 16L32 5 59 16 32 28Z" fill="#85e3ad"/>
      <path d="M5 16L32 28V61L5 50Z" fill="#40c68d"/><path d="M32 28L59 16V50L32 61Z" fill="#1ba473"/>
      <path d="M9 17L32 27 54 18M32 27V56" stroke="#c2f6cf" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    if (kind==='ball') return `<circle cx="32" cy="34" r="28" fill="#df6c21"/><circle cx="29" cy="30" r="24" fill="#ff993a"/>
      <path d="M10 17L54 51M15 56L49 12M6 44Q30 40 23 8M41 60Q35 25 58 24" fill="none" stroke="#8b401e" stroke-width="3"/>
      <path d="M12 30L14 26" stroke="#ffd095" stroke-width="5" stroke-linecap="round"/>`;
    if (kind==='bell') return `<rect x="16" y="7" width="32" height="29" rx="13" fill="none" stroke="#2452a3" stroke-width="8"/>
      <path d="M16 60Q0 45 11 30Q18 20 32 20T53 30Q64 45 48 60Q32 64 16 60" fill="#2257b7"/>
      <ellipse cx="30" cy="39" rx="21" ry="18" fill="#448bf0"/>
      <path d="M17 37Q18 32 23 30" stroke="#a2d8ff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return `<path d="M23 10Q32 2 41 10V24H23Z" fill="#7148aa"/>
      <rect x="17" y="4" width="30" height="10" rx="5" fill="#ab87f3"/>
      <path d="M21 19H43Q49 19 50 25L59 53Q61 62 52 62H12Q3 62 5 53L14 25Q15 19 21 19" fill="#7041b1"/>
      <path d="M21 19H42L49 48Q50 56 43 56H12Q4 56 7 48L14 25Q15 19 21 19" fill="#9766e7"/>
      <path d="M17 36L20 26" stroke="#c9b2ff" stroke-width="4" stroke-linecap="round"/>`;
  }
  function icon(kind) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${art(kind)}</svg>`;
  }
  function panArt(side) {
    return `<g data-pan="${side}">
      <g class="balance-target" role="button" tabindex="0">
        <path d="M-106 164L-7 10Q0 0 7 10L106 164" stroke="#ad7130" stroke-width="5" fill="none"/>
        <path d="M-106 162L-7 8Q0 -2 7 8L106 162" stroke="#ffc458" stroke-width="3.5" fill="none"/>
        <rect x="-117" y="31" width="234" height="178" rx="28" class="balance-zone"/>
        <g class="balance-plus" transform="translate(0 75)">
          <circle r="22" fill="#e9f3ff" stroke="#8cb4ea" stroke-width="2.6" stroke-dasharray="6 5"/>
          <path d="M-9 0H9M0 -9V9" stroke="#4476b9" stroke-width="5" stroke-linecap="round"/>
        </g>
        <path d="M-112 166H112Q104 205 63 205H-63Q-104 205 -112 166" fill="#da852e"/>
        <path d="M-112 164H112Q99 200 62 200H-62Q-99 200 -112 164" fill="#ffbf45"/>
        <rect x="-118" y="160" width="236" height="12" rx="6" fill="#e79732"/>
        <rect x="-118" y="158" width="236" height="10" rx="5" fill="#ffdb79"/>
        <text class="balance-total" y="194" text-anchor="middle" fill="#53300f" font-weight="800" font-size="26"></text>
      </g>
      <g class="balance-load"></g>
    </g>`;
  }
  function scaleArt() {
    return `<g aria-hidden="true">
      <ellipse cx="320" cy="301" rx="86" ry="9" fill="#132842" opacity=".11"/>
      <path d="M307 66H333L345 284H295Z" fill="#263d62"/>
      <path d="M308 66H322L321 284H301Z" fill="#476b9a"/>
      <rect x="268" y="271" width="104" height="25" rx="12" fill="#567cac"/>
      <rect x="245" y="281" width="150" height="20" rx="10" fill="#253958"/>
      <rect x="247" y="281" width="146" height="10" rx="5" fill="#3b5883"/>
      <path d="M274 32Q320 -4 366 32L320 75Z" fill="#e0eeff" stroke="#344c74" stroke-width="5"/>
      <path d="M320 19V29M298 23L301 31M342 23L339 31" stroke="#5678a3" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="balance-beam" aria-hidden="true">
      <path d="M-4 -42Q0 -49 4 -42L6 0H-6Z" fill="#eb5448"/>
      <rect x="-198" y="-9" width="396" height="20" rx="10" fill="#243e61"/>
      <rect x="-197" y="-9" width="394" height="12" rx="6" fill="#4b73ac"/>
      <path d="M-169 -5H169" stroke="#80a8d7" stroke-width="2" stroke-linecap="round"/>
      <circle r="23" fill="#263f63"/><circle r="17" fill="#5981b8"/>
      <circle r="10" fill="#eba439"/><circle cy="-2" r="8" fill="#ffdb78"/>
    </g>
    ${sides.map(panArt).join('')}
    <g class="balance-pins" aria-hidden="true">
      ${[-190,190].map(x=>`<circle cx="${x}" r="12" fill="#293e61"/><circle cx="${x}" r="6.5" fill="#ffd275"/>`).join('')}
    </g>
    <g class="balance-result" transform="translate(320 211)">
      <circle r="33" fill="#233956"/><circle r="28" fill="#f4f9ff"/>
      <text text-anchor="middle" font-size="40" font-weight="800" y="13"></text>
    </g>`;
  }

  function build(tile, data, interactive) {
    const scene = tile.querySelector('.balance-scene');
    const tray = tile.querySelector('.balance-tray');
    const stage = tile.querySelector('.board-tool-stage');
    const editor = tile.querySelector('.balance-editor');
    const field = editor.querySelector('input');
    const action = key => tile.querySelector('[data-weight-action='+key+']');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let state = normalize(data), chosen = 'apple', editing, drag;
    scene.innerHTML = scaleArt();
    const pans = Object.fromEntries(sides.map(side=>[side,scene.querySelector('[data-pan='+side+']')]));
    const beam = scene.querySelector('.balance-beam');
    const pins = scene.querySelector('.balance-pins');
    const result = scene.querySelector('.balance-result text');
    tray.innerHTML = [...Object.keys(weights),'custom'].map(kind=>
      `<button type="button" data-kind="${kind}">${icon(kind)}<span></span></button>`).join('') +
      '<button type="button" class="board-tool-button balance-edit" title="Edit Custom Weight" aria-label="Edit custom weight"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 16 3Q18 1 21 5L9 18 3 20ZM14 6l4 4"/></svg></button>';
    const choices = [...tray.querySelectorAll('[data-kind]')];
    const full = side => state[side].length >= capacity;
    const pieceFor = kind => kind==='custom' ? state.custom : kind;
    function select(kind) {
      chosen = kind;
      for (const button of choices) {
        const k = button.dataset.kind, n = value(pieceFor(k));
        button.lastElementChild.textContent = n;
        button.title = names[k]+' ('+n+')';
        button.setAttribute('aria-label',button.title);
        button.setAttribute('aria-pressed',k===kind);
      }
    }

    // The beam and its suspended pans share the same pivot. Rotate the endpoints,
    // keeping both trays horizontal even while the beam rebounds.
    let angle = 0, target = 0, velocity = 0, frame = 0, last = 0;
    function pose() {
      const a = angle*Math.PI/180;
      const transform = 'translate(320 65) rotate('+angle+')';
      beam.setAttribute('transform',transform);
      pins.setAttribute('transform',transform);
      for (const side of sides) {
        const arm = side==='left' ? -190 : 190;
        pans[side].setAttribute('transform',`translate(${320+arm*Math.cos(a)} ${65+arm*Math.sin(a)})`);
      }
    }
    function settle(now) {
      // Integrate in short steps so rapid drops and low frame rates stay stable.
      let dt = Math.min(.05,(now-last)/1000);
      last = now;
      while (dt>0) {
        const step = Math.min(dt,.008);
        velocity += ((target-angle)*175-velocity*17)*step;
        angle += velocity*step;
        dt -= step;
      }
      if (!tile.isConnected || (Math.abs(target-angle)<.01 && Math.abs(velocity)<.1)) {
        angle = target;
        frame = velocity = 0;
      } else frame = requestAnimationFrame(settle);
      pose();
    }
    function balance(animate) {
      // Add integer hundredths so e.g. 0.1 + 0.2 balances 0.3 exactly.
      const [left,right] = sides.map(side=>{
        const total = state[side].reduce((sum,v)=>sum+Math.round(value(v)*100),0);
        const pan = pans[side], label = pan.querySelector('.balance-total');
        label.textContent = state.totals ? total/100 : '';
        pan.querySelector('.balance-target').setAttribute('aria-disabled',full(side));
        pan.querySelector('.balance-target').setAttribute('aria-label',
          'Add to '+side+' pan'+(state.totals?', total '+total/100:'')+(full(side)?', full':''));
        pan.querySelector('.balance-plus').style.display = state[side].length > 4 ? 'none' : '';
        return total;
      });
      result.textContent = left===right ? '=' : left<right ? '<' : '>';
      result.setAttribute('fill',left===right ? '#16835d' : '#29476b');
      action('totals').textContent = state.totals ? 'Hide Totals' : 'Show Totals';
      const diff = right-left;
      target = diff ? Math.sign(diff)*(2+10*Math.sqrt(Math.abs(diff)/(left+right+200))) : 0;
      if (!animate || motion.matches) {
        cancelAnimationFrame(frame);
        frame = velocity = 0;
        angle = target;
        pose();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(settle);
      }
    }

    function drawPan(side,added=false) {
      const pieces = state[side], n = pieces.length;
      const cols = Math.min(7,Math.max(4,Math.ceil(Math.sqrt(n*1.45))));
      const size = Math.min(216/cols,146/Math.ceil(n/cols),57);
      pans[side].querySelector('.balance-load').innerHTML = pieces.map((piece,i)=>{
        const col = i%cols, row = Math.floor(i/cols);
        const width = Math.min(cols,n-row*cols);
        const kind = typeof piece==='number' ? 'custom' : piece;
        const x = (col-width/2)*size, y = 159-(row+1)*size;
        return `<g role="button" tabindex="0" data-index="${i}" transform="translate(${x} ${y}) scale(${size/64})"
          aria-label="${kind==='custom'?'Edit':'Remove'} ${names[kind]}, ${value(piece)}">
          <title>${names[kind]} · ${value(piece)}</title>
          <rect width="64" height="64" fill="transparent"/>
          <g class="${added && i===n-1 ? 'balance-drop':''}">${art(kind)}
            ${kind==='custom' ? `<text x="32" y="47" font-size="${Math.min(21,70/String(piece).length)}" font-weight="800" text-anchor="middle" fill="white">${piece}</text>` : ''}
          </g>
        </g>`;
      }).join('');
    }
    function render() {
      select(chosen);
      for (const side of sides) drawPan(side);
      balance(false);
    }
    render();
    if (!interactive) return;
    const trash = manipulativeTrash(stage);
    const notify = () => notifyBoardChanged('scale');
    function place(to, piece, from, index) {
      if (to===from || (to && full(to))) return;
      if (from) {
        state[from].splice(index,1);
        drawPan(from);
      }
      if (to) {
        state[to].push(piece);
        drawPan(to,true);
      }
      balance(true);
      notify();
    }
    function edit(side,index) {
      field.setCustomValidity('');
      editing = {side,index};
      field.value = side ? state[side][index] : state.custom;
      editor.hidden = false;
      tray.hidden = true;
      field.focus();
      field.select();
    }
    function closeEditor() {
      field.setCustomValidity('');
      editing = null;
      editor.hidden = true;
      tray.hidden = false;
    }
    tray.querySelector('.balance-edit').onclick = () => edit();
    action('cancel').onclick = closeEditor;
    field.addEventListener('input',()=>field.setCustomValidity(''));
    action('apply').onclick = () => {
      if (!editing) return;
      if (!field.validity.valid) field.setCustomValidity('Enter a weight from 0.01 to 9999.99 with up to two decimal places.');
      if (!field.reportValidity()) return;
      const {side,index} = editing;
      const n = customValue(field.valueAsNumber);
      if (side) {
        state[side][index] = n;
        drawPan(side);
        balance(true);
      } else {
        state.custom = n;
        select('custom');
      }
      closeEditor();
      notify();
    };
    field.onkeydown = e => {
      e.stopPropagation();
      if (e.key==='Enter') action('apply').click();
      if (e.key==='Escape') closeEditor();
    };
    action('totals').onclick = () => { state.totals = !state.totals; balance(true); notify(); };
    action('reset').onclick = () => {
      cancelDrag();
      closeEditor();
      state.left = [];
      state.right = [];
      for (const side of sides) drawPan(side);
      balance(true);
      notify();
    };

    function tap(source) {
      if (editing) return;
      if (source.dataset.kind) return select(source.dataset.kind);
      const side = source.closest('[data-pan]').dataset.pan;
      if (!source.hasAttribute('data-index')) return place(side,pieceFor(chosen));
      const i = Number(source.dataset.index);
      if (typeof state[side][i]==='number') edit(side,i);
      else place(null,null,side,i);
    }
    const selector = '[data-index],[data-kind],.balance-target';
    function cancelDrag() {
      if (!drag) return;
      drag.preview?.remove();
      drag.source.classList.remove('balance-held');
      for (const side of sides) pans[side].classList.remove('balance-over');
      trash.close();
      drag = null;
    }
    stage.addEventListener('pointerdown', e=>{
      const source = e.target.closest(selector);
      if (!source || drag || editing || e.button || !e.isPrimary) return;
      e.preventDefault();
      const from = source.closest('[data-pan]')?.dataset.pan;
      const index = Number(source.dataset.index);
      const piece = from ? state[from][index] : pieceFor(source.dataset.kind);
      drag = {id:e.pointerId,source,from,index,piece,x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    });
    function follow(e) {
      if (drag?.id!==e.pointerId || drag.piece===undefined) return;
      if (!drag.preview) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        drag.preview = document.createElement('div');
        drag.preview.className = 'balance-ghost';
        drag.preview.innerHTML = icon(typeof drag.piece==='number'?'custom':drag.piece);
        stage.append(drag.preview);
        if (drag.from) {
          drag.source.classList.add('balance-held');
          trash.show();
        }
      }
      const r = stage.getBoundingClientRect();
      drag.preview.style.left = 100*(e.clientX-r.left)/r.width+'%';
      drag.preview.style.top = 100*(e.clientY-r.top)/r.height+'%';
      trash.move(e);
      drag.to = sides.find(side=>{
        const zone = pans[side].querySelector('.balance-zone').getBoundingClientRect();
        return e.clientX>=zone.left && e.clientX<=zone.right && e.clientY>=zone.top && e.clientY<=zone.bottom;
      });
      for (const side of sides) pans[side].classList.toggle('balance-over',side===drag.to && side!==drag.from && !full(side));
    }
    stage.addEventListener('pointermove',follow);
    stage.addEventListener('pointerup',e=>{
      if (drag?.id!==e.pointerId) return;
      follow(e);
      const {source,from,index,to,piece,preview,x,y} = drag;
      const remove = from && trash.finish(e);
      cancelDrag();
      if (!preview) {
        if (Math.hypot(e.clientX-x,e.clientY-y)<5) tap(source);
      } else if (remove || to) place(remove ? null : to,piece,from,index);
    });
    for (const event of ['pointercancel','lostpointercapture']) stage.addEventListener(event,e=>{
      if (drag?.id===e.pointerId) cancelDrag();
    });
    stage.addEventListener('click',e=>{
      const source = e.target.closest(selector);
      if (source && !e.detail) tap(source);
    });
    scene.addEventListener('keydown',e=>{
      const source = e.target.closest(selector);
      if (!source || editing) return;
      const side = source.closest('[data-pan]').dataset.pan;
      const i = Number(source.dataset.index);
      if (e.key==='Enter'||e.key===' ') tap(source);
      else if (Number.isInteger(i) && ['Delete','Backspace','ArrowLeft','ArrowRight'].includes(e.key)) {
        const to = e.key==='ArrowLeft'?'left':e.key==='ArrowRight'?'right':null;
        place(to,state[side][i],side,i);
        pans[to || side].querySelector('.balance-target').focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    tile._boardGetState = () => ({...state,left:state.left.slice(),right:state.right.slice()});
    tile._boardSetState = data => { cancelDrag(); closeEditor(); state = normalize(data); render(); };
    const cleanup = tile._cleanup;
    tile._cleanup = () => { cancelDrag(); cancelAnimationFrame(frame); cleanup?.(); };
  }
  window.TeacherTilesScale = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();
