/* Original blurred city lights, with refracting glass beads and broken rain residue. */
(()=>{'use strict';
 const random=i=>{const n=Math.sin(i*127.1+72.9)*43758.5453;return n-Math.floor(n)};
 const backgroundRandom=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)};
 const backgroundCache=new Map();
 function prepare(){return Promise.resolve();}
 function sceneFor(w,h){
   const key=w+'x'+h;if(backgroundCache.has(key))return backgroundCache.get(key);
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(w);canvas.height=Math.ceil(h);const bg=canvas.getContext('2d');
   const gradient=(context,y,stops)=>{const g=context.createLinearGradient(0,0,0,y);stops.forEach(([at,color])=>g.addColorStop(at,color));return g};
      bg.fillStyle=gradient(bg,h,[[0,'#202f40'],[.42,'#536674'],[.68,'#8a9697'],[1,'#263e48']]);bg.fillRect(0,0,w,h);
      bg.filter='blur(14px)';for(let i=0;i<35;i++){const x=backgroundRandom(i+40)*w,buildingHeight=h*(.08+backgroundRandom(i+9)*.22);bg.fillStyle=i%2?'#2b434ab0':'#384d55a0';bg.fillRect(x,h*.67-buildingHeight,w*.035+backgroundRandom(i)*45,buildingHeight+h*.4)}
      for(let i=0;i<24;i++){const x=backgroundRandom(i+110)*w,y=h*(.58+backgroundRandom(i+10)*.3),r=3+backgroundRandom(i+140)*12;bg.fillStyle=i%3?'#c4d9d46b':'#e7c18d99';bg.beginPath();bg.arc(x,y,r,0,Math.PI*2);bg.fill()}bg.filter='none';
      const vignette=bg.createRadialGradient(w*.5,h*.4,0,w*.5,h*.4,Math.max(w,h)*.7);vignette.addColorStop(0,'#152b3500');vignette.addColorStop(1,'#091820a8');bg.fillStyle=vignette;bg.fillRect(0,0,w,h);
   if(backgroundCache.size>=3)backgroundCache.delete(backgroundCache.keys().next().value);
   backgroundCache.set(key,canvas);return canvas;
 }
 // Each board/preview owns its rain, so a shop preview cannot change the board.
 const panes=new WeakMap();
 const outline=new Path2D('M-.16 -1 C-.73 -.98 -1.04 -.38 -.91 .29 C-.82 .92 -.38 1.05 .15 1.02 C.77 1 .99 .61 .9 .12 C.85 -.42 .53 -1.04 -.16 -1 Z');
 function water(g,scene,d){
   const r=d.visibleR,ry=r*(d.speed>0?1.16:1.02),x=d.x,y=d.y;
   g.save();g.translate(x,y);g.scale(r,ry);g.save();g.clip(outline);
   // Slightly displace the scene through the water rather than lighting a sphere.
   const sample=r*1.65,sx=Math.max(0,Math.min(scene.width-sample,x-sample/2+1)),sy=Math.max(0,Math.min(scene.height-sample,y-sample/2-r*.18));
   g.drawImage(scene,sx,sy,sample,sample,-1,-1,2,2);
   const shading=g.createLinearGradient(0,-1,0,1);shading.addColorStop(0,'#0a1a2218');shading.addColorStop(.5,'#a1bec000');shading.addColorStop(1,'#d2e2e51e');g.fillStyle=shading;g.fillRect(-1,-1,2,2);g.restore();
   // Broken, low-contrast menisci; no dark outline, white dot, or drop shadow.
   g.lineWidth=(d.kind==='residue'?.85:.6)/Math.max(r,.5);g.strokeStyle=d.kind==='residue'?'#dce8e796':'#dce8e72b';g.beginPath();g.moveTo(-.83,.4);g.bezierCurveTo(-.66,.96,.18,1.12,.65,.78);g.stroke();
   g.strokeStyle='#0c202327';g.beginPath();g.moveTo(-.72,-.58);g.bezierCurveTo(-.3,-1,.3,-1,.61,-.65);g.stroke();g.restore();
 }
 function paint(g,w,h){g.drawImage(sceneFor(w,h),0,0,w,h)}
 function makePane(w,h){
   const state={w,h,scale:Math.max(w/1600,h/1000),last:null,seed:0,drops:[],tracks:[],spawn:0};
   state.rand=()=>random(++state.seed+8121);
   for(let i=0;i<215;i++)spawn(state,i<28?'slow':i<38?'fast':'bead',true);
   return state;
 }
 function spawn(s,kind,initial=false){
   const rnd=s.rand,scale=s.scale,r=(kind==='bead'?1.6+rnd()**1.7*5.8:5.5+rnd()*5.5)*scale;
   const x=rnd()*s.w,y=initial?rnd()*s.h:kind==='fast'?-20*scale:rnd()*s.h*.92;
   if(s.drops.some(d=>!d.dead&&Math.hypot(d.x-x,d.y-y)<d.r+r+2*scale))return;
   s.drops.push({x,y,r,visibleR:initial?r:r*.65,kind,dead:false,speed:kind==='fast'?130*scale:0,
     wait:kind==='slow'?18+rnd()*28:kind==='fast'?0:80+rnd()*140,
     age:initial?.3:0,life:Infinity,wander:rnd()*6.28,trail:0});
 }
 function step(s,dt){
   const scale=s.scale,bucketSize=36*scale,buckets=new Map();
   let residueCount=s.drops.filter(d=>d.kind==='residue').length;
   for(const d of s.drops){const key=Math.floor(d.x/bucketSize)+','+Math.floor(d.y/bucketSize);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(d)}
   for(const d of s.drops){
     if(d.dead)continue;d.age+=dt;d.wait-=dt;if(d.age>d.life){d.dead=true;continue}
     const ox=d.x,oy=d.y;
     if(d.wait<=0){
       const target=(d.kind==='fast'?260:55+Math.max(0,d.r/scale-6)*11)*scale;
       d.speed+=(target-d.speed)*Math.min(1,dt*2.2);d.y+=d.speed*dt;d.x+=Math.sin(d.y/(85*scale)+d.wander)*d.speed*dt*.035;
     }
     // Swept collision catches beads between frames, including fast runners.
     const range=d.r+17*scale;
     for(let bx=Math.floor((d.x-range)/bucketSize);bx<=Math.floor((d.x+range)/bucketSize);bx++){
       for(let by=Math.floor((oy-range)/bucketSize);by<=Math.floor((d.y+range)/bucketSize);by++){
         for(const other of buckets.get(bx+','+by)||[]){
           if(other===d||other.dead)continue;
           const nearestY=Math.max(oy,Math.min(d.y,other.y));
           if(Math.hypot(d.x-other.x,nearestY-other.y)>(d.r+other.r)*.88)continue;
           other.dead=true;const area=d.r*d.r+other.r*other.r;
           d.r=Math.min(17*scale,Math.sqrt(area));
           if(d.speed===0){d.wait=Math.min(d.wait,1.5);d.kind='slow'}
         }
       }
     }
     d.visibleR+=(d.r-d.visibleR)*Math.min(1,dt*7);
     if(d.speed>8*scale){
       s.tracks.push({x:ox,y:oy,x2:d.x,y2:d.y,r:d.r*.3,life:7});
       d.trail+=d.y-oy;
       if(d.trail>(d.nextResidue||35*scale)&&residueCount<500){d.trail=0;d.nextResidue=(22+s.rand()*38)*scale;residueCount++;s.drops.push({x:ox+(s.rand()-.5)*d.r*.45,y:oy-2*d.r,r:Math.max(.85,(1.8+s.rand()*1.3)*scale),visibleR:.7*scale,kind:'residue',speed:0,wait:Infinity,age:0,life:8,wander:0,dead:false,trail:0})}
     }
     if(d.y>s.h+30*scale)d.dead=true;
   }
   s.drops=s.drops.filter(d=>!d.dead);
   for(const track of s.tracks)track.life-=dt;s.tracks=s.tracks.filter(p=>p.life>0).slice(-900);
   s.spawn+=dt;
   if(s.spawn>.55){s.spawn=0;if(s.drops.length<260)spawn(s,'bead');if(s.drops.filter(d=>d.kind==='slow').length<28)spawn(s,'slow');if(s.drops.filter(d=>d.kind==='fast').length<10)spawn(s,'fast')}
 }
 function draw(g,w,h,_theme,t){
   let s=panes.get(g);if(!s||s.w!==w||s.h!==h||t<s.last){s=makePane(w,h);panes.set(g,s)}
   // Bound catch-up after tab suspension; normal animation steps stay continuous.
   let elapsed=s.last===null?0:Math.min(.25,Math.max(0,t-s.last));s.last=t;
   while(elapsed>0){const dt=Math.min(1/60,elapsed);step(s,dt);elapsed-=dt}
   const scene=sceneFor(w,h);g.save();g.lineCap='round';
   // Soft distant rainfall sits beneath the fogged pane and its water droplets.
   g.save();g.filter='blur('+Math.max(1.4,2.4*s.scale)+'px)';
   g.strokeStyle='#dbe8ec0a';g.lineWidth=Math.max(.5,.9*s.scale);g.beginPath();
   for(let i=0;i<75;i++){const x=random(i+940)*w,y=(random(i+1940)*h+t*(240+random(i)*180)*s.scale)%(h+60*s.scale)-30*s.scale;g.moveTo(x,y);g.lineTo(x-6*s.scale,y+24*s.scale)}g.stroke();g.restore();
   // The distant streaks are veiled by condensation before any foreground water.
   g.fillStyle='#91a9b508';g.fillRect(0,0,w,h);
   for(const p of s.tracks){g.lineWidth=Math.max(.4,p.r);g.strokeStyle=`rgba(170,194,198,${.025*p.life/7})`;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x2,p.y2);g.stroke()}
   // As the original fine trail fades, beads of water gently emerge along its path.
   for(const d of s.drops){
     const beadFade=Math.max(0,Math.min(1,(d.age-.1)/1.2));
     g.globalAlpha=d.kind==='residue'?beadFade*beadFade*(3-2*beadFade)*Math.min(1,(d.life-d.age)/2)*.85:Math.min(1,d.age/.3);water(g,scene,d);
   }
   g.globalAlpha=1;
   // A single reflection over all water places it on the far side of the pane.
   const glaze=g.createLinearGradient(0,0,w,h*.4);glaze.addColorStop(0,'#b9d0d208');glaze.addColorStop(.38,'#b9d0d200');glaze.addColorStop(.53,'#dae9e609');glaze.addColorStop(.68,'#b9d0d200');glaze.addColorStop(1,'#b9d0d204');g.fillStyle=glaze;g.fillRect(0,0,w,h);g.restore();
 }
 window.TeacherTilesRainyWindowScene={themes:['rainy-window'],prepare,paint,draw};
})();

;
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
const flakePath=new Path2D();for(let j=0;j<6;j++){const a=j*Math.PI/3,c=Math.cos(a),s=Math.sin(a);flakePath.moveTo(0,0);flakePath.lineTo(c,s);for(const q of [.48,.72])for(const side of [-1,1]){const b=a+side*Math.PI/3;flakePath.moveTo(c*q,s*q);flakePath.lineTo(c*q-Math.cos(b)*.22,s*q-Math.sin(b)*.22)}}
function snowflakes(g,w,h,t){const count=Math.max(125,Math.min(320,Math.round(w*h/4200))),scale=Math.max(.6,Math.min(w/1100,h/700));for(let i=0;i<count;i++){const depth=rand(i+81),r=(3.4+depth*5.7)*scale,x=(rand(i+19)*w+Math.sin(t*.16+i)*22+w)%w,y=(rand(i+72)*(h+35)+t*(10+depth*24))%(h+35)-17;g.save();g.translate(x,y);g.rotate(t*(.07+depth*.08)+i);g.scale(r,r);g.lineWidth=(.65+depth*.35)/r;g.strokeStyle='#fff';g.globalAlpha=.35+depth*.6;g.stroke(flakePath);g.restore()}snow(g,w,h,t,18,.4)}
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

;
/* Shared deterministic scenes for live boards and hover-only shop previews. */
(()=>{'use strict';
 const packs=[
  {id:'menorah-window',name:'Menorah',holiday:'hanukkah',price:450,description:'Nine glowing candles in a winter window, with Light and Dark versions.',dark:true,variants:[['','Dark','#172a3a','#e7bd72'],['day','Light','#dde9ef','#c9aa75']]},
  {id:'outdoor-christmas-tree',name:'Outdoor Christmas Tree',holiday:'christmas',price:450,description:'A decorated evergreen sparkles in a snow-covered forest, with Light and Dark versions.',dark:true,variants:[['','Dark','#102c42','#b9d8e5'],['day','Light','#d4e7f4','#eaf6ff']]},
  {id:'falling-snow',name:'Falling Snow',holiday:'christmas',price:450,description:'Gentle falling snow on simple Blue, Midnight, Lavender, and Evergreen backgrounds.',variants:[['blue','Blue','#789bb7','#d7eaf8'],['midnight','Midnight','#26394f','#cad9eb'],['lavender','Lavender','#a298bb','#efe6fc'],['evergreen','Evergreen','#517b74','#e1f4ed']]},
  {id:'frosted',name:'Frosted',holiday:'christmas',animated:false,price:250,description:'Feathery ice crystals frame rich frosted glass in Ice, Rose, and Lilac.',variants:[['ice','Ice','#a9c5d5','#f2fbff','#8bbad5'],['rose','Rose','#c6b1c0','#fff2f8','#c9a4b2'],['lilac','Lilac','#b5b4d3','#f6f2ff','#b5a3d0']]},
  {id:'drifting-dots',name:'Drifting Dots',price:450,description:'Big, softly blurred dots drift across flat colors. Includes Blue, Lilac, Rose, Mint, and Apricot.',variants:[['blue','Blue','#dce8f2','#80aacc'],['lilac','Lilac','#e8e0f1','#b198ce'],['rose','Rose','#f3dfe6','#d693ac'],['mint','Mint','#dcece3','#83b69d'],['apricot','Apricot','#f6e3d2','#d6a070']]},
  {id:'screensaver',name:'TeacherTiles Screensaver',price:450,description:'The TeacherTiles logo glides across a black screen, bouncing off the edges and changing color on every bounce.',dark:true,variants:[['','TeacherTiles Screensaver','#06080d','#76d9ff']]},
  {id:'matrix',name:'Matrix',price:450,description:'Glowing streams of code shower down the screen in Green, Blue, Purple, or Red.',dark:true,variants:[['green','Green','#03110c','#4adc81'],['blue','Blue','#030d19','#59b8ff'],['purple','Purple','#0d071a','#bc83fa'],['red','Red','#16070b','#ff677d']]},
  {id:'soap-bubbles',name:'Soap Bubbles',price:450,description:'Delicate soap bubbles float slowly upward, with rainbow reflections and translucent glassy edges.',variants:[['','Soap Bubbles','#afcddd','#a3d7ec']]},
  {id:'aurora',name:'Aurora',price:450,description:'Flowing curtains of northern lights across a starry night. Includes Borealis, Glacier, Violet, and Rose.',dark:true,variants:[['borealis','Borealis','#05151f','#6ff2b5','#65bde3'],['glacier','Glacier','#071226','#65c8ef','#8c9df9'],['violet','Violet','#0e0923','#b6a0ff','#62d8d6'],['rose','Rose','#180d23','#f4a5d6','#a6a1ff']]},
  {id:'clouds',name:'Clouds',price:450,description:'Soft, sunlit clouds drift gently across an open blue sky.',variants:[['','Clouds','#82bae2','#ffffff']]},
  {id:'stripes',name:'Stripes',price:250,animated:false,description:'Alternating light and dark vertical stripes in Blue, Sage, Rose, Lilac, Gold, and Peach.',variants:[['blue','Blue','#e9f1f9','#bdd2e8'],['sage','Sage','#e4efe6','#b8d0be'],['rose','Rose','#f8e4ec','#e1b6c6'],['lilac','Lilac','#efe8f8','#c8bcdf'],['gold','Gold','#fcf3d5','#e6d29a'],['peach','Peach','#f9e8d9','#e4b795']]}
 ].map(p=>Object.freeze({...p,productId:'theme-'+p.id,animated:p.animated!==false}));
 const choices=packs.flatMap(p=>p.variants.map(([suffix,label,bg,accent,secondary])=>Object.freeze({id:p.id+(suffix?'-'+suffix:''),name:label,kind:p.id,bg,accent,secondary,dark:['menorah-window','outdoor-christmas-tree'].includes(p.id)?suffix!=='day':!!p.dark,animated:p.animated,productId:p.productId})));
 const byId=new Map(choices.map(v=>[v.id,v])),random=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)},TAU=Math.PI*2;
 const alpha=(hex,a)=>hex+Math.round(Math.max(0,Math.min(1,a))*255).toString(16).padStart(2,'0');
 const clouds=new Map(),logoColors=new Map();let logo,logoReady;
 function prepare(theme){if(['menorah-window','outdoor-christmas-tree','frosted'].includes(byId.get(theme)?.kind))return window.TeacherTilesWinterScenes.prepare(theme);if(theme!=='screensaver')return Promise.resolve();if(!logoReady)logoReady=new Promise(resolve=>{logo=new Image();logo.onload=()=>resolve();logo.onerror=()=>resolve();logo.src='assets/profile/teachertiles-profile-logo.png'});return logoReady;}
 function paint(g,w,h,theme){const v=byId.get(theme);if(!v)return;g.fillStyle=v.bg;g.fillRect(0,0,w,h);
  if(['menorah-window','outdoor-christmas-tree','falling-snow','frosted'].includes(v.kind))window.TeacherTilesWinterScenes.paint(g,w,h,v);
  if(v.kind==='soap-bubbles'||v.kind==='clouds'){const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,v.bg);sky.addColorStop(1,v.kind==='clouds'?'#d5eaf5':'#edf0f2');g.fillStyle=sky;g.fillRect(0,0,w,h)}
  if(v.kind==='aurora'){const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,v.bg);sky.addColorStop(1,'#12263c');g.fillStyle=sky;g.fillRect(0,0,w,h);for(let i=0;i<145;i++){g.fillStyle=alpha('#d4e9fa',.2+random(i)*.6);g.beginPath();g.arc(random(i+20)*w,random(i+240)*h,.35+random(i+70)*Math.max(.45,w/1400),0,TAU);g.fill()}}
  if(v.kind==='stripes'){const sw=w/14;g.fillStyle=v.accent;for(let x=0;x<w;x+=sw*2)g.fillRect(x,0,sw,h)}
 }
 function dots(g,w,h,v,t){for(let i=0;i<8;i++){const r=Math.min(w,h)*(.11+random(i+70)*.14),x=w*(.08+random(i+10)*.84)+Math.sin(t*.09+i*2)*w*.065,y=h*(.07+random(i+40)*.86)+Math.cos(t*.075+i)*h*.085;const halo=g.createRadialGradient(x,y,r*.48,x,y,r);const color=i%3===0?'#ffffff':v.accent;halo.addColorStop(0,alpha(color,.64));halo.addColorStop(.62,alpha(color,.44));halo.addColorStop(1,alpha(color,0));g.fillStyle=halo;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}
 const bounceColors=['#7edcff','#ff91d2','#a5ed83','#ffe07b','#bfa0ff','#ffaf77'];
 function bounceFrame(w,h,t){const bw=Math.min(w*.38,h*.6,300),bh=bw*.66,rx=Math.max(1,w-bw),ry=Math.max(1,h-bh),ux=.17+t*w*.047/rx,uy=.25+t*h*.069/ry;const fold=n=>{const v=n%2;return v<=1?v:2-v};return {x:fold(ux)*rx,y:fold(uy)*ry,w:bw,h:bh,color:bounceColors[(Math.floor(ux)+Math.floor(uy))%bounceColors.length]};}
 function tintedLogo(color){if(!logo?.complete||!logo.naturalWidth)return null;if(logoColors.has(color))return logoColors.get(color);const c=document.createElement('canvas');c.width=c.height=240;const g=c.getContext('2d');g.drawImage(logo,0,0,240,240);g.globalCompositeOperation='multiply';g.fillStyle=color;g.fillRect(0,0,240,240);g.globalCompositeOperation='destination-in';g.drawImage(logo,0,0,240,240);logoColors.set(color,c);return c;}
 function screensaver(g,w,h,t){const p=bounceFrame(w,h,t),size=p.h*.79,art=tintedLogo(p.color);if(art)g.drawImage(art,p.x+(p.w-size)/2,p.y,size,size);g.fillStyle=p.color;g.font=`800 ${p.w*.15}px Inter,Arial,sans-serif`;g.textAlign='center';g.textBaseline='bottom';g.fillText('TeacherTiles',p.x+p.w/2,p.y+p.h,p.w);}
 function matrix(g,w,h,v,t){const scale=Math.max(.4,Math.min(w/1200,h/750)),size=19*scale,step=size*1.2,cols=Math.min(125,Math.ceil(w/step)),glyphs='0123456789<>[]{}/;:=+-ABCDEF';g.font=`500 ${size}px monospace`;g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<cols;i++){const length=14+Math.floor(random(i+120)*20),travel=h+length*step,head=(random(i+20)*travel+t*(48+random(i+50)*70)*scale)%travel;for(let j=0;j<length;j++){const y=head-j*step;if(y<-step||y>h+step)continue;g.globalAlpha=j===0?.95:Math.pow(1-j/length,1.7)*(.63+random(i)*.3);g.fillStyle=j===0?'#edfff8':v.accent;const n=Math.floor(random(i*43+j+Math.floor(t*(j===0?6:.3)))*glyphs.length);g.fillText(glyphs[n],(i+.5)*w/cols,y)}}g.globalAlpha=1;}
 function bubbles(g,w,h,t){const scale=Math.min(w/1200,h/750);for(let i=0;i<20;i++){const r=(25+random(i+31)*65)*scale,travel=h+2*r,y=h+r-(random(i+111)*travel+t*(12+random(i+81)*17)*scale)%travel,x=w*(.04+random(i+222)*.92)+Math.sin(t*.2+i)*r*.45;
   const inside=g.createRadialGradient(x-r*.3,y-r*.4,r*.15,x,y,r);inside.addColorStop(0,'#ffffff0b');inside.addColorStop(.78,'#ffffff00');inside.addColorStop(.97,'#b2d2e918');inside.addColorStop(1,'#ffffff35');g.fillStyle=inside;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
   const rim=g.createConicGradient(t*.04+i,x,y);['#ffffffcc','#bc95e4ee','#85cceef0','#90d3cbee','#efc185e0','#ed98c7ee','#ffffffcc'].forEach((c,k)=>rim.addColorStop(k/6,c));g.strokeStyle=rim;g.lineWidth=Math.max(.9,2.2*scale);g.stroke();g.lineWidth=Math.max(.5,2.5*scale);g.strokeStyle='#ffffffba';g.beginPath();g.arc(x-r*.015,y-r*.015,r*.9,3.55,4.55);g.stroke();g.strokeStyle='#ffffff55';g.lineWidth=Math.max(.4,1.2*scale);g.beginPath();g.arc(x,y,r*.93,.45,1.45);g.stroke();}}
 function auroraCurtains(g,w,h,v,t){g.save();g.globalCompositeOperation='screen';for(let band=0;band<3;band++){const bottom=x=>h*(.35+band*.1+Math.sin(x/w*5.2+t*.12+band*1.8)*.1+Math.sin(x/w*12-t*.09+band)*.035),height=h*(.22+band*.025),color=band===1?v.secondary:v.accent;
   for(let i=0;i<150;i++){const x=(i+.5)*w/150,y=bottom(x),ripple=.5+.5*Math.sin(i*.52+Math.sin(t*.17+band)*3),length=height*(.6+random(i+band*70)*.5),curtain=g.createLinearGradient(x,y-length,x,y+4);curtain.addColorStop(0,alpha(color,0));curtain.addColorStop(.5,alpha(color,.04));curtain.addColorStop(.9,alpha(color,.16+ripple*.17));curtain.addColorStop(1,alpha(color,0));g.strokeStyle=curtain;g.lineWidth=w/150*1.8;g.beginPath();g.moveTo(x+w*.018,y-length);g.quadraticCurveTo(x-w*.008,y-length*.3,x,y+4);g.stroke()}
  }g.restore();}
 const auroraLayers=new WeakMap();
 function aurora(g,w,h,v,t){
  let layer=auroraLayers.get(g);const width=Math.min(520,Math.ceil(w)),height=Math.ceil(h*width/w);
  if(!layer){layer=document.createElement('canvas');auroraLayers.set(g,layer)}
  if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
  const light=layer.getContext('2d');light.clearRect(0,0,width,height);auroraCurtains(light,width,height,v,t);
  g.save();g.globalCompositeOperation='screen';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(layer,0,0,w,h);g.restore();
 }
 function cloudSprite(seed){if(clouds.has(seed))return clouds.get(seed);const c=document.createElement('canvas');c.width=640;c.height=280;const g=c.getContext('2d');g.filter='blur(2px)';
  const lobes=[[135,170,70],[223,131,95],[328,108,96],[422,151,91],[510,174,64]];for(let i=0;i<lobes.length;i++){let [x,y,r]=lobes[i];x+=(random(seed+i)*2-1)*18;y+=(random(seed+40+i)*2-1)*12;r*=.85+random(seed+i+10)*.2;const glow=g.createRadialGradient(x-r*.25,y-r*.5,r*.1,x,y,r);glow.addColorStop(0,'#ffffff');glow.addColorStop(.6,'#f9fdff');glow.addColorStop(.9,'#e5f0f7ef');glow.addColorStop(1,'#d2e5f000');g.fillStyle=glow;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  const base=g.createRadialGradient(320,194,20,320,194,220);base.addColorStop(0,'#edf7fccc');base.addColorStop(.7,'#e5f2fa88');base.addColorStop(1,'#e5f2fa00');g.save();g.translate(0,145);g.scale(1,.25);g.fillStyle=base;g.fillRect(60,40,520,280);g.restore();g.filter='none';clouds.set(seed,c);return c;}
 function skyClouds(g,w,h,t){for(let i=0;i<7;i++){const cw=w*(.22+random(i+20)*.26),ch=cw*280/640,x=(random(i+80)*(w+cw)+t*w*(.003+random(i+30)*.005))%(w+cw)-cw,y=h*(.04+random(i+60)*.7);g.globalAlpha=.64+random(i+100)*.32;g.drawImage(cloudSprite(i),x,y,cw,ch)}g.globalAlpha=1;}
 function draw(g,w,h,theme,t){const v=byId.get(theme);if(!v)return;g.save();if(['menorah-window','outdoor-christmas-tree','falling-snow'].includes(v.kind))window.TeacherTilesWinterScenes.draw(g,w,h,v,t);else if(v.kind==='drifting-dots')dots(g,w,h,v,t);else if(v.kind==='screensaver')screensaver(g,w,h,t);else if(v.kind==='matrix')matrix(g,w,h,v,t);else if(v.kind==='soap-bubbles')bubbles(g,w,h,t);else if(v.kind==='aurora')aurora(g,w,h,v,t);else if(v.kind==='clouds')skyClouds(g,w,h,t);g.restore();}
 window.TeacherTilesMotionScenes=Object.freeze({packs:Object.freeze(packs),choices:Object.freeze(choices),themes:choices.filter(v=>v.animated).map(v=>v.id),prepare,paint,draw,bounceFrame});
})();

;
(()=>{'use strict';
  function createRenderer(canvas,preview=false){
  const ctx=canvas.getContext('2d'),background=document.createElement('canvas'),bg=background.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const providers=[window.TeacherTilesNatureScenes,window.TeacherTilesHalloweenScenes,window.TeacherTilesAutumnScenes,window.TeacherTilesRainyWindowScene,window.TeacherTilesMotionScenes].filter(Boolean);
  const provider=theme=>providers.find(scene=>scene.themes.includes(theme));
  const nature={themes:providers.flatMap(scene=>scene.themes),prepare:theme=>provider(theme).prepare(theme),paint:(g,w,h,theme)=>provider(theme).paint(g,w,h,theme),draw:(g,w,h,theme,t)=>provider(theme).draw(g,w,h,theme,t)};
  let theme='',width=1,height=1,frame=0,last=0,time=0;
  // Seeded positions keep resizing and theme changes calm rather than randomizing the scene.
  const random=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)};
  const bubbles=Array.from({length:48},(_,i)=>({x:random(i+1),y:random(i+101),r:2+random(i+201)*7,speed:9+random(i+301)*20}));
  const drops=Array.from({length:220},(_,i)=>({x:random(i+401),y:random(i+601),r:1+random(i+801)*4.3,speed:12+random(i+1001)*70}));
  function gradient(context,y,stops){const g=context.createLinearGradient(0,0,0,y);stops.forEach(([at,color])=>g.addColorStop(at,color));return g}
  function paintBackground(){const scale=nature?.themes.includes(theme)?Math.min(devicePixelRatio||1,1.5):1;background.width=width*scale;background.height=height*scale;bg.setTransform(scale,0,0,scale,0,0);if(nature?.themes.includes(theme)){nature.paint(bg,width,height,theme);return}
    if(theme==='outer-space'){
      bg.fillStyle=gradient(bg,height,[[0,'#080e24'],[.55,'#141d38'],[1,'#17273e']]);bg.fillRect(0,0,width,height);
      const haze=bg.createRadialGradient(width*.7,height*.4,0,width*.7,height*.4,width*.6);haze.addColorStop(0,'#58406b35');haze.addColorStop(1,'#58406b00');bg.fillStyle=haze;bg.fillRect(0,0,width,height);

    }else if(theme==='underwater-ocean'){

      bg.fillStyle=gradient(bg,height,[[0,'#208caa'],[.28,'#126781'],[.7,'#094156'],[1,'#092f42']]);bg.fillRect(0,0,width,height);
      const glow=bg.createRadialGradient(width*.42,-height*.15,0,width*.42,0,width*.8);glow.addColorStop(0,'#baf1e86b');glow.addColorStop(1,'#2fc8d000');bg.fillStyle=glow;bg.fillRect(0,0,width,height);
      for(let layer=0;layer<3;layer++){bg.beginPath();bg.moveTo(0,height);for(let x=0;x<=width+30;x+=30)bg.lineTo(x,height*(.91+layer*.035)+Math.sin(x/180+layer)*18);bg.lineTo(width,height);bg.fillStyle=['#185260','#164553','#123745'][layer];bg.fill()}
      // Branching coral at the seabed, kept around the edges for readable boards.
      function branch(x,y,length,angle,depth,color){if(depth===0)return;const ex=x+Math.sin(angle)*length,ey=y-Math.cos(angle)*length;bg.strokeStyle=color;bg.lineWidth=depth*1.8;bg.lineCap='round';bg.beginPath();bg.moveTo(x,y);bg.quadraticCurveTo(x,ey,ex,ey);bg.stroke();branch(ex,ey,length*.66,angle-.48,depth-1,color);branch(ex,ey,length*.7,angle+.42,depth-1,color)}
      for(let i=0;i<8;i++)branch(width*(i<4?.035+i*.043:.83+(i-4)*.044),height*.98,Math.min(height*.1,78)*(0.6+random(i+90)*.5),-.3+random(i)*.6,4,['#a26c83','#557e98','#9d837f','#487e80'][i%4]);
    }else{
      bg.fillStyle=gradient(bg,height,[[0,'#202f40'],[.42,'#536674'],[.68,'#8a9697'],[1,'#263e48']]);bg.fillRect(0,0,width,height);
      bg.filter='blur(14px)';for(let i=0;i<35;i++){const x=random(i+40)*width,h=height*(.08+random(i+9)*.22);bg.fillStyle=i%2?'#2b434ab0':'#384d55a0';bg.fillRect(x,height*.67-h,width*.035+random(i)*45,h+height*.4)}
      for(let i=0;i<24;i++){const x=random(i+110)*width,y=height*(.58+random(i+10)*.3),r=3+random(i+140)*12;bg.fillStyle=i%3?'#c4d9d46b':'#e7c18d99';bg.beginPath();bg.arc(x,y,r,0,Math.PI*2);bg.fill()}bg.filter='none';
      const vignette=bg.createRadialGradient(width*.5,height*.4,0,width*.5,height*.4,Math.max(width,height)*.7);vignette.addColorStop(0,'#152b3500');vignette.addColorStop(1,'#091820a8');bg.fillStyle=vignette;bg.fillRect(0,0,width,height);
    }
  }
  function underwater(t){
    ctx.save();ctx.globalCompositeOperation='screen';for(let i=0;i<7;i++){const x=width*(.05+i*.15)+Math.sin(t*.12+i)*30;ctx.beginPath();ctx.moveTo(x,-10);ctx.lineTo(x+width*.17,height);ctx.lineTo(x+width*.04,height);ctx.lineTo(x+width*.025,-10);ctx.fillStyle=gradient(ctx,height,[[0,'#adefe51c'],[1,'#adefe500']]);ctx.fill()}ctx.restore();
    for(let i=0;i<24;i++){const base=width*(i<12?i*.019:.79+(i-12)*.019),h=Math.min(height*.32,260)*(.3+random(i+80)*.7),sway=Math.sin(t*.55+i*.9)*h*.13;ctx.strokeStyle=['#216c70','#358789','#398180','#27676f'][i%4];ctx.lineWidth=5+random(i+18)*9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(base,height+8);ctx.bezierCurveTo(base-h*.14,height-h*.33,base+sway+h*.12,height-h*.67,base+sway,height-h);ctx.stroke();for(let j=1;j<4;j++){const y=height-h*j/4,x=base+sway*j/4,dir=j%2?1:-1;ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dir*33,y-24,x+dir*26+sway*.15,y-42);ctx.quadraticCurveTo(x+dir*3,y-29,x,y);ctx.fill()}}
    for(const b of bubbles){const y=height+14-((b.y*height+t*b.speed)%(height+30)),x=b.x*width+Math.sin(t*.55+b.x*20)*13;ctx.strokeStyle='#cbf6f04a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,b.r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#e0fff48a';ctx.beginPath();ctx.arc(x-1,y-1,b.r*.65,3.5,4.8);ctx.stroke()}
    for(let i=0;i<42;i++){ctx.fillStyle='#c0e5df22';ctx.beginPath();ctx.arc((random(i+180)*width+t*2) % width,random(i+240)*height,1,0,Math.PI*2);ctx.fill()}
  }
  function rainy(t){
    // Distant rain behind the glass has a different speed and focus than the drops on it.
    ctx.lineWidth=.7;ctx.strokeStyle='#dbe9ed25';ctx.beginPath();for(let i=0;i<180;i++){const x=random(i+70)*width,y=(random(i+220)*height+t*(210+random(i)*140))%(height+70)-70;ctx.moveTo(x,y);ctx.lineTo(x-9,y+36)}ctx.stroke();
    for(let i=0;i<drops.length;i++){const d=drops[i],moving=i<65,y=moving?((d.y*height+t*d.speed)%(height+100))-50:d.y*height,x=d.x*width+(moving?Math.sin(y*.012+i)*3:0),r=d.r;
      if(moving){const trail=Math.min(100,18+r*13);ctx.strokeStyle='#cadce221';ctx.lineWidth=r*.75;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+3,y-trail*.3,x-4,y-trail*.6,x+Math.sin(i)*4,y-trail);ctx.stroke();ctx.strokeStyle='#10263250';ctx.lineWidth=.8;ctx.stroke()}
      ctx.save();ctx.translate(x,y);ctx.scale(1,moving?1.65:1.2);const g=ctx.createRadialGradient(-r*.3,-r*.4,.1,0,0,r);g.addColorStop(0,'#e5f4f44d');g.addColorStop(.55,'#c3dce013');g.addColorStop(.85,'#0a233a73');g.addColorStop(1,'#d5e9ec73');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e6f5f59c';ctx.lineWidth=.55;ctx.beginPath();ctx.arc(-.2,-.3,r*.7,3.8,5.1);ctx.stroke();ctx.restore();
    }
    // Soft condensation along the pane edges.
    const mist=ctx.createLinearGradient(0,0,width,0);mist.addColorStop(0,'#b3cbd413');mist.addColorStop(.2,'#b3cbd400');mist.addColorStop(.8,'#b3cbd400');mist.addColorStop(1,'#b3cbd41c');ctx.fillStyle=mist;ctx.fillRect(0,0,width,height);
  }
  function space(t){
      for(const [x,y,r,color] of [[.17,.24,12,'#899acb'],[.8,.35,20,'#bd907e'],[.63,.75,9,'#77aeb0'],[.35,.62,6,'#b3a1c5']]){const px=x*width+Math.sin(t*.22+x*9)*9,py=y*height+Math.cos(t*.28+y*8)*6;const g=ctx.createRadialGradient(px-r*.4,py-r*.4,0,px,py,r);g.addColorStop(0,color);g.addColorStop(.72,color);g.addColorStop(1,'#202b42');ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();if(r===20){ctx.strokeStyle='#cfb6a15e';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(px,py,r*1.7,r*.32,-.3,0,Math.PI*2);ctx.stroke()}}
    for(let i=0;i<150;i++){
      const x=random(i+10)*width,y=random(i+210)*height,pulse=(.5+.5*Math.sin(t*(1.1+random(i)*1.5)+i*2.4)),r=.55+random(i+410)*.8;
      ctx.globalAlpha=.12+.88*pulse;ctx.fillStyle='#edf3ff';ctx.beginPath();ctx.arc(x,y,r*(.65+pulse*.55),0,Math.PI*2);ctx.fill();
      if(i%9===0){ctx.strokeStyle='#dbeaff';ctx.lineWidth=.7;const ray=1.2+pulse*3;ctx.beginPath();ctx.moveTo(x-ray,y);ctx.lineTo(x+ray,y);ctx.moveTo(x,y-ray);ctx.lineTo(x,y+ray);ctx.stroke()}
    }
    ctx.globalAlpha=1;
    // First meteor appears after four seconds, then occasionally in different places.
    const cycle=Math.floor((t+29)/33),phase=(t+29)%33;
    if(phase<1.8){const progress=phase/1.8,x=width*(.2+random(cycle+710)*.45)+progress*width*.24,y=height*(.12+random(cycle+810)*.2)+progress*height*.2,tail=ctx.createLinearGradient(x-145,y-65,x,y);tail.addColorStop(0,'#e9f4ff00');tail.addColorStop(1,'#ffffff');ctx.strokeStyle=tail;ctx.lineWidth=2;ctx.globalAlpha=Math.sin(progress*Math.PI);ctx.beginPath();ctx.moveTo(x-145,y-65);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
  }
  function draw(){ctx.clearRect(0,0,width,height);ctx.drawImage(background,0,0,width,height);if(nature?.themes.includes(theme)){nature.draw(ctx,width,height,theme,time);return}if(theme==='underwater-ocean')underwater(time);else if(theme==='outer-space')space(time);else rainy(time)}
  function tick(now){frame=0;if(!theme||document.hidden||reduced.matches)return;if(now-last>=32){time+=Math.min((now-last)/1000,.06);last=now;draw()}frame=requestAnimationFrame(tick)}
  function resize(){width=Math.max(1,innerWidth);height=Math.max(1,innerHeight);const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(theme){paintBackground();draw()}}
  function sync(){cancelAnimationFrame(frame);frame=0;const next=sceneFor(document.body.dataset.theme);if(next!==theme){theme=next;time=0}canvas.hidden=!theme;if(!theme)return;resize();if(nature?.themes.includes(theme)){const requested=theme;nature.prepare(requested).then(()=>{if(theme===requested){paintBackground();draw()}})}last=performance.now();if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick)}
  function sceneFor(id){
    const base=id?.replace(/-light$/,'');
    return nature.themes.includes(base)||['underwater-ocean','rainy-window','outer-space'].includes(base)?base:'';
  }
  // A preview owns its canvas and cached backdrop; it never changes board state.
  if(preview)return {
    sceneFor,
    async prepare(next){if(nature.themes.includes(next))await nature.prepare(next)},
    render(next,w,h,t){
      w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
      if(theme!==next||width!==w||height!==h){
        theme=next;width=w;height=h;const dpr=Math.min(devicePixelRatio||1,1.5);
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        ctx.setTransform(dpr,0,0,dpr,0,0);paintBackground();
      }
      time=t;draw();
    }
  };
  window.addEventListener('teachertiles:themechange',sync);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync();
  }
  const canvas=document.createElement('canvas');canvas.className='animated-board-backdrop';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;document.body.prepend(canvas);
  createRenderer(canvas);
  window.TeacherTilesThemePreview={create:canvas=>createRenderer(canvas,true)};
})();

;
(() => {
  'use strict';
  const art='tiles/popsicle-sticks/assets/gumball-machine.svg';
  const colors=['#d64c69','#437ed1','#8a5fbd','#21977d','#cb7738','#ad549e'];
  function create(m,{preview=false}={}){
    const stage=m.querySelector('.popsicle-sticks-stage'),cup=m.querySelector('.popsicle-sticks-cup'),host=m.querySelector('.popsicle-sticks-drawn');
    const scene=document.createElement('div');scene.className='gumball-scene';scene.setAttribute('aria-hidden','true');
    scene.innerHTML=`<img class="gumball-machine-art" src="${art}" alt="" draggable="false"><span class="gumball-crank"><i></i></span>`;stage.prepend(scene);
    stage.setAttribute('aria-label','Gumball Machine name picker');cup.setAttribute('aria-label','Dispense a student gumball');cup.title='Dispense a Gumball';
    m.querySelector('.popsicle-sticks-title').textContent='Gumball Machine';
    m.querySelector('.popsicle-sticks-import>p').textContent='Load a class, then click the machine to dispense a student’s name.';
    m.querySelector('.popsicle-sticks-import__mark').innerHTML=`<img src="${art}" alt="" draggable="false">`;
    m.querySelector('.popsicle-sticks-change-class').textContent='Change Class';
    let lastId='',initial=true;
    function fitName(){
      const ball=host.querySelector('.gumball-result'),name=ball?.querySelector('.gumball-result-name');if(!name||!ball.clientWidth)return;
      let size=Math.min(26,ball.clientWidth*.19);name.style.overflowWrap='normal';
      name.style.fontSize=size+'px';
      while(size>10&&(name.scrollWidth>name.clientWidth+1||name.offsetHeight>ball.clientHeight*.64)){size-=.5;name.style.fontSize=size+'px'}
      name.style.overflowWrap='anywhere';
    }
    const resize=preview?null:new ResizeObserver(fitName);resize?.observe(host);
    function render(active,available,{animate=true}={}){
      cup.disabled=!!active||available===0;scene.classList.toggle('is-empty',available===0&&!active);
      m.classList.toggle('has-drawn-stick',!!active);
      if(!active){lastId='';host.replaceChildren();host.hidden=true;m.classList.remove('is-dispensing');initial=false;return;}
      host.hidden=false;
      if(lastId===active.id&&host.firstElementChild)return;
      const ball=document.createElement('div');ball.className='gumball-result';
      let hash=0;for(const c of active.name)hash=(hash*31+c.charCodeAt(0))>>>0;
      ball.style.setProperty('--gumball-color',colors[hash%colors.length]);
      const name=document.createElement('span');name.className='gumball-result-name';name.textContent=active.name;ball.append(name);
      if(active.name.length>22)ball.classList.add('has-long-name');
      host.replaceChildren(ball);lastId=active.id;
      m.classList.remove('is-dispensing');
      if(animate&&!initial){void m.offsetWidth;m.classList.add('is-dispensing')}
      initial=false;fitName();
    }
    return {render,destroy(){resize?.disconnect()}};
  }
  function preview(m,state={}){
    const renderer=create(m,{preview:true}),active=(state.sticks||[]).find(s=>s.id===state.drawnId),available=(state.sticks||[]).filter(s=>s.state!=='removed').length;
    m.querySelector('.popsicle-sticks-import').hidden=true;m.querySelector('.popsicle-sticks-dashboard').hidden=false;
    m.querySelector('.popsicle-sticks-class-name').textContent=state.className||'Class';renderer.render(active,available,{animate:false});
  }
  window.TeacherTilesGumball={create,preview};
})();

;
(()=>{'use strict';
const STICK_VARIANTS=[
  'tiles/popsicle-sticks/assets/stick-1.png',
  'tiles/popsicle-sticks/assets/stick-2.png',
  'tiles/popsicle-sticks/assets/stick-3.png'
];
const DRAWN_STICK_VARIANTS=[
  'tiles/popsicle-sticks/assets/stick-1-horizontal.png',
  'tiles/popsicle-sticks/assets/stick-2-horizontal.png',
  'tiles/popsicle-sticks/assets/stick-3-horizontal.png'
];
const HANDWRITING_FONTS="'Caveat','Segoe Print','Bradley Hand','Comic Sans MS',cursive";
const ASSET_VERSION='20260925-drawn-bigger-1';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function normalizeStickOffset(value,fallback=0){const n=Number(value);if(!Number.isFinite(n))return fallback;if(Math.abs(n)>34)return clamp((n/84)*29,-29,29);return clamp(n,-29,29)}
function cleanName(value){return String(value||'').replace(/\s+/g,' ').trim().slice(0,50)}
function rosterNames(value){
  const source=Array.isArray(value)?value:[];
  return [...new Set(source.map(item=>cleanName(typeof item==='string'?item:item?.name)).filter(Boolean))].slice(0,80);
}
function makeId(){return typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,9)}`}
function hashText(value){let hash=2166136261;for(const char of String(value)){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619)}return hash>>>0}
function defaultPose(name,index,id){
  const hash=hashText(`${id}:${name}:${index}`);
  return{
    offsetX:Number(((((hash%1000)/999)-.5)*56).toFixed(2)),
    rotation:Number(((((hash>>>4)%1000)/999)-.5)*8).toFixed(2),
    depth:Number((((hash>>>9)%1000)/999).toFixed(3))
  };
}
function makeStick(name,index,prior={}){
  const id=String(prior.id||makeId());
  const pose=defaultPose(name,index,id);
  return{
    id,
    name:cleanName(prior.name||name)||`Student ${index+1}`,
    variant:Math.abs(Number(prior.variant??index))%STICK_VARIANTS.length,
    state:prior.state==='removed'?'removed':'cup',
    offsetX:normalizeStickOffset(prior.offsetX,pose.offsetX),
    rotation:Number.isFinite(Number(prior.rotation))?clamp(Number(prior.rotation),-5,5):pose.rotation,
    depth:Number.isFinite(Number(prior.depth))?Number(prior.depth):pose.depth
  };
}
function makeStickElement(stick,{drawn=false}={}){
  const el=document.createElement('div');
  el.className=`popsicle-stick${drawn?' popsicle-stick--drawn':''}`;
  el.style.setProperty('--stick-x',`${normalizeStickOffset(stick.offsetX)}%`);
  el.style.setProperty('--stick-r',`${clamp(Number(stick.rotation)||0,-5,5)}deg`);
  el.style.setProperty('--stick-z',String(Math.round(stick.depth*30)));
  const image=document.createElement('img');
  image.className='popsicle-stick__art';
  image.src=(drawn?DRAWN_STICK_VARIANTS:STICK_VARIANTS)[stick.variant%STICK_VARIANTS.length];
  image.alt='';image.draggable=false;
  const label=document.createElement('span');
  label.className='popsicle-stick__name';
  const name=document.createElement('span');
  name.className='popsicle-stick__name-text';
  name.textContent=stick.name;
  name.style.fontFamily=HANDWRITING_FONTS;
  const chars=Math.max(1,Array.from(stick.name).length);
  label.style.setProperty('--name-scale',String(clamp(11/chars,.72,1)));
  if(drawn)label.style.setProperty('--drawn-name-scale',String(clamp(9/chars,.62,.94)));
  label.append(name);
  el.append(image,label);
  return el;
}
function setup(m){
  const gumball=m.dataset.tileSkin==='popsicle-gumball'?window.TeacherTilesGumball.create(m):null;
  const importView=m.querySelector('.popsicle-sticks-import');
  const dashboard=m.querySelector('.popsicle-sticks-dashboard');
  const loaderAnchor=m.querySelector('.popsicle-sticks-loader-anchor');
  const classNameEl=m.querySelector('.popsicle-sticks-class-name');
  const changeClass=m.querySelector('.popsicle-sticks-change-class');
  const stack=m.querySelector('.popsicle-sticks-stack');
  const bundle=m.querySelector('.popsicle-sticks-bundle');
  const drawnHost=m.querySelector('.popsicle-sticks-drawn');
  const cup=m.querySelector('.popsicle-sticks-cup');
  const cupFront=m.querySelector('.popsicle-sticks-cup-art--front');
  const cupBack=m.querySelector('.popsicle-sticks-cup-art--back');
  if(cupFront)cupFront.src=`tiles/popsicle-sticks/assets/cup-front.png?v=${ASSET_VERSION}`;
  if(cupBack)cupBack.src=`tiles/popsicle-sticks/assets/cup-back.png?v=${ASSET_VERSION}`;
  const putBack=m.querySelector('.popsicle-sticks-put-back');
  const remove=m.querySelector('.popsicle-sticks-remove');
  const reset=m.querySelector('.popsicle-sticks-reset');
  const status=m.querySelector('.popsicle-sticks-status');
  let classId='';let className='';let sticks=[];let drawnId='';

  const getRoster=id=>typeof readClassRosters==='function'?readClassRosters().find(roster=>String(roster.id)===String(id))||null:null;
  const activeStick=()=>sticks.find(stick=>stick.id===drawnId)||null;
  const inCup=()=>sticks.filter(stick=>stick.state==='cup');
  const removed=()=>sticks.filter(stick=>stick.state==='removed'&&stick.id!==drawnId);
  const notify=reason=>{render();if(typeof notifyBoardChanged==='function')notifyBoardChanged(reason)};

  function showImport(show){importView.hidden=!show;dashboard.hidden=show}
  function updateCopy(){
    const active=activeStick(),available=inCup().length,removedCount=removed().length;
    classNameEl.textContent=className||'Class';
    if(active)status.textContent=`${active.name} was drawn. Put it back for another chance, or remove it until reset.`;
    else if(gumball&&available)status.textContent=`${available} ${available===1?'gumball':'gumballs'} remaining. Click the machine to dispense.`;
    else if(available)status.textContent=`${available} ${available===1?'stick':'sticks'} left in the cup${removedCount?` · ${removedCount} removed`:''}. Click the cup to draw.`;
    else status.textContent=sticks.length?'The cup is empty. Reset All to put every stick back.':'This class has no students yet.';
    if(gumball&&!active&&!available&&sticks.length)status.textContent='The machine is empty. Reset All to refill it.';
    cup.disabled=Boolean(active)||available===0;
    putBack.hidden=!active;remove.hidden=!active;
    reset.disabled=!sticks.length||(!active&&removedCount===0&&available===sticks.length);
  }
  function renderCup(){
    if(gumball){gumball.render(activeStick(),inCup().length,{animate:!m._isBoardRestore});return;}
    stack.replaceChildren();
    const available=inCup().slice().sort((a,b)=>a.depth-b.depth);
    const visible=available.slice(-Math.min(13,available.length));
    visible.forEach(stick=>stack.append(makeStickElement(stick)));
    drawnHost.replaceChildren();
    const active=activeStick();
    if(active){drawnHost.append(makeStickElement(active,{drawn:true}));drawnHost.hidden=false}
    else drawnHost.hidden=true;
    m.classList.toggle('has-drawn-stick',Boolean(active));
  }
  function render(){showImport(!classId&&!sticks.length);if(!dashboard.hidden){renderCup();updateCopy()}}
  function loadRoster(roster,{preserve=false,markChanged=true}={}){
    if(!roster)return;
    const names=rosterNames(roster.students);
    const previous=preserve?new Map(sticks.map(stick=>[stick.name,stick])):new Map();
    const oldDrawnName=activeStick()?.name||'';
    sticks=names.map((name,index)=>makeStick(name,index,previous.get(name)||{}));
    classId=String(roster.id||'');className=cleanName(roster.name)||'Class';
    const restoredDrawn=oldDrawnName?sticks.find(stick=>stick.name===oldDrawnName&&stick.state==='removed'):null;
    drawnId=restoredDrawn?.id||'';
    showImport(false);renderCup();updateCopy();
    if(markChanged&&typeof notifyBoardChanged==='function')notifyBoardChanged('popsicle-sticks-class');
  }
  function returnToClassPicker(){classId='';className='';sticks=[];drawnId='';showImport(true);if(typeof notifyBoardChanged==='function')notifyBoardChanged('popsicle-sticks-change-class')}
  function draw(){if(activeStick())return;const pool=inCup();if(!pool.length)return;const chosen=pool[Math.floor(Math.random()*pool.length)];chosen.state='removed';drawnId=chosen.id;notify('popsicle-sticks-draw')}
  function putDrawnBack(){const stick=activeStick();if(!stick)return;stick.state='cup';const pose=defaultPose(stick.name,sticks.indexOf(stick),`${stick.id}:${Date.now()}`);stick.offsetX=pose.offsetX;stick.rotation=pose.rotation;stick.depth=pose.depth;drawnId='';notify('popsicle-sticks-put-back')}
  function removeDrawn(){if(!activeStick())return;drawnId='';notify('popsicle-sticks-remove')}
  function resetAll(){sticks.forEach((stick,index)=>{stick.state='cup';const pose=defaultPose(stick.name,index,`${stick.id}:reset`);stick.offsetX=pose.offsetX;stick.rotation=pose.rotation;stick.depth=pose.depth});drawnId='';notify('popsicle-sticks-reset')}
  function syncRoster(){if(!classId)return;const roster=getRoster(classId);if(!roster)return;loadRoster(roster,{preserve:true,markChanged:false})}

  const detach=typeof attachClassRosterLoader==='function'?attachClassRosterLoader(loaderAnchor,(_students,roster)=>loadRoster(roster)):()=>{};
  cup.addEventListener('click',draw);bundle?.addEventListener('click',draw);stack?.addEventListener('click',draw);putBack.addEventListener('click',putDrawnBack);remove.addEventListener('click',removeDrawn);reset.addEventListener('click',resetAll);changeClass.addEventListener('click',returnToClassPicker);
  window.addEventListener('teachertiles:classeschange',syncRoster);

  m._boardGetState=()=>({classId,className,drawnId,sticks:sticks.map(stick=>({...stick}))});
  m._boardSetState=state=>{
    classId=String(state?.classId||'');className=cleanName(state?.className)||'';
    sticks=(Array.isArray(state?.sticks)?state.sticks:[]).slice(0,80).map((stick,index)=>makeStick(stick?.name,index,stick||{}));
    drawnId=String(state?.drawnId||'');
    if(drawnId&&!sticks.some(stick=>stick.id===drawnId&&stick.state==='removed'))drawnId='';
    if(!sticks.length&&classId){const roster=getRoster(classId);if(roster){loadRoster(roster,{markChanged:false});return}}
    render();
  };
  const prior=m._cleanup;m._cleanup=()=>{gumball?.destroy();detach();window.removeEventListener('teachertiles:classeschange',syncRoster);prior?.()};
  render();
}
window.TeacherTilesPopsicleSticks=Object.freeze({setup});
})();

;
window.TeacherTilesCursorPacks=[{"id":"pixel","name":"Pixel Cursors","productId":"cursor-pixel-pack","price":350,"cursors":[{"id":"pixel-melon","name":"Melon","productId":"cursor-pixel-pack","color":"#f58978","runtimeDirectory":"runtime/","hotspots":{"normal":[5,2],"point":[9,2],"open":[12,12],"grab":[12,12]}},{"id":"pixel-mint","name":"Mint","productId":"cursor-pixel-pack","color":"#63bfa0","runtimeDirectory":"runtime/","hotspots":{"normal":[5,2],"point":[9,2],"open":[12,12],"grab":[12,12]}},{"id":"pixel-sky","name":"Sky","productId":"cursor-pixel-pack","color":"#6d9dd8","runtimeDirectory":"runtime/","hotspots":{"normal":[5,2],"point":[9,2],"open":[12,12],"grab":[12,12]}},{"id":"pixel-grape","name":"Grape","productId":"cursor-pixel-pack","color":"#ae81ca","runtimeDirectory":"runtime/","hotspots":{"normal":[5,2],"point":[9,2],"open":[12,12],"grab":[12,12]}},{"id":"pixel-lemon","name":"Lemon","productId":"cursor-pixel-pack","color":"#d9bc5a","runtimeDirectory":"runtime/","hotspots":{"normal":[5,2],"point":[9,2],"open":[12,12],"grab":[12,12]}}]},{"id":"soft","name":"Soft Cursors","productId":"cursor-soft-pack","price":350,"cursors":[{"id":"soft-lavender","name":"Lavender","productId":"cursor-soft-pack","color":"#827080","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"soft-rose","name":"Rose","productId":"cursor-soft-pack","color":"#ba8393","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"soft-sage","name":"Sage","productId":"cursor-soft-pack","color":"#80998c","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"soft-slate","name":"Slate","productId":"cursor-soft-pack","color":"#74899b","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"soft-sand","name":"Sand","productId":"cursor-soft-pack","color":"#b29a7e","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}}]},{"id":"fluid","name":"Fluid Cursors","productId":"cursor-fluid-pack","price":400,"cursors":[{"id":"fluid-mango","name":"Mango","productId":"cursor-fluid-pack","color":"#ff9e26","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"fluid-berry","name":"Berry","productId":"cursor-fluid-pack","color":"#e74688","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"fluid-ocean","name":"Ocean","productId":"cursor-fluid-pack","color":"#20b5cc","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"fluid-lime","name":"Lime","productId":"cursor-fluid-pack","color":"#99d936","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}},{"id":"fluid-violet","name":"Violet","productId":"cursor-fluid-pack","color":"#9465e9","runtimeDirectory":"runtime/","hotspots":{"normal":[3,1],"point":[8,1],"open":[9,9],"grab":[9,9]}}]},{"id":"toon","name":"Toon Cursors","productId":"cursor-toon-pack","price":350,"cursors":[{"id":"toon-rose","name":"Rose","productId":"cursor-toon-pack","color":"#ed8eaa","runtimeDirectory":"runtime/","hotspots":{"normal":[3,3],"point":[7,3],"open":[12,12],"grab":[12,12]}},{"id":"toon-ocean","name":"Ocean","productId":"cursor-toon-pack","color":"#4eacce","runtimeDirectory":"runtime/","hotspots":{"normal":[3,3],"point":[7,3],"open":[12,12],"grab":[12,12]}},{"id":"toon-mint","name":"Mint","productId":"cursor-toon-pack","color":"#70bd94","runtimeDirectory":"runtime/","hotspots":{"normal":[3,3],"point":[7,3],"open":[12,12],"grab":[12,12]}},{"id":"toon-lilac","name":"Lilac","productId":"cursor-toon-pack","color":"#a28cda","runtimeDirectory":"runtime/","hotspots":{"normal":[3,3],"point":[7,3],"open":[12,12],"grab":[12,12]}},{"id":"toon-honey","name":"Honey","productId":"cursor-toon-pack","color":"#e8b955","runtimeDirectory":"runtime/","hotspots":{"normal":[3,3],"point":[7,3],"open":[12,12],"grab":[12,12]}}]},{"id":"pickaxe","name":"Pickaxe Cursors","productId":"cursor-pickaxe-pack","price":400,"cursors":[{"id":"pickaxe-silver","name":"Silver","productId":"cursor-pickaxe-pack","color":"#b4c8d8","runtimeDirectory":"runtime/","hotspots":{"normal":[2,18],"point":[2,18],"open":[2,18],"grab":[2,18]}},{"id":"pickaxe-gold","name":"Gold","productId":"cursor-pickaxe-pack","color":"#efc35f","runtimeDirectory":"runtime/","hotspots":{"normal":[2,18],"point":[2,18],"open":[2,18],"grab":[2,18]}},{"id":"pickaxe-ruby","name":"Ruby","productId":"cursor-pickaxe-pack","color":"#e38194","runtimeDirectory":"runtime/","hotspots":{"normal":[2,18],"point":[2,18],"open":[2,18],"grab":[2,18]}},{"id":"pickaxe-emerald","name":"Emerald","productId":"cursor-pickaxe-pack","color":"#72c4a2","runtimeDirectory":"runtime/","hotspots":{"normal":[2,18],"point":[2,18],"open":[2,18],"grab":[2,18]}},{"id":"pickaxe-diamond","name":"Diamond","productId":"cursor-pickaxe-pack","color":"#73d2e4","runtimeDirectory":"runtime/","hotspots":{"normal":[2,18],"point":[2,18],"open":[2,18],"grab":[2,18]}}]},{"id":"gauntlet","name":"Gauntlet Cursors","productId":"cursor-gauntlet-pack","price":350,"cursors":[{"id":"gauntlet-steel","name":"Steel","productId":"cursor-gauntlet-pack","color":"#b8c3d2","runtimeDirectory":"runtime/","hotspots":{"normal":[4,4],"point":[2,4],"open":[5,2],"grab":[11,11]}},{"id":"gauntlet-gold","name":"Gold","productId":"cursor-gauntlet-pack","color":"#eac367","runtimeDirectory":"runtime/","hotspots":{"normal":[4,4],"point":[2,4],"open":[5,2],"grab":[11,11]}},{"id":"gauntlet-copper","name":"Copper","productId":"cursor-gauntlet-pack","color":"#cf9174","runtimeDirectory":"runtime/","hotspots":{"normal":[4,4],"point":[2,4],"open":[5,2],"grab":[11,11]}},{"id":"gauntlet-violet","name":"Violet","productId":"cursor-gauntlet-pack","color":"#a99ad8","runtimeDirectory":"runtime/","hotspots":{"normal":[4,4],"point":[2,4],"open":[5,2],"grab":[11,11]}},{"id":"gauntlet-obsidian","name":"Obsidian","productId":"cursor-gauntlet-pack","color":"#7e879c","runtimeDirectory":"runtime/","hotspots":{"normal":[4,4],"point":[2,4],"open":[5,2],"grab":[11,11]}}]}];

;
// Each pack includes normal, pointing, open and grabbing sprites.
window.TeacherTilesCursorPacks.push(...[{"id":"leaf","name":"Leaf Cursors","productId":"cursor-leaf-pack","price":350,"cursors":[{"id":"leaf-amber","name":"Amber","productId":"cursor-leaf-pack","color":"#ed922f","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"leaf-red","name":"Crimson","productId":"cursor-leaf-pack","color":"#c65a35","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"leaf-gold","name":"Golden","productId":"cursor-leaf-pack","color":"#e8b949","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"leaf-green","name":"Green","productId":"cursor-leaf-pack","color":"#8da552","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"leaf-brown","name":"Brown","productId":"cursor-leaf-pack","color":"#b57b4e","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}}]},{"id":"candy-corn","name":"Candy Corn Cursors","holiday":"thanksgiving","productId":"cursor-candy-corn-pack","price":350,"cursors":[{"id":"candy-corn-classic","name":"Classic","productId":"cursor-candy-corn-pack","color":"#ff8a19","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"candy-corn-chocolate","name":"Chocolate","productId":"cursor-candy-corn-pack","color":"#e89545","runtimeDirectory":"runtime/","assetVersion":"20261029-corn-outlines","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"candy-corn-berry","name":"Berry","productId":"cursor-candy-corn-pack","color":"#c283c8","runtimeDirectory":"runtime/","assetVersion":"20261029-corn-outlines","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"candy-corn-apple","name":"Apple","productId":"cursor-candy-corn-pack","color":"#97c95b","runtimeDirectory":"runtime/","assetVersion":"20261029-corn-outlines","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}}]},{"id":"veggie","name":"Farm Items","productId":"cursor-veggie-pack","price":350,"cursors":[{"id":"veggie-wheat","name":"Wheat","productId":"cursor-veggie-pack","color":"#edbc62","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"veggie-carrot","name":"Carrot","productId":"cursor-veggie-pack","color":"#f28b36","runtimeDirectory":"runtime/","assetVersion":"20261028-carrot","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}},{"id":"veggie-celery","name":"Stick","productId":"cursor-veggie-pack","color":"#a67546","runtimeDirectory":"runtime/","assetVersion":"20261021-autumn-refined","hotspots":{"normal":[5,4],"point":[15,2],"open":[16,16],"grab":[16,16]}}]}]);

;
// Christmas pointer artwork and four interaction poses per cursor.
window.TeacherTilesCursorPacks.push({
  "id": "christmas",
  "name": "Christmas Cursors",
  "productId": "cursor-christmas-pack",
  "price": 350,
  "holiday": "christmas",
  "cursors": [
    {
      "id": "christmas-candy-cane",
      "name": "Candy Cane",
      "productId": "cursor-christmas-pack",
      "color": "#dc3041",
      "runtimeDirectory": "runtime/",
      "assetVersion": "20261127-christmas",
      "hotspots": {
        "normal": [
          5,
          3
        ],
        "point": [
          5,
          3
        ],
        "open": [
          3,
          5
        ],
        "grab": [
          8,
          4
        ]
      }
    },
    {
      "id": "christmas-santa-glove",
      "name": "Santa Glove",
      "productId": "cursor-christmas-pack",
      "color": "#ef3c3b",
      "runtimeDirectory": "runtime/",
      "assetVersion": "20261127-christmas",
      "hotspots": {
        "normal": [
          7,
          4
        ],
        "point": [
          14,
          2
        ],
        "open": [
          16,
          16
        ],
        "grab": [
          16,
          18
        ]
      }
    },
    {
      "id": "christmas-christmas-tree",
      "name": "Christmas Tree",
      "productId": "cursor-christmas-pack",
      "color": "#397731",
      "runtimeDirectory": "runtime/",
      "assetVersion": "20261127-christmas",
      "hotspots": {
        "normal": [
          4,
          2
        ],
        "point": [
          14,
          2
        ],
        "open": [
          16,
          16
        ],
        "grab": [
          16,
          18
        ]
      }
    }
  ]
});

;
// Seasonal cursor pack extends the generated base catalog.
window.TeacherTilesCursorPacks.push({"id":"halloween","name":"Halloween Cursors","productId":"cursor-halloween-pack","price":250,"holiday":"halloween","cursors":[{"id":"skeleton-hand","name":"Skeleton Hand","productId":"cursor-halloween-pack","color":"#eeeef1","runtimeDirectory":"runtime/","hotspots":{"normal":[3,2],"point":[9,3],"open":[12,12],"grab":[12,12]}},{"id":"zombie-hand","name":"Zombie Hand","productId":"cursor-halloween-pack","color":"#9bce38","runtimeDirectory":"runtime/","hotspots":{"normal":[4,2],"point":[10,2],"open":[14,14],"grab":[14,14]},"assetVersion":"20261015-size28"},{"id":"cookie-ghost","name":"Ghost Cookie","productId":"cursor-halloween-pack","color":"#d8f3ff","runtimeDirectory":"runtime/","hotspots":{"normal":[2,7],"point":[6,2],"open":[14,14],"grab":[14,14]},"assetVersion":"20261015-size28"},{"id":"cookie-pumpkin","name":"Pumpkin Cookie","productId":"cursor-halloween-pack","color":"#ffac26","runtimeDirectory":"runtime/","hotspots":{"normal":[7,4],"point":[14,4],"open":[14,14],"grab":[14,14]},"assetVersion":"20261015-size28"},{"id":"spider-purple","name":"Black Spider","productId":"cursor-halloween-pack","color":"#45404e","runtimeDirectory":"runtime/","hotspots":{"normal":[4,5],"point":[8,4],"open":[14,14],"grab":[14,14]},"assetVersion":"20261015-size28"},{"id":"spider-blue","name":"Purple Spider","productId":"cursor-halloween-pack","color":"#9562c8","runtimeDirectory":"runtime/","hotspots":{"normal":[4,5],"point":[8,4],"open":[14,14],"grab":[14,14]},"assetVersion":"20261015-size28"}]});

;
(()=>{'use strict';
let pointerInteraction=true;
document.addEventListener('pointerdown',()=>{pointerInteraction=true;},{capture:true,passive:true});
document.addEventListener('keydown',()=>{pointerInteraction=false;},{capture:true});
// One listener for the active fullscreen tile, never for the whole board or an editor.
window.addEventListener('keydown',event=>{
  const m=document.fullscreenElement;
  if(!m?._flashcardNavigate||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.defaultPrevented)return;
  if(![' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
  const target=event.target instanceof Element?event.target:null;
  if(target?.closest('input,select,textarea,[contenteditable="true"],[role="textbox"],[role="slider"],[role="menu"],[role="dialog"]'))return;
  if(target?.closest('button')&&!target.closest('.flashcard-surface,.flashcard-back,.flashcard-forward'))return;
  if(m.querySelector('.customflashcards-editor:not([hidden]),.highfrequency-settings:not([hidden]),.tile-settings-panel:not([hidden])'))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!event.repeat)m._flashcardNavigate(['ArrowLeft','ArrowUp'].includes(event.key)?-1:1);
},{capture:true});
document.addEventListener('fullscreenchange',()=>{
  const m=document.fullscreenElement;
  if(m?._flashcardNavigate){m.tabIndex=-1;m.focus({preventScroll:true});}
});
// Native selects remain the source of truth for saved sets and grade filters.
// A top-layer menu avoids clipping by the animated shelf or board zoom container.
let selectSequence=0;
function enhanceSelect(m,select){
  const trigger=document.createElement('button');trigger.type='button';trigger.className='flashcard-select-trigger';
  trigger.setAttribute('aria-label',select.getAttribute('aria-label')||'Choose a set');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  trigger.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
  const caption=trigger.firstElementChild,menu=document.createElement('div');menu.className='flashcard-select-menu';menu.setAttribute('popover','auto');menu.setAttribute('role','listbox');menu.setAttribute('aria-label',trigger.getAttribute('aria-label'));
  menu.id='flashcard-select-'+(++selectSequence);trigger.setAttribute('aria-controls',menu.id);trigger.popoverTargetElement=menu;
  select.hidden=true;select.after(trigger);m.append(menu);
  const open=()=>menu.matches(':popover-open');
  const close=()=>{if(open())menu.hidePopover();};
  function sync(){caption.textContent=select.selectedOptions[0]?.textContent||'No sets yet';trigger.disabled=select.disabled||!select.options.length;trigger.title=caption.textContent;for(const b of menu.querySelectorAll('[role=option]'))b.setAttribute('aria-selected',String(b.dataset.value===select.value));}
  function position(){if(!open())return;const r=trigger.getBoundingClientRect();const width=Math.min(Math.max(r.width,220),innerWidth-16);menu.style.width=width+'px';menu.style.maxHeight=Math.min(300,innerHeight-16)+'px';menu.style.left=Math.max(8,Math.min(r.left,innerWidth-width-8))+'px';const h=menu.offsetHeight;menu.style.top=Math.max(8,Math.min(r.bottom+6+h<=innerHeight-8?r.bottom+6:r.top-h-6,innerHeight-h-8))+'px';}
  function render(){menu.replaceChildren();for(const child of select.children){const group=child.tagName==='OPTGROUP'?child:null;if(group){const title=document.createElement('div');title.className='flashcard-select-group';title.textContent=group.label;menu.append(title);}for(const option of group?[...group.children]:[child]){if(option.hidden)continue;const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.dataset.value=option.value;b.textContent=option.textContent;b.disabled=option.disabled||Boolean(group?.disabled);b.onclick=e=>{e.stopPropagation();select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));sync();close();trigger.focus({preventScroll:true});};menu.append(b);}}sync();}
  function show(){if(!trigger.disabled&&!open())trigger.click();}
  // The native invoker prevents light-dismiss from closing then reopening on the same click.
  trigger.onclick=e=>e.stopPropagation();
  menu.addEventListener('beforetoggle',e=>{if(e.newState==='open'){render();m.classList.add('flashcard-select-open');queueMicrotask(()=>{if(open()){position();(menu.querySelector('[aria-selected=true]:not(:disabled)')||menu.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});}});}});
  trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();e.stopPropagation();show();}};
  let typed='',typeTimer=0;
  menu.onkeydown=e=>{const buttons=[...menu.querySelectorAll('button:not(:disabled)')],at=buttons.indexOf(document.activeElement);let target;
    if(e.key==='ArrowDown')target=buttons[(at+1)%buttons.length];
    else if(e.key==='ArrowUp')target=buttons[(at-1+buttons.length)%buttons.length];
    else if(e.key==='Home')target=buttons[0];else if(e.key==='End')target=buttons.at(-1);
    else if(e.key==='Escape'){e.preventDefault();close();trigger.focus({preventScroll:true});}
    else if(e.key==='Tab'){close();trigger.focus({preventScroll:true});}
    else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&e.key!==' '){typed+=e.key.toLowerCase();clearTimeout(typeTimer);typeTimer=setTimeout(()=>typed='',600);target=buttons.find(b=>b.textContent.toLowerCase().startsWith(typed));}
    if(target){e.preventDefault();target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}e.stopPropagation();
  };
  menu.addEventListener('toggle',()=>{const isOpen=open();trigger.setAttribute('aria-expanded',String(isOpen));m.classList.toggle('flashcard-select-open',isOpen);if(isOpen)position();else if(pointerInteraction&&document.activeElement===trigger)trigger.blur();});
  menu.addEventListener('pointerdown',e=>e.stopPropagation());
  menu.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  const observer=new MutationObserver(()=>{sync();if(open()){render();position();}});observer.observe(select,{subtree:true,childList:true,characterData:true,attributes:true});
  const resize=new ResizeObserver(position);resize.observe(trigger);
  select.addEventListener('change',sync);window.addEventListener('resize',position);window.addEventListener('scroll',position,true);sync();
  return {sync,cleanup(){close();clearTimeout(typeTimer);observer.disconnect();resize.disconnect();select.removeEventListener('change',sync);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);menu.remove();}};
}
function setup(m){
  const type=m.dataset.type,config={abc:['.abc-card','.abc-next','current','remaining'],numberflashcards:['.number-flashcards-card','.number-flashcards-next','current','remaining'],cvcword:['.cvcword-card','.cvcword-next','currentWord','remainingWords'],highfrequency:['.highfrequency-card','.highfrequency-next','currentWord','remainingWords'],customflashcards:['.customflashcards-card','.customflashcards-next','currentCardId','remainingCardIds']}[type];if(!config)return;
  const [cardSelector,nextSelector,currentKey,remainingKey]=config,card=m.querySelector(cardSelector),next=m.querySelector(nextSelector),get=m._boardGetState,set=m._boardSetState;if(!card||!next||!get||!set)return;
  let items=[],index=0,timer=0,animation=null;
  const signature=state=>JSON.stringify([current(state),state[remainingKey]]);
  let deckSignature='';
  const controls=document.createElement('div');controls.className='flashcard-navigation';controls.setAttribute('aria-label','Flashcard navigation');const previous=document.createElement('button');previous.type='button';previous.className='flashcard-back';previous.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' ;previous.setAttribute('aria-label','Previous card');previous.title='Previous card';next.className='flashcard-forward';next.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' ;next.setAttribute('aria-label','Next card');next.title='Next card';controls.append(previous,next);m.append(controls);
  const setControls=m.querySelector('.abc-controls,.cvcword-controls,.highfrequency-controls,.customflashcards-controls');
  if(setControls){
    const shelf=document.createElement('div');shelf.className='flashcard-tools';
    setControls.before(shelf);shelf.append(setControls);setControls.classList.add('flashcard-set-controls');
  }
  const selectors=[...m.querySelectorAll('.flashcard-set-controls select')].map(select=>enhanceSelect(m,select));
  card.removeAttribute('title');
  m._flashcardNavigate=delta=>{
    if(delta<0){previous.click();return;}
    if(get().completed){card.querySelector('.flashcard-shuffle')?.click();return;}
    next.click();
  };
  const counter=document.createElement('span');counter.className='flashcard-counter';counter.setAttribute('aria-live','polite');const header=m.querySelector('header');(header||m).append(counter);header?.classList.add('has-flashcard-counter');
  const current=s=>type==='cvcword'?{word:s.currentWord,category:s.currentCategory}:s[currentKey];
  const valid=v=>type==='cvcword'?Boolean(v?.word):Boolean(v);
  function update(){counter.textContent=items.length?`${index+1}/${items.length}`:'0/0';counter.title=`${Math.max(0,items.length-index-1)} cards remaining`;counter.setAttribute('aria-label',`Card ${items.length?index+1:0} of ${items.length}; ${Math.max(0,items.length-index-1)} remaining`);previous.disabled=index<=0;next.disabled=!items.length||Boolean(get().completed)}
  function rebuild(){const state=get();items=[current(state),...(state[remainingKey]||[])].filter(valid);index=0;deckSignature=signature(state);update()}
  function sync(){if(valid(current(get()))&&signature(get())!==deckSignature)rebuild()}
  function show(delta){sync();const at=index+delta;if(at<0||at>=items.length)return;index=at;const state=get();state.completed=false;state[remainingKey]=items.slice(index+1);if(type==='cvcword'){state.currentWord=items[index].word;state.currentCategory=items[index].category}else state[currentKey]=items[index];set(state);deckSignature=signature(get());update();animation?.cancel();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)animation=card.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});notifyBoardChanged('flashcard-navigation')}
  previous.onclick=()=>show(-1);
  next.addEventListener('click',e=>{sync();if(index===items.length-1)return;e.preventDefault();e.stopImmediatePropagation();show(1)},true);
  card.addEventListener('click',e=>{if(e.target.closest('.flashcard-shuffle')){changed(e);return}sync();if(!items.length||index===items.length-1)return;e.preventDefault();e.stopImmediatePropagation();show(1)},true);
  const changed=e=>{if(e.target.closest('.flashcard-navigation'))return;clearTimeout(timer);timer=setTimeout(()=>{if(signature(get())!==deckSignature)rebuild();else update()},460)};
  m.addEventListener('change',changed);m.addEventListener('input',changed);m.addEventListener('click',changed);
  m._boardGetState=()=>{sync();return {...get(),cardNavigation:{items:structuredClone(items),index}}};
  m._boardSetState=state=>{set(state);selectors.forEach(control=>control.sync());const saved=state?.cardNavigation;if(saved&&Array.isArray(saved.items)&&saved.items.length<=1000){items=saved.items.filter(valid);index=Math.max(0,Math.min(items.length-1,Number(saved.index)||0));deckSignature=signature(get());update()}else rebuild()};
  const cleanup=m._cleanup;m._cleanup=()=>{selectors.forEach(control=>control.cleanup());clearTimeout(timer);animation?.cancel();delete m._flashcardNavigate;cleanup?.()};rebuild();
}
window.TeacherTilesFlashcardNavigation=Object.freeze({setup});})();

;
(()=>{'use strict';
const units={weeks:604800000,days:86400000,hours:3600000,minutes:60000,seconds:1000};
function normalize(s={}){return {event:String(s.event||'').slice(0,120),target:Number.isFinite(Date.parse(s.target))?new Date(s.target).toISOString():'',unit:Object.hasOwn(units,s.unit)?s.unit:'days'}}
function remaining(target,unit,now=Date.now()){return Math.ceil(Math.max(0,Date.parse(target)-now)/units[unit])||0}
function fit(m){
 const display=m.querySelector('.countdown-display'),content=m.querySelector('.countdown-content');
 if(!content||!display.clientHeight||!display.clientWidth)return;
 let low=.05,high=1;
 for(let i=0;i<9;i++){const scale=(low+high)/2;content.style.setProperty('--countdown-fit',scale);if(content.scrollHeight<=display.clientHeight&&content.scrollWidth<=display.clientWidth)low=scale;else high=scale}
 content.style.setProperty('--countdown-fit',low);
}
function render(m,state){
 const s=normalize(state),ready=!!s.target,amount=remaining(s.target,s.unit);
 m.querySelector('.countdown-event').textContent=s.event||'Your Event';
 const number=m.querySelector('.countdown-number'),value=ready?amount.toLocaleString():'—';
 if(number.textContent!==value)number.textContent=value;
 number.style.fontSize=`calc(min(52cqh,${Math.min(65,160/value.length)}cqw) * var(--countdown-fit,1))`;
 m.querySelector('.countdown-unit').textContent=ready&&amount===0?"It's time!":(amount===1?s.unit.slice(0,-1):s.unit)+' remaining';
 m.querySelector('.countdown-date').textContent=ready?new Date(s.target).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'Choose a date and time';
 m.querySelector('.countdown-metric').textContent=s.unit[0].toUpperCase()+s.unit.slice(1)+' ↻';
 fit(m);
}
function setup(m){
 let state=normalize(),timer=0,visible=true,disposed=false;
 const form=m.querySelector('.countdown-form'),name=form.elements.event,date=form.elements.target,edit=m.querySelector('.countdown-edit'),metric=m.querySelector('.countdown-metric');
 function localDate(iso){if(!iso)return '';const d=new Date(iso);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
 function tick(){clearTimeout(timer);render(m,state);if(!disposed&&visible&&!document.hidden&&state.target&&Date.parse(state.target)>Date.now())timer=setTimeout(tick,state.unit==='seconds'?1000:Math.min(60000,Math.max(1000,(Date.parse(state.target)-Date.now())%units[state.unit]+20)))}
 function editing(open){form.hidden=!open;m.classList.toggle('is-editing',open);edit.setAttribute('aria-expanded',String(open));if(open){name.value=state.event;date.value=localDate(state.target);name.focus({preventScroll:true})}}
 edit.addEventListener('click',()=>editing(form.hidden));
 form.querySelector('.countdown-cancel').addEventListener('click',()=>editing(false));
 form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const target=new Date(date.value);if(!Number.isFinite(target.getTime()))return;state=normalize({event:name.value.trim(),target:target.toISOString(),unit:state.unit});editing(false);tick();notifyBoardChanged('countdown-event')});
 metric.addEventListener('click',()=>{const keys=Object.keys(units);state.unit=keys[(keys.indexOf(state.unit)+1)%keys.length];tick();notifyBoardChanged('countdown-unit')});
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;tick()});observer.observe(m);
 const resize=new ResizeObserver(()=>fit(m));resize.observe(m.querySelector('.countdown-display'));
 document.addEventListener('visibilitychange',tick);
 m._boardGetState=()=>({...state});m._boardSetState=s=>{state=normalize(s);editing(!state.target);tick()};
 const cleanup=m._cleanup;m._cleanup=()=>{disposed=true;clearTimeout(timer);observer.disconnect();resize.disconnect();document.removeEventListener('visibilitychange',tick);cleanup?.()};
 editing(true);tick();
}
window.TeacherTilesCountdown=Object.freeze({setup,render,remaining});})();

;
window.TeacherTilesTimerColors=Object.freeze({blue:'#6f8fb7',green:'#6ea67d',amber:'#d49d45',rose:'#c8798d',purple:'#8c7bc3',teal:'#58a3a0',midnight:'#30343b',creme:'#eadfc6'});
window.TeacherTilesNeonColors=Object.freeze({blue:'#20baff',green:'#64ff45',amber:'#ffb51b',rose:'#ff36a9',purple:'#c15bff',teal:'#19ffe4',midnight:'#637dff',creme:'#f5ff71'});
window.TeacherTilesNeonColorLabels=Object.freeze({blue:'Electric Blue',green:'Laser Green',amber:'Neon Orange',rose:'Hot Pink',purple:'Ultraviolet',teal:'Electric Mint',midnight:'Electric Indigo',creme:'Neon Yellow'});

;
(() => {
  'use strict';
  function setup(m){
    window.TeacherTilesSettings.ensure(m);
    const panel=m.querySelector('.tile-settings-panel');
    const row=document.createElement('div');row.className='tile-settings-switch-row';
    const label=document.createElement('span');label.textContent='Show Finish Time';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='tile-settings-switch timer-finish-toggle';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label','Show Finish Time');toggle.innerHTML='<i aria-hidden="true"></i>';row.append(label,toggle);panel.append(row);
    let state={running:false,left:0,total:0,endAt:0},lastKey='',lastTime='';
    const statuses=[];
    if(m.classList.contains('timer-module'))statuses.push(m.querySelector('.timer-status'));
    else for(const number of m.querySelectorAll('.hourglass-countdown,.candle-countdown,.scene-countdown')){
      const status=document.createElement('div');status.className='interactive-timer-status';number.after(status);statuses.push(status);
    }
    function refresh(){
      const enabled=m.dataset.showFinishTime==='true',running=state.running&&state.left>0;
      toggle.setAttribute('aria-checked',String(enabled));
      const key=enabled&&running?String(state.endAt):'';
      if(key!==lastKey){lastKey=key;lastTime=key?new Date(state.endAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'';}
      const text=state.left<=0?(state.total>0?'DONE':'READY'):running?'RUNNING':state.left<state.total?'PAUSED':'READY';
      for(const status of statuses){
        if(!status)continue;
        const value=lastTime?`${text} · ${lastTime}`:text;
        if(status.textContent!==value)status.textContent=value;
        if(m.dataset.type==='interactive')status.hidden=!enabled;
        status.classList.toggle('has-finish-time',!!lastTime);
        status.title=lastTime?`Finishes at ${lastTime}`:'';
      }
    }
    toggle.addEventListener('click',()=>{m.dataset.showFinishTime=String(m.dataset.showFinishTime!=='true');refresh();notifyBoardChanged('timer-finish-time')});
    return next=>{state=next;refresh()};
  }
  window.TeacherTilesTimerFinish={setup};
})();

;
(() => {
  'use strict';
  const defaults=['Home','Away'];
  const defaultColors=['#3367bd','#c33e50'];
  const palette=[
    ['Blue',defaultColors[0]],['Red',defaultColors[1]],['Green','#16804c'],['Purple','#8048b9'],
    ['Orange','#ff963e'],['Gold','#ffce46'],['Teal','#137d85'],['Pink','#e86da4'],
    ['Navy','#25365e'],['Sky','#82d2f2'],['Charcoal','#353b46']
  ];
  const teams=m=>[...m.querySelectorAll('.score-team')];

  function setColor(team,color){
    team.style.setProperty('--card',color);
    // Choose the more legible foreground for arbitrary team colors.
    const rgb=color.slice(1).match(/../g).map(hex=>{
      const c=parseInt(hex,16)/255;
      return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    });
    const light=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    team.style.setProperty('--score-ink',light>.18?'#10141d':'#fff');
  }
  const getColor=team=>team.style.getPropertyValue('--card');

  function setupColors(m,sides){
    const drawer=document.createElement('div');
    drawer.className='score-palette';
    drawer.hidden=true;
    drawer.setAttribute('role','group');
    m.querySelector('.board-tool-stage').append(drawer);
    let active=null;
    function close(){
      if(!active)return;
      active.querySelector('.score-color').setAttribute('aria-expanded','false');
      active=null;
      drawer.hidden=true;
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('keydown',escape,true);
    }
    function outside(event){
      if(!drawer.contains(event.target)&&!active.querySelector('.score-color').contains(event.target))close();
    }
    function escape(event){
      if(event.key!=='Escape')return;
      event.stopPropagation();
      active.querySelector('.score-color').focus({preventScroll:true});
      close();
    }
    function choose(color){
      if(!active)return;
      setColor(active,color);
      notifyBoardChanged('scoreboard-color');
      close();
    }
    for(const [label,color] of palette){
      const option=document.createElement('button');
      option.type='button';
      option.title=label;
      option.setAttribute('aria-label',label);
      option.style.setProperty('--swatch',color);
      option.dataset.color=color;
      option.onclick=()=>choose(color);
      drawer.append(option);
    }
    const custom=document.createElement('label');
    custom.title='Custom Color';
    custom.innerHTML='<input type="color" aria-label="Custom team color">';
    const picker=custom.firstChild;
    // The OS picker can outlast the board idle timer and its drawer.
    let pickerTeam=null;
    picker.addEventListener('click',()=>{pickerTeam=active;});
    picker.addEventListener('change',()=>{
      const team=active||pickerTeam;
      pickerTeam=null;
      if(!team)return;
      setColor(team,picker.value);
      notifyBoardChanged('scoreboard-color');
      close();
    });
    drawer.append(custom);
    for(const team of sides){
      const button=team.querySelector('.score-color');
      button.onclick=()=>{
        if(active===team){close();return;}
        close();
        pickerTeam=null;
        active=team;
        button.setAttribute('aria-expanded','true');
        drawer.setAttribute('aria-label',button.getAttribute('aria-label'));
        drawer.classList.toggle('is-away',team===sides[1]);
        picker.value=getColor(team);
        for(const option of drawer.querySelectorAll('button')){
          option.setAttribute('aria-pressed',String(option.dataset.color===picker.value));
        }
        drawer.hidden=false;
        document.addEventListener('pointerdown',outside,true);
        document.addEventListener('keydown',escape,true);
        if(button.matches(':focus-visible'))(drawer.querySelector('[aria-pressed=true]')||drawer.querySelector('button')).focus({preventScroll:true});
      };
    }
    m.addEventListener('teachertiles:idle',close);
    const deactivate=m._deactivate,cleanup=m._cleanup;
    m._deactivate=()=>{close();deactivate?.();};
    m._cleanup=()=>{close();cleanup?.();};
    return close;
  }

  function update(team,value,animate=false){
    const card=team.querySelector('.score-card');
    const number=card.querySelector('span');
    const minus=team.querySelector('.score-minus');
    const input=team.querySelector('input');
    const name=input.value.trim()||input.placeholder;
    const swatch=team.querySelector('.score-color');
    swatch.title='Change '+name+' color';
    swatch.setAttribute('aria-label',swatch.title);
    const score=Math.max(0,Math.min(9999,Math.trunc(Number(value))||0));
    const digits=String(score).padStart(2,'0');
    const previous=number.textContent;
    number.textContent=digits;
    card.style.setProperty('--digits',digits.length);
    card.disabled=score===9999;
    minus.disabled=score===0;
    card.setAttribute('aria-label','Add a point to '+name+', score '+score);
    minus.setAttribute('aria-label','Remove a point from '+name);
    if(animate && previous!==digits && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const reverse=score<Number(previous);
      card.querySelector('.score-leaf')?.remove();
      const leaf=document.createElement('i');
      leaf.className='score-leaf';
      leaf.setAttribute('aria-hidden','true');
      leaf.textContent=previous;
      card.append(leaf);
      const angle=reverse?90:-90;
      const flip=leaf.animate([
        {transform:'rotateX(0deg)'},
        {transform:'rotateX('+angle+'deg)',filter:'brightness(.6)'}
      ],{duration:155,easing:'ease-in',fill:'forwards'});
      flip.onfinish=()=>leaf.remove();
      number.getAnimations().forEach(a=>a.cancel());
      number.animate([{transform:'rotateX('+(-angle)+'deg)',filter:'brightness(.65)'},{transform:'rotateX(0deg)'}],
        {duration:175,delay:125,easing:'ease-out',fill:'backwards'});
    }
    return score;
  }

  function render(m,state){
    teams(m).forEach((team,i)=>{
      team.querySelector('input').value=String(state?.names?.[i]??defaults[i]).slice(0,20);
      const color=state?.colors?.[i];
      setColor(team,typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color.toLowerCase():defaultColors[i]);
      update(team,state?.scores?.[i]);
    });
  }

  function setup(m){
    const sides=teams(m);
    const closeColors=setupColors(m,sides);
    const current=team=>Number(team.querySelector('.score-card span').textContent);
    const change=(team,delta)=>{
      update(team,current(team)+delta,true);
      notifyBoardChanged('scoreboard-point');
    };
    for(const team of sides){
      team.querySelector('.score-card').addEventListener('click',()=>change(team,1));
      team.querySelector('.score-minus').addEventListener('click',()=>change(team,-1));
      team.querySelector('input').addEventListener('input',()=>{
        update(team,current(team));
        notifyBoardChanged('scoreboard-name');
      });
    }
    m.querySelector('.score-reset').addEventListener('click',()=>{
      sides.forEach(team=>update(team,0,true));
      notifyBoardChanged('scoreboard-reset');
    });
    m._boardGetState=()=>({scores:sides.map(current),colors:sides.map(getColor),names:sides.map(t=>t.querySelector('input').value)});
    m._boardSetState=state=>{closeColors();render(m,state);};
    render(m);
  }
  window.TeacherTilesScoreboard={setup,render};
})();

;
(() => {
  'use strict';
  if (window.TeacherTilesPracticeClock) return;

  const wrap = n => ((n % 720) + 720) % 720;
  const normalize = data => ({
    minutes: Number.isFinite(data?.minutes) ? wrap(Math.round(data.minutes)) : 610,
    showTime: data?.showTime !== false
  });

  function face() {
    let marks = '';
    for (let i = 1; i <= 60; i++) {
      const angle = i * 6;
      if (i % 5) {
        marks += `<path transform="rotate(${angle})" d="M0 -139v4" stroke="#174ca9" stroke-width="4.2" stroke-linecap="round"/>`;
      } else {
        const a = angle * Math.PI / 180;
        const label = (r, size, color, value) =>
          `<text x="${r*Math.sin(a)}" y="${-r*Math.cos(a)+size*.35}" font-size="${size}" fill="${color}">${value}</text>`;
        marks += label(137, 12, '#124899', i) + label(110, 35, '#ce251f', i/5);
      }
    }
    return `<g aria-hidden="true">
      <circle r="154" cy="2" fill="#e5ad1c"/>
      <circle r="153" fill="#ffe62b" stroke="#ffed65" stroke-width="2"/>
      <g text-anchor="middle" font-family="Nunito, 'Arial Rounded MT Bold', system-ui, sans-serif" font-weight="850">${marks}</g>
    </g>
    <g class="practice-hand" role="slider" tabindex="0" aria-label="Hour hand" aria-valuemin="1" aria-valuemax="12">
      <path fill="#d91e39" d="M-11 0L-13 -48Q-13 -51 -12 -54L-5 -92Q0 -101 5 -92L12 -54Q13 -51 13 -48L11 0Z"/>
      <path class="practice-hit" d="M0 -16V-94"/>
    </g>
    <g class="practice-hand" role="slider" tabindex="0" aria-label="Minute hand" aria-valuemin="0" aria-valuemax="59">
      <path fill="#3166ca" d="M-10 0L-5.5 -113Q0 -124 5.5 -113L10 0Z"/>
      <path class="practice-hit" d="M0 -16V-118"/>
    </g>
    <g pointer-events="none" aria-hidden="true">
      <circle r="15" fill="#3166ca"/><circle r="6.5" fill="#352d2d" stroke="#f6e7ce" stroke-width="1.3"/>
    </g>`;
  }

  function build(tile, data, interactive) {
    const dial = tile.querySelector('.practice-dial');
    const readout = tile.querySelector('.practice-time');
    const toggle = tile.querySelector('[data-clock-toggle]');
    dial.innerHTML = face();
    const [hour, minute] = dial.querySelectorAll('.practice-hand');
    let state = normalize(data), drag;
    // Use an unwrapped angle during play so crossing twelve never reverses the animation.
    let position = state.minutes, minutePosition = position % 60;
    function paint() {
      const h = Math.floor(state.minutes / 60) || 12;
      const m = state.minutes % 60;
      hour.style.transform = 'rotate(' + position/2 + 'deg)';
      minute.style.transform = 'rotate(' + minutePosition*6 + 'deg)';
      hour.setAttribute('aria-valuenow', h);
      minute.setAttribute('aria-valuenow', m);
      readout.hidden = !state.showTime;
      readout.textContent = h + ':' + String(m).padStart(2,'0');
      toggle.textContent = state.showTime ? 'Hide Time' : 'Show Time';
    }
    paint();
    if (!interactive) return;

    function change(value) {
      minutePosition += ((value - position) % 60 + 90) % 60 - 30;
      position = value;
      state.minutes = wrap(Math.round(position));
      paint();
    }
    const notify = () => notifyBoardChanged('manipulativeclock');
    toggle.onclick = () => {
      state.showTime = !state.showTime;
      paint();
      notify();
    };
    function polar(event) {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(dial.getScreenCTM().inverse());
      return {angle:Math.atan2(point.x,-point.y)*180/Math.PI, radius:Math.hypot(point.x,point.y)};
    }
    dial.addEventListener('pointerdown', e => {
      const hand = e.target.closest('.practice-hand');
      if (!hand || drag || e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      const {angle,radius} = polar(e);
      // When the hands overlap, the shorter hand is still reachable near the hub.
      const close = Math.cos(position*5.5*Math.PI/180) > .974;
      const isHour = close ? radius < 76 : hand === hour;
      drag = {id:e.pointerId, isHour, angle, degrees:0, start:position};
      dial.setPointerCapture(e.pointerId);
      dial.classList.add('moving');
      if (!isHour) dial.classList.add('sweeping');
    });
    function move(e) {
      if (drag?.id !== e.pointerId) return;
      const {angle,radius} = polar(e);
      if (radius < 12) return;
      drag.degrees += (angle - drag.angle + 540) % 360 - 180;
      drag.angle = angle;
      // Keep the chosen minutes when adjusting hours. The minute hand carries the hour.
      change(drag.start + (drag.isHour ? 60*Math.round(drag.degrees/30) : drag.degrees/6));
    }
    function finish(e) {
      if (drag?.id !== e.pointerId) return;
      if (e.type === 'pointerup') move(e);
      const {start} = drag;
      drag = null;
      dial.classList.remove('moving','sweeping');
      change(e.type === 'pointercancel' ? start : Math.round(position));
      if (wrap(start) !== state.minutes) notify();
    }
    dial.addEventListener('pointermove', move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) dial.addEventListener(name,finish);
    for (const hand of [hour, minute]) {
      hand.addEventListener('keydown', e => {
        const step = {ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
        if (!step || drag) return;
        e.preventDefault();
        e.stopPropagation();
        change(position + step * (hand === hour ? 60 : e.shiftKey ? 5 : 1));
        notify();
      });
    }
    tile._boardGetState = () => ({...state});
    tile._boardSetState = saved => {
      drag = null;
      dial.classList.remove('moving','sweeping');
      state = normalize(saved);
      position = state.minutes;
      minutePosition = position % 60;
      paint();
    };
  }
  window.TeacherTilesPracticeClock = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();

;
/* Shared, deliberately explicit export boundary. New tile state must opt in here. */
(function(root){
  'use strict';
  const VERSION=1, MAX_BYTES=600000;
  const text=(value,max=4000)=>String(value??'').normalize('NFKC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max);
  const num=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
  const escape=value=>text(value,30000).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Preserve only formatting tags; attributes, links, embeds and executable content never cross this boundary.
  function html(value){return text(value,30000).replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|iframe|object|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<[^>]*>/g,tag=>{const m=tag.match(/^<\s*(\/?)\s*(b|strong|i|em|u|s|p|div|br|ul|ol|li|h1|h2|h3|blockquote)\b[^>]*>$/i);return m?`<${m[1]}${m[2].toLowerCase()}>`:'';});}
  function raster(value){const s=String(value||'');if(s.length>400000)return '';return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)?s:'';}
  function remoteImage(value){
    const source=String(value||'');
    if(!source||source.length>4096)return '';
    try{
      const url=new URL(source);
      if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
      if(!['upload.wikimedia.org','thumb.wikimedia.org'].includes(url.hostname))return '';
      if(!url.pathname.startsWith('/wikipedia/commons/'))return '';
      return url.href;
    }catch{return '';}
  }
  function commonsSource(value){
    const source=String(value||'');
    if(!source||source.length>4096)return '';
    try{
      const url=new URL(source);
      if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
      if(url.hostname!=='commons.wikimedia.org'||!url.pathname.startsWith('/wiki/File:'))return '';
      return url.href;
    }catch{return '';}
  }
  const image=value=>raster(value)||(/^https:\/\/flagcdn\.io\/flags\/4x3\/[a-z]{2}(?:-[a-z0-9]+)?\.svg$/.test(String(value||''))?String(value):'')||(/^(?:assets|stickers|tiles)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_. -]+\.(?:png|webp|jpg|jpeg|gif|svg)(?:\?v=[a-zA-Z0-9_-]+)?$/.test(String(value||''))?String(value):'');
  const templateImage=value=>raster(value)||remoteImage(value);
  const token=v=>/^[a-zA-Z0-9# ._-]{1,80}$/.test(String(v||''))?String(v):'';
  const list=(v,max=100)=>Array.isArray(v)?v.slice(0,max):[];
  const ADVENT_EMOJIS=['🎁','⭐','❄️','🎄','🍪','🎨','📚','🎉'];
  // Public templates and local restores accept the same bounded manipulative state.
  function getMathInteger(value,min,max,fallback) {
    return Number.isFinite(value) ? Math.max(min,Math.min(max,Math.round(value))) : fallback;
  }
  function getMathState(type,input) {
    const s=input||{};
    const integer=getMathInteger;
    switch(type) {
      case 'fractionbars': {
        const rows = integer(s.rows, 1, 5, 3);
        const pieces = list(s.pieces, 60)
          .filter(piece => piece && [1,2,3,4,5,6,8,10,12].includes(piece.d))
          .map(piece => ({
            d: piece.d,
            row: integer(piece.row, 0, rows - 1, 0),
            x: integer(piece.x, 0, 120 - 120 / piece.d, 0)
          }));
        return {rows, pieces, labels: s.labels !== false};
      }
      case 'geoboard':
        return {bands:list(s.bands,24).filter(Boolean).map(b=>({
          color:integer(b.color,0,4,0),points:list(b.points,35).filter(i=>Number.isInteger(i)&&i>=0&&i<35)
        })).filter(b=>b.points.length),color:integer(s.color,0,4,0)};
      case 'numberbonds': {
        const total = integer(s.total, 1, 20, 10);
        const legacyLeft = integer(s.left, 0, total, Math.floor(total / 2));
        const values = list(s.parts, 5);
        const parts = [];
        let remaining = total;
        for (const value of values.length >= 2 ? values.slice(0, -1) : [legacyLeft]) {
          const count = integer(value, 0, remaining, 0);
          parts.push(count);
          remaining -= count;
        }
        parts.push(remaining);
        return {total, parts, left: parts[0], hide: integer(s.hide, -1, parts.length, -1)};
      }
      case 'rekenrek': {
        // Flat offsets from each bead's packed-left position. A nondecreasing
        // offset keeps the beads ordered. Legacy boards stored only counts.
        const offsets = [];
        const beads = [];
        for (let row = 0; row < 10; row++) {
          const count = integer(s.beads?.[row], 0, 10, 0);
          let previous = 0;
          let left = 0;
          for (let col = 0; col < 10; col++) {
            const saved = s.offsets?.[row * 10 + col];
            const fallback = col < count ? 0 : 148;
            previous = integer(saved, previous, 148, Math.max(previous, fallback));
            offsets.push(previous);
            if (previous < 74) left++;
          }
          beads.push(left);
        }
        return {rows: integer(s.rows,1,10,2), beads, offsets,
          colors: [integer(s.colors?.[0],0,11,0),integer(s.colors?.[1],0,11,1)]};
      }
      case 'placevalue':
        return {digits:Array.from({length:7},(_,i)=>integer(s.digits?.[i],0,9,[0,3,2,5,4,0,0][i])),expanded:s.expanded!==false,showValue:s.showValue!==false};
      case 'arrays':
        return {rows:integer(s.rows,1,10,4),cols:integer(s.cols,1,12,6),divide:s.divide===true,show:s.show!==false};
      case 'protractor':
        return {base:integer(s.base,-360,360,0),angle:integer(s.angle,0,180,60),show:s.show!==false};
      case 'measuringcups':
        return {levels:Array.from({length:Array.isArray(s.levels)?Math.max(2,Math.min(5,s.levels.length)):2},
          (_,i)=>integer(s.levels?.[i],0,8,i===0?8:0)),ml:s.ml===true};
      case 'solids':
        return {shape:integer(s.shape,0,7,0),yaw:Math.round(num(s.yaw,-360,360,32)),pitch:Math.round(num(s.pitch,-90,90,-23)),net:s.net===true&&s.shape!==4};
      case 'longdivision':
        return {dividend:integer(s.dividend,0,99999,847),divisor:integer(s.divisor,1,99,7),step:integer(s.step,0,20,0)};
      case 'probabilitybag': {
        const colors=[0,1,2,3];
        const counts=colors.map(i=>integer(s.counts?.[i],0,12,[4,3,2,1][i]));
        const replace=s.replace!==false;
        const results=colors.map(i=>integer(s.results?.[i],0,replace?1000000:counts[i],0));
        return {counts,results,replace,last:integer(s.last,-1,3,-1)};
      }
    }
  }
  // Only persist the activity itself, never pending input, audio or gestures.
  function getLiteracyState(type,input) {
    const s=input||{};
    const integer=(value,lo,hi,fallback)=>Number.isInteger(value)?Math.max(lo,Math.min(hi,value)):fallback;
    switch(type) {
      case 'magneticletters':
        return {
          mode:integer(s.mode,0,2,0),
          pieces:list(s.pieces,60).filter(p=>typeof p?.value==='string'&&/^[a-zA-Z]{1,3}$/.test(p.value))
            .map(p=>({value:p.value,x:integer(p.x,0,1000,500),y:integer(p.y,0,1000,500)}))
        };
      case 'sentencebuilder': {
        const sentence=text(s.sentence,112).trim().replace(/\s+/g,' ')||'The little fox jumped over the log.';
        const words=sentence.replace(/[.!?]$/,'').trim().split(' ');
        const ids=words.map((_,i)=>i);
        const valid=a=>[...new Set(list(a,112).filter(i=>ids.includes(i)))];
        const order=valid(s.order);
        return {
          sentence,order:order.length===ids.length?order:ids.slice().reverse(),
          placed:valid(s.placed),capital:s.capital===true,
          mark:['.','?','!'].includes(s.mark)?s.mark:''
        };
      }
      case 'phonicsboard':
        return {group:integer(s.group,0,5,0),sound:integer(s.sound,0,23,0)};
      case 'syllablesplitter': {
        const word=text(s.word,28).replace(/[^A-Za-z]/g,'')||'butterfly';
        const cuts=Array.isArray(s.cuts)?[...new Set(list(s.cuts,27)
          .filter(i=>Number.isInteger(i)&&i>0&&i<word.length))].sort((a,b)=>a-b):null;
        return {word,cuts};
      }
      case 'wordfamilies':
        return {family:integer(s.family,0,50,0),onset:integer(s.onset,0,15,0)};
      case 'handwritingmodel':
        return {letter:integer(s.letter,0,25,0),lower:s.lower===true,slow:s.slow===true};
    }
  }
  // Toy models store the chosen setup, never animation frames or pointer state.
  function getScienceState(type,input) {
    const s=input||{};
    const bound=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):fallback;
    switch(type) {
      case 'solarsystem':
        return {planet:bound(s.planet,0,8,2),focus:s.focus===true,speed:bound(s.speed,0,3,1),paused:s.paused===true,day:bound(s.day,0,100000000,0)};
      case 'moonphases':
        return {phase:bound(s.phase,0,7,3),showToday:s.showToday!==false,labels:s.labels!==false,south:s.south===true};
      case 'circuitbuilder': {
        const initial=[{kind:0,x:107,y:62},{kind:1,x:370,y:62},{kind:2,x:107,y:184},{kind:2,x:370,y:184}];
        const parts=[];
        for(const p of Array.isArray(s.parts)?list(s.parts,16):initial){
          const kind=bound(p?.kind,0,2,2);
          if(!kind&&parts.some(q=>q.kind===0))continue;
          parts.push({kind,x:bound(p?.x,48,432,240),y:bound(p?.y,43,218,125),closed:kind===1&&p?.closed===true});
        }
        const wires=[];
        for(const pair of list(s.wires,40)){
          if(!Array.isArray(pair)||![2,4].includes(pair.length)||!pair.slice(0,2).every(n=>Number.isInteger(n)&&n>=0&&n<parts.length*2))continue;
          const [a,b]=pair;
          if(a===b||wires.some(w=>w[0]===a&&w[1]===b||w[0]===b&&w[1]===a))continue;
          wires.push(pair.length===4?[a,b,bound(pair[2],8,472,240),bound(pair[3],8,242,125)]:[a,b]);
        }
        return {parts,wires};
      }
      case 'microscope':
        return {slide:bound(s.slide,0,3,0),zoom:bound(s.zoom,0,2,0),x:bound(s.x,-500,500,0),y:bound(s.y,-500,500,0),labels:s.labels!==false};
      case 'humanbody':
        return {showNudity:s.showNudity===true,selected:bound(s.selected,0,5,0),second:bound(s.second,0,5,4),compare:s.compare===true,zoom:bound(s.zoom,0,2,0)};
      case 'magnetlab': {
        const initial=[{kind:0,x:118,y:125},{kind:0,x:362,y:125}];
        const pieces=(Array.isArray(s.pieces)?list(s.pieces,14):initial).map(p=>({
          kind:bound(p?.kind,0,2,0),x:bound(p?.x,0,480,240),y:bound(p?.y,0,250,125),
          turn:bound(p?.turn,0,3,0),flip:p?.flip===true
        }));
        return {pieces,auto:s.auto!==false};
      }
    }
  }
  function getGeographyState(type,input) {
    const s=input||{};
    const integer=(v,a,b,d)=>Number.isInteger(v)?Math.min(b,Math.max(a,v)):d;
    if(type==='timeline'){
      const events=[];
      let budget=320000;
      for(const item of list(s.events,32)){
        const title=text(item?.title,68).trim(),date=text(item?.date,28).trim();
        if(!title||!date)continue;
        const data=raster(item.image);
        const image=data.length<=budget?data:'';
        budget-=image.length;
        events.push({title,date,details:text(item.details,500).trim(),image,art:integer(item.art,0,4,0)});
      }
      return {events};
    }
    if(type==='globe'){
      return {lon:num(s.lon,-180,180,-78),lat:num(s.lat,-90,90,24),
        zoom:integer(s.zoom,0,3,0),labels:integer(s.labels,0,3,1),grid:s.grid===true,place:text(s.place,80)};
    }
    if(type==='communitybuilder'){
      const cells=Array.from({length:60},(_,i)=>integer(s.cells?.[i],0,12,0));
      return {cells,grid:s.grid!==false};
    }
  }
  function getClassroomState(type,input) {
    const source=input||{};
    const integer=(value,min,max,fallback)=>Math.round(num(value,min,max,fallback));
    function getNames(key,defaults) {
      const names=list(source[key],8).map(value=>text(value,38).trim()).filter(Boolean);
      return names.length>=2?names:defaults;
    }
    if(type==='stationrotation'){
      const stations=getNames('stations',['Reading','Writing','Word Work']);
      const groups=getNames('groups',['Blue Team','Green Team','Orange Team']);
      const seconds=integer(source.seconds,5,5940,300);
      return {
        stations,groups,seconds,timed:source.timed!==false,
        round:integer(source.round,0,stations.length-1,0),
        remaining:integer(source.remaining,0,seconds,seconds)
      };
    }
    if(type==='choiceboard'||type==='communicationboard'){
      const communication=type==='communicationboard';
      const defaults=communication
        ? [['Yes',16],['No',17],['Help',18],['Stop',23],['Water',19],['Bathroom',20],['Snack',21],['Break',13],['More',22],['Quiet',24],['I want',26],['All done',27]]
        : [['Read',1],['Draw',6],['Play a Game',8],['Listen',10],['Write',0],['Take a Break',13]];
      let budget=300000;
      const cards=list(source.cards,16).map(card=>{
        const image=raster(card?.image);
        const accepted=image.length<=budget?image:'';
        budget-=accepted.length;
        return {
          label:text(card?.label,48).trim(),
          icon:integer(card?.icon,0,27,0),
          image:accepted
        };
      }).filter(card=>card.label);
      return {
        cards:cards.length?cards:defaults.map(([label,icon])=>({label,icon,image:''})),
        build:communication&&source.build===true
      };
    }
    if(type==='popits')return {};
    if(type==='texttospeech'){
      return {
        passage:text(source.passage??'The sun came out after the rain. A little bird hopped through a puddle and shook the drops from its wings.',4000),
        rate:integer(source.rate,5,20,10),
        language:text(source.language,35),
        words:source.words===true
      };
    }
    // A camera session and its annotations stay on the device.
    if(type==='documentcamera')return {};
    function getItems(value,defaults,max) {
      const rows=Array.isArray(value)?list(value,max):defaults.map(([label,icon])=>({label,icon}));
      return rows.map(row=>({
        label:text(row?.label,60).trim(),
        icon:integer(row?.icon,0,15,0),
        done:row?.done===true
      })).filter(row=>row.label);
    }
    if(type==='firstthen'){
      const defaults=[['Write a Story',0],['Read a Book',1]];
      const items=getItems(source.items,defaults,2);
      return {items:items.length===2?items:getItems(null,defaults,2)};
    }
    if(type==='materialsneeded'){
      return {items:getItems(source.items,[['Pencil',0],['Notebook',2],['Scissors',3],['Glue Stick',4],['Ruler',5],['Crayons',6]],16)};
    }
    if(type==='mustdomaydo'){
      return {
        items:getItems(source.items,[['Finish your story',0],['Check your spelling',2],['Turn in your work',7]],12),
        extra:getItems(source.extra,[['Read a book',1],['Draw a picture',6],['Play a math game',8]],12)
      };
    }
  }
  function getSoundSceneState(input,shared=false,type){
    const s=input||{},duration=Math.round(num(s.duration,15,7200,300));
    return {
      ...(type==='balloon'?{color:['red','orange','yellow','green','teal','blue','purple','pink'].includes(s.color)?s.color:'red'}:{}),
      mode:['timer','ambient'].includes(s.mode)?s.mode:'noise',duration,
      seed:Math.floor(num(s.seed,1,2147483647,1)),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),
      elapsed:shared?0:num(s.elapsed,0,duration,0),risk:shared?0:num(s.risk,0,1,0),failed:!shared&&s.failed===true
    };
  }
  const classicMode=s=>({mode:['ambient','timer'].includes(s.mode)?s.mode:'microphone',duration:num(s.duration,15,7200,300)});
  const visitorSettings=s=>({...classicMode(s),threshold:num(s.threshold,15,85,45),sensitivity:num(s.sensitivity,30,200,100)});
  const adapters={
    fishtank:visitorSettings,
    quietcritters:visitorSettings,
    butterflygarden:visitorSettings,
    sleepymonster:s=>({...visitorSettings(s),quietDelay:num(s.quietDelay,1.5,12,4.5),goalEnabled:s.goalEnabled!==false,sleepGoalSeconds:num(s.sleepGoalSeconds,30,3600,300)}),
    mysteryegg:s=>getSoundSceneState(s,true),
    beehive:s=>getSoundSceneState(s,true),
    allaboard:s=>getSoundSceneState(s,true),
    constructionsite:s=>getSoundSceneState(s,true),
    chickencoop:s=>getSoundSceneState(s,true),
    bouncingballs:s=>getSoundSceneState(s,true),
    volcano:s=>getSoundSceneState(s,true),
    balloon:s=>getSoundSceneState(s,true,'balloon'),
    wobblytower:s=>getSoundSceneState(s,true),
    constellations:s=>getSoundSceneState(s,true),
    stationrotation:s=>getClassroomState('stationrotation',s),
    firstthen:s=>getClassroomState('firstthen',s),
    choiceboard:s=>getClassroomState('choiceboard',s),
    communicationboard:s=>getClassroomState('communicationboard',s),
    popits:s=>getClassroomState('popits',s),
    texttospeech:s=>getClassroomState('texttospeech',s),
    materialsneeded:s=>getClassroomState('materialsneeded',s),
    mustdomaydo:s=>getClassroomState('mustdomaydo',s),
    documentcamera:s=>getClassroomState('documentcamera',s),
    timeline:s=>getGeographyState('timeline',s),
    globe:s=>getGeographyState('globe',s),
    communitybuilder:s=>getGeographyState('communitybuilder',s),
    solarsystem:s=>getScienceState('solarsystem',s),
    moonphases:s=>getScienceState('moonphases',s),
    circuitbuilder:s=>getScienceState('circuitbuilder',s),
    microscope:s=>getScienceState('microscope',s),
    humanbody:s=>getScienceState('humanbody',{...s,showNudity:false}),
    magnetlab:s=>getScienceState('magnetlab',s),
    magneticletters:s=>getLiteracyState('magneticletters',s),
    sentencebuilder:s=>getLiteracyState('sentencebuilder',s),
    phonicsboard:s=>getLiteracyState('phonicsboard',s),
    syllablesplitter:s=>getLiteracyState('syllablesplitter',s),
    wordfamilies:s=>getLiteracyState('wordfamilies',s),
    handwritingmodel:s=>getLiteracyState('handwritingmodel',s),
    fractionbars:s=>getMathState('fractionbars',s),
    geoboard:s=>getMathState('geoboard',s),
    numberbonds:s=>getMathState('numberbonds',s),
    rekenrek:s=>getMathState('rekenrek',s),
    placevalue:s=>getMathState('placevalue',s),
    arrays:s=>getMathState('arrays',s),
    protractor:s=>getMathState('protractor',s),
    measuringcups:s=>getMathState('measuringcups',s),
    solids:s=>getMathState('solids',s),
    longdivision:s=>getMathState('longdivision',s),
    probabilitybag:s=>getMathState('probabilitybag',s),
    meter:s=>({title:text(s.title||'Our Goal',100),goal:num(s.goal,.01,1000000,100),value:num(s.value,0,num(s.goal,.01,1000000,100),0),style:s.style==='square'?'square':'thermometer',color:/^#[0-9a-f]{6}$/i.test(s.color||'')?s.color:'#549de3'}),
    christmastree:s=>({mode:['ambient','timer'].includes(s.mode)?s.mode:'noise',duration:num(s.duration,10,7200,300),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),seed:Math.floor(num(s.seed,1,2147483647,1)),elapsed:0}),
    // Shared templates must not publish the teacher's class or student names.
    santaslist:s=>({title:text(s.title||"Santa's List",80),classId:'',className:'',students:[],listed:[]}),
    christmascarols:s=>({
      track:Math.round(num(s.track,0,11,0)),
      volume:Math.round(num(s.volume,0,100,55)),
      currentTime:0
    }),
    livepolls:s=>({prompt:text(s.prompt,160),options:list(s.options,8).map(o=>text(o,80)),multiple:s.multiple===true}),
    moodcheckin:s=>({allowResponseChange:s.allowResponseChange!==false}),
    respond:s=>({prompt:text(s.prompt,160)}),
    wordcloud:s=>({prompt:text(s.prompt,160),words:[]}),
    presentation:s=>{const v=s.sharedPresentation,shared=v&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.id||'')&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.templateId||'')?{id:v.id,templateId:v.templateId,title:text(v.title,100),slideCount:num(v.slideCount,1,500,1),cover:typeof v.cover==='string'&&v.cover.length<=40000?raster(v.cover):''}:null;return {presentationId:'',slideIndex:0,autoplay:s.autoplay===true,loop:s.loop===true,interval:num(s.interval,2,300,5),...(shared?{sharedPresentation:shared,previewSrc:shared.cover}:{})};},
    visualdirections:s=>({cards:list(s.cards,20).filter(c=>c&&typeof c==='object').map(c=>({title:text(c.title,80),image:image(c.image),color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#4285d4'})),mode:['numbers','ordinals','sequence'].includes(s.mode)?s.mode:'numbers',layout:['vertical','horizontal','grid'].includes(s.layout)?s.layout:'grid'}),
    halloweentimer:()=>({}),
    thanksgivingtimer:()=>({}),
    adventcalendar:s=>({
      version:1,
      title:text(s.title||'Advent Calendar',60),
      days:Math.round(num(s.days,1,24,24)),
      theme:['cranberry','evergreen','midnight','frost','sugarplum'].includes(s.theme)?s.theme:'cranberry',
      style:['panels','ribbons','stars'].includes(s.style)?s.style:'panels',
      font:['classic','elegant','playful'].includes(s.font)?s.font:'elegant',
      seed:Math.floor(num(s.seed,0,99999,0)),
      cards:Array.from({length:24},(_,index)=>{
        const card=s.cards?.[index]||{};
        return {
          title:text(card.title,80),
          text:text(card.text,500),
          image:String(card.image||'').length<=18000?raster(card.image):'',
          emoji:ADVENT_EMOJIS.includes(card.emoji)?card.emoji:ADVENT_EMOJIS[0],
          color:/^#[0-9a-f]{6}$/i.test(card.color||'')?card.color:'',
          layout:['portrait','postcard','spotlight'].includes(card.layout)?card.layout:'portrait',
          fit:card.fit==='cover'?'cover':'contain',
          // Shared templates start unopened while preserving the teacher's prizes.
          opened:false
        };
      })
    }),
    christmastimer:()=>({}),
    dreidel:s=>({result:Number.isInteger(s.result)&&s.result>=0&&s.result<4?s.result:0,color:['blue','red','orange','yellow','green','purple','pink','charcoal'].includes(s.color)?s.color:'blue'}),
    menorah:s=>({candles:Array.from({length:9},(_,i)=>s.candles?.[i]===true)}),
    thankfulturkey:s=>({title:text(s.title||'Thankful Turkey',200),feathers:list(s.feathers,30).filter(v=>typeof v==='string').map(v=>text(v,60).trim()).filter(Boolean)}),
    cookafeast:s=>({title:text(s.title,200),orientation:'horizontal',barStyle:token(s.barStyle),running:false,completed:false,dish:''}),
    pumpkincarving:s=>({cuts:list(s.cuts,100).filter(p=>typeof p==='string'&&p.length<=24000&&/^[MLAZamlz0-9eE.,\s+-]+$/.test(p))}),
    pumpkinpatch:s=>({layoutVersion:3,plants:list(s.plants,24).filter(p=>p&&typeof p==='object').map(p=>({sprite:num(p.sprite,1,4,1),color:['orange','green','yellow'].includes(p.color)?p.color:'orange',x:num(p.x,5,95,50),y:num(p.y,48,94,75),size:num(p.size,7,27,15),growth:num(p.growth,0,1,0)})),progress:0,...classicMode(s),threshold:num(s.threshold,15,85,55)}),
    trickortreat:s=>({variant:Math.round(num(s.variant,0,7,0)),lastKnock:-1,reward:null}),
    manipulativeclock:s=>({minutes:Math.round(num(s.minutes,0,719,610)),showTime:s.showTime!==false}),
    scale:s=>{
      const weight=v=>Math.round(num(v,.01,9999.99,3)*100)/100;
      const pan=values=>list(values,30).filter(v=>['apple','cube','ball','bell'].includes(v)||Number.isFinite(v)).map(v=>typeof v==='number'?weight(v):v);
      return {left:pan(s.left),right:pan(s.right),custom:weight(s.custom),totals:s.totals!==false};
    },
    pieslicer:s=>{
      const parts=Math.round(num(s.parts,1,16,4));
      return {parts,donut:s.donut===true,selected:Array.from({length:parts},(_,i)=>s.selected?.[i]===true)};
    },
    soundboxes:s=>({
      count:Math.round(num(s.count,2,5,3)),slider:s.slider===true,progress:num(s.progress,0,1000,0),multicolor:s.multicolor===true,
      letters:list(s.letters,5).map(v=>text(v,3)),colors:list(s.colors,5).map(v=>/^#[a-f0-9]{6}$/i.test(v)?v:null),
      slots:list(s.slots,5).map(v=>Number.isInteger(v)&&v>=0&&v<5?v:-1)
    }),
    counters:s=>({...(s.layoutVersion===2?{layoutVersion:2}:{}),pieces:list(s.pieces,200).filter(p=>p&&['red','blue','yellow','green'].includes(p.color)).map(p=>({color:p.color,x:num(p.x,-20000,20000,0),y:num(p.y,-20000,20000,0)}))}),
    tenssticks:s=>({pieces:list(s.pieces,120).filter(p=>p&&typeof p==='object').map((p,i)=>({id:'piece-'+i,value:[1,10,100].includes(p.value)?p.value:1,scale:p.scale===.7?.7:1,x:num(p.x,0,640,0),y:num(p.y,0,340,0)}))}),
    tensblock:s=>({value:[1,10,100].includes(s.value)?s.value:1}),
    lavalamp:s=>({color:token(s.color)}),
    countdown:s=>({event:text(s.event,120),target:Number.isFinite(Date.parse(s.target))?new Date(s.target).toISOString():'',unit:['weeks','days','hours','minutes','seconds'].includes(s.unit)?s.unit:'days'}),
    classroomjobs:s=>({version:1,classId:'',assignments:{},allowMultiple:s.allowMultiple===true,jobs:list(s.jobs,100).filter(j=>j&&typeof j==='object').map((j,i)=>({id:'job-'+i,title:text(j.title,60),icon:text(j.icon,12),image:raster(j.image)}))}),

    progressbar:s=>({title:text(s.title,200),orientation:token(s.orientation),barStyle:token(s.barStyle),startIconSrc:image(s.startIconSrc),endIconSrc:image(s.endIconSrc),running:false}),
    essentialquestion:s=>({question:text(s.question,2000),subheading:text(s.subheading,500)}),
    vocabulary:s=>({cards:list(s.cards,100).map(v=>({word:text(v.word,100),definition:text(v.definition,800)})),showDefinitions:s.showDefinitions!==false,size:token(s.size)}),
    venndiagram:s=>({title:text(s.title,100),mode:s.mode==='3'?'3':'2',headings:{a:text(s.headings?.a,100),b:text(s.headings?.b,100),c:text(s.headings?.c,100)},selectedRegion:1,items:list(s.items,100).map((v,i)=>({id:`item-${i}`,text:text(v.text,500),region:num(v.region,1,7,1)}))}),
    customflashcards:s=>({sets:list(s.sets,20).map((v,i)=>({id:`set-${i}`,name:text(v.name,40),cards:list(v.cards,60).map((c,j)=>({id:`card-${i}-${j}`,text:text(c.text,180),imageSrc:raster(c.imageSrc),imageName:text(c.imageName,120)}))})),completed:false}),
    abc:s=>({mode:token(s.mode),redVowels:s.redVowels!==false,completed:false}),
    numberflashcards:s=>({mode:token(s.mode),completed:false}),
    cvcword:s=>({category:token(s.category),completed:false}),
    highfrequency:s=>({grade:token(s.grade),completed:false}),
    robothfw:s=>({grade:token(s.grade),completed:false,started:false}),
    noise:s=>({version:1,...classicMode(s),threshold:num(s.threshold,10,100,70),sensitivity:num(s.sensitivity,50,200,100),view:token(s.view)}),
    randomnumber:s=>({min:num(s.min,-1000000,1000000,1),max:num(s.max,-1000000,1000000,100)}),
    squishy:s=>({version:1,color:token(s.color)}),
    colorpicker:s=>({color:token(s.color)}),
    interactive:s=>({mode:token(s.mode)}),
    musicscore:s=>({tempo:num(s.tempo,40,200,100),rows:num(s.rows,1,4,1),labels:s.labels!==false,notes:list(s.notes,256).map(n=>({beat:num(n.beat,0,63,0),pitch:num(n.pitch,0,127,60),duration:[1,2,4].includes(n.duration)?n.duration:1,rest:n.rest===true}))}),
    meditation:s=>({version:4,inhaleSeconds:num(s.inhaleSeconds,1,30,4),exhaleSeconds:num(s.exhaleSeconds,1,30,6),durationSeconds:num(s.durationSeconds,10,7200,60),showCues:s.showCues!==false,palette:token(s.palette)}),
    sentenceexpansion:s=>({version:1,source:list(s.source,2).map(v=>text(v)),draft:list(s.source,2).map(v=>text(v)),history:[],image:raster(s.image)}),
    wordweb:s=>({center:text(s.center,300),nodes:list(s.nodes,24).map((n,i)=>({id:`node-${i}`,text:text(n.text,400)}))}),
    image:s=>{
      const src=templateImage(s.src),previewSrc=templateImage(s.previewSrc)||src;
      const attribution=s.attribution&&typeof s.attribution==='object'?{
        url:src,
        sourceUrl:commonsSource(s.attribution.sourceUrl),
        title:text(s.attribution.title,180),
        creator:text(s.attribution.creator,240),
        license:text(s.attribution.license,100)
      }:null;
      return {src,previewSrc,border:token(s.border),borderColor:token(s.borderColor),...(attribution?.sourceUrl?{attribution}: {})};
    },
    youtube:s=>{let id='';try{const u=new URL(s.url);if(['youtube.com','www.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(u.hostname))id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.split('/').pop();}catch{}const url=/^[\w-]{11}$/.test(id)?`https://www.youtube.com/watch?v=${id}`:'';return {url,loaded:Boolean(url&&s.loaded)};},
    visualschedule:s=>({segments:list(s.segments,40).map(v=>({title:text(v.title,200),time:text(v.time,40),iconSrc:image(v.iconSrc),complete:false,size:num(v.size,24,150,44)}))}),
    todo:s=>({rows:list(s.rows,50).map(v=>({text:text(v.text,400),checked:false}))}),
    spreadsheet:s=>{const cells={},pictures={},formats={};for(const [key,value] of Object.entries(s.cells||{}).slice(0,1000))if(/^[A-Z][1-9][0-9]?$/.test(key))cells[key]=text(value,2000);for(const [key,value] of Object.entries(s.pictures||{}).slice(0,100))if(/^[A-Z][1-9][0-9]?$/.test(key)&&raster(value))pictures[key]=raster(value);for(const [key,f] of Object.entries(s.formats||{}).slice(0,1000)){if(!/^[A-Z][1-9][0-9]?$/.test(key)||!f)continue;const out={};for(const k of ['bold','italic','underline','strike'])if(f[k]===true)out[k]=true;for(const k of ['font','color','highlight','align','block'])if(token(f[k]))out[k]=token(f[k]);out.size=num(f.size,10,64,16);formats[key]=out;}return{version:3,rows:num(s.rows,1,99,12),cols:num(s.cols,1,26,6),cells,pictures,formats,columnWidths:list(s.columnWidths,26).map(v=>num(v,48,600,96)),rowHeights:list(s.rowHeights,99).map(v=>num(v,24,240,29))};}
  };
  const rich=new Set(['sticky','richtext','textbubble','essentialquestion']);
  function sanitize(snapshot,{knownTypes,presentationSources=false}={}){
    if(!snapshot||typeof snapshot!=='object')throw new Error('Choose a board to share.');
    if(snapshot.templateVersion!==undefined&&snapshot.templateVersion!==VERSION)throw new Error('This template format needs a newer app. Refresh before importing.');
    const warnings=new Set(),types=knownTypes?new Set(knownTypes):null;let count=0;
    function tile(raw,tab=false){
      if(!raw||typeof raw!=='object'||!/^[-a-z0-9]{1,60}$/.test(raw.type||''))return null;
      if(raw.type==='rainbowbreath'){raw={...raw,type:'meditation',dataset:{...raw.dataset,tileSkin:'meditation-rainbow'}};warnings.add('Rainbow Breath updated to the Meditation rainbow skin');}
      if(++count>100)throw new Error('Templates can contain at most 100 tiles, including tabs.');
      if(types&&!types.has(raw.type)){warnings.add(`${raw.type}: unavailable tile omitted`);return null;}
      if(Number(raw.templateTileVersion||1)>1){warnings.add(`${raw.type}: newer tile format omitted`);return null;}
      const t=raw.transform||{},out={templateTileVersion:1,id:`template-${count}`,schemaVersion:2,type:raw.type,transform:{left:num(t.left,-100000,100000,0),top:num(t.top,-100000,100000,0),width:num(t.width,80,2400,320),height:num(t.height,60,2400,240),uniformScale:num(t.uniformScale,.25,4,1),rotation:num(t.rotation,-360,360,0)},zIndex:count,dataset:{}};
      for(const key of ['bg','font','text','color','barColor','shape','orientation','tileSkin','timerColor','timerShape','interactiveMode','squishyColor','shapeColor','candleColor','appearanceBorderStyle','appearanceBorderSize','appearanceBorderColor','pieFlavor','pumpkinFace','pumpkinLit','tileHeadingHidden','blockValue'])if(token(raw.dataset?.[key]))out.dataset[key]=token(raw.dataset[key]);
      if(rich.has(raw.type))out.editables=list(raw.editables,3).map((v,i)=>({index:i,html:html(v.html)}));
      if(adapters[raw.type])out.special=adapters[raw.type](raw.type==='progressbar'?{...raw.special,title:raw.special?.title??list(raw.fields).find(f=>f.index===0)?.value}:raw.special||{});
      else if(!rich.has(raw.type)&&raw.type!=='sticker')warnings.add(`${raw.type}: activity and content reset; layout and appearance kept`);
      if(raw.type==='presentation'&&presentationSources&&!out.special.sharedPresentation&&/^[a-zA-Z0-9_-]{1,80}$/.test(raw.special?.presentationId||''))out.special.presentationId=raw.special.presentationId;
      if(raw.type==='sticker'){out.sticker={emoji:text(raw.sticker?.emoji,20),src:image(raw.sticker?.src),name:text(raw.sticker?.name,80),aspect:num(raw.sticker?.aspect,.1,10,1)};if(!out.sticker.emoji&&!out.sticker.src){warnings.add('An unavailable sticker was omitted');return null;}}
      if(raw.type==='image'&&raw.special?.src&&!out.special.src)warnings.add('External or oversized image omitted; use an embedded image under 300 KB or an Image Search result');
      if(!tab&&raw.tabs){const items=list(raw.tabs.items,20).map(v=>tile(v,true)).filter(Boolean);if(items.length>1)out.tabs={active:0,items};}
      return out;
    }
    const objects=list(snapshot.objects,101).map(v=>tile(v)).filter(Boolean);
    const result={templateVersion:VERSION,schemaVersion:2,theme:token(snapshot.theme)||'light',objects,frames:list(snapshot.frames,30).map((f,i)=>({id:`frame-${i}`,name:text(f.name,40),centerX:num(f.centerX,-100000,100000,0),centerY:num(f.centerY,-100000,100000,0),scale:num(f.scale,.1,4,1)})),calendarEvents:[],preview:[]};
    if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_BYTES)throw new Error('This template is too large. Use fewer or smaller images (600 KB total).');
    return {snapshot:result,warnings:[...warnings]};
  }
  function words(value){return text(value,8000).toLowerCase().match(/[\p{L}\p{N}]{2,32}/gu)||[];}
  const api=Object.freeze({VERSION,MAX_BYTES,sanitize,words,text,escape,getMathState,getLiteracyState,getScienceState,getGeographyState,getClassroomState,getSoundSceneState});
  if(typeof module!=='undefined')module.exports=api;else root.TeacherTilesTemplateContract=api;
})(globalThis);

;
(() => {
  'use strict';
  // Use the Visual Timer shelf for fixed sets of activity choices. Keep the
  // select as the state binding so each activity has only one change handler.
  function shelf(input,kind,preview) {
    if(input.hidden)return;
    const label=input.getAttribute('aria-label');
    const key=input.name||input.dataset.choice;
    const bar=input.parentElement;
    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='board-tool-button activity-picker';
    trigger.dataset.picker=key;
    trigger.setAttribute('aria-expanded','false');
    const current=input.selectedOptions[0];
    trigger.title=label;
    trigger.setAttribute('aria-label',label+': '+current.text);
    if(preview)trigger.innerHTML=preview(input.selectedIndex);
    const name=document.createElement('span');
    name.textContent=current.text;
    trigger.append(name);
    input.hidden=true;
    input.after(trigger);
    const drawer=document.createElement('div');
    drawer.className='timer-shape-shelf activity-shelf';
    drawer.dataset.kind=kind;
    drawer.setAttribute('role','group');
    drawer.setAttribute('aria-label',label);
    drawer.popover='auto';
    trigger.popoverTargetElement=drawer;
    trigger.after(drawer);
    drawer.onpointerdown=e=>e.stopPropagation();
    drawer.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    let frame;
    function position(){
      if(!drawer.matches(':popover-open'))return;
      const r=trigger.getBoundingClientRect(),w=drawer.offsetWidth,h=drawer.offsetHeight;
      const top=r.top-h-8;
      drawer.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';
      drawer.style.top=Math.max(8,Math.min(innerHeight-h-8,top<8&&r.bottom+h+8<innerHeight?r.bottom+8:top))+'px';
      frame=requestAnimationFrame(position);
    }
    drawer.addEventListener('beforetoggle',e=>{
      const open=e.newState==='open';
      trigger.setAttribute('aria-expanded',String(open));
      cancelAnimationFrame(frame);
      if(!open)return;
      drawer.replaceChildren(...Array.from(input.options,(option,i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.setAttribute('aria-pressed',String(option.selected));
        if(preview)b.innerHTML=preview(i);
        const text=document.createElement('span');
        text.textContent=option.text;b.append(text);
        b.onclick=()=>{
          drawer.hidePopover();
          input.selectedIndex=i;
          input.dispatchEvent(new Event('change',{bubbles:true}));
          bar.querySelector('[data-picker="'+key+'"]')?.focus({preventScroll:true});
        };
        return b;
      }));
      frame=requestAnimationFrame(()=>{
        position();
        drawer.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        const active=drawer.querySelector('[aria-pressed=true]');
        if(active)drawer.scrollTop=active.offsetTop-(drawer.clientHeight-active.offsetHeight)/2;
      });
    });
  }

  function selectors(container,preview) {
    const toolbar=window.TeacherTilesFormattingToolbar;
    if(!HTMLElement.prototype.showPopover)return;
    for(const input of container.querySelectorAll('select')){
      const type=input.closest('.module')?.dataset.type;
      if(['rekenrek','solids','magneticletters','phonicsboard','wordfamilies','handwritingmodel','solarsystem','globe','balloon'].includes(type)){
        shelf(input,type,preview);continue;
      }
      if(!toolbar)continue;
      if(input._formatControl){input._formatControl.sync();continue}
      toolbar.selectMenu(input,{kind:'activity'});
      const trigger=input.nextElementSibling;
      trigger.classList.add('board-tool-button');
      const menu=trigger.nextElementSibling;
      menu.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
      menu.addEventListener('toggle',()=>{
        if(menu.matches(':popover-open'))menu.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});
      });
      // A change can rebuild the complete control row.
      input.addEventListener('change',()=>{
        const label=input.getAttribute('aria-label');
        const tile=input.closest('.module');
        if(menu.contains(document.activeElement))queueMicrotask(()=>{
          const current=[...tile.querySelectorAll('select')].find(el=>el.getAttribute('aria-label')===label);
          current?.nextElementSibling?.focus({preventScroll:true});
        });
      });
    }
  }

  function setup(tile) {
    const stage=tile.querySelector('.board-tool-stage');
    if(!stage)return;
    stage.addEventListener('wheel',e=>{
      if(e.ctrlKey)return;
      // The editor has one scrolling list alongside a fixed picture palette.
      const editor=e.target.closest('.wid-editor');
      if(editor){
        const rows=editor.querySelector('.wid-rows');
        e.stopPropagation();
        if(rows&&!rows.contains(e.target)&&rows.scrollHeight>rows.clientHeight){
          e.preventDefault();
          rows.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rows.clientHeight:1);
        }
        return;
      }
      for(let el=e.target;el&&el!==stage;el=el.parentElement){
        if(el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)continue;
        const css=getComputedStyle(el);
        if(el.scrollHeight>el.clientHeight+1&&/auto|scroll/.test(css.overflowY)){
          e.stopPropagation();return;
        }
        if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(css.overflowX)){
          e.stopPropagation();
          if(!e.deltaX){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)}
          return;
        }
      }
    },{passive:false});
  }

  function setting(tile,title,read,change) {
    window.TeacherTilesSettings?.ensure(tile);
    const panel=tile.querySelector('.tile-settings-panel');
    if(!panel)return ()=>{};
    const row=document.createElement('div');
    row.className='tile-settings-switch-row';
    const label=document.createElement('span'),toggle=document.createElement('button');
    label.textContent=title;
    toggle.type='button';toggle.className='tile-settings-switch';
    toggle.setAttribute('aria-label',title);toggle.setAttribute('role','switch');
    toggle.append(document.createElement('i'));row.append(label,toggle);panel.append(row);
    const sync=()=>toggle.setAttribute('aria-checked',String(read()));
    toggle.onclick=()=>{change(!read());sync()};
    sync();return sync;
  }
  window.TeacherTilesActivities={selectors,setting,setup};
})();

;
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

;
(() => {
  'use strict';
  if(window.TeacherTilesSoundScenes)return;
  const modes=window.TeacherTilesMeterModes.names;
  const failures={volcano:'Eruption!',balloon:'Pop!',wobblytower:'Tumbled!'};
  const balloonColors={
    red:'#ed3653',orange:'#fc7d26',yellow:'#f5c22a',green:'#3daf60',
    teal:'#13b8b3',blue:'#337cef',purple:'#9153e3',pink:'#ed539b'
  };
  const seed=()=>1+Math.floor(Math.random()*2147483646);
  const format=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const clamp=(x,max=1)=>Math.max(0,Math.min(max,x));
  // One short, low rumble on the way up. Use the meter's existing context
  // and the board's tile volume, without connecting output to the analyser.
  function volcanoWarning(context,tile){
    if(!context.createBuffer||typeof tileAudioLevel!=='function')return;
    const volume=tileAudioLevel(tile);
    if(!volume)return;
    const buffer=context.createBuffer(1,Math.floor(context.sampleRate*.64),context.sampleRate);
    const data=buffer.getChannelData(0);
    let low=0;
    const smoothing=1-Math.exp(-710/context.sampleRate);
    for(let i=0;i<data.length;i++){
      const f=i/data.length;
      low+=(Math.random()*2-1-low)*smoothing;
      data[i]=low*Math.sin(Math.PI*f)*(.43+.57*Math.sin(8*f)**2);
    }
    const noise=context.createBufferSource(),gain=context.createGain();
    noise.buffer=buffer;
    gain.gain.value=volume*.32;
    noise.connect(gain);gain.connect(context.destination);
    noise.onended=()=>{noise.disconnect();gain.disconnect()};
    noise.start();
  }
  function setup(tile,type,data,preview=false){
    const get=name=>tile.querySelector('.qs-'+name);
    const normalize=value=>window.TeacherTilesTemplateContract.getSoundSceneState(value,false,type);
    let state=normalize(data||{seed:seed()});
    let draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);
    const play=get('play'),reset=get('reset'),clock=get('clock'),levelBar=get('level'),progress=get('progress'),status=get('status');
    const reactive=type==='bouncingballs',hazard=!!failures[type];
    const animated=reactive||hazard||['allaboard','beehive','chickencoop','constructionsite'].includes(type);
    const samples=new Uint8Array(1024);
    let warned=false;
    let running=false,pending=false,disposed=false,level=0,context,stream,analyser,frame,last,paintTime,token=0,message='',time=state.elapsed;
    const changed=()=> (tile._presentationChanged||window.notifyBoardChanged)?.(type);
    const finished=()=>state.failed||state.elapsed>=state.duration;
    const label=(node,text)=>{if(node.textContent!==text)node.textContent=text};
    function update(dt=0,paint=true){
      const p=state.elapsed/state.duration,noise=state.mode==='noise',ambient=state.mode==='ambient';
      tile.classList.toggle('qs-running',running);
      tile.classList.toggle('qs-loud',noise&&level>=state.threshold);
      // Never inject motion into the microphone reading. The two mic-free
      // modes use a separate visual cycle and report only their own runtime.
      const sample=noise ? clamp((level-6)/Math.max(12,state.threshold-6))
        : running ? .46+.36*Math.sin(time*1.4) : 0;
      const danger=noise||state.failed?state.risk:ambient?.4+.34*Math.sin(time*.67):.8*Math.sin(p*Math.PI);
      draw(p,danger,sample,dt,time,state.failed);
      if(!paint)return;
      label(clock,ambient?'':format(Math.ceil(state.duration-state.elapsed)));
      label(play,pending?'Cancel':running?'Pause':finished()?'Again':state.elapsed?'Resume':'Start');
      label(status,message||(state.failed?failures[type]:p>=1?'Complete':running&&noise&&level>=state.threshold?
        (hazard?'Too Loud':reactive?'Loud':'Paused for Noise'):modes[state.mode]));
      progress.hidden=ambient&&reactive;
      progress.style.setProperty('--fill',p*100+'%');
      levelBar.hidden=!noise;
      levelBar.style.setProperty('--fill',level+'%');
      levelBar.style.setProperty('--limit',state.threshold+'%');
      levelBar.setAttribute('aria-valuenow',Math.round(level));
    }
    function syncBalloon(){
      if(type!=='balloon')return;
      tile.style.setProperty('--qs-balloon-color',balloonColors[state.color]);
      if(preview)return;
      const bar=tile.querySelector('.board-tool-actions');
      const input=document.createElement('select');
      input.dataset.choice='balloonColor';
      input.setAttribute('aria-label','Balloon Color');
      const colors=Object.keys(balloonColors);
      for(const color of colors)input.add(new Option(color[0].toUpperCase()+color.slice(1),color));
      input.value=state.color;
      input.onchange=()=>{
        state.color=input.value;
        syncBalloon();
        changed();
      };
      bar.replaceChildren(input,play,reset);
      window.TeacherTilesActivities.selectors(bar,i=>`<i style="background:${balloonColors[colors[i]]}" aria-hidden="true"></i>`);
    }
    syncBalloon();
    if(preview){update();return}
    window.TeacherTilesSettings.ensure(tile);
    const fields=document.createElement('div');
    fields.className='qs-settings';
    fields.innerHTML='<label>Duration (Minutes)<input type="number" min="0.25" max="120" step="0.25" class="qs-duration"></label>'+
      '<label>Quiet Threshold <output></output><input class="qs-limit" type="range" min="10" max="95"></label>'+
      '<label>Microphone Sensitivity <output></output><input class="qs-gain" type="range" min="50" max="200"></label>';
    tile.querySelector('.tile-settings-panel').append(fields);
    const duration=get('duration'),limit=get('limit'),gain=get('gain');
    function sync(){
      select(state.mode);
      duration.value=+(state.duration/60).toFixed(2);
      duration.parentElement.hidden=state.mode==='ambient';
      limit.parentElement.hidden=gain.parentElement.hidden=state.mode!=='noise';
      limit.value=state.threshold;gain.value=state.sensitivity;
      for(const e of [limit,gain])e.previousElementSibling.textContent=e.value+'%';
    }
    function stop(note=''){
      token++;pending=running=false;cancelAnimationFrame(frame);
      stream?.getTracks().forEach(t=>t.stop());context?.close().catch(()=>{});
      context=stream=analyser=null;level=0;message=note;update();
    }
    function restart(){
      state.elapsed=state.risk=time=0;state.failed=false;state.seed=seed();warned=false;
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);
      message='';update();
    }
    function tick(now){
      if(!running)return;
      if(!tile.isConnected||document.hidden){stop();return}
      frame=requestAnimationFrame(tick);
      if(now-last<(animated?7:30))return;
      const dt=Math.min(.25,(now-last)/1000);last=now;time+=dt;
      if(analyser){
        const track=stream.getAudioTracks()[0];
        if(track?.readyState!=='live'||track.muted||!track.enabled||context.state!=='running'){
          stop('Microphone Paused');changed();return;
        }
        analyser.getByteTimeDomainData(samples);
        let sum=0;
        for(const v of samples)sum+=((v-128)/128)**2;
        const db=20*Math.log10(Math.sqrt(sum/samples.length)||.00001);
        level+=(clamp((db+60)*state.sensitivity/60,100)-level)*(1-Math.exp(-dt*(reactive?24:10)));
      }
      const quiet=level<state.threshold;
      if(hazard&&analyser){
        state.risk=clamp(state.risk+dt*(quiet?-.35:.25));
        state.failed=state.risk>=1;
        if(type==='volcano'){
          if(state.risk<.52)warned=false;
          if(!warned&&!quiet&&state.risk>=.72&&!state.failed){
            warned=true;
            volcanoWarning(context,tile);
          }
        }
      }
      if(quiet||reactive)state.elapsed=Math.min(state.duration,state.elapsed+dt);
      window.TeacherTilesQuietSample?.(tile,state.mode,context,stream,quiet);
      if(finished()){
        if(state.mode==='ambient'){
          if(reactive)state.elapsed=0;
          else if(time>=state.duration+4)restart();
        }else{
          stop();
          if(!state.failed&&!reactive){
            window.launchConfetti?.(tile);
            window.playUiSfx?.('tile-effect',1,tile);
          }
          changed();return;
        }
      }
      const paint=now-paintTime>=75;
      if(animated||paint)update(dt,paint);
      if(paint)paintTime=now;
    }
    play.onclick=async()=>{
      if(pending||running){stop();changed();return}
      if(finished())restart();
      const id=++token;
      message='';
      if(state.mode==='noise'){
        pending=true;message='Waiting for Mic';update();
        try{
          const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
          if(id!==token||disposed||!tile.isConnected){mic.getTracks().forEach(t=>t.stop());return}
          stream=mic;
          context=new AudioContext();
          analyser=context.createAnalyser();analyser.fftSize=samples.length;
          context.createMediaStreamSource(mic).connect(analyser);
          await context.resume();
          if(id!==token)return;
        }catch{
          if(id===token)stop('Mic Unavailable');
          return;
        }
      }
      message='';pending=false;running=true;last=paintTime=performance.now();update();
      frame=requestAnimationFrame(tick);
    };
    reset.onclick=()=>{stop();restart();changed()};
    const select=window.TeacherTilesMeterModes.picker(fields,mode=>{
      if(!mode||mode===state.mode)return;
      stop();state.mode=mode;sync();restart();changed();
    });
    duration.onchange=()=>{
      if(!duration.value){sync();return}
      stop();state.duration=Math.min(7200,Math.max(15,Math.round(+duration.value*60)));
      sync();restart();changed();
    };
    for(const field of [limit,gain]){
      field.oninput=()=>{
        state[field===limit?'threshold':'sensitivity']=+field.value;
        field.previousElementSibling.textContent=field.value+'%';update();
      };
      field.onchange=changed;
    }
    const hidden=()=>{if(document.hidden&&(pending||running)){stop();changed()}};
    document.addEventListener('visibilitychange',hidden);
    tile._boardGetState=()=>({...state,elapsed:Math.round(state.elapsed*100)/100});
    tile._boardSetState=value=>{
      stop();state=normalize(value);time=state.elapsed;warned=false;
      syncBalloon();
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed,state.duration);sync();update();
    };
    const prior=tile._cleanup,deactivate=tile._deactivate;
    tile._deactivate=()=>{stop();deactivate?.()};
    tile._cleanup=()=>{disposed=true;stop();document.removeEventListener('visibilitychange',hidden);prior?.()};
    sync();update();
  }
  window.TeacherTilesSoundScenes={setup,preview:(tile,type,value)=>setup(tile,type,value,true)};
})();

;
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
  const bead=(x,y,r,c)=>circle(x,y+r*.13,r,'#1721311c')+
    circle(x,y,r,c)+circle(x,y,r,'#0002')+
    circle(x,y-r*.11,r*.87,c)+circle(x,y,r*.946,'none',`stroke="color-mix(in srgb,${c} 78%,black)" stroke-width="${r*.108}"`);
  const target=(key,title,content)=>`<g data-key="${key}" role="button" tabindex="0" aria-label="${title}">${content}</g>`;
  const button=(id,title,content,disabled=false)=>`<button class="board-tool-button" type="button" data-math="${id}" title="${title}" aria-label="${title}" ${disabled?'disabled':''}>${content}</button>`;
  const reset=()=>button('reset','Reset','<svg viewBox="0 0 24 24"><path d="M3 4v6h6M3.5 10a9 9 0 1 1 .8 6"/></svg>');
  const reveal=(shown,name='Answer')=>button('show',(shown?'Hide ':'Show ')+name,`<svg viewBox="0 0 24 24"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>${shown?'':'<path d="M3 3l18 18"/>'}</svg>`);
  const stepper=(name,value,min,max)=>button('less','Decrease '+name,'−',value<=min)+`<strong>${value}</strong>`+button('more','Increase '+name,'+',value>=max);
  function build(tile,type,data,interactive) {
    const svg=tile.querySelector('.math-scene');
    const controls=tile.querySelector('.board-tool-actions');
    const output=tile.querySelector('.math-readout');
    const normalize=v=>window.TeacherTilesTemplateContract.getMathState(type,v);
    const s=normalize(data);
    const tool=activities[type](s,tile);
    svg.setAttribute('viewBox','0 0 480 300');
    svg.innerHTML='<g class="math-art"></g>';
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
        art.innerHTML=tool.paint();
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
        if(interactive)window.TeacherTilesActivities?.selectors(controls,tool.preview);
        layout=html;
      }
    }
    refresh();
    if(!interactive)return;
    window.TeacherTilesActivities?.setup(tile);
    const syncValue=type==='placevalue'?window.TeacherTilesActivities?.setting(tile,'Show Value',()=>s.showValue,on=>{
      s.showValue=on;refresh();notifyBoardChanged(type);
    }):null;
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
      tile.addEventListener('pointerenter',()=>{if(!gesture&&tool.enter?.())refresh()});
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
      if(tool.animate)cancelAnimationFrame(animation);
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
      commit(before,svg.querySelector('.place-digit')?null:'[data-key="'+key+'"]');
    });
    tile._boardGetState=()=>gesture?JSON.parse(gesture.before):structuredClone(s);
    tile._boardSetState=saved=>{
      svg.querySelector('foreignObject')?.remove();
      gesture=null;cancelAnimationFrame(animation);svg.classList.remove('math-held');
      Object.assign(s,normalize(saved));tool.cancel?.();syncValue?.();refresh();
    };
    const sizeObserver=tool.resize?new ResizeObserver(()=>{if(!gesture&&tool.resize())paint()}):null;
    sizeObserver?.observe(tile,{box:'border-box'});
    const prior=tile._cleanup;
    tile._cleanup=()=>{sizeObserver?.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(animation);prior?.()};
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
    const pitch=()=>open?Math.max(36,Math.min(74,Math.floor(150/s.rows))):Math.min(104,Math.floor(270/s.rows));
    const trackY=i=>8+i*pitch();
    const trayY=()=>trackY(s.rows)+4;
    const height=()=>open?Math.min(32,pitch()-11):Math.min(55,pitch()-14);
    const top=row=>trackY(row)+(pitch()-height())/2;
    const partLabel=d=>d===1?'1':'1/'+d;
    const piece=(d,x,y)=>card(x+1,y,width(d)-2,height(),6,colors[d])+
      (s.labels?label(x+width(d)/2,y+height()/2,partLabel(d),Math.min(18,width(d)*.39)):'');
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    let open=true,preferred=true,grab=null,ghost=null;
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
      return `<g class="math-strip-tray">`+rect(5,trayY(),470,119,13,'var(--surface-solid)','stroke="var(--border)"')+
        bins.map((bin,r)=>{
          let x=origin;
          return bin.map(d=>{
            const part=target('add'+d,'Add '+partLabel(d),piece(d,x,trayY()+6+37*r));
            x+=width(d)+14;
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
      view:()=>`0 0 480 ${trayY()+(open?123:0)}`,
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
      enter(){if(open||!preferred)return false;open=true;return true},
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
        if(k==='tray')preferred=open=!open;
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
      if(active>=0){
        const n=s.bands[active].points.indexOf(i);
        if(n>=0)return {b:active,n,insert:false};
        return null;
      }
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
          const owner=b?.points.includes(i)?b:s.bands.findLast(band=>band.points.includes(i));
          const selected=!!owner,snap=preview?.to===i;
          return target('p'+i,'Peg '+(i+1),circle(x,y,19,'transparent')+
            (snap||selected?circle(x,y,snap?16:13,palette[owner?.color??b?.color??s.color]):'')+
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
        const pinned=!moved&&edit(k,start);
        if(pinned&&!(active===pinned.b&&pinned.n===0&&s.bands[active].points.length>1)){
          const pts=s.bands[pinned.b].points;
          pts.splice(pinned.n,1);
          if(pts.length<2){
            s.bands.splice(pinned.b,1);
            active=-1;
          }
        }else if(moved&&preview.b>=0){
          const pts=s.bands[preview.b].points;
          if(!pts.includes(preview.to))pts.splice(preview.n,preview.insert?0:1,preview.to);
          if(preview.insert&&active===preview.b&&preview.to===pts[0])complete();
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

  function rekenrek(s,tile) {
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
    const colors=['#e04747','#fafafa','#488edb','#f2c547','#3eae73','#9956d8','#f58437','#ed71a2','#24b8c4','#334155','#9fd14c','#b87b54'];
    const names=['Red','White','Blue','Yellow','Green','Purple','Orange','Pink','Teal','Charcoal','Lime','Brown'];
    const picker=i=>`<select name="color${i}" aria-label="${i?'Second':'First'} Five Beads">${names.map((name,k)=>`<option value="${k}" ${s.colors[i]===k?'selected':''}>${name}</option>`).join('')}</select>`;
    const step=()=>s.rows<=2?61:44;
    const height=()=>Math.max(96,(s.rows-1)*step()+58);
    function fittedHeight(){
      return Math.ceil(102+(height()+10)*(tile.offsetWidth-38)/480);
    }
    let nodes=[],lastColors='';
    return {
      view:()=>`0 ${146-height()/2} 480 ${height()+10}`,
      mount(art){lastColors=s.colors.join();nodes=Array.from(art.querySelectorAll('[data-key]'));dirty=-1},
      update(){
        if(nodes.length!==10*s.rows||lastColors!==s.colors.join())return false;
        for(let i=dirty<0?0:dirty;i<(dirty<0?s.rows:dirty+1);i++){
          for(let j=0;j<10;j++)nodes[i*10+j].style.transform='translateX('+x(i,j)+'px)';
        }
        dirty=-1;
        return true;
      },
      paint:()=>{
        const h=height(),y=150-h/2;
        return card(4,y,472,h,14,'#b56635')+rect(6,y,468,h-4,14,'#edaa60')+
          rect(24,y+10,432,h-24,6,'#fff8eb')+
          seq(s.rows,i=>{
            const cy=150+(i-(s.rows-1)/2)*step();
            return line(23,cy,457,cy,'#93a1b4',5)+seq(10,j=>{
              const cx=x(i,j);
              const c=colors[s.colors[(j<5)!==(i>=5)?0:1]];
              return target(i+'-'+j,'Row '+(i+1)+' bead '+(j+1),rect(-14,cy-13,28,26,0,'transparent')+bead(0,cy,13.8,c)).replace('<g ', '<g style="transform:translateX('+cx+'px)" ');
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
      preview:i=>'<i style="background:'+colors[i]+'"></i>',
      controls:()=>adjust(s.rows===1?'Row':'Rows',s.rows,1,10,'less','more')+picker(0)+picker(1)+reset(),
      edit(k,n){s.colors[+k.at(-1)]=n},
      action(k){
        if(k==='more'||k==='less'){
          const previous=fittedHeight();
          s.rows=clamp(s.rows+(k==='more'?1:-1),1,10);
          if(tile._tileFullscreenGeometry){
            const geometry=tile._tileFullscreenGeometry;
            const width=parseFloat(geometry.width)||568;
            geometry.height=Math.max(210,Math.ceil(102+(height()+10)*(width-38)/480))+'px';
          }else if(document.fullscreenElement!==tile&&!tile._presentationViewportScale){
            const h=tile.offsetHeight;
            if(k==='more'||h<=previous+3)tile.style.height=Math.max(210,fittedHeight(),k==='more'?h:0)+'px';
          }
        }
        else{s.beads.fill(0);s.offsets.fill(148)}
      }
    };
  }

  function placevalue(s,tile) {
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
        if(!s.showValue)return '';
        const n=s.digits.reduce((a,b)=>10*a+b,0)/1000;
        return s.expanded?s.digits.map((d,i)=>d?d*10**(6-i)/1000:null).filter(Boolean).join(' + ')||'0':n.toLocaleString('en-US');
      },
      drag(k,p){if(k.startsWith('card'))ghost={...p,i:+k.at(-1)}},
      end(k,p,moved){
        const i=+k.at(-1);ghost=null;
        if(moved&&k.startsWith('card')){
          const j=nearest(p);
          [s.digits[i],s.digits[j]]=[s.digits[j],s.digits[i]];
        }else if(k.startsWith('card')){
          const svg=tile.querySelector('.math-scene');
          const field=document.createElementNS(svg.namespaceURI,'foreignObject');
          field.setAttribute('x',x(i)-27);field.setAttribute('y',116);
          field.setAttribute('width',54);field.setAttribute('height',78);
          const input=document.createElement('input');
          input.className='place-digit';input.inputMode='numeric';input.maxLength=1;
          input.setAttribute('aria-label','Digit for '+names[i]);
          input.value=s.digits[i];input.style.backgroundColor=colors[i];
          input.onpointerdown=e=>e.stopPropagation();
          input.onkeydown=e=>{
            e.stopPropagation();
            if(['Escape','Enter'].includes(e.key))input.blur();
          };
          input.onblur=()=>field.remove();
          input.setAttribute('data-preserve-text-edit','true');
          input.oninput=()=>{
            if(!/^[0-9]$/.test(input.value)){input.value='';return}
            s.digits[i]=Number(input.value);
            const digit=svg.querySelector('[data-key="card'+i+'"] text');
            if(digit)digit.textContent=s.digits[i];
            tile.querySelector('.math-readout').textContent=this.readout();
            notifyBoardChanged('placevalue');
            input.select();
          };
          field.append(input);svg.append(field);input.focus({preventScroll:true});input.select();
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

  function measuringcups(s,tile) {
    let source=-1,hover=-1;
    const colors=['#398eee','#13b99d','#9660df','#f59a32','#e95076'];
    const pitch=200,rowHeight=286;
    // Use two centered rows only when they allow larger measuring marks.
    const columns=()=>{
      const n=s.levels.length,half=Math.ceil(n/2);
      return n>2&&(tile.offsetWidth-38)*2*rowHeight<(tile.offsetHeight-96)*pitch*n?half:n;
    };
    let cols=columns();
    const xy=i=>({x:pitch*(i%cols+(i>=cols?(cols*2-s.levels.length)/2:0)),y:i>=cols?rowHeight:0});
    const cup=p=>s.levels.findIndex((_,i)=>{
      const {x,y}=xy(i);
      return p.x>=x&&p.x<x+pitch&&p.y>=y&&p.y<=y+247;
    });
    const volume=n=>s.ml?n*125+' mL':(['0','⅛','¼','⅜','½','⅝','¾','⅞','1'][n]+' L');
    function pour(a,b){if(b>=0&&a!==b&&s.levels[a]&&s.levels[b]<8){s.levels[a]--;s.levels[b]++}}
    return {
      resize:()=>cols!==columns(),
      view(){cols=columns();return '0 0 '+pitch*cols+' '+rowHeight*Math.ceil(s.levels.length/cols)},
      paint:()=>s.levels.map((n,i)=>{
        const {x,y:top}=xy(i),c=colors[i],y=202-n*20;
        const edge=source===i||hover===i?blue:'#739aba';
        const glass=`<g transform="translate(${x} 0)">
          <path d="M8 21 Q11 16 30 16H173Q183 16 183 26V190Q183 210 163 210H43Q23 210 23 190V40Z" fill="#eaf7ff" stroke="${edge}" stroke-width="3.5" stroke-linejoin="round"/>
          ${n?`<g class="math-liquid">
            <path d="M29 ${y} H177V189Q177 203 163 203H43Q29 203 29 189Z" fill="${c}" opacity=".84"/>
            <ellipse cx="103" cy="${y}" rx="74" ry="5" fill="${c}"/>
            <ellipse cx="103" cy="${y}" rx="73" ry="4" fill="#ffffff44"/>
          </g>`:''}
          <path d="M9 21Q42 29 180 22" stroke="${edge}" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M163 41V180Q163 191 151 191" stroke="#ffffffa3" stroke-width="9" fill="none" stroke-linecap="round"/>
          ${seq(8,j=>line(31,42+20*j,j%2?46:61,42+20*j,ink,2.6)+(j%2?'':label(79,42+20*j,['1','¾','½','¼'][j/2],18,ink)))}
          </g>`;
        return '<g transform="translate(0 '+top+')">'+target('cup'+i,'Pour '+volume(n)+' from cup '+(i+1),glass+
          label(x+100,231,volume(n),20,'currentColor'))+
          target('sub'+i,'Remove 125 mL',circle(x+68,263,20,'#e6edf8')+label(x+68,263,'−',24))+
          target('add'+i,'Add 125 mL',circle(x+132,263,20,'#e6edf8')+label(x+132,263,'+',24))+'</g>';
      }).join(''),
      drag(k,p){if(k.startsWith('cup')){source=+k.at(-1);hover=cup(p)}},
      end(k,p,moved){
        const i=+k.at(-1);
        if(!k.startsWith('cup'))s.levels[i]=clamp(s.levels[i]+(k.startsWith('add')?1:-1),0,8);
        else if(moved){pour(i,cup(p));source=-1}
        else if(source<0&&s.levels[i])source=i;
        else{if(source>=0)pour(source,i);source=-1}
        hover=-1;
      },
      feedback(art,prior){
        const from=s.levels.findIndex((n,i)=>n<prior.levels[i]);
        const to=s.levels.findIndex((n,i)=>n>prior.levels[i]);
        if(from>=0&&to>=0){
          const a=xy(from),b=xy(to),x=a.x+100,u=b.x+100;
          const bend=x===u?92:0;
          const flow=document.createElementNS(art.namespaceURI,'path');
          flow.setAttribute('d',`M${x} ${a.y+202-prior.levels[from]*20} C${x+bend} ${a.y-18} ${u+bend} ${b.y-18} ${u} ${b.y+202-20*s.levels[to]}`);
          flow.setAttribute('fill','none');flow.setAttribute('stroke',colors[from]);
          flow.setAttribute('stroke-width','8');flow.setAttribute('stroke-linecap','round');
          flow.setAttribute('pathLength',1);flow.setAttribute('stroke-dasharray','.27 1');
          flow.style.pointerEvents='none';art.append(flow);
          flow.animate([{strokeDashoffset:.28,opacity:0},{strokeDashoffset:.12,opacity:1,offset:.15},
            {strokeDashoffset:-.78,opacity:1,offset:.8},{strokeDashoffset:-1,opacity:0}],{duration:440,easing:'ease-in-out'}).onfinish=()=>flow.remove();
        }
        s.levels.forEach((n,i)=>{
          if(!n||prior.levels[i]===undefined||prior.levels[i]===n)return;
          const liquid=art.querySelector('[data-key="cup'+i+'"] .math-liquid');
          liquid?.animate([{transform:'scaleY('+(prior.levels[i]/n)+')'},{transform:'scaleY(1)'}],
            {duration:310,delay:i===to&&from>=0?230:0,fill:'backwards',easing:'cubic-bezier(.2,.8,.35,1.16)'});
        });
      },
      controls:()=>adjust('Cups',s.levels.length,2,5,'less','more')+
        button('units','Change Units',s.ml?'L':'mL')+button('empty','Empty Cups','Empty')+reset(),
      cancel(){source=hover=-1},
      action(k){
        source=hover=-1;
        if(k==='units')s.ml=!s.ml;
        else if(k==='more'){if(s.levels.length<5)s.levels.push(0)}
        else if(k==='less'){if(s.levels.length>2)s.levels.pop()}
        else{s.levels.fill(0);if(k!=='empty')s.levels[0]=8}
      }
    };
  }

  let solidId=0;
  function solids(s) {
    const shading='solid-surface-'+(++solidId);
    const roundFill='url(#'+shading+')';
    const names=['Cube','Rectangular Prism','Triangular Prism','Square Pyramid','Sphere','Cone','Cylinder','Triangular Pyramid'];
    const counts=['6 faces · 12 edges · 8 vertices','6 faces · 12 edges · 8 vertices','5 faces · 9 edges · 6 vertices','5 faces · 8 edges · 5 vertices',
      '1 curved surface · 0 vertices','1 flat face · 1 curved surface · 1 vertex','2 flat faces · 1 curved surface · 0 vertices','4 faces · 6 edges · 4 vertices'];
    const colors=['#63adfa','#a58af5','#45d0b7','#ffcf66','#fa8383','#ffa366'];
    let yaw,pitch,fold=+s.net;
    // Construct adjoining faces at their hinges. Fold angles depend on the
    // triangle altitude for a prism and the slant height for a pyramid.
    function faces(t) {
      if(s.shape===7){
        const triangle=[[-1,.577,0],[1,.577,0],[0,-1.155,0]];
        const angle=(1-t)*Math.acos(-1/3);
        return [triangle,...triangle.map((a,i)=>{
          const b=triangle[(i+1)%3],k=.5+1.5*Math.cos(angle);
          return [a,b,[(a[0]+b[0])*k,(a[1]+b[1])*k,-Math.sqrt(3)*Math.sin(angle)]];
        })];
      }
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
    // Orthographic surfaces. Project the circular rim as an ellipse and
    // use tangent lines from the apex for the cone silhouette.
    function curved(){
      const axis=s.yaw-32,tilt=s.pitch*rad;
      const shell='#63adfa',edge='#294372';
      const face=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${edge}" stroke-width="2.4"/>`;
      const path=(d,fill)=>`<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"/>`;
      const ring=(r,a)=>face(0,0,r,Math.abs(Math.sin(a))*r,'none');
      const frame=body=>`<g transform="translate(240 150) rotate(${axis})">${body}</g>`;
      if(s.shape===4){
        return frame(face(0,0,124,124,roundFill)+
          `<g opacity=".45">${ring(124,tilt)}<g transform="rotate(90)">${ring(124,axis*rad+.55)}</g></g>`+
          `<ellipse cx="-43" cy="-61" rx="38" ry="20" transform="rotate(-25 -43 -61)" fill="#ffffff50"/>`);
      }
      const cone=s.shape===5,r=cone?98:88,h=cone?192:172;
      const y=h*Math.cos(tilt)/2,b=Math.abs(r*Math.sin(tilt));
      let body,net;
      if(cone){
        const sine=clamp(-b/(2*y||.001),-1,1),x=r*Math.sqrt(1-sine*sine);
        body=face(0,y,r,b,'#a58af5');
        if(x>0){
          const side=path(`M0 ${ -y } L${x} ${y+b*sine} A${r} ${b} 0 1 1 ${-x} ${y+b*sine}Z`,roundFill);
          const rim=`<ellipse cx="0" cy="${y}" rx="${r}" ry="${b}" fill="none" stroke="${edge}" stroke-width="1.8" stroke-dasharray="5 5"/>`;
          body=s.pitch>0?side+body:body+side+rim;
        }
        // The sector arc length equals the circumference of the base.
        const slant=Math.hypot(r,h),theta=Math.PI*r/slant;
        const u=slant*Math.sin(theta),v=slant*Math.cos(theta);
        net=`<g transform="translate(240 20) scale(.65)">${path(`M0 0 L${u} ${v} A${slant} ${slant} 0 0 1 ${-u} ${v}Z`,shell)}${face(0,slant+r,r,r,'#a58af5')}</g>`;
      }else{
        body=face(0,y,r,b,'#45d0b7')+path(`M${-r} ${-y}H${r}V${y}a${r} ${b} 0 0 1 ${-2*r} 0Z`,roundFill)+face(0,-y,r,b,'#a58af5');
        if(s.pitch>0)body=`<g transform="scale(1 -1)">${body}</g>`;
        net=`<g transform="translate(240 150) scale(.52)">${path(`M${-Math.PI*r} ${-h/2}h${2*Math.PI*r}v${h}h${-2*Math.PI*r}Z`,shell)}${face(0,-h/2-r,r,r,'#a58af5')}${face(0,h/2+r,r,r,'#45d0b7')}</g>`;
      }
      return `<g opacity="${1-fold}" transform="translate(240 150) scale(${.9-fold*.25}) translate(-240 -150)">${frame(body)}</g><g opacity="${fold}">${net}</g>`;
    }
    function model(){
      if(s.shape>=4&&s.shape<=6){
        const stops='<stop stop-color="#98d7ff"/><stop offset=".5" stop-color="#63adfa"/><stop offset="1" stop-color="#3974c9"/>';
        const light=s.shape===4?`<radialGradient id="${shading}" cx=".33" cy=".24" r=".81">${stops}</radialGradient>`:
          `<linearGradient id="${shading}">${stops}</linearGradient>`;
        return target('model','Rotate solid',`<defs>${light}</defs>`+rect(0,0,480,300,0,'transparent')+curved());
      }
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
      preview(i){
        const shapes=[
          '<path d="M5 10 16 4 27 10V23L16 29 5 23Z" fill="#78b9fa"/><path d="M5 10 16 16 27 10M16 16V29" fill="none"/>',
          '<path d="M2 12 10 7 30 10V21L22 26 2 23Z" fill="#79d4c5"/><path d="M2 12 22 15 30 10M22 15V26" fill="none"/>',
          '<path d="M2 25 10 9 22 5 30 21 18 25Z" fill="#ffd16a"/><path d="M10 9 18 25"/>',
          '<path d="M3 22 16 3 29 22 14 28Z" fill="#fbab77"/><path d="M16 3 14 28"/>',
          '<circle cx="16" cy="16" r="13" fill="#9f91ff"/><ellipse cx="16" cy="16" rx="13" ry="4" stroke-dasharray="2 2"/>',
          '<path d="M4 24 16 3 28 24" fill="#84baff"/><ellipse cx="16" cy="24" rx="12" ry="4" fill="#70a4ef"/>',
          '<path d="M5 8V24A11 4 0 0 0 27 24V8" fill="#ff9090"/><ellipse cx="16" cy="8" rx="11" ry="4" fill="#ffc2c2"/>',
          '<path d="M3 21 15 3 29 19 18 28Z" fill="#7dd6b7"/><path d="M15 3 18 28"/>'
        ];
        return '<svg aria-hidden="true" viewBox="0 0 32 32">'+shapes[i]+'</svg>';
      },
      paint:model,readout:()=>counts[s.shape],
      start(){yaw=s.yaw;pitch=s.pitch},
      drag(k,p,origin){if(!s.net){s.yaw=round(yaw+(p.x-origin.x)*.85)%360;s.pitch=clamp(round(pitch-(p.y-origin.y)*.85),-90,90)}},
      end(k,p,moved){if(!moved){if(s.net){s.net=false}else s.yaw=(s.yaw+30)%360}},
      arrow(k,d){if(!s.net)s.yaw=(s.yaw+d*10)%360},
      controls:()=>`<select name="shape" aria-label="Choose Solid">${names.map((name,i)=>`<option value="${i}" ${s.shape===i?'selected':''}>${name}</option>`).join('')}</select>`+
        (s.shape===4?'':button('net','Toggle Net',s.net?'Fold':'Unfold'))+reset(),
      edit(k,n){s.shape=n;s.net=false;fold=0},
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

  function longdivision(s,tile) {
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
        const h=76+Math.min(steps.length*46,Math.floor((s.step+1)/4)*46+(s.step%4===2?24:0)),scale=Math.min(438/(w+98),286/h);
        tile.style.setProperty('--division-ratio',480/(h*scale+12));
        const start=240-(w/2-16)*scale;
        const height=h*scale+12;
        tile.querySelector('.math-scene').setAttribute('viewBox',`0 ${150-height/2} 480 ${height}`);
        return `<g transform="translate(${start} ${150-h*scale/2}) scale(${scale})">
          ${rect(-64,0,w+96,h,13,'#eef4ff')}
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
        return target('draw','Draw One Ball',`<g stroke-linejoin="round">
          <path d="M65 83Q53 65 47 40Q50 30 69 35Q80 19 98 29Q112 16 126 31Q147 23 157 40L142 84C169 117 200 162 187 211Q174 250 106 250Q28 251 18 210C6 165 39 120 65 83Z" fill="#5541b1" stroke="#413297" stroke-width="4"/>
          <path d="M66 86Q82 94 135 87C153 122 183 157 172 201Q164 234 95 235Q35 233 26 201Q15 158 66 86Z" fill="#8064dc"/>
          <path d="M56 44Q69 36 81 47L89 78H73ZM92 37Q106 30 118 38L112 79H98Z" fill="#9877eb"/>
          <path d="M69 93Q46 127 44 157M130 94Q151 115 154 143M86 95L76 124" fill="none" stroke="#6449bd" stroke-width="8" stroke-linecap="round"/>
          <path d="M62 80Q101 90 144 80M62 89Q100 99 144 89M143 86Q172 76 165 97Q157 106 143 86L164 121M144 86L136 119" fill="none" stroke="#ffd575" stroke-width="7" stroke-linecap="round"/>
          </g>${s.last<0?label(105,177,'?',68,'white'):`<g class="math-draw-result">${bead(105,174,39,palette[s.last])}</g>`}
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

;
(() => {
  'use strict';
  if(window.TeacherTilesLiteracy)return;
  const alphabet='abcdefghijklmnopqrstuvwxyz';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons={
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    listen:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
    play:'M6 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
    mix:'M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  const button=(key,title,body=icon(key),disabled=false)=>`<button type="button" class="board-tool-button" data-act="${key}" aria-label="${title}" title="${title}" ${disabled?'disabled':''}>${body}</button>`;
  const select=(key,title,options,index)=>`<select data-choice="${key}" aria-label="${title}">${options.map((t,i)=>`<option value="${i}" ${i===index?'selected':''}>${escape(t)}</option>`).join('')}</select>`;
  const listen=()=>button('listen','Hear the Example');
  const swatch=i=>`style="--tint:var(--lit-${i%6})"`;
  const chips=(items,selected,key)=>items.map((v,i)=>`<button type="button" class="lit-chip" data-act="${key}" data-i="${i}" aria-pressed="${i===selected}" ${swatch(i)}>${escape(v)}</button>`).join('');
  const activities={magneticletters,sentencebuilder,phonicsboard,syllablesplitter,wordfamilies,handwritingmodel};

  function build(m,type,data,interactive){
    const root=m.querySelector('.lit-surface'),bar=m.querySelector('.board-tool-actions');
    const normalize=v=>window.TeacherTilesTemplateContract.getLiteracyState(type,v);
    const s=normalize(data);
    let drag=null,voice,disposed=false,tool;
    function render(){
      root.innerHTML=tool.view();
      bar.innerHTML=tool.controls();
      if(interactive)window.TeacherTilesActivities?.selectors(bar,tool.preview);
      tool.ready?.();
    }
    function message(value){
      const status=root.querySelector('.lit-note');
      if(status)status.textContent=value;
    }
    function speak(word){
      if(!word)return;
      const engine=window.speechSynthesis;
      const unavailable=()=>message('No English voice available on this device');
      if(!engine||!window.SpeechSynthesisUtterance)return unavailable();
      const voices=engine.getVoices().filter(v=>v.localService&&/^en\b/i.test(v.lang));
      const local=voices.find(v=>v.lang==='en-US')||voices[0];
      if(!local)return unavailable();
      if(voice)engine.cancel();
      voice=new SpeechSynthesisUtterance(word);
      voice.voice=local;voice.lang=local.lang;voice.rate=.8;
      voice.onerror=e=>{if(!disposed&&voice===e.target&&!['interrupted','canceled'].includes(e.error))unavailable()};
      voice.onend=e=>{if(voice===e.target)voice=null};
      engine.speak(voice);
    }
    tool=activities[type](s,root,bar,message);
    render();
    if(!interactive)return;
    window.TeacherTilesActivities?.setup(m);
    let bin;
    if(type==='magneticletters'){
      bin=document.createElement('div');
      bin.className='money-piece-delete-zone';
      bin.setAttribute('aria-hidden','true');
      bin.innerHTML='<span>×</span><strong>Drop to Delete</strong>';
      m.append(bin);
    }
    function overBin(e){
      if(!drag?.deletable)return false;
      const r=bin.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    }
    // Some browsers populate their list asynchronously on first access.
    if(type==='wordfamilies')window.speechSynthesis?.getVoices();
    function change(fn,focus){
      const before=JSON.stringify(s);
      const repaint=fn();
      if(repaint!==false)render();
      if(focus)m.querySelector(focus)?.focus({preventScroll:true});
      if(before!==JSON.stringify(s))notifyBoardChanged(type);
    }
    function cancelDrag(){
      if(!drag)return;
      if(drag.deletable){
        bin.classList.remove('is-armed');
        m.classList.remove('lit-moving-magnet');
      }
      drag.ghost?.remove();
      drag.item.classList.remove('lit-drag-source');
      tool.cancelDrag?.();drag=null;
    }
    function act(key,index,keyboard=false){
      if(key==='listen'){speak(tool.sound());return}
      const selector=key==='choice'?null:'[data-act="'+key+'"]'+(index==null?'':'[data-i="'+index+'"]');
      change(()=>tool.act(key,Number(index)),keyboard&&selector);
    }
    for(const el of [root,bar]){
      el.addEventListener('click',e=>{
        const b=e.target.closest('[data-act]');
        // Pointer release handles draggable cards. Touch can send another click after repaint.
        if(!b||b.disabled||drag||(b.hasAttribute('data-drag')&&e.detail>0))return;
        act(b.dataset.act,b.dataset.i,e.detail===0);
      });
      el.addEventListener('change',e=>{
        const key=e.target.dataset.choice;
        if(key)change(()=>tool.act(key,+e.target.value),'[data-choice="'+key+'"]');
      });
      el.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&tool.close?.()){e.stopPropagation();render();return}
        if(e.target.matches('input,textarea')&&e.key==='Enter'){
          e.preventDefault();e.stopPropagation();act('apply');
        }
        if(e.target.matches('[data-drag]')&&!e.target.matches('input')&&e.key.startsWith('Arrow')&&tool.nudge){
          e.preventDefault();e.stopPropagation();
          const k=e.target.dataset.drag;
          change(()=>tool.nudge(k,e.key),'[data-drag="'+k+'"]');
        }
      });
    }
    // Keep pointer coordinates in the local surface even on zoomed or pinned boards.
    const position=e=>{
      const r=root.getBoundingClientRect();
      return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    };
    root.addEventListener('pointerdown',e=>{
      const item=e.target.closest('[data-drag]');
      if(!item||!e.isPrimary||e.button||drag)return;
      e.stopPropagation();e.preventDefault();bringToFront(m);
      const box=item.getBoundingClientRect(),r=root.getBoundingClientRect();
      drag={item,key:item.dataset.drag,x:e.clientX,y:e.clientY,
        dx:(e.clientX-box.left-box.width/2)/r.width,dy:(e.clientY-box.top-box.height/2)/r.height};
      root.setPointerCapture(e.pointerId);
      drag.pointer=e.pointerId;
    });
    root.addEventListener('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(!drag.ghost){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
        const g=drag.ghost=drag.item.cloneNode(true);
        g.removeAttribute('data-act');g.removeAttribute('data-drag');
        g.setAttribute('aria-hidden','true');g.tabIndex=-1;
        g.style.fontSize=getComputedStyle(drag.item).fontSize;
        g.style.width=drag.item.offsetWidth+'px';g.style.height=drag.item.offsetHeight+'px';
        g.classList.add('lit-ghost');root.append(g);drag.item.classList.add('lit-drag-source');
        if(bin&&drag.key.startsWith('piece-')){
          drag.deletable=true;
          m.classList.add('lit-moving-magnet');
          if(g.showPopover){
            g.popover='manual';
            g.style.setProperty('--lift-scale',root.getBoundingClientRect().width/root.offsetWidth);
            g.showPopover();
          }
        }
      }
      if(drag.deletable)bin.classList.toggle('is-armed',overBin(e));
      if(drag.ghost.popover){
        const r=root.getBoundingClientRect();
        drag.ghost.style.left=e.clientX-drag.dx*r.width+'px';
        drag.ghost.style.top=e.clientY-drag.dy*r.height+'px';
        return;
      }
      const p=position(e);
      drag.ghost.style.left=(p.x-drag.dx)*100+'%';
      drag.ghost.style.top=(p.y-drag.dy)*100+'%';
      tool.drag?.(drag.key,e);
    });
    function finish(e){
      if(drag?.pointer!==e.pointerId)return;
      const {key,ghost,item,dx,dy}=drag;
      const remove=overBin(e);
      cancelDrag();
      if(e.type!=='pointerup')return;
      if(!ghost||remove){act(item.dataset.act,item.dataset.i);return}
      const p=position(e);
      change(()=>tool.drop(key,{x:p.x-dx,y:p.y-dy},e));
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,finish);
    m._boardGetState=()=>structuredClone(s);
    m._boardSetState=value=>{
      cancelDrag();tool.stop?.();Object.assign(s,normalize(value));tool=activities[type](s,root,bar,message);render();
    };
    function stop(){
      cancelDrag();tool.stop?.();
      if(voice){window.speechSynthesis?.cancel();voice=null}
    }
    const cleanup=m._cleanup,deactivate=m._deactivate;
    m._deactivate=()=>{stop();deactivate?.()};
    m._cleanup=()=>{disposed=true;stop();cleanup?.()};
  }

  function magneticletters(s,root){
    const sounds='ch sh th wh ph ng ck qu ee ai oa oo ea ay ow ou oi er ar or st bl cl gr tr br'.split(' ');
    const pieces=()=>s.mode===2?sounds:[...(s.mode===1?alphabet.toUpperCase():alphabet)];
    const letter=(v,i,source,x,y)=>{
      const key=source?'new':'piece',c=/^[aeiou]/i.test(v)?0:1+alphabet.indexOf(v[0].toLowerCase())%5;
      return `<button type="button" data-drag="${key}-${i}" data-act="${key}" data-i="${i}" class="lit-magnet ${source?'lit-pick':'lit-placed'}" style="--tint:var(--lit-${c});${source?'':'left:'+x/10+'%;top:'+y/10+'%'}" aria-label="${source?'Add':'Move or remove'} ${v}">${v}</button>`;
    };
    function add(value){
      if(s.pieces.length===60)return;
      const last=s.pieces.at(-1);
      const half=v=>v.length>1?88:/[WwmM]/.test(v)?63:48;
      const next=last?last.x+half(last.value)+half(value):90;
      const newLine=next+half(value)>1000;
      const board=root.querySelector('.lit-magnet-board');
      const step=Math.min(450,Math.round(138*board.clientWidth/Math.max(1,board.clientHeight)));
      const y=last?last.y+(newLine?step:0):step/2;
      s.pieces.push({value,x:newLine?90:next,y:Math.round(y>1000-step/2?step/2:y)});
    }
    function move(item,x,y){
      item.x=clamp(Math.round(x),item.value.length>1?94:62,item.value.length>1?906:938);
      const board=root.querySelector('.lit-magnet-board');
      const margin=Math.min(195,Math.ceil(58*board.clientWidth/Math.max(1,board.clientHeight)));
      item.y=clamp(Math.round(y),margin,1000-margin);
    }
    return {
      view:()=>`<div class="lit-magnet-board">${s.pieces.map((v,i)=>letter(v.value,i,false,v.x,v.y)).join('')}</div>
        <div class="lit-rack ${s.mode===2?'lit-pairs':''}">${pieces().map((v,i)=>letter(v,i,true)).join('')}</div>`,
      controls:()=>select('mode','Letter Set',['Lowercase','Uppercase','Phonics'],s.mode)+button('undo','Remove Last Magnet','Undo',!s.pieces.length)+button('reset','Clear Magnets',icon('trash')),
      act(k,i){
        if(k==='mode')s.mode=i;
        if(k==='new')add(pieces()[i]);
        if(k==='piece')s.pieces.splice(i,1);
        if(k==='reset')s.pieces=[];
        if(k==='undo')s.pieces.pop();
      },
      nudge(key,d){
        if(!key.startsWith('piece'))return;
        const item=s.pieces[+key.split('-')[1]];
        move(item,item.x+(d==='ArrowLeft'?-20:d==='ArrowRight'?20:0),item.y+(d==='ArrowUp'?-1:d==='ArrowDown'?1:0)*20);
      },
      drop(key,p,e){
        const [kind,index]=key.split('-');
        const r=root.querySelector('.lit-magnet-board').getBoundingClientRect();
        if(e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top)return false;
        if(kind==='new'){
          if(s.pieces.length===60)return;
          add(pieces()[index]);
        }
        const item=kind==='new'?s.pieces.at(-1):s.pieces[index];
        const area=root.getBoundingClientRect();
        move(item,(area.left+p.x*area.width-r.left)*1000/r.width,
          (area.top+p.y*area.height-r.top)*1000/r.height);
      }
    };
  }

  function sentencebuilder(s,root,bar,message){
    let editing=false,checked=false;
    const words=()=>s.sentence.replace(/[.!?]$/,'').trim().split(' ');
    function display(i){
      const w=words()[i];
      if(!w||i!==0&&s.placed[0]!==i)return w;
      const cap=s.placed[0]===i&&s.capital;
      return (cap?w[0]?.toUpperCase():w[0]?.toLowerCase())+w.slice(1);
    }
    function card(i){
      return `<button type="button" class="lit-word" data-drag="${i}" data-act="word" data-i="${i}" ${swatch(s.order.indexOf(i))}>${escape(display(i))}</button>`;
    }
    function shuffle(){
      const order=words().map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];
      }
      if(order.every((v,i)=>v===i))order.reverse();
      Object.assign(s,{order,placed:[],mark:'',capital:false});
    }
    function indexAt(e){
      const cards=[...root.querySelectorAll('.lit-line [data-drag]')];
      return cards.find(b=>{
        const r=b.getBoundingClientRect();
        return e.clientY<r.top||(e.clientY<=r.bottom&&e.clientX<r.left+r.width/2);
      });
    }
    function instruction(){
      if(!checked)return '';
      const attempt=s.placed.map(display).join(' ')+s.mark;
      if(attempt===s.sentence)return 'That matches!';
      if(s.placed.map(display).join(' ').toLowerCase()===words().join(' ').toLowerCase())return 'Check capitals and punctuation';
      return 'Try a different word order';
    }
    return {
      view(){
        if(editing)return `<div class="lit-editor"><label>Practice Sentence<textarea maxlength="112" rows="3">${escape(s.sentence)}</textarea></label><div class="lit-note" role="status">Enter up to 14 words</div></div>`;
        return `<div class="lit-sentence" style="--word-size:${s.sentence.length>60?3.1:s.sentence.length>35?4:4.7}cqw">
          <div class="lit-line">${s.placed.map(i=>card(i)).join('')}${s.mark?'<b>'+s.mark+'</b>':''}</div>
          <div class="lit-marks">${['Aa','.','?','!'].map((v,i)=>`<button type="button" data-act="mark" data-i="${i}" aria-label="${i?v:'Capitalize First Word'}" aria-pressed="${i?s.mark===v:s.capital}">${v}</button>`).join('')}</div>
          <div class="lit-bank">${s.order.filter(i=>!s.placed.includes(i)).map(i=>card(i)).join('')}</div>
          <div role="status" class="lit-note">${instruction()}</div></div>`;
      },
      controls:()=>editing?button('cancel','Cancel','Cancel')+button('apply','Use Sentence','Use Sentence'):
        button('edit','Edit Sentence')+button('mix','Shuffle Words')+button('check','Check Sentence','Check')+button('reset','Start Over'),
      ready(){if(editing)root.querySelector('textarea').select()},
      close(){if(editing){editing=false;return true}},
      act(k,i){
        checked=k==='check';
        if(k==='edit')editing=true;
        if(k==='cancel')editing=false;
        if(k==='apply'){
          const value=root.querySelector('textarea').value.normalize('NFKC').trim().replace(/\s+/g,' ');
          if(!/[a-z]/i.test(value)||value.length>112||value.split(' ').length>14||value.split(' ').some(w=>w.length>24)){
            message('Use 1–14 words, up to 24 letters each');return false;
          }
          s.sentence=value;editing=false;shuffle();
        }
        if(k==='mix')shuffle();
        if(k==='reset')Object.assign(s,{placed:[],mark:'',capital:false});
        if(k==='word')s.placed=s.placed.includes(i)?s.placed.filter(v=>v!==i):[...s.placed,i];
        if(k==='mark'){
          if(!i)s.capital=!s.capital;
          else s.mark=s.mark==='.?!'[i-1]?'':'.?!'[i-1];
        }
      },
      drag(k,e){
        root.querySelector('.lit-insert')?.classList.remove('lit-insert');
        indexAt(e)?.classList.add('lit-insert');
      },
      cancelDrag(){root.querySelector('.lit-insert')?.classList.remove('lit-insert')},
      drop(k,p,e){
        const i=+k,next=indexAt(e);
        if(next?.dataset.drag===k)return;
        checked=false;
        s.placed=s.placed.filter(v=>v!==i);
        if(e.clientY>=root.querySelector('.lit-bank').getBoundingClientRect().top)return;
        const index=next?s.placed.indexOf(+next.dataset.drag):s.placed.length;
        s.placed.splice(index,0,i);
      },
      nudge(k,d){
        const i=s.placed.indexOf(+k);
        if(i<0)return;
        const j=clamp(i+(d==='ArrowLeft'?-1:1),0,s.placed.length-1);
        [s.placed[i],s.placed[j]]=[s.placed[j],s.placed[i]];
        checked=false;
      }
    };
  }
  // Capitalized letters in each exemplar mark the spelling of the target sound.
  const wall=[
    ['Short Vowels','a:ă:Apple:Ant e:ĕ:Egg:bEd i:ĭ:Ink:fIsh o:ŏ:Ox:pOt u:ŭ:Umbrella:sUn'],
    ['Long Vowels','a_e:ā:cAkE:gAmE ai:ā:rAIn:sAIl ay:ā:dAY:plAY ee:ē:trEE:shEEp ea:ē:lEAf:bEAn i_e:ī:kItE:bIkE igh:ī:lIGHt:nIGHt o_e:ō:rOsE:hOmE oa:ō:bOAt:gOAt u_e:ū:cUbE:mUlE'],
    ['Consonants','b:b:Bat:Ball c:k:Cat:Cup d:d:Dog:Duck f:f:Fan:Fox g:g:Goat:Gift h:h:Hat:Hen j:j:Jam:Jet k:k:Key:Kite l:l:Lip:Leaf m:m:Map:Moon n:n:Nest:Net p:p:Pen:Pig qu:kw:QUeen:QUilt r:r:Run:Red s:s:Sun:Sand t:t:Top:Tent v:v:Van:Vest w:w:Web:Wind x:ks:boX:foX y:y:Yes:Yak z:z:Zip:Zoo'],
    ['Digraphs','sh:sh:SHip:fiSH ch:ch:CHin:lunCH th:θ:THin:baTH th:ð:THis:THat wh:w:WHale:WHeel ph:f:PHone:graPH ck:k:duCK:soCK ng:ng:riNG:soNG'],
    ['Blends','bl:bl:BLue:BLack br:br:BRush:BRick cl:cl:CLap:CLoud cr:cr:CRab:CRow dr:dr:DRum:DRess fl:fl:FLag:FLy fr:fr:FRog:FRuit gl:gl:GLue:GLass gr:gr:GRape:GRass pl:pl:PLant:PLum pr:pr:PRize:PRint sk:sk:SKip:SKin sl:sl:SLed:SLide sm:sm:SMile:SMall sn:sn:SNake:SNail sp:sp:SPoon:SPot st:st:STar:STop sw:sw:SWim:SWan tr:tr:TRee:TRain'],
    ['More Vowels','ar:ar:cAR:stAR er:er:hER:fERn ir:er:bIRd:shIRt or:or:fORk:cORn ur:er:tURn:nURse oi:oi:cOIn:bOIl oy:oi:tOY:bOY ou:ow:clOUd:mOUth ow:ow:cOW:hOW oo:uː:mOOn:fOOd oo:ʊ:bOOk:fOOt']
  ].map(([name,entries])=>[name,entries.split(' ').map(v=>v.split(':'))]);
  const marked=word=>word.replace(/[A-Z]+/g,s=>'<em>'+s.toLowerCase()+'</em>');
  function phonicsboard(s){
    const list=()=>wall[s.group][1];
    const entry=()=>list()[s.sound]||list()[0];
    return {
      view(){
        const [letters,sound,a,b]=entry(),items=list();
        const cols=items.length===5?5:items.length<=8?4:items.length<=10?5:items.length<=12?6:7;
        return `<div class="lit-focus" ${swatch(s.group)}>
          <strong>${letters}</strong><div><b>/${sound}/</b><span>${marked(a)} · ${marked(b)}</span></div>
        </div><div class="lit-wall" style="--cols:${cols};--rows:${Math.ceil(items.length/cols)}">
          ${items.map(([letters,,word],i)=>`<button type="button" class="lit-phoneme" data-act="pick" data-i="${i}" aria-pressed="${entry()===items[i]}" ${swatch(s.group)}><b>${letters}</b><small>${word.toLowerCase()}</small></button>`).join('')}
        </div><div class="lit-note" role="status"></div>`;
      },
      preview:i=>'<b style="font-size:1.35em;color:var(--lit-'+i+')">'+['ă','ā','b','sh','bl','ar'][i]+'</b>',
      controls:()=>select('group','Sound Group',wall.map(v=>v[0]),s.group),
      act(k,i){if(k==='group'){s.group=i;s.sound=0}else s.sound=i},
    };
  }

  const families=[
    'at c b f h m p r s fl ch','an f c m p r t v pl','ap m c n t g s cl tr','ag b r t w dr fl sn',
    'ack b p r s t bl cr sn','am j h r y cl sl','ake c b l m r t sn','ell b f s t w sh sm',
    'en h p t m d wh','et n p j l s v w','ed b f l r w sh','ig p b d f w tw',
    'in p b f t w gr sk sp','ip l d h r s z ch sh','it s b f h k p w kn','ick k l p s t br ch qu',
    'ine l f m n p sh sp','og d f h j l fr','op h m p t ch dr st','ot p c d g h n sp',
    'ock r d l s bl cl kn','ug b d h j m r t pl','un s b f r sp','ut n b c h sh',
    'ump j b h l p d st','ight l f m n r s t br','ay d b h m p r s pl','oo z b m t'
  ].map(row=>row.split(' '));
  function wordfamilies(s){
    const family=()=>families[s.family]||families[0];
    const beginning=()=>family()[s.onset+1]||family()[1];
    return {
      view(){
        const [end,...starts]=family();
        return `<div class="lit-rime" aria-live="polite"><strong>${beginning()}</strong><b>${end}</b></div>
          <div class="lit-onsets">${chips(starts,starts.indexOf(beginning()),'swap')}</div>
          <div class="lit-note" role="status"></div>`;
      },
      controls:()=>select('family','Word Ending',families.map(v=>'–'+v[0]),s.family)+button('back','Previous Word')+button('next','Next Word')+listen(),
      act(k,i){
        if(k==='family'){s.family=i;s.onset=0}
        else if(k==='swap')s.onset=i;
        else{const count=family().length-1;s.onset=(s.onset+count+(k==='next'?1:-1))%count}
      },
      sound:()=>beginning()+family()[0]
    };
  }

  // Common classroom words, irregular endings and vowel groups. The fallback
  // is an editable suggestion, since English spelling alone can be ambiguous.
  const examples=`but-ter-fly rain-bow ba-na-na el-e-phant pen-cil sun-shine class-room bas-ket-ball
    an-i-mal al-li-ga-tor croc-o-dile ta-ble ap-ple ap-ple-sauce or-ange peo-ple puz-zle
    win-dow gi-raffe ti-ger ze-bra li-on mon-key fish-er-man jel-ly-fish din-o-saur
    hun-gry com-pu-ter key-board lap-top tel-e-phone tel-e-vi-sion wa-ter wa-ter-mel-on
    spi-der cat-er-pil-lar ad-ven-ture sci-ence li-brar-y choc-o-late fam-i-ly
    beau-ti-ful to-geth-er e-lec-tric e-lec-tric-i-ty un-der-stand in-de-pen-dent
    in-de-pen-dence ed-u-ca-tion math-e-mat-ics pho-nics pho-to-syn-the-sis syl-la-ble
    syl-la-bles kin-der-gar-ten pur-ple yel-low col-or pic-ture teach-er teach-ers
    stu-dent stu-dents read-ing writ-ing learn-ing play-ing play-ground foot-ball
    base-ball swim-ming sing-ing walk-ing run-ning hope-ful some-thing noth-ing
    fire hour our one two three four five eight nine twelve school house horse mouse
    great does were have made said give make laugh bread blue world girl smile please
    peach hap-py hap-pi-ness rab-bit kit-ten pup-py tur-tle dol-phin pen-guin
    flow-er tow-er show-er pow-er ti-ny gen-tle lit-tle dan-ger dan-ger-ous
    de-li-cious fa-vor-ite veg-e-ta-ble po-ta-to to-ma-to e-nor-mous
    hel-lo morn-ing af-ter-noon yes-ter-day to-day to-mor-row ex-cit-ed
    mag-ic book-shelf pump-kin car-rot sand-wich lem-on can-dy cook-ie
    moun-tain o-cean is-land air-plane train rock-et pi-an-o mu-sic
    dic-tion-ar-y sta-tion na-tion cre-a-tive cre-ate gi-ant qui-et
    lis-ten ex-am-ple dif-fer-ent ev-er-y ev-ery-one pret-ty
    friend friends friend-ship knowl-edge pur-pose eas-y pea-nut
    re-mem-ber won-der-ful bril-liant break-fast a-bout a-way a-gain
    con-ver-sa-tion im-ag-i-na-tion and air earth book climb time word words`;
  function boundaries(marked){
    let i=0;return marked.split('-').slice(0,-1).map(v=>i+=v.length);
  }
  const lexicon=new Map(examples.split(/\s+/).map(word=>[word.replaceAll('-',''),boundaries(word)]));
  function suggest(input){
    const word=input.toLowerCase();
    if(lexicon.has(word))return lexicon.get(word).slice();
    if(word.length<4)return [];
    const groups=[...word.matchAll(/[aeiouy]+/g)].filter(m=>m.index!==0||m[0]!=='y');
    const last=groups.at(-1);
    if(groups.length>1&&last[0]==='e'&&(
      (word.endsWith('e')&&!/[^aeiouy]le$/.test(word))||
      (/[^td]ed$/.test(word)&&last.index===word.length-2)||
      (/[^sxzch]es$/.test(word)&&last.index===word.length-2)))groups.pop();
    return groups.slice(1).map((g,i)=>{
      const from=groups[i].index+groups[i][0].length;
      const sep=word.slice(from,g.index);
      if(i===groups.length-2&&/[^aeiouy]le$/.test(word))return Math.max(from,g.index-2);
      if(!sep.length)return g.index;
      const onset=sep.match(/(str|shr|thr|spr|scr|spl|ch|sh|th|ph|wh|br|cr|dr|fr|gr|pr|tr|bl|cl|fl|gl|pl|sl|st|sk|sp|.)$/);
      return g.index-onset[0].length;
    });
  }
  function syllablesplitter(s,root,bar,message){
    let editing=false,beat=-1;
    const splits=()=>s.cuts??suggest(s.word);
    const parts=()=>{
      const stops=[0,...splits(),s.word.length];
      return stops.slice(1).map((end,i)=>s.word.slice(stops[i],end));
    };
    return {
      view(){
        if(editing)return `<div class="lit-editor"><label>Practice Word<input aria-label="Practice Word" maxlength="55" value="${escape(s.word)}" spellcheck="false"></label><div class="lit-note" role="status">Add hyphens for custom breaks</div></div>`;
        const groups=parts(),cuts=splits();
        return `<div class="lit-split" style="--letters:${s.word.length};--groups:${groups.length}">
          <div class="lit-spelling">${[...s.word].map((l,i)=>`<span>${l}</span>${i===s.word.length-1?'':`<button type="button" aria-label="Split after letter ${i+1}" aria-pressed="${cuts.includes(i+1)}" data-act="cut" data-i="${i+1}"></button>`}`).join('')}</div>
          <div class="lit-chunks" aria-live="polite">${groups.map((v,i)=>`<button type="button" class="lit-chip" data-act="beat" data-i="${i}" aria-pressed="${beat===i}" ${swatch(i)}>${v}</button>`).join('')}</div>
          <strong>${groups.length} syllable${groups.length===1?'':'s'}</strong>
          <div class="lit-note" role="status"></div></div>`;
      },
      controls:()=>editing?button('cancel','Cancel','Cancel')+button('apply','Split Word','Split Word'):
        button('edit','Edit Word',icon('edit')+'Word')+button('next','Highlight Next Syllable','Step')+button('reset','Restore Suggested Breaks'),
      ready(){if(editing)root.querySelector('input').select()},
      close(){if(editing){editing=false;return true}},
      act(k,i){
        if(k==='beat'){beat=beat===i?-1:i;return}
        if(k==='next'){beat=(beat+1)%parts().length;return}
        beat=-1;
        if(k==='edit')editing=true;
        if(k==='cancel')editing=false;
        if(k==='apply'){
          const value=root.querySelector('input').value.trim();
          if(!/^[a-z]+(-[a-z]+)*$/i.test(value)||value.replaceAll('-','').length>28){
            message('Enter one word of up to 28 letters');return false;
          }
          s.word=value.replaceAll('-','');s.cuts=value.includes('-')?boundaries(value):null;editing=false;
        }
        if(k==='cut'){
          const cuts=splits();
          s.cuts=cuts.includes(i)?cuts.filter(n=>n!==i):[...cuts,i].sort((a,b)=>a-b);
        }
        if(k==='reset')s.cuts=null;
      },
    };
  }

  // Each path is one continuous print stroke. Top line 0, midline 70,
  // baseline 140, descenders 210. Retracing without lifting stays in one path.
  // Sequence reference: University of Iowa, Literacy LIFTER print cards
  // https://irrc.education.uiowa.edu/handwriting-hub
  const strokes={
    A:['M70 0L5 140','M70 0L135 140','M38 70H102'],
    B:['M32 0V140','M32 0H73C128 0 128 70 73 70H32H78C136 70 136 140 78 140H32'],
    C:['M119 24C87 -25 17 -1 17 70S88 165 120 116'],
    D:['M28 0V140','M28 0H57C144 0 144 140 57 140H28'],
    E:['M30 0V140','M30 0H114','M30 70H99','M30 140H114'],
    F:['M30 0V140','M30 0H114','M30 70H99'],
    G:['M117 24C85 -25 15 -1 15 70S123 175 123 78H75'],
    H:['M24 0V140','M116 0V140','M24 70H116'],
    I:['M70 0V140','M31 0H109','M31 140H109'],
    J:['M85 0V94C85 151 20 155 3 111','M40 0H130'],
    K:['M25 0V140','M119 0L25 70L119 140'],
    L:['M31 0V140H113'],
    M:['M2 0V140','M2 0L70 140L138 0V140'],
    N:['M10 0V140','M10 0L130 140V0'],
    O:['M118 21A68 70 0 1 0 118 119A68 70 0 0 0 118 21'],
    P:['M30 0V140','M30 0H75C134 0 134 75 75 75H30'],
    Q:['M118 21A68 70 0 1 0 118 119A68 70 0 0 0 118 21','M98 108L134 144'],
    R:['M25 0V140','M25 0H87C145 0 145 70 87 70H25L121 140'],
    S:['M113 21C88 -15 24 -3 24 34C24 77 116 61 116 105C116 145 45 152 20 119'],
    T:['M70 0V140','M14 0H126'],
    U:['M22 0V89C22 157 118 157 118 89V0'],
    V:['M14 0L70 140L126 0'],
    W:['M2 0L35 140L70 0L105 140L138 0'],
    X:['M20 0L120 140','M120 0L20 140'],
    Y:['M18 0L70 70','M122 0L70 70V140'],
    Z:['M21 0H119L21 140H119'],
    a:['M103 86C82 56 35 70 35 105S82 154 103 124V70V140'],
    b:['M37 0V140V88C59 55 105 70 105 105S60 155 37 123'],
    c:['M103 83C81 55 34 72 34 105S81 155 103 127'],
    d:['M103 86C82 56 35 70 35 105S82 154 103 124V70V0V140'],
    e:['M36 105H106C106 58 35 58 35 105C35 141 76 150 100 130'],
    f:['M100 9C78 -10 57 2 57 32V140','M31 70H95'],
    g:['M103 86C82 56 35 70 35 105S82 154 103 124V70V174C103 221 56 219 43 193'],
    h:['M38 0V140V95C54 59 103 60 103 98V140'],
    i:['M70 70V140','M70 36v1'],
    j:['M81 70V175Q81 232 38 202','M81 36v1'],
    k:['M39 0V140','M106 70L39 103L109 140'],
    l:['M70 0V140'],
    m:['M14 70V140V95C22 61 70 59 70 95V140V95C81 59 126 61 126 95V140'],
    n:['M38 70V140V95C54 59 103 60 103 98V140'],
    o:['M94 80A34 35 0 1 0 94 130A34 35 0 0 0 94 80'],
    p:['M37 70V210V88C58 52 105 71 105 105S59 155 37 123'],
    q:['M103 86C82 56 35 70 35 105S82 154 103 124V70V186Q103 225 143 200'],
    r:['M46 70V140V98Q61 49 99 83'],
    s:['M98 79C80 63 43 68 43 87C43 109 97 100 97 122C97 143 57 145 39 130'],
    t:['M70 0V140','M40 70H100'],
    u:['M37 70V112C37 151 85 148 103 116V70V140'],
    v:['M33 70L70 140L107 70'],
    w:['M9 70L41 140L70 70L99 140L131 70'],
    x:['M37 70L103 140','M103 70L37 140'],
    y:['M33 70L70 140','M107 70L33 210'],
    z:['M37 70H103L37 140H103']
  };
  const strokeLabels={o:{0:[118,67]},Q:{1:[78,91]}};
  const colors=['#3475e8','#eb6178','#009e87','#9259d3'];
  function handwritingmodel(s,root,bar){
    const char=()=>s.lower?alphabet[s.letter]:alphabet[s.letter].toUpperCase();
    const paths=()=>strokes[char()];
    let frame=0,last=0,position=paths().length,until=position;
    let lengths=[];
    function measure(){
      lengths=Array.from(root.querySelectorAll('.lit-stroke'),p=>p.getTotalLength());
    }
    const playLabel=()=>frame?'Pause':'Play';
    function sync(){
      const b=bar.querySelector('[data-act="play"]');
      b.innerHTML=icon(frame?'pause':'play');
      b.title=playLabel();b.setAttribute('aria-label',playLabel());
    }
    function show(){
      const tip=root.querySelector('.lit-tip');
      let active=false;
      root.querySelectorAll('.lit-stroke').forEach((el,i)=>{
        const amount=clamp(position-i,0,1);
        el.style.strokeDashoffset=1-amount;
        el.style.opacity=amount>0?1:0;
        if(i===Math.floor(position)&&position<until){
          active=true;
          const pt=el.getPointAtLength(lengths[i]*amount);
          tip.setAttribute('cx',pt.x);tip.setAttribute('cy',pt.y);
          tip.setAttribute('fill',colors[i]);
        }
      });
      tip.style.opacity=active?1:0;
    }
    function tick(now){
      if(now<last){frame=requestAnimationFrame(tick);return}
      const i=Math.floor(position);
      const duration=clamp(lengths[i]*5.6,230,2900)*(s.slow?2:1);
      position=Math.min(until,position+clamp(now-last,0,65)/duration);
      last=now;
      if(position<until&&Math.floor(position)>i){position=i+1;last+=160}
      show();
      if(position<until){
        frame=requestAnimationFrame(tick);
      }
      else{frame=0;sync()}
    }
    function stop(){
      cancelAnimationFrame(frame);frame=0;
      if(bar.querySelector('[data-act="play"]'))sync();
    }
    function play(single=false){
      if(frame){
        stop();
        if(!single)return;
        position=Math.ceil(position);
      }
      if(position>=paths().length)position=0;
      until=single?Math.floor(position)+1:paths().length;
      last=performance.now();show();frame=requestAnimationFrame(tick);sync();
    }
    return {
      stop,
      ready:measure,
      view(){
        const d=paths();
        return `<svg class="lit-script" viewBox="-135 -35 410 265" aria-label="Print ${char()} in ${d.length} strokes" role="img">
          <path d="M-125 0H265 M-125 210H265" stroke="#a9c8ef" stroke-width="2"/>
          <path d="M-125 70H265" stroke="#a9c8ef" stroke-dasharray="7 6" stroke-width="2"/>
          <path d="M-125 140H265" stroke="#ef94a3" stroke-width="2"/>
          <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="11">
            ${d.map(path=>`<path d="${path}" stroke="#a8b9d549"/>`).join('')}
            ${d.map((path,i)=>`<path class="lit-stroke" d="${path}" stroke="${colors[i]}" pathLength="1" stroke-dasharray="1 1"/>`).join('')}
          </g>
          ${d.map((path,i)=>{
            const [x,y]=path.slice(1).match(/^\d+ \d+/)[0].split(' ').map(Number);
            const same=i>0&&d[0].startsWith('M'+x+' '+y);
            const [cx,cy]=strokeLabels[char()]?.[i]??[x+(same||x>=96?24:-24),y-13];
            return `<g transform="translate(${cx} ${cy})"><circle r="11" fill="${colors[i]}"/><text text-anchor="middle" y="4.5" font-size="13" fill="white" font-weight="800">${i+1}</text></g>`;
          }).join('')}
          <circle class="lit-tip" opacity="0" r="8" stroke="white" stroke-width="3"/>
        </svg>`;
      },
      controls:()=>select('letter','Letter',[...alphabet].map(c=>c.toUpperCase()+' '+c),s.letter)+
        button('case','Change Case',s.lower?'ABC':'abc')+button('play','Play')+button('step','Show Next Stroke','Step')+
        button('speed','Playback Speed',s.slow?'½×':'1×'),
      act(k,i){
        if(k==='play'){play();return false}
        if(k==='speed'){
          s.slow=!s.slow;bar.querySelector('[data-act="speed"]').textContent=s.slow?'½×':'1×';return false;
        }
        if(k==='step'){play(true);return false}
        stop();
        if(k==='letter')s.letter=i;
        if(k==='case')s.lower=!s.lower;
        position=paths().length;
      }
    };
  }
  window.TeacherTilesLiteracy={
    setup:(tile,type)=>build(tile,type,null,true),
    render:(tile,type,data)=>build(tile,type,data,false)
  };
})();
