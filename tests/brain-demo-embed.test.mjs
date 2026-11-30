import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const DEMO = 'https://brain-demo-ruby.vercel.app';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const config = JSON.parse(read('vercel.json'));

test('brain demo page and homepage embed the MJC edition with a full-screen fallback', () => {
  for (const file of ['site/brain-demo.html', 'site/index.html']) {
    const html = read(file);
    assert.match(html, new RegExp(`<iframe src="${DEMO}/mjc"[^>]*allow="microphone; autoplay"`), `${file} embed`);
    assert.match(html, new RegExp(`href="${DEMO}/mjc" target="_blank" rel="noopener"`), `${file} full-screen link`);
    assert.match(html, /fictional/i, `${file} must say the demo uses fictional data`);
  }
});

test('main pages link to the brain demo', () => {
  for (const file of ['site/index.html', 'site/brain-demo.html', 'site/ai-decision-assurance.html', 'site/local-digital-brain.html', 'site/msp.html']) {
    assert.match(read(file), /href="\/brain-demo"/, file);
  }
  assert.match(read('site/sitemap.xml'), /\/brain-demo</);
  assert.match(read('site/llms.txt'), /\/brain-demo/);
});

test('headers allow framing only the demo origin and microphone only on demo pages', () => {
  const global = config.headers.find((r) => r.source === '/(.*)');
  const csp = global.headers.find((h) => h.key === 'Content-Security-Policy').value;
  assert.ok(csp.includes(`frame-src ${DEMO};`));
  assert.ok(csp.includes("frame-ancestors 'none'"));
  const globalIndex = config.headers.indexOf(global);
  for (const source of ['/', '/brain-demo']) {
    const overrides = config.headers.filter((r, i) => r.source === source && i > globalIndex);
    const pp = overrides.flatMap((r) => r.headers).find((h) => h.key === 'Permissions-Policy');
    assert.ok(pp, `${source} needs a Permissions-Policy override after the global rule`);
    assert.ok(pp.value.includes(`microphone=(self "${DEMO}")`));
    assert.ok(pp.value.includes('camera=()'));
  }
  assert.ok(config.rewrites.some((r) => r.source === '/brain-demo' && r.destination === '/brain-demo.html'));
});
