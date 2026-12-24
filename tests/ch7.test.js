/* Run: node tests/ch7.test.js
   Reads each problem's documents the way a student does, solves it separately from the generator, and compares. */
const assert = require("assert");
const { calc, gradeEntry, net, equal } = require("../assets/ch7.js");
const B = require("../widgets/intermediate-1/ch7-bank-reconciliation.gen.js");
const D = require("../widgets/intermediate-1/ch7-cash-discounts.gen.js");
const F = require("../widgets/intermediate-1/ch7-receivables-financing.gen.js");
const N = Number(process.argv[2] || 100000);

[["2,150", 2150], ["$2,150.00", 2150], ["=43,000-1,200-1,300", 40500], ["60000*2%", 1200], ["5000-(60000*0.02)", 3800], ["\u2212806+201", -605], [".6", 0.6], ["0", 0], ["", null], ["12a", null], ["3+", null], ["(3", null], ["1/0", null], ["alert(1)", null]]
  .forEach(([s, v]) => assert.strictEqual(calc(s), v, s));

const typed = l => l.map(x => ({ acct: x.acct, dr: x.dr || null, cr: x.cr || null }));
function checkEntry(ans, want, accounts, at) {
  assert(equal(net(ans.lines), net(want)), at + JSON.stringify([ans.lines, want]));
  const t = f => ans.lines.reduce((s, l) => s + (l[f] || 0), 0);
  assert(Math.abs(t("dr") - t("cr")) < 1e-6 && ans.lines.every(l => accounts.includes(l.acct) && (l.dr || l.cr) > 0 && Number.isInteger(l.dr || l.cr)), at);
  assert(gradeEntry(typed(ans.lines), ans).ok, at);
  assert(gradeEntry(ans.lines.map(l => ({ acct: l.acct, dr: l.dr || 0, cr: l.cr || 0 })).concat({ acct: "", dr: 0, cr: 0 }), ans).ok, at + "zeros in unused boxes");
  assert(!gradeEntry(typed(ans.lines.map(l => ({ acct: l.acct, dr: l.cr, cr: l.dr }))), ans).ok, at);
  ans.mistakes.forEach(m => {
    const g = gradeEntry(typed(m.lines), ans); assert(!g.ok && g.msg === m.msg, at + m.msg + " / " + g.msg);
    assert(Math.abs(m.lines.reduce((s, l) => s + (l.dr || 0) - (l.cr || 0), 0)) < 1e-6, at + " unbalanced mistake");
  });
  ans.lines.forEach((l, i) => { const x = typed(ans.lines); x[i][l.dr ? "dr" : "cr"]++; const g = gradeEntry(x, ans); assert(!g.ok && g.msg, at); });
  accounts.filter(a => !(a in net(ans.lines))).forEach(a => { const g = gradeEntry(typed(ans.lines).concat({ acct: a, dr: 5, cr: null }), ans); assert(!g.ok && g.msg, at + a); });
}

/* Bank reconciliation: uses only the documents a student sees. */
function solveBank(p) {
  const doc = Object.fromEntries([...p.docs.rec, ...p.docs.led, ...p.docs.stm].map(([id, , amt]) => [id, amt]));
  const text = p.docs.notes.map(n => n.map(x => typeof x === "string" ? x : "$" + x.amt).join("")).join("\n");
  const open = /except (.+?)\. Some/.exec(text)[1].match(/\d+/g);
  const prior = p.docs.rec.filter(l => /check #/.test(l[1])).map(l => ({ no: /#(\d+)/.exec(l[1])[1], amt: -l[2] }));
  const total = f => prior.filter(f).reduce((s, c) => s + c.amt, 0);
  const clearedPrior = total(c => !open.includes(c.no)), stillOpen = total(c => open.includes(c.no));
  const strayDep = Number((/put an? \$(\d+) deposit/.exec(text) || [0, 0])[1]), strayChk = Number((/for an? \$(\d+) check written by/.exec(text) || [0, 0])[1]);
  const [, right, wrong] = /written for \$(\d+) and the bank paid that amount, but your books show \$(\d+)/.exec(text).map(Number);
  const dit = doc.bookRec - (doc.bankRec - doc.dit0 - strayDep);
  const newOut = -doc.bookDisb - wrong + right - (-doc.bankChk - clearedPrior - strayChk);
  const bank = doc.bank1 + dit - newOut - stillOpen - strayDep + strayChk;
  const book = doc.book1 + wrong - right + doc.fee + doc.nsf + (doc.coll || 0);
  const paid = /paid for (.+?)\. It was/.exec(text)[1];
  const acct = { advertising: "Advertising Expense", utilities: "Utilities Expense", repairs: "Repairs Expense", "office supplies": "Supplies Expense" }[paid] || "Accounts Payable";
  const je = [{ acct, dr: right - wrong }, { acct: "Miscellaneous Expense", dr: -doc.fee }, { acct: "Accounts Receivable", dr: -doc.nsf }, { acct: "Cash", dr: book - doc.book1 }];
  if (doc.coll) je.push({ acct: /note for you/.test(text) ? "Notes Receivable" : "Interest Revenue", cr: doc.coll });
  return { doc, dit, newOut, stillOpen, bank, book, je };
}
function checkBank(p, at) {
  const s = solveBank(p), d = s.doc, add = l => l.reduce((t, x) => t + x[2], 0);
  assert.equal(add(p.docs.rec.slice(0, -1)), d.adj0, at); assert.equal(d.adj0, d.book0, at); assert.equal(d.bank0, d.bank0b, at);
  assert.equal(add(p.docs.led.slice(0, -1)), d.book1, at);
  assert.equal(add(p.docs.stm.slice(0, -1)), d.bank1, at);
  assert.equal(s.bank, s.book, at); assert.equal(p.a.bank, s.bank, at); assert.equal(p.a.book, s.book, at);
  assert.equal(p.a.dit, s.dit, at); assert.equal(p.a.newOut, s.newOut, at); assert.equal(p.a.out, s.newOut + s.stillOpen, at);
  assert(s.dit > 0 && s.newOut > 0, at);
  assert(p.cur !== "February" || p.dCur === (p.year % 4 ? "Feb. 28" : "Feb. 29"), at);
  let bank = d.bank1, book = d.book1;
  p.items.forEach(i => { assert(i.amt > 0, at); if (i.side === "bank") bank += i.dir * i.amt; else book += i.dir * i.amt; });
  assert.equal(bank, s.bank, at); assert.equal(book, s.bank, at);
  checkEntry(p.entry, s.je, p.accounts, at);
}
const seen = {};
for (let k = 0; k < N; k++) {
  const p = B.build(k), at = `bank round ${k} `; checkBank(p, at);
  assert(!/undefined|NaN/.test(JSON.stringify([p.docs, p.items, p.entry])), at);
  const ids = [...p.docs.rec, ...p.docs.led, ...p.docs.stm].map(l => l[0]).concat("right", "wrong", "bankErr");
  [1, 2].forEach(st => { const n = ids.filter(i => { const j = B.judge(p, st, i); assert(j.msg && !/undefined/.test(j.msg), at); return j.ok; }).length; assert.equal(n, p.find[st].length, at); });
  ["depCleared", "dit", "disb", "chkCleared", "newOut", "out"].forEach(x => { assert(B.gradeAmount(p, x, p.a[x]).ok, at); const g = B.gradeAmount(p, x, p.a[x] + 1); assert(!g.ok && g.msg, at); });
  const key = [p.bankErr.type, p.slipDiff > 0 ? "recorded low" : "recorded high", p.coll ? p.coll.type : "no collection"].join(", "); seen[key] = (seen[key] || 0) + 1;
}
// A class exercise with known answers
const known = B.solve({ month: 11, year: 2027, company: "A", other: "B", bank0: 3231, dit0: 1200, checks0: [[363, 123], [365, 201], [380, 56], [381, 86], [382, 340]].map(([no, amt]) => ({ no, amt, cleared: no !== 365 })),
  depCleared: 40500, dit1: 2150, chkCleared: 41313, chkOut: 630, slip: { no: 411, right: 320, wrong: 230, what: "advertising", acct: "Advertising Expense" }, bankErr: { type: "deposit", amt: 1300 }, fee: 22, nsf: 440, coll: null });
checkBank(known, "known ");
assert.deepEqual([known.book0, known.bookRec, known.bookDisb, known.book1, known.bankRec, known.bankChk, known.bank1, known.a.dit, known.a.newOut, known.a.out, known.a.bank, known.a.book], [3625, 42650, 41853, 4422, 43000, 41918, 3851, 2150, 630, 831, 3870, 3870]);
assert.equal(known.entry.lines.find(l => l.acct === "Cash").cr, 552);

const edge = { "last day": 0, "one day late": 0 };
for (let k = 0; k < N; k++) {
  const p = D.build(k), at = `discount round ${k} `, g = p.units * p.price, off = g * p.pct / 100, n = g - off;
  if (k < 5000) {
    const nth = x => { const d = new Date(p.sale); d.setUTCDate(d.getUTCDate() + x); return D.date(+d); };
    assert.equal(p.dates.last, nth(p.days), at); assert.equal(p.dates.early, nth(p.early), at); assert.equal(p.dates.late, nth(p.late), at);
  }
  assert(p.early > 0 && p.early <= p.days && p.late > p.days && p.late <= p.due, at);
  if (p.early === p.days) edge["last day"]++; if (p.late === p.days + 1) edge["one day late"]++;
  const AR = "Accounts Receivable", S = "Sales Revenue", c = (a, b) => checkEntry(p.entries[a], b, D.ACCOUNTS, at + a);
  c("grossSale", [{ acct: AR, dr: g }, { acct: S, cr: g }]); c("netSale", [{ acct: AR, dr: n }, { acct: S, cr: n }]);
  c("grossEarly", [{ acct: "Cash", dr: n }, { acct: "Sales Discounts", dr: off }, { acct: AR, cr: g }]); c("netEarly", [{ acct: "Cash", dr: n }, { acct: AR, cr: n }]);
  c("grossLate", [{ acct: "Cash", dr: g }, { acct: AR, cr: g }]); c("netLate", [{ acct: "Cash", dr: g }, { acct: AR, cr: n }, { acct: "Sales Discounts Forfeited", cr: off }]);
  for (const e of [["grossSale", "grossEarly"], ["grossSale", "grossLate"], ["netSale", "netEarly"], ["netSale", "netLate"]]) assert.equal(e.reduce((t, x) => t + net(p.entries[x].lines)[AR], 0), 0, at);
  for (let d = 0; d <= p.due; d++) assert.equal(D.gradeDay(p, d).ok, d === p.days, at);
}
for (let k = 0; k < N; k++) {
  const p = F.build(k), { b, s } = p, at = `financing round ${k} `;
  const fee = Math.round((b.base === "ar" ? b.ar : b.loan) * b.t) / 1000;
  checkEntry(b.entry, [{ acct: "Cash", dr: b.loan - fee }, { acct: "Financing Expense", dr: fee }, { acct: "Liability - Financing Arrangement", cr: b.loan }], F.ACCOUNTS, at);
  const cash = s.total * (100 - s.hold) / 100, rf = s.fair - s.total * s.feePct / 100;
  checkEntry(s.entry, [{ acct: "Cash", dr: cash }, { acct: "Receivable from Factor", dr: rf }, { acct: "Loss on Sale of Receivables", dr: s.total - cash - rf }, { acct: "Accounts Receivable", cr: s.total }], F.ACCOUNTS, at);
  assert(s.loss === s.fee + s.short && rf > 0 && s.fair < s.held && b.loan < b.ar, at);
  Object.entries({ bFee: fee, bCash: b.loan - fee, sCash: cash, sRf: rf, sLoss: s.total - cash - rf }).forEach(([x, v]) => { assert(F.gradeAmount(p, x, v).ok, at); const g = F.gradeAmount(p, x, v + 1); assert(!g.ok && g.msg, at); });
}
console.log(`Bank reconciliation: ${N} rounds solved from the documents, all match.`); console.log(seen);
console.log(`Cash discounts: ${N} rounds, ${N * 6} entries, all match.`, edge);
console.log(`Receivables financing: ${N} rounds, ${N * 2} entries, all match.`);
