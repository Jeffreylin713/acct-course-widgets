/* Chapter 9 question generators. No page access, so they can be tested on their own:
   node tests/ch9-answers.test.js */
(function(){
  const int = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
  const step = (a,b,s) => int(Math.ceil(a/s),Math.floor(b/s))*s;
  const pick = a => a[int(0,a.length-1)];
  const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=int(0,i); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  /* ---------- E9-5 type: lower of cost or market ----------
     Percentages are whole numbers, and prices are chosen so every answer is a whole dollar. */
  const LCM_COMPANIES = [
    ["Timberline Decking","outdoor decking",["Cedar board","Redwood plank","Composite board","Railing kit","Stair tread"]],
    ["Copper Kettle Supply","kitchen equipment",["Stock pot","Chef's knife","Stand mixer","Cast iron pan","Espresso maker"]],
    ["Ridgeway Cycle Parts","bicycle parts",["Wheel set","Saddle","Brake kit","Handlebar","Crankset"]],
    ["Lakeshore Lighting","lamps and light fixtures",["Desk lamp","Floor lamp","Wall sconce","Pendant light","Chandelier"]],
    ["Granite Peak Gear","camping gear",["Two-person tent","Sleeping bag","Camp stove","Backpack","Lantern"]]
  ];
  function solveLCM(x,r){
    const commission = x.price*r.comm/100, shipping = x.cost*r.ship/100, profit = x.price*r.profit/100;
    const ceiling = x.price-commission-shipping, floor = ceiling-profit;
    const pickM = x.rc>ceiling ? "ceiling" : x.rc<floor ? "floor" : "rc";
    const market = {ceiling,floor,rc:x.rc}[pickM];
    return {commission,shipping,profit,ceiling,floor,pickM,market,basis:market<x.cost?"market":"cost",value:Math.min(market,x.cost)};
  }
  function genProduct(r,wantM,wantBasis){
    for(;;){
      const cost = step(40,200,20), price = step(cost,cost*2.4,20), rc = int(Math.round(cost*.55),Math.round(cost*1.5));
      const x = {cost,price,rc}, a = solveLCM(x,r);
      if(price<=cost || a.pickM!==wantM || a.basis!==wantBasis) continue;
      const v = [cost,rc,a.ceiling,a.floor].sort((p,q)=>p-q), span = v[3]-v[0];
      // Keep the four amounts far enough apart to tell them apart on the number line.
      if(a.floor<=0 || v.some((y,i)=>i && y-v[i-1]<Math.max(3,span*.07))) continue;
      return {...x,...a};
    }
  }
  function genLCM(){
    const [company,business,names] = pick(LCM_COMPANIES);
    // Not 5% and 5%: selling costs that small never push the ceiling below cost at these prices.
    const [comm,ship] = pick([[5,10],[10,5],[10,10]]), r = {comm,ship,profit:pick([20,25,30])};
    // Every round has each kind of market, and both cost and market win at least once.
    // The number of write-downs changes from round to round, so students can't guess the last ones.
    const side = () => pick(["market","cost"]);
    let kinds; do { kinds = ["rc","ceiling","floor",pick(["rc","ceiling","floor"]),pick(["rc","ceiling","floor"])].map(m=>[m,side()]); }
    while(new Set(kinds.map(k=>k[1])).size<2);
    const n = shuffle(names);
    return {company,business,...r,items:shuffle(kinds).map((k,i)=>({name:n[i],...genProduct(r,...k)}))};
  }

  /* ---------- E9-24 type: change between FIFO and average cost ----------
     diff = new method minus old method, for each year's ending inventory. */
  const CHG_COMPANIES = ["Goldfinch Hardware","Prairie Home Goods","Westbrook Tile","Cascade Pet Supply","Delta Point Marine","Hawthorne Paper"];
  function solveChange(rows){
    const [a,b,c] = rows.map(x=>x.new-x.old);
    return {diffs:[a,b,c],entry:c,dBI:b,dEI:c,dCGS:b-c,income:[a,b-a,c-b]};
  }
  function genChange(){
    const [oldM,newM] = pick([["FIFO","average cost"],["average cost","FIFO"]]);
    for(;;){
      let base = step(40000,70000,1000);
      const rows = [2024,2025,2026].map(year=>{
        const d = pick([1,-1])*step(3000,12000,1000), old = base;
        base += step(4000,26000,1000)*pick([1,1,-1]);
        return {year,old,new:old+d};
      });
      const ans = solveChange(rows), d = ans.diffs.map(Math.abs), all = ans.diffs.reduce((t,x)=>t+x,0);
      if(new Set(d).size<3 || rows.some(x=>x.old<35000)) continue;
      // Common wrong answers must not match the right ones by chance.
      if([0,...d].includes(Math.abs(ans.dCGS)) || [0,...d].includes(Math.abs(all))) continue;
      const purchases = step(180000,420000,1000), cgs = k => rows[1][k]+purchases-rows[2][k];
      return {company:pick(CHG_COMPANIES),oldM,newM,rows,purchases,cgsOld:cgs("old"),cgsNew:cgs("new"),ans};
    }
  }

  /* ---------- E9-25 type: inventory errors ----------
     A positive error means overstated, a negative one understated. */
  const ERR_COMPANIES = ["Wexford Instruments","Marlow Garden Supply","Citadel Auto Parts","Juniper Toy Company","Stonebridge Appliances","Bayou Sporting Goods"];
  const effect = e => ({
    first:{ei:e,cgs:-e,ni:e,re:e},   // the year the count was wrong
    next:{bi:e,cgs:e,ni:-e,re:0}     // the year after, when it is beginning inventory
  });
  const solveErrors = (e25,e26) => ({A:effect(e25),B:effect(e26),re:effect(e25).next.re+effect(e26).first.re,entry:-e26});
  const STEPS = [
    {ok:true,t:"Restate the 2025 and 2026 financial statements that are shown for comparison.",why:"Both years' cost of goods sold, net income and balance sheets were wrong, so they are corrected when they are shown again."},
    {ok:true,t:"Report the correction as a prior period adjustment to beginning retained earnings.",why:"The mistake belongs to earlier years, so it goes to beginning retained earnings, not to this year's income."},
    {ok:true,t:"Add a disclosure note that explains the errors and their effect.",why:"Readers need to know what was wrong and how it changed net income and other affected amounts."},
    {ok:false,t:"Include the correction in 2027 net income.",why:"The error came from earlier years. Putting it in 2027 income would make 2027 wrong too."},
    {ok:false,t:"Skip the correction, because the 2026 error will reverse by the end of 2027 anyway.",why:"It would reverse by itself, but until then 2027 beginning inventory is wrong, and the 2025 and 2026 statements stay wrong."},
    {ok:false,t:"Leave the 2025 statements alone, because the 2025 error has already reversed.",why:"Retained earnings has fixed itself, but 2025 and 2026 cost of goods sold and net income are still wrong in the statements."}
  ];
  function genErrors(){
    for(;;){
      const a = step(40000,240000,5000), b = step(40000,240000,5000);
      // Neither amount may equal the other, twice the other, or half of it.
      if(a===b || a===2*b || b===2*a) continue;
      const e25 = pick([1,-1])*a, e26 = pick([1,-1])*b;
      return {company:pick(ERR_COMPANIES),e25,e26,ans:solveErrors(e25,e26),steps:shuffle(STEPS)};
    }
  }

  const api = {pick,shuffle,solveLCM,genLCM,solveChange,genChange,solveErrors,genErrors,STEPS};
  if(typeof module!=="undefined" && module.exports) module.exports = api; else window.Ch9 = api;
})();
