/* Кабинет WebWorks: заявки клиентов, приглашения на отзыв, цены, модерация отзывов */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = iso => new Date(iso).toLocaleString("ru-RU", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const stars = n => "★".repeat(n) + "☆".repeat(5 - n);

  // названия — как в конструкторе на сайте
  const TYPE = { landing: "🚀 Лендинг", business: "💼 Сайт-визитка", corp: "🏢 Корпоративный сайт", shop: "🛒 Интернет-магазин", tool: "🧮 Калькулятор / конфигуратор" };
  const FEAT = { form: "Форма заявок + уведомления", calc: "Онлайн-калькулятор", sheets: "Google Sheets", pay: "Онлайн-оплата",
    blog: "Блог / новости", seo: "SEO-настройка", wow: "«Вау»-анимации", support: "Поддержка после запуска" };
  const CHANNEL = { wa: "WhatsApp", tg: "Telegram", vb: "Viber", mail: "Почта", price_wa: "WhatsApp (из окна цен)", form: "Форма заявки (→ таблица)" };
  const LANG = { ru: "🇷🇺 RU", en: "🇬🇧 EN", pl: "🇵🇱 PL", de: "🇩🇪 DE", fr: "🇫🇷 FR", it: "🇮🇹 IT", es: "🇪🇸 ES" };
  const DEFAULTS = { types: { landing: 250, business: 500, corp: 1000, shop: 1600, tool: 700 }, extraPage: 40, extraLang: 100,
    features: { form: 80, calc: 250, sheets: 150, pay: 200, blog: 150, seo: 120, wow: 200, support: null }, urgent: 30, rates: { PLN: 4.25, USD: 1.15 } };
  const INVITE_MSG = {
    ru: "Здравствуйте, {name}! Спасибо за совместную работу 🙏 Буду очень благодарен, если оставите короткий отзыв — это займёт минуту:",
    en: "Hello {name}! Thank you for working with me 🙏 I'd be very grateful if you left a short review — it takes just a minute:",
    pl: "Dzień dobry {name}! Dziękuję za współpracę 🙏 Będę bardzo wdzięczny za krótką opinię — to zajmie minutę:",
    de: "Hallo {name}! Danke für die Zusammenarbeit 🙏 Ich wäre sehr dankbar für eine kurze Bewertung — das dauert nur eine Minute:",
    fr: "Bonjour {name} ! Merci pour notre collaboration 🙏 Je serais très reconnaissant si vous laissiez un court avis — cela prend une minute :",
    it: "Ciao {name}! Grazie per aver lavorato con me 🙏 Ti sarei molto grato se lasciassi una breve recensione — ci vuole un minuto:",
    es: "¡Hola, {name}! Gracias por trabajar conmigo 🙏 Te agradecería mucho una breve opinión — solo te llevará un minuto:"
  };

  let token = sessionStorage.getItem("ww_admin") || "";
  let tab = "leads";
  let data = { reviews: [], leads: [], invites: [], prices: DEFAULTS };
  let msgLang = localStorage.getItem("ww_admin_msglang") || "ru";

  async function api(method, url, body) {
    const opt = { method, headers: { "X-Admin-Token": token }, cache: "no-store" };
    if (body) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
    const res = await fetch(url, opt);
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) { logout("Неверный пароль"); throw new Error("401"); }
    if (!res.ok) throw new Error(json.error || "Ошибка сервера");
    if (method !== "GET" && /^\/api\/admin\/(prices|reviews)/.test(url)) watchSync();
    return json;
  }

  /* ---------- Отправка на GitHub: показываем, ушли ли изменения ---------- */
  let syncTimer = null;
  function syncBadge(text, color) {
    let el = document.getElementById("syncBadge");
    if (!el) {
      el = document.createElement("div");
      el.id = "syncBadge";
      el.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:9999;max-width:min(420px,calc(100vw - 32px));padding:12px 16px;border-radius:12px;background:#15151f;border:1px solid #333;font:14px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)";
      document.body.appendChild(el);
    }
    el.textContent = text; el.style.color = color; el.hidden = false;
  }
  function watchSync(tries = 0) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      let s;
      try { s = await (await fetch("/api/admin/sync", { headers: { "X-Admin-Token": token }, cache: "no-store" })).json(); }
      catch { return; }
      if (!s.enabled) return;
      if (s.state === "pending" && tries < 40) { syncBadge("⏳ " + s.msg, "#ddd"); return watchSync(tries + 1); }
      if (s.state === "ok") { syncBadge("✓ " + s.msg, "#5be3a0"); setTimeout(() => { const el = document.getElementById("syncBadge"); if (el) el.hidden = true; }, 6000); }
      else if (s.state === "error") syncBadge("✗ " + s.msg, "#ff7a7a");
    }, tries ? 1500 : 500);
  }

  async function load() {
    // сначала отзывы: при этом кабинет забирает новые отзывы из таблицы и отмечает приглашения использованными
    const reviews = await api("GET", "/api/admin/reviews");
    const [leads, invites, prices] = await Promise.all([
      api("GET", "/api/admin/leads"), api("GET", "/api/admin/invites"), api("GET", "/api/admin/prices")]);
    data = { reviews, leads, invites, prices };
    $("#login").hidden = true; $("#panel").hidden = false; $("#logout").hidden = false;
    render();
  }

  // раз в 30 секунд, пока вкладка открыта, подтягиваем новые отзывы и обновляем статусы приглашений
  setInterval(() => {
    if (document.hidden || $("#panel").hidden || tab === "prices") return;
    if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    load().catch(() => {});
  }, 30000);

  function logout(msg = "") {
    token = "";
    sessionStorage.removeItem("ww_admin");
    $("#login").hidden = false; $("#panel").hidden = true; $("#logout").hidden = true;
    $("#loginNote").textContent = msg;
    $("#loginNote").classList.toggle("error", !!msg);
  }

  const money = (v, cur) => v == null ? "—" : new Intl.NumberFormat("ru-RU", { style: "currency", currency: cur || "EUR", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(v);
  // ссылка ведёт на страницу того же языка, что и текст письма: English — «/», остальные — «/pl/», «/de/» …
  const MAIL_MSG = {
    ru: { subject: "Оставьте отзыв о работе с WebWorks", btn: "Оставить отзыв", text: "Здравствуйте, {name}! Спасибо, что выбрали WebWorks. Будем очень благодарны, если вы оставите отзыв о нашей работе — это займёт минуту." },
    en: { subject: "Please leave a review for WebWorks", btn: "Leave a review", text: "Hello {name}! Thank you for choosing WebWorks. We would be very grateful if you left a review of our work — it takes just a minute." },
    de: { subject: "Bitte bewerten Sie WebWorks", btn: "Bewertung abgeben", text: "Hallo {name}! Danke, dass Sie sich für WebWorks entschieden haben. Wir freuen uns über Ihre Bewertung — das dauert nur eine Minute." },
    fr: { subject: "Laissez un avis sur WebWorks", btn: "Laisser un avis", text: "Bonjour {name} ! Merci d'avoir choisi WebWorks. Nous serions ravis que vous laissiez un avis sur notre travail — cela prend une minute." },
    es: { subject: "Deja una reseña sobre WebWorks", btn: "Dejar una reseña", text: "¡Hola {name}! Gracias por elegir WebWorks. Te agradeceremos mucho que dejes una reseña de nuestro trabajo: solo toma un minuto." },
    pl: { subject: "Zostaw opinię o WebWorks", btn: "Dodaj opinię", text: "Cześć {name}! Dziękujemy za wybór WebWorks. Będziemy wdzięczni za opinię o naszej pracy — zajmie to minutę." },
    it: { subject: "Lascia una recensione su WebWorks", btn: "Lascia una recensione", text: "Ciao {name}! Grazie per aver scelto WebWorks. Ci farebbe molto piacere una tua recensione sul nostro lavoro: ci vuole solo un minuto." }
  };
  const inviteLink = inv => `${location.origin}/${INVITE_MSG[msgLang] && msgLang !== "en" ? msgLang + "/" : ""}?review=${inv.token}&n=${encodeURIComponent(inv.name)}`;
  const inviteText = inv => (INVITE_MSG[msgLang] || INVITE_MSG.ru).replace("{name}", inv.name);

  /* ---------- Заявки клиентов ---------- */
  function viewLeads() {
    const L = data.leads, sends = L.filter(x => x.kind === "send"), views = L.filter(x => x.kind === "price");
    const top = Object.entries(L.reduce((a, x) => (a[x.type] = (a[x.type] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1])[0];
    const head = `
      <div class="admin__head"><div><h2>Что выбирают клиенты</h2>
        <p>Каждый раз, когда посетитель открывает окно цен или отправляет запрос из конструктора, здесь появляется его выбор. Имя, телефон и IP не сохраняются — только параметры проекта.</p></div>
        ${L.length ? `<button class="btn btn--ghost btn--sm danger" data-act="clearleads"><span>Очистить всё</span></button>` : ""}</div>
      <div class="stats">
        <div><b>${sends.length}</b><span>отправили запрос</span></div>
        <div><b>${views.length}</b><span>смотрели цены</span></div>
        <div><b>${top ? esc(TYPE[top[0]].replace(/^\S+\s/, "")) : "—"}</b><span>самый популярный тип</span></div>
      </div>`;
    const items = L.map(x => `
      <article class="admin__item">
        <div class="admin__meta">
          <span>${x.kind === "send" ? `<span class="badge badge--send">📨 Отправил запрос · ${esc(CHANNEL[x.channel] || x.channel)}</span>` : `<span class="badge">👀 Смотрел цены</span>`}
            &nbsp;${esc(LANG[x.lang] || x.lang || "")}</span>
          <span>${esc(fmt(x.date))}</span>
        </div>
        <h3>${esc(TYPE[x.type] || x.type)}</h3>
        <div class="chips">
          <span>📄 Страниц: ${x.pages}</span><span>🌍 Языков: ${x.langs}</span>
          ${x.feats.map(f => `<span>${esc(FEAT[f] || f)}</span>`).join("")}
          ${x.urgent ? `<span style="color:#ffd166;border-color:rgba(255,209,102,.4)">⚡ Срочно</span>` : ""}
        </div>
        <div class="lead__sum"><b>≈ ${esc(money(x.price, x.currency))}</b><span style="color:var(--muted)">срок ~${x.days} дн.</span>
          <button class="btn btn--ghost btn--sm danger" data-act="dellead" data-id="${esc(x.id)}" style="margin-left:auto"><span>Удалить</span></button></div>
      </article>`).join("");
    return head + (items ? `<div class="admin__list">${items}</div>` : `<div class="admin__empty">Пока никто не открывал цены и не отправлял запрос из конструктора</div>`);
  }

  /* ---------- Приглашения на отзыв ---------- */
  function viewInvites() {
    const langOpts = Object.keys(INVITE_MSG).map(l => `<option value="${l}"${l === msgLang ? " selected" : ""}>${LANG[l]}</option>`).join("");
    const form = `
      <div class="admin__head"><div><h2>Пригласить клиента оставить отзыв</h2>
        <p>Создайте личную ссылку и отправьте клиенту. Он откроет сайт — форма отзыва появится сама, с приветствием по имени. Отзыв получит отметку «✓ Проверенный клиент», а ссылка сработает только один раз.</p></div></div>
      <form class="card" id="inviteForm">
        <div class="grid2">
          <label class="field">Имя клиента (так он увидит приветствие)<input name="name" maxlength="60" required placeholder="например, Анна"></label>
          <label class="field">Заметка для себя (видно только вам)<input name="note" maxlength="200" placeholder="например, сайт для кофейни, март"></label>
        </div>
        <div class="admin__actions" style="margin-top:16px">
          <button class="btn btn--primary btn--sm" type="submit"><span>Создать ссылку</span></button>
          <label class="field" style="flex-direction:row;align-items:center;gap:10px;margin-left:auto">Язык сообщения
            <select id="msgLang">${langOpts}</select></label>
        </div>
      </form>`;
    const items = data.invites.map(inv => {
      const link = inviteLink(inv), text = inviteText(inv), full = `${text} ${link}`;
      return `
      <article class="admin__item">
        <div class="admin__meta">
          <span>${inv.used ? (data.reviews.some(r => r.id === inv.reviewId && r.status === "approved")
            ? `<span class="badge badge--ok">✅ Опубликован ✓</span>`
            : `<span class="badge badge--ok">✅ Клиент оставил отзыв ${esc(fmt(inv.usedDate))}${data.reviews.some(r => r.id === inv.reviewId) ? " — ⏳ Отзыв на проверке" : ""}</span>`) : `<span class="badge badge--wait">⏳ Ждёт отзыва</span>`}</span>
          <span>создано ${esc(fmt(inv.created))}</span>
        </div>
        <h3>${esc(inv.name)}</h3>${inv.note ? `<small>${esc(inv.note)}</small>` : ""}
        ${inv.used ? "" : `
        <div class="link"><input readonly value="${esc(link)}"></div>
        <div class="admin__actions" style="margin-bottom:10px">
          <input class="mailto" data-id="${esc(inv.id)}" type="email" placeholder="Email клиента" value="${esc(inv.emailed || "")}" style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid var(--line,#ccd);background:transparent;color:inherit">
          <button class="btn btn--primary btn--sm" type="button" data-act="mailinv" data-id="${esc(inv.id)}"><span>✉️ Отправить письмом</span></button>
          ${inv.emailed ? `<small>✓ отправлено ${esc(inv.emailed)}, ${esc(fmt(inv.emailedDate))}</small>` : ""}
        </div>
        <div class="admin__actions">
          <a class="share share--wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(full)}">WhatsApp</a>
          <a class="share share--tg" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}">Telegram</a>
          <a class="share share--vb" href="viber://forward?text=${encodeURIComponent(full)}">Viber</a>
          <button class="share share--copy" type="button" data-act="copy" data-text="${esc(full)}">📋 Копировать текст</button>
          <button class="btn btn--ghost btn--sm danger" data-act="delinv" data-id="${esc(inv.id)}" style="margin-left:auto"><span>Удалить</span></button>
        </div>`}
        ${inv.used ? `<div class="admin__actions" style="margin-top:12px"><button class="btn btn--ghost btn--sm" data-act="gotab" data-tab="pending"><span>К отзывам →</span></button>
          <button class="btn btn--ghost btn--sm danger" data-act="delinv" data-id="${esc(inv.id)}"><span>Удалить</span></button></div>` : ""}
      </article>`;
    }).join("");
    return form + (items ? `<div class="admin__list">${items}</div>` : `<div class="admin__empty">Приглашений пока нет — создайте первое выше</div>`);
  }

  /* ---------- Цены ---------- */
  const conv = (eur, cur) => {
    const R = data.prices.liveRates || data.prices.rates || DEFAULTS.rates, r = cur === "PLN" ? R.PLN : R.USD, step = cur === "PLN" ? 50 : 10;
    return Math.round(eur * r / step) * step;
  };
  function priceRow(label, name, val, allowEmpty) {
    const v = val == null ? "" : val;
    return `<tr><td>${esc(label)}</td>
      <td><input type="number" min="0" step="1" name="${name}" value="${esc(v)}"${allowEmpty ? ' placeholder="договорная"' : " required"}> €</td>
      <td class="conv" data-conv="${name}">${val == null ? "по договорённости" : `${money(conv(val, "PLN"), "PLN")} · ${money(conv(val, "USD"), "USD")}`}</td></tr>`;
  }
  function viewPrices() {
    const P = data.prices;
    return `
      <div class="admin__head"><div><h2>Цены на сайте</h2>
        <p>Цены вводятся в евро. Злотые и доллары сайт считает сам по курсу ниже и округляет: злотые — до 50, доллары — до 10. После сохранения посетители сразу видят новые цены.</p></div>
        ${P.updated ? `<span class="saved">обновлено ${esc(fmt(P.updated))}</span>` : `<span class="saved" style="color:var(--muted)">сейчас стандартные цены</span>`}</div>
      <form class="card" id="priceForm">
        <table class="ptable">
          <tr><th>Тип сайта</th><th>Цена «от»</th><th>≈ zł · $</th></tr>
          ${Object.keys(TYPE).map(k => priceRow(TYPE[k], "types." + k, P.types[k])).join("")}
          <tr><th style="padding-top:18px">Дополнительно</th><th></th><th></th></tr>
          ${priceRow("Каждая страница сверх включённых", "extraPage", P.extraPage)}
          ${priceRow("Каждый язык сверх первого", "extraLang", P.extraLang)}
          ${Object.keys(FEAT).map(k => priceRow(FEAT[k] + (k === "support" ? " (пусто = по договорённости)" : ""), "features." + k, P.features[k], k === "support")).join("")}
        </table>
        <div class="grid2" style="margin-top:20px">
          <label class="field">⚡ Наценка за срочность, %<input type="number" min="0" max="300" step="1" name="urgent" value="${esc(P.urgent)}" required></label>
          <span></span>
          <p class="full" style="grid-column:1/-1;margin:0;opacity:.85">${P.liveRates ? `💱 Курс обновляется автоматически (zł — НБП на ${esc(P.liveRates.plnDate || P.liveRates.date)}, $ — ЕЦБ на ${esc(P.liveRates.date)}): 1 € = ${esc(P.liveRates.PLN)} zł · 1 € = ${esc(P.liveRates.USD)} $. Поля ниже — запасной курс, если нет интернета.` : `⚠ Не удалось получить курс ЕЦБ — на сайте сейчас используется курс из полей ниже.`}</p>
          <label class="field">Запасной курс: злотых за 1 €<input type="number" min="0.01" step="0.01" name="rates.PLN" value="${esc(P.rates.PLN)}" required></label>
          <label class="field">Запасной курс: долларов за 1 €<input type="number" min="0.01" step="0.01" name="rates.USD" value="${esc(P.rates.USD)}" required></label>
        </div>
        <div class="admin__actions" style="margin-top:22px">
          <button class="btn btn--primary btn--sm" type="submit"><span>Сохранить цены</span></button>
          <button class="btn btn--ghost btn--sm" type="button" data-act="defaults"><span>Вернуть стандартные</span></button>
          <span class="saved" id="priceSaved"></span>
        </div>
      </form>`;
  }
  const readPriceForm = (f) => {
    const g = n => f.elements[n].value.trim();
    const out = { types: {}, features: {}, rates: {} };
    Object.keys(TYPE).forEach(k => { out.types[k] = g("types." + k); });
    Object.keys(FEAT).forEach(k => { const v = g("features." + k); out.features[k] = v === "" ? null : v; });
    out.extraPage = g("extraPage"); out.extraLang = g("extraLang"); out.urgent = g("urgent");
    out.rates.PLN = g("rates.PLN"); out.rates.USD = g("rates.USD");
    return out;
  };

  /* ---------- Отзывы ---------- */
  function viewReviews() {
    const list = data.reviews.filter(r => r.status === tab);
    const items = list.map(r => `
      <article class="admin__item">
        <div class="admin__meta"><span class="stars">${stars(r.rating)} ${r.verified ? `&nbsp;<span class="badge badge--ok">✓ по приглашению</span>` : ""}</span><span>${esc(fmt(r.date))}</span></div>
        <h3>${esc(r.name)}</h3>${r.role ? `<small>${esc(r.role)}</small>` : ""}
        <p>${esc(r.text)}</p>
        <div class="admin__reply">
          <label for="rp-${esc(r.id)}">${r.reply && r.reply.text ? "Ваш ответ клиенту" : "Ответить клиенту"}</label>
          <textarea id="rp-${esc(r.id)}" data-reply="${esc(r.id)}" maxlength="1000" placeholder="Спасибо за отзыв! …">${esc((r.reply && r.reply.text) || "")}</textarea>
          <small>Ответ показывается на сайте под отзывом (на всех языках сайта, переводится автоматически)${r.status === "approved" ? "" : " — когда отзыв будет опубликован"}. Пустое поле — убрать ответ.</small>
          <button class="btn btn--ghost btn--sm" data-act="reply" data-id="${esc(r.id)}"><span>${r.reply && r.reply.text ? "Сохранить ответ" : "Отправить ответ"}</span></button>
        </div>
        <div class="admin__actions">
          ${r.status === "pending"
            ? `<button class="btn btn--primary btn--sm" data-act="approve" data-id="${esc(r.id)}"><span>Опубликовать</span></button>`
            : `<button class="btn btn--ghost btn--sm" data-act="hide" data-id="${esc(r.id)}"><span>Снять с публикации</span></button>`}
          <button class="btn btn--ghost btn--sm danger" data-act="delete" data-id="${esc(r.id)}"><span>Удалить</span></button>
        </div>
      </article>`).join("");
    return items ? `<div class="admin__list">${items}</div>` : `<div class="admin__empty">${tab === "pending" ? "Новых отзывов нет" : "Опубликованных отзывов пока нет"}</div>`;
  }

  function render() {
    $("#cLeads").textContent = data.leads.filter(x => x.kind === "send").length;
    $("#cInvites").textContent = data.invites.filter(x => !x.used).length;
    $("#cPending").textContent = data.reviews.filter(r => r.status === "pending").length;
    $("#cApproved").textContent = data.reviews.filter(r => r.status === "approved").length;
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    $("#view").innerHTML = tab === "leads" ? viewLeads() : tab === "invites" ? viewInvites() : tab === "prices" ? viewPrices() : viewReviews();
  }

  $("#tabs").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) { tab = b.dataset.tab; render(); }
  });

  // живой пересчёт злотых и долларов при вводе цен
  $("#view").addEventListener("input", e => {
    const f = e.target.form;
    if (!f || f.id !== "priceForm") return;
    const P = readPriceForm(f);
    data.prices.rates = { PLN: Number(P.rates.PLN) || 0, USD: Number(P.rates.USD) || 0 };
    f.querySelectorAll("[data-conv]").forEach(td => {
      const v = f.elements[td.dataset.conv].value.trim();
      td.textContent = v === "" ? "по договорённости" : `${money(conv(Number(v), "PLN"), "PLN")} · ${money(conv(Number(v), "USD"), "USD")}`;
    });
  });
  $("#view").addEventListener("change", e => {
    if (e.target.id === "msgLang") { msgLang = e.target.value; localStorage.setItem("ww_admin_msglang", msgLang); render(); }
  });

  $("#view").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    try {
      if (f.id === "inviteForm") {
        await api("POST", "/api/admin/invites", { name: f.elements.name.value, note: f.elements.note.value });
        await load();
      } else if (f.id === "priceForm") {
        data.prices = { ...await api("POST", "/api/admin/prices", readPriceForm(f)), liveRates: data.prices.liveRates };
        render();
        $("#priceSaved").textContent = "✓ Сохранено";
      }
    } catch (err) { if (err.message !== "401") alert(err.message); }
  });

  $("#view").addEventListener("click", async e => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const { act, id } = b.dataset;
    try {
      if (act === "copy") {
        await navigator.clipboard.writeText(b.dataset.text).catch(() => {});
        b.textContent = "✓ Скопировано"; setTimeout(() => { b.textContent = "📋 Копировать текст"; }, 1600);
        return;
      }
      if (act === "gotab") { tab = b.dataset.tab; render(); return; }
      if (act === "defaults") {
        if (!confirm("Вернуть стандартные цены и курс? (сохранятся после нажатия «Сохранить цены»)")) return;
        data.prices = { ...JSON.parse(JSON.stringify(DEFAULTS)), updated: data.prices.updated, liveRates: data.prices.liveRates };
        render(); return;
      }
      if (act === "reply") {
        const box = document.querySelector(`textarea[data-reply="${id}"]`);
        await api("POST", `/api/admin/reviews/${id}/reply`, { text: box ? box.value : "" });
      }
      if (act === "approve") await api("POST", `/api/admin/reviews/${id}/approve`);
      if (act === "hide") await api("POST", `/api/admin/reviews/${id}/hide`);
      if (act === "delete") { if (!confirm("Удалить отзыв навсегда?")) return; await api("DELETE", `/api/admin/reviews/${id}`); }
      if (act === "dellead") await api("DELETE", `/api/admin/leads/${id}`);
      if (act === "clearleads") { if (!confirm("Удалить все заявки из списка?")) return; await api("DELETE", "/api/admin/leads"); }
      if (act === "mailinv") {
        const to = ($(`.mailto[data-id="${id}"]`).value || "").trim();
        if (!to) return alert("Введите email клиента");
        const inv = data.invites.find(x => x.id === id);
        const M = MAIL_MSG[msgLang] || MAIL_MSG.ru;
        b.disabled = true;
        try {
          await api("POST", `/api/admin/invites/${id}/email`, { to, lang: msgLang, subject: M.subject,
            text: M.text.replace("{name}", inv.name), btn: M.btn });
          alert("Письмо отправлено: " + to);
        } finally { b.disabled = false; }
      } else if (act === "delinv") { if (!confirm("Удалить приглашение? Ссылка перестанет работать.")) return; await api("DELETE", `/api/admin/invites/${id}`); }
      await load();
    } catch (err) { if (err.message !== "401") alert(err.message); }
  });

  $("#login").addEventListener("submit", async e => {
    e.preventDefault();
    token = e.target.password.value;
    try {
      await load();
      sessionStorage.setItem("ww_admin", token);
      e.target.reset();
    } catch (err) {
      if (err.message !== "401") { $("#loginNote").textContent = err.message; $("#loginNote").classList.add("error"); }
    }
  });
  $("#logout").addEventListener("click", () => logout());
  if (token) load().catch(() => {});
})();
