(() => {
  /* ---------- При загрузке и перезагрузке — всегда с самого верха ---------- */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // браузер не возвращает прежнюю позицию
  if (location.hash) history.replaceState(null, "", location.pathname + location.search); // убираем #раздел из адреса
  const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  toTop();
  addEventListener("load", toTop);
  addEventListener("pageshow", e => { if (e.persisted) toTop(); }); // возврат кнопкой «Назад»

  /* ---------- Номер визита (случайный, живёт пока открыта вкладка): общий с портфолио WEBWORKS,
     чтобы в его таблице посетитель был одной строкой — и примеры из галереи, и окно портфолио ---------- */
  const WW_VISIT = (() => {
    try {
      let v = JSON.parse(sessionStorage.getItem("ww_visit") || "null");
      if (!v || !v.id) v = { id: "V-" + Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join(""), sent: {} };
      // один посетитель (устройство) — одна строка в таблице: номер хранится в браузере и общий для всех вкладок и заходов
      if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) try { let d = localStorage.getItem("ww_device"); if (!d) { d = v.id; localStorage.setItem("ww_device", d); } v.id = d; } catch (e) {}
      sessionStorage.setItem("ww_visit", JSON.stringify(v));
      return v.id;
    } catch (e) { return ""; }
  })();

  /* ---------- Перевод: тексты берутся из js/i18n.js ---------- */
  const t = (key, vars) => I18N.t(key, vars);
  I18N.apply();

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const finePointer = matchMedia("(hover: hover) and (min-width: 901px)").matches;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$("[data-desktop-only]").forEach(el => el.remove()); // консоль на телефоне недоступна
  }
  let fxBurst = null, fxExplode = null; // «салют» и «взрыв» — назначаются ниже, если анимации включены
  // уведомления показываются по очереди, не перебивая друг друга
  const toastQueue = [];
  let toastBusy = false;
  const nextToast = () => {
    const html = toastQueue.shift();
    if (!html) { toastBusy = false; return; }
    toastBusy = true;
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.innerHTML = html;
    t.classList.add("show");
    setTimeout(() => { t.classList.remove("show"); setTimeout(nextToast, 450); }, 2800);
  };
  const showToast = (html) => {
    if (toastQueue.includes(html)) return;
    toastQueue.push(html);
    if (!toastBusy) nextToast();
  };
  /* ---------- Режим «Лайт»: на слабом устройстве сайт сам отключает самые тяжёлые украшения ---------- */
  const LITE = { on: false };
  const setLite = (on) => { LITE.on = on; document.documentElement.classList.toggle("lite", on); };
  (() => {
    let forced = null;
    try { forced = localStorage.getItem("ww_lite"); } catch (e) {}                // "1" — всегда, "0" — никогда (для проверки)
    if (forced === "1") { setLite(true); return; }
    if (forced === "0") return;
    const weakHw = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    window.__liteCheck = () => {                                                     // вызывается, когда заставка закончилась
      const dts = []; let last = 0, n = 0;
      const tick = (t) => {
        if (last && !document.hidden) dts.push(t - last);
        last = t;
        if (++n < 45) requestAnimationFrame(tick);
        else {
          dts.sort((a, b) => a - b);
          const med = dts.length ? dts[Math.floor(dts.length / 2)] : 16;
          if (med > (weakHw ? 22 : 30)) setLite(true);                               // меньше ~35 кадров/с (на слабом железе — меньше 45) — включаем лайт
        }
      };
      setTimeout(() => requestAnimationFrame(tick), 300);
    };
  })();

  /* ---------- Preloader ---------- */
  let introDone = !$("#preloader");     // пока идёт заставка, фон сайта не рисуется — процессору легче
  const endIntro = () => { introDone = true; document.body.classList.add("intro-done"); if (window.__liteCheck) setTimeout(window.__liteCheck, 700); };
  document.body.classList.add("loading");
  const finishLoading = () => {
    if (document.body.classList.contains("loaded")) return;
    const pre = $("#preloader");
    pre.classList.add("done"); // логотип и терминал тают
    document.getElementById("preWelcome")?.classList.add("boom");   // свечение букв больше не нужно — меньше работы для браузера
    document.body.classList.remove("loading");
    document.body.classList.add("loaded");

    // «портал»: дыра в заставке растёт из центра — управляем из JS, работает в любом браузере
    const hide = () => { pre.style.display = "none"; endIntro(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setTimeout(hide, 300); document.getElementById("preWelcome")?.remove(); return; }
    const maxR = Math.hypot(innerWidth, innerHeight) / 2 + 80;
    const start = performance.now() + 350, dur = 1150;
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    // круглое «окно» в заставке: clip-path с дырой работает быстрее, чем перерисовка маски каждый кадр
    const useClip = !!(window.CSS && CSS.supports && CSS.supports("clip-path", 'path(evenodd, "M0 0H1V1Z")'));
    const PW = pre.clientWidth || innerWidth, PH = pre.clientHeight || innerHeight, cx = PW / 2, cy = PH / 2;
    if (useClip) pre.classList.add("clipmode");
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / dur)), r = ease(t) * maxR;
      pre.style.setProperty("--hole", `${r.toFixed(1)}px`);
      if (useClip && r >= 1) {
        pre.style.clipPath = `path(evenodd,"M0 0H${PW}V${PH}H0ZM${(cx - r).toFixed(1)} ${cy}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z")`;
      }
      if (t < 1) requestAnimationFrame(step); else hide();
    };
    requestAnimationFrame(step);
    setTimeout(hide, 2600); // страховка: заставка точно уберётся
    setTimeout(() => document.getElementById("preWelcome")?.remove(), 4500);
    // взрыв — когда круг «портала» вырос настолько, что надпись целиком в него вписана
    let boomAt = 520;
    const wel = document.getElementById("preWelcome");
    if (wel) {
      const inn = wel.querySelector(".pre-welcome__inner"), zoom = 900 / (900 - 120);   // размер надписи в конце приближения
      const e = Math.min(.48, Math.hypot(inn.offsetWidth, inn.offsetHeight) * zoom * 1.12 / (2 * maxR));   // нужная доля раскрытия круга
      boomAt = Math.min(1150, Math.max(450, Math.round(350 + Math.cbrt(e / 4) * dur)));
    }
    const glyphs = [...t("term.welcome").replace(/[\s!¡]/g, "")].join("");
    setTimeout(() => { try { fxPop(innerWidth / 2, innerHeight / 2, innerWidth < 700 ? 40 : 70, glyphs); } catch (e) {} explodeWelcome(); }, boomAt); // хлопушка из букв — и большие буквы разлетаются
  };

  /* ---------- «Готово. Добро пожаловать!» — летит в камеру, а при хлопушке буквы разлетаются взрывом ---------- */
  const WELCOME_COLORS = ["#b8ff5c", "#7dffa0", "#5cffc8", "#5cd9ff", "#7c9cff", "#a78bfa", "#d05cff", "#ff6bcb", "#ffd166"];
  const mixColor = (p) => {                          // плавный переход по палитре, p от 0 до 1
    const n = WELCOME_COLORS.length - 1, x = Math.min(.9999, Math.max(0, p)) * n, i = Math.floor(x), f = x - i;
    const a = WELCOME_COLORS[i], b = WELCOME_COLORS[i + 1];
    const ch = (c, k) => parseInt(c.slice(1 + k * 2, 3 + k * 2), 16);
    return `rgb(${[0, 1, 2].map(k => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * f)).join(",")})`;
  };
  const showWelcome = () => {
    if (document.getElementById("preWelcome")) return;
    const pre = $("#preloader");
    if (!pre || pre.style.display === "none") return;
    const wel = document.createElement("div");
    wel.id = "preWelcome"; wel.className = "pre-welcome"; wel.setAttribute("aria-hidden", "true");
    const title = t("term.welcome"), words = title.split(/\s+/), total = [...title.replace(/\s+/g, "")].length;
    let idx = 0;
    const wordsHTML = words.map(w => `<span class="pw-word">${[...w].map(ch => {
      const c = mixColor(idx++ / Math.max(1, total - 1));
      return `<span class="pw-l" style="color:${c}">${esc(ch)}</span>`;
    }).join("")}</span>`).join("");
    wel.innerHTML = `<i class="pw-flash"></i><i class="pw-ring"></i>
      <div class="pre-welcome__inner">
        <div class="pw-title">${wordsHTML}</div>
      </div>`;
    document.body.appendChild(wel);
    pre.classList.add("welcome");                     // терминал и логотип WebWorks отходят на задний план (приглушены, без размытия)
    pre.querySelectorAll("svg").forEach(v => { try { v.pauseAnimations(); } catch (e) {} });   // их анимации замирают — браузеру легче
    const inner = wel.querySelector(".pre-welcome__inner");
    // вылетает из глубины прямо на нас и продолжает приближаться
    inner.animate([
      { transform: "translateZ(-1500px)", opacity: 0, offset: 0 },
      { transform: "translateZ(-200px)", opacity: 1, offset: .42, easing: "linear" },
      { transform: "translateZ(120px)", opacity: 1, offset: 1 }
    ], { duration: 2200, easing: "cubic-bezier(.12,.8,.25,1)", fill: "forwards" });
  };
  const explodeWelcome = () => {
    const wel = document.getElementById("preWelcome");
    if (!wel || wel.dataset.boom) return;
    wel.dataset.boom = "1";
    wel.classList.add("boom");                        // свечение букв отключаем — при увеличении оно тяжёлое
    const inner = wel.querySelector(".pre-welcome__inner");
    const sc = (inner.getBoundingClientRect().width / (inner.offsetWidth || 1)) || 1;   // насколько надпись сейчас приближена
    const cx = innerWidth / 2, cy = innerHeight / 2, diag = Math.hypot(innerWidth, innerHeight);
    wel.querySelectorAll(".pw-l").forEach(l => {
      const r = l.getBoundingClientRect();
      const lx = r.left + r.width / 2 - cx, ly = r.top + r.height / 2 - cy;
      const ang = (Math.hypot(lx, ly) < 6 ? Math.random() * Math.PI * 2 : Math.atan2(ly, lx)) + (Math.random() - .5) * .8;
      const dist = diag * (.22 + Math.random() * .48) / sc;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, rot = (Math.random() - .5) * 900, k = 1.8 + Math.random() * 3.2;
      // сначала буква на миг «вздувается», потом резко разлетается и тает
      l.animate([
        { transform: "translate(0,0) rotate(0deg) scale(1)", opacity: 1, offset: 0, easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: `translate(${dx * .015}px,${dy * .015}px) rotate(${rot * .02}deg) scale(1.3)`, opacity: 1, offset: .09, easing: "cubic-bezier(.3,.05,.15,1)" },
        { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(${k})`, opacity: 0, offset: 1 }
      ], { duration: 1150 + Math.random() * 650, easing: "linear", fill: "forwards" });
    });
    // вспышка и ударная волна
    wel.querySelector(".pw-flash").animate([{ transform: "scale(.15)", opacity: .95 }, { transform: "scale(2.4)", opacity: 0 }], { duration: 750, easing: "ease-out", fill: "forwards" });
    wel.querySelector(".pw-ring").animate([{ transform: "scale(.08)", opacity: 1 }, { transform: "scale(7)", opacity: 0 }], { duration: 1000, easing: "cubic-bezier(.1,.7,.3,1)", fill: "forwards" });
    setTimeout(() => wel.remove(), 1800);
  };
  // не ждём загрузки встроенного портфолио — убираем заставку по готовности DOM
  function bootTerminal() {
    const body = $("#termBody");
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { sessionStorage.setItem("ww_booted", "1"); } catch {}
    setTimeout(finishLoading, 8000); // страховка
    if (quick || !body) { setTimeout(finishLoading, 400); return; } // повторный заход — коротко
    $("#preloader").addEventListener("click", finishLoading); // клик — пропустить
    const lines = [];
    const render = (cur = "") => { body.innerHTML = lines.concat(cur).join("\n") + '<span class="caret"></span>'; };
    const cmd = "npm run webworks";
    const BAR_COLORS = ["#b8ff5c", "#9dff7a", "#7dffa0", "#5cffc8", "#5cd9ff", "#7c9cff", "#7c5cff", "#a35cff", "#d05cff", "#ff6bcb"];
    const rainbowBar = (filled) => BAR_COLORS.map((c, i) =>
      i < filled ? `<span style="color:${c};text-shadow:0 0 8px ${c}">█</span>` : `<span style="color:#2a2a38">░</span>`).join("");

    /* цветной «дождь из кода» на фоне заставки */
    (function preRain() {
      const cv = $("#preRain"), pre = $("#preloader");
      if (!cv) return;
      const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
      const W = innerWidth, H = innerHeight, fs = W < 600 ? 13 : 15;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.ceil(W / (fs * 1.4)), chars = "01{}<>/=;$#*+";
      const colors = ["184,255,92", "92,255,200", "124,156,255", "167,139,250", "255,107,203"];
      const drops = Array.from({ length: cols }, () => ({ y: Math.random() * H, v: 2 + Math.random() * 4, c: colors[(Math.random() * colors.length) | 0] }));
      ctx.font = `${fs}px "JetBrains Mono", Consolas, monospace`;
      let last = 0;
      const frame = (t) => {
        if (pre.style.display === "none") return; // заставка ушла — останавливаемся
        requestAnimationFrame(frame);
        if (pre.classList.contains("done")) return;   // «портал» открывается — дождь замирает на последнем кадре, процессор свободен
        const calm = pre.classList.contains("welcome");   // пока летит надпись — реже и короче
        if (t - last < (calm ? 66 : 33)) return; // ~30 кадров/с, а во время надписи — 15
        last = t;
        ctx.clearRect(0, 0, W, H);
        drops.forEach((d, i) => {
          d.y += d.v * 3;
          if (d.y - fs * 12 > H) { d.y = -Math.random() * 200; d.c = colors[(Math.random() * colors.length) | 0]; }
          for (let k = 0, kk = calm ? 5 : 10; k < kk; k++) {
            const a = (1 - k / kk) * (k === 0 ? .55 : .22);
            ctx.fillStyle = `rgba(${d.c},${a})`;
            ctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs * 1.4, d.y - k * fs * 1.15);
          }
        });
      };
      requestAnimationFrame(frame);
    })();
    let i = 0;
    const typeCmd = () => {
      if (i <= cmd.length) { render(`<span class="t-p">$</span> ${cmd.slice(0, i++)}`); return setTimeout(typeCmd, 34); }
      lines.push(`<span class="t-p">$</span> ${cmd}`, `<span class="t-m">${t("term.build")}</span>`);
      let p = 0;
      const bar = () => {
        p = Math.min(100, p + 8 + Math.random() * 12);
        const filled = Math.round(p / 10);
        render(`${rainbowBar(filled)} ${String(Math.round(p)).padStart(3, " ")}%`);
        if (p < 100) return setTimeout(bar, 50);
        lines.push(`${rainbowBar(10)} 100%`);
        // разноцветные строки — по одной
        const extra = [
          `<span class="t-teal">${t("term.css")}</span>`,
          `<span class="t-vio">${t("term.anim")}</span>`,
          `<span class="t-pink">${t("term.pf")}</span>`,
          `<span class="t-ok">${t("term.done")}</span> ${t("term.welcome")}`
        ];
        let k = 0;
        const more = () => {
          if (k < extra.length) { lines.push(extra[k++]); render(""); return setTimeout(more, 140); }
          lines.push(""); render("");
          showWelcome();                                  // «Добро пожаловать!» летит в камеру…
          setTimeout(finishLoading, 1500);                // …и взрывается, когда открывается «портал»
        };
        setTimeout(more, 120);
      };
      setTimeout(bar, 140);
    };
    render("");
    setTimeout(typeCmd, 250);
  }

  /* ---------- Экран выбора языка — перед заставкой, при каждой загрузке ---------- */
  (function showLangPick() {
    const pre = $("#preloader"), grid = $("#langPickGrid"), title = $("#langPickTitle"), tag = $("#preTagline");
    if (!pre || !grid) { bootTerminal(); return; }
    // возврат из примера / портфолио (кнопка «← Назад на WebWorks»): тот же язык, без выбора языка и заставки — сразу к «Мои работы»
    const qs = new URLSearchParams(location.search);
    if (qs.get("back") === "1") {
      const l = qs.get("lang");
      if (I18N.LANGS.some(x => x.code === l)) { I18N.set(l); try { localStorage.setItem("ww_lang", l); } catch (err) {} }
      history.replaceState(null, "", location.pathname);
      finishLoading();
      const to = qs.get("to");   // откуда открыли пример: aqWorlds — «Примеры моих работ», иначе (g3d) — «01 — Портфолио» с лентой
      const go = () => setTimeout(() => {
        const el = to === "aqWorlds" ? $("#aqWorlds") : to === "g3d" ? $("#portfolio") : $("#g3d");
        el?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: to === "aqWorlds" || to === "g3d" ? "start" : "center" });
      }, 900);
      if (document.readyState === "complete") go(); else addEventListener("load", go);
      return;
    }
    // выбор языка — при каждом открытии/обновлении главной «/»; на /pl/, /de/ … язык уже задан адресом
    if (!I18N.needsPick) { bootTerminal(); return; }
    const TITLES = {
      en: "Choose your language", pl: "Wybierz język", de: "Sprache wählen", fr: "Choisissez la langue",
      it: "Scegli la lingua", es: "Elige el idioma", ru: "Выберите язык"
    };
    // коротко о том, что это за сайт, — на языке подсвеченной кнопки
    const TAGS = {
      ru: "Сайты на заказ <em>для вашего бизнеса</em>",
      en: "Custom websites <em>for your business</em>",
      pl: "Strony internetowe <em>dla Twojej firmy</em>",
      de: "Websites nach Maß <em>für Ihr Business</em>",
      fr: "Sites web sur mesure <em>pour votre entreprise</em>",
      it: "Siti web su misura <em>per la tua attività</em>",
      es: "Webs a medida <em>para tu negocio</em>"
    };
    const order = I18N.LANGS.map(l => l.code);
    const startLang = location.pathname === "/" ? I18N.browserLang : I18N.lang;   // на «/» — язык браузера, на /ru/ и т.п. — язык страницы
    pre.classList.add("picking");
    grid.innerHTML = I18N.LANGS.map(l => `
      <button type="button" class="lang-pick__btn${l.code === startLang ? " is-current" : ""}" data-pick="${l.code}">
        <span class="flag" data-flag="${l.code}"></span><span>${l.name}</span>
      </button>`).join("");

    // подсказка по очереди на всех языках, а рамка-«курсор» переезжает на кнопку этого языка
    const btns = [...grid.querySelectorAll("[data-pick]")];
    let ti = Math.max(0, order.indexOf(startLang));   // рамка сначала на языке браузера
    let paused = false, picked = false;
    const show = (i, animate = true) => {
      ti = (i + order.length) % order.length;
      btns.forEach((b, k) => b.classList.toggle("is-current", k === ti));
      const code = order[ti];
      const setText = () => {
        title.textContent = TITLES[code]; title.classList.remove("swap");
        if (tag) { tag.innerHTML = TAGS[code] || TAGS.en; tag.lang = code; tag.classList.remove("swap"); }
      };
      if (animate) { title.classList.add("swap"); if (tag) tag.classList.add("swap"); setTimeout(setText, 260); } else setText();
    };
    show(ti, false);
    const rot = setInterval(() => { if (!paused && !picked) show(ti + 1); }, 2600); // медленнее — фразу успевают прочитать

    // наведение мыши — пауза: рамка и подсказка встают на кнопку под курсором
    btns.forEach((b, k) => b.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || picked) return;
      paused = true;
      if (k !== ti) show(k);
    }));
    grid.addEventListener("pointerleave", () => { paused = false; });

    // клавиатура: ← → двигают рамку, Enter выбирает
    const onKey = (e) => {
      if (picked || !pre.classList.contains("picking")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); paused = true; show(ti + 1); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); paused = true; show(ti - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); btns[ti].click(); }
    };
    addEventListener("keydown", onKey);

    grid.addEventListener("click", e => {
      const b = e.target.closest("[data-pick]");
      if (!b || picked) return;
      picked = true;
      removeEventListener("keydown", onKey);
      clearInterval(rot);
      grid.querySelectorAll(".lang-pick__btn").forEach(x => x.classList.toggle("is-chosen", x === b));
      show(btns.indexOf(b), false);
      I18N.set(b.dataset.pick);
      try { localStorage.setItem("ww_lang", b.dataset.pick); } catch (err) {}
      setTimeout(() => pre.classList.add("picked"), 250); // выбор растворяется
      setTimeout(() => { pre.classList.remove("picking", "picked"); bootTerminal(); }, 700); // и запускается заставка
    });
  })();


  /* год в подвале — всегда текущий */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header & mobile menu ---------- */
  const header = $("#header"), burger = $("#burger"), nav = $("#nav");
  let lastY = 0;
  window.addEventListener("scroll", () => {
    const y = scrollY;
    header.classList.toggle("scrolled", y > 40);
    header.classList.toggle("hidden", y > lastY && y > 400 && !nav.classList.contains("open"));
    lastY = y;
  }, { passive: true });

  const toggleMenu = (force) => {
    const open = force ?? !nav.classList.contains("open");
    nav.classList.toggle("open", open);
    burger.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => toggleMenu());
  $$("a", nav).forEach(a => a.addEventListener("click", () => toggleMenu(false)));

  /* ---------- Modals ---------- */
  const openModal = (m) => {
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => $(".modal__close", m)?.focus({ preventScroll: true }), 50);
  };
  const closeModals = () => {
    $$(".modal.open").forEach(m => { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); });
    document.body.style.overflow = "";
  };
  $$(".modal").forEach(m => m.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModals(); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModals(); });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const siblings = $$(":scope > .reveal", en.target.parentElement);
      const delay = Math.max(0, siblings.indexOf(en.target)) * 80;
      setTimeout(() => en.target.classList.add("in"), Math.min(delay, 400));
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  const observe = els => els.forEach(el => io.observe(el));
  observe($$(".reveal"));

  /* ---------- Embedded portfolio ---------- */
  const browser = $("#browser"), frame = $("#portfolioFrame"), frameLoader = $("#frameLoader");
  frame.addEventListener("load", () => { if (frame.getAttribute("src")) frameLoader.classList.add("done"); });
  $$(".device-switch button").forEach(b => b.addEventListener("click", () => {
    $$(".device-switch button").forEach(x => x.classList.toggle("active", x === b));
    browser.classList.toggle("is-mobile", b.dataset.device === "mobile");
  }));
  // свой курсор прячем, пока мышь внутри встроенного сайта
  frame.addEventListener("pointerenter", () => document.body.classList.add("in-frame"));
  frame.addEventListener("pointerleave", () => document.body.classList.remove("in-frame"));

  /* ---------- Helpers ---------- */
  const setNote = (el, msg, isError = false) => { el.textContent = msg; el.classList.toggle("error", isError); };
  async function postJSON(url, data) {
    let res;
    try {
      res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    } catch {
      throw new Error(t("err.network"));
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error && I18N.lang === "ru" ? json.error : t("err.send")); // сервер отвечает по-русски
    return json;
  }

  /* ---------- Reviews ---------- */
  // На живом сайте (GitHub Pages) своего сервера нет: отзыв уходит на закрытый лист Google Таблицы («Отзывы сайта»),
  // а одобряет его владелец в кабинете. С локальным server.py (кабинет, проверка) — как раньше, на /api/reviews.
  const REVIEW_LIVE = /(^|\.)webworks-studio\.com$/.test(location.hostname);
  const REVIEW_SCRIPT = "https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec";
  async function sendReview(data) {
    if (!REVIEW_LIVE) return postJSON("/api/reviews", data);
    const body = new URLSearchParams(); body.append("data", JSON.stringify(Object.assign({ type: "review", visitId: WW_VISIT }, data)));
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    let json;
    try {
      const res = await fetch(REVIEW_SCRIPT, { method: "POST", body, signal: ctl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      json = await res.json();
    } catch {
      throw new Error(t("err.network"));
    } finally { clearTimeout(timer); }
    if (!json || json.status !== "ok") throw new Error(t("err.send"));
    return json;
  }
  const reviewsList = $("#reviewsList"), moreBtn = $("#moreReviews");
  const PAGE = 6;
  let reviews = [], shown = 0;

  const starsHTML = n => Array.from({ length: 5 }, (_, i) => `<span class="${i < n ? "" : "off"}">★</span>`).join("");
  const plural = (n, [one, few, many]) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const avatarColors = [["#b8ff5c", "#5cffc8"], ["#a78bfa", "#7c5cff"], ["#ff8a8a", "#f59e0b"], ["#67e8f9", "#3b82f6"], ["#f9a8d4", "#ec4899"]];
  const hash = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
  const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(I18N.lang, { month: "long", year: "numeric" }); };

  // отзыв на языке сайта (перевод делается в кабинете при одобрении); оригинал — по кнопке
  const reviewTextHTML = r => {
    const tr = r.tr && r.lang && r.lang !== I18N.lang ? r.tr[I18N.lang] : "";
    if (!tr) return `<p class="review__text">${esc(r.text)}</p>`;
    return `<p class="review__text" data-tr="${esc(tr)}" data-orig="${esc(r.text)}">${esc(tr)}</p>
        <button type="button" class="review__orig" data-show-orig>${esc(t("rev.orig"))}</button>`;
  };
  reviewsList.addEventListener("click", e => {
    const b = e.target.closest("[data-show-orig]");
    if (!b) return;
    const p = b.previousElementSibling, orig = b.classList.toggle("is-orig");
    p.textContent = orig ? p.dataset.orig : p.dataset.tr;
    b.textContent = t(orig ? "rev.trShow" : "rev.orig");
  });
  document.addEventListener("langchange", () => {        // язык сменили — отзывы перерисовываются на новом языке
    if (!reviews.length) return;
    const n = shown; reviewsList.innerHTML = ""; shown = 0;
    reviewsList.insertAdjacentHTML("beforeend", reviews.slice(0, n).map(reviewCard).join(""));
    shown = n;
    $$(".review", reviewsList).forEach(el => el.classList.add("in"));
  });

  // имя кириллицей — на других языках сайта латиницей (Александр → Aleksandr)
  const TRANSLIT = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", і: "i", ї: "yi", є: "ye", ґ: "g", ў: "u" };
  const latinName = s => s.replace(/[а-яёіїєґў]/gi, ch => {
    const low = ch.toLowerCase(), out = TRANSLIT[low] ?? ch;
    return ch === low ? out : out.charAt(0).toUpperCase() + out.slice(1);
  });
  const shownName = name => (I18N.lang !== "ru" && /[а-яёіїєґў]/i.test(name) ? latinName(name) : name);

  // ответ владельца под отзывом: на языке сайта (перевод — автоматический, как у самих отзывов)
  const reviewReplyHTML = r => {
    const rp = r.reply;
    if (!rp || !rp.text) return "";
    const text = (rp.lang && rp.lang !== I18N.lang && rp.tr && rp.tr[I18N.lang]) || rp.text;
    return `<div class="review__reply"><b>${esc(t("rev.reply"))}</b><p>${esc(text)}</p></div>`;
  };

  const reviewCard = r => {
    const c = avatarColors[hash(r.name) % avatarColors.length];
    const name = shownName(r.name);
    const initial = (name.trim()[0] || "?").toUpperCase();
    return `
      <article class="review reveal">
        <div class="review__top">
          <div class="stars" aria-label="${esc(t("rev.rateAria", { n: r.rating }))}">${starsHTML(r.rating)}</div>
          <span class="review__date">${esc(fmtDate(r.date))}</span>
        </div>
        ${reviewTextHTML(r)}
        ${reviewReplyHTML(r)}
        <div class="review__author">
          <span class="review__avatar" style="background:linear-gradient(135deg, ${c[0]}, ${c[1]})">${esc(initial)}</span>
          <div><b>${esc(name)}</b>${r.role ? `<small>${esc(r.role)}</small>` : ""}</div>
        </div>
      </article>`;
  };

  function showMore() {
    const chunk = reviews.slice(shown, shown + PAGE);
    reviewsList.insertAdjacentHTML("beforeend", chunk.map(reviewCard).join(""));
    shown += chunk.length;
    observe($$(".review:not(.in)", reviewsList));
    moreBtn.hidden = shown >= reviews.length;
  }
  moreBtn.addEventListener("click", showMore);

  async function loadReviews() {
    try {
      const res = await fetch("/api/reviews", { cache: "no-store" });
      if (!res.ok) throw 0;
      reviews = await res.json();
    } catch {
      // без сервера (GitHub Pages) — одобренные отзывы из файла, который кабинет отправляет на GitHub
      try {
        const res = await fetch("/data/reviews-public.json", { cache: "no-store" });
        reviews = res.ok ? await res.json() : [];
      } catch { reviews = []; }
    }
    reviewsList.innerHTML = "";
    shown = 0;

    if (!reviews.length) {
      $("#avgRating").textContent = "—";
      $("#avgStars").innerHTML = starsHTML(0);
      $("#reviewsCount").textContent = t("rev.none");
      $("#heroRating").hidden = true;
      reviewsList.innerHTML = `
        <div class="reviews__empty reveal">
          <h3>${t("rev.emptyTitle")}</h3>
          <p>${t("rev.emptyText")}</p>
          <button class="btn btn--primary" data-open-review><span>${t("rev.emptyBtn")}</span></button>
        </div>`;
      observe($$(".reveal", reviewsList));
      moreBtn.hidden = true;
      return;
    }
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    const avgText = avg.toLocaleString(I18N.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const countText = I18N.plural("rev.count", reviews.length);
    $("#avgRating").textContent = avgText;
    $("#avgStars").innerHTML = starsHTML(Math.round(avg));
    $("#reviewsCount").textContent = countText;
    $("#heroAvg").textContent = avgText;
    $("#heroStars").innerHTML = starsHTML(Math.round(avg));
    $("#heroCount").textContent = t("rev.avg", { count: countText });
    $("#heroRating").hidden = false;
    showMore();
  }
  loadReviews();

  const reviewModal = $("#reviewModal"), reviewForm = $("#reviewForm"), reviewNote = $("#reviewNote");
  const reviewText = reviewForm.querySelector("textarea[name=text]"), counter = $("#reviewCounter");
  reviewText.addEventListener("input", () => { counter.textContent = `${reviewText.value.length} / 1500`; });

  document.addEventListener("click", e => {
    if (!e.target.closest("[data-open-review]")) return;
    setNote(reviewNote, "");
    openModal(reviewModal);
  });

  // личная ссылка из кабинета: сайт/?review=КОД — форма открывается сама, с приветствием по имени
  let inviteToken = "", inviteName = "";
  const helloEl = $("#reviewHello");
  const showHello = () => { if (helloEl && inviteName) { helloEl.textContent = t("rf.hello", { name: inviteName }); helloEl.hidden = false; } };
  (() => {
    const code = new URLSearchParams(location.search).get("review");
    if (!code || !/^[A-Za-z0-9_-]{10,40}$/.test(code)) return;
    const setup = inv => {
      inviteToken = code; inviteName = inv.name;
      const nameInput = reviewForm.querySelector("input[name=name]");
      if (nameInput && !nameInput.value) nameInput.value = inv.name;
      showHello();
      // ждём, пока закончится заставка, и открываем форму
      const open = () => { setNote(reviewNote, ""); openModal(reviewModal); };
      if (document.body.classList.contains("loaded")) setTimeout(open, 600);
      else new MutationObserver((_, mo) => {
        if (document.body.classList.contains("loaded")) { mo.disconnect(); setTimeout(open, 1400); }
      }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    };
    // на живом сайте приглашение проверить негде: код запоминаем, имя берём из ссылки (&n=Имя), кабинет сверит код при получении отзыва
    if (REVIEW_LIVE) { setup({ name: (new URLSearchParams(location.search).get("n") || "").slice(0, 60) }); return; }
    fetch(`/api/invite/${code}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(inv => { if (inv) setup(inv); }).catch(() => {});
  })();
  document.addEventListener("langchange", showHello);

  reviewForm.addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(reviewForm);
    const data = {
      rating: Number(fd.get("rating")) || 0,
      name: (fd.get("name") || "").trim(),
      role: (fd.get("role") || "").trim(),
      text: (fd.get("text") || "").trim(),
      website: fd.get("website") || "",
      consent: fd.get("consent") === "on",
      invite: inviteToken || undefined,
      lang: I18N.lang
    };
    if (!data.rating) return setNote(reviewNote, t("rf.errRating"), true);
    if (!data.name) return setNote(reviewNote, t("rf.errName"), true);
    if (data.text.length < 10) return setNote(reviewNote, t("rf.errText"), true);
    if (!data.consent) return setNote(reviewNote, t("rf.errConsent"), true);

    const btn = reviewForm.querySelector("button[type=submit]");
    btn.disabled = true;
    setNote(reviewNote, t("rf.sending"));
    try {
      await sendReview(data);
      reviewForm.reset();
      if (inviteToken) {                       // приглашение использовано — убираем код из адреса
        inviteToken = ""; if (helloEl) helloEl.hidden = true;
        history.replaceState(null, "", location.pathname + location.hash);
      }
      counter.textContent = "0 / 1500";
      setNote(reviewNote, t("rf.ok"));
      setTimeout(closeModals, 2600);
    } catch (err) {
      setNote(reviewNote, err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- Custom cursor + magnetic buttons ---------- */
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!reduceMotion) {
    /* --- общие искорки (мышь и палец) --- */
    const trail = $(".cursor-trail"), tctx = trail.getContext("2d");
    const sparks = [];
    const MAX_SPARKS = () => (LITE.on ? 90 : hasMouse ? 240 : 140);
    let dirty = false;

    const sizeTrail = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      trail.width = innerWidth * dpr; trail.height = innerHeight * dpr;
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sizeTrail();
    addEventListener("resize", sizeTrail);

    const addSpark = (x, y, vx, vy, size) => {
      sparks.push({ x, y, vx, vy, life: 1, size, hue: Math.random() < .7 ? 88 : 255 });
      if (sparks.length > MAX_SPARKS()) sparks.shift();
    };
    // след вдоль пути от (x0,y0) до (x1,y1)
    const trailAlong = (x0, y0, x1, y1, step, maxN) => {
      const n = Math.min(Math.floor(Math.hypot(x1 - x0, y1 - y0) / step), maxN);
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n;
        addSpark(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t,
          (Math.random() - .5) * .8, (Math.random() - .5) * .8 - .25, 1 + Math.random() * 2.2);
      }
    };
    // «салют» в точке касания
    const burst = (x, y) => {
      const count = 16;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * .4;
        const sp = 1.6 + Math.random() * 2.4;
        addSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1.5 + Math.random() * 2);
      }
    };
    fxBurst = burst;

    // «взрыв»: вспышка + ударная волна + много осколков + отдача кнопки
    const explode = (x, y, el) => {
      const count = hasMouse ? 42 : 30;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2.5 + Math.random() * 7.5;
        addSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1.2 + Math.random() * 3.2);
      }
      const wave = document.createElement("span");
      wave.className = "shock";
      wave.style.left = `${x}px`; wave.style.top = `${y}px`;
      document.body.appendChild(wave);
      wave.addEventListener("animationend", () => wave.remove());
      if (el) { el.classList.remove("boom"); void el.offsetWidth; el.classList.add("boom"); }
    };
    fxExplode = explode;
    document.addEventListener("click", e => {
      const el = e.target.closest("a, button, .btn, .cmd, [role=button]");
      if (!el) return;
      let x = e.clientX, y = e.clientY;
      if (!x && !y) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } // нажатие с клавиатуры
      explode(x, y, el);
    });

    (function drawSparks() {
      requestAnimationFrame(drawSparks);
      if (!sparks.length) {
        if (dirty) { tctx.clearRect(0, 0, innerWidth, innerHeight); dirty = false; }
        return;
      }
      dirty = true;
      tctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= .95; s.vy *= .95;
        s.life -= .022;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const light = s.hue === 88 ? 70 : 75;
        const r = s.size * s.life;
        tctx.fillStyle = `hsla(${s.hue}, 100%, 60%, ${s.life * .18})`;
        tctx.beginPath(); tctx.arc(s.x, s.y, r * 2.6, 0, Math.PI * 2); tctx.fill();
        tctx.fillStyle = `hsla(${s.hue}, 100%, ${light}%, ${s.life * .9})`;
        tctx.beginPath(); tctx.arc(s.x, s.y, r, 0, Math.PI * 2); tctx.fill();
      }
    })();

    if (hasMouse) {
      /* --- мышь: свечение + след --- */
      const glow = $(".cursor-glow");
      let x = -999, y = -999, gx = x, gy = y, px = x, py = y, started = false;
      addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse") return;
        x = e.clientX; y = e.clientY;
        if (!started) { gx = px = x; gy = py = y; started = true; glow.classList.add("is-active"); }
        trailAlong(px, py, x, y, 9, 4);
        px = x; py = y;
      });
      document.addEventListener("pointerleave", () => glow.classList.remove("is-active"));
      document.addEventListener("pointerenter", () => { if (started) glow.classList.add("is-active"); });
      document.addEventListener("pointerover", e => {
        glow.classList.toggle("is-hover", !!e.target.closest("a, button, input, textarea, label"));
      });
      (function follow() {
        requestAnimationFrame(follow);
        gx += (x - gx) * 0.08; gy += (y - gy) * 0.08;
        glow.style.transform = `translate(${gx}px, ${gy}px)`;
      })();
    }

    /* --- палец: вспышка + салют при касании, след при ведении --- */
    const last = new Map();
    const tapGlow = (x, y) => {
      const g = document.createElement("div");
      g.className = "tap-glow";
      g.style.left = x + "px"; g.style.top = y + "px";
      document.body.appendChild(g);
      g.addEventListener("animationend", () => g.remove());
    };
    // на галерее палец листает карточки — искры и след там не рисуем, чтобы листание было плавным
    const NO_FX = ".g3d__stage, .inquiry-form, .browser.is-open";
    const fxOff = e => !!(e.target && e.target.closest && e.target.closest(NO_FX));
    addEventListener("touchstart", e => {
      if (fxOff(e)) return;
      for (const t of e.changedTouches) {
        last.set(t.identifier, [t.clientX, t.clientY]);
        burst(t.clientX, t.clientY);
        tapGlow(t.clientX, t.clientY);
      }
    }, { passive: true });
    addEventListener("touchmove", e => {
      if (fxOff(e)) return;
      for (const t of e.changedTouches) {
        const p = last.get(t.identifier) || [t.clientX, t.clientY];
        trailAlong(p[0], p[1], t.clientX, t.clientY, 12, 3);
        last.set(t.identifier, [t.clientX, t.clientY]);
      }
    }, { passive: true });
    const endTouch = e => { for (const t of e.changedTouches) last.delete(t.identifier); };
    addEventListener("touchend", endTouch, { passive: true });
    addEventListener("touchcancel", endTouch, { passive: true });
  }

  if (finePointer) {

    $$(".magnetic").forEach(btn => {
      btn.addEventListener("pointermove", e => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        btn.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  /* ---------- Фон: плавающий код ---------- */
  const bg = $("#codeBg"), bctx = bg.getContext("2d");
  const TOKENS = ["</>", "{ }", "=>", "const", "let", "function()", "<div>", "</div>", "import", "return",
    "async", "await", "[ ]", "&&", "===", "<body>", "display: flex;", "@media", "console.log()", "npm run dev",
    "git commit", "git push", "0101", "1010", ".map()", "useState()", "<html>", "{...}", "#b8ff5c", "npm i",
    "200 OK", "<script>", "grid", "() => {}", "export", "if ( )", "null", "true", "</section>", "fetch()"];
  const COLORS = ["184,255,92", "184,255,92", "160,140,255", "160,140,255", "255,255,255"];
  let BW = 0, BH = 0, toks = [], bmx = 0, bmy = 0, tmx = 0, tmy = 0, mpx = -999, mpy = -999;

  const makeTok = () => {
    const small = BW < 700;
    const z = Math.random() * .85 + .15; // глубина: 1 — близко, 0.15 — далеко
    return {
      text: TOKENS[Math.floor(Math.random() * TOKENS.length)],
      x: Math.random() * BW, y: Math.random() * BH, z,
      vy: .1 + z * .35,
      drift: (Math.random() - .5) * .12,
      size: Math.round((small ? 9 : 11) + z * (small ? 8 : 13)),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      a: .03 + z * .09
    };
  };
  const sizeBg = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.25);   // фон слабый и размытый — высокое разрешение ни к чему
    const widthChanged = innerWidth !== BW;
    BW = innerWidth; BH = innerHeight;
    bg.width = BW * dpr; bg.height = BH * dpr;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // пересоздаём символы только при смене ширины (на телефоне высота «прыгает» из-за адресной строки)
    if (widthChanged || !toks.length) {
      const n = Math.round(Math.min(BW * BH / (BW < 700 ? 20000 : 24000), 75));
      toks = Array.from({ length: n }, makeTok).sort((a, b) => a.size - b.size);
    }
    if (reduceMotion) drawBg();
  };

  /* импульсы данных, бегущие по линиям сетки (сетка в CSS: 56px, на телефоне 40px) */
  const pulses = [], nodes = [];
  const gridSize = () => (BW <= 600 ? 40 : 56);
  // при "center" плитки начинаются с (ширина − клетка) / 2 — линии идут именно там
  const gridOffset = (g) => ((((BW - g) / 2) % g) + g) % g;
  const spawnPulse = () => {
    const g = gridSize();
    const horiz = Math.random() < .5;
    const dir = Math.random() < .5 ? 1 : -1;
    const len = 80 + Math.random() * 140;
    const color = Math.random() < .6 ? "184,255,92" : Math.random() < .7 ? "167,139,250" : "94,234,212";
    const speed = (1.6 + Math.random() * 2.6) * dir;
    if (horiz) {
      const line = (1 + Math.floor(Math.random() * Math.max(1, Math.floor(BH / g) - 1))) * g;
      pulses.push({ horiz, line, pos: dir > 0 ? -len : BW + len, speed, len, color });
    } else {
      const ox = gridOffset(g);
      const line = ox + Math.floor(Math.random() * Math.ceil(BW / g)) * g;
      pulses.push({ horiz, line, pos: dir > 0 ? -len : BH + len, speed, len, color });
    }
  };
  // яркость затухает к краям — так же, как маска сетки
  const falloff = (x, y) => {
    const dx = (x - BW / 2) / (BW * .85), dy = (y - BH * .35) / (BH * .75);
    return Math.max(0, 1 - Math.hypot(dx, dy) * 1.25);
  };
  const drawPulses = () => {
    const maxPulses = BW < 700 ? 4 : 8;
    if (pulses.length < maxPulses && Math.random() < .07) spawnPulse();
    bctx.lineCap = "round";
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.pos += p.speed * 2;
      // пересёк перекрёсток сетки — иногда «вспыхивает» узел
      {
        const g = gridSize(), off = p.horiz ? gridOffset(g) : 0;
        const cell = Math.floor((p.pos - off) / g);
        if (p.cell !== undefined && cell !== p.cell && Math.random() < .3) {
          const at = off + Math.max(cell, p.cell) * g;
          nodes.push({ x: p.horiz ? at + .5 : p.line + .5, y: p.horiz ? p.line + .5 : at + .5, life: 1, color: p.color });
        }
        p.cell = cell;
      }
      const limit = p.horiz ? BW : BH;
      if ((p.speed > 0 && p.pos - p.len > limit) || (p.speed < 0 && p.pos + p.len < 0)) { pulses.splice(i, 1); continue; }
      const head = p.pos, tail = p.pos - Math.sign(p.speed) * p.len;
      const hx = p.horiz ? head : p.line + .5, hy = p.horiz ? p.line + .5 : head;
      const tx = p.horiz ? tail : p.line + .5, ty = p.horiz ? p.line + .5 : tail;
      const f = falloff(hx, hy);
      if (f <= 0) continue;
      const grad = bctx.createLinearGradient(tx, ty, hx, hy);
      grad.addColorStop(0, `rgba(${p.color},0)`);
      grad.addColorStop(1, `rgba(${p.color},${.75 * f})`);
      bctx.strokeStyle = grad;
      bctx.lineWidth = 1.5;
      bctx.beginPath(); bctx.moveTo(tx, ty); bctx.lineTo(hx, hy); bctx.stroke();
      bctx.fillStyle = `rgba(${p.color},${f * .22})`;
      bctx.beginPath(); bctx.arc(hx, hy, 6, 0, Math.PI * 2); bctx.fill();
      bctx.fillStyle = `rgba(${p.color},${f})`;
      bctx.beginPath(); bctx.arc(hx, hy, 2, 0, Math.PI * 2); bctx.fill();
    }
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      n.life -= .036;
      if (n.life <= 0) { nodes.splice(i, 1); continue; }
      const f = falloff(n.x, n.y);
      if (f <= 0) continue;
      bctx.strokeStyle = `rgba(${n.color},${n.life * .55 * f})`;
      bctx.lineWidth = 1;
      bctx.beginPath(); bctx.arc(n.x, n.y, 2 + (1 - n.life) * 16, 0, Math.PI * 2); bctx.stroke();
      bctx.fillStyle = `rgba(${n.color},${n.life * f})`;
      bctx.beginPath(); bctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2); bctx.fill();
    }
    if (nodes.length > 60) nodes.splice(0, nodes.length - 60);
  };

  function drawBg() {
    bctx.clearRect(0, 0, BW, BH);
    bmx += (tmx - bmx) * .1; bmy += (tmy - bmy) * .1;
    const HH = BH + 80, WW = BW + 240, sy = scrollY;
    let lastSize = 0;
    for (const t of toks) {
      if (!reduceMotion) { t.y -= t.vy * 2; t.x += t.drift * 2; }
      // глубина: ближние символы сильнее сдвигаются от мыши и прокрутки
      const x = (((t.x + bmx * 40 * t.z) % WW) + WW) % WW - 120;
      const y = (((t.y + bmy * 26 * t.z - sy * .15 * t.z) % HH) + HH) % HH - 40;
      if (t.size !== lastSize) { bctx.font = `${t.size}px "JetBrains Mono", Consolas, monospace`; lastSize = t.size; }
      const d = Math.hypot(x - mpx, y - mpy);
      if (d < 180) {
        const k = 1 - d / 180;
        bctx.fillStyle = `rgba(184,255,92,${t.a + k * .5})`;
      } else {
        bctx.fillStyle = `rgba(${t.color},${t.a})`;
      }
      bctx.fillText(t.text, x, y);
    }
    if (!reduceMotion) drawPulses();
  }
  sizeBg();
  addEventListener("resize", sizeBg);
  const spot = $(".code-grid--glow");
  const SPOT = 240; // половина размера пятна
  let spotDirty = false;
  const glowAt = (x, y) => { mpx = x; mpy = y; spotDirty = true; };
  const moveSpot = () => {
    if (!spotDirty) return;
    spotDirty = false;
    if (!spot || !hasMouse) return;                    // на телефоне пятно скрыто (display:none) — стили зря не пишем при каждом касании
    const g = gridSize(), sx = Math.round(mpx - SPOT), sy = Math.round(mpy - SPOT);
    spot.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
    spot.style.backgroundPosition = `${gridOffset(g) - sx}px ${-sy}px`; // линии совпадают с общей сеткой
  };
  addEventListener("pointermove", e => {
    tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5;
    glowAt(e.clientX, e.clientY);
  });
  addEventListener("touchstart", e => glowAt(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("touchmove", e => glowAt(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener("touchend", () => glowAt(-999, -999), { passive: true });
  document.addEventListener("pointerleave", () => glowAt(-999, -999));
  if (!reduceMotion) {
    let frame = 0;
    (function bgLoop() {
      requestAnimationFrame(bgLoop);
      moveSpot();
      if (document.hidden || !introDone) return;
      if (++frame % (LITE.on ? 6 : 3) === 0) drawBg(); // фон движется медленно — 20 кадров/с глазу достаточно (в лайте — 10)
    })();
  }
  document.fonts?.ready.then(() => { if (reduceMotion) drawBg(); });

  /* ---------- Редактор с печатающимся кодом ---------- */
  const codeEl = $("#editorCode");
  if (codeEl) {
    let CODE = [], full = "";
    const buildCode = () => { CODE = [
      ["c", `${t("code.comment")}\n`],
      ["k", "const "], ["", "site = {\n"],
      ["", "  design: "], ["s", `"${t("code.soul")}"`], ["p", ",\n"],
      ["", "  speed: "], ["n", "100"], ["p", ",\n"],
      ["", "  mobile: "], ["b", "true"], ["p", ",\n"],
      ["", "};\n\n"],
      ["k", "async function "], ["f", "launch"], ["", "(project) {\n"],
      ["k", "  await "], ["f", "design"], ["", "(project);\n"],
      ["k", "  await "], ["f", "build"], ["", "(project);\n"],
      ["k", "  return "], ["f", "deploy"], ["", "(project);\n"],
      ["", "}\n\n"],
      ["f", "launch"], ["", "(site); "], ["c", t("code.happy")]
    ]; full = CODE.map(([, x]) => x).join(""); };
    buildCode();
    const lineCount = full.split("\n").length;
    $("#editorLines").textContent = Array.from({ length: lineCount }, (_, i) => i + 1).join("\n");

    const renderCode = (n) => {
      let out = "", left = n;
      for (const [c, t] of CODE) {
        if (left <= 0) break;
        const part = t.slice(0, left);
        left -= part.length;
        out += c ? `<span class="tk-${c}">${esc(part)}</span>` : esc(part);
      }
      codeEl.innerHTML = out + '<span class="caret"></span>';
    };

    if (reduceMotion) {
      renderCode(full.length);
      document.addEventListener("langchange", () => { buildCode(); renderCode(full.length); });
    } else {
      let typed = 0, run = 0; // run — номер текущего «прогона»; старые таймеры по нему останавливаются
      const typeStep = (id) => {
        if (id !== run) return;
        if (typed < full.length) {
          typed++;
          renderCode(typed);
          const ch = full[typed - 1];
          setTimeout(() => typeStep(id), ch === "\n" ? 220 : 24 + Math.random() * 50);
        } else {
          setTimeout(() => {
            if (id !== run) return;
            codeEl.classList.add("fade");
            setTimeout(() => {
              if (id !== run) return;
              typed = 0; buildCode(); codeEl.classList.remove("fade"); typeStep(id);
            }, 700);
          }, 5000);
        }
      };
      // начать печатать заново (при старте и при смене языка)
      const restart = (delay) => {
        const id = ++run;
        typed = 0;
        buildCode();
        codeEl.classList.remove("fade");
        renderCode(0);
        setTimeout(() => typeStep(id), delay);
      };
      restart(1900);
      // язык сменили — код сразу печатается заново на новом языке
      document.addEventListener("langchange", () => {
        codeEl.classList.add("fade");
        setTimeout(() => restart(150), 250);
      });
    }

    // лёгкий 3D-наклон окна за мышью
    const editor = $("#editor");
    if (hasMouse && !reduceMotion) {
      $(".hero").addEventListener("pointermove", e => {
        editor.style.setProperty("--ry", `${(e.clientX / innerWidth - .5) * 10}deg`);
        editor.style.setProperty("--rx", `${-(e.clientY / innerHeight - .5) * 8}deg`);
      });
      $(".hero").addEventListener("pointerleave", () => {
        editor.style.setProperty("--ry", "0deg");
        editor.style.setProperty("--rx", "0deg");
      });
    }
  }

  /* ---------- Прогресс прокрутки + портфолио разворачивается в 3D ---------- */
  const progress = $("#progress"), stage = $("#browserStage"), browserEl = $("#browser");
  let scrollTick = false, fxReplay = false;
  const onScrollFx = () => {
    scrollTick = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    if (stage && browserEl && !reduceMotion && !fxReplay) {
      const r = stage.getBoundingClientRect();
      const from = innerHeight, to = innerHeight * .22;
      const p = Math.min(1, Math.max(0, (from - r.top) / (from - to)));
      const e = 1 - Math.pow(1 - p, 3);
      if (e >= .999) {
        browserEl.style.transform = "none"; // в конце — без трансформации, чтобы текст был чётким
        browserEl.style.opacity = "1";
      } else {
        browserEl.style.transform = `translateY(${(1 - e) * 40}px) rotateX(${(1 - e) * 26}deg) scale(${.84 + .16 * e})`;
        browserEl.style.opacity = String(.3 + .7 * e);
      }
    }
  };
  addEventListener("scroll", () => { if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScrollFx); } }, { passive: true });
  addEventListener("resize", onScrollFx);
  onScrollFx();

  /* ---------- «Хакерская» расшифровка текста ---------- */
  const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEF";
  const scramble = (el, dur = 700) => {
    if (el._scr || reduceMotion) return;
    el._scr = true;
    const orig = el.dataset.text || el.textContent;
    el.dataset.text = orig;
    const t0 = performance.now();
    const step = (t) => {
      // время кадра бывает чуть раньше t0 — не даём k уйти в минус (иначе строка «раздувается»)
      const k = Math.min(1, Math.max(0, (t - t0) / dur));
      const fixed = Math.floor(k * orig.length);
      let out = orig.slice(0, fixed);
      for (let i = fixed; i < orig.length; i++) out += orig[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
      if (k < 1) requestAnimationFrame(step);
      else { el.textContent = orig; el._scr = false; }
    };
    requestAnimationFrame(step);
  };
  const scrIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    setTimeout(() => scramble(en.target, 900), 150);
    scrIO.unobserve(en.target);
  }), { threshold: .6 });
  $$("[data-scramble]").forEach(el => scrIO.observe(el));
  if (hasMouse) {
    $$(".nav a").forEach(a => a.addEventListener("pointerenter", () => {
      if (!a.style.minWidth) a.style.minWidth = `${a.offsetWidth}px`; // чтобы ширина не «прыгала»
      scramble(a, 450);
    }));
  }

  /* ---------- Конфетти (используется заставкой) ---------- */

  /* --- холст для конфетти и снега --- */
  const fx = { canvas: null, ctx: null, parts: [], running: false };
  const fxEnsure = () => {
    if (!fx.canvas) {
      fx.canvas = document.createElement("canvas");
      fx.canvas.className = "fx-canvas";
      fx.canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(fx.canvas);
      fx.ctx = fx.canvas.getContext("2d");
    }
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fx.canvas.width = innerWidth * dpr; fx.canvas.height = innerHeight * dpr;
    fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const fxRun = () => {
    if (fx.running) return;
    fx.running = true;
    const loop = () => {
      const c = fx.ctx, now = performance.now(), W = innerWidth, H = innerHeight;
      c.clearRect(0, 0, W, H);
      c.textAlign = "center"; c.textBaseline = "middle"; fx.font = "";
      for (let i = fx.parts.length - 1; i >= 0; i--) {
        const p = fx.parts[i];
        if (p.kind === "confetti") {
          p.vy = Math.min(p.vy + .14, 7); p.vx *= .985;
          p.x += p.vx + Math.sin(now / 300 + p.seed) * .7; p.y += p.vy; p.rot += p.vr;
          if (p.y > H + 40) { fx.parts.splice(i, 1); continue; }
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
          c.fillStyle = p.color;
          if (p.glyph) {                                      // буква вместо бумажки — тоже «переворачивается» в воздухе
            c.scale(1, Math.max(.15, Math.abs(Math.cos(now / 200 + p.seed))));
            if (p.font !== fx.font) { c.font = p.font; fx.font = p.font; }
            c.fillText(p.glyph, 0, 0);
          } else {
            const h = p.h * Math.abs(Math.cos(now / 160 + p.seed)); // «переворачивается» в воздухе
            c.fillRect(-p.w / 2, -h / 2, p.w, h);
          }
          c.restore();
        } else { // snow
          p.y += p.vy; p.x += Math.sin(now / 1200 + p.seed) * p.sway;
          if (p.y > H + 10) {
            if (now < p.end) { p.y = -10; p.x = Math.random() * W; }
            else { fx.parts.splice(i, 1); continue; }
          }
          const a = now > p.end ? Math.max(0, 1 - (now - p.end) / 2500) : 1;
          if (a <= 0) { fx.parts.splice(i, 1); continue; }
          c.fillStyle = `rgba(255,255,255,${.14 * a})`;
          c.beginPath(); c.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2); c.fill();
          c.fillStyle = `rgba(255,255,255,${.9 * a})`;
          c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
        }
      }
      if (fx.parts.length) requestAnimationFrame(loop);
      else { fx.running = false; c.clearRect(0, 0, W, H); }
    };
    requestAnimationFrame(loop);
  };

  /* pop — цветное конфетти разлетается из точки во все стороны */
  const fxPop = (x, y, n = innerWidth < 700 ? 50 : 90, glyphs = "") => {
    fxEnsure();
    const colors = ["#b8ff5c", "#7c5cff", "#5cffc8", "#ff6bcb", "#ffd166", "#ffffff", "#7dd3fc"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 10;
      fx.parts.push({
        kind: "confetti", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3,
        rot: Math.random() * 6, vr: (Math.random() - .5) * .35,
        w: 6 + Math.random() * 4, h: 10 + Math.random() * 6, seed: Math.random() * 10,
        color: colors[(Math.random() * colors.length) | 0],
        glyph: glyphs && Math.random() < .7 ? glyphs[(Math.random() * glyphs.length) | 0] : "",
        font: `italic 500 ${[22, 30, 38][(Math.random() * 3) | 0]}px "Playfair Display", Georgia, serif`
      });
    }
    fxRun();
  };

  /* ---------- Оборот окна: при открытии — вперёд, при сворачивании — в обратную сторону. Начинается и заканчивается в исходном положении ---------- */
  function spinWin(el, reverse = false, pre = "") {
    if (!el || reduceMotion) return Promise.resolve();
    const sgn = reverse ? -1 : 1, dur = reverse ? 1000 : 1500;
    const P = Math.round(Math.max(1500, el.offsetWidth * 2.6));          // широкое окно — перспектива мягче, край не «наезжает» на экран
    const T = (ry, rx, sc) => `${pre}perspective(${P}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
    fxReplay = true;
    const an = el.animate([
      { transform: T(0, 0, 1), offset: 0 },
      { transform: T(sgn * 180, reverse ? -9 : 13, .84), offset: .5 },
      { transform: T(sgn * 360, 0, 1), offset: 1 }
    ], { duration: dur, easing: "cubic-bezier(.65,0,.35,1)" });
    return an.finished.catch(() => {}).then(() => { fxReplay = false; });
  }

  /* ---------- Портфолио: компактная карточка → окно → раскрытие «порталом» ---------- */
  const pfCover = $("#pfCover");
  if (pfCover) {
    const section = $("#portfolio"), box = $("#browser"), screen = box.querySelector(".browser__screen");
    const frameEl = $("#portfolioFrame"), urlEl = $("#browserUrl");
    const PF_BASE = "https://vpauk81.github.io/WEBWORKS/";
    // портфолио на том же языке, что выбран на сайте; ?lang= просит само портфолио не переключаться на английский
    const pfUrl = (tail = "") => {
      const hi = tail.indexOf("#"), hash = hi >= 0 ? tail.slice(hi) : "";
      const path = (hi >= 0 ? tail.slice(0, hi) : tail).replace(/\?.*$/, "");
      return `${PF_BASE}${I18N.lang}/${path}?lang=${I18N.lang}&from=site${WW_VISIT ? "&vid=" + WW_VISIT : ""}${hash}`;
    };
    let URL_TEXT = `vpauk81.github.io/WEBWORKS/${I18N.lang}`;
    urlEl.textContent = t("pf.urlIdle");
    document.addEventListener("langchange", () => { if (!box.classList.contains("is-open")) urlEl.textContent = t("pf.urlIdle"); });
    let armTimer, urlTimer, leaveTimer, openedAt = 0, busy = false, lastX = null, lastY = null;
    const wait = ms => new Promise(r => setTimeout(r, ms));

    const loadFrame = () => { if (!frameEl.getAttribute("src")) frameEl.src = pfUrl(); };
    // все ссылки на портфолио («Открыть ↗», «Откройте в новой вкладке», «форма заявки») — тоже на выбранный язык
    const fixPfLinks = () => $$(`a[href^="${PF_BASE}"]`).forEach(a => {
      const rest = a.getAttribute("href").slice(PF_BASE.length);
      if (rest.startsWith("demos/")) return;
      a.setAttribute("href", pfUrl(rest.replace(/^(en|pl|de|fr|it|es|ru)\//, "")));
    });
    fixPfLinks();
    document.addEventListener("langchange", () => {
      URL_TEXT = `vpauk81.github.io/WEBWORKS/${I18N.lang}`;
      fixPfLinks();
      if (frameEl.getAttribute("src") && frameEl.getAttribute("src") !== pfUrl()) {   // уже загружено — переключаем язык и внутри окна
        $("#frameLoader")?.classList.remove("done");
        frameEl.src = pfUrl();
      }
      if (box.classList.contains("is-open")) urlEl.textContent = URL_TEXT;
    });
    // подгружаем заранее, когда карточка подъезжает к экрану, — к моменту открытия всё готово.
    // Только на компьютере: на телефоне целый сайт в фоне сильно тормозит страницу.
    if (hasMouse) new IntersectionObserver((entries, obs) => {
      if (entries[0].isIntersecting) { loadFrame(); obs.disconnect(); }
    }, { rootMargin: "700px 0px" }).observe(screen);

    const typeUrl = () => {
      clearTimeout(urlTimer);
      let i = 0;
      const step = () => {
        urlEl.textContent = URL_TEXT.slice(0, ++i);
        if (i < URL_TEXT.length) urlTimer = setTimeout(step, 30);
      };
      step();
    };

    // 1) карточка вырастает в окно и страница прокручивается к нему
    const expand = async () => {
      if (!box.classList.contains("is-collapsed")) return false;
      box.classList.remove("is-collapsed");
      section.classList.remove("pf-collapsed");
      const top = $("#browserStage").getBoundingClientRect().top + scrollY - 90;
      scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      await wait(reduceMotion ? 50 : 800);
      return true;
    };

    // 2) «портал» раскрывает портфолио
    const reveal = (x, y) => {
      const W = screen.offsetWidth, H = screen.offsetHeight;            // размеры без учёта поворота окна
      let px = W / 2, py = H / 2;
      if (x != null || y != null) {
        const r = screen.getBoundingClientRect();
        if (x != null) px = Math.min(Math.max(x - r.left, 20), W - 20);
        if (y != null) py = Math.min(Math.max(y - r.top, 20), H - 20);
      }
      screen.style.setProperty("--rx", `${px}px`);
      screen.style.setProperty("--ry", `${py}px`);
      const radius = 1.5 * Math.hypot(W, H) / Math.SQRT2;
      screen.style.setProperty("--rs", (radius * 2 / 20).toFixed(1));
      box.classList.add("is-open", "revealing");
      typeUrl();
      const rr = screen.getBoundingClientRect();
      if (fxBurst) fxBurst(rr.left + rr.width / 2, rr.top + rr.height / 2);
      setTimeout(() => box.classList.remove("revealing"), 1250);
    };

    const open = async (x, y) => {
      if (busy || box.classList.contains("is-open")) return;
      busy = true;
      clearTimeout(armTimer);
      pfCover.classList.remove("arming");
      loadFrame();
      const spun = spinWin(box);                         // окно делает полный 3D-оборот, пока страница доезжает до него
      const expanded = await expand();
      // во время оборота точка клика «плывёт» — раскрываем от центра (без анимации — от точки клика)
      reveal(reduceMotion ? x : null, reduceMotion ? (expanded ? null : y) : null);
      openedAt = performance.now();
      await spun;
      busy = false;
    };

    const close = async () => {
      if (busy) return;
      cancelLeave();
      busy = true;
      const spun = spinWin(box, true);                   // оборот в обратную сторону — окно «сворачивается»
      screen.style.setProperty("--rx", `${screen.offsetWidth / 2}px`);
      screen.style.setProperty("--ry", `${screen.offsetHeight / 2}px`);
      box.classList.remove("is-open");
      clearTimeout(urlTimer);
      urlEl.textContent = t("pf.urlIdle");
      await wait(reduceMotion ? 0 : 500);
      // возвращаем вид «Компьютер» и сворачиваем в карточку
      box.classList.remove("is-mobile");
      $$(".device-switch button").forEach(b => b.classList.toggle("active", b.dataset.device === "desktop"));
      box.classList.add("is-collapsed");
      section.classList.add("pf-collapsed");
      await spun;
      busy = false;
    };

    // На телефоне и планшете портфолио открывается во весь экран в новой вкладке: сайт внутри маленького
    // повёрнутого 3D-окна телефоны (особенно iPhone) показывают плохо или не показывают совсем.
    const openOnPhone = () => { window.open(pfUrl(), "_blank", "noopener"); };
    pfCover.addEventListener("click", e => { if (!hasMouse) return openOnPhone(); open(e.clientX, e.clientY); });
    pfCover.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!hasMouse) return openOnPhone(); open(); } });
    $("#pfClose").addEventListener("click", close);

    /* --- сворачивание, когда курсор ушёл с окна --- */
    const LEAVE_DELAY = 1200;
    const isInsideBox = (x, y) => {
      const r = box.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    function cancelLeave() {
      clearTimeout(leaveTimer); leaveTimer = null;
      box.classList.remove("leaving");
    }
    const scheduleLeave = () => {
      if (leaveTimer || busy || !box.classList.contains("is-open")) return;
      if (performance.now() - openedAt < 1600) return; // окно только что открылось — даём время
      box.classList.remove("leaving"); void box.offsetWidth; box.classList.add("leaving"); // полоска-таймер
      leaveTimer = setTimeout(() => { leaveTimer = null; box.classList.remove("leaving"); close(); }, LEAVE_DELAY);
    };
    if (hasMouse) {
      // внутри встроенного портфолио страница не получает событий мыши,
      // поэтому проверяем по координатам: сворачиваем, только если курсор вне окна
      document.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse" || !box.classList.contains("is-open")) return;
        if (isInsideBox(e.clientX, e.clientY)) cancelLeave(); else scheduleLeave();
      });
      box.addEventListener("pointerleave", e => {
        if (box.classList.contains("is-open") && !isInsideBox(e.clientX, e.clientY)) scheduleLeave();
      });
    }
    addEventListener("keydown", e => { if (e.key === "Escape" && box.classList.contains("is-open") && !$(".modal.open")) close(); });

    // наведение с задержкой: кольцо вокруг кнопки заполняется, потом всё открывается само
    if (hasMouse) {
      pfCover.addEventListener("pointermove", e => { lastX = e.clientX; lastY = e.clientY; });
      pfCover.addEventListener("pointerenter", e => {
        if (busy || box.classList.contains("is-open")) return;
        lastX = e.clientX; lastY = e.clientY;
        loadFrame();
        pfCover.classList.add("arming");
        clearTimeout(armTimer);
        armTimer = setTimeout(() => open(lastX, lastY), 950);
      });
      pfCover.addEventListener("pointerleave", () => {
        clearTimeout(armTimer);
        pfCover.classList.remove("arming");
      });
    }
  }

  /* ---------- «3D-портфолио»: плавно едем к окну, оно делает полный 3D-оборот ---------- */
  function spinPortfolio(opts = {}) {
    if (!stage || !browserEl) return;
    const top = stage.getBoundingClientRect().top + scrollY - Math.max(70, (innerHeight - stage.offsetHeight) / 2);
    if (reduceMotion) { scrollTo({ top }); return; }
    fxReplay = true;
    // исходное положение: наклонено, повёрнуто, уменьшено
    const pose = (e) => {
      const ry = -360 * (1 - e), rx = 28 * (1 - e), sc = .8 + .2 * e, ty = 50 * (1 - e);
      return `translateY(${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
    };
    browserEl.style.transform = pose(0);
    browserEl.style.opacity = ".35";
    scrollTo({ top, behavior: "smooth" });
    const dur = 1700;
    setTimeout(() => {
      const t0 = performance.now();
      const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur)), e = ease(p);
        browserEl.style.transform = p >= 1 ? "none" : pose(e);
        browserEl.style.opacity = String(.35 + .65 * Math.min(1, e * 1.6));
        if (p < 1) requestAnimationFrame(step);
        else {
          fxReplay = false;
          const r = browserEl.getBoundingClientRect();
          if (fxBurst) fxBurst(r.left + r.width / 2, r.top + r.height / 2); // салют, когда встало на место
        }
      };
      requestAnimationFrame(step);
    }, 750); // ждём, пока страница доедет до окна
    // страховка: если анимацию притормозили (свёрнутая вкладка), окно всё равно встанет ровно
    setTimeout(() => { if (fxReplay) { fxReplay = false; browserEl.style.transform = "none"; browserEl.style.opacity = "1"; } }, 750 + dur + 1500);
  }

  // кнопка «Смотреть портфолио» на первом экране — тоже плавная прокрутка + 3D-оборот окна
  $$('a[href="#portfolio"]').forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    // окно портфолио скрыто (см. «Кнопка Открытия Портфолио») — едем к «Примерам моих работ»
    if (!stage || !stage.offsetParent) { $("#aqWorlds")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); return; }
    spinPortfolio({ back: false });
  }));

  /* ---------- Почта: адрес не показывается на странице и хранится закодированным ---------- */
  const mailAddr = () => {
    const dec = (b) => [...atob(b)].reverse().join(""); // части адреса — в base64 и задом наперёд
    return `${dec("a2FoY3VhcC5pLnM=")}@${dec("bW9jLmxpYW1n")}`;
  };
  // «Почта» — открывает окно выбора способа отправки
  const mailModal = $("#mailModal");
  $$("[data-mail]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    mailBody = "";
    if (mailModal) openModal(mailModal);
  }));

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      // запасной способ для старых браузеров
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {}
      ta.remove();
      return ok;
    }
  };

  const subj = () => encodeURIComponent(t("mail.subject"));
  let mailBody = ""; // текст письма (например, расчёт из калькулятора)
  const mb = () => (mailBody ? "&body=" + encodeURIComponent(mailBody) : "");
  const MAIL_VIA = {
    gmail:   (a) => `https://mail.google.com/mail/?view=cm&fs=1&to=${a}&su=${subj()}${mb()}`,
    outlook: (a) => `https://outlook.live.com/mail/0/deeplink/compose?to=${a}&subject=${subj()}${mb()}`,
    yandex:  (a) => `https://mail.yandex.ru/compose?to=${a}&subject=${subj()}${mb()}`,
    mailru:  (a) => `https://e.mail.ru/compose/?to=${a}&subject=${subj()}${mb()}`
  };
  const mailName = (via) => ({ gmail: "Gmail", outlook: "Outlook", yandex: t("mail.yandex"), mailru: "Mail.ru" }[via]);

  $$(".mail-opt").forEach(b => b.addEventListener("click", async () => {
    const via = b.dataset.via, addr = mailAddr();
    if (MAIL_VIA[via]) {
      window.open(MAIL_VIA[via](addr), "_blank", "noopener");
      closeModals();
      showToast(t("toast.opening", { name: mailName(via) }));
    } else if (via === "app") {
      closeModals();
      location.href = `mailto:${addr}?subject=${subj()}${mb()}`;
      showToast(t("toast.openApp"));
    } else if (via === "copy") {
      const ok = await copyText(addr);
      closeModals();
      showToast(ok ? t("toast.copied") : t("toast.copyFail"));
    }
  }));

  // Viber на компьютере без установленного приложения — подсказываем
  $$("[data-viber]").forEach(a => a.addEventListener("click", () => {
    let left = false;
    const onLeave = () => { left = true; };
    addEventListener("blur", onLeave, { once: true });
    document.addEventListener("visibilitychange", onLeave, { once: true });
    setTimeout(() => {
      removeEventListener("blur", onLeave);
      if (!left) showToast(t("toast.viber"));
    }, 1800);
  }));

  /* ---------- Переключатель языка ---------- */
  const langBox = $("#lang"), langBtn = $("#langBtn"), langList = $("#langList");
  if (langBox) {
    const renderLang = () => {
      $("#langFlag").dataset.flag = I18N.lang;
      $("#langCode").textContent = I18N.lang.toUpperCase();
      langList.innerHTML = I18N.LANGS.map(l => `
        <li><a href="${I18N.urlFor(l.code)}" hreflang="${l.code}" lang="${l.code}" role="option" data-lang="${l.code}" aria-selected="${l.code === I18N.lang}" class="${l.code === I18N.lang ? "active" : ""}">
          <span class="flag" data-flag="${l.code}"></span><span>${l.name}</span><small>${l.code.toUpperCase()}</small>
        </a></li>`).join("");
    };
    renderLang();
    const toggleLang = (open) => {
      const o = open === undefined ? !langBox.classList.contains("open") : open;
      langBox.classList.toggle("open", o);
      langBtn.setAttribute("aria-expanded", String(o));
    };
    langBtn.addEventListener("click", e => { e.stopPropagation(); toggleLang(); });
    langList.addEventListener("click", e => {
      const b = e.target.closest("[data-lang]");
      if (!b || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;   // Ctrl+клик — язык в новой вкладке
      e.preventDefault();
      I18N.set(b.dataset.lang);
      toggleLang(false);
    });
    document.addEventListener("click", e => { if (!langBox.contains(e.target)) toggleLang(false); });
    addEventListener("keydown", e => { if (e.key === "Escape") toggleLang(false); });

    // после смены языка обновляем всё, что собирается скриптом
    document.addEventListener("langchange", () => {
      renderLang();
      loadReviews();
      $$(".nav a").forEach(a => { a.style.minWidth = ""; });
    });
  }

  /* =========================================================
     1) 3D-ГЛОБУС: города Европы и мира, светящиеся дуги «перелётов»
     ========================================================= */
  (function initGlobe() {
    const cv = $("#globe");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const DEG = Math.PI / 180;
    // [город, широта, долгота]; первый — «дом», отсюда летят дуги
    const CITIES = [
      ["Warsaw", 52.23, 21.01], ["Berlin", 52.52, 13.40], ["Paris", 48.86, 2.35], ["London", 51.51, -0.13],
      ["Madrid", 40.42, -3.70], ["Rome", 41.90, 12.50], ["Vienna", 48.21, 16.37], ["Prague", 50.08, 14.44],
      ["Amsterdam", 52.37, 4.90], ["Stockholm", 59.33, 18.07], ["Lisbon", 38.72, -9.14], ["Athens", 37.98, 23.73],
      ["Kyiv", 50.45, 30.52], ["Vilnius", 54.69, 25.28], ["Oslo", 59.91, 10.75], ["Dublin", 53.35, -6.26],
      ["New York", 40.71, -74.01], ["Toronto", 43.65, -79.38], ["Dubai", 25.20, 55.27]
    ];
    const vec = (lat, lon) => { const p = lat * DEG, l = lon * DEG; return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]; };
    const cityV = CITIES.map(c => vec(c[1], c[2]));
    // материки из точек: по широтам — участки суши (упрощённая карта мира)
    const LAND = [
      [80, [[-70, -20], [10, 30], [50, 100]]],
      [75, [[-120, -75], [-70, -20], [55, 62], [90, 110], [135, 145]]],
      [70, [[-165, -140], [-130, -70], [-55, -22], [18, 30], [40, 180]]],
      [65, [[-165, -140], [-140, -62], [-52, -38], [-24, -13], [12, 30], [25, 180]]],
      [60, [[-160, -140], [-135, -64], [-48, -42], [5, 30], [30, 165]]],
      [55, [[-130, -58], [-8, 0], [8, 140], [155, 162]]],
      [50, [[-127, -55], [-10, 1], [-2, 140]]],
      [45, [[-124, -65], [-1, 140], [140, 145]]],
      [40, [[-124, -74], [-9, 3], [9, 18], [20, 125], [126, 129], [139, 142]]],
      [35, [[-120, -77], [-6, 11], [26, 120], [132, 140]]],
      [30, [[-115, -80], [-10, 32], [35, 122]]],
      [25, [[-110, -98], [-15, 35], [37, 57], [60, 120]]],
      [20, [[-105, -87], [-84, -75], [-17, 38], [40, 58], [70, 88], [92, 110]]],
      [15, [[-92, -84], [-17, 42], [43, 52], [74, 80], [97, 109], [120, 124]]],
      [10, [[-85, -62], [-15, 45], [45, 51], [76, 80], [98, 107]]],
      [5, [[-77, -50], [-10, 42], [100, 104], [110, 118]]],
      [0, [[-80, -50], [9, 42], [98, 104], [109, 118], [120, 124]]],
      [-5, [[-80, -35], [12, 40], [105, 115], [132, 150]]],
      [-10, [[-77, -36], [13, 40], [130, 142]]],
      [-15, [[-75, -39], [12, 40], [44, 50], [124, 145]]],
      [-20, [[-70, -40], [13, 35], [44, 48], [114, 149]]],
      [-25, [[-70, -47], [15, 33], [113, 153]]],
      [-30, [[-71, -50], [17, 31], [115, 153]]],
      [-35, [[-72, -56], [18, 26], [115, 118], [135, 150]]],
      [-40, [[-73, -62], [172, 176]]],
      [-45, [[-75, -66], [167, 171]]],
      [-50, [[-75, -68]]],
      [-75, [[-180, 180]]]
    ];
    const small = innerWidth < 700;
    const land = [];
    const latStep = small ? 5 : 3.3, lonStep = small ? 4 : 3.2;
    LAND.forEach(([lat, ranges]) => {
      for (let dl = 0; dl < 5; dl += latStep) {
        const la = lat - dl;
        ranges.forEach(([a, b]) => { for (let lo = a; lo <= b; lo += lonStep / Math.max(.35, Math.cos(la * DEG))) land.push(vec(la, lo)); });
      }
    });

    // сетка из точек: меридианы и параллели
    const grid = [];
    for (let lon = -180; lon < 180; lon += 20) for (let lat = -80; lat <= 80; lat += 4) grid.push(vec(lat, lon));
    for (let lat = -60; lat <= 60; lat += 20) for (let lon = -180; lon < 180; lon += 4) grid.push(vec(lat, lon));

    let W = 0, R = 0, C = 0;
    let rot = -16 * DEG, tilt = 0.8, vel = 0.0035, idle = 0.0035, dragging = false, lastX = 0, lastY = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = cv.clientWidth || 400;
      cv.width = cv.height = Math.round(W * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      C = W / 2; R = W * 0.4;
    };
    resize();
    addEventListener("resize", resize);

    // поворот вокруг вертикали (rot) + наклон (tilt) → координаты на экране и глубина z
    const proj = (v, k = 1) => {
      const cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
      const x = v[0] * cr + v[2] * sr, z = -v[0] * sr + v[2] * cr, y = v[1];
      const y2 = y * ct - z * st, z2 = y * st + z * ct;
      return [C + R * k * x, C - R * k * y2, z2];
    };
    const slerp = (a, b, t) => {
      const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      const om = Math.acos(d);
      if (om < 1e-4) return a;
      const s = Math.sin(om), k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
      return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
    };
    const arcs = [], pings = [];
    let lastSpawn = 0;
    const spawn = (now) => {
      const i = 1 + Math.floor(Math.random() * (CITIES.length - 1));
      const a = cityV[0], b = cityV[i];
      const om = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
      arcs.push({ to: i, a, b, h: 0.06 + om * 0.22, t0: now });
    };
    const ARC_IN = 1400, ARC_OUT = 1200;

    const draw = (now) => {
      ctx.clearRect(0, 0, W, W);
      // атмосфера
      let g = ctx.createRadialGradient(C, C, R * .92, C, C, R * 1.22);
      g.addColorStop(0, "rgba(124,92,255,.42)"); g.addColorStop(.45, "rgba(92,255,200,.06)"); g.addColorStop(1, "rgba(124,92,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R * 1.22, 0, Math.PI * 2); ctx.fill();
      // шар
      g = ctx.createRadialGradient(C - R * .35, C - R * .4, R * .1, C, C, R);
      g.addColorStop(0, "#4a3bb8"); g.addColorStop(.55, "#1e1652"); g.addColorStop(1, "#0b0a1c");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fill();
      g = ctx.createRadialGradient(C + R * .5, C + R * .6, 0, C + R * .5, C + R * .6, R * .9);
      g.addColorStop(0, "rgba(255,107,203,.28)"); g.addColorStop(1, "rgba(255,107,203,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fill();
      // сетка из точек — только видимая сторона
      for (const v of grid) {
        const p = proj(v);
        if (p[2] <= 0) continue;
        const s = .7 + p[2] * .9;
        ctx.fillStyle = `rgba(124,156,255,${.06 + p[2] * .28})`;
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
      // материки
      for (const v of land) {
        const p = proj(v);
        if (p[2] <= 0) continue;
        const s = 1 + p[2] * 1.3;
        ctx.fillStyle = `rgba(${Math.round(92 + 92 * p[2])},255,${Math.round(200 - 108 * p[2])},${.18 + p[2] * .62})`;
        ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
      }
      // радужный ободок
      g = ctx.createLinearGradient(C - R, C - R, C + R, C + R);
      g.addColorStop(0, "#b8ff5c"); g.addColorStop(.35, "#5cffc8"); g.addColorStop(.7, "#7c5cff"); g.addColorStop(1, "#ff6bcb");
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.stroke();
      // блик
      ctx.fillStyle = "rgba(255,255,255,.07)";
      ctx.beginPath(); ctx.ellipse(C - R * .38, C - R * .42, R * .32, R * .17, -.6, 0, Math.PI * 2); ctx.fill();

      // дуги «перелётов» из дома в другие города
      if (!reduceMotion && now - lastSpawn > 650 && arcs.length < 6) { spawn(now); lastSpawn = now; }
      for (let i = arcs.length - 1; i >= 0; i--) {
        const A = arcs[i], age = now - A.t0;
        const head = Math.min(1, age / ARC_IN), tail = Math.max(0, (age - ARC_IN * .55) / ARC_OUT);
        if (tail >= 1) { arcs.splice(i, 1); continue; }
        if (head >= 1 && !A.pinged) { A.pinged = true; pings.push({ i: A.to, t0: now }); }
        const N = 36;
        let prev = null;
        for (let s = 0; s <= N; s++) {
          const t = tail + (head - tail) * s / N;
          const p = proj(slerp(A.a, A.b, t), 1 + A.h * Math.sin(Math.PI * t));
          const vis = p[2] > 0 || Math.hypot(p[0] - C, p[1] - C) > R;
          if (prev && vis && prev.vis) {
            const f = s / N;
            ctx.strokeStyle = `rgba(${Math.round(184 + 71 * t)},${Math.round(255 - 148 * t)},${Math.round(92 + 111 * t)},${.2 + .8 * f})`;
            ctx.lineWidth = .8 + 1.8 * f;
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p[0], p[1]); ctx.stroke();
          }
          prev = { x: p[0], y: p[1], vis };
          if (s === N && head < 1 && vis) {
            ctx.fillStyle = "rgba(184,255,92,.3)"; ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      // всплески при «прилёте»
      for (let i = pings.length - 1; i >= 0; i--) {
        const P = pings[i], pr = (now - P.t0) / 900;
        if (pr >= 1) { pings.splice(i, 1); continue; }
        const p = proj(cityV[P.i]);
        if (p[2] <= 0) continue;
        ctx.strokeStyle = `rgba(255,107,203,${1 - pr})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p[0], p[1], 3 + pr * 18, 0, Math.PI * 2); ctx.stroke();
      }
      // города
      const labels = [];
      ctx.textBaseline = "alphabetic";
      CITIES.forEach((c, i) => {
        const p = proj(cityV[i]);
        if (p[2] <= .02) return;
        const hub = i === 0, a = Math.min(1, p[2] * 1.6);
        ctx.fillStyle = hub ? `rgba(184,255,92,${.28 * a})` : `rgba(255,107,203,${.24 * a})`;
        ctx.beginPath(); ctx.arc(p[0], p[1], hub ? 9 : 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hub ? `rgba(184,255,92,${a})` : `rgba(255,255,255,${a})`;
        ctx.beginPath(); ctx.arc(p[0], p[1], hub ? 3.6 : 2.2, 0, Math.PI * 2); ctx.fill();
        if (hub) {
          const pr = (now % 2000) / 2000;
          ctx.strokeStyle = `rgba(184,255,92,${(1 - pr) * a})`; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(p[0], p[1], 4 + pr * 18, 0, Math.PI * 2); ctx.stroke();
        }
        if (p[2] > .45 && W > 340) {
          ctx.font = `${hub ? 700 : 600} ${hub ? 13 : 11}px Manrope, system-ui, sans-serif`;
          const w = ctx.measureText(c[0]).width, box = [p[0] + 6, p[1] - 18, p[0] + 10 + w, p[1] - 2];
          const hit = labels.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
          if (!hit) {
            labels.push(box);
            ctx.fillStyle = hub ? `rgba(184,255,92,${a})` : `rgba(242,242,245,${Math.min(1, (p[2] - .45) * 2.4)})`;
            ctx.fillText(c[0], p[0] + 7, p[1] - 6);
          }
        }
      });
    };

    // перетаскивание мышью или пальцем (по горизонтали — вращение, по вертикали — наклон)
    cv.addEventListener("pointerdown", e => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      cv.classList.add("grabbing");
    });
    cv.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      rot += dx * .006; vel = dx * .006;
      tilt = Math.min(1.15, Math.max(.15, tilt + dy * .004));
      if (reduceMotion) draw(performance.now());
    });
    const endDrag = () => { dragging = false; cv.classList.remove("grabbing"); };
    cv.addEventListener("pointerup", endDrag);
    cv.addEventListener("pointercancel", endDrag);

    draw(performance.now()); // первый кадр сразу — глобус никогда не бывает пустым
    if (reduceMotion) { idle = 0; vel = 0; return; }
    let running = false, raf = 0, last = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < (LITE.on ? 50 : 33)) return; // ~30 кадров/с (в лайте 20) — плавно и экономно
      last = now;
      if (!dragging) { rot += vel; vel += (idle - vel) * .03; }
      draw(now);
    };
    // рисуем только когда глобус виден на экране
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!en.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
    }).observe(cv);
  })();

  /* =========================================================
     2) СКРОЛЛ-ИСТОРИЯ «Как рождается сайт»
     ========================================================= */
  (function initStory() {
    const track = $(".story__track"), mock = $("#storyMock");
    if (!track || !mock) return;
    const steps = $$(".story__step"), bar = $("#storyBar");
    let stage = 0;

    /* ---- «Код»: живой набор кода, пока открыт шаг 3 ---- */
    const codeBox = mock.querySelector(".mk-code");
    const codeLines = () => {
      const T = (k) => t(k).replace(/<br>/g, " ").replace(/<[^>]+>/g, "");
      const g = (c) => (x) => [c, x];
      const tg = g("c-t"), at = g("c-a"), st = g("c-s"), tx = g(""), cm = g("c-c"), kw = g("c-k"), nm = g("c-n");
      const card = (k) => [tx("  "), tg("<article"), tx(" "), at("class"), tx("="), st('"card"'), tg(">"), tx(T(k)), tg("</article>")];
      return [
        [cm(`<!-- ${T("mkc.c1")} -->`)],
        [tg("<header"), tx(" "), at("class"), tx("="), st('"hero"'), tg(">")],
        [tx("  "), tg("<nav>")],
        [tx("    "), tg("<a"), tx(" "), at("class"), tx("="), st('"logo"'), tg(">"), tx("☕ Aroma"), tg("</a>")],
        [tx("    "), tg("<a"), tx(" "), at("href"), tx("="), st('"#menu"'), tg(">"), tx(T("mkf.menu")), tg("</a>")],
        [tx("  "), tg("</nav>")],
        [tx("  "), tg("<h1>"), tx(T("mkf.title")), tg("</h1>")],
        [tx("  "), tg("<a"), tx(" "), at("class"), tx("="), st('"btn"'), tg(">"), tx(T("mkf.cta")), tg("</a>")],
        [tg("</header>")],
        [],
        [cm(`<!-- ${T("mkc.c2")} -->`)],
        [tg("<section"), tx(" "), at("id"), tx("="), st('"menu"'), tg(">")],
        card("mkf.c1"), card("mkf.c2"), card("mkf.c3"),
        [tg("</section>")],
        [],
        [cm(`/* ${T("mkc.c3")} */`)],
        [at(".btn"), tx(" {")],
        [tx("  "), kw("background"), tx(": "), kw("linear-gradient"), tx("("), nm("135deg"), tx(", "), st("#f6c58c"), tx(", "), st("#e08a3c"), tx(");")],
        [tx("  "), kw("border-radius"), tx(": "), nm("100px"), tx(";")],
        [tx("  "), kw("padding"), tx(": "), nm("14px 28px"), tx(";")],
        [tx("}")],
        [],
        [cm(`// ${T("mkc.c4")}`)],
        [kw("const"), tx(" btn = document."), at("querySelector"), tx("("), st('".btn"'), tx(");")],
        [tx("btn."), at("addEventListener"), tx("("), st('"click"'), tx(", () => {")],
        [tx("  menu."), at("scrollIntoView"), tx("({ behavior: "), st('"smooth"'), tx(" });")],
        [tx("});")]
      ];
    };
    let codeN = 0, codeTimer = 0, codeTotal = 0;
    const renderCode = () => {
      const lines = codeLines();
      let left = codeN, html = "", caretDone = false;
      codeTotal = 0;
      lines.forEach(line => {
        const len = line.reduce((a, [, x]) => a + x.length, 0) + 1;   // +1 — перевод строки
        codeTotal += len;
        if (left <= 0) {
          if (!caretDone) { html += '<span><i class="mk-caret"></i></span>'; caretDone = true; }
          return;
        }
        let out = "";
        for (const [c, x] of line) {
          if (left <= 0) break;
          const part = x.slice(0, left); left -= part.length;
          out += c ? `<b class="${c}">${esc(part)}</b>` : esc(part);
        }
        const typingThis = left < 1 && !caretDone;
        if (typingThis) { out += '<i class="mk-caret"></i>'; caretDone = true; }
        left -= 1;
        html += `<span>${out || " "}</span>`;
      });
      if (!caretDone) html += '<span><i class="mk-caret"></i></span>';
      codeBox.innerHTML = html;
      codeBox.scrollTop = codeBox.scrollHeight;
    };
    // набор по реальному времени, ~70 символов в секунду
    let codeRaf = 0, codeT0 = 0, codePause = 0;
    const CPS = 70;
    function codeFrame() {
      const now = performance.now();
      codeRaf = setTimeout(codeFrame, 30);
      if (codePause) { if (now < codePause) return; codePause = 0; codeT0 = now; codeN = 0; }
      if (!codeT0) codeT0 = now;
      const n = Math.floor((now - codeT0) / 1000 * CPS);
      if (n === codeN) return;
      codeN = n;
      renderCode();
      if (codeN >= codeTotal) codePause = now + 2600;   // дописали — пауза и заново
    }
    function startCode() {
      if (!codeBox) return;
      stopCode();
      codeN = 0; codePause = 0; renderCode();
      if (reduceMotion) { codeN = codeTotal; renderCode(); return; }
      codeTimer = setTimeout(() => { codeT0 = 0; codeFrame(); }, 450);
    }
    function stopCode() { clearTimeout(codeTimer); clearTimeout(codeRaf); codeRaf = 0; }
    document.addEventListener("langchange", () => { if (stage === 3) renderCode(); });

    const phNum = $("#storyPhNum"), phCap = $("#storyPhCap");
    const setCap = () => {
      if (!phCap || !stage) return;
      phNum.textContent = "0" + stage;
      phCap.textContent = t("story.s" + stage + "t");
    };
    document.addEventListener("langchange", setCap);
    const setStage = (n) => {
      if (n === stage) return;
      stage = n;
      mock.dataset.stage = n;
      mock.classList.toggle("is-design", n >= 2);
      mock.classList.toggle("is-code", n === 3);
      if (n === 3) startCode(); else stopCode();
      mock.classList.toggle("is-live", n === 4);
      $$("[data-ph]").forEach(el => el.classList.toggle("is-on", Number(el.dataset.ph) === n));
      setCap();
      steps.forEach(s => {
        const k = Number(s.dataset.step);
        s.classList.toggle("is-active", k === n);
        s.classList.toggle("is-done", k < n);
      });
      if (n === 4 && fxBurst) {
        const cta = (mock.querySelector(".mkf-cta") || mock.querySelector(".mk-cta")).getBoundingClientRect();
        setTimeout(() => { const c = (mock.querySelector(".mkf-cta") || mock.querySelector(".mk-cta")).getBoundingClientRect(); fxBurst(c.left + c.width / 2, c.top + c.height / 2); }, 900);
      }
    };
    /* ---- автодемонстрация: шаги сменяют друг друга сами; наведёшь мышь — смотришь сам ---- */
    const DUR = [3300, 3800, 6200, 4800];             // сколько держится каждый шаг, мс
    let timer = 0, visible = false, held = false, resumeT = 0, inView = false, isOpen = false;
    const syncVisible = () => { visible = inView && isOpen; };
    const setBar = () => { bar.style.transform = `scaleX(${stage / 4})`; };
    const go = (n) => { setStage(n); setBar(); };
    const schedule = () => {
      clearTimeout(timer);
      if (!visible || held || reduceMotion) return;
      timer = setTimeout(() => { go(stage >= 4 ? 1 : stage + 1); schedule(); }, DUR[Math.max(0, stage - 1)]);
    };
    const hold = (on, delay = 0) => {                 // пауза на время наведения / нажатия
      clearTimeout(resumeT);
      if (on) { held = true; clearTimeout(timer); }
      else resumeT = setTimeout(() => { held = false; schedule(); }, delay);
    };
    go(1);                                            // начинаем с первого шага (раздел пока свёрнут)
    new IntersectionObserver(([en]) => {
      const was = visible;
      inView = en.isIntersecting; syncVisible();
      if (visible && !was) { if (stage !== 1 && !held) go(1); schedule(); }   // раздел показался — демонстрация с начала
      else if (!visible) clearTimeout(timer);
    }, { threshold: .25 }).observe(mock.closest(".story"));

    /* ---- раскрытие, как у портфолио. Вёрстка меняется сразу один раз, а плавно «рисуется» только обрезка (без пересчёта страницы каждый кадр) ---- */
    const stageEl = $("#storyStage"), bodyEl = $("#storyBody"), cover = $("#stCover"), closeBtn = $("#stClose");
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let busy = false, armTimer = 0, lastX = 0, lastY = 0, hoverArmed = false, openPos = null;
    const cardInset = (card, st, H) => {                // «окно» размером с карточку внутри раскрытого раздела
      const l = Math.max(0, card.left - st.left), r = Math.max(0, st.right - card.right);
      return `inset(0px ${r.toFixed(1)}px ${Math.max(0, H - card.height).toFixed(1)}px ${l.toFixed(1)}px round 24px)`;
    };
    const openStory = async (x, y) => {
      if (busy || isOpen) return;
      busy = true; clearTimeout(armTimer); cover.classList.remove("arming");
      const cr = cover.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      // красивая прокрутка: страница плавно подъезжает, карточка на миг «вздыбливается» в 3D
      scrollTo({ top: sr.top + scrollY - Math.max(60, (innerHeight - 700) / 2), behavior: reduceMotion ? "auto" : "smooth" });
      if (!reduceMotion) spinWin(cover, false, "translateX(-50%) ");   // карточка делает полный 3D-оборот
      stageEl.classList.remove("is-collapsed"); stageEl.classList.add("is-open");   // вёрстка сразу итоговая
      const H = stageEl.offsetHeight;
      isOpen = true; syncVisible(); go(1); openedAt = performance.now();
      openPos = hasMouse ? { x: x ?? 0, y: y ?? 0 } : null; hoverArmed = !hasMouse;   // наведение учитываем только после настоящего движения мыши
      schedule();                                       // демонстрация идёт сама, как только раздел открылся
      if (!reduceMotion) {
        // шаги плавно проявляются и чуть поднимаются (только прозрачность и сдвиг — видеокарта справляется без нагрузки на страницу)
        bodyEl.animate([{ opacity: 0, transform: "perspective(1500px) rotateY(-70deg) translateY(30px) scale(.94)" }, { opacity: 1, transform: "none" }],
          { duration: 1000, delay: 650, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
        // «портал»: светящееся кольцо расходится от места нажатия
        const ring = document.createElement("i");
        ring.className = "st-ring";
        ring.style.left = (x == null ? cr.left + cr.width / 2 - sr.left : x - sr.left) + "px";
        ring.style.top = (y == null ? cr.top + cr.height / 2 - sr.top : y - sr.top) + "px";
        stageEl.appendChild(ring);
        ring.animate([{ transform: "translate(-50%,-50%) scale(.15)", opacity: .95 }, { transform: "translate(-50%,-50%) scale(" + Math.max(8, innerWidth / 70) + ")", opacity: 0 }],
          { duration: 1100, delay: 200, easing: "cubic-bezier(.15,.7,.25,1)", fill: "both" }).finished.then(() => ring.remove(), () => ring.remove());
        setTimeout(() => { if (fxBurst) fxBurst(x == null ? cr.left + cr.width / 2 : x, y == null ? cr.top + cr.height / 2 : y); }, 380);
      }
      await wait(reduceMotion ? 50 : 1200);
      busy = false;
    };
    const closeStory = async () => {
      if (busy || !isOpen) return;
      busy = true; clearTimeout(timer); clearTimeout(resumeT); held = false;
      const cr = cover.getBoundingClientRect(), sr = stageEl.getBoundingClientRect(), H = stageEl.offsetHeight;
      cancelLeave();
      stageEl.classList.remove("is-open");              // карточка возвращается
      isOpen = false; syncVisible(); stopCode();
      if (!reduceMotion) {
        // шаги «затягиваются» обратно в карточку: уменьшаются и тают, кольцо сжимается к её центру
        const ring = document.createElement("i");
        ring.className = "st-ring";
        ring.style.left = (cr.left + cr.width / 2 - sr.left) + "px"; ring.style.top = (cr.top + cr.height / 2 - sr.top) + "px";
        stageEl.appendChild(ring);
        ring.animate([{ transform: "translate(-50%,-50%) scale(" + Math.max(8, innerWidth / 70) + ")", opacity: 0 }, { transform: "translate(-50%,-50%) scale(.2)", opacity: .9 }],
          { duration: 700, easing: "cubic-bezier(.6,0,.3,1)", fill: "both" }).finished.then(() => ring.remove(), () => ring.remove());
        const back = spinWin(cover, true, "translateX(-50%) ");       // карточка возвращается с оборотом в обратную сторону
        await bodyEl.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "perspective(1500px) rotateY(70deg) translateY(30px) scale(.94)" }],
          { duration: 650, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }).finished.catch(() => {});
        await back;
      }
      stageEl.classList.add("is-collapsed");
      bodyEl.getAnimations().forEach(an => an.cancel());
      const top = stageEl.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight - 200) scrollTo({ top: top + scrollY - 140, behavior: reduceMotion ? "auto" : "smooth" });
      busy = false;
    };
    cover.addEventListener("click", e => openStory(e.clientX, e.clientY));
    cover.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openStory(); } });
    closeBtn.addEventListener("click", closeStory);
    addEventListener("keydown", e => { if (e.key === "Escape" && isOpen && !$(".modal.open")) closeStory(); });
    /* --- сворачивание, когда курсор ушёл с раздела (полоска-таймер сверху, 1,2 с) --- */
    let leaveTimer = 0, openedAt = 0;
    function cancelLeave() { clearTimeout(leaveTimer); leaveTimer = 0; stageEl.classList.remove("leaving"); }
    const scheduleLeave = () => {
      if (leaveTimer || busy || !isOpen || !hoverArmed) return;
      if (performance.now() - openedAt < 1800) return;           // раздел только что открылся — даём время
      stageEl.classList.remove("leaving"); void stageEl.offsetWidth; stageEl.classList.add("leaving");
      leaveTimer = setTimeout(() => { leaveTimer = 0; stageEl.classList.remove("leaving"); closeStory(); }, 1200);
    };
    if (hasMouse) {
      document.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse" || !isOpen) return;
        const r = stageEl.getBoundingClientRect();
        if (e.clientY >= r.top && e.clientY <= r.bottom) cancelLeave(); else scheduleLeave();
      });
      document.addEventListener("pointerleave", () => scheduleLeave());       // курсор вышел за окно браузера
    }
    // мышь «включается» для наведения только после того, как её реально подвинули (иначе курсор, оставшийся на месте клика, сразу ставил бы демонстрацию на паузу)
    document.addEventListener("pointermove", e => {
      if (hoverArmed || e.pointerType !== "mouse" || !openPos) return;
      if (Math.hypot(e.clientX - openPos.x, e.clientY - openPos.y) > 14) hoverArmed = true;
    });
    // наведение с задержкой: кольцо заполняется, потом раскрывается само (как у портфолио)
    if (hasMouse) {
      cover.addEventListener("pointermove", e => { lastX = e.clientX; lastY = e.clientY; });
      cover.addEventListener("pointerenter", e => {
        if (busy || isOpen) return;
        lastX = e.clientX; lastY = e.clientY;
        cover.classList.add("arming");
        clearTimeout(armTimer);
        armTimer = setTimeout(() => openStory(lastX, lastY), 950);
      });
      cover.addEventListener("pointerleave", () => { clearTimeout(armTimer); cover.classList.remove("arming"); });
    }

    // наведение мыши на шаг — показываем его и стоим, пока мышь на нём; ушла — через 2 секунды продолжаем
    const list = $(".story__steps");
    steps.forEach(st => st.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse" || !hoverArmed) return;
      hold(true); go(Number(st.dataset.step));
    }));
    list.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && hoverArmed) hold(false, 2000); });
    mock.addEventListener("pointerenter", e => { if (e.pointerType === "mouse" && hoverArmed) hold(true); });
    mock.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && hoverArmed) hold(false, 2000); });
    // касание или клик по шагу (телефон, клавиатура) — показываем шаг и ждём дольше
    steps.forEach(st => st.addEventListener("click", () => { hold(true); go(Number(st.dataset.step)); hold(false, 9000); }));
    steps.forEach(st => { st.tabIndex = 0; st.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); st.click(); } }); });
  })();

  /* ---------- «Ваш проект»: свёрнут в карточку, раскрывается так же, как «Процесс» ---------- */
  (function initCalcFold() {
    const sec = $("#calc"), stageEl = $("#calcStage"), bodyEl = $("#calcBody"), cover = $("#calcCover"), closeBtn = $("#calcClose");
    if (!stageEl || !cover) return;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let busy = false, isOpen = false;
    const ringAt = (x, y, from, to, dur, easing) => {
      const ring = document.createElement("i");
      ring.className = "st-ring"; ring.style.left = x + "px"; ring.style.top = y + "px";
      stageEl.appendChild(ring);
      ring.animate([{ transform: `translate(-50%,-50%) scale(${from})`, opacity: from < 1 ? .95 : 0 }, { transform: `translate(-50%,-50%) scale(${to})`, opacity: to < 1 ? .9 : 0 }],
        { duration: dur, delay: from < 1 ? 200 : 0, easing, fill: "both" }).finished.then(() => ring.remove(), () => ring.remove());
    };
    const open = async (x, y, scroll = true) => {
      if (busy || isOpen) return;
      busy = true;
      const cr = cover.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      if (scroll) scrollTo({ top: sr.top + scrollY - 80, behavior: reduceMotion ? "auto" : "smooth" });
      if (!reduceMotion) spinWin(cover, false, "translateX(-50%) ");
      stageEl.classList.remove("is-collapsed"); stageEl.classList.add("is-open"); sec.classList.remove("calc--collapsed");
      isOpen = true;
      if (!reduceMotion) {
        bodyEl.animate([{ opacity: 0, transform: "perspective(1500px) rotateY(-70deg) translateY(30px) scale(.94)" }, { opacity: 1, transform: "none" }],
          { duration: 1000, delay: 650, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
        const cx = x == null ? cr.left + cr.width / 2 : x, cy = y == null ? cr.top + cr.height / 2 : y;
        ringAt(cx - sr.left, cy - sr.top, .15, Math.max(8, innerWidth / 70), 1100, "cubic-bezier(.15,.7,.25,1)");
        setTimeout(() => { if (fxBurst) fxBurst(cx, cy); }, 380);
      }
      await wait(reduceMotion ? 50 : 1200);
      busy = false;
    };
    const close = async () => {
      if (busy || !isOpen) return;
      busy = true;
      const cr = cover.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      stageEl.classList.remove("is-open"); isOpen = false;
      if (!reduceMotion) {
        ringAt(cr.left + cr.width / 2 - sr.left, cr.top + cr.height / 2 - sr.top, Math.max(8, innerWidth / 70), .2, 700, "cubic-bezier(.6,0,.3,1)");
        const back = spinWin(cover, true, "translateX(-50%) ");
        await bodyEl.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "perspective(1500px) rotateY(70deg) translateY(30px) scale(.94)" }],
          { duration: 650, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }).finished.catch(() => {});
        await back;
      }
      stageEl.classList.add("is-collapsed"); sec.classList.add("calc--collapsed");
      bodyEl.getAnimations().forEach(an => an.cancel());
      const top = stageEl.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight - 200) scrollTo({ top: top + scrollY - 140, behavior: reduceMotion ? "auto" : "smooth" });
      busy = false;
    };
    cover.addEventListener("click", e => open(e.clientX, e.clientY));
    cover.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    closeBtn.addEventListener("click", close);
    addEventListener("keydown", e => { if (e.key === "Escape" && isOpen && !$(".modal.open")) close(); });
    // пункт меню «Стоимость» и ссылки #calc — сразу открывают конструктор
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href="#calc"]');
      if (!a) return;
      e.preventDefault(); open(null, null, true);
    });
    if (location.hash === "#calc") open(null, null, true);
  })();

  /* =========================================================
     3) КОНСТРУКТОР ПРОЕКТА — без цен: срок, масштаб и бриф
     ========================================================= */
  (function initCalc() {
    const root = $("#calc");
    if (!root) return;
    /* ======== Сроки (в днях) — меняйте здесь. Цены на сайте не показываются ======== */
    const PLAN = {
      types: {
        landing:  { pages: 1,  days: 5,  icon: "🚀" },
        business: { pages: 5,  days: 8,  icon: "💼" },
        corp:     { pages: 10, days: 14, icon: "🏢" },
        shop:     { pages: 10, days: 21, icon: "🛒" },
        tool:     { pages: 1,  days: 10, icon: "🧮" }
      },
      extraPageDays: .5, extraLangDays: 1,
      features: { form: 1, calc: 2, sheets: 2, pay: 2, blog: 2, seo: 1, wow: 2, support: 0 }, // дни
      urgentDays: .7
    };
    const st = { type: "landing", pages: PLAN.types.landing.pages, langs: 1, feats: new Set(), urgent: false };
    const typesBox = $("#calcTypes"), featsBox = $("#calcFeats"), pagesEl = $("#calcPages"), langsEl = $("#calcLangs"), urgentEl = $("#calcUrgent");
    const priceBox = root.querySelector(".calc__price"), totalEl = $("#calcTotal");
    const fill = (el) => el.style.setProperty("--p", `${((el.value - el.min) / (el.max - el.min)) * 100}%`);

    const buildUI = () => {
      typesBox.innerHTML = Object.entries(PLAN.types).map(([k, v]) => `
        <button type="button" class="calc__type${k === st.type ? " active" : ""}" data-type="${k}">
          <span class="calc__ico">${v.icon}</span><b>${esc(t("calc.t." + k))}</b><small>${esc(t("calc.ts." + k))}</small>
        </button>`).join("");
      featsBox.innerHTML = Object.keys(PLAN.features).map(k => `
        <label class="calc__feat${st.feats.has(k) ? " on" : ""}"><input type="checkbox" data-feat="${k}"${st.feats.has(k) ? " checked" : ""}>
          <span>${esc(t("calc.f." + k))}</span></label>`).join("");
    };

    const compute = () => {
      const T = PLAN.types[st.type];
      let days = T.days + Math.max(0, st.pages - T.pages) * PLAN.extraPageDays + (st.langs - 1) * PLAN.extraLangDays;
      st.feats.forEach(k => { days += PLAN.features[k]; });
      const base = days;
      if (st.urgent) days *= PLAN.urgentDays;
      const level = base <= 10 ? 1 : base <= 20 ? 2 : 3;
      return { days: Math.max(2, Math.ceil(days)), level, meter: Math.min(100, Math.round(base / 36 * 100)) };
    };

    let shown = 0, animRaf = 0, safety = 0;
    let showCost = () => {};                             // цена в калькуляторе — функция задаётся ниже, вместе с ценами
    const render = () => {
      const r = compute();
      $("#calcPagesOut").textContent = st.pages;
      $("#calcLangsOut").textContent = st.langs;
      $("#calcDayWord").textContent = I18N.plural("calc.dayWord", r.days).replace(/^\d+\s*/, "");
      $("#calcLevel").textContent = t("calc.lv" + r.level);
      $("#calcMeter").style.width = `${Math.max(8, r.meter)}%`;
      const items = [t("calc.t." + st.type), t("calc.sumPages", { n: st.pages }), t("calc.sumLangs", { n: st.langs }),
        ...[...st.feats].map(k => t("calc.f." + k)), ...(st.urgent ? [t("calc.sumUrgent")] : [])];
      $("#calcBreak").innerHTML = items.map(x => `<li>${esc(x)}</li>`).join("");
      // бегущие цифры
      cancelAnimationFrame(animRaf); clearTimeout(safety);
      const from = shown, to = r.days, t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / 500)), e = 1 - Math.pow(1 - k, 3);
        shown = Math.round(from + (to - from) * e);
        totalEl.textContent = shown;
        if (k < 1) animRaf = requestAnimationFrame(step);
      };
      animRaf = requestAnimationFrame(step);
      safety = setTimeout(() => { cancelAnimationFrame(animRaf); shown = to; totalEl.textContent = to; }, 600);
      priceBox.classList.remove("bump"); void priceBox.offsetWidth; priceBox.classList.add("bump");
      showCost();
    };

    typesBox.addEventListener("click", e => {
      const b = e.target.closest("[data-type]");
      if (!b) return;
      st.type = b.dataset.type;
      st.pages = PLAN.types[st.type].pages;
      pagesEl.value = st.pages; fill(pagesEl);
      buildUI(); render();
    });
    featsBox.addEventListener("change", e => {
      const k = e.target.dataset.feat;
      if (!k) return;
      if (e.target.checked) st.feats.add(k); else st.feats.delete(k);
      e.target.closest(".calc__feat").classList.toggle("on", e.target.checked);
      render();
    });
    pagesEl.addEventListener("input", () => { st.pages = Number(pagesEl.value); fill(pagesEl); render(); });
    langsEl.addEventListener("input", () => { st.langs = Number(langsEl.value); fill(langsEl); render(); });
    urgentEl.addEventListener("change", () => { st.urgent = urgentEl.checked; render(); });

    let trackSend = () => {};
    const message = () => {
      const r = compute();
      const feats = [...st.feats].map(k => t("calc.f." + k)).join(", ") || t("calc.none");
      return t("calc.msg", { type: t("calc.t." + st.type), pages: st.pages, langs: st.langs, features: feats, urgent: st.urgent ? t("calc.urgentMsg") : "", days: r.days });
    };
    root.querySelector("[data-order-calc]")?.addEventListener("click", () => {
      trackSend("form");
      if (window.WWInquiry) WWInquiry.open(`${WWInquiry.calcIntro()}
${message()}`);
    });
    root.querySelector(".calc__send").addEventListener("click", async e => {
      const b = e.target.closest("[data-send]");
      if (!b) return;
      const msg = message();
      trackSend(b.dataset.send);
      if (b.dataset.send === "wa") window.open(`https://wa.me/48786946055?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      else if (b.dataset.send === "tg") { await copyText(msg); window.open("https://t.me/+48786946055", "_blank", "noopener"); showToast(t("calc.tgCopied")); }
      else if (b.dataset.send === "vb") { await copyText(msg); showToast(t("calc.vbCopied")); location.href = "viber://chat?number=%2B380679462344"; }
      else { mailBody = msg; openModal($("#mailModal")); }
    });

    /* ======== ЦЕНЫ — показываются в отдельном окне ========
       Базовые цены в евро. Злотые и доллары считаются по курсу ниже и округляются до «красивых» сумм.
       Курс обновляется сам (злотые — Нацбанк Польши, доллары — ЕЦБ); значения ниже — запасные, если нет связи. */
    const PRICE = {
      types: { landing: 250, business: 500, corp: 1000, shop: 1600, tool: 700 },
      extraPage: 40, extraLang: 100,
      features: { form: 80, calc: 250, sheets: 150, pay: 200, blog: 150, seo: 120, wow: 200, support: null }, // null — по договорённости
      urgent: .3                                                   // срочно: +30%
    };
    const CUR = {
      EUR: { rate: 1,    round: 10 },   // 1 € = 1 €
      PLN: { rate: 4.25, round: 50 },   // 1 € = 4,25 zł
      USD: { rate: 1.15, round: 10 }    // 1 € = 1,15 $
    };
    // цены и курс из кабинета (если сервер недоступен — остаются значения выше)
    // без сервера (GitHub Pages): цены из data/prices.json, курс ЕЦБ — напрямую (не чаще раза в час)
    let fxCache = null, fxTime = 0, fxDate = "";            // fxDate — дата курса ЕЦБ (ГГГГ-ММ-ДД), видна в окне цен
    const loadFx = () => {
      if (!fxCache || Date.now() - fxTime > 3600e3) {
        fxTime = Date.now();
        fxCache = fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=PLN,USD").then(r => r.ok ? r.json() : null).catch(() => null);
      }
      return fxCache;
    };
    // злотые — курс Нацбанка Польши (таблица A), доллары — ЕЦБ; нет связи с НБП — злотые тоже по ЕЦБ
    let nbpCache = null, nbpTime = 0, plnDate = "", plnSrc = "ecb";
    const loadNbp = () => {
      if (!nbpCache || Date.now() - nbpTime > 3600e3) {
        nbpTime = Date.now();
        nbpCache = fetch("https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json").then(r => r.ok ? r.json() : null)
          .then(d => { const x = d && d.rates && d.rates[0]; return x && x.mid > 0.5 && x.mid < 50 ? { PLN: x.mid, date: x.effectiveDate } : null; }).catch(() => null);
      }
      return nbpCache;
    };
    const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);
    const dmy = (d) => d.split("-").reverse().join(".");
    const rateSrc = (c) => c === "PLN" && plnSrc === "nbp" ? t("pr.rateNbp") : t("pr.rateSrc");
    const rateDate = (c) => c === "PLN" ? plnDate : fxDate;
    const loadStatic = () => Promise.all([
      fetch("/data/prices.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
      loadFx(), loadNbp()
    ]).then(([p, fx, nbp]) => {
      const usd = fx && fx.rates && fx.rates.USD, pln = nbp ? nbp.PLN : fx && fx.rates && fx.rates.PLN;
      const live = pln && usd ? { PLN: pln, USD: usd } : null;
      if (live) { fxDate = fx.date || ""; plnSrc = nbp ? "nbp" : "ecb"; plnDate = nbp ? nbp.date : fxDate; }
      if (p && p.types) return live ? { ...p, rates: live } : p;
      if (live) { CUR.PLN.rate = live.PLN; CUR.USD.rate = live.USD; if (priceModal.classList.contains("open")) renderPrice(); }
      return null;
    });
    const loadPrices = () => fetch("/api/prices", { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject()).catch(loadStatic).then(p => {
      if (!p || !p.types) return;
      Object.assign(PRICE.types, p.types);
      PRICE.extraPage = p.extraPage; PRICE.extraLang = p.extraLang;
      Object.assign(PRICE.features, p.features);
      PRICE.urgent = (Number(p.urgent) || 0) / 100;
      if (p.rates) { CUR.PLN.rate = p.rates.PLN; CUR.USD.rate = p.rates.USD; }
      if (p.ratesDate) fxDate = p.ratesDate;
      // старый сервер (до перехода на НБП) отдаёт только курс ЕЦБ — тогда и злотые подписываем как ЕЦБ
      if (p.ratesPlnSource) { plnSrc = p.ratesPlnSource; plnDate = p.ratesPlnDate || p.ratesDate || ""; }
      else if (p.ratesDate) { plnSrc = "ecb"; plnDate = p.ratesDate; }
      if (priceModal.classList.contains("open")) renderPrice();
      showCost();
    }).catch(() => {});
    // новые цены из кабинета видны сразу: при открытии окна, при возврате на вкладку и раз в 30 секунд
    setTimeout(loadPrices, 0);
    setInterval(() => { if (!document.hidden) loadPrices(); }, 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) loadPrices(); });
    const priceModal = $("#priceModal");
    // валюта по языку: польский — злотые, остальные — евро. Вручную выбранная валюта помнится только для того же языка
    const langCur = () => I18N.lang === "pl" ? "PLN" : "EUR";
    let cur = (() => { try { return localStorage.getItem("ww_cur_lang") === I18N.lang ? localStorage.getItem("ww_cur") : null; } catch (e) { return null; } })();
    if (!CUR[cur]) cur = langCur();
    const conv = (eur) => Math.round(eur * CUR[cur].rate / CUR[cur].round) * CUR[cur].round;
    const money = (v) => new Intl.NumberFormat(I18N.lang, { style: "currency", currency: cur, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0, useGrouping: false }).format(v);
    const quote = () => {
      const T = PLAN.types[st.type], lines = [];
      lines.push([t("calc.t." + st.type), conv(PRICE.types[st.type])]);
      const exP = Math.max(0, st.pages - T.pages), exL = st.langs - 1;
      if (exP) lines.push([t("pr.pages", { n: exP }), conv(exP * PRICE.extraPage)]);
      if (exL) lines.push([t("pr.langs", { n: exL }), conv(exL * PRICE.extraLang)]);
      st.feats.forEach(k => lines.push([t("calc.f." + k), PRICE.features[k] == null ? null : conv(PRICE.features[k])]));
      let sum = lines.reduce((a, l) => a + (l[1] || 0), 0);
      if (st.urgent) { const u = Math.round(sum * PRICE.urgent / CUR[cur].round) * CUR[cur].round; lines.push([`${t("pr.urgent")} (+${Math.round(PRICE.urgent * 100)}%)`, u]); sum += u; }
      return { lines, sum };
    };
    const renderPrice = () => {
      $$("[data-cur]", priceModal).forEach(b => b.classList.toggle("active", b.dataset.cur === cur));
      const q = quote();
      $("#priceTotal").textContent = money(q.sum);
      $("#priceLines").innerHTML = q.lines.map(([n, v]) =>
        `<li><span>${esc(n)}</span><b>${v == null ? esc(t("pr.support")) : (q.lines[0][0] === n ? "" : "+") + money(v)}</b></li>`).join("");
      const typeRows = Object.keys(PRICE.types).map(k => `<li><span>${PLAN.types[k].icon} ${esc(t("calc.t." + k))}</span><b>${esc(t("pr.from"))} ${money(conv(PRICE.types[k]))}</b></li>`);
      const extraRows = [
        `<li><span>${esc(t("pr.extraPage"))}</span><b>+${money(conv(PRICE.extraPage))}</b></li>`,
        `<li><span>${esc(t("pr.extraLang"))}</span><b>+${money(conv(PRICE.extraLang))}</b></li>`,
        ...Object.entries(PRICE.features).map(([k, v]) => `<li><span>${esc(t("calc.f." + k))}</span><b>${v == null ? esc(t("pr.support")) : "+" + money(conv(v))}</b></li>`),
        `<li><span>${esc(t("pr.urgent"))}</span><b>+${Math.round(PRICE.urgent * 100)}%</b></li>`
      ];
      $("#priceList").innerHTML = `<ul>${typeRows.join("")}</ul><ul>${extraRows.join("")}</ul>`;
      const r = (c) => new Intl.NumberFormat(I18N.lang, { style: "currency", currency: c, currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(CUR[c].rate);
      const when = (c) => dateOk(rateDate(c)) ? ` (${rateSrc(c)}, ${dmy(rateDate(c))})` : "";
      $("#priceNote").textContent = t("pr.note", { rates: `1 € = ${r("PLN")}${when("PLN")} · 1 € = ${r("USD")}${when("USD")}` });
    };
    // в кабинет уходит только выбор в конструкторе — без имени, телефона и IP
    const track = (kind, channel = "") => {
      try {
        const q = quote();
        fetch("/api/leads", {
          method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
          body: JSON.stringify({ kind, channel, type: st.type, pages: st.pages, langs: st.langs, feats: [...st.feats],
            urgent: st.urgent, days: compute().days, price: q.sum, currency: cur, lang: I18N.lang })
        }).catch(() => {});
      } catch (e) {}
    };
    trackSend = (ch) => track("send", ch);

    // цена сразу видна в калькуляторе и меняется при любом выборе; валюта — переключателем рядом
    const costEl = $("#calcCost"), costBox = root.querySelector(".calc__cost"), curBox = $("#calcCur");
    let costShown = null;
    // раздел «Услуги и цены»: цены «от» и сроки (в HTML их подставляет tools/build_pages.py; здесь — актуальные цены и валюта)
    const renderSvc = () => {
    };
    // реальный курс под ценой: выбрана zł — 1 € = … zł, $ — 1 € = … $, € — оба курса; плюс дата курса ЕЦБ (показывается, когда курс получен)
    const rateEl = $("#calcRate");
    const renderRate = () => {
      if (!rateEl) return;
      const list = cur === "EUR" ? ["PLN", "USD"] : [cur];
      if (!list.every(c => dateOk(rateDate(c)))) { rateEl.hidden = true; return; }
      const f = (c) => new Intl.NumberFormat(I18N.lang, { style: "currency", currency: c, currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(CUR[c].rate);
      const same = list.every(c => rateDate(c) === rateDate(list[0]));
      const when = same ? `${dmy(rateDate(list[0]))} (${list.map(rateSrc).join(" · ")})` : list.map(c => `${dmy(rateDate(c))} (${rateSrc(c)})`).join(" · ");
      rateEl.innerHTML = `<span>💱 ${esc(t("pr.rate"))}: ${list.map(c => `1 € = ${esc(f(c))}`).join(" · ")}</span>` +
        `<span>🕒 ${esc(t("pr.rateUpd"))}: ${esc(when)}</span>`;
      rateEl.hidden = false;
    };
    // обложка раздела «Ваш проект»: по очереди показывает реальные цены «от» на все типы сайтов — чтобы было понятно, что внутри считается цена
    const tickEl = $("#cxTick");
    let tickI = 0, tickKey = "", tickTimer = 0;
    const paintTick = (anim) => {
      if (!tickEl) return;
      const k = Object.keys(PRICE.types)[tickI];
      tickEl.querySelector(".cx-tick__ico").textContent = PLAN.types[k].icon;
      tickEl.querySelector(".cx-tick__name").textContent = t("calc.t." + k);
      tickEl.querySelector(".cx-tick__price").textContent = `${t("pr.from")} ${money(conv(PRICE.types[k]))}`;
      if (anim) { tickEl.classList.remove("swap"); void tickEl.offsetWidth; tickEl.classList.add("swap"); }
    };
    const renderTick = () => {
      if (!tickEl) return;
      const key = I18N.lang + cur; if (key === tickKey) return; tickKey = key;
      paintTick(false);
      if (!tickTimer && !reduceMotion) tickTimer = setInterval(() => { if (document.hidden) return; tickI = (tickI + 1) % Object.keys(PRICE.types).length; paintTick(true); }, 2400);
    };
    // плавающая полоска с ценой: пока вы выбираете в конструкторе и панель с ценой ушла за экран (на телефоне она внизу) — цена и срок всегда перед глазами
    const dock = document.createElement("div");
    dock.className = "calc-dock"; dock.setAttribute("aria-live", "polite"); dock.hidden = true;
    dock.innerHTML = '<div class="calc-dock__sum"><small>≈</small><b data-dk-cost></b></div><span class="calc-dock__days" data-dk-days></span><button type="button" class="calc-dock__go" data-dk-go></button>';
    document.body.appendChild(dock);
    dock.querySelector("[data-dk-go]").addEventListener("click", () => root.querySelector("[data-order-calc]")?.click());
    let dockGrid = false, dockCost = false;
    const dockShow = () => { const on = dockGrid && !dockCost; if (on && dock.hidden) { dock.hidden = false; void dock.offsetWidth; } dock.classList.toggle("is-on", on); if (!on) setTimeout(() => { if (!dock.classList.contains("is-on")) dock.hidden = true; }, 350); };
    const updateDock = () => {
      dock.querySelector("[data-dk-cost]").textContent = money(quote().sum);
      dock.querySelector("[data-dk-days]").textContent = (() => { const d = compute().days; return "~ " + d + " " + I18N.plural("calc.dayWord", d).replace(/^\d+\s*/, ""); })();
      dock.querySelector("[data-dk-go]").textContent = t("inquiry_open");
    };
    if ("IntersectionObserver" in window) {
      // конструктор на экране — полоска нужна; основная цена (большая сумма) целиком видна выше полоски — полоска уходит
      const ioG = new IntersectionObserver(es => es.forEach(e => { dockGrid = e.isIntersecting; dockShow(); }), { threshold: 0.05 });
      const ioC = new IntersectionObserver(es => es.forEach(e => { dockCost = e.isIntersecting && e.intersectionRatio >= 0.85; dockShow(); }),
        { threshold: [0, .25, .5, .7, .85, 1], rootMargin: "0px 0px -84px 0px" });
      ioG.observe(root.querySelector(".calc__grid")); ioC.observe(root.querySelector(".calc__cost-sum"));
    }
    showCost = () => {
      updateDock();
      renderTick();
      renderSvc();
      renderRate();
      if (!costEl) return;
      $$("[data-ccur]", curBox).forEach(b => b.classList.toggle("active", b.dataset.ccur === cur));
      const txt = money(quote().sum);
      if (txt === costShown) return;
      costShown = txt; costEl.textContent = txt;
      costBox.classList.remove("bump"); void costBox.offsetWidth; costBox.classList.add("bump");
    };
    const setCur = (c) => {
      cur = c;
      try { localStorage.setItem("ww_cur", cur); localStorage.setItem("ww_cur_lang", I18N.lang); } catch (err) {}
      showCost();
      if (priceModal.classList.contains("open")) renderPrice();
    };
    if (curBox) curBox.addEventListener("click", e => { const b = e.target.closest("[data-ccur]"); if (b) setCur(b.dataset.ccur); });
    $("#priceBtn").addEventListener("click", () => { renderPrice(); openModal(priceModal); loadPrices().then(() => track("price")); });
    $("#priceCur").addEventListener("click", e => {
      const b = e.target.closest("[data-cur]");
      if (!b) return;
      setCur(b.dataset.cur);
    });
    $("#priceSend").addEventListener("click", () => {
      const msg = message() + "\n" + t("pr.msg", { price: money(quote().sum) });
      track("send", "price_wa");
      window.open(`https://wa.me/48786946055?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });

    pagesEl.value = st.pages; fill(pagesEl); fill(langsEl);
    buildUI(); render();
    document.addEventListener("langchange", () => {
      cur = langCur();                                    // сменили язык — валюта по языку (pl → zł, иначе €)
      try { localStorage.removeItem("ww_cur"); localStorage.removeItem("ww_cur_lang"); } catch (err) {}
      costShown = null;
      buildUI(); render(); showCost(); if (priceModal.classList.contains("open")) renderPrice();
    });
  })();

  /* =========================================================
     4) 3D-ГАЛЕРЕЯ ПРОЕКТОВ
     ========================================================= */
  (function initGallery() {
    const stage = $("#g3dStage");
    if (!stage) return;
    const DEMO = "https://vpauk81.github.io/WEBWORKS/demos/";
    // img — путь к скриншоту проекта (например "/images/projects/autoservice.jpg?v=3"); пусто — анимированная иллюстрация
    const P = [
      { key: "esp32", name: "ESP32 Firmware Studio", url: "https://arduino-esp.netlify.app/", langs: ["ru", "pl", "en", "de"], g: ["#0b3b37", "#3ee6b4"], live: true, img: "/images/projects/arduino-mega.jpg", pos: "45% 55%" },
      { key: "aureliq", name: "AURELIQ", url: DEMO + "aureliq/index.html", g: ["#2a1230", "#e8b57a"], img: "/images/projects/aureliq.jpg", pos: "60% 55%", frame: true },
      { key: "autoservice", name: "AutoService", url: DEMO + "autoservice/index.html", g: ["#0f2a6b", "#38bdf8"], img: "/images/projects/autoservice.jpg?v=3", pos: "50% 40%" },
      { key: "barbershop", name: "Crown & Blade", url: DEMO + "barbershop/index.html", g: ["#2e1d0c", "#f59e0b"], img: "/images/projects/barbershop.jpg?v=2", pos: "50% 55%" },
      { key: "electronics", name: "VoltForge", url: DEMO + "electronics/index.html", g: ["#24205e", "#a78bfa"], img: "/images/projects/electronics.jpg?v=2", pos: "50% 50%" },
      { key: "business", name: "OrderFlow", url: DEMO + "business-tools/index.html", g: ["#123d22", "#a3e635"], img: "/images/projects/business.jpg?v=2", pos: "50% 55%" },
      { key: "forms", name: "ClearForm", url: DEMO + "contact-forms/index.html", g: ["#0c3b4d", "#67e8f9"], img: "/images/projects/forms.jpg?v=2", pos: "50% 40%" },
      { key: "beauty", name: "Bloom", url: DEMO + "women/index.html", g: ["#5a1159", "#ff6bcb"], img: "/images/projects/beauty.jpg?v=2", pos: "40% 35%" }
    ];

    /* ---------- анимированные SVG-иллюстрации ---------- */
    const ART = {
      esp32: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <linearGradient id="eB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f7a6b"/><stop offset="1" stop-color="#0a3a33"/></linearGradient>
          <linearGradient id="eC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4256"/><stop offset=".5" stop-color="#151a26"/><stop offset="1" stop-color="#0a0d14"/></linearGradient>
          <linearGradient id="eG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#d4a017"/></linearGradient>
        </defs>
        <g class="g3i-wifi" fill="none" stroke="#5cffc8" stroke-linecap="round" stroke-width="4">
          <path class="w1" d="M52 30a11 11 0 0 1 16 0"/><path class="w2" d="M45 23a21 21 0 0 1 30 0"/><path class="w3" d="M38 16a31 31 0 0 1 44 0"/>
        </g>
        <ellipse cx="60" cy="108" rx="40" ry="5" fill="#000" opacity=".35"/>
        <g class="g3i-bob">
          <rect x="24" y="40" width="72" height="60" rx="7" fill="url(#eB)" stroke="#5cffc8" stroke-opacity=".35"/>
          <g fill="url(#eG)">${[0,1,2,3,4,5,6].map(i => `<rect x="19" y="${46 + i * 7.5}" width="7" height="3.5" rx="1"/><rect x="94" y="${46 + i * 7.5}" width="7" height="3.5" rx="1"/>`).join("")}</g>
          <path d="M32 50h8v-5h8v5h8v-5h8v5h8v-5h8v5" fill="none" stroke="url(#eG)" stroke-width="2.6" stroke-linejoin="round"/>
          <rect x="40" y="58" width="40" height="32" rx="4" fill="url(#eC)" stroke="#8a93a8" stroke-opacity=".6"/>
          <path d="M44 62h18" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>
          <text x="60" y="79" text-anchor="middle" font-family="monospace" font-size="8" font-weight="700" fill="#5cffc8" opacity=".9">ESP32</text>
          <path class="g3i-trace" d="M30 92h10M80 92h10M60 90v6" stroke="#5cffc8" stroke-width="1.6" stroke-linecap="round"/>
          <circle class="g3i-led" cx="88" cy="56" r="3" fill="#5cffc8"/>
        </g>
      </svg>`,
      autoservice: `<svg viewBox="0 0 160 110" class="g3i g3i--wide">
        <defs>
          <linearGradient id="cB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93e0ff"/><stop offset=".38" stop-color="#2f7cf6"/><stop offset=".75" stop-color="#1d3fa8"/><stop offset="1" stop-color="#132a6b"/></linearGradient>
          <linearGradient id="cG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f6ff"/><stop offset=".45" stop-color="#7cc4ec"/><stop offset="1" stop-color="#0b3a5c"/></linearGradient>
          <radialGradient id="cR"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#b8c3d1"/><stop offset="1" stop-color="#4a5568"/></radialGradient>
          <radialGradient id="cL"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="g3i-speed" stroke="#fff" stroke-linecap="round"><path d="M2 46h20" stroke-width="3"/><path d="M8 58h14" stroke-width="2.5"/><path d="M0 70h18" stroke-width="2"/></g>
        <ellipse cx="84" cy="96" rx="64" ry="6" fill="#000" opacity=".4"/>
        <g class="g3i-body">
          <path d="M22 76c0-10 6-15 17-17l17-15c6-5 13-7 23-7h22c11 0 18 4 25 11l9 9c13 2 19 7 19 15v6c0 3-2 5-5 5H27c-3 0-5-3-5-7z" fill="url(#cB)"/>
          <path d="M60 58l11-12c3-3 6-4 11-4h7v16z" fill="url(#cG)"/>
          <path d="M94 42h9c7 0 12 3 17 8l7 8H94z" fill="url(#cG)"/>
          <path d="M44 56q42-9 92 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
          <path d="M30 70h124" stroke="#cfe6ff" stroke-opacity=".4" stroke-width="1.4"/>
          <rect x="98" y="62" width="10" height="2.6" rx="1.3" fill="#e0efff"/>
          <rect x="70" y="62" width="10" height="2.6" rx="1.3" fill="#e0efff"/>
          <path d="M150 68c3 0 5 1 5 3h-9z" fill="#fff8d6"/>
          <circle class="g3i-glow" cx="158" cy="69" r="16" fill="url(#cL)"/>
          <rect x="22" y="68" width="5" height="6" rx="1.5" fill="#ff5a6e"/>
          <circle cx="50" cy="84" r="16" fill="#0c1430"/><circle cx="128" cy="84" r="16" fill="#0c1430"/>
        </g>
        ${[50, 128].map(x => `<g transform="translate(${x} 85)"><g class="g3i-wheel"><circle r="13.5" fill="#12151c"/><circle r="12" fill="none" stroke="#2b303b" stroke-width="2"/><circle r="8.5" fill="url(#cR)"/><g stroke="#56607a" stroke-width="2.2" stroke-linecap="round"><path d="M0-8V8M-8 0H8M-5.7-5.7l11.4 11.4M5.7-5.7L-5.7 5.7"/></g><circle r="2.6" fill="#2a2f3a"/></g></g>`).join("")}
      </svg>`,
      barbershop: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <linearGradient id="sB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d99ad"/><stop offset=".45" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe5ee"/><stop offset="1" stop-color="#7b8699"/></linearGradient>
          <linearGradient id="sH" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#f0a92b"/><stop offset="1" stop-color="#8a4b0c"/></linearGradient>
        </defs>
        <ellipse cx="60" cy="110" rx="34" ry="4.5" fill="#000" opacity=".35"/>
        <g class="g3i-hair" stroke="#2b1a0b" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M30 30q4 6 0 12"/><path d="M92 26q-4 6 0 12"/><path d="M84 46q3 5 0 10"/></g>
        ${[1, -1].map(m => `<g transform="translate(60 58) scale(${m} 1)"><g class="g3i-snip">
          <path d="M-2 4 L-4.5 -50 Q-3 -56 0 -57 L6 2 Z" fill="url(#sB)" stroke="#5b6475" stroke-width=".8"/>
          <path d="M-1 -48 L2 -2" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>
          <path d="M-2 2 Q-6 14 -12 24" stroke="url(#sH)" stroke-width="6" stroke-linecap="round" fill="none"/>
          <circle cx="-17" cy="35" r="11" fill="none" stroke="url(#sH)" stroke-width="6"/>
          <circle cx="-20" cy="31" r="3" fill="#fff" opacity=".35"/>
        </g></g>`).join("")}
        <circle cx="60" cy="58" r="5" fill="url(#sH)" stroke="#6b3a08" stroke-width="1"/><circle cx="58.6" cy="56.6" r="1.6" fill="#fff" opacity=".8"/>
        <path class="g3i-glint" d="M74 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>
      </svg>`,
      electronics: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <linearGradient id="pB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ddd3ff"/><stop offset=".45" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b1a8a"/></linearGradient>
          <linearGradient id="pM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d99ad"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#8d99ad"/></linearGradient>
          <radialGradient id="pS"><stop offset="0" stop-color="#fff9c4"/><stop offset="1" stop-color="#facc15" stop-opacity="0"/></radialGradient>
        </defs>
        <path d="M60 92c0 14-14 16-24 18" fill="none" stroke="#2a1366" stroke-width="8" stroke-linecap="round"/>
        <path d="M60 92c0 14-14 16-24 18" fill="none" stroke="#7c5ce0" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>
        <g class="g3i-bob">
          <rect x="49" y="16" width="7" height="26" rx="2.5" fill="url(#pM)"/><rect x="64" y="16" width="7" height="26" rx="2.5" fill="url(#pM)"/>
          <rect x="36" y="38" width="48" height="46" rx="13" fill="url(#pB)"/>
          <rect x="52" y="82" width="16" height="12" rx="4" fill="#3b1a8a"/>
          <path d="M42 46q18-6 36 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>
          <path class="g3i-bolt" d="M64 48 52 64h8l-4 13 13-17h-8l4-12z" fill="#fde047" stroke="#b45309" stroke-width="1" stroke-linejoin="round"/>
        </g>
        <g class="g3i-spark">
          <circle cx="60" cy="12" r="12" fill="url(#pS)"/>
          <path d="M60 2v6M52 6l3 4M68 6l-3 4M48 13h5M67 13h5" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
        </g>
      </svg>`,
      business: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <linearGradient id="bT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d9a8"/><stop offset="1" stop-color="#d9a35c"/></linearGradient>
          <linearGradient id="bL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cf9550"/><stop offset="1" stop-color="#9c6630"/></linearGradient>
          <linearGradient id="bR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b37a3e"/><stop offset="1" stop-color="#7a4b1f"/></linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="38" ry="5" fill="#000" opacity=".35"/>
        <g class="g3i-bob">
          <path d="M60 30 98 48 60 66 22 48z" fill="url(#bT)"/>
          <path d="M22 48 60 66v38L22 86z" fill="url(#bL)"/>
          <path d="M60 66 98 48v38l-38 18z" fill="url(#bR)"/>
          <path d="M41 39 79 57l-6 3-38-18z" fill="#e8c27f" opacity=".9"/>
          <path d="M73 60v12l6-3V57z" fill="#c99a52"/>
          <path d="M66 76l22-10v12l-22 10z" fill="#fff" opacity=".9"/>
          <path d="M69 78v7M72 77v7M74 76v7M77 74v7M80 73v7M83 71v7" stroke="#334" stroke-width="1"/>
          <path d="M22 48 60 66 98 48" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
        </g>
        <g class="g3i-badge" transform="translate(94 26)"><circle r="13" fill="#22c55e"/><circle r="13" fill="none" stroke="#bbf7d0" stroke-opacity=".6" stroke-width="2"/><path d="M-6 0l4 4 8-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
      </svg>`,
      forms: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <linearGradient id="fB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22b8d6"/><stop offset="1" stop-color="#0b4f63"/></linearGradient>
          <linearGradient id="fC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d99ad"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#8d99ad"/></linearGradient>
          <linearGradient id="fP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
        </defs>
        <ellipse cx="58" cy="110" rx="34" ry="4.5" fill="#000" opacity=".35"/>
        <g class="g3i-bob">
          <rect x="28" y="20" width="62" height="86" rx="9" fill="url(#fB)"/>
          <rect x="35" y="30" width="48" height="70" rx="4" fill="#f8fbff"/>
          <rect x="47" y="14" width="24" height="13" rx="4" fill="url(#fC)" stroke="#64748b" stroke-width=".8"/>
          ${[46, 62, 78].map((y, i) => `<rect x="41" y="${y}" width="9" height="9" rx="2.5" fill="none" stroke="#0891b2" stroke-width="1.8"/><rect x="55" y="${y + 1.5}" width="${22 - i * 4}" height="3" rx="1.5" fill="#94a3b8"/><rect x="55" y="${y + 6}" width="${14 + i * 2}" height="2" rx="1" fill="#cbd5e1"/><path class="g3i-tick t${i + 1}" d="M42.5 ${y + 4.5}l2.6 2.6 5-5.6" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>`).join("")}
        </g>
        <g transform="translate(92 72) rotate(32)"><g class="g3i-pen">
          <rect x="-4" y="-34" width="8" height="34" rx="2" fill="url(#fP)"/>
          <rect x="-4" y="-38" width="8" height="6" rx="2" fill="#f472b6"/>
          <path d="M-4 0h8l-4 9z" fill="#fde2b8"/><path d="M-1.4 6h2.8L0 9z" fill="#334155"/>
        </g></g>
      </svg>`,
      beauty: `<svg viewBox="0 0 120 120" class="g3i">
        <defs>
          <radialGradient id="lP" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#ff3d9a"/><stop offset=".55" stop-color="#ff8cc8"/><stop offset="1" stop-color="#ffe0f1"/></radialGradient>
          <radialGradient id="lQ" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#d61f7a"/><stop offset="1" stop-color="#ff9fd2"/></radialGradient>
          <radialGradient id="lC" cx=".4" cy=".35"><stop offset="0" stop-color="#fff6c2"/><stop offset=".6" stop-color="#f6b51e"/><stop offset="1" stop-color="#b86b00"/></radialGradient>
          <linearGradient id="lS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#16a34a"/><stop offset="1" stop-color="#4ade80"/></linearGradient>
        </defs>
        <path d="M60 66c-2 18 2 30 0 48" fill="none" stroke="url(#lS)" stroke-width="4.5" stroke-linecap="round"/>
        <path class="g3i-leaf" d="M60 92c10-12 24-12 30-8-8 10-20 12-30 8z" fill="url(#lS)"/>
        <g transform="translate(60 48)"><g class="g3i-sway">
          <g class="g3i-petals">${[0,1,2,3,4,5,6,7].map(i => `<ellipse cx="0" cy="-22" rx="11" ry="22" fill="url(#lQ)" transform="rotate(${i * 45 + 22.5})"/>`).join("")}</g>
          <g class="g3i-petals2">${[0,1,2,3,4,5,6,7].map(i => `<ellipse cx="0" cy="-17" rx="9.5" ry="18" fill="url(#lP)" transform="rotate(${i * 45})"/>`).join("")}</g>
          <circle r="10" fill="url(#lC)"/>
          ${[[-3,-3],[3,-2],[0,3],[-4,3],[4,3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#8a4b00" opacity=".6"/>`).join("")}
        </g></g>
        <path class="g3i-glint" d="M98 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>
        <path class="g3i-glint g2" d="M20 40l1.4 3.6 3.6 1.4-3.6 1.4L20 50l-1.4-3.6L15 45l3.6-1.4z" fill="#fff"/>
      </svg>`
    };

    // первая карточка ленты (на старте) — «Здесь может быть ваш сайт» (как в портфолио): открывает форму заявки.
    // В P не входит: это не работа (tools/build_pages.py добавляет её в HTML так же)
    const YOURS = { key: "yours", name: "", yours: true, g: ["#2a1a66", "#b8ff5c"] };
    const CARDS = [YOURS, ...P];   // порядок: «ваш сайт» (первая карточка на старте), затем живой проект и примеры
    const yoursHtml = (i) => `
      <article class="g3d__card g3d__card--yours" data-i="${i}" tabindex="0">
        <div class="g3d__inner" style="--g1:${YOURS.g[0]};--g2:${YOURS.g[1]}">
          <div class="g3d__art gy"><span class="gy-aurora" aria-hidden="true"></span><span class="gy-site" aria-hidden="true"><i></i><b class="gy-nav"></b><b class="gy-h1"></b><b class="gy-h2"></b><b class="gy-cta"></b><b class="gy-pic"></b><b class="gy-c1"></b><b class="gy-c2"></b><b class="gy-c3"></b></span><span class="gy-big" data-y="big"></span><span class="g3d__badge" data-badge></span><span class="g3d__shine"></span><span class="g3d__flash"></span></div>
          <div class="g3d__info"><small data-cat></small><h3 data-y="title"></h3><a class="g3d__open" href="#contact" draggable="false" data-open-order></a></div>
          <span class="g3d__dim"></span>
        </div>
      </article>`;

    stage.innerHTML = CARDS.map((p, i) => p.yours ? yoursHtml(i) : `
      <article class="g3d__card" data-i="${i}" tabindex="0">
        <div class="g3d__inner" style="--g1:${p.g[0]};--g2:${p.g[1]}">
          <div class="g3d__art${p.frame ? " g3d__art--frame" : ""}">
            ${p.img ? `<span class="g3d__photo${p.fit === "contain" ? " is-contain" : ""}" role="img" aria-label="${esc(p.name)}" style="background-image:url(${esc(p.img)})${p.pos ? `;background-position:${p.pos}` : ""}"></span>` : `<span class="g3d__halo"></span><i class="g3d__dust"></i><i class="g3d__dust d2"></i><i class="g3d__dust d3"></i><div class="g3d__scene">${ART[p.key] || ""}</div>`}
            <span class="g3d__badge${p.live ? " live" : ""}" data-badge></span><span class="g3d__shine"></span><span class="g3d__flash"></span>
          </div>
          <div class="g3d__info"><small data-cat></small><h3>${esc(p.name)}</h3><a class="g3d__open" href="${p.url}" target="_blank" rel="noopener" draggable="false" data-open></a></div>
          <span class="g3d__dim"></span>
        </div>
      </article>`).join("");
    // оборот карточки «ваш сайт»: что получит клиент и кнопка «Начать проект» (как в рамке блока «Примеры моих работ»)
    const yIdx = CARDS.findIndex(p => p.yours);
    if (yIdx >= 0) {
      const yb = document.createElement("div");
      yb.className = "g3d__yback";
      yb.innerHTML = `<h4 data-yt></h4><ul>${[1, 2, 3, 4].map(k => `<li data-yb="${k}"></li>`).join("")}</ul><button class="aq-start" type="button" data-open-order data-yg></button><button class="aq-backbtn" type="button" data-yback></button>`;
      stage.querySelectorAll(".g3d__card")[yIdx].querySelector(".g3d__inner").appendChild(yb);
    }
    const cards = $$(".g3d__card", stage), dims = cards.map(c => c.querySelector(".g3d__dim")), dots = $("#g3dDots");
    dots.innerHTML = CARDS.map((p, i) => `<button type="button" data-dot="${i}" aria-label="${esc(p.name || t("gal.y.name"))}"></button>`).join("");
    const n = CARDS.length;
    let idx = 0, pos = 0, target = 0, vel = 0, raf = 0, drag = null, swiped = false;

    // статистика: какой пример открыли — в таблицу WEBWORKS (лист Visits, столбец «Смотрели примеры»).
    // Только с живого адреса, без имени и IP; каждый пример — один раз за визит; ошибка сети сайту не мешает
    const trackDemo = (url) => {
      try {
        const m = String(url).match(/\/demos\/([a-z-]+)\//), demo = m ? m[1] : /netlify\.app/.test(url) ? "live" : "";
        if (!demo || !/^(www\.)?webworks-studio\.com$|^vpauk81\.github\.io$|^(127\.0\.0\.1|localhost)$/.test(location.hostname) || navigator.webdriver || /Headless|Lighthouse/i.test(navigator.userAgent)) return;
        let v = null;
        try { v = JSON.parse(sessionStorage.getItem("ww_visit") || "null"); } catch (e) {}
        if (!v || !v.id || (WW_VISIT && v.id !== WW_VISIT)) v = { id: WW_VISIT || "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), sent: {} };
        // каждое открытие примера отправляется (в таблице это «Перешёл 💼»); в ячейке «Смотрели примеры» каждый пример по-прежнему один раз
        const data = { type: "visit", event: "demo_view", demo, visitId: v.id, siteLang: I18N.lang, diagnostic: /^(127\.0\.0\.1|localhost)$/.test(location.hostname), site: "main",
          browserLang: navigator.language || "", referrer: document.referrer || "", pageUrl: location.href,
          utmSource: "", utmMedium: "", utmCampaign: "", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
          screen: screen.width + "x" + screen.height, device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop",
          userAgent: navigator.userAgent };
        const body = new URLSearchParams(); body.append("data", JSON.stringify(data));
        fetch("https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec",
          { method: "POST", body, keepalive: true }).catch(() => {});
      } catch (e) {}
    };
    stage.addEventListener("click", e => { const a = e.target.closest("[data-open]"); if (a) trackDemo(a.href); }, true);

    // работа открывается на языке, выбранном на сайте (?lang=de); если у проекта нет такого языка — на английском
    const urlFor = p => {
      const l = !p.langs || p.langs.includes(I18N.lang) ? I18N.lang : "en";
      const base = p.url.includes("/demos/") ? p.url.replace(DEMO, aqBase) : p.url;   // на своём компьютере с server.py примеры берутся из соседней папки WEBWORKS
      return base + (base.includes("?") ? "&" : "?") + "lang=" + l + "&from=site" + (p.url.includes("/demos/") ? "&ret=g3d" + aqHome : "");   // ret — вернуться в ленту
    };
    // плитки «Выберите свой мир» (AURELIQ): пример открывается на языке сайта, с каталогом выбранного «мира»
    // на своём компьютере примеры берутся из соседней папки WEBWORKS/demos (через server.py), в сети — с vpauk81.github.io
    const aqLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    let aqBase = DEMO;
    const aqHome = aqLocal ? "&home=" + encodeURIComponent(location.origin) : "";   // примеры вернут на этот же (локальный) сайт
    const aqLinks = () => $$("#aqWorlds .aq-world").forEach(a => {
      if (!a.dataset.demo && !a.dataset.ext) return;   // рамка «Здесь может быть ваш сайт» — открывает форму заявки
      if (a.dataset.ext) { a.href = `${a.dataset.ext}?lang=${["ru", "pl", "en", "de"].includes(I18N.lang) ? I18N.lang : "en"}&from=site`; return; }   // живой проект (есть не на всех языках)
      a.href = `${aqBase}${a.dataset.demo}/index.html?lang=${I18N.lang}&from=site&ret=aqWorlds${aqHome}`;
    });
    aqLinks(); document.addEventListener("langchange", aqLinks);
    // открытие примера из блока «Примеры моих работ» — тоже в таблицу (как из ленты: «Смотрели примеры», отметка «💼 Перешёл»)
    $("#aqWorlds")?.addEventListener("click", e => { const a = e.target.closest(".aq-world[data-demo], .aq-world[data-ext]"); if (a) trackDemo(a.href); }, true);
    // сервер server.py отдаёт примеры из соседней папки (/_local_demos/); Live Server и другие — нет, тогда остаётся GitHub Pages
    if (aqLocal) fetch("/_local_demos/aureliq/index.html", { method: "HEAD" }).then(r => { if (r.ok) { aqBase = "/_local_demos/"; aqLinks(); texts(); } }).catch(() => {});
    // витрина игры: открывается на языке сайта (игра сама читает ?lang=) и с номером визита (?vid=), чтобы в таблице (лист Visits,
    // столбец «Играли в игру») было видно: открыл карточку → начал играть → сколько играл. Только с живого адреса, без имени и IP
    const gmCard = $("#gmCard");
    if (gmCard) {
      const gmLink = () => { gmCard.href = `/game/?lang=${I18N.lang}${WW_VISIT ? "&vid=" + encodeURIComponent(WW_VISIT) : ""}`; };
      gmLink(); document.addEventListener("langchange", gmLink);
      gmCard.addEventListener("click", () => {
        try {
          if (!WW_VISIT || !/^(www\.)?webworks-studio\.com$|^(127\.0\.0\.1|localhost)$/.test(location.hostname) || navigator.webdriver || /Headless|Lighthouse/i.test(navigator.userAgent)) return;
          const body = new URLSearchParams();
          body.append("data", JSON.stringify({ type: "visit", event: "game_progress", gameState: "open", gameTs: Date.now(), visitId: WW_VISIT, siteLang: I18N.lang,
            diagnostic: /^(127\.0\.0\.1|localhost)$/.test(location.hostname), site: "main", pageUrl: location.href, userAgent: navigator.userAgent,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "", browserLang: navigator.language || "" }));
          fetch("https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec", { method: "POST", body, keepalive: true }).catch(() => {});
        } catch (e) {}
      });
    }
    // «Примеры моих работ»: сначала колода карт (все рамки лежат стопкой), по нажатию карты раскладываются в ряды
    const aqGrid = $("#aqGrid"), aqOpen = $("#aqDeckOpen"), aqHint = $("#aqDeckHint");
    if (aqGrid && aqOpen) {
      const cards = () => [...aqGrid.querySelectorAll(":scope > .aq-world")];
      const stack = () => {
        const cs = cards(); if (!cs.length) return;
        aqGrid.style.height = ""; aqGrid.style.gridAutoRows = "";
        // offsetLeft/offsetTop не зависят от transform: можно пересчитывать колоду сколько угодно раз
        const gw = aqGrid.clientWidth, fw = cs[0].offsetWidth, fh = cs[0].offsetHeight;
        const tx = (gw - fw) / 2;   // колода лежит по центру сверху, над ней нет пустого места
        cs.forEach((c, i) => {
          const k = i - (cs.length - 1) / 2;
          c.style.setProperty("--tx", (tx - c.offsetLeft + k * 3) + "px");
          c.style.setProperty("--ty", (-c.offsetTop + Math.abs(k) * 1.5) + "px");
          c.style.setProperty("--rot", (k * 2.6) + "deg");
          c.style.setProperty("--k", (k / 4).toFixed(3));
          c.style.setProperty("--z", String(10 + cs.length - i));   // сверху лежит первый пример
          c.style.setProperty("--dl", "0s");
        });
        aqGrid.style.setProperty("--deckh", fh + "px"); aqGrid.style.gridAutoRows = fh + "px"; aqGrid.style.height = fh + "px";   // ряды не сжимаются, колода занимает место одной карты
      };
      let deck = true;
      const setInert = on => cards().forEach(c => { if (on) c.setAttribute("inert", ""); else c.removeAttribute("inert"); });
      aqGrid.classList.add("is-stacked"); $("#aqWorlds").classList.add("is-deck");
      aqOpen.hidden = false; if (aqHint) aqHint.hidden = false; setInert(true);
      stack();
      let rt; addEventListener("resize", () => { if (!deck) return; clearTimeout(rt); rt = setTimeout(stack, 120); });
      addEventListener("load", () => deck && stack());
      aqGrid.querySelectorAll("img").forEach(im => im.addEventListener("load", () => deck && stack()));
      const spread = () => {
        if (!deck) return; deck = false;
        aqOpen.hidden = true; if (aqHint) aqHint.hidden = true;
        const cs = cards();
        cs.forEach((c, i) => c.style.setProperty("--dl", (reduceMotion ? 0 : i * 0.06) + "s"));
        // высота сетки плавно растёт от одной карты до всех рядов
        const from = aqGrid.offsetHeight; aqGrid.style.height = "auto"; aqGrid.style.gridAutoRows = ""; const to = aqGrid.offsetHeight; aqGrid.style.height = from + "px";
        void aqGrid.offsetHeight; aqGrid.classList.add("is-moving"); aqGrid.style.height = to + "px";
        aqGrid.classList.remove("is-stacked"); $("#aqWorlds").classList.remove("is-deck"); setInert(false);
        setTimeout(() => { aqGrid.classList.remove("is-moving"); aqGrid.style.height = ""; cs.forEach(c => c.style.removeProperty("--dl")); }, reduceMotion ? 0 : 1300);
      };
      aqOpen.addEventListener("click", spread);
    }
    // «Здесь может быть ваш сайт»: клик переворачивает рамку — на обороте, что получит клиент, и кнопка «Начать проект»
    const aqY = $("#aqWorlds .aq-world--yours");
    if (aqY) {
      const flip = aqY.querySelector(".aq-flip");
      const turn = (to) => {
        if (aqY.classList.contains("is-flipped") === to || aqY.classList.contains("is-turning")) return;
        aqY.classList.add("is-turning");
        setTimeout(() => {
          aqY.classList.toggle("is-flipped", to); aqY.setAttribute("aria-expanded", String(to));
          aqY.classList.remove("is-turning");
          if (to && innerWidth <= 900) aqY.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });   // на телефоне рамка стала больше — показываем целиком
        }, 260);
      };
      aqY.addEventListener("click", e => {
        if (e.target.closest("[data-open-order]")) return;                 // кнопка «Начать проект» — открывает форму
        if (e.target.closest("[data-aq-back]")) { turn(false); return; }
        turn(!aqY.classList.contains("is-flipped"));
      });
      aqY.addEventListener("keydown", e => {
        if (e.target !== aqY || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault(); turn(!aqY.classList.contains("is-flipped"));
      });
      aqY.addEventListener("mouseleave", () => { if (aqY.classList.contains("is-flipped")) turn(false); });
      // надпись «Здесь может быть ваш сайт» оживает: буквы по очереди подпрыгивают и вспыхивают цветом (после смены языка — заново)
      const big = aqY.querySelector(".gy-big");
      let splitting = false;
      const splitBig = () => {
        if (splitting || big.querySelector(".gy-l")) return;
        const txt = big.textContent.trim(); if (!txt) return;
        splitting = true;
        big.setAttribute("aria-label", txt);
        let n = 0;
        big.innerHTML = txt.split(/\s+/).map(w => `<span class="gy-w" aria-hidden="true">${[...w].map(ch => `<span class="gy-l" style="--i:${n++}">${ch.replace("&", "&amp;").replace("<", "&lt;")}</span>`).join("")}</span>`).join(" ");
        splitting = false;
      };
      splitBig();
      new MutationObserver(splitBig).observe(big, { childList: true, characterData: true, subtree: true });
    }
    const texts = () => cards.forEach((c, i) => {
      if (CARDS[i].yours) {
        c.querySelector("[data-cat]").textContent = t("gal.y.cat");
        c.querySelector("[data-badge]").textContent = t("gal.y.badge");
        c.querySelector('[data-y="big"]').textContent = t("gal.y.name");
        c.querySelector('[data-y="title"]').textContent = t("gal.y.title");
        c.querySelector("[data-open-order]").textContent = t("gal.y.go");
        c.querySelector("[data-yt]").textContent = t("aq.y.t");
        c.querySelectorAll("[data-yb]").forEach(li => { li.textContent = t("aq.y.b" + li.dataset.yb); });
        c.querySelector("[data-yg]").textContent = t("gal.y.go");
        c.querySelector("[data-yback]").textContent = t("aq.y.back");
        dots.children[i].setAttribute("aria-label", t("gal.y.name"));
        return;
      }
      c.querySelector("[data-cat]").textContent = t("gal.c." + CARDS[i].key);
      c.querySelector("[data-badge]").textContent = CARDS[i].live ? t("gal.live") : t("gal.demo");
      const a = c.querySelector("[data-open]");
      a.textContent = t("gal.open"); a.href = urlFor(CARDS[i]);
    });
    const resetTilt = (c) => { const inner = c.querySelector(".g3d__inner"); inner.style.setProperty("--tx", "0deg"); inner.style.setProperty("--ty", "0deg"); c.querySelector(".g3d__shine").style.setProperty("--sx", "-120%"); };
    const mod = (v) => ((v % n) + n) % n;
    const wrap = (o) => mod(o + n / 2) - n / 2;
    let stepCache = 0;
    const stepW = () => stepCache || (stepCache = Math.min(stage.clientWidth * .26, 290));
    addEventListener("resize", () => { stepCache = 0; });

    // плавная «колода»: позиция дробная, карточки едут за пальцем
    const render = () => {
      const step = stepW();
      cards.forEach((c, i) => {
        const o = wrap(i - pos), a = Math.abs(o), s = Math.sign(o), a1 = Math.min(a, 1), a2 = Math.max(0, a - 1);
        const x = s * (a1 * step + a2 * step * .58);
        const ry = -s * (a1 * 44 + a2 * 6);
        const z = -(a1 * 200 + a2 * 120);
        const sc = 1 - Math.min(a, 3) * .05;
        const op = a > 2.4 ? Math.max(0, 1 - (a - 2.4) * 2) : 1;
        const st = c._st || (c._st = {});                    // пишем в стиль только то, что изменилось
        const set = (k, v, el = c) => { if (st[k] !== v) { st[k] = v; (k === "dim" ? el.style.opacity = v : el.style[k] = v); } };
        set("transform", `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`);
        set("zIndex", String(100 - Math.round(a * 10)));
        set("opacity", op.toFixed(2));
        set("visibility", op <= 0 ? "hidden" : "visible");
        set("pointerEvents", op < .4 ? "none" : "auto");
        set("dim", Math.min(.62, a * .24).toFixed(2), dims[i]);
      });
    };
    const setActive = () => {
      const ni = mod(Math.round(target));
      if (ni === idx && cards[idx].classList.contains("is-active")) return;
      idx = ni;
      cards.forEach((c, i) => { c.classList.toggle("is-active", i === idx); if (i !== idx) { resetTilt(c); c.classList.remove("is-flipped"); } });
      $$("button", dots).forEach((d, i) => d.classList.toggle("active", i === idx));
      // эффекты карточки «ваш сайт» — js/gallery-yours.js
      stage.parentElement.dispatchEvent(new CustomEvent("gal:change", { detail: { yours: !!CARDS[idx].yours } }));
      const art = cards[idx].querySelector(".g3d__art");
      art.classList.remove("flash"); void art.offsetWidth; art.classList.add("flash");
    };
    const tick = () => {
      raf = 0;
      if (!drag) {
        vel += (target - pos) * .075; vel *= .76; pos += vel;   // пружина с затуханием
        if (Math.abs(target - pos) < .0008 && Math.abs(vel) < .0008) { pos = target; render(); return; }
      }
      render();
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (reduceMotion && !drag) { pos = target; vel = 0; render(); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const go = (i) => { target = Math.round(target) + wrap(i - mod(Math.round(target))); setActive(); kick(); };
    const openActive = () => {
      if (CARDS[idx].yours) { cards[idx].classList.toggle("is-flipped"); return; }   // оборот: что получит клиент (кнопка внутри открывает форму заявки)
      trackDemo(CARDS[idx].url); window.open(urlFor(CARDS[idx]), "_blank", "noopener");
    };

    $("#g3dPrev").addEventListener("click", () => go(idx - 1));
    $("#g3dNext").addEventListener("click", () => go(idx + 1));
    dots.addEventListener("click", e => { const d = e.target.closest("[data-dot]"); if (d) go(Number(d.dataset.dot)); });

    // перетаскивание пальцем / мышью с инерцией
    stage.addEventListener("dragstart", e => e.preventDefault());
    stage.addEventListener("pointerdown", e => {
      if (e.button > 0) return;
      drag = { id: e.pointerId, x: e.clientX, p: pos, lx: e.clientX, lt: performance.now(), v: 0, moved: false };
      swiped = false;
    });
    addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        drag.moved = true; drag.x = e.clientX; drag.p = pos; vel = 0;
        stage.classList.add("is-drag");
        resetTilt(cards[idx]);
      }
      const now = performance.now(), dt = Math.max(1, now - drag.lt);
      drag.v = drag.v * .55 + ((e.clientX - drag.lx) / dt) * .45;
      drag.lx = e.clientX; drag.lt = now;
      pos = drag.p - (e.clientX - drag.x) / stepW();
      kick();
    }, { passive: true });
    const endDrag = () => {
      if (!drag) return;
      const d = drag; drag = null;
      stage.classList.remove("is-drag");
      if (!d.moved) return;
      swiped = true;
      const step = stepW();
      if (performance.now() - d.lt > 90) d.v = 0;          // палец остановился — без броска
      vel = -d.v * 16 / step;
      const proj = pos - d.v * 230 / step;
      target = Math.round(Math.max(pos - 3, Math.min(pos + 3, proj)));
      setActive(); kick(); sync();
    };
    addEventListener("pointerup", endDrag);
    addEventListener("pointercancel", endDrag);

    // горизонтальная прокрутка тачпадом
    let wheelAcc = 0, wheelLock = 0;
    stage.addEventListener("wheel", e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      wheelAcc += e.deltaX;
      const now = performance.now();
      if (Math.abs(wheelAcc) > 50 && now > wheelLock) { go(idx + Math.sign(wheelAcc)); wheelAcc = 0; wheelLock = now + 420; }
    }, { passive: false });

    stage.addEventListener("click", e => {
      if (swiped) { e.preventDefault(); swiped = false; return; }
      const c = e.target.closest(".g3d__card");
      if (!c) return;
      const i = Number(c.dataset.i);
      if (i !== idx) { e.preventDefault(); go(i); }
      else if (e.target.closest("[data-yback]")) cards[idx].classList.remove("is-flipped");
      else if (!e.target.closest("[data-open], [data-open-order]")) openActive();
    });
    stage.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
      else if (e.key === "Enter" && e.target.closest(".g3d__card") && Number(e.target.closest(".g3d__card").dataset.i) === idx) openActive();
    });

    // наклон и блик центральной карточки за мышью
    if (hasMouse) {
      stage.addEventListener("pointermove", e => {
        if (drag && drag.moved) return;
        const c = cards[idx], r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        const inside = Math.abs(x) < .6 && Math.abs(y) < .6;
        const inner = c.querySelector(".g3d__inner");
        inner.style.setProperty("--ty", inside ? `${x * 16}deg` : "0deg");
        inner.style.setProperty("--tx", inside ? `${-y * 12}deg` : "0deg");
        c.querySelector(".g3d__shine").style.setProperty("--sx", inside ? `${x * 140}%` : "-120%");
      });
      stage.addEventListener("pointerleave", () => resetTilt(cards[idx]));
    }

    // автопрокрутка, пока галерея видна и не под курсором
    let timer = 0, visible = false, hover = false;
    function sync() {                  // карточка «ваш сайт» стоит дольше — чтобы успели прочитать
      clearTimeout(timer);
      if (visible && !hover && !reduceMotion) timer = setTimeout(() => { if (!drag) go(idx + 1); sync(); }, CARDS[idx].yours ? 8000 : 4600);
    }
    stage.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { hover = true; sync(); } });
    stage.addEventListener("pointerleave", () => { hover = false; sync(); });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); }, { threshold: .3 }).observe(stage);

    addEventListener("resize", render);
    document.addEventListener("langchange", texts);
    texts(); setActive(); render();
  })();

  /* =========================================================
     5) АССИСТЕНТ «СПРОСИ МЕНЯ»
     ========================================================= */
  (function initAsk() {
    const btn = $("#askBtn"), box = $("#ask"), log = $("#askLog"), chips = $("#askChips");
    if (!btn || !box) return;
    let busy = false, greeted = false, chipsOpen = true;    // на телефоне список вопросов сворачивается, чтобы был виден ответ
    const used = new Set();
    // телефон: у списка вопросов всегда видна своя полоса прокрутки (системная на телефонах прячется)
    const rail = document.createElement("div");
    rail.className = "ask__rail"; rail.setAttribute("aria-hidden", "true"); rail.innerHTML = "<i></i>";
    box.appendChild(rail);
    const thumb = rail.firstChild;
    const syncRail = () => {
      const h = chips.clientHeight, full = chips.scrollHeight;
      const need = box.classList.contains("open") && full > h + 2 && getComputedStyle(chips).overflowY !== "visible";
      rail.classList.toggle("on", need);
      chips.classList.toggle("has-rail", need);
      if (!need) return;
      rail.style.top = (chips.offsetTop + 10) + "px";
      rail.style.height = (h - 20) + "px";
      const th = Math.max(28, (h - 20) * h / full);
      thumb.style.height = th + "px";
      thumb.style.transform = `translateY(${((h - 20 - th) * chips.scrollTop / (full - h)) || 0}px)`;
      chips.classList.toggle("at-end", chips.scrollTop >= full - h - 2);
    };
    chips.addEventListener("scroll", syncRail, { passive: true });
    addEventListener("resize", syncRail);
    const scrollLog = () => { log.scrollTop = log.scrollHeight; };
    const typeInto = (el, text, done) => {
      if (reduceMotion) { el.textContent = text; scrollLog(); if (done) done(); return; }
      let i = 0;
      const step = () => {
        i = Math.min(text.length, i + 2);
        el.innerHTML = esc(text.slice(0, i)) + '<span class="caret"></span>';
        scrollLog();
        if (i < text.length) setTimeout(step, 16);
        else { el.textContent = text; if (done) done(); }
      };
      step();
    };
    const renderChips = () => {
      chips.classList.toggle("is-folded", !chipsOpen);
      const toggle = `<button type="button" class="ask__more" data-more aria-expanded="${chipsOpen}">${esc(t(chipsOpen ? "ask.less" : "ask.more"))}</button>`;
      chips.innerHTML = toggle + [1, 2, 3, 4, 5, 6, 7, 8].map(n =>
        `<button type="button" data-q="${n}" class="${used.has(n) ? "used" : ""}"${busy ? " disabled" : ""}>${esc(t("ask.q" + n))}</button>`).join("") +
        `<button type="button" class="ask__cta" data-contact${busy ? " disabled" : ""}>${esc(t("ask.contact"))}</button>`;
      requestAnimationFrame(syncRail);
    };
    const add = (cls) => { const d = document.createElement("div"); d.className = cls; log.appendChild(d); scrollLog(); return d; };
    const answer = (n) => {
      busy = true; used.add(n); chipsOpen = false; renderChips();
      add("ask__q").textContent = t("ask.q" + n);
      const a = add("ask__a");
      setTimeout(() => typeInto(a, t("ask.a" + n), () => { busy = false; renderChips(); }), 300);
    };
    const open = () => {
      box.classList.add("open"); box.setAttribute("aria-hidden", "false");
      btn.setAttribute("aria-expanded", "true"); btn.classList.add("is-hidden");
      if (!greeted) {
        greeted = true; busy = true; renderChips();
        typeInto(add("ask__a"), t("ask.hello"), () => { busy = false; renderChips(); });
      } else renderChips();
    };
    const close = () => {
      box.classList.remove("open"); box.setAttribute("aria-hidden", "true");
      btn.setAttribute("aria-expanded", "false"); btn.classList.remove("is-hidden");
    };
    btn.addEventListener("click", open);
    $("#askClose").addEventListener("click", close);
    // внизу страницы кнопка поднимается над подвалом, чтобы не закрывать логотип и надписи
    const footer = $(".footer");
    if (footer) {
      let liftRaf = 0;
      const lift = () => {
        liftRaf = 0;
        const over = innerHeight - footer.getBoundingClientRect().top;
        btn.style.bottom = over > 0 ? `calc(max(16px, env(safe-area-inset-bottom)) + ${Math.round(over)}px)` : "";
      };
      addEventListener("scroll", () => { if (!liftRaf) liftRaf = requestAnimationFrame(lift); }, { passive: true });
      addEventListener("resize", lift); lift();
    }
    // телефон: пока листают страницу, кнопка уходит и не закрывает текст; возвращается через секунду после остановки
    {
      const phoneMq = matchMedia("(max-width: 600px), (hover: none)");
      let awayT = 0;
      addEventListener("scroll", () => {
        if (!phoneMq.matches) return;
        if (!btn.classList.contains("is-away")) btn.classList.add("is-away");
        clearTimeout(awayT);
        awayT = setTimeout(() => btn.classList.remove("is-away"), 1000);
      }, { passive: true });
    }
    chips.addEventListener("click", e => {
      if (e.target.closest("[data-more]")) { chipsOpen = !chipsOpen; renderChips(); if (!chipsOpen) scrollLog(); return; }
      const q = e.target.closest("[data-q]");
      if (q && !busy) { answer(Number(q.dataset.q)); return; }
      if (e.target.closest("[data-contact]")) { close(); $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }
    });
    addEventListener("keydown", e => { if (e.key === "Escape" && box.classList.contains("open")) close(); });
    document.addEventListener("langchange", () => { if (box.classList.contains("open")) renderChips(); });
  })();

  /* =========================================================
     6) МИНИ-ИГРА «ПОЙМАЙ БАГИ» (команда bugs)
     ========================================================= */

  /* =========================================================
     7) СВЕТЛАЯ ТЕМА «РАССВЕТ» — раскрывается кругом от кнопки
     ========================================================= */
  (function initTheme() {
    const btn = $("#themeBtn");
    if (!btn) return;
    const rootEl = document.documentElement, meta = $('meta[name="theme-color"]');
    const sync = () => { if (meta) meta.setAttribute("content", rootEl.classList.contains("light") ? "#f5f4fa" : "#0b0b10"); };
    try { if (localStorage.getItem("ww_theme") === "light") rootEl.classList.add("light"); } catch (e) {}
    sync();
    btn.addEventListener("click", () => {
      const apply = () => {
        rootEl.classList.toggle("light");
        try { localStorage.setItem("ww_theme", rootEl.classList.contains("light") ? "light" : "dark"); } catch (e) {}
        sync();
      };
      if (!document.startViewTransition || reduceMotion) { apply(); return; }
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        rootEl.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 950, easing: "cubic-bezier(.77,0,.18,1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(() => {});
    });
  })();

  /* ---------- «Обсудить поддержку» — WhatsApp с готовым текстом ---------- */
  const ownBtn = $("#ownBtn");
  if (ownBtn) {
    const setOwnLink = () => { ownBtn.href = `https://wa.me/48786946055?text=${encodeURIComponent(t("own.waMsg"))}`; };
    setOwnLink();
    document.addEventListener("langchange", setOwnLink);
  }
})();
