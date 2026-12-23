/** Maths for the self-driving car drawing. The track, car size, speed and stopping gap are measured off our lap and cup videos.
 * Screen coordinates, so y points down and a growing angle turns right. */
export type Pt = { x: number; y: number };
/** v is how fast it's rolling and w how fast it's turning. */
export type Car = Pt & { a: number; v: number; w: number };

/** The same shape as one frame of the lap video. */
export const VIEW = { w: 300, h: 416 };
export const OUTER: [number, number][] = [[68, 44], [242, 44], [276, 82], [276, 344], [242, 388], [72, 388], [37, 344], [37, 82]];
/** White border around the yellow middle. */
export const INNER = { x: 92, y: 100, w: 129, h: 232 };
/** Where the video starts too, at the top right and heading down. */
export const START_CAR: Car = { x: 248, y: 150, a: Math.PI / 2, v: 0, w: 0 };

/** True on the black lane, false on the white. */
export function onLane({ x, y }: Pt) {
  if (x > INNER.x && x < INNER.x + INNER.w && y > INNER.y && y < INNER.y + INNER.h) return false;
  return OUTER.every(([x1, y1], i) => {
    const [x2, y2] = OUTER[(i + 1) % OUTER.length];
    return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1) >= 0;
  });
}

/** A point given in the car's own frame: forward, then to its right. */
export const fromCar = (c: Pt & { a: number }, fwd: number, right: number): Pt => ({
  x: c.x + Math.cos(c.a) * fwd - Math.sin(c.a) * right,
  y: c.y + Math.sin(c.a) * fwd + Math.cos(c.a) * right,
});
export const SENSOR = { fwd: 22, side: 22 };
export const CUP = 19;
const SEES = 134, SPEED = 100, TURNING = 50, SPIN = 3.2;

export function cupAhead(c: Car, cup: Pt | null) {
  if (!cup) return false;
  const dx = cup.x - c.x, dy = cup.y - c.y;
  const fwd = dx * Math.cos(c.a) + dy * Math.sin(c.a), side = dy * Math.cos(c.a) - dx * Math.sin(c.a);
  return fwd > 0 && Math.hypot(fwd, side) < SEES && Math.abs(side) < 68;
}

export type Reading = { left: boolean; right: boolean; cup: boolean };
/** left and right are true when that infrared sensor is over white. */
export const read = (c: Car, cup: Pt | null): Reading => ({
  left: !onLane(fromCar(c, SENSOR.fwd, -SENSOR.side)),
  right: !onLane(fromCar(c, SENSOR.fwd, SENSOR.side)),
  cup: cupAhead(c, cup),
});

const toward = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));

/** One time step. White under a sensor turns the car the other way, and a cup ahead brakes it to a stop. */
export function drive(c: Car, cup: Pt | null, dt: number): Car {
  const r = read(c, cup);
  if (r.cup && !c.v && !c.w) return c;
  const turn = r.cup ? 0 : r.left ? 1 : r.right ? -1 : 0;
  const v = toward(c.v, r.cup ? 0 : turn ? TURNING : SPEED, 330 * dt), w = toward(c.w, turn * SPIN, 16 * dt);
  const a = c.a + w * dt;
  return { x: c.x + Math.cos(a) * v * dt, y: c.y + Math.sin(a) * v * dt, a, v, w };
}

/** Middle of the lane as a loop, clockwise. */
const LOOP: Pt[] = (() => {
  const x0 = 65, x1 = 248, y0 = 72, y1 = 360, out: Pt[] = [];
  for (let x = x0; x < x1; x += 6) out.push({ x, y: y0 });
  for (let y = y0; y < y1; y += 6) out.push({ x: x1, y });
  for (let x = x1; x > x0; x -= 6) out.push({ x, y: y1 });
  for (let y = y1; y > y0; y -= 6) out.push({ x: x0, y });
  return out;
})();
const nearest = (p: Pt) => LOOP.reduce((best, q, i) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(LOOP[best].x - p.x, LOOP[best].y - p.y) ? i : best), 0);

/** Puts the cup in the lane near p. Too close to the car, or with no p, it goes further down the lane. */
export function placeCup(c: Car, p?: Pt): Pt {
  if (p) {
    const spot = LOOP[nearest(p)];
    if (Math.hypot(spot.x - c.x, spot.y - c.y) > 126) return spot;
  }
  return LOOP[(nearest(c) + 30) % LOOP.length];
}
