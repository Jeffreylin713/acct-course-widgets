/* Chapter 10 widgets: problem generators, solutions and answer checking.
   No page code here, so tests/ch10.test.js can run it in Node.
   Each topic has solve(facts) and make(round). make() draws facts and solves them,
   so an answer always comes from the numbers on the page. */
(function (root) {
  "use strict";
  const X = typeof module !== "undefined" ? require("./exercise.js") : root.Exercise;
  const money = X.money;
  const sum = a => a.reduce((t, x) => t + x, 0);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const LAST = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const FIRMS = ["Harlow Ridge", "Pinecrest", "Delmont", "Bluff City", "Ozark Vale", "Kestrel", "Marlowe", "Quarry Lane", "Tidewell", "Ashgrove", "Norwood", "Summit Fork"];

  // Typed text to a number: 12000, 12,000, $12,000, 7.6%, .5. Anything else, negatives included, is null.
  const read = s => X.parse(String(s).normalize("NFKC").trim().replace(/%$/, "").replace(/^\$?\s*\./, "0."));
  const blankMsg = s => /^[-\u2212(]/.test(String(s).trim().replace(/^\$/, "")) ? "Enter it as a positive number, with no minus sign." : /^\$?\s*[\d.,]+\s*(k|m|thousand|million)$/i.test(String(s).trim()) ? "Write out the whole number, such as 1500000." : "Enter a number.";

  /* A blank is { id, label, ans, unit, how, wrongs: [[value, message], ...] }. */
  function check(b, v) {
    if (v === null) return { ok: false, blank: true, msg: "Enter a number." };
    if (Math.abs(v - b.ans) <= (b.unit === "$" && b.ans ? 1 : 0.005)) return { ok: true, msg: b.how };
    // If two different mistakes give this same number, the page can't tell which one it was: use the general tip.
    const hits = new Set(b.wrongs.filter(([x]) => Math.abs(v - x) <= (b.unit === "$" ? 1 : 0.005)).map(w => w[1]));
    return { ok: false, msg: hits.size === 1 ? [...hits][0] : b.tip };
  }

  /* Compare a posted entry with the answer. Lines may come in any order. */
  function checkEntry(lines, want) {
    const used = new Set();
    const notes = lines.map(l => {
      if (!l.account) return { blank: true, msg: "Choose an account." };
      if (l.dr && l.cr) return { msg: `${l.account} can't have a debit and a credit on the same line.` };
      const w = want.find(x => x.account === l.account);
      if (!w) return { msg: `${l.account} isn't part of this entry.` };
      if (l.dr === null && l.cr === null) return { blank: true, msg: `Enter a positive amount for ${l.account}.` };
      if (used.has(w.account)) return { msg: `${l.account} is already on another line.` };
      used.add(w.account);
      const side = l.dr ? "dr" : "cr";
      if (side !== w.side) return { msg: `Move ${l.account} to the other side. ${w.why}` };
      if (Math.abs(l[side] - w.amount) > 1) return { msg: `The amount for ${l.account} is off. ${w.why}` };
      return { ok: true };
    });
    return { ok: notes.every(n => n.ok), notes, dr: sum(lines.map(l => l.dr || 0)), cr: sum(lines.map(l => l.cr || 0)) };
  }

  /* ================= E10-3: land and building in one price ================= */
  const Property = {
    solve(f) { // f: {price, closing[], fvLand, fvBuilding, improvements[], demolition, salvage, grading}
      const closing = sum(f.closing), total = f.price + closing, share = f.fvLand / (f.fvLand + f.fvBuilding);
      return { closing, total, share: share * 100, land: total * share, building: total - total * share,
        improvements: sum(f.improvements), landOnly: total + f.demolition - f.salvage + f.grading };
    },
    make(round) {
      const r = X.rng(round), P = { round, company: r.pick(FIRMS) + " " + r.pick(["Manufacturing", "Foods", "Outfitters", "Supply"]) };
      P.price = r.step(1500000, 6000000, 100000);
      const k = r.int(5, 45) * 20; // a multiple of $20, so a 5% step stays in whole dollars
      const share = r.pick([55, 60, 65, 70, 75, 80]);
      const fvTotal = P.price + r.step(100000, 500000, 100000);
      P.fvLand = fvTotal * share / 100; P.fvBuilding = fvTotal - P.fvLand;
      const CLOSE = [
        ["Title insurance", "A cost of getting clear title to the property."],
        ["Legal fees for drawing up the purchase contract", "The purchase couldn't happen without the contract."],
        ["State transfer fees", "Paid to move the title into the company's name."],
        ["Real estate broker's commission", "Paid to complete the purchase."],
        ["Seller's unpaid back taxes, assumed by the buyer", "Taking on the seller's old taxes is part of the price of the property."]];
      const OUT = [
        ["Property taxes for the period after the purchase", "These are a cost of owning the property, not of acquiring it, so they are expensed over the period they cover."],
        ["Insurance for the first year after the purchase", "This covers a period of ownership, not the acquisition, so it is expensed over that year."]];
      const IMPROVE = [["Parking lot", ""], ["Landscaping", ""], ["Fence around the property", ""], ["Outdoor lighting", ""], ["Private driveway", ""]];
      const picked = r.shuffle(CLOSE).slice(0, r.int(3, 4));
      let id = 0; const item = (d, group, amount) => ({ id: "i" + id++, name: d[0], why: d[1], group, amount });
      const closing = picked.map(d => item(d, "acquire", r.int(3, 24) * 1000));
      // Total cost must split into whole dollars at a 5% step.
      const fee = closing.find(c => /commission/.test(c.name)); if (fee) fee.amount = P.price * r.int(2, 5) / 100;
      closing[0].amount += k;
      const out = r.shuffle(OUT).slice(0, r.int(1, 2)).map(d => item(d, "out", r.int(12, 45) * 1000));
      const imp = r.shuffle(IMPROVE).slice(0, r.int(2, 3)).map(d => item(d, "improve", r.int(18, 95) * 1000));
      P.demolition = r.int(80, 320) * 1000; P.salvage = r.int(3, 18) * 1000; P.grading = r.int(35, 120) * 1000;
      P.costs = r.shuffle([...closing, ...out]); P.later = imp;
      P.items1 = [{ id: "price", name: "Purchase price for the land and building", why: "One price for both assets.", group: "acquire", amount: P.price }, ...r.shuffle([...P.costs, ...imp])];
      P.items2 = [
        { id: "p2", name: "Purchase price", amount: P.price, sign: 1, why: "The whole price was paid to get the site, so none of it goes to a building." },
        { id: "c2", name: "Closing costs you put in the cost pool above", amount: sum(closing.map(c => c.amount)), sign: 1, why: "They were paid to acquire the property, which is now just land." },
        { id: "d2", name: "Demolishing the old building", amount: P.demolition, sign: 1, why: "Clearing the old building gets the land ready for its intended use." },
        { id: "s2", name: "Cash from selling salvaged materials", amount: P.salvage, sign: -1, why: "Salvage proceeds reduce the cost of clearing the land." },
        { id: "g2", name: "Clearing and grading the land", amount: P.grading, sign: 1, why: "Part of getting the land ready for the new building." },
        ...out.map((o, i) => ({ id: "o2" + i, name: o.name, amount: o.amount, sign: 0, why: o.why }))];
      const facts = { price: P.price, closing: closing.map(c => c.amount), fvLand: P.fvLand, fvBuilding: P.fvBuilding, improvements: imp.map(c => c.amount), demolition: P.demolition, salvage: P.salvage, grading: P.grading };
      const S = P.S = Property.solve(facts);
      ["land", "building", "share"].forEach(k2 => S[k2] = Math.round(S[k2] * 100) / 100);
      const taxes = sum(out.map(o => o.amount));
      P.blanks = {
        total: { id: "total", label: "Total cost to split", ans: S.total, unit: "$", how: `${money(P.price)} price + ${money(S.closing)} closing costs = ${money(S.total)}.`, tip: "Add the purchase price and every item you placed in the cost pool.",
          wrongs: [[P.price, "That's only the purchase price. Add the closing costs too."], [S.closing, "That's only the closing costs. Add the purchase price."], [S.total + taxes, "You included a cost of owning the property after the purchase. Leave it out."], [S.total + S.improvements, "Land improvements are a separate asset. Leave them out of this pool."]] },
        share: { id: "share", label: "Land's share of fair value", ans: S.share, unit: "%", how: `${money(P.fvLand)} ÷ ${money(fvTotal)} = ${S.share}%.`, tip: "Divide the land's fair value by the total fair value of land and building.",
          wrongs: [[100 - S.share, "That's the building's share."], [Math.round(P.fvLand / P.fvBuilding * 10000) / 100, "Divide by the total fair value, not by the building's fair value."], [S.share / 100, `Close: enter it as a percent, such as 40 for 40%.`]] },
        land: { id: "land", label: "Land", ans: S.land, unit: "$", how: `${money(S.total)} × ${S.share}% = ${money(S.land)}.`, tip: "Multiply the total cost by land's share of fair value.",
          wrongs: [[P.fvLand, "That's the appraisal. Record the asset at its share of what was paid."], [S.building, "That's the building's amount."], [P.price * S.share / 100, "You split only the purchase price. Split the total cost, including closing costs."], [P.price * S.share / 100 + S.closing, "The closing costs were paid for both assets, so split them too."]] },
        building: { id: "building", label: "Building", ans: S.building, unit: "$", how: `${money(S.total)} × ${100 - S.share}% = ${money(S.building)}. Land and building add back to ${money(S.total)}.`, tip: "It's whatever part of the total cost didn't go to land.",
          wrongs: [[P.fvBuilding, "That's the appraisal. Record the asset at its share of what was paid."], [S.land, "That's the land's amount."], [P.price - S.land, "Start from the total cost, not the purchase price."], [P.price * (100 - S.share) / 100, "You split only the purchase price. Split the total cost, including closing costs."]] },
        improvements: { id: "improvements", label: "Land improvements", ans: S.improvements, unit: "$", how: `${imp.map(c => money(c.amount)).join(" + ")} = ${money(S.improvements)}. They have their own account because they are depreciated and land isn't.`, tip: "Add the items you placed in land improvements.", wrongs: [] },
        land2: { id: "land2", label: "Land", ans: S.landOnly, unit: "$", how: `${money(S.total)} + ${money(P.demolition)} − ${money(P.salvage)} + ${money(P.grading)} = ${money(S.landOnly)}.`, tip: "Add the items marked Add, then subtract the salvage.",
          wrongs: [[S.landOnly + 2 * P.salvage, "You added the salvage. It should be subtracted."], [S.landOnly + P.salvage, "Don't forget to subtract the salvage proceeds."], [S.landOnly + taxes, "You included a cost of owning the property after the purchase. Leave it out."], [S.total, "Now include the cost of clearing the site."], [S.landOnly - P.grading, "You left out clearing and grading."], [S.landOnly - P.demolition, "You left out the demolition cost."], [S.landOnly + S.improvements, "Leave out the land improvements. They have their own account."], [S.landOnly - S.total + S.land, "Start from the whole cost, not just land's share. There's no building to record."]] },
        building2: { id: "building2", label: "Building", ans: 0, unit: "$", how: "Zero. The plan was to tear it down, so the company was only buying land.", tip: "The building was bought to be torn down. Did the company really acquire a building?",
          wrongs: [[S.building, "That was right when the company kept the building. Here it was torn down right away."]] }
      };
      return P;
    },
    grade1(item, group) {
      if (group === item.group) return { ok: true, msg: item.group === "improve" ? "Correct. It's added after the purchase and wears out over time, so it's a land improvement." : "Correct. " + item.why };
      if (item.group === "improve") return { ok: false, msg: group === "acquire" ? "This wasn't needed to buy the property. It was added afterward and it wears out over time." : "This has a future benefit, so it is an asset. Which one?" };
      if (item.group === "out") return { ok: false, msg: "Ask if this cost was needed to acquire the property, or comes from owning it afterward." };
      return { ok: false, msg: group === "improve" ? "Land improvements are things added to the site later. This was paid to acquire the property." : "This was paid as part of buying the property, so it belongs in the cost." };
    },
    grade2(item, sign) {
      if (sign === item.sign) return { ok: true, msg: "Correct. " + item.why };
      if (item.sign === 0) return { ok: false, msg: "Tearing down the building doesn't change this one. It's still a cost of owning the property." };
      if (item.sign === -1) return { ok: false, msg: sign === 1 ? "This is cash coming in, not going out." : "This cash came from clearing the site, so it does affect the land's cost." };
      if (sign === -1) return { ok: false, msg: "This is money spent, so it can't reduce the cost." };
      return { ok: false, msg: item.id === "p2" || item.id === "c2" ? "This was paid to buy the property. Tearing down the building doesn't take it out of the cost." : "This was paid to get the land ready for its intended use." };
    }
  };

  /* ================= E10-6: goodwill ================= */
  const Goodwill = {
    solve(f) { // f: {price, assets[], liabilities[]} at fair value
      const net = sum(f.assets) - sum(f.liabilities);
      return { assets: sum(f.assets), liabilities: sum(f.liabilities), net, goodwill: f.price - net };
    },
    make(round) {
      const r = X.rng(round), M = 100000, names = r.shuffle(FIRMS);
      const P = { round, buyer: names[0] + " Corporation", target: names[1] + " Company", date: r.pick(["March 31", "June 30", "April 1", "October 1"]) };
      let S;
      do {
        const line = (id, name, kind, lo, hi, dLo, dHi) => {
          const book = r.int(lo, hi) * M; let d = 0; while (d === 0 && dHi > dLo) d = r.int(dLo, dHi) * M;
          return { id, name, kind, book, fair: book + d };
        };
        P.lines = [
          line("ca", "Current assets", "asset", 30, 80, 0, 0),
          line("ppe", "Property, plant, and equipment", "asset", 70, 150, 5, 40),
          line("oa", "Other assets", "asset", 8, 25, -4, 8),
          line("cl", "Current liabilities", "liability", 20, 50, 0, 0),
          line("ltl", "Long-term liabilities", "liability", 30, 80, -6, 6)];
        P.lines[0].fair += r.int(1, 15) * M * (r.chance(0.75) ? 1 : -1);
        const net = Goodwill.solve({ price: 0, assets: P.lines.slice(0, 3).map(l => l.fair), liabilities: P.lines.slice(3).map(l => l.fair) }).net;
        P.price = net + Math.max(3, Math.round(net / M * r.int(10, 40) / 100)) * M;
        S = Goodwill.solve({ price: P.price, assets: P.lines.slice(0, 3).map(l => l.fair), liabilities: P.lines.slice(3).map(l => l.fair) });
        P.S = S;
        S.bookNet = sum(P.lines.map(l => l.kind === "asset" ? l.book : -l.book));
      } while (S.net < 30 * M || S.bookNet < 10 * M || S.bookNet === S.net);
      P.blanks = {
        net: { id: "net", label: "Fair value of net identifiable assets", ans: S.net, unit: "$", how: `${money(S.assets)} of assets − ${money(S.liabilities)} of liabilities = ${money(S.net)}.`, tip: "Add the three assets at fair value, then subtract the two liabilities at fair value.",
          wrongs: [[S.assets, "That's only the assets. The buyer takes on the liabilities too, so subtract them."], [S.bookNet, "Those are book values. The buyer records what it acquired at fair value."], [S.assets + S.liabilities, "Subtract the liabilities. They reduce what the buyer is getting."]] },
        goodwill: { id: "goodwill", label: "Goodwill", ans: S.goodwill, unit: "$", how: `${money(P.price)} paid − ${money(S.net)} = ${money(S.goodwill)}.`, tip: "Goodwill is the price paid minus the fair value of the net identifiable assets.",
          wrongs: [[P.price - S.bookNet, "You compared the price with book value. Use the fair value of net assets."], [P.price - S.assets, "You left out the liabilities."], [S.net, "That's the net assets. How much more than this did the buyer pay?"]] }
      };
      const acct = { ca: "Current assets", ppe: "Property, plant, and equipment", oa: "Other assets", cl: "Current liabilities", ltl: "Long-term liabilities" };
      P.entry = [
        ...P.lines.slice(0, 3).map(l => ({ account: acct[l.id], side: "dr", amount: l.fair, why: "The buyer debits each asset it acquired, at fair value." })),
        { account: "Goodwill", side: "dr", amount: S.goodwill, why: "Goodwill is an asset, for the amount you just found." },
        ...P.lines.slice(3).map(l => ({ account: acct[l.id], side: "cr", amount: l.fair, why: "The buyer credits each liability it took on, at fair value." })),
        { account: "Cash", side: "cr", amount: P.price, why: "Cash paid is the purchase price." }];
      return P;
    },
    grade(line, col) {
      if (col === "fair") return { ok: true, msg: `Fair value it is: ${money(line.fair)}.` };
      if (line.book === line.fair) return { ok: true, msg: `Both columns say ${money(line.fair)} here. The rule is still fair value.` };
      return { ok: false, msg: `Book value is what ${line.name.toLowerCase()} came to in the seller's records. The buyer records what each item is worth on the purchase date.` };
    }
  };

  /* ================= E10-14 and E10-15: trading in old equipment ================= */
  const Exchange = {
    solve(f) { // f: {cost, accum, fair, cash}
      const book = f.cost - f.accum, diff = f.fair - book;
      return { book, diff, kind: diff > 0 ? "gain" : diff < 0 ? "loss" : "none", newCost: f.fair + f.cash };
    },
    entry(f) {
      const s = Exchange.solve(f), out = [
        { account: "Equipment (new)", side: "dr", amount: s.newCost, why: "The new asset goes in at the fair value given up plus the cash paid." },
        { account: "Accumulated depreciation", side: "dr", amount: f.accum, why: "Debit all of the old asset's accumulated depreciation to clear it out." }];
      if (s.kind === "loss") out.push({ account: "Loss on exchange", side: "dr", amount: -s.diff, why: "A loss is a debit: book value minus fair value." });
      if (s.kind === "gain") out.push({ account: "Gain on exchange", side: "cr", amount: s.diff, why: "A gain is a credit: fair value minus book value." });
      out.push({ account: "Equipment (old)", side: "cr", amount: f.cost, why: "Credit the old asset for its original cost, not its book value." },
        { account: "Cash", side: "cr", amount: f.cash, why: "Cash is paid out, so it's a credit." });
      return out;
    },
    ACCOUNTS: ["Equipment (new)", "Equipment (old)", "Accumulated depreciation", "Cash", "Gain on exchange", "Loss on exchange", "Depreciation expense", "Notes payable"],
    make(round) {
      const r = X.rng(round), P = { round, company: r.pick(FIRMS) + " Company", };
      const [thing, low, high] = r.pick([["packaging machine", 200, 800], ["delivery truck", 80, 200], ["printing press", 200, 800], ["excavator", 150, 500], ["CNC lathe", 120, 500], ["bottling line", 300, 800]]);
      P.thing = thing;
      const T = 1000;
      P.cost = r.step(low, high, 10) * T;
      P.accum = r.step(Math.ceil(P.cost / T * 0.35), Math.floor(P.cost / T * 0.7), 5) * T;
      const book = P.cost - P.accum, most = Math.max(10, Math.floor(book / T * 0.3)), d1 = r.int(4, most) * T, d2 = r.int(4, most) * T;
      P.cash = r.int(20, Math.min(150, Math.floor(P.cost / T * 0.4))) * T;
      const kinds = r.chance(0.5) ? [1, -1] : [-1, 1];
      P.cases = kinds.map((k, i) => {
        const f = { cost: P.cost, accum: P.accum, cash: P.cash, fair: book + k * (i ? d2 : d1) }, S = Exchange.solve(f), n = "ab"[i];
        return { f, S, entry: Exchange.entry(f), blanks: {
          amount: { id: n + "amount", label: S.kind === "gain" ? "Amount of the gain" : "Amount of the loss", ans: Math.abs(S.diff), unit: "$", how: S.diff > 0 ? `${money(f.fair)} fair value − ${money(book)} book value = ${money(S.diff)}.` : `${money(book)} book value − ${money(f.fair)} fair value = ${money(-S.diff)}.`, tip: "It's the difference between the old equipment's fair value and its book value.",
            wrongs: [[Math.abs(S.diff + f.cash), "Check that you left the cash out. It pays for the new equipment and has nothing to do with the gain or loss."], [Math.abs(S.diff - f.cash), "Check that you left the cash out. It pays for the new equipment and has nothing to do with the gain or loss."], [Math.abs(f.cost - f.fair), "Compare fair value with book value, not with original cost."], [f.fair, "That's the fair value itself. How far is it from book value?"], [Math.abs(f.fair - f.accum), "Compare fair value with book value, not with accumulated depreciation."], [Math.abs(f.cost - S.newCost), "Leave the new equipment out of this. Compare the old equipment's fair value with its book value."]] },
          newCost: { id: n + "newCost", label: "Cost of the new equipment", ans: S.newCost, unit: "$", how: `${money(f.fair)} fair value given up + ${money(f.cash)} cash = ${money(S.newCost)}.`, tip: "Add up everything given up: the old equipment at fair value, and the cash.",
            wrongs: [[book + f.cash, S.diff < 0 ? "This still has the loss in it. Use the old equipment's fair value, not its book value. The loss gets its own line." : "You used the old equipment's book value. The exchange has commercial substance, so use fair value."], ...(S.diff > 0 ? [[S.newCost + S.diff, "Don't add the gain. It gets its own line in the entry."]] : []), [f.fair, "Add the cash paid."], [f.fair - f.cash, "The company paid cash, so add it."], [f.cost + f.cash, "You used the old equipment's original cost. Use its fair value today."]] } } };
      });
      P.book = book;
      P.bookBlank = { id: "book", label: "Book value of the old equipment", ans: book, unit: "$", how: `${money(P.cost)} − ${money(P.accum)} = ${money(book)}.`, tip: "Subtract accumulated depreciation from original cost.",
        wrongs: [[P.cost, "That's the original cost. Subtract accumulated depreciation."], [P.accum, "That's the accumulated depreciation. Subtract it from original cost."]] };
      return P;
    }
  };

  /* ================= Interest capitalization, shared ================= */
  // A date is {m: 1-12, end: bool}. "March 1" leaves 10 of 12 months, "March 31" leaves 9.
  const dateText = d => `${MONTHS[d.m - 1]} ${d.end ? LAST[d.m - 1] : 1}`;
  const monthsLeft = (d, n) => n - d.m + (d.end ? 0 : 1);
  // Smallest amount step that makes amount × months/n a multiple of 10,000.
  const cleanStep = (m, n) => 10000 * n / gcd(n, m || n);
  function gradeMonths(e, guess, n) {
    const right = monthsLeft(e.date, n), t = dateText(e.date);
    if (guess === right) return { ok: true, msg: right === 0 ? "Correct. Spent on the last day, so it was outstanding for 0 months." : `Correct. ${right} of ${n} months.` };
    const diff = guess - right;
    if (e.date.end && diff === 1) return { ok: false, msg: `${t} is the last day of ${MONTHS[e.date.m - 1]}, so that month doesn't count.` };
    if (!e.date.end && diff === -1) return { ok: false, msg: `${t} is the first day of ${MONTHS[e.date.m - 1]}, so the whole month counts.` };
    return { ok: false, msg: diff > 0 ? `Too many. The money wasn't spent until ${t}.` : `Too few. Count every month ${e.date.end ? `after ${MONTHS[e.date.m - 1]}` : `from ${MONTHS[e.date.m - 1]}`} to the end.` };
  }

  /* ================= E10-23: one rate ================= */
  const Interest = {
    solve(f) { // f: {spend: [{date, amount}], debt, rate (percent)}
      const average = sum(f.spend.map(e => e.amount * monthsLeft(e.date, 12) / 12));
      const computed = average * f.rate / 100, actual = f.debt * f.rate / 100;
      return { total: sum(f.spend.map(e => e.amount)), average, computed, actual, capitalized: Math.min(computed, actual) };
    },
    make(round) {
      const r = X.rng(round), P = { round, company: r.pick(FIRMS) + " Company", project: r.pick(["a new plant", "a new warehouse", "a new distribution center", "a new headquarters"]), year: r.int(2025, 2030) };
      const mids = r.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 3).sort((a, b) => a - b).map(m => ({ m, end: m !== 2 && r.chance(0.5) }));
      const dates = [{ m: 1, end: false }, ...mids, { m: 12, end: true }];
      P.spend = dates.map((date, i) => {
        const st = Math.max(cleanStep(monthsLeft(date, 12), 12), 10000);
        return { id: "e" + i, date, label: dateText(date), amount: r.step(240000, 900000, st) };
      });
      P.rate = r.int(5, 12);
      const avg = Interest.solve({ spend: P.spend, debt: 0, rate: 1 }).average;
      P.debt = (Math.ceil(avg * 1.5 / 1e6) + r.int(1, 7)) * 1e6;
      const S = P.S = Interest.solve(P);
      P.blanks = {
        average: { id: "average", label: "Average accumulated expenditures", ans: S.average, unit: "$", how: `The project had the equivalent of ${money(S.average)} tied up all year.`, tip: "Add the weighted amounts from the month bars.",
          wrongs: [[S.total, "That's total spending. Add the weighted amounts instead."], [S.total / 12, "Dividing by 12 treats every payment the same. Add the weighted amounts from the month bars."]] },
        interest: { id: "interest", label: "Interest from the average", ans: S.computed, unit: "$", how: `${money(S.average)} × ${P.rate}% = ${money(S.computed)}.`, tip: `Multiply average accumulated expenditures by ${P.rate}%.`,
          wrongs: [[S.total * P.rate / 100, "You used total spending. Use the weighted average."], [S.actual, "That's all the interest on the bonds. Only part of it relates to construction."]] },
        actual: { id: "actual", label: "Interest actually incurred on the bonds", ans: S.actual, unit: "$", how: `${money(P.debt)} × ${P.rate}% = ${money(S.actual)}. That's more than ${money(S.computed)}, so the full ${money(S.computed)} can be capitalized.`, tip: `Multiply the bonds' book value by ${P.rate}%.`,
          wrongs: [[S.computed, "That's the interest on the construction spending. Use the full amount of the bonds."]] }
      };
      return P;
    }
  };

  /* ================= P10-9: construction loan plus other debt, two years ================= */
  // Rates are in tenths of a percent (72 = 7.2%) so the arithmetic stays exact.
  const Project = {
    split(avg, f, months) {
      const onLoan = Math.min(avg, f.loan), other = avg - onLoan;
      return { onLoan, other, interest: (onLoan * f.loanRate + other * Project.otherRate(f)) * months / 12000 };
    },
    otherRate: f => sum(f.notes.map(n => n.amount * n.rate)) / sum(f.notes.map(n => n.amount)),
    solve(f) { // f: {y1[], y2[], n, loan, loanRate, notes[]}
      const S = { otherRate: Project.otherRate(f) };
      const weigh = (a, n) => sum(a.map(e => e.amount * monthsLeft(e.date, n))) / n;
      S.spent1 = sum(f.y1.map(e => e.amount)); S.spent2 = sum(f.y2.map(e => e.amount));
      S.avg1 = weigh(f.y1, 12);
      S.s1 = Project.split(S.avg1, f, 12); S.cap1 = S.s1.interest;
      S.opening = S.spent1 + S.cap1;
      S.avg2 = S.opening + weigh(f.y2, f.n);
      S.s2 = Project.split(S.avg2, f, f.n); S.cap2 = S.s2.interest;
      S.cost = S.spent1 + S.spent2 + S.cap1 + S.cap2;
      S.actual = (f.loan * f.loanRate + sum(f.notes.map(n => n.amount * n.rate))) / 1000;
      S.exp1 = S.actual - S.cap1; S.exp2 = S.actual - S.cap2;
      return S;
    },
    make(round) {
      const r = X.rng(round), P = { round, company: r.pick(FIRMS) + " Company", project: r.pick(["an office headquarters", "a research center", "a regional warehouse", "a production plant"]) };
      const whole = v => Math.abs(v - Math.round(v)) < 1e-6;
      let S;
      for (;;) {
        P.year = r.int(2025, 2030);
        P.n = r.pick([6, 8, 9, 9, 10]);
        const mids = r.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 3).sort((a, b) => a - b).map(m => ({ m, end: m !== 2 && r.chance(0.5) }));
        const spend = (date, n, id, lo, hi) => ({ id, date, label: dateText(date), amount: r.step(lo, hi, cleanStep(monthsLeft(date, n), n)) });
        P.y1 = [{ m: 1, end: false }, ...mids].map((d, i) => spend(d, 12, "a" + i, 480000, 1300000));
        const second = Array.from({ length: P.n - 1 }, (_, i) => i + 1).filter(m => m !== 2);
        P.y2 = r.shuffle(second).slice(0, 3).sort((a, b) => a - b).map((m, i) => spend({ m, end: true }, P.n, "b" + i, 180000, 990000));
        P.loan = r.step(1500000, 4000000, 500000);
        P.loanRate = r.int(8, 12) * 10;
        const pair = r.pick([[4, 6], [2, 8], [3, 7], [5, 5], [2, 3], [1, 4], [6, 2]]);
        const r1 = r.int(5, 9), r2 = r.pick([5, 6, 7, 8, 9].filter(x => x !== r1));
        P.notes = [{ amount: pair[0] * 1e6, rate: r1 * 10 }, { amount: pair[1] * 1e6, rate: r2 * 10 }];
        S = Project.solve(P);
        const cap = P.loan + sum(P.notes.map(n => n.amount));
        if (whole(S.otherRate) && S.otherRate !== P.loanRate && whole(S.cap1) && whole(S.cap2) && whole(S.avg2) && S.avg1 < cap && S.avg2 < cap) break;
      }
      ["cap1", "cap2", "avg1", "avg2", "opening", "cost", "actual", "exp1", "exp2", "otherRate"].forEach(k => S[k] = Math.round(S[k]));
      [S.s1, S.s2].forEach(s => { s.onLoan = Math.round(s.onLoan); s.other = Math.round(s.other); });
      P.S = S;
      const pc = x => x / 10 + "%", L = P.loan, y1 = P.year, y2 = P.year + 1, frac = P.n === 12 ? "" : ` × ${P.n}/12`;
      const simple = (P.notes[0].rate + P.notes[1].rate) / 20;
      const noteSum = sum(P.notes.map(n => n.amount)), noteInt = sum(P.notes.map(n => n.amount * n.rate / 1000));
      const loanMsg = (avg, s) => s.other ? `The average is above the loan, so the loan covers only its full ${money(L)}.` : `The average is below the ${money(L)} loan, so the loan covers the whole average.`;
      const yr = (id, avg, s, cap, n) => ({
        onLoan: { id: "onLoan" + id, label: `Covered by the construction loan at ${pc(P.loanRate)}`, ans: s.onLoan, unit: "$", how: loanMsg(avg, s), tip: "Fill the construction loan first, up to its full amount.",
          wrongs: [[avg, `That's more than the loan. It can cover only ${money(L)}.`], [L, "The project didn't use the whole loan amount on average. Use the smaller number."]] },
        other: { id: "other" + id, label: `Left for other debt at ${pc(S.otherRate)}`, ans: s.other, unit: "$", how: s.other ? `${money(avg)} − ${money(s.onLoan)} = ${money(s.other)}.` : "Nothing is left, so the other debt's rate isn't used this year.", tip: "Subtract the part covered by the loan from the average.",
          wrongs: [[noteSum, "That's the size of the other debt. How much of the average is left after the loan?"], [avg, "Subtract the part the loan already covers."]] },
        cap: { id: "cap" + id, label: "Interest to capitalize", ans: cap, unit: "$", how: `${money(s.onLoan)} × ${pc(P.loanRate)}${s.other ? ` + ${money(s.other)} × ${pc(S.otherRate)}` : ""}${n === 12 ? "" : `, for ${n}/12 of a year`} = ${money(cap)}.`, tip: `Multiply each layer by its own rate${n === 12 ? "" : `, then by ${n}/12`}. Add the results.`,
          wrongs: [...(n === 12 ? [] : [[Math.round(cap * 12 / n), `That's a full year of interest. Construction lasted only ${n} months in ${y2}, so multiply by ${n}/12.`]]), [Math.round(avg * P.loanRate / 1000 * n / 12), "You used the loan's rate on everything. The part above the loan uses the other debt's rate."], ...(s.other ? [[Math.round(s.onLoan * P.loanRate / 1000 * n / 12), "That's only the part covered by the loan. Add the interest on the other debt part."]] : []), [Math.round((s.onLoan * S.otherRate + s.other * P.loanRate) / 1000 * n / 12), `Check the rates. The loan part uses ${pc(P.loanRate)}${s.other ? ` and the other part uses ${pc(S.otherRate)}` : ""}.`], [Math.round(S.actual * n / 12), "That's all the interest the company incurred. Only the part on construction spending is capitalized."]] }
      });
      const a = yr("1", S.avg1, S.s1, S.cap1, 12), b = yr("2", S.avg2, S.s2, S.cap2, P.n);
      P.blanks = {
        otherRate: { id: "otherRate", label: "Weighted-average rate on the two notes", ans: S.otherRate / 10, unit: "%", how: `${money(noteInt)} interest ÷ ${money(noteSum)} of notes = ${pc(S.otherRate)}.`, tip: "Divide total interest on the two notes by their total amount. Leave the construction loan out.",
          wrongs: [...(P.notes[0].amount === P.notes[1].amount ? [] : [[simple, "That's a simple average. The notes are different sizes, so weight each rate by its amount."]]), [Math.round(S.actual / (noteSum + L) * 1e4) / 100, "You included the construction loan. It has its own rate, so leave it out."], [P.loanRate / 10, "That's the construction loan's rate. Use only the two notes."], [S.otherRate / 1000, "Enter it as a percent, such as 7.5 for 7.5%."]] },
        avg1: { id: "avg1", label: "Average accumulated expenditures", ans: S.avg1, unit: "$", how: `It's as if ${money(S.avg1)} was tied up for all of ${y1}.`, tip: "Add the weighted amounts.", wrongs: [[S.spent1, "That's total spending. Add the weighted amounts instead."]] },
        onLoan1: a.onLoan, other1: a.other, cap1: a.cap,
        opening: { id: "opening", label: `Accumulated cost on January 1, ${y2}`, ans: S.opening, unit: "$", how: `${money(S.spent1)} spent + ${money(S.cap1)} capitalized interest = ${money(S.opening)}.`, tip: `Add everything in the building account at the end of ${y1}: spending plus capitalized interest.`,
          wrongs: [[S.spent1, `Capitalized interest is part of the building's cost now. Add the ${money(S.cap1)}.`], [S.avg1, `That's the average for ${y1}. By January 1, all of the spending is in.`], [S.avg1 + S.cap1, `Use total ${y1} spending, not the average.`]] },
        avg2: { id: "avg2", label: "Average accumulated expenditures", ans: S.avg2, unit: "$", how: `It's as if ${money(S.avg2)} was tied up for all ${P.n} months.`, tip: "Add the opening amount and the weighted amounts.", wrongs: [[S.opening + S.spent2, "That's total cost so far. Add the weighted amounts instead."], [Math.round(S.opening + (S.avg2 - S.opening) * P.n / 12), `You weighted the ${y2} payments out of 12. Construction lasted ${P.n} months, so use ${P.n}.`], [Math.round(S.avg2 * P.n / 12), `Don't scale the average to a full year yet. That happens when you compute interest.`], [S.avg2 - S.opening, "Include the opening amount. It was outstanding the whole time."]] },
        onLoan2: b.onLoan, other2: b.other, cap2: b.cap,
        cost: { id: "cost", label: "Total cost of the building", ans: S.cost, unit: "$", how: `${money(S.spent1 + S.spent2)} spent + ${money(S.cap1)} + ${money(S.cap2)} capitalized interest = ${money(S.cost)}.`, tip: "Add all spending in both years and the interest capitalized in both years.",
          wrongs: [[S.spent1 + S.spent2, "That's spending only. Add the interest capitalized in both years."], [S.spent1 + S.spent2 + 2 * S.actual, "You added all the interest. Only the capitalized part goes into the building."], [S.cost - S.cap1, `Add the interest capitalized in ${y1} too.`], [S.cost - S.cap2, `Add the interest capitalized in ${y2} too.`]] },
        actual: { id: "actual", label: "Interest incurred each year, all debt", ans: S.actual, unit: "$", how: `${money(L * P.loanRate / 1000)} on the loan + ${money(noteInt)} on the notes = ${money(S.actual)}.`, tip: "Multiply each of the three debts by its own rate and add.",
          wrongs: [[noteInt, "Include the construction loan too."], [2 * S.actual, "That's both years together. Enter one year."], [Math.round(S.actual * P.n / 12), "Use the full year. The debt was outstanding all 12 months."], [L * P.loanRate / 1000, "That's the construction loan only. Add the two notes."]] },
        exp1: { id: "exp1", label: `${y1} interest expense`, ans: S.exp1, unit: "$", how: `${money(S.actual)} − ${money(S.cap1)} = ${money(S.exp1)}.`, tip: `Take the interest incurred and subtract what was capitalized in ${y1}.`,
          wrongs: [[S.actual, "Some of that went into the building's cost. Subtract the capitalized part."], [S.exp2, `That's ${y2}'s expense.`], [S.exp1 + S.exp2, "That's both years together. Enter one year."], [S.cap1, "That's the capitalized part. Expense is what's left."]] },
        exp2: { id: "exp2", label: `${y2} interest expense`, ans: S.exp2, unit: "$", how: `${money(S.actual)} − ${money(S.cap2)} = ${money(S.exp2)}. The debt was outstanding all year, even after the building was done.`, tip: `Take the full year's interest and subtract what was capitalized in ${y2}.`,
          wrongs: [[S.actual, "Some of that went into the building's cost. Subtract the capitalized part."], [S.exp1, `That's ${y1}'s expense.`], [S.exp1 + S.exp2, "That's both years together. Enter one year."], [S.cap2, "That's the capitalized part. Expense is what's left."], [Math.round(S.actual * P.n / 12 - S.cap2), "Use a full year of interest. The debt stayed outstanding after construction ended."], [S.exp1 - S.cap2, `Subtract only ${y2}'s capitalized interest.`]] }
      };
      return P;
    }
  };

  const api = { read, blankMsg, MONTHS, LAST, check, checkEntry, dateText, monthsLeft, gradeMonths, Property, Goodwill, Exchange, Interest, Project };
  if (typeof module !== "undefined") module.exports = api; else root.Ch10 = api;
})(typeof window !== "undefined" ? window : globalThis);
