import {createUserCard} from './user-card.js';
import {createUserSort} from './user-sort.js?v=20261028-sort-position';
import {createBulkPatches} from './bulk-patches.js?v=20261106-patch-names';
import {createUsersClient} from './users-cache.js?v=20261106-patch-names';
import {createUserDetails} from './user-details.js?v=20261106-patch-names';
export function createUsersPanel(rawCall,getUid=()=>'') {
  const client=createUsersClient(rawCall,getUid),call=client.request;
  const element=document.getElementById('portal-users'),list=document.getElementById('users-list');
  const status=document.getElementById('users-status'),more=document.getElementById('users-more'),refresh=document.getElementById('users-refresh');
  const search=document.getElementById('users-search'),sort=document.getElementById('users-sort');
  const sortMenu=createUserSort(sort);
  const online=document.getElementById('users-online-filter'),subscribers=document.getElementById('users-subscriber-filter'),selected=new Set();
  const selectionToggle=document.getElementById('users-selection-toggle');
  function setSelectionMode(enabled){element.classList.toggle('is-selecting-users',enabled);selectionToggle.setAttribute('aria-pressed',String(enabled));selectionToggle.textContent=enabled?'Cancel Selection':'Select Users';if(!enabled){selected.clear();list.querySelectorAll('.user-select').forEach(input=>input.checked=false);}bulk.update();}
  selectionToggle.onclick=()=>setSelectionMode(!element.classList.contains('is-selecting-users'));
  const bulk=createBulkPatches(document.getElementById('bulk-patch-tool'),call,selected,()=>{client.invalidate();if(!element.hidden){clear();void load();}},()=>setSelectionMode(true));
  const previous=document.getElementById('users-prev'), range=document.getElementById('users-range');
  const clearFilters=document.getElementById('users-clear');
  const pageSize=25;
  let records=[], page=0, query='', token=null, loaded=false, busy=false, generation=0;
  const details=createUserDetails(call,()=>restart(),(uid,key,value)=>{
    const user=records.find(entry=>entry.uid===uid);
    if(user){
      user[key]=value;
      const card=Array.from(list.children).find(item=>item.dataset.uid===uid);
      if(card)card.replaceWith(row(user));
    }
  });
  function updateControls(){
    previous.disabled=busy||page===0;
    more.disabled=busy||(loaded&&!token&&(page+1)*pageSize>=records.length);
    refresh.disabled=busy;
    clearFilters.hidden=!(query||online.checked||subscribers.checked);
  }
  function clear(){
    details.close();generation++;loaded=false;busy=false;token=null;page=0;records=[];
    list.replaceChildren();status.textContent='';range.textContent='';
    bulk.setCatalog({});updateControls();
  }
  function restart(){
    setSelectionMode(false);clear();void load();
  }
  function row(user){
    const item=createUserCard(user);
    item.dataset.uid=user.uid;
    const name=item.querySelector('strong'), open=document.createElement('button');
    open.type='button';open.className='directory-name';open.append(...name.childNodes);
    open.onclick=()=>details.open(user.uid);name.append(open);
    const select=document.createElement('input');
    select.type='checkbox';select.className='user-select';select.checked=selected.has(user.uid);
    select.disabled=!!user.disabled;select.setAttribute('aria-label','Select '+(user.email||user.uid));
    select.onchange=()=>{if(select.checked)selected.add(user.uid);else selected.delete(user.uid);bulk.update();};
    item.prepend(select);
    item.append(item.querySelector('.user-presence'));
    item.addEventListener('click',event=>{if(!event.target.closest('button,input'))open.click();});
    return item;
  }
  function render(){
    const start=page*pageSize, users=records.slice(start,start+pageSize);
    list.replaceChildren(...users.map(row));list.scrollTop=0;
    range.textContent=users.length?(start+1)+'–'+(start+users.length)+' of '+records.length+(token?'+':''):'0 users';
    status.textContent=users.length?'':'No matching users.';
    bulk.update();updateControls();
  }
  async function showPage(target){
    if(busy)return;
    const attempt=generation;
    busy=true;updateControls();
    try{
      while((!loaded||token)&&records.length<(target+1)*pageSize){
        status.textContent='Loading users…';
        const response=await call('listDeveloperUsers',{query,sort:sort.value,onlineOnly:online.checked,subscribersOnly:subscribers.checked,...(token?{pageToken:token}:{})});
        if(attempt!==generation)return;
        bulk.setCatalog(response.data.patchCatalog);
        records.push(...response.data.users.filter(user=>!online.checked||(user.lastSeen&&Date.now()-user.lastSeen<=900000)));
        token=response.data.nextPageToken;loaded=true;
      }
      page=Math.min(target,Math.max(0,Math.ceil(records.length/pageSize)-1));render();
    }catch(error){if(attempt===generation)status.textContent='Could not load users. '+(error.message||'Please try again.');}
    finally{if(attempt===generation){busy=false;updateControls();}}
  }
  function load(){if(!loaded)return showPage(0);}
  function submitSearch(){query=search.value.trim().toLowerCase();restart();}
  document.getElementById('users-search-submit').onclick=submitSearch;
  search.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();submitSearch();}};
  search.addEventListener('search',()=>{if(!search.value)submitSearch();});
  sort.onchange=online.onchange=subscribers.onchange=restart;
  clearFilters.onclick=()=>{online.checked=subscribers.checked=false;search.value=query='';restart();};
  refresh.onclick=()=>{client.invalidate();restart();};
  previous.onclick=()=>showPage(page-1);more.onclick=()=>showPage(loaded?page+1:0);
  return {element,load,clear,reset(){setSelectionMode(false);bulk.reset();online.checked=subscribers.checked=false;query=search.value='';sort.value='default';sortMenu.reset();client.clearSession();clear();}};
}
