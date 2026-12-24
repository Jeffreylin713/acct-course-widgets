/* Problems and grading for "Inventory cost flow: FIFO, LIFO, and average cost" (types: E8-13 periodic, E8-14 perpetual).
   Money is kept in whole cents and averages in tenths of a cent. A draw is kept only when
   every average used to cost a sale comes out exactly, so no answer depends on rounding. */
(function (root) {
  const { rng, num, money } = typeof require !== "undefined" ? require("../../assets/exercise.js") : root.Exercise;
  const SYSTEMS = ["periodic", "perpetual"], METHODS = ["fifo", "lifo", "average"];
  const NAME = { periodic: "Periodic", perpetual: "Perpetual", fifo: "FIFO", lifo: "LIFO", average: "Average cost" };
  const FIRMS = [["Osage Trail Supply", "water bottles", 520], ["Delta Lighting", "lamps", 1840], ["Copper Kettle Imports", "tea sets", 1260],
    ["Summit Audio", "headphones", 2450], ["Prairie Pet Company", "dog beds", 1520], ["Ironwood Tools", "hand drills", 3180],
    ["Quill & Paper", "notebooks", 380], ["Bayou Home Goods", "blankets", 960]];
  const MONTHS = [["March", "Mar", 31], ["May", "May", 31], ["June", "Jun", 30], ["August", "Aug", 31], ["September", "Sep", 30], ["October", "Oct", 31]];
  const PATTERNS = ["PSPSP", "PSPSP", "PSPS", "PPSPS", "PSPPS", "SPSP"];

  const layersOf = ev => ev.filter(e => e.type !== "sell");
  const salesOf = ev => ev.filter(e => e.type === "sell");

  // Units taken from each layer. One column per sale (perpetual) or one for the month (periodic).
  function allocate(events, sys, method) {
    const layers = layersOf(events), left = layers.map(l => l.units);
    const take = (need, limit) => {
      const col = layers.map(() => 0), order = layers.map((_, i) => i).filter(i => i < limit);
      if (method === "lifo") order.reverse();
      for (const i of order) { const n = Math.min(left[i], need); col[i] = n; left[i] -= n; need -= n; }
      return need > 0 ? null : col;
    };
    const cols = [];
    if (sys === "periodic") cols.push(take(salesOf(events).reduce((t, s) => t + s.units, 0), layers.length));
    else { let seen = 0; for (const e of events) if (e.type === "sell") cols.push(take(e.units, seen)); else seen++; }
    return cols.includes(null) ? null : { cols, left };
  }
  // Moving average, one row per event. avg is in tenths of a cent.
  function moving(events) {
    let units = 0, cents = 0, avg = 0;
    return events.map(e => {
      const before = { units, cents };
      if (e.type === "sell") { const cost = avg * e.units / 10; units -= e.units; cents -= cost; return { e, before, avg, cost, units, cents }; }
      units += e.units; cents += e.units * e.cents; avg = cents * 10 / units;
      return { e, before, avg, units, cents };
    });
  }
  const available = ev => layersOf(ev).reduce((t, l) => ({ units: t.units + l.units, cents: t.cents + l.units * l.cents }), { units: 0, cents: 0 });
  // {ei, cogs} in dollars
  function solve(events, sys, method) {
    const ga = available(events);
    let ei;
    if (method === "average") {
      if (sys === "perpetual") ei = moving(events).pop().cents;
      else ei = ga.cents / ga.units * (ga.units - salesOf(events).reduce((t, s) => t + s.units, 0));
    } else ei = allocate(events, sys, method).left.reduce((t, n, i) => t + n * layersOf(events)[i].cents, 0);
    ei = Math.round(ei * 1e4) / 1e4;
    return { ei: ei / 100, cogs: (ga.cents - ei) / 100 };
  }
  const all = ev => Object.fromEntries(SYSTEMS.map(s => [s, Object.fromEntries(METHODS.map(m => [m, solve(ev, s, m)]))]));

  function good(events) {
    let on = 0;
    for (const e of events) { on += e.type === "sell" ? -e.units : e.units; if (on <= 0) return false; }
    const ga = available(events);
    if (ga.cents * 10 % ga.units) return false;
    const mv = moving(events);
    for (let i = 0; i < mv.length; i++) if (mv[i].e.type === "sell" && !Number.isInteger(mv[i].avg)) return false;
    for (const m of ["fifo", "lifo"]) if (!allocate(events, "perpetual", m).cols.some(c => c.filter(Boolean).length > 1)) return false;
    const r = all(events), list = [r.periodic.fifo, r.periodic.lifo, r.perpetual.lifo, r.periodic.average, r.perpetual.average];
    if (list.some(x => !Number.isInteger(x.ei) || !Number.isInteger(x.cogs))) return false;
    const v = list.map(x => x.ei).concat(list.map(x => x.cogs)).sort((a, b) => a - b);
    return v.every((x, i) => !i || x - v[i - 1] > 10);    // every method gives a clearly different answer
  }
  const comboOf = round => { const r = rng(round * 11 + 813), i = r.int(0, 5); return { sys: SYSTEMS[i % 2], method: METHODS[i >> 1] }; };

  function build(round) {
    const { sys, method } = comboOf(round), r = rng(round * 13 + 814);
    const [company, item, base] = r.pick(FIRMS), [month, mon, last] = r.pick(MONTHS), rising = r.chance(0.75);
    let events;
    do {
      const pat = r.pick(PATTERNS), days = [];
      while (days.length < pat.length) { const d = r.int(3, last - 2); if (days.every(x => Math.abs(x - d) > 1)) days.push(d); }
      days.sort((a, b) => a - b);
      let cents = base;
      events = [{ type: "beg", day: 1, units: r.step(1000, 5000, 500), cents }];
      [...pat].forEach((c, i) => {
        if (c === "P") { cents += (rising ? 1 : -1) * r.step(10, Math.max(20, Math.round(base * 0.06 / 10) * 10), 10); events.push({ type: "buy", day: days[i], units: r.step(2000, 9000, 500), cents }); }
        else events.push({ type: "sell", day: days[i], units: r.step(1500, 9000, 500), cents: Math.round(base * r.int(17, 22) / 10 / 50) * 50 });
      });
    } while (!good(events));
    events.forEach(e => { e.label = `${mon} ${e.day}`; });
    const ga = available(events), sold = salesOf(events).reduce((t, s) => t + s.units, 0);
    return { round, sys, method, company, item, month, end: `${mon} ${last}`, rising, events, layers: layersOf(events), sales: salesOf(events),
      ga: { units: ga.units, cost: ga.cents / 100 }, sold, left: ga.units - sold, results: all(events), ans: solve(events, sys, method),
      alloc: method === "average" ? null : allocate(events, sys, method), moving: moving(events) };
  }

  /* ---------- grading ---------- */
  const near = (a, b, tol) => a !== null && Math.abs(a - b) <= tol;
  function gradeAvailable(P, units, cost) {
    if (units === null || cost === null) return { blank: true, msg: "Enter both the units and the cost as numbers." };
    const u = near(units, P.ga.units, 0.005), c = near(cost, P.ga.cost, 1), beg = P.events[0];
    if (u && c) return { ok: true, u, c, msg: `${num(P.ga.units)} units that cost ${money(P.ga.cost)}. Every one of them ends up either sold or still on hand.` };
    const msg = near(units, P.ga.cost, 1) && near(cost, P.ga.units, 0.005) ? "You have the units and the cost switched." : !u ? (near(units, P.ga.units - beg.units, 0.005) ? "You left out the units on hand at the start of the month."
        : near(units, P.left, 0.005) ? "That's what is left after the sales. Goods available counts everything before sales."
        : near(units, P.ga.units + P.sold, 0.005) ? "The sales are in your total. Add only what the company had and bought."
        : "Add the beginning units and every purchase. Leave the sales out.")
      : near(cost, P.ga.cost - beg.units * beg.cents / 100, 1) ? "You left out the cost of the beginning inventory."
      : "Units are right. For the cost, multiply units by unit cost for the beginning inventory and each purchase, then add.";
    return { ok: false, u, c, msg };
  }
  // cols: student's units, same shape as P.alloc.cols
  function gradeLayers(P, cols) {
    const { sys, method, layers, sales } = P, want = P.alloc.cols;
    if (cols.every(c => c.every(n => n === 0))) return { blank: true, msg: "Enter how many units come out of each layer. Leave a layer empty if nothing comes from it." };
    if (cols[0].every((n, j) => n === P.alloc.left[j]) && cols[0].some((n, j) => n !== want[0][j]) && cols.slice(1).every(c => c.every(n => !n)))
      return { ok: false, col: 0, msg: "Those are the units left on hand. This table asks for the units that were sold." };
    const left = layers.map(l => l.units);
    for (let k = 0; k < want.length; k++) {
      const c = cols[k], w = want[k], need = sys === "periodic" ? P.sold : sales[k].units, name = sys === "periodic" ? `${P.month} sales` : `the ${sales[k].label} sale`;
      const no = (msg, i) => ({ ok: false, col: k, layer: i, msg });
      if (sys === "perpetual") {
        const late = c.findIndex((n, i) => n > 0 && layers[i].day > sales[k].day);
        if (late >= 0) return no(`The ${layers[late].label} purchase hadn't arrived yet on ${sales[k].label}. A perpetual system can only use what was on hand that day.`, late);
      }
      const over = c.findIndex((n, i) => n > left[i]);
      if (over >= 0) return no(left[over] === 0 ? `The ${layers[over].label} layer is already used up by then.` : `The ${layers[over].label} layer only has ${num(left[over])} units${left[over] < layers[over].units ? " left by then" : ""}.`, over);
      const sum = c.reduce((a, b) => a + b, 0);
      if (sum !== need) return no(`You assigned ${num(sum)} units to ${name}, but ${num(need)} were sold.`);
      const i = c.findIndex((n, j) => n !== w[j]);
      if (i >= 0) {
        const order = layers.map((_, j) => j); if (method === "lifo") order.reverse();
        const first = order.find(j => c[j] < w[j]);
        const extra = method === "lifo" && sys === "periodic" && layers[first].day > sales[sales.length - 1].day
          ? " A periodic system does this once at month-end, so even purchases after the last sale count." : "";
        return no(method === "fifo" ? `FIFO uses the oldest cost first. The ${layers[first].label} layer still has units you could use.${extra}`
          : `LIFO uses the newest cost first. The ${layers[first].label} layer still has units you could use.${extra}`, first);
      }
      c.forEach((n, j) => { left[j] -= n; });
    }
    return { ok: true, msg: method === "fifo" ? "Oldest costs went out first. Now price the units." : sys === "periodic" ? "Newest costs of the whole month went out first. Now price the units." : "Each sale used the newest costs on hand that day. Now price the units." };
  }
  const avgText = mills => "$" + (mills / 1000).toFixed(mills % 10 ? 3 : 2);
  // An average cost per unit, in dollars. pool = layers that went into it (for the unweighted mistake)
  // slips: [wrong value, message] pairs for mistakes specific to this row
  function gradeAverage(v, mills, pool, slips = []) {
    if (v === null) return { blank: true, msg: "Enter the average cost per unit, like 5.545." };
    const a = mills / 1000;
    if (near(v, a, 0.00051)) return { ok: true, msg: `The average is ${avgText(mills)} per unit.` };
    if (near(v, a, 0.0051)) return { ok: false, msg: "Very close, but you rounded. Keep three decimals. The averages here come out exactly." };
    const slip = slips.find(s => near(v, s[0], 0.0051)); if (slip) return { ok: false, msg: slip[1] };
    const plain = pool.reduce((t, c) => t + c, 0) / pool.length / 100;
    if (near(v, plain, 0.0051)) return { ok: false, msg: "You averaged the prices without weighting them. Divide total cost by total units." };
    if ([0, 1].some(d => near(v, Number(a.toFixed(d)), 1e-9))) return { ok: false, msg: "You rounded too much. Keep three decimals. The averages here come out exactly." };
    return { ok: false, msg: "Divide the total cost of the goods on hand by the number of units on hand." };
  }
  // before: averages used earlier in the month; latest: cents per unit on the most recent purchase
  function gradeSaleCost(v, row, before = [], latest = null) {
    if (v === null) return { blank: true, msg: "Enter the cost of this sale as a number." };
    if (near(v, row.cost / 100, 1)) return { ok: true, msg: `${num(row.e.units)} units at ${avgText(row.avg)} cost ${money(row.cost / 100)}.` };
    if (near(v, row.e.units * row.e.cents / 100, 1)) return { ok: false, msg: "That's sales revenue. Use the average cost, not the selling price." };
    if (near(v, row.cents / 100, 1)) return { ok: false, msg: "That's the cost of what stayed on hand. This row asks for what was sold." };
    if ([1, 2].some(d => near(v, Number((row.avg / 1000).toFixed(d)) * row.e.units, 0.02))) return { ok: false, msg: `You used a rounded average. Use all three decimals: ${avgText(row.avg)}.` };
    if (near(v, row.e.units, 0.005)) return { ok: false, msg: "Those are the units. Multiply them by the average cost." };
    if (before.some(a => near(v, a * row.e.units / 1000, 1))) return { ok: false, msg: "You used an average from before the last purchase. Use the newest one." };
    if (latest !== null && near(v, latest * row.e.units / 100, 1)) return { ok: false, msg: "You priced the sale at the latest purchase price. Use the average cost of everything on hand." };
    return { ok: false, msg: "Multiply the units sold by the current average cost." };
  }
  function gradeFinal(P, ei, cogs) {
    if (ei === null || cogs === null) return { blank: true, msg: "Enter both amounts as numbers." };
    const e = near(ei, P.ans.ei, 1), c = near(cogs, P.ans.cogs, 1);
    if (e && c) return { ok: true, e, c, msg: `${money(P.ans.cogs)} sold + ${money(P.ans.ei)} on hand = ${money(P.ga.cost)} available. It ties out.` };
    const no = msg => ({ ok: false, e, c, msg });
    if (near(ei, P.ans.cogs, 1) && near(cogs, P.ans.ei, 1)) return no("You have the two amounts switched. Ending inventory is what's still on hand.");
    if (near(ei, P.left, 0.005) || near(cogs, P.sold, 0.005)) return no("Those are units, not dollars. Multiply units by their cost.");
    if (near(cogs, P.sales.reduce((t, s) => t + s.units * s.cents / 100, 0), 1)) return no("That's sales revenue. Cost of goods sold uses unit costs, not selling prices.");
    for (const m of METHODS) for (const s of SYSTEMS) {
      const x = P.results[s][m];
      const E = !e && near(ei, x.ei, 1), G = !c && near(cogs, x.cogs, 1); if (!E && !G) continue;
      const what = E && G ? "Those are the amounts" : E ? `${c ? "Cost of goods sold is right, but that" : "That"} ending inventory is the amount` : `${e ? "Ending inventory is right, but that" : "That"} cost of goods sold is the amount`, low = k => k === "average" ? "average cost" : NAME[k];
      return no(m === "fifo" ? `${what} FIFO gives. This round uses ${low(P.method)}.` : `${what} ${NAME[s].toLowerCase()} ${low(m)} gives. This round is ${NAME[P.sys].toLowerCase()} ${low(P.method)}.`);
    }
    if (e || c) return no(`${e ? "Ending inventory" : "Cost of goods sold"} is right. The two amounts must add up to ${money(P.ga.cost)}.`);
    return no(P.method === "average" ? (P.sys === "periodic" ? "Multiply the units left by the average cost, then do the same for the units sold." : "Cost of goods sold is the sum of the sale costs above. Ending inventory is the last running balance.")
      : "Multiply the units in each layer by that layer's own unit cost, then add.");
  }
  const api = { build, comboOf, allocate, moving, solve, gradeAvailable, gradeLayers, gradeAverage, gradeSaleCost, gradeFinal, avgText, SYSTEMS, METHODS, NAME };
  if (typeof module !== "undefined") module.exports = api; else root.CostFlow = api;
})(typeof window !== "undefined" ? window : globalThis);
