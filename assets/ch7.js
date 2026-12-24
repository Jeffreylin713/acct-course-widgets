/* Chapter 7 helpers: arithmetic in answer boxes, and a journal-entry form that explains mistakes. Loads after exercise.js. */
(function (root) {
  const X = typeof module !== "undefined" ? require("./exercise.js") : root.Exercise;
  const { num, money } = X;

  // Reads 2150, 2,150, $2,150 or arithmetic such as =43,000-1,200-1,300 or 60000*2%. Anything else is null.
  function calc(s) {
    const t = String(s).replace(/[$,\s]/g, "").replace(/^=/, "").replace(/[\u2212\u2013]/g, "-").replace(/[\u00d7xX]/g, "*").replace(/\u00f7/g, "/");
    if (!t) return null;
    let i = 0;
    const bad = () => { throw 0; };
    const atom = () => {
      let v;
      if (t[i] === "-") { i++; return -atom(); }
      if (t[i] === "(") { i++; v = sum(); if (t[i++] !== ")") bad(); }
      else { const m = /^(\d+\.?\d*|\.\d+)/.exec(t.slice(i)); if (!m) bad(); i += m[0].length; v = Number(m[0]); }
      while (t[i] === "%") { i++; v /= 100; }
      return v;
    };
    const prod = () => { let v = atom(); while (t[i] === "*" || t[i] === "/") { const o = t[i++], b = atom(); v = o === "*" ? v * b : v / b; } return v; };
    const sum = () => { let v = prod(); while (t[i] === "+" || t[i] === "-") { const o = t[i++], b = prod(); v = o === "+" ? v + b : v - b; } return v; };
    try { const v = sum(); return i === t.length && isFinite(v) ? Math.round(v * 100) / 100 : null; } catch (e) { return null; }
  }

  const near = (a, b) => Math.abs(a - b) < 0.005;
  // Net debit (+) or credit (-) for each account, so one compound entry and several small ones both work.
  function net(lines) {
    const m = {};
    lines.forEach(l => { m[l.acct] = (m[l.acct] || 0) + (l.dr || 0) - (l.cr || 0); });
    return m;
  }
  function equal(a, b) {
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every(x => x in b && near(a[x], b[x]));
  }

  /* lines: [{acct, dr, cr}] as typed.
     ans: { lines, mistakes: [{lines, msg}], why: {account: msg}, side: {account: msg}, amt: {account: msg}, missing: {account: msg} } */
  function gradeEntry(lines, ans) {
    const used = lines.filter(l => l.acct || l.dr || l.cr || l.bad);
    const tip = msg => ({ ok: false, tip: true, msg }), no = msg => ({ ok: false, msg });
    if (used.some(l => l.bad)) return tip("One amount can't be read. Use a number like 2,150 or arithmetic like 43,000-1,200.");
    if (used.length < 2) return tip("An entry needs at least one debit and one credit.");
    if (used.some(l => !l.acct)) return tip("One line has an amount but no account.");
    if (used.some(l => !l.dr && !l.cr)) return tip("One line has an account but no amount.");
    if (used.some(l => l.dr && l.cr)) return tip("Each line is a debit or a credit, not both.");
    if (used.some(l => l.dr < 0 || l.cr < 0)) return tip("Use positive amounts. Put a decrease on the other side instead.");
    const want = net(ans.lines), got = net(used);
    if (equal(want, got)) return { ok: true };
    const flipped = {}; Object.keys(want).forEach(k => flipped[k] = -want[k]);
    if (equal(flipped, got)) return no("The accounts and amounts are right, but every debit and credit is reversed.");
    const m = (ans.mistakes || []).find(x => equal(net(x.lines), got));
    if (m) return no(m.msg);
    const get = (o, k) => (o || {})[k];
    for (const k in got) if (!(k in want)) return no(get(ans.why, k) || `${k} doesn't belong in this entry.`);
    for (const k in got) if (near(got[k], 0)) return no(`${k} is debited and credited for the same amount, so it cancels out. Keep only one side.`);
    // A forgotten account often throws Cash off too, so name the forgotten one first
    for (const k in want) if (!(k in got)) return no(get(ans.missing, k) || "One account is still missing. Read the facts again and ask what else changed.");
    for (const k in got) if (Math.sign(got[k]) !== Math.sign(want[k]))
      return no(get(ans.side, k) || `${k} is on the wrong side. It should be ${want[k] > 0 ? "debited" : "credited"} here.`);
    for (const k in want) if (!near(want[k], got[k])) {
      const times = used.filter(l => l.acct === k).length;
      return no((times > 1 ? `${k} is on ${times} lines that add up to ${money(Math.abs(got[k]))}. ` : "") + (get(ans.amt, k) || `The amount for ${k} isn't right yet.`));
    }
    return no("Not yet. Compare each line with the facts.");
  }

  const api = { calc, net, equal, gradeEntry };
  if (typeof module !== "undefined") { module.exports = api; return; }

  // Scrolls only as far as needed to show el, clear of anything pinned over it (mark that with data-cover).
  function reveal(el, top) {
    const c = document.querySelector("[data-cover]"), r = el.getBoundingClientRect();
    let from = 8;
    if (c && !c.contains(el)) {
      const s = getComputedStyle(c), k = c.getBoundingClientRect();
      if (s.position === "sticky" && k.left < r.right && r.left < k.right) from += k.height + parseFloat(s.top);
    }
    const to = innerHeight - 8;
    if (top || r.top < from || r.height > to - from) scrollBy({ top: r.top - from, behavior: "auto" });
    else if (r.bottom > to) scrollBy({ top: r.bottom - to, behavior: "auto" });
  }
  const say = (el, cls, msg) => { el.className = "fb " + (cls || ""); el.textContent = msg || ""; if (msg) reveal(el); };

  // A double-click or a quick second Enter counts once. Otherwise it would answer the next question, or count a mistake twice.
  const QUICK = 400;
  let tap = { t: -1e9, x: 0, y: 0 }, key = -1e9, enter = -1e9;
  const drop = e => { e.preventDefault(); e.stopPropagation(); };
  document.addEventListener("click", e => {
    if (!e.isTrusted || !e.target.closest("button") || e.target.closest(".addl, [data-tab]")) return;
    const t = e.timeStamp;
    if (e.detail === 0) { if (t - key < QUICK) drop(e); key = t; return; }
    if (e.detail > 1 || (t - tap.t < QUICK && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 24)) drop(e);
    tap = { t, x: e.clientX, y: e.clientY };
  }, true);
  document.addEventListener("keydown", e => {
    if (!e.isTrusted || e.key !== "Enter" || e.target.closest(".addl, [data-tab], a")) return;
    const t = e.timeStamp;
    if (e.repeat || t - enter < QUICK) drop(e);
    enter = t;
  }, true);
  // Turns typed arithmetic into its result when the student leaves the box.
  document.addEventListener("focusout", e => {
    if (!e.target.matches || !e.target.matches("input.amt")) return;
    const v = calc(e.target.value);
    if (v !== null) e.target.value = (v < 0 ? "-" : "") + num(v);
  });
  const entryTable = lines => `<table class="je"><thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${
    lines.map(l => `<tr><td class="${l.cr ? "in" : ""}">${l.acct}</td><td class="n mono">${l.dr ? num(l.dr) : ""}</td><td class="n mono">${l.cr ? num(l.cr) : ""}</td></tr>`).join("")}</tbody></table>`;

  /* journal(el, { accounts, rows, ans, label, good, onDone(how), onMiss }) */
  function journal(el, o) {
    let rows = 0;
    el.innerHTML = `<table class="je jf"><thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody></tbody><tfoot><tr><td></td><td class="n mono"></td><td class="n mono"></td></tr></tfoot></table>
      <button class="addl" type="button">Add a line</button><div class="fb" role="status" aria-live="polite"></div>
      <div class="row"><button class="b" type="button">Check entry</button><button class="b quiet" type="button">Show answer</button></div>`;
    const body = el.querySelector("tbody"), foot = el.querySelectorAll("tfoot td"), fb = el.querySelector(".fb"), [chk, show] = el.querySelectorAll(".row button");
    const add = () => {
      rows++;
      const tr = document.createElement("tr"), at = `${o.label}, line ${rows}`;
      tr.innerHTML = `<td><select class="pick" aria-label="${at} account"><option value="">Choose account</option>${o.accounts.map(a => `<option>${a}</option>`).join("")}</select></td>` +
        ["debit", "credit"].map(s => `<td class="n"><input class="amt" autocomplete="off" aria-label="${at} ${s}"></td>`).join("");
      body.append(tr);
    };
    for (let i = 0; i < (o.rows || 2); i++) add();
    const read = () => [...body.rows].map(tr => {
      const [a, b] = [...tr.querySelectorAll("input")].map(x => x.value.trim());
      return { acct: tr.querySelector("select").value, dr: calc(a), cr: calc(b), bad: (a && calc(a) === null) || (b && calc(b) === null) };
    });
    const totals = () => {
      const l = read(), d = l.reduce((s, x) => s + (x.dr || 0), 0), c = l.reduce((s, x) => s + (x.cr || 0), 0), eq = near(d, c);
      foot[0].textContent = d || c ? (eq ? "Balanced" : `Out of balance by ${money(Math.round(Math.abs(d - c) * 100) / 100)}`) : "";
      foot[0].className = eq ? "eq" : "off";
      foot[1].textContent = d ? num(d) : ""; foot[2].textContent = c ? num(c) : "";
    };
    const finish = (how, msg) => {
      el.innerHTML = entryTable(o.ans.lines) + `<div class="fb ${how === "ok" ? "ok" : "tip"}" role="status">${msg}</div>`;
      o.onDone(how);
      reveal(el.querySelector(".fb"));
    };
    el.oninput = totals;
    el.querySelector(".addl").onclick = () => { add(); body.lastChild.querySelector("select").focus(); };
    el.onkeydown = e => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); chk.click(); } };
    chk.onclick = () => {
      const g = gradeEntry(read(), o.ans);
      if (g.ok) return finish("ok", "Right. " + o.good);
      if (!g.tip) o.onMiss();
      say(fb, g.tip ? "tip" : "no", g.msg);
    };
    show.onclick = () => finish("shown", o.good);
  }
  const summary = (miss, shown) => shown ? "You used a shown answer this round. Try a new one on your own." : miss === 0 ? "No mistakes this round." : `${miss} ${miss === 1 ? "mistake" : "mistakes"} along the way.`;
  Object.assign(api, { say, reveal, journal, entryTable, summary });
  root.Ch7 = api;
})(typeof window !== "undefined" ? window : globalThis);
