(() => {
  'use strict';
  if(window.TeacherTilesLiteracy)return;
  const alphabet='abcdefghijklmnopqrstuvwxyz';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons={
    reset:'M3 4v6h6M3.5 10a9 9 0 1 1 .8 6',
    back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    listen:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
    play:'M6 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',
    mix:'M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
    trash:'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  const button=(key,title,body=icon(key),disabled=false)=>`<button type="button" class="board-tool-button" data-act="${key}" aria-label="${title}" title="${title}" ${disabled?'disabled':''}>${body}</button>`;
  const select=(key,title,options,index)=>`<select data-choice="${key}" aria-label="${title}">${options.map((t,i)=>`<option value="${i}" ${i===index?'selected':''}>${escape(t)}</option>`).join('')}</select>`;
  const listen=()=>button('listen','Hear the Example');
  const swatch=i=>`style="--tint:var(--lit-${i%6})"`;
  const chips=(items,selected,key)=>items.map((v,i)=>`<button type="button" class="lit-chip" data-act="${key}" data-i="${i}" aria-pressed="${i===selected}" ${swatch(i)}>${escape(v)}</button>`).join('');
  const activities={magneticletters,sentencebuilder,phonicsboard,syllablesplitter,wordfamilies,handwritingmodel};

  function build(m,type,data,interactive){
    const root=m.querySelector('.lit-surface'),bar=m.querySelector('.board-tool-actions');
    const normalize=v=>window.TeacherTilesTemplateContract.getLiteracyState(type,v);
    const s=normalize(data);
    let drag=null,voice,disposed=false,tool;
    function render(){
      root.innerHTML=tool.view();
      bar.innerHTML=tool.controls();
      if(interactive)window.TeacherTilesActivities?.selectors(bar,tool.preview);
      tool.ready?.();
    }
    function message(value){
      const status=root.querySelector('.lit-note');
      if(status)status.textContent=value;
    }
    function speak(word){
      if(!word)return;
      const engine=window.speechSynthesis;
      const unavailable=()=>message('No English voice available on this device');
      if(!engine||!window.SpeechSynthesisUtterance)return unavailable();
      const voices=engine.getVoices().filter(v=>v.localService&&/^en\b/i.test(v.lang));
      const local=voices.find(v=>v.lang==='en-US')||voices[0];
      if(!local)return unavailable();
      if(voice)engine.cancel();
      voice=new SpeechSynthesisUtterance(word);
      voice.voice=local;voice.lang=local.lang;voice.rate=.8;
      voice.onerror=e=>{if(!disposed&&voice===e.target&&!['interrupted','canceled'].includes(e.error))unavailable()};
      voice.onend=e=>{if(voice===e.target)voice=null};
      engine.speak(voice);
    }
    tool=activities[type](s,root,bar,message);
    render();
    if(!interactive)return;
    window.TeacherTilesActivities?.setup(m);
    let bin;
    if(type==='magneticletters'){
      bin=document.createElement('div');
      bin.className='money-piece-delete-zone';
      bin.setAttribute('aria-hidden','true');
      bin.innerHTML='<span>×</span><strong>Drop to Delete</strong>';
      m.append(bin);
    }
    function overBin(e){
      if(!drag?.deletable)return false;
      const r=bin.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    }
    // Some browsers populate their list asynchronously on first access.
    if(type==='wordfamilies')window.speechSynthesis?.getVoices();
    function change(fn,focus){
      const before=JSON.stringify(s);
      const repaint=fn();
      if(repaint!==false)render();
      if(focus)m.querySelector(focus)?.focus({preventScroll:true});
      if(before!==JSON.stringify(s))notifyBoardChanged(type);
    }
    function cancelDrag(){
      if(!drag)return;
      if(drag.deletable){
        bin.classList.remove('is-armed');
        m.classList.remove('lit-moving-magnet');
      }
      drag.ghost?.remove();
      drag.item.classList.remove('lit-drag-source');
      tool.cancelDrag?.();drag=null;
    }
    function act(key,index,keyboard=false){
      if(key==='listen'){speak(tool.sound());return}
      const selector=key==='choice'?null:'[data-act="'+key+'"]'+(index==null?'':'[data-i="'+index+'"]');
      change(()=>tool.act(key,Number(index)),keyboard&&selector);
    }
    for(const el of [root,bar]){
      el.addEventListener('click',e=>{
        const b=e.target.closest('[data-act]');
        // Pointer release handles draggable cards. Touch can send another click after repaint.
        if(!b||b.disabled||drag||(b.hasAttribute('data-drag')&&e.detail>0))return;
        act(b.dataset.act,b.dataset.i,e.detail===0);
      });
      el.addEventListener('change',e=>{
        const key=e.target.dataset.choice;
        if(key)change(()=>tool.act(key,+e.target.value),'[data-choice="'+key+'"]');
      });
      el.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&tool.close?.()){e.stopPropagation();render();return}
        if(e.target.matches('input,textarea')&&e.key==='Enter'){
          e.preventDefault();e.stopPropagation();act('apply');
        }
        if(e.target.matches('[data-drag]')&&!e.target.matches('input')&&e.key.startsWith('Arrow')&&tool.nudge){
          e.preventDefault();e.stopPropagation();
          const k=e.target.dataset.drag;
          change(()=>tool.nudge(k,e.key),'[data-drag="'+k+'"]');
        }
      });
    }
    // Keep pointer coordinates in the local surface even on zoomed or pinned boards.
    const position=e=>{
      const r=root.getBoundingClientRect();
      return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    };
    root.addEventListener('pointerdown',e=>{
      const item=e.target.closest('[data-drag]');
      if(!item||!e.isPrimary||e.button||drag)return;
      e.stopPropagation();e.preventDefault();bringToFront(m);
      const box=item.getBoundingClientRect(),r=root.getBoundingClientRect();
      drag={item,key:item.dataset.drag,x:e.clientX,y:e.clientY,
        dx:(e.clientX-box.left-box.width/2)/r.width,dy:(e.clientY-box.top-box.height/2)/r.height};
      root.setPointerCapture(e.pointerId);
      drag.pointer=e.pointerId;
    });
    root.addEventListener('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(!drag.ghost){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)return;
        const g=drag.ghost=drag.item.cloneNode(true);
        g.removeAttribute('data-act');g.removeAttribute('data-drag');
        g.setAttribute('aria-hidden','true');g.tabIndex=-1;
        g.style.fontSize=getComputedStyle(drag.item).fontSize;
        g.style.width=drag.item.offsetWidth+'px';g.style.height=drag.item.offsetHeight+'px';
        g.classList.add('lit-ghost');root.append(g);drag.item.classList.add('lit-drag-source');
        if(bin&&drag.key.startsWith('piece-')){
          drag.deletable=true;
          m.classList.add('lit-moving-magnet');
          if(g.showPopover){
            g.popover='manual';
            g.style.setProperty('--lift-scale',root.getBoundingClientRect().width/root.offsetWidth);
            g.showPopover();
          }
        }
      }
      if(drag.deletable)bin.classList.toggle('is-armed',overBin(e));
      if(drag.ghost.popover){
        const r=root.getBoundingClientRect();
        drag.ghost.style.left=e.clientX-drag.dx*r.width+'px';
        drag.ghost.style.top=e.clientY-drag.dy*r.height+'px';
        return;
      }
      const p=position(e);
      drag.ghost.style.left=(p.x-drag.dx)*100+'%';
      drag.ghost.style.top=(p.y-drag.dy)*100+'%';
      tool.drag?.(drag.key,e);
    });
    function finish(e){
      if(drag?.pointer!==e.pointerId)return;
      const {key,ghost,item,dx,dy}=drag;
      const remove=overBin(e);
      cancelDrag();
      if(e.type!=='pointerup')return;
      if(!ghost||remove){act(item.dataset.act,item.dataset.i);return}
      const p=position(e);
      change(()=>tool.drop(key,{x:p.x-dx,y:p.y-dy},e));
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,finish);
    m._boardGetState=()=>structuredClone(s);
    m._boardSetState=value=>{
      cancelDrag();tool.stop?.();Object.assign(s,normalize(value));tool=activities[type](s,root,bar,message);render();
    };
    function stop(){
      cancelDrag();tool.stop?.();
      if(voice){window.speechSynthesis?.cancel();voice=null}
    }
    const cleanup=m._cleanup,deactivate=m._deactivate;
    m._deactivate=()=>{stop();deactivate?.()};
    m._cleanup=()=>{disposed=true;stop();cleanup?.()};
  }

  function magneticletters(s,root){
    const sounds='ch sh th wh ph ng ck qu ee ai oa oo ea ay ow ou oi er ar or st bl cl gr tr br'.split(' ');
    const pieces=()=>s.mode===2?sounds:[...(s.mode===1?alphabet.toUpperCase():alphabet)];
    const letter=(v,i,source,x,y)=>{
      const key=source?'new':'piece',c=/^[aeiou]/i.test(v)?0:1+alphabet.indexOf(v[0].toLowerCase())%5;
      return `<button type="button" data-drag="${key}-${i}" data-act="${key}" data-i="${i}" class="lit-magnet ${source?'lit-pick':'lit-placed'}" style="--tint:var(--lit-${c});${source?'':'left:'+x/10+'%;top:'+y/10+'%'}" aria-label="${source?'Add':'Move or remove'} ${v}">${v}</button>`;
    };
    function add(value){
      if(s.pieces.length===60)return;
      const last=s.pieces.at(-1);
      const half=v=>v.length>1?88:/[WwmM]/.test(v)?63:48;
      const next=last?last.x+half(last.value)+half(value):90;
      const newLine=next+half(value)>1000;
      const board=root.querySelector('.lit-magnet-board');
      const step=Math.min(450,Math.round(138*board.clientWidth/Math.max(1,board.clientHeight)));
      const y=last?last.y+(newLine?step:0):step/2;
      s.pieces.push({value,x:newLine?90:next,y:Math.round(y>1000-step/2?step/2:y)});
    }
    function move(item,x,y){
      item.x=clamp(Math.round(x),item.value.length>1?94:62,item.value.length>1?906:938);
      const board=root.querySelector('.lit-magnet-board');
      const margin=Math.min(195,Math.ceil(58*board.clientWidth/Math.max(1,board.clientHeight)));
      item.y=clamp(Math.round(y),margin,1000-margin);
    }
    return {
      view:()=>`<div class="lit-magnet-board">${s.pieces.map((v,i)=>letter(v.value,i,false,v.x,v.y)).join('')}</div>
        <div class="lit-rack ${s.mode===2?'lit-pairs':''}">${pieces().map((v,i)=>letter(v,i,true)).join('')}</div>`,
      controls:()=>select('mode','Letter Set',['Lowercase','Uppercase','Phonics'],s.mode)+button('undo','Remove Last Magnet','Undo',!s.pieces.length)+button('reset','Clear Magnets',icon('trash')),
      act(k,i){
        if(k==='mode')s.mode=i;
        if(k==='new')add(pieces()[i]);
        if(k==='piece')s.pieces.splice(i,1);
        if(k==='reset')s.pieces=[];
        if(k==='undo')s.pieces.pop();
      },
      nudge(key,d){
        if(!key.startsWith('piece'))return;
        const item=s.pieces[+key.split('-')[1]];
        move(item,item.x+(d==='ArrowLeft'?-20:d==='ArrowRight'?20:0),item.y+(d==='ArrowUp'?-1:d==='ArrowDown'?1:0)*20);
      },
      drop(key,p,e){
        const [kind,index]=key.split('-');
        const r=root.querySelector('.lit-magnet-board').getBoundingClientRect();
        if(e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top)return false;
        if(kind==='new'){
          if(s.pieces.length===60)return;
          add(pieces()[index]);
        }
        const item=kind==='new'?s.pieces.at(-1):s.pieces[index];
        const area=root.getBoundingClientRect();
        move(item,(area.left+p.x*area.width-r.left)*1000/r.width,
          (area.top+p.y*area.height-r.top)*1000/r.height);
      }
    };
  }

  function sentencebuilder(s,root,bar,message){
    let editing=false,checked=false;
    const words=()=>s.sentence.replace(/[.!?]$/,'').trim().split(' ');
    function display(i){
      const w=words()[i];
      if(!w||i!==0&&s.placed[0]!==i)return w;
      const cap=s.placed[0]===i&&s.capital;
      return (cap?w[0]?.toUpperCase():w[0]?.toLowerCase())+w.slice(1);
    }
    function card(i){
      return `<button type="button" class="lit-word" data-drag="${i}" data-act="word" data-i="${i}" ${swatch(s.order.indexOf(i))}>${escape(display(i))}</button>`;
    }
    function shuffle(){
      const order=words().map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];
      }
      if(order.every((v,i)=>v===i))order.reverse();
      Object.assign(s,{order,placed:[],mark:'',capital:false});
    }
    function indexAt(e){
      const cards=[...root.querySelectorAll('.lit-line [data-drag]')];
      return cards.find(b=>{
        const r=b.getBoundingClientRect();
        return e.clientY<r.top||(e.clientY<=r.bottom&&e.clientX<r.left+r.width/2);
      });
    }
    function instruction(){
      if(!checked)return '';
      const attempt=s.placed.map(display).join(' ')+s.mark;
      if(attempt===s.sentence)return 'That matches!';
      if(s.placed.map(display).join(' ').toLowerCase()===words().join(' ').toLowerCase())return 'Check capitals and punctuation';
      return 'Try a different word order';
    }
    return {
      view(){
        if(editing)return `<div class="lit-editor"><label>Practice Sentence<textarea maxlength="112" rows="3">${escape(s.sentence)}</textarea></label><div class="lit-note" role="status">Enter up to 14 words</div></div>`;
        return `<div class="lit-sentence" style="--word-size:${s.sentence.length>60?3.1:s.sentence.length>35?4:4.7}cqw">
          <div class="lit-line">${s.placed.map(i=>card(i)).join('')}${s.mark?'<b>'+s.mark+'</b>':''}</div>
          <div class="lit-marks">${['Aa','.','?','!'].map((v,i)=>`<button type="button" data-act="mark" data-i="${i}" aria-label="${i?v:'Capitalize First Word'}" aria-pressed="${i?s.mark===v:s.capital}">${v}</button>`).join('')}</div>
          <div class="lit-bank">${s.order.filter(i=>!s.placed.includes(i)).map(i=>card(i)).join('')}</div>
          <div role="status" class="lit-note">${instruction()}</div></div>`;
      },
      controls:()=>editing?button('cancel','Cancel','Cancel')+button('apply','Use Sentence','Use Sentence'):
        button('edit','Edit Sentence')+button('mix','Shuffle Words')+button('check','Check Sentence','Check')+button('reset','Start Over'),
      ready(){if(editing)root.querySelector('textarea').select()},
      close(){if(editing){editing=false;return true}},
      act(k,i){
        checked=k==='check';
        if(k==='edit')editing=true;
        if(k==='cancel')editing=false;
        if(k==='apply'){
          const value=root.querySelector('textarea').value.normalize('NFKC').trim().replace(/\s+/g,' ');
          if(!/[a-z]/i.test(value)||value.length>112||value.split(' ').length>14||value.split(' ').some(w=>w.length>24)){
            message('Use 1–14 words, up to 24 letters each');return false;
          }
          s.sentence=value;editing=false;shuffle();
        }
        if(k==='mix')shuffle();
        if(k==='reset')Object.assign(s,{placed:[],mark:'',capital:false});
        if(k==='word')s.placed=s.placed.includes(i)?s.placed.filter(v=>v!==i):[...s.placed,i];
        if(k==='mark'){
          if(!i)s.capital=!s.capital;
          else s.mark=s.mark==='.?!'[i-1]?'':'.?!'[i-1];
        }
      },
      drag(k,e){
        root.querySelector('.lit-insert')?.classList.remove('lit-insert');
        indexAt(e)?.classList.add('lit-insert');
      },
      cancelDrag(){root.querySelector('.lit-insert')?.classList.remove('lit-insert')},
      drop(k,p,e){
        const i=+k,next=indexAt(e);
        if(next?.dataset.drag===k)return;
        checked=false;
        s.placed=s.placed.filter(v=>v!==i);
        if(e.clientY>=root.querySelector('.lit-bank').getBoundingClientRect().top)return;
        const index=next?s.placed.indexOf(+next.dataset.drag):s.placed.length;
        s.placed.splice(index,0,i);
      },
      nudge(k,d){
        const i=s.placed.indexOf(+k);
        if(i<0)return;
        const j=clamp(i+(d==='ArrowLeft'?-1:1),0,s.placed.length-1);
        [s.placed[i],s.placed[j]]=[s.placed[j],s.placed[i]];
        checked=false;
      }
    };
  }
  // Capitalized letters in each exemplar mark the spelling of the target sound.
  const wall=[
    ['Short Vowels','a:ă:Apple:Ant e:ĕ:Egg:bEd i:ĭ:Ink:fIsh o:ŏ:Ox:pOt u:ŭ:Umbrella:sUn'],
    ['Long Vowels','a_e:ā:cAkE:gAmE ai:ā:rAIn:sAIl ay:ā:dAY:plAY ee:ē:trEE:shEEp ea:ē:lEAf:bEAn i_e:ī:kItE:bIkE igh:ī:lIGHt:nIGHt o_e:ō:rOsE:hOmE oa:ō:bOAt:gOAt u_e:ū:cUbE:mUlE'],
    ['Consonants','b:b:Bat:Ball c:k:Cat:Cup d:d:Dog:Duck f:f:Fan:Fox g:g:Goat:Gift h:h:Hat:Hen j:j:Jam:Jet k:k:Key:Kite l:l:Lip:Leaf m:m:Map:Moon n:n:Nest:Net p:p:Pen:Pig qu:kw:QUeen:QUilt r:r:Run:Red s:s:Sun:Sand t:t:Top:Tent v:v:Van:Vest w:w:Web:Wind x:ks:boX:foX y:y:Yes:Yak z:z:Zip:Zoo'],
    ['Digraphs','sh:sh:SHip:fiSH ch:ch:CHin:lunCH th:θ:THin:baTH th:ð:THis:THat wh:w:WHale:WHeel ph:f:PHone:graPH ck:k:duCK:soCK ng:ng:riNG:soNG'],
    ['Blends','bl:bl:BLue:BLack br:br:BRush:BRick cl:cl:CLap:CLoud cr:cr:CRab:CRow dr:dr:DRum:DRess fl:fl:FLag:FLy fr:fr:FRog:FRuit gl:gl:GLue:GLass gr:gr:GRape:GRass pl:pl:PLant:PLum pr:pr:PRize:PRint sk:sk:SKip:SKin sl:sl:SLed:SLide sm:sm:SMile:SMall sn:sn:SNake:SNail sp:sp:SPoon:SPot st:st:STar:STop sw:sw:SWim:SWan tr:tr:TRee:TRain'],
    ['More Vowels','ar:ar:cAR:stAR er:er:hER:fERn ir:er:bIRd:shIRt or:or:fORk:cORn ur:er:tURn:nURse oi:oi:cOIn:bOIl oy:oi:tOY:bOY ou:ow:clOUd:mOUth ow:ow:cOW:hOW oo:uː:mOOn:fOOd oo:ʊ:bOOk:fOOt']
  ].map(([name,entries])=>[name,entries.split(' ').map(v=>v.split(':'))]);
  const marked=word=>word.replace(/[A-Z]+/g,s=>'<em>'+s.toLowerCase()+'</em>');
  function phonicsboard(s){
    const list=()=>wall[s.group][1];
    const entry=()=>list()[s.sound]||list()[0];
    return {
      view(){
        const [letters,sound,a,b]=entry(),items=list();
        const cols=items.length===5?5:items.length<=8?4:items.length<=10?5:items.length<=12?6:7;
        return `<div class="lit-focus" ${swatch(s.group)}>
          <strong>${letters}</strong><div><b>/${sound}/</b><span>${marked(a)} · ${marked(b)}</span></div>
        </div><div class="lit-wall" style="--cols:${cols};--rows:${Math.ceil(items.length/cols)}">
          ${items.map(([letters,,word],i)=>`<button type="button" class="lit-phoneme" data-act="pick" data-i="${i}" aria-pressed="${entry()===items[i]}" ${swatch(s.group)}><b>${letters}</b><small>${word.toLowerCase()}</small></button>`).join('')}
        </div><div class="lit-note" role="status"></div>`;
      },
      preview:i=>'<b style="font-size:1.35em;color:var(--lit-'+i+')">'+['ă','ā','b','sh','bl','ar'][i]+'</b>',
      controls:()=>select('group','Sound Group',wall.map(v=>v[0]),s.group),
      act(k,i){if(k==='group'){s.group=i;s.sound=0}else s.sound=i},
    };
  }

  const families=[
    'at c b f h m p r s fl ch','an f c m p r t v pl','ap m c n t g s cl tr','ag b r t w dr fl sn',
    'ack b p r s t bl cr sn','am j h r y cl sl','ake c b l m r t sn','ell b f s t w sh sm',
    'en h p t m d wh','et n p j l s v w','ed b f l r w sh','ig p b d f w tw',
    'in p b f t w gr sk sp','ip l d h r s z ch sh','it s b f h k p w kn','ick k l p s t br ch qu',
    'ine l f m n p sh sp','og d f h j l fr','op h m p t ch dr st','ot p c d g h n sp',
    'ock r d l s bl cl kn','ug b d h j m r t pl','un s b f r sp','ut n b c h sh',
    'ump j b h l p d st','ight l f m n r s t br','ay d b h m p r s pl','oo z b m t'
  ].map(row=>row.split(' '));
  function wordfamilies(s){
    const family=()=>families[s.family]||families[0];
    const beginning=()=>family()[s.onset+1]||family()[1];
    return {
      view(){
        const [end,...starts]=family();
        return `<div class="lit-rime" aria-live="polite"><strong>${beginning()}</strong><b>${end}</b></div>
          <div class="lit-onsets">${chips(starts,starts.indexOf(beginning()),'swap')}</div>
          <div class="lit-note" role="status"></div>`;
      },
      controls:()=>select('family','Word Ending',families.map(v=>'–'+v[0]),s.family)+button('back','Previous Word')+button('next','Next Word')+listen(),
      act(k,i){
        if(k==='family'){s.family=i;s.onset=0}
        else if(k==='swap')s.onset=i;
        else{const count=family().length-1;s.onset=(s.onset+count+(k==='next'?1:-1))%count}
      },
      sound:()=>beginning()+family()[0]
    };
  }

  // Common classroom words, irregular endings and vowel groups. The fallback
  // is an editable suggestion, since English spelling alone can be ambiguous.
  const examples=`but-ter-fly rain-bow ba-na-na el-e-phant pen-cil sun-shine class-room bas-ket-ball
    an-i-mal al-li-ga-tor croc-o-dile ta-ble ap-ple ap-ple-sauce or-ange peo-ple puz-zle
    win-dow gi-raffe ti-ger ze-bra li-on mon-key fish-er-man jel-ly-fish din-o-saur
    hun-gry com-pu-ter key-board lap-top tel-e-phone tel-e-vi-sion wa-ter wa-ter-mel-on
    spi-der cat-er-pil-lar ad-ven-ture sci-ence li-brar-y choc-o-late fam-i-ly
    beau-ti-ful to-geth-er e-lec-tric e-lec-tric-i-ty un-der-stand in-de-pen-dent
    in-de-pen-dence ed-u-ca-tion math-e-mat-ics pho-nics pho-to-syn-the-sis syl-la-ble
    syl-la-bles kin-der-gar-ten pur-ple yel-low col-or pic-ture teach-er teach-ers
    stu-dent stu-dents read-ing writ-ing learn-ing play-ing play-ground foot-ball
    base-ball swim-ming sing-ing walk-ing run-ning hope-ful some-thing noth-ing
    fire hour our one two three four five eight nine twelve school house horse mouse
    great does were have made said give make laugh bread blue world girl smile please
    peach hap-py hap-pi-ness rab-bit kit-ten pup-py tur-tle dol-phin pen-guin
    flow-er tow-er show-er pow-er ti-ny gen-tle lit-tle dan-ger dan-ger-ous
    de-li-cious fa-vor-ite veg-e-ta-ble po-ta-to to-ma-to e-nor-mous
    hel-lo morn-ing af-ter-noon yes-ter-day to-day to-mor-row ex-cit-ed
    mag-ic book-shelf pump-kin car-rot sand-wich lem-on can-dy cook-ie
    moun-tain o-cean is-land air-plane train rock-et pi-an-o mu-sic
    dic-tion-ar-y sta-tion na-tion cre-a-tive cre-ate gi-ant qui-et
    lis-ten ex-am-ple dif-fer-ent ev-er-y ev-ery-one pret-ty
    friend friends friend-ship knowl-edge pur-pose eas-y pea-nut
    re-mem-ber won-der-ful bril-liant break-fast a-bout a-way a-gain
    con-ver-sa-tion im-ag-i-na-tion and air earth book climb time word words`;
  function boundaries(marked){
    let i=0;return marked.split('-').slice(0,-1).map(v=>i+=v.length);
  }
  const lexicon=new Map(examples.split(/\s+/).map(word=>[word.replaceAll('-',''),boundaries(word)]));
  function suggest(input){
    const word=input.toLowerCase();
    if(lexicon.has(word))return lexicon.get(word).slice();
    if(word.length<4)return [];
    const groups=[...word.matchAll(/[aeiouy]+/g)].filter(m=>m.index!==0||m[0]!=='y');
    const last=groups.at(-1);
    if(groups.length>1&&last[0]==='e'&&(
      (word.endsWith('e')&&!/[^aeiouy]le$/.test(word))||
      (/[^td]ed$/.test(word)&&last.index===word.length-2)||
      (/[^sxzch]es$/.test(word)&&last.index===word.length-2)))groups.pop();
    return groups.slice(1).map((g,i)=>{
      const from=groups[i].index+groups[i][0].length;
      const sep=word.slice(from,g.index);
      if(i===groups.length-2&&/[^aeiouy]le$/.test(word))return Math.max(from,g.index-2);
      if(!sep.length)return g.index;
      const onset=sep.match(/(str|shr|thr|spr|scr|spl|ch|sh|th|ph|wh|br|cr|dr|fr|gr|pr|tr|bl|cl|fl|gl|pl|sl|st|sk|sp|.)$/);
      return g.index-onset[0].length;
    });
  }
  function syllablesplitter(s,root,bar,message){
    let editing=false,beat=-1;
    const splits=()=>s.cuts??suggest(s.word);
    const parts=()=>{
      const stops=[0,...splits(),s.word.length];
      return stops.slice(1).map((end,i)=>s.word.slice(stops[i],end));
    };
    return {
      view(){
        if(editing)return `<div class="lit-editor"><label>Practice Word<input aria-label="Practice Word" maxlength="55" value="${escape(s.word)}" spellcheck="false"></label><div class="lit-note" role="status">Add hyphens for custom breaks</div></div>`;
        const groups=parts(),cuts=splits();
        return `<div class="lit-split" style="--letters:${s.word.length};--groups:${groups.length}">
          <div class="lit-spelling">${[...s.word].map((l,i)=>`<span>${l}</span>${i===s.word.length-1?'':`<button type="button" aria-label="Split after letter ${i+1}" aria-pressed="${cuts.includes(i+1)}" data-act="cut" data-i="${i+1}"></button>`}`).join('')}</div>
          <div class="lit-chunks" aria-live="polite">${groups.map((v,i)=>`<button type="button" class="lit-chip" data-act="beat" data-i="${i}" aria-pressed="${beat===i}" ${swatch(i)}>${v}</button>`).join('')}</div>
          <strong>${groups.length} syllable${groups.length===1?'':'s'}</strong>
          <div class="lit-note" role="status"></div></div>`;
      },
      controls:()=>editing?button('cancel','Cancel','Cancel')+button('apply','Split Word','Split Word'):
        button('edit','Edit Word',icon('edit')+'Word')+button('next','Highlight Next Syllable','Step')+button('reset','Restore Suggested Breaks'),
      ready(){if(editing)root.querySelector('input').select()},
      close(){if(editing){editing=false;return true}},
      act(k,i){
        if(k==='beat'){beat=beat===i?-1:i;return}
        if(k==='next'){beat=(beat+1)%parts().length;return}
        beat=-1;
        if(k==='edit')editing=true;
        if(k==='cancel')editing=false;
        if(k==='apply'){
          const value=root.querySelector('input').value.trim();
          if(!/^[a-z]+(-[a-z]+)*$/i.test(value)||value.replaceAll('-','').length>28){
            message('Enter one word of up to 28 letters');return false;
          }
          s.word=value.replaceAll('-','');s.cuts=value.includes('-')?boundaries(value):null;editing=false;
        }
        if(k==='cut'){
          const cuts=splits();
          s.cuts=cuts.includes(i)?cuts.filter(n=>n!==i):[...cuts,i].sort((a,b)=>a-b);
        }
        if(k==='reset')s.cuts=null;
      },
    };
  }

  // Each path is one continuous print stroke. Top line 0, midline 70,
  // baseline 140, descenders 210. Retracing without lifting stays in one path.
  // Sequence reference: University of Iowa, Literacy LIFTER print cards
  // https://irrc.education.uiowa.edu/handwriting-hub
  const strokes={
    A:['M70 0L5 140','M70 0L135 140','M38 70H102'],
    B:['M32 0V140','M32 0H73C128 0 128 70 73 70H32H78C136 70 136 140 78 140H32'],
    C:['M119 24C87 -25 17 -1 17 70S88 165 120 116'],
    D:['M28 0V140','M28 0H57C144 0 144 140 57 140H28'],
    E:['M30 0V140','M30 0H114','M30 70H99','M30 140H114'],
    F:['M30 0V140','M30 0H114','M30 70H99'],
    G:['M117 24C85 -25 15 -1 15 70S123 175 123 78H75'],
    H:['M24 0V140','M116 0V140','M24 70H116'],
    I:['M70 0V140','M31 0H109','M31 140H109'],
    J:['M85 0V94C85 151 20 155 3 111','M40 0H130'],
    K:['M25 0V140','M119 0L25 70L119 140'],
    L:['M31 0V140H113'],
    M:['M2 0V140','M2 0L70 140L138 0V140'],
    N:['M10 0V140','M10 0L130 140V0'],
    O:['M118 21A68 70 0 1 0 118 119A68 70 0 0 0 118 21'],
    P:['M30 0V140','M30 0H75C134 0 134 75 75 75H30'],
    Q:['M118 21A68 70 0 1 0 118 119A68 70 0 0 0 118 21','M98 108L134 144'],
    R:['M25 0V140','M25 0H87C145 0 145 70 87 70H25L121 140'],
    S:['M113 21C88 -15 24 -3 24 34C24 77 116 61 116 105C116 145 45 152 20 119'],
    T:['M70 0V140','M14 0H126'],
    U:['M22 0V89C22 157 118 157 118 89V0'],
    V:['M14 0L70 140L126 0'],
    W:['M2 0L35 140L70 0L105 140L138 0'],
    X:['M20 0L120 140','M120 0L20 140'],
    Y:['M18 0L70 70','M122 0L70 70V140'],
    Z:['M21 0H119L21 140H119'],
    a:['M103 86C82 56 35 70 35 105S82 154 103 124V70V140'],
    b:['M37 0V140V88C59 55 105 70 105 105S60 155 37 123'],
    c:['M103 83C81 55 34 72 34 105S81 155 103 127'],
    d:['M103 86C82 56 35 70 35 105S82 154 103 124V70V0V140'],
    e:['M36 105H106C106 58 35 58 35 105C35 141 76 150 100 130'],
    f:['M100 9C78 -10 57 2 57 32V140','M31 70H95'],
    g:['M103 86C82 56 35 70 35 105S82 154 103 124V70V174C103 221 56 219 43 193'],
    h:['M38 0V140V95C54 59 103 60 103 98V140'],
    i:['M70 70V140','M70 36v1'],
    j:['M81 70V175Q81 232 38 202','M81 36v1'],
    k:['M39 0V140','M106 70L39 103L109 140'],
    l:['M70 0V140'],
    m:['M14 70V140V95C22 61 70 59 70 95V140V95C81 59 126 61 126 95V140'],
    n:['M38 70V140V95C54 59 103 60 103 98V140'],
    o:['M94 80A34 35 0 1 0 94 130A34 35 0 0 0 94 80'],
    p:['M37 70V210V88C58 52 105 71 105 105S59 155 37 123'],
    q:['M103 86C82 56 35 70 35 105S82 154 103 124V70V186Q103 225 143 200'],
    r:['M46 70V140V98Q61 49 99 83'],
    s:['M98 79C80 63 43 68 43 87C43 109 97 100 97 122C97 143 57 145 39 130'],
    t:['M70 0V140','M40 70H100'],
    u:['M37 70V112C37 151 85 148 103 116V70V140'],
    v:['M33 70L70 140L107 70'],
    w:['M9 70L41 140L70 70L99 140L131 70'],
    x:['M37 70L103 140','M103 70L37 140'],
    y:['M33 70L70 140','M107 70L33 210'],
    z:['M37 70H103L37 140H103']
  };
  const strokeLabels={o:{0:[118,67]},Q:{1:[78,91]}};
  const colors=['#3475e8','#eb6178','#009e87','#9259d3'];
  function handwritingmodel(s,root,bar){
    const char=()=>s.lower?alphabet[s.letter]:alphabet[s.letter].toUpperCase();
    const paths=()=>strokes[char()];
    let frame=0,last=0,position=paths().length,until=position;
    let lengths=[];
    function measure(){
      lengths=Array.from(root.querySelectorAll('.lit-stroke'),p=>p.getTotalLength());
    }
    const playLabel=()=>frame?'Pause':'Play';
    function sync(){
      const b=bar.querySelector('[data-act="play"]');
      b.innerHTML=icon(frame?'pause':'play');
      b.title=playLabel();b.setAttribute('aria-label',playLabel());
    }
    function show(){
      const tip=root.querySelector('.lit-tip');
      let active=false;
      root.querySelectorAll('.lit-stroke').forEach((el,i)=>{
        const amount=clamp(position-i,0,1);
        el.style.strokeDashoffset=1-amount;
        el.style.opacity=amount>0?1:0;
        if(i===Math.floor(position)&&position<until){
          active=true;
          const pt=el.getPointAtLength(lengths[i]*amount);
          tip.setAttribute('cx',pt.x);tip.setAttribute('cy',pt.y);
          tip.setAttribute('fill',colors[i]);
        }
      });
      tip.style.opacity=active?1:0;
    }
    function tick(now){
      if(now<last){frame=requestAnimationFrame(tick);return}
      const i=Math.floor(position);
      const duration=clamp(lengths[i]*5.6,230,2900)*(s.slow?2:1);
      position=Math.min(until,position+clamp(now-last,0,65)/duration);
      last=now;
      if(position<until&&Math.floor(position)>i){position=i+1;last+=160}
      show();
      if(position<until){
        frame=requestAnimationFrame(tick);
      }
      else{frame=0;sync()}
    }
    function stop(){
      cancelAnimationFrame(frame);frame=0;
      if(bar.querySelector('[data-act="play"]'))sync();
    }
    function play(single=false){
      if(frame){
        stop();
        if(!single)return;
        position=Math.ceil(position);
      }
      if(position>=paths().length)position=0;
      until=single?Math.floor(position)+1:paths().length;
      last=performance.now();show();frame=requestAnimationFrame(tick);sync();
    }
    return {
      stop,
      ready:measure,
      view(){
        const d=paths();
        return `<svg class="lit-script" viewBox="-135 -35 410 265" aria-label="Print ${char()} in ${d.length} strokes" role="img">
          <path d="M-125 0H265 M-125 210H265" stroke="#a9c8ef" stroke-width="2"/>
          <path d="M-125 70H265" stroke="#a9c8ef" stroke-dasharray="7 6" stroke-width="2"/>
          <path d="M-125 140H265" stroke="#ef94a3" stroke-width="2"/>
          <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="11">
            ${d.map(path=>`<path d="${path}" stroke="#a8b9d549"/>`).join('')}
            ${d.map((path,i)=>`<path class="lit-stroke" d="${path}" stroke="${colors[i]}" pathLength="1" stroke-dasharray="1 1"/>`).join('')}
          </g>
          ${d.map((path,i)=>{
            const [x,y]=path.slice(1).match(/^\d+ \d+/)[0].split(' ').map(Number);
            const same=i>0&&d[0].startsWith('M'+x+' '+y);
            const [cx,cy]=strokeLabels[char()]?.[i]??[x+(same||x>=96?24:-24),y-13];
            return `<g transform="translate(${cx} ${cy})"><circle r="11" fill="${colors[i]}"/><text text-anchor="middle" y="4.5" font-size="13" fill="white" font-weight="800">${i+1}</text></g>`;
          }).join('')}
          <circle class="lit-tip" opacity="0" r="8" stroke="white" stroke-width="3"/>
        </svg>`;
      },
      controls:()=>select('letter','Letter',[...alphabet].map(c=>c.toUpperCase()+' '+c),s.letter)+
        button('case','Change Case',s.lower?'ABC':'abc')+button('play','Play')+button('step','Show Next Stroke','Step')+
        button('speed','Playback Speed',s.slow?'½×':'1×'),
      act(k,i){
        if(k==='play'){play();return false}
        if(k==='speed'){
          s.slow=!s.slow;bar.querySelector('[data-act="speed"]').textContent=s.slow?'½×':'1×';return false;
        }
        if(k==='step'){play(true);return false}
        stop();
        if(k==='letter')s.letter=i;
        if(k==='case')s.lower=!s.lower;
        position=paths().length;
      }
    };
  }
  window.TeacherTilesLiteracy={
    setup:(tile,type)=>build(tile,type,null,true),
    render:(tile,type,data)=>build(tile,type,data,false)
  };
})();
