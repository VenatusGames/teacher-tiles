import {openTicketThread,ticketBadge,ticketStatuses} from './ticket-thread.js?v=20261211-inbox';
export const BUG_CATEGORIES=['Saving & syncing','Tiles & tools','Boards & templates','Themes, stickers & cursors','Account & subscription','Purchases & coins','Other support','Performance','Accessibility','Other'];
const node=(tag,text,cls)=>{
 const el=document.createElement(tag);
 el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
const dateFormat=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
const lastActivity=t=>t.updatedAt||t.createdAt||0;

export function setupBugReports(call,inbox){
 const form=document.getElementById('bug-report-form');
 if(!form)return;
 const category=form.elements.category,status=form.querySelector('[role="status"]');
 for(const name of BUG_CATEGORIES)category.add(new Option(name,name));
 const pane=document.getElementById('support-my-tickets'),newPane=document.getElementById('support-new-ticket');
 const tabs=[...document.querySelectorAll('[data-support-tab]')];
 const results=pane.querySelector('.desk-results'),notice=pane.querySelector('.desk-notice');
 const refresh=pane.querySelector('#desk-refresh'),more=pane.querySelector('#desk-more'),search=pane.querySelector('input');
 const unread=document.getElementById('support-unread'),counter=document.getElementById('ticket-length');
 let cache=null,epoch=0,loading=false,filter='all',error='';
 // Newly sent tickets and details opened from notifications may be outside the loaded pages.
 const recent=new Map();
 const filters=Object.entries({all:'All',...ticketStatuses}).map(([key,label])=>{
  const button=node('button',label);
  button.type='button';
  button.dataset.filter=key;
  button.append(node('span','0'));
  button.onclick=()=>{filter=key;render();};
  pane.querySelector('.desk-filters').append(button);
  return button;
 });

 function updateReport(report){
  recent.set(report.id,report);
  if(!pane.hidden)render();
 }

 function viewTicket(id){
  const token=epoch;
  openTicketThread({
   id,request:data=>call('mySupportTickets',data),
   onRead:report=>{
    if(token!==epoch)return;
    updateReport(report);
    void inbox?.acknowledge(report);
   }
  });
 }

 function ticketRow(report){
  const button=node('button','','desk-ticket');
  button.type='button';
  button.dataset.ticket=report.id;
  const copy=node('span','','desk-copy');
  const title=node('strong',report.title);
  if(report.unread)title.prepend(node('span','New','desk-new'));
  copy.append(title,node('span',report.preview||report.description||'Status updated','desk-preview'));
  const ref=report.id?'#'+report.id.slice(0,8).toUpperCase():'';
  copy.append(node('small',[ref,report.category].filter(Boolean).join(' · ')));
  const detail=node('span','','desk-detail');
  const time=node('time',dateFormat.format(lastActivity(report)));
  time.title='Last updated '+new Date(lastActivity(report)).toLocaleString();
  detail.append(ticketBadge(report.status),time);
  button.append(copy,detail);
  button.onclick=()=>viewTicket(report.id);
  return button;
 }

 function render(){
  // Show pending support replies even when the matching ticket is on a later page.
  const byId=new Map((cache?.items||[]).map(r=>[r.id,r]));
  for(const [id,report] of recent){
   if(!byId.has(id)||lastActivity(report)>=lastActivity(byId.get(id)))byId.set(id,report);
  }
  for(const update of inbox?.updates||[]){
   const row=byId.get(update.id);
   const latest=!row||update.at>=lastActivity(row);
   byId.set(update.id,{...row,id:update.id,title:update.title,unread:true,
    status:latest?update.status:row.status,updatedAt:latest?update.at:lastActivity(row),preview:update.message});
  }
  const query=search.value.trim().toLowerCase().replace(/^#/,'');
  const matches=[...byId.values()].filter(r=>[r.title,r.description,r.preview,r.category,r.id]
    .some(value=>value?.toLowerCase().includes(query)));
  const inGroup=(r,key)=>key==='all'||r.status===key;
  for(const button of filters){
   const key=button.dataset.filter;
   button.setAttribute('aria-pressed',String(filter===key));
   button.lastChild.textContent=matches.filter(r=>inGroup(r,key)).length;
  }
  const shown=matches.filter(r=>inGroup(r,filter)).sort((a,b)=>lastActivity(b)-lastActivity(a));
  const focused=document.activeElement?.dataset.ticket;
  results.replaceChildren(...shown.map(ticketRow));
  if(focused)Array.from(results.children).find(el=>el.dataset.ticket===focused)?.focus({preventScroll:true});
  notice.textContent=error||(loading?'Loading tickets…':cache?.cursor?'Showing loaded tickets. Load more to include them in search and filters.':'');
  notice.dataset.error=String(!!error);
  if(!shown.length&&!loading&&!error){
   const empty=node('div','','desk-empty');
   if(byId.size){
    const clear=node('button','Clear Filters');
    clear.onclick=()=>{search.value='';filter='all';render();search.focus();};
    empty.append(node('strong','No Matching Tickets'),clear);
   }else{
    const start=node('button','Create a Ticket');
    start.onclick=()=>{tabs[0].click();category.focus();};
    empty.append(node('strong','No Tickets Yet'),node('span','Your requests and support replies will appear here.'),start);
   }
   results.append(empty);
  }
  more.hidden=!cache?.cursor;
  more.disabled=refresh.disabled=loading;
  pane.setAttribute('aria-busy',String(loading));
 }

 function syncInbox(){
  unread.hidden=!inbox?.count;
  unread.textContent=inbox?.count||'';
  tabs[1].setAttribute('aria-label',inbox?.count?'My Tickets, '+inbox.count+' unread':'My Tickets');
  if(!pane.hidden)render();
 }

 async function load(force=false,append=false){
  if(loading)return;
  if(!force&&!append&&cache&&Date.now()-cache.at<300000){render();return;}
  const token=epoch;
  const known=new Map(recent);
  loading=true;
  error='';
  render();
  try{
   const page=await call('mySupportTickets',{cursor:append?cache?.cursor:null});
   if(token!==epoch)return;
   cache={items:append?cache.items.concat(page.items):page.items,cursor:page.cursor,at:Date.now()};
   // Retire cached details on a full refresh, preserving changes made during this request.
   if(!append&&!cache.cursor){
    for(const [id,report] of known){
     if(recent.get(id)===report)recent.delete(id);
    }
   }
  }catch(e){
   if(token===epoch)error=e.message||'Could not load tickets. Try refreshing.';
  }finally{
   if(token===epoch){loading=false;render();}
  }
 }
 refresh.onclick=()=>{
  void inbox?.refresh();
  void load(true);
 };
 more.onclick=()=>load(false,true);
 search.oninput=render;
 for(const tab of tabs)tab.onclick=()=>{
  const own=tab.dataset.supportTab==='tickets';
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
  pane.hidden=!own;
  newPane.hidden=own;
  if(own)void load();
 };
 function count(){
  const length=form.elements.description.value.trim().length;
  counter.textContent=length<15?(15-length)+' characters to go':length+' / 5,000';
  if(!length)counter.textContent='15 characters minimum';
 }
 let requestId=null,busy=false;
 form.addEventListener('input',()=>{
  if(busy)return;
  requestId=null;
  status.replaceChildren();
  count();
 });
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy||!form.reportValidity())return;
  const token=epoch,values=new FormData(form);
  const title=values.get('title').trim(),description=values.get('description').trim();
  if(title.length<3||description.length<15){
   status.textContent='Enter at least 3 characters for the title and 15 for the description.';
   return;
  }
  busy=true;
  for(const input of form.elements)input.disabled=true;
  status.textContent='Sending ticket…';
  requestId ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  try{
   const ticket={category:values.get('category'),title,description};
   const result=await call('submitBugReport',{requestId,...ticket,browser:navigator.userAgent.slice(0,180)});
   if(token!==epoch)return;
   form.reset();
   count();
   requestId=null;
   filter='all';
   search.value='';
   status.textContent='Ticket sent. Track it in My Tickets.';
   if(result.id){
    updateReport({...ticket,id:result.id,createdAt:Date.now(),status:'new'});
    const view=node('button','View #'+result.id.slice(0,8).toUpperCase());
    view.type='button';
    view.onclick=()=>viewTicket(result.id);
    status.append(view);
   }
  }catch(error){
   if(token===epoch)status.textContent=error.message||'Could not send your ticket. Please try again.';
  }finally{
   if(token===epoch){
    busy=false;
    for(const input of form.elements)input.disabled=false;
   }
  }
 });
 return {syncInbox,updateReport,reset(){
  document.querySelectorAll('.ticket-thread').forEach(d=>d.close());
  epoch++;
  cache=null;
  recent.clear();
  requestId=null;
  loading=busy=false;
  filter='all';
  error=search.value=notice.textContent=status.textContent='';
  form.reset();
  count();
  for(const input of form.elements)input.disabled=false;
  results.replaceChildren();
  unread.hidden=true;
  tabs[0].click();
 }};
}
