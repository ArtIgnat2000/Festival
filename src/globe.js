/* Интерактивный глобус (адаптирован из образца newyeartradition).
   Вращение мышью/пальцем, зум колесом и кнопками, метки-кнопки фестивалей.
   THREE подставляется бутстрапом из встроенных исходников (офлайн, один файл). */
(function () {
  "use strict";
  var D = window.FESTIVAL_DATA;
  var stage = document.querySelector('.globe-stage[data-globe="main"]');
  var active = false;
  var raf = null;
  var THREE = null;

  function pos(lat, lon, r) {
    var phi = ((lon + 180) * Math.PI) / 180;
    var theta = ((90 - lat) * Math.PI) / 180;
    return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
  }

  function init() {
    var canvasHost = stage.querySelector(".globe-canvas");
    var labelsHost = stage.querySelector(".globe-labels");
    var status = stage.querySelector(".globe-status");
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 3.15);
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

    var group = new THREE.Group();
    group.rotation.set(0.98, THREE.MathUtils.degToRad(170), 0);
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

    var markers = new Map();
    var labels = new Map();
    D.festivals.forEach(function (f) {
      var m = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 16, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(f.color) })
      );
      m.position.copy(pos(f.lat, f.lon, 1.012));
      m.userData.festival = f.id;
      group.add(m);
      markers.set(f.id, m);
      var label = document.createElement("button");
      label.type = "button";
      label.className = "globe-label";
      label.dataset.festival = f.id;
      label.textContent = f.name;
      label.setAttribute("aria-label", f.name + ", " + f.country + ": перейти к слайду");
      label.addEventListener("click", function () { jumpTo(f.id); });
      labelsHost.appendChild(label);
      labels.set(f.id, label);
    });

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
      function () { status.hidden = false; status.textContent = "Глобус без текстуры"; }
    );

    /* Вращение и зум */
    var dragging = false, px = 0, py = 0, velY = 0.00175, zoom = 3.15;
    var canvas = renderer.domElement;
    canvas.addEventListener("pointerdown", function (e) { dragging = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      group.rotation.y += (e.clientX - px) * 0.005;
      group.rotation.x = Math.max(-1.2, Math.min(1.2, group.rotation.x + (e.clientY - py) * 0.004));
      px = e.clientX; py = e.clientY;
    });
    canvas.addEventListener("pointerup", function () { dragging = false; });
    canvas.addEventListener("wheel", function (e) { e.preventDefault(); zoom = Math.max(2.2, Math.min(5, zoom + e.deltaY * 0.002)); camera.position.z = zoom; }, { passive: false });
    stage.querySelectorAll("[data-globe-action]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var a = btn.dataset.globeAction;
        if (a === "zoom-in") zoom = Math.max(2.2, zoom - 0.4);
        if (a === "zoom-out") zoom = Math.min(5, zoom + 0.4);
        if (a === "reset") { group.rotation.set(0.98, THREE.MathUtils.degToRad(170), 0); zoom = 3.15; }
        camera.position.z = zoom;
      });
    });

    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    var v = new THREE.Vector3();
    var projected = new THREE.Vector3();
    function frame() {
      if (!active) { raf = null; return; }
      if (!dragging) group.rotation.y += velY;
      renderer.render(scene, camera);
      /* Позиции подписей */
      var w = stage.clientWidth, h = stage.clientHeight;
      markers.forEach(function (m, id) {
        v.copy(m.position).applyMatrix4(group.matrixWorld);
        var label = labels.get(id);
        if (v.z < 0.15) { label.style.display = "none"; return; }
        label.style.display = "";
        projected.copy(v).project(camera);
        label.style.left = (projected.x + 1) * 0.5 * w + "px";
        label.style.top = (1 - projected.y) * 0.5 * h + "px";
      });
      raf = requestAnimationFrame(frame);
    }
    return { setActive: function (on) { active = on; if (on && !raf) { resize(); raf = requestAnimationFrame(frame); } } };
  }

  function jumpTo(id) {
    var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
    var idx = slides.findIndex(function (s) { return s.dataset.festival === id; });
    if (idx >= 0) {
      document.dispatchEvent(new CustomEvent("festival:jump", { detail: idx }));
    }
  }

  var api = null;
  var wantedActive = false;
  function ensureThree(cb) {
    if (window.__THREE__) { THREE = window.__THREE__; cb(); return; }
    window.addEventListener("three:ready", function () { THREE = window.__THREE__; cb(); }, { once: true });
  }
  window.startGlobe = function () {
    wantedActive = true;
    if (api) return;
    ensureThree(function () {
      try {
        api = init();
        api.setActive(wantedActive);
      } catch (err) {
        stage.querySelector(".globe-status").hidden = false;
      stage.querySelector(".globe-status").textContent = "Не удалось запустить глобус";
        console.error(err);
      }
    });
  };
  window.setGlobeActive = function (on) { wantedActive = on; if (api) api.setActive(on); };
})();
