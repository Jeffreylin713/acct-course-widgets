/* Checks the Chapter 5 problem generators. Run: node tests/ch5.test.js [first] [last]
   The page draws rounds 100000 to 999999. */
const assert = require("node:assert"), L = require("../assets/ch5-logic.js");
const FROM = Number(process.argv[2] || 100000), TO = Number(process.argv[3] || FROM + 99999), N = TO - FROM + 1, near = (a, b, t) => assert(Math.abs(a - b) <= t, `${a} vs ${b}`);

// Factors printed in standard tables
for (const [k, n, i, f] of [["PV1", 1, 8, .92593], ["PV1", 2, 8, .85734], ["PV1", 4, 8, .73503], ["PV1", 6, 8, .63017], ["PVAD", 6, 10, 4.79079], ["PVOA", 6, 10, 4.35526],
  ["PV1", 3, 10, .75131], ["PV1", 2, 10, .82645], ["PVOA", 40, 5, 17.15909], ["PV1", 40, 5, .14205]]) assert.equal(L.tableFactor(k, n, i), f);

// Independent value: discount each cash flow one period at a time, no annuity formula
const walk = (flows, pct) => flows.reduceRight((v, f) => v / (1 + pct / 100) + f, 0); // flows[0] is today
const right = (v, a) => { assert(L.within(v, a), `${v} not in ${a.lo}..${a.hi}`); };
let disc = 0, prem = 0, faceCount = 0;
for (let s = FROM; s <= TO; s++) {
  let p = L.uneven(s), flows = Array(p.payments.at(-1).n + 1).fill(0);
  p.payments.forEach(x => { flows[x.n] += x.amount; assert(x.year === p.base + x.n && x.amount > 0 && x.n <= 12);
    right(x.amount * x.factor, x.pv); right(Math.round(x.amount * x.factor), x.pv); assert(!L.within(x.amount, x.pv)); });
  right(walk(flows, p.rate), p.total); right(p.payments.reduce((t, x) => t + Math.round(x.amount * x.factor), 0), p.total);
  assert(!L.within(p.nominal, p.total) && p.total.hi - p.total.lo < 8);

  p = L.deferred(s); flows = Array(p.last - p.year + 1).fill(0).map((_, t) => t >= p.first - p.year ? p.payment : 0);
  assert.equal(flows.filter(Boolean).length, p.count);
  const v = walk(flows, p.rate);
  for (const R of [p.oa, p.ad]) {
    near(R.today.show, v, 2 + v * 2e-5); right(v, R.today); right(v, p.note);
    right(Math.round(Math.round(p.payment * R.fa) * R.fd), R.today); right(Math.round(Math.round(p.payment * R.fa) * R.fd), p.note);
    assert(R.back >= 1 && !L.within(R.at.show, R.today));
  }
  assert(!L.within(p.oa.at.show, p.ad.at) && !L.within(p.cash, p.note));
  let amt = Math.round(p.ad.today.show), want = [{ account: "X", side: "dr", amount: p.note }, { account: "Y", side: "cr", amount: p.note }];
  assert(L.checkEntry([{ account: "Y", dr: NaN, cr: amt }, { account: "X", dr: amt, cr: NaN }], want).ok);
  assert(L.checkEntry([{ account: "Y", dr: 0, cr: amt }, { account: "X", dr: amt, cr: 0 }], want).ok); // zeros in the unused column
  assert(!L.checkEntry([{ account: "Y", dr: amt, cr: NaN }, { account: "X", dr: NaN, cr: amt }], want).ok);

  const cost = Math.round(v); right(p.cash - cost, p.discount); assert(p.discount.lo > 0); if (p.method === "face") faceCount++;

  p = L.bond(s); flows = Array(p.n + 1).fill(p.interest); flows[0] = 0; flows[p.n] += p.face;
  const x = walk(flows, p.pct), t = Math.round(p.interest * p.fi) + Math.round(p.face * p.fp);
  assert(Number.isInteger(p.interest) && p.n <= 40 && p.pct >= 2.5 && p.pct <= 6 && p.stated >= 3);
  [x, Math.round(x), t].forEach(c => { right(c, p.price); right(Math.abs(p.face - c), p.adj); assert(p.kind === "discount" ? c < p.face : c > p.face); });
  assert(!L.within(p.face, p.price) && p.adj.lo > 0);
  p.kind === "discount" ? disc++ : prem++;
  // First interest payment: bonds after one period are worth the remaining cash flows at the same market rate.
  const F1 = p.firstInterest(), after = walk(flows.slice(1).map((c, t) => t ? c : 0), p.pct), up = Math.sign(p.face - p.price.show);
  right(x * p.pct / 100, F1.expense); right(Math.round(p.price.show * p.pct / 100), F1.expense); right(up * (x * p.pct / 100 - p.interest), F1.amort); right(after, F1.carrying);
  assert(F1.amort.lo > 0 && up * (after - x) > 0 && up * (p.face - after) > 0 && !L.within(p.price.show, F1.carrying) && !L.within(p.interest, F1.expense) && !L.within(Math.abs(p.face - x) / p.n, F1.amort));
}
// Reading what students type
for (const [t, v] of [["$12,500", 12500], ["12500.50", 12500.5], [".05", .05], ["", NaN], ["１２，５００", 12500], ["12x", NaN], ["1.2.3", NaN]]) assert.deepEqual(L.readNumber(t), v);
console.log(`ok: ${N} rounds of each widget (bonds: ${disc} discount, ${prem} premium; notes: ${faceCount} at face)`);
