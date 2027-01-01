const { path, line, oval, dot, gradient, paint, group, fade, clip, edged, pose } = require('./drawing.cjs')

// A leaf's veins follow the lobes of its own blade. The cut through the middle
// catches a second color rather than tinting the same outline for every variety.
const leaves = {
  amber: {
    colors: ['#ffdc5a', '#ff9421', '#e65014', '#7b3013'],
    blade: 'M32 4L38 16L44 13L41 28L50 22L51 27L59 26L54 36L57 38L43 44L45 50L32 47L18 50L20 44L6 36L11 34L5 24L15 26L16 21L24 28L21 13L27 16Z',
    spine: 'M32 9Q30 29 32 48',
    veins: 'M31 39L14 30M31 39L50 31M31 27L26 20M31 27L38 20M31 39L24 44M31 39L40 44'
  },
  red: {
    colors: ['#ff9670', '#ff433a', '#bd1939', '#761b31'],
    blade: 'M32 4Q34 10 39 12L38 18L47 15Q48 22 44 28L55 24L52 34L55 36Q52 41 43 42L48 47Q41 52 32 49Q21 53 15 46L20 42Q9 39 8 33L13 32L8 21L21 27L17 14L26 18L25 12Z',
    spine: 'M32 10Q29 27 32 50',
    veins: 'M31 40L16 31M31 40L48 33M31 30L23 21M31 30L42 22M31 45L23 47M31 45L40 46'
  },
  gold: {
    colors: ['#fff58a', '#ffc82d', '#ee8a0b', '#87441a'],
    blade: 'M32 4Q35 12 43 15L42 18L50 21L48 24L54 28L51 31L54 35Q50 48 32 50Q14 48 10 34L13 30L10 26L17 23L15 19L24 17L22 14Q28 11 32 4Z',
    spine: 'M32 11Q28 27 32 50',
    veins: 'M31 42Q22 38 17 33M31 42Q41 38 46 34M30 32L20 25M30 32L43 25M30 23L36 17'
  },
  green: {
    colors: ['#d2f661', '#74ca42', '#129569', '#105639'],
    blade: 'M32 4C37 14 53 19 53 33C53 44 42 51 32 50C17 49 10 39 13 28C16 17 27 13 32 4Z',
    spine: 'M32 11Q26 30 32 50',
    veins: 'M30 41Q21 38 18 32M30 41Q42 38 47 30M29 31Q24 28 22 24M29 31Q38 27 40 22'
  },
  brown: {
    colors: ['#ffd789', '#cd7937', '#99432c', '#582819'],
    blade: 'M32 4C39 4 42 11 38 18C47 11 56 21 44 30C57 25 58 40 44 40C50 48 40 53 32 49C20 54 15 46 21 40C7 40 7 25 20 29C8 22 17 11 26 18C22 10 26 4 32 4Z',
    spine: 'M32 10Q30 31 32 50',
    veins: 'M31 40L17 34M31 40L48 34M31 30L21 22M31 30L43 21'
  }
}

function leaf(slug) {
  const { colors: [sun, mid, shade, ink], blade, spine, veins } = leaves[slug]
  const stem = 'M32 44Q32 54 37 59'
  return gradient('blade', [sun, mid, shade], 'diagonal') +
    line(stem, '#fff', 7) + line(blade, '#fff', 5.4) +
    line(stem, ink, 4.3) + line(stem, mid, 1.4) +
    path(blade, paint('blade')) +
      clip('fold', blade, fade(.23, path(spine + 'L32 60H0V0H32Z', '#fff9bb')) +
        fade(.18, line(blade, sun, 7))) +
      fade(.77, line(veins, ink, 1.8) + line(spine, ink, 2.2)) + line(blade, ink, 2.5)
}

// Hand-poured bands curve up at the edges, continuing the light across all three.
const sweets = {
  classic:   ['#ffb22d', '#ff7015', '#ffea59', '#ffb31b', '#853414'],
  chocolate: ['#ffb74e', '#f67429', '#a45b3d', '#653427', '#4a211e'],
  berry:     ['#d9a3ff', '#ac55e3', '#ffaccc', '#ff5f9d', '#6d2b70'],
  apple:     ['#bcf463', '#68bd35', '#fff17c', '#ffbf33', '#496225']
}
function corn(slug) {
  const [top, middle, base, low, ink] = sweets[slug]
  const d = 'M25 10Q27 5 32 5T39 10L54 44Q59 56 46 58Q32 60 18 58Q5 56 10 44Z'
  const bands = path('M17 20Q32 24 47 20L61 62H3Z', paint('center')) +
    path('M9 38Q32 44 55 38L60 62H4Z', paint('base')) +
    fade(.21, path('M34 4Q45 24 47 45Q49 53 37 54Q19 56 7 49V62H58V2Z', ink)) +
    fade(.8, line('M30 11L27 17M24.5 24L20 35', '#fff', 3.6) + dot(16, 46, 2.5, '#fff'))
  return gradient('cream', ['#fff', '#fff0cf']) + gradient('center', [top, middle], 'diagonal') +
    gradient('base', [base, low], 'diagonal') +
    edged(d, paint('cream'), ink, clip('bands', d, bands))
}

function wheat(open) {
  const ink = '#874417'
  let art = gradient('grain', ['#fff493', '#ffca3a', '#ef8120'], 'diagonal') +
    gradient('husk', ['#c2da59', '#67a345']) +
    edged('M30 32L34 32L34 58Q32 62 30 58Z', '#ffbf30', ink, '', 2.2)
  const kernel = 'M32 3C25 10 24 15 32 19C40 15 39 10 32 3Z'
  art += edged(kernel, paint('grain'), ink, line('M32 8L30 12', '#ffffc4', 1.8), 2.2)
  const side = 'M32 26C23 26 19 21 19 11C29 13 33 18 32 26Z'
  const grain = path(side, paint('grain'), ink, 2.2) + line('M23 16L25 20', '#fff6a6', 2)
  const pair = grain + group('translate(64 0) scale(-1 1)', grain)
  const husk = 'M31 53Q16 54 12 36Q26 40 31 53ZM33 54Q47 54 53 34Q38 38 33 54Z'
  let rim = line(husk, '#fff', 5.3)
  for (let row = 0; row < 4; row++) {
    const scale = [1, 1.18, 1.17, .96][row] * (open ? 1.17 : 1)
    const position = 'translate(32 ' + row * 8 + ') scale(' + scale + ' 1) translate(-32 0)'
    const halo = line(side, '#fff', 4.8)
    rim += group(position, halo + group('translate(64 0) scale(-1 1)', halo))
    art += group(position, pair)
  }
  return rim + art + path(husk, paint('husk'), '#456027', 2.4)
}

function carrot() {
  const body = 'M29 6Q32 2 35 6C40 14 49 30 47 39C45 51 19 51 17 39C15 30 24 13 29 6Z'
  const greens = 'M26 43C16 42 10 48 17 53C15 59 22 61 27 56C29 63 36 62 37 56C45 62 50 56 47 52C53 46 44 41 38 43Z'
  return gradient('leaf', ['#43a833', '#c6ed56']) +
    gradient('root', ['#ffca46', '#ff8a15', '#ff6019'], 'across') +
    edged(greens, paint('leaf'), '#30622a', line('M32 47L32 54M27 46L22 51M37 46L42 51', '#43802e', 2.2), 2.5) +
    path(body, paint('root'), '#893612', 2.7) +
    clip('cuts', body, line('M22 18L29 20M44 25L36 26M16 32L27 34M48 38L40 39', '#c44812', 2.5) +
      fade(.76, line('M26 25L24 29M23 38Q24 41 27 41', '#fff5a5', 3)))
}

function stick(state) {
  const d = 'M28 7C28 3 36 3 36 7L37 29L47 21L51 23L44 34L37 38L38 56Q34 62 27 58L28 31L17 22L15 13L21 14L28 22Z'
  const sprout = 'M38 31C36 20 42 14 53 13C53 25 47 31 38 31Z'
  const tilt = 'rotate(' + (state === 'open' ? -26 : state === 'grab' ? 18 : 0) + ' 38 31)'
  return group(tilt, line(sprout, '#fff', 5.3)) + gradient('bark', ['#f6c170', '#be713e', '#8f492f'], 'across') +
    gradient('leaf', ['#c8ed63', '#54a941']) +
    edged(d, paint('bark'), '#5f311e', line('M32 17V12M32 35L31 46M20 19L23 23', '#ffe1a0', 2) +
      line('M36 49L34 53M29 29L33 30', '#864128', 2.2)) +
    oval(32, 7, 4, 2.4, '#ffdc99', '#5f311e', 2.1) +
    group(tilt,
      path(sprout, paint('leaf'), '#33592e', 2.4) + line('M39 30L46 22', '#33592e', 2))
}

function autumn(id, state) {
  const slug = id.split('-').pop()
  const art = id.startsWith('leaf-') ? leaf(slug) : id.startsWith('candy-corn-') ? corn(slug)
    : slug === 'wheat' ? wheat(state === 'open') : slug === 'carrot' ? carrot() : stick(state)
  const tip = [32, slug === 'celery' ? 7 : 5]
  const center = [32, 32]
  switch (state) {
    case 'normal': return slug === 'celery' ? pose(art, -42, 1, 1.04, tip, 32, 32) : pose(art, -42, 1, 1.03, tip, 29, 29)
    case 'point': return pose(art, 0, 1, 1, tip)
    case 'open': return pose(art, 17, 1.03, .98, center)
    case 'grab': return pose(art, -23, .79, .82, center)
  }
}

module.exports = autumn
