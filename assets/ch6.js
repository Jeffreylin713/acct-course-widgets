/* Shared pieces for Chapter 6 widgets: answer grading and the step-by-step page.
   A step has phases, solved in order:
     { type: "choice", ask, options: [{ id, label, ok, msg }] }
     { type: "fields", ask, fields: [{ id, label, note, ans, tol, unit, wrong: [[value, msg]], hint, ok }] }
     { type: "entry", ask, accounts, ans: { account: debit(+) or credit(-) }, wrong: [{ net, msg }], hints: { account: msg }, why }  */
(function (root) {
  const X = typeof module !== "undefined" ? require("./exercise.js") : root.Exercise;
  const { num, money } = X;

  // Like Exercise.parse, but allows a negative number: -5, (5), and a trailing %.
  function parseSigned(s) {
    let t = String(s).replace(/[$,\s%]/g, "").replace(/[\u2212\u2013]/g, "-"), neg = false;
    const m = /^\((.+)\)$/.exec(t); if (m) { neg = true; t = m[1]; }
    if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(t)) return null;
    const v = Number(t); return neg ? -Math.abs(v) : v;
  }

  function gradeField(f, raw) {
    let v = parseSigned(raw);
    if (v === null) return { blank: true, ok: false, msg: f.unit === "%" ? "Enter a percentage as a number, like 45." : f.millions ? "Enter a plain number in millions, like 55." : "Enter a number." };
    if (f.unit === "%" && v > 0 && v <= 1 && f.ans > 1) v *= 100;      // 0.25 typed for 25%
    if (Math.abs(v - f.ans) <= (f.tol || 0) + 0.005) return { ok: true, msg: f.ok || "" };
    if (f.millions && f.ans && Math.abs(v / 1e6 - f.ans) <= (f.tol || 0) + 0.005) return { blank: true, ok: false, msg: `Right amount, but this page is in millions. Enter ${f.ans < 0 ? "\u2212" : ""}${num(f.ans)}.` };
    for (const [w, msg] of f.wrong || []) if (Math.abs(v - w) <= 0.051) return { ok: false, msg };
    if (f.ans < 0 && Math.abs(v + f.ans) <= (f.tol || 0) + 0.005) return { ok: false, msg: "Right size, wrong sign. This one is a loss, so enter it with a minus sign." };
    if (f.ans > 0 && Math.abs(v + f.ans) <= (f.tol || 0) + 0.005) return { ok: false, msg: "Right size, but it shouldn't be negative. Leave off the minus sign or parentheses." };
    return { ok: false, msg: f.hint };
  }

  const clean = net => Object.fromEntries(Object.entries(net).filter(([, v]) => Math.abs(v) >= 0.005));
  function sameNet(a, b) {
    a = clean(a); b = clean(b);
    const k = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...k].every(x => Math.abs((a[x] || 0) - (b[x] || 0)) < 0.005);
  }
  // net: { account: debits minus credits }
  function gradeEntry(e, net) {
    const got = clean(net), want = clean(e.ans), accts = Object.keys(got);
    if (!accts.length) return { ok: false, blank: true, msg: "Enter at least one debit and one credit. Leave accounts you don't need blank." };
    if (sameNet(got, want)) return { ok: true, msg: e.why };
    const bad = e.accounts.filter(a => Math.abs((got[a] || 0) - (want[a] || 0)) >= 0.005);
    for (const w of e.wrong || []) if (sameNet(got, w.net)) return { ok: false, bad, msg: w.msg };
    if (sameNet(got, Object.fromEntries(Object.entries(want).map(([a, v]) => [a, -v])))) return { ok: false, bad, msg: "The amounts are right, but every debit and credit is flipped." };
    const extra = bad.find(a => got[a] && !want[a]);
    const flip = bad.find(a => got[a] && want[a] && Math.abs(got[a] + want[a]) < 0.005);
    const diff = accts.reduce((s, a) => s + got[a], 0);
    let msg;
    if (flip) msg = `${flip} has the right amount on the wrong side.`;
    else if (extra) msg = (e.hints && e.hints[extra]) || `${extra} doesn't belong in this entry.`;
    else msg = (e.hints && e.hints[bad[0]]) || `Check ${bad[0]}.`;
    if (Math.abs(diff) >= 0.005) msg += ` Also, debits and credits differ by ${money(Math.abs(diff))}.`;
    return { ok: false, bad, msg };
  }

  // Debits first, then credits, in the order accounts are listed.
  function entryLines(e) {
    const w = clean(e.ans), a = e.accounts.filter(x => w[x]);
    return a.filter(x => w[x] > 0).concat(a.filter(x => w[x] < 0)).map(x => ({ account: x, dr: w[x] > 0 ? w[x] : 0, cr: w[x] < 0 ? -w[x] : 0 }));
  }

  const api = { parseSigned, gradeField, gradeEntry, entryLines, sameNet };
  if (typeof module !== "undefined") { module.exports = api; return; }

  const entryTable = (e, cap) => `<table class="je">${cap ? `<caption>${cap}</caption>` : ""}<thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${
    entryLines(e).map(l => `<tr><td class="${l.cr ? "in" : ""}">${l.account}</td><td class="n mono">${l.dr ? num(l.dr) : ""}</td><td class="n mono">${l.cr ? num(l.cr) : ""}</td></tr>`).join("")}</tbody></table>`;

  // Drops the second half of a double click, double Enter or held Enter after the page has moved on,
  // so it can't answer a question the student hasn't seen. Call moved() whenever the page changes under the pointer.
  function guard(ms = 600) {
    let t = -Infinity;
    return { moved: () => { t = performance.now(); }, early: () => performance.now() - t < ms };
  }

  /* Draws the steps into el. onChange(doneCount) runs after each finished phase;
     doneCount(i) is how many phases of step i are finished. finish(stats) returns the closing box. */
  function stepper({ el, steps, onChange, finish, onAgain }) {
    const S = steps.map(() => ({ at: 0, shown: false, fbs: [] }));
    const g = guard();
    let misses = 0, shownAny = false, last = "";
    const miss = key => { if (key !== last) misses++; last = key; };      // pressing Check twice on the same answer counts once
    const cur = () => S.findIndex((s, i) => s.at < steps[i].phases.length);
    const progress = i => S[i].at;
    const id = (i, p, k) => `s${i}p${p}k${k}`;

    function phaseHTML(i, p) {
      const ph = steps[i].phases[p], s = S[i], done = p < s.at;
      const fb = s.fbs[p] || {}, box = `<div class="fb ${fb.cls || ""}" id="${id(i, p, "fb")}" role="status" aria-live="polite">${fb.msg || ""}</div>`;
      const btns = `<div class="row"><button class="b" data-check>${ph.type === "entry" ? "Post entry" : "Check"}</button><button class="b quiet" data-show>Show answer</button></div>`;
      let h = `<div class="phase" data-p="${p}"><h3>${ph.ask}</h3>`;
      if (ph.type === "choice") h += done ? `<p style="margin:0"><span class="tick">✓</span> ${ph.options.find(o => o.ok).label}</p>`
        : `<div class="choices">${ph.options.map(o => `<button data-o="${o.id}">${o.label}</button>`).join("")}</div>`;
      else if (ph.type === "fields") h += `<div class="lines">${ph.fields.map((f, k) => `<label ${done ? "" : `for="${id(i, p, k)}"`}>${f.label}${f.note ? `<small>${f.note}</small>` : ""}</label>` +
        (done ? `<span class="mono">${num(f.ans)}</span>` : `<input class="amt" id="${id(i, p, k)}" inputmode="decimal" autocomplete="off" placeholder="0">`)).join("")}</div>`;
      else h += done ? entryTable(ph) : `<table class="je"><thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody>${ph.accounts.map((a, k) =>
        `<tr><td>${a}</td><td class="n"><input class="amt" id="${id(i, p, "d" + k)}" inputmode="decimal" autocomplete="off" aria-label="${a} debit"></td><td class="n"><input class="amt" id="${id(i, p, "c" + k)}" inputmode="decimal" autocomplete="off" aria-label="${a} credit"></td></tr>`).join("")}</tbody></table><p class="small">Leave accounts you don't need blank.</p>`;
      return h + box + (done || ph.type === "choice" ? "" : btns) + `</div>`;
    }
    function draw() {
      const c = cur();
      el.innerHTML = steps.map((st, i) => {
        const n = st.phases.length, done = S[i].at >= n, wait = c >= 0 && i > c;
        const head = `<h2 tabindex="-1">${i + 1}. ${st.title}${st.when ? ` <span class="when">${st.when}</span>` : ""}</h2>`;
        if (wait) return `<section class="box step wait" data-i="${i}">${head}</section>`;
        let h = ""; for (let p = 0; p <= Math.min(S[i].at, n - 1); p++) h += phaseHTML(i, p);
        return `<section class="box step ${done ? (S[i].shown ? "shown" : "done") : ""}" data-i="${i}">${head}<p class="facts">${st.text}</p>${h}</section>`;
      }).join("") + (c < 0 ? `<section class="box finish" tabindex="-1">${finish({ misses, shown: shownAny })}<div class="row"><button class="b gold" data-again>New round</button></div></section>` : "");
    }
    function advance(i, p, cls, msg) {
      S[i].at = p + 1; S[i].fbs[p] = { cls, msg };
      draw(); g.moved(); onChange(progress);
      const c = cur(), sec = c < 0 ? el.querySelector(".finish") : el.querySelector(`[data-i="${c}"]`);
      const next = c < 0 ? sec : c === i ? sec.querySelector(`[data-p="${p + 1}"] input, [data-p="${p + 1}"] button`) : sec.querySelector("h2");
      next.focus({ preventScroll: true });
      (c === i ? sec.querySelector(`[data-p="${p + 1}"]`) : c < 0 ? sec : sec).scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    }
    const say = (i, p, cls, msg) => { const b = document.getElementById(id(i, p, "fb")); b.className = "fb " + cls; b.textContent = msg; };
    const mark = (e, ok) => { e.classList.toggle("ok", ok === true); e.classList.toggle("no", ok === false); };

    function check(i, p) {
      const ph = steps[i].phases[p], $ = k => document.getElementById(id(i, p, k));
      if (ph.type === "fields") {
        const res = ph.fields.map((f, k) => gradeField(f, $(k).value));
        res.forEach((r, k) => mark($(k), r.blank ? null : r.ok));
        if (res.every(r => r.ok)) return advance(i, p, "ok", ph.why || "Right.");
        const k = res.findIndex(r => !r.ok && !r.blank);
        if (k < 0) return say(i, p, "tip", "Fill in the empty boxes with numbers, like 12,000.");
        miss(id(i, p, "") + ph.fields.map((f, k) => $(k).value).join("|")); return say(i, p, "no", (ph.fields.length > 1 ? ph.fields[k].label + ": " : "") + res[k].msg);
      }
      const net = {}; let bad = false;
      ph.accounts.forEach((a, k) => ["d", "c"].forEach(sd => {
        const e = $(sd + k), t = e.value.trim(); mark(e, null); if (!t) return;
        const v = X.parse(t); if (v === null) { bad = true; mark(e, false); return; }
        net[a] = (net[a] || 0) + (sd === "d" ? v : -v);
      }));
      if (bad) return say(i, p, "tip", "Use plain positive numbers, like 12,000. The column shows whether it's a debit or a credit.");
      const r = gradeEntry(ph, net);
      if (r.ok) return advance(i, p, "ok", "Posted. " + r.msg);
      if (r.blank) return say(i, p, "tip", r.msg);
      miss(id(i, p, "") + JSON.stringify(net));
      ph.accounts.forEach((a, k) => ["d", "c"].forEach(sd => { const e = $(sd + k); if (e.value.trim()) mark(e, !r.bad.includes(a)); }));
      say(i, p, "no", r.msg);
    }
    el.onclick = e => {
      const b = e.target.closest("button"); if (!b || g.early()) return;
      if ("again" in b.dataset) return onAgain();
      const i = +b.closest("[data-i]").dataset.i, p = +b.closest("[data-p]").dataset.p, ph = steps[i].phases[p];
      if (b.dataset.o) {
        const o = ph.options.find(x => x.id === b.dataset.o);
        if (o.ok) return advance(i, p, "ok", o.msg);
        miss(id(i, p, o.id)); return say(i, p, "no", o.msg);
      }
      if ("check" in b.dataset) return check(i, p);
      if ("show" in b.dataset) { S[i].shown = shownAny = true; advance(i, p, "tip", ph.why || "Look at how each number was built, then go on."); }
    };
    el.onkeydown = e => {
      if (e.key !== "Enter") return;
      if (e.repeat || g.early()) return e.preventDefault();
      if (e.target.tagName !== "INPUT") return;
      e.preventDefault(); check(+e.target.closest("[data-i]").dataset.i, +e.target.closest("[data-p]").dataset.p);
    };
    draw(); g.moved(); onChange(progress);
  }

  const score = ({ misses, shown }) => shown ? "You used a shown answer this round. Try a new one on your own." : misses === 0 ? "No mistakes this round." : `${misses} ${misses === 1 ? "mistake" : "mistakes"} along the way.`;

  // posts: [{ net, times }] in order. Shows every posting on its side, with the balance below.
  function tAccount(name, posts) {
    const L = [], R = []; let b = 0;
    posts.forEach(({ net, times = 1 }, i) => {
      const v = net[name]; if (!v) return; b += v * times;
      (v > 0 ? L : R).push(`<div class="mono ${i === posts.length - 1 ? "new" : ""}">${num(v)}${times > 1 ? ` × ${times}` : ""}</div>`);
    });
    return `<div class="tacc"><h3>${name}</h3><div class="sides"><div>${L.join("")}</div><div>${R.join("")}</div></div><div class="bal">${Math.abs(b) < 0.005 ? "Balance 0" : `Balance <span class="mono">${num(b)}</span> ${b > 0 ? "debit" : "credit"}`}</div></div>`;
  }
  root.Ch6 = Object.assign(api, { stepper, guard, entryTable, tAccount, score });
})(typeof window !== "undefined" ? window : globalThis);
