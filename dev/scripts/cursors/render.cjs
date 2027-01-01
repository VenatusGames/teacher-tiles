// Generate board sprites and picker/shop artwork from the same vector master.
// Run generate-cursor-packs.cjs, build-autumn-cursors.cjs, build-christmas-cursors.cjs
// and build-halloween-cursors.cjs from scripts/ to rebuild all eight collections.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require(process.env.SHARP_MODULE || 'sharp')
const { svg } = require('./drawing.cjs')
const { essentials } = require('./essentials.cjs')
const root = path.resolve(__dirname, '../../assets/cursors')
const states = ['normal', 'point', 'open', 'grab']
const sizes = { color: 24, soft: 24, fluid: 24, halloween: 28 }
const version = 'illustrated-2'

async function write(file, data) {
  const dest = path.join(root, file)
  if (fs.existsSync(dest) && fs.readFileSync(dest).equals(Buffer.from(data))) return
  await fs.promises.mkdir(path.dirname(dest), { recursive: true })
  await fs.promises.writeFile(dest, data)
}

async function render(pack, cursor, draw = (id, state) => essentials(pack, id, state)) {
  const { id } = cursor
  const size = id === 'skeleton-hand' ? 24 : (sizes[pack] || 32)
  cursor.hotspots = {}
  cursor.assetVersion = version
  const poses = new Set()
  for (const state of states) {
    const { art, target } = draw(id, state)
    const name = id + '-' + state
    const source = svg(art)
    const master = await sharp(Buffer.from(source)).png().toBuffer()
    const downsample = width => sharp(master).resize(width, width, { kernel: 'lanczos3' }).png().toBuffer()
    const sprite = await downsample(size)
    const pixel = target.map(n => Math.floor(n * size / 64))
    const alpha = await sharp(sprite).extractChannel('alpha').raw().toBuffer()
    if (!(alpha[pixel[1] * size + pixel[0]] >= 150)) throw Error(name + ' missed click target ' + pixel)
    const edge = await sharp(master).extractChannel('alpha').raw().toBuffer()
    const width = 256
    if (edge.some((v, i) => v > 20 && (i < width || i >= width * (width - 1) || i % width === 0 || i % width === width - 1))) {
      throw Error(name + ' is cropped')
    }
    cursor.hotspots[state] = pixel
    poses.add(sprite.toString('base64'))
    await write((cursor.runtimeDirectory || '') + name + '.png', sprite)
    if (pack === 'color' || pack === 'christmas') await write('display/' + name + '.svg', source)
    if (pack !== 'color') await write(name + '.png', await downsample(size === 32 ? 128 : 32))
    if (pack === 'halloween') await write(name + '-preview.png', master)
    if ((pack === 'soft' || pack === 'fluid') && state === 'normal') await write(id + '-preview.png', master)
  }
  if (poses.size !== states.length) throw Error(id + ' has duplicate poses')
}

// Seasonal catalogs retain their original product IDs and filenames.
async function build(pack, variants, draw) {
  pack.cursors = []
  for (const [id, name, color] of variants) {
    const cursor = { id, name, productId: pack.productId, color, runtimeDirectory: 'runtime/' }
    await render(pack.id, cursor, draw)
    pack.cursors.push(cursor)
  }
  return pack
}

module.exports = { render, build, write }
