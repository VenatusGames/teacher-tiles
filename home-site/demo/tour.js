// The tour runs inside the memory-only board. Its only input is the parent player's clock.
TeacherTilesBoard.load(TeacherTilesBoard.blank());
const $=s=>document.querySelector(s);
function css(path){
  const link=document.createElement('link');
  link.rel='stylesheet';link.href=path;
  const ready=new Promise(resolve=>{link.onload=link.onerror=resolve});
  document.head.append(link);
  return ready;
}
const styles=css(new URL('./tour.css?v=4',import.meta.url));
document.body.classList.add('showcase');
function node(cls,html=''){
  const el=document.createElement('div');
  el.className=cls;
  el.innerHTML=html;
  document.body.append(el);
  return el;
}
function write(el,text){if(el.textContent!==text)el.textContent=text}
function tile(type){return createModule(type,1000,1000,{record:false})}
function center(el){
  const r=el.getBoundingClientRect();
  return [r.x+r.width/2,r.y+r.height/2];
}
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,p)=>a+(b-a)*p;
function ease(t,start,length=.65){
  const p=clamp((t-start)/length);
  return p*p*(3-2*p);
}
const cursor=node('tour-pointer','<svg viewBox="0 0 40 46"><path d="M4 4 34 24 20 26 13 40Z" fill="#17243a" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>');
const ripple=node('tour-ripple');
function point(t,keys,clicks){
  const i=keys.findIndex(k=>k[0]>t);
  const a=keys[i<0?keys.length-1:Math.max(i-1,0)],b=keys[i<0?keys.length-1:i];
  const p=a===b?0:ease(t,a[0],b[0]-a[0]);
  const x=mix(a[1],b[1],p),y=mix(a[2],b[2],p);
  const hit=clicks.find(at=>t>=at&&t<at+.48);
  cursor.style.opacity=(1-ease(t,9,.55))*ease(t,0,.4);
  cursor.style.transform='translate('+(x-4)+'px,'+(y-4)+'px) scale('+(hit?1-.17*Math.sin((t-hit)/.48*Math.PI):1)+')';
  ripple.hidden=!hit;
  if(hit){
    ripple.style.transform='translate('+(x-22)+'px,'+(y-22)+'px) scale('+(.3+(t-hit)*2.4)+')';
    ripple.style.opacity=1-(t-hit)/.48;
  }
}
// Use the current app's own planner, class dialogs and Star Chart. The only
// data in this board is the sample week and roster initialized by memory.js.
const planner=$('#lesson-planner-panel');
const editor=$('#lesson-planner-editor');
const notes='List three plants or animals that live in a forest.';
let editing=false,dayView;
function planning(t,mobile){
  if(dayView!==mobile){
    if(editing)$('#lesson-planner-editor-close').click();
    editing=false;
    dayView=mobile;
    if(mobile){
      // Day view uses the current date. Move to the Tuesday of the sample week.
      $('#lesson-planner-today').click();
      const delta=1-(new Date().getDay()+6)%7;
      const arrow=$(delta>0?'#lesson-planner-next':'#lesson-planner-prev');
      for(let i=0;i<Math.abs(delta);i++)arrow.click();
    }else $('[data-planner-view="week"]').click();
  }
  const toggle=$('#lesson-planner-drawer-toggle');
  if(toggle.getAttribute('aria-expanded')==='true')toggle.click();
  const block=$('.lesson-schedule-block[data-lesson-block="d1b2"]');
  if(!block){cursor.style.opacity=0;ripple.hidden=true;return}
  const target=center(block);
  const open=t>=1.85&&t<8.65;
  if(open!==editing){
    if(open)block.click();
    else $('#lesson-planner-editor-close').click();
    editing=open;
  }
  const field=editor.querySelector('.planner-notes-input');
  const save=editor.querySelector('.lesson-planner-save');
  if(open){
    const value=notes.slice(0,Math.floor(notes.length*clamp((t-3.2)/3.6)));
    if(field.textContent!==value){
      field.textContent=value;
      field.dispatchEvent(new Event('input',{bubbles:true}));
    }
    const card=editor.querySelector('form');
    card.scrollTop=ease(t,2.25,.65)*Math.max(0,card.scrollHeight-card.clientHeight);
  }
  const from=[innerWidth*.29,innerHeight*.33];
  if(t<1.85)point(t,[[0,...from],[1.65,...target]],[1.85]);
  else if(open)point(t,[[1.85,...target],[3.1,...center(field)],[6.9,...center(field)],[8.35,...center(save)]],[3.1]);
  else point(t,[[8.65,...target]],[]);
}
const roster=readClassRosters().find(c=>c.id==='demo-class');
const classes=$('#profile-classes-panel'),profile=$('.cs-detail');
const chart=tile('starchart');
chart._boardSetState({classId:roster.id,showAllStudents:true});
setTileAudioState(chart,{enabled:false},{notify:false});
let step='',awarded=false,classPoint,studentPoint;
function closeClasses(){
  if(profile.open)profile.close();
  if(classes.open)classes.close();
  document.body.append(cursor,ripple);
  step='';
}
function classView(t,paused){
  const next=t<1.85?'library':t<3.9?'roster':t<5.95?'student':'chart';
  if(step!==next){
    if(next!=='chart'&&awarded){
      writeClassStarChart(roster.id,roster.starChart);
      awarded=false;
    }
    if(next==='chart')closeClasses();
    else{
      if(!classes.open||next==='library'){
        closeClasses();
        $('#profile-classes-button').click();
      }
      const openClass=classes.querySelector('.cs-class-open');
      if(next!=='library'&&openClass){
        classPoint=center(openClass);
        openClass.click();
      }
      if(next==='roster'&&profile.open)profile.close();
      if(next==='student'&&!profile.open){
        const student=classes.querySelectorAll('.cs-student-card')[1];
        studentPoint=center(student);
        student.click();
      }
      (profile.open?profile:classes).append(cursor,ripple);
    }
    step=next;
  }
  if(step==='library'){
    classPoint=center(classes.querySelector('.cs-class-open'));
    point(t,[[0,innerWidth*.55,170],[1.5,...classPoint]],[1.58]);
  }else if(step==='roster'){
    studentPoint=center(classes.querySelectorAll('.cs-student-card')[1]);
    point(t,[[2.35,...classPoint],[3.55,...studentPoint]],[1.58,3.63]);
  }else if(step==='student'){
    point(t,[[4.4,...studentPoint],[5.65,...center(profile.querySelector('.cs-detail-hero'))]],[3.63]);
  }else{
    const scale=Math.min(1,(innerWidth-50)/chart.offsetWidth,(innerHeight-50)/chart.offsetHeight);
    chart.style.transformOrigin='top left';
    chart.style.transform='scale('+scale+')';
    const w=chart.offsetWidth*scale,h=chart.offsetHeight*scale;
    chart.style.left=(innerWidth-w)/2+'px';
    chart.style.top=(innerHeight-h)/2+'px';
    const row=chart.querySelector('[aria-label="Award a star to Avery"]');
    point(t,[[5.95,innerWidth*.68,innerHeight*.76],[7.85,...center(row)]],[8.1]);
    const award=t>=8.1;
    if(awarded!==award){
      awarded=award;
      // Play the native star flight during playback. Seeking is deterministic.
      if(award&&!paused)row.click();
      else writeClassStarChart(roster.id,{studentStars:{...roster.starChart.studentStars,[starChartStudentKey('Avery')]:award?4:3}});
    }
  }
}
const avatar='<span class="cs-avatar" style="--avatar-hue:212">🐼</span>';

const connect=node('tour-connect','<section class="tc-device"><div class="tc-kicker"><i></i>Student View</div>'+avatar+'<h2>What lives in a forest?</h2><div class="tc-field"></div><div class="tc-send">Send</div></section><section class="tc-cloud"><div class="tc-kicker"><i></i>Teacher Board</div><h2>What lives in a forest?</h2><div class="tc-words"></div><small></small></section>');
const words=connect.querySelector('.tc-words'),send=connect.querySelector('.tc-send');
const responses=['trees','foxes','owls','bears','foxes','moss','deer','trees','foxes','ferns','owls','foxes','rabbits','trees','foxes','owls','foxes'];
let count;
function classConnect(t){
  const value='foxes'.slice(0,Math.floor(5*clamp((t-1.3)/2.5)));
  const sent=t>=4.98;
  write(connect.querySelector('.tc-field'),value);
  write(send,sent?'✓  Sent':'Send');
  send.classList.toggle('sent',sent);
  const next=sent?Math.min(responses.length,5+Math.floor((t-4.98)*3)):4;
  if(count!==next){
    count=next;
    const totals=new Map();
    for(const word of responses.slice(0,count))totals.set(word,(totals.get(word)||0)+1);
    // Animate only words that already have positions. A new label would
    // otherwise fly in from the SVG origin, outside the cloud.
    for(const word of words.querySelectorAll('text'))word.classList.add('placed');
    TeacherTilesWordCloud.render(words,[...totals].map(([text,count])=>({text,count})));
    connect.querySelector('small').textContent=count+' responses';
  }
  const entry=center(connect.querySelector('.tc-field'));
  point(t,[[0,340,155],[1.25,...entry],[3.75,...entry],[4.9,...center(send)],[5.4,...center(send)],[7.7,...center(words)]],[1.25,4.98]);
}
const chapters={planning:t=>planning(t,innerWidth<900),class:classView,connect:classConnect};
const layers={planning:[planner],class:[chart],connect:[connect]};
let current;
window.renderTour=(chapter,time,paused)=>{
  if(current!==chapter){
    if(current==='class')closeClasses();
    if(current==='planning'){TeacherTilesLessonPlanner.close();editing=false;dayView=undefined}
    if(chapter==='planning')TeacherTilesLessonPlanner.open(TeacherTilesLessonPlanner.getPlanners()[0].id);
    current=chapter;
    for(const [id,nodes] of Object.entries(layers)){
      for(const el of nodes)el.classList.toggle('offstage',id!==chapter);
    }
  }
  document.body.classList.toggle('tour-paused',paused);
  // The Board chapter plays a capture of the production controls in the parent.
  if(chapter==='board'){
    cursor.style.opacity=0;
    ripple.hidden=true;
    return;
  }
  chapters[chapter](time,paused);
};
await styles;
document.body.classList.add('demo-ready');
window.renderTour('board',0,true);
parent.postMessage({type:'tour-ready'},location.origin);
