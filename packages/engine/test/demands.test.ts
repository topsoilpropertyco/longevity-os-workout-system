/**
 * The safety-critical path.
 *
 * This is the one place in the engine where a bug has physical consequences,
 * so the tests are written as claims about Seth's body rather than as claims
 * about the code: "a deadlift never reaches him while his back is live" is the
 * thing that must stay true, whatever the implementation does next.
 *
 * The cases that matter most are the ones where PAIN IS ZERO. A managed injury
 * reports low pain by definition; the previous pain-threshold filter passed
 * every one of these tests' subjects straight through.
 */

import { describe, expect, it } from 'vitest';
import {
  DEMANDS,
  INJURY_RESTRICTIONS,
  blockedDemands,
  demandConflict,
  deriveDemands,
  type Demand,
} from '../src/demands.js';
import { injuryBlocks } from '../src/exclusions.js';
import type { Exercise, Injury, Region, RegionLoadMap } from '../src/types.js';

// ─────────────────────────────────────────────────────────────────────────────

function regionLoads(partial: Partial<RegionLoadMap> = {}): RegionLoadMap {
  const all: Record<string, number> = {};
  for (const r of [
    'knees_quads', 'posterior_chain', 'low_back', 'shoulders', 'elbows_forearms',
    'calves_achilles', 'spine', 'chest', 'upper_back', 'core', 'hips_glutes', 'neck',
  ]) all[r] = 0;
  return { ...(all as RegionLoadMap), ...partial };
}

function ex(over: Partial<Exercise> & Pick<Exercise, 'slug'>): Exercise {
  return {
    id: over.slug,
    name: over.name ?? over.slug.replace(/-/g, ' '),
    aliases: [],
    pattern: 'horizontal_push',
    force: 'push',
    mechanic: 'compound',
    level: 'intermediate',
    equipment: ['dumbbell'],
    region_loads: regionLoads(),
    load_style: 'per_hand',
    barbell_free: true,
    eccentric_dominant: false,
    plyo_contacts_per_rep: 0,
    instructions: [],
    source: 'curated',
    ...over,
  } as Exercise;
}

/** A live injury with no pain at all — the case the old filter could not see. */
function painless(restriction_key: string): Injury {
  return {
    id: restriction_key,
    region: 'low_back' as Region,
    label: INJURY_RESTRICTIONS[restriction_key]!.label,
    onset: '2026-01-01',
    kind: 'longstanding',
    current_pain: 0,
    aggravators: [],
    restriction_key,
  };
}

const ALL_FOUR = Object.keys(INJURY_RESTRICTIONS).map(painless);

// ─────────────────────────────────────────────────────────────────────────────

describe('the demand vocabulary', () => {
  it('has a restriction that blocks every demand it defines', () => {
    const blocked = new Set(Object.values(INJURY_RESTRICTIONS).flatMap((r) => r.blocks));
    const orphans = DEMANDS.filter((d) => !blocked.has(d));
    // A demand nothing blocks is dead weight that still has to be kept correct.
    expect(orphans, `unused demands: ${orphans.join(', ')}`).toEqual([]);
  });

  it('only names demands that exist', () => {
    for (const [key, r] of Object.entries(INJURY_RESTRICTIONS)) {
      for (const d of r.blocks) {
        expect(DEMANDS, `${key} blocks unknown demand "${d}"`).toContain(d);
      }
    }
  });
});

describe('derivation', () => {
  const cases: Array<[string, Partial<Exercise> & Pick<Exercise, 'slug'>, Demand]> = [
    ['a barbell deadlift is a loaded hinge', { slug: 'barbell-deadlift', pattern: 'hinge', equipment: ['barbell'] }, 'loaded_hinge'],
    ['an RDL is a loaded hinge', { slug: 'dumbbell-romanian-deadlift', pattern: 'hinge' }, 'loaded_hinge'],
    ['a good morning is a loaded hinge', { slug: 'good-mornings', pattern: 'hinge', equipment: ['barbell'] }, 'loaded_hinge'],
    ['a bent-over row is bent over', { slug: 'bent-over-barbell-row', pattern: 'horizontal_pull', equipment: ['barbell'] }, 'bent_over'],
    ['a kettlebell swing is a loaded hinge', { slug: 'kettlebell-swing', pattern: 'hinge', equipment: ['kettlebell'] }, 'loaded_hinge'],
    ['a Jefferson curl loads spinal flexion', { slug: 'bodyweight-spinal-jefferson-curl', pattern: 'hinge' }, 'loaded_spinal_flexion'],
    ['a box jump is jumping', { slug: 'box-jump', pattern: 'jump', plyo_contacts_per_rep: 1 }, 'jumping'],
    ['pogo hops load the forefoot', { slug: 'pogo-hops', pattern: 'jump', plyo_contacts_per_rep: 2 }, 'forefoot_load'],
    ['a calf raise loads the forefoot', { slug: 'standing-calf-raise', pattern: 'isolation_lower' }, 'forefoot_load'],
    ['sprinting is repetitive impact', { slug: 'sprint-intervals', pattern: 'sprint' }, 'repetitive_impact'],
    ['a split squat is split stance', { slug: 'front-foot-elevated-split-squat', pattern: 'lunge' }, 'split_stance'],
    ['a Bulgarian is split stance', { slug: 'bulgarian-split-squat', pattern: 'lunge' }, 'split_stance'],
    ['a forward lunge steps forward', { slug: 'dumbbell-forward-lunge', pattern: 'lunge' }, 'forward_lunge'],
    ['a behind-neck press goes behind the neck', { slug: 'behind-the-neck-press', pattern: 'vertical_push', equipment: ['barbell'] }, 'behind_neck'],
    ['a Russian twist is loaded rotation', { slug: 'russian-twist', pattern: 'rotation', equipment: ['medicine_ball'] }, 'loaded_rotation'],
    ['a deep squat is deep knee flexion', { slug: 'bodyweight-squat', pattern: 'squat', equipment: ['bodyweight'] }, 'deep_knee_flexion'],
  ];

  for (const [why, spec, demand] of cases) {
    it(why, () => expect([...deriveDemands(ex(spec))]).toContain(demand));
  }

  const clears: Array<[string, Partial<Exercise> & Pick<Exercise, 'slug'>, Demand]> = [
    ['a box squat is not deep knee flexion', { slug: 'box-squat', pattern: 'squat', equipment: ['bodyweight'] }, 'deep_knee_flexion'],
    ['a reverse lunge is not a forward lunge', { slug: 'reverse-lunge', pattern: 'lunge' }, 'forward_lunge'],
    ['a step-up is not split stance', { slug: 'step-up', pattern: 'lunge' }, 'split_stance'],
    ['a hip thrust is not a loaded hinge', { slug: 'barbell-hip-thrust', pattern: 'hinge', equipment: ['barbell'] }, 'loaded_hinge'],
    ['a chest-supported row is not bent over', { slug: 'chest-supported-dumbbell-row', pattern: 'horizontal_pull' }, 'bent_over'],
    ['a tibialis raise does not load the forefoot', { slug: 'tibialis-raise', pattern: 'isolation_lower' }, 'forefoot_load'],
    ['walking is not repetitive impact', { slug: 'incline-treadmill-walk', pattern: 'cardio_steady', equipment: ['treadmill'] }, 'repetitive_impact'],
  ];

  for (const [why, spec, demand] of clears) {
    it(why, () => expect([...deriveDemands(ex(spec))]).not.toContain(demand));
  }
});

describe('blocking, at zero pain', () => {
  /**
   * Each entry is a movement Seth's own injury list rules out, paired with the
   * injury that rules it out. Every one of these passed the old pain-threshold
   * filter untouched when pain was low.
   */
  const banned: Array<[string, Partial<Exercise> & Pick<Exercise, 'slug'>, string]> = [
    ['Barbell Deadlift', { slug: 'barbell-deadlift', pattern: 'hinge', equipment: ['barbell'] }, 'low_back'],
    ['Romanian Deadlift', { slug: 'dumbbell-romanian-deadlift', pattern: 'hinge' }, 'low_back'],
    ['Good Mornings', { slug: 'good-mornings', pattern: 'hinge', equipment: ['barbell'] }, 'low_back'],
    ['Bent-Over Row', { slug: 'bent-over-barbell-row', pattern: 'horizontal_pull', equipment: ['barbell'] }, 'low_back'],
    ['Kettlebell Swing', { slug: 'kettlebell-swing', pattern: 'hinge', equipment: ['kettlebell'] }, 'low_back'],
    ['Box Jump', { slug: 'box-jump', pattern: 'jump', plyo_contacts_per_rep: 1 }, 'sesamoid_foot'],
    ['Pogo Hops', { slug: 'pogo-hops', pattern: 'jump', plyo_contacts_per_rep: 2 }, 'sesamoid_foot'],
    ['Standing Calf Raise', { slug: 'standing-calf-raise', pattern: 'isolation_lower' }, 'sesamoid_foot'],
    ['Sprint Intervals', { slug: 'sprint-intervals', pattern: 'sprint' }, 'sesamoid_foot'],
    ['Split Squat', { slug: 'front-foot-elevated-split-squat', pattern: 'lunge' }, 'knee_ankle'],
    ['Bulgarian Split Squat', { slug: 'bulgarian-split-squat', pattern: 'lunge' }, 'knee_ankle'],
    ['Forward Lunge', { slug: 'dumbbell-forward-lunge', pattern: 'lunge' }, 'knee_ankle'],
    ['Behind-the-Neck Press', { slug: 'behind-the-neck-press', pattern: 'vertical_push', equipment: ['barbell'] }, 'side_upper_back'],
    ['Russian Twist', { slug: 'russian-twist', pattern: 'rotation', equipment: ['medicine_ball'] }, 'side_upper_back'],
  ];

  for (const [name, spec, owner] of banned) {
    it(`${name} is blocked by ${owner} with pain at 0`, () => {
      const result = injuryBlocks(ex({ ...spec, name }), [painless(owner)], 6);
      expect(result.blocked, `${name} reached the candidate set`).toBe(true);
      expect(result.reason).toBeTruthy();
    });

    it(`${name} is blocked with all four injuries live`, () => {
      expect(injuryBlocks(ex({ ...spec, name }), ALL_FOUR, 6).blocked).toBe(true);
    });
  }

  it('clears every banned movement once the injury is resolved', () => {
    for (const [name, spec, owner] of banned) {
      const resolved: Injury = { ...painless(owner), resolved_on: '2026-12-01' };
      // Only this injury is resolved; the others are not live in this check.
      expect(injuryBlocks(ex({ ...spec, name }), [resolved], 6).blocked, name).toBe(false);
    }
  });
});

describe('what must still get through', () => {
  /**
   * A filter that blocks everything is safe and useless. These are the
   * movements Seth's program depends on, which must survive all four
   * restrictions at once.
   */
  const allowed: Array<[string, Partial<Exercise> & Pick<Exercise, 'slug'>]> = [
    ['DB Floor Press', { slug: 'dumbbell-floor-press', pattern: 'horizontal_push' }],
    ['Chin-Up', { slug: 'chin-ups', pattern: 'vertical_pull', equipment: ['pull_up_bar'] }],
    ['Chest-Supported Row', { slug: 'chest-supported-dumbbell-row', pattern: 'horizontal_pull' }],
    ['Step-Up', { slug: 'step-up', pattern: 'lunge' }],
    ['Reverse Lunge', { slug: 'reverse-lunge', pattern: 'lunge' }],
    ['Hip Thrust', { slug: 'barbell-hip-thrust', pattern: 'hinge', equipment: ['barbell'] }],
    ['Leg Press', { slug: 'machine-leg-press', pattern: 'squat', equipment: ['leg_press'] }],
    ['Box Squat', { slug: 'box-squat', pattern: 'squat', equipment: ['bodyweight'] }],
    ['Lat Pulldown', { slug: 'lat-pulldown', pattern: 'vertical_pull', equipment: ['lat_pulldown'] }],
    ['Tibialis Raise', { slug: 'tibialis-raise', pattern: 'isolation_lower' }],
    ['Incline Treadmill Walk', { slug: 'incline-treadmill-walk', pattern: 'cardio_steady', equipment: ['treadmill'] }],
    ['Hip Abduction', { slug: 'machine-hip-abduction', pattern: 'isolation_lower', equipment: ['hip_abductor_adductor'] }],
  ];

  for (const [name, spec] of allowed) {
    it(`${name} survives all four restrictions`, () => {
      const result = injuryBlocks(ex({ ...spec, name }), ALL_FOUR, 6);
      expect(result.blocked, `${name} was blocked: ${result.reason}`).toBe(false);
    });
  }
});

describe('blockedDemands', () => {
  it('is empty when nothing is live', () => {
    expect(blockedDemands([]).size).toBe(0);
  });

  it('ignores resolved injuries', () => {
    const resolved = ALL_FOUR.map((i) => ({ ...i, resolved_on: '2026-12-01' }));
    expect(blockedDemands(resolved).size).toBe(0);
  });

  it('unions every live restriction', () => {
    const all = blockedDemands(ALL_FOUR);
    for (const r of Object.values(INJURY_RESTRICTIONS)) {
      for (const d of r.blocks) expect(all).toContain(d);
    }
  });

  it('names which restriction caused the conflict', () => {
    const conflict = demandConflict(
      ex({ slug: 'barbell-deadlift', pattern: 'hinge', equipment: ['barbell'] }),
      blockedDemands(ALL_FOUR),
    );
    expect(conflict?.restriction).toBe(INJURY_RESTRICTIONS.low_back!.label);
  });
});
