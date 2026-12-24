/* Shared page helpers for the Chapter 3 widgets. */
(function(){
  const $ = s => document.querySelector(s), esc = Site.esc, money = Ch3Problems.money;
  function bar(exercise, title, onNew){
    $("#bar").innerHTML = `<div class="wrap"><div><div class="sub">Chapter 3 · Practice for ${exercise}</div><h1>${title}</h1></div>
      <div class="c3-tools"><div class="c3-prog"><i><b id="pf"></b></i><span id="pt" role="status"></span></div><button class="b main" id="new">New round</button></div></div>`;
    $("#new").onclick = () => { onNew(); window.scrollTo(0,0); };
  }
  function progress(done, total, note){ $("#pf").style.width = (100*done/total)+"%"; $("#pt").textContent = `${done} of ${total}` + (note ? ` · ${note}` : ""); }
  // A double-click counts once. Otherwise the second click lands on the next question, or on a menu link after the page scrolls up.
  // The same goes for pressing Enter twice quickly, or holding it down (keyboard clicks have detail 0).
  let last = "", when = -1e4, keys = false, moved = -1e4;
  document.addEventListener("click", e => {
    const b = e.target.closest("a, button"); if(!b) return;
    const same = b.id || JSON.stringify(b.dataset) + (b.closest("[id]") || {}).id, now = performance.now(), byKey = e.detail === 0;
    const again = byKey && keys && same === last && now - when < 350;
    keys = byKey; last = same; when = now;
    if(e.isTrusted && (e.detail > 1 || again)){ e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener("keydown", e => {
    if(e.key !== "Enter" && e.key !== " ") return;
    if(e.target.id === "v") keys = true;
    if(!e.isTrusted) return;   // saved work coming back
    if(e.repeat || performance.now() - moved < 350){ e.stopPropagation(); e.preventDefault(); }
  }, true);
  // When a button is redrawn, keyboard users would lose their place. Mouse and touch users are left alone.
  // The keydown rule above keeps a quick second press from using the control that focus just moved to.
  const refocus = s => { const el = keys && document.querySelector(s); if(el){ el.focus({ preventScroll:true }); moved = performance.now(); } };
  // Reads "90,000", "$90,000", "(5,000)" and "-5000". Returns NaN for anything else.
  function num(s){
    s = String(s).trim().replace(/[$,\s]/g,"").replace(/^\((.+)\)$/,"-$1").replace(/[−–]/,"-");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  }
  function say(el, kind, html){ el.className = "say " + kind; el.innerHTML = html; }
  const frac = (a,b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  window.C3 = { $, esc, money, bar, progress, num, say, frac, refocus };
})();
