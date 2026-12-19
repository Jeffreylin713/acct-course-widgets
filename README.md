# Course Widgets

Interactive widgets and randomized practice exams for:

- **30053 Intermediate Accounting I**
- **45163 Auditing**

Plain HTML, CSS, and JavaScript. No build step. Served by GitHub Pages.

## Layout

```
index.html                      Home page (course cards)
acct-intermediate-1/            Course pages: widgets.html, practice_exam.html
acct-auditing/
widgets/<course>/*.html         One file per widget
exams/exam.html                 Exam engine (reads ?course=...&exam=...)
exams/banks/<course>-<n>.js     Question banks
assets/courses.js               Registry: courses, chapters, widgets, exams  <- edit this
assets/site.js, style.css       Shared header/footer, helpers, styles
```

## Add a widget

1. Copy `widgets/intermediate-1/example-present-value.html` into the right course folder and edit it.
2. Add an entry under the right chapter in `assets/courses.js` with `status: "live"`.

## Add a practice exam

1. Copy `exams/banks/intermediate-1-sample.js` to e.g. `exams/banks/auditing-1.js` and write question generators.
2. Point the exam entry in `assets/courses.js` at `../exams/exam.html?course=auditing&exam=1` and set `status: "live"`.

## Preview locally

`python3 -m http.server` in this folder, then open http://localhost:8000.
