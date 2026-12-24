/* Problem generator for the bank reconciliation widget.
   solve(facts) turns the month's facts into every document and answer; build(round) picks random facts.
   Everything follows from what really happened, so both sides always reconcile. */
(function (root) {
  const X = typeof module !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const an = n => /^(8|1[18](,|$))/.test(Math.round(n).toLocaleString("en-US")) ? "an" : "a"; // an $830 check, a $280 check
  const $ = X.money;
  const M = "January February March April May June July August September October November December".split(" ");
  const SHORT = "Jan. Feb. March April May June July Aug. Sept. Oct. Nov. Dec.".split(" ");
  const NAMES = [["Pine Street Painting", "Pine Street Plumbing"], ["Bluebird Bakery", "Bluebird Books"], ["Harbor View Cycles", "Harbor View Cafe"], ["Oak Hollow Pottery", "Oak Hollow Pets"],
    ["Silver Creek Tile", "Silver Creek Tees"], ["Maple Row Florist", "Maple Row Framing"], ["Red Barn Guitars", "Red Barn Garden"], ["Stone Bridge Signs", "Stone Bridge Shoes"]];
  const PAYS = [["advertising", "Advertising Expense"], ["utilities", "Utilities Expense"], ["repairs", "Repairs Expense"], ["office supplies", "Supplies Expense"], ["an invoice already in accounts payable", "Accounts Payable"]];
  const sum = a => a.reduce((s, x) => s + x, 0);

  /* f: month (1-11), year, company, other, bank0, dit0, checks0 [{no, amt, cleared}],
        depCleared, dit1, chkCleared, chkOut (correct amounts), slip {no, right, wrong, what, acct},
        bankErr {type: "deposit" | "check", amt}, fee, nsf, coll null | {type: "note" | "interest", amt} */
  function solve(f) {
    const cur = M[f.month], prev = M[f.month - 1], last = m => new Date(Date.UTC(f.year, m + 1, 0)).getUTCDate(), dCur = `${SHORT[f.month]} ${last(f.month)}`, dPrev = `${SHORT[f.month - 1]} ${last(f.month - 1)}`, first = `${SHORT[f.month]} 1`;
    const dep = f.bankErr.type === "deposit", E = f.bankErr.amt, coll = f.coll ? f.coll.amt : 0;
    const out0 = sum(f.checks0.map(c => c.amt)), still = sum(f.checks0.filter(c => !c.cleared).map(c => c.amt));
    const book0 = f.bank0 + f.dit0 - out0, slip = f.slip.right - f.slip.wrong;      // slip > 0: books recorded too little
    const bookRec = f.depCleared + f.dit1, bookDisb = f.chkCleared + f.chkOut - slip;
    const bankRec = f.dit0 + f.depCleared + (dep ? E : 0), bankChk = out0 - still + f.chkCleared + (dep ? 0 : E);
    const book1 = book0 + bookRec - bookDisb, bank1 = f.bank0 + bankRec - bankChk - f.fee - f.nsf + coll;
    const a = {
      depCleared: bankRec - f.dit0 - (dep ? E : 0), dit: 0, disb: bookDisb + slip, chkCleared: bankChk - (out0 - still) - (dep ? 0 : E), newOut: 0, still, out: 0
    };
    a.dit = bookRec - a.depCleared; a.newOut = a.disb - a.chkCleared; a.out = a.newOut + still;
    a.bank = bank1 + a.dit - a.out + (dep ? -E : E);
    a.book = book1 - slip - f.fee - f.nsf + coll;

    const collName = f.coll && (f.coll.type === "note" ? "Customer's note collected" : "Interest earned");
    const docs = {
      rec: [["bank0", `Balance per bank, ${dPrev}`, f.bank0], ["dit0", "Add: deposits in transit", f.dit0], ...f.checks0.map((c, i) => ["c" + i, `Less: check #${c.no}`, -c.amt]), ["adj0", `Adjusted balance, ${dPrev}`, book0, 1]],
      led: [["book0", `Balance, ${first}`, book0], ["bookRec", "Receipts", bookRec], ["bookDisb", "Disbursements (all by check)", -bookDisb], ["book1", `Balance, ${dCur}`, book1, 1]],
      stm: [["bank0b", `Balance, ${first}`, f.bank0], ["bankRec", "Deposits received", bankRec], ["bankChk", "Checks processed", -bankChk], ["fee", "Service charges", -f.fee], ["nsf", "NSF checks", -f.nsf],
        ...(f.coll ? [["coll", collName, coll]] : []), ["bank1", `Balance, ${dCur}`, bank1, 1]],
      notes: [
        [`Every check outstanding at the end of ${prev} cleared in ${cur}, except ${f.checks0.filter(c => !c.cleared).map(c => "#" + c.no).join(" and ")}. Some checks written in ${cur} haven't cleared either.`],
        [`Check #${f.slip.no} paid for ${f.slip.what}. It was written for `, { id: "right", amt: f.slip.right }, ` and the bank paid that amount, but your books show `, { id: "wrong", amt: f.slip.wrong }, "."],
        dep ? [`The bank put ${an(E)} `, { id: "bankErr", amt: E }, ` deposit into your account by mistake. It belongs to ${f.other}. It's included in the bank's deposits received.`]
          : [`The bank charged your account for ${an(E)} `, { id: "bankErr", amt: E }, ` check written by ${f.other}. It's included in the bank's checks processed.`],
        ["The NSF checks have not been redeposited. You will collect from the customers."],
        ...(f.coll ? [[f.coll.type === "note" ? "The bank collected a customer's note for you. You haven't recorded it yet." : "You haven't recorded the interest the bank paid you."]] : [])
      ]
    };

    // What to take out of the bank's totals in steps 1 and 2
    const cleared = f.checks0.map((c, i) => c.cleared ? "c" + i : null).filter(Boolean);
    const find = { 1: dep ? ["dit0", "bankErr"] : ["dit0"], 2: dep ? cleared : cleared.concat("bankErr") };

    const items = [
      { id: "dit", name: "Deposits in transit", desc: "You found this in step 1", amt: a.dit, side: "bank", dir: 1,
        ok: "Your books already have this money. The bank hasn't received it yet, so its balance goes up.",
        wrongSide: "Your books already include these deposits. The bank is the one that hasn't caught up.", wrongDir: "The bank is about to receive this money, so its balance should go up." },
      { id: "out", name: "Outstanding checks", desc: "You found this in step 2", amt: a.out, side: "bank", dir: -1,
        ok: "Your books already deducted these checks. The bank still has to pay them, so its balance goes down.",
        wrongSide: "Your books deducted these checks when you wrote them. The bank hasn't paid them yet.", wrongDir: "The bank still has to pay these checks, so its balance should go down." },
      dep ? { id: "bankErr", name: `${f.other} deposit`, desc: "Credited to your account by the bank", amt: E, side: "bank", dir: -1,
        ok: "It isn't your money. The bank will take it back out.", wrongSide: "Your books never recorded this deposit. The mistake is the bank's, so correct the bank's balance.", wrongDir: "This money isn't yours, so the bank's balance is too high." }
        : { id: "bankErr", name: `${f.other} check`, desc: "Charged to your account by the bank", amt: E, side: "bank", dir: 1,
          ok: "It wasn't your check. The bank will put the money back.", wrongSide: "Your books never recorded this check. The mistake is the bank's, so correct the bank's balance.", wrongDir: "The bank took out money it shouldn't have, so its balance is too low." },
      { id: "slip", name: `Check #${f.slip.no}`, desc: `Written for ${$(f.slip.right)}, recorded as ${$(f.slip.wrong)}`, amt: Math.abs(slip), side: "book", dir: slip > 0 ? -1 : 1,
        ok: `The books deducted ${$(f.slip.wrong)} instead of ${$(f.slip.right)}, so book cash is ${$(Math.abs(slip))} too ${slip > 0 ? "high" : "low"}.`,
        wrongSide: "The bank paid the right amount. The mistake is in your books.",
        wrongDir: slip > 0 ? `The books deducted only ${$(f.slip.wrong)}. They need to deduct more, not less.` : `The books deducted ${$(f.slip.wrong)}, which is too much. Put the difference back.` },
      { id: "fee", name: "Service charges", desc: "On the bank statement", amt: f.fee, side: "book", dir: -1,
        ok: "The bank already took this out. Your books didn't know about it.", wrongSide: "The bank already deducted its own fee. Your books haven't.", wrongDir: "A fee takes cash away from you." },
      { id: "nsf", name: "NSF checks", desc: "Customer checks that bounced", amt: f.nsf, side: "book", dir: -1,
        ok: "Your books counted these checks as cash, but the money never arrived.", wrongSide: "The bank already took these back out. Your books still count them as cash.", wrongDir: "These customer checks bounced, so you have less cash than the books say." }
    ];
    if (f.coll) items.push({ id: "coll", name: collName, desc: "On the bank statement", amt: coll, side: "book", dir: 1,
      ok: "The bank already added this money. Your books haven't.", wrongSide: "This is already in the bank's balance. Your books are missing it.", wrongDir: "You received this money, so book cash should go up." });

    // Only the book-side items need an entry
    const cash = a.book - book1, abs = Math.abs(slip), L = (acct, n) => n > 0 ? { acct, dr: n } : { acct, cr: -n };
    const raw = [L(f.slip.acct, slip), L("Miscellaneous Expense", f.fee), L("Accounts Receivable", f.nsf)];
    if (f.coll) raw.push(L(f.coll.type === "note" ? "Notes Receivable" : "Interest Revenue", -coll));
    raw.push(L("Cash", cash));
    const lines = raw.filter(l => l.dr).concat(raw.filter(l => l.cr));
    const flipSlip = cash + 2 * slip;
    const others = drop => raw.filter(l => l.acct !== "Cash" && !drop.includes(l.acct)), nz = ls => ls.filter(l => l.dr || l.cr);
    const extra = [{ lines: nz([...others([]), L("Accounts Receivable", dep ? E : -E), L("Cash", cash + (dep ? -E : E))]), msg: `The ${f.other} ${dep ? "deposit" : "check"} is the bank's mistake. The bank will fix it, so your books need nothing for it.` }];
    if (f.coll) extra.push({ lines: nz([...others(["Notes Receivable", "Interest Revenue", "Accounts Receivable"]), L("Accounts Receivable", f.nsf - coll), L("Cash", cash)]),
      msg: f.coll.type === "note" ? "The bank collected a note, so credit Notes Receivable, not Accounts Receivable." : "Interest from the bank isn't a payment from a customer. Credit Interest Revenue, not Accounts Receivable." });
    const entry = {
      lines,
      mistakes: flipSlip === 0 ? extra : [...extra, { lines: raw.map(l => l.acct === f.slip.acct ? L(l.acct, -slip) : l.acct === "Cash" ? L("Cash", flipSlip) : l),
        msg: `Everything works except check #${f.slip.no}. The books recorded ${$(f.slip.wrong)} and should have recorded ${$(f.slip.right)}, so ${f.slip.acct} needs to go ${slip > 0 ? "up" : "down"}.` }],
      why: {
        "Sales Revenue": "No new sale needs recording. Your books already have every deposit, and the NSF checks go back to Accounts Receivable.",
        "Bad Debt Expense": "You plan to collect from these customers, so the NSF checks go back to a receivable, not to an expense.",
        "Accounts Payable": "Nothing here changes what you owe suppliers. Outstanding checks were recorded when you wrote them.",
        "Notes Receivable": "No customer's note was collected this month.", "Interest Revenue": "The bank didn't pay any interest this month.",
        "Miscellaneous Expense": "", "Advertising Expense": `Check #${f.slip.no} didn't pay for advertising.`
      },
      side: {
        Cash: `Cash has to go from ${$(book1)} to ${$(a.book)}. That is ${cash < 0 ? "a decrease, so credit it" : "an increase, so debit it"}.`,
        [f.slip.acct]: slip > 0 ? `Check #${f.slip.no} was recorded ${$(abs)} too low, so ${f.slip.acct} needs a debit for the missing part.` : `Check #${f.slip.no} was recorded ${$(abs)} too high, so credit ${f.slip.acct} to take out the extra.`,
        "Accounts Receivable": "The customers owe you again, so Accounts Receivable goes up with a debit.",
        "Miscellaneous Expense": "The bank's fee is a cost to you. Record it with a debit.",
        "Notes Receivable": "The customer paid the note, so it's no longer owed to you. Take it off with a credit.", "Interest Revenue": "Interest you earn is revenue, so credit it."
      },
      amt: {
        Cash: `Cash has to go from ${$(book1)} to ${$(a.book)}. Only the items on the book side of your reconciliation need an entry.`,
        [f.slip.acct]: `Record only the difference between ${$(f.slip.right)} and ${$(f.slip.wrong)}. The rest is already in the books.`,
        "Miscellaneous Expense": "Use the service charges from the bank statement.", "Accounts Receivable": "Use the NSF checks from the bank statement.",
        "Notes Receivable": "Use the note amount from the bank statement.", "Interest Revenue": "Use the interest amount from the bank statement."
      },
      missing: {
        Cash: "Every item on the book side changes cash. Add the Cash line.", "Accounts Receivable": "The NSF checks are missing. Those customers owe you again.",
        "Miscellaneous Expense": "The service charges are missing. Record them in Miscellaneous Expense.", [f.slip.acct]: `Check #${f.slip.no} still needs fixing. It paid for ${f.slip.what}.`,
        "Notes Receivable": "The note the bank collected is missing.", "Interest Revenue": "The interest the bank paid you is missing."
      }
    };
    delete entry.why["Miscellaneous Expense"];
    const accounts = [...new Set(["Cash", "Accounts Receivable", "Notes Receivable", "Accounts Payable", "Sales Revenue", "Interest Revenue", "Advertising Expense", f.slip.acct, "Bad Debt Expense", "Miscellaneous Expense"])];
    return { ...f, cur, prev, dCur, dPrev, dep, slipDiff: slip, book0, out0, bookRec, bookDisb, bankRec, bankChk, book1, bank1, a, docs, find, items, entry, accounts };
  }

  // Why a clicked amount does or doesn't come out of the bank's total (step 1 deposits, step 2 checks)
  function judge(p, step, id) {
    const ok = p.find[step].includes(id), D = step === 1, chk = /^c\d+$/.test(id) ? p.checks0[+id.slice(1)] : null, no = msg => ({ ok: false, msg });
    if (ok) return { ok, msg: id === "dit0" ? `Right. Your books recorded this in ${p.prev}. The bank received it in ${p.cur}.`
      : id === "bankErr" ? `Right. It belongs to ${p.other}, so it isn't one of your ${D ? "deposits" : "checks"}.`
      : `Right. You wrote #${chk.no} in ${p.prev}. The bank paid it in ${p.cur}.` };
    if (chk) return no(D ? "That's a check. This step is only about deposits." : `#${chk.no} still hasn't cleared, so it isn't in the bank's total. You'll need it in a moment.`);
    if (id === "dit0") return no("That's a deposit. This step is only about checks.");
    if (id === "bankErr") return no(D ? "That mistake is in the bank's checks, not its deposits. Save it for step 2." : "That mistake is in the bank's deposits. You already took it out in step 1.");
    if (id === "right" || id === "wrong") return no(D ? "That's a check. This step is only about deposits." : "The bank paid this check correctly, so its total is fine. The mistake is in your books, and you'll fix that next.");
    if (id === "fee" || id === "nsf" || id === "coll") return no(`The statement lists this on its own line, so it isn't inside the ${D ? "deposits received" : "checks processed"} total.`);
    if (id === (D ? "bankRec" : "bankChk")) return no("That's the total you're taking apart. Look for the amounts hiding inside it.");
    if (id === (D ? "bookRec" : "bookDisb")) return no("That's your books' total. You'll compare it with the bank's once the bank's total is clean.");
    if (id === "bankRec" || id === "bookRec") return no("Those are deposits. This step is only about checks.");
    if (id === "bankChk" || id === "bookDisb") return no("Those are checks. This step is only about deposits.");
    return no(`That's a balance, not a ${D ? "deposit" : "check"}.`);
  }

  // Feedback for the typed amounts in steps 1 and 2
  function gradeAmount(p, key, v) {
    const a = p.a, eq = x => Math.abs(v - x) < 0.005;
    if (eq(a[key])) return { ok: true };
    const s = p.slipDiff, gap = Math.abs(s);
    const M1 = {
      depCleared: [[p.bankRec, "That's the bank's whole total. Take out the amounts you found first."]],
      dit: [[p.bookRec - p.bankRec, "You compared your books with the bank's whole total. Use the bank amount after the other deposits are taken out."], [-a.dit, "Turn it around: your books' deposits minus the ones the bank has."], [p.dit0, `That's last month's amount. The bank received it in ${p.cur}.`]],
      disb: [[p.bookDisb, `Check #${p.slip.no} still needs fixing. The books show ${$(p.slip.wrong)}, but it was written for ${$(p.slip.right)}.`], [p.bookDisb - s, `Wrong direction. The books show ${$(p.slip.wrong)} for ${an(p.slip.right)} ${$(p.slip.right)} check, so the total is ${$(gap)} too ${s > 0 ? "low" : "high"}.`],
        [p.bookDisb + p.slip.right, "The check is already in the total at the wrong amount. Adjust only for the difference."]],
      chkCleared: [[p.bankChk, "That's the bank's whole total. Take out the amounts you found first."], [p.bankChk - p.out0 - (p.dep ? 0 : p.bankErr.amt), `Take out only the ${p.prev} checks that cleared. ${p.checks0.filter(c => !c.cleared).map(c => "#" + c.no).join(" and ")} never reached the bank.`]],
      newOut: [[p.bookDisb - a.chkCleared, `Use your books' total after fixing check #${p.slip.no}.`], [-a.newOut, "Turn it around: checks you wrote minus checks the bank paid."]],
      out: [[a.newOut, `That covers only ${p.cur}'s checks. Something from ${p.prev} is still outstanding too.`], [a.newOut + p.out0, `Most of ${p.prev}'s checks have cleared by now. Add only the ones that haven't.`]]
    };
    const D = {
      depCleared: "Start with the bank's deposits received and subtract each amount you found.", dit: "Subtract the deposits the bank has from your books' receipts.",
      disb: "Start with your books' disbursements and adjust for the check that was recorded wrong.", chkCleared: "Start with the bank's checks processed and subtract each amount you found.",
      newOut: "Subtract the checks the bank paid from the checks you wrote.", out: `Add ${p.cur}'s outstanding checks and any ${p.prev} check that still hasn't cleared.`
    };
    const m = M1[key].find(x => eq(x[0]));
    return { ok: false, msg: m ? m[1] : eq(-a[key]) ? "The amount is right. Enter it as a positive number, without the minus sign." : D[key] };
  }

  function attempt(r) {
    const [company, other] = r.pick(NAMES), n = r.int(4, 5), k = r.chance(0.25) ? 2 : 1, open = r.shuffle([...Array(n).keys()]).slice(0, k);
    let no = r.int(310, 860);
    const checks0 = [...Array(n).keys()].map(i => ({ no: (no += r.int(1, 9)), amt: r.int(45, 420), cleared: !open.includes(i) }));
    let d1, d2; do { d1 = r.int(1, 8); d2 = r.int(1, 8); } while (d1 === d2);        // two digits swapped
    const pay = r.pick(PAYS), depCleared = r.step(24000, 58000, 50), type = r.chance(0.6) ? "deposit" : "check";
    return {
      month: r.int(1, 11), year: r.int(2027, 2031), company, other, checks0,
      bank0: r.int(3200, 9400), dit0: r.step(600, 2600, 50), depCleared, dit1: r.step(900, 3800, 50),
      chkCleared: depCleared + r.int(-1800, 1500), chkOut: r.int(260, 1450),
      slip: { no: no + r.int(12, 40), right: d1 * 100 + d2 * 10, wrong: d2 * 100 + d1 * 10, what: pay[0], acct: pay[1] },
      bankErr: { type, amt: type === "deposit" ? r.step(400, 1900, 50) : r.int(180, 950) }, fee: r.int(12, 48), nsf: r.step(150, 690, 5),
      coll: r.chance(0.5) ? null : r.chance(0.6) ? { type: "note", amt: r.step(800, 2600, 100) } : { type: "interest", amt: r.int(9, 58) }
    };
  }
  function good(p) {
    const cash = Math.abs(p.a.book - p.book1);
    const all = [p.bank0, p.dit0, ...p.checks0.map(c => c.amt), p.book0, p.bookRec, p.bookDisb, p.book1, p.bankRec, p.bankChk, p.fee, p.nsf, p.bank1, p.slip.right, p.slip.wrong, Math.abs(p.slipDiff), p.bankErr.amt, cash,
      p.a.depCleared, p.a.dit, p.a.disb, p.a.chkCleared, p.a.newOut, p.a.out, p.a.bank].concat(p.coll ? [p.coll.amt] : []);
    return new Set(all).size === all.length && [p.book0, p.book1, p.bank1, p.a.bank].every(x => x > 1000) && cash > 0;
  }
  function build(round) {
    const r = X.rng(round);
    let p; do { p = solve(attempt(r)); } while (!good(p));
    return p;
  }
  const api = { build, solve, judge, gradeAmount };
  if (typeof module !== "undefined") module.exports = api; else root.BankRec = api;
})(typeof window !== "undefined" ? window : globalThis);
