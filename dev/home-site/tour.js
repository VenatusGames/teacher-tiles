import {warmWhenVisible} from './preview-idle.js';
// The Board is a recording. The other chapters are seekable, memory-only examples.
const stage=document.querySelector('.tour-stage');
const tabs=[...document.querySelectorAll('[data-chapter]')];
const play=document.querySelector('.tour-play');
const progress=document.querySelector('.tour-controls input');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const narrow=matchMedia('(max-width:680px)');
const board=document.createElement('video');
board.muted=true;
board.playsInline=true;
board.disablePictureInPicture=true;
board.setAttribute('aria-hidden','true');
const duration=()=>chapter===0?(board.duration||23.6):11;
let chapter=0,time=0,paused=reduced.matches,visible=false,frame,draw,raf,previous;
const playing=()=>visible&&!paused&&!document.hidden&&!document.querySelector("#tile-playground").open;
function resize(){
  const portrait=narrow.matches;
  const video=new URL(portrait?'assets/tour-board-portrait.mp4':'assets/tour-board.mp4',import.meta.url);
  video.searchParams.set('v','6');
  if(board.src!==video.href)board.src=video;
  if(!frame)return;
  // Give the planner fewer logical pixels so the actual editor and week
  // reflow at a legible size instead of shrinking a full desktop screenshot.
  const width=tabs[chapter].dataset.chapter==='planning'?(portrait?480:1020):(portrait?720:1200);
  const height=Math.round(width*(portrait?840/720:620/1200));
  if(Number(frame.width)!==width){
    frame.width=width;
    frame.height=height;
  }
  frame.style.transform='scale('+stage.clientWidth/width+')';
}
function paint(){
  progress.value=Math.round(time/duration()*1000);
  const position=Math.floor(time)+' of '+Math.ceil(duration())+' seconds';
  if(progress.getAttribute('aria-valuetext')!==position)progress.setAttribute('aria-valuetext',position);
  if(chapter!==0)draw?.(tabs[chapter].dataset.chapter,time,!playing());
}
function select(index){
  chapter=index;
  if(index!==0)mount();
  time=paused?duration():0;
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
  board.hidden=index!==0;
  if(frame)frame.style.visibility=index===0?'hidden':'visible';
  if(index===0)draw?.('board',0,true);
  resize();
  sync();
}
function tick(now){
  if(chapter===0){
    time=board.currentTime;
  }else{
    time+=previous?Math.min(.1,(now-previous)/1000):0;
    if(time>=duration())return select((chapter+1)%tabs.length);
  }
  previous=now;
  paint();
  raf=requestAnimationFrame(tick);
}
function sync(){
  cancelAnimationFrame(raf);
  previous=0;
  const label=paused?'Play tour':'Pause tour';
  play.title=label;
  play.setAttribute('aria-label',label);
  play.querySelector('path').setAttribute('d',paused?'M7 4v16l13-8Z':'M6 5h4v14H6zm8 0h4v14h-4z');
  if(chapter!==0||!playing())board.pause();
  if(chapter===0&&board.readyState>=1){
    time=Math.min(time,duration());
    if(Math.abs(time-board.currentTime)>.02)board.currentTime=time;
    if(playing()&&board.paused)board.play().catch(error=>{
      if(error.name==='NotAllowedError'&&chapter===0){paused=true;sync()}
    });
  }
  paint();
  if(playing()&&(chapter===0||draw))raf=requestAnimationFrame(tick);
}
board.onloadedmetadata=sync;
board.onended=()=>{if(chapter===0&&playing())select(1)};
board.onerror=()=>{if(chapter===0)select(1)};
tabs.forEach((tab,i)=>tab.addEventListener('click',()=>select(i)));
play.onclick=()=>{
  if(paused&&time>=duration()-.02)time=0;
  paused=!paused;
  sync();
};
document.querySelector('.tour-replay').onclick=()=>{time=0;paused=false;sync()};
progress.oninput=()=>{time=progress.valueAsNumber*duration()/1000;paused=true;sync()};
reduced.onchange=()=>{paused=reduced.matches;select(chapter)};
document.addEventListener('visibilitychange',sync);
document.addEventListener('playground-change',sync);
document.addEventListener('home-motion',event=>{
  paused=event.detail.paused;
  sync();
});
function resizeTour(){resize();paint()}
new ResizeObserver(resizeTour).observe(stage);
narrow.addEventListener('change',resizeTour);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting&&entry.intersectionRatio>=.45;
  sync();
},{threshold:[0,.45]}).observe(stage);
function mount(){
  if(frame)return;
  frame=document.createElement('iframe');
  frame.title='TeacherTiles classroom examples';
  frame.tabIndex=-1;
  frame.inert=true;
  frame.style.visibility=chapter===0?'hidden':'visible';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin');
  frame.src=new URL('../tile-demo.html?mode=tour',import.meta.url);
  resize();
  stage.insertBefore(frame,board);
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
// The first chapter is just a video. Don't boot a hidden app behind it
// while the hero is on screen.
stage.append(board);
warmWhenVisible(stage,mount,550);
select(0);
