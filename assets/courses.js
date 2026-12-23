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
        { name: "Chapter 9: Inventories, additional issues", widgets: [
          { title: "Between the floor and the ceiling",
            desc: "Find the ceiling, floor and market for five products, then apply lower of cost or market.",
            href: "../widgets/intermediate-1/ch9-lower-of-cost-or-market.html", status: "live" },
          { title: "Changing the inventory method",
            desc: "Record a change between FIFO and average cost and work out the effect on last year's cost of goods sold.",
            href: "../widgets/intermediate-1/ch9-method-change.html", status: "live" },
          { title: "The inventory error that fixes itself",
            desc: "Follow two ending inventory errors through the statements, then correct the books.",
            href: "../widgets/intermediate-1/ch9-inventory-errors.html", status: "live" }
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
