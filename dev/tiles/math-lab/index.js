(() => {
  'use strict';
  if (window.TeacherTilesMath) return;

  const activities={fractionbars,geoboard,numberbonds,rekenrek,placevalue,arrays,protractor,measuringcups,solids,longdivision,probabilitybag};
  const palette=['#4385ef','#f25d72','#16b894','#ffb338','#9869eb'];
  const ink='#273858', blue='#316adb', red='#d84559';
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const sum=a=>a.reduce((v,x)=>v+x,0);
  const round=Math.round;
  const rad=Math.PI/180;
  const rect=(x,y,w,h,r,fill,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
  const circle=(x,y,r,c,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attrs}/>`;
  const line=(x,y,a,b,c='#bdcce2',w=2)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const label=(x,y,t,size=18,c=ink,weight=700)=>`<text x="${x}" y="${y}" dy=".34em" font-size="${size}" fill="${c}" font-weight="${weight}" text-anchor="middle">${t}</text>`;
  const card=(x,y,w,h,r,c)=>rect(x,y+3,w,h,r,'#24396622')+rect(x,y,w,h,r,c);
  const bead=(x,y,r,c)=>circle(x,y+2,r,'#13284727')+circle(x,y,r,c,'stroke="#18346023"')+
    circle(x,y+1,r*.91,'url(#math-bead-light)')+circle(x-r*.32,y-r*.42,r*.18,'#ffffff9c');
  const target=(key,title,content)=>`<g data-key="${key}" role="button" tabindex="0" aria-label="${title}">${content}</g>`;
  const button=(id,title,content,disabled=false)=>`<button class="board-tool-button" type="button" data-math="${id}" title="${title}" aria-label="${title}" ${disabled?'disabled':''}>${content}</button>`;
  const reset=()=>button('reset','Reset','<svg viewBox="0 0 24 24"><path d="M3 4v6h6M3.5 10a9 9 0 1 1 .8 6"/></svg>');
  const reveal=(shown,name='Answer')=>button('show',(shown?'Hide ':'Show ')+name,`<svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>${shown?'':'<path d="M3 3l18 18"/>'}</svg>`);
  const stepper=(name,value,min,max)=>button('less','Decrease '+name,'−',value<=min)+`<strong>${value}</strong>`+button('more','Increase '+name,'+',value>=max);
  let serial=0;
  function build(tile,type,data,interactive) {
    const svg=tile.querySelector('.math-scene');
    const controls=tile.querySelector('.board-tool-actions');
    const output=tile.querySelector('.math-readout');
    const normalize=v=>window.TeacherTilesTemplateContract.getMathState(type,v);
    const s=normalize(data);
    const id='math-'+(++serial);
    const tool=activities[type](s);
    svg.setAttribute('viewBox','0 0 480 300');
    svg.innerHTML=`<defs><radialGradient id="${id}" cx=".36" cy=".22" r=".78"><stop stop-color="white" stop-opacity=".36"/><stop offset=".6" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#15264a" stop-opacity=".2"/></radialGradient></defs><g class="math-art"></g>`;
    const art=svg.lastElementChild;
    let gesture=null,frame=0,animation=0,layout='';
    function animate(){
      cancelAnimationFrame(animation);
      const step=tool.animate();
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){step(1);paint();return}
      const start=performance.now();
      function tick(now){
        const t=clamp((now-start)/620,0,1);
        step(t*t*(3-2*t));paint();
        if(t<1)animation=requestAnimationFrame(tick);
      }
      animation=requestAnimationFrame(tick);
    }
    function paint() {
      const view=tool.view?.();
      if(view&&svg.getAttribute('viewBox')!==view)svg.setAttribute('viewBox',view);
      if(!tool.update?.(art)){
        art.innerHTML=tool.paint().replaceAll('url(#math-bead-light)','url(#'+id+')');
        tool.mount?.(art);
      }
      const note=tool.readout?.()||'';
      if(output.hidden!==!note)output.hidden=!note;
      if(output.textContent!==note)output.textContent=note;
    }
    function refresh(){
      paint();
      const html=tool.controls();
      if(layout!==html){
        // Preserve focus and the next click when a number field commits on blur.
        if(type==='longdivision'&&layout){
          for(const field of controls.querySelectorAll('input'))field.value=s[field.name];
          controls.querySelector('[data-math=back]').disabled=!s.step;
          controls.querySelector('[data-math=next]').disabled=tool.complete();
        }else controls.innerHTML=html;
        layout=html;
      }
    }
    refresh();
    if(!interactive)return;
    function commit(before,key) {
      refresh();
      if(key)tile.querySelector(key)?.focus({preventScroll:true});
      if(before!==JSON.stringify(s)){
        if(tool.feedback&&!matchMedia('(prefers-reduced-motion: reduce)').matches)tool.feedback(art,JSON.parse(before));
        notifyBoardChanged(type);
      }
    }
    function act(key,keyboard=false) {
      if(gesture)return;
      const before=JSON.stringify(s);
      tool.action(key);
      if(key==='net')animate();
      else if(tool.animate)cancelAnimationFrame(animation);
      commit(before,keyboard?'[data-math="'+key+'"]':null);
      if(key==='tray'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        art.querySelector('.math-strip-tray')?.animate(
          [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
          {duration:180,easing:'ease-out'});
      }
    }
    if(tool.close){
      tile.addEventListener('pointerleave',e=>{
        if(!gesture&&e.pointerType==='mouse'&&tool.close())refresh();
      });
      tile.addEventListener('keydown',e=>{
        if(!gesture&&e.key==='Escape'&&tool.close()){e.stopPropagation();refresh()}
      });
    }
    controls.addEventListener('click',e=>{
      const b=e.target.closest('[data-math]');
      if(b&&!b.disabled)act(b.dataset.math,e.detail===0);
    });
    controls.addEventListener('change',e=>{
      const field=e.target;
      if(!field.name)return;
      const before=JSON.stringify(s);
      tool.edit(field.name,Number(field.value));
      if(field.tagName==='INPUT')field.value=s[field.name];
      commit(before);
    });
    controls.addEventListener('keydown',e=>{
      if(e.target.tagName==='INPUT'&&e.key==='Enter'){e.preventDefault();e.target.blur()}
    });
    function point(e){
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(gesture?.matrix||svg.getScreenCTM().inverse());
      return {x:p.x,y:p.y};
    }
    svg.addEventListener('pointerdown',e=>{
      if(gesture||e.button!==0||!e.isPrimary)return;
      const key=e.target.closest('[data-key]')?.dataset.key;
      if(!key)return;
      e.preventDefault();e.stopPropagation();
      bringToFront(tile);
      const start=point(e);
      gesture={id:e.pointerId,key,start,matrix:type==='protractor'?svg.getScreenCTM().inverse():null,before:JSON.stringify(s),moved:false};
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('math-held');
      tool.start?.(key,start,e.target.closest('[data-key]'));
    });
    svg.addEventListener('pointermove',e=>{
      if(gesture?.id!==e.pointerId||!tool.drag)return;
      const p=point(e),g=gesture;
      if(!g.moved&&Math.hypot(p.x-g.start.x,p.y-g.start.y)<(type==='rekenrek'?1:4))return;
      g.moved=true;
      tool.drag(g.key,p,g.start);
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()});
    });
    function finish(e){
      if(gesture?.id!==e.pointerId)return;
      const g=gesture;
      const p=e.type==='pointerup'?point(e):null;
      gesture=null;
      svg.classList.remove('math-held');
      cancelAnimationFrame(frame);frame=0;
      if(e.type==='pointerup'){
        if(g.moved)tool.drag(g.key,p,g.start);
        tool.end(g.key,p,g.moved);
        if(tool.animate&&!g.moved)animate();
      }else{
        Object.assign(s,JSON.parse(g.before));
        tool.cancel?.();
      }
      commit(g.before);
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,finish);
    svg.addEventListener('keydown',e=>{
      const key=e.target.closest('[data-key]')?.dataset.key;
      if(!key||gesture||!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const before=JSON.stringify(s);
      if(e.key.startsWith('Arrow'))tool.arrow?.(key,e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1);
      else {tool.end(key,null,false);if(tool.animate)animate()}
      commit(before,'[data-key="'+key+'"]');
    });
    tile._boardGetState=()=>gesture?JSON.parse(gesture.before):structuredClone(s);
    tile._boardSetState=saved=>{
      gesture=null;cancelAnimationFrame(animation);svg.classList.remove('math-held');
      Object.assign(s,normalize(saved));tool.cancel?.();refresh();
    };
    const prior=tile._cleanup;
    tile._cleanup=()=>{cancelAnimationFrame(frame);cancelAnimationFrame(animation);prior?.()};
  }

  const mathIcon=path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  const undo=disabled=>button('undo','Undo',mathIcon('M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9'),disabled);
  const adjust=(name,value,min,max,minus,plus)=>button(minus,'Decrease '+name,'−',value<=min)+
    `<strong class="math-count">${name==='Whole'?'Whole '+value:value+' '+name}</strong>`+button(plus,'Increase '+name,'+',value>=max);

  function fractionbars(s) {
    // A whole spans 120 units, the least common multiple of the denominators.
    const bins=[[1],[2,4,5],[3,6,8,10,12]];
    const colors={1:'#ff9a96',2:'#7ac5fe',3:'#ffc770',4:'#71dbc0',5:'#baa5fa',6:'#ffabcf',8:'#89d7eb',10:'#ffae78',12:'#b6dc76'};
    const unit=3.2,origin=16;
    const width=d=>384/d;
    const pitch=()=>Math.min(88,Math.floor(290/s.rows));
    const trackY=i=>8+i*pitch();
    const trayY=()=>trackY(s.rows)+4;
    const height=()=>Math.min(44,pitch()-14);
    const top=row=>trackY(row)+(pitch()-height())/2;
    const partLabel=d=>d===1?'1':'1/'+d;
    const piece=(d,x,y)=>card(x+1,y,width(d)-2,height(),6,colors[d])+
      (s.labels?label(x+width(d)/2,y+height()/2,partLabel(d),Math.min(18,width(d)*.39)):'');
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    let open=false,grab=null,ghost=null;
    const history=[];
    function remember(){
      history.push({rows:s.rows,pieces:structuredClone(s.pieces)});
      if(history.length>60)history.shift();
    }
    function gaps(d,row,ignore){
      const free=[];
      let x=0;
      for(const p of s.pieces.filter((p,i)=>p.row===row&&i!==ignore).sort((a,b)=>a.x-b.x)){
        if(p.x-x>=120/d)free.push([x,p.x-120/d]);
        x=Math.max(x,p.x+120/p.d);
      }
      if(120-x>=120/d)free.push([x,120-120/d]);
      return free;
    }
    function position(d,row,i,desired){
      const ranges=gaps(d,row,i);
      if(!ranges.length)return null;
      const candidates=ranges.map(([a,b])=>desired<=a+3?a:desired>=b-3?b:round(desired));
      return candidates.sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired))[0];
    }
    function read(key){
      const index=key.startsWith('part')?+key.slice(4):-1;
      const item=s.pieces[index];
      return {index,d:item?item.d:+key.slice(3)};
    }
    function tray(){
      return `<g class="math-strip-tray">`+rect(5,trayY(),404,166,13,'var(--surface-solid)','stroke="var(--border)"')+
        bins.map((bin,r)=>{
          let x=origin;
          return bin.map(d=>{
            const part=target('add'+d,'Add '+partLabel(d),piece(d,x,trayY()+8+52*r));
            x+=width(d)+4;
            return part;
          }).join('');
        }).join('')+'</g>';
    }
    function track(row){
      const n=sum(s.pieces.filter(p=>p.row===row).map(p=>120/p.d)),g=gcd(120,n);
      const total=n===120?'1':n?n/g+'/'+120/g:'–';
      return rect(origin-4,top(row)-4,392,height()+9,10,'var(--math-paper)','stroke="var(--math-edge)" stroke-width="1.5"')+
        (s.labels?label(443,trackY(row)+pitch()/2,total,Math.min(20,96/total.length),'currentColor'):'');
    }
    return {
      view:()=>`0 0 480 ${trayY()+(open?174:0)}`,
      paint:()=>seq(s.rows,track)+s.pieces.map(({d,row,x},i)=>i===ghost?.index?'':
        target('part'+i,'Move or remove '+partLabel(d),piece(d,origin+unit*x,top(row)))).join('')+
        (open?tray():'')+
        (ghost?.at!=null?rect(origin+unit*ghost.at,top(ghost.row),width(ghost.d),height(),6,colors[ghost.d],'opacity=".38"'):'')+
        (ghost?`<g opacity=".94" pointer-events="none">${piece(ghost.d,ghost.x,ghost.y)}</g>`:''),
      start(key,p,el){
        const {index,d}=read(key);
        const box=el.getBBox();
        grab={index,d,dx:p.x-box.x+1,dy:p.y-box.y};
      },
      drag(key,p){
        const {index,d,dx,dy}=grab;
        const x=p.x-dx,y=p.y-dy;
        const row=Math.floor((p.y-8)/pitch());
        const inside=row>=0&&row<s.rows&&p.x>=0&&p.x<=415;
        const at=inside?position(d,row,index,(x-origin)/unit):null;
        ghost={index,d,x,y,row,at,inside};
      },
      end(key,p,moved){
        const {index,d}=read(key);
        remember();
        if(moved){
          if(ghost.at!=null){
            if(index>=0)s.pieces.splice(index,1);
            s.pieces.push({d,row:ghost.row,x:ghost.at});
          }else if(!ghost.inside&&index>=0)s.pieces.splice(index,1);
        }else if(index>=0)s.pieces.splice(index,1);
        else for(let row=0;row<s.rows;row++){
          const x=position(d,row,-1,0);
          if(x!=null){s.pieces.push({d,row,x});break}
        }
        if(JSON.stringify(history.at(-1).pieces)===JSON.stringify(s.pieces))history.pop();
        grab=ghost=null;
      },
      cancel(){grab=ghost=null;history.length=0},
      close(){if(!open)return false;open=false;return true},
      feedback(art,prior){
        if(s.pieces.length<=prior.pieces.length)return;
        art.querySelector('[data-key="part'+(s.pieces.length-1)+'"]')?.animate(
          [{transform:'translateY(-5px)'},{transform:'translateY(1px)'},{transform:'none'}],{duration:180});
      },
      controls:()=>button('tray',open?'Close Fraction Bars':'Open Fraction Bars',mathIcon('M3 4h18v5H3zM3 14h8v5H3zm12 0h6v5h-6z')+'Bars').replace('data-math',`aria-expanded="${open}" data-math`)+
        adjust(s.rows===1?'Row':'Rows',s.rows,1,5,'removeRow','addRow')+
        reveal(s.labels,'Labels')+undo(!s.pieces.length&&!history.length)+reset(),
      action(k){
        if(k==='tray')open=!open;
        if(k==='show')s.labels=!s.labels;
        if(k==='undo'){
          const prior=history.pop();
          if(prior)Object.assign(s,prior);
          else s.pieces.pop();
        }
        if(['addRow','removeRow','reset'].includes(k))remember();
        if(k==='reset')s.pieces=[];
        if(k==='addRow'&&s.rows<5)s.rows++;
        if(k==='removeRow'&&s.rows>1){
          const empty=Array.from({length:s.rows},(_,r)=>r).reverse().find(r=>!s.pieces.some(p=>p.row===r));
          const row=empty??s.rows-1;
          s.pieces=s.pieces.filter(p=>p.row!==row);
          for(const p of s.pieces)if(p.row>row)p.row--;
          s.rows--;
        }
      }
    };
  }

  function geoboard(s) {
    const peg=i=>[48+i%7*64,30+Math.floor(i/7)*60];
    const near=p=>clamp(round((p.x-48)/64),0,6)+7*clamp(round((p.y-30)/60),0,4);
    let active=-1,preview=null;
    const history=[];
    function remember(){
      history.push({bands:structuredClone(s.bands),active});
      if(history.length>60)history.shift();
    }
    function edit(key,i){
      if(key.startsWith('edge')){
        const [b,n]=key.slice(4).split('-').map(Number);
        return {b,n:n+1,insert:true};
      }
      if(active>=0)return null;
      for(let b=s.bands.length-1;b>=0;b--){
        const n=s.bands[b].points.indexOf(i);
        if(n>=0)return {b,n,insert:false};
      }
      return null;
    }
    function draw(b,i){
      const pts=b.points.map(peg);
      if(preview?.b===i)pts.splice(preview.n,preview.insert?0:1,preview.xy);
      const color=palette[b.color];
      const edges=pts.length>2?pts.length:pts.length-1;
      const shape=`<polygon points="${pts.join(' ')}" stroke="${color}" stroke-width="7" stroke-linejoin="round" fill="${color}" fill-opacity=".19"/>`;
      return shape+seq(edges,j=>target('edge'+i+'-'+j,'Stretch band',line(...pts[j],...pts[(j+1)%pts.length],'transparent',22)));
    }
    function complete(){
      if(s.bands[active]?.points.length===1)s.bands.splice(active,1);
      active=-1;
    }
    function link(i){
      if(active===-1){
        if(s.bands.length<24)active=s.bands.push({color:s.color,points:[i]})-1;
        return;
      }
      const pts=s.bands[active].points;
      if(i===pts[0])complete();
      else if(!pts.includes(i))pts.push(i);
    }
    return {
      paint:()=>card(12,1,456,293,22,'#25395a')+rect(19,8,442,280,17,'#334e73')+
        s.bands.map(draw).join('')+
        (preview?.b===-1?line(...peg(preview.from),...preview.xy,palette[s.color],7):'')+
        seq(35,i=>{
          const [x,y]=peg(i),b=s.bands[active];
          const selected=b?.points.includes(i),snap=preview?.to===i;
          return target('p'+i,'Peg '+(i+1),circle(x,y,19,'transparent')+
            (snap||selected?circle(x,y,snap?16:13,palette[b?.color??s.color]):'')+
            circle(x,y+3,9,'#11233b')+circle(x,y,8,'#eef5ff','stroke="#b3c7e0" stroke-width="2"')+
            (b?.points[0]===i?circle(x,y,4,palette[b.color]):''));
        }),
      drag(k,p){
        const i=+k.slice(1),to=near(p);
        const override=edit(k,i);
        const [x,y]=peg(to);
        const xy=Math.hypot(p.x-x,p.y-y)<20?[x,y]:[p.x,p.y];
        preview={...(override||{b:-1,from:i}),xy,to};
        if(!override&&active!==-1){
          preview={b:active,n:s.bands[active].points.length,insert:true,xy,to};
        }
      },
      end(k,p,moved){
        const start=+k.slice(1);
        if(!moved&&k.startsWith('edge'))return;
        remember();
        if(moved&&preview.b>=0){
          const pts=s.bands[preview.b].points;
          if(!pts.includes(preview.to))pts.splice(preview.n,preview.insert?0:1,preview.to);
          if(active===preview.b&&preview.to===pts[0])complete();
        }else{
          link(start);
          if(moved&&preview.to!==start)link(preview.to);
        }
        preview=null;
      },
      cancel(){active=-1;preview=null;history.length=0},
      controls:()=>palette.map((c,i)=>button('color'+i,['Blue','Red','Green','Orange','Purple'][i]+' Band',
        `<span style="background:${c}"></span>`).replace('data-math',`aria-pressed="${s.color===i}" data-math`)).join('')+
        button('next','Finish Band','Done',active<0)+undo(!s.bands.length&&!history.length)+reset(),
      action(k){
        if(k==='undo'){
          const prev=history.pop();
          if(prev){s.bands=prev.bands;active=prev.active}
          else{s.bands.pop();active=-1}
        }else if(k==='reset'){remember();s.bands=[];active=-1}
        else if(k==='next')complete();
        else if(k.startsWith('color')){
          s.color=+k.slice(5);
          if(active>=0)s.bands[active].color=s.color;
        }
      }
    };
  }

  function numberbonds(s) {
    let ghost=null;
    const pitch=()=>468/s.parts.length;
    const center=i=>6+pitch()*(i+.5);
    const destination=p=>p.y<100||p.y>300||p.x<6||p.x>=474?-1:Math.floor((p.x-6)/pitch());
    const value=(i,n)=>s.hide===i?'?':n;
    function group(i,n){
      const x=center(i),c=palette[i],w=pitch()-10;
      const cols=Math.max(1,Math.min(n,Math.ceil(Math.sqrt(n*w/112))));
      const rows=Math.ceil(n/cols);
      const gap=Math.min(36,(w-12)/cols,110/Math.max(1,rows));
      const active=ghost?.to===i;
      return rect(x-w/2,134,w,157,17,c,`fill-opacity="${active ? .23 : .1}" stroke="${c}" stroke-opacity="${active?1:.32}" stroke-width="2"`)+
        target('hide'+(i+1),'Cover or reveal part '+(i+1),circle(x,133,30,c)+label(x,133,value(i+1,n),30,'white'))+
        seq(n,j=>{
          const row=Math.floor(j/cols),items=Math.min(cols,n-row*cols);
          const px=x+gap*(j%cols-(items-1)/2),py=227+gap*(row-(rows-1)/2);
          const key='move'+i+'-'+j;
          return ghost?.key===key?'':target(key,'Move counter from group '+(i+1),bead(px,py,gap*.42,c));
        });
    }
    function move(from,to){
      if(to<0||to===from||!s.parts[from])return;
      s.parts[from]--;s.parts[to]++;s.left=s.parts[0];
    }
    return {
      paint:()=>seq(s.parts.length,i=>line(240,45,center(i),133,'#9eafc7',5))+
        target('hide0','Cover or reveal whole',circle(240,45,40,'#ffcd65')+label(240,45,value(0,s.total),38))+
        s.parts.map((n,i)=>group(i,n)).join('')+
        (ghost?bead(ghost.x,ghost.y,16,palette[ghost.to]||palette[+ghost.key[4]]):''),
      drag(key,p){if(key.startsWith('move'))ghost={key,...p,to:destination(p)}},
      end(key,p,moved){
        ghost=null;
        if(key.startsWith('hide')){const i=+key.slice(4);s.hide=s.hide===i?-1:i}
        else move(+key[4],moved?destination(p):(+key[4]+1)%s.parts.length);
      },
      arrow(key,d){
        if(key.startsWith('move'))move(+key[4],(+key[4]+d+s.parts.length)%s.parts.length);
      },
      cancel(){ghost=null},
      controls:()=>adjust('Whole',s.total,1,20,'less','more')+
        adjust('Groups',s.parts.length,2,5,'fewer','moreGroups')+reset(),
      action(k){
        const parts=s.parts;
        if(k==='reset'){
          s.parts=parts.map((_,i)=>Math.floor(s.total/parts.length)+Number(i>=parts.length-s.total%parts.length));
          s.hide=-1;
        }else if(k==='moreGroups'&&parts.length<5){
          const i=parts.indexOf(Math.max(...parts)),split=Math.floor(parts[i]/2);
          parts[i]-=split;parts.push(split);
        }else if(k==='fewer'&&parts.length>2){
          const n=parts.pop();
          parts[parts.length-1]+=n;
          if(s.hide>parts.length)s.hide=-1;
        }else if(k==='less'&&s.total>1){
          parts[parts.findLastIndex(v=>v>0)]--;s.total--;
        }else if(k==='more'&&s.total<20){parts[parts.length-1]++;s.total++}
        s.left=s.parts[0];
      }
    };
  }

  function rekenrek(s) {
    const packed=j=>40+28*j;
    const x=(i,j)=>packed(j)+s.offsets[i*10+j];
    let grab=0,dirty=-1;
    function slide(i,j,offset){
      // Each offset is free space before a bead, excluding the beads to its left.
      // Transfer movement only on contact, so reversing leaves the pushed beads behind.
      const at=clamp(round(offset),0,148);
      const start=10*i;
      let left=0;
      for(let k=0;k<10;k++){
        const old=s.offsets[start+k];
        const next=k<j?Math.min(old,at):k>j?Math.max(old,at):at;
        s.offsets[start+k]=next;
        if(next<74)left++;
      }
      s.beads[i]=left;
      dirty=i;
    }
    let nodes=[];
    return {
      view:()=>s.rows===2?'0 54 480 192':'0 0 480 300',
      mount(art){nodes=Array.from(art.querySelectorAll('[data-key]'));dirty=-1},
      update(){
        if(nodes.length!==10*s.rows)return false;
        for(let i=dirty<0?0:dirty;i<(dirty<0?s.rows:dirty+1);i++){
          for(let j=0;j<10;j++)nodes[i*10+j].style.transform='translateX('+x(i,j)+'px)';
        }
        dirty=-1;
        return true;
      },
      paint:()=>{
        const h=s.rows===2?152:292,y=150-h/2;
        return card(4,y,472,h,14,'#b56635')+rect(6,y,468,h-4,14,'#edaa60')+
          rect(24,y+10,432,h-24,6,'#fff8eb')+
          seq(s.rows,i=>{
            const cy=150+(i-(s.rows-1)/2)*(s.rows===2?61:26.5);
            return line(23,cy,457,cy,'#93a1b4',5)+seq(10,j=>{
              const cx=x(i,j);
              const c=(j<5)!==(i>=5)?'#ef4054':'#fafafa';
              return target(i+'-'+j,'Row '+(i+1)+' bead '+(j+1),rect(-14,cy-13,28,26,0,'transparent')+bead(0,cy,s.rows===2?13.8:12.8,c)).replace('<g ', '<g style="transform:translateX('+cx+'px)" ');
            });
          });
      },
      start(k,p){const [i,j]=k.split('-').map(Number);grab=p.x-x(i,j)},
      drag(k,p){
        const [i,j]=k.split('-').map(Number);
        slide(i,j,p.x-grab-packed(j));
      },
      end(k,p,moved){
        if(moved)return;
        const [i,j]=k.split('-').map(Number);
        slide(i,j,s.offsets[10*i+j]<74?148:0);
      },
      arrow(k,d){
        const [i,j]=k.split('-').map(Number);
        slide(i,j,s.offsets[10*i+j]+d*8);
      },
      cancel(){dirty=-1},
      readout:()=>s.show?sum(s.beads.slice(0,s.rows))+' on the left':'',
      controls:()=>button('rows','Switch Rows',s.rows===2?'10 Rows':'2 Rows')+reveal(s.show,'Count')+reset(),
      action(k){
        if(k==='rows')s.rows=12-s.rows;
        else if(k==='show')s.show=!s.show;
        else{s.beads.fill(0);s.offsets.fill(148)}
      }
    };
  }

  function placevalue(s) {
    const names=['1,000','100','10','1','0.1','0.01','0.001'];
    const colors=['#a390f8','#79c8ff','#62dabb','#ffd362','#ffae7f','#ff8fac','#caa0fb'];
    const x=i=>33+66*i+(i>3?17:0);
    const nearest=p=>clamp(round((p.x-33-(p.x>240?17:0))/66),0,6);
    let ghost;
    const digit=(i,cx,cy)=>card(cx-27,cy-39,54,78,12,colors[i])+label(cx,cy,s.digits[i],44);
    return {
      paint:()=>seq(7,i=>{
        const cx=x(i);
        return rect(cx-30,23,60,245,14,colors[i]+'2b')+
          label(cx,49,names[i],16,'currentColor')+
          target('up'+i,'Increase '+names[i],label(cx,87,'+',25,'currentColor')+circle(cx,86,20,'transparent'))+
          target('down'+i,'Decrease '+names[i],label(cx,228,'−',25,'currentColor')+circle(cx,228,20,'transparent'))+
          target('card'+i,'Move digit '+s.digits[i],digit(i,cx,155));
      })+circle(272,188,6,'currentColor')+(ghost?digit(ghost.i,ghost.x,ghost.y):''),
      readout:()=>{
        const n=s.digits.reduce((a,b)=>10*a+b,0)/1000;
        return s.expanded?s.digits.map((d,i)=>d?d*10**(6-i)/1000:null).filter(Boolean).join(' + ')||'0':n.toLocaleString('en-US');
      },
      drag(k,p){if(k.startsWith('card'))ghost={...p,i:+k.at(-1)}},
      end(k,p,moved){
        const i=+k.at(-1);ghost=null;
        if(moved&&k.startsWith('card')){
          const j=nearest(p);
          [s.digits[i],s.digits[j]]=[s.digits[j],s.digits[i]];
        }else s.digits[i]=(s.digits[i]+(k.startsWith('down')?9:1))%10;
      },
      cancel(){ghost=null},
      controls:()=>button('notation','Change Notation',s.expanded?'Standard Form':'Expanded Form')+reset(),
      action(k){if(k==='reset')s.digits.fill(0);else s.expanded=!s.expanded}
    };
  }

  function arrays(s) {
    function change(k,p){
      if(p){s.cols=clamp(round((p.x-80)/28)+1,1,12);s.rows=clamp(round((p.y-28)/27)+1,1,10)}
      else {const [r,c]=k.split('-').map(Number);s.rows=r;s.cols=c}
    }
    let cells,previous;
    const handle=()=>[80+(s.cols-1)*28,28+(s.rows-1)*27];
    return {
      update(art){
        if(!cells)return false;
        if(previous===s.rows*100+s.cols)return true;
        cells.forEach((cell,i)=>{
          const on=i%12<s.cols&&Math.floor(i/12)<s.rows;
          cell.classList.toggle('math-on',on);
        });
        const [x,y]=handle(),[rows,cols,ring]=[...art.children].slice(-3);
        rows.setAttribute('y',28+(s.rows-1)*13.5);
        rows.textContent=s.rows;
        cols.setAttribute('y',y);
        cols.textContent=s.cols;
        ring.setAttribute('cx',x);ring.setAttribute('cy',y);
        previous=s.rows*100+s.cols;
        return true;
      },
      mount(art){cells=[...art.querySelectorAll('[data-key]')];this.update(art)},
      paint:()=>rect(60,7,348,287,14,'#899ec319')+
        seq(10,r=>seq(12,c=>{
          const x=80+c*28,y=28+r*27;
          return target((r+1)+'-'+(c+1),(r+1)+' rows, '+(c+1)+' columns',
            rect(x-14,y-13,28,27,0,'transparent')+circle(x,y,3,'#99adc970')+
            '<g class="math-array-bead">'+bead(x,y,11,c<5?palette[0]:palette[2])+'</g>');
        }))+label(30,28,s.rows,23,'currentColor')+label(445,28,s.cols,23,'currentColor')+
        circle(...handle(),13,'none','stroke="#f3aa27" stroke-width="2" pointer-events="none"'),
      drag:change,end:change,
      readout:()=>s.divide?`${s.rows*s.cols} ÷ ${s.rows} = ${s.show?s.cols:'?'}`:`${s.rows} × ${s.cols} = ${s.show?s.rows*s.cols:'?'}`,
      controls:()=>button('mode','Change Operation',s.divide?'Multiply':'Divide')+reveal(s.show)+reset(),
      action(k){if(k==='mode')s.divide=!s.divide;else if(k==='show')s.show=!s.show;else s.rows=s.cols=1}
    };
  }

  function protractor(s) {
    const pt=(a,r)=>[240+r*Math.cos(rad*a),219-r*Math.sin(rad*a)];
    function ray(a,c,k) {
      const r=k==='base'?87:124;
      return target(k,k==='base'?'Rotate protractor':'Set angle',
        line(240,219,...pt(a,r),c,6)+circle(...pt(a,r),20,'transparent')+
        circle(...pt(a,r),12,c,'stroke="white" stroke-width="3"'));
    }
    function turn(k,p){
      if(Math.hypot(219-p.y,p.x-240)<5)return;
      const angle=Math.atan2(219-p.y,p.x-240)/rad;
      if(k==='base')s.base=round(angle);
      else{
        const delta=(angle-s.base+720)%360;
        s.angle=delta>270?0:clamp(round(delta),0,180);
      }
    }
    return {
      view(){
        // Frame the visible semicircle at every rotation.
        const arc=[pt(s.base,210),pt(s.base+180,210)];
        for(let angle=Math.ceil(s.base/90)*90;angle<s.base+180;angle+=90)arc.push(pt(angle,210));
        const xs=arc.map(p=>p[0]),ys=arc.map(p=>p[1]);
        return [Math.min(...xs)-28,Math.min(...ys)-24,Math.max(...xs)-Math.min(...xs)+56,Math.max(...ys)-Math.min(...ys)+48].join(' ');
      },
      paint:()=>`<g transform="rotate(${-s.base} 240 219)">
        <path d="M30 219a210 210 0 0 1 420 0v10H30Z" fill="#dceffc" stroke="#6b9fda" stroke-width="3"/>
        ${seq(181,i=>line(...pt(i,208),...pt(i,i%10===0?186:i%5===0?193:201),'#51749c',i%5?1:2))}
        ${line(240,219,...pt(s.angle,208),red,2)}
        ${seq(19,i=>'<g transform="translate('+pt(i*10,163)+') rotate('+s.base+')">'+rect(-14,-9,28,18,6,'#dceffc')+label(0,0,i*10,15)+'</g>')}
        <path d="M116 219a124 124 0 0 1 248 0Z" fill="white" stroke="#9fc2e6" stroke-width="2"/>
        <path d="M240 219h100A100 100 0 0 0 ${pt(s.angle,100)}Z" fill="#ffca62" opacity=".7"/>
        ${ray(0,blue,'base')+ray(s.angle,red,'angle')}
        ${circle(240,219,9,ink)+circle(240,219,4,'white')}</g>`,
      drag:turn,end(k,p){if(p)turn(k,p);else this.arrow(k,5)},
      arrow(k,d){if(k==='base')s.base=(s.base+d)%360;else s.angle=clamp(s.angle+d,0,180)},
      readout:()=>s.show?s.angle+'°':'',
      controls:()=>button('rotate','Rotate 45 Degrees','Rotate')+reveal(s.show)+reset(),
      action(k){if(k==='rotate')this.arrow('base',45);else if(k==='show')s.show=!s.show;else{s.base=0;s.angle=60}}
    };
  }

  function measuringcups(s) {
    let source=-1,hover=-1,drop=null;
    const cup=p=>clamp(Math.floor(p.x/160),0,2);
    const volume=n=>s.ml?n*125+' mL':(['0','⅛','¼','⅜','½','⅝','¾','⅞','1'][n]+' L');
    function pour(a,b){if(a!==b&&s.levels[a]&&s.levels[b]<8){s.levels[a]--;s.levels[b]++}}
    return {
      paint:()=>s.levels.map((n,i)=>{
        const x=11+i*160,y=211-20*n,c=['#36aff6','#12baaa','#9274f3'][i];
        return target('cup'+i,'Pour '+volume(n)+' from cup '+(i+1),
          `<path d="M${x+115} 69h7q20 0 14 32l-9 40q-2 9-12 9" fill="none" stroke="#92b3d0" stroke-width="7" stroke-linejoin="round"/>
          <path d="M${x-1} 33h116v168q0 18-18 18h-69q-18 0-18-18V52Z" fill="#d9eeff" fill-opacity=".73" stroke="${source===i||hover===i?blue:'#92b3d0'}" stroke-width="4"/>
          ${n?'<g class="math-liquid">'+rect(x+15,y,95,n*20+3,6,c)+`<ellipse cx="${x+62.5}" cy="${y+2}" rx="47" ry="5" fill="white" opacity=".37"/></g>`:''}
          ${seq(8,j=>line(x+12,51+20*j,x+(j%2?29:42),51+20*j,ink,2))}
          ${line(x+98,49,x+98,190,'#ffffff78',6)}
          ${label(x+64,245,volume(n),20,'currentColor')}`)+
          target('sub'+i,'Remove 125 mL',circle(x+38,279,18,'#e6edf8')+label(x+38,279,'−',23))+
          target('add'+i,'Add 125 mL',circle(x+91,279,18,'#e6edf8')+label(x+91,279,'+',23));
      }).join('')+(drop?'<g transform="translate('+drop.x+' '+drop.y+')"><path d="M0 -24Q-26 6 -10 14Q0 21 10 14Q26 6 0 -24Z" fill="#199bee" stroke="white" stroke-width="2"/></g>':''),
      drag(k,p){if(k.startsWith('cup')){source=+k.at(-1);hover=cup(p);if(s.levels[source])drop=p}},
      end(k,p,moved){
        const i=+k.at(-1);
        if(!k.startsWith('cup'))s.levels[i]=clamp(s.levels[i]+(k.startsWith('add')?1:-1),0,8);
        else if(moved){pour(i,cup(p));source=-1}
        else if(source<0&&s.levels[i])source=i;
        else{if(source>=0)pour(source,i);source=-1}
        hover=-1;drop=null;
      },
      cancel(){hover=source=-1;drop=null},
      feedback(art,prior){
        s.levels.forEach((n,i)=>{
          if(prior.levels[i]===n)return;
          const liquid=art.querySelector('[data-key="cup'+i+'"] .math-liquid');
          liquid?.animate([{transform:'scaleY('+(prior.levels[i]/n)+')'},{transform:'scaleY(1)'}],
            {duration:310,easing:'cubic-bezier(.2,.8,.35,1.16)'});
        });
      },
      controls:()=>button('units','Change Units',s.ml?'Liters':'Milliliters')+button('empty','Empty Cups','Empty')+reset(),
      action(k){source=-1;if(k==='units')s.ml=!s.ml;else s.levels=k==='empty'?[0,0,0]:[8,0,0]}
    };
  }

  function solids(s) {
    const names=['Cube','Rectangular Prism','Triangular Prism','Square Pyramid'];
    const counts=['6 faces · 12 edges · 8 vertices','6 faces · 12 edges · 8 vertices','5 faces · 9 edges · 6 vertices','5 faces · 8 edges · 5 vertices'];
    const colors=['#63adfa','#a58af5','#45d0b7','#ffcf66','#fa8383','#ffa366'];
    let yaw,pitch,fold=+s.net;
    // Construct adjoining faces at their hinges. Fold angles depend on the
    // triangle altitude for a prism and the slant height for a pyramid.
    function faces(t) {
      const prism=s.shape===2,pyramid=s.shape===3;
      const w=s.shape===1?1.6:1,h=prism?1.45:1,d=pyramid?2.25:prism?1.73:2;
      const a=(1-t)*Math.PI/2,slant=Math.hypot(w,d);
      const b=(prism||pyramid)?(1-t)*Math.acos(-w/slant):a;
      const dx=prism||pyramid?slant*Math.cos(b):d*Math.cos(a);
      const dz=prism||pyramid?-slant*Math.sin(b):-d*Math.sin(a);
      const f=[[[-w,-h,0],[w,-h,0],[w,h,0],[-w,h,0]]];
      for(const k of [-1,1]){
        const x=k*(w+dx),y=k*(h+dx);
        f.push([[k*w,-h,0],[k*w,h,0],...(pyramid?[[x,0,dz]]:[[x,h,dz],[x,-h,dz]])]);
        const tip=prism?[0,k*(h+d*Math.cos(a)),-d*Math.sin(a)]:[0,y,dz];
        f.push([[-w,k*h,0],[w,k*h,0],...(pyramid||prism?[tip]:[[w,y,dz],[-w,y,dz]])]);
      }
      if(!prism&&!pyramid){
        const x=w+dx,X=x+2*w*Math.cos(2*a),Z=dz-2*w*Math.sin(2*a);
        f.push([[x,-h,dz],[x,h,dz],[X,h,Z],[X,-h,Z]]);
      }
      return f;
    }
    function model(){
      const a=s.yaw*rad*(1-fold),b=s.pitch*rad*(1-fold);
      const mesh=faces(fold).map((face,i)=>{
        const pts=face.map(([x,y,z])=>{
          const u=x*Math.cos(a)+z*Math.sin(a),v=z*Math.cos(a)-x*Math.sin(a);
          return [u,y*Math.cos(b)-v*Math.sin(b),y*Math.sin(b)+v*Math.cos(b)];
        });
        return {pts,i,z:sum(pts.map(p=>p[2]))/pts.length};
      }).sort((a,b)=>a.z-b.z);
      const pts=mesh.flatMap(f=>f.pts),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
      const l=Math.min(...xs),r=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      const scale=Math.min(438/(r-l),262/(bottom-top));
      return target('model','Rotate solid or fold net',rect(0,0,480,300,0,'transparent')+mesh.map(({pts,i})=>{
        const poly=pts.map(([x,y])=>[240+(x-(l+r)/2)*scale,150+(y-(top+bottom)/2)*scale]).join(' ');
        return `<polygon points="${poly}" fill="${colors[i]}" stroke="#294372" stroke-width="2.4" stroke-linejoin="round"/>`;
      }).join(''));
    }
    return {
      paint:model,readout:()=>counts[s.shape],
      start(){yaw=s.yaw;pitch=s.pitch},
      drag(k,p,origin){if(!s.net){s.yaw=round(yaw+(p.x-origin.x)*.85)%360;s.pitch=clamp(round(pitch-(p.y-origin.y)*.85),-90,90)}},
      end(k,p,moved){if(!moved){if(s.net){s.net=false}else s.yaw=(s.yaw+30)%360}},
      arrow(k,d){if(!s.net)s.yaw=(s.yaw+d*10)%360},
      controls:()=>`<select name="shape" aria-label="Choose Solid">${names.map((name,i)=>`<option value="${i}" ${s.shape===i?'selected':''}>${name}</option>`).join('')}</select>`+
        button('net','Toggle Net',s.net?'Fold':'Unfold')+reset(),
      edit(k,n){s.shape=n},
      action(k){
        if(k==='net')s.net=!s.net;
        else{Object.assign(s,{yaw:32,pitch:-23,net:false});fold=0}
      },
      cancel(){fold=+s.net},
      animate(){
        const from=fold,to=+s.net;
        return t=>{fold=from+(to-from)*t};
      }
    };
  }

  function longdivision(s) {
    function solve(){
      const steps=[],digits=String(s.dividend);
      let n=0;
      for(let i=0;i<digits.length;i++){
        n=n*10+Number(digits[i]);
        if(!steps.length&&i<digits.length-1&&n<s.divisor)continue;
        const q=Math.floor(n/s.divisor),product=q*s.divisor;
        steps.push({i,n,q,product,left:n-product});
        n-=product;
      }
      return steps;
    }
    const max=()=>solve().length*4-1;
    const field=(name,n,limit)=>`<input type="number" name="${name}" min="${name==='divisor'?1:0}" max="${limit}" value="${n}" aria-label="${name}">`;
    const digit=(x,y,n,c=ink)=>seq(String(n).length,i=>label(x-9-26*(String(n).length-i-1),y,String(n)[i],24,c));
    return {
      paint(){
        const steps=solve(),w=String(s.dividend).length*26;
        const h=85+steps.length*46,scale=Math.min(1.5,286/h);
        const start=240-w*scale/2;
        return `<g transform="translate(${start} ${150-h*scale/2}) scale(${scale})">
          ${rect(-72,0,w+138,h,15,'#eef4ff')}
          ${digit(-19,55,s.divisor,blue)}
          <path d="M-6 34H${w+9}M-6 34q14 20 0 38" stroke="#748eb7" stroke-width="2.5" fill="none"/>
          ${seq(String(s.dividend).length,i=>digit((i+1)*26,55,String(s.dividend)[i]))}
          ${steps.map(({i,n,q,product,left},j)=>{
            const x=26*(i+1),y=55+46*j,part=s.step-4*j;
            const next=String(s.dividend)[i+1];
            return (part>=1?digit(x,18,q,blue):'')+
              (part>=2?digit(x,y+22,'−'+product,red)+line(x-String(n).length*26-9,y+34,x+3,y+34,'#99aacc',1.6):'')+
              (part>=3?digit(x,y+46,left,'#07886f'):'')+
              (part>=4&&next?digit(x+26,y+46,next,blue):'');
          }).join('')}</g>`;
      },
      readout(){
        if(s.step>=max())return Math.floor(s.dividend/s.divisor)+' remainder '+s.dividend%s.divisor;
        const step=solve()[Math.floor(s.step/4)];
        return [`Divide  ${step.n} ÷ ${s.divisor}`,`Multiply  ${step.q} × ${s.divisor}`,`Subtract  ${step.n} − ${step.product}`,'Bring down the next digit'][s.step%4];
      },
      complete:()=>s.step>=max(),
      controls:()=>field('dividend',s.dividend,99999)+' ÷ '+field('divisor',s.divisor,99)+button('back','Previous Step','‹',!s.step)+button('next','Next Step','Next',s.step>=max())+reset(),
      action(k){s.step=k==='reset'?0:clamp(s.step+(k==='next'?1:-1),0,max())},
      edit(k,n){s[k]=clamp(round(n),k==='dividend'?0:1,k==='dividend'?99999:99);s.step=0},
      end(){}
    };
  }

  function probabilitybag(s) {
    const names=['Blue','Red','Green','Gold'];
    const remaining=()=>s.counts.map((n,i)=>s.replace?n:n-s.results[i]);
    function clear(){s.results.fill(0);s.last=-1}
    function draw(){
      const pool=remaining(),total=sum(pool);
      if(!total||sum(s.results)>=1000000)return;
      let index=Math.floor(Math.random()*total);
      for(let i=0;i<4;i++){
        index-=pool[i];
        if(index<0){s.last=i;s.results[i]++;return}
      }
    }
    return {
      paint(){
        const pool=remaining(),n=sum(s.results);
        return target('draw','Draw One Ball',`<path d="M79 89L55 41Q100 60 153 41L131 89C229 231 176 255 105 255S-18 231 79 89" fill="#7852ca" stroke="#583ab6" stroke-width="4"/>
          <path d="M79 93Q-35 235 106 243Q59 191 99 96" fill="#a982fa"/>
          <path d="M75 88q26 9 62 0" stroke="#ffca60" stroke-width="12" fill="none" stroke-linecap="round"/>
          ${s.last<0?label(105,177,'?',68,'white'):`<g class="math-draw-result">${bead(105,174,39,palette[s.last])}</g>`}
          ${label(105,277,sum(pool)+' in bag',17,'currentColor')}`)+
          label(262,22,'In Bag',16,'currentColor')+label(398,22,'Drawn',16,'currentColor')+
          seq(4,i=>{
            const y=61+i*62;
            return target('sub'+i,'Remove '+names[i],circle(215,y,17,'#e4ecf9')+label(215,y,'−',21))+
              bead(261,y,20,palette[i])+label(261,y,pool[i],17,'#142541')+
              target('add'+i,'Add '+names[i],circle(306,y,17,'#e4ecf9')+label(306,y,'+',21))+
              label(398,y,n?s.results[i]+' · '+round(100*s.results[i]/n)+'%':'0',17,'currentColor')+
              rect(343,y+19,110,8,4,'#96a6bf40')+rect(343,y+19,n?110*s.results[i]/n:0,8,4,palette[i]);
          });
      },
      readout:()=>sum(s.results)+' drawn · '+(s.replace?'With replacement':'Without replacement'),
      controls:()=>button('replace','Toggle Replacement',s.replace?'Keep Out':'Put Back')+button('draw','Draw One','Draw',!sum(remaining()))+button('ten','Draw Up to Ten','×10',!sum(remaining()))+reset(),
      end(k){if(k==='draw')draw();else{const i=+k.at(-1);s.counts[i]=clamp(s.counts[i]+(k.startsWith('add')?1:-1),0,12);clear()}},
      action(k){
        if(k==='ten'||k==='draw'){for(let j=0;j<(k==='ten'?10:1);j++)draw()}
        else{if(k==='replace')s.replace=!s.replace;clear()}
      }
    };
  }

  window.TeacherTilesMath={
    setup:(tile,type)=>build(tile,type,null,true),
    render:(tile,type,data)=>build(tile,type,data,false)
  };
})();
