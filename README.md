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
assets/ch6.js, ch6.css           Chapter 6 widgets: step-by-step entries, answer grading
tests/ch2.test.js               Solves random Chapter 2 rounds independently: node tests/ch2.test.js
tests/ch6.test.js               Same check for Chapter 6: node tests/ch6.test.js
```

## Add a widget

1. Copy `widgets/intermediate-1/example-present-value.html` into the right course folder and edit it.
2. Add an entry under the right chapter in `assets/courses.js` with `status: "live"`.

## Preview locally

`python3 -m http.server` in this folder, then open http://localhost:8000.
