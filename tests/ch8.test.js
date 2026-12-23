/* Run: node tests/ch8.test.js [rounds]
   Re-solves every problem a different way (cost layers held as individual lots of 500 units)
   and checks the workbook's own numbers. */
const assert = require("assert");
const S = require("../widgets/intermediate-1/ch8-inventory-systems.gen.js");
const F = require("../widgets/intermediate-1/ch8-cost-flow.gen.js");
const N = Number(process.argv[2] || 30000), LOT = 500;

function lots(events, sys, method) {
  const shelf = []; let owed = 0, cogs = 0;
  const ship = n => { for (; n > 0; n -= LOT) {
    if (!shelf.length) throw Error("sold more than on hand");
    if (method === "average") { const a = shelf.reduce((x, y) => x + y, 0) / shelf.length; cogs += a; shelf.pop(); shelf.fill(a); }
    else cogs += method === "fifo" ? shelf.shift() : shelf.pop();
  } };
  for (const e of events) {
    if (e.type !== "sell") for (let i = 0; i < e.units; i += LOT) shelf.push(e.cents * LOT / 100);
    else if (sys === "perpetual") ship(e.units); else owed += e.units;
  }
  ship(owed);
  return { ei: shelf.reduce((x, y) => x + y, 0), cogs };
}
const book = [["beg", 1, 2000, 530], ["buy", 8, 8000, 550], ["sell", 14, 6000, 1200], ["buy", 18, 6000, 560], ["sell", 25, 7000, 1100], ["buy", 28, 4000, 580]]
  .map(([type, day, units, cents]) => ({ type, day, units, cents }));
[["periodic", "fifo", 40000, 71400], ["perpetual", "fifo", 40000, 71400], ["periodic", "lifo", 38100, 73300], ["perpetual", "lifo", 39300, 72100],
 ["periodic", "average", 38990, 72410], ["perpetual", "average", 39832, 71568]].forEach(([s, m, ei, cogs]) => assert.deepEqual(F.solve(book, s, m), { ei, cogs }, s + m));

const seen = {};
for (let k = 0; k < N; k++) {
  const P = F.build(k), at = `round ${k}`;
  seen[P.sys + " " + P.method] = (seen[P.sys + " " + P.method] || 0) + 1;
  for (const s of F.SYSTEMS) for (const m of F.METHODS) {
    const a = P.results[s][m], b = lots(P.events, s, m);
    assert(Math.abs(a.ei - b.ei) < 0.01 && Math.abs(a.cogs - b.cogs) < 0.01, `${at} ${s} ${m}`);
    assert(Number.isInteger(a.ei) && Number.isInteger(a.cogs) && a.ei > 0 && a.cogs > 0 && a.ei + a.cogs === P.ga.cost, at);
    assert.equal(!!F.gradeFinal(P, a.ei, a.cogs).ok, a.ei === P.ans.ei, at);
    if (P.method !== "average" && m !== "average") assert.equal(!!F.gradeLayers(P, F.allocate(P.events, P.sys, m).cols).ok, m === P.method, at);
  }
  for (const s of F.SYSTEMS) assert((P.results[s].lifo.cogs > P.results[s].fifo.cogs) === P.rising, at);
  P.events.forEach((e, i) => assert(!i || e.day > P.events[i - 1].day, at));
  assert(F.gradeAvailable(P, P.ga.units, P.ga.cost).ok, at);
  P.moving.forEach(r => { if (r.e.type === "sell") { assert(Number.isInteger(r.avg), at); assert(F.gradeSaleCost(r.cost / 100, r).ok, at); assert(!F.gradeSaleCost(r.e.units * r.e.cents / 100, r).ok, at); } });
  assert(!F.gradeFinal(P, P.ans.cogs, P.ans.ei).ok, at);
  assert(!/undefined|NaN|Infinity/.test(JSON.stringify(P)), at);
}
assert.equal(Object.keys(seen).length, 6);

for (let k = 0; k < N; k++) {
  const P = S.build(k), a = P.a, at = `round ${k}`, led = { perpetual: { Inventory: a.beg }, periodic: { Inventory: a.beg } };
  const post = (s, n, v) => { led[s][n] = (led[s][n] || 0) + v; };
  assert(Object.values(a).every(v => Number.isInteger(v) && v > 0) && a.sales > a.cogs, at);
  P.steps.forEach(st => ["perpetual", "periodic"].forEach(sys => {
    const x = st[sys];
    if (x.close) return S.closing(a).forEach(([n, d, c]) => post(sys, n, d - c));
    assert(S.grade(st, sys, x.none ? { none: true } : x).ok, at);
    assert(!S.grade(st, sys, x.none ? { dr: "Inventory", cr: "Cash", amt: 1 } : { none: true }).ok, at);
    if (!x.none) {
      post(sys, x.dr, x.amt); post(sys, x.cr, -x.amt);
      assert(!S.grade(st, sys, { dr: x.cr, cr: x.dr, amt: x.amt }).ok, at);
      assert(S.ACCOUNTS.includes(x.dr) && S.ACCOUNTS.includes(x.cr), at);
    }
  }));
  for (const s in led) { assert.equal(led[s].Inventory, a.end, at); assert.equal(led[s]["Cost of Goods Sold"], a.cogs, at); }
  ["Purchases", "Freight-In", "Purchase Returns"].forEach(n => assert.equal(led.periodic[n], 0, at));
  const cells = Object.fromEntries(S.closing(a).map(([n, d, c]) => [n, [d, c]])), net = a.end - a.beg;
  assert(S.gradeClose(a, cells).ok, at);
  assert(S.gradeClose(a, { ...cells, Inventory: net > 0 ? [net, 0] : [0, -net] }).ok, at);
  assert(!S.gradeClose(a, { ...cells, Inventory: net > 0 ? [0, net] : [-net, 0] }).ok, at);
  for (const n of S.CLOSE) if (n !== "Accounts Payable") {
    assert(!S.gradeClose(a, { ...cells, [n]: [0, 0] }).ok, at);
    assert(!S.gradeClose(a, { ...cells, [n]: cells[n].slice().reverse() }).ok, at);
  }
}
console.log(`OK: ${N} rounds of each widget`, seen);
