import {createClassroomImpact} from './classroom-impact.js?v=20261211-classroom';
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
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const number=n=>n.toLocaleString(undefined,{maximumFractionDigits:1});

export function createImpact(root,refresh){
  if(!root)return ()=>{};
  root.innerHTML=`<header class="overview-masthead"><h2 class="impact-title">Impact</h2><button type="button" class="overview-refresh">Refresh Impact</button></header>
    <div class="impact-period"><div class="overview-segments" role="group" aria-label="Reporting period">
    <button data-weeks="1">This Week</button><button data-weeks="4">4 Weeks</button><button data-weeks="12">12 Weeks</button>
    </div><span role="status"></span></div>
    <h2>Teacher Impact</h2><div class="impact-grid"></div>
    <h2>Student Participation &amp; Activities</h2><div class="impact-grid"></div>
    <h2>Weekly Teacher Feedback</h2><div class="impact-grid"></div>
    <p>Voluntary teacher reports reflect perceptions of time saved and engagement. ClassConnect totals update at session close or during daily cleanup. Activity counts alone cannot establish learning gains.</p>
    <section class="impact-classroom" aria-label="Classroom Activity"></section>`;
  const periods=root.querySelectorAll('[data-weeks]');
  const grids=root.querySelectorAll('.impact-grid');
  const showClassroom=createClassroomImpact(root.querySelector('.impact-classroom'));
  const button=root.querySelector('.overview-refresh');
  button.onclick=refresh;
  let snapshot, weeks=1, loading, failed;
  function draw(){
    const now=snapshot?.asOf || Date.now();
    const start=new Date(day.format(now)+'T12:00:00Z');
    start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7-7*(weeks-1));
    const totals={};
    for(const [week,data] of Object.entries(snapshot?.impact||{})){
      if(week<start.toISOString().slice(0,10)||week>day.format(now))continue;
      for(const [key,n] of Object.entries(data))totals[key]=(totals[key]||0)+n;
    }
    for(const b of periods)b.setAttribute('aria-pressed',String(Number(b.dataset.weeks)===weeks));
    button.disabled=loading;
    const status=root.querySelector('[role=status]');
    status.textContent=loading?'Refreshing…':failed?'Refresh failed. Try again.':!snapshot?.impact?'Waiting for impact data':start.toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'UTC'})+' – '+new Date(now).toLocaleDateString(undefined,{month:'short',day:'numeric',timeZone:'America/New_York'});
    const {minutes=0,surveys=0,groups=0,spins=0,boards=0,interactions=0,roster=0,participants=0,completed=0,sets=0,panels=0}=totals;
    showClassroom(snapshot);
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
        <strong>${snapshot?.impact?value:'—'}</strong><p>${snapshot?.impact?detail:''}</p>`;
      grids[Math.floor(i/3)].append(card);
    });
  }
  for(const b of periods)b.onclick=()=>{weeks=Number(b.dataset.weeks);draw();};
  return (data,busy,error)=>{snapshot=data;loading=busy;failed=error;draw();};
}
