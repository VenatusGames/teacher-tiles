// Cursor artwork uses a 64-unit canvas, with the click target in that same space.
const path = (d, fill, stroke = 'none', weight = 0) =>
  '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + weight + '"/>'
const line = (d, color, weight) => path(d, 'none', color, weight)
const oval = (x, y, rx, ry, fill, stroke = 'none', weight = 0) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill +
  '" stroke="' + stroke + '" stroke-width="' + weight + '"/>'
const dot = (x, y, r, fill) => oval(x, y, r, r, fill)
const group = (transform, content) => '<g transform="' + transform + '">' + content + '</g>'
const fade = (opacity, content) => '<g opacity="' + opacity + '">' + content + '</g>'
const clip = (id, d, content) =>
  '<defs><clipPath id="' + id + '">' + path(d, '#000') + '</clipPath></defs>' +
  '<g clip-path="url(#' + id + ')">' + content + '</g>'
const paint = id => 'url(#' + id + ')'
function gradient(id, colors, direction = 'vertical') {
  const end = { vertical: [0, 1], across: [1, 0], diagonal: [.45, 1] }[direction]
  return '<linearGradient id="' + id + '" x2="' + end[0] + '" y2="' + end[1] + '">' +
    colors.map((c, i) => '<stop offset="' + (i / (colors.length - 1)) + '" stop-color="' + c + '"/>').join('') +
    '</linearGradient>'
}

// A fine, light keyline keeps dark contours legible over dark boards.
function edged(d, fill, ink, details = '', weight = 2.8) {
  return line(d, '#fff', weight + 2.9) + path(d, fill) + details + line(d, ink, weight)
}

function pose(art, angle, sx = 1, sy = sx, target = [32, 5], x = 32, y = 32) {
  const a = angle * Math.PI / 180
  const [tx, ty] = target || [32, 32]
  const dx = (tx - 32) * sx, dy = (ty - 32) * sy
  return {
    art: group('translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + sx + ' ' + sy + ') translate(-32 -32)', art),
    target: target ? [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)] : [32, 32]
  }
}

function svg(art) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64" ' +
    'stroke-linejoin="round" stroke-linecap="round">' + art + '</svg>\n'
}

module.exports = { path, line, oval, dot, group, fade, clip, paint, gradient, edged, pose, svg }
