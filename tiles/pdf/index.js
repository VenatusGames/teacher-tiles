(() => {
  'use strict';
  const vendor=new URL('tiles/pdf/vendor/',document.baseURI);
  const isPdf=file=>file&&(file.type==='application/pdf'||/\.pdf$/i.test(file.name));

  // Keep document bytes out of board snapshots, templates and ClassConnect sessions.
  async function localFile(id,file){
    if(window.ClassConnectPolicy)return null;
    const key=[window.TeacherTilesAccount?.state?.userId||'local',id];
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('teacher-tiles-pdf',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('files').createIndex('saved','saved');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>resolve(request.result);
    });
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('files',file?'readwrite':'readonly');
        const store=tx.objectStore('files');
        tx.onabort=()=>reject(tx.error);
        if(!file){
          const read=store.get(key);
          tx.oncomplete=()=>resolve(read.result?.file);
          return;
        }
        store.put({file,saved:Date.now()},key);
        // A bounded cache allows undo and duplicate tiles without retaining every upload.
        let total=0;
        store.index('saved').openCursor(null,'prev').onsuccess=event=>{
          const cursor=event.target.result;
          if(!cursor)return;
          if((total+=cursor.value.file.size)>150*1024*1024)cursor.delete();
          cursor.continue();
        };
        tx.oncomplete=()=>resolve(file);
      });
    }finally{db.close();}
  }

  function setup(m){
    const stage=m.querySelector('.board-tool-stage'),drop=m.querySelector('.pdf-drop');
    const input=m.querySelector('input[type=file]'),view=m.querySelector('.pdf-view');
    const controls=m.querySelector('.pdf-controls'),status=stage.querySelector('small');
    const button=name=>controls.querySelector('[data-pdf='+name+']');
    let doc=null,loading=null,rendering=null,revision=0,paintId=0,delay;
    let state={id:'',name:'',page:1,width:false};
    function sync(){
      drop.hidden=!!doc;
      controls.hidden=view.hidden=!doc;
      if(!doc)return;
      controls.querySelector('output').textContent=state.page+' / '+doc.numPages;
      button('prev').disabled=state.page===1;
      button('next').disabled=state.page===doc.numPages;
      button('fit').textContent=state.width?'Fit Page':'Fit Width';
      view.title=state.name;
    }
    async function paint(){
      if(!doc||!view.clientWidth||!view.clientHeight)return;
      const token=++paintId;
      rendering?.cancel();
      try{
        const page=await doc.getPage(state.page);
        if(token!==paintId)return;
        const base=page.getViewport({scale:1});
        const scale=Math.min(view.clientWidth/base.width,state.width?Infinity:view.clientHeight/base.height);
        const size=page.getViewport({scale});
        const density=Math.min(Math.max(devicePixelRatio,1.5),4096/Math.max(size.width,size.height));
        const viewport=page.getViewport({scale:scale*density});
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(viewport.width);
        canvas.height=Math.ceil(viewport.height);
        canvas.style.width=Math.floor(size.width)+'px';
        canvas.style.height=Math.floor(size.height)+'px';
        canvas.setAttribute('role','img');
        canvas.setAttribute('aria-label',state.name+', page '+state.page+' of '+doc.numPages);
        rendering=page.render({canvasContext:canvas.getContext('2d'),viewport});
        await rendering.promise;
        if(token!==paintId)return;
        view.replaceChildren(canvas);
        rendering=null;
        page.cleanup();
      }catch(error){
        if(token===paintId)status.textContent='Could not display this page. Try another page or file.';
      }
    }
    function change(page,width){
      if(!doc)return;
      state.page=Math.max(1,Math.min(doc.numPages,page));
      state.width=width;
      view.scrollTop=0;
      status.textContent='';
      sync();
      paint();
      notifyBoardChanged('pdf-view');
    }
    async function open(file,saved){
      const token=++revision;
      loading?.destroy();
      loading=null;
      status.textContent='Opening PDF…';
      try{
        if(saved)file=await localFile(saved.id);
        if(token!==revision)return;
        if(!file){status.textContent='Choose this PDF again to view it in this browser.';return;}
        if(!isPdf(file)||file.size>50*1024*1024){status.textContent='Choose a PDF up to 50 MB.';return;}
        const [pdf,data]=await Promise.all([import(new URL('pdf.min.mjs',vendor).href),file.arrayBuffer()]);
        if(token!==revision)return;
        pdf.GlobalWorkerOptions.workerSrc=new URL('pdf.worker.min.mjs',vendor).href;
        const task=loading=pdf.getDocument({data,isEvalSupported:false,useSystemFonts:true});
        const next=await task.promise;
        if(token!==revision){next.destroy();return;}
        loading=null;
        ++paintId;
        rendering?.cancel();
        doc?.destroy();
        doc=next;
        state={id:saved?.id||makeBoardObjectId(),name:file.name,page:Math.min(next.numPages,saved?.page||1),width:!!saved?.width};
        view.replaceChildren();
        view.scrollTop=0;
        status.textContent='';
        sync();
        paint();
        if(!saved){
          notifyBoardChanged('pdf-file');
          try{await localFile(state.id,file);}
          catch{if(token===revision)status.textContent='Local storage unavailable. Reopen the PDF next time.';}
        }
      }catch(error){
        if(token!==revision)return;
        loading?.destroy();
        loading=null;
        status.textContent=error.name==='PasswordException'?'Choose a PDF without password protection.':'Unable to open this PDF. Try another file.';
      }
    }
    drop.onclick=button('replace').onclick=()=>input.click();
    input.onchange=()=>{if(input.files.length)open(input.files[0]);input.value='';};
    button('prev').onclick=()=>change(state.page-1,state.width);
    button('next').onclick=()=>change(state.page+1,state.width);
    button('fit').onclick=()=>change(state.page,!state.width);
    view.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
    m.addEventListener('dragover',e=>{
      if(!e.dataTransfer.types.includes('Files'))return;
      e.stopPropagation();e.preventDefault();stage.classList.add('drag-over');
    });
    m.addEventListener('dragleave',e=>{if(!m.contains(e.relatedTarget))stage.classList.remove('drag-over');});
    m.addEventListener('drop',e=>{
      stage.classList.remove('drag-over');
      if(!e.dataTransfer.files.length)return;
      e.stopPropagation();e.preventDefault();open(e.dataTransfer.files[0]);
    });
    const observer=new ResizeObserver(()=>{clearTimeout(delay);delay=setTimeout(paint,90);});
    observer.observe(view);
    m._openPdf=open;
    m._boardGetState=()=>({...state});
    m._boardSetState=s=>{
      state={id:String(s?.id||'').slice(0,100),name:String(s?.name||'').slice(0,256),
        page:Math.max(1,Math.trunc(Number(s?.page))||1),width:s?.width===true};
      if(!state.id)return;
      drop.querySelector('strong').textContent=state.name||'Drop a PDF Here';
      open(null,state);
    };
    const cleanup=m._cleanup;
    m._cleanup=()=>{
      ++revision;++paintId;
      clearTimeout(delay);observer.disconnect();rendering?.cancel();
      doc?.destroy();loading?.destroy();cleanup?.();
    };
  }

  function enableBoardDrop(workspace){
    workspace.addEventListener('dragover',event=>{
      if(Array.from(event.dataTransfer.items).some(item=>item.type==='application/pdf'))event.preventDefault();
    });
    workspace.addEventListener('drop',event=>{
      const file=event.dataTransfer.files[0];
      if(!isPdf(file)||event.defaultPrevented)return;
      event.preventDefault();
      const point=screenToBoard(event.clientX,event.clientY);
      createModule('pdf',point.x,point.y)?._openPdf(file);
    });
  }
  window.TeacherTilesPdf={setup,enableBoardDrop};
})();
