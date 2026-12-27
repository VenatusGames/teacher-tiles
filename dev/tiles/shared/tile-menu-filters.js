import {gradeOptions} from './tile-catalog.js?v=20261020-ui-fixes';

const useCases=[
  ['routines','Daily Routines','attendance classroomjobs lunchcount date calendar reminders todo visualschedule visualdirections weather weatherwheel seasonwheel clock countdown'],
  ['planning','Lesson Planning','lessonplannertile presentation visualschedule reminders calendar todo sticky richtext spreadsheet essentialquestion'],
  ['practice','Practice & Review','timestables vocabulary sentenceexpansion writinglines abc numberflashcards cvcword highfrequency robothfw wordoftheday wordweb venndiagram customflashcards tenframes hundredschart numberline hangman wordypuzzle flyswat'],
  ['group','Group Work','groupmaker seatingchart spinner popsiclesticks randomnumber dice coinflip voting wordcloud respond livepolls moodcheckin'],
  ['transitions','Transitions','timer interactive progressbar stoplight stopwatch chime transitionbell noise sleepymonster quietcritters christmastimer thanksgivingtimer halloweentimer'],
  ['focus','Focus & Calm','lavalamp rainbow meditation fishtank squishy glitterjar butterflygarden mysteryegg beehive allaboard constructionsite chickencoop bouncingballs volcano balloon wobblytower constellations noise sleepymonster quietcritters chime ambiencevideo boombox christmascarols christmastree'],
  ['teaching','Present & Explain','presentation draw richtext textbubble sticky image youtube windowshare livecaption magnifier translation dictionary visualdirections ruler grapher tablemaker worldmap usstates'],
  ['math','Hands-On Math','counters tenssticks shapes money patternmaker shapemanipulatives calculator tallychart tenframes hundredschart grapher tablemaker ruler numberline'],
  ['creative','Creative Projects','colorpicker musicscore piano draw image imagesearch photobooth mirror backgroundremover voicememo pumpkincarving presentation richtext'],
  ['explore','Research & Discovery','google link imagesearch compass temperature periodictable weather worldmap usstates dictionary translation wordoftheday quoteoftheday'],
  ['play','Games & Celebrations','minesweeper dreidel menorah trickortreat pumpkincarving pumpkinpatch thankfulturkey cookafeast christmascarols christmastree adventcalendar santaslist flyswat hangman wordypuzzle'],
  ['rewards','Goals & Rewards','prizeboard starchart classmeter classvsclass collections egghatching flowerpots punchcards racer pbisconsole meter progressbar adventcalendar santaslist christmastree']
].map(([id,label,types])=>({id,label,types:new Set(types.split(' '))}));

// Scope placement history to this account and browser. ClassConnect sessions stay ephemeral.
function placementHistory(){
  let key, entries;
  function current(){
    const next='teacherTiles.placements.v1.'+(window.ClassConnectPolicy?'session':window.TeacherTilesAccount?.state?.userId||'guest');
    if(next!==key){
      key=next;
      entries={};
      if(!window.ClassConnectPolicy){
        try{
          const saved=JSON.parse(localStorage.getItem(key));
          if(saved && typeof saved==='object' && !Array.isArray(saved))entries=saved;
        }catch{}
      }
    }
    return entries;
  }
  return {
    record(type){
      const data=current();
      data[type]={count:(Number(data[type]?.count)||0)+1,last:Date.now()};
      if(!window.ClassConnectPolicy){
        try{localStorage.setItem(key,JSON.stringify(data));}catch{}
      }
    },
    usage(type,sort){return Number(current()[type]?.[sort==='recent'?'last':'count'])||0;}
  };
}

const menu=window.TeacherTilesTileMenu;
if(menu){
 const trigger=menu.element.querySelector('.context-menu__filter-toggle');
 const panel=document.createElement('div');
 panel.id='tile-filter-panel';
 panel.className='tile-filter-panel';
 panel.setAttribute('popover','auto');
 panel.setAttribute('aria-label','Filter tiles');
 panel.innerHTML=`
   <header><strong>Filter Tiles</strong><button type="button" data-clear>Reset</button>
     <button type="button" data-close aria-label="Close tile filters">×</button></header>
   <div role="tablist" aria-label="Filter options"></div>
   <section id="filter-sort" role="tabpanel">
     <h3>Sort By</h3><div class="tile-filter-options" data-sorts></div>
     <h3>Availability</h3><div class="tile-filter-options" data-availability></div>
   </section>
   <section id="filter-grades" role="tabpanel" hidden>
     <h3>Grade Level <span data-count aria-live="polite"></span></h3>
     <div class="tile-filter-options tile-filter-grades"></div>
   </section>
   <section id="filter-use" role="tabpanel" hidden>
     <h3>Use-Case <span data-cases aria-live="polite"></span></h3>
     <div class="tile-filter-options" data-use inert></div>
     <span class="tile-filter-soon">Coming Soon</span>
   </section>`;
 menu.element.append(panel);
 const grades=new Set(),cases=new Set(),availability=new Set();
 const sorts=[['default','Default'],['alpha','Alphabetical'],['reverse','Z to A'],['recent','Recently Used'],['most','Most Used'],['favorites','Favorites First'],['free','Free First']];
 let sort='default';
 const tabs=[];
 function selectTab(index){
   tabs.forEach((tab,i)=>{
     const selected=i===index;
     tab.setAttribute('aria-selected',String(selected));
     tab.tabIndex=selected?0:-1;
     panel.querySelector('#'+tab.getAttribute('aria-controls')).hidden=!selected;
   });
   panel.scrollTop=0;
   if(panel.matches(':popover-open'))position();
 }
 function button(parent,label,action){
   const node=document.createElement('button');
   node.type='button';
   node.textContent=label;
   node.onclick=action;
   panel.querySelector(parent).append(node);
   return node;
 }
 for(const [id,label] of [['sort','Filters'],['grades','Grade Level'],['use','Use-Case']]){
   const index=tabs.length;
   const tab=button('[role=tablist]',label,()=>selectTab(index));
   tab.id='filter-tab-'+id;
   tab.setAttribute('role','tab');
   tab.setAttribute('aria-controls','filter-'+id);
   panel.querySelector('#filter-'+id).setAttribute('aria-labelledby',tab.id);
   tab.onkeydown=event=>{
     const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
     if(next===undefined)return;
     event.preventDefault();selectTab(next);tabs[next].focus();
   };
   tabs.push(tab);
 }
 const controls=[];
 function option(parent,key,id,label,set){
   const node=button(parent,label,()=>{
     if(!set)sort=id;
     else if(set.has(id))set.delete(id);
     else set.add(id);
     update();
   });
   node.dataset[key]=id;
   controls.push(()=>node.setAttribute('aria-pressed',String(set?set.has(id):sort===id)));
 }
 for(const [id,label] of sorts)option('[data-sorts]','sort',id,label);
 const freeFirst=panel.querySelector('[data-sort="free"]');
 function syncFreeFirst(){
   freeFirst.hidden=menu.hasSubscription();
   if(freeFirst.hidden&&sort==='free'){
     sort='default';
     update();
   }
 }
 window.addEventListener('teachertiles:accountchange',syncFreeFirst);
 syncFreeFirst();
 option('[data-availability]','availability','available','Unlocked Only',availability);
 option('[data-availability]','availability','released','Hide Coming Soon',availability);
 for(const grade of gradeOptions)if(grade.id!=='all')option('.tile-filter-grades','grade',grade.id,grade.label,grades);
 // Retain the draft mappings, but never select a use case while the preview is inert.
 const preview=panel.querySelector('[data-use]').hasAttribute('inert');
 for(const row of useCases){
   if(preview)button('[data-use]',row.label,null).disabled=true;
   else option('[data-use]','useCase',row.id,row.label,cases);
 }
 selectTab(0);
 window.TeacherTilesTileFilters=Object.freeze({
  ...placementHistory(),
  get sort(){return sort;},
  get active(){return Boolean(grades.size||cases.size||availability.size);},
  matches(item){
    if(availability.has('available')&&!menu.available(item))return false;
    if(availability.has('released')&&item.dataset.comingSoon==='true')return false;
    if(cases.size&&!useCases.some(row=>cases.has(row.id)&&row.types.has(item.dataset.module)))return false;
    return !grades.size||(item.dataset.gradeLevels||'').split(/\s+/).some(grade=>grade==='all'||grades.has(grade));
  },
  applyDefault(module){
   if(grades.size!==1)return;
   const [grade]=grades;
   // Only explicitly marked grade controls participate; unrelated selectors keep their defaults.
   for(const select of module.querySelectorAll('select[data-tile-grade-select]')){
    const options=[...select.options].filter(option=>!option.disabled);
    const option=options.find(option=>option.value===grade)||options.find(option=>(option.dataset.gradeLevels||'').split(/\s+/).includes(grade));
    if(!option||select.disabled||select.value===option.value)continue;
    select.value=option.value;
    select.dispatchEvent(new Event('change',{bubbles:true}));
   }
  }
 });
 function position(){const r=trigger.getBoundingClientRect();panel.style.left=Math.max(8,Math.min(r.right-panel.offsetWidth,innerWidth-panel.offsetWidth-8))+'px';panel.style.top=Math.max(8,Math.min(r.bottom+8,innerHeight-panel.offsetHeight-8))+'px';}
 function update(){
  const active=window.TeacherTilesTileFilters.active||sort!=='default';
  trigger.classList.toggle('is-active',active);
  trigger.title=active?'Edit tile filters':'Filter tiles';
  panel.querySelector('[data-clear]').disabled=!active;
  panel.querySelector('[data-count]').textContent=grades.size?grades.size+' selected':'All grades';
  panel.querySelector('[data-cases]').textContent=preview?'':cases.size?cases.size+' selected':'All uses';
  for(const sync of controls)sync();
  menu.refresh();
 }
 function close(){if(panel.matches(':popover-open'))panel.hidePopover();}
 trigger.addEventListener('click',event=>{
   event.stopPropagation();
   if(panel.matches(':popover-open')){close();return;}
   syncFreeFirst();selectTab(0);panel.showPopover();position();tabs[0].focus({preventScroll:true});
 });
 panel.addEventListener('toggle',()=>trigger.setAttribute('aria-expanded',String(panel.matches(':popover-open'))));
 panel.addEventListener('pointerdown',event=>event.stopPropagation());
 panel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();close();trigger.focus();}});
 panel.querySelector('[data-close]').onclick=()=>{close();trigger.focus();};
 panel.querySelector('[data-clear]').onclick=()=>{
   grades.clear();cases.clear();availability.clear();sort='default';update();
   tabs.find(tab=>tab.tabIndex===0).focus();
 };
 window.addEventListener('resize',()=>{if(panel.matches(':popover-open'))position();});
 new ResizeObserver(()=>{if(panel.matches(':popover-open'))position();}).observe(menu.element);
 new MutationObserver(()=>{if(!menu.element.classList.contains('is-open'))close();}).observe(menu.element,{attributes:true,attributeFilter:['class']});
 menu.element.querySelector('.context-menu__title-row').addEventListener('pointerdown',event=>{if(!event.target.closest('button'))close();});
 update();
}
