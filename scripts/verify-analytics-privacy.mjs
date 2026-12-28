// Run after a VERCEL_ENV=production build. No requests leave this process.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const output = new URL('../dist/', import.meta.url);
const pages = (await readdir(output, {recursive: true})).filter(path => path.endsWith('.html'));
const untrackedPages = new Set(['styleguide/index.html']);
let tracked = 0;
let hook;
for (const path of pages) {
  const html = await readFile(new URL(path, output), 'utf8');
  const component = html.indexOf('<vercel-analytics ');
  const script = html.match(/<script id="analytics-privacy">([\s\S]*?)<\/script>/);
  const emptyBlog = path === 'blog/index.html' && html.includes('http-equiv="refresh"');
  if (emptyBlog) assert.match(html, /url=\/projects\//);
  if (untrackedPages.has(path) || emptyBlog) {
    assert.equal(component, -1);
    assert.equal(script, null);
    continue;
  }
  tracked += 1;
  assert.ok(script && component > script.index, `Missing privacy hook before analytics on ${path}`);
  const hash = createHash('sha256').update(script[1]).digest('base64');
  const csp = html.match(/<meta http-equiv="content-security-policy" content="([^"]+)"/i)?.[1];
  assert.ok(csp?.match(/(?:^|;)\s*script-src ([^;]*)/)?.[1].includes(`'sha256-${hash}'`), `Hook blocked on ${path}`);
  hook ??= script[1];
  assert.equal(script[1], hook);
}
assert.ok(hook, 'Build with VERCEL_ENV=production before running this check');

const origin = 'https://site.invalid';
const event = { type: 'pageview', url: origin + '/contact/?q=private#private' };
for (const referrer of ['', origin + '/project/?p=private', 'https://external.invalid/']) {
  const window = {};
  runInNewContext(hook, {window, URL, document: {referrer}, location: new URL(event.url)});
  assert.equal(window.webAnalyticsBeforeSend(event).url, origin + '/contact/');
  const clean = {type: 'pageview', url: origin + '/about/'};
  assert.deepEqual({...window.webAnalyticsBeforeSend(clean)}, clean);
}
for (const suffix of ['/private', '/?q=private', '/#private']) {
  const window = {};
  runInNewContext(hook, {window, URL, document: {referrer: 'https://external.invalid' + suffix}, location: new URL(event.url)});
  assert.equal(window.webAnalyticsBeforeSend(event), null);
}

const repo = new URL('../', import.meta.url);
const vercel = JSON.parse(await readFile(new URL('vercel.json', repo), 'utf8'));
assert.equal(vercel.headers.find(rule => rule.source === '/(.*)').headers.find(header => header.key === 'Referrer-Policy').value, 'strict-origin');
const netlify = await readFile(new URL('netlify.toml', repo), 'utf8');
assert.match(netlify, /Referrer-Policy\s*=\s*"strict-origin"/);
console.log(`Verified analytics privacy hooks and CSP on ${tracked} public pages, clean and decorated events, external referrers and both host policies.`);
