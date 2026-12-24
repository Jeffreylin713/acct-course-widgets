/* Problem generator for "Cash discounts: gross and net methods". One sale, two methods, two possible payment dates. */
(function (root) {
  const X = typeof module !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const $ = X.money, DAY = 86400000;
  const DEALS = [["Harbor Cycle Works", "bike helmets", 20, 60], ["Tall Pine Furniture", "desk lamps", 25, 80], ["Copper Kettle Supply", "stock pots", 30, 90], ["Northgate Tools", "cordless drills", 60, 150], ["Lakeside Outdoor", "camping lanterns", 20, 70], ["Prairie Sound", "headphones", 40, 160], ["Juniper Textiles", "wool blankets", 30, 100], ["Granite Office Supply", "desk chairs", 80, 240]];
  const BUYERS = ["Westfield Stores", "Parker Brothers Retail", "Main Street Outfitters", "Delta Home Centers", "Riverbend Market", "Hillcrest Department Store"];
  const date = t => new Date(t).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  const ACCOUNTS = ["Cash", "Accounts Receivable", "Sales Revenue", "Sales Discounts", "Sales Discounts Forfeited", "Interest Expense"];

  function build(round) {
    const r = X.rng(round), [seller, item, lo, hi] = r.pick(DEALS), year = r.int(2027, 2031);
    const units = r.step(200, 1500, 100), price = r.int(lo, hi), pct = r.pick([1, 2, 2, 2, 3]), days = r.pick([10, 10, 15]), due = r.pick([30, 30, 45]);
    const sale = Date.UTC(year, r.int(0, 10), r.int(2, 27)), at = n => sale + n * DAY;
    // Edge cases on purpose: sometimes the last day of the discount period, sometimes one day late
    const early = r.chance(0.3) ? days : r.int(4, days - 1), late = r.chance(0.3) ? days + 1 : r.int(days + 3, due);
    const gross = units * price, disc = gross * pct / 100, net = gross - disc;
    const p = { seller, buyer: r.pick(BUYERS), item, units, price, pct, days, due, year, sale, early, late, gross, disc, net, last: at(days),
      dates: { sale: date(sale), last: date(at(days)), due: date(at(due)), early: date(at(early)), late: date(at(late)) } };
    const AR = "Accounts Receivable", S = "Sales Revenue", D = "Sales Discounts", F = "Sales Discounts Forfeited";
    const noInt = { "Interest Expense": "No one borrowed money here, so there's no interest." }, ownInt = { "Interest Expense": "No one borrowed money here. The difference has its own account." };
    p.entries = {
      grossSale: { lines: [{ acct: AR, dr: gross }, { acct: S, cr: gross }], good: "The gross method records the full price and waits to see if the customer takes the discount.",
        mistakes: [{ lines: [{ acct: AR, dr: net }, { acct: S, cr: net }], msg: `${$(net)} is the net method. The gross method starts with the full price.` },
          { lines: [{ acct: AR, dr: net }, { acct: D, dr: disc }, { acct: S, cr: gross }], msg: "Under the gross method, no discount is recorded until the customer actually takes it." }],
        why: { ...noInt, Cash: "The customer hasn't paid yet. This was a sale on account.", [D]: "Under the gross method, no discount is recorded until the customer actually takes it.", [F]: "Nothing has been forfeited on the day of the sale." },
        amt: { [AR]: `The full price is ${units.toLocaleString("en-US")} units at ${$(price)} each.`, [S]: `The full price is ${units.toLocaleString("en-US")} units at ${$(price)} each.` } },
      netSale: { lines: [{ acct: AR, dr: net }, { acct: S, cr: net }], good: `The net method expects the customer to take the ${pct}%, so it records ${$(net)} from the start.`,
        mistakes: [{ lines: [{ acct: AR, dr: gross }, { acct: S, cr: gross }], msg: `${$(gross)} is the gross method. The net method takes the ${pct}% off right away.` },
          { lines: [{ acct: AR, dr: disc }, { acct: S, cr: disc }], msg: `${$(disc)} is only the discount. Record the price after taking it off.` }],
        why: { ...noInt, Cash: "The customer hasn't paid yet. This was a sale on account.", [D]: "The net method builds the discount into the price, so it never uses Sales Discounts.", [F]: "Nothing has been forfeited on the day of the sale." },
        amt: { [AR]: `Take ${pct}% off the full price of ${$(gross)}.`, [S]: `Take ${pct}% off the full price of ${$(gross)}.` } },
      grossEarly: { lines: [{ acct: "Cash", dr: net }, { acct: D, dr: disc }, { acct: AR, cr: gross }], good: `The customer paid less, but the whole ${$(gross)} receivable is settled. The difference is a sales discount.`,
        mistakes: [{ lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: gross }], msg: `Check the date. The customer paid on day ${early}, inside the ${days}-day discount period, so you received less cash.` },
          { lines: [{ acct: "Cash", dr: net }, { acct: AR, cr: net }], msg: `The receivable is on the books at ${$(gross)}. This would leave ${$(disc)} that nobody owes.` }],
        why: { ...ownInt, [S]: "The sale is already recorded. The discount goes in its own contra revenue account.", [F]: "The customer paid in time, so nothing was forfeited." },
        missing: { [D]: `The customer paid ${$(net)} to settle ${$(gross)}. Where does the difference go?` },
        amt: { Cash: `The customer keeps ${pct}% of ${$(gross)} and pays the rest.`, [AR]: `The receivable was recorded at the full ${$(gross)}, and all of it is settled.`, [D]: `The discount is ${pct}% of ${$(gross)}.` } },
      netEarly: { lines: [{ acct: "Cash", dr: net }, { acct: AR, cr: net }], good: "The customer paid exactly what the net method recorded, so there is nothing else to explain.",
        mistakes: [{ lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: gross }], msg: `The customer paid in time, so cash is less than ${$(gross)}. The receivable was also recorded net.` },
          { lines: [{ acct: "Cash", dr: net }, { acct: D, dr: disc }, { acct: AR, cr: gross }], msg: `That's the gross method. Here the receivable is only ${$(net)}, so there's no discount to record.` }],
        why: { ...noInt, [S]: "The sale is already recorded.", [D]: `The receivable is already ${$(net)}, so there's no discount to record now.`, [F]: "The customer paid in time, so nothing was forfeited." },
        amt: { Cash: `The customer keeps ${pct}% of ${$(gross)} and pays the rest.`, [AR]: `Under the net method the receivable is ${$(net)}.` } },
      grossLate: { lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: gross }], good: `The discount period is over. The customer pays the full ${$(gross)}, which is what the books show.`,
        mistakes: [{ lines: [{ acct: "Cash", dr: net }, { acct: D, dr: disc }, { acct: AR, cr: gross }], msg: `Check the date. The customer paid on day ${late}, after the ${days}-day discount period ended.` },
          { lines: [{ acct: "Cash", dr: net }, { acct: AR, cr: net }], msg: `Check the date. The customer paid on day ${late}, too late for the discount.` },
          { lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: net }, { acct: F, cr: disc }], msg: `That's the net method. Here the receivable is already ${$(gross)}, so nothing extra came in.` }],
        why: { ...noInt, [S]: "The sale is already recorded.", [D]: "The customer paid too late to get a discount.", [F]: "Only the net method uses this account. Here the receivable is already at the full price." },
        amt: { Cash: `The customer paid late, so the full ${$(gross)} is due.`, [AR]: `The receivable was recorded at ${$(gross)}.` } },
      netLate: { lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: net }, { acct: F, cr: disc }], good: `You expected ${$(net)} and received ${$(gross)}. The extra ${$(disc)} is income from the forfeited discount.`,
        mistakes: [{ lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: gross }], msg: `The receivable is only ${$(net)} under the net method. You can't take more than that out of it.` },
          { lines: [{ acct: "Cash", dr: net }, { acct: AR, cr: net }], msg: `Check the date. The customer paid on day ${late}, too late for the discount, so the full price is due.` },
          { lines: [{ acct: "Cash", dr: gross }, { acct: AR, cr: net }, { acct: S, cr: disc }], msg: "Close. The extra isn't from a new sale. It has its own account." }],
        why: { ...ownInt, [S]: "The sale is already recorded. Any extra money has its own account.", [D]: "The customer didn't get a discount. They lost it." },
        missing: { [F]: `The customer paid ${$(gross)}, but the receivable was only ${$(net)}. What is the extra?` },
        amt: { Cash: `The customer paid late, so the full ${$(gross)} is due.`, [AR]: `Under the net method the receivable is ${$(net)}.`, [F]: `The forfeited discount is ${pct}% of ${$(gross)}.` } }
    };
    // Reasons that are the same in every sale entry and in every payment entry
    Object.entries(p.entries).forEach(([k, e]) => {
      const sale = /Sale$/.test(k);
      e.side = sale ? { [AR]: "The customer now owes you money, so debit Accounts Receivable.", [S]: "A sale increases revenue, so credit it." }
        : { Cash: "Cash came in, so debit it.", [AR]: "The customer no longer owes you, so credit Accounts Receivable.", [D]: "Sales Discounts reduces revenue, so debit it.", [F]: "The extra money is income, so credit it." };
      e.missing = { ...(sale ? { [AR]: "The customer hasn't paid yet. Record what they owe you.", [S]: "You made a sale. Record the revenue." } : { Cash: "The customer paid. Record the cash.", [AR]: "The customer has settled the bill. Take the receivable off the books." }), ...e.missing };
    });
    return p;
  }
  // n: days after the sale
  function gradeDay(p, n) {
    if (n === p.days) return { ok: true, msg: `Right. Day 1 is the day after the sale, so ${p.dates.last} is day ${p.days}. A payment on that day still gets the discount.` };
    if (n === 0) return { ok: false, msg: "That's the day of the sale. The customer gets more time than that." };
    if (n === p.days - 1) return { ok: false, msg: "Very close. The day of the sale is day 0, so start counting the next day." };
    if (n === p.due) return { ok: false, msg: `That's when the full amount is due. The discount ends after ${p.days} days.` };
    return { ok: false, msg: `That's day ${n}. In ${p.pct}/${p.days}, the ${p.pct} is the percent off and the ${p.days} is how many days the discount lasts.` };
  }
  const api = { build, gradeDay, date, ACCOUNTS, DAY };
  if (typeof module !== "undefined") module.exports = api; else root.Discounts = api;
})(typeof window !== "undefined" ? window : globalThis);
