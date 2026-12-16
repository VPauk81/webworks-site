/* Лента примеров: шоу карточки «Здесь может быть ваш сайт» (буквы, фейерверк, конфетти) — как в портфолио WEBWORKS.
   Слушает «gal:change» от js/main.js. */
(function () {
  var gal = document.getElementById("g3d");
  if (!gal) return;
  var stage = gal.querySelector(".g3d__stage"), big = gal.querySelector(".gy-big");
  if (!stage || !big) return;

  // заголовок по буквам (слова не разрываются); после смены языка — заново
  function split() {
    var text = big.textContent.trim(), k = 0;
    big.setAttribute("aria-label", text);
    big.textContent = "";
    text.split(/\s+/).forEach(function (word, w) {
      if (w) big.appendChild(document.createTextNode(" "));
      var wrap = document.createElement("span");
      wrap.className = "gy-w";
      wrap.setAttribute("aria-hidden", "true");
      word.split("").forEach(function (ch) {
        var l = document.createElement("span");
        l.className = "gy-l"; l.textContent = ch; l.style.setProperty("--i", k++);
        wrap.appendChild(l);
      });
      big.appendChild(wrap);
    });
  }
  split();
  document.addEventListener("langchange", split);   // main.js уже записал новый текст (подписан раньше)

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var lite = /\blite\b|perf-lite/.test(document.documentElement.className);

  var canvas = document.createElement("canvas");
  canvas.className = "gal-fx"; canvas.setAttribute("aria-hidden", "true");
  gal.appendChild(canvas);
  var f = canvas.getContext("2d");
  if (!f) return;

  var W = 0, H = 0;
  var sparks = [], rings = [], confetti = [], yours = false;
  var visible = false, raf = 0, last = 0, nextShot = 0, timers = [];
  var BRIGHT = ["#7c3aed", "#ec4899", "#f59e0b", "#0ea5e9", "#10b981", "#ef4444", "#84cc16"];   // readable on the light page

  function rnd(a, z) { return a + Math.random() * (z - a); }
  function pick() { return BRIGHT[(Math.random() * BRIGHT.length) | 0]; }
  function size() {
    W = gal.clientWidth; H = gal.clientHeight;
    canvas.width = W; canvas.height = H;
  }
  function center() { return { x: stage.offsetLeft + stage.offsetWidth / 2, y: stage.offsetTop + stage.offsetHeight * 0.45 }; }

  function firework(x, y, power, count) {
    var main = pick(), n = lite ? count >> 1 : count;
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.283), v = rnd(0.25, 1) * power;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: rnd(0.55, 1), c: Math.random() < 0.7 ? main : pick(), r: rnd(1.6, 3.4) });
    }
    rings.push({ x: x, y: y, r: 6, v: power * 0.9, life: 0.8, c: main, w: 2 });
  }
  function rain(count) {
    for (var i = 0; i < (lite ? count >> 1 : count); i++)
      confetti.push({ x: rnd(0, W), y: rnd(-H * 0.5, -10), vy: rnd(90, 230), sway: rnd(20, 60), a: rnd(0, 6.3), va: rnd(3, 9), w: rnd(5, 11), h: rnd(8, 16), c: pick() });
  }
  function show() {                      // the big moment
    if (!visible) return;
    size();
    var p = center(), w = Math.min(W * 0.36, 380);
    firework(p.x, p.y, 520, 80);
    rings.push({ x: p.x, y: p.y, r: 40, v: 900, life: 1, c: "#7c3aed", w: 4 });
    rain(W < 620 ? 45 : 90);
    [[-1, -0.5, 300], [1, -0.4, 650], [-0.7, 0.3, 1000], [0.8, 0.2, 1350]].slice(0, lite ? 2 : 4).forEach(function (s) {
      timers.push(setTimeout(function () { firework(p.x + s[0] * w, p.y + s[1] * 150, 310, 45); run(); }, s[2]));
    });
    nextShot = performance.now() + 2600;
    run();
  }

  gal.addEventListener("gal:change", function (e) {
    timers.forEach(clearTimeout); timers = [];
    yours = e.detail.yours;
    if (yours) timers.push(setTimeout(show, 280));
    else confetti = [];
  });

  function frame(now) {
    raf = 0;
    var dt = Math.max(0, Math.min((now - last) / 1000 || 0.016, 0.05)); last = now;   // the first frame's time can precede run()
    f.clearRect(0, 0, W, H);

    rings = rings.filter(function (r) {
      r.r += r.v * dt; r.life -= dt * 1.4;
      if (r.life <= 0) return false;
      f.globalAlpha = r.life * 0.6; f.strokeStyle = r.c; f.lineWidth = r.w;
      f.beginPath(); f.arc(r.x, r.y, r.r, 0, 6.283); f.stroke();
      return true;
    });
    f.lineCap = "round";
    sparks = sparks.filter(function (s) {
      s.life -= dt * s.fade;
      if (s.life <= 0) return false;
      var px = s.x, py = s.y;
      s.vx *= Math.pow(0.22, dt); s.vy = s.vy * Math.pow(0.22, dt) + 150 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      f.globalAlpha = Math.min(1, s.life * 1.6) * (s.life < 0.3 && Math.random() < 0.4 ? 0.2 : 1);   // twinkle out
      f.strokeStyle = s.c; f.lineWidth = s.r;
      f.beginPath(); f.moveTo(px - s.vx * 0.035, py - s.vy * 0.035); f.lineTo(s.x, s.y); f.stroke();
      return true;
    });
    confetti = confetti.filter(function (c) {
      c.y += c.vy * dt; c.a += c.va * dt; c.x += Math.sin(c.a * 0.6) * c.sway * dt;
      if (c.y > H + 20) return false;
      f.save(); f.translate(c.x, c.y); f.rotate(c.a * 0.4); f.globalAlpha = 0.95; f.fillStyle = c.c;
      f.fillRect(-c.w / 2, -c.h / 2 * Math.abs(Math.cos(c.a)), c.w, c.h * Math.abs(Math.cos(c.a)) + 1);
      f.restore();
      return true;
    });
    f.globalAlpha = 1;

    if (yours && now > nextShot) {                   // while the card stays: a rocket now and then
      var p = center();
      firework(p.x + (Math.random() < 0.5 ? -1 : 1) * rnd(W * 0.22, W * 0.4), p.y + rnd(-160, 60), 260, 32);
      nextShot = now + rnd(2000, 3200);
    }
    run();
  }

  // frames are drawn only while there is something to show
  function run() {
    var on = visible && !document.hidden && (yours || sparks.length || rings.length || confetti.length);
    if (on && !raf) { raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  size();
  if (window.ResizeObserver) new ResizeObserver(function () { if (gal.clientWidth !== W || Math.abs(gal.clientHeight - H) > 4) size(); }).observe(gal);
  document.addEventListener("visibilitychange", run);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) {
      var was = visible;
      visible = es[0].isIntersecting; run();
      if (visible && !was && yours) show();
    }, { threshold: 0.25 }).observe(stage);
  } else { visible = true; }
})();
