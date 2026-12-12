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
    ['Faces','emoji more-faces faces-happy faces-silly faces-worried faces-big-reactions','😄 😎 🥳','emotions feelings reactions smileys'],
    ['Food','food food-fruit food-vegetables food-meals food-sweet-treats thanksgiving-pies default','🍉 🍕 🍦','snacks eating lunch'],
    ['Animals','animal-emojis quiet-critters','🦊 quiet-critters 🐼','pets creatures'],
    ['Nature','nature-emojis weather-emojis','🌻 🌈 ☀️','outdoors'],
    ['Hearts','colored-hearts decorative-hearts emoji','💙 💖 💜','love'],
    ['Holidays','jack-o-lanterns snowmen-faces christmas-lights presents thankful-turkeys thanksgiving-pies','jack-o-lanterns snowmen-faces presents','seasonal'],
    ['Letters & Numbers','letters-uppercase letters-lowercase numbers-1-25','A b 3','abc alphabet 123'],
    ['Symbols','default symbols emoji','💯 ⭐ ✅','signs'],
    ['Flags','country-flags','🏳️ 🚩 🏁','countries geography']
  ]
 };
 const labels={theme:'Themes',cursor:'Cursors',effect:'Tile Effects',sticker:'Stickers'};
 const key=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
 function defaults(type,packs){
   const available=new Set(packs.map(pack=>pack.id));
   return builtins[type].map(([name,ids])=>{
     const members=name==='Holidays'?packs.filter(p=>p.holiday).map(p=>p.id):ids.split(' ');
     return {id:key(name),name,packs:members.filter(id=>available.has(id))};
   }).filter(row=>row.packs.length);
 }
 function resolve(type,packs,saved){
   const original=defaults(type,packs);
   if(!Array.isArray(saved))return original;
   const available=new Set(packs.map(pack=>pack.id));
   return saved.map(row=>({...row,packs:row.packs.filter(id=>available.has(id))})).filter(row=>row.packs.length);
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
