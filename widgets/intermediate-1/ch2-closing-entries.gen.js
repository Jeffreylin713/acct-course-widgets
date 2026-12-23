/* Problem generator for "Closing the books". build(round) returns a partial
   adjusted trial balance and every answer the page checks. */
(function (root) {
  const X = typeof module !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const $ = X.money;
  const COMPANIES = ["Cedar Point Electronics", "Lakeshore Paper Goods", "Ironwood Hardware", "Summit Trail Apparel", "Magnolia Kitchenware", "Granite Falls Audio", "Clearwater Pet Supply", "Fox Hollow Books", "Red Canyon Sports", "Willow Bend Lighting"];
  const PERMANENT = [
    ["Cash", "dr", "an asset"], ["Accounts receivable", "dr", "an asset"], ["Prepaid insurance", "dr", "an asset"], ["Inventory", "dr", "an asset"],
    ["Accumulated depreciation", "cr", "a contra asset"], ["Salaries payable", "cr", "a liability"], ["Interest payable", "cr", "a liability"], ["Deferred rent revenue", "cr", "a liability"]
  ];

  function attempt(r, loss) {
    const sales = r.step(300000, 900000, 5000);
    const rows = [{ name: "Sales revenue", side: "cr", type: "revenue", amt: sales }];
    r.shuffle(["Interest revenue", "Rent revenue"]).slice(0, r.int(1, 2))
      .forEach(n => rows.push({ name: n, side: "cr", type: "revenue", amt: r.step(2000, 24000, 500) }));
    rows.push({ name: "Cost of goods sold", side: "dr", type: "expense", amt: Math.round(sales * r.int(45, 65) / 100 / 1000) * 1000 });
    rows.push({ name: "Salaries expense", side: "dr", type: "expense", amt: r.step(sales * 0.12, sales * (loss ? 0.36 : 0.2), 1000) });
    const small = { "Rent expense": [12000, 40000], "Depreciation expense": [10000, 45000], "Interest expense": [2000, 15000], "Insurance expense": [3000, 15000], "Utilities expense": [4000, 18000], "Advertising expense": [5000, 30000] };
    r.shuffle(Object.keys(small)).slice(0, r.int(3, 5))
      .forEach(n => rows.push({ name: n, side: "dr", type: "expense", amt: r.step(small[n][0], small[n][1], 500) }));
    const sum = t => rows.filter(x => x.type === t).reduce((s, x) => s + x.amt, 0);
    return { rows, revenue: sum("revenue"), expense: sum("expense") };
  }

  function build(round) {
    const r = X.rng(round), loss = r.chance(0.25);
    let p;
    do { p = attempt(r, loss); p.income = p.revenue - p.expense; } while (loss ? p.income > -3000 : p.income < 5000);
    // Beginning retained earnings always stays positive after a loss.
    const beginning = r.step(40000, 200000, 1000) + (loss ? Math.ceil(-p.income / 1000) * 1000 : 0);
    const permanent = r.shuffle(PERMANENT).slice(0, 3)
      .map(([name, side, what]) => ({ name, side, what, type: "permanent", amt: r.step(4000, 60000, 500) }));
    const pos = r.int(0, 1) ? permanent : permanent.slice().reverse();
    return {
      company: r.pick(COMPANIES), year: r.int(2026, 2030), beginning,
      rows: pos.filter(x => x.side === "dr").concat(pos.filter(x => x.side === "cr"), p.rows),
      revenue: p.revenue, expense: p.expense, income: p.income, ending: beginning + p.income
    };
  }

  // action: "dr" (debit it to close), "cr" (credit it to close), "open" (leave it alone)
  const rightAction = row => row.type === "permanent" ? "open" : row.type === "revenue" ? "dr" : "cr";

  function gradeRow(row, action) {
    const right = rightAction(row), ok = action === right, bal = row.side === "cr" ? "credit" : "debit";
    let msg;
    if (row.type === "permanent") msg = ok
      ? `Right. This is ${row.what}, a balance sheet account. Its balance carries into next year.`
      : `${row.name} is ${row.what}, so it's a permanent account. Closing entries only reset revenues and expenses.`;
    else if (ok) msg = `Right. It has a ${bal} balance of ${$(row.amt)}, so ${row.side === "cr" ? "debiting" : "crediting"} that amount brings it to zero.`;
    else if (action === "open") msg = `${row.name} is a temporary account. It measures this year only, so it has to start next year at zero.`;
    else msg = `Wrong direction. ${row.name} already has a ${bal} balance. Another ${bal} would double it to ${$(row.amt * 2)} instead of bringing it to zero.`;
    return { ok, msg };
  }

  const api = { build, gradeRow, rightAction };
  if (typeof module !== "undefined") module.exports = api; else root.Closing = api;
})(typeof window !== "undefined" ? window : globalThis);
