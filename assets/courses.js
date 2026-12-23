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
        { name: "Chapter 5: Time value of money", widgets: [
          { title: "Present value of uneven payments",
            desc: "Bring several payments back to today, one at a time, and add them up. (Like E5-4)",
            href: "../widgets/intermediate-1/ch5-uneven-payments.html", status: "live" },
          { title: "Deferred annuity: what is the note worth?",
            desc: "Value a note whose payments start years from now. Two routes should meet at one answer. (Like E5-11)",
            href: "../widgets/intermediate-1/ch5-deferred-annuity.html", status: "live" },
          { title: "Bond issue: price it, then record it",
            desc: "Predict discount or premium, price the bonds, and post the entry. (Like E5-16)",
            href: "../widgets/intermediate-1/ch5-bond-issue.html", status: "live" }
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
