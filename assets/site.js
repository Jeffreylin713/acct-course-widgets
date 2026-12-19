/* Shared helpers: header/footer, course page rendering, random numbers. */
(function(){
  const S = window.SITE;
  const root = document.documentElement.dataset.root || ".";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function header(active){
    const h = document.querySelector("header.site");
    if(!h) return;
    const links = [["Home", root+"/index.html","home"]].concat(
      Object.entries(S.courses).map(([k,c]) => [c.title, root+"/"+courseDir(k)+"/index.html", k]));
    h.innerHTML = `<div class="wrap"><a class="brand" href="${root}/index.html">Course Widgets</a><nav>${
      links.map(([t,u,k]) => `<a href="${u}" class="${k===active?"on":""}">${esc(t)}</a>`).join("")}</nav></div>`;
  }
  function footer(){
    const f = document.querySelector("footer.site");
    if(f) f.innerHTML = `<div class="wrap">${esc(S.school)} · Open to everyone, no login needed. For practice only.</div>`;
  }
  function courseDir(k){ return k==="intermediate-1" ? "acct-intermediate-1" : "acct-"+k; }

  function item(w){
    if(w.status==="live") return `<a class="card" href="${esc(w.href)}"><h3>${esc(w.title)}</h3><p>${esc(w.desc||"")}</p></a>`;
    return `<div class="card"><span class="tag soon">Coming soon</span><h3>${esc(w.title)}</h3><p>${esc(w.desc||"")}</p></div>`;
  }

  // Renders a course's widgets or exams into #list
  function renderCourse(key, kind){
    const c = S.courses[key], el = document.getElementById("list");
    document.querySelectorAll("[data-course-title]").forEach(n => n.textContent = c.title);
    document.querySelectorAll("[data-course-code]").forEach(n => n.textContent = c.code);
    if(kind==="widgets"){
      if(!c.chapters.length){ el.innerHTML = `<div class="empty">Widgets for this course are on the way.</div>`; return; }
      el.innerHTML = c.chapters.map(ch => `<section class="chapter"><p class="eyebrow">${esc(ch.name)}</p><div class="grid">${ch.widgets.map(item).join("")}</div></section>`).join("");
    } else {
      el.innerHTML = c.exams.length ? `<div class="grid">${c.exams.map(item).join("")}</div>` : `<div class="empty">Practice exams are on the way.</div>`;
    }
  }

  // Random helpers for widgets and exams
  const R = {
    int:(a,b)=>Math.floor(Math.random()*(b-a+1))+a,
    step:(a,b,s)=>R.int(Math.ceil(a/s),Math.floor(b/s))*s,
    pick:a=>a[Math.floor(Math.random()*a.length)],
    shuffle:a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},
    money:(n,d=0)=>(n<0?"-":"")+"$"+Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}),
    close:(x,y,tol=1)=>Math.abs(x-y)<=tol
  };

  window.Site = { header, footer, renderCourse, courseDir, esc, R };
  document.addEventListener("DOMContentLoaded", () => { header(document.body.dataset.active); footer(); });
})();
