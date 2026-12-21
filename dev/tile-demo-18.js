(()=>{'use strict';
  let layer,swing,swingAnimation;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stopSwing(){swingAnimation?.cancel();swingAnimation=null;swing?.remove();swing=null;document.documentElement.classList.remove('is-pickaxe-swinging')}
  function clear(){stopSwing();for(const node of layer?.children||[])for(const animation of node.getAnimations())animation.cancel();layer?.replaceChildren()}
  function swingPickaxe(event,id){
    stopSwing();
    swing=document.createElement('img');swing.className='pickaxe-click-swing';swing.alt='';
    swing.src=new URL(`assets/cursors/runtime/${id}-normal.png?v=20260928-unified`,document.baseURI).href;
    Object.assign(swing.style,{left:`${event.clientX-2}px`,top:`${event.clientY-18}px`});
    (document.fullscreenElement||document.body).append(swing);
    document.documentElement.classList.add('is-pickaxe-swinging');
    const animation=swing.animate([{transform:'rotate(0deg)'},{transform:'rotate(14deg)',offset:.35},{transform:'rotate(-5deg)',offset:.65},{transform:'rotate(0deg)'}],{duration:180,easing:'ease-out'});
    swingAnimation=animation;animation.finished.then(()=>{if(swingAnimation===animation)stopSwing()}).catch(()=>{});
  }
  document.addEventListener('pointermove',event=>{if(swing)Object.assign(swing.style,{left:`${event.clientX-2}px`,top:`${event.clientY-18}px`})},{passive:true});
  window.addEventListener('blur',clear);
  function burst(event,kind){
    const id=document.body.dataset.appCursor||'';
    if(!id.startsWith('pickaxe-')||reduced.matches||document.hidden||event.pointerType==='touch')return;
    swingPickaxe(event,id);
    if(!layer){layer=document.createElement('div');layer.className='cursor-particles';layer.setAttribute('aria-hidden','true');document.body.append(layer)}
    const color=window.TeacherTilesCursorPacks?.find(pack=>pack.id==='pickaxe')?.cursors.find(cursor=>cursor.id===id)?.color||'#efc35f';
    const count=kind==='double'?18:kind==='right'?12:kind==='middle'?6:8;
    while(layer.childElementCount+count>72){const oldest=layer.firstElementChild;for(const animation of oldest.getAnimations())animation.cancel();oldest.remove()}
    for(let i=0;i<count;i++){
      const spark=document.createElement('i');spark.className=`cursor-particle cursor-particle--${kind}`;
      const angle=kind==='left'?Math.PI+(i/(count-1))*Math.PI:2*Math.PI*i/count;
      const distance=(kind==='double'?42:kind==='right'?30:22)+Math.random()*14;
      const size=kind==='middle'?8:kind==='right'?3:3+Math.random()*3;
      Object.assign(spark.style,{left:`${event.clientX}px`,top:`${event.clientY}px`,width:`${size}px`,height:`${size}px`,color,background:kind==='middle'?'transparent':i%3===0?'#af8150':color});
      layer.append(spark);
      const animation=spark.animate([
        {transform:'translate(-50%,-50%) scale(.6)',opacity:1},
        {transform:`translate(calc(-50% + ${Math.cos(angle)*distance}px),calc(-50% + ${Math.sin(angle)*distance+(kind==='left'?18:0)}px)) rotate(${90+i*37}deg) scale(.2)`,opacity:0}
      ],{duration:kind==='double'?520:380,easing:'cubic-bezier(.1,.6,.3,1)'});
      animation.finished.catch(()=>{}).finally(()=>spark.remove());
    }
  }
  document.addEventListener('pointerdown',event=>{if(event.button<=2)burst(event,event.button===2?'right':event.button===1?'middle':'left')},{capture:true,passive:true});
  document.addEventListener('dblclick',event=>burst(event,'double'),{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('teachertiles:cursorchange',clear);
  reduced.addEventListener('change',clear);
})();

;
(() => {
 const escape=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function sanitize(value){const template=document.createElement('template');template.innerHTML=String(value||'').slice(0,30000);const walk=n=>{if(n.nodeType===3)return escape(n.textContent);if(n.nodeType!==1)return '';if(['SCRIPT','STYLE','IFRAME','OBJECT'].includes(n.tagName))return '';let inner=[...n.childNodes].map(walk).join('');if(n.tagName==='SPAN'){if(n.style.fontWeight==='bold'||Number(n.style.fontWeight)>=600)inner='<strong>'+inner+'</strong>';if(n.style.fontStyle==='italic')inner='<em>'+inner+'</em>';if(n.style.textDecorationLine.includes('underline'))inner='<u>'+inner+'</u>';}const tag={B:'strong',STRONG:'strong',I:'em',EM:'em',U:'u',P:'div',DIV:'div',BR:'br'}[n.tagName];return tag?tag==='br'?'<br>':`<${tag}>${inner}</${tag}>`:inner};return [...template.content.childNodes].map(walk).join('')}
 function html(block){return block.descriptionHtml?sanitize(block.descriptionHtml):escape(block.description).replace(/\n/g,'<br>')}
 function editor(input){const toolbar=document.createElement('div'),area=document.createElement('div');toolbar.className='planner-notes-toolbar';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','Lesson text formatting');area.className='planner-notes-input';area.contentEditable='true';area.setAttribute('role','textbox');area.setAttribute('aria-label','Plans and Notes');area.setAttribute('aria-multiline','true');area.dataset.placeholder=input.placeholder;input.hidden=true;input.before(toolbar,area);
  const sync=()=>{input.value=area.innerText.slice(0,4000);input.dispatchEvent(new Event('input',{bubbles:true}));for(const b of toolbar.children)b.setAttribute('aria-pressed',String(document.queryCommandState(b.dataset.command)))};
  for(const [command,label,mark] of [['bold','Bold','<b>B</b>'],['italic','Italic','<i>I</i>'],['underline','Underline','<u>U</u>']]){const b=document.createElement('button');b.type='button';b.dataset.command=command;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=mark;b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{area.focus();document.execCommand(command,false,null);sync()};toolbar.append(b)}
  area.addEventListener('beforeinput',e=>{if(e.inputType.startsWith('insert')&&!e.isComposing&&area.innerText.length-(window.getSelection()?.toString().length||0)+(e.data?.length||1)>4000)e.preventDefault()});
  area.addEventListener('input',()=>{if(area.innerText.length>4000){area.innerText=area.innerText.slice(0,4000)}sync()});area.addEventListener('keyup',sync);area.addEventListener('mouseup',sync);area.addEventListener('paste',e=>{e.preventDefault();const selected=window.getSelection()?.toString().length||0;document.execCommand('insertText',false,e.clipboardData.getData('text/plain').slice(0,4000-area.innerText.length+selected));sync()});area.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['b','i','u'].includes(e.key.toLowerCase())){e.preventDefault();document.execCommand({b:'bold',i:'italic',u:'underline'}[e.key.toLowerCase()]);sync()}});
  return {set:(text,formatted='')=>{area.innerHTML=formatted?sanitize(formatted):escape(text).replace(/\n/g,'<br>');input.value=text||'';},html:()=>sanitize(area.innerHTML),focus:()=>area.focus(),area};
 }
 window.TeacherTilesLessonText={sanitize,html,editor};
})();

;
(function(root){
 'use strict';
 const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const date=s=>new Date(s+'T12:00:00');
 const add=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return key(d)};
 const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(date(s).getTime())&&key(date(s))===s;
 function normalize(value={}){const dates=name=>[...new Set((Array.isArray(value?.[name])?value[name]:[]).filter(valid))].sort().slice(0,6000);const schoolYears={};for(const [year,settings]of Object.entries(value?.schoolYears||{})){if(!/^\d{4}$/.test(year)||+year<1900||+year>2200||!settings)continue;schoolYears[year]={firstDay:valid(settings.firstDay)?settings.firstDay:'',lastDay:valid(settings.lastDay)?settings.lastDay:'',unitEnabled:settings.unitEnabled===true,unitDays:Number.isFinite(settings.unitDays)?Math.max(0,Math.min(366,Math.trunc(settings.unitDays))):0};}return {schoolYears,offDates:dates('offDates'),teachingDates:dates('teachingDates'),holidayYears:[...new Set((Array.isArray(value?.holidayYears)?value.holidayYears:[]).filter(y=>Number.isInteger(y)&&y>=1900&&y<=2200))].sort()}}
 const holidayCache=new Map();
 function holidays(year){if(holidayCache.has(year))return holidayCache.get(year);const out={};const fixed=(y,m,d,name)=>{const s=key(new Date(y,m-1,d,12));if(s.startsWith(year+'-'))out[s]=name;const dow=date(s).getDay(),observed=dow===6?add(s,-1):dow===0?add(s,1):s;if(observed!==s&&observed.startsWith(year+'-'))out[observed]=name+' (observed)'};const nth=(m,dow,n,name)=>{let d=new Date(year,m-1,1,12);d.setDate(1+(dow-d.getDay()+7)%7+7*(n-1));out[key(d)]=name};for(const y of [year-1,year,year+1]){fixed(y,1,1,'New Year’s Day');fixed(y,6,19,'Juneteenth');fixed(y,7,4,'Independence Day');fixed(y,11,11,'Veterans Day');fixed(y,12,25,'Christmas Day')}nth(1,1,3,'Martin Luther King Jr. Day');nth(2,1,3,'Presidents’ Day');nth(9,1,1,'Labor Day');nth(10,1,2,'Indigenous Peoples’ / Columbus Day');nth(11,4,4,'Thanksgiving');const memorial=new Date(year,4,31,12);memorial.setDate(31-(memorial.getDay()+6)%7);out[key(memorial)]='Memorial Day';holidayCache.set(year,out);return out}
 function teaching(s,calendar={}){if(!valid(s))return false;if(calendar.offDates?.includes(s))return false;if(calendar.teachingDates?.includes(s))return true;const day=date(s).getDay();return day!==0&&day!==6&&!holidays(Number(s.slice(0,4)))[s]}
 function toggle(calendar,s){const next=normalize(calendar),was=teaching(s,next);next.offDates=next.offDates.filter(d=>d!==s);next.teachingDates=next.teachingDates.filter(d=>d!==s);(was?next.offDates:next.teachingDates).push(s);return normalize(next)}
 function shift(blocks,before,after){before=normalize(before);after=normalize(after);const dates=blocks.map(b=>b.date).filter(valid).sort();if(!dates.length)return {blocks:blocks.map(b=>({...b})),moves:[]};const last=dates.at(-1),occupied=new Set(dates);const candidates=new Set(after.offDates);for(const y of after.holidayYears)Object.keys(holidays(y)).forEach(d=>candidates.add(d));before.teachingDates.filter(d=>!after.teachingDates.includes(d)).forEach(d=>candidates.add(d));const closed=[...candidates].filter(d=>d<=last&&(teaching(d,before)||occupied.has(d))&&!teaching(d,after)&&teaching(d,before)!==teaching(d,after)).sort();if(!closed.length)return {blocks:blocks.map(b=>({...b})),moves:[]};
 const first=closed[0];if((date(last)-date(first))/86400000>36525)throw Error('Choose a calendar change closer to your lesson dates.');
 let target=first;const mapping=new Map();for(let source=first;source<=last;source=add(source,1)){if(!teaching(source,before)&&!occupied.has(source))continue;let attempts=0;while(!teaching(target,after)){target=add(target,1);if(++attempts>36600)throw Error('No available teaching days were found.')}mapping.set(source,target);target=add(target,1)}
 const moves=[];const next=blocks.map(block=>{const to=mapping.get(block.date);if(!to||to===block.date)return {...block};moves.push({id:block.id,label:block.label,from:block.date,to});return {...block,date:to}});return {blocks:next,moves};
 }
 function shiftAll(blocks,calendar,direction){
  direction=direction<0?-1:1;const dates=[...new Set(blocks.map(b=>b.date).filter(valid))].sort();if(direction<0)dates.reverse();const mapping=new Map();let previous=null;
  for(const source of dates){let target=add(source,direction);if(previous&&(direction>0?target<=previous:target>=previous))target=add(previous,direction);let attempts=0;while(!teaching(target,calendar)){target=add(target,direction);if(++attempts>36600)throw Error('No available teaching days were found.')}mapping.set(source,target);previous=target;}
  const moves=[];return {blocks:blocks.map(b=>{const to=mapping.get(b.date);if(!to)return {...b};moves.push({id:b.id,label:b.label,from:b.date,to});return {...b,date:to}}),moves};
 }
 const cycles=new WeakMap();
 function validateSchoolYears(calendar){const ranges=[];for(const [year,v]of Object.entries(calendar.schoolYears||{})){if(!v.firstDay&&!v.lastDay){if(v.unitEnabled&&v.unitDays>0)throw Error('Set the First and Last Day of School for '+year+'.');continue;}if(!valid(v.firstDay)||!valid(v.lastDay))throw Error('Set both school dates for '+year+'.');if(v.firstDay.slice(0,4)!==year||v.lastDay<v.firstDay||+v.lastDay.slice(0,4)>+year+1)throw Error('The school year must start in '+year+' and end on or after it, no later than the following year.');ranges.push(v);}ranges.sort((a,b)=>a.firstDay.localeCompare(b.firstDay));for(let i=1;i<ranges.length;i++)if(ranges[i].firstDay<=ranges[i-1].lastDay)throw Error('School-year date ranges cannot overlap.');return calendar;}
 function unitDay(s,calendar={}){
  if(!valid(s))return 0;const range=Object.values(calendar.schoolYears||{}).find(v=>v.unitEnabled&&v.unitDays>0&&valid(v.firstDay)&&valid(v.lastDay)&&v.firstDay<=s&&s<=v.lastDay);
  if(!range||date(range.lastDay)-date(range.firstDay)>732*86400000)return 0;
  let cache=cycles.get(calendar);if(!cache){cache=new Map();cycles.set(calendar,cache);}const token=range.firstDay+':'+range.lastDay+':'+range.unitDays;
  if(!cache.has(token)){const days=new Map();let count=0;for(let d=range.firstDay;d<=range.lastDay;d=add(d,1))if(teaching(d,calendar)){days.set(d,(count++%range.unitDays)+1);}cache.set(token,days);}return cache.get(token).get(s)||0;
 }
 const api={key,date,add,valid,normalize,holidays,teaching,toggle,shift,shiftAll,unitDay,validateSchoolYears};root.TeacherTilesTeachingCalendar=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);

;
(function(root){
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function documentHtml({planner,blocks,start,mode='day',paper='Letter',includeWeekends=false,schedule=[],font='Arial'}){
 const fontName=['Arial','Calibri','Georgia','Verdana','Trebuchet MS','Times New Roman','Courier New'].includes(font)?font:'Arial';
 const C=root.TeacherTilesTeachingCalendar;if(!C.valid(start))throw Error('Choose a valid print date.');let first=start;if(mode==='week'){const dow=C.date(start).getDay();first=C.add(start,dow===0?-6:1-dow)}const days=Array.from({length:mode==='week'?(includeWeekends?7:5):1},(_,i)=>C.add(first,i));const fmt=s=>C.date(s).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});const colors={sun:'#e4af31',sky:'#5ca7e8',mint:'#61bf9a',coral:'#ee7b68',grape:'#a883dc',rose:'#dc79a6',ocean:'#397db9',slate:'#718096'};let total=0;
 const lesson=b=>`<article class="lesson" style="--accent:${colors[b.color]||colors.sky}"><div class="time">${esc(b.start)}<span>—</span>${esc(b.end)}</div><div><h3>${esc(b.label)}</h3>${b.description?`<div class="notes">${root.TeacherTilesLessonText?root.TeacherTilesLessonText.html(b):esc(b.description)}</div>`:'<p class="empty">No lesson notes.</p>'}</div></article>`;
 const content=days.map(day=>{const items=blocks.filter(b=>b.date===day).sort((a,b)=>a.start.localeCompare(b.start));total+=items.length;const weekday=C.date(day).getDay();const sections=C.teaching(day,planner.calendar)?schedule.filter(s=>s.repeat==='weekly'?s.weekday===weekday:weekday>=1&&weekday<=5).sort((a,b)=>a.start.localeCompare(b.start)):[];
 const assigned=new Map(sections.map(s=>[s.id,[]])),outside=[];for(const item of items){const owner=sections.find(s=>s.id===item.scheduleId)||sections.find(s=>item.start>=s.start&&item.end<=s.end);if(owner)assigned.get(owner.id).push(item);else outside.push(item)}
 const grouped=sections.map(s=>`<section class="schedule-section"><header class="schedule-heading"><h3>${esc(s.label)}</h3><span>${esc(s.start)} – ${esc(s.end)}</span></header>${assigned.get(s.id).map(lesson).join('')||'<p class="no-plans">No lessons scheduled in this block.</p>'}</section>`).join('');
 return `<section class="day"><header><span>${esc(C.date(day).toLocaleDateString(undefined,{weekday:'short'}))}${C.unitDay(day,planner.calendar)?'<b class="unit-day">Day '+C.unitDay(day,planner.calendar)+'</b>':''}</span><div><h2>${esc(fmt(day))}</h2><small>${C.teaching(day,planner.calendar)?`${items.length} lesson${items.length===1?'':'s'}`:'Non-Teaching Day'}</small></div></header>${grouped}${outside.length?(sections.length?'<h3 class="additional-heading">Additional Lessons</h3>':'')+outside.map(lesson).join(''):''}${!items.length&&!sections.length?'<p class="no-plans">No lessons scheduled.</p>':''}</section>`}).join('');
 return `<!doctype html><html><head><meta charset="utf-8"><title></title><style>:root{--print-font:'${fontName}'}@page{size:${paper==='A4'?'A4':'Letter'} portrait;margin:0}*{box-sizing:border-box}body{margin:0;background:#fff;color:#263444;font:14px/1.55 var(--print-font),Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{max-width:850px;margin:auto;padding:34px}.masthead{border-bottom:3px solid #8ca9a1;padding-bottom:22px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:end;gap:20px}.eyebrow{font-size:10px;font-weight:750;letter-spacing:.17em;text-transform:uppercase;color:#56796f}h1{font:650 29px/1.16 var(--print-font),Arial,sans-serif;letter-spacing:-.04em;margin:8px 0}.range{color:#657381;font-size:12px}.summary{text-align:right;color:#56796f;font-size:12px;white-space:nowrap}.day{margin:0 0 28px}.day>header{display:flex;align-items:center;gap:13px;background:#f0f5f3;border-radius:10px;padding:12px 16px;margin-bottom:12px;break-after:avoid}.day>header>span{font-size:11px;font-weight:800;text-transform:uppercase;border-right:1px solid #cddbd6;padding-right:13px}.day h2{font-size:17px;margin:0;line-height:1.3}.day small{font-size:11px;color:#6d7d77}.lesson{display:grid;grid-template-columns:78px minmax(0,1fr);gap:18px;padding:14px 0;border-bottom:1px solid #e3e9ec;break-inside:auto}.time{font-size:12px;font-variant-numeric:tabular-nums;border-left:3px solid var(--accent);padding-left:12px;color:#64727e}.time span{display:block;font-size:10px}.lesson h3{margin:0 0 6px;font-size:16px;break-after:avoid}.lesson p,.lesson .notes{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;orphans:3;widows:3}.schedule-section{margin:16px 0}.schedule-heading{display:flex;justify-content:space-between;gap:16px;align-items:baseline;border-bottom:2px solid #c8d6d0;padding:8px 0;break-after:avoid}.schedule-heading h3,.additional-heading{font-size:15px;margin:0;color:#456458}.schedule-heading span{font-size:12px;color:#63786e;white-space:nowrap}.empty,.no-plans{color:#80908e;font-size:12px}.no-plans{padding:14px}.footer{font-size:10px;letter-spacing:.06em;color:#7d8b87;border-top:1px solid #dfe7e3;padding-top:14px}.print-frame{width:100%;border-collapse:collapse}.print-frame>thead,.print-frame>tfoot{display:none}.print-frame td{padding:0}.unit-day{display:block;margin-top:5px;text-transform:none;color:#477ab9}.print-editable{white-space:pre-wrap}@media screen{.print-editable:hover{outline:1px dashed #8ca9c3;outline-offset:3px;cursor:text}.print-editable[contenteditable=true]{outline:2px solid #477ab9;outline-offset:4px}}@media print{.print-frame>thead{display:table-header-group}.print-frame>tfoot{display:table-footer-group}.print-frame .page-space{height:16mm}.print-frame .page-content{padding:0 15mm}.print-editable{outline:none!important}.page{padding:0;max-width:none}.day>header{break-inside:avoid}.lesson h3{break-after:avoid}}@media screen{body{background:#edf0f2}.page{margin:16px auto;background:white;box-shadow:0 4px 18px #26344414;min-height:90vh}}</style></head><body><table class="print-frame" role="presentation"><thead><tr><td class="page-space"></td></tr></thead><tbody><tr><td class="page-content"><main class="page"><header class="masthead"><div><h1>${esc(planner.name)}</h1><div class="range">${esc(fmt(days[0]))}${days.length>1?' – '+esc(fmt(days.at(-1))):''} · ${esc(first.slice(0,4))}</div></div><div class="summary">${total} lesson${total===1?'':'s'}<br>${days.length} ${days.length===1?'day':'days'}</div></header>${content}<footer class="footer">TEACHERTILES · ${esc(planner.name)}</footer></main></td></tr></tbody><tfoot><tr><td class="page-space"></td></tr></tfoot></table></body></html>`;
 }
 root.TeacherTilesPlannerPrint={documentHtml};if(typeof module!=='undefined')module.exports={documentHtml};
})(typeof window==='undefined'?globalThis:window);

;
(() => {
 const C=window.TeacherTilesTeachingCalendar,el=(tag,cls='',text)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const icons={print:'<rect x="6" y="3" width="12" height="6" rx="1"/><path d="M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/>'};
 const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
 function button(text,fn,cls=''){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
 function dialog(title,cls){const d=el('dialog','planner-tool-dialog '+cls),h=el('header'),t=el('h2','',title),x=button('×',()=>d.close(),'planner-tool-close');x.setAttribute('aria-label','Close '+title);h.append(t,x);d.append(h);d.setAttribute('aria-label',title);d.addEventListener('keydown',e=>e.stopPropagation());document.body.append(d);return d}
 window.setupPlannerBookTools=api=>{
  const bookWindow=document.querySelector('.lesson-planner-window'),sidebar=bookWindow.querySelector('.lesson-planner-sidebar');sidebar.id='lesson-planner-sidebar';
  const drawerToggle=button('',()=>setDrawer(!bookWindow.classList.contains('is-sidebar-collapsed')),'planner-tool-icon');drawerToggle.id='lesson-planner-drawer-toggle';drawerToggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M5.5 8h1M5.5 12h1"/></svg>';drawerToggle.setAttribute('aria-controls',sidebar.id);document.getElementById('lesson-planner-prev').before(drawerToggle);
  const drawerHandle=button('',()=>setDrawer(!bookWindow.classList.contains('is-sidebar-collapsed')),'planner-drawer-handle');drawerHandle.id='lesson-planner-drawer-handle';drawerHandle.innerHTML='<span aria-hidden="true"></span>';drawerHandle.setAttribute('aria-controls',sidebar.id);sidebar.after(drawerHandle);
  function setDrawer(collapsed){bookWindow.classList.toggle('is-sidebar-collapsed',collapsed);sidebar.inert=collapsed;sidebar.setAttribute('aria-hidden',String(collapsed));drawerHandle.setAttribute('aria-expanded',String(!collapsed));drawerHandle.setAttribute('aria-label',collapsed?'Show Lesson Drawer':'Hide Lesson Drawer');drawerHandle.title=collapsed?'Show Lesson Drawer':'Hide Lesson Drawer';drawerToggle.setAttribute('aria-expanded',String(!collapsed));drawerToggle.title=collapsed?'Show Lesson Drawer':'Hide Lesson Drawer';drawerToggle.setAttribute('aria-label',drawerToggle.title);try{localStorage.setItem('teachertiles-planner-drawer-collapsed',String(collapsed))}catch{}}
  let collapsed=false;try{collapsed=localStorage.getItem('teachertiles-planner-drawer-collapsed')==='true'}catch{}setDrawer(collapsed);
  const printButton=button('',()=>openPrint(),'planner-tool-icon');printButton.innerHTML=icon('print');printButton.id='lesson-planner-print';printButton.title='Print / Save PDF';printButton.setAttribute('aria-label','Print / Save PDF');document.querySelector('.lesson-planner-settings-wrap').before(printButton);
  const calendarButton=button('',()=>openCalendar(),'planner-tool-icon');calendarButton.innerHTML=icon('calendar');calendarButton.id='lesson-planner-teaching-calendar';calendarButton.title='Teaching Calendar';calendarButton.setAttribute('aria-label','Teaching Calendar');document.getElementById('lesson-planner-today').before(calendarButton);
  const printing=dialog('Print Lesson Plans','planner-print-dialog'),printBody=el('div','planner-print-body'),printControls=el('div','planner-print-controls'),date=el('input'),mode=el('select'),paper=el('select'),font=el('select'),weekends=el('input'),preview=el('iframe');
  date.type='date';date.setAttribute('aria-label','Print date');mode.setAttribute('aria-label','Print range');mode.innerHTML='<option value="day">Day</option><option value="week">Week</option>';paper.setAttribute('aria-label','Paper size');paper.innerHTML='<option value="Letter">US Letter</option><option value="A4">A4</option>';font.setAttribute('aria-label','Print font');for(const name of ['Arial','Calibri','Georgia','Verdana','Trebuchet MS','Times New Roman','Courier New']){const option=el('option','',name);option.value=name;option.style.fontFamily=name;font.append(option);}
  weekends.type='checkbox';const weekendLabel=el('label');weekendLabel.append(weekends,document.createTextNode('Include Weekends'));preview.title='Lesson plan print preview';const printStatus=el('p','planner-tool-status');printStatus.setAttribute('role','status');
  const print=button('Print / Save PDF',()=>{try{preview.contentDocument.activeElement?.blur();preview.contentWindow.getSelection()?.removeAllRanges();preview.contentWindow.focus();preview.contentWindow.print()}catch{printStatus.textContent='Printing could not start. Please try again.'}},'planner-tool-primary');
  printControls.append(mode,date,paper,font,weekendLabel,print);printBody.append(printControls,el('p','planner-print-hint','Double-click text to edit this printed copy. These edits do not change your saved lessons. Choose “Save as PDF” in the print window to download it.'),printStatus,preview);printing.append(printBody);
  let printSnapshot,printEdited=false,printSelection={};
  const applyFont=()=>{preview.contentDocument?.documentElement.style.setProperty('--print-font','"'+font.value+'"');try{localStorage.setItem('teachertiles-planner-print-font',font.value)}catch{}};
  const updatePrint=()=>{try{if(!printSnapshot)return;print.disabled=true;preview.srcdoc=window.TeacherTilesPlannerPrint.documentHtml({...printSnapshot,start:date.value,mode:mode.value,paper:paper.value,includeWeekends:weekends.checked,font:font.value});printEdited=false;printSelection={date:date.value,mode:mode.value,weekends:weekends.checked};printStatus.textContent=''}catch(e){printStatus.textContent=e.message}};
  preview.onload=()=>{print.disabled=false;const doc=preview.contentDocument;if(!doc?.body)return;applyFont();
    const selector='h1,h2,h3,.range,.time,.notes,.empty,.no-plans,.day small,.schedule-heading span,.summary,.footer';
    for(const text of doc.querySelectorAll(selector)){text.classList.add('print-editable');text.tabIndex=0;text.title='Double-click to edit this printed copy';}
    const edit=target=>{const text=target.closest?.(selector);if(!text)return;text.contentEditable='true';text.focus();};
    doc.addEventListener('dblclick',e=>edit(e.target));doc.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.contentEditable!=='true'&&e.target.matches?.(selector)){e.preventDefault();edit(e.target);}if(e.key==='Escape'){e.stopPropagation();e.target.blur();}});
    doc.addEventListener('focusout',e=>{if(e.target.contentEditable==='true')e.target.contentEditable='false';});
    doc.addEventListener('input',()=>{printEdited=true;printStatus.textContent='Print-only changes — your saved lesson plans are unchanged.';});
    doc.addEventListener('paste',e=>{if(e.target.closest('[contenteditable=true]')){e.preventDefault();doc.execCommand('insertText',false,e.clipboardData.getData('text/plain'));}});
    doc.addEventListener('drop',e=>e.preventDefault());
  };
  for(const field of [date,mode,weekends])field.onchange=()=>{if(printEdited&&!confirm('Changing the print range will discard edits to this preview. Continue?')){date.value=printSelection.date;mode.value=printSelection.mode;weekends.checked=printSelection.weekends;return;}updatePrint();};
  font.onchange=applyFont;paper.onchange=()=>{let style=preview.contentDocument?.getElementById('print-paper');if(!style){style=el('style');style.id='print-paper';preview.contentDocument?.head.append(style);}style.textContent='@page{size:'+(paper.value==='A4'?'A4':'Letter')+' portrait;margin:0}';};
  function openPrint(){const snapshot=api.snapshot();if(!snapshot)return;api.closeSettings();printSnapshot=snapshot;date.value=snapshot.date;weekends.checked=snapshot.planner.settings.showWeekends;mode.value='day';try{const saved=localStorage.getItem('teachertiles-planner-print-font');if([...font.options].some(o=>o.value===saved))font.value=saved;}catch{}updatePrint();printing.showModal()}
  const calendar=dialog('Teaching Calendar','planner-calendar-dialog'),controls=el('div','planner-calendar-controls'),yearLabel=el('strong'),previous=button('‹',()=>changeYear(-1)),next=button('›',()=>changeYear(1));previous.innerHTML='<svg width=18 height=18 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.8 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="m14 6-6 6 6 6"/></svg>';next.innerHTML='<svg width=18 height=18 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width=1.8 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="m10 6 6 6-6 6"/></svg>';previous.setAttribute('aria-label','Previous year');next.setAttribute('aria-label','Next year');controls.append(previous,yearLabel,next);
  const school=el('details','planner-school-year');school.innerHTML='<summary><span data-school-heading></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="planner-school-content"><p>Edit the school year beginning in the year shown at any time. The last day can fall in the following year. Unit days skip weekends, holidays, and your days off.</p><div class="planner-school-fields"><label>First Day of School<input type="date" data-school="firstDay"></label><label>Last Day of School<input type="date" data-school="lastDay"></label><label class="planner-unit-switch"><input type="checkbox" role="switch" data-school="unitEnabled"><span aria-hidden="true"></span>Days in Unit</label><label class="planner-unit-count">Unit Length<input type="number" min="0" max="366" step="1" data-school="unitDays" value="0"><small>0 hides the day count</small></label></div></div>';
  for(const input of school.querySelectorAll('input'))input.onchange=()=>{const settings={firstDay:school.querySelector('[data-school=firstDay]').value,lastDay:school.querySelector('[data-school=lastDay]').value,unitEnabled:school.querySelector('[data-school=unitEnabled]').checked,unitDays:Number(school.querySelector('[data-school=unitDays]').value)||0};draft=C.normalize({...draft,schoolYears:{...draft.schoolYears,[year]:settings}});status.textContent='';renderYear();};
  const grid=el('div','planner-teaching-year'),footer=el('footer'),status=el('p','planner-tool-status');status.setAttribute('role','status');const save=button('Save Calendar',review,'planner-tool-primary');footer.append(status,button('Cancel',()=>calendar.close()),save);calendar.append(controls,school,el('p','planner-calendar-help','Click dates to turn teaching days on or off. Weekends and U.S. holidays are off by default. Gold dots mark holidays.'),grid,footer);
  const confirmation=dialog('Shift Scheduled Lessons?','planner-shift-dialog'),summary=el('p'),moves=el('div','planner-shift-list'),confirmStatus=el('p','planner-tool-status'),confirmFooter=el('footer'),approve=button('Shift Lessons & Save',()=>commit(),'planner-tool-primary');confirmStatus.setAttribute('role','status');confirmFooter.append(button('Go Back',()=>confirmation.close()),approve);confirmation.append(summary,moves,confirmStatus,confirmFooter);
  let year,base,draft,proposal;
  function openCalendar(){base=api.snapshot();if(!base)return;api.closeSettings();draft=C.normalize(base.planner.calendar);year=new Date().getFullYear();school.open=false;status.textContent='';renderYear();calendar.showModal()}
  function changeYear(step){year=Math.max(1900,Math.min(2200,year+step));renderYear()}
  function renderYear(){yearLabel.textContent=year;school.querySelector('[data-school-heading]').textContent='School Year Settings · '+year;const settings=draft.schoolYears[year]||{firstDay:'',lastDay:'',unitEnabled:false,unitDays:0};for(const input of school.querySelectorAll('input')){if(input.type==='checkbox')input.checked=settings[input.dataset.school];else input.value=settings[input.dataset.school];}school.querySelector('[data-school=unitDays]').disabled=!settings.unitEnabled;school.querySelector('[data-school=firstDay]').min=year+'-01-01';school.querySelector('[data-school=firstDay]').max=year+'-12-31';school.querySelector('[data-school=lastDay]').min=settings.firstDay||year+'-01-01';school.querySelector('[data-school=lastDay]').max=(year+1)+'-12-31';grid.replaceChildren();const holidays=C.holidays(year);for(let month=0;month<12;month++){const card=el('section','planner-teaching-month'),title=el('h3','',new Date(year,month,1).toLocaleDateString(undefined,{month:'long'})),days=el('div','planner-teaching-days');for(const day of ['S','M','T','W','T','F','S'])days.append(el('small','',day));for(let i=0;i<new Date(year,month,1).getDay();i++)days.append(el('span'));const count=new Date(year,month+1,0).getDate();for(let n=1;n<=count;n++){const key=C.key(new Date(year,month,n,12)),teaching=C.teaching(key,draft),b=button(String(n),()=>{draft=C.toggle(draft,key);renderYear();grid.querySelector(`[data-date="${key}"]`)?.focus({preventScroll:true})});b.dataset.date=key;b.classList.toggle('is-school-boundary',Object.values(draft.schoolYears).some(v=>v.firstDay===key||v.lastDay===key));b.classList.toggle('is-off',!teaching);b.classList.toggle('is-holiday',!!holidays[key]);b.classList.toggle('is-changed',teaching!==C.teaching(key,base.planner.calendar));b.setAttribute('aria-pressed',String(!teaching));b.title=`${key} · ${holidays[key]?holidays[key]+' · ':''}${teaching?'Teaching Day':'Non-Teaching Day'}`;b.setAttribute('aria-label',b.title);b.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(delta){e.preventDefault();grid.querySelector(`[data-date="${C.add(key,delta)}"]`)?.focus()}};days.append(b)}card.append(title,days);grid.append(card)}}
  const shiftTools=el('div','planner-calendar-shift-tools');shiftTools.append(el('small','','Shift All Lessons'),button('← Back One Day',()=>review(-1)),button('Forward One Day →',()=>review(1)));footer.prepend(shiftTools);
  function review(direction=0){if(typeof direction!=='number')direction=0;try{C.validateSchoolYears(draft);proposal=direction?C.shiftAll(base.blocks,draft,direction):C.shift(base.blocks,base.planner.calendar,draft);if(!proposal.moves.length){if(direction){status.textContent='There are no lessons to shift.';return}commit();return}summary.textContent=direction?`Move all ${proposal.moves.length} lessons ${direction>0?'forward':'back'} one teaching day? Times and notes stay the same. Weekends and other days off are skipped.`:`${proposal.moves.length} lessons will move forward to available teaching days. Times and notes stay the same. Weekends and other days off are skipped. Review the changes before saving.`;moves.replaceChildren();for(const move of proposal.moves.slice(0,40)){const row=el('div');row.append(el('strong','',move.label),el('span','',`${move.from} → ${move.to}`));moves.append(row)}if(proposal.moves.length>40)moves.append(el('p','',`And ${proposal.moves.length-40} more lessons.`));confirmStatus.textContent='';confirmation.showModal()}catch(e){status.textContent=e.message}}
  function commit(){try{api.applyCalendar(base,draft,proposal.blocks);confirmation.close();calendar.close()}catch(e){(confirmation.open?confirmStatus:status).textContent=e.message}}
  const close=()=>{printing.close();calendar.close();confirmation.close();printSnapshot=null;preview.srcdoc=''};new MutationObserver(()=>{if(document.querySelector('.lesson-planner-window').hidden)close()}).observe(document.querySelector('.lesson-planner-window'),{attributes:true,attributeFilter:['hidden']});let toolUser=window.TeacherTilesAuth?.user?.uid||'';const accountChanged=event=>{const next=event.detail?.userId??(window.TeacherTilesAuth?.user?.uid||'');if(next!==toolUser){toolUser=next;close()}};window.addEventListener('teachertiles:accountchange',accountChanged);window.addEventListener('teachertiles:authchange',accountChanged);
  return {close,openCalendar};
 };
})();

;
(() => {
  const openButton = document.getElementById('profile-lesson-planner-button');
  const panel = document.getElementById('lesson-planner-panel');
  if (!openButton || !panel) return;

  const library = document.getElementById('lesson-planner-library');
  const libraryGrid = document.getElementById('lesson-planner-library-grid');
  const libraryLimit = document.getElementById('lesson-planner-library-limit');
  const libraryPlan = document.getElementById('lesson-planner-library-plan');
  const createPlannerButton = document.getElementById('lesson-planner-create');
  const librarySchedulingButton = document.getElementById('lesson-planner-library-scheduling');
  const libraryTemplatesButton = document.getElementById('lesson-planner-library-templates');
  const plannerWindow = panel.querySelector('.lesson-planner-window');
  const plannerTitle = document.getElementById('lesson-planner-title');
  const schedulingButton = document.getElementById('lesson-planner-scheduling-button');
  const schedulingPanel = document.getElementById('lesson-planner-scheduling');
  const schedulingForm = document.getElementById('lesson-planner-schedule-form');
  const schedulingLabel = document.getElementById('lesson-planner-schedule-label');
  const schedulingStart = document.getElementById('lesson-planner-schedule-start');
  const schedulingEnd = document.getElementById('lesson-planner-schedule-end');
  const schedulingRepeat = document.getElementById('lesson-planner-schedule-repeat');
  const schedulingWeekdayWrap = document.getElementById('lesson-planner-schedule-weekday-wrap');
  const schedulingWeekday = document.getElementById('lesson-planner-schedule-weekday');
  const schedulingColors = document.getElementById('lesson-planner-schedule-colors');
  const schedulingList = document.getElementById('lesson-planner-schedule-list');
  const schedulingCount = document.getElementById('lesson-planner-schedule-count');
  const schedulingCancel = document.getElementById('lesson-planner-schedule-cancel');
  const scheduleLibrarySelect = document.getElementById('lesson-planner-schedule-library-select');
  const scheduleLibraryNew = document.getElementById('lesson-planner-schedule-library-new');
  const scheduleLibraryRename = document.getElementById('lesson-planner-schedule-library-rename');
  const scheduleLibraryDelete = document.getElementById('lesson-planner-schedule-library-delete');
  const scheduleLibraryCount = document.getElementById('lesson-planner-schedule-library-count');
  const schedulingHelp = document.getElementById('lesson-planner-scheduling-help');
  const scheduleLibraryLabel = document.getElementById('lesson-planner-schedule-library-label');
  const templatesButton = document.getElementById('lesson-planner-templates-button');
  const settingsButton = document.getElementById('lesson-planner-settings-button');
  const settingsMenu = document.getElementById('lesson-planner-settings-menu');
  const showWeekendsToggle = document.getElementById('lesson-planner-show-weekends');
  const showTimeSlotLinesToggle = document.getElementById('lesson-planner-show-time-slots');
  const templatesPanel = document.getElementById('lesson-planner-templates');
  const templateForm = document.getElementById('lesson-planner-template-form');
  const templateName = document.getElementById('lesson-planner-template-name');
  const templateDescription = document.getElementById('lesson-planner-template-description');
  const templateDescriptionCount = document.getElementById('lesson-planner-template-description-count');
  const templateList = document.getElementById('lesson-planner-template-list');
  const templateCount = document.getElementById('lesson-planner-template-count');
  const templateCancel = document.getElementById('lesson-planner-template-cancel');
  const templatePicker = document.getElementById('lesson-planner-template-picker');
  const templatePickerWrap = document.getElementById('lesson-planner-template-picker-wrap');
  const canvas = document.getElementById('lesson-planner-canvas');
  const editor = document.getElementById('lesson-planner-editor');
  const form = document.getElementById('lesson-planner-form');
  const labelInput = document.getElementById('lesson-planner-label');
  const dateInput = document.getElementById('lesson-planner-date');
  const startInput = document.getElementById('lesson-planner-start');
  const endInput = document.getElementById('lesson-planner-end');
  const descriptionInput = document.getElementById('lesson-planner-description');
  const notesEditor=window.TeacherTilesLessonText.editor(descriptionInput);
  const descriptionCount = document.getElementById('lesson-planner-description-count');
  const editorContext = document.getElementById('lesson-planner-editor-context');
  const editorContextLabel = document.getElementById('lesson-planner-editor-context-label');
  const editorContextTime = document.getElementById('lesson-planner-editor-context-time');
  const deleteButton = document.getElementById('lesson-planner-delete');
  const duplicateButton = document.getElementById('lesson-planner-duplicate');
  const colorsElement = document.getElementById('lesson-planner-colors');
  const rangeTitle = document.getElementById('lesson-planner-range-title');
  const rangeKicker = document.getElementById('lesson-planner-range-kicker');
  const focusWeekday = document.getElementById('lesson-planner-focus-weekday');
  const focusDay = document.getElementById('lesson-planner-focus-day');
  const focusMonth = document.getElementById('lesson-planner-focus-month');
  const agendaList = document.getElementById('lesson-planner-agenda-list');
  const agendaCount = document.getElementById('lesson-planner-agenda-count');
  const zoomInput = document.getElementById('lesson-planner-zoom');
  const viewTabs = [...document.querySelectorAll('[data-planner-view]')];
  const LEGACY_STORAGE_KEY = 'teachertiles-lesson-planner-v1';
  const PLANNERS_STORAGE_KEY = 'teachertiles-lesson-planners-v2';
  const ACTIVE_PLANNER_KEY = 'teachertiles-active-lesson-planner-v2';
  const PLANNING_LIBRARY_KEY = 'teachertiles-lesson-planning-library-v1';
  const PLANNER_CLOUD_MIGRATION_KEY = 'teachertiles-lesson-planner-cloud-migrated-v1';
  const PLANNER_LEGACY_OWNER_KEY = 'teachertiles-lesson-planner-legacy-owner-v1';
  const PLANNER_CLOUD_META_KEY = 'teachertiles-lesson-planner-cloud-meta-v1';
  const MAX_SAVED_SCHEDULES = 4;
  const FREE_PLANNER_LIMIT = 2;
  const PAID_PLANNER_LIMIT = 10;
  const PLANNER_CLOUD_RECHECK_TTL = 10 * 60 * 1000;
  const VIEWS = ['day', 'week', 'month', 'year'];
  const DAY_START = 6 * 60;
  const DAY_END = 20 * 60;
  const TIMELINE_HEIGHT = 2520;
  const SCHEDULE_HEADING_HEIGHT = 22;
  const SCHEDULE_LESSON_GAP = 4;
  const COLORS = [
    { id: 'sun', name: 'Sunshine', value: '#f3bd3d', ink: '#563b00' },
    { id: 'sky', name: 'Sky', value: '#5ca7e8', ink: '#0c355a' },
    { id: 'mint', name: 'Mint', value: '#61bf9a', ink: '#0b4433' },
    { id: 'coral', name: 'Coral', value: '#ee7b68', ink: '#5b1e18' },
    { id: 'grape', name: 'Grape', value: '#a883dc', ink: '#352050' },
    { id: 'rose', name: 'Rose', value: '#dc79a6', ink: '#561b36' },
    { id: 'ocean', name: 'Ocean', value: '#397db9', ink: '#f4fbff' },
    { id: 'slate', name: 'Slate', value: '#718096', ink: '#ffffff' }
  ];
  const DEFAULT_COVER_COLOR = Object.freeze({id:'default',name:'Default',value:'#b4cbbc',ink:'#35483b'});
  const normalizeCoverColor = id => COLORS.some(color=>color.id===id)?id:'default';
  const monthLong = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
  const dayTitle = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  const weekdayLong = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
  const monthDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const fullDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  let plannerStorageUserId = '';
  let plannerCloudUserId = '';
  let plannerCloudHydrated = false;
  let plannerCloudConnected = false;
  let plannerCloudDirty = false;
  let plannerCloudRevision = 0;
  let plannerCloudLastSyncedJson = '';
  let plannerCloudSaveTimer = 0;
  let plannerCloudSavePromise = null;
  let plannerCloudRefreshPromise = null;
  let plannerCloudLastReadAt = 0;
  let plannerCloudGeneration = 0;
  let plannerCloudApplying = false;
  let planners = readPlanners();
  let planningLibrary = readPlanningLibrary();
  let activePlannerId = readActivePlannerId();
  if (activePlannerId && !planners.some(planner => planner.id === activePlannerId)) activePlannerId = '';
  if (!activePlannerId && planners.length) activePlannerId = planners[0].id;
  migrateLegacyPlanningData();
  let blocks = readBlocks();
  if (!localStorage.getItem(plannerStorageKey(PLANNERS_STORAGE_KEY)) && planners.length) savePlanners();
  let currentDate = atNoon(new Date());
  let selectedDate = atNoon(new Date());
  let view = 'week';
  let editingId = '';
  let editorColor = COLORS[0].id;
  let editingScheduleId = '';
  let scheduleEditorColor = COLORS[0].id;
  let editingTemplateId = '';
  let schedulingLibraryMode = false;
  let libraryScheduleId = planningLibrary.schedules[0]?.id || '';

  panel.remove();
  document.body.appendChild(panel);
  // Shared planning-library panels must sit above both the planner books and an open planner.
  panel.append(schedulingPanel, templatesPanel);

  function atNoon(date) {
    const next = new Date(date);
    next.setHours(12, 0, 0, 0);
    return next;
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function fromDateKey(value) {
    const [year, month, day] = String(value || '').split('-').map(Number);
    return atNoon(new Date(year || 2000, Math.max(0, (month || 1) - 1), day || 1));
  }

  function addDays(date, amount) {
    const next = atNoon(date);
    next.setDate(next.getDate() + amount);
    return next;
  }

  function addMonths(date, amount) {
    const next = atNoon(date);
    next.setDate(1);
    next.setMonth(next.getMonth() + amount);
    return next;
  }

  function startOfWeek(date) {
    const day = date.getDay();
    return addDays(date, day === 0 ? -6 : 1 - day);
  }

  function plannerShowsWeekends() {
    return activePlanner()?.settings?.showWeekends === true;
  }

  function weekDates(date = currentDate) {
    const first = startOfWeek(date);
    const count = plannerShowsWeekends() ? 7 : 5;
    return Array.from({ length: count }, (_, index) => addDays(first, index));
  }

  function syncPlannerSettingsUi() {
    if (showWeekendsToggle) showWeekendsToggle.checked = plannerShowsWeekends();
    if (showTimeSlotLinesToggle) showTimeSlotLinesToggle.checked = activePlanner()?.settings?.showTimeSlotLines !== false;
  }

  function closeSettingsMenu() {
    if (!settingsMenu || !settingsButton) return;
    settingsMenu.hidden = true;
    settingsButton.setAttribute('aria-expanded', 'false');
  }

  function toggleSettingsMenu() {
    if (!settingsMenu || !settingsButton) return;
    const opening = settingsMenu.hidden;
    closeSettingsMenu();
    if (!opening) return;
    syncPlannerSettingsUi();
    settingsMenu.hidden = false;
    settingsButton.setAttribute('aria-expanded', 'true');
  }

  function minutes(value) {
    const [hours, mins] = String(value || '00:00').split(':').map(Number);
    return (hours || 0) * 60 + (mins || 0);
  }

  function timeValue(total) {
    const safe = Math.max(0, Math.min(1439, Math.round(total / 5) * 5));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  }

  function timeLabel(value) {
    const total = minutes(value);
    const hour = Math.floor(total / 60);
    const mins = total % 60;
    return `${hour % 12 || 12}:${String(mins).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
  }

  function blockColor(id) {
    return COLORS.find(color => color.id === id) || COLORS[0];
  }

  function normalizeBlock(block) {
    if (!block || typeof block !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(block.date || '')) return null;
    const start = /^\d{2}:\d{2}$/.test(block.start || '') ? block.start : '08:00';
    let end = /^\d{2}:\d{2}$/.test(block.end || '') ? block.end : '09:00';
    if (minutes(end) <= minutes(start)) end = timeValue(minutes(start) + 60);
    return {
      id: String(block.id || `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
      label: String(block.label || 'Untitled lesson').slice(0, 80),
      date: block.date,
      start,
      end,
      color: COLORS.some(color => color.id === block.color) ? block.color : COLORS[0].id,
      description: String(block.description || '').slice(0, 4000),
      descriptionHtml: window.TeacherTilesLessonText.sanitize(block.descriptionHtml||''),
      scheduleId: String(block.scheduleId || '').slice(0, 80)
    };
  }

  function cleanPlannerName(value, fallback = 'Untitled Planner') {
    return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 60) || fallback;
  }

  function plannerId() {
    return `planner-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function scheduleId() {
    return `schedule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function normalizeScheduleItem(item, index = 0) {
    if (!item || typeof item !== 'object') return null;
    const start = /^\d{2}:\d{2}$/.test(item.start || '') ? item.start : '08:00';
    let end = /^\d{2}:\d{2}$/.test(item.end || '') ? item.end : '09:00';
    if (minutes(end) <= minutes(start)) end = timeValue(minutes(start) + 60);
    const repeat = item.repeat === 'weekly' ? 'weekly' : 'daily';
    const rawWeekday = Number(item.weekday);
    const weekday = Number.isInteger(rawWeekday) ? Math.max(0, Math.min(6, rawWeekday)) : 1;
    return {
      id: String(item.id || scheduleId()),
      label: String(item.label || `Schedule block ${index + 1}`).replace(/\s+/g, ' ').trim().slice(0, 80),
      start,
      end,
      repeat,
      weekday,
      color: COLORS.some(color => color.id === item.color) ? item.color : COLORS[index % COLORS.length].id
    };
  }

  function templateId() {
    return `template-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function normalizeTemplate(item, index = 0) {
    if (!item || typeof item !== 'object') return null;
    const description = String(item.description || '').slice(0, 4000);
    if (!description.trim()) return null;
    return {
      id: String(item.id || templateId()),
      name: String(item.name || `Template ${index + 1}`).replace(/\s+/g, ' ').trim().slice(0, 80) || `Template ${index + 1}`,
      description
    };
  }

  function savedScheduleId() {
    return `saved-schedule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function normalizeSavedSchedule(item, index = 0) {
    if (!item || typeof item !== 'object') return null;
    const sourceBlocks = Array.isArray(item.blocks) ? item.blocks : (Array.isArray(item.schedule) ? item.schedule : []);
    return {
      id: String(item.id || savedScheduleId()),
      name: String(item.name || `Schedule ${index + 1}`).replace(/\s+/g, ' ').trim().slice(0, 60) || `Schedule ${index + 1}`,
      blocks: sourceBlocks.map(normalizeScheduleItem).filter(Boolean).slice(0, 120)
    };
  }

  function readPlanningLibrary() {
    try {
      const parsed = JSON.parse(localStorage.getItem(plannerStorageKey(PLANNING_LIBRARY_KEY)) || 'null');
      if (parsed && typeof parsed === 'object') {
        return {
          schedules: Array.isArray(parsed.schedules) ? parsed.schedules.map(normalizeSavedSchedule).filter(Boolean).slice(0, MAX_SAVED_SCHEDULES) : [],
          templates: Array.isArray(parsed.templates) ? parsed.templates.map(normalizeTemplate).filter(Boolean).slice(0, 100) : []
        };
      }
    } catch {}
    return { schedules: [], templates: [] };
  }

  function savePlanningLibrary() {
    try { localStorage.setItem(plannerStorageKey(PLANNING_LIBRARY_KEY), JSON.stringify(planningLibrary)); } catch {}
    queuePlannerCloudSave();
  }

  function activeSavedSchedule(planner = activePlanner()) {
    if (!planner?.scheduleId) return null;
    return planningLibrary.schedules.find(schedule => schedule.id === planner.scheduleId) || null;
  }

  function managedSavedSchedule() {
    if (!schedulingLibraryMode) return activeSavedSchedule();
    if (!planningLibrary.schedules.some(schedule => schedule.id === libraryScheduleId)) {
      libraryScheduleId = planningLibrary.schedules[0]?.id || '';
    }
    return planningLibrary.schedules.find(schedule => schedule.id === libraryScheduleId) || null;
  }

  function uniqueScheduleName(base = 'Schedule') {
    const used = new Set(planningLibrary.schedules.map(schedule => schedule.name.toLowerCase()));
    let candidate = String(base || 'Schedule').trim().slice(0, 60) || 'Schedule';
    if (!used.has(candidate.toLowerCase())) return candidate;
    let index = 2;
    while (used.has(`${candidate} ${index}`.toLowerCase())) index += 1;
    return `${candidate} ${index}`.slice(0, 60);
  }

  function migrateLegacyPlanningData() {
    let plannerChanged = false;
    let libraryChanged = false;
    const templateKeys = new Set(planningLibrary.templates.map(item => `${item.name.toLowerCase()}\n${item.description}`));
    planners.forEach((planner, index) => {
      const legacyTemplates = Array.isArray(planner.templates) ? planner.templates : [];
      legacyTemplates.forEach((item, templateIndex) => {
        const normalized = normalizeTemplate(item, templateIndex);
        if (!normalized) return;
        const key = `${normalized.name.toLowerCase()}\n${normalized.description}`;
        if (!templateKeys.has(key)) {
          planningLibrary.templates.push(normalized);
          templateKeys.add(key);
          libraryChanged = true;
        }
      });

      const legacySchedule = Array.isArray(planner.schedule) ? planner.schedule.map(normalizeScheduleItem).filter(Boolean) : [];
      const currentSelectionIsValid = planningLibrary.schedules.some(schedule => schedule.id === planner.scheduleId);
      if (legacySchedule.length && !currentSelectionIsValid) {
        const signature = JSON.stringify(legacySchedule.map(({ label,start,end,repeat,weekday,color }) => ({ label,start,end,repeat,weekday,color })));
        let saved = planningLibrary.schedules.find(schedule => JSON.stringify(schedule.blocks.map(({ label,start,end,repeat,weekday,color }) => ({ label,start,end,repeat,weekday,color }))) === signature);
        if (!saved && planningLibrary.schedules.length < MAX_SAVED_SCHEDULES) {
          saved = normalizeSavedSchedule({ name: uniqueScheduleName(`${planner.name} Schedule`), blocks: legacySchedule }, planningLibrary.schedules.length);
          planningLibrary.schedules.push(saved);
          libraryChanged = true;
        }
        planner.scheduleId = saved?.id || planningLibrary.schedules[0]?.id || '';
        plannerChanged = true;
      } else if (!currentSelectionIsValid && planner.scheduleId) {
        planner.scheduleId = planningLibrary.schedules[0]?.id || '';
        plannerChanged = true;
      }
      if ('schedule' in planner) { delete planner.schedule; plannerChanged = true; }
      if ('templates' in planner) { delete planner.templates; plannerChanged = true; }
    });
    if (planningLibrary.templates.length > 100) planningLibrary.templates = planningLibrary.templates.slice(0, 100);
    if (libraryChanged) savePlanningLibrary();
    if (plannerChanged) savePlanners();
  }

  function normalizePlanner(planner, index = 0) {
    if (!planner || typeof planner !== 'object') return null;
    const result = {
      id: String(planner.id || plannerId()),
      name: cleanPlannerName(planner.name, `Planner ${index + 1}`),
      skin: window.TeacherTilesPlannerSkins.normalize(planner.skin),
      color: normalizeCoverColor(planner.color),
      skinColors: Object.fromEntries(window.TeacherTilesPlannerSkins.catalog.map(skin=>[skin.id,normalizeCoverColor(planner.skinColors?.[skin.id])])),
      blocks: Array.isArray(planner.blocks) ? planner.blocks.map(normalizeBlock).filter(Boolean).slice(0, 2500) : [],
      scheduleId: String(planner.scheduleId || ''),
      settings: { showWeekends: planner.settings?.showWeekends === true, showTimeSlotLines: planner.settings?.showTimeSlotLines !== false },
      calendar: window.TeacherTilesTeachingCalendar.normalize(planner.calendar)
    };
    const legacySchedule = Array.isArray(planner.schedule) ? planner.schedule.map(normalizeScheduleItem).filter(Boolean).slice(0, 120) : [];
    const legacyTemplates = Array.isArray(planner.templates) ? planner.templates.map(normalizeTemplate).filter(Boolean).slice(0, 100) : [];
    if (legacySchedule.length) result.schedule = legacySchedule;
    if (legacyTemplates.length) result.templates = legacyTemplates;
    return result;
  }

  function plannerStorageKey(base, userId = plannerStorageUserId) {
    return userId ? `${base}:${userId}` : base;
  }

  function plannerMigrationKey(userId) {
    return `${PLANNER_CLOUD_MIGRATION_KEY}:${userId}`;
  }

  function plannerCloudMetaKey(userId) {
    return `${PLANNER_CLOUD_META_KEY}:${userId}`;
  }

  function readPlannerCloudMeta(userId) {
    if (!userId) return null;
    try {
      const value = JSON.parse(localStorage.getItem(plannerCloudMetaKey(userId)) || 'null');
      if (!value || typeof value !== 'object') return null;
      return {
        revision: Math.max(0, Number(value.revision) || 0),
        checkedAt: Math.max(0, Number(value.checkedAt) || 0),
        syncedJson: typeof value.syncedJson === 'string' ? value.syncedJson : ''
      };
    } catch { return null; }
  }

  function writePlannerCloudMeta(userId) {
    if (!userId || !plannerCloudLastSyncedJson) return;
    try {
      localStorage.setItem(plannerCloudMetaKey(userId), JSON.stringify({
        revision: plannerCloudRevision,
        checkedAt: plannerCloudLastReadAt || Date.now(),
        syncedJson: plannerCloudLastSyncedJson
      }));
    } catch {}
  }

  function hasPlannerStorage(userId) {
    if (!userId) return false;
    try {
      return [PLANNERS_STORAGE_KEY, PLANNING_LIBRARY_KEY, ACTIVE_PLANNER_KEY, LEGACY_STORAGE_KEY]
        .some(key => localStorage.getItem(plannerStorageKey(key, userId)) != null);
    } catch { return false; }
  }

  function canImportLegacyPlannerData(userId) {
    try {
      const owner = String(localStorage.getItem(PLANNER_LEGACY_OWNER_KEY) || '');
      return !owner || owner === userId;
    } catch { return true; }
  }

  function normalizePlannerState(value) {
    const source = value && typeof value === 'object' ? value : {};
    const sourceLibrary = source.planningLibrary && typeof source.planningLibrary === 'object' ? source.planningLibrary : {};
    const nextLibrary = {
      schedules: Array.isArray(sourceLibrary.schedules)
        ? sourceLibrary.schedules.map(normalizeSavedSchedule).filter(Boolean).slice(0, MAX_SAVED_SCHEDULES)
        : [],
      templates: Array.isArray(sourceLibrary.templates)
        ? sourceLibrary.templates.map(normalizeTemplate).filter(Boolean).slice(0, 100)
        : []
    };
    const nextPlanners = Array.isArray(source.planners)
      ? source.planners.map(normalizePlanner).filter(Boolean).slice(0, PAID_PLANNER_LIMIT)
      : [];
    let nextActivePlannerId = String(source.activePlannerId || '');
    if (!nextPlanners.some(planner => planner.id === nextActivePlannerId)) nextActivePlannerId = nextPlanners[0]?.id || '';
    return { schemaVersion: 1, planners: nextPlanners, planningLibrary: nextLibrary, activePlannerId: nextActivePlannerId };
  }

  function capturePlannerState() {
    return normalizePlannerState({
      planners: planners.map(planner => ({ ...planner, blocks: planner.blocks.map(block => ({ ...block })) })),
      planningLibrary: {
        schedules: planningLibrary.schedules.map(schedule => ({ ...schedule, blocks: schedule.blocks.map(item => ({ ...item })) })),
        templates: planningLibrary.templates.map(item => ({ ...item }))
      },
      activePlannerId
    });
  }

  function capturePlannerCloudState() {
    const state = capturePlannerState();
    return { schemaVersion: 1, planners: state.planners, planningLibrary: state.planningLibrary };
  }

  function plannerCloudStateJson(state) {
    const normalized = normalizePlannerState(state);
    return JSON.stringify({ schemaVersion: 1, planners: normalized.planners, planningLibrary: normalized.planningLibrary });
  }

  function plannerStateHasData(state) {
    const normalized = normalizePlannerState(state);
    return Boolean(normalized.planners.length || normalized.planningLibrary.schedules.length || normalized.planningLibrary.templates.length);
  }

  function readPlannerStateForScope(userId) {
    const priorScope = plannerStorageUserId;
    plannerStorageUserId = userId || '';
    try {
      return normalizePlannerState({
        planners: readPlanners(),
        planningLibrary: readPlanningLibrary(),
        activePlannerId: readActivePlannerId()
      });
    } finally {
      plannerStorageUserId = priorScope;
    }
  }

  function mergeById(baseItems, preferredItems, mergeItem = (_base, preferred) => preferred) {
    const result = [];
    const byId = new Map();
    (Array.isArray(baseItems) ? baseItems : []).forEach(item => {
      if (!item?.id || byId.has(item.id)) return;
      const copy = { ...item };
      byId.set(item.id, copy);
      result.push(copy);
    });
    (Array.isArray(preferredItems) ? preferredItems : []).forEach(item => {
      if (!item?.id) return;
      const existing = byId.get(item.id);
      const merged = existing ? mergeItem(existing, item) : { ...item };
      if (existing) {
        const index = result.findIndex(value => value.id === item.id);
        result[index] = merged;
      } else result.push(merged);
      byId.set(item.id, merged);
    });
    return result;
  }

  function mergePlannerStates(baseState, preferredState) {
    const base = normalizePlannerState(baseState);
    const preferred = normalizePlannerState(preferredState);
    const mergedSchedules = mergeById(base.planningLibrary.schedules, preferred.planningLibrary.schedules, (older, newer) => ({
      ...older,
      ...newer,
      blocks: mergeById(older.blocks, newer.blocks)
    })).slice(0, MAX_SAVED_SCHEDULES);
    const mergedTemplates = mergeById(base.planningLibrary.templates, preferred.planningLibrary.templates).slice(0, 100);
    const mergedPlanners = mergeById(base.planners, preferred.planners, (older, newer) => ({
      ...older,
      ...newer,
      settings: { ...older.settings, ...newer.settings },
      blocks: mergeById(older.blocks, newer.blocks)
    })).slice(0, PAID_PLANNER_LIMIT);
    const preferredActive = preferred.activePlannerId;
    const active = mergedPlanners.some(planner => planner.id === preferredActive)
      ? preferredActive
      : (mergedPlanners.some(planner => planner.id === base.activePlannerId) ? base.activePlannerId : mergedPlanners[0]?.id || '');
    return normalizePlannerState({
      planners: mergedPlanners,
      planningLibrary: { schedules: mergedSchedules, templates: mergedTemplates },
      activePlannerId: active
    });
  }

  function persistPlannerStateLocally() {
    try {
      localStorage.setItem(plannerStorageKey(PLANNERS_STORAGE_KEY), JSON.stringify(planners));
      localStorage.setItem(plannerStorageKey(PLANNING_LIBRARY_KEY), JSON.stringify(planningLibrary));
      if (activePlannerId) localStorage.setItem(plannerStorageKey(ACTIVE_PLANNER_KEY), activePlannerId);
      else localStorage.removeItem(plannerStorageKey(ACTIVE_PLANNER_KEY));
      localStorage.setItem(plannerStorageKey(LEGACY_STORAGE_KEY), JSON.stringify(blocks));
    } catch {}
  }

  function refreshPlannerUiFromState() {
    renderTemplatePicker();
    if (!panel.hidden && !library.hidden) renderLibrary();
    if (!panel.hidden && !plannerWindow.hidden) {
      const planner = activePlanner();
      if (!planner||!plannerAccess().allowed(planner.id)) showPlannerLibrary({ focus: false });
      else {
        plannerTitle.textContent = planner.name;
        syncPlannerSettingsUi();
        renderAll();
      }
    }
    if (!schedulingPanel.hidden) {
      syncScheduleLibraryUi();
      renderSchedulingList();
    }
    if (!templatesPanel.hidden) renderTemplateList();
  }

  function applyPlannerState(state, { render = true } = {}) {
    const normalized = normalizePlannerState(state);
    plannerCloudApplying = true;
    try {
      planners = normalized.planners;
      planningLibrary = normalized.planningLibrary;
      activePlannerId = normalized.activePlannerId;
      blocks = readBlocks();
      if (!planningLibrary.schedules.some(schedule => schedule.id === libraryScheduleId)) {
        libraryScheduleId = planningLibrary.schedules[0]?.id || '';
      }
      persistPlannerStateLocally();
    } finally {
      plannerCloudApplying = false;
    }
    publishPlannerChange();
    if (render) refreshPlannerUiFromState();
  }

  function markPlannerCloudMigrated(userId, { claimLegacy = false } = {}) {
    if (!userId) return;
    try {
      localStorage.setItem(plannerMigrationKey(userId), '1');
      if (claimLegacy && canImportLegacyPlannerData(userId)) {
        localStorage.setItem(PLANNER_LEGACY_OWNER_KEY, userId);
        [PLANNERS_STORAGE_KEY, PLANNING_LIBRARY_KEY, ACTIVE_PLANNER_KEY, LEGACY_STORAGE_KEY].forEach(key => localStorage.removeItem(key));
      }
    } catch {}
  }

  function queuePlannerCloudSave(delay = 5000) {
    if (plannerCloudApplying || !plannerCloudUserId) return;
    const currentJson = plannerCloudStateJson(capturePlannerState());
    if (plannerCloudLastSyncedJson && currentJson === plannerCloudLastSyncedJson) {
      plannerCloudDirty = false;
      return;
    }
    plannerCloudDirty = true;
    if (!plannerCloudHydrated || !plannerCloudConnected) return;
    clearTimeout(plannerCloudSaveTimer);
    plannerCloudSaveTimer = window.setTimeout(() => { void flushPlannerCloudSave({ automatic: true }); }, delay);
  }

  async function flushPlannerCloudSave({ automatic = false } = {}) {
    if (!plannerCloudUserId || !plannerCloudDirty) return plannerCloudSavePromise;
    if (plannerCloudSavePromise) return plannerCloudSavePromise;
    const cloud = window.TeacherTilesLessonPlannerCloud;
    if (!cloud?.save || !cloud?.load) return null;
    if (!plannerCloudHydrated || !plannerCloudConnected) {
      return syncPlannerCloudAccount(plannerCloudUserId, { force: true, preserveLocal: true });
    }
    clearTimeout(plannerCloudSaveTimer);
    plannerCloudSaveTimer = 0;
    const userId = plannerCloudUserId;
    const generation = plannerCloudGeneration;
    plannerCloudSavePromise = (async () => {
      for (let attempt = 0; attempt < 3 && plannerCloudDirty; attempt += 1) {
        if (plannerCloudUserId !== userId || plannerCloudGeneration !== generation) return;
        const outgoing = capturePlannerCloudState();
        const outgoingJson = plannerCloudStateJson(outgoing);
        try {
          const saved = await cloud.save(outgoing, { expectedRevision: plannerCloudRevision });
          if (plannerCloudUserId !== userId || plannerCloudGeneration !== generation) return;
          plannerCloudRevision = Number(saved?.revision) || (plannerCloudRevision + 1);
          plannerCloudConnected = true;
          plannerCloudLastReadAt = Date.now();
          plannerCloudLastSyncedJson = outgoingJson;
          plannerCloudDirty = plannerCloudStateJson(capturePlannerState()) !== outgoingJson;
          markPlannerCloudMigrated(userId);
          writePlannerCloudMeta(userId);
          if (automatic) break;
        } catch (error) {
          if (error?.code !== 'planner-conflict') {
            plannerCloudConnected = false;
            console.warn('TeacherTiles could not save lesson planner data to the cloud', error);
            return;
          }
          const remote = await cloud.load();
          if (plannerCloudUserId !== userId || plannerCloudGeneration !== generation) return;
          plannerCloudRevision = Number(remote?.revision) || 0;
          plannerCloudConnected = true;
          plannerCloudLastSyncedJson = plannerCloudStateJson(remote?.state);
          const merged = mergePlannerStates(remote?.state, { ...outgoing, activePlannerId });
          applyPlannerState(merged);
          plannerCloudDirty = true;
        }
      }
    })().finally(() => {
      plannerCloudSavePromise = null;
      if (plannerCloudDirty && plannerCloudConnected && plannerCloudUserId === userId && plannerCloudGeneration === generation) {
        queuePlannerCloudSave(5000);
      }
    });
    return plannerCloudSavePromise;
  }

  async function syncPlannerCloudAccount(userId, { force = false, preserveLocal = false } = {}) {
    const nextUserId = String(userId || '');
    if (!nextUserId) {
      plannerCloudGeneration += 1;
      clearTimeout(plannerCloudSaveTimer);
      plannerCloudSaveTimer = 0;
      plannerCloudUserId = '';
      plannerStorageUserId = '';
      plannerCloudHydrated = true;
      plannerCloudConnected = false;
      plannerCloudDirty = false;
      plannerCloudRevision = 0;
      plannerCloudLastSyncedJson = '';
      plannerCloudLastReadAt = 0;
      plannerCloudRefreshPromise = null;
      applyPlannerState(readPlannerStateForScope(''));
      return;
    }
    if (!force && plannerCloudUserId === nextUserId && plannerCloudHydrated) return;

    const sameAccount = plannerCloudUserId === nextUserId;
    const keepUnsyncedLocal = preserveLocal || (sameAccount && plannerCloudDirty);
    const generation = ++plannerCloudGeneration;
    clearTimeout(plannerCloudSaveTimer);
    plannerCloudSaveTimer = 0;
    plannerCloudUserId = nextUserId;
    plannerStorageUserId = nextUserId;
    plannerCloudHydrated = false;
    plannerCloudConnected = false;
    if (!keepUnsyncedLocal) plannerCloudDirty = false;
    plannerCloudRevision = 0;
    plannerCloudLastSyncedJson = '';

    const hasScoped = hasPlannerStorage(nextUserId);
    let importedLegacy = false;
    let localState;
    if (sameAccount && keepUnsyncedLocal) localState = capturePlannerState();
    else if (hasScoped) localState = readPlannerStateForScope(nextUserId);
    else if (canImportLegacyPlannerData(nextUserId)) {
      localState = readPlannerStateForScope('');
      importedLegacy = plannerStateHasData(localState);
    } else localState = normalizePlannerState(null);
    applyPlannerState(localState);

    const cloud = window.TeacherTilesLessonPlannerCloud;
    if (!cloud?.load || !cloud?.save) return;
    const migrated = (() => { try { return localStorage.getItem(plannerMigrationKey(nextUserId)) === '1'; } catch { return false; } })();
    const cachedMeta = !force && migrated ? readPlannerCloudMeta(nextUserId) : null;
    if (cachedMeta?.syncedJson && cachedMeta.checkedAt > 0 && Date.now() - cachedMeta.checkedAt < PLANNER_CLOUD_RECHECK_TTL) {
      plannerCloudRevision = cachedMeta.revision;
      plannerCloudConnected = true;
      plannerCloudHydrated = true;
      plannerCloudLastReadAt = cachedMeta.checkedAt;
      plannerCloudLastSyncedJson = cachedMeta.syncedJson;
      plannerCloudDirty = plannerCloudStateJson(localState) !== cachedMeta.syncedJson;
      applyPlannerState(localState);
      if (plannerCloudDirty) queuePlannerCloudSave();
      return;
    }
    try {
      const remote = await cloud.load();
      if (plannerCloudGeneration !== generation || plannerCloudUserId !== nextUserId) return;
      plannerCloudLastReadAt = Date.now();
      const remoteState = normalizePlannerState(remote?.state);
      const remoteJson = plannerCloudStateJson(remoteState);
      let chosen;
      let shouldSave = false;

      if (remote?.exists) {
        if (keepUnsyncedLocal) {
          chosen = mergePlannerStates(remoteState, localState);
          shouldSave = plannerCloudStateJson(chosen) !== remoteJson;
        } else if (!migrated && plannerStateHasData(localState)) {
          chosen = mergePlannerStates(localState, remoteState);
          shouldSave = plannerCloudStateJson(chosen) !== remoteJson;
        } else chosen = remoteState;
      } else {
        chosen = localState;
        shouldSave = plannerStateHasData(chosen);
      }
      const localActive = localState.activePlannerId;
      chosen.activePlannerId = chosen.planners.some(planner => planner.id === localActive) ? localActive : chosen.planners[0]?.id || '';

      plannerCloudRevision = Number(remote?.revision) || 0;
      plannerCloudConnected = true;
      plannerCloudHydrated = true;
      plannerCloudLastSyncedJson = remoteJson;
      plannerCloudDirty = shouldSave;
      applyPlannerState(chosen);
      if (!shouldSave) {
        markPlannerCloudMigrated(nextUserId, { claimLegacy: importedLegacy });
        writePlannerCloudMeta(nextUserId);
      } else {
        await flushPlannerCloudSave();
        if (!plannerCloudDirty) markPlannerCloudMigrated(nextUserId, { claimLegacy: importedLegacy });
      }
    } catch (error) {
      if (plannerCloudGeneration !== generation || plannerCloudUserId !== nextUserId) return;
      plannerCloudConnected = false;
      plannerCloudHydrated = false;
      plannerCloudDirty = keepUnsyncedLocal || plannerCloudDirty;
      console.warn('TeacherTiles could not load lesson planner data from the cloud', error);
    }
  }

  function refreshPlannerCloudFromCloud({ force = false } = {}) {
    const userId = plannerCloudUserId || String(window.TeacherTilesAuth?.user?.uid || '');
    if (!userId) return Promise.resolve();
    if (!force && plannerCloudLastReadAt && Date.now() - plannerCloudLastReadAt < PLANNER_CLOUD_RECHECK_TTL) return Promise.resolve();
    if (plannerCloudRefreshPromise) return plannerCloudRefreshPromise;
    plannerCloudRefreshPromise = (async () => {
      if (plannerCloudDirty) await flushPlannerCloudSave();
      if (plannerCloudDirty) return;
      await syncPlannerCloudAccount(userId, { force: true });
    })().finally(() => { plannerCloudRefreshPromise = null; });
    return plannerCloudRefreshPromise;
  }

  function readLegacyBlocks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(plannerStorageKey(LEGACY_STORAGE_KEY)) || '[]');
      return Array.isArray(parsed) ? parsed.map(normalizeBlock).filter(Boolean).slice(0, 2500) : [];
    } catch {
      return [];
    }
  }

  function readPlanners() {
    try {
      const parsed = JSON.parse(localStorage.getItem(plannerStorageKey(PLANNERS_STORAGE_KEY)) || 'null');
      if (Array.isArray(parsed)) return parsed.map(normalizePlanner).filter(Boolean).slice(0, PAID_PLANNER_LIMIT);
    } catch {}
    const legacy = readLegacyBlocks();
    return legacy.length ? [{ id: 'planner-migrated-default', name: 'My Planner', color: COLORS[0].id, blocks: legacy, scheduleId: '', settings: { showWeekends: false, showTimeSlotLines: true } }] : [];
  }

  function readActivePlannerId() {
    try { return String(localStorage.getItem(plannerStorageKey(ACTIVE_PLANNER_KEY)) || ''); } catch { return ''; }
  }

  function activePlanner() {
    return planners.find(planner => planner.id === activePlannerId) || null;
  }

  function hasPlannerSubscription() {
    return TeacherTilesPlanAccess.premium();
  }

  function plannerAccess(){
    return TeacherTilesPlanAccess.get('planners',planners);
  }
  function usablePlanners(){
    const access=plannerAccess();
    return planners.filter(p=>access.allowed(p.id));
  }
  function plannerLimit() {
    return hasPlannerSubscription() ? PAID_PLANNER_LIMIT : FREE_PLANNER_LIMIT;
  }

  function savePlanners() {
    try {
      localStorage.setItem(plannerStorageKey(PLANNERS_STORAGE_KEY), JSON.stringify(planners));
      if (activePlannerId) localStorage.setItem(plannerStorageKey(ACTIVE_PLANNER_KEY), activePlannerId);
      else localStorage.removeItem(plannerStorageKey(ACTIVE_PLANNER_KEY));
    } catch {}
    queuePlannerCloudSave();
  }

  function readBlocks() {
    const planner = activePlanner();
    return planner ? planner.blocks.map(block => ({ ...block })) : [];
  }

  function publishPlannerChange() {
    const snapshot = blocks.map(block => ({ ...block }));
    const planner = activePlanner();
    window.TeacherTilesRefreshLessonPlannerTiles?.(snapshot);
    window.dispatchEvent(new CustomEvent('teachertiles:lessonplannerchange', {
      detail: { blocks: snapshot, plannerId: planner?.id || '', plannerName: planner?.name || '' }
    }));
  }

  function saveBlocks() {
    blocks.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
    const planner = activePlanner();
    if (planner) planner.blocks = blocks.map(block => ({ ...block }));
    savePlanners();
    try { localStorage.setItem(plannerStorageKey(LEGACY_STORAGE_KEY), JSON.stringify(blocks)); } catch {}
    publishPlannerChange();
  }

  function blocksForDate(date) {
    const key = typeof date === 'string' ? date : dateKey(date);
    return blocks.filter(block => block.date === key).sort((a, b) => a.start.localeCompare(b.start));
  }

  function isTeachingDate(value){return window.TeacherTilesTeachingCalendar.teaching(typeof value==='string'?value:dateKey(value),activePlanner()?.calendar);}

  function scheduleForDate(date) {
    if(!isTeachingDate(date))return [];
    const target = typeof date === 'string' ? fromDateKey(date) : atNoon(date);
    const schedule = activeSavedSchedule()?.blocks || [];
    const weekday = target.getDay();
    return schedule.filter(item => item.repeat === 'weekly' ? item.weekday === weekday : weekday >= 1 && weekday <= 5)
      .slice().sort((a, b) => a.start.localeCompare(b.start));
  }

  function scheduleRepeatLabel(item) {
    if (item.repeat === 'weekly') return `Every ${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][item.weekday]}`;
    return 'Every weekday';
  }

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }


  function plannerColor(planner, skin = window.TeacherTilesPlannerSkins.equipped(planner.skin)) {
    const id = skin ? planner.skinColors?.[skin] : planner.color;
    return COLORS.find(color => color.id === id) || DEFAULT_COVER_COLOR;
  }

  const librarySearch = document.getElementById('lesson-planner-search');
  const noResults = document.getElementById('lesson-planner-no-results');
  function closeBookPopovers() {
    libraryGrid.querySelectorAll('.planner-book-popover:not([hidden])').forEach(panel => { panel.hidden = true; });
    libraryGrid.querySelectorAll('.planner-book-tool-button[aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    window.TeacherTilesPlannerSkins.close();
  }
  library.addEventListener('pointerdown', event => {
    if (!event.target.closest('.planner-book-popover,.planner-book-tool-button')) closeBookPopovers();
  });
  function filterLibrary() {
    const query = librarySearch.value.trim().toLocaleLowerCase();
    let matches = 0;
    for (const card of libraryGrid.querySelectorAll('.planner-book-card')) {
      const name = card.querySelector('.planner-book-embossed-title').textContent;
      card.hidden = !name.toLocaleLowerCase().includes(query);
      if (!card.hidden) matches++;
    }
    noResults.hidden = !query || matches > 0;
    createPlannerButton.hidden = !!query;
  }
  librarySearch.addEventListener('input', () => {
    closeBookPopovers();
    filterLibrary();
  });

  function renderLibrary() {
    if (!libraryGrid) return;
    window.TeacherTilesPlannerSkins.close();
    const limit = plannerLimit();
    const paid = hasPlannerSubscription();
    libraryLimit.textContent = `${planners.length} / ${limit} Planners`;
    libraryLimit.title = `${planners.length} of ${limit} planners used`;
    libraryPlan.innerHTML = paid ? '<svg viewBox="0 0 48 48" aria-hidden="true"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg> Premium' : 'Basic';
    const upgrade=document.getElementById('lesson-planner-library-upgrade');upgrade.hidden=paid;upgrade.innerHTML=paid?'':'<svg viewBox="0 0 48 48" aria-hidden="true"><use href="assets/ui/subscriber-crown.svg?v=20260926#crown"/></svg> Up to 10 planners with Premium';
    libraryPlan.classList.toggle('is-subscriber', paid);
    createPlannerButton.disabled = planners.length >= limit;
    createPlannerButton.setAttribute('aria-disabled', String(createPlannerButton.disabled));
    createPlannerButton.title = createPlannerButton.disabled ? `Planner limit reached (${limit})` : 'Create planner';
    const access=plannerAccess();
    libraryGrid.replaceChildren();
    planners.forEach(planner => {
      const color = plannerColor(planner);
      const card = make('article', 'planner-book-card');
      card.dataset.plannerId = planner.id;
      card.dataset.plannerColor = color.id;
      card.style.setProperty('--planner-book-color', color.value);
      card.style.setProperty('--planner-book-ink', color.ink);

      const open = make('div', 'planner-book-open');
      open.setAttribute('role', 'button');
      open.tabIndex = 0;
      open.setAttribute('aria-label', `Open ${planner.name}`);
      open.innerHTML = '<span class="planner-book-art" aria-hidden="true"><span class="planner-book-loop"></span><span class="planner-book-cover"><span class="planner-book-cover-label"><b class="planner-book-embossed-title"></b><small>LESSON PLANNER</small></span><span class="planner-book-elastic"></span></span><span class="planner-book-binding">' + '<span></span>'.repeat(12) + '</span></span><span class="planner-book-copy"><strong title="Double-click to rename"></strong><em></em></span>';
      open.querySelector('.planner-book-embossed-title').textContent = planner.name;
      card.style.setProperty('--planner-title-size', planner.name.length > 38 ? '6.5cqi' : planner.name.length > 22 ? '11cqi' : '14cqi');
      const name = open.querySelector('strong');
      name.textContent = planner.name;
      const count = planner.blocks.length;
      open.querySelector('.planner-book-copy>em').textContent = `${count} ${count === 1 ? 'lesson block' : 'lesson blocks'}`;
      open.addEventListener('click', event => {
        if (event.target.closest('.planner-book-copy strong,.planner-book-name-input')) return;
        openPlannerBook(planner.id);
      });
      open.addEventListener('keydown', event => {
        if (event.target !== open || !['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        openPlannerBook(planner.id);
      });
      name.addEventListener('dblclick', event => {
        event.preventDefault();
        event.stopPropagation();
        beginPlannerRename(card, planner);
      });

      const customize = make('button', 'planner-book-tool-button planner-book-customize');
      customize.type = 'button';
      customize.title = 'Planner color';
      customize.setAttribute('aria-label', `Change ${planner.name} color`);
      customize.setAttribute('aria-expanded', 'false');
      const brush = document.querySelector('#customize-toggle svg');
      if (brush) customize.appendChild(brush.cloneNode(true));
      else customize.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.7 3.9a1.5 1.5 0 0 1 2.1 2.1l-8.2 8.2-2.8-2.8 8.9-7.5Z"/><path d="M8.8 12.4c-1.9 0-3.4 1.5-3.4 3.4 0 1.4-.7 2.6-2.1 3.5 1.2.7 2.7 1.1 4.2 1.1 3.2 0 5.4-1.8 5.4-4.4 0-1.9-1.8-3.6-4.1-3.6Z"/></svg>';

      const colorPanel = make('div', 'planner-book-popover planner-book-color-panel');
      colorPanel.hidden = true;
      const colors = make('div', 'planner-book-colors');
      colors.setAttribute('aria-label', `${planner.name} color`);
      [DEFAULT_COVER_COLOR,...COLORS].forEach(option => {
        const swatch = make('button', 'planner-book-color');
        if(option.id==='default'){swatch.classList.add('planner-book-color--default');swatch.textContent='Default';}
        swatch.type = 'button';
        swatch.title = option.name;
        swatch.setAttribute('aria-label', `Use ${option.name} for ${planner.name}`);
        swatch.setAttribute('aria-pressed', String(option.id === color.id));
        swatch.classList.toggle('is-selected', option.id === color.id);
        swatch.style.setProperty('--planner-swatch', option.value);
        swatch.addEventListener('click', event => {
          event.stopPropagation();
          const skin = window.TeacherTilesPlannerSkins.equipped(planner.skin);
          if(skin){planner.skinColors ||= {};planner.skinColors[skin]=option.id;}
          else planner.color = option.id;
          savePlanners();
          renderLibrary();
        });
        colors.append(swatch);
      });
      colorPanel.append(colors);

      const settings = make('button', 'planner-book-tool-button planner-book-settings');
      settings.type = 'button';
      settings.title = 'Planner settings';
      settings.setAttribute('aria-label', `Open ${planner.name} settings`);
      settings.setAttribute('aria-expanded', 'false');
      settings.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 3-.6 3-2 1-2.8-1-2 3.5 2.2 2v2L1.6 16l2 3.5 2.8-1 2 1L9 22h4l.6-2.5 2-1 2.8 1 2-3.5-2.2-2.5v-2l2.2-2-2-3.5-2.8 1-2-1L13 3Z"/><circle cx="11" cy="12.5" r="3"/></svg>';

      const settingsPanel = make('div', 'planner-book-popover planner-book-settings-panel');
      settingsPanel.hidden = true;
      const actions = make('div', 'planner-book-actions');
      const collaborate = make('button', 'planner-library-collaborate', 'Collaborate');
      collaborate.type = 'button';
      collaborate.dataset.comingSoon = 'Coming soon';
      collaborate.setAttribute('aria-label', 'Collaborate — coming soon');
      collaborate.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); });
      const remove = make('button', 'planner-library-delete', 'Delete');
      remove.type = 'button';
      remove.addEventListener('click', event => {
        event.stopPropagation();
        if (!confirm(`Delete “${planner.name}” and its lesson blocks? Shared schedules and templates will be kept.`)) return;
        planners = planners.filter(item => item.id !== planner.id);
        if (activePlannerId === planner.id) activePlannerId = planners[0]?.id || '';
        blocks = readBlocks();
        savePlanners();
        try { localStorage.setItem(plannerStorageKey(LEGACY_STORAGE_KEY), JSON.stringify(blocks)); } catch {}
        publishPlannerChange();
        renderLibrary();
      });
      actions.append(collaborate, remove);
      settingsPanel.append(actions);

      const toggleBookPopover = (event, button, popover) => {
        event.preventDefault();
        event.stopPropagation();
        const shouldOpen = popover.hidden;
        closeBookPopovers();
        if (shouldOpen) {
          popover.hidden = false;
          button.setAttribute('aria-expanded', 'true');
        }
      };
      customize.addEventListener('click', event => toggleBookPopover(event, customize, colorPanel));
      settings.addEventListener('click', event => toggleBookPopover(event, settings, settingsPanel));
      card.append(open, customize, settings, colorPanel, settingsPanel);
      window.TeacherTilesPlannerSkins.mount(card, planner, {save:savePlanners, render:renderLibrary, colorForSkin:id=>plannerColor(planner,id), openShop:id=>{closePlanner();window.TeacherTilesShop?.openProduct(id);}});
      access.decorate(card,planner);
      libraryGrid.append(card);
    });
    libraryGrid.append(createPlannerButton);
    access.offer(libraryGrid);
    filterLibrary();
  }

  function beginPlannerRename(card, planner) {
    const title = card.querySelector('.planner-book-copy strong');
    if (!title || card.querySelector('.planner-book-name-input')) return;
    const input = make('input', 'planner-book-name-input');
    input.type = 'text';
    input.maxLength = 60;
    input.value = planner.name;
    title.replaceWith(input);
    input.addEventListener('pointerdown', event => event.stopPropagation());
    input.addEventListener('click', event => event.stopPropagation());
    input.addEventListener('dblclick', event => event.stopPropagation());
    input.focus({ preventScroll: true });
    input.select();
    let done = false;
    const finish = cancel => {
      if (done) return;
      done = true;
      if (!cancel) planner.name = cleanPlannerName(input.value, planner.name);
      savePlanners();
      publishPlannerChange();
      renderLibrary();
    };
    input.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Enter') { event.preventDefault(); finish(false); }
      if (event.key === 'Escape') { event.preventDefault(); finish(true); }
    });
    input.addEventListener('blur', () => finish(false), { once: true });
  }

  function createPlanner() {
    const limit = plannerLimit();
    if (planners.length >= limit) { renderLibrary(); return; }
    const planner = {
      id: plannerId(),
      name: `Planner ${planners.length + 1}`,
      color: 'default',
      skinColors: {},
      blocks: [],
      scheduleId: planningLibrary.schedules[0]?.id || '',
      settings: { showWeekends: false, showTimeSlotLines: true }
    };
    planners.push(planner);
    activePlannerId = planner.id;
    savePlanners();
    renderLibrary();
    requestAnimationFrame(() => {
      const card = libraryGrid.querySelector(`[data-planner-id="${CSS.escape(planner.id)}"]`);
      if (card) beginPlannerRename(card, planner);
    });
  }

  function showPlannerLibrary({ focus = true } = {}) {
    librarySearch.value = '';
    cancelLessonDrag?.();
    closeEditor();
    closeScheduling();
    closeTemplates();
    closeSettingsMenu();
    plannerWindow.hidden = true;
    plannerWindow.setAttribute('aria-hidden', 'true');
    library.hidden = false;
    library.setAttribute('aria-hidden', 'false');
    renderLibrary();
    if (focus) requestAnimationFrame(() => library.querySelector('h1').focus({ preventScroll: true }));
  }

  function openPlannerBook(id) {
    if(!plannerAccess().allowed(id)){showPlannerLibrary();plannerAccess().action();return;}
    const planner = planners.find(item => item.id === id);
    if (!planner) { showPlannerLibrary(); return; }
    activePlannerId = planner.id;
    if (!activeSavedSchedule(planner) && planningLibrary.schedules.length) { planner.scheduleId = planningLibrary.schedules[0].id; savePlanners(); }
    closeScheduling();
    closeTemplates();
    closeSettingsMenu();
    blocks = planner.blocks.map(block => ({ ...block }));
    savePlanners();
    try { localStorage.setItem(plannerStorageKey(LEGACY_STORAGE_KEY), JSON.stringify(blocks)); } catch {}
    plannerTitle.textContent = planner.name;
    syncPlannerSettingsUi();
    library.hidden = true;
    library.setAttribute('aria-hidden', 'true');
    plannerWindow.hidden = false;
    plannerWindow.setAttribute('aria-hidden', 'false');
    currentDate = atNoon(new Date());
    selectedDate = atNoon(new Date());
    renderAll({ autoScrollTimeline: true });
    publishPlannerChange();
    requestAnimationFrame(() => document.getElementById('lesson-planner-new')?.focus({ preventScroll: true }));
  }

  function renderScheduleColors() {
    schedulingColors.replaceChildren();
    COLORS.forEach(color => {
      const button = make('button', 'lesson-planner-color');
      button.type = 'button';
      button.style.setProperty('--lesson-color', color.value);
      button.title = color.name;
      button.setAttribute('aria-label', `${color.name} schedule color`);
      button.setAttribute('aria-pressed', String(color.id === scheduleEditorColor));
      button.classList.toggle('is-selected', color.id === scheduleEditorColor);
      button.addEventListener('click', () => { scheduleEditorColor = color.id; renderScheduleColors(); });
      schedulingColors.append(button);
    });
  }

  function syncScheduleRepeatUi() {
    schedulingWeekdayWrap.hidden = schedulingRepeat.value !== 'weekly';
  }

  function resetScheduleForm() {
    editingScheduleId = '';
    schedulingForm.reset();
    schedulingStart.value = '08:00';
    schedulingEnd.value = '09:00';
    schedulingRepeat.value = 'daily';
    schedulingWeekday.value = '1';
    scheduleEditorColor = COLORS[0].id;
    schedulingCancel.hidden = true;
    schedulingForm.querySelector('.lesson-planner-schedule-save').textContent = 'Add Schedule Block';
    syncScheduleRepeatUi();
    renderScheduleColors();
  }

  function syncScheduleLibraryUi() {
    if (!scheduleLibrarySelect) return;
    const selected = managedSavedSchedule();
    scheduleLibrarySelect.replaceChildren();
    if (!planningLibrary.schedules.length) scheduleLibrarySelect.append(new Option('No saved schedules', ''));
    planningLibrary.schedules.forEach(schedule => scheduleLibrarySelect.append(new Option(schedule.name, schedule.id)));
    scheduleLibrarySelect.value = selected?.id || '';
    scheduleLibraryCount.textContent = `${planningLibrary.schedules.length} / ${MAX_SAVED_SCHEDULES}`;
    scheduleLibraryNew.disabled = planningLibrary.schedules.length >= MAX_SAVED_SCHEDULES;
    scheduleLibraryNew.title = scheduleLibraryNew.disabled ? 'Saved schedule limit reached' : 'Create a new saved schedule';
    scheduleLibraryRename.disabled = !selected;
    scheduleLibraryDelete.disabled = !selected;
    [...schedulingForm.elements].forEach(element => { element.disabled = !selected; });
    schedulingForm.classList.toggle('is-disabled', !selected);
  }

  function createSavedSchedule() {
    if (planningLibrary.schedules.length >= MAX_SAVED_SCHEDULES) return;
    const schedule = normalizeSavedSchedule({ name: uniqueScheduleName(`Schedule ${planningLibrary.schedules.length + 1}`), blocks: [] }, planningLibrary.schedules.length);
    planningLibrary.schedules.push(schedule);
    if (schedulingLibraryMode) libraryScheduleId = schedule.id;
    else {
      const planner = activePlanner();
      if (planner) planner.scheduleId = schedule.id;
    }
    savePlanningLibrary();
    savePlanners();
    resetScheduleForm();
    syncScheduleLibraryUi();
    renderSchedulingList();
    if (!schedulingLibraryMode && activePlanner()) renderAll();
  }

  function renameSavedSchedule() {
    const schedule = managedSavedSchedule();
    if (!schedule) return;
    const value = prompt('Rename saved schedule', schedule.name);
    if (value == null) return;
    const cleaned = String(value).replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!cleaned) return;
    schedule.name = cleaned;
    savePlanningLibrary();
    syncScheduleLibraryUi();
  }

  function deleteSavedSchedule() {
    const schedule = managedSavedSchedule();
    if (!schedule || !confirm(`Delete saved schedule “${schedule.name}”? This removes the shared schedule, but does not delete any planners or lesson blocks.`)) return;
    planningLibrary.schedules = planningLibrary.schedules.filter(item => item.id !== schedule.id);
    const fallback = planningLibrary.schedules[0]?.id || '';
    planners.forEach(planner => { if (planner.scheduleId === schedule.id) planner.scheduleId = fallback; });
    if (libraryScheduleId === schedule.id) libraryScheduleId = fallback;
    savePlanningLibrary();
    savePlanners();
    resetScheduleForm();
    syncScheduleLibraryUi();
    renderSchedulingList();
    if (!schedulingLibraryMode && activePlanner()) renderAll();
  }

  function renderSchedulingList() {
    const savedSchedule = managedSavedSchedule();
    const schedule = savedSchedule?.blocks || [];
    schedulingCount.textContent = savedSchedule ? `${schedule.length} ${schedule.length === 1 ? 'block' : 'blocks'}` : 'No schedule selected';
    schedulingList.replaceChildren();
    if (!savedSchedule) {
      const empty = make('div', 'lesson-planner-schedule-list__empty');
      empty.innerHTML = '<span aria-hidden="true">＋</span><strong>No saved schedule selected</strong><small>Create a saved schedule above, then add recurring background sections.</small>';
      schedulingList.append(empty);
      return;
    }
    if (!schedule.length) {
      const empty = make('div', 'lesson-planner-schedule-list__empty');
      empty.innerHTML = '<span aria-hidden="true">＋</span><strong>No schedule blocks yet</strong><small>Add a recurring time block on the left.</small>';
      schedulingList.append(empty);
      return;
    }
    schedule.slice().sort((a,b)=>a.start.localeCompare(b.start)).forEach(item => {
      const color = blockColor(item.color);
      const row = make('article', 'lesson-planner-schedule-item');
      row.style.setProperty('--lesson-color', color.value);
      row.innerHTML = '<i aria-hidden="true"></i><div><strong></strong><span></span><small></small></div><div class="lesson-planner-schedule-item__actions"></div>';
      row.querySelector('strong').textContent = item.label;
      row.querySelector('span').textContent = `${timeLabel(item.start)}–${timeLabel(item.end)}`;
      row.querySelector('small').textContent = scheduleRepeatLabel(item);
      const actions = row.querySelector('.lesson-planner-schedule-item__actions');
      const edit = make('button', '', 'Edit'); edit.type='button';
      const remove = make('button', 'is-delete', 'Delete'); remove.type='button';
      edit.addEventListener('click', () => {
        editingScheduleId = item.id;
        schedulingLabel.value = item.label;
        schedulingStart.value = item.start;
        schedulingEnd.value = item.end;
        schedulingRepeat.value = item.repeat;
        schedulingWeekday.value = String(item.weekday);
        scheduleEditorColor = item.color;
        schedulingCancel.hidden = false;
        schedulingForm.querySelector('.lesson-planner-schedule-save').textContent = 'Save Changes';
        syncScheduleRepeatUi(); renderScheduleColors(); schedulingLabel.focus({preventScroll:true}); schedulingLabel.select();
      });
      remove.addEventListener('click', () => {
        const savedSchedule = activeSavedSchedule(); if (!savedSchedule) return;
        savedSchedule.blocks = savedSchedule.blocks.filter(scheduleItem => scheduleItem.id !== item.id);
        if (editingScheduleId === item.id) resetScheduleForm();
        savePlanningLibrary(); publishPlannerChange(); renderSchedulingList(); renderAll();
      });
      actions.append(edit, remove); row.append(actions); schedulingList.append(row);
    });
  }

  function resetTemplateForm() {
    editingTemplateId = '';
    templateForm.reset();
    templateDescriptionCount.textContent = '0';
    templateCancel.hidden = true;
    templateForm.querySelector('.lesson-planner-template-save').textContent = 'Add Template';
  }

  function renderTemplateList() {
    const plannerTemplates = planningLibrary.templates || [];
    templateCount.textContent = `${plannerTemplates.length} ${plannerTemplates.length === 1 ? 'template' : 'templates'}`;
    templateList.replaceChildren();
    if (!plannerTemplates.length) {
      const empty = make('div', 'lesson-planner-template-list__empty');
      empty.innerHTML = '<span aria-hidden="true">T</span><strong>No lesson templates yet</strong><small>Create reusable Plans and notes text on the left.</small>';
      templateList.append(empty);
      return;
    }
    plannerTemplates.forEach(item => {
      const row = make('article', 'lesson-planner-template-item');
      row.innerHTML = '<div><strong></strong><p></p></div><div class="lesson-planner-template-item__actions"></div>';
      row.querySelector('strong').textContent = item.name;
      row.querySelector('p').textContent = item.description;
      const actions = row.querySelector('.lesson-planner-template-item__actions');
      const edit = make('button', '', 'Edit'); edit.type = 'button';
      const remove = make('button', 'is-delete', 'Delete'); remove.type = 'button';
      edit.addEventListener('click', () => {
        editingTemplateId = item.id;
        templateName.value = item.name;
        templateDescription.value = item.description;
        templateDescriptionCount.textContent = String(item.description.length);
        templateCancel.hidden = false;
        templateForm.querySelector('.lesson-planner-template-save').textContent = 'Save Changes';
        templateName.focus({ preventScroll: true });
        templateName.select();
      });
      remove.addEventListener('click', () => {
        planningLibrary.templates = planningLibrary.templates.filter(template => template.id !== item.id);
        if (editingTemplateId === item.id) resetTemplateForm();
        savePlanningLibrary();
        renderTemplateList();
        renderTemplatePicker();
      });
      actions.append(edit, remove);
      row.append(actions);
      templateList.append(row);
    });
  }

  function renderTemplatePicker() {
    if (!templatePicker) return;
    const plannerTemplates = planningLibrary.templates || [];
    const current = templatePicker.value;
    templatePicker.replaceChildren(new Option('Choose a template…', ''));
    plannerTemplates.forEach(item => templatePicker.append(new Option(item.name, item.id)));
    templatePicker.value = plannerTemplates.some(item => item.id === current) ? current : '';
    templatePicker.disabled = !plannerTemplates.length;
    templatePickerWrap?.classList.toggle('is-empty', !plannerTemplates.length);
  }

  function openTemplates() {
    closeScheduling();
    resetTemplateForm();
    renderTemplateList();
    templatesPanel.hidden = false;
    templatesPanel.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => templateName.focus({ preventScroll: true }));
  }

  function closeTemplates() {
    if (!templatesPanel) return;
    templatesPanel.hidden = true;
    templatesPanel.setAttribute('aria-hidden', 'true');
    editingTemplateId = '';
  }

  function openScheduling(preset = null, options = {}) {
    schedulingLibraryMode = options.fromLibrary === true;
    if (!schedulingLibraryMode && !activePlanner()) return;
    if (scheduleLibraryLabel) scheduleLibraryLabel.textContent = schedulingLibraryMode ? 'Saved schedule to edit' : 'Schedule used by this planner';
    if (schedulingHelp) schedulingHelp.textContent = schedulingLibraryMode
      ? 'Save up to 4 shared schedules. Any planner can use them, and they stay saved if a planner book is deleted.'
      : 'Save up to 4 shared schedules and choose which one this planner displays. Saved schedules stay even if a planner book is deleted.';
    if (schedulingLibraryMode && !planningLibrary.schedules.some(schedule => schedule.id === libraryScheduleId)) {
      libraryScheduleId = planningLibrary.schedules[0]?.id || '';
    }
    closeTemplates();
    resetScheduleForm();
    if (preset) {
      schedulingStart.value = preset.start || schedulingStart.value;
      schedulingEnd.value = preset.end || schedulingEnd.value;
      schedulingRepeat.value = preset.repeat || 'weekly';
      schedulingWeekday.value = String(preset.weekday ?? 1);
      syncScheduleRepeatUi();
    }
    syncScheduleLibraryUi();
    renderSchedulingList();
    schedulingPanel.hidden = false;
    schedulingPanel.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => schedulingLabel.focus({ preventScroll: true }));
  }

  function closeScheduling() {
    schedulingPanel.hidden = true;
    schedulingPanel.setAttribute('aria-hidden', 'true');
    editingScheduleId = '';
  }

  function scheduleBackground(item) {
    const color = blockColor(item.color);
    const element = make('div', 'lesson-schedule-background');
    element.style.setProperty('--lesson-color', color.value);
    element.style.setProperty('--lesson-ink', color.ink);
    element.setAttribute('role', 'presentation');
    element.innerHTML = '<div class="lesson-schedule-background__heading"><strong></strong><small></small></div>';
    element.querySelector('strong').textContent = item.label;
    element.querySelector('small').textContent = `${timeLabel(item.start)}–${timeLabel(item.end)}`;
    return element;
  }

  function scheduleVisualMinimum(durationMinutes) {
    if (durationMinutes <= 5) return 34;
    if (durationMinutes <= 10) return 38;
    if (durationMinutes <= 15) return 42;
    return SCHEDULE_HEADING_HEIGHT + 4;
  }

  function scheduleSectionForRange(dateValue, startValue, endValue = '') {
    const date = typeof dateValue === 'string' ? fromDateKey(dateValue) : dateValue;
    const start = minutes(startValue);
    const end = endValue ? minutes(endValue) : start + 5;
    return scheduleForDate(date)
      .filter(item => start >= minutes(item.start) && end <= minutes(item.end))
      .sort((a,b) => (minutes(a.end)-minutes(a.start)) - (minutes(b.end)-minutes(b.start)))[0] || null;
  }

  function renderEditorScheduleContext(section) {
    if (!editorContext) return;
    editorContext.hidden = !section;
    if (!section) return;
    editorContext.style.setProperty('--lesson-color', blockColor(section.color).value);
    editorContextLabel.textContent = section.label;
    editorContextTime.textContent = `${timeLabel(section.start)}–${timeLabel(section.end)}`;
  }

  function updateHeader() {
    const selectedKey = dateKey(selectedDate);
    focusWeekday.textContent = dateKey(new Date()) === selectedKey ? 'TODAY' : weekdayLong.format(selectedDate).toUpperCase();
    focusDay.textContent = String(selectedDate.getDate());
    focusMonth.textContent = monthLong.format(selectedDate);
    viewTabs.forEach(button => {
      const active = button.dataset.plannerView === view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    zoomInput.value = String(VIEWS.indexOf(view));
    if (view === 'day') {
      rangeKicker.textContent = weekdayLong.format(currentDate).toUpperCase();
      rangeTitle.textContent = dayTitle.format(currentDate);
    } else if (view === 'week') {
      const dates = weekDates(currentDate);
      const first = dates[0];
      const last = dates[dates.length - 1];
      rangeKicker.textContent = plannerShowsWeekends() ? 'WEEK VIEW · 7 DAYS' : 'WEEK VIEW · MON–FRI';
      rangeTitle.textContent = first.getMonth() === last.getMonth()
        ? `${monthDay.format(first)}–${last.getDate()}, ${last.getFullYear()}`
        : `${monthDay.format(first)} – ${monthDay.format(last)}, ${last.getFullYear()}`;
    } else if (view === 'month') {
      rangeKicker.textContent = 'MONTH VIEW';
      rangeTitle.textContent = monthLong.format(currentDate);
    } else {
      rangeKicker.textContent = 'YEAR AT A GLANCE';
      rangeTitle.textContent = String(currentDate.getFullYear());
    }
  }

  function renderAgenda() {
    const dayBlocks = blocksForDate(selectedDate);
    agendaCount.textContent = `${dayBlocks.length} ${dayBlocks.length === 1 ? 'block' : 'blocks'}`;
    agendaList.replaceChildren();
    if (!dayBlocks.length) {
      const empty = make('div', 'lesson-planner-agenda__empty');
      empty.innerHTML = isTeachingDate(selectedDate)?'<span aria-hidden="true">✎</span><strong>Open Space</strong><small>Add a lesson block for this day.</small>':'<strong>Non-Teaching Day</strong><small>Use Teaching Calendar to make this day plannable.</small>';
      agendaList.append(empty);
      return;
    }
    dayBlocks.forEach(block => {
      const color = blockColor(block.color);
      const button = make('div', 'lesson-planner-agenda-item');
      button.type = 'button';
      button.style.setProperty('--lesson-color', color.value);
      button.style.setProperty('--lesson-ink', color.ink);
      button.innerHTML = '<i aria-hidden="true"></i><span><strong></strong><small></small></span>';
      button.querySelector('strong').textContent = block.label;
      button.querySelector('small').textContent = `${timeLabel(block.start)}–${timeLabel(block.end)}`;
      attachLessonDrag(button, block);
      button.addEventListener('click', () => openEditor(block));
      agendaList.append(button);
    });
  }

  let cancelLessonDrag=null,suppressLessonClickUntil=0;
  panel.addEventListener('click',event=>{if(performance.now()<suppressLessonClickUntil){event.preventDefault();event.stopImmediatePropagation()}},true);
  function attachLessonDrag(button,block){
    button.dataset.lessonBlock=block.id;
    button.setAttribute('role','button');button.tabIndex=0;
    button.setAttribute('aria-label',`Edit ${block.label}`);
    button.addEventListener('keydown',event=>{
      if(event.target===button&&(event.key==='Enter'||event.key===' ')){
        event.preventDefault();button.click();
      }
    });
    const remove=make('button','lesson-block-delete','×');remove.type='button';
    remove.title=`Delete ${block.label}`;remove.setAttribute('aria-label',remove.title);
    remove.addEventListener('pointerdown',event=>event.stopPropagation());
    remove.addEventListener('dblclick',event=>event.stopPropagation());
    remove.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();
      cancelLessonDrag?.();
      const scrollTop=canvas.scrollTop,scrollLeft=canvas.scrollLeft;
      blocks=blocks.filter(item=>item.id!==block.id);
      saveBlocks();renderAll();canvas.scrollTop=scrollTop;canvas.scrollLeft=scrollLeft;
    });
    button.appendChild(remove);
    button.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      cancelLessonDrag?.();
      const originX=event.clientX,originY=event.clientY,duration=minutes(block.end)-minutes(block.start);
      const sourceColumn=button.closest('.lesson-planner-day-column');
      const sourceRect=sourceColumn?.getBoundingClientRect();
      const sourceMinute=sourceColumn?._minuteFromClientY?sourceColumn._minuteFromClientY(originY):(sourceRect?DAY_START+(originY-sourceRect.top)/sourceRect.height*(DAY_END-DAY_START):minutes(block.start));
      const offset=sourceMinute-minutes(block.start);
      let x=originX,y=originY,dragging=false,ghost=null,target=null,placement=null,placeholder=null,raf=0;
      const clearTarget=()=>{target?.classList.remove('is-lesson-drop-target');target=null;placement=null;placeholder?.remove();placeholder=null};
      const update=()=>{
        if(!dragging)return;
        const bounds=canvas.getBoundingClientRect();
        if(x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom){
          if(y<bounds.top+40)canvas.scrollTop-=12;else if(y>bounds.bottom-40)canvas.scrollTop+=12;
          if(x<bounds.left+30)canvas.scrollLeft-=10;else if(x>bounds.right-30)canvas.scrollLeft+=10;
        }
        ghost.style.left=`${x+14}px`;ghost.style.top=`${y+14}px`;
        clearTarget();
        const hit=document.elementFromPoint(x,y)?.closest('[data-lesson-drop-date]');
        if(hit&&canvas.contains(hit)&&isTeachingDate(hit.dataset.lessonDropDate)){
          target=hit;target.classList.add('is-lesson-drop-target');
          let start=minutes(block.start);
          if(hit.classList.contains('lesson-planner-day-column')){
            const rect=hit.getBoundingClientRect();
            const pointerMinute=hit._minuteFromClientY?hit._minuteFromClientY(y):DAY_START+(y-rect.top)/rect.height*(DAY_END-DAY_START);
            start=Math.round((pointerMinute-offset)/5)*5;
            start=Math.max(0,Math.min(1439-duration,start));
          }
          const exactTime=total=>`${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
          placement={date:hit.dataset.lessonDropDate,start:exactTime(start),end:exactTime(start+duration)};
          placeholder=make('div','lesson-planner-drop-placeholder');
          placeholder.setAttribute('aria-hidden','true');
          placeholder.textContent=`${block.label} · ${timeLabel(placement.start)}–${timeLabel(placement.end)}`;
          if(hit.classList.contains('lesson-planner-day-column')){
            const visibleStart=Math.max(DAY_START,start),visibleEnd=Math.min(DAY_END,start+duration);
            if(hit._timelineYForMinute){
              const top=hit._timelineYForMinute(visibleStart),bottom=hit._timelineYForMinute(visibleEnd);
              placeholder.style.top=`${top}px`;
              placeholder.style.height=`${Math.max(38,bottom-top)}px`;
            }else{
              placeholder.style.top=`${(visibleStart-DAY_START)/(DAY_END-DAY_START)*100}%`;
              placeholder.style.height=`${Math.max(0,visibleEnd-visibleStart)/(DAY_END-DAY_START)*100}%`;
              placeholder.style.minHeight='52px';
            }
          }
          hit.appendChild(placeholder);
          ghost.textContent=`${block.label} · ${monthDay.format(fromDateKey(placement.date))} · ${timeLabel(placement.start)}–${timeLabel(placement.end)}`;
        }else ghost.textContent=`${block.label} · Drop on a day or time`;
        raf=requestAnimationFrame(update);
      };
      const cleanup=()=>{
        cancelAnimationFrame(raf);clearTarget();ghost?.remove();button.classList.remove('is-lesson-dragging');
        window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key);
        if(button.hasPointerCapture(event.pointerId))button.releasePointerCapture(event.pointerId);
        cancelLessonDrag=null;
      };
      const cancel=()=>{if(dragging)suppressLessonClickUntil=performance.now()+250;cleanup()};
      const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel()}};
      const move=e=>{
        if(e.pointerId!==event.pointerId)return;x=e.clientX;y=e.clientY;
        if(!dragging&&Math.hypot(x-originX,y-originY)>=6){
          dragging=true;button.setPointerCapture(event.pointerId);button.classList.add('is-lesson-dragging');
          ghost=make('div','lesson-planner-drag-preview');ghost.setAttribute('aria-hidden','true');document.body.appendChild(ghost);update();
        }
        if(dragging)e.preventDefault();
      };
      const finish=e=>{
        if(e.pointerId!==event.pointerId)return;
        if(!dragging){cleanup();return}
        x=e.clientX;y=e.clientY;cancelAnimationFrame(raf);update();
        const next=placement;const scrollTop=canvas.scrollTop,scrollLeft=canvas.scrollLeft;
        suppressLessonClickUntil=performance.now()+250;cleanup();
        if(!next||!blocks.includes(block))return;
        if(next.date===block.date&&next.start===block.start)return;
        Object.assign(block,next);selectedDate=fromDateKey(next.date);saveBlocks();renderAll();canvas.scrollTop=scrollTop;canvas.scrollLeft=scrollLeft;
      };
      cancelLessonDrag=cancel;
      window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);window.addEventListener('keydown',key);
    });
  }

  function lessonBlockButton(block, compact = false) {
    const color = blockColor(block.color);
    const button = make('div', compact ? 'lesson-calendar-chip' : 'lesson-schedule-block');
    button.type = 'button';
    button.style.setProperty('--lesson-color', color.value);
    button.style.setProperty('--lesson-ink', color.ink);
    button.title = `${block.label} · ${timeLabel(block.start)}–${timeLabel(block.end)}`;
    if (compact) {
      button.innerHTML = '<i aria-hidden="true"></i><span></span>';
      button.querySelector('span').textContent = block.label;
    } else {
      button.innerHTML = '<strong></strong><small></small><p></p>';
      button.querySelector('strong').textContent = block.label;
      button.querySelector('small').textContent = `${timeLabel(block.start)}–${timeLabel(block.end)}`;
      button.querySelector('p').innerHTML = window.TeacherTilesLessonText.html(block);
    }
    attachLessonDrag(button,block);
    button.addEventListener('click', event => { event.stopPropagation(); openEditor(block); });
    return button;
  }

  function renderSchedule(dates) {
    const schedule = make('section', `lesson-planner-schedule lesson-planner-schedule--${dates.length === 1 ? 'day' : 'week'}`);
    schedule.classList.toggle('is-no-time-slots', activePlanner()?.settings?.showTimeSlotLines === false);
    const head = make('header', 'lesson-planner-schedule__head');
    head.style.setProperty('--planner-days', dates.length);
    head.append(make('span', 'lesson-planner-time-corner', 'TIME'));
    dates.forEach(date => {
      const button = make('button', 'lesson-planner-day-heading');
      button.type = 'button';
      button.classList.toggle('is-today', dateKey(date) === dateKey(new Date()));
      button.classList.toggle('is-selected', dateKey(date) === dateKey(selectedDate));
      button.innerHTML = '<span></span><strong></strong>';
      button.querySelector('span').textContent = weekdayLong.format(date).slice(0, 3).toUpperCase();
      button.querySelector('strong').textContent = String(date.getDate());
      button.addEventListener('click', () => { selectedDate = atNoon(date); renderAll(); });
      const unit=window.TeacherTilesTeachingCalendar.unitDay(dateKey(date),activePlanner()?.calendar);if(unit)button.append(make('small','planner-unit-day',`Day ${unit}`));
      head.append(button);
    });

    const body = make('div', 'lesson-planner-schedule__body');
    body.style.setProperty('--planner-days', dates.length);
    const baseMinuteTop = total => ((total - DAY_START) / (DAY_END - DAY_START)) * TIMELINE_HEIGHT;
    const times = make('div', 'lesson-planner-times');
    body.append(times);
    schedule.append(head, body);
    canvas.append(schedule);

    body.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      if (event.target.closest('.lesson-schedule-block,.lesson-block-delete,button,input,textarea,select,[contenteditable="true"]')) return;
      const startY = event.clientY;
      const startScrollTop = canvas.scrollTop;
      let moved = false;
      const move = moveEvent => {
        if (moveEvent.pointerId !== event.pointerId) return;
        const delta = moveEvent.clientY - startY;
        if (!moved && Math.abs(delta) > 3) {
          moved = true;
          body.classList.add('is-panning');
        }
        if (!moved) return;
        moveEvent.preventDefault();
        canvas.scrollTop = startScrollTop - delta;
      };
      const finish = finishEvent => {
        if (finishEvent.pointerId !== event.pointerId) return;
        body.classList.remove('is-panning');
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        if (moved) {
          const until = performance.now() + 180;
          const swallow = clickEvent => {
            if (performance.now() > until) return;
            clickEvent.preventDefault();
            clickEvent.stopImmediatePropagation();
          };
          canvas.addEventListener('click', swallow, { capture: true, once: true });
        }
      };
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
    });

    const dayRecords = [];
    const lessonRecords = [];
    const expansionByMinute = new Map();
    const requestExpansion = (minute, amount) => {
      const rounded = Math.max(0, Math.ceil(amount));
      if (!rounded) return;
      expansionByMinute.set(minute, Math.max(expansionByMinute.get(minute) || 0, rounded));
    };

    dates.forEach(date => {
      const column = make('div', 'lesson-planner-day-column');
      column.dataset.lessonDropDate = dateKey(date);
      column.classList.toggle('is-non-teaching',!isTeachingDate(date));
      if(!isTeachingDate(date))column.append(make('span','planner-non-teaching-label','Non-Teaching Day'));
      column.classList.toggle('is-today', dateKey(date) === dateKey(new Date()));
      const daySchedule = scheduleForDate(date).slice().sort((a,b) => minutes(a.start) - minutes(b.start) || minutes(a.end) - minutes(b.end));
      const scheduleGeometry = daySchedule.map(item => {
        const start = Math.max(DAY_START, minutes(item.start));
        const end = Math.min(DAY_END, Math.max(start + 5, minutes(item.end)));
        if (end <= DAY_START || start >= DAY_END) return null;
        return { item, start, end, element: null };
      }).filter(Boolean);

      scheduleGeometry.forEach(section => {
        const available = baseMinuteTop(section.end) - baseMinuteTop(section.start);
        const duration = Math.max(5, section.end - section.start);
        requestExpansion(section.end, scheduleVisualMinimum(duration) - available);
      });

      body.append(column);

      scheduleGeometry.forEach(section => {
        const background = scheduleBackground(section.item);
        section.element = background;
        background.style.top = `${baseMinuteTop(section.start)}px`;
        background.style.height = `${Math.max(15, baseMinuteTop(section.end) - baseMinuteTop(section.start))}px`;
        background.classList.toggle('is-compact', section.end - section.start < 30);
        column.append(background);
      });

      blocksForDate(date).forEach(block => {
        const start = Math.max(DAY_START, minutes(block.start));
        const end = Math.min(DAY_END, Math.max(start + 5, minutes(block.end)));
        if (end <= DAY_START || start >= DAY_END) return;
        const element = lessonBlockButton(block);
        const containingSchedule = scheduleGeometry
          .filter(section => start >= section.start && end <= section.end)
          .sort((a,b) => (a.end-a.start) - (b.end-b.start))[0] || null;
        let provisionalTop = baseMinuteTop(start);
        if (containingSchedule) {
          provisionalTop = Math.max(provisionalTop, baseMinuteTop(containingSchedule.start) + SCHEDULE_HEADING_HEIGHT + SCHEDULE_LESSON_GAP);
          element.classList.add('is-inside-schedule');
          element.dataset.scheduleSection = containingSchedule.item.id;
        }
        const provisionalBottom = baseMinuteTop(end);
        element.style.top = `${provisionalTop}px`;
        element.style.height = `${Math.max(22, provisionalBottom - provisionalTop)}px`;
        column.append(element);
        lessonRecords.push({ element, block, start, end, containingSchedule, provisionalTop });
      });

      dayRecords.push({ date, column, scheduleGeometry, nowLine: null });
    });

    /* Measure every lesson at its real rendered width. If a short lesson needs more
       room for its title/time/description, insert vertical space at its end time.
       Because the same expansion map is used by every day column, week rows remain
       aligned while later schedule sections are pushed down cleanly. */
    lessonRecords.forEach(record => {
      const naturalHeight = Math.max(38, Math.ceil(record.element.scrollHeight + 2));
      const available = Math.max(1, baseMinuteTop(record.end) - record.provisionalTop);
      requestExpansion(record.end, naturalHeight + 5 - available);
      record.naturalHeight = naturalHeight;
    });

    const expansions = [...expansionByMinute.entries()].sort((a,b) => a[0] - b[0]);
    const extraThrough = minute => expansions.reduce((sum, [at, amount]) => sum + (at <= minute ? amount : 0), 0);
    const timelineY = minute => baseMinuteTop(minute) + extraThrough(minute);
    const finalHeight = TIMELINE_HEIGHT + expansions.reduce((sum, [,amount]) => sum + amount, 0);
    body.style.setProperty('--planner-timeline-height', `${finalHeight}px`);
    body.style.height = `${finalHeight}px`;

    const minutePoints = [];
    for (let total = DAY_START; total <= DAY_END; total += 5) minutePoints.push({ minute: total, y: timelineY(total) });
    const minuteAtLocalY = y => {
      let best = minutePoints[0];
      let bestDistance = Math.abs(y - best.y);
      for (let index = 1; index < minutePoints.length; index += 1) {
        const point = minutePoints[index];
        const distance = Math.abs(y - point.y);
        if (distance < bestDistance) { best = point; bestDistance = distance; }
        else if (point.y > y && distance > bestDistance) break;
      }
      return best.minute;
    };

    times.replaceChildren();
    for (let total = DAY_START; total <= DAY_END; total += 5) {
      const notch = make('i', 'lesson-planner-minute-notch');
      notch.style.top = `${timelineY(total)}px`;
      if (total % 60 === 0) notch.classList.add('is-hour');
      else if (total % 30 === 0) notch.classList.add('is-half-hour');
      else if (total % 15 === 0) notch.classList.add('is-quarter-hour');
      times.append(notch);
      if (total % 60 === 0) {
        const label = make('span', '', timeLabel(timeValue(total)).replace(':00', ''));
        label.style.top = `${timelineY(total)}px`;
        times.append(label);
      }
    }

    dayRecords.forEach(record => {
      const { date, column, scheduleGeometry } = record;
      column._timelineYForMinute = timelineY;
      column._minuteFromClientY = clientY => {
        const rect = column.getBoundingClientRect();
        return minuteAtLocalY(Math.max(0, Math.min(rect.height, clientY - rect.top)));
      };

      const lessonRangeAtPointer = event => {
        const start = Math.max(DAY_START, Math.min(DAY_END - 5, column._minuteFromClientY(event.clientY)));
        const section = scheduleGeometry.find(item => start >= item.start && start < item.end) || null;
        if (!section) return { start, end: Math.min(DAY_END, start + 60), section: null };
        const boundedStart = Math.max(section.start, start);
        const boundedEnd = Math.max(boundedStart + 5, Math.min(section.end, boundedStart + 60));
        return { start: boundedStart, end: boundedEnd, section };
      };
      column.addEventListener('dblclick', event => {
        if (event.target !== column) return;
        event.preventDefault();
        event.stopPropagation();
        const range = lessonRangeAtPointer(event);
        selectedDate = atNoon(date);
        openEditor(null, {
          date: dateKey(date),
          start: timeValue(range.start),
          end: timeValue(range.end),
          scheduleId: range.section?.item.id || '',
          color: range.section?.item.color || COLORS[0].id
        });
      });

      column.addEventListener('contextmenu', event => {
        if (event.target !== column) return;
        event.preventDefault();
        event.stopPropagation();
        const range = lessonRangeAtPointer(event);
        selectedDate = atNoon(date);
        openEditor(null, {
          date: dateKey(date),
          start: timeValue(range.start),
          end: timeValue(range.end),
          scheduleId: range.section?.item.id || '',
          color: range.section?.item.color || COLORS[0].id
        });
      });

      scheduleGeometry.forEach(section => {
        const top = timelineY(section.start);
        const bottom = timelineY(section.end);
        section.element.style.top = `${top}px`;
        section.element.style.height = `${Math.max(SCHEDULE_HEADING_HEIGHT + 4, bottom - top)}px`;
      });

      lessonRecords.filter(item => item.element.closest('.lesson-planner-day-column') === column).forEach(item => {
        let top = timelineY(item.start);
        if (item.containingSchedule) {
          const headingBottom = timelineY(item.containingSchedule.start) + SCHEDULE_HEADING_HEIGHT + SCHEDULE_LESSON_GAP;
          top = Math.max(top, headingBottom);
        }
        let bottom = timelineY(item.end);
        if (bottom - top < item.naturalHeight) bottom = top + item.naturalHeight;
        const height = Math.max(38, bottom - top);
        item.element.style.top = `${top}px`;
        item.element.style.height = `${height}px`;
        item.element.classList.toggle('is-tight', height < 70);
      });

      if (dateKey(date) === dateKey(new Date())) {
        const now = new Date();
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        if (nowMinutes >= DAY_START && nowMinutes <= DAY_END) {
          const line = make('span', 'lesson-planner-now-line');
          line.style.top = `${timelineY(nowMinutes)}px`;
          column.append(line);
        }
      }
    });
  }

  function renderMonth() {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    const first = new Date(year, month, 1, 12);
    const start = addDays(first, -first.getDay());
    const shell = make('section', 'lesson-planner-month');
    const weekdays = make('div', 'lesson-planner-month__weekdays');
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => weekdays.append(make('span', '', day)));
    const grid = make('div', 'lesson-planner-month__grid');
    for (let index = 0; index < 42; index++) {
      const date = addDays(start, index);
      const cell = make('article', 'lesson-planner-month-day');
      cell.dataset.lessonDropDate=dateKey(date);
      cell.classList.toggle('is-non-teaching',!isTeachingDate(date));
      cell.classList.toggle('is-outside', date.getMonth() !== month);
      cell.classList.toggle('is-today', dateKey(date) === dateKey(new Date()));
      cell.classList.toggle('is-selected', dateKey(date) === dateKey(selectedDate));
      const dayButton = make('button', 'lesson-planner-month-day__number', String(date.getDate()));
      dayButton.type = 'button';
      dayButton.setAttribute('aria-label', fullDate.format(date));
      dayButton.addEventListener('click', () => { selectedDate = atNoon(date); currentDate = atNoon(date); renderAll(); });
      cell.append(dayButton);
      const unit=window.TeacherTilesTeachingCalendar.unitDay(dateKey(date),activePlanner()?.calendar);if(unit)cell.append(make('small','planner-unit-day',`Day ${unit}`));
      const dayBlocks = blocksForDate(date);
      dayBlocks.slice(0, 3).forEach(block => cell.append(lessonBlockButton(block, true)));
      if (dayBlocks.length > 3) cell.append(make('small', 'lesson-planner-month-day__more', `+${dayBlocks.length - 3} more`));
      cell.addEventListener('dblclick', event => { if (event.target.closest('.lesson-calendar-chip')) return; selectedDate = atNoon(date); currentDate = atNoon(date); setView('day'); });
      grid.append(cell);
    }
    shell.append(weekdays, grid);
    canvas.append(shell);
  }

  function renderYear() {
    const year = currentDate.getFullYear();
    const shell = make('section', 'lesson-planner-year');
    for (let month = 0; month < 12; month++) {
      const card = make('article', 'lesson-planner-year-month');
      const title = make('button', 'lesson-planner-year-month__title', new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(year, month, 1)));
      title.type = 'button';
      title.addEventListener('click', () => { currentDate = atNoon(new Date(year, month, 1)); selectedDate = atNoon(currentDate); setView('month'); });
      const weekdays = make('div', 'lesson-planner-year-month__weekdays');
      ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach(day => weekdays.append(make('span', '', day)));
      const days = make('div', 'lesson-planner-year-month__days');
      const first = new Date(year, month, 1, 12);
      for (let blank = 0; blank < first.getDay(); blank++) days.append(make('span', 'is-blank'));
      const totalDays = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= totalDays; day++) {
        const date = atNoon(new Date(year, month, day));
        const button = make('button', 'lesson-planner-year-day', String(day));
        button.type = 'button';
        const unit=window.TeacherTilesTeachingCalendar.unitDay(dateKey(date),activePlanner()?.calendar);if(unit){button.append(make('small','planner-unit-day',`Day ${unit}`));button.title=`Day ${unit}`;}
        button.classList.toggle('is-non-teaching',!isTeachingDate(date));
        button.classList.toggle('has-lessons', blocksForDate(date).length > 0);
        button.classList.toggle('is-today', dateKey(date) === dateKey(new Date()));
        {const count=blocksForDate(date).length;button.setAttribute('aria-label',`${fullDate.format(date)}${count?`, ${count} lesson blocks`:''}`);}
        button.addEventListener('click', () => { currentDate = date; selectedDate = date; setView('day'); });
        days.append(button);
      }
      card.append(title, weekdays, days);
      shell.append(card);
    }
    canvas.append(shell);
  }

  function renderCanvas() {
    canvas.replaceChildren();
    if (view === 'day') renderSchedule([atNoon(currentDate)]);
    else if (view === 'week') {
      renderSchedule(weekDates(currentDate));
    } else if (view === 'month') renderMonth();
    else renderYear();
  }

  function timelineDatesForCurrentView() {
    if (view === 'day') return [atNoon(currentDate)];
    if (view === 'week') return weekDates(currentDate);
    return [];
  }

  function earliestTimelineMinute(dates) {
    let earliest = Infinity;
    dates.forEach(date => {
      scheduleForDate(date).forEach(item => {
        const start = minutes(item.start);
        const end = minutes(item.end);
        if (end > DAY_START && start < DAY_END) earliest = Math.min(earliest, Math.max(DAY_START, start));
      });
      blocksForDate(date).forEach(block => {
        const start = minutes(block.start);
        const end = minutes(block.end);
        if (end > DAY_START && start < DAY_END) earliest = Math.min(earliest, Math.max(DAY_START, start));
      });
    });
    return Number.isFinite(earliest) ? earliest : null;
  }

  function scrollTimelineToEarliest() {
    if (view !== 'day' && view !== 'week') {
      canvas.scrollTop = 0;
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const head = canvas.querySelector('.lesson-planner-schedule__head');
      if (!head) return;
      const candidates = [...canvas.querySelectorAll('.lesson-schedule-background,.lesson-schedule-block')]
        .filter(element => element.getClientRects().length);
      if (!candidates.length) {
        canvas.scrollTop = 0;
        return;
      }
      const canvasRect = canvas.getBoundingClientRect();
      const positioned = candidates.map(element => {
        const rect = element.getBoundingClientRect();
        return {
          top: rect.top - canvasRect.top + canvas.scrollTop,
          bottom: rect.bottom - canvasRect.top + canvas.scrollTop
        };
      }).sort((a,b) => a.top - b.top || a.bottom - b.bottom);
      const first = positioned[0];
      const margin = 12;
      canvas.scrollTop = Math.max(0, first.top - head.offsetHeight - margin);
    }));
  }

  function renderAll({ autoScrollTimeline = false } = {}) {
    updateHeader();
    renderAgenda();
    renderCanvas();
    if (autoScrollTimeline) scrollTimelineToEarliest();
  }

  function setView(next) {
    if (!VIEWS.includes(next)) return;
    view = next;
    renderAll({ autoScrollTimeline: true });
  }

  function renderColors() {
    colorsElement.replaceChildren();
    COLORS.forEach(color => {
      const button = make('button', 'lesson-planner-color');
      button.type = 'button';
      button.style.setProperty('--lesson-color', color.value);
      button.title = color.name;
      button.setAttribute('aria-label', `${color.name} block color`);
      button.setAttribute('aria-pressed', String(color.id === editorColor));
      button.classList.toggle('is-selected', color.id === editorColor);
      button.addEventListener('click', () => { editorColor = color.id; renderColors(); });
      colorsElement.append(button);
    });
  }

  function openEditor(block = null, prefill = {}) {
    editingId = block?.id || '';
    const date = block?.date || prefill.date || dateKey(selectedDate);
    if(!block&&!isTeachingDate(date)){bookTools.openCalendar?.();return;}
    const start = block?.start || prefill.start || '08:00';
    const end = block?.end || prefill.end || '09:00';
    const section = (block?.scheduleId || prefill.scheduleId)
      ? scheduleForDate(fromDateKey(date)).find(item => item.id === (block?.scheduleId || prefill.scheduleId)) || null
      : scheduleSectionForRange(date, start, end);
    editingScheduleId = section?.id || block?.scheduleId || prefill.scheduleId || '';
    labelInput.value = block?.label || prefill.label || '';
    dateInput.value = date;
    dateInput.setCustomValidity('');
    startInput.value = start;
    endInput.value = end;
    notesEditor.set(block?.description||'',block?.descriptionHtml||'');
    descriptionCount.textContent = String(descriptionInput.value.length);
    renderTemplatePicker();
    templatePicker.value = '';
    templatePickerWrap.hidden = Boolean(block);
    editorColor = block?.color || prefill.color || COLORS[0].id;
    deleteButton.hidden = !block;
    duplicateButton.hidden = !block;
    document.getElementById('lesson-planner-editor-title').textContent = block ? 'Edit Lesson' : 'Plan a Lesson';
    renderEditorScheduleContext(section);
    renderColors();
    editor.hidden = false;
    editor.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => labelInput.focus({ preventScroll: true }));
  }

  function closeEditor() {
    editor.hidden = true;
    editor.setAttribute('aria-hidden', 'true');
    editingId = '';
    editingScheduleId = '';
  }

  function openPlanner(requestedPlannerId = '') {
    document.querySelector('[data-profile-close]')?.click();
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    openButton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('lesson-planner-open');
    void refreshPlannerCloudFromCloud({ force: true });
    closeScheduling();
    closeTemplates();
    if(requestedPlannerId&&planners.some(planner=>planner.id===requestedPlannerId))openPlannerBook(requestedPlannerId);else showPlannerLibrary();
  }

  function closePlanner(reopenProfile = false) {
    window.TeacherTilesPlannerSkins.close();
    cancelLessonDrag?.();
    closeEditor();
    closeScheduling();
    closeTemplates();
    closeSettingsMenu();
    library.hidden = false;
    plannerWindow.hidden = true;
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    openButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('lesson-planner-open');
    if (reopenProfile) document.getElementById('profile-toggle')?.click();
    else document.getElementById('profile-toggle')?.focus({ preventScroll: true });
  }

  function navigate(direction) {
    if (view === 'day') currentDate = addDays(currentDate, direction);
    else if (view === 'week') currentDate = addDays(currentDate, direction * 7);
    else if (view === 'month') currentDate = addMonths(currentDate, direction);
    else currentDate = atNoon(new Date(currentDate.getFullYear() + direction, currentDate.getMonth(), 1));
    selectedDate = atNoon(currentDate);
    renderAll({ autoScrollTimeline: true });
  }

  openButton.addEventListener('click', openPlanner);
  createPlannerButton.addEventListener('click', createPlanner);
  document.getElementById('lesson-planner-library-close').addEventListener('click', () => closePlanner(false));
  document.getElementById('lesson-planner-library-back').addEventListener('click', () => closePlanner(true));
  document.getElementById('lesson-planner-close').addEventListener('click', () => closePlanner(false));
  document.getElementById('lesson-planner-back').addEventListener('click', () => showPlannerLibrary());
  document.getElementById('lesson-planner-help')?.addEventListener('click', () => {
    closePlanner(false);
    if (document.getElementById('settings-modal')?.hidden) document.getElementById('settings-toggle')?.click();
    const search = document.getElementById('help-search');
    if (search) search.value = '';
    document.querySelector('[data-settings-tab="help"]')?.click();
    window.TeacherTilesPanelSearch?.refresh();
    requestAnimationFrame(() => {
      const heading = document.getElementById('help-lesson-planner-title');
      heading?.focus({ preventScroll: true });
      document.getElementById('help-lesson-planner')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  });
  schedulingButton.addEventListener('click', () => { closeSettingsMenu(); openScheduling(); });
  templatesButton.addEventListener('click', () => { closeSettingsMenu(); openTemplates(); });
  librarySchedulingButton?.addEventListener('click', () => openScheduling(null, { fromLibrary: true }));
  libraryTemplatesButton?.addEventListener('click', openTemplates);
  settingsButton?.addEventListener('click', event => { event.stopPropagation(); toggleSettingsMenu(); });
  settingsMenu?.addEventListener('click', event => event.stopPropagation());
  showTimeSlotLinesToggle?.addEventListener('change', () => {
    const planner = activePlanner();
    if (!planner) return;
    planner.settings ||= { showWeekends: false };
    planner.settings.showTimeSlotLines = showTimeSlotLinesToggle.checked;
    savePlanners();
    const scrollTop = canvas.scrollTop;
    renderAll();
    canvas.scrollTop = scrollTop;
  });
  showWeekendsToggle?.addEventListener('change', () => {
    const planner = activePlanner();
    if (!planner) return;
    planner.settings ||= { showWeekends: false };
    planner.settings.showWeekends = showWeekendsToggle.checked;
    savePlanners();
    if (view === 'week') renderAll({ autoScrollTimeline: true });
  });
  document.addEventListener('pointerdown', event => {
    if (!settingsMenu?.hidden && !event.target.closest('.lesson-planner-settings-wrap')) closeSettingsMenu();
  });
  document.getElementById('lesson-planner-scheduling-close').addEventListener('click', closeScheduling);
  document.getElementById('lesson-planner-templates-close').addEventListener('click', closeTemplates);
  templatesPanel.querySelector('.lesson-planner-templates__backdrop').addEventListener('click', closeTemplates);
  schedulingPanel.querySelector('.lesson-planner-scheduling__backdrop').addEventListener('click', closeScheduling);
  scheduleLibraryNew?.addEventListener('click', createSavedSchedule);
  scheduleLibraryRename?.addEventListener('click', renameSavedSchedule);
  scheduleLibraryDelete?.addEventListener('click', deleteSavedSchedule);
  scheduleLibrarySelect?.addEventListener('change', () => {
    const nextId = planningLibrary.schedules.some(schedule => schedule.id === scheduleLibrarySelect.value) ? scheduleLibrarySelect.value : '';
    if (schedulingLibraryMode) libraryScheduleId = nextId;
    else {
      const planner = activePlanner();
      if (!planner) return;
      planner.scheduleId = nextId;
      savePlanners();
    }
    resetScheduleForm();
    syncScheduleLibraryUi();
    renderSchedulingList();
    if (!schedulingLibraryMode && activePlanner()) renderAll();
  });
  schedulingRepeat.addEventListener('change', syncScheduleRepeatUi);
  schedulingStart.addEventListener('change',()=>{if(minutes(schedulingEnd.value)<=minutes(schedulingStart.value))schedulingEnd.value=timeValue(minutes(schedulingStart.value)+60)});
  schedulingCancel.addEventListener('click', resetScheduleForm);
  schedulingForm.addEventListener('submit',event=>{
    event.preventDefault();
    const savedSchedule=managedSavedSchedule();if(!savedSchedule)return;
    const item=normalizeScheduleItem({id:editingScheduleId||scheduleId(),label:schedulingLabel.value,start:schedulingStart.value,end:schedulingEnd.value,repeat:schedulingRepeat.value,weekday:Number(schedulingWeekday.value),color:scheduleEditorColor});
    if(!item)return;
    const existing=savedSchedule.blocks.findIndex(value=>value.id===item.id);if(existing>=0)savedSchedule.blocks[existing]=item;else savedSchedule.blocks.push(item);
    savePlanningLibrary();publishPlannerChange();resetScheduleForm();renderSchedulingList();if(!schedulingLibraryMode&&activePlanner())renderAll();
  });
  templateDescription.addEventListener('input', () => templateDescriptionCount.textContent = String(templateDescription.value.length));
  templateCancel.addEventListener('click', resetTemplateForm);
  templateForm.addEventListener('submit', event => {
    event.preventDefault();
    const item = normalizeTemplate({ id: editingTemplateId || templateId(), name: templateName.value, description: templateDescription.value }, planningLibrary.templates.length);
    if (!item) return;
    const existing = planningLibrary.templates.findIndex(value => value.id === item.id);
    if (existing >= 0) planningLibrary.templates[existing] = item; else planningLibrary.templates.push(item);
    savePlanningLibrary();
    resetTemplateForm();
    renderTemplateList();
    renderTemplatePicker();
  });
  templatePicker.addEventListener('change', () => {
    const template = planningLibrary.templates.find(item => item.id === templatePicker.value);
    if (!template) return;
    notesEditor.set(template.description);
    descriptionCount.textContent = String(descriptionInput.value.length);
    notesEditor.focus();
  });
  panel.querySelector('.lesson-planner-backdrop').addEventListener('click', () => closePlanner(false));
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && settingsMenu && !settingsMenu.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeSettingsMenu();
      settingsButton?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('teachertiles:authchange', event => {
    void syncPlannerCloudAccount(event?.detail?.userId || '');
  });
  window.addEventListener('teachertiles:shopownershipchange', () => {if (!panel.hidden && !library.hidden) renderLibrary();});
  window.addEventListener('teachertiles:accountchange', event => {
    const userId = String(event?.detail?.userId || window.TeacherTilesAuth?.user?.uid || '');
    if (userId !== plannerCloudUserId) void syncPlannerCloudAccount(userId);
    refreshPlannerAccess();
  });
  function refreshPlannerAccess(){
    if(!panel.hidden){
      if(!plannerWindow.hidden&&!plannerAccess().allowed(activePlannerId))showPlannerLibrary();
      else if(!library.hidden)renderLibrary();
    }
    window.dispatchEvent(new Event('teachertiles:lessonplannerchange'));
  }
  window.addEventListener('teachertiles:planchoices',refreshPlannerAccess);
  window.addEventListener('focus', () => { void refreshPlannerCloudFromCloud(); });
  window.addEventListener('online', () => { void refreshPlannerCloudFromCloud({ force: true }); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushPlannerCloudSave();
    else void refreshPlannerCloudFromCloud();
  });
  document.getElementById('lesson-planner-prev').addEventListener('click', () => navigate(-1));
  document.getElementById('lesson-planner-next').addEventListener('click', () => navigate(1));
  document.getElementById('lesson-planner-today').addEventListener('click', () => { currentDate = atNoon(new Date()); selectedDate = atNoon(new Date()); view = 'day'; renderAll({ autoScrollTimeline: true }); });
  const addLessonButton = document.getElementById('lesson-planner-new');
  const lessonDragSource = document.getElementById('lesson-planner-drag-source');
  addLessonButton.addEventListener('click', () => {
    const date = atNoon(selectedDate || currentDate || new Date());
    const firstSection = scheduleForDate(date)[0] || null;
    const start = firstSection ? Math.max(DAY_START, minutes(firstSection.start)) : 8 * 60;
    const end = firstSection ? Math.max(start + 5, Math.min(DAY_END, minutes(firstSection.end), start + 60)) : 9 * 60;
    selectedDate = date;
    openEditor(null, {
      date: dateKey(date),
      start: timeValue(start),
      end: timeValue(end),
      scheduleId: firstSection?.id || '',
      color: firstSection?.color || COLORS[0].id
    });
  });
  lessonDragSource.addEventListener('click', event => event.preventDefault());
  lessonDragSource.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (view !== 'day' && view !== 'week')) return;
    const originX = event.clientX;
    const originY = event.clientY;
    let x = originX;
    let y = originY;
    let dragging = false;
    let ghost = null;
    let target = null;
    let placeholder = null;
    let placement = null;
    const clearDropPreview = () => {
      target?.classList.remove('is-lesson-drop-target');
      target = null;
      placeholder?.remove();
      placeholder = null;
      placement = null;
    };
    const updateDropPreview = () => {
      clearDropPreview();
      const column = document.elementFromPoint(x, y)?.closest('.lesson-planner-day-column');
      if (!column || !canvas.contains(column)||!isTeachingDate(column.dataset.lessonDropDate)) return;
      const dropDate = column.dataset.lessonDropDate;
      const date = fromDateKey(dropDate);
      const dragLessonDuration = 10;
      const start = Math.max(DAY_START, Math.min(DAY_END - dragLessonDuration, column._minuteFromClientY(y)));
      const section = scheduleForDate(date)
        .map(item => ({ item, start: minutes(item.start), end: minutes(item.end) }))
        .find(item => start >= item.start && start < item.end) || null;
      const end = start + dragLessonDuration;
      target = column;
      target.classList.add('is-lesson-drop-target');
      placement = { column, date, dropDate, start, end, section };
      placeholder = make('div', 'lesson-planner-drop-placeholder lesson-planner-new-drop-placeholder');
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.textContent = `New lesson · ${timeLabel(timeValue(start))}–${timeLabel(timeValue(end))}`;
      const top = column._timelineYForMinute ? column._timelineYForMinute(start) : 0;
      const bottom = column._timelineYForMinute ? column._timelineYForMinute(end) : top + 60;
      placeholder.style.top = `${top}px`;
      placeholder.style.height = `${Math.max(46, bottom - top)}px`;
      column.append(placeholder);
    };
    const move = moveEvent => {
      if (moveEvent.pointerId !== event.pointerId) return;
      x = moveEvent.clientX;
      y = moveEvent.clientY;
      if (!dragging && Math.hypot(x - originX, y - originY) >= 5) {
        dragging = true;
        lessonDragSource.classList.add('is-dragging');
        ghost = make('div', 'lesson-planner-new-drag-ghost', 'Lesson block');
        ghost.setAttribute('aria-hidden', 'true');
        document.body.append(ghost);
      }
      if (!dragging) return;
      moveEvent.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      if (y < bounds.top + 36 && y >= bounds.top) canvas.scrollTop -= 12;
      else if (y > bounds.bottom - 36 && y <= bounds.bottom) canvas.scrollTop += 12;
      ghost.style.left = `${x + 14}px`;
      ghost.style.top = `${y + 14}px`;
      updateDropPreview();
    };
    const finish = finishEvent => {
      if (finishEvent.pointerId !== event.pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', cancel);
      lessonDragSource.classList.remove('is-dragging');
      ghost?.remove();
      if (!dragging) { clearDropPreview(); return; }
      updateDropPreview();
      const drop = placement;
      clearDropPreview();
      if (!drop) return;
      selectedDate = atNoon(drop.date);
      openEditor(null, {
        date: drop.dropDate,
        start: timeValue(drop.start),
        end: timeValue(drop.end),
        scheduleId: drop.section?.item.id || '',
        color: drop.section?.item.color || COLORS[0].id
      });
    };
    const cancel = cancelEvent => {
      if (cancelEvent.pointerId != null && cancelEvent.pointerId !== event.pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', cancel);
      lessonDragSource.classList.remove('is-dragging');
      ghost?.remove();
      clearDropPreview();
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', cancel);
  });
  viewTabs.forEach(button => button.addEventListener('click', () => setView(button.dataset.plannerView)));
  zoomInput.addEventListener('input', () => setView(VIEWS[Number(zoomInput.value)] || 'week'));
  document.getElementById('lesson-planner-editor-close').addEventListener('click', closeEditor);
  editor.querySelector('.lesson-planner-editor__backdrop').addEventListener('click', closeEditor);
  descriptionInput.addEventListener('input', () => descriptionCount.textContent = String(descriptionInput.value.length));
  const refreshEditorScheduleContext = () => {
    if (editor.hidden) return;
    const section = scheduleSectionForRange(dateInput.value, startInput.value, endInput.value);
    editingScheduleId = section?.id || '';
    renderEditorScheduleContext(section);
  };
  startInput.addEventListener('change', () => {
    if (minutes(endInput.value) <= minutes(startInput.value)) endInput.value = timeValue(minutes(startInput.value) + 60);
    refreshEditorScheduleContext();
  });
  endInput.addEventListener('change', refreshEditorScheduleContext);
  dateInput.addEventListener('change',()=>{dateInput.setCustomValidity('');refreshEditorScheduleContext()});
  form.addEventListener('submit', event => {
    event.preventDefault();
    if(!isTeachingDate(dateInput.value)){dateInput.setCustomValidity('This is a Non-Teaching Day. Choose another date or update Teaching Calendar.');dateInput.reportValidity();return;}
    dateInput.setCustomValidity('');
    const start = startInput.value;
    const end = endInput.value;
    if (minutes(end) <= minutes(start)) {
      endInput.setCustomValidity('The lesson must end after it starts.');
      endInput.reportValidity();
      return;
    }
    endInput.setCustomValidity('');
    const saved = normalizeBlock({
      id: editingId || `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: labelInput.value.trim(), date: dateInput.value, start, end,
      color: editorColor, description: descriptionInput.value.trim(), descriptionHtml:notesEditor.html(), scheduleId: editingScheduleId
    });
    if (!saved) return;
    const existing = blocks.findIndex(block => block.id === saved.id);
    if (existing >= 0) blocks[existing] = saved; else blocks.push(saved);
    selectedDate = fromDateKey(saved.date);
    currentDate = atNoon(selectedDate);
    saveBlocks();
    closeEditor();
    renderAll();
  });
  deleteButton.addEventListener('click', () => {
    const block = blocks.find(item => item.id === editingId);
    if (!block || !confirm(`Delete “${block.label}”?`)) return;
    blocks = blocks.filter(item => item.id !== editingId);
    saveBlocks();
    closeEditor();
    renderAll();
  });
  duplicateButton.addEventListener('click', () => {
    const block = blocks.find(item => item.id === editingId);
    if (!block) return;
    editingId = '';
    editingScheduleId = '';
    labelInput.value = `${block.label} copy`.slice(0, 80);
    document.getElementById('lesson-planner-editor-title').textContent = 'Duplicate lesson';
    deleteButton.hidden = true;
    duplicateButton.hidden = true;
    templatePickerWrap.hidden = false;
    renderTemplatePicker();
    templatePicker.value = '';
    labelInput.focus({ preventScroll: true });
    labelInput.select();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    if (!templatesPanel.hidden) closeTemplates();
    else if (!schedulingPanel.hidden) closeScheduling();
    else if (!editor.hidden) closeEditor();
    else if (!plannerWindow.hidden) showPlannerLibrary();
    else closePlanner(false);
  });

  window.TeacherTilesLessonPlanner = Object.freeze({
    getBlocks: plannerId => {const planner=usablePlanners().find(item=>item.id===(plannerId||activePlannerId));return planner?planner.blocks.map(block=>({...block})):[]},
    getSchedules: plannerId => {const planner=usablePlanners().find(item=>item.id===(plannerId||activePlannerId));const schedule=planner?planningLibrary.schedules.find(item=>item.id===planner.scheduleId):null;return schedule?schedule.blocks.map(item=>({...item})):[]},
    getSavedSchedules: () => planningLibrary.schedules.map(schedule => ({...schedule,blocks:schedule.blocks.map(item=>({...item}))})),
    getTemplates: () => planningLibrary.templates.map(item => ({...item})),
    isLocked: id => Boolean(id&&planners.some(item=>item.id===id)&&!plannerAccess().allowed(id)),
    getPlanners: () => usablePlanners().map(planner => {const schedule=planningLibrary.schedules.find(item=>item.id===planner.scheduleId);return { ...planner, calendar:structuredClone(planner.calendar), blocks: planner.blocks.map(block => ({ ...block })), schedule:(schedule?.blocks||[]).map(item=>({...item})), templates:planningLibrary.templates.map(item=>({...item})) }}),
    getActivePlannerId: () => activePlannerId,
    flushCloud: flushPlannerCloudSave,
    refreshCloud: refreshPlannerCloudFromCloud,
    open: openPlanner,
    close: () => closePlanner(false)
  });
  const bookTools=window.setupPlannerBookTools({
    snapshot:()=>{const planner=activePlanner();return planner?{planner:structuredClone(planner),blocks:blocks.map(b=>({...b})),schedule:structuredClone(activeSavedSchedule()?.blocks||[]),date:dateKey(selectedDate)}:null},
    closeSettings:closeSettingsMenu,
    applyCalendar:(base,calendar,nextBlocks)=>{
      const planner=activePlanner();
      if(!planner||planner.id!==base.planner.id||JSON.stringify(blocks)!==JSON.stringify(base.blocks)||JSON.stringify(planner.calendar)!==JSON.stringify(base.planner.calendar))throw Error('This planner changed. Reopen Teaching Calendar before saving.');
      planner.calendar=window.TeacherTilesTeachingCalendar.normalize(calendar);blocks=nextBlocks.map(b=>({...b}));saveBlocks();renderAll();
    }
  });
  const initialPlannerUserId = String(window.TeacherTilesAuth?.user?.uid || '');
  if (initialPlannerUserId) void syncPlannerCloudAccount(initialPlannerUserId);
  renderColors();
  renderScheduleColors();
  renderTemplatePicker();
  syncScheduleRepeatUi();
})();

;
/* Local-only diagnostics. Never store document contents, identifiers or telemetry remotely. */
(()=>{'use strict';
  const totals=new Map();
  function caller(){return (new Error().stack||'').split('\n').find(line=>line.includes('firebase-auth.js'))?.trim().replace(/(?:https?:\/\/|file:\/\/\/)[^ )]*\/firebase-auth\.js(?:\?[^ ):]*)?/g,'firebase-auth.js')||'unknown'}
  function record(operation,source,documents,error=false){const key=operation+' · '+source,row=totals.get(key)||{operation,source,calls:0,documents:0,errors:0};row.calls++;row.documents+=documents;if(error)row.errors++;totals.set(key,row)}
  function wrap(sdk){
    const wrapped={...sdk};
    for(const operation of ['getDoc','getDocs','getDocFromServer','getDocsFromServer']){
      wrapped[operation]=async(...args)=>{const source=caller();try{const result=await sdk[operation](...args);record(operation,source,result.metadata?.fromCache?0:Math.max(1,result.docs?.length??1));return result}catch(error){record(operation,source,0,true);throw error}};
    }
    wrapped.runTransaction=(db,callback,...options)=>{const source=caller();return sdk.runTransaction(db,transaction=>callback(new Proxy(transaction,{get(target,key){if(key==='get')return async ref=>{try{const result=await target.get(ref);record('transaction.get',source,1);return result}catch(error){record('transaction.get',source,0,true);throw error}};const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value}})),...options)};
    return wrapped;
  }
  window.TeacherTilesReadDiagnostics=Object.freeze({wrap,summary:()=>({note:'Client reads in this page session only; excludes backend, console, rule-dependent reads and index billing.',operations:[...totals.values()].map(row=>({...row}))}),reset:()=>totals.clear()});
})();
