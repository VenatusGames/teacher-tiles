import {el} from '../community/shared.js?v=20261021-banner-library';
import {entrancePanel} from './entrance.js?v=20261211-audience';
export function createAnnouncementsPanel(call){
 const element=el('section','community-manager announcements-manager');element.hidden=true;
 element.innerHTML='<header class="tm-heading"><div><p class="eyebrow">COMMUNITY</p><h1>Announcements</h1></div><div class="community-admin-actions"><button type="button" class="quiet" data-refresh>Refresh</button><button type="button" class="primary" data-create>New Announcement</button></div></header><p class="announcements-intro">Send a message to every user’s profile notifications. Users keep an unread dot until they view it.</p><p class="community-admin-status" role="status"></p><div class="community-admin-grid"></div><button type="button" class="quiet announcements-more" hidden>Load More</button><dialog class="pm-editor community-editor announcement-editor"><header><h2></h2><button type="button" class="quiet" data-close aria-label="Close announcement editor">×</button></header><form><div class="pm-fields"><label>Title<input name="title" maxlength="100" required></label><label>Message<textarea name="message" rows="7" maxlength="3000" required></textarea></label><label>Expires After<select name="durationHours" aria-label="Expires After"><option value="24">24 hours</option><option value="48">48 hours</option><option value="168">One week</option></select></label><small data-hint></small></div><p role="status" data-message></p><footer><button type="submit" class="primary">Send Announcement</button></footer></form></dialog>';
 const grid=element.querySelector('.community-admin-grid'),status=element.querySelector('.community-admin-status'),more=element.querySelector('.announcements-more'),dialog=element.querySelector('dialog'),form=dialog.querySelector('form'),feedback=dialog.querySelector('[data-message]'),submit=form.querySelector('[type=submit]');let items=[],cursor=null,busy=false,epoch=0,offset=0,draft=null,retry=null;const deleteRequests=new Map();
 const request=async input=>{const result=await call('developerAnnouncements',input);return result?.data??result};
 const popups = entrancePanel(request);
 const nav = el('nav','announcement-tabs');
 const heading = element.querySelector('.tm-heading');
 const actions = heading.querySelector('.community-admin-actions');
 const normal = el('div','announcement-feed');
 const posts = el('button','quiet','Announcements');
 const entrance = el('button','quiet','Entrance Pop-Ups');
 nav.append(posts,entrance);
 normal.append(...[...element.children].filter(child => child !== heading));
 element.append(nav,normal,popups.element);
 function select(showPopups) {
   posts.setAttribute('aria-pressed',String(!showPopups));
   entrance.setAttribute('aria-pressed',String(showPopups));
   actions.hidden = normal.hidden = showPopups;
   popups.element.hidden = !showPopups;
 }
 select(false);
 posts.onclick = () => select(false);
 entrance.onclick = () => {select(true);void popups.load();};
 function render(){grid.replaceChildren();for(const item of items){const card=el('article','community-card announcement-admin-card'),body=el('div','community-card-body'),active=item.expiresAt>Date.now()+offset;body.append(el('span','community-admin-state',active?'Active':'Expired'),el('h3','',item.title),el('p','announcement-admin-message',item.message),el('small','',`Sent ${new Date(item.createdAt).toLocaleString()}`),el('small','',`Expires ${new Date(item.expiresAt).toLocaleString()}`));const actions=el('div','community-admin-actions'),edit=el('button','quiet','Edit');edit.type='button';edit.onclick=()=>open(item);edit.disabled=busy;const remove=el('button','quiet community-delete','Delete Announcement');remove.type='button';remove.disabled=busy;remove.onclick=()=>removeAnnouncement(item);actions.append(edit,remove);body.append(actions);card.append(body);grid.append(card)}if(!items.length)grid.append(el('p','community-empty','No announcements sent yet.'));more.hidden=!cursor;status.textContent=`${items.length} sent ${items.length===1?'announcement':'announcements'}`}
 async function load(append=false){if(busy)return;const token=epoch;busy=true;more.disabled=true;status.textContent='Loading announcements…';try{const result=await request({action:'list',...(append?{cursor}:{})});if(token!==epoch)return;offset=result.serverTime-Date.now();items=append?[...new Map([...items,...result.items].map(i=>[i.id,i])).values()]:result.items;cursor=result.nextCursor;render()}catch(e){if(token===epoch)status.textContent=e.message||'Unable to load announcements.'}finally{if(token===epoch){busy=false;more.disabled=false;grid.querySelectorAll('button').forEach(b=>b.disabled=false)}}}
 async function removeAnnouncement(item){
  if(busy||!confirm(`Delete “${item.title}”? This removes it from history and users’ notifications. This cannot be undone.`))return;
  const token=epoch,key=item.id+':'+item.revision;busy=true;grid.querySelectorAll('button').forEach(b=>b.disabled=true);more.disabled=true;status.textContent='Deleting announcement…';
  if(!deleteRequests.has(key))deleteRequests.set(key,crypto.randomUUID());
  try{await request({action:'delete',id:item.id,expectedRevision:item.revision,requestId:deleteRequests.get(key)});if(token!==epoch)return;
   items=items.filter(i=>i.id!==item.id);const reload=cursor===item.id&&items.length===0;if(cursor===item.id)cursor=items.at(-1)?.id||null;deleteRequests.delete(key);render();status.textContent='Announcement deleted.';
   if(reload){try{const page=await request({action:'list'});if(token!==epoch)return;items=page.items;cursor=page.nextCursor;offset=page.serverTime-Date.now();render();status.textContent='Announcement deleted.'}catch(e){if(token===epoch)status.textContent='Announcement deleted. Refresh to load remaining history.'}}
  }catch(e){if(token===epoch)status.textContent=e.message||'Unable to delete this announcement. Please retry.'}
  finally{if(token===epoch){busy=false;more.disabled=false;grid.querySelectorAll('button').forEach(b=>b.disabled=false)}}
 }
 function open(item){if(busy)return;draft=item||{id:'announcement-'+crypto.randomUUID(),revision:0,durationHours:24};retry=null;form.elements.title.value=draft.title||'';form.elements.message.value=draft.message||'';form.elements.durationHours.value=draft.durationHours;dialog.querySelector('h2').textContent=item?'Edit Announcement':'New Announcement';submit.textContent=item?'Save Changes':'Send Announcement';submit.disabled=false;feedback.textContent='';dialog.querySelector('[data-hint]').textContent=item?'Expiration is measured from the original send time. Editing an active announcement makes it unread again. Expired messages stay in this history.':'Appears in all users’ profile notifications immediately after sending.';dialog.showModal()}
 form.onsubmit=async event=>{event.preventDefault();if(busy)return;const token=epoch;busy=true;submit.disabled=true;feedback.textContent='Saving…';const input={action:'save',id:draft.id,expectedRevision:draft.revision,title:form.elements.title.value,message:form.elements.message.value,durationHours:Number(form.elements.durationHours.value)};const fingerprint=JSON.stringify(input);if(!retry||retry.fingerprint!==fingerprint)retry={fingerprint,requestId:crypto.randomUUID()};try{const result=await request({...input,requestId:retry.requestId});if(token!==epoch)return;offset=result.serverTime-Date.now();items=[result.item,...items.filter(i=>i.id!==result.item.id)].sort((a,b)=>b.createdAt-a.createdAt);dialog.close();render();status.textContent=draft.revision?'Announcement updated.':'Announcement sent.'}catch(e){if(token===epoch)feedback.textContent=e.message||'Unable to save. Please retry.'}finally{if(token===epoch){busy=false;submit.disabled=false;grid.querySelectorAll('button').forEach(b=>b.disabled=false)}}};
 element.querySelector('[data-create]').onclick=()=>open();element.querySelector('[data-refresh]').onclick=()=>load();more.onclick=()=>load(true);dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 return {element,load:()=>popups.element.hidden?load():popups.load(),reset(){popups.reset();select(false);epoch++;busy=false;items=[];cursor=null;retry=null;deleteRequests.clear();dialog.close();element.hidden=true;grid.replaceChildren();status.textContent=''}};
}
