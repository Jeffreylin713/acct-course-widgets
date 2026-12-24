/* Problem generator for "Year-end adjusting entries".
   build(round) returns six situations with their answers. No page code here,
   so tests/ch2.test.js can check thousands of rounds. */
(function (root) {
  const X = typeof module !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WORD = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const $ = X.money;
  const months = n => n + (n === 1 ? " month" : " months");

  const ACCOUNTS = {
    "Cash": "asset", "Notes Receivable": "asset", "Interest Receivable": "asset", "Prepaid Insurance": "asset", "Prepaid Rent": "asset", "Accumulated Depreciation": "asset",
    "Salaries Payable": "liability", "Interest Payable": "liability", "Notes Payable": "liability", "Deferred Rent Revenue": "liability", "Deferred Service Revenue": "liability",
    "Rent Revenue": "revenue", "Service Revenue": "revenue", "Interest Revenue": "revenue",
    "Insurance Expense": "expense", "Rent Expense": "expense", "Depreciation Expense": "expense", "Salaries Expense": "expense", "Interest Expense": "expense"
  };
  const COMPANIES = ["Juniper Ridge Supply", "Harbor Lane Outfitters", "Copperleaf Printing", "Bluestem Logistics", "Pinnacle Oak Furniture", "Silver Creek Labs", "Maple Junction Foods", "Northgate Cycle Works", "Prairie Lantern Design", "Riverbend Tool Company"];

  // Keep only mistakes that are not the right answer, one message per amount.
  function clean(list, right) {
    const seen = new Set([right]);
    return list.filter(m => m.amt > 0 && !seen.has(m.amt) && seen.add(m.amt));
  }
  // Last day of the period that starts on the 1st of month m and runs n months.
  function lastDay(y, m, n) {
    const d = new Date(Date.UTC(y, m - 1 + n, 0));
    return `${M[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  }

  function prepaid(r, y) {
    const ins = r.chance(0.65);
    let m, term;
    do { m = r.int(2, 11); term = ins ? r.pick([12, 24, 36]) : r.pick([6, 9, 12]); }
    while (13 - m >= term || (13 - m) * 2 === term);
    const used = 13 - m, left = term - used;
    const monthly = ins ? r.step(100, 900, 25) : r.step(800, 4000, 100);
    const total = monthly * term, asExpense = r.chance(0.6);
    const A = ins ? "Prepaid Insurance" : "Prepaid Rent", E = ins ? "Insurance Expense" : "Rent Expense";
    const thing = ins ? r.pick(["fire insurance", "property insurance", "liability insurance"]) : "warehouse rent";
    const cover = ins ? "coverage" : "rent";
    const amt = monthly * (asExpense ? left : used), date = `${M[m - 1]} 1, ${y}`;
    const booked = asExpense ? E : A;
    const text = ins
      ? `On ${date}, the company paid ${$(total)} for a ${WORD[term / 12]}-year ${thing} policy that took effect that day. The bookkeeper debited ${booked} for the entire amount.`
      : `On ${date}, the company paid ${$(total)} for the next ${WORD[term]} months of ${thing}, starting that day. The bookkeeper debited ${booked} for the entire amount.`;
    const other = monthly * (asExpense ? used : left);
    return {
      kind: "prepaid", title: ins ? "Insurance paid in advance" : "Rent paid in advance", text,
      original: { date, dr: booked, cr: "Cash", amt: total },
      ans: asExpense ? { dr: A, cr: E, amt } : { dr: E, cr: A, amt },
      hint: `${$(total)} ÷ ${term} months = ${$(monthly)} a month. Then ask: at December 31, which account is holding dollars that don't belong there?`,
      why: asExpense
        ? `The whole ${$(total)} went to ${E}, but only ${months(used)} had passed. The unused ${months(left)} (${$(monthly)} × ${left} = ${$(amt)}) is still an asset, so move it to ${A}. That leaves ${$(other)} in expense.`
        : `The whole ${$(total)} went to ${A}. By December 31, ${months(used)} had been used up (${$(monthly)} × ${used} = ${$(amt)}), so move that much to ${E}. That leaves ${$(other)} in the asset.`,
      reversed: asExpense
        ? `Those are the right two accounts, but flipped. That direction fits a company that debited ${A} at the start. Here the full cost is sitting in ${E}, so the unused part has to come out of expense.`
        : `Those are the right two accounts, but flipped. That direction fits a company that debited ${E} at the start. Here the full cost is sitting in ${A}, so the used part has to come out of the asset.`,
      mistakes: clean([
        { amt: other, msg: asExpense ? `${$(other)} is the part already used up. It's in expense, where it belongs. Move the part that is not used yet.` : `${$(other)} is the part that is still unused. It should stay in the asset. Move the part that has been used up.` },
        { amt: total, msg: `${$(total)} is the full payment. Only part of the ${cover} period had passed by December 31, so split it by months.` },
        { amt: monthly * (asExpense ? left + 1 : used - 1), msg: `You're one month off. ${M[m - 1]} 1 through December 31 is ${months(used)}, because the first month counts in full.` },
        { amt: monthly * (asExpense ? left - 1 : used + 1), msg: `You're one month off. ${M[m - 1]} 1 through December 31 is ${months(used)}.` },
        { amt: monthly, msg: `${$(monthly)} is the cost of one month. How many months do you need to move?` },
        { amt: total * used / 12, msg: `Divide by the months the payment covers. ${$(total)} covers ${term} months, not 12.` },
        { amt: total * (12 - used) / 12, msg: `Divide by the months the payment covers. ${$(total)} covers ${term} months, not 12.` }
      ], amt)
    };
  }

  function depreciation(r, y) {
    const given = r.chance(0.5), annual = given ? r.step(5000, 60000, 100) : r.step(6000, 40000, 500);
    const what = r.pick(["delivery trucks", "office equipment", "computers", "store fixtures", "machinery", "equipment"]);
    let text, why, hint, mistakes = [];
    if (given) {
      text = `Depreciation on the company's ${what} totaled ${$(annual)} for ${y}. Nothing has been recorded yet.`;
      why = `Record the year's ${$(annual)} as an expense. The credit goes to ${"Accumulated Depreciation"}, so the original cost stays visible in its own account.`;
      hint = "The amount is given. Think about where the credit goes: the asset's own account keeps showing original cost.";
    } else {
      const life = r.pick([4, 5, 8, 10]), residual = r.step(2000, 12000, 1000), cost = annual * life + residual;
      text = `The company owned equipment all year that cost ${$(cost)}. It has a residual value of ${$(residual)} and ${life === 8 ? "an" : "a"} ${life}-year useful life, and the company uses straight-line depreciation. Nothing has been recorded for ${y}.`;
      why = `(${$(cost)} − ${$(residual)}) ÷ ${life} years = ${$(annual)} a year. The credit goes to Accumulated Depreciation, so the equipment's original cost stays visible.`;
      hint = "Straight-line: (cost − residual value) ÷ useful life.";
      mistakes = clean([
        { amt: cost / life, msg: "You divided the full cost. Take out the residual value first, since the company expects to get that back." },
        { amt: cost - residual, msg: "That's the depreciation for the whole useful life. You need one year of it." },
        { amt: annual / 12, msg: "That's one month. The company owned the equipment all year." },
        { amt: (cost + residual) / life, msg: "You added the residual value. Subtract it from the cost, since the company expects to get that part back." },
        { amt: 2 * cost / life, msg: "That's double-declining balance. The company uses straight-line, which spreads cost minus residual value evenly." },
        { amt: cost, msg: "That's the full cost. Depreciation spreads cost minus residual value over the useful life." },
        { amt: residual, msg: "That's the residual value, the part that is never depreciated." }
      ], annual);
    }
    return {
      kind: "depreciation", title: "Depreciation on equipment", text, original: null, stated: given,
      ans: { dr: "Depreciation Expense", cr: "Accumulated Depreciation", amt: annual }, why, hint, mistakes,
      reversed: "Right accounts, but flipped. Expenses go up with a debit, and Accumulated Depreciation goes up with a credit."
    };
  }

  function salaries(r, y) {
    const total = r.step(12000, 60000, 100), split = r.chance(0.5);
    let paid = 0;
    // A mid-month payday covers up to about half the month's work, never more.
    if (split) paid = r.step(total * 0.35, total * 0.48, 100);
    const amt = total - paid;
    return {
      kind: "salaries", title: "Salaries owed at year-end", stated: !split,
      text: split
        ? `Employees earned ${$(total)} in December. The company paid and recorded ${$(paid)} of it on December 15. The rest will be paid in early January ${y + 1} and has not been recorded.`
        : `Employees earned salaries of ${$(total)} for December. The company will pay them in early January ${y + 1}, and nothing has been recorded.`,
      original: split ? { date: `December 15, ${y}`, dr: "Salaries Expense", cr: "Cash", amt: paid } : null,
      ans: { dr: "Salaries Expense", cr: "Salaries Payable", amt },
      hint: "Employees did the work in December, so when does the expense belong? And has any of it been recorded already?",
      why: `${split ? `${$(total)} − ${$(paid)} already recorded = ${$(amt)}. ` : ""}The work was done in December, so the expense belongs in ${y} even though cash goes out in January. Until then, the company owes ${$(amt)}.`,
      mistakes: clean([
        { amt: total, msg: `${$(paid)} of that was already recorded on December 15. Record only what's missing.` },
        { amt: paid, msg: `${$(paid)} is the part already paid and recorded. You need the part that isn't in the books.` },
        { amt: total + paid, msg: `You added the two amounts. ${$(paid)} is part of the ${$(total)}, so subtract it.` }
      ], amt),
      reversed: "Right accounts, but flipped. The expense goes up (debit) and so does what the company owes (credit)."
    };
  }

  function interest(r, y) {
    let m, P, rate, term;
    do { m = r.int(3, 12); P = r.step(20000, 300000, 5000); rate = r.int(4, 12); term = r.pick([6, 9, 12]); }
    while (13 - m >= term || (P * rate * (13 - m)) % 1200 !== 0);
    const n = 13 - m, amt = P * rate * n / 1200, lend = r.chance(0.4), date = `${M[m - 1]} 1, ${y}`, due = lastDay(y, m, term);
    const who = lend ? "the borrower" : "the company";
    return {
      kind: "interest", title: lend ? "Interest on a note receivable" : "Interest on a bank loan", lend,
      text: lend
        ? `On ${date}, the company lent ${$(P)} to a supplier. The note charges ${rate}% annual interest, and the supplier will pay all principal and interest on ${due}. No interest has been recorded.`
        : `On ${date}, the company borrowed ${$(P)} from a bank. The note charges ${rate}% annual interest, and the company will pay all principal and interest on ${due}. No interest has been recorded.`,
      original: lend ? { date, dr: "Notes Receivable", cr: "Cash", amt: P } : { date, dr: "Cash", cr: "Notes Payable", amt: P },
      ans: lend ? { dr: "Interest Receivable", cr: "Interest Revenue", amt } : { dr: "Interest Expense", cr: "Interest Payable", amt },
      hint: `Interest builds up with time, not when ${who} pays it. Principal × annual rate × months so far ÷ 12.`,
      why: `${$(P)} × ${rate}% × ${n}/12 = ${$(amt)}. ${months(n)[0].toUpperCase() + months(n).slice(1)} passed from ${M[m - 1]} 1 to December 31, so that much interest was ${lend ? "earned" : "owed"} by year-end, even though no cash moves until ${due}.`,
      mistakes: clean([
        { amt: P * rate / 100, msg: `That's a full year of interest. Only ${months(n)} had passed since ${M[m - 1]} 1.` },
        { amt: P * rate * term / 1200, msg: `That's the interest for the whole ${term}-month note. Record only what built up through December 31.` },
        { amt: P * rate * (term - n) / 1200, msg: "That's the interest that will build up next year. Record this year's part." },
        { amt: P * rate * (n + 1) / 1200, msg: `You're one month over. ${M[m - 1]} 1 through December 31 is ${months(n)}.` },
        { amt: P * rate * (n - 1) / 1200, msg: `You're one month short. ${M[m - 1]} 1 through December 31 is ${months(n)}, because the first month counts in full.` },
        { amt: P, msg: "That's the principal. You need the interest on it." },
        { amt: P + amt, msg: `That includes the ${$(P)} principal, which was recorded on ${M[m - 1]} 1. Record only the interest.` },
        { amt: P * rate / 1200, msg: `That's one month of interest. ${M[m - 1]} 1 through December 31 is ${months(n)}.` },
        { amt: P * rate * n / (100 * term), msg: `${rate}% is an annual rate, so divide the months by 12, not by the note's ${term} months.` },
        { amt: amt * 100, msg: `That's 100 times too much. As a decimal, ${rate}% is ${rate / 100}.` }
      ], amt),
      reversed: lend ? "Right accounts, but flipped. The supplier owes more (debit the receivable) and the company has earned more (credit revenue)."
        : "Right accounts, but flipped. The expense goes up (debit) and so does what the company owes (credit)."
    };
  }

  // Returns two situations: the same receipt recorded both ways.
  function advance(r, y) {
    const rent = r.chance(0.6);
    let m, term;
    do { m = r.int(8, 12); term = r.pick([3, 4, 6, 9, 12]); } while (13 - m >= term || (13 - m) * 2 === term);
    const used = 13 - m, left = term - used, monthly = r.step(500, 4500, 25), total = monthly * term;
    const L = rent ? "Deferred Rent Revenue" : "Deferred Service Revenue", V = rent ? "Rent Revenue" : "Service Revenue";
    const date = `${M[m - 1]} 1, ${y}`;
    const receipt = rent
      ? `On ${date}, a tenant paid the company ${$(total)} for ${WORD[term]} months of office rent, starting that day.`
      : `On ${date}, a customer paid the company ${$(total)} for ${WORD[term]} months of maintenance service, starting that day.`;
    const make = (deferred, whatIf) => {
      const amt = monthly * (deferred ? used : left), other = total - amt, booked = deferred ? L : V;
      return {
        kind: "advance", title: whatIf ? "Same receipt, recorded the other way" : (rent ? "Rent received in advance" : "Service fee received in advance"), whatIf,
        text: whatIf
          ? `Go back to situation 5: ${$(total)} received on ${date} for ${WORD[term]} months. Suppose the bookkeeper had credited ${booked} for the entire amount instead of ${deferred ? V : L}. What adjusting entry would the company need then?`
          : `${receipt} The bookkeeper credited ${booked} for the entire amount.`,
        original: { date, dr: "Cash", cr: booked, amt: total },
        ans: deferred ? { dr: L, cr: V, amt } : { dr: V, cr: L, amt },
        hint: `${$(total)} ÷ ${term} months = ${$(monthly)} a month. By December 31, ${rent ? "how many months has the tenant used" : "how many months of service has the company provided"}?`,
        why: deferred
          ? `The whole ${$(total)} went to ${L}. The company earned ${months(used)} by December 31 (${$(monthly)} × ${used} = ${$(amt)}), so move that much to ${V}. The other ${$(other)} is still owed as future ${rent ? "rent" : "service"}.`
          : `The whole ${$(total)} went to ${V}, but ${months(left)} had not been earned yet (${$(monthly)} × ${left} = ${$(amt)}). Take that out of revenue and show it as ${L}. The ${$(other)} already earned stays in revenue.`,
        reversed: `Those are the right two accounts, but flipped. That direction fits a company that credited ${deferred ? V : L} at the start. Here the full ${$(total)} is sitting in ${booked}.`,
        mistakes: clean([
          { amt: other, msg: deferred ? `${$(other)} is the part not earned yet. It should stay in ${L}. Move the part that has been earned.` : `${$(other)} is the part already earned. It should stay in ${V}. Move the part not earned yet.` },
          { amt: total, msg: `${$(total)} is the full receipt. Only part of it was earned by December 31, so split it by months.` },
          { amt: monthly * (deferred ? used + 1 : left - 1), msg: `You're one month off. ${M[m - 1]} 1 through December 31 is ${months(used)}.` },
          { amt: monthly * (deferred ? used - 1 : left + 1), msg: `You're one month off. ${M[m - 1]} 1 through December 31 is ${months(used)}, because the first month counts in full.` },
          { amt: monthly, msg: `${$(monthly)} is one month. How many months do you need to move?` },
          { amt: total * used / 12, msg: `Divide by the months the payment covers. ${$(total)} covers ${term} months, not 12.` }
        ], amt)
      };
    };
    const first = r.chance(0.5);
    return [make(first, false), make(!first, true)];
  }

  function build(round) {
    const r = X.rng(round), year = r.int(2026, 2030);
    return {
      company: r.pick(COMPANIES), year,
      items: [prepaid(r, year), depreciation(r, year), salaries(r, year), interest(r, year), ...advance(r, year)]
    };
  }

  // Effect of an entry on assets, liabilities, and net income.
  function effect(e) {
    const out = { assets: 0, liabilities: 0, income: 0 };
    [[e.dr, 1], [e.cr, -1]].forEach(([a, s]) => {
      const t = ACCOUNTS[a];
      if (t === "asset") out.assets += s * e.amt;
      else if (t === "liability") out.liabilities -= s * e.amt;
      else out.income -= s * e.amt;
    });
    return out;
  }

  // Mistakes that can happen in any situation.
  function slip(it, amt) {
    const a = it.ans.amt;
    if (amt === 0) return { msg: "An entry for zero wouldn't change anything, and something does need to change here." };
    if (Math.abs(amt - a) < 1) return { msg: "You're within a dollar. Every answer here is a whole dollar amount, so check your rounding." };
    if (X.same(amt, a * 10) || X.same(amt * 10, a)) return { msg: `Your number looks like it has ${amt > a ? "an extra zero" : "a zero missing"}.` };
    if (it.kind === "interest" && Math.abs(amt - a) < a * 0.03) return { msg: "You're close. Count whole months and divide by 12 instead of counting days." };
    return null;
  }

  // Compares a student's entry with the answer. Returns {ok, msg}.
  function grade(it, dr, cr, amt) {
    const a = it.ans;
    if (!dr || !cr) return { ok: false, blank: true, msg: `Pick ${!dr ? "an account to debit" : "an account to credit"} first.` };
    if (dr === cr) return { ok: false, msg: "You debited and credited the same account, so nothing would change. An entry needs two different accounts." };
    if (dr === "Cash" || cr === "Cash") return { ok: false, msg: "No cash moves on December 31. Adjusting entries update what was earned, used, or owed, so they don't touch Cash." };
    if (dr === a.cr && cr === a.dr) return { ok: false, msg: it.reversed };
    if (dr !== a.dr && cr !== a.cr) {
      if (dr === a.cr) return { ok: false, msg: `${dr} belongs in this entry, but on the credit side. ${cr} isn't part of it.` };
      if (cr === a.dr) return { ok: false, msg: `${cr} belongs in this entry, but on the debit side. ${dr} isn't part of it.` };
      const is = t => ["asset", "liability"].includes(ACCOUNTS[t]);
      if (is(dr) === is(cr)) return { ok: false, msg: "Neither account fits yet. An adjusting entry always pairs one balance sheet account with one revenue or expense." };
      return { ok: false, msg: "Neither account fits yet. Reread what happened and what the bookkeeper already recorded, if anything." };
    }
    if (dr !== a.dr) return { ok: false, msg: `The credit to ${cr} is right. ${dr} isn't the right debit for this situation.` };
    if (cr !== a.cr) return { ok: false, msg: `The debit to ${dr} is right. ${cr} isn't the right credit for this situation.` };
    if (amt === null) return { ok: false, blank: true, msg: "Both accounts are right. Now enter the amount as a number, like 12,000." };
    if (amt < 0) return { ok: false, msg: "Both accounts are right. Enter the amount without a minus sign. In a journal entry, debit and credit already show the direction." };
    if (X.same(amt, a.amt)) return { ok: true, msg: it.why };
    const m = it.mistakes.find(k => Math.abs(k.amt - amt) < 0.51) || slip(it, amt);
    return { ok: false, msg: "Both accounts are right. The amount isn't. " + (m ? m.msg : it.stated ? "The situation states it, so no calculation is needed." : "Open the hint if you want a starting point.") };
  }

  const api = { build, grade, effect, ACCOUNTS };
  if (typeof module !== "undefined") module.exports = api; else root.Adjusting = api;
})(typeof window !== "undefined" ? window : globalThis);
