/* Problem generator for "Receivables financing: assignment and factoring". */
(function (root) {
  const X = typeof module !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const $ = X.money;
  const CO = ["Coral Bay Kayaks", "Timberline Ski Shop", "Golden Hour Coffee", "Sunny Side Toys", "Blue Ridge Boots", "Cactus Flower Candles", "Lighthouse Marine", "Wildwood Instruments"];
  const LENDER = ["Keystone Finance", "Anchor Capital", "Unity Commercial Finance", "Beacon Lending"], FACTOR = ["Heritage Bank", "Summit Factors", "Crescent Bank", "Liberty Factors"];
  const MONTHS = "January February March April May June July August September October November December".split(" ");
  const LIAB = "Liability - Financing Arrangement", LOSS = "Loss on Sale of Receivables", RF = "Receivable from Factor", FE = "Financing Expense", AR = "Accounts Receivable";
  const ACCOUNTS = ["Cash", AR, RF, LIAB, "Sales Revenue", FE, "Interest Expense", LOSS];
  const near = (a, b) => Math.abs(a - b) < 0.005;

  function build(round) {
    const r = X.rng(round), cos = r.shuffle(CO), month = MONTHS[r.int(0, 11)], year = r.int(2027, 2031);
    let b, s;
    do {
      const ar = r.step(200000, 900000, 10000), loan = r.step(ar * 0.65, ar * 0.85, 10000), t = r.int(10, 30), base = r.chance(0.7) ? "ar" : "loan";   // t: fee in tenths of a percent
      b = { co: cos[0], lender: r.pick(LENDER), ar, loan, rate: r.int(6, 12), t, base, fee: (base === "ar" ? ar : loan) * t / 1000, wrongFee: (base === "ar" ? loan : ar) * t / 1000 };
      b.cash = loan - b.fee;
    } while (!Number.isInteger(b.fee));
    do {
      const total = r.step(40000, 250000, 5000), hold = r.pick([10, 10, 15, 20]), feePct = r.int(1, 4), held = total * hold / 100, fee = total * feePct / 100;
      const fair = r.step(held * 0.7, held * 0.95, 100);
      s = { co: cos[1], factor: r.pick(FACTOR), total, hold, feePct, held, fee, fair, cash: total - held, rf: fair - fee };
      s.loss = total - s.cash - s.rf; s.short = held - fair;
    } while (s.rf < s.total * 0.01 || s.short <= 0 || new Set([s.cash, s.rf, s.loss, s.held, s.fee, s.fair, s.short, s.total, s.held - s.fee]).size < 9);

    b.entry = {
      lines: [{ acct: "Cash", dr: b.cash }, { acct: FE, dr: b.fee }, { acct: LIAB, cr: b.loan }],
      good: `You owe the full ${$(b.loan)}, but the lender kept its ${$(b.fee)} fee, so you received ${$(b.cash)}. The receivables stay on your books.`,
      mistakes: [
        { lines: [{ acct: "Cash", dr: b.loan }, { acct: LIAB, cr: b.loan }], msg: "The lender keeps its finance fee, so you receive less than you borrowed." },
        { lines: [{ acct: "Cash", dr: b.cash }, { acct: LIAB, cr: b.cash }], msg: `You received ${$(b.cash)}, but you have to repay the full ${$(b.loan)}. The fee is an expense.` },
        { lines: [{ acct: "Cash", dr: b.loan - b.wrongFee }, { acct: FE, dr: b.wrongFee }, { acct: LIAB, cr: b.loan }], msg: `The structure is right, but read the fee again. It's a percentage of the ${b.base === "ar" ? "receivables assigned" : "amount borrowed"}.` },
        { lines: [{ acct: "Cash", dr: b.cash }, { acct: "Interest Expense", dr: b.fee }, { acct: LIAB, cr: b.loan }], msg: "The amounts are right. This is a fee for arranging the loan, so use Financing Expense. Interest builds up later." }],
      why: { [AR]: "The receivables are only collateral. You still own them, so they stay where they are.", [RF]: "Nothing was sold to a factor. This is a loan.", [LOSS]: "Nothing was sold, so there's no gain or loss on a sale.",
        "Interest Expense": "No time has passed yet, so no interest has built up. The fee has its own account.", "Sales Revenue": "Borrowing money isn't a sale." },
      side: { Cash: "Cash came in, so debit it.", [FE]: "The fee is a cost, so debit it.", [LIAB]: "You owe money now. A liability goes up with a credit." },
      missing: { [FE]: "The lender charges a finance fee. Record it as an expense.", [LIAB]: "You borrowed money. Record what you owe.", Cash: "How much cash came in?" },
      amt: { [LIAB]: `You have to repay everything you borrowed, ${$(b.loan)}.`, [FE]: `The fee is ${b.t / 10}% of the ${b.base === "ar" ? "receivables assigned" : "amount borrowed"}.`, Cash: "Cash is the amount borrowed minus the finance fee." }
    };
    s.entry = {
      lines: [{ acct: "Cash", dr: s.cash }, { acct: RF, dr: s.rf }, { acct: LOSS, dr: s.loss }, { acct: AR, cr: s.total }],
      good: `The receivables leave your books. The ${$(s.loss)} loss is the ${$(s.fee)} fee plus ${$(s.short)} of the held amount you don't expect to get back.`,
      mistakes: [
        { lines: [{ acct: "Cash", dr: s.cash }, { acct: RF, dr: s.fair }, { acct: LOSS, dr: s.short }, { acct: AR, cr: s.total }], msg: `The factor will take its fee out of the amount it holds. Subtract ${$(s.fee)} from the receivable.` },
        { lines: [{ acct: "Cash", dr: s.cash }, { acct: RF, dr: s.held - s.fee }, { acct: LOSS, dr: s.fee }, { acct: AR, cr: s.total }], msg: `Start from the fair value of the held amount, ${$(s.fair)}, not the full ${$(s.held)}.` },
        { lines: [{ acct: "Cash", dr: s.cash }, { acct: RF, dr: s.held }, { acct: AR, cr: s.total }], msg: `You won't get all ${$(s.held)} back. Use its fair value, then take out the factor's fee.` },
        { lines: [{ acct: "Cash", dr: s.cash - s.fee }, { acct: RF, dr: s.fair }, { acct: LOSS, dr: s.loss }, { acct: AR, cr: s.total }], msg: "The factor takes its fee later, out of the amount it holds. Subtract it from the receivable, not from today's cash." },
        { lines: [{ acct: "Cash", dr: s.cash }, { acct: LIAB, cr: s.cash }], msg: "That records a loan. Here the sale criteria are met, so the receivables leave your books." }],
      why: { [LIAB]: "The sale criteria are met, so this isn't a loan and you owe nothing.", [FE]: "In a sale, the factor's fee becomes part of the loss.", "Interest Expense": "There's no loan, so there's no interest.", "Sales Revenue": "You're selling receivables, not products. The original sales are already recorded." },
      side: { Cash: "Cash came in, so debit it.", [RF]: "The factor owes you this money, so it's an asset. Debit it.", [LOSS]: "A loss is a cost to you, so debit it.", [AR]: "The receivables leave your books, so credit them." },
      missing: { [AR]: "You sold the receivables. Take them off your books.", [RF]: "The factor still holds some of your money. Record what you expect to get back.", [LOSS]: "You gave up more than you received. The difference is a loss.", Cash: "How much cash came in today?" },
      amt: { Cash: `The factor pays ${100 - s.hold}% today.`, [RF]: `Take the fair value of the held amount, ${$(s.fair)}, and subtract the fee.`, [LOSS]: "The loss is what you gave up minus what you received: receivables, less cash, less the receivable from the factor.", [AR]: `All ${$(s.total)} of receivables were transferred.` }
    };
    return { month, year, b, s };
  }
  function gradeAmount(p, key, v) {
    const { b, s } = p, A = { bFee: b.fee, bCash: b.cash, sCash: s.cash, sRf: s.rf, sLoss: s.loss };
    if (near(v, A[key])) return { ok: true };
    const T = {
      bFee: [[b.wrongFee, `Read the fee again. It's a percentage of the ${b.base === "ar" ? "receivables assigned" : "amount borrowed"}.`]],
      bCash: [[b.loan, "The lender keeps its fee, so you receive less than you borrowed."], [b.loan + b.fee, "The fee reduces what you receive."], [b.ar - b.fee, "Start from the amount borrowed, not the receivables."]],
      sCash: [[s.held, "That's the part the factor holds back."], [s.cash - s.fee, "The factor takes its fee later, out of the amount it holds. Today it doesn't affect cash."]],
      sRf: [[s.fair, "The factor will take its fee out of this. Subtract it."], [s.held - s.fee, `Start from the fair value, ${$(s.fair)}, not the full ${$(s.held)}.`], [s.held, "You won't get all of it back. Use the fair value, then subtract the fee."]],
      sLoss: [[s.fee, "The fee is only part of it. You also expect to get back less than the full amount held."], [s.short, "That's only the shortfall on the held amount. The fee counts too."], [s.held, `Part of the held ${$(s.held)} is coming back to you.`]]
    };
    const D = {
      bFee: `Take ${b.t / 10}% of the ${b.base === "ar" ? "receivables assigned" : "amount borrowed"}.`, bCash: "Subtract the fee from the amount borrowed.",
      sCash: `The factor pays ${100 - s.hold}% of ${$(s.total)} today.`, sRf: `Take the fair value, ${$(s.fair)}, and subtract the fee, which is ${s.feePct}% of ${$(s.total)}.`, sLoss: `Start with the ${$(s.total)} you gave up. Subtract the cash and the receivable from the factor.`
    };
    const m = T[key].find(x => near(x[0], v));
    return { ok: false, msg: m ? m[1] : near(-v, A[key]) ? "The amount is right. Enter it as a positive number, without the minus sign." : D[key] };
  }
  const api = { build, gradeAmount, ACCOUNTS };
  if (typeof module !== "undefined") module.exports = api; else root.Financing = api;
})(typeof window !== "undefined" ? window : globalThis);
