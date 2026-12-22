import {presentationReview} from './presentation-review.js?v=20261017-shared-presentations';
import '../boards/cosmetics-policy.js?v=20261016-template-preview';
import {tagEditor,discoveryShelves,icon} from './discovery.js?v=gallery-2';
import './contract.js?v=20261222-math-tools';
import {tileLabels} from './labels.js?v=20261222-math-tools';
const contract=globalThis.TeacherTilesTemplateContract;
const make=(tag,className,value)=>{const e=document.createElement(tag);if(className)e.className=className;if(value!==undefined)e.textContent=value;return e;};
const button=(label,fn,cls='')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b;};
function makeDialog(title,{explicitClose=false}={},admin){
 const d=make('dialog','template-dialog'+(admin?'':' gallery-dialog')),header=make('header');
 const close=button('',()=>d.close(),'template-close');
 close.setAttribute('aria-label','Close');close.append(icon('close'));
 d.setAttribute('aria-label',title);
 header.append(make('h2','',title),close);
 d.append(header);document.body.append(d);
 d.addEventListener('click',e=>{
  if(e.target!==d||explicitClose)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
 if(explicitClose)d.addEventListener('cancel',e=>e.preventDefault());
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 return d;
}
function authorLine(meta,tag='small'){
 const line=make(tag,'template-author');line.append(document.createTextNode('From '));
 const name=make('span',!meta.official&&meta.authorSubscriber===true?'subscriber-name-shine':'',meta.official?'TeacherTiles':meta.authorName||'TeacherTiles member');
 line.append(name);return line;
}
function contentLines(tile){const lines=[];for(const e of tile.editables||[]){const doc=new DOMParser().parseFromString((e.html||'').replace(/<\/(p|div|li|h[1-3])>|<br\s*\/?\s*>/gi,'\n$&'),'text/html');if(doc.body.textContent)lines.push(doc.body.textContent.trim());}const scan=(v,key='')=>{if(['sharedPresentation','presentationId'].includes(key))return;if(typeof v==='string'&&!v.startsWith('data:')&&v.length&& !['version','border','borderColor','palette','src','previewSrc','url','sourceUrl','creator','license'].includes(key))lines.push(v);else if(v&&typeof v==='object')Object.entries(v).forEach(([k,val])=>scan(val,k));};scan(tile.special);return [...new Set(lines)];}
function placeholder(type){
 const e=make('div','template-placeholder');
 const art={meditation:'◉',timer:'◷',interactive:'◷',clock:'◷',egghatching:'🥚',flowerpots:'🌱',spreadsheet:'▦',coinflip:'◉',noise:'▥',squishy:'▣',glitterjar:'✧',fishtank:'🐠',piano:'♬',visualschedule:'☷'};
 e.append(make('span','',art[type]||'▦'));if(['egghatching','flowerpots','classmeter','collections','starchart','prizeboard','pbisconsole','punchcards','racer','classvsclass','seatingchart','attendance'].includes(type))e.append(make('small','','Connect your own class'));return e;
}
export function preview(snapshot){
 const wrap=make('div','template-preview'),objects=snapshot?.objects||[];
 const boxes=objects.map(o=>({o,x:Number(o.transform?.left)||0,y:Number(o.transform?.top)||0,w:(Number(o.transform?.width)||320)*(Number(o.transform?.uniformScale)||1),h:(Number(o.transform?.height)||240)*(Number(o.transform?.uniformScale)||1)}));
 if(!boxes.length){wrap.textContent='No tiles';return wrap;}
 const minX=Math.min(...boxes.map(b=>b.x)),minY=Math.min(...boxes.map(b=>b.y)),width=Math.max(...boxes.map(b=>b.x+b.w))-minX,height=Math.max(...boxes.map(b=>b.y+b.h))-minY;
 wrap.style.aspectRatio=String(Math.max(.7,Math.min(2,width/height)));for(const b of boxes){const tile=make('div','template-preview-tile');Object.assign(tile.style,{left:(b.x-minX)/width*96+2+'%',top:(b.y-minY)/height*96+2+'%',width:b.w/width*96+'%',height:b.h/height*96+'%'});const palette={yellow:'#fff6cd',pink:'#ffe9ef',blue:'#e7f1ff',green:'#e5f5ed',lavender:'#eee7fa',cream:'#fff9ed',charcoal:'#e3e6eb'};tile.style.backgroundColor=palette[b.o.dataset?.bg||b.o.dataset?.color]||'#fff';const lines=contentLines(b.o);tile.append(make('strong','',tileLabels[b.o.type]||b.o.type));if(lines.length)tile.append(make('span','',lines.join('\n').slice(0,350)));const src=b.o.special?.sharedPresentation?.cover||b.o.special?.src||b.o.special?.image||b.o.sticker?.src;if(src){const img=make('img');img.src=src;img.alt='Template image';tile.append(img);}else if(b.o.sticker?.emoji)tile.append(make('span','',b.o.sticker.emoji));else if(!lines.length)tile.append(placeholder(b.o.type));wrap.append(tile);}return wrap;
}
function inspect(snapshot,request){const holder=make('details','template-inspect-group'),list=make('div','template-inspect');holder.append(make('summary','',`Included Tiles (${snapshot?.objects?.length||0})`),list);if(snapshot?.frames?.length)list.append(make('p','', 'Frames: '+snapshot.frames.map(f=>f.name).join(' · ')));for(const tile of snapshot?.objects||[]){const item=make('details'),summary=make('summary','',tileLabels[tile.type]||tile.type);item.append(summary);for(const page of [tile,...(tile.tabs?.items||[])]){if(page.type==='presentation'&&(page.special?.presentationId||page.special?.sharedPresentation)){item.append(presentationReview(page.special,request));continue;}item.append(make('p','',contentLines(page).join('\n')||'Default tile setup'));const visit=v=>{if(typeof v==='string'&&v.startsWith('data:image/')){const img=make('img');img.src=v;img.alt='Uploaded image for review';item.append(img);}else if(v&&typeof v==='object')Object.values(v).forEach(visit);};visit(page.special);visit(page.sticker);}list.append(item);}return holder;}
let cosmeticsCatalog;
function inspectCosmetics(snapshot){
 const group=make('details','template-inspect-group template-cosmetics'),summary=make('summary','','Paid & Subscriber Cosmetics'),body=make('div','template-cosmetics-list');
 group.append(summary,body);body.textContent='Loading cosmetics…';
 if(!cosmeticsCatalog)cosmeticsCatalog=fetch(new URL('../boards/cosmetics-catalog.json?v=20261021-thanksgiving',import.meta.url)).then(r=>{if(!r.ok)throw Error('Could not load cosmetics');return r.json();}).catch(e=>{cosmeticsCatalog=null;throw e;});
 cosmeticsCatalog.then(catalog=>{
  const requirements=globalThis.TeacherTilesCosmeticsPolicy.policy(catalog).requirements(snapshot),unique=new Map();
  for(const r of requirements){const key=[...r.products].sort().join('|');if(!unique.has(key))unique.set(key,r);}
  summary.textContent=`Paid & Subscriber Cosmetics (${unique.size})`;body.replaceChildren();
  const name=id=>id.replace(/^(tile-skin-|theme-|sticker-)/,'').split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
  for(const r of unique.values()){const row=make('div','template-cosmetic-row');row.append(make('strong','',r.products.map(name).join(' or ')),make('span','',({theme:'Theme pack',skin:'Tile skin',sticker:'Sticker pack',tile:'Premium tile'})[r.kind]||'Cosmetic'));body.append(row);}
  if(!unique.size)body.append(make('p','','No paid or subscriber cosmetics on this board.'));
  else body.append(make('p','template-hint','Available with the listed purchases or an eligible membership. Alternative packs are shown with “or”.'));
 }).catch(()=>{body.textContent='Cosmetics could not be loaded. Reopen the preview to try again.';});
 return group;
}
export function createTemplateLibrary({element,call,getUid,capture,importBoard,knownTypes,renderPreview=preview,listBoards,readBoard,admin=false}){
 const dialog=(title,opts)=>makeDialog(title,opts,admin);
 let mode=admin?'pending':'discover',cursor=null,identity=null,generation=0,busy=false,stopRotation=()=>{},tagGeneration=0;
 const cache=new Map(),likeCounts=new Map();
 const heading=make('h2','',admin?'Board Templates':'Template Gallery'),bar=make('div','template-toolbar'),status=make('p','template-status'),grid=make('div','template-grid'),search=make('input');search.type='search';search.placeholder='Search a word or tag';search.setAttribute('aria-label','Search templates');status.setAttribute('role','status');
 const browse=button(admin?'Pending Review':'Discover',()=>setMode(admin?'pending':'discover')),mine=button(admin?'Reported':'My Submissions',()=>setMode(admin?'unlisted':'mine'));
 const refresh=button('Refresh',()=>load(true)),more=button('Load More',()=>load(false,true),'gallery-more');more.hidden=true;
 const searchForm=make('form','template-search');searchForm.hidden=admin;searchForm.append(search,button('Search',()=>{}));searchForm.lastChild.type='submit';searchForm.onsubmit=e=>{e.preventDefault();load(true);};
 const allTemplates=admin?button('All Templates',()=>setMode('all')):null;
 const featuredTemplates=admin?button('Featured',()=>setMode('featured')):null;
 const header=make('div','gallery-header');
 element.classList.toggle('board-gallery',!admin);
 if(admin){
  bar.append(browse,mine,allTemplates,featuredTemplates,searchForm,refresh);
 }else{
  const upload=button('Upload a Board',()=>pickBoard(),'template-primary');
  upload.prepend(icon('upload'));
  const tabs=make('div','gallery-tabs');
  browse.prepend(icon('compass'));mine.prepend(icon('mine'));
  tabs.append(browse,mine);
  refresh.setAttribute('aria-label','Refresh');refresh.title='Refresh';
  refresh.className='gallery-control';refresh.replaceChildren(icon('refresh'));
  search.placeholder='Search boards or tags…';
  const submit=searchForm.lastChild;
  submit.setAttribute('aria-label','Search');submit.title='Search';
  submit.replaceChildren(icon('search'));
  searchForm.prepend(submit);
  search.addEventListener('input',()=>{if(!search.value)load()});
  header.append(heading,upload);
  bar.append(tabs,searchForm,refresh);
 }
 const loadingScreen=make('div','template-gallery-loading'),loadingArt=make('div','template-gallery-loading__art');
 loadingScreen.hidden=true;loadingScreen.setAttribute('role','status');loadingScreen.setAttribute('aria-live','polite');loadingArt.setAttribute('aria-hidden','true');
 for(let i=0;i<3;i++)loadingArt.append(make('span'));
 loadingScreen.append(loadingArt,make('p','template-gallery-loading__label','Loading Board Gallery'));
 element.replaceChildren(admin?heading:header,bar,status,grid,more,loadingScreen);element.classList.add('template-library');
 function showGalleryLoading(active){
  const show=active&&!admin;loadingScreen.hidden=!show;element.classList.toggle('is-gallery-loading',show);
  for(const child of [status,grid,more])child.inert=show;
 }

 const fit=()=>requestAnimationFrame(()=>{for(const box of element.querySelectorAll('.board-mini-object.is-real-tile')){const module=box.querySelector('.module');if(module&&box.clientWidth){const scale=Math.min(box.clientWidth/parseFloat(module.style.width),box.clientHeight/parseFloat(module.style.height));if(Number.isFinite(scale)&&scale>0)module.style.transform='scale('+scale+')';}}});element.addEventListener('templatepreviewresize',fit);new ResizeObserver(fit).observe(element);
 const request=async data=>{const uid=getUid(),result=await call(admin?'boardTemplateModeration':'boardTemplates',data);if(!uid||uid!==getUid())throw new Error('Your sign-in changed. Please reopen templates.');return result?.data||result;};
 function syncTabs(){featuredTemplates?.setAttribute('aria-pressed',String(mode==='featured'));allTemplates?.setAttribute('aria-pressed',String(mode==='all'));browse.setAttribute('aria-pressed',String(mode==='discover'||mode==='pending'));mine.setAttribute('aria-pressed',String(mode==='mine'||mode==='unlisted'));searchForm.hidden=(admin&&!['all','featured'].includes(mode))||mode==='mine';}
 function setMode(next){mode=next;search.value='';syncTabs();load();}
 function art(snapshot,m={}){const wrap=make('div','template-board-art');wrap.inert=true;wrap.append(renderPreview(snapshot));if(m.status==='pending')wrap.append(make('span','template-pending-badge','PENDING'));return wrap;}
 function card(m){
  const c=button('',()=>detail(m),'template-card');
  const snapshot=m.preview||{objects:(m.layout||[]).map(v=>({type:v.type,transform:{left:v.x,top:v.y,width:v.w,height:v.h},dataset:{bg:v.color}}))};
  const copy=make('div','template-card-copy'),author=authorLine(m);
  const stats=make('div','gallery-stats'),votes=likeCounts.get(m.id)??m.likes??m.votes??0;
  c.dataset.templateId=m.id;
  c.setAttribute('aria-label',m.title+', '+votes+' likes, '+m.tileCount+' tiles');
  const likes=make('span','gallery-likes',String(votes));
  likes.prepend(icon('heart'));
  const tiles=make('span','',m.tileCount+(m.tileCount===1?' Tile':' Tiles'));
  tiles.prepend(icon('boards'));
  stats.append(likes,tiles);
  if(mode==='mine'||admin)stats.append(make('span','template-state',m.status.replace('-',' ')));
  if(m.official){
   const logo=make('img','template-official-logo');
   logo.src='assets/profile/teachertiles-profile-logo.png';logo.alt='';
   author.prepend(logo);
  }
  const line=make('div','gallery-byline');line.append(author,stats);
  copy.append(make('strong','',m.title),make('span','gallery-description',m.description),line);
  if(m.feedback&&(mode==='mine'||admin))copy.append(make('p','gallery-feedback',m.feedback));
  c.append(art(snapshot,m),copy);
  return c;
 }
 function render(items,append=false){if(!append){stopRotation();grid.replaceChildren();grid.className='template-grid';}for(const m of items)grid.append(card(m));status.textContent=grid.childElementCount?'':'No templates here yet.';}
 function home(data){
  stopRotation();
  stopRotation=discoveryShelves(grid,data,card,tag=>loadTag(tag));
  status.textContent='';
  const section=grid.querySelector('.gallery-explore');
  const sort=make('div','gallery-tabs gallery-sort');
  sort.setAttribute('role','group');sort.setAttribute('aria-label','Sort Boards');
  const results=make('div','template-grid'),notice=make('p','template-status');
  notice.setAttribute('role','status');
  const next=button('Load More Boards',()=>loadTag(activeTag,true),'gallery-more');
  let activeTag='',order='rated',tagCursor=null;
  for(const [value,title] of [['rated','Most Liked'],['newest','Newest']]){
   const b=button(title,()=>{
    if(order===value)return;
    order=value;
    for(const item of sort.children)item.setAttribute('aria-pressed',String(item===b));
    loadTag(activeTag);
   });
   b.setAttribute('aria-pressed',String(order===value));sort.append(b);
  }
  section.querySelector('.gallery-section-head').append(sort);
  section.append(notice,results,next);
  const initial=data.highlyRated||[],last=initial.at(-1);
  const popular={items:initial,cursor:initial.length===12?{id:last.id,value:last.votes}:null};
  function display(result,append){
   if(!append)results.replaceChildren();
   for(const m of result.items)results.append(card(m));
   tagCursor=result.cursor;
   next.hidden=!tagCursor;
   notice.textContent=results.childElementCount?'':activeTag?'No boards with this tag yet.':'No templates here yet.';
  }
  display(popular,false);
  async function loadTag(tag,append=false){
   const ticket=++tagGeneration,parentGeneration=generation;
   activeTag=tag;
   const key='tag:'+tag+':'+order+':'+JSON.stringify(append?tagCursor:null);
   next.disabled=true;
   notice.textContent='Loading boards…';
   results.setAttribute('aria-busy','true');
   try{
    let result=cache.get(key);
    if(!tag&&order==='rated'&&!append)result=popular;
    else if(!result||Date.now()-result.at>=300000){
     const page=await request({action:'list',tag,sort:order,cursor:append?tagCursor:null});
     if(parentGeneration!==generation)return;
     result={...page,at:Date.now()};cache.set(key,result);
    }
    if(ticket===tagGeneration&&parentGeneration===generation)display(result,append);
   }catch(e){
    if(ticket===tagGeneration&&parentGeneration===generation){
     if(!append){results.replaceChildren();next.hidden=true;}
     notice.textContent=e.message||'Boards could not load.';
    }
   }finally{
    if(ticket===tagGeneration){next.disabled=false;results.removeAttribute('aria-busy')}
   }
  }
 }
 async function load(force=false,append=false){if(!getUid()){reset();status.textContent='Sign in to browse and share templates.';return;}if(identity!==getUid()){reset();identity=getUid();}syncTabs();if(force){cache.clear();likeCounts.clear();}const token=++generation,isHome=!admin&&mode==='discover'&&!search.value.trim(),key=mode+':'+search.value.trim();refresh.disabled=more.disabled=true;showGalleryLoading(!append);status.classList.toggle('template-loading',admin&&!grid.childElementCount);status.textContent=admin&&!grid.childElementCount?'LOADING':append?'Loading templates…':'';element.setAttribute('aria-busy','true');
  try{let data=!append&&cache.get(key);if(!data||Date.now()-data.at>=300000){data={...(await request({action:isHome?'discover':'list',mine:mode==='mine',status:mode,search:search.value,cursor:append?cursor:null})),at:Date.now()};if(!append&&token===generation){cache.set(key,data);likeCounts.clear();}}if(token!==generation)return;if(isHome){home(data);more.hidden=true;}else{render(data.items,append);cursor=data.cursor;more.hidden=!cursor;}}
  catch(e){if(token===generation){
   if(!append){stopRotation();grid.replaceChildren();more.hidden=true;}
   status.textContent=e.message||'Templates could not load.';
  }}finally{if(token===generation){refresh.disabled=more.disabled=false;showGalleryLoading(false);status.classList.remove('template-loading');element.removeAttribute('aria-busy');}}
 }
 async function detail(meta){const d=dialog(meta.title),message=make('p','gallery-summary','Loading preview…');d.classList.add('gallery-detail');d.append(message);try{const data=await request({action:'detail',id:meta.id});if(!d.isConnected)return;message.textContent=data.meta.description;const byline=make('div','gallery-detail-meta');
  byline.append(authorLine(data.meta,'p'),make('p','template-rating','♥ '+(data.meta.likes??data.meta.votes??0)+' likes'));
  d.append(art(data.snapshot,data.meta),byline,message,inspect(data.snapshot,request),inspectCosmetics(data.snapshot));if(data.meta.feedback)d.append(make('p','','Reviewer feedback: '+data.meta.feedback));
  const actions=make('div','template-actions'),feedback=make('textarea');feedback.placeholder=admin?'Feedback for the author':'Describe the problem';feedback.setAttribute('aria-label',feedback.placeholder);const act=async fn=>{actions.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn();}catch(e){message.textContent=e.message;}finally{actions.querySelectorAll('button').forEach(b=>b.disabled=false);}};
  if(admin){const update=changes=>act(async()=>{await request({action:'curate',id:meta.id,revision:data.meta.revision,...changes});d.close();load(true);});actions.append(button(data.meta.official?'Release TeacherTiles Claim':'Claim as TeacherTiles',()=>update({official:!data.meta.official})));if(data.meta.status==='approved')actions.append(button(data.meta.featured?'Unfeature':'Feature Board',()=>update({featured:!data.meta.featured})));actions.append(button('Delete Template',()=>confirmDelete(data.meta,d),'template-reject'));if(!['pending','unlisted'].includes(data.meta.status)){d.append(actions);return;}const official=make('input');official.type='checkbox';official.checked=!!data.meta.official;const label=make('label','template-confirm','Official — From TeacherTiles');label.prepend(official);d.append(label,make('p','template-hint','Official boards appear on the TeacherTiles Curated shelf.'),make('p','template-review-check','Check every tile and tab for personal information, profanity, inappropriate imagery, and unsafe links before approving.'),feedback);for(const r of data.reports||[])d.append(make('p','','Report: '+r.reason));actions.append(button('Approve',()=>act(async()=>{await request({action:'review',id:meta.id,revision:data.meta.revision,decision:'approve',official:official.checked});d.close();load(true);}), 'template-approve'),button('Send Back',()=>act(async()=>{await request({action:'review',id:meta.id,revision:data.meta.revision,decision:'send-back',feedback:feedback.value});d.close();load(true);}), 'template-reject'));
  }else if(mode==='mine'){actions.append(button('Edit Details',()=>{d.close();editDetails(data.meta);}),button('Delete Template',()=>confirmDelete(data.meta,d),'template-reject'));if(['sent-back','approved'].includes(data.meta.status))actions.append(button('Replace Board',()=>{d.close();pickBoard(data.meta);}));}
  else {const importKey=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),vote=button(data.liked||data.upvoted?'♥ Liked':'♡ Like',()=>act(async()=>{const result=await request({action:'like',id:meta.id,liked:vote.getAttribute('aria-pressed')!=='true'});const liked=result.liked!==false;vote.textContent=liked?'♥ Liked':'♡ Like';vote.setAttribute('aria-pressed',String(liked));const count=result.likes??result.votes??data.meta.votes;d.querySelector('.template-rating').textContent='♥ '+count+' likes';
   // Keep the current tag, page and scroll position without a second read.
   likeCounts.set(meta.id,count);
   for(const card of grid.querySelectorAll('.template-card')){
    if(card.dataset.templateId!==String(meta.id))continue;
    card.querySelector('.gallery-likes').lastChild.textContent=String(count);
    card.setAttribute('aria-label',card.getAttribute('aria-label').replace(/\d+ likes,/,count+' likes,'));
   }
   cache.clear();}));vote.setAttribute('aria-pressed',String(!!(data.liked||data.upvoted)));actions.append(button('Add to My Boards',()=>act(async()=>{await importBoard(meta.id,importKey);d.close();}),'template-primary'),vote);const report=button(data.reported?'Reported':'Report',()=>{
   if(data.reported)return;
   const reportDialog=dialog('Report Template'),form=make('form','template-upload'),label=make('label','','Describe the problem'),notice=make('p','template-status'),controls=make('div','template-actions');
   notice.setAttribute('role','status');feedback.required=true;label.append(feedback);
   const cancel=button('Cancel',()=>reportDialog.close()),submit=button('Submit Report',()=>{},'template-primary');submit.type='submit';controls.append(cancel,submit);form.append(label,notice,controls);reportDialog.append(form);feedback.focus();
   form.onsubmit=async event=>{event.preventDefault();if(submit.disabled)return;const reason=feedback.value.trim();if(!reason){notice.textContent='Please describe the problem before submitting.';feedback.focus();return;}submit.disabled=true;cancel.disabled=true;notice.textContent='Sending report…';try{await request({action:'report',id:meta.id,reason});data.reported=true;report.textContent='Reported';report.disabled=true;message.textContent='Report received. Thank you.';cache.clear();reportDialog.close();}catch(error){notice.textContent=error.message||'Your report could not be sent. Please try again.';}finally{submit.disabled=false;cancel.disabled=false;}};
  });report.disabled=!!data.reported;actions.append(report);}d.append(actions);
 }catch(e){message.textContent=e.message;}}
 function confirmDelete(meta,parent){const d=dialog('Delete Template?'),notice=make('p','','This removes '+meta.title+' from '+(admin?'the community and developer library':'your submissions and the community')+'. Boards people have already copied will stay in their accounts.');const actions=make('div','template-actions');d.classList.add('template-delete');
  d.append(notice,actions);
  actions.append(button('Cancel',()=>d.close()),button('Delete Permanently',async e=>{const remove=e.currentTarget;remove.disabled=true;try{await request({action:'delete',id:meta.id});d.close();parent.close();load(true);}catch(error){notice.textContent=error.message;remove.disabled=false;}},'template-reject'));}
 function fields(form,previous={}){const title=make('input'),description=make('textarea'),tags=tagEditor(previous.tags||[]);title.maxLength=90;title.minLength=3;title.required=true;title.value=previous.title||'';description.maxLength=1500;description.minLength=10;description.required=true;description.value=previous.description||'';for(const [name,input] of [['Title',title],['Description',description]]){const label=make('label','',name);label.append(input);form.append(label);}form.append(make('span','template-field-label','Tags'),tags.element);return ()=>({title:title.value,description:description.value,tags:tags.values()});}
 function editDetails(meta){const d=dialog('Edit Template Details'),form=make('form','template-upload'),values=fields(form,meta),notice=make('p','','Changes return this template to Pending Review. Your like count is kept.'),save=button('Save Changes',()=>{},'template-primary');save.type='submit';form.append(notice,save);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await request({action:'edit',id:meta.id,...values()});d.close();cache.clear();setMode('mine');}catch(error){notice.textContent=error.message;}finally{save.disabled=false;}};d.append(form);}
 async function pickBoard(previous){if(!getUid()){status.textContent='Sign in before uploading a board.';return;}const d=dialog('Choose a Board to Upload'),notice=make('p','','Loading your boards…'),boards=make('div','boards-grid template-board-picker');d.append(notice,boards);try{const choices=listBoards?await listBoards():[{id:'current',name:'Current board',snapshot:capture()}];if(!d.isConnected)return;notice.textContent='Select a board. Your original board will stay unchanged.';for(const b of choices){const c=button('',async()=>{c.disabled=true;try{const snapshot=readBoard?await readBoard(b.id):b.snapshot;if(!d.isConnected)return;d.close();upload(snapshot,previous||{title:b.name});}catch(e){notice.textContent=e.message;c.disabled=false;}},'board-card template-board-choice');c.append(art(b.snapshot||{theme:b.theme,objects:b.inlineObjects||b.previewObjects||[]}),make('strong','board-card__title',b.name));boards.append(c);}if(!choices.length)notice.textContent='Create a board first, then return here to share it.';}catch(e){notice.textContent=e.message;}}
 function upload(snapshot,previous){let result;try{result=contract.sanitize(snapshot,{knownTypes:knownTypes(),presentationSources:true});}catch(e){status.textContent=e.message;return;}const d=dialog(previous?.id?'Resubmit Template':'Share a Board Template',{explicitClose:true}),form=make('form','template-upload'),values=fields(form,previous);form.append(art(result.snapshot),inspect(result.snapshot,request),inspectCosmetics(result.snapshot),make('p','template-hint','Class links, student/PBIS records and activity history are excluded. This upload is an independent snapshot.'));const confirm=make('input');confirm.type='checkbox';confirm.required=true;const label=make('label','template-confirm','I reviewed every tile and image. This template contains no personal information or inappropriate content, and I have permission to share it.');label.prepend(confirm);const notice=make('p','template-status'),submit=button('Submit for Approval',()=>{},'template-primary');submit.type='submit';const anonymous=make('input');anonymous.type='checkbox';anonymous.setAttribute('role','switch');anonymous.checked=previous?.anonymous===true;const anonymousLabel=make('label','template-anonymous','Submit Anonymously');anonymousLabel.prepend(anonymous);form.append(label,anonymousLabel,notice,submit);form.onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;submit.disabled=true;notice.textContent='Preparing your board and included presentations…';try{await request({action:'submit',id:previous?.id,...values(),snapshot:result.snapshot,confirmPrivacy:confirm.checked,anonymous:anonymous.checked});d.close();cache.clear();setMode('mine');}catch(error){notice.textContent=error.message;}finally{busy=false;submit.disabled=false;}};d.append(form);}
 function reset(){showGalleryLoading(false);refresh.disabled=more.disabled=false;status.classList.remove('template-loading');element.removeAttribute('aria-busy');generation++;tagGeneration++;stopRotation();cache.clear();likeCounts.clear();grid.replaceChildren();grid.className='template-grid';more.hidden=true;cursor=null;identity=null;document.querySelectorAll('.template-dialog').forEach(d=>d.close());}
 return {load,reset,element,open(){mode=admin?'pending':'discover';search.value='';return load();}};
}
