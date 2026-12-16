/*
  ============================================================
  ПЕРЕВОДЫ САЙТА — 7 языков (как в портфолио)
  ============================================================
  Чтобы поправить текст — найдите ключ в нужном языке и измените строку.
  {n}, {name}, {count}, {total} — подставляются автоматически, не удаляйте их.
  ============================================================
*/
window.I18N = (() => {
  const LANGS = [
    { code: "en", name: "English" },
    { code: "pl", name: "Polski" },
    { code: "de", name: "Deutsch" },
    { code: "fr", name: "Français" },
    { code: "it", name: "Italiano" },
    { code: "es", name: "Español" },
    { code: "ru", name: "Русский" }
  ];
  const PF = 'href="https://vpauk81.github.io/WEBWORKS/" target="_blank" rel="noopener"';
  const PF_FORM = 'href="#contact" data-open-order';   // форма заявки на этом сайте
  const PRIV = 'href="/privacy.html" target="_blank"';
  const TITLE = (a, b, c) =>
    `<span class="line"><span class="word">${a}</span></span> <span class="line"><span class="word">${b}</span></span> <span class="line"><span class="word accent">${c}<em>.</em></span></span>`; // пробелы — чтобы поисковик читал «…heart, trusted by…», на вид не влияют

  const D = {
    /* ======================= РУССКИЙ ======================= */
    ru: {
      "meta.title": "Создание сайтов под ключ для бизнеса — WebWorks | Портфолио",
      "meta.desc": "WebWorks: разработка сайтов под ключ для бизнеса в Европе. Быстрые многоязычные сайты на заказ. Портфолио, отзывы клиентов и онлайн-расчёт стоимости.",
      "nav.portfolio": "Портфолио", "nav.reviews": "Отзывы","nav.write": "Написать",
      "aria.menu": "Меню", "aria.lang": "Язык", "aria.close": "Закрыть", "aria.scroll": "Прокрутить вниз",
      "hero.eyebrow": "Создание сайтов для бизнеса", "pre.tag": "Сайты на заказ <em>для вашего бизнеса</em>",
      "hero.title": TITLE('Сделано <i class="it">с душой,</i>', "проверено", "клиентами"),
      "hero.lead": "Профессиональное создание сайтов и разработка сайтов для бизнеса в Польше и по всей Европе: быстрые сайты под ключ, удобные на телефоне. Создание корпоративных сайтов, лендингов, сайтов-визиток, интернет-магазинов и онлайн-калькуляторы. На языках ваших клиентов, а домен и все доступы оформлены на вас.",
      "hero.cta": "Смотреть портфолио", "btn.review": "Оставить отзыв",
      "pf.eyebrow": "01 — Портфолио", "pf.title": "Сайты, которые я <span class=\"accent\">сделал</span>",
      "pf.view": "Вид", "pf.desktop": "Компьютер", "pf.mobile": "Телефон",
      "pf.urlIdle": "нажмите, чтобы открыть портфолио", "pf.close": "✕ Свернуть", "pf.open": "Открыть ↗",
      "pf.loading": "Загружаю портфолио…", "pf.frameTitle": "Портфолио WebWorks", "pf.coverAria": "Открыть портфолио",
      "pf.coverTitle": "Посмотреть <em>моё портфолио</em>",
      "pf.coverSub": "7 проектов · сайты, калькуляторы, конфигураторы и системы заказов",
      "pf.hintMouse": "Нажмите — или наведите и задержите курсор", "pf.hintTouch": "Нажмите, чтобы открыть",
      "pf.hint": `Портфолио можно листать и нажимать прямо здесь. Уберите курсор с окна — оно свернётся само (или нажмите «✕ Свернуть» / Esc). Удобнее на весь экран? <a ${PF}>Откройте в новой вкладке ↗</a>`,
      "rev.eyebrow": "03 — Отзывы", "rev.title": 'Что говорят <span class="accent">клиенты</span>',
      "rev.none": "Пока нет отзывов", "rev.more": "Показать ещё",
      "rev.emptyTitle": "Здесь пока тихо", "rev.emptyText": "Мы работали вместе? Станьте первым, кто оставит отзыв.",
      "rev.emptyBtn": "Оставить первый отзыв",
      "rev.count": { one: "{n} отзыв", few: "{n} отзыва", many: "{n} отзывов", other: "{n} отзыва" },
      "rev.avg": "средняя оценка · {count}", "rev.rateAria": "Оценка {n} из 5",















      "cta.title": 'Нужен сайт?<br><span class="accent">Давайте обсудим</span>',
      "cta.lead": "Хотите заказать сайт? Нужно найти разработчика сайтов для бизнеса или заказать разработку сайта для компании в Европе? Я — разработчик сайтов: напишите, где вам удобно — отвечу в течение дня.",
      "ct.chat": "написать в чат", "ct.tgChannel": "Telegram-канал", "ct.mail": "Почта", "ct.mailSub": "выбрать, как отправить",
      "cta.alt": `или <a ${PF_FORM}>заполните форму заявки</a>`,
      "footer.privacy": "Политика конфиденциальности","footer.top": "Наверх ↑",
      "mail.title": "Как отправить письмо?",
      "mail.sub": "Выберите удобный способ — письмо откроется с уже заполненным адресом и темой.",
      "mail.inBrowser": "в браузере", "mail.yandex": "Яндекс Почта",
      "mail.app": "Почтовая программа", "mail.appSub": "на компьютере или телефоне",
      "mail.copy": "Скопировать адрес", "mail.copySub": "и вставить в любое письмо",
      "mail.subject": "Сайт WebWorks: вопрос",
      "toast.opening": "✉ Открываю: {name}…", "toast.openApp": "✉ Открываю почтовую программу…",
      "toast.copied": "✓ Адрес почты скопирован — вставьте его в письмо",
      "toast.copyFail": "Не удалось скопировать — попробуйте другой способ",
      "toast.viber": "Если Viber не открылся — установите приложение Viber или напишите в Telegram / WhatsApp",

      "rf.eyebrow": "Отзыв", "rf.title": "Поделитесь впечатлением", "rf.rating": "Ваша оценка", "rf.ratingAria": "Оценка",
      "rf.s5": "Отлично", "rf.s4": "Хорошо", "rf.s3": "Нормально", "rf.s2": "Плохо", "rf.s1": "Ужасно",
      "rf.name": "Имя", "rf.namePh": "Как вас представить",
      "rf.role": "Компания / проект <em>(необязательно)</em>", "rf.rolePh": "Например: AutoService",
      "rf.text": "Отзыв", "rf.textPh": "Как прошла работа, что понравилось?",
      "rf.consent": `Я согласен(на) на обработку персональных данных и публикацию отзыва (имя, компания, текст) в соответствии с <a ${PRIV}>политикой конфиденциальности</a>`,
      "rf.submit": "Отправить отзыв",
      "rf.errRating": "Поставьте оценку — нажмите на звёзды", "rf.errName": "Укажите имя",
      "rf.errText": "Напишите отзыв — хотя бы пару предложений", "rf.errConsent": "Отметьте согласие на обработку данных",
      "rf.sending": "Отправляем…", "rf.ok": "Спасибо! Отзыв появится на сайте после проверки.",
      "err.network": "Нет связи с сервером. Попробуйте ещё раз чуть позже.", "err.send": "Не удалось отправить. Попробуйте позже.",
      "term.build": "› сборка проекта…", "term.css": "✓ стили загружены", "term.anim": "✓ анимации готовы",
      "term.pf": "✓ портфолио на месте", "term.done": "✓ готово.", "term.welcome": "Добро пожаловать!",
      "code.comment": "// webworks.js — как я делаю сайты", "code.soul": "с душой", "code.happy": "// ✓ клиент доволен"
    },

    /* ======================= ENGLISH ======================= */
    en: {
      "meta.title": "Website Development for Business — WebWorks | Portfolio",
      "meta.desc": "WebWorks: custom website development and web design for small businesses across Europe. Multilingual sites, portfolio, client reviews and an online cost estimate.",
      "nav.portfolio": "Portfolio", "nav.reviews": "Reviews","nav.write": "Contact",
      "aria.menu": "Menu", "aria.lang": "Language", "aria.close": "Close", "aria.scroll": "Scroll down",
      "hero.eyebrow": "Website development for small businesses", "pre.tag": "Custom websites <em>for your business</em>",
      "hero.title": TITLE('Made <i class="it">with heart,</i>', "trusted", "by clients"),
      "hero.lead": "Web design, professional website development and business website design in Poland and across Europe. I'm a web developer: I build fast, mobile-friendly websites for businesses — landing pages, small business and corporate websites, online stores and web calculators. In the languages your customers speak, with the domain and all access in your name.",
      "hero.cta": "View portfolio", "btn.review": "Leave a review",
      "pf.eyebrow": "01 — Portfolio", "pf.title": "Websites I’ve <span class=\"accent\">built</span>",
      "pf.view": "View", "pf.desktop": "Desktop", "pf.mobile": "Mobile",
      "pf.urlIdle": "click to open the portfolio", "pf.close": "✕ Collapse", "pf.open": "Open ↗",
      "pf.loading": "Loading portfolio…", "pf.frameTitle": "WebWorks portfolio", "pf.coverAria": "Open portfolio",
      "pf.coverTitle": "View <em>my portfolio</em>",
      "pf.coverSub": "7 projects · websites, calculators, configurators and order systems",
      "pf.hintMouse": "Click — or hover and hold the cursor", "pf.hintTouch": "Tap to open",
      "pf.hint": `You can scroll and click the portfolio right here. Move the cursor off the window and it collapses by itself (or press “✕ Collapse” / Esc). Prefer full screen? <a ${PF}>Open in a new tab ↗</a>`,
      "rev.eyebrow": "03 — Reviews", "rev.title": 'What <span class="accent">clients</span> say',
      "rev.none": "No reviews yet", "rev.more": "Show more",
      "rev.emptyTitle": "It's quiet here for now", "rev.emptyText": "Have we worked together? Be the first to leave a review.",
      "rev.emptyBtn": "Leave the first review",
      "rev.count": { one: "{n} review", other: "{n} reviews" },
      "rev.avg": "average rating · {count}", "rev.rateAria": "Rated {n} out of 5",















      "cta.title": 'Need a website?<br><span class="accent">Let\'s talk</span>',
      "cta.lead": "Want to hire a freelance website developer in Europe? Need website design and development for small companies, or website development services? Message me wherever is convenient — I'll reply within a day.",
      "ct.chat": "send a message", "ct.tgChannel": "Telegram channel", "ct.mail": "Email", "ct.mailSub": "choose how to send",
      "cta.alt": `or <a ${PF_FORM}>fill in the request form</a>`,
      "footer.privacy": "Privacy policy","footer.top": "Back to top ↑",
      "mail.title": "How to send the email?",
      "mail.sub": "Pick a convenient option — the email opens with the address and subject already filled in.",
      "mail.inBrowser": "in the browser", "mail.yandex": "Yandex Mail",
      "mail.app": "Email app", "mail.appSub": "on your computer or phone",
      "mail.copy": "Copy address", "mail.copySub": "and paste it into any email",
      "mail.subject": "WebWorks website: question",
      "toast.opening": "✉ Opening {name}…", "toast.openApp": "✉ Opening your email app…",
      "toast.copied": "✓ Email address copied — paste it into your message",
      "toast.copyFail": "Couldn't copy — try another option",
      "toast.viber": "If Viber didn't open — install the Viber app or message me on Telegram / WhatsApp",

      "rf.eyebrow": "Review", "rf.title": "Share your experience", "rf.rating": "Your rating", "rf.ratingAria": "Rating",
      "rf.s5": "Excellent", "rf.s4": "Good", "rf.s3": "Okay", "rf.s2": "Poor", "rf.s1": "Terrible",
      "rf.name": "Name", "rf.namePh": "Your name",
      "rf.role": "Company / project <em>(optional)</em>", "rf.rolePh": "For example: AutoService",
      "rf.text": "Review", "rf.textPh": "How did the work go, what did you like?",
      "rf.consent": `I agree to the processing of personal data and publication of the review (name, company, text) in accordance with the <a ${PRIV}>privacy policy</a>`,
      "rf.submit": "Send review",
      "rf.errRating": "Give a rating — click the stars", "rf.errName": "Please enter your name",
      "rf.errText": "Write a review — at least a couple of sentences", "rf.errConsent": "Please tick the data processing consent",
      "rf.sending": "Sending…", "rf.ok": "Thank you! Your review will appear after moderation.",
      "err.network": "No connection to the server. Please try again later.", "err.send": "Couldn't send. Please try later.",
      "term.build": "› building project…", "term.css": "✓ styles loaded", "term.anim": "✓ animations ready",
      "term.pf": "✓ portfolio in place", "term.done": "✓ done.", "term.welcome": "Welcome!",
      "code.comment": "// webworks.js — how I build websites", "code.soul": "with heart", "code.happy": "// ✓ happy client"
    },

    /* ======================= POLSKI ======================= */
    pl: {
      "meta.title": "Tworzenie stron internetowych dla firm — WebWorks | Portfolio",
      "meta.desc": "WebWorks: profesjonalne tworzenie stron internetowych dla firm w Polsce i Europie. Strony na zamówienie, wielojęzyczne. Portfolio, opinie i wycena online.",
      "nav.portfolio": "Portfolio", "nav.reviews": "Opinie","nav.write": "Napisz",
      "aria.menu": "Menu", "aria.lang": "Język", "aria.close": "Zamknij", "aria.scroll": "Przewiń w dół",
      "hero.eyebrow": "Tworzenie stron internetowych dla firm", "pre.tag": "Strony internetowe <em>dla Twojej firmy</em>",
      "hero.title": TITLE('Zrobione <i class="it">z sercem,</i>', "sprawdzone", "przez klientów"),
      "hero.lead": "Tworzenie stron www i projektowanie www w Polsce i całej Europie — programista stron, który tworzy szybkie, nowoczesne strony internetowe wygodne na telefonie. Projektowanie stron dla firm i tworzenie stron internetowych dla biznesu: landing page, strony wizytówki i firmowe, sklepy internetowe i kalkulatory online. W językach Twoich klientów, a domena i wszystkie dostępy są na Ciebie.",
      "hero.cta": "Zobacz portfolio", "btn.review": "Zostaw opinię",
      "pf.eyebrow": "01 — Portfolio", "pf.title": "Strony, które <span class=\"accent\">stworzyłem</span>",
      "pf.view": "Widok", "pf.desktop": "Komputer", "pf.mobile": "Telefon",
      "pf.urlIdle": "kliknij, aby otworzyć portfolio", "pf.close": "✕ Zwiń", "pf.open": "Otwórz ↗",
      "pf.loading": "Ładuję portfolio…", "pf.frameTitle": "Portfolio WebWorks", "pf.coverAria": "Otwórz portfolio",
      "pf.coverTitle": "Zobacz <em>moje portfolio</em>",
      "pf.coverSub": "7 projektów · strony, kalkulatory, konfiguratory i systemy zamówień",
      "pf.hintMouse": "Kliknij — lub najedź i przytrzymaj kursor", "pf.hintTouch": "Dotknij, aby otworzyć",
      "pf.hint": `Portfolio możesz przewijać i klikać tutaj. Zabierz kursor z okna — zwinie się samo (lub naciśnij „✕ Zwiń” / Esc). Wolisz pełny ekran? <a ${PF}>Otwórz w nowej karcie ↗</a>`,
      "rev.eyebrow": "03 — Opinie", "rev.title": 'Co mówią <span class="accent">klienci</span>',
      "rev.none": "Brak opinii", "rev.more": "Pokaż więcej",
      "rev.emptyTitle": "Na razie cisza", "rev.emptyText": "Pracowaliśmy razem? Bądź pierwszą osobą, która zostawi opinię.",
      "rev.emptyBtn": "Zostaw pierwszą opinię",
      "rev.count": { one: "{n} opinia", few: "{n} opinie", many: "{n} opinii", other: "{n} opinii" },
      "rev.avg": "średnia ocena · {count}", "rev.rateAria": "Ocena {n} na 5",















      "cta.title": 'Potrzebujesz strony?<br><span class="accent">Porozmawiajmy</span>',
      "cta.lead": "Potrzebujesz nowoczesnej strony? Zamówienie strony internetowej dla małej firmy lub wykonanie nowoczesnej strony internetowej na zamówienie — napisz tam, gdzie ci wygodnie, odpowiem w ciągu dnia.",
      "ct.chat": "napisz na czacie", "ct.tgChannel": "Kanał na Telegramie", "ct.mail": "E-mail", "ct.mailSub": "wybierz sposób wysyłki",
      "cta.alt": `lub <a ${PF_FORM}>wypełnij formularz zgłoszenia</a>`,
      "footer.privacy": "Polityka prywatności","footer.top": "Do góry ↑",
      "mail.title": "Jak wysłać wiadomość?",
      "mail.sub": "Wybierz wygodny sposób — wiadomość otworzy się z wypełnionym adresem i tematem.",
      "mail.inBrowser": "w przeglądarce", "mail.yandex": "Yandex Mail",
      "mail.app": "Program pocztowy", "mail.appSub": "na komputerze lub telefonie",
      "mail.copy": "Kopiuj adres", "mail.copySub": "i wklej do dowolnej wiadomości",
      "mail.subject": "Strona WebWorks: pytanie",
      "toast.opening": "✉ Otwieram: {name}…", "toast.openApp": "✉ Otwieram program pocztowy…",
      "toast.copied": "✓ Adres e-mail skopiowany — wklej go do wiadomości",
      "toast.copyFail": "Nie udało się skopiować — spróbuj innego sposobu",
      "toast.viber": "Jeśli Viber się nie otworzył — zainstaluj aplikację Viber lub napisz na Telegramie / WhatsAppie",

      "rf.eyebrow": "Opinia", "rf.title": "Podziel się wrażeniami", "rf.rating": "Twoja ocena", "rf.ratingAria": "Ocena",
      "rf.s5": "Świetnie", "rf.s4": "Dobrze", "rf.s3": "W porządku", "rf.s2": "Słabo", "rf.s1": "Okropnie",
      "rf.name": "Imię", "rf.namePh": "Twoje imię",
      "rf.role": "Firma / projekt <em>(opcjonalnie)</em>", "rf.rolePh": "Na przykład: AutoService",
      "rf.text": "Opinia", "rf.textPh": "Jak przebiegła współpraca, co ci się podobało?",
      "rf.consent": `Wyrażam zgodę na przetwarzanie danych osobowych i publikację opinii (imię, firma, treść) zgodnie z <a ${PRIV}>polityką prywatności</a>`,
      "rf.submit": "Wyślij opinię",
      "rf.errRating": "Wystaw ocenę — kliknij gwiazdki", "rf.errName": "Podaj imię",
      "rf.errText": "Napisz opinię — choć kilka zdań", "rf.errConsent": "Zaznacz zgodę na przetwarzanie danych",
      "rf.sending": "Wysyłanie…", "rf.ok": "Dziękuję! Opinia pojawi się po weryfikacji.",
      "err.network": "Brak połączenia z serwerem. Spróbuj ponownie później.", "err.send": "Nie udało się wysłać. Spróbuj później.",
      "term.build": "› budowanie projektu…", "term.css": "✓ style załadowane", "term.anim": "✓ animacje gotowe",
      "term.pf": "✓ portfolio na miejscu", "term.done": "✓ gotowe.", "term.welcome": "Witaj!",
      "code.comment": "// webworks.js — jak tworzę strony", "code.soul": "z sercem", "code.happy": "// ✓ klient zadowolony"
    },

    /* ======================= DEUTSCH ======================= */
    de: {
      "meta.title": "Website erstellen lassen für Unternehmen — WebWorks | Portfolio",
      "meta.desc": "WebWorks: professionelle Website erstellen lassen – individuelle, mehrsprachige Webentwicklung für Unternehmen in Europa. Portfolio, Bewertungen, Kostenrechner.",
      "nav.portfolio": "Portfolio", "nav.reviews": "Bewertungen","nav.write": "Schreiben",
      "aria.menu": "Menü", "aria.lang": "Sprache", "aria.close": "Schließen", "aria.scroll": "Nach unten scrollen",
      "hero.eyebrow": "Websites für Unternehmen erstellen lassen", "pre.tag": "Websites nach Maß <em>für Ihr Business</em>",
      "hero.title": TITLE('Gemacht <i class="it">mit Herz,</i>', "geprüft", "von Kunden"),
      "hero.lead": "Webdesign für Unternehmen und Webentwicklung für kleine Unternehmen aus einer Hand: Ich bin Webdesigner, kann Webseiten erstellen und eine moderne Firmenwebsite erstellen – schnell, mobilfreundlich, professionell – für Unternehmen in Polen und ganz Europa: Landingpages, Websites für kleine Unternehmen, Firmenwebsites und Homepages, Onlineshops und Online-Rechner. In den Sprachen Ihrer Kunden – Domain und alle Zugänge laufen auf Ihren Namen.",
      "hero.cta": "Portfolio ansehen", "btn.review": "Bewertung abgeben",
      "pf.eyebrow": "01 — Portfolio", "pf.title": "Websites, die ich <span class=\"accent\">erstellt habe</span>",
      "pf.view": "Ansicht", "pf.desktop": "Desktop", "pf.mobile": "Handy",
      "pf.urlIdle": "klicken, um das Portfolio zu öffnen", "pf.close": "✕ Einklappen", "pf.open": "Öffnen ↗",
      "pf.loading": "Portfolio wird geladen…", "pf.frameTitle": "WebWorks-Portfolio", "pf.coverAria": "Portfolio öffnen",
      "pf.coverTitle": "<em>Mein Portfolio</em> ansehen",
      "pf.coverSub": "7 Projekte · Websites, Rechner, Konfiguratoren und Bestellsysteme",
      "pf.hintMouse": "Klicken — oder mit dem Cursor darauf verweilen", "pf.hintTouch": "Zum Öffnen tippen",
      "pf.hint": `Das Portfolio lässt sich direkt hier scrollen und anklicken. Bewegen Sie den Cursor aus dem Fenster — es klappt sich von selbst ein (oder „✕ Einklappen“ / Esc). Lieber im Vollbild? <a ${PF}>In neuem Tab öffnen ↗</a>`,
      "rev.eyebrow": "03 — Bewertungen", "rev.title": 'Was <span class="accent">Kunden</span> sagen',
      "rev.none": "Noch keine Bewertungen", "rev.more": "Mehr anzeigen",
      "rev.emptyTitle": "Hier ist es noch still", "rev.emptyText": "Haben wir zusammengearbeitet? Schreiben Sie die erste Bewertung.",
      "rev.emptyBtn": "Erste Bewertung schreiben",
      "rev.count": { one: "{n} Bewertung", other: "{n} Bewertungen" },
      "rev.avg": "Durchschnitt · {count}", "rev.rateAria": "Bewertung {n} von 5",















      "cta.title": 'Brauchen Sie eine Website?<br><span class="accent">Lassen Sie uns reden</span>',
      "cta.lead": "Einen professionellen Webentwickler beauftragen? Website erstellen lassen für Selbstständige und Firmen: Schreiben Sie mir, wo es Ihnen passt — ich antworte innerhalb eines Tages.",
      "ct.chat": "Nachricht schreiben", "ct.tgChannel": "Telegram-Kanal", "ct.mail": "E-Mail", "ct.mailSub": "Versandart wählen",
      "cta.alt": `oder <a ${PF_FORM}>füllen Sie das Anfrageformular aus</a>`,
      "footer.privacy": "Datenschutz","footer.top": "Nach oben ↑",
      "mail.title": "Wie möchten Sie die E-Mail senden?",
      "mail.sub": "Wählen Sie eine Option — die E-Mail öffnet sich mit bereits ausgefüllter Adresse und Betreff.",
      "mail.inBrowser": "im Browser", "mail.yandex": "Yandex Mail",
      "mail.app": "E-Mail-Programm", "mail.appSub": "auf Computer oder Handy",
      "mail.copy": "Adresse kopieren", "mail.copySub": "und in jede E-Mail einfügen",
      "mail.subject": "WebWorks-Website: Frage",
      "toast.opening": "✉ Öffne {name}…", "toast.openApp": "✉ Öffne das E-Mail-Programm…",
      "toast.copied": "✓ E-Mail-Adresse kopiert — fügen Sie sie in Ihre Nachricht ein",
      "toast.copyFail": "Kopieren fehlgeschlagen — versuchen Sie eine andere Option",
      "toast.viber": "Falls Viber sich nicht geöffnet hat — installieren Sie die Viber-App oder schreiben Sie über Telegram / WhatsApp",

      "rf.eyebrow": "Bewertung", "rf.title": "Teilen Sie Ihren Eindruck", "rf.rating": "Ihre Bewertung", "rf.ratingAria": "Bewertung",
      "rf.s5": "Ausgezeichnet", "rf.s4": "Gut", "rf.s3": "Okay", "rf.s2": "Schlecht", "rf.s1": "Schrecklich",
      "rf.name": "Name", "rf.namePh": "Ihr Name",
      "rf.role": "Firma / Projekt <em>(optional)</em>", "rf.rolePh": "Zum Beispiel: AutoService",
      "rf.text": "Bewertung", "rf.textPh": "Wie lief die Zusammenarbeit, was hat Ihnen gefallen?",
      "rf.consent": `Ich stimme der Verarbeitung personenbezogener Daten und der Veröffentlichung der Bewertung (Name, Firma, Text) gemäß der <a ${PRIV}>Datenschutzerklärung</a> zu`,
      "rf.submit": "Bewertung senden",
      "rf.errRating": "Bitte bewerten — auf die Sterne klicken", "rf.errName": "Bitte Namen angeben",
      "rf.errText": "Schreiben Sie eine Bewertung — wenigstens ein paar Sätze", "rf.errConsent": "Bitte der Datenverarbeitung zustimmen",
      "rf.sending": "Wird gesendet…", "rf.ok": "Danke! Die Bewertung erscheint nach der Prüfung.",
      "err.network": "Keine Verbindung zum Server. Bitte später erneut versuchen.", "err.send": "Senden fehlgeschlagen. Bitte später versuchen.",
      "term.build": "› Projekt wird gebaut…", "term.css": "✓ Styles geladen", "term.anim": "✓ Animationen bereit",
      "term.pf": "✓ Portfolio bereit", "term.done": "✓ fertig.", "term.welcome": "Willkommen!",
      "code.comment": "// webworks.js — so baue ich Websites", "code.soul": "mit Herz", "code.happy": "// ✓ Kunde zufrieden"
    },

    /* ======================= FRANÇAIS ======================= */
    fr: {
      "meta.title": "Création de site internet pour entreprise — WebWorks | Portfolio",
      "meta.desc": "WebWorks : création de site internet professionnel sur mesure pour les entreprises en Europe. Sites multilingues, portfolio, avis clients et estimation en ligne.",
      "nav.portfolio": "Portfolio", "nav.reviews": "Avis","nav.write": "Écrire",
      "aria.menu": "Menu", "aria.lang": "Langue", "aria.close": "Fermer", "aria.scroll": "Faire défiler vers le bas",
      "hero.eyebrow": "Création de sites internet pour entreprises", "pre.tag": "Sites web sur mesure <em>pour votre entreprise</em>",
      "hero.title": TITLE('Fait <i class="it">avec cœur,</i>', "approuvé", "par les clients"),
      "hero.lead": "Création de sites web, développement web et conception web : je suis développeur web et je réalise des sites professionnels rapides et adaptés au mobile pour les entreprises et les PME en Pologne et partout en Europe. Développement de sites web pour entreprises et conception de site web sur mesure : création de site vitrine, landing pages, sites d’entreprise, boutiques en ligne et calculateurs en ligne. Dans les langues de vos clients, avec le domaine et tous les accès à votre nom.",
      "hero.cta": "Voir le portfolio", "btn.review": "Laisser un avis",
      "pf.eyebrow": "01 — Portfolio", "pf.title": "Sites que j’ai <span class=\"accent\">réalisés</span>",
      "pf.view": "Affichage", "pf.desktop": "Ordinateur", "pf.mobile": "Mobile",
      "pf.urlIdle": "cliquez pour ouvrir le portfolio", "pf.close": "✕ Réduire", "pf.open": "Ouvrir ↗",
      "pf.loading": "Chargement du portfolio…", "pf.frameTitle": "Portfolio WebWorks", "pf.coverAria": "Ouvrir le portfolio",
      "pf.coverTitle": "Voir <em>mon portfolio</em>",
      "pf.coverSub": "7 projets · sites, calculateurs, configurateurs et systèmes de commande",
      "pf.hintMouse": "Cliquez — ou survolez et maintenez le curseur", "pf.hintTouch": "Touchez pour ouvrir",
      "pf.hint": `Vous pouvez faire défiler et cliquer le portfolio ici même. Sortez le curseur de la fenêtre — elle se réduit toute seule (ou cliquez « ✕ Réduire » / Échap). Plutôt en plein écran ? <a ${PF}>Ouvrir dans un nouvel onglet ↗</a>`,
      "rev.eyebrow": "03 — Avis", "rev.title": 'Ce que disent <span class="accent">les clients</span>',
      "rev.none": "Pas encore d'avis", "rev.more": "Voir plus",
      "rev.emptyTitle": "C'est encore calme ici", "rev.emptyText": "Nous avons travaillé ensemble ? Soyez le premier à laisser un avis.",
      "rev.emptyBtn": "Laisser le premier avis",
      "rev.count": { one: "{n} avis", other: "{n} avis" },
      "rev.avg": "note moyenne · {count}", "rev.rateAria": "Note {n} sur 5",















      "cta.title": 'Besoin d\'un site ?<br><span class="accent">Parlons-en</span>',
      "cta.lead": "Faire créer un site internet professionnel ? Trouver un développeur web pour mon entreprise ? Écrivez-moi où vous préférez — je réponds dans la journée.",
      "ct.chat": "envoyer un message", "ct.tgChannel": "Canal Telegram", "ct.mail": "E-mail", "ct.mailSub": "choisir comment envoyer",
      "cta.alt": `ou <a ${PF_FORM}>remplissez le formulaire de demande</a>`,
      "footer.privacy": "Politique de confidentialité","footer.top": "Haut de page ↑",
      "mail.title": "Comment envoyer l'e-mail ?",
      "mail.sub": "Choisissez une option — l'e-mail s'ouvrira avec l'adresse et l'objet déjà remplis.",
      "mail.inBrowser": "dans le navigateur", "mail.yandex": "Yandex Mail",
      "mail.app": "Application de messagerie", "mail.appSub": "sur ordinateur ou téléphone",
      "mail.copy": "Copier l'adresse", "mail.copySub": "et la coller dans n'importe quel e-mail",
      "mail.subject": "Site WebWorks : question",
      "toast.opening": "✉ Ouverture de {name}…", "toast.openApp": "✉ Ouverture de l'application de messagerie…",
      "toast.copied": "✓ Adresse e-mail copiée — collez-la dans votre message",
      "toast.copyFail": "Impossible de copier — essayez une autre option",
      "toast.viber": "Si Viber ne s'est pas ouvert — installez l'application Viber ou écrivez-moi sur Telegram / WhatsApp",

      "rf.eyebrow": "Avis", "rf.title": "Partagez votre impression", "rf.rating": "Votre note", "rf.ratingAria": "Note",
      "rf.s5": "Excellent", "rf.s4": "Bien", "rf.s3": "Correct", "rf.s2": "Mauvais", "rf.s1": "Terrible",
      "rf.name": "Nom", "rf.namePh": "Votre nom",
      "rf.role": "Entreprise / projet <em>(facultatif)</em>", "rf.rolePh": "Par exemple : AutoService",
      "rf.text": "Avis", "rf.textPh": "Comment s'est passé le travail, qu'avez-vous apprécié ?",
      "rf.consent": `J'accepte le traitement de mes données personnelles et la publication de l'avis (nom, entreprise, texte) conformément à la <a ${PRIV}>politique de confidentialité</a>`,
      "rf.submit": "Envoyer l'avis",
      "rf.errRating": "Donnez une note — cliquez sur les étoiles", "rf.errName": "Indiquez votre nom",
      "rf.errText": "Écrivez un avis — au moins quelques phrases", "rf.errConsent": "Cochez le consentement au traitement des données",
      "rf.sending": "Envoi…", "rf.ok": "Merci ! L'avis apparaîtra après vérification.",
      "err.network": "Pas de connexion au serveur. Réessayez plus tard.", "err.send": "Échec de l'envoi. Réessayez plus tard.",
      "term.build": "› construction du projet…", "term.css": "✓ styles chargés", "term.anim": "✓ animations prêtes",
      "term.pf": "✓ portfolio en place", "term.done": "✓ prêt.", "term.welcome": "Bienvenue !",
      "code.comment": "// webworks.js — comment je crée des sites", "code.soul": "avec cœur", "code.happy": "// ✓ client satisfait"
    },

    /* ======================= ITALIANO ======================= */
    it: {
      "meta.title": "Creazione siti web professionali per aziende — WebWorks",
      "meta.desc": "WebWorks: creazione di siti web professionali e su misura per aziende in tutta Europa. Siti multilingue, portfolio, recensioni e preventivo online.",
      "nav.portfolio": "Portfolio", "nav.reviews": "Recensioni","nav.write": "Scrivi",
      "aria.menu": "Menu", "aria.lang": "Lingua", "aria.close": "Chiudi", "aria.scroll": "Scorri giù",
      "hero.eyebrow": "Realizzazione siti web per aziende", "pre.tag": "Siti web su misura <em>per la tua attività</em>",
      "hero.title": TITLE('Fatto <i class="it">con il cuore,</i>', "approvato", "dai clienti"),
      "hero.lead": "Sviluppo siti web e sviluppo web per aziende: sono uno sviluppatore web e realizzo siti web professionali, veloci e ottimizzati per smartphone, per aziende e piccole imprese in Polonia e in tutta Europa. Realizzazione siti internet aziendali e progettazione siti web personalizzati: landing page, siti vetrina e aziendali, negozi online e calcolatori online. Nelle lingue dei tuoi clienti, con dominio e tutti gli accessi a tuo nome.",
      "hero.cta": "Guarda il portfolio", "btn.review": "Lascia una recensione",
      "pf.eyebrow": "01 — Portfolio", "pf.title": "Siti che ho <span class=\"accent\">realizzato</span>",
      "pf.view": "Vista", "pf.desktop": "Computer", "pf.mobile": "Telefono",
      "pf.urlIdle": "clicca per aprire il portfolio", "pf.close": "✕ Chiudi", "pf.open": "Apri ↗",
      "pf.loading": "Caricamento del portfolio…", "pf.frameTitle": "Portfolio WebWorks", "pf.coverAria": "Apri il portfolio",
      "pf.coverTitle": "Guarda <em>il mio portfolio</em>",
      "pf.coverSub": "7 progetti · siti, calcolatori, configuratori e sistemi di ordinazione",
      "pf.hintMouse": "Clicca — oppure passa sopra e tieni il cursore", "pf.hintTouch": "Tocca per aprire",
      "pf.hint": `Puoi scorrere e cliccare il portfolio direttamente qui. Sposta il cursore fuori dalla finestra — si chiuderà da sola (oppure premi «✕ Chiudi» / Esc). Meglio a schermo intero? <a ${PF}>Apri in una nuova scheda ↗</a>`,
      "rev.eyebrow": "03 — Recensioni", "rev.title": 'Cosa dicono <span class="accent">i clienti</span>',
      "rev.none": "Ancora nessuna recensione", "rev.more": "Mostra altro",
      "rev.emptyTitle": "Per ora è tutto tranquillo", "rev.emptyText": "Abbiamo lavorato insieme? Sii il primo a lasciare una recensione.",
      "rev.emptyBtn": "Lascia la prima recensione",
      "rev.count": { one: "{n} recensione", other: "{n} recensioni" },
      "rev.avg": "voto medio · {count}", "rev.rateAria": "Voto {n} su 5",















      "cta.title": 'Ti serve un sito?<br><span class="accent">Parliamone</span>',
      "cta.lead": "Trovare uno sviluppatore web per la mia azienda? Progettazione e sviluppo di siti internet su misura: scrivimi dove preferisci — rispondo entro un giorno.",
      "ct.chat": "scrivi in chat", "ct.tgChannel": "Canale Telegram", "ct.mail": "Email", "ct.mailSub": "scegli come inviare",
      "cta.alt": `oppure <a ${PF_FORM}>compila il modulo di richiesta</a>`,
      "footer.privacy": "Informativa sulla privacy","footer.top": "Torna su ↑",
      "mail.title": "Come inviare l'email?",
      "mail.sub": "Scegli l'opzione più comoda — l'email si aprirà con indirizzo e oggetto già compilati.",
      "mail.inBrowser": "nel browser", "mail.yandex": "Yandex Mail",
      "mail.app": "App di posta", "mail.appSub": "su computer o telefono",
      "mail.copy": "Copia indirizzo", "mail.copySub": "e incollalo in qualsiasi email",
      "mail.subject": "Sito WebWorks: domanda",
      "toast.opening": "✉ Apro {name}…", "toast.openApp": "✉ Apro l'app di posta…",
      "toast.copied": "✓ Indirizzo email copiato — incollalo nel messaggio",
      "toast.copyFail": "Impossibile copiare — prova un'altra opzione",
      "toast.viber": "Se Viber non si è aperto — installa l'app Viber o scrivimi su Telegram / WhatsApp",

      "rf.eyebrow": "Recensione", "rf.title": "Condividi la tua impressione", "rf.rating": "Il tuo voto", "rf.ratingAria": "Voto",
      "rf.s5": "Eccellente", "rf.s4": "Buono", "rf.s3": "Discreto", "rf.s2": "Scarso", "rf.s1": "Pessimo",
      "rf.name": "Nome", "rf.namePh": "Il tuo nome",
      "rf.role": "Azienda / progetto <em>(facoltativo)</em>", "rf.rolePh": "Ad esempio: AutoService",
      "rf.text": "Recensione", "rf.textPh": "Com'è andato il lavoro, cosa ti è piaciuto?",
      "rf.consent": `Acconsento al trattamento dei dati personali e alla pubblicazione della recensione (nome, azienda, testo) secondo l'<a ${PRIV}>informativa sulla privacy</a>`,
      "rf.submit": "Invia recensione",
      "rf.errRating": "Dai un voto — clicca sulle stelle", "rf.errName": "Inserisci il nome",
      "rf.errText": "Scrivi una recensione — almeno un paio di frasi", "rf.errConsent": "Spunta il consenso al trattamento dei dati",
      "rf.sending": "Invio…", "rf.ok": "Grazie! La recensione apparirà dopo la verifica.",
      "err.network": "Nessuna connessione al server. Riprova più tardi.", "err.send": "Invio non riuscito. Riprova più tardi.",
      "term.build": "› compilazione del progetto…", "term.css": "✓ stili caricati", "term.anim": "✓ animazioni pronte",
      "term.pf": "✓ portfolio pronto", "term.done": "✓ fatto.", "term.welcome": "Benvenuto!",
      "code.comment": "// webworks.js — come creo i siti", "code.soul": "con il cuore", "code.happy": "// ✓ cliente soddisfatto"
    },

    /* ======================= ESPAÑOL ======================= */
    es: {
      "meta.title": "Creación de páginas web para empresas — WebWorks | Portafolio",
      "meta.desc": "WebWorks: creación de páginas web profesionales y a medida para empresas en Europa. Diseño web multilingüe, portafolio, reseñas y presupuesto online.",
      "nav.portfolio": "Portafolio", "nav.reviews": "Reseñas","nav.write": "Escribir",
      "aria.menu": "Menú", "aria.lang": "Idioma", "aria.close": "Cerrar", "aria.scroll": "Desplazar hacia abajo",
      "hero.eyebrow": "Diseño de páginas web para empresas", "pre.tag": "Webs a medida <em>para tu negocio</em>",
      "hero.title": TITLE('Hecho <i class="it">con alma,</i>', "avalado", "por clientes"),
      "hero.lead": "Diseño web para empresas y desarrollo de sitios web: soy diseñador web y creo páginas web profesionales, rápidas y adaptadas al móvil, para empresas y pymes en Polonia y toda Europa. Creación de sitios web para negocios, diseño de páginas web modernas y desarrollo de páginas web a medida: landing pages, páginas web para empresas y webs corporativas, tiendas online y calculadoras online. En los idiomas de tus clientes, con el dominio y todos los accesos a tu nombre.",
      "hero.cta": "Ver portafolio", "btn.review": "Dejar una reseña",
      "pf.eyebrow": "01 — Portafolio", "pf.title": "Webs que he <span class=\"accent\">creado</span>",
      "pf.view": "Vista", "pf.desktop": "Ordenador", "pf.mobile": "Móvil",
      "pf.urlIdle": "haz clic para abrir el portafolio", "pf.close": "✕ Contraer", "pf.open": "Abrir ↗",
      "pf.loading": "Cargando portafolio…", "pf.frameTitle": "Portafolio WebWorks", "pf.coverAria": "Abrir portafolio",
      "pf.coverTitle": "Ver <em>mi portafolio</em>",
      "pf.coverSub": "7 proyectos · sitios web, calculadoras, configuradores y sistemas de pedidos",
      "pf.hintMouse": "Haz clic — o pasa el cursor y mantenlo", "pf.hintTouch": "Toca para abrir",
      "pf.hint": `Puedes desplazarte y hacer clic en el portafolio aquí mismo. Saca el cursor de la ventana y se contraerá sola (o pulsa «✕ Contraer» / Esc). ¿Prefieres pantalla completa? <a ${PF}>Ábrelo en una pestaña nueva ↗</a>`,
      "rev.eyebrow": "03 — Reseñas", "rev.title": 'Lo que dicen <span class="accent">los clientes</span>',
      "rev.none": "Aún no hay reseñas", "rev.more": "Mostrar más",
      "rev.emptyTitle": "Aquí todavía hay silencio", "rev.emptyText": "¿Hemos trabajado juntos? Sé el primero en dejar una reseña.",
      "rev.emptyBtn": "Dejar la primera reseña",
      "rev.count": { one: "{n} reseña", other: "{n} reseñas" },
      "rev.avg": "valoración media · {count}", "rev.rateAria": "Valoración {n} de 5",















      "cta.title": '¿Necesitas una web?<br><span class="accent">Hablemos</span>',
      "cta.lead": "¿Necesitas crear página web? Contratar desarrollador web para mi empresa y empezar hoy: escríbeme donde te resulte cómodo — respondo en un día.",
      "ct.chat": "escribir al chat", "ct.tgChannel": "Canal de Telegram", "ct.mail": "Correo", "ct.mailSub": "elegir cómo enviar",
      "cta.alt": `o <a ${PF_FORM}>rellena el formulario de solicitud</a>`,
      "footer.privacy": "Política de privacidad","footer.top": "Arriba ↑",
      "mail.title": "¿Cómo enviar el correo?",
      "mail.sub": "Elige la opción que prefieras — el correo se abrirá con la dirección y el asunto ya rellenados.",
      "mail.inBrowser": "en el navegador", "mail.yandex": "Yandex Mail",
      "mail.app": "App de correo", "mail.appSub": "en el ordenador o el móvil",
      "mail.copy": "Copiar dirección", "mail.copySub": "y pegarla en cualquier correo",
      "mail.subject": "Sitio WebWorks: consulta",
      "toast.opening": "✉ Abriendo {name}…", "toast.openApp": "✉ Abriendo la app de correo…",
      "toast.copied": "✓ Dirección de correo copiada — pégala en tu mensaje",
      "toast.copyFail": "No se pudo copiar — prueba otra opción",
      "toast.viber": "Si Viber no se abrió — instala la app de Viber o escríbeme por Telegram / WhatsApp",

      "rf.eyebrow": "Reseña", "rf.title": "Comparte tu impresión", "rf.rating": "Tu valoración", "rf.ratingAria": "Valoración",
      "rf.s5": "Excelente", "rf.s4": "Bueno", "rf.s3": "Normal", "rf.s2": "Malo", "rf.s1": "Terrible",
      "rf.name": "Nombre", "rf.namePh": "Tu nombre",
      "rf.role": "Empresa / proyecto <em>(opcional)</em>", "rf.rolePh": "Por ejemplo: AutoService",
      "rf.text": "Reseña", "rf.textPh": "¿Cómo fue el trabajo, qué te gustó?",
      "rf.consent": `Acepto el tratamiento de mis datos personales y la publicación de la reseña (nombre, empresa, texto) de acuerdo con la <a ${PRIV}>política de privacidad</a>`,
      "rf.submit": "Enviar reseña",
      "rf.errRating": "Pon una valoración — pulsa las estrellas", "rf.errName": "Indica tu nombre",
      "rf.errText": "Escribe una reseña — al menos un par de frases", "rf.errConsent": "Marca el consentimiento para el tratamiento de datos",
      "rf.sending": "Enviando…", "rf.ok": "¡Gracias! La reseña aparecerá tras la revisión.",
      "err.network": "Sin conexión con el servidor. Inténtalo más tarde.", "err.send": "No se pudo enviar. Inténtalo más tarde.",
      "term.build": "› compilando el proyecto…", "term.css": "✓ estilos cargados", "term.anim": "✓ animaciones listas",
      "term.pf": "✓ portafolio listo", "term.done": "✓ listo.", "term.welcome": "¡Bienvenido!",
      "code.comment": "// webworks.js — cómo creo sitios web", "code.soul": "con alma", "code.happy": "// ✓ cliente feliz"
    }
  };

  const CODES = LANGS.map(l => l.code);
  const MAIN = "en";                                              // язык главной страницы «/»
  /* У каждого языка свой адрес: «/» — English, «/pl/», «/ru/», «/de/» … — остальные.
     Страницы с текстом на нужном языке собирает tools/build_pages.py. */
  const urlFor = (code) => (code === MAIN ? "/" : `/${code}/`);
  const path = location.pathname.replace(/index\.html$/, "");
  const pathLang = (() => { const m = path.match(/^\/([a-z]{2})\/$/); return m && CODES.includes(m[1]) && m[1] !== MAIN ? m[1] : null; })();
  const isSitePage = path === "/" || !!pathLang;                  // главная или языковая страница (не privacy, не кабинет)
  // Обновление (F5, «Обновить») языковой страницы /pl/, /de/ … ведёт на главную «/» с окном выбора языка — правило владельца:
  // браузер не «запоминает» язык. Обычный заход по ссылке, из закладки или из поиска (и поисковые роботы) — без изменений.
  if (pathLang) {
    let reload = false;
    try {
      const nav = performance.getEntriesByType("navigation")[0];
      reload = nav ? nav.type === "reload" : !!(performance.navigation && performance.navigation.type === 1);
    } catch (e) {}
    if (reload) { document.documentElement.style.visibility = "hidden"; location.replace("/"); }
  }
  const saved = (() => { try { const s = localStorage.getItem("ww_lang"); return CODES.includes(s) ? s : null; } catch (e) { return null; } })();
  const browserLang = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""])
    .map(x => String(x || "").slice(0, 2).toLowerCase()).find(x => CODES.includes(x)) || MAIN;
  // язык страницы задаёт её адрес: «/» — всегда English (сохранённый выбор здесь НЕ применяется),
  // /pl/, /de/ … — свой язык; на прочих страницах (privacy и т. п.) — сохранённый выбор или язык браузера
  let lang = pathLang || (isSitePage ? MAIN : (saved || browserLang));
  // экран выбора языка — при КАЖДОМ открытии любой главной («/», /pl/, /ru/ …), в т.ч. при заходе из поиска; на языковой странице рамка стоит на её языке
  const needsPick = isSitePage;
  const syncUrl = () => {
    if (!isSitePage) return;
    const want = urlFor(lang);
    if (location.pathname !== want) history.replaceState(history.state, "", want + location.search + location.hash);
  };
  if (pathLang) { try { localStorage.setItem("ww_lang", pathLang); } catch (e) {} }
  syncUrl();

  const raw = (key) => (D[lang] && D[lang][key] !== undefined ? D[lang][key] : D[MAIN] && D[MAIN][key] !== undefined ? D[MAIN][key] : D.ru[key]);
  const t = (key, vars) => {
    let v = raw(key);
    if (v === undefined) return key;
    if (typeof v === "string" && vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    return v;
  };
  const plural = (key, n) => {
    const forms = raw(key) || {};
    let cat = "other";
    try { cat = new Intl.PluralRules(lang).select(n); } catch (e) {}
    return String(forms[cat] || forms.other || forms.many || "").replace("{n}", n);
  };

  const apply = (root = document) => {
    root.querySelectorAll("[data-i18n]").forEach(el => {
      el.textContent = t(el.dataset.i18n);
      if (el.hasAttribute("data-scramble")) el.dataset.text = el.textContent; // для эффекта «расшифровки»
    });
    root.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    root.querySelectorAll("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
    document.documentElement.lang = lang;
    document.title = t("meta.title");
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", t("meta.desc"));
  };

  const set = (code) => {
    if (!CODES.includes(code) || code === lang) return;
    lang = code;
    try { localStorage.setItem("ww_lang", code); } catch (e) {}
    syncUrl();                                                     // адрес меняется на /pl/, /de/ … без перезагрузки
    apply();
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang } }));
  };

  const add = (extra) => { Object.keys(extra).forEach(l => { D[l] = Object.assign(D[l] || {}, extra[l]); }); };

  return { LANGS, MAIN, t, plural, apply, set, add, urlFor, needsPick, browserLang, get lang() { return lang; } };
})();
