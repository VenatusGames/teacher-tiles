(() => {
  'use strict';
  if(window.TeacherTilesSoundArt)return;
  const all=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  // Match the saved board after a reload. Starting a new run draws a new seed.
  function randomSource(seed){
    let state=seed>>>0;
    return ()=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return state/4294967296;
    };
  }
  function shuffle(items,random){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const box=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const path=(d,c,stroke='none',sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const line=(d,c,w)=>path(d,'none',c,w);
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
  const group=(x,y,body,scale=1,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${body}</g>`;
  const motion=(kind,body,delay=0)=>`<g class="qs-${kind}" style="animation-delay:${delay}s">${body}</g>`;
  const piece=(n,body)=>`<g data-step="${n}">${body}</g>`;
  const star=(x,y,r,c='#fff6bf')=>group(x,y,path('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',c),r/12);

  const named=(name,body)=>`<g class="qs-${name}">${body}</g>`;
  const gradient=(name,colors,radial=false)=>{
    const stops=colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('');
    return radial?`<radialGradient id="${name}" cx=".32" cy=".24" r=".8">${stops}</radialGradient>`:
      `<linearGradient id="${name}" x2="0" y2="1">${stops}</linearGradient>`;
  };
  const sky=()=>box(0,0,520,310,0,'url(#sky)')+circle(425,63,48,'#fff9c538')+circle(425,63,35,'#fff5bf')+
    motion('drift',cloud(46,51,.89)+cloud(343,77,.51)+cloud(211,27,.45));
  const cloud=(x,y,k)=>group(x,y,path('M-58 10Q-61-5-41-5C-34-26-11-21-7-16C7-54 48-25 42-7Q65-5 68 10Z','#ffffffe5')+box(-31,14,70,4,2,'#ffffff96'),k);
  const flower=(x,y,k,c)=>group(x,y,line('M0 5v18','#468f64',3)+all(6,i=>group(0,0,oval(0,-7,4.5,6,c),1,i*60))+circle(0,0,5,'#ffaf36'),k);
  const shadow=(x,y,r)=>oval(x,y,r,r*.14,'#20254a2a');
  const pine=(x,y,k,c='#28766d')=>group(x,y,box(-2,-30,4,31,2,c)+path('M0-83L-15-51H-10L-23-31H-16L-29-9Q0 1 29-9L16-31H23L10-51H15Z',c)+path('M0-83V-5L29-9 16-31H23L10-51H15Z','#182e512c'),k);
  const hills=()=>path('M-4 149Q102 74 252 152T524 109V258H-4Z','#93d2b1')+
    path('M-4 201Q60 199 153 158T349 153T522 163V260H-4Z','#62b690')+
    all(18,i=>pine(i*31,220,.38+(i*31%72)/100,i%2?'#398d78':'#438576'));
  const grass=()=>path('M0 201Q135 178 264 209T520 188V310H0Z','url(#grass)')+
    path('M-3 250Q115 218 258 249T522 221V320H-3Z','#529e6440')+
    all(25,i=>group(i*83%516,220+i*27%90,i%4?oval(0,0,3+i%6,1.8,i%3?'#559e5a77':'#e2f696'):path('M0 0l-6-10 7 5 5-10-2 15','#5fab5c'),.83));
  const meadow=()=>sky()+hills()+grass();
  const cream='#fff6df',gold='#ffc245',ink='#51343a';
  const blink=(x,y,r,c=ink,delay=0)=>group(x,y,motion('blink',oval(0,0,r,r*1.23,c)+circle(-.28*r,-.42*r,r*.34,'white'),delay));
  // Small, shared drawing primitives for the illustrated scenes.
  const mirrored=draw=>[0,1].map(i=>`<g transform="translate(${520*i} 0) scale(${1-2*i} 1)">${draw(i)}</g>`).join('');
  const fade=(color,colors=[color+'aa',color+'00'])=>`<radialGradient id="halo${color.slice(1)}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const halo=(x,y,r,color)=>circle(x,y,r,'url(#halo'+color.slice(1)+')');
  const curve=x=>clamp(x)**2*(3-2*clamp(x));
  const leaf=(x,y,angle,s,c)=>group(x,y,path('M0 0Q-14-10 1-30Q15-10 0 0Z',c)+path('M0 0Q-14-10 1-30Z','#fff3'),s,angle);
  const sprayLeaves=(x,y,angle,s,c)=>group(x,y,line('M0 0Q-8-31 3-59',c,2.6)+
    leaf(2,-51,17,.82,c)+leaf(-3,-39,-42,.94,c)+leaf(-4,-27,53,.9,c)+leaf(-3,-13,-54,1.06,c)+leaf(-3,-4,72,.87,c),s,angle);
  const bush=(x,y,s,c)=>group(x,y,path('M-62 0Q-68-29-45-22C-42-52-7-50-2-35Q21-69 39-29Q66-36 62 0Z',c)+
    path('M-49-23Q-46-47-23-43Q-39-40-41-24M4-33Q19-59 34-32Q19-43 4-25','#ffffff43')+
    line('M-19-22l5 5 4-7M35-16l3 3 5-6','#133c512e',2.8),s);
  const tuft=(x,y,s,c)=>group(x,y,path('M0 1Q-2-6-12-11Q-5-11-2-8L0-20Q4-15 4-6Q10-13 13-11L7 0Z',c),s);
  const gulls=(x,y,s,color)=>group(x,y,line('M-19 2Q-13 0-11 4Q-10-1-5-2M-4-10Q4-11 7-6Q10-14 16-15M10 9Q15 7 18 10Q19 6 24 6',color,1.9),s);
  const sunDisk=(x,y,r)=>halo(x,y,r*2.5,'#ffeb98')+circle(x,y,r,'#fff6cb');
  const wildflowers=(x,y,s,col)=>group(x,y,tuft(0,15,.76,'#378956')+
    flower(-6,-2,.72,col)+flower(9,5,.48,'#fffbdc')+oval(14,-5,3,2,'#ffe794'),s);

  function glade(){
    const mushroom=group(0,0,box(-4,-22,9,23,4,'#ffe7c3')+
      path('M-18-18Q-9-48 10-35Q24-20 18-17Q-7-11-18-18Z','#fa705d')+
      oval(-7,-27,4,3,cream)+circle(7,-31,2.9,cream)+circle(10,-22,2.1,cream));
    return box(0,0,520,310,0,'url(#forestLight)')+sunDisk(315,80,34)+
      all(12,i=>group(i*51-48,0,path('M0 0Q17 98 2 212L28 202Q13 81 27 0Z','#42998542'),.85+(i%3)*.11,i*19%13-6))+
      all(10,i=>bush(i*57,213,.7+i*7%5*.19,'#61bc80'))+
      mirrored(i=>group(i*11,0,
        path('M39-8Q81 129 18 201L118 201Q70 122 96 78L190 12 188 0 92 51 103-8Z','#327973')+
        path('M76 147Q76 65 98-10H110Q77 141 118 198Z','#d4ec8780')+
        group(150,14,bush(0,0,1.1,'#4ea66d'),1,172)+
        path('M-22-10Q29 78-12 239L57 224Q32 94 71 83L163 25 142 3 39 76 38-20Z','url(#bark)')+
        path('M7-8Q29 30 14 111L28 86Q32 38 7-8M28 143Q30 196 48 217H30Z','#94665a')+
        bush(55,222,.95,'#338e67')+bush(127,229,.68,'#73b950')+
        group(71,-7,bush(0,0,1.6,'#1c6b5c'),1,173)+sprayLeaves(108,12,143,.75,'#83c252')+
        sprayLeaves(24,88,124,.67,'#419e67')+sprayLeaves(71,11,109,.81,'#27815b')))+
      path('M299 0H319L131 249 19 272ZM344 0H387L244 253H169Z','#fff9a72c')+
      path('M0 217Q191 181 520 216V310H0Z','url(#moss)')+
      oval(258,269,198,22,'#42895133')+all(18,i=>oval(41+i*77%456,215+i*63%89,4+i%7,1.9,i%2?'#ffffb775':'#12684b54'))+
      mirrored(i=>bush(17,318,1.22,'#236758')+sprayLeaves(69,298,12,1.12-i*.29,'#32895c')+
        sprayLeaves(124,318,-14,.74,'#589e49')+sprayLeaves(26,317,-7,.88,'#164d49')+
        wildflowers(137,271,.9,'#ffe969')+wildflowers(90,220,.68,'#ffb976')+
        group(52,285,mushroom,.95-i*.25,10)+group(31,288,mushroom,.6,-9));
  }
  // Each character shares the same resting position on the shell rim.
  // The seed also chooses the markings, silhouette, paws and facial motion.
  const hatchlings=[
    ['bear','#cf8b61','#914e3a'],['rabbit','#f7dbc1','#ec9f84'],['kitten','#be9af7','#8c5ac6'],
    ['owl','#69c7e2','#407eaf'],['fox','#ff9864','#da543f'],['dragon','#8acb92','#478566'],
    ['panda','#fff8e7','#372e44'],['tiger','#ffac47','#643738'],['frog','#8dd85e','#44935b'],
    ['piglet','#ffb2ba','#ed7885'],['elephant','#91c4e4','#5794bc'],['seal','#d0edf8','#779fbf'],
    ['giraffe','#ffd374','#bc6237'],['koala','#acafc9','#626587'],['chick','#ffe173','#f2a735'],
    ['puppy','#fff4dc','#ad683f'],['lion','#ffc861','#c86834'],['penguin','#324971','#203350'],
    ['raccoon','#aaaec4','#4b4960'],['axolotl','#ffcbdf','#f7578a'],['red panda','#eb763e','#69373b'],
    ['unicorn','#fff7fa','#cf78cb'],['deer','#df9a69','#904e34'],['turtle','#88d3ac','#398575'],
    ['beaver','#ba7753','#703e35'],['lamb','#ffdbb1','#fffcf0'],['mouse','#b2c0de','#766cb0'],
    ['hippo','#bb9edb','#9064b5'],['hedgehog','#ffd9af','#8b5445'],['triceratops','#5fcaca','#28888c']
  ];
  function hatchling(seed){
    const [name,c,d]=hatchlings[seed%hatchlings.length];
    const pair=(x,y,draw,wiggle=false)=>[1,-1].map((side,i)=>
      `<g transform="translate(${x*side} ${y}) scale(${side} 1)">`+
        (wiggle?motion('ear',draw,-.17*i):draw)+'</g>').join('');
    const roundEars=(r=19,color=d,inside='#ffa397')=>pair(41,-33,circle(0,0,r,color)+circle(0,1,r*.61,inside),true);
    const pointed=(color=c)=>pair(37,-32,path('M-25 10L5-26Q13-35 15-22L21 17Z',color)+
      path('M-9 5L7-16 12 10Z','#ffada8'),true);
    const mask=oval(0,14,24,16,cream);
    const cheeks=pair(37,12,oval(0,0,8,4.5,'#fa797395'));
    const eyes=(x=26,y=0,r=5.8)=>pair(x,y,blink(0,0,r));
    const smile=line('M-9 10Q0 21 9 10',ink,2.8);
    const nose=path('M-6 10Q0 6 6 10Q6 15 0 16T-6 10',ink)+line('M0 16q-4 8-10 3m10-3q4 8 10 3',ink,2.35);
    const whiskers=pair(39,12,line('M1-3l22-5M1 3l18 4',d,2.6));
    const beak=path('M-10 7Q0 1 10 7Q0 26-10 7','#ff8c31')+path('M-10 7Q0 0 10 7L0 10Z','#ffbb38');
    const tri=path('M-56-3Q-24-6 0 17Q22-5 56-4Q55 44 0 44Q-55 43-56-3Z',cream);
    const freckles=pair(30,14,circle(-3,-2,1.7,d)+circle(4,-3,1.4,d)+circle(2,2,1.4,d));
    const fluff=(n,r,color)=>all(n,i=>group(0,0,circle(0,-44,r,color),1,i*360/n));
    const snout=(color,w=24)=>oval(0,16,w,17,color)+pair(9,13,oval(0,0,3,4,ink));
    let back='',marks='',features=eyes()+cheeks+mask+nose,chest='',paws=c;
    switch(name){
      case 'bear':
        back=roundEars(21);
        marks=pair(25,-17,line('M-4-1H3',d,3));break;
      case 'rabbit':
        back=pair(30,-32,group(0,0,oval(0,-12,15,35,c)+oval(0,-15,8,24,'#ffaca8'),1,14),true);
        marks=pair(23,-17,line('M-3 0L4-1',d,3));
        features=mask+eyes()+cheeks+box(-3,19,6,7,2,'#fff')+nose;break;
      case 'kitten':
        back=pointed();
        marks=line('M-12-42l3 10M1-44v13M14-42l-3 9',d,3.6);
        features+=whiskers;break;
      case 'owl':
        back=pair(37,-30,path('M-17 5Q4-5 21-25Q24-5 17 20Z',d),true);
        features=pair(21,0,oval(0,0,26,28,cream))+eyes(21,-2,10)+beak+cheeks;
        chest=line('M-12 53l5 4 5-4m4 0 5 4 5-4',d,2.5);break;
      case 'fox':
        back=pointed(d);
        marks=tri+pair(25,-16,oval(0,0,6,3,cream));
        paws=d;break;
      case 'dragon':
        back=pair(34,-29,line('M0 5Q0-14 11-25','#ff9f35',9)+circle(11,-25,5,'#ffcc4b')+
          path('M7 5L35-3 22 17 34 21 4 24',d),true);
        marks=all(3,i=>oval(13*i-13,-29-i%2*5,3+i%2,5,d));
        features=eyes()+cheeks+snout('#e2f9ac');break;
      case 'panda':
        back=roundEars(20,d,'#4c4053');
        marks=pair(26,1,group(0,0,oval(1,1,14,18,d),1,-32));
        features=eyes(26,0,7)+cheeks+nose;
        paws=d;break;
      case 'tiger':
        back=roundEars(18,d,cream);
        marks=pair(0,0,path('M5-50L10-25 18-47ZM46-25L34-17 53-12ZM57-5L42 2 57 8ZM56 15L42 20 49 25Z',d))+
          oval(0,19,24,19,cream)+freckles;break;
      case 'frog':
        marks=pair(28,-29,circle(0,0,24,c)+circle(0,-1,16,cream)+blink(0,-1,8));
        features=pair(7,-12,circle(0,0,2,d))+pair(39,2,oval(0,0,9,6,'#ff968c'))+
          path('M-19 5Q0 15 19 5Q0 41-19 5',ink)+oval(0,16,7,4,'#ff867b');break;
      case 'piglet':
        back=pair(34,-31,path('M-17 7Q-12-45 27-10Q35-4 10 16Z',d)+path('M-13-5Q-7-30 24-10L3 10Z',c),true);
        features=eyes(28,-5)+cheeks+snout('#f8728d',21);break;
      case 'elephant':
        back=pair(53,-6,oval(0,0,32,40,d)+oval(3,0,22,29,'#f6aeae'),true);
        features=eyes(31,1)+cheeks+pair(13,24,path('M-7-9Q12 10 14-2Q12 20-7 10Z',cream))+
          motion('ear',path('M-12 7Q-23 61 18 44Q29 40 21 30Q9 39 10 6',d)+line('M-7 15h10m-11 8h10','#aad4ea',2.8));break;
      case 'seal':
        marks=pair(19,-32,oval(0,0,8,4,'#9ac5e4'));
        features+=whiskers+pair(16,17,circle(0,0,1.5,d)+circle(3,-5,1.5,d));break;
      case 'giraffe':
        back=pair(20,-38,box(-4,-22,8,29,4,d)+circle(0,-22,7,d)+
          path('M12 13Q21-15 49-3Q44 16 12 19Z',c)+oval(32,5,10,5,d),true);
        marks=pair(38,-24,circle(0,0,8,d))+circle(-10,-36,9,d)+circle(8,-29,5,d);
        features=eyes(27,-3)+cheeks+snout('#fff1bc',26);break;
      case 'koala':
        back=roundEars(29,c,cream);
        features=eyes(28,0)+cheeks+oval(0,7,12,16,'#393145')+oval(-3,0,4,3,'#fff5');break;
      case 'chick':
        back=group(0,-46,path('M-17 9Q-24-26-2-8Q15-27 15 9Z',d));
        features=eyes(24,-2,7)+cheeks+beak;
        paws='#ffb349';break;
      case 'puppy':
        marks=group(-26,-10,oval(0,0,20,27,'#e6a46e'),1,-22);
        features+=path('M-6 22Q0 39 6 22L0 18Z','#f88589');
        back=pair(48,-21,group(0,0,oval(0,0,18,34,d),1,25),true);break;
      case 'lion':
        back=fluff(13,25,d)+roundEars(16,c,'#f98441');
        marks=pair(20,-16,line('M-4-2H4',d,4))+freckles;break;
      case 'penguin':
        marks=pair(20,5,oval(0,0,26,34,cream))+oval(0,22,25,22,cream);
        features=eyes(23,0,7)+cheeks+beak;paws='#ffac40';break;
      case 'raccoon':
        back=pointed(d);
        marks=pair(26,-1,path('M-18 6Q-6-27 30-10L31 1Q7 32-18 6',d));
        features=eyes(25,-1,6.5)+mask+nose;
        paws=d;break;
      case 'axolotl':
        back=pair(43,0,all(3,i=>group(0,0,path('M0-7Q14-13 35-6L29-1 40 4Q11 14 0 7Z',d)+
          line('M0 0h23','#ff9db6',4),1,-49+i*42)),true);
        features=eyes(34,-3,6)+cheeks+smile+freckles;break;
      case 'red panda':
        back=pointed(cream);
        marks=pair(28,-17,oval(0,0,11,5,cream)+path('M13 17L26 3 32 27 10 22 19 29-5 37Z',cream));
        paws=d;break;
      case 'unicorn':
        back=pointed()+path('M-12-36L-1-80Q1-83 3-76L11-36Z','#ffd863','#de9547',2)+line('M-5-59l9-5M-9-46l15-8',cream,3);
        marks=group(-8,-42,path('M-18 20C-29-20 13-18 37 11Q18 1 11 12Q4 24-18 20Z',d)+
          path('M-16 20Q-9-21 32 6Q11 2 5 13Z','#fe98c0'))+star(-36,-15,7,'#ffcd38');
        features=eyes(25,0)+cheeks+snout('#ffcfeb',20);break;
      case 'deer':
        back=pair(25,-30,line('M0 6L5-27M4-11L17-22',d,6)+
          path('M5 2Q25-12 43-1Q32 21 5 13Z',c)+oval(24,6,10,4,'#f4a796'),true);
        marks=pair(20,-28,circle(0,0,5,cream)+circle(13,7,3,cream));break;
      case 'turtle':
        back=oval(0,47,62,48,d)+oval(0,55,58,40,'#70af4c');
        marks=pair(26,-26,oval(0,0,8,5,d))+circle(0,-36,7,d)+freckles;
        features=eyes(27,-1)+smile+cheeks;break;
      case 'beaver':
        back=roundEars(14);
        features=eyes()+cheeks+box(-7,20,14,13,2,'#fff')+line('M0 24v10','#dcc0aa',1.5)+nose+whiskers;break;
      case 'lamb':
        back=pair(49,-2,group(0,0,oval(0,0,14,27,c)+oval(0,0,7,19,'#e68a84'),1,-42),true)+fluff(14,13,d);
        marks=all(5,i=>circle(-32+i*16,-36+Math.abs(i-2)*3,12,d));break;
      case 'mouse':
        back=roundEars(28,c,'#ffaca9');
        features=eyes()+mask+nose+whiskers+oval(0,11,7,5,'#ff7899');break;
      case 'hippo':
        back=roundEars(13);
        features=eyes(24,-13)+oval(0,16,42,25,'#e8c1ee')+pair(20,10,oval(0,0,5,4,d))+
          pair(11,37,box(-4,-3,8,9,2,'#fff'));break;
      case 'hedgehog':
        back=all(17,i=>group(0,0,path('M-13-41L2-68 18-46V-20H-13Z',d),1,i*360/17))+roundEars(13,c);
        marks=path('M-45-32Q0-67 44-32Q15-43 0-7Q-24-39-45-32Z',d);break;
      case 'triceratops':
        back=fluff(12,20,d)+fluff(12,14,'#fcbb5d');
        marks=pair(29,-13,path('M-12-3Q-13-21 6-42L10-1Q2 5-12-3',cream));
        features=eyes(29,0)+cheeks+snout('#c4eed4')+path('M-6 7L0-6 6 7Z',cream);break;
    }
    const baby=group(260,101,back+
      oval(0,48,49,57,d)+oval(0,53,38,44,c)+oval(0,61,26,36,cream)+chest+
      path('M-57-4C-57-67 57-67 57-4Q69 47 0 46T-57-4',c)+
      path('M-56-11Q-46-52 11-49Q-36-44-56-11','#fff5')+marks+features);
    return {baby,c:paws,d};
  }
  function egg(seed){
    const {baby,c,d}=hatchling(seed);
    const shell='M182 167C182 108 222 42 260 42S338 108 338 167Q338 254 260 254T182 167Z';
    const edge='M182 167L203 182 225 160 245 189 268 164 294 185 314 158 338 167';
    const base=edge+'Q338 254 260 254T182 167Z';
    const spots=all(6,i=>circle(205+i*21,201+19*(i%2),5+i%3*2,'#9d84d8b3'))+
      all(12,i=>circle(213+i*37%85,192+i*23%43,1+i%3,'#9774d28c'));
    const arms=all(2,i=>group(260+(i?34:-34),169,oval(0,1,15,13,d)+oval(-.5,-2,14.6,12,c)+
      line('M-4 5v4M3 5v4','#5e476e70',2),1,i?11:-11));
    const cracks=piece(.22,line('M251 45l-7 18 12 12-12 10','#9170b4',3))+
      piece(.48,line('M244 85l6 12-14 12 6 9M244 85l-14 3-6-7-10 1','#9170b4',3))+
      piece(.72,line('M331 124l-20 2-9 10-10-5M193 213l13-8-2-12','#9170b4',3))+
      piece(.92,line('M242 118l12 5M302 136l1 11','#9170b4',3));
    return glade()+shadow(260,263,136)+
      path('M132 236Q260 192 388 236Q378 284 260 284T132 236Z','#86452b')+
      oval(260,236,125,28,'#63352a')+all(9,i=>leaf(161+i*25,242,18*i-70,1.06,i%2?'#76973d':'#a2c93d'))+
      named('hatch',motion('cuddle',baby)+path(base,'url(#shell)','#aa8cca',2)+spots+arms)+
      named('unbroken',path(shell,'url(#shell)','#9d7cbf',2)+spots+
        circle(267,85,13,'#ccb9f3')+circle(302,125,16,'#b3a5ef')+circle(229,132,11,'#b59ce6')+
        all(15,i=>circle(218+i*71%83,93+i*41%89,1+i%4,'#ab89d277'))+
        path('M184 139Q203 217 272 227Q315 233 336 170Q332 254 260 254Q176 252 184 139','#9172cf32')+
        line('M209 114Q217 88 245 64','white',8)+circle(204,129,4,'white')+cracks+named('final-crack',line(edge,'#694c94',4)))+
      all(4,i=>line(`M${134+6*i} ${236+i*9}Q260 ${277+i*8} ${386-6*i} ${236+i*9}`,['#dd9145','#ad5b2c','#c67538','#9d5133'][i],6))+
      all(16,i=>group(144+i*15,242+Math.sin(i*Math.PI/15)*20,path('M-8-5Q-9-12-2-9L20 3Q23 10 16 10Z',['#e39346','#ffd077','#ba6832'][i%3]),.79,i%2?-15:9))+
      mirrored(()=>leaf(154,259,-61,.98,'#68af52')+leaf(167,268,-102,.89,'#83c24c')+wildflowers(172,275,.84,cream));
  }


  const cells=Array.from({length:19},(_,n)=>{
    let i=n;
    for(let row=-2;row<=2;row++){
      const count=5-Math.abs(row);
      if(i<count)return [260+(i-(count-1)/2)*53,150+row*46];
      i-=count;
    }
  });
  function bee(){
    const body='#2b2332';
    // Each wing hinges at the shoulder. The shorter wing slips under
    // the forewing when the bee lands, leaving the abdomen visible.
    const wings=[1,-1].map(k=>`<g transform="scale(${k} 1) translate(6 -5)">`+
      named('hindwing',path('M0 0C12-13 31-13 31-1C31 14 16 13 0 0Z','#def5fb',body,2.35))+
      named('wing',path('M0 0C15-19 42-21 42-4C42 12 23 14 0 0Z','#fffefd',body,2.55)+
        path('M8 2Q27 10 38-2Q33 12 8 2','#ceeff9'))+'</g>').join('');
    // Alternating tripods keep three feet in contact with the wax.
    const legs=line('M-10-8l-8-3-5-8M-11 11l-9 5-4 9M12 1l9-2 6 3',body,3.1);
    return named('bee',named('steps',legs)+named('steps','<g transform="scale(-1 1)">'+legs+'</g>')+
      line('M-5-21C-5-30-11-35-17-34M5-21C5-30 11-35 17-34',body,2.35)+
      circle(-17,-34,3.1,body)+circle(17,-34,3.1,body)+
      circle(0,-13,12.5,body)+oval(-5,-19,3,2,'#fff6')+
      path('M-6 22L0 34 6 22Z',body)+oval(0,7,16,21,'#ffcb2c')+
      path('M-15-1Q0-9 15-1L16 6Q0-2-16 6ZM-16 11Q0 4 16 11L13 19Q0 12-13 19Z',body)+
      `<ellipse cy="7" rx="16" ry="21" fill="none" stroke="${body}" stroke-width="2.8"/>`+wings);
  }

  function hive(){
    const hex='M-4-28Q0-31 4-28L23-17Q26-15 26-10V10Q26 15 23 17L4 28Q0 31-4 28L-23 17Q-26 15-26 10V-10Q-26-15-23-17Z';
    const honey=group(0,0,path(hex,'url(#honey)')+
      path('M-24 9Q1 24 24-1V12Q24 15 20 16L1 27-23 13Z','#ff860f')+
      path('M-21-9Q-1-30 15-14Q-2-11-21 1Z','#fffaa94a')+
      line('M-16-7l13-9','#fffbd8',4)+circle(-17,0,2,'#fffcc0')+circle(8,6,2.5,'#ffef8a')+circle(14,2,1.5,cream),.86);
    const daisy=group(0,0,line('M0 15q21 26 12 80','#388a62',5)+
      leaf(13,43,-60,1.15,'#377c50')+leaf(14,48,41,1,'#81b748')+
      all(13,i=>group(0,0,oval(0,-22,6,14,i%2?'#fffce4':'#fff7cd'),1,i*360/13))+
      circle(0,0,14,'#df7829')+circle(-1,-2,13,'#ffc530')+circle(-6,-7,3.8,'#fff29e'));
    return box(0,0,520,310,0,'url(#nectar)')+sunDisk(82,93,36)+
      all(15,i=>circle(41*i+9,(i*29)%120,3+i*3%13,'#ffffff47'))+
      path('M0 169Q90 116 214 178Q375 236 520 121V310H0Z','#e3c65b')+
      all(10,i=>bush(i*59,242+(i%3)*8,.68+i%3*.35,'#92b95a'))+
      path('M0 220Q166 214 283 254T520 201V310H0Z','#74a34a')+
      mirrored(i=>group(0,i*14,sprayLeaves(20,298,2,1.45,'#2b865d')+sprayLeaves(67,314,27,1.06,'#397c56')+
        group(40,211,daisy,1.24,-11)+group(114,270,daisy,.73,19)+group(6,302,daisy,.94)+
        bush(42,333,.98,'#406b4c')+wildflowers(161,285,.93,cream)+
        sprayLeaves(3,0,114,1.04,'#81ac52')+sprayLeaves(96,-36,161,.97,'#569851')))+
      cells.map(([x,y])=>group(x,y+6,path(hex,'#a85120','#a85120',6))).join('')+
      cells.map(([x,y],i)=>group(x,y,path(hex,'#ffe288','#ffda78',6)+
        group(0,0,path(hex,'url(#wax)')+path('M-26-11L-25-15 0-30 25-15 26 9 21-7 1-19-21-7-26 8Z','#81391b92')+
        path('M-23 14L0 23 23 14 1 29Z','#ffb437'),.91)+
        piece((i*7%19+1)/19,honey))).join('')+
      all(5,bee);
  }

  function apiary(bees){
    const walkers=bees.map(bee=>({
      bee,wings:bee.querySelectorAll('.qs-wing'),hindwings:bee.querySelectorAll('.qs-hindwing'),legs:bee.querySelectorAll('.qs-steps')
    }));
    // Use one row per worker. Mirror the whole journey offscreen so there is
    // no visible pivot or reverse flight. Headings follow the path tangent.
    return t=>walkers.forEach((worker,i)=>{
      const {bee,wings,hindwings,legs}=worker;
      const clock=t/(10.8+i*.35)+i*.39+.31;
      const u=clock%1,side=(i+Math.floor(clock))%2?-1:1;
      const half=[53,79.5,106,79.5,53][i];
      const lane=58+i*46,arc=i%2?1:-1;
      const span=half*2,pace=span/.48;
      const air=curve((Math.abs(u-.5)-.226)/.078);
      let x,y,slope;
      if(u<.26||u>.74){
        const direction=u<.26?-1:1, f=clamp((Math.abs(u-.5)-.24)/.26);
        const bend=f*Math.PI*1.56;
        x=direction*(half+pace*.26*f+(310-half-pace*.26)*f*f);
        y=direction*arc*29*(1-Math.cos(bend))*.58;
        slope=arc*29*.58*Math.sin(bend)*Math.PI*1.56/(pace*.26+2*(310-half-pace*.26)*f);
      }else{
        const s=(u-.26)/.48;
        const a=s*2*Math.PI;
        x=span*(s-.5-.72*Math.sin(a*2)/(4*Math.PI)*Math.sin(a/2)**2);
        y=arc*4.5*(1-Math.cos(a));
        slope=arc*4.5*Math.sin(a)*2*Math.PI/span;
      }
      const step=Math.sin(x*.63)*(1-air);
      const angle=side*(90+Math.atan(slope)*180/Math.PI+step*1.8);
      move(bee,260+side*x,lane+y,angle,(.58+.16*air).toFixed(3));
      legs.forEach((g,j)=>move(g,0,step*(j?3:-3)));
      if(!air&&worker.landed)return;
      worker.landed=!air;
      const flap=.5+.5*Math.cos(t*39+i);
      const spread=air*(1-.85*flap);
      // Fold lengthwise along the back instead of shortening the wings
      // into discs. Both sets reopen together as the legs lift off.
      const fore=`rotate(${(75-68*air+air*flap*10).toFixed(2)}) scale(${(.729+.271*spread).toFixed(3)} ${(.505+.495*air).toFixed(3)})`;
      const hind=`rotate(${(76-40*air+air*flap*9).toFixed(2)}) scale(${(.73+.27*spread).toFixed(3)} ${(.47+.53*air).toFixed(3)})`;
      for(const wing of wings)wing.setAttribute('transform',fore);
      for(const wing of hindwings)wing.setAttribute('transform',hind);
    });
  }
  const barnRed='#e56553',birdInk='#533732';
  const birdShape=(d,c='url(#hen)',w=4)=>path(d,c,birdInk,w);
  function feet(){
    return all(2,j=>named('foot',
      birdShape('M-4-26H4V-7L7-5Q9-2 5-2L-7 0Q-11 0-8-4L-14-3Q-18-4-14-7L-4-10Z',j?'#ffb23b':'#e99134',3)));
  }
  function hen(){
    const front=birdShape('M-33-48Q-41-75-19-70Q-12-94 5-76Q28-84 27-59L23-42Z','#f25a57')+
      birdShape('M-40-29C-40-81 40-81 40-29C101 68-101 68-40-29Z')+
      all(2,i=>group(i?46:-46,8,birdShape('M-8-17Q9-27 12 2Q8 19-2 17Z'),1,i?5:-5)+blink(i?18:-18,-39,5,birdInk))+
      birdShape('M-8-22Q-11-10 0-8Q11-10 8-22Z','#eb4c46')+
      birdShape('M-14-28Q0-40 14-28L0-19Z','#ffbb3d',3.5);
    const profile=
      birdShape('M-53-20C-115 69 78 69 65-4Q90-13 63-20Q85-29 63-34Q124-82 36-65Q16-57 27-15L-6-18Z')+
      path('M-62 11Q-5 56 56 13Q-1 72-62 11','#ead9cb')+
      birdShape('M-51-46Q-65-76-47-71C-45-93-29-85-24-80C-13-89-4-81-7-70Q12-70 0-51Z','#f25a57')+
      birdShape('M-56-36Q-83-6-51-9Q-40-11-47-33Z','#eb4c46')+
      birdShape('M-58-22Q-65-67-32-69Q3-72 2-30Q3-16 14-10L-5-8-12 0-20-6-29 2-35-5-45-1-46-8-59-6Z')+
      birdShape('M-57-49-74-42-58-35Z','#ffbb3d',3.6)+blink(-37,-43,5,birdInk)+oval(-33,-30,7,3.5,'#ffa48c')+
      birdShape('M-10-1C-51 29 26 31 43 10Q49 5 36 5Q58-5 19-6','url(#hen)');
    return named('bird',feet()+named('body',named('side',profile)+named('front',front)));
  }

  function chick(index){
    const yellow='url(#chick)',feather=['#ffcb37','#ffb638','#ffd447'][index%3];
    const crest=[
      'Q-21-69-8-60Q-1-75 5-57',
      'Q-26-74-10-58Q-3-65 5-56',
      'Q-11-67 2-67L-1-59Q8-65 11-56'
    ][index%3];
    const wings=motion('flap',birdShape('M6 7Q11-7 29-3Q49-14 40 0Q49 9 35 13Q30 24 18 21Q6 19 6 7',feather,3.8)+
        line('M22 9Q29 12 33 6','#ffef86',3),index*-.97);
    const profile=birdShape(`M-44-15Q-47-47-17-55${crest}Q34-55 37-22Q36-7 47-12Q58-18 53-6L48 3C49 50-34 55-43 16Q-49 1-44-15Z`,yellow,4.3)+
      path('M-40 10Q-18 0 1 13Q10 28 35 22Q3 55-32 26Z','#fff4a4')+
      line('M-34-30Q-31-42-20-44','#fffccc',5)+
      birdShape('M-42-22Q-55-22-60-14L-44-7Q-40-11-42-22Z','#ff9637',3.5)+
      blink(-24,-20,6.8,birdInk,-index*.62)+oval(-21,-6,8,5,'#ff9364')+wings;
    const front=birdShape(`M-43-14Q-42-46-17-55${crest}Q42-53 43-14C64 54-64 54-43-14Z`,yellow,4.3)+
      oval(0,19,24,17,'#fff6ac')+birdShape('M-10-10Q0-20 10-10Q0 3-10-10Z','#ff9834',3)+
      all(2,j=>`<g transform="scale(${j?1:-1} 1)">`+blink(20,-19,6.3,birdInk,-index*.62)+oval(27,-6,8,5,'#ff9364')+
        birdShape('M35-2Q51 4 46 21Q33 22 29 10',feather,4)+'</g>');
    return named('bird',feet()+named('body',named('side',profile)+named('front',front)));
  }
  function coop(){
    return sky()+gulls(311,49,.84,'#537a87')+path('M0 110Q140 115 247 171Q352 99 520 118V230H0Z','#99c966')+
      path('M0 176Q310 102 520 164V228H0Z','#ebc86c')+
      all(4,i=>path(`M${160+i*44} 146Q${148+i*60} 150 ${80+i*93} 209H${117+i*96}Z`,'#d8a451'))+
      all(6,i=>bush(i*100,210,.84+i%3*.3,'#5a995d'))+
      group(223,85,path('M-13 93L-3 0H3L13 93Z','#f9ead0','#ad7151',1.6)+
        box(-3,67,6,17,2,'#de7c49')+motion('windmill',all(4,i=>group(0,0,path('M0 3L-2-38H9L4-11 0-9Z','#fff7df','#ae7d5e',1),1,i*90)))+circle(0,0,4,barnRed),.71)+
      grass()+
      all(12,i=>box(i*48-6,151,26,62,5,cream))+box(0,171,520,10,1,'#f6dab2')+
      path('M76 186Q115 207 103 217C90 239 242 215 258 245S164 269 366 310H505Q406 289 355 281C252 267 391 229 216 218Q131 213 124 188Z','#eede9b')+
      bush(12,219,.7,'#4d9054')+bush(178,219,.5,'#639346')+
      box(30,94,148,112,3,'#ac4239')+all(10,i=>box(30+i*15,99,13,98,1,barnRed))+
      path('M21 101L103 36 189 101Z',barnRed)+line('M14 105L103 35 193 104','#844638',15)+
      line('M14 100L103 30 193 99',cream,10)+circle(103,78,17,cream)+circle(103,78,13,'#93d7ed')+
      line('M103 62v32M87 78h32',cream,4)+box(66,109,76,98,4,cream)+box(73,117,62,89,1,'#653735')+
      path('M72 198H136L147 225H58Z','#a66138')+line('M72 203h64M68 212h72M62 222h82','#edb976',4)+
      line('M36 102v96M172 102v96',cream,7)+
      box(64,107,81,9,2,'#fcdfa2')+line('M18 106L103 37 189 105','#ad3b32',4)+
      box(118,126,12,56,1,'#81433b')+wildflowers(43,200,.8,cream)+
      all(18,i=>oval(172+i*83%302,230+i*19%68,2.6,1.8,'#ba793c84'))+
      all(5,i=>group(71+i*89,267+(i*29%25),
        `<g data-until="${(i+1)/5}">`+shadow(0,1,19)+path('M-14-14C-14-24-8-36 0-36S14-24 14-14Q14 0 0 0T-14-14Z','url(#hen)',birdInk,2)+'</g>'))+
      named('bird-shadow',shadow(0,0,81))+hen()+all(5,i=>`<g data-step="${(i+1)/5}" class="qs-new-chick">`+named('bird-shadow',shadow(0,0,26))+chick(i+1)+'</g>')+
      mirrored(()=>sprayLeaves(0,311,32,.68,'#499759')+wildflowers(9,244,1.16,'#ffd370'));
  }

  function flock(birds,shadows){
    const crew=birds.map(bird=>({
      bird,body:bird.querySelector('.qs-body'),feet:bird.querySelectorAll('.qs-foot')
    }));
    return t=>crew.forEach(({bird,body,feet},i)=>{
      // Each pass takes a whole number of strides. The supported foot
      // cancels body travel, then lifts and swings through to the next step.
      const cycle=t/(i?3.2+i*.13:6.5)+i*.62+.27;
      const u=cycle%1,dir=Math.floor(cycle)%2?-1:1;
      const across=curve((u-.06)/.73),speed=Math.sin(Math.PI*clamp((u-.06)/.73));
      const range=i?15:49,size=i?.56:1.08,steps=i?2:4;
      const stride=range*2/size/steps,phase=steps*across;
      const x=(i?71+(i-1)*89:356)+dir*range*(2*across-1);
      const y=i?271+((i-1)*31%21):216;
      const height=i?57:61,front=u>.91||u<.04;
      bird.classList.toggle('qs-facing',front);
      move(shadows[i],x,y);
      bird.setAttribute('transform',`translate(${x} ${y-height*size}) scale(${front?size:-dir*size} ${size})`);
      feet.forEach((foot,j)=>{
        const at=(phase+.25+j*.5)%1,swing=clamp(2*at-1);
        const shift=stride*(at-.25-curve(swing));
        const lift=Math.sin(swing*Math.PI)**2*speed;
        const hip=(j?1:-1)*(i?11:14);
        move(foot,hip+shift,height-7*lift,-11*lift);
      });
      const bob=speed*(1.5-1.5*Math.cos(4*Math.PI*phase));
      const peck=Math.sin(Math.PI*clamp((u-.79)/.12))**2;
      body.setAttribute('transform',`translate(0 ${peck*3-bob}) rotate(${speed*Math.sin(4*Math.PI*phase)*2-peck*(i?12:17)} 0 30)`);
    });
  }

  function train(){
    const dark='#263f54',steel='#587a91';
    const wheel=(x,r)=>group(x,22-r,named('wheel',circle(0,0,r,dark)+circle(0,0,r-3,'#acc3cc')+
      circle(0,0,r-5,steel)+all(4,i=>group(0,0,box(-1.25,4-r,2.5,r*2-8,1,'#c4d2d8'),1,i*45))+circle(0,0,r*.28,dark)));
    const car=(x,c,light)=>group(x,0,box(-8,-1,133,6,1,dark)+box(0,-44,115,40,3,c)+
      all(14,i=>box(i*8+3,-41,3,36,0,light))+line('M4-35H26M88-35H110M4-12H26M88-12H110','#fff6',2)+
      box(31,-46,52,43,2,dark)+box(34,-42,46,37,0,c)+
      box(37,-39,40,17,1,light)+box(37,-19,40,11,1,light)+box(71,-24,4,8,1,cream)+
      box(-2,-49,119,5,2,steel)+box(-2,-5,119,6,0,steel)+all(6,i=>circle(6+i*20,-2,1.5,'#a8c1cf'))+wheel(15,10)+wheel(36,10)+wheel(82,10)+wheel(102,10));
    const locomotive=group(69,0,
      box(6,-75,48,72,3,'#d64a35')+box(14,-67,33,29,3,cream)+box(17,-64,27,24,1,'#92ddf2')+
      path('M17-64H43L17-40Z','#d3faff')+box(1,-78,59,7,2,dark)+box(2,-81,57,4,1,'#ff9e41')+
      box(12,-33,36,19,2,'#ab3630')+circle(30,-24,7,'#ffb339')+star(30,-24,7,cream)+
      box(61,-62,16,26,7,steel)+box(58,-59,22,6,2,dark)+box(84,-57,15,24,6,steel)+
      path('M111-41L105-77H132L125-41Z',dark)+box(102,-79,33,7,2,'#ed7243')+
      box(53,-47,88,38,8,'url(#boiler)')+all(3,i=>box(61+i*31,-47,4,38,1,dark))+
      line('M53-29H130M75-42H104','#a4c8d1',2)+box(134,-46,9,35,3,dark)+named('beam',path('M145-52L215-83V-11Z','#ffefa44d'))+box(136,-56,10,13,2,'#ffb846')+circle(145,-50,5,'#fffacb')+
      path('M134 3H150L167 20H139Z','#e55231')+line('M145 6l9 13M150 7l10 12','#ff9737',2)+
      box(-4,-10,154,13,2,dark)+box(-4,-10,154,4,1,'#ffb548')+
      wheel(24,18)+wheel(64,18)+wheel(104,18)+wheel(135,10)+
      named('rod',box(22,1,84,5,2,'#dfe6e4')+circle(24,3,4,'#9eb6bd')+circle(104,3,4,'#9eb6bd')));

    const peaks=path('M0 211L57 104 89 118 171 55 194 65 249 13 275 38 293 42 355 117 411 76 456 131 472 120 520 211Z','url(#alpine)')+
      path('M249 13L219 91 246 76 215 122 265 91 310 174 170 190 130 154 169 88 207 52Z M411 76L381 148 420 129 417 203 456 154Z','#47658a')+
      path('M158 67L171 55 194 65 249 13 275 38 293 42 333 90 290 65 302 81 260 49 263 66 248 57 218 91 229 58 195 85 174 69 154 91Z M362 113L411 76 439 94 414 90 410 101 400 94Z','#fffdf4')+
      path('M247 26L239 55 218 91 229 58 195 85Z M287 42L304 69 290 65 302 81 260 49Z','#baddf5')+
      path('M0 211Q109 96 270 165Q387 101 520 211Z','#51868e')+
      all(20,i=>pine(i*22+47,211,.42+(i*93%57)*.009,'#42757a'));
    const coast=group(364,54,gulls(0,0,1.24,'#653c59'))+
      path('M0 211Q57 131 139 156T254 174Q395 98 520 211Z','#779bab')+
      path('M0 211L84 172H451L520 211Z','url(#bay)')+
      all(28,i=>box(81+i*71%345,175+i*41%35,5+i*7%23,1.8,1,i%2?'#ffefbea3':'#fce6be'))+
      group(238,0,path('M-106 204L-64 182-42 183-14 158 48 152 76 175 135 195Z','#514562')+
        path('M-39 166L-19 151 47 151 61 164 0 158Z','#798356')+
        path('M-12 154L-5 98H18L29 154Z',cream)+path('M-7 115H21L24 133H-9Z','#e54f3f')+
        box(-7,78,27,21,2,dark)+box(-4,81,21,13,1,'#ffd359')+
        path('M-14 80L6 65 27 80Z','#b13c40')+box(-14,95,41,5,1,steel)+halo(7,87,31,'#ffc555')+
        box(1,140,9,14,3,dark)+box(28,134,28,20,1,cream)+path('M21 135L43 120 63 135Z','#ce4437'));
    const farmland=path('M0 211Q61 95 215 156T381 143Q465 122 520 211Z','#95c876')+
      path('M0 211Q88 169 217 169T406 146Q476 151 520 211Z','#e1cc6e')+gulls(105,87,.86,'#63868c')+
      group(242,137,box(-38,-23,70,48,3,'#e06d48')+path('M-46-21L-22-46H12L39-21Z','#7c4250')+
        box(-24,-11,28,33,2,cream)+box(-20,-7,20,28,1,'#833e39')+box(44,-38,16,62,2,'#edeee7')+
        path('M40-38Q50-58 64-38Z','#878695')+bush(-46,30,.67,'#569053')+bush(69,15,.44,'#609957'));
    const mesa=(x,y,k,shade,lit)=>group(x,y,
      path('M-107 61L-86 39-69 37-48 20-43-9-35-9-28-56-13-57-10-65 22-65 27-24 37-20 41 14 89 61Z',shade)+
      path('M-107 61L-86 39-69 37-48 20-43-9-35-9-28-56-13-57-10-65 10-65 6-38 1-36-3 9-47 48-40 33Z',lit)+
      path('M-12-56L-15-27-11-33-8-56ZM18-15L20 8 35 26 48 30 26 6 23-14Z','#76284942')+
      line('M-12-39h31M5-30H18M-34 12H-7M5 20H29','#ffdac72b',3),k);
    const cactus=(x,y,s)=>group(x,y,line('M0 0V-61M1-23Q-17-21-17-36V-45M0-32Q14-32 14-46V-53','#287265',9)+
      line('M-2-60V-2M-19-45v9m31-16v9','#97b677',2)+circle(12,-57,4,'#f15e55'),s);
    const desert=path('M0 211L38 154 86 140 162 163 315 129 387 116 443 134 520 211Z','#e39a77')+
      mesa(390,132,.92,'#bb6359','#ee965e')+mesa(112,144,1.05,'#af5453','#e7804d')+
      path('M0 211Q97 171 214 183T432 159L520 211Z','#ed9754')+
      mesa(262,122,1.37,'#a54543','#df6534')+
      path('M0 211Q109 172 217 181T439 175L520 211Z','#cf6a42')+
      all(14,i=>box(95+i*71%311,190+i*27%18,14+i*7%52,2,1,'#ffba6554'));
    const airship=(x,y,k,c)=>group(x,y,
      path('M-10 26Q-51-17-25-41C-10-57 17-56 30-36Q48-16 10 26Z',c)+
      path('M-5 26Q-42-41-3-52Q-12-48-1 26M1 26Q12-48 3-52Q42-41 5 26',cream)+
      line('M-8 25l4 12M8 25l-4 12',steel,2)+box(-7,34,14,10,2,'#ad653f')+box(-11,23,22,4,2,steel),k);
    const valley=path('M0 211Q72 97 212 151T382 127Q458 100 520 211Z','#8ac6a1')+
      airship(235,76,1,'#e9524a')+airship(123,105,.59,'#ffb529')+airship(398,58,.56,'#9784df')+
      path('M0 211Q126 109 220 178T440 145L520 211Z','#78af66')+
      path('M0 211Q131 143 337 193L520 211Z','#c2d45f')+
      all(12,i=>line(`M${62+i*12} 211l${62-i*2} -27`,'#9ab949',6))+
      all(9,i=>pine(349+i*11,201-i*2.1,.4+i%3*.12,'#447764'));
    const station=group(0,0,box(147,111,212,126,2,'#c36849')+all(11,i=>box(147,116+i*11,212,2,0,'#b45742'))+
      box(183,137,40,76,2,dark)+all(2,i=>box(154+i*173,138,21,39,1,cream)+box(157+i*173,141,15,33,1,'#71b1cc'))+box(283,137,40,76,2,dark)+path('M112 121L149 84H356L393 121Z',dark)+
      box(109,119,286,8,3,steel)+path('M193 96L248 42 310 96Z','#f6e4af')+
      line('M186 100L248 39 314 100',dark,8)+circle(249,80,17,dark)+circle(249,80,14,cream)+
      line('M249 70v11l8 3',dark,2)+all(2,i=>box(129+i*239,124,7,115,2,dark))+
      box(204,108,89,28,5,cream)+box(207,111,83,22,3,'#284861')+
      '<text x="249" y="126" fill="white" font-family="Inter, sans-serif" font-weight="800" font-size="12" letter-spacing="1" text-anchor="middle">STATION</text>');
    // Each landscape meets its neighbors at the same elevation. A second
    // strip, twice as wide per stop, passes the windows at twice the speed.
    const ridge=(fill,top)=>path(`M-260 248Q-161 ${top} 20 ${top+9}T480 ${top+6}Q682 ${top-31} 780 248Z`,fill);
    const meadow=ridge('#83b966',181)+ridge('#65a45e',205)+
      all(22,i=>bush(-180+i*42,241,.34+(i*7%11)*.02,i%2?'#518a54':'#58965a'));
    const woods=ridge('#51868e',195)+all(28,i=>pine(-179+i*33,241,.42+(i*13%39)/54,['#217463','#409989','#256558'][i%3]));
    const dunes=ridge('#f4b45f',178)+ridge('#d48346',205)+
      all(8,i=>cactus(-145+i*101+(i%3)*21,234,.51+(i%3)*.26));
    const embankment=ridge('#648e71',206)+
      all(17,i=>bush(-165+51*i,248,.34+(i%4)*.04,i%2?'#33796b':'#4c906e'));
    const tunnel=box(-181,0,882,249,0,'url(#subway)')+
      all(6,i=>box(-173,17+i*41,868,3,1,'#1a2b42'))+
      all(7,i=>group(-111+i*124,0,
        box(-10,0,20,249,2,'#101e34')+box(-5,0,14,249,1,'#344760')+box(-11,46,22,30,6,dark)+
        halo(0,60,54,'#ffc555')+circle(0,60,20,'#ffe7a622')+box(-6,51,12,19,5,'#fff4b7')))+
      mirrored(()=>path('M-262 248L-248 207-224 184-209 94-182 69-158 0H-141V248Z','#526278')+
        path('M-260 247L-220 210-203 145-172 111-163 0H-156V247Z','#36475d')+
        box(-180,0,26,249,0,'#1d3048')+all(8,j=>box(-183,32*j,26,30,2,j%3?'#86919c':'#778491'))+
        box(-186,126,32,8,1,'#c3c7c5')+box(-187,232,36,16,1,'#98a7b0')+pine(-211,233,1.04,'#265559'));
    const arrival=path('M0 211Q108 99 276 160Q394 119 520 211Z','#80b193')+
      all(14,i=>pine(51+i*32,212,.64+(i%4)*.17,'#488475'));
    const panorama={farm:farmland,mountains:peaks,coast,desert,valley,arrival};
    const foreground={farm:meadow,mountains:woods,coast:embankment,desert:dunes,tunnel};
    const strip=(layer,parts)=>'<defs>'+Object.entries(parts).map(([name,art])=>
      `<g id="${layer}-${name}">${art}</g>`).join('')+'</defs>'+
      all(3,()=>`<use class="qs-${layer}"/>`);
    return sky()+named('foothills',all(3,i=>group(i*520-520,0,
      path('M0 137Q82 103 217 153T410 139Q467 115 520 137V214H0Z','#9ecdd1')+
      path('M0 160Q58 177 170 155T370 160Q452 193 520 160V214H0Z','#80b8ac'))))+
      strip('horizon',panorama)+box(0,210,520,43,0,'#93bf75')+
      strip('wayside',foreground)+named('station',station)+
      box(0,253,520,60,0,'#735952')+all(49,i=>oval(i*47%520,256+i*23%46,3+i%4,1.7,i%3?'#221f383d':'#ffdab954'))+named('ties',all(21,i=>group(29*i,0,box(0,250,13,23,2,'#513c3a')+box(0,253,11,18,1,'#bc8457'))))+
      box(0,247,520,8,1,dark)+box(0,247,520,3,1,'#dce5ed')+
      named('train',car(-186,'#429454','#60ba65')+car(-59,'#e35727','#fb8233')+locomotive+
        named('steam',all(7,i=>motion('puff',circle(188,-89,9+i%2*3,'#fffefd')+circle(180,-88,6,'#fffefd')+circle(187,-96,7,'#fffefd'),-.31*i))))+
      named('brush',named('verge',all(20,i=>group(i*60-25,0,bush(0,324,(i%8)*.055+.64,i%8%3?'#2d7660':'#539355')+
        tuft(12,313,.88,'#a9c162')+circle(-12,305,2,'#fff1a4')))));
  }
  function travel(find,query,seed,duration,prefix){
    const [train,station,ties,verge,beam,rod,hills,steam,brush]=
      ['train','station','ties','verge','beam','rod','foothills','steam','brush'].map(find);
    const wheels=query('wheel').map(node=>({node,r:+node.firstElementChild.getAttribute('r')}));
    const areas=['farm','tunnel','valley','desert','coast','mountains'];
    const stops=clamp(Math.round(duration/18),4,120);
    const random=randomSource(seed);
    const route=Array.from({length:stops},()=>areas[Math.floor(random()*areas.length)]);
    // Reuse a window of three segments even on a two-hour journey. Keep
    // neighboring places on screen as the train crosses each boundary.
    const strips=['horizon','wayside'].map((layer,i)=>({layer,width:520*(i+1),slots:query(layer)}));
    const brake=Math.min(.15,12/duration);
    const length=1-brake*.5;
    const speed=Math.max(156,stops*1180/(length*duration));
    return (p,still)=>{
      const end=clamp((p-1+brake)/brake);
      const distance=(p-brake*.5*end**2)/length;
      const section=.5+stops*distance,index=Math.floor(section),local=section-index;
      let tunnel=0,shade=0;
      for(const {layer,width,slots} of strips){
        slots.forEach((node,j)=>{
          const stop=index+j-1;
          const place=route[stop]||(stop<0?'farm':'arrival');
          const x=(j-.5-local)*width;
          if(place!==node.dataset.place){
            node.dataset.place=place;
            const scenery=layer==='wayside'&&['valley','arrival'].includes(place)?'farm'
              :layer==='horizon'&&place==='tunnel'?'mountains':place;
            node.setAttribute('href',`#${prefix}${layer}-${scenery}`);
          }
          move(node,x,0);
          if(place==='tunnel'&&layer==='wayside'){
            tunnel=Math.max(tunnel,curve((472-Math.abs(191-x))/94));
            shade=Math.max(shade,curve((620-Math.abs(x))/395));
          }
        });
      }
      move(hills,-(section*205%520),0);
      beam.style.opacity=tunnel;
      brush.style.opacity=1-shade;
      steam.style.opacity=1-curve((end-.6)/.4);
      const track=still?0:distance*length*duration*speed;
      move(ties,-(track%29),0);
      move(verge,-(track*1.12%480),0);
      for(const {node,r} of wheels)node.setAttribute('transform',`rotate(${(track/r*180/Math.PI%360).toFixed(2)})`);
      move(rod,5*Math.sin(track/18),-5*Math.cos(track/18));
      move(station,Math.max(0,(stops+.5-section)*1040),0);
      move(train,238,225+.61*Math.sin(track/14)*(1-end));
    };
  }

  function construction(){
    const steel='#354960',amber='#f7ad2f',dark='#a85933';
    const floor=(lobby=false)=>box(-80,0,160,30,1,'#ce6749')+box(-76,3,152,25,1,'#ef9464')+
      all(5,j=>lobby&&j===2?box(-12,4,24,26,1,steel)+box(-9,7,18,23,1,'#266484')+
        line('M0 7v23M-3 21h6',cream,1.6):group(j*30-71,4,box(0,0,22,22,1,cream)+box(2,2,18,18,1,'url(#glass)')+
        path('M2 2H18L2 17Z','#a2e3f2')+line('M11 2v18M2 9h18','#d2f0ef',1.3)+box(0,20,22,3,1,'#a7523b')))+
      box(-83,-1,166,4,1,steel)+box(-83,-2,166,2,1,'#8798ab');
    const roof=box(-83,-4,166,7,1,steel)+box(-77,-9,154,5,1,'#e69964')+
      box(-70,-15,29,8,1,'#566c84')+line('M-66-11h21','#bbcdd6',2);
    const cone=group(0,0,path('M-12 0L-3-30H3L12 0Z','#f7612c')+line('M-5-18H5M-8-9H8',cream,5)+box(-15,-3,30,5,2,steel));
    return sky()+gulls(33,123,.65,'#315f7a')+
      all(18,i=>group(i*30,105+(i*47%80),box(0,0,40,156,1,'#b2d5e0')+box(8,-6,18,9,1,'#b2d5e0')+box(12,-18,1,25,1,'#b2d5e0')))+
      all(10,i=>group(i*59-12,140+(i*47%72),box(0,0,64,124,2,'url(#city)')+box(12,-9,26,10,1,'#8abcc9')+
        box(0,0,6,120,1,'#73acbe')+all(6,k=>line(`M11 ${k*16+10}h13m4 0h13m4 0h14`,'#d1e6ec',9))))+
      all(11,i=>bush(i*54,244,.5+i%4*.13,'#5f9981'))+
      box(0,224,520,22,0,'#627e82')+all(30,i=>box(i*18,224,14,20,1,'#718d8e'))+
      box(0,242,520,68,0,'#ddb375')+box(0,278,520,40,0,'#596878')+all(13,i=>box(i*43,295,24,3,1,cream))+
      box(77,43,31,214,1,amber)+box(78,43,4,210,0,'#ffe07c')+all(8,i=>line(`M81 ${46+i*26}l23 24H81`,dark,4))+
      box(61,245,63,14,2,steel)+all(7,i=>line(`M${68+i*8} 247l-5 9`,gold,4))+line('M13 44L92 9 407 44',steel,2.5)+path('M77 44L92 6 108 44Z',amber)+
      box(10,36,501,17,2,amber)+all(21,i=>line(`M${10+24*i} 51l12-13 12 13`,dark,2))+
      line('M10 37H511','#ffe480',2)+circle(92,11,4,'#ec4544')+box(14,52,47,26,1,steel)+all(3,i=>box(16,53+i*8,42,3,1,'#58728a'))+box(104,52,40,41,3,amber)+box(108,56,32,23,2,steel)+
      path('M110 58H136L112 77H110Z','#77c2d4')+box(107,84,34,4,1,'#f49033')+
      box(165,256,180,8,1,steel)+box(341,249,170,9,1,'#b3764e')+box(341,245,170,6,1,'#ebbe79')+shadow(248,267,109)+
      all(6,i=>`<g class="qs-floor">${group(255,226-i*30,floor(i===0))}</g>`)+
      named('hoist',box(-17,45,34,10,2,steel)+circle(-10,51,4,amber)+circle(10,51,4,amber)+
        '<path class="qs-cable" stroke="#354960" stroke-width="2" fill="none"/>'+
        named('hook',line('M-58 21L0 0 58 21',steel,2)+box(-7,-8,14,13,3,amber)+
          line('M-6-6l4 9M1-6l4 9',steel,3))+
        named('load',floor())+named('lobby',floor(true)))+
      piece(1,group(255,226-150,roof))+group(39,269,cone)+group(153,274,cone,.85)+group(377,271,cone)+
      group(438,273,box(-24,-23,8,25,1,steel)+box(24,-23,8,25,1,steel)+box(-36,-26,78,14,1,cream)+
        all(5,i=>path(`M${-36+15*i}-12l8-14h8l-8 14Z`,'#fa633c')));
  }

  function build(find,query){
    const floors=query('floor'),hoist=find('hoist'),hook=find('hook'),load=find('load'),lobby=find('lobby'),cable=find('cable');
    return p=>{
      const i=Math.min(5,Math.floor(p*6)),f=p*6-i;
      const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x));
      const landing=226-i*30;
      const x=426-171*ease((f-.28)/.25)+171*ease((f-.83)/.1);
      const lifting=215-(215-76)*ease((f-.03)/.25);
      const y=lifting+(landing-76)*ease((f-.53)/.20);
      const height=y-21-(landing-76)*ease((f-.73)/.1)+(i<5?139*ease((f-.93)/.07):0);
      const delivery=171*(1-ease((f-.745)/.185));
      const attached=f<.73;
      move(hoist,x,0);move(hook,0,height);
      move(lobby,0,y);move(load,attached?0:426+delivery-x,attached?y:215);
      cable.setAttribute('d',`M-4 55V${height}M4 55V${height}`);
      lobby.style.opacity=i===0&&attached?'1':'0';
      load.style.opacity=(attached?i>0:i<5)?'1':'0';
      floors.forEach((node,n)=>node.style.opacity=n<i||n===i&&!attached?'1':'0');
    };
  }

  const popcorn=path('M-15 3C-22-2-17-12-10-10C-9-19 5-21 8-13C16-16 21-3 14 1C20 9 11 17 5 14C2 21-12 17-10 10Q-18 12-15 3Z','url(#butter)','#b76529',1.25)+
    path('M-16-4Q-16-11-9-9L-7-4Q-13-8-16-4M-6-10Q-6-18 2-15Q-4-14-5-7M6-10Q14-15 15-6Q9-12 6-7','white')+
    path('M-14 6Q-7 9-6 3Q-3 8 2 8Q-5 10 0 16Q-8 17-8 9Q-12 11-14 6M4 10Q9 10 9 2Q13 5 15 4Q15 13 6 13Z','#edab3e80')+
    path('M-9-2Q-3 0-4-8Q0-3 8-5L5 1Q9 7 2 6Q-6 8-5 3Z','#f7a82e')+
    path('M-4-2L0-1 3-4 4 0 1 4-4 1Z','#b85925')+oval(-1,3,3,1.6,'#ffdf58');
  const orbColors=[
    ['#ffb09c','#ff5c6a','#e5214d','#ae1245'],['#b4f7ff','#44ccff','#138aef','#1f47ba'],
    ['#fffcbb','#ffe242','#ffb314','#e77f16'],['#c8fff2','#36e2bf','#08b5a6','#05698b'],
    ['#f8caff','#cb8eff','#9748ee','#562ca4'],['#f1ff9e','#a4ed49','#61c833','#278d49'],
    ['#ffccf3','#ff88c9','#fb407d','#c12568'],['#ffedb2','#ffb347','#fd7939','#dd3024']
  ];
  function bouncing(seed,pop){
    const kernel=named('kernel',path('M-10-2Q-11-11 1-12Q13-12 10 1L3 11Q0 14-4 10Z','url(#honey)','#d26923',1.45)+
      path('M-7-5Q-6-11 3-10Q-5-7-5-2Z',cream)+path('M0 10L8-1Q3 4-5 4Z','#ca662371'))+named('popped',popcorn);
    const orb=i=>circle(0,0,18,`url(#ball${(i*5+seed)%8})`)+
      path('M-17-1Q-11 12 0 12Q11 12 17-2C14 22-13 24-17-1','#54136c16')+
      line('M-10 11A15 15 0 0 0 14 6','#faffff65',1.6)+
      path('M-15-4Q-9-22 10-12Q-4-14-8-2Z','#ffffff38')+
      group(-6.5,-9.5,oval(0,0,5.6,2.9,'#fffef6df'),1,-32)+circle(-11,-3,1.45,'#fff9');
    const total=pop?33:39;
    const tub=box(0,277,520,40,0,'#bc3140')+box(0,281,520,30,0,'#ea4742')+
      all(16,i=>path(`M${34*i} 279h17l${(8-i)*1.04} 32h-17Z`,cream))+
      box(0,280,520,7,0,'#88342d36')+box(0,274,520,7,3,'#fff6d5')+box(0,275,520,2,1,'#fff');
    return box(0,0,520,310,0,pop?'url(#theater)':'url(#arena)')+
      (pop?all(12,i=>path(`M${48*i-27} 0h24l${10-i*2} 310h-24Z`,'#fff8de60')):box(0,278,520,32,1,'#accaf82e'))+
      all(total,()=>named('contact',oval(0,0,15,3.6,pop?'#a7503060':'#1d437e44')))+
      all(total,i=>named('ball',pop?kernel:orb(i)))+(pop?tub:'');
  }

  function dynamics(nodes,pop,shadows,seed,duration){
    const cols=pop?17:13,base=pop?276:304;
    const balls=nodes.map((node,i)=>{
      const r=pop?13:18;
      const row=Math.floor(i/cols);
      const x=260+(i%cols-(cols-1)/2)*2*r+((row%2)-.5)*r;
      const y=base-r-row*r*Math.sqrt(3);
      return {node,shadow:shadows[i],x,y,x0:x,y0:y,r,vx:0,vy:0,spin:0,angle:0};
    });
    // Time controls the change of skin. Sound still supplies the kinetic energy.
    const kernels=pop?shuffle([...balls],randomSource(seed)):[];
    const warmup=Math.min(.12,5/duration);
    let cooked=0;
    function cook(progress){
      const u=clamp((progress-warmup)/(1-warmup));
      const target=progress<warmup?0:1+Math.floor((kernels.length-1)*(.72*u+.28*curve(u)));
      if(target===cooked)return;
      const hot=target>cooked;
      while(cooked!==target){
        const b=kernels[hot?cooked++:--cooked];
        b.node.classList.toggle('qs-hot',hot);
        b.r=hot?17:13;
      }
      stillTime=0;
      // Resizing can move the neighbors even in a quiet pile or on restore.
      for(let i=0;i<3;i++)integrate(0,0);
    }
    // Unit-mass disks exchange momentum along the contact normal. Friction
    // along the tangent turns a grazing hit into spin on both pieces.
    function collide(a,b){
      const dx=b.x-a.x,dy=b.y-a.y,gap=a.r+b.r;
      if(Math.abs(dx)>=gap||Math.abs(dy)>=gap)return;
      const distance=Math.sqrt(dx*dx+dy*dy);
      if(distance>=gap)return;
      const nx=distance?dx/distance:1,ny=distance?dy/distance:0;
      const overlap=(gap-distance)*.5;
      a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
      const vx=b.vx-a.vx,vy=b.vy-a.vy;
      const normal=vx*nx+vy*ny;
      if(normal>=0)return;
      const rebound=normal < -55?(pop?.75:.87):0;
      const impulse=-normal*(1+rebound)*.5;
      const slip=vy*nx-vx*ny-a.spin*a.r-b.spin*b.r;
      const friction=clamp(-slip/6,-.14*impulse,.14*impulse);
      const ix=nx*impulse-ny*friction,iy=ny*impulse+nx*friction;
      a.vx-=ix;a.vy-=iy;b.vx+=ix;b.vy+=iy;
      a.spin-=2*friction/a.r;b.spin-=2*friction/b.r;
    }
    // The microphone supplies the only external impulse. No sound means gravity and
    // inelastic collisions can only dissipate energy, even in a crowded pile.
    function integrate(dt,volume){
      for(const b of balls){
        if(b.y>=base-b.r-.6&&b.vy>=-90&&volume>.009){
          const speed=Math.sqrt(2*955*(base-35)*volume);
          b.vy=-speed*(.91+.38*Math.random());
          b.vx=clamp(b.vx+(Math.random()-.5)*speed*.83,-430,430);
        }
        b.spin*=1-.54*dt;
        b.vy+=955*dt;
        b.x+=b.vx*dt;b.y+=b.vy*dt;
      }
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<balls.length;i++){
          const a=balls[i];
          for(let j=i+1;j<balls.length;j++)collide(a,balls[j]);
          if(a.x<a.r||a.x>520-a.r){
            a.vx=(a.x<a.r?1:-1)*Math.abs(a.vx)*.76;
            a.x=clamp(a.x,a.r,520-a.r);
          }
          if(a.y<a.r){a.y=a.r;a.vy=Math.abs(a.vy)*.62}
          if(a.y>=base-a.r){
            a.y=base-a.r;
            if(a.vy>0)a.vy=a.vy>55?-a.vy*.52:0;
            const slip=(a.vx-a.spin*a.r)/3;
            a.spin=(a.spin+2*slip/a.r)*.91;
            a.vx=(a.vx-slip)*.96;
          }
        }
      }
    }
    let stillTime=0;
    return (level,dt,reduced,progress)=>{
      if(pop)cook(progress);
      const power=clamp((level-.055)/.945)**1.55;
      if(!reduced){
        if(power>.009)stillTime=0;
        if(stillTime>=.16)return;
        let remaining=Math.min(dt,.065);
        while(remaining>0){
          const step=Math.min(1/115,remaining);
          integrate(step,power);remaining-=step;
        }
        // Observe a sustained rest so a ball never sleeps at the top of its arc.
        if(power<=.009&&balls.every(b=>Math.abs(b.vx)<3&&Math.abs(b.vy)<12))stillTime+=dt;
        else stillTime=0;
      }else stillTime=0;
      balls.forEach((b,i)=>{
        if(reduced){b.x=b.x0;b.y=b.y0-power*(100+i*7%56)}
        if(pop&&!reduced)b.angle=(b.angle+b.spin*dt*180/Math.PI)%360;
        move(b.node,b.x,b.y,b.angle);
        const contact=clamp(1-(base-b.y-b.r)/38);
        if(contact>0)move(b.shadow,b.x,base,0,contact.toFixed(2));
        b.shadow.style.opacity=contact.toFixed(2);
      });
    };
  }

  function volcano(){
    const plume=all(8,i=>motion('smoke',circle(257,103,16+i*1.6,'#745168')+
      circle(239,98,13,'#835973')+circle(271,97,16,'#9b6a72')+
      path('M222 96Q228 117 253 107Q275 121 287 97Q282 122 262 118Q221 122 222 96','#573f58'),-i*.58));
    const spray=all(27,i=>group(260,110,group(0,0,
      motion('ember',oval(0,0,i%4+2,i%4+6,i%2?'#fff688':'#ff5c19'),-(i*.32%1.5)),.65+i%5*.15,-76+i*5.8)));
    const sky=box(0,0,520,310,0,'url(#dusk)')+sunDisk(403,119,58)+
      path('M0 57Q33 46 61 51Q72 30 93 42Q133 21 157 59L207 65H0ZM520 62Q483 51 457 72Q440 68 421 85L361 91H520Z','#ffdfa35a')+
      box(57,76,121,3,1,'#fff0bf5c')+box(427,101,102,4,2,'#fff0bf88')+
      path('M0 116L30 128 68 116 106 160 137 160 191 181 362 174 416 154 447 130 469 139 520 93V212H0Z','#d77371')+
      path('M0 143L71 168 98 149 157 186 193 191 423 192 471 147 520 161V211H0Z','#a04e68')+
      path('M0 164L98 197 127 182 176 203 326 199 436 191 520 164V212H0Z','#77375b')+
      box(0,207,520,108,0,'url(#water)')+
      motion('reflection',all(36,i=>box(i*107%520-20,210+i*49%85,10+i*17%56,2,1,i%2?'#77325e85':'#ffd491a1'))+
        all(13,i=>box(398+i*7%35,210+i*4,18+i*23%53,1.7,1,'#ffe692aa')))+
      named('heat',box(0,0,520,310,0,'#be1e3b33')+halo(255,95,149,'#ff6a32'));
    const rock=shadow(262,257,197)+
      path('M39 254L79 238 117 213 134 212 185 155 208 110 221 106 299 106 315 114 339 158 365 179 384 207 435 231 486 258Q240 274 39 254Z','url(#basalt)')+
      path('M39 254L79 238 117 213 134 212 185 155 208 110 232 112 199 183 178 189 144 238 140 228 94 256Z','#984662')+
      path('M80 238L112 214 135 213 185 155 211 108 188 167 141 219 120 217Z M170 220L205 154 194 188Z M221 136L241 113 210 171Z','#ef7452')+
      path('M296 111L313 113 339 158 365 179 384 207 435 231 486 258 429 250 390 228 408 244 336 207 345 214 306 167Z','#ac4e5c')+
      path('M303 115L314 114 341 157 365 177 384 207 435 231 388 215 372 202 342 179 351 187 326 167Z','#f6884d')+
      path('M227 117L248 109 222 205 185 233 202 211 175 223ZM273 109L302 128 309 168 368 231 318 206 354 245 283 218Z','#4a294b')+
      path('M195 201L172 234 231 208 209 227 266 197 314 226 297 205 376 238 358 216 428 258 88 255 145 232 139 247Z','#402443')+
      all(24,i=>group(112+(i*47%285),234+(i*13%24),path('M-13 6L-8-2 2-6 7-5 14 6Z',i%3?'#321f3c':'#4a2549')+
        path('M-13 6L-8-2 2-6-2 0Z','#af495294'),.39+(i%4)*.27));
    // The liquid front follows the slope down a main gully and two side channels.
    const flow='M213 110H308Q308 122 318 135L325 150 343 168 348 178 356 190 373 200 378 213 406 235 368 219 364 206 344 197 339 175 319 157 315 147 292 133 303 167 311 173 316 190 307 184 298 169 286 160 280 139 272 136 274 154 291 185 285 200 291 214 315 227 325 243 355 254 301 248 289 234 270 228 248 223 239 244 202 249 175 243 222 234 230 209 253 201 263 185 251 172 244 149 236 168 212 182 191 215 171 217 183 208 201 181 223 162 229 142 215 141 197 166 180 174 176 190 164 209 143 218 122 242 108 244 134 210 154 203 168 173 193 159 207 126Z';
    const channel='M261 114Q255 132 264 160L277 184 269 204 275 217 297 230 307 241M257 207L241 215 229 239 210 241M222 116L194 160 173 172 161 206 140 215M285 113L314 134 324 152 344 170 349 192 368 203 378 219';
    const rivers=`<clipPath id="stream"><path d="${flow}"/></clipPath><g clip-path="url(#stream)">`+
      named('spill',path('M86-85H430V249Q376 276 345 259T282 264Q264 290 240 267T194 265Q160 282 86 261Z','url(#lava)')+
        line('M95 260Q148 279 193 260Q221 245 243 266T283 260Q314 244 348 258T418 255','#ffe45e',5)+
        all(20,i=>oval(127+i*41%266,244-i*11%150,1.6+i%3,2+i%5,'#fffaa67d')))+
      named('streak',line(channel,'#ffe560',3.8))+'</g>';
    const crater=oval(260,110,54,12,'#a94141')+oval(260,110,48,9,'#68253a')+
      named('intact',named('glow',halo(260,98,80,'#ff6a32'))+
        named('magma',path('M216 111Q224 106 260 106T304 111Z','url(#magma)')+
          all(7,i=>named('bubble',circle(0,0,1,'#ff9821')+
            circle(-.03,-.14,.87,i%2?'#ffca32':'#ffb520')+oval(-.31,-.52,.34,.19,'#fff7a3')))+
          oval(260,110,44,6,'#ffaf21')+oval(259,110,35,4,'#ffdd34')+
          line('M239 111Q258 114 277 111','#fff59b',2.4)+
          all(5,()=>named('spit',oval(0,0,2.2,3.2,'#ffde47'))))+
        path('M206 110Q212 123 260 123Q305 123 314 110Q298 117 260 116Q225 117 206 110Z','#bc4740'));
    const eruption=named('disaster',halo(256,102,156,'#ff6a32')+
      motion('jet',
        path('M206 113C188 79 160 81 125 101C137 69 180 57 222 82Q202 40 177 39Q223 35 240 72C223 14 248 7 253 31Q256 55 263 57C275 37 315 9 329 24Q338 35 308 49L285 85C340 40 384 64 398 93Q331 73 313 114Q262 129 206 113Z','url(#lava)')+
        path('M222 108Q214 88 190 81Q239 86 247 99Q234 77 242 64Q260 89 271 72Q285 57 290 56L275 102Q303 75 346 76Q303 92 299 110L262 122Z','#ffed59')+
        path('M236 111Q255 110 252 92L265 101L277 88L274 107L291 104L258 125Z','#fffbc5'))+spray);
    const palm=(x,y,k,angle)=>group(x,y,path('M-7 0Q-3-80 2-95Q4-70 6 0Z','#241f3f')+
      all(7,i=>group(0,-90,path('M0 0Q25-42 73-5L60-7 59-12 55-7 43-7 40-16 39-8Q19-9 0 0','#241f3f'),i%2?.76:1,i*51-19)),k,angle);
    const shore=mirrored(i=>path('M0 233L44 262 85 260 160 290 218 310H0Z','#2e2042')+
      palm(8,287,i?.84:1.05,15)+palm(63,293,i?.52:.36,8)+
      all(9,j=>leaf(20+j*14,309,-54+j%3*44,1.62-.11*j,'#181933')));
    return sky+named('plume',plume)+named('cone',rock+crater+rivers+eruption)+shore;
  }


  function boil(find,query){
    const cone=find('cone'),heat=find('heat'),glow=find('glow');
    const surface=find('magma').firstElementChild,bubbles=query('bubble'),droplets=query('spit');
    return (pressure,t,erupted,still)=>{
      const r=erupted?1:pressure;
      const tremor=still||erupted?0:curve((r-.56)/.44);
      // Jitter only the mountain. Keep the horizon, palms and water steady.
      const dx=Math.sin(t*53)+.51*Math.sin(t*78+.7);
      const dy=Math.cos(t*39)+.55*Math.sin(t*62);
      move(cone,tremor*dx*2.85,tremor*dy*1.7,tremor*dx*.19);
      heat.style.opacity=r;
      if(erupted)return;
      const rise=r*r*26;
      const boil=1.5+r*5;
      const y=104-rise+Math.sin(t*6)*boil*.44;
      glow.style.opacity=.29+r*.7;
      surface.setAttribute('d',`M216 111Q225 ${y+9} 239 ${y+2}Q256 ${y-11} 278 ${y+1}T304 111Z`);
      bubbles.forEach((bubble,i)=>{
        const x=(i-3)*10.65;
        const cycle=t*(3.5+i*.39)+i*2.7;
        const size=(.45+.55*Math.cos(x/29))*(3.4+8*r+boil*.65*Math.sin(cycle));
        move(bubble,260+x+Math.sin(cycle*.52)*2.1,108-rise*(1-x*x/1536),0,size.toFixed(2));
      });
      droplets.forEach((drop,i)=>{
        const f=(t*(.83+.09*i)+i*.61)%1;
        const leap=4*f*(1-f);
        const h=leap*(8+22*r+i%3*6);
        move(drop,237+11*i+f*(i%2?11:-8),106-rise*.91-h,0,leap*(.55+r));
        drop.style.opacity=curve((r-.12)/.58);
      });
    };
  }

  function balloon(){
    // A full panel of travel returns to the same edge, with no reversal.
    const loop=(scene,layer)=>named(layer,scene+group(520,0,scene));
    const bank=(c,y)=>group(0,y,path('M0 211C22 211 24 185 48 190C70 150 122 163 135 202Q177 185 198 218Q229 203 253 245Q269 213 298 218Q316 179 353 193C370 139 424 138 442 178Q480 164 493 199Q501 211 520 211V346H0Z',c));
    return box(0,0,520,310,0,'url(#lilac)')+halo(86,83,107,'#fdf4aa')+circle(85,82,34,'#fff7d8')+
      loop(cloud(68,108,.95)+cloud(404,53,.77)+cloud(252,81,.45),'high-clouds')+
      all(20,i=>motion('twinkle',star(17+i*71%509,18+i*37%190,4+i%4,i%3?'#ffffffdd':'#ffedac'),-.42*i))+
      loop(bank('#ffe6da',0),'far-bank')+
      loop(bank('#ecdaf8',47),'mid-bank')+
      loop(bank('#fff8ef',94),'near-bank')+
      named('intact',named('float',
        '<path class="qs-string" fill="none" stroke="#745790" stroke-width="2.7"/>'+
        group(260,245,named('inflate',
          path('M0 0C-45-2-111-71-111-130C-111-268 111-268 111-130C111-71 45-2 0 0Z','url(#rubber)','var(--qs-edge)',2)+
          path('M0-8L-12 10Q-15 14-9 14H9Q16 14 12 10Z','var(--qs-color)','var(--qs-edge)',2)+
          box(-7,-4,14,6,3,'var(--qs-edge)')+
          path('M-95-98Q-4 33 100-113Q79-32 0-6Q-55-15-95-98','#43144124')+
          path('M-99-149Q-74-246 30-221C-4-203-69-198-99-149','#ffffff26')+
          line('M-80-152Q-73-185-41-199','#fffc',14)+circle(-83,-128,6,'#fff9')+
          line('M79-79Q98-108 96-141','#ffe3c77a',5)+circle(69,-65,2.8,'#ffebe699')))))+
      named('flash',group(260,137,all(14,i=>group(0,0,box(-3,-116,6,19,3,i%2?'#fff5ab':'var(--qs-color)'),1,i*360/14))+
        path('M-63-24-20-24 5-75 24-24 77-36 42 8 68 49 10 38-27 85-36 32-90 31-52 7Z','#fff8cb','white',6)))+
      named('bits',all(21,i=>group(260,132,group(0,0,motion('burst',path('M-8-3L-3-12 14-10 11-2 0 3Z',i%3?'var(--qs-color)':'#fff9e9'),i%4*.028),1+(i%3)*.24,i*137))));
  }


  function tower(seed){
    const colors=['#e9674f','#ffa837','#448cd8','#24ac96','#886ac4','#ef6290'];
    const pane=group(0,0,box(-94,-85,188,203,14,'#d08b58')+box(-88,-79,177,193,10,'#ffebbb')+
      box(-78,-69,156,171,8,'url(#sky)')+cloud(22,-17,.6)+cloud(-61,17,.57)+
      all(6,i=>pine(-71+i*27,102,.47+i%3*.2,i%2?'#61ab99':'#82c498'))+
      box(-2,-74,6,176,2,cream)+box(-77,1,156,6,2,cream)+box(-99,104,198,12,4,cream)+
      path('M-72-69L-3-69-72 66Z M6-69H47L-69 101H-76Z','#ffffff26'));
    const teddy=group(459,186,
      oval(0,24,31,6,'#6833312e')+all(2,i=>group(i?17:-17,-30,circle(0,0,9,'#ba7340')+circle(0,0,5,'#f7b674')))+
      oval(0,4,18,21,'#c27b4a')+oval(0,6,13,14,'#f7c37f')+oval(0,-18,24,20,'#d58b4e')+
      oval(0,-11,11,9,'#fbd398')+circle(-10,-20,2.4,ink)+circle(10,-20,2.4,ink)+oval(0,-14,4,3,ink)+
      line('M0-12v3l-3 1m3-1 3 1',ink,1.3)+box(-14,-1,28,6,3,'#f75044')+
      all(2,i=>group(i?1:-1,0,oval(i?18:-18,7,6,10,'#bf7842')+circle(i?15:-15,19,10,'#d88e4b')+circle(i?15:-15,20,7,'#efbd82'))));
    const shelf=group(435,106,box(-50,-24,117,12,2,'#ad734c')+box(-51,-25,120,7,2,'#ffbb77')+
      all(3,i=>group(-44+i*15,-25,box(0,-48+i*6,14,48-i*6,2,colors[(i+2)%6])+box(1,-41+i*6,12,3,1,cream)+box(2,-10,10,3,1,cream)))+
      group(1,-25,box(0,-42,11,42,2,colors[0]),1,14)+box(28,-50,28,25,4,colors[1])+star(42,-38,10));
    return box(0,0,520,310,0,'url(#room)')+all(20,i=>box(28*i,0,12,260,0,'#fff2d853'))+group(36,100,pane)+shelf+
      box(0,221,520,18,1,'#e8a976')+box(0,219,520,5,1,cream)+
      box(378,205,172,32,5,'#cc7842')+box(371,201,165,10,3,'#edac6d')+box(390,215,97,27,2,'#df9256')+circle(440,225,5,'#a35f43')+teddy+
      group(74,188,box(-23,13,46,5,2,'#8c5434')+path('M-19 15H19L25-13H-25Z','#ec7f59')+box(-29,-15,58,7,3,'#b65c44')+
        leaf(0,-15,-49,1.38,'#57834d')+leaf(1,-15,24,1.63,'#328560')+leaf(5,-15,61,1.26,'#67a84e')+leaf(0,-15,-8,1.25,'#75b84f'))+
      path('M0 61L223 237H325L0 104Z','#fff7cf40')+box(0,238,520,72,0,'url(#table)')+
      all(19,i=>box(61*i%500,244+i*13%65,i*23%51+15,2,1,'#c0764238'))+
      path('M99 250L-8 297H33L140 250ZM150 250L42 300H126L234 250Z','#fff2b746')+shadow(260,278,114)+
      all(11,i=>{
        const c=colors[(i+seed)%colors.length];
        // Alternating faces show the long and short edges of the wood.
        const pieces=i%2?1:3,width=132/pieces;
        return named('block',group((seed*(i+1)%17-8)*.82,0,all(pieces,j=>group(-66+j*width,0,
          path(`M0-19L5-23H${width+4}L${width-1}-19Z`,c)+path(`M0-19L5-23H${width+4}L${width-1}-19Z`,'#fff6')+
          path(`M${width-1}-19l5-4v18l-5 5Z`,c)+path(`M${width-1}-19l5-4v18l-5 5Z`,'#4323415c')+
          box(0,-19,width-1,19,2,c)+box(0,-19,width-1,19,2,'url(#polish)')+
          line(`M2-17H${width-4}`,'#ffffff87',1.3)+
          (pieces===1?line('M4-12C31-4 43-16 79-11S113-14 127-12M4-6Q37-2 57-7M83-6Q95-1 122-7','#7d393631',1.3):
          line('M4-5Q13-17 37-10M10-5Q22-12 36-6','#6934412e',1.4))))));
      });
  }


  function constellations(seed){
    const random=randomSource(seed);
    // Keep each complete figure in open sky, clear of the moon and peaks.
    // Pick a composition before varying the pose and order of the figures.
    const layouts=[
      [[20,18,120,126],[139,18,241,118],[264,17,351,108],[368,23,423,114]],
      [[22,24,128,122],[145,17,270,60],[150,78,228,138],[286,21,420,106]],
      [[22,22,163,70],[31,86,159,129],[181,19,263,114],[287,22,422,113]]
    ];
    const slots=layouts[Math.floor(random()*layouts.length)];
    const shapes=shuffle([
      [[30,66],[63,59],[93,75],[128,74],[146,108],[101,124],[93,75]],
      [[303,56],[336,33],[348,61],[388,50],[407,78]],
      [[168,92],[197,119],[222,137],[243,114],[215,74],[202,35],[145,30],[168,92],[215,74]],
      [[306,133],[335,121],[355,98],[399,116],[435,98]],
      [[0,53],[23,48],[50,12],[76,28],[56,51],[23,48]],
      [[4,33],[34,12],[50,37],[84,39],[100,66],[63,78],[50,37]]
    ],random);
    return shuffle(slots.map(([x0,y0,x1,y1],i)=>{
      const angle=(random()-.5)*.8,c=Math.cos(angle),s=Math.sin(angle);
      const points=shapes[i].map(([x,y])=>[x*c-y*s,x*s+y*c]);
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const left=Math.min(...xs),top=Math.min(...ys);
      const width=Math.max(...xs)-left,height=Math.max(...ys)-top;
      const scale=Math.min((x1-x0)/width,(y1-y0)/height)*(.84+random()*.16);
      const dx=x0+random()*(x1-x0-width*scale),dy=y0+random()*(y1-y0-height*scale);
      return points.map(([x,y])=>[Math.round(dx+(x-left)*scale),Math.round(dy+(y-top)*scale)]);
    }),random);
  }

  function stars(seed){
    const patterns=constellations(seed);
    const ridge=path('M0 156L29 172 91 139 117 162 131 157 159 186 186 162 219 183 267 127 279 134 283 132 331 173 366 141 390 160 431 139 468 159 520 179V237H0Z','url(#ridge)')+
      path('M267 127L216 187 243 172 246 164 264 160 269 149 291 179 300 176 334 192 284 138ZM95 145L53 186 90 166 94 162 115 186Z M366 141L344 177 362 167 360 174 388 169Z','#423a80')+
      path('M267 127L219 183 243 165 247 167 266 144 268 155 274 152 293 165 288 154 320 167 283 132 279 134Z M91 139L51 160 75 154 71 162 89 149 102 158 94 148 108 154Z M366 141L343 162 362 153 370 158 373 153 390 161Z M431 139L402 155 426 148 431 153 438 148 459 156Z','#bedaff')+
      path('M267 127L258 151 247 167 243 165 219 183Z M279 134L288 154 294 162 268 147Z M91 139L89 149 71 162Z','#84a2e5')+
      path('M0 185L61 200 114 181 161 205 182 201 207 181 254 206 291 177 322 193 371 175 408 180 455 168 520 193V232H0Z','#34357b')+
      path('M0 198L86 216 118 203 192 213 225 205 288 216 367 192 398 208 520 173V228H0Z','#232557');
    const moon=halo(462,47,67,'#abeaff')+halo(462,47,35,'#ffeb98')+
      path('M467 24A23 23 0 1 0 480 53Q446 56 467 24','#fff8cb');
    const glow=motion('aurora',
      path('M-40-25C62 128 94-50 256 97S431 4 586 98V180C444 75 352 268 223 138S6 202-40 76Z','url(#aurora)')+
      path('M-43 55C74 198 181 53 270 49S473 61 580 4V-30C410-11 303-65 209 20S32 93-43 8Z','url(#northern)')+
      all(26,i=>{
        const x=36+i*15,y=108+Math.sin(i*.28)*45;
        return path(`M${x} ${y-108}l8 105-7 -11Z`,'#aaffee0d');
      }));
    // Local pseudo-random stars avoid repeating rows and keep board previews stable.
    const sky=all(226,i=>{
      const r=Math.sin(seed%500+i*111.54)*381.9;
      const v=Math.sin(i*9.27+39)*3543;
      const x=(r-Math.floor(r))*520,y=(v-Math.floor(v))*206;
      return i%14?circle(x,y,.37+(i%6)*.124,i%3?'#d9edff9c':'#fff4bbc9'):
        motion('twinkle',star(x,y,i%5+1.75,i%3?'#a7e4ff':'#fff6bd'),-i*.43);
    })+motion('meteor',path('M419 8L330 44 328 40Z','#fff9')+star(330,42,7,'white'));
    const lake=box(0,224,520,86,0,'url(#lake)')+
      path('M151 224L189 252 210 241 263 274 294 243 315 255 408 224Z','#40428879')+
      path('M10 224Q90 256 202 246L175 259 194 263 52 295H0ZM324 230L438 271 323 294 520 289V224Z','#201c5670')+
      motion('reflection',all(59,i=>box((i*113)%511,225+(i*47)%85,10+i*19%54,1+i%2,1,i%2?'#98f3ee5e':'#44378e65'))+
        all(18,i=>box(311+Math.cos(i*3)*17,224+i*4,9+i*17%43,1.7,1,'#ffc7eb7a')));
    const banks=mirrored(i=>path('M0 171Q65 209 198 222Q48 224 0 254Z','#15264b')+
      all(14,j=>pine(j*13,225,.17+(13-j)*.042+.13*Math.cos(j*5+i),'#14264d'))+
      path('M0 223Q99 294 193 310H0Z','#0d1438')+
      all(i?7:5,j=>pine(j*17,286,1.31-j*.17+.28*Math.sin(i+j),'#0b1337')));
    const camp=path('M0 264L88 260 145 269 210 282 247 304 281 311H0Z','#111638')+
      group(138,265,halo(0,-10,53,'#ffc555')+
        path('M-51 5L-29-32 17-37 49 8 14 12Z','#de663c')+
        path('M-51 5L-29-32 17-37-13 9Z','#f6934f')+
        path('M-13 9L17-37 48 8 13 11Z','#ffdf76')+
        path('M2 9L17-20 30 10Z','#b84140')+
        line('M-27-33L17-38 51 10M17-38L-13 10','#ffc36c',2)+
        line('M-29-32L-66 7M17-38L62 9','#bb859e',1.5)+
        line('M-46 7L14 13 47 10','#412145',3))+
      group(194,279,halo(0,-5,17,'#ffc555')+box(-3,-11,6,10,2,'#fff59d')+box(-4,-12,8,3,1,ink)+box(-4,-3,8,3,1,ink))+
      all(12,i=>leaf(i*18,310,36*Math.cos(i*21),.38+i%4*.31,'#0c1130'));
    let index=0;
    const count=patterns.reduce((n,points)=>n+points.length,0);
    const lines=patterns.map(points=>points.map(([x,y],i)=>{
      const [a,b]=points[i-1]||[x,y];
      const segment=i?`<path pathLength="1" d="M${a} ${b}L${x} ${y}" stroke="#d8efffbb" stroke-width="1.6"/>`:'';
      return piece(++index/count,segment+group(x,y,motion('twinkle',halo(0,0,19,'#abeaff')+
        circle(0,0,6,'#ceebff35')+star(0,0,i%2?11:9,'#fff6bf')+circle(0,0,2.8,'white'),-i*.37)));
    }).join('')).join('');
    return box(0,0,520,310,0,'url(#night)')+glow+sky+moon+ridge+lake+banks+camp+named('stars',lines);
  }


  const scenes={mysteryegg:egg,beehive:hive,allaboard:train,constructionsite:construction,chickencoop:coop,
    bouncingballs:bouncing,volcano,balloon,wobblytower:tower,constellations:stars};
  const palettes={
    city:['#93bfce','#6592ae'],
    alpine:['#a1d9f3','#789ec0','#4b7d8b'],subway:['#101528','#233352','#112338'],
    sand:['#52cddd','#ffffcc','#ffe7a4'],seaside:['#ee95a2','#ffe2a6','#5293ba'],bay:['#ffb284','#996f96','#45648d'],
    forestLight:['#6fcba3','#fcf6ac','#8bd88b'],bark:['#30474e','#614147','#382c44'],
    moss:['#cef06d','#8bbd52','#45835b'],nectar:['#ffbd62','#ffed99','#fff4c9'],
    wax:['#b3491f','#c86526','#ea8f32'],
    sky:['#79c9f6','#d2f6ff','#fff8de'],grass:['#c2e88b','#85cd6a'],
    shell:['#fffef5','#f1eaff','#cab2ea'],honey:['#fff45c','#ffbc21','#ff9505'],
    hen:['#fffefa','#fffdf3','#f7dcc5'],chick:['#fff7a4','#ffe16b','#ffbc45'],
    boiler:['#2e5064','#67879d','#334458','#263547'],glass:['#487795','#356084'],
    magma:['#ff7c19','#ffc52d','#ffdf52'],basalt:['#983749','#6e2e51','#311f39'],dusk:['#713277','#ff7f60','#ffb657','#ffd888'],water:['#ff9e67','#863461'],lava:['#ff6b22','#ff481e','#ffbb1a'],
    lilac:['#9697ed','#fac5eb','#fff1cb'],rubber:['color-mix(in srgb,var(--qs-color),white 63%)','color-mix(in srgb,var(--qs-color),white 23%)','var(--qs-color)'],
    polish:['#ffffff35','#ffffff00','#56183724'],room:['#ffe7b8','#ffd4a0'],table:['#f4b47e','#ffdb9f'],
    night:['#080c32','#24307d','#8855ba','#ff8ba6','#ffcb8a'],lake:['#fe9fbc','#6572d4','#191959'],
    ridge:['#ae89de','#424287'],northern:['#8be2ff00','#68a7ff33','#cfb7f172'],
    aurora:['#84f9e000','#66fbcd83','#c58cff00'],arena:['#ecf5ff','#fcfeff','#dbeaff'],
    butter:['#fffef6','#fffae1','#ffd16a'],theater:['#ffcFA1','#fff0cf','#ffb163']
  };
  function move(node,x,y,angle=0,scale=1){
    node.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(${scale})`);
  }
  let serial=0;
  function create(tile,type,seed,duration=90){
    const svg=tile.querySelector('.qs-art'),pop=tile.dataset.tileSkin==='bouncingballs-popcorn';
    const prefix='qs'+(++serial)+'-';
    const scene=scenes[type](seed,pop);
    const halos=['#ffeb98','#ffc555','#ff6a32','#abeaff','#97ebeb','#fdf4aa'];
    const defs=halos.filter(c=>scene.includes('halo'+c.slice(1))).map(c=>fade(c)).join('')+Object.entries(palettes).filter(([name])=>scene.includes('url(#'+name+')'))
      .map(([name,colors])=>gradient(name,colors,['rubber','butter','shell','chick','hen'].includes(name))).join('')+
      (type==='bouncingballs'&&!pop?orbColors.map((colors,i)=>gradient('ball'+i,colors,true)).join(''):'');
    svg.innerHTML=(`<defs>${defs}<clipPath id="frame"><rect width="520" height="310" rx="16"/></clipPath></defs><g clip-path="url(#frame)">${scene}</g>`)
      .replaceAll('url(#','url(#'+prefix).replaceAll(' id="',' id="'+prefix);
    const find=cls=>svg.querySelector('.qs-'+cls),query=cls=>[...svg.querySelectorAll('.qs-'+cls)];
    const steps=[...svg.querySelectorAll('[data-step],[data-until]')];
    const fallen=[[253,296,0],[114,296,-1],[402,296,1],[186,275,2],[339,275,-4],
      [77,259,-17],[442,259,18],[255,256,-2],[145,237,9],[418,234,-5],[284,234,-5]];
    let wasFailed=false;
    function tumble(el,i,animate){
      const [x,y,angle]=fallen[i];
      const old=el.transform.baseVal;
      if(animate&&old.numberOfItems){
        // Fall away from the stack with a small bounce on contact.
        const {e:left,f:top}=old.getItem(0).matrix;
        const turn=(x-260)*.19;
        const pose=(x,y,a)=>({transform:'translate('+x+'px,'+y+'px) rotate('+a+'deg)'});
        el.animate([
          {...pose(left,top,0),offset:0,easing:'cubic-bezier(.36,.02,.72,.45)'},
          {...pose(x,y,angle+turn*.28),offset:.68,easing:'ease-out'},
          {...pose(x+turn*.17,y-8-i,angle-turn*.4),offset:.82,easing:'ease-in'},
          pose(x,y,angle)
        ],{duration:485+i*46,delay:i*17,fill:'backwards'});
      }
      move(el,x,y,angle);
    }
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let prior=-1;
    const bees=query('bee'),birds=query('bird'),blocks=query('block');
    const ride=type==='allaboard'&&travel(find,query,seed,duration,prefix);
    const lift=type==='constructionsite'&&build(find,query);
    const bounce=type==='bouncingballs'&&dynamics(query('ball'),pop,query('contact'),seed,duration);
    const pollinate=bees.length&&apiary(bees);
    const stroll=birds.length&&flock(birds,query('bird-shadow'));
    const rumble=type==='volcano'&&boil(find,query);
    const inflate=find('inflate'),float=find('float'),cord=find('string');
    return function draw(p,risk,level,dt,time,failed){
      const still=reduce.matches,t=still?0:time;
      svg.classList.toggle('qs-failed',failed);
      if(prior!==p){
        for(const node of steps)node.classList.toggle('qs-visible',node.hasAttribute('data-step')?p>=+node.dataset.step:p<+node.dataset.until);
        if(type==='mysteryegg'){
          svg.classList.toggle('qs-hatched',p>=1);
          svg.classList.toggle('qs-ready',p>.75&&p<1);
        }
        if(ride)ride(p,still);
        if(lift)lift(p);
        prior=p;
      }
      if(bounce)bounce(level,dt,still,p);
      if(pollinate)pollinate(t);
      if(stroll)stroll(t);
      if(rumble)rumble(risk,t,failed,still);
      if(inflate){
        const wind=Math.sin(t*1.3);
        // Anchor the knot and the cord on the same axis at every size.
        move(float,0,Math.sin(t*1.8)*5);
        cord.setAttribute('d',`M260 245V262C${260+wind*8} 281 ${260-wind*8} 299 260 320`);
        inflate.setAttribute('transform',`scale(${.75+.25*risk})`);
      }
      blocks.forEach((el,i)=>{
        const offset=Math.sin(t*(1.4+p))*(1+p+5*risk)*i*.8;
        el.style.opacity=i<=2+p*8?'1':'0';
        if(failed){
          if(!wasFailed)tumble(el,i,!still);
        }else move(el,258+offset,275-20.8*i,offset*.055);
      });
      wasFailed=failed;
    };
  }
  window.TeacherTilesSoundArt={create};
})();
