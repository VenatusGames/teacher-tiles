// Both the opening screen and the portal preview use the Tile Snap composition.
const colors = ['#ffdf45', '#b19aff', '#5de4c5', '#ff9585', '#8bcaff'];
const star = 'M0 -1 Q.09 -.09 1 0 Q.09 .09 0 1 Q-.09 .09 -1 0 Q-.09 -.09 0 -1Z';

function sparkles() {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 + .45;
    const x = (50 + 50 * Math.cos(angle)).toFixed(2);
    const y = (50 + 50 * Math.sin(angle)).toFixed(2);
    const size = [14, 7, 10][i % 3];
    return `<svg viewBox="-1 -1 2 2" width="0" height="0" style="left:${x}%;top:${y}%;width:${size}%;--turn:${i}rad" fill="${colors[i % colors.length]}"><path d="${star}"/></svg>`;
  }).join('');
}

export function splashScene() {
  return `<div class="teachertiles-intro__wave"></div>
    <div class="teachertiles-intro__wave"></div>
    <div class="teachertiles-intro__wave"></div>
    <div class="teachertiles-intro__surface"></div>
    <div class="teachertiles-intro__content">
      <div class="teachertiles-intro__tiles">
        <div class="teachertiles-intro__pair">
          <img class="teachertiles-intro__tile teachertiles-intro__tile--left" src="assets/title-tile-light.png" alt="">
          <img class="teachertiles-intro__tile teachertiles-intro__tile--right" src="assets/title-tile-dark.png" alt="">
        </div>
        <div class="teachertiles-intro__burst">${sparkles()}</div>
      </div>
      <div class="teachertiles-intro__wordmark">
        <div class="teachertiles-intro__title"><span class="teachertiles-intro__teacher">Teacher</span><span class="teachertiles-intro__tiles-word">Tiles</span></div>
        <div class="teachertiles-intro__subtitle">an interactive teacher toolkit</div>
      </div>
    </div>`;
}
