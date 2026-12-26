/**
 * Longevity OS — Mechanical Demands
 *
 * What an exercise ASKS OF THE BODY, independent of what it is called.
 *
 * Why this module exists
 * ----------------------
 * Injury blocking used to work two ways, and both leaked:
 *
 *   1. String matching on `injury.aggravators` against the exercise name.
 *      "No loaded hinge of any kind" cannot be written as a string. It would
 *      have to enumerate deadlift, RDL, good morning, bent-over row, kettlebell
 *      swing, Jefferson curl, rack pull, back extension, hyperextension... and
 *      the 1,938th exercise added to the library next week bypasses all of it
 *      silently. A ban that a future data import can walk straight through is
 *      not a ban.
 *
 *   2. Region load above a pain threshold (6/10). A MANAGED prior injury sits
 *      at 1-3/10 by definition -- that is what managed means. So the rule never
 *      fired for exactly the injuries that need a permanent restriction, and
 *      fired hardest for the acute ones that were already obvious.
 *
 * So demands are DERIVED from what the record already states -- pattern,
 * equipment, mechanic, plyo contacts, region loads -- rather than hand-tagged.
 * Derivation means a new exercise is classified the moment it lands, by the
 * same rules as every exercise before it. Nothing is tagged by hand except the
 * handful of records the rules genuinely cannot see (`DEMAND_OVERRIDES`), and
 * those are listed in one place where they can be read and argued with.
 *
 * A demand is a statement about mechanics, never about a person. "This loads a
 * flexed spine" is a property of a Jefferson curl. Whether that matters is a
 * property of the athlete, and lives in `INJURY_RESTRICTIONS`.
 */

import type { Exercise, Region } from './types.js';

// ─────────────────────────────────────────────────────────────────────────────
// The vocabulary
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Deliberately short. Every demand here exists because some restriction needs
 * it; a demand nothing blocks is noise that still has to be kept correct.
 */
export const DEMANDS = [
  /** Hip hinge carrying external load. Deadlifts, RDLs, good mornings. */
  'loaded_hinge',
  /** Torso unsupported and near-horizontal under load. Bent-over rows. */
  'bent_over',
  /** Spine compressed by a load it carries. Back squats, loaded carries overhead. */
  'axial_spinal_load',
  /** Spine moving into flexion while loaded. Jefferson curls, weighted sit-ups. */
  'loaded_spinal_flexion',
  /** Torso rotating against resistance. Russian twists, cable chops. */
  'loaded_rotation',
  /** Load travelling behind the head. Behind-neck press, overhead swings. */
  'behind_neck',

  /** Both feet leave the ground. Jumps, plyos, skipping. */
  'jumping',
  /** Repeated ground impact. Running, sprinting, stair climbing. */
  'repetitive_impact',
  /** Body weight driven through the ball of the foot. Calf raises, sprint starts. */
  'forefoot_load',

  /** Staggered stance with the rear foot loaded. Split squats, Bulgarians. */
  'split_stance',
  /** Stepping forward into a decelerating knee. Forward lunges. */
  'forward_lunge',
  /** Knee travelling deep under load, past a bench-height squat. */
  'deep_knee_flexion',
] as const;

export type Demand = (typeof DEMANDS)[number];

// ─────────────────────────────────────────────────────────────────────────────
// Derivation
// ─────────────────────────────────────────────────────────────────────────────

/** Matched against slug AND name, both lowercased. */
interface SlugRule {
  readonly any: readonly string[];
  readonly demands: readonly Demand[];
  /** When present, the rule only fires if none of these also appear. */
  readonly unless?: readonly string[];
}

/**
 * Name-based rules are a SUPPLEMENT to the structural rules below, never the
 * whole story. They exist for mechanics the structured fields cannot express:
 * a cable woodchop is `pattern: 'rotation'` and so is a controlled thoracic
 * rotation drill, but only one of them is loaded.
 */
const SLUG_RULES: readonly SlugRule[] = [
  { any: ['deadlift', 'romanian', 'rdl', 'good-morning', 'good_morning', 'rack-pull', 'hyperextension', 'back-extension'], demands: ['loaded_hinge'] },
  { any: ['swing'], demands: ['loaded_hinge'] },
  { any: ['bent-over', 'bent_over', 'bentover', 'pendlay', 'yates'], demands: ['bent_over', 'loaded_hinge'] },
  { any: ['jefferson'], demands: ['loaded_spinal_flexion', 'loaded_hinge'] },
  { any: ['sit-up', 'situp', 'crunch', 'toes-to-bar', 'v-up'], demands: ['loaded_spinal_flexion'] },
  { any: ['behind-the-neck', 'behind-neck', 'behind_neck'], demands: ['behind_neck'] },
  { any: ['woodchop', 'wood-chop', 'russian-twist', 'landmine-twist', 'oblique-twist'], demands: ['loaded_rotation'] },
  { any: ['calf-raise', 'calf_raise', 'heel-raise', 'pogo', 'toe-raise'], demands: ['forefoot_load'] },
  { any: ['jump', 'plyo', 'bound', 'hop', 'skip', 'double-under', 'depth-drop'], demands: ['jumping', 'forefoot_load'] },
  { any: ['sprint', 'run', 'jog', 'stair', 'treadmill'], demands: ['repetitive_impact'], unless: ['walk'] },
  { any: ['split-squat', 'split_squat', 'bulgarian'], demands: ['split_stance', 'deep_knee_flexion'] },
  { any: ['lunge'], demands: ['forward_lunge', 'split_stance'], unless: ['reverse', 'backward', 'rear'] },
  { any: ['pistol', 'shrimp', 'single-leg-squat'], demands: ['deep_knee_flexion'] },
  { any: ['sissy', 'atg-squat', 'deep-squat'], demands: ['deep_knee_flexion'] },
];

/**
 * Leg machines that support the torso and cap the range mechanically. These do
 * not carry the deep-knee-flexion demand on pattern alone.
 */
const SUPPORTED_LEG_MACHINES = new Set(['leg_press', 'leg_extension', 'hack_squat', 'selectorized_machine']);

/** Equipment that means the load is carried by the spine when standing. */
const AXIAL_EQUIPMENT = new Set([
  'barbell',
  'fixed_barbell',
  'trap_bar',
  'smith_machine',
  'ez_curl_bar',
  'sandbag',
]);

function hasText(ex: Exercise, needles: readonly string[]): boolean {
  const hay = `${ex.slug} ${ex.name} ${ex.aliases.join(' ')}`.toLowerCase().replace(/_/g, '-');
  return needles.some((n) => hay.includes(n.replace(/_/g, '-')));
}

function loads(ex: Exercise, region: Region, atLeast = 0.5): boolean {
  return (ex.region_loads[region] ?? 0) >= atLeast;
}

/** True when the movement carries external resistance at all. */
function isLoaded(ex: Exercise): boolean {
  return ex.equipment.some((e) => e !== 'bodyweight' && e !== 'yoga_mat' && e !== 'foam_roller');
}

/**
 * Every demand this exercise makes. Pure, and derived from the record alone so
 * that the same exercise always classifies the same way.
 */
export function deriveDemands(ex: Exercise): Set<Demand> {
  const out = new Set<Demand>();
  const add = (...ds: readonly Demand[]) => ds.forEach((d) => out.add(d));

  // ── Structural: what the pattern alone tells us ──────────────────────────
  if (ex.pattern === 'hinge' && isLoaded(ex)) add('loaded_hinge');
  if (ex.pattern === 'jump') add('jumping', 'forefoot_load');
  if (ex.pattern === 'sprint') add('repetitive_impact', 'forefoot_load');
  if (ex.pattern === 'rotation' && isLoaded(ex)) add('loaded_rotation');
  if (ex.pattern === 'lunge') add('split_stance');

  // Ground contacts are counted for plyometric accounting; a movement that has
  // them is by definition leaving the ground.
  if (ex.plyo_contacts_per_rep > 0) add('jumping', 'forefoot_load');

  // A bar on the back or in the hands while standing is spinal load. Machines
  // that seat and support the athlete are not, which is why equipment decides
  // this rather than the pattern.
  if (
    ex.equipment.some((e) => AXIAL_EQUIPMENT.has(e)) &&
    (ex.pattern === 'squat' || ex.pattern === 'hinge' || ex.pattern === 'lunge' || ex.pattern === 'carry')
  ) {
    add('axial_spinal_load');
  }
  if (loads(ex, 'low_back', 0.6) && isLoaded(ex)) add('axial_spinal_load');

  // Squats go deep unless something says otherwise. "To a box" and "to a
  // bench" are the standard ways of saying otherwise.
  //
  // Supported leg machines are exempt: the machine fixes the bar path and the
  // athlete sets the stop, which is a different risk from an unsupported deep
  // squat under bodyweight. A leg press is one of the SAFEST knee-dominant
  // options available at Planet Fitness, and a filter that bans it has
  // misunderstood the restriction. Depth on a machine is Seth's call, not the
  // app's -- the app cannot see where he sets the carriage.
  if (
    ex.pattern === 'squat' &&
    !hasText(ex, ['box', 'bench', 'parallel', 'quarter', 'partial']) &&
    !ex.equipment.some((e) => SUPPORTED_LEG_MACHINES.has(e))
  ) {
    add('deep_knee_flexion');
  }

  // ── Name-based: mechanics the structured fields cannot see ───────────────
  for (const rule of SLUG_RULES) {
    if (!hasText(ex, rule.any)) continue;
    if (rule.unless && hasText(ex, rule.unless)) continue;
    add(...rule.demands);
  }

  // ── Overrides: the handful the rules get wrong ───────────────────────────
  const override = DEMAND_OVERRIDES[ex.slug];
  if (override) {
    for (const d of override.remove ?? []) out.delete(d);
    for (const d of override.add ?? []) out.add(d);
  }

  return out;
}

/**
 * Exercises the rules misclassify, with the reason. Keep this short: a long
 * override table means the rules are wrong and should be fixed instead.
 */
export const DEMAND_OVERRIDES: Record<string, { add?: Demand[]; remove?: Demand[] }> = {
  // A hip thrust is a hip extension with the spine supported on a bench. It
  // scores as a hinge on pattern and it is not the hinge that hurts backs.
  'barbell-hip-thrust': { remove: ['loaded_hinge', 'axial_spinal_load'] },
  'dumbbell-hip-thrust': { remove: ['loaded_hinge', 'axial_spinal_load'] },
  'glute-bridge': { remove: ['loaded_hinge', 'axial_spinal_load'] },
  // Back extensions on a 45° bench are trained hip extension, but the lumbar
  // IS the moving joint under load. Keep the hinge demand on them.

  // Seated and chest-supported rows take the torso out of it entirely.
  'chest-supported-dumbbell-row': { remove: ['bent_over', 'loaded_hinge'] },
  'machine-seated-cable-row': { remove: ['bent_over', 'loaded_hinge'] },
  'seated-cable-row': { remove: ['bent_over', 'loaded_hinge'] },

  // Walking is impact only in the sense that everything is. The slug rule
  // catches it via "run"/"stair" neighbours; make sure it stays clear.
  'incline-treadmill-walk': { remove: ['repetitive_impact'] },
  'backward-walk-outdoors': { remove: ['repetitive_impact'] },

  // The tibialis raise is the opposite of forefoot loading: the forefoot is
  // what lifts, with the heel planted. It is knee-rehab work, not calf work.
  'tibialis-raise': { remove: ['forefoot_load'] },

  // Reverse lunges and step-ups are the approved knee-friendly pattern: no
  // forward deceleration, no rear-foot load.
  'reverse-lunge': { remove: ['forward_lunge', 'split_stance'] },
  'step-up': { remove: ['forward_lunge', 'split_stance'] },
  'poliquin-step': { remove: ['forward_lunge', 'split_stance'] },
};

// ─────────────────────────────────────────────────────────────────────────────
// Restrictions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * What each of Seth's standing injuries forbids, permanently, until he clears
 * it in the app. These are NOT pain-gated: a managed low back sits at 2/10 and
 * still must never see a loaded hinge. That is the whole point.
 *
 * Keyed by `Injury.restriction_key` so the register screen can offer them by
 * name and an injury with no key falls back to the old pain behaviour.
 */
export const INJURY_RESTRICTIONS: Record<string, { label: string; blocks: Demand[]; note: string }> = {
  sesamoid_foot: {
    label: 'Sesamoid fracture (right foot)',
    blocks: ['jumping', 'repetitive_impact', 'forefoot_load'],
    note: 'Healing bone under the ball of the foot. Nothing that lands, pounds, or pushes off the forefoot.',
  },
  low_back: {
    label: 'Lower back (prior PT)',
    blocks: ['loaded_hinge', 'bent_over', 'loaded_spinal_flexion', 'axial_spinal_load'],
    note: 'No loaded hinge of any kind, at any weight, at any pain level.',
  },
  side_upper_back: {
    label: 'Side upper back',
    blocks: ['loaded_rotation', 'behind_neck'],
    note: 'No rotation under load and nothing travelling behind the head.',
  },
  knee_ankle: {
    label: 'Knee + ankle instability',
    blocks: ['split_stance', 'forward_lunge', 'deep_knee_flexion'],
    note: 'Reverse lunges and step-ups only. Squat depth capped at a bench.',
  },
};

/**
 * Every demand forbidden right now. An injury with `resolved_on` set is spent
 * and contributes nothing; everything else contributes its full block list
 * regardless of today's pain score.
 */
export function blockedDemands(injuries: readonly { restriction_key?: string; resolved_on?: string }[]): Set<Demand> {
  const out = new Set<Demand>();
  for (const injury of injuries) {
    if (injury.resolved_on) continue;
    const restriction = injury.restriction_key ? INJURY_RESTRICTIONS[injury.restriction_key] : undefined;
    for (const d of restriction?.blocks ?? []) out.add(d);
  }
  return out;
}

/**
 * Does this exercise ask for something a live injury forbids? Returns the
 * offending demand so the UI can say WHICH mechanic is the problem rather than
 * just hiding the exercise.
 */
export function demandConflict(
  ex: Exercise,
  blocked: ReadonlySet<Demand>,
): { demand: Demand; restriction: string } | null {
  if (blocked.size === 0) return null;
  for (const demand of deriveDemands(ex)) {
    if (!blocked.has(demand)) continue;
    const owner = Object.values(INJURY_RESTRICTIONS).find((r) => r.blocks.includes(demand));
    return { demand, restriction: owner?.label ?? 'an active restriction' };
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Session types
// ─────────────────────────────────────────────────────────────────────────────

/**
 * What a whole session type asks for, irreducibly.
 *
 * Exercise-level filtering cannot catch these. A sprint session is not a list
 * of exercises to be filtered one by one -- it is running, and running is
 * repetitive impact whatever is in it. Without this, a healing sesamoid
 * fracture blocked every individual plyometric in the library and then the
 * engine offered him a sprint day.
 *
 * Only types with an irreducible demand appear. `strength` is absent because
 * the demand depends entirely on which lifts get chosen, and those are
 * filtered individually.
 */
export const SESSION_TYPE_DEMANDS: Record<string, readonly Demand[]> = {
  sprint: ['repetitive_impact', 'forefoot_load'],
  power: ['jumping', 'forefoot_load'],
};

/**
 * Is this whole session type off the table right now? Returns the reason when
 * it is, so the day's list can show it greyed with an explanation rather than
 * silently omitting it -- "no sprinting until you clear the sesamoid" is more
 * useful than an option that quietly never appears.
 */
export function sessionTypeBlocked(
  type: string,
  injuries: readonly { restriction_key?: string; resolved_on?: string }[],
): { blocked: boolean; reason?: string } {
  const required = SESSION_TYPE_DEMANDS[type];
  if (!required) return { blocked: false };

  const blocked = blockedDemands(injuries);
  for (const demand of required) {
    if (!blocked.has(demand)) continue;
    const owner = Object.values(INJURY_RESTRICTIONS).find((r) => r.blocks.includes(demand));
    return { blocked: true, reason: `${owner?.label ?? 'An active restriction'} rules this out until you clear it.` };
  }
  return { blocked: false };
}
