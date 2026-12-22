/** Average millivolts from the weight test, read off the chart on the keyboard poster. */
export const FORCE_MV = [{ n: 0.05, mv: 0.45 }, { n: 0.1, mv: 0.7 }, { n: 0.2, mv: 1.0 }, { n: 0.3, mv: 1.2 }, { n: 0.39, mv: 1.47 }];

export function millivolts(newtons: number) {
  const f = Math.min(0.39, Math.max(0.05, newtons));
  const i = Math.max(1, FORCE_MV.findIndex(p => p.n >= f));
  const a = FORCE_MV[i - 1], b = FORCE_MV[i];
  return a.mv + ((f - a.n) / (b.n - a.n)) * (b.mv - a.mv);
}
