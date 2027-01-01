const { path, line, dot, fade, clip, gradient, paint, edged } = require('./drawing.cjs')

const { hands, creases, highlights } = require('./hands.cjs')

const arrows = {
  color: 'M11 4L55 35L34 35L44 54L33 60L23 40L10 53Z',
  soft: 'M7 11C6 5 10 3 15 6L55 28C61 31 60 37 54 39L35 43L23 58C20 62 15 60 14 55Z',
  fluid: 'M7 9Q6 3 12 5C31 12 49 22 57 32Q62 39 53 40C36 42 35 45 25 57Q19 64 17 55C14 39 12 21 7 9Z'
}
// Top light, body, shaded edge, outline.
const colors = {
  blue:   ['#65cdff', '#178cff', '#1653da', '#102d61'],
  red:    ['#ff9882', '#ff4e54', '#dc2143', '#631537'],
  green:  ['#cdff80', '#85df49', '#36b864', '#18462f'],
  purple: ['#f2b5ff', '#cf78ff', '#9041ee', '#411d70'],
  gold:   ['#fff097', '#ffbf3f', '#f58a20', '#66361b'],
  lavender: ['#f3eaff', '#ccbbef', '#a294d5', '#524372'],
  rose:     ['#fff0ee', '#f6b5c4', '#df869f', '#834358'],
  sage:     ['#ecffeb', '#a8dcc4', '#6fb29f', '#355f5a'],
  slate:    ['#e5f5ff', '#a3bfd8', '#7799be', '#354a69'],
  sand:     ['#fff3df', '#eac89e', '#c89d78', '#755039']
}
const fluids = {
  mango:  ['#fff277', '#ffb52e', '#ff6c21', '#ed3059', '#80213b'],
  berry:  ['#ffc27f', '#ff7391', '#f02a88', '#b226c8', '#681761'],
  ocean:  ['#89ffdf', '#23e2ec', '#168efa', '#3b3ed6', '#103879'],
  lime:   ['#faff7a', '#bbf637', '#39d868', '#00a899', '#115747'],
  violet: ['#ff9cfa', '#c879ff', '#8b50f4', '#4623d7', '#38196d']
}

function liquid(slug, d, normal) {
  const [light, mid, deep, base, ink] = fluids[slug]
  const wave = normal
    ? 'M0 41C20 40 19 12 52 24Q64 29 68 33V68H0Z'
    : 'M0 32C21 46 31 11 67 22V68H0Z'
  const ribbon = normal
    ? 'M8 50C33 40 20 19 62 31C34 28 37 53 8 50Z'
    : 'M0 46C28 58 36 16 65 32C38 28 41 63 0 46Z'
  const body = gradient('light', [light, mid], 'diagonal') + gradient('wave', [mid, deep, base]) +
    gradient('current', [light, mid], 'across')
  const detail = path(wave, paint('wave')) + fade(.85, path(ribbon, paint('current'))) +
    fade(.55, line(normal ? 'M12 38C27 33 28 12 59 27' : 'M0 32C21 46 31 11 67 22', '#fff', 1.7)) +
    fade(.5, line('M8 57Q29 66 45 48T69 39', light, 2.6))
  return [body, paint('light'), ink, clip('glass', d, detail)]
}

function essentials(pack, id, state) {
  const normal = state === 'normal', slug = id.split('-').pop()
  const d = normal ? arrows[pack] : hands[state]
  let defs, fill, ink, detail
  if (pack === 'fluid') {
    ;[defs, fill, ink, detail] = liquid(slug, d, normal)
  } else {
    const [top, mid, bottom, edge] = colors[slug]
    defs = gradient('body', [top, mid, bottom], 'diagonal')
    fill = paint('body')
    ink = edge
    const shading = normal && pack === 'color'
      ? 'M9 54L23 34L35 54L41 51L47 58L31 66L21 44ZM31 30L56 29V36H34Z'
      : normal ? 'M12 47Q17 55 23 48Q31 38 44 36Q56 34 58 30L65 51L14 66Z'
        : 'M2 36L23 52Q27 55 36 54L44 53Q56 51 61 32V64H2Z'
    detail = clip('shade', d, fade(.34, path(shading, edge)))
  }
  const shine = normal ? {
    color: 'M15 34V12L35 26',
    soft: 'M15 26L13 13Q13 11 16 13L31 21',
    fluid: 'M13 10Q24 14 30 18'
  }[pack] : highlights[state]
  detail += fade(pack === 'soft' ? .83 : .64, line(shine, '#fff', pack === 'soft' ? 3.4 : 2.6))
  if (normal && pack === 'fluid') detail += dot(34, 20, 1.4, '#fff')
  if (!normal) detail += line(creases[state], ink, 2.75)
  const art = defs + edged(d, fill, ink, detail, pack === 'color' ? 3.3 : 2.85)
  return { art, target: normal ? [pack === 'color' ? 11 : 9, 5] : state === 'point' ? [27.5, 5] : [32, 32] }
}

module.exports = { essentials }
