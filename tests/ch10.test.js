/* Chapter 10 answers: node tests/ch10.test.js
   1. The class-exercise numbers must give the class solution.
   2. Random rounds are solved again here from the facts on the page, without the solve() code. */
const assert = require("assert"), L = require("../assets/ch10-logic.js");
const { Property, Goodwill, Exchange, Interest, Project } = L, ROUNDS = 20000;
const near = (a, b, m) => assert(Math.abs(a - b) < 0.01, `${m}: ${a} vs ${b}`);
const d = (m, end = false) => ({ m, end });

{ // class solutions
  let s = Property.solve({ price: 4e6, closing: [16000, 5000, 4000], fvLand: 3.3e6, fvBuilding: 1.1e6, improvements: [82000, 40000], demolition: 250000, salvage: 6000, grading: 86000 });
  assert.deepStrictEqual([s.land, s.building, s.improvements, s.landOnly], [3018750, 1006250, 122000, 4355000]);
  assert.strictEqual(Goodwill.solve({ price: 17e6, assets: [7.5e6, 14e6, 1.5e6], liabilities: [4e6, 5.5e6] }).goodwill, 3.5e6);
  const ex = fair => Exchange.solve({ cost: 400000, accum: 220000, fair, cash: 60000 });
  assert.deepStrictEqual([ex(200000).newCost, ex(200000).diff, ex(170000).newCost, ex(170000).diff], [260000, 20000, 230000, -10000]);
  const rows = a => a.map(([date, amount]) => ({ date, amount }));
  s = Interest.solve({ spend: rows([[d(1), 5e5], [d(3), 6e5], [d(7, 1), 4.8e5], [d(9, 1), 6e5], [d(12, 1), 3e5]]), debt: 1e7, rate: 8 });
  near(s.average, 1350000, "E10-23 average"); near(s.capitalized, 108000, "E10-23");
  s = Project.solve({ y1: rows([[d(1), 1e6], [d(3), 6e5], [d(6, 1), 8e5], [d(10), 6e5]]), y2: rows([[d(1, 1), 270000], [d(4, 1), 585000], [d(8, 1), 9e5]]), n: 9, loan: 3e6, loanRate: 100, notes: [{ amount: 4e6, rate: 60 }, { amount: 6e6, rate: 80 }] });
  [[s.cap1, 205000], [s.cap2, 271980], [s.cost, 5231980], [s.exp1, 815000], [s.exp2, 748020]].forEach(([a, b], i) => near(a, b, "P10-9 " + i));
}

assert.deepStrictEqual(['.5', '0.5', '7.6%', '１２３', '$1,200', '0', '-5', '(5)', 'abc', ''].map(L.read), [0.5, 0.5, 7.6, 123, 1200, 0, null, null, null, null]);

function blanks(list, round) {
  for (const b of list) {
    assert(Number.isFinite(b.ans) && b.ans >= 0, `${b.id} ${b.ans} round ${round}`);
    if (b.unit === "$") assert(Number.isInteger(b.ans), `${b.id} not whole dollars: ${b.ans} round ${round}`);
    assert(L.check(b, b.ans).ok && b.how && b.tip);
    for (const [v, m] of b.wrongs) if (Math.abs(v - b.ans) > 1) assert(!L.check(b, v).ok && m);
    assert(!/undefined|NaN|\d\.\d{3,}/.test(JSON.stringify(b.how) + b.label + b.wrongs.map(w => w[1])), `${b.id} text round ${round}: ${b.how}`);
  }
}
function entry(want, round) {
  const t = s => want.filter(w => w.side === s).reduce((a, w) => a + w.amount, 0);
  near(t("dr"), t("cr"), "entry balance, round " + round);
  const lines = want.map(w => ({ account: w.account, dr: null, cr: null, [w.side]: w.amount })).reverse();
  assert(L.checkEntry(lines, want).ok);
  lines[0] = { ...lines[0], dr: lines[0].cr, cr: lines[0].dr }; assert(!L.checkEntry(lines, want).ok);
}
// Months from the printed date to the end, read from the text the student sees.
function left(label, n) {
  const [m, day] = label.split(" "), k = L.MONTHS.indexOf(m) + 1;
  assert(k > 0 && (day === "1" || Number(day) === L.LAST[k - 1]), label);
  return day === "1" ? n - k + 1 : n - k;
}
const seen = { below1: 0, above1: 0, below2: 0, above2: 0, gainFirst: 0, sameValue: 0 };

for (let i = 0; i < ROUNDS; i++) {
  const n = 100000 + i * 41;
  { const P = Property.make(n), B = P.blanks, pool = P.items1.filter(x => x.group === "acquire").reduce((a, x) => a + x.amount, 0);
    blanks(Object.values(B), n); near(B.total.ans, pool, "pool " + n); near(B.land.ans + B.building.ans, pool, "split " + n);
    near(B.land.ans / B.building.ans, P.fvLand / P.fvBuilding, "ratio " + n);
    near(B.improvements.ans, P.later.reduce((a, x) => a + x.amount, 0), "improve " + n);
    near(B.land2.ans, P.items2.reduce((a, x) => a + x.sign * x.amount, 0), "land2 " + n);
    P.items1.forEach(x => ["acquire", "improve", "out"].forEach(g => assert.strictEqual(Property.grade1(x, g).ok, g === x.group)));
    P.items2.forEach(x => [1, -1, 0].forEach(g => assert.strictEqual(Property.grade2(x, g).ok, g === x.sign))); }
  { const P = Goodwill.make(n), net = P.lines.reduce((a, l) => a + (l.kind === "asset" ? l.fair : -l.fair), 0);
    blanks(Object.values(P.blanks), n); entry(P.entry, n); near(P.blanks.net.ans, net, "net " + n); near(P.blanks.goodwill.ans, P.price - net, "gw " + n);
    assert(P.price > net && P.lines.every(l => l.book > 0 && l.fair > 0) && P.buyer.split(" ")[0] !== P.target.split(" ")[0]);
    if (P.lines.some(l => l.book === l.fair)) seen.sameValue++; }
  { const P = Exchange.make(n); blanks([P.bookBlank, ...P.cases.flatMap(c => Object.values(c.blanks))], n);
    assert.deepStrictEqual(P.cases.map(c => c.S.kind).sort(), ["gain", "loss"]); if (P.cases[0].S.kind === "gain") seen.gainFirst++;
    for (const c of P.cases) { entry(c.entry, n); near(c.blanks.newCost.ans, c.f.fair + P.cash, "new " + n); near(c.blanks.amount.ans, Math.abs(c.f.fair - (P.cost - P.accum)), "g/l " + n); assert(c.f.fair > 0); } }
  { const P = Interest.make(n), avg = P.spend.reduce((a, e) => a + e.amount * left(e.label, 12) / 12, 0);
    blanks(Object.values(P.blanks), n); near(P.blanks.average.ans, avg, "avg " + n); near(P.blanks.interest.ans, avg * P.rate / 100, "int " + n);
    assert(P.S.computed < P.S.actual, "limit " + n);
    P.spend.forEach(e => { for (let g = 0; g <= 12; g++) assert.strictEqual(L.gradeMonths(e, g, 12).ok, g === left(e.label, 12)); }); }
  if (i < ROUNDS / 4) { const P = Project.make(n), B = P.blanks; blanks(Object.values(B), n);
    const [a, b] = P.notes, w = (a.amount * a.rate + b.amount * b.rate) / (a.amount + b.amount) / 1000, lr = P.loanRate / 1000;
    const cap = (avg, m) => (avg > P.loan ? P.loan * lr + (avg - P.loan) * w : avg * lr) * m / 12;
    const a1 = P.y1.reduce((t, e) => t + e.amount * left(e.label, 12) / 12, 0), c1 = cap(a1, 12), s1 = P.y1.reduce((t, e) => t + e.amount, 0), s2 = P.y2.reduce((t, e) => t + e.amount, 0);
    const a2 = s1 + c1 + P.y2.reduce((t, e) => t + e.amount * left(e.label, P.n) / P.n, 0), c2 = cap(a2, P.n);
    const all = P.loan * lr + (a.amount * a.rate + b.amount * b.rate) / 1000;
    [[B.otherRate.ans, w * 100], [B.avg1.ans, a1], [B.cap1.ans, c1], [B.opening.ans, s1 + c1], [B.avg2.ans, a2], [B.cap2.ans, c2], [B.cost.ans, s1 + s2 + c1 + c2], [B.actual.ans, all], [B.exp1.ans, all - c1], [B.exp2.ans, all - c2], [B.onLoan1.ans + B.other1.ans, a1], [B.onLoan2.ans + B.other2.ans, a2]].forEach(([x, y], k) => near(x, y, `P10-9 #${k} round ${n}`));
    assert(c1 <= all && c2 <= all * P.n / 12, "limit " + n);
    seen[a1 > P.loan ? "above1" : "below1"]++; seen[a2 > P.loan ? "above2" : "below2"]++; }
}
console.log(`Class solutions match. ${ROUNDS} random rounds per topic passed (${ROUNDS / 4} for P10-9).`, seen);
