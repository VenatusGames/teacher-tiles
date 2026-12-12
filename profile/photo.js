// Only a square, re-encoded thumbnail is saved in the private profile appearance record.
const maxPictureLength=128*1024;
const validPicture=value=>typeof value==='string' && value.length<=maxPictureLength &&
  /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(value);

export function setupProfilePhoto(savePicture){
  const edit=document.getElementById('profile-photo-edit');
  const dialog=document.getElementById('profile-photo-dialog');
  const avatars=[document.getElementById('profile-avatar'),document.getElementById('profile-launch-avatar')];
  const preview=dialog.querySelector('img');
  const canvas=dialog.querySelector('canvas');
  const size=canvas.width;
  const zoom=dialog.querySelector('[type=range]');
  const file=dialog.querySelector('[type=file]');
  const upload=dialog.querySelector('[data-upload]');
  const reset=dialog.querySelector('[data-default]');
  const save=dialog.querySelector('[data-save]');
  const status=dialog.querySelector('[role=status]');
  let uid='',original='',picture='',revision=0,request=0,saving=false;
  let image=null,drag=null,x=0,y=0;

  function showPicture(){
    for(const avatar of avatars){
      if(picture||original)avatar.src=picture||original;
      else avatar.removeAttribute('src');
    }
    edit.disabled=!uid||saving;
    reset.hidden=!picture;
    reset.textContent=original.startsWith('data:')?'Use Default Picture':'Use Google Photo';
  }
  function clearCrop(){
    request++;
    drag=null;
    image?.close();
    image=null;
    canvas.getContext('2d').clearRect(0,0,size,size);
    canvas.hidden=zoom.parentElement.hidden=true;
    preview.hidden=false;
    file.value='';
  }
  function draw(){
    if(!image)return;
    const scale=size/Math.min(image.width,image.height)*Number(zoom.value);
    const width=image.width*scale,height=image.height*scale;
    const limit=(offset,extent)=>Math.min((extent-size)/2,Math.max((size-extent)/2,offset));
    x=limit(x,width);
    y=limit(y,height);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,size,size);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(size-width)/2+x,(size-height)/2+y,width,height);
  }
  zoom.oninput=draw;
  canvas.onpointerdown=event=>{
    if(saving||!event.isPrimary||event.button!==0)return;
    canvas.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,left:event.clientX,top:event.clientY,x,y};
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onpointermove=event=>{
    if(saving||event.pointerId!==drag?.id)return;
    const ratio=size/canvas.getBoundingClientRect().width;
    x=drag.x+(event.clientX-drag.left)*ratio;
    y=drag.y+(event.clientY-drag.top)*ratio;
    draw();
  };
  canvas.onkeydown=event=>{
    const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[event.key];
    if(!delta||saving)return;
    event.preventDefault();
    x+=delta[0];y+=delta[1];draw();
  };

  edit.onclick=()=>{
    if(!uid||saving)return;
    preview.src=picture||original;
    status.textContent='JPG, PNG or WebP up to 10 MB';
    save.disabled=true;
    dialog.showModal();
  };
  for(const button of dialog.querySelectorAll('[data-close]'))button.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    clearCrop();
    preview.removeAttribute('src');
    status.textContent='';
  };
  reset.onclick=()=>{
    clearCrop();
    preview.src=original;
    status.textContent='Save to remove your uploaded picture.';
    save.disabled=false;
  };
  upload.onclick=()=>file.click();
  file.onchange=async()=>{
    const selected=file.files[0];
    if(!selected||!dialog.open||saving)return;
    clearCrop();
    const token=request;
    preview.src=picture||original;
    save.disabled=true;
    if(!['image/jpeg','image/png','image/webp'].includes(selected.type)||selected.size>10*1024*1024){
      status.textContent='Choose a JPG, PNG or WebP file up to 10 MB.';
      return;
    }
    status.textContent='Preparing preview…';
    try{
      const decoded=await createImageBitmap(selected);
      if(token!==request||!dialog.open){decoded.close();return}
      image=decoded;
      zoom.value='1';
      x=y=0;
      draw();
      preview.hidden=true;
      canvas.hidden=zoom.parentElement.hidden=false;
      status.textContent='Drag the picture or use the arrow keys to reposition it.';
      save.disabled=false;
    }catch{
      if(token===request)status.textContent='Could not open that image. Try another picture.';
    }
  };
  save.onclick=async()=>{
    if(!uid||saving||save.disabled)return;
    let value='';
    if(image){
      value=canvas.toDataURL('image/webp',.88);
      if(!validPicture(value))value=canvas.toDataURL('image/jpeg',.78);
      if(!validPicture(value)){status.textContent='Could not prepare this picture. Try a different image.';return}
    }
    const token=++revision;
    saving=true;
    edit.disabled=save.disabled=reset.disabled=upload.disabled=zoom.disabled=true;
    status.textContent='Saving picture…';
    try{
      await savePicture(value);
      if(token!==revision)return;
      picture=value;
      dialog.close();
    }catch{
      if(token===revision)status.textContent='Could not save your picture. Check your connection and try again.';
    }finally{
      if(token===revision){
        saving=save.disabled=reset.disabled=upload.disabled=zoom.disabled=false;
        showPicture();
      }
    }
  };
  return {
    get revision(){return revision},
    setUser(id,defaultPhoto){
      if(uid!==id){
        revision++;
        dialog.close();
        clearCrop();
        uid=id;
        picture='';
        saving=reset.disabled=upload.disabled=zoom.disabled=false;
      }
      original=defaultPhoto||'';
      showPicture();
    },
    restore(value,token){
      if(token!==revision||saving||!uid)return;
      picture=validPicture(value)?value:'';
      showPicture();
      if(dialog.open&&save.disabled)preview.src=picture||original;
    }
  };
}
