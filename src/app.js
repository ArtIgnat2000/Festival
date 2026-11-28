/* Что такое фестиваль? — логика слайд-дека (ядро v1.0).
   Паттерн повторяет образец newyeartradition: верхняя панель с точками,
   прогресс, нижние стрелки, клавиши ←/→/Home/End/F, полноэкранный режим.
   Фестивальные слайды строятся из window.FESTIVAL_DATA (data.js). */
(function () {
  "use strict";
  var D = window.FESTIVAL_DATA;
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var dots = document.getElementById("dots");
  var current = 0;
  var globeStarted = false;

  /* Слайд 2: точное определение фестиваля */
  var SIGN_ICONS = {
    theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    program: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    year: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>'
  };

  function renderDefinitionSlide() {
    var root = document.getElementById("defRoot");
    if (!root) return;

    var header = document.createElement("div");
    header.className = "def-header";
    var titleWrap = document.createElement("div");
    var eyebrow = document.createElement("p");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = D.definitionEyebrow || "Определение";
    var h2 = document.createElement("h2");
    h2.textContent = D.definitionTitle || "Что такое фестиваль?";
    titleWrap.appendChild(eyebrow);
    titleWrap.appendChild(h2);
    header.appendChild(titleWrap);

    if (D.definitionOrigin) {
      var origin = document.createElement("p");
      origin.className = "def-origin";
      origin.textContent = D.definitionOrigin;
      header.appendChild(origin);
    }
    root.appendChild(header);

    var card = document.createElement("div");
    card.className = "def-card";
    var lead = document.createElement("p");
    lead.className = "def-lead";
    var sep = " — ";
    var dashIdx = (D.definition || "").indexOf(sep);
    if (dashIdx > 0) {
      var term = document.createElement("strong");
      term.textContent = D.definition.slice(0, dashIdx);
      lead.appendChild(term);
      lead.appendChild(document.createTextNode(D.definition.slice(dashIdx)));
    } else {
      lead.textContent = D.definition || "";
    }
    card.appendChild(lead);

    if (D.definitionDetail) {
      var detail = document.createElement("p");
      detail.className = "def-detail";
      detail.textContent = D.definitionDetail;
      card.appendChild(detail);
    }
    root.appendChild(card);

    if (D.signs && D.signs.length) {
      var grid = document.createElement("div");
      grid.className = "def-signs";
      D.signs.forEach(function (s) {
        var item = document.createElement("article");
        item.className = "def-sign";
        var itemHead = document.createElement("div");
        itemHead.className = "def-sign-head";
        var iconBox = document.createElement("span");
        iconBox.className = "def-sign-icon";
        if (s.colorSoft) iconBox.style.setProperty("--sign-bg", s.colorSoft);
        if (s.color) iconBox.style.setProperty("--sign-fg", s.color);
        iconBox.innerHTML = SIGN_ICONS[s.icon] || SIGN_ICONS.theme;
        var h3 = document.createElement("h3");
        h3.textContent = s.title;
        itemHead.appendChild(iconBox);
        itemHead.appendChild(h3);

        var p = document.createElement("p");
        p.textContent = s.text;
        item.appendChild(itemHead);
        item.appendChild(p);
        grid.appendChild(item);
      });
      root.appendChild(grid);
    }
  }
  renderDefinitionSlide();

  /* Фестивальные слайды */
  function festivalSlide(f, index) {
    var section = document.createElement("section");
    section.className = "slide";
    section.dataset.title = f.name + " — " + f.country;
    section.dataset.festival = f.id;
    section.id = "s-" + f.id;
    section.innerHTML =
      '<div class="festival-layout">' +
        '<div class="fest-copy">' +
          '<div class="fest-heading"><p class="fest-country">' + f.flag + " " + f.country + " · " + f.season + "</p>" +
          '<h2 class="fest-name">' + f.name + "</h2></div>" +
          '<p class="fest-hook">' + f.hook + "</p>" +
        "</div>" +
        '<figure class="fest-visual">' +
          '<img src="' + f.image + '" alt="' + f.alt + '" loading="lazy" decoding="async">' +
        "</figure>" +
      "</div>";
    if (index === D.festivals.length - 1) {
      var refrain = document.createElement("p");
      refrain.className = "refrain middle-refrain";
      refrain.textContent = D.refrain;
      section.appendChild(refrain);
    }
    return section;
  }

  /* Вставляем фестивальные слайды перед финалом */
  var deck = document.getElementById("deck");
  var finale = document.getElementById("s-recap");
  D.festivals.forEach(function (f, i) {
    deck.insertBefore(festivalSlide(f, i), finale);
  });
  slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));

  /* ---------- Точки и прогресс ---------- */
  slides.forEach(function (s, i) {
    var b = document.createElement("button");
    b.className = "dot" + (i === 0 ? " active" : "");
    b.title = s.dataset.title || "";
    b.setAttribute("aria-label", "Слайд " + (i + 1) + ": " + (s.dataset.title || ""));
    b.dataset.slideIndex = String(i);
    dots.appendChild(b);
  });
  var progress = document.getElementById("progress");
  slides.forEach(function () {
    progress.appendChild(document.createElement("i"));
  });

  function updateNavigation() {
    document.getElementById("previousSlide").disabled = current === 0;
    document.getElementById("nextSlide").disabled = current === slides.length - 1;
    var counter = document.getElementById("counter");
    counter.textContent = (current + 1) + " / " + slides.length;
    counter.setAttribute("aria-label", "Слайд " + (current + 1) + " из " + slides.length + ": " + (slides[current].dataset.title || ""));
    Array.prototype.forEach.call(dots.children, function (d, n) {
      d.classList.toggle("active", n === current);
      d.setAttribute("aria-current", n === current ? "step" : "false");
    });
    Array.prototype.forEach.call(progress.children, function (seg, n) {
      seg.className = n < current ? "done" : n === current ? "now" : "";
    });
  }

  /* ---------- Облачки вопросов ---------- */
  var cloud = document.getElementById("pauseCloud");
  var cloudText = document.getElementById("pauseText");
  var cloudTimer = null;
  function showCloud(text) {
    cloudText.textContent = text;
    cloud.hidden = false;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(function () { cloud.hidden = true; }, 20000);
  }
  function hideCloud() { cloud.hidden = true; clearTimeout(cloudTimer); }
  document.getElementById("pauseSkip").addEventListener("click", hideCloud);

  /* ---------- Переход ---------- */
  function goTo(i) {
    var target = Math.max(0, Math.min(slides.length - 1, i));
    if (target === current) return;
    current = target;
    slides.forEach(function (s, n) { s.classList.toggle("active", n === current); });
    updateNavigation();
    document.getElementById("deck").scrollTo({ top: 0, behavior: "smooth" });
    hideCloud();
    var id = slides[current].id;
    if (id === "s-songkran") showCloud(D.pauses.afterSongkran);
    if (id === "s-map" && !globeStarted) {
      globeStarted = true;
      window.startGlobe && window.startGlobe();
    }
    if (window.setGlobeActive) window.setGlobeActive(id === "s-map");
  }
  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  document.getElementById("nextSlide").addEventListener("click", next);
  document.getElementById("previousSlide").addEventListener("click", prev);
  document.getElementById("fullscreenBtn").addEventListener("click", function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen();
  });
  document.getElementById("restartBtn").addEventListener("click", function () { goTo(0); });
  document.addEventListener("festival:jump", function (e) { goTo(e.detail); });
  /* Легенда карты */
  var legend = document.getElementById("globeLegend");
  if (legend) {
    D.festivals.forEach(function (f) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = f.flag + " " + f.name;
      chip.setAttribute("aria-label", "Перейти к фестивалю: " + f.name);
      chip.addEventListener("click", function () {
        var idx = slides.findIndex(function (s) { return s.dataset.festival === f.id; });
        if (idx >= 0) goTo(idx);
      });
      legend.appendChild(chip);
    });
  }
  dots.addEventListener("click", function (e) {
    var b = e.target.closest(".dot");
    if (b) goTo(Number(b.dataset.slideIndex));
  });


  /* Клавиатура и свайп */
  document.addEventListener("keydown", function (e) {
    if (e.target.matches("input, textarea, select")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Home") { e.preventDefault(); goTo(0); }
    else if (e.key === "End") { e.preventDefault(); goTo(slides.length - 1); }
    else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
      else document.exitFullscreen();
    }
  });
  var touchX = null;
  document.addEventListener("touchstart", function (e) { touchX = e.target.closest(".globe-stage") ? null : e.changedTouches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) (dx < 0 ? next() : prev());
    touchX = null;
  }, { passive: true });

  /* Бегущая строка обложки */
  var track = document.getElementById("marqueeTrack");
  if (track) {
    var items = D.festivals.map(function (f) { return f.name.toUpperCase() + " · " + f.country.toUpperCase(); }).join(" — ");
    track.textContent = items + " — " + items + " — ";
  }

  updateNavigation();
})();
