const dateLabel = value => value ? new Date(value).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}) : 'Not available';

export function subscriptionDuration(start,end){
  if(!start)return 'Not available';
  const from=new Date(start),to=end?new Date(end):new Date();
  if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime()))return 'Not available';
  let months=(to.getUTCFullYear()-from.getUTCFullYear())*12+to.getUTCMonth()-from.getUTCMonth();
  const anniversary=new Date(from);
  anniversary.setUTCDate(1);anniversary.setUTCMonth(from.getUTCMonth()+months);
  anniversary.setUTCDate(Math.min(from.getUTCDate(),new Date(Date.UTC(anniversary.getUTCFullYear(),anniversary.getUTCMonth()+1,0)).getUTCDate()));
  if(to<anniversary)months--;
  return months<1?'Less than 1 month':`${months} ${months===1?'month':'months'}`;
}
function planPrice(s){
  if(s.amount===null||!s.currency)return 'Not available';
  const formatter=new Intl.NumberFormat(undefined,{style:'currency',currency:s.currency});
  const amount=formatter.format(s.amount/(10**formatter.resolvedOptions().maximumFractionDigits));
  const interval=s.intervalCount===1?s.interval:`${s.intervalCount} ${s.interval}s`;
  return s.interval?`${amount} / ${interval}`:amount;
}
export function setupSubscriptionManagement(call,getUserId,getSubscriptionAccess=()=>false){
  const trigger=document.getElementById('profile-manage-subscription');
  if(!trigger)return;
  const dialog=document.createElement('dialog');dialog.className='subscription-dialog';
  dialog.setAttribute('aria-labelledby','subscription-panel-title');
  dialog.innerHTML=`
    <header class="subscription-dialog__header">
      <h2 id="subscription-panel-title">Manage Plan</h2>
      <button type="button" data-close aria-label="Close plan details">×</button>
    </header>
    <div class="subscription-dialog__body">
      <section class="subscription-current">
        <span>Current Plan</span>
        <div class="profile-plan-state"><strong></strong></div>
      </section>
      <button type="button" class="subscription-upgrade" hidden>
        <span><strong>Switch to Premium</strong>
          <span>$2.99 monthly or $25.99 annually</span>
          <span>June and July are free on both plans.</span>
        </span>
        <b>View Plans in Shop <span aria-hidden="true">→</span></b>
      </button>
      <p class="subscription-feedback" role="status" aria-live="polite"></p><div class="subscription-details"></div><section class="subscription-confirm" hidden aria-labelledby="subscription-confirm-title"><h3 id="subscription-confirm-title">Cancel Subscription?</h3><p></p><div><button type="button" data-keep>Keep Subscription</button><button type="button" data-confirm class="subscription-danger">Confirm Cancellation</button></div></section></div><footer><span>Billing details are securely provided by Stripe.</span><button type="button" data-refresh>Refresh</button></footer>`;
  const current=dialog.querySelector('.subscription-current');
  const upgrade=dialog.querySelector('.subscription-upgrade');
  const crown=trigger.querySelector('.profile-plan-state svg');
  if(crown)current.querySelector('.profile-plan-state').prepend(crown.cloneNode(true));
  function showPlan(premium,canUpgrade=false){
    current.classList.toggle('is-premium',premium);
    current.querySelector('strong').textContent=premium?'Premium':'Basic';
    upgrade.hidden=!canUpgrade;
  }
  document.body.append(dialog);
  const feedback=dialog.querySelector('.subscription-feedback'),details=dialog.querySelector('.subscription-details'),confirm=dialog.querySelector('.subscription-confirm'),refresh=dialog.querySelector('[data-refresh]');
  let generation=0,owner='',selected=null,busy=false,resultData=null;
  const valid=token=>dialog.open&&token===generation&&owner===getUserId();
  const say=(text,error=false)=>{feedback.textContent=text;feedback.classList.toggle('is-error',error);feedback.hidden=!text;};
  const resetConfirmation=()=>{selected=null;confirm.hidden=true;};
  const setBusy=value=>{busy=value;dialog.setAttribute('aria-busy',String(value));dialog.querySelectorAll('[data-cancel-subscription],[data-confirm],[data-keep],[data-refresh]').forEach(button=>button.disabled=value);};
  const node=(tag,className,text)=>{const element=document.createElement(tag);if(className)element.className=className;if(text!==undefined)element.textContent=text;return element;};
  const gifted=()=>{const state=window.TeacherTilesAccount?.state;return state?.subscriptionOverride===true&&!(state.districtPremium&&state.subscriptionActive);};
  upgrade.addEventListener('click',()=>{
    if(busy||!valid(generation)||upgrade.hidden)return;
    dialog.close();
    trigger.closest('#profile-modal')?.querySelector('[data-profile-close]')?.click();
    window.TeacherTilesShop.openMembership();
  });
  function renderGift(){
    showPlan(true);
    resultData=null;details.replaceChildren();resetConfirmation();say('');setBusy(false);
    dialog.querySelector('footer').hidden=true;
    const card=node('section','subscription-empty subscription-gift');
    const district=window.TeacherTilesAccount?.state?.districtPremium;
    card.append(node('h3','',district?'Your District provides your Premium subscription.':'You have been gifted a subscription by TeacherTiles! Lucky you!'));
    if(district)card.append(node('p','','Your access is provided through a District Premium seat. Contact your district administrator for help.'));details.append(card);
  }
  function render(result){
    if(gifted()){renderGift();return}
    dialog.querySelector('footer').hidden=false;
    resultData=result;details.replaceChildren();resetConfirmation();
    const dev=window.TeacherTilesAdminAccess?.developer===true&&window.TeacherTilesSandbox?.subscriptionEnabled===true;
    const subscriptions=result.subscriptions||[];
    const access=dev||result.accessWithoutBilling||getSubscriptionAccess()||window.TeacherTilesAccount?.state?.districtPremium||
      subscriptions.some(s=>['trialing','active'].includes(s.status));
    const canUpgrade=!access&&subscriptions.every(s=>['canceled','incomplete_expired'].includes(s.status));
    showPlan(Boolean(access),canUpgrade);
    if(!subscriptions.length){
      if(canUpgrade){dialog.querySelector('footer').hidden=true;return;}
      const empty=node('section','subscription-empty');
      empty.append(node('h3','',dev?'Developer Subscription Access':'Membership Access'),
        node('p','','There is no recurring Stripe subscription to cancel on this account.'));
      details.append(empty);return;
    }
    for(const s of result.subscriptions){
      const ended=['canceled','incomplete_expired'].includes(s.status);
      const card=node('section','subscription-membership'),head=node('div','subscription-membership__head');
      const labels={active:'Active',trialing:'Free Trial',past_due:'Payment Overdue',unpaid:'Unpaid',paused:'Paused',canceled:'Ended',incomplete:'Payment Incomplete',incomplete_expired:'Expired'};
      const badge=node('span','subscription-status',s.cancellationScheduled&&!ended?'Cancellation Scheduled':labels[s.status]||'Subscription');badge.dataset.status=ended?'ended':s.cancellationScheduled?'ending':s.status;
      head.append(node('h3','','TeacherTiles Subscriber'),badge);card.append(head);
      if(s.status==='trialing'){
        const notice=node('aside','subscription-trial-notice'+(s.cancellationScheduled?' is-ending':''));
        notice.setAttribute('role','note');
        if(s.cancellationScheduled){
          notice.append(node('strong','','Your Trial Will Not Renew'),node('p','',`Your trial ends on ${dateLabel(s.endsAt||s.nextBillingAt)}. Cancellation is already scheduled, so this trial will not automatically start charging you.`));
        }else{
          notice.append(node('strong','','Your Trial Will Become a Paid Subscription'),node('p','',`If you do not cancel before your trial ends on ${dateLabel(s.nextBillingAt)}, your subscription will automatically renew and you will be charged the plan price shown below, plus any applicable taxes. Cancel before the end date to avoid being charged.`));
        }
        card.append(notice);
      }
      const metrics=node('div','subscription-metrics');
      for(const [label,value] of [['Time Subscribed',subscriptionDuration(s.startedAt,s.endedAt)],['Plan Price',planPrice(s)]]){const metric=node('div','subscription-metric');metric.append(node('span','',label),node('strong','',value));metrics.append(metric)}card.append(metrics);
      const dates=node('dl','subscription-dates');
      for(const [label,value] of [['Member Since',s.startedAt],[ended?'Membership Ended':s.cancellationScheduled?'Access Ends':s.status==='trialing'?'Trial Ends':'Current Period Ends',ended?s.endedAt:s.cancellationScheduled?s.endsAt:s.nextBillingAt]]){dates.append(node('dt','',label),node('dd','',dateLabel(value)))}card.append(dates);
      card.append(node('p','subscription-fine-print','Duration covers this membership, including any trial time. Plan price is before applicable discounts or taxes.'));
      if(s.cancellationScheduled&&!ended&&s.status!=='trialing')card.append(node('p','subscription-notice',`Cancellation is scheduled for ${dateLabel(s.endsAt)}. Your current access continues until then.`));
      if(s.scheduleManaged&&!s.cancellationScheduled&&!ended)card.append(node('p','subscription-notice','This plan has a custom billing schedule. Contact Support to manage cancellation.'));
      if(s.canCancel){const cancel=node('button','subscription-cancel','Cancel Subscription');cancel.type='button';cancel.dataset.cancelSubscription=s.id;cancel.addEventListener('click',()=>{if(busy)return;selected=s;confirm.hidden=false;confirm.querySelector('p').textContent=`Your subscription will stop renewing at the end of this billing cycle, on ${dateLabel(s.currentPeriodEnd?s.currentPeriodEnd*1000:s.nextBillingAt)}. This does not end your current access immediately.`;confirm.querySelector('[data-keep]').focus({preventScroll:true});confirm.scrollIntoView({block:'nearest',behavior:'smooth'});});card.append(cancel)}
      details.append(card);
    }
  }
  async function load(){
    const token=++generation;resetConfirmation();details.replaceChildren();
    if(gifted()){renderGift();return}
    showPlan(trigger.classList.contains('is-premium')||getSubscriptionAccess());
    dialog.querySelector('footer').hidden=false;setBusy(true);say('Loading subscription details…');
    try{const result=await call('getSubscriptionDetails');if(valid(token)){render(result);say('')}}
    catch(error){if(valid(token))say(error.message||'Unable to load subscription details. Please try again.',true)}
    finally{if(valid(token))setBusy(false)}
  }
  trigger.addEventListener('click',()=>{if(!getUserId()||dialog.open)return;owner=getUserId();dialog.showModal();load()});
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}});
  dialog.addEventListener('close',()=>{generation++;owner='';resultData=null;resetConfirmation();details.replaceChildren();say('');setBusy(false)});
  window.addEventListener('teachertiles:authchange',()=>{if(dialog.open&&getUserId()!==owner)dialog.close()});
  refresh.addEventListener('click',load);
  window.addEventListener('teachertiles:accountchange',()=>{if(dialog.open){if(owner!==getUserId())dialog.close();else load()}});
  dialog.querySelector('[data-keep]').addEventListener('click',()=>{const id=selected?.id;resetConfirmation();[...details.querySelectorAll('[data-cancel-subscription]')].find(b=>b.dataset.cancelSubscription===id)?.focus()});
  dialog.querySelector('[data-confirm]').addEventListener('click',async()=>{
    if(busy||!selected||owner!==getUserId())return;
    const token=++generation,subscription=selected;setBusy(true);say('Scheduling cancellation…');
    try{const updated=await call('scheduleSubscriptionCancellation',{subscriptionId:subscription.id,currentPeriodEnd:subscription.currentPeriodEnd,confirm:true});if(valid(token)){render({...resultData,subscriptions:resultData.subscriptions.map(s=>s.id===updated.id?updated:s)});setBusy(false);say(`Cancellation scheduled. Your current access continues until ${dateLabel(updated.endsAt)}.`)}}
    catch(error){if(valid(token)){say(error.message||'Cancellation could not be confirmed. Refresh the details before trying again.',true);setBusy(false)}}
  });
  return {dialog};
}
