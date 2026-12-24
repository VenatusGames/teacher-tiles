import {afterScroll} from './preview-idle.js';
import {fetchCatalog,getReader,renderIcon} from './catalog-client.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const appRoot=new URL('../',import.meta.url);$$('a[href="/board.html"]').forEach(link=>{link.href=new URL('board.html',appRoot).href});
// Match the board's click sound and saved audio preferences. The tour and
// automatic chapter changes never count as user presses.
const buttonPop=new Audio(new URL('assets/ui/pop.mp3',appRoot).href);
const volumeFactor=value=>Number.isFinite(value)?Math.max(0,Math.min(100,value))/100:1;
document.addEventListener('click',event=>{
  if(!event.isTrusted)return;
  const control=event.target.closest?.('button,a[href],[role="button"]');
  if(!control||control.matches(':disabled,[aria-disabled="true"]'))return;
  let prefs;
  try{
    prefs=JSON.parse(localStorage.getItem('teachertiles-app-preferences-v1'));
    if(prefs?.uiMuted??(localStorage.getItem('teachertiles-ui-sfx-muted')==='true'))return;
  }catch{} // Storage may be unavailable in private browsing.
  const volume=.11*volumeFactor(prefs?.masterVolume)*volumeFactor(prefs?.uiVolume);
  if(!volume)return;
  const sound=buttonPop.cloneNode();
  sound.volume=volume;
  sound.playbackRate=1.35;
  sound.play().catch(()=>{});
},true);

const reduced=matchMedia('(prefers-reduced-motion: reduce)');let motionPaused=reduced.matches;
function syncMotion(){document.body.classList.toggle('motion-paused',motionPaused);$$('[data-motion-toggle]').forEach(button=>{button.disabled=reduced.matches;button.textContent=reduced.matches?'Reduced Motion':motionPaused?'Resume Motion ▷':'Pause Motion Ⅱ';button.setAttribute('aria-pressed',String(motionPaused))});document.body.classList.toggle('js-motion',!motionPaused)}
syncMotion();$$('[data-motion-toggle]').forEach(button=>button.addEventListener('click',()=>{motionPaused=!motionPaused;syncMotion();document.dispatchEvent(new CustomEvent('home-motion',{detail:{paused:motionPaused}}))}));reduced.addEventListener('change',event=>{motionPaused=event.matches;syncMotion()});
const revealObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('visible');revealObserver.unobserve(entry.target)}},{threshold:.07});$$('.reveal').forEach(el=>revealObserver.observe(el));
const highlightObserver=new IntersectionObserver(entries=>{for(const entry of entries)entry.target.classList.toggle('highlight-visible',entry.isIntersecting)},{threshold:.7,rootMargin:'0px 0px -45px 0px'});$$('.marker').forEach(el=>highlightObserver.observe(el));
let headerRaised=false;
function updateHeader(){
  const raised=scrollY>45;
  if(raised===headerRaised)return;
  headerRaised=raised;
  document.body.classList.toggle('scrolled',raised);
}
updateHeader();
addEventListener('scroll',updateHeader,{passive:true});
$('.menu-toggle').addEventListener('click',()=>{const open=$('#navigation').classList.toggle('is-open');$('.menu-toggle').setAttribute('aria-expanded',String(open))});$$('#navigation a').forEach(a=>a.addEventListener('click',()=>{$('#navigation').classList.remove('is-open');$('.menu-toggle').setAttribute('aria-expanded','false')}));
// Anchor links, wheel gestures and Page Up/Down share one animation. Only an
// explicit link should move focus or write a new history entry.
const touchNavigation=matchMedia('(pointer: coarse)');
const sections=$$('main > section');
// The closing invitation and footer share the final screen.
const footer=$('.site-footer');
new ResizeObserver(()=>document.documentElement.style.setProperty('--footer-height',footer.offsetHeight+'px')).observe(footer);
const headerSpace=()=>parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
// Give each gesture one stable destination. Never restart a running scroll
// for its momentum events. A second deliberate gesture can queue one step.
let destination=null,pending=0;
let wheelDelta=0,lastWheel=-Infinity,consumed=false;
function resetNavigation(){
  destination=null;
  pending=wheelDelta=0;
  consumed=false;
}
function stopJump(){
  if(destination!==null)window.scrollTo({top:scrollY,behavior:'instant'});
  resetNavigation();
}
for(const type of ['touchstart','pointerdown','popstate','home-motion','resize']){
  addEventListener(type,stopJump,{passive:true,capture:true});
}
reduced.addEventListener('change',stopJump);
function jumpTo(top){
  top=Math.max(0,Math.min(Math.round(top),document.documentElement.scrollHeight-innerHeight));
  if(destination===top)return;
  destination=Math.abs(scrollY-top)<1?null:top;
  window.scrollTo({top,behavior:destination===null?'instant':'smooth'});
}
function finishStep(){
  if(destination===null||Math.abs(scrollY-destination)>2)return;
  destination=null;
  const next=pending;
  pending=0;
  if(next)stepSection(next);
}
// Check the landing on scroll as well for browsers without scrollend.
addEventListener('scroll',finishStep,{passive:true});
document.addEventListener('scrollend',()=>{
  // A native scroll can be interrupted, for example by a focus change.
  // Release that destination so the next wheel gesture can't get stuck.
  if(destination!==null&&Math.abs(scrollY-destination)>2)resetNavigation();
  else finishStep();
});
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if(!link||!link.hash||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  const target=document.getElementById(link.hash.slice(1));
  if(!target||motionPaused||touchNavigation.matches||link.classList.contains('skip-link'))return;
  event.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  const offset=headerSpace()+(parseFloat(getComputedStyle(target).scrollMarginTop)||0);
  if(!target.hasAttribute('tabindex')){
    target.tabIndex=-1;
    target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
  }
  target.focus({preventScroll:true});
  jumpTo(link.hash==='#top'?0:scrollY+target.getBoundingClientRect().top-offset);
});

function stepSection(direction){
  const position=scrollY;
  if(destination!==null&&direction*(destination-position)>2){
    pending=direction;
    return;
  }
  // Reversing direction cancels the queued step, even before the first frame.
  const reversing=destination!==null&&direction*(destination-position)<0;
  pending=0;
  const offset=headerSpace(),limit=document.documentElement.scrollHeight-innerHeight;
  const stops=sections.filter(section=>!section.hidden).map(section=>
    section.id==='top'?0:Math.min(limit,section.offsetTop-offset));
  if(limit-stops.at(-1)>2)stops.push(limit);
  const next=(direction>0?stops:stops.reverse()).find(top=>direction*(top-position)>2);
  if(reversing&&stops.some(top=>Math.abs(top-position)<=2))stopJump();
  else if(next!==undefined)jumpTo(next);
}

function wheelStep(delta){
  const now=performance.now(),direction=Math.sign(delta);
  // Frame messages and native wheel events must use the same clock.
  const newGesture=now-lastWheel>155||direction!==Math.sign(wheelDelta);
  lastWheel=now;
  if(newGesture){
    wheelDelta=0;
    consumed=false;
  }
  if(consumed){
    // Repeated full wheel notches can advance after landing. A small
    // decaying trackpad tail never becomes a second gesture.
    if(Math.abs(delta)<80||destination!==null)return;
    wheelDelta=0;
  }
  wheelDelta+=delta;
  if(Math.abs(wheelDelta)<32)return;
  consumed=true;
  stepSection(direction);
}
const desktopSteps=matchMedia('(min-height:568px) and (pointer:fine)');
function useSectionSteps(){
  return desktopSteps.matches&&!motionPaused&&!$('dialog[open]')&&!$('#navigation.is-open');
}
function onWheel(event){
  if(!event.cancelable||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||
    Math.abs(event.deltaY)<=Math.abs(event.deltaX)||event.target.closest?.('textarea,select,[contenteditable]')||
    !useSectionSteps())return;
  event.preventDefault();
  wheelStep(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1));
}
// Don't register a blocking wheel listener on native-scroll layouts.
function syncWheel(){
  window.removeEventListener('wheel',onWheel);
  if(desktopSteps.matches&&!motionPaused)window.addEventListener('wheel',onWheel,{passive:false});
}
desktopSteps.addEventListener('change',syncWheel);
document.addEventListener('home-motion',syncWheel);
reduced.addEventListener('change',syncWheel);
syncWheel();
addEventListener('keydown',event=>{
  if(['ArrowDown','ArrowUp','Home','End',' '].includes(event.key))stopJump();
  if(!['PageDown','PageUp'].includes(event.key)||!useSectionSteps()||event.defaultPrevented||
    event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.target.closest?.('input,textarea,select,[contenteditable]'))return;
  event.preventDefault();
  stepSection(event.key==='PageDown'?1:-1);
});
const scene=$('.hero-scene');scene.addEventListener('pointermove',event=>{if(motionPaused||event.pointerType==='touch')return;const box=scene.getBoundingClientRect();scene.style.setProperty('--mouse-x',`${((event.clientX-box.left)/box.width-.5)*14}px`);scene.style.setProperty('--mouse-y',`${((event.clientY-box.top)/box.height-.5)*12}px`)});scene.addEventListener('pointerleave',()=>{scene.style.setProperty('--mouse-x','0px');scene.style.setProperty('--mouse-y','0px')});
function showDialog(dialog){dialog.showModal();document.documentElement.style.overflow='hidden'}
$$('dialog:not(#tile-playground)').forEach(dialog=>{dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dialog.close()}});dialog.addEventListener('close',()=>{document.documentElement.style.overflow=''});dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close()})});
$('#year').textContent=new Date().getFullYear();

const tabsFor=tab=>[...tab.closest('.classroom-tabs').querySelectorAll('[role=tab]')];
function selectFeature(selected){
  for(const tab of tabsFor(selected)){
    const active=tab===selected;
    tab.setAttribute('aria-selected',String(active));
    tab.tabIndex=active?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
  }
}
$$('.classroom-tabs [role=tab]').forEach(tab=>{
  const featureTabs=tabsFor(tab),index=featureTabs.indexOf(tab);
  tab.addEventListener('click',()=>{
    selectFeature(tab);
    if(tab.closest('#features'))mountDemo(document.getElementById(tab.getAttribute('aria-controls')).querySelector('[data-demo]'));
    history.replaceState(history.state,'','#'+tab.id);
  });
  tab.addEventListener('keydown',event=>{
    const count=featureTabs.length;
    const next={ArrowLeft:(index+count-1)%count,ArrowRight:(index+1)%count,Home:0,End:count-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    featureTabs[next].focus();
    featureTabs[next].click();
  });
});

// Old section links still open the right panel with its tabs in view.
function followFeatureLink(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('.classroom-tabs [role=tab]')){
    selectFeature(target);
    return;
  }
  const panel=target?.closest(':is(#features,#effective-practices) [role=tabpanel]');
  if(!panel)return;
  selectFeature(document.getElementById(panel.getAttribute('aria-labelledby')));
  target.scrollIntoView();
}
followFeatureLink();
addEventListener('hashchange',followFeatureLink);

// Mount real, memory-only app demos near the viewport, and dispose them after 20s away.
const demoRoots=$$('[data-demo]'),timers=new Map();
function mountDemo(root){
  if(root.querySelector('iframe'))return;
  clearTimeout(timers.get(root));
  const iframe=document.createElement('iframe');
  const mode=root.dataset.demo;
  iframe.title=root.id==='pbis-preview'?'Interactive Star Chart and Class Meter':'Interactive TeacherTiles '+mode+' example';
  iframe.setAttribute('sandbox','allow-scripts allow-same-origin');
  iframe.setAttribute('allow','fullscreen');
  const url=new URL('../tile-demo.html',import.meta.url);
  url.searchParams.set('mode',mode);
  iframe.src=url;
  root.replaceChildren(iframe);
}
function unmountLater(root){clearTimeout(timers.get(root));timers.set(root,setTimeout(()=>root.replaceChildren(),20000))}
// Each preview boots a full board. Warm up the visible one first, between
// gestures, and wait for its ready message before preparing the other tab.
let cancelWarmup;
function preparePreview(){
  cancelWarmup?.();
  if(document.hidden||!demoRoots.some(root=>root.dataset.visible==='true'))return;
  const active=demoRoots.find(root=>!root.closest('[hidden]'));
  if(!active)return;
  if(!active.querySelector('iframe'))cancelWarmup=afterScroll(()=>mountDemo(active),550);
  else if(active.querySelector('iframe.is-ready'))cancelWarmup=afterScroll(()=>demoRoots.forEach(mountDemo),550);
}
const demoObserver=new IntersectionObserver(([entry])=>{
  const visible=entry.intersectionRatio>=.05;
  for(const root of demoRoots){
    root.dataset.visible=String(visible);
    if(visible)clearTimeout(timers.get(root));
    else unmountLater(root);
  }
  preparePreview();
},{threshold:.05});
demoObserver.observe($('#features'));
// All three steps share the current board bundle and keep edits while switching examples.
const planningRoot=$('#planning-preview');
function showExample(type){
  planningRoot.dataset.example=type;
  mountDemo(planningRoot);
  const frame=planningRoot.querySelector('iframe');
  frame.contentWindow.showPlanningTile?.(type);
  frame.title='Interactive TeacherTiles '+(toolById(type)?.name||'planning')+' example';
}
$$('[data-planning]').forEach(button=>button.addEventListener('click',()=>{
  $$('[data-planning]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const mode=button.dataset.planning;
  for(const group of $$('.planning-tools'))group.hidden=group.dataset.tools!==mode;
  $('#planning-panel .stage-caption').hidden=mode!=='planning';
  showExample($('.planning-tools:not([hidden]) [aria-pressed=true]')?.dataset.example||'lessonplannertile');
}));
$$('.planning-tools button').forEach(button=>button.addEventListener('click',()=>{
  for(const b of button.parentElement.children)b.setAttribute('aria-pressed',String(b===button));
  showExample(button.dataset.example);
}));
$$('[data-pbis]').forEach(button=>button.addEventListener('click',()=>{
  $$('[data-pbis]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const root=$('#pbis-preview');
  root.dataset.demo=button.dataset.pbis;
  mountDemo(root);
  root.querySelector('iframe').contentWindow.showPbis?.(root.dataset.demo);
  $('.pbis-stage .stage-note').textContent=button.dataset.pbis==='stars'
    ?'Click a student to celebrate a little win.'
    :'Build toward a shared goal, one little win at a time.';
}));
addEventListener('message',event=>{
  if(event.origin!==location.origin)return;
  const root=demoRoots.find(el=>el.querySelector('iframe')?.contentWindow===event.source);
  if(!root)return;
  const data=event.data;
  if(data?.type==='demo-ready'){
    const iframe=root.querySelector('iframe');
    if(root===planningRoot)showExample(root.dataset.example);
    else iframe.contentWindow.showPbis?.(root.dataset.demo);
    iframe.classList.add('is-ready');
    preparePreview();
  }
  if(data?.type==='demo-height'&&Number.isFinite(data.height)){
    root.style.height=Math.min(2100,Math.max(300,data.height))+'px';
  }
  if(data?.type==='demo-scroll'&&data.delta&&Number.isFinite(data.delta)&&!$('dialog[open]')){
    if(useSectionSteps())wheelStep(data.delta);
    else window.scrollBy({top:Math.max(-1000,Math.min(1000,data.delta)),behavior:'instant'});
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return demoRoots.forEach(unmountLater);
  for(const root of demoRoots)if(root.dataset.visible==='true')clearTimeout(timers.get(root));
  preparePreview();
});

// Both moving strips and the searchable library are rebuilt from the same current catalog.
let catalog=null,iconRenderer=null,loading=false,lastRefresh=0,signature='';
function toolById(id){return catalog?.tiles.find(tile=>tile.id===id)}
function iconFor(tile){return renderIcon(tile,iconRenderer)}
function tileCard(tile,{interactive=false}={}){const card=document.createElement(interactive?'button':'article');card.className='tile-card';if(interactive){card.type='button';card.addEventListener('click',()=>openLibrary(tile.name));card.setAttribute('aria-label',`Explore ${tile.name}`)}const icon=document.createElement('span');icon.className='catalog-icon';icon.append(iconFor(tile));const body=document.createElement('div'),name=document.createElement('h3'),description=document.createElement('p');name.textContent=tile.name;description.textContent=tile.description;body.append(name,description);card.append(icon,body);return card}
function renderCatalog(){
  const categoryGroup=document.createElement('div');categoryGroup.className='category-group';for(const category of catalog.categories){const item=document.createElement('span');item.textContent=category.label;categoryGroup.append(item)}
  const categoryClone=categoryGroup.cloneNode(true);categoryClone.setAttribute('aria-hidden','true');$('#category-track').replaceChildren(categoryGroup,categoryClone);$('#category-track').style.setProperty('--category-speed',`${Math.max(45,catalog.categories.length*5)}s`);
  // Feature useful classroom staples first; every available tile follows once.
  const priorities=['timer','clock','visualschedule','abc','lessonplannertile','starchart','attendance','calendar','chime','fishtank'];const sorted=[...catalog.tiles].sort((a,b)=>{const ai=priorities.indexOf(a.id),bi=priorities.indexOf(b.id);return(ai<0?999:ai)-(bi<0?999:bi)||a.name.localeCompare(b.name)});
  const group=document.createElement('div');group.className='tile-group';for(const tile of sorted)group.append(tileCard(tile,{interactive:true}));const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('button').forEach(button=>{button.tabIndex=-1;button.addEventListener('mousedown',event=>event.preventDefault());button.addEventListener('click',()=>openLibrary(button.querySelector('h3').textContent))});$('#tile-track').replaceChildren(group,clone);$('#tile-track').style.setProperty('--tile-speed',`${Math.max(75,sorted.length*8)}s`);
  $('#catalog-summary').textContent=`${catalog.tiles.length} classroom tools, and room to grow. Find your favorites. Bring them together.`;
  const select=$('#tile-category'),previous=select.value;select.replaceChildren(new Option('All Categories','all'));for(const category of catalog.categories)select.add(new Option(category.label,category.id));if([...select.options].some(option=>option.value===previous))select.value=previous;
  $$('[data-tool-icon]').forEach(el=>{const tile=toolById(el.dataset.toolIcon);if(tile)el.replaceChildren(iconFor(tile))});
  $$('[data-hero-tool]').forEach(el=>{const tile=toolById(el.dataset.heroTool);if(tile)el.querySelector('.hero-tool-icon').replaceChildren(iconFor(tile))});
  $$('[data-featured-tools]').forEach(el=>{el.replaceChildren();for(const id of el.dataset.featuredTools.split(',')){const tile=toolById(id);if(!tile)continue;const item=document.createElement('span');item.append(iconFor(tile),document.createTextNode(tile.name));el.append(item)}});
  if($('#library-dialog').open)renderLibrary();
}
function renderLibrary(){if(!catalog)return;const query=$('#tile-search').value.trim().toLowerCase(),category=$('#tile-category').value;const tiles=catalog.tiles.filter(tile=>(category==='all'||tile.categories.includes(category))&&`${tile.name} ${tile.description}`.toLowerCase().includes(query));$('#library-results').replaceChildren(...tiles.map(tile=>tileCard(tile)));$('#library-result-count').textContent=`${tiles.length} ${tiles.length===1?'tile':'tiles'}${query?' matching your search':''}`;$('.library-empty').hidden=tiles.length>0}
function openLibrary(query=''){$('#tile-search').value=query;$('#tile-category').value='all';renderLibrary();showDialog($('#library-dialog'))}
$('#open-library').addEventListener('click',()=>openLibrary());$('#tile-search').addEventListener('input',renderLibrary);$('#tile-category').addEventListener('change',renderLibrary);
async function refreshCatalog(){if(loading)return;loading=true;if($('#refresh-catalog'))$('#refresh-catalog').disabled=true;try{const next=await fetchCatalog({fallback:!catalog});({tileIcon:iconRenderer}=await getReader());const nextSignature=JSON.stringify([next.categories,next.tiles]);catalog=next;if(signature!==nextSignature){signature=nextSignature;renderCatalog()}lastRefresh=Date.now();if($('#catalog-status'))$('#catalog-status').textContent=`${next.source==='app'?'Current app catalog':'Bundled fallback catalog'} · ${next.tiles.length} available tiles · checked ${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}${next.source==='fallback'?'. Live source unavailable; retry to reconnect.':''}`;}catch(error){if($('#catalog-status'))$('#catalog-status').textContent=catalog?'Could not refresh. Keeping the last valid catalog.':'The tile library could not load. Please try Refresh Catalog.';if(!catalog)$('#catalog-summary').textContent='Explore the classroom tools in TeacherTiles.'}finally{loading=false;if($('#refresh-catalog'))$('#refresh-catalog').disabled=false}}
$('#refresh-catalog')?.addEventListener('click',refreshCatalog);refreshCatalog();setInterval(()=>{if(!document.hidden&&Date.now()-lastRefresh>300000)refreshCatalog()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastRefresh>300000)refreshCatalog()});

$('#contact-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget,button=form.querySelector('[type="submit"]'),status=$('#form-status');
  if(button.disabled||!form.reportValidity())return;
  const data=new FormData(form);
  const message=`School / organization: ${data.get('organization')||'Not specified'}\nRole: ${data.get('role')||'Not specified'}\nInterest: ${data.get('interest')}\n\n${String(data.get('message')||'').trim()}`;
  if(message.length>5000){status.textContent='Please shorten your message so it and your school details fit within 5,000 characters.';return;}
  const fields=[...form.querySelectorAll('input,select,textarea')];
  button.disabled=true;fields.forEach(field=>field.disabled=true);status.textContent='Sending your message…';
  try{
    const {firebaseConfig}=await import('../firebase-config.js');
    const response=await fetch(`https://us-central1-${firebaseConfig.projectId}.cloudfunctions.net/contactEmail`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:String(data.get('name')||'').trim(),email:String(data.get('email')||'').trim(),subject:`TeacherTiles inquiry: ${data.get('interest')}`,message})
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok||result?.success!==true)throw new Error(result?.message||'Message could not be sent. Please try again in a moment.');
    form.reset();status.textContent='Message sent. Thank you!';
  }catch(error){status.textContent=error.message||'Message could not be sent. Please try again in a moment.';}
  finally{button.disabled=false;fields.forEach(field=>field.disabled=false);}
});

// Add direct image links here in display order, e.g. { src: 'https://example.org/board.webp', alt: 'Morning routine board with a visual schedule' }.
const boardImages = [
];

const gallery = $('#gallery-track');
const galleryControls = $('.gallery-controls');
const boards = boardImages.length ? boardImages : [null, null, null];
boards.forEach((board, i) => {
  const slide = document.createElement('figure');
  slide.className = 'gallery-board';
  slide.setAttribute('aria-label', 'Board ' + (i + 1) + ' of ' + boards.length);
  if (board) {
    const image = new Image();
    image.alt = board.alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      const message = document.createElement('div');
      message.className = 'gallery-placeholder';
      message.textContent = 'Board preview unavailable';
      slide.replaceChildren(message);
    });
    image.src = board.src;
    slide.append(image);
  } else {
    slide.append($('#gallery-placeholder').content.cloneNode(true));
  }
  gallery.append(slide);
});

if (boards.length > 1) {
  galleryControls.hidden = false;
  const [prevBoard, nextBoard] = galleryControls.querySelectorAll('button');
  const position = $('.gallery-position');
  let selectedBoard = -1;
  function updatePosition() {
    const end = gallery.scrollWidth - gallery.clientWidth;
    const step = gallery.children[1].offsetLeft;
    const index = gallery.scrollLeft >= end - 1 ? boards.length - 1 : Math.max(0, Math.round(gallery.scrollLeft / step));
    if (index === selectedBoard) return;
    selectedBoard = index;
    position.textContent = (index + 1) + ' / ' + boards.length;
  }
  function moveBoard(delta) {
    const index = (selectedBoard + delta + boards.length) % boards.length;
    gallery.scrollTo({left:gallery.children[index].offsetLeft, behavior:motionPaused ? 'instant' : 'smooth'});
  }
  prevBoard.addEventListener('click', () => moveBoard(-1));
  nextBoard.addEventListener('click', () => moveBoard(1));
  gallery.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveBoard(event.key === 'ArrowLeft' ? -1 : 1);
  });
  gallery.addEventListener('scroll', updatePosition, {passive:true});
  updatePosition();
}
