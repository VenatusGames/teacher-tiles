'use strict';
// Without --write-previews this is a read-only
// smoke test of the same canvas renderer used by boards and the shop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const write=process.argv.includes('--write-previews');
const sharp=write?require('sharp'):null;
const ids=[
  'outdoor-christmas-tree','outdoor-christmas-tree-day',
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
      'christmas-tree':[[82,145,222,290,100],[555,427,226,209,500],[1090,25,386,585,400]],
      'campfire':[[672,489,254,267,500]],
      'feast':[[115,185,185,192,100],[590,310,330,264,100],[1260,196,239,204,100]],
      'haunted-house':[[282,88,380,265,55]],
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
  const output=path.join(root,'assets/themes/previews',id+'.webp');
  if(write){
    const frame=Buffer.from(encoded,'base64');
    await sharp(frame).resize(960,540).webp({quality:89,effort:5,smartSubsample:true}).toFile(output);
    if(id==='outdoor-christmas-tree'){
      await sharp(frame).webp({quality:92,effort:4,smartSubsample:true})
        .toFile(path.join(root,'assets/themes/winter/outdoor-christmas-tree.webp'));
    }
  }
  assert(fs.existsSync(output),id+' is missing its still preview');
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
          if(y<145)sky++;
          if(y>320&&y<505)surf++;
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
    await checkShore(page);
    assert.deepEqual(errors,[]);
    console.log('PASS: '+ids.length+' scenes and previews, with animated and static frames verified.');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
