/* Chapter 10 widgets: shared page pieces (progress, number boxes, month bars, journal entry). */
(function () {
  "use strict";
  const L = window.Ch10, parse = L.read, { num, money, rounds } = window.Exercise;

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
  const say = (box, text, ok) => { box.textContent = text; box.className = "msg " + (ok ? "ok" : "no"); };
  const msgBox = () => el("p", { class: "msg", role: "status" });

  // A new step can slide in under the pointer. The second press of a double click belongs to the first thing clicked, so drop it.
  let pressed = null;
  document.addEventListener("click", e => {
    const t = e.target.closest("button") || e.target;
    if (e.detail > 1 && t !== pressed) { e.preventDefault(); e.stopPropagation(); return; }
    pressed = t;
  }, true);

  /* Steps open one after another. Each step is (box, done) => {...}. */
  class Lesson {
    constructor(root, total, finish) {
      Object.assign(this, { root, total, finish, done: 0, clean: 0, shown: 0, misses: {} });
      root.replaceChildren(); this.paint();
    }
    hit(id, shown) {
      this.done++;
      if (shown) this.shown++; else if (!this.misses[id]) this.clean++;
      this.paint();
    }
    // The same answer sent twice within a second is one try (a double click or a double Enter).
    miss(id, answer) {
      const now = performance.now(), last = this.last || {};
      this.last = { id, answer, now };
      if (answer != null && last.id === id && last.answer === answer && now - last.now < 1000) return this.misses[id];
      return (this.misses[id] = (this.misses[id] || 0) + 1);
    }
    paint() {
      document.getElementById("fill").style.width = this.done / this.total * 100 + "%";
      document.getElementById("prog").textContent = `${this.done} of ${this.total}`;
    }
    run(steps) {
      const open = i => {
        if (i === steps.length) {
          const box = el("section", { class: "box finish", role: "status" });
          this.finish(box);
          box.append(el("p", null, `${this.clean} of ${this.total} right on the first try${this.shown ? `, ${this.shown} shown` : ""}.`),
            el("div", { class: "row" }, el("button", { type: "button", class: "b gold", onclick: () => document.querySelector("[data-new-round]").click() }, "New round")));
          this.root.append(box); return;
        }
        const [title, how, build] = steps[i], box = el("section", { class: "box" }, el("h2", null, title), how && el("p", { class: "how" }, how));
        this.root.append(box);
        build(box, () => { open(i + 1); const n = this.root.lastElementChild; n.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });
      };
      open(0);
    }
    // Calls then() after n calls.
    after(n, then) { return () => { if (--n === 0) then(); }; }

    /* One number to work out. */
    ask(b, onOk) {
      const id = "f-" + b.id, msg = msgBox();
      const input = el("input", { class: "amt", id, inputmode: "decimal", autocomplete: "off", placeholder: "?" });
      const show = el("button", { type: "button", class: "lnk", hidden: true, onclick: () => right(true) }, "Show me");
      const right = shown => {
        input.value = b.unit === "%" ? b.ans : num(b.ans); input.readOnly = true; input.className = "amt ok"; show.hidden = true;
        say(msg, b.how, true); this.hit(b.id, shown); if (onOk) onOk();
      };
      let last = null; // the text already checked, so leaving the box doesn't check it twice
      input.addEventListener("input", () => { last = null; if (!input.readOnly) input.className = "amt"; });
      const check = () => {
        if (input.readOnly || !input.value.trim()) return;
        last = input.value;
        const r = L.check(b, parse(input.value));
        if (r.blank) r.msg = L.blankMsg(input.value);
        if (r.ok) return right(false);
        input.className = "amt no"; say(msg, r.msg, false);
        if (!r.blank && this.miss(b.id, input.value) >= 2) show.hidden = false;
      };
      input.addEventListener("blur", () => { if (input.value !== last) check(); });
      input.addEventListener("keydown", e => {
        if (e.key !== "Enter") return;
        e.preventDefault(); check();
        const next = input.readOnly ? [...this.root.querySelectorAll(".amt")].find(x => !x.readOnly && !x.disabled) : input;
        if (!next) return;
        next.focus({ preventScroll: true });
        next.closest(".ask, tr").scrollIntoView({ block: "nearest" });
      });
      return el("div", { class: "ask" }, el("label", { for: id }, b.label),
        el("div", { class: "fld" }, show, b.unit === "$" ? el("span", { class: "u" }, "$") : null, input, b.unit === "%" ? el("span", { class: "u" }, "%") : null), msg);
    }

    /* Buttons where one option is right. options: [[value, text]], grade(value) -> {ok, msg} */
    choose(id, name, options, grade, onOk) {
      const msg = msgBox(), group = el("div", { class: "opts", role: "group", "aria-label": name });
      options.forEach(([v, text]) => group.append(el("button", { type: "button", onclick: e => {
        const r = grade(v); group.querySelectorAll(".no").forEach(x => x.classList.remove("no"));
        e.currentTarget.classList.add(r.ok ? "ok" : "no"); say(msg, r.msg, r.ok);
        if (!r.ok) return this.miss(id);
        group.querySelectorAll("button").forEach(x => x.disabled = true); this.hit(id); if (onOk) onOk(v);
      } }, text)));
      return [group, msg];
    }

    /* One expenditure on a bar of n months. Click the first month that counts. */
    months(e, n, onOk) {
      const right = L.monthsLeft(e.date, n), msg = msgBox(), out = el("div", { class: "out" });
      const cells = el("div", { class: "cells", role: "group", "aria-label": `${e.label}: first month that counts`, style: `grid-template-columns:repeat(${n},minmax(0,1fr)) minmax(42px,1.6fr)` });
      const pick = i => {
        const guess = n - i, r = L.gradeMonths(e, guess, n);
        [...cells.children].forEach((c, k) => c.classList.toggle("in", guess === 0 ? k === n : k >= i && k < n));
        cells.className = "cells " + (r.ok ? "ok" : "no"); say(msg, r.msg, r.ok);
        if (!r.ok) return this.miss(e.id);
        [...cells.children].forEach(c => c.disabled = true);
        const w = e.amount * right / n;
        out.replaceChildren(el("span", null, `${money(e.amount)} × ${right}/${n}`), el("span", { class: "mono" }, money(w)));
        this.hit(e.id); onOk(w);
      };
      for (let i = 0; i < n; i++) cells.append(el("button", { type: "button", title: L.MONTHS[i], "aria-label": `From ${L.MONTHS[i]}`, onclick: () => pick(i) }, L.MONTHS[i][0]));
      cells.append(el("button", { type: "button", onclick: () => pick(n) }, "None"));
      return el("div", { class: "mrow" }, el("div", { class: "top" }, el("span", null, e.label), el("span", { class: "mono" }, money(e.amount))), cells, out, msg);
    }

    /* Journal entry. fixed: account names are given and only sides and amounts are asked. */
    journal(o, onOk) { // o: {id, date, want, accounts, fixed}
      const msg = msgBox(), list = el("ul", { class: "notes" }), tdr = el("td"), tcr = el("td");
      const rows = o.want.map((w, i) => {
        const line = `line ${i + 1}`, mk = s => el("input", { class: "amt", inputmode: "decimal", autocomplete: "off", placeholder: s, "aria-label": `${s}, ${o.fixed ? w.account : line}` });
        const sel = o.fixed ? null : el("select", { "aria-label": `Account, ${line}` }, el("option", { value: "" }, "Choose account"), o.accounts.map(a => el("option", { value: a }, a)));
        const r = { sel, dr: mk("Debit"), cr: mk("Credit"), acct: () => o.fixed ? w.account : sel.value };
        r.tr = el("tr", null, el("td", null, sel || w.account), el("td", { class: "n" }, r.dr), el("td", { class: "n" }, r.cr));
        [sel, r.dr, r.cr].forEach(x => x && x.addEventListener("input", () => { r.tr.className = ""; total(); }));
        [r.dr, r.cr].forEach(x => x.addEventListener("change", () => { const v = parse(x.value); if (v !== null) x.value = num(v); }));
        return r;
      });
      const read = () => L.checkEntry(rows.map(r => ({ account: r.acct(), dr: parse(r.dr.value), cr: parse(r.cr.value) })), o.want);
      const total = () => { const e = read(); tdr.textContent = num(e.dr); tcr.textContent = num(e.cr); };
      const lock = shown => {
        rows.forEach(r => { r.tr.className = "ok"; [r.sel, r.dr, r.cr].forEach(x => x && (x.disabled = true)); });
        post.hidden = show.hidden = true; list.replaceChildren(); total(); say(msg, "Posted. Debits equal credits.", true); this.hit(o.id, shown); onOk();
      };
      const show = el("button", { type: "button", class: "lnk", hidden: true, onclick: () => {
        rows.forEach((r, i) => { const w = o.want[i]; if (r.sel) r.sel.value = w.account; r.dr.value = r.cr.value = ""; r[w.side].value = num(w.amount); });
        lock(true);
      } }, "Show me");
      const post = el("button", { type: "button", class: "b", onclick: () => {
        const e = read(); if (e.ok) return lock(false);
        rows.forEach((r, i) => r.tr.className = e.notes[i].ok ? "ok" : "no");
        list.replaceChildren(...e.notes.filter(n => !n.ok).map(n => el("li", null, n.msg)));
        say(msg, "Not posted yet.", false);
        if (e.notes.some(n => !n.ok && !n.blank) && this.miss(o.id, JSON.stringify(rows.map(r => [r.acct(), r.dr.value, r.cr.value]))) >= 2) show.hidden = false;
      } }, "Post entry");
      total();
      return el("div", { class: "entry" }, el("table", { class: "je" }, el("thead", null, el("tr", null, el("th", null, o.date), el("th", null, "Debit"), el("th", null, "Credit"))),
        el("tbody", null, rows.map(r => r.tr)), el("tfoot", null, el("tr", null, el("td", null, "Total debits and credits"), tdr, tcr))), el("div", { class: "row" }, post, show), msg, list);
    }
  }
  window.Ch10UI = { el, money, num, Lesson, rounds };
})();
