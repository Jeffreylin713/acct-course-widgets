/* Checks the Chapter 11 problems. Run: node tests/ch11.test.js [rounds] */
const assert = require("node:assert"), L = require("../assets/ch11-logic.js");
const N = Number(process.argv[2] || 30000), eq = assert.strictEqual, near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);

/* 1. Known answers from the class exercises */
let p = L.solveSale({ cost: 126000, residual: 30000, life: 8, buy: { m: 7, y: 2022 }, sell: { m: 3, y: 2027 }, prices: [58000, 80000] });
assert.deepEqual([p.update, p.accum, p.results[0].gain, p.results[1].gain], [2000, 56000, -12000, 10000]);
p = L.solveEstimate({ cost: 40000, residual: 4000, life: 5, used: 2, newLife: 10, newResidual: 900, year: 2025 });
assert.deepEqual([p.accum, p.book, p.left, p.newDep, p.changeYear], [14400, 25600, 8, 3087.5, 2027]);
eq(L.solveImpair({ book: 65, cash: 40, fair: 35 }).loss, 30); eq(L.solveImpair({ book: 65, cash: 68, fair: 50 }).loss, 0);
p = L.solveGoodwill({ price: 420, assets: 512, liabilities: 150, fair: 400, fairNet: 370, book: 410 });
assert.deepEqual([p.goodwill, p.loss], [58, 10]);
p = L.solvePpe({ year: 2026, land: 120000, building: { cost: 840000, residual: 40000, accum: 200000, year: 2022 }, sellMonth: 3, price: 52500, newLife: 7, newResidual: 0,
  machines: [{ cost: 70000, residual: 7000, life: 10, buy: { m: 1, y: 2024 } }, { cost: 80000, residual: 8000, life: 8, buy: { m: 7, y: 2025 } }, { cost: 30000, residual: 3000, life: 9, buy: { m: 9, y: 2026 } }] });
assert.deepEqual([p.accum, p.upd, p.bAccum, p.gain, p.depA, p.depEquip, p.bldDep, p.depTotal, p.bldLife, p.net], [33400, 2250, 15750, -11750, 12775, 15775, 40000, 55775, 20, 906600]);

eq(L.endOf(2, 2028), "February 29, 2028"); eq(L.endOf(2, 2027), "February 28, 2027"); eq(L.endOf(9, 2026), "September 30, 2026");

/* 2. Random rounds, recomputed a slower way: one month (or one year) at a time */
const walk = (m, untilY, untilM) => { // depreciation through the end of month untilM
  let acc = 0; for (let y = m.buy.y, k = m.buy.m; y < untilY || (y === untilY && k <= untilM); k === 12 ? (y++, k = 1) : k++) acc += (m.cost - m.residual) / (m.life * 12);
  return acc;
};
const seen = {}, tally = k => seen[k] = (seen[k] || 0) + 1;
for (let s = 1; s <= N; s++) {
  p = L.sale(s);
  near(walk(p, p.sell.y, p.sell.m - 1), p.accum); near(walk(p, p.sell.y - 1, 12), p.prior); near(p.prior + p.update, p.accum);
  [p.perYear, p.update, p.accum, p.book, ...p.prices].forEach(v => assert(Number.isInteger(v) && v > 0));
  assert(p.accum < p.cost - p.residual && p.book > p.residual);
  eq(p.results.filter(x => x.gain > 0).length, 1); eq(p.results.filter(x => x.gain < 0).length, 1);
  p.results.forEach(x => near(p.accum + x.price - x.gain, p.cost));                 // the sale entry balances

  p = L.estimate(s);
  let b = p.cost; for (let k = 0; k < p.used; k++) b -= p.oldDep; near(b, p.book);
  for (let k = 0; k < p.left; k++) b -= p.newDep; near(b, p.newResidual);           // the new plan lands on the new residual value
  assert(p.used < p.newLife && Number.isInteger(p.newDep) && p.newDep > 0 && p.newDep !== p.oldDep && (p.newLife > p.life) === (p.newResidual < p.residual)); tally(p.newLife > p.life ? "longer" : "shorter");

  p = L.impair(s); eq(p.cases.length, 4);
  for (const c of p.cases) {
    assert(c.fair < c.cash && c.fair > 0); eq(c.loss > 0, c.cash < c.book); if (c.loss) eq(c.after, c.fair); tally("impair " + c.kind);
  }
  ["loss", "trap", "fine"].forEach(k => assert(p.cases.some(c => c.kind === k)));

  p = L.goodwill(s);
  eq(p.assets + p.goodwill, p.liabilities + p.price);                                // the purchase entry balances
  assert(p.goodwill > 0 && p.loss >= 0 && p.loss <= p.goodwill && p.fairNet > 0 && p.fairNet < p.fair);
  if (p.fair >= p.book) eq(p.loss, 0); else if (p.loss < p.goodwill) eq(p.book - p.loss, p.fair);
  tally("goodwill " + p.kind);

  p = L.ppe(s); const [a, m2, c] = p.machines;
  [a, m2, c].forEach(m => { near(walk(m, p.year, 12), m.accum); assert(m.accum > 0 && m.accum < m.cost - m.residual); });
  near(walk(m2, p.next, p.sellMonth), p.bAccum); near(p.bAccum + p.price - p.gain, m2.cost); assert(p.gain !== 0 && p.price > 0);
  near(a.accum + p.depA * p.leftA, a.cost - p.newResidual); assert(p.leftA >= 2);
  near(p.building.accum + p.bldDep * (p.bldLife - p.bYears), p.building.cost - p.building.residual);
  [p.accum, p.upd, p.depA, c.perYear, p.bldDep, p.depTotal, p.gain].forEach(v => assert(Number.isInteger(v), String(v)));
  // Net PP&E rolls forward: opening - book value sold - depreciation for the year = closing
  near(p.net - p.upd - p.bBook - p.depTotal, p.end.net); tally(p.gain > 0 ? "ppe gain" : "ppe loss");
}

/* 3. Entry checker */
const want = [{ account: "A", side: "dr", amount: 5 }, { account: "B", side: "cr", amount: 5 }], line = (account, dr, cr) => ({ account, dr, cr });
assert(L.checkEntry([line("B", null, 5), line("A", 5, null)], want).ok);
for (const bad of [[line("A", null, 5), line("B", 5, null)], [line("A", 5, null), line("A", 5, null)], [line("A", 9, null), line("B", null, 9)], [line("C", 5, null), line("B", null, 5)], [line("", null, null), line("B", null, 5)], [line("A", 5, 5), line("B", null, 5)]])
  assert(!L.checkEntry(bad, want).ok);
console.log(`ok: ${N} rounds of each widget`, seen);
