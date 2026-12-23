document.addEventListener("DOMContentLoaded", function () {
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cards rise in as they scroll into view
  if (!still && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.remove("waiting");
          seen.unobserve(e.target);
        }
      });
    });
    document.querySelectorAll(".command").forEach(function (card) {
      card.classList.add("waiting");
      seen.observe(card);
    });
  }
  // Copy feedback toast
  var toast = document.createElement("div"),
    timer;
  toast.id = "toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);

  // XP bar: every copy earns XP, every 3 copies is a level
  var xp = document.createElement("div"),
    copies = 0;
  xp.id = "xp";
  xp.setAttribute("aria-hidden", "true");
  xp.innerHTML = "<i></i><b>0</b>";
  document.body.appendChild(xp);

  var canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  var drift = [],
    glyphs = [],
    orbs = [],
    hovered = null,
    frame = 0;
  // Runes are random 3x5 pixel patterns, so no special font is needed

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove("show");
    }, 1900);
  }
  document.addEventListener("gear:version", function (event) {
    var count = event.detail.count;
    notify(event.detail.version + "  ·  " + count + (count === 1 ? " tile" : " tiles"));
  });
  document.addEventListener("gear:copied", function (event) {
    var box = event.target,
      title = box.closest(".command").querySelector("h3").textContent;
    notify(event.detail.ok
      ? "Copied: " + title
      : "Copy failed. Select Show commands and copy manually.");
    if (!event.detail.ok) return;
    copies++;
    xp.classList.add("show");
    clearTimeout(xp.hideTimer);
    xp.hideTimer = setTimeout(function () {
      xp.classList.remove("show");
    }, 3500);
    xp.querySelector("b").textContent = Math.floor(copies / 3);
    xp.querySelector("i").style.width = ((copies % 3) * 100) / 3 + "%";
    if (still) return;
    var r = box.getBoundingClientRect();
    for (var i = 0; i < 18; i++) {
      orbs.push({
        x: r.left + r.width / 2,
        y: r.top,
        vx: (Math.random() - 0.5) * 12,
        vy: -Math.random() * 9,
        age: 0,
      });
    }
    if (/Nuke/.test(title)) {
      var page = document.querySelector(".container");
      page.classList.remove("shake");
      void page.offsetWidth;
      page.classList.add("shake");
    }
  });
  // Particle canvas and animation
  if (still) return;
  canvas.id = "particles";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  function size() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  size();
  addEventListener("resize", size);
  document.querySelectorAll(".command").forEach(function (card) {
    card.addEventListener("mouseenter", function () {
      hovered = card;
    });
    card.addEventListener("mouseleave", function () {
      hovered = null;
    });
  });
  for (var i = 0; i < 35; i++) {
    drift.push({
      x: Math.random(),
      y: Math.random(),
      s: 2 + Math.random() * 4,
      v: 0.0004 + Math.random() * 0.0009,
    });
  }

  // Cursor trail: enchantment pixels that drift down and fade (mouse and pen only)
  var trail = [],
    colors = ["#a55cff", "#d9bdff", "#7f20fc9c"];
  addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    for (var i = 0; i < 2; i++) {
      trail.push({
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        s: 4 + Math.random() * 4,
        life: 1,
        c: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (trail.length > 120) trail.splice(0, trail.length - 120);
  });
  // Animation loop
  (function draw() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drift.forEach(function (b) {
      b.y -= b.v;
      if (b.y < 0) {
        b.y = 1;
        b.x = Math.random();
      }
      ctx.fillStyle = "rgba(190,130,255,.45)";
      ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.s, b.s);
    });

    trail = trail.filter(function (t) {
      t.life -= 0.03;
      t.y += 0.6;
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.fillStyle = t.c;
      ctx.fillRect(t.x, t.y, t.s * t.life, t.s * t.life);
      return t.life > 0;
    });
    ctx.globalAlpha = 1;

    // Enchanting-table glyphs fly from the screen edges into the hovered card
    if (hovered && frame % 6 === 0) {
      var r = hovered.getBoundingClientRect();
      var left = Math.random() < 0.5;
      glyphs.push({
        x: left
          ? r.left - 40 - Math.random() * 120
          : r.right + 40 + Math.random() * 120,
        y: Math.max(0, r.top) + Math.random() * 300,
        tx: left ? r.left + 8 : r.right - 8,
        ty: Math.max(0, r.top) + 40 + Math.random() * 160,
        bits: Math.floor(Math.random() * 32767) | 4097,
        t: 0,
      });
    }
    glyphs = glyphs.filter(function (g) {
      g.t += 0.014;
      var k = g.t * g.t;
      ctx.fillStyle =
        "rgba(235,215,255," + Math.sin(Math.PI * Math.min(g.t, 1)) + ")";
      var gx = g.x + (g.tx - g.x) * k,
        gy = g.y + (g.ty - g.y) * k - Math.sin(Math.PI * g.t) * 40;
      for (var n = 0; n < 15; n++) {
        if ((g.bits >> n) & 1)
          ctx.fillRect(gx + (n % 3) * 3, gy + Math.floor(n / 3) * 3, 3, 3);
      }
      return g.t < 1;
    });

    // XP orbs pop out of the copied box, then home in on the XP bar
    var bar = orbs.length && xp.getBoundingClientRect();
    orbs = orbs.filter(function (o) {
      o.age++;
      var dx = bar.left + bar.width / 2 - o.x,
        dy = bar.top - o.y,
        d = Math.hypot(dx, dy);
      if (o.age < 25) {
        o.vy += 0.5;
      } else {
        o.vx = o.vx * 0.85 + (dx / d) * 3;
        o.vy = o.vy * 0.85 + (dy / d) * 3;
      }
      o.x += o.vx;
      o.y += o.vy;
      var glow = o.age % 12 < 6 ? "#7efc20" : "#e8ff3a";
      ctx.fillStyle = glow;
      ctx.fillRect(o.x - 3, o.y - 5, 6, 10);
      ctx.fillRect(o.x - 5, o.y - 3, 10, 6);
      return d > 24 && o.age < 200;
    });
    requestAnimationFrame(draw);
  })();
});
