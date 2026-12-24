/* Chapter 4 widgets: question generators + shared page helpers.
   The generators are plain functions with no page access, so they can be tested on their own. */
(function(){
  const YEAR = 2027;
  const rnd = () => Math.random();   // looked up each time, because progress.js swaps it for each round
  const int = (a,b) => Math.floor(rnd()*(b-a+1))+a;
  const step = (a,b,s) => int(Math.ceil(a/s),Math.floor(b/s))*s;
  const pick = a => a[int(0,a.length-1)];
  const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=int(0,i); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const sum = a => a.reduce((t,x)=>t+x,0);
  const num = n => Math.abs(n).toLocaleString("en-US");
  const money = n => n<0 ? `($${num(n)})` : `$${num(n)}`;
  // Accepts 1200, 1,200, $1,200, -1200 and (1,200)
  function parse(s){
    s = String(s).normalize("NFKC").trim().replace(/[\u2212\u2013]/g,"-").replace(/[$,\s]/g,"");
    let neg = false;
    const m = s.match(/^\((.*)\)$/); if(m){ neg = true; s = m[1]; }
    s = s.replace(/^\+/,"");
    if(!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return neg ? -Math.abs(+s) : +s;
  }

  /* ---------- E4-2 type: single-step and multiple-step income statement ---------- */
  const IS_COMPANIES = [
    ["Larkspur Outdoor Co.","sells camping gear"],["Cedar Hollow Furniture","makes and sells furniture"],
    ["Bluebird Kitchen Supply","sells cookware to restaurants"],["Pinnacle Cycle Works","builds and sells bicycles"],
    ["Harborlight Books","runs a chain of bookstores"],["Ozark Trail Coffee Roasters","roasts and sells coffee"]
  ];
  function genIncomeStatement(){
    const [company,business] = pick(IS_COMPANIES);
    const sales = step(900000,2400000,50000);
    const pct = (a,b) => Math.round(sales*int(a,b)/100/1000)*1000;
    const A = [
      {id:"sales",name:"Sales revenue",side:"cr",amt:sales,single:"rev",multi:"sales"},
      {id:"cogs",name:"Cost of goods sold",side:"dr",amt:pct(50,60),single:"exp",multi:"cogs"},
      {id:"sell",name:"Selling expenses",side:"dr",amt:pct(9,13),single:"exp",multi:"opex"},
      {id:"ga",name:"General and administrative expenses",side:"dr",amt:pct(5,8),single:"exp",multi:"opex"},
      {id:"intexp",name:"Interest expense",side:"dr",amt:pct(2,4),single:"exp",multi:"other"}
    ];
    const op = [
      {id:"rd",name:"Research and development expense",side:"dr",amt:pct(2,4),single:"exp",multi:"opex"},
      {id:"restr",name:"Restructuring costs",side:"dr",amt:pct(1,3),single:"exp",multi:"opex"}
    ];
    const other = [
      {id:"intrev",name:"Interest revenue",side:"cr",amt:pct(1,3),single:"rev",multi:"other"},
      {id:"divrev",name:"Dividend revenue",side:"cr",amt:pct(1,2),single:"rev",multi:"other"},
      pick([
        {id:"gain",name:"Gain on sale of investments",side:"cr",amt:pct(2,5),single:"rev",multi:"other"},
        {id:"loss",name:"Loss on sale of investments",side:"dr",amt:pct(1,3),single:"exp",multi:"other"}
      ])
    ];
    A.push(...shuffle(op).slice(0,int(0,1)), ...shuffle(other).slice(0,int(2,3)));
    // Single-step needs something besides sales at the top.
    if(!A.some(a=>a.single==="rev" && a.id!=="sales")) A.push(other[0]);
    const pretax = sum(A.map(a=>a.side==="cr"?a.amt:-a.amt));
    A.push({id:"tax",name:"Income tax expense",side:"dr",amt:Math.round(pretax*0.25/1000)*1000,single:"tax",multi:"tax"});
    const ans = solveIncomeStatement(A);
    // If other income nets to zero, operating income equals pretax income and the point is lost.
    if(ans.multi.totOther===0) return genIncomeStatement();
    return {company,business,year:YEAR,accounts:shuffle(A),ans};
  }
  function solveIncomeStatement(A){
    const tot = (k,z) => sum(A.filter(a=>a[k]===z).map(a=>a.amt));
    const totRev = tot("single","rev"), totExp = tot("single","exp"), tax = tot("single","tax");
    const gp = tot("multi","sales")-tot("multi","cogs"), totOpex = tot("multi","opex"), opInc = gp-totOpex;
    const totOther = sum(A.filter(a=>a.multi==="other").map(a=>a.side==="cr"?a.amt:-a.amt));
    return { single:{totRev,totExp,pretax:totRev-totExp,ni:totRev-totExp-tax},
             multi:{gp,totOpex,opInc,totOther,pretax:opInc+totOther,ni:opInc+totOther-tax} };
  }

  /* ---------- SCF categories ----------
     cat: 1 operating add, 2 operating deduct, 3 investing, 4 financing, 5 noncash
     sign: effect on cash for 3 and 4.  grp: only one item per group in a round.
     sale: the cash sale that must appear with a gain or loss.  */
  const SCF = [
    {id:"dep",cat:1,t:"Recorded depreciation of machinery",l:"Depreciation",r:[8,40],why:"Depreciation lowered net income, but no cash was paid. Add it back."},
    {id:"amort",cat:1,t:"Recorded amortization of a patent",l:"Amortization of patent",r:[2,12],why:"Amortization is an expense with no cash payment. Add it back."},
    {id:"lossEq",cat:1,t:"Loss on the sale of equipment",l:"Loss on sale of equipment",r:[2,9],grp:"eq",sale:"saleEq",why:"The loss lowered net income but is not a cash payment. The cash received is reported in investing, so add the loss back."},
    {id:"arDown",cat:1,t:"Accounts receivable decreased during the year",l:"Decrease in accounts receivable",r:[3,20],grp:"ar",why:"Customers paid more cash than the company recorded in sales. A decrease in a current asset is added."},
    {id:"invDown",cat:1,t:"Inventory decreased during the year",l:"Decrease in inventory",r:[3,20],grp:"inv",why:"The company sold goods it had already bought, so cost of goods sold is more than purchases. A decrease in a current asset is added."},
    {id:"preDown",cat:1,t:"Prepaid insurance decreased during the year",l:"Decrease in prepaid insurance",r:[1,6],grp:"pre",why:"Part of this year's insurance expense was paid for in an earlier year. A decrease in a current asset is added."},
    {id:"apUp",cat:1,t:"Accounts payable increased during the year",l:"Increase in accounts payable",r:[3,18],grp:"ap",why:"The company bought more than it paid suppliers for. An increase in a current liability is added."},
    {id:"salUp",cat:1,t:"Salaries payable increased during the year",l:"Increase in salaries payable",r:[1,9],grp:"sal",why:"Some salaries expense has not been paid yet. An increase in a current liability is added."},
    {id:"gainLand",cat:2,t:"Gain on the sale of land",l:"Gain on sale of land",r:[3,15],sale:"saleLand",why:"The gain is in net income, but all the cash from the sale belongs in investing. Deduct the gain so it isn't counted twice."},
    {id:"gainEq",cat:2,t:"Gain on the sale of equipment",l:"Gain on sale of equipment",r:[2,9],grp:"eq",sale:"saleEq",why:"The gain is in net income, but all the cash from the sale belongs in investing. Deduct the gain so it isn't counted twice."},
    {id:"arUp",cat:2,t:"Accounts receivable increased during the year",l:"Increase in accounts receivable",r:[3,20],grp:"ar",why:"Some sales in net income have not been collected in cash. An increase in a current asset is deducted."},
    {id:"invUp",cat:2,t:"Inventory increased during the year",l:"Increase in inventory",r:[3,20],grp:"inv",why:"The company bought more goods than it sold, and that cost is not in net income yet. An increase in a current asset is deducted."},
    {id:"preUp",cat:2,t:"Prepaid insurance increased during the year",l:"Increase in prepaid insurance",r:[1,6],grp:"pre",why:"Cash was paid for insurance that is not an expense yet. An increase in a current asset is deducted."},
    {id:"apDown",cat:2,t:"Accounts payable decreased during the year",l:"Decrease in accounts payable",r:[3,18],grp:"ap",why:"The company paid suppliers more than it bought this year. A decrease in a current liability is deducted."},
    {id:"salDown",cat:2,t:"Salaries payable decreased during the year",l:"Decrease in salaries payable",r:[1,9],grp:"sal",why:"The company paid more cash for salaries than this year's expense. A decrease in a current liability is deducted."},
    {id:"buyBldg",cat:3,sign:-1,t:"Bought land and a building for cash",l:"Purchase of land and building",r:[60,160],why:"Buying long-term assets with cash is an investing outflow."},
    {id:"buyEq",cat:3,sign:-1,t:"Bought new equipment for cash",l:"Purchase of equipment",r:[20,80],why:"Buying long-term assets with cash is an investing outflow."},
    {id:"saleEq",cat:3,sign:1,t:"Sold used equipment for cash",l:"Sale of equipment",r:[12,45],why:"Cash received from selling a long-term asset is an investing inflow."},
    {id:"saleLand",cat:3,sign:1,t:"Sold land for cash",l:"Sale of land",r:[25,90],why:"Cash received from selling a long-term asset is an investing inflow."},
    {id:"buyInv",cat:3,sign:-1,t:"Bought another company's stock as a long-term investment",l:"Purchase of long-term investment",r:[10,60],why:"The company is investing in someone else's stock, not issuing its own. That is an investing outflow."},
    {id:"lend",cat:3,sign:-1,t:"Lent cash to another company on a two-year note",l:"Loan to another company",r:[10,50],why:"Making a loan is investing. Taking out a loan would be financing."},
    {id:"issueCS",cat:4,sign:1,t:"Issued common stock for cash",l:"Issuance of common stock",r:[40,150],why:"Raising cash from owners is a financing inflow."},
    {id:"issueB",cat:4,sign:1,t:"Issued bonds for cash",l:"Issuance of bonds",r:[50,180],why:"Borrowing cash from lenders is a financing inflow."},
    {id:"redeemB",cat:4,sign:-1,t:"Redeemed bonds at face value",l:"Redemption of bonds",r:[30,100],why:"Paying back the amount borrowed is a financing outflow."},
    {id:"div",cat:4,sign:-1,t:"Paid cash dividends to shareholders",l:"Payment of cash dividends",r:[5,30],why:"Paying a return to owners is a financing outflow. Dividends are not an expense, so they are not in net income."},
    {id:"ts",cat:4,sign:-1,t:"Purchased treasury stock",l:"Purchase of treasury stock",r:[8,40],why:"The company is buying back its own shares from owners. That is financing, not investing."},
    {id:"loan",cat:4,sign:1,t:"Borrowed cash from a bank on a five-year note",l:"Bank borrowing",r:[30,120],why:"Borrowing cash from a lender is a financing inflow."},
    {id:"bondPA",cat:5,t:"Issued bonds in exchange for plant assets",l:"Bonds issued for plant assets",r:[60,200],why:"This is both investing and financing, but no cash moved. It is disclosed separately as a noncash activity."},
    {id:"stockLand",cat:5,t:"Issued common stock in exchange for land",l:"Common stock issued for land",r:[40,150],why:"Land came in and stock went out, but no cash moved. It is disclosed separately as a noncash activity."},
    {id:"exch",cat:5,t:"Exchanged furniture for office equipment, with no cash involved",l:"Furniture exchanged for office equipment",r:[5,25],why:"One long-term asset was swapped for another and no cash moved. It is disclosed separately as a noncash activity."},
    {id:"conv",cat:5,t:"Bondholders converted their bonds into common stock",l:"Bonds converted to common stock",r:[40,120],why:"Debt became equity, but no cash moved. It is disclosed separately as a noncash activity."},
    {id:"mort",cat:5,t:"Acquired a building by signing a mortgage note for the full price",l:"Building acquired with mortgage note",r:[80,220],why:"The lender financed the whole price, so no cash moved. It is disclosed separately as a noncash activity."}
  ];
  const SCF_COMPANIES = ["Juniper Lane Bakery Supply","Redwood Sound Studios","Copperfield Garden Centers","Silver Creek Printing","Maple & Main Hardware","Lakeside Sports Equipment"];
  function genSCF(){
    const need = {1:3,2:3,3:3,4:3,5:2}, chosen = [], byId = Object.fromEntries(SCF.map(x=>[x.id,x]));
    const clash = x => chosen.some(c => c.id===x.id || (x.grp && c.grp===x.grp));
    // Gains and losses come first so that the matching sale is always in the round.
    for(const cat of [1,2,3,4,5]){
      for(const x of shuffle(SCF.filter(x=>x.cat===cat))){
        if(chosen.filter(c=>c.cat===cat).length>=need[cat]) break;
        if(clash(x)) continue;
        chosen.push(x);
        if(x.sale && !clash(byId[x.sale])) chosen.push(byId[x.sale]);
      }
    }
    const items = shuffle(chosen).map(x=>({...x,amt:step(x.r[0]*1000,x.r[1]*1000,500)}));
    const ni = step(80000,260000,1000);
    const ans = solveSCF(ni,items);
    // Keep the year believable: money goes out as well as in, and cash doesn't multiply overnight.
    const pays = c => items.some(x=>x.cat===c && x.sign<0);
    if(!pays(3) || !pays(4) || Math.abs(ans.change)>120000) return genSCF();
    const begin = Math.max(step(60000,150000,1000), step(20000,50000,1000)-ans.change);
    return {company:pick(SCF_COMPANIES),year:YEAR,ni,items,begin,end:begin+ans.change,ans};
  }
  const cashEffect = x => x.cat===1 ? x.amt : x.cat===2 ? -x.amt : x.cat===5 ? 0 : x.sign*x.amt;
  function solveSCF(ni,items){
    const s = f => sum(items.filter(f).map(cashEffect));
    const op = ni+s(x=>x.cat<=2), inv = s(x=>x.cat===3), fin = s(x=>x.cat===4);
    return {op,inv,fin,change:op+inv+fin};
  }

  /* ---------- E4-17 type: operating activities, indirect method ----------
     inc / cash: what hit net income and what moved in cash, shown in the T-account. */
  const OPS = [
    {id:"ar",type:"asset",name:"accounts receivable",incL:"Sales on account",cashL:"Cash collected",flow:"in"},
    {id:"inv",type:"asset",name:"inventory",incL:"Cost of goods sold",cashL:"Goods purchased",flow:"out"},
    {id:"pre",type:"asset",name:"prepaid expenses",incL:"Expense recorded",cashL:"Cash paid",flow:"out"},
    {id:"ap",type:"liab",name:"accounts payable",incL:"Purchases on account",cashL:"Cash paid",flow:"out"},
    {id:"sal",type:"liab",name:"salaries payable",incL:"Salaries expense",cashL:"Cash paid",flow:"out"},
    {id:"tax",type:"liab",name:"income taxes payable",incL:"Income tax expense",cashL:"Cash paid",flow:"out"},
    {id:"def",type:"liab",name:"deferred revenue",incL:"Revenue recognized",cashL:"Cash received",flow:"in"}
  ];
  const OPS_COMPANIES = ["Tallgrass Medical Devices","Brightwater Logistics","Summit Ridge Apparel","Fernwood Software","Riverbend Packaging","Northgate Office Supply"];
  function genOps(){
    const assets = shuffle(OPS.filter(o=>o.type==="asset")).slice(0,int(2,3));
    const liabs = shuffle(OPS.filter(o=>o.type==="liab")).slice(0,5-assets.length);
    const chosen = OPS.filter(o=>assets.includes(o)||liabs.includes(o));
    // Flows are sized from net income so the T-accounts look like one real company.
    const da = step(30000,120000,1000), ni = step(250000,800000,1000), r100 = x => Math.round(x/100)*100;
    const sales = r100(ni/(int(10,16)/100)), cogs = r100(sales*int(50,55)/100);
    const flow = {ar:sales, inv:cogs, pre:r100(sales*0.03), ap:cogs, sal:r100(sales*int(10,12)/100), tax:r100(ni/3), def:r100(sales*0.05)};
    const base = {ar:[.06,.1,sales], inv:[.1,.15,cogs], ap:[.06,.1,cogs]};
    let bought = cogs;
    let dirs; do { dirs = chosen.map(()=>pick([1,-1])); }
    while(new Set(dirs.map((d,i)=>chosen[i].type==="asset"?-d:d)).size<2 || new Set(dirs).size<2);
    const used = new Set();
    const lines = chosen.map((o,i)=>{
      let change; do { change = step(3000,30000,100); } while(used.has(change)); used.add(change);
      const b = base[o.id], low = b ? step(b[0]*b[2],b[1]*b[2],500) : step(5000,30000,500), up = dirs[i]===1;
      const begin = up ? low : low+change, end = up ? low+change : low;
      const t = tAccount(o,begin,end,o.id==="ap"?bought:flow[o.id]);
      if(o.id==="inv") bought = t.cash;   // the same purchases run through accounts payable
      return {...o,up,change,...t,
              label:`${up?"Increase":"Decrease"} in ${o.name}`,sign:(o.type==="asset")===up?-1:1};
    });
    const changes = sum(lines.map(l=>l.sign*l.change));
    if(changes===0) return genOps();
    return {company:pick(OPS_COMPANIES),year:YEAR,ni,da,lines,ans:{changes,total:ni+da+changes}};
  }
  // Given the amount in net income, the cash (or purchases) amount follows from the balances.
  function tAccount(o,begin,end,inc){
    const d = end-begin;
    const cash = (o.id==="ar") ? inc-d : (o.id==="inv"||o.id==="pre"||o.id==="def") ? inc+d : inc-d;
    return {begin,end,inc,cash};
  }

  const api = {money,num,parse,shuffle,genIncomeStatement,solveIncomeStatement,SCF,genSCF,solveSCF,cashEffect,OPS,genOps};
  if(typeof module!=="undefined" && module.exports){ module.exports = api; return; }

  /* ---------- Page helpers ---------- */
  const el = (tag,cls,html) => { const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; };
  api.el = el;
  api.header = function(title,onNew){
    const h = document.querySelector("header.ch4");
    h.innerHTML = `<div><a class="back" href="../../acct-intermediate-1/widgets.html">&larr; Intermediate Accounting I &middot; Chapter 4</a><h1>${title}</h1></div>
      <div class="hright"><button type="button" class="new">&#8635; New round</button>
      <div class="prog"><div class="bar"><div class="fill"></div></div><span class="ptext"></span></div></div>`;
    h.querySelector(".new").onclick = () => { onNew(); window.scrollTo(0,0); };
  };
  api.progress = function(done,total){
    document.querySelector(".fill").style.width = (100*done/total)+"%";
    document.querySelector(".ptext").textContent = `${done} / ${total}`;
  };
  // The bar at the bottom of the screen. It stays until the next action, so it can be read slowly.
  api.coach = function(kind,html){
    let c = document.querySelector(".coach");
    if(!c){ c = el("div","coach"); c.setAttribute("role","status"); document.body.append(c); }
    c.className = "coach "+kind;
    c.innerHTML = `<span class="ico">${kind==="ok"?"&#10003;":kind==="err"?"&#10007;":"&#9998;"}</span><div>${html}</div>`;
    document.body.style.paddingBottom = (c.offsetHeight+24)+"px";
    document.documentElement.style.scrollPaddingBottom = (c.offsetHeight+12)+"px";
  };
  // Move to the next thing to do, and scroll only if the message bar would cover it.
  let movedAt = -1e4;
  api.focus = function(e){ movedAt = performance.now(); e.focus({preventScroll:true}); e.scrollIntoView({block:"nearest",inline:"nearest"}); };
  // One amount to calculate. After two misses the student can ask for the answer.
  // either: accept the amount with or without a minus sign. show: how to display it if not as typed.
  api.field = function(o){
    const row = el("div","field"+(o.big?" big":""));
    const inp = el("input"); inp.type="text"; inp.autocomplete="off"; inp.setAttribute("aria-label",o.label); inp.placeholder="Your answer";
    const btn = el("button","check","Check"); btn.type="button";
    const ctl = el("span","ctl"); ctl.append(inp,btn);
    row.append(el("span","lab",o.label),ctl);
    let miss = 0, lastWrong = null, wrongAt = -1e4; const shownAmt = o.show==null ? o.answer : o.show;
    const finish = shown => { row.classList.remove("bad"); row.classList.add("good"); ctl.replaceChildren(el("span","amt",money(shownAmt)));
      const next = [...document.querySelectorAll(".field input:not(:disabled)")][0]; if(next) api.focus(next);
      o.done(miss===0&&!shown); };
    const check = () => {
      const g = parse(inp.value);
      if(!inp.value.trim() && performance.now()-movedAt<500) return;   // second half of a double Enter
      if(isNaN(g)) return api.coach("info","Type a number first. For a negative amount, use a minus sign or parentheses.");
      if(g===o.answer || (o.either && g===-o.answer)){ api.coach("ok",`<b>${o.label}: ${money(shownAmt)}.</b> ${o.formula}`); return finish(false); }
      if(g!==lastWrong || performance.now()-wrongAt>500) miss++;   // a double Enter counts once
      lastWrong = g; wrongAt = performance.now(); row.classList.add("bad");
      const special = o.diag && o.diag(g);
      const why = g===-o.answer ? "The size is right, but the sign is wrong." : special || o.formula;
      api.coach("err",`<b>${money(g)} isn't right.</b> ${why}`);
      if(miss===2 && !ctl.querySelector(".show")){ const s=el("button","show","Show"); s.type="button"; ctl.append(s);
        s.onclick=()=>{ api.coach("info",`<b>${o.label}: ${money(shownAmt)}.</b> ${o.formula}`); finish(true); }; }
    };
    btn.onclick = check;
    inp.onkeydown = e => { if(e.key==="Enter") check(); };
    row.lock = v => { inp.disabled = btn.disabled = v; row.classList.toggle("locked",v); };
    return row;
  };
  window.Ch4 = api;
})();
