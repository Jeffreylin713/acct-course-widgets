/* Run: node tests/ch6.test.js
   Reads each problem from the words the student sees, solves it separately from
   the generator, and compares every answer. Also replays the workbook examples' rules. */
const assert = require("assert");
const A = require("../widgets/intermediate-1/ch6-bonus-most-likely.gen.js");
const B = require("../widgets/intermediate-1/ch6-bonus-expected-value.gen.js");
const C = require("../widgets/intermediate-1/ch6-long-term-contract.gen.js");
const G = require("../assets/ch6.js");
const N = Number(process.argv[2] || 100000);
const strip = t => t.replace(/<[^>]+>/g, "");
const dollars = t => (t.match(/\$[\d,]+/g) || []).map(s => Number(s.replace(/[$,]/g, "")));
const pct = t => (t.match(/(\d+)%/g) || []).map(s => parseInt(s));
const W = { six: 6, eight: 8, ten: 10, twelve: 12, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8 };
const near = (a, b, at) => assert(Math.abs(a - b) < 1e-6, `${at}: ${a} vs ${b}`);
const seen = {}, count = k => seen[k] = (seen[k] || 0) + 1;
const val = (e, a) => e.ans[a] || 0;

// Checks that hold for any phase: grading accepts the answer, rejects every listed mistake, and text is clean.
function phase(ph, at) {
  assert(!/undefined|NaN|\[object/.test(JSON.stringify(ph)), at + " text");
  if (ph.type === "choice") return assert.equal(ph.options.filter(o => o.ok).length, 1, at);
  if (ph.type === "fields") return ph.fields.forEach(f => field(f, at));
  const v = Object.values(ph.ans);
  near(v.reduce((s, x) => s + x, 0), 0, at + " balances");
  v.forEach(x => assert(Number.isInteger(x), at + " whole dollars " + x));
  Object.keys(ph.ans).forEach(a => assert(ph.accounts.includes(a), at));
  assert(G.gradeEntry(ph, ph.ans).ok, at);
  assert(!G.gradeEntry(ph, {}).ok);
  assert(!G.gradeEntry(ph, Object.fromEntries(Object.entries(ph.ans).map(([a, x]) => [a, -x]))).ok, at + " flipped");
  ph.accounts.forEach(a => assert(!G.gradeEntry(ph, { ...ph.ans, [a]: val(ph, a) + 1 }).ok, at + " off by 1"));
  ph.wrong.forEach(w => { near(Object.values(w.net).reduce((s, x) => s + x, 0), 0, at + " wrong balances"); });
}
function field(f, at) {
  const where = `${at} ${f.label}`;
  assert(Number.isFinite(f.ans), where);
  assert(G.gradeField(f, String(f.ans)).ok, where);
  assert(!G.gradeField(f, String(f.ans + (f.tol || 0) * 11 + 1)).ok, where);
  assert(!G.gradeField(f, "").ok, where);
  (f.wrong || []).forEach(([w]) => { if (Math.abs(w - f.ans) > (f.tol || 0) + 0.06) { const g = G.gradeField(f, String(w)); assert(!g.ok && g.msg, where + " accepts " + w); } });
}
const phases = (p, at) => p.steps.forEach((s, i) => { assert(!/undefined|NaN/.test(s.text + s.title + s.when), at); s.phases.forEach((ph, j) => phase(ph, `${at} step ${i + 1}.${j + 1}`)); });

for (let k = 0; k < N; k++) {
  { // Most likely amount
    const p = A.build(k), at = `bonus ${k}`, t = p.steps.map(s => strip(s.text)); phases(p, at);
    const [rate, bonus] = dollars(p.story), days = i => Number(/worked (\d+)/.exec(t[i])[1]), d1 = days(0), d2 = days(1), p1 = pct(t[0])[0], p2 = pct(t[1])[0];
    assert(p1 !== 50 && p2 !== 50 && d1 <= 15 && d2 <= p.last - 15 && rate > 0 && bonus > 0, at);
    const won = !/did not earn/.test(t[2]), e = p.steps.map(s => s.phases[s.phases.length - 1]);
    const book = { ar: 0, br: 0, rev: 0 };
    book.br = p1 > 50 ? d1 * bonus : 0;
    near(val(e[0], "Accounts Receivable"), d1 * rate, at); near(val(e[0], "Bonus Receivable"), book.br, at); near(val(e[0], "Service Revenue"), -(d1 * rate + book.br), at);
    const now = p2 > 50 ? (d1 + d2) * bonus : 0;
    near(val(e[1], "Accounts Receivable"), d2 * rate, at); near(val(e[1], "Bonus Receivable"), now - book.br, at); near(val(e[1], "Service Revenue"), -(d2 * rate + now - book.br), at);
    const cash = (d1 + d2) * (rate + (won ? bonus : 0));
    near(val(e[2], "Cash"), cash, at);
    for (const a of ["Accounts Receivable", "Bonus Receivable"]) near(e.reduce((s, x) => s + val(x, a), 0), 0, at + " cleared " + a);
    near(-e.reduce((s, x) => s + val(x, "Service Revenue"), 0), cash, at + " revenue = cash");
    assert(e[1].ans["Service Revenue"] < 0, at);
    [p1, p2].forEach((x, i) => assert.equal(p.steps[i].phases[0].options.find(o => o.ok).id, x > 50 ? "in" : "out", at));
    count(`A ${p1 > 50 ? "in" : "out"}>${p2 > 50 ? "in" : "out"} ${won ? "won" : "lost"}`);
  }
  { // Expected value
    const p = B.build(k), at = `refund ${k}`; phases(p, at);
    const st = strip(p.story), [fee, up, back] = dollars(st), n = W[/(\w+)-month/.exec(st)[1]];
    const p1 = pct(strip(p.steps[0].text))[0], chg = strip(p.steps[2].text), p2 = pct(chg)[1], done = W[/start of the (\w+) month/.exec(chg)[1]] - 1, won = /was met/.test(strip(p.steps[4].text));
    const price = x => (x / 100) * (fee * n + up) + (1 - x / 100) * (fee * n - back);
    const [f1, f2] = p.steps[0].phases.map(x => x.fields.map(f => f.ans)), f3 = p.steps[2].phases[0].fields.map(f => f.ans);
    near(f1[0], fee * n + up, at); near(f1[1], fee * n - back, at); near(f2[0], price(p1), at); near(f2[1], price(p1) / n, at);
    const e = [p.steps[1].phases[0], p.steps[2].phases[1], p.steps[3].phases[0], p.steps[4].phases[0]], times = [done, 1, n - done, 1];
    const rev = [price(p1) / n, (price(p2) - price(p1)) / n * done, price(p2) / n];
    rev.forEach((v, i) => near(-val(e[i], "Service Revenue"), v, `${at} revenue ${i}`));
    near(val(e[0], "Cash"), fee, at); near(val(e[1], "Cash"), 0, at); near(val(e[2], "Cash"), fee, at); near(val(e[3], "Cash"), won ? up : -back, at);
    near(f3[0], price(p2), at); near(f3[1], (price(p1) / n - fee) * done, at); near(f3[2], (price(p2) / n - fee) * done, at);
    const sum = a => e.reduce((s, x, i) => s + val(x, a) * times[i], 0);
    near(sum("Bonus Receivable"), 0, at + " cleared"); near(sum("Cash"), won ? fee * n + up : fee * n - back, at); near(-sum("Service Revenue"), sum("Cash"), at + " revenue = cash");
    assert(price(p1) > fee * n && price(p2) > fee * n && done >= 2 && n - done >= 2, at);
    p.posts.forEach((x, i) => { assert.deepEqual(x.net, e[i].ans, at); assert.equal(x.times || 1, times[i], at); });
    count(`B ${p2 > p1 ? "up" : "down"} ${won ? "won" : "lost"}`);
  }
  { // Long-term contract
    const p = C.build(k), at = `contract ${k}`, price = dollars(strip(p.story))[0];
    assert(!/undefined|NaN/.test(JSON.stringify(p)), at);
    let cum = 0, before = 0, sum = 0;
    p.years.forEach((y, i) => {
      cum += p.cost[i]; const est = cum + p.etc[i], to = price * cum / est, F = Object.fromEntries(p.over[i].map(f => [f.id, f]));
      assert(est < price && p.cost[i] > 0 && (i === 2 ? p.etc[i] === 0 : p.etc[i] > 0), at);
      if (F.cum) near(F.cum.ans, cum, at); if (F.est) near(F.est.ans, est, at); near(F.pct.ans, cum / est * 100, at); if (F.rev) near(F.rev.ans, to, at);
      near(F.ry.ans, to - before, at); near(F.gp.ans, to - before - p.cost[i], at);
      p.over[i].forEach(f => field(f, `${at} ${y}`));
      if (i < 2) { // a student who rounds the percentage to one decimal is still right
        const r = Math.round(cum / est * 1000) / 1000 * price;
        assert(G.gradeField(F.rev || F.ry, r.toFixed(2)).ok, at + " rounded percent");
        assert(G.gradeField(F.pct, (cum / est * 100).toFixed(1) + "%").ok, at); assert(G.gradeField(F.pct, String(cum / est)).ok, at + " decimal");
      }
      sum += F.gp.ans; before = to;
      near(p.done.rev[i].ans, i === 2 ? price : 0, at); near(p.done.gp[i].ans, i === 2 ? price - cum : 0, at);
      if (i === 2) near(p.done.gp[2].ans, sum, at + " same total"), near(to, price, at);
    });
    p.done.rev.concat(p.done.gp).forEach(f => field(f, at));
    count(`C ${p.gp.some(g => g < 0) ? "has a loss year" : "profit every year"}, ${p.est[1] > p.est[0] ? "cost up" : p.est[1] < p.est[0] ? "cost down" : "cost same"}`);
  }
}
console.log(`${N} rounds of each widget: every answer matches.`); console.log(seen);

// Feedback: a slip that isn't rounding must not be blamed on rounding, and no message describes a bonus that never existed.
for (let k = 0; k < 5000; k++) {
  const c = C.build(k);
  c.over.flat().forEach(f => { if (!/percentage/.test(JSON.stringify(f.wrong))) assert(!/round/i.test(G.gradeField(f, String(f.ans + 1)).msg), `contract ${k} ${f.label}`); });
  const e = A.build(k), last = e.steps[2].phases[0];
  if (!e.in2 && !e.earned) assert(!/bonus you got/.test(JSON.stringify(last)), `bonus ${k}`);
  const b = B.build(k);
  assert(b.target !== Math.abs(b.chg) && b.k * 2 !== b.n, `refund ${k}`);
}

// Units: an answer typed in full dollars gets a unit reminder, and a percentage box never asks for millions.
for (let k = 0; k < 2000; k++) C.build(k).over.flat().forEach(f => {
  if (f.unit) assert(/percent/i.test(G.gradeField(f, "half").msg));
  else assert(/in millions/.test(G.gradeField(f, String(f.ans * 1e6)).msg) || f.ans === 0, `contract ${k} ${f.label}`);
});
