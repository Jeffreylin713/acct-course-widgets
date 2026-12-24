/* Checks thousands of random Chapter 3 rounds against answers worked out a second way.
   Run: node tests/ch3-answers.test.js */
const assert = require("assert"), P = require("../assets/ch3-problems.js");
const N = +process.argv[2] || 20000, sum = a => a.reduce((t, x) => t + x, 0);
const whole = (...a) => a.forEach(x => assert(Number.isInteger(x) && x > 0, "not a positive whole number: " + x));

for (let i = 0; i < N; i++) { // E3-1
  const p = P.missing();
  whole(p.cash, p.ar, p.inv, p.ppe, p.ap, p.sal, p.pic, p.note, p.interest, p.tcl, p.tca, p.sti, p.ta, p.tl, p.re);
  assert.strictEqual(p.noteCurrent, /months/.test(p.noteTerm));
  const cl = p.ap + p.sal + p.interest + (p.noteCurrent ? p.note : 0);
  assert.strictEqual(cl, p.tcl); assert(Math.abs(p.tca / cl - p.ratio) < 1e-12);
  assert.strictEqual(p.cash + p.ar + p.inv + p.sti, p.tca);
  assert.strictEqual(p.cash + p.ar + p.inv + p.sti + p.ppe, p.ap + p.sal + p.interest + p.note + p.pic + p.re);
}
// E3-2: the category of each account, listed separately from the generator
const KEY = [[/^Cash$|^Inventory|^Supplies|next \d+ months\)$|^Short-term inv|^Interest rec|^Accounts rec|^Allowance/, "ca"], [/held for inv|\(long-term\)|set aside/, "inv"],
  [/used in op|^Equipment|^Accumulated dep/, "ppe"], [/^Patent|^Trademark|^Franchise|^Goodwill/, "intan"], [/13 months/, "oth"],
  [/^Accounts pay|due in \d+ months\)|^Deferred.*next 12|^Income taxes|^Salaries|^Current mat/, "cl"], [/due in \d years\)|more than a year/, "ltl"],
  [/^Common|^Additional|^Preferred/, "pic"], [/^Retained|^Accumulated amount/, "re"]];
const special = { "Deferred revenue (for the next 12 months)": "cl" };
for (let i = 0; i < N; i++) {
  const p = P.classify(); let a = 0, c = 0;
  p.items.forEach(x => {
    whole(x.amt); assert(!/[{}]/.test(x.name));
    assert.strictEqual(special[x.name] || KEY.find(k => k[0].test(x.name))[1], x.cat, x.name);
    assert.strictEqual(x.contra, /^Allowance|^Accumulated dep|^Discount/.test(x.name));
    const v = x.contra ? -x.amt : x.amt; ["ca", "inv", "ppe", "intan", "oth"].includes(x.cat) ? a += v : c += v;
  });
  assert.strictEqual(a, c); assert.strictEqual(a, p.assets);
  const has = r => p.items.some(x => r.test(x.name));
  if (has(/^Allow/)) assert(has(/^Accounts rec/)); if (has(/^Discount/)) assert(has(/^Bonds/)); if (has(/^Accumulated dep/)) assert(has(/^Equipment|^Building/));
}
for (let i = 0; i < N; i++) { // E3-9: post every entry, close to retained earnings, compare
  const p = P.rollforward(), o = p.open, bal = {};
  ["cash", "ar", "inv", "cost"].forEach(k => bal[k] = o[k]); ["ad", "ap", "ip", "note", "cs", "re"].forEach(k => bal[k] = -o[k]);
  assert.strictEqual(sum(Object.values(bal)), 0);
  p.events.forEach(e => {
    e.lines.forEach(l => { whole(l.amt); bal[l.acct] = (bal[l.acct] || 0) + (l.side === "Dr" ? l.amt : -l.amt); });
    assert.strictEqual(sum(e.lines.filter(l => l.side === "Dr").map(l => l.amt)), sum(e.lines.filter(l => l.side === "Cr").map(l => l.amt)));
  });
  ["sales", "cogs", "opex", "intexp", "depexp"].forEach(k => { bal.re += bal[k]; delete bal[k]; });
  for (const k in bal) assert.strictEqual(Math.abs(bal[k]), p.end[k], k);
  whole(...Object.values(p.end)); assert(p.end.ad < p.cost);
  const dueYear = +p.due.slice(-4); assert.strictEqual(p.noteCurrent, dueYear === p.y2 + 1); assert(dueYear > p.y2);
}
for (let i = 0; i < N; i++) { // E3-17
  const p = P.ratios(), a = k => p.lines[k] ? p.lines[k].amt : 0;
  assert.strictEqual(a("cash") + a("sti") + a("ar") + a("inv") + a("oca"), a("tca")); assert.strictEqual(a("tca") + a("lta"), a("ta"));
  assert.strictEqual(a("tcl") + a("ltl") + a("eq"), a("tle")); assert.strictEqual(a("ta"), a("tle"));
  assert.strictEqual(a("rev") - a("costs"), a("op")); assert.strictEqual(a("op") + a("oth"), a("pre")); assert.strictEqual(a("pre") - a("tax"), a("ni"));
  const v = { cr: a("tca") / a("tcl"), at: (a("tca") - a("inv") - a("oca")) / a("tcl"), de: (a("ta") - a("eq")) / a("eq"), tie: (a("ni") + a("tax") + a("int")) / a("int") };
  for (const k in v) { assert(Math.abs(v[k] - p.val[k]) < 1e-9); assert.strictEqual(p.stronger[k], k === "de" ? v[k] < p.ind[k] : v[k] > p.ind[k]); assert(v[k].toFixed(2) !== p.ind[k].toFixed(2)); }
  const ok = (ids, r, s) => P.samePieces(ids, p.lines, p.target[r][s]);
  assert(ok(["tca"], "cr", "num") && ok(["ap", "ocl"], "cr", "den") && ok(["tcl", "ltl"], "de", "num") && ok(["pre", "int"], "tie", "num") && ok(["ni", "tax", "int"], "tie", "num") && ok(["op", "oth", "int"], "tie", "num"));
  assert(!ok(["op"], "tie", "num") && !ok(["op", "int"], "tie", "num") && !ok(["tca", "cash"], "cr", "num") && !ok(["tca"], "at", "num") && !ok(["tle"], "de", "num") && !ok([], "cr", "num"));
}
const seen = {}; let last = "";
for (let i = 0; i < N; i++) { // E3-20: computed direction must equal the textbook-style key
  const p = P.effects(), b = p.b; assert(p.start !== last); last = p.start;
  assert.strictEqual(b.cash + b.ar + b.i + b.lta, b.cl + b.ltl + b.eq); whole(b.cash, b.ar, b.i, b.lta, b.cl, b.ltl, b.eq);
  p.actions.concat(p.example).forEach(a => {
    assert(a.amt > 0 && a.amt <= b.cash);
    ["cr", "at", "de"].forEach((r, j) => {
      const s = a.s[r], x = s.before[0] / s.before[1], y = s.after[0] / s.after[1];
      assert(x !== 1); whole(...s.after); assert.strictEqual(s.dir, (x > 1 && a.above || a.ans)[j], a.name + " " + r);
      (seen[a.name + " " + r] = seen[a.name + " " + r] || {})[s.dir] = 1;
      assert.strictEqual(s.dir, y.toFixed(2) > x.toFixed(2) ? "I" : y.toFixed(2) < x.toFixed(2) ? "D" : "N"); // the change shows at two decimals
    });
  });
}
// Exactly these answers depend on where the ratio starts
assert.deepStrictEqual(Object.keys(seen).filter(k => Object.keys(seen[k]).length > 1).sort(),
  ["Issue short-term notes for cash at", "Issue short-term notes for cash cr", "Pay accounts payable at", "Pay accounts payable cr", "Purchase inventory on account cr"]);
console.log(`All 5 problem types passed, ${N.toLocaleString()} random rounds each.`);
