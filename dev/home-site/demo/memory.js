// This runs before any app code. No real browser storage is read or written.
(()=>{const storage=()=>{const data=new Map();return {getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear(),key:i=>[...data.keys()][i]??null,get length(){return data.size}}};
for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:storage(),configurable:false});
Object.defineProperty(window,'indexedDB',{value:undefined,configurable:false});
localStorage.setItem('teachertiles-class-rosters-v1:local',JSON.stringify([{id:'demo-class',name:'Our Class',students:['Alex','Avery','Charlie','Jordan','Morgan','Riley','Sam','Taylor'],starChart:{studentStars:{Alex:4,Avery:3,Charlie:5,Jordan:2,Morgan:4,Riley:3,Sam:2,Taylor:5}},classMeter:{fill:65,wins:2}}]));
const date=new Date().toLocaleDateString('en-CA');localStorage.setItem('teachertiles-lesson-planner-v1',JSON.stringify([{id:'reading',label:'Reading Workshop',date,start:'09:00',end:'09:45',description:'Read together, discuss the big idea, and write a response.'},{id:'math',label:'Math Groups',date,start:'10:00',end:'10:45',description:'Build numbers with manipulatives. Practice and share strategies.'},{id:'science',label:'Science Exploration',date,start:'11:00',end:'11:45',description:'Observe, ask questions, and record what you discover.'}]));
if(new URLSearchParams(location.search).get('mode')==='tour'){
  const [roster]=JSON.parse(localStorage.getItem('teachertiles-class-rosters-v1:local'));
  roster.name='Room 12';
  localStorage.setItem('teachertiles-class-rosters-v1:local',JSON.stringify([roster]));
  const monday=new Date();
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const blocks=[];
  const lessons=[
    ['Reading','sun','Read in pairs.','08:30','09:15'],
    ['Math Groups','sky','Build equal groups.','09:15','10:00'],
    ['Habitats','mint','Sketch a forest habitat.','10:00','10:45']
  ];
  for(let day=0;day<5;day++){
    const d=new Date(monday);
    d.setDate(d.getDate()+day);
    for(const [i,[label,color,description,start,end]] of lessons.entries()){
      if(day===1&&i===1)continue;
      blocks.push({id:'d'+day+'b'+i,label,color,description,start,end,date:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});
    }
  }
  localStorage.setItem('teachertiles-lesson-planner-v1',JSON.stringify(blocks));
}
})();
