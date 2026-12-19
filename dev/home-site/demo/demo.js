(()=>{
const modes={morning:[['attendance',36,100],['visualschedule',924,100],['timer',1332,40],['clock',1332,568]],lesson:[['abc',40,40],['writinglines',550,40],['progressbar',40,690],['visualdirections',1150,40]],mindfulness:[['fishtank',40,40],['sleepymonster',670,40],['butterflygarden',1300,40],['chime',40,560],['transitionbell',1300,435]],planningboard:[['calendar',40,40],['sticky',690,40],['todo',690,380],['reminders',1120,40]],planning:[['lessonplannertile',28,28]],stars:[['starchart',16,16]],meter:[['classmeter',28,28]]};
const layouts={morning:[1742,838],lesson:[1950,960],mindfulness:[1820,950],planningboard:[1590,850],planning:[706,696],stars:[1032,520],meter:[476,666]};
const key=new URLSearchParams(location.search).get('mode')||'morning';let selected=modes[key]?key:'morning';let actualSize=false;let wasCompact=null;let dimensions=layouts[selected];
for(const child of document.body.children){if(!['SCRIPT','STYLE','LINK','TEMPLATE'].includes(child.tagName)&&!['workspace','lesson-planner-panel'].includes(child.id))child.classList.add('demo-chrome')}
// Demo-only: no skin picker is registered, including on duplicated tiles.
window.TeacherTilesSkins.setup=()=>{};
document.querySelectorAll('#workspace>.module').forEach(m=>{m._cleanup?.();m.remove()});
const pbis=['stars','meter'].includes(selected);
const examples=pbis?[...modes.stars,...modes.meter]:modes[selected];
const tileObserver=pbis||selected==='planning'?new ResizeObserver(fit):null;
function addExample(type,x,y){
 const m=createModule(type,1000,1000,{record:false});m.style.left=x+'px';m.style.top=y+'px';m.querySelectorAll('[data-native-src]').forEach(image=>image.src=image.dataset.nativeSrc);
 if(type==='attendance')m._boardSetState({className:'Our Class',students:['Alex','Avery','Charlie','Jordan','Morgan','Riley','Sam','Taylor'],assignments:{Alex:'present',Avery:'present',Charlie:'present',Jordan:'present',Morgan:'present',Riley:'present',Sam:'default',Taylor:'present'}});
 if(type==='starchart'||type==='classmeter')m._boardSetState({classId:'demo-class',showAllStudents:true});
 if(type==='sticky')m.querySelector('.sticky-editor').innerHTML='<strong>Forest Habitats</strong><p>Where do animals find shelter?</p><p>Draw a forest home and label two things an animal needs.</p>';
 if(type==='todo'){m.querySelector('.todo-title').value='Lesson Prep';m._boardSetState({rows:[{text:'Choose a read-aloud',checked:true},{text:'Gather materials',checked:false},{text:'Prepare group activities',checked:false},{text:'Review tomorrow’s plan',checked:false}]})}
 if(type==='reminders'){m._boardSetState({items:[{id:'demo-materials',text:'Set out science materials',dueAt:Date.now()+3600000,inbox:false,popup:true,desktop:false},{id:'demo-plan',text:'Review tomorrow’s lesson',dueAt:Date.now()+7200000,inbox:false,popup:true,desktop:false}]});const desktop=m.querySelector('[name="desktop"]');desktop.disabled=true;desktop.closest('label').hidden=true;}
 if(type==='timer')m._boardTimerSetState({total:600,left:420,running:false,finished:false});
 if(type==='abc')m._boardSetState({...m._boardGetState(),current:'A',mode:'uppercase'});
 if(type==='writinglines')m._boardSetState({mode:'type',lineCount:4,lines:['Aa   Bb   Cc','A bear can climb.','A bird can fly.','']});
 if(type==='progressbar')m._boardSetState({title:'Reading Time',initializedAt:Date.now()-600000,targetAt:Date.now()+900000,running:true,orientation:'horizontal',barStyle:'glass'});
 if(type==='visualdirections'){
   const base=location.pathname.endsWith('/tile-demo.html')?'':'../../';
   const cards=[['Cut',58],['Write',59],['Use Your Computer',65]].map(([title,id])=>({title,image:base+'tiles/visual-directions/assets/'+id+'.png'}));
   m._boardSetState({mode:'numbers',layout:'horizontal',cards});
 }
 if(type==='fishtank')m._boardSetState({mode:'ambient',fish:[0,1,3,5,6,8]});
 if(type==='sleepymonster')m._boardSetState({mode:'ambient',state:'sleep-back',x:.5,cycleSleepSeconds:65});
 if(type==='butterflygarden')m._boardSetState({mode:'ambient',ambientRun:120,flowers:Array.from({length:12},(_,i)=>({assetIndex:i%6,x:.1+(i%6)*.15,base:.03+(i%3)*.04,scale:.7+(i%3)*.1,growth:1}))});
 tileObserver?.observe(m);
 return m;
}
for(const example of examples)addExample(...example);
if(selected==='planning'){
 const previewTypes=['lessonplannertile',...modes.planningboard.map(row=>row[0]),...modes.lesson.map(row=>row[0])];
 window.showPlanningTile=type=>{
   if(!previewTypes.includes(type))return;
   const current=workspace.querySelector('.module:not([hidden])');
   if(current?.dataset.type===type)return;
   const tile=workspace.querySelector('.module[data-type="'+type+'"]')||addExample(type,10,10);
   if(current?.dataset.type==='lessonplannertile'&&!document.getElementById('lesson-planner-panel').hidden){
     document.getElementById('lesson-planner-close').click();
   }
   if(current)current.hidden=true;
   tile.hidden=false;
   fit();
 };
}
if(pbis){
  window.showPbis=mode=>{
    if(!['stars','meter'].includes(mode))return;
    selected=mode;
    for(const tile of workspace.querySelectorAll('.module')){
      tile.hidden=tile.dataset.type!==modes[mode][0][0];
    }
    fit();
  };
  window.showPbis(selected);
}
function fit(){
 if(!innerWidth||!innerHeight)return;
 if(pbis||selected==='planning'){
   const tile=workspace.querySelector('.module:not([hidden])');
   if(selected==='planning'){
     const type=tile.dataset.type;
     // Let each native tile reflow before scaling. Respect the app's minimum dimensions.
     const planner=type==='lessonplannertile';
     tile.style.width=Math.max(planner?430:0,innerWidth-20)+'px';
     if(!['writinglines','progressbar','visualdirections'].includes(type)){
       tile.style.height=Math.max(planner?600:0,innerHeight-20)+'px';
     }
   }
   dimensions=[tile.offsetWidth+20,tile.offsetHeight+20];
   tile.style.left=tile.style.top='10px';
 }
 const compact=innerWidth<640&&['morning','lesson','mindfulness','planningboard'].includes(selected);if(compact!==wasCompact){wasCompact=compact;if(compact){let y=40;const width=Math.max(...[...workspace.querySelectorAll('.module')].map(m=>m.offsetWidth))+80;for(const [type] of modes[selected]){const m=workspace.querySelector(`[data-type="${type}"]`);m.style.left=(width-m.offsetWidth)/2+'px';m.style.top=y+'px';y+=m.offsetHeight+40}dimensions=[width,y]}else if(!pbis&&selected!=='planning'){dimensions=layouts[selected];for(const [type,x,y] of modes[selected]){const m=workspace.querySelector(`[data-type="${type}"]`);m.style.left=x+'px';m.style.top=y+'px'}}}const [width,height]=dimensions;if(compact)parent.postMessage({type:'demo-height',height:Math.ceil(height*Math.min(innerWidth/width,1))},'*');boardCamera.scale=actualSize?1:Math.min(innerWidth/width,innerHeight/height,1);boardCamera.x=actualSize?0:(innerWidth-width*boardCamera.scale)/2;boardCamera.y=actualSize?0:(innerHeight-height*boardCamera.scale)/2;applyBoardCamera()}
fit();window.addEventListener('resize',fit);
window.addEventListener('message',event=>{if(event.source!==parent)return;if(event.data?.type==='demo-zoom'){actualSize=event.data.actual;fit()}});
// Allow normal page scrolling through the embedded board; Ctrl+wheel keeps native board zoom.
document.addEventListener('wheel',event=>{if(event.ctrlKey||event.target.closest('#lesson-planner-panel'))return;const scrollable=event.target.closest('.lessonplanner-list,.visualschedule-items,.lesson-plan-tile__body');if(scrollable&&scrollable.scrollHeight>scrollable.clientHeight)return;event.preventDefault();event.stopImmediatePropagation();parent.postMessage({type:'demo-scroll',delta:event.deltaY},'*')},{capture:true,passive:false});
// Keep the demo focused on its sample tiles. No app navigation or external links.
document.addEventListener('contextmenu',event=>{if(!event.target.closest('.module')){event.preventDefault();event.stopImmediatePropagation()}},true);
document.body.classList.add('demo-ready');parent.postMessage({type:'demo-ready',mode:selected},'*');
})();

