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
  const reveal=shown=>button('show',shown?'Hide Answer':'Show Answer',`<svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>${shown?'':'<path d="M3 3l18 18"/>'}</svg>`);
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
      const note=tool.readout();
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
      const before=JSON.stringify(s);
      tool.action(key);
      if(key==='net')animate();
      else if(tool.animate)cancelAnimationFrame(animation);
      commit(before,keyboard?'[data-math="'+key+'"]':null);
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
      tool.start?.(key,start);
    });
    svg.addEventListener('pointermove',e=>{
      if(gesture?.id!==e.pointerId||!tool.drag)return;
      const p=point(e),g=gesture;
      if(!g.moved&&Math.hypot(p.x-g.start.x,p.y-g.start.y)<4)return;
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

  function fractionbars(s) {
    const sizes=[1,2,3,4,5,6,8,10,12];
    const colors=['#ff9a96','#7ac5fe','#ffc770','#71dbc0','#baa5fa','#ffabcf','#89d7eb','#ffae78','#b6dc76'];
    let ghost=null;
    const width=d=>360/d;
    const piece=(d,x,y,w,h)=>card(x+1,y,w-2,h,5,colors[sizes.indexOf(d)])+
      (s.labels?label(x+w/2,y+h/2,d===1?'1':'1/'+d,Math.min(17,w*.38)): '');
    const total=row=>sum(s.pieces.filter(p=>p.row===row).map(p=>120/p.d));
    function slots(d,row,ignore){
      const gaps=[];
      let x=0;
      for(const p of s.pieces.filter((p,i)=>p.row===row&&i!==ignore).sort((a,b)=>a.x-b.x)){
        if(p.x-x>=120/d)gaps.push([x,p.x-120/d]);
        x=p.x+120/p.d;
      }
      if(120-x>=120/d)gaps.push([x,120-120/d]);
      return gaps;
    }
    function drop(key,p,moved) {
      const i=key.startsWith('part')?+key.slice(4):-1;
      const d=i<0?+key.slice(3):s.pieces[i].d;
      ghost=null;
      if(i>=0&&(!moved||p.y<79||p.y>294||p.x<5||p.x>405)){s.pieces.splice(i,1);return}
      if(i<0&&s.pieces.length>=36)return;
      for(const row of moved?[clamp(Math.floor((p.y-80)/70),0,2)]:[0,1,2]){
        const gaps=slots(d,row,i);
        if(!gaps.length)continue;
        const desired=moved?round((p.x-18-width(d)/2)/3):0;
        const edges=gaps.flat();
        const x=edges.reduce((a,b)=>Math.abs(a-desired)<=Math.abs(b-desired)?a:b);
        if(i>=0)s.pieces.splice(i,1);
        s.pieces.push({d,row,x});break;
      }
    }
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    return {
      paint:()=>sizes.map((d,i)=>target('add'+d,'Add 1 over '+d,piece(d,6+52*i,10,51,43))).join('')+
        seq(3,i=>{
          const n=total(i),g=gcd(120,n);
          return rect(14,83+70*i,368,56,10,'#94a5c51c','stroke="#98adc6" stroke-dasharray="5 5"')+
            (s.labels?label(430,111+i*70,n===120?'1':n?n/g+'/'+120/g:'–',19,'currentColor'):'');
        })+s.pieces.map(({d,row,x},i)=>target('part'+i,'Move or remove strip',piece(d,18+3*x,86+70*row,width(d),47))).join('')+
        (ghost?piece(ghost.d,ghost.x-width(ghost.d)/2,ghost.y-23,width(ghost.d),47):''),
      drag(key,p){ghost={...p,d:key.startsWith('part')?s.pieces[+key.slice(4)].d:+key.slice(3)}},
      end:drop,cancel(){ghost=null},
      feedback(art,prior){
        if(s.pieces.length<=prior.pieces.length)return;
        art.querySelector('[data-key="part'+(s.pieces.length-1)+'"]')?.animate(
          [{transform:'translateY(-8px)',opacity:.65},{transform:'translateY(2px)'},{transform:'none'}],{duration:215});
      },
      readout:()=>s.pieces.length?'Drag to move · Tap a strip to remove':'Tap or drag a strip into a row',
      controls:()=>button('labels','Toggle Fraction Labels',s.labels?'Hide Labels':'Show Labels')+button('undo','Remove Last Strip','Undo',!s.pieces.length)+reset(),
      action(k){if(k==='labels')s.labels=!s.labels;else if(k==='undo')s.pieces.pop();else s.pieces=[]}
    };
  }

  function geoboard(s) {
    const peg=i=>[48+i%7*64,30+Math.floor(i/7)*60];
    const near=p=>clamp(round((p.x-48)/64),0,6)+7*clamp(round((p.y-30)/60),0,4);
    let active=-1,stretch=null;
    function add(i){
      if(active<0){
        if(s.bands.length===24)return;
        active=s.bands.push({color:s.color,points:[i]})-1;
      }else{
        const pts=s.bands[active].points;
        if(pts[0]===i&&pts.length>2)active=-1;
        else if(!pts.includes(i))pts.push(i);
      }
    }
    return {
      paint:()=>card(12,1,456,294,22,'#233c63')+rect(19,8,442,280,17,'#324e77')+
        s.bands.map(b=>`<polygon points="${b.points.map(peg).join(' ')}" stroke="${palette[b.color]}" stroke-width="7" stroke-linejoin="round" fill="${palette[b.color]}" fill-opacity=".25"/>`).join('')+
        (stretch&&active>=0?line(...peg(s.bands[active].points.at(-1)),stretch.x,stretch.y,palette[s.color],7):'')+
        seq(35,i=>{
          const [x,y]=peg(i);
          return target('p'+i,'Peg '+(i+1),circle(x,y,26,'transparent')+circle(x,y+4,9,'#162c50')+
            circle(x,y,8,'#eaf6ff','stroke="#a2c0db" stroke-width="2"')+(s.bands[active]?.points.includes(i)?circle(x,y,4,palette[s.color]):''));
        }),
      start(k){add(+k.slice(1))},
      drag(k,p){stretch=p;const i=near(p),[x,y]=peg(i);if(active>=0&&Math.hypot(x-p.x,y-p.y)<17&&s.bands[active].points.at(-1)!==i)add(i)},
      end(k,p,moved){stretch=null;if(!p)add(+k.slice(1));if(moved&&s.bands[active]?.points.length>=3)active=-1},
      cancel(){active=-1;stretch=null},
      readout:()=>active<0?'Tap pegs or drag to stretch a band':'Connect more pegs or start a new band',
      controls:()=>button('color','Change Band Color',`<span style="background:${palette[s.color]}"></span>`)+button('next','Start Another Band','New Band')+button('undo','Undo Last Peg','Undo',!s.bands.length)+reset(),
      action(k){
        if(k==='undo'){
          const b=s.bands.at(-1);
          b.points.pop();if(!b.points.length)s.bands.pop();
          active=b.points.length?s.bands.length-1:-1;
          return;
        }
        if(k==='color')s.color=(s.color+1)%palette.length;
        if(k==='reset')s.bands=[];
        active=-1;
      }
    };
  }

  function numberbonds(s) {
    let ghost;
    function group(i,n,x,c){
      const pitch=n<=10?39:32;
      const cols=n<=10?5:6;
      const rows=Math.ceil(n/cols);
      return card(x,131,218,159,24,c+'20')+
        target('hide'+(i+1),'Cover or reveal part',circle(x+109,135,35,c)+label(x+109,135,s.hide===i+1?'?':n,34,'white'))+
        seq(n,j=>target('move'+i+'-'+j,'Move counter',bead(x+109+(j%cols-(Math.min(cols,n-Math.floor(j/cols)*cols)-1)/2)*pitch,
          229+(Math.floor(j/cols)-(rows-1)/2)*(rows===4?29:34),rows===4?13:15,c)));
    }
    return {
      paint:()=>line(240,46,129,135,'#abbad4',6)+line(240,46,351,135,'#abbad4',6)+
        target('hide0','Cover or reveal whole',circle(240,46,43,'#ffcd65')+label(240,46,s.hide===0?'?':s.total,39))+
        group(0,s.left,20,palette[0])+group(1,s.total-s.left,242,palette[1])+
        (ghost?bead(ghost.x,ghost.y,18,ghost.x<240?palette[0]:palette[1]):''),
      drag(k,p){if(k.startsWith('move'))ghost=p},
      end(k,p,moved){
        ghost=null;
        if(k.startsWith('hide')){const i=+k.slice(4);s.hide=s.hide===i?-1:i}
        else if(!moved||Number(p.x>=240)!==+k[4])s.left+=k[4]==='0'?-1:1;
      },
      cancel(){ghost=null},
      readout:()=>s.hide>=0?'Find the missing number':'Move a counter · Tap a number to hide',
      controls:()=>stepper('Whole',s.total,1,20)+reset(),
      action(k){if(k==='reset'){s.left=Math.floor(s.total/2);s.hide=-1}
        else{s.total+=k==='less'?-1:1;s.left=Math.min(s.total,s.left)}}
    };
  }

  function rekenrek(s) {
    const x=(n,j)=>40+28*j+(j<n?0:148);
    let offset=0;
    function change(k,p,moved){
      const [i,j]=k.split('-').map(Number);
      const left=moved?p.x-offset<40+28*j+74:j>=s.beads[i];
      s.beads[i]=left?Math.max(s.beads[i],j+1):Math.min(s.beads[i],j);
    }
    return {
      view:()=>s.rows===2?'0 54 480 192':'0 0 480 300',
      update(art){
        const beads=art.querySelectorAll('[data-key]');
        if(beads.length!==10*s.rows)return false;
        for(const item of beads){
          const [i,j]=item.dataset.key.split('-').map(Number);
          item.style.transform='translateX('+x(s.beads[i],j)+'px)';
        }
        return true;
      },
      paint:()=>{
        const h=s.rows===2?152:292,y=150-h/2;
        return card(4,y,472,h,14,'#b56635')+rect(6,y,468,h-4,14,'#edaa60')+
          rect(24,y+10,432,h-24,6,'#fff8eb')+
          seq(s.rows,i=>{
            const cy=150+(i-(s.rows-1)/2)*(s.rows===2?61:26.5);
            return line(23,cy,457,cy,'#93a1b4',5)+seq(10,j=>{
              const n=s.beads[i],cx=x(n,j);
              const c=(j<5)!==(i>=5)?'#ef4054':'#fafafa';
              return target(i+'-'+j,'Row '+(i+1)+' bead '+(j+1),rect(-14,cy-13,28,26,0,'transparent')+bead(0,cy,13,c)).replace('<g ', '<g style="transform:translateX('+cx+'px)" ');
            });
          });
      },
      start(k,p){const [i,j]=k.split('-').map(Number);offset=p.x-x(s.beads[i],j)},
      drag(k,p){change(k,p,true)},end:change,
      readout:()=>s.show?sum(s.beads.slice(0,s.rows))+' on the left':'Slide the beads to count',
      controls:()=>button('rows','Switch Rows',s.rows===2?'10 Rows':'2 Rows')+reveal(s.show)+reset(),
      action(k){if(k==='rows')s.rows=12-s.rows;else if(k==='show')s.show=!s.show;else s.beads.fill(0)}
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
      readout:()=>s.show?s.angle+'°':'Drag the red ray to measure',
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
      readout:()=>source<0?'Drag a cup to pour '+volume(1):'Choose a receiving cup',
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
        return `<g transform="translate(${start} ${150-h*scale/2}) scale(${scale})" font-family="monospace">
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
