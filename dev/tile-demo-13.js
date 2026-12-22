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
/* Original winter artwork with lightweight, aligned animation overlays. */
(()=>{'use strict';
const tau=Math.PI*2,rand=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)},art=new Map();
function load(name){if(!art.has(name)){const image=new Image();const ready=new Promise(resolve=>{image.onload=()=>resolve();image.onerror=()=>resolve()});art.set(name,{image,ready});image.src='assets/themes/winter/'+name+'.webp?v=20261127-crystal'}return art.get(name).ready}
function prepare(id){if(id.startsWith('outdoor-christmas-tree'))return Promise.all([id.endsWith('-day')?'outdoor-forest-day':'outdoor-forest','outdoor-tree-layer'].map(load));if(id.startsWith('menorah-window'))return load(id);if(id.startsWith('frosted-'))return load('frosted');return Promise.resolve()}
function sceneImage(v){return art.get(v.kind==='outdoor-christmas-tree'?(v.id.endsWith('-day')?'outdoor-forest-day':'outdoor-forest'):v.kind==='menorah-window'?v.id:v.kind)?.image}
function placement(w,h,image){const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);return {scale,x:(w-image.naturalWidth*scale)/2,y:(h-image.naturalHeight*scale)/2}}
function circle(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
function star(g,x,y,r,color){g.fillStyle=color;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fill()}
function paint(g,w,h,v){g.save();g.fillStyle=v.bg;g.fillRect(0,0,w,h);const image=sceneImage(v);if(image?.naturalWidth){const p=placement(w,h,image);if(v.kind==='frosted')g.filter=v.id.endsWith('-rose')?'hue-rotate(115deg) saturate(.65)':v.id.endsWith('-lilac')?'hue-rotate(45deg) saturate(.6)':'none';g.drawImage(image,p.x,p.y,image.naturalWidth*p.scale,image.naturalHeight*p.scale)}g.restore()}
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
// Keep the center, star and trunk anchored; only the outer branch tips breathe.
function branchOffset(x,y,t){if(y<145||y>845)return 0;const envelope=Math.sin((y-145)/700*Math.PI),side=x<835?-1:1;return (x-835)/330*envelope*(Math.sin(t*.65+y*.026+side)*1.6+Math.sin(t*.9+y*.019)*.45)}
function snow(g,w,h,t,count=100,opacity=1){for(let i=0;i<count;i++){const depth=.4+rand(i+11)*.6,y=(rand(i+30)*(h+20)+t*(10+depth*22))%(h+20)-10,x=(rand(i+90)*w+Math.sin(t*.17+i)*25+w)%w;g.globalAlpha=opacity*(.3+depth*.55);circle(g,x,y,(1+rand(i+70)*2.4)*Math.max(.5,Math.min(w/1100,h/700)),'#fff')}g.globalAlpha=1}
const treeLights=[[835,119],[827,205],[775,232],[830,302],[866,299],[750,337],[773,377],[814,405],[757,452],[821,498],[887,516],[982,483],[676,546],[744,601],[868,635],[922,658],[817,682],[681,690],[629,738],[754,765],[909,768],[986,752],[1090,733],[776,848]];
function halo(g,x,y,r,opacity){const light=g.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,'#fff0a9');light.addColorStop(.2,'#ffd17a99');light.addColorStop(1,'#ffb95100');g.globalAlpha=opacity;g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2)}
function draw(g,w,h,v,t){g.save();
 if(v.kind==='falling-snow')snowflakes(g,w,h,t);
 const image=sceneImage(v);
 if(image?.naturalWidth){const p=placement(w,h,image);g.translate(p.x,p.y);g.scale(p.scale,p.scale);
  if(v.kind==='outdoor-christmas-tree'){
   const tree=art.get('outdoor-tree-layer')?.image;if(tree?.naturalWidth){
    g.save();g.translate(835,868);g.scale(1,.13);const shadow=g.createRadialGradient(0,0,20,0,0,360);shadow.addColorStop(0,'#102236aa');shadow.addColorStop(.55,'#142c4266');shadow.addColorStop(1,'#10223600');g.fillStyle=shadow;g.fillRect(-360,-360,720,720);g.globalCompositeOperation='screen';const ground=g.createRadialGradient(0,0,5,0,0,340);ground.addColorStop(0,'#ffd79265');ground.addColorStop(.5,'#ffc56635');ground.addColorStop(1,'#ffc56600');g.fillStyle=ground;g.fillRect(-340,-340,680,680);g.restore();
    // Each half stretches by at most a few pixels, anchored at the trunk.
    for(let y=0;y<941;y+=5){const height=Math.min(5,941-y),sy=y*tree.naturalHeight/941,sh=height*tree.naturalHeight/941,split=835/1672*tree.naturalWidth,left=branchOffset(0,y,t),right=branchOffset(1672,y,t);g.drawImage(tree,0,sy,split,sh,left,y,835-left,height+.15);g.drawImage(tree,split,sy,tree.naturalWidth-split,sh,835,y,837+right,height+.15)}
   }
   g.save();g.globalCompositeOperation='screen';treeLights.forEach(([baseX,y],i)=>{const x=baseX+branchOffset(baseX,y,t),pulse=Math.pow(.5+.5*Math.sin(t*1.7+i*2.3),3);halo(g,x,y,15+14*pulse,.18+.7*pulse);if(pulse>.62){g.globalAlpha=(pulse-.62)*1.8;g.strokeStyle='#fff6ce';g.lineWidth=1.1;const r=5+pulse*8;g.beginPath();g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke()}});halo(g,835,58,58,.3+.18*Math.sin(t*1.2));g.restore();snow(g,1672,941,t,140,.8);
  }
  if(v.kind==='menorah-window'){
   // Restrict snowfall to the distant glass above the candles and inside each mullion.
   g.save();g.beginPath();for(const [x,y,rw,rh]of [[185,0,194,106],[403,0,850,106],[1284,0,209,106],[185,147,194,211],[403,147,850,195],[1284,147,209,211]])g.rect(x,y,rw,rh);g.clip();g.globalAlpha=.24;snow(g,1672,941,t*.65,65,.24);g.restore();
   const flames=[[620,444],[671,444],[722,444],[773,444],[834,389],[898,444],[947,444],[997,444],[1047,444]];
   flames.forEach(([x,y],i)=>{const pulse=.55+.12*Math.sin(t*5.5+i)+.06*Math.sin(t*8.1-i);g.save();g.globalCompositeOperation='screen';halo(g,x,y-14,37,pulse*.5);g.globalAlpha=.7;const sway=Math.sin(t*3.5+i)*1.8;g.fillStyle='#ffe8a6';g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-5,y-9,x-3,y-20,x+sway,y-28-pulse*3);g.bezierCurveTo(x+5,y-15,x+5,y-4,x,y);g.fill();g.restore()});
  }
 }g.restore();}
window.TeacherTilesWinterScenes={prepare,paint,draw,frost,branchOffset};})();

;
/* Shared deterministic scenes for live boards and hover-only shop previews. */
(()=>{'use strict';
 const packs=[
  {id:'menorah-window',name:'Menorah',holiday:'hanukkah',price:450,description:'Nine glowing candles in a winter window, with Light and Dark versions.',dark:true,variants:[['','Dark','#172a3a','#e7bd72'],['day','Light','#dde9ef','#c9aa75']]},
  {id:'outdoor-christmas-tree',name:'Outdoor Christmas Tree',holiday:'christmas',price:450,description:'A decorated evergreen sparkles in a snow-covered forest, with Light and Dark versions.',dark:true,variants:[['','Dark','#102c42','#b9d8e5'],['day','Light','#d4e7f4','#eaf6ff']]},
  {id:'falling-snow',name:'Falling Snow',holiday:'christmas',price:450,description:'Gentle falling snow on simple Blue, Midnight, Lavender, and Evergreen backgrounds.',variants:[['blue','Blue','#789bb7','#d7eaf8'],['midnight','Midnight','#26394f','#cad9eb'],['lavender','Lavender','#a298bb','#efe6fc'],['evergreen','Evergreen','#517b74','#e1f4ed']]},
  {id:'frosted',name:'Frosted',holiday:'christmas',animated:false,price:250,description:'Feathery ice crystals frame rich frosted glass in Ice, Rose, and Lilac.',variants:[['ice','Ice','#a9c5d5','#f2fbff'],['rose','Rose','#c6b1c0','#fff2f8'],['lilac','Lilac','#b5b4d3','#f6f2ff']]},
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

    }else if(theme==='frosted-window'){
      bg.fillStyle=gradient(bg,height,[[0,'#708b9f'],[.58,'#b3c6ce'],[1,'#e2e9e8']]);bg.fillRect(0,0,width,height);
      bg.filter='blur(5px)';for(let i=0;i<20;i++){const x=random(i+70)*width,h=height*(.1+random(i+45)*.28),y=height*.86;bg.fillStyle=i%2?'#5876824a':'#405d7138';bg.beginPath();bg.moveTo(x,y-h);bg.lineTo(x-h*.32,y);bg.lineTo(x+h*.32,y);bg.closePath();bg.fill()}bg.filter='none';
      const frost=bg.createRadialGradient(width*.5,height*.5,Math.min(width,height)*.25,width*.5,height*.5,Math.max(width,height)*.65);frost.addColorStop(0,'#f3fcff00');frost.addColorStop(.65,'#e5f5fb45');frost.addColorStop(1,'#f2fbffd9');bg.fillStyle=frost;bg.fillRect(0,0,width,height);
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
  function snow(t){for(let i=0;i<85;i++){const depth=random(i+801),x=(random(i+401)*width+Math.sin(t*.25+i)*22+width)%width,y=(random(i+601)*height+t*(8+depth*22))%(height+20)-10,r=1.4+depth*2.6;ctx.strokeStyle='#ffffffc4';ctx.fillStyle='#ffffffb8';ctx.lineWidth=.8;if(r>2.3){ctx.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3;ctx.moveTo(x-Math.cos(a)*r*1.6,y-Math.sin(a)*r*1.6);ctx.lineTo(x+Math.cos(a)*r*1.6,y+Math.sin(a)*r*1.6)}ctx.stroke()}else{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}}}
  function draw(){ctx.clearRect(0,0,width,height);ctx.drawImage(background,0,0,width,height);if(nature?.themes.includes(theme)){nature.draw(ctx,width,height,theme,time);return}if(theme==='underwater-ocean')underwater(time);else if(theme==='outer-space')space(time);else if(theme==='frosted-window')snow(time);else rainy(time)}
  function tick(now){frame=0;if(!theme||document.hidden||reduced.matches)return;if(now-last>=32){time+=Math.min((now-last)/1000,.06);last=now;draw()}frame=requestAnimationFrame(tick)}
  function resize(){width=Math.max(1,innerWidth);height=Math.max(1,innerHeight);const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(theme){paintBackground();draw()}}
  function sync(){cancelAnimationFrame(frame);frame=0;const next=sceneFor(document.body.dataset.theme);if(next!==theme){theme=next;time=0}canvas.hidden=!theme;if(!theme)return;resize();if(nature?.themes.includes(theme)){const requested=theme;nature.prepare(requested).then(()=>{if(theme===requested){paintBackground();draw()}})}last=performance.now();if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick)}
  function sceneFor(id){
    const base=id?.replace(/-light$/,'');
    return nature.themes.includes(base)||['underwater-ocean','rainy-window','outer-space','frosted-window'].includes(base)?base:'';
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
(() => {
  'use strict';
  if (window.TeacherTilesPieSlicer) return;
  let serial = 0;
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const point = (r,a) => [r*Math.sin(a), -r*Math.cos(a)];
  const tau = Math.PI * 2;
  function normalize(data) {
    const parts = Math.min(16,Math.max(1,Number.isFinite(data?.parts) ? Math.round(data.parts) : 4));
    return {parts,donut:data?.donut === true,selected:Array.from({length:parts},(_,i)=>data?.selected?.[i] === true)};
  }

  // A single continuous pastry per tile keeps the frosting and lattice aligned across cuts.
  function pastry(id, donut) {
    const crust = `<radialGradient id="${id}-crust">
      <stop offset="70%" stop-color="#f4a146"/><stop offset="92%" stop-color="#ffce72"/>
      <stop offset="100%" stop-color="#dc782e"/></radialGradient>`;
    if (!donut) {
      const strips = repeat(2, side => `<g transform="rotate(${side ? -42 : 48})">` +
        repeat(7, i => {
          const x = 32*(i-3), y = Math.sqrt(119**2-x*x);
          return `<path d="M${x} ${-y}V${y}" stroke="#923029" stroke-width="17"/>
            <path d="M${x} ${-y}V${y}" stroke="#ffbe61" stroke-width="14"/>
            <path d="M${x-4} ${-y}V${y}" stroke="#ffde91" stroke-width="3"/>`;
        }) + '</g>');
      return `${crust}<g id="${id}">
        <circle r="131" fill="url(#${id}-crust)"/>
        <circle r="119" fill="#ae3448"/>
        ${repeat(52, i=>`<circle transform="rotate(${i*137.5})" cy="${Math.sqrt(i)*-15}" r="10" fill="#df4658"/>`)}
        ${strips}
        <circle r="123" fill="none" stroke="#f6aa47" stroke-width="15"/>
        ${repeat(36, i=>`<ellipse cy="-123" rx="12" ry="10" transform="rotate(${i*10})" fill="#db782e"/>
          <ellipse cy="-121" rx="11.5" ry="10" transform="rotate(${i*10})" fill="#ffca73"/>
          <path transform="rotate(${i*10})" d="M-6 -124q6-6 12 0" stroke="#ffdf94" stroke-linecap="round" fill="none" stroke-width="3"/>`)}
      </g>`;
    }
    const icing = (r,waves,amp) => repeat(180, i=>{
      const a = i*tau/180;
      return (i ? 'L':'M') + point(r+amp*Math.sin(waves*a)+2*Math.cos(7*a),a);
    })+'Z';
    const colors = ['#ffefad','#fff7e9','#8156bd','#71e4e1','#c13358','#fcf6fd'];
    return `${crust}<g id="${id}">
      <path fill="url(#${id}-crust)" fill-rule="evenodd" d="M0 -132a132 132 0 1 1 0 264a132 132 0 1 1 0 -264M0 -42a42 42 0 1 1 0 84a42 42 0 1 1 0 -84"/>
      <circle r="46" fill="none" stroke="#ce7431" stroke-width="8"/>
      <path fill-rule="evenodd" fill="#da5171" d="${icing(118,13,5)+icing(54,9,3)}"/>
      <path fill-rule="evenodd" fill="#fc8eae" d="${icing(115,13,5)+icing(55,9,3)}"/>
      <path d="M-98 -22A101 101 0 0 1 -41 -92M-28 -96L-17 -99" stroke="#ffc4d4" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${repeat(49,i=>`<path transform="rotate(${i*137.5}) translate(0 -${68+(i*17)%38}) rotate(${i*73})" d="M-4 0h8" stroke="${colors[i%colors.length]}" stroke-width="4.8" stroke-linecap="round"/>`)}
    </g>`;
  }

  function build(tile, data, interactive) {
    const id = 'pastry-' + (++serial);
    const plate = tile.querySelector('.pie-plate');
    const count = tile.querySelector('.pie-count');
    const actions = name => tile.querySelector('[data-pie='+name+']');
    let state = normalize(data), sweep;
    function paint() {
      const n = state.selected.filter(Boolean).length;
      count.innerHTML = `<b>${n}/${state.parts}</b> selected`;
      plate.querySelectorAll('.pie-piece').forEach((piece,i) => {
        piece.setAttribute('aria-pressed', state.selected[i]);
        piece.classList.toggle('pie-muted', n > 0 && !state.selected[i]);
      });
    }
    function draw(cutting=false) {
      const {parts,donut} = state;
      const angle = tau/parts;
      const inner = donut ? 42 : 0;
      plate.innerHTML = `<defs>${pastry(id,donut)}</defs>` + repeat(parts,i=>{
        const a = i*angle, b = (i+1)*angle, mid = a+angle/2;
        const cut = `M${point(inner,a)}L${point(139,a)}A139 139 0 0 1 ${point(139,b)}L${point(inner,b)}`+
          (donut ? `A42 42 0 0 0 ${point(inner,a)}` : '')+'Z';
        const clip = parts===1 ? '' : `<clipPath id="${id}-cut-${i}"><path d="${cut}"/></clipPath>`;
        const offset = parts===1 ? [0,0] : point(Math.min(7,1.4/Math.sin(angle/2)),mid);
        const lift = parts===1 ? [0,-4] : point(12,mid);
        return `${clip}<g class="pie-piece" role="button" tabindex="0" aria-label="Slice ${i+1} of ${parts}"
          style="--lift:translate(${lift[0]}px,${lift[1]}px);--delay:${i*14}ms">
          <g transform="translate(${offset})">
            <g class="${cutting?'pie-cutting':''}">
              <g ${clip ? 'clip-path="url(#'+id+'-cut-'+i+')"' : ''}><use href="#${id}"/></g>
            </g>
          </g>
        </g>`;
      });
      tile.querySelector('.pie-parts').textContent = parts + (parts===1?' Slice':' Slices');
      actions('shape').textContent = donut ? 'Pie' : 'Donut';
      actions('shape').title = donut ? 'Switch to Pie' : 'Switch to Donut';
      actions('less').disabled = parts===1;
      actions('more').disabled = parts===16;
      paint();
    }
    draw();
    if (!interactive) return;
    const notify = () => notifyBoardChanged('pieslicer');
    function divide(delta) {
      state = normalize({parts:state.parts+delta,donut:state.donut});
      draw(true);
      notify();
    }
    actions('more').onclick = () => divide(1);
    actions('less').onclick = () => divide(-1);
    actions('shape').onclick = () => { state.donut = !state.donut; draw(true); notify(); };
    actions('reset').onclick = () => { state.selected.fill(false); paint(); notify(); };

    // Pointer capture keeps a sweep going across the gaps between pieces.
    function indexOf(target) {
      const piece = target?.closest('.pie-piece');
      return piece && piece.ownerSVGElement === plate ? Array.from(plate.querySelectorAll('.pie-piece')).indexOf(piece) : -1;
    }
    plate.addEventListener('pointerdown', e => {
      const i = indexOf(e.target);
      if (i < 0 || e.button || !e.isPrimary || sweep) return;
      e.preventDefault();
      plate.setPointerCapture(e.pointerId);
      sweep = {id:e.pointerId, value:!state.selected[i], before:state.selected.slice()};
      state.selected[i] = sweep.value;
      paint();
    });
    plate.addEventListener('pointermove', e => {
      if (sweep?.id !== e.pointerId) return;
      const i = indexOf(document.elementFromPoint(e.clientX,e.clientY));
      if (i < 0 || state.selected[i] === sweep.value) return;
      state.selected[i] = sweep.value;
      paint();
    });
    function finish(e) {
      if (sweep?.id !== e.pointerId) return;
      if (e.type==='pointercancel') { state.selected = sweep.before; paint(); }
      else notify();
      sweep = null;
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) plate.addEventListener(name,finish);
    plate.addEventListener('keydown', e => {
      const i = indexOf(e.target);
      if (i < 0 || !['Enter',' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      state.selected[i] = !state.selected[i];
      paint();
      notify();
    });
    tile._boardGetState = () => ({...state,selected:state.selected.slice()});
    tile._boardSetState = saved => { sweep = null; state = normalize(saved); draw(); };
  }
  window.TeacherTilesPieSlicer = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();

;
(() => {
  'use strict';
  if (window.TeacherTilesScale) return;
  const weights = {apple:1, cube:2, ball:5, bell:10};
  const names = {apple:'Apple',cube:'Block',ball:'Basketball',bell:'Kettlebell',custom:'Custom weight'};
  const sides = ['left','right'];
  const capacity = 30;
  const customValue = n => Number.isFinite(n) ? Math.min(9999.99,Math.max(.01,Math.round(n*100)/100)) : 3;
  const value = piece => typeof piece==='number' ? piece : weights[piece];
  function normalize(data) {
    const pan = list => (Array.isArray(list) ? list : []).slice(0,capacity)
      .filter(v => Number.isFinite(v) || typeof v==='string' && Object.hasOwn(weights,v))
      .map(v => typeof v==='number' ? customValue(v) : v);
    return {left:pan(data?.left),right:pan(data?.right),custom:customValue(data?.custom),totals:data?.totals!==false};
  }

  function art(kind) {
    if (kind==='apple') return `<path d="M32 23Q30 10 36 5" fill="none" stroke="#69432d" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M32 16Q15 18 13 4Q31 1 32 16" fill="#3ca367"/>
      <path d="M32 19C8 7 0 32 13 52Q21 65 32 59Q45 65 53 49C63 25 53 9 32 19" fill="#d53745"/>
      <path d="M32 19C10 8 2 28 12 44C26 62 52 49 52 26Q52 10 32 19" fill="#fa5255"/>
      <path d="M16 32Q17 25 23 25" stroke="#ffb8ad" stroke-width="5" stroke-linecap="round" fill="none"/>`;
    if (kind==='cube') return `<path d="M5 16L32 5 59 16V51L32 62 5 51Z" fill="#167859" stroke="#167859" stroke-width="2" stroke-linejoin="round"/>
      <path d="M5 16L32 5 59 16 32 28Z" fill="#85e3ad"/>
      <path d="M5 16L32 28V61L5 50Z" fill="#40c68d"/><path d="M32 28L59 16V50L32 61Z" fill="#1ba473"/>
      <path d="M9 17L32 27 54 18M32 27V56" stroke="#c2f6cf" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    if (kind==='ball') return `<circle cx="32" cy="34" r="28" fill="#df6c21"/><circle cx="29" cy="30" r="24" fill="#ff993a"/>
      <path d="M10 17L54 51M15 56L49 12M6 44Q30 40 23 8M41 60Q35 25 58 24" fill="none" stroke="#8b401e" stroke-width="3"/>
      <path d="M12 30L14 26" stroke="#ffd095" stroke-width="5" stroke-linecap="round"/>`;
    if (kind==='bell') return `<rect x="16" y="7" width="32" height="29" rx="13" fill="none" stroke="#2452a3" stroke-width="8"/>
      <path d="M16 60Q0 45 11 30Q18 20 32 20T53 30Q64 45 48 60Q32 64 16 60" fill="#2257b7"/>
      <ellipse cx="30" cy="39" rx="21" ry="18" fill="#448bf0"/>
      <path d="M17 37Q18 32 23 30" stroke="#a2d8ff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return `<path d="M23 10Q32 2 41 10V24H23Z" fill="#7148aa"/>
      <rect x="17" y="4" width="30" height="10" rx="5" fill="#ab87f3"/>
      <path d="M21 19H43Q49 19 50 25L59 53Q61 62 52 62H12Q3 62 5 53L14 25Q15 19 21 19" fill="#7041b1"/>
      <path d="M21 19H42L49 48Q50 56 43 56H12Q4 56 7 48L14 25Q15 19 21 19" fill="#9766e7"/>
      <path d="M17 36L20 26" stroke="#c9b2ff" stroke-width="4" stroke-linecap="round"/>`;
  }
  function icon(kind) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${art(kind)}</svg>`;
  }
  function panArt(side) {
    return `<g data-pan="${side}">
      <g class="balance-target" role="button" tabindex="0">
        <path d="M-106 164L-7 10Q0 0 7 10L106 164" stroke="#ad7130" stroke-width="5" fill="none"/>
        <path d="M-106 162L-7 8Q0 -2 7 8L106 162" stroke="#ffc458" stroke-width="3.5" fill="none"/>
        <rect x="-117" y="31" width="234" height="178" rx="28" class="balance-zone"/>
        <g class="balance-plus" transform="translate(0 75)">
          <circle r="22" fill="#e9f3ff" stroke="#8cb4ea" stroke-width="2.6" stroke-dasharray="6 5"/>
          <path d="M-9 0H9M0 -9V9" stroke="#4476b9" stroke-width="5" stroke-linecap="round"/>
        </g>
        <path d="M-112 166H112Q104 205 63 205H-63Q-104 205 -112 166" fill="#da852e"/>
        <path d="M-112 164H112Q99 200 62 200H-62Q-99 200 -112 164" fill="#ffbf45"/>
        <rect x="-118" y="160" width="236" height="12" rx="6" fill="#e79732"/>
        <rect x="-118" y="158" width="236" height="10" rx="5" fill="#ffdb79"/>
        <text class="balance-total" y="194" text-anchor="middle" fill="#53300f" font-weight="800" font-size="26"></text>
      </g>
      <g class="balance-load"></g>
    </g>`;
  }
  function scaleArt() {
    return `<g aria-hidden="true">
      <ellipse cx="320" cy="301" rx="86" ry="9" fill="#132842" opacity=".11"/>
      <path d="M307 66H333L345 284H295Z" fill="#263d62"/>
      <path d="M308 66H322L321 284H301Z" fill="#476b9a"/>
      <rect x="268" y="271" width="104" height="25" rx="12" fill="#567cac"/>
      <rect x="245" y="281" width="150" height="20" rx="10" fill="#253958"/>
      <rect x="247" y="281" width="146" height="10" rx="5" fill="#3b5883"/>
      <path d="M274 32Q320 -4 366 32L320 75Z" fill="#e0eeff" stroke="#344c74" stroke-width="5"/>
      <path d="M320 19V29M298 23L301 31M342 23L339 31" stroke="#5678a3" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="balance-beam" aria-hidden="true">
      <path d="M-4 -42Q0 -49 4 -42L6 0H-6Z" fill="#eb5448"/>
      <rect x="-198" y="-9" width="396" height="20" rx="10" fill="#243e61"/>
      <rect x="-197" y="-9" width="394" height="12" rx="6" fill="#4b73ac"/>
      <path d="M-169 -5H169" stroke="#80a8d7" stroke-width="2" stroke-linecap="round"/>
      <circle r="23" fill="#263f63"/><circle r="17" fill="#5981b8"/>
      <circle r="10" fill="#eba439"/><circle cy="-2" r="8" fill="#ffdb78"/>
    </g>
    ${sides.map(panArt).join('')}
    <g class="balance-pins" aria-hidden="true">
      ${[-190,190].map(x=>`<circle cx="${x}" r="12" fill="#293e61"/><circle cx="${x}" r="6.5" fill="#ffd275"/>`).join('')}
    </g>
    <g class="balance-result" transform="translate(320 211)">
      <circle r="33" fill="#233956"/><circle r="28" fill="#f4f9ff"/>
      <text text-anchor="middle" font-size="40" font-weight="800" y="13"></text>
    </g>`;
  }

  function build(tile, data, interactive) {
    const scene = tile.querySelector('.balance-scene');
    const tray = tile.querySelector('.balance-tray');
    const stage = tile.querySelector('.board-tool-stage');
    const editor = tile.querySelector('.balance-editor');
    const field = editor.querySelector('input');
    const action = key => tile.querySelector('[data-weight-action='+key+']');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let state = normalize(data), chosen = 'apple', editing, drag;
    scene.innerHTML = scaleArt();
    const pans = Object.fromEntries(sides.map(side=>[side,scene.querySelector('[data-pan='+side+']')]));
    const beam = scene.querySelector('.balance-beam');
    const pins = scene.querySelector('.balance-pins');
    const result = scene.querySelector('.balance-result text');
    tray.innerHTML = [...Object.keys(weights),'custom'].map(kind=>
      `<button type="button" data-kind="${kind}">${icon(kind)}<span></span></button>`).join('') +
      '<button type="button" class="board-tool-button balance-edit" title="Edit Custom Weight" aria-label="Edit custom weight"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 16 3Q18 1 21 5L9 18 3 20ZM14 6l4 4"/></svg></button>';
    const choices = [...tray.querySelectorAll('[data-kind]')];
    const full = side => state[side].length >= capacity;
    const pieceFor = kind => kind==='custom' ? state.custom : kind;
    function select(kind) {
      chosen = kind;
      for (const button of choices) {
        const k = button.dataset.kind, n = value(pieceFor(k));
        button.lastElementChild.textContent = n;
        button.title = names[k]+' ('+n+')';
        button.setAttribute('aria-label',button.title);
        button.setAttribute('aria-pressed',k===kind);
      }
    }

    // The beam and its suspended pans share the same pivot. Rotate the endpoints,
    // keeping both trays horizontal even while the beam rebounds.
    let angle = 0, target = 0, velocity = 0, frame = 0, last = 0;
    function pose() {
      const a = angle*Math.PI/180;
      const transform = 'translate(320 65) rotate('+angle+')';
      beam.setAttribute('transform',transform);
      pins.setAttribute('transform',transform);
      for (const side of sides) {
        const arm = side==='left' ? -190 : 190;
        pans[side].setAttribute('transform',`translate(${320+arm*Math.cos(a)} ${65+arm*Math.sin(a)})`);
      }
    }
    function settle(now) {
      // Integrate in short steps so rapid drops and low frame rates stay stable.
      let dt = Math.min(.05,(now-last)/1000);
      last = now;
      while (dt>0) {
        const step = Math.min(dt,.008);
        velocity += ((target-angle)*175-velocity*17)*step;
        angle += velocity*step;
        dt -= step;
      }
      if (!tile.isConnected || (Math.abs(target-angle)<.01 && Math.abs(velocity)<.1)) {
        angle = target;
        frame = velocity = 0;
      } else frame = requestAnimationFrame(settle);
      pose();
    }
    function balance(animate) {
      // Add integer hundredths so e.g. 0.1 + 0.2 balances 0.3 exactly.
      const [left,right] = sides.map(side=>{
        const total = state[side].reduce((sum,v)=>sum+Math.round(value(v)*100),0);
        const pan = pans[side], label = pan.querySelector('.balance-total');
        label.textContent = state.totals ? total/100 : '';
        pan.querySelector('.balance-target').setAttribute('aria-disabled',full(side));
        pan.querySelector('.balance-target').setAttribute('aria-label',
          'Add to '+side+' pan'+(state.totals?', total '+total/100:'')+(full(side)?', full':''));
        pan.querySelector('.balance-plus').style.display = state[side].length > 4 ? 'none' : '';
        return total;
      });
      result.textContent = left===right ? '=' : left<right ? '<' : '>';
      result.setAttribute('fill',left===right ? '#16835d' : '#29476b');
      action('totals').textContent = state.totals ? 'Hide Totals' : 'Show Totals';
      const diff = right-left;
      target = diff ? Math.sign(diff)*(2+10*Math.sqrt(Math.abs(diff)/(left+right+200))) : 0;
      if (!animate || motion.matches) {
        cancelAnimationFrame(frame);
        frame = velocity = 0;
        angle = target;
        pose();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(settle);
      }
    }

    function drawPan(side,added=false) {
      const pieces = state[side], n = pieces.length;
      const cols = Math.min(7,Math.max(4,Math.ceil(Math.sqrt(n*1.45))));
      const size = Math.min(216/cols,146/Math.ceil(n/cols),57);
      pans[side].querySelector('.balance-load').innerHTML = pieces.map((piece,i)=>{
        const col = i%cols, row = Math.floor(i/cols);
        const width = Math.min(cols,n-row*cols);
        const kind = typeof piece==='number' ? 'custom' : piece;
        const x = (col-width/2)*size, y = 159-(row+1)*size;
        return `<g role="button" tabindex="0" data-index="${i}" transform="translate(${x} ${y}) scale(${size/64})"
          aria-label="${kind==='custom'?'Edit':'Remove'} ${names[kind]}, ${value(piece)}">
          <title>${names[kind]} · ${value(piece)}</title>
          <rect width="64" height="64" fill="transparent"/>
          <g class="${added && i===n-1 ? 'balance-drop':''}">${art(kind)}
            ${kind==='custom' ? `<text x="32" y="47" font-size="${Math.min(21,70/String(piece).length)}" font-weight="800" text-anchor="middle" fill="white">${piece}</text>` : ''}
          </g>
        </g>`;
      }).join('');
    }
    function render() {
      select(chosen);
      for (const side of sides) drawPan(side);
      balance(false);
    }
    render();
    if (!interactive) return;
    const trash = manipulativeTrash(stage);
    const notify = () => notifyBoardChanged('scale');
    function place(to, piece, from, index) {
      if (to===from || (to && full(to))) return;
      if (from) {
        state[from].splice(index,1);
        drawPan(from);
      }
      if (to) {
        state[to].push(piece);
        drawPan(to,true);
      }
      balance(true);
      notify();
    }
    function edit(side,index) {
      field.setCustomValidity('');
      editing = {side,index};
      field.value = side ? state[side][index] : state.custom;
      editor.hidden = false;
      tray.hidden = true;
      field.focus();
      field.select();
    }
    function closeEditor() {
      field.setCustomValidity('');
      editing = null;
      editor.hidden = true;
      tray.hidden = false;
    }
    tray.querySelector('.balance-edit').onclick = () => edit();
    action('cancel').onclick = closeEditor;
    field.addEventListener('input',()=>field.setCustomValidity(''));
    action('apply').onclick = () => {
      if (!editing) return;
      if (!field.validity.valid) field.setCustomValidity('Enter a weight from 0.01 to 9999.99 with up to two decimal places.');
      if (!field.reportValidity()) return;
      const {side,index} = editing;
      const n = customValue(field.valueAsNumber);
      if (side) {
        state[side][index] = n;
        drawPan(side);
        balance(true);
      } else {
        state.custom = n;
        select('custom');
      }
      closeEditor();
      notify();
    };
    field.onkeydown = e => {
      e.stopPropagation();
      if (e.key==='Enter') action('apply').click();
      if (e.key==='Escape') closeEditor();
    };
    action('totals').onclick = () => { state.totals = !state.totals; balance(true); notify(); };
    action('reset').onclick = () => {
      cancelDrag();
      closeEditor();
      state.left = [];
      state.right = [];
      for (const side of sides) drawPan(side);
      balance(true);
      notify();
    };

    function tap(source) {
      if (editing) return;
      if (source.dataset.kind) return select(source.dataset.kind);
      const side = source.closest('[data-pan]').dataset.pan;
      if (!source.hasAttribute('data-index')) return place(side,pieceFor(chosen));
      const i = Number(source.dataset.index);
      if (typeof state[side][i]==='number') edit(side,i);
      else place(null,null,side,i);
    }
    const selector = '[data-index],[data-kind],.balance-target';
    function cancelDrag() {
      if (!drag) return;
      drag.preview?.remove();
      drag.source.classList.remove('balance-held');
      for (const side of sides) pans[side].classList.remove('balance-over');
      trash.close();
      drag = null;
    }
    stage.addEventListener('pointerdown', e=>{
      const source = e.target.closest(selector);
      if (!source || drag || editing || e.button || !e.isPrimary) return;
      e.preventDefault();
      const from = source.closest('[data-pan]')?.dataset.pan;
      const index = Number(source.dataset.index);
      const piece = from ? state[from][index] : pieceFor(source.dataset.kind);
      drag = {id:e.pointerId,source,from,index,piece,x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    });
    function follow(e) {
      if (drag?.id!==e.pointerId || drag.piece===undefined) return;
      if (!drag.preview) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5) return;
        drag.preview = document.createElement('div');
        drag.preview.className = 'balance-ghost';
        drag.preview.innerHTML = icon(typeof drag.piece==='number'?'custom':drag.piece);
        stage.append(drag.preview);
        if (drag.from) {
          drag.source.classList.add('balance-held');
          trash.show();
        }
      }
      const r = stage.getBoundingClientRect();
      drag.preview.style.left = 100*(e.clientX-r.left)/r.width+'%';
      drag.preview.style.top = 100*(e.clientY-r.top)/r.height+'%';
      trash.move(e);
      drag.to = sides.find(side=>{
        const zone = pans[side].querySelector('.balance-zone').getBoundingClientRect();
        return e.clientX>=zone.left && e.clientX<=zone.right && e.clientY>=zone.top && e.clientY<=zone.bottom;
      });
      for (const side of sides) pans[side].classList.toggle('balance-over',side===drag.to && side!==drag.from && !full(side));
    }
    stage.addEventListener('pointermove',follow);
    stage.addEventListener('pointerup',e=>{
      if (drag?.id!==e.pointerId) return;
      follow(e);
      const {source,from,index,to,piece,preview,x,y} = drag;
      const remove = from && trash.finish(e);
      cancelDrag();
      if (!preview) {
        if (Math.hypot(e.clientX-x,e.clientY-y)<5) tap(source);
      } else if (remove || to) place(remove ? null : to,piece,from,index);
    });
    for (const event of ['pointercancel','lostpointercapture']) stage.addEventListener(event,e=>{
      if (drag?.id===e.pointerId) cancelDrag();
    });
    stage.addEventListener('click',e=>{
      const source = e.target.closest(selector);
      if (source && !e.detail) tap(source);
    });
    scene.addEventListener('keydown',e=>{
      const source = e.target.closest(selector);
      if (!source || editing) return;
      const side = source.closest('[data-pan]').dataset.pan;
      const i = Number(source.dataset.index);
      if (e.key==='Enter'||e.key===' ') tap(source);
      else if (Number.isInteger(i) && ['Delete','Backspace','ArrowLeft','ArrowRight'].includes(e.key)) {
        const to = e.key==='ArrowLeft'?'left':e.key==='ArrowRight'?'right':null;
        place(to,state[side][i],side,i);
        pans[to || side].querySelector('.balance-target').focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    tile._boardGetState = () => ({...state,left:state.left.slice(),right:state.right.slice()});
    tile._boardSetState = data => { cancelDrag(); closeEditor(); state = normalize(data); render(); };
    const cleanup = tile._cleanup;
    tile._cleanup = () => { cancelDrag(); cancelAnimationFrame(frame); cleanup?.(); };
  }
  window.TeacherTilesScale = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();
