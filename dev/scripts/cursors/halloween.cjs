const { path, line, dot, oval, group, fade, gradient, paint, clip, pose } = require('./drawing.cjs')
const { creases } = require('./hands.cjs')

function skeleton(state) {
  const ink = '#251f39'
  const open = state === 'open', grab = state === 'grab'
  const fill = paint('bone')
  const layers = [], rim = []
  // Bone endpoints are shared joints. Keep the fingers separated even at 24px.
  function segment(x, y, endX, endY, width) {
    const angle = Math.atan2(endY - y, endX - x) * 180 / Math.PI
    const len = Math.hypot(endX - x, endY - y)
    const pos = 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(1 ' + (width / 8) + ')'
    const d = 'M0 -3 Q1 -5.5 4 -3 Q' + len / 2 + ' -2 ' + (len - 4) + ' -3' +
      ' c4 -3 5 0 4 3 c1 3 0 6 -4 3 Q' + len / 2 + ' 2 4 3 Q-1 6 0 0Q-1 -2 0 -3Z'
    rim.push(group(pos, line(d, '#fff', 5.5)))
    layers.push(group(pos, path(d, fill, ink, 2.4)))
  }
  function finger(...points) {
    for (let i = 1; i < points.length; i++) segment(...points[i - 1], ...points[i], 7.7)
  }
  const wrist = 'M29 45L46 44L46 50Q51 52 48 58Q45 62 41 59H34Q27 61 28 55L30 52Z'
  rim.push(line(wrist, '#fff', 5.4))
  layers.push(path(wrist, fill, ink, 2.6), line('M30 51L40 50', ink, 2.3))
  layers.push(path('M22 32Q37 26 54 33L46 47H29Z', ink, ink, 2))
  segment(31, 47, 23, 30, 8)
  segment(36, 46, 34, 28, 8)
  segment(41, 47, 44, 29, 8)
  segment(46, 47, 54, 33, 8)
  const joint = 'M27 45Q31 42 36 45Q42 42 47 45Q51 50 43 51L31 52Q25 52 27 45Z'
  layers.push(path(joint, fill, ink, 2.3), line('M36 45V48', ink, 2))
  if (open) {
    finger([23, 30], [19, 19], [16, 9])
    finger([34, 28], [32, 17], [32, 5])
    finger([44, 29], [46, 20], [49, 11])
    finger([54, 33], [58, 21])
    finger([30, 46], [16, 42], [6, 31])
  } else {
    if (!grab) finger([23, 31], [23, 18], [23, 5])
    const knuckle = 'M-4 1Q-5 -6 0 -6Q5 -6 4 1L4 4Q4 9 0 7Q-5 9 -4 4Z'
    for (const [x, y, angle] of [[22, 29, -10], [33, 26, -3], [44, 27, 6], [54, 31, 12]]) {
      if (!grab && x === 22) continue
      const pos = 'translate(' + x + ' ' + (grab ? y - 4 : y) + ') rotate(' + angle + ')'
      rim.push(group(pos, line(knuckle, '#fff', 5.4)))
      layers.push(group(pos, path(knuckle, fill, ink, 2.35) + line('M-4 2L2 1', ink, 1.7)))
      if (grab) layers.push(group(pos, path('M-4 8Q1 5 4 8V12Q1 16 -4 13Z', fill, ink, 2.1)))
    }
    if (grab) finger([29, 46], [15, 40], [24, 30])
    else finger([29, 46], [16, 39], [6, 29])
  }
  const art = gradient('bone', ['#fffdf3', '#f7f6ff', '#adb3df']) + rim.join('') + layers.join('')
  switch (state) {
    case 'normal': return pose(art, -34, .97, .99, [23, 5], 30, 30)
    case 'point': return pose(art, 0, .97, .92, [23, 5])
    case 'open': return pose(art, 0, .91, .93, null)
    case 'grab': return pose(art, -8, 1.03, 1.03, null, 29, 26)
  }
}

function zombie(state) {
  const mode = state === 'normal' ? 'point' : state
  const d = {
    point: 'M22 34V10C22 2 33 2 33 10V25C33 18 43 18 43 25V29C43 23 52 23 52 30V34C52 29 60 29 60 36Q60 42 49 47L34 51Q20 52 6 36C1 29 10 24 15 29Z',
    open: 'M17 36L11 17C9 10 18 7 21 14L26 29L25 9C25 2 35 2 35 9L36 27L40 12C42 5 51 8 50 15L46 32L51 24C55 18 62 22 59 29Q55 43 48 47L32 53Q20 53 5 41C1 35 7 29 13 33Z',
    grab: 'M14 35V23C14 15 25 14 25 22V18C25 10 36 10 36 18V21C36 14 47 14 47 22V27C47 21 57 21 57 29V37Q57 42 49 47L33 50Q16 54 6 40C1 33 9 28 14 35Z'
  }[mode]
  const ink = '#24351e'
  const cuff = 'M19 49L25 43L32 46L37 42L42 45L50 42L54 50L48 49L47 55L40 52L34 56L30 52L24 54L24 49Z'
  const bone = 'M31 49L43 50L42 54Q49 57 44 61Q41 63 37 60Q30 64 28 59Q26 55 32 54Z'
  const nail = (x, y, angle = 0) => group('translate(' + x + ' ' + y + ') rotate(' + angle + ')',
    path('M-3 2L-3 -2Q0 -5 3 -2V2Q0 4 -3 2Z', '#ffe58d', '#66722e', 1.5))
  const nails = {
    point: nail(27.5, 10) + nail(11, 33, -40),
    grab: nail(20, 23) + nail(30.5, 18) + nail(41.5, 22),
    open: nail(16, 16, -17) + nail(30, 10) + nail(45, 14, 16) + nail(55, 27, 24)
  }
  const fingers = line(d, '#fff', 5.6) + path(d, paint('skin')) + clip('skin-cut', d,
    fade(.3, path('M10 34Q24 53 57 31L58 42L34 52L16 46Z', '#27854a')) +
    line(creases[mode], ink, 2.5) + nails[mode]) + line(d, ink, 2.8)
  const stitches = group('translate(' + (mode === 'open' ? '34 38' : '32 38') + ') rotate(-24)',
    line('M-7 0H7M-4 -2L-3 2M1 -2L2 2M5 -2L6 2', '#423931', 2.1))
  const art = gradient('skin', ['#effb62', '#abe139', '#4bae5a']) +
    line(cuff, '#fff', 5.5) + line(bone, '#fff', 5.4) +
    path(bone, '#ffeab7', ink, 2.5) + fingers + stitches +
    dot(44, 38, 1.6, '#59952a') + dot(47, 35, 1, '#59952a') +
    path(cuff, '#139683', '#15383b', 2.5)
  switch (state) {
    case 'normal': return pose(art, -39, .92, .98, [27.5, 5], 28, 28)
    case 'point': return pose(art, 0, 1, .94, [27.5, 5])
    case 'open': return pose(art, 0, 1, .94, null)
    case 'grab': return pose(art, -8, 1, .94, null, 32, 30)
  }
}

// Both cookies have a toasted edge under the icing, with small pose-specific expressions.
function cookie(d, icing, details) {
  return line(d, '#fff', 10) + line(d, '#713322', 7.6) +
    line(d, '#ffaa48', 4.3) + path(d, icing) + details
}
function face(state, pumpkin) {
  const ink = pumpkin ? '#60201a' : '#28214a'
  const eye = (x, wink) => wink ? line('M' + (x - 3.4) + ' 0q3 -5 7 0', ink, 2.7) :
    oval(x, 0, 3.8, 4.9, ink) + dot(x - 1.2, -2, 1.35, '#fff')
  const grin = 'M-6 4Q0 6 6 4C6 15 -6 15 -6 4Z'
  const mouth = state === 'grab' ? oval(0, 6, 2.5, 3.5, ink) :
    pumpkin || state === 'open' ? path(grin, ink, ink, 1.3) +
      path('M-3 5H1V8H-3Z', '#fff8c4') + path('M-3 10Q0 8 3 10Q0 13 -3 10', '#ff7879')
      : line('M-4 4Q0 10 4 4', ink, 2.6)
  return oval(-12, 5, 4.1, 2.4, pumpkin ? '#ff6433' : '#ffadaa') +
    oval(12, 5, 4.1, 2.4, pumpkin ? '#ff6433' : '#ffadaa') +
    eye(-9, state === 'grab') + eye(9, state === 'point' || state === 'grab') + mouth
}

function ghost(state) {
  const up = state === 'point', open = state === 'open'
  const rightArm = open ? 'C56 16 64 29 49 35' : 'C57 20 63 38 48 39'
  const leftArm = up ? 'C8 34 8 11 13 7Q18 3 20 17' :
    open ? 'C4 35 4 16 16 23' : 'C4 34 3 11 12 15Q15 16 17 21'
  const d = (up ? 'M20 17' : open ? 'M16 23' : 'M17 21') +
    'C23 3 47 6 48 24' + rightArm +
    'Q47 45 54 48Q57 50 54 52Q46 59 34 54Q21 54 17 36' + leftArm + 'Z'
  const detail = clip('frosting', d, path('M3 20Q10 36 21 33Q27 49 36 45Q50 53 55 47L57 59H13Z', '#b4c9ff') +
    path('M45 29Q52 35 60 25V42H50Q42 38 45 29Z', '#d5e4ff') +
    line('M24 20Q27 15 34 15', '#fff', 4.2))
  const art = gradient('sugar', ['#fff', '#f9fdff', '#d4edff']) +
    cookie(d, paint('sugar'), detail + group('translate(32 28) rotate(-7)', face(state, false)))
  switch (state) {
    case 'normal': return pose(art, -8, .96, 1, [9, 15], 32, 30)
    case 'point': return pose(art, 4, 1, 1, [15, 6], 32, 33)
    case 'open': return pose(art, 0, 1, 1.04, null)
    case 'grab': return pose(art, 11, .89, .85, null)
  }
}

function pumpkin(state) {
  const d = 'M31 17C24 13 13 18 10 26C3 40 12 55 23 53Q32 58 41 53C54 55 61 39 54 25Q47 12 35 17Z'
  const stem = 'M26 20Q32 14 28 8Q33 4 38 8L36 21Z'
  const leaf = 'M30 20Q15 24 12 9Q26 6 30 20Z'
  const grooves = 'M25 18C16 24 15 45 24 52M39 18C48 24 49 45 40 52'
  const art = gradient('squash', ['#ffd542', '#ff9915', '#f55918']) +
    gradient('lobe', ['#ffec6b', '#ffb41f', '#ff7512']) +
    line(leaf + stem, '#fff', 9.8) + line(leaf + stem, '#713322', 7.2) + line(leaf + stem, '#ffab47', 4.2) +
    cookie(d, paint('squash'),
      clip('pumpkin', d, fade(.62, line(d, '#df5512', 5)) +
        oval(32, 35, 13.4, 19.5, paint('lobe')) + line(grooves, '#e46313', 1.7)) +
      line('M14 29Q15 25 18 24M26 24Q28 21 31 21', '#fff494', 2.9) +
      group('translate(32 34)', face(state, true))) +
    path(stem, '#a9662d', '#6d3420', 2.3) +
    path(leaf, '#89ce40', '#45732c', 2.3) + line('M20 14L29 20', '#45732c', 1.7)
  switch (state) {
    case 'normal': return pose(art, -9, .96, .95, [13, 9], 33, 32)
    case 'point': return pose(art, 0, 1, 1, [33, 7])
    case 'open': return pose(art, 7, 1.03, .94, null)
    case 'grab': return pose(art, -4, .93, .8, null)
  }
}

function spider(purple, state) {
  const [ink, light, mid, bottom] = purple
    ? ['#38185c', '#e6b6ff', '#aa69f9', '#7232b2']
    : ['#21192e', '#92869f', '#51495e', '#30283e']
  // Four legs per side, with one extended foreleg as the active tip.
  const left = {
    normal: ['M23 29Q19 15 7 8', 'M20 33Q11 24 6 30', 'M20 38Q9 34 6 42', 'M22 42Q12 44 14 52'],
    point: ['M23 29Q18 20 20 6', 'M20 33Q11 24 6 28', 'M20 38Q9 34 6 42', 'M22 42Q12 44 14 52'],
    open: ['M23 27Q16 15 10 18', 'M20 32Q9 24 6 29', 'M17 39Q10 34 6 42', 'M23 43Q16 44 12 52'],
    grab: ['M24 31Q17 14 11 24', 'M21 34Q10 22 8 35', 'M19 40Q7 34 10 45', 'M22 43Q13 41 19 52']
  }
  const right = state === 'grab' || state === 'open' ? left[state] :
    ['M23 28Q15 15 10 20', 'M20 33Q11 24 6 30', 'M20 38Q9 34 6 42', 'M22 42Q12 44 14 52']
  const mirror = art => group('translate(64 0) scale(-1 1)', art)
  function legs(paths, start, end, rim) {
    return paths.slice(start, end).map(d => rim ? line(d, '#fff', 10.6) :
      line(d, ink, 8.1) + line(d, mid, 3.8) +
        group('translate(0 -1)', line(d, light, 1.45))).join('')
  }
  const pair = (start, end, rim = false) => legs(left[state], start, end, rim) + mirror(legs(right, start, end, rim))
  const eye = x => state === 'grab' ? line('M' + (x - 3) + ' 36q3 -5 6 0', '#fff', 2.6) :
    oval(x, 35, 5.4, 6.8, '#1d112d', ink, 1) + dot(x - 1.5, 32.6, 2.35, '#fff') + dot(x + 1.8, 37.7, 1, '#dabaff')
  const art = gradient('velour', [light, mid, bottom]) +
    pair(0, 4, true) + oval(32, 33, 18, 17.5, '#fff', '#fff', 5.5) +
    pair(0, 3) + oval(32, 33, 18, 17.5, paint('velour'), ink, 2.9) +
    fade(.74, line('M20 26Q24 21 32 21', '#fff', 3.1) + dot(37, 21.5, 1.45, '#fff')) +
    pair(3, 4) + eye(24) + eye(40) +
    oval(20, 42, 2.6, 1.6, '#ff9fba') + oval(44, 42, 2.6, 1.6, '#ff9fba') +
    path('M27 41L30 46L31 42L33 42L34 46L37 41Z', '#fff') + line('M27 41Q32 44 37 41', ink, 1.9)
  switch (state) {
    case 'normal': return pose(art, 0, 1, 1, [6, 7])
    case 'point': return pose(art, 0, 1, 1, [20, 5], 32, 33)
    case 'open': return pose(art, 0, 1, 1.13, null, 32, 29)
    case 'grab': return pose(art, 0, 1, .94, null, 32, 29)
  }
}

module.exports = (id, state) => {
  switch (id) {
    case 'skeleton-hand': return skeleton(state)
    case 'zombie-hand': return zombie(state)
    case 'cookie-ghost': return ghost(state)
    case 'cookie-pumpkin': return pumpkin(state)
    case 'spider-purple': return spider(false, state)
    case 'spider-blue': return spider(true, state)
  }
}
