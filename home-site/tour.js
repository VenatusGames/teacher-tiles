// One playback clock for all four examples, including pointer movement and tile state.
const stage=document.querySelector('.tour-stage');
const tabs=[...document.querySelectorAll('[data-chapter]')];
const play=document.querySelector('.tour-play');
const progress=document.querySelector('.tour-controls input');
const caption=document.querySelector('.tour-caption');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const steps=[
  [[0,'Arrange a clock and visual schedule for the morning routine.'],[3,'Resize a visual timer and choose a color students can spot.'],[7,'Start the countdown and check off the first activity.']],
  [[0,'See the whole week in your lesson planner.'],[2,'Drag a lesson block into an open time on Tuesday.'],[6,'Give the lesson a title and add instructions for the class.']],
  [[0,'Open a class to find your students in Class View.'],[3,'Select a student to see their progress.'],[6,'Award a star for helping a classmate and see the new total.']],
  [[0,'Ask the class a question with a ClassConnect Word Cloud.'],[3,'Students send an answer from their own devices.'],[6,'Watch repeated words grow as more students respond.']]
];
const duration=11;
let chapter=0,time=0,paused=reduced.matches,visible=false,frame,draw,raf,previous;
function resize(){
  if(!frame)return;
  const compact=matchMedia('(max-width:680px)').matches;
  const width=compact?720:1200;
  if(Number(frame.width)!==width){
    frame.width=width;
    frame.height=compact?840:620;
  }
  frame.style.transform='scale('+stage.clientWidth/width+')';
  paint();
}
function paint(){
  const text=steps[chapter].filter(([start])=>start<=time).at(-1)[1];
  if(caption.textContent!==text)caption.textContent=text;
  progress.value=Math.round(time/duration*1000);
  const position=Math.floor(time)+' of '+duration+' seconds';
  if(progress.getAttribute('aria-valuetext')!==position)progress.setAttribute('aria-valuetext',position);
  draw?.(tabs[chapter].dataset.chapter,time,paused||!visible||document.hidden);
}
function select(index){
  chapter=index;
  time=paused?duration:0;
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
  previous=0;
  paint();
}
function tick(now){
  time+=previous?Math.min(.1,(now-previous)/1000):0;
  previous=now;
  if(time>=duration)select((chapter+1)%tabs.length);
  else paint();
  raf=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(raf);
  previous=0;
  const label=paused?'Play tour':'Pause tour';
  play.title=label;
  play.setAttribute('aria-label',label);
  play.querySelector('path').setAttribute('d',paused?'M7 4v16l13-8Z':'M6 5h4v14H6zm8 0h4v14h-4z');
  paint();
  if(draw&&visible&&!paused&&!document.hidden)raf=requestAnimationFrame(tick);
}
tabs.forEach((tab,i)=>tab.addEventListener('click',()=>select(i)));
play.onclick=()=>{
  if(paused&&time>=duration)time=0;
  paused=!paused;
  sync();
};
document.querySelector('.tour-replay').onclick=()=>{time=0;paused=false;sync()};
progress.oninput=()=>{time=progress.valueAsNumber*duration/1000;paused=true;sync()};
reduced.onchange=()=>{paused=reduced.matches;select(chapter);sync()};
document.addEventListener('visibilitychange',sync);
document.addEventListener('home-motion',event=>{
  paused=event.detail.paused;
  sync();
});
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting&&entry.intersectionRatio>=.45;
  sync();
},{threshold:[0,.45]}).observe(stage);
function mount(){
  frame=document.createElement('iframe');
  frame.title='TeacherTiles classroom examples';
  frame.tabIndex=-1;
  frame.inert=true;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin');
  frame.src=new URL('demo/index.html?mode=tour',import.meta.url);
  resize();
  stage.append(frame);
}
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame?.contentWindow)return;
  if(event.data?.type==='tour-ready'){
    draw=frame.contentWindow.renderTour;
    sync();
    frame.classList.add('ready');
  }
  if(event.data?.type==='tour-error'){
    stage.querySelector('.tour-loading').textContent='The preview could not load. Refresh to try again.';
  }
});
new IntersectionObserver(([entry],observer)=>{
  if(entry.isIntersecting){observer.disconnect();mount()}
},{rootMargin:'450px'}).observe(stage);
select(0);
sync();
