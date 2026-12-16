# Roadmap

Work plan for the site. Read `CLAUDE.md` first for the fixed decisions and
conventions, then the docs a milestone points to.

## How to use this file

- Milestones run in order: M0, M1, M2, M3, M4. Inside a milestone, tasks run
  in order unless a task says it can be done in parallel.
- One task is sized for one working session. Do the task, verify it against
  its "Done when", tick its box, and stop or move to the next.
- If a task is wrong, blocked or needs a decision from the user, write a note
  under the task and raise it. Do not guess on anything listed under
  "Open questions".
- New ideas go under "Ideas / later", not into the current task.
- Tasks marked **(user)** need the user to act or approve. Creating the
  GitHub repository, connecting Netlify and anything else that publishes
  something needs the user's go-ahead first.

## Open questions for the user

1. ~~Site name.~~ Settled 2026-11-09: "Rádio Gambiarras". Domain: none yet
   (radio-gambiarras.netlify.app).
2. ~~GitHub repository.~~ Settled: public repo
   <https://github.com/rberaldo/radio-gambiarras>, default branch `main`.
   Is "Rádio Gambiarras" also the site name? Not confirmed.
3. ~~Seeding the quarantine history.~~ Settled: seeded (see M2.5).
4. **Anatel dataset license.** Anatel describes its open data as free to
   reuse with credit, but the license for this dataset could not be read
   during research. Confirm it in a browser before launch.
5. **Filling the overlay from RepeaterBook by hand.** RepeaterBook's policy
   says using its data to build another repeater directory needs its written
   permission. The user plans to add entries manually over time; the overlay
   records a source per entry so this stays the user's call entry by entry.
6. ~~APRS tool source code.~~ Settled: `rberaldo/aprs-symbol-search` (see M4).

---

## M0 — Foundations

Goal: an empty but working Astro site with the tooling every later task
relies on.

- [x] **M0.1 Scaffold.** Done 2026-11-09: Astro 7.4, Preact, TypeScript
  strict, Vitest 5, Node 26 (Homebrew). On this Mac Node lives in
  `/opt/homebrew/bin`; agents' shells may need it added to `PATH`. `git init`; Astro with strict TypeScript and the
  Preact integration; Vitest; `.gitignore`; Node version pinned (`.nvmrc`
  and `engines`); npm scripts `dev`, `build`, `preview`, `check`
  (`astro check`), `test`.
  Done when: all five scripts run cleanly on a fresh clone.
- [x] **M0.2 Site config and tool registry.** Done 2026-11-09; the name is
  set in `src/site.ts` ("Rádio Gambiarras" since 2026-11-09). `src/site.ts` (name
  placeholder, meta pages) and `src/tools.ts` with three entries:
  `indicativos`, `repetidoras`, `aprs`, all with status `soon` for now.
  Types for the registry, and a unit test that slugs are unique.
  Done when: a page can import the registry and list the tools.
- [x] **M0.3 Repository and hosting (user).** Done 2026-11-09. GitHub
  `rberaldo/radio-gambiarras` (public; push over SSH), Netlify project
  `radio-gambiarras` deploying `main` to <https://radio-gambiarras.netlify.app>.

## M1 — Win95 shell and landing page

Goal: the look and the navigation, with no tools yet. See "Design language"
in `CLAUDE.md`.

- [x] **M1.1 Tokens and base styles.** CSS custom properties for the palette
  (desktop teal, window gray, title-bar navy, bevel light and shadow), bevel
  recipes (raised, sunken, window frame), type scale and spacing. Base
  element styles. System font stack; no web fonts.
  Done when: a demo page shows raised and sunken surfaces at correct
  contrast, and nothing uses a literal color outside the token file.
- [x] **M1.2 Core components.** `Window` (title bar with icon and title,
  menu bar, body, status bar), `MenuBar` (drop-down menus built from the
  registry and the meta pages; keyboard operable; works without JavaScript
  as plain links), `Button`, `Field`, `Select`, `Checkbox`, `StatusBar`.
  Build only these; add others when a tool needs them.
  Done when: each component is shown on an internal `/_componentes` page and
  is usable by keyboard alone.
  Note (2026-11-09): Astro ignores `_`-prefixed pages, so the showcase is
  `/componentes` (noindex, unlinked). Form controls are CSS classes in
  `src/styles/controls.css` (`btn`, `field`, `check`, `fieldset`) rather
  than components, so Preact islands can use the same markup.
- [x] **M1.3 Desktop layout.** Page frame with the desktop background and a
  taskbar: a start button that opens a menu of tools (from the registry),
  the current window's title, and a clock. On narrow screens the window is
  maximized and the taskbar stays reachable.
  Done when: the layout holds from 320 px to wide desktop without
  horizontal scrolling.
- [x] **M1.4 Icons.** Original pixel-art icons for the three tools and the
  site, drawn for this project (do not copy Microsoft's icons). One size
  that scales crisply (`image-rendering: pixelated`).
- [x] **M1.5 Landing page.** The desktop: one icon per registry entry with
  its title; `soon` entries are grayed out, not clickable, and labelled
  "em breve". A short welcome window explains what the site is.
  Done when: adding a fourth entry to the registry makes it appear on the
  desktop, in the start menu and in the menu bar with no other change.
- [x] **M1.6 Meta pages.** `/sobre` (what the site is, data sources and
  credits, how to report a problem) and a 404 page styled as a Win95 error
  dialog.
- [x] **M1.7 Review pass.** Keyboard walk-through, focus visibility,
  contrast check, `prefers-reduced-motion`, phone and desktop screenshots,
  Lighthouse accessibility and performance.
  Done when: no accessibility errors remain and the landing page ships no
  JavaScript beyond the start menu and clock.
  Done 2026-11-09: axe-core (`scripts/a11y.ts`) reports 0 violations on every
  page at 1280 and 375 px; menus work by keyboard and close on Escape; no
  horizontal overflow at 320 px; landing page ships two small inline scripts.
  Lighthouse was not run (no Chrome on this Mac). Icons are 16×16 pixel grids
  in `src/lib/icons.ts`; the "PY" card is a first draft worth redrawing.

## M2 — Callsigns (`/indicativos`)

Goal: help someone choose a callsign by showing, for their class and state,
which callsigns are in use and which are probably free.

Read `docs/callsign-rules.md` and the Anatel and Callsigns sections of
`docs/data-sources.md` first.

### Status model

Anatel's file lists only currently licensed stations, so the tool can never
promise a callsign is free. It shows five states:

| State | Meaning | Source |
|---|---|---|
| em uso | Listed by Anatel with status Ativa or N/I | Anatel file |
| licença vencida | Listed, but every station's license is expired. Still taken. | Anatel file |
| em quarentena (provável) | Was listed in an earlier snapshot of ours and disappeared less than a year ago | Our own history |
| reservado | Forbidden suffix, or the `Z` block for foreigners | Rules |
| livre (provável) | Everything else in the allowed range | Rules minus the above |

The tool always says that Anatel has the final word, shows the date of the
data, and links to Anatel's licensing page.

### Daily refresh: the cheapest job that works

This matters to the user. The design:

- **One plain script on a GitHub Actions cron, once a day after 12:00 UTC.**
  No AI, no server. The same fetch feeds callsigns now and repeaters in M3.
- **Download only what is needed:** about 64 KB for the zip directory plus
  about 3.2 MB for the amateur member, using HTTP range requests, instead of
  the 225 MB archive. Details in `docs/data-sources.md`.
- **Commit only when the reduced data changed.** No commit means no deploy,
  so a no-change day costs a few seconds of free runner time and nothing
  else.
- **The site build never touches the network.** It reads the committed
  snapshot.
- **Fail safe:** on any error or suspicious result, the job fails (GitHub
  emails the owner) and the previous snapshot stays live.

### Tasks

Rules library:

- [x] **M2.1 Rules data and library.** Done 2026-11-09 (`src/lib/callsigns/`,
  142 tests). Checked against the real Anatel file of 2026-11-08: 46,661
  distinct well-formed callsigns; 46,483 regular, 154 foreigner, 1 forbidden
  suffix in use anyway, 23 outside every block (legacy `PV2` outside K–Y,
  2-letter class C like `PU5PC`, special `ZZ`, old `PY0E…`/`PY0U…`).
  Consequences: the pipeline keeps every well-formed callsign, even outside
  the blocks; and in M2.8 Anatel's "em uso" must win over the rules'
  "reservado". `src/lib/callsigns/`: the Ato 3448
  tables as data; `parse` and `normalize`; `ufOf(callsign)`;
  `blocksFor(uf, class)`; enumeration of a block's suffixes; classification
  of a suffix as regular, forbidden or foreigner. Classes A and B share
  blocks. Include the islands (`PY0`/`PU0`) in the data even if the UI
  leaves them for later.
  Done when: tests cover every row of the prefix table, the SP double
  prefixes, the class C letter ranges at their boundaries, the forbidden
  list and the `Q` series, and block sizes (an A/B prefix has 676 two-letter
  and 16,900 three-letter suffixes before exclusions).

Pipeline:

- [x] **M2.2 Anatel fetch.** Done 2026-11-09. Live run: 3,273,940 bytes
  downloaded in 0.5 s, CRC verified, 71,328 rows. `scripts/anatel/fetch.ts`: range-fetch the zip's
  central directory, locate `Estacoes_Radioamador.csv` by name, range-fetch
  and inflate that member, verify its CRC32. Handle zip64 fields. Fall back
  to a full download if ranges are refused. Fail with a clear message if the
  member is missing.
  Done when: unit tests pass against a small synthetic zip, and a manual run
  against the live URL prints the member's size and row count.
- [x] **M2.3 Callsign reduction.** Done 2026-11-09. Live data: 46,661
  callsigns (46,364 active, 297 expired), 15 rejects; `taken.json` 181 KB,
  85 KB gzipped; second run writes nothing; no personal values in `data/`.
  Design note: `meta.json` has no fetch timestamp (it would change daily and
  force a deploy); it records `updatedAt` (when the callsigns last changed)
  and `newestLicensing` (freshness of Anatel's file). `scripts/anatel/callsigns.ts`: parse the
  CSV (BOM, `;`, CRLF), check the header matches the expected 18 columns,
  normalize and validate callsigns, collapse to one record per callsign with
  its best status, and write `data/callsigns/taken.json` plus a `meta.json`
  (fetch date, newest `Data do Último Licenciamento`, counts, source). Sort
  the output so identical data gives identical bytes. Write a reject log to
  the job output, not to the repository.
  **Never write names, CPF/CNPJ, Fistel numbers or cities.** Test fixtures
  are synthetic.
  Guards: fail if the row count drops by more than 20% from the previous
  snapshot, or if the header changed.
  Output target: one file, all states, under roughly 150 KB gzipped (about
  46,700 callsigns; group suffixes by prefix rather than repeating full
  callsigns).
  Done when: running it twice on the same input produces no diff, and a grep
  of `data/` finds no personal fields.
- [x] **M2.4 Disappearance history.** Done 2026-11-09; history starts empty
  on 2026-11-09 (`data/callsigns/released.json`). When a callsign present in the previous
  snapshot is missing from the new one, record it with today's date in
  `data/callsigns/released.json`. Remove an entry when the callsign
  reappears or after one year.
  Done when: tests cover disappear, reappear and expiry.
- [x] **M2.5 History seed (user decision).** Done 2026-11-09, approved by
  the user. 2,191 callsigns that were in use on 2025-04-09 (third-party
  snapshot, `hmagarotto/anatel-indicativo-livre` `used.txt`) and are absent
  now are stored in `released.json` under `seeded`, without dates, valid
  until 2027-10-23 (one year after the current data date). The UI must show
  them as less certain than callsigns we saw disappear ourselves, e.g.
  "pode estar em quarentena". The daily job drops a seeded callsign when it
  reappears and the whole group on its expiry date.
- [x] **M2.6 Scheduled workflow.** Written 2026-11-09 (`.github/workflows/dados.yml`,
  daily at 15:30 UTC, no npm install). Still to confirm on GitHub: a manual
  run finishes in under a minute and makes no commit when data is unchanged.
  `.github/workflows/dados.yml`: daily cron
  and manual trigger; run fetch, reduction and history; commit and push only
  if `data/` changed. Emit a warning annotation when the newest licensing
  date is more than 14 days old (the upstream feed froze in late October
  2026). Note: GitHub disables scheduled workflows in a repository with no
  activity for 60 days; if the upstream stays frozen that long, the workflow
  needs re-enabling.
  Done when: a manual run on GitHub completes in under a minute and a run
  with unchanged data makes no commit.
- [x] **M2.7 Hosting cost check (user).** Done 2026-11-09. Free plan: 300
  build minutes and 100 GB bandwidth a month. A real deploy took 12 s, so
  even ~130 builds a month fit; no fallback needed. Original note: The Netlify account is on the Free
  plan (checked 2026-11-08). Confirm in Netlify's billing page what a deploy
  costs on this account and how many a month are included. Normal upstream
  activity is 10–50 changed rows on most days, so expect up to one deploy a
  day. If that exceeds the free allowance, pick one: build in GitHub Actions
  and upload the finished site with the Netlify CLI; or serve `data/` from
  GitHub Pages so data updates need no Netlify deploy; or batch data commits
  weekly.

Interface (M2.8 can start as soon as M2.1 and M2.3 are done):

- [x] **M2.8 Data loading and status.** Done 2026-11-09. `src/lib/callsigns/status.ts`
  (seven states, including `quarentena-incerta` for the seed and
  `invalido`); data types shared in `src/lib/callsigns/data.ts`; page
  `/indicativos` exists but stays unlinked until M2.15. Loads in ~120 ms.
  Load `taken.json` and
  `released.json` once, lazily, and expose `statusOf(callsign)` implementing
  the status model. Loading and error states in Win95 style.
- [x] **M2.9 Filters and grid.** Done 2026-11-09. Phone size with 4× CPU
  throttling: 16,900-cell block renders in ~60 ms, scrolls at 60 fps, 62
  cells in the DOM. Grid uses list semantics (axe: 0 violations); grayed
  text uses `--c-text-muted` (4.6:1). Defaults: class C, SP.
  Filters for class (A/B or C), state, and
  suffix length (2 or 3 letters, A/B only), plus "mostrar só livres". A
  virtualized grid of the selected block in alphabetical order with a
  letter index to jump around. In-use callsigns are grayed out; each state
  has its own look and a legend. The status bar shows counts (livres, em
  uso) for the current block.
  Done when: switching to the largest block (an A/B 3-letter block, 16,900
  cells) stays smooth on a phone, and states are distinguishable without
  relying on color alone.
- [x] **M2.10 Search.** Done 2026-11-09. Worst case ("A" in every state,
  19,656 results) 67 ms at 4× CPU throttling; typical 10–20 ms. Near misses
  also look beyond a full block (SP's 2-letter PY2 has 4 free of 676): one
  letter longer (PY2RB → PY2RBA) and the state's other prefix (PR2RB).
  State filter gained "Todos os estados".
  One search box that works across every block the
  filters allow (all states when no state is chosen):
  - full or partial callsign (`PY2RB`), or a suffix alone (`RBR`);
  - wildcards: `?` for one letter, `*` for any run (`PY2?AB`, `*RB`);
  - fuzzy fallback: when the exact match is taken or there are few results,
    offer near misses (one letter changed, two letters swapped, same letters
    in another order), free ones first.
  Query parsing and ranking live in `src/lib/callsigns/` with tests.
  Done when: a search across all states returns in well under 100 ms.
- [x] **M2.11 Words and initials.** Done 2026-12-16, tried and approved by
  the user: a "Buscar por" control (Indicativo, Palavras, Iniciais,
  `?modo=`) above the search box; both list across all prefixes of the
  state, like search. Word list in `src/lib/callsigns/words.ts` (about 200,
  accents dropped, nothing offensive or negative); initials skip particles
  and add one letter when needed (`src/lib/callsigns/initials.ts`).
  "Palavras": suffixes that spell short
  Portuguese words or names, from a curated list in the repository (review
  it for anything offensive). "Iniciais": the user types a name and gets
  suffixes built from its initials. Both respect the filters and the status
  model.
- [x] **M2.12 Detail panel.** Done 2026-11-09: side panel on wide screens,
  above the grid on phones; replaces the search result card. Includes the
  quarantine free-up date. Order changed with the user: M2.12, M2.13, M2.15
  first; M2.11 and M2.14 after release.
  Selecting a callsign shows: its state with a
  plain explanation; the phonetic spelling (ICAO alphabet as used in
  Portuguese, digits in Portuguese); Morse code as dots and dashes, a play
  button (Web Audio, adjustable speed) and the length in dot units so short,
  rhythmic callsigns stand out; a copy button; and "Como solicitar" with the
  link to Anatel's licensing page.
- [x] **M2.13 URL state and copy.** Done 2026-11-09: `?classe=&uf=&sufixo=&prefixo=&mostrar=&q=&ind=`
  (defaults omitted, `replaceState`); stale warning computed in the browser
  (over 14 days); "Como isto funciona?" note.
  Filters, query and selected callsign live
  in the query string. Add the disclaimers, the "dados da Anatel,
  atualizados em …" status-bar text, and a visible notice when the data is
  stale (see M2.6).
- [ ] **M2.14 Occupancy summary.** A small table per state: how many 2-letter,
  3-letter and class C callsigns are in use out of how many possible.
  Useful for seeing where 2-letter suffixes are scarce.
- [x] **M2.15 Release.** Released 2026-11-09 with the user's go-ahead.
  Checked: desktop icon, start menu and menu bar links; keyboard walk
  (search, segmented filters with arrow keys, grid cells, panel); Safari
  engine; loading, error and empty states; axe 0 violations. Default state
  changed to RJ at the user's request.
  Set the registry entry to `available`. Full review:
  keyboard, screen sizes, slow network, data file missing.
  Done when: the user has tried it and signed off.

## M3 — Repeater map (`/repetidoras`)

Goal: a topographic map of Brazil with every licensed 2 m and 70 cm repeater.
Click a place (a peak, a town) and the repeaters within a radius light up;
download them as a spreadsheet or for CHIRP. People suggest corrections
(tone, exact position, on-air status) through GitHub Issues; the user
approves them with a label. Planned with the user on 2026-11-09.

Read the Repeaters section of `docs/data-sources.md`, `docs/chirp-csv.md`
and `docs/ui-guidelines.md` first.

### Facts that shape the design

- Anatel's amateur file (already fetched daily for callsigns) lists about
  1,166 licensed 2 m/70 cm repeaters with callsign, output and input
  frequency, município and UF. **No coordinates, no CTCSS tones**, no mode,
  and licensed does not mean on the air.
- Positions start at the município seat, marked "posição aproximada"; the
  overlay (corrections the user approves) adds exact positions and tones.
- Anatel's file has been frozen since about 23/10/2026; show the data date.

### Decisions (with the user, 2026-11-09)

- **Selection:** click a point → circle with radius **50 km by default,
  adjustable 10–150 km**; repeaters inside light up, sorted by distance.
- **Downloads:** spreadsheet (CSV with all metadata, including distance and
  position accuracy) and CHIRP CSV (FM only; unknown tones marked).
- **Base map:** Gaia GPS-like topo, Brazil only: **MapLibre GL JS** with an
  edited **OpenFreeMap** "Liberty" style (vector, keyless), **Mapterhorn**
  hillshade (Copernicus 30 m DEM, keyless) and **maplibre-contour**
  client-side contour lines, plus a peaks layer (`mountain_peak`, name +
  elevation) the stock styles do not draw. View clamped to Brazil
  (`maxBounds [[-75.5,-35.5],[-27.5,7.0]]`), neighbours faded with a mask.
  OpenTopoMap raster as a fallback layer. MapLibre (~300 KB gzipped) loads
  only on this page. Build a prototype first (M3.6) for the user to judge on
  a phone.
- **Corrections:** **GitHub Issues** (decided 2026-11-09, replacing Netlify
  Forms; contributors need a GitHub account). A "Sugerir correção" button
  opens a GitHub issue form prefilled with the repeater and, optionally, the
  last point clicked on the map as its position. The maintainer approves by
  adding the label `aprovada`; a GitHub Action applies the answers to
  `overlay.json`, validates, commits (which deploys), comments and closes the
  issue, or comments the validation errors and changes nothing.
- **Votes ("confirmo que funciona"):** later, after the map ships; possibly
  👍 reactions on a repeater's issue, counted by the daily job.
- **Updates:** daily, in the existing data job, from the same Anatel
  download. New and removed repeaters are recorded with a date. The overlay
  is never touched by the job.

### Tasks

Setup:

- [x] **M3.0 Own Netlify team.** Dropped 2026-11-09: corrections go through
  GitHub Issues instead of Netlify Forms, so the site never risks pausing the
  user's other Netlify sites.

Data:

- [x] **M3.1 Repeater reduction.** Done 2026-11-09: 1,213 repeaters (832 on
  2 m, 381 on 70 cm) from 1,241 rows, 582 municípios; 71 pairs on other bands
  left out; 26 rejects logged. Cross-band pairs (e.g. 145.25 → 434.25) are
  rejected for now (a later improvement). Shared CSV reading moved to
  `scripts/anatel/stations.ts`, JSON helpers to `scripts/lib/json.ts`.
  `scripts/anatel/repeaters.ts`, reading the
  CSV the daily job already fetches: keep `Tipo de Estação = Repetidora`;
  parse the frequency field tolerantly (several pairs, stray quotes, decimal
  commas, `N/I`, typos) into output frequency and shift; keep 2 m and 70 cm;
  one record per callsign + output frequency; license validity; no personal
  fields. Write `data/repeaters/anatel.json` and `meta.json`; record added and
  removed repeaters with dates in `data/repeaters/changes.json`. Reject log
  to the job output. Commit only on change. Tests for each kind of dirty
  value listed in `docs/data-sources.md`.
- [x] **M3.2 Município coordinates.** Done 2026-11-09: all 1,213 repeaters
  located (one alias: Anatel's "São Caitano"/PE is "São Caetano" in the table).
  Table vendored in `data/geo/` (pipeline only, not sent to visitors).
  Vendor the MIT-licensed
  `kelvins/municipios-brasileiros` table (keep its license) and join on
  normalized name + UF (case, accents, apostrophes, the odd `Pr`); a small
  alias table for leftovers. Every repeater gets coordinates or appears in a
  short, explained unmatched list.
- [x] **M3.3 Overlay and merge.** Done 2026-11-09: `src/lib/repeaters/overlay.ts`
  (format, validation with Portuguese messages), `merge.ts`, empty
  `data/repeaters/overlay.json`, `docs/overlay.md`. The map page should
  validate at build time so a bad overlay fails the deploy (M3.7).
  `data/repeaters/overlay.json`, keyed by
  callsign + output frequency: optional tone (CTCSS), DCS, exact lat/lon,
  mode (FM, DMR, D-STAR, Fusion), on-air status, notes; required source and
  date for every entry. Can also add repeaters Anatel lacks. Schema check in
  tests. A merge in `src/lib/repeaters/` produces the final records, each
  marked "posição exata" or "posição aproximada".
- [x] **M3.4 Wire into the daily job.** Done 2026-11-09: a "Reduce repeaters"
  step in `.github/workflows/dados.yml`, from the same download.

Library (pure, tested; can run in parallel with the data tasks):

- [x] **M3.5 Geometry, CSV and CHIRP.** Done 2026-11-09: `src/lib/repeaters/geo.ts`
  and `export.ts` (spreadsheet: `;`, decimal commas, BOM for Brazilian Excel).
  Real check: 72 repeaters within 50 km of Pico da Tijuca. Note for M3.7: all
  repeaters of a município share its seat (e.g. every Rio repeater on one
  point), so the map must group stacked markers and flag approximate
  positions clearly.
  Great-circle distance and "within
  radius, sorted by distance"; the spreadsheet writer; the CHIRP writer
  exactly per `docs/chirp-csv.md` (filler values for unknown tones, dot
  decimals). Tests for simplex/+/−, tone, no tone, unknown tone.

Map:

- [x] **M3.6 Map prototype (user reviews).** Approved by the user 2026-11-09; the
  prototype page was removed in M3.7. Built at `/prototipo-mapa`
  (noindex, unlinked): MapLibre 6.17 + maplibre-contour 0.1.1 work together
  (worker bundled with `?worker&url`, `vite.worker.format: 'es'`). Map page
  weight ≈ 520 KB gzipped (main 370 KB + worker 150 KB). Neighbours faded
  with `data/geo/vizinhos.json` (Natural Earth, public domain) instead of a
  world mask, which greyed bays. Waiting for the user's verdict. For M3.7:
  collapse the attribution on phones; load repeater data separately.
  A throwaway page with the
  Gaia-like style: OpenFreeMap Liberty edited (colors, PT-BR labels via
  `name:pt`), Mapterhorn hillshade (shared DEM via
  `demSource.sharedDemProtocolUrl`), labelled contours, peaks with elevation,
  Brazil bounds and mask, attribution. Pin MapLibre and maplibre-contour
  versions (plugin support for MapLibre 6 is unverified: smoke-test). Check
  bundle size, Safari, and smoothness on a phone profile. The user approves
  the look before M3.7.
- [x] **M3.7 Repeater map.** Done 2026-11-09 at `/repetidoras` (registry entry
  stays `soon` until M3.9). Place field takes "Município/UF" or coordinates
  (decimal, decimal comma, DMS); "Minha localização"; band filter only (no
  mode filter: Anatel lists every repeater as FM, digital modes come from
  corrections); clusters count how many are inside the circle ("2/4").
  `ToolPanel` gained `autoFocus` so Escape works after clicking a row.
  Mapterhorn answers 404 for a few ocean tiles at low zoom (console noise,
  harmless). The tool page (fit layout, lazy MapLibre
  island): repeaters as a GeoJSON layer (exact vs approximate markers,
  clustered at low zoom); click → circle with a 10–150 km slider; the
  repeaters inside highlighted and listed in a panel sorted by distance
  (callsign, output, shift, tone or "subtom desconhecido", city, distance,
  accuracy); band and mode filters; "Baixar CSV" and "Baixar para o
  CHIRP" for the selection; URL state (`lat`, `lon`, `raio`, filters, selected
  repeater). A keyboard and screen-reader path: a place search or coordinates
  field and the text list. Data date and attribution in the status bar.
- [x] **M3.8 Corrections through GitHub Issues.** Done 2026-11-09. The form is
  generated from `src/lib/repeaters/correction.ts`
  (`node scripts/repeaters/issue-form.ts`); the workflow has no concurrency
  group (GitHub would cancel queued approvals) and instead retries the push
  on a fresh main; `dados.yml` rebases before pushing. Needs the labels
  `correcao` and `aprovada` created in GitHub (by the user). An issue form
  `.github/ISSUE_TEMPLATE/correcao-repetidora.yml` (repeater id, tone from
  the CTCSS list plus "nenhum"/"não sei", DCS, lat/lon, modes, on air, notes,
  how you know); the site's "Sugerir correção" builds the
  `issues/new?template=…&<field>=…` URL to prefill it (repeater id, frequencies,
  município, clicked point). `.github/workflows/correcoes.yml` runs when the
  label `aprovada` is added: parse the form body (tested parser in
  `scripts/repeaters/issue.ts`), merge into `overlay.json`, run
  `validateOverlay`, commit and push, comment and close; on errors, comment
  them and remove the label. Labels: `correcao`, `aprovada`. Document the flow
  in `docs/overlay.md`.
- Pre-release change (2026-11-09, user's request): downloads put a city tag
  before the callsign (`RIO PY1XXX`, `POA PY3XXX`; `src/lib/repeaters/cityCode.ts`);
  the CSV has it in a "Sigla" column. CHIRP names grow to ~10 characters.
- Pre-release change (2026-11-09, user's decision): overlay bootstrapped from
  the user's RepeaterBook CSV exports (`scripts/repeaterbook/import.ts`,
  `docs/overlay.md`): 282 entries for Anatel repeaters (204 tones, digital
  modes, site names), marked `unverified`, source not shown on the site. The
  user checks them by hand over time. Then 49 positions
  (`scripts/repeaterbook/positions.ts`): 24 from precise GPX points, 25 from
  site names found on OpenStreetMap (Nominatim). The "digitais chegam em
  breve" note is in the intro and the results.
- Pre-release change (2026-11-09, user's decision): digital-only repeaters
  are hidden (`SHOW_DIGITAL_ONLY` in `src/tools/repetidoras/useRepeaters.ts`);
  mixed FM + digital ones stay. The user will add digital support later.
- Pre-release changes (2026-11-09, user's decisions): CHIRP names drop the
  callsign's two-letter prefix (`RIO 1BEU`, at most 8 characters); imported
  site positions show as "provável" until checked; overlay sources read
  "Importação inicial" (no third-party name); the digital note is in the
  intro and the status bar only. Private checklist of unverified entries:
  `node scripts/repeaterbook/checklist.ts` → `private/conferir.md`.
- Pre-release change (2026-11-09, user's decision): 121 more tones from
  Antena Ativa's list, saved by the user as a PDF
  (`scripts/antenaativa/import.ts`, `docs/overlay.md`). Exact town +
  frequency matches only; RepeaterBook tones kept where the two disagree
  (10 cases). All `unverified`. The PDF lacks the tone column for CE, MG,
  SC, SE and SP: the user may save those states again and rerun.
- Pre-release change (2026-11-09, user's decision): digital repeaters are
  back. A "Modo" control (Todos | FM | Digital, `?modo=`) next to Faixa
  filters the map and the list; unknown modes count as FM, mixed ones are in
  both. Digital repeaters are diamonds on the map (same fill rules as the
  circles) and carry a badge ("DMR", "FM+DMR") in the list and detail. The
  CHIRP file stays FM-only. Anatel has no mode, so only reported ones show
  as digital (59 on 2026-11-09). Status bar and intro say the repeaters are
  licensed, not necessarily on the air or even installed.
- Pre-release change (2026-11-09, user's choice): repeaters sharing a spot
  (848 of 1,213 sit on their town seat) stay grouped up to the deepest zoom
  (17); clicking such a group fans it out ("spiderfy", circle up to 8,
  spiral beyond; `src/tools/repetidoras/spider.ts`). A click elsewhere,
  zooming, a filter change or Escape folds it back.
- Pre-release change (2026-11-09, user's decision): one meaning per marker
  trait. Shape: circle FM, diamond digital. Fill: solid known site, hollow
  town seat. Color: green inside the radius, navy outside. Groups are
  diamonds when all their repeaters are digital, circles otherwise, with a
  small diamond on the corner when some are digital.
- [x] **M3.9 Release.** Credits (Anatel, OpenFreeMap/OpenMapTiles/OSM,
  Mapterhorn/Copernicus, OpenTopoMap if used) on the tool and `/sobre`;
  approximate-position explanation; registry entry to `available`; full
  review (keyboard, phone, Safari, axe). The user signs off. Then test a
  CHIRP import in the real application.
  Released 2026-11-09 on the user's "ship it", after a three-part review
  (UI code, libraries and workflows, browser QA in WebKit and Chromium).
  Fixed then: races in the group fan-out and trail drops, focus return in
  Safari, a visible "Limpar" (phones have no right click; Android long
  press no longer clears), overlay entries for repeaters Anatel drops now
  warn instead of breaking every deploy, CSV formula injection, repeated
  headings and unchecked callsigns in correction issues, GPX edge cases,
  link length, a retry for the daily push. RepeaterMap split into
  mapLayers, mapSpider and markerImages. Still for the user: test a real
  CHIRP import and the correction workflow on a real issue.
- Post-release (2026-11-09, user's decisions): status reports the user
  pasted from recent repeater updates. 16 repeaters marked `onAir: false`
  with the report date (archived or off-air reports; Curitiba, Ponta Grossa,
  Guaratuba, Mafra, Garuva, Campo Alegre, Barra Mansa, Marmeleiro); PY1JCB
  145.250 in Barra Mansa without tone (PY1LAC's replacement, whose 88.5 was
  dropped); PS8VMP on the air. All `unverified`. New `onAirDate` field.
  Off-air repeaters are gray on the map, last in the list, and left out of
  the CHIRP file.

Done early (2026-11-09, user's request), hidden for now: drop a GPX file on
the map to see the repeaters along the trail (`src/lib/tracks/`,
`src/tools/repetidoras/useTrack.ts`, `TrackDrop.tsx`). Tracks and routes,
no waypoints; the corridor is the radius on each side; the list and the
CHIRP file are in walking order ("km 12 da trilha"); the trail goes in the
link after `#` (simplified to about 3,000 characters), so it can be shared.
Later the same day (user's request) the trail became visible: a pixel-art
"open trail" button (folded map with an upload arrow) replaced "Minha
localização" next to "Ir", so phones can open a GPX too. Still to do:
readers for KML/KMZ, GeoJSON and TCX (one entry each in `read.ts`).

Line of sight, done 2026-11-09 (user's choices): a "Visada" section in the
repeater details (terrain profile with Earth bulge, the line between
antennas and 60% of the first Fresnel zone; verdict livre / no limite /
bloqueada with where) and the verdict in list rows, worked out in the
background. Only for repeaters with a known or probable site; town seats get
an explanation instead. Fixed heights: 1.5 m for the person, 15 m for the
repeater. From the picked point, or along a trail from its nearest spot.
Elevation from the map's Mapterhorn tiles (zoom 12, a surface model, so roofs
and trees count; obstacles within 250 m of either end are ignored).
`src/lib/radio/los.ts`, `src/lib/dem/terrarium.ts`,
`src/tools/repetidoras/elevation.ts`, `useLineOfSight.ts`, `LineOfSight.tsx`.

### Vetting (planned with the user, 2026-11-11)

The maintainer starts vetting repeaters by hand, starting with RJ. A report
from someone else that a repeater works counts as vetted; "não abriu" counts
as off the air (both the user's calls, 2026-11-11). Each repeater gets a status,
worked out in the browser from the overlay:

- **Fora do ar** (red): `onAir: false`. Never goes stale.
- **Conferida** (green): `checked` within the last 90 days.
- **Conferida há mais de 3 meses** (yellow): `checked` older than that.
- **Nunca conferida** (gray): no `checked` date.

Map markers do not change (their color stays inside/outside/off the air).
The status shows in the results list and the detail panel, always with a
word or label as well as the color.

- [x] **M3.10 Vetting fields and status.** Done 2026-11-11 (`src/lib/repeaters/vetting.ts`). Overlay fields `checked` (ISO
  date) and `checkedHow` (free text: "teste no ar, abriu com 88,5"),
  validated in `validateOverlay`; a vetting entry also clears `unverified`.
  `vettingStatus(entry, today)` in `src/lib/repeaters/` returns one of the
  four states. Document the fields in `docs/overlay.md`. Tests, including the
  90-day boundary and off-air winning over a recent check.
- [x] **M3.11 Vetting sheet (hidden).** Done 2026-11-11; opens on RJ.
  "Não abriu" and "fora do ar" became one result; the date sits under the
  result and today's status inside the repeater cell, so the table fits a
  wider window (`Desktop wide`); cards below 80rem. A page only the maintainer knows
  about, `/repetidoras/conferir`: `noindex`, not in the registry, the menus
  or the sitemap. A spreadsheet with one row per repeater (virtualized),
  filters for UF, município and current status, and sorting. Columns:
  indicativo, frequência, município, current status and data; editable cells
  as dropdowns where the values are fixed (resultado: abriu / não abriu =
  fora do ar; subtom: the CTCSS list, sem tom, DCS; como:
  teste meu no ar / escuta / relato de terceiro), plus position (lat, lon or
  "aqui" from GPS), modes, date (today by default) and a comment. Edited rows
  are highlighted. The draft autosaves in the browser (an unsent draft) and
  can be exported and imported as JSON, so nothing is lost if storage is
  cleared or the work moves to another device. "Exportar" downloads and
  copies only the edited rows. Works at phone width.
- [x] **M3.12 Apply script.** Done 2026-11-11. An imported entry stays
  `unverified` while its imported position is unconfirmed. `scripts/repeaters/apply-checks.ts <file>`
  validates an export and merges it into `data/repeaters/overlay.json`
  (sets `checked`, `checkedHow`, tone, position, modes, `onAir`; keeps the
  rest), then prints a summary of what changed. Logic pure and tested.
- [x] **M3.13 Status in the tool.** Done 2026-11-14. Changed with the user
  the same day: "não abriu" is now its own result (`failed`, a red outline),
  no longer the same as off the air, since it may only mean out of reach;
  the sheet's GPS button records where the test was made from instead of
  the antenna's position. Later the same day (user's choices): a failed test
  only lowers confidence (green to yellow; gray stays gray, with the failure
  in the text), the red outline went to the 11 single-editor off-air reports
  from October (`offAirUnconfirmed`, "relatada fora do ar, não
  confirmada"), and map groups made only of off-air repeaters are gray.
  Filter: Todas | Conferidas | Fora do ar
  (`?situacao=`). Applied the Alto da Boa Vista checks (2026-11-14) and the
  user's own Campinas tests from March 2023 (`private/`).
  A small status icon beside the callsign
  in each list row (with an accessible label); in the detail panel a
  "Situação" row as the last fact after "Licença" (replacing "No ar"), such
  as "conferida em 11/11/2026 (teste no ar)". A "Situação" filter in the
  search, kept in the URL. Review at phone width, Safari engine, axe.

- [x] **M3.14 Filters on phones.** Done 2026-11-14 (user's request). Below
  40rem, band, mode and status fold behind a "Filtros" button beside the
  radius ("Filtros (2)" when any is on, with a "Filtrando: 2 m ·
  Conferidas" line), so the map starts about half a screen higher. Desktop
  unchanged. Map controls in Portuguese ("Aproximar", "Afastar"), and no
  tooltips on touch screens, where Safari left "Zoom in" stuck.
- [ ] **M3.15 Design cleanup.** Planned with the user 2026-11-14 from phone
  screenshots. One pass over the repeater tool; check every change at phone
  and desktop widths, Safari engine, axe.
  - *List rows.* (a) The mode badge ("D-STAR") wraps onto a line of its own
    under the frequency: move it to the start of the second line, and keep
    the first line (callsign, frequency and shift, distance) from wrapping.
    (b) When the second line wraps, a "·" starts the new line and values
    split ("88,5 / Hz"): make each item unbreakable and keep the separator
    with the item before it. (c) The gray "nunca conferida" square on almost
    every row is noise: draw the square only when there is something to say
    (green, yellow, red, outline). (d) "posição aproximada" repeats on 128 of
    131 rows, which the header already counts: mark the rare rows whose site
    is known instead. (e) "subtom desconhecido" is long for a row: shorter
    wording.
  - *Results header.* The count, two big download buttons and the CHIRP note
    stack up before the first row on a phone: one line of count and
    "Limpar", smaller download buttons in one row, the note under them.
  - *Detail panel.* (f) "Saída" repeats the frequency in the header: put
    input and shift in the header line and drop the row. (g) The source line
    "Correção de Conferência (teste no ar, de …), em …" repeats Situação and
    reads oddly: say what changed and when, or nothing when Situação already
    says it. (h) Position says "sede de Teresópolis" while the note says
    "Local: Alto do Soberbo": show the site name in the Posição row.
  - *Intro panel.* Six paragraphs, with two legends written as prose, are
    long on a phone: a small visual key drawn with the real markers and
    status squares, plus two short how-to sentences.
  - *Window.* The control bar takes two rows at 1280 px because Situação
    wraps: a shorter slider or tighter gaps so it fits in one. On phones the
    status bar text wraps to two lines: a shorter text there.

### Field vetting (planned with the user, 2026-11-15)

Speed up vetting in two halves: plan at home where to go, then work through
what is near you on the phone. Most repeaters sit at their town's seat (in
RJ, 140 of 143), so a real line of sight to each repeater cannot drive the
ranking yet: it rests on how many repeaters still need a check around a spot
and on how open the spot's own horizon is. The user's idea: precomputed,
reachable stops with a wide view, valued by repeater density.

- [x] **M3.16 Quick mode on the sheet.** Done 2026-11-15. A "Perto de mim"
  mode on `/repetidoras/conferir`: follows the GPS (or starts from a stop
  passed in the URL, `?modo=perto&ponto=lat,lon&de=nome`), lists the
  repeaters within 10–100 km across state lines, nearest first, with the
  distance and direction ("8,8 km O") and whether the position is only the
  town seat. One tap for "Abriu" or "Não abriu" records today's date and
  where you are (three decimals); tapping again takes it back. "Mais…" opens
  the repeater in the full sheet. New "Mostrar" option "A conferir" (never,
  old, failed since, reported off the air). Pure part in
  `quickResult`/`fromText` (`src/lib/repeaters/vettingDraft.ts`).
- [x] **M3.17 Stops and their horizons.** Done 2026-11-15. A curated list
  of 17 RJ stops (`scripts/stops/rj.json`; positions from OpenStreetMap,
  looked up once by hand) and `node scripts/stops/build.ts`, which reads
  Mapterhorn's relief tiles (decoded with `sharp`, a dev dependency, decided
  by the user), moves each summit to the highest pixel nearby, works out a
  72-direction horizon (terrain within 10 km, Earth curvature included) and
  writes `data/repeaters/stops.json`. It refuses to write when a stop's
  altitude is more than 100 m from OpenStreetMap's (a wrong position).
  Scoring in `src/lib/repeaters/stops.ts`: each repeater that needs a check
  within the radius counts 1 up to 15 km, falling to 0.3 at the radius, and a
  quarter when the stop's horizon is blocked in its direction
  (`src/lib/radio/horizon.ts`). The user prunes the list: some stops are
  hard to reach (Pedra da Gávea, Agulhas Negras) or may be closed (Sumaré).
- [x] **M3.18 Planning page.** Done 2026-11-15. `/repetidoras/conferir/plano`,
  hidden like the sheet and linked from its intro (and back). The repeater
  map with the repeaters that need a check and the stops in gold; stops
  ranked by score, or, once an outing has started, by what each adds to it
  (a repeater counts only for what it gains over the stops already chosen).
  Opening a stop lists what it reaches with distance, direction and "atrás de
  um morro"; clicking anywhere on the map scores that point, its horizon
  worked out in the browser. An outing (in the URL,
  `?roteiro=pico-da-tijuca;-22.970,-43.250`) downloads one CHIRP file with
  every repeater it reaches, each under the stop that hears it best, in the
  order of the day, and links each stop to the sheet's quick mode.

Later (not in this milestone): anonymous "confirmo que funciona" votes (a small
Netlify Function + Blobs); a coverage map (where a repeater reaches).

## M4 — APRS symbols (`/aprs`)

Goal: the user's APRS symbol search, rebuilt inside this site: find a symbol
by name or code, see it large, and learn how to type it.

### What exists (reviewed 2026-11-09)

- <https://github.com/rberaldo/aprs-symbol-search>, plain HTML/CSS/JS, last
  changed April 2024. The old domain aprs.tools is dead: no redirect needed.
- Data: 188 entries (94 primary `/`, 92 alternate `\`, 2 placeholders
  `Skip1`/`Skip2`), 29 marked unused. Fields: `code` (table + character),
  `description`, `tocall`, `unused`. Portuguese descriptions in
  `symbols/symbols-pt-br.js` were written by the user; English in
  `symbols.json`.
- Behaviour: one search box filters by description, code or tocall
  (case-insensitive substring); hovering a symbol shows code and description.
  Hover does not work well on phones.
- Images: one 1024×768 sprite taken from **hessu/aprs-symbols**. Hessu's repo
  now ships one sheet per table (`png/aprs-symbols-64-0.png` primary,
  `-1` alternate; 16×6 grid of 64 px, cell index = character code − 33, e.g.
  `!` = 0, `>` = 29) plus `@2x` versions, and an overlay sheet (`-2`).
  Terms: each symbol's source is documented in its COPYRIGHT.md and allows
  reuse; the README asks users to link to
  <https://github.com/hessu/aprs-symbols>.
- The old footer says "73 de PU2URT" (the user's previous callsign).

### Decisions (with the user, 2026-11-09)

- Scope: port + detail panel. Overlays stay a later idea.
- "How to type it": the code, explained as table + character. Nothing about
  specific apps or radios for now.
- Portuguese only. Not carried over: English names, the Pix link, tocall
  search.

### Tasks

- [x] **M4.1 Get the code (user).**
- [x] **M4.2 Review and plan.** This section.
- [x] **M4.3 Data and images.** Done 2026-11-09: 159 symbols; two bugs in the
  old Portuguese data fixed on import (see docs/data-sources.md). Write `data/aprs/symbols.json` once from the
  old repo's Portuguese list: `table` (`/` or `\`), `char`, `description`;
  drop the placeholders and the unused entries (the old site hid them too).
  Vendor hessu's `aprs-symbols-64-0/1.png` and their `@2x` versions into
  `public/aprs/` with a short `README` naming the source, commit and link.
  Note the import in `docs/data-sources.md`. No pipeline: the data is static.
- [x] **M4.4 Library.** Done 2026-11-09 (`src/lib/aprs/symbols.ts`, 13 tests);
  sheet positions checked visually against hessu's images. `src/lib/aprs/`: types, sprite position from table and
  character, and search that ignores case and accents and matches the code
  ("/>" or ">"), the character alone, or words in the description (all words
  must match, in any order). Tests for positions (`!` → 0, `>` → 29, last
  cell), search cases, and that every entry has a non-empty description.
- [x] **M4.5 Interface.** Done 2026-11-09; page `/aprs` is live but unlinked
  until M4.6. Shared tool styles extracted to `src/styles/tool.css`
  (callsign tool pixel-identical). The island is `client:only`: a
  server-rendered list was hydrated with stale icons when opened from a link.
  `src/pages/aprs/index.astro` (fit layout, like the
  callsign tool) and `src/tools/aprs/`: search box; a "Tabela" segmented
  control (Todas | Primária `/` | Alternativa `\`); a grid of symbol tiles
  (icon plus code, crisp on retina via `image-set`); clicking or Enter
  opens a detail panel with the icon large, the description, and "Como
  digitar": table (with its character) + character = code, and a Copiar
  button for the code. URL state `?q=&tabela=&simbolo=`. Reuse the interior
  style and the callsign tool's patterns (search, segmented control, panel);
  extract shared pieces into `src/components/` only where both tools need
  them unchanged.
- [x] **M4.6 Credits and release.** Released 2026-11-09 as "Símbolos APRS"
  with the user's go-ahead; hessu credited in the status bar and on `/sobre`.
  Credit hessu/aprs-symbols on the tool
  (status bar or panel footer) and on `/sobre`. Registry entry to
  `available`. Review: keyboard, phone, Safari engine, axe. The user signs
  off.

## M5 — Installable and offline

Asked for by the user on 2026-12-06 (it was "offline use" under Ideas).

- [x] **M5.1 Web app manifest.** Done 2026-12-06. `/manifest.webmanifest`
  is built from `src/site.ts` and the registry (`src/lib/pwa/manifest.ts`):
  standalone display, desktop teal, one shortcut per available tool. Icons
  are rasterized from the pixel grids at build time (`src/lib/pwa/png.ts`,
  `/icons/*.png`): 192 and 512 for any purpose, maskable versions inside
  the safe circle, a 180 px apple-touch-icon, 96 px shortcut icons. New
  `site.shortName` ("Gambiarras") for the home screen.
  Done when: Chromium reports no installability or manifest errors.
- [x] **M5.2 Offline.** Done 2026-12-06. `src/pwa/integration.ts` bundles
  `src/pwa/sw.ts` into `dist/sw.js` after each build, with every built file
  and a content hash (`src/lib/pwa/precache.ts`; skips `/componentes`, the
  404 page and `.txt` files). Pages are network first (4 s, then the kept
  copy), other site files come from the cache, and an update downloads only
  the files whose hash changed. Map tiles, fonts and sprites from
  OpenFreeMap and Mapterhorn are kept as they are seen (cap 1000 entries,
  oldest dropped); the style and the tile index go to the network first.
  Verified in Chromium and WebKit with the preview server stopped and the
  browser offline: every page, callsign search, APRS, repeater list and the
  map areas seen before all work; an update fetched only the changed page.
- [x] **M5.3 Check on real devices (user).** Done 2026-12-12: the user
  installed it and it worked. After deploying: install from
  Safari on the iPhone (Compartilhar → Adicionar à Tela de Início) and from
  Chrome on Android or desktop; use it in airplane mode. Watch the bottom of
  the screen in the installed iPhone app: the taskbar may sit under the home
  indicator (the viewport does not use `viewport-fit=cover`).

## Ideas / later

Not planned. Move one into a milestone only when the user asks.

- Field vetting: a real line of sight from each stop to each repeater once
  repeater positions are confirmed (today almost all are town seats); stop
  candidates found automatically from OpenStreetMap's peaks and viewpoints,
  and stops outside RJ; a small horizon drawing (a 360° silhouette) in the
  stop's details.
- Callsigns: arrow-key navigation inside the grid (today Tab reaches only the
  rendered cells; search is the keyboard path to any callsign); a shortlist
  of favorites ("Acompanhar") with a shareable link; special event
  callsigns (`ZV`–`ZZ`); islands in the UI; an alternative phonetic
  alphabet; spoken phonetics.
- APRS: overlays (alternate symbols with a digit or letter on top; hessu's
  overlay sheet makes this possible); typing help for specific apps and
  radios (Direwolf, APRSdroid, Yaesu, Kenwood); best-practice tips per
  symbol.
- Repeaters: DMR details from RadioID or BrandMeister (check their terms
  first); other bands; other export formats; a "repeaters near me" view.
- Site: a search box on the landing page once there are many tools; a
  changelog page; a "Copiar link" button for sharing a view from the
  installed app, which has no address bar.
- Desktop widget for the next ISS pass (time and peak elevation), studied
  2026-11-11. Grayed until location is granted; clicking it asks for
  permission (decided), and if refused it stays gray with a note on how to
  allow it. Plan: daily CelesTrak TLE for the ISS into `data/sats/` (own
  workflow, stale warning after ~3 days); passes computed in the browser with
  `satellite.js` in `src/lib/sats/`, tested against Gpredict or Heavens-Above;
  location never leaves the browser. Costs: first JavaScript on the landing
  page (keep the island tiny, load the rest only once location is
  available), a new desktop component separate from the tool registry, and a
  near-daily data commit and deploy. Open: widget form (icon with a label,
  mini window, or taskbar tray), widget only or also a `/satelites` page,
  which passes count (peak ≥ 10°, any above the horizon, or visible only).
- New tools: to be suggested by the user.

## Decision log

| Date | Decision |
|---|---|
| 2026-11-08 | PT-BR only; Win95 look; fully static Astro site on Netlify. |
| 2026-11-08 | Menu bar is site navigation only (other tools and meta pages). |
| 2026-11-08 | Callsign tool: pattern and word search, phonetics and CW; class and state are search filters, not a wizard; no shortlist for now. |
| 2026-11-08 | Repeaters: all 2 m and 70 cm, mode flagged, CHIRP export for FM only. |
| 2026-11-08 | Build order: callsigns, then repeaters, then the existing APRS tool, which stays a placeholder until then. |
| 2026-11-08 | Anatel open data is the source for both tools. RepeaterBook's API is not used. |
| 2026-11-08 | Repeater tones and exact positions come from an overlay the user maintains by hand; visitor suggestions need the user's approval; no request to PY2CER. |
| 2026-11-08 | Daily data refresh is a plain scheduled script that fetches about 3.3 MB and commits only on change. |
| 2026-11-09 | Repository: public `rberaldo/radio-gambiarras` on GitHub. |
| 2026-11-09 | Design: Win95 frame, modern interior ("modern design drawn with 1995's tools"); web-safe semantic colors. See CLAUDE.md. |
| 2026-11-09 | APRS: port the old symbol search with a detail panel; typing help = table + character; Portuguese only; aprs.tools is dead. |
| 2026-11-09 | APRS symbol tool released. UI refactored onto shared `src/ui/` blocks; fonts W95FA + Departure Mono; guidelines in docs/ui-guidelines.md. |
| 2026-11-09 | Repeater map planned: MapLibre Gaia-like topo (OpenFreeMap + Mapterhorn + contours), radius 50 km (10–150), CSV + CHIRP, Netlify Forms corrections with approval, own Netlify team; votes and GPX later. |
| 2026-11-09 | Repeater corrections via GitHub Issues + label `aprovada` + Action (Netlify Forms dropped; no separate Netlify team needed). |
| 2026-11-09 | Site name: Rádio Gambiarras. Jokes (404, loading messages) left for the user to write later. |
| 2026-11-09 | Quarantine history seeded from an April 2025 third-party snapshot, marked as uncertain. |
| 2026-11-14 | Vetting: "não abriu" is a failed test, not "fora do ar", and only lowers green to yellow; checks record where they were made from; unconfirmed off-air reports shown as such. |
| 2026-11-15 | Field vetting: quick mode by distance on the sheet, plus a hidden planning page ranking precomputed stops (horizon from relief, `sharp` in scripts only) by the repeaters they reach that need a check. |
| 2026-11-15 | Vetting: new result "ouvida" (heard on the air, did not open): counts as checked and on the air, and keeps the failed test on the same day. |
| 2026-11-15 | Vetting: checks no longer say how they were made (own test, listening, report); the result and where from are enough. Older overlay entries keep their wording. |
| 2026-12-06 | Installable web app: manifest and icons generated from `site.ts`, the registry and the pixel icons; standalone display. |
| 2026-12-06 | Offline: the whole site is kept by a service worker on the first visit (about 4 MB); map areas already seen are kept too (cap 1000 tiles). |
