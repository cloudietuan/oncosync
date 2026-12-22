/** Maths for the self-driving car drawing. Screen coordinates, so y points down and a growing angle turns right. */
export type Pt = { x: number; y: number };
export type Car = Pt & { a: number };

export const OUTER: [number, number][] = [[70, 22], [330, 22], [374, 62], [374, 238], [330, 278], [70, 278], [26, 238], [26, 62]];
/** White border around the yellow middle. */
export const INNER = { x: 116, y: 106, w: 168, h: 88 };
export const START_CAR: Car = { x: 150, y: 64, a: 0 };

/** True on the black lane, false on the white. */
export function onLane({ x, y }: Pt) {
  if (x > INNER.x && x < INNER.x + INNER.w && y > INNER.y && y < INNER.y + INNER.h) return false;
  return OUTER.every(([x1, y1], i) => {
    const [x2, y2] = OUTER[(i + 1) % OUTER.length];
    return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1) >= 0;
  });
}

/** A point given in the car's own frame: forward, then to its right. */
export const fromCar = (c: Car, fwd: number, right: number): Pt => ({
  x: c.x + Math.cos(c.a) * fwd - Math.sin(c.a) * right,
  y: c.y + Math.sin(c.a) * fwd + Math.cos(c.a) * right,
});
export const SENSOR = { fwd: 23, side: 14 };
const SEES = 74;

export function cupAhead(c: Car, cup: Pt | null) {
  if (!cup) return false;
  const dx = cup.x - c.x, dy = cup.y - c.y;
  const fwd = dx * Math.cos(c.a) + dy * Math.sin(c.a), side = dy * Math.cos(c.a) - dx * Math.sin(c.a);
  return fwd > 0 && Math.hypot(fwd, side) < SEES && Math.abs(side) < 34;
}

export type Reading = { left: boolean; right: boolean; cup: boolean };
/** left and right are true when that infrared sensor is over white. */
export const read = (c: Car, cup: Pt | null): Reading => ({
  left: !onLane(fromCar(c, SENSOR.fwd, -SENSOR.side)),
  right: !onLane(fromCar(c, SENSOR.fwd, SENSOR.side)),
  cup: cupAhead(c, cup),
});

/** One time step. White under a sensor turns the car the other way, and a cup ahead stops it. */
export function drive(c: Car, cup: Pt | null, dt: number): Car {
  const r = read(c, cup);
  if (r.cup) return c;
  const turn = r.left ? 1 : r.right ? -1 : 0;
  const a = c.a + turn * 2.3 * dt, v = (turn ? 30 : 58) * dt;
  return { x: c.x + Math.cos(a) * v, y: c.y + Math.sin(a) * v, a };
}

/** Middle of the lane as a loop, clockwise. */
const LOOP: Pt[] = (() => {
  const x0 = 71, x1 = 329, y0 = 64, y1 = 236, out: Pt[] = [];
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
    if (Math.hypot(spot.x - c.x, spot.y - c.y) > 60) return spot;
  }
  return LOOP[(nearest(c) + 22) % LOOP.length];
}
