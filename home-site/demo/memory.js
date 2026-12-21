// This runs before any app code. No real browser storage is read or written.
(()=>{const storage=()=>{const data=new Map();return {getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>[...data.keys()][i]??null,get length(){return data.size}}};
for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:storage(),configurable:false});
Object.defineProperty(window,'indexedDB',{value:undefined,configurable:false});
localStorage.setItem('teachertiles-class-rosters-v1:local',JSON.stringify([{id:'demo-class',name:'Our Class',students:['Alex','Avery','Charlie','Jordan','Morgan','Riley','Sam','Taylor'],starChart:{studentStars:{Alex:4,Avery:3,Charlie:5,Jordan:2,Morgan:4,Riley:3,Sam:2,Taylor:5}},classMeter:{fill:65,wins:2}}]));
const date=new Date().toLocaleDateString('en-CA');localStorage.setItem('teachertiles-lesson-planner-v1',JSON.stringify([{id:'reading',label:'Reading Workshop',date,start:'09:00',end:'09:45',description:'Read together, discuss the big idea, and write a response.'},{id:'math',color:'sky',label:'Math Groups',date,start:'10:00',end:'10:45',description:'Build numbers with manipulatives. Practice and share strategies.'},{id:'science',color:'mint',label:'Science Exploration',date,start:'11:00',end:'11:45',description:'Observe, ask questions, and record what you discover.'}]));
// No cosmetics shelf in these frames. Skip building hundreds of hidden
// sticker images (including remote flag art) during every board startup.
window.TeacherTilesDemo=true;
window.TeacherTilesGeneratedStickerPacks=[];
window.TeacherTilesStickerPacks=[];
const mode=new URLSearchParams(location.search).get('mode');
// Handle inline previews before the board registers its own zoom and tile
// listeners. Leave the full playground and any opened editor in control.
if(['planning','stars','meter'].includes(mode)){
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
    if(event.target.closest?.('#lesson-planner-panel, dialog[open]'))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    parent.postMessage({type:'demo-scroll',delta},location.origin);
  },{capture:true,passive:false});
}
if(mode==='tour'||mode==='stars'||mode==='meter'){
  const [roster]=JSON.parse(localStorage.getItem('teachertiles-class-rosters-v1:local'));
  roster.name='Room 12';
  roster.logo='🌱';
  roster.gradeLevel='3';
  const icons=['🦊','🐼','🐸','🐯','🐝','🐨','🐙','🦁'];
  roster.studentProfiles=Object.fromEntries(roster.students.map((name,i)=>['student:'+name.toLowerCase(),{emoji:icons[i]}]));
  localStorage.setItem('teachertiles-class-rosters-v1:local',JSON.stringify([roster]));
}
if(mode==='tour'){
  // The walkthrough simulates button presses and awards. Only its private
  // in-memory settings are silent. Hands-on examples keep normal feedback.
  localStorage.setItem('teachertiles-app-preferences-v1',JSON.stringify({masterVolume:0,uiMuted:true}));
  if(innerWidth<900)localStorage.setItem('teachertiles-planner-drawer-collapsed','true');
  const monday=new Date();
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const blocks=[];
  // Grade 3. Tuesday's science block is edited during the walkthrough.
  const lessons=[
    ['Reading','sun','08:30','09:15',[
      'Preview a forest field guide.', 'Use captions to identify trees.',
      'Find the main idea in a passage about owls.', 'Compare two texts about foxes.',
      'Share a favorite forest fact.'
    ]],
    ['Math','sky','10:00','10:45',[
      'Sort leaves by shape.', 'Tally each leaf type.', 'Make a bar graph of the tallies.',
      'Compare the tallest and shortest bars.', 'Write two questions about the graph.'
    ]],
    ['Science','mint','09:15','10:00',[
      ['Habitats','What do living things need?'], ['Forest Life','List three plants or animals that live in a forest.'],
      ['Animal Needs','Match each animal to food and shelter.'],
      ['Food Chains','Trace a chain from acorn to mouse to owl.'],
      ['Forest Models','Label food, water and shelter in a forest.']
    ]]
  ];
  for(let day=0;day<5;day++){
    const d=new Date(monday);
    d.setDate(d.getDate()+day);
    for(const [i,[subject,color,start,end,week]] of lessons.entries()){
      if(!week[day])continue;
      const [label,description]=Array.isArray(week[day])?week[day]:[subject,week[day]];
      blocks.push({id:'d'+day+'b'+i,label,color,description,start,end,date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});
    }
  }
  localStorage.setItem('teachertiles-lesson-planner-v1',JSON.stringify(blocks));
}
})();
