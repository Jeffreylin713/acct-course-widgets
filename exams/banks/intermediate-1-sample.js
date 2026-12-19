/* Sample bank showing the format. Copy this file to make a real exam,
   e.g. intermediate-1-1.js, and add an entry in assets/courses.js. */
Exam.bank({
  title: "Sample Exam (format demo)",
  chapters: "Time value of money",
  questions: [
    { chapter: "Time value of money", gen(){
        const R = Site.R, fv = R.step(10000, 90000, 1000), r = R.pick([0.04,0.05,0.06,0.08,0.10]), n = R.int(3,8);
        const pv = Math.round(fv/Math.pow(1+r,n)), m = R.money;
        return { q: `A company will receive ${m(fv)} in ${n} years. At ${(r*100).toFixed(0)}% compounded annually, what is the present value today?`,
          choices: [m(pv), m(Math.round(fv*(1-r*n))), m(Math.round(fv/(1+r))), m(Math.round(fv*Math.pow(1+r,n)))],
          answer: m(pv),
          explain: `PV = ${m(fv)} / (1 + ${r})<sup>${n}</sup> = ${m(pv)}` };
    }},
    { chapter: "Time value of money", gen(){
        const R = Site.R, pmt = R.step(1000, 9000, 500), r = R.pick([0.05,0.06,0.08]), n = R.int(4,10);
        const pv = Math.round(pmt*(1-Math.pow(1+r,-n))/r), m = R.money;
        return { q: `What is the present value of an ordinary annuity of ${m(pmt)} per year for ${n} years at ${(r*100).toFixed(0)}%?`,
          answer: m(pv),
          explain: `PV = ${m(pmt)} × [1 − (1 + ${r})<sup>−${n}</sup>] / ${r} = ${m(pv)}` };
    }}
  ]
});
