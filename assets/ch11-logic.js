/* Chapter 11 problems. solve*() turns the facts of a problem into every answer;
   the matching generator only picks facts, and keeps the ones whose answers are whole numbers.
   Checked by tests/ch11.test.js. */
(function (root) {
  "use strict";
  const rng = (typeof module !== "undefined" ? require("./exercise.js") : root.Exercise).rng;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const firstOf = (m, y) => `${MONTHS[m - 1]} 1, ${y}`;
  const endOf = (m, y) => `${MONTHS[m - 1]} ${new Date(y, m, 0).getDate()}, ${y}`;
  const whole = (...v) => v.every(Number.isInteger);
  // Draws facts until make() returns a problem. Each make() returns null when the numbers don't work out.
  function draw(seed, make) {
    const r = rng(seed);
    for (let k = 0; k < 20000; k++) { const p = make(r); if (p) return p; }
    throw new Error("No problem found for round " + seed);
  }

  /* ---------- E11-11: update depreciation, then sell ----------
     buy and sell happen on the first of a month: {m, y} */
  function solveSale(f) {
    const perYear = (f.cost - f.residual) / f.life, perMonth = perYear / 12;
    const strip = [];
    for (let y = f.buy.y; y <= f.sell.y; y++) {
      const from = y === f.buy.y ? f.buy.m : 1, to = y === f.sell.y ? f.sell.m : 13;
      strip.push({ year: y, from, months: to - from, dep: perMonth * (to - from) });
    }
    const update = strip[strip.length - 1].dep, accum = strip.reduce((t, s) => t + s.dep, 0), book = f.cost - accum;
    return { ...f, perYear, perMonth, strip, update, accum, prior: accum - update, book, results: f.prices.map(p => ({ price: p, gain: p - book })) };
  }
  const SALE_STORIES = [
    ["Pine Bluff Produce", "refrigerated delivery truck", "Delivery Truck"], ["Ozark Print Works", "digital printing press", "Printing Press"],
    ["Delta Crane Services", "mobile crane", "Crane"], ["Maumelle Dairy", "bottling machine", "Bottling Machine"], ["River Market Bakery", "commercial oven line", "Oven"]];
  const sale = seed => draw(seed, r => {
    const life = r.pick([5, 6, 8, 10]), perMonth = r.step(300, 2500, 100), residual = r.step(4000, 40000, 1000);
    const y = r.int(2021, 2024), sellYear = Math.min(y + r.int(3, 5), 2029);
    const [company, thing, account] = r.pick(SALE_STORIES);
    const f = { company, thing, account, life, residual, cost: residual + perMonth * 12 * life, buy: { m: r.pick([3, 4, 5, 7, 9, 10, 11]), y }, sell: { m: r.pick([2, 3, 4, 5, 6, 8, 9, 10, 11]), y: sellYear }, prices: [0, 0] };
    const s = solveSale(f), used = (sellYear - y) * 12 + f.sell.m - f.buy.m;
    if (used > life * 12 - 9 || residual > f.cost * .35 || residual < f.cost * .05 || f.cost % 1000) return null;
    const step = 500, cut = r.step(2000, Math.max(2000, s.book * .3), step), add = r.step(2000, Math.max(2000, s.book * .3), step);
    f.prices = r.shuffle([s.book - cut, s.book + add]);
    if (f.prices.some(p => p <= 0 || p >= f.cost)) return null;
    return solveSale(f);
  });

  /* ---------- E11-23: change in estimate ---------- */
  function solveEstimate(f) {
    const oldDep = (f.cost - f.residual) / f.life, accum = oldDep * f.used, book = f.cost - accum, left = f.newLife - f.used, base = book - f.newResidual;
    return { ...f, changeYear: f.year + f.used, oldDep, accum, book, left, base, newDep: base / left };
  }
  const EST_STORIES = [["Hillcrest Design Studio", "large-format plotter"], ["Conway Dental Group", "digital imaging system"], ["Quapaw Analytics", "server cluster"], ["Buffalo River Outfitters", "fleet of rental vans"], ["Argenta Coffee Roasters", "roasting machine"]];
  const estimate = seed => draw(seed, r => {
    const life = r.pick([5, 6, 8, 10]), used = r.int(2, 4), newLife = r.pick([4, 5, 6, 7, 8, 9, 10, 12]);
    const residual = r.step(2000, 12000, 500), newResidual = r.step(0, 20000, 500), oldDep = r.step(3000, 15000, 100);
    const [company, thing] = r.pick(EST_STORIES);
    const p = solveEstimate({ company, thing, life, used, newLife, residual, newResidual, cost: residual + oldDep * life, year: r.int(2022, 2025) });
    // Kept longer, an asset is worth less at the end. Kept for a shorter time, it is worth more.
    if ((newLife > life) === (newResidual > residual)) return null;
    if (used > life - 2 || p.left < 2 || newLife === life || residual === newResidual || p.cost % 500 || p.cost < 25000) return null;
    if (p.base <= 0 || !whole(p.newDep) || p.newDep % 10 || Math.abs(p.newDep - oldDep) < 200) return null;
    return p;
  });

  /* ---------- E11-27: recoverability first, then the loss ----------
     Amounts are tenths of a million, so every step is whole-number math. */
  function solveImpair(c) {
    const recoverable = c.cash >= c.book, loss = recoverable ? 0 : Math.max(0, c.book - c.fair);
    return { ...c, recoverable, loss, after: c.book - loss, kind: !recoverable ? "loss" : c.fair < c.book ? "trap" : "fine" };
  }
  const IMP_STORIES = [["Magnolia Table", "restaurants", ["Downtown", "Airport", "Lakeside", "University", "Riverfront", "Old Mill"]],
    ["Natural State Cinemas", "movie theaters", ["Eastgate", "Main Street", "Heights", "Lakewood", "Park Plaza", "Summit"]],
    ["Bluebird Fitness", "gyms", ["Midtown", "Westside", "Northshore", "Station", "Chenal", "Garden"]]];
  const impair = seed => draw(seed, r => {
    const [company, noun, places] = r.pick(IMP_STORIES), names = r.shuffle(places);
    const kinds = r.shuffle(["loss", "trap", "fine", r.pick(["loss", "trap"])]);
    const cases = kinds.map((kind, k) => {
      const book = r.int(30, 95); let cash, fair;
      if (kind === "loss") { cash = r.int(Math.ceil(book * .5), book - 3); fair = r.int(Math.ceil(cash * .6), cash - 2); }
      if (kind === "trap") { cash = r.int(book + 2, Math.ceil(book * 1.25)); fair = r.int(Math.ceil(book * .65), book - 4); }
      if (kind === "fine") { fair = r.int(book + 2, Math.ceil(book * 1.2)); cash = r.int(fair + 3, Math.ceil(fair * 1.3) + 3); }
      return solveImpair({ name: names[k], count: r.int(2, 5), book, cash, fair });
    });
    if (cases.some((c, k) => c.kind !== kinds[k]) || new Set(cases.map(c => c.book)).size < 4) return null;
    return { company, noun, year: r.int(2026, 2029), cases, total: cases.reduce((t, c) => t + c.loss, 0) };
  });

  /* ---------- E11-33: goodwill, millions of dollars ---------- */
  function solveGoodwill(f) {
    const net = f.assets - f.liabilities, goodwill = f.price - net, gap = f.book - f.fair;
    const loss = Math.min(Math.max(0, gap), goodwill);
    return { ...f, net, goodwill, gap, loss, left: goodwill - loss, implied: Math.max(0, goodwill - (f.fair - f.fairNet)), kind: gap <= 0 ? "none" : gap > goodwill ? "capped" : "loss" };
  }
  const GW_STORIES = [["Cardinal Holdings", "Birch Medical"], ["Ridgeline Corporation", "Saline Software"], ["Summit Foods", "Prairie Snacks"], ["Union Logistics", "Cache River Freight"], ["Beacon Group", "Maple Home Goods"]];
  const goodwill = seed => draw(seed, r => {
    const [buyer, target] = r.pick(GW_STORIES), kind = r.pick(["loss", "loss", "loss", "none", "capped"]);
    const net = r.step(150, 600, 2), gw = r.step(24, 110, 2), liabilities = r.step(60, 260, 5), price = net + gw;
    const book = price + r.pick([-1, 1]) * r.int(3, 18);           // carrying amount moves a little after the purchase
    const gap = kind === "loss" ? r.int(5, Math.floor(gw * .7)) : kind === "none" ? -r.int(4, 40) : gw + r.int(4, 25);
    const fair = book - gap, fairNet = fair - r.int(3, Math.max(4, Math.floor(gw * .8)));
    const p = solveGoodwill({ buyer, target, price, assets: net + liabilities, liabilities, fair, fairNet, book, month: r.int(2, 9), day: r.int(2, 27), year: r.int(2026, 2029) });
    // Keep the outdated "implied goodwill" answer different from the right one.
    if (p.kind !== kind || p.implied === p.loss || Math.abs(p.price - p.assets) === p.goodwill || new Set([fair, fairNet, book, price]).size < 4) return null;
    return p;
  });

  /* ---------- P11-9: the PP&E section, three machines, a sale and a revision ----------
     Machines: a is revised, b is sold at the end of month sell.m, c just carries on. */
  function solvePpe(f) {
    const year = f.year, machines = f.machines.map(m => {
      const perYear = (m.cost - m.residual) / m.life, months = (year - m.buy.y) * 12 + 13 - m.buy.m;
      return { ...m, perYear, months, accum: perYear * months / 12 };
    });
    const [a, b, c] = machines, accum = a.accum + b.accum + c.accum, cost = a.cost + b.cost + c.cost;
    const upd = b.perYear * f.sellMonth / 12, bAccum = b.accum + upd, bBook = b.cost - bAccum;
    const usedA = a.months / 12, leftA = f.newLife - usedA, bookA = a.cost - a.accum, depA = (bookA - f.newResidual) / leftA;
    const bYears = year - f.building.year + 1, bldDep = f.building.accum / bYears, depEquip = depA + c.perYear;
    const end = { equipCost: a.cost + c.cost, equipAccum: a.accum + c.accum + depEquip, bldAccum: f.building.accum + bldDep };
    const net = f.land + f.building.cost - f.building.accum + cost - accum;
    return { ...f, next: year + 1, machines, accum, cost, net, upd, bAccum, bBook, gain: f.price - bBook, usedA, leftA, bookA, depA, bYears, bldDep,
      bldLife: (f.building.cost - f.building.residual) / bldDep, depEquip, depTotal: depEquip + bldDep,
      end: { ...end, net: f.land + f.building.cost - end.bldAccum + end.equipCost - end.equipAccum } };
  }
  const PPE_STORIES = ["Arkansas Valley Millwork", "Petit Jean Packaging", "Dogwood Plastics", "Sylamore Tools", "Ouachita Paper Goods"];
  const ppe = seed => draw(seed, r => {
    const year = r.int(2025, 2028), mach = (life, perMonth, residual, buy) => ({ life, residual, cost: residual + perMonth * 12 * life, buy });
    const lifeA = r.pick([8, 10, 12]), usedA = r.int(2, 4), newLife = r.pick([5, 6, 7, 8, 9].filter(n => n > usedA + 1 && n !== lifeA));
    const machines = [
      mach(lifeA, r.step(300, 900, 25), r.step(3000, 9000, 1000), { m: 1, y: year - usedA + 1 }),
      mach(r.pick([6, 8, 10]), r.step(400, 1000, 50), r.step(4000, 10000, 1000), { m: r.pick([4, 7, 10]), y: year - r.int(1, 2) }),
      mach(r.pick([5, 6, 8, 9]), r.step(200, 600, 50), r.step(2000, 6000, 1000), { m: r.pick([8, 9, 10, 11]), y: year })];
    const bldLife = r.pick([20, 25, 30, 40]), bldDep = r.step(12000, 45000, 1000), res = r.step(20000, 60000, 10000), bYears = r.int(4, 8);
    const building = { cost: res + bldLife * bldDep, residual: res, accum: bldDep * bYears, year: year - bYears + 1 };
    if (machines.some(m => m.cost % 100 || m.residual > m.cost * .2) || building.cost % 10000 || building.cost > 1500000) return null;
    const f = { company: r.pick(PPE_STORIES), year, land: r.step(80000, 240000, 10000), building, machines, sellMonth: r.pick([2, 3, 4, 5, 8, 9]), price: 0, newLife, newResidual: 0 };
    const s = solvePpe(f);
    if (!whole(s.depA) || s.depA === s.machines[0].perYear) return null;
    f.price = Math.round((s.bBook + r.pick([-1, 1]) * r.step(2000, 12000, 500)) / 100) * 100;
    if (f.price === s.bBook || f.price >= machines[1].cost) return null;
    if (Math.abs(machines[1].cost - f.price - Math.abs(f.price - s.bBook)) <= 1) return null; // comparing with cost must not give the right gain
    return solvePpe(f);
  });

  /* ---------- journal entries: lines may come in any order ----------
     want: [{account, side, amount}]; got: [{account, dr, cr}] with null for empty boxes */
  function checkEntry(got, want, tol = 1) {
    const sum = k => got.reduce((t, l) => t + (l[k] || 0), 0), seen = new Set();
    const lines = got.map(l => {
      if (!l.account && l.dr === null && l.cr === null) return { blank: true, msg: "This line is empty." };
      if (!l.account) return { blank: true, msg: "Choose an account." };
      if (l.dr === null && l.cr === null) return { blank: true, msg: `Enter an amount for ${l.account}.` };
      if (l.dr !== null && l.cr !== null) return { msg: "Use the debit box or the credit box, not both." };
      const w = want.find(x => x.account === l.account);
      if (!w) return { msg: `${l.account} isn't part of this entry.` };
      if (seen.has(l.account)) return { msg: `${l.account} is already on another line.` };
      seen.add(l.account);
      const side = l.dr !== null ? "dr" : "cr", amount = l.dr !== null ? l.dr : l.cr;
      if (side !== w.side) return { msg: `${l.account} is on the wrong side.` };
      if (Math.abs(amount - w.amount) > tol) return { msg: `The amount for ${l.account} is off.` };
      return { ok: true };
    });
    const dr = sum("dr"), cr = sum("cr");
    return { lines, dr, cr, ok: lines.length === want.length && lines.every(l => l.ok) && Math.abs(dr - cr) < .005 };
  }

  const api = { MONTHS, firstOf, endOf, solveSale, sale, solveEstimate, estimate, solveImpair, impair, solveGoodwill, goodwill, solvePpe, ppe, checkEntry };
  if (typeof module !== "undefined") module.exports = api; else root.Ch11Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
