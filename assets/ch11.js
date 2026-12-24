/* Chapter 11 widgets: number boxes, choices, journal entries, and steps that open one after another. */
(function () {
  "use strict";
  const { num, money, rounds } = window.Exercise, L = window.Ch11Logic;

  const parse = s => window.Exercise.parse(String(s).trim().replace(/^\$?\s*\./, "0.")); // .6 means 0.6

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, "");
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    n.append(...kids.flat().filter(k => k != null));
    return n;
  }
  const html = (tag, cls, markup) => { const n = el(tag, { class: cls }); n.innerHTML = markup; return n; };
  const message = () => el("p", { class: "msg", "aria-live": "polite" });
  const say = (box, text, cls) => { box.textContent = text; box.className = "msg " + cls; };

  // Feedback for a known mistake. If two different mistakes give the same number, say neither, since we can't tell which it was.
  const mistake = (traps, v, tol) => {
    const hits = new Set((traps || []).filter(t => Math.abs(v - t[0]) <= tol).map(t => t[1]));
    return hits.size === 1 ? [...hits][0] : null;
  };

  /* ---------- score: only first tries count ---------- */
  class Game {
    constructor(total, onDone) { Object.assign(this, { total, onDone, done: 0, clean: 0, shown: 0 }); this.paint(); }
    step() { // each question gets its own record
      const s = { misses: 0, over: false };
      s.miss = () => ++s.misses;
      s.hit = shown => {
        if (s.over) return;
        s.over = true; this.done++;
        if (shown) this.shown++; else if (!s.misses) this.clean++;
        this.paint();
        if (this.done === this.total) this.onDone(this);
      };
      return s;
    }
    paint() {
      document.getElementById("prog").textContent = `${this.done} of ${this.total}`;
      document.getElementById("fill").style.width = this.done / this.total * 100 + "%";
    }
    summary() { return `${this.clean} of ${this.total} right on the first try${this.shown ? `, ${this.shown} shown` : ""}.`; }
  }

  /* ---------- one number ----------
     o: {label, note, want, traps: [[value, message]], ok, hint, tol, fmt, unit, onOk} */
  let ids = 0;
  function number(game, o) {
    const id = "f" + ++ids, box = message(), rec = game.step(), tol = o.tol == null ? 1 : o.tol, fmt = o.fmt || num;
    const input = el("input", { class: "amt", id, inputmode: "decimal", autocomplete: "off", placeholder: "?" });
    const finish = shown => {
      input.value = fmt(o.want); input.readOnly = true; input.className = "amt ok"; show.hidden = true;
      say(box, o.ok || "Right.", "ok"); rec.hit(shown); if (o.onOk) o.onOk();
    };
    const show = el("button", { type: "button", class: "link", hidden: true, onclick: () => finish(true) }, "Show me");
    input.addEventListener("change", () => {
      if (input.readOnly || !input.value.trim()) return;
      const v = parse(input.value);
      if (v === null) { input.className = "amt no"; return say(box, /^\s*\$?\s*[-\u2212(]/.test(input.value) ? "Enter it as a positive number, with no minus sign or parentheses." : `Enter numbers only, like ${o.unit ? "8" : "12,500"}.`, "tip"); }
      if (Math.abs(v - o.want) <= tol) return finish(false);
      input.className = "amt no";
      const t = mistake(o.traps, v, tol);
      if (o.millions && o.want && Math.abs(v - o.want * 1e6) < 1) return say(box, "Right idea. Enter it in millions, like the numbers in the problem.", "tip");
      const twice = rec.miss() >= 2;
      say(box, t || o.hint, "no"); show.hidden = !twice;
    });
    input.addEventListener("input", () => { if (!input.readOnly) input.className = "amt"; });
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
    return el("div", { class: "stp" }, el("div", { class: "ask" },
      el("label", { for: id }, o.label, o.note ? el("small", null, o.note) : null), el("span", { class: "in-wrap" }, input, o.unit ? el("span", null, o.unit) : null, show)), box);
  }

  /* ---------- one choice ---------- o: {label, note, options: [{t, ok, msg}], onOk} */
  function choice(game, o) {
    const box = message(), rec = game.step();
    const btns = o.options.map(x => el("button", { type: "button", onclick: () => {
      const b = btns[o.options.indexOf(x)];
      say(box, x.msg, x.ok ? "ok" : "no");
      if (!x.ok) { b.className = "no"; b.disabled = true; rec.miss(); return; }
      b.className = "ok"; btns.forEach(y => y.disabled = true); rec.hit(false); if (o.onOk) o.onOk();
    } }, x.t));
    return el("div", { class: "stp", role: "group", "aria-label": o.label }, el("div", { class: "lab" }, o.label, o.note ? el("small", null, o.note) : null), el("div", { class: "opts" }, btns), box);
  }

  /* ---------- journal entry ----------
     o: {title, date, want, accounts, ok, traps: {account: [[value, message]]}, tol, none, noneMsg, onOk}
     none: true shows a "No entry" button. An empty want means "No entry" is the answer; rows sets how many lines to draw. */
  function entry(game, o) {
    const rec = game.step(), box = message(), notes = el("ul"), read = i => parse(i.value) || null; // a 0 in the unused column counts as empty
    const rows = Array.from({ length: o.rows || o.want.length }, (_, k) => {
      const sel = el("select", { "aria-label": `Line ${k + 1} account` }, el("option", { value: "" }, "Choose account"), o.accounts.map(a => el("option", { value: a }, a)));
      const mk = s => el("input", { class: "amt", inputmode: "decimal", autocomplete: "off", "aria-label": `Line ${k + 1} ${s}` });
      const r = { sel, dr: mk("debit"), cr: mk("credit") };
      r.node = el("tr", null, el("td", null, sel), el("td", null, r.dr), el("td", null, r.cr));
      [sel, r.dr, r.cr].forEach(x => x.addEventListener("input", () => { r.node.className = ""; total(); }));
      [r.dr, r.cr].forEach(x => x.addEventListener("change", () => { const v = read(x); if (v !== null) x.value = v.toLocaleString("en-US"); }));
      return r;
    });
    const tdr = el("td"), tcr = el("td");
    const lines = () => rows.map(r => ({ account: r.sel.value, dr: read(r.dr), cr: read(r.cr) }));
    const total = () => { const e = L.checkEntry(lines(), o.want, o.tol); tdr.textContent = num(e.dr); tcr.textContent = num(e.cr); };
    const lock = shown => {
      rows.forEach(r => { r.node.className = o.want.length ? "ok" : ""; [r.sel, r.dr, r.cr].forEach(x => x.disabled = true); });
      if (!o.want.length) table.hidden = true;
      post.hidden = show.hidden = true; if (none) { none.disabled = true; none.hidden = !!o.want.length; }
      notes.replaceChildren(); total(); say(box, o.ok, "ok"); rec.hit(shown); if (o.onOk) o.onOk();
    };
    const fill = () => { rows.forEach((r, k) => { const w = o.want[k]; if (!w) return; r.sel.value = w.account; r.dr.value = r.cr.value = ""; r[w.side].value = num(w.amount); }); lock(true); };
    const show = el("button", { type: "button", class: "link", hidden: true, onclick: fill }, "Show me");
    const post = el("button", { type: "button", class: "b", onclick: () => {
      const got = lines(), e = L.checkEntry(got, o.want, o.tol);
      notes.replaceChildren(); // nothing from the last try stays behind
      if (e.ok) return lock(false);
      if (o.tol === 0 && got.some(l => Math.max(l.dr, l.cr) >= 1e6)) return say(box, "Enter the amounts in millions, like the numbers in the problem.", "tip");
      if (got.every(l => !l.account && l.dr === null && l.cr === null)) return say(box, "Pick the accounts and amounts first.", "tip");
      if (!o.want.length) { rec.miss(); show.hidden = rec.misses < 2; return say(box, o.noneMsg, "no"); }
      rows.forEach((r, k) => r.node.className = e.lines[k].ok ? "ok" : "no");
      notes.replaceChildren(...e.lines.flatMap((x, k) => {
        if (x.ok) return [];
        const v = got[k].dr !== null ? got[k].dr : got[k].cr, t = /is off/.test(x.msg) && mistake((o.traps || {})[got[k].account], v, o.tol == null ? 1 : o.tol);
        return [el("li", null, `Line ${k + 1}: ${t || x.msg}`)];
      }));
      const wrong = e.lines.some(x => !x.ok && !x.blank), close = e.lines.every(x => x.ok);
      say(box, close ? `Every line is within rounding, but debits and credits differ by ${money(Math.abs(e.dr - e.cr))}.` : "Not posted yet.", "no");
      if (wrong && rec.miss() >= 2) show.hidden = false;
    } }, "Post entry");
    const none = o.none ? el("button", { type: "button", class: "b quiet", onclick: () => {
      if (!o.want.length) return lock(false);
      if (rec.miss() >= 2) show.hidden = false; say(box, o.noneMsg, "no");
    } }, "No entry needed") : null;
    const table = el("table", null, el("thead", null, el("tr", null, el("th", null, "Account"), el("th", null, "Debit"), el("th", null, "Credit"))),
      el("tbody", null, rows.map(r => r.node)), el("tfoot", null, el("tr", null, el("td", null, "Total"), tdr, tcr)));
    total();
    return el("div", { class: "stp entry" }, el("div", { class: "lab" }, o.title), el("p", { class: "date" }, o.date), table, el("div", { class: "row" }, post, none, show), box, notes);
  }

  // A question that just appeared ignores clicks for a moment, so a double-click or double Enter can't answer it unseen.
  function shield(node) {
    const t = performance.now();
    node.addEventListener("click", e => { if (e.isTrusted && performance.now() - t < 450) { e.preventDefault(); e.stopPropagation(); } }, true);
    return node;
  }

  /* ---------- steps open one after another ----------
     steps: functions that take next() and return a node */
  function flow(host, steps, after) {
    const open = k => {
      if (k === steps.length) { if (after) after(); return null; }
      const n = steps[k](() => {
        const was = document.activeElement, m = open(k + 1);
        // Move on only if the student hasn't already clicked somewhere else.
        setTimeout(() => {
          const now = document.activeElement;
          if (!m || !m.isConnected || (now && now !== document.body && now !== was && !n.contains(now))) return;
          const f = m.querySelector("input,select,button");
          if (f) f.focus({ preventScroll: true });
          m.scrollIntoView({ block: "nearest" });
        }, 30);
      });
      host.append(k ? shield(n) : n);
      return n;
    };
    open(0);
  }

  function finish(host, title, ...lines) {
    host.hidden = false; host.className = "box end";
    host.replaceChildren(el("h2", null, title), ...lines.map(t => el("p", null, t)),
      el("div", { class: "row" }, el("button", { type: "button", class: "b gold", onclick: () => document.querySelector("[data-new-round]").click() }, "New round")));
  }

  function head(title) {
    document.querySelector(".ex-head").innerHTML = `<div class="wrap"><div><p class="sub">Intermediate Accounting I, Chapter 11</p><h1>${title}</h1></div>
      <div class="ex-tools"><span>Round <b data-round></b></span><span class="track"><i id="fill"></i></span><span id="prog"></span><button type="button" class="b gold" data-new-round>New round</button></div></div>`;
  }

  window.Ch11 = { el, html, Game, number, choice, entry, flow, shield, finish, head, num, money, rounds };
})();
