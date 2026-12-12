const eastern=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
function currentWeek(){
  const day=new Date(eastern.format(Date.now())+'T12:00:00Z');
  day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
  return day.toISOString().slice(0,10);
}

export function setupImpactSurvey(submit,isDeveloper=()=>false){
  const buttons=[...document.querySelectorAll('.impact-invite')];
  if(!buttons.length)return ()=>{};
  const dialog=document.createElement('dialog');
  dialog.className='impact-question';
  dialog.setAttribute('aria-labelledby','impact-prompt');
  dialog.innerHTML=`<button type="button" aria-label="Close survey" class="impact-close">×</button>
    <small>Weekly Survey</small><h2 id="impact-prompt">How much planning time did TeacherTiles save you this week?</h2>
    <form><div class="impact-choices"></div>
    <label>Minutes saved <input required name="minutes" type="number" min="0" max="600" step="1" inputmode="numeric" placeholder="0–600"></label>
    <fieldset><legend>On how many days this week did students answer, practice or create with TeacherTiles?</legend>
      <div class="impact-options">${[0,1,2,3,4,5,6,7].map(n=>`<label><input type="radio" name="activeDays" value="${n}"><span>${n}</span></label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>Compared with similar lessons without TeacherTiles, how engaged were students this week?</legend>
      <div class="impact-options impact-comparison">
        <label><input type="radio" name="engagement" value="less"><span>Less engaged</span></label>
        <label><input type="radio" name="engagement" value="same"><span>About the same</span></label>
        <label><input type="radio" name="engagement" value="more"><span>More engaged</span></label>
        <label><input type="radio" name="engagement" value="unsure"><span>Can’t compare</span></label>
      </div>
    </fieldset>
    <p>The last two questions are optional. All answers earn the same 25 coins, including zero. Resets Monday (Eastern time).</p>
    <button type="submit">Submit &amp; Earn 25 Coins</button></form><div role="status"></div>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'), status=dialog.querySelector('[role=status]');
  const input=form.elements.minutes, send=form.querySelector('[type=submit]');
  let account={}, week, busy=false, testing=false, resetTimer;
  const note=form.querySelector('p'), regularNote=note.textContent, regularLabel=send.textContent;
  // Test repeats are local. Only the first submission goes through the weekly reward and Impact pipeline.
  const cooldowns=new Map();
  const testKey=()=> 'tt:survey-test:'+account.userId+':'+currentWeek();
  function testDelay(){
    const key=testKey();
    let until=cooldowns.get(key)||0;
    try{until=Math.max(until,Number(localStorage.getItem(key))||0);}catch{}
    return Math.max(0,Math.min(60000,until-Date.now()));
  }
  function startCooldown(){
    const key=testKey(), until=Date.now()+60000;
    cooldowns.set(key,until);
    try{localStorage.setItem(key,String(until));}catch{}
  }
  window.addEventListener('storage',event=>{if(event.key===testKey())render();});
  for(const n of [0,15,30,60,120]){
    const choice=document.createElement('button');
    choice.type='button';
    choice.textContent=n===0?'None':n<60?n+' min':n/60+' hr';
    choice.onclick=()=>{input.value=n;input.dispatchEvent(new Event('input'));};
    input.addEventListener('input',()=>choice.setAttribute('aria-pressed',String(input.value===String(n))));
    form.querySelector('.impact-choices').append(choice);
  }
  function render(){
    clearTimeout(resetTimer);
    const submitted=account.impactSurveyWeek===currentWeek();
    const developer=submitted && isDeveloper(account.userId);
    const delay=developer ? testDelay() : 0;
    if(delay)resetTimer=setTimeout(render,delay);
    const done=submitted && (!developer || delay>0);
    for(const button of buttons){
      button.hidden=!account.signedIn || !account.ready;
      button.disabled=done || busy || account.loading;
      button.querySelector('b img').hidden=submitted;
      button.querySelector('b').lastChild.textContent=developer ? (delay?'Completed · Resets in 1 min':'Test Survey') : done?'Completed · See You Monday':'Earn 25 Coins';
    }
  }
  for(const button of buttons)button.onclick=()=>{
    if(button.disabled)return;
    week=currentWeek();
    testing=isDeveloper(account.userId) && account.impactSurveyWeek===week;
    note.textContent=testing?'Developer test. No additional coins or Impact data. Resets in one minute.':regularNote;
    send.textContent=testing?'Submit Test':regularLabel;
    form.reset();input.dispatchEvent(new Event('input'));
    form.hidden=false;status.textContent='';
    dialog.showModal();
  };
  dialog.querySelector('.impact-close').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  window.addEventListener('teachertiles:accountchange',({detail})=>{
    if(account.userId!==detail.userId)dialog.close();
    account=detail;render();
  });
  document.addEventListener('visibilitychange',render);
  window.addEventListener('focus',render);
  // A single local timer covers tabs left open across the weekly reset.
  let visibleWeek=currentWeek();
  setInterval(()=>{
    if(visibleWeek!==currentWeek()){visibleWeek=currentWeek();render();}
  },60000);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(busy)return;
    busy=true;send.disabled=true;render();
    try{
      if(testing){
        if(week!==currentWeek() || !isDeveloper(account.userId) || testDelay())return dialog.close();
        startCooldown();
        form.hidden=true;
        status.textContent='Test complete! You can try again in one minute.';
        return;
      }
      const answers = {};
      if (form.elements.activeDays.value) answers.activeDays = Number(form.elements.activeDays.value);
      if (form.elements.engagement.value) answers.engagement = form.elements.engagement.value;
      const response=await submit(week,input.valueAsNumber,answers);
      if(!response)return;
      if(isDeveloper(account.userId))startCooldown();
      form.hidden=true;
      status.textContent=response.earned?'Thank you! 25 coins added to your account.':'Already completed this week. See you Monday!';
    }catch{
      status.textContent=week!==currentWeek()?'A new week has started. Reopen the survey.':'Unable to submit. Please try again.';
    }finally{busy=false;send.disabled=false;render();}
  };
  return render;
}
