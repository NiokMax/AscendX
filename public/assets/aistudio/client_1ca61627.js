(() => {
  const all = (s) => [...document.querySelectorAll(s)];
  const select = (s, item) =>
    all(s).forEach((b) => b.setAttribute("aria-pressed", b === item));
  if ($(".gallery")) {
    const dialog = $(".gallery dialog");
    const shots = all(".capture");
    function enlarge(i) {
      const img = shots[i].querySelector("img");
      dialog.querySelector("img").src = img.src;
      dialog.querySelector("img").alt = img.alt;
      dialog.querySelector("p").textContent =
        shots[i].querySelector("figcaption").textContent;
      dialog.showModal();
    }
    all("[data-shot]").forEach(
      (b, i) =>
        (b.onclick = () => {
          select("[data-shot]", b);
          shots.forEach((shot, j) => (shot.hidden = i !== j));
        }),
    );
    all(".window").forEach((b, i) => (b.onclick = () => enlarge(i)));
    all("[data-show]").forEach(
      (b) => (b.onclick = () => enlarge(b.dataset.show)),
    );
    dialog.onclick = (e) => {
      if (e.target.tagName !== "IMG") dialog.close();
    };
  }
  if (!$("#avatar")) return;
  const stage = $(".turntable"),
    canvas = $("#avatar"),
    fallback = $(".standin");
  let viewer,
    visible = false,
    loaded = false,
    started = false,
    id = 0,
    angle = -0.52,
    x = 0,
    y = 0,
    drag,
    frame,
    last = 0,
    current = 0;
  let quality = quiet ? 0 : 1;
  const mode = $("#motion");
  function schedule() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden || !loaded) return;
    frame = requestAnimationFrame(draw);
  }
  function draw(time) {
    if (!visible || document.hidden) return;
    if (quality && time - last < (quality === 1 ? 32 : 16)) {
      schedule();
      return;
    }
    last = time;
    const t = quality ? time / 1000 : 0,
      body = viewer.playerObject,
      skin = body.skin;
    body.rotation.set(0.065, angle + x * 0.12, 0);
    skin.head.rotation.set(y * 0.16, x * 0.26, 0);
    skin.body.scale.y = 1 + 0.006 * Math.sin(t * 2.5);
    skin.leftArm.rotation.set(-0.18, 0.02, 0.06 + 0.026 * Math.sin(t * 2));
    skin.rightArm.rotation.set(0.18, 0, -0.06 - 0.026 * Math.sin(t * 2));
    skin.leftLeg.rotation.x = 0.2;
    skin.rightLeg.rotation.x = -0.2;
    body.position.y = 0.26 * Math.sin(t * 1.9);
    body.cape.rotation.x = 0.22 + 0.045 * Math.sin(t * 2);
    viewer.render();
    if (quality) schedule();
  }
  function resize() {
    if (!viewer || !visible || document.hidden) return;
    viewer.pixelRatio = Math.min(
      devicePixelRatio,
      quality === 2 ? 2 : innerWidth < 700 ? 1.2 : 1.5,
    );
    viewer.setSize(stage.clientWidth, stage.clientHeight);
    schedule();
  }
  async function skin() {
    $("#hint").textContent = mode.hidden ? "Static preview" : "Drag to rotate";
    fallback.src = `site/player${id}.png`;
    fallback.alt = ["Rose", "Violet", "Frost"][id] + " player skin";
    $("#skinName").innerHTML =
      ["Rose", "Violet", "Frost"][id] +
      "<sub>" +
      (id === 1 ? "Slim" : "Classic") +
      "</sub>";
    if (!viewer) return;
    const version = ++current;
    const img = new Image();
    img.src = axTextures[id];
    await img.decode();
    if (version !== current) return;
    viewer.loadSkin(img, { model: id === 1 ? "slim" : "default" });
    loaded = true;
    canvas.hidden = false;
    fallback.hidden = true;
    resize();
  }
  all("[data-skin]").forEach(
    (b, i) =>
      (b.onclick = () => {
        select("[data-skin]", b);
        id = i;
        skin();
      }),
  );
  function load(src) {
    return new Promise((ok, fail) => {
      const script = document.createElement("script");
      script.src = "site/" + src + ".js";
      script.onload = ok;
      script.onerror = fail;
      document.head.append(script);
    });
  }
  function unavailable() {
    $("#importSkin").hidden = true;
    cancelAnimationFrame(frame);
    loaded = false;
    viewer = null;
    canvas.hidden = true;
    fallback.hidden = false;
    mode.hidden = true;
    $("#hint").textContent = "Static preview";
  }
  async function init() {
    started = true;
    try {
      if (!window.WebGL2RenderingContext) return unavailable();
      await Promise.all([load("skinview"), load("textures")]);
      viewer = new skinview3d.SkinViewer({
        canvas,
        width: stage.clientWidth,
        height: stage.clientHeight,
        pixelRatio: 1,
        renderPaused: true,
        enableControls: false,
        fov: 32,
        zoom: 0.89,
      });
      viewer.globalLight.intensity = 2.55;
      viewer.cameraLight.intensity = 1.1;
      viewer.cameraLight.position.set(-10, 16, 12);
      const rim = viewer.cameraLight.clone();
      rim.color.set(0xff84be);
      rim.intensity = 2.8;
      rim.position.set(16, 14, -18);
      viewer.scene.add(rim);
      await viewer.loadCape(axTextures[3]);
      await skin();
      $("#importSkin").hidden = false;
      canvas.addEventListener("webglcontextlost", unavailable);
    } catch {
      unavailable();
    }
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !started) init();
    if (visible) resize();
    else cancelAnimationFrame(frame);
  }).observe(stage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else resize();
  });
  new ResizeObserver(resize).observe(stage);
  $("#importSkin").onclick = () => $("#skinFile").click();
  $("#skinFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file || !viewer) return;
    e.target.value = "";
    const url = URL.createObjectURL(file),
      version = ++current;
    try {
      if (file.type !== "image/png" || file.size > 1048576) throw Error();
      const img = new Image();
      img.src = url;
      await img.decode();
      if (img.width !== 64 || ![32, 64].includes(img.height)) throw Error();
      if (version !== current) return;
      viewer.loadSkin(img, {
        model: img.height === 32 ? "default" : "auto-detect",
      });
      select("[data-skin]", null);
      $("#skinName").innerHTML =
        "Local<sub>" +
        (viewer.playerObject.skin.modelType === "slim" ? "Slim" : "Classic") +
        "</sub>";
      $("#hint").textContent = "Local preview only";
      schedule();
    } catch {
      $("#hint").textContent = "Use a 64×64 or 64×32 PNG";
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  mode.textContent = ["Still", "Auto", "High"][quality];
  mode.onclick = () => {
    quality = (quality + 1) % 3;
    mode.textContent = ["Still", "Auto", "High"][quality];
    resize();
  };
  $(".cinema").onpointermove = (e) => {
    if (drag || quiet || !quality || e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    $(".cinema").style.setProperty("--pan", x * 8 + "px");
  };
  stage.onpointerdown = (e) => {
    drag = [e.clientX, angle];
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (drag) {
      angle = drag[1] + (e.clientX - drag[0]) * 0.017;
      schedule();
    }
  };
  stage.onlostpointercapture = () => (drag = null);
  stage.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      angle += e.key === "ArrowLeft" ? -0.25 : 0.25;
      schedule();
    }
  };
})();
