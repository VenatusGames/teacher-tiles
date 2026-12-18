const dialog=document.querySelector('#tile-playground');
const canvas=dialog.querySelector('.demo-canvas');
const status=canvas.querySelector('[role=status]');
const add=dialog.querySelector('.demo-plus');
let frame,timeout;
document.querySelector('.demo-launch').addEventListener('click',async()=>{
  dialog.showModal();
  document.dispatchEvent(new Event('playground-change'));
  status.hidden=false;
  status.textContent='Loading tiles…';
  const child=document.createElement('iframe');
  frame=child;
  child.title='Practice board with free tiles';
  child.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');
  child.src=new URL('../tile-demo.html',import.meta.url);
  canvas.append(child);
  timeout=setTimeout(()=>{
    status.textContent='The demo could not load. Exit and try again.';
  },15000);
  // Use the same cached public access settings as Add Tile, never account data.
  const catalog=import('../tiles/shared/tile-metadata-client.js')
    .then(client=>client.fetchTileMetadata()).catch(()=>null);
  const data=await Promise.race([catalog,new Promise(resolve=>setTimeout(resolve,2500))]);
  if(frame!==child)return;
  const start=()=>{
    if(frame!==child||!child.contentWindow?.TeacherTilesPlayground)return;
    child.contentWindow.TeacherTilesPlayground.start(data?.tiles||{});
    child.classList.add('loaded');
    status.hidden=true;
    add.disabled=false;
    clearTimeout(timeout);
  };
  if(child.contentWindow?.TeacherTilesPlayground)start();
  else child.addEventListener('load',start,{once:true});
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
  add.disabled=true;
  document.dispatchEvent(new Event('playground-change'));
});

window.addEventListener('message',event=>{
  if(event.origin===location.origin&&event.source===frame?.contentWindow&&event.data?.type==='close-tile-demo')dialog.close();
});
