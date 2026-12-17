/*
  ФОРМА ЗАЯВКИ — та же, что на сайте WEBWORKS (js/script.js, блок PROJECT INQUIRY FORM):
  тот же код, те же проверки, выбор страны и тот же Google Apps Script → общая Google Таблица «Заявки»
  (номер заявки, статусы, письма клиенту). Оформление — своё, в цветах этого сайта (css/inquiry.css).

  Отличия от WEBWORKS (только они):
   • переводы подключаются к переводам этого сайта (I18N), язык — как у сайта;
   • в конец описания добавляется пометка, с какого сайта пришла заявка;
   • форму можно открыть из калькулятора — выбор клиента подставляется в описание;
   • статистика визитов здесь не ведётся.
  Код между отметками «── из WEBWORKS ──» лучше не менять: при правках в WEBWORKS его можно заменить целиком.
*/
(function(){
  "use strict";

  var WEBWORKS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec";

  // Пометка в конце описания: в таблице сразу видно, что заявка с этого сайта, а не с WEBWORKS
  var INQUIRY_SITE_MARK = "\n\n— " + (location.hostname && location.hostname !== "localhost" && location.hostname !== "127.0.0.1"
    ? location.hostname : "webworks-site") + " (WebWorks: портфолио и отзывы)";

  var TRANSLATIONS = {
    "en": {
      "inquiry_title": "Tell me about your project",
      "inquiry_intro": "Write in whatever language is easiest for you — describe what you want, and I'll reply by email within 24 hours.",
      "inquiry_label_name": "Your name",
      "inquiry_ph_name": "John Smith",
      "inquiry_label_email": "Your email",
      "inquiry_ph_email": "name@mail.com",
      "inquiry_label_phone": "Phone (optional)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Messaging apps on this number:",
      "inquiry_messenger_none": "None",
      "inquiry_label_message": "What do you want on your site?",
      "inquiry_ph_message": "Describe your business, what the site should do, any examples you like...",
      "inquiry_label_files": "Photos or videos (optional)",
      "inquiry_files_btn": "Attach files",
      "inquiry_files_hint": "Photos, a short video or a ZIP archive — up to 6 files, 15 MB in total.",
      "inquiry_err_files": "These files can't be attached: up to 6 files and 15 MB in total (photos, video, ZIP).",
      "inquiry_file_remove": "Remove",
      "inquiry_err_name": "Please enter your name.",
      "inquiry_err_email_required": "Please enter your email.",
      "inquiry_err_email_latin": "Enter the address in Latin letters, e.g. name@mail.com",
      "inquiry_err_phone_invalid": "Check the phone number for the selected country.",
      "inquiry_err_send": "The message was not sent — check your internet connection and try again.",
      "inquiry_send_by_email": "Or send it by e-mail",
      "inquiry_err_message": "Please describe your project in more detail (at least 20 characters).",
      "inquiry_consent": "I agree to the processing of my data to answer this request in accordance with the <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">privacy policy</a>",
      "inquiry_err_consent": "Please accept the privacy policy.",
      "inquiry_msg_counter": "Characters entered: {len} (minimum {min})",
      "inquiry_submit": "Send",
      "inquiry_sending": "Sending...",
      "inquiry_note": "Sent straight to me — write in your own language, no phone call needed.",
      "inquiry_sent": "Sent! I'll reply by email within 24 hours.",
      "inquiry_sent_btn": "Sent ✓",
      "title_inquiry_submit": "Sends your message",
      "inquiry_open": "Send a request",
      "inquiry_or": "or",
      "inquiry_btn_title": "Fill in the request form",
      "inquiry_btn_sub": "2 minutes · I reply within a day",
      "inquiry_calc_intro": "My choice in the calculator:"
    },
    "pl": {
      "inquiry_title": "Opowiedz mi o swoim projekcie",
      "inquiry_intro": "Pisz w języku, który jest dla Ciebie najwygodniejszy — opisz, czego potrzebujesz, a odpowiem e-mailem w ciągu 24 godzin.",
      "inquiry_label_name": "Twoje imię",
      "inquiry_ph_name": "Jan Kowalski",
      "inquiry_label_email": "Twój e-mail",
      "inquiry_ph_email": "imie@mail.com",
      "inquiry_label_phone": "Telefon (opcjonalnie)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Komunikatory na tym numerze:",
      "inquiry_messenger_none": "Brak",
      "inquiry_label_message": "Co ma się znaleźć na Twojej stronie?",
      "inquiry_ph_message": "Opisz swoją firmę, co strona powinna robić, przykłady, które Ci się podobają...",
      "inquiry_label_files": "Zdjęcia lub wideo (opcjonalnie)",
      "inquiry_files_btn": "Dołącz pliki",
      "inquiry_files_hint": "Zdjęcia, krótkie wideo lub archiwum ZIP — do 6 plików, łącznie do 15 MB.",
      "inquiry_err_files": "Nie można dołączyć tych plików: do 6 plików i 15 MB łącznie (zdjęcia, wideo, ZIP).",
      "inquiry_file_remove": "Usuń",
      "inquiry_err_name": "Podaj swoje imię.",
      "inquiry_err_email_required": "Podaj swój e-mail.",
      "inquiry_err_email_latin": "Wpisz adres literami łacińskimi, np. name@mail.com",
      "inquiry_err_phone_invalid": "Sprawdź numer telefonu dla wybranego kraju.",
      "inquiry_err_send": "Wiadomość nie została wysłana — sprawdź połączenie z internetem i spróbuj ponownie.",
      "inquiry_send_by_email": "Albo wyślij e-mailem",
      "inquiry_err_message": "Opisz swój projekt dokładniej (co najmniej 20 znaków).",
      "inquiry_consent": "Wyrażam zgodę na przetwarzanie moich danych w celu odpowiedzi na zapytanie zgodnie z <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">polityką prywatności</a>",
      "inquiry_err_consent": "Zaznacz zgodę na politykę prywatności.",
      "inquiry_msg_counter": "Wpisano znaków: {len} (minimum {min})",
      "inquiry_submit": "Wyślij",
      "inquiry_sending": "Wysyłanie...",
      "inquiry_note": "Trafia prosto do mnie — pisz w swoim języku, bez dzwonienia.",
      "inquiry_sent": "Wysłano! Odpowiem e-mailem w ciągu 24 godzin.",
      "inquiry_sent_btn": "Wysłano ✓",
      "title_inquiry_submit": "Wysyła Twoją wiadomość",
      "inquiry_open": "Wyślij zapytanie",
      "inquiry_or": "lub",
      "inquiry_btn_title": "Wypełnij formularz zapytania",
      "inquiry_btn_sub": "2 minuty · odpowiem w ciągu dnia",
      "inquiry_calc_intro": "Mój wybór w kalkulatorze:"
    },
    "de": {
      "inquiry_title": "Erzählen Sie mir von Ihrem Projekt",
      "inquiry_intro": "Schreiben Sie in der Sprache, die Ihnen am leichtesten fällt — beschreiben Sie, was Sie brauchen, und ich antworte per E-Mail innerhalb von 24 Stunden.",
      "inquiry_label_name": "Ihr Name",
      "inquiry_ph_name": "Max Mustermann",
      "inquiry_label_email": "Ihre E-Mail",
      "inquiry_ph_email": "name@mail.com",
      "inquiry_label_phone": "Telefon (optional)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Messenger auf dieser Nummer:",
      "inquiry_messenger_none": "Keine",
      "inquiry_label_message": "Was soll auf Ihrer Website stehen?",
      "inquiry_ph_message": "Beschreiben Sie Ihr Unternehmen, was die Website tun soll, Beispiele, die Ihnen gefallen ...",
      "inquiry_label_files": "Fotos oder Videos (optional)",
      "inquiry_files_btn": "Dateien anhängen",
      "inquiry_files_hint": "Fotos, ein kurzes Video oder ein ZIP-Archiv — bis zu 6 Dateien, insgesamt 15 MB.",
      "inquiry_err_files": "Diese Dateien können nicht angehängt werden: bis zu 6 Dateien und 15 MB insgesamt (Fotos, Video, ZIP).",
      "inquiry_file_remove": "Entfernen",
      "inquiry_err_name": "Bitte geben Sie Ihren Namen ein.",
      "inquiry_err_email_required": "Bitte geben Sie Ihre E-Mail-Adresse ein.",
      "inquiry_err_email_latin": "Geben Sie die Adresse in lateinischen Buchstaben ein, z. B. name@mail.com",
      "inquiry_err_phone_invalid": "Überprüfen Sie die Telefonnummer für das ausgewählte Land.",
      "inquiry_err_send": "Die Nachricht wurde nicht gesendet — prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.",
      "inquiry_send_by_email": "Oder per E-Mail senden",
      "inquiry_err_message": "Bitte beschreiben Sie Ihr Projekt genauer (mindestens 20 Zeichen).",
      "inquiry_consent": "Ich stimme der Verarbeitung meiner Daten zur Beantwortung der Anfrage gemäß der <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">Datenschutzerklärung</a> zu",
      "inquiry_err_consent": "Bitte stimmen Sie der Datenschutzerklärung zu.",
      "inquiry_msg_counter": "Eingegebene Zeichen: {len} (mindestens {min})",
      "inquiry_submit": "Senden",
      "inquiry_sending": "Wird gesendet...",
      "inquiry_note": "Geht direkt an mich — schreiben Sie in Ihrer eigenen Sprache, kein Anruf nötig.",
      "inquiry_sent": "Gesendet! Ich antworte Ihnen per E-Mail innerhalb von 24 Stunden.",
      "inquiry_sent_btn": "Gesendet ✓",
      "title_inquiry_submit": "Sendet Ihre Nachricht",
      "inquiry_open": "Anfrage senden",
      "inquiry_or": "oder",
      "inquiry_btn_title": "Anfrageformular ausfüllen",
      "inquiry_btn_sub": "2 Minuten · Antwort innerhalb eines Tages",
      "inquiry_calc_intro": "Meine Auswahl im Rechner:"
    },
    "fr": {
      "inquiry_title": "Parlez-moi de votre projet",
      "inquiry_intro": "Écrivez dans la langue qui vous convient — décrivez ce que vous voulez et je vous réponds par e-mail sous 24 heures.",
      "inquiry_label_name": "Votre nom",
      "inquiry_ph_name": "Jean Dupont",
      "inquiry_label_email": "Votre e-mail",
      "inquiry_ph_email": "nom@mail.com",
      "inquiry_label_phone": "Téléphone (facultatif)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Messageries sur ce numéro :",
      "inquiry_messenger_none": "Aucun",
      "inquiry_label_message": "Que voulez-vous sur votre site ?",
      "inquiry_ph_message": "Décrivez votre activité, ce que le site doit faire, les exemples qui vous plaisent...",
      "inquiry_label_files": "Photos ou vidéos (facultatif)",
      "inquiry_files_btn": "Joindre des fichiers",
      "inquiry_files_hint": "Photos, courte vidéo ou archive ZIP — jusqu'à 6 fichiers, 15 Mo au total.",
      "inquiry_err_files": "Ces fichiers ne peuvent pas être joints : 6 fichiers et 15 Mo au total maximum (photos, vidéo, ZIP).",
      "inquiry_file_remove": "Retirer",
      "inquiry_err_name": "Veuillez saisir votre nom.",
      "inquiry_err_email_required": "Veuillez saisir votre e-mail.",
      "inquiry_err_email_latin": "Saisissez l'adresse en caractères latins, par exemple name@mail.com",
      "inquiry_err_phone_invalid": "Vérifiez le numéro pour le pays sélectionné.",
      "inquiry_err_send": "Le message n'a pas été envoyé — vérifiez votre connexion internet et réessayez.",
      "inquiry_send_by_email": "Ou l'envoyer par e-mail",
      "inquiry_err_message": "Décrivez votre projet plus en détail (au moins 20 caractères).",
      "inquiry_consent": "J'accepte le traitement de mes données pour répondre à la demande conformément à la <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">politique de confidentialité</a>",
      "inquiry_err_consent": "Veuillez accepter la politique de confidentialité.",
      "inquiry_msg_counter": "Caractères saisis : {len} (minimum {min})",
      "inquiry_submit": "Envoyer",
      "inquiry_sending": "Envoi...",
      "inquiry_note": "Votre message m'arrive directement — écrivez dans votre langue, aucun appel nécessaire.",
      "inquiry_sent": "Envoyé ! Je vous réponds par e-mail sous 24 heures.",
      "inquiry_sent_btn": "Envoyé ✓",
      "title_inquiry_submit": "Envoie votre message",
      "inquiry_open": "Envoyer une demande",
      "inquiry_or": "ou",
      "inquiry_btn_title": "Remplir le formulaire de demande",
      "inquiry_btn_sub": "2 minutes · réponse dans la journée",
      "inquiry_calc_intro": "Mon choix dans le calculateur :"
    },
    "it": {
      "inquiry_title": "Parlami del tuo progetto",
      "inquiry_intro": "Scrivi nella lingua che preferisci — descrivi cosa ti serve e ti rispondo via e-mail entro 24 ore.",
      "inquiry_label_name": "Il tuo nome",
      "inquiry_ph_name": "Mario Rossi",
      "inquiry_label_email": "La tua e-mail",
      "inquiry_ph_email": "nome@mail.com",
      "inquiry_label_phone": "Telefono (facoltativo)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "App di messaggistica su questo numero:",
      "inquiry_messenger_none": "Nessuno",
      "inquiry_label_message": "Cosa vuoi nel tuo sito?",
      "inquiry_ph_message": "Descrivi la tua attività, cosa deve fare il sito, gli esempi che ti piacciono...",
      "inquiry_label_files": "Foto o video (facoltativo)",
      "inquiry_files_btn": "Allega file",
      "inquiry_files_hint": "Foto, un breve video o un archivio ZIP — fino a 6 file, 15 MB in totale.",
      "inquiry_err_files": "Questi file non possono essere allegati: massimo 6 file e 15 MB in totale (foto, video, ZIP).",
      "inquiry_file_remove": "Rimuovi",
      "inquiry_err_name": "Inserisci il tuo nome.",
      "inquiry_err_email_required": "Inserisci la tua e-mail.",
      "inquiry_err_email_latin": "Inserisci l'indirizzo in caratteri latini, ad esempio name@mail.com",
      "inquiry_err_phone_invalid": "Controlla il numero per il paese selezionato.",
      "inquiry_err_send": "Il messaggio non è stato inviato — controlla la connessione a internet e riprova.",
      "inquiry_send_by_email": "Oppure invialo via e-mail",
      "inquiry_err_message": "Descrivi il progetto più in dettaglio (almeno 20 caratteri).",
      "inquiry_consent": "Acconsento al trattamento dei miei dati per rispondere alla richiesta secondo l'<a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">informativa sulla privacy</a>",
      "inquiry_err_consent": "Accetta l'informativa sulla privacy.",
      "inquiry_msg_counter": "Caratteri inseriti: {len} (minimo {min})",
      "inquiry_submit": "Invia",
      "inquiry_sending": "Invio...",
      "inquiry_note": "Arriva direttamente a me — scrivi nella tua lingua, non serve telefonare.",
      "inquiry_sent": "Inviato! Ti rispondo via e-mail entro 24 ore.",
      "inquiry_sent_btn": "Inviato ✓",
      "title_inquiry_submit": "Invia il tuo messaggio",
      "inquiry_open": "Invia una richiesta",
      "inquiry_or": "oppure",
      "inquiry_btn_title": "Compila il modulo di richiesta",
      "inquiry_btn_sub": "2 minuti · rispondo entro un giorno",
      "inquiry_calc_intro": "La mia scelta nel calcolatore:"
    },
    "es": {
      "inquiry_title": "Cuéntame tu proyecto",
      "inquiry_intro": "Escribe en el idioma que te resulte más cómodo: describe lo que quieres y te responderé por correo en 24 horas.",
      "inquiry_label_name": "Tu nombre",
      "inquiry_ph_name": "Juan García",
      "inquiry_label_email": "Tu correo",
      "inquiry_ph_email": "nombre@mail.com",
      "inquiry_label_phone": "Teléfono (opcional)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Apps de mensajería en este número:",
      "inquiry_messenger_none": "Ninguno",
      "inquiry_label_message": "¿Qué quieres en tu sitio?",
      "inquiry_ph_message": "Describe tu negocio, qué debe hacer el sitio, ejemplos que te gusten...",
      "inquiry_label_files": "Fotos o vídeos (opcional)",
      "inquiry_files_btn": "Adjuntar archivos",
      "inquiry_files_hint": "Fotos, un vídeo corto o un archivo ZIP: hasta 6 archivos, 15 MB en total.",
      "inquiry_err_files": "No se pueden adjuntar estos archivos: hasta 6 archivos y 15 MB en total (fotos, vídeo, ZIP).",
      "inquiry_file_remove": "Quitar",
      "inquiry_err_name": "Escribe tu nombre.",
      "inquiry_err_email_required": "Escribe tu correo.",
      "inquiry_err_email_latin": "Escribe la dirección con letras latinas, por ejemplo name@mail.com",
      "inquiry_err_phone_invalid": "Revisa el número para el país seleccionado.",
      "inquiry_err_send": "El mensaje no se ha enviado: comprueba tu conexión a internet y vuelve a intentarlo.",
      "inquiry_send_by_email": "O envíalo por correo",
      "inquiry_err_message": "Describe tu proyecto con más detalle (al menos 20 caracteres).",
      "inquiry_consent": "Acepto el tratamiento de mis datos para responder a la solicitud según la <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">política de privacidad</a>",
      "inquiry_err_consent": "Acepta la política de privacidad.",
      "inquiry_msg_counter": "Caracteres escritos: {len} (mínimo {min})",
      "inquiry_submit": "Enviar",
      "inquiry_sending": "Enviando...",
      "inquiry_note": "Me llega directamente: escribe en tu idioma, no hace falta llamar.",
      "inquiry_sent": "¡Enviado! Te responderé por correo en 24 horas.",
      "inquiry_sent_btn": "Enviado ✓",
      "title_inquiry_submit": "Envía tu mensaje",
      "inquiry_open": "Enviar solicitud",
      "inquiry_or": "o",
      "inquiry_btn_title": "Rellenar el formulario de solicitud",
      "inquiry_btn_sub": "2 minutos · respondo en un día",
      "inquiry_calc_intro": "Mi elección en la calculadora:"
    },
    "ru": {
      "inquiry_title": "Расскажите о своём проекте",
      "inquiry_intro": "Пишите на любом удобном вам языке — опишите, что вам нужно, и я отвечу по email в течение 24 часов.",
      "inquiry_label_name": "Ваше имя",
      "inquiry_ph_name": "Иван Иванов",
      "inquiry_label_email": "Ваш email",
      "inquiry_ph_email": "name@mail.com",
      "inquiry_label_phone": "Телефон (необязательно)",
      "inquiry_ph_phone": "512 345 678",
      "inquiry_messenger_question": "Мессенджеры на этом номере:",
      "inquiry_messenger_none": "Нет",
      "inquiry_label_message": "Что вы хотите видеть на сайте?",
      "inquiry_ph_message": "Опишите свой бизнес, что должен уметь сайт, примеры, которые вам нравятся...",
      "inquiry_label_files": "Фото или видео (необязательно)",
      "inquiry_files_btn": "Прикрепить файлы",
      "inquiry_files_hint": "Фото, короткое видео или архив ZIP — до 6 файлов, всего до 15 МБ.",
      "inquiry_err_files": "Эти файлы нельзя прикрепить: до 6 файлов и 15 МБ суммарно (фото, видео, ZIP).",
      "inquiry_file_remove": "Убрать",
      "inquiry_err_name": "Пожалуйста, введите ваше имя.",
      "inquiry_err_email_required": "Пожалуйста, введите ваш email.",
      "inquiry_err_email_latin": "Введите адрес латиницей, например name@mail.com",
      "inquiry_err_phone_invalid": "Проверьте номер телефона для выбранной страны.",
      "inquiry_err_send": "Сообщение не отправлено — проверьте подключение к интернету и попробуйте ещё раз.",
      "inquiry_send_by_email": "Или отправьте по email",
      "inquiry_err_message": "Опишите проект подробнее (минимум 20 символов).",
      "inquiry_consent": "Я согласен(на) на обработку моих данных для ответа на заявку в соответствии с <a href=\"/privacy.html\" target=\"_blank\" rel=\"noopener\">политикой конфиденциальности</a>",
      "inquiry_err_consent": "Отметьте согласие с политикой конфиденциальности.",
      "inquiry_msg_counter": "Введено символов: {len} (минимум {min})",
      "inquiry_submit": "Отправить",
      "inquiry_sending": "Отправка...",
      "inquiry_note": "Придёт прямо мне — пишите на своём языке, звонить не нужно.",
      "inquiry_sent": "Отправлено! Я отвечу вам по email в течение 24 часов.",
      "inquiry_sent_btn": "Отправлено ✓",
      "title_inquiry_submit": "Отправляет ваше сообщение",
      "inquiry_open": "Оставить заявку",
      "inquiry_or": "или",
      "inquiry_btn_title": "Заполнить форму заявки",
      "inquiry_btn_sub": "2 минуты · отвечу в течение дня",
      "inquiry_calc_intro": "Мой выбор в калькуляторе:"
    }
  };
  // тексты с data-i18n в разметке переводит сам сайт
  if (window.I18N && I18N.add) I18N.add(TRANSLATIONS);

  // ── из WEBWORKS ──────────────────────────────────────────────
  var uiAudioCtx = null;

  function getUiAudioContext(){
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!uiAudioCtx){ uiAudioCtx = new Ctx(); }
    // "suspended" (not unlocked yet) or iOS "interrupted" (after a call,
    // Siri, switching apps) — both need resume() to make sound again.
    if (uiAudioCtx.state !== "running"){ try { uiAudioCtx.resume(); } catch (e) { /* ignore */ } }
    return uiAudioCtx;
  }

  function playCtaClickSound(){
    try {
      var ctx = getUiAudioContext();
      if (!ctx) return;
      var now = ctx.currentTime;

      var notes = [523.25, 659.25]; // C5, E5
      for (var i = 0; i < notes.length; i++){
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "triangle";
        var startAt = now + i * 0.045;
        osc.frequency.setValueAtTime(notes[i], startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.32);

        osc.start(startAt);
        osc.stop(startAt + 0.34);
      }
    } catch (e) { /* Web Audio unavailable — silently skip the sound */ }
  }

  var COUNTRY_CODES = [
    { name:"Poland",          code:"+48",  iso2:"pl", digits:9  },
    { name:"Germany",         code:"+49",  iso2:"de", digits:10, min:7, max:11 },   // numbers have different lengths
    { name:"United Kingdom",  code:"+44",  iso2:"gb", digits:10 },
    { name:"France",          code:"+33",  iso2:"fr", digits:9  },
    { name:"Italy",           code:"+39",  iso2:"it", digits:10, min:6, max:11 },
    { name:"Spain",           code:"+34",  iso2:"es", digits:9  },
    { name:"Netherlands",     code:"+31",  iso2:"nl", digits:9  },
    { name:"Belgium",         code:"+32",  iso2:"be", digits:9  },
    { name:"Austria",         code:"+43",  iso2:"at", digits:10, min:7, max:13 },
    { name:"Switzerland",     code:"+41",  iso2:"ch", digits:9  },
    { name:"Czechia",         code:"+420", iso2:"cz", digits:9  },
    { name:"Slovakia",        code:"+421", iso2:"sk", digits:9  },
    { name:"Portugal",        code:"+351", iso2:"pt", digits:9  },
    { name:"Denmark",         code:"+45",  iso2:"dk", digits:8  },
    { name:"Norway",          code:"+47",  iso2:"no", digits:8  },
    { name:"Sweden",          code:"+46",  iso2:"se", digits:9  },
    { name:"Finland",         code:"+358", iso2:"fi", digits:9  },
    { name:"Ireland",         code:"+353", iso2:"ie", digits:9  },
    { name:"Greece",          code:"+30",  iso2:"gr", digits:10 },
    { name:"Hungary",         code:"+36",  iso2:"hu", digits:9  },
    { name:"Romania",         code:"+40",  iso2:"ro", digits:9  },
    { name:"Bulgaria",        code:"+359", iso2:"bg", digits:9  },
    { name:"Ukraine",         code:"+380", iso2:"ua", digits:9  },
    { name:"Russia",          code:"+7",   iso2:"ru", digits:10 }
  ];

  function localCountryName(c){
    try {
      var lang = document.documentElement.getAttribute("lang") || "en";
      return new Intl.DisplayNames([lang], { type: "region" }).of(c.iso2.toUpperCase()) || c.name;
    } catch (e) { return c.name; }
  }

  function refreshCountryNames(){
    if (!COUNTRY_CODES) return;
    var opts = document.querySelectorAll(".country-option");
    for (var i = 0; i < opts.length; i++){
      var c = COUNTRY_CODES[Number(opts[i].getAttribute("data-index"))];
      var nameEl = opts[i].querySelector(".country-option-name");
      if (c && nameEl){ nameEl.textContent = localCountryName(c); }
    }
    // Selected-country buttons: hover tooltip + flag alt in the current language
    var pickers = document.querySelectorAll(".country-select-btn[data-country-index]");
    for (var k = 0; k < pickers.length; k++){
      var sel = COUNTRY_CODES[Number(pickers[k].getAttribute("data-country-index"))];
      if (!sel) continue;
      pickers[k].title = localCountryName(sel);
      var flag = pickers[k].querySelector("img");
      if (flag){ flag.alt = localCountryName(sel); }
    }
  }

  function createCountrySelect(ids, onSelect){
    var btn = document.getElementById(ids.btn);
    var box = document.getElementById(ids.box);
    var dropdown = document.getElementById(ids.dropdown);
    var flagImg = document.getElementById(ids.flagImg);
    var codeText = document.getElementById(ids.codeText);

    var selected = COUNTRY_CODES[0];
    var api = { getSelectedCountry: function(){ return selected; } };

    if (!btn || !dropdown) return api;

    var optionsBuilt = false;
    function buildOptions(){
      if (optionsBuilt) return;
      optionsBuilt = true;
      dropdown.innerHTML = COUNTRY_CODES.map(function(c, i){
        return '<div class="country-option" role="option" data-index="' + i + '" tabindex="-1">' +
          // Decorative: the country name is written right next to the flag
          '<img class="country-flag-img" src="https://flagcdn.com/24x18/' + c.iso2 + '.png" alt="" loading="lazy">' +
          '<span class="country-option-code">' + c.code + '</span>' +
          '<span class="country-option-name">' + localCountryName(c) + '</span>' +
          '</div>';
      }).join("");
    }

    function selectCountry(country){
      selected = country;
      codeText.textContent = country.code;
      flagImg.src = "https://flagcdn.com/24x18/" + country.iso2 + ".png";
      flagImg.alt = localCountryName(country);
      btn.title = localCountryName(country);
      btn.setAttribute("data-country-index", COUNTRY_CODES.indexOf(country));
      if (onSelect){ onSelect(country); }
    }

    selectCountry(COUNTRY_CODES[0]);

    function closeDropdown(){
      dropdown.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
    function openDropdown(){
      buildOptions();
      dropdown.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
    }

    btn.addEventListener("click", function(e){
      e.stopPropagation();
      if (dropdown.classList.contains("open")){ closeDropdown(); } else { openDropdown(); }
    });

    dropdown.addEventListener("click", function(e){
      var opt = e.target.closest ? e.target.closest(".country-option") : null;
      if (!opt) return;
      selectCountry(COUNTRY_CODES[Number(opt.getAttribute("data-index"))]);
      closeDropdown();
    });

    document.addEventListener("click", function(e){
      if (box && !box.contains(e.target)){ closeDropdown(); }
    });
    document.addEventListener("keydown", function(e){
      if (e.key === "Escape"){ closeDropdown(); }
    });

    return api;
  }

  var inquiryNameInput = document.getElementById("inquiryName");
  var inquiryEmailInput = document.getElementById("inquiryEmail");
  var inquiryMessageInput = document.getElementById("inquiryMessage");
  var inquirySubmitBtn = document.getElementById("inquirySubmit");
  var inquiryStatus = document.getElementById("inquiryStatus");
  var contactCtaBtn = document.getElementById("contactCtaBtn");

  function checkInquiryField(input, isValid){
    var field = input.closest(".order-field");
    if (field){ field.classList.toggle("is-valid", isValid); }
    return isValid;
  }

  // Same behavior as the Arduino/ESP32 order form: the green
  // checkmark never flickers while typing — it's hidden on every
  // keystroke and only reappears once the visitor leaves the field
  // (blur) with a valid value.
  function hideInquiryCheck(input){ checkInquiryField(input, false); }

  var inquiryPhoneNumberInput = document.getElementById("inquiryPhoneNumber");
  var inquiryWhatsappCheck = document.getElementById("inquiryWhatsapp");
  var inquiryViberCheck = document.getElementById("inquiryViber");
  var inquiryTelegramCheck = document.getElementById("inquiryTelegram");
  var inquiryMsgNoneCheck = document.getElementById("inquiryMsgNone");
  var inquiryFormError = document.getElementById("inquiryFormError");
  var inquiryNameField = document.getElementById("inquiryNameField");
  var inquiryEmailField = document.getElementById("inquiryEmailField");
  var inquiryPhoneField = document.getElementById("inquiryPhoneField");
  var inquiryMessageField = document.getElementById("inquiryMessageField");
  // (этот сайт) обязательная галочка согласия с политикой конфиденциальности
  var inquiryConsentCheck = document.getElementById("inquiryConsent");
  var inquiryConsentField = document.getElementById("inquiryConsentField");

  // Name: at least 2 characters (letters, spaces, hyphens…) — the green check appears only for a real name.
  function isInquiryNameValid(){ return inquiryNameInput.value.trim().length >= 2; }

  // Email: the browser's own type="email" check, plus "the domain has a dot" (name@mail.com) and Latin
  // characters only. No list of allowed endings and no extra rules — ordinary addresses are never rejected.
  function hasNonLatinEmailChars(value){ return /[^\x21-\x7E]/.test(value); }
  function isInquiryEmailValid(){
    var value = inquiryEmailInput.value.trim();
    if (!value || hasNonLatinEmailChars(value)) return false;
    if (inquiryEmailInput.validity && !inquiryEmailInput.validity.valid) return false;
    var at = value.lastIndexOf("@");
    return at > 0 && value.slice(at + 1).indexOf(".") > 0 && !/\.$/.test(value);
  }

  // Phone: some countries have numbers of different lengths (Germany, Austria, Italy…), so a country may give
  // a range "min"–"max" of digits after the dial code; the others have one exact length ("digits").
  function inquiryPhoneDigitsOk(count, country){
    var min = country ? (country.min || country.digits) : 6;
    var max = country ? (country.max || country.digits) : 6;
    return count >= min && count <= max;
  }

  // "Нет" исключает выбор мессенджеров, и наоборот — тот же приём,
  // что в Arduino/ESP32 order form.
  var inquiryMessengerCheckboxes = [inquiryWhatsappCheck, inquiryViberCheck, inquiryTelegramCheck];
  if (inquiryMsgNoneCheck){
    inquiryMsgNoneCheck.addEventListener("change", function(){
      if (inquiryMsgNoneCheck.checked){
        inquiryMessengerCheckboxes.forEach(function(cb){ if (cb) cb.checked = false; });
      }
    });
  }
  inquiryMessengerCheckboxes.forEach(function(cb){
    if (!cb) return;
    cb.addEventListener("change", function(){
      if (cb.checked && inquiryMsgNoneCheck){ inquiryMsgNoneCheck.checked = false; }
    });
  });

  var inquiryCountrySelect = createCountrySelect({
    btn: "inquiryCountrySelectBtn", box: "inquiryCountrySelectBox", dropdown: "inquiryCountrySelectDropdown",
    flagImg: "inquiryCountrySelectFlagImg", codeText: "inquiryCountrySelectCodeText"
  }, function(country){
    updateInquiryPhonePlaceholder(country);
    if (inquiryCountrySelect){
      checkInquiryField(inquiryPhoneNumberInput, isInquiryPhoneFilledAndValid());
      updateInquiryMessengerVisibility();
    }
  });

  var inquiryAlreadySent = false;
  var inquirySendFailed = false;     // the last attempt did not reach the server (error line + e-mail link shown)

  var inquiryMailtoHref = "";

  // Error line after a failed send: "Could not send…" + a link that opens the visitor's e-mail app.
  function showInquirySendError(){
    if (!inquiryFormError) return;
    inquiryFormError.textContent = inquiryErrorText("inquiry_err_send") + " ";
    if (inquiryMailtoHref){
      var link = document.createElement("a");
      link.href = inquiryMailtoHref;
      link.className = "inquiry-mail-link";
      link.textContent = inquiryErrorText("inquiry_send_by_email");
      inquiryFormError.appendChild(link);
    }
  }

  function showInquirySuccess(show){
    if (!inquiryStatus) return;
    inquiryStatus.textContent = show ? inquiryErrorText("inquiry_sent") : "";
    inquiryStatus.hidden = !show;
    inquiryStatus.classList.toggle("is-shown", show);
  }

  // Once an inquiry has been saved the button stays locked (no accidental double-send). Changing any
  // field unlocks it again, so a corrected or second inquiry can be sent.
  function resetInquirySubmitLock(){
    if (!inquiryAlreadySent) return;
    inquiryAlreadySent = false;
    inquirySubmitBtn.disabled = false;
    inquirySubmitBtn.classList.remove("sending", "loading", "error");
    inquirySubmitBtn.textContent = inquiryErrorText("inquiry_submit") || "Send";
    showInquirySuccess(false);
    if (typeof syncInquirySubmitReady === "function"){ syncInquirySubmitReady(); }
  }

  /* --------------------------------------------------------
     VALIDATION — same approach as the Arduino/ESP32 order form:
     one combined error line above the button (always showing
     the FIRST problem, top-to-bottom in field order), a red
     border+tint on every invalid field, a short shake + scroll
     on the first invalid field when the visitor actually presses
     Send, and a short "buzz" sound — but only once per distinct
     message, so it doesn't beep on every keystroke.
     -------------------------------------------------------- */
  var lastShownInquiryError = "";
  var currentInquiryErrorKey = "";

  function inquiryErrorText(key){
    var lang = document.documentElement.getAttribute("lang") || "en";
    var dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    return (dict && dict[key]) || (TRANSLATIONS.en && TRANSLATIONS.en[key]) || "";
  }

  function playInquiryErrorSound(){
    try {
      var ctx = getUiAudioContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      var tones = [{ f1: 300, f2: 220, delay: 0 }, { f1: 260, f2: 180, delay: 0.1 }];
      for (var ti = 0; ti < tones.length; ti++){
        var t = tones[ti];
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "square";
        var startAt = now + t.delay;
        var dur = 0.09;
        osc.frequency.setValueAtTime(t.f1, startAt);
        osc.frequency.exponentialRampToValueAtTime(t.f2, startAt + dur * 0.7);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.06, startAt + dur * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.03);
      }
    } catch (e) { /* Web Audio unavailable — silently skip the sound */ }
  }

  // Same cheerful rising major arpeggio as the Arduino/ESP32 order
  // form's "заявка успешно отправлена" chime (E5-G5-B5-E6, sine).
  function playInquirySendSuccessSound(){
    try {
      var ctx = getUiAudioContext();
      if (!ctx) return;
      var now = ctx.currentTime;
      var tones = [
        { f: 659,  dur: 0.10, vol: 0.09, delay: 0 },    // E5
        { f: 784,  dur: 0.10, vol: 0.09, delay: 0.08 }, // G5
        { f: 988,  dur: 0.10, vol: 0.09, delay: 0.16 }, // B5
        { f: 1319, dur: 0.22, vol: 0.12, delay: 0.24 }  // E6
      ];
      for (var ti = 0; ti < tones.length; ti++){
        var t = tones[ti];
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        var startAt = now + t.delay;
        osc.frequency.setValueAtTime(t.f, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(t.vol, startAt + t.dur * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + t.dur);
        osc.start(startAt);
        osc.stop(startAt + t.dur + 0.03);
      }
    } catch (e) { /* Web Audio unavailable — silently skip the sound */ }
  }

  function clearInquiryErrorMarks(){
    var marked = document.querySelectorAll("#projectForm .error-field");
    for (var mi = 0; mi < marked.length; mi++){ marked[mi].classList.remove("error-field"); }
    var shaken = document.querySelectorAll("#projectForm .error-scroll");
    for (var si = 0; si < shaken.length; si++){ shaken[si].classList.remove("error-scroll"); }
  }

  // Minimum length of the project description (same rule as on the Arduino / ESP32 site).
  var INQUIRY_MESSAGE_MIN = 20;
  function updateInquiryMessageCounter(){
    var box = document.getElementById("inquiryMessageCounter");
    if (!box || !inquiryMessageInput) return;
    var len = inquiryMessageInput.value.trim().length;
    var tpl = inquiryErrorText("inquiry_msg_counter") || "Characters entered: {len} (minimum {min})";
    box.textContent = tpl.split("{len}").join(len).split("{min}").join(INQUIRY_MESSAGE_MIN);
    box.classList.toggle("desc-counter-warning", len < INQUIRY_MESSAGE_MIN);
  }

  // Is the whole form filled in correctly? (same rules as validateInquiryForm, but silent)
  function isInquiryFormValid(){
    var name = inquiryNameInput.value.trim();
    var email = inquiryEmailInput.value.trim();
    var message = inquiryMessageInput.value.trim();
    if (!name || !isInquiryNameValid() || message.length < INQUIRY_MESSAGE_MIN) return false;
    if (!email || !isInquiryEmailValid()) return false;
    if (inquiryConsentCheck && !inquiryConsentCheck.checked) return false;
    return isInquiryPhoneValid();
  }

  // The Send button looks (and behaves) inactive until every field is filled in correctly.
  function syncInquirySubmitReady(){
    if (!inquirySubmitBtn) return;
    var ready = !inquiryAlreadySent && isInquiryFormValid();
    inquirySubmitBtn.classList.toggle("is-ready", ready);
    inquirySubmitBtn.setAttribute("aria-disabled", ready ? "false" : "true");
  }

  function validateInquiryForm(scrollToError){
    var name = inquiryNameInput.value.trim();
    var email = inquiryEmailInput.value.trim();
    var message = inquiryMessageInput.value.trim();
    var phoneDigitsRaw = inquiryPhoneNumberInput ? inquiryPhoneNumberInput.value.trim() : "";

    var errors = [];

    if (!isInquiryNameValid()){
      errors.push({ key: "inquiry_err_name", el: inquiryNameField });
    }

    if (!email){
      errors.push({ key: "inquiry_err_email_required", el: inquiryEmailField });
    } else if (!isInquiryEmailValid()){
      errors.push({ key: "inquiry_err_email_latin", el: inquiryEmailField, playSound: true });
    }

    // Phone is optional — only validated once the visitor actually
    // starts typing a number.
    if (phoneDigitsRaw && !isInquiryPhoneValid()){
      errors.push({ key: "inquiry_err_phone_invalid", el: inquiryPhoneField, playSound: true });
    }

    if (message.length < INQUIRY_MESSAGE_MIN){
      errors.push({ key: "inquiry_err_message", el: inquiryMessageField });
    }

    if (inquiryConsentCheck && !inquiryConsentCheck.checked){
      errors.push({ key: "inquiry_err_consent", el: inquiryConsentField });
    }

    for (var mi2 = 0; mi2 < errors.length; mi2++){ errors[mi2].msg = inquiryErrorText(errors[mi2].key); }

    clearInquiryErrorMarks();
    inquirySendFailed = false;

    if (errors.length > 0){
      currentInquiryErrorKey = errors[0].key;
      if (inquiryFormError){ inquiryFormError.textContent = errors[0].msg; }

      for (var ei = 0; ei < errors.length; ei++){
        if (errors[ei].el){ errors[ei].el.classList.add("error-field"); }
      }

      if (errors[0].playSound){
        if (errors[0].msg !== lastShownInquiryError){
          playInquiryErrorSound();
          lastShownInquiryError = errors[0].msg;
        }
      } else {
        lastShownInquiryError = "";
      }

      if (scrollToError && errors[0].el){
        errors[0].el.scrollIntoView({ behavior: "smooth", block: "center" });
        errors[0].el.classList.add("error-scroll");
      }

      syncInquirySubmitReady();
      return false;
    }

    currentInquiryErrorKey = "";
    if (inquiryFormError){ inquiryFormError.textContent = ""; }
    lastShownInquiryError = "";
    syncInquirySubmitReady();
    return true;
  }

  // Texts that JS writes at runtime (error line, button state) aren't
  // covered by data-i18n — re-render them whenever the language changes.
  // Called from applyLanguage(), which also runs once before these vars
  // are assigned, hence the guards.
  function refreshInquiryTextsForLanguage(){
    updateInquiryMessageCounter();
    if (inquiryFormError && inquirySendFailed){
      showInquirySendError();
    } else if (inquiryFormError && currentInquiryErrorKey){
      inquiryFormError.textContent = inquiryErrorText(currentInquiryErrorKey);
      // Same message, just translated — don't buzz again for it.
      lastShownInquiryError = inquiryFormError.textContent;
    }
    if (inquiryStatus && !inquiryStatus.hidden){ inquiryStatus.textContent = inquiryErrorText("inquiry_sent"); }
    if (inquirySubmitBtn){
      if (inquirySubmitBtn.classList.contains("sending")){
        inquirySubmitBtn.textContent = inquiryErrorText("inquiry_sending");
      } else if (inquiryAlreadySent){
        inquirySubmitBtn.textContent = inquiryErrorText("inquiry_sent_btn");
      }
    }
  }

  // The hint under the email field: shown right away for non-Latin characters (e.g. a Cyrillic keyboard
  // layout), and for a wrong format once the visitor leaves the field. What they typed is never changed.
  var inquiryEmailInlineError = document.getElementById("inquiryEmailInlineError");

  function updateInquiryEmailInlineError(afterBlur){
    if (!inquiryEmailInlineError) return;
    var value = inquiryEmailInput.value.trim();
    var show = hasNonLatinEmailChars(value) || (!!afterBlur && !!value && !isInquiryEmailValid());
    inquiryEmailInlineError.classList.toggle("visible", show);
    inquiryEmailInput.setAttribute("aria-invalid", show ? "true" : "false");
  }

  function isInquiryPhoneValid(){
    if (!inquiryPhoneNumberInput) return true;
    var digits = inquiryPhoneNumberInput.value.replace(/\D/g, "").length;
    if (!digits) return true; // optional field — empty counts as "fine"
    var country = inquiryCountrySelect ? inquiryCountrySelect.getSelectedCountry() : null;
    return inquiryPhoneDigitsOk(digits, country);
  }

  // Placeholder like "_ _ _  _ _ _  _ _ _" — groups of 3, shorter last
  // group if it doesn't divide evenly. Same helper as the Arduino/ESP32
  // order form's buildPhonePlaceholder()/updatePhonePlaceholder().
  function buildInquiryPhonePlaceholder(digitCount){
    var groups = [];
    var remaining = digitCount;
    while (remaining > 0){
      var take = Math.min(3, remaining);
      groups.push(new Array(take + 1).join("_ ").trim());
      remaining -= take;
    }
    // Two NON-BREAKING spaces between groups — plain spaces get
    // collapsed to one by the browser when rendering a placeholder,
    // which would blur the "_ _ _  _ _ _  _ _ _" grouping into one
    // long run of underscores.
    return groups.join("  ");
  }

  function updateInquiryPhonePlaceholder(country){
    if (!inquiryPhoneNumberInput) return;
    country = country || (inquiryCountrySelect ? inquiryCountrySelect.getSelectedCountry() : null);
    var expected = country ? country.digits : COUNTRY_CODES[0].digits;
    inquiryPhoneNumberInput.placeholder = buildInquiryPhonePlaceholder(expected);
  }

  // For the green checkmark only: an EMPTY optional phone is fine for
  // validation, but must not show a checkmark.
  function isInquiryPhoneFilledAndValid(){
    if (!inquiryPhoneNumberInput) return false;
    var digits = inquiryPhoneNumberInput.value.replace(/\D/g, "").length;
    return digits > 0 && isInquiryPhoneValid();
  }

  var inquiryMessengerField = document.getElementById("inquiryMessengerField");

  // Same behavior as the Arduino/ESP32 order form: the "This number
  // also has: WhatsApp/Viber/Telegram" box stays hidden until the
  // phone number is fully and correctly typed in, then appears
  // highlighted. If the number becomes incomplete/invalid again,
  // any previously checked messenger is cleared so it can't stay
  // "invisibly" checked.
  function updateInquiryMessengerVisibility(){
    if (!inquiryMessengerField || !inquiryPhoneNumberInput) return;
    var phoneIsValid = isInquiryPhoneFilledAndValid();

    inquiryMessengerField.classList.toggle("visible", phoneIsValid);

    if (!phoneIsValid){
      if (inquiryWhatsappCheck) inquiryWhatsappCheck.checked = false;
      if (inquiryViberCheck) inquiryViberCheck.checked = false;
      if (inquiryTelegramCheck) inquiryTelegramCheck.checked = false;
      if (inquiryMsgNoneCheck) inquiryMsgNoneCheck.checked = false;
    }
  }

  if (inquiryNameInput && inquiryEmailInput && inquiryMessageInput && inquirySubmitBtn){
    inquiryNameInput.addEventListener("input", function(){
      validateInquiryForm(false);
      hideInquiryCheck(inquiryNameInput);
      resetInquirySubmitLock();
    });
    inquiryNameInput.addEventListener("blur", function(){
      checkInquiryField(inquiryNameInput, isInquiryNameValid());
    });

    inquiryEmailInput.addEventListener("input", function(){
      updateInquiryEmailInlineError(false);
      validateInquiryForm(false);
      hideInquiryCheck(inquiryEmailInput);
      resetInquirySubmitLock();
    });
    inquiryEmailInput.addEventListener("blur", function(){
      updateInquiryEmailInlineError(true);
      checkInquiryField(inquiryEmailInput, isInquiryEmailValid());
    });

    if (inquiryPhoneNumberInput){
      inquiryPhoneNumberInput.addEventListener("input", function(){
        var cursorPos = inquiryPhoneNumberInput.selectionStart;
        var cleaned = inquiryPhoneNumberInput.value.replace(/[^0-9\-\s()]/g, "");

        var digitsBeforeCursor = inquiryPhoneNumberInput.value
          .slice(0, cursorPos)
          .replace(/\D/g, "").length;

        // Auto-format in groups of 3 with a space: "789 946 055"
        var digitsOnly = cleaned.replace(/\D/g, "").slice(0, 13);
        var formatted = digitsOnly.replace(/(\d{3})(?=\d)/g, "$1 ");

        inquiryPhoneNumberInput.value = formatted;

        // Put the cursor back after the same number of digits, so
        // the inserted spaces don't shove it to the end.
        var pos = 0, seen = 0;
        while (pos < formatted.length && seen < digitsBeforeCursor){
          if (/\d/.test(formatted[pos])) seen++;
          pos++;
        }
        inquiryPhoneNumberInput.setSelectionRange(pos, pos);

        validateInquiryForm(false);
        hideInquiryCheck(inquiryPhoneNumberInput);
        updateInquiryMessengerVisibility();
        resetInquirySubmitLock();
      });
      inquiryPhoneNumberInput.addEventListener("blur", function(){
        checkInquiryField(inquiryPhoneNumberInput, isInquiryPhoneFilledAndValid());
        updateInquiryMessengerVisibility();
      });
    }

    if (inquiryConsentCheck){
      inquiryConsentCheck.addEventListener("change", function(){
        validateInquiryForm(false);
        resetInquirySubmitLock();
      });
    }

    inquiryMessageInput.addEventListener("input", function(){
      updateInquiryMessageCounter();
      validateInquiryForm(false);
      resetInquirySubmitLock();
    });

    // ---- вложения: фото, короткое видео или архив — уходят на почту владельцу вместе с заявкой ----
    var INQUIRY_FILES_MAX = 6, INQUIRY_FILES_BYTES = 15 * 1024 * 1024;
    var inquiryFilesInput = document.getElementById("inquiryFiles");
    var inquiryFilesBtn = document.getElementById("inquiryFilesBtn");
    var inquiryFilesList = document.getElementById("inquiryFilesList");
    var inquiryFiles = [];

    function inquiryFileAllowed(f){
      return /\.(jpe?g|png|gif|webp|heic|heif|bmp|mp4|mov|m4v|webm|avi|mkv|3gp|zip|rar|7z)$/i.test(f.name);
    }
    function inquiryFileSize(n){ return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB"; }

    function renderInquiryFiles(){
      if (!inquiryFilesList) return;
      inquiryFilesList.innerHTML = "";
      inquiryFiles.forEach(function(f, i){
        var li = document.createElement("li");
        var nm = document.createElement("span"); nm.className = "f-name"; nm.textContent = f.name;
        var sz = document.createElement("span"); sz.className = "f-size"; sz.textContent = inquiryFileSize(f.size);
        var rm = document.createElement("button"); rm.type = "button"; rm.textContent = "✕";
        rm.title = rm.ariaLabel = inquiryErrorText("inquiry_file_remove");
        rm.addEventListener("click", function(){
          inquiryFiles.splice(i, 1);
          renderInquiryFiles();
          if (inquiryFormError) inquiryFormError.textContent = "";
          resetInquirySubmitLock();
        });
        li.appendChild(nm); li.appendChild(sz); li.appendChild(rm);
        inquiryFilesList.appendChild(li);
      });
    }

    if (inquiryFilesInput && inquiryFilesBtn){
      inquiryFilesBtn.addEventListener("click", function(){ inquiryFilesInput.click(); });
      inquiryFilesInput.addEventListener("change", function(){
        var picked = Array.prototype.slice.call(inquiryFilesInput.files || []);
        inquiryFilesInput.value = "";
        var total = inquiryFiles.reduce(function(sum, f){ return sum + f.size; }, 0);
        var rejected = false;
        picked.forEach(function(f){
          if (!inquiryFileAllowed(f) || inquiryFiles.length >= INQUIRY_FILES_MAX || total + f.size > INQUIRY_FILES_BYTES){ rejected = true; return; }
          inquiryFiles.push(f); total += f.size;
        });
        renderInquiryFiles();
        if (inquiryFormError){
          inquiryFormError.textContent = rejected ? inquiryErrorText("inquiry_err_files") : "";
          currentInquiryErrorKey = rejected ? "inquiry_err_files" : "";
        }
        resetInquirySubmitLock();
      });
    }

    function readInquiryFile(f){
      return new Promise(function(resolve, reject){
        var r = new FileReader();
        r.onload = function(){ var d = String(r.result || ""); resolve({ name: f.name, type: f.type || "", b64: d.slice(d.indexOf(",") + 1) }); };
        r.onerror = function(){ reject(r.error); };
        r.readAsDataURL(f);
      });
    }

    inquirySubmitBtn.addEventListener("click", function(){
      // One inquiry per page load — stops accidental double-sends
      // from extra clicks while a request is in flight or after it
      // already went through.
      if (inquiryAlreadySent || inquirySubmitBtn.disabled) return;

      if (!validateInquiryForm(true)) return;

      var name = inquiryNameInput.value.trim();
      var email = inquiryEmailInput.value.trim();
      var message = inquiryMessageInput.value.trim();
      var lang = document.documentElement.getAttribute("lang") || "en";

      // Phone is optional — only include a dial code if a number was
      // actually typed.
      var phoneDigits = inquiryPhoneNumberInput ? inquiryPhoneNumberInput.value.trim() : "";
      var phone = "";
      if (phoneDigits){
        var country = inquiryCountrySelect.getSelectedCountry();
        phone = (country ? country.code : "") + " " + phoneDigits;
      }
      var whatsapp = !!(inquiryWhatsappCheck && inquiryWhatsappCheck.checked);
      var viber = !!(inquiryViberCheck && inquiryViberCheck.checked);
      var telegram = !!(inquiryTelegramCheck && inquiryTelegramCheck.checked);

      // Only called once the server has answered {status:"ok"} — the inquiry is really in the sheet.
      function markAsSent(){
        inquiryAlreadySent = true;
        inquirySubmitBtn.disabled = true;
        inquirySubmitBtn.classList.remove("sending", "loading", "error");
        inquirySubmitBtn.textContent = inquiryErrorText("inquiry_sent_btn") || "Sent ✓";
        showInquirySuccess(true);
        playInquirySendSuccessSound();
        /* (статистика визитов ведётся только на сайте WEBWORKS) */
      }

      // Not saved (no connection, server error, no answer): no success message — the button comes back,
      // and the error line offers to send the same text by e-mail instead (only if the visitor clicks it).
      inquiryMailtoHref =
        "mailto:s.i.pauchak@gmail.com" +
        "?subject=" + encodeURIComponent("New project inquiry from " + name) +
        "&body=" + encodeURIComponent(
          "Name: " + name + "\n" +
          "Email: " + email + "\n" +
          (phone ? "Phone: " + phone + "\n" : "") +
          (whatsapp ? "WhatsApp: yes\n" : "") +
          (viber ? "Viber: yes\n" : "") +
          (telegram ? "Telegram: yes\n" : "") +
          "\n" + message);

      function markAsFailed(){
        inquirySubmitBtn.classList.remove("sending", "loading");
        inquirySubmitBtn.disabled = false;
        inquirySubmitBtn.textContent = inquiryErrorText("inquiry_submit");
        inquirySendFailed = true;
        showInquirySendError();
        playInquiryErrorSound();
      }

      playCtaClickSound();
      showInquirySuccess(false);

      if (WEBWORKS_SCRIPT_URL.indexOf("REPLACE_WITH") !== -1){
        // Backend not configured: say so honestly and offer the e-mail link.
        markAsFailed();
        return;
      }

      var formData = new URLSearchParams();
      formData.append("data", JSON.stringify({
        name: name, email: email, phone: phone,
        whatsapp: whatsapp, viber: viber, telegram: telegram,
        message: message + INQUIRY_SITE_MARK, language: lang
      }));

      // Visible "sending" state — same idea as the Arduino/ESP32 order
      // form: button greys out, gets a spinning loader and its label
      // changes to "Sending...", so it's obvious the click registered
      // and a request is actually in flight.
      inquirySubmitBtn.disabled = true;
      inquirySubmitBtn.classList.add("sending", "loading");
      inquirySubmitBtn.textContent = inquiryErrorText("inquiry_sending") || "Sending...";

      // No answer within 25 s counts as a failure (a slow first start of Apps Script takes a few seconds);
      // with attached files the upload itself takes longer, so the limit is 3 minutes.
      var aborter = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function(){ if (aborter) aborter.abort(); }, inquiryFiles.length ? 180000 : 25000);

      Promise.all(inquiryFiles.map(readInquiryFile))
        .then(function(filesPayload){
          if (filesPayload.length) formData.append("files", JSON.stringify(filesPayload));
          return fetch(WEBWORKS_SCRIPT_URL, { method: "POST", body: formData, signal: aborter ? aborter.signal : undefined });
        })
        .then(function(res){
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function(answer){
          clearTimeout(timer);
          if (answer && answer.status === "ok"){
            markAsSent();
            inquiryFiles = []; renderInquiryFiles();
          }
          else { markAsFailed(); }
        })
        .catch(function(){
          clearTimeout(timer);
          markAsFailed();
        });
    });
  }


  // Phone length depends on the chosen country, and the button must start in its "not ready" look.
  (function(){
    var dd = document.getElementById("inquiryCountrySelectDropdown");
    if (dd){ dd.addEventListener("click", function(){ setTimeout(syncInquirySubmitReady, 0); }); }
    syncInquirySubmitReady();
    updateInquiryMessageCounter();
  })();
  // ── конец кода из WEBWORKS ───────────────────────────────────

  var projectFormEl = document.getElementById("projectForm");

  function openInquiry(prefill){
    if (!projectFormEl) return;
    projectFormEl.classList.add("is-open");
    syncFormCta();
    if (prefill && inquiryMessageInput && !inquiryMessageInput.value.trim()){
      inquiryMessageInput.value = prefill;
      updateInquiryMessageCounter();
      syncInquirySubmitReady();
    }
    projectFormEl.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(function(){ if (inquiryNameInput) inquiryNameInput.focus({ preventScroll: true }); }, 450);
  }

  // кнопка «Заполнить форму заявки» открывает форму, повторное нажатие — сворачивает
  var formCtas = document.querySelectorAll(".form-cta");
  function syncFormCta(){
    var open = !!(projectFormEl && projectFormEl.classList.contains("is-open"));
    for (var i = 0; i < formCtas.length; i++){
      formCtas[i].classList.toggle("is-open", open);
      formCtas[i].setAttribute("aria-expanded", open ? "true" : "false");
    }
  }
  function closeInquiry(fromEl){
    if (!projectFormEl) return;
    projectFormEl.classList.remove("is-open");
    syncFormCta();
    if (fromEl) fromEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  document.addEventListener("click", function(e){
    var a = e.target.closest ? e.target.closest("[data-open-order]") : null;
    if (!a) return;
    e.preventDefault();
    if (a.classList.contains("form-cta") && projectFormEl && projectFormEl.classList.contains("is-open")) { closeInquiry(a); return; }
    openInquiry();
  });

  // смена языка на сайте: тексты, которые форма пишет сама, и названия стран
  function refreshForLanguage(){ refreshInquiryTextsForLanguage(); refreshCountryNames(); updateInquiryPhonePlaceholder(); }
  document.addEventListener("langchange", refreshForLanguage);
  setTimeout(refreshForLanguage, 0);   // после того как сайт применит язык при загрузке

  // прямая ссылка на форму: сайт/#request — форма открыта сразу (удобно отправлять клиентам)
  if (location.hash === "#request") setTimeout(function(){ openInquiry(); }, 900);

  window.WWInquiry = {
    open: openInquiry,
    calcIntro: function(){ return inquiryErrorText("inquiry_calc_intro"); }
  };
})();
