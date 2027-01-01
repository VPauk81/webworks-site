/* Статистика игры для таблицы WebWorks (лист Visits, столбец «Играли в игру»).
   Работает только если игру открыли с главного сайта (в ссылке есть ?vid=номер визита). Без имени, без IP.
   Шлёт: «начал играть» (первое касание игры), «играл — сколько» каждые 20 секунд и при выходе. */
(function () {
  try {
    var q = new URLSearchParams(location.search), vid = q.get("vid") || "";
    try { if (vid) sessionStorage.setItem("ww_game_vid", vid); else vid = sessionStorage.getItem("ww_game_vid") || ""; } catch (e) {}
    if (!/^[A-Za-z0-9_-]{6,60}$/.test(vid)) return;
    if (!/^(www\.)?webworks-studio\.com$|^(127\.0\.0\.1|localhost)$/.test(location.hostname) || navigator.webdriver || /Headless|Lighthouse/i.test(navigator.userAgent)) return;
    var URL_ = "https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec";
    var playing = false, secs = 0, tick = 0, t0 = 0, lastSent = 0;
    function send(state) {
      var body = new URLSearchParams();
      body.append("data", JSON.stringify({ type: "visit", event: "game_progress", gameState: state, gameSeconds: Math.round(secs + (t0 ? (Date.now() - t0) / 1000 : 0)), gameTs: Date.now(),
        visitId: vid, siteLang: q.get("lang") || "", diagnostic: /^(127\.0\.0\.1|localhost)$/.test(location.hostname), site: "main", pageUrl: location.href, userAgent: navigator.userAgent,
        timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone || ""), browserLang: navigator.language || "" }));
      try { fetch(URL_, { method: "POST", body: body, keepalive: true }).catch(function () {}); } catch (e) {}
    }
    function start() {
      if (playing) return; playing = true; t0 = Date.now(); send("play");
      // каждые 20 с записываем «Играл — сколько»: если вкладку закроют и сигнал выхода не дойдёт, в таблице останется последнее время
      tick = setInterval(function () { if (!document.hidden && t0) send("left"); }, 20000);
    }
    function stop(state) { if (!playing) return; if (t0) { secs += (Date.now() - t0) / 1000; t0 = 0; } send(state); }
    // «начал играть» = первое касание игры (не кнопки меню), а не просто открытие страницы и выбор «Малыш / Ребёнок»
    addEventListener("pointerdown", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.tagName === "CANVAS" || !t.closest("button,a,input,select,textarea,label,#zr")) start();   // касание игры, а не кнопки меню
    }, true);
    document.addEventListener("visibilitychange", function () {
      if (!playing) return;
      if (document.hidden) stop("left"); else if (!t0) t0 = Date.now();
    });
    addEventListener("pagehide", function () { stop("left"); });
  } catch (e) {}
})();
