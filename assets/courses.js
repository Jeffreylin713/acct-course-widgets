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
        { name: "Chapter 8: Inventories: Measurement", widgets: [
          { title: "Two systems, one inventory",
            desc: "Record a year of inventory events under the perpetual and periodic systems side by side. Practice for E8-4.",
            href: "../widgets/intermediate-1/ch8-inventory-systems.html", status: "live" },
          { title: "Cost flow lab: FIFO, LIFO, average",
            desc: "Each round draws periodic or perpetual with FIFO, LIFO or average cost. Find ending inventory and cost of goods sold. Practice for E8-13 and E8-14.",
            href: "../widgets/intermediate-1/ch8-cost-flow.html", status: "live" }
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
