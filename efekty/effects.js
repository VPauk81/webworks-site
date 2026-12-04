/*
  ЭФФЕКТЫ И «СЕКРЕТЫ», убранные с сайта (сохранены, чтобы вернуть позже).
  Это куски из js/main.js — они работали внутри общей функции сайта и используют её помощники:
  $, $$, t (перевод), esc, showToast, fxBurst, fxExplode, fxEnsure/fxRun/fx (холст конфетти),
  reduceMotion, hasMouse, scramble, spinPortfolio.
  Полная копия сайта до удаления — в папке efekty/original.
*/

  /* ---------- Секреты: учёт найденных ---------- */
  const SECRET_KEYS = { terminal: "sec.termTitle", sparks: "sec.sparksTitle", salute: "sec.saluteTitle", scramble: "sec.scrTitle", portfolio3d: "sec.3dTitle" };
  const SECRET_CMDS = { matrix: "webworks", party: "party", gravity: "gravity", flip: "flip", snow: "snow", disco: "disco", bugs: "bugs", warp: "warp", fireworks: "fireworks", rainbow: "rainbow" };
  const secretName = (id) => (SECRET_KEYS[id] ? t(SECRET_KEYS[id]) : `${t("cmd." + SECRET_CMDS[id])} (${SECRET_CMDS[id]})`);


  const updateSecretsUI = () => {
    const cards = $$("[data-secret]"), ids = [...new Set(cards.map(c => c.dataset.secret))];
    const n = ids.filter(id => foundSecrets.has(id)).length;
    cards.forEach(c => c.classList.toggle("found", foundSecrets.has(c.dataset.secret)));
    const fEl = $("#secretsFound");
    if (fEl) {
      fEl.textContent = n;
      $("#secretsTotal").textContent = ids.length;
      $("#secretsBar").style.width = `${ids.length ? (n / ids.length) * 100 : 0}%`;
      if (ids.length && n === ids.length) {
        const lead = $("#secretsLead");
        lead.textContent = t("sec.all");
        lead.classList.add("all");
      }
    }
    return { n, total: ids.length, ids };
  };
  function markFound(id) {
    if (foundSecrets.has(id)) return;
    foundSecrets.add(id);
    try { localStorage.setItem("ww_secrets", JSON.stringify([...foundSecrets])); } catch {}
    const { n, total, ids } = updateSecretsUI();
    if (!ids.includes(id)) return;
    showToast(n === total
      ? t("toast.all", { n, total })
      : t("toast.found", { name: esc(secretName(id)), n, total }));
  }
  updateSecretsUI();



  /* ---------- Секрет: «матричный» дождь из кода ---------- */
  const matrix = $("#matrix"), mc = $("#matrixCanvas"), mctx = mc.getContext("2d");
  let matrixOn = false;
  const runMatrix = () => {
    if (matrixOn) return;
    matrixOn = true;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    mc.width = W * dpr; mc.height = H * dpr;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.clearRect(0, 0, W, H);
    const fs = W < 600 ? 14 : 18, cols = Math.ceil(W / fs);
    const drops = Array.from({ length: cols }, () => Math.random() * -H / fs);
    const chars = "アカサタナハマヤラワ0123456789{}<>/=;$#WEBWORKS";
    matrix.classList.add("on");
    const t0 = performance.now();
    let last = 0;
    const frame = (t) => {
      if (t - t0 > 9000) {
        matrix.classList.remove("on");
        setTimeout(() => { mctx.clearRect(0, 0, W, H); matrixOn = false; }, 900);
        return;
      }
      requestAnimationFrame(frame);
      if (t - last < 45) return;
      last = t;
      mctx.fillStyle = "rgba(5,6,8,.16)";
      mctx.fillRect(0, 0, W, H);
      mctx.font = `${fs}px "JetBrains Mono", Consolas, monospace`;
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * fs;
        if (y > 0) {
          mctx.fillStyle = Math.random() < .07 ? "#f0ffe0" : "rgba(184,255,92,.85)";
          mctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs, y);
        }
        drops[i] += 1;
        if (y > H && Math.random() > .975) drops[i] = 0;
      }
    };
    requestAnimationFrame(frame);
  };


  /* party — хлопушки из нижних углов + дождь из конфетти */
  const fxParty = () => {
    fxEnsure();
    const W = innerWidth, H = innerHeight, small = W < 700;
    const colors = ["#b8ff5c", "#7c5cff", "#5cffc8", "#ff6bcb", "#ffd166", "#ffffff", "#7dd3fc"];
    const add = (x, y, vx, vy) => fx.parts.push({
      kind: "confetti", x, y, vx, vy, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
      w: 6 + Math.random() * 4, h: 10 + Math.random() * 6, seed: Math.random() * 10,
      color: colors[(Math.random() * colors.length) | 0]
    });
    const pop = small ? 45 : 80;
    for (let i = 0; i < pop; i++) {
      add(0, H, 3 + Math.random() * 9, -(10 + Math.random() * 9));
      add(W, H, -(3 + Math.random() * 9), -(10 + Math.random() * 9));
    }
    const rain = small ? 60 : 120;
    for (let i = 0; i < rain; i++) add(Math.random() * W, -Math.random() * H * .7, (Math.random() - .5) * 3, 1 + Math.random() * 2);
    fxRun();
  };



  /* snow — снегопад на 12 секунд */
  const fxSnow = () => {
    fxEnsure();
    const end = performance.now() + 12000;
    const existing = fx.parts.filter(p => p.kind === "snow");
    if (existing.length) { existing.forEach(p => { p.end = end; }); return; } // уже идёт — продлеваем
    const n = innerWidth < 700 ? 90 : 170;
    for (let i = 0; i < n; i++) fx.parts.push({
      kind: "snow", x: Math.random() * innerWidth, y: -Math.random() * innerHeight,
      r: 1.2 + Math.random() * 2.8, vy: .6 + Math.random() * 1.6, sway: .3 + Math.random() * .8,
      seed: Math.random() * 10, end
    });
    fxRun();
  };

  /* gravity — всё, что видно на экране, падает вниз и пружинит обратно */
  const fxGravity = () => {
    if (document.body.classList.contains("fx-gravity")) return;
    document.body.classList.add("fx-gravity");
    const sel = ".logo, .nav a, .burger, .eyebrow, .hero__title .line, .hero__lead, .btn, .hero__rating, .section__title, " +
      ".device-switch, .browser, .portfolio__hint, .reviews__score, .review, .reviews__empty, .secret, .secrets__score, " +
      ".secrets__lead, .cta__title, .editor, .footer p, .footer__top";
    let els = $$(sel).filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
    });
    els = els.filter(el => !els.some(o => o !== el && o.contains(el))); // не двигаем вложенные дважды
    const saved = els.map(el => [el, el.style.transform, el.style.transition]);
    els.forEach(el => {
      const r = el.getBoundingClientRect();
      const dy = Math.max(0, innerHeight - r.bottom - 2 + Math.random() * 6);
      const rot = (Math.random() - .5) * 46;
      el.style.transition = `transform ${.7 + Math.random() * .5}s cubic-bezier(.55,.05,.9,.4) ${Math.random() * .35}s`;
      el.style.transform = `translateY(${dy}px) rotate(${rot}deg)`;
    });
    setTimeout(() => saved.forEach(([el]) => {
      el.style.transition = `transform 1.1s cubic-bezier(.22,1.5,.36,1) ${Math.random() * .3}s`;
      el.style.transform = "";
    }), 3000);
    setTimeout(() => {
      saved.forEach(([el, tr, tn]) => { el.style.transition = tn; el.style.transform = tr; });
      document.body.classList.remove("fx-gravity");
    }, 4800);
  };

  /* flip — страница делает 3D-переворот */
  const fxFlip = () => {
    const m = $("main");
    if (m.classList.contains("fx-flip")) return;
    m.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`; // вращаем вокруг центра экрана
    m.classList.add("fx-flip");
    m.addEventListener("animationend", () => { m.classList.remove("fx-flip"); m.style.transformOrigin = ""; }, { once: true });
  };

  /* disco — переливы цветов, лучи и салюты */
  let discoLayer = null;
  const fxDisco = () => {
    if (!discoLayer) {
      discoLayer = document.createElement("div");
      discoLayer.className = "disco-layer";
      discoLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(discoLayer);
    }
    if (discoLayer.classList.contains("on")) return;
    discoLayer.classList.add("on");
    for (let i = 0; i < 8; i++) setTimeout(() => fxBurst && fxBurst(Math.random() * innerWidth, Math.random() * innerHeight * .8), i * 650);
    setTimeout(() => discoLayer.classList.remove("on"), 6000);
  };

  /* временный холст поверх страницы для эффектов warp и fireworks */
  const fxLayer = (dur, draw, done) => {
    const cv = document.createElement("canvas");
    cv.className = "fx-layer"; cv.setAttribute("aria-hidden", "true");
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t0 = performance.now();
    const loop = (now) => {
      const p = (now - t0) / dur;
      if (p >= 1) { cv.remove(); if (done) done(); return; }
      draw(c, W, H, p, now - t0);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  /* warp — гиперпрыжок: звёзды несутся из центра экрана */
  let warpOn = false;
  const fxWarp = () => {
    if (warpOn) return; warpOn = true;
    const N = innerWidth < 700 ? 220 : 420, cols = ["#ffffff", "#b8ff5c", "#7c9cff", "#ff6bcb", "#5cffc8"];
    const st = Array.from({ length: N }, () => ({ a: Math.random() * Math.PI * 2, d: Math.random() * .3, s: .4 + Math.random(), c: cols[(Math.random() * cols.length) | 0] }));
    fxLayer(3000, (c, W, H, p) => {
      const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
      const env = p < .15 ? p / .15 : p > .8 ? (1 - p) / .2 : 1;            // плавное появление и исчезание
      const speed = .004 + Math.pow(Math.sin(Math.min(1, p / .85) * Math.PI / 2), 3) * .05;
      c.clearRect(0, 0, W, H);
      c.fillStyle = `rgba(4,4,12,${.82 * env})`; c.fillRect(0, 0, W, H);
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * .5);
      g.addColorStop(0, `rgba(184,255,92,${.25 * env})`); g.addColorStop(1, "rgba(124,92,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.lineCap = "round";
      for (const s0 of st) {
        s0.d += speed * s0.s * (1 + s0.d * 3);
        if (s0.d > 1.1) { s0.d = Math.random() * .05; s0.a = Math.random() * Math.PI * 2; }
        const r1 = s0.d * R, r0 = Math.max(0, r1 - (20 + speed * 2600) * s0.d);
        c.strokeStyle = s0.c; c.globalAlpha = Math.min(1, s0.d * 2.2) * env;
        c.lineWidth = .6 + s0.d * 2.4;
        c.beginPath(); c.moveTo(cx + Math.cos(s0.a) * r0, cy + Math.sin(s0.a) * r0); c.lineTo(cx + Math.cos(s0.a) * r1, cy + Math.sin(s0.a) * r1); c.stroke();
      }
      c.globalAlpha = 1;
      if (p > .82 && p < .9) { c.fillStyle = `rgba(255,255,255,${(1 - Math.abs(p - .86) / .04) * .55})`; c.fillRect(0, 0, W, H); } // вспышка «прибытия»
    }, () => { warpOn = false; });
  };

  /* fireworks — ракеты взлетают и раскрываются цветными шарами */
  let fwOn = false;
  const fxFireworks = () => {
    if (fwOn) return; fwOn = true;
    const cols = ["#b8ff5c", "#ff6bcb", "#7c9cff", "#5cffc8", "#ffd166", "#ffffff", "#ff8a5c"];
    const rockets = [], sparks = [];
    let last = -1e9;
    fxLayer(6200, (c, W, H, p, ms) => {
      if (ms < 4600 && ms - last > (W < 700 ? 420 : 300)) {
        last = ms;
        rockets.push({ x: W * (.15 + Math.random() * .7), y: H + 10, vy: -(H * .011 + Math.random() * H * .004), tY: H * (.15 + Math.random() * .35), c: cols[(Math.random() * cols.length) | 0] });
      }
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(0, 0, W, H);           // шлейфы плавно тают
      c.globalCompositeOperation = "lighter";
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy; r.vy *= .985;
        c.fillStyle = "#fff"; c.beginPath(); c.arc(r.x, r.y, 2.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = r.c; c.globalAlpha = .5; c.beginPath(); c.arc(r.x, r.y + 6, 1.6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
        if (r.y <= r.tY || r.vy > -1.5) {
          rockets.splice(i, 1);
          const n = W < 700 ? 46 : 70, c2 = cols[(Math.random() * cols.length) | 0];
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + Math.random() * .2, sp = 2 + Math.random() * 3.6;
            sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: k % 3 ? r.c : c2 });
          }
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s0 = sparks[i];
        s0.vx *= .975; s0.vy = s0.vy * .975 + .05; s0.x += s0.vx; s0.y += s0.vy; s0.life -= .012;
        if (s0.life <= 0) { sparks.splice(i, 1); continue; }
        c.globalAlpha = s0.life; c.fillStyle = s0.c;
        c.beginPath(); c.arc(s0.x, s0.y, 1.3 + s0.life * 1.4, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    }, () => { fwOn = false; });
  };

  /* rainbow — по странице прокатывается радужная волна */
  const fxRainbow = () => {
    const root = document.documentElement;
    if (root.classList.contains("fx-rainbow")) return;
    const band = document.createElement("div");
    band.className = "rainbow-band"; band.setAttribute("aria-hidden", "true");
    document.body.appendChild(band);
    root.classList.add("fx-rainbow");
    setTimeout(() => { root.classList.remove("fx-rainbow"); band.remove(); }, 3600);
  };

  /* --- список команд --- */
  const COMMANDS = {
    webworks: { id: "matrix", run: () => runMatrix() },
    party: { id: "party", run: fxParty },
    gravity: { id: "gravity", run: fxGravity },
    flip: { id: "flip", run: fxFlip },
    snow: { id: "snow", run: fxSnow },
    disco: { id: "disco", run: fxDisco },
    bugs: { id: "bugs", run: () => startBugs() },
    warp: { id: "warp", run: fxWarp },
    fireworks: { id: "fireworks", run: fxFireworks },
    rainbow: { id: "rainbow", run: fxRainbow }
  };
  const WORDS = Object.keys(COMMANDS);
  const runCommand = (word) => {
    const c = COMMANDS[word];
    if (!c) return false;
    markFound(c.id);
    if (reduceMotion && word !== "webworks" && word !== "bugs") { showToast(t("toast.noMotion")); return true; }
    c.run();
    return true;
  };

  // кириллица → латиница по тем же клавишам (русская, белорусская, украинская раскладки)
  const RU = "йцукенгшщзхъфывапролджэячсмитьбю", EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  const LAYOUT = {}; [...RU].forEach((c, i) => { LAYOUT[c] = EN[i]; });
  Object.assign(LAYOUT, { "ё": "`", "і": "s", "ў": "o", "ї": "]", "є": "'", "ґ": "`" });
  const toLatin = (str) => [...str.toLowerCase()].map(c => LAYOUT[c] || c).join("");

  /* --- набор вслепую в любом месте страницы + строка, которая показывает, что набрано --- */
  let typedKeys = "", typerTimer;
  const typer = document.createElement("div");
  typer.className = "typer";
  typer.setAttribute("aria-hidden", "true");
  document.body.appendChild(typer);

  const showTyper = (html, done = false) => {
    typer.innerHTML = `<span class="typer__p">$</span>${html}<span class="caret"></span>`;
    typer.classList.toggle("done", done);
    typer.classList.add("show");
    clearTimeout(typerTimer);
    typerTimer = setTimeout(() => { typer.classList.remove("show"); typedKeys = ""; }, done ? 3000 : 6000);
  };

  addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // не мешаем сочетаниям клавиш (Ctrl+C и т.п.)
    if (!e.code || !/^Key[A-Z]$/.test(e.code)) return; // физическая клавиша — раскладка не важна
    typedKeys = (typedKeys + e.code.slice(3).toLowerCase()).slice(-10);

    // ищем команду, начало которой совпадает с последними набранными буквами
    let best = { word: "", match: 0 };
    for (const w of WORDS) {
      for (let k = Math.min(typedKeys.length, w.length); k > 0; k--) {
        if (w.startsWith(typedKeys.slice(-k))) { if (k > best.match) best = { word: w, match: k }; break; }
      }
    }

    if (best.match && best.match === best.word.length) {
      showTyper(`<span class="typer__ok">${best.word}</span><span class="typer__check">✓</span>`, true);
      typedKeys = "";
      runCommand(best.word);
    } else if (best.match) {
      showTyper(`<span class="typer__ok">${best.word.slice(0, best.match)}</span><span class="typer__rest">${best.word.slice(best.match)}</span>`);
    } else {
      showTyper(`<span class="typer__bad">${esc(typedKeys.slice(-3))}</span><span class="typer__hint">${t("typer.hint")}</span>`);
      typedKeys = "";
    }
  });
  // на телефоне: 5 быстрых касаний логотипа в подвале
  let taps = [];
  $("#footerLogo")?.addEventListener("click", e => {
    const now = Date.now();
    taps = taps.filter(t => now - t < 2000);
    taps.push(now);
    if (taps.length > 1) e.preventDefault();
    if (taps.length >= 5) { taps = []; runMatrix(); }
  });

  /* ---------- Поле-терминал и кнопки команд ---------- */
  const secretInput = $("#secretInput");
  if (secretInput) {
    const box = secretInput.closest(".secret__input");
    const success = () => {
      box.classList.add("ok");
      secretInput.blur();
      setTimeout(() => { secretInput.value = ""; box.classList.remove("ok"); }, 1500);
    };
    secretInput.addEventListener("input", () => {
      const v = toLatin(secretInput.value.trim());
      if (WORDS.includes(v)) { runCommand(v); success(); }
    });
    secretInput.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (!WORDS.includes(toLatin(secretInput.value.trim()))) {
        box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); // неверная команда — «вздрагивает»
      }
    });
  }
  $$(".cmd").forEach(b => b.addEventListener("click", () => {
    const word = b.dataset.cmd;
    if (secretInput) secretInput.value = word;
    runCommand(word);
    if (secretInput) setTimeout(() => { secretInput.value = ""; }, 1200);
  }));

  /* ---------- Кнопки «Попробовать» в разделе секретов ---------- */
  $("#secretsGrid")?.addEventListener("click", e => {
    const b = e.target.closest("[data-try]");
    if (!b) return;
    const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    switch (b.dataset.try) {
      case "terminal":
        try { sessionStorage.removeItem("ww_booted"); } catch {}
        scrollTo(0, 0);
        location.reload();
        break;
      case "salute":
        if (fxBurst) {
          fxBurst(cx, cy);
          setTimeout(() => fxBurst(cx - 70, cy - 40), 160);
          setTimeout(() => fxBurst(cx + 70, cy - 30), 320);
        }
        break;
      case "scramble":
        $$(".nav a").forEach((a, i) => setTimeout(() => {
          if (!a.style.minWidth && a.offsetWidth) a.style.minWidth = `${a.offsetWidth}px`;
          scramble(a, 650);
        }, i * 120));
        scramble(b.closest(".secret").querySelector("h3"), 800);
        break;
      case "warp": case "fireworks": case "rainbow":
        runCommand(b.dataset.try);
        break;
      case "portfolio3d":
        spinPortfolio();
        break;
      case "matrix":
        runMatrix();
        break;
    }
  });



  let backBtn = null, backTimer;
  const showBackToSecrets = () => {
    if (!backBtn) {
      backBtn = document.createElement("button");
      backBtn.className = "back-to-secrets";
      backBtn.type = "button";
      backBtn.textContent = t("back.secrets");
      document.body.appendChild(backBtn);
      backBtn.addEventListener("click", () => {
        $("#secrets").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        backBtn.classList.remove("show");
      });
      // если посетитель сам вернулся к секретам — кнопка прячется
      new IntersectionObserver(([en]) => { if (en.isIntersecting) backBtn.classList.remove("show"); }, { threshold: .25 }).observe($("#secrets"));
    }
    clearTimeout(backTimer);
    setTimeout(() => backBtn.classList.add("show"), 1200);
    backTimer = setTimeout(() => backBtn.classList.remove("show"), 15000);
  };



  function startBugs() {
    if ($(".bugs-game")) return;
    const ov = document.createElement("div");
    ov.className = "bugs-game";
    ov.innerHTML = `<div class="bugs-hud"><span>🐞 <b data-score>0</b></span><span>⏱ <b data-time>20</b></span></div>
      <div class="bugs-hint">${esc(t("game.start"))}</div>`;
    document.body.appendChild(ov);
    const scoreEl = ov.querySelector("[data-score]"), timeEl = ov.querySelector("[data-time]");
    // прицел-мишень вместо курсора
    const scope = document.createElement("div");
    scope.className = "bugs-scope";
    scope.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">
      <g class="sc-rot"><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="30 10.85" stroke-linecap="round"/></g>
      <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".85"/>
      <path d="M32 3v13M32 48v13M3 32h13M48 32h13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="2.6" fill="#ff3b5c"/></svg>`;
    ov.appendChild(scope);
    let scopeHide = 0;
    const moveScope = (e) => {
      scope.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      scope.classList.add("on");
      scope.classList.toggle("lock", !!e.target.closest(".bug"));
      clearTimeout(scopeHide);
      if (e.pointerType !== "mouse") scopeHide = setTimeout(() => scope.classList.remove("on"), 450);
    };
    ov.addEventListener("pointermove", moveScope);
    ov.addEventListener("pointerdown", e => {
      moveScope(e);
      scope.classList.remove("fire"); void scope.offsetWidth; scope.classList.add("fire");
    }, true);
    const COLORS = ["#b8ff5c", "#ff6bcb", "#7c9cff", "#5cffc8", "#ffd166"];
    const BUG = `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M13 15 6 11M12 21H5M13 27l-6 4M27 15l7-4M28 21h7M27 27l6 4M17 9l-3-5M23 9l3-5"/></g><ellipse cx="20" cy="23" rx="9" ry="12" fill="currentColor"/><circle cx="20" cy="11" r="5" fill="currentColor"/><path d="M20 13v21" stroke="#0b0b10" stroke-width="1.6"/><circle cx="17.5" cy="10" r="1.4" fill="#fff"/><circle cx="22.5" cy="10" r="1.4" fill="#fff"/></svg>`;
    let bugs = [], score = 0, running = true, raf = 0, lastSpawn = 0;
    const t0 = performance.now(), DURATION = 20;

    const spawn = () => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "bug"; el.setAttribute("aria-label", "bug");
      el.style.color = COLORS[(Math.random() * COLORS.length) | 0];
      el.innerHTML = BUG;
      ov.appendChild(el);
      bugs.push({ el, x: 40 + Math.random() * (innerWidth - 80), y: 110 + Math.random() * (innerHeight - 150), a: Math.random() * Math.PI * 2, v: 1.6 + Math.random() * 1.6, turn: (Math.random() - .5) * .05 });
    };
    for (let i = 0; i < 5; i++) spawn();

    ov.addEventListener("pointerdown", e => {
      const el = e.target.closest(".bug");
      if (!el || !running) return;
      e.preventDefault();
      const b = bugs.find(x => x.el === el);
      if (!b) return;
      bugs = bugs.filter(x => x !== b);
      score++; scoreEl.textContent = score;
      if (fxExplode) fxExplode(e.clientX, e.clientY, null);
      el.classList.add("squash");
      setTimeout(() => el.remove(), 320);
      setTimeout(() => { if (running) spawn(); }, 250);
    });

    const finish = () => {
      running = false; cancelAnimationFrame(raf);
      ov.classList.add("done");
      bugs.forEach(b => b.el.remove()); bugs = [];
      let best = 0;
      try { best = Number(localStorage.getItem("ww_bugs_best")) || 0; } catch (err) {}
      const isBest = score > best && score > 0;
      if (isBest) { best = score; try { localStorage.setItem("ww_bugs_best", String(score)); } catch (err) {} }
      const rank = score >= 25 ? t("game.r3") : score >= 12 ? t("game.r2") : t("game.r1");
      const card = document.createElement("div");
      card.className = "bugs-result";
      card.innerHTML = `<h3>${esc(t("game.over"))}</h3>
        <p class="score">${esc(t("game.score", { n: score }))}</p>
        <p class="rank">${esc(rank)}</p>
        <p class="best">${esc(isBest ? t("game.newBest") : t("game.best", { n: best }))}</p>
        <div class="bugs-actions">
          <button type="button" class="btn btn--primary btn--sm" data-again><span>${esc(t("game.again"))}</span></button>
          <button type="button" class="btn btn--ghost btn--sm" data-close-game><span>${esc(t("aria.close"))}</span></button>
        </div>`;
      ov.appendChild(card);
      if (isBest) { try { fxPop(innerWidth / 2, innerHeight / 2); } catch (err) {} }
      card.querySelector("[data-again]").addEventListener("click", () => { cleanup(); startBugs(); });
      card.querySelector("[data-close-game]").addEventListener("click", cleanup);
    };
    const tick = (now) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      const el = (now - t0) / 1000, remain = Math.max(0, DURATION - el);
      timeEl.textContent = Math.ceil(remain);
      if (remain <= 0) { finish(); return; }
      if (now - lastSpawn > 1300 && bugs.length < 12) { spawn(); lastSpawn = now; }
      const k = 1 + el * .06, W = innerWidth, H = innerHeight;
      bugs.forEach(b => {
        b.a += b.turn + (Math.random() - .5) * .12;
        b.x += Math.cos(b.a) * b.v * k; b.y += Math.sin(b.a) * b.v * k;
        if (b.x < 24 || b.x > W - 24) { b.a = Math.PI - b.a; b.x = Math.min(W - 24, Math.max(24, b.x)); }
        if (b.y < 90 || b.y > H - 24) { b.a = -b.a; b.y = Math.min(H - 24, Math.max(90, b.y)); }
        b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.a * 180 / Math.PI + 90}deg)`;
      });
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { const h = ov.querySelector(".bugs-hint"); if (h) h.style.opacity = "0"; }, 2600);
    // страховка: игра завершится, даже если анимацию притормозили
    const endTimer = setTimeout(() => { if (running) finish(); }, DURATION * 1000 + 800);
    const onKey = (e) => { if (e.key === "Escape") cleanup(); };
    function cleanup() { running = false; cancelAnimationFrame(raf); clearTimeout(endTimer); removeEventListener("keydown", onKey); ov.remove(); }
    addEventListener("keydown", onKey);
  }
