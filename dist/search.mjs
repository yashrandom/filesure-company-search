// Both the page and the Node tests use this module. No DOM or network access.
export const QUERY_LIMIT = 120;

const columns = ['company_number', 'name', 'old_name', 'state', 'incorporated',
  'status', 'paid_up_capital_inr'];

// CSV with quoted commas, newlines, doubled quotes, optional BOM and CRLF.
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '') + '\n';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (ch === ',' || ch === '\n' || ch === '\r')) {
      row.push(field.trim());
      field = '';
      if (ch !== ',') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += ch;
  }
  const header = rows.shift() || [];
  if (quoted || !rows.length || columns.some(k => !header.includes(k))) {
    throw new Error('Invalid company list');
  }
  const ids = new Set();
  return rows.map(fields => {
    const record = Object.fromEntries(columns.map(k => [k, fields[header.indexOf(k)]]));
    const { company_number: id, incorporated: date, paid_up_capital_inr: amount } = record;
    if (fields.length !== header.length || ids.has(id) ||
        columns.some(k => k !== 'old_name' && !record[k]) ||
        !/^\d+$/.test(amount) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date))) throw new Error('Invalid company record');
    ids.add(id);
    return record;
  });
}

function normalize(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[.']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited');
}

function nameKey(text) {
  const full = normalize(text);
  const words = full.split(' ');
  const core = words.filter(w => !['private', 'limited', 'india'].includes(w));
  return { full, words, compact: words.join(''), core: core.join('') };
}

export function buildIndex(records) {
  return records.map(record => ({
    record, id: record.company_number.toLowerCase(),
    current: nameKey(record.name), former: record.old_name ? nameKey(record.old_name) : null
  }));
}

// Bounded optimal string alignment. An adjacent swap costs one edit.
// Only three rows are needed, even for a full company number.
export function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  if (a === b) return 0;
  let older = [], prev = Array.from({length: b.length + 1}, (_, j) => j), row = [];
  for (let i = 1; i <= a.length; i++) {
    let best = row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], older[j - 2] + 1);
      }
      best = Math.min(best, row[j]);
    }
    if (best > limit) return limit + 1;
    [older, prev, row] = [prev, row, older];
  }
  return prev[b.length];
}

function scoreName(key, query) {
  if (key.compact === query.compact) return 100;
  // When the user typed a complete legal name, its legal form matters.
  // Prefer a one-edit full match to a different, newer legal entity.
  if (query.compact.length >= 6 && Math.abs(key.compact.length - query.compact.length) <= 2) {
    const edits = distance(query.compact, key.compact, 2);
    if (edits <= 2) return 100 - 2 * edits;
  }
  if (key.full.startsWith(query.full)) return 94;
  if (key.compact.startsWith(query.compact)) return 92;
  if (key.compact.includes(query.compact)) return 89;
  if (query.core && query.core === key.core) return 87;

  // Account for omitted suffixes, reordered words and misspellings. Every
  // query token must match a distinct word, including on a former name.
  if (query.words.length > 1 && query.compact.length >= 6 &&
      distance(query.compact, key.words[0], 1) === 1) return 76;
  const remaining = key.words.slice();
  let score = 85;
  for (const word of query.words) {
    let cost = Infinity, index = -1;
    const allowed = word.length >= 7 ? 2 : word.length >= 3 ? 1 : 0;
    for (let i = 0; i < remaining.length; i++) {
      const target = remaining[i];
      let d = 0;
      if (!target.startsWith(word)) {
        if (!allowed) continue;
        d = distance(word, target, allowed);
        if (d > allowed) continue;
      }
      if (d < cost) { cost = d; index = i; }
    }
    if (index === -1) {
      // A split or joined brand can still be within one edit of the name.
      return query.core.length >= 6 && distance(query.core, key.core, 2) <= 2 ? 59 : 0;
    }
    score -= 8 * cost;
    remaining.splice(index, 1);
  }
  return score;
}

function scoreNumber(id, q) {
  if (q === id) return 110;
  if (id.includes(q)) return 95;
  if (q.length >= id.length - 1 && distance(q, id, 1) <= 1) return 70;
  return 0;
}

const orderings = {
  newest: (a, b) => b.incorporated.localeCompare(a.incorporated),
  oldest: (a, b) => a.incorporated.localeCompare(b.incorporated),
  name: (a, b) => a.name.localeCompare(b.name, 'en-IN', {ignorePunctuation: true}),
  capital: (a, b) => Number(b.paid_up_capital_inr) - Number(a.paid_up_capital_inr)
};

export function search(index, { text = '', state = '', status = '', sort = 'best', saved = null } = {}) {
  text = text.trim();
  if (text.length > QUERY_LIMIT) return { hits: [], issue: 'long' };
  const q = nameKey(text);
  if (text && !q.compact) return { hits: [], issue: 'invalid' };
  const numeric = /\d/.test(q.full);
  const hits = [];
  for (const {record, current, former, id} of index) {
    if ((state && record.state !== state) || (status && record.status !== status) ||
        (saved && !saved.has(record.company_number))) continue;
    let score = 0, field = 'name', approximate = false;
    if (numeric) {
      score = scoreNumber(id, q.compact);
      field = 'cin';
      approximate = score === 70;
    } else if (text) {
      score = scoreName(current, q);
      const old = former ? scoreName(former, q) : 0;
      if (old > score) { score = old; field = 'former'; }
      approximate = score < 85 || score === 98 || score === 96;
    }
    if (score || !text) hits.push({record, score, field, approximate});
  }
  const byOrder = orderings[sort] || orderings.newest;
  hits.sort((a, b) => (sort === 'best' && (b.score - a.score ||
      Number(a.field === 'former') - Number(b.field === 'former'))) ||
    byOrder(a.record, b.record) || a.record.company_number.localeCompare(b.record.company_number));
  return { hits, issue: '' };
}
