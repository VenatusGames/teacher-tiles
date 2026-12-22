(() => {
  'use strict';
  if (window.TeacherTilesPieSlicer) return;
  let serial = 0;
  const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const point = (r,a) => [r*Math.sin(a), -r*Math.cos(a)];
  const tau = Math.PI * 2;
  function normalize(data) {
    const parts = Math.min(16,Math.max(1,Number.isFinite(data?.parts) ? Math.round(data.parts) : 4));
    return {parts,donut:data?.donut === true,selected:Array.from({length:parts},(_,i)=>data?.selected?.[i] === true)};
  }

  // A single continuous pastry per tile keeps the frosting and lattice aligned across cuts.
  function pastry(id, donut) {
    const crust = `<radialGradient id="${id}-crust">
      <stop offset="70%" stop-color="#f4a146"/><stop offset="92%" stop-color="#ffce72"/>
      <stop offset="100%" stop-color="#dc782e"/></radialGradient>`;
    if (!donut) {
      const strips = repeat(2, side => `<g transform="rotate(${side ? -42 : 48})">` +
        repeat(7, i => {
          const x = 32*(i-3), y = Math.sqrt(119**2-x*x);
          return `<path d="M${x} ${-y}V${y}" stroke="#923029" stroke-width="17"/>
            <path d="M${x} ${-y}V${y}" stroke="#ffbe61" stroke-width="14"/>
            <path d="M${x-4} ${-y}V${y}" stroke="#ffde91" stroke-width="3"/>`;
        }) + '</g>');
      return `${crust}<g id="${id}">
        <circle r="131" fill="url(#${id}-crust)"/>
        <circle r="119" fill="#ae3448"/>
        ${repeat(52, i=>`<circle transform="rotate(${i*137.5})" cy="${Math.sqrt(i)*-15}" r="10" fill="#df4658"/>`)}
        ${strips}
        <circle r="123" fill="none" stroke="#f6aa47" stroke-width="15"/>
        ${repeat(36, i=>`<ellipse cy="-123" rx="12" ry="10" transform="rotate(${i*10})" fill="#db782e"/>
          <ellipse cy="-121" rx="11.5" ry="10" transform="rotate(${i*10})" fill="#ffca73"/>
          <path transform="rotate(${i*10})" d="M-6 -124q6-6 12 0" stroke="#ffdf94" stroke-linecap="round" fill="none" stroke-width="3"/>`)}
      </g>`;
    }
    const icing = (r,waves,amp) => repeat(180, i=>{
      const a = i*tau/180;
      return (i ? 'L':'M') + point(r+amp*Math.sin(waves*a)+2*Math.cos(7*a),a);
    })+'Z';
    const colors = ['#ffefad','#fff7e9','#8156bd','#71e4e1','#c13358','#fcf6fd'];
    return `${crust}<g id="${id}">
      <path fill="url(#${id}-crust)" fill-rule="evenodd" d="M0 -132a132 132 0 1 1 0 264a132 132 0 1 1 0 -264M0 -42a42 42 0 1 1 0 84a42 42 0 1 1 0 -84"/>
      <circle r="46" fill="none" stroke="#ce7431" stroke-width="8"/>
      <path fill-rule="evenodd" fill="#da5171" d="${icing(118,13,5)+icing(54,9,3)}"/>
      <path fill-rule="evenodd" fill="#fc8eae" d="${icing(115,13,5)+icing(55,9,3)}"/>
      <path d="M-98 -22A101 101 0 0 1 -41 -92M-28 -96L-17 -99" stroke="#ffc4d4" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${repeat(49,i=>`<path transform="rotate(${i*137.5}) translate(0 -${68+(i*17)%38}) rotate(${i*73})" d="M-4 0h8" stroke="${colors[i%colors.length]}" stroke-width="4.8" stroke-linecap="round"/>`)}
    </g>`;
  }

  function build(tile, data, interactive) {
    const id = 'pastry-' + (++serial);
    const plate = tile.querySelector('.pie-plate');
    const count = tile.querySelector('.pie-count');
    const actions = name => tile.querySelector('[data-pie='+name+']');
    let state = normalize(data), sweep;
    function paint() {
      const n = state.selected.filter(Boolean).length;
      count.innerHTML = `<b>${n}/${state.parts}</b> selected`;
      plate.querySelectorAll('.pie-piece').forEach((piece,i) => {
        piece.setAttribute('aria-pressed', state.selected[i]);
        piece.classList.toggle('pie-muted', n > 0 && !state.selected[i]);
      });
    }
    function draw(cutting=false) {
      const {parts,donut} = state;
      const angle = tau/parts;
      const inner = donut ? 42 : 0;
      plate.innerHTML = `<defs>${pastry(id,donut)}</defs>` + repeat(parts,i=>{
        const a = i*angle, b = (i+1)*angle, mid = a+angle/2;
        const cut = `M${point(inner,a)}L${point(139,a)}A139 139 0 0 1 ${point(139,b)}L${point(inner,b)}`+
          (donut ? `A42 42 0 0 0 ${point(inner,a)}` : '')+'Z';
        const clip = parts===1 ? '' : `<clipPath id="${id}-cut-${i}"><path d="${cut}"/></clipPath>`;
        const offset = parts===1 ? [0,0] : point(Math.min(7,1.4/Math.sin(angle/2)),mid);
        const lift = parts===1 ? [0,-4] : point(12,mid);
        return `${clip}<g class="pie-piece" role="button" tabindex="0" aria-label="Slice ${i+1} of ${parts}"
          style="--lift:translate(${lift[0]}px,${lift[1]}px);--delay:${i*14}ms">
          <g transform="translate(${offset})">
            <g class="${cutting?'pie-cutting':''}">
              <g ${clip ? 'clip-path="url(#'+id+'-cut-'+i+')"' : ''}><use href="#${id}"/></g>
            </g>
          </g>
        </g>`;
      });
      tile.querySelector('.pie-parts').textContent = parts + (parts===1?' Slice':' Slices');
      actions('shape').textContent = donut ? 'Pie' : 'Donut';
      actions('shape').title = donut ? 'Switch to Pie' : 'Switch to Donut';
      actions('less').disabled = parts===1;
      actions('more').disabled = parts===16;
      paint();
    }
    draw();
    if (!interactive) return;
    const notify = () => notifyBoardChanged('pieslicer');
    function divide(delta) {
      state = normalize({parts:state.parts+delta,donut:state.donut});
      draw(true);
      notify();
    }
    actions('more').onclick = () => divide(1);
    actions('less').onclick = () => divide(-1);
    actions('shape').onclick = () => { state.donut = !state.donut; draw(true); notify(); };
    actions('reset').onclick = () => { state.selected.fill(false); paint(); notify(); };

    // Pointer capture keeps a sweep going across the gaps between pieces.
    function indexOf(target) {
      const piece = target?.closest('.pie-piece');
      return piece && piece.ownerSVGElement === plate ? Array.from(plate.querySelectorAll('.pie-piece')).indexOf(piece) : -1;
    }
    plate.addEventListener('pointerdown', e => {
      const i = indexOf(e.target);
      if (i < 0 || e.button || !e.isPrimary || sweep) return;
      e.preventDefault();
      plate.setPointerCapture(e.pointerId);
      sweep = {id:e.pointerId, value:!state.selected[i], before:state.selected.slice()};
      state.selected[i] = sweep.value;
      paint();
    });
    plate.addEventListener('pointermove', e => {
      if (sweep?.id !== e.pointerId) return;
      const i = indexOf(document.elementFromPoint(e.clientX,e.clientY));
      if (i < 0 || state.selected[i] === sweep.value) return;
      state.selected[i] = sweep.value;
      paint();
    });
    function finish(e) {
      if (sweep?.id !== e.pointerId) return;
      if (e.type==='pointercancel') { state.selected = sweep.before; paint(); }
      else notify();
      sweep = null;
    }
    for (const name of ['pointerup','pointercancel','lostpointercapture']) plate.addEventListener(name,finish);
    plate.addEventListener('keydown', e => {
      const i = indexOf(e.target);
      if (i < 0 || !['Enter',' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      state.selected[i] = !state.selected[i];
      paint();
      notify();
    });
    tile._boardGetState = () => ({...state,selected:state.selected.slice()});
    tile._boardSetState = saved => { sweep = null; state = normalize(saved); draw(); };
  }
  window.TeacherTilesPieSlicer = {setup:tile=>build(tile,null,true),render:(tile,data)=>build(tile,data,false)};
})();
