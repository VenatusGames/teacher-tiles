(() => {
  'use strict';
  const defaults=['Home','Away'];
  const teams=m=>[...m.querySelectorAll('.score-team')];

  function update(team,value,animate=false){
    const card=team.querySelector('.score-card');
    const number=card.querySelector('span');
    const minus=team.querySelector('.score-minus');
    const input=team.querySelector('input');
    const name=input.value.trim()||input.placeholder;
    const score=Math.max(0,Math.min(9999,Math.trunc(Number(value))||0));
    const digits=String(score).padStart(2,'0');
    const previous=number.textContent;
    number.textContent=digits;
    card.style.setProperty('--digits',digits.length);
    card.disabled=score===9999;
    minus.disabled=score===0;
    card.setAttribute('aria-label','Add a point to '+name+', score '+score);
    minus.setAttribute('aria-label','Remove a point from '+name);
    if(animate && previous!==digits && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const reverse=score<Number(previous);
      card.querySelector('.score-leaf')?.remove();
      const leaf=document.createElement('i');
      leaf.className='score-leaf';
      leaf.setAttribute('aria-hidden','true');
      leaf.textContent=previous;
      card.append(leaf);
      const angle=reverse?90:-90;
      const flip=leaf.animate([
        {transform:'rotateX(0deg)'},
        {transform:'rotateX('+angle+'deg)',filter:'brightness(.6)'}
      ],{duration:155,easing:'ease-in',fill:'forwards'});
      flip.onfinish=()=>leaf.remove();
      number.getAnimations().forEach(a=>a.cancel());
      number.animate([{transform:'rotateX('+(-angle)+'deg)',filter:'brightness(.65)'},{transform:'rotateX(0deg)'}],
        {duration:175,delay:125,easing:'ease-out',fill:'backwards'});
    }
    return score;
  }

  function render(m,state){
    teams(m).forEach((team,i)=>{
      team.querySelector('input').value=String(state?.names?.[i]??defaults[i]).slice(0,20);
      update(team,state?.scores?.[i]);
    });
  }

  function setup(m){
    const sides=teams(m);
    const current=team=>Number(team.querySelector('.score-card span').textContent);
    const change=(team,delta)=>{
      update(team,current(team)+delta,true);
      notifyBoardChanged('scoreboard-point');
    };
    for(const team of sides){
      team.querySelector('.score-card').addEventListener('click',()=>change(team,1));
      team.querySelector('.score-minus').addEventListener('click',()=>change(team,-1));
      team.querySelector('input').addEventListener('input',()=>{
        update(team,current(team));
        notifyBoardChanged('scoreboard-name');
      });
    }
    m.querySelector('.score-reset').addEventListener('click',()=>{
      sides.forEach(team=>update(team,0,true));
      notifyBoardChanged('scoreboard-reset');
    });
    m._boardGetState=()=>({scores:sides.map(current),names:sides.map(t=>t.querySelector('input').value)});
    m._boardSetState=state=>render(m,state);
    render(m);
  }
  window.TeacherTilesScoreboard={setup,render};
})();
