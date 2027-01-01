const assert = require('node:assert/strict');
const fs = require('node:fs');

const picker = fs.readFileSync('tiles/shared/collection-picker.js', 'utf8');
const pickerCss = fs.readFileSync('tiles/shared/theme-picker.css', 'utf8');
const animatedCss = fs.readFileSync('tiles/shared/animated-themes.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

for (const asset of ['underwater-ocean.png', 'rainy-window.png']) {
  const path = `assets/themes/previews/${asset}`;
  const bytes = fs.readFileSync(path);
  assert(bytes.length > 1000, `${path} must contain real preview artwork`);
  assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG', `${path} must be a PNG`);
  assert(animatedCss.includes(`previews/${asset}`), `${asset} must be used by animated theme preview CSS`);
}

assert(animatedCss.includes("url('../../assets/themes/underwater-ocean.svg')"), 'underwater SVG remains as a fallback');
assert(animatedCss.includes("url('../../assets/themes/rainy-window.svg')"), 'rainy-window SVG remains as a fallback');
assert(picker.includes('use.dataset.entitlement=item.product'), 'preview carries the pack entitlement');
assert(picker.includes('theme-picker-lock')&&pickerCss.includes('.theme-picker-lock'), 'gallery renders a lock');
assert(picker.includes('if(!canUse(item)){requestAccess(use);return}'), 'locked variations use the purchase flow');
assert(picker.includes('()=>preview(item)'), 'locked variations remain browsable');
assert(html.includes('theme-picker.css'), 'theme picker CSS must be included');
assert(html.includes('animated-themes.css'), 'animated theme CSS must be included');
assert(html.includes('theme-picker.js'), 'theme picker JS must be included');
assert(html.includes('tiles/lesson-planner/index.js'), 'lesson planner JS must be included');
assert(html.includes('firebase-auth.js'), 'Firebase auth JS must be included');

console.log('Theme packs: raster+SVG preview fallback, pack-level locking, purchase routing, and asset inclusion passed');
