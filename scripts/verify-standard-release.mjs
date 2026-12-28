/** Fail the production build if a reviewed asset or inline CSP hash has drifted. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..');
const manifest = JSON.parse(await readFile(join(root, 'src/prepared-projects/manifest.json'), 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cspHash = code => `sha256-${createHash('sha256').update(code).digest('base64')}`;
const sorted = values => [...values].sort();
for (const project of manifest.projects) {
  const bytes = await readFile(join(root, 'src/prepared-projects', project.slug + '.json'));
  if (sha(bytes) !== project.pageSha256) throw Error(`Reviewed page changed without updating its manifest: ${project.slug}`);
  const page = JSON.parse(bytes);
  const html = page.head + page.body;
  const method = page.body.match(/<details class="std-disclosure"><summary>Method<\/summary>([\s\S]*?)<\/details>/) ?? page.body.match(/<details><summary id="method">How the analysis works<\/summary>([\s\S]*?)<\/details>/) ??
    (project.slug === 'nfl-qbs-re-evaluated' ? page.body.match(/<details\b[^>]*id="std-method"[^>]*><summary[^>]*>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/) : null);
  if (!method || method[1].replace(/<[^>]+>/g, '').trim().length < 20) throw Error(`Method disclosure has no explanatory content: ${project.slug}`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m => !/(?:^|\s)src\s*=/i.test(m[1])).map(m => cspHash(m[2]));
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => cspHash(m[1]));
  if (JSON.stringify(sorted(scripts)) !== JSON.stringify(sorted(page.scriptHashes)) || JSON.stringify(sorted(styles)) !== JSON.stringify(sorted(page.styleHashes))) throw Error(`Inline CSP hashes differ from the reviewed page: ${project.slug}`);
  const built = await readFile(join(root, 'dist/projects', project.slug, 'index.html'), 'utf8');
  if (!built.includes(`https://www.nslanalytics.com/projects/${project.slug}/`) || /<meta\b[^>]*name=["']robots["'][^>]*noindex/i.test(built)) throw Error(`Publication metadata failed: ${project.slug}`);
}
for (const [path, expected] of Object.entries(manifest.assets)) {
  const bytes = await readFile(join(root, 'dist', path));
  if (sha(bytes) !== expected) throw Error(`Built asset differs from the reviewed copy: ${path}`);
}
const home = await readFile(join(root,'dist/index.html'),'utf8');
const projects = await readFile(join(root,'dist/projects/index.html'),'utf8');
// The static case uses the MDX layout, so verify its rendered evidence directly.
const slug = 'tennis-challenger-to-atp';
const article = await readFile(join(root, 'dist/projects', slug, 'index.html'), 'utf8');
assert.ok(article.includes('https://www.nslanalytics.com/projects/' + slug + '/'));
assert.doesNotMatch(article, /noindex|file:\/\/|\/Users\/|TODO_/i);
const rows = [...article.matchAll(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g)].map(([, body]) =>
  [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)]
      .map(([, cell]) => cell.replace(/<[^>]*>|&nbsp;/g, '').trim()).filter(Boolean)));
assert.deepEqual(rows[0], [
  ['19', '2021', '5'], ['4', '2022', '19'], ['8', '2023', '13'],
  ['21', '2024', '6'], ['2', '2025', '16'],
]);
const evidence = [
  ['Second-serve points won', '821/1475', '319/611', '55.66%', '52.21%', '−3.45'],
  ['First serves in', '2158/3633', '931/1542', '59.40%', '60.38%', '+0.98'],
  ['First-serve points won', '1628/2158', '694/931', '75.44%', '74.54%', '−0.90'],
  ['Double faults per second-serve chance', '87/1475', '43/611', '5.90%', '7.04%', '+1.14'],
  ['Return points won', '1420/3657', '574/1591', '38.83%', '36.08%', '−2.75'],
];
assert.deepEqual(rows[1], evidence.map(([name,,, a, b, change]) => [name, a, b, change]));
assert.deepEqual(rows[2], evidence.map(([name, a, b]) => [name, a, b]));
for (const text of ['seven counts in two matches', 'All four serving rates', 'CC BY-NC-SA 4.0', 'No film was coded']) {
  assert.ok(article.includes(text), 'Missing Bonzi evidence limit or credit: ' + text);
}
const primary = [...manifest.projects.filter(p => p.slug !== 'nba-player-comparison'), { slug }];
for (const {slug} of primary) {
  const href = `/projects/${slug}/`;
  if (![home, projects].every(html => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1].includes(`href="${href}"`))) throw Error(`Missing Home or Projects listing: ${slug}`);
}
for (const html of [home, projects]) {
  if (!/<a\b(?=[^>]*href="https:\/\/nbapredictions\.happybuddha1008\.workers\.dev\/")(?=[^>]*target="_blank")(?=[^>]*rel="noopener noreferrer")[^>]*>/.test(html)) throw Error('NBA Game Predictor new-tab link missing.');
  if (!/<a\b(?=[^>]*href="https:\/\/mlbpredictions\.happybuddha1008\.workers\.dev\/")(?=[^>]*target="_blank")(?=[^>]*rel="noopener noreferrer")[^>]*>/.test(html)) throw Error('MLB Game Predictor new-tab link missing.');
}
console.log(`Verified ${manifest.projects.length} prepared pages, the Bonzi case, inline CSP hashes, ${Object.keys(manifest.assets).length} built assets and both project listings.`);

if (process.env.VERCEL_ENV === 'production') await import('./verify-analytics-privacy.mjs');
