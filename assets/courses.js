/* ============================================================
   COURSE + WIDGET REGISTRY
   This is the only file you edit to add a course, a chapter,
   or a widget. Pages read from it.
   status: "live" shows a link; "soon" shows a grey placeholder.
   ============================================================ */
window.SITE = {
  instructor: "Jeffrey",
  school: "University of Arkansas at Little Rock",
  courses: {
    "intermediate-1": {
      code: "30053",
      title: "Intermediate Accounting I",
      blurb: "Financial reporting framework, the conceptual framework, income statement and balance sheet, revenue recognition, time value of money, cash and receivables, and inventory.",
      syllabus: "",            // paste a link to the syllabus when ready
      chapters: [
        { name: "Getting started", widgets: [
          { title: "Example widget: Present value of a lump sum",
            desc: "Template showing the pattern: explain, try it with fresh numbers, check your answer.",
            href: "../widgets/intermediate-1/example-present-value.html", status: "live" }
        ]},
        { name: "Chapter 2", widgets: [
          { title: "Year-end adjusting entries",
            desc: "Six year-end situations, new numbers every round. Pick the accounts, post the entry, and see the T-accounts change.",
            href: "../widgets/intermediate-1/ch2-adjusting-entries.html", status: "live" },
          { title: "Closing the books",
            desc: "Sort temporary and permanent accounts, build the closing entries, and find ending retained earnings.",
            href: "../widgets/intermediate-1/ch2-closing-entries.html", status: "live" }
        ]},
        { name: "Chapter 6", widgets: [
          { title: "Will we get the bonus?",
            desc: "Decide when a likely bonus belongs in revenue, using the most likely amount, and record each entry through payment.",
            href: "../widgets/intermediate-1/ch6-bonus-most-likely.html", status: "live" },
          { title: "Bonus or refund?",
            desc: "Price a contract at its expected value, record monthly revenue, and catch up when the odds change.",
            href: "../widgets/intermediate-1/ch6-bonus-expected-value.html", status: "live" },
          { title: "Build it over three years",
            desc: "Percent complete, revenue, and gross profit on a long-term contract, compared with waiting until completion.",
            href: "../widgets/intermediate-1/ch6-long-term-contract.html", status: "live" }
        ]}
        // { name: "Chapter 1: ...", widgets: [ { title, desc, href, status } ] },
      ]
    },
    "auditing": {
      code: "45163",
      title: "Auditing",
      blurb: "Audit standards and the audit report, professional ethics, audit evidence, risk assessment and materiality, internal control, audit sampling, and auditing transaction cycles.",
      syllabus: "",
      chapters: []
    }
  }
};
