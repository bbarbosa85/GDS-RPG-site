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

  // Lightbox / gallery carousel: click any content image to view it in a modal in the same page.
  var lb = document.getElementById("lightbox"), lbImg = document.getElementById("lb-img"), lbCap = document.getElementById("lb-cap"), lbCount = document.getElementById("lb-count");
  var lbClose = document.getElementById("lb-close"), lbPrev = document.getElementById("lb-prev"), lbNext = document.getElementById("lb-next"), lbStrip = document.getElementById("lb-strip");
  var lbItems = [], lbIndex = 0;
  function isImageUrl(u) { return /\.(jpe?g|png|webp|gif|svg)(\?|#|$)/i.test(u); }
  function itemFromFigure(fig) {
    var a = fig.querySelector("a"), img = fig.querySelector("img"), fc = fig.querySelector("figcaption");
    var href = a ? (a.getAttribute("href") || "") : "";
    return {
      large: isImageUrl(href) ? a.href : (img.currentSrc || img.src),
      thumb: img.currentSrc || img.src,
      cap: fc ? fc.textContent : (img.alt || ""),
      alt: img.alt || ""
    };
  }
  function renderLightbox() {
    var it = lbItems[lbIndex];
    if (!it) return;
    lbImg.src = it.large;
    lbImg.alt = it.alt || it.cap || "";
    lbCap.textContent = it.cap || "";
    if (lbCount) lbCount.textContent = lbItems.length > 1 ? (lbIndex + 1) + " / " + lbItems.length : "";
    if (lbPrev) lbPrev.hidden = lbItems.length < 2;
    if (lbNext) lbNext.hidden = lbItems.length < 2;
    if (lbStrip) {
      lbStrip.hidden = lbItems.length < 2;
      if (lbItems.length > 1) {
        Array.prototype.forEach.call(lbStrip.children, function (b, i) {
          var on = i === lbIndex;
          b.classList.toggle("on", on);
          b.setAttribute("aria-current", on ? "true" : "false");
          if (on) {
            var br = b.getBoundingClientRect(), sr = lbStrip.getBoundingClientRect();
            if (br.left < sr.left || br.right > sr.right) lbStrip.scrollLeft += (br.left - sr.left) - (sr.width - br.width) / 2;
          }
        });
      }
    }
  }
  function openLightbox(items, idx) {
    if (!lb || !lbImg) return;
    lbItems = items; lbIndex = idx || 0;
    if (lbStrip) {
      lbStrip.innerHTML = "";
      if (lbItems.length > 1) lbItems.forEach(function (it, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "lb-thumb"; b.setAttribute("data-i", i);
        b.setAttribute("aria-label", "Imagem " + (i + 1) + (it.cap ? ": " + it.cap : ""));
        var t = document.createElement("img"); t.src = it.thumb; t.alt = ""; t.loading = "lazy";
        b.appendChild(t); lbStrip.appendChild(b);
      });
    }
    lb.hidden = false;
    document.body.classList.add("lb-open");
    renderLightbox();
    if (lbClose) lbClose.focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute("src");
    lbItems = []; lbIndex = 0;
    document.body.classList.remove("lb-open");
  }
  function stepLightbox(d) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + d + lbItems.length) % lbItems.length;
    renderLightbox();
  }
  function lightboxFromImg(img) {
    var sheetCard = img.closest(".charsheet .card");
    if (sheetCard) {
      var links = Array.prototype.slice.call(sheetCard.querySelectorAll(".thumbs a"));
      if (links.length) {
        var h2 = sheetCard.querySelector("h2"), prefix = h2 ? h2.textContent.trim() + " — " : "";
        var items = links.map(function (a) {
          var t = a.querySelector("img");
          var title = a.getAttribute("title") || (a.querySelector("span") ? a.querySelector("span").textContent.trim() : "");
          return { large: a.href, thumb: t ? (t.currentSrc || t.src) : a.href, cap: prefix + title, alt: t ? (t.alt || title) : title };
        });
        var cur = img.closest("a"), idx = links.indexOf(cur);
        return { items: items, index: idx < 0 ? 0 : idx };
      }
    }
    var gallery = img.closest(".gallery");
    if (gallery) {
      var figs = Array.prototype.slice.call(gallery.querySelectorAll("figure")).filter(function (f) { return !f.hidden; });
      var cur = img.closest("figure");
      var i = figs.indexOf(cur);
      return { items: figs.map(itemFromFigure), index: i < 0 ? 0 : i };
    }
    var a = img.closest("a"), fig = img.closest("figure"), fc = fig && fig.querySelector("figcaption");
    var href = a ? (a.getAttribute("href") || "") : "";
    return {
      items: [{
        large: isImageUrl(href) ? a.href : (img.currentSrc || img.src),
        thumb: img.currentSrc || img.src,
        cap: fc ? fc.textContent : (img.alt || ""),
        alt: img.alt || ""
      }],
      index: 0
    };
  }
  if (lb && lbImg) {
    document.addEventListener("click", function (ev) {
      if (!lb.hidden) {
        if (ev.target.closest("#lb-close")) { closeLightbox(); return; }
        if (ev.target.closest("#lb-prev")) { ev.preventDefault(); stepLightbox(-1); return; }
        if (ev.target.closest("#lb-next")) { ev.preventDefault(); stepLightbox(1); return; }
        var th = ev.target.closest(".lb-thumb");
        if (th) {
          var ti = parseInt(th.getAttribute("data-i"), 10);
          if (!isNaN(ti)) { lbIndex = ti; renderLightbox(); }
          return;
        }
        if (ev.target === lb) closeLightbox();
        return;
      }
      var img = ev.target.closest("img");
      if (!img) return;
      var a = img.closest("a");
      if (a) {
        var href = a.getAttribute("href") || "";
        if (!isImageUrl(href)) return; // regular links (cards, etc.) keep navigating
        ev.preventDefault();
      } else if (img.closest("header.top, footer.foot, nav")) {
        return;
      }
      var ctx = lightboxFromImg(img);
      openLightbox(ctx.items, ctx.index);
    });
    document.addEventListener("keydown", function (ev) {
      if (lb.hidden) return;
      if (ev.key === "Escape") { closeLightbox(); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); stepLightbox(-1); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); stepLightbox(1); }
    });
  }
})();
