(() => {
  'use strict';
  const defaults=['Home','Away'];
  const defaultColors=['#3367bd','#c33e50'];
  const palette=[
    ['Blue',defaultColors[0]],['Red',defaultColors[1]],['Green','#16804c'],['Purple','#8048b9'],
    ['Orange','#ff963e'],['Gold','#ffce46'],['Teal','#137d85'],['Pink','#e86da4'],
    ['Navy','#25365e'],['Sky','#82d2f2'],['Charcoal','#353b46']
  ];
  const teams=m=>[...m.querySelectorAll('.score-team')];

  function setColor(team,color){
    team.style.setProperty('--card',color);
    // Choose the more legible foreground for arbitrary team colors.
    const rgb=color.slice(1).match(/../g).map(hex=>{
      const c=parseInt(hex,16)/255;
      return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    });
    const light=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    team.style.setProperty('--score-ink',light>.18?'#10141d':'#fff');
  }
  const getColor=team=>team.style.getPropertyValue('--card');

  function setupColors(m,sides){
    const drawer=document.createElement('div');
    drawer.className='score-palette';
    drawer.hidden=true;
    drawer.setAttribute('role','group');
    m.querySelector('.board-tool-stage').append(drawer);
    let active=null;
    function close(){
      if(!active)return;
      active.querySelector('.score-color').setAttribute('aria-expanded','false');
      active=null;
      drawer.hidden=true;
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('keydown',escape,true);
    }
    function outside(event){
      if(!drawer.contains(event.target)&&!active.querySelector('.score-color').contains(event.target))close();
    }
    function escape(event){
      if(event.key!=='Escape')return;
      event.stopPropagation();
      active.querySelector('.score-color').focus({preventScroll:true});
      close();
    }
    function choose(color){
      if(!active)return;
      setColor(active,color);
      notifyBoardChanged('scoreboard-color');
      close();
    }
    for(const [label,color] of palette){
      const option=document.createElement('button');
      option.type='button';
      option.title=label;
      option.setAttribute('aria-label',label);
      option.style.setProperty('--swatch',color);
      option.dataset.color=color;
      option.onclick=()=>choose(color);
      drawer.append(option);
    }
    const custom=document.createElement('label');
    custom.title='Custom Color';
    custom.innerHTML='<input type="color" aria-label="Custom team color">';
    const picker=custom.firstChild;
    // The OS picker can outlast the board idle timer and its drawer.
    let pickerTeam=null;
    picker.addEventListener('click',()=>{pickerTeam=active;});
    picker.addEventListener('change',()=>{
      const team=active||pickerTeam;
      pickerTeam=null;
      if(!team)return;
      setColor(team,picker.value);
      notifyBoardChanged('scoreboard-color');
      close();
    });
    drawer.append(custom);
    for(const team of sides){
      const button=team.querySelector('.score-color');
      button.onclick=()=>{
        if(active===team){close();return;}
        close();
        pickerTeam=null;
        active=team;
        button.setAttribute('aria-expanded','true');
        drawer.setAttribute('aria-label',button.getAttribute('aria-label'));
        drawer.classList.toggle('is-away',team===sides[1]);
        picker.value=getColor(team);
        for(const option of drawer.querySelectorAll('button')){
          option.setAttribute('aria-pressed',String(option.dataset.color===picker.value));
        }
        drawer.hidden=false;
        document.addEventListener('pointerdown',outside,true);
        document.addEventListener('keydown',escape,true);
        if(button.matches(':focus-visible'))(drawer.querySelector('[aria-pressed=true]')||drawer.querySelector('button')).focus({preventScroll:true});
      };
    }
    m.addEventListener('teachertiles:idle',close);
    const deactivate=m._deactivate,cleanup=m._cleanup;
    m._deactivate=()=>{close();deactivate?.();};
    m._cleanup=()=>{close();cleanup?.();};
    return close;
  }

  function update(team,value,animate=false){
    const card=team.querySelector('.score-card');
    const number=card.querySelector('span');
    const minus=team.querySelector('.score-minus');
    const input=team.querySelector('input');
    const name=input.value.trim()||input.placeholder;
    const swatch=team.querySelector('.score-color');
    swatch.title='Change '+name+' color';
    swatch.setAttribute('aria-label',swatch.title);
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
      const color=state?.colors?.[i];
      setColor(team,typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color.toLowerCase():defaultColors[i]);
      update(team,state?.scores?.[i]);
    });
  }

  function setup(m){
    const sides=teams(m);
    const closeColors=setupColors(m,sides);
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
    m._boardGetState=()=>({scores:sides.map(current),colors:sides.map(getColor),names:sides.map(t=>t.querySelector('input').value)});
    m._boardSetState=state=>{closeColors();render(m,state);};
    render(m);
  }
  window.TeacherTilesScoreboard={setup,render};
})();
