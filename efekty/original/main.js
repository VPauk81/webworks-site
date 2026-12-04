(() => {
  /* ---------- При загрузке и перезагрузке — всегда с самого верха ---------- */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // браузер не возвращает прежнюю позицию
  if (location.hash) history.replaceState(null, "", location.pathname + location.search); // убираем #раздел из адреса
  const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  toTop();
  addEventListener("load", toTop);
  addEventListener("pageshow", e => { if (e.persisted) toTop(); }); // возврат кнопкой «Назад»

  /* ---------- Перевод: тексты берутся из js/i18n.js ---------- */
  const t = (key, vars) => I18N.t(key, vars);
  I18N.apply();

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const finePointer = matchMedia("(hover: hover) and (min-width: 901px)").matches;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Секреты: учёт найденных ---------- */
  const SECRET_KEYS = { terminal: "sec.termTitle", sparks: "sec.sparksTitle", salute: "sec.saluteTitle", scramble: "sec.scrTitle", portfolio3d: "sec.3dTitle" };
  const SECRET_CMDS = { matrix: "webworks", party: "party", gravity: "gravity", flip: "flip", snow: "snow", disco: "disco", bugs: "bugs", warp: "warp", fireworks: "fireworks", rainbow: "rainbow" };
  const secretName = (id) => (SECRET_KEYS[id] ? t(SECRET_KEYS[id]) : `${t("cmd." + SECRET_CMDS[id])} (${SECRET_CMDS[id]})`);
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$("[data-desktop-only]").forEach(el => el.remove()); // консоль на телефоне недоступна
  }
  let foundSecrets = new Set();
  try { foundSecrets = new Set(JSON.parse(localStorage.getItem("ww_secrets") || "[]")); } catch {}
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

  /* ---------- Preloader ---------- */
  document.body.classList.add("loading");
  const finishLoading = () => {
    if (document.body.classList.contains("loaded")) return;
    const pre = $("#preloader");
    pre.classList.add("done"); // логотип и терминал тают
    document.body.classList.remove("loading");
    document.body.classList.add("loaded");
    setTimeout(() => markFound("terminal"), 1400);

    // «портал»: дыра в заставке растёт из центра — управляем из JS, работает в любом браузере
    const hide = () => { pre.style.display = "none"; };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setTimeout(hide, 300); return; }
    const maxR = Math.hypot(innerWidth, innerHeight) / 2 + 80;
    const start = performance.now() + 350, dur = 1150;
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / dur));
      pre.style.setProperty("--hole", `${(ease(t) * maxR).toFixed(1)}px`);
      if (t < 1) requestAnimationFrame(step); else hide();
    };
    requestAnimationFrame(step);
    setTimeout(hide, 2600); // страховка: заставка точно уберётся
    setTimeout(() => { try { fxPop(innerWidth / 2, innerHeight / 2); } catch (e) {} }, 520); // цветной взрыв через «портал»
  };
  // не ждём загрузки встроенного портфолио — убираем заставку по готовности DOM
  function bootTerminal() {
    const body = $("#termBody");
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { sessionStorage.setItem("ww_booted", "1"); } catch {}
    setTimeout(finishLoading, 5000); // страховка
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
        if (t - last < 33) return; // ~30 кадров/с
        last = t;
        ctx.clearRect(0, 0, W, H);
        drops.forEach((d, i) => {
          d.y += d.v * 3;
          if (d.y - fs * 12 > H) { d.y = -Math.random() * 200; d.c = colors[(Math.random() * colors.length) | 0]; }
          for (let k = 0; k < 10; k++) {
            const a = (1 - k / 10) * (k === 0 ? .55 : .22);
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
          setTimeout(finishLoading, 420);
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
    pre.classList.add("picking");
    grid.innerHTML = I18N.LANGS.map(l => `
      <button type="button" class="lang-pick__btn${l.code === I18N.lang ? " is-current" : ""}" data-pick="${l.code}">
        <span class="flag" data-flag="${l.code}"></span><span>${l.name}</span>
      </button>`).join("");

    // подсказка по очереди на всех языках, а рамка-«курсор» переезжает на кнопку этого языка
    const btns = [...grid.querySelectorAll("[data-pick]")];
    let ti = Math.max(0, order.indexOf(I18N.lang));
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

  const reviewCard = r => {
    const c = avatarColors[hash(r.name) % avatarColors.length];
    const initial = (r.name.trim()[0] || "?").toUpperCase();
    return `
      <article class="review reveal">
        <div class="review__top">
          <div class="stars" aria-label="${esc(t("rev.rateAria", { n: r.rating }))}">${starsHTML(r.rating)}</div>
          <span class="review__date">${esc(fmtDate(r.date))}</span>
        </div>
        <p class="review__text">${esc(r.text)}</p>
        <div class="review__author">
          <span class="review__avatar" style="background:linear-gradient(135deg, ${c[0]}, ${c[1]})">${esc(initial)}</span>
          <div><b>${esc(r.name)}</b>${r.role ? `<small>${esc(r.role)}</small>` : ""}</div>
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
      reviews = res.ok ? await res.json() : [];
    } catch { reviews = []; }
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

  reviewForm.addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(reviewForm);
    const data = {
      rating: Number(fd.get("rating")) || 0,
      name: (fd.get("name") || "").trim(),
      role: (fd.get("role") || "").trim(),
      text: (fd.get("text") || "").trim(),
      website: fd.get("website") || "",
      consent: fd.get("consent") === "on"
    };
    if (!data.rating) return setNote(reviewNote, t("rf.errRating"), true);
    if (!data.name) return setNote(reviewNote, t("rf.errName"), true);
    if (data.text.length < 10) return setNote(reviewNote, t("rf.errText"), true);
    if (!data.consent) return setNote(reviewNote, t("rf.errConsent"), true);

    const btn = reviewForm.querySelector("button[type=submit]");
    btn.disabled = true;
    setNote(reviewNote, t("rf.sending"));
    try {
      await postJSON("/api/reviews", data);
      reviewForm.reset();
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
    const MAX_SPARKS = hasMouse ? 300 : 160;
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
      if (sparks.length > MAX_SPARKS) sparks.shift();
    };
    // след вдоль пути от (x0,y0) до (x1,y1)
    const trailAlong = (x0, y0, x1, y1, step, maxN) => {
      markFound("sparks");
      const n = Math.min(Math.floor(Math.hypot(x1 - x0, y1 - y0) / step), maxN);
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n;
        addSpark(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t,
          (Math.random() - .5) * .8, (Math.random() - .5) * .8 - .25, 1 + Math.random() * 2.2);
      }
    };
    // «салют» в точке касания
    const burst = (x, y) => {
      markFound("salute");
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
      markFound("salute");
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
    addEventListener("touchstart", e => {
      for (const t of e.changedTouches) {
        last.set(t.identifier, [t.clientX, t.clientY]);
        burst(t.clientX, t.clientY);
        tapGlow(t.clientX, t.clientY);
      }
    }, { passive: true });
    addEventListener("touchmove", e => {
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
    const dpr = Math.min(devicePixelRatio || 1, 2);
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
    if (!spotDirty || !spot) return;
    spotDirty = false;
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
      if (document.hidden) return;
      if (++frame % 2 === 0) drawBg(); // фон движется медленно — 30 кадров/с глазу достаточно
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
        markFound("portfolio3d");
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
      markFound("scramble");
    }));
  }

  /* ---------- Секрет: «матричный» дождь из кода ---------- */
  const matrix = $("#matrix"), mc = $("#matrixCanvas"), mctx = mc.getContext("2d");
  let matrixOn = false;
  const runMatrix = () => {
    if (matrixOn) return;
    matrixOn = true;
    markFound("matrix");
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
  /* =========================================================
     МИНИ-ИГРА «СЕКРЕТНЫЕ КОМАНДЫ»
     ========================================================= */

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
      for (let i = fx.parts.length - 1; i >= 0; i--) {
        const p = fx.parts[i];
        if (p.kind === "confetti") {
          p.vy = Math.min(p.vy + .14, 7); p.vx *= .985;
          p.x += p.vx + Math.sin(now / 300 + p.seed) * .7; p.y += p.vy; p.rot += p.vr;
          if (p.y > H + 40) { fx.parts.splice(i, 1); continue; }
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
          c.fillStyle = p.color;
          const h = p.h * Math.abs(Math.cos(now / 160 + p.seed)); // «переворачивается» в воздухе
          c.fillRect(-p.w / 2, -h / 2, p.w, h);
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

  /* pop — цветное конфетти разлетается из точки во все стороны */
  const fxPop = (x, y, n = innerWidth < 700 ? 50 : 90) => {
    fxEnsure();
    const colors = ["#b8ff5c", "#7c5cff", "#5cffc8", "#ff6bcb", "#ffd166", "#ffffff", "#7dd3fc"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 10;
      fx.parts.push({
        kind: "confetti", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3,
        rot: Math.random() * 6, vr: (Math.random() - .5) * .35,
        w: 6 + Math.random() * 4, h: 10 + Math.random() * 6, seed: Math.random() * 10,
        color: colors[(Math.random() * colors.length) | 0]
      });
    }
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
        markFound("salute");
        if (fxBurst) {
          fxBurst(cx, cy);
          setTimeout(() => fxBurst(cx - 70, cy - 40), 160);
          setTimeout(() => fxBurst(cx + 70, cy - 30), 320);
        }
        break;
      case "scramble":
        markFound("scramble");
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

  /* ---------- Портфолио: компактная карточка → окно → раскрытие «порталом» ---------- */
  const pfCover = $("#pfCover");
  if (pfCover) {
    const section = $("#portfolio"), box = $("#browser"), screen = box.querySelector(".browser__screen");
    const frameEl = $("#portfolioFrame"), urlEl = $("#browserUrl");
    const URL_TEXT = "vpauk81.github.io/WEBWORKS";
    urlEl.textContent = t("pf.urlIdle");
    document.addEventListener("langchange", () => { if (!box.classList.contains("is-open")) urlEl.textContent = t("pf.urlIdle"); });
    let armTimer, urlTimer, leaveTimer, openedAt = 0, busy = false, lastX = null, lastY = null;
    const wait = ms => new Promise(r => setTimeout(r, ms));

    const loadFrame = () => { if (!frameEl.getAttribute("src")) frameEl.src = frameEl.dataset.src; };
    // подгружаем заранее, когда карточка подъезжает к экрану, — к моменту открытия всё готово
    new IntersectionObserver((entries, obs) => {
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
      const r = screen.getBoundingClientRect();
      const cx = x == null ? r.left + r.width / 2 : Math.min(Math.max(x, r.left + 20), r.right - 20);
      const cy = y == null ? r.top + r.height / 2 : Math.min(Math.max(y, r.top + 20), r.bottom - 20);
      screen.style.setProperty("--rx", `${cx - r.left}px`);
      screen.style.setProperty("--ry", `${cy - r.top}px`);
      const radius = 1.5 * Math.hypot(r.width, r.height) / Math.SQRT2;
      screen.style.setProperty("--rs", (radius * 2 / 20).toFixed(1));
      box.classList.add("is-open", "revealing");
      typeUrl();
      if (fxBurst) fxBurst(cx, cy);
      setTimeout(() => box.classList.remove("revealing"), 1250);
    };

    const open = async (x, y) => {
      if (busy || box.classList.contains("is-open")) return;
      busy = true;
      clearTimeout(armTimer);
      pfCover.classList.remove("arming");
      loadFrame();
      const expanded = await expand();
      // после роста окна точка клика сместилась — раскрываем по горизонтали от клика, по вертикали от центра
      reveal(x, expanded ? null : y);
      openedAt = performance.now();
      busy = false;
    };

    const close = async () => {
      if (busy) return;
      cancelLeave();
      busy = true;
      const r = screen.getBoundingClientRect();
      screen.style.setProperty("--rx", `${r.width / 2}px`);
      screen.style.setProperty("--ry", `${r.height / 2}px`);
      box.classList.remove("is-open");
      clearTimeout(urlTimer);
      urlEl.textContent = t("pf.urlIdle");
      await wait(reduceMotion ? 0 : 500);
      // возвращаем вид «Компьютер» и сворачиваем в карточку
      box.classList.remove("is-mobile");
      $$(".device-switch button").forEach(b => b.classList.toggle("active", b.dataset.device === "desktop"));
      box.classList.add("is-collapsed");
      section.classList.add("pf-collapsed");
      busy = false;
    };

    pfCover.addEventListener("click", e => open(e.clientX, e.clientY));
    pfCover.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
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

  function spinPortfolio(opts = {}) {
    if (!stage || !browserEl) return;
    markFound("portfolio3d");
    const top = stage.getBoundingClientRect().top + scrollY - Math.max(70, (innerHeight - stage.offsetHeight) / 2);
    if (opts.back !== false) showBackToSecrets();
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
        <li><button type="button" role="option" data-lang="${l.code}" aria-selected="${l.code === I18N.lang}" class="${l.code === I18N.lang ? "active" : ""}">
          <span class="flag" data-flag="${l.code}"></span><span>${l.name}</span><small>${l.code.toUpperCase()}</small>
        </button></li>`).join("");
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
      if (!b) return;
      I18N.set(b.dataset.lang);
      toggleLang(false);
    });
    document.addEventListener("click", e => { if (!langBox.contains(e.target)) toggleLang(false); });
    addEventListener("keydown", e => { if (e.key === "Escape") toggleLang(false); });

    // после смены языка обновляем всё, что собирается скриптом
    document.addEventListener("langchange", () => {
      renderLang();
      updateSecretsUI();
      loadReviews();
      $$(".nav a").forEach(a => { a.style.minWidth = ""; });
      if (backBtn) backBtn.textContent = t("back.secrets");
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
    const latStep = small ? 5 : 2.5, lonStep = small ? 4 : 2.5;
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
      const dpr = Math.min(devicePixelRatio || 1, 2);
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
      if (now - last < 28) return; // ~35 кадров/с — плавно и экономно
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
    let tick = false;
    const update = () => {
      tick = false;
      const r = track.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      bar.style.transform = `scaleX(${p})`;
      setStage(Math.min(4, 1 + Math.floor(p * 4 * .9999)));
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
    // клик по шагу — прокрутка к нему
    steps.forEach(s => s.addEventListener("click", () => {
      const k = Number(s.dataset.step) - 1;
      const top = track.getBoundingClientRect().top + scrollY;
      const total = track.offsetHeight - innerHeight;
      scrollTo({ top: top + total * (k + .5) / 4, behavior: reduceMotion ? "auto" : "smooth" });
    }));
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
    const st = { type: "business", pages: PLAN.types.business.pages, langs: 1, feats: new Set(), urgent: false };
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

    const message = () => {
      const r = compute();
      const feats = [...st.feats].map(k => t("calc.f." + k)).join(", ") || t("calc.none");
      return t("calc.msg", { type: t("calc.t." + st.type), pages: st.pages, langs: st.langs, features: feats, urgent: st.urgent ? t("calc.urgentMsg") : "", days: r.days });
    };
    root.querySelector(".calc__send").addEventListener("click", async e => {
      const b = e.target.closest("[data-send]");
      if (!b) return;
      const msg = message();
      if (b.dataset.send === "wa") window.open(`https://wa.me/48786946055?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      else if (b.dataset.send === "tg") { await copyText(msg); window.open("https://t.me/+48786946055", "_blank", "noopener"); showToast(t("calc.tgCopied")); }
      else if (b.dataset.send === "vb") { await copyText(msg); showToast(t("calc.vbCopied")); location.href = "viber://chat?number=%2B380679462344"; }
      else { mailBody = msg; openModal($("#mailModal")); }
    });

    pagesEl.value = st.pages; fill(pagesEl); fill(langsEl);
    buildUI(); render();
    document.addEventListener("langchange", () => { buildUI(); render(); });
  })();

  /* =========================================================
     4) 3D-ГАЛЕРЕЯ ПРОЕКТОВ
     ========================================================= */
  (function initGallery() {
    const stage = $("#g3dStage");
    if (!stage) return;
    const DEMO = "https://vpauk81.github.io/WEBWORKS/demos/";
    // img — путь к скриншоту проекта (например "images/projects/autoservice.jpg"); пусто — анимированная иллюстрация
    const P = [
      { key: "esp32", name: "ESP32 Firmware Studio", url: "https://luminous-profiterole.netlify.app/", g: ["#0b3b37", "#3ee6b4"], live: true, img: "images/projects/ESP32S3N16R8.jpg", fit: "contain", w: 640, h: 640 },
      { key: "autoservice", name: "AutoService", url: DEMO + "autoservice/index.html", g: ["#0f2a6b", "#38bdf8"], img: "" },
      { key: "barbershop", name: "Crown & Blade", url: DEMO + "barbershop/index.html", g: ["#2e1d0c", "#f59e0b"], img: "" },
      { key: "electronics", name: "VoltForge", url: DEMO + "electronics/index.html", g: ["#24205e", "#a78bfa"], img: "" },
      { key: "business", name: "OrderFlow", url: DEMO + "business-tools/index.html", g: ["#123d22", "#a3e635"], img: "" },
      { key: "forms", name: "ClearForm", url: DEMO + "contact-forms/index.html", g: ["#0c3b4d", "#67e8f9"], img: "" },
      { key: "beauty", name: "Bloom", url: DEMO + "women/index.html", g: ["#5a1159", "#ff6bcb"], img: "" }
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

    stage.innerHTML = P.map((p, i) => `
      <article class="g3d__card" data-i="${i}" tabindex="0">
        <div class="g3d__inner" style="--g1:${p.g[0]};--g2:${p.g[1]}">
          <div class="g3d__art">
            ${p.img ? `<span class="g3d__photo${p.fit === "contain" ? " is-contain" : ""}" role="img" aria-label="${esc(p.name)}" style="background-image:url(${esc(p.img)})"></span>` : `<span class="g3d__halo"></span><i class="g3d__dust"></i><i class="g3d__dust d2"></i><i class="g3d__dust d3"></i><div class="g3d__scene">${ART[p.key] || ""}</div>`}
            <span class="g3d__badge${p.live ? " live" : ""}" data-badge></span><span class="g3d__shine"></span><span class="g3d__flash"></span>
          </div>
          <div class="g3d__info"><small data-cat></small><h3>${esc(p.name)}</h3><a class="g3d__open" href="${p.url}" target="_blank" rel="noopener" draggable="false" data-open></a></div>
          <span class="g3d__dim"></span>
        </div>
      </article>`).join("");
    const cards = $$(".g3d__card", stage), dims = cards.map(c => c.querySelector(".g3d__dim")), dots = $("#g3dDots");
    dots.innerHTML = P.map((p, i) => `<button type="button" data-dot="${i}" aria-label="${esc(p.name)}"></button>`).join("");
    const n = P.length;
    let idx = 0, pos = 0, target = 0, vel = 0, raf = 0, drag = null, swiped = false;

    const texts = () => cards.forEach((c, i) => {
      c.querySelector("[data-cat]").textContent = t("gal.c." + P[i].key);
      c.querySelector("[data-badge]").textContent = P[i].live ? t("gal.live") : t("gal.demo");
      c.querySelector("[data-open]").textContent = t("gal.open");
    });
    const resetTilt = (c) => { const inner = c.querySelector(".g3d__inner"); inner.style.setProperty("--tx", "0deg"); inner.style.setProperty("--ty", "0deg"); c.querySelector(".g3d__shine").style.setProperty("--sx", "-120%"); };
    const mod = (v) => ((v % n) + n) % n;
    const wrap = (o) => mod(o + n / 2) - n / 2;
    const stepW = () => Math.min(stage.clientWidth * .26, 290);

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
        c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        c.style.zIndex = String(100 - Math.round(a * 10));
        c.style.opacity = op.toFixed(3);
        c.style.visibility = op <= 0 ? "hidden" : "visible";
        c.style.pointerEvents = op < .4 ? "none" : "auto";
        dims[i].style.opacity = Math.min(.62, a * .24).toFixed(3);
      });
    };
    const setActive = () => {
      const ni = mod(Math.round(target));
      if (ni === idx && cards[idx].classList.contains("is-active")) return;
      idx = ni;
      cards.forEach((c, i) => { c.classList.toggle("is-active", i === idx); if (i !== idx) resetTilt(c); });
      $$("button", dots).forEach((d, i) => d.classList.toggle("active", i === idx));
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
    const openActive = () => window.open(P[idx].url, "_blank", "noopener");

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
      else if (!e.target.closest("[data-open]")) openActive();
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
    function sync() { clearInterval(timer); if (visible && !hover && !reduceMotion) timer = setInterval(() => { if (!drag) go(idx + 1); }, 4600); }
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
    let busy = false, greeted = false;
    const used = new Set();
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
      chips.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(n =>
        `<button type="button" data-q="${n}" class="${used.has(n) ? "used" : ""}"${busy ? " disabled" : ""}>${esc(t("ask.q" + n))}</button>`).join("") +
        `<button type="button" class="ask__cta" data-contact${busy ? " disabled" : ""}>${esc(t("ask.contact"))}</button>`;
    };
    const add = (cls) => { const d = document.createElement("div"); d.className = cls; log.appendChild(d); scrollLog(); return d; };
    const answer = (n) => {
      busy = true; used.add(n); renderChips();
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
    chips.addEventListener("click", e => {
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
