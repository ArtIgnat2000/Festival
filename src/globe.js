/* Интерактивный глобус (адаптирован из образца newyeartradition).
   Поддерживает основной глобус ("main") и модальный глобус ("modal").
   Отображает точки (в каждой точке может быть 1 или несколько фестивалей),
   поддерживает фильтрацию по направлениям, клик по метке и по 3D-маркеру. */
(function () {
  "use strict";
  var D = window.FESTIVAL_DATA;
  var THREE = null;
  var instances = new Map();
  var pendingCallbacks = [];
  var activeFilter = "all";

  function getPoints() {
    if (D.globePoints && D.globePoints.length) return D.globePoints;
    return (D.festivals || []).map(function (f) {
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

  function matchesCategory(item, catId) {
    if (!catId || catId === "all") return true;
    if (Array.isArray(item.categories)) return item.categories.indexOf(catId) >= 0;
    return item.category === catId;
  }

  function getMatchingItems(pt, catId) {
    return (pt.items || []).filter(function (item) {
      return matchesCategory(item, catId);
    });
  }

  function findPointByKey(key) {
    if (!key) return null;
    var points = getPoints();
    for (var i = 0; i < points.length; i++) {
      var pt = points[i];
      if (pt.id === key) return pt;
      for (var j = 0; j < (pt.items || []).length; j++) {
        var item = pt.items[j];
        if (item.id === key || item.slideId === key) return pt;
      }
    }
    return null;
  }

  function categoryColor(catId) {
    if (!catId || catId === "all" || !D.categories) return null;
    for (var i = 0; i < D.categories.length; i++) {
      if (D.categories[i].id === catId) return D.categories[i].color;
    }
    return null;
  }

  function pos(lat, lon, r) {
    var phi = ((lon + 180) * Math.PI) / 180;
    var theta = ((90 - lat) * Math.PI) / 180;
    return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
  }

  function openPoint(pointId) {
    document.dispatchEvent(new CustomEvent("festival:open-point", {
      detail: { pointId: pointId, filter: activeFilter }
    }));
  }

  function initStage(stage) {
    var canvasHost = stage.querySelector(".globe-canvas");
    var labelsHost = stage.querySelector(".globe-labels");
    var status = stage.querySelector(".globe-status");
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 4.0);
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    canvasHost.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xb6d5ff, 1.55));
    var key = new THREE.DirectionalLight(0xfff4dd, 2.25);
    key.position.set(-2.5, 2.2, 4);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0x3579bc, 1.1);
    fill.position.set(3, -1.2, -3);
    scene.add(fill);

    var DEFAULT_PITCH = 0.72;
    var DEFAULT_YAW = THREE.MathUtils.degToRad(150);
    var DEFAULT_ZOOM = 4.0;

    var group = new THREE.Group();
    group.rotation.set(DEFAULT_PITCH, DEFAULT_YAW, 0);
    scene.add(group);
    var earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 72),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 })
    );
    group.add(earth);
    var atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.035, 64, 48),
      new THREE.MeshBasicMaterial({ color: 0x6ebcff, transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false })
    );
    group.add(atmosphere);

    var points = getPoints();
    var markers = new Map();
    var labels = new Map();
    var pointMap = new Map();
    var raycaster = new THREE.Raycaster();
    var pointerNDC = new THREE.Vector2();

    points.forEach(function (pt) {
      pointMap.set(pt.id, pt);
      var m = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 16, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(pt.color || "#aa7a31") })
      );
      m.position.copy(pos(pt.lat, pt.lon, 1.014));
      m.userData.pointId = pt.id;
      m.userData.baseColor = pt.color || "#aa7a31";
      group.add(m);
      markers.set(pt.id, m);

      var label = document.createElement("button");
      label.type = "button";
      label.className = "globe-label";
      label.dataset.pointId = pt.id;
      label.addEventListener("click", function (event) {
        event.stopPropagation();
        openPoint(pt.id);
      });
      labelsHost.appendChild(label);
      labels.set(pt.id, label);
    });

    function applyFilter(catId) {
      var filter = catId || "all";
      var catColor = categoryColor(filter);
      points.forEach(function (pt) {
        var matching = getMatchingItems(pt, filter);
        var m = markers.get(pt.id);
        var label = labels.get(pt.id);
        var visible = matching.length > 0;
        if (m) {
          m.visible = visible;
          if (visible) m.material.color.set(catColor || m.userData.baseColor);
        }
        if (label) {
          label.hidden = !visible;
          if (visible) {
            var count = matching.length;
            var text = count > 1
              ? pt.label + " · " + count
              : (filter === "all" ? pt.label : matching[0].name);
            label.textContent = text;
            var names = matching.map(function (x) { return x.name; }).join(", ");
            label.title = pt.label + " (" + pt.country + "): " + names;
            label.setAttribute("aria-label", pt.label + ", " + pt.country + " — " + names + ": открыть открытки");
            label._hw = null; /* текст изменился — ширину пересчитаем при отрисовке */
          }
        }
      });
    }
    applyFilter(activeFilter);

    new THREE.TextureLoader().load(
      window.__EARTH_TEXTURE__,
      function (tex) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
        earth.material.map = tex;
        earth.material.needsUpdate = true;
        status.hidden = true;
      },
      undefined,
      function () {
        status.hidden = false;
        status.textContent = "Глобус без текстуры";
      }
    );

    /* Вращение, клик по точке и зум */
    var active = false;
    var raf = null;
    var dragging = false;
    var px = 0;
    var py = 0;
    var startX = 0;
    var startY = 0;
    var velY = 0.0014;
    var zoom = DEFAULT_ZOOM;
    var resumeSpinAt = 0;
    var canvas = renderer.domElement;

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      px = e.clientX;
      py = e.clientY;
      startX = e.clientX;
      startY = e.clientY;
      resumeSpinAt = performance.now() + 5000;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      group.rotation.y += (e.clientX - px) * 0.005;
      group.rotation.x = Math.max(-1.2, Math.min(1.2, group.rotation.x + (e.clientY - py) * 0.004));
      px = e.clientX;
      py = e.clientY;
      resumeSpinAt = performance.now() + 5000;
    });
    canvas.addEventListener("pointerup", function (e) {
      if (!dragging) return;
      dragging = false;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) return;
      var bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      pointerNDC.set(
        ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((e.clientY - bounds.top) / bounds.height) * 2 + 1
      );
      raycaster.setFromCamera(pointerNDC, camera);
      scene.updateMatrixWorld(true);
      var visibleMarkers = [];
      markers.forEach(function (m) { if (m.visible) visibleMarkers.push(m); });
      var hit = raycaster.intersectObjects(visibleMarkers, false)[0];
      if (hit && hit.object && hit.object.userData.pointId) {
        openPoint(hit.object.userData.pointId);
      }
    });
    canvas.addEventListener("pointercancel", function () { dragging = false; });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoom = Math.max(2.15, Math.min(5, zoom + e.deltaY * 0.002));
      camera.position.z = zoom;
      resumeSpinAt = performance.now() + 3500;
    }, { passive: false });

    stage.querySelectorAll("[data-globe-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = btn.dataset.globeAction;
        if (a === "zoom-in") zoom = Math.max(2.15, zoom - 0.35);
        if (a === "zoom-out") zoom = Math.min(5, zoom + 0.35);
        if (a === "reset") {
          group.rotation.set(DEFAULT_PITCH, DEFAULT_YAW, 0);
          zoom = DEFAULT_ZOOM;
        }
        camera.position.z = zoom;
        resumeSpinAt = performance.now() + 4500;
      });
    });

    function resize() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    /* Сцена может менять высоту без ресайза окна (аккордеон списка, клавиатура, поворот) */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resize(); });
      ro.observe(stage);
    }
    resize();

    var v = new THREE.Vector3();
    var projected = new THREE.Vector3();

    function frame() {
      if (!active) {
        raf = null;
        return;
      }
      if (!dragging && performance.now() > resumeSpinAt) group.rotation.y += velY;
      renderer.render(scene, camera);
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      if (w && h) {
        markers.forEach(function (m, id) {
          var label = labels.get(id);
          if (!m.visible) {
            label.style.display = "none";
            return;
          }
          v.copy(m.position).applyMatrix4(group.matrixWorld);
          if (v.z < 0.18) {
            label.style.display = "none";
            return;
          }
          label.style.display = "";
          projected.copy(v).project(camera);
          var lx = (projected.x + 1) * 0.5 * w;
          var ly = (1 - projected.y) * 0.5 * h;
          /* Держим подпись целиком внутри сцены: у краёв её обрезал overflow: hidden */
          var halfW = label._hw;
          if (halfW == null) {
            halfW = ((label.offsetWidth || 80) / 2) + 6;
            label._hw = halfW;
          }
          var minX = halfW;
          var maxX = Math.max(w - halfW, halfW);
          lx = Math.min(Math.max(lx, minX), maxX);
          var below = ly < 40; /* сверху не помещается — показываем под точкой */
          if (label._below !== below) {
            label.classList.toggle("label-below", below);
            label._below = below;
          }
          label.style.left = lx + "px";
          label.style.top = ly + "px";
          label.style.zIndex = label.classList.contains("is-selected") ? "4" : String(Math.round(v.z * 100));
        });
      }
      raf = requestAnimationFrame(frame);
    }

    function focus(key) {
      var target = findPointByKey(key);
      markers.forEach(function (m, id) {
        var isTarget = Boolean(target && id === target.id);
        m.scale.setScalar(isTarget ? 1.65 : 1);
        var label = labels.get(id);
        if (label) label.classList.toggle("is-selected", isTarget);
      });
      if (target) {
        group.rotation.y = THREE.MathUtils.degToRad(-90 - target.lon);
        group.rotation.x = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(target.lat), -1.1, 1.1);
        zoom = 3.5;
        camera.position.z = zoom;
        resumeSpinAt = performance.now() + 5000;
      } else {
        group.rotation.set(DEFAULT_PITCH, DEFAULT_YAW, 0);
        zoom = DEFAULT_ZOOM;
        camera.position.z = zoom;
        resumeSpinAt = 0;
      }
    }

    return {
      setActive: function (on) {
        active = Boolean(on);
        if (active && !raf) {
          resize();
          raf = requestAnimationFrame(frame);
        }
      },
      setFilter: applyFilter,
      resize: resize,
      focus: focus
    };
  }

  function mountGlobe(name) {
    var key = name || "main";
    if (instances.has(key)) return instances.get(key);
    var stage = document.querySelector('.globe-stage[data-globe="' + key + '"]');
    if (!stage) return null;
    try {
      var api = initStage(stage);
      instances.set(key, api);
      return api;
    } catch (err) {
      var st = stage.querySelector(".globe-status");
      if (st) {
        st.hidden = false;
        st.textContent = "Не удалось запустить глобус";
      }
      console.error(err);
      return null;
    }
  }

  function ensureThree(cb) {
    if (window.__THREE__) {
      THREE = window.__THREE__;
      cb();
      return;
    }
    pendingCallbacks.push(cb);
    if (pendingCallbacks.length === 1) {
      window.addEventListener("three:ready", function () {
        THREE = window.__THREE__;
        var list = pendingCallbacks.splice(0, pendingCallbacks.length);
        list.forEach(function (fn) { fn(); });
      }, { once: true });
    }
  }

  window.ensureGlobe = function (name, cb) {
    var key = name || "main";
    ensureThree(function () {
      var api = mountGlobe(key);
      if (api) api.setFilter(activeFilter);
      if (cb) cb(api);
    });
  };

  window.setGlobeFilter = function (catId) {
    activeFilter = catId || "all";
    instances.forEach(function (api) { api.setFilter(activeFilter); });
  };

  var mainWantedActive = false;
  window.startGlobe = function () {
    mainWantedActive = true;
    window.ensureGlobe("main", function (api) {
      if (api) api.setActive(mainWantedActive);
    });
  };

  window.setGlobeActive = function (on) {
    mainWantedActive = Boolean(on);
    var api = instances.get("main");
    if (api) api.setActive(mainWantedActive);
  };

  window.setModalGlobeActive = function (on) {
    var api = instances.get("modal");
    if (api) api.setActive(Boolean(on));
  };
})();
