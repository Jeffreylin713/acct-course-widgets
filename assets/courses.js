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
        { name: "Chapter 4: Income statement and statement of cash flows", widgets: [
          { title: "One company, two income statements",
            desc: "Build a single-step and a multiple-step income statement from the same trial balance.",
            href: "../widgets/intermediate-1/ch4-income-statement.html", status: "live" },
          { title: "Where does it go? Cash flow categories",
            desc: "Classify transactions as operating, investing, financing or noncash and watch the statement build.",
            href: "../widgets/intermediate-1/ch4-cash-flow-categories.html", status: "live" },
          { title: "From net income to cash",
            desc: "Prepare the operating activities section with the indirect method. T-accounts show why each line is added or subtracted.",
            href: "../widgets/intermediate-1/ch4-operating-cash-flows.html", status: "live" }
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
