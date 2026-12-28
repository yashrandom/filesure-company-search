import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildIndex, parseCSV, search, QUERY_LIMIT } from '../dist/search.mjs';

const PAGE_SIZE = 10;
const sortKeys = new Set(['best', 'newest', 'oldest', 'name', 'capital']);
let directory;

// Read and index the same CSV served by the download link once per warm instance.
function loadDirectory() {
  if (!directory) {
    const file = join(process.cwd(), 'dist', 'companies.csv');
    const rows = parseCSV(readFileSync(file, 'utf8'));
    const values = key => [...new Set(rows.map(row => row[key]))].sort();
    directory = {
      index: buildIndex(rows),
      filters: { state: values('state'), status: values('status') }
    };
  }
  return directory;
}

export default function handler(req, res) {
  function send(code, body) {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(body));
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, {error: 'Only GET is supported.'});
  }
  try {
    const params = new URL(req.url, 'http://localhost').searchParams;
    const text = (params.get('q') || '').trim();
    const state = params.get('state') || '';
    const status = params.get('status') || '';
    const sort = params.get('sort') || 'best';
    const rawPage = params.get('page') ?? '1';
    if (!/^[1-9][0-9]{0,5}$/.test(rawPage) || !sortKeys.has(sort)) {
      return send(400, {error: 'Invalid page number or sort order.'});
    }
    if (text.length > QUERY_LIMIT) {
      return send(400, {error: 'Search exceeds ' + QUERY_LIMIT + ' characters.'});
    }
    const { index, filters } = loadDirectory();
    if ((state && !filters.state.includes(state)) || (status && !filters.status.includes(status))) {
      return send(400, {error: 'Unknown state or status.'});
    }

    const { hits, issue } = search(index, {text, state, status, sort});
    const total = hits.length;
    const page = Math.min(Number(rawPage), Math.ceil(total / PAGE_SIZE) || 1);
    const start = (page - 1) * PAGE_SIZE;
    return send(200, {
      total, page, pageSize: PAGE_SIZE, filters, issue,
      approximate: total > 0 && hits.every(hit => hit.approximate),
      hits: hits.slice(start, start + PAGE_SIZE)
    });
  } catch (error) {
    console.error('Company directory error', error.message);
    return send(503, {error: 'The company directory is temporarily unavailable.'});
  }
}
