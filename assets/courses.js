/* ============================================================
   COURSE + WIDGET REGISTRY
   This is the only file you edit to add a course, a chapter,
   a widget, or a practice exam. Pages read from it.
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
        ]}
        // { name: "Chapter 1: ...", widgets: [ { title, desc, href, status } ] },
      ],
      exams: [
        { title: "Sample Exam (format demo)", desc: "Two time-value-of-money questions showing how randomized exams work", href: "../exams/exam.html?course=intermediate-1&exam=sample", status: "live" },
        { title: "Practice Exam 1", desc: "Chapters TBD", href: "../exams/exam.html?course=intermediate-1&exam=1", status: "soon" }
      ]
    },
    "auditing": {
      code: "45163",
      title: "Auditing",
      blurb: "Audit standards and the audit report, professional ethics, audit evidence, risk assessment and materiality, internal control, audit sampling, and auditing transaction cycles.",
      syllabus: "",
      chapters: [],
      exams: [
        { title: "Practice Exam 1", desc: "Chapters TBD", href: "../exams/exam.html?course=auditing&exam=1", status: "soon" }
      ]
    }
  }
};
