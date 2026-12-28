import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildIndex, parseCSV, search, distance, QUERY_LIMIT } from '../dist/search.mjs';

const records = parseCSV(readFileSync(new URL('../dist/companies.csv', import.meta.url), 'utf8'));
const index = buildIndex(records);
const find = (text, filters) => search(index, { text, ...filters }).hits;
const first = text => find(text)[0]?.record;

test('600 distinct CINs, 424 names, 90 former names, 10 states and 4 statuses', () => {
  assert.equal(records.length, 600);
  assert.equal(new Set(records.map(c => c.company_number)).size, 600);
  assert.equal(new Set(records.map(c => c.name)).size, 424);
  assert.equal(records.filter(c => c.old_name).length, 90);
  assert.equal(new Set(records.map(c => c.state)).size, 10);
  assert.equal(new Set(records.map(c => c.status)).size, 4);
});

test('the parser preserves quoted values and rejects duplicated IDs', () => {
  const row = records[0];
  const line = Object.values(row).join(',').replace(row.name, '"A, ""B"""');
  const header = Object.keys(row).join(',');
  assert.equal(parseCSV(header + '\r\n' + line)[0].name, 'A, "B"');
  assert.throws(() => parseCSV([header, line, line].join('\n')));
  assert.throws(() => parseCSV('html'));
});

test('all 600 numbers resolve uniquely, including an adjacent swap and a missing digit', () => {
  for (const row of records) {
    const id = row.company_number;
    assert.deepEqual(find(id).map(hit => hit.record), [row]);
    for (const changed of [id[1] + id[0] + id.slice(2), id.slice(1)]) {
      assert.equal(first(changed), row, changed);
    }
  }
});

test('number fragments, lowercase, separators and approximate CIN warnings', () => {
  assert.equal(first('100411'), records[3]);
  assert.equal(first('u91543-wb 1991 ptc 100411'), records[3]);
  const wrong = find('U91543WB1991PTC100412');
  assert.equal(wrong[0].record, records[3]);
  assert.ok(wrong[0].approximate);
  assert.equal(find('U91543WB1991PTC100411')[0].approximate, false);
});

test('each current and former name finds its record on page one, also after a deletion', () => {
  for (const row of records) {
    for (const name of [row.name, row.old_name].filter(Boolean)) {
      for (const q of [name, name.slice(0, 2) + name.slice(3)]) {
        assert.ok(find(q).slice(0, 10).some(hit => hit.record === row), q);
      }
    }
  }
});

test('identical names retain all five identities ahead of near-twins', () => {
  const hits = find('manthan logistics pvt. ltd.');
  const exact = hits.slice(0, 5).map(h => h.record);
  assert.equal(new Set(exact.map(c => c.company_number)).size, 5);
  assert.ok(exact.every(c => c.name === 'Manthan Logistics Private Limited'));
  assert.equal(hits.length, 7);
});

test('a typo must not rank a newer Private Limited ahead of the intended Limited', () => {
  assert.equal(first('Bluepaek Infra India Limited'), records[1]);
  assert.equal(first('Bluepeak Infra India Private Limited').company_number, 'U20298TN2003PTC150690');
});

test('formerly known as, word order, punctuation, joined and split names', () => {
  const [match] = find('Everlien Foods Private Limited');
  assert.equal(match.field, 'former');
  assert.equal(match.record, records[3]);
  assert.equal(first('foods everline'), records[3]);
  assert.equal(first('Blue peak Infra (India) Ltd'), records[1]);
  assert.equal(first('bluepeakinfraindialimited'), records[1]);
  assert.ok(find('Blup eak').some(h => h.record === records[1]));
  assert.equal(distance('bluepaek', 'bluepeak', 1), 1);
});

test('state and status are intersected, including on former names and bookmarks', () => {
  const options = { state: 'West Bengal', status: 'Active' };
  assert.deepEqual(find('Everline Foods', options).map(h => h.record), [records[3]]);
  assert.equal(find('Everline Foods', {state:'Delhi'}).length, 0);
  const subset = records.filter(c => c.state === options.state && c.status === options.status);
  assert.equal(find('', options).length, subset.length);
  assert.deepEqual(find('', { ...options, saved: new Set([records[3].company_number]) })
    .map(h => h.record), [records[3]]);
});

test('empty input, impossible input, oversized paste and explicit ordering', () => {
  assert.equal(find('     ').length, 600);
  assert.equal(find('NoSuchCompany Private Limited').length, 0);
  assert.equal(search(index, {text: '!@#$'}).issue, 'invalid');
  assert.equal(search(index, {text: 'x'.repeat(QUERY_LIMIT + 1)}).issue, 'long');
  assert.equal(first('').incorporated, '2024-12-17');
  assert.equal(find('', {sort:'name'})[0].record.name, 'Aarohan Agro Limited');
  assert.equal(Number(find('', {sort:'capital'})[0].record.paid_up_capital_inr),
    Math.max(...records.map(r => r.paid_up_capital_inr)));
});
