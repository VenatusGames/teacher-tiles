const fs=require('fs');const path=require('path');const sharp=require(process.env.SHARP_MODULE||'sharp');
const root=path.join(__dirname,'../assets');
async function writeAsset(file,data){if(fs.existsSync(file)&&fs.readFileSync(file).equals(data))return;await fs.promises.writeFile(file,data)}
const packs=[{id:'pixel',name:'Pixel Cursors',productId:'cursor-pixel-pack',price:350,colors:[['melon','#f58978'],['mint','#63bfa0'],['sky','#6d9dd8'],['grape','#ae81ca'],['lemon','#d9bc5a']]},{id:'soft',name:'Soft Cursors',productId:'cursor-soft-pack',price:350,colors:[['lavender','#827080'],['rose','#ba8393'],['sage','#80998c'],['slate','#74899b'],['sand','#b29a7e']]},{id:'fluid',name:'Fluid Cursors',productId:'cursor-fluid-pack',price:400,colors:[['mango','#ff9e26'],['berry','#e74688'],['ocean','#20b5cc'],['lime','#99d936'],['violet','#9465e9']]}];
const { render } = require('./cursors/render.cjs');
packs.push({id:'toon',name:'Toon Cursors',productId:'cursor-toon-pack',price:350,colors:[['rose','#ed8eaa'],['ocean','#4eacce'],['mint','#70bd94'],['lilac','#a28cda'],['honey','#e8b955']]});
packs.push({id:'pickaxe',name:'Pickaxe Cursors',productId:'cursor-pickaxe-pack',price:400,colors:[['silver','#b4c8d8'],['gold','#efc35f'],['ruby','#e38194'],['emerald','#72c4a2'],['diamond','#73d2e4']]},{id:'gauntlet',name:'Gauntlet Cursors',productId:'cursor-gauntlet-pack',price:350,colors:[['steel','#b8c3d2'],['gold','#eac367'],['copper','#cf9174'],['violet','#a99ad8'],['obsidian','#7e879c']]});
const spriteHotspots={pickaxe:{normal:[3,24],point:[3,24],open:[3,24],grab:[3,24]},gauntlet:{normal:[5,5],point:[3,5],open:[7,3],grab:[14,14]},pixel:{normal:[6,2],point:[12,2],open:[16,16],grab:[16,16]},toon:{normal:[4,4],point:[9,4],open:[16,16],grab:[16,16]}};
async function tintTemplate(pack,color,state){
  const {data,info}=await sharp(path.join(root,'cursors/templates',pack,(pack==='pickaxe'?'normal':state)+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const rgb=color.slice(1).match(/../g).map(value=>parseInt(value,16));
  // Multiply the original grayscale shading by the chosen palette color. Alpha is untouched.
  for(let i=0;i<data.length;i+=4){
    const x=(i/4)%info.width,y=Math.floor(i/4/info.width);
    const palette=pack==='pickaxe'&&x+y>=32?[149,98,55]:rgb;
    for(let channel=0;channel<3;channel++)data[i+channel]=Math.round(data[i+channel]*palette[channel]/255);
  }
  return sharp(data,{raw:info}).resize(32,32,{kernel:pack==='pixel'?'nearest':'lanczos3'}).png().toBuffer();
}
(async()=>{
  for(const id of ['blue','red','green','purple','gold'])await render('color',{id});
  for(const pack of packs){
    pack.cursors=[];
    for(const [name,color] of pack.colors){
      const id=pack.id+'-'+name;
      const cursor={id,name:name[0].toUpperCase()+name.slice(1),productId:pack.productId,color,runtimeDirectory:'runtime/'};
      pack.cursors.push(cursor);
      if(pack.id==='soft'||pack.id==='fluid'){
        await render(pack.id,cursor);
        continue;
      }
      cursor.hotspots=Object.fromEntries(Object.entries(spriteHotspots[pack.id]).map(([state,point])=>[state,point.map(n=>Math.round(n*.75))]));
      for(const state of ['normal','point','open','grab']){
        const output=path.join(root,'cursors',id+'-'+state+'.png');
        await writeAsset(output,await tintTemplate(pack.id,color,state));
        await fs.promises.mkdir(path.join(root,'cursors/runtime'),{recursive:true});
        await writeAsset(path.join(root,'cursors/runtime',id+'-'+state+'.png'),await sharp(output).resize(24,24,{kernel:pack.id==='pixel'?'nearest':'lanczos3'}).png().toBuffer());
      }
      await writeAsset(path.join(root,'cursors',id+'-preview.png'),await sharp(path.join(root,'cursors',id+'-normal.png')).resize(256,256,{kernel:pack.id==='pixel'?'nearest':'lanczos3'}).png().toBuffer());
    }
    delete pack.colors;
  }
  fs.writeFileSync(path.join(root,'cursors/packs.js'),'window.TeacherTilesCursorPacks='+JSON.stringify(packs)+';\n');
  console.log('Generated '+(packs.length+1)+' cursor packs with 5 variants and 4 states each');
})().catch(e=>{console.error(e);process.exitCode=1});
