/* Shared helpers for class-exercise widgets: seeded rounds, money, input parsing.
   A round number always rebuilds the same problem, so a class can work on one together. */
(function (root) {
  function rng(seed) {                       // mulberry32
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const r = {
      int: (a, b) => Math.floor(next() * (b - a + 1)) + a,
      step: (a, b, s) => r.int(Math.ceil(a / s), Math.floor(b / s)) * s,
      pick: arr => arr[Math.floor(next() * arr.length)],
      chance: p => next() < p,
      shuffle: arr => {
        const x = arr.slice();
        for (let i = x.length - 1; i > 0; i--) { const j = r.int(0, i); [x[i], x[j]] = [x[j], x[i]]; }
        return x;
      }
    };
    return r;
  }
  const num = n => Math.abs(n).toLocaleString("en-US");
  const money = n => (n < 0 ? "\u2212" : "") + "$" + num(n);
  // Accepts 12000, 12,000, $12,000.00, .5. Anything else, including a negative, is null.
  function parse(s) {
    const t = String(s).normalize("NFKC").replace(/[$,\s]/g, "");   // NFKC: full-width digits from an Asian keyboard
    return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
  }
  // Same, but also reads -500, \u2212500 and (500), so a page can explain what's wrong with a negative.
  function parseSigned(s) {
    const t = String(s).normalize("NFKC").replace(/[$,\s]/g, ""), m = /^(?:[-\u2212](.+)|\((.+)\))$/.exec(t);
    if (!m) return parse(t);
    const v = parse(m[1] || m[2]);
    return v === null ? null : -v;
  }
  const same = (a, b) => a !== null && Math.abs(a - b) < 0.005;

  function currentRound() {
    const m = /^#round=(\d{1,6})$/.exec(location.hash);
    return m ? Number(m[1]) : null;
  }
  function newRound(prev) {
    let n;
    do { n = Math.floor(Math.random() * 900000) + 100000; } while (n === prev);
    return n;
  }
  // Calls start(round) now, on New round, and when the address changes.
  function rounds(start) {
    let now = null;
    const go = n => {
      now = n;
      history.replaceState(null, "", "#round=" + n);
      document.querySelectorAll("[data-round]").forEach(e => e.textContent = n);
      if (window.Progress) Progress.open(n, start); else start(n);   // progress.js brings back saved work
    };
    document.querySelectorAll("[data-new-round]").forEach(b => b.addEventListener("click", () => {
      go(newRound(now)); window.scrollTo({ top: 0 });
    }));
    window.addEventListener("hashchange", () => { const n = currentRound(); if (n !== null && n !== now) go(n); });
    const n = currentRound(), last = window.Progress ? Progress.last() : null;
    go(n !== null ? n : last !== null ? last : newRound());
  }
  // Opt-in: the second click of a double-click never reaches a button. Without this it can land
  // on whatever moved into that spot, so an explanation or the next question is skipped.
  // The same goes for pressing Enter or Space twice, because focus moves on after an answer.
  function ignoreDoublePresses() {
    let last = null;
    document.addEventListener("click", e => {
      if (!e.isTrusted || !e.detail || !e.target.closest) return;
      const repeat = last && e.timeStamp - last.t < 400 && Math.abs(e.clientX - last.x) < 12 && Math.abs(e.clientY - last.y) < 12;
      if (repeat && e.target.closest("button, a")) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target.closest("button")) last = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    }, true);
    let key = -1000;
    document.addEventListener("keydown", e => {
      if (!e.isTrusted) return;                     // saved work being replayed
      const press = e.key === "Enter" || (e.key === " " && e.target.closest && e.target.closest("button"));
      if (!press) { key = -1000; return; }          // Tab or typing in between means it was on purpose
      if (e.repeat || e.timeStamp - key < 400) { e.preventDefault(); e.stopPropagation(); return; }
      key = e.timeStamp;
    }, true);
  }
  const api = { rng, num, money, parse, parseSigned, same, rounds, ignoreDoublePresses };
  if (typeof module !== "undefined") module.exports = api; else root.Exercise = api;
})(typeof window !== "undefined" ? window : globalThis);
