/* Cached scenery and bounded motion layers for the nature theme packs. */
(()=>{'use strict';
 const W=1600,H=900,TAU=Math.PI*2;
 const random=i=>{const n=Math.sin(i*127.1+91.7)*43758.5453;return n-Math.floor(n)};
 const themes=['fireplace','campfire','fireflies','beach','christmas-tree','frosted-window'];
 const artRoot=new URL('../../assets/themes/scenes/',document.currentScript.src);
 const plates=new Map();
 function prepare(theme){
  if(theme!=='beach'&&theme!=='frosted-window')return living.prepare(theme);
  if(plates.has(theme))return plates.get(theme).promise;
  const image=new Image(),entry={image,ready:false};
  image.src=new URL(theme+'.webp?v=photographs-3',artRoot).href;
  entry.promise=image.decode().then(()=>{entry.ready=true}).catch(()=>plates.delete(theme));
  plates.set(theme,entry);
  return entry.promise;
 }
 function scene(g,w,h,theme,paint){
  const s=Math.max(w/W,h/H),focus=theme==='beach' ? .57 : .68;
  // In portrait retain the shore break or a group of pines.
  g.save();
  g.translate((w-W*s)*focus,(h-H*s)*(theme==='beach' ? .5 : .85));
  g.scale(s,s);paint();g.restore();
 }
 // Silhouettes are in the photograph's coordinate system, before any viewport crop.
 // Distant snow vanishes into the treeline. The middle drift passes behind the near pines.
 const forestDepths=[
  new Path2D('M0 0 H1600 V484 L1510 464 1480 518 1380 375 1349 348 1308 420 1268 358 1208 446 1164 363 1102 505 1048 438 992 520 917 454 850 539 787 496 744 567 644 510 550 573 448 374 396 457 354 375 311 408 251 304 190 378 123 312 51 412 0 287 Z'),
  new Path2D('M0 0 H1600 V800 L1560 790 1494 565 1439 626 1457 559 1413 522 1430 505 1394 467 1403 445 1356 353 1324 468 1303 446 1266 376 1242 487 1210 484 1162 391 1127 490 1101 512 1118 533 1087 591 1113 579 1063 655 1084 650 1040 774 905 808 866 760 888 770 837 700 863 708 825 656 847 661 802 585 825 596 788 502 753 581 769 575 714 668 742 660 683 748 720 736 654 815 554 795 484 691 507 696 455 590 478 598 430 504 455 521 360 398 315 466 331 454 251 309 194 438 133 338 57 460 0 305 Z')
 ];
 // Render a handful of varied ice crystals once. At a distance their arms merge
 // into soft grains. Only the closest, broadside flakes show individual forks.
 let crystals;
 function crystal(i){
  const c=document.createElement('canvas');c.width=c.height=32;
  const ctx=c.getContext('2d'),seed=i*53.21;
  ctx.translate(16,16);ctx.rotate(random(seed)*TAU);
  const core=ctx.createRadialGradient(0,0,0,0,0,15);
  core.addColorStop(0,'#fff');core.addColorStop(.54,'#eef8ff88');core.addColorStop(1,'#eef8ff00');
  ctx.fillStyle=core;ctx.fillRect(-16,-16,32,32);
  ctx.lineCap='round';ctx.strokeStyle='#f7fbff';
  for(let arm=0;arm<6;arm++){
   const n=seed+arm*7;
   ctx.rotate(TAU/6);
   const r=7+random(n+1)*7;
   ctx.lineWidth=2+random(n+2)*2.5;
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,r);
   if(random(n+3)>.24){
    const y=r*.56;
    ctx.moveTo(-3,y+3);ctx.lineTo(0,y);ctx.lineTo(3,y+3);
   }
   ctx.stroke();
  }
  return c;
 }
 // Cache particle properties for the board and any simultaneous shop previews.
 const snowfields=new WeakMap();
 function snowfield(depths){
  const offset=depths===forestDepths?0:901;
  return [207,146,83].map((count,layer)=>Array.from({length:count},(_,i)=>{
   const n=offset+layer*243+i,depth=(layer+random(n+87.9))/3;
   return {
    x:random(n+18.6)*(W+40),y:random(n+31.4)*(H+40),
    speed:12+depth*(21+random(n+64.8)*26),slope:.03+.17*random(n+1.7),
    phase:n*4.31,turn:.39+.58*random(n+11),swing:4+12*random(n+1),
    depth,size:(2.35+10.2*depth**2.4)*(.65+.58*random(n+51)),
    opacity:.27+.41*random(n+6),sprite:crystals[i%crystals.length]
   };
  }));
 }
 function snowfall(g,t,depths=forestDepths,brightness=1){
  crystals??=Array.from({length:12},(_,i)=>crystal(i));
  if(!snowfields.has(depths))snowfields.set(depths,snowfield(depths));
  const layers=snowfields.get(depths),wind=Math.sin(t*.24)*24+Math.sin(t*.66)*5;
  for(let layer=0;layer<layers.length;layer++){
   g.save();
   for(let i=layer;i<depths.length;i++)g.clip(depths[i],'evenodd');
   for(const flake of layers[layer]){
    // Stagger the next drift while the flake is below the frame.
    const distance=flake.y+t*flake.speed,lap=Math.floor(distance/(H+40));
    const phase=flake.phase+t*flake.turn+lap*2.39;
    const drift=(.35+flake.depth)*(wind+Math.sin(phase)*flake.swing);
    const x=(flake.x+drift+distance*flake.slope+lap*637+W+40)%(W+40)-20;
    const y=distance%(H+40)-20+Math.cos(phase*.83)*2.8;
    const tilt=Math.abs(Math.sin(phase*1.35+flake.phase));
    const {size,sprite}=flake;
    g.globalAlpha=brightness*flake.opacity*(.72+.28*tilt);
    if(layer===0){
     g.drawImage(sprite,x-size/2,y-size/2,size,size);
    }else{
     g.save();g.translate(x,y);g.rotate(phase*.53);
     const breadth=size*(.41+.59*tilt);
     g.drawImage(sprite,-size/2,-breadth/2,size,breadth);g.restore();
    }
   }
   g.restore();
  }
 }
 function waves(g,t,image){
  const motion=window.TeacherTilesForestMotion?.()?.draw(image,t,'beach');
  if(motion){
   g.drawImage(motion,0,367,W,264,0,367,W,264);
   return;
  }
  // The CPU path follows the actual wave front, using the photograph's surf.
  const sx=image.naturalWidth/W,sy=image.naturalHeight/H;
  const crest=551+Math.sin(t*.81)*7+Math.cos(t*.52)*2.6;
  g.drawImage(image,0,464*sy,W*sx,87*sy,0,464,W,crest-463.65);
  g.drawImage(image,0,551*sy,W*sx,68*sy,0,crest,W,619-crest);
  g.fillStyle='#f3fffa';
  for(let i=0;i<189;i++){
   const p=random(i+82),x=random(i+190)*W+Math.sin(t*1.1+i)*4;
   g.globalAlpha=.56*Math.pow(.5+.5*Math.sin(t*(1.65+random(i+28))+i*41),4);
   g.fillRect(x,388+p*126+Math.sin(t*1.8+i)*p*3,1.1+p*5,.75+p*.55);
  }
 }
 const living=window.TeacherTilesLivingScenes;
 window.TeacherTilesNatureScenes={themes,snowfall,
  prepare,
  ready:theme=>plates.get(theme)?.ready||living.ready(theme),
  paint(g,w,h,theme){
   if(theme!=='beach'&&theme!=='frosted-window')return living.paint(g,w,h,theme);
   const plate=plates.get(theme);
   if(plate?.ready)scene(g,w,h,theme,()=>g.drawImage(plate.image,0,0,W,H));
   else{g.fillStyle=theme==='beach'?'#8ad6da':'#c5c6e2';g.fillRect(0,0,w,h)}
  },
  draw(g,w,h,theme,t){
   if(theme!=='beach'&&theme!=='frosted-window')return living.draw(g,w,h,theme,t);
   const plate=plates.get(theme);
   if(plate?.ready)scene(g,w,h,theme,()=>{
    if(theme==='frosted-window')return snowfall(g,t);
    waves(g,t,plate.image);
   });
  }
 };
})();
