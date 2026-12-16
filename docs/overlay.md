# Repeater overlay

`data/repeaters/overlay.json` holds the corrections the maintainer approved:
CTCSS tone or DCS code, exact position, modes, on-air status, notes, and
repeaters Anatel does not list. The daily job never touches it. The map
merges it with Anatel's data (`src/lib/repeaters/merge.ts`).

## Format

```json
{
  "format": 1,
  "entries": {
    "PY2KJP@146.610": {
      "tone": 88.5,
      "lat": -23.6512,
      "lon": -46.8025,
      "modes": ["FM"],
      "onAir": true,
      "notes": "Pico do Jaraguá",
      "source": "PU1JAZ, teste no ar",
      "date": "2026-11-09"
    }
  }
}
```

- The key is the callsign, `@`, and the output frequency with three
  decimals, exactly as the map shows it.
- `source` and `date` are required: who or what confirmed it, and when.
- `tone` is a standard CTCSS tone in Hz, or `"none"` when the repeater needs
  no tone; leave it out when unknown. Use `dcs` ("023") instead of `tone` for
  DCS repeaters.
- `lat`/`lon` are the repeater's site (decimal degrees, negative south and
  west), not the town.
- `modes`: any of FM, DMR, D-STAR, Fusion, NXDN, P25, M17.
- `onAir`: `true` when confirmed working, `false` when reported off the air.
  Off-air repeaters stay on the map in gray, go to the end of the list and
  are left out of the CHIRP file.
- `onAirDate`: when `onAir` was reported (`AAAA-MM-DD`); the site shows it
  ("relatada fora do ar em 05/10/2026"). An approved issue sets it to the
  approval date.
- `checked`: when the maintainer last vetted the repeater (`AAAA-MM-DD`),
  and `checkedHow`: how and from where ("teste no ar", "escuta, de Alto da
  Boa Vista", "relato de PY1ABC"). Both come from the vetting sheet (see
  below).
- `failed` and `failedHow`: the same for the last test that did not open it.
  Not the same as off the air: the repeater may just be out of reach.
- `offAirUnconfirmed`: `true` on an off-air report nobody has confirmed (one
  person's view, an import); shown as "relatada". A vetting result clears it.
- `unverified`: `true` for bulk-imported entries not yet checked (see below).
- `probablePosition`: `true` when an approved issue vouched for an imported
  entry but not for its imported position: the site credits the issue's
  author and still calls the position "provável". Confirming the position
  (an issue or the vetting sheet) clears it.
- A repeater Anatel does not list also needs `input`, `municipio`, `uf`,
  `lat` and `lon`.

`npm test` validates the file (`validateOverlay` in
`src/lib/repeaters/overlay.ts`) and explains every problem in Portuguese.
Run it before committing a change.

## Vetting

Each repeater shows a status worked out in the browser
(`vettingStatus` in `src/lib/repeaters/vetting.ts`), which says how
confident we are that it works: *fora do ar* when `onAir` is `false` (never
goes stale), or *relatada fora do ar, não confirmada* when
`offAirUnconfirmed` is also set; *conferida* when `checked` is 90 days old
or less; *conferida há mais de 3 meses* after that, or as soon as a later
test fails (`failed` newer than `checked`); *nunca conferida* without
`checked`. A failed test alone says little (distance, terrain, the radio),
so it never makes a repeater worse than that: it only shows in the text. The map lists it beside each callsign and in the details, and
filters by it (`?situacao=conferidas` or `fora-do-ar`).

The maintainer vets repeaters in a hidden sheet at `/repetidoras/conferir`
(not linked, not indexed). It opens on RJ; each row takes a result (abriu,
ouvi no ar mas não abriu, não abriu, or fora do ar for a repeater known to be
down), from where (a place, or the GPS button: coordinates to three decimals,
since the overlay is public), tone, the antenna's position, modes, a date and
a comment. Until 2026-11-15 a row also said how the repeater was checked (own
test, listening, someone's report); that was dropped as unneeded, and older
entries keep their wording ("teste no ar, de …"). The draft lives in the browser; "Exportar JSON" saves the
annotated rows, and

    node scripts/repeaters/apply-checks.ts conferencias-2026-11-11.json

merges them: abriu, ouvida and fora do ar set `onAir`, `onAirDate` and
`checked` (abriu also clears an older `failed`; ouvida, heard on the air
without opening, also sets `failed` to the same day, so it still counts as
checked); não abriu sets only `failed`, and alone confirms nothing. The text
fields say what happened and from where: `checkedHow` "abriu, de Niterói" or
"ouvida sem abrir", `failedHow` "de Niterói", each left out when there is
nothing to say (an imported entry
stays `unverified`); tone, position and modes replace what was there. Comments are
printed, never written. An imported entry keeps `unverified` (and its
source) while its imported position is unconfirmed, so the map keeps calling
that position "provável".

In the field, the sheet's "Perto de mim" mode lists the repeaters around
you, nearest first, with one tap for abriu, ouvi (heard, did not open) or não abriu (dated today, from
where the GPS says you are). The planning page, `/repetidoras/conferir/plano`
(hidden too), ranks precomputed stops by the repeaters within reach that need
a check, builds an outing with one CHIRP file for the day, and opens the
quick mode at each stop. The stops live in `scripts/stops/rj.json`;
`node scripts/stops/build.ts` works out their altitude and horizon from the
relief tiles and writes `data/repeaters/stops.json` (see
`docs/data-sources.md`, "Stops").

## When Anatel drops a repeater

An entry whose repeater no longer appears in Anatel's file, and which does
not describe a repeater of its own (no `input`, `municipio` or `uf`), is an
*orphan*: usually a lapsed licence or a renumbered repeater. Orphans never
block a build or an approval; the map skips them, the build prints a warning,
and the daily job's log shows `::warning::` with their ids. Delete them, or
complete them (input, município, UF, position) to keep the repeater on the
map as one Anatel does not list. An entry that fills only some of those
fields is still an error.

## Bootstrap from RepeaterBook (2026-11-09)

The overlay was seeded once from the maintainer's own RepeaterBook CSV
exports (in `private/`, never committed) with
`node scripts/repeaterbook/import.ts private/RB_*.csv`:

- Only rows whose callsign and output (within 12.5 kHz) match an Anatel
  repeater; the rest are ignored.
- Taken: the CTCSS tone (snapped to the standard list; a blank means
  unknown, not "none"), the modes (EchoLink/IRLP go into the notes), and the
  site name as a note ("Local: Pico Caratuva"). A different town is kept
  only within 60 km of Anatel's município.
- Rows that say nothing beyond "FM" are skipped. Repeaters someone already
  corrected are never touched, so the script can run again safely.
- Entries carry `"unverified": true`. The site shows their data without a
  source line; approving a correction for the repeater clears the flag (and
  sets `probablePosition` if the correction leaves the imported position
  unconfirmed). To list what still needs checking: entries with
  `unverified` or `probablePosition`.

Positions came next, with
`node scripts/repeaterbook/positions.ts private/worldwide_repeaters_*.gpx`:

- RepeaterBook's GPX export: only points with 4+ decimals that are 1 to
  40 km from the município seat (most GPX points are the town centre
  rounded to about 1 km, and some are far off).
- Otherwise the site name in the note, looked up on OpenStreetMap
  (Nominatim, one request per second, answers cached in
  `private/geocode-cache.json`) within 40 km of the town: peaks and hills
  first, then towers, places and neighbourhoods; never streets. One-word
  names must match exactly.
- Both stay `unverified` and show on the map as exact positions.

Sites not found (e.g. Morro do Itaoca, absent from OpenStreetMap) keep the
município seat until a correction arrives.

## More tones from Antena Ativa (2026-11-09)

The maintainer saved Antena Ativa's list of analog repeaters as a PDF
(`private/antenaativa.pdf`, never committed). Tones were added with:

```
pdftotext -layout private/antenaativa.pdf private/antenaativa.txt
node scripts/antenaativa/import.ts private/antenaativa.txt
```

- The list has no callsigns, so a row counts only when its town (with
  abbreviations like "Sta." spelled out) and output frequency match exactly
  one Anatel repeater. Rows in a neighbouring town are not used, even close
  ones: frequencies are reused, and the guesses were often wrong.
- Only the tone is taken, and only where the overlay has none. Tones already
  there (from RepeaterBook or a person) win, even when the list disagrees.
- New tones are `unverified`, with the same neutral source as the first
  import. Running it again is safe.
- The PDF saved on 2026-11-09 lacks the tone column for CE, MG, SC, SE and
  SP (the page cut it off). Save those states again and rerun to fill them.

## Corrections through GitHub issues

People suggest corrections with the issue form "Correção de repetidora"
(`.github/ISSUE_TEMPLATE/correcao-repetidora.yml`). The map's "Sugerir
correção" button opens it prefilled with the repeater id and what the site
shows; "avise sobre uma repetidora nova" opens it with the chosen point.

1. Read the issue. Check it makes sense (tone from someone who tested it,
   a position on a hill rather than in town, a club's announcement...). Edit
   the issue to fix small mistakes, or ask in a comment.
2. Add the label `aprovada`. `.github/workflows/correcoes.yml` parses the
   form (`scripts/repeaters/issue.ts`), merges it into `overlay.json` (blank
   answers keep earlier values; a tone replaces a DCS code and vice versa),
   validates the whole file, commits to main (which deploys the site),
   comments with the applied entry and closes the issue.
3. If the issue cannot be applied, the job comments why and removes the
   label; fix the issue and add the label again.

The source shown on the site is the callsign the person gave (or their
GitHub login), what they said about how they know, and the issue number.

The form is generated: edit the fields in `src/lib/repeaters/correction.ts`
and run `node scripts/repeaters/issue-form.ts`; a test fails if the committed
form is stale. The labels `correcao` (added by the form) and `aprovada` must
exist in the repository.

Apply an issue locally (for testing) with
`ISSUE_BODY="$(cat body.md)" ISSUE_NUMBER=1 ISSUE_AUTHOR=login node scripts/repeaters/apply-issue.ts`.
