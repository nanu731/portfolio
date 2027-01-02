import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const retired = JSON.parse(read('src/data/knicks-retired.json'));
assert.deepEqual(retired, ['PD05','PD08','PD10','PD105','TS04','G09','C04']);
const active = ({id}) => !retired.includes(id);
const priorities = JSON.parse(read('src/data/knicks-priorities.json')).filter(active);
const studies = JSON.parse(read('src/data/knicks.json')).filter(active);
const site = 'https://www.nslanalytics.com';
const hub = read('dist/knicks/index.html');
const sitemap = read('dist/sitemap-0.xml');
const home = read('dist/index.html');
const ids = ['000', ...['PD', 'TS'].flatMap(prefix =>
  Array.from({length: 15}, (_, i) => prefix + String(i + 1).padStart(2, '0')))].filter(id => active({id}));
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
  assert.equal(hub.split('data-entry="' + id + '"').length, 2, path);
  const study = studies.find(s => s.id === id);
  for (const field of ['question', ...(id === '000' ? ['action'] : []), 'finding', 'challenge', 'next', 'method', 'uncertainty']) {
    assert.ok(hub.includes(study[field].replaceAll('&', '&amp;').replaceAll('<', '&lt;')), 'inline ' + id + ' ' + field);
    assert.ok(study[field] && html.includes(study[field].replaceAll('&', '&amp;').replaceAll('<', '&lt;')), id + ' ' + field);
  }
  if (id !== '000') assert.ok(html.includes('href="/knicks/#' + (id.startsWith('PD') ? 'players' : 'team') + '"'));
}
console.log('Verified Knicks hub, 26 studies plus methods, both listings, content, metadata and return links.');
for (const id of ids.filter(id => id !== '000')) {
  const page = read('dist/knicks/' + id.toLowerCase() + '/index.html');
  const controls = [...page.matchAll(/aria-controls="(view-\d+)"/g)];
  assert.ok(controls.length >= 2 && controls.length <= 3, id);
  for (const [index, [, target]] of controls.entries()) {
    assert.equal(target, 'view-' + index);
    assert.ok(page.includes('id="' + target + '"'));
  }
}

const reports = ['priorities', 'robinson', 'shot-selection', 'replays'].map(key => {
  const route = '/knicks/' + key + '/';
  assert.ok(hub.includes('id="' + (key === 'priorities' ? 'ranking' : key) + '"'));
  const html = read('dist' + route + 'index.html');
  assert.doesNotMatch(html, /private|file:\/\/|Research\/Data|\.csv|\.md"|\.json"/i);
  const anchors = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(anchors).size, anchors.length, route);
  for (const [, path, hash] of html.matchAll(/href="(\/knicks\/[^"#]*)(?:#([^"]+))?"/g)) {
    const target = read('dist' + path + 'index.html');
    if (hash) assert.ok(target.includes('id="' + hash + '"'), path + hash);
  }
  return html;
});
const [board, , choices, replays] = reports;
for (const track of ['PD', 'TS']) {
  const ranks = [...board.matchAll(/data-track="(PD|TS)" data-n="(\d+)"/g)]
    .filter(m => m[1] === track).map(m => Number(m[2]));
  assert.deepEqual(ranks, Array.from({length:track === 'PD' ? 24 : 22}, (_, i) => i + 1));
}
for (const phrase of ['Observed evidence', 'Possible practice test', 'Equal weights']) {
  assert.equal(board.split(phrase).length - 1, 46);
}
for (const marker of ['rebounds','shots']) assert.ok(hub.includes('data-coverage="'+marker+'"'));
assert.equal(choices.split('scope="row"').length - 1, 17);
assert.equal(replays.split('www.courtsketch.com/tracking').length - 1, 11);
assert.equal(replays.split('www.nba.com/watch/video/2026-finals-game-').length - 1, 5);
console.log('Verified ranked tests, shooter coverage, replay counts and research links.');

const entries = [...hub.matchAll(/data-entry="([^"]+)"/g)].map(m => m[1]);
assert.equal(entries.length, 59);
assert.equal(new Set(entries).size, 59);
assert.doesNotMatch(hub, /href="\/knicks\/[^"]/);
const anchors = [...hub.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(anchors).size, anchors.length);
for (const [, target] of hub.matchAll(/(?:aria-controls="|href="#)([^"]+)"/g)) {
  assert.ok(anchors.includes(target), target);
}
for (const id of retired) {
  assert.ok(!entries.includes(id) && !board.includes('id="'+id+'"') && !hub.includes('data-comparison="'+id+'"'), id);
  assert.ok(!sitemap.includes('/knicks/'+id.toLowerCase()+'/'));
}
for (const rank of priorities) {
  assert.ok(entries.includes(rank.id));
  for (const field of ['title','trial','evidence','limit','grades']) {
    assert.ok(hub.includes(rank[field].replaceAll('&', '&amp;').replaceAll('<','&lt;')), rank.id + field);
  }
}
assert.equal(hub.split('scope="row"').length - 1, 17);
assert.equal(hub.split('www.courtsketch.com/tracking').length - 1, 11);
assert.equal(hub.split('www.nba.com/watch/video/2026-finals-game-').length - 1, 5);
assert.equal([...hub.matchAll(/aria-controls="\w+-view-\d+"/g)].length,58);
console.log('Verified 54 unique inline studies, 5 reports and methods, 58 comparisons and all local fragments.');

const chartLinks = [...hub.matchAll(/id="comparison-(\d+)" href="#(\w+-view-\d+)"/g)];
assert.equal(chartLinks.length, 58);
assert.equal(new Set(chartLinks.map(m => m[2])).size, 58);
for (const [index, [, rank, target]] of chartLinks.entries()) {
  assert.ok(hub.includes('data-comparison="'+target.split('-view-')[0]+'" data-rank="'+(index+1)+'"'));
  assert.ok(Number(rank)>0);
  const figure = hub.split('id="' + target + '"')[1].split('</figure>')[0];
  assert.ok(figure.includes('href="#comparison-' + rank + '"'), target);
}
console.log('Verified all 58 ranked comparison round trips.');

for (const id of ['question','collection','sort','jump','article-content','results']) {
  assert.ok(anchors.includes(id), 'Quick Find control ' + id);
}
for (const [group,count] of [['players',26],['team',28],['reports',5],['comparisons',58]]) {
  assert.match(hub, new RegExp('<button [^>]*value="' + group + '"[^>]*aria-label="[^"]+ · ' + count + '"'));
}

const decisions = Object.fromEntries(Object.entries(JSON.parse(read('src/data/knicks-decisions.json'))).filter(([id]) => active({id})));
const ranked = priorities.map(row => row.id);
assert.deepEqual(new Set(Object.keys(decisions)),new Set([...ids.slice(1),...ranked,'PPP']));
function checkTakeaway(html, id) {
  const {call, why} = decisions[id];
  const matches = html.split('data-takeaway="'+id+'"');
  assert.equal(matches.length,2,id+' needs one takeaway');
  const block = matches[1].split('</p>')[0];
  for (const text of [call, why]) {
    assert.match(text, /[.!]$/u, id+' needs a decision and a reason');
    assert.doesNotMatch(text, /TODO|TBD|placeholder|[?]/i, id);
    assert.ok(block?.includes(text.replaceAll('&','&amp;').replaceAll('<','&lt;')),id+' takeaway');
  }
  assert.notEqual(call,why,id);
}
for (const [id,{views}] of Object.entries(decisions)) {
  checkTakeaway(hub.split('data-entry="'+id+'"')[1].split('</li>')[0],id);
  if (ranked.includes(id)) checkTakeaway(board.split('id="'+id+'"')[1],id);
  if (ids.includes(id)) checkTakeaway(read('dist/knicks/'+id.toLowerCase()+'/index.html'),id);
  for (const [i,line] of views.entries()) {
    const figure = hub.split('id="'+id+'-view-'+i+'"')[1]?.split('</figure>')[0];
    assert.ok(line && figure?.includes(line),id+' view '+i);
  }
}
assert.equal(hub.split('class="decision"').length-1,58);
assert.equal(hub.split('Changing one outcome in one group').length-1,5);

const gameChecks = [...hub.matchAll(/data-game-check="(\d+)"/g)];
assert.equal(gameChecks.length, 58);
assert.equal(gameChecks.filter(m => +m[1] > 0).length, 19);
for (const replay of ['j826vYweYfI', '0YYaAhKOv5Q']) {
  assert.ok(replays.includes(replay) && hub.includes(replay));
}
assert.match(hub, /href="#verified"[^>]*>Verified\s*<span[^>]*>0<\/span>/);
assert.match(hub, /href="#exploratory"[^>]*>Exploratory\s*<span[^>]*>54<\/span>/);
assert.ok(hub.includes('Below the evidence standard for changing practice'));
assert.ok(hub.includes('No verified changes yet'));

const model = JSON.parse(read('src/data/knicks-ppp.json'));
assert.equal(model.goals.length, 41);
assert.equal(model.goals[20].covered.filter(Boolean).length, 22);
assert.equal(model.goals[20].wins, 8);
assert.equal(model.goals[20].played, 8);
assert.equal(model.shots.reduce((sum, row) => sum + row.n, 0), 2531);
assert.equal(Object.keys(model.tracking).length, 17);

// Standard charts show two values. Interactive models require actual controls.
const visual = (html,id) => {
  const parts = html.split('data-evidence="'+id+'"');
  assert.equal(parts.length,2,'Missing or duplicate evidence chart for '+id);
  if (id === 'PPP') {
    for (const control of ['goal','player','court','pass','risk','budget']) {
      assert.ok(parts[1].includes('id="'+control+'"'), 'PPP needs '+control);
    }
    assert.match(parts[1], /data-design="model"/);
    return parts[1];
  }
  const chart = parts[1].split('</figure>')[0];
  assert.equal(chart.split('<dt').length-1,2,id);
  assert.equal(chart.split('<dd').length-1,2,id);
  assert.equal(chart.split('<svg').length-1,2,id);
  assert.match(chart, /data-design="(dots|scouting|turnovers|strips|decline|scale)"/,id);
  assert.match(chart, /class="reading-note"[^>]*>[^<]{30,}</,id);
  assert.doesNotMatch(chart,/NaN|Infinity|undefined/);
  return chart;
};
// Require a visual and a takeaway for every study in either collection.
const studyIds = [...hub.matchAll(/<li [^>]*data-entry="([^"]+)"[^>]*data-theme=/g)].map(m => m[1]);
assert.deepEqual(new Set(studyIds), new Set(Object.keys(decisions)));
for (const id of studyIds) {
  const inline = visual(hub.split('data-entry="'+id+'"')[1].split('</li>')[0], id);
  if (ids.includes(id)) assert.equal(visual(read('dist/knicks/'+id.toLowerCase()+'/index.html'),id), inline,id);
  if (board.includes('id="'+id+'"')) assert.equal(visual(board,id), inline,id);
}
const hart = visual(hub,'PD58');
assert.ok(hart.includes('5 of 130') && hart.includes('10 of 354') && hart.includes('Teammate rebounded'));
assert.equal(visual(hub,'PD02').split('<circle').length-1,52);
assert.equal(visual(hub,'PD11').split('<rect').length-1,38);
assert.match(visual(hub,'PD03'),/37\.8%/);
assert.match(visual(hub,'PD01'),/−11\.1 pp/);
assert.match(visual(hub,'TS15'),/0\.1817/);
assert.match(visual(hub,'TS34'),/35,369/);
console.log('Verified the inline evidence charts, original studies and ranked entries.');
