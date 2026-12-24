/* Problem generator for "Variable consideration: expected value" (variable consideration, expected value).
   build(round) returns the story, every answer, and every message the page shows. */
(function (root) {
  const node = typeof module !== "undefined";
  const X = node ? require("../../assets/exercise.js") : root.Exercise;
  const $ = X.money;
  const WORD = { 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 12: "twelve" };
  const ORD = { 3: "third", 4: "fourth", 5: "fifth", 6: "sixth", 7: "seventh", 8: "eighth", 9: "ninth" };
  const THEMES = [
    { company: "Larkspur Strategy", client: "Taco Verde", work: "redesign the menu and pricing of Taco Verde, a restaurant chain", goal: "Taco Verde's sales reach a target" },
    { company: "Beacon Search Partners", client: "Oakline Furniture", work: "rebuild the online store of Oakline Furniture", goal: "Oakline's online orders reach a target" },
    { company: "Greenway Energy Advisors", client: "Pinecrest Schools", work: "cut energy use across the Pinecrest school buildings", goal: "Pinecrest's energy savings reach a target" },
    { company: "Clarity Call Coaching", client: "Riverbend Insurance", work: "train the call center staff of Riverbend Insurance", goal: "Riverbend's customer ratings reach a target" },
    { company: "Fleetwise Consulting", client: "Hillside Dairy", work: "replan the delivery routes of Hillside Dairy", goal: "Hillside's on-time deliveries reach a target" }
  ];
  const CASH = "Cash", BR = "Bonus Receivable", DEF = "Deferred Revenue", REV = "Service Revenue";
  const ACCOUNTS = [CASH, BR, DEF, REV];

  function numbers(r) {
    const n = r.pick([6, 8, 10, 12]), k = r.int(2, Math.min(9, n) - 2), fee = r.step(15000, 90000, 5000);
    const up = r.step(6000, 60000, 1000), back = r.chance(0.7) ? up : r.step(6000, 60000, 1000);
    const p1 = r.step(60, 90, 10); let p2; do { p2 = r.step(60, 90, 10); } while (p2 === p1);
    const ev = p => (p * up - (100 - p) * back) / 100;
    return { n, k, fee, up, back, p1, p2, v1: ev(p1), v2: ev(p2) };
  }
  // The expected bonus must stay positive (so it's a receivable, not a refund owed) and split evenly by month.
  // Different steps must give different numbers. Otherwise a wrong method can land on the right answer,
  // or a mistake can match two explanations. For the same reason the change never comes exactly halfway.
  const distinct = q => {
    const c = q.k / q.n, a = [q.v1, q.v2, q.v1 / q.n, q.v2 / q.n, q.v1 * c, q.v2 * c, q.p1 * q.up / 100, q.p2 * q.up / 100, Math.abs(q.v2 - q.v1), Math.abs(q.v2 - q.v1) * c, Math.abs(q.v2 - q.v1) / q.n].map(Math.round);
    return new Set(a).size === a.length && q.k * 2 !== q.n;
  };
  const good = q => distinct(q) && [q.v1, q.v2].every(v => v >= q.n * 100 && v % (q.n * 10) === 0) && q.up <= q.fee * q.n * 0.15 && q.back <= q.fee * q.n * 0.15;

  function build(round) {
    const r = X.rng(round), t = r.pick(THEMES);
    let q; do { q = numbers(r); } while (!good(q));
    const { n, k, fee, up, back, p1, p2, v1, v2 } = q, earned = r.chance(0.6), left = n - k;
    const fixed = fee * n, hi = fixed + up, lo = fixed - back, tp1 = fixed + v1, tp2 = fixed + v2;
    const m1 = v1 / n, m2 = v2 / n, before = m1 * k, target = m2 * k, chg = target - before;
    const def = "Deferred Revenue is for cash received before the work is done. Here each month is paid as it's worked.";
    const other = p => 100 - p;
    const expected = (p, tp, label, was) => ({
      id: "tp", label, ans: tp,
      wrong: (was ? [[was, "That's the old estimate. Use the new chance."]] : []).concat([[(p * lo + other(p) * hi) / 100, "The two chances are swapped. The bigger price goes with the chance of the bonus."],
        [fixed + p * up / 100, `You counted only the good outcome. There's also a ${other(p)}% chance of the refund.`],
        [p * hi / 100, `You counted only the outcome with the bonus. Add ${other(p)}% × ${$(lo)}.`], [tp - fixed, `That's only the expected bonus. Add the ${n} monthly payments.`],
        [lo, "That's the worst case. Weight both outcomes by their chances."], [tp / n, `That's one month. This box is the price for all ${n} months.`],
        [hi, "That's the best case. Weight both outcomes by their chances."], [fixed, "That's the monthly payments alone. The expected price also has a share of the bonus and the refund."], [(hi + lo) / 2, `That's the simple average. Weight the two prices ${p}/${other(p)}.`]]),
      hint: `Multiply each price by its chance, then add: ${p}% × ${$(hi)} + ${other(p)}% × ${$(lo)}.`
    });
    const net = (c, b) => ({ [CASH]: c, [BR]: b, [REV]: -(c + b) });

    const s1 = { title: "Set the price", when: "Start of the contract", text: `The company sees a <strong>${p1}%</strong> chance of the bonus and a ${other(p1)}% chance of the refund.`, phases: [
      { type: "fields", ask: "What could the whole contract pay?", fields: [
        { id: "hi", label: "Total with the bonus", ans: hi, wrong: [[lo, "That's the total with the refund. Add the bonus instead."], [fixed, "That's the monthly payments alone. Add the bonus."], [fee + up, `The client pays ${$(fee)} every month for ${n} months.`]], hint: `Start with ${n} payments of ${$(fee)}, then add the bonus.` },
        { id: "lo", label: "Total with the refund", ans: lo, wrong: [[hi, "That's the total with the bonus. Take off the refund instead."], [fixed, "That's the monthly payments alone. Take off the refund."], [fixed + back, "A refund goes back to the client, so subtract it."]], hint: `Start with ${n} payments of ${$(fee)}, then take off the refund.` }],
        why: `${n} × ${$(fee)} = ${$(fixed)}. Then add ${$(up)} or take off ${$(back)}.` },
      { type: "fields", ask: "What does the company expect?", fields: [expected(p1, tp1, "Expected transaction price"),
        { id: "m", label: "Revenue per month", note: `Spread evenly over ${n} months`, ans: tp1 / n, wrong: [[fee, "That's the cash each month. Spread the whole expected price, with the bonus part."], [hi / n, "That spreads the best case. Spread the expected price."], [m1, `That's only the bonus part. The ${$(fee)} of cash is revenue too.`], [fee + v1, `That puts the whole expected bonus into one month. Spread it over ${n} months.`]], hint: `Divide the expected price by ${n} months.` }],
        why: `${p1}% × ${$(hi)} + ${other(p1)}% × ${$(lo)} = ${$(tp1)}. Then ${$(tp1)} ÷ ${n} = ${$(tp1 / n)} a month. That's ${$(fee)} of cash plus ${$(m1)} of expected bonus.` }] };

    const monthly = (p, m, tp, extra) => ({
      type: "entry", ask: "Record one month", accounts: ACCOUNTS, ans: net(fee, m),
      wrong: [{ net: net(fee, 0), msg: "The cash is right. The revenue each month also has a share of the expected bonus." },
        { net: net(fee, up / n), msg: `That's a share of the full ${$(up)} bonus. Use the expected amount.` },
        { net: net(fee, p * up / 100 / n), msg: `You counted only the ${p}% chance of the bonus. The expected amount also takes off the ${other(p)}% chance of the refund.` },
        { net: net(fee * n, v1 === m * n ? v1 : v2), msg: `That's all ${n} months at once. Record one month.` }].concat(extra || []),
      hints: { [CASH]: `Cash each month is the ${$(fee)} payment.`, [BR]: `The monthly bonus part is the expected bonus, ${$(tp - fixed)}, divided by ${n} months.`, [DEF]: def, [REV]: `Revenue is one month of the expected price: ${$(tp)} ÷ ${n}.` },
      why: `Cash ${$(fee)} plus expected bonus ${$(m)} makes ${$(fee + m)} of revenue.`
    });
    const s2 = { title: `Months 1 to ${k}`, when: "Same entry each month", text: `The company finishes a month of work and collects ${$(fee)}. This entry repeats for the first ${WORD[k]} months.`,
      phases: [monthly(p1, m1, tp1, [{ net: net(fee, v1), msg: `That's the expected bonus for the whole contract. One month gets 1/${n} of it.` }])] };

    const gap = Math.abs(chg), drop = chg < 0;
    const s3 = { title: "The estimate changes", when: `Start of month ${k + 1}`, text: `At the start of the ${ORD[k + 1]} month, the company changes the chance of the bonus from ${p1}% to <strong>${p2}%</strong>.`, phases: [
      { type: "fields", ask: "Work out the new balance", fields: [expected(p2, tp2, "New expected price", tp1),
        { id: "was", label: `${BR} now`, note: `Recorded over ${WORD[k]} months`, ans: before, wrong: [[m1, `That's one month. The company recorded it ${k === 2 ? "twice" : WORD[k] + " times"}.`], [v1, `That's all ${n} months. Only ${k} are recorded so far.`]], hint: `${k} months at ${$(m1)} each.` },
        { id: "to", label: `${BR} should be`, note: "Under the new estimate", ans: target, wrong: [[v2, `That's the new expected bonus for all ${n} months. Only ${k} are done.`], [m2, `That's one month under the new estimate. ${k} months are done.`], [before, "That's the balance under the old estimate."]], hint: `Take the new expected bonus, ${$(v2)}, divide by ${n}, and multiply by the ${k} months done.` }],
        why: `${p2}% × ${$(hi)} + ${other(p2)}% × ${$(lo)} = ${$(tp2)}, so the expected bonus is now ${$(v2)}. The balance has to go from ${$(before)} to ${$(target)}, ${drop ? "down" : "up"} ${$(gap)}.` },
      { type: "entry", ask: "Record the catch-up", accounts: ACCOUNTS, ans: { [BR]: chg, [REV]: -chg },
        wrong: [{ net: { [BR]: -chg, [REV]: chg }, msg: drop ? `The chance went down, so ${BR} and revenue both come down.` : `The chance went up, so ${BR} and revenue both go up.` },
          { net: { [BR]: v2 - v1, [REV]: v1 - v2 }, msg: `That's the change for all ${n} months. Catch up only the ${k} months already recorded.` },
          { net: { [BR]: m2 - m1, [REV]: m1 - m2 }, msg: `That's the change for one month. ${k} months need fixing.` },
          { net: { [BR]: (m2 - m1) * left, [REV]: (m1 - m2) * left }, msg: `That's the change for the ${left} months still to come. Catch up the ${k} months already recorded.` },
          { net: { [BR]: target, [REV]: -target }, msg: `${$(target)} is where the balance should end up. Record only the change to get there.` }],
        hints: { [CASH]: "No cash moves when an estimate changes.", [DEF]: def, [BR]: `Move ${BR} from ${$(before)} to ${$(target)}.`, [REV]: "Revenue changes by the same amount as the receivable." },
        why: `${BR} goes from ${$(before)} to ${$(target)}, so revenue is ${drop ? "reduced" : "increased"} by ${$(gap)} in month ${k + 1}. Earlier months aren't restated.` }] };

    const s4 = { title: `Months ${k + 1} to ${n}`, when: "Same entry each month", text: `The new estimate stays at ${p2}%. This entry repeats for the last ${WORD[left]} months.`,
      phases: [monthly(p2, m2, tp2, [{ net: net(fee, m1), msg: "That's the old monthly amount. Use the new expected price." }, { net: net(fee, v2), msg: `That's the expected bonus for the whole contract. One month gets 1/${n} of it.` }])] };

    const end = earned
      ? { ans: { [CASH]: up, [BR]: -v2, [REV]: -(up - v2) },
          wrong: [{ net: { [CASH]: up, [REV]: -up }, msg: `${$(v2)} of this bonus is already in revenue and sitting in ${BR}. Collect that first. Only the rest is new revenue.` },
            { net: { [CASH]: up, [BR]: -up }, msg: `${BR} only holds ${$(v2)}. The rest of the cash is new revenue.` },
            { net: { [CASH]: up, [BR]: -v1, [REV]: -(up - v1) }, msg: `${$(v1)} was the first estimate. ${BR} ended at ${$(v2)}.` },
            { net: { [CASH]: -back, [BR]: -v2, [REV]: back + v2 }, msg: "The target was met, so the company collects the bonus. There's no refund." }],
          why: `The bonus is ${$(up)}. ${$(v2)} was already recorded as expected, so the other ${$(up - v2)} is revenue now.`,
          hints: { [CASH]: `The client pays the ${$(up)} bonus.`, [BR]: `Clear the ${$(v2)} in ${BR}.`, [DEF]: "Nothing was paid in advance.", [REV]: "Revenue is the part of the bonus that wasn't recorded yet." } }
      : { ans: { [CASH]: -back, [BR]: -v2, [REV]: back + v2 },
          wrong: [{ net: { [CASH]: -back, [REV]: back }, msg: `The refund is right. But ${$(v2)} is still in ${BR}, and that bonus isn't coming.` },
            { net: { [BR]: -v2, [REV]: v2 }, msg: `The receivable is cleared. The company also has to pay the ${$(back)} refund.` },
            { net: { [CASH]: -back, [BR]: -v1, [REV]: back + v1 }, msg: `${$(v1)} was the first estimate. ${BR} ended at ${$(v2)}.` },
            { net: { [CASH]: up, [BR]: -v2, [REV]: -(up - v2) }, msg: "The target was missed, so there's no bonus. The company pays the refund." }],
          why: `Revenue comes down by the ${$(back)} refund and by the ${$(v2)} of bonus that was expected but never came.`,
          hints: { [CASH]: `The company pays the ${$(back)} refund, so cash goes out.`, [BR]: `Clear the ${$(v2)} in ${BR}.`, [DEF]: "Nothing was paid in advance.", [REV]: "Reduce revenue by the refund plus the bonus that never came." } };
    const c0 = earned ? up : -back;
    end.wrong.push({ net: { [CASH]: c0 + fee, [BR]: -v2, [REV]: -(c0 + fee - v2) }, msg: `All ${n} monthly payments are already recorded. Only the ${earned ? "bonus" : "refund"} is left.` },
      { net: { [CASH]: fixed + c0, [REV]: -(fixed + c0) }, msg: `That's the whole contract. The ${n} monthly payments are already recorded, so only the ${earned ? "bonus" : "refund"} is left.` });
    const s5 = { title: "The result", when: `After month ${n}`, text: `The target was <strong>${earned ? "met" : "missed"}</strong>. ${earned ? `${t.client} pays the ${$(up)} bonus.` : `The company refunds ${$(back)} to ${t.client}.`} All ${n} monthly payments are already recorded.`,
      phases: [{ type: "entry", ask: earned ? "Record the bonus payment" : "Record the refund", accounts: ACCOUNTS, ...end }] };

    return { ...t, ...q, earned, fixed, hi, lo, tp1, tp2, m1, m2, before, target, chg, final: earned ? hi : lo, steps: [s1, s2, s3, s4, s5],
      posts: [{ net: net(fee, m1), times: k }, { net: { [BR]: chg, [REV]: -chg } }, { net: net(fee, m2), times: left }, { net: end.ans }],
      story: `<strong>${t.company}</strong> signs ${n === 8 ? "an" : "a"} ${WORD[n]}-month contract to ${t.work}. ${t.client} pays ${$(fee)} at the end of each month. If ${t.goal} by the end, the company gets ${up === back ? "an extra" : "a bonus of"} ${$(up)}${up === back ? " bonus" : ""}. If not, it refunds ${$(back)}. The work is one performance obligation, spread evenly over the contract. The company prices the contract at its <strong>expected value</strong>.` };
  }
  const api = { build, ACCOUNTS };
  if (node) module.exports = api; else root.ExpectedValue = api;
})(typeof window !== "undefined" ? window : globalThis);
