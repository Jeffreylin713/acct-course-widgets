/* Problem generator for "Build it over three years" (long-term contract, $ in millions).
   build(round) returns the cost data and every answer, for revenue over time and at completion.
   Revenue to date is always a whole number. The estimated total cost always stays below the
   price, so the contract as a whole never expects a loss (that needs a different rule). */
(function (root) {
  const node = typeof module !== "undefined";
  const X = node ? require("../../assets/exercise.js") : root.Exercise;
  const n$ = n => (n < 0 ? "\u2212" : "") + "$" + X.num(n) + " million";
  const PROJECTS = [
    ["Kestrel Construction", "a baseball stadium", "Tulsa"], ["Ridgeline Builders", "a suspension bridge", "Chattanooga"], ["Harborview Contractors", "a cruise terminal", "Mobile"],
    ["Stonegate Builders", "a children's hospital", "Omaha"], ["Meridian Civil Works", "a light rail line", "Boise"], ["Bluewater Construction", "an aquarium", "Duluth"], ["Ironbridge Contractors", "a concert hall", "Knoxville"]
  ];
  const gcd = (a, b) => b ? gcd(b, a % b) : a;

  function attempt(r) {
    const price = r.step(60, 400, 10);
    const e1 = r.step(price * 0.6, price * 0.9, 5);
    const e2 = r.chance(0.2) ? e1 : r.step(price * 0.6, price * 0.95, 5);
    // Cost to date must make price × cost ÷ estimate a whole number.
    const pick = (e, lo, hi) => { const u = e / gcd(price, e), a = Math.ceil(e * lo / u), b = Math.floor(e * hi / u); return a > b ? null : r.int(a, b) * u; };
    const c1 = pick(e1, 0.15, 0.45), c2 = pick(e2, 0.5, 0.88);
    if (c1 === null || c2 === null) return null;
    const total = r.chance(0.5) ? e2 : e2 + r.step(-15, 15, 5);
    return { price, est: [e1, e2, total], cum: [c1, c2, total] };
  }
  function solve(q) {
    const rev = q.cum.map((c, i) => Math.round(q.price * c / q.est[i])), d = a => a.map((x, i) => x - (i ? a[i - 1] : 0));
    const revYear = d(rev), cost = d(q.cum);
    return { ...q, rev, revYear, cost, etc: q.est.map((e, i) => e - q.cum[i]), pct: q.cum.map((c, i) => c / q.est[i] * 100), gp: revYear.map((x, i) => x - cost[i]) };
  }
  function build(round) {
    const r = X.rng(round), lossYear = r.chance(0.2);      // one year shows a loss after costs jump
    let q, s;
    do { q = attempt(r); s = q && solve(q); }
    while (!s || s.price - s.est[2] < 5 || s.est[2] > s.price * 0.95 || s.cost.some(c => c < 5) || s.revYear.some(v => v < 5) || s.gp.some(g => g === 0) || s.etc[0] === s.cum[0] || s.etc[1] === s.cum[0] || s.etc[1] === s.cum[1] || s.gp.some(g => g < 0) !== lossYear);
    const [company, what, city] = r.pick(PROJECTS), year = r.int(2026, 2029), years = [year, year + 1, year + 2];
    const { price, est, cum, rev, revYear, cost, etc, pct, gp } = s, profit = price - est[2];
    const show = p => (Math.round(p * 10) / 10).toFixed(Number.isInteger(Math.round(p * 1e6) / 1e6) ? 0 : 1) + "%";

    // What a student gets by rounding the percentage too early: 66.7% used as 67% or 66%.
    const rounded = (i, less) => i === 2 || Number.isInteger(pct[i]) ? [] : [Math.round(pct[i]), Math.floor(pct[i]), Math.floor(pct[i] * 10) / 10]
      .flatMap(p => [price * p / 100 - less, Math.round(price * p / 100) - less])
      .map(v => [v, "Close. This looks like a rounded percentage. Divide cost to date by estimated total cost and multiply by the price in one step."]);
    const over = years.map((y, i) => {
      const f = [];
      if (i) f.push({ id: "cum", label: "Cost to date", ans: cum[i], wrong: [[cost[i], `That's ${y} alone. Add the earlier costs.`], [est[i], "That includes costs that haven't happened yet."]], hint: `Add up the costs from ${years[0]} through ${y}.` });
      if (i < 2) f.push({ id: "est", label: "Estimated total cost", ans: est[i],
        wrong: [[etc[i], "That's only the cost still to come. Add the cost to date."], [cost[i] + etc[i], `You left out the costs from ${years[0]}. Use cost to date plus cost still to come.`], [cum[i], "That's cost to date. Add the cost still to come."]].concat(i ? [[est[0], `That's last year's estimate. Update it with the ${y} numbers.`]] : []), hint: "Cost to date plus estimated cost to complete." });
      if (i < 2 && est[2] !== est[i]) f[f.length - 1].wrong.push([est[2], `That's what the project cost in the end. At the end of ${y} nobody knows that yet. Use that year's estimate.`]);
      if (i < 2) f[f.length - 1].wrong.push([price, "That's the contract price. Add up costs instead."]);
      f.push({ id: "pct", label: "Percent complete", unit: "%", ans: pct[i], tol: i < 2 && !Number.isInteger(pct[i]) ? 0.5 : 0, ok: i < 2 && !Number.isInteger(Math.round(pct[i] * 1e6) / 1e5) ? `Right, about ${show(pct[i])}. Keep the decimals for the next line.` : "",
        wrong: i === 2 ? [] : [[cum[i] / etc[i] * 100, "You divided by the cost still to come. Divide by the estimated total cost."], [cum[i] / price * 100, "You divided by the contract price. Percent complete compares cost with cost."],
          [est[i] / cum[i] * 100, "That's upside down. Cost to date goes on top."], [etc[i] / est[i] * 100, "That's the share still to do. Use cost to date."], [cost[i] / est[i] * 100, `That uses ${y}'s cost alone. Use cost to date.`]],
        hint: i === 2 ? "The project is finished, so it's 100% complete." : "Cost to date divided by estimated total cost." });
      if (i) f.push({ id: "rev", label: "Revenue to date", ans: rev[i], tol: i < 2 ? 0.25 : 0, wrong: [[price * cost[i] / est[i], `That's based on ${y}'s cost alone. Use percent complete to date.`], [(price - est[i]) * cum[i] / est[i], "That's a share of the expected profit. Apply the percentage to the price."]].concat(rounded(i, 0)), hint: `Percent complete times the ${n$(price)} price.` });
      f.push({ id: "ry", label: `Revenue in ${y}`, ans: revYear[i], tol: 0.25, wrong: (i ? [[rev[i], `That's revenue to date. Take off the ${n$(rev[i - 1])} recorded through ${years[i - 1]}.`], [rev[i] + rev[i - 1], "You added the earlier revenue. Subtract it, because it's already recorded."], [price * cost[i] / est[i], `That's ${y}'s cost alone as a percentage of the total. Use revenue to date minus earlier revenue.`], [rev[i] - revYear[i - 1], `Take off all revenue recorded through ${years[i - 1]}, not just that year's.`]] : [[price, "That's the whole price. Only part of the work is done."]]).filter(w => w[0] !== revYear[i]).concat(rounded(i, i ? rev[i - 1] : 0)), hint: i ? "Revenue to date minus revenue recorded in earlier years." : `Percent complete times the ${n$(price)} price.` });
      f.push({ id: "gp", label: `Gross profit in ${y}`, ans: gp[i], tol: 0.25, wrong: [[revYear[i] - cum[i], `Subtract only the ${y} cost, not cost to date.`], [rev[i] - cum[i], `That's gross profit to date. Use ${y}'s revenue and cost.`], [profit, "That's the profit on the whole contract."], [revYear[i], `That's the revenue. Subtract the ${n$(cost[i])} of cost.`], [revYear[i] + cost[i], "You added the cost. Subtract it."]].concat(rounded(i, (i ? rev[i - 1] : 0) + cost[i])), hint: `Revenue in ${y} minus the ${n$(cost[i])} of cost in ${y}.` });
      return f.map(x => x.unit ? x : { ...x, millions: true });
    });
    const early = "Nothing is recorded until the project is finished.";
    const done = {
      rev: years.map((y, i) => ({ id: "dr" + i, label: `Revenue in ${y}`, ans: i === 2 ? price : 0, wrong: i === 2 ? [[revYear[2], "That's the over-time answer. Here all the revenue comes at once."]] : [], hint: i === 2 ? "The project is finished, so the whole price is recorded now." : early })),
      gp: years.map((y, i) => ({ id: "dg" + i, label: `Gross profit in ${y}`, ans: i === 2 ? profit : 0, wrong: i === 2 ? [[price - cost[2], "Subtract the costs from all three years. They were held until now."], [gp[2], "That's the over-time answer. Here all the profit comes at once."]] : [], hint: i === 2 ? "Price minus the total cost of all three years." : early }))
    };
    const open = r.pick(["April", "May", "June"]), begin = r.pick(["February", "March", "June"]);
    Object.values(done).flat().forEach(f => { f.millions = true; });
    return { company, what, city, years, ...s, profit, over, done, lossYear, show,
      story: `In ${begin} ${years[0]}, <strong>${company}</strong> signs a contract to build ${what} in ${city} for <strong>${n$(price)}</strong>. It finishes in ${open} ${years[2]}. You keep the contract's books.` };
  }
  const api = { build, n$ };
  if (node) module.exports = api; else root.LongTerm = api;
})(typeof window !== "undefined" ? window : globalThis);
