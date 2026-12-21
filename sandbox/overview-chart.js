const svgNS = 'http://www.w3.org/2000/svg';
const dayMs = 86400000;
const zone = 'America/New_York';
const format = opts => new Intl.DateTimeFormat(undefined,{timeZone:zone,...opts});
const dateFormat = format({month:'short',day:'numeric'});
const timeFormat = format({hour:'numeric',minute:'2-digit'});
const stamp = at => dateFormat.format(at) + ', ' + timeFormat.format(at);
const calendarDate = new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
export function node(tag,cls='',text) {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  if (text!==undefined) el.textContent=text;
  return el;
}
function svg(tag,attributes,text) {
  const el=document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attributes)) el.setAttribute(key,value);
  if (text!==undefined) el.textContent=text;
  return el;
}
const valid = value => Number.isFinite(value) && value>=0;
export const count = value => valid(value) ? value.toLocaleString() : '—';

// Build chart buckets on Eastern calendar boundaries, including 23- and 25-hour days.
const hourFormat=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',hourCycle:'h23'});
function midnight(day) {
  const noon=Date.parse(day+'T12:00:00Z');
  const estimate=noon-Number(hourFormat.format(noon))*3600000;
  const correction=Number(hourFormat.format(estimate));
  return estimate-(correction>12?correction-24:correction)*3600000;
}
const dateAt = day=>Date.parse(day+'T12:00:00Z');
const dateKey = at=>new Date(at).toISOString().slice(0,10);
const monthFormat=format({month:'short',year:'numeric'});

export function snapshotSeries(data,key,period) {
  const {from,through}=period;
  const start=midnight(from);
  const until=midnight(dateKey(dateAt(through)+dayMs));
  const end=Math.max(start+1,Math.min(data.asOf,until));
  const hourly=from===through;
  const monthly=dateAt(through)-dateAt(from)>90*dayMs;
  const step=hourly?3600000:monthly?31*dayMs:dayMs;
  const slots=[];
  for(let at=start;at<end;){
    let next=at+step;
    if(!hourly){
      const day=calendarDate.format(at);
      const following=new Date(dateAt(day));
      if(monthly)following.setUTCMonth(following.getUTCMonth()+1,1);
      else following.setUTCDate(following.getUTCDate()+1);
      next=midnight(dateKey(following));
    }
    slots.push({at:(at+Math.min(next,end))/2,until:next,value:null});
    at=next;
  }
  const samples=(data.history||[]).filter(p=>p?.at>=start && p.at<until && p.at<=data.asOf && valid(p[key]))
    .sort((a,b)=>a.at-b.at);
  let index=0;
  for(const p of samples){
    while(index<slots.length-1 && p.at>=slots[index].until)index++;
    slots[index].value=p[key];
    slots[index].label=stamp(p.at);
  }
  const line=samples.length<=120?samples.map(p=>({at:p.at,value:p[key],label:stamp(p.at)})):slots;
  const fmt=hourly?timeFormat:monthly?monthFormat:dateFormat;
  return {start,end,step,slots,line,tick:at=>fmt.format(Math.min(at,end-1)),
    note:'Eastern Time · Recorded snapshots only.',barNote:'Latest reading per '+(hourly?'hour':monthly?'month':'day')};
}

function calendarSeries(slots,monthly,note){
  const step=(monthly?31:1)*dayMs;
  const fmt=monthly?monthFormat:dateFormat;
  return {slots,line:slots,start:slots[0]?.at-step/2,end:slots.at(-1)?.at+step/2,step,
    daily:true,tick:at=>fmt.format(at),note};
}
export function dailySeries(data,{from,through}) {
  const rows=(data.dailyOnline||[]).filter(row=>row.day>=from && row.day<=through);
  const monthly=dateAt(through)-dateAt(from)>90*dayMs;
  const groups=new Map();
  for(const row of rows){
    const day=monthly?row.day.slice(0,7)+'-01':row.day;
    if(!groups.has(day))groups.set(day,{at:dateAt(day),sum:0,n:0});
    const group=groups.get(day);
    if(valid(row.users)){group.sum+=row.users;group.n++;}
    if(row.partial)group.partial=true;
  }
  const slots=[...groups.values()].sort((a,b)=>a.at-b.at).map(({at,sum,n,partial})=>({
    at,value:n?Math.round(10*sum/n)/10:null,partial,
    label:(monthly?monthFormat:dateFormat).format(at)+(partial?' · Partial':'')
  }));
  return calendarSeries(slots,monthly,monthly?'Average daily users per month · Recorded days only':'Unique users per Eastern day · Today is partial.');
}

// Include earlier registrations in the opening balance for each window.
export function accountSeries(data,{from,through,range}) {
  const entries=Object.entries(data.registrations||{}).sort(([a],[b])=>a.localeCompare(b));
  const monthly=dateAt(through)-dateAt(from)>90*dayMs;
  const start=new Date(dateAt(monthly?from.slice(0,7)+'-01':from));
  const fmt=monthly?monthFormat:dateFormat;
  let running=0,index=0,added=0;
  const slots=[];
  for(const date=start; date.getTime()<=dateAt(through);){
    const at=date.getTime();
    if(monthly)date.setUTCMonth(date.getUTCMonth()+1);
    else date.setUTCDate(date.getUTCDate()+1);
    const until=dateKey(date);
    while(index<entries.length && entries[index][0]<until && entries[index][0]<=through){
      const [day,n]=entries[index++];
      running+=n;
      if(day>=from)added+=n;
    }
    if(data.registrations)slots.push({at,value:running,label:fmt.format(at)});
  }
  const note=!data.registrations?'Refresh after the Functions update.':
    'Current accounts by signup date · '+count(added)+(range==='all'?' all time':' joined in this period');
  return calendarSeries(slots,monthly,note);
}

function axis(low,high) {
  const rough=Math.max(1,(high-low)/4);
  const magnitude=10**Math.floor(Math.log10(rough));
  const step=magnitude*[1,2,2.5,5,10].find(n=>n*magnitude>=rough && Number.isInteger(n*magnitude));
  const min=Math.max(0,Math.floor(low/step)*step);
  const max=Math.max(min+step,Math.ceil(high/step)*step);
  return {min,max,step};
}
let nextGradient=0;
export function drawChart(host,{series,style,label,loaded,failed}) {
  const bars=style==='bar';
  const points=(bars?series.slots:series.line).filter(p=>valid(p.value));
  if (!loaded || !points.length) {
    const empty=node('div','overview-empty');
    const title=loaded?'No Recorded Data':failed?'Analytics Unavailable':'Loading Analytics…';
    empty.append(node('strong','',title),node('p','',loaded?'Try a different time range.':failed?'Refresh Insights to try again.':'Fetching the latest snapshot.'));
    host.append(empty); return;
  }
  const render=()=>{
    const width=Math.max(220,host.clientWidth),height=196,top=16,bottom=158,right=width-12;
    const values=points.map(p=>p.value),highest=Math.max(...values),lowest=Math.min(...values);
    const {min,max,step}=axis(bars||lowest===highest?0:Math.max(0,lowest-(highest-lowest)*.1),highest);
    const numbers=new Intl.NumberFormat(undefined,{notation:highest>=10000?'compact':'standard',maximumFractionDigits:2});
    const left=12+7*Math.max(...[min,max].map(v=>numbers.format(v).length));
    const x=at=>left+(at-series.start)/(series.end-series.start)*(right-left);
    const y=value=>bottom-(value-min)/(max-min)*(bottom-top);
    const chart=svg('svg',{viewBox:`0 0 ${width} ${height}`,role:'group','aria-label':label});
    const tip=node('div','overview-tooltip');
    tip.hidden=true;
    for (let v=min;v<=max;v+=step) {
      chart.append(svg('line',{x1:left,x2:right,y1:y(v),y2:y(v),class:'overview-gridline'}),
        svg('text',{x:left-7,y:y(v)+4,'text-anchor':'end',class:'overview-axis'},numbers.format(v)));
    }
    let previous=null,hasGap=false;
    const barWidth=Math.min(48,(right-left)/series.slots.length*.72);
    if (!bars) {
      // Close each recorded run at the baseline. Missing intervals stay unshaded.
      const gradient=svg('linearGradient',{id:'trend-'+nextGradient++,x1:0,y1:0,x2:0,y2:1});
      gradient.append(svg('stop',{offset:'0%','stop-color':'var(--accent)','stop-opacity':.25}),
        svg('stop',{offset:'100%','stop-color':'var(--accent)','stop-opacity':.02}));
      const defs=svg('defs',{});
      defs.append(gradient);
      chart.append(defs);
      const area=svg('g',{fill:'url(#'+gradient.id+')','pointer-events':'none'});
      chart.append(area);
      let run=[];
      function finishRun() {
        if (run.length>1) {
          const coords=run.map(p=>x(p.at)+','+y(p.value)).join(' ');
          area.append(svg('polygon',{points:x(run[0].at)+','+bottom+' '+coords+' '+x(run.at(-1).at)+','+bottom}));
        }
        run=[];
      }
      for (const point of points) {
        if (previous) {
          const gap=point.at-previous.at>series.step*1.5;
          if (gap) { hasGap=true; finishRun(); }
          chart.append(svg('line',{x1:x(previous.at),y1:y(previous.value),x2:x(point.at),y2:y(point.value),class:'overview-line'+(gap?' overview-gap':'')}));
        }
        run.push(point);
        previous=point;
      }
      finishRun();
    }
    const guide=svg('line',{class:'overview-guide',y1:top,y2:bottom,visibility:'hidden'});
    chart.append(guide);
    for (const point of points) {
      const cx=x(point.at),cy=y(point.value),h=Math.max(2,bottom-cy);
      const mark=bars ? svg('rect',{x:cx-barWidth/2,y:bottom-h,width:barWidth,height:h,rx:Math.min(6,h/2,barWidth/3),class:'overview-bar'})
        : svg('circle',{cx,cy:y(point.value),r:points.length>60?2.5:4,class:'overview-dot'});
      if (point.partial) mark.classList.add('is-partial');
      const text=count(point.value)+' · '+point.label;
      mark.setAttribute('aria-label',label+' · '+text);
      mark.setAttribute('tabindex','0');
      const show=()=>{
        guide.setAttribute('x1',cx);
        guide.setAttribute('x2',cx);
        guide.setAttribute('visibility','visible');
        tip.textContent=text; tip.hidden=false;
        tip.style.top=(cy<top+42 ? cy+16 : cy-tip.offsetHeight-14)+'px';
        const half=tip.offsetWidth/2;
        tip.style.left=Math.min(width-half,Math.max(half,cx))+'px';
      };
      const hide=()=>{tip.hidden=true;guide.setAttribute('visibility','hidden');};
      mark.onfocus=mark.onpointerenter=show; mark.onblur=mark.onpointerleave=hide;
      mark.onkeydown=e=>{if(e.key==='Escape')hide();};
      chart.append(mark);
    }
    const ticks=Math.min(width<360 ? 3 : 4,series.slots.length);
    for(let i=0;i<ticks;i++){
      const fraction=ticks===1 ? .5 : i/(ticks-1);
      const at=series.daily?series.slots[Math.round(fraction*(series.slots.length-1))].at:series.start+fraction*(series.end-series.start);
      chart.append(svg('text',{x:x(at),y:184,'text-anchor':ticks===1?'middle':i===0?'start':i===ticks-1?'end':'middle',class:'overview-axis'},series.tick(at)));
    }
    const caption=points.length===1?'1 recorded reading':hasGap?'Dotted segments span gaps in recorded history.':bars?series.barNote:'';
    host.replaceChildren(chart,tip);
    if(caption)host.append(node('small','overview-plot-caption',caption));
  };
  host.addEventListener('plotresize',render);
  render();
}
