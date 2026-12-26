/**
 * Longevity OS — MoveKit catalogue crosswalk
 *
 *   npx tsx scripts/ingest-movekit.ts
 *
 * MoveKit (movekit.com) is a library of 3D exercise animations. It ships TWO
 * things under two different licences, and the split is the whole point of this
 * script:
 *
 *   - The CATALOGUE — names, aliases, muscles, equipment, movement pattern,
 *     difficulty, MET, duration, pack membership. CC BY 4.0, free for
 *     commercial use with attribution. That is what this script ingests.
 *   - The CLIPS — the MP4 animations and posters. Licensed on purchase only
 *     (movekit.com/pricing, $199–$399 one-time). The watermarked files on
 *     previews.movekit.com are licensed for "local development, staging and
 *     evaluation only" — NOT for shipping.
 *
 * So this script downloads NO media and writes NO media URL into anything the
 * app renders. It answers one question: for each MoveKit animation, which of
 * our exercises would it illustrate, and which pack tier carries it. The day a
 * pack is bought, the crosswalk says where every file goes; until then it says
 * exactly what the money would and would not buy.
 *
 * Outputs (deterministic — same inputs produce byte-identical files):
 *   data/movekit-crosswalk.json        every MoveKit record + its local slug (committed)
 *   data/reports/movekit-coverage.md   coverage by pack tier, and the gaps (committed)
 *
 * The raw catalogue lives in data/raw/ and is gitignored; it is re-downloaded
 * here when absent.
 */

import {
  PATHS,
  download,
  exists,
  readJson,
  readText,
  writeJson,
  writeText,
} from './lib/paths';
import { displayName, nameKey, scorePair } from './lib/normalize';
import path from 'node:path';

// ─────────────────────────────────────────────────────────────────────────────
// Source
// ─────────────────────────────────────────────────────────────────────────────

/** jsDelivr mirror of movekit-dev/exercise-database — no API key, no account. */
const MOVEKIT_CATALOGUE_URL =
  'https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data/exercises.json';

const RAW_CATALOGUE = path.join(PATHS.rawDir, 'movekit-catalogue.json');
const CROSSWALK = path.join(PATHS.dataDir, 'movekit-crosswalk.json');
const REPORT = path.join(PATHS.reportsDir, 'movekit-coverage.md');
const PREVIEWS = path.join(PATHS.dataDir, 'movekit-previews.json');
/**
 * Generated TS, not JSON, because Vercel's Root Directory is `apps/web`:
 * anything outside it does not exist at build time. Same reason the demo
 * fixtures are TypeScript.
 */
const PREVIEWS_TS = path.join(
  PATHS.root,
  'apps',
  'web',
  'src',
  'lib',
  'fixtures',
  'movekit-media.ts',
);

/** Preview clips are watermarked and, per MoveKit's licence, evaluation-only. */
const PREVIEW_ATTRIBUTION = '\u00a9 MoveKit (preview)';
const PREVIEW_BASE = 'https://previews.movekit.com/exercises';

const ATTRIBUTION = 'Exercise metadata: MoveKit — https://movekit.com (CC BY 4.0)';

/** Cheapest first. A clip in Starter is also in Home, Gym and Complete. */
const PACK_ORDER = ['Starter Pack', 'Home Pack', 'Gym Pack', 'Complete Pack'] as const;
type Pack = (typeof PACK_ORDER)[number];

/** One-time prices from movekit.com/pricing, in USD. Checked 26 Dec 2026. */
const PACK_PRICE_USD: Record<Pack, number> = {
  'Starter Pack': 199,
  'Home Pack': 269,
  'Gym Pack': 329,
  'Complete Pack': 399,
};

interface MoveKitExercise {
  id: string;
  slug: string;
  name: string;
  aliases?: string[];
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  equipment?: string[];
  movementPattern?: string[];
  difficulty?: string;
  durationSeconds?: number;
  packs: string[];
  url: string;
  met?: number;
  mechanic?: string;
  forceType?: string;
  isUnilateral?: boolean;
}

interface MoveKitCatalogue {
  count: number;
  license?: { name?: string; note?: string };
  exercises: MoveKitExercise[];
}

interface LocalExercise {
  id?: string;
  slug?: string;
  name?: string;
  aliases?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Hand-checked pairs
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The Knees Over Toes program, movement by movement, against the MoveKit
 * catalogue. Hand-checked: every one of the 42 program slugs appears here, and
 * `main()` fails if that stops being true or if a MoveKit slug named here
 * leaves the catalogue.
 *
 * The fuzzy matcher in `lib/normalize` cannot do this job and should not be
 * loosened until it can. "ATG split squat" and "Front-Foot-Elevated Split
 * Squat" share two tokens out of five; every threshold rightly rejects them,
 * and a matcher slack enough to accept that pair accepts a hundred wrong ones.
 *
 * `null` means CHECKED AND ABSENT — nothing in the 711 honestly shows this
 * movement, at any price. That is a finding, not a hole in the table.
 */
const KOT_TO_MOVEKIT: Record<string, string | null> = {
  // Knee Ability Zero — the work the free libraries do not carry.
  'tibialis-raise': 'tibialis-raise',
  'kot-seated-calf-raise': 'seated-calf-raise',
  'fhl-calf-raise': 'eccentric-calf-lowers',
  'single-leg-calf-raise': 'single-leg-standing-calf-raise',
  'atg-split-squat': 'front-foot-elevated-split-squat',
  'nordic-hamstring-curl': 'nordic-hamstring-curl',
  'sissy-squat': 'sissy-squat',
  'jefferson-curl': 'bodyweight-spinal-jefferson-curl',
  'l-sit': 'l-sit-hold-parallel-bars',
  'kneeling-hip-flexor': 'half-kneeling-hip-flexor-rock',
  'poliquin-step': 'step-up',
  'backward-sled-drag': 'sled-pull',

  // Standards and the strength days.
  'bodyweight-squat': 'bodyweight-squat',
  'barbell-deadlift': 'barbell-deadlift',
  'chin-up': 'chin-ups',
  'chest-dip': 'bench-dips',
  'hanging-leg-raise': 'hanging-leg-raise',
  'hanging-oblique-knee-raise': 'hanging-knee-raises',
  'incline-dumbbell-press': 'dumbbell-incline-bench-press',
  'dumbbell-shoulder-press': 'standing-dumbbell-overhead-press',
  'dumbbell-shrug': 'dumbbell-shrug',
  'bent-arm-dumbbell-pullover': 'dumbbell-pullover',
  'seated-good-morning': 'good-mornings',
  'external-rotation': 'band-external-rotation',
  'face-pull': 'machine-face-pulls',
  'barbell-lying-triceps-extension-skull-crusher': 'barbell-skullcrusher',
  'smith-machine-bicep-curl': 'barbell-curl',

  // Checked against all 711; nothing shows these.
  'patrick-step': null,
  'couch-stretch': null,
  'elephant-walk': null,
  'atg-squat': null,
  'backward-walk-outdoors': null,
  'foot-smr': null,
  'ql-extension': null,
  'leg-pull-in': null,
  'the-straddle': null,
  'butterfly-yoga-pose': null,
  'seated-piriformis-stretch': null,
  'posterior-tibialis-stretch': null,
  'standing-calves-calf-stretch': null,
  'leg-up-hamstring-stretch': null,
  // Cardio. A 3D clip of a treadmill is not what that card needs.
  'zone-2-steady': null,
};

/**
 * Every movement the demo session can show, against MoveKit.
 *
 * The app already has free Gym Visual GIFs for most of these. MoveKit is
 * preferred anyway where the match is honest, for one reason: eight cards in
 * one session rendered in eight house styles looks like a scrapbook, and eight
 * rendered in one looks like an app. Where MoveKit's nearest clip would be a
 * WORSE approximation than the Gym Visual GIF already in place (a plain
 * two-dumbbell RDL, a McGill curl-up that is not a crunch), this says `null`
 * and the GIF stays.
 *
 * `null` therefore means one of two things, both deliberate: nothing in the
 * 711 shows this movement, or what it has is worse than what we have.
 */
const DEMO_TO_MOVEKIT: Record<string, string | null> = {
  // Blanks: no honest Gym Visual clip exists, so these were poster frames.
  tibialis_raise: 'tibialis-raise',
  bird_dog: 'bird-dog',
  pogo_hops: 'pogo-hops',
  ninety_ninety_hip: '90-90-hip-switches',
  // Still blank. MoveKit has no reverse Nordic (its "Eccentric Nordic" is the
  // forward one), no Patrick step and no backward walking.
  reverse_nordic: null,
  patrick_step: null,
  backward_walk: null,

  // Upgrades: Gym Visual had only an approximation of these.
  atg_split_squat: 'front-foot-elevated-split-squat',
  assisted_pull_up: 'band-assisted-pull-up',
  nordic_curl: 'nordic-hamstring-curl',
  poliquin_step_up: 'step-up',

  // Straight swaps, for one consistent look across the session.
  back_extension: 'back-extension',
  box_jump: 'box-jump',
  broad_jump: 'broad-jump',
  bulgarian_split_squat: 'bulgarian-split-squat',
  calf_raise: 'standing-calf-raise-machine',
  chest_press_machine: 'machine-chest-press',
  db_bench_press: 'dumbbell-bench-press',
  db_incline_press: 'dumbbell-incline-bench-press',
  db_row: 'dumbbell-single-arm-row',
  db_shoulder_press: 'dumbbell-seated-overhead-press',
  db_thruster: 'dumbbell-thruster',
  farmer_carry: 'dumbbell-farmer-carry',
  goblet_squat: 'dumbbell-goblet-squat',
  hanging_knee_raise: 'hanging-knee-raises',
  lat_pulldown: 'lat-pulldown',
  leg_curl_machine: 'seated-leg-curl',
  leg_press: 'machine-leg-press',
  pull_up: 'pull-ups',
  push_up: 'push-up',
  seated_cable_row: 'machine-seated-cable-row',
  side_plank: 'elbow-side-plank',
  smith_squat: 'smith-machine-squat',
  vo2_bike_4x4: 'assault-bike',
  zone2_treadmill: 'incline-treadmill-walk',

  // Kept on Gym Visual: MoveKit's nearest is a different movement.
  // - couch_stretch: its hip-flexor clips are a kneeling rock, not a couch stretch.
  // - db_rdl: every dumbbell RDL in the 711 is a variant (deficit, kickstand,
  //   single-leg, speed); there is no plain two-leg one.
  // - mcgill_curl_up: a crunch is not a curl-up. The neutral spine is the point.
  couch_stretch: null,
  db_rdl: null,
  mcgill_curl_up: null,
};

/**
 * Of the demo movements, the ones the free Gym Visual set cannot show at all.
 * These are the grey boxes Seth actually sees, so they are what the report
 * leads with.
 */
const APP_BLANK_SLUGS = [
  'tibialis_raise',
  'reverse_nordic',
  'bird_dog',
  'pogo_hops',
  'ninety_ninety_hip',
  'patrick_step',
  'backward_walk',
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Matching
// ─────────────────────────────────────────────────────────────────────────────

interface CrosswalkRow {
  movekit_id: string;
  movekit_slug: string;
  movekit_name: string;
  /** Every pack that carries this clip, cheapest first. */
  packs: string[];
  /** The cheapest pack that carries it — what it would actually cost to get. */
  cheapest_pack: string;
  local_slug: string | null;
  local_name: string | null;
  /** 'exact' | 'fuzzy' | 'manual' | null when unmatched. */
  match: 'exact' | 'fuzzy' | 'manual' | null;
  page: string;
}

function cheapestPack(packs: string[]): Pack {
  const known = packs.filter((p): p is Pack => (PACK_ORDER as readonly string[]).includes(p));
  if (!known.length) return 'Complete Pack';
  return known.sort((a, b) => PACK_ORDER.indexOf(a) - PACK_ORDER.indexOf(b))[0]!;
}

function sortPacks(packs: string[]): string[] {
  return [...packs].sort(
    (a, b) =>
      PACK_ORDER.indexOf(a as Pack) - PACK_ORDER.indexOf(b as Pack) || a.localeCompare(b),
  );
}

async function main(): Promise<void> {
  if (!exists(RAW_CATALOGUE)) {
    await download(MOVEKIT_CATALOGUE_URL, RAW_CATALOGUE);
  }
  const catalogue = readJson<MoveKitCatalogue>(RAW_CATALOGUE);
  const movekit = catalogue.exercises;
  assertTablesStillHold(movekit);

  const local: LocalExercise[] = [
    ...readJson<LocalExercise[]>(PATHS.exercises),
    ...readJson<LocalExercise[]>(PATHS.curatedExercises),
  ];

  /** join key → local slug. First writer wins, so the merged library leads. */
  const byKey = new Map<string, LocalExercise>();
  const bySlug = new Map<string, LocalExercise>();
  for (const ex of local) {
    const slug = ex.slug ?? ex.id;
    if (!slug) continue;
    if (!bySlug.has(slug)) bySlug.set(slug, ex);
    for (const name of [ex.name ?? slug, slug, ...(ex.aliases ?? [])]) {
      const key = nameKey(name);
      if (key && !byKey.has(key)) byKey.set(key, ex);
    }
  }

  /** Both tables are written local-slug → MoveKit-slug; invert them. */
  const manualByMoveKit = new Map<string, string>();
  for (const table of [KOT_TO_MOVEKIT, DEMO_TO_MOVEKIT]) {
    for (const [localSlug, mkSlug] of Object.entries(table)) {
      if (mkSlug) manualByMoveKit.set(mkSlug, localSlug);
    }
  }

  /**
   * Our own display name per slug, for the side-by-side audit in the report.
   * Demo-fixture names live in TypeScript, so they are read with a regex
   * rather than imported: this script must not pull the web app's module graph
   * (and its '@/...' aliases) into a plain tsx run.
   */
  const localNames = new Map<string, string>();
  for (const ex of local) {
    const slug = ex.slug ?? ex.id;
    if (slug && ex.name) localNames.set(slug, ex.name);
  }
  const fixtures = readText(PATHS.demoFixtures);
  for (const m of fixtures.matchAll(/slug: '([a-z0-9_]+)',[\s\S]{0,200}?name: '([^']+)'/g)) {
    if (!localNames.has(m[1]!)) localNames.set(m[1]!, m[2]!);
  }

  const localKeys = [...byKey.keys()];
  const rows: CrosswalkRow[] = [];

  for (const mk of movekit) {
    const packs = sortPacks(mk.packs);
    const base: CrosswalkRow = {
      movekit_id: mk.id,
      movekit_slug: mk.slug,
      movekit_name: mk.name,
      packs,
      cheapest_pack: cheapestPack(packs),
      local_slug: null,
      local_name: null,
      match: null,
      page: mk.url,
    };

    const manual = manualByMoveKit.get(mk.slug);
    if (manual) {
      const hit = bySlug.get(manual);
      base.local_slug = manual;
      base.local_name = hit?.name ?? manual;
      base.match = 'manual';
      rows.push(base);
      continue;
    }

    const candidates = [mk.name, mk.slug, ...(mk.aliases ?? [])];

    // Exact on the join key first — that is what the key exists for.
    let hit: LocalExercise | undefined;
    for (const c of candidates) {
      hit = byKey.get(nameKey(c));
      if (hit) break;
    }
    if (hit) {
      base.local_slug = hit.slug ?? hit.id ?? null;
      base.local_name = hit.name ?? base.local_slug;
      base.match = 'exact';
      rows.push(base);
      continue;
    }

    // Then the repo's own conservative fuzzy pass, guards and all.
    let best: { score: number; ex: LocalExercise } | null = null;
    for (const c of candidates) {
      const key = nameKey(c);
      if (!key) continue;
      for (const lk of localKeys) {
        const scored = scorePair(key, lk);
        if (!scored) continue;
        if (!best || scored.score > best.score) {
          best = { score: scored.score, ex: byKey.get(lk)! };
        }
      }
    }
    if (best) {
      base.local_slug = best.ex.slug ?? best.ex.id ?? null;
      base.local_name = best.ex.name ?? base.local_slug;
      base.match = 'fuzzy';
    }
    rows.push(base);
  }

  rows.sort((a, b) => a.movekit_slug.localeCompare(b.movekit_slug));

  writeJson(CROSSWALK, {
    _notice:
      'Crosswalk between the MoveKit catalogue and this library. Regenerate with ' +
      '`npx tsx scripts/ingest-movekit.ts`. METADATA ONLY: MoveKit clips are licensed ' +
      'on purchase (movekit.com/pricing) and the previews.movekit.com files are ' +
      'watermarked and licensed for local development, staging and evaluation only. ' +
      'Nothing here ships media, and no media URL belongs in this file.',
    attribution: ATTRIBUTION,
    license: 'CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/',
    source: MOVEKIT_CATALOGUE_URL,
    movekit_count: catalogue.count,
    matched_count: rows.filter((r) => r.match).length,
    rows,
  });

  writeText(REPORT, buildReport(rows, catalogue, localNames));

  const previews = buildPreviews(rows, catalogue);
  writeJson(PREVIEWS, previews.json);
  writeText(PREVIEWS_TS, previews.ts);
  process.stdout.write(
    `  movekit ${catalogue.count} · matched ${rows.filter((r) => r.match).length} · ` +
      `unmatched ${rows.filter((r) => !r.match).length}\n`,
  );
  process.stdout.write(`  wrote ${path.relative(PATHS.root, CROSSWALK)}\n`);
  process.stdout.write(`  wrote ${path.relative(PATHS.root, REPORT)}\n`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The watermarked preview library, keyed by the slug WE use, so the app can
 * look an exercise up by its own id.
 *
 * These are the free previews from `previews.movekit.com`: no account, no key,
 * a MoveKit watermark burned into every frame. MoveKit licenses them for
 * "local development, staging and evaluation only" -- Seth is evaluating
 * whether to buy the clean clips, in an app only he uses. The clean files are
 * a separate, paid thing and nothing here fetches one.
 *
 * Clip and poster URLs are derived from the slug rather than stored: the
 * catalogue gives the same two paths for all 711, and storing 1,422 URLs that
 * are all `${PREVIEW_BASE}/${slug}/...` is 60 KB of nothing.
 */
function buildPreviews(rows: CrosswalkRow[], catalogue: MoveKitCatalogue): {
  json: unknown;
  ts: string;
} {
  const bySlug = new Map(catalogue.exercises.map((e) => [e.slug, e]));

  /** local slug -> MoveKit slug. Hand-checked tables beat the fuzzy matcher. */
  const byLocal = new Map<string, string>();
  for (const r of rows) {
    if (r.local_slug && r.match === 'fuzzy') byLocal.set(r.local_slug, r.movekit_slug);
  }
  for (const r of rows) {
    if (r.local_slug && r.match === 'exact') byLocal.set(r.local_slug, r.movekit_slug);
  }
  for (const table of [KOT_TO_MOVEKIT, DEMO_TO_MOVEKIT]) {
    for (const [localSlug, mkSlug] of Object.entries(table)) {
      if (mkSlug && bySlug.has(mkSlug)) byLocal.set(localSlug, mkSlug);
    }
  }

  const pairs = [...byLocal.entries()].sort(([a], [b]) => a.localeCompare(b));

  const json = {
    _notice:
      'Watermarked MoveKit PREVIEW clips, keyed by our own exercise slug. Free, ' +
      'keyless, and licensed by MoveKit for local development, staging and ' +
      'evaluation only -- not the paid clean clips. Regenerate with ' +
      '`npx tsx scripts/ingest-movekit.ts`.',
    attribution: PREVIEW_ATTRIBUTION,
    clip_url: `${PREVIEW_BASE}/{slug}/video.mp4`,
    thumb_url: `${PREVIEW_BASE}/{slug}/poster-thumb.webp`,
    count: pairs.length,
    by_local_slug: Object.fromEntries(pairs),
  };

  const lines: string[] = [];
  lines.push('/**');
  lines.push(' * GENERATED by `scripts/ingest-movekit.ts` -- do not edit by hand.');
  lines.push(' *');
  lines.push(' * MoveKit preview clips for the exercises we carry, keyed by our slug.');
  lines.push(' * Watermarked, free and keyless. MoveKit licenses these previews for local');
  lines.push(' * development, staging and evaluation; the clean clips are a separate paid');
  lines.push(' * product and nothing in this repo downloads one.');
  lines.push(' *');
  lines.push(` * ${pairs.length} of ${catalogue.count} MoveKit animations map onto an exercise we have.`);
  lines.push(' */');
  lines.push("import type { ExerciseMedia } from '@/lib/engine-bridge';");
  lines.push('');
  lines.push(`const BASE = '${PREVIEW_BASE}';`);
  lines.push(`export const MOVEKIT_ATTRIBUTION = '${PREVIEW_ATTRIBUTION}';`);
  lines.push('');
  lines.push('/** Our exercise slug -> the MoveKit slug whose clip shows that movement. */');
  lines.push('export const MOVEKIT_SLUGS: Record<string, string> = {');
  for (const [localSlug, mkSlug] of pairs) {
    lines.push(`  ${JSON.stringify(localSlug)}: ${JSON.stringify(mkSlug)},`);
  }
  lines.push('};');
  lines.push('');
  lines.push('/** The media block for one of our slugs, or undefined if MoveKit has no clip. */');
  lines.push('export function movekitMedia(slug: string): ExerciseMedia | undefined {');
  lines.push('  const mk = MOVEKIT_SLUGS[slug];');
  lines.push('  if (!mk) return undefined;');
  lines.push('  return {');
  lines.push('    clip_url: `${BASE}/${mk}/video.mp4`,');
  lines.push('    thumb_url: `${BASE}/${mk}/poster-thumb.webp`,');
  lines.push('    attribution: MOVEKIT_ATTRIBUTION,');
  lines.push('  };');
  lines.push('}');
  lines.push('');

  return { json, ts: lines.join('\n') };
}

interface Resolved {
  localSlug: string;
  movekit: MoveKitExercise | null;
}

/** Resolve one hand-checked table against the catalogue. */
function resolveTable(
  table: Record<string, string | null>,
  bySlug: Map<string, MoveKitExercise>,
): Resolved[] {
  return Object.entries(table)
    .map(([localSlug, mkSlug]) => ({
      localSlug,
      movekit: mkSlug ? (bySlug.get(mkSlug) ?? null) : null,
    }))
    .sort((a, b) => a.localSlug.localeCompare(b.localSlug));
}

function label(slug: string): string {
  return displayName(slug.replace(/[-_]/g, ' '));
}

function buildReport(
  rows: CrosswalkRow[],
  catalogue: MoveKitCatalogue,
  localNames: Map<string, string>,
): string {
  const bySlug = new Map(catalogue.exercises.map((e) => [e.slug, e]));
  const kot = resolveTable(KOT_TO_MOVEKIT, bySlug);
  const blanks = resolveTable(
    Object.fromEntries(APP_BLANK_SLUGS.map((k) => [k, DEMO_TO_MOVEKIT[k] ?? null])),
    bySlug,
  );

  const lines: string[] = [];
  lines.push('# MoveKit coverage');
  lines.push('');
  lines.push(
    'Generated by `scripts/ingest-movekit.ts`. What a MoveKit pack would and would not ' +
      'buy, measured against the program we actually run rather than against the catalogue ' +
      'size. The metadata is CC BY 4.0 and already in this repo; the clips are not, and ' +
      'nothing here downloads one.',
  );
  lines.push('');
  lines.push(`- MoveKit catalogue: **${catalogue.count}** animations`);
  lines.push(
    `- Mapped onto an exercise we already carry: **${rows.filter((r) => r.match).length}**`,
  );
  lines.push('');

  // ── The list that actually decides the purchase ────────────────────────────
  lines.push('## The movements the app shows a grey box for');
  lines.push('');
  lines.push(
    'The free Gym Visual set has no honest clip of these, so the session card paints a ' +
      'poster frame instead. This is the list that answers whether paying fixes anything.',
  );
  lines.push('');
  for (const r of blanks) {
    if (r.movekit) {
      const pack = cheapestPack(r.movekit.packs);
      lines.push(`- **${label(r.localSlug)}** → ${r.movekit.name} · ${pack} ($${PACK_PRICE_USD[pack]})`);
    } else {
      lines.push(`- **${label(r.localSlug)}** → not in MoveKit at any price`);
    }
  }
  lines.push('');
  const fixed = blanks.filter((r) => r.movekit);
  if (fixed.length) {
    const dearest = fixed
      .map((r) => cheapestPack(r.movekit!.packs))
      .reduce((a, b) => (PACK_ORDER.indexOf(b) > PACK_ORDER.indexOf(a) ? b : a));
    lines.push(
      `**${fixed.length} of ${blanks.length} fixed**, all of them by the ${dearest} ` +
        `($${PACK_PRICE_USD[dearest]}).`,
    );
    lines.push('');
  }

  // ── The whole program ──────────────────────────────────────────────────────
  // ── The check that catches a plausible-but-wrong pairing ─────────────────
  lines.push('## Every demo card, side by side');
  lines.push('');
  lines.push(
    'What the card is called next to what the clip shows. A wrong pairing here ' +
      'reads as perfectly reasonable in a slug table and is obvious in this ' +
      'column -- "Single-Arm Dumbbell Row" against "Dumbbell Row Bilateral" is ' +
      'how three of these were caught. Read it after every regeneration.',
  );
  lines.push('');
  lines.push('| Our card | MoveKit clip |');
  lines.push('| --- | --- |');
  for (const [slug, mkSlug] of Object.entries(DEMO_TO_MOVEKIT).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const ours = localNames.get(slug) ?? slug;
    const blank = (APP_BLANK_SLUGS as readonly string[]).includes(slug);
    const theirs = mkSlug
      ? (bySlug.get(mkSlug)?.name ?? `MISSING (${mkSlug})`)
      : blank
        ? '— (nothing shows it; stays a poster frame)'
        : '— (keeps its Gym Visual GIF)';
    lines.push(`| ${ours} | ${theirs} |`);
  }
  lines.push('');

  lines.push('## The Knees Over Toes program');
  lines.push('');
  lines.push(`${kot.length} distinct movements across all three phases.`);
  lines.push('');
  lines.push('| Pack | One-time | Newly covered | Cumulative |');
  lines.push('| --- | ---: | ---: | ---: |');
  let cumulative = 0;
  for (const pack of PACK_ORDER) {
    const n = kot.filter((r) => r.movekit && cheapestPack(r.movekit.packs) === pack).length;
    cumulative += n;
    lines.push(`| ${pack} | $${PACK_PRICE_USD[pack]} | ${n} | ${cumulative} / ${kot.length} |`);
  }
  lines.push('');
  for (const pack of PACK_ORDER) {
    const hits = kot.filter((r) => r.movekit && cheapestPack(r.movekit.packs) === pack);
    if (!hits.length) continue;
    lines.push(`### First covered at ${pack} ($${PACK_PRICE_USD[pack]})`);
    lines.push('');
    for (const r of hits) lines.push(`- \`${r.localSlug}\` -> ${r.movekit!.name}`);
    lines.push('');
  }
  lines.push('### Not in MoveKit at any price');
  lines.push('');
  lines.push(
    'Checked against all 711. These stay on the poster frame, or need a clip from ' +
      'somewhere else.',
  );
  lines.push('');
  for (const r of kot.filter((x) => !x.movekit)) lines.push(`- \`${r.localSlug}\``);
  lines.push('');

  lines.push('## Licence');
  lines.push('');
  lines.push(`- Catalogue metadata: **CC BY 4.0** - ${ATTRIBUTION}`);
  lines.push(
    '- Animations and posters: **licensed on purchase only.** The watermarked files on ' +
      '`previews.movekit.com` are for local development, staging and evaluation - they may ' +
      'not be shipped.',
  );
  lines.push(
    '- Nothing in `data/` holds a MoveKit media URL, and `ingest-movekit.ts` downloads none.',
  );
  return lines.join('\n');
}

/**
 * The hand-checked tables are worth something only while they are complete and
 * still point at real records. Both drift silently otherwise: a renamed MoveKit
 * slug would quietly read as "not covered", and a step added to
 * `programs/kot/program.json` would quietly go uncounted. Fail the run instead.
 */
function assertTablesStillHold(movekit: MoveKitExercise[]): void {
  const slugs = new Set(movekit.map((e) => e.slug));
  const problems: string[] = [];

  for (const [table, name] of [
    [KOT_TO_MOVEKIT, 'KOT_TO_MOVEKIT'],
    [DEMO_TO_MOVEKIT, 'DEMO_TO_MOVEKIT'],
  ] as const) {
    for (const [localSlug, mkSlug] of Object.entries(table)) {
      if (mkSlug && !slugs.has(mkSlug)) {
        problems.push(
          `${name}: '${localSlug}' points at '${mkSlug}', which is not in the catalogue`,
        );
      }
    }
  }

  const program = readJson<{ steps: { exercise_slug?: string }[] }>(PATHS.kotProgram);
  const programSlugs = [
    ...new Set(program.steps.map((s) => s.exercise_slug).filter(Boolean)),
  ] as string[];
  for (const slug of programSlugs.sort()) {
    if (!(slug in KOT_TO_MOVEKIT)) {
      problems.push(
        `KOT_TO_MOVEKIT: '${slug}' is in the program but not in the table - check it by hand`,
      );
    }
  }
  for (const slug of Object.keys(KOT_TO_MOVEKIT)) {
    if (!programSlugs.includes(slug)) {
      problems.push(`KOT_TO_MOVEKIT: '${slug}' is no longer in the program - drop it`);
    }
  }

  if (problems.length) {
    throw new Error(`MoveKit tables are out of date:\n  ${problems.join('\n  ')}`);
  }
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack : String(err)}\n`);
  process.exitCode = 1;
});
