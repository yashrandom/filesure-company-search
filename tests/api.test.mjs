import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import handler from '../api/companies.mjs';

const server = createServer(handler);
let endpoint;
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  endpoint = 'http://127.0.0.1:' + server.address().port + '/api/companies';
});
after(() => server.close());

async function lookup(params = {}, expected = 200) {
  const response = await fetch(endpoint + '?' + new URLSearchParams(params));
  assert.equal(response.status, expected);
  assert.match(response.headers.get('content-type'), /application\/json/);
  return response.json();
}

test('directory metadata and ten unique results per page', async () => {
  const first = await lookup();
  assert.equal(first.total, 600);
  assert.equal(first.pageSize, 10);
  assert.equal(first.hits.length, 10);
  assert.equal(first.filters.state.length, 10);
  assert.equal(first.filters.status.length, 4);
  const second = await lookup({page: 2});
  const ids = [...first.hits, ...second.hits].map(h => h.record.company_number);
  assert.equal(new Set(ids).size, 20);
  assert.equal((await lookup({page: 9999})).page, 60);
});

test('former-name typo, exact and approximate CIN and no matches', async () => {
  const old = await lookup({q: 'Everlien Foods'});
  assert.equal(old.total, 1);
  assert.equal(old.hits[0].field, 'former');
  assert.equal(old.hits[0].record.company_number, 'U91543WB1991PTC100411');
  assert.equal((await lookup({q: 'U91543WB1991PTC100411'})).approximate, false);
  assert.equal((await lookup({q: 'U91543WB1991PTC100412'})).approximate, true);
  assert.equal((await lookup({q: 'not-a-company'})).total, 0);
});

test('combines both filters, sorts twins, and validates parameters', async () => {
  const result = await lookup({q: 'Manthan Logistics', state: 'Telangana', status: 'Active', sort: 'oldest'});
  assert.equal(result.total, 2);
  assert.equal(result.hits[0].record.incorporated, '1997-10-23');
  for (const params of [{page: 0}, {sort: 'constructor'}, {state: 'unknown'}, {status: 'unknown'}, {q: 'a'.repeat(121)}]) {
    assert.ok((await lookup(params, 400)).error);
  }
  const response = await fetch(endpoint, {method: 'POST'});
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'GET');
});
