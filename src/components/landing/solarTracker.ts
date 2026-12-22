/** Maths for the solar tracker drawing. x is right, y is up, z comes toward the viewer. Angles are radians. */
export type V3 = [number, number, number];
export type Pose = { turn: number; tilt: number };

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Where a point fixed to the tilting head ends up once the head is tilted and the base is turned. */
export function headToWorld([x, y, z]: V3, { turn, tilt }: Pose): V3 {
  const up = y * Math.cos(tilt) + z * Math.sin(tilt);
  const out = z * Math.cos(tilt) - y * Math.sin(tilt);
  return [x * Math.cos(turn) + out * Math.sin(turn), up, out * Math.cos(turn) - x * Math.sin(turn)];
}

export const sunVector = ({ turn, tilt }: Pose): V3 => headToWorld([0, 0, 1], { turn, tilt });

const LEAN = Math.SQRT1_2;
/** Each small panel leans outward, so opposite ones only match when the head faces the sun. */
export const MINI_FACING = { left: [-LEAN, 0, LEAN], right: [LEAN, 0, LEAN], top: [0, LEAN, LEAN], bottom: [0, -LEAN, LEAN] } satisfies Record<string, V3>;
export type Mini = keyof typeof MINI_FACING;

/** Light on each small panel, 0 to 1. */
export function miniPower(pose: Pose, sun: V3): Record<Mini, number> {
  const p = (m: Mini) => Math.max(0, dot(headToWorld(MINI_FACING[m], pose), sun));
  return { left: p('left'), right: p('right'), top: p('top'), bottom: p('bottom') };
}

/** One time step. The side with more light drives its motor, and equal light means no movement. */
export function stepTracker(pose: Pose, sun: V3, dt: number): Pose {
  const p = miniPower(pose, sun), k = 2.6 * dt;
  return { turn: pose.turn + (p.right - p.left) * k, tilt: pose.tilt + (p.top - p.bottom) * k };
}
