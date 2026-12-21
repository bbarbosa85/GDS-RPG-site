(function () {
  "use strict";
  var root = document.body.getAttribute("data-root") || "";
  var norm = function (s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  var data = (window.SEARCH || []).map(function (d) { return { d: d, t: norm(d.t), x: norm(d.x) }; });
  var q = document.getElementById("q"), box = document.getElementById("results");
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function run() {
    var terms = norm(q.value).split(/\s+/).filter(Boolean);
    if (!terms.length) { box.hidden = true; return; }
    var hits = [];
    data.forEach(function (e) {
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var inT = e.t.indexOf(terms[i]) >= 0, inX = e.x.indexOf(terms[i]) >= 0;
        if (!inT && !inX) return;
        score += inT ? 10 : 1;
      }
      hits.push({ e: e, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score; });
    box.innerHTML = hits.length ? hits.slice(0, 12).map(function (h) {
      var i = h.e.x.indexOf(terms[0]), snip = "";
      if (i >= 0) { var raw = h.e.d.x; snip = raw.slice(Math.max(0, i - 40), i + 90); }
      return '<a href="' + root + h.e.d.u + '"><b>' + esc(h.e.d.t) + "</b><small>" + esc(h.e.d.s) + (snip ? " · …" + esc(snip) + "…" : "") + "</small></a>";
    }).join("") : '<p class="none">Nada encontrado.</p>';
    box.hidden = false;
  }
  if (q && box) {
    q.addEventListener("input", run);
    q.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { box.hidden = true; q.blur(); }
      if (ev.key === "Enter") { var a = box.querySelector("a"); if (a) location.href = a.href; }
    });
    document.addEventListener("click", function (ev) { if (!ev.target.closest(".search")) box.hidden = true; });
  }
  var chips = document.querySelector(".chips");
  if (chips) chips.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    chips.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    var f = b.getAttribute("data-f");
    document.querySelectorAll(".gallery figure").forEach(function (fig) { fig.hidden = !!f && fig.getAttribute("data-g") !== f; });
  });
})();
