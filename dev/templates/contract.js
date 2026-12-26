/* Shared, deliberately explicit export boundary. New tile state must opt in here. */
(function(root){
  'use strict';
  const VERSION=1, MAX_BYTES=600000;
  const text=(value,max=4000)=>String(value??'').normalize('NFKC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,max);
  const num=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
  const escape=value=>text(value,30000).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Preserve only formatting tags; attributes, links, embeds and executable content never cross this boundary.
  function html(value){return text(value,30000).replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|iframe|object|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<[^>]*>/g,tag=>{const m=tag.match(/^<\s*(\/?)\s*(b|strong|i|em|u|s|p|div|br|ul|ol|li|h1|h2|h3|blockquote)\b[^>]*>$/i);return m?`<${m[1]}${m[2].toLowerCase()}>`:'';});}
  function raster(value){const s=String(value||'');if(s.length>400000)return '';return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s)?s:'';}
  function remoteImage(value){
    const source=String(value||'');
    if(!source||source.length>4096)return '';
    try{
      const url=new URL(source);
      if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
      if(!['upload.wikimedia.org','thumb.wikimedia.org'].includes(url.hostname))return '';
      if(!url.pathname.startsWith('/wikipedia/commons/'))return '';
      return url.href;
    }catch{return '';}
  }
  function commonsSource(value){
    const source=String(value||'');
    if(!source||source.length>4096)return '';
    try{
      const url=new URL(source);
      if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
      if(url.hostname!=='commons.wikimedia.org'||!url.pathname.startsWith('/wiki/File:'))return '';
      return url.href;
    }catch{return '';}
  }
  const image=value=>raster(value)||(/^https:\/\/flagcdn\.io\/flags\/4x3\/[a-z]{2}(?:-[a-z0-9]+)?\.svg$/.test(String(value||''))?String(value):'')||(/^(?:assets|stickers|tiles)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_. -]+\.(?:png|webp|jpg|jpeg|gif|svg)(?:\?v=[a-zA-Z0-9_-]+)?$/.test(String(value||''))?String(value):'');
  const templateImage=value=>raster(value)||remoteImage(value);
  const token=v=>/^[a-zA-Z0-9# ._-]{1,80}$/.test(String(v||''))?String(v):'';
  const list=(v,max=100)=>Array.isArray(v)?v.slice(0,max):[];
  const ADVENT_EMOJIS=['🎁','⭐','❄️','🎄','🍪','🎨','📚','🎉'];
  // Public templates and local restores accept the same bounded manipulative state.
  function getMathInteger(value,min,max,fallback) {
    return Number.isFinite(value) ? Math.max(min,Math.min(max,Math.round(value))) : fallback;
  }
  function getMathState(type,input) {
    const s=input||{};
    const integer=getMathInteger;
    switch(type) {
      case 'fractionbars': {
        const rows = integer(s.rows, 1, 5, 3);
        const pieces = list(s.pieces, 60)
          .filter(piece => piece && [1,2,3,4,5,6,8,10,12].includes(piece.d))
          .map(piece => ({
            d: piece.d,
            row: integer(piece.row, 0, rows - 1, 0),
            x: integer(piece.x, 0, 120 - 120 / piece.d, 0)
          }));
        return {rows, pieces, labels: s.labels !== false};
      }
      case 'geoboard':
        return {bands:list(s.bands,24).filter(Boolean).map(b=>({
          color:integer(b.color,0,4,0),points:list(b.points,35).filter(i=>Number.isInteger(i)&&i>=0&&i<35)
        })).filter(b=>b.points.length),color:integer(s.color,0,4,0)};
      case 'numberbonds': {
        const total = integer(s.total, 1, 20, 10);
        const legacyLeft = integer(s.left, 0, total, Math.floor(total / 2));
        const values = list(s.parts, 5);
        const parts = [];
        let remaining = total;
        for (const value of values.length >= 2 ? values.slice(0, -1) : [legacyLeft]) {
          const count = integer(value, 0, remaining, 0);
          parts.push(count);
          remaining -= count;
        }
        parts.push(remaining);
        return {total, parts, left: parts[0], hide: integer(s.hide, -1, parts.length, -1)};
      }
      case 'rekenrek': {
        // Flat offsets from each bead's packed-left position. A nondecreasing
        // offset keeps the beads ordered. Legacy boards stored only counts.
        const offsets = [];
        const beads = [];
        for (let row = 0; row < 10; row++) {
          const count = integer(s.beads?.[row], 0, 10, 0);
          let previous = 0;
          let left = 0;
          for (let col = 0; col < 10; col++) {
            const saved = s.offsets?.[row * 10 + col];
            const fallback = col < count ? 0 : 148;
            previous = integer(saved, previous, 148, Math.max(previous, fallback));
            offsets.push(previous);
            if (previous < 74) left++;
          }
          beads.push(left);
        }
        return {rows: integer(s.rows,1,10,2), beads, offsets,
          colors: [integer(s.colors?.[0],0,11,0),integer(s.colors?.[1],0,11,1)]};
      }
      case 'placevalue':
        return {digits:Array.from({length:7},(_,i)=>integer(s.digits?.[i],0,9,[0,3,2,5,4,0,0][i])),expanded:s.expanded!==false,showValue:s.showValue!==false};
      case 'arrays':
        return {rows:integer(s.rows,1,10,4),cols:integer(s.cols,1,12,6),divide:s.divide===true,show:s.show!==false};
      case 'protractor':
        return {base:integer(s.base,-360,360,0),angle:integer(s.angle,0,180,60),show:s.show!==false};
      case 'measuringcups':
        return {levels:Array.from({length:Array.isArray(s.levels)?Math.max(2,Math.min(5,s.levels.length)):2},
          (_,i)=>integer(s.levels?.[i],0,8,i===0?8:0)),ml:s.ml===true};
      case 'solids':
        return {shape:integer(s.shape,0,7,0),yaw:Math.round(num(s.yaw,-360,360,32)),pitch:Math.round(num(s.pitch,-90,90,-23)),net:s.net===true&&s.shape!==4};
      case 'longdivision':
        return {dividend:integer(s.dividend,0,99999,847),divisor:integer(s.divisor,1,99,7),step:integer(s.step,0,20,0)};
      case 'probabilitybag': {
        const colors=[0,1,2,3];
        const counts=colors.map(i=>integer(s.counts?.[i],0,12,[4,3,2,1][i]));
        const replace=s.replace!==false;
        const results=colors.map(i=>integer(s.results?.[i],0,replace?1000000:counts[i],0));
        return {counts,results,replace,last:integer(s.last,-1,3,-1)};
      }
    }
  }
  // Only persist the activity itself, never pending input, audio or gestures.
  function getLiteracyState(type,input) {
    const s=input||{};
    const integer=(value,lo,hi,fallback)=>Number.isInteger(value)?Math.max(lo,Math.min(hi,value)):fallback;
    switch(type) {
      case 'magneticletters':
        return {
          mode:integer(s.mode,0,2,0),
          pieces:list(s.pieces,60).filter(p=>typeof p?.value==='string'&&/^[a-zA-Z]{1,3}$/.test(p.value))
            .map(p=>({value:p.value,x:integer(p.x,0,1000,500),y:integer(p.y,0,1000,500)}))
        };
      case 'sentencebuilder': {
        const sentence=text(s.sentence,112).trim().replace(/\s+/g,' ')||'The little fox jumped over the log.';
        const words=sentence.replace(/[.!?]$/,'').trim().split(' ');
        const ids=words.map((_,i)=>i);
        const valid=a=>[...new Set(list(a,112).filter(i=>ids.includes(i)))];
        const order=valid(s.order);
        return {
          sentence,order:order.length===ids.length?order:ids.slice().reverse(),
          placed:valid(s.placed),capital:s.capital===true,
          mark:['.','?','!'].includes(s.mark)?s.mark:''
        };
      }
      case 'phonicsboard':
        return {group:integer(s.group,0,5,0),sound:integer(s.sound,0,23,0)};
      case 'syllablesplitter': {
        const word=text(s.word,28).replace(/[^A-Za-z]/g,'')||'butterfly';
        const cuts=Array.isArray(s.cuts)?[...new Set(list(s.cuts,27)
          .filter(i=>Number.isInteger(i)&&i>0&&i<word.length))].sort((a,b)=>a-b):null;
        return {word,cuts};
      }
      case 'wordfamilies':
        return {family:integer(s.family,0,50,0),onset:integer(s.onset,0,15,0)};
      case 'handwritingmodel':
        return {letter:integer(s.letter,0,25,0),lower:s.lower===true,slow:s.slow===true};
    }
  }
  // Toy models store the chosen setup, never animation frames or pointer state.
  function getScienceState(type,input) {
    const s=input||{};
    const bound=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,Math.round(v))):fallback;
    switch(type) {
      case 'solarsystem':
        return {planet:bound(s.planet,0,8,2),focus:s.focus===true,speed:bound(s.speed,0,3,1),paused:s.paused===true,day:bound(s.day,0,100000000,0)};
      case 'moonphases':
        return {phase:bound(s.phase,0,7,3),showToday:s.showToday!==false,labels:s.labels!==false,south:s.south===true};
      case 'circuitbuilder': {
        const initial=[{kind:0,x:107,y:62},{kind:1,x:370,y:62},{kind:2,x:107,y:184},{kind:2,x:370,y:184}];
        const parts=[];
        for(const p of Array.isArray(s.parts)?list(s.parts,16):initial){
          const kind=bound(p?.kind,0,2,2);
          if(!kind&&parts.some(q=>q.kind===0))continue;
          parts.push({kind,x:bound(p?.x,48,432,240),y:bound(p?.y,43,218,125),closed:kind===1&&p?.closed===true});
        }
        const wires=[];
        for(const pair of list(s.wires,40)){
          if(!Array.isArray(pair)||![2,4].includes(pair.length)||!pair.slice(0,2).every(n=>Number.isInteger(n)&&n>=0&&n<parts.length*2))continue;
          const [a,b]=pair;
          if(a===b||wires.some(w=>w[0]===a&&w[1]===b||w[0]===b&&w[1]===a))continue;
          wires.push(pair.length===4?[a,b,bound(pair[2],8,472,240),bound(pair[3],8,242,125)]:[a,b]);
        }
        return {parts,wires};
      }
      case 'microscope':
        return {slide:bound(s.slide,0,3,0),zoom:bound(s.zoom,0,2,0),x:bound(s.x,-500,500,0),y:bound(s.y,-500,500,0),labels:s.labels!==false};
      case 'humanbody':
        return {showNudity:s.showNudity===true,selected:bound(s.selected,0,5,0),second:bound(s.second,0,5,4),compare:s.compare===true,zoom:bound(s.zoom,0,2,0)};
      case 'magnetlab': {
        const initial=[{kind:0,x:118,y:125},{kind:0,x:362,y:125}];
        const pieces=(Array.isArray(s.pieces)?list(s.pieces,14):initial).map(p=>({
          kind:bound(p?.kind,0,2,0),x:bound(p?.x,0,480,240),y:bound(p?.y,0,250,125),
          turn:bound(p?.turn,0,3,0),flip:p?.flip===true
        }));
        return {pieces,auto:s.auto!==false};
      }
    }
  }
  function getGeographyState(type,input) {
    const s=input||{};
    const integer=(v,a,b,d)=>Number.isInteger(v)?Math.min(b,Math.max(a,v)):d;
    if(type==='timeline'){
      const events=[];
      let budget=320000;
      for(const item of list(s.events,32)){
        const title=text(item?.title,68).trim(),date=text(item?.date,28).trim();
        if(!title||!date)continue;
        const data=raster(item.image);
        const image=data.length<=budget?data:'';
        budget-=image.length;
        events.push({title,date,details:text(item.details,500).trim(),image,art:integer(item.art,0,4,0)});
      }
      return {events};
    }
    if(type==='globe'){
      return {lon:num(s.lon,-180,180,-78),lat:num(s.lat,-90,90,24),
        zoom:integer(s.zoom,0,3,0),labels:integer(s.labels,0,3,1),grid:s.grid===true,place:text(s.place,80)};
    }
    if(type==='communitybuilder'){
      const cells=Array.from({length:60},(_,i)=>integer(s.cells?.[i],0,12,0));
      return {cells,grid:s.grid!==false};
    }
  }
  function getClassroomState(type,input) {
    const source=input||{};
    const integer=(value,min,max,fallback)=>Math.round(num(value,min,max,fallback));
    function getNames(key,defaults) {
      const names=list(source[key],8).map(value=>text(value,38).trim()).filter(Boolean);
      return names.length>=2?names:defaults;
    }
    if(type==='stationrotation'){
      const stations=getNames('stations',['Reading','Writing','Word Work']);
      const groups=getNames('groups',['Blue Team','Green Team','Orange Team']);
      const seconds=integer(source.seconds,5,5940,300);
      return {
        stations,groups,seconds,timed:source.timed!==false,
        round:integer(source.round,0,stations.length-1,0),
        remaining:integer(source.remaining,0,seconds,seconds)
      };
    }
    if(type==='choiceboard'||type==='communicationboard'){
      const communication=type==='communicationboard';
      const defaults=communication
        ? [['Yes',16],['No',17],['Help',18],['Stop',23],['Water',19],['Bathroom',20],['Snack',21],['Break',13],['More',22],['Quiet',24],['I want',26],['All done',27]]
        : [['Read',1],['Draw',6],['Play a Game',8],['Listen',10],['Write',0],['Take a Break',13]];
      let budget=300000;
      const cards=list(source.cards,16).map(card=>{
        const image=raster(card?.image);
        const accepted=image.length<=budget?image:'';
        budget-=accepted.length;
        return {
          label:text(card?.label,48).trim(),
          icon:integer(card?.icon,0,27,0),
          image:accepted
        };
      }).filter(card=>card.label);
      return {
        cards:cards.length?cards:defaults.map(([label,icon])=>({label,icon,image:''})),
        build:communication&&source.build===true
      };
    }
    if(type==='popits')return {};
    if(type==='texttospeech'){
      return {
        passage:text(source.passage??'The sun came out after the rain. A little bird hopped through a puddle and shook the drops from its wings.',4000),
        rate:integer(source.rate,5,20,10),
        language:text(source.language,35),
        words:source.words===true
      };
    }
    // A camera session and its annotations stay on the device.
    if(type==='documentcamera')return {};
    function getItems(value,defaults,max) {
      const rows=Array.isArray(value)?list(value,max):defaults.map(([label,icon])=>({label,icon}));
      return rows.map(row=>({
        label:text(row?.label,60).trim(),
        icon:integer(row?.icon,0,15,0),
        done:row?.done===true
      })).filter(row=>row.label);
    }
    if(type==='firstthen'){
      const defaults=[['Write a Story',0],['Read a Book',1]];
      const items=getItems(source.items,defaults,2);
      return {items:items.length===2?items:getItems(null,defaults,2)};
    }
    if(type==='materialsneeded'){
      return {items:getItems(source.items,[['Pencil',0],['Notebook',2],['Scissors',3],['Glue Stick',4],['Ruler',5],['Crayons',6]],16)};
    }
    if(type==='mustdomaydo'){
      return {
        items:getItems(source.items,[['Finish your story',0],['Check your spelling',2],['Turn in your work',7]],12),
        extra:getItems(source.extra,[['Read a book',1],['Draw a picture',6],['Play a math game',8]],12)
      };
    }
  }
  function getSoundSceneState(input,shared=false,type){
    const s=input||{},duration=Math.round(num(s.duration,15,7200,300));
    return {
      ...(type==='balloon'?{color:['red','orange','yellow','green','teal','blue','purple','pink'].includes(s.color)?s.color:'red'}:{}),
      mode:['timer','ambient'].includes(s.mode)?s.mode:'noise',duration,
      seed:Math.floor(num(s.seed,1,2147483647,1)),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),
      elapsed:shared?0:num(s.elapsed,0,duration,0),risk:shared?0:num(s.risk,0,1,0),failed:!shared&&s.failed===true
    };
  }
  const classicMode=s=>({mode:['ambient','timer'].includes(s.mode)?s.mode:'microphone',duration:num(s.duration,15,7200,300)});
  const visitorSettings=s=>({...classicMode(s),threshold:num(s.threshold,15,85,45),sensitivity:num(s.sensitivity,30,200,100)});
  const adapters={
    fishtank:visitorSettings,
    quietcritters:visitorSettings,
    butterflygarden:visitorSettings,
    sleepymonster:s=>({...visitorSettings(s),quietDelay:num(s.quietDelay,1.5,12,4.5),goalEnabled:s.goalEnabled!==false,sleepGoalSeconds:num(s.sleepGoalSeconds,30,3600,300)}),
    mysteryegg:s=>getSoundSceneState(s,true),
    beehive:s=>getSoundSceneState(s,true),
    allaboard:s=>getSoundSceneState(s,true),
    constructionsite:s=>getSoundSceneState(s,true),
    chickencoop:s=>getSoundSceneState(s,true),
    bouncingballs:s=>getSoundSceneState(s,true),
    volcano:s=>getSoundSceneState(s,true),
    balloon:s=>getSoundSceneState(s,true,'balloon'),
    wobblytower:s=>getSoundSceneState(s,true),
    constellations:s=>getSoundSceneState(s,true),
    stationrotation:s=>getClassroomState('stationrotation',s),
    firstthen:s=>getClassroomState('firstthen',s),
    choiceboard:s=>getClassroomState('choiceboard',s),
    communicationboard:s=>getClassroomState('communicationboard',s),
    popits:s=>getClassroomState('popits',s),
    texttospeech:s=>getClassroomState('texttospeech',s),
    materialsneeded:s=>getClassroomState('materialsneeded',s),
    mustdomaydo:s=>getClassroomState('mustdomaydo',s),
    documentcamera:s=>getClassroomState('documentcamera',s),
    timeline:s=>getGeographyState('timeline',s),
    globe:s=>getGeographyState('globe',s),
    communitybuilder:s=>getGeographyState('communitybuilder',s),
    solarsystem:s=>getScienceState('solarsystem',s),
    moonphases:s=>getScienceState('moonphases',s),
    circuitbuilder:s=>getScienceState('circuitbuilder',s),
    microscope:s=>getScienceState('microscope',s),
    humanbody:s=>getScienceState('humanbody',{...s,showNudity:false}),
    magnetlab:s=>getScienceState('magnetlab',s),
    magneticletters:s=>getLiteracyState('magneticletters',s),
    sentencebuilder:s=>getLiteracyState('sentencebuilder',s),
    phonicsboard:s=>getLiteracyState('phonicsboard',s),
    syllablesplitter:s=>getLiteracyState('syllablesplitter',s),
    wordfamilies:s=>getLiteracyState('wordfamilies',s),
    handwritingmodel:s=>getLiteracyState('handwritingmodel',s),
    fractionbars:s=>getMathState('fractionbars',s),
    geoboard:s=>getMathState('geoboard',s),
    numberbonds:s=>getMathState('numberbonds',s),
    rekenrek:s=>getMathState('rekenrek',s),
    placevalue:s=>getMathState('placevalue',s),
    arrays:s=>getMathState('arrays',s),
    protractor:s=>getMathState('protractor',s),
    measuringcups:s=>getMathState('measuringcups',s),
    solids:s=>getMathState('solids',s),
    longdivision:s=>getMathState('longdivision',s),
    probabilitybag:s=>getMathState('probabilitybag',s),
    meter:s=>({title:text(s.title||'Our Goal',100),goal:num(s.goal,.01,1000000,100),value:num(s.value,0,num(s.goal,.01,1000000,100),0),style:s.style==='square'?'square':'thermometer',color:/^#[0-9a-f]{6}$/i.test(s.color||'')?s.color:'#549de3'}),
    christmastree:s=>({mode:['ambient','timer'].includes(s.mode)?s.mode:'noise',duration:num(s.duration,10,7200,300),threshold:num(s.threshold,10,95,45),sensitivity:num(s.sensitivity,50,200,100),seed:Math.floor(num(s.seed,1,2147483647,1)),elapsed:0}),
    // Shared templates must not publish the teacher's class or student names.
    santaslist:s=>({title:text(s.title||"Santa's List",80),classId:'',className:'',students:[],listed:[]}),
    christmascarols:s=>({
      track:Math.round(num(s.track,0,11,0)),
      volume:Math.round(num(s.volume,0,100,55)),
      currentTime:0
    }),
    livepolls:s=>({prompt:text(s.prompt,160),options:list(s.options,8).map(o=>text(o,80)),multiple:s.multiple===true}),
    moodcheckin:s=>({allowResponseChange:s.allowResponseChange!==false}),
    respond:s=>({prompt:text(s.prompt,160)}),
    wordcloud:s=>({prompt:text(s.prompt,160),words:[]}),
    presentation:s=>{const v=s.sharedPresentation,shared=v&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.id||'')&&/^[a-zA-Z0-9_-]{1,100}$/.test(v.templateId||'')?{id:v.id,templateId:v.templateId,title:text(v.title,100),slideCount:num(v.slideCount,1,500,1),cover:typeof v.cover==='string'&&v.cover.length<=40000?raster(v.cover):''}:null;return {presentationId:'',slideIndex:0,autoplay:s.autoplay===true,loop:s.loop===true,interval:num(s.interval,2,300,5),...(shared?{sharedPresentation:shared,previewSrc:shared.cover}:{})};},
    visualdirections:s=>({cards:list(s.cards,20).filter(c=>c&&typeof c==='object').map(c=>({title:text(c.title,80),image:image(c.image),color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#4285d4'})),mode:['numbers','ordinals','sequence'].includes(s.mode)?s.mode:'numbers',layout:['vertical','horizontal','grid'].includes(s.layout)?s.layout:'grid'}),
    halloweentimer:()=>({}),
    thanksgivingtimer:()=>({}),
    adventcalendar:s=>({
      version:1,
      title:text(s.title||'Advent Calendar',60),
      days:Math.round(num(s.days,1,24,24)),
      theme:['cranberry','evergreen','midnight','frost','sugarplum'].includes(s.theme)?s.theme:'cranberry',
      style:['panels','ribbons','stars'].includes(s.style)?s.style:'panels',
      font:['classic','elegant','playful'].includes(s.font)?s.font:'elegant',
      seed:Math.floor(num(s.seed,0,99999,0)),
      cards:Array.from({length:24},(_,index)=>{
        const card=s.cards?.[index]||{};
        return {
          title:text(card.title,80),
          text:text(card.text,500),
          image:String(card.image||'').length<=18000?raster(card.image):'',
          emoji:ADVENT_EMOJIS.includes(card.emoji)?card.emoji:ADVENT_EMOJIS[0],
          color:/^#[0-9a-f]{6}$/i.test(card.color||'')?card.color:'',
          layout:['portrait','postcard','spotlight'].includes(card.layout)?card.layout:'portrait',
          fit:card.fit==='cover'?'cover':'contain',
          // Shared templates start unopened while preserving the teacher's prizes.
          opened:false
        };
      })
    }),
    christmastimer:()=>({}),
    dreidel:s=>({result:Number.isInteger(s.result)&&s.result>=0&&s.result<4?s.result:0,color:['blue','red','orange','yellow','green','purple','pink','charcoal'].includes(s.color)?s.color:'blue'}),
    menorah:s=>({candles:Array.from({length:9},(_,i)=>s.candles?.[i]===true)}),
    thankfulturkey:s=>({title:text(s.title||'Thankful Turkey',200),feathers:list(s.feathers,30).filter(v=>typeof v==='string').map(v=>text(v,60).trim()).filter(Boolean)}),
    cookafeast:s=>({title:text(s.title,200),orientation:'horizontal',barStyle:token(s.barStyle),running:false,completed:false,dish:''}),
    pumpkincarving:s=>({cuts:list(s.cuts,100).filter(p=>typeof p==='string'&&p.length<=24000&&/^[MLAZamlz0-9eE.,\s+-]+$/.test(p))}),
    pumpkinpatch:s=>({layoutVersion:3,plants:list(s.plants,24).filter(p=>p&&typeof p==='object').map(p=>({sprite:num(p.sprite,1,4,1),color:['orange','green','yellow'].includes(p.color)?p.color:'orange',x:num(p.x,5,95,50),y:num(p.y,48,94,75),size:num(p.size,7,27,15),growth:num(p.growth,0,1,0)})),progress:0,...classicMode(s),threshold:num(s.threshold,15,85,55)}),
    trickortreat:s=>({variant:Math.round(num(s.variant,0,7,0)),lastKnock:-1,reward:null}),
    manipulativeclock:s=>({minutes:Math.round(num(s.minutes,0,719,610)),showTime:s.showTime!==false}),
    scale:s=>{
      const weight=v=>Math.round(num(v,.01,9999.99,3)*100)/100;
      const pan=values=>list(values,30).filter(v=>['apple','cube','ball','bell'].includes(v)||Number.isFinite(v)).map(v=>typeof v==='number'?weight(v):v);
      return {left:pan(s.left),right:pan(s.right),custom:weight(s.custom),totals:s.totals!==false};
    },
    pieslicer:s=>{
      const parts=Math.round(num(s.parts,1,16,4));
      return {parts,donut:s.donut===true,selected:Array.from({length:parts},(_,i)=>s.selected?.[i]===true)};
    },
    soundboxes:s=>({
      count:Math.round(num(s.count,2,5,3)),slider:s.slider===true,progress:num(s.progress,0,1000,0),multicolor:s.multicolor===true,
      letters:list(s.letters,5).map(v=>text(v,3)),colors:list(s.colors,5).map(v=>/^#[a-f0-9]{6}$/i.test(v)?v:null),
      slots:list(s.slots,5).map(v=>Number.isInteger(v)&&v>=0&&v<5?v:-1)
    }),
    counters:s=>({...(s.layoutVersion===2?{layoutVersion:2}:{}),pieces:list(s.pieces,200).filter(p=>p&&['red','blue','yellow','green'].includes(p.color)).map(p=>({color:p.color,x:num(p.x,-20000,20000,0),y:num(p.y,-20000,20000,0)}))}),
    tenssticks:s=>({pieces:list(s.pieces,120).filter(p=>p&&typeof p==='object').map((p,i)=>({id:'piece-'+i,value:[1,10,100].includes(p.value)?p.value:1,scale:p.scale===.7?.7:1,x:num(p.x,0,640,0),y:num(p.y,0,340,0)}))}),
    tensblock:s=>({value:[1,10,100].includes(s.value)?s.value:1}),
    lavalamp:s=>({color:token(s.color)}),
    countdown:s=>({event:text(s.event,120),target:Number.isFinite(Date.parse(s.target))?new Date(s.target).toISOString():'',unit:['weeks','days','hours','minutes','seconds'].includes(s.unit)?s.unit:'days'}),
    classroomjobs:s=>({version:1,classId:'',assignments:{},allowMultiple:s.allowMultiple===true,jobs:list(s.jobs,100).filter(j=>j&&typeof j==='object').map((j,i)=>({id:'job-'+i,title:text(j.title,60),icon:text(j.icon,12),image:raster(j.image)}))}),

    progressbar:s=>({title:text(s.title,200),orientation:token(s.orientation),barStyle:token(s.barStyle),startIconSrc:image(s.startIconSrc),endIconSrc:image(s.endIconSrc),running:false}),
    essentialquestion:s=>({question:text(s.question,2000),subheading:text(s.subheading,500)}),
    vocabulary:s=>({cards:list(s.cards,100).map(v=>({word:text(v.word,100),definition:text(v.definition,800)})),showDefinitions:s.showDefinitions!==false,size:token(s.size)}),
    venndiagram:s=>({title:text(s.title,100),mode:s.mode==='3'?'3':'2',headings:{a:text(s.headings?.a,100),b:text(s.headings?.b,100),c:text(s.headings?.c,100)},selectedRegion:1,items:list(s.items,100).map((v,i)=>({id:`item-${i}`,text:text(v.text,500),region:num(v.region,1,7,1)}))}),
    customflashcards:s=>({sets:list(s.sets,20).map((v,i)=>({id:`set-${i}`,name:text(v.name,40),cards:list(v.cards,60).map((c,j)=>({id:`card-${i}-${j}`,text:text(c.text,180),imageSrc:raster(c.imageSrc),imageName:text(c.imageName,120)}))})),completed:false}),
    abc:s=>({mode:token(s.mode),redVowels:s.redVowels!==false,completed:false}),
    numberflashcards:s=>({mode:token(s.mode),completed:false}),
    cvcword:s=>({category:token(s.category),completed:false}),
    highfrequency:s=>({grade:token(s.grade),completed:false}),
    robothfw:s=>({grade:token(s.grade),completed:false,started:false}),
    noise:s=>({version:1,...classicMode(s),threshold:num(s.threshold,10,100,70),sensitivity:num(s.sensitivity,50,200,100),view:token(s.view)}),
    randomnumber:s=>({min:num(s.min,-1000000,1000000,1),max:num(s.max,-1000000,1000000,100)}),
    squishy:s=>({version:1,color:token(s.color)}),
    colorpicker:s=>({color:token(s.color)}),
    interactive:s=>({mode:token(s.mode)}),
    musicscore:s=>({tempo:num(s.tempo,40,200,100),rows:num(s.rows,1,4,1),labels:s.labels!==false,notes:list(s.notes,256).map(n=>({beat:num(n.beat,0,63,0),pitch:num(n.pitch,0,127,60),duration:[1,2,4].includes(n.duration)?n.duration:1,rest:n.rest===true}))}),
    meditation:s=>({version:4,inhaleSeconds:num(s.inhaleSeconds,1,30,4),exhaleSeconds:num(s.exhaleSeconds,1,30,6),durationSeconds:num(s.durationSeconds,10,7200,60),showCues:s.showCues!==false,palette:token(s.palette)}),
    sentenceexpansion:s=>({version:1,source:list(s.source,2).map(v=>text(v)),draft:list(s.source,2).map(v=>text(v)),history:[],image:raster(s.image)}),
    wordweb:s=>({center:text(s.center,300),nodes:list(s.nodes,24).map((n,i)=>({id:`node-${i}`,text:text(n.text,400)}))}),
    image:s=>{
      const src=templateImage(s.src),previewSrc=templateImage(s.previewSrc)||src;
      const attribution=s.attribution&&typeof s.attribution==='object'?{
        url:src,
        sourceUrl:commonsSource(s.attribution.sourceUrl),
        title:text(s.attribution.title,180),
        creator:text(s.attribution.creator,240),
        license:text(s.attribution.license,100)
      }:null;
      return {src,previewSrc,border:token(s.border),borderColor:token(s.borderColor),...(attribution?.sourceUrl?{attribution}: {})};
    },
    youtube:s=>{let id='';try{const u=new URL(s.url);if(['youtube.com','www.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(u.hostname))id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.split('/').pop();}catch{}const url=/^[\w-]{11}$/.test(id)?`https://www.youtube.com/watch?v=${id}`:'';return {url,loaded:Boolean(url&&s.loaded)};},
    visualschedule:s=>({segments:list(s.segments,40).map(v=>({title:text(v.title,200),time:text(v.time,40),iconSrc:image(v.iconSrc),complete:false,size:num(v.size,24,150,44)}))}),
    todo:s=>({rows:list(s.rows,50).map(v=>({text:text(v.text,400),checked:false}))}),
    spreadsheet:s=>{const cells={},pictures={},formats={};for(const [key,value] of Object.entries(s.cells||{}).slice(0,1000))if(/^[A-Z][1-9][0-9]?$/.test(key))cells[key]=text(value,2000);for(const [key,value] of Object.entries(s.pictures||{}).slice(0,100))if(/^[A-Z][1-9][0-9]?$/.test(key)&&raster(value))pictures[key]=raster(value);for(const [key,f] of Object.entries(s.formats||{}).slice(0,1000)){if(!/^[A-Z][1-9][0-9]?$/.test(key)||!f)continue;const out={};for(const k of ['bold','italic','underline','strike'])if(f[k]===true)out[k]=true;for(const k of ['font','color','highlight','align','block'])if(token(f[k]))out[k]=token(f[k]);out.size=num(f.size,10,64,16);formats[key]=out;}return{version:3,rows:num(s.rows,1,99,12),cols:num(s.cols,1,26,6),cells,pictures,formats,columnWidths:list(s.columnWidths,26).map(v=>num(v,48,600,96)),rowHeights:list(s.rowHeights,99).map(v=>num(v,24,240,29))};}
  };
  const rich=new Set(['sticky','richtext','textbubble','essentialquestion']);
  function sanitize(snapshot,{knownTypes,presentationSources=false}={}){
    if(!snapshot||typeof snapshot!=='object')throw new Error('Choose a board to share.');
    if(snapshot.templateVersion!==undefined&&snapshot.templateVersion!==VERSION)throw new Error('This template format needs a newer app. Refresh before importing.');
    const warnings=new Set(),types=knownTypes?new Set(knownTypes):null;let count=0;
    function tile(raw,tab=false){
      if(!raw||typeof raw!=='object'||!/^[-a-z0-9]{1,60}$/.test(raw.type||''))return null;
      if(raw.type==='rainbowbreath'){raw={...raw,type:'meditation',dataset:{...raw.dataset,tileSkin:'meditation-rainbow'}};warnings.add('Rainbow Breath updated to the Meditation rainbow skin');}
      if(++count>100)throw new Error('Templates can contain at most 100 tiles, including tabs.');
      if(types&&!types.has(raw.type)){warnings.add(`${raw.type}: unavailable tile omitted`);return null;}
      if(Number(raw.templateTileVersion||1)>1){warnings.add(`${raw.type}: newer tile format omitted`);return null;}
      const t=raw.transform||{},out={templateTileVersion:1,id:`template-${count}`,schemaVersion:2,type:raw.type,transform:{left:num(t.left,-100000,100000,0),top:num(t.top,-100000,100000,0),width:num(t.width,80,2400,320),height:num(t.height,60,2400,240),uniformScale:num(t.uniformScale,.25,4,1),rotation:num(t.rotation,-360,360,0)},zIndex:count,dataset:{}};
      for(const key of ['bg','font','text','color','barColor','shape','orientation','tileSkin','timerColor','timerShape','interactiveMode','squishyColor','shapeColor','candleColor','appearanceBorderStyle','appearanceBorderSize','appearanceBorderColor','pieFlavor','pumpkinFace','pumpkinLit','tileHeadingHidden','blockValue'])if(token(raw.dataset?.[key]))out.dataset[key]=token(raw.dataset[key]);
      if(rich.has(raw.type))out.editables=list(raw.editables,3).map((v,i)=>({index:i,html:html(v.html)}));
      if(adapters[raw.type])out.special=adapters[raw.type](raw.type==='progressbar'?{...raw.special,title:raw.special?.title??list(raw.fields).find(f=>f.index===0)?.value}:raw.special||{});
      else if(!rich.has(raw.type)&&raw.type!=='sticker')warnings.add(`${raw.type}: activity and content reset; layout and appearance kept`);
      if(raw.type==='presentation'&&presentationSources&&!out.special.sharedPresentation&&/^[a-zA-Z0-9_-]{1,80}$/.test(raw.special?.presentationId||''))out.special.presentationId=raw.special.presentationId;
      if(raw.type==='sticker'){out.sticker={emoji:text(raw.sticker?.emoji,20),src:image(raw.sticker?.src),name:text(raw.sticker?.name,80),aspect:num(raw.sticker?.aspect,.1,10,1)};if(!out.sticker.emoji&&!out.sticker.src){warnings.add('An unavailable sticker was omitted');return null;}}
      if(raw.type==='image'&&raw.special?.src&&!out.special.src)warnings.add('External or oversized image omitted; use an embedded image under 300 KB or an Image Search result');
      if(!tab&&raw.tabs){const items=list(raw.tabs.items,20).map(v=>tile(v,true)).filter(Boolean);if(items.length>1)out.tabs={active:0,items};}
      return out;
    }
    const objects=list(snapshot.objects,101).map(v=>tile(v)).filter(Boolean);
    const result={templateVersion:VERSION,schemaVersion:2,theme:token(snapshot.theme)||'light',objects,frames:list(snapshot.frames,30).map((f,i)=>({id:`frame-${i}`,name:text(f.name,40),centerX:num(f.centerX,-100000,100000,0),centerY:num(f.centerY,-100000,100000,0),scale:num(f.scale,.1,4,1)})),calendarEvents:[],preview:[]};
    if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_BYTES)throw new Error('This template is too large. Use fewer or smaller images (600 KB total).');
    return {snapshot:result,warnings:[...warnings]};
  }
  function words(value){return text(value,8000).toLowerCase().match(/[\p{L}\p{N}]{2,32}/gu)||[];}
  const api=Object.freeze({VERSION,MAX_BYTES,sanitize,words,text,escape,getMathState,getLiteracyState,getScienceState,getGeographyState,getClassroomState,getSoundSceneState});
  if(typeof module!=='undefined')module.exports=api;else root.TeacherTilesTemplateContract=api;
})(globalThis);
