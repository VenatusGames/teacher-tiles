const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n;};
export function tagEditor(initial=[]){
 const root=el('div','template-tag-editor'),chips=el('div','template-tags'),input=el('input');input.placeholder='Type a tag and press Enter';input.setAttribute('aria-label','Add a tag');input.maxLength=24;let values=[...initial];
 const paint=()=>{chips.replaceChildren();values.forEach(tag=>{const chip=el('span','template-tag',tag),remove=el('button','','×');remove.type='button';remove.setAttribute('aria-label',`Remove tag ${tag}`);remove.onclick=()=>{values=values.filter(t=>t!==tag);input.setCustomValidity('');paint();input.focus();};chip.append(remove);chips.append(chip);});};
 const add=()=>{const tag=input.value.trim().toLowerCase();if(tag&&values.length<10&&!values.includes(tag))values.push(tag);if(values.includes(tag))input.value='';input.setCustomValidity(tag&&values.length>=10&&!values.includes(tag)?'Use up to ten tags.':'');paint();};
 input.oninput=()=>input.setCustomValidity('');input.onkeydown=e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();add();}};input.onblur=e=>{if(input.value.trim()&&!e.relatedTarget?.closest('.template-tag'))add();};root.append(input,chips);paint();return {element:root,values:()=>{add();return [...values];}};
}
const paths={
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
 refresh:'M20 10a8 8 0 1 0-1.7 7M20 4v6h-6',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 compass:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
 boards:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z',
 mine:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
 heart:'M12 21 3.8 13C-2 6 7 0 12 7 17 0 26 6 20.2 13Z',
 star:'m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z',
 left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',arrow:'M4 12h16m-6-6 6 6-6 6',
 pause:'M9 5v14m6-14v14',play:'M6 4v16l13-8Z',close:'m6 6 12 12M18 6 6 18'
};
export function icon(name){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',paths[name]);svg.append(path);
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 svg.classList.add('gallery-icon','gallery-icon--'+name);
 return svg;
}
function control(label,symbol,action){
 const b=el('button','gallery-control');
 b.type='button';b.title=label;b.setAttribute('aria-label',label);
 b.append(icon(symbol));b.onclick=action;
 return b;
}
export function discoveryShelves(root,data,card,onTag){
 root.replaceChildren();
 root.className='template-discovery';
 const cleanups=[];
 function shelf(title,cls){
  const section=el('section','template-shelf '+cls);
  const head=el('div','gallery-section-head');
  head.append(el('h3','',title));section.append(head);root.append(section);
  return {section,head};
 }

 const picks=data.featured||[];
 if(picks.length){
  const {section,head}=shelf('Featured Boards','gallery-spotlight');
  head.firstChild.prepend(icon('star'));
  const slides=el('div','template-featured');
  const controls=el('div','template-feature-controls');
  const position=el('span','gallery-position');
  let current=0,paused=false;
  function show(i){
   current=(i+picks.length)%picks.length;
   [...slides.children].forEach((slide,j)=>slide.hidden=j!==current);
   position.textContent=(current+1)+' / '+picks.length;
   root.dispatchEvent(new Event('templatepreviewresize',{bubbles:true}));
  }
  picks.forEach((m,i)=>{
   const slide=card(m);
   slide.classList.add('template-feature-slide');
   slide.hidden=i!==0;
   const cta=el('span','gallery-preview-link','Preview Board');cta.append(icon('arrow'));
   slide.querySelector('.template-card-copy')?.append(cta);
   slides.append(slide);
  });
  section.append(slides);
  if(picks.length>1){
   const motion=matchMedia('(prefers-reduced-motion: reduce)');
   paused=motion.matches;
   const pause=control('Pause Rotation','pause',()=>{paused=!paused;updatePause()});
   function updatePause(){
    pause.title=paused?'Resume Rotation':'Pause Rotation';
    pause.setAttribute('aria-label',pause.title);
    pause.replaceChildren(icon(paused?'play':'pause'));
   }
   updatePause();
   controls.append(control('Previous Featured Board','left',()=>show(current-1)),position,
    control('Next Featured Board','right',()=>show(current+1)),pause);
   head.append(controls);
   const timer=setInterval(()=>{
    if(!paused&&!document.hidden&&section.getClientRects().length&&!section.matches(':hover,:focus-within')&&!document.querySelector('.template-dialog[open]'))show(current+1);
   },7000);
   cleanups.push(()=>clearInterval(timer));
  }
  show(0);
 }

 if(data.curated?.length){
  const {section,head}=shelf('TeacherTiles Curated','gallery-curated');
  const row=el('div','template-shelf-row');
  for(const m of data.curated)row.append(card(m));
  section.append(row);
  const scroll=dir=>row.scrollBy({left:dir*(row.firstChild.offsetWidth+16),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  const arrows=el('div','gallery-arrows');
  const back=control('Previous Curated Boards','left',()=>scroll(-1));
  const next=control('More Curated Boards','right',()=>scroll(1));
  arrows.append(back,next);head.append(arrows);
  function sync(){
   const max=row.scrollWidth-row.clientWidth;
   arrows.hidden=max<2;back.disabled=row.scrollLeft<2;next.disabled=row.scrollLeft>=max-2;
  }
  const observer=new ResizeObserver(sync);
  observer.observe(row);row.addEventListener('scroll',sync,{passive:true});
  cleanups.push(()=>observer.disconnect());
 }

 const {section,head}=shelf('Explore Boards','gallery-explore');
 const browser=el('div','template-tag-browser'),bar=el('div','template-tag-filters');
 const pager=el('div','template-tag-pager');
 const tags=[...new Set((data.tags||[]).filter(Boolean))];
 const pageSize=30,pages=Math.max(1,Math.ceil(tags.length/pageSize));
 let page=0,active='';
 const previous=control('Previous Tags','left',()=>{page--;renderTags()});
 const next=control('More Tags','right',()=>{page++;renderTags()});
 const pageLabel=el('span','gallery-position');
 function renderTags(){
  const visible=tags.slice(page*pageSize,(page+1)*pageSize);
  if(active&&!visible.includes(active))visible.unshift(active);
  bar.replaceChildren();
  for(const tag of ['',...visible]){
   const b=el('button','template-tag-filter',tag?'#'+tag:'All');
   b.type='button';b.setAttribute('aria-pressed',String(tag===active));
   b.onclick=()=>{
    if(tag===active)return;
    active=tag;renderTags();
    [...bar.children].find(item=>item.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true});
    onTag(tag);
   };
   bar.append(b);
  }
  previous.disabled=page===0;next.disabled=page>=pages-1;
  pageLabel.textContent=(page+1)+' / '+pages;
  pager.hidden=pages===1;
 }
 pager.append(previous,pageLabel,next);
 browser.append(bar,pager);
 if(tags.length)section.append(browser);
 renderTags();
 return ()=>cleanups.forEach(clean=>clean());
}
