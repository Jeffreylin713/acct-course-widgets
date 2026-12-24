/* Problems and grading for "Perpetual and periodic inventory systems" (type: E8-4).
   Cost of goods sold is always derived from the other amounts, so both systems must agree. */
(function (root) {
  const { rng, money } = typeof require !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const ACCOUNTS = ["Inventory", "Purchases", "Freight-In", "Purchase Returns", "Cost of Goods Sold",
    "Cash", "Accounts Receivable", "Accounts Payable", "Sales Revenue", "Delivery Expense"];
  const CLOSE = ["Cost of Goods Sold", "Inventory", "Purchases", "Freight-In", "Purchase Returns", "Accounts Payable"];
  const PERIODIC_ONLY = ["Purchases", "Freight-In", "Purchase Returns"];
  const COMPANIES = [["Ridgeline Outfitters", "camping gear"], ["Harbor Street Books", "books"], ["Maple & Main Kitchen", "cookware"],
    ["Blue Heron Bikes", "bicycles"], ["Pinnacle Sporting Goods", "sports equipment"], ["Cedar Creek Furniture", "furniture"],
    ["Lakeside Garden Supply", "garden tools"], ["Northgate Toys", "toys"]];

  function build(round) {
    const r = rng(round * 7 + 804), [company, goods] = r.pick(COMPANIES);
    let a;
    do {
      const beg = r.step(15000, 60000, 1000), purchases = r.step(110000, 400000, 5000);
      const freight = r.step(4000, 18000, 500), returns = r.step(5000, 24000, 500), end = r.step(15000, 60000, 1000);
      const cogs = beg + purchases + freight - returns - end;
      const sales = Math.round(cogs * r.int(140, 190) / 100 / 1000) * 1000;
      a = { beg, purchases, freight, returns, end, cogs, sales };
    } while (new Set(Object.values(a).concat(Math.abs(a.end - a.beg))).size < 8 || a.beg === a.end);
    const year = r.int(2026, 2029), m = money;
    const e = (dr, cr, amt) => ({ dr, cr, amt }), none = { none: true };
    const steps = [
      { id: "purchase", title: "Buy the goods", text: `During the year, ${company} bought ${goods} on account for ${m(a.purchases)}.`,
        perpetual: e("Inventory", "Accounts Payable", a.purchases), periodic: e("Purchases", "Accounts Payable", a.purchases),
        hint: "Both systems owe the supplier the same amount. The question is where the cost goes: straight into Inventory, or into a temporary account until year-end." },
      { id: "freight", title: "Pay the freight", text: `The company paid ${m(a.freight)} cash to have the goods shipped in.`,
        perpetual: e("Inventory", "Cash", a.freight), periodic: e("Freight-In", "Cash", a.freight),
        hint: "Freight on goods coming in is part of what the inventory cost. It isn't a selling expense." },
      { id: "return", title: "Send some back", text: `Some goods arrived damaged. The company returned them to the supplier for ${m(a.returns)} credit on its account.`,
        perpetual: e("Accounts Payable", "Inventory", a.returns), periodic: e("Accounts Payable", "Purchase Returns", a.returns),
        hint: "The company owes the supplier less. Then ask which account each system used when it bought the goods." },
      { id: "sale", title: "Make the sales", text: `Sales for the year came to ${m(a.sales)}, all on account. Record the revenue side only.`,
        perpetual: e("Accounts Receivable", "Sales Revenue", a.sales), periodic: e("Accounts Receivable", "Sales Revenue", a.sales),
        hint: "Customers now owe the company money. The inventory system doesn't change how revenue is recorded." },
      { id: "cost", title: "Cost of those sales", text: `The perpetual records show that the goods sold had cost ${m(a.cogs)}. What does each system record at the time of sale?`,
        perpetual: e("Cost of Goods Sold", "Inventory", a.cogs), periodic: none,
        hint: "One system tracks cost with every sale. The other waits for the year-end count." },
      { id: "yearend", title: "Year-end count", text: `On December 31, the count shows ${m(a.end)} of inventory on hand. The year began with ${m(a.beg)}.`,
        perpetual: none, periodic: { close: true },
        hint: `In the periodic system, close Purchases, Freight-In and Purchase Returns to zero. Take out beginning inventory, put in ending inventory, and Cost of Goods Sold is whatever makes the entry balance.` }
    ];
    return { round, company, goods, year, a, steps };
  }
  // The full periodic year-end entry: [account, debit, credit]
  const closing = a => [["Cost of Goods Sold", a.cogs, 0], ["Inventory", a.end, a.beg], ["Purchases", 0, a.purchases],
    ["Freight-In", 0, a.freight], ["Purchase Returns", a.returns, 0], ["Accounts Payable", 0, 0]];

  const WHY = {
    purchase: { perpetual: "Inventory goes up the moment the goods arrive.", periodic: "The cost waits in Purchases until year-end." },
    freight: { perpetual: "Freight in is part of the cost of the goods, so it goes into Inventory.", periodic: "Freight in is a product cost too, but it waits in its own account." },
    return: { perpetual: "The goods left, so Inventory goes down.", periodic: "Purchase Returns builds up as an offset to Purchases." },
    sale: { perpetual: "Revenue is recorded the same way in both systems.", periodic: "Revenue is recorded the same way in both systems." },
    cost: { perpetual: "Each sale moves its cost from Inventory to Cost of Goods Sold.", periodic: "No entry. The periodic system doesn't know the cost of the sale until it counts at year-end." },
    yearend: { perpetual: "No entry. The count agrees with the balance already in Inventory.", periodic: "The entry clears the temporary accounts, updates Inventory, and the balancing amount is Cost of Goods Sold." }
  };
  // x: {none, dr, cr, amt}
  function grade(step, sys, x) {
    const ans = step[sys], why = WHY[step.id][sys], no = msg => ({ ok: false, msg });
    if (!x.none && !x.dr && !x.cr && x.amt === null) return { ok: false, blank: true, msg: "Pick a debit and a credit account and enter the amount, or choose No entry needed." };
    if (ans.none) {
      if (x.none) return { ok: true, msg: why };
      return no(step.id === "cost" ? "The periodic system doesn't track cost sale by sale. Would it know this number yet?"
        : "The perpetual Inventory account was updated all year. Compare its balance with the count.");
    }
    if (x.none) return no(step.id === "cost" ? "The perpetual system records cost with every sale. Goods just left the shelf."
      : ans.close ? "Look at the periodic ledger. The temporary accounts still hold balances, and Inventory still shows the beginning amount."
      : "Something changed here, so this system does need an entry.");
    if (!x.dr || !x.cr || x.amt === null) return { ok: false, blank: true, msg: !x.dr ? "Pick the account to debit." : !x.cr ? "Pick the account to credit." : "Enter the amount as a number, like 12,000." };
    const used = [x.dr, x.cr];
    if (x.dr === x.cr) return no("The debit and the credit are the same account, so nothing would change.");
    if (step.id === "sale" && used.some(n => n === "Inventory" || n === "Cost of Goods Sold")) return no("That's the cost side of the sale, which is the next event. Here, record only what customers owe and the revenue earned.");
    if (step.id === "sale" && used.includes("Delivery Expense")) return no("Nothing was shipped or paid for in this event. Record what customers owe and the revenue earned.");
    if (used.includes("Delivery Expense")) return no(step.id === "cost" ? "Delivery Expense is for shipping goods out. This event is about what the goods themselves cost."
      : step.id === "return" ? "Delivery Expense is for shipping goods to customers. These goods went back to the supplier." : "Delivery Expense is for shipping goods out to customers. These goods were coming in.");
    if (step.id === "sale" && used.some(n => PERIODIC_ONLY.includes(n))) return no(`${used.find(n => PERIODIC_ONLY.includes(n))} is about buying goods. This event is about selling them.`);
    if (sys === "perpetual" && used.some(n => PERIODIC_ONLY.includes(n))) return no(`${used.find(n => PERIODIC_ONLY.includes(n))} is a periodic-system account. A perpetual system updates Inventory directly.`);
    if (sys === "periodic" && used.includes("Inventory")) return no("The periodic system leaves Inventory alone until the year-end count. Use a temporary account.");
    if (x.dr === ans.cr && x.cr === ans.dr) return no("Right accounts, wrong sides. Swap the debit and the credit.");
    if (x.dr !== ans.dr && x.cr !== ans.cr) return no("Neither account fits this event yet. Ask what went up and what went down.");
    if (x.dr === ans.dr && ans.cr === "Accounts Payable" && x.cr === "Cash") return no("The goods were bought on account, so no cash has been paid yet.");
    if (x.dr === ans.dr && ans.cr === "Cash" && x.cr === "Accounts Payable") return no("The freight was paid in cash, so nothing is owed for it.");
    if (x.cr === ans.cr && ans.dr === "Accounts Receivable" && x.dr === "Cash") return no("The sales were on account, so the cash hasn't come in yet.");
    if (x.dr !== ans.dr) return no(`The credit to ${x.cr} is right. Look again at the debit.`);
    if (x.cr !== ans.cr) return no(`The debit to ${x.dr} is right. Look again at the credit.`);
    if (Math.abs(x.amt - ans.amt) > 0.005) return no("Right accounts. Check the amount against the description.");
    return { ok: true, msg: why };
  }
  // cells: {account: [debit, credit]}, numbers, 0 when empty. Inventory may be shown gross or net.
  function gradeClose(a, cells) {
    const get = n => cells[n] || [0, 0], near = (x, y) => Math.abs(x - y) < 0.005;
    if (CLOSE.every(n => !get(n)[0] && !get(n)[1])) return { ok: false, blank: true, msg: "Enter amounts in the debit and credit columns. Leave an account empty if it isn't part of the entry.", bad: [] };
    const bad = [], msgs = {};
    const fail = (n, m) => { bad.push(n); msgs[n] = m; };
    const [id, ic] = get("Inventory"), net = a.end - a.beg;
    const invOk = (near(id, a.end) && near(ic, a.beg)) || (net > 0 ? near(id, net) && !ic : near(ic, -net) && !id);
    if (!invOk) fail("Inventory", near(id, a.beg) && near(ic, a.end) ? "Inventory is backwards. Credit out the beginning balance and debit in the ending count."
      : near(id, a.end) && !ic ? "You added the ending count, but the beginning balance is still in Inventory. Credit it out."
      : near(ic, a.beg) && !id ? "You took out the beginning balance. Now debit Inventory for the ending count."
      : (near(id, Math.abs(net)) && !ic) || (near(ic, Math.abs(net)) && !id) ? `Inventory went from ${money(a.beg)} to ${money(a.end)}. Check which direction that is.`
      : `Take Inventory from ${money(a.beg)} to ${money(a.end)}: credit the whole beginning balance and debit the whole ending count.`);
    [["Purchases", a.purchases, 1], ["Freight-In", a.freight, 1], ["Purchase Returns", a.returns, 0]].forEach(([n, v, side]) => {
      const g = get(n);
      if (near(g[side], v) && !g[1 - side]) return;
      fail(n, near(g[1 - side], v) && !g[side] ? `${n} has a ${side ? "debit" : "credit"} balance, so close it with a ${side ? "credit" : "debit"}.`
        : !g[0] && !g[1] ? `${n} still has a balance. It must be zero before the new year starts.` : `Check the amount for ${n}. Close its whole balance.`);
    });
    const ap = get("Accounts Payable");
    if (ap[0] || ap[1]) fail("Accounts Payable", "Accounts Payable is what the company owes. It isn't closed at year-end.");
    const c = get("Cost of Goods Sold");
    if (!near(c[0], a.cogs) || c[1]) fail("Cost of Goods Sold", near(c[1], a.cogs) && !c[0] ? "Cost of Goods Sold is an expense. It belongs on the debit side."
      : near(c[0], a.cogs - a.freight) ? "Cost of Goods Sold is missing the freight in."
      : near(c[0], a.purchases + a.freight - a.returns) ? "That's the net cost of this year's purchases. Cost of Goods Sold also depends on beginning and ending inventory."
      : near(c[0], a.cogs + a.returns) ? "Cost of Goods Sold hasn't been reduced for the returns."
      : "Cost of Goods Sold is the amount that makes debits equal credits once the other lines are right.");
    if (!bad.length) return { ok: true, msg: WHY.yearend.periodic, bad };
    const first = ["Inventory", "Purchases", "Freight-In", "Purchase Returns", "Accounts Payable", "Cost of Goods Sold"].find(n => bad.includes(n));
    return { ok: false, msg: msgs[first], bad };
  }
  const api = { build, grade, gradeClose, closing, ACCOUNTS, CLOSE };
  if (typeof module !== "undefined") module.exports = api; else root.Systems = api;
})(typeof window !== "undefined" ? window : globalThis);
