# Longevity OS — `data/`

Everything the exercise library, the KOT program and the history importer read or
produce. Nothing here is hand-edited except where this file says so.

## Files

| File | Kind | Committed? | Produced by |
| --- | --- | --- | --- |
| `raw/free-exercise-db.json` | downloaded corpus (876 exercises) | **no** — gitignored | `scripts/ingest-exercises.ts` (re-downloads when missing) |
| `raw/gymvisual-exercises.json` | downloaded corpus (1,324 exercises + GIFs, 17 MB with all 10 languages) | **no** — gitignored | `scripts/ingest-exercises.ts` (re-downloads when missing) |
| `raw/gymvisual-NOTICE.md` | the media licence | no | fetched alongside the corpus |
| `raw/movekit-catalogue.json` | downloaded catalogue (711 MoveKit animations, metadata only) | **no** — gitignored | `scripts/ingest-movekit.ts` (re-downloads when missing) |
| `exercises.json` | **generated** — the merged library (`Exercise[]`) | yes | `scripts/ingest-exercises.ts` |
| `exercise-media.json` | **generated** — media URLs keyed by exercise id, plus the attribution notice | yes | `scripts/ingest-exercises.ts` |
| `curated-exercises.json` | **hand-authored** — KOT, McGill Big 3, plyo ladder, DB conditioning, cardio pseudo-exercises | yes | `scripts/curated-exercises.ts` (the TS file is the source of truth) |
| `reports/media-coverage.md` | **generated** — coverage %, fuzzy matches to review, KOT gaps | yes | `scripts/ingest-exercises.ts` |
| `reports/kot-reconciliation.md` | **generated** — diff between Seth's spreadsheets and the public scaffold | yes | `scripts/ingest-kot.ts` |
| `movekit-crosswalk.json` | **generated** — every MoveKit animation mapped onto our slugs, with the pack tier that carries it. No media URLs. | yes | `scripts/ingest-movekit.ts` |
| `movekit-previews.json` | **generated** — watermarked MoveKit preview clips keyed by our slug | yes | `scripts/ingest-movekit.ts` |
| `reports/import-review.json` | **generated** — normalized sets + unmatched names for the import review screen | yes | `scripts/import-csv.ts` |
| `reports/movekit-coverage.md` | **generated** — what a MoveKit pack would and would not buy, priced | yes | `scripts/ingest-movekit.ts` |

Related, outside this directory:

| Path | Kind |
| --- | --- |
| `programs/kot/program.json` | hand-authored from the PUBLIC scaffold (RESEARCH §7). Read its `_note`. Must be reconciled against Seth's own sheets. |
| `docs/programs/kot/raw/` | Seth's KOT spreadsheets — local only, gitignored |
| `docs/imports/raw/` | Seth's Fitbod/Strong/Hevy exports — local only, gitignored |

## Regenerating

```sh
npm install --no-save tsx          # tsx is the only tool these scripts need

npx tsx scripts/ingest-exercises.ts   # raw corpora → exercises.json, exercise-media.json, media-coverage.md
npx tsx scripts/curated-exercises.ts  # curated-exercises.ts → curated-exercises.json
npx tsx scripts/ingest-kot.ts         # Seth's sheets vs programs/kot/program.json → kot-reconciliation.md
npx tsx scripts/import-csv.ts         # docs/imports/raw/*.csv → reports/import-review.json
npx tsx scripts/ingest-movekit.ts     # MoveKit catalogue → movekit-crosswalk.json, movekit-coverage.md
npx tsx scripts/validate-data.ts      # validates all of the above against packages/engine/src/types.ts
```

The ingest is **deterministic**: identical inputs produce byte-identical outputs
(every object key is sorted, every array is sorted, no timestamps). A rerun that
changes a file means an input or a mapping table changed — check the diff.

Both `ingest-kot.ts` and `import-csv.ts` take `--dir=<path>` to read from
somewhere other than their default source directory.

### Pre-commit check

```sh
printf '#!/bin/sh\nnpx tsx scripts/validate-data.ts\n' > .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

`validate-data.ts` checks every record against the types in
`packages/engine/src/types.ts` (canonical `Equipment` / `Region` /
`MovementPattern` unions, region loads in 0–1, resolvable program slugs and
prerequisites) and exits 1 printing the offending record.

## Where the judgement lives

The loose source vocabularies are translated into the canonical unions by the
exported, commented tables in **`scripts/lib/vocab.ts`**:
`FREE_EXERCISE_DB_EQUIPMENT`, `GYM_VISUAL_EQUIPMENT`, `NAME_EQUIPMENT_HINTS`,
`MUSCLE_REGION_WEIGHTS`, `PATTERN_RULES`, `ECCENTRIC_DOMINANT_PATTERNS`,
`PLYO_CONTACT_RULES`. They are meant to be read and corrected by a human — fix
a mapping there and re-run the ingest rather than editing `exercises.json`.

Two things worth knowing about the sources:

- Gym Visual's `sled machine` means the **45° leg press sled**, not a push sled.
- Gym Visual's `weighted` means bodyweight **plus** an added implement.

Fuzzy name joins are deliberately conservative and **every one is listed in
`reports/media-coverage.md` for review** — a discriminating token (single,
reverse, seated, incline, …) on only one side, or a disagreement about which
body region is loaded, vetoes the pair.

## Licence position

- **`yuhonas/free-exercise-db`** — metadata and static images are released under
  the **Unlicense (public domain)**. No attribution obligations; we use it as the
  metadata spine.
- **`hasaneyldrm/exercises-dataset` (Gym Visual media)** — the GIFs and 180×180
  thumbnails are **© Gym visual**, redistributed with permission and
  **attribution required**. The credit

  > **© Gym visual — https://gymvisual.com/**

  **MUST remain visible in-app** wherever this media is displayed (settings →
  credits at minimum). Every media record carries the notice in its
  `attribution` field, `exercise-media.json` carries it at the top level, and
  `scripts/validate-data.ts` fails the build if a GIF ever loses it. Media is
  distributed at 180×180 only. The non-media dataset (names, categories,
  muscles, instructions) is MIT. See `raw/gymvisual-NOTICE.md`; Gym visual's own
  terms are at https://gymvisual.com/content/3-terms-and-conditions-of-use, and
  cloning this repo grants no rights to their media.
- **Curated records** (`curated-exercises.json`) — written for this project.
  No third-party rights attach; no media by definition, which is why each one
  carries a written cue and full instructions.
- **`programs/kot/program.json`** — assembled from the *publicly described*
  Knees Over Toes structure in `docs/RESEARCH_FOUNDATION.md` §7. Not affiliated
  with or licensed from ATG. It is a placeholder until Seth's own program data
  replaces it.

## MoveKit

`movekit-crosswalk.json` and `reports/movekit-coverage.md` describe a library we
have **not** bought. The split matters:

- **Catalogue metadata** — names, aliases, muscles, equipment, movement pattern,
  difficulty, MET, pack membership. **CC BY 4.0**, free for commercial use with
  attribution: *Exercise metadata: MoveKit — https://movekit.com (CC BY 4.0)*.
  That is what is committed here.
- **The animations** — licensed on purchase only ($199–$399 one-time,
  movekit.com/pricing). The watermarked files on `previews.movekit.com` are
  licensed for *local development, staging and evaluation only*; they may not be
  shipped, and no MoveKit media URL belongs in `data/` or in any fixture.

`ingest-movekit.ts` downloads no media file. If a pack is ever bought, the
crosswalk says which file illustrates which exercise; until then it says exactly
what the money would and would not buy.

### The previews the app currently shows

The app plays the **free watermarked previews** from `previews.movekit.com` —
keyless, public, and the same files MoveKit links from its own CC BY 4.0
dataset. Their licence covers "local development, staging and evaluation only",
which is what this is: Seth's own single-user app, deciding whether the clean
clips are worth buying. Nothing is redistributed and no raw file is served from
our own storage.

Two generated files carry them:

- `data/movekit-previews.json` — the full map, our slug to MoveKit slug.
- `apps/web/src/lib/fixtures/movekit-media.ts` — the same map as TypeScript,
  because Vercel's Root Directory is `apps/web` and nothing outside it exists at
  build time. `movekitMedia(slug)` returns the `ExerciseMedia` block.

Clip and poster URLs are derived from the slug (`{BASE}/{slug}/video.mp4` and
`/poster-thumb.webp`), not stored twice.

**If a pack is bought**, point `BASE` at wherever the clean files are hosted and
every card switches over; nothing else changes.

Read `reports/movekit-coverage.md` after every regeneration. Its *Every demo
card, side by side* table is the one that catches a pairing that looks right in
a slug table and is wrong on screen.
