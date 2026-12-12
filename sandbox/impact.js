import {createPeriod, sumPeriod, easternDay} from './report-period.js?v=20261211-periods';
import {createClassroomImpact} from './classroom-impact.js?v=20261211-periods';
const icons=[
  'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  'M4 5l2 2 3-4m3 3h8M4 12l2 2 3-4m3 3h8M4 19l2 2 3-4m3 3h8',
  'M4 8h10v12H4zM9 8V4h11v12h-6',
  'M2 12h5l3-8 4 16 3-8h5',
  'M3 20a6 6 0 0 1 12 0M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 5a3 3 0 0 1 0 6m1 3q4 1 4 6',
  'M8 12l3 3 5-6M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  'M4 19V9m8 10V4m8 15v-7'
];
const number=n=>n.toLocaleString(undefined,{maximumFractionDigits:1});

export function createImpact(root,refresh){
  if(!root)return ()=>{};
  root.innerHTML=`<header class="overview-masthead"><h2 class="impact-title">Impact</h2><button type="button" class="overview-refresh">Refresh Impact</button></header>
    <div class="impact-period"><span role="status"></span></div>
    <h2>Teacher Impact</h2><div class="impact-grid"></div>
    <h2>Student Participation &amp; Activities</h2><div class="impact-grid"></div>
    <h2>Weekly Teacher Feedback</h2><div class="impact-grid"></div>
    <p>Reports use the submission date and reflect teachers’ own estimates. ClassConnect activities use the start date and update at session close or during daily cleanup. Activity counts alone cannot establish learning gains.</p>
    <section class="impact-classroom" aria-label="Classroom Activity"></section>`;
  const calendar=createPeriod('Impact','week',draw);
  root.querySelector('.impact-period').before(calendar.element);
  const grids=root.querySelectorAll('.impact-grid');
  const showClassroom=createClassroomImpact(root.querySelector('.impact-classroom'));
  const button=root.querySelector('.overview-refresh');
  button.onclick=refresh;
  let snapshot, loading, failed;
  function draw(){
    const days=snapshot?.impactDays||{}, years=snapshot?.impactYears||{};
    const legacy=snapshot?.legacyImpact ?? snapshot?.impact ?? {};
    const first=[...Object.keys(days), ...Object.keys(legacy)].sort()[0];
    const year=[...Object.keys(years),first?.slice(0,4)].filter(Boolean).sort()[0];
    const period=calendar.update(snapshot?.asOf,first,year);
    const totals=sumPeriod(period,days,years);
    // Count a pre-upgrade week only if the whole recorded week fits.
    let partial=false;
    const today=easternDay(snapshot?.asOf||Date.now());
    for(const [week,counts] of Object.entries(legacy)){
      const sunday=new Date(Date.parse(week)+6*86400000).toISOString().slice(0,10);
      const end=sunday<today?sunday:today;
      if(end<period.from || week>period.through)continue;
      if(period.range!=='all' && (week<period.from || end>period.through)){partial=true;continue;}
      for(const [key,n] of Object.entries(counts))totals[key]=(totals[key]||0)+n;
    }
    const available=snapshot?.impact && (!partial || Object.keys(totals).length);
    button.disabled=loading;
    const status=root.querySelector('[role=status]');
    status.textContent=loading?'Refreshing…':failed?'Refresh failed. Try again.':!snapshot?.impact?'Waiting for impact data':
      partial?'Some older totals are weekly only. Partial weeks are excluded.':'';
    const {minutes=0,surveys=0,groups=0,spins=0,boards=0,interactions=0,roster=0,participants=0,completed=0,sets=0,panels=0}=totals;

    const {activeDays=0,dayReports=0,more=0,same=0,less=0,unsure=0}=totals;
    const comparable=more+same+less;
    const metrics=[
      ['Estimated Teacher Hours Saved',surveys?number(minutes/60)+' hr':'—',surveys?number(surveys)+' weekly reports · '+number(minutes/surveys)+' min per response':'No weekly surveys yet'],
      ['Classroom Tasks Automated',number(groups+spins),number(groups)+' groupings · '+number(spins)+' spinner selections'],
      ['Teaching Resources Reused',number(boards),'Previously saved boards reopened on a later day, once per board per device each day'],
      ['Active Learning Interactions',number(interactions),'Accepted ClassConnect words, answers, polls and check-ins. Edits excluded.'],
      ['Student Participation Rate',roster?number(100*participants/roster)+'%':'—',roster?number(participants)+' of '+number(roster)+' roster spots filled · '+number(panels)+(panels===1?' activity':' activities'):'No closed interactive activities yet'],
      ['Learning Activities Completed',number(completed+sets),number(completed)+' submitted answers or ballots · '+number(sets)+' flashcard sets finished'],
      ['Active Days per Week',dayReports?number(activeDays/dayReports)+' / 7':'—',dayReports?number(dayReports)+' reports of days students answered, practiced or created':'No reports yet'],
      ['Higher Student Engagement',comparable?number(100*more/comparable)+'%':'—',number(more)+' more · '+number(same)+' about the same · '+number(less)+' less · '+number(unsure)+' unable to compare (excluded)']
    ];
    grids.forEach(grid=>grid.replaceChildren());
    metrics.forEach(([label,value,detail],i)=>{
      const card=document.createElement('article');
      card.className='overview-panel';
      card.innerHTML=`<h3><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[i]}"/></svg></i>${label}</h3>
        <strong>${available?value:'—'}</strong><p>${available?detail:''}</p>`;
      grids[Math.floor(i/3)].append(card);
    });
  }
  return (data,busy,error)=>{
    snapshot=data?.impactAsOf ? {...data,asOf:data.impactAsOf} : data;loading=busy;failed=error;
    if(!data)calendar.reset();
    showClassroom(snapshot);
    draw();
  };
}
