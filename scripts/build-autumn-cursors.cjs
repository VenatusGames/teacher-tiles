const { build, write } = require('./cursors/render.cjs')
const draw = require('./cursors/autumn.cjs')

async function main() {
  const packs = [
    await build({ id: 'leaf', name: 'Leaf Cursors', productId: 'cursor-leaf-pack', price: 350 }, [
      ['leaf-amber', 'Amber', '#ed922f'],
      ['leaf-red', 'Crimson', '#c65a35'],
      ['leaf-gold', 'Golden', '#e8b949'],
      ['leaf-green', 'Green', '#8da552'],
      ['leaf-brown', 'Brown', '#b57b4e']
    ], draw),
    await build({ id: 'candy-corn', name: 'Candy Corn Cursors', holiday: 'thanksgiving', productId: 'cursor-candy-corn-pack', price: 350 }, [
      ['candy-corn-classic', 'Classic', '#ff8a19'],
      ['candy-corn-chocolate', 'Chocolate', '#e89545'],
      ['candy-corn-berry', 'Berry', '#c283c8'],
      ['candy-corn-apple', 'Apple', '#97c95b']
    ], draw),
    await build({ id: 'veggie', name: 'Farm Items', productId: 'cursor-veggie-pack', price: 350 }, [
      ['veggie-wheat', 'Wheat', '#edbc62'],
      ['veggie-carrot', 'Carrot', '#f28b36'],
      ['veggie-celery', 'Stick', '#a67546']
    ], draw)
  ]
  await write('autumn-packs.js', '// Each pack includes normal, pointing, open and grabbing sprites.\n' +
    'window.TeacherTilesCursorPacks.push(...' + JSON.stringify(packs) + ');\n')
}

main().catch(e => { console.error(e); process.exitCode = 1 })
