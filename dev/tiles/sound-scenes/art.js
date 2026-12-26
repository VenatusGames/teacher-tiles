(() => {
  'use strict';
  if(window.TeacherTilesSoundArt)return;
  const all=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const box=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const path=(d,c,stroke='none',sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const line=(d,c,w)=>path(d,'none',c,w);
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
  const group=(x,y,body,scale=1,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${body}</g>`;
  const motion=(kind,body,delay=0)=>`<g class="qs-${kind}" style="animation-delay:${delay}s">${body}</g>`;
  const piece=(n,body)=>`<g data-step="${n}">${body}</g>`;
  const star=(x,y,r,c='#fff6bf')=>group(x,y,path('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',c),r/12);
  const eyes=(x,y,gap,r=5)=>[x-gap,x+gap].map(a=>circle(a,y,r,'#292439')+circle(a-r*.28,y-r*.35,r*.3,'white')).join('');
  const face=eyes(0,0,21)+oval(-31,9,7,4,'#f7818299')+oval(31,9,7,4,'#f7818299')+line('M-6 7Q0 14 6 7','#553442',3);
  const cloud=(x,y,k)=>group(x,y,box(-48,0,96,19,10,'#fffef5')+circle(-14,0,19,'#fffef5')+circle(11,0,12,'#fffef5'),k);
  const pine=(x,y,k,c='#227467')=>group(x,y,box(-3,-32,6,34,3,'#795048')+path('M0-81L-20-47H-12L-26-26H-17L-30-8H30L17-26H26L12-47H20Z',c),k);
  const flower=(x,y,k,c)=>group(x,y,line('M0 5v18','#468f64',3)+all(6,i=>group(0,0,oval(0,-7,4.5,6,c),1,i*60))+circle(0,0,5,'#ffaf36'),k);
  const shadow=(x,y,r)=>oval(x,y,r,r*.14,'#25344730');
  const sky=()=>box(0,0,520,310,0,'url(#sky)')+circle(430,65,43,'#fff8c659')+circle(430,65,31,'#ffed9a')+
    motion('drift',cloud(57,60,.85)+cloud(353,95,.65)+cloud(228,36,.48));
  const meadow=()=>sky()+path('M0 174Q94 110 242 180T520 149V310H0Z','#8acaa1')+
    path('M0 196Q176 229 349 166T520 180V310H0Z','#61b28c')+
    all(10,i=>pine(i*60-12,218, .5+(i*31%72)/100,i%2?'#398d78':'#438576'))+
    path('M0 213Q91 186 260 209T520 188V310H0Z','#afe281')+
    path('M0 236Q159 213 312 245T520 221V310H0Z','#89ce71')+
    all(37,i=>oval(i*83%516,225+i*27%85,2+i%6,1.8,i%3?'#72b563':'#e2f696'));
  const wood='#8f5342',gold='#ffc245',cream='#fff5dd';
  function egg(seed){
    const colors=['#85dfce','#ffc886','#c9adff','#7ccafa','#f68ab0','#b9df7a'];
    const kind=seed%6,c=colors[kind],ear=kind%3;
    const ears=[-1,1].map(k=>group(k*31,-39,
      ear===0?circle(0,0,19,c)+circle(0,0,11,'#f7adae'):
      ear===1?oval(0,-9,15,32,c)+oval(0,-8,7,23,'#ffb1aa'):
      path('M-18 9L0-27Q3-31 7-25L20 15Z',c)+path('M-8 6L3-15 10 6Z','#ffaeb0'),1,k*18)).join('');
    const zig='L303 150 281 174 260 149 237 174 217 150 187 170';
    return meadow()+shadow(260,263,135)+
      all(7,i=>flower(29+i*78,246+i*29%46,.6+i%3*.22,i%2?'white':'#ffe675'))+
      oval(260,238,126,34,'#9d633e')+oval(260,232,122,27,'#72422e')+
      `<g class="qs-baby">${group(260,145,ears+oval(0,37,45,50,c)+oval(0,46,29,30,cream)+oval(0,-3,55,51,c)+group(0,-3,face,1.19))}</g>`+
      path('M187 170Q184 251 260 251Q336 251 333 170'+zig,'url(#shell)','#b299ce',2)+
      all(5,i=>circle(211+i*24,194+20*(i%2),6+i%2*3,'#b4a5ec'))+
      `<g class="qs-cap">${path('M187 171C187 112 227 49 260 49S333 110 333 171'+zig,'url(#shell)','#b299ce',2)+
      circle(267,85,13,'#ccc0fa')+circle(300,123,16,'#b3a5ef')+circle(238,129,9,'#af9fea')+
      line('M214 121q8-28 27-43','#fff',8)+piece(.2,line('M266 53l-10 24 15 13-18 16','#8d73b0',4))+
      piece(.44,line('M253 106l8 14-14 13 13 16','#8d73b0',4))+
      piece(.68,line('M253 106l-19 4-8-10-21 1M261 120l17 2 13-13 21-5','#8d73b0',3))}</g>`+
      oval(260,246,116,17,'#c48346')+all(19,i=>group(154+i*12,238+Math.sin(i*.18)*13,box(-18,0,36,6,3,['#f7c05e','#e8a349','#ae6434'][i%3]),1,(i*47%65)-32))+
      piece(1,group(226,175,oval(0,0,12,10,c))+oval(295,175,12,10,c)+all(12,i=>star(146+i*43%232,46+i*47%118,6+i%8)));
  }
  function bee(x,y,k){
    return group(x,y,motion('fly',oval(-6,-10,6,9,'#fff')+oval(5,-10,6,8,'#eeffff')+
      oval(0,0,16,11,gold)+line('M-7-9v18M2-10v20','#674439',5)+circle(10,-2,2,'#403342'),-k),k);
  }
  function hive(){
    let n=0,cells='';
    for(let row=-2;row<=2;row++){
      const count=5-Math.abs(row);
      for(let j=0;j<count;j++){
        const shape='M0-28 24-14 24 14 0 28-24 14-24-14Z';
        cells+=group(260+(j-(count-1)/2)*47,150+row*41,
          path(shape,'#ab592c','#ffe797',5)+path('M-20-10 0-22 20-10V-6L0-16-20-6Z','#793b29')+
          piece(++n/19,path(shape,'url(#honey)','#ffe797',5)+line('M-14-8L-2-15','#ffffbe',4)+circle(10,10,3,'#ffe998')));
      }
    }
    return meadow()+shadow(260,275,134)+cells+all(9,i=>flower(4+i*63,271+(i%2)*15,1.15,i%3?'white':'#ff9b87'))+
      bee(92,105,1.38)+bee(434,192,1.13)+bee(370,49,.85)+piece(.7,bee(153,215,.87));
  }
  function train(){
    const carriage=(x,c)=>group(x,0,box(0,-46,86,43,6,c)+box(-4,-50,94,9,3,'#29435c')+
      all(3,j=>box(7+j*26,-37,19,21,4,'#ffedae'))+box(-8,-5,103,6,2,'#273849'));
    const wheel=x=>group(x,5,motion('roll',circle(0,0,13,'#243347')+circle(0,0,9,'#cd594b')+line('M0-8V8M-8 0H8','#ffbb78',2)+circle(0,0,4,cream)));
    return sky()+path('M0 172 73 84 133 157 244 47 355 152 400 87 520 173V240H0Z','#76aac5')+
      path('M194 96 244 47 291 92 261 80 243 97 227 83Z','#effcff')+
      path('M0 145Q80 180 255 157T520 153V310H0Z','#61af90')+
      `<g class="qs-woods">${all(18,i=>pine(i*66,202,.5+(i*7%11)/16))}</g>`+
      box(0,200,520,110,0,'#9bda80')+box(0,245,520,34,0,'#a89278')+
      `<g class="qs-ties">${all(30,i=>box(i*24,245,13,28,2,'#715250'))}</g>`+
      box(0,244,520,7,2,'#48515c')+box(0,260,520,6,2,'#48515c')+
      `<g class="qs-station">${box(393,135,106,106,4,'#ffe4b0')+path('M377 141 446 98 515 141Z','#ac5151')+box(428,185,36,56,2,wood)+circle(446,152,17,cream)+line('M446 142v10l8 4',wood,3)}</g>`+
      `<g class="qs-train">${group(0,225,carriage(8,'#339eab')+carriage(103,'#e79e37')+
        box(198,-59,58,59,6,'#ed6552')+box(191,-65,72,10,4,'#283d51')+box(209,-49,34,27,5,'#ffe39d')+
        box(253,-35,62,35,9,'#d94342')+box(276,-52,17,21,2,'#32475a')+box(270,-59,29,9,3,'#32475a')+
        box(304,-36,9,36,4,gold)+circle(316,-22,8,'#fff3b4')+path('M310-5 335 11H301Z','#e35042')+
        box(191,-6,128,8,2,'#253449')+[25,77,120,173,216,252,290].map(wheel).join('')+
        all(4,i=>motion('puff',circle(286,-72,9+i*2,'#ffffffba'),-i*.52)))}</g>`+
      all(16,i=>flower(i*35,285+i*11%16,.5,i%2?cream:gold));
  }
  function construction(){
    const floor=i=>group(170,235-i*32,box(0,0,178,32,2,i%2?'#e1a26f':'#efb97f')+
      all(5,j=>box(9+34*j,4,23,23,2,'#fff0ce')+box(11+34*j,6,19,18,2,'#4c7793')+
      path(`M${11+j*34} 6h17l-17 16Z`,'#7ebbd3'))+box(-4,-2,186,5,1,'#a05142'));
    return sky()+all(11,i=>box(i*53,142+(i*67%75),46,180,3,'#8bbbc8'))+box(0,260,520,50,0,'#bac6c9')+
      box(0,282,520,28,0,'#596878')+all(12,i=>box(i*48,295,25,3,1,cream))+
      box(88,45,28,216,0,'#ffbd40')+all(7,i=>line(`M90 ${49+i*30}l24 27h-24`,'#c58237',4))+
      box(67,250,82,18,3,'#555f75')+line('M25 49 102 12 326 49','#805947',3)+box(18,41,378,15,2,'#ffbb32')+
      all(15,i=>line(`M${18+25*i} 54l12-11 12 11`,'#bd782d',2))+box(30,55,43,22,2,'#616775')+
      box(108,55,42,39,4,'#f69a33')+box(113,58,32,22,3,'#344f66')+floor(0)+
      all(5,i=>piece((i+1)/6,floor(i+1)))+
      piece(1,box(159,64,201,14,2,'#784b48')+box(178,58,164,7,1,'#e57751'))+
      `<g clip-path="url(#hoist)"><g class="qs-load">${line('M265 -260V-24l-39 24M265-24l39 24','#344259',2)+box(216,0,98,10,2,'#cf6141')+box(222,-10,85,10,2,'#fb935f')}</g></g>`+
      box(252,41,26,19,4,'#ef852d')+pine(442,270,1.24)+pine(488,275,.75)+
      all(2,i=>group(135+i*249,277,path('M-10 0 0-29 10 0Z','#ff7046')+box(-13,-3,26,5,2,'#d9532b')+box(-6,-14,12,5,1,'white')));
  }
  function coop(){
    const chick=(x,y,i)=>group(x,y,shadow(0,23,22)+motion('hop',
      line('M-7 12v10h4M6 12v10h4','#b96624',3)+circle(0,1,20,i===5?'#ffaf72':'#ffdb62')+
      line('M-2-18q-7-9 1-5l4-3','#f1ad36',4)+eyes(0,-3,8,2.6)+path('M-5 1H5L0 6Z','#ef7935')+
      oval(-15,8,7,5,'#f8b343'),-.38*i));
    return meadow()+all(17,i=>box(i*33-14,161+i%3*6,21,58,4,cream))+box(0,178,520,11,0,'#f2ddb8')+
      box(47,73,201,146,4,'#bb5343')+all(9,i=>box(52+i*22,86,17,130,1,'#d66a4b'))+
      path('M29 88 147 22 267 88Z','#be5140')+line('M26 88 147 20 269 88',cream,13)+
      box(102,107,91,112,5,'#fff0c2')+box(110,114,75,105,3,'#60373b')+
      circle(147,67,19,cream)+circle(147,67,13,'#74b8c8')+line('M147 54v26M134 67h26',cream,4)+
      path('M107 216H188L226 275H90Z','#a76d44')+all(4,i=>box(106-i*4,218+i*14,82+i*13,6,2,'#db9c55'))+
      group(398,145,shadow(0,81,65)+line('M-9 53v26h-10M12 54v26h10','#cf7330',7)+
        path('M32 13Q90-63 74 5Q96-10 83 22L52 49Z','#734747')+oval(5,29,60,40,cream)+
        oval(22,25,30,23,'#ebd1a4')+circle(-33,-5,35,cream)+circle(-37,-37,12,'#e44444')+circle(-22,-34,9,'#d43943')+
        circle(-44,-10,5,wood)+path('M-66-9-88 0-65 6Z',gold)+oval(-61,12,7,10,'#d54442'))+
      [[279,246],[333,222],[369,266],[427,243],[477,270],[228,216]].map(([x,y],i)=>group(x,y,
        `<g data-until="${(i+1)/6}">${shadow(0,20,15)+oval(0,0,15,20,'#ffedd3')+oval(-5,-6,4,8,'#fff')}</g>`)+
        piece((i+1)/6,chick(x,y,i))).join('');
  }
  const popcorn=path('M-13 6Q-21 1-15-7Q-13-10-8-9C-7-20 8-20 9-9Q21-8 16 3Q19 14 8 13Q0 21-6 13Q-16 15-13 6Z','#fff5d4','#efb853',2)+
    path('M-8 0Q-2-2-3-8Q3-3 8-3L4 2Q8 8 1 7Q-6 10-5 4Z','#ffc14d')+circle(1,2,3,'#d98d36');
  function bouncing(pop){
    const colors=['#f55c71','#6a88ff','#ffb13c','#38c9a5','#aa70e6','#28bbee'];
    return box(0,0,520,310,0,pop?'#ffefd1':'#e7f1ff')+
      (pop?all(11,i=>box(8+i*50,0,24,310,0,'#ffe2b8')):all(50,i=>circle(i*89%520,i*71%310,2,'#c6d9f3')))+
      box(0,286,520,24,0,pop?'#e58349':'#a4bce5')+
      all(18,i=>`<g class="qs-ball">${pop?'<g class="qs-kernel">'+oval(0,0,9,12,'#f5ad27')+oval(-3,-4,3,5,'#ffeb95')+'</g><g class="qs-popped">'+popcorn+'</g>':circle(0,1,21,colors[i%6])+path('M-19 6Q0 20 19 5A20 20 0 0 1-19 6','#36255522')+oval(-8,-9,6,4,'#ffffff9c')}</g>`)+
      (pop?box(0,274,520,36,0,'#d84347')+all(16,i=>path(`M${32*i} 274h14l7 36h-14Z`,cream))+box(0,270,520,6,2,'#992f41'):'');
  }
  function volcano(){
    return box(0,0,520,310,0,'url(#dusk)')+circle(420,85,47,'#ffdf94')+cloud(52,68,.7)+cloud(360,116,.7)+
      path('M0 186 89 105 202 227 367 155 436 203 520 129V310H0Z','#ac7f87')+
      path('M0 266Q140 213 196 104H321Q392 223 520 261V310H0Z','#584c64')+
      path('M0 266Q147 208 196 104L229 108 168 210 180 187 105 281Z','#896779')+
      path('M321 105 520 268 420 265 306 142Z','#403f58')+
      path('M198 104 116 226 184 154 175 181 228 122Z','#bd7770')+
      path('M258 98 234 176 171 248 264 239 306 185 279 154 278 98Z','#393245')+
      `<g clip-path="url(#vent)"><g class="qs-lava">${box(146,95,180,240,8,'url(#lava)')+
        all(11,i=>circle(185+i*23%119,107+i*31%133,3+i%8,gold))}</g></g>`+
      oval(258,105,64,13,'#302d42')+oval(258,107,52,7,'#fb6035')+
      `<g class="qs-smoke">${all(5,i=>motion('puff',circle(260,88,12+i*2,'#67566bb0'),-i*.42))}</g>`+
      path('M0 245Q124 282 224 245T520 256V310H0Z','#224b54')+
      all(10,i=>pine(i*59,294+i%3*6,.5+(i%4)*.18,'#163f47'))+
      `<g class="qs-disaster">${path('M208 107Q148 52 110 86Q133 15 229 74Q200 30 219 9L255 52Q317-35 350 34Q314 27 296 67Q386 2 421 84Q349 58 309 109L349 172 291 121 275 201 245 119 183 174Z','url(#lava)')+
        path('M233 104Q210 51 256 89L282 49 272 98 300 83 268 145Z','#ffe66a')+
        all(23,i=>motion('ember',circle(74+i*47%380,40+i*23%78,3+i%4,'#ff7538'),-i*.082))}</g>`;
  }
  function balloon(){
    return sky()+cloud(113,185,1.4)+cloud(465,215,1.22)+cloud(17,274,1.6)+
      path('M0 302Q95 240 176 288Q269 221 365 275Q479 225 520 272V310H0Z','#f7fcff')+
      line('M260 226q-19 16 0 33t-5 39','#64599b',2.5)+
      `<g class="qs-intact"><g transform="translate(260 229)"><g class="qs-inflate">${
        path('M0 0C-42 0-110-85-110-131A110 104 0 1 1 110-131C110-85 43 0 0 0','url(#ruby)')+
        path('M0-4-12 12Q0 18 12 12Z','#ed4565')+group(0,-114,face,1.56)+
        line('M-78-149Q-71-182-43-193','#ffffffa6',13)+circle(-81,-125,6,'#ffe9ef')}</g></g></g>`+
      `<g class="qs-disaster">${group(260,127,all(16,i=>group(0,0,box(-5,-103,10,22,5,['#ec5379','#ffc244','#fff'][i%3]),1,i*22.5))+
        path('M-52-18-19-20 5-60 20-18 62-29 33 7 58 40 8 31-21 68-29 26-74 25-42 5Z','#fff9d4'))}</g>`;
  }
  function tower(seed){
    const colors=['#fa8169','#ffbe50','#659cef','#55c69f','#9d83ed'];
    return sky()+cloud(465,182,1)+cloud(45,136,1.3)+
      path('M0 253Q119 186 252 258Q419 179 520 237V310H0Z','#87c4a9')+
      box(0,269,520,41,0,'#5b9c84')+shadow(260,282,142)+box(162,267,196,14,6,'#354460')+
      all(11,i=>piece(i<2?0:(i-1)/9,`<g class="qs-block">${group((seed*(i+1)%17-8)*.95,0,
      box(-61,-20,122,21,5,colors[(i+seed)%5])+line('M-55-17H55','#fff5',3)+
      line('M-53-3H53','#0001',3)+box(-22,-20,3,20,1,'#45356840')+box(19,-20,3,20,1,'#45356840'))}</g>`));
  }
  function stars(){
    const constellations=[
      [[44,70],[84,49],[120,68],[170,70],[192,118],[126,137],[99,101],[170,70]],
      [[291,96],[323,48],[372,90],[403,27],[473,62]],
      [[199,173],[242,185],[286,169],[256,213],[237,219],[220,224],[199,173]],
      [[220,224],[202,264],[280,254],[256,213]]
    ];
    return box(0,0,520,310,0,'url(#night)')+
      all(106,i=>circle(i*113%518,(i*i*31+47*i+11)%271,.6+(i%4)*.34,'#c0d9fa88'))+
      path('M0 235 58 210 154 272 193 242 254 299 321 244 381 260 440 193 520 232V310H0Z','#2e4075')+
      all(17,i=>pine(i*33,320,.4+Math.abs(8-i)*.108,'#121e41'))+
      constellations.map((points,k)=>points.map(([x,y],i)=>{
        const [a,b]=points[i-1]||[x,y];
        const t=[0,7,11,17][k]+i;
        return piece(t/20,line(`M${a} ${b}L${x} ${y}`,'#b3dcff',1.8)+circle(x,y,15,'#c4e3ff27')+
          motion('twinkle',star(x,y,10,'white')+circle(x,y,3,'white'),-i*.37));
      }).join('')).join('');
  }

  const scenes={mysteryegg:egg,beehive:hive,allaboard:train,constructionsite:construction,chickencoop:coop,
    bouncingballs:(_,pop)=>bouncing(pop),volcano,balloon,wobblytower:tower,constellations:stars};
  let serial=0;
  function create(tile,type,seed){
    const svg=tile.querySelector('.qs-art'),pop=tile.dataset.tileSkin==='bouncingballs-popcorn';
    const prefix='qs'+(++serial)+'-';
    const gradients={sky:['#84d4ff','#e4f8ff'],shell:['#fffdf7','#ded6fb'],honey:['#fff064','#ff910a'],
      dusk:['#fb9992','#ffdb85'],lava:['#ffdf47','#ff421f'],ruby:['#ff96a6','#ec335f'],night:['#0f183c','#48539a']};
    const defs=Object.entries(gradients).map(([name,[a,b]])=>`<linearGradient id="${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
    svg.innerHTML=(`<defs>${defs}<clipPath id="frame"><rect width="520" height="310" rx="16"/></clipPath><clipPath id="hoist"><rect y="55" width="520" height="255"/></clipPath><clipPath id="vent"><path d="M258 98 234 176 171 248 264 239 306 185 279 154 278 98Z"/></clipPath></defs><g clip-path="url(#frame)">`+scenes[type](seed,pop)+'</g>')
      .replaceAll('url(#','url(#'+prefix).replaceAll(' id="',' id="'+prefix);
    const find=cls=>svg.querySelector('.qs-'+cls);
    const [baby,cap,car,trees,sleepers,station,load,lava,inflated]=['baby','cap','train','woods','ties','station','load','lava','inflate'].map(find);
    const steps=[...svg.querySelectorAll('[data-step],[data-until]')];
    const blocks=[...svg.querySelectorAll('.qs-block')];
    const balls=[...svg.querySelectorAll('.qs-ball')].map((node,i)=>({
      node,x:30+57*(i%9)+(i>8?12:0),y:pop?250-i%2*15:265-44*Math.floor(i/9),v:0,delay:(i*17%23)*.05,
      floor:pop?256-i%2*14:265-44*Math.floor(i/9),i
    }));
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const move=(el,x,y,a=0)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${a})`);
    let prior=-1;
    return function draw(p,risk,level,dt,time,failed){
      const progress=clamp(p);
      svg.classList.toggle('qs-failed',failed);
      if(prior!==progress){
        for(const node of steps)node.classList.toggle('qs-visible',node.hasAttribute('data-step')?progress>=+node.dataset.step:progress<+node.dataset.until);
        if(cap){
          move(cap,0,progress===1?-210:0,0);
          baby.style.opacity=progress===1?'1':'0';
          move(baby,0,progress===1?0:30);
        }
        if(car){
          move(car,-190+progress*275,0);
          move(trees,-530*progress,0);move(sleepers,-144*progress,0);move(station,520*(1-progress),0);
        }
        if(load){
          const y=193-Math.floor(progress*6)*32-(1-progress*6%1)*65;
          move(load,0,Math.max(76,y));
          load.style.opacity=progress>=5/6?'0':'1';
        }
        prior=progress;
      }
      if(lava)move(lava,0,135*(1-risk));
      if(inflated)inflated.setAttribute('transform',`scale(${.5+.47*risk})`);
      const wobble=reduced.matches?0:Math.sin(time*(2.2+progress));
      blocks.forEach((el,i)=>{
        const offset=wobble*(1+risk*6)*i*.73;
        if(failed)move(el,65+i*39,275-((i*17)%5)*9,i*54);
        else move(el,260+offset,266-22*i,offset*.12);
      });
      for(const b of balls){
        if(reduced.matches){
          b.y=b.floor-level*(78+b.i*4);
        }else if(dt>0){
          b.delay-=dt;
          if(b.delay<=0&&b.y>=b.floor&&level>.025){
            b.v=-Math.sqrt(2*660*(pop?213:170)*level)*(.72+Math.random()*.28);
            b.delay=pop?.35+Math.random()*.8:.17*Math.random();
          }
          b.v+=660*dt;b.y+=b.v*dt;
          if(b.y>=b.floor){b.y=b.floor;b.v=0}
        }
        const h=b.floor-b.y;
        if(pop)b.node.classList.toggle('qs-hot',h>8);
        move(b.node,b.x+Math.sin(b.i*2.4)*h*.11,b.y,h*(b.i%2?1:-1));
      }
    };
  }
  window.TeacherTilesSoundArt={create};
})();
