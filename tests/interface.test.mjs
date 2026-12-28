import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const html = readFileSync(new URL('index.html', dist), 'utf8');
const js = readFileSync(new URL('app.mjs', dist), 'utf8');

test('icons and controls have separate IDs, and controller references exist', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  const unique = new Set(ids);
  assert.equal(ids.length, unique.size, 'Duplicate IDs can select an icon instead of a control');
  for (const [, id] of js.matchAll(/\$\('([^']+)'\)/g)) assert.ok(unique.has(id), id);
  for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g)) assert.ok(unique.has(id), id);
});

test('all linked static assets exist, including the downloadable source CSV', () => {
  for (const [, path] of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) {
    assert.ok(existsSync(new URL(path, dist)), path);
  }
  assert.match(html, /href="\.\/companies.csv" download="companies.csv"/);
});
