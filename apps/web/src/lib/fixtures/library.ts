/**
 * Demo exercise library.
 *
 * FIXTURE DATA ONLY — the real library is ingested into Supabase from
 * `yuhonas/free-exercise-db` + the Gym Visual media set. These entries exist so
 * every screen renders before the database is configured. Shapes are the
 * engine's `Exercise`; nothing here is engine logic.
 */

import type {
  Equipment,
  Exercise,
  ExerciseMedia,
  MovementPattern,
  Region,
  RegionLoadMap,
} from '../engine-bridge';
import { movekitMedia } from './movekit-media';

/**
 * Demo media. Maps each demo slug to a clip from the free exercise set so the
 * session screen renders a real loop before Supabase is configured; the live
 * library carries its own `media` and never reaches this table.
 *
 * GIFs and thumbnails are (c) Gym visual (https://gymvisual.com/) and the
 * credit stays on screen wherever they are shown.
 *
 * Slugs missing here have no honest match in the free set -- the KOT-specific
 * work, mostly (tibialis raise, reverse Nordic, Patrick step, backward walk,
 * pogo hops, 90/90, bird dog). They render the poster frame instead of a clip
 * that shows the wrong movement.
 */
/**
 * Which clip a demo card shows, best first:
 *
 *   1. whatever the spec states outright,
 *   2. MoveKit, where `scripts/ingest-movekit.ts` found an honest match,
 *   3. the free Gym Visual GIF.
 *
 * MoveKit comes second rather than last because its clips are one consistent
 * 3D style; a session where every card matches reads as one app. These are the
 * free watermarked previews, which is why nothing here needs a key.
 */
function demoMedia(spec: { slug: string; media?: ExerciseMedia }): ExerciseMedia | undefined {
  return spec.media ?? movekitMedia(spec.slug) ?? DEMO_MEDIA[spec.slug];
}

const DEMO_MEDIA: Record<string, ExerciseMedia> = {
  // ~ band assist; the gym machine assist looks the same from the side
  assisted_pull_up: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0017-kiJ4Z2K.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0017-kiJ4Z2K.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ standard split squat; the KOT version goes deeper — see the cue
  atg_split_squat: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/2368-9E25EOx.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/2368-9E25EOx.jpg',
    attribution: '\u00a9 Gym visual',
  },
  back_extension: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0573-rUXfn3R.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0573-rUXfn3R.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ depth drop variation
  box_jump: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1374-iPm26QU.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1374-iPm26QU.jpg',
    attribution: '\u00a9 Gym visual',
  },
  broad_jump: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1472-uZKq7lo.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1472-uZKq7lo.jpg',
    attribution: '\u00a9 Gym visual',
  },
  bulgarian_split_squat: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0410-qx4fgX7.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0410-qx4fgX7.jpg',
    attribution: '\u00a9 Gym visual',
  },
  calf_raise: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1373-bJYHBIN.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1373-bJYHBIN.jpg',
    attribution: '\u00a9 Gym visual',
  },
  chest_press_machine: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0577-T0yTjgW.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0577-T0yTjgW.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ floor version of the same stretch
  couch_stretch: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1512-qBcKorM.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1512-qBcKorM.jpg',
    attribution: '\u00a9 Gym visual',
  },
  db_bench_press: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0025-EIeI8Vf.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0025-EIeI8Vf.jpg',
    attribution: '\u00a9 Gym visual',
  },
  db_incline_press: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0314-ns0SIbU.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0314-ns0SIbU.jpg',
    attribution: '\u00a9 Gym visual',
  },
  db_rdl: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1459-rR0LJzx.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1459-rR0LJzx.jpg',
    attribution: '\u00a9 Gym visual',
  },
  db_row: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0293-BJ0Hz5L.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0293-BJ0Hz5L.jpg',
    attribution: '\u00a9 Gym visual',
  },
  db_shoulder_press: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0766-903mzG8.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0766-903mzG8.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ kettlebell shown; same movement with dumbbells
  db_thruster: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0550-yWxMvB5.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0550-yWxMvB5.jpg',
    attribution: '\u00a9 Gym visual',
  },
  farmer_carry: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/2133-qPEzJjA.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/2133-qPEzJjA.jpg',
    attribution: '\u00a9 Gym visual',
  },
  goblet_squat: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1760-yn8yg1r.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1760-yn8yg1r.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ straight-leg version shown
  hanging_knee_raise: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0472-I3tsCnC.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0472-I3tsCnC.jpg',
    attribution: '\u00a9 Gym visual',
  },
  lat_pulldown: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/2330-LEprlgG.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/2330-LEprlgG.jpg',
    attribution: '\u00a9 Gym visual',
  },
  leg_curl_machine: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0599-Zg3XY7P.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0599-Zg3XY7P.jpg',
    attribution: '\u00a9 Gym visual',
  },
  leg_press: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0760-7zdxRTl.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0760-7zdxRTl.jpg',
    attribution: '\u00a9 Gym visual',
  },
  mcgill_curl_up: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/3016-g2oKspu.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/3016-g2oKspu.jpg',
    attribution: '\u00a9 Gym visual',
  },
  nordic_curl: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0496-ms7tjSG.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0496-ms7tjSG.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ flat step; the Poliquin version uses a low step and a heel drop
  poliquin_step_up: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0431-aXtJhlg.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0431-aXtJhlg.jpg',
    attribution: '\u00a9 Gym visual',
  },
  pull_up: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0652-lBDjFxJ.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0652-lBDjFxJ.jpg',
    attribution: '\u00a9 Gym visual',
  },
  push_up: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0662-I4hDWkc.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0662-I4hDWkc.jpg',
    attribution: '\u00a9 Gym visual',
  },
  seated_cable_row: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0861-fUBheHs.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0861-fUBheHs.jpg',
    attribution: '\u00a9 Gym visual',
  },
  // ~ hip-adduction variation
  side_plank: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/1775-VO2qeJg.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/1775-VO2qeJg.jpg',
    attribution: '\u00a9 Gym visual',
  },
  smith_squat: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/0852-JZuApnB.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/0852-JZuApnB.jpg',
    attribution: '\u00a9 Gym visual',
  },
  vo2_bike_4x4: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/2138-H1PESYI.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/2138-H1PESYI.jpg',
    attribution: '\u00a9 Gym visual',
  },
  zone2_treadmill: {
    gif_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/3666-rjiM4L3.gif',
    thumb_url: 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/3666-rjiM4L3.jpg',
    attribution: '\u00a9 Gym visual',
  },
};

type ExSpec = Partial<Exercise> & {
  slug: string;
  name: string;
  pattern: MovementPattern;
  equipment: Equipment[];
  region_loads: RegionLoadMap;
};

function ex(spec: ExSpec): Exercise {
  return {
    id: spec.slug,
    name: spec.name,
    slug: spec.slug,
    aliases: spec.aliases ?? [],
    pattern: spec.pattern,
    force: spec.force ?? 'push',
    mechanic: spec.mechanic ?? 'compound',
    level: spec.level ?? 'intermediate',
    equipment: spec.equipment,
    region_loads: spec.region_loads,
    load_style: spec.load_style ?? 'total_dumbbell_pair',
    barbell_free: spec.barbell_free ?? true,
    eccentric_dominant: spec.eccentric_dominant ?? false,
    plyo_contacts_per_rep: spec.plyo_contacts_per_rep ?? 0,
    instructions: spec.instructions ?? [],
    source: spec.source ?? 'curated',
    ...(spec.kot_step ? { kot_step: spec.kot_step } : {}),
    ...(spec.cue ? { cue: spec.cue } : {}),
    ...(spec.preferred_alternatives ? { preferred_alternatives: spec.preferred_alternatives } : {}),
    ...(spec.rehab_for ? { rehab_for: spec.rehab_for } : {}),
    ...(demoMedia(spec) ? { media: demoMedia(spec) } : {}),
  };
}

const KNEE: Region = 'knees_quads';

export const DEMO_EXERCISES: Exercise[] = [
  ex({
    slug: 'atg_split_squat',
    name: 'ATG Split Squat',
    aliases: ['Knees over toes split squat'],
    pattern: 'lunge',
    equipment: ['bodyweight', 'dumbbell', 'slant_board'],
    region_loads: { knees_quads: 0.9, hips_glutes: 0.5, core: 0.2 },
    load_style: 'total_dumbbell_pair',
    eccentric_dominant: true,
    kot_step: 'kot-03-atg-split-squat',
    cue: 'Front knee travels past the toe. Back knee kisses the floor. Slow down, own the bottom.',
    rehab_for: [KNEE],
    instructions: [
      'Set the front foot a long stride ahead, back knee under the hip.',
      'Descend until the hamstring covers the calf and the back knee touches lightly.',
      'Drive through the whole front foot; keep the torso tall.',
    ],
    preferred_alternatives: ['bulgarian_split_squat', 'poliquin_step_up', 'goblet_squat'],
  }),
  ex({
    slug: 'tibialis_raise',
    name: 'Tibialis Raise',
    pattern: 'isolation_lower',
    equipment: ['bodyweight', 'wall_space', 'tibialis_bar'],
    region_loads: { knees_quads: 0.35, calves_achilles: 0.6 },
    load_style: 'bodyweight',
    mechanic: 'isolation',
    kot_step: 'kot-01-tibialis',
    cue: 'Heels 8–12" from the wall. Toes all the way up, all the way down. Burn is the point.',
    rehab_for: [KNEE],
    instructions: ['Lean against a wall, heels a foot out.', 'Raise the toes to the shins, lower slowly.'],
    preferred_alternatives: ['heel_elevated_calf_raise'],
  }),
  ex({
    slug: 'patrick_step',
    name: 'Patrick Step',
    pattern: 'isolation_lower',
    equipment: ['bodyweight', 'plyo_box', 'dumbbell'],
    region_loads: { knees_quads: 0.75, hips_glutes: 0.25 },
    load_style: 'bodyweight',
    kot_step: 'kot-05-patrick-step',
    cue: 'Stand on one leg on the step, reach the other heel down. Knee stays over the toes.',
    rehab_for: [KNEE],
    instructions: ['Stand on a 4–8" step.', 'Bend the standing knee, tap the free heel, drive back up.'],
    preferred_alternatives: ['poliquin_step_up', 'atg_split_squat'],
  }),
  ex({
    slug: 'poliquin_step_up',
    name: 'Poliquin Step-Up',
    pattern: 'lunge',
    equipment: ['bodyweight', 'plyo_box', 'dumbbell', 'slant_board'],
    region_loads: { knees_quads: 0.8, hips_glutes: 0.3 },
    kot_step: 'kot-04-poliquin-step-up',
    cue: 'Heel elevated, step up slowly, no push from the back foot.',
    rehab_for: [KNEE],
    instructions: ['Elevate the heel on a wedge.', 'Step up over 3 seconds, lower over 3 seconds.'],
  }),
  ex({
    slug: 'reverse_nordic',
    name: 'Reverse Nordic',
    pattern: 'isolation_lower',
    equipment: ['bodyweight', 'yoga_mat'],
    region_loads: { knees_quads: 0.85, core: 0.3 },
    load_style: 'bodyweight',
    eccentric_dominant: true,
    kot_step: 'kot-07-reverse-nordic',
    cue: 'Tall kneeling, hips locked, lean back like a plank tipping over.',
    rehab_for: [KNEE],
    instructions: ['Kneel tall with hips extended.', 'Lean back under control, return without breaking at the hip.'],
  }),
  ex({
    slug: 'nordic_curl',
    name: 'Nordic Hamstring Curl',
    pattern: 'hinge',
    equipment: ['bodyweight', 'nordic_support', 'bench_adjustable'],
    region_loads: { posterior_chain: 0.95, low_back: 0.2 },
    load_style: 'bodyweight',
    force: 'pull',
    eccentric_dominant: true,
    cue: 'Fight the fall for 4 seconds. Hips stay locked with the shoulders.',
    instructions: ['Anchor the ankles.', 'Lower as slowly as possible; push off to return.'],
  }),
  ex({
    slug: 'backward_walk',
    name: 'Backward Walk',
    pattern: 'gait',
    equipment: ['bodyweight', 'treadmill', 'track_or_open_space'],
    region_loads: { knees_quads: 0.4, calves_achilles: 0.3 },
    load_style: 'none',
    cue: 'Toe down first, roll to the heel. At PF: powered-off treadmill.',
    rehab_for: [KNEE],
    instructions: ['Walk backwards, short steps, tall posture.'],
  }),
  ex({
    slug: 'goblet_squat',
    name: 'Goblet Squat',
    pattern: 'squat',
    equipment: ['dumbbell', 'kettlebell', 'adjustable_dumbbell'],
    region_loads: { knees_quads: 0.7, hips_glutes: 0.5, core: 0.3, low_back: 0.2 },
    load_style: 'single_implement',
    cue: 'Elbows inside the knees at the bottom. Chest proud.',
    instructions: ['Hold one bell at the chest.', 'Sit between the hips; drive the floor away.'],
    preferred_alternatives: ['smith_squat', 'leg_press', 'atg_split_squat'],
  }),
  ex({
    slug: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squat',
    pattern: 'lunge',
    equipment: ['dumbbell', 'bench_flat', 'bench_adjustable'],
    region_loads: { knees_quads: 0.7, hips_glutes: 0.6, core: 0.2 },
    cue: 'Rear foot on the bench, front shin vertical-ish, torso quiet.',
    instructions: ['Elevate the rear foot.', 'Descend straight down, drive through the front heel.'],
  }),
  ex({
    slug: 'smith_squat',
    name: 'Smith Machine Squat',
    pattern: 'squat',
    equipment: ['smith_machine'],
    region_loads: { knees_quads: 0.8, hips_glutes: 0.5, low_back: 0.3 },
    load_style: 'smith',
    barbell_free: true,
    cue: 'Bar weight is counterbalanced — your location setting already added it.',
    instructions: ['Set the bar at upper-back height.', 'Feet slightly forward; squat to depth.'],
  }),
  ex({
    slug: 'db_rdl',
    name: 'Dumbbell Romanian Deadlift',
    pattern: 'hinge',
    equipment: ['dumbbell', 'adjustable_dumbbell', 'fixed_barbell'],
    region_loads: { posterior_chain: 0.85, low_back: 0.45, hips_glutes: 0.6 },
    force: 'pull',
    eccentric_dominant: true,
    cue: 'Push the hips back, bells brush the thighs, stop where the hamstrings stop you.',
    instructions: ['Soft knees.', 'Hinge back with a long spine; squeeze the glutes to stand.'],
    preferred_alternatives: ['back_extension', 'leg_curl_machine', 'nordic_curl'],
  }),
  ex({
    slug: 'back_extension',
    name: '45° Back Extension',
    pattern: 'hinge',
    equipment: ['back_extension_bench'],
    region_loads: { posterior_chain: 0.6, low_back: 0.5 },
    load_style: 'bodyweight',
    force: 'pull',
    cue: 'Round-to-extend under control; no ballistic snap at the top.',
    instructions: ['Pads at the hip crease.', 'Lower to 90°, extend to a straight line.'],
  }),
  ex({
    slug: 'leg_curl_machine',
    name: 'Seated Leg Curl',
    pattern: 'isolation_lower',
    equipment: ['leg_curl'],
    region_loads: { posterior_chain: 0.7 },
    load_style: 'stack',
    mechanic: 'isolation',
    force: 'pull',
    cue: 'Three-second lower on every rep.',
    instructions: ['Pad above the heels.', 'Curl, pause, lower slowly.'],
  }),
  ex({
    slug: 'leg_press',
    name: 'Leg Press',
    pattern: 'squat',
    equipment: ['leg_press'],
    region_loads: { knees_quads: 0.7, hips_glutes: 0.4 },
    load_style: 'stack',
    cue: 'Feet low on the platform to bias the quads. Never lock out hard.',
    instructions: ['Full depth without the low back rounding.', 'Press through mid-foot.'],
  }),
  ex({
    slug: 'db_bench_press',
    name: 'Dumbbell Bench Press',
    pattern: 'horizontal_push',
    equipment: ['dumbbell', 'adjustable_dumbbell', 'bench_flat', 'bench_adjustable'],
    region_loads: { chest: 0.8, shoulders: 0.4, elbows_forearms: 0.2 },
    cue: 'Elbows at 45°, wrists stacked, touch the chest lightly.',
    instructions: ['Set the shoulder blades down and back.', 'Press to lockout over the eyes.'],
    preferred_alternatives: ['chest_press_machine', 'push_up', 'db_incline_press'],
  }),
  ex({
    slug: 'db_incline_press',
    name: 'Incline Dumbbell Press',
    pattern: 'horizontal_push',
    equipment: ['dumbbell', 'bench_adjustable'],
    region_loads: { chest: 0.7, shoulders: 0.5 },
    cue: 'Bench at 30°. Any higher and it becomes a shoulder press.',
    instructions: ['Set 30°.', 'Press and control the descent.'],
  }),
  ex({
    slug: 'chest_press_machine',
    name: 'Chest Press Machine',
    pattern: 'horizontal_push',
    equipment: ['chest_press_machine'],
    region_loads: { chest: 0.75, shoulders: 0.3 },
    load_style: 'stack',
    level: 'beginner',
    cue: 'Seat height so the handles line up with mid-chest.',
    instructions: ['Adjust the seat.', 'Press without shrugging.'],
  }),
  ex({
    slug: 'push_up',
    name: 'Push-Up',
    pattern: 'horizontal_push',
    equipment: ['bodyweight'],
    region_loads: { chest: 0.6, shoulders: 0.3, core: 0.3 },
    load_style: 'bodyweight',
    level: 'beginner',
    cue: 'Ribs down, glutes on. One straight line from ear to ankle.',
    instructions: ['Hands under the shoulders.', 'Lower to a fist off the floor.'],
  }),
  ex({
    slug: 'pull_up',
    name: 'Pull-Up',
    pattern: 'vertical_pull',
    equipment: ['pull_up_bar', 'assisted_pullup_machine'],
    region_loads: { upper_back: 0.8, elbows_forearms: 0.4, core: 0.2 },
    load_style: 'bodyweight',
    force: 'pull',
    cue: 'Start from a dead hang; chest to the bar; no kip today.',
    instructions: ['Hang with active shoulders.', 'Pull the elbows to the ribs.'],
    preferred_alternatives: ['lat_pulldown', 'assisted_pull_up', 'db_row'],
  }),
  ex({
    slug: 'assisted_pull_up',
    name: 'Assisted Pull-Up',
    pattern: 'vertical_pull',
    equipment: ['assisted_pullup_machine', 'resistance_bands'],
    region_loads: { upper_back: 0.7, elbows_forearms: 0.3 },
    load_style: 'assisted',
    force: 'pull',
    level: 'beginner',
    cue: 'Assistance is logged as a negative contribution — log the pad weight.',
    instructions: ['Set the assistance.', 'Full range, slow down.'],
  }),
  ex({
    slug: 'lat_pulldown',
    name: 'Lat Pulldown',
    pattern: 'vertical_pull',
    equipment: ['lat_pulldown', 'cable_machine'],
    region_loads: { upper_back: 0.7, elbows_forearms: 0.3 },
    load_style: 'stack',
    force: 'pull',
    cue: 'Drive the elbows down, not the hands back.',
    instructions: ['Thighs pinned.', 'Pull to the collarbone; control the return.'],
  }),
  ex({
    slug: 'db_row',
    name: 'Single-Arm Dumbbell Row',
    pattern: 'horizontal_pull',
    equipment: ['dumbbell', 'bench_flat', 'bench_adjustable'],
    region_loads: { upper_back: 0.7, low_back: 0.2, elbows_forearms: 0.3 },
    load_style: 'single_implement',
    force: 'pull',
    cue: 'Ribcage still — the arm rows, the spine does not.',
    instructions: ['Brace on the bench.', 'Row to the hip pocket.'],
  }),
  ex({
    slug: 'seated_cable_row',
    name: 'Seated Cable Row',
    pattern: 'horizontal_pull',
    equipment: ['seated_row', 'cable_machine'],
    region_loads: { upper_back: 0.7, low_back: 0.25 },
    load_style: 'stack',
    force: 'pull',
    cue: 'Torso quiet. Shoulder blades finish the rep.',
    instructions: ['Tall spine.', 'Pull to the navel, return fully.'],
  }),
  ex({
    slug: 'db_shoulder_press',
    name: 'Seated Dumbbell Shoulder Press',
    pattern: 'vertical_push',
    equipment: ['dumbbell', 'bench_adjustable', 'shoulder_press_machine'],
    region_loads: { shoulders: 0.8, elbows_forearms: 0.3, core: 0.2 },
    cue: 'Ribs down. Press to a locked-out ear-level finish.',
    instructions: ['Bench to 85°.', 'Press without arching.'],
  }),
  ex({
    slug: 'db_thruster',
    name: 'Dumbbell Thruster',
    pattern: 'vertical_push',
    equipment: ['dumbbell', 'adjustable_dumbbell'],
    region_loads: { knees_quads: 0.5, shoulders: 0.6, core: 0.3 },
    cue: 'One movement — squat drives the press.',
    instructions: ['Front-rack the bells.', 'Squat, then punch overhead as you stand.'],
  }),
  ex({
    slug: 'pogo_hops',
    name: 'Pogo Hops',
    pattern: 'jump',
    equipment: ['bodyweight'],
    region_loads: { calves_achilles: 0.6, knees_quads: 0.3 },
    load_style: 'bodyweight',
    plyo_contacts_per_rep: 1,
    cue: 'Stiff ankles, minimum ground time. Quiet feet.',
    instructions: ['Small, fast hops from the ankles.'],
  }),
  ex({
    slug: 'box_jump',
    name: 'Box Jump',
    pattern: 'jump',
    equipment: ['plyo_box', 'bench_flat'],
    region_loads: { knees_quads: 0.5, hips_glutes: 0.6, calves_achilles: 0.4 },
    load_style: 'bodyweight',
    plyo_contacts_per_rep: 1,
    cue: 'Full extension at take-off. Step down, never jump down.',
    instructions: ['Load the hips.', 'Jump tall, land soft and quiet.'],
  }),
  ex({
    slug: 'broad_jump',
    name: 'Standing Broad Jump',
    pattern: 'jump',
    equipment: ['bodyweight', 'track_or_open_space'],
    region_loads: { hips_glutes: 0.6, knees_quads: 0.5, posterior_chain: 0.4 },
    load_style: 'bodyweight',
    plyo_contacts_per_rep: 1,
    cue: 'Arms lead. Reach out, land balanced.',
    instructions: ['Swing, jump for distance, stick the landing.'],
  }),
  ex({
    slug: 'mcgill_curl_up',
    name: 'McGill Curl-Up',
    pattern: 'anti_extension',
    equipment: ['bodyweight', 'yoga_mat'],
    region_loads: { core: 0.6, low_back: 0.1 },
    load_style: 'bodyweight',
    mechanic: 'isolation',
    force: 'static',
    cue: 'Hands under the low back. Head and shoulders rise as one unit. No flexion.',
    rehab_for: ['low_back'],
    instructions: ['One knee bent.', 'Lift the head and shoulders an inch; hold 10s.'],
  }),
  ex({
    slug: 'side_plank',
    name: 'Side Plank',
    pattern: 'anti_lateral_flexion',
    equipment: ['bodyweight', 'yoga_mat'],
    region_loads: { core: 0.6, shoulders: 0.2 },
    load_style: 'bodyweight',
    force: 'static',
    cue: 'Stack the shoulders and hips; breathe through it.',
    rehab_for: ['low_back'],
    instructions: ['Elbow under the shoulder.', 'Hold with the hips high.'],
  }),
  ex({
    slug: 'bird_dog',
    name: 'Bird Dog',
    pattern: 'anti_rotation',
    equipment: ['bodyweight', 'yoga_mat'],
    region_loads: { core: 0.5, low_back: 0.15, hips_glutes: 0.2 },
    load_style: 'bodyweight',
    force: 'static',
    cue: 'Sweep the floor, reach long, hips level — no pelvic tilt.',
    rehab_for: ['low_back'],
    instructions: ['Quadruped.', 'Extend the opposite arm and leg; hold, switch.'],
  }),
  ex({
    slug: 'farmer_carry',
    name: 'Farmer Carry',
    pattern: 'carry',
    equipment: ['dumbbell', 'kettlebell'],
    region_loads: { core: 0.4, elbows_forearms: 0.6, upper_back: 0.3 },
    cue: 'Tall, quiet steps. Grip decides the set length.',
    instructions: ['Pick up heavy bells.', 'Walk the prescribed distance.'],
  }),
  ex({
    slug: 'couch_stretch',
    name: 'Couch Stretch',
    pattern: 'mobility',
    equipment: ['bodyweight', 'yoga_mat', 'wall_space'],
    region_loads: { hips_glutes: 0.1, knees_quads: 0.1 },
    load_style: 'none',
    force: 'static',
    mechanic: 'isolation',
    cue: 'Squeeze the glute of the back leg; posterior tilt before you lean back.',
    instructions: ['Back foot up the wall.', 'Hold 90s per side, breathing slowly.'],
  }),
  ex({
    slug: 'ninety_ninety_hip',
    name: '90/90 Hip Switch',
    pattern: 'mobility',
    equipment: ['bodyweight', 'yoga_mat'],
    region_loads: { hips_glutes: 0.15 },
    load_style: 'none',
    force: 'static',
    cue: 'Slow switches; chest stays tall.',
    instructions: ['Sit in 90/90.', 'Switch sides without using the hands.'],
  }),
  ex({
    slug: 'calf_raise',
    name: 'Standing Calf Raise',
    pattern: 'isolation_lower',
    equipment: ['bodyweight', 'calf_machine', 'dumbbell', 'slant_board'],
    region_loads: { calves_achilles: 0.8 },
    mechanic: 'isolation',
    cue: 'Full stretch at the bottom, pause at the top.',
    instructions: ['Toes on an edge.', 'Rise fully, lower under control.'],
  }),
  ex({
    slug: 'hanging_knee_raise',
    name: 'Hanging Knee Raise',
    pattern: 'anti_extension',
    equipment: ['pull_up_bar', 'dip_station'],
    region_loads: { core: 0.7, elbows_forearms: 0.3 },
    load_style: 'bodyweight',
    force: 'pull',
    cue: 'Curl the pelvis — knees to chest, not hips to knees.',
    instructions: ['Hang still.', 'Raise the knees past the hips; lower slowly.'],
  }),
  ex({
    slug: 'zone2_treadmill',
    name: 'Zone 2 — Treadmill Incline Walk',
    pattern: 'cardio_steady',
    equipment: ['treadmill', 'outdoor_route'],
    region_loads: { calves_achilles: 0.2, knees_quads: 0.15 },
    load_style: 'none',
    cue: 'Nose-breathing pace. If you can’t hold a sentence, slow down.',
    instructions: ['Hold the target bpm for the full duration.'],
  }),
  ex({
    slug: 'vo2_bike_4x4',
    name: '4 × 4 — Bike',
    pattern: 'cardio_interval',
    equipment: ['stationary_bike', 'assault_bike', 'rower'],
    region_loads: { knees_quads: 0.3 },
    load_style: 'none',
    cue: 'Four minutes hard, three easy. Minute two should feel like a mistake.',
    instructions: ['Warm up 10 min.', '4 × (4 min @ 90–95% HRmax / 3 min easy).'],
  }),
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  DEMO_EXERCISES.map((e) => [e.id, e]),
);

export function exerciseById(id: string): Exercise {
  const found = EXERCISE_BY_ID[id];
  if (found) return found;
  // Never throw in a render path — show the id rather than a blank card.
  return ex({
    slug: id,
    name: id,
    pattern: 'isolation_upper',
    equipment: ['bodyweight'],
    region_loads: {},
  });
}
