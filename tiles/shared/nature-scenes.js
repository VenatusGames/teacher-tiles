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
