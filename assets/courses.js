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
        { name: "Chapter 7: Cash and receivables", widgets: [
          { title: "Bank reconciliation from the documents",
            desc: "Dig the deposits in transit and outstanding checks out of last month's reconciliation, the books and the bank statement, then reconcile and record the entry.",
            href: "../widgets/intermediate-1/ch7-bank-reconciliation.html", status: "live" },
          { title: "Cash discounts: gross and net",
            desc: "One sale recorded two ways. See what each method shows when the customer pays early or late.",
            href: "../widgets/intermediate-1/ch7-cash-discounts.html", status: "live" },
          { title: "Cash from receivables: borrow or sell",
            desc: "Assign receivables for a loan or sell them to a factor. Follow the cash and record both entries.",
            href: "../widgets/intermediate-1/ch7-receivables-financing.html", status: "live" }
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
