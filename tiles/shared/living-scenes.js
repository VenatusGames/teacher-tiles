/* Scenery plates are loaded only when selected; all movement is composited live. */
(()=>{'use strict';
 const W=1600,H=900,TAU=Math.PI*2,cache=new Map();
 const names=['fireplace','campfire','fireflies','christmas-tree'];
 const assetRoot=new URL('../../assets/themes/scenes/',document.currentScript.src);
 const random=i=>{const v=Math.sin(i*127.1+47.3)*43758.5453;return v-Math.floor(v)};
 let flames=null,flameTried=false;
 const flameComposite=document.createElement('canvas');flameComposite.width=flameComposite.height=384;const flameContext=flameComposite.getContext('2d');
 const fireRegions={fireplace:{x:810,y:776,w:1050,h:710,logTop:540},campfire:{x:800,y:761,w:321,h:330,logTop:635},'christmas-tree':{x:668,y:647,w:246,h:223,logTop:533}};
 function glowSprite(color){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),gradient=g.createRadialGradient(48,48,0,48,48,48);gradient.addColorStop(0,color);gradient.addColorStop(.12,color);gradient.addColorStop(.4,color.replace('1)', '.15)'));gradient.addColorStop(1,color.replace('1)', '0)'));g.fillStyle=gradient;g.fillRect(0,0,96,96);return c}
 const gold=glowSprite('rgba(255,192,54,1)'),warm=glowSprite('rgba(255,120,24,1)'),mist=glowSprite('rgba(165,178,190,1)');
 function sprite(g,source,x,y,r,alpha=1){g.globalAlpha=alpha;g.drawImage(source,x-r,y-r,r*2,r*2);g.globalAlpha=1}
 function frame(g,w,h,theme,paint){
  g.save();
  const scale=Math.max(w/W,h/H);
  // Keep the fire and tree together where possible. On a phone focus on the tree.
  const narrow=Math.min(1,Math.max(0,(970-w/scale)/436));
  const focus=theme==='christmas-tree'?981+290*narrow:theme==='fireflies'?800+91*narrow:W/2;
  const x=Math.min(0,Math.max(w-W*scale,w/2-focus*scale));
  const y=(h-H*scale)*(theme==='campfire' ? .74 : theme==='christmas-tree' ? .53 : .5);
  g.translate(x,y);g.scale(scale,scale);paint();g.restore();
 }
 // Highlights on individual bulbs, in the same coordinates as the cabin.
 const bulbs=[
  [1273,39],[1254,89],[1304,115],[1284,158],[1330,212],[1274,257],[1194,283],
  [1319,288],[1382,289],[1324,324],[1234,346],[1385,405],[1423,414],[1186,426],
  [1265,430],[1328,439],[1416,453],[1166,496],[1351,502],[1262,510],[1144,556],
  [1092,559],[1465,560],[1423,576],[1224,596],[1309,605],[1169,608]
 ];
 function prepare(theme){
  if(!names.includes(theme))return Promise.resolve();
  if(cache.has(theme))return cache.get(theme).promise;
  // Keep at most two decoded background plates in memory.
  if(cache.size>=2){const key=cache.keys().next().value;cache.delete(key)}
  const image=new Image(),entry={image,ready:false};cache.set(theme,entry);image.src=new URL(theme+'.webp'+(theme==='fireplace'?'':'?v=scenes-2'),assetRoot).href;
  entry.promise=image.decode().then(()=>{entry.ready=true;if(fireRegions[theme])entry.mask=logMask(image,fireRegions[theme],theme);}).catch(()=>{entry.failed=true});return entry.promise;
 }
 function paint(g,w,h,theme){
  const entry=cache.get(theme);g.fillStyle=theme==='christmas-tree'?'#302014':theme==='fireplace'?'#231008':'#07151d';g.fillRect(0,0,w,h);
  if(entry?.ready)frame(g,w,h,theme,()=>g.drawImage(entry.image,0,0,W,H));
 }
 function logMask(image,region,theme){
  const c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d',{willReadFrequently:true}),sx=image.naturalWidth/W,sy=image.naturalHeight/H;
  g.drawImage(image,(region.x-region.w/2)*sx,(region.y-region.h)*sy,region.w*sx,region.h*sy,0,0,384,384);
  const pixels=g.getImageData(0,0,384,384);
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){const i=(y*384+x)*4,yy=region.y-region.h+y/384*region.h,xx=region.x-region.w/2+x/384*region.w;let top=region.logTop;if(theme==='campfire')top+=Math.abs(xx-796)*.68;else if(theme==='christmas-tree')top+=Math.abs(xx-646)*.25;else top=xx<665?535+Math.max(0,xx-235)*.36:xx>915?574+(xx-915)*.37:684;const fade=Math.max(0,Math.min(1,(yy-top)/14));const light=pixels.data[i]*.3+pixels.data[i+1]*.6+pixels.data[i+2]*.1;pixels.data[i+3]=Math.max(0,Math.min(1,(95-light)/55))*fade*255;}
  g.putImageData(pixels,0,0);return c;
 }
 function flamesAt(g,t,theme){
  if(!flameTried){flameTried=true;flames=window.TeacherTilesFlameRenderer?.()}
  const texture=flames?.draw(theme==='christmas-tree'?t*.87+1.2:t,theme!=='fireplace'),region=fireRegions[theme],entry=cache.get(theme);
  if(texture){
   flameContext.clearRect(0,0,384,384);flameContext.globalCompositeOperation='source-over';flameContext.drawImage(texture,0,0,384,384);
   if(entry.mask){flameContext.globalCompositeOperation='destination-out';flameContext.drawImage(entry.mask,0,0);flameContext.globalCompositeOperation='source-over'}
   g.save();g.globalCompositeOperation='screen';g.drawImage(flameComposite,region.x-region.w/2,region.y-region.h,region.w,region.h);g.restore();
  }
 }
 function emberDrift(g,t,x,y,width,height,count){
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<count;i++){const age=(t*(.12+random(i+19)*.17)+random(i+93))%1,xx=x+(random(i+314)-.5)*width+Math.sin(age*9+i)*height*.065,yy=y-age*height;const a=Math.sin(age*Math.PI)*(1-age)*.7;const r=.45+random(i+91)*.8;sprite(g,warm,xx,yy,r*3,a);g.fillStyle=`rgba(255,206,109,${a})`;g.fillRect(xx,yy,r,r*(1.4+age))}
  g.restore();
 }
 function campLight(g,t){
  // The two trunks catch reflected firelight. The clearing and the sky stay still.
  const flutter=.52+.24*Math.sin(t*4.4)+.17*Math.cos(t*3)+.07*Math.sin(t*9.2);
  g.save();g.globalCompositeOperation='screen';
  g.save();g.scale(.50,1);
  sprite(g,warm,270,448,369,.16*flutter);
  sprite(g,warm,2970,390,391,.115*flutter);
  g.restore();
  g.save();g.scale(1,.36);sprite(g,warm,800,2048,638,.12*flutter);g.restore();
  sprite(g,warm,800,696,390,.065+.085*flutter);
  // A thin plume dissipates as it rises and catches the breeze.
  for(let i=0;i<15;i++){
   const p=(t*.108+i/15)%1,x=800+Math.sin(6*p-t*.47)*22+p*p*101;
   sprite(g,mist,x,627-p*418,40+121*p,.024*Math.sin(Math.PI*p));
  }
  g.restore();
 }
 function relight(g,t,x,y,r){g.save();g.globalCompositeOperation='screen';sprite(g,warm,x,y,r,.035+Math.sin(t*3.7)*.008+Math.sin(t*6.3+1)*.005);g.restore()}
 const insectGlow=glowSprite('rgba(214,255,82,1)');
 function insects(g,t){
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<134;i++){
   const depth=random(i+782),rate=.22+random(i+32)*.32,d=depth*depth;
   const x=random(i+207)*W+Math.sin(t*rate+i*2.1)*(18+d*54)+Math.cos(t*.23+i*21)*23;
   const y=325+random(i+623)*385+d*115+Math.sin(t*rate*.79+i*3.9)*(10+d*32)+Math.sin(t*1.22+i)*5;
   // Each insect has its own flash period, with short attacks and longer tails.
   const age=(t*(.13+random(i+423)*.21)+random(i+101))%1;
   const flash=Math.sin(Math.PI*Math.min(1,age*1.65))**2*(1-age);
   if(flash<.005)continue;
   const alpha=flash*(.86+.47*depth),r=1+2.55*d;
   sprite(g,insectGlow,x,y,r*8.5,alpha*.51);
   sprite(g,gold,x,y,r*3.8,alpha*.94);
   g.fillStyle=`rgba(255,255,181,${alpha})`;
   g.beginPath();g.ellipse(x,y,r,r*.78,Math.sin(t*.4+i),0,TAU);g.fill();
  }
  g.restore();
 }
 function cabin(g,t){
  // Snow falls outside the glass and disappears behind the sash and wooden muntins.
  g.save();g.beginPath();
  for(const x of [82,203]){g.rect(x,145,104,129);g.rect(x,298,104,137)}
  g.clip();g.fillStyle='#e8f6ff';
  for(let i=0;i<68;i++){
   const depth=random(i+26),p=(random(i)+t*(.058+.101*depth))%1;
   const x=65+random(i+117)*260+Math.sin(t*.53+i)*10-p*20;
   g.globalAlpha=.32+.52*depth;g.beginPath();g.arc(x,137+p*307,.7+depth*1.53,0,TAU);g.fill();
  }
  g.restore();
  g.save();g.globalCompositeOperation='screen';
  bulbs.forEach(([x,y],i)=>{
   const phase=random(i+201),pulse=(.5+.5*Math.sin(t*(.65+phase)+phase*TAU-y*.008))**3;
   sprite(g,gold,x,y,22+25*pulse,.045+pulse*.57);
   sprite(g,gold,x,y,9,pulse*.8);
  });
  g.restore();
 }
 function draw(g,w,h,theme,t){
  if(!cache.get(theme)?.ready)return;
  frame(g,w,h,theme,()=>{
   if(theme==='fireflies'){
    const moving=window.TeacherTilesForestMotion?.()?.draw(cache.get(theme).image,t,theme);
    if(moving)g.drawImage(moving,0,0,W,H);
   }
   if(theme==='fireplace'){
    relight(g,t,800,660,1100);flamesAt(g,t,theme);emberDrift(g,t,805,730,690,540,27);
   }else if(theme==='campfire'){
    campLight(g,t);
    flamesAt(g,t,theme);emberDrift(g,t,800,688,128,304,19);
   }else if(theme==='fireflies')insects(g,t);
   else{
    flamesAt(g,t,theme);emberDrift(g,t,665,606,166,157,12);
    relight(g,t,660,558,480);cabin(g,t);
   }
  });
 }
 window.TeacherTilesLivingScenes={names,prepare,paint,draw,ready:theme=>Boolean(cache.get(theme)?.ready)};
})();
