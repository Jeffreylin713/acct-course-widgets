/* Chapter 9 widgets: shared page helpers. Load after ch9-problems.js. */
(function(){
  const api = window.Ch9;
  const num = n => Math.abs(n).toLocaleString("en-US");
  const money = n => n<0 ? `($${num(n)})` : `$${num(n)}`;
  // Accepts 1200, 1,200, $1,200, -1200 and (1,200)
  function parse(s){
    s = String(s).trim().replace(/[\u2212\u2013]/g,"-").replace(/[$,\s]/g,"");
    let neg = false;
    const m = s.match(/^\((.*)\)$/); if(m){ neg = true; s = m[1]; }
    if(!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return neg ? -Math.abs(+s) : +s;
  }
  const el = (tag,cls,html) => { const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
  const btn = (cls,html,fn) => { const b=el("button",cls,html); b.type="button"; b.onclick=fn; return b; };
  // Move the cursor on for keyboard users, but don't pop up a phone's keyboard.
  const focus = e => { if(e && matchMedia("(hover:hover)").matches) e.focus({preventScroll:true}); };

  // Bring a new section into view, clear of the message bar at the bottom.
  const reveal = e => requestAnimationFrame(()=>e.scrollIntoView({block:"nearest"}));

  function header(title,onNew){
    const h = document.querySelector("header.ch9");
    h.innerHTML = `<div><a class="back" href="../../acct-intermediate-1/widgets.html">&larr; Intermediate Accounting I &middot; Chapter 9</a><h1>${title}</h1></div>
      <div class="hright"><button type="button" class="new">&#8635; New round</button>
      <div class="prog"><div class="bar"><div class="fill"></div></div><span class="ptext"></span></div></div>`;
    h.querySelector(".new").onclick = () => { onNew(); window.scrollTo(0,0); };
  }
  /* A double click or a held key must not answer the next question too, because the next
     button often appears in the same place. Ignore input in the page for a moment after each step. */
  let stepped = -1e9;
  const tooSoon = e => e.isTrusted && performance.now()-stepped<300 && e.target.closest && e.target.closest("main");
  document.addEventListener("click",e=>{ if(tooSoon(e)){ e.preventDefault(); e.stopPropagation(); } },true);
  document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&(e.repeat||tooSoon(e))&&e.target.closest("main")){ e.preventDefault(); e.stopPropagation(); } },true);
  // Scroll just enough that the message bar doesn't cover the question the student has to answer next.
  function keepVisible(){
    const a = document.querySelector(".ask,.field:not(.good),.je:not(.good),.st .ch"), c = document.querySelector(".coach");
    if(!a||!c) return;
    const q = (a.matches(".je") ? a.parentNode : a.closest(".st")||a).getBoundingClientRect(), over = q.bottom+10-c.getBoundingClientRect().top;
    if(over>0) scrollBy(0,over); else if(q.top<0) scrollBy(0,q.top-10);
  }
  function progress(done,total){
    stepped = performance.now();
    if(done) requestAnimationFrame(()=>requestAnimationFrame(keepVisible));
    document.querySelector(".fill").style.width = (100*done/total)+"%";
    document.querySelector(".ptext").textContent = `${done} / ${total}`;
  }
  // The bar at the bottom of the screen. It stays until the next action, so it can be read slowly.
  function coach(kind,html){
    let c = document.querySelector(".coach");
    if(!c){ c = el("div","coach"); c.setAttribute("role","status"); document.body.append(c); }
    c.className = "coach "+kind;
    c.innerHTML = `<span class="ico">${kind==="ok"?"&#10003;":kind==="err"?"&#10007;":"&#9998;"}</span><div>${html}</div>`;
    document.body.style.paddingBottom = (c.offsetHeight+24)+"px";
  }

  /* One amount to work out. With dirs (such as ["higher","lower"]) the student also picks a
     direction, and the answer is signed: positive for the first word, negative for the second.
     After two misses the student can ask for the answer. */
  function field(o){
    const row = el("div","field"+(o.big?" big":"")), ctl = el("span","ctl");
    const inp = el("input"); inp.type="text"; inp.inputMode=o.dirs?"numeric":"text"; inp.autocomplete="off"; inp.placeholder="Amount"; inp.setAttribute("aria-label",o.label);
    let s = 0, miss = 0;
    const say = v => o.dirs ? `$${num(v)} ${o.dirs[v>0?0:1]}` : money(v);
    if(o.dirs){
      const d = el("span","dir"); d.setAttribute("role","group"); d.setAttribute("aria-label","Direction");
      o.dirs.forEach((t,i)=>{ const b = btn("",t,()=>{ s=i?-1:1; [...d.children].forEach(x=>x.setAttribute("aria-pressed",x===b)); }); b.setAttribute("aria-pressed","false"); d.append(b); });
      ctl.append(d);
    }
    const finish = shown => { row.classList.remove("bad"); row.classList.add("good"); ctl.replaceChildren(el("span","amt",say(o.answer))); o.done(miss===0&&!shown); };
    const check = () => {
      let g = parse(inp.value);
      if(isNaN(g)) return coach("info","Type a number first.");
      if(o.dirs&&g===0){ miss++; row.classList.add("bad"); coach("err",`<b>It isn't zero.</b> ${o.hint}`); return offerShow(); }
      if(o.dirs){ if(!s) return coach("info",`Pick ${o.dirs[0]} or ${o.dirs[1]} too.`); if(g<=0) return coach("info","Type the amount as a positive number. The buttons give the direction."); g*=s; }
      if(g===o.answer){ coach("ok",`<b>${o.label}: ${say(o.answer)}.</b> ${o.formula}`); return finish(false); }
      miss++; row.classList.add("bad");
      coach("err",`<b>${say(g)} isn't right.</b> ${(o.diag&&o.diag(g)) || (g===-o.answer?"The amount is right, but the direction is wrong. ":"")+o.hint}`);
      offerShow();
    };
    const offerShow = () => { if(miss===2) ctl.append(btn("show","Show",()=>{ coach("info",`<b>${o.label}: ${say(o.answer)}.</b> ${o.formula}`); finish(true); })); };
    ctl.append(inp,btn("check","Check",check));
    inp.onkeydown = e => { if(e.key==="Enter") check(); };
    row.append(el("span","lab",o.label),ctl);
    row.go = () => focus(o.dirs?ctl.querySelector(".dir button"):inp);
    return row;
  }

  /* A two-line journal entry. o: dr, cr, amount, accounts, why, diag(dr,cr,amount), done(firstTry) */
  function entry(o){
    const box = el("div"), opts = `<option value="">Choose account</option>`+o.accounts.map(a=>`<option>${a}</option>`).join("");
    box.innerHTML = `<table class="je"><thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead><tbody>
      <tr><td><select aria-label="Account to debit">${opts}</select></td><td class="n"><input type="text" inputmode="numeric" autocomplete="off" aria-label="Debit amount"></td><td class="n"></td></tr>
      <tr><td class="i"><select aria-label="Account to credit">${opts}</select></td><td class="n"></td><td class="n"><input type="text" inputmode="numeric" autocomplete="off" aria-label="Credit amount"></td></tr></tbody></table>`;
    const [d,c] = box.querySelectorAll("select"), [da,ca] = box.querySelectorAll("input"), bar = el("div","jebar");
    let miss = 0;
    const finish = shown => {
      bar.remove(); box.firstChild.classList.add("good");
      const cell = t => el("span","",t), amt = () => el("span","amt",num(o.amount));
      d.replaceWith(cell(o.dr)); c.replaceWith(cell(o.cr)); da.replaceWith(amt()); ca.replaceWith(amt());
      o.done(miss===0&&!shown);
    };
    const check = () => {
      const x = parse(da.value), y = parse(ca.value);
      if(!d.value||!c.value||isNaN(x)||isNaN(y)) return coach("info","Fill in both accounts and both amounts first.");
      if(x<=0||y<=0) return coach("info","Type both amounts as positive numbers. The debit and credit columns give the direction.");
      if(d.value===o.dr&&c.value===o.cr&&x===o.amount&&y===o.amount){ coach("ok",`<b>That entry is right.</b> ${o.why}`); return finish(false); }
      miss++;
      const m = x!==y ? "Debits have to equal credits."
        : d.value===o.cr&&c.value===o.dr ? "These are the right accounts, but the debit and credit are switched. Ask which way inventory has to move. A debit raises it and a credit lowers it."
        : o.diag(d.value,c.value,x);
      coach("err",`<b>Not yet.</b> ${m}`);
      if(miss===2) bar.prepend(btn("btn alt","Show",()=>{ coach("info",`<b>Here is the entry.</b> ${o.why}`); finish(true); }));
    };
    bar.append(btn("btn","Check entry",check)); box.append(bar);
    [da,ca].forEach(i=>i.onkeydown=e=>{ if(e.key==="Enter") check(); });
    box.go = () => focus(d);
    return box;
  }
  Object.assign(api,{num,money,parse,el,btn,focus,reveal,header,progress,coach,field,entry});
})();
