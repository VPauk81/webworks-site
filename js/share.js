/*
  «Поделиться сайтом» — полоса над подвалом с двумя кнопками:
   • «Копировать ссылку» — кладёт адрес сайта в буфер обмена;
   • «Поделиться» — окно выбора: WhatsApp, Telegram, Viber, Facebook, почта, копирование
     и (на телефонах и в браузерах, где это есть) системное меню «Поделиться» со всеми приложениями.
  Ссылка — всегда главная https://webworks-studio.com/: получатель попадает на окно выбора языка (правило владельца).
  Всё создаётся скриптом (разметки в HTML нет), стили — css/share.css. Язык меняется вместе с сайтом.
*/
(() => {
  "use strict";
  const footer = document.querySelector(".footer > .container");
  if (!footer || !window.I18N) return;

  const SITE = "https://webworks-studio.com";
  const TR = {
    en: { text: "Like the site? <b>Share it</b> with a friend", copy: "Copy link", share: "Share",
          copied: "Link copied ✓", copyFail: "Couldn’t copy — copy the address from the browser bar",
          title: "Where to send the link?", sub: "Choose a messenger — the link to the site will already be in the message.",
          other: "Other apps", otherSub: "your phone’s share menu", app: "in the app", web: "in the browser",
          mail: "Email", mailSub: "mail app", copySub: "paste it anywhere", copyBtn: "Copy",
          msg: "WebWorks — websites for business", viber: "If Viber didn’t open, the link is already copied — paste it in a chat",
          aria: "Share the site" },
    pl: { text: "Podoba Ci się strona? <b>Udostępnij ją</b> znajomym", copy: "Kopiuj link", share: "Udostępnij",
          copied: "Link skopiowany ✓", copyFail: "Nie udało się skopiować — skopiuj adres z paska przeglądarki",
          title: "Gdzie wysłać link?", sub: "Wybierz komunikator — link do strony będzie już w wiadomości.",
          other: "Inne aplikacje", otherSub: "menu udostępniania telefonu", app: "w aplikacji", web: "w przeglądarce",
          mail: "E-mail", mailSub: "aplikacja poczty", copySub: "i wklej gdziekolwiek", copyBtn: "Kopiuj",
          msg: "WebWorks — strony internetowe dla firm", viber: "Jeśli Viber się nie otworzył, link jest już skopiowany — wklej go w czacie",
          aria: "Udostępnij stronę" },
    ru: { text: "Понравился сайт? <b>Поделитесь</b> с друзьями", copy: "Копировать ссылку", share: "Поделиться",
          copied: "Ссылка скопирована ✓", copyFail: "Не удалось скопировать — скопируйте адрес из строки браузера",
          title: "Куда отправить ссылку?", sub: "Выберите мессенджер — ссылка на сайт уже будет в сообщении.",
          other: "Другие приложения", otherSub: "меню «Поделиться» телефона", app: "в приложении", web: "в браузере",
          mail: "Почта", mailSub: "почтовая программа", copySub: "и вставить куда угодно", copyBtn: "Копировать",
          msg: "WebWorks — сайты для бизнеса", viber: "Если Viber не открылся — ссылка уже скопирована, вставьте её в чат",
          aria: "Поделиться сайтом" },
    de: { text: "Gefällt Ihnen die Website? <b>Teilen Sie sie</b> mit Freunden", copy: "Link kopieren", share: "Teilen",
          copied: "Link kopiert ✓", copyFail: "Kopieren fehlgeschlagen — kopieren Sie die Adresse aus der Adresszeile",
          title: "Wohin soll der Link?", sub: "Wählen Sie einen Messenger — der Link zur Website steht schon in der Nachricht.",
          other: "Andere Apps", otherSub: "Teilen-Menü des Telefons", app: "in der App", web: "im Browser",
          mail: "E-Mail", mailSub: "Mail-Programm", copySub: "und überall einfügen", copyBtn: "Kopieren",
          msg: "WebWorks — Websites für Unternehmen", viber: "Falls Viber sich nicht geöffnet hat: Der Link ist schon kopiert — fügen Sie ihn im Chat ein",
          aria: "Website teilen" },
    fr: { text: "Le site vous plaît ? <b>Partagez-le</b> avec vos amis", copy: "Copier le lien", share: "Partager",
          copied: "Lien copié ✓", copyFail: "Copie impossible — copiez l’adresse depuis la barre du navigateur",
          title: "Où envoyer le lien ?", sub: "Choisissez une messagerie — le lien du site sera déjà dans le message.",
          other: "Autres applis", otherSub: "menu de partage du téléphone", app: "dans l’appli", web: "dans le navigateur",
          mail: "E-mail", mailSub: "appli de messagerie", copySub: "et collez-le où vous voulez", copyBtn: "Copier",
          msg: "WebWorks — sites web pour entreprises", viber: "Si Viber ne s’est pas ouvert, le lien est déjà copié — collez-le dans une discussion",
          aria: "Partager le site" },
    it: { text: "Ti piace il sito? <b>Condividilo</b> con gli amici", copy: "Copia link", share: "Condividi",
          copied: "Link copiato ✓", copyFail: "Impossibile copiare — copia l’indirizzo dalla barra del browser",
          title: "Dove inviare il link?", sub: "Scegli un’app di messaggi — il link al sito sarà già nel messaggio.",
          other: "Altre app", otherSub: "menu Condividi del telefono", app: "nell’app", web: "nel browser",
          mail: "E-mail", mailSub: "app di posta", copySub: "e incollalo ovunque", copyBtn: "Copia",
          msg: "WebWorks — siti web per aziende", viber: "Se Viber non si è aperto, il link è già copiato: incollalo in una chat",
          aria: "Condividi il sito" },
    es: { text: "¿Te gusta la web? <b>Compártela</b> con tus amigos", copy: "Copiar enlace", share: "Compartir",
          copied: "Enlace copiado ✓", copyFail: "No se pudo copiar — copia la dirección de la barra del navegador",
          title: "¿Dónde enviar el enlace?", sub: "Elige una app de mensajería — el enlace a la web ya estará en el mensaje.",
          other: "Otras apps", otherSub: "menú Compartir del teléfono", app: "en la app", web: "en el navegador",
          mail: "Correo", mailSub: "app de correo", copySub: "y pégalo donde quieras", copyBtn: "Copiar",
          msg: "WebWorks — páginas web para empresas", viber: "Si Viber no se abrió, el enlace ya está copiado: pégalo en un chat",
          aria: "Compartir la web" }
  };
  const tr = (k) => (TR[I18N.lang] || TR.en)[k];
  const url = () => SITE + "/";
  const enc = encodeURIComponent;
  const canNativeShare = typeof navigator.share === "function";

  /* ---------- значки (цвет фона — фирменный цвет сервиса) ---------- */
  const SVG = (d, extra = "") => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"${extra}>${d}</svg>`;
  const ICO = {
    copy:  SVG('<rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
    share: SVG('<circle cx="18" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="18.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" stroke="currentColor" stroke-width="1.8"/>'),
    wa:    SVG('<path d="M12 3.2a8.7 8.7 0 0 0-7.5 13.1L3.3 20.8l4.6-1.2A8.7 8.7 0 1 0 12 3.2Z" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.1 7.9c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.3 0 .6.6 1 1.4 1.8 2.5 2.4.3.2.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.3.1.4.2.4.4 0 .6-.3 1.3-.9 1.6-.6.3-1.4.5-3.2-.2-2.2-.9-3.7-3-3.9-3.3-.2-.3-1-1.4-1-2.6 0-1.2.6-1.8.9-2Z" fill="#fff"/>'),
    tg:    SVG('<path d="M20.6 4.3 3.4 11c-.9.4-.9 1.2 0 1.5l4.3 1.4 1.7 5.2c.2.6.9.8 1.4.4l2.4-2 4.5 3.3c.6.4 1.4.1 1.5-.6l2.7-13.6c.2-.9-.5-1.6-1.3-1.3ZM9.3 13.4l8.2-5.4-6.6 6.4-.3 3-1.3-4Z" fill="#fff"/>'),
    vb:    SVG('<path d="M12 2.8c-4.6 0-8.2 2.6-8.2 7.6 0 2.8 1.1 4.6 2.8 5.6v3.6c0 .5.6.8 1 .4l2.7-2.8c.5.1 1.1.1 1.7.1 4.6 0 8.2-2.4 8.2-6.9S16.6 2.8 12 2.8Z" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.2 7.2c.3-.2.7-.2.9.1l1 1.3c.2.3.2.7-.1.9l-.5.4c.4 1 1.2 1.9 2.2 2.4l.4-.5c.2-.3.6-.3.9-.1l1.3.9c.3.2.4.7.1 1l-.6.7c-.4.4-1 .5-1.5.3-2.2-.9-3.9-2.6-4.8-4.8-.2-.5 0-1.1.4-1.5l.3-.4Z" fill="#fff"/>'),
    fb:    SVG('<path d="M13.4 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.7v3h2.6V21h3.1Z" fill="#fff"/>'),
    mail:  SVG('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="m4.6 7.2 7.4 5.9 7.4-5.9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'),
    more:  SVG('<circle cx="5.5" cy="12" r="1.9" fill="#fff"/><circle cx="12" cy="12" r="1.9" fill="#fff"/><circle cx="18.5" cy="12" r="1.9" fill="#fff"/>')
  };

  /* ---------- полоса над подвалом ---------- */
  const bar = document.createElement("div");
  bar.className = "container share-bar";           // .container — те же боковые отступы, что у подвала
  bar.innerHTML = `
    <p class="share-bar__text" data-sh="text"></p>
    <div class="share-bar__btns">
      <button type="button" class="btn btn--ghost btn--sm" data-sh-copy>${ICO.copy}<span data-sh="copy"></span></button>
      <button type="button" class="btn btn--primary btn--sm" data-sh-open aria-haspopup="dialog">${ICO.share}<span data-sh="share"></span></button>
    </div>`;
  footer.parentNode.insertBefore(bar, footer);

  /* ---------- окно выбора ---------- */
  const OPTS = [
    { id: "wa",   name: "WhatsApp", c: "#25D366", sub: "app" },
    { id: "tg",   name: "Telegram", c: "#229ED9", sub: "app" },
    { id: "vb",   name: "Viber",    c: "#7360F2", sub: "app" },
    { id: "fb",   name: "Facebook", c: "#1877F2", sub: "web" },
    { id: "mail", name: null,       c: "#7c5cff", sub: "mailSub" },
    canNativeShare ? { id: "more", name: null, c: "#3a3a4a", sub: "otherSub" } : { id: "copy", name: null, c: "#3a3a4a", sub: "copySub" }
  ];
  const modal = document.createElement("div");
  modal.className = "modal"; modal.id = "shareModal"; modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="modal__backdrop" data-close></div>
    <div class="modal__dialog modal__dialog--share" role="dialog" aria-modal="true" aria-labelledby="shareTitle">
      <button class="modal__close" type="button" data-close>✕</button>
      <div class="mail-pick">
        <p class="eyebrow" data-sh="share"></p>
        <h3 class="form__title" id="shareTitle" data-sh="title"></h3>
        <p class="mail-pick__sub" data-sh="sub"></p>
        <div class="share-pick__link"><code data-sh-url></code><button type="button" data-sh-copy data-sh="copyBtn"></button></div>
        <div class="mail-pick__list">
          ${OPTS.map(o => `<button class="mail-opt" type="button" data-sh-via="${o.id}" style="--c:${o.c}">
            <span class="mail-opt__ico">${ICO[o.id === "copy" ? "copy" : o.id].replace('stroke="currentColor"', 'stroke="#fff"').replace('stroke="currentColor"', 'stroke="#fff"')}</span>
            <span><b ${o.name ? "" : `data-sh="${o.id === "more" ? "other" : o.id === "copy" ? "copy" : "mail"}"`}>${o.name || ""}</b><small data-sh="${o.sub}"></small></span></button>`).join("")}
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const render = () => {
    document.querySelectorAll("[data-sh]").forEach(el => {
      const v = tr(el.dataset.sh);
      if (el.dataset.sh === "text") el.innerHTML = v; else el.textContent = v;
    });
    modal.querySelector("[data-sh-url]").textContent = url().replace(/^https:\/\//, "");
    modal.querySelector(".modal__close").setAttribute("aria-label", I18N.t("aria.close"));
    bar.querySelector("[data-sh-open]").setAttribute("aria-label", tr("aria"));
  };
  render();
  document.addEventListener("langchange", render);

  /* ---------- уведомление (тот же вид, что у остальных на сайте) ---------- */
  let toastTimer = 0;
  const toast = (text) => {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  };

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (err) {}
      ta.remove(); return ok;
    }
  };
  const flash = (btn) => { btn.classList.add("is-done"); setTimeout(() => btn.classList.remove("is-done"), 1600); };

  /* ---------- открыть / закрыть окно ---------- */
  let lastFocus = null;
  const open = () => {
    lastFocus = document.activeElement;
    modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => modal.querySelector(".modal__close").focus({ preventScroll: true }), 50);
  };
  const close = () => {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  modal.addEventListener("click", e => { if (e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  /* ---------- кнопки ---------- */
  document.addEventListener("click", async (e) => {
    const c = e.target.closest("[data-sh-copy]");
    if (c) { const ok = await copy(url()); if (ok) flash(c); toast(ok ? tr("copied") : tr("copyFail")); return; }
    if (e.target.closest("[data-sh-open]")) { open(); return; }
    const v = e.target.closest("[data-sh-via]");
    if (!v) return;
    const u = url(), msg = tr("msg"), via = v.dataset.shVia;
    if (via === "wa") window.open(`https://wa.me/?text=${enc(msg + "\n" + u)}`, "_blank", "noopener");
    else if (via === "tg") window.open(`https://t.me/share/url?url=${enc(u)}&text=${enc(msg)}`, "_blank", "noopener");
    else if (via === "fb") window.open(`https://www.facebook.com/sharer/sharer.php?u=${enc(u)}`, "_blank", "noopener");
    else if (via === "mail") location.href = `mailto:?subject=${enc(msg)}&body=${enc(msg + "\n" + u)}`;
    else if (via === "vb") {
      // Viber открывается только как приложение; ссылку на всякий случай кладём и в буфер обмена
      await copy(u);
      let left = false; const onLeave = () => { left = true; };
      addEventListener("blur", onLeave, { once: true });
      document.addEventListener("visibilitychange", onLeave, { once: true });
      location.href = `viber://forward?text=${enc(msg + "\n" + u)}`;
      setTimeout(() => { removeEventListener("blur", onLeave); if (!left) toast(tr("viber")); }, 1800);
    }
    else if (via === "more") {
      try { await navigator.share({ title: msg, text: msg, url: u }); } catch (err) { /* закрыли меню — ничего не делаем */ }
    }
    else if (via === "copy") { const ok = await copy(u); toast(ok ? tr("copied") : tr("copyFail")); }
    close();
  });
})();
