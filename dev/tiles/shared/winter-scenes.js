/* Photorealistic winter scenes with lightweight, aligned animation overlays. */
(()=>{'use strict';
const tau=Math.PI*2,rand=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)},art=new Map();
function load(name){if(!art.has(name)){const image=new Image();const ready=new Promise(resolve=>{image.onload=()=>resolve();image.onerror=()=>resolve()});art.set(name,{image,ready});image.src='assets/themes/winter/'+name+'.webp?v=winter-4'}return art.get(name).ready}
function prepare(id){
 if(id.startsWith('outdoor-christmas-tree'))return load(id.endsWith('-day')?'outdoor-forest-day':'outdoor-forest');
 if(id.startsWith('menorah-window'))return load(id);
 if(id.startsWith('frosted-'))return load('frosted');
 return Promise.resolve();
}
function sceneImage(v){
 if(v.kind==='outdoor-christmas-tree')return art.get(v.dark?'outdoor-forest':'outdoor-forest-day')?.image;
 return art.get(v.kind==='frosted'?'frosted':v.id)?.image;
}
function placement(w,h,image){const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);return {scale,x:(w-image.naturalWidth*scale)/2,y:(h-image.naturalHeight*scale)/2}}
function circle(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
function forestFrame(g,w,h){
 const scale=Math.max(w/1600,h/900);
 // Preserve the star above the tree and the bank of snow underneath on widescreen boards.
 const top=Math.max((h-900*scale)*.45,-47*scale);
 g.translate((w-1600*scale)/2,top);
 g.scale(scale,scale);
}
function paint(g,w,h,v){
 g.save();g.fillStyle=v.bg;g.fillRect(0,0,w,h);
 const image=sceneImage(v);
 if(image?.naturalWidth){
  if(v.kind==='frosted'){
   g.drawImage(image,0,0,w,h);
   if(v.id!=='frosted-ice'){
    g.globalCompositeOperation='color';g.fillStyle=v.secondary;g.fillRect(0,0,w,h);
   }
  }else if(v.kind==='outdoor-christmas-tree'){
   forestFrame(g,w,h);
   g.drawImage(image,0,0,1600,900);
  }else{
   const p=placement(w,h,image);
   g.drawImage(image,p.x,p.y,image.naturalWidth*p.scale,image.naturalHeight*p.scale);
  }
 }
 g.restore();
}
// Uneven pockets of icy condensation advance at different speeds each time.
function frost(g,w,h,color='#f4fcff',progress=1,seed=0){
 const grow=Math.max(0,Math.min(1,progress));if(!grow)return;g.save();const opacity=g.globalAlpha,short=Math.min(w,h);
 for(let i=0;i<58;i++){
  const n=seed+i*17.3,edge=Math.floor(rand(n+7)*4),delay=rand(n+3)*.38,p=Math.max(0,Math.min(1,(grow-delay)/(1-delay)));if(!p)continue;
  const u=rand(n+41),travel=short*(.05+rand(n+21)*.19)*p,r=short*(.19+rand(n+31)*.26)*Math.sqrt(p);
  const x=edge===0?travel:edge===1?w-travel:u*w,y=edge===2?travel:edge===3?h-travel:u*h;
  const cloud=g.createRadialGradient(x,y,0,x,y,r);cloud.addColorStop(0,i%3?'#f5fcffe8':'#b9dfedbd');cloud.addColorStop(.4,'#e3f6ffb5');cloud.addColorStop(.78,'#d6eefc40');cloud.addColorStop(1,'#dcf5ff00');g.globalAlpha=opacity*(.32+.22*p);g.fillStyle=cloud;g.fillRect(x-r,y-r,r*2,r*2);
 }
 // Small angular shards overlap in uneven patches, growing inward from the rim.
 // Keep the central viewing area clearer; each shard develops from its base.
 g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<240;i++){
  const n=seed+i*23.71,edge=i%4,u=rand(n+8),inset=short*rand(n+14)*.23;
  const delay=inset/short*1.7+rand(n+19)*.19,p=Math.max(0,Math.min(1,(grow-delay)/.55));if(!p)continue;
  const x=edge===0?inset:edge===1?w-inset:u*w,y=edge===2?inset:edge===3?h-inset:u*h;
  const angle=[0,Math.PI,Math.PI/2,-Math.PI/2][edge]+(rand(n+30)-.5)*2,len=short*(.025+rand(n+51)*.1);
  g.save();g.translate(x,y);g.rotate(angle);g.lineWidth=Math.max(.5,short*.0012);
  for(let j=0;j<6;j++){
   const reach=Math.max(0,Math.min(1,p*1.5-rand(n+j+81)*.5));if(!reach)continue;
   const a=(rand(n+j*7)-.5)*1.8,root=rand(n+j+9)*len*.3,l=len*(.35+rand(n+j+13)*.65)*reach,width=short*(.0018+rand(n+j+20)*.003),dx=Math.cos(a)*l,dy=Math.sin(a)*l;
   g.globalAlpha=opacity*(.3+rand(n+j+67)*.35);g.fillStyle='#91c9df';g.beginPath();g.moveTo(root,0);g.lineTo(root+dx,dy);g.lineTo(root+dx*.35-width,dy*.35+width);g.closePath();g.fill();
   g.fillStyle='#f7feff';g.beginPath();g.moveTo(root,0);g.lineTo(root+dx,dy);g.lineTo(root+dx*.38+width,dy*.38-width);g.closePath();g.fill();
   g.globalAlpha=opacity*(.45+rand(n+j+12)*.45);g.strokeStyle='#e4f8ff';g.beginPath();g.moveTo(root,0);g.lineTo(root+dx,dy);g.stroke();
   // Short hairline fractures across the facets, at irregular angles.
   for(let k=0;k<3;k++){const q=.25+k*.21,side=k%2?-1:1;g.globalAlpha=opacity*.38;g.beginPath();g.moveTo(root+dx*q,dy*q);g.lineTo(root+dx*q+l*.16,dy*q+side*l*.13);g.stroke()}
  }
  g.restore();
 }
 // Fine frozen moisture between the larger facets.
 g.fillStyle=color;for(let i=0;i<450;i++){const n=seed+i*5.13,x=rand(n+9)*w,y=rand(n+49)*h,edge=Math.min(x,w-x,y,h-y)/short,arrival=edge*2.8+rand(n+74)*.4;if(grow<=arrival)continue;g.globalAlpha=opacity*Math.min(.38,(grow-arrival)*.7);circle(g,x,y,.35+rand(n+91)*.65,color)}g.restore();
}

 // A spoke and its branches repeat every 60 degrees. The last segment of
 // each inner ring joins the next spoke, leaving the centre open.
 const crystals=[
  'M0 0V10 M-3 8L0 5 3 8',
  'M0 0V8 M-2.8 6.4L0 4 2.8 6.4 M0 10L-1.3 8 0 6 1.3 8Z',
  'M0 0V10 M-2.1 9L0 7 2.1 9 M-3 7L0 4 3 7',
  'M0 3V10 M-3 8L0 5 3 8 M0 3L2.598 1.5',
  'M0 0V10 M-2.2 8.8L0 6.8 2.2 8.8 M-3 6.7L0 4 3 6.7 M0 2L1.732 1',
  'M0 0V3.5 M0 3.5L-2.2 6.2 0 10 2.2 6.2Z',
  'M0 3V7.5 M0 10L-1.4 7.6 0 5.5 1.4 7.6Z M-2.9 6L0 3 2.9 6 M0 3L2.598 1.5',
  'M0 3.2V10 M0 3.2L2.77 1.6 M-2.6 9.1L0 6.5 2.6 9.1 M0 3.2L2.55 4.4 2.77 1.6',
  'M0 0V10 M-1.5 9.3L0 7.8 1.5 9.3 M-2.7 8L0 5.3 2.7 8 M-3.5 6L0 3 3.5 6',
  'M0 2V10 M0 2L1.732 1 M-2 8.8L0 7 2 8.8 M-3.6 7.8L0 4.2 3.6 7.8 M-2.3 6.5V8.1 M2.3 6.5V8.1 M0 3.5L3.03 1.75',
  'M0 0V10 M0 3L-2.2 5.5 0 8 2.2 5.5Z M0 3L2.598 1.5 M-1.5 9.5L0 8 1.5 9.5',
  'M0 2.5V10 M0 2.5L2.165 1.25 M-1.4 9L0 7.6 1.4 9 M-3.6 8.4L0 5.1 3.6 8.4 M-2.1 8.5V7L-3.6 7 M2.1 8.5V7H3.6 M-2 5.3L0 3.5 2 5.3'
 ];
 const flakeSprites=new Map();
 function flakeSprite(shape,band){
  const key=band*crystals.length+shape;
  if(flakeSprites.has(key))return flakeSprites.get(key);
  // Keep the fine needles on nearby crystals, and bolder strokes on distant ones.
  const c=document.createElement('canvas'),size=[24,36,64][band];
  c.width=c.height=size;
  const g=c.getContext('2d'),arm=new Path2D(crystals[shape]);
  g.translate(size/2,size/2);g.scale(size/24,size/24);
  g.strokeStyle='#fff';g.lineWidth=[1.9,1.27,.96][band];
  g.lineJoin=g.lineCap='round';
  for(let j=0;j<6;j++){g.stroke(arm);g.rotate(tau/6)}
  flakeSprites.set(key,c);
  return c;
 }
 let flakes;
 function snowflakes(g,w,h,t){
  const scale=Math.max(.36,Math.min(1.65,w/1100,h/700));
  const count=Math.max(16,Math.min(320,Math.round(w*h/(4200*Math.min(1,scale)))));
  // Spread the first frame evenly, with jitter so the starting positions never form rows.
  if(!flakes)flakes=Array.from({length:320},(_,i)=>{
   const n=i*23+81,depth=rand(n),band=depth<.38?0:depth<.79?1:2;
   const shape=Math.floor(rand(n+1)*[3,8,crystals.length][band]);
   return {shape,band,x:(.754877666*i+.04*rand(n+2))%1,y:(.569840291*i+.04*rand(n+3))%1,size:9+depth*depth*25+rand(n+4)*4,
    fall:10+depth*22+rand(n+5)*8,sway:9+rand(n+6)*24,phase:rand(n+7)*tau,
    period:.14+rand(n+8)*.22,spin:(.044+rand(n+9)*.18)*(rand(n+10)<.5?-1:1),
    opacity:.36+depth*.51+rand(n+11)*.11};
  });
  for(let i=0;i<count;i++){
   const f=flakes[i],size=f.size*scale,phase=f.phase+t*f.period;
   const dx=scale*(f.sway*Math.sin(phase)+13*Math.sin(t*.19+f.y*3));
   const x=(f.x*(w+size)+dx+w+size)%(w+size)-size/2;
   const y=(f.y*(h+size)+t*f.fall*Math.sqrt(scale))%(h+size)-size/2;
   g.save();g.translate(x,y);g.rotate(f.phase+t*f.spin+.2*Math.sin(phase));
   g.globalAlpha=f.opacity;
   const diameter=size*.75;
   g.drawImage(flakeSprite(f.shape,f.band),-diameter/2,-diameter/2,diameter,diameter);
   g.restore();
  }
 }
function snow(g,w,h,t,count=100,opacity=1){for(let i=0;i<count;i++){const depth=.4+rand(i+11)*.6,y=(rand(i+30)*(h+20)+t*(10+depth*22))%(h+20)-10,x=(rand(i+90)*w+Math.sin(t*.17+i)*25+w)%w;g.globalAlpha=opacity*(.3+depth*.55);circle(g,x,y,(1+rand(i+70)*2.4)*Math.max(.5,Math.min(w/1100,h/700)),'#fff')}g.globalAlpha=1}
// Each soft glint has a matching bulb in both exposures of the tree.
const treeLights=[
  [812,121],[807,150],[824,181],[759,194],[836,221],[740,257],[775,279],
  [880,295],[841,305],[755,309],[908,314],[721,328],[829,331],[759,356],
  [899,360],[724,372],[756,386],[847,387],[916,395],[793,405],[685,435],
  [744,436],[799,437],[944,445],[884,447],[682,490],[919,500],[740,521],
  [781,522],[678,526],[864,535],[833,550],[924,551],[867,563],[797,564],
  [947,586],[944,613],[634,626],[662,643],[898,652],[803,664],[761,668],
  [960,670],[919,685],[828,688],[741,695],[860,702],[988,708],[720,717],
  [827,718],[628,722],[765,725],[856,739],[963,763],[918,774],[626,782],
  [1000,789],[649,804],[878,805],[775,807],[821,809],[927,814],[964,821],
  [696,822]
];
function halo(g,x,y,r,opacity){const light=g.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,'#fff0a9');light.addColorStop(.2,'#ffd17a99');light.addColorStop(1,'#ffb95100');g.globalAlpha=opacity;g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2)}
// Small, independently hinged tips respond to the breeze. Build their soft edges once
// per exposure, away from the trunk, ornaments and stationary lights.
const boughs=new WeakMap();
const tips=[
  [752,237],[879,277],[698,378],[902,385],[645,514],[956,482],[636,577],
  [964,567],[942,678],[597,711],[996,724],[986,767],[614,762]
];
function moveBranches(g,image,t){
 let pieces=boughs.get(image);
 if(!pieces){
  const sx=image.naturalWidth/1600,sy=image.naturalHeight/900;
  pieces=tips.map(([x,y])=>{
   const c=document.createElement('canvas');c.width=112;c.height=84;
   const ctx=c.getContext('2d');
   ctx.drawImage(image,(x-56)*sx,(y-42)*sy,112*sx,84*sy,0,0,112,84);
   const mask=ctx.createRadialGradient(56,42,14,56,42,42);
   mask.addColorStop(0,'#000');mask.addColorStop(1,'transparent');
   ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,112,84);
   return c;
  });
  boughs.set(image,pieces);
 }
 tips.forEach(([x,y],i)=>{
  const side=x<800?-1:1,phase=t*.84-y*.008-x*.002;
  const bend=.017*Math.sin(phase)+.007*Math.sin(phase*1.7+i*.6);
  g.save();g.translate(x-side*65,y-21);g.rotate(side*bend);
  g.drawImage(pieces[i],side*65-56,-21);g.restore();
 });
}
// Gaps between the outer boughs and the decorated fir. Keep two drifts
// behind the fir and let only the nearest flakes pass in front of it.
const treeDepths=[
 new Path2D('M260 0 H1204 L1061 179 1106 166 994 306 1049 285 971 427 1029 398 970 524 1040 490 991 681 1050 797 978 897 529 878 590 736 547 664 598 620 524 522 600 555 558 476 584 471 496 360 530 366 458 233 470 246 Z'),
 new Path2D('M0 0 H1600 V900 H0 Z M1040 824 L1023 772 986 708 1010 717 962 643 977 648 967 600 930 574 951 564 938 529 972 488 930 436 951 434 915 365 930 363 950 320 904 309 884 265 920 265 869 218 846 164 860 171 823 112 831 85 803 72 771 85 776 121 741 175 759 170 713 235 724 237 684 274 700 317 670 339 690 365 627 455 658 448 622 520 640 515 601 594 635 580 602 641 619 649 580 718 593 722 554 807 572 826 647 850 759 875 845 870 1001 842 Z')
];
let bulbGlow;
function draw(g,w,h,v,t){g.save();
 if(v.kind==='falling-snow')snowflakes(g,w,h,t);
 const image=sceneImage(v);
 if(image?.naturalWidth){
  if(v.kind==='outdoor-christmas-tree'){
   g.save();
   forestFrame(g,w,h);
   moveBranches(g,image,t);
   if(!bulbGlow){
    bulbGlow=document.createElement('canvas');bulbGlow.width=bulbGlow.height=80;
    halo(bulbGlow.getContext('2d'),40,40,40,1);
   }
   g.globalCompositeOperation='screen';
   treeLights.forEach(([x,y],i)=>{
    const wave=.5+.5*Math.sin(t*(1.07+rand(i)*.96)+i*5.16);
    const glow=wave**3*(.69+.31*Math.cos(t*.71+i));
    const r=(9+rand(i+981)*9+glow*12)*(v.dark?1:.78);
    g.globalAlpha=(v.dark ? .91 : .54)*(.29+.71*glow);
    g.drawImage(bulbGlow,x-r,y-r,2*r,2*r);
    g.globalAlpha=(.68+.3*glow)*(v.dark?1:.75);
    circle(g,x,y,1.05+rand(i+26)+glow*.84,'#ffecac');
   });
   // Reflected light warms the snow at the mounting point as well as the star.
   if(v.dark)halo(g,802,114,49,.21+.033*Math.cos(t*.85));
   halo(g,802,99,32,(v.dark ? .34:.095)+.026*Math.cos(t*1.12));
   // A breeze shakes fine snow off individual boughs. The trunk stays firmly planted.
   tips.forEach(([x,y],i)=>{
    const phase=(t/(18+i*.84)+i*.391)%1;
    if(phase>.14)return;
    for(let j=0;j<16;j++){
     const age=phase/.14-rand(i*64+j)*.22;
     if(age<0)continue;
     g.globalAlpha=.39*Math.sin(Math.PI*age)*(1-age);
     circle(g,x+age*(36+rand(j)*43)+rand(j+55)*21,y+(32+rand(j+1)*52)*age*age,.6+rand(j+7),'#fff');
    }
   });
   g.restore();
   window.TeacherTilesNatureScenes.snowfall(g,t,treeDepths,v.dark ? .77 : 1.08);
  }
  if(v.kind==='menorah-window'){
   const p=placement(w,h,image);
   g.translate(p.x,p.y);g.scale(p.scale,p.scale);
   // Restrict snowfall to the distant glass above the candles and inside each mullion.
   g.save();g.beginPath();for(const [x,y,rw,rh]of [[185,0,194,106],[403,0,850,106],[1284,0,209,106],[185,147,194,211],[403,147,850,195],[1284,147,209,211]])g.rect(x,y,rw,rh);g.clip();g.globalAlpha=.24;snow(g,1672,941,t*.65,65,.24);g.restore();
   const flames=[[620,444],[671,444],[722,444],[773,444],[834,389],[898,444],[947,444],[997,444],[1047,444]];
   flames.forEach(([x,y],i)=>{const pulse=.55+.12*Math.sin(t*5.5+i)+.06*Math.sin(t*8.1-i);g.save();g.globalCompositeOperation='screen';halo(g,x,y-14,37,pulse*.5);g.globalAlpha=.7;const sway=Math.sin(t*3.5+i)*1.8;g.fillStyle='#ffe8a6';g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-5,y-9,x-3,y-20,x+sway,y-28-pulse*3);g.bezierCurveTo(x+5,y-15,x+5,y-4,x,y);g.fill();g.restore()});
  }
 }g.restore();}
window.TeacherTilesWinterScenes={prepare,paint,draw,frost};})();
