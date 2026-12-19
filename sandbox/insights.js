import {createRevenue} from './revenue.js?v=20261211-inline-revenue';
import {createPeriod,easternDay} from './report-period.js?v=20261211-periods';
import {createImpact} from './impact.js?v=20261211-periods';
import {createRankings} from './overview-rankings.js?v=20261203-user-days';
import { node, count, snapshotSeries, dailySeries, accountSeries, drawChart } from './overview-chart.js?v=20261211-periods';

const artwork = {
  boards: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 8h4v8H7zm8 0h2m-2 4h2"/>',
  ticket: '<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4Z"/><path d="M15 8v2m0 4v2"/>',
  accounts: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/>',
  online: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  day: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2 2 5-4"/>',
};
const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${artwork[key]}</svg>`;
const subscriptions = {
  paid: ['Paid', 'paidSubscribers', 'Personal paid subscriptions'],
  trial: ['Trials', 'trialSubscribers', 'Active personal billing trials'],
  org: ['Organization Seats', 'orgSubscribers', 'Members receiving premium through their organization']
};
const contentTypes={boards:['Boards','totalBoards'],planners:['Planners','totalPlanners'],presentations:['Presentations','totalPresentations']};
const styles = [['line','Line'], ['bar','Bars']];
const defaults={mode:'online',activityStyle:'line',subscriptionStyle:'line',contentStyle:'line',type:'paid',contentType:'boards'};

function controls(label, options, key, selection) {
  const group = node('div', 'overview-segments');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  for (const [value, title] of options) {
    const button = node('button', '', title);
    button.type = 'button';
    button.dataset.control = key;
    button.dataset.value = value;
    button.setAttribute('aria-pressed', String(selection === value));
    group.append(button);
  }
  return group;
}

function setupOverviewJumps(revenue) {
  const nav = document.querySelector('.insight-jumps');
  if (!nav) return;
  const links = nav.querySelectorAll('[aria-controls]');
  const impact = document.getElementById('portal-impact');
  const users = document.getElementById('developer-insights');
  const earnings = document.getElementById('portal-revenue');
  let requested=false;
  function showReport(){
    if(!earnings||earnings.hidden||requested)return;
    requested=true;
    void revenue.load();
  }
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting))showReport();
  });
  function sync() {
    if (!nav.getClientRects().length) return;
    const nearEnd = Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight;
    const line=nav.getBoundingClientRect().bottom+50;
    const atEnd=window.scrollY>0&&nearEnd;
    const inRevenue=earnings&&!earnings.hidden&&(atEnd||earnings.getBoundingClientRect().top<=line);
    const active=inRevenue?earnings.id:impact.getBoundingClientRect().top<=line||atEnd?impact.id:users.id;
    for (const link of links) {
      if (link.getAttribute('aria-controls') === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  for (const link of links) link.addEventListener('click', () => {
    const section = document.getElementById(link.getAttribute('aria-controls'));
    if(section===earnings)showReport();
    section.focus({preventScroll:true});
    section.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  window.addEventListener('scroll',sync,{passive:true});
  window.addEventListener('resize',sync);
  new ResizeObserver(sync).observe(nav);
  return {
    start(){
      if(!earnings)return;
      earnings.hidden=false;
      observer.observe(earnings);
      sync();
    },
    reset(){
      observer.disconnect();
      requested=false;
      sync();
    }
  };
}

export function createInsights(call) {
  const revenue=createRevenue(document.getElementById('portal-revenue'),call);
  const jumps=setupOverviewJumps(revenue);
  const root = document.getElementById('developer-insights');
  root.innerHTML = `
    <div class="overview-heading">
      <p id="insights-status" role="status"></p>
    </div>
    <div class="overview-dashboard">
    <div class="overview-left"><div class="overview-metrics" role="group" aria-label="Overview Metrics">
      <button type="button" class="overview-metric overview-shortcut" data-accent="online" data-destination="users">
        <span class="overview-metric-label"><i class="overview-symbol">${icon('online')}</i>Active Users</span>
        <span class="overview-ticket-counts">
          <span><strong data-stat="online">—</strong><span>Online Now<small>Last 15 minutes</small></span></span>
          <span><strong data-stat="active24Hours">—</strong>Last 24 Hours</span>
        </span>
      </button>
      <button type="button" class="overview-metric overview-shortcut" data-accent="boards" data-destination="templates">
        <span class="overview-metric-label"><i class="overview-symbol">${icon('boards')}</i>Boards to Review</span>
        <strong data-stat="approvalQueue">—</strong>
        <span class="overview-detail">Templates awaiting approval</span>
      </button>
      <button type="button" class="overview-metric overview-shortcut" data-accent="ticket" data-destination="bugs">
        <span class="overview-metric-label"><i class="overview-symbol">${icon('ticket')}</i>Open Tickets</span>
        <span class="overview-ticket-counts">
          <span><strong data-stat="reportedTickets">—</strong>Reported</span>
          <span><strong data-stat="inProgressTickets">—</strong>In Progress</span>
        </span>
        <span class="overview-detail">Closed tickets excluded</span>
      </button>
      <button type="button" class="overview-metric overview-shortcut" data-accent="accounts" data-destination="users">
        <span class="overview-metric-label"><i class="overview-symbol">${icon('accounts')}</i>Total Accounts</span>
        <strong data-stat="total">—</strong><span class="overview-detail">Enabled accounts</span>
      </button>
    </div>
    <section class="overview-panel overview-rankings" aria-label="Usage Rankings"></section></div>
    <div class="overview-charts">
      <article class="overview-panel overview-activity" aria-label="User Activity"></article>
      <article class="overview-panel overview-memberships" aria-label="Subscriptions"></article>
      <article class="overview-panel overview-content" aria-label="Saved Content"></article>
    </div></div>`;
  for (const button of root.querySelectorAll('[data-destination]')) {
    button.onclick = () => document.querySelector(`#portal-destinations [data-portal-view="${button.dataset.destination}"]`)?.click();
  }
  const status = root.querySelector('#insights-status');
  const refresh = document.getElementById('insights-refresh');
  const rankings = createRankings(root.querySelector('.overview-rankings'),async sort => {
    const {data} = await call('getDeveloperInsights',{view:'topActiveUsers',sort});
    if (sort === 'regular' && data?.sort !== 'regular') throw new Error('Regular Activity requires the updated Functions build');
    if (!Array.isArray(data?.active)) throw new Error('Ranking unavailable');
    return data.active;
  });
  const activity = root.querySelector('.overview-activity');
  const members = root.querySelector('.overview-memberships');
  const content = root.querySelector('.overview-content');
  let snapshot = null, busy = false, generation = 0, failed = false;
  let state = {...defaults};
  const dateCache=new Map();
  function sampleDate(at){
    if(!dateCache.has(at))dateCache.set(at,easternDay(at));
    return dateCache.get(at);
  }

  function draw(panel, series, style, label) {
    const plot = node('div','overview-plot');
    panel.append(plot);
    drawChart(plot, {series, style, label, loaded:!!snapshot, failed});
    panel.append(node('p','overview-chart-note',series.note));
  }
  const periods={};
  for(const [key,label,initial] of [
    ['activity','User activity','week'],['subscription','Subscription','month'],['content','Saved content','month']
  ]){
    const calendar=createPeriod(label,initial,()=>{
      const focused=document.activeElement;
      renderCharts();
      const target=focused.disabled?calendar.element.querySelector('[aria-pressed=true]'):focused;
      target.focus({preventScroll:true});
    });
    periods[key]=calendar;
  }
  function chartTools(panel,key,data,firstDay){
    const calendar=periods[key];
    const period=calendar.update(data.asOf,firstDay);
    const tools=node('div','overview-chart-controls');
    tools.append(calendar.element,controls('Chart Style',styles,key+'Style',state[key+'Style']));
    panel.append(tools);
    return period;
  }
  function renderCharts(){
    const data=snapshot || {asOf:Date.now()};
    const history=data.history||[];
    const firstSample=(points,key)=> {
      const rows=points.filter(p=>Number.isFinite(p?.at) && Number.isFinite(p[key]));
      return rows.length?easternDay(Math.min(...rows.map(p=>p.at))):null;
    };
    const daily=state.mode==='daily',accounts=state.mode==='accounts';
    activity.replaceChildren(node('h2','','User Activity'));
    activity.dataset.accent='online';
    activity.append(controls('Activity Metric',[['online','Online Now'],['daily','Daily Users'],['accounts','Total Users']],'mode',state.mode));
    activity.append(node('p','overview-context',accounts?'User Demographics · Cumulative registrations':
      daily?'Unique signed-in users each day':'Users online at each recorded snapshot'));
    const first=accounts?Object.keys(data.registrations||{}).sort()[0]:
      daily?data.dailyOnline?.find(p=>Number.isFinite(p.users))?.day:firstSample(history,'online');
    const activityPeriod=chartTools(activity,'activity',data,first);
    const series=accounts?accountSeries(data,activityPeriod):daily?dailySeries(data,activityPeriod):snapshotSeries(data,'online',activityPeriod);
    draw(activity,series,state.activityStyle,accounts?'Total Users':daily?'Daily Users':'Online Users');

    const contentHistory=new Map();
    for(const point of [...history,data]){
      if(Number.isFinite(point.contentAsOf))contentHistory.set(point.contentAsOf,{...point,at:point.contentAsOf});
    }
    function totalsChart(panel,key,heading,options,selected,source){
      const active=state[selected];
      const [title,metric,detail]=options[active];
      panel.replaceChildren();
      panel.dataset.accent=key==='content'?'boards':active;
      const period=chartTools(panel,key,data,firstSample(source.history,metric));
      const latest=source.history.filter(p=>Number.isFinite(p[metric]) && Number.isFinite(p.at) &&
        sampleDate(p.at)>=period.from && sampleDate(p.at)<=period.through).sort((a,b)=>b.at-a.at)[0];
      let tabs;
      if(key==='subscription'){
        const labels=Object.entries(options).map(([value,[name,field]])=>[value,name+' · '+count(latest?.[field])]);
        tabs=controls(heading,labels,selected,active);
      }else{
        tabs=node('div','overview-types');
        tabs.setAttribute('role','group');
        tabs.setAttribute('aria-label',heading);
        for(const [value,[name,field]] of Object.entries(options)){
          const tab=node('button','overview-type');
          tab.type='button';
          Object.assign(tab.dataset,{control:selected,value,accent:'boards'});
          tab.setAttribute('aria-pressed',String(active===value));
          tab.append(node('span','',name),node('strong','',count(latest?.[field])));
          tabs.append(tab);
        }
      }
      panel.prepend(node('h2','',heading),tabs,node('p','overview-context',detail||'Saved across the app · Totals refresh at most hourly'));
      const points=snapshotSeries(source,metric,period);
      points.note=latest?'Latest reading · '+new Date(latest.at).toLocaleString(undefined,{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' ET':'No snapshots recorded for this period.';
      draw(panel,points,state[key+'Style'],title);
    }
    totalsChart(members,'subscription','Subscriptions',subscriptions,'type',{
      asOf:data.asOf,history:data.subscriptionStatsVersion===2?history:[]
    });
    totalsChart(content,'content','Saved Content',contentTypes,'contentType',{
      asOf:data.asOf,history:[...contentHistory.values()]
    });
  }
  function render() {
    for (const stat of root.querySelectorAll('[data-stat]')) stat.textContent = count(snapshot?.[stat.dataset.stat]);
    rankings.render(snapshot?.rankings,failed,snapshot !== null);
    renderCharts();
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-control]');
    if (!button) return;
    const {control,value} = button.dataset;
    state[control] = value;
    renderCharts();
    root.querySelector(`[data-control="${control}"][data-value="${value}"]`)?.focus({preventScroll:true});
  });
  let plotWidth = 0;
  new ResizeObserver(() => {
    const width = activity.clientWidth;
    if (width && width !== plotWidth) {
      plotWidth = width;
      for (const plot of root.querySelectorAll('.overview-plot')) plot.dispatchEvent(new Event('plotresize'));
    }
  }).observe(activity);
  async function load(force=false) {
    if (busy || (snapshot && !force)) return;
    busy = true;
    jumps?.start();
    refresh.disabled = true;updateImpact(snapshot,true);
    root.setAttribute('aria-busy','true');
    status.textContent = 'Refreshing snapshot…';
    const attempt = generation;
    try {
      const {data} = await call('getDeveloperInsights',{});
      if (attempt !== generation) return;
      dateCache.clear();
      snapshot = {...data,asOf:Number.isFinite(data.asOf) ? data.asOf : Date.now()};
      failed = false;
      render();
      status.textContent = 'Updated ' + new Date(snapshot.asOf).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    } catch (error) {
      if (attempt !== generation) return;
      failed = true;
      status.textContent = (snapshot ? 'Showing the previous snapshot. ' : '') + 'Could not refresh. ' + (error.message || 'Please try again.');
      if (!snapshot) render();
    } finally {
      if (attempt === generation) {busy=false; refresh.disabled=false;updateImpact(snapshot,false,failed); root.setAttribute('aria-busy','false');}
    }
  }
  const updateImpact=createImpact(document.getElementById('portal-impact'),async()=>{
    const attempt=generation;
    const before=snapshot;
    updateImpact(snapshot,true);
    try{
      const {data}=await call('getDeveloperInsights',{view:'impact'});
      if(attempt!==generation || before!==snapshot)return;
      if(!data?.impact)throw new Error('Impact unavailable');
      if(snapshot)Object.assign(snapshot,{
        impact:data.impact,impactDays:data.impactDays,impactYears:data.impactYears,legacyImpact:data.legacyImpact,impactAsOf:data.asOf,
        classroomDays:data.classroomDays, classroomYears:data.classroomYears
      });
      updateImpact(data,false);
    }catch{
      if(attempt===generation && before===snapshot)updateImpact(snapshot,false,true);
    }
  });
  refresh.onclick = () => load(true);
  render();
  return {load,reset(){
    revenue?.reset();jumps?.reset();
    for (const period of Object.values(periods))period.reset();
    dateCache.clear();
    generation++; snapshot=null; updateImpact(null,false); busy=false; failed=false; state={...defaults}; refresh.disabled=false;
    root.setAttribute('aria-busy','false'); status.textContent='Sign in to view insights.'; render();
  }};
}
