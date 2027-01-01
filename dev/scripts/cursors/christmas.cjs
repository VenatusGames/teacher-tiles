const { path, line, dot, group, fade, gradient, paint, clip, edged, pose } = require('./drawing.cjs')
const { hands, creases, highlights } = require('./hands.cjs')

function cane(state) {
  const body = 'M16 10A6 6 0 0 1 28 10V40A8 8 0 0 0 44 40V36A6 6 0 0 1 56 36V40A20 20 0 0 1 16 40Z'
  const stripes = 'M14 13L30 6V14L14 21ZM14 28L30 21V29L14 36ZM14 43L29 35L30 42L16 51Z' +
    'M20 57L31 44L37 47L30 63ZM41 62L38 46L44 42L51 56ZM43 39L58 46V37L43 31Z'
  const ink = '#761930'
  const art = gradient('sugar', ['#ff6970', '#ef1b3d', '#c01138'], 'diagonal') +
    edged(body, '#fff9eb', ink, clip('sugar-stick', body,
      path(stripes, paint('sugar')) +
      fade(.23, path('M25 3V41A11 11 0 0 0 47 41V29H43V43H30V3ZM12 37C23 67 55 60 53 29H61V65H12Z', '#730830')) +
      fade(.81, line('M19.5 11V36M20 42Q21 48 25 51M49 35L49 38', '#fff', 2.4) + dot(29, 54, 1.6, '#fff'))), 2.55)
  // Anchor drags on the shaft itself. The middle of the crook is transparent.
  switch (state) {
    case 'normal': return pose(art, -31, 1, 1.14, [22, 5], 32, 27)
    case 'point': return pose(art, 0, 1, 1, [22, 5], 27)
    case 'open': return pose(art, 12, 1.08, .90, [22, 32], 29, 31)
    case 'grab': return pose(art, -17, .82, .81, [22, 32])
  }
}

function glove(state) {
  const hand = state === 'normal' ? 'point' : state
  const cuff = 'M24 48Q26 44 31 46Q36 43 41 46Q46 44 49 48Q55 48 54 54Q55 60 48 60Q43 63 39 60Q34 63 29 60Q22 61 22 57Q17 51 24 48Z'
  const ink = '#6f192d', shape = hands[hand]
  const detail = fade(.35, path('M6 33Q27 58 61 28L54 59H20Z', '#940530')) +
    fade(.72, line(highlights[hand], '#ffb6a0', 2.65)) + line(creases[hand], ink, 2.7)
  const art = gradient('velvet', ['#ff6249', '#f82c35', '#b50c30']) +
    gradient('fur', ['#fff', '#fff9e9', '#acc2eb']) +
    line(cuff, '#fff', 5.5) +
    edged(shape, paint('velvet'), ink, clip('mitt', shape, detail)) +
    path(cuff, paint('fur'), '#552839', 2.6) + fade(.55, line('M24 54Q25 50 29 51M42 49L45 50', '#fff', 2.5))
  switch (state) {
    case 'normal': return pose(art, -39, .91, 1, [27, 5], 29, 28)
    case 'point': return pose(art, 0, .99, .96, [27, 5], 31, 32)
    case 'open': return pose(art, 0, .99, .96, [32, 32])
    case 'grab': return pose(art, 0, 1, 1, null, 32, 29)
  }
}

function evergreen(state) {
  const pine = '#103f39'
  const tree = 'M32 4Q36 14 47 25L40 25L52 38L45 38L56 51Q32 55 8 51L19 38H12L24 25H17Q28 14 32 4Z'
  const trunk = 'M27 49H37V57Q37 60 34 60H30Q27 60 27 57Z'
  const bow = 'M31 51Q19 42 21 53Q20 60 31 55H33Q45 60 43 53Q45 42 33 51Z'
  const ornament = (x, y, r, red) =>
    dot(x, y + .9, r + .8, pine) + dot(x, y, r, paint(red ? 'berry' : 'gold')) +
    dot(x - r * .32, y - r * .34, r * .3, '#fffce5')
  const art = gradient('branches', ['#80d33c', '#22ab61', '#067658']) +
    gradient('berry', ['#ff8c60', '#ff302d', '#b61130']) + gradient('gold', ['#fff08a', '#ffb620']) +
    line(bow, '#fff', 5.4) + line(tree, '#fff', 5.5) + line(trunk, '#fff', 5.4) +
    path(trunk, '#ae633b', '#582b23', 2.5) + path(tree, paint('branches'), pine, 2.7) +
    path('M21 24L39 24L43 29Q32 26 21 29ZM16 37L44 36L47 42Q32 39 16 42Z', '#0a694b') +
    line('M26 20L31 13M20 33L24 29M16 47L21 41', '#a3ee70', 2.4) +
    line('M38 18Q36 26 23 28M38 26Q34 35 20 37M45 34Q38 46 17 47', '#ffe16a', 2) +
    ornament(31, 21, 3.4, true) + ornament(38, 31, 3.1, false) + ornament(24, 35, 3.8, true) +
    ornament(42, 43, 4.3, true) + ornament(18, 45, 2.5, false) +
    path(bow, paint('berry'), '#72132a', 2) + dot(32, 53, 3.6, '#a81a25') + dot(32, 52, 2.2, '#ff5743')
  switch (state) {
    case 'normal': return pose(art, -41, .94, 1.09, [32, 5], 27, 28)
    case 'point': return pose(art, 0)
    case 'open': return pose(art, 9, 1.06, .92, [32, 32])
    case 'grab': return pose(art, -12, .82, .78, [32, 32])
  }
}

module.exports = (id, state) => {
  if (id === 'christmas-candy-cane') return cane(state)
  if (id === 'christmas-santa-glove') return glove(state)
  return evergreen(state)
}
