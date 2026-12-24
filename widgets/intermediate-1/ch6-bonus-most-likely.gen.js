/* Problem generator for "Variable consideration: most likely amount" (variable consideration, most likely amount).
   build(round) returns the story, the three entries, and every message the page shows. */
(function (root) {
  const node = typeof module !== "undefined";
  const X = node ? require("../../assets/exercise.js") : root.Exercise;
  const $ = X.money;
  const THEMES = [
    { company: "Blue Heron Kayak Guides", client: "Lakeland Travel", work: "guides kayak trips that Lakeland Travel sells", unit: "trip day", judge: "Lakeland's customers rate the trips “outstanding” on average" },
    { company: "Copper Canyon Climbing", client: "Vista Adventures", work: "leads climbing days that Vista Adventures sells", unit: "climbing day", judge: "Vista's customers rate the climbs “outstanding” on average" },
    { company: "Bright Stage Audio", client: "Harbor Events", work: "runs sound for concerts that Harbor Events puts on", unit: "show day", judge: "Harbor's performers rate the sound “outstanding” on average" },
    { company: "Maple Street Catering", client: "Kingsley Conferences", work: "caters conferences that Kingsley hosts", unit: "event day", judge: "Kingsley's guests rate the food “outstanding” on average" },
    { company: "Northside Interpreters", client: "Summit Medical Group", work: "provides interpreters for Summit Medical Group's clinics", unit: "clinic day", judge: "Summit's patients rate the service “outstanding” on average" },
    { company: "Trailhead Photo Tours", client: "Prairie Getaways", work: "leads photo tours that Prairie Getaways sells", unit: "tour day", judge: "Prairie's customers rate the tours “outstanding” on average" }
  ];
  const MONTHS = [["March", 31, "April"], ["April", 30, "May"], ["May", 31, "June"], ["June", 30, "July"], ["July", 31, "August"], ["August", 31, "September"], ["September", 30, "October"], ["October", 31, "November"]];
  const AR = "Accounts Receivable", BR = "Bonus Receivable", REV = "Service Revenue", CASH = "Cash", DEF = "Deferred Revenue";
  const ACCOUNTS = [CASH, AR, BR, DEF, REV];

  function build(round) {
    const r = X.rng(round), t = r.pick(THEMES), [mon, last, next] = r.pick(MONTHS), year = r.int(2026, 2030);
    const rate = r.step(600, 2000, 100), bonus = r.step(50, Math.max(100, rate * 0.2), 25);
    const d1 = r.int(5, 12); let d2; do { d2 = r.int(5, 13); } while (d2 === d1);
    const low = () => r.step(10, 40, 10), high = () => r.step(60, 90, 10);
    // Never 50%: the most likely amount would have no clear answer.
    const path = r.pick(["up", "up", "up", "down", "down", "low", "high", "high"]);
    const p1 = path === "up" || path === "low" ? low() : high();
    let p2; do { p2 = path === "up" || path === "high" ? high() : low(); } while (p2 === p1);
    const earned = path === "low" ? true : r.chance(0.5);      // low and not earned would never touch the bonus
    const in1 = p1 > 50, in2 = p2 > 50, days = d1 + d2, all = days * bonus, u = t.unit, s = u + "s";
    const f1 = d1 * rate, f2 = d2 * rate, br1 = in1 ? d1 * bonus : 0, br2 = in2 ? all : 0, chg = br2 - br1;
    const settle = r.int(4, 9), cash = days * rate + (earned ? all : 0);
    const pct1 = p1 + "%", pct2 = p2 + "%";

    const choice = (p, inc) => ({
      type: "choice", ask: "Does the bonus count in the transaction price right now?",
      options: [
        { id: "in", label: "Yes, the full bonus", ok: inc, msg: inc ? `Right. Two outcomes are possible, and at ${p} getting the bonus is the more likely one. Count all of it.` : `At ${p}, getting no bonus is more likely than getting it. The most likely amount is $0.` },
        { id: "part", label: `${p} of the bonus`, ok: false, msg: "That's the expected value method. This company uses the most likely amount, so the bonus counts in full or not at all." },
        { id: "out", label: "No, leave it out", ok: !inc, msg: inc ? `At ${p}, getting the bonus is more likely than not getting it, so the most likely amount includes it.` : `Right. At ${p}, the single most likely outcome is no bonus, so count $0 of it.` }
      ]
    });
    const cash0 = `No cash yet. ${t.client} pays early in ${next}.`;
    const def = "Deferred Revenue is for cash received before the work is done. Here the work comes first.";

    const e1 = {
      type: "entry", ask: `Record the revenue for ${mon} 1 to 15`, accounts: ACCOUNTS,
      ans: { [AR]: f1, [BR]: br1, [REV]: -(f1 + br1) },
      wrong: [
        in1 ? { net: { [AR]: f1, [REV]: -f1 }, msg: `The regular pay is right. At ${pct1} the bonus is in the price too, so add ${d1} ${s} of it.` }
          : { net: { [AR]: f1, [BR]: d1 * bonus, [REV]: -(f1 + d1 * bonus) }, msg: `At ${pct1} the bonus isn't in the price yet, so nothing is recorded for it.` },
        { net: { [AR]: f1, [BR]: d1 * bonus * p1 / 100, [REV]: -(f1 + d1 * bonus * p1 / 100) }, msg: `That's ${pct1} of the bonus, which would be its expected value. The most likely amount is all or nothing.` },
        { net: { [AR]: f1 + br1, [REV]: -(f1 + br1) }, msg: `Revenue is right. Keep the bonus apart in ${BR}, because it still depends on the ratings.` }
      ],
      hints: { [CASH]: cash0, [DEF]: def, [AR]: `Accounts Receivable is the regular pay: ${d1} ${s} at ${$(rate)} each.`, [BR]: in1 ? `Bonus Receivable is ${d1} ${s} at ${$(bonus)} each.` : `At ${pct1} there's no bonus to record yet.`, [REV]: in1 ? "Revenue is the regular pay plus the bonus." : "Revenue is only the regular pay for the days worked." },
      why: in1 ? `${d1} ${s} × ${$(rate)} = ${$(f1)}, plus a likely bonus of ${d1} × ${$(bonus)} = ${$(br1)}.` : `${d1} ${s} × ${$(rate)} = ${$(f1)}. No bonus is recorded, because ${pct1} is below 50%.`
    };

    const wrong2 = [];
    const net2 = b => ({ [AR]: f2, [BR]: b, [REV]: -(f2 + b) });
    if (path === "up") {
      wrong2.push({ net: net2(d2 * bonus), msg: `You counted the bonus for the last ${d2} ${s} only. The new estimate covers the whole month, so catch up the first ${d1} too.` },
        { net: net2(d1 * bonus), msg: `You counted the bonus for the first ${d1} ${s} only. Nothing is recorded for the last ${d2} yet either, so record all ${days}.` },
        { net: net2(0), msg: `The bonus is now likely. Record it for all ${days} ${s} this month.` });
    } else if (path === "down") {
      wrong2.push({ net: net2(0), msg: `Right that no new bonus is recorded. But ${$(br1)} is still sitting in ${BR} from ${mon} 15, and it's no longer likely. Take it out.` },
        { net: net2(d2 * bonus), msg: `At ${pct2} the bonus is no longer in the price. Don't add more of it. Take out what you recorded on ${mon} 15.` },
        { net: net2(all), msg: `At ${pct2} the bonus is no longer in the price. Don't add more of it. Take out what you recorded on ${mon} 15.` },
        { net: net2(-all), msg: `Only ${$(br1)} was ever recorded in ${BR}, so that's all you can take out.` });
    } else if (path === "high") {
      wrong2.push({ net: net2(all), msg: `The first ${d1} ${s} of bonus were recorded on ${mon} 15. Add only the ${d2} new ones.` },
        { net: net2(d1 * bonus), msg: `That's the bonus from ${mon} 15, which is already recorded. Add the bonus for the ${d2} new ${s}.` },
        { net: net2(0), msg: `At ${pct2} the bonus is still in the price. Add it for these ${d2} ${s}.` });
    } else {
      wrong2.push({ net: net2(all), msg: `At ${pct2} the bonus still isn't in the price, so nothing is recorded for it.` },
        { net: net2(d2 * bonus), msg: `At ${pct2} the bonus still isn't in the price, so nothing is recorded for it.` });
    }
    [all * p2 / 100 - br1, all * p2 / 100, d2 * bonus * p2 / 100].forEach(b => wrong2.push({ net: net2(b), msg: `That's a share of the bonus, like expected value would give. The most likely amount is all or nothing: ${in2 ? `the full bonus for all ${days} ${s}` : "no bonus"}.` }));
    wrong2.push({ net: { [AR]: f2 + chg, [REV]: -(f2 + chg) }, msg: `Revenue is right. Keep the bonus apart in ${BR}.` },
      { net: { [AR]: f1 + f2, [BR]: br2, [REV]: -(f1 + f2 + br2) }, msg: `The first ${d1} ${s} of regular pay were recorded on ${mon} 15. Record only the ${d2} new ones.` });
    const why2 = {
      up: `Regular pay is ${d2} × ${$(rate)} = ${$(f2)}. The bonus is now likely for the whole month, so record ${days} × ${$(bonus)} = ${$(all)}, including a catch-up for the first ${d1} ${s}.`,
      down: `Regular pay is ${d2} × ${$(rate)} = ${$(f2)}. The bonus is no longer likely, so the ${$(br1)} from ${mon} 15 comes back out of revenue.`,
      high: `Regular pay is ${d2} × ${$(rate)} = ${$(f2)}. The bonus is still likely, so add ${d2} × ${$(bonus)} = ${$(d2 * bonus)} for the new days.`,
      low: `Regular pay is ${d2} × ${$(rate)} = ${$(f2)}. At ${pct2} the bonus still stays out.`
    }[path];
    const e2 = {
      type: "entry", ask: `Record the revenue for ${mon} 16 to ${last}, and any catch-up`, accounts: ACCOUNTS, ans: net2(chg), wrong: wrong2,
      hints: { [CASH]: cash0, [DEF]: def, [AR]: `Accounts Receivable is the regular pay for the new days: ${d2} at ${$(rate)} each.`,
        [BR]: `Ask what ${BR} should be for the whole month now, then compare it with the ${$(br1)} already there.`, [REV]: `Revenue is the regular pay for ${d2} ${s}, adjusted by the change in ${BR}.` },
      why: why2
    };

    const plug = -(cash - days * rate - br2);      // net on revenue: debit(+) when a recorded bonus is lost
    const wrong3 = [];
    const net3 = (c, b, v) => ({ [CASH]: c, [AR]: -days * rate, [BR]: b, [REV]: v });
    if (br2 && !earned) wrong3.push({ net: net3(cash, 0, 0), msg: `The cash and the regular receivable are right. But ${$(br2)} is still in ${BR}, and that bonus isn't coming.` },
      { net: net3(cash + all, -br2, 0), msg: "The bonus wasn't earned, so that cash never arrived." });
    if (br2 && earned) wrong3.push({ net: net3(cash, 0, -all), msg: `The bonus revenue was recorded in ${mon}. This cash collects ${BR}. It isn't new revenue.` },
      { net: net3(days * rate, 0, 0), msg: `The bonus was earned, so ${t.client} also paid ${$(all)} for it.` },
      { net: net3(days * rate, -br2, br2), msg: `The bonus was earned. ${t.client} paid ${$(all)} for it on top of the regular pay, so nothing is lost.` });
    if (!br2 && earned) wrong3.push({ net: net3(cash, -all, 0), msg: `Nothing was in ${BR}, because the bonus wasn't likely at the end of ${mon}. It becomes revenue now.` },
      { net: net3(days * rate, 0, 0), msg: `The bonus was earned, so ${t.client} also paid ${$(all)} for it.` });
    if (!br2 && !earned) wrong3.push({ net: net3(cash, -all, all), msg: `${BR} is already at zero. There's nothing left to take out.` },
      { net: net3(cash + all, 0, -all), msg: "The bonus wasn't earned, so that cash never arrived." });
    if (br2) [d1 * bonus, d2 * bonus].forEach(b => wrong3.push({ net: net3(cash, -b, -(cash - days * rate - b)), msg: `${BR} holds the bonus for all ${days} ${s}, ${$(br2)}. Clear all of it.` }));
    wrong3.push({ net: { [AR]: days * rate, [REV]: -days * rate }, msg: `That revenue was already recorded in ${mon}. Now record the cash coming in.` },
      { net: { [CASH]: all, [REV]: -all }, msg: earned ? `That's only the bonus. ${t.client} also pays the regular ${$(days * rate)} it owes.` : `The bonus wasn't earned. The cash is the regular ${$(days * rate)} that ${t.client} owes.` },
      { net: { [CASH]: all, [BR]: -all }, msg: earned ? `That's only the bonus. ${t.client} also pays the regular ${$(days * rate)} it owes.` : `The bonus wasn't earned. The cash is the regular ${$(days * rate)} that ${t.client} owes.` });
    if (earned) wrong3.push({ net: { [CASH]: cash, [AR]: -cash }, msg: `The cash is right, but ${$(all)} of it is the bonus. ${AR} only holds the regular ${$(days * rate)}.` });
    wrong3.push({ net: { [CASH]: cash, [REV]: -cash }, msg: `The revenue was recorded in ${mon} when the work was done. This cash collects what's owed.` });
    const why3 = br2 ? (earned ? `Cash is ${days} × ${$(rate + bonus)} = ${$(cash)}. Both receivables go to zero, and no new revenue is left to record.`
      : `Cash is ${days} × ${$(rate)} = ${$(cash)}. The ${$(br2)} bonus never came, so it comes out of ${BR} and out of revenue.`)
      : (earned ? `Cash is ${days} × ${$(rate + bonus)} = ${$(cash)}. The ${$(all)} bonus wasn't recorded before, so it's revenue now.`
        : `Cash is ${days} × ${$(rate)} = ${$(cash)}. No bonus was on the books, so nothing else changes.`);
    const e3 = {
      type: "entry", ask: `Record the ${next} ${settle} payment and any adjustment`, accounts: ACCOUNTS, ans: net3(cash, -br2, plug), wrong: wrong3,
      hints: { [CASH]: `Cash covers all ${days} ${s} at ${$(rate)}${earned ? `, plus ${$(bonus)} a day of bonus` : ", with no bonus"}.`, [DEF]: "Nothing was paid in advance, so there's no Deferred Revenue.",
        [AR]: `Clear the regular pay for the whole month: ${days} ${s}.`, [BR]: br2 ? `Clear the ${$(br2)} that's in ${BR}.` : `${BR} is already at zero.`,
        [REV]: plug === 0 ? (br2 ? "Revenue doesn't change here. The bonus you recorded is the bonus you got." : "Revenue doesn't change here. No bonus was recorded, and none was earned.") : plug > 0 ? "You recorded bonus revenue that never came. Reduce revenue by that amount." : "You earned a bonus that wasn't in revenue yet. Add it now." },
      why: why3
    };

    const steps = [
      { title: "First half of the month", when: `${mon} 15, ${year}`, text: `On ${mon} 1, the company estimated a <strong>${pct1}</strong> chance of earning the ${mon} bonus. It worked <strong>${d1} ${s}</strong> from ${mon} 1 to 15.`, phases: [choice(pct1, in1), e1] },
      { title: "The estimate changes", when: `${mon} ${last}, ${year}`, text: `On ${mon} 16, the company revised the chance to <strong>${pct2}</strong>. It worked <strong>${d2} more ${s}</strong> from ${mon} 16 to ${last}.`, phases: [choice(pct2, in2), e2] },
      { title: "The ratings are in", when: `${next} ${settle}, ${year}`, text: `${t.client} reports that the company <strong>${earned ? "earned" : "did not earn"}</strong> the ${mon} bonus, and pays everything it owes for ${mon}.`, phases: [e3] }
    ];
    return { ...t, mon, last, next, year, rate, bonus, d1, d2, p1, p2, in1, in2, earned, path, cash, steps,
      story: `<strong>${t.company}</strong> ${t.work}. It earns ${$(rate)} per ${u}, plus a bonus of ${$(bonus)} per ${u} for the month if ${t.judge}. ${t.client} pays for the whole month, with any bonus, early the next month. The company estimates the bonus using the <strong>most likely amount</strong>.` };
  }
  const api = { build, ACCOUNTS };
  if (node) module.exports = api; else root.MostLikely = api;
})(typeof window !== "undefined" ? window : globalThis);
