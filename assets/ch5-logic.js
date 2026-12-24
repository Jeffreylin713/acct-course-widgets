/* Chapter 5 widgets: problem generators and answer checking. No page code here,
   so the same file runs in the browser (window.Ch5Logic) and in Node (tests/). */
(function (root) {
  "use strict";

  /* ---------- random numbers: the same round number always gives the same problem ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    return { int, step: (lo, hi, s) => int(Math.ceil(lo / s), Math.floor(hi / s)) * s, pick: list => list[int(0, list.length - 1)] };
  }

  /* ---------- time value of money ---------- */
  const TABLES = {
    PV1: "PV of $1",
    PVOA: "PV of ordinary annuity",
    PVAD: "PV of annuity due",
    FV1: "FV of $1"
  };
  function exactFactor(kind, n, pct) {
    const i = pct / 100, v = Math.pow(1 + i, -n);
    if (kind === "PV1") return v;
    if (kind === "FV1") return 1 / v;
    if (kind === "PVOA") return (1 - v) / i;
    if (kind === "PVAD") return (1 - v) / i * (1 + i);
    throw new Error("Unknown table " + kind);
  }
  // What a printed table shows: five decimals.
  const tableFactor = (kind, n, pct) => Number(exactFactor(kind, n, pct).toFixed(5));

  /* ---------- formatting and reading numbers ---------- */
  const money = n => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  function readNumber(text) {
    const s = String(text).normalize("NFKC").replace(/[$,\s]/g, "");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  /* An amount is right if it comes from the five-decimal table or from a calculator.
     `values` lists the result of each correct method. */
  function accept(values) {
    const lo = Math.min(...values), hi = Math.max(...values);
    const slack = 2 + hi * 1e-5;
    return { lo: lo - slack, hi: hi + slack, show: values[0] };
  }
  // For amounts with one exact answer, such as an interest payment or a face amount.
  const exactly = v => ({ lo: v - .5, hi: v + .5, show: v });
  const within = (v, a) => v >= a.lo && v <= a.hi;

  // traps: [[wrong value, explanation], ...]. okMsg may be a function of the student's number.
  // near: what to say to an answer that is less than 1% away.
  const NEAR = "Very close, but not exact. Check the row and column of each factor, keep all five decimals, and round to the nearest dollar.";
  function checkAmount(v, a, okMsg, traps, fallback, near) {
    if (isNaN(v)) return { ok: false, blank: true, msg: "Type a number, for example 12,500." };
    if (v < 0) return { ok: false, msg: "Enter a positive amount, without a minus sign." };
    if (within(v, a)) return { ok: true, msg: typeof okMsg === "function" ? okMsg(v) : okMsg };
    for (const [wrong, msg] of traps || []) if (Math.abs(v - wrong) <= 2 + Math.max(Math.abs(wrong), a.show) * 2e-5) return { ok: false, msg };
    if (a.show >= 1e4 && (within(v * 1e6, { lo: a.lo * .995, hi: a.hi * 1.005 }) || within(v * 1e3, { lo: a.lo * .995, hi: a.hi * 1.005 })))
      return { ok: false, msg: "The idea is right, but write the amount in full dollars, with all the zeros." };
    if (v < 40 && a.show >= 400) return { ok: false, msg: "That number is too small to be the dollar amount here. " + fallback };
    if (Math.abs(v - a.show) <= a.show * .01) return { ok: false, msg: near || NEAR };
    return { ok: false, msg: fallback };
  }

  function checkCount(v, want, okMsg, traps, fallback) {
    if (isNaN(v)) return { ok: false, blank: true, msg: "Type a number." };
    if (Math.abs(v - want) < 1e-9) return { ok: true, msg: okMsg };
    for (const [wrong, msg] of traps || []) if (Math.abs(v - wrong) < 1e-9) return { ok: false, msg };
    return { ok: false, msg: fallback };
  }

  // want: {kind, n, pct, why:{kind, n, pct}} where why holds the explanation for each kind of miss
  function checkFactor(got, want) {
    if (got.kind !== want.kind) return { ok: false, msg: want.why.kind };
    if (got.pct !== want.pct) return { ok: false, msg: want.why.pct };
    if (got.n !== want.n) return { ok: false, msg: typeof want.why.n === "function" ? want.why.n(got.n) : want.why.n };
    return { ok: true, msg: "Right factor: " + tableFactor(want.kind, want.n, want.pct).toFixed(5) + "." };
  }

  /* lines: [{account, dr, cr}] with NaN for an empty box.
     want: [{account, side, amount: accept(), traps, amountWhy, sideWhy}]. notes: {account: why it does not belong} */
  function checkEntry(lines, want, notes, mayLeaveEmpty) {
    lines = lines.map(l => ({ ...l, dr: l.dr === 0 ? NaN : l.dr, cr: l.cr === 0 ? NaN : l.cr })); // a typed 0 is an empty box
    // Some forms let students leave a line empty, so the form does not give away how many lines the entry needs.
    const empty = l => !l.account && isNaN(l.dr) && isNaN(l.cr);
    const spare = mayLeaveEmpty && !lines.every(empty);
    const missing = want.filter(w => !lines.some(l => l.account === w.account)).map(w => w.account);
    const out = lines.map(l => {
      if (spare && empty(l)) return { ok: true, blank: true, msg: "" };
      if (!l.account) return { ok: false, blank: true, msg: "Choose an account." };
      const w = want.find(x => x.account === l.account);
      if (!w) return { ok: false, msg: (notes && notes[l.account]) || l.account + " is not part of this entry." };
      if (lines.filter(x => x.account === l.account).length > 1) return { ok: false, msg: l.account + " appears twice. Use each account once." };
      const dr = !isNaN(l.dr), cr = !isNaN(l.cr);
      if (!dr && !cr) return { ok: false, blank: true, msg: "Enter an amount for " + l.account + "." };
      if (dr && cr) return { ok: false, msg: l.account + " needs a debit or a credit, not both." };
      if ((dr ? "dr" : "cr") !== w.side) return { ok: false, msg: "Wrong side. " + w.sideWhy };
      const r = checkAmount(dr ? l.dr : l.cr, w.amount, "", w.traps, "The amount for " + l.account + " is off. " + w.amountWhy, "Close, but the amount for " + l.account + " is off. " + w.amountWhy);
      return r;
    });
    const sum = k => lines.reduce((s, l) => s + (isNaN(l[k]) ? 0 : l[k]), 0);
    const gap = sum("dr") - sum("cr");
    const ok = out.every(o => o.ok) && !missing.length && Math.abs(gap) <= 1;
    return { ok, missing, lines: out, dr: sum("dr"), cr: sum("cr"), gap };
  }

  /* ---------- E5-4 type: several single payments, one present value ---------- */
  function uneven(seed) {
    const r = rng(seed);
    const [company, deal] = r.pick([
      ["Larkspur Studios", "sold the rights to a training series"],
      ["Cedar Bluff Farms", "sold a parcel of land"],
      ["Northgate Robotics", "licensed a patent"],
      ["Pinnacle Trail Outfitters", "sold one of its store locations"],
      ["Bluestem Analytics", "sold a software product line"]
    ]);
    const base = r.int(2026, 2031), rate = r.int(4, 12), count = r.int(3, 5);
    let ns;
    do {
      ns = []; let n = r.int(1, 2);
      for (let k = 0; k < count; k++) { ns.push(n); n += r.int(1, 3); }
    } while (ns[count - 1] > 10 || ns[count - 1] === ns[0] + count - 1); // at least one skipped year
    const payments = ns.map(n => {
      const amount = r.step(2000, 20000, 500);
      return { n, year: base + n, amount, factor: tableFactor("PV1", n, rate),
        pv: accept([amount * tableFactor("PV1", n, rate), amount * exactFactor("PV1", n, rate)]) };
    });
    const sum = f => payments.reduce((s, p) => s + f(p), 0);
    const total = accept([sum(p => Math.round(p.pv.show)), sum(p => p.pv.show), sum(p => p.amount * exactFactor("PV1", p.n, rate))]);
    return { seed, company, deal, base, rate, payments, total, nominal: sum(p => p.amount) };
  }

  /* ---------- E5-11 type: annuity whose first payment is several years away ---------- */
  function deferred(seed) {
    const r = rng(seed);
    const [buyer, seller] = r.pick([
      ["Willow Creek Hardware", "Tamarack Supply"], ["Sandhill Medical", "Orion Instruments"],
      ["Copperline Foods", "Baxley Trading"], ["Juniper & Rowe", "Halstead Mills"], ["Riverbend Print Co.", "Keystone Graphics"]
    ]);
    const item = r.pick([{ text: "merchandise", account: "Inventory" }, { text: "equipment", account: "Equipment" }]);
    const day = r.pick(["March 31", "June 30", "September 30", "December 31"]);
    const year = r.int(2026, 2031), wait = r.int(2, 5), count = r.int(4, 10), rate = r.int(5, 12);
    const payment = r.step(2000, 40000, 1000);
    const route = kind => {
      const back = kind === "PVOA" ? wait - 1 : wait;
      const fa = tableFactor(kind, count, rate), fd = tableFactor("PV1", back, rate);
      const exactAt = payment * exactFactor(kind, count, rate);
      return { kind, back, landYear: year + back, fa, fd,
        at: accept([payment * fa, exactAt]),
        today: accept([Math.round(payment * fa) * fd, payment * fa * fd, exactAt * exactFactor("PV1", back, rate)]) };
    };
    const oa = route("PVOA"), ad = route("PVAD");
    const note = accept([oa.today.show, ad.today.show, payment * exactFactor("PVOA", count, rate) * exactFactor("PV1", oa.back, rate)]);
    // How the company records the note. The problem text says which, and the entry is graded to match.
    const method = r.int(1, 3) === 1 ? "face" : "net";
    const discount = { lo: payment * count - note.hi, hi: payment * count - note.lo, show: payment * count - note.show };
    return { method, discount, seed, buyer, seller, item, day, year, wait, count, rate, payment, first: year + wait, last: year + wait + count - 1,
      oa, ad, note, cash: payment * count };
  }

  /* ---------- E5-16 type: bond price and the entry to record the sale ---------- */
  function bond(seed) {
    const r = rng(seed);
    const issuer = r.pick(["Redwood Harbor Corporation", "Tallgrass Energy Services", "Monarch Rail Systems", "Silver Lake Foods", "Granite Peak Telecom"]);
    const market = r.int(5, 12), gap = r.pick([-2, -1, 1, 2]);
    const stated = market + gap, years = r.pick([5, 8, 10, 12, 15, 20]);
    const face = r.pick([r.step(1, 9, 1), r.step(10, 95, 5), r.step(100, 500, 20)]) * 1e6;
    const [m0, d0, m1, d1, nextYear] = r.pick([
      ["September", 30, "March", 31, 1], ["June", 30, "December", 31, 0], ["March", 31, "September", 30, 0], ["December", 31, "June", 30, 1]
    ]);
    const year = r.int(2026, 2031), n = years * 2, pct = market / 2;
    const interest = face * stated / 200;
    const fi = tableFactor("PVOA", n, pct), fp = tableFactor("PV1", n, pct);
    const xi = interest * exactFactor("PVOA", n, pct), xp = face * exactFactor("PV1", n, pct);
    const price = accept([Math.round(interest * fi) + Math.round(face * fp), interest * fi + face * fp, xi + xp, interest * fi + xp, xi + face * fp]);
    const diff = Math.abs(face - price.show);
    const kind = stated < market ? "discount" : "premium";
    // The gap moves with the price, so it gets the price's tolerance.
    const adj = { show: diff, lo: kind === "discount" ? face - price.hi : price.lo - face, hi: kind === "discount" ? face - price.lo : price.hi - face };
    // First interest payment, effective interest method: carrying amount x market rate, less the cash paid.
    const sign = kind === "discount" ? 1 : -1;
    const firstInterest = (paid = price.show) => {
      const expense = accept([paid * pct / 100, price.show * pct / 100, (xi + xp) * pct / 100]);
      const gap = v => sign * (v - interest);
      const amort = { show: gap(Math.round(expense.show)), lo: Math.min(gap(expense.lo), gap(expense.hi)), hi: Math.max(gap(expense.lo), gap(expense.hi)) };
      const next = p => p + sign * gap(p * pct / 100);
      return { expense, amort, carrying: accept([paid + sign * amort.show, next(price.show), next(xi + xp)]) };
    };
    return { sign, firstInterest, seed, issuer, face, stated, market, years, n, pct, interest, fi, fp, year, kind,
      issueDay: `${m0} ${d0}`, otherDay: `${m1} ${d1}`, firstYear: year + nextYear, matureYear: year + years,
      pvInterest: accept([interest * fi, xi]), pvFace: accept([face * fp, xp]), price, adj };
  }

  const api = { exactly, rng, TABLES, exactFactor, tableFactor, money, readNumber, accept, within, checkAmount, checkCount, checkFactor, checkEntry, uneven, deferred, bond };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ch5Logic = api;
})(this);
