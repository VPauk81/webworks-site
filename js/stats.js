/*
  Статистика посещений → та же Google Таблица, что у портфолио WEBWORKS (лист «Visits», «Дашборд»).
  Те же события и тот же формат, что в WEBWORKS (js/script.js, VISIT TRACKING):
    «Я здесь» (pageview) · «Смена языка» (language_view) · «Открыли описание» / «Пишут свои данные» /
    «Отправили заявку» (форма заявки) · «Покинул сайт» (site_left).
  Пока вкладка открыта — раз в минуту «heartbeat»: в таблице у строки посетителя горит 🟢 (гаснет через 2 мин без сигнала).
  «Открыл пример» (demo_view) отправляет js/main.js — при клике по работе в галерее.
  ID визита — общий с портфолио (sessionStorage «ww_visit», его создаёт js/main.js и передаёт в портфолио как ?vid=…):
  в таблице посетитель — одна строка, даже если он перешёл с этого сайта в портфолио.
  Без имени и IP: только то, что и так знает браузер (язык, часовой пояс, источник перехода, устройство).
  Считаются только живой адрес webworks-studio.com и компьютер владельца (127.0.0.1 / localhost — строка «ДИАГНОСТИКА»);
  автоматические браузеры (тесты, Lighthouse) не считаются. Ошибка сети на сайт не влияет.
  Чтобы выключить статистику, поставьте STATS_ENABLED = false.
*/
(() => {
  "use strict";
  const STATS_ENABLED = true;
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec";

  const LIVE = /^(www\.)?webworks-studio\.com$/.test(location.hostname);
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  if (!STATS_ENABLED || !window.I18N || !(LIVE || LOCAL)) return;
  if (navigator.webdriver || /Headless|Lighthouse|PageSpeed/i.test(navigator.userAgent || "")) return;
  // обновили языковую страницу (/pl/ …) — она сразу уходит на «/» с выбором языка (js/i18n.js прячет её перед уходом):
  // здесь ничего не отправляем, «Я здесь» пришлёт уже главная
  if (document.documentElement.style.visibility === "hidden") return;

  /* ---------- визит: один на вкладку, общий с портфолио ---------- */
  const newId = () => "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const loadVisit = () => {
    let v = null;
    try { v = JSON.parse(sessionStorage.getItem("ww_visit") || "null"); } catch (e) {}
    if (!v || !v.id) v = { id: newId(), sent: {} };
    v.sent = v.sent || {};
    return v;
  };
  const saveVisit = (v) => { try { sessionStorage.setItem("ww_visit", JSON.stringify(v)); } catch (e) {} };

  const context = () => {
    const q = new URLSearchParams(location.search);
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return {
      siteLang: I18N.lang,
      browserLang: navigator.language || "",
      referrer: document.referrer || "",
      pageUrl: location.href,
      utmSource: q.get("utm_source") || "", utmMedium: q.get("utm_medium") || "", utmCampaign: q.get("utm_campaign") || "",
      timezone: tz,
      screen: screen.width + "x" + screen.height,
      device: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop",
      userAgent: navigator.userAgent,
      diagnostic: LOCAL,                       // компьютер владельца: в таблице — одна строка «ДИАГНОСТИКА»
      site: "main"                             // главный сайт (у ДИАГНОСТИКИ — значок 🌐; портфолио — 💼)
    };
  };
  const post = (payload) => {
    try {
      const body = new URLSearchParams();
      body.append("data", JSON.stringify(payload));
      fetch(SCRIPT_URL, { method: "POST", body, keepalive: true }).catch(() => {});
    } catch (e) { /* статистика никогда не ломает сайт */ }
  };
  // каждое событие — один раз за визит (смена языка — один раз на каждый язык)
  const send = (event, key = event) => {
    const v = loadVisit();
    if (v.sent[key]) return;
    v.sent[key] = 1;
    saveVisit(v);
    post(Object.assign({ type: "visit", event, visitId: v.id }, context()));
  };

  /* ---------- «Я здесь» и «Смена языка» ---------- */
  send("pageview");
  document.addEventListener("langchange", (e) => {
    const l = (e.detail && e.detail.lang) || I18N.lang;
    send("language_view", "language_view:" + l);
  });

  /* ---------- форма заявки (js/inquiry.js): открыли → вводят данные → отправили ---------- */
  const form = document.getElementById("projectForm");
  if (form) {
    const onForm = () => { if (form.classList.contains("is-open")) send("inquiry_form_opened"); };
    new MutationObserver(onForm).observe(form, { attributes: true, attributeFilter: ["class"] });
    onForm();
  }
  ["inquiryName", "inquiryEmail", "inquiryPhoneNumber"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", () => send("inquiry_started"), { once: true });
  });
  const status = document.getElementById("inquiryStatus");   // класс is-shown — только когда сервер подтвердил заявку
  if (status) {
    new MutationObserver(() => { if (status.classList.contains("is-shown")) send("inquiry_sent"); })
      .observe(status, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- «Я ещё на сайте»: пока вкладка открыта и видна — сигнал раз в минуту (в таблице у строки горит 🟢) ---------- */
  setInterval(() => {
    if (document.hidden) return;
    post(Object.assign({ type: "visit", event: "heartbeat", visitId: loadVisit().id }, context()));
  }, 60000);

  /* ---------- «Покинул сайт»: закрыл вкладку, ушёл или свернул браузер ---------- */
  let lastLeft = 0;
  const left = () => {
    const now = Date.now();
    if (now - lastLeft < 2000) return;         // pagehide и visibilitychange приходят парой
    lastLeft = now;
    const v = loadVisit();
    post(Object.assign({ type: "visit", event: "site_left", visitId: v.id }, context()));
    // вернулся (обновил страницу, открыл вкладку снова) — в таблице снова «Я здесь», а не «Покинул сайт» последним
    delete v.sent.pageview;
    saveVisit(v);
  };
  // вкладку снова открыли, не перезагружая страницу (свернул и развернул браузер)
  document.addEventListener("visibilitychange", () => { if (!document.hidden) send("pageview"); });
  addEventListener("pageshow", (e) => { if (e.persisted) send("pageview"); });   // возврат кнопкой «Назад»
  addEventListener("pagehide", left);
  document.addEventListener("visibilitychange", () => { if (document.hidden) left(); });
})();
