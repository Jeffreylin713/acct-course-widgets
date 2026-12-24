/* Chapter 5 widgets: shared page pieces (rounds, progress, answer boxes, factor table, journal entry). */
(function () {
  "use strict";
  const L = window.Ch5Logic;

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, "");
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    n.append(...kids.filter(k => k != null));
    return n;
  }

  const val = x => typeof x === "function" ? x() : x;

  /* ---------- rounds: the number in the address bar is the problem ---------- */
  function round() {
    const m = /round=(\d{1,9})/.exec(location.hash);
    if (m) return Number(m[1]);
    const s = Progress.last() || 100000 + Math.floor(Math.random() * 900000);
    history.replaceState(null, "", "#round=" + s);
    return s;
  }
  function start(render) {
    const go = () => { const s = round(); document.getElementById("roundNo").textContent = "Round " + s; Progress.open(s, render); };   // progress.js brings back saved work
    document.getElementById("newRound").addEventListener("click", () => {
      location.hash = "round=" + (100000 + Math.floor(Math.random() * 900000));
      window.scrollTo({ top: 0 });
    });
    window.addEventListener("hashchange", go);
    go();
  }

  /* ---------- progress ---------- */
  class Game {
    constructor(total, onDone) {
      Object.assign(this, { total, onDone, done: new Set(), misses: {}, clean: 0, shown: 0 });
      this.paint();
    }
    hit(id, wasShown) {
      if (this.done.has(id)) return;
      this.done.add(id);
      if (wasShown) this.shown++; else if (!this.misses[id]) this.clean++;
      this.paint();
      if (this.done.size === this.total) this.onDone(this);
    }
    miss(id) { return (this.misses[id] = (this.misses[id] || 0) + 1); }
    paint() {
      document.getElementById("progressFill").style.width = (this.done.size / this.total * 100) + "%";
      document.getElementById("progressText").textContent = `${this.done.size} / ${this.total}`;
    }
    summary() {
      return `${this.clean} of ${this.total} steps right on the first try` + (this.shown ? `, ${this.shown} shown.` : ".");
    }
  }

  const messageBox = () => el("p", { class: "msg", "aria-live": "polite" });
  function say(box, text, ok) { box.textContent = text; box.className = "msg " + (ok ? "ok" : "no"); }

  // The "Show me" link appears after two misses.
  function shower(onShow) {
    const b = el("button", { type: "button", class: "show", hidden: true, onclick: onShow }, "Show me");
    return b;
  }

  /* Grading can add a line of text and move the page. If that happens while a mouse button is
     down, the click on the next button is lost, so wait until the click is finished. */
  let down = false; const later = [];
  document.addEventListener("mousedown", () => { down = true; }, true);
  document.addEventListener("mouseup", () => { down = false; setTimeout(() => later.splice(0).forEach(f => f()), 0); }, true);
  const settle = f => down ? later.push(f) : f();

  /* A fast double click, or Enter pressed twice, counts once. The next blank becomes active right after
     a correct pick, so the second press would answer it before the student has seen it. New round
     scrolls to the top, so a second click could also land on a menu link. */
  let last = null, lastAt = 0;
  document.addEventListener("click", e => {
    const t = e.target.closest("a, button");
    if (!t) return;
    const again = e.detail > 1 || (e.detail === 0 && e.isTrusted && t === last && e.timeStamp - lastAt < 500);
    last = t; lastAt = e.timeStamp;
    if (again) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* ---------- a box for one number ---------- */
  function numberBox(game, o) { // o: {id, label, check, answer, answerMsg, box, onOk, suffix}
    const input = el("input", { class: "amt", inputmode: "decimal", autocomplete: "off", "aria-label": o.label, placeholder: o.placeholder || "?" });
    const finish = (msg, wasShown) => {
      input.readOnly = true; input.classList.remove("bad"); input.classList.add("good"); show.hidden = true;
      say(o.box, msg, true); if (o.onOk) o.onOk(L.readNumber(input.value.replace(/%$/, ""))); game.hit(o.id, wasShown);
    };
    const show = shower(() => { input.value = val(o.answer); finish(val(o.answerMsg), true); });
    let edited = false; // grade once per edit, even if the student types the same number again
    const grade = () => {
      if (!edited || !input.isConnected || input.readOnly || !input.value.trim()) return;
      edited = false;
      const v = L.readNumber(input.value.replace(/%$/, "")), r = o.money && /[%％]\s*$/.test(input.value) ? { ok: false, msg: "This box needs a dollar amount, not a percent." } : o.check(v);
      if (r.ok) {
        if (o.money && Math.abs(v) >= 1000) input.value = v.toLocaleString("en-US", { maximumFractionDigits: 2 });
        return finish(r.msg, false);
      }
      input.classList.add("bad"); say(o.box, r.msg, false);
      if (!r.blank && game.miss(o.id) >= 2) show.hidden = false;
    };
    input.addEventListener("blur", () => settle(grade));
    input.addEventListener("input", () => { edited = true; if (input.classList.contains("bad")) { input.classList.remove("bad"); o.box.textContent = ""; } });
    input.addEventListener("keydown", e => { if (e.key === "Enter") input.blur(); });
    return el("span", { class: "fld" }, input, show);
  }

  /* ---------- factor table: pick a cell to fill the blank that is waiting ---------- */
  class FactorTable {
    constructor(panel, game, o) { // o: {kinds, rates, rows}
      Object.assign(this, { panel, game, o, kind: o.kinds[0], slots: [], active: null, pos: [1, 0] });
      panel.replaceChildren();
      this.title = el("p", { class: "tbl-for" });
      this.tabs = el("div", { class: "tabs", role: "group", "aria-label": "Factor tables" }, ...o.kinds.map(k =>
        el("button", { type: "button", "data-kind": k, onclick: () => { this.kind = k; this.draw(); } }, L.TABLES[k])));
      this.scroll = el("div", { class: "tbl-scroll" });
      panel.append(el("div", { class: "tbl-head" }, el("span", { class: "cap" }, "Factor table"),
        el("button", { type: "button", class: "tbl-close", "aria-label": "Close table", onclick: () => this.close() }, "Close")), this.title, this.tabs, this.scroll);
      this.scroll.addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (b) this.choose(b); });
      this.scroll.addEventListener("keydown", e => this.move(e));
      this.draw();
    }
    draw() {
      const { rates, rows } = this.o;
      this.tabs.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === this.kind));
      this.pos = [1, 0];
      this.scroll.innerHTML = `<table class="ft"><thead><tr><th>n</th>${rates.map(r => `<th>${r}%</th>`).join("")}</tr></thead><tbody>${
        Array.from({ length: rows }, (_, k) => k + 1).map(n => `<tr><th>${n}</th>${rates.map((r, c) =>
          `<td><button type="button" data-n="${n}" data-c="${c}" tabindex="${n === 1 && c === 0 ? 0 : -1}" aria-label="n ${n}, ${r} percent">${L.tableFactor(this.kind, n, r).toFixed(5)}</button></td>`).join("")}</tr>`).join("")}</tbody></table>`;
    }
    cell(n, c) { return this.scroll.querySelector(`button[data-n="${n}"][data-c="${c}"]`); }
    move(e) {
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const to = this.cell(this.pos[0] + d[0], this.pos[1] + d[1]);
      if (!to) return;
      this.cell(...this.pos).tabIndex = -1; to.tabIndex = 0; to.focus();
      this.pos = [+to.dataset.n, +to.dataset.c];
    }
    slot(o) { // o: {id, name, want, box, onOk}
      const s = { ...o };
      s.btn = el("button", { type: "button", class: "slot", onclick: () => { if (!s.done) this.activate(s, true); } }, "Pick factor");
      s.show = shower(() => this.fill(s, true));
      s.node = el("span", { class: "fld" }, s.btn, s.show);
      this.slots.push(s);
      if (!this.active) this.activate(s, false);
      return s.node;
    }
    activate(s, open) {
      if (this.active) this.active.btn.classList.remove("on");
      this.active = s; s.btn.classList.add("on");
      this.title.textContent = "Filling: " + s.name;
      if (open) this.panel.classList.add("open");
    }
    close() { this.panel.classList.remove("open"); }
    choose(b) {
      const s = this.active;
      if (!s) return;
      const n = +b.dataset.n, c = +b.dataset.c;
      this.cell(...this.pos).tabIndex = -1; b.tabIndex = 0; this.pos = [n, c];
      const r = L.checkFactor({ kind: this.kind, n, pct: this.o.rates[c] }, s.want);
      this.scroll.querySelectorAll(".hit,.miss").forEach(x => x.classList.remove("hit", "miss"));
      b.classList.add(r.ok ? "hit" : "miss");
      if (r.ok) return this.fill(s, false);
      s.btn.classList.add("bad"); say(s.box, r.msg, false);
      if (this.game.miss(s.id) >= 2) s.show.hidden = false;
      this.close();
    }
    fill(s, wasShown) {
      const w = s.want, f = L.tableFactor(w.kind, w.n, w.pct).toFixed(5);
      s.done = true; s.show.hidden = true; s.btn.textContent = f; s.btn.disabled = true;
      s.btn.classList.remove("bad", "on"); s.btn.classList.add("good");
      say(s.box, `${L.TABLES[w.kind]}, n = ${w.n}, ${w.pct}%: ${f}.`, true);
      if (this.active === s) this.active = null;
      this.close();
      const next = this.slots.find(x => !x.done);
      if (next && !this.active) this.activate(next, false);
      if (!next) this.title.textContent = "All factors are filled.";
      this.game.hit(s.id, wasShown);
      if (s.onOk) s.onOk();
    }
  }

  /* ---------- journal entry ---------- */
  function journal(game, o) { // o: {id, name, date, accounts, want, rows, notes, box, doneMsg, onOk}
    const name = o.name ? o.name + ", line" : "Line";
    const rows = Array.from({ length: o.rows || o.want.length }, (_, k) => {
      const sel = el("select", { "aria-label": `${name} ${k + 1} account` }, el("option", { value: "" }, "Choose account"), ...o.accounts.map(a => el("option", { value: a }, a)));
      const mk = side => el("input", { class: "amt", inputmode: "decimal", autocomplete: "off", "aria-label": `${name} ${k + 1} ${side}` });
      const r = { sel, dr: mk("debit"), cr: mk("credit") };
      r.node = el("tr", null, el("td", null, sel), el("td", null, r.dr), el("td", null, r.cr));
      [sel, r.dr, r.cr].forEach(x => x.addEventListener("input", () => { r.node.className = ""; total(); }));
      [r.dr, r.cr].forEach(x => x.addEventListener("change", () => { const v = L.readNumber(x.value); if (v >= 1000) x.value = v.toLocaleString("en-US", { maximumFractionDigits: 2 }); }));
      return r;
    });
    const tdr = el("td", { class: "mono" }), tcr = el("td", { class: "mono" });
    const read = () => rows.map(r => ({ account: r.sel.value, dr: L.readNumber(r.dr.value), cr: L.readNumber(r.cr.value) }));
    const total = () => { const e = L.checkEntry(read(), o.want, o.notes, !!o.rows); tdr.textContent = L.money(e.dr); tcr.textContent = L.money(e.cr); };
    const list = el("ul", { class: "je-notes" });
    const lock = (msg, wasShown) => {
      rows.forEach(r => { r.node.className = r.sel.value ? "good" : ""; [r.sel, r.dr, r.cr].forEach(x => x.disabled = true); });
      post.disabled = true; show.hidden = true; list.replaceChildren(); total(); say(o.box, msg, true); if (o.onOk) o.onOk(read()); game.hit(o.id, wasShown);
    };
    const show = shower(() => {
      const amounts = o.want.map(w => Math.round(w.show ? w.show() : w.amount.show));
      rows.forEach((r, k) => {
        const w = o.want[k]; r.sel.value = w ? w.account : ""; r.dr.value = r.cr.value = "";
        if (!w) return;
        r[w.side].value = amounts[k].toLocaleString("en-US");
      });
      lock(o.doneMsg, true);
    });
    const post = el("button", { type: "button", class: "gold", onclick: () => {
      const lines = read(), e = L.checkEntry(lines, o.want, o.notes, !!o.rows);
      if (e.ok) return lock(o.doneMsg, false);
      rows.forEach((r, k) => r.node.className = !e.lines[k].ok ? "bad" : lines[k].account ? "good" : "");
      list.replaceChildren(...e.lines.flatMap((x, k) => x.ok ? [] : [el("li", null, `Line ${k + 1}: ${x.msg}`)]));
      const wrong = e.lines.some(x => !x.ok && !x.blank);
      say(o.box, e.lines.every(x => x.ok) ? e.missing.length ? `These lines are right, but the entry is not finished. Debits and credits differ by ${L.money(Math.abs(e.gap))}.` : `Each line is close, but debits and credits differ by ${L.money(Math.abs(e.gap))}.` : "Not posted yet. See the notes below.", false);
      if ((wrong || e.lines.every(x => x.ok)) && game.miss(o.id) >= 2) show.hidden = false;
    } }, "Post entry");
    total();
    return el("div", { class: "je" }, el("p", { class: "je-date" }, o.date),
      el("table", null, el("thead", null, el("tr", null, el("th", null, "Account"), el("th", null, "Debit"), el("th", null, "Credit"))),
        el("tbody", null, ...rows.map(r => r.node)), el("tfoot", null, el("tr", null, el("td", null, "Total"), tdr, tcr))),
      el("div", { class: "row" }, post, show), o.box, list);
  }

  window.Ch5 = { el, start, Game, messageBox, say, shower, numberBox, FactorTable, journal };
})();
