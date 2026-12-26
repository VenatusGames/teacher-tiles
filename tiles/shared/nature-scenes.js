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
  image.src=new URL(theme+'.webp?v=scenes-2',artRoot).href;
  entry.promise=image.decode().then(()=>{entry.ready=true}).catch(()=>plates.delete(theme));
  plates.set(theme,entry);
  return entry.promise;
 }
 function scene(g,w,h,theme,paint){
  const s=Math.max(w/W,h/H),focus=theme==='beach' ? .73 : .80;
  // In portrait retain the sun or a group of pines instead of just empty sky.
  g.save();
  g.translate((w-W*s)*focus,(h-H*s)*(theme==='beach' ? .5 : .85));
  g.scale(s,s);paint();g.restore();
 }
 function snowfall(g,t){
  // Flakes at different depths share the breeze. Up close they drift past more quickly.
  g.fillStyle='#fff';
  for(let i=0;i<244;i++){
   const d=random(i+801),s=d*d;
   const x=random(i+401)*W+t*(1.7+s*6)+Math.sin(t*.33+i)*12+Math.sin(t*.19)*30;
   const y=(random(i+601)*(H+30)+t*(12+38*s))%(H+30)-15;
   const r=.78+2.55*s;
   g.globalAlpha=.38+d*.57;
   g.beginPath();g.arc((x+W)%W,y,r,0,TAU);g.fill();
  }
 }
 function waves(g,t,image){
  const motion=window.TeacherTilesForestMotion?.()?.draw(image,t,'beach');
  if(motion)g.drawImage(motion,0,249,W,490,0,249,W,490);
  else{
   // Software fallback for devices without GPU canvas support.
   const front=x=>689+11*Math.sin(t*.72+x*.00144+.27*Math.sin(x*.0094+t*.29))
     +3*Math.sin(x*.012+t*.5)+2*Math.sin(x*.027-t*.65);
   g.beginPath();g.moveTo(0,672);
   for(let x=0;x<=W;x+=4)g.lineTo(x,front(x)+random(x)*2);
   g.lineTo(W,672);g.closePath();
   g.fillStyle='#9de0dd50';g.fill();
   for(let i=0;i<865;i++){
    const x=random(i+901)*W;
    g.fillStyle='#fffef5';g.globalAlpha=.23+.16*Math.sin(t*1.3+i);
    g.fillRect(x,front(x)-random(5+i)*7,3+random(10+i)*8,.7+random(i)*1.5);
   }
  }
  // Short glints widen along the reflection below the sun.
  g.fillStyle='#fffae6';
  for(let i=0;i<116;i++){
   const p=random(i+82),x=1168+(random(i+190)-.5)*(71+p*151)+Math.sin(t*1.1+i)*6;
   g.globalAlpha=.72*Math.pow(.5+.5*Math.sin(t*(1.9+random(i+28))+i*41),4);
   g.fillRect(x,257+p*209+Math.sin(t*1.8+i)*p*3,1.1+p*6,.9+p*.68);
  }
 }
 const living=window.TeacherTilesLivingScenes;
 window.TeacherTilesNatureScenes={themes,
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
