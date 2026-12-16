// Run node _build-chart.cjs after updating data.js. Use --check for a read-only test.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const file = path.join(__dirname, 'index.html');
const html = fs.readFileSync(file, 'utf8');
const start = '<!-- BEGIN GENERATED INSTANT POT TABLES -->';
const end = '<!-- END GENERATED INSTANT POT TABLES -->';
assert.equal(html.split(start).length, 2);
assert.equal(html.split(end).length, 2);
assert(html.indexOf(start) < html.indexOf(end));

// Parse the two JSON literals used by the finder without evaluating JavaScript.
const raw = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8');
const literals = raw.match(/^\s*window\.AKS_IPT_SOURCES\s*=\s*(\{.*?\})\s*;\s*window\.AKS_IPT_DATA\s*=\s*(\[.*\])\s*;\s*$/s);
assert(literals, 'Check the input format in data.js');
const sources = JSON.parse(literals[1]);
const foods = JSON.parse(literals[2]);
assert(foods.length > 0);
const hosts = new Set(['www.instantpot.nl','instantpot.com','www.accessibility.extension.msstate.edu']);
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const categories = [...new Set(foods.map(f => f.category))].sort();
const lines = [start];
const ids = new Set();
for (const category of categories) {
  const rows = foods.filter(f => f.category === category)
    .sort((a,b) => a.food.localeCompare(b.food,'en') || a.prep.localeCompare(b.prep,'en'));
  const id = 'ip-' + category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  assert(!ids.has(id));
  ids.add(id);
  lines.push('<details id="' + id + '">', '<summary>' + esc(category) + ' (' + rows.length + ')</summary>');
  const letters = new Map();
  if (rows.length > 40) {
    for (const row of rows) {
      const letter = row.food[0].toUpperCase();
      assert(/^[A-Z]$/.test(letter));
      if (!letters.has(letter)) letters.set(letter, row);
    }
    lines.push('<nav aria-label="Jump to ' + esc(category) + ' by first letter">');
    for (const letter of letters.keys()) lines.push('<a href="#' + id + '-' + letter + '">' + letter + '</a>');
    lines.push('</nav>');
  }
  lines.push('<table><caption>' + esc(category) + ' · Estimated time at pressure</caption>',
    '<thead><tr><th scope="col">Food and preparation</th><th scope="col">Time, pressure and release</th></tr></thead>', '<tbody>');
  for (const f of rows) {
    assert([f.food,f.prep,f.time,f.pressure,f.release,f.note].every(v => typeof v === 'string' && v.trim()));
    const url = new URL(sources[f.source]);
    assert(url.protocol === 'https:' && hosts.has(url.host) && !url.username && !url.password);
    const time = f.time.includes('/') ? f.time : f.time + ' min';
    const letter = f.food[0].toUpperCase();
    const anchor = letters.get(letter) === f ? ' id="' + id + '-' + letter + '"' : '';
    lines.push('<tr' + anchor + '><th scope="row">' + esc(f.food) + '<span>' + esc(f.prep) +
      '</span><span>' + esc(f.note) + '</span><a href="' + esc(url.href) +
      '" target="_blank" rel="noopener noreferrer">Time reference ↗</a></th><td><strong>' + esc(time) +
      '</strong><span>' + esc(f.pressure) + ' pressure</span>' + esc(f.release) + '</td></tr>');
  }
  lines.push('</tbody></table>', '<a href="#ip-chart">Back to categories</a>', '</details>');
}
lines.push(end);
const updated = html.slice(0,html.indexOf(start)) + lines.join('\n') + html.slice(html.indexOf(end) + end.length);
if (process.argv.includes('--check')) {
  assert(updated === html, 'Regenerate index.html using node _build-chart.cjs');
} else if (updated !== html) {
  fs.writeFileSync(file,updated);
}
console.log(foods.length + ' preparations across ' + categories.length + ' categories');
