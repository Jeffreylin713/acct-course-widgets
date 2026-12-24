# Course Widgets

Interactive widgets for:

- **30053 Intermediate Accounting I**
- **45163 Auditing**

Plain HTML, CSS, and JavaScript. No build step. Served by GitHub Pages.

## Layout

```
index.html                      Home page (course cards)
acct-intermediate-1/            Course page: widgets.html
acct-auditing/
widgets/<course>/*.html         One file per widget
assets/courses.js               Registry: courses, chapters, widgets  <- edit this
assets/site.js, style.css       Shared header/footer, helpers, styles
assets/exercise.js, exercise.css  Class-exercise widgets: numbered rounds, input parsing, look
tests/ch2.test.js               Solves random Chapter 2 rounds independently: node tests/ch2.test.js
assets/progress.js              Keeps a student's work across a refresh, in their own browser. Loaded first on every widget page; how it works is at the top of the file
assets/ch6.js, ch6.css           Chapter 6 widgets: step-by-step entries, answer grading
tests/ch6.test.js               Same check for Chapter 6: node tests/ch6.test.js
assets/ch7.js, ch7.css          Chapter 7: arithmetic in answer boxes, journal-entry form
tests/ch7.test.js               Solves random Chapter 7 rounds independently: node tests/ch7.test.js
assets/ch10-logic.js, ch10.js, ch10.css  Chapter 10 widgets: problems and answers, page pieces, look
tests/ch10.test.js              Same check for Chapter 10: node tests/ch10.test.js
assets/ch11-logic.js, ch11.js, ch11.css  Chapter 11 widgets: problems and answers, page pieces, look
tests/ch11.test.js              Same check for Chapter 11: node tests/ch11.test.js
```

## Add a widget

1. Copy `widgets/intermediate-1/example-present-value.html` into the right course folder and edit it.
2. Load `assets/progress.js` before the other scripts and start rounds with `Exercise.rounds(start)` or `Progress.deal(start)`, so work survives a refresh. The same round number must always build the same problem. If the page stops quick double presses, let events with `isTrusted` false through.
3. Add an entry under the right chapter in `assets/courses.js` with `status: "live"`.

## Preview locally

`python3 -m http.server` in this folder, then open http://localhost:8000.
