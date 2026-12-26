/* Photorealistic winter scenes with lightweight, aligned animation overlays. */
(()=>{'use strict';
const tau=Math.PI*2,rand=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)},art=new Map();
function load(name){if(!art.has(name)){const image=new Image();const ready=new Promise(resolve=>{image.onload=()=>resolve();image.onerror=()=>resolve()});art.set(name,{image,ready});image.src='assets/themes/winter/'+name+'.webp?v=photographs-3'}return art.get(name).ready}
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
const flakePath=new Path2D();for(let j=0;j<6;j++){const a=j*Math.PI/3,c=Math.cos(a),s=Math.sin(a);flakePath.moveTo(0,0);flakePath.lineTo(c,s);for(const q of [.48,.72])for(const side of [-1,1]){const b=a+side*Math.PI/3;flakePath.moveTo(c*q,s*q);flakePath.lineTo(c*q-Math.cos(b)*.22,s*q-Math.sin(b)*.22)}}
function snowflakes(g,w,h,t){const count=Math.max(125,Math.min(320,Math.round(w*h/4200))),scale=Math.max(.6,Math.min(w/1100,h/700));for(let i=0;i<count;i++){const depth=rand(i+81),r=(3.4+depth*5.7)*scale,x=(rand(i+19)*w+Math.sin(t*.16+i)*22+w)%w,y=(rand(i+72)*(h+35)+t*(10+depth*24))%(h+35)-17;g.save();g.translate(x,y);g.rotate(t*(.07+depth*.08)+i);g.scale(r,r);g.lineWidth=(.65+depth*.35)/r;g.strokeStyle='#fff';g.globalAlpha=.35+depth*.6;g.stroke(flakePath);g.restore()}snow(g,w,h,t,18,.4)}
function snow(g,w,h,t,count=100,opacity=1){for(let i=0;i<count;i++){const depth=.4+rand(i+11)*.6,y=(rand(i+30)*(h+20)+t*(10+depth*22))%(h+20)-10,x=(rand(i+90)*w+Math.sin(t*.17+i)*25+w)%w;g.globalAlpha=opacity*(.3+depth*.55);circle(g,x,y,(1+rand(i+70)*2.4)*Math.max(.5,Math.min(w/1100,h/700)),'#fff')}g.globalAlpha=1}
// Each soft glint has a matching bulb in both exposures of the tree.
const treeLights=[
  [809,121],[805,150],[818,181],[769,194],[827,221],[755,257],[781,279],
  [860,295],[831,305],[766,309],[881,314],[741,328],[822,331],[769,356],
  [874,360],[743,372],[767,386],[835,387],[887,395],[795,405],[714,435],
  [758,436],[799,437],[908,445],[863,447],[712,490],[889,500],[755,521],
  [786,522],[709,526],[848,535],[825,550],[893,551],[850,563],[798,564],
  [910,586],[908,613],[676,626],[697,643],[873,652],[802,664],[771,668],
  [920,670],[889,685],[821,688],[756,695],[845,702],[941,708],[740,717],
  [820,718],[671,722],[774,725],[842,739],[922,763],[888,774],[670,782],
  [950,789],[687,804],[858,805],[781,807],[816,809],[895,814],[923,821],
  [722,822]
];
function halo(g,x,y,r,opacity){const light=g.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,'#fff0a9');light.addColorStop(.2,'#ffd17a99');light.addColorStop(1,'#ffb95100');g.globalAlpha=opacity;g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2)}
// Small, independently hinged tips respond to the breeze. Build their soft edges once
// per exposure, away from the trunk, ornaments and stationary lights.
const boughs=new WeakMap();
const tips=[[764,237],[859,277],[724,378],[876,385],[684,514],[917,482],
 [677,577],[923,567],[906,678],[648,711],[947,724],[939,767],[661,762]];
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
   halo(g,800,73,45,(v.dark ? .36:.18)+.093*Math.cos(t*1.12));
   // A breeze shakes fine snow off individual boughs. The trunk stays firmly planted.
   tips.forEach(([x,y],i)=>{
    const phase=(t/(18+i*.84)+i*.391)%1;
    if(phase>.14)return;
    for(let j=0;j<16;j++){
     const age=phase/.14-rand(i*64+j)*.22;
     if(age<0)continue;
     g.globalAlpha=.63*Math.sin(Math.PI*age)*(1-age);
     circle(g,x+age*(36+rand(j)*43)+rand(j+55)*21,y+(32+rand(j+1)*52)*age*age,.6+rand(j+7),'#fff');
    }
   });
   g.restore();snow(g,w,h,t,157,.75);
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
