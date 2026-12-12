import {createPeriod} from './report-period.js?v=20261211-periods';
import {node} from './overview-chart.js?v=20261211-periods';

const metrics = {
  net:['Net Earnings','#128776'],
  gross:['Gross Payments','#3575d0'],
  refunds:['Refunds','#cf566d'],
  fees:['Fees','#9864ca'],
  disputes:['Disputes','#be7819']
};
const dateLabel = key => new Date(key.padEnd(10,'-01-01')+'T12:00:00Z').toLocaleDateString('en-US',{
  timeZone:'UTC',year:'numeric',...(key.length>4?{month:'short'}:{}),...(key.length>7?{day:'numeric'}:{})
});
function formatMoney(code) {
  const currency = code.toUpperCase();
  const format = new Intl.NumberFormat('en-US',{style:'currency',currency});
  const scale = ['ISK','UGX'].includes(currency) ? 100 : 10**format.resolvedOptions().maximumFractionDigits;
  return amount => format.format(amount/scale);
}

function breakdown(days, period) {
  const rows = new Map();
  const blank = () => ({gross:0,net:0,fees:0,refunds:0,disputes:0,payments:0});
  const total = blank();
  const length = period.range==='all'?4:period.range==='year'?7:10;
  const first = period.range==='all' ? Object.keys(days).sort()[0] : period.from;
  if (first) {
    const cursor = new Date(first.slice(0,length).padEnd(10,'-01-01')+'T12:00:00Z');
    while (cursor.toISOString().slice(0,10)<=period.through) {
      rows.set(cursor.toISOString().slice(0,length),blank());
      if (length===4) cursor.setUTCFullYear(cursor.getUTCFullYear()+1);
      else if (length===7) cursor.setUTCMonth(cursor.getUTCMonth()+1);
      else cursor.setUTCDate(cursor.getUTCDate()+1);
    }
  }
  for (const [date,values] of Object.entries(days)) {
    const row = rows.get(date.slice(0,length));
    if (!row) continue;
    for (const key of Object.keys(total)) {
      row[key]+=values[key];
      total[key]+=values[key];
    }
  }
  return {rows:[...rows],total};
}

function drawBars(host, rows, metric, money) {
  const [label,color] = metrics[metric];
  host.style.setProperty('--bar',color);
  const heading=node('div','revenue-row');
  const reading=node('output');
  heading.append(node('h3','',label),reading);
  host.append(heading);
  const values=rows.map(([,v])=>v[metric]);
  if (!values.some(Boolean)) {
    host.append(node('p','revenue-empty','No '+label.toLowerCase()+' in this period.'));
    return;
  }
  const high=Math.max(0,...values),low=Math.min(0,...values);
  const percent=n=>100*n/(high-low)+'%';
  const plot=node('div','revenue-bars');
  plot.style.setProperty('--baseline',percent(-low));
  const axis=node('div','revenue-axis');
  axis.setAttribute('aria-hidden','true');
  for(const value of new Set([high,low,0])){
    if(!value && high && low && Math.min(high,-low)/(high-low)<.15)continue;
    const tick=node('span','',money(value));
    tick.style.bottom=percent(value-low);
    axis.append(tick);
  }
  const ticks=node('div','revenue-ticks');
  const show=index=>{
    const [date,row]=rows[index];
    reading.textContent=dateLabel(date)+' · '+money(row[metric]);
  };
  const latest=values.length-1;
  show(latest);
  rows.forEach(([date,row],i)=>{
    const value=row[metric];
    const bar=node('div','revenue-column');
    bar.setAttribute('aria-hidden','true');
    bar.onpointerenter=bar.onpointerdown=()=>show(i);
    const fill=node('i');
    if(metric==='net'&&value<0)fill.style.background=metrics.refunds[1];
    fill.style.bottom=percent(Math.min(0,value)-low);
    fill.style.height=percent(Math.abs(value));
    bar.append(fill);
    plot.append(bar);
    if (i===0||i===rows.length-1||(rows.length>2&&i===Math.floor(rows.length/2))) {
      ticks.append(node('span','',dateLabel(date)));
    }
  });
  plot.onpointerleave=()=>show(latest);
  const graph=node('div','revenue-graph');
  graph.append(axis,plot,ticks);
  host.append(graph);
}

export function createRevenue(root,call) {
  if (!root) return;
  root.innerHTML = `
    <header class="revenue-row">
      <div class="revenue-title"><h2>Revenue</h2><span class="revenue-mode" hidden></span></div>
      <div class="revenue-actions">
        <select aria-label="Reporting Currency" hidden></select>
        <button type="button" class="overview-refresh">Refresh Revenue</button>
      </div>
    </header>
    <div class="revenue-period"></div>
    <p role="status"></p>
    <div class="revenue-body"></div>`;
  const mode=root.querySelector('.revenue-mode');
  const status=root.querySelector('[role=status]');
  const refresh=root.querySelector('.overview-refresh');
  const currency=root.querySelector('select');
  const body=root.querySelector('.revenue-body');
  const calendar=createPeriod('Revenue','month',()=>load());
  root.querySelector('.revenue-period').append(calendar.element);
  let report,period,attempt=0,metric='net';
  const cache=new Map();

  function render() {
    const codes=Object.keys(report.currencies).sort();
    const selected=currency.value;
    currency.replaceChildren(...codes.map(code=>new Option(code.toUpperCase(),code)));
    currency.value=codes.includes(selected)?selected:codes.includes('usd')?'usd':codes[0];
    currency.hidden=codes.length<2;
    mode.hidden=false;
    mode.dataset.live=String(report.live);
    mode.textContent=report.live?'Stripe · Live':'Stripe · Test Mode';
    const stamp=new Date(report.asOf).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/New_York'});
    status.textContent=(report.live?'':'Test payments only. ' )+'Stripe account totals · Updated '+stamp+' ET';
    body.replaceChildren();
    if(!codes.length){
      body.append(node('p','revenue-empty','No Stripe activity yet.'));
      return;
    }
    const code=currency.value;
    const data=report.currencies[code];
    const money=formatMoney(code);
    const {rows,total}=breakdown(data.days,period);
    const cards=node('div','revenue-cards');
    cards.setAttribute('role','group');
    cards.setAttribute('aria-label','Chart Metric');
    const chart=node('article','revenue-panel revenue-chart');
    const select=key=>{
      metric=key;
      for(const card of cards.children)card.setAttribute('aria-pressed',String(card.dataset.metric===key));
      chart.replaceChildren();
      drawBars(chart,rows,key,money);
    };
    for(const [key,[label,color]] of Object.entries(metrics)){
      const card=node('button');
      card.type='button';
      card.dataset.metric=key;
      card.style.setProperty('--bar',color);
      card.append(node('span','',label),node('strong','',money(total[key])));
      card.onclick=()=>select(key);
      cards.append(card);
    }
    select(metric);
    const main=node('div','revenue-main');
    const balance=node('article','revenue-panel revenue-balance');
    balance.append(node('h3','','Current Stripe Balance'),node('small','','Across all dates · '+code.toUpperCase()));
    for(const [key,title] of [['available','Available'],['pending','Pending']]){
      const line=node('div');
      line.append(node('span','',title),node('strong','',money(data[key])));
      balance.append(line);
    }
    main.append(chart,balance);
    const detail=node('article','revenue-panel');
    const title=node('div','revenue-row');
    title.append(node('h3','','Payment Breakdown'),node('span','',total.payments.toLocaleString()+(total.payments===1?' payment':' payments')));
    detail.append(title);
    const wrap=node('div','revenue-table');
    const table=node('table');
    table.setAttribute('aria-label','Payment breakdown by period in '+code.toUpperCase());
    const head=table.createTHead().insertRow();
    for(const name of ['Period','Payments','Gross','Refunds','Fees','Disputes','Net Earnings'])head.append(node('th','',name));
    const entries=table.createTBody();
    for(const [date,values] of rows.slice().reverse()){
      if(!Object.values(values).some(Boolean))continue;
      const row=entries.insertRow();
      row.append(node('th','',dateLabel(date)),node('td','',values.payments.toLocaleString()));
      for(const key of ['gross','refunds','fees','disputes','net'])row.append(node('td','',money(values[key])));
    }
    if(entries.rows.length){
      wrap.append(table);
      detail.append(wrap);
    }else detail.append(node('p','','No payment activity for this period.'));
    const note=node('p','revenue-note','Amounts use Stripe transaction dates in Eastern time. Net earnings include refunds, fees, disputes and reversals. Payouts and transfers are excluded. Totals include any taxes collected and don’t represent profit.');
    body.append(cards,main,detail,note);
  }

  async function load(force=false){
    const token=++attempt;
    period=calendar.update(Date.now(),'2010-01-01');
    const from=period.range==='all'?'all':period.from;
    const key=from+'/'+period.through;
    const cached=cache.get(key);
    refresh.disabled=true;
    root.setAttribute('aria-busy','true');
    status.textContent='Loading Stripe revenue…';
    currency.hidden=mode.hidden=true;
    body.replaceChildren();
    try {
      const next= !force&&cached&&Date.now()-cached.asOf<300000 ? cached :
        (await call('getDeveloperRevenue',{from,through:period.through,refresh:force})).data;
      if(token!==attempt)return;
      if(typeof next?.live!=='boolean'||!next.currencies)throw Error();
      report=next;
      render();
      if(cache.size>=12)cache.delete(cache.keys().next().value);
      cache.set(key,report);
    }catch(error){
      if(token!==attempt)return;
      body.replaceChildren();
      status.textContent=error.code==='functions/resource-exhausted'?'Too many transactions. Choose a shorter period.':
        error.code==='functions/permission-denied'?'Administrator access is required.':
        'Stripe revenue is unavailable. Check the Stripe connection and try Refresh Revenue.';
    }finally{
      if(token===attempt){refresh.disabled=false;root.setAttribute('aria-busy','false');}
    }
  }
  refresh.onclick=()=>load(true);
  currency.onchange=render;
  return {load,reset(){
    attempt++;cache.clear();calendar.reset();report=null;metric='net';
    currency.replaceChildren();currency.hidden=mode.hidden=true;
    body.replaceChildren();status.textContent='';root.hidden=true;
    root.setAttribute('aria-busy','false');
  }};
}
