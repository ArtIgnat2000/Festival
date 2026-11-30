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

  /* ---------- Озвучка слайдов и открыток (как в образце newyeartradition) ---------- */
  var SPEAKER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6l-5 4H4z" fill="currentColor" stroke="none"/><path d="M16.5 9.2a5 5 0 0 1 0 5.6M18.8 6.9a8.5 8.5 0 0 1 0 10.2"/></svg>';
  var narration = new Audio();
  var playingNarration = null;
  var activeVoiceButton = null;

  function setVoiceButton(button, playing) {
    if (!button) return;
    button.classList.toggle("playing", playing);
    button.setAttribute("aria-pressed", playing ? "true" : "false");
    button.setAttribute("aria-label", playing ? "Остановить озвучку" : "Прослушать озвучку");
    button.title = playing ? "Остановить озвучку" : "Прослушать озвучку";
  }
  function stopNarration() {
    narration.pause();
    try { narration.currentTime = 0; } catch (e) { /* файл ещё не загружен — просто остановить */ }
    playingNarration = null;
    setVoiceButton(activeVoiceButton, false);
    activeVoiceButton = null;
  }
  function playAudioFile(key, src, button) {
    if (playingNarration === key) {
      stopNarration();
      return;
    }
    stopNarration();
    playingNarration = key;
    activeVoiceButton = button || null;
    narration.src = src;
    try { narration.currentTime = 0; } catch (e) { /* игнорируем */ }
    setVoiceButton(activeVoiceButton, true);
    var played = narration.play();
    if (played && played.catch) played.catch(function () { stopNarration(); });
  }
  function playSlideNarration(id, button) {
    if (!id) return;
    playAudioFile("slide-" + id, "audio/narration-" + id + ".mp3", button);
  }
  narration.onended = function () {
    setVoiceButton(activeVoiceButton, false);
    playingNarration = null;
    activeVoiceButton = null;
  };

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
      '<div class="festival-layout" style="--fest:' + (f.color || "#aa7a31") + ';--fest-soft:' + (f.colorSoft || "#f0e3c7") + '">' +
        '<div class="fest-copy">' +
          '<div class="fest-heading"><p class="fest-country">' + f.flag + " " + f.country + " · " + f.season + "</p>" +
          '<h2 class="fest-name">' + f.name + "</h2></div>" +
          '<p class="fest-hook">' + f.hook + "</p>" +
        "</div>" +
        '<figure class="fest-visual">' +
          '<img src="' + f.image + '" alt="' + f.alt + '" loading="lazy" decoding="async">' +
          '<span class="fest-stamp" aria-hidden="true"><span class="fest-stamp-label">Ингредиент</span>★ ' + (f.ingredient || "") + "</span>" +
        "</figure>" +
        '<p class="fest-wow"><span class="fest-wow-tag">Вау</span><span class="fest-wow-text">' + (f.wow || f.hook) + "</span></p>" +
      "</div>";
    return section;
  }

  /* Вставляем фестивальные слайды перед финалом */
  var deck = document.getElementById("deck");
  var finale = document.getElementById("s-recap");
  D.festivals.forEach(function (f, i) {
    deck.insertBefore(festivalSlide(f, i), finale);
  });
  slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));

  /* Кнопка озвучки в правом верхнем углу каждого слайда */
  slides.forEach(function (slide, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "voice-button";
    btn.dataset.action = "play-narration";
    btn.dataset.audioId = ("0" + (i + 1)).slice(-2);
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Прослушать озвучку слайда");
    btn.title = "Прослушать озвучку";
    btn.innerHTML = SPEAKER_SVG + '<span class="voice-button-label">Озвучка</span>';
    slide.appendChild(btn);
  });

  function findFestival(id) {
    if (!id) return null;
    for (var i = 0; i < D.festivals.length; i++) {
      if (D.festivals[i].id === id) return D.festivals[i];
    }
    return null;
  }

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
  slides.forEach(function (s, i) {
    var seg = document.createElement("button");
    seg.type = "button";
    seg.className = "progress-seg";
    seg.dataset.title = s.dataset.title || "Слайд " + (i + 1);
    seg.dataset.slideIndex = String(i);
    seg.setAttribute("aria-label", "Слайд " + (i + 1) + ": " + (s.dataset.title || ""));
    seg.innerHTML = '<i aria-hidden="true"></i>';
    seg.addEventListener("click", function () { goTo(i); });
    progress.appendChild(seg);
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
      seg.classList.toggle("done", n < current);
      seg.classList.toggle("now", n === current);
      if (n === current) seg.setAttribute("aria-current", "step");
      else seg.removeAttribute("aria-current");
    });
    /* Кнопка глобуса в нижней панели: на слайде фестиваля ведёт к нему, иначе открывает общий глобус */
    var globeBtn = document.getElementById("openGlobeBtn");
    if (globeBtn) {
      var fest = slides[current].dataset.festival ? findFestival(slides[current].dataset.festival) : null;
      globeBtn.dataset.regionKey = fest ? fest.id : "";
      var gLabel = fest ? "Показать на глобусе: " + fest.name : "Открыть глобус";
      globeBtn.setAttribute("aria-label", gLabel + " (G)");
      globeBtn.title = gLabel + " (G)";
    }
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

  /* ---------- Конфетти в финале ---------- */
  function launchConfetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    var W = (canvas.width = window.innerWidth);
    var H = (canvas.height = window.innerHeight);
    var colors = ["#E84A8A", "#F1453D", "#22B573", "#3B3F9E", "#FFB020", "#2FA8F5", "#aa7a31", "#fffefa"];
    var pieces = [];
    for (var i = 0; i < 170; i++) {
      pieces.push({
        x: Math.random() * W,
        y: -40 - Math.random() * H * 0.45,
        w: 5 + Math.random() * 7,
        h: 7 + Math.random() * 10,
        vy: 1.6 + Math.random() * 2.2,
        sway: 20 + Math.random() * 46,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.25,
        rot: Math.random() * Math.PI,
        color: colors[(Math.random() * colors.length) | 0],
        circle: Math.random() < 0.25
      });
    }
    var start = performance.now();
    function tick(now) {
      var t = (now - start) / 1000;
      ctx.clearRect(0, 0, W, H);
      var alive = 0;
      for (var j = 0; j < pieces.length; j++) {
        var p = pieces[j];
        p.y += p.vy + t * 0.8;
        p.rot += p.spin;
        if (p.y > H + 30) continue;
        alive++;
        var x = p.x + Math.sin(t * 1.6 + p.phase) * p.sway;
        ctx.save();
        ctx.translate(x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.circle) { ctx.beginPath(); ctx.arc(0, 0, p.w * 0.6, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive > 0 && t < 4 && canvas.isConnected) requestAnimationFrame(tick);
      else if (canvas.isConnected) canvas.remove();
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Переход ---------- */
  function goTo(i) {
    var target = Math.max(0, Math.min(slides.length - 1, i));
    if (target === current) return;
    stopNarration();
    current = target;
    slides.forEach(function (s, n) { s.classList.toggle("active", n === current); });
    updateNavigation();
    document.getElementById("deck").scrollTo({ top: 0, behavior: "smooth" });
    hideCloud();
    var id = slides[current].id;
    if (id === "s-songkran") showCloud(D.pauses.afterSongkran);
    if (id === "s-definition" && D.pauses && D.pauses.afterSigns) showCloud(D.pauses.afterSigns);
    if (id === "s-recap") launchConfetti();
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

  /* ---------- Фильтры направлений, точки глобуса и просмотрщик открыток ---------- */
  var mapModal = document.getElementById("regionMapModal");
  var mapCloseBtn = document.getElementById("closeRegionMap");
  var mapEyebrow = document.getElementById("regionMapEyebrow");
  var mapTitle = document.getElementById("regionMapTitle");
  var mapNote = document.getElementById("regionMapNote");
  var mapLegend = document.getElementById("globeLegend");
  var modalLegend = document.getElementById("modalGlobeLegend");
  var mapFilters = document.getElementById("mapFilters");
  var modalFilters = document.getElementById("modalFilters");
  var legendCount = document.getElementById("legendCount");
  var modalLegendCount = document.getElementById("modalLegendCount");
  var mapReturnFocus = null;
  var activeFilter = "all";
  var focusedPointId = null;

  var viewerModal = document.getElementById("festivalViewer");
  var viewerCloseBtn = document.getElementById("closeViewer");
  var viewerPlace = document.getElementById("viewerPlace");
  var viewerDialog = viewerModal ? viewerModal.querySelector(".viewer-dialog") : null;
  var viewerStamp = document.getElementById("viewerStamp");
  var viewerStampText = document.getElementById("viewerStampText");
  var viewerWow = document.getElementById("viewerWow");
  var viewerSeason = document.getElementById("viewerSeason");
  var viewerCounter = document.getElementById("viewerCounter");
  var viewerPrev = document.getElementById("viewerPrev");
  var viewerNext = document.getElementById("viewerNext");
  var viewerImage = document.getElementById("viewerImage");
  var viewerDots = document.getElementById("viewerDots");
  var viewerTitle = document.getElementById("viewerTitle");
  var viewerHook = document.getElementById("viewerHook");
  var viewerFact = document.getElementById("viewerFact");
  var viewerShowAll = document.getElementById("viewerShowAll");
  var viewerOpenSlide = document.getElementById("viewerOpenSlide");

  var viewerState = {
    point: null,
    items: [],
    index: 0,
    ignoreFilter: false,
    returnFocus: null
  };

  function playViewerNarration(button) {
    var item = viewerState.items[viewerState.index];
    if (!item) return;
    playAudioFile("viewer-" + item.id, "audio/viewer-" + item.id + ".mp3", button);
  }

  function getGlobePoints() {
    if (D.globePoints && D.globePoints.length) return D.globePoints;
    return D.festivals.map(function (f) {
      return {
        id: f.id,
        label: f.name,
        country: f.country,
        flag: f.flag,
        lat: f.lat,
        lon: f.lon,
        color: f.color,
        items: [f]
      };
    });
  }

  function itemMatchesCategory(item, catId) {
    if (!catId || catId === "all") return true;
    if (Array.isArray(item.categories)) return item.categories.indexOf(catId) >= 0;
    return item.category === catId;
  }

  function getPointMatchingItems(pt, catId) {
    return (pt.items || []).filter(function (item) { return itemMatchesCategory(item, catId); });
  }

  function findPointForKey(key) {
    if (!key) return null;
    var points = getGlobePoints();
    for (var i = 0; i < points.length; i++) {
      var pt = points[i];
      if (pt.id === key) return pt;
      for (var j = 0; j < (pt.items || []).length; j++) {
        var it = pt.items[j];
        if (it.id === key || it.slideId === key) return pt;
      }
    }
    return null;
  }

  function findCategoryMeta(catId) {
    if (!D.categories) return null;
    for (var i = 0; i < D.categories.length; i++) {
      if (D.categories[i].id === catId) return D.categories[i];
    }
    return null;
  }

  function rebuildFilterBar(container) {
    if (!container || !D.categories) return;
    container.innerHTML = "";
    D.categories.forEach(function (cat) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-chip" + (cat.id === activeFilter ? " is-active" : "");
      btn.dataset.category = cat.id;
      btn.setAttribute("aria-pressed", cat.id === activeFilter ? "true" : "false");
      var dot = document.createElement("i");
      dot.className = "filter-dot";
      if (cat.color) dot.style.setProperty("--cat-color", cat.color);
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(cat.label));
      btn.addEventListener("click", function () { setFilter(cat.id); });
      container.appendChild(btn);
    });
  }

  function rebuildLegend(container, highlightPointId) {
    if (!container) return;
    container.innerHTML = "";
    var points = getGlobePoints().slice().sort(function (a, b) {
      return String(a.label).localeCompare(String(b.label), "ru");
    });
    points.forEach(function (pt) {
      var matching = getPointMatchingItems(pt, activeFilter);
      if (!matching.length) return;
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (highlightPointId && pt.id === highlightPointId ? " is-selected" : "");
      chip.dataset.pointId = pt.id;
      var labelText = matching.length > 1
        ? pt.flag + " " + pt.label + " · " + matching.length
        : pt.flag + " " + (activeFilter === "all" ? pt.label : matching[0].name);
      chip.textContent = labelText;
      var names = matching.map(function (x) { return x.name; }).join(", ");
      chip.title = pt.label + " (" + pt.country + "): " + names;
      chip.setAttribute("aria-label", pt.label + ", " + pt.country + " — " + names + ": открыть открытки");
      chip.addEventListener("click", function () {
        openFestivalViewer(pt.id, { filter: activeFilter, trigger: chip });
      });
      container.appendChild(chip);
    });
  }

  function updateCounts() {
    var points = getGlobePoints();
    var pointCount = 0;
    var itemCount = 0;
    points.forEach(function (pt) {
      var m = getPointMatchingItems(pt, activeFilter);
      if (m.length) {
        pointCount++;
        itemCount += m.length;
      }
    });
    var countText = pointCount + " точек · " + itemCount + " фестивалей";
    if (legendCount) legendCount.textContent = countText;
    if (modalLegendCount) modalLegendCount.textContent = countText;
  }

  function syncFilterUI() {
    [mapFilters, modalFilters].forEach(function (bar) {
      if (!bar) return;
      Array.prototype.forEach.call(bar.children, function (btn) {
        var on = btn.dataset.category === activeFilter;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
    rebuildLegend(mapLegend, null);
    rebuildLegend(modalLegend, focusedPointId);
    updateCounts();
  }

  function setFilter(catId) {
    activeFilter = catId || "all";
    syncFilterUI();
    if (window.setGlobeFilter) window.setGlobeFilter(activeFilter);
  }

  rebuildFilterBar(mapFilters);
  rebuildFilterBar(modalFilters);
  syncFilterUI();

  /* Без WebGL список — единственный способ открыть фестивали: раскрываем его сами */
  function webglAvailable() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  if (!webglAvailable()) {
    Array.prototype.forEach.call(document.querySelectorAll(".legend-accordion"), function (d) { d.open = true; });
  }

  var CATEGORY_SOFT = {
    tradition: "#FFE9C2",
    music: "#D3F2E3",
    auto: "#FFD9D6",
    light: "#D9DAF2",
    food: "#FFD9E8"
  };

  function renderViewerFrame() {
    stopNarration();
    var pt = viewerState.point;
    var list = viewerState.items;
    if (!pt || !list.length) return;
    var idx = Math.max(0, Math.min(list.length - 1, viewerState.index));
    viewerState.index = idx;
    var item = list[idx];
    var catMeta = findCategoryMeta(item.category);
    var festColor = (catMeta && catMeta.color) || "#aa7a31";
    var festSoft = (item.category && CATEGORY_SOFT[item.category]) || "#f0e3c7";
    if (viewerDialog) {
      viewerDialog.style.setProperty("--fest", festColor);
      viewerDialog.style.setProperty("--fest-soft", festSoft);
    }

    if (viewerPlace) viewerPlace.textContent = pt.flag + " " + pt.label + ", " + pt.country;
    if (viewerStamp) {
      viewerStamp.hidden = !catMeta;
      if (catMeta && viewerStampText) viewerStampText.textContent = "★ " + String(catMeta.label).toUpperCase();
    }
    if (viewerSeason) viewerSeason.textContent = item.season || "";

    var multi = list.length > 1;
    if (viewerCounter) {
      viewerCounter.hidden = !multi;
      if (multi) viewerCounter.textContent = (idx + 1) + " / " + list.length;
    }
    if (viewerPrev) viewerPrev.hidden = !multi;
    if (viewerNext) viewerNext.hidden = !multi;

    if (viewerDots) {
      viewerDots.innerHTML = "";
      viewerDots.hidden = !multi;
      if (multi) {
        list.forEach(function (entry, i) {
          var pill = document.createElement("button");
          pill.type = "button";
          pill.className = "viewer-dot-pill" + (i === idx ? " active" : "");
          pill.textContent = entry.name;
          pill.setAttribute("aria-pressed", i === idx ? "true" : "false");
          pill.addEventListener("click", function () {
            viewerState.index = i;
            renderViewerFrame();
          });
          viewerDots.appendChild(pill);
        });
      }
    }

    if (viewerImage) {
      viewerImage.src = item.image || "";
      viewerImage.alt = item.alt || item.name;
      viewerImage.classList.remove("viewer-img-in");
      void viewerImage.offsetWidth;
      viewerImage.classList.add("viewer-img-in");
    }
    if (viewerTitle) viewerTitle.textContent = item.name || "";
    if (viewerHook) viewerHook.textContent = item.hook || "";
    if (viewerFact) viewerFact.textContent = item.fact || "";
    if (viewerWow) viewerWow.hidden = !item.fact;

    if (viewerOpenSlide) {
      var targetIdx = item.slideId
        ? slides.findIndex(function (s) { return s.dataset.festival === item.slideId; })
        : -1;
      viewerOpenSlide.hidden = targetIdx < 0;
      viewerOpenSlide.dataset.slideTarget = targetIdx >= 0 ? String(targetIdx) : "";
    }

    if (viewerShowAll) {
      var allCount = (pt.items || []).length;
      var filteredOut = !viewerState.ignoreFilter && activeFilter !== "all" && allCount > list.length;
      viewerShowAll.hidden = !filteredOut;
      if (filteredOut) {
        viewerShowAll.textContent = "Все в этой точке (" + allCount + ")";
      }
    }
  }

  function openFestivalViewer(pointId, opts) {
    if (!viewerModal) return;
    var pt = findPointForKey(pointId);
    if (!pt || !pt.items || !pt.items.length) return;
    var options = opts || {};
    var filter = options.ignoreFilter ? "all" : (options.filter || activeFilter);
    var items = getPointMatchingItems(pt, filter);
    var ignoreFilter = Boolean(options.ignoreFilter);
    if (!items.length) {
      items = pt.items.slice();
      ignoreFilter = true;
    }
    var initialIdx = 0;
    if (options.initialItemId) {
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === options.initialItemId || items[i].slideId === options.initialItemId) {
          initialIdx = i;
          break;
        }
      }
    }
    viewerState.point = pt;
    viewerState.items = items;
    viewerState.index = initialIdx;
    viewerState.ignoreFilter = ignoreFilter;
    viewerState.returnFocus = options.trigger || document.activeElement;

    renderViewerFrame();
    viewerModal.hidden = false;
    viewerModal.classList.add("open");
    if (viewerCloseBtn && viewerCloseBtn.focus) viewerCloseBtn.focus();
  }

  function stepViewer(delta) {
    if (!viewerState.items || viewerState.items.length < 2) return;
    var len = viewerState.items.length;
    viewerState.index = (viewerState.index + delta + len) % len;
    renderViewerFrame();
  }

  function closeFestivalViewer(opts) {
    if (!viewerModal || !viewerModal.classList.contains("open")) return;
    stopNarration();
    viewerModal.classList.remove("open");
    viewerModal.hidden = true;
    var shouldRestore = !opts || opts.restoreFocus !== false;
    if (shouldRestore && viewerState.returnFocus && viewerState.returnFocus.isConnected && viewerState.returnFocus.focus) {
      viewerState.returnFocus.focus();
    }
    viewerState.returnFocus = null;
  }

  if (viewerCloseBtn) viewerCloseBtn.addEventListener("click", function () { closeFestivalViewer(); });
  if (viewerPrev) viewerPrev.addEventListener("click", function () { stepViewer(-1); });
  if (viewerNext) viewerNext.addEventListener("click", function () { stepViewer(1); });
  if (viewerShowAll) {
    viewerShowAll.addEventListener("click", function () {
      if (!viewerState.point) return;
      var curItem = viewerState.items[viewerState.index];
      viewerState.ignoreFilter = true;
      viewerState.items = viewerState.point.items.slice();
      viewerState.index = 0;
      if (curItem) {
        for (var i = 0; i < viewerState.items.length; i++) {
          if (viewerState.items[i].id === curItem.id) { viewerState.index = i; break; }
        }
      }
      renderViewerFrame();
    });
  }
  if (viewerOpenSlide) {
    viewerOpenSlide.addEventListener("click", function () {
      var target = Number(viewerOpenSlide.dataset.slideTarget);
      closeFestivalViewer({ restoreFocus: false });
      closeRegionMap({ restoreFocus: false });
      if (!isNaN(target) && target >= 0) goTo(target);
    });
  }
  if (viewerModal) {
    viewerModal.addEventListener("click", function (e) {
      if (e.target === viewerModal) closeFestivalViewer();
    });
  }

  /* Свайп внутри просмотрщика открыток */
  var viewerTouchX = null;
  if (viewerModal) {
    viewerModal.addEventListener("touchstart", function (e) {
      viewerTouchX = e.changedTouches[0].clientX;
    }, { passive: true });
    viewerModal.addEventListener("touchend", function (e) {
      if (viewerTouchX === null) return;
      var dx = e.changedTouches[0].clientX - viewerTouchX;
      if (Math.abs(dx) > 50) stepViewer(dx < 0 ? 1 : -1);
      viewerTouchX = null;
    }, { passive: true });
  }

  /* ---------- Модальное окно глобуса ---------- */
  function openRegionMap(key) {
    if (!mapModal) return;
    var fest = findFestival(key);
    var pt = findPointForKey(key);
    focusedPointId = pt ? pt.id : null;
    mapReturnFocus = document.activeElement;

    if (pt && activeFilter !== "all" && !getPointMatchingItems(pt, activeFilter).length) {
      activeFilter = "all";
      if (window.setGlobeFilter) window.setGlobeFilter("all");
    }

    if (fest && pt) {
      if (mapEyebrow) mapEyebrow.textContent = "Место на глобусе";
      if (mapTitle) mapTitle.textContent = fest.flag + " " + fest.name + " — " + fest.country;
      if (mapNote) mapNote.textContent = "Нажмите на точку на глобусе, чтобы открыть открытки («" + pt.label + "»).";
    } else {
      if (mapEyebrow) mapEyebrow.textContent = "Интерактивный атлас";
      if (mapTitle) mapTitle.textContent = "Фестивали мира";
      if (mapNote) mapNote.textContent = "Выберите направление и нажмите на точку, чтобы открыть открытки.";
    }

    syncFilterUI();
    mapModal.hidden = false;
    mapModal.classList.add("open");
    if (mapCloseBtn && mapCloseBtn.focus) mapCloseBtn.focus();
    if (window.ensureGlobe) {
      window.ensureGlobe("modal", function (globe) {
        if (!globe || !mapModal.classList.contains("open")) return;
        globe.setFilter(activeFilter);
        globe.focus(pt ? pt.id : null);
        var sync = function () {
          globe.resize();
          globe.setActive(mapModal.classList.contains("open"));
        };
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(sync);
        else sync();
      });
    }
  }

  function closeRegionMap(opts) {
    if (!mapModal || !mapModal.classList.contains("open")) return;
    mapModal.classList.remove("open");
    mapModal.hidden = true;
    focusedPointId = null;
    if (window.setModalGlobeActive) window.setModalGlobeActive(false);
    var shouldRestore = !opts || opts.restoreFocus !== false;
    if (shouldRestore && mapReturnFocus && mapReturnFocus.isConnected && mapReturnFocus.focus) {
      mapReturnFocus.focus();
    }
    mapReturnFocus = null;
  }

  function trapModalFocus(modal, event) {
    var items = Array.prototype.slice.call(
      modal.querySelectorAll('button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')
    ).filter(function (item) {
      return !item.hidden && item.style.display !== "none" && (!item.getClientRects || item.getClientRects().length > 0);
    });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (mapCloseBtn) {
    mapCloseBtn.addEventListener("click", function () { closeRegionMap(); });
  }
  if (mapModal) {
    mapModal.addEventListener("click", function (e) {
      if (e.target === mapModal) closeRegionMap();
    });
  }
  document.addEventListener("click", function (e) {
    var trigger = e.target.closest && e.target.closest('[data-action="open-region-map"]');
    if (trigger) openRegionMap(trigger.dataset.regionKey || "");
    var voice = e.target.closest && e.target.closest('[data-action="play-narration"]');
    if (voice) playSlideNarration(voice.dataset.audioId, voice);
    var vvoice = e.target.closest && e.target.closest('[data-action="play-viewer-narration"]');
    if (vvoice) playViewerNarration(vvoice);
  });
  /* Выпадающий список фестивалей: закрыть кликом вне панели */
  document.addEventListener("click", function (e) {
    Array.prototype.forEach.call(document.querySelectorAll(".legend-accordion[open]"), function (d) {
      if (!d.contains(e.target)) d.open = false;
    });
  });
  document.addEventListener("festival:open-point", function (e) {
    var detail = e.detail || {};
    openFestivalViewer(detail.pointId, { filter: detail.filter || activeFilter });
  });
  document.addEventListener("festival:jump", function (e) {
    closeFestivalViewer({ restoreFocus: false });
    closeRegionMap({ restoreFocus: false });
    goTo(e.detail);
  });

  dots.addEventListener("click", function (e) {
    var b = e.target.closest(".dot");
    if (b) goTo(Number(b.dataset.slideIndex));
  });


  /* Клавиатура и свайп */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      Array.prototype.forEach.call(document.querySelectorAll(".legend-accordion[open]"), function (d) { d.open = false; });
    }
    if (viewerModal && viewerModal.classList.contains("open")) {
      if (e.key === "Escape") { e.preventDefault(); closeFestivalViewer(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); stepViewer(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepViewer(-1); }
      else if (e.key === "Tab") { trapModalFocus(viewerModal, e); }
      return;
    }
    if (mapModal && mapModal.classList.contains("open")) {
      if (e.key === "Escape") { e.preventDefault(); closeRegionMap(); }
      else if (e.key === "Tab") { trapModalFocus(mapModal, e); }
      return;
    }
    if (e.target.matches("input, textarea, select")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
    else if (e.key === "Home") { e.preventDefault(); goTo(0); }
    else if (e.key === "End") { e.preventDefault(); goTo(slides.length - 1); }
    else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(function () {});
      else document.exitFullscreen();
    }
    else if (e.key === "g" || e.key === "G" || e.key === "п" || e.key === "П") {
      e.preventDefault();
      var festKey = slides[current].dataset.festival || "";
      openRegionMap(festKey);
    }
  });
  var touchX = null;
  document.addEventListener("touchstart", function (e) {
    if (
      (viewerModal && viewerModal.classList.contains("open")) ||
      (mapModal && mapModal.classList.contains("open")) ||
      (e.target.closest && e.target.closest(".globe-stage"))
    ) {
      touchX = null;
      return;
    }
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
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
