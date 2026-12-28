# FileSure company search

[Open the live directory](https://filesure-company-search-virid.vercel.app) · [Try the search API](https://filesure-company-search-virid.vercel.app/api/companies?q=Everlien%20Foods) · [Download all 600 fictional companies](./dist/companies.csv)

A full-stack directory for the FileSure take-home exercise. The dataset is fictional. This demo does not query the MCA or contain official records.

## Frontend and backend

Vercel serves the responsive frontend from [dist](./dist) and runs the [Node.js function](./api/companies.mjs) at `GET /api/companies`. Both use the same domain. The [deployment configuration](./vercel.json) includes the original CSV in the function. No external database or application secrets are needed.

| Query parameter | Meaning |
| --- | --- |
| `q` | Current name, old name, or CIN, up to 120 characters |
| `state` and `status` | Optional exact filters from the response’s filter lists |
| `sort` | `best`, `newest`, `oldest`, `name` or `capital` |
| `page` | Page number starting at 1, with up to 10 results per page |

The JSON response includes the total count, page number, available filters, match information and the current page of results. Invalid filters or page numbers return HTTP 400. A valid search with no matches returns HTTP 200 and an empty list.

## Run locally

For the full app with the Vercel CLI installed, run `vercel dev` in the repository root. To test the API locally without a Vercel account, run `node --test` with Node.js 22 or later. The API tests run the same handler on a temporary local HTTP server.

For a frontend-only preview, run `python -m http.server 8000 --directory dist` and open [localhost:8000](http://localhost:8000/). The footer will indicate that the browser is using the CSV fallback.

## Try these searches

| Input | What to check |
| --- | --- |
| `Bluepaek Infra India Limited` | A swap in Bluepeak still puts the Limited company in Rajasthan ahead of the newer Private Limited company in Tamil Nadu. |
| `Everlien Foods` | The former name Everline Foods Pvt Ltd appears under Quillon Agro India Private Limited. |
| `Manthan Logistics Pvt Ltd` | Five identical registered names come before two related names. Filter to Telangana and Active to compare two registrations from 1997 and 2000. |
| `U63241UP2023PTC100O00` | A letter O in place of a zero triggers a warning. Check the returned CIN before using it. |
| `100411` | An exact number fragment retrieves the matching record. |
| `NoSuchCompany` | The empty state suggests a shorter name, an earlier name or the last six digits of the CIN. |

The directory opens with the newest incorporations first. Type to search automatically or use the Search button. Press `/` to focus the input. Press Escape in the field to clear it. Open a company name for details or use the bookmark to keep a local shortlist. Download CSV always returns the original list.

## How a lookup works

1. [app.mjs](./dist/app.mjs) waits 180 ms after typing and cancels outdated requests. The Search button submits immediately. The server reads the CSV once per warm function instance. [search.mjs](./dist/search.mjs) parses quoted fields, checks required columns and unique company numbers, and prepares separate keys for current and former names. The filters come from the records.
2. For `Everlien Foods`, the search normalizes case, whitespace and punctuation. It expands common legal suffixes such as Pvt and Ltd. Both state and status must match when selected.
3. Each name is scored independently. Exact full names lead, followed by close full names, prefixes, contained text and token matches. A bounded edit-distance calculation counts a swapped pair as one edit. The former name wins on this row because Everline and Everlien differ by a single swap. Current names take precedence on equal scores.
4. The result carries the original record, matching field and whether it was approximate. The server sorts and paginates the matches. The page explains why the former name matched. Records are identified by CIN. There are 600 distinct numbers but only 424 distinct current names.
5. Input containing digits uses the CIN path. It accepts case changes, spaces, separators and exact fragments. Approximate matching is restricted to nearly complete numbers with a single edit. A warning distinguishes possible matches from a confirmed number.

## Design boundaries

- A linear scan is practical for this 61 KB public sample. Ordinary queries go to the same-origin API. Bookmark searches run on the device so the saved CIN list stays in local storage. If the API fails or takes longer than six seconds, the page falls back to the original CSV and shows a notice in the footer. If storage is unavailable, bookmarks last for the session.
- The 120-character search limit bounds the work per query. Very short tokens require exact text or a prefix to reduce unrelated matches. The number heuristic relies on the supplied names having no digits. Mixed alphanumeric company names in a future dataset would need both search paths.
- A full registry would need a server-side index for normalized names and aliases, a separate exact CIN index and a persistent data store. An approximate match should never automatically select a legal entity.
- The desktop table becomes cards on small screens. Status always includes text. Dates are displayed in UTC to preserve the source day. Amounts use Indian digit grouping. DM Sans and its licence are included in [type.css](./dist/type.css).

## Verification

Use Node.js 22 or later from the repository root.

```sh
node --test
```

The [tests](./tests/) exercise all 600 CINs, 600 current names and 90 populated former names. They cover single edits, duplicated names, combined filters, empty input, sorting and invalid CSV. Interface checks guard against duplicate HTML IDs and missing linked assets. HTTP tests check pagination, filter validation, non-GET requests and matching through the API.

Two issues that surfaced during development are covered by regression checks.

- A misspelt full legal name previously let a newer Private Limited company outrank the intended Limited company. Full-name distance now takes precedence over token-based ties.
- An SVG icon and a select shared the ID `sort`. The controller reached the icon and failed before rendering rows. The icon now uses its own ID, and the tests check uniqueness.

Manual checks include the 320 px and 390 px layouts, long status labels, the details dialog, bookmark removal, pagination, a 3,000-character paste and recovery from conflicting filters.
