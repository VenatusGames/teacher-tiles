/* One cached backdrop and a bounded set of particles; the board owns the animation lifecycle. */
(()=>{'use strict';
 const assetBase=new URL('../../assets/themes/',document.currentScript.src);
 const W=1600,H=900,assets=new Map(),random=i=>{const v=Math.sin(i*127.1+83.9)*43758.54;return v-Math.floor(v)};
 const maple=new Path2D('M0-23 5-12 12-17 11-7 23-10 18 0 26 4 10 11 11 18 2 15 0 25-2 15-11 18-10 11-26 4-18 0-23-10-11-7-12-17-5-12Z');
 const oak=new Path2D('M0-25C9-22 5-15 9-16C20-19 19-7 13-6C28-7 24 4 16 5C25 14 14 20 4 15L0 25-4 15C-14 20-25 14-16 5C-24 4-28-7-13-6C-19-7-20-19-9-16C-5-15-9-22 0-25Z');
 function leaf(g,x,y,size,angle,color,index=0,flip=1){g.save();g.translate(x,y);g.rotate(angle);g.scale(size*Math.max(.25,Math.abs(flip)),size);g.fillStyle=color;g.strokeStyle='#633a234f';g.lineWidth=1;g.fill(index%2?oak:maple);g.stroke(index%2?oak:maple);g.strokeStyle='#593b3677';g.beginPath();g.moveTo(0,-18);g.lineTo(0,25);for(const sign of [-1,1]){g.moveTo(0,1);g.lineTo(sign*13,-7);g.moveTo(0,9);g.lineTo(sign*15,3);}g.stroke();g.restore();}
 function frame(g,w,h,theme,draw){
  const s=Math.max(w/W,h/H);
  g.save();g.translate((w-W*s)/2,(h-H*s)*(theme==='feast' ? .72 : .5));g.scale(s,s);draw();g.restore();
 }
 function prepare(theme){
  if(assets.has(theme))return assets.get(theme).promise;
  const image=new Image(),entry={image,ready:false};
  assets.set(theme,entry);
  image.src=new URL(`${theme}.webp?v=scenes-2`,assetBase).href;
  const loading=[image.decode()];
  if(theme==='autumn-forest'){
   entry.leaves=new Image();
   entry.leaves.src=new URL('autumn-maples.webp?v=scenes-2',assetBase).href;
   loading.push(entry.leaves.decode().catch(()=>{entry.leaves=null}));
  }
  entry.promise=Promise.all(loading).then(()=>{entry.ready=true}).catch(()=>{entry.failed=true});
  return entry.promise;
 }
 function paint(g,w,h,theme){
  g.fillStyle='#b17b43';g.fillRect(0,0,w,h);
  const item=assets.get(theme);
  if(item?.ready)frame(g,w,h,theme,()=>g.drawImage(item.image,0,0,W,H));
 }
 let steam;
 function makeSteam(){
  const c=document.createElement('canvas');c.width=168;c.height=240;
  const g=c.getContext('2d');
  g.filter='blur(11px)';g.strokeStyle='#fff9e9';g.lineWidth=23;g.lineCap='round';
  g.beginPath();g.moveTo(84,210);g.bezierCurveTo(26,146,149,91,84,24);g.stroke();
  return c;
 }
 function fall(g,t,sheet){
  if(!sheet)return;
  for(let i=0;i<32;i++){
   const depth=random(i+4),rate=.038+depth*.039,p=(random(i+80)+t*rate)%1;
   const airborne=t-Math.max(0,p-.94)/rate;
   const breeze=Math.sin(airborne*.34)*36+Math.sin(airborne*.92)*10;
   // Drift in from either canopy. Slow the last turn as the leaf settles.
   const startX=(i%2?W:0)+(i%2?-1:1)*random(i+9)*685;
   const drop=Math.min(1,p/.94),land=717+depth*185,phase=i*4.73+drop*15;
   const swing=Math.sin(phase),size=13+depth*depth*39;
   const x=startX+drop*(77+random(i+64)*100)+breeze*(.3+.7*depth)+swing*(32+depth*41);
   const y=-47+(land+47)*drop+Math.sin(phase*2)*7*(1-drop);
   g.save();g.translate(x,y);g.rotate(i*2.4+drop*2.3+swing*1.17);
   g.scale(.24+.76*Math.abs(Math.sin(phase*.65+i)),1);
   g.globalAlpha=(.65+.34*depth)*Math.min(1,(1-p)*12);
   g.drawImage(sheet,(i%3)*144,0,144,144,-size/2,-size/2,size,size);
   g.restore();
  }
 }
 const dishes=[[207,395,.85],[752,567,1.21],[1375,411,.8]];
 function draw(g,w,h,theme,t){frame(g,w,h,theme,()=>{
  if(theme==='autumn-forest')fall(g,t,assets.get(theme)?.leaves);
  else if(theme==='feast'){
   // Cache the soft edge, then let individual wisps expand into the air.
   if(!steam)steam=makeSteam();
   for(const [x,y,r]of dishes){
    for(let i=0;i<6;i++){
     const seed=i+x,phase=(t*(.12+.062*random(seed))+random(seed+41))%1;
     const xx=x+Math.sin(t*.71+seed+phase*2)*21*r+(i-2.5)*26*r;
     const yy=y-phase*167*r;
     const width=(46+phase*99)*r,height=(77+phase*75)*r;
     g.globalAlpha=Math.sin(phase*Math.PI)*(.18+.14*random(seed+123));
     g.drawImage(steam,xx-width/2,yy-height*.72,width,height);
    }
   }
  }
 });}
 window.TeacherTilesAutumnScenes={themes:['autumn-forest','feast'],prepare,paint,draw,leaf,ready:theme=>!!assets.get(theme)?.ready};
})();
