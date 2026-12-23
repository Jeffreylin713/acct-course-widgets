/* Checks thousands of random Chapter 9 rounds against answers worked out a second way.
   Run: node tests/ch9-answers.test.js */
const assert = require("assert"), P = require("../assets/ch9-problems.js"), N = +process.argv[2] || 20000;

// The class exercises themselves
const r = {comm:10,ship:5,profit:30};
[[40,35,60,35],[80,70,100,70],[40,55,80,40],[100,70,130,73],[20,28,30,20]].forEach(([cost,rc,price,v]) => assert.strictEqual(P.solveLCM({cost,rc,price},r).value, v));
let s = P.solveChange([{old:45000,new:54000},{old:78000,new:71000},{old:83000,new:78000}]);
assert.strictEqual(s.entry, -5000); assert.strictEqual(s.dCGS, -2000);
s = P.solveErrors(-120000,150000);
assert.strictEqual(s.re, 150000); assert.strictEqual(s.entry, -150000);

const seen = {};
for (let i = 0; i < N; i++) { // E9-5: market is the middle number of the three
  const p = P.genLCM(); assert.strictEqual(p.items.length, 5); assert.strictEqual(new Set(p.items.map(x => x.name)).size, 5);
  const kinds = new Set();
  p.items.forEach(x => {
    // Work in hundredths so there is no rounding
    const ceil = 100*x.price - p.comm*x.price - p.ship*x.cost, floor = ceil - p.profit*x.price;
    const mid = [100*x.rc,ceil,floor].sort((a,b) => a-b)[1];
    assert.strictEqual(100*x.ceiling, ceil); assert.strictEqual(100*x.floor, floor); assert.strictEqual(100*x.market, mid);
    assert.strictEqual(100*x.value, Math.min(mid, 100*x.cost)); assert.strictEqual(x.basis, mid < 100*x.cost ? "market" : "cost");
    assert.strictEqual(x[x.pickM], x.market);
    [x.cost,x.rc,x.price,x.ceiling,x.floor,x.value,x.commission,x.shipping,x.profit].forEach(n => assert(Number.isInteger(n) && n > 0, n));
    assert.strictEqual(new Set([x.cost,x.rc,x.ceiling,x.floor]).size, 4);
    kinds.add(x.pickM); seen[x.pickM+"/"+x.basis] = 1;
  });
  assert.strictEqual(kinds.size, 3); assert.strictEqual(new Set(p.items.map(x => x.basis)).size, 2);
}
assert.strictEqual(Object.keys(seen).length, 6);

for (let i = 0; i < N; i++) { // E9-24: run full income statements under both methods
  const p = P.genChange(), run = k => { let bi = 0, re = 0, cgs; p.rows.forEach(y => { const buy = y.year===2026 ? p.purchases : 500000; cgs = bi+buy-y[k]; re += 900000-cgs; bi = y[k]; }); return {re,cgs}; };
  const a = run("old"), b = run("new");
  assert.strictEqual(p.ans.entry, b.re-a.re); assert.strictEqual(p.ans.dCGS, b.cgs-a.cgs);
  assert.strictEqual(p.cgsOld, a.cgs); assert.strictEqual(p.cgsNew, b.cgs); assert(p.cgsOld > 0 && p.cgsNew > 0);
  assert.strictEqual(p.ans.income.reduce((t,x) => t+x, 0), p.ans.entry);
  assert(p.ans.diffs.every(Boolean) && p.ans.dCGS && p.rows.every(y => y.old > 0 && y.new > 0));
}

for (let i = 0; i < N; i++) { // E9-25: compare books with and without the errors
  const p = P.genErrors(), T = [0,600000,700000], run = (a,b) => {
    const ei = [T[1]+a,T[2]+b,650000]; let bi = 500000, re = 0;
    return ei.map(e => { const cgs = bi+2000000-e, ni = 3000000-cgs; re += ni; const o = {bi,ei:e,cgs,ni,re}; bi = e; return o; });
  };
  const ok = run(0,0), d = (x,y,k) => x[y][k]-ok[y][k], A = run(p.e25,0), B = run(0,p.e26), both = run(p.e25,p.e26);
  ["ei","cgs","ni","re"].forEach(k => { assert.strictEqual(p.ans.A.first[k], d(A,0,k)); assert.strictEqual(p.ans.B.first[k], d(B,1,k)); });
  ["bi","cgs","ni","re"].forEach(k => assert(p.ans.A.next[k] === d(A,1,k)));
  assert.strictEqual(p.ans.re, d(both,1,"re")); assert.strictEqual(p.ans.entry, -d(both,1,"re"));
  assert.strictEqual(d(both,2,"re"), 0); // it all reverses by the end of 2027, as the follow-up step says
}
console.log(`ok: ${N} rounds of each type, plus the class exercises`);
