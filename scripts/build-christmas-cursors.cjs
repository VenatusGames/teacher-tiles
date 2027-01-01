const { build, write } = require('./cursors/render.cjs')
const draw = require('./cursors/christmas.cjs')

async function main() {
  const pack = await build({
    id: 'christmas', name: 'Christmas Cursors', productId: 'cursor-christmas-pack', price: 350, holiday: 'christmas'
  }, [
    ['christmas-candy-cane', 'Candy Cane', '#dc3041'],
    ['christmas-santa-glove', 'Santa Glove', '#ef3c3b'],
    ['christmas-christmas-tree', 'Christmas Tree', '#397731']
  ], draw)
  await write('christmas-pack.js', '// Christmas pointer artwork and four interaction poses per cursor.\n' +
    'window.TeacherTilesCursorPacks.push(' + JSON.stringify(pack, null, 2) + ');\n')
}

main().catch(e => { console.error(e); process.exitCode = 1 })
