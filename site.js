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

  // Lightbox: click any content image to view it in a modal in the same page.
  var lb = document.getElementById("lightbox"), lbImg = document.getElementById("lb-img"), lbCap = document.getElementById("lb-cap"), lbClose = document.getElementById("lb-close");
  function isImageUrl(u) { return /\.(jpe?g|png|webp|gif|svg)(\?|#|$)/i.test(u); }
  function openLightbox(src, cap, alt) {
    if (!lb || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = alt || cap || "";
    lbCap.textContent = cap || "";
    lb.hidden = false;
    document.body.classList.add("lb-open");
    if (lbClose) lbClose.focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute("src");
    document.body.classList.remove("lb-open");
  }
  if (lb && lbImg) {
    document.addEventListener("click", function (ev) {
      if (ev.target.closest("#lb-close")) { closeLightbox(); return; }
      if (ev.target === lb) { closeLightbox(); return; }
      if (!lb.hidden) return;
      var img = ev.target.closest("img");
      if (!img) return;
      var a = img.closest("a");
      if (a) {
        var href = a.getAttribute("href") || "";
        if (!isImageUrl(href)) return; // regular links (cards, etc.) keep navigating
        ev.preventDefault();
        var fig = a.closest("figure"), fc = fig && fig.querySelector("figcaption");
        openLightbox(a.href, fc ? fc.textContent : (img.alt || ""), img.alt);
        return;
      }
      if (img.closest("header.top, footer.foot, nav")) return;
      var fig2 = img.closest("figure"), fc2 = fig2 && fig2.querySelector("figcaption");
      openLightbox(img.currentSrc || img.src, fc2 ? fc2.textContent : (img.alt || ""), img.alt);
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeLightbox(); });
  }
})();
