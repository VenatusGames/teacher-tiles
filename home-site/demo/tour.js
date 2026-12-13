// The tour runs inside the memory-only board. Its only input is the parent player's clock.
import '../../tiles/word-cloud/index.js';
const $=s=>document.querySelector(s);
function css(path){
  const link=document.createElement('link');
  link.rel='stylesheet';link.href=path;
  const ready=new Promise(resolve=>{link.onload=link.onerror=resolve});
  document.head.append(link);
  return ready;
}
const styles=Promise.all([css('../../profile/classes-students.css'),css('tour.css?v=1')]);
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
function place(el,x,y,w,h){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
}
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
const schedule=tile('visualschedule'),clock=tile('clock'),timer=tile('timer');
schedule.querySelector('.visual-schedule-title').value='Our Morning';
schedule._boardSetState({segments:[
  {title:'Arrival',time:'8:00 AM',iconIndex:7,size:63},
  {title:'Morning Work',time:'8:15 AM',iconIndex:6,size:63},
  {title:'Reading',time:'9:00 AM',iconIndex:2,size:63}
]});
const done=schedule.querySelector('.visual-schedule-complete');
clock.dataset.bg='cream';
// Keep the example clock at the transition to morning work.
for(const [cls,textContent] of [['clock-main','8:15'],['clock-period','AM']]){
  clock.querySelector('.'+cls).replaceWith(Object.assign(document.createElement('span'),{className:cls,textContent}));
}
const color=node('tour-swatches','<i></i><i></i><i></i><i></i>');
const add=node('tour-add','<svg width="38" height="38" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 16V3A13 13 0 0 1 29 16Z" fill="currentColor"/></svg> Visual Timer');
const go=node('tour-start','▶ &nbsp; Start');
const handle=node('tour-handle');
let timerLeft;
function board(t,mobile){
  const x=mobile?30:82,w=mobile?660:508;
  const sx=mix(mobile?30:346,x,ease(t,.65,.85));
  place(schedule,sx,mobile?30:43,w,332);
  place(clock,mobile?30:sx,mobile?496:397,mobile?243:w,mobile?207:180);
  const rise=ease(t,1.72,.62),grow=ease(t,3.22,1);
  const tx=mobile?285:619,ty=mobile?398:43;
  place(add,tx+22,ty+105,266,90);
  add.style.opacity=ease(t,.55,.45)*(1-ease(t,1.72,.18));
  const tw=mix(310,mobile?405:500,grow),th=mix(365,mobile?410:534,grow);
  place(timer,tx,ty,tw,th);
  timer.style.opacity=rise;
  timer.style.transform='translateY('+(1-rise)*35+'px) scale('+(.88+.12*rise)+')';
  place(handle,tx+tw-19,ty+th-19,20,20);
  handle.hidden=t<2.45||t>4.5;
  timer.classList.toggle('tour-resizing',!handle.hidden);
  const mid=tx+tw/2;
  place(color,mid-110,ty+20,220,54);
  color.hidden=t<4.4||t>=6.18;
  const shade=t<5.58?'blue':'teal';
  if(timer.dataset.shapeColor!==shade)timer.dataset.shapeColor=shade;
  place(go,mid-70,ty+th-64,140,44);
  go.hidden=t<6.18||t>=7.22;
  const left=300-Math.floor(Math.max(0,t-7.22));
  if(timerLeft!==left){
    timerLeft=left;
    timer._boardTimerSetState({total:420,left,running:false});
  }
  write(timer.querySelector('.timer-status'),t<7.22?'Ready':'Running');
  if((done.getAttribute('aria-pressed')==='true')!==(t>=8.65))done.click();
  point(t,[[0,380,180],[1.72,tx+145,ty+150],[2.22,tx+145,ty+150],[3.22,tx+301,ty+356],[4.22,tx+(mobile?405:500)-9,ty+(mobile?410:534)-9],
    [5.5,mid+25,ty+47],[5.9,mid+25,ty+47],[7.13,mid,ty+th-42],[7.4,mid,ty+th-42],[8.58,...center(done)]],[1.72,3.22,5.58,7.22,8.65]);
}
const planner=$('#lesson-planner-panel');
planner.classList.remove('demo-chrome');
document.body.append(planner);
planner.inert=true;
TeacherTilesLessonPlanner.open(TeacherTilesLessonPlanner.getPlanners()[0].id);
const ghost=node('tour-lesson','Lesson Block');
const source=planner.querySelector('.lesson-planner-drag-source');
const block=planner.querySelector('[data-lesson-block="d0b1"].lesson-schedule-block').cloneNode(true);
planner.querySelectorAll('.lesson-planner-day-column')[1].append(block);
block.removeAttribute('data-lesson-block');
block.querySelector('.lesson-block-delete')?.remove();
block.style.setProperty('--lesson-color','#ad88dd');
block.style.setProperty('--lesson-ink','#46216c');
const label=block.querySelector('strong'),description=block.querySelector('p');
function planning(t,mobile){
  // Zoom with the lesson while the teacher writes. Measure at the original scale
  // so seeking or changing orientation always lands on the same block.
  planner.style.transform='none';
  const from=center(source);
  const target=center(block);
  const drag=ease(t,2.36,1.65);
  const rect=block.getBoundingClientRect();
  const w=mix(source.offsetWidth,rect.width,drag),h=mix(source.offsetHeight,rect.height,drag);
  ghost.hidden=t<2.36||t>=4.01;
  if(!ghost.hidden)place(ghost,mix(from[0],target[0],drag)-w/2,mix(from[1],target[1],drag)-h/2,w,h);
  block.style.opacity=t<4.01?0:1;
  write(label,'Forest Habitats'.slice(0,Math.floor(15*clamp((t-4.4)/1.25)))||'Lesson Block');
  const notes='Draw a food web with a partner.';
  write(description,notes.slice(0,Math.floor(notes.length*clamp((t-5.9)/2.25))));
  const focus=ease(t,4.02,.88)*(1-ease(t,9.32,1.28));
  const zoom=1+focus*(mobile?2.05:1.25);
  planner.style.transformOrigin=target[0]+'px '+target[1]+'px';
  planner.style.transform='translate('+(innerWidth/2-target[0])*focus+'px,'+(innerHeight/2-target[1])*focus+'px) scale('+zoom+')';
  block.style.boxShadow=focus?'0 0 0 3px #8462ba,0 8px 22px #37226a45':'';
  point(t,[[0,460,245],[2.1,...from],[2.36,...from],[4.01,...target],[5,innerWidth/2+180,innerHeight/2+95],[7,innerWidth/2+185,innerHeight/2+106]],[2.36,4.02]);
}

// The class and student screens use fictional names and the demo board's local roster.
const roster=readClassRosters().find(c=>c.id==='demo-class');
const avatars=['🦊','🐼','🐸','🐯','🐝','🐨','🐙','🦁'];
const avatar=i=>'<span class="cs-avatar" style="--avatar-hue:'+([26,212,102,48,44,188,334,26][i])+'">'+avatars[i]+'</span>';
const classroom=node('tour-class','<div class="tc-head"><div class="cs-class-info"><span class="cs-avatar">🌱</span><div><h2>Room 12</h2><p>8 students</p></div></div><b>ClassConnect</b><b>PBIS</b></div><div class="tc-grid">'+roster.students.map((name,i)=>'<div class="cs-student-card">'+avatar(i)+'<strong>'+name+'</strong></div>').join('')+'</div>');
const classes=node('tour-library','<h2>Your Classes</h2><div><span>🌱</span>Room 12<small>8 students</small></div><div><span>🎨</span>Art Club<small>12 students</small></div>');
const profile=node('tc-focus','<div class="tc-profile">'+avatar(1)+'<h2>Avery</h2><span>Room 12</span><div><b>★</b> <strong>3</strong> Stars</div></div>');
const chart=tile('starchart');
chart._boardSetState({classId:'demo-class',showAllStudents:true});
let awarded;
function classView(t,mobile){
  const open=ease(t,1.62,.4),detail=ease(t,4.25,.5),award=t>=7.3;
  classes.style.opacity=1-open;
  classroom.style.opacity=open*(1-detail);
  profile.style.opacity=detail;
  chart.style.opacity=detail;
  chart.style.transformOrigin='top left';
  chart.style.transform='scale('+(mobile ? .93:1)+')';
  place(chart,mobile?44:450,mobile?252:30,680,560);
  if(awarded!==award){
    awarded=award;
    writeClassStarChart('demo-class',{studentStars:{...roster.starChart.studentStars,[starChartStudentKey('Avery')]:award?4:3}});
    profile.querySelector('strong').textContent=award?'4':'3';
  }
  profile.querySelector('.tc-profile div').style.transform='scale('+(1+.14*Math.sin(Math.PI*clamp((t-7.3)/.7)))+')';
  const first=center(classes.querySelector('div'));
  const second=center(classroom.querySelectorAll('.cs-student-card .cs-avatar')[1]);
  const row=chart.querySelector('[aria-label="Award a star to Avery"]');
  const star=center(row);
  row.closest('.starchart-student-row').classList.toggle('tour-highlight',t>=6.6);
  if(award)row.nextElementSibling.lastElementChild.style.transform='scale('+(1+.55*Math.sin(Math.PI*clamp((t-7.3)/.55)))+')';
  point(t,[[0,320,200],[1.5,...first],[1.95,...first],[4,...second],[4.8,...second],[7.15,...star]],[1.62,4.25,7.3]);
}

const connect=node('tour-connect','<section class="tc-device"><div class="tc-kicker"><i></i>Student View</div>'+avatar(1)+'<h2>What lives in a forest?</h2><div class="tc-field"></div><div class="tc-send">Send</div></section><section class="tc-cloud"><div class="tc-kicker"><i></i>Teacher Board</div><h2>What lives in a forest?</h2><div class="tc-words"></div><small></small></section>');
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
    TeacherTilesWordCloud.render(words,[...totals].map(([text,count])=>({text,count})));
    connect.querySelector('small').textContent=count+' responses';
  }
  const entry=center(connect.querySelector('.tc-field'));
  point(t,[[0,340,155],[1.25,...entry],[3.75,...entry],[4.9,...center(send)],[5.4,...center(send)],[7.7,...center(words)]],[1.25,4.98]);
}
const chapters={board,planning,class:classView,connect:classConnect};
const layers={board:[schedule,clock,timer,add,color,go,handle],planning:[planner,ghost],class:[classes,classroom,profile,chart],connect:[connect]};
let current;
window.renderTour=(chapter,time,paused)=>{
  if(current!==chapter){
    current=chapter;
    for(const [id,nodes] of Object.entries(layers)){
      for(const el of nodes)el.classList.toggle('offstage',id!==chapter);
    }
  }
  document.body.classList.toggle('tour-paused',paused);
  chapters[chapter](time,innerWidth<900);
};
await styles;
document.body.classList.add('demo-ready');
window.renderTour('board',0,true);
parent.postMessage({type:'tour-ready'},location.origin);
