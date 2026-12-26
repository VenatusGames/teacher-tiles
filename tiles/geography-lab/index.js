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
