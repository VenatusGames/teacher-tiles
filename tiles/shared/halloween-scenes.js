/* Halloween scenery shares the board animation lifecycle and caches its artwork. */
(()=>{'use strict';
  const W=1600,H=900,TAU=Math.PI*2,assets=new Map();
  const random=n=>{const x=Math.sin(n*127.1+83.9)*43758.54;return x-Math.floor(x)};
  function prepare(theme){
    if(assets.has(theme))return assets.get(theme).promise;
    const image=new Image(),entry={image,ready:false};assets.set(theme,entry);
    image.src=theme==='webbed'?'assets/themes/webbed.svg':'assets/themes/haunted-house.webp?v=photographs-3';
    entry.promise=image.decode().then(()=>{entry.ready=true}).catch(()=>{});
    return entry.promise;
  }
  function frame(g,w,h,theme,paint){
    g.save();
    const s=Math.max(w/W,h/H);
    const house=theme==='haunted-house';
    g.translate((w-W*s)*(house ? .62 : .5),house?Math.max((h-H*s)*.36,-31*s):(h-H*s)/2);
    g.scale(s,s);paint();g.restore();
  }
  function paint(g,w,h,theme){
    g.fillStyle=theme==='webbed'?'#0b0d13':'#171c36';g.fillRect(0,0,w,h);
    const entry=assets.get(theme);
    if(entry?.ready)frame(g,w,h,theme,()=>g.drawImage(entry.image,0,0,W,H));
  }
  function spider(g,x,y,size,t,angle=0){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
    g.lineCap='round';g.strokeStyle='#a4a6b2';g.lineWidth=.65;
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const gait=Math.sin(t*4+j*1.9+side)*2.3,yy=-6+j*3.4;
      g.beginPath();g.moveTo(side*3,yy);g.lineTo(side*(9+j*.65),yy-5+gait);g.lineTo(side*(15-j*.7),yy+4+gait);g.stroke();
    }
    const sheen=g.createRadialGradient(-2,1,.2,0,3,8);sheen.addColorStop(0,'#565568');sheen.addColorStop(.35,'#252532');sheen.addColorStop(1,'#07080c');
    g.fillStyle=sheen;g.beginPath();g.ellipse(0,4,5.8,8,0,0,TAU);g.fill();g.strokeStyle='#7c7e9140';g.stroke();g.fillStyle='#161721';g.beginPath();g.ellipse(0,-5,3.8,4.5,0,0,TAU);g.fill();g.restore();
  }
  function webs(g,t){
    const corners=[[0,0,420,.48],[1600,0,355,.72],[0,900,290,.85],[1600,900,375,.54]];
    for(let i=0;i<corners.length;i++){
      const [cx,cy,range,a]=corners[i],r=range*(.55+.30*Math.sin(t*.075+i*2.1)),x=cx+Math.cos(a)*r*(cx?-1:1),y=cy+Math.sin(a)*r*(cy?-1:1);
      spider(g,x,y,.9+i*.11,t+i,Math.atan2(y-cy,x-cx)+Math.PI/2+Math.acos(Math.tanh(Math.cos(t*.075+i*2.1)*14)));
    }
    for(let i=0;i<2;i++){
      const x=575+i*470+Math.sin(t*.2+i)*9,y=80+(.5+.5*Math.sin(t*.15+i*2))*165;
      g.strokeStyle='#b9bcd147';g.lineWidth=.65;g.beginPath();g.moveTo(575+i*470,0);g.lineTo(x,y-10);g.stroke();spider(g,x,y,.9,t*.35,Math.atan2(12.375*Math.cos(t*.15+i*2),1.8*Math.cos(t*.2+i))+Math.PI/2);
    }
  }
  // Cache the irregular, translucent mist texture once.
  const cloud=document.createElement('canvas');cloud.width=900;cloud.height=360;
  const cg=cloud.getContext('2d');
  for(let i=0;i<65;i++){
    const x=90+random(i+7)*720,y=180+(random(i+61)-.5)*80,r=35+random(i+111)*65;
    const grad=cg.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#bfc1dd24');grad.addColorStop(.5,'#969dc619');grad.addColorStop(1,'#69769b00');cg.fillStyle=grad;cg.fillRect(x-r,y-r,r*2,r*2);
  }
  // Paired panes of the tower and gallery, measured in the original frame.
  const lights=[[847,536,25,69],[883,536,23,69],[1004,545,34,53],[1070,545,39,53],
    [1120,545,24,53],[1285,535,25,60],[1322,535,23,60],[873,292,11,39]];
  const mistBanks=[[337,643,898,207,.34],[408,720,816,108,.29],[1347,759,659,103,.28],[295,243,623,122,.16]];
  function haunted(g,t){
    g.save();g.globalCompositeOperation='screen';
    for(const [x,y,w,h] of lights){
      const flicker=(.62+.10*Math.sin(t*1.37+x)+.068*Math.sin(t*2-y)+.03*Math.sin(t*5.2+y))
        *(x===1004||x===1120 ? .28 : 1);
      const r=h*1.09;
      const light=g.createRadialGradient(x,y,1,x,y,r);
      light.addColorStop(0,'#ffab586b');light.addColorStop(.35,'#ff992621');light.addColorStop(1,'#ff842000');
      g.fillStyle=light;g.globalAlpha=flicker;g.fillRect(x-r,y-r,r*2,r*2);
      const inside=g.createLinearGradient(x,y-h*.5,x,y+h*.5);
      inside.addColorStop(0,'#e88b323d');inside.addColorStop(.76,'#ffbe50ef');inside.addColorStop(1,'#e7732677');
      g.fillStyle=inside;g.globalAlpha=flicker*.8;
      g.fillRect(x-w*.5,y-h*.5,w,h*.30);g.fillRect(x-w*.5,y-h*.12,w,h*.62);
    }
    // Wisps fade before reaching the porch, leaving the building silhouette intact.
    for(const [cx,cy,w,h,strength] of mistBanks){
      for(let i=0;i<3;i++){
        const p=(t*(.028+.009*i)+i/3+random(cy))%1;
        g.globalAlpha=strength*Math.sin(Math.PI*p);
        g.drawImage(cloud,cx-w*.86+p*w*.72,cy-h/2+Math.sin(p*5+i)*11,w,h);
      }
    }
    g.restore();
    // Stagger the crossing, with short glides between bursts of wingbeats.
    for(let i=0;i<6;i++){
      const p=(t*(.038+.01*random(i+81))+.54-i*.057+random(i+72)*.04)%1;
      if(p>.85)continue;
      const x=p*934-74,y=327-241*p+random(i+25)*65+Math.sin(t*1.25+i*3.7)*13;
      const s=1.55+random(i+41)*2.04;
      const flap=Math.sin(t*(14+random(i)*5)+i)*(.66+.34*Math.cos(t*2.7+i));
      g.save();g.globalAlpha=Math.min(1,(.85-p)*12);g.translate(x,y);
      g.rotate(-.21+Math.sin(t*1.25+i)*.25);g.scale(s,s);
      g.fillStyle='#100f1c';g.beginPath();
      for(const d of [-1,1]){
        g.moveTo(0,-.4);g.quadraticCurveTo(d*1.5,-1.5-flap,d*3.5,-1.5-flap*2.4);
        g.quadraticCurveTo(d*2.8,-.6-flap,d*2.4,-flap);
        g.quadraticCurveTo(d*1.8,-.4-flap,d*1.5,.55-flap*.5);
        g.quadraticCurveTo(d*.8,.1,0,1.3);g.closePath();
      }
      g.fill();g.beginPath();g.ellipse(0,0,.51,1.15,0,0,TAU);g.fill();g.restore();
    }
  }
  window.TeacherTilesHalloweenScenes={themes:['webbed','haunted-house'],prepare,paint,ready:theme=>Boolean(assets.get(theme)?.ready),draw(g,w,h,theme,t){frame(g,w,h,theme,()=>theme==='webbed'?webs(g,t):haunted(g,t))}};
})();
