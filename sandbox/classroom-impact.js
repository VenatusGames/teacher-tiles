import {createPeriod, sumPeriod} from './report-period.js?v=20261211-periods';
const number = n => n.toLocaleString(undefined, {maximumFractionDigits:1});
const minutes = seconds => seconds > 0 && seconds < 3 ? '<0.1' : number((seconds || 0) / 60);

export function createClassroomImpact(root) {
  root.innerHTML = `<h2>Classroom Activity</h2>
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
  let data;
  const calendar=createPeriod('Classroom activity','week',render);
  root.querySelector('h2').after(calendar.element);
  function render(){
    const days=data?.classroomDays||{}, years=data?.classroomYears||{};
    const first=Object.keys(days).sort()[0], firstYear=Object.keys(years).sort()[0];
    const period=calendar.update(data?.asOf,first,firstYear);
    const annual=period.range==='year' || period.range==='all';
    const totals=sumPeriod(period,days,years);
    for (const node of root.querySelectorAll('[data-count]')) {
      const key = node.dataset.count;
      node.textContent = !(annual ? firstYear : first) ? '—' : key === 'pbis' ? number(totals[key] || 0) : minutes(totals[key]);
    }
  }
  return snapshot => { data=snapshot; if(!snapshot)calendar.reset(); render(); };
}
