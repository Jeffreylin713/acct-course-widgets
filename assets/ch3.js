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
  document.addEventListener("click", e => { if(e.detail > 1 && e.target.closest("a, button")){ e.stopPropagation(); e.preventDefault(); } }, true);
  // Reads "90,000", "$90,000", "(5,000)" and "-5000". Returns NaN for anything else.
  function num(s){
    s = String(s).trim().replace(/[$,\s]/g,"").replace(/^\((.+)\)$/,"-$1").replace(/[−–]/,"-");
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  }
  function say(el, kind, html){ el.className = "say " + kind; el.innerHTML = html; }
  const frac = (a,b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  window.C3 = { $, esc, money, bar, progress, num, say, frac };
})();
