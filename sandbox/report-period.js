// UTC noon represents an Eastern calendar label, so DST cannot skip a day.
const eastern = new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit'});
export const easternDay = at => eastern.format(at);
const dateKey = date => date.toISOString().slice(0,10);
const format = date => date.toLocaleDateString('en-US', {timeZone:'UTC', month:'short', day:'numeric', year:'numeric'});

function periodStart(date, range) {
  const start = new Date(date);
  if (range === 'week') start.setUTCDate(start.getUTCDate() - (start.getUTCDay()+6)%7);
  if (range === 'month') start.setUTCDate(1);
  if (range === 'year') start.setUTCMonth(0,1);
  return start;
}
function move(start, range, step) {
  const date = new Date(start);
  if (range === 'month') date.setUTCMonth(date.getUTCMonth()+step);
  else if (range === 'year') date.setUTCFullYear(date.getUTCFullYear()+step);
  else date.setUTCDate(date.getUTCDate()+step*(range === 'week' ? 7 : 1));
  return date;
}

export function createPeriod(label, initial, onChange) {
  const element=document.createElement('div');
  element.className='impact-calendar';
  element.innerHTML=`<div class="overview-segments" role="group">
    <button type="button" data-range="day">Day</button><button type="button" data-range="week">Week</button>
    <button type="button" data-range="month">Month</button><button type="button" data-range="year">Year</button>
    <button type="button" data-range="all">All Time</button>
  </div>
  <div class="impact-dates"><button type="button" aria-label="Previous period">‹</button>
    <span aria-live="polite"></span><button type="button" aria-label="Next period">›</button></div>`;
  element.querySelector('[role=group]').setAttribute('aria-label',label+' period');
  const [back,next]=element.querySelectorAll('.impact-dates button');
  const tabs=element.querySelectorAll('[data-range]');
  let anchor, start, today, range=initial;
  function update(asOf,first,firstYear) {
    today = new Date(easternDay(asOf || Date.now())+'T12:00:00Z');
    const oldest = range==='year' && firstYear ? firstYear+'-01-01' : first;
    if (anchor && (!oldest || dateKey(move(anchor,range,1))<=oldest || anchor>today)) anchor=null;
    start=periodStart(anchor || today,range);
    const end=new Date(Math.min(today,move(start,range,1)-86400000));
    const from=range==='all' ? first || dateKey(today) : dateKey(start);
    const through=dateKey(end);
    tabs.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.range===range)));
    back.disabled=range==='all' || !oldest || from<=oldest;
    next.disabled=range==='all' || through===dateKey(today);
    element.querySelector('.impact-dates span').textContent=range==='all' ? 'Since tracking began' :
      from===through ? format(start) : format(start)+' – '+format(end);
    return {from,through,range};
  }
  function shift(step){
    anchor=move(start,range,step);
    if(anchor>=periodStart(today,range))anchor=null;
    onChange();
  }
  back.onclick=()=>shift(-1);
  next.onclick=()=>shift(1);
  for(const button of tabs)button.onclick=()=>{range=button.dataset.range;anchor=null;onChange();};
  return {element, update, reset(){range=initial;anchor=null;}};
}

export function sumPeriod(period,days,years) {
  const totals={};
  const annual=period.range==='year' || period.range==='all';
  for(const [key,values] of Object.entries(annual && Object.keys(years).length ? years : days)){
    if(period.range!=='all' && (key<period.from.slice(0,key.length) || key>period.through.slice(0,key.length)))continue;
    for(const [name,n] of Object.entries(values))totals[name]=(totals[name]||0)+n;
  }
  return totals;
}
