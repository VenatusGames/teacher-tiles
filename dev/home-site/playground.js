const dialog=document.querySelector('#tile-playground');
const canvas=dialog.querySelector('.demo-canvas');
const status=canvas.querySelector('[role=status]');
const add=dialog.querySelector('.demo-plus');
const launch=document.querySelector('.demo-launch');
let frame,timeout,metadata,started=false;

// Start the memory-only board as the visitor approaches the tour. Its menu
// needs a real viewport, so wait until showModal() before positioning it.
function prepare(){
  if(frame)return;
  const child=document.createElement('iframe');
  frame=child;
  child.title='Practice board with free tiles';
  child.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  child.src=new URL('../tile-demo.html',import.meta.url);
  child.addEventListener('load',()=>start(child),{once:true});
  canvas.append(child);
  import('../tiles/shared/tile-metadata-client.js').then(async client=>{
    metadata=client.cachedTileMetadata()||metadata;
    const latest=await client.fetchTileMetadata();
    if(!latest)return;
    metadata=latest;
    if(started&&frame===child)child.contentWindow.TeacherTilesPlayground.update(latest.tiles);
  }).catch(()=>{}); // The board has built-in free tile defaults for offline use.
}
function start(child){
  if(!dialog.open||started||frame!==child||!child.contentWindow.TeacherTilesPlayground)return;
  started=true;
  child.contentWindow.TeacherTilesPlayground.start(metadata?.tiles||{});
  child.classList.add('loaded');
  status.hidden=true;
  add.disabled=false;
  clearTimeout(timeout);
}
new IntersectionObserver(([entry],observer)=>{
  if(entry.isIntersecting){observer.disconnect();prepare()}
},{rootMargin:'500px'}).observe(launch);
launch.addEventListener('focus',prepare);
launch.addEventListener('pointerenter',prepare);
launch.addEventListener('click',()=>{
  dialog.showModal();
  document.dispatchEvent(new Event('playground-change'));
  status.hidden=false;
  status.textContent='Loading tiles…';
  timeout=setTimeout(()=>{
    status.textContent='The demo could not load. Exit and try again.';
  },15000);
  prepare();
  start(frame);
});
dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
});
add.onclick=()=>{
  frame?.focus();
  frame?.contentWindow.TeacherTilesPlayground.openMenu();
};
dialog.querySelector('.demo-exit').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
  clearTimeout(timeout);
  frame?.remove();
  frame=null;
  started=false;
  add.disabled=true;
  document.dispatchEvent(new Event('playground-change'));
});

window.addEventListener('message',event=>{
  if(!frame||event.origin!==location.origin||event.source!==frame.contentWindow)return;
  if(event.data?.type==='tile-demo-ready')start(frame);
  if(event.data?.type==='close-tile-demo')dialog.close();
});
