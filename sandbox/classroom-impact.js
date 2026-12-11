// Calendar arithmetic runs on Eastern date labels in UTC so DST has no gaps.
const eastern = new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit'});
const dateKey = date => date.toISOString().slice(0,10);
const format = date => date.toLocaleDateString('en-US', {timeZone:'UTC', month:'short', day:'numeric', year:'numeric'});
const number = n => n.toLocaleString(undefined, {maximumFractionDigits:1});
const minutes = seconds => seconds > 0 && seconds < 3 ? '<0.1' : number((seconds || 0) / 60);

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

export function createClassroomImpact(root) {
  root.innerHTML = `<h2>Classroom Activity</h2>
    <div class="impact-calendar">
      <div class="overview-segments" role="group" aria-label="Classroom activity period">
        <button data-range="day">Day</button><button data-range="week">Week</button>
        <button data-range="month">Month</button><button data-range="year">Year</button>
        <button data-range="all">All Time</button>
      </div>
      <div class="impact-dates"><button aria-label="Previous period">‹</button>
        <span aria-live="polite"></span><button aria-label="Next period">›</button></div>
    </div>
    <div class="impact-grid">
      <article class="overview-panel"><h3><i aria-hidden="true">★</i>PBIS Points Awarded</h3>
        <strong data-count="pbis"></strong>
        <p>Each student or class reward counts once. Redemptions and resets leave this total unchanged.</p></article>
      <article class="overview-panel"><h3><i aria-hidden="true">◷</i>Quiet Minutes</h3>
        <strong data-count="quietSeconds"></strong><p>Time below the quiet threshold with a live microphone.</p></article>
      <article class="overview-panel"><h3><i aria-hidden="true">◴</i>All Meter Minutes</h3>
        <strong data-count="activitySeconds"></strong>
        <p><span data-count="timerSeconds"></span> timer min · <span data-count="ambientSeconds"></span> ambient min</p>
        <p>Includes quiet minutes. Simultaneous modes count once in the total.</p></article>
    </div>
    <p>Eastern time · Weeks start Monday. Activity syncs in batches and may arrive the next time a teacher opens the app.</p>`;
  let data, anchor, range = 'week';
  const [back, next] = root.querySelectorAll('.impact-dates button');
  const tabs = root.querySelectorAll('[data-range]');
  function render() {
    const today = new Date(eastern.format(data?.asOf || Date.now())+'T12:00:00Z');
    const start = periodStart(anchor || today, range);
    const end = new Date(Math.min(today, move(start, range, 1).getTime()-86400000));
    const from = dateKey(start), through = dateKey(end);
    const years = data?.classroomYears || {};
    const days = data?.classroomDays || {};
    const first = Object.keys(days).sort()[0];
    const firstYear = Object.keys(years).sort()[0];
    const annual = range === 'all' || range === 'year';
    const totals = {};
    for (const [key, values] of Object.entries(annual ? years : days)) {
      if (range === 'year' && key !== from.slice(0,4)) continue;
      if (!annual && (key < from || key > through)) continue;
      for (const [name,count] of Object.entries(values)) totals[name] = (totals[name] || 0) + count;
    }
    tabs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.range === range)));
    back.disabled = range === 'all' || (annual ? !firstYear || from.slice(0,4) <= firstYear : !first || from <= first);
    next.disabled = range === 'all' || through === dateKey(today);
    root.querySelector('.impact-dates span').textContent = range === 'all' ? 'Since tracking began' :
      from === through ? format(start) : format(start)+' – '+format(end);
    for (const node of root.querySelectorAll('[data-count]')) {
      const key = node.dataset.count;
      node.textContent = !(annual ? firstYear : first) ? '—' : key === 'pbis' ? number(totals[key] || 0) : minutes(totals[key]);
    }
  }
  function shift(step) {
    const today = new Date(eastern.format(data?.asOf || Date.now())+'T12:00:00Z');
    anchor = move(periodStart(anchor || today,range),range,step);
    if (anchor >= periodStart(today,range)) anchor = null;
    render();
  }
  back.onclick = () => shift(-1);
  next.onclick = () => shift(1);
  tabs.forEach(button => button.onclick = () => { range = button.dataset.range; anchor = null; render(); });
  return snapshot => { data = snapshot; render(); };
}
