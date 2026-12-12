import {openTicketThread,ticketStatuses} from './ticket-thread.js?v=20261211-inbox';
export function createTicketNotifications(call,getUid,onChange,onReport=()=>{}){
 let entries=[],loadedAt=0,epoch=0,pending=null;
 async function refresh(force=false){if(!getUid())return;if(pending)return pending;if(!force&&Date.now()-loadedAt<60000)return;const token=epoch;pending=(async()=>{try{const data=await call('mySupportTickets',{action:'notifications'});if(token!==epoch)return;entries=data.items||[];loadedAt=Date.now();onChange();}catch{}finally{if(token===epoch)pending=null;}})();return pending;}
 async function acknowledge(report){
  const token=epoch;
  if(pending)await pending;
  if(token!==epoch||!entries.some(n=>n.id===report.id&&n.revision<=report.revision))return;
  try{
   await call('mySupportTickets',{action:'acknowledge',id:report.id,revision:report.revision});
   if(token!==epoch)return;
   entries=entries.filter(n=>n.id!==report.id||n.revision>report.revision);
   onChange();
  }catch{/* Leave the notification available for another attempt. */}
 }
 function render(container){for(const item of entries){const card=document.createElement('article');card.className='profile-notification-card';const copy=document.createElement('div');copy.className='profile-notification-card__copy';const title=document.createElement('strong');title.textContent='Support: '+item.title;const text=document.createElement('small');text.textContent=(item.message||'Ticket status updated')+' · '+(ticketStatuses[item.status]||item.status);const open=document.createElement('button');open.type='button';open.className='reminder-dismiss';open.textContent='View ticket';open.onclick=()=>openTicketThread({id:item.id,request:async data=>{try{return await call('mySupportTickets',data);}catch(e){void refresh(true);throw e;}},onRead:report=>{onReport(report);void acknowledge(report);}});copy.append(title,text,open);card.append(copy);container.append(card);}}
 return {refresh,render,acknowledge,get updates(){return entries.slice()},get count(){return entries.length},reset(){epoch++;entries=[];pending=null;loadedAt=0;onChange();}};
}
