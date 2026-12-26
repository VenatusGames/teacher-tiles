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
  image.src=new URL(theme+'.webp?v=illustrated-1',artRoot).href;
  const images=[image];
  if(theme==='beach'){
   entry.foreground=new Image();
   entry.foreground.src=new URL('beach-foreground.webp?v=illustrated-1',artRoot).href;
   images.push(entry.foreground);
  }
  entry.promise=Promise.all(images.map(art=>art.decode())).then(()=>{entry.ready=true}).catch(()=>plates.delete(theme));
  plates.set(theme,entry);
  return entry.promise;
 }
 function gradient(g,x,y,x2,y2,stops){const c=g.createLinearGradient(x,y,x2,y2);stops.forEach(([p,v])=>c.addColorStop(p,v));return c}
 function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill()}
 function path(g,points,color,stroke=0){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}else{g.closePath();g.fillStyle=color;g.fill()}}
 function scene(g,w,h,paint){g.save();const s=Math.max(w/W,h/H);g.translate((w-W*s)/2,(h-H*s)/2);g.scale(s,s);paint();g.restore()}
 function snowfall(g,t){
  // Ribbon of chimney smoke, behind the snow.
  for(let i=0;i<9;i++){
   const f=(i/9+t*.08)%1,x=688+47*f+16*f*Math.sin(6*f-t*.72);
   g.globalAlpha=.095*Math.sin(Math.PI*f);
   ellipse(g,x,249-f*143,8+27*f,10+9*f,'#fff7eb');
  }
  g.globalAlpha=1;
  g.fillStyle='#ffffffca';g.strokeStyle='#ffffffc4';g.lineWidth=1.2;
  for(let i=0;i<139;i++){
   const depth=random(i+801),x=(random(i+401)*W+Math.sin(t*.25+i)*24+W)%W;
   const y=(random(i+601)*H+t*(10+depth*26))%(H+22)-11,r=1.2+depth*2.6;
   g.beginPath();
   if(r>3.1){
    for(let k=0;k<3;k++){
     const angle=k*Math.PI/3+t*.13+i,dx=Math.cos(angle)*r*1.6,dy=Math.sin(angle)*r*1.6;
     g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);
    }
    g.stroke();
   }else{g.arc(x,y,r,0,TAU);g.fill()}
  }
 }
 function waves(g,t){
  g.scale(1,H/1000); // Preserve the original 1600 x 1000 wave coordinates.
  t*=.20; // A calm fivefold slowdown shared by the breakers, wash, and glints.
  // Translucent wash advances over the wet sand, then recedes beneath the next break.
  const shore=x=>748+Math.sin(t*.55)*22+Math.sin(x*.005+t*.2)*13+Math.sin(x*.017-t*.3)*3;
  g.beginPath();g.moveTo(0,675);g.lineTo(W,675);for(let x=W;x>=0;x-=8)g.lineTo(x,shore(x));g.closePath();g.fillStyle=gradient(g,0,675,0,805,[[0,'#73c7bd00'],[.35,'#66bbb777'],[.75,'#97d5c3aa'],[1,'#e2e3c855']]);g.fill();
  g.beginPath();for(let x=0;x<=W;x+=8){const y=shore(x);x?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle='#f3fae6a0';g.lineWidth=2.3;g.stroke();
  for(let i=0;i<230;i++){const x=random(i+3301)*W,offset=random(i+3371)*13;ellipse(g,x,shore(x)-offset,1+random(i)*2.3,.6+random(i+51),'#eef6de55')}
  for(let band=0;band<7;band++){
   const p=(t*.045+band/7)%1,yy=285+Math.pow(p,1.6)*532,amplitude=2+p*p*16;
   const waveY=x=>yy+Math.sin(x*.005+p*7)*amplitude+Math.sin(x*.016-p*9)*amplitude*.25;
   const alpha=Math.sin(p*Math.PI)*(.15+p*.40);g.beginPath();for(let x=-8;x<=W+8;x+=8){const y=waveY(x);x===-8?g.moveTo(x,y):g.lineTo(x,y)}for(let x=W+8;x>=-8;x-=8)g.lineTo(x,waveY(x)-5-p*30);g.closePath();g.fillStyle=gradient(g,0,yy-40,0,yy+20,[[0,'#b9e8db00'],[.7,`rgba(218,245,228,${alpha*.55})`],[1,`rgba(248,250,229,${alpha})`]]);g.fill();
   g.beginPath();for(let x=-8;x<=W+8;x+=8){const y=waveY(x);x===-8?g.moveTo(x,y):g.lineTo(x,y)}g.strokeStyle=`rgba(242,255,241,${alpha})`;g.lineWidth=1+p*3;g.stroke();
   if(p>.5)for(let i=0;i<160;i++){const x=random(i+band*19)*W,y=waveY(x)-random(i+133)*p*20;ellipse(g,x,y,.5+p*random(i+33)*3,.5+p*.8,`rgba(239,252,233,${alpha*(.2+random(i))})`)}
  }
  for(let i=0;i<120;i++){const x=random(i+751)*W,y=290+random(i+46)*330,pulse=.4+.6*Math.sin(t*.7+i);path(g,[[x,y],[x+4+((y-290)/330)*19,y]],`rgba(205,243,228,${.05+pulse*.08})`,.8)}
 }
 const living=window.TeacherTilesLivingScenes;
 window.TeacherTilesNatureScenes={themes,
  prepare,
  ready:theme=>plates.get(theme)?.ready||living.ready(theme),
  paint(g,w,h,theme){
   if(theme!=='beach'&&theme!=='frosted-window')return living.paint(g,w,h,theme);
   const plate=plates.get(theme);
   if(plate?.ready)scene(g,w,h,()=>g.drawImage(plate.image,0,0,W,H));
   else{g.fillStyle=theme==='beach'?'#8ad6da':'#c5c6e2';g.fillRect(0,0,w,h)}
  },
  draw(g,w,h,theme,t){
   if(theme!=='beach'&&theme!=='frosted-window')return living.draw(g,w,h,theme,t);
   const plate=plates.get(theme);
   if(plate?.ready)scene(g,w,h,()=>{
    if(theme==='frosted-window')return snowfall(g,t);
    g.save();waves(g,t);g.restore();
    // The wash belongs behind the palms and the hull, even at high tide.
    g.drawImage(plate.foreground,0,0,W,H);
   });
  }
 };
})();
