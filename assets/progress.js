/* Keeps a student's work when the page is refreshed or reopened. Load it before every other script.
   Nothing leaves the student's browser (localStorage), so another device starts empty.

   How it works: a round always builds the same problem, so it is enough to remember what the student did
   (clicks, typing, Enter, drags) and do it again when the page loads. The widgets need no code of their own for this.
   A check of the text on the page is saved too. If the replay ends somewhere else, for example because the
   widget was changed in the meantime, the saved work is dropped and the round starts clean.

   Progress.open(round, start)   run start(round), then bring back saved work. For pages with a round number.
   Progress.last()               the round to reopen when the address has none, or null
   Progress.deal(start, carry)   for pages without round numbers: returns deal(), which starts a new problem.
                                 The first call reopens the last one. carry() may return something the next
                                 problem depends on; start receives it.
   Progress.keep(name, value)    a value for the whole page, across rounds. Without value: reads it.
   Put data-keep on an element that shows kept values, so it isn't part of the text check. */
(function () {
  "use strict";
  const KEY = "acct-widgets:" + (location.pathname.split("/").pop() || "index"), ROUNDS = 3;
  const realNow = performance.now.bind(performance), realRandom = Math.random, realTimeout = window.setTimeout.bind(window);

  /* ---------- storage ---------- */
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.rounds) return s; } catch (e) { /* blocked or damaged */ }
    return { last: null, keep: {}, rounds: {} };
  }
  function store(s) {
    // Oldest rounds go first, and when the browser is out of room only the current one stays.
    const ids = Object.keys(s.rounds).sort((a, b) => s.rounds[b].at - s.rounds[a].at);
    for (const n of [ROUNDS, 1]) {
      ids.splice(n).forEach(id => delete s.rounds[id]);
      try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { /* full or blocked */ }
    }
    return false;
  }

  /* ---------- clock ----------
     Some widgets ignore a press that comes too soon after the last step. The clock carries on from the saved
     work, so those checks see the same gaps during the replay and sensible ones after it. Checks that stop an
     event before it reaches its button must let replayed ones through (isTrusted is false). */
  let shift = 0, frozen = null;
  const now = () => frozen === null ? realNow() + shift : frozen;
  performance.now = now;

  /* ---------- where an element is ---------- */
  function pathOf(n) {
    const p = [];
    while (n && n.parentElement && n.parentElement !== document.body) { p.unshift([...n.parentElement.children].indexOf(n)); n = n.parentElement; }
    if (!n || n === document.body || n === document.documentElement || !n.parentElement) return "";
    p.unshift(n.tagName + [...document.body.children].filter(x => x.tagName === n.tagName).indexOf(n));
    return p.join("/");
  }
  function find(path) {
    if (!path) return document.body;
    const [top, ...rest] = path.split("/"), m = /^(.*?)(\d+)$/.exec(top);
    return rest.reduce((n, i) => n && n.children[i], [...document.body.children].filter(x => x.tagName === m[1])[m[2]]);
  }

  /* ---------- what the page says ----------
     Hidden parts don't count: a section can still hold text from the round before until it opens. */
  const SKIP = "[hidden], [data-keep], [data-round], #roundNo, script";       // the round number changes before the round does
  function print() {
    let s = "";
    const walk = n => {
      if (n.nodeType === 3) s += n.data;
      else if (n.nodeType === 1 && !n.matches(SKIP)) {
        if (/^(INPUT|SELECT)$/.test(n.tagName)) s += "[" + (/^(radio|checkbox)$/.test(n.type) ? n.checked : n.value) + "]";
        n.childNodes.forEach(walk);
      }
    };
    document.querySelectorAll("main, .coach").forEach(walk);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
    return h;
  }

  /* ---------- recording ----------
     An entry is [type, path, time, sameTask, ...details]. */
  let round = null, log = [], began = 0, carried, replaying = false, dirty = false, sameTask = false, soon = 0, typing = null;
  const toggles = n => n.tagName === "INPUT" && /^(radio|checkbox)$/.test(n.type);
  function details(e) {
    const t = e.target;
    switch (e.type) {
      case "click": {
        const l = t.closest("label");                       // the browser sends a second click to the label's box
        return e.target.closest("a[href]") || (l && l.control && l.control !== t && !t.closest("button, input, select")) ? null : [e.detail, e.clientX, e.clientY];
      }
      case "keydown":
        if (/^(Tab|Shift|Control|Alt|Meta|CapsLock|Dead|Process|Unidentified)$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return null;
        return e.key !== "Enter" && t.matches("input, select") ? null : [e.key];
      case "input": case "change": return toggles(t) ? null : [t.value];
      default: return [];
    }
  }
  function record(e) {
    if (!e.isTrusted || replaying || round === null) return;
    const t = e.target;
    if (!t || t.nodeType !== 1 || t.closest(".progress-note")) return;
    const d = details(e);
    if (!d) return;
    const entry = [e.type, /^mouse/.test(e.type) ? "" : pathOf(t), +now().toFixed(1), sameTask ? 1 : 0, ...d];
    const add = () => {
      const p = log[log.length - 1];
      if (e.type === "input" && p && p[0] === "input" && p[1] === entry[1]) log.pop();   // keep the text, not every letter
      log.push(entry); dirty = true;
      if (!sameTask) { sameTask = true; realTimeout(() => { sameTask = false; }); }
      clearTimeout(soon); soon = realTimeout(() => { if (dirty) save(); }, 50);          // after anything the widget put off
    };
    // A widget may stop a double press before it reaches the element. Then it did nothing, so it isn't work to repeat.
    if (t === document.body || /^(mouse|blur|focus)/.test(e.type)) return add();
    const arrived = x => { t.removeEventListener(e.type, arrived, true); if (x === e) add(); };
    t.addEventListener(e.type, arrived, true);
  }
  ["click", "keydown", "input", "change", "focus", "blur", "mousedown", "mouseup", "dragstart", "drop", "dragend"].forEach(t => window.addEventListener(t, record, true));

  function save() {
    dirty = false;
    if (round === null) return;
    const s = load();
    s.rounds[round] = { at: Date.now(), began, carry: carried, log, print: print() };
    s.last = round;
    store(s);
  }
  window.addEventListener("pagehide", () => { if (dirty) save(); });

  /* ---------- replay ---------- */
  function run(entries) {
    const proto = HTMLElement.prototype, EP = Element.prototype, timers = [];
    const swap = [[window, "setTimeout", (f, ms, ...a) => { timers.push([frozen + (+ms || 0), () => f(...a)]); return 0; }],
      [window, "requestAnimationFrame", () => 0], [window, "scrollTo", () => {}], [window, "scrollBy", () => {}],
      [EP, "scrollIntoView", () => {}], [proto, "focus", () => {}], [proto, "blur", () => {}]].map(([o, k, f]) => {
      const own = Object.getOwnPropertyDescriptor(o, k), old = o[k]; o[k] = f;
      return () => { if (own) Object.defineProperty(o, k, own); else { delete o[k]; if (o[k] !== old) o[k] = old; } };
    });
    const due = until => {
      for (let i = 0; i < 1000; i++) {
        timers.sort((a, b) => a[0] - b[0]);
        if (!timers.length || timers[0][0] > until) return;
        const [at, f] = timers.shift(); frozen = Math.max(frozen, at); f();
      }
    };
    let active = null, data = null, ok = true;
    typing = null;
    frozen = began;
    try {
      for (const [type, path, at, joined, a, b, c] of entries) {
        if (!joined) due(at);
        frozen = Math.max(frozen, at);
        const n = find(path);
        if (type === "blur") {
          if (typing && typing.n === n) typing = null;
          if (n && n === active) { active = null; send(n, new FocusEvent("blur")); send(n, new FocusEvent("focusout", { bubbles: true })); }
          continue;
        }
        if (!n || (type === "change" && !n.matches("input, select"))) {
          // A box that is replaced by its answer sends a last change on its way out. There is nothing left to repeat it on.
          if (type === "change" || type === "focus") continue;
          ok = false; break;
        }
        const o = { bubbles: true, cancelable: true };
        if (type === "focus") active = n;
        else if (type === "click") send(n, new MouseEvent(type, { ...o, detail: a, clientX: b, clientY: c, view: window }));
        else if (type === "keydown") send(n, new KeyboardEvent(type, { ...o, key: a }));
        else if (type === "input") { if (!typing || typing.n !== n) typing = { n, before: n.value }; n.value = a; send(n, new Event(type, { bubbles: true })); }
        else if (type === "change") { typing = null; send(n, new Event(type, { bubbles: true })); }
        else if (/^mouse/.test(type)) send(n, new MouseEvent(type, { ...o, view: window }));
        else { if (type === "dragstart") data = new DataTransfer(); send(n, new DragEvent(type, { ...o, dataTransfer: data })); }
        if (!replaying) { ok = false; break; }
      }
      due(Infinity);
    } finally {
      swap.forEach(undo => undo());
      shift = frozen + 1000 - realNow(); frozen = null;
    }
    return ok;
  }
  const send = (n, e) => n.dispatchEvent(e);

  // The student was still typing. Type it again for real, so that leaving the box or pressing Enter counts as an edit.
  function resume({ n, before }) {
    if (!n.isConnected || n.readOnly || n.disabled || !n.matches("input")) return;
    const text = n.value, quiet = e => e.stopImmediatePropagation();      // the page has already seen this text
    n.value = before; n.focus({ preventScroll: true }); n.select();
    window.addEventListener("input", quiet, true);
    if (!document.execCommand(text ? "insertText" : "delete", false, text) || n.value !== text) n.value = text;
    window.removeEventListener("input", quiet, true);
  }

  function restore(saved) {
    replaying = true;
    let ok = false;
    try { ok = run(saved.log) && print() === saved.print; } catch (e) { /* counts as not restored */ }
    if (ok && typing) resume(typing);
    replaying = false;
    if (ok) { log = saved.log; return note(); }
    const s = load(); delete s.rounds[round];
    const gone = store(s) && !load().rounds[round];
    round = null; log = [];
    if (gone) location.reload();
  }

  function note() {
    if (document.querySelector(".progress-note")) return;
    const box = document.createElement("aside"), text = document.createElement("span");
    box.className = "progress-note"; box.setAttribute("aria-label", "Saved work");
    box.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 14px;padding:4px 16px;background:#fef3c7;color:#1c1917;border-bottom:1px solid #d97706;font-size:14.5px;line-height:1.4;text-align:center";
    const btn = (label, f) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = f;
      b.style.cssText = "border:0;background:none;color:#92400e;text-decoration:underline;font:inherit;font-weight:bold;min-height:40px;padding:4px 6px;cursor:pointer"; return b;
    };
    const first = () => { text.textContent = "Your work on this round was saved in this browser."; box.replaceChildren(text, btn("Start this round over", ask)); };
    const ask = () => {
      text.textContent = "This erases your work on this round.";
      box.replaceChildren(text, btn("Keep my work", first), btn("Erase it", () => {
        const s = load(); delete s.rounds[round];
        if (typeof round === "string") s.rounds[round] = { at: Date.now(), began: 0, carry: carried, log: [], print: 0 };
        store(s); round = null; log = []; location.reload();
      }));
    };
    first();
    document.querySelector("main").before(box);
  }

  /* ---------- rounds ---------- */
  // The press on New round belongs to no round. True if there was one just now.
  function leave() {
    const p = log[log.length - 1], pressed = !!p && p[0] === "click" && now() - p[2] < 300;
    if (pressed) { log.pop(); if (log.length) save(); }
    return pressed;
  }
  function open(id, start, carry, isNew) {
    if (replaying) { replaying = false; return; }      // only possible when the saved work no longer fits the page
    const pressed = leave(), saved = !pressed && !isNew && load().rounds[id];
    const box = document.querySelector(".progress-note"); if (box) box.remove();
    const back = saved && saved.log.length > 0;
    round = null; if (back) frozen = saved.began;      // the round starts at the same time as before
    began = +now().toFixed(1);
    try { start(); } finally { if (!back) frozen = null; }
    round = id; log = []; carried = carry; dirty = false;
    if (back) {
      const go = () => restore(saved);
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go, { once: true }); else go();
    } else if (pressed || isNew) save();
  }

  function seeded(a) {                       // mulberry32, as in exercise.js
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  window.Progress = {
    open: (n, start) => open(n, () => start(n)),
    last: () => load().last,
    deal(start, carry) {
      let first = true;
      return () => {
        const s = load(), mine = (history.state || {}).round, old = first ? [mine, s.last].find(id => id && s.rounds[id]) : null;
        const id = old || "p" + Math.floor(realRandom() * 4294967296), c = old ? s.rounds[old].carry : carry ? carry() : undefined;
        first = false;
        history.replaceState({ round: id }, "");
        open(id, () => { Math.random = seeded(Number(id.slice(1))); start(c); }, c, !old);
      };
    },
    keep(name, value) {
      const s = load();
      if (value === undefined) return s.keep[name];
      s.keep[name] = value; store(s);
    }
  };
})();
