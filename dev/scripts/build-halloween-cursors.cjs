const { build, write } = require('./cursors/render.cjs')
const draw = require('./cursors/halloween.cjs')

async function main() {
  // Existing entitlements and saved selections use these legacy IDs.
  const pack = await build({
    id: 'halloween', name: 'Halloween Cursors', productId: 'cursor-halloween-pack', price: 250, holiday: 'halloween'
  }, [
    ['skeleton-hand', 'Skeleton Hand', '#eeeef1'],
    ['zombie-hand', 'Zombie Hand', '#9bce38'],
    ['cookie-ghost', 'Ghost Cookie', '#d8f3ff'],
    ['cookie-pumpkin', 'Pumpkin Cookie', '#ffac26'],
    ['spider-purple', 'Black Spider', '#45404e'],
    ['spider-blue', 'Purple Spider', '#9562c8']
  ], draw)
  await write('halloween-packs.js', '// Seasonal cursor pack extends the generated base catalog.\n' +
    'window.TeacherTilesCursorPacks.push(' + JSON.stringify(pack) + ');\n')
}

main().catch(e => { console.error(e); process.exitCode = 1 })
