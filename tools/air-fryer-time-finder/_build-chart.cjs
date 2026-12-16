// From this directory run node _build-chart.cjs after a data or review change.
// Use node _build-chart.cjs --check to verify the committed HTML without writing.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const file = path.join(__dirname, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const start = '<!-- BEGIN GENERATED AIR FRYER TABLES -->';
const end = '<!-- END GENERATED AIR FRYER TABLES -->';
assert.equal(html.split(start).length, 2);
assert.equal(html.split(end).length, 2);
assert(html.indexOf(start) < html.indexOf(end));

// Use the same local scripts and review filters as the live finder.
global.window = {};
let offset = 0;
for (const script of ['data.js', 'expanded-data.js', 'supplemental-data.js', 'reviewed-metadata.js']) {
  const pos = html.indexOf('<script src="' + script + '?');
  assert(pos > offset, 'Check finder script order: ' + script);
  offset = pos;
  require('./' + script);
}
const foods = window.AKS_AIR_FRYER_DATA;
delete global.window;
assert(foods.length > 0);
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const categories = [...new Set(foods.map(f => f.category))].sort((a,b) => a.localeCompare(b,'en'));
const lines = [start];
const ids = new Set();
for (const category of categories) {
  const items = foods.filter(f => f.category === category).sort((a,b) => a.name.localeCompare(b.name,'en'));
  const id = 'air-' + category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  assert(!ids.has(id));
  ids.add(id);
  lines.push('<details id="' + id + '">', '<summary>' + esc(category) + ' (' + items.length + ')</summary>',
    '<table><caption>' + esc(category) + ' · Air fryer estimates</caption>',
    '<thead><tr><th scope="col">Food and preparation</th><th scope="col">Setting and time</th></tr></thead>', '<tbody>');
  for (const f of items) {
    assert(f.name && f.portion && f.minutes && !f.auditFlag);
    const name = f.category === 'Poultry' && /^(Breast|Thighs|Wings|Tenders|Drumsticks|Legs)/.test(f.name)
      ? 'Chicken ' + f.name.toLowerCase() : f.name;
    const maxCrisp = f.cookingMode === 'Max Crisp';
    assert(maxCrisp || Number.isFinite(f.fahrenheit));
    const setting = maxCrisp ? 'Max Crisp' : f.fahrenheit + '°F / ' + Math.round((f.fahrenheit - 32) * 5 / 9) + '°C';
    const model = [f.appliance, f.cookingMode && f.cookingMode + ' mode'].filter(Boolean).join(' · ');
    const notes = [model, f.sourceContext, f.safeTemp && 'Safe doneness: ' + f.safeTemp, f.note]
      .filter(Boolean).map(s => '<span>' + esc(s) + '</span>').join('');
    lines.push('<tr><th scope="row">' + esc(name) + '<span>' + esc(f.portion) + '</span>' + notes +
      '</th><td>' + setting + '<strong>' + esc(f.minutes) + ' min</strong></td></tr>');
  }
  lines.push('</tbody></table>', '<a href="#air-chart">Back to categories</a>', '</details>');
}
lines.push(end);
const updated = html.slice(0, html.indexOf(start)) + lines.join('\n') + html.slice(html.indexOf(end) + end.length);
if (process.argv.includes('--check')) {
  assert(updated === html, 'Regenerate index.html with node _build-chart.cjs');
} else if (updated !== html) {
  fs.writeFileSync(file, updated);
}
console.log(foods.length + ' preparations across ' + categories.length + ' categories');
