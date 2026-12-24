/* Run: node tests/ch2.test.js
   Reads each problem the way a student does (from its wording), solves it
   separately from the generator, and compares the answers. */
const assert = require("assert");
const G = require("../widgets/intermediate-1/ch2-adjusting-entries.gen.js");
const C = require("../widgets/intermediate-1/ch2-closing-entries.gen.js");
const N = Number(process.argv[2] || 100000);
const M = "January February March April May June July August September October November December".split(" ");
const W = { one: 1, two: 2, three: 3, four: 4, six: 6, nine: 9, twelve: 12 };
const dollars = t => (t.match(/\$[\d,]+/g) || []).map(s => Number(s.replace(/[$,]/g, "")));
const startMonth = t => M.indexOf(/On (\w+) 1, \d{4}/.exec(t)[1]) + 1;
const elapsed = m => 12 - m + 1;

function solve(it, text5) {
  const t = it.text, d = dollars(t);
  if (it.kind === "prepaid") {
    const y = /(\w+)-year/.exec(t), n = y ? W[y[1]] * 12 : W[/next (\w+) months/.exec(t)[1]], used = elapsed(startMonth(t));
    const what = /insurance/.test(t) ? "Insurance" : "Rent";
    return new RegExp(`debited ${what} Expense`).test(t) ? [`Prepaid ${what}`, `${what} Expense`, d[0] * (n - used) / n] : [`${what} Expense`, `Prepaid ${what}`, d[0] * used / n];
  }
  if (it.kind === "depreciation") {
    const life = /(\d+)-year/.exec(t);
    return ["Depreciation Expense", "Accumulated Depreciation", life ? (d[0] - d[1]) / Number(life[1]) : d[0]];
  }
  if (it.kind === "salaries") return ["Salaries Expense", "Salaries Payable", d.length > 1 ? d[0] - d[1] : d[0]];
  if (it.kind === "interest") {
    const amt = d[0] * (Number(/(\d+)%/.exec(t)[1]) / 100) * elapsed(startMonth(t)) / 12;
    return /borrowed/.test(t) ? ["Interest Expense", "Interest Payable", amt] : ["Interest Receivable", "Interest Revenue", amt];
  }
  const n = W[/for (\w+) months/.exec(text5)[1]], used = elapsed(startMonth(text5)), what = /rent/.test(text5) ? "Rent" : "Service";
  const booked = /credited (.+?) for the entire/.exec(t)[1];
  return booked.startsWith("Deferred") ? [`Deferred ${what} Revenue`, `${what} Revenue`, d[0] * used / n] : [`${what} Revenue`, `Deferred ${what} Revenue`, d[0] * (n - used) / n];
}

const X = require("../assets/exercise.js");
[["12,000", 12000], ["\uff11\uff12\uff0c\uff10\uff10\uff10", 12000], ["$12,000.00", 12000], ["12000.", 12000], [".5", 0.5], ["-500", -500], ["\u2212500", -500], ["($500)", -500], ["12k", null], ["", null], ["-", null], [".", null], ["()", null]]
  .forEach(([s, v]) => assert.strictEqual(X.parseSigned(s), v, s));
["-500", "(500)", "abc", ""].forEach(s => assert.strictEqual(X.parse(s), null, s));
assert.strictEqual(X.parse(".6"), 0.6);

const seen = {};
for (let k = 0; k < N; k++) {
  const p = G.build(k), tot = { assets: 0, liabilities: 0, income: 0 };
  assert.equal(p.items.length, 6);
  p.items.forEach((it, i) => {
    const a = it.ans, [dr, cr, amt] = solve(it, p.items[4].text), at = `round ${k} item ${i + 1}: ${it.text}`;
    assert.equal(a.dr, dr, at); assert.equal(a.cr, cr, at);
    assert(Math.abs(a.amt - amt) < 1e-6, at + ` ${a.amt} vs ${amt}`);
    assert(Number.isInteger(a.amt) && a.amt > 0, at);
    assert(a.dr in G.ACCOUNTS && a.cr in G.ACCOUNTS, at);
    assert(!/undefined|NaN|\u2212\$/.test(JSON.stringify(it)), at);
    if (it.kind === "salaries" && it.original) assert(it.original.amt * 2 < a.amt + it.original.amt, at);  // mid-month pay is under half
    assert(!/\ba (8|11|18)-year/.test(it.text), at);
    if (it.kind === "interest") {             // maturity must fall after year-end
      assert(Number(/on \w+ \d+, (\d{4})\./.exec(it.text)[1]) > p.year, at);
    }
    if (it.original) dollars(it.text).includes(it.original.amt) || assert.fail(at);
    assert(G.grade(it, a.dr, a.cr, a.amt).ok, at);
    assert(!G.grade(it, a.cr, a.dr, a.amt).ok, at);
    it.mistakes.forEach(m => assert(!G.grade(it, a.dr, a.cr, m.amt).ok, at));
    const e = G.effect(a);
    assert.equal(e.assets, e.liabilities + e.income, at);
    if (!it.whatIf) for (const f in tot) tot[f] += e[f];
    const key = it.kind + "|" + a.dr + "|" + a.cr; seen[key] = (seen[key] || 0) + 1;
  });
  assert.equal(p.items[4].ans.amt + p.items[5].ans.amt, p.items[4].original.amt);
  assert.equal(tot.assets, tot.liabilities + tot.income);
}

let losses = 0;
const DEBIT = /expense$|^Cost of goods sold$|^Cash$|receivable$|^Prepaid|^Inventory$/, REV = /^(Sales|Interest|Rent) revenue$/, EXP = /expense$|^Cost of goods sold$/;
for (let k = 0; k < N; k++) {
  const p = C.build(k);
  let rev = 0, exp = 0;
  assert.equal(new Set(p.rows.map(x => x.name)).size, p.rows.length);
  p.rows.forEach(x => {
    assert(Number.isInteger(x.amt) && x.amt > 0, `round ${k} ${x.name} ${x.amt}`);
    assert.equal(x.side, DEBIT.test(x.name) ? "dr" : "cr", x.name);
    const want = REV.test(x.name) ? "dr" : EXP.test(x.name) ? "cr" : "open";
    if (want === "dr") rev += x.amt;
    if (want === "cr") exp += x.amt;
    ["dr", "cr", "open"].forEach(a => assert.equal(C.gradeRow(x, a).ok, a === want, x.name));
  });
  const amt = n => (p.rows.find(x => x.name === n) || { amt: 0 }).amt, has = n => amt(n) > 0;
  assert.equal(p.rows.filter(x => x.type === "permanent").length, 3);
  if (has("Accumulated depreciation")) assert(has("Depreciation expense") && amt("Accumulated depreciation") >= amt("Depreciation expense"));
  if (has("Interest payable")) assert(has("Interest expense") && amt("Interest payable") <= amt("Interest expense"));
  if (has("Prepaid insurance")) assert(has("Insurance expense"));
  if (has("Deferred rent revenue")) assert(has("Rent revenue"));
  assert.equal(p.revenue, rev); assert.equal(p.expense, exp);
  assert.equal(p.income, rev - exp); assert.equal(p.ending, p.beginning + rev - exp);
  assert(p.beginning > 0 && p.ending > 0 && p.income !== 0);
  if (p.income < 0) losses++;
}
console.log(`Adjusting: ${N} rounds, ${N * 6} entries solved independently, all match.`);
console.log(seen);
console.log(`Closing: ${N} rounds, all match (${losses} with a net loss).`);
