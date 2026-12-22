(() => {
  'use strict';
  if (window.TeacherTilesPracticeClock) return;

  const wrap = n => ((n % 720) + 720) % 720;
  const normalize = data => ({
    minutes: Number.isFinite(data?.minutes) ? wrap(Math.round(data.minutes)) : 610,
    showTime: data?.showTime !== false
  });

  function face() {
    let marks = '';
    for (let i = 1; i <= 60; i++) {
      const angle = i * 6;
      if (i % 5) {
        marks += `<path transform="rotate(${angle})" d="M0 -139v4" stroke="#174ca9" stroke-width="4.2" stroke-linecap="round"/>`;
      } else {
        const a = angle * Math.PI / 180;
        const label = (r, size, color, value) =>
          `<text x="${r*Math.sin(a)}" y="${-r*Math.cos(a)+size*.35}" font-size="${size}" fill="${color}">${value}</text>`;
        marks += label(137, 12, '#124899', i) + label(110, 35, '#ce251f', i/5);
      }
    }
    return `<g aria-hidden="true">
      <circle r="154" cy="2" fill="#e5ad1c"/>
      <circle r="153" fill="#ffe62b" stroke="#ffed65" stroke-width="2"/>
      <g text-anchor="middle" font-family="Nunito, 'Arial Rounded MT Bold', system-ui, sans-serif" font-weight="850">${marks}</g>
    </g>
    <g class="practice-hand" role="slider" tabindex="0" aria-label="Hour hand" aria-valuemin="1" aria-valuemax="12">
      <path fill="#d91e39" d="M-11 0L-13 -48Q-13 -51 -12 -54L-5 -92Q0 -101 5 -92L12 -54Q13 -51 13 -48L11 0Z"/>
      <path class="practice-hit" d="M0 -16V-94"/>
    </g>
    <g class="practice-hand" role="slider" tabindex="0" aria-label="Minute hand" aria-valuemin="0" aria-valuemax="59">
      <path fill="#3166ca" d="M-10 0L-5.5 -113Q0 -124 5.5 -113L10 0Z"/>
      <path class="practice-hit" d="M0 -16V-118"/>
    </g>
    <g pointer-events="none" aria-hidden="true">
      <circle r="15" fill="#3166ca"/><circle r="6.5" fill="#352d2d" stroke="#f6e7ce" stroke-width="1.3"/>
    </g>`;
  }

  function build(tile, data, interactive) {
    const dial = tile.querySelector('.practice-dial');
    const readout = tile.querySelector('.practice-time');
    const toggle = tile.querySelector('[data-clock-toggle]');
    dial.innerHTML = face();
    const [hour, minute] = dial.querySelectorAll('.practice-hand');
    let state = normalize(data), drag;
    // Use an unwrapped angle during play so crossing twelve never reverses the animation.
    let position = state.minutes, minutePosition = position % 60;
    function paint() {
      const h = Math.floor(state.minutes / 60) || 12;
      const m = state.minutes % 60;
      hour.style.transform = 'rotate(' + position/2 + 'deg)';
      minute.style.transform = 'rotate(' + minutePosition*6 + 'deg)';
      hour.setAttribute('aria-valuenow', h);
      minute.setAttribute('aria-valuenow', m);
      readout.hidden = !state.showTime;
      readout.textContent = h + ':' + String(m).padStart(2,'0');
      toggle.textContent = state.showTime ? 'Hide Time' : 'Show Time';
    }
    paint();
    if (!interactive) return;

    function change(value) {
      minutePosition += ((value - position) % 60 + 90) % 60 - 30;
      position = value;
      state.minutes = wrap(Math.round(position));
      paint();
    }
    const notify = () => notifyBoardChanged('manipulativeclock');
    toggle.onclick = () => {
      state.showTime = !state.showTime;
      paint();
      notify();
    };
    function polar(event) {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(dial.getScreenCTM().inverse());
      return {angle:Math.atan2(point.x,-point.y)*180/Math.PI, radius:Math.hypot(point.x,point.y)};
    }
    dial.addEventListener('pointerdown', e => {
      const hand = e.target.closest('.practice-hand');
      if (!hand || drag || e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      const {angle,radius} = polar(e);
      // When the hands overlap, the shorter hand is still reachable near the hub.
      const close = Math.cos(position*5.5*Math.PI/180) > .974;
      const isHour = close ? radius < 76 : hand === hour;
      drag = {id:e.pointerId, isHour, angle, degrees:0, start:position};
      dial.setPointerCapture(e.pointerId);
      dial.classList.add('moving');
      if (!isHour) dial.classList.add('sweeping');
    });
    function move(e) {
      if (drag?.id !== e.pointerId) return;
      const {angle,radius} = polar(e);
      if (radius < 12) return;
      drag.degrees += (angle - drag.angle + 540) % 360 - 180;
      drag.angle = angle;
      // Keep the chosen minutes when adjusting hours. The minute hand carries the hour.
      change(drag.start + (drag.isHour ? 60*Math.round(drag.degrees/30) : drag.degrees/6));
    }
    function finish(e) {
      if (drag?.id !== e.pointerId) return;
      if (e.type === 'pointerup') move(e);
      const {start} = drag;
      drag = null;
      dial.classList.remove('moving','sweeping');
      change(e.type === 'pointercancel' ? start : Math.round(position));
      if (wrap(start) !== state.minutes) notify();
    }
    dial.addEventListener('pointermove', move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) dial.addEventListener(name,finish);
    for (const hand of [hour, minute]) {
      hand.addEventListener('keydown', e => {
        const step = {ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
        if (!step || drag) return;
        e.preventDefault();
        e.stopPropagation();
        change(position + step * (hand === hour ? 60 : e.shiftKey ? 5 : 1));
        notify();
      });
    }
    tile._boardGetState = () => ({...state});
    tile._boardSetState = saved => {
      drag = null;
      dial.classList.remove('moving','sweeping');
      state = normalize(saved);
      position = state.minutes;
      minutePosition = position % 60;
      paint();
    };
  }
  window.TeacherTilesPracticeClock = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();
