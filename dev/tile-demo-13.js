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
  function getSoundSceneState(input,shared=false){
    const s=input||{},duration=Math.round(num(s.duration,15,7200,300));
    return {
      mode:['timer','ambient'].includes(s.mode)?s.mode:'noise',duration,
      seed:Math.floor(num(s.seed,1,2147483647,1)),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),
      elapsed:shared?0:num(s.elapsed,0,duration,0),risk:shared?0:num(s.risk,0,1,0),failed:!shared&&s.failed===true
    };
  }
  const adapters={
    mysteryegg:s=>getSoundSceneState(s,true),
    beehive:s=>getSoundSceneState(s,true),
    allaboard:s=>getSoundSceneState(s,true),
    constructionsite:s=>getSoundSceneState(s,true),
    chickencoop:s=>getSoundSceneState(s,true),
    bouncingballs:s=>getSoundSceneState(s,true),
    volcano:s=>getSoundSceneState(s,true),
    balloon:s=>getSoundSceneState(s,true),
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
    christmastree:s=>({mode:s.mode==='noise'?'noise':'timer',duration:num(s.duration,10,7200,300),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),seed:Math.floor(num(s.seed,1,2147483647,1)),elapsed:0}),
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
    pumpkinpatch:s=>({layoutVersion:3,plants:list(s.plants,24).filter(p=>p&&typeof p==='object').map(p=>({sprite:num(p.sprite,1,4,1),color:['orange','green','yellow'].includes(p.color)?p.color:'orange',x:num(p.x,5,95,50),y:num(p.y,48,94,75),size:num(p.size,7,27,15),growth:num(p.growth,0,1,0)})),progress:0,mode:'ambient',threshold:num(s.threshold,15,85,55)}),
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
    noise:s=>({version:1,threshold:num(s.threshold,10,100,70),sensitivity:num(s.sensitivity,50,200,100),view:token(s.view)}),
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
      if(['rekenrek','solids','magneticletters','phonicsboard','wordfamilies','handwritingmodel','solarsystem'].includes(type)){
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

;
(() => {
  'use strict';
  if(window.TeacherTilesSoundScenes)return;
  const modes={noise:'Noise Meter',timer:'Timer',ambient:'Ambient'};
  const failures={volcano:'Eruption!',balloon:'Pop!',wobblytower:'Tumbled!'};
  const seed=()=>1+Math.floor(Math.random()*2147483646);
  const format=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const clamp=(x,max=1)=>Math.max(0,Math.min(max,x));
  function setup(tile,type,data,preview=false){
    const get=name=>tile.querySelector('.qs-'+name);
    const normalize=window.TeacherTilesTemplateContract.getSoundSceneState;
    let state=normalize(data||{seed:seed()});
    let draw=window.TeacherTilesSoundArt.create(tile,type,state.seed);
    const play=get('play'),reset=get('reset'),clock=get('clock'),levelBar=get('level'),progress=get('progress'),status=get('status');
    const reactive=type==='bouncingballs',hazard=!!failures[type];
    const samples=new Uint8Array(1024);
    let running=false,pending=false,disposed=false,level=0,context,stream,analyser,frame,last,paintTime,token=0,message='',time=state.elapsed;
    const changed=()=> (tile._presentationChanged||window.notifyBoardChanged)?.(type);
    const finished=()=>state.failed||state.elapsed>=state.duration;
    const label=(node,text)=>{if(node.textContent!==text)node.textContent=text};
    function update(dt=0){
      const p=state.elapsed/state.duration,noise=state.mode==='noise',ambient=state.mode==='ambient';
      tile.classList.toggle('qs-running',running);
      tile.classList.toggle('qs-loud',noise&&level>=state.threshold);
      const sample=noise?clamp(level/state.threshold*.65):running?.46+.36*Math.sin(time*1.4):0;
      const danger=noise||state.failed?state.risk:ambient?.4+.34*Math.sin(time*.67):.8*Math.sin(p*Math.PI);
      draw(p,danger,sample,dt,time,state.failed);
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
    if(preview){update();return}
    window.TeacherTilesSettings.ensure(tile);
    const fields=document.createElement('div');
    fields.className='qs-settings';
    fields.innerHTML='<div class="qs-modes">'+Object.entries(modes).map(([k,t])=>'<button type="button" data-mode="'+k+'">'+t+'</button>').join('')+'</div>'+
      '<label>Duration (Minutes)<input type="number" min="0.25" max="120" step="0.25" class="qs-duration"></label>'+
      '<label>Quiet Threshold <output></output><input class="qs-limit" type="range" min="10" max="95"></label>'+
      '<label>Microphone Sensitivity <output></output><input class="qs-gain" type="range" min="50" max="200"></label>';
    tile.querySelector('.tile-settings-panel').append(fields);
    const duration=get('duration'),limit=get('limit'),gain=get('gain');
    function sync(){
      for(const b of fields.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode));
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
      state.elapsed=state.risk=time=0;state.failed=false;state.seed=seed();
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed);
      message='';update();
    }
    function tick(now){
      if(!running)return;
      if(!tile.isConnected||document.hidden){stop();return}
      frame=requestAnimationFrame(tick);
      if(now-last<32)return;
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
        level+=(clamp((db+60)*state.sensitivity/60,100)-level)*(1-Math.exp(-dt*10));
      }
      const quiet=level<state.threshold;
      if(hazard&&analyser){
        state.risk=clamp(state.risk+dt*(quiet?-.35:.25));
        state.failed=state.risk>=1;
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
      if(now-paintTime>=100||reactive||hazard){update(dt);paintTime=now}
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
    fields.onclick=e=>{
      const mode=e.target.dataset.mode;
      if(!mode||mode===state.mode)return;
      stop();state.mode=mode;sync();restart();changed();
    };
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
      stop();state=normalize(value);time=state.elapsed;
      draw=window.TeacherTilesSoundArt.create(tile,type,state.seed);sync();update();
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
