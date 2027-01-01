'use strict';
// Without --write-previews this is a read-only
// smoke test of the same canvas renderer used by boards and the shop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const write=process.argv.includes('--write-previews');
const sharp=write?require('sharp'):null;
const ids=[
  'underwater-ocean','outdoor-christmas-tree','outdoor-christmas-tree-day',
  'frosted-ice','frosted-rose','frosted-lilac','autumn-forest','feast',
  'haunted-house','campfire','fireflies','beach','christmas-tree','frosted-window'
];
const scripts=['flame-renderer','forest-motion','living-scenes','nature-scenes',
  'halloween-scenes','autumn-scenes','winter-scenes','motion-scenes','animated-themes'];

async function check(page,id){
  const still=['frosted-ice','frosted-rose','frosted-lilac'].includes(id);
  const {changed,colors,encoded}=await page.evaluate(async({id,still,write})=>{
    const canvas=document.createElement('canvas'),w=1600,h=900;
    canvas.width=w;canvas.height=h;
    const s=TeacherTilesThemePreview.create(canvas),g=canvas.getContext('2d');
    if(!still&&s.sceneFor(id)!==id)throw Error('No renderer for '+id);
    if(still)await TeacherTilesMotionScenes.prepare(id);
    else await s.prepare(id);
    const frame=t=>{
      if(still)TeacherTilesMotionScenes.paint(g,w,h,id);
      else s.render(id,w,h,t);
      return g.getImageData(0,0,canvas.width,canvas.height).data;
    };
    const before=frame(.7),after=frame(4.2),colors=new Set();
    let changed=0;
    for(let i=0;i<after.length;i+=4){
      if(after[i+3]!==255)throw Error('Incomplete background in '+id);
      if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>16)changed++;
      if(i%128===0)colors.add((after[i]<<16)|(after[i+1]<<8)|after[i+2]);
    }
    // Check where the motion lands. A busy particle layer alone could otherwise
    // hide an empty fireplace, a misplaced window or a missing tree.
    const regions={
      'frosted-window':[[0,10,1600,330,175],[0,415,1600,400,175]],
      'outdoor-christmas-tree':[[0,10,540,860,175],[1080,10,520,860,175]],
      'christmas-tree':[[724,274,145,177,100],[68,390,204,203,500],[905,54,323,598,400]],
      'campfire':[[672,489,254,267,500]],
      'feast':[[613,297,159,208,100],[781,295,249,210,100]],
      'haunted-house':[[111,88,496,296,55],[782,475,565,121,100]],
      'fireflies':[[624,427,450,332,180]],
    };
    for(const [left,top,width,height,minimum] of regions[id]||[]){
      let count=0;
      for(let y=top;y<top+height;y++)for(let x=left;x<left+width;x++){
        const i=(y*w+x)*4;
        if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>16)count++;
      }
      if(count<minimum)throw Error(id+' has insufficient motion at '+left+', '+top+' ('+count+' pixels)');
    }
    return {changed,colors:colors.size,encoded:write?canvas.toDataURL().split(',')[1]:null};
  },{id,still,write});
  assert(colors>100,id+' needs a decoded backdrop');
  assert(still?changed===0:changed>350,id+' has unexpected motion');
  const reef=id==='underwater-ocean';
  const output=path.join(root,'assets/themes/previews',id+(reef?'.png':'.webp'));
  if(write){
    const frame=Buffer.from(encoded,'base64');
    if(reef){
      await sharp(frame).resize(800,450).png({palette:true,colours:256,dither:.42,effort:8}).toFile(output);
    }else{
      await sharp(frame).resize(960,540).webp({quality:89,effort:5,smartSubsample:true}).toFile(output);
    }
    if(id==='outdoor-christmas-tree'){
      await sharp(frame).webp({quality:92,effort:4,smartSubsample:true})
        .toFile(path.join(root,'assets/themes/winter/outdoor-christmas-tree.webp'));
    }
  }
  assert(fs.existsSync(output),id+' is missing its still preview');
}

// Render only the moving layers so a single flake or ember on the
// foreground can be detected even if the underlying photo is already bright.
async function checkCabinLayers(page){
  const leaks=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas'),scene=TeacherTilesLivingScenes;
    canvas.width=1600;canvas.height=900;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    await scene.prepare('christmas-tree');
    const protectedAreas=[
      ['window sash',741,277,3,144],['overhanging bough',807,355,31,12],
      ['hanging ornament',759,404,10,6],['window blind',761,261,88,8],
      ['firebox frame',262,483,9,122],['upper bar',142,436,27,3],
      ['middle bar',131,519,99,3],['lower bar',125,602,108,3],
      ['wrapped gift',158,636,69,28]
    ];
    const leaks=new Set();
    for(let i=0;i<16;i++){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      scene.draw(ctx,1600,900,'christmas-tree',i*.47);
      for(const [name,x,y,w,h] of protectedAreas){
        const pixels=ctx.getImageData(x,y,w,h).data;
        for(let k=3;k<pixels.length;k+=4)if(pixels[k]>3)leaks.add(name);
      }
    }
    return [...leaks];
  });
  assert.deepEqual(leaks,[],'snow and fire must stay behind foreground objects');
}

async function checkReef(page){
  // Fractional scaling used to sample a row outside the animated surface.
  const stats=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas'),s=TeacherTilesThemePreview.create(canvas);
    await s.prepare('underwater-ocean');
    const g=canvas.getContext('2d'),render=window.TeacherTilesForestMotion;
    const sample=t=>{
      s.render('underwater-ocean',1440,810,t);
      return g.getImageData(0,0,1440,810).data;
    };
    const pixels=sample(2);
    const brightness=row=>{
      let sum=0;
      for(let x=0;x<1440;x++)sum+=pixels[(row*1440+x)*4+1];
      return sum/1440;
    };
    const seam=Math.abs(brightness(165)-(brightness(164)+brightness(166))/2);
    let changed=0;
    try{
      window.TeacherTilesForestMotion=()=>null;
      const a=sample(.5),b=sample(3.7);
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+1]-b[i+1])>5)changed++;
    }finally{window.TeacherTilesForestMotion=render}
    return {seam,changed};
  });
  assert(stats.seam<5,'surface should blend into the water without a visible seam');
  assert(stats.changed>800,'underwater motion should work without WebGL');
}

async function checkShore(page){
  const results=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    const s=TeacherTilesThemePreview.create(canvas);
    await s.prepare('beach');
    const g=canvas.getContext('2d',{willReadFrequently:true});
    function sample(t){
      s.render('beach',960,540,t);
      return g.getImageData(0,0,960,540).data;
    }
    const render=window.TeacherTilesForestMotion;
    const stats=[];
    try{
      for(const backend of [render,()=>null]){
        window.TeacherTilesForestMotion=backend;
        const a=sample(.5),b=sample(3.7);
        let sky=0,surf=0;
        for(let i=0;i<a.length;i+=4){
          if(Math.abs(a[i+1]-b[i+1])<10)continue;
          const y=Math.floor(i/3840);
          if(y<219)sky++;
          if(y>301&&y<382)surf++;
        }
        stats.push({sky,surf});
      }
    }finally{window.TeacherTilesForestMotion=render}
    return stats;
  });
  for(const {sky,surf} of results){
    assert.equal(sky,0,'the beach sky stays still');
    assert(surf>1000,'surf should move even without WebGL');
  }
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
  try{
    const page=await browser.newPage({deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://tiles.test')return route.abort();
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
      if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){
        errors.push(url.pathname);return route.abort();
      }
      return route.fulfill({path:file});
    });
    await page.goto('http://tiles.test/');
    for(const file of scripts)await page.addScriptTag({url:'/tiles/shared/'+file+'.js'});
    for(const id of ids)await check(page,id);
    await checkCabinLayers(page);
    await checkReef(page);
    await checkShore(page);
    assert.deepEqual(errors,[]);
    console.log('PASS: '+ids.length+' scenes and previews, with animated and static frames verified.');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
