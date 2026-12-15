(() => {
  const game = $("#game"),
    root = $("#widgets");
  const list = (s) => [...document.querySelectorAll(s)];
  const names = ["YouTube", "Twitch", "Kick"];
  const icons = [
    '<path fill="#ff0033" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8"/><path fill="white" d="M9.6 15.6V8.4l6.3 3.6Z"/>',
    '<path fill="#ae79ff" d="M5 0 0 5v17h6v2h3l3-3h5l7-7V0Z"/><path fill="#21152f" d="M6 2h16v11l-4 4h-5l-4 4v-4H6Z"/><path stroke="white" stroke-width="2" d="M12 6v6m6-6v6"/>',
    '<path fill="#53fc18" d="M1 1h7v5h3V4h3V1h8v8h-3v6h3v8h-8v-3h-3v-2H8v5H1Z"/>',
  ];
  const logo = (i) =>
    `<svg class="network" viewBox="0 0 24 24" role="img" aria-label="${names[i]}">${icons[i]}</svg>`;
  const people = [
    "ren",
    "aya",
    "aoi",
    "akiro",
    "vesper",
    "rosa",
    "rin",
    "sol",
    "yomi",
    "runa",
    "fenna",
  ];
  const avatar = (i) =>
    `<img class="pfp" loading="lazy" src="media/${people[i % people.length]}.webp" alt="">`;
  const samples = [
    [1, "LunaBuilds", "What seed is this?"],
    [0, "Rin", "Love the lake view"],
    [2, "creeperCam", "Base on the island?"],
    [0, "Mira", "Check the river bank"],
    [1, "pixel_owen", "That spot is perfect"],
    [2, "Kai", "Tree house time"],
    [0, "Mossy", "Can we see the mods?"],
    [1, "Kira", "Save those coordinates"],
    [2, "LeafRunner", "Birch and spruce combo"],
    [0, "JayCraft", "Where did you spawn?"],
    [1, "Nora", "That view!"],
    [2, "Pinecone", "Boat trip next?"],
  ];
  const events = [
    ["Super Chat", 0, "$10", "Build a bridge across the lake!", "#55cef8"],
    ["New subscriber", 1, "", "Here for the next adventure.", "#bb91ff"],
    ["Membership", 0, "", "Joined the builders club.", "#56dfbf"],
    ["Donation", 2, "$25", "For the next survival stream.", "#ffd377"],
    [
      "Gifted subscriptions",
      1,
      "×5",
      "Five gifts for the community.",
      "#ff91cf",
    ],
    ["Raid", 1, "+32", "The forest crew is here!", "#ffa575"],
  ];
  const labels = [
    "Unified chat",
    "YouTube chat",
    "Twitch chat",
    "Kick chat",
    "Viewers",
    "Stream uptime",
    "Subscriber goal",
    "Recent events",
    "Alert banner",
  ];
  let preset = 0,
    edit = false,
    clock = 0,
    serial = 0,
    sound = false,
    tone = 0,
    active = false,
    audio,
    compact = game.clientWidth < 770;
  let medium = game.clientWidth >= 550;
  const queue = [],
    locked = new Set();
  function toggle(title, value, fn) {
    const b = document.createElement("button");
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", value);
    b.textContent = title;
    b.onclick = () => {
      value = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", value);
      fn(value);
    };
    return b;
  }
  function place(el, x, y, w, h) {
    w = Math.min(100, Math.max(12, w));
    h = Math.min(100, Math.max(7, h));
    Object.assign(el.style, {
      left: Math.min(100 - w, Math.max(0, x)) + "%",
      top: Math.min(100 - h, Math.max(0, y)) + "%",
      width: w + "%",
      height: h + "%",
    });
  }
  const widgets = labels.map((name, i) => {
    const el = document.createElement("section");
    el.className = "widget item" + i;
    el.innerHTML = `<div class="payload"></div><button class="move" title="Move ${name}" aria-label="Move ${name}">✥</button><button class="size" title="Resize ${name}" aria-label="Resize ${name}"></button>`;
    root.append(el);
    const row = document.createElement("div");
    const sw = toggle(name, false, (v) => {
      el.hidden = !v;
      if (v && i === 8) $("#notice").textContent = "Preview an alert below.";
    });
    const lock = document.createElement("button");
    lock.className = "lock";
    lock.setAttribute("aria-label", "Lock " + name);
    lock.title = "Lock position";
    lock.innerHTML =
      '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
    lock.onclick = () => {
      if (locked.has(i)) locked.delete(i);
      else locked.add(i);
      lock.setAttribute("aria-pressed", locked.has(i));
      el.classList.toggle("locked", locked.has(i));
    };
    row.append(sw, lock);
    $("#switches").append(row);
    let start;
    function adjust([x, y, w, h, resize], dx, dy) {
      dx = (dx / game.clientWidth) * 100;
      dy = (dy / game.clientHeight) * 100;
      if (resize)
        place(el, x, y, Math.min(100 - x, w + dx), Math.min(100 - y, h + dy));
      else place(el, x + dx, y + dy, w, h);
    }
    const pos = (target) =>
      ["left", "top", "width", "height"]
        .map((k) => parseFloat(el.style[k]))
        .concat(target.closest(".size") !== null);
    el.onpointerdown = (e) => {
      if (!edit || locked.has(i)) return;
      start = [pos(e.target), e.clientX, e.clientY];
      el.setPointerCapture(e.pointerId);
      el.classList.add("moving");
    };
    el.onpointermove = (e) => {
      if (start) adjust(start[0], e.clientX - start[1], e.clientY - start[2]);
    };
    el.onlostpointercapture = () => {
      start = null;
      el.classList.remove("moving");
    };
    el.onkeydown = (e) => {
      if (edit && !locked.has(i) && e.key.startsWith("Arrow")) {
        e.preventDefault();
        adjust(
          pos(e.target),
          { ArrowRight: 5, ArrowLeft: -5 }[e.key] || 0,
          { ArrowDown: 5, ArrowUp: -5 }[e.key] || 0,
        );
      }
    };
    return { el, sw, lock, body: el.querySelector(".payload") };
  });
  const panel = (i) => widgets[i].body;
  for (let i = 0; i < 4; i++) {
    panel(i).innerHTML =
      `<div class="chatTitle">${i ? logo(i - 1) : "<i></i>"}${labels[i]}</div><div class="feed"></div>`;
  }
  function line(index) {
    const [p, user, msg] = samples[index % samples.length];
    for (const i of [0, p + 1]) {
      const feed = panel(i).lastElementChild;
      const row = document.createElement("div");
      row.className = "msg type" + p;
      row.innerHTML = `${logo(p)}${avatar(index)}<span><time>19:${String(10 + (index % 50)).padStart(2, "0")}</time> <b>${user}</b> ${user === "Mira" ? "<mark>MOD</mark>" : ""} ${msg}</span>`;
      feed.append(row);
      if (feed.childElementCount > 14) feed.firstElementChild.remove();
      feed.scrollTop = feed.scrollHeight;
    }
  }
  for (let i = 0; i < 9; i++) line(i);
  panel(4).innerHTML = "<i></i> LIVE &nbsp; 842 viewers";
  panel(5).textContent = "01:23:04";
  panel(6).innerHTML =
    'Subscriber goal &nbsp; 84 / 100 <div class="progress"></div>';
  panel(7).innerHTML = "<b>Latest event</b><div>Rae · Membership</div>";
  function reset() {
    const positions = compact
      ? [
          [2, 32, 75, 34],
          [2, 32, 94, 17],
          [2, 50, 94, 16],
          [2, 67, 94, 16],
          [0, 0, 59, 12],
          [59, 0, 41, 12],
          [2, 68, 60, 13],
          [60, 53, 38, 19],
          [4, 12, 92, 18],
        ]
      : [
          [2, 31, 33, 44],
          [2, 4, 27, 31],
          [2, 39, 27, 31],
          [70, 30, 28, 31],
          [66.5, 0, 19.5, 12],
          [86, 0, 14, 12],
          [2, 78, 25, 13],
          [74, 65, 24, 16],
          [32, 13, 36, 17],
        ];
    if (game.clientWidth >= 550 && compact) {
      positions[0] = [2, 30, 46, 41];
      positions[6] = [2, 73, 42, 10];
      positions[8] = [21, 11, 58, 17];
      positions[4] = [55, 0, 26, 10];
      positions[5] = [81, 0, 19, 10];
    }
    const enabled = compact
      ? [
          [0, 4, 5, 6, 8],
          [4, 5, 8],
          [1, 2, 3, 4, 5, 8],
        ]
      : [
          [0, 4, 5, 6, 7, 8],
          [0, 4, 5, 8],
          [1, 2, 3, 4, 5, 6, 7, 8],
        ];
    widgets.forEach(({ el, sw, lock }, i) => {
      place(el, ...positions[i]);
      el.hidden = !enabled[preset].includes(i);
      sw.setAttribute("aria-checked", !el.hidden);
      if (locked.has(i)) lock.click();
    });
    list("#presets button").forEach((b, i) =>
      b.setAttribute("aria-pressed", i === preset),
    );
    scrollFeeds();
  }
  function scrollFeeds() {
    list(".feed").forEach((f) => (f.scrollTop = f.scrollHeight));
  }
  new ResizeObserver(() => {
    if (
      compact !== game.clientWidth < 770 ||
      medium !== game.clientWidth >= 550
    ) {
      compact = game.clientWidth < 770;
      medium = game.clientWidth >= 550;
      reset();
    }
    scrollFeeds();
  }).observe(game);
  list("#presets button").forEach(
    (b, i) =>
      (b.onclick = () => {
        preset = i;
        reset();
      }),
  );
  $("#reset").onclick = reset;
  $("#edit").onclick = $("#done").onclick = () => {
    edit = !edit;
    game.classList.toggle("editing", edit);
    $("#settings").hidden = !edit;
    $("#edit").setAttribute("aria-pressed", edit);
    if (!edit) game.scrollIntoView({ block: "center" });
  };
  for (const [title, prop, min, max, val] of [
    ["Font size", "font", 11, 22, 14],
    ["Avatar size", "avatar", 16, 42, 26],
    ["Logo size", "logo", 12, 30, 18],
    ["Opacity", "opacity", 15, 100, 82],
  ]) {
    const lab = document.createElement("label");
    lab.innerHTML = `${title}<output></output><input type="range" min="${min}" max="${max}" value="${val}" aria-label="${title}">`;
    const input = lab.querySelector("input");
    input.oninput = () => {
      const v = input.value + (prop === "opacity" ? "%" : "px");
      lab.querySelector("output").textContent = v;
      game.style.setProperty("--" + prop, v);
      input.style.setProperty(
        "--fill",
        ((input.value - min) / (max - min)) * 100 + "%",
      );
      scrollFeeds();
    };
    $("#sliders").append(lab);
    input.oninput();
  }
  for (const prop of ["tint", "accent"])
    $("#" + prop).oninput = (e) =>
      game.style.setProperty("--" + prop, e.target.value);
  for (const [label, cls, on] of [
    ["Platform logos", "logos", true],
    ["Avatars", "avatars", true],
    ["Timestamps", "times", false],
    ["Fade older messages", "fade", false],
    ["Animate chat", "auto", !quiet],
  ]) {
    const apply = (v) => game.classList.toggle(cls, v);
    $("#extras").append(toggle(label, on, apply));
    apply(on);
  }
  const menu = $("#tones>button");
  menu.onclick = () => {
    menu.nextElementSibling.hidden = !menu.nextElementSibling.hidden;
    menu.setAttribute("aria-expanded", !menu.nextElementSibling.hidden);
  };
  list("#tones div button").forEach(
    (b, i) =>
      (b.onclick = () => {
        tone = i;
        menu.textContent = "Sound · " + b.textContent + " ⌄";
        menu.click();
      }),
  );
  $("#sound").onclick = (e) => {
    sound = !sound;
    e.currentTarget.setAttribute("aria-pressed", sound);
    e.currentTarget.textContent = sound ? "Sound on" : "Muted";
    if (sound) {
      audio ??= new AudioContext();
      audio.resume();
    }
  };
  function next() {
    if (active || !queue.length) return;
    active = true;
    const n = queue.shift(),
      [title, p, amount, msg, color] = events[n];
    const user = ["Shiro", "Misty", "Ace", "Nova", "Mika", "Rex", "Flynn"][
      serial++ % 7
    ];
    panel(7).lastElementChild.textContent = user + " · " + title;
    const box = panel(8);
    box.style.setProperty("--event", color);
    box.innerHTML = `<div class="alert">${avatar(serial)}<div>${logo(p)} <strong>${title} ${amount}</strong><br><b>${user}</b> · ${msg}</div></div>`;
    $("#notice").textContent = title + " · " + user;
    if (sound) {
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.frequency.value = [880, 440, 1320][tone];
      gain.gain.value = 0.075;
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.42);
      osc.connect(gain).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.45);
    }
    setTimeout(() => {
      box.replaceChildren();
      active = false;
      $("#notice").textContent = "";
      next();
    }, 4200);
  }
  events.forEach(([name], i) => {
    const b = document.createElement("button");
    b.dataset.event = name;
    b.textContent = [
      "Super Chat",
      "Subscriber",
      "Membership",
      "Donation",
      "Gift subs",
      "Raid",
    ][i];
    b.onclick = () => {
      if (widgets[8].el.hidden) {
        $("#notice").textContent = "Enable Alert banner in Edit HUD first.";
        return;
      }
      if (queue.length >= 3) {
        $("#notice").textContent =
          "Alert queue full. Wait for the next preview.";
        return;
      }
      queue.push(i);
      next();
      if (game.getBoundingClientRect().top < 0)
        game.scrollIntoView({ block: "center" });
    };
    $("#triggers").append(b);
  });
  let timer,
    visible = false;
  function tick() {
    clearInterval(timer);
    if (!visible || document.hidden) return;
    timer = setInterval(() => {
      clock++;
      panel(5).textContent = new Date((4984 + clock) * 1000)
        .toISOString()
        .slice(11, 19);
      if (clock % 5 === 0 && game.classList.contains("auto"))
        line(8 + clock / 5);
    }, 1000);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    tick();
  }).observe(game);
  document.addEventListener("visibilitychange", tick);
  reset();
})();
