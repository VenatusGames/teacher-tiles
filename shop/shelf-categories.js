// Categories organize packs only. All is always built from the complete local catalog.
(()=>{
 const builtins={
  theme:[
    ['Nature','beach fireflies clouds underwater autumn-forest leaves frosted-window rainy-window campfire','beach-light fireflies-light clouds'],
    ['Colors','pastel pastels2 basic deep','pastel-red pastel-yellow pastel-green pastel-blue pastel-lilac'],
    ['Patterns','flowers stripes polka-dot drifting-dots soap-bubbles','flowers-rose stripes-sage polka-sky'],
    ['Space & Sky','aurora cosmos outer-space','aurora-borealis cosmos-nebula'],
    ['Materials','wood corkboard bamboo cardboard metal notebook','wood-oak corkboard-blue bamboo-green'],
    ['Holidays','','outdoor-christmas-tree pumpkin-orange menorah-window'],
    ['Digital','matrix screensaver programmer','matrix-green matrix-purple'],
    ['Cozy','fireplace campfire rainy-window','fireplace-light rainy-window-light']
  ],
  cursor:[
    ['Colors & Styles','color soft fluid','blue soft-rose fluid-lime'],
    ['Playful','pixel toon pickaxe gauntlet','pixel-grape toon-honey pickaxe-diamond'],
    ['Nature','leaf veggie','leaf-amber veggie-carrot leaf-green'],
    ['Holidays','','cookie-ghost candy-corn-classic christmas-santa-glove']
  ],
  effect:[
    ['Celebrations','confetti fireworks','rainbow rainbow-fireworks gold-confetti'],
    ['Nature & Weather','lightning rain-drops windy-leaves frost','lightning windy-leaves frost'],
    ['Playful','special-effects smoke-poof slime-explosions','green-slime explosion purple-smoke'],
    ['Holidays','','christmas-lights-red christmas-lights-green christmas-lights-gold']
  ],
  sticker:[
    ['Faces','emoji-face-smiling emoji more-faces faces-happy faces-silly faces-worried faces-big-reactions','😄 😎 🥳','emotions feelings reactions smileys'],
    ['Food','emoji-food-fruit food food-fruit food-vegetables food-meals food-sweet-treats thanksgiving-pies default','🍉 🍕 🍦','snacks eating lunch'],
    ['Animals','emoji-animal-mammal-1 animal-emojis quiet-critters','🦊 quiet-critters 🐼','pets creatures'],
    ['Nature','emoji-time emoji-animal-mammal-1 nature-emojis weather-emojis','🌻 🌈 ☀️','outdoors'],
    ['Hearts','colored-hearts decorative-hearts emoji','💙 💖 💜','love'],
    ['Holidays','jack-o-lanterns snowmen-faces christmas-lights presents thankful-turkeys thanksgiving-pies','jack-o-lanterns snowmen-faces presents','seasonal'],
    ['Letters & Numbers','letters-uppercase letters-lowercase numbers-1-25','A b 3','abc alphabet 123'],
    ['Symbols','emoji-transport-sign default symbols emoji','💯 ⭐ ✅','signs'],
    ['People & Gestures','emoji-hand-fingers-open-1 emoji-body-parts-1 emoji-person-gesture-1 emoji-person-role-1 emoji-person-fantasy-1 emoji-family-1','👋 🧑 👪'],
    ['Activities','emoji-person-activity-1 emoji-person-sport-1 emoji-event','🏃 🏆 🎉'],
    ['Travel & Places','emoji-place-map','🌍 🚗 🏠'],
    ['Objects & Accessories','emoji-clothing-1 emoji-sound emoji-book-paper','👕 🎵 📚'],
    ['Flags','emoji-flag country-flags','🏳️ 🚩 🏁','countries geography']
  ]
 };
 const labels={theme:'Themes',cursor:'Cursors',effect:'Tile Effects',sticker:'Stickers'};
 const key=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
 function defaults(type,packs){
   const available=new Set(packs.map(pack=>pack.id));
   return builtins[type].map(([name,ids])=>{
     const members=name==='Holidays'?packs.filter(p=>p.holiday).map(p=>p.id):ids.split(' ').flatMap(id=>type==='sticker'&&window.TeacherTilesStickerProductIds?window.TeacherTilesStickerProductIds('sticker-'+id).map(product=>product.slice(8)):[id]);
     return {id:key(name),name,packs:members.filter(id=>available.has(id))};
   }).filter(row=>row.packs.length);
 }
 function resolve(type,packs,saved){
   const original=defaults(type,packs);
   if(!Array.isArray(saved))return original;
   const available=new Set(packs.map(pack=>pack.id));
   const canonical=id=>type==='sticker'&&window.TeacherTilesStickerProductIds?window.TeacherTilesStickerProductIds('sticker-'+id).map(product=>product.slice(8)):[id];
   const rows=saved.map(row=>({...row,packs:[...new Set(row.packs.flatMap(canonical).filter(id=>available.has(id)))]})).filter(row=>row.packs.length);
   if(type==='sticker'){
     const assigned=new Set(rows.flatMap(row=>row.packs));
     for(const def of original){
       const additions=def.packs.filter(id=>(id.startsWith('emoji-')||id.startsWith('country-flags-'))&&!assigned.has(id));
       if(!additions.length)continue;
       const row=rows.find(r=>r.id===def.id);
       if(row)row.packs.push(...additions);else rows.push({...def,packs:additions});
     }
   }
   return rows;
 }
 function artwork(type,id){
   const spec=builtins[type].find(([name])=>key(name)===id);
   return {cover:spec?.[2]||'',tags:spec?.[3]||''};
 }
 let settings={},revision=-1,lastRead=0,pending;
 function update(config){
   if(!Number.isSafeInteger(config.revision)||config.revision<revision)return;
   lastRead=Date.now();
   revision=config.revision;
   const previous=settings;
   settings=config.shelfCategories||{};
   for(const type of Object.keys(labels)){
     if(JSON.stringify(previous[type])!==JSON.stringify(settings[type])){
       window.dispatchEvent(new CustomEvent('teachertiles:shelfcategories',{detail:type}));
     }
   }
 }
 // Reuse splash/shop responses. Only refresh stale settings on opening a shelf.
 const script=document.currentScript?.src;
 async function refresh(){
   if(!script||pending||Date.now()-lastRead<300000)return;
   pending=true;
   lastRead=Date.now();
   try{
     const {firebaseConfig}=await import(new URL('../firebase-config.js',script));
     const result=await fetch('https://us-central1-'+firebaseConfig.projectId+'.cloudfunctions.net/shopManagement',{signal:AbortSignal.timeout(7000)});
     if(result.ok)update(await result.json());
   }catch{}finally{pending=false}
 }
 window.TeacherTilesShelfCategories={defaults,resolve,artwork,labels,update,refresh,
   rows:(type,packs)=>resolve(type,packs,settings[type])};
})();
