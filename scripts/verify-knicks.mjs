import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const studies = JSON.parse(read('src/data/knicks.json'));
const site = 'https://www.nslanalytics.com';
const hub = read('dist/knicks/index.html');
const sitemap = read('dist/sitemap-0.xml');
const home = read('dist/index.html');
const ids = ['000', ...['PD', 'TS'].flatMap(prefix =>
  Array.from({length: 15}, (_, i) => prefix + String(i + 1).padStart(2, '0')))];
assert.deepEqual(studies.map(study => study.id).sort(), ids);
assert.match(home, /Tennis<\/a>\s*<a [^>]*href="\/knicks\/"[^>]*>Knicks<\/a>/);
for (const html of [home, read('dist/projects/index.html')]) {
  assert.match(html, /<main\b[\s\S]*?href="\/knicks\/"[\s\S]*?<\/main>/);
}
for (const id of ['', ...ids]) {
  const path = '/knicks/' + (id ? id.toLowerCase() + '/' : '');
  const html = read('dist' + path + 'index.html');
  assert.ok(html.includes('rel="canonical" href="' + site + path + '"'), path);
  assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'), path);
  assert.doesNotMatch(html, /noindex|file:\/\/|\/Users\/|Local\/Reports|nanu731\/lekhi-knicks|TODO_/i);
  if (!id) continue;
  assert.equal(hub.split('href="' + path + '"').length, 2, path);
  const study = studies.find(s => s.id === id);
  for (const field of ['question', 'action', 'finding', 'challenge', 'next', 'method', 'uncertainty']) {
    assert.ok(study[field] && html.includes(study[field].replaceAll('&', '&amp;').replaceAll('<', '&lt;')), id + ' ' + field);
  }
  if (id !== '000') assert.ok(html.includes('href="/knicks/#' + (id.startsWith('PD') ? 'players' : 'team') + '"'));
}
console.log('Verified Knicks hub, 31 unique studies, both listings, content, metadata and return links.');
for (const id of ids.filter(id => id !== '000')) {
  const page = read('dist/knicks/' + id.toLowerCase() + '/index.html');
  const controls = [...page.matchAll(/aria-controls="(view-\d+)"/g)];
  assert.ok(controls.length >= 2 && controls.length <= 3, id);
  for (const [index, [, target]] of controls.entries()) {
    assert.equal(target, 'view-' + index);
    assert.ok(page.includes('id="' + target + '"'));
  }
}
