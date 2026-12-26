(() => {
  'use strict';
  if(window.TeacherTilesClassroom)return;
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icons={
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    undo:'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4',close:'M5 5l14 14M19 5 5 19',
    grid:'M3 3H21V21H3ZM9 3V21M15 3V21M3 9H21M3 15H21',
    minus:'M5 12h14',plus:'M5 12h14M12 5v14',
    freeze:'M7 4v16M17 4v16',rotate:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    stop:'M5 5h14v14H5Z', play:'M6 3l14 9L6 21Z',
    camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
    sort:'M5 3v18m-3-4 3 4 3-4M11 5h4m-4 6h7m-7 6h10'
  };
  const button=(key,title,label,on,disabled=false)=>`<button type="button" class="board-tool-button" data-act="${key}" title="${title}" aria-label="${title}" ${disabled?'disabled':''} ${on===undefined?'':'aria-pressed="'+on+'"'}>${label??`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`}</button>`;
  const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path=(d,c,w)=>`<path d="${d}" ${w?'fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"':'fill="'+c+'"'}/>`;
  const labs={stationrotation,firstthen:cards,materialsneeded:cards,mustdomaydo:cards,documentcamera,choiceboard:pictureBoard,communicationboard:pictureBoard,popits,texttospeech};
  function build(m,type,data,live){
    const root=m.querySelector('.wid-surface'),bar=m.querySelector('.board-tool-actions');
    const state=v=>window.TeacherTilesTemplateContract.getClassroomState(type,v);
    const s=state(data);
    const changed=()=>notifyBoardChanged(type);
    const tool=labs[type](s,root,bar,changed,live,type,m);
    tool.render();
    if(!live)return;
    window.TeacherTilesActivities?.setup(m);
    const click=e=>{
      const b=e.target.closest('[data-act]');
      if(!b||b.disabled)return;
      const key=b.dataset.act;
      tool.act(key,b);
      if(!e.detail&&!b.isConnected){
        const selector='[data-act="'+key+'"]'+(b.dataset.index?'[data-index="'+b.dataset.index+'"]':'');
        const target=m.querySelector(selector+':not(:disabled)')||m.querySelector('.wid-editor input,textarea')||bar.querySelector('button:not(:disabled)');
        target?.focus({preventScroll:true});
      }
    };
    bar.addEventListener('click',click);
    root.addEventListener('click',click);
    const syncTimer=type==='stationrotation'?window.TeacherTilesActivities?.setting(m,'Show Timer',()=>s.timed,value=>{
      tool.cancel();s.timed=value;tool.render();changed();
    }):null;
    m._boardGetState=()=>structuredClone(tool.snapshot?.()??s);
    m._boardSetState=v=>{tool.restore?.();Object.assign(s,state(v));syncTimer?.();tool.render()};
    const cleanup=m._cleanup,deactivate=m._deactivate;
    m._deactivate=()=>{tool.cancel?.();deactivate?.()};
    m._cleanup=()=>{tool.destroy?.();cleanup?.()};
  }

  const pictures=['Pencil','Book','Notebook','Scissors','Glue Stick','Ruler','Crayons','Folder','Dice','Computer','Headphones','Backpack','Paint','Break','Clock','Star','Yes','No','Help','Water','Bathroom','Snack','More','Stop','Quiet','Me','I Want','All Done'];
  const ink='#344967',yellow='#ffc452',blue='#70acf9',green='#67cfab',red='#ff8175',white='#fff';
  const strokes=(d,c=ink,w=3)=>path(d,c,w);
  const flip=(angle,body)=>`<g transform="rotate(${angle} 32 32)">${body}</g>`;
  const graphics=[
    flip(40,rect(24,4,16,45,3,yellow)+rect(24,4,16,10,3,red)+rect(24,13,16,5,0,'#d6e3f2')+path('M24 49h16l-8 12Z','#ffe6c2')+strokes('M32 23v20','#fff0af',4)+path('M29 57h6l-3 5Z',ink)),
    rect(3,14,58,40,4,blue)+path('M7 10Q20 6 32 15Q44 6 57 10V48Q43 44 32 52Q20 44 7 48Z','#fff9eb')+strokes('M32 15V51M13 21l12 2m-12 6 12 2m14-8 12-2M39 31l12-2','#91adcd',2),
    rect(10,5,44,54,5,green)+rect(17,5,4,54,0,'#37ab8d')+rect(25,15,23,15,2,white)+strokes('M29 21h15M29 25h9','#92a9c5',2)+repeat(5,i=>rect(6,11+i*10,9,3,1,ink)),
    path('M13 5Q20 3 24 10L46 46 38 48Z','#acc1dc')+path('M51 5Q44 3 40 10L18 46 26 48Z','#e0e9f2')+circle(32,33,3,ink)+[19,45].map(x=>circle(x,49,11,red)+circle(x,49,5,white)).join(''),
    rect(19,13,26,44,5,'#faf9ed')+rect(18,5,28,18,4,yellow)+rect(19,30,26,19,2,blue)+rect(18,52,28,7,2,yellow)+circle(32,39,5,white),
    flip(43,rect(21,3,22,58,3,yellow)+repeat(9,i=>strokes(`M22 ${9+i*5.5}h${i%2?5:10}`,ink,2))),
    [red,yellow,green,blue].map((c,i)=>`<g transform="translate(${6+13*i},${[4,0,5,2][i]})">${path('M0 16L6 4 12 16V54H0Z',c)+rect(0,22,12,23,0,'#ffffff69')+rect(0,19,12,3,0,ink)+rect(0,45,12,3,0,ink)}</g>`).join(''),
    path('M4 51V11H25L31 17H58V51Z','#e89538')+rect(10,20,44,26,2,white)+path('M4 52L9 25H61L56 52Z',yellow),
    flip(-13,rect(10,10,44,44,9,red)+[20,44].map(x=>circle(x,20,4,white)+circle(x,44,4,white)).join('')+circle(32,32,4,white)),
    rect(7,9,50,37,4,ink)+rect(11,13,42,29,2,'#94d9fc')+path('M7 46H57L62 53H2Z','#9cafcc')+rect(23,47,18,3,1,white),
    strokes('M10 39V27a22 22 0 0 1 44 0v12',ink,6)+rect(4,30,17,25,7,blue)+rect(43,30,17,25,7,blue),
    rect(24,3,16,13,6,ink)+rect(11,10,42,49,14,red)+rect(16,32,32,22,6,yellow)+strokes('M19 39h26',ink)+rect(26,17,12,9,2,white),
    path('M56 32C71 11 28-5 12 15S13 61 32 57C50 53 26 37 43 37Q51 39 56 32','#ffd6a0')+circle(18,23,5,red)+circle(32,15,5,blue)+circle(46,21,5,green)+circle(19,40,5,yellow),
    circle(32,32,27,yellow)+circle(23,26,3,ink)+circle(41,26,3,ink)+strokes('M20 37Q32 51 44 37',ink,4),
    circle(32,32,27,blue)+circle(32,32,22,white)+strokes('M32 16V32L44 37',ink,4),
    path('M32 3L41 21 61 25 46 39 50 59 32 49 14 59 18 39 3 25 23 21Z',yellow)+strokes('M24 31h.1M40 31h.1M27 37Q32 42 37 37',ink),
    circle(32,32,27,green)+strokes('M17 32l10 10 20-22',white,7),
    circle(32,32,27,red)+strokes('M21 21l22 22M43 21L21 43',white,7),
    path('M4 24Q4 6 22 6H43Q60 6 60 24V36Q60 50 44 50H28L14 60V49Q4 46 4 34Z',blue)+strokes('M24 22C25 11 45 14 40 24Q38 27 32 30V32',white,5)+circle(32,41,3,white),
    path('M32 3C24 17 11 31 11 40A21 21 0 0 0 53 40C53 30 40 16 32 3','#56baf6')+strokes('M20 38Q18 46 27 51',white,4),
    rect(9,5,24,30,4,'#8bbbea')+rect(14,9,9,4,2,white)+path('M11 34H55Q55 47 39 50L43 59H16L21 48Q11 43 11 34','#c0dafa')+rect(9,28,49,7,3,ink),
    path('M32 20C-2 2 5 55 24 58L32 56 40 58C59 55 66 2 32 20',red)+strokes('M32 20L29 7',ink,4)+path('M32 14Q35 2 49 5Q47 17 32 14',green)+strokes('M19 26L16 32',white,4),
    circle(32,32,27,'#9c91ef')+strokes('M32 17V47M17 32H47',white,7),
    path('M20 4H44L60 20V44L44 60H20L4 44V20Z','#ec6051')+rect(14,27,36,10,3,white),
    path('M5 24H15L31 11V53L15 40H5Z',blue)+strokes('M43 24L57 40M43 40L57 24',ink,5),
    circle(32,19,14,'#eeac6b')+path('M6 59Q6 36 32 36Q58 36 58 59Z',blue),
    path('M32 56C8 40 1 26 8 15Q19 2 32 18Q45 2 56 15C63 26 56 40 32 56','#ee729a'),
    rect(9,6,46,52,8,'#47b893')+strokes('M19 32l9 10 18-21',white,6)
  ];
  const pic=i=>`<svg aria-hidden="true" class="wid-pic" viewBox="0 0 64 64" stroke-linejoin="round">${graphics[i]}</svg>`;
  const saveBar=()=>button('cancel','Cancel','Cancel')+button('save','Save','Save');
  const editBar=()=>button('reset','Reset Checks')+button('edit','Edit','Edit');
  function cards(s,root,bar,changed,live,type){
    const pair=type==='firstthen',supplies=type==='materialsneeded',lists=pair||supplies?['items']:['items','extra'];
    let draft,section,active;
    function render(){
      if(draft){editor();return}
      const item=(row,i,key)=>`<button type="button" class="wid-item" data-act="check" data-key="${key}" data-index="${i}" aria-pressed="${row.done}">
        ${pair?`<strong>${i?'Then':'First'}</strong>`:''}${pic(row.icon)}<span>${escape(row.label)}</span><i aria-hidden="true"></i></button>`;
      const list=k=>s[k].map((r,i)=>item(r,i,k)).join('')||button('edit','Edit','+ Add');
      const count=s.items.length;
      if(pair)root.innerHTML=`<div class="wid-pair">${list('items')}</div>`;
      else if(supplies){
        const cols=count<=2?Math.max(1,count):count<=4?2:count<=6?3:4;
        root.innerHTML=`<div class="wid-supplies" style="--cols:${cols};--rows:${Math.ceil(count/cols)||1}">${list('items')}</div>`;
      }else root.innerHTML=`<div class="wid-lists">${lists.map((k,i)=>`<section><strong>${i?'May Do':'Must Do'}</strong><div>${list(k)}</div></section>`).join('')}</div>`;
      bar.innerHTML=editBar();
    }
    function editor(){
      const arr=draft[section],item=arr[active];
      root.innerHTML=`<div class="wid-editor">
        <div class="wid-rows">${lists.length===2?button('switch','Switch Task List',section==='items'?'Must Do ⇄':'May Do ⇄'):''}
        ${arr.map((r,i)=>`<button type="button" data-act="row" data-index="${i}" aria-pressed="${i===active}">${pic(r.icon)}<span>${pair?(i?'Then':'First'):escape(r.label)||'New Item'}</span></button>`).join('')}
        ${pair?'':button('add','Add Item','+ Add',undefined,arr.length>=(supplies?16:12))}</div>
        ${item?`<div class="wid-fields"><div><input aria-label="Item Name" maxlength="60" placeholder="Type a label" value="${escape(item.label)}">${pair?'':button('trash','Remove Item')}</div>
          <div class="wid-pictures">${repeat(16,i=>`<button type="button" data-act="picture" data-index="${i}" title="${pictures[i]}" aria-label="${pictures[i]}" aria-pressed="${i===item.icon}">${pic(i)}</button>`)}</div></div>`:'<b>Add an item to begin</b>'}</div>`;
      bar.innerHTML=saveBar();
      const input=root.querySelector('input');
      if(input)input.oninput=()=>{
        item.label=input.value;item.done=false;
        if(!pair)root.querySelector('.wid-rows [aria-pressed=true] span').textContent=item.label||'New Item';
      };
      root.querySelector('.wid-rows [aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    }
    function act(k,b){
      const i=Number(b.dataset.index);
      switch(k){
        case 'check':{
          const row=s[b.dataset.key][i];row.done=!row.done;b.setAttribute('aria-pressed',row.done);changed();return;
        }
        case 'reset':for(const key of lists)for(const row of s[key])row.done=false;changed();break;
        case 'edit':draft=structuredClone(s);section='items';active=0;break;
        case 'row':active=i;break;
        case 'switch':section=section==='items'?'extra':'items';active=0;break;
        case 'picture':{
          const row=draft[section][active];row.icon=i;
          if(supplies&&(!row.label||pictures.includes(row.label)))row.label=pictures[i];
          row.done=false;break;
        }
        case 'add':active=draft[section].push({label:'',done:false,icon:0})-1;break;
        case 'trash':draft[section].splice(active,1);active=Math.max(0,active-1);break;
        case 'cancel':draft=null;break;
        case 'save':
          for(const key of lists){
            const blank=draft[key].findIndex(r=>!r.label.trim());
            if(blank>=0){section=key;active=blank;editor();root.querySelector('input').focus();return}
          }
          Object.assign(s,window.TeacherTilesTemplateContract.getClassroomState(type,draft));
          draft=null;changed();break;
      }
      render();
      if(k==='add')root.querySelector('input')?.focus();
    }
    return {render,act,restore(){draft=null}};
  }

  function stationrotation(s,root,bar,changed){
    let editing=false,timer=0,deadline=0;
    const format=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    function render(){
      if(editing){
        root.innerHTML=`<div class="wid-rotation-edit">
          <label>Stations<textarea rows="3" placeholder="One station per line">${escape(s.stations.join('\n'))}</textarea></label>
          <label>Groups<textarea rows="3" placeholder="One group per line">${escape(s.groups.join('\n'))}</textarea></label>
          <label ${s.timed?'':'hidden'}>Seconds per Round<input type="number" min="5" max="5940" value="${s.seconds}"></label>
          <span role="status">Use 2–8 names per list, one per line.</span></div>`;
        bar.innerHTML=saveBar();return;
      }
      const count=s.stations.length;
      const rows=s.stations.map((label,i)=>`<div class="wid-station">
        <b>${escape(label)}</b><div>${s.groups.map((g,k)=>(s.round+k)%count===i?`<span style="--team:${['#d5eaff','#d7f6e7','#ffe6cc','#ebe2ff','#ffdbe5','#fff3bd','#bdeff2','#e8efc2'][k]}">${escape(g)}</span>`:'').join('')||'—'}</div></div>`).join('');
      root.innerHTML=`<div class="wid-rotation${s.timed?'':' wid-untimed'}" style="--count:${count}">
        <div class="wid-dial" ${s.timed?'':'hidden'}><div><span>${s.remaining?'Round '+(s.round+1)+' of '+count:'Complete'}</span><b>${format(s.remaining)}</b></div></div>
        <div class="wid-stations">${rows}</div></div>`;
      clock();
      bar.innerHTML=button('reset','Reset Rotation')+button('edit','Edit Stations')+
        button('back','Previous Round',undefined,undefined,!s.round)+button('next','Next Round',undefined,undefined,s.round===count-1)+
        (s.timed?button('toggle',deadline?'Pause':'Start',deadline?'Pause':s.remaining?'Start':'Restart'):'');
    }
    function clock(){
      const dial=root.querySelector('.wid-dial');
      if(!dial)return;
      dial.style.setProperty('--remaining',s.remaining/s.seconds*360+'deg');
      dial.querySelector('b').textContent=format(s.remaining);
    }
    function stop(){
      clearTimeout(timer);deadline=0;
    }
    function tick(){
      if(!deadline)return;
      const now=Date.now();
      let advanced=false;
      while(now>=deadline){
        advanced=true;
        if(s.round===s.stations.length-1){
          s.remaining=0;stop();render();changed();return;
        }
        s.round++;deadline+=1000*s.seconds;
      }
      s.remaining=Math.ceil((deadline-now)/1000);
      if(advanced){render();changed()}else clock();
      timer=setTimeout(tick,Math.max(20,deadline-now-(s.remaining-1)*1000+5));
    }
    function act(k){
      switch(k){
        case 'edit':stop();editing=true;break;
        case 'cancel':editing=false;break;
        case 'save':{
          const [stations,groups]=[...root.querySelectorAll('textarea')].map(t=>t.value.split('\n').map(v=>v.trim()).filter(Boolean));
          const seconds=root.querySelector('input').valueAsNumber;
          if(![stations,groups].every(a=>a.length>=2&&a.length<=8&&a.every(v=>v.length<=38))||!Number.isInteger(seconds)||seconds<5||seconds>5940){
            root.querySelector('[role=status]').textContent='Enter 2–8 names per list (38 characters each) and 5–5940 seconds.';return;
          }
          Object.assign(s,{stations,groups,seconds,round:0,remaining:seconds});editing=false;break;
        }
        case 'reset':stop();s.round=0;s.remaining=s.seconds;break;
        case 'back':case 'next':
          s.round=clamp(s.round+(k==='next'?1:-1),0,s.stations.length-1);
          s.remaining=s.seconds;
          if(deadline)deadline=Date.now()+s.remaining*1000;
          break;
        case 'toggle':
          if(deadline)stop();
          else{
            if(!s.remaining){s.round=0;s.remaining=s.seconds}
            deadline=Date.now()+s.remaining*1000;tick();
          }
          break;
      }
      render();changed();
    }
    return {render,act,restore(){stop();editing=false},cancel(){if(deadline){stop();render()}},destroy:stop};
  }

  // Browser speech is shared by the page. Hand it off without leaving another widget in a playing state.
  let currentReader=null;
  function reader(){
    let active=null;
    function stop(){
      if(!active)return;
      active=null;
      currentReader=null;
      window.speechSynthesis?.cancel();
    }
    function speak(text,{voice,rate=1,boundary,done,interrupted,fail}){
      stop();
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){fail();return}
      currentReader?.();
      const speech=new SpeechSynthesisUtterance(text);
      active=speech;
      const release=()=>{active=null;currentReader=null};
      currentReader=()=>{stop();interrupted()};
      speech.onboundary=e=>{if(active===speech&&e.name!=='sentence')boundary?.(e.charIndex)};
      speech.onend=()=>{if(active===speech){release();done()}};
      speech.onerror=e=>{
        if(active!==speech)return;
        release();
        if(e.error==='interrupted'||e.error==='canceled')interrupted();else fail();
      };
      speech.rate=rate;
      if(voice){speech.voice=voice;speech.lang=voice.lang}
      try{window.speechSynthesis.speak(speech)}
      catch{release();fail()}
    }
    return {speak,stop};
  }
  function texttospeech(s,root,bar,changed,live){
    const audio=reader();
    let playing=false,editing=false,at=0,tokens=[],voiceId='',index=-1;
    const voices=()=>window.speechSynthesis?.getVoices()||[];
    function buttons(){
      bar.innerHTML=button('read',playing?'Pause':'Read Aloud',playing?'Pause':at?'Resume':'Read Aloud',undefined,!tokens.length)+
        button('stop','Stop Reading',undefined,undefined,!playing&&index<0)+button('edit','Edit Text and Voice','Edit');
    }
    function render(){
      if(editing){
        root.innerHTML=`<div class="wid-tts-edit">
          <textarea aria-label="Text to Read" maxlength="4000" placeholder="Type or paste text here…">${escape(s.passage)}</textarea>
          <div><select aria-label="Voice"></select>
          <select aria-label="Reading Speed">${repeat(16,i=>`<option value="${5+i}" ${s.rate===i+5?'selected':''}>${(5+i)/10}×</option>`)}</select>
          <label><input type="checkbox" ${s.words?'checked':''}>Word by Word</label></div></div>`;
        updateVoices();bar.innerHTML=saveBar();return;
      }
      tokens=[];
      const html=s.passage.replace(/\S+|\s+/gu,(word,start)=>{
        if(!word.trim())return word;
        tokens.push({start,word});return `<span data-word="${tokens.length-1}">${escape(word)}</span>`;
      });
      root.innerHTML=`<div class="wid-reader" tabindex="0" aria-label="Reading passage. Use the left and right arrows to select a word. Press Space to read or pause."><div>${html.trim()?html:''}</div></div><span role="status" class="wid-status"></span>`;
      buttons();
    }
    function updateVoices(){
      const select=root.querySelector('select');
      if(!select)return;
      const chosen=select.options.length?select.value:voiceId;
      const list=voices();
      select.replaceChildren(new Option('Default Voice',''));
      list.forEach(v=>select.add(new Option(v.name+' · '+v.lang,v.voiceURI)));
      select.value=list.find(v=>v.voiceURI===chosen)?.voiceURI||list.find(v=>v.lang===s.language)?.voiceURI||'';
      window.TeacherTilesActivities?.selectors(root);
    }
    function mark(i){
      if(i===index)return;
      root.querySelector('.wid-speaking')?.classList.remove('wid-speaking');
      index=i;
      const el=root.querySelector('[data-word="'+i+'"]');
      if(el){
        el.classList.add('wid-speaking');
        const scroller=el.parentNode.parentNode;
        const h=scroller.clientHeight;
        if(el.offsetTop+el.offsetHeight>scroller.scrollTop+h-6||el.offsetTop<scroller.scrollTop)
          scroller.scrollTop=Math.max(0,el.offsetTop-h*.35);
      }
    }
    function pause(){
      audio.stop();playing=false;
      if(!editing)buttons();
    }
    function read(){
      if(!playing)return;
      if(at>=tokens.length){at=0;mark(-1);pause();return}
      const first=at;
      let end=first+1;
      if(!s.words){
        while(end<tokens.length&&end-first<26&&!/[.!?。！？]$/.test(tokens[end-1].word))end++;
      }
      const start=tokens[first].start;
      const segment=s.passage.slice(start,tokens[end-1].start+tokens[end-1].word.length);
      mark(first);
      const list=voices();
      audio.speak(segment,{
        voice:list.find(v=>v.voiceURI===voiceId)||list.find(v=>v.lang===s.language),rate:s.rate/10,
        boundary(pos){
          while(at+1<end&&tokens[at+1].start<=start+pos)at++;
          mark(at);
        },
        done(){at=end;read()},interrupted:pause,
        fail(){pause();root.querySelector('[role=status]').textContent='Speech unavailable. Try a different voice or device.'}
      });
    }
    function act(k){
      if(k==='read'){
        if(playing){pause();return}
        root.querySelector('[role=status]').textContent='';
        playing=true;buttons();read();return;
      }
      pause();at=0;index=-1;
      if(k==='save'){
        const [voice,speed]=root.querySelectorAll('select');
        voiceId=voice.value;s.language=voices().find(v=>v.voiceURI===voiceId)?.lang||'';
        s.rate=+speed.value;s.passage=root.querySelector('textarea').value;s.words=root.querySelector('input').checked;changed();
      }
      editing=k==='edit';render();
    }
    if(live){
      window.speechSynthesis?.addEventListener?.('voiceschanged',updateVoices);
      root.addEventListener('keydown',e=>{
        if(!e.target.matches('.wid-reader')||!tokens.length)return;
        if(!['ArrowLeft','ArrowRight',' ','Enter','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        if(e.key===' '||e.key==='Enter'){if(!e.repeat)act('read');return}
        pause();
        if(e.key==='Home')at=0;
        else if(e.key==='End')at=tokens.length-1;
        else at=clamp(index+(e.key==='ArrowRight'?1:-1),0,tokens.length-1);
        mark(at);buttons();
      });
      root.addEventListener('click',e=>{
        const word=e.target.closest('[data-word]');
        if(!word)return;
        pause();at=+word.dataset.word;mark(at);buttons();
      });
    }
    return {render,act,cancel:pause,restore(){audio.stop();playing=editing=false;at=0;index=-1;voiceId=''},
      destroy(){audio.stop();window.speechSynthesis?.removeEventListener?.('voiceschanged',updateVoices)}};
  }

  function pictureBoard(s,root,bar,changed,live,type){
    const communication=type==='communicationboard',audio=reader();
    let selected=-1,phrase=[],draft=null,active=0,loading=null;
    const image=r=>r.image?`<img class="wid-pic" draggable="false" alt="" src="${r.image}">`:pic(r.icon);
    function render(){
      if(draft){editor();return}
      const n=s.cards.length,cols=n<=2?n:n<=4?2:n<=6?3:n<=8?4:n===9?3:4;
      root.innerHTML=`<div class="wid-choices">
        ${s.build?'<div class="wid-phrase" aria-label="Your message"></div>':''}
        <div class="wid-options" style="--cols:${cols};--rows:${Math.ceil(n/cols)}">
        ${s.cards.map((r,i)=>`<button class="wid-option" type="button" data-act="choose" data-index="${i}" aria-pressed="${i===selected}" style="--tint:${['#9dcbff','#a4e5ca','#ffcf8c','#d1b3ff','#f9bace','#8de0eb'][i%6]}">${image(r)}<span style="--chars:${Math.max(1,Array.from(r.label).length)}">${escape(r.label)}</span></button>`).join('')}
        </div><span class="wid-status" role="status"></span></div>`;
      controls();
    }
    function controls(){
      if(s.build){
        const line=root.querySelector('.wid-phrase');
        line.textContent=phrase.map(i=>s.cards[i].label).join(' ');
        line.scrollLeft=line.scrollWidth;
      }
      bar.innerHTML=(communication?button('mode','Build a Message','Build',s.build):'')+
        (s.build?button('undo','Remove Last Word',undefined,undefined,!phrase.length)+button('say','Speak Message','Speak',undefined,!phrase.length):'')+
        button('reset','Clear Selection')+button('edit','Edit Pictures','Edit');
    }
    function speak(text){
      const status=root.querySelector('[role=status]');
      status.textContent='';
      const finish=()=>root.classList.remove('wid-talking');
      root.classList.add('wid-talking');
      audio.speak(text,{done:finish,interrupted:finish,fail(){finish();status.textContent='No speech available on this device.'}});
    }
    function editor(){
      const card=draft[active];
      root.innerHTML=`<div class="wid-editor wid-option-editor">
        <div class="wid-rows">${draft.map((r,i)=>`<button type="button" data-act="row" data-index="${i}" aria-pressed="${i===active}">${image(r)}<span>${escape(r.label)||'New Picture'}</span></button>`).join('')}
          ${button('add','Add Picture','+ Add',undefined,draft.length>=16)}</div>
        <div class="wid-fields"><div><input aria-label="Label" maxlength="48" placeholder="Enter a label" value="${escape(card.label)}">
          ${button('trash','Remove Picture',undefined,undefined,draft.length===1)}</div>
          <div class="wid-pictures">${repeat(pictures.length,i=>`<button type="button" data-act="picture" data-index="${i}" aria-label="${pictures[i]}" title="${pictures[i]}" aria-pressed="${!card.image&&card.icon===i}">${pic(i)}</button>`)}</div>
          <div class="wid-upload">${button('upload','Choose Image','Choose Image')}<input type="file" hidden accept="image/png,image/jpeg,image/webp"><span role="status"></span></div>
        </div></div>`;
      bar.innerHTML=saveBar();
      root.querySelector('input').oninput=e=>{
        card.label=e.target.value;root.querySelector('.wid-rows [aria-pressed=true] span').textContent=card.label||'New Picture';
      };
      const list=root.querySelector('.wid-rows'),row=list.children[active];
      list.scrollTop=row.offsetTop-list.offsetTop-list.clientHeight/2;
      root.querySelector('[type=file]').onchange=e=>upload(e.target.files[0],card);
    }
    async function upload(file,card){
      if(!file)return;
      const token=loading=Symbol(),status=root.querySelector('[role=status]');
      bar.querySelector('[data-act=save]').disabled=true;
      status.textContent='Loading…';
      try{
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16000000)throw Error();
        const bitmap=await createImageBitmap(file);
        const scale=Math.min(1,360/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        if(token!==loading)return;
        const encoded=canvas.toDataURL('image/webp',.75);
        if(draft.reduce((a,r)=>a+(r===card?0:r.image.length),encoded.length)>300000){
          status.textContent='Image limit reached. Choose a smaller image.';return;
        }
        card.image=encoded;editor();
      }catch{status.textContent='Choose a PNG, JPEG or WebP up to 16 MB.'}
      finally{if(token===loading){bar.querySelector('[data-act=save]').disabled=false;loading=null}}
    }
    function stop(){audio.stop();root.classList.remove('wid-talking')}
    function reset(){stop();phrase=[];selected=-1;loading=null;draft=null}
    function act(key,b){
      const i=Number(b.dataset.index);
      if(key==='choose'){
        if(s.build&&phrase.length>=24){root.querySelector('[role=status]').textContent='Message full. Speak or clear it first.';return}
        root.querySelector('.wid-option[aria-pressed=true]')?.setAttribute('aria-pressed','false');
        selected=!communication&&selected===i?-1:i;
        b.setAttribute('aria-pressed',selected===i);
        if(communication){
          if(s.build){root.querySelector('[role=status]').textContent='';phrase.push(i);controls()}
          else speak(s.cards[i].label);
        }
        return;
      }
      if(key==='say'){speak(phrase.map(i=>s.cards[i].label).join(' '));return}
      stop();loading=null;
      if(key==='mode'){s.build=!s.build;reset();changed()}
      if(key==='reset'||key==='cancel')reset();
      if(key==='undo'){phrase.pop();selected=phrase.at(-1)??-1}
      if(key==='edit'){draft=structuredClone(s.cards);active=0}
      if(key==='row')active=i;
      if(key==='add')active=draft.push({label:'',image:'',icon:15})-1;
      if(key==='upload'){bar.querySelector('[data-act=save]').disabled=false;root.querySelector('[type=file]').click();return}
      if(key==='picture'){
        const card=draft[active];
        if(!card.label.trim()||card.label===pictures[card.icon])card.label=pictures[i];
        card.icon=i;card.image='';
      }
      if(key==='trash'){draft.splice(active,1);active=Math.min(active,draft.length-1)}
      if(key==='save'){
        const blank=draft.findIndex(r=>!r.label.trim());
        if(blank>=0){active=blank;editor();root.querySelector('input').focus();return}
        s.cards=window.TeacherTilesTemplateContract.getClassroomState(type,{cards:draft}).cards;
        reset();changed();
      }
      render();if(key==='add')root.querySelector('input').focus();
    }
    return {render,act,cancel:stop,restore:reset,destroy:reset};
  }

  function popits(s,root,bar,changed,live){
    const pressed=new Set();
    let drag;
    const colors=['#ee7e89','#fcad64','#f9d45d','#69cfac','#6eb6ee','#af9de3'];
    function render(){
      bar.innerHTML=button('reset','Reset Pop-Its');
      root.innerHTML=`<div class="wid-bubbles">${repeat(6,i=>`<div style="--gum:${colors[i]}">${repeat(4,j=>`<button type="button" data-act="pop" data-index="${i*4+j}" aria-label="Bubble ${i*4+j+1}" aria-pressed="${pressed.has(i*4+j)}"></button>`)}</div>`)}</div>`;
      if(live)bind(root.firstChild);
    }
    function pop(b){
      const id=+b.dataset.index;
      if(typeof playUiSfx==='function')playUiSfx('bubble',pressed.has(id) ? .56 : .75,root.closest('.module'));
      if(pressed.has(id))pressed.delete(id);else pressed.add(id);
      b.setAttribute('aria-pressed',pressed.has(id));
    }
    function bind(el){
      const apply=e=>{
        const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-act=pop]');
        if(b&&el.contains(b)&&!drag.seen.has(b)){pop(b);drag.seen.add(b)}
      };
      el.onpointerdown=e=>{
        if(e.button||!e.isPrimary)return;
        e.preventDefault();e.stopPropagation();bringToFront(root.closest('.module'));
        drag={id:e.pointerId,seen:new Set()};el.setPointerCapture(e.pointerId);apply(e);
      };
      el.onpointermove=e=>{if(drag?.id===e.pointerId)apply(e)};
      el.onlostpointercapture=()=>{drag=null};
      // Pointer presses already toggle on contact. Keep synthesized keyboard clicks.
      el.onclick=e=>{if(e.detail)e.stopPropagation()};
      el.onkeydown=e=>{
        const i=+e.target.dataset.index;
        const next={ArrowLeft:i-4,ArrowRight:i+4,ArrowUp:i-1,ArrowDown:i+1}[e.key];
        if(next===undefined)return;
        e.preventDefault();e.stopPropagation();
        el.querySelector('[data-index="'+next+'"]')?.focus({preventScroll:true});
      };
    }
    function reset(){pressed.clear();drag=null}
    function act(key,b){
      if(key==='pop')pop(b);
      if(key==='reset'){reset();render()}
    }
    return {render,act,restore:reset};
  }

  function documentcamera(s,root,bar,changed,live,type,m){
    let stream,controller,generation=0,source='',frozen=false,zoom=1,turn=0,color=0,action='pen',draw,panX=0,panY=0;
    let strokes=[];
    const colors=['#f84450','#1974eb','#24b878','#ffc023'];
    root.innerHTML=`<div class="wid-camera">
      <div class="wid-view"><video muted playsinline hidden></video><canvas class="wid-still" hidden></canvas>
      <canvas class="wid-ink" aria-label="Draw on the camera image"></canvas></div>
      <div class="wid-cam-note"></div></div>`;
    const frame=root.querySelector('.wid-camera'),view=frame.querySelector('.wid-view');
    const video=view.querySelector('video'),still=view.querySelector('.wid-still'),ink=view.querySelector('.wid-ink'),note=frame.querySelector('.wid-cam-note');
    const context=ink.getContext('2d');
    const resize=new ResizeObserver(fit);
    if(live)resize.observe(frame);
    function fit(){
      if(!ink.width||note.hidden===false)return;
      const w=frame.clientWidth,h=frame.clientHeight;
      const ratio=Math.min((turn%2?h:w)/ink.width,(turn%2?w:h)/ink.height)*zoom;
      const width=ink.width*ratio,height=ink.height*ratio;
      const limitX=Math.max(0,((turn%2?height:width)-w)/2);
      const limitY=Math.max(0,((turn%2?width:height)-h)/2);
      panX=clamp(panX,-limitX,limitX);panY=clamp(panY,-limitY,limitY);
      Object.assign(view.style,{width:width+'px',height:height+'px',transform:`translate(-50%,-50%) translate(${panX}px,${panY}px) rotate(${turn*90}deg)`});
      ink.style.cursor=action==='pan'?'grab':'crosshair';
    }
    function render(message=''){
      if(!note.hidden){
        note.innerHTML=`<svg class="wid-cam-icon" viewBox="0 0 96 96" aria-hidden="true">
          <rect x="4" y="4" width="88" height="88" fill="#e2edff" rx="30"/>
          <path d="M25 68V31a6 6 0 0 1 6-6H57M17 71H80" stroke="#38577f" stroke-width="6" stroke-linecap="round" fill="none"/>
          <rect x="45" y="18" width="29" height="16" rx="6" fill="#6596ed"/><path d="M53 34h13v5H53Z" fill="#375678"/>
          <path d="M53 41h13l10 21H42Z" fill="#ffda80"/><path d="M40 64H77" stroke="#6499ef" stroke-width="4" stroke-linecap="round"/></svg>
          <strong>Document Camera</strong><span role="status">${escape(message)}</span>
          <div>${controller?button('stop','Cancel','Cancel'):button('start','Start Camera','Start Camera')+button('example','Try Sample','Try Sample')}</div>`;
        bar.replaceChildren();return;
      }
      bar.innerHTML=(stream?button('freeze',frozen?'Resume Video':'Freeze Frame',frozen?'Live':'Freeze'):'')+
        button('minus','Zoom Out',undefined,undefined,zoom<=1)+button('plus','Zoom In',undefined,undefined,zoom>=4)+
        button('rotate','Rotate Clockwise')+button('mode','Switch Between Pen and Pan',action==='pan'?'Pan':'Pen',action==='pen')+
        button('color','Change Ink Color',`<i style="background:${colors[color]}"></i>`)+button('undo','Undo Stroke',undefined,undefined,!strokes.length)+
        button('trash','Clear Ink',undefined,undefined,!strokes.length)+button('stop','Stop Camera or Close Sample');
      fit();
    }
    function stop(message=''){
      generation++;controller?.abort();controller=null;
      if(stream)releaseCameraStream(stream);
      video.pause();video.srcObject=null;video.hidden=true;still.hidden=true;
      stream=null;draw=null;frozen=false;turn=panX=panY=0;zoom=1;strokes=[];action='pen';
      still.width=ink.width=0;view.hidden=true;note.hidden=false;
      root.querySelector('select')?.remove();render(message);
    }
    function reveal(w,h){
      ink.width=still.width=w;ink.height=still.height=h;
      view.hidden=false;note.hidden=true;note.replaceChildren();render();
    }
    async function start(){
      stop();
      const token=generation;
      if(!navigator.mediaDevices?.getUserMedia){render('Camera access needs a supported browser on a secure page.');return}
      controller=new AbortController();render('Waiting for your camera…');
      try{
        deactivateOtherCameraTiles(m);
        const videoInput={width:{ideal:1600},height:{ideal:1200},...(source?{deviceId:{exact:source}}:{facingMode:{ideal:'environment'}})};
        const next=await navigator.mediaDevices.getUserMedia({video:videoInput,audio:false});
        if(generation!==token||!m.isConnected){releaseCameraStream(next);return}
        stream=next;activeCameraStreams.set(stream,m);
        const track=stream.getVideoTracks()[0];
        track.addEventListener('ended',()=>{if(stream===next)stop('Camera disconnected.')},{once:true});
        video.hidden=false;
        await attachCameraPreview(video,next,controller.signal);
        if(generation!==token)return;
        controller=null;reveal(video.videoWidth,video.videoHeight);
        const inputs=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput');
        if(token!==generation||inputs.length<2)return;
        const select=document.createElement('select');
        select.setAttribute('aria-label','Select Camera');
        inputs.forEach((device,i)=>select.add(new Option(device.label||'Camera '+(i+1),device.deviceId)));
        select.value=track.getSettings().deviceId||source;
        select.onchange=()=>{source=select.value;start()};
        window.TeacherTilesActivities?.selectors(root);
        frame.append(select);
      }catch(error){
        if(generation!==token)return;
        source='';stop(cameraStartMessage(error));
      }
    }
    function example(){
      stop();reveal(960,600);still.hidden=false;
      const c=still.getContext('2d');
      c.fillStyle='#fffdf6';c.fillRect(0,0,960,600);
      c.fillStyle='#375786';c.font='bold 46px Inter,system-ui,sans-serif';c.fillText('Find the Fraction',70,94);
      c.font='30px Inter,system-ui,sans-serif';c.fillText('What fraction of the squares are shaded?',70,157);
      for(let i=0;i<8;i++){
        c.fillStyle=i<3?'#85bafa':'#e4eaf1';c.fillRect(72+i*103,238,93,93);
      }
      c.fillStyle='#547198';c.font='bold 38px Inter,system-ui,sans-serif';c.fillText('1/4',117,475);c.fillText('3/8',435,475);c.fillText('5/8',765,475);
    }
    function stroke(line,index){
      const a=line.points[Math.max(0,index-1)],b=line.points[index];
      context.lineWidth=ink.width*.007;context.strokeStyle=line.color;context.lineCap='round';
      context.beginPath();context.moveTo(a.x,a.y);context.lineTo(b.x+.01,b.y);context.stroke();
    }
    function redraw(){
      context.clearRect(0,0,ink.width,ink.height);
      for(const line of strokes)line.points.forEach((_,i)=>stroke(line,i));
    }
    function act(k){
      if(k==='start'){start();return}
      if(k==='stop'){stop();return}
      if(k==='example'){example();return}
      if(k==='freeze'){
        frozen=!frozen;
        if(frozen)still.getContext('2d').drawImage(video,0,0,still.width,still.height);
        still.hidden=!frozen;video.hidden=frozen;
      }
      if(k==='rotate'){turn=(turn+1)%4;panX=panY=0}
      if(k==='minus'||k==='plus')zoom=clamp(zoom+(k==='plus' ? .5 : -.5),1,4);
      if(k==='mode')action=action==='pen'?'pan':'pen';
      if(k==='color'){color=(color+1)%colors.length;action='pen'}
      if(k==='undo'){strokes.pop();redraw()}
      if(k==='trash'){strokes=[];redraw()}
      render();
    }
    function move(e){
      if(draw?.id!==e.pointerId)return;
      if(draw.line){
        const b=ink.getBoundingClientRect();
        const x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
        const [u,v]=[[x,y],[y,1-x],[1-x,1-y],[1-y,x]][turn];
        const i=draw.line.points.push({x:u*ink.width,y:v*ink.height})-1;
        stroke(draw.line,i);
      }else{
        const scale=frame.clientWidth/frame.getBoundingClientRect().width;
        panX=draw.px+(e.clientX-draw.x)*scale;panY=draw.py+(e.clientY-draw.y)*scale;fit();
      }
    }
    if(live){
      ink.onpointerdown=e=>{
        if(!e.isPrimary||e.button)return;
        e.stopPropagation();e.preventDefault();bringToFront(m);ink.setPointerCapture(e.pointerId);
        draw={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};
        if(action==='pen'){
          draw.line={points:[],color:colors[color]};strokes.push(draw.line);
          if(strokes.length>150){strokes.shift();redraw()}
        }
        move(e);
      };
      ink.onpointermove=move;
      ink.onlostpointercapture=()=>{draw=null;if(note.hidden)render()};
    }
    const leave=()=>{if(stream||controller)stop()};
    if(live)window.addEventListener('pagehide',leave);
    return {render,act,cancel:()=>stop(),restore:()=>stop(),destroy(){stop();resize.disconnect();window.removeEventListener('pagehide',leave)}};
  }
  window.TeacherTilesClassroom={setup:(m,type)=>build(m,type,null,true),render:(m,type,data)=>build(m,type,data,false)};
})();
