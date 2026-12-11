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
  const newId = () => "V-" + Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
  const loadVisit = () => {
    let v = null;
    try { v = JSON.parse(sessionStorage.getItem("ww_visit") || "null"); } catch (e) {}
    if (!v || !v.id) v = { id: newId(), sent: {} };
    v.sent = v.sent || {};
    // один посетитель (устройство) — одна строка в таблице: номер хранится в браузере и общий для всех вкладок и заходов
    if (!LOCAL) try {   // (ДИАГНОСТИКА — как раньше)
      let d = localStorage.getItem("ww_device");
      if (!d) { d = v.id; localStorage.setItem("ww_device", d); }
      v.id = d;
    } catch (e) {}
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
  const send = (event, key = event, extra) => {
    const v = loadVisit();
    if (v.sent[key]) return;
    v.sent[key] = 1;
    saveVisit(v);
    post(Object.assign({ type: "visit", event, visitId: v.id }, context(), extra));
  };

  /* ---------- «Я здесь» и «Смена языка» ---------- */
  send("pageview", "pageview", { fresh: true });   // fresh: страницу открыли заново (не возврат во вкладку) — для ДИАГНОСТИКИ в таблице это новый вход
  document.addEventListener("langchange", (e) => {
    const l = (e.detail && e.detail.lang) || I18N.lang;
    // каждая смена языка — отдельное событие (в таблице каждый раз «Сменил язык 🔴» на 3 секунды)
    post(Object.assign({ type: "visit", event: "language_view", visitId: loadVisit().id }, context()));
    // через 3 секунды красный «Сменил язык» в таблице сменится на «Смотрит сайт 🔵»
    // (сигнал дважды: первый мог прийти раньше, чем красный шар отстоял свои 3 секунды)
    [3300, 7000].forEach((ms) => setTimeout(() => { if (!document.hidden) post(Object.assign({ type: "visit", event: "heartbeat", visitId: loadVisit().id, viewing: introFinished() }, context())); }, ms));
  });

  /* ---------- форма заявки (js/inquiry.js): открыли → вводят данные → отправили ---------- */
  // У каждого посетителя в своей строке таблицы и по кругу: открыли форму → начали писать → перестали (через 5 с без ввода) →
  // снова «Смотрит сайт»; закрыли форму → «Смотрит сайт»; отправили заявку → «Отправили заявку»
  const ping = (event) => post(Object.assign({ type: "visit", event, visitId: loadVisit().id }, context()));
  const form = document.getElementById("projectForm");
  if (form) {
    let wasOpen = false;
    const onForm = () => {
      const open = form.classList.contains("is-open");
      if (open && !wasOpen) ping("inquiry_form_opened");
      if (!open && wasOpen) ping("inquiry_form_closed");
      wasOpen = open;
    };
    new MutationObserver(onForm).observe(form, { attributes: true, attributeFilter: ["class"] });
    onForm();
  }
  let typing = false, idleTimer = 0;
  ["inquiryName", "inquiryEmail", "inquiryPhoneNumber", "inquiryMessage"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      if (!typing) { typing = true; ping("inquiry_started"); }
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { typing = false; ping("inquiry_idle"); }, 5000);
    });
  });
  const status = document.getElementById("inquiryStatus");   // класс is-shown — только когда сервер подтвердил заявку
  if (status) {
    let wasShown = false;
    new MutationObserver(() => {
      const shown = status.classList.contains("is-shown");
      if (shown && !wasShown) { clearTimeout(idleTimer); typing = false; ping("inquiry_sent"); }
      wasShown = shown;
    }).observe(status, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- «Сайт показан»: выбрали язык, заставка и приветствие прошли — в таблице «Я здесь» меняется на «Смотрит сайт 🔵» ---------- */
  const introFinished = () => !document.getElementById("preloader") || document.body.classList.contains("intro-done");
  const sendView = () => { if (introFinished() && !document.hidden) send("site_view"); };
  new MutationObserver(sendView).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  sendView();

  /* ---------- «Я ещё на сайте»: пока вкладка открыта и видна — сигнал раз в минуту (в таблице у строки горит шар) ----------
     (ДИАГНОСТИКА: в таблице «Смотрит сайт 🔵»; сколько смотрел — показывается в конце, в «Покинул сайт – 20:59 00:55») */
  const beat = () => post(Object.assign({ type: "visit", event: "heartbeat", visitId: loadVisit().id, viewing: introFinished() }, context()));
  setInterval(() => {
    if (document.hidden) return;
    if (!document.hasFocus()) return;   // окно сайта не в фокусе (открыт пример в другом окне) — не «возвращаем» строку на главный сайт
    beat();
  }, 60000);
  // вернулись в окно сайта (пример был открыт в другом окне, вкладка при этом не скрывалась) — строка сразу возвращается в «Смотрит сайт 🔵»
  addEventListener("focus", () => { if (!document.hidden) beat(); });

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
    delete v.sent.site_view;
    saveVisit(v);
  };
  // вкладку снова открыли, не перезагружая страницу (свернул и развернул браузер)
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { send("pageview"); sendView(); } });
  addEventListener("pageshow", (e) => { if (e.persisted) { send("pageview"); sendView(); } });   // возврат кнопкой «Назад»
  addEventListener("pagehide", left);
  document.addEventListener("visibilitychange", () => { if (document.hidden) left(); });
})();
