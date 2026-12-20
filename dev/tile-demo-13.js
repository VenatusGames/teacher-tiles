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
  if (window.TeacherTilesSoundBoxes) return;
  const palette = ['#fc628b', '#4697ef', '#36bf93', '#ffbb3e', '#ab81ef'];
  const five = fn => Array.from({length:5}, (_, i) => fn(i));
  const letters = value => Array.from(String(value ?? '').normalize('NFC').replace(/[^\p{L}\p{M}]/gu, '')).slice(0, 3).join('');
  function normalize(data) {
    data ??= {};
    const count = [2,3,4,5].includes(data.count) ? data.count : 3;
    const used = new Set();
    return {
      count,
      slider: data.slider === true,
      progress: Math.min(1000, Math.max(0, Number(data.progress) || 0)),
      multicolor: data.multicolor === true,
      colors: five(i => /^#[a-f0-9]{6}$/i.test(data.colors?.[i]) ? data.colors[i] : palette[i]),
      letters: five(i => letters(data.letters?.[i])),
      slots: five(i => {
        const slot = data.slots?.[i];
        if (i >= count || !Number.isInteger(slot) || slot < 0 || slot >= count || used.has(slot)) return -1;
        used.add(slot);
        return slot;
      })
    };
  }

  function build(tile, data) {
    let state = normalize(data);
    const row = tile.querySelector('.soundboxes-row');
    const board = row.parentElement;
    const tray = tile.querySelector('.soundboxes-chips');
    const arrow = tile.querySelector('.soundboxes-arrow');
    const range = arrow.querySelector('input');
    const countButton = tile.querySelector('[data-sound=count]');
    const mode = tile.querySelector('[data-sound=mode]');
    const inputs = five(i => {
      const box = document.createElement('div');
      box.className = 'soundbox-cell';
      const input = document.createElement('input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.maxLength = 3;
      input.setAttribute('aria-label', 'Sound ' + (i+1) + ', up to three letters');
      box.append(input);
      row.append(box);
      return input;
    });
    const chips = five(i => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'soundbox-chip';
      chip.dataset.chip = i;
      tray.append(chip);
      return chip;
    });
    // Measure at a fixed size so the fitted lettering scales with the box, even in fullscreen.
    const measure = document.createElement('canvas').getContext('2d');
    function fitLetters() {
      const style = getComputedStyle(inputs[0]);
      measure.font = (style.fontWeight || '650') + ' 100px ' + (style.fontFamily || 'Inter, system-ui, sans-serif');
      for (const field of inputs) {
        const metrics = measure.measureText(field.value);
        const width = Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight);
        field.style.setProperty('--letter-fit', Math.min(.67, 84 / Math.max(1,width)));
      }
    }
    function showProgress() {
      // Track the center of the range thumb, which spans 42% of a box.
      const active = Math.floor(.21 + state.progress / 1000 * (state.count - .42));
      arrow.style.setProperty('--knob', state.colors[state.multicolor ? active : 0]);
      inputs.forEach((field,i) => {
        field.parentElement.classList.toggle('is-current', state.slider && state.progress > 0 && i === active);
      });
      range.setAttribute('aria-valuetext', state.progress ? 'Sound ' + (active + 1) + ' of ' + state.count : 'Start');
    }
    function paint() {
      board.style.setProperty('--sounds', state.count);
      tray.hidden = state.slider;
      arrow.hidden = !state.slider;
      range.value = state.progress;
      inputs.forEach((field,i) => {
        const cell = field.parentElement;
        cell.hidden = chips[i].hidden = i >= state.count;
        if (field.value !== state.letters[i]) field.value = state.letters[i];
        const occupied = !state.slider && state.slots.includes(i);
        cell.classList.toggle('with-chip', occupied && !!field.value);
        const color = state.colors[state.multicolor ? i : 0];
        cell.style.setProperty('--sound-color', color);
        const chip = chips[i];
        const slot = state.slots[i];
        const placed = slot !== -1;
        chip.style.setProperty('--sound-color', color);
        chip.style.setProperty('--column', placed ? slot : i);
        chip.classList.toggle('placed', placed);
        chip.classList.toggle('with-letters', placed && !!state.letters[slot]);
        chip.setAttribute('aria-pressed', String(placed));
        chip.setAttribute('aria-label', placed ? 'Return chip from box ' + (slot+1) : 'Place chip ' + (i+1));
      });
      fitLetters();
      countButton.textContent = state.count + ' Boxes';
      mode.textContent = state.slider ? 'Chips' : 'Slider';
      mode.title = state.slider ? 'Switch to Chips' : 'Switch to Slider';
      showProgress();
    }
    paint();
    if (data) {
      // Board previews are built before the clone is attached and has a computed font.
      requestAnimationFrame(() => { if (tile.isConnected) fitLetters(); });
      return;
    }

    const fontObserver = new MutationObserver(fitLetters);
    fontObserver.observe(tile,{attributes:true,attributeFilter:['data-font']});
    document.fonts.addEventListener('loadingdone',fitLetters);
    const cleanup = tile._cleanup;
    tile._cleanup = () => {
      fontObserver.disconnect();
      document.fonts.removeEventListener('loadingdone',fitLetters);
      cleanup?.();
    };
    window.TeacherTilesSettings.ensure(tile);
    const panel = tile.querySelector('.tile-settings-panel');
    const options = document.createElement('div');
    options.className = 'soundboxes-settings';
    options.innerHTML = '<div class="tile-settings-switch-row"><span>Different Chip Colors</span><button type="button" class="tile-settings-switch" role="switch" aria-label="Different chip colors"><i></i></button></div><div class="soundboxes-colors"></div>';
    panel.querySelector('strong').after(options);
    const toggle = options.querySelector('button');
    const colors = five(i => {
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.addEventListener('input', () => {
        state.colors[i] = picker.value;
        paint();
      });
      picker.addEventListener('change', notify);
      options.lastElementChild.append(picker);
      return picker;
    });
    function syncOptions() {
      toggle.setAttribute('aria-checked',String(state.multicolor));
      colors.forEach((picker,i) => {
        picker.hidden = i >= (state.multicolor ? state.count : 1);
        picker.value = state.colors[i];
        picker.title = state.multicolor ? 'Sound '+(i+1)+' Color' : 'Chip Color';
        picker.setAttribute('aria-label',picker.title);
      });
    }
    function notify() { notifyBoardChanged('soundboxes'); }
    function update() { paint(); syncOptions(); notify(); }
    toggle.onclick = () => { state.multicolor = !state.multicolor; update(); };
    countButton.onclick = () => {
      state.count = state.count === 5 ? 2 : state.count+1;
      state.slots.fill(-1);
      state.progress = 0;
      update();
    };
    mode.onclick = () => { state.slider = !state.slider; update(); };
    tile.querySelector('[data-sound=reset]').onclick = () => {
      state.slots.fill(-1);
      state.progress = 0;
      state.letters.fill('');
      update();
    };
    inputs.forEach((field,i) => {
      const commit = () => {
        state.letters[i] = letters(field.value);
        paint();
        notify();
      };
      field.addEventListener('input', e => { if (!e.isComposing) commit(); });
      field.addEventListener('compositionend', commit);
      field.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (i+1 < state.count) inputs[i+1].focus();
        else field.blur();
      });
    });
    range.addEventListener('input', () => { state.progress = range.valueAsNumber; showProgress(); });
    range.addEventListener('change', notify);
    function place(i, target) {
      const other = state.slots.indexOf(target);
      if (target !== -1 && other >= 0) state.slots[other] = state.slots[i];
      state.slots[i] = target;
      paint();
      notify();
    }
    let drag;
    function cancel() {
      if (!drag) return;
      drag.chip.classList.remove('dragging');
      drag.chip.style.removeProperty('left');
      drag.chip.style.removeProperty('top');
      for (const field of inputs) field.parentElement.classList.remove('is-target');
      drag = null;
    }
    chips.forEach((chip,i) => {
      chip.addEventListener('pointerdown', e => {
        if (e.button || !e.isPrimary || drag) return;
        e.preventDefault();
        chip.setPointerCapture(e.pointerId);
        drag = {chip, id:e.pointerId, x:e.clientX, y:e.clientY, moving:false};
      });
      function move(e) {
        if (drag?.id !== e.pointerId) return;
        if (!drag.moving && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4) return;
        drag.moving = true;
        const rect = board.getBoundingClientRect();
        const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
        chip.classList.add('dragging');
        chip.style.left = x*100+'%';
        chip.style.top = y*100+'%';
        drag.target = x>=0 && x<1 && y>=0 && e.clientY<=row.getBoundingClientRect().bottom ? Math.floor(x*state.count) : -1;
        inputs.forEach((field,n) => field.parentElement.classList.toggle('is-target',n===drag.target));
      }
      chip.addEventListener('pointermove',move);
      chip.addEventListener('lostpointercapture',cancel);
      chip.addEventListener('pointercancel',cancel);
      chip.addEventListener('pointerup', e => {
        if (drag?.id !== e.pointerId) return;
        move(e);
        const {moving,target} = drag;
        cancel();
        if (moving) place(i,target);
        else tap();
      });
      function tap() {
        const free = inputs.findIndex((_,n) => n<state.count && !state.slots.includes(n));
        place(i,state.slots[i] !== -1 ? -1 : state.slots.includes(i) ? free : i);
      }
      chip.addEventListener('click',e=>{if (!e.detail) tap();});
    });
    tile._boardGetState = () => structuredClone(state);
    tile._boardSetState = data => { cancel(); state = normalize(data); paint(); syncOptions(); };
    syncOptions();
  }
  window.TeacherTilesSoundBoxes = {setup:tile=>build(tile), render:(tile,data)=>build(tile,data || {})};
})();

;
(() => {
  'use strict';
  const limit=999,values=[1,10,100];
  function art(value){
    const columns=value===100?10:1,rows=value===1?1:10,w=columns*14,h=rows*14,d=6;
    let grid='';for(let x=14;x<w;x+=14)grid+=`M${x} 6v${h}`;
    for(let y=14;y<h;y+=14)grid+=`M0 ${y+6}h${w}`;
    const top=Array.from({length:columns-1},(_,i)=>`M${(i+1)*14} 6l6-6`).join('');
    const side=Array.from({length:rows-1},(_,i)=>`M${w} ${(i+1)*14+6}l6-6`).join('');
    return `<svg viewBox="-1 -1 ${w+d+2} ${h+d+2}" role="img" aria-label="${value===1?'One cube':value===10?'Ten stick':'Hundred block'}"><path d="M0 6 6 0h${w}l-6 6Z" fill="#35c8e8"/><path d="M${w} 6l6-6v${h}l-6 6Z" fill="#0787b0"/><path d="M0 6h${w}v${h}H0Z" fill="#10afd6"/><path d="${grid}" stroke="#078eb9" stroke-width=".8"/><path d="${top}${side}" stroke="#128faf" stroke-width=".65"/><path d="M.7 7h${w-1}M.7 7v${h-1}" fill="none" stroke="#8aeeff" stroke-opacity=".7"/><path d="M0 6 6 0h${w}v${h}l-6 6H0Z" fill="none" stroke="#067fa5" stroke-width=".65"/></svg>`;
  }
  const dimensions=(value,scale=1)=>({w:(value===100?148:22)*scale,h:(value===1?22:148)*scale});
  function normalize(raw){return {pieces:(Array.isArray(raw?.pieces)?raw.pieces:[]).slice(0,120).filter(p=>p&&values.includes(Number(p.value))).map((p,i)=>({id:i+1,value:Number(p.value),scale:p.scale===.7?.7:1,x:Math.max(0,Math.min(640-dimensions(Number(p.value),p.scale===.7?.7:1).w,Number(p.x)||0)),y:Math.max(0,Math.min(340-dimensions(Number(p.value),p.scale===.7?.7:1).h,Number(p.y)||0))}))}}
  function render(m,state){
    const area=m.querySelector('.tens-workspace');area.replaceChildren();
    const pieces=normalize(state).pieces;
    for(const p of pieces){const el=document.createElement('button'),size=dimensions(p.value,p.scale);el.type='button';el.className='tens-piece';el.dataset.piece=p.id;el.style.cssText=`left:${p.x}px;top:${p.y}px;width:${size.w}px;height:${size.h}px`;el.setAttribute('aria-label',`${p.value} block. Drag to move; arrow keys to adjust; Delete to remove.`);el.innerHTML=art(p.value);area.append(el)}
    m.querySelector('.tens-total').textContent=pieces.reduce((n,p)=>n+p.value,0).toLocaleString();
    m.querySelector('.tens-empty').hidden=pieces.length>0;
  }
  function setupBlock(m){
    let value=values.includes(Number(m.dataset.blockValue))?Number(m.dataset.blockValue):1;
    m.dataset.blockValue=value;m.querySelector('.tens-block-art').innerHTML=art(value);
    m._boardGetState=()=>({value});m._boardSetState=s=>{if(values.includes(Number(s?.value))){value=Number(s.value);m.dataset.blockValue=s.value;m.querySelector('.tens-block-art').innerHTML=art(Number(s.value))}};
  }
  function setup(m){
    let pieces=[],nextId=0,selected=0,drag=null;
    const stage=m.querySelector('.tens-stage'),area=m.querySelector('.tens-workspace'),form=m.querySelector('.tens-number-form'),input=form.elements.number;
    const trash=manipulativeTrash(stage);
    const notify=()=>notifyBoardChanged('tens-sticks');
    stage.addEventListener('pointerdown',e=>e.stopPropagation());
    stage.addEventListener('dblclick',e=>e.stopPropagation());
    function fit(){const scale=Math.min(stage.clientWidth/640,stage.clientHeight/340);area.style.transform=`translate(-50%,-50%) scale(${scale})`;}
    const point=e=>{const r=area.getBoundingClientRect();return {x:(e.clientX-r.left)*640/r.width,y:(e.clientY-r.top)*340/r.height}};
    const clampPiece=p=>{const size=dimensions(p.value,p.scale);p.x=Math.max(0,Math.min(640-size.w,p.x));p.y=Math.max(0,Math.min(340-size.h,p.y))};
    function refresh(){render(m,{pieces});m.querySelector('.tens-remove').disabled=!pieces.some(p=>p.id===selected);area.querySelectorAll('.tens-piece').forEach((el,i)=>{el.dataset.piece=pieces[i].id;el.classList.toggle('is-selected',pieces[i].id===selected)});fit()}
    function add(value){if(pieces.length>=120)return;const p={id:++nextId,value,x:18+(pieces.length%4)*156,y:18+(Math.floor(pieces.length/4)%2)*162};clampPiece(p);pieces.push(p);selected=p.id;refresh();notify()}
    m.querySelectorAll('[data-tens-add]').forEach(button=>{button.innerHTML=art(Number(button.dataset.tensAdd))+`<span>${button.dataset.tensAdd}</span>`;button.addEventListener('click',()=>add(Number(button.dataset.tensAdd)))});
    form.addEventListener('submit',e=>{
      e.preventDefault();if(!form.reportValidity())return;const number=Number(input.value);if(!Number.isInteger(number)||number<0||number>limit)return;
      pieces=[];selected=0;let remainder=number;const scale=number>=300?.7:1,cols=3;
      // Hundreds occupy two tidy rows; rods and units have their own lanes.
      for(const value of [100,10,1]){const count=Math.floor(remainder/value);remainder%=value;for(let i=0;i<count;i++){
        const x=value===100?12+(i%cols)*(scale===1?156:112):value===10?350+i*29:358+(i%5)*32;
        const y=value===100?10+Math.floor(i/cols)*112:value===10?12:205+Math.floor(i/5)*32;
        pieces.push({id:++nextId,value,scale,x,y});
      }}
      refresh();notify();input.blur();
    });
    const remove=()=>{if(!selected)return;pieces=pieces.filter(p=>p.id!==selected);selected=0;refresh();notify()};
    m.querySelector('.tens-remove').addEventListener('click',remove);
    m.querySelector('.tens-clear').addEventListener('click',()=>{pieces=[];selected=0;refresh();notify()});
    area.addEventListener('pointerdown',e=>{
      const el=e.target.closest('.tens-piece');if(!el||e.button!==0)return;e.preventDefault();e.stopPropagation();
      const p=pieces.find(p=>p.id===Number(el.dataset.piece));selected=p.id;m.querySelector('.tens-remove').disabled=false;area.querySelectorAll('.tens-piece').forEach(n=>n.classList.toggle('is-selected',n===el));
      trash.show();const at=point(e);drag={p,el,dx:at.x-p.x,dy:at.y-p.y,moved:false};area.setPointerCapture(e.pointerId);el.focus({preventScroll:true});
    });
    area.addEventListener('pointermove',e=>{if(!drag)return;trash.move(e);e.stopPropagation();const at=point(e);drag.p.x=at.x-drag.dx;drag.p.y=at.y-drag.dy;drag.moved=true;drag.el.style.left=drag.p.x+'px';drag.el.style.top=drag.p.y+'px'});
    function stop(e){if(!drag)return;const current=drag;drag=null;try{area.releasePointerCapture(e.pointerId)}catch{}
      const r=stage.getBoundingClientRect(),outside=e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
      if(trash.finish(e)&&current.moved){selected=current.p.id;remove();return;}
      if(e.type!=='pointercancel'&&current.moved&&outside){
        const pos=screenToBoard(e.clientX,e.clientY),tile=createModule('tensblock',pos.x,pos.y,{record:false,boardState:{dataset:{blockValue:String(current.p.value)}}});
        if(tile){pieces=pieces.filter(p=>p.id!==current.p.id);recordHistory({type:'add',elements:[tile]});}
      }else clampPiece(current.p);
      refresh();notify();
    }
    area.addEventListener('pointerup',stop);area.addEventListener('pointercancel',stop);
    area.addEventListener('keydown',e=>{const el=e.target.closest('.tens-piece'),p=pieces.find(p=>p.id===Number(el?.dataset.piece));if(!p)return;selected=p.id;
      if(['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopPropagation();remove();return}
      const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();p.x+=delta[0];p.y+=delta[1];clampPiece(p);el.style.left=p.x+'px';el.style.top=p.y+'px';notify();
    });
    m.querySelectorAll('.tile-bg,.tile-font,.tile-text').forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('tile-bg'))cycleData(m,'bg',['white','cream','blue','pink','green','lavender','charcoal']);else if(b.classList.contains('tile-font'))cycleData(m,'font',FONT_OPTIONS);else cycleData(m,'text',['dark','soft','blue','rose','white','cream'])}));
    const ro=new ResizeObserver(fit);ro.observe(stage);
    m._boardGetState=()=>({pieces:pieces.map(p=>({...p}))});m._boardSetState=s=>{pieces=normalize(s).pieces;pieces.forEach(clampPiece);nextId=pieces.length;refresh()};
    const cleanup=m._cleanup;m._cleanup=()=>{ro.disconnect();drag=null;cleanup?.()};refresh();
  }
  window.TeacherTilesTensSticks={setup,setupBlock,render,art};
})();

;
(() => {
  'use strict';
  const palette=window.TeacherTilesTimerColors;
  const aliases={violet:'purple',sunset:'amber',ocean:'teal',lime:'green',gold:'amber'};
  const normalizeColor=key=>Object.hasOwn(palette,key)?key:(aliases[key]||'purple');
  const colors=Object.fromEntries(Object.entries(palette).map(([key,hex])=>[key,{label:key[0].toUpperCase()+key.slice(1),wax:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),liquid:key==='midnight'?'#a2afc4':'#211e38'}]));
  const neonPalette=window.TeacherTilesNeonColors;
  const neonLabels=window.TeacherTilesNeonColorLabels;
  const neonColors=Object.fromEntries(Object.entries(neonPalette).map(([key,hex])=>[key,{label:neonLabels[key],wax:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),liquid:'#161027'}]));
  function createRenderer(canvas,neon=false){
    const ctx=canvas.getContext('2d'),buffer=document.createElement('canvas');buffer.width=152;buffer.height=280;
    const wax=buffer.getContext('2d'),pixels=wax.createImageData(152,280);
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=360*dpr;canvas.height=540*dpr;ctx.scale(dpr,dpr);
    const vessel=new Path2D('M139 68Q135 116 117 198L81 387Q76 413 97 427Q180 449 263 427Q284 413 279 387L243 198Q225 116 221 68Z');
    function gradient(x,y,x2,y2,stops){const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([at,color])=>g.addColorStop(at,color));return g}
    function draw(time=0,key='purple'){
      const options=neon?neonColors:colors,color=options[key]||options.purple;
      ctx.clearRect(0,0,360,540);
      const shadow=ctx.createRadialGradient(180,498,5,180,498,122);shadow.addColorStop(0,'#28334828');shadow.addColorStop(1,'#28334800');ctx.fillStyle=shadow;ctx.save();ctx.translate(0,379);ctx.scale(1,.24);ctx.fillRect(50,0,260,540);ctx.restore();
      if(neon){ctx.save();ctx.shadowColor=`rgba(${color.wax.join(',')},.45)`;ctx.shadowBlur=24;ctx.fillStyle='#171327';ctx.fill(vessel);ctx.restore();}
      ctx.save();ctx.clip(vessel);
      ctx.fillStyle=gradient(80,80,280,440,[[0,color.liquid],[.5,'#121428'],[1,color.liquid]]);ctx.fillRect(70,60,220,390);
      const glow=ctx.createRadialGradient(180,420,5,180,340,220);glow.addColorStop(0,`rgba(${color.wax.join(',')},.65)`);glow.addColorStop(.45,`rgba(${color.wax.join(',')},.12)`);glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(70,60,220,390);
      const blobs=Array.from({length:7},(_,i)=>{
        const phase=time*(.115+i*.007)+i*1.73;
        return {x:76+Math.sin(phase*.78+i*.7)*(19+i%3*7),y:144+Math.cos(phase)*(89+i%2*15),rx:16+i%3*4+Math.sin(phase*1.4)*3,ry:24+i%3*5+Math.cos(phase*.9)*6};
      });
      blobs.push({x:76+Math.sin(time*.15)*13,y:293,rx:82,ry:24},{x:76,y:-12,rx:28,ry:11});
      // A shared density field lets rising wax merge, stretch, and separate.
      const data=pixels.data;
      for(let y=0;y<280;y++)for(let x=0;x<152;x++){
        let field=0,nx=0,ny=0;
        for(const b of blobs){const dx=(x-b.x)/b.rx,dy=(y-b.y)/b.ry,d=dx*dx+dy*dy+.08,inv=1/d;field+=inv;nx+=dx*inv*inv/b.rx;ny+=dy*inv*inv/b.ry;}
        const alpha=Math.max(0,Math.min(1,(field-1.65)*7)),offset=(y*152+x)*4;
        if(alpha===0){data[offset+3]=0;continue;}
        const length=Math.hypot(nx,ny)||1,edge=Math.min(1,Math.max(0,(2.9-field)/1.3));
        const light=(neon?1.02:.78)+(-nx/length*.12-ny/length*.16)*edge+(y/280)*.14;
        const highlight=Math.max(0,(-nx-ny*.6)/length)*edge*36;
        data[offset]=Math.min(255,color.wax[0]*light+highlight);data[offset+1]=Math.min(255,color.wax[1]*light+highlight);data[offset+2]=Math.min(255,color.wax[2]*light+highlight);data[offset+3]=alpha*255;
      }
      wax.putImageData(pixels,0,0);ctx.imageSmoothingEnabled=true;
      if(neon){ctx.save();ctx.globalAlpha=.7;ctx.filter='blur(11px)';ctx.drawImage(buffer,78,72,204,365);ctx.restore();}
      ctx.drawImage(buffer,78,72,204,365);
      const glass=gradient(78,0,282,0,[[0,'#ffffff55'],[.05,'#ffffff12'],[.21,'#ffffff03'],[.67,'#ffffff00'],[.92,'#00000039'],[1,'#ffffff65']]);ctx.fillStyle=glass;ctx.fillRect(70,60,220,390);
      ctx.strokeStyle='#ffffff38';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(141,92);ctx.bezierCurveTo(132,169,105,283,98,354);ctx.stroke();ctx.strokeStyle='#ffffff18';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(150,95);ctx.bezierCurveTo(139,169,113,287,108,343);ctx.stroke();
      ctx.restore();ctx.strokeStyle='#a2bbd55c';ctx.lineWidth=1.3;ctx.stroke(vessel);
      const metal=gradient(87,0,275,0,[[0,'#555e6c'],[.13,'#aeb9c7'],[.31,'#eef3f8'],[.48,'#a7b2c1'],[.69,'#6e798b'],[.85,'#c7d0dc'],[1,'#596576']]);
      ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(134,68);ctx.lineTo(144,34);ctx.quadraticCurveTo(180,23,216,34);ctx.lineTo(226,68);ctx.quadraticCurveTo(180,78,134,68);ctx.fill();
      ctx.strokeStyle='#eef5ff88';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(136,67);ctx.quadraticCurveTo(180,76,224,67);ctx.stroke();
      ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(91,421);ctx.quadraticCurveTo(180,444,269,421);ctx.lineTo(233,468);ctx.lineTo(263,502);ctx.quadraticCurveTo(180,522,97,502);ctx.lineTo(127,468);ctx.closePath();ctx.fill();
      ctx.fillStyle=gradient(0,434,0,509,[[0,'#00000000'],[.5,'#17203644'],[1,'#ffffff00']]);ctx.fill();ctx.strokeStyle='#eef5ff55';ctx.beginPath();ctx.moveTo(98,501);ctx.quadraticCurveTo(180,518,262,501);ctx.stroke();
    }
    return {draw};
  }
  function render(m,state={}){const key=normalizeColor(state.color);m.dataset.lavaColor=key;createRenderer(m.querySelector('canvas'),m.dataset.tileSkin==='lavalamp-neon').draw(12,key);}
  function setup(m){
    const neon=m.dataset.tileSkin==='lavalamp-neon',activePalette=neon?neonPalette:palette,activeColors=neon?neonColors:colors;
    const renderer=createRenderer(m.querySelector('canvas'),neon),toggle=m.querySelector('.lava-colors-toggle'),drawer=m.querySelector('.lava-color-drawer');
    let color='purple',raf=0,visible=true,disposed=false,elapsed=12,last=0,painted=0;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function choose(key){color=normalizeColor(key);m.dataset.lavaColor=color;toggle.querySelector('.timer-color-swatch').style.background=activePalette[color];drawer.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));renderer.draw(elapsed,color)}
    let drawerFrame=0;
    drawer.className='timer-shape-shelf lava-color-drawer';drawer.setAttribute('popover','manual');
    function close(){cancelAnimationFrame(drawerFrame);if(drawer.matches(':popover-open'))drawer.hidePopover();drawer.hidden=true;toggle.setAttribute('aria-expanded','false')}
    function position(){if(!m.isConnected){close();return}const rect=toggle.getBoundingClientRect();drawer.style.left=Math.max(8,Math.min(rect.left+rect.width/2-drawer.offsetWidth/2,innerWidth-drawer.offsetWidth-8))+'px';drawer.style.top=Math.max(8,rect.top-drawer.offsetHeight-8)+'px';drawerFrame=requestAnimationFrame(position)}
    for(const [key,option] of Object.entries(activeColors)){
      const b=document.createElement('button');b.type='button';b.dataset.color=key;b.title=option.label;b.setAttribute('aria-label',option.label);b.innerHTML='<i></i><span></span>';b.querySelector('i').className='timer-shelf-swatch';b.querySelector('i').style.background=activePalette[key];b.querySelector('span').textContent=option.label;
      b.addEventListener('click',()=>{choose(key);close();notifyBoardChanged('lava-color')});drawer.append(b);
    }
    toggle.addEventListener('click',()=>{if(!drawer.hidden){close();return}drawer.hidden=false;drawer.showPopover();toggle.setAttribute('aria-expanded','true');position()});
    const outside=e=>{if(!drawer.contains(e.target)&&!toggle.contains(e.target))close()};const escape=e=>{if(e.key==='Escape'&&!drawer.hidden){e.stopPropagation();close();toggle.focus({preventScroll:true})}};
    document.addEventListener('pointerdown',outside);m.addEventListener('keydown',escape);drawer.addEventListener('pointerdown',e=>e.stopPropagation());
    function frame(now){raf=0;if(disposed||!visible||document.hidden||reduced.matches)return;if(now-painted>=32){elapsed+=last?Math.min((now-last)/1000,.1):0;last=now;painted=now;renderer.draw(elapsed,color)}raf=requestAnimationFrame(frame)}
    function resume(){cancelAnimationFrame(raf);raf=0;last=0;if(!disposed&&visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);else renderer.draw(elapsed,color)}
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume()});observer.observe(m);
    document.addEventListener('visibilitychange',resume);reduced.addEventListener('change',resume);
    m._boardGetState=()=>({color});m._boardSetState=s=>choose(s?.color);
    const cleanup=m._cleanup;m._cleanup=()=>{close();disposed=true;cancelAnimationFrame(raf);observer.disconnect();document.removeEventListener('visibilitychange',resume);document.removeEventListener('pointerdown',outside);reduced.removeEventListener('change',resume);cleanup?.()};
    const deactivate=m._deactivate;m._deactivate=()=>{close();deactivate?.()};
    choose(m.dataset.lavaColor||'purple');resume();
  }
  window.TeacherTilesLavaLamp={setup,render};
})();

;
(() => {
  'use strict';
  if(window.TeacherTilesAdvent)return;
  const themes={cranberry:['#7b2134','#ae384c','#e5ba77'],evergreen:['#174f44','#2e7964','#e1c58c'],midnight:['#233858','#3e5980','#d7c38d'],frost:['#5b839b','#a3c5d6','#f5ead5'],sugarplum:['#634674','#96729d','#f2d1b0']};
  const icons=['🎁','⭐','❄️','🎄','🍪','🎨','📚','🎉'];
  const imagePattern=/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const safeText=(v,n)=>String(v??'').slice(0,n);
  function dayCount(value){return Number.isFinite(Number(value))?Math.max(1,Math.min(24,Math.round(Number(value)))):24;}
  function normalize(raw={}) {
    if(!raw||typeof raw!=='object')raw={};
    return {version:1,title:safeText(raw.title||'Advent Calendar',60),days:dayCount(raw.days),theme:Object.hasOwn(themes,raw.theme)?raw.theme:'cranberry',style:['panels','ribbons','stars'].includes(raw.style)?raw.style:'panels',font:['classic','elegant','playful'].includes(raw.font)?raw.font:'elegant',seed:Math.max(0,Math.min(99999,Math.floor(Number(raw.seed)||0))),cards:Array.from({length:24},(_,i)=>{
      const c=raw.cards?.[i]||{},image=String(c.image||'');
      return {title:safeText(c.title,80),text:safeText(c.text,500),image:image.length<=18000&&imagePattern.test(image)?image:'',emoji:icons.includes(c.emoji)?c.emoji:'🎁',color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'',layout:['portrait','postcard','spotlight'].includes(c.layout)?c.layout:'portrait',fit:c.fit==='cover'?'cover':'contain',opened:c.opened===true};
    })};
  }
  function random(seed){let n=seed+31;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  function layout(count) {
    const rects=[{x:0,y:0,w:12,h:12}],rng=random(7);
    while(rects.length<count){
      rects.sort((a,b)=>b.w*b.h-a.w*a.h);
      const index=rects.findIndex(r=>r.w>=4||r.h>=4),r=rects.splice(index,1)[0];
      const vertical=r.w>=4&&(r.h<4||r.w>r.h||r.w===r.h&&rng()>.45);
      const length=vertical?r.w:r.h,cut=Math.max(2,Math.min(length-2,Math.round(length/4)*2+(length>=8&&rng()>.55?2:0)));
      rects.push(vertical?{...r,w:cut}:{...r,h:cut},vertical?{...r,x:r.x+cut,w:r.w-cut}:{...r,y:r.y+cut,h:r.h-cut});
    }
    return rects.sort((a,b)=>a.y-b.y||a.x-b.x);
  }
  function order(state){const ids=Array.from({length:state.days},(_,i)=>i);if(state.seed){const rng=random(state.seed);for(let i=ids.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}}return ids;}
  function make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
  function button(text,cls){const el=make('button',cls,text);el.type='button';return el;}
  function paint(m,state,select) {
    const [dark,main,gold]=themes[state.theme];m.style.setProperty('--advent-dark',dark);m.style.setProperty('--advent-main',main);m.style.setProperty('--advent-gold',gold);m.dataset.adventStyle=state.style;m.dataset.adventFont=state.font;
    m.querySelector('.advent-heading').textContent=state.title;
    const grid=m.querySelector('.advent-grid');grid.replaceChildren();const positions=layout(state.days),numbers=order(state);
    positions.forEach((r,i)=>{
      const index=numbers[i],card=state.cards[index],door=button('','advent-door');door.dataset.day=index;door.style.gridArea=`${r.y+1} / ${r.x+1} / span ${r.h} / span ${r.w}`;
      door.setAttribute('aria-label',`December ${index+1}${card.opened?', Opened':''}`);door.classList.toggle('is-opened',card.opened);if(card.color)door.style.setProperty('--door-color',card.color);
      const inside=make('span','advent-door-inside',card.opened?'✓':'✦'),front=make('span','advent-door-front');front.append(make('span','advent-day',index+1),make('i','advent-handle'));door.append(inside,front);
      if(select)door.onclick=()=>select(index,door);else door.tabIndex=-1;
      grid.append(door);
    });
  }
  function prizeCard(host,card,day) {
    host.replaceChildren();host.dataset.layout=card.layout;host.style.setProperty('--prize-color',card.color||'#ac384d');
    const art=make('div','advent-prize-art');
    if(card.image){const img=make('img');img.src=card.image;img.alt=card.title||`Day ${day}`;img.style.objectFit=card.fit;art.append(img);}else art.append(make('span','advent-prize-emoji',card.emoji));
    const copy=make('div','advent-prize-copy');copy.append(make('small','',`DECEMBER ${day}`),make('h3','',card.title||'A Little Surprise'));if(card.text)copy.append(make('p','',card.text));host.append(art,copy);
  }
  async function shrinkImage(file) {
    if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPG, or WebP image');
    if(file.size>10*1024*1024)throw Error('Choose an image under 10 MB');
    const bitmap=await createImageBitmap(file);
    try{for(const size of [480,360,240,160]){const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);for(const quality of [.85,.65,.45]){const data=canvas.toDataURL('image/webp',quality);if(data.length<=18000)return data;}}throw Error('This image is too detailed; try cropping it first');}finally{bitmap.close();}
  }
  function setup(m) {
    let state=normalize(),timeout=0,disposed=false,revision=0,selected=0,draft=null,opener=null,openIndex=null,resetPending=false;
    const reveal=m.querySelector('.advent-reveal'),result=m.querySelector('.advent-prize'),close=m.querySelector('.advent-reveal-close'),editor=m.querySelector('.advent-editor'),form=editor.querySelector('form'),error=editor.querySelector('.advent-error');
    const field=name=>form.elements.namedItem(name);
    function changed(){(m._presentationChanged||notifyBoardChanged)('advent-calendar');}
    function closeReveal(){clearTimeout(timeout);timeout=0;reveal.hidden=true;openIndex=null;m.classList.remove('advent-revealing');m.querySelector('.is-opening')?.classList.remove('is-opening');}
    function render(){paint(m,state,openDay);}
    function openDay(index,door){
      if(timeout||!hasBoardTileAccess(m.dataset.type))return;
      const card=state.cards[index];if(!card.title&&!card.text&&!card.image){if(!window.ClassConnectPolicy?.student)edit(index);return;}
      closeReveal();opener=door;openIndex=index;
      const already=card.opened;
      if(!already)door.classList.add('is-opening');
      // Start the prize at the selected drawer, then smoothly expand into the cabinet.
      const drawerRect=door.getBoundingClientRect(),cabinet=m.querySelector('.advent-cabinet').getBoundingClientRect();
      reveal.style.setProperty('--prize-x',`${(drawerRect.left+drawerRect.width/2-cabinet.left-cabinet.width/2)/cabinet.width*100}%`);
      reveal.style.setProperty('--prize-y',`${(drawerRect.top+drawerRect.height/2-cabinet.top-cabinet.height/2)/cabinet.height*100}%`);
      reveal.style.setProperty('--prize-scale',Math.max(.15,Math.min(.5,drawerRect.width/cabinet.width)));

      timeout=setTimeout(()=>{timeout=0;if(disposed||!m.isConnected)return;card.opened=true;door.classList.add('is-opened');door.classList.remove('is-opening');door.setAttribute('aria-label',`December ${index+1}, Opened`);door.querySelector('.advent-door-inside').textContent='✓';prizeCard(result,card,index+1);reveal.hidden=false;m.classList.add('advent-revealing');close.focus({preventScroll:true});if(!already){launchConfetti(m);playUiSfx('tile-effect',1,m);playUiSfx('confetti-celebration',1,m);changed();}},matchMedia('(prefers-reduced-motion: reduce)').matches||already?0:320);
    }
    close.onclick=()=>{closeReveal();opener?.focus({preventScroll:true});};
    function resetDrawers(index){
      if(window.ClassConnectPolicy?.student)return;
      closeReveal();
      if(Number.isInteger(index))state.cards[index].opened=false;
      else state.cards.forEach(card=>card.opened=false);
      render();changed();
      if(Number.isInteger(index))m.querySelector(`.advent-cabinet [data-day="${index}"]`)?.focus({preventScroll:true});
    }
    m.querySelector('.advent-reset-all').onclick=()=>resetDrawers();
    m.querySelector('.advent-reset-day').onclick=()=>resetDrawers(openIndex);

    m.addEventListener('keydown',event=>{if(event.key==='Escape'&&!reveal.hidden){event.stopPropagation();close.click();}});
    function stash(){if(!draft)return;const c=draft.cards[selected];c.title=field('prizeTitle').value;c.text=field('prizeText').value;c.layout=field('prizeLayout').value;c.fit=field('imageFit').value;}
    function designPreview(){draft.title=field('calendarTitle').value;draft.theme=field('calendarTheme').value;draft.style=field('drawerStyle').value;draft.font=field('titleFont').value;paint(editor.querySelector('.advent-design-preview'),draft);}
    function previewDraft(){stash();designPreview();prizeCard(editor.querySelector('.advent-card-preview'),draft.cards[selected],selected+1);}
    function choose(index,save=true){if(save)stash();selected=index;const c=draft.cards[index];field('prizeTitle').value=c.title;field('prizeText').value=c.text;field('prizeColor').value=c.color||themes[draft.theme][1];field('prizeLayout').value=c.layout;field('imageFit').value=c.fit;editor.querySelector('.advent-edit-day').textContent=`December ${index+1}`;editor.querySelectorAll('[data-edit-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.editDay)===index)));editor.querySelectorAll('[data-emoji]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emoji===c.emoji)));field('prizeImage').value='';error.textContent='';prizeCard(editor.querySelector('.advent-card-preview'),c,index+1);designPreview();}
    function dayButtons(save=true){const list=editor.querySelector('.advent-edit-days');list.replaceChildren();for(let i=0;i<draft.days;i++){const b=button(i+1);b.dataset.editDay=i;b.onclick=()=>choose(i);list.append(b);}choose(Math.min(selected,draft.days-1),save);}
    function closeEditor(){revision++;if(editor.open)editor.close();draft=null;resetPending=false;editor.querySelector('.advent-reset').textContent='Reset All Drawers';}
    function edit(index=0){if(window.ClassConnectPolicy?.student)return;closeReveal();draft=normalize(state);selected=index;field('calendarTitle').value=draft.title;field('calendarDays').value=draft.days;field('calendarTheme').value=draft.theme;field('drawerStyle').value=draft.style;field('titleFont').value=draft.font;form.querySelector('[type="submit"]').disabled=false;editor.showModal();dayButtons(false);}
    const emojis=editor.querySelector('.advent-emoji-options');for(const icon of icons){const b=button(icon);b.dataset.emoji=icon;b.setAttribute('aria-label',`Use ${icon}`);b.onclick=()=>{draft.cards[selected].emoji=icon;editor.querySelectorAll('[data-emoji]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));previewDraft();};emojis.append(b);}
    m.querySelector('.advent-edit').onclick=()=>edit();
    editor.querySelectorAll('[data-advent-close]').forEach(b=>b.onclick=closeEditor);
    editor.addEventListener('cancel',e=>{e.preventDefault();closeEditor();});
    editor.addEventListener('click',e=>{if(e.target===editor){const r=editor.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeEditor();}});
    editor.addEventListener('pointerdown',e=>e.stopPropagation());editor.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    form.addEventListener('input',e=>{if(!draft||e.target.type==='file')return;if(e.target.name==='calendarDays'){draft.days=Math.max(1,Math.min(24,Number(field('calendarDays').value)||1));dayButtons();}if(e.target.name==='calendarTheme'){draft.theme=field('calendarTheme').value;if(!draft.cards[selected].color)field('prizeColor').value=themes[draft.theme][1];}if(e.target.name==='prizeColor')draft.cards[selected].color=field('prizeColor').value;previewDraft();});
    field('prizeImage').addEventListener('change',async()=>{const file=field('prizeImage').files[0];if(!file)return;const token=++revision,index=selected;error.textContent='Preparing image…';form.querySelector('[type="submit"]').disabled=true;try{const image=await shrinkImage(file);if(token!==revision||!draft)return;draft.cards[index].image=image;if(selected===index)previewDraft();error.textContent='';}catch(e){if(token===revision)error.textContent=e.message;}finally{if(token===revision)form.querySelector('[type="submit"]').disabled=false;}});
    editor.querySelector('.advent-remove-image').onclick=()=>{revision++;draft.cards[selected].image='';field('prizeImage').value='';form.querySelector('[type="submit"]').disabled=false;previewDraft();};
    editor.querySelector('.advent-apply-style').onclick=()=>{stash();const source=draft.cards[selected];for(const card of draft.cards){card.color=source.color;card.layout=source.layout;card.fit=source.fit;}designPreview();error.textContent='Card style applied to all drawers';};
    editor.querySelector('.advent-mix').onclick=()=>{draft.seed=1+Math.floor(Math.random()*99998);designPreview();error.textContent='Drawer numbers will be mixed when saved';};
    editor.querySelector('.advent-order').onclick=()=>{draft.seed=0;designPreview();error.textContent='Drawer numbers will be in order when saved';};
    editor.querySelector('.advent-reset').onclick=event=>{if(!resetPending){resetPending=true;event.currentTarget.textContent='Confirm Reset';return;}draft.cards.forEach(c=>c.opened=false);resetPending=false;event.currentTarget.textContent='Reset All Drawers';error.textContent='All drawers will be closed when saved';};
    form.addEventListener('submit',event=>{event.preventDefault();stash();draft.title=field('calendarTitle').value;draft.days=Number(field('calendarDays').value);draft.theme=field('calendarTheme').value;draft.style=field('drawerStyle').value;draft.font=field('titleFont').value;state=normalize(draft);closeEditor();render();settingsDays.value=state.days;changed();});
    TeacherTilesSettings.ensure(m);const settings=m.querySelector('.tile-settings-panel'),row=make('label','advent-days-setting');row.append(make('span','','Days in Calendar'));const settingsDays=make('input');settingsDays.type='number';settingsDays.min='1';settingsDays.max='24';settingsDays.value='24';settingsDays.setAttribute('aria-label','Days in Calendar');row.append(settingsDays);settings.append(row);settingsDays.onchange=()=>{state.days=dayCount(settingsDays.value);settingsDays.value=state.days;closeReveal();render();changed();};const editButton=button('Edit Calendar','advent-settings-edit');editButton.onclick=()=>edit();settings.append(editButton);
    m.querySelector('.advent-heading').addEventListener('input',e=>{state.title=safeText(e.currentTarget.textContent,60);});
    m._boardGetState=()=>normalize(state);
    m._boardSetState=value=>{closeReveal();closeEditor();state=normalize(value);settingsDays.value=state.days;render();};
    const deactivate=m._deactivate,cleanup=m._cleanup;m._deactivate=()=>{closeReveal();closeEditor();deactivate?.();};m._cleanup=()=>{disposed=true;closeReveal();closeEditor();cleanup?.();};
    if(window.ClassConnectPolicy?.student)m.querySelectorAll('.advent-edit,.advent-reset-all,.advent-reset-day').forEach(button=>button.hidden=true);
    render();
  }
  function preview(m,state){paint(m,normalize(state));}
  window.TeacherTilesAdvent=Object.freeze({setup,preview,normalize,layout});
})();

;
(() => {
  'use strict';
  const snowmen = Object.freeze({
    classic:{name:'Classic',accent:'#d84b56'}, cheerful:{name:'Cheerful',accent:'#4c9b79'},
    sleepy:{name:'Sleepy',accent:'#8293d4'}, wink:{name:'Wink',accent:'#d576a2'},
    surprised:{name:'Surprised',accent:'#52a7bc'}, rosy:{name:'Rosy',accent:'#dc9a3e'}
  });
  const cookies = Object.freeze({
    gingerbread:{name:'Gingerbread',accent:'#b8793d'}, tree:{name:'Christmas Tree',accent:'#479774'},
    star:{name:'Santa Suit',accent:'#e7b746'}, snowflake:{name:'Snowflake',accent:'#79b5cf'},
    stocking:{name:'Christmas Elf',accent:'#cc5263'}, bell:{name:'Christmas Lights',accent:'#dfa549'}
  });
  const circle = 'M50 3a47 47 0 1 1-.001 0Z';
  const paths = Object.freeze(Object.fromEntries(Object.keys(cookies).map(key=>[key,circle])));
  function coal(x,y,r=2) {return `<circle cx="${x}" cy="${y}" r="${r}" fill="#354458"/>`;}
  function snowman(key,id) {
    const v=snowmen[key]||snowmen.classic;
    let eyes=coal(34,44,3)+coal(66,44,3);
    if(key==='sleepy')eyes='<path d="M29 45q5-6 10 0m22 0q5-6 10 0" fill="none" stroke="#354458" stroke-width="2.5" stroke-linecap="round"/>';
    if(key==='wink')eyes=coal(34,44,3)+'<path d="M61 45q5-6 10 0" fill="none" stroke="#354458" stroke-width="2.5" stroke-linecap="round"/>';
    const mouth=key==='surprised'?'<ellipse cx="50" cy="73" rx="5" ry="7" fill="#354458"/>':[[33,66],[40,72],[50,74],[60,72],[67,66]].map(([x,y])=>coal(x,y,key==='cheerful'?2.8:2)).join('');
    return `<defs><radialGradient id="${id}-snow" cx=".32" cy=".25" r=".8"><stop stop-color="#fff"/><stop offset=".6" stop-color="#f2f8fc"/><stop offset="1" stop-color="#bad2e4"/></radialGradient><clipPath id="${id}-head"><path d="${circle}"/></clipPath></defs><path d="${circle}" fill="url(#${id}-snow)"/><g clip-path="url(#${id}-head)"><ellipse cx="24" cy="60" rx="8" ry="4.5" fill="#eea8ad" opacity="${key==='rosy'?'.9':'.45'}"/><ellipse cx="76" cy="60" rx="8" ry="4.5" fill="#eea8ad" opacity="${key==='rosy'?'.9':'.45'}"/>${eyes}<path d="M47 51Q41 57 47 61L66 55Z" fill="#ed953d" stroke="#d47a2d" stroke-width=".6"/>${mouth}</g>`;
  }
  function snowHat(key) {
    const v=snowmen[key]||snowmen.classic;
    if(key==='classic'||key==='surprised')return `<path d="M20 21L23-22Q50-27 77-22L80 21Z" fill="#304358" stroke="#233549" stroke-width="1.3"/><path d="M21 9Q50 13 79 9L80 20H20Z" fill="${v.accent}"/><path d="M8 21Q50 29 92 21" fill="none" stroke="#233549" stroke-width="7" stroke-linecap="round"/><path d="M29-17L27 5" stroke="#6f8295" stroke-width="3" stroke-linecap="round" opacity=".45"/>`;
    return `<path d="M9 23C6-1 20-20 48-20C75-20 91-2 91 23Z" fill="${v.accent}" stroke="${v.accent}" stroke-width="2"/><circle cx="48" cy="-23" r="6" fill="${v.accent}"/><path d="M25-11Q20 0 21 17M37-17Q33 0 34 19M50-18V20M63-15Q67 1 66 19M75-8Q80 4 79 17" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2"/><path d="M9 18Q50 10 91 18L92 28Q50 20 8 28Z" fill="${v.accent}" stroke="${v.accent}" stroke-width="2"/><path d="M10 20Q50 13 90 20" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="2"/><path d="M9 28Q50 20 91 28" fill="none" stroke="#142c4b" stroke-opacity=".16" stroke-width="2"/>`;
  }
  function cookie(key,id) {
    const frosting={gingerbread:['#dba273','#b97043'],tree:['#80bc85','#408760'],star:['#f16b72','#c42f43'],snowflake:['#c4eaf1','#76bad1'],stocking:['#9ac872','#5a9a53'],bell:['#fffdf0','#eae2cc']}[key]||['#dba273','#b97043'];
    const pipe='fill="none" stroke="#fff9e8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
    const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="3.8" ry="5" fill="#302622"/><circle cx="${x-1}" cy="${y-1.8}" r="1.1" fill="#fff9ee"/>`;
    let icing='';
    if(key==='gingerbread')icing=`<path d="M10 30C22 40 26 20 36 25S48 36 56 25S69 20 75 27S86 34 90 26" ${pipe}/>${eye(34,47)}${eye(66,47)}<ellipse cx="22" cy="63" rx="6" ry="4.5" fill="#f0a2ad"/><ellipse cx="78" cy="63" rx="6" ry="4.5" fill="#f0a2ad"/><ellipse cx="50" cy="61" rx="7" ry="5" fill="#e86d69"/><path d="M31 69Q50 91 70 68" fill="none" stroke="#58362d" stroke-width="2.1" stroke-linecap="round"/>`;
    else if(key==='tree')icing=`<path d="M50 25L40 39H45L32 53H39L23 68H32L18 79Q50 85 82 79L68 68H77L61 53H68L55 39H60Z" ${pipe}/><path d="M41 46Q50 50 59 46M33 61Q50 67 67 61M28 75Q50 81 72 75M50 84v5" ${pipe}/><path d="m50 13 2.6 5.4 6 .8-4.3 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.3-4.1 6-.8Z" fill="#f8d56b"/><g fill="#fff8e9"><circle cx="24" cy="30" r="1.5"/><circle cx="76" cy="29" r="1.5"/><circle cx="17" cy="52" r="1.4"/><circle cx="83" cy="51" r="1.4"/></g>`;
    else if(key==='star')icing=`<path d="M9 44Q50 48 91 44V61Q50 65 9 61Z" fill="#342d2a"/><rect x="35" y="33" width="30" height="36" rx="7" fill="#f4cd55" stroke="#d8a434" stroke-width="1"/><rect x="42" y="40" width="16" height="22" rx="2" fill="#322b28"/><path d="M40 37H59" stroke="#ffe793" stroke-width="2" stroke-linecap="round"/>`;
    else if(key==='snowflake')icing=`<g ${pipe}>${[0,60,120].map(a=>`<g transform="rotate(${a} 50 50)"><path d="M50 19v62M43 25l7 7 7-7M41 36l9 8 9-8M43 75l7-7 7 7M41 64l9-8 9 8"/></g>`).join('')}</g><g fill="#fff9e8">${[[22,31],[78,31],[21,68],[79,68],[50,12],[50,88]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`;
    else if(key==='stocking')icing=`<path d="M8 39Q8 8 50 8Q92 8 92 39L77 49Q70 33 63 42L51 54Q41 35 34 43L23 52Q17 38 8 39Z" fill="#dc4653"/><g fill="#f7d55e" stroke="#d6aa3e" stroke-width=".7"><circle cx="23" cy="52" r="4"/><circle cx="51" cy="54" r="4"/><circle cx="77" cy="49" r="4"/></g><path d="M20 70Q50 77 80 70M27 81Q50 85 73 81" ${pipe}/>`;
    else icing=`<path d="M10 37Q47 69 89 30" fill="none" stroke="#37483d" stroke-width="2.2"/>${[[22,46,'#d94755'],[39,53,'#eebd45'],[57,52,'#4d9c6f'],[74,44,'#d94755']].map(([x,y,c])=>`<g transform="translate(${x} ${y})"><path d="M-3 1Q-9 12 0 16Q9 12 3 1Z" fill="${c}"/><path d="M-2 0h4v4h-4Z" fill="#37483d"/><path d="M-3 7v3" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/></g>`).join('')}`;
    return `<defs><radialGradient id="${id}-baked" cx=".35" cy=".25" r=".85"><stop stop-color="#f6dc9f"/><stop offset=".8" stop-color="#d8a565"/><stop offset="1" stop-color="#ac703e"/></radialGradient><radialGradient id="${id}-icing" cx=".35" cy=".24" r=".85"><stop stop-color="${frosting[0]}"/><stop offset="1" stop-color="${frosting[1]}"/></radialGradient><clipPath id="${id}-frost"><circle cx="50" cy="49" r="41.5"/></clipPath></defs><circle cx="50" cy="50" r="47" fill="url(#${id}-baked)"/><circle cx="50" cy="51.5" r="42.5" fill="#956334" opacity=".32"/><circle cx="50" cy="49" r="42" fill="url(#${id}-icing)" stroke="${frosting[0]}" stroke-width="1.3"/><path d="M14 32A40 40 0 0 1 72 15" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.7" stroke-linecap="round"/><g clip-path="url(#${id}-frost)">${icing}</g>`;
  }
  window.TeacherTilesChristmasArt=Object.freeze({snowmen,cookies,circle,paths,snowman,snowHat,cookie});
})();

;
(() => {
  'use strict';
  if(window.TeacherTilesChristmasTimer)return;
  const colors = Object.freeze({
    red:{name:'Red',light:'#ffb0a0',color:'#d72d41',dark:'#750d27'},
    green:{name:'Green',light:'#b0e4bb',color:'#278d5d',dark:'#0d4437'},
    blue:{name:'Blue',light:'#b2dafa',color:'#357fcb',dark:'#163b78'},
    gold:{name:'Gold',light:'#fff0b0',color:'#dca837',dark:'#8b5712'},
    silver:{name:'Silver',light:'#ffffff',color:'#b4c3d2',dark:'#566779'},
    purple:{name:'Purple',light:'#e1baf6',color:'#9861c0',dark:'#4b286c'},
    pink:{name:'Pink',light:'#ffd0e3',color:'#db679e',dark:'#842c64'},
    teal:{name:'Teal',light:'#adf1e5',color:'#329d9c',dark:'#14585e'}
  });
  function colorKey(value) {return Object.hasOwn(colors,value) ? value : 'red';}
  let serial = 0;
  function ball(color) {
    const option = colors[colorKey(color)], id = 'ornament-glass-'+(++serial);
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
      '<radialGradient id="'+id+'" cx=".3" cy=".23" r=".78"><stop stop-color="'+option.light+'"/><stop offset=".35" stop-color="'+option.color+'"/><stop offset=".78" stop-color="'+option.dark+'"/><stop offset="1" stop-color="'+option.color+'"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="47" fill="url(#'+id+')" stroke="'+option.dark+'" stroke-width="1.2"/></svg>';
  }
  function cap() {
    const id = 'ornament-cap-'+(++serial);
    return '<svg viewBox="0 0 100 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="'+id+'"><stop stop-color="#b78c3c"/><stop offset=".32" stop-color="#edd18c"/><stop offset=".62" stop-color="#dfbd6d"/><stop offset="1" stop-color="#aa7f31"/></linearGradient></defs>' +
      '<path d="M46 12V6a4 4 0 0 1 8 0v6" fill="none" stroke="#a7833b" stroke-width="2"/>' +
      '<path d="M40 12Q50 9 60 12L63 21Q50 25 37 21Z" fill="url(#'+id+')" stroke="#9e7836" stroke-width=".65"/>' +
      '<path d="M43 13l-1 8m5-9-.3 10m6-10 .3 10m4-9 1 8" fill="none" stroke="#9c7535" stroke-opacity=".4" stroke-width=".8"/>' +
      '<path d="M37 21Q50 25 63 21" fill="none" stroke="#8e682e" stroke-opacity=".55" stroke-width=".9"/></svg>';
  }
  function kind(m) {
    if(m.dataset.tileSkin==='christmastimer-snowman')return 'snowman';
    if(m.dataset.tileSkin==='christmastimer-cookies')return 'cookies';
    return 'ornament';
  }
  function choices(m) {
    const type=kind(m);
    return type==='snowman'?TeacherTilesChristmasArt.snowmen:type==='cookies'?TeacherTilesChristmasArt.cookies:colors;
  }
  function contents(svg) {return svg.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');}
  function sweep(progress) {
    const p=Math.max(0,Math.min(1,Number(progress)||0));
    if(p>=1)return 'M-40-40H140V140H-40Z';
    if(p<=0)return 'M50 50Z';
    const a=-Math.PI+p*Math.PI*2;
    return 'M50 50L-30 50A80 80 0 '+(p>.5?1:0)+' 1 '+(50+80*Math.cos(a))+' '+(50+80*Math.sin(a))+'Z';
  }
  function artwork(type,key,progress=1) {
    const art=TeacherTilesChristmasArt,id='christmas-art-'+(++serial);
    const options=type==='snowman'?art.snowmen:type==='cookies'?art.cookies:colors;
    key=Object.hasOwn(options,key)?key:Object.keys(options)[0];
    const body=type==='snowman'?art.snowman(key,id):type==='cookies'?art.cookie(key,id):contents(ball(key));
    const base=type==='snowman'?art.snowman(key,id+'-base'):type==='cookies'?art.cookie(key,id+'-base'):contents(ball(key));
    const path=type==='cookies'?art.paths[key]:art.circle;
    const edge=type==='ornament'?colors[key].dark:type==='snowman'?'#7d9bb3':'#94602f';
    const top=type==='ornament'?'<g class="ornament-cap" transform="translate(0 -14) translate(50 18) scale(1.42) translate(-50 -18)">'+contents(cap())+'</g>':type==='snowman'?'<g class="snowman-hat">'+art.snowHat(key)+'</g>':'';
    const hideBehindHat=type==='snowman'&&['classic','surprised'].includes(key);
    const headClip=hideBehindHat?'<clipPath id="'+id+'-hat-edge"><path d="M0 21Q50 29 100 21V110H0Z"/></clipPath>':'';
    return '<svg class="christmas-art-svg" viewBox="'+(type==='ornament'?'0 -20 100 120':type==='snowman'?'0 -30 100 130':'0 0 100 100')+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="'+id+'-sweep"><path class="christmas-sweep" d="'+sweep(progress)+'"/></clipPath>'+headClip+'</defs><g'+(hideBehindHat?' class="snowman-visible-head" clip-path="url(#'+id+'-hat-edge)"':'')+'><g class="christmas-base" opacity=".27">'+base+'</g><g clip-path="url(#'+id+'-sweep)">'+body+'</g><path class="christmas-outline" d="'+path+'" fill="none" stroke="'+edge+'" stroke-width="1.2"/></g>'+top+'</svg>';
  }
  function icon(key,type='ornament') {
    return '<span class="ornament-mini'+(type==='ornament'?'':type==='snowman'?' ornament-mini--snowman':' ornament-mini--round')+'">'+artwork(type,key)+'</span>';
  }
  function label(m) {return kind(m)==='snowman'?'Snowman Face':kind(m)==='cookies'?'Christmas Cookie':'Ornament Color';}
  function updateProgress(m,progress) {
    m.querySelector('.ornament-timer-art .christmas-sweep')?.setAttribute('d',sweep(progress));
  }
  function render(m) {
    const type=kind(m),options=choices(m);
    const key=Object.hasOwn(options,m.dataset.shapeColor)?m.dataset.shapeColor:Object.keys(options)[0];
    m.dataset.shapeColor=key;m.dataset.christmasArt=type;
    m.style.setProperty('--timer',options[key].color||options[key].accent);
    const visual=m.querySelector('.timer-visual');
    let art=visual.querySelector('.ornament-timer-art');
    if(!art){art=document.createElement('div');art.className='ornament-timer-art';art.setAttribute('aria-hidden','true');visual.append(art);}
    art.innerHTML=artwork(type,key,m.style.getPropertyValue('--timer-progress-ratio'));
    const readout=m.querySelector('.timer-readout');
    if(readout){
      if(type==='ornament')visual.append(readout);
      else m.querySelector('.timer-stage').prepend(readout);
    }
  }
  function preview(m) {
    render(m);

  }
  window.TeacherTilesChristmasTimer = Object.freeze({colors,render,preview,icon,kind,choices,label,artwork,updateProgress});
})();

;
(() => {
  'use strict';
  const sides = Object.freeze([
    {letter:'נ', name:'Nun'}, {letter:'ג', name:'Gimel'},
    {letter:'ה', name:'Hei'}, {letter:'ש', name:'Shin'}
  ]);
  const types = new Set(['dreidel', 'menorah']);
  let artId = 0;
  const colors = Object.freeze({
    blue:[210,62,'#367bbc'], red:[3,65,'#c74740'], orange:[28,80,'#df8a31'],
    yellow:[45,83,'#dab231'], green:[142,43,'#389d65'], purple:[273,48,'#9560bf'],
    pink:[329,62,'#d45d9a'], charcoal:[218,12,'#657184']
  });
  function colorKey(value) {
    return Object.hasOwn(colors, value) ? value : 'blue';
  }
  function applyColor(m, value) {
    const color = colors[colorKey(value)];
    const body = m.querySelector('.dreidel-object');
    body.style.setProperty('--dreidel-hue', color[0]);
    body.style.setProperty('--dreidel-saturation', color[1]+'%');
  }
  function setupColorDrawer(m, choose) {
    const toggle = m.querySelector('.dreidel-colors-toggle');
    const drawer = m.querySelector('.dreidel-color-drawer');
    let frame = 0;
    function close() {
      cancelAnimationFrame(frame);
      if (drawer.matches(':popover-open')) drawer.hidePopover();
      drawer.hidden = true;
      toggle.setAttribute('aria-expanded','false');
    }
    function position() {
      if (!m.isConnected || drawer.hidden) {close();return;}
      const rect = toggle.getBoundingClientRect();
      drawer.style.left = Math.max(8,Math.min(rect.right-drawer.offsetWidth,innerWidth-drawer.offsetWidth-8))+'px';
      drawer.style.top = Math.max(8,Math.min(rect.top-drawer.offsetHeight-8,innerHeight-drawer.offsetHeight-8))+'px';
      frame = requestAnimationFrame(position);
    }
    for (const [key, color] of Object.entries(colors)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.color = key;
      button.setAttribute('aria-label',key[0].toUpperCase()+key.slice(1));
      button.innerHTML = '<i class="timer-shelf-swatch"></i><span></span>';
      button.querySelector('i').style.background = color[2];
      button.querySelector('span').textContent = key[0].toUpperCase()+key.slice(1);
      button.addEventListener('click', () => {choose(key);close();notifyBoardChanged('dreidel-color');});
      drawer.append(button);
    }
    toggle.addEventListener('click', () => {
      if (!drawer.hidden) {close();return;}
      drawer.hidden = false;drawer.showPopover();
      toggle.setAttribute('aria-expanded','true');position();
    });
    const outside = event => {if (!drawer.contains(event.target)&&!toggle.contains(event.target)) close();};
    const escape = event => {
      if (event.key === 'Escape'&&!drawer.hidden) {
        event.stopPropagation();close();toggle.focus({preventScroll:true});
      }
    };
    drawer.addEventListener('pointerdown', event => event.stopPropagation());
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    const cleanup = m._cleanup, deactivate = m._deactivate;
    m._cleanup = () => {close();document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);cleanup?.();};
    m._deactivate = () => {close();deactivate?.();};
    return key => {
      toggle.querySelector('.timer-color-swatch').style.background = colors[key][2];
      drawer.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.color === key)));
    };
  }

  function sideIndex(value) {
    return Number.isInteger(value) && value >= 0 && value < 4 ? value : 0;
  }
  function candlesFrom(state) {
    return Array.from({length:9}, (_, i) => state?.candles?.[i] === true);
  }
  function dreidelArt() {
    return '<span class="dreidel-shadow"></span><span class="dreidel-object" aria-hidden="true">' +
      sides.map((side, i) => '<span class="dreidel-face" style="--face:'+i+'"><b lang="he">'+side.letter+'</b></span><span class="dreidel-tip" style="--face:'+i+'"></span><span class="dreidel-stem" style="--face:'+i+'"></span>').join('') +
      '<span class="dreidel-top"></span><span class="dreidel-stem-top"></span></span>';
  }
  function renderDreidel(m, state = {}) {
    const button = m.querySelector('.dreidel-spin');
    if (!button.firstElementChild) button.innerHTML = dreidelArt();
    applyColor(m, state.color);
    const result = sideIndex(state.result), side = sides[result];
    button.querySelector('.dreidel-object').style.transform = 'rotateX(-12deg) rotateY('+(18-result*90)+'deg)';
    button.setAttribute('aria-label', side.name + '. Spin dreidel');
    button.removeAttribute('aria-busy');
    m.querySelector('.dreidel-result').textContent = side.name;
  }
  function setupDreidel(m) {
    const button = m.querySelector('.dreidel-spin');
    const popup = m.querySelector('.dreidel-result-popup');
    let result = 0, spin = null, zoom = null, color = 'blue';
    renderDreidel(m);
    const body = button.querySelector('.dreidel-object');
    const syncDrawer = setupColorDrawer(m, key => {color = colorKey(key);applyColor(m,color);syncDrawer(color);});
    syncDrawer(color);
    function dismissResult() {
      zoom?.cancel();zoom = null;
      popup.hidden = true;
      m.classList.remove('is-dreidel-result');
      body.style.transform = 'rotateX(-12deg) rotateY('+(18-result*90)+'deg)';
    }
    function settle(showResult = false) {
      spin?.cancel();
      spin = null;
      m.classList.remove('is-dreidel-spinning');
      renderDreidel(m, {result, color});
      if (showResult) {
        zoom?.cancel();
        const from = body.style.transform;
        const to = 'translateY(-35%) rotateX(-2deg) rotateY('+(2-result*90)+'deg) scale(1.25)';
        body.style.transform = to;
        m.classList.add('is-dreidel-result');
        popup.hidden = false;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          zoom = body.animate([{transform:from},{transform:to}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
        }
      } else dismissResult();
    }
    function startSpin() {
      if (spin) return;
      dismissResult();
      const previous = result;
      result = crypto.getRandomValues(new Uint32Array(1))[0] % 4;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        settle(true);
      } else {
        button.setAttribute('aria-busy', 'true');
        m.classList.add('is-dreidel-spinning');
        m.querySelector('.dreidel-result').textContent = 'Spinning…';
        const from = 18 - previous * 90;
        const to = from + 1800 + ((previous - result + 4) % 4) * 90;
        spin = body.animate([
          {transform:'rotateX(-12deg) rotateY('+from+'deg) rotateZ(0deg)'},
          {transform:'rotateX(-8deg) rotateY('+(from+(to-from)*.72)+'deg) rotateZ(-4deg)', offset:.46},
          {transform:'rotateX(-16deg) rotateY('+(from+(to-from)*.96)+'deg) rotateZ(3deg)', offset:.8},
          {transform:'rotateX(-12deg) rotateY('+to+'deg) rotateZ(0deg)'}
        ], {duration:2400, easing:'cubic-bezier(.18,.65,.28,1)'});
        spin.onfinish = () => settle(true);
      }
      notifyBoardChanged('dreidel-spin');
    }
    button.addEventListener('click', event => {event.stopPropagation();startSpin();});
    popup.querySelector('.dreidel-spin-again').addEventListener('click', event => {event.stopPropagation();startSpin();});
    popup.querySelector('.dreidel-result-close').addEventListener('click', event => {event.stopPropagation();dismissResult();button.focus({preventScroll:true});});
    const outside = event => {if (!popup.contains(event.target)&&!button.contains(event.target)) dismissResult();};
    const escape = event => {if (event.key === 'Escape'&&!popup.hidden) {event.stopPropagation();dismissResult();button.focus({preventScroll:true});}};
    m.addEventListener('click', event => {if (!popup.contains(event.target)) dismissResult();});
    m.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    m._boardGetState = () => ({result, color});
    m._boardSetState = state => {result = sideIndex(state?.result);color = colorKey(state?.color);syncDrawer(color);settle();};
    const deactivate = m._deactivate, cleanup = m._cleanup;
    m._deactivate = () => {settle(); deactivate?.();};
    m._cleanup = () => {settle();document.removeEventListener('pointerdown',outside);cleanup?.();};
  }
  function menorahArt() {
    const id = 'hanukkah-art-' + (++artId);
    const positions = [45,94,143,192,240,288,337,386,435];
    const wax = [
      ['#a42123','#e85039','#ffb28b'], ['#bb650c','#f5a125','#ffe293'],
      ['#145573','#318eb0','#9cdbec'], ['#27645c','#579e87','#b9e1c4'],
      ['#c7ac6c','#f5e3ac','#fffbee'], ['#bb650c','#f5a125','#ffe293'],
      ['#a42123','#e85039','#ffb28b'], ['#195c64','#368d96','#a4d9d6'],
      ['#a42123','#e85039','#ffb28b']
    ];
    // Every branch rises continuously from the central stem to its candle cup.
    const arms = [0,1,2,3].map(i => {
      const x = positions[i], join = 440-i*27;
      return '<path d="M240 '+join+' C'+(210-i*8)+' '+(join-48)+' '+x+' '+(join-43)+' '+x+' 249"/>' +
        '<path d="M240 '+join+' C'+(270+i*8)+' '+(join-48)+' '+(480-x)+' '+(join-43)+' '+(480-x)+' 249"/>';
    }).join('');
    const gradients = wax.map((color,i) =>
      '<linearGradient id="'+id+'-wax-'+i+'"><stop stop-color="'+color[0]+'"/><stop offset=".28" stop-color="'+color[1]+'"/><stop offset=".48" stop-color="'+color[2]+'"/><stop offset=".75" stop-color="'+color[1]+'"/><stop offset="1" stop-color="'+color[0]+'"/></linearGradient>'
    ).join('');
    const candles = positions.map((x, i) => {
      const y = i === 4 ? 77 : 121, length = 218-y;
      const name = i === 4 ? 'Shamash' : 'Candle '+(i < 4 ? i+1 : i);
      const spiral = 'M-8 0 C-16 6-14 13-9 19 C-15 25-15 33-9 39 C-15 45-15 53-9 59 C-15 65-15 73-9 79 C-14 86-12 92-8 97 L8 97 C16 91 14 84 9 79 C15 73 15 65 9 59 C15 53 15 45 9 39 C15 33 15 25 9 19 C14 12 14 5 8 0Z';
      const waxBody = i === 4
        ? '<rect x="-11" y="0" width="22" height="'+length+'" rx="8" fill="url(#'+id+'-wax-'+i+')"/><path d="M-5 9v'+(length-18)+'" stroke="#fff8df" opacity=".6" stroke-width="2" stroke-linecap="round"/>'
        : '<path d="'+spiral+'" fill="url(#'+id+'-wax-'+i+')"/>' +
          Array.from({length:5},(_,j) => '<path d="M-8 '+(j*20+4)+' C-12 '+(j*20+14)+' 9 '+(j*20+11)+' 9 '+(j*20+20)+'" fill="none" stroke="'+wax[i][0]+'" stroke-opacity=".5" stroke-width="3"/><path d="M-5 '+(j*20+3)+'q-7 7-2 12" fill="none" stroke="'+wax[i][2]+'" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>').join('');
      return '<g class="menorah-candle" data-candle="'+i+'" role="button" tabindex="0" aria-label="Light '+name+'" aria-pressed="false" style="--flicker-delay:-'+(i*.23)+'s">' +
        '<title>'+name+'</title><rect class="menorah-hit" x="'+(x-22)+'" y="'+(y-57)+'" width="44" height="'+(length+81)+'" rx="18"/>' +
        '<g class="menorah-flame" transform="translate('+x+' '+(y-5)+')"><ellipse class="menorah-glow" cy="-23" rx="24" ry="34" fill="#ffc65d" opacity=".12"/>' +
        '<g class="menorah-flame-dance"><path d="M0-51C-4-36-19-29-16-15C-13 4 13 4 16-15C19-29 4-38 0-51Z" fill="#ffcc32"/><path d="M0-41C-4-29-13-24-10-12C-7 1 9 0 11-13C12-24 3-30 0-41Z" fill="#f88716"/><path d="M0-30C-2-20-8-14-6-7C-4 2 5 2 7-7C9-15 3-21 0-30Z" fill="#ffe36d"/><path d="M0-17C-2-11-5-6-3-2Q0 3 4-2C5-7 2-11 0-17Z" fill="#fff9d9"/></g></g>' +
        '<g transform="translate('+x+' '+y+')"><path d="M0 3v-8" stroke="#655037" stroke-width="2.7" stroke-linecap="round"/>'+waxBody+'</g>' +
        '<g fill="url(#'+id+'-gold)" stroke="#b77b1b" stroke-width="1.2"><path d="M'+(x-18)+' 219h36l-4 13q-14 10-28 0Z"/><rect x="'+(x-20)+'" y="216" width="40" height="5" rx="2.5"/><rect x="'+(x-12)+'" y="239" width="24" height="7" rx="3"/><rect x="'+(x-14)+'" y="248" width="28" height="5" rx="2"/><rect x="'+(x-12)+'" y="255" width="24" height="5" rx="2"/></g>' +
        '</g>';
    }).join('');
    return '<svg class="menorah-art" viewBox="0 0 480 535" xmlns="http://www.w3.org/2000/svg" aria-label="Menorah with eight candles and a taller shamash">' +
      '<defs><linearGradient id="'+id+'-gold"><stop stop-color="#a76113"/><stop offset=".18" stop-color="#eaa327"/><stop offset=".38" stop-color="#ffe89b"/><stop offset=".52" stop-color="#fff2b6"/><stop offset=".68" stop-color="#f4bb3d"/><stop offset="1" stop-color="#b67515"/></linearGradient>' +
      '<linearGradient id="'+id+'-base" x2="0" y2="1"><stop stop-color="#ffe4a0"/><stop offset=".4" stop-color="#edb53d"/><stop offset=".75" stop-color="#d08b17"/><stop offset="1" stop-color="#a36213"/></linearGradient>'+gradients+'</defs>' +
      '<ellipse cx="240" cy="517" rx="121" ry="8" fill="#573c18" opacity=".10"/>' +
      '<g fill="none" stroke="#af7219" stroke-width="17" stroke-linecap="round">'+arms+'</g>' +
      '<g fill="none" stroke="url(#'+id+'-gold)" stroke-width="13" stroke-linecap="round">'+arms+'</g>' +
      '<path d="M181 443C166 436 179 419 196 427L240 449L284 427C301 419 314 436 299 443" fill="none" stroke="#b97c1c" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M181 441C170 431 182 423 196 430L240 452L284 430C298 423 310 431 299 441" fill="none" stroke="url(#'+id+'-gold)" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M232 242h16v210h-16Z" fill="url(#'+id+'-gold)" stroke="#b97c1c" stroke-width="1"/>' +
      '<g fill="url(#'+id+'-gold)" stroke="#ac7019" stroke-width="1.2"><ellipse cx="240" cy="453" rx="23" ry="8"/><rect x="213" y="456" width="54" height="8" rx="4"/><ellipse cx="240" cy="466" rx="31" ry="7"/></g>' +
      '<path d="M205 473Q240 463 275 473L311 502H169Z" fill="url(#'+id+'-base)" stroke="#a76814" stroke-width="2"/>' +
      '<path d="M175 496Q193 473 209 483C227 494 193 503 191 491C191 484 207 484 211 492M305 496Q287 473 271 483C253 494 287 503 289 491C289 484 273 484 269 492M228 497Q240 473 252 497M235 498l5-13 5 13" fill="none" stroke="#a86a16" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M161 501h158l19 9H142Z" fill="url(#'+id+'-gold)" stroke="#bd841b" stroke-width="2"/><rect x="138" y="509" width="204" height="7" rx="3" fill="#8f5814"/>' +
      candles + '</svg>';
  }
  function renderCandles(m, state = {}) {
    const lit = candlesFrom(state);
    m.querySelectorAll('[data-candle]').forEach((candle, i) => {
      const name = i === 4 ? 'Shamash' : 'Candle ' + (i < 4 ? i+1 : i);
      candle.classList.toggle('is-lit', lit[i]);
      candle.setAttribute('aria-pressed', String(lit[i]));
      candle.setAttribute('aria-label', (lit[i] ? 'Extinguish ' : 'Light ') + name);
    });
  }
  function renderMenorah(m, state = {}) {
    m.querySelector('.menorah-stage').innerHTML = menorahArt();
    renderCandles(m, state);
  }
  function setupMenorah(m) {
    let candles = candlesFrom();
    renderMenorah(m);
    function toggle(candle) {
      const index = Number(candle.dataset.candle);
      candles[index] = !candles[index];
      renderCandles(m, {candles});
      notifyBoardChanged('menorah-candle');
    }
    m.querySelectorAll('[data-candle]').forEach(candle => {
      candle.addEventListener('pointerdown', event => event.stopPropagation());
      candle.addEventListener('click', event => {event.stopPropagation(); toggle(candle);});
      candle.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation(); toggle(candle);
        }
      });
    });
    m._boardGetState = () => ({candles:[...candles]});
    m._boardSetState = state => {candles = candlesFrom(state); renderCandles(m, {candles});};
  }
  function setup(m) {
    if (m.dataset.type === 'dreidel') setupDreidel(m);
    else setupMenorah(m);
  }
  function preview(m, state) {
    if (state.type === 'dreidel') renderDreidel(m, state.special);
    else renderMenorah(m, state.special);
    m.querySelector('.hanukkah-heading').classList.toggle('tile-heading-hidden',state.dataset?.tileHeadingHidden !== 'false');
    m.classList.add('hanukkah-static-preview');
  }
  window.TeacherTilesHanukkah = Object.freeze({types, setup, preview});
})();

;
(()=>{'use strict';
function setup(m){
  const button=m.querySelector('.coinflip-coin'),label=m.querySelector('.coinflip-result');
  button.innerHTML='<span class="coinflip-body" aria-hidden="true"><span class="coinflip-face coinflip-heads"><svg viewBox="0 0 48 48"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg></span><span class="coinflip-face coinflip-tails"><img src="assets/stickers/default/tiles.png" alt=""></span></span>';
  const body=button.querySelector('.coinflip-body');
  let result='heads',animation=null,running=false;
  function render(){button.dataset.side=result;body.style.transform=`rotateY(${result==='tails'?180:0}deg)`;label.textContent=result==='heads'?'Heads':'Tails';button.setAttribute('aria-label',`${label.textContent}. Flip coin`)}
  function flip(){
    if(running)return;
    const start=result==='tails'?180:0;
    result=(crypto.getRandomValues(new Uint32Array(1))[0]&1)?'tails':'heads';
    notifyBoardChanged('coin-flip');
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){render();return}
    running=true;button.setAttribute('aria-busy','true');label.textContent='Flipping…';
    const end=1080+(result==='tails'?180:0);
    animation=body.animate([{transform:`translateY(0) rotateY(${start}deg)`},{transform:`translateY(-24px) rotateY(${start+(end-start)*.45}deg)`,offset:.45},{transform:`translateY(0) rotateY(${end}deg)`}],{duration:1050,easing:'cubic-bezier(.2,.65,.35,1)'});
    animation.onfinish=()=>{running=false;button.removeAttribute('aria-busy');render()};
  }
  button.addEventListener('click',flip);
  m._boardGetState=()=>({result});m._boardSetState=state=>{animation?.cancel();running=false;button.removeAttribute('aria-busy');result=state?.result==='tails'?'tails':'heads';render()};
  const cleanup=m._cleanup;m._cleanup=()=>{animation?.cancel();cleanup?.()};
  const deactivate=m._deactivate;
  m._deactivate=()=>{deactivate?.();animation?.cancel();running=false;button.removeAttribute('aria-busy');render()};render();
}
window.TeacherTilesCoinFlip=Object.freeze({setup});})();

;
(()=>{'use strict';
 const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.34l-5.63 2.96 1.08-6.27L2.9 9.6l6.3-.9L12 3Z"/></svg>';
 function updateFavorite(button,name,active){
   button.setAttribute('aria-pressed',String(active));
   button.setAttribute('aria-label',(active?'Unfavorite ':'Favorite ')+name);
   button.title=active?'Remove from Favorites':'Add to Favorites';
 }
 function favoriteButton(name,active,onToggle){
   const button=document.createElement('button');button.type='button';button.className='cosmetic-favorite';button.innerHTML=star;
   updateFavorite(button,name,active);button.addEventListener('click',event=>{event.stopPropagation();onToggle()});return button;
 }
 window.TeacherTilesCollectionControls=Object.freeze({favoriteButton,updateFavorite});
})();

;
(()=>{'use strict';
function create({panel,catalog,packs,owned,active,apply,unlock}){
  panel.replaceChildren();
  const palettes={
    default:'dark',color:'blue red green purple yellow',pixel:'red green blue purple yellow',
    soft:'purple pink green blue neutral',fluid:'orange pink blue green purple',toon:'pink blue green purple yellow',
    pickaxe:'neutral yellow red green blue',gauntlet:'neutral yellow orange purple dark',
    halloween:'neutral green neutral orange dark purple',leaf:'orange red yellow green neutral',
    'candy-corn':'orange neutral purple green',veggie:'yellow orange neutral',christmas:'red red green'
  };
  const groups=packs.map(pack=>{
    const product=pack.productId;
    const slug=product?product.replace(/^cursor-|-pack$/g,''):'default';
    const source=product?document.querySelector('[data-shop-product="'+CSS.escape(product)+'"] .shop-product__preview'):null;
    const images=source?[...source.querySelectorAll('img')]:[];
    const group={slug,name:pack.name,holiday:pack.holiday,source,images};
    const colors=palettes[slug]?.split(' ');
    group.items=catalog.filter(cursor=>cursor.productId===product).map((cursor,index)=>{
      const {id,name:label}=cursor;
      const display=images.find(img=>[id+'-normal-preview.png',id+'-preview.png',id+'-normal.png'].includes(img.src.split('/').pop().split('?')[0]));
      const src=slug==='color'?'assets/cursors/display/'+id+'-normal.svg?v=20261029':
        display?.getAttribute('src')||'assets/cursors/'+id+'-normal.png?v='+(cursor.assetVersion||'20260927-packs');
      const color=colors?.[index]||'neutral';
      const text=[pack.name,label,id,color,pack.holiday,cursor.description].join(' ').toLowerCase();
      return {group,id,label,product,src,color,text,title:label,cursor};
    });
    return group;
  }).filter(group=>group.items.length);

  function art(item){
    const box=document.createElement('span'),img=new Image();
    box.className='th-art cursor-art';box.style.setProperty('--ink',item.cursor.color);
    img.alt='';img.src=item.src;img.draggable=false;
    if(item.id.startsWith('pixel-'))img.className='is-pixel-art';
    box.append(img);
    return box;
  }
  function packCover(item){
    const {source,images}=item.group;
    if(!source||!images.length)return art(item);
    // Preserve the shop composition, scaled to the width of the card.
    const holder=document.createElement('span'),copy=source.cloneNode(false);
    holder.className='cursor-pack-preview';holder.setAttribute('aria-hidden','true');
    copy.removeAttribute('id');copy.classList.add('cursor-shop-preview');
    for(const image of images){
      const img=image.cloneNode(false);img.removeAttribute('id');img.alt='';img.draggable=false;
      copy.append(img);
    }
    holder.append(copy);return holder;
  }
  function showPreview(board,item){
    board.replaceChildren(art(item));
  }
  return window.createCollectionPicker({
    panel,groups,active,apply,art,packCover,showPreview,
    type:'cursor',name:'Cursor',page:'cursors',defaultId:'default',defaultLabel:'Default Cursor',
    favoriteKey:'teacherTilesCursorFavorites',owns:owned,crown:markSubscriptionAccess,
    requestAccess:button=>unlock(button.dataset.entitlement)
  });
}
window.TeacherTilesCursorPicker=Object.freeze({create});
})();

;
(()=>{'use strict';
const presets=[['Line Leader','🚶'],['Door Holder','🚪'],['Light Monitor','💡'],['Paper Passer','📄'],['Librarian','📚'],['Plant Caretaker','🌱'],['Board Cleaner','🧽'],['Technology Helper','💻'],['Supply Manager','✏️'],['Calendar Helper','📅'],['Weather Reporter','🌤️'],['Class Messenger','✉️'],['Recycling Helper','♻️'],['Cleanup Captain','🧹'],['Lunch Helper','🍎'],['Attendance Helper','📋'],['Kindness Ambassador','💛'],['Pet Caretaker','🐠']];
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
const btn=(text,fn)=>{const b=el('button','',text);b.type='button';b.onclick=fn;return b;};
function setup(m){
 let jobs=[],classId='',assignments={},selected='',dragged='',editor=null,allowMultiple=false;
 const grid=m.querySelector('.jobs-grid'),intro=m.querySelector('.jobs-intro'),label=m.querySelector('.jobs-class');
 const add=m.querySelector('.jobs-add');add.classList.add('jobs-add-card');
 const roster=()=>readClassRosters().find(c=>c.id===classId);
 const names=()=>[...new Set(roster()?.students||[])];
 const save=()=>notifyBoardChanged('classroom-jobs');
 function reconcile(){if(!roster())return;const next=Object.assign(Object.create(null),assignments[classId]||{});for(const name of Object.keys(next))if(!jobs.some(j=>j.id===next[name]))delete next[name];if(!allowMultiple){const used=new Set();for(const name of names()){const id=next[name];if(!id)continue;if(used.has(id))delete next[name];else used.add(id);}}assignments[classId]=next;}
 function move(name,id){if(!names().includes(name)||!jobs.some(j=>j.id===id))return;const current=assignments[classId]||(assignments[classId]={});if(!allowMultiple){const previous=current[name];for(const other of names())if(other!==name&&current[other]===id){if(previous&&previous!==id)current[other]=previous;else delete current[other];}}current[name]=id;selected='';render();save();}
 function render(){reconcile();const r=roster();intro.hidden=!!r;label.textContent=r?r.name:'No class selected';grid.replaceChildren();m.querySelectorAll('[data-jobs-action]').forEach(b=>b.disabled=!r||!names().length||!jobs.length);if(!r){grid.append(add);return;}
 for(const job of jobs){const card=el('section','jobs-card');card.dataset.job=job.id;const head=el('div','jobs-card-head'),art=el('span','jobs-art');if(job.image){const img=el('img');img.src=job.image;img.alt='';art.append(img);}else art.textContent=job.icon||'⭐';const target=btn(job.title,()=>{if(selected)move(selected,job.id);});target.className='jobs-target';target.title='Select a student, then click a job to move them';const edit=btn('⋯',()=>editJob(job));edit.className='jobs-edit';edit.setAttribute('aria-label','Edit '+job.title);head.append(art,target,edit);card.append(head);const remove=btn('×',()=>{jobs=jobs.filter(j=>j.id!==job.id);selected='';render();save();});remove.className='jobs-delete';remove.setAttribute('aria-label','Delete '+job.title);card.append(remove);
 const students=names().filter(n=>assignments[classId]?.[n]===job.id),assigned=el('div','jobs-assigned');card.append(assigned);for(const name of students){const chip=btn(name,()=>{selected=selected===name?'':name;render();});chip.className='jobs-student';chip.draggable=true;chip.setAttribute('aria-pressed',String(selected===name));chip.ondragstart=e=>{dragged=name;e.dataTransfer.setData('text/plain',name);e.dataTransfer.effectAllowed='move';e.stopPropagation();};chip.ondragend=()=>{dragged='';grid.querySelectorAll('.is-drop-target').forEach(c=>c.classList.remove('is-drop-target'));};assigned.append(chip);}if(!students.length)assigned.append(el('span','jobs-vacancy','No student assigned'));
 const select=el('select','jobs-student-select');select.setAttribute('aria-label','Assign a student to '+job.title);select.append(new Option('Assign student…',''));for(const name of names()){if(students.includes(name))continue;const current=jobs.find(j=>j.id===assignments[classId]?.[name]);select.append(new Option(name+(current?' · '+current.title:''),name));}select.disabled=select.options.length===1;select.onchange=()=>{if(select.value)move(select.value,job.id);};select.addEventListener('pointerdown',e=>e.stopPropagation());card.append(select);
 card.ondragover=e=>{if(!dragged)return;e.preventDefault();e.stopPropagation();card.classList.add('is-drop-target');e.dataTransfer.dropEffect='move';};card.ondragleave=e=>{if(!card.contains(e.relatedTarget))card.classList.remove('is-drop-target');};card.ondrop=e=>{if(!dragged)return;e.preventDefault();e.stopPropagation();move(dragged,job.id);dragged='';};grid.append(card);}
 grid.append(add);
 }
 function rotate(shuffle){if(!roster()||!jobs.length)return;const list=names();if(shuffle){for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}assignments[classId]={};(allowMultiple?list:list.slice(0,jobs.length)).forEach((n,i)=>assignments[classId][n]=jobs[i%jobs.length].id);}else for(const n of list){const i=jobs.findIndex(j=>j.id===assignments[classId][n]);if(i>=0)assignments[classId][n]=jobs[(i+1)%jobs.length].id;}selected='';render();save();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)grid.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240});}
 function editJob(job){if(editor)return;editor=el('dialog','jobs-editor');const d=editor,form=el('form'),title=el('input'),file=el('input'),notice=el('p'),heading=el('h2','',job?'Edit job':'Create a job');let image=job?.image||'',processing=false;title.value=job?.title||'';title.maxLength=60;title.required=true;file.type='file';file.accept='image/png,image/jpeg,image/webp';const tl=el('label','','Job title'),il=el('label','','Job image');tl.append(title);il.append(file);const preview=el('img','jobs-image-preview');preview.hidden=!image;preview.src=image;const submit=btn('Save job',()=>{});submit.type='submit';file.onchange=async()=>{const f=file.files[0];if(!f)return;if(f.size>8*1024*1024){notice.textContent='Choose an image under 8 MB.';return;}processing=true;submit.disabled=true;try{const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas'),scale=Math.min(1,192/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();image=canvas.toDataURL('image/webp',.8);preview.src=image;preview.hidden=false;notice.textContent='';}catch{notice.textContent='That image could not be opened.';}finally{processing=false;submit.disabled=false;}};
 const actions=el('div','jobs-editor-actions');actions.append(btn('Cancel',()=>d.close()),submit);form.append(heading,tl,il,preview,btn('Remove image',()=>{image='';preview.hidden=true;file.value='';}),notice,actions);if(job){const remove=btn('Delete job',()=>{jobs=jobs.filter(j=>j.id!==job.id);render();save();d.close();});form.append(remove);}form.onsubmit=e=>{e.preventDefault();if(processing)return;const value=title.value.trim();if(!value){notice.textContent='Enter a job title.';return;}if(job){job.title=value;job.image=image;}else jobs.push({id:crypto.randomUUID(),title:value,icon:'⭐',image});render();save();d.close();};d.append(form);document.body.append(d);d.onclose=()=>{d.remove();editor=null;};d.showModal();title.focus();}
 const picker=el('div','jobs-picker');picker.hidden=true;picker.setAttribute('aria-label','Add classroom job');
 picker.append(el('strong','jobs-picker-title','Choose a classroom job'));const options=el('div','jobs-preset-grid');
 presets.forEach(([title,icon],i)=>{const choice=btn('',()=>{jobs.push({id:crypto.randomUUID(),title,icon,image:''});picker.hidden=true;add.setAttribute('aria-expanded','false');render();save();});choice.append(el('span','',icon),el('span','',title));options.append(choice);});picker.append(options,btn('+ Create your own',()=>{picker.hidden=true;editJob();}));m.append(picker);
 const closeControls=()=>{if(m.contains(document.activeElement)&&document.activeElement.matches('button'))document.activeElement.blur();picker.hidden=true;intro.hidden=!!roster();selected='';grid.querySelectorAll('[aria-pressed=true]').forEach(c=>c.setAttribute('aria-pressed','false'));add.setAttribute('aria-expanded','false');};m.addEventListener('pointerleave',closeControls);
 const detach=attachClassRosterLoader(m.querySelector('.jobs-loader'),(_,c)=>{classId=c.id;selected='';render();save();});
 m.querySelector('.jobs-change').onclick=()=>{intro.hidden=!intro.hidden;};add.onclick=()=>{picker.hidden=!picker.hidden;add.setAttribute('aria-expanded',String(!picker.hidden));};m.querySelector('.jobs-shuffle').onclick=()=>rotate(true);m.querySelector('.jobs-shift').onclick=()=>rotate(false);
 m.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});m.querySelector('.jobs-grid').addEventListener('pointerdown',e=>e.stopPropagation());
 for(const [selector,key,values] of [['.tile-bg','bg',['white','cream','blue','pink','green','lavender','charcoal']],['.tile-font','font',FONT_OPTIONS],['.tile-text','text',['dark','soft','blue','rose','white','cream']]])m.querySelector(selector).onclick=()=>cycleData(m,key,values);
 const settings=createStandardTileSettingsPanel(m,'classroomjobs');
 const multiRow=el('div','tile-settings-switch-row jobs-multiple-setting'),multiLabel=el('span','','Allow multiple students per job'),multiToggle=btn('',()=>{allowMultiple=!allowMultiple;syncMultiple();render();save();});
 multiToggle.className='tile-settings-switch';multiToggle.setAttribute('role','switch');multiToggle.setAttribute('aria-label','Allow multiple students per job');multiToggle.append(el('i'));multiRow.append(multiLabel,multiToggle);settings.append(multiRow);
 function syncMultiple(){multiToggle.setAttribute('aria-checked',String(allowMultiple));}syncMultiple();
 m._boardGetState=()=>JSON.parse(JSON.stringify({version:1,classId,jobs,assignments,allowMultiple}));
 m._boardSetState=s=>{allowMultiple=s?.allowMultiple===true;syncMultiple();if(Array.isArray(s?.jobs)){const seen=new Set();jobs=s.jobs.filter(j=>j&&typeof j.id==='string'&&!seen.has(j.id)&&seen.add(j.id)).slice(0,100).map(j=>({id:j.id,title:String(j.title||'Job').slice(0,60),icon:String(j.icon||'⭐').slice(0,12),image:/^data:image\/(png|jpeg|webp);base64,/.test(j.image||'')?j.image:''}));}classId=String(s?.classId||'');assignments=s?.assignments&&typeof s.assignments==='object'?JSON.parse(JSON.stringify(s.assignments)):{};selected='';render();};
 const onClasses=()=>{const before=JSON.stringify(assignments);render();if(before!==JSON.stringify(assignments))save();};window.addEventListener('teachertiles:classeschange',onClasses);const prior=m._cleanup;m._cleanup=()=>{detach();editor?.close();window.removeEventListener('teachertiles:classeschange',onClasses);prior?.();};const deactivate=m._deactivate;m._deactivate=()=>{editor?.close();deactivate?.();};render();
}
window.TeacherTilesClassroomJobs={setup};})();

;
(()=>{'use strict';
  function setup(m){
    const eggs=m.dataset.type==='egghatching',kind=eggs?'eggHatching':'flowerPots';
    const intro=m.querySelector('.growth-import'),panel=m.querySelector('.growth-dashboard'),grid=m.querySelector('.growth-grid');
    let goalInput=m.querySelector('.growth-goal');
    const header=m.querySelector('.growth-header'),heading=m.querySelector('.growth-heading'),classLabel=m.querySelector('.growth-class');
    m.insertBefore(header,heading);header.prepend(heading);heading.after(classLabel);
    let activeClassId='',goal=5,showAll=true;const completed=new Set();
    const roster=()=>readPbisClassRosters().find(r=>r.id===activeClassId);
    const goalValue=()=>goal;
    const art=(step,done)=>{
      if(eggs)return `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="116" rx="31" ry="6" fill="#9a765219"/>${done?'<text x="60" y="94" text-anchor="middle" font-size="62">😊</text><path d="M26 97 37 104 46 97 58 106 71 99 82 106 94 98Q88 125 60 121Q32 123 26 97" fill="#f3dfb4" stroke="#c8aa7b" stroke-width="2"/>':`<path d="M60 13C35 13 19 65 23 88C28 126 95 126 98 88C101 63 84 13 60 13Z" fill="#f6e8c9" stroke="#cbb68e" stroke-width="2"/><ellipse cx="46" cy="44" rx="10" ry="18" fill="#fff8e8" transform="rotate(22 46 44)"/><g fill="#c9ac7a" opacity=".42"><circle cx="74" cy="49" r="3"/><circle cx="37" cy="84" r="2.5"/><circle cx="83" cy="85" r="4"/></g>${step?`<path d="M60 18 52 40 66 49 49 62${step>1?' 65 75 48 90':''}${step>2?' 63 104 58 120':''}M49 62 34 57${step>3?'M65 75 86 70':''}" fill="none" stroke="#977b51" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`:''}`}</svg>`;
      const h=done?58:12+step/goalValue()*43,y=92-h;
      return `<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="117" rx="35" ry="6" fill="#9a765219"/><path d="M60 94V${y}" stroke="#568c65" stroke-width="5" stroke-linecap="round"/><path d="M59 ${y+22}Q28 ${y+7} 39 ${y+29}Q50 ${y+38} 59 ${y+31}M62 ${y+13}Q91 ${y-1} 81 ${y+21}Q70 ${y+28} 62 ${y+23}" fill="#77ad78"/>${done?`<g fill="#ed9aaf">${[0,60,120,180,240,300].map(a=>`<ellipse cx="60" cy="${y-13}" rx="9" ry="15" transform="rotate(${a} 60 ${y})"/>`).join('')}<circle cx="60" cy="${y}" r="10" fill="#f3ce68"/></g>`:`<ellipse cx="60" cy="${y}" rx="6" ry="9" fill="#90bd7d"/>`}<path d="M31 88H89L81 116H39Z" fill="#c98767"/><rect x="26" y="82" width="68" height="12" rx="4" fill="#e3a889"/><path d="M44 97v12" stroke="#e8b89b" stroke-width="4" stroke-linecap="round"/></svg>`;
    };
    function render(){
      const r=roster(),focus=document.activeElement?.dataset.student;
      intro.hidden=Boolean(r);panel.hidden=!r;header.classList.toggle('has-class',Boolean(r));classLabel.hidden=!r;if(!r){grid.replaceChildren();return;}
      const names=new Set(r.students);for(const card of [...grid.children])if(!names.has(card.dataset.student))card.remove();
      m.querySelector('.growth-class').textContent=r.name;
      const progress=normalizePunchcardProgress(r[kind],r.students);
      if(!r.students.length){const empty=document.createElement('p');empty.textContent='Add students to this class to begin.';grid.append(empty)}
      for(const name of r.students){const key=starChartStudentKey(name),step=Math.min(goalValue()-1,progress.studentProgress[key]||0),done=completed.has(key),card=[...grid.children].find(c=>c.dataset.student===name)||document.createElement('button');card.type='button';card.classList.add('growth-student');card.classList.toggle('is-complete',done);card.dataset.student=name;card.setAttribute('aria-label',`${name}: ${done?'Point earned':step+' of '+goalValue()+' clicks'}, ${progress.studentPoints[key]||0} PBIS points. ${eggs?'Crack egg':'Water flower'}.`);
        const signature=goalValue()+':'+step+':'+done+':'+(progress.studentPoints[key]||0);if(card.dataset.signature===signature)continue;card.dataset.signature=signature;card.replaceChildren();
        const visual=document.createElement('span');visual.className='growth-art';visual.innerHTML=art(step,done);const label=document.createElement('strong');label.textContent=name;
        const total=progress.studentPoints[key]||0,badge=document.createElement('span');badge.className='growth-win-count';badge.textContent=String(total);badge.dataset.digits=String(total).length;badge.title=`${total} total ${total===1?'win':'wins'}`;badge.setAttribute('aria-hidden','true');
        card.append(visual,label,badge);card.onclick=()=>advance(name);if(!card.isConnected)grid.append(card);if(focus===name)card.focus({preventScroll:true});
      }
      fit();
    }
    function advance(name){const r=roster();if(!r||!r.students.includes(name))return;const progress=normalizePunchcardProgress(r[kind],r.students),key=starChartStudentKey(name);if(completed.has(key)){completed.delete(key);render();return;}const next=Math.min(goalValue()-1,progress.studentProgress[key]||0)+1;if(next>=goalValue()){progress.studentProgress[key]=0;progress.studentPoints[key]=(progress.studentPoints[key]||0)+1;completed.add(key)}else progress.studentProgress[key]=next;writeClassGrowth(r.id,kind,progress);burst(name);}
    function fit(){
      grid.classList.toggle('show-all',showAll);if(!showAll)return;
      const n=grid.children.length;if(!n)return;let cols=1,best=0;
      for(let c=1;c<=n;c++){const scale=Math.min((grid.clientWidth-8*(c-1))/c/100,(grid.clientHeight-8*(Math.ceil(n/c)-1))/Math.ceil(n/c)/120);if(scale>best){best=scale;cols=c;}}
      // Fit artwork first; preserve readable names and scroll only for unusually large rosters.
      const fits=best>=.6;
      grid.style.setProperty('--growth-cols',fits?cols:Math.max(1,Math.floor(grid.clientWidth/115)));
      grid.classList.toggle('needs-scroll',!fits);
      grid.style.setProperty('--growth-scale',Math.max(.6,Math.min(document.fullscreenElement===m?2.6:1.6,best)));
    }
    function burst(name){const card=[...grid.children].find(c=>c.dataset.student===name),art=card?.querySelector('.growth-art');if(!art)return;
      for(let i=0;i<10;i++){const p=document.createElement('i');p.className='growth-particle '+(eggs?'shell':'water');p.style.setProperty('--dx',(Math.random()*70-35)+'px');p.style.setProperty('--dy',(20+Math.random()*40)+'px');p.style.setProperty('--turn',(Math.random()*240-120)+'deg');p.style.animationDelay=i*15+'ms';art.append(p);p.addEventListener('animationend',()=>p.remove(),{once:true});}
    }
    const observer=new ResizeObserver(fit);observer.observe(grid);
    m.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    const selectClass=id=>{activeClassId=String(id||'');completed.clear();render()};
    const detach=attachClassRosterLoader(m.querySelector('.growth-loader'),(_,r)=>{selectClass(r.id);notifyBoardChanged('growth-class')});
    const reset=document.createElement('button');reset.type='button';reset.className='growth-reset';reset.textContent='Reset progress';
    reset.title=eggs?'Start current eggs over; keep earned PBIS points':'Start current flowers over; keep earned PBIS points';
    m.querySelector('.growth-header').insertBefore(reset,m.querySelector('.growth-change'));
    movePbisClassActionsToFooter(m);
    reset.onclick=()=>{const r=roster();if(!r)return;const progress=normalizePunchcardProgress(r[kind],r.students);for(const key of Object.keys(progress.studentProgress))progress.studentProgress[key]=0;completed.clear();writeClassGrowth(r.id,kind,progress);window.dispatchEvent(new CustomEvent('teachertiles:growthreset',{detail:{classId:r.id,kind}}));};
    const onReset=event=>{if(event.detail?.classId===activeClassId&&event.detail?.kind===kind){completed.clear();grid.querySelectorAll('.growth-particle').forEach(p=>p.remove());render();}};
    window.addEventListener('teachertiles:growthreset',onReset);
    m.querySelector('.growth-change').onclick=()=>{selectClass('');notifyBoardChanged('growth-class')};

    for(const [selector,key,values] of [['.tile-bg','bg',['white','cream','blue','pink','green','lavender','charcoal']],['.tile-font','font',FONT_OPTIONS],['.tile-text','text',['dark','soft','blue','rose','white','cream']]])m.querySelector(selector).onclick=()=>cycleData(m,key,values);
    const settings=m.querySelector('.tile-settings-panel')||createStandardTileSettingsPanel(m,m.dataset.type);
    settings.querySelector('strong').textContent=eggs?'Egg Hatching Settings':'Flower Pots Settings';
    if(!goalInput){const setting=document.createElement('label');setting.className='tile-setting growth-goal-setting';setting.innerHTML='<span>Clicks per Egg</span><input class="growth-goal" type="number" min="1" max="10" step="1" value="5">';settings.append(setting);goalInput=setting.querySelector('input');}
    goalInput.closest('label').classList.add('growth-goal-setting');
    goalInput.setAttribute('aria-label',eggs?'Clicks per Egg':'Waterings per Flower');
    goalInput.addEventListener('change',()=>{goal=Math.max(1,Math.min(10,Math.round(Number(goalInput.value)||5)));goalInput.value=goal;render();notifyBoardChanged('growth-goal')});
    const fitLabel=document.createElement('label');fitLabel.className='tile-setting growth-fit-setting';fitLabel.innerHTML='<span>Show All Students</span><input class="growth-show-all" type="checkbox" role="switch"><i aria-hidden="true"></i>';settings.append(fitLabel);const fitInput=fitLabel.querySelector('input');fitInput.checked=showAll;fitInput.onchange=()=>{showAll=fitInput.checked;fit();notifyBoardChanged('growth-layout')};
    window.addEventListener('teachertiles:classeschange',render);
    m._boardGetState=()=>({activeClassId,goal,showAll});m._boardSetState=s=>{showAll=s?.showAll!==false;fitInput.checked=showAll;goal=Math.max(1,Math.min(10,Math.round(Number(s?.goal)||5)));if(goalInput)goalInput.value=goal;selectClass(s?.activeClassId)};
    bindGeneratedTileSettings(m,m.querySelector('.tile-settings-toggle'),m.querySelector('.tile-settings-panel'));
    const prior=m._cleanup;m._cleanup=()=>{observer.disconnect();detach();window.removeEventListener('teachertiles:growthreset',onReset);window.removeEventListener('teachertiles:classeschange',render);prior?.()};render();
  }
  window.TeacherTilesGrowthRewards={setup};
})();

;
function setupSticky(m){if(['sticky-taped','sticky-pinned'].includes(m.dataset.tileSkin)){const fastener=document.createElement('span');fastener.className='sticky-fastener';fastener.setAttribute('aria-hidden','true');m.appendChild(fastener)}const ed=m.querySelector('.sticky-editor'),bar=m.querySelector('.sticky-toolbar'),size=m.querySelector('.sticky-font-size'),cycle=m.querySelector('.sticky-color-cycle'),font=m.querySelector('.sticky-font-cycle'),dot=cycle.querySelector('span'),colors=['yellow','pink','blue','green','lavender'],hex={yellow:'#fff2aa',pink:'#ffdbe5',blue:'#dbeeff',green:'#ddf4df',lavender:'#eadfff'};let i=Math.max(0,colors.indexOf(m.dataset.color));m.dataset.color=colors[i];dot.style.background=hex[colors[i]];bar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});bar.addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(!b)return;ed.focus();document.execCommand(b.dataset.command,false,null)});size.addEventListener('change',()=>{ed.focus();document.execCommand('fontSize',false,'7');ed.querySelectorAll('font[size="7"]').forEach(f=>{f.removeAttribute('size');f.style.fontSize=`${size.value}px`})});font.addEventListener('click',()=>cycleData(m,'font',FONT_OPTIONS));cycle.addEventListener('click',()=>{i=m._appearanceChoice?.key==='color'&&colors.includes(m._appearanceChoice.value)?colors.indexOf(m._appearanceChoice.value):(i+1)%colors.length;m.dataset.color=colors[i];dot.style.background=hex[colors[i]]})}

;
(function(){
'use strict';
const types=new Set(['thankfulturkey','thanksgivingtimer','cookafeast']);
const pies={pumpkin:{name:'Pumpkin',color:'#de8136'},apple:{name:'Apple',color:'#e6b35f'},cherry:{name:'Cherry',color:'#b93745'},blueberry:{name:'Blueberry',color:'#625293'},pecan:{name:'Pecan',color:'#a96332'},lemon:{name:'Lemon',color:'#f4d76e'}};
const svg=body=>'<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+body+'</svg>';
const whippedCream='<g class="pie-whipped-cream"><path d="M79 105Q72 94 86 88Q82 76 96 77Q107 62 113 79Q129 81 121 95Q133 107 117 114Q106 128 95 117Q78 121 79 105Z" fill="#b6854c" opacity=".2" transform="translate(0 3)"/><path d="M79 105Q72 94 86 88Q82 76 96 77Q107 62 113 79Q129 81 121 95Q133 107 117 114Q106 128 95 117Q78 121 79 105Z" fill="#fff7e4"/><path d="M86 100Q105 112 116 94M92 88Q103 95 111 82M94 113Q109 118 119 105" fill="none" stroke="#e8d8b9" stroke-width="3" stroke-linecap="round"/></g>';
function pieArt(id='pumpkin',muted=false,layer='all'){
 const pie=pies[id]||pies.pumpkin;let topping='';
 if(['apple','cherry','blueberry'].includes(id)){
  for(let i=0;i<17;i++){const a=i*2.4,r=18+((i*19)%58);topping+=`<circle cx="${100+Math.cos(a)*r}" cy="${100+Math.sin(a)*r}" r="9" fill="${id==='apple'?'#f6d798':id==='cherry'?'#e15c60':'#9281c0'}"/>`;}
  for(let x=44;x<=156;x+=28){const dy=Math.sqrt(85*85-(x-100)**2);topping+=`<path d="M${x} ${100-dy}V${100+dy}M${100-dy} ${x}H${100+dy}" stroke="#efbe73" stroke-width="9"/>`;}
 }else if(id==='pecan'){
  for(let i=0;i<24;i++){const a=i*2.4,r=20+((i*17)%54);topping+=`<g transform="translate(${100+Math.cos(a)*r} ${100+Math.sin(a)*r}) rotate(${i*49})"><ellipse rx="6" ry="13" fill="#704124" stroke="#d3985f" stroke-width="2"/><path d="M0-9V9" stroke="#b67b47" stroke-width="2"/></g>`;}
 }
 let rim='';for(let i=0;i<36;i++){const a=i*Math.PI/18,x=100+86*Math.cos(a),y=100+86*Math.sin(a);rim+=`<ellipse cx="${x}" cy="${y}" rx="7" ry="9" transform="rotate(${i*10} ${x} ${y})" fill="#e5af67" stroke="#c48b45" stroke-width="1.4"/>`;}
 const filling=`<circle cx="100" cy="100" r="84" fill="${muted?'#f6ead6':pie.color}"/><g opacity="${muted?'.22':'1'}">${topping}</g>`;
 const crust=`<path fill="#dda35b" fill-rule="evenodd" d="M100 7a93 93 0 1 1 0 186a93 93 0 1 1 0-186M100 20a80 80 0 1 0 0 160a80 80 0 1 0 0-160"/>${rim}<circle cx="100" cy="100" r="80" fill="none" stroke="#bd823f" stroke-width="4"/>`;
 return svg(layer==='filling'?filling:layer==='top'?crust+whippedCream:filling+crust+whippedCream);
}
function timerArt(m){const id=pies[m.dataset.pieFlavor]?m.dataset.pieFlavor:'pumpkin';m.dataset.pieFlavor=id;let art=m.querySelector('.pie-timer-art');if(!art){art=document.createElement('div');art.className='pie-timer-art';m.querySelector('.timer-visual')?.prepend(art);}art.innerHTML=pieArt(id,true,'filling')+'<div class="pie-timer-filled">'+pieArt(id,false,'filling')+'</div><div class="pie-timer-top">'+pieArt(id,false,'top')+'</div>';m.querySelector('.timer-stage')?.prepend(m.querySelector('.timer-readout'));}
const ns='http://www.w3.org/2000/svg';let featherArtId=0;
function turkeyArt(host,feathers=[],animate=false,onRead){
 host.innerHTML=`<svg viewBox="0 0 760 580" xmlns="${ns}" role="group" aria-label="Thankful turkey"><ellipse cx="380" cy="540" rx="94" ry="13" fill="#8e5d2a" opacity=".1"/><g class="turkey-sway"><g class="turkey-feathers"></g><g transform="translate(216.2 282.6) scale(.78)"><g class="turkey-body${animate?' is-bouncing':''}"><path d="M151 216Q112 218 114 259Q90 299 126 289Q119 321 153 304L176 258M269 216Q308 218 306 259Q330 299 294 289Q301 321 267 304L244 258" fill="#98572f"/><ellipse cx="210" cy="261" rx="73" ry="65" fill="#ce8c5b"/><ellipse cx="210" cy="278" rx="48" ry="44" fill="#dc9c69"/><path d="M152 185Q143 144 168 123Q171 97 202 100Q195 86 216 76Q204 96 231 103Q263 109 267 141Q288 155 274 190Q265 217 214 220Q163 218 152 185Z" fill="#ce8c5b"/><g class="turkey-eyes" fill="#241a17"><ellipse cx="186" cy="153" rx="5.5" ry="12"/><ellipse cx="236" cy="153" rx="5.5" ry="12"/></g><path d="M207 176Q181 179 190 204Q200 219 208 203Z" fill="#bd3030"/><path d="M194 175Q211 151 229 175L211 195Z" fill="#ffd34b"/><path d="M194 175L211 184L229 175L211 195Z" fill="#efae25"/><g fill="#edb432"><path d="M166 320Q148 300 153 322Q124 320 143 331Q154 338 177 333Q190 329 178 321Q186 302 175 311Z"/><path d="M254 320Q272 300 267 322Q296 320 277 331Q266 338 243 333Q230 329 242 321Q234 302 245 311Z"/></g></g></g></g></svg>`;
 const extent={left:286,top:342,right:474,bottom:545};
 const fan=host.querySelector('.turkey-feathers'),artId=++featherArtId,colors=['#e8a749','#e47e3f','#bd5a3c','#d4b44e','#d18b55','#a6ad62'];
 // Start at the front. New tiers grow behind the earlier feathers.
 feathers.map((label,i)=>({label,i})).reverse().forEach(({label,i})=>{
  // Alternate seven/eight centered feathers so full rows sit between their neighbors.
  // A 70-degree limit keeps even the outermost feathers pointing above the feet.
  const row=i<7?0:i<15?1:i<22?2:3,start=[0,7,15,22][row],capacity=row%2?8:7;
  const count=Math.min(capacity,feathers.length-start),column=i-start;
  const fullness=(Math.min(7,feathers.length)-1)/6,step=row?20:30-10*fullness;
  const angle=(column-(count-1)/2)*step,length=270+40*fullness+row*110,labelInset=55,labelLength=68;
  // Keep broad, rounded feathers at every count; spacing and staggered tiers make room for captions.
  const widthScale=1.3+row*.15;
  const radians=angle*Math.PI/180,halfWidth=48*widthScale;
  for(const x of [-halfWidth,halfWidth])for(const y of [-length,8]){const px=380+x*Math.cos(radians)-y*Math.sin(radians),py=480+x*Math.sin(radians)+y*Math.cos(radians);extent.left=Math.min(extent.left,px);extent.right=Math.max(extent.right,px);extent.top=Math.min(extent.top,py);extent.bottom=Math.max(extent.bottom,py);}
  const g=document.createElementNS(ns,'g');g.setAttribute('transform',`translate(380 480) rotate(${angle})`);g.dataset.featherRow=String(row);
  const inner=document.createElementNS(ns,'g');if(animate&&i===feathers.length-1)inner.classList.add('turkey-feather-new');
  inner.innerHTML=`<path d="M0 8C-12-55-48-${length-110}-40-${length-60}C-36-${length-20}-15-${length} 0-${length}C15-${length} 36-${length-20} 40-${length-60}C48-${length-110} 12-55 0 8Z" fill="${colors[i%colors.length]}" stroke="#fff5df" stroke-width="3"/><path d="M0-8V-${length-20}" stroke="#7b452c" stroke-width="1.5" opacity=".16"/>`;
  inner.firstElementChild.setAttribute('transform',`scale(${widthScale},1)`);
  const text=document.createElementNS(ns,'text');text.setAttribute('transform',`translate(0 ${-length+labelInset}) rotate(${angle<0?90:-90})`);text.setAttribute('text-anchor','middle');text.setAttribute('fill','#352116');text.setAttribute('font-family','Inter, sans-serif');text.setAttribute('font-weight','800');text.setAttribute('font-size','22');text.setAttribute('stroke','#fff4da');text.setAttribute('stroke-width','2.5');text.setAttribute('paint-order','stroke');text.setAttribute('stroke-linejoin','round');
  const visible=[label.length>12?label.slice(0,11).trimEnd()+'…':label];
  visible.forEach((line,j)=>{const t=document.createElementNS(ns,'tspan');t.setAttribute('x','0');t.setAttribute('y',String((j-(visible.length-1)/2)*21+6));if(line.length>5){t.setAttribute('textLength',String(labelLength));t.setAttribute('lengthAdjust','spacingAndGlyphs');}t.textContent=line;text.append(t);});
  const clip=document.createElementNS(ns,'clipPath');clip.id=`turkey-feather-${artId}-${i}`;clip.append(inner.firstElementChild.cloneNode());const defs=document.createElementNS(ns,'defs');defs.append(clip);inner.prepend(defs);const caption=document.createElementNS(ns,'g');caption.setAttribute('clip-path',`url(#${clip.id})`);caption.classList.add('turkey-feather-label');caption.append(text);inner.append(caption);
  const title=document.createElementNS(ns,'title');title.textContent=label;inner.append(title);g.append(inner);fan.append(g);
  if(onRead){g.dataset.featherIndex=String(i);g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label','Read feather: '+label);g.addEventListener('pointerdown',e=>e.stopPropagation());g.addEventListener('click',e=>{e.stopPropagation();onRead(label,colors[i%colors.length],g,angle);});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onRead(label,colors[i%colors.length],g,angle);}});}
 });
 // Crop to the growing fan: the featherless turkey fills the tile, then makes room naturally.
 const pad=22;host.querySelector('svg').setAttribute('viewBox',`${extent.left-pad} ${extent.top-pad} ${extent.right-extent.left+pad*2} ${extent.bottom-extent.top+pad*2}`);
}
function setupTurkey(m){
 let feathers=[];const host=m.querySelector('.thankful-turkey-art'),form=m.querySelector('.thankful-turkey-form'),input=form.querySelector('input'),message=m.querySelector('.thankful-turkey-message');
 const render=(animate=false)=>{closeFeather();turkeyArt(host,feathers,animate,openFeather);message.textContent=feathers.length?`${feathers.length} thankful ${feathers.length===1?'feather':'feathers'}`:'What are you thankful for?';input.disabled=feathers.length>=30;form.querySelector('button').disabled=input.disabled;input.placeholder=input.disabled?'A full heart! Undo or reset to add more.':'I’m thankful for…';m.querySelector('[data-turkey-undo]').disabled=!feathers.length;};
 let returnFeather=null,readerResize=null;
 const closeFeather=(restoreFocus=false)=>{readerResize?.disconnect();readerResize=null;host.querySelector('.thankful-feather-reader')?.remove();if(restoreFocus&&returnFeather?.isConnected)returnFeather.focus({preventScroll:true});returnFeather=null;};
 function openFeather(label,color,source,angle){
  closeFeather();returnFeather=source;
  const reader=document.createElement('div');reader.className='thankful-feather-reader';reader.setAttribute('role','dialog');reader.setAttribute('aria-label','Thankful feather');
  reader.innerHTML=`<div class="thankful-feather-card"><svg viewBox="0 0 630 240" preserveAspectRatio="none" aria-hidden="true"><path d="M24 120C80 70 170 22 320 25C460 12 550 52 606 120C550 188 460 228 320 215C170 218 80 170 24 120Z" fill="${color}" stroke="#fff5df" stroke-width="5"/><path d="M30 120H580" stroke="#7b452c" stroke-width="2" opacity=".13"/></svg><p></p></div><button type="button" aria-label="Return feather to turkey">×</button>`;
  reader.querySelector('p').textContent=label;host.append(reader);reader.addEventListener('pointerdown',e=>e.stopPropagation());reader.addEventListener('click',e=>{if(e.target===reader)closeFeather(true);});reader.querySelector('button').onclick=()=>closeFeather(true);
  const card=reader.querySelector('.thankful-feather-card'),from=source.getBoundingClientRect(),to=card.getBoundingClientRect();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate([{transform:`translate(${from.left+from.width/2-to.left-to.width/2}px,${from.top+from.height/2-to.top-to.height/2}px) rotate(${angle+(angle<0?90:-90)}deg) scale(.35)`},{transform:'translate(0,0) rotate(0) scale(1)'}],{duration:430,easing:'cubic-bezier(.2,.8,.2,1)'});
  const text=reader.querySelector('p');const fit=()=>{let size=Math.min(80,card.clientWidth*.13);text.style.fontSize=size+'px';while(size>24&&(text.scrollHeight>text.clientHeight+1||text.scrollWidth>text.clientWidth+1)){size-=2;text.style.fontSize=size+'px';}};readerResize=new ResizeObserver(fit);readerResize.observe(card);fit();
  reader.querySelector('button').focus({preventScroll:true});
 }
 const outsideFeather=e=>{if(!host.querySelector('.thankful-feather-reader')?.contains(e.target)&&!e.target.closest?.('[data-feather-index]'))closeFeather();};
 const escapeFeather=e=>{if(e.key==='Escape'&&host.querySelector('.thankful-feather-reader')){e.stopPropagation();closeFeather(true);}};
 document.addEventListener('pointerdown',outsideFeather);document.addEventListener('keydown',escapeFeather,true);
 const cleanup=m._cleanup;m._cleanup=()=>{document.removeEventListener('pointerdown',outsideFeather);document.removeEventListener('keydown',escapeFeather,true);closeFeather();cleanup?.();};
 form.addEventListener('submit',e=>{e.preventDefault();const value=input.value.trim().slice(0,60);if(!value||feathers.length>=30)return;feathers.push(value);input.value='';render(true);notifyBoardChanged('thankful-feather');});
 m.querySelector('[data-turkey-undo]').onclick=()=>{feathers.pop();render();notifyBoardChanged('thankful-undo');};m.querySelector('[data-turkey-reset]').onclick=()=>{feathers=[];render();notifyBoardChanged('thankful-reset');};
 m._boardGetState=()=>({feathers:[...feathers],title:m.querySelector('.thanksgiving-heading').textContent});m._boardSetState=s=>{if(typeof s?.title==='string')m.querySelector('.thanksgiving-heading').textContent=s.title;feathers=Array.isArray(s?.feathers)?s.feathers.filter(v=>typeof v==='string').map(v=>v.trim().slice(0,60)).filter(Boolean).slice(0,30):[];render();};render();
}
const dishes=[{id:'turkey-dinner',name:'Roast turkey',box:'100 310 880 500'},{id:'mashed-potatoes',name:'Mashed potatoes',box:'100 240 890 610'},{id:'stuffing',name:'Stuffing',box:'130 280 825 520'},{id:'pie',name:'Freshly baked pie',box:'125 290 825 480'}];
const ovenArt=`<svg viewBox="0 0 320 300" xmlns="${ns}" aria-hidden="true"><ellipse cx="160" cy="280" rx="126" ry="12" fill="#704029" opacity=".12"/><rect x="51" y="250" width="24" height="30" rx="5" fill="#81543e"/><rect x="245" y="250" width="24" height="30" rx="5" fill="#81543e"/><rect x="35" y="28" width="250" height="239" rx="22" fill="#c57c52"/><rect x="35" y="22" width="250" height="230" rx="20" fill="#f4dfbc" stroke="#b77f53" stroke-width="3"/><rect x="34" y="21" width="252" height="12" rx="6" fill="#84523c"/><rect x="48" y="43" width="224" height="49" rx="10" fill="#e7bf8b"/><g fill="#faf0d9" stroke="#b77f53" stroke-width="3"><circle cx="72" cy="67" r="13"/><circle cx="248" cy="67" r="13"/></g><path d="M72 58V65M248 58V65" stroke="#81543e" stroke-width="3" stroke-linecap="round"/><rect x="110" y="52" width="100" height="29" rx="6" fill="#4d4335"/><text x="160" y="72" text-anchor="middle" font-family="monospace" font-size="15" fill="#ffe3a2">BAKE</text><rect x="51" y="106" width="218" height="130" rx="13" fill="#382b28"/><rect class="feast-oven-glow" x="61" y="115" width="198" height="111" rx="8" fill="#eda14a"/><path d="M64 191H256M64 205H256" stroke="#a69b86" stroke-width="3"/><g class="feast-oven-door"><rect x="51" y="103" width="218" height="133" rx="13" fill="#d5aa7b" stroke="#ae794e" stroke-width="3"/><rect class="feast-window" x="67" y="132" width="186" height="87" rx="9" fill="#44362e"/><path class="feast-heating-coil" d="M81 201h20l8-7 12 10 12-10 12 10 12-10 12 10 12-10 12 10 12-10 8 7h20" fill="none" stroke="#ffad3e" stroke-width="3" stroke-linecap="round"/><circle class="feast-interior-light" cx="234" cy="145" r="6" fill="#fff5be"/><path d="M77 140H239L77 198Z" fill="#fce8bb" opacity=".1"/><rect x="80" y="113" width="160" height="8" rx="4" fill="#83533c"/><path d="M89 112H231" stroke="#fff4da" stroke-width="2" opacity=".6"/></g></svg>`;
function dishArt(id,base){const dish=dishes.find(d=>d.id===id);return dish?`<svg viewBox="${dish.box}" xmlns="${ns}" role="img" aria-label="${dish.name}"><image href="${base?new URL(`tiles/thanksgiving/assets/${dish.id}.png`,base).href:`tiles/thanksgiving/assets/${dish.id}.png`}" width="1080" height="1080"/></svg>`:'';}
function renderFeast(m,id,base){const container=m.querySelector('.feast-dish');if(container.dataset.dish!==id){container.innerHTML=dishArt(id,base);container.dataset.dish=id;}const dish=dishes.find(d=>d.id===id);m.querySelector('.feast-caption').textContent=dish?dish.name+' is ready!':m.classList.contains('is-cooking')?'Something delicious is on the way…':'Set an end time. Let’s cook!';}
function setupFeast(m){
 m.querySelector('.feast-oven').innerHTML=ovenArt;let dish='',restoring=false;
 setupProgressBar(m,{onRender:({running,completed})=>{m.classList.toggle('is-cooking',running&&!completed);if(!completed)dish='';renderFeast(m,dish);},onFinish:()=>{if(!restoring||!dish){dish=dishes[Math.floor(Math.random()*dishes.length)].id;renderFeast(m,dish);}if(!restoring)notifyBoardChanged('feast-ready');}});
 const get=m._boardGetState,set=m._boardSetState;m._boardGetState=()=>({...get(),dish});m._boardSetState=s=>{restoring=true;dish=dishes.some(d=>d.id===s?.dish)?s.dish:'';try{set({...s,orientation:'horizontal'});if(s?.completed&&!dish)dish=dishes[0].id;renderFeast(m,dish);}finally{restoring=false;}};
}
function preview(m,state,base){if(state.type==='thanksgivingtimer')timerArt(m);if(state.type==='thankfulturkey'){turkeyArt(m.querySelector('.thankful-turkey-art'),(state.special?.feathers||[]).slice(0,30));m.querySelector('.thanksgiving-heading').classList.toggle('tile-heading-hidden',m.dataset.tileHeadingHidden!=='false');}if(state.type==='cookafeast')m.querySelector('.progress-bar-title').classList.toggle('tile-heading-hidden',m.dataset.tileHeadingHidden==='true');if(state.type==='cookafeast'){m.querySelector('.feast-oven').innerHTML=ovenArt;m.classList.toggle('is-complete',!!state.special?.completed);renderFeast(m,state.special?.completed?state.special.dish:'',base);m.querySelector('.progress-bar-fill').style.width=state.special?.completed?'100%':'0';}}
window.TeacherTilesThanksgiving={types,pies,pieArt,timerArt,setupTurkey,setupFeast,preview};
})();

;
(() => {
  const message = 'ClassConnect is for subscribers only at this time. This is subject to change in the future!';
  const types = new Set(['wordcloud', 'respond', 'livepolls', 'moodcheckin']);
  // The host's subscription authorizes everyone inside an admitted classroom board.
  const allowed = () => Boolean(window.ClassConnectPolicy || window.TeacherTilesHalloween?.hasAccess());
  const request = () => window.TeacherTilesHalloween.requestAccess('ClassConnect', message);
  function requireAccess() {
    if (allowed()) return true;
    request();
    return false;
  }
  window.TeacherTilesConnectAccess = {allowed, types, requireAccess, request};
  function intercept(event) {
    if(event.type==='keydown' && event.key!==' ' && event.key!=='Enter')return;
    if (!event.target.closest?.('[data-connect-perk]') || allowed()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(!event.repeat)request();
  }
  window.addEventListener('click',intercept,true);
  window.addEventListener('keydown',intercept,true);
})();
