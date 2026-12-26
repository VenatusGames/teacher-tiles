/* Scenery plates are loaded only when selected; all movement is composited live. */
(()=>{'use strict';
 const W=1600,H=900,TAU=Math.PI*2,cache=new Map();
 const names=['fireplace','campfire','fireflies','christmas-tree'];
 const assetRoot=new URL('../../assets/themes/scenes/',document.currentScript.src);
 const random=i=>{const v=Math.sin(i*127.1+47.3)*43758.5453;return v-Math.floor(v)};
 let flames=null,flameTried=false;
 const flameComposite=document.createElement('canvas');flameComposite.width=flameComposite.height=384;const flameContext=flameComposite.getContext('2d');
 const fireRegions={fireplace:{x:810,y:776,w:1050,h:710,logTop:540},campfire:{x:812,y:721,w:370,h:330,logTop:607}};
 function glowSprite(color){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),gradient=g.createRadialGradient(48,48,0,48,48,48);gradient.addColorStop(0,color);gradient.addColorStop(.12,color);gradient.addColorStop(.4,color.replace('1)', '.15)'));gradient.addColorStop(1,color.replace('1)', '0)'));g.fillStyle=gradient;g.fillRect(0,0,96,96);return c}
 const gold=glowSprite('rgba(255,192,54,1)'),warm=glowSprite('rgba(255,120,24,1)'),mist=glowSprite('rgba(165,178,190,1)');
 function sprite(g,source,x,y,r,alpha=1){g.globalAlpha=alpha;g.drawImage(source,x-r,y-r,r*2,r*2);g.globalAlpha=1}
 function frame(g,w,h,theme,paint){
  g.save();
  const scale=Math.max(w/W,h/H);
  // Keep the fire and tree together where possible. On a phone focus on the tree.
  const narrow=Math.min(1,Math.max(0,(970-w/scale)/436));
  const focus=theme==='christmas-tree'?779+256*narrow:theme==='fireflies'?800+91*narrow:W/2;
  const x=Math.min(0,Math.max(w-W*scale,w/2-focus*scale));
  const y=(h-H*scale)*(theme==='campfire' ? .74 : theme==='christmas-tree' ? .53 : .5);
  g.translate(x,y);g.scale(scale,scale);paint();g.restore();
 }
 // Highlights on individual bulbs, in the same coordinates as the cabin.
 const bulbs=[
  [1019,106],[1060,124],[984,124],[950,185],[1002,187],[1081,207],[1020,230],
  [1081,252],[926,269],[969,272],[1124,299],[962,322],[1085,322],[903,342],
  [1126,348],[1167,359],[1006,399],[913,405],[1088,419],[1128,423],[842,423],
  [1235,454],[952,457],[832,468],[1052,477],[1091,482],[1166,486],[968,499],
  [878,509],[1022,512],[1246,525],[1086,561],[1302,561],[1246,567],[978,571],
  [936,592],[799,592],[1019,608],[1311,616],[784,630],[1207,641],[1067,643],
  [956,667],[1029,669],[1173,683],[1310,688],[1270,689],[1103,699],[754,702],
  [1009,704]
 ];
 function prepare(theme){
  if(!names.includes(theme))return Promise.resolve();
  if(cache.has(theme))return cache.get(theme).promise;
  // Keep at most two decoded background plates in memory.
  if(cache.size>=2){const key=cache.keys().next().value;cache.delete(key)}
  const image=new Image(),entry={image,ready:false};cache.set(theme,entry);image.src=new URL(theme+'.webp'+(theme==='fireplace'?'':'?v=photographs-3'),assetRoot).href;
  entry.promise=image.decode().then(()=>{
   if(theme==='christmas-tree')entry.layers=cabinMasks(image);
   else if(fireRegions[theme])entry.mask=logMask(image,fireRegions[theme],theme);
   entry.ready=true;
  }).catch(()=>{entry.failed=true});
  return entry.promise;
 }
 function paint(g,w,h,theme){
  const entry=cache.get(theme);g.fillStyle=theme==='christmas-tree'?'#302014':theme==='fireplace'?'#231008':'#07151d';g.fillRect(0,0,w,h);
  if(entry?.ready)frame(g,w,h,theme,()=>g.drawImage(entry.image,0,0,W,H));
 }
 function logMask(image,region,theme){
  const c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d',{willReadFrequently:true}),sx=image.naturalWidth/W,sy=image.naturalHeight/H;
  g.drawImage(image,(region.x-region.w/2)*sx,(region.y-region.h)*sy,region.w*sx,region.h*sy,0,0,384,384);
  const pixels=g.getImageData(0,0,384,384);
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){
   const i=(y*384+x)*4,yy=region.y-region.h+y/384*region.h,xx=region.x-region.w/2+x/384*region.w;
   const light=pixels.data[i]*.3+pixels.data[i+1]*.6+pixels.data[i+2]*.1;
   const top=theme==='campfire'?region.logTop+(xx-746)*.17:
      xx<665?535+Math.max(0,xx-235)*.36:xx>915?574+(xx-915)*.37:684;
   const fade=Math.max(0,Math.min(1,(yy-top)/14));
   pixels.data[i+3]=Math.max(0,Math.min(1,(95-light)/55))*fade*255;
  }
  g.putImageData(pixels,0,0);return c;
 }
 function flameTexture(t,wood){
  if(!flameTried){flameTried=true;flames=window.TeacherTilesFlameRenderer?.()}
  return flames?.draw(t,wood);
 }
 function flamesAt(g,t,theme){
  const texture=flameTexture(t,theme!=='fireplace'),region=fireRegions[theme],entry=cache.get(theme);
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
  const flutter=.5+.215*Math.cos(t*3.09)+.155*Math.sin(t*3.86)+.075*Math.cos(t*8.67)+.05*Math.sin(t*12.23);
  g.save();g.globalCompositeOperation='screen';
  g.save();g.scale(.50,1);
  sprite(g,warm,788,443,368,.132*flutter);
  sprite(g,warm,2186,399,347,.115*flutter);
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
   const clock=t*(.15+random(i+423)*.24)+random(i+101);
   const cycle=Math.floor(clock);
   const start=random(i*17+cycle*31)*.27,duration=.37+.33*random(i+cycle*11);
   const age=Math.max(0,Math.min(1,(clock-cycle-start)/duration));
   const flash=Math.sin(Math.PI*age)**2*(1-age*.72);
   if(flash<.005)continue;
   const alpha=flash*(.86+.47*depth),r=1+2.55*d;
   sprite(g,insectGlow,x,y,r*8.5,alpha*.51);
   sprite(g,gold,x,y,r*3.8,alpha*.94);
   g.fillStyle=`rgba(255,255,181,${alpha})`;
   g.beginPath();g.ellipse(x,y,r,r*.78,Math.sin(t*.4+i),0,TAU);g.fill();
  }
  g.restore();
 }
 // Keep foreground objects from the photo intact. Only the two small moving
 // regions need offscreen buffers. Their mattes are built once at image decode.
 function cabinLayer(image,x,y,w,h,outline,visible){
  const canvas=document.createElement('canvas'),matte=document.createElement('canvas');
  const scale=image.naturalWidth/W;
  canvas.width=matte.width=Math.round(w*scale);
  canvas.height=matte.height=Math.round(h*scale);
  const ctx=matte.getContext('2d',{willReadFrequently:true});
  ctx.scale(scale,scale);ctx.translate(-x,-y);
  ctx.clip(new Path2D(outline));
  ctx.drawImage(image,0,0,W,H);
  const pixels=ctx.getImageData(0,0,matte.width,matte.height),p=pixels.data;
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue;
   const px=x+(i/4%matte.width)/scale,py=y+Math.floor(i/4/matte.width)/scale;
   p[i+3]*=Math.max(0,Math.min(1,visible(px,py,p[i],p[i+1],p[i+2])));
  }
  ctx.putImageData(pixels,0,0);
  return {x,y,w,h,canvas,matte,scale,ctx:canvas.getContext('2d')};
 }
 function cabinMasks(image){
  // The blind slopes down to the right. Use the cool light through the
  // panes to pick out gaps between individual needles, ornaments and lights.
  const glass=cabinLayer(image,720,260,160,240,
   'M724 270 L739 272 737 455 732 456 722 431 Z M747 272 L860 284 860 347 825 385 798 419 758 446 743 486 Z M868 287 L875 288 875 309 868 313 Z',
   (x,y,r,g,b)=>Math.min((b-r-5)/24,(b-g+2)/16));
  // Coordinates follow the arched firebox and its three brass crossbars.
  const hearth=cabinLayer(image,66,370,200,306,
   'M76 376 Q198 371 260 435 L249 663 242 663 238 631 154 630 151 664 78 664 84 607 82 559 89 558 86 533 70 503 Z',
   (x,y,r,g)=>{
    const rail=Math.min(Math.abs(y-427-x*.06),Math.abs(y-515-x*.027),Math.abs(y-602-x*.009));
    const scroll=Math.abs(x-(118-(y-429)*.075));
    if(rail<5.4||rail<19&&scroll<9)return 0;
    // Retain the photographed logs, reflections and fine ironwork on the glass.
    return Math.min((rail-5.4)*.7,(82-r)/43,(63-g)/36);
   });
  return {glass,hearth};
 }
 function composite(g,layer,draw){
  const {x,y,w,h,canvas,ctx,matte,scale}=layer;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();ctx.scale(scale,scale);ctx.translate(-x,-y);
  draw(ctx);
  ctx.restore();
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(matte,0,0);
  ctx.globalCompositeOperation='source-over';
  g.save();g.globalCompositeOperation='screen';
  g.drawImage(canvas,x,y,w,h);g.restore();
 }
 function windowSnow(ctx,t){
  ctx.fillStyle='#eef7ff';
  for(let i=0;i<52;i++){
   const depth=random(i+26),p=(random(i)+t*(.056+.115*depth))%1;
   const x=716+random(i+117)*183+Math.sin(t*.61+i)*7-p*18;
   const y=253+p*254,r=.9+depth*1.52;
   ctx.globalAlpha=.48+.38*depth;
   ctx.beginPath();ctx.ellipse(x,y,r*(.55+.3*random(i+71)),r,i+Math.sin(t+i),0,TAU);ctx.fill();
  }
 }
 function cabinFire(ctx,t){
  const flicker=.065*Math.cos(t*4.51)+.034*Math.sin(t*7.2)+.02*Math.cos(t*13.78);
  const texture=flameTexture(t*1.21,true);
  sprite(ctx,warm,175,566,156,.31+flicker);
  ctx.save();ctx.translate(168,607);ctx.scale(1,.43);
  sprite(ctx,warm,0,0,129,.68+flicker);
  ctx.restore();
  // The fire sits down in the grate. Let the separate plumes curl towards
  // each other without creating a broad, level flame above the logs.
  if(texture){
   for(const [x,y,w,h,slope,opacity] of hearthPlumes){
    const height=h*(.93+.14*Math.sin(t*2+x)+.076*Math.cos(t*4.78+x*.45));
    ctx.save();ctx.translate(x,y);
    ctx.transform(Math.sign(slope),0,slope+.06*Math.cos(t*3.1+x),1,0,0);
    ctx.globalAlpha=opacity+flicker;
    ctx.drawImage(texture,-w/2,-height,w,height);
    ctx.restore();
   }
  }
  // Coals pulse beneath the bar and fade into the darker log ends.
  for(let i=0;i<44;i++){
   const x=112+random(i+52)*120,y=605+random(i+98)*17+4*Math.sin(x*.13);
   const pulse=.54+.26*Math.cos(i*21+t*(1.37+random(i+30)*3));
   sprite(ctx,warm,x,y,9+random(i)*17,pulse*.54);
   if(i%4===0){
    ctx.fillStyle='#fa8228';ctx.globalAlpha=.6*pulse;
    ctx.fillRect(x,y,1+4*random(i+137),.6+1.7*random(i+33));
   }
  }
  emberDrift(ctx,t,168,599,111,116,6);
 }
 const hearthPlumes=[
  [125,608,87,122,-.15,.78],[202,613,119,146,.115,.69],
  [168,616,102,182,-.08,.81],[149,609,75,96,.12,.68],[188,610,88,99,-.18,.78]
 ];
 function cabin(g,t,layers){
  composite(g,layers.glass,ctx=>windowSnow(ctx,t));
  composite(g,layers.hearth,ctx=>cabinFire(ctx,t));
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
   else cabin(g,t,cache.get(theme).layers);
  });
 }
 window.TeacherTilesLivingScenes={names,prepare,paint,draw,ready:theme=>Boolean(cache.get(theme)?.ready)};
})();
