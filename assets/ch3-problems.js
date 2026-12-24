/* Chapter 3 problem generators. No page code here, so every answer can be tested on its own.
   Each function returns one round: the numbers shown to the student and the answers. */
(function (root) {
  "use strict";
  const int = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const step = (a, b, s) => int(Math.ceil(a / s), Math.floor(b / s)) * s;
  const pick = a => a[int(0, a.length - 1)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sum = a => a.reduce((t, x) => t + x, 0);
  const money = n => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US");
  const COMPANIES = ["Alder Creek Supply", "Pinnacle Outfitters", "Riverbend Hardware", "Harbor Lane Trading", "Copperfield Goods", "Juniper Home Stores", "Ozark Trail Supply", "Whitfield Market", "Larkspur Electronics", "Granite Peak Sports"];
  const YEAR = () => int(2026, 2029);

  /* ---------- E3-1: find the missing balances ---------- */
  function missing() {
    for (;;) {
      const ratio = pick([1.2, 1.25, 1.4, 1.5, 1.6, 1.75, 1.8, 2, 2.25, 2.5]);
      const unit = Number.isInteger(ratio * 10) ? 5000 : 4000;
      const noteCurrent = Math.random() < 0.3;
      const note = step(20000, 60000, 5000);
      const interest = 1000 * int(1, Math.max(1, Math.floor(note * 0.06 / 1000)));
      const tcl = step(50000, 130000, unit);
      const tca = Math.round(tcl * ratio);
      const payables = tcl - interest - (noteCurrent ? note : 0);
      if (payables < 20000) continue;
      const sal = step(5000, payables * 0.35, 1000), ap = payables - sal;
      const sti = step(3000, tca * 0.2, 1000), rest = tca - sti;
      const cash = step(rest * 0.08, rest * 0.25, 1000), ar = step(rest * 0.2, rest * 0.4, 1000), inv = rest - cash - ar;
      const ppe = step(80000, 220000, 5000), ta = tca + ppe;
      const tl = tcl + (noteCurrent ? 0 : note), equity = ta - tl;
      if (equity < 60000) continue;
      const pic = step(equity * 0.5, equity * 0.85, 5000), re = equity - pic;
      if (re < 5000 || pic <= 0 || inv < 5000) continue;
      return { company: pick(COMPANIES), year: YEAR(), ratio, noteCurrent,
        noteTerm: noteCurrent ? `${int(5, 11)} months` : `${pick(["two", "three", "four", "five"])} years`,
        interestTerm: pick(["two", "three", "four"]) + " months",
        cash, ar, inv, ppe, ap, sal, pic, note, interest, tcl, tca, sti, ta, tl, re };
    }
  }

  /* ---------- E3-2: classify accounts ---------- */
  const CATS = {
    ca: "Current assets", inv: "Investments", ppe: "Property, plant, and equipment", intan: "Intangible assets", oth: "Other assets",
    cl: "Current liabilities", ltl: "Long-term liabilities", pic: "Paid-in capital", re: "Retained earnings" };
  // [name, category, contra, reason, size range in $ thousands]
  const A = (name, cat, why, lo, hi, x) => Object.assign({ name, cat, why, lo, hi, contra: false }, x || {});
  const POOL = {
    ca: [
      A("Cash", "ca", "Cash is available for use now.", 20, 90),
      A("Inventory", "ca", "Inventory should be sold within the year.", 40, 160),
      A("Supplies", "ca", "Supplies will be used up within the year.", 3, 15),
      A("Prepaid rent (for the next {m} months)", "ca", "The benefit is used up within a year, so it is current.", 6, 30),
      A("Short-term investment in stock (to be sold within {q} months)", "ca", "Management plans to turn it into cash within a year.", 10, 60),
      A("Interest receivable (due in {q} months)", "ca", "It will be collected within a year.", 2, 9)],
    inv: [
      A("Land (held for investment)", "inv", "This land is not used in operations. It is held for a gain.", 50, 200),
      A("Investment in Brightwater Corp. stock (long-term)", "inv", "Management plans to hold it for more than a year.", 40, 160),
      A("Cash set aside to repay bonds due in {y} years", "inv", "This cash can't be used for operations, and the bonds aren't due for years. Purpose matters more than the word \"cash.\"", 30, 90)],
    ppe: [
      A("Land (used in operations)", "ppe", "It is tangible, long-lived, and used in operations.", 60, 200),
      A("Building (used in operations)", "ppe", "It is tangible, long-lived, and used in operations.", 180, 400, { key: "dep" }),
      A("Equipment", "ppe", "It is tangible, long-lived, and used in operations.", 100, 260, { key: "dep" })],
    intan: [
      A("Patent", "intan", "It is an exclusive right with no physical substance.", 20, 90),
      A("Trademark", "intan", "It is an exclusive right with no physical substance.", 20, 90),
      A("Franchise", "intan", "It is a contractual right with no physical substance.", 20, 90),
      A("Goodwill", "intan", "It has no physical substance. It comes from buying another company.", 30, 120)],
    oth: [
      A("Prepaid rent (for the period starting 13 months from now)", "oth", "The benefit starts more than a year out, so it isn't current, and it doesn't fit the other long-term groups.", 8, 30)],
    cl: [
      A("Accounts payable", "cl", "Suppliers are paid within the year.", 30, 90),
      A("Notes payable (due in {m} months)", "cl", "It is due within a year.", 20, 80),
      A("Deferred revenue (for the next 12 months)", "cl", "The company owes goods or services within a year.", 10, 50),
      A("Accrued liabilities (due in {q} months)", "cl", "It is due within a year.", 8, 30),
      A("Income taxes payable", "cl", "Taxes owed are paid within the year.", 8, 40),
      A("Salaries payable", "cl", "Employees are paid within weeks.", 5, 25),
      A("Current maturities of long-term debt", "cl", "This is the slice of long-term debt due within a year.", 15, 50)],
    ltl: [
      A("Notes payable (due in {y} years)", "ltl", "It is due more than a year from now.", 60, 180),
      A("Deferred revenue (services owed more than a year from now)", "ltl", "The company won't deliver the services within a year.", 10, 50)],
    pic: [
      A("Common stock", "pic", "It is what shareholders paid in for their shares.", 80, 200),
      A("Additional paid-in capital", "pic", "It is what shareholders paid in above par value.", 40, 120),
      A("Preferred stock", "pic", "It is what shareholders paid in for preferred shares.", 40, 120)]
  };
  const REs = ["Retained earnings", "Accumulated amount of net income less dividends"];
  function classify() {
    for (;;) {
      const take = (k, n) => shuffle(POOL[k]).slice(0, n);
      let items = [].concat(take("ca", 2), take("inv", 1), take("ppe", 1), take("intan", 1), take("cl", 3), take("ltl", 1), take("pic", 1));
      const contra = int(1, 2), kinds = shuffle(["allow", "dep", "disc"]).slice(0, contra);
      if (kinds.includes("allow")) items.push(
        A("Accounts receivable", "ca", "Customers pay within the year.", 60, 160),
        A("Allowance for uncollectible accounts", "ca", "It reduces accounts receivable, which is a current asset.", 2, 9, { contra: true }));
      if (kinds.includes("dep")) {
        if (!items.some(i => i.key === "dep")) items.push(pick(POOL.ppe.filter(i => i.key === "dep")));
        items.push(A("Accumulated depreciation", "ppe", "It reduces the depreciable assets in property, plant, and equipment.", 20, 70, { contra: true }));
      }
      if (kinds.includes("disc")) items.push(
        A("Bonds payable (due in {y} years)", "ltl", "They are due more than a year from now.", 100, 220),
        A("Discount on bonds payable (bonds due in {y} years)", "ltl", "It reduces bonds payable, which is a long-term liability here.", 3, 12, { contra: true }));
      if (Math.random() < 0.5) items.push(POOL.oth[0]);
      const y = int(3, 9), m = int(5, 11), q = int(2, 4);
      items = items.map(i => Object.assign({}, i, { name: i.name.replace("{y}", y).replace("{m}", m).replace("{q}", q), amt: int(i.lo, i.hi) * 1000 }));
      if (new Set(items.map(i => i.name)).size !== items.length) continue;
      const isA = i => ["ca", "inv", "ppe", "intan", "oth"].includes(i.cat), signed = i => i.contra ? -i.amt : i.amt;
      const assets = sum(items.filter(isA).map(signed)), claims = sum(items.filter(i => !isA(i)).map(signed)), re = assets - claims;
      if (re < 20000 || re > assets * 0.5) continue;
      items.push(A(pick(REs), "re", "Net income kept in the business, after dividends, is retained earnings.", 0, 0, { amt: re }));
      return { company: pick(COMPANIES), year: YEAR(), items: shuffle(items), assets };
    }
  }

  /* ---------- E3-9: roll a balance sheet forward ---------- */
  const NOTE_DATES = [["March 31", 9], ["April 30", 8], ["June 30", 6], ["August 31", 4], ["September 30", 3], ["October 31", 2]];
  function rollforward() {
    for (;;) {
      const y1 = YEAR(), y2 = y1 + 1;
      const rate = pick([5, 6, 8, 9, 10]);
      const principal = rate % 3 === 0 ? step(80000, 240000, 20000) : pick([60000, 120000, 180000, 240000]);
      const [date, months] = pick(NOTE_DATES), term = pick([2, 2, 3, 4]);
      const annual = principal * rate / 100, ip = annual * months / 12;
      if (!Number.isInteger(ip) || !Number.isInteger(annual)) continue;
      const cash0 = step(60000, 160000, 5000), ar0 = step(100000, 300000, 10000), inv0 = step(100000, 250000, 10000);
      const cost = step(200000, 400000, 20000), dep = step(cost * 0.05, cost * 0.1, 1000), ad0 = step(cost * 0.2, cost * 0.5, 5000);
      const ap0 = step(80000, 200000, 10000), cs = step(80000, 200000, 10000);
      const re0 = cash0 + ar0 + inv0 + cost - ad0 - ap0 - principal - ip - cs;
      const sales = step(600000, 1000000, 10000), collect = sales + step(-60000, 60000, 10000);
      const cogs = step(sales * 0.55, sales * 0.68, 10000), purch = cogs + step(-40000, 60000, 10000);
      const pay = purch + step(-40000, 40000, 10000), opex = step(sales * 0.12, sales * 0.22, 5000);
      const end = { cash: cash0 + collect - pay - opex - annual, ar: ar0 + sales - collect, inv: inv0 + purch - cogs, cost, ad: ad0 + dep,
        ap: ap0 + purch - pay, ip, note: principal, cs, re: re0 + sales - cogs - opex - dep - annual };
      if (re0 < 30000 || end.cash < 15000 || end.ar < 40000 || end.inv < 40000 || end.ap < 30000 || end.re < re0) continue;
      const noteCurrent = term === 2; // due during the year after y2
      const E = (text, lines, why, nudge) => ({ text, lines, why, nudge: nudge || why, calc: !!nudge });
      const D = (acct, amt) => ({ side: "Dr", acct, amt }), C = (acct, amt) => ({ side: "Cr", acct, amt });
      const events = [
        E("Sales to customers on account", [D("ar", sales), C("sales", sales)], "Customers owe more, and revenue is earned."),
        E("Cash collected from customers", [D("cash", collect), C("ar", collect)], "Cash goes up and customers owe less. Revenue was already recorded at the sale."),
        E("Purchase of merchandise on account", [D("inv", purch), C("ap", purch)], "Inventory goes up and the company owes suppliers more."),
        E("Cash payment to suppliers", [D("ap", pay), C("cash", pay)], "The company owes suppliers less and cash goes down."),
        E("Cost of merchandise sold", [D("cogs", cogs), C("inv", cogs)], "Goods left inventory and became an expense."),
        E("Cash paid for operating expenses", [D("opex", opex), C("cash", opex)], "Expense goes up and cash goes down."),
        E(`Cash paid for interest on the note, ${date}, ${y2}`, [D("ip", ip), D("intexp", annual - ip), C("cash", annual)],
          `The ${money(annual)} payment covers 12 months. ${months} of them (${money(ip)}) were already accrued at the end of ${y1}. The other ${12 - months} (${money(annual - ip)}) are ${y2} expense.`,
          `Part of this payment settles interest the company already owed at the end of ${y1}. The rest is ${y2} expense.`),
        E(`Adjusting entry: interest accrued from ${date} to December 31, ${y2}`, [D("intexp", ip), C("ip", ip)],
          `${money(principal)} × ${rate}% × ${months}/12 = ${money(ip)}.`,
          "Interest has built up since the last payment, and the company still owes it."),
        E(`Adjusting entry: depreciation for ${y2}`, [D("depexp", dep), C("ad", dep)], "Depreciation raises accumulated depreciation. The cost of the asset stays the same.")];
      return { company: pick(COMPANIES), y1, y2, rate, principal, date, months, term, due: `${date}, ${y1 + term}`, annual, noteCurrent, cost, dep,
        open: { cash: cash0, ar: ar0, inv: inv0, cost, ad: ad0, ap: ap0, ip, note: principal, cs, re: re0 }, events, end,
        ni: sales - cogs - opex - dep - annual };
    }
  }

  /* ---------- E3-17: compute and read ratios ---------- */
  function ratios() {
    for (;;) {
      const cl = step(3000, 9000, 1) , apShare = int(50, 70) / 100, ap = Math.round(cl * apShare), ocl = cl - ap;
      const cash = Math.round(cl * int(10, 45) / 100), sti = Math.random() < 0.5 ? Math.round(cl * int(5, 20) / 100) : 0;
      const ar = Math.round(cl * int(12, 40) / 100), inv = Math.round(cl * int(30, 85) / 100), oca = Math.round(cl * int(4, 9) / 100);
      const tca = cash + sti + ar + inv + oca, lta = Math.round(tca * int(80, 200) / 100), ta = tca + lta;
      const eq = Math.round(ta * int(20, 60) / 100), ltl = ta - cl - eq;
      if (ltl < 300) continue;
      const rev = Math.round(ta * int(140, 300) / 100), op = Math.round(rev * int(30, 90) / 1000);
      const intr = Math.round(ltl * int(30, 80) / 1000), othInc = int(5, 60), oth = othInc - intr;
      const pre = op + oth, tax = Math.round(pre * int(20, 25) / 100), ni = pre - tax;
      if (intr < 10 || pre <= 0 || oth === 0) continue;
      const val = { cr: tca / cl, at: (cash + sti + ar) / cl, de: (cl + ltl) / eq, tie: (pre + intr) / intr };
      const ind = {}; let ok = true;
      for (const k in val) {
        const up = Math.random() < 0.5, f = up ? int(118, 160) / 100 : int(60, 84) / 100;
        ind[k] = Math.round(val[k] * f * 100) / 100;
        if (Math.abs(ind[k] / val[k] - 1) < 0.12) ok = false;
      }
      if (!ok || ind.at > ind.cr * 0.85 || val.cr < 0.6 || val.tie < 1.5 || val.tie > 40) continue;
      const stronger = { cr: val.cr > ind.cr, at: val.at > ind.at, de: val.de < ind.de, tie: val.tie > ind.tie };
      // Every line is written in basic pieces, so any correct mix of lines is accepted.
      const L = (id, label, amt, v) => ({ id, label, amt, v });
      const lines = {};
      [L("cash", "Cash and cash equivalents", cash, { cash: 1 }), L("sti", "Short-term investments", sti, { sti: 1 }), L("ar", "Accounts receivable (net)", ar, { ar: 1 }),
       L("inv", "Inventory", inv, { inv: 1 }), L("oca", "Prepaid expenses and other current assets", oca, { oca: 1 }),
       L("tca", "Total current assets", tca, { cash: 1, sti: 1, ar: 1, inv: 1, oca: 1 }), L("lta", "Long-term assets", lta, { lta: 1 }),
       L("ta", "Total assets", ta, { cash: 1, sti: 1, ar: 1, inv: 1, oca: 1, lta: 1 }),
       L("ap", "Accounts payable", ap, { ap: 1 }), L("ocl", "Other current liabilities", ocl, { ocl: 1 }), L("tcl", "Total current liabilities", cl, { ap: 1, ocl: 1 }),
       L("ltl", "Long-term liabilities", ltl, { ltl: 1 }), L("eq", "Shareholders' equity", eq, { eq: 1 }), L("tle", "Total liabilities and equity", ta, { ap: 1, ocl: 1, ltl: 1, eq: 1 }),
       L("rev", "Revenues", rev, { rev: 1 }), L("costs", "Costs and expenses", rev - op, { costs: 1 }), L("op", "Operating income", op, { ni: 1, tax: 1, oth: -1 }),
       L("oth", "Other income (expense), net*", oth, { oth: 1 }), L("pre", "Income before income taxes", pre, { ni: 1, tax: 1 }),
       L("tax", "Income tax expense", tax, { tax: 1 }), L("ni", "Net income", ni, { ni: 1 }), L("int", "*Interest expense included above", intr, { int: 1 })
      ].forEach(l => { if (l.id !== "sti" || sti) lines[l.id] = l; });
      const pieces = o => { const r = Object.assign({}, o); if (!sti) delete r.sti; return r; };
      if (!sti) { delete lines.tca.v.sti; delete lines.ta.v.sti; }
      const target = {
        cr: { num: pieces({ cash: 1, sti: 1, ar: 1, inv: 1, oca: 1 }), den: { ap: 1, ocl: 1 } },
        at: { num: pieces({ cash: 1, sti: 1, ar: 1 }), den: { ap: 1, ocl: 1 } },
        de: { num: { ap: 1, ocl: 1, ltl: 1 }, den: { eq: 1 } },
        tie: { num: { ni: 1, tax: 1, int: 1 }, den: { int: 1 } } };
      return { company: pick(COMPANIES), year: YEAR(), lines, val, ind, stronger, target };
    }
  }
  function samePieces(ids, lines, target) {
    const v = {};
    ids.forEach(id => { for (const k in lines[id].v) v[k] = (v[k] || 0) + lines[id].v[k]; });
    return [...new Set([...Object.keys(v), ...Object.keys(target)])].every(k => (v[k] || 0) === (target[k] || 0));
  }

  /* ---------- E3-20: how actions move ratios ---------- */
  // d: change per $1 in q = quick assets, i = inventory and prepaids, cl, ltl, eq (long-term assets follow from A = L + E)
  // say: what happens in plain words. ans is the expected answer, used by the tests only; pages compute it from the numbers.
  // above: the expected answer for a ratio that starts above 1.0, where that differs. Only equal changes to top and bottom depend on it.
  const ACTIONS = [
    ["Issue long-term bonds for cash", { q: 1, ltl: 1 }, "Cash goes up and long-term debt goes up.", "III"],
    ["Issue short-term notes for cash", { q: 1, cl: 1 }, "Cash goes up and current liabilities go up.", "III", "DDI"],
    ["Pay accounts payable", { q: -1, cl: -1 }, "Cash goes down and current liabilities go down.", "DDD", "IID"],
    ["Purchase inventory on account", { i: 1, cl: 1 }, "Inventory goes up and current liabilities go up. Inventory is not a quick asset.", "IDI", "DDI"],
    ["Purchase inventory for cash", { q: -1, i: 1 }, "Cash turns into inventory. Total current assets stay the same, but inventory is not a quick asset.", "NDN"],
    ["Purchase equipment with a 4-year note", { ltl: 1 }, "Long-term assets and long-term debt go up. Nothing current changes.", "NNI"],
    ["Repay long-term notes payable with cash", { q: -1, ltl: -1 }, "Cash goes down and long-term debt goes down.", "DDD"],
    ["Issue common stock for cash", { q: 1, eq: 1 }, "Cash goes up and equity goes up.", "IID"],
    ["Pay cash for advertising expense", { q: -1, eq: -1 }, "Cash goes down, and the expense lowers equity.", "DDI"],
    ["Purchase a short-term investment for cash", {}, "One quick asset turns into another quick asset. No total changes.", "NNN"],
    ["Reclassify long-term notes payable as current", { cl: 1, ltl: -1 }, "Debt moves from long-term to current. Total debt stays the same.", "DDN"],
    ["Collect cash from accounts receivable", {}, "One quick asset turns into another quick asset. No total changes.", "NNN"],
    ["Declare a cash dividend (to be paid next month)", { cl: 1, eq: -1 }, "Dividends payable goes up and equity goes down. No cash moves yet.", "DDI"],
    ["Purchase equipment for cash", { q: -1 }, "Cash turns into a long-term asset.", "DDN"],
    ["Sell equipment for cash at book value", { q: 1 }, "A long-term asset turns into cash, with no gain or loss.", "IIN"],
    ["Accrue salaries owed at year-end", { cl: 1, eq: -1 }, "Salaries payable goes up, and the expense lowers equity.", "DDI"],
    ["Buy back the company's own stock for cash", { q: -1, eq: -1 }, "Cash goes down and equity goes down.", "DDI"],
    ["Convert long-term bonds into common stock", { ltl: -1, eq: 1 }, "Long-term debt turns into equity. Nothing current changes.", "NND"]
  ].map(([name, d, say, ans, above]) => ({ name, d, say, ans, above: above || ans }));
  // Why a ratio does not move, in terms of the accounts involved.
  function still(a, r) {
    if (r === "de") return a.d.cl && a.d.ltl ? "Debt only moves from long-term to current, so total liabilities stay the same." : "One asset turns into another. Liabilities and equity stay the same.";
    if (a.d.ltl) return "Nothing current changes, so the top and the bottom stay the same.";
    return `${/inventory/.test(a.name) ? "Cash falls and inventory rises" : /insurance/.test(a.name) ? "Cash falls and prepaid insurance rises" : /receivable/.test(a.name) ? "Receivables fall and cash rises" : "Cash falls and short-term investments rise"} by the same amount, so ${r === "at" ? "quick" : "current"} assets stay the same.`;
  }
  const EXAMPLE = { name: "Pay six months of insurance in advance", d: { q: -1, i: 1 }, say: "Cash turns into prepaid insurance. Total current assets stay the same, but a prepaid is not a quick asset.", ans: "NDN" };
  const RATIOS = ["cr", "at", "de"];
  const fracs = b => ({ cr: [b.q + b.i, b.cl], at: [b.q, b.cl], de: [b.cl + b.ltl, b.eq] });
  function apply(b, a) {
    const n = { q: b.q, i: b.i, cl: b.cl, ltl: b.ltl, eq: b.eq };
    for (const k in a.d) n[k] += a.d[k] * a.amt;
    return n;
  }
  // Compares fractions by cross-multiplying whole numbers, so there is no rounding in the answer.
  function direction(before, after) { const x = after[0] * before[1] - before[0] * after[1]; return x > 0 ? "I" : x < 0 ? "D" : "N"; }
  function solve(b, a) {
    const f0 = fracs(b), f1 = fracs(apply(b, a)), out = {};
    RATIOS.forEach(r => out[r] = { before: f0[r], after: f1[r], dir: direction(f0[r], f1[r]) });
    return out;
  }
  function visible(s) { return RATIOS.every(r => s[r].dir === "N" || Math.abs(s[r].after[0] / s[r].after[1] - s[r].before[0] / s[r].before[1]) >= 0.02); }
  // Where the current and acid-test ratios start: [cash, receivables, inventory] as ranges of current liabilities.
  const STARTS = {
    below: [[0.3, 0.45], [0.12, 0.25], [0.12, 0.25]], // both below 1.0
    split: [[0.3, 0.45], [0.2, 0.4], [0.55, 0.95]],   // current ratio above, acid-test below
    above: [[0.65, 0.95], [0.4, 0.7], [0.3, 0.6]] };  // both above 1.0
  let lastStart = "";
  // before: how the last round started, if the page knows it.
  function effects(count, before) {
    count = count || 8;
    if (before) lastStart = before;
    // A new round never starts the same way as the last one, so the same action can have a different answer.
    const start = lastStart = pick(Object.keys(STARTS).filter(x => x !== lastStart)), S = STARTS[start], deAbove = Math.random() < 0.5;
    for (;;) {
      const cl = step(600, 1000, 10), [cash, ar, inv] = S.map(r => step(cl * r[0], cl * r[1], 10));
      const ltl = step(300, 700, 10), eq = deAbove ? step((cl + ltl) * 0.5, (cl + ltl) * 0.85, 10) : step((cl + ltl) * 1.1, (cl + ltl) * 1.6, 10);
      const b = { cash, ar, q: cash + ar, i: inv, cl, ltl, eq, lta: cl + ltl + eq - cash - ar - inv };
      const f = fracs(b);
      const v = r => f[r][0] / f[r][1], low = r => v(r) <= 0.9, high = r => v(r) >= 1.15;
      if (!(start === "above" ? high("cr") && high("at") : start === "split" ? high("cr") && low("at") : v("cr") <= 0.95) || b.lta < 400) continue;
      const size = a => Object.assign({}, a, { amt: step(cl * 0.12, cl * 0.25, 10) });
      const chosen = shuffle(ACTIONS).slice(0, count).map(size), example = size(EXAMPLE);
      const all = chosen.concat(example);
      if (!chosen.some(a => a.name.startsWith("Pay accounts") || a.name.startsWith("Issue short"))) continue; // one where the starting level decides
      if (all.some(a => a.amt > b.cash || a.amt > b.ltl || a.name.startsWith("Collect") && a.amt > b.ar)) continue;
      const solved = chosen.map(a => Object.assign(a, { s: solve(b, a) }));
      example.s = solve(b, example);
      if (!all.every(a => visible(a.s))) continue;
      if (!RATIOS.every(r => ["I", "D", "N"].every(x => solved.some(a => a.s[r].dir === x)))) continue;
      return { company: pick(COMPANIES), start, b, actions: solved, example };
    }
  }

  const api = { missing, classify, CATS, rollforward, ratios, samePieces, effects, still, ACTIONS, EXAMPLE, fracs, solve, money, POOL };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Ch3Problems = api;
})(typeof window !== "undefined" ? window : globalThis);
