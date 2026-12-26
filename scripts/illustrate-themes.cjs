'use strict';
// Run with Node and the build-only packages @napi-rs/canvas and sharp.
// node scripts/illustrate-themes.cjs [destination [theme-key ...]]
// Optional SCENE_SCALE changes the 1600 x 900 source scale (default 1.6).
// After export, run node scripts/render-illustrated-themes.cjs --write-previews.
// Original screen-print illustrations. Draw at export time only. The board
// composites the resulting WebPs with a small number of live motion layers.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const sharp=require('sharp');
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'../assets/themes');
const scale=Number(process.env.SCENE_SCALE||1.6);
const pi=Math.PI,tau=2*pi,W=1600,H=900;
let g,seed;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const r=(a,b)=>a+(b-a)*random();
const pick=a=>a[Math.floor(random()*a.length)];
function times(n,fn){for(let i=0;i<n;i++)fn(i)}
function local(x,y,s,fn,angle=0,sy=s){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(s,sy);fn();g.restore();
}
function clip(d,fn){
  g.save();g.clip(new Path2D(d));fn();g.restore();
}
function fill(p,c){g.fillStyle=c;g.fill(p)}
function shape(d,c){fill(new Path2D(d),c)}
function line(d,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))}
function oval(x,y,a,b,c,angle=0){
  const p=new Path2D();p.ellipse(x,y,a,b,angle,0,tau);fill(p,c);
}
function dot(x,y,a,c){oval(x,y,a,a,c)}
function box(x,y,w,h,c,corner=0){
  if(!corner){g.fillStyle=c;g.fillRect(x,y,w,h);return}
  const p=new Path2D();p.roundRect(x,y,w,h,corner);fill(p,c);
}
function gradient(p,colors){
  colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p;
}
const fade=(y0,y1,...c)=>gradient(g.createLinearGradient(0,y0,0,y1),c);
const radial=(x,y,size,...c)=>gradient(g.createRadialGradient(x,y,0,x,y,size),c);
function glow(x,y,size,c){dot(x,y,size,radial(x,y,size,c,c.slice(0,7)+'00'))}
function star(x,y,s,c){
  local(x,y,s,()=>shape('M0 -1Q.083 -.07 .8 0Q.08 .066 0 1Q-.081 .07 -.8 0Q-.09 -.07 0 -1',c));
}
function stars(count,depth,c){
  times(count,i=>{
    const x=r(0,W),y=r(0,depth),a=r(.6,1.55);
    if(i%10===1){glow(x,y,12,c+'40');star(x,y,r(3,6),c)}
    else dot(x,y,a,c+pick(['85','bb','60','a8']));
  });
}
function sun(x,y,size,color,shine){
  glow(x,y,size*4,shine+'78');dot(x,y,size*1.48,shine+'13');
  dot(x,y,size*1.19,shine+'1d');dot(x,y,size,color);
}
function cloud(x,y,s,c){
  local(x,y,s,()=>{
    shape('M-161 0Q-160 -5 -130 -6L-106 -6Q-103 -21 -76 -20C-65 -49 -43 -46 -34 -43C-28 -84 36 -101 55 -57Q80 -60 84 -34Q112 -35 115 -14C125 -13 151 -13 157 -9L213 -7Q245 -6 252 -1Z',c);
    box(-96,6,214,3,c,1.5);box(-186,9,69,2,c,1);
  });
}
function birds(x,y,s,c){
  [[0,0,1],[36,-20,.62],[62,-7,.49],[-36,19,.41]].forEach(([dx,dy,k])=>
    local(x+dx*s,y+dy*s,k*s,()=>shape('M-21 -9Q-7 -9 0 -1Q12 -11 23 -6Q12 -8 0 4Q-12 -7 -21 -9',c),-.21));
}
// Subdivide a designed ridge line, adding successively finer outcrops.
function ridge(points,color,noise=12,limit=13){
  let d='M'+points[0].join(' ');
  function edge(a,b,n){
    if(b[0]-a[0]<limit){d+='L'+b.join(' ');return}
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+r(-n,n)];
    edge(a,m,n*.61);edge(m,b,n*.61);
  }
  for(let i=1;i<points.length;i++)edge(points[i-1],points[i],noise);
  shape(d+'V920H'+points[0][0]+'Z',color);
}
function blade(x,y,size,angle,c,slim=1){
  local(x,y,size,()=>shape('M0 0Q-.26 -.51 0 -1Q.28 -.52 0 0',c),angle,size*slim);
}
function tuft(x,y,s,c,accent){
  local(x,y,s,()=>times(13,i=>{
    const dx=r(-14,14),a=r(-57,57),h=r(16,59)*(1-Math.abs(a)/118);
    shape('M'+dx+' 0q'+a*.1+' '+(-h*.72)+' '+a+' '+(-h)+'q'+(-a*.66)+' '+(h*.49)+' '+(7-a)+' '+h,i%4===0?accent:c);
  }));
}
function fern(x,y,s,angle,c,hi){
  local(x,y,s,()=>{
    line('M0 0Q-9 -59 19 -124',c,2.6);
    times(12,i=>{
      const t=.11+i*.071,px=37*t*t-18*t,py=-118*t-6*t*t;
      for(const j of [-1,1]){
        const length=(9+21*Math.sin(t*pi))*(1-.48*t)*r(.8,1.2);
        blade(px,py,length,j*(1.12-t*.47)+.45*t,i%4===1?hi:c);
      }
    });
    blade(12,-108,21,.47,hi);
  },angle);
}
// Lopsided tiers, hanging branch tips and a strip of light on the windward side.
function fir(x,y,h,base,light,snow,wide=.37,lean=0){
  local(x,y,h*wide/370,()=>{
    box(-7,-982,14,985,base);
    shape('M0 -1000L-28 -789 -90 -444 -131 -129 101 -134 62 -613Z',base);
    const tiers=h<150?8:14;
    for(let i=tiers;i>=0;i--){
      const k=i/tiers;
      for(const sign of [-1,1]){
        const w=(12+160*k**.84)*r(.78,1.17),top=-998+805*k+r(-11,10);
        local(0,top,sign*w/140,()=>{
          shape('M-6 -22C24 23 52 63 110 73L94 77L143 95L117 97L138 108L97 107L109 122L72 111L69 128L40 105L29 121L-6 108Z',base);
          if(light)shape('M-4 -9Q38 61 96 74L70 76L115 96L71 88L80 98L29 78L-4 38Z',light);
          if(snow&&i>0){
            shape('M-4 -12Q20 20 49 43Q67 60 106 67Q118 69 108 76L129 83Q150 95 124 99Q101 100 92 88Q73 92 63 79Q45 82 34 67Q26 70 13 54L0 51Z',snow);
          }
        },0,r(.64,1.24));
      }
    }
  },lean,h/1000);
}
function forest(yFn,hFn,c,light=null,snow=null,spacing=.22){
  let x=-44;
  while(x<1650){
    const h=hFn(x);
    fir(x,yFn(x),h,c,light,snow,r(.24,.43),r(-.032,.032));
    x+=Math.max(6,h*spacing*r(.53,1.12));
  }
}
function snowbank(d,top,bottom){
  shape(d+'V920H-10Z',fade(600,925,top,bottom));
}
function reeds(x,y,h,c,highlight){
  local(x,y,h,()=>{
    times(18,i=>{
      const a=r(-.65,.65),k=r(.25,1);
      local(r(-65,65),0,k,()=>{
        shape('M0 0Q-1 -129 49 -184Q10 -110 12 0',i%4?c:highlight);
        if(i%5===0){line('M-5 0Q-25 -91 -17 -187',c,3);line('M-17 -187l3 -40',c,9)}
      },a);
    });
  });
}

function evergreenStar(y,size){
  glow(0,y,size*2.4,'#ffd35c78');
  times(10,i=>{
    const point=j=>[Math.cos(j*pi/5-pi/2)*size*(j%2?.47:1),y+Math.sin(j*pi/5-pi/2)*size*(j%2?.47:1)];
    shape('M0 '+y+'L'+point(i)+'L'+point(i+1)+'Z',['#ffe086','#e7a340','#ffce54','#ffef9c','#e29736','#ffd559','#e8a431','#fff4b4','#f2b344','#fff4ad'][i]);
  });
}
// The lights are laid directly on the swoops of wire, with baubles below.
function decorated(x,y,h,frost){
  local(x,y,h/708,()=>{
    box(-19,-195,38,190,'#4a2d30');
    shape('M0 -706L-218 -83H225Z','#0e3537');
    for(let j=7;j>=0;j--){
      const w=[59,95,127,160,184,222,246,286][j];
      const apex=[-703,-652,-593,-526,-447,-370,-282,-191][j];
      const depth=125+j*9;
      for(const side of [-1,1]){
        local(0,apex,w/250*side,()=>{
          const b='M-12 0Q25 38 80 52L68 53Q103 70 158 70L144 75Q186 91 225 91L213 94Q238 108 260 108L249 115L219 115L236 121L190 119L202 129L160 126L164 132L126 130L129 139L84 135L90 145Q58 144 33 138L33 144L-12 151Z';
          shape(b,fade(38,151,j%2?'#196357':'#1a6c5d','#0e433e','#0b3332'));
          shape('M-6 4Q17 47 88 59L77 62Q118 81 148 84L128 85L155 97L86 85L113 104L44 81L55 95L-5 78Z','#2c826b');
          times(13,k=>{
            const a=12+k*17,z=41+Math.sqrt(a)*4.55;
            local(a,z,r(.7,1.4),()=>{
              shape('M0 0q15 13 38 14l-10 3 11 3-19-1 5 5-14-4-5 4Z',pick(['#0d4a41','#257360','#166556']));
            });
          });
          if(frost){
            shape('M-5 20Q18 44 54 50Q65 50 82 58L112 69Q142 66 174 84Q188 80 211 97Q241 99 242 111Q236 120 195 109Q175 111 166 101Q149 104 118 88Q92 94 74 79Q51 79 32 63L-4 57Z',fade(52,113,'#d4f3f8','#93c4d6'));
            shape('M2 25Q25 44 56 50L115 69Q144 66 175 84Q193 82 209 97Q240 99 242 111Q222 101 198 102Q181 93 169 95Q141 78 121 80L74 69Q38 65 2 40Z','#f3fbff');
            times(4,i=>oval(21+i*44+r(0,16),90+i*8, r(8,18),3.4,'#b5dae4',.21));
          }
        },0,depth/151);
      }
    }
    const baubles=[[0,-598],[-44,-543],[38,-517],[-5,-456],[94,-433],[-94,-430],[-49,-357],[45,-365],[-124,-326],[131,-314],[-10,-279],[84,-254],[-100,-242],[185,-216],[-166,-202],[12,-163],[127,-148],[-79,-129],[204,-93],[-208,-96],[-137,-77],[72,-78]];
    for(let row=0;row<6;row++){
      const width=28+35*row;
      const pos=t=>[t*width,-633+row*96+Math.sin((t+1)*pi*.5)*(25+3*row)+t*(row%2?19:-15)];
      let d='M'+pos(-1);
      times(36,i=>d+='L'+pos(-1+(i+1)/18));
      line(d,'#6e4a2888',4);line(d,'#ffc568',1.7);
      times(6+row*2,i=>{
        const [bx,by]=pos(-1+2*i/(5+row*2));
        glow(bx,by,17,'#ffbb32c8');dot(bx,by,4.3,'#ffcb52');dot(bx,by,2.8,'#fffcc5');
      });
    }
    baubles.forEach(([x,y],i)=>local(x,y,Math.min(1,.64+i*.027),()=>{
      const red=i%3!==1;
      line('M0 -13V-25','#ffce8a',1.5);box(-4,-19,8,6,'#ffd972',1);
      dot(2,5,16,'#09273499');dot(0,0,15,radial(-6,-7,21,...(red?['#ff9e74','#ed4542','#ac162e']:['#fff8aa','#ffc349','#cd6d22'])));
      oval(-5,-7,4,2.3,'#fff6dc',-.56);
      if(i%5===1){line('M-14 -1Q0 9 14 -1','#fff1c1',2);dot(0,8,1.5,'#fff7b7')}
    }));
    evergreenStar(-708,49);
  });
}
function winter(mode){
  const day=mode==='day',dusk=!day;
  box(0,0,W,H,fade(0,560,...(day?['#59ace0','#a7dffe','#fff6dd']:['#0e2044','#324c89','#9184af','#f8b9a3'])));
  if(dusk)stars(174,413,'#fbf4df');
  sun(1160,166,48,dusk?'#fff6cb':'#fffbe7',dusk?'#fff5d3':'#fff6a4');
  if(!dusk){cloud(316,170,.94,'#fffaf493');cloud(1180,230,.68,'#fffdfa99');cloud(1360,164,.37,'#fffefa86')}
  else{shape('M-20 40 Q320 74 681 305 Q200 107 -15 155Z','#7dd8f013');cloud(1288,223,.83,'#f6cdff27')}
  glacialRange(dusk);
  const high=dusk?'#515f93':'#779cb7',mid=dusk?'#364c79':'#658bab';
  const glacier=dusk?'#748fbe':'#d9eef9',bright=dusk?'#b4c8e8':'#fffefe';
  forest(x=>526+45*Math.sin(x/156),x=>r(60,152)+Math.abs(x-810)*.11,high);
  snowbank('M-10 442Q256 430 630 512T1610 409',glacier,mid);
  forest(x=>614-58*Math.cos(x/250),x=>r(66,119)+Math.abs(x-832)*.31,mid,dusk?'#445785':'#779fbc');
  snowbank('M-10 570Q322 522 864 602T1610 512',bright,glacier);
  for(const [x,y,h] of [[-14,682,723],[195,655,494],[372,621,308],[460,645,239],[514,630,163],[1165,619,289],[1234,638,369],[1436,632,509],[1581,691,739]]){
    fir(x,y,h,dusk?'#1d365a':'#356782',dusk?'#2d4774':'#5990ac',glacier,.35);
  }
  snowbank('M-10 609Q180 589 445 639Q768 683 984 631T1610 626',bright,dusk?'#7790bb':'#a9cde7');
  shape('M0 642Q243 621 659 681Q1344 779 1610 660V910H0Z',fade(676,894,glacier,dusk?'#5879ae':'#c5dfef'));
  shape('M1610 644Q1307 618 960 720Q569 828 0 727V910H1610Z',fade(658,892,bright,glacier));
  shape('M420 826Q700 763 1207 812Q921 789 684 842Z',dusk?'#99c4df27':'#ffffff89');
  for(const [x,y,h] of [[56,746,788],[266,716,401],[1366,724,475],[1580,739,883]]){
    fir(x,y,h,dusk?'#102944':'#1a506c',dusk?'#1d465f':'#32718b',bright,.426);
  }
  shape('M0 709Q266 689 637 834L0 904ZM1600 714Q1355 678 1098 817L1600 886Z',dusk?'#92b3da':'#ecfbff');
  shape('M0 821Q266 793 804 926Q1214 785 1600 809V915H0Z',dusk?'#6b8ec0':'#bfddf2');
  for(const side of [0,1]){
    local(side*1600,side?885:871,side?-.84:1,()=>{
      times(12,i=>{const a=r(6,365);oval(a,-95+a*.26,r(18,66),r(5,15),bright,.08)});
      line('M-10 -121Q94 -100 196 49M124 0Q249 -10 315 -91M274 -49L275 -108M203 -16L248 -115M94 -60L169 -113M49 -95L82 -152','#324669',5);
      [[82,-151],[171,-115],[245,-115],[275,-106],[309,-89]].forEach(([x,y])=>{
        blade(x,y+22,39,.96,dusk?'#172d4c':'#28516c');blade(x,y+27,37,-.66,'#447595');
        dot(x-4,y,8,'#e95146');dot(x+10,y+1,6,'#ca3e3f');oval(x-7,y-4,3,2,'#ffc096');
      });
    },0,1);
  }
}
function glacialRange(dark){
  const shade=dark?'#4a5681':'#84aaca',snow=dark?'#979bc6':'#fff8ec';
  ridge([[0,262],[173,370],[304,283],[379,351],[540,214],[676,351],[741,303],[881,413],[1110,269],[1220,347],[1316,273],[1600,422]],shade,13);
  shape('M379 351L461 270 478 268 540 211 584 249 589 262 625 295 543 252 552 288 528 267 485 330 494 289 434 346 448 315Z M1000 341L1109 266 1149 287 1212 350 1140 305 1150 329 1107 294 1061 349 1073 312Z',snow);
  ridge([[0,355],[263,320],[635,447],[812,393],[934,430],[1350,342],[1600,433]],dark?'#5d6893':'#aac4dc',11);
}
function cottage(){
  local(609,552,1.48,()=>{
    box(-124,-34,245,130,'#a04837');
    box(-52,-53,173,147,'#843745');
    box(40,-200,26,94,'#813744');box(35,-204,36,9,'#fffcf6',4);
    shape('M-154 -14L-57 -157 79 -157 153 -14Z','#4a637e');
    shape('M-69 -157L84 -157 158 -28Q134 -15 93 -20H-52Z','#fff9f0');
    shape('M-125 76L-58 -139 23 44V78Z','#bf523c');
    line('M-154 -11L-60 -154 32 -11','#473a52',19);line('M-159 -24L-60 -164 36 -24','#fffdfa',20);
    box(-83,-5,49,83,'#4d3445');box(-80,-1,41,67,'#632c33');
    box(-76,5,33,29,'#ffbe66',2);line('M-59 5v29M-76 19h33','#803836',3);
    dot(-46,43,2.7,'#ffbd60');box(-89,-7,62,6,'#fff0da',3);
    for(const y of [-9,3,16,28,40,52,64,76])box(14,y,104,2,'#701f3f7d');
    for(const x of [-60,71]){
      const y=x<0?-57:27;
      box(x-23,y-26,46,51,'#4f3446',3);box(x-17,y-21,34,40,'#ffdb85');
      line('M'+x+' '+(y-22)+'v44m-18-21h36','#a46447',3);
      glow(x,y,65,'#ffb5568a');box(x-28,y+21,56,9,'#fff8ed',4);
    }
  });
}

function glass(index){
  const colors=[
    ['#2979b2','#529fce','#9cdef2','#daf8ff'],
    ['#b15b81','#db829b','#ffb4be','#ffebe9'],
    ['#6953ae','#887bd2','#c7b5ff','#f5ebff']
  ][index];
  box(0,0,W,H,radial(772,380,980,...colors));
  glow(558,733,970,colors[2]+'93');
  glow(1232,82,624,colors[3]+'44');
  // Dendrites start at the frame. Branchlets share a crystal axis.
  function needle(x,y,n,angle,rank){
    local(x,y,1,()=>{
      const w=n*(rank===2?.051:.073);
      shape('M0 0L'+(-w)+' '+(-n*.36)+' 0 '+(-n)+' '+w+' '+(-n*.33)+'Z',pick(['#ffffff42','#ffffff30','#ffffff66',colors[3]+'68']));
      shape('M0 0V'+(-n)+'L'+w+' '+(-n*.33)+'Z','#ffffff80');
      if(!rank)return;
      const steps=rank===2?10:4;
      times(steps,i=>{
        const k=.06+.78*i/steps,len=n*(1-k)*r(.3,.61);
        for(const side of [-1,1])needle(0,-n*k,len*r(.85,1.22),side*.92,rank-1);
      });
    },angle);
  }
  for(const [x,y,angle,len] of [[0,0,0,1600],[1600,0,pi/2,900],[1600,900,pi,1600],[0,900,-pi/2,900]]){
    local(x,y,1,()=>{
      box(0,0,len,179,fade(0,179,'#ffffff83','#ffffff00'));
      for(let dx=0;dx<len;dx+=r(46,102)){
        const extent=(1-.53*Math.sin(pi*dx/len))*r(186,377);
        needle(dx,-18,extent,pi+r(-.94,.94),2);
      }
      times(31,i=>needle(r(0,len),-10,r(35,110),pi+r(-.81,.81),1));
    },angle);
  }
  times(285,i=>{
    const x=r(0,W),y=r(0,H);
    if(Math.min(y,H-y,x*1.18,(W-x)*1.18)>r(60,294))return;
    if(i%7)dot(x,y,r(1,3),'#ffffffa6');
    else star(x,y,r(5,15),'#ffffffda');
  });
}

function snowyForest(){
  box(0,0,W,H,fade(0,530,'#776cb2','#dda0bc','#ffcda2','#fff4c0'));
  sun(1012,319,92,'#fff7cf','#ffedb3');
  cloud(601,159,1.26,'#ffeacf80');cloud(1144,206,.82,'#fff4dc96');cloud(808,254,.49,'#fff7e689');
  ridge([[0,333],[217,272],[606,459],[930,409],[1108,445],[1435,266],[1600,221]],'#ce8eab',7);
  forest(x=>513,x=>r(48,113)+Math.abs(x-920)*.22,'#a3739c');
  snowbank('M0 375Q466 539 964 456T1600 316','#e0cadb','#9c83b1');
  forest(x=>572+65*Math.sin(x/350),x=>r(79,198)+Math.abs(x-881)*.22,'#675d91','#796c9b','#baaecd');
  snowbank('M0 531Q476 627 940 546T1600 490','#fce4e1','#95afdc');
  for(const [x,y,h] of [[31,626,740],[275,610,576],[365,615,455],[862,594,273],[958,608,182],[1065,596,288],[1195,586,474],[1431,608,658],[1566,604,674]]){
    fir(x,y,h,'#373a68','#574c7c','#f7dee6',.43);
  }
  snowbank('M0 564Q469 613 921 581T1600 614','#fff0e1','#bfc2ea');
  cottage();
  snowbank('M0 616Q444 631 782 665Q1308 572 1600 639','#fff2df','#a1b2e0');
  shape('M509 648C511 709 1010 687 867 754Q683 816 483 913H975C995 813 1175 795 991 735C902 696 606 681 557 648Z',fade(653,910,'#ffdea8','#eaaab2','#ac9acb'));
  times(21,i=>{
    const t=i/21;
    oval(551+t*784-458*t*t+r(-26,26),660+t*199,4+4*t,1.2+2*t,'#fff9e5a6');
  });
  for(const side of [1,-1]){
    local(side===1?0:1600,0,side,()=>{
      for(let i=0;i<6;i++){
        const x=28+i*83,y=819-i*21;
        if(i<5){
          line('M'+x+' '+(y-72)+'l88 -15','#5d415e',16);
          line('M'+x+' '+(y-80)+'l88 -15','#fff5ed',8);
          line('M'+x+' '+(y-31)+'l88 -19','#433758',12);
        }
        box(x-12,y-104+i*5,24,112-i*5,'#523451',5);box(x-5,y-103+i*5,11,110-i*5,'#8f5162');
        oval(x,y+7,37,6,'#baadcf');oval(x+8,y+1,30,7,'#f0e7f1');
        oval(x,y-99+i*5,17,9,'#fff8ec');
      }
      fir(side>0?94:228,790,side>0?856:668,'#222749','#363664','#cbd0ee',.48);
      fir(side>0?233:37,815,side>0?407:892,'#162449','#27305f','#9faedb',.55);
      shape('M0 734Q263 746 662 904H0Z',fade(733,900,'#e5e6ff','#acb8e5'));
      for(let i=0;i<4;i++)fern(r(0,395),923,r(.93,1.56),r(-.99,.71),'#43517a','#727da7');
    },0,1);
  }
}


function lakeGlints(count,y0,y1,origin,c,other){
  times(count,i=>{
    const t=random(),x=i%3?r(-20,1620):origin+r(-.6,.6)*(63+430*t);
    oval(x,y0+t*(y1-y0),r(2,36)*(.54+t),r(.35,1.74),i%3?other:c);
  });
}
function wood(x,y,s,angle,lit){
  local(x,y,s,()=>{
    const skin=lit?'#593035':'#482731';
    shape('M-85 -20H82Q105 -12 87 22H-85Q-101 1 -85 -20Z',fade(-20,22,lit?'#fa9144':'#ae5331',skin,'#281e32'));
    times(5,i=>{const a=r(-76,0);box(a,-14+i*7,r(24,79),2.4,i%2?'#381929':'#ffb44b5e',1)});
    oval(85,1,17,21,'#3d2027');oval(84,0,14,18,'#c77547');oval(82,0,10,13,'#82422e');
    oval(82,0,8,10,'#b5603d');oval(80,0,4,6,'#87432e');
    line('M84 -17l-5 8 4 1 -2 3','#5c2e25',1.8);
  },angle);
}
function camp(){
  box(0,0,W,H,fade(0,478,'#101c43','#334981','#8569a1','#fd9f77','#ffc874'));
  stars(308,299,'#fff8dc');
  sun(998,160,56,'#fff0b7','#fddec5');
  shape('M215 327Q534 180 850 268Q631 237 589 299Z M1000 285Q1210 202 1599 126L1600 149Q1219 233 1187 294Z','#ffaba335');
  ridge([[0,287],[408,196],[650,386],[831,273],[1075,366],[1222,226],[1350,308],[1600,199]],'#675d91',21);
  shape('M300 237L408 193 486 248 439 233 441 260 404 211 367 249 376 225Z M732 336L832 272 901 300 865 301 836 293 800 327 804 305Z M1143 293L1224 223 1286 272 1232 248 1232 266 1218 252Z','#bc83a2');
  ridge([[0,224],[170,198],[492,345],[738,403],[1162,342],[1484,211],[1600,176]],'#404e7d',15);
  ridge([[0,340],[291,337],[810,461],[1333,343],[1600,319]],'#273d63',12);
  forest(x=>450,x=>r(32,76)+Math.abs(x-896)*.17,'#26395c');
  box(0,449,W,240,fade(449,653,'#ed9f8d','#80739e','#365077','#1c3857'));
  shape('M0 449H620L364 501H0ZM1600 449H1187L1600 515Z','#3a3e6899');
  lakeGlints(260,450,635,1001,'#ffc58eaf','#f9c5ea43');
  for(const side of [-1,1]){
    local(side===1?0:1600,0,side,()=>{
      shape('M-50 279Q288 518 626 486L503 516L584 525L-20 596Z','#112a47');
      for(let i=0;i<24;i++){
        const a=r(0,569);fir(a,416+a*.164,r(.54,1.34)*(620-a)*.74,'#142b47','#1b3a56');
      }
    },0,1);
  }
  shape('M-20 510Q328 541 572 583Q832 626 1293 541Q1490 492 1620 501V910H-20Z',fade(510,847,'#10293c','#1d233c','#0e1b31'));
  for(const [x,y,h] of [[-29,664,866],[154,593,611],[302,630,408],[1357,595,522],[1482,602,685],[1592,699,951]]){
    fir(x,y,h,'#091b31','#10263b',null,.45);
  }
  local(783,740,1,()=>glow(0,0,647,'#f27436bf'),0,.312);
  times(110,i=>{const x=r(113,1482);oval(x,r(651,878),r(5,28),r(.5,3.3),i%3?'#331f30a4':'#ffb06544')});
  // Canvas tent in three planes, highlighted along the seams.
  local(342,696,1,()=>{
    oval(0,0,254,23,'#110f27a1');
    line('M-222 -8L-104 -204 66 -239 260 -19','#e6b486',2.2);
    shape('M-198 6L-109 -208 67 -241 -29 -21Z',fade(-240,15,'#ffbb53','#ed6936','#9a3832'));
    shape('M-40 -15L65 -240Q130 -92 230 -8L103 13 -6 19Z','#ef772c');
    shape('M-1 13Q55 -124 66 -193Q83 -67 176 -4Z',fade(-193,14,'#ef7a29','#ffc342','#ffe673'));
    shape('M-1 13L59 -147Q38 -59 58 -18Z M174 -4Q116 -26 103 -77Q127 -47 143 -42Z','#9e3e27');
    shape('M-204 9Q-142 -85 -107 -215Q-29 -209 68 -247Q-7 -106 -37 -4Z','#ffad36a6');
    line('M-198 6L-109 -208 67 -241Q1 -127 -33 14M-114 6L-22 -223M64 -241Q138 -96 230 -8','#ffd37a',3);
    line('M65 -241L66 -262M-109 -207l-6 -20M-222 -2l-5 -22M261 -9l4 -22','#362438',6);
    glow(86,-38,121,'#ffb930a5');
  });
  oval(796,748,234,49,'#281927ad');oval(800,731,191,51,'#341c26');
  times(14,i=>{
    const a=i*tau/14,x=800+181*Math.cos(a),y=733+45*Math.sin(a);
    local(x,y,r(.79,1.1),()=>{
      shape('M-38 6L-29 -15 -11 -21 22 -19 38 -5 37 12 22 21 -23 19Z','#41323c');
      shape('M-38 6L-29 -15 -11 -21 22 -19 13 -5 -18 0Z','#bd6e46');
      shape('M-38 6L-18 0 13 -5 22 21 -23 19Z','#78504a');
    },r(-.1,.1));
  });
  glow(800,655,224,'#ff7c216c');
  wood(788,700,1.42,-.035,false);wood(833,694,1.13,.52,true);
  local(762,700,-1,()=>wood(0,0,1.05,.55,true),0,1);
  // Pool of light from a small trail lamp by the tent entrance.
  local(554,724,1,()=>{
    oval(-2,2,40,5,'#2c203061');
    glow(0,-34,86,'#fe982033');
    line('M-11 -39Q-2 -94 12 -39','#352439',4);
    box(-19,-40,38,35,'#57232c',4);box(-14,-38,28,30,'#ffcb4e',6);
    box(-6,-33,12,25,'#fffec0',6);glow(0,-20,44,'#ffc438c7');
    box(-22,-8,44,10,'#361e2e',4);box(-22,-46,44,9,'#3a2633',3);box(-14,-51,28,7,'#803e29');
  });
  for(const s of [1,-1]){
    local(s===1?0:1600,909,s,()=>{
      shape('M-10 -100Q255 -103 617 9H-10Z','#0e1a2a');
      times(17,i=>{const x=r(0,520);tuft(x,-72+x*.16,r(.7,2),'#0b1826','#1a2b35')});
      for(let j=0;j<6;j++)fern(66+j*27,-31,r(.8,1.7),r(-.4,1.12),'#0d2731','#244042');
    },0,1);
  }
}

function fireflies(){
  box(0,0,W,H,fade(2,697,'#101a40','#424582','#967db3','#50afbf','#16374d'));
  stars(162,377,'#bce8ed');
  glow(755,177,155,'#9ae4ff7a');
  shape('M771 120A57 57 0 1 0 806 199A52 52 0 0 1 771 120Z','#fff7ca');
  cloud(913,258,.82,'#f4cceb4a');cloud(505,326,.45,'#e1daf755');
  ridge([[0,202],[374,378],[519,351],[672,421],[896,366],[1181,284],[1600,365]],'#585184',15);
  ridge([[0,312],[460,367],[602,452],[810,422],[968,445],[1474,312],[1600,404]],'#35446d',8);
  forest(x=>510,x=>r(74,167)+Math.abs(800-x)*.1,'#1c3956','#274065',null,.16);
  box(0,395,W,111,fade(395,511,'#67e2e000','#57bfd369'));
  box(0,506,W,398,fade(506,893,'#45a1b6','#15526b','#12293e','#0f2139'));
  lakeGlints(530,507,856,674,'#a2fff13e','#93f2ff29');
  for(const side of [1,-1]){
    local(side===1?0:1600,0,side,()=>{
      shape('M0 405Q188 478 380 484Q544 490 683 527H527Q487 546 403 542L443 554L0 612Z','#122f48');
      for(let i=0;i<24;i++){
        const a=r(0,622);fir(a,436+a*.136,r(.52,1.53)*(639-a)*.83,'#122d46','#193650',null,.42);
      }
      shape('M0 663Q227 665 547 721Q571 725 606 758L528 774Q672 837 929 905H0Z','#081a2f');
      for(let i=0;i<14;i++)reeds(34+i*33,672+i*7,r(.5,1.34),'#0d2338','#114155');
      local(side>0?16:0,0,side>0?.96:.87,()=>{
        shape('M-83 -10H219Q270 133 376 161Q488 141 586 19Q536 134 435 175Q544 190 686 107Q602 201 404 210Q343 205 282 189Q248 199 230 319Q166 543 251 662L386 724L143 701L0 783Z','#0a1a33');
        shape('M282 189Q225 189 182 369Q123 612 240 672L331 703L237 649Q173 523 228 320Q248 213 282 189Z','#11344b');
        for(let i=0;i<92;i++){
          const a=r(-15,607),b=r(-21,109)-a*.111;
          oval(a,b,r(22,97),r(40,110),i%3?'#0a1a33':'#13233e');
          if(i%2)blade(a,b+82,r(21,59),r(1.8,4.3),'#0b1b34');
        }
        for(let i=0;i<9;i++){
          const x=r(302,582),h=r(42,185);
          line('M'+x+' 174q-11 41 -4 '+h,'#0c2437',2.7);
          for(let k=0;k<8;k++)blade(x-5,163+k*h/8,r(12,28),2.46+k%2*1.56,'#102a41');
        }
      });
      for(let i=0;i<19;i++){
        const x=r(-15,575),y=710+x*.19+r(0,104);
        fern(x,y,r(.55,1.56),r(-1.4,1.15),i%2?'#0f4550':'#176167','#22877e');
        tuft(x,y+15,r(1,2.2),'#0a283a','#13505a');
      }
      for(let i=0;i<35;i++){
        const a=r(0,600);
        blade(a,932,r(55,202),r(-1.15,1.1),'#051a2d',1.2);
      }
    },0,1);
  }
  for(const [x,y,k,bloom] of [[578,637,.53],[634,633,.42,1],[677,655,.38],[1043,731,.6],[919,758,.7,1],[1000,784,1],[772,820,.8],[578,711,.65],[902,693,.47],[1145,641,.5,1]]){
    local(x,y,k,()=>{
      oval(2,8,65,17,'#0c293d');oval(0,0,60,15,'#218784');oval(0,-3,58,12,'#166365');
      shape('M0 0L50 14 63 5Z','#0e3448');
      if(bloom)for(let i=-3;i<=3;i++)blade(0,0,42-Math.abs(i),i*.37,Math.abs(i)>1?'#e498ba':'#ffdbd3');
    });
  }
}


function maple(x,y,k,a,c,vein){
  local(x,y,k,()=>{
    shape('M0 -36L8 -18 16 -23 15 -5 29 -14 26 0 34 4 14 13 15 20 2 17 0 29 -2 17 -16 19 -13 13 -34 5 -25 0 -29 -13 -14 -7 -16 -24 -8 -18Z',c);
    if(vein)line('M0 -27V29M-13 -16L0 0 13 -16M-18 -3L0 11 20 -3',vein,1.6);
  },a);
}
function canopy(x,y,w,h,base,c,light){
  local(x,y,w,()=>{
    oval(0,0,1,.77,base);
    times(34,i=>{
      const a=i*tau/34;
      oval(.8*Math.cos(a),.7*Math.sin(a),r(.16,.34),r(.17,.32),base);
    });
    times(66,i=>{
      const a=r(-.93,.93),b=r(-.74,.75)*(1-a*a*.4);
      oval(a,b,r(.063,.27),r(.08,.26),i%5?c:base);
    });
  },0,h);
  times(118,i=>{
    const a=r(-1.03,1.03),b=r(-.75,.95)*(1-.27*a*a);
    blade(x+a*w,y+b*h,r(.043,.136)*w,r(.5,5.6),i%3===0?light:c,1.51);
  });
}
function birch(x,y,s,angle,ivory){
  local(x,y,s,()=>{
    const wood=ivory?'#ffe8b1':'#622e36',shadow=ivory?'#bc7050':'#442739';
    shape('M-40 2Q-9 -54 -29 -402L-22 -848H13Q11 -326 26 -138Q31 -40 66 3Z',wood);
    shape('M-45 2Q-14 -122 -30 -356L-22 -848H-10Q-6 -365 -10 -263Q-5 -88 12 2Z',shadow);
    for(const [dx,dy,b] of [[-12,-392,-1],[-17,-305,1],[0,-548,1]]){
      local(dx,dy,b,()=>{
        shape('M0 25Q49 -122 113 -152L242 -250 114 -170 134 -271 98 -161Q36 -115 0 -60Z',wood);
        line('M109 -160l52 -10 48 -21M122 -207l-27 -38',wood,4);
      },0,1);
    }
    times(36,i=>{
      const t=r(.13,.964),side=i%2?1:-1;
      local(side>0?17-10*t:-17,-t*760,side,()=>{
        shape('M0 0L-35 -1 -22 3 -27 6 0 7Z',i%5===0?'#542d35':shadow);
        if(i%3===0)line('M-21 10h-10',wood,2);
      },r(-.14,.14),r(.4,1.46));
    });
  },angle);
}
function autumn(){
  box(0,0,W,H,fade(0,590,'#e59362','#ffe5a5','#ffd278','#db6c36'));
  sun(822,260,93,'#fff5bc','#ffeab5');
  ridge([[0,237],[317,347],[556,358],[730,437],[1130,327],[1277,356],[1600,234]],'#eda556',12);
  ridge([[0,308],[308,407],[515,437],[734,499],[934,456],[1400,377],[1600,398]],'#cc6b45',8);
  forest(x=>554+37*Math.cos(x/104),x=>r(38,106)+Math.abs(820-x)*.28,'#ab5241');
  box(0,339,W,259,fade(339,598,'#ffd19100','#f9a449'));
  shape('M0 514Q546 578 870 548T1600 507V900H0Z',fade(507,900,'#ffca4c','#e87828','#7a2d31'));
  shape('M900 546C389 565 1128 618 820 652Q497 680 422 910H1125C994 771 1300 669 962 634C608 596 823 558 900 546Z',fade(549,900,'#fff29d','#ffb550','#cb5a32'));
  for(const side of [1,-1]){
    local(side===1?0:1600,0,side===1?1:-.907,()=>{
      for(let j=0;j<16;j++){
        const x=r(12,616),y=r(573,623),h=r(208,359);
        birch(x,y,r(.34,.53),r(-.18,.22),false);
        canopy(x,y-h,r(84,150),r(93,187),'#cb5429','#e87b22','#ffcb3d');
      }
      shape('M-20 515Q217 551 669 610L103 683H-20Z','#bf4a29');
      for(let j=0;j<45;j++){
        const x=r(-6,644);tuft(x,551+x*.10,r(.36,.87),'#bb4b28','#f68d27');
      }
      for(const [x,y,h,a,light] of [[426,599,.83,.095,false],[285,679,1,-.12,true],[502,638,.8,-.115,true],[65,707,1.12,.02,false]]){
        shape('M'+(x+23)+' '+y+'l-214 139h-164L'+(x-31)+' '+y+'Z',fade(y,y+130,'#8d392e88','#82253506'));
        birch(x,y,h,a,light);
        tuft(x-16,y+6,.67,'#b84b1d','#f38623');tuft(x+19,y+4,.48,'#d65817','#ffa42c');
      }
      canopy(431,90,252,151,'#d26125','#fca524','#ffd54c');
      canopy(280,203,237,169,'#ae3127','#ec5720','#fcaf25');
      canopy(46,150,219,203,'#7b2130','#be3023','#f56b21');
      shape('M0 665Q243 638 718 779L0 706Z',fade(654,770,'#76283b63','#b745260a'));
      birch(88,823,1.73,.058,false);birch(side===1?202:333,762,1.13,side===1?-.163:.087,true);
      canopy(82,-32,417,177,'#772332','#b73128','#f05b21');
      times(69,i=>{
        const x=r(-14,640);
        maple(x,r(-25,173)-x*.041,r(.32,.95),r(0,tau),pick(['#e74420','#fc6021','#ff9d19','#ce341b']),null);
      });
    },0,side===1?1:1.045);
  }
  times(330,i=>{
    const x=r(0,W),y=r(579,890),s=(y-485)/380;
    local(x,y,s,()=>maple(0,0,r(.16,.52),r(0,tau),pick(['#ca3821','#e14b12','#ff9d18','#ffc632','#ffdc52'])),r(-.18,.18),s*.55);
  });
  // A few rays filter through the gap between the crowns.
  for(const [x,w,k] of [[680,64,.09],[753,20,.12],[553,104,.12],[490,21,.09]]){
    g.globalAlpha=k;shape('M'+x+' 155h'+w+'L'+(x-93)+' 753H'+(x-353)+'Z',fade(155,750,'#ffffaf','#fff09800'));
  }
  g.globalAlpha=1;
  for(const side of [1,-1]){
    local(side===1?0:1600,0,side,()=>{
      shape('M0 732Q370 751 675 908H0Z','#67202d');
      for(let i=0;i<66;i++){
        const x=r(0,540),y=776+x*.24+r(-12,50);
        if(i%4===0)fern(x,y,r(.7,1.23),r(-.98,1.1),'#8e2430','#dc4321');
        maple(x,y,r(.48,1.27),r(-2.4,2.3),pick(['#b52b21','#d83c1f','#f46e1b','#fcab1d']),'#94281e8f');
      }
    },0,1);
  }
}


function spookyTree(x,y,s,angle){
  const dark='#1b1534';
  local(x,y,s,()=>{
    shape('M-109 8Q-5 -29 -65 -220L-29 -362 -63 -472 -29 -619 -39 -470 10 -371 76 -468 129 -492 151 -557 143 -478 88 -445 14 -323 -16 -216Q13 -18 115 26Z',dark);
    shape('M-11 -329L-127 -418 -137 -493 -116 -429 -70 -399 -108 -534 -74 -486 -61 -415 -9 -371Z M-27 -147L-35 -252 55 -314 168 -327 233 -412 211 -352 314 -379 202 -335 180 -306 60 -291Z M-53 -457L-10 -548 50 -589 1 -542Z',dark);
    line('M80 -446L84 -495 127 -581M131 -476L205 -505 234 -552M240 -356L264 -421M-26 -602L-78 -672',dark,7);
    line('M131 -481l86 -14 44 -34M265 -413l48 -42M57 -297l51 -73 -8 -49',dark,4);
    line('M-5 -88Q-35 -176 -20 -246L-13 -289M-26 -331L-62 -389','#443050',4);
  },angle,Math.abs(s));
}
function haunted(){
  box(0,0,W,H,fade(5,648,'#23194a','#564495','#ae75bb','#ffac83','#ed884a'));
  stars(197,421,'#ffddb4');sun(1074,265,169,'#ffe7af','#ffc394');
  for(const [x,y,w] of [[1144,212,1.3],[899,372,1.35],[595,240,1],[1280,413,1.2],[388,318,1.6]]){
    local(x,y,w,()=>shape('M-209 0Q-117 -2 -98 -15Q-80 -27 -47 -20Q-25 -42 25 -19Q57 -28 99 -10L204 -4L54 0Z','#ffe0d052'));
  }
  ridge([[0,298],[529,531],[830,422],[1011,525],[1440,413],[1600,384]],'#76508f',21);
  forest(x=>611,x=>r(78,136)+Math.abs(822-x)*.21,'#563774');
  forest(x=>687,x=>r(63,178)+Math.abs(822-x)*.13,'#362756');
  box(0,467,W,254,fade(467,721,'#fbb3f100','#cc80a960'));
  shape('M-10 701Q601 437 1610 691V920H-10Z',fade(590,881,'#2c1b49','#14132e'));
  shape('M754 611C967 677 512 647 725 729Q1065 829 946 936H537C779 801 312 747 612 689Q838 648 702 613Z',fade(591,900,'#d67b57','#734063','#302041'));
  function lancet(x,y,s,lit=true){
    local(x,y,s,()=>{
      shape('M-19 30V-18L0 -48 19 -18V30Z','#0e0e23');
      shape('M-13 24V-13L0 -35 13 -13V24Z',lit?fade(-34,23,'#f5762d','#ffec82'):'#523764');
      line('M0 -36V26M-16 -6H16','#1e142e',4);
      box(-23,26,46,8,'#5d335a');
      if(lit)glow(0,-3,54,'#fc8d244f');
    });
  }
  local(750,594,1,()=>{
    const dark='#181432',shade='#31204c',rim='#824369';
    shape('M-235 0L-221 -211 110 -295 195 -118 224 0Z',shade);
    shape('M66 -91L72 -307H191L202 -10H66Z','#452755');
    shape('M43 -294Q111 -319 140 -464Q147 -356 219 -304Z',dark);
    line('M140 -485V-445M130 -477h36',dark,5);
    shape('M140 -458Q151 -331 216 -303L165 -310Z','#582f56');
    lancet(112,-238,.83);lancet(164,-240,.86);
    shape('M-168 -193L-175 -396 -48 -386 -37 -141Z','#402453');
    shape('M-208 -383Q-138 -389 -132 -556Q-111 -423 -18 -380Z',dark);
    shape('M-132 -540Q-110 -433 -18 -380L-80 -387Z','#54305d');
    line('M-132 -536V-570',dark,4);
    lancet(-143,-333,.79);lancet(-89,-334,.84);
    shape('M-269 -156L-200 -273 122 -296 239 -159 -232 -136Z',dark);
    shape('M-218 -148L-147 -242 -99 -149Z','#4a2a54');
    shape('M-226 -147L-145 -255 -89 -146 -145 -225Z',dark);
    shape('M-115 0L-95 -240 -2 -369 104 -232 128 0Z',shade);
    shape('M-4 -329L100 -221 126 0 90 0Z','#462555');
    shape('M-142 -182Q-38 -292 -2 -397Q39 -302 143 -204L105 -209 -2 -333 -97 -177Z',dark);
    line('M-6 -375Q42 -294 133 -204',rim,5);
    dot(0,-262,33,dark);dot(0,-262,24,'#ffc253');
    line('M0 -290v56M-28 -262h56',dark,6);
    for(const x of [-47,2,51])lancet(x,-175,.94,x!==-47);
    for(const x of [-174,177])lancet(x,-79,1.19);
    lancet(-152,-183,.63);
    box(-42,-121,86,123,dark,38);box(-31,-103,64,123,fade(-105,0,'#f4611e','#ffe05a'),32);
    shape('M-31 -87L-4 -61V4L-31 6Z','#552039');
    shape('M-120 -85L-48 -132 62 -132 127 -84Z',dark);
    for(const x of [-96,-70,74,101])box(x,-90,10,90,dark);
    glow(4,-15,84,'#ff7e2238');
    for(let i=0;i<4;i++)box(-93-i*8,-8+i*9,188+16*i,10,i%2?dark:'#623056');
  },-.035);
  for(const side of [1,-1]){
    local(side===1?0:1600,0,side,()=>{
      for(let i=0;i<24;i++){
        local(i*25,688-i*2.7,1,()=>{
          shape('M-6 6V-80L0 -100 6 -80V6Z','#19132b');
          box(-14,-25,30,7,'#19132b');box(-14,-57,30,7,'#19132b');
        },r(-.12,.12));
      }
      spookyTree(side<0?99:166,799,side<0?1.37:1.13,side<0?.085:-.036);spookyTree(side<0?427:349,689,.41,.07);
      shape('M0 645Q294 691 667 916H0Z','#15112b');
      times(60,i=>{const x=r(0,607);tuft(x,657+x*.4,r(.41,1.1),'#18122d','#261739')});
      for(const [x,y,k] of (side===1?[[334,792,.82],[200,824,1.14]]:[[190,751,.69],[284,806,1.18],[407,848,.57]])){
        oval(x,y+44*k,81*k,11*k,'#0f0a21');
        glow(x,y+12,104*k,'#ff894332');
        local(x,y,k,()=>{
          line('M0 -29Q-11 -58 12 -69','#1d1628',12);
          for(const j of [-2,2,-1,1,0]){
            const x=j*21;
            oval(x,-2,29,54-Math.abs(j)*4,radial(x-6,-25,72,'#f98d27','#d45615','#8f2b1b'));
          }
          shape('M-41 -21L-12 -11 -36 -4Z M39 -20L34 -4 12 -10Z M-40 6L-21 12 -20 19 -13 20 -12 14 33 9Q4 51 -40 6Z','#ffdb65');
          glow(3,0,80,'#ff9c285e');
        },(x%3-1)*.13);
        for(let j=0;j<4;j++)tuft(x-51*k+j*37*k,y+57*k,.46*k,'#170e2b','#341932');
      }
    },0,1);
  }
}


function sprig(x,y,k,a){
  local(x,y,k,()=>{
    line('M0 0Q3 -42 -5 -87','#47572c',2.7);
    times(11,i=>{
      const t=i/11;
      for(const sign of [1,-1])blade(5*t-10*t*t,-75*t,32-10*t,sign*(1-t*.41),i%3?'#447043':'#92a53e');
    });
  },a);
}
function plate(x,y,k,rx,ry,food){
  local(x,y,k,()=>{
    oval(0,21,rx+8,ry+6,'#55213167');oval(0,11,rx,ry,'#8f5c46');
    oval(0,0,rx,ry,fade(-ry,ry,'#fffcde','#e8bd8f'));
    oval(0,0,rx-7,ry-7,'#849f81');
    oval(0,0,rx-11,ry-11,'#fff1cb');
    oval(0,0,rx-25,ry-25,fade(-ry,ry,'#c78f62','#ffedd0'));
    food();
  });
}
function roll(x,y,s,a){
  local(x,y,s,()=>{
    oval(0,6,57,53,'#73352f');dot(0,1,55,radial(-21,-24,80,'#ffe28f','#fda43a','#bc4c20'));
    shape('M-36 12Q-28 -32 24 -31Q-13 -25 -36 12ZM-13 26Q-7 -10 34 -11Q13 -5 -13 26Z','#ffe597');
  },a);
}
function berry(x,y,k){
  dot(x,y,k+1.1,'#771325');dot(x,y-1,k,radial(x-k*.38,y-k*.46,k*1.36,'#ff7553','#d42d2c','#870e25'));
  oval(x-k*.31,y-k*.53,k*.26,k*.13,'#ffe5af',-.43);
}
function orange(x,y,a){
  local(x,y,1,()=>{
    dot(0,0,44,'#f89216');dot(0,0,39,'#ffe794');
    times(9,i=>local(0,0,1,()=>shape('M0 -3L-10 -32Q0 -37 10 -32Z',i%2?'#ff9e15':'#ffc029'),i*tau/9));
  },a);
}
function meal(){
  times(26,i=>{
    const a=i/26*tau;
    local(Math.sin(a)*231,-Math.cos(a)*154,1,()=>{
      const leaf=i%3?'#427442':'#719537';
      shape('M0 34Q-32 18 -35 -14Q-47 -26 -32 -33C-47 -62 -13 -66 -11 -54Q3 -83 20 -55Q49 -58 32 -28Q48 -17 17 12Z',leaf);
      line('M0 12L-2 -49M-2 -10L-24 -29M-1 -21L17 -36','#9da949',2);
    },a+r(-.29,.29));
  });
  for(const [x,y] of [[147,-139],[210,-100],[-212,98],[-256,62],[206,99],[-98,-162]])orange(x,y,x);
  const roast=radial(-65,-82,251,'#ffc25b','#e37522','#ab3517','#692329');
  oval(0,22,221,159,'#53232585');
  shape('M-210 12C-210 -108 -115 -157 36 -157C161 -157 213 -60 212 35C208 159 92 165 -49 166Q-210 160 -210 12Z',roast);
  for(const side of [-1,1]){
    local(0,0,1,()=>{
      shape('M48 102C-25 57 166 11 181 112Q130 106 117 143Q81 177 48 102Z','#8f301e');
      shape('M80 65C113 47 153 59 174 103Q128 89 106 128Q92 144 79 130Q34 90 80 65Z',fade(55,131,'#fb9c34','#c84c1d'));
      local(-111,94,1,()=>{
        oval(-15,-3,100,62,'#77301f99',-.43);
        line('M-51 26L-112 63','#fff3cf',17);dot(-113,55,13,'#ffebbc');dot(-103,72,13,'#fff2ce');
        shape('M-93 33Q-76 2 -56 -39C-25 -98 47 -86 63 -44Q97 24 28 41Q-15 43 -62 62Q-87 65 -93 33Z',radial(-12,-48,107,'#ffbd45','#ed7325','#ae3418'));
        oval(-3,-56,18,6,'#ffdf77',-.34);
      },.02);
    },0,side);
  }
  shape('M-105 -88Q-42 -153 78 -125Q-46 -126 -105 -88Z','#ffd274a3');
  times(84,i=>{
    const a=r(0,tau),s=Math.sqrt(random());
    oval(Math.cos(a)*149*s,-23+s*95*Math.sin(a),r(1,4),1.3,i%3?'#7d3b20aa':'#ffda7894',a);
  });
  for(const [x,y,a] of [[196,-74,.9],[171,143,.58],[-49,192,-1.4],[41,-174,1.76],[-244,-48,-2.84]])sprig(x,y,1,a);
  for(const [x,y] of [[18,189],[140,-136],[-158,145],[246,-18],[-217,-94]]){
    times(4,i=>berry(x+i%2*22,y+Math.floor(i/2)*19,r(10,13)));
  }
}
function feast(){
  box(0,0,W,H,fade(0,900,'#7b2530','#ab3830','#842535'));
  for(let i=0;i<34;i++){
    box(i*51,0,22,900,'#ffaf6840');box(0,i*51,W,22,'#ffaf6831');
    box(i*51-6,0,2,900,'#ffd59266');box(0,i*51-6,W,2,'#ffd59255');
  }
  box(0,81,W,748,'#44162a69');
  box(0,70,W,746,fade(70,820,'#f2c07e','#f8d797','#edb36e'));
  for(const y of [87,780]){
    box(0,y,W,4,'#b14731');box(0,y+9,W,1.5,'#b14731');
    times(118,i=>box(i*14,y+16,5,2,'#ba5336'));
  }
  for(const [x,y,a] of [[131,382,.47],[414,405,-.26],[1186,601,.37],[1431,82,-.67],[474,136,.75],[1576,543,-.63],[37,732,-.95],[1502,776,.12]]){
    maple(x,y,1.49,a,'#ce4a23','#7e251f');sprig(x+51,y-48,1.1,a+.65);
    berry(x+46,y-41,11);berry(x+29,y-63,13);
  }
  for(const [x,y,a] of [[584,81,-.3],[967,84,2.5],[735,792,-1.2],[897,790,.7]]){
    sprig(x,y,1.1,a+1.8);sprig(x,y,1.1,a-1.8);
    berry(x,y,14);berry(x+21,y-8,12);berry(x+15,y+14,9);
  }
  plate(800,467,.96,378,268,meal);
  plate(205,151,1,210,163,()=>{
    for(const [x,y,k,a] of [[-103,-43,.88,1.2],[93,-33,1,.8],[19,-81,.93,-.5],[-7,72,1,-.3],[96,57,.94,.46],[-104,47,.96,-.9],[0,-12,1.02,.45]])roll(x,y,k,a);
  });
  plate(230,620,1,182,180,()=>{
    dot(0,0,153,'#feeed0');dot(0,5,133,'#dd9249');
    times(12,i=>{const a=i*pi/6;dot(Math.cos(a)*88,Math.sin(a)*88,52,radial(Math.cos(a)*88-12,Math.sin(a)*88-20,79,'#fff3b7','#ffd879','#e4913c'))});
    dot(0,-3,94,radial(-26,-39,145,'#fff6cf','#ffda77','#e69c49'));
    local(0,-19,1,()=>{
      box(-44,-19,88,63,'#de8126',8);box(-44,-25,88,57,'#ffba19',7);
      box(-37,-22,69,4,'#fff19f',2);
    },.28);
    times(28,i=>{const a=r(0,tau),s=r(59,122);box(Math.cos(a)*s,Math.sin(a)*s,9,4,'#5e8535',1)});
  });
  plate(1176,144,.87,140,143,()=>{
    dot(0,0,111,'#851029');
    times(48,i=>{const a=i*2.4,dist=Math.sqrt(i)*13.9;berry(dist*Math.cos(a),dist*Math.sin(a),r(13,19))});
    sprig(5,-8,.8,1.2);
  });
  plate(1456,306,1,154,181,()=>{
    oval(0,0,126,152,'#3e5229');
    times(38,i=>{
      local(r(-79,79),r(-24,24),r(.62,1.1),()=>{
        line('M-12 -110Q19 -21 -5 110','#244324',20);
        line('M-12 -110Q19 -21 -5 110',pick(['#528135','#59923e','#7e9e2a']),16);
        line('M-16 -106Q10 -21 -9 108','#d6cf53',3.4);
      },r(-.34,.51));
    });
    times(32,i=>oval(r(-88,84),r(-114,113),10,4,'#f4dfa6',r(0,pi)));
  });
  plate(1378,714,1.05,192,190,()=>{
    times(44,i=>dot(Math.cos(i*tau/44)*150,Math.sin(i*tau/44)*150,16,'#ae4c1c'));
    times(44,i=>dot(Math.cos(i*tau/44)*149,Math.sin(i*tau/44)*149-6,16,'#f3a430'));
    dot(0,-5,140,'#9a3512');dot(0,-3,135,fade(-140,139,'#d15b14','#e78323'));
    times(8,i=>local(0,0,1,()=>{
      line('M0 0L-52 -125','#aa4316',2.3);dot(0,-102,22,'#ce671d');
      times(5,j=>dot(11*Math.sin(j*tau/5),-110+11*Math.cos(j*tau/5),11,'#ffedb2'));
      dot(-2,-114,13,'#fff7d9');
    },i*pi/4));
  });
}


function palm(x,y,s){
  local(x,y,s,()=>{
    shape('M-53 2Q-37 -523 257 -762Q26 -445 57 2Z',fade(-750,0,'#492f2c','#9c5741','#80402f'));
    shape('M-53 2Q-37 -523 257 -762Q-16 -456 -17 0Z','#46283394');
    for(let j=0;j<17;j++){
      const a=j/17,b=1-a;
      const left=b*b*(-53)+2*b*a*(-37)+a*a*257,top=2*a*b*(-523)-a*a*762;
      local(left,top,1-.65*a,()=>shape('M1 0Q24 16 101 -2Q40 21 0 12Z','#552e2caa'),a*.55);
    }
    local(249,-736,1,()=>{
      for(const [angle,k,color] of [[-2.26,.97,'#174f47'],[-1.34,1.19,'#0c5243'],[-.96,1.3,'#0e7556'],[-.16,.85,'#1b885a'],[.64,1.15,'#237145'],[1.22,1.24,'#0c7753'],[1.82,1.07,'#125b46'],[2.06,.9,'#0b4e3d'],[-1.97,.78,'#168a51']]){
        local(0,0,k,()=>{
          shape('M0 0Q-30 -222 296 -300Q84 -277 0 0',color);
          for(let i=0;i<27;i++){
            const t=i/27,b=1-t,bx=-30*b*t+296*t*t,by=-445*b*t-300*t*t;
            const z=42+78*Math.sin(pi*t),a=Math.atan2(622*t-30,445-290*t);
            local(bx,by,z,()=>{
              shape('M0 .06Q-.61 -.05 -.81 -.84Q-.59 -.52 .05 -.25Z',i%7===1?'#44964c':color);
              shape('M0 .06Q.59 -.14 .76 -.91Q.47 -.52 -.05 -.22Z',color);
            },a);
          }
          line('M0 0Q-15 -222 296 -300','#a5b544b5',3);
        },angle-.5);
      }
      for(const [x,y] of [[-42,7],[18,7],[-9,37]]){
        local(x,y,1,()=>{
          oval(0,0,27,39,radial(-14,-23,61,'#bd8444','#865039','#4b2a26'));
          line('M-16 -14q-7 21 6 40','#efa8609c',3);
          for(const [a,b] of [[2,-24],[9,-16],[-3,-13]])dot(a,b,2.2,'#663625');
        },x*.022);
      }
    });
  },0,Math.abs(s));
}
function beach(){
  box(0,0,W,248,fade(0,257,'#368acf','#7bcae6','#ffe8b6'));
  sun(978,114,61,'#ffffcb','#ffda5c');
  cloud(577,174,.85,'#fffdebca');cloud(830,192,.49,'#fffaffae');
  cloud(1242,118,1.21,'#fffaedf1');cloud(1480,142,.72,'#fffbefce');
  birds(733,92,1.17,'#275875');
  ridge([[0,186],[235,130],[488,230],[620,197],[785,252],[1142,249],[1260,207],[1340,225],[1521,104],[1600,131]],'#609aa1',12);
  box(0,242,W,481,fade(242,713,'#1e789d','#179ebb','#21bac1','#74e0d2','#ace5cb','#fff0bd'));
  shape('M0 169L221 160 409 251 532 263 0 271Z M1600 118L1400 213 1371 228 1211 265 1600 275Z','#197685');
  shape('M1600 184Q1468 250 1365 247L1312 266H1600Z','#12616c');
  lakeGlints(424,248,617,977,'#fff6cd85','#cdf7e756');
  for(let i=0;i<13;i++)star(978+r(-101,101),r(259,421),r(4,10),'#fffbccdd');
  box(0,599,W,301,fade(599,876,'#efc28500','#e6ac64','#ffd888','#ffeaaf'));
  shape('M0 711Q376 726 755 746T1600 702V915H0Z',fade(711,903,'#ffdc94','#ffe9b0'));
  times(730,i=>oval(r(0,1600),r(723,900),r(.65,3.1),r(.37,1.31),pick(['#d486485e','#fff5bf','#fff9c8'])));
  local(1214,858,.86,()=>{
    oval(0,3,35,7,'#c683496b');
    times(8,i=>local(0,0,1,()=>{
      oval(0,-21,8,23,'#eb9767');oval(1,-21,6,21,i%2?'#fff5d9':'#ffc898');
    },-.91+i*.25));
    box(-10,-4,18,7,'#ffb086',2);
  },.32);
  for(const [x,y,k] of [[1038,776,.79],[531,821,1.17]]){
    local(x,y,k,()=>{
      oval(2,4,31,11,'#b8703155');
      for(let i=0;i<5;i++)local(0,0,1,()=>{
        shape('M-9 0Q-7 -11 1 -31Q5 -27 10 0Z','#ed7341');
        line('M0 -11v-11','#ffae52',2.6);dot(-1,-25,1.6,'#ffddb3');
      },i*tau/5);
    },-.26);
  }
}
function beachForeground(){
  // Small lateen sailboat above the breakers.
  local(792,375,.81,()=>{
    oval(0,7,85,4,'#205a76a1');line('M0 -8V-174','#254c62',4);
    shape('M-5 -165L-5 -27 -93 -27Q-77 -90 -5 -165Z','#ffffe5');
    shape('M7 -145Q75 -63 69 -27H7Z','#f96946');
    shape('M-83 -18H89L64 -1H-53Z','#174364');shape('M1 -174L36 -167 1 -161Z','#de4926');
    shape('M-72 -17H89L82 -13H-66Z','#fff3b9');
  });
  shape('M0 813L528 858 303 868 593 897H0Z','#93544044');
  palm(-67,877,1.075);palm(1665,933,-.68);
  for(const sign of [1,-1])local(sign===1?0:1600,918,sign,()=>{
    for(let i=0;i<44;i++){
      const a=r(0,329);
      blade(a,-13,(395-a)*r(.35,.77),r(-.73,1.26),pick(['#0c7660','#368a48','#6da043','#165d4e']));
    }
  },0,1);
}


function gift(x,y,w,h,c,ribbon){
  local(x,y,1,()=>{
    oval(0,6,w*.63,8,'#3b132b66');
    box(-w/2,-h,w,h,c,3);
    box(0,-h,w*.5,h,'#48162730');box(-w/2,-h*.8,w,7,'#401c284d');
    box(-w*.54,-h,w*1.08,h*.2,c,3);box(-w*.095,-h,w*.19,h,ribbon);
    local(0,-h,w/100,()=>{
      line('M0 0C-11 -19 -31 -24 -28 -12Q-26 -4 0 0C10 -22 34 -24 29 -13Q25 -3 0 0',ribbon,6);
    });
  });
}
function stocking(x,y,k,c){
  local(x,y,k,()=>{
    line('M-11 -6Q-5 -44 4 0','#ffd695',4);
    shape('M-34 3L24 4 26 103Q29 127 -9 138L-56 148Q-100 146 -85 105L-36 83Z',c);
    shape('M-54 92L-44 145Q-91 158 -88 116Q-87 99 -54 92ZM26 87V113Q15 133 -12 137Q-19 90 26 87','#ffe5ab');
    box(-41,-6,74,31,'#ffefd0',8);
    local(-4,55,1,()=>times(6,i=>local(0,0,1,()=>{
      line('M0 0V-19M-5 -15L0 -9 5 -15','#fff5d1',2.4);
    },i*pi/3)));
  },.13);
}
function hearth(){
  box(0,0,W,H,fade(0,674,'#133842','#225151','#132e39'));
  times(28,i=>box(i*63,0,3,641,'#0c273244'));
  glow(745,253,872,'#ffa9444d');
  box(0,597,W,27,'#6e3b30');
  box(0,620,W,292,fade(620,900,'#873f29','#bd6340','#703531'));
  times(7,i=>box(0,630+33*i+i*i*2,1600,3,'#60252582'));
  times(20,i=>line('M'+(125+i*88)+' 615l'+(-510+i*67)+' 300','#451f2483',2.3));
  oval(730,791,678,125,'#471d2a');oval(728,786,667,122,'#9f2630');
  oval(728,786,612,103,'#ed994a');oval(728,786,591,97,'#b72b2f');oval(728,786,547,86,'#862430');
  box(50,98,292,375,'#071f2a',5);box(56,105,280,360,'#743931');
  box(64,114,263,344,'#c36e39');box(81,135,226,302,fade(135,437,'#142655','#426ca1','#abc7db'));
  clip('M81 135H307V437H81Z',()=>{
    sun(227,203,32,'#fff4cf','#fbd6a5');
    for(const [x,y,h] of [[117,430,190],[81,411,181],[182,431,139],[286,433,218],[233,443,106]])fir(x,y,h,'#163458','#32547a','#d8edff',.51);
    shape('M73 415Q132 400 211 427L320 403V448H76Z','#e0eefb');
  });
  box(192,135,13,302,'#593034');box(81,275,226,16,'#593034');
  for(const side of [1,-1])local(side===1?78:310,77,side,()=>{
    shape('M-62 0H58Q52 190 -15 246Q19 358 11 471H-62Z',fade(0,404,'#af2829','#641c25','#aa2930'));
    shape('M13 6H36Q31 161 -21 234Q13 89 13 6M-16 254Q8 349 -9 462H-33Z','#d24436');
    box(-64,238,62,17,'#e29942',4);
  },0,1);
  box(0,69,382,13,'#56332e',5);dot(381,75,13,'#d48d45');
  box(37,438,321,23,'#9c5032',3);box(37,438,321,6,'#e79648');
  // Brick chimney and a recessed iron firebox.
  box(445,0,492,654,'#492333');
  clip('M445 0H937V639H445Z',()=>{
    times(18,i=>times(8,j=>{
      box(399-i%2*50+j*101,i*37-11,96,32,pick(['#a45337','#784035','#8d4130','#954830']),3);
    }));
  });
  box(413,332,556,313,'#59242a');
  box(439,348,504,293,'#9a4531');
  box(501,397,376,243,'#e39250',45);
  box(510,410,358,267,'#542731',44);
  box(538,435,302,264,fade(435,646,'#231523','#713026'),30);
  box(366,636,636,57,'#452232',4);box(360,633,648,28,'#a94c2e',5);box(360,631,648,11,'#f09244',4);
  wood(672,574,1.09,-.12,true);
  local(690,604,-1,()=>wood(0,0,1.23,-.04,true),0,1);
  for(const x of [569,797]){
    box(x-7,589,14,44,'#321f2b',3);dot(x,588,9,'#562f29');
    oval(x-3,584,5,2,'#f3a548');
  }
  for(const x of [443,881]){
    box(x,327,60,303,'#713431');box(x+6,341,36,277,'#ac5330');
    box(x-4,597,68,36,'#d87b3e',3);
  }
  box(378,275,616,62,'#5c292d',4);box(365,262,640,36,'#aa4c2e',6);box(365,262,640,9,'#e48643');
  for(const [x,y] of [[428,206],[478,176],[868,181],[916,209]]){
    box(x-13,y,26,262-y,'#ffc373',3);
    glow(x,y-18,91,'#ffab4673');oval(x,y-16,7,15,'#ffed99',.1);
  }
  times(30,i=>{
    const a=tau*i/30,x=684+89*Math.cos(a),y=128+83*Math.sin(a);
    dot(x,y,24,'#0b3932');
    for(let k=0;k<4;k++)blade(x,y,r(31,53),a+2.43-k*.46,k%2?'#266449':'#338251');
    if(i%3===0){berry(x,y,10);berry(x+14,y-8,8)}
  });
  line('M684 204C641 152 567 220 684 204C763 149 786 241 684 204L703 252M684 204L651 242','#db3823',18);
  stocking(495,323,.83,'#c72b29');stocking(923,320,.81,'#197052');
  times(62,i=>{
    const x=362+i*10,y=299+Math.sin(i*pi/20)*11;
    blade(x,y,47,i%2?1.14:2.24,i%3?'#194934':'#326846',1.27);
    if(i%5===0){berry(x,y,8);dot(x+13,y+4,7,'#fcaa32')}
  });
  glow(1253,436,463,'#f1964447');
  oval(1243,713,302,40,'#321e2e8f');decorated(1240,720,608,false);
  gift(1096,750,141,101,'#d83824','#ffbd3b');
  gift(1382,741,134,151,'#ebac43','#ad2530');
  gift(1250,783,138,87,'#457769','#ffe2a1');
  gift(1451,809,156,111,'#ae2232','#f78532');
  gift(397,798,115,98,'#e6a62f','#9f232e');
  gift(267,759,158,145,'#237054','#f2b951');
  gift(112,807,140,108,'#df3923','#ffe0af');
}

const illustrations={
  'winter/outdoor-forest':()=>winter('night'),
  'winter/outdoor-forest-day':()=>winter('day'),
  'winter/outdoor-tree-layer':()=>decorated(800,814,708,true),
  'winter/frosted-ice':()=>glass(0),'winter/frosted-rose':()=>glass(1),'winter/frosted-lilac':()=>glass(2),
  'scenes/frosted-window':()=>snowyForest(),
  'scenes/fireflies':()=>fireflies(),'scenes/campfire':()=>camp(),
  'scenes/beach':()=>beach(),'scenes/beach-foreground':()=>beachForeground(),
  'scenes/christmas-tree':()=>hearth(),
  'haunted-house':()=>haunted(),'autumn-forest':()=>autumn(),'feast':()=>feast()
};
async function write(id){
  seed=146829;
  const canvas=createCanvas(W*scale,H*scale);
  g=canvas.getContext('2d');g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
  illustrations[id]();
  const pixels=g.getImageData(0,0,canvas.width,canvas.height).data;
  // A little paper tooth keeps broad color fields smooth at projector size.
  for(let i=0;i<pixels.length;i+=4){
    const noise=(random()+random()-1)*4.15;
    for(let k=0;k<3;k++)pixels[i+k]+=noise;
  }
  const dest=path.join(root,id+'.webp');
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  await sharp(pixels,{raw:{width:canvas.width,height:canvas.height,channels:4}})
    .webp({quality:88,smartSubsample:true,alphaQuality:96,effort:5}).toFile(dest);
}
(async()=>{
  for(const id of (process.argv.length>3?process.argv.slice(3):Object.keys(illustrations)))await write(id);
})().catch(e=>{console.error(e);process.exitCode=1});
