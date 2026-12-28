import { parseCSV, buildIndex, search, QUERY_LIMIT } from './search.mjs';

const $ = id => document.getElementById(id);
const input = $('query'), state = $('state'), status = $('status'), sort = $('sort');
const dialog = $('detail');
const PAGE_SIZE = 10;
const STORAGE_KEY = 'filesure.saved.v1';
let hits = [], page = 1, count = 0, onlySaved = false, selected, timer;
let currentRequest, typingTimer, localDirectory;
let saved = new Set();
try {
  saved = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
} catch { /* Bookmarks also work in memory with storage blocked. */ }

const date = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
});
const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0
});
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
const escapeHTML = str => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function badge(record) {
  const styles = {Active: 'active', 'Strike Off': 'strike', 'Under Liquidation': 'liquidation', Amalgamated: 'merged'};
  return '<span class="badge ' + (styles[record.status] || '') + '">' + escapeHTML(record.status) + '</span>';
}

function initials(name) {
  const letters = name.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  const tint = [4, 1, 3, 1, 2, 5, 4, 0][letters.charCodeAt(0) % 8];
  return '<span aria-hidden="true" class="avatar tint-' + tint + '">' + escapeHTML(letters) + '</span>';
}

function number(record) {
  const id = escapeHTML(record.company_number);
  return '<span class="cin"><span>' + id + '</span><button class="copy icon-button" aria-label="Copy CIN ' +
    id + '" title="Copy CIN">' + icon('copy') + '</button></span>';
}

function bookmark(record, full = false) {
  const active = saved.has(record.company_number);
  const label = active ? 'Remove from saved' : 'Save company';
  return '<button class="bookmark ' + (full ? 'primary' : 'icon-button') + '" title="' + label +
    '" aria-label="' + label + ', ' + escapeHTML(record.company_number) + '" aria-pressed="' + active +
    '">' + icon('bookmark') + (full ? label : '') + '</button>';
}

function row({record: c, field}, i) {
  const former = field === 'former' ?
    '<span class="formerly">Formerly ' + escapeHTML(c.old_name) + '</span>' : '';
  return '<tr data-i="' + i + '"><td class="company"><div class="identity">' + initials(c.name) +
    '<div><button class="company-name" aria-haspopup="dialog">' + escapeHTML(c.name) + '</button>' +
    former + number(c) + '</div></div></td>' +
    '<td class="region">' + escapeHTML(c.state) + '</td><td class="standing">' + badge(c) + '</td>' +
    '<td class="date" data-label="Incorporated">' + date.format(new Date(c.incorporated)) + '</td>' +
    '<td class="capital" data-label="Paid-up capital">' + money.format(c.paid_up_capital_inr) + '</td>' +
    '<td class="action">' + bookmark(c) + '</td></tr>';
}

function renderPage() {
  const total = Math.ceil(count / PAGE_SIZE);
  page = Math.min(page, total) || 1;
  const start = (page - 1) * PAGE_SIZE;
  $('rows').innerHTML = hits.map(row).join('');
  $('results').hidden = !hits.length;
  $('pagination').hidden = total <= 1;
  $('range').textContent = (start + 1) + '–' + (start + hits.length) + ' of ' + count;
  const pages = $('pages');
  pages.replaceChildren();
  function add(n, label, html) {
    const button = document.createElement('button');
    button.innerHTML = html;
    button.ariaLabel = label;
    if (page === n) button.setAttribute('aria-current', 'page');
    button.disabled = n < 1 || n > total;
    button.onclick = async () => {
      page = n;
      if (!await refresh(false)) return;
      $('count').setAttribute('tabindex', '-1');
      $('count').focus({preventScroll:true});
      $('count').scrollIntoView({block:'start'});
    };
    pages.append(button);
  }
  add(page - 1, 'Previous page', icon('prev'));
  let last = 0;
  for (let n = 1; n <= total; n++) {
    if (n !== 1 && n !== total && Math.abs(n - page) > 1 && !(page <= 2 && n <= 3) &&
        !(page >= total - 1 && n >= total - 2)) continue;
    if (n > last + 1) pages.append('…');
    add(n, 'Page ' + n, String(n));
    last = n;
  }
  add(page + 1, 'Next page', icon('next'));
}

function showMessage(title, text, button, action, symbol = 'search') {
  $('message').hidden = false;
  $('message').innerHTML = icon(symbol) + '<h3>' + title + '</h3><p>' + text +
    '</p><button class="primary">' + button + '</button>';
  $('message').querySelector('button').onclick = action;
}

function empty(issue) {
  const filtered = state.value || status.value;
  if (issue === 'long') {
    showMessage('Search is too long', 'Use up to ' + QUERY_LIMIT + ' characters. Try just the distinctive part of the name or the CIN.', 'Edit search', () => input.select());
  } else if (issue === 'invalid') {
    showMessage('Enter a name or number', 'Include letters or digits in your search.', 'Clear search', clearText);
  } else if (onlySaved && !saved.size) {
    showMessage('No saved companies yet', 'Select the bookmark beside a company to save it on this device.', 'Browse companies', reset, 'bookmark');
  } else if (filtered) {
    showMessage('No companies match these filters', 'Try another state or status, or remove both filters to broaden your search.',
      'Clear filters', () => { state.value = status.value = ''; refresh(); input.focus(); });
  } else if (onlySaved) {
    showMessage('No match in saved companies', 'Try searching the full directory with the same query.', 'Search all companies', toggleSaved);
  } else {
    showMessage('No companies found', 'Try a shorter name, a former name or the last six digits of the CIN.', 'Clear search', clearText);
  }
}

// Only the current page travels over the network. Never send a user's
// bookmarks to the API. Saved searches and outages use the same local scorer.
async function localSearch(options) {
  if (!localDirectory) {
    localDirectory = fetch('./companies.csv').then(async response => {
      if (!response.ok) throw new Error('CSV unavailable');
      const records = parseCSV(await response.text());
      const values = key => [...new Set(records.map(c => c[key]))].sort();
      return {
        index: buildIndex(records),
        filters: {state: values('state'), status: values('status')}
      };
    }).catch(error => { localDirectory = null; throw error; });
  }
  const {index, filters} = await localDirectory;
  const {hits: matches, issue} = search(index, options);
  const total = matches.length;
  const number = Math.min(options.page, Math.ceil(total / PAGE_SIZE) || 1);
  const start = (number - 1) * PAGE_SIZE;
  return {
    hits: matches.slice(start, start + PAGE_SIZE), total, filters, page: number, issue,
    approximate: total > 0 && matches.every(hit => hit.approximate)
  };
}

async function lookup(options, signal) {
  if (options.saved || options.text.length > QUERY_LIMIT) return localSearch(options);
  const params = new URLSearchParams({q: options.text, page: options.page, state: options.state,
    status: options.status, sort: options.sort});
  try {
    const response = await fetch('/api/companies?' + params, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)])
    });
    if (!response.ok) throw new Error('Directory API unavailable');
    const result = await response.json();
    if (result.pageSize !== PAGE_SIZE || !Array.isArray(result.hits) || !result.filters) {
      throw new Error('Unexpected directory response');
    }
    return result;
  } catch (error) {
    if (signal.aborted) throw error;
    const result = await localSearch(options);
    return {...result, fallback: true};
  }
}

function updateControls() {
  $('clear').hidden = !input.value;
  document.querySelector('kbd').hidden = !!input.value;
  $('reset').hidden = !(onlySaved || input.value || state.value || status.value);
  $('saved').setAttribute('aria-pressed', onlySaved);
  $('savedCount').hidden = !saved.size;
  $('savedCount').textContent = saved.size;
  $('order').textContent = sort.selectedOptions[0].text;
}

async function refresh(resetPage = true) {
  clearTimeout(typingTimer);
  currentRequest?.abort();
  const request = currentRequest = new AbortController();
  const options = {
    text: input.value.trim(), state: state.value, status: status.value, sort: sort.value,
    saved: onlySaved ? saved : null, page: resetPage ? 1 : page
  };
  updateControls();
  const panel = document.querySelector('.panel');
  panel.setAttribute('aria-busy', 'true');
  panel.inert = true;
  const waiting = setTimeout(() => {
    if (!request.signal.aborted) $('count').textContent = 'Searching…';
  }, 250);
  try {
    const result = await lookup(options, request.signal);
    if (request.signal.aborted) return false;
    for (const select of [state, status]) {
      if (select.options.length === 1) {
        for (const value of result.filters[select.id]) select.add(new Option(value, value));
      }
    }
    $('saved').disabled = false;
    hits = result.hits;
    count = result.total;
    page = result.page;
    $('count').textContent = count + (onlySaved ? ' saved' : '') + (count === 1 ? ' company' : ' companies');
    sort.parentElement.hidden = count < 2;
    $('message').hidden = !!count;
    document.querySelector('footer').textContent = result.fallback
      ? 'Live search unavailable. Showing results from the sample CSV.'
      : 'FileSure  ·  Demo directory of fictional companies';
    $('notice').hidden = !result.approximate;
    $('notice').textContent = hits[0]?.field === 'cin'
      ? 'Close CIN match. Check the company number carefully before using it.'
      : 'Showing close matches. Check the registered name and CIN.';
    if (!count) empty(result.issue);
    renderPage();
    return true;
  } catch (error) {
    if (request.signal.aborted) return false;
    console.error(error);
    $('count').textContent = 'Directory unavailable';
    $('results').hidden = $('pagination').hidden = $('notice').hidden = true;
    showMessage('Couldn’t load the company list', 'Check your connection and try again.', 'Try again', () => refresh());
    return false;
  } finally {
    clearTimeout(waiting);
    if (currentRequest === request) {
      panel.inert = false;
      panel.removeAttribute('aria-busy');
    }
  }
}

function editQuery(event) {
  const searching = !!input.value.trim();
  sort.options[0].hidden = !searching;
  sort.value = searching ? 'best' : 'newest';
  if (event && searching && input.value.trim().length <= QUERY_LIMIT) {
    currentRequest?.abort();
    clearTimeout(typingTimer);
    updateControls();
    typingTimer = setTimeout(refresh, 180);
  } else refresh();
}
function clearText() {
  input.value = '';
  editQuery();
  input.focus();
}
function reset() {
  onlySaved = false;
  state.value = status.value = '';
  clearText();
}
function toggleSaved() {
  onlySaved = !onlySaved;
  refresh();
}

function notify(text) {
  clearTimeout(timer);
  $('toast').textContent = $('dialogToast').textContent = '';
  const target = dialog.open ? $('dialogToast') : $('toast');
  target.textContent = text;
  timer = setTimeout(() => { target.textContent = ''; }, 2400);
}

async function copy(button, record) {
  try {
    await navigator.clipboard.writeText(record.company_number);
    notify('CIN copied');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(button.previousElementSibling);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    notify('CIN selected. Use Copy to finish.');
  }
}

async function save(record, button) {
  const id = record.company_number;
  const removing = saved.has(id);
  if (removing) saved.delete(id); else saved.add(id);
  let message = removing ? 'Removed from saved' : 'Company saved';
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved])); }
  catch { message += ' for this session only'; }
  const focused = button.matches(':focus-visible');
  const i = button.closest('tr')?.dataset.i;
  updateControls();
  if (onlySaved) await refresh(false);
  else renderPage();
  if (dialog.open) {
    $('detailBody').querySelector('.bookmark').outerHTML = bookmark(record, true);
    $('detailBody').querySelector('.bookmark').focus();
  } else if (focused) {
    ($('rows').querySelector('[data-i="' + i + '"] .bookmark') || $('saved')).focus();
  }
  notify(message);
}

function showDetail(c) {
  selected = c;
  $('dialogToast').textContent = '';
  $('detailBody').innerHTML = initials(c.name) + '<h2 id="company-title">' + escapeHTML(c.name) +
    '</h2>' + number(c) + '<dl><dt>Status</dt><dd>' + badge(c) + '</dd>' +
    '<dt>State</dt><dd>' + escapeHTML(c.state) + '</dd><dt>Incorporated</dt><dd>' +
    date.format(new Date(c.incorporated)) + '</dd><dt>Paid-up capital</dt><dd>' +
    money.format(c.paid_up_capital_inr) + '</dd><dt>Former name</dt><dd>' +
    escapeHTML(c.old_name || 'None listed') + '</dd></dl>' + bookmark(c, true);
  dialog.showModal();
}

function interact(event) {
  const tr = event.target.closest('tr');
  const c = tr ? hits[tr.dataset.i].record : selected;
  if (!c) return;
  const button = event.target.closest('button');
  if (button?.matches('.bookmark')) save(c, button);
  else if (button?.matches('.copy')) copy(button, c);
  else if (tr && (button || !window.getSelection()?.toString())) showDetail(c);
}

$('rows').onclick = $('detailBody').onclick = interact;
dialog.querySelector('.dismiss').onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
$('form').onsubmit = event => {
  event.preventDefault();
  refresh();
  input.blur();
};
$('clear').onclick = clearText;
$('reset').onclick = reset;
$('saved').onclick = toggleSaved;
input.oninput = editQuery;
state.onchange = status.onchange = sort.onchange = () => refresh();
document.addEventListener('keydown', e => {
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/' && document.activeElement !== input) {
    e.preventDefault();
    input.focus();
  } else if (e.key === 'Escape' && document.activeElement === input) clearText();
});

const phone = matchMedia('(max-width: 480px)');
function fitPlaceholder() {
  input.placeholder = phone.matches ? 'Name or CIN' : 'Enter company name or CIN';
}
phone.addEventListener('change', fitPlaceholder);
fitPlaceholder();

editQuery();
