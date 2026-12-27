(() => {
  'use strict';
  const library=new URL('tiles/qr-code/vendor/qrcode.mjs',document.baseURI).href;

  function parse(value,embed){
    let raw=String(value||'').trim();
    if(embed && raw.startsWith('<')){
      // Parse in an inert template. Never mount supplied markup or copy permissions.
      const template=document.createElement('template');
      template.innerHTML=raw;
      raw=template.content.querySelector('iframe[src]')?.getAttribute('src')?.trim()||'';
    }
    if(!raw || /[<>"\s\\]/.test(raw))return '';
    if(raw.startsWith('//'))raw='https:'+raw;
    if(!/^[a-z][a-z\d+.-]*:/i.test(raw))raw='https://'+raw;
    try{
      const u=new URL(raw);
      if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';
      if(!u.hostname.includes('.')&&u.hostname!=='localhost'&&!u.hostname.startsWith('['))return '';
      if(embed && (u.protocol!=='https:'||u.origin===location.origin))return '';
      return u.href.length<=4096?u.href:'';
    }catch{return '';}
  }

  async function generate(url){
    const {qrcode}=await import(library);
    const qr=qrcode(0,'M');
    qr.addData(url);
    qr.make();
    const image=document.createElement('img');
    image.alt='QR code for '+url;
    image.draggable=false;
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(qr.createSvgTag(4,16));
    return image;
  }

  function preview(m,state){
    const embed=m.dataset.type==='embed';
    const url=parse(state?.url,embed);
    if(!url)return;
    const display=m.querySelector('.url-display');
    m.querySelector('form').hidden=true;
    display.hidden=false;
    display.textContent=new URL(url).hostname;
    if(!embed)generate(url).then(image=>display.replaceChildren(image)).catch(()=>{});
  }

  function setup(m){
    const embed=m.dataset.type==='embed';
    const form=m.querySelector('form'),field=form.querySelector('input,textarea');
    const status=form.querySelector('[role=status]');
    const cancel=m.querySelector('.url-cancel'),actions=m.querySelector('.url-actions');
    const display=m.querySelector('.url-display'),link=actions.querySelector('a');
    let url='',revision=0;
    function edit(open){
      form.hidden=!open;
      display.hidden=actions.hidden=open;
      cancel.hidden=!url;
      field.value=open?url:'';
      status.textContent='';
    }
    async function show(value,save){
      const ticket=++revision;
      const next=parse(value,embed);
      if(!next){
        status.textContent=embed?'Paste an external HTTPS link or iframe with a secure source.':'Enter a valid website address.';
        return;
      }
      let content;
      if(embed){
        content=document.createElement('iframe');
        content.setAttribute('sandbox','allow-scripts');
        content.referrerPolicy='strict-origin-when-cross-origin';
        content.title='Embedded page from '+new URL(next).hostname;
        content.src=next;
      }else{
        if(next.length>2331){status.textContent='Use a shorter link for this QR code.';return;}
        try{content=await generate(next);}
        catch{if(ticket===revision)status.textContent='Could not create the code. Try a shorter link or reload.';return;}
      }
      if(ticket!==revision)return;
      url=next;
      display.replaceChildren(content);
      link.href=url;
      link.title=url;
      edit(false);
      if(save)notifyBoardChanged(m.dataset.type+'-url');
    }
    field.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
    form.addEventListener('submit',event=>{event.preventDefault();show(field.value,true);});
    actions.querySelector('button').addEventListener('click',()=>{
      edit(true);
      field.focus({preventScroll:true});
      field.select();
    });
    cancel.addEventListener('click',()=>{revision++;edit(false);});
    m._boardGetState=()=>({url});
    m._boardSetState=state=>{
      // Preserve the browsing context and its own navigation on a handoff.
      if(embed&&url&&parse(state?.url,true)===url&&display.querySelector('iframe'))return;
      revision++;
      url='';
      display.replaceChildren();
      edit(true);
      url=parse(state?.url,embed);
      if(url)show(url,false);
    };
    const cleanup=m._cleanup;
    m._cleanup=()=>{revision++;display.replaceChildren();cleanup?.();};
  }
  window.TeacherTilesUrlTile={setup,preview};
})();
