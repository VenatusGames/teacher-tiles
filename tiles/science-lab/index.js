(() => {
  'use strict';
  if(window.TeacherTilesScience)return;
  const activities={solarsystem,moonphases,circuitbuilder,microscope,humanbody,magnetlab};
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icon={
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    play:'M6 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9',
    labels:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
  };
  const button=(act,label,body,pressed)=>`<button type="button" class="board-tool-button" data-act="${act}" title="${label}" aria-label="${label}" ${pressed===undefined?'':'aria-pressed="'+pressed+'"'}>${body??`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon[act]}"/></svg>`}</button>`;
  const select=(act,label,names,value)=>`<select aria-label="${label}" data-choice="${act}">${names.map((n,i)=>`<option value="${i}" ${i===value?'selected':''}>${n}</option>`).join('')}</select>`;
  const reset=()=>button('reset','Reset');
  const at=(x,y)=>`translate(${x} ${y})`;
  const text=(x,y,str,size=15,fill='currentColor',weight=650)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}" font-weight="${weight}">${str}</text>`;
  const hit=(key,label,x,y,body,draggable=false)=>`<g data-key="${key}" role="button" tabindex="0" aria-label="${label}" transform="${at(x,y)}" ${draggable?'data-drag=""':''}>${body}</g>`;
  const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const art=body=>`<svg class="sci-art" viewBox="0 0 480 300">${body}</svg>`;
  const grad=(id,a,b,c)=>`<radialGradient id="${id}" cx=".33" cy=".25" r=".8"><stop stop-color="${a}"/><stop offset=".68" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  let sequence=0;
  function build(m,type,data,live){
    const root=m.querySelector('.sci-surface'),bar=m.querySelector('.board-tool-actions');
    const normalize=v=>window.TeacherTilesTemplateContract.getScienceState(type,v);
    const s=normalize(data),id='sci'+(++sequence)+'-';
    const tool=activities[type](s,root,id);
    let drag=null,visible=false,nudity;
    if(type==='humanbody'&&live){
      window.TeacherTilesSettings?.ensure(m);
      const panel=m.querySelector('.tile-settings-panel');
      if(panel){
        const row=document.createElement('div');
        row.className='tile-settings-switch-row';
        row.innerHTML='<span>Show Nudity</span><button type="button" class="tile-settings-switch" role="switch" aria-label="Show Nudity"><i aria-hidden="true"></i></button>';
        panel.append(row);nudity=row.querySelector('button');
        nudity.addEventListener('click',()=>{s.showNudity=!s.showNudity;paint();notifyBoardChanged(type)});
      }
    }
    function paint(){
      root.classList.remove('sci-removing');
      nudity?.setAttribute('aria-checked',String(s.showNudity));
      root.innerHTML=tool.view();
      bar.innerHTML=tool.controls();
      if(live)tool.attach?.(visible);
    }
    paint();
    if(!live)return;
    function change(key,value,focus){
      const before=JSON.stringify(s);
      if(key==='reset'){Object.assign(s,normalize());tool.clear?.()}
      else tool.act(key,value);
      paint();
      if(focus)m.querySelector(focus)?.focus({preventScroll:true});
      if(before!==JSON.stringify(s))notifyBoardChanged(type);
    }
    for(const el of [root,bar]){
      el.addEventListener('click',e=>{
        const b=e.target.closest('[data-act],[data-key]');
        if(!b||drag||(e.detail&&b.hasAttribute('data-drag')))return;
        const attr=b.hasAttribute('data-act')?'data-act':'data-key';
        const k=b.getAttribute(attr);
        change(k,null,!e.detail&&'['+attr+'="'+k+'"]');
      });
      el.addEventListener('change',e=>{
        const k=e.target.dataset.choice;
        if(k)change(k,+e.target.value,'[data-choice="'+k+'"]');
      });
    }
    root.addEventListener('keydown',e=>{
      const k=e.target.dataset.key;
      if(!k)return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();change(k,null,'[data-key="'+k+'"]')}
      else if(tool.nudge&&e.key.startsWith('Arrow')){
        e.preventDefault();e.stopPropagation();
        tool.nudge(k,e.key);paint();root.querySelector('[data-key="'+k+'"]')?.focus();notifyBoardChanged(type);
      }
    });
    const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.querySelector('svg').getScreenCTM().inverse());
    root.addEventListener('pointerdown',e=>{
      const b=e.target.closest('[data-drag]');
      if(!b||e.button||!e.isPrimary||drag)return;
      e.preventDefault();e.stopPropagation();bringToFront(m);
      drag={key:b.dataset.key,start:point(e),pointer:e.pointerId,state:structuredClone(s)};
      root.setPointerCapture(e.pointerId);
    });
    root.addEventListener('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      const p=point(e);
      if(!drag.moved&&Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<3)return;
      drag.moved=true;tool.move(drag,p);
    });
    function finish(e){
      if(drag?.pointer!==e.pointerId)return;
      const d=drag;drag=null;
      if(e.type!=='pointerup'){Object.assign(s,d.state);paint();return}
      if(!d.moved){change(d.key);return}
      tool.release?.(d,point(e));paint();
      if(JSON.stringify(s)!==JSON.stringify(d.state))notifyBoardChanged(type);
    }
    for(const k of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(k,finish);
    const observer=tool.visible?new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;tool.visible(visible);
    }):null;
    observer?.observe(root);
    m._boardGetState=()=>structuredClone(tool.snapshot?.()??s);
    m._boardSetState=v=>{drag=null;Object.assign(s,normalize(v));tool.clear?.();paint()};
    const cleanup=m._cleanup;
    m._cleanup=()=>{observer?.disconnect();tool.visible?.(false);cleanup?.()};
  }

  const sky=()=>rect(0,0,480,300,19,'#0e1936')+repeat(130,i=>dot((i*179%457)+11,(i*i*41%283)+8,.4+i%5*.15,i%3?'#dfedff63':'#fafbffd4'));
  // NASA Planetary Fact Sheet. Only orbital periods are proportional.
  function solarsystem(s,root,id){
    const planets=[
      ['Mercury',88,6,'#cfbab1',-2.5],['Venus',224.7,8,'#f5ac55',.77],['Earth',365.2,10,'#4699fa',-.51],
      ['Mars',687,8,'#ef8360',2.15],['Jupiter',4331,17,'#dcaf89',3.38],['Saturn',10747,14,'#ebcb86',.30],
      ['Uranus',30589,11,'#6cdddb',-1.86],['Neptune',59800,11,'#416add',2.38]
    ];
    const speeds=[6,24,120,600];
    let day=s.day,frame=0,last=0,nodes=[];
    const position=i=>{
      const angle=planets[i][4]+day*2*Math.PI/planets[i][1];
      const radius=42+i*24;
      return at(240+Math.cos(angle)*radius,130+Math.sin(angle)*radius*.52);
    };
    function tick(t){
      day+=clamp(t-last,0,100)*speeds[s.speed]/1000;last=t;
      nodes.forEach((n,i)=>n.setAttribute('transform',position(i)));
      frame=requestAnimationFrame(tick);
    }
    function visible(on){
      cancelAnimationFrame(frame);
      if(on&&!s.paused){last=performance.now();frame=requestAnimationFrame(tick)}
    }
    return {
      visible,clear(){day=s.day},snapshot:()=>({...s,day:Math.round(day)}),
      attach(on){nodes=[...root.querySelectorAll('[data-key]')];visible(on)},
      view(){
        const [name,days,,color]=planets[s.planet];
        return art(sky()+`<defs>${grad(id+'sun','#fffbd6','#ffbd37','#ff761e')}${'<radialGradient id="'+id+'glow"><stop stop-color="#ffc667"/><stop offset="1" stop-color="#fa912700"/></radialGradient>'}
        ${repeat(8,i=>grad(id+i,'#fffeee',planets[i][3],'#162048'))}</defs>`+
        repeat(8,i=>`<ellipse cx="240" cy="130" rx="${42+i*24}" ry="${(42+i*24)*.52}" fill="none" stroke="${s.planet===i?color:'#8caedf47'}" stroke-width="${s.planet===i?1.6:1}"/>`)+
        dot(240,130,49,'url(#'+id+'glow)')+dot(240,130,19,'url(#'+id+'sun)')+
        planets.map(([name,,r],i)=>`<g tabindex="0" role="button" aria-label="${name}" data-key="${i}" transform="${position(i)}"><title>${name}</title>
          ${dot(0,0,16,'transparent')}${dot(0,0,r,'url(#'+id+i+')')}
          ${i===2?'<path fill="#90da83" d="M-8-4 -4-8 1-6 -3-2 0 2 -4 5 -6 0ZM3 1 9-2 7 5 3 7Z"/>':''}
          ${i===4?'<path fill="none" stroke="#96503f99" stroke-width="3" d="M-15-6q14 5 30 0M-16 2q15 6 32 0M-12 9q12 4 24 0"/><ellipse cx="7" cy="6" rx="4" ry="2.5" fill="#b9593c"/>':''}
          ${i===5?'<path d="M-13-4A24 6 0 1 0 13-5" transform="rotate(-21)" stroke="#fce0ab" stroke-width="3.5" fill="none"/>':''}
          ${i===s.planet?`<circle r="${r+4}" stroke="white" stroke-width="1.6" fill="none"/>`:''}</g>`).join('')+
          text(240,270,name+'  ·  '+days.toLocaleString('en-US')+' Earth days per orbit',16,'white',750)+
          text(240,290,'Sizes and distances not to scale',12,'#a1b4d8'));
      },
      controls:()=>select('planet','Planet',planets.map(a=>a[0]),s.planet)+button(s.paused?'play':'pause',s.paused?'Play':'Pause')+
        button('speed','Earth Days per Second',speeds[s.speed]+' d/s')+reset(),
      act(k,v){
        s.day=Math.round(day);
        if(k==='planet')s.planet=v;
        else if(k==='speed')s.speed=(s.speed+1)%4;
        else if(k==='pause'||k==='play')s.paused=!s.paused;
        else s.planet=+k;
      }
    };
  }

  function moonphases(s,root,id){
    const phases=['New Moon','Waxing Crescent','First Quarter','Waxing Gibbous','Full Moon','Waning Gibbous','Third Quarter','Waning Crescent'];
    const fraction=i=>(1-Math.cos(Math.PI*i/4))/2;
    function moon(i,r,x,y){
      const w=Math.abs(Math.cos(i*Math.PI/4))*r;
      const bright=i&&`<path d="M0 -${r}A${r} ${r} 0 0 1 0 ${r} ${w<.01?'L0 -'+r:`A${w} ${r} 0 0 ${i>2&&i<6?1:0} 0 -${r}`}" fill="url(#${id}light)"/>`;
      return `<g transform="${at(x,y)} rotate(${s.south?180:0}) scale(${i>4?-1:1} 1)">${dot(0,0,r,'#2b3b5b')}${bright||''}</g>`;
    }
    function choose(p){s.phase=clamp(Math.round((p.x-44)/56),0,7)}
    return {
      view:()=>art(sky()+`<defs>${grad(id+'light','#fffdf0','#e0e5ed','#a6b3ce')}</defs>`+
        moon(s.phase,81,240,96)+`<g transform="${at(240,96)} rotate(${s.south?180:0})" opacity=".23" fill="#475774">`+
        [[-30,-26,21],[-7,-39,12],[34,-18,15],[22,5,11],[-50,4,14],[-29,15,9],[45,23,6],[-18,51,10],[32,49,5],[1,10,4],[-9,-4,4]].map(([x,y,r])=>dot(x,y,r,'#516483')).join('')+'</g>'+
        text(240,204,s.labels?phases[s.phase]:'Phase '+(s.phase+1),21,'#fff',800)+
        text(240,224,Math.round(fraction(s.phase)*100)+'% illuminated',13,'#bbcee7')+
        repeat(8,i=>hit(i,'Phase '+(i+1),44+i*56,262,rect(-27,-30,54,60,8,'transparent')+moon(i,16,0,0)+
          (s.phase===i?'<circle r="22" fill="none" stroke="#78b7ff" stroke-width="3"/>':''),true))),
      controls:()=>button('back','Previous Phase')+button('next','Next Phase')+button('labels','Phase Names',undefined,s.labels)+button('side','Switch Hemisphere',s.south?'Southern':'Northern'),
      act(k){
        if(k==='side')s.south=!s.south;
        else if(k==='labels')s.labels=!s.labels;
        else s.phase=k==='back'?(s.phase+7)%8:k==='next'?(s.phase+1)%8:Number(k);
      },
      move(d,p){choose(p);root.innerHTML=this.view()},
      nudge(k,key){this.act(key==='ArrowLeft'?'back':'next')}
    };
  }


  // Both labs keep positions in the board's own coordinates, even when zoomed.
  function bench(id,content,tray,message){
    return `<svg class="sci-art" viewBox="0 0 480 250">
      <defs><pattern id="${id}dots" width="15" height="15" patternUnits="userSpaceOnUse">
      ${dot(7,7,1,'#8193ac49')}</pattern></defs>
      ${rect(0,0,480,250,16,'var(--sci-paper)')+rect(0,0,480,250,16,'url(#'+id+'dots)')}
      <g class="sci-work">${content}</g>
      </svg><svg class="sci-art sci-tray" viewBox="0 0 480 52">
      ${tray}${text(350,23,message[0],14,'currentColor',740)}${text(350,41,message[1],12,'#748299')}
    </svg>`;
  }
  function shift(piece,key){
    piece.x+=key==='ArrowRight'?8:key==='ArrowLeft'?-8:0;
    piece.y+=key==='ArrowDown'?8:key==='ArrowUp'?-8:0;
  }
  function trayItem(i,name,shape){
    return hit('new'+i,'Add '+name,38+73*i,26,
      rect(-34,-22,68,48,11,'var(--sci-paper)')+shape+text(0,19,name,11),true);
  }
  function slot(items){
    for(const y of [61,180,121])for(const x of [80,190,300,408])
      if(!items.some(p=>Math.abs(p.x-x)<95&&Math.abs(p.y-y)<55))return {x,y};
    return {x:240,y:125};
  }
  function circuitbuilder(s,root,id){
    let start=null,notice='';
    const names=['Battery','Switch','Bulb'];
    const point=n=>{
      const p=s.parts[n>>1];
      return [p.x+(n%2?37:-37),p.y+8];
    };
    function add(kind,pos){
      if(!kind&&s.parts.some(p=>!p.kind)){notice='One battery per circuit';return}
      if(s.parts.length>=16){notice='Parts tray is full';return}
      s.parts.push({kind,...pos,closed:false});return s.parts.length-1;
    }
    function remove(i){
      s.parts.splice(i,1);
      s.wires=s.wires.filter(([a,b])=>a>>1!==i&&b>>1!==i)
        .map(([a,b,...bend])=>[a>2*i?a-2:a,b>2*i?b-2:b,...bend]);
      start=null;
    }
    function clampPart(p){
      p.x=clamp(Math.round(p.x),48,432);p.y=clamp(Math.round(p.y),43,218);
    }
    function connect(a,b){
      start=null;
      if(a===b||b<0)return;
      const i=s.wires.findIndex(([x,y])=>a===x&&b===y||a===y&&b===x);
      if(i>=0)s.wires.splice(i,1);
      else if(s.wires.length<40)s.wires.push([a,b]);
      else notice='Wire limit reached';
    }
    // Collapse ideal conductors, then solve equal-resistance bulb junctions
    // with the supply held at 0 and 1. Floating networks have no voltage drop.
    function solve(){
      const net=Array.from({length:s.parts.length*2},(_,i)=>i);
      function join(a,b){
        const prev=net[b];
        net.forEach((n,i)=>{if(n===prev)net[i]=net[a]});
      }
      s.wires.forEach(([a,b])=>join(a,b));
      s.parts.forEach((p,i)=>{if(p.kind===1&&p.closed)join(i*2,i*2+1)});
      const source=s.parts.findIndex(p=>!p.kind)*2;
      if(source<0)return [];
      const zero=net[source],one=net[source+1];
      if(zero===one)return null;
      const neighbors=net.map(()=>[]);
      s.parts.forEach((p,i)=>{
        const a=net[i*2],b=net[i*2+1];
        if(p.kind===2&&a!==b){neighbors[a].push(b);neighbors[b].push(a)}
      });
      const voltage=net.map(()=>0);voltage[one]=1;
      for(let pass=0;pass<800;pass++){
        let delta=0;
        neighbors.forEach((links,n)=>{
          if(n===zero||n===one||!links.length)return;
          const v=links.reduce((sum,i)=>sum+voltage[i],0)/links.length;
          delta=Math.max(delta,Math.abs(v-voltage[n]));voltage[n]=v;
        });
        if(delta<1e-8)break;
      }
      return s.parts.map((p,i)=>p.kind===2?Math.abs(voltage[net[i*2]]-voltage[net[i*2+1]]):0);
    }
    function shape(kind,on=false,v=0){
      const base=rect(-38,5,76,6,3,'#70849c');
      if(kind===0)return base+rect(-31,-13,60,39,6,'#28364e')+rect(7,-13,22,39,4,'#f8a33f')+
        rect(28,0,4,15,2,'#91a0ae')+rect(-28,-10,54,5,2,'#ffffff38')+text(-15,13,'−',19,'white')+text(18,13,'+',18,'#482b09');
      if(kind===1)return rect(-36,6,72,13,5,'#536980')+rect(-32,8,64,4,2,'#91a5c1')+
        `<path d="M-26 4H26" transform="rotate(${on?0:-34} -26 4)" fill="none" stroke="${on?'#16b28d':'#ec7c46'}" stroke-linecap="round" stroke-width="9"/>`+
        dot(-26,4,5,'#37475c')+dot(26,4,5,'#37475c')+text(0,30,on?'ON':'OFF',10);
      return base+(v>.003?dot(0,-14,27+18*v,'url(#'+id+'halo)'):'')+
        `<path d="M-12 3C-12-4-21-4-21-18a21 21 0 1 1 42 0C21-4 12-4 12 3Z" fill="${v>.75?'#fff394':v>.003?'#ffdb95':'#dfedf9'}" stroke="${v>.003?'#ffb329':'#94b0c7'}" stroke-width="2.5"/>
        <path d="M-5 3V-10l-4-8 6 3 3-4 3 4 6-3-4 8V3" stroke="${v>.003?'#eb8c19':'#67809a'}" stroke-width="2" fill="none"/>
        <path d="M-14-22q2-7 10-10" stroke="white" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${rect(-15,0,30,18,4,'#748aa1')}<path d="M-14 5h28m-28 7h28" stroke="#dce5ef" stroke-width="3"/>`;
    }
    function content(power){
      const wires=s.wires.map(([a,b,x,y],i)=>{
        const [l,t]=point(a),[r,u]=point(b);
        const mx=x??(l+r)/2,my=y??(t+u)/2;
        const path=`M${l} ${t} Q${mx*2-(l+r)/2} ${my*2-(t+u)/2} ${r} ${u}`;
        return hit('w'+i,'Drag to bend or tap to remove wire',0,0,`<path d="${path}" stroke="transparent" stroke-width="16" fill="none"/>
          <path d="${path}" stroke="${power?'#3b78d9':'#ea465b'}" stroke-width="5" fill="none" stroke-linecap="round"/>`+dot(mx,my,4,'#99c8ff'),true);
      }).join('');
      return wires+s.parts.map((p,i)=>hit('p'+i,names[p.kind]+(p.kind===1?' · tap to switch':''),p.x,p.y,
        shape(p.kind,p.closed,power?.[i]),true)).join('')+repeat(2*s.parts.length,i=>hit('t'+i,names[s.parts[i>>1].kind]+' terminal '+(i+1),...point(i),
          dot(0,0,15,'transparent')+dot(0,0,10,start===i?'#ffac22':'#435970')+dot(0,0,7,'#d8e4f1')+dot(0,0,4,'#182c46'),true))+
          '<path class="sci-lead" stroke="#4186ef" stroke-width="4" stroke-dasharray="7 4" fill="none" pointer-events="none"/>';
    }
    function preset(k){
      const parallel=k==='parallel';
      s.parts=[{kind:0,x:116,y:48},{kind:1,x:364,y:48},{kind:2,x:116,y:176},{kind:2,x:364,y:176}]
        .map(p=>({...p,closed:p.kind===1}));
      s.wires=parallel?[[0,4],[1,2],[3,7],[4,6,227,115],[5,7,278,228]]:[[0,4],[1,2],[3,7],[5,6]];
    }
    return {
      clear(){start=null;notice=''},
      view(){
        const power=solve(),lit=power?.filter(v=>v>.003).length;
        const caption=notice||(!power?'Short circuit':start!==null?'Select another terminal':lit?lit+' bulb'+(lit>1?'s':'')+' lit':'Tap or drag between terminals');
        return bench(id,`<defs>${grad(id+'halo','#ffdb47','#ffc74a51','#ffce5100')}</defs>`+content(power),
          names.map((n,i)=>trayItem(i,n,`<g transform="translate(0 -7) scale(.45)">${shape(i)}</g>`)).join(''),
          [caption,power?'Drag wires to bend · Tap to remove':'Remove the bypass wire']);
      },
      controls:()=>button('series','Series Preset','Series')+button('parallel','Parallel Preset','Parallel')+button('clear','Clear Board','Clear')+reset(),
      act(k){
        notice='';
        const i=+k.slice(1);
        if(k[0]==='t'){if(start===null)start=i;else connect(start,i);return}
        start=null;
        if(k.startsWith('new'))add(+k.slice(3),slot(s.parts));
        else if(k==='clear'){s.parts=[];s.wires=[]}
        else if(k==='series'||k==='parallel')preset(k);
        else if(k[0]==='w')s.wires.splice(i,1);
        else if(s.parts[i]?.kind===1)s.parts[i].closed=!s.parts[i].closed;
      },
      move(d,p){
        const i=+d.key.slice(1);
        notice='';
        if(d.key[0]==='t'){
          root.querySelector('.sci-lead').setAttribute('d','M'+point(i)+'L'+p.x+' '+p.y);return;
        }
        if(d.key[0]==='w')s.wires[i].splice(2,2,clamp(Math.round(p.x),8,472),clamp(Math.round(p.y),8,242));
        else{
          if(d.key.startsWith('new')){
            if(d.index===undefined)d.index=add(+d.key.slice(3),{x:p.x,y:p.y})??-1;
            if(d.index<0)return;
          }
          const part=s.parts[d.index??i];
          part.x=p.x+(d.state.parts[i]?.x-d.start.x||0);
          part.y=p.y+(d.state.parts[i]?.y-d.start.y||0);
          clampPart(part);
        }
        d.power??=solve();
        root.querySelector('.sci-work').innerHTML=content(d.power);
        root.classList.toggle('sci-removing',p.y>250&&!d.key.startsWith('new'));
      },
      release(d,p){
        const i=+d.key.slice(1);
        if(d.key[0]==='t'){
          const b=s.parts.flatMap((_,j)=>[2*j,2*j+1]).find(j=>{
            const [x,y]=point(j);return Math.hypot(p.x-x,p.y-y)<19;
          });
          connect(i,b??-1);
        }else if(p.y>250||p.y<0||p.x<0||p.x>480){
          if(d.key[0]==='w')s.wires.splice(i,1);
          else if((d.index??i)>=0)remove(d.index??i);
        }
      },
      nudge(k,key){
        if(k[0]!=='p')return;
        const p=s.parts[+k.slice(1)];shift(p,key);clampPart(p);
      }
    };
  }
  function microscope(s,root,id){
    const slides=[
      ['Onion Skin','Plant cells','Cell wall','Nucleus','The walls give each','cell a clear edge.'],
      ['Cheek Cells','Animal cells','Cell membrane','Nucleus','These cells have no','rigid cell wall.'],
      ['Pond Water','Paramecium','Cilia','Nucleus','Tiny hairs help it','move through water.'],
      ['Leaf Surface','Leaf epidermis','Guard cells','Pore','Guard cells control','the pore opening.']
    ];
    const scale=()=>[1,2,4][s.zoom];
    const limit=()=>Math.round(115*(1-1/scale()));
    function center(){
      s.x=clamp(s.x,-limit(),limit());s.y=clamp(s.y,-limit(),limit());
    }
    function transform(){
      return `translate(149 150) scale(${scale()}) translate(${s.x} ${s.y})`;
    }
    function cells(){
      const flecks=repeat(250,i=>dot((i*79%263)-131,(i*i*17%269)-134,.45+i%3*.25,'#14345525'));
      if(s.slide===0)return rect(-150,-150,300,300,0,'#6f3b87')+repeat(55,i=>{
        const row=Math.floor(i/5)-5;
        return `<g transform="${at((i%5-2)*72-(row%2)*27,row*30)}">
          ${rect(-35,-14,70,28,5,i%3?'#edbfeb':'#f5d2e9')}
          ${rect(-31,-11,62,22,5,'#ffdeed')}
          ${dot(i%2?16:-15,3,5,'#8a468a')}${dot(i%2?15:-16,2,2,'#562d75')}</g>`;
      })+flecks;
      if(s.slide===1)return rect(-150,-150,300,300,0,'#dcf4ff')+repeat(25,i=>{
        const row=Math.floor(i/5)-2;
        return `<g transform="${at((i%5-2)*63+row%2*20,row*58)} rotate(${i*127})">
          <path d="M-29-1Q-25-20-10-26Q5-32 23-14Q36-3 22 19Q16 30-11 26Q-35 21-29-1Z" fill="#8ebfe9ac" stroke="#498abb" stroke-width="1.3"/>
          ${dot(-4,6,8,'#485fa9')}${dot(-6,4,3,'#354678')}</g>`;
      })+flecks;
      if(s.slide===2)return rect(-150,-150,300,300,0,'#b7e2de')+repeat(9,i=>`<g transform="${at((i%3-1)*92,(Math.floor(i/3)-1)*106)} rotate(${i*65+36})">
        ${repeat(62,k=>{
          const a=k*Math.PI/31,x=28*Math.sin(a),y=52*Math.cos(a);
          return `<path d="M${x} ${y}l${7*Math.sin(a)+2} ${6*Math.cos(a)}" stroke="#357f85" stroke-width="1.1"/>`;
        })}
        <ellipse rx="29" ry="53" fill="#68b9b4" stroke="#33878b" stroke-width="2"/>
        <ellipse rx="24" ry="48" fill="#8fd3c5"/>
        <ellipse rx="9" ry="16" cx="-4" cy="3" fill="#276d74"/>
        ${dot(7,-32,7,'#dcfff3')}${dot(-3,31,9,'#d6f7e4')}
        ${repeat(34,n=>dot(n*43%38-19,n*n*3%73-36,1+n%2,'#16495550'))}</g>`)+flecks;
      return rect(-150,-150,300,300,0,'#c4eda5')+repeat(25,i=>`<g transform="${at((i%5-2)*72,(Math.floor(i/5)-2)*65)}">
        <path d="M-36-32Q-11-21 0-32T36-32V33Q12 22 0 33T-36 33Z" fill="#cbec95" stroke="#7eba78" stroke-width="1.6"/>
        ${i%2?'':`<g transform="rotate(${i*47})">${dot(0,0,13,'#214c41')}
        ${repeat(2,k=>`<g transform="scale(${k?-1:1} 1)">
          <path d="M-3-18C-30-15-27 20-3 18Q6 16-4 7Q-10 0-3-8Q5-15-3-18" fill="#62b558" stroke="#39784c"/>
          ${repeat(6,j=>dot(-10-j%2*4,j*4-10,1.7,'#296443'))}</g>`)}</g>`}
      </g>`)+flecks;
    }
    return {
      view(){
        center();
        const [name,group,a,b,c,d]=slides[s.slide];
        return art(`<defs><clipPath id="${id}lens"><circle cx="149" cy="150" r="128"/></clipPath>
          ${grad(id+'shade','#112b4900','#112b4900','#13365945')}</defs>`+
          dot(149,150,141,'#26344b')+dot(149,150,134,'#64788e')+
          `<g clip-path="url(#${id}lens)"><g class="sci-slide" transform="${transform()}">${cells()}</g></g>`+
          dot(149,150,128,'url(#'+id+'shade)')+
          hit('lens','Pan specimen with arrow keys or drag',149,150,dot(0,0,131,'transparent'),true)+
          text(383,48,group,14,'#4489e5')+text(383,75,name,20,'currentColor',800)+
          (s.labels?text(383,113,'Look for',13,'#718399')+text(383,137,a,16)+text(383,158,b,16)+text(383,198,c,14)+text(383,216,d,14):'')+
          text(383,259,'Illustrated slide',13,'#73869c')+text(383,278,s.zoom?'Drag to explore':'Zoom in to explore',12,'#73869c'));
      },
      controls:()=>select('slide','Specimen',slides.map(a=>a[0]),s.slide)+button('zoom','Magnification',scale()+'×')+button('labels','Show Clues',undefined,s.labels)+reset(),
      act(k,v){
        if(k==='slide')Object.assign(s,{slide:v,x:0,y:0});
        if(k==='zoom'||k==='lens')s.zoom=(s.zoom+1)%3;
        if(k==='labels')s.labels=!s.labels;
      },
      move(d,p){
        s.x=Math.round(d.state.x+(p.x-d.start.x)/scale());
        s.y=Math.round(d.state.y+(p.y-d.start.y)/scale());center();
        root.querySelector('.sci-slide').setAttribute('transform',transform());
      },
      nudge(k,key){
        s.x+=key==='ArrowRight'?10:key==='ArrowLeft'?-10:0;
        s.y+=key==='ArrowDown'?10:key==='ArrowUp'?-10:0;
      }
    };
  }


  // Keep the two OpenStax plates intact. The nested viewports frame individual
  // figures and omit the surrounding columns, including adjacent captions.
  const plateBase=new URL('.',document.currentScript?.src||new URL('/tiles/science-lab/index.js',document.baseURI));
  function humanbody(s,root,id){
    const systems=[
      ['Skeletal','I',492,0,303,264,'Bones support the body and protect organs.'],
      ['Cardiovascular','I',492,1091,313,266,'The heart pumps blood through blood vessels.'],
      ['Respiratory','II',522,0,287,269,'The lungs exchange oxygen and carbon dioxide.'],
      ['Digestive','II',0,551,319,286,'Digestion breaks down food for absorption.'],
      ['Nervous','I',470,550,332,291,'Nerves carry signals to and from the brain.'],
      ['Muscular','I',0,550,302,263,'Muscles pull on bones to move the body.']
    ];
    let info=false;
    // Modesty overlays use the printed figure's own coordinates so they never
    // drift at different tile sizes, zoom levels or during comparison.
    const shorts=(x,y,w)=>`<g transform="translate(${x} ${y}) scale(${w/96} 1)">
      <path d="M-45 0Q0 6 45 0L47 52Q24 56 2 53L0 47 -2 53Q-24 56-47 52Z" fill="#385781"/>
      <path d="M-46 2Q0 9 46 2" stroke="#6993b9" stroke-width="6" fill="none"/></g>`;
    function cover(n){
      if(s.showNudity)return '';
      if(n===1)return shorts(187,248,99);
      if(n===2)return shorts(184,229,97)+
        '<path d="M135 123Q184 129 232 123L226 173H142Z" fill="#466a94"/>'+
        '<svg x="132" y="94" width="96" height="76" viewBox="132 94 96 76" overflow="hidden"><image href="'+plateBase+'Organ_Systems_II.jpg" x="-522" y="0" width="975" height="1618" clip-path="url(#'+id+'lungs)"/></svg>';
      if(n===3)return shorts(193,282,96);
      return '';
    }
    function diagram(n,x,w){
      const [name,file,left,top,width,cut]=systems[n];
      const clip=id+'figure'+x;
      const view=s.zoom===0?[0,0,width,527]:[0,s.zoom===1?0:256,width,271];
      const h=s.compare?260:292;
      return `<svg x="${x}" y="3" width="${w}" height="${h}" viewBox="${view.join(' ')}" overflow="hidden">
        <clipPath id="${clip}"><path d="M${n===4?22:0} 0H${cut}V185H${width}V527H0V112H${n===4?22:0}Z"/></clipPath>
        <image href="${plateBase}Organ_Systems_${file}.jpg" x="${-left}" y="${-top}" width="${file==='I'?978:975}" height="${file==='I'?1616:1618}" clip-path="url(#${clip})"/>
        ${cover(n)}
      </svg>`+(s.compare?text(x+w/2,286,name,17,'#263749',760):'');
    }
    return {
      clear(){info=false},
      view(){
        if(info)return `<div class="sci-credit"><b>Diagram Credits</b><span>OpenStax College · Connexions<br>Anatomy &amp; Physiology</span>
          <span>${['I','II'].map(k=>`<a href="https://commons.wikimedia.org/wiki/File:Organ_Systems_${k}.jpg" target="_blank" rel="noopener">Organ Systems ${k}</a>`).join(' · ')}</span>
          <span>Individual figures shown from the original plates under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</span></div>`;
        const pane=rect(0,0,480,300,15,'white')+'<defs><clipPath id="'+id+'lungs"><path d="M145 150Q145 100 173 94L190 94Q220 100 225 151L222 167H146Z"/></clipPath></defs>';
        if(s.compare)return art(pane+diagram(s.selected,2,236)+diagram(s.second,242,236)+rect(239,12,2,276,1,'#edf1f8'));
        const details=systems[s.selected][6];
        const split=details.lastIndexOf(' ',27);
        return art(pane+diagram(s.selected,0,235)+systems.map(([name],i)=>{
          const active=i===s.selected;
          return hit(i,name,356,23+i*39,rect(-113,-16,226,33,11,active?'#316ddc':'#f1f4f8')+
            text(0,5,name,15,active?'#fff':'#31445c',720));
        }).join('')+text(355,257,details.slice(0,split),14,'#40516c')+text(355,277,details.slice(split+1),14,'#40516c'));
      },
      controls(){
        if(info)return button('info','Back to Diagrams','Back');
        return (s.compare?button('left','Change Left Diagram','Left ›')+button('right','Change Right Diagram','Right ›'):'')+
          button('compare','Compare Systems',s.compare?'Single':'Compare')+
          button('zoom','Cycle Diagram Detail',['Full','Upper','Lower'][s.zoom])+button('info','Diagram Credits','ⓘ');
      },
      act(k){
        if(k==='info'){info=!info;return}
        if(k==='compare')s.compare=!s.compare;
        else if(k==='zoom')s.zoom=(s.zoom+1)%3;
        else if(k==='left')s.selected=(s.selected+1)%systems.length;
        else if(k==='right')s.second=(s.second+1)%systems.length;
        else s.selected=Number(k);
        if(s.second===s.selected){
          if(k==='left')s.selected=(s.selected+1)%systems.length;
          else s.second=(s.second+1)%systems.length;
        }
      }
    };
  }

  function magnetlab(s,root,id){
    const types=['Bar','Horseshoe','Disc'];
    let selected=0,motion=[],notice='';
    function size(p){
      const [x,y]=[[52,18],[36,36],[29,29]][p.kind];
      return p.turn%2?[y,x]:[x,y];
    }
    function constrain(p){
      const [w,h]=size(p);p.x=clamp(Math.round(p.x),w+2,478-w);p.y=clamp(Math.round(p.y),h+2,248-h);
    }
    function poles(p){
      const dx=[1,0,-1,0][p.turn],dy=[0,1,0,-1][p.turn];
      return [-1,1].map(sign=>{
        const x=sign*[46,23,24][p.kind],y=p.kind===1?-31:0;
        return [p.x+x*dx-y*dy,p.y+y*dx+x*dy,p.flip?-sign:sign];
      });
    }
    // Sum attraction/repulsion at both poles, with friction and rigid bounds.
    // Run a bounded simulation on release, then animate only transforms.
    function settle(){
      const pieces=s.pieces;
      if(pieces.length<2)return;
      const velocity=pieces.map(()=>[0,0]);
      const frames=pieces.map(p=>[at(p.x,p.y)]);
      for(let step=0;step<55;step++){
        const tips=pieces.map(poles);
        for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++){
          for(const [x,y,sign] of tips[i])for(const [u,v,other] of tips[j]){
            const dx=x-u,dy=y-v;
            const force=sign*other*12000/Math.pow(730+dx*dx+dy*dy,1.5);
            velocity[i][0]+=dx*force;velocity[i][1]+=dy*force;
            velocity[j][0]-=dx*force;velocity[j][1]-=dy*force;
          }
        }
        pieces.forEach((p,i)=>{
          const speed=velocity[i];
          p.x+=clamp(speed[0]*=.79,-8,8);p.y+=clamp(speed[1]*=.79,-8,8);
        });
        for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++){
          const a=pieces[i],b=pieces[j],wa=size(a),wb=size(b);
          const x=wa[0]+wb[0]-Math.abs(a.x-b.x),y=wa[1]+wb[1]-Math.abs(a.y-b.y);
          if(x<=0||y<=0)continue;
          const axis=x<y?'x':'y',k=x<y?0:1;
          const shift=Math.min(x,y)/2*(a[axis]<b[axis]?-1:1);
          a[axis]+=shift;b[axis]-=shift;velocity[i][k]=velocity[j][k]=0;
        }
        pieces.forEach((p,i)=>{
          const [w,h]=size(p);p.x=clamp(p.x,w+2,478-w);p.y=clamp(p.y,h+2,248-h);
          frames[i].push(at(p.x,p.y));
        });
      }
      pieces.forEach(constrain);motion=frames;
    }
    const ends=['#e14345','#1761b4'];
    function shape(p){
      const a=+p.flip,b=1-a;
      const paint=n=>'url(#'+id+'metal'+n+')';
      const letter=(n,x,y)=>text(x,y,n?'S':'N',17,'white',800);
      if(p.kind===1)return `<path d="M-23-33V3a23 23 0 0 0 46 0V-33" stroke="#762632" stroke-width="24" fill="none"/>
        <path d="M-23-34V0a23 23 0 0 0 46 0V-34" stroke="#d83c43" stroke-width="24" fill="none"/>
        <path d="M-29-28V0a29 29 0 0 0 58 0V-28" stroke="#ff9190" stroke-width="3" fill="none"/>
        ${rect(-35,-35,24,26,2,paint(a))+rect(11,-35,24,26,2,paint(b))+rect(-35,-36,24,6,1,'#d7e3ee')+rect(11,-36,24,6,1,'#d7e3ee')+letter(a,-23,-14)+letter(b,23,-14)}`;
      if(p.kind===2)return dot(0,3,28,'#455367')+dot(0,0,28,paint(a))+
        `<path d="M0-28A28 28 0 0 1 0 28Z" fill="${paint(b)}"/>`+letter(a,-13,6)+letter(b,13,6);
      return rect(-52,-14,104,33,4,'#34425b')+
        rect(-52,-18,52,33,3,paint(a))+rect(0,-18,52,33,3,paint(b))+rect(-2,-18,4,33,0,'#f7eee4')+
        rect(-50,-16,100,3,1,'#ffffff73')+letter(a,-32,5)+letter(b,32,5);
    }
    const piece=(p,i)=>hit('p'+i,types[p.kind]+' magnet '+(i+1)+', tap to flip',p.x,p.y,
      `<g transform="rotate(${p.turn*90})">${shape(p)}</g>`,true);
    function add(kind,pos){
      if(s.pieces.length>=14){notice='Magnet limit reached';return -1}
      const p={kind,...pos,turn:0,flip:false};constrain(p);s.pieces.push(p);return selected=s.pieces.length-1;
    }
    function remove(i){s.pieces.splice(i,1);selected=Math.max(0,i-1)}
    return {
      clear(){motion=[];notice='';selected=0},
      view(){
        s.pieces.forEach(constrain);
        const defs=`<defs>${ends.map((c,i)=>`<linearGradient id="${id}metal${i}" x2="0" y2="1">
          <stop stop-color="${i?'#519eff':'#ff7472'}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${i?'#163d80':'#9b202e'}"/></linearGradient>`).join('')}</defs>`;
        return bench(id,defs+s.pieces.map(piece).join(''),
          types.map((name,i)=>trayItem(i,name,`<g transform="translate(0 -7) scale(${i===0?.51:.43})">${shape({kind:i,flip:false})}</g>`)).join(''),
          [notice||'Drag to place · Tap to flip','Drop below the board to remove']);
      },
      attach(){
        if(motion.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          root.querySelectorAll('.sci-work [data-key]').forEach((el,i)=>{
            el.animate(motion[i].map(t=>({transform:t.replace(',', 'px,').replace(')','px)')})),{duration:820});
          });
        }
        motion=[];
      },
      controls:()=>button('rotate','Rotate Last Touched Magnet','Rotate')+button('auto','Motion on Drop','Auto',s.auto)+
        button('go','Release Magnets','Release')+button('clear','Remove All Magnets','Clear'),
      act(k){
        notice='';
        if(k==='clear'){s.pieces=[];selected=0;return}
        if(k==='auto'){s.auto=!s.auto;return}
        if(k==='rotate'&&s.pieces[selected])s.pieces[selected].turn=(s.pieces[selected].turn+1)%4;
        if(k.startsWith('new'))add(+k.slice(3),slot(s.pieces));
        if(k[0]==='p'){selected=+k.slice(1);s.pieces[selected].flip=!s.pieces[selected].flip}
        if(s.auto||k==='go')settle();
      },
      move(d,p){
        if(d.key.startsWith('new')){
          if(d.index===undefined){
            d.index=add(+d.key.slice(3),{x:p.x,y:p.y});
            if(d.index>=0)root.querySelector('.sci-work').insertAdjacentHTML('beforeend',piece(s.pieces[d.index],d.index));
          }
          if(d.index<0)return;
        }
        const i=selected=d.index??+d.key.slice(1);
        const target=s.pieces[i];
        target.x=p.x+(d.index===undefined?d.state.pieces[i].x-d.start.x:0);
        target.y=p.y+(d.index===undefined?d.state.pieces[i].y-d.start.y:0);constrain(target);
        const el=root.querySelector('[data-key="p'+i+'"]');
        el.getAnimations().forEach(a=>a.cancel());el.setAttribute('transform',at(target.x,target.y));
        root.classList.toggle('sci-removing',p.y>250&&d.index===undefined);
      },
      release(d,p){
        if(d.index===-1)return;
        if(p.y>250||p.y<0||p.x<0||p.x>480)remove(selected);
        else if(s.auto)settle();
      },
      nudge(k,key){
        if(k[0]==='p'){selected=+k.slice(1);shift(s.pieces[selected],key)}
      }
    };
  }
  window.TeacherTilesScience={
    setup:(tile,type)=>build(tile,type,null,true),
    render:(tile,type,data)=>build(tile,type,data,false)
  };
})();
