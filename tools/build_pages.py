#!/usr/bin/env python3
"""
Сборка языковых страниц WebWorks — одной командой, без браузера и сторонних библиотек:

    python tools/build_pages.py            собрать страницы и sitemap.xml
    python tools/build_pages.py --check    только проверить, что всё собрано и актуально (ничего не пишет)

Откуда что берётся:
  _src/index.html            шаблон страницы (правьте разметку здесь, а не в index.html / pl/index.html …)
  js/i18n.js, js/i18n-extra*.js, js/inquiry.js   переводы — те же, что использует сайт в браузере
  data/prices.json, data/reviews-public.json      цены «от» и опубликованные отзывы
  курс ЕЦБ (api.frankfurter.dev)                  цены в злотых на /pl/ — по тому же курсу, что видит посетитель

Что получается:
  index.html                 English — главная «/»
  pl/ ru/ de/ fr/ it/ es/index.html   остальные языки
  sitemap.xml                все языковые адреса с hreflang

В каждой странице тексты уже стоят в HTML на своём языке (их видят поисковики без JavaScript),
у каждой свои title, description, canonical, Open Graph, hreflang и разметка Schema.org.
Скрипт останавливается с ошибкой, если в каком-то языке не хватает перевода для текста страницы.
"""
import datetime
import html
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://webworks-studio.com"
MAIN = "en"                                            # язык главной «/»
LANGS = ["en", "pl", "ru", "de", "fr", "it", "es"]     # порядок в hreflang и sitemap
OG_LOCALE = {"en": "en_GB", "pl": "pl_PL", "ru": "ru_RU", "de": "de_DE", "fr": "fr_FR", "it": "it_IT", "es": "es_ES"}
TEMPLATE = os.path.join(ROOT, "_src", "index.html")
# порядок — как <script> в странице: позже подключённый файл дополняет и перекрывает ранние
I18N_FILES = ["js/i18n.js", "js/i18n-extra.js", "js/i18n-extra2.js", "js/i18n-extra3.js", "js/i18n-extra4.js", "js/inquiry.js"]
EXTRA_SITEMAP = ["privacy.html"]                       # страницы без языковых версий
MAIN_JS = "js/main.js"                                 # оттуда: сроки (PLAN), округление валют (CUR), работы (P), цвета аватаров
PRICES = "data/prices.json"                            # цены «от» — те же, что в калькуляторе и окне цен
REVIEWS = "data/reviews-public.json"                   # опубликованные (одобренные в кабинете) отзывы
# курс ЕЦБ — тот же источник, что у калькулятора в js/main.js (loadFx): цены в злотых в HTML = цены у посетителя
NBP_URL = "https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json"   # курс злотого — Нацбанк Польши (как в js/main.js)
FX_URL = "https://api.frankfurter.dev/v1/latest?from=EUR&to=PLN,USD"     # запасной источник (ЕЦБ)
FX_LANG = "pl"                                         # единственная страница, где цены в HTML не в евро


def url_for(lang):
    return f"{SITE}/" if lang == MAIN else f"{SITE}/{lang}/"


def out_path(lang):
    return os.path.join(ROOT, "index.html") if lang == MAIN else os.path.join(ROOT, lang, "index.html")


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


# ───────────────────────── Чтение переводов из JS ─────────────────────────
# Небольшой разборщик ровно того подмножества JavaScript, которым записаны словари:
# объекты, массивы, строки '…' "…" `…${x}…`, числа, константы, стрелочные функции-шаблоны (TITLE) и «+».

class JSError(Exception):
    pass


class JSReader:
    ESC = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "v": "\v", "0": "\0"}

    def __init__(self, src, name):
        self.s, self.name = src, name

    def fail(self, i, msg):
        line = self.s.count("\n", 0, i) + 1
        raise JSError(f"{self.name}:{line}: {msg}")

    def skip(self, i):
        s = self.s
        while i < len(s):
            if s[i] in " \t\r\n":
                i += 1
            elif s.startswith("//", i):
                j = s.find("\n", i)
                i = len(s) if j < 0 else j + 1
            elif s.startswith("/*", i):
                j = s.find("*/", i + 2)
                if j < 0:
                    self.fail(i, "незакрытый комментарий")
                i = j + 2
            else:
                break
        return i

    def ident(self, i):
        m = re.compile(r"(?:[^\W\d]|\$)[\w$]*").match(self.s, i)
        return (m.group(0), m.end()) if m else (None, i)

    def escape(self, i):
        """self.s[i] — символ после обратной косой черты"""
        s, c = self.s, self.s[i]
        if c in self.ESC and not (c == "0" and i + 1 < len(s) and s[i + 1].isdigit()):
            return self.ESC[c], i + 1
        if c == "x":
            return chr(int(s[i + 1:i + 3], 16)), i + 3
        if c == "u":
            if s[i + 1] == "{":
                j = s.index("}", i)
                return chr(int(s[i + 2:j], 16)), j + 1
            cp = int(s[i + 1:i + 5], 16)
            i += 5
            if 0xD800 <= cp < 0xDC00 and s.startswith("\\u", i):       # суррогатная пара
                lo = int(s[i + 2:i + 6], 16)
                if 0xDC00 <= lo < 0xE000:
                    return chr(0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00)), i + 6
            return chr(cp), i
        if c == "\r" and s.startswith("\r\n", i):                      # продолжение строки
            return "", i + 2
        if c in "\n\r  ":
            return "", i + 1
        return c, i + 1

    def string(self, i):
        s, q, out = self.s, self.s[i], []
        i += 1
        while True:
            if i >= len(s) or s[i] in "\n\r":
                self.fail(i, "незакрытая строка")
            c = s[i]
            if c == q:
                return "".join(out), i + 1
            if c == "\\":
                ch, i = self.escape(i + 1)
                out.append(ch)
            else:
                out.append(c)
                i += 1

    def template(self, i, env):
        s, out = self.s, []
        i += 1
        while True:
            if i >= len(s):
                self.fail(i, "незакрытый шаблон `")
            c = s[i]
            if c == "`":
                return "".join(out), i + 1
            if c == "\\":
                ch, i = self.escape(i + 1)
                out.append(ch)
            elif s.startswith("${", i):
                v, i = self.value(i + 2, env)
                i = self.skip(i)
                if s[i] != "}":
                    self.fail(i, "ожидалась } в шаблоне")
                out.append(self.text(v))
                i += 1
            else:
                out.append(c)
                i += 1

    @staticmethod
    def text(v):
        if v is None:
            return "null"
        if v is True or v is False:
            return "true" if v else "false"
        if isinstance(v, float) and v.is_integer():
            return str(int(v))
        return str(v)

    def primary(self, i, env):
        s = self.s
        i = self.skip(i)
        c = s[i]
        if c == "{":
            obj, i = {}, self.skip(i + 1)
            while s[i] != "}":
                if s[i] in "\"'":
                    key, i = self.string(i)
                else:
                    key, i = self.ident(i)
                    if key is None:
                        self.fail(i, "ожидался ключ объекта")
                i = self.skip(i)
                if s[i] != ":":
                    self.fail(i, "ожидалось «:»")
                obj[key], i = self.value(i + 1, env)
                i = self.skip(i)
                if s[i] == ",":
                    i = self.skip(i + 1)
                elif s[i] != "}":
                    self.fail(i, "ожидалась «,» или «}»")
            return obj, i + 1
        if c == "[":
            arr, i = [], self.skip(i + 1)
            while s[i] != "]":
                v, i = self.value(i, env)
                arr.append(v)
                i = self.skip(i)
                if s[i] == ",":
                    i = self.skip(i + 1)
                elif s[i] != "]":
                    self.fail(i, "ожидалась «,» или «]»")
            return arr, i + 1
        if c in "\"'":
            return self.string(i)
        if c == "`":
            return self.template(i, env)
        if c == "(":                                           # стрелочная функция (a, b) => выражение
            j, params = self.skip(i + 1), []
            while s[j] != ")":
                name, j = self.ident(j)
                if name is None:
                    self.fail(j, "поддерживаются только стрелочные функции вида (a, b) => …")
                params.append(name)
                j = self.skip(j)
                if s[j] == ",":
                    j = self.skip(j + 1)
            j = self.skip(j + 1)
            if not s.startswith("=>", j):
                self.fail(j, "ожидалось «=>»")
            body = self.skip(j + 2)
            _, end = self.value(body, dict(env, **{p: "" for p in params}))   # найти конец тела
            return ("fn", params, body), end
        m = re.compile(r"-?(?:\d+(?:\.\d+)?|\.\d+)").match(s, i)
        if m:
            return float(m.group(0)), m.end()
        name, j = self.ident(i)
        if name is None:
            self.fail(i, f"неожиданный символ {c!r}")
        if name in ("true", "false", "null"):
            return {"true": True, "false": False, "null": None}[name], j
        k = self.skip(j)
        if k < len(s) and s[k] == "(":                         # вызов функции-шаблона: TITLE('…', "…")
            fn = env.get(name)
            if not (isinstance(fn, tuple) and fn[0] == "fn"):
                self.fail(i, f"неизвестная функция {name}")
            args, k = [], self.skip(k + 1)
            while s[k] != ")":
                v, k = self.value(k, env)
                args.append(v)
                k = self.skip(k)
                if s[k] == ",":
                    k = self.skip(k + 1)
            _, params, body = fn
            local = dict(env, **{p: (args[n] if n < len(args) else None) for n, p in enumerate(params)})
            v, _ = self.value(body, local)
            return v, k + 1
        if name not in env:
            self.fail(i, f"неизвестное имя {name}")
        return env[name], j

    def value(self, i, env):
        v, i = self.primary(i, env)
        while True:
            j = self.skip(i)
            if j < len(self.s) and self.s[j] == "+" and not self.s.startswith("++", j):
                w, i = self.primary(j + 1, env)
                v = self.text(v) + self.text(w)
            else:
                return v, i


def load_translations():
    D = {}

    def merge(extra):
        for lang, items in extra.items():
            D.setdefault(lang, {}).update(items)

    for rel in I18N_FILES:
        src = read(os.path.join(ROOT, rel))
        r = JSReader(src, rel)
        if rel == "js/i18n.js":
            start = src.index("window.I18N")
            d_at = src.index("const D = ", start)
            env = {}
            for m in re.finditer(r"\n\s*const ([A-Za-z_$][\w$]*) = ", src[start:d_at]):
                env[m.group(1)], _ = r.value(start + m.end(), env)
            base, _ = r.value(d_at + len("const D = "), env)
            merge(base)
        elif rel == "js/inquiry.js":
            m = re.search(r"\bvar TRANSLATIONS = ", src)
            if not m:
                raise JSError(f"{rel}: не найден var TRANSLATIONS")
            v, _ = r.value(m.end(), {})
            merge(v)
        else:
            found = 0
            for m in re.finditer(r"\bI18N\.add\(", src):
                v, _ = r.value(m.end(), {})
                merge(v)
                found += 1
            if not found:
                raise JSError(f"{rel}: не найдено ни одного I18N.add(…)")
    return D


# ───────────────────────── Данные сайта: цены, сроки, работы, отзывы ─────────────────────────

def js_const(src, rel, name, env=None, after=None):
    """Значение «const NAME = …» из JS-файла (первое после строки after, если она задана)."""
    start = src.index(after) if after else 0
    m = re.compile(r"\bconst " + re.escape(name) + r" = ").search(src, start)
    if not m:
        raise JSError(f"{rel}: не найдено const {name}")
    v, _ = JSReader(src, rel).value(m.end(), env or {})
    return v


def load_site_data():
    src = read(os.path.join(ROOT, MAIN_JS))
    demo = js_const(src, MAIN_JS, "DEMO", after="initGallery")
    data = {
        "plan": js_const(src, MAIN_JS, "PLAN", after="initCalc"),
        "cur": js_const(src, MAIN_JS, "CUR", after="initCalc"),
        "works": js_const(src, MAIN_JS, "P", {"DEMO": demo}, after="initGallery"),
        "avatar": js_const(src, MAIN_JS, "avatarColors"),
        "translit": js_const(src, MAIN_JS, "TRANSLIT"),
        "page": int(js_const(src, MAIN_JS, "PAGE")),
    }
    with open(os.path.join(ROOT, PRICES), encoding="utf-8") as f:
        data["prices"] = json.load(f)
    try:
        with open(os.path.join(ROOT, REVIEWS), encoding="utf-8") as f:
            data["reviews"] = json.load(f)
    except FileNotFoundError:
        data["reviews"] = []
    data["reviews"].sort(key=lambda r: r.get("date", ""), reverse=True)
    return data


def plural_cat(lang, n):
    """Категория множественного числа (CLDR) для целых чисел — как Intl.PluralRules в браузере."""
    if lang == "fr":
        return "one" if n in (0, 1) else "other"
    if lang in ("pl", "ru"):
        a, b = n % 10, n % 100
        if lang == "ru" and a == 1 and b != 11:
            return "one"
        if lang == "pl" and n == 1:
            return "one"
        return "few" if 2 <= a <= 4 and not 12 <= b <= 14 else "many"
    return "one" if n == 1 else "other"


def plural(forms, lang, n):
    """Как I18N.plural: форма по категории, иначе other/many; {n} — число."""
    forms = forms or {}
    return str(forms.get(plural_cat(lang, n)) or forms.get("other") or forms.get("many") or "").replace("{n}", str(n))


CUR_SIGN = {"EUR": "€", "PLN": "zł", "USD": "$"}


def money(lang, cur, v):
    """Как Intl.NumberFormat(lang, {currency, narrowSymbol, без копеек, без разделителя тысяч})."""
    sign = CUR_SIGN[cur]
    if lang == "en":
        return f"{sign}\u00a0{v}" if cur == "PLN" else f"{sign}{v}"
    return f"{v}\u00a0{sign}"


def page_currency(lang):
    return "PLN" if lang == "pl" else "EUR"                # как langCur() в js/main.js


def convert(site, cur, eur):
    """Как conv() в js/main.js: курс — ЕЦБ (см. resolve_fx), запасной — из data/prices.json; округление — из CUR."""
    rate = 1 if cur == "EUR" else float(site.get("fx", {}).get(cur) or site["prices"].get("rates", {}).get(cur) or site["cur"][cur]["rate"])
    rnd = site["cur"][cur]["round"]
    return int(_round_half_up(eur * rate / rnd) * rnd)


def fetch_fx():
    """Курс злотого: Нацбанк Польши (таблица A), нет связи с НБП — ЕЦБ. ({'PLN': ..}, 'ГГГГ-ММ-ДД') или (None, '')."""
    import urllib.request

    def get(url):
        req = urllib.request.Request(url, headers={"User-Agent": "site-build/1.0"})
        with urllib.request.urlopen(req, timeout=10) as r:
            return json.load(r)
    try:
        x = get(NBP_URL)["rates"][0]
        pln = float(x["mid"])
        if not (0.5 < pln < 50):                          # та же проверка, что в server.py
            raise ValueError("strange rates")
        return {"PLN": pln}, str(x.get("effectiveDate") or "")
    except Exception:
        pass
    try:
        d = get(FX_URL)
        pln, usd = float(d["rates"]["PLN"]), float(d["rates"]["USD"])
        if not (0.5 < pln < 50 and 0.1 < usd < 10):
            raise ValueError("strange rates")
        return {"PLN": pln}, str(d.get("date") or "")
    except Exception:
        return None, ""


def _fx_amounts(site, rate):
    """Все суммы в злотых, которые попадают в HTML, при курсе rate."""
    p = site["prices"]
    eur = list(p["types"].values()) + [p["extraPage"], p["extraLang"]] + [v for v in p["features"].values() if v is not None]
    rnd = site["cur"]["PLN"]["round"]
    return [int(_round_half_up(float(e) * rate / rnd) * rnd) for e in eur]


def resolve_fx(site, warnings):
    """Курс для цен в злотых. Если суммы при новом курсе ЕЦБ те же, что в прошлой сборке, остаётся прошлый курс —
    страница не меняется каждый день без причины. Без связи — курс прошлой сборки, иначе — из data/prices.json."""
    old = None
    try:
        m = re.search(r'data-fx-pln="([0-9.]+)" data-fx-date="([0-9-]*)"', read(out_path(FX_LANG)))
        if m:
            old = (float(m.group(1)), m.group(2))
    except OSError:
        pass
    live, date = fetch_fx()
    if live and old and _fx_amounts(site, old[0]) == _fx_amounts(site, live["PLN"]):
        live, date = {"PLN": old[0]}, old[1]
    if not live:
        if old:
            live, date = {"PLN": old[0]}, old[1]
            warnings.append(f"нет связи с НБП и ЕЦБ ({FX_URL}) — злотые по курсу прошлой сборки {old[0]} от {old[1]}")
        else:
            live, date = {"PLN": float(site["prices"]["rates"]["PLN"])}, ""
            warnings.append(f"нет связи с НБП и ЕЦБ ({FX_URL}) — злотые по запасному курсу из {PRICES}")
    site["fx"], site["fx_date"] = {"PLN": live["PLN"]}, date


def _round_half_up(x):                                     # Math.round из JavaScript
    import math
    return math.floor(x + 0.5)


MONTHS = {
    "en": "January February March April May June July August September October November December".split(),
    "pl": "styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień".split(),
    "ru": "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split(),
    "de": "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(),
    "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(),
    "it": "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(),
    "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(),
}
DATE_FMT = {"ru": "{m} {y} г.", "es": "{m} de {y}"}


def month_year(lang, iso):
    m = re.match(r"(\d{4})-(\d{2})", iso or "")
    if not m:
        return ""
    return DATE_FMT.get(lang, "{m} {y}").format(m=MONTHS[lang][int(m.group(2)) - 1], y=m.group(1))


def esc(v):                                                # как esc() в js/main.js
    return str(v if v is not None else "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;").replace("'", "&#39;")


def stars_html(n):
    return "".join(f'<span class="{"" if i < n else "off"}">★</span>' for i in range(5))


def site_values(site, D, lang, t, tp):
    """Подстановки {{…}} с ценами, сроками, работами и отзывами для страницы языка lang."""
    v = {}
    cur = page_currency(lang)
    # метка курса, по которому посчитаны злотые (по ней же следующая сборка понимает, менялись ли суммы)
    v["fx_attr"] = f' data-fx-pln="{site["fx"]["PLN"]}" data-fx-date="{site.get("fx_date", "")}"' if cur == "PLN" and site.get("fx") else ""
    prices, plan = site["prices"], site["plan"]
    # окно цен: тот же список, что строит renderPrice() в js/main.js
    rows = [f'<li><span>{T["icon"]} {esc(t("calc.t." + k))}</span><b>{esc(t("pr.from"))} {money(lang, cur, convert(site, cur, prices["types"][k]))}</b></li>'
            for k, T in plan["types"].items() if k in prices["types"]]
    extra = [f'<li><span>{esc(t("pr.extraPage"))}</span><b>+{money(lang, cur, convert(site, cur, prices["extraPage"]))}</b></li>',
             f'<li><span>{esc(t("pr.extraLang"))}</span><b>+{money(lang, cur, convert(site, cur, prices["extraLang"]))}</b></li>']
    for k, val in prices["features"].items():
        extra.append(f'<li><span>{esc(t("calc.f." + k))}</span><b>{esc(t("pr.support")) if val is None else "+" + money(lang, cur, convert(site, cur, val))}</b></li>')
    extra.append(f'<li><span>{esc(t("pr.urgent"))}</span><b>+{int(round(float(prices.get("urgent") or 0)))}%</b></li>')
    v["price_list"] = f'<ul>{"".join(rows)}</ul><ul>{"".join(extra)}</ul>'
    # работы: карточки галереи (как initGallery в js/main.js; 3D-раскладку потом делает скрипт)
    cards = []
    # порядок как в js/main.js: живой проект (0), «ваш сайт» (1), затем остальные примеры
    for i, w in enumerate(site["works"]):
        i = i if i == 0 else i + 1
        wl = lang if not w.get("langs") or lang in w["langs"] else "en"
        url = w["url"] + ("&" if "?" in w["url"] else "?") + f"lang={wl}&from=site" + ("&ret=g3d" if "/demos/" in w["url"] else "")
        art = (f'<span class="g3d__photo{" is-contain" if w.get("fit") == "contain" else ""}" role="img" aria-label="{esc(w["name"])}" '
               f'style="background-image:url({esc(w["img"])}){";background-position:" + w["pos"] if w.get("pos") else ""}"></span>') if w.get("img") else ""
        cards.append(
            f'\n      <article class="g3d__card" data-i="{i}" tabindex="0">'
            f'\n        <div class="g3d__inner" style="--g1:{w["g"][0]};--g2:{w["g"][1]}">'
            f'\n          <div class="g3d__art{" g3d__art--frame" if w.get("frame") else ""}">{art}<span class="g3d__badge{" live" if w.get("live") else ""}" data-badge>{esc(t("gal.live" if w.get("live") else "gal.demo"))}</span><span class="g3d__shine"></span><span class="g3d__flash"></span></div>'
            f'\n          <div class="g3d__info"><small data-cat>{esc(t("gal.c." + w["key"]))}</small><h3>{esc(w["name"])}</h3><a class="g3d__open" href="{esc(url)}" target="_blank" rel="noopener" draggable="false" data-open>{esc(t("gal.open"))}</a></div>'
            f'\n          <span class="g3d__dim"></span>\n        </div>\n      </article>')
    # карточка «Здесь может быть ваш сайт» (как yoursHtml в js/main.js)
    cards.append(
        f'\n      <article class="g3d__card g3d__card--yours" data-i="1" tabindex="0">'
        f'\n        <div class="g3d__inner" style="--g1:#2a1a66;--g2:#b8ff5c">'
        f'\n          <div class="g3d__art gy"><span class="gy-aurora" aria-hidden="true"></span><span class="gy-site" aria-hidden="true"><i></i><b class="gy-nav"></b><b class="gy-h1"></b><b class="gy-h2"></b><b class="gy-cta"></b><b class="gy-pic"></b><b class="gy-c1"></b><b class="gy-c2"></b><b class="gy-c3"></b></span><span class="gy-big" data-y="big">{esc(t("gal.y.name"))}</span><span class="g3d__badge" data-badge>{esc(t("gal.y.badge"))}</span><span class="g3d__shine"></span><span class="g3d__flash"></span></div>'
        f'\n          <div class="g3d__info"><small data-cat>{esc(t("gal.y.cat"))}</small><h3 data-y="title">{esc(t("gal.y.title"))}</h3><a class="g3d__open" href="#contact" draggable="false" data-open-order>{esc(t("gal.y.go"))}</a></div>'
        f'\n          <span class="g3d__dim"></span>\n        </div>\n      </article>')
    cards.insert(1, cards.pop())   # «ваш сайт» — второй, после живого проекта
    v["gallery"] = "".join(cards) + "\n          "
    # отзывы: как loadReviews()/reviewCard() в js/main.js — только опубликованные, ничего не придумываем
    revs = site["reviews"]
    if revs:
        avg = sum(r["rating"] for r in revs) / len(revs)
        avg_txt = f"{avg:.1f}" if lang == "en" else f"{avg:.1f}".replace(".", ",")
        count = plural(tp("rev.count"), lang, len(revs))
        v.update(rev_avg=avg_txt, rev_avg_or_dash=avg_txt, rev_stars=stars_html(int(_round_half_up(avg))), rev_count=esc(count),
                 hero_count=esc(t("rev.avg").replace("{count}", count)), hero_rating_hidden="")
        items = []
        for r in revs[: site["page"]]:
            name = r["name"]
            if lang != "ru" and re.search(r"[а-яёіїєґў]", name, re.I):
                name = "".join((site["translit"].get(ch.lower(), ch) if ch == ch.lower() else
                                site["translit"].get(ch.lower(), ch)[:1].upper() + site["translit"].get(ch.lower(), ch)[1:])
                               if ch.lower() in site["translit"] else ch for ch in name)
            c = site["avatar"][sum(ord(ch) for ch in r["name"]) % len(site["avatar"])]
            tr = r.get("tr", {}).get(lang) if r.get("lang") and r.get("lang") != lang else ""
            text = (f'<p class="review__text" data-tr="{esc(tr)}" data-orig="{esc(r["text"])}">{esc(tr)}</p>\n        '
                    f'<button type="button" class="review__orig" data-show-orig>{esc(t("rev.orig"))}</button>') if tr else f'<p class="review__text">{esc(r["text"])}</p>'
            role = f'<small>{esc(r["role"])}</small>' if r.get("role") else ""
            ver = ""   # отметка «проверенный клиент» на сайте не показывается — она только в таблице «Отзывы сайта»
            rp = r.get("reply") or {}
            rp_text = (rp.get("tr", {}).get(lang) if rp.get("lang") and rp.get("lang") != lang else "") or rp.get("text", "")
            reply = (f'<div class="review__reply"><b>{esc(t("rev.reply"))}</b><p>{esc(rp_text)}</p></div>\n        ' if rp_text else "")
            items.append(f'''
      <article class="review reveal">
        <div class="review__top">
          <div class="stars" aria-label="{esc(t("rev.rateAria").replace("{n}", str(r["rating"])))}">{stars_html(r["rating"])}</div>
          <span class="review__date">{esc(month_year(lang, r.get("date")))}</span>
        </div>
        {text}
        {reply}<div class="review__author">
          <span class="review__avatar" style="background:linear-gradient(135deg, {c[0]}, {c[1]})">{esc((name.strip()[:1] or "?").upper())}</span>
          <div><b>{esc(name)}</b>{role}{ver}</div>
        </div>
      </article>''')
        v["reviews_list"] = "".join(items)
        v["more_hidden"] = "" if len(revs) > site["page"] else " hidden"
    else:
        v.update(rev_avg="", rev_avg_or_dash="—", rev_stars=stars_html(0), rev_count=esc(t("rev.none")), hero_count="",
                 hero_rating_hidden=" hidden", more_hidden=" hidden",
                 reviews_list=f'''
        <div class="reviews__empty reveal">
          <h3>{t("rev.emptyTitle")}</h3>
          <p>{t("rev.emptyText")}</p>
          <button class="btn btn--primary" data-open-review><span>{t("rev.emptyBtn")}</span></button>
        </div>''')
    return v


# ───────────────────────── Разметка шаблона ─────────────────────────

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
I18N_ATTRS = {"data-i18n-ph": "placeholder", "data-i18n-aria": "aria-label", "data-i18n-title": "title"}


class Locator(HTMLParser):
    """Находит элементы с data-i18n*: где начинается тег, где кончается и где закрывающий тег."""

    def __init__(self, src):
        super().__init__(convert_charrefs=True)
        self.src = src
        self.lines = [0]
        for m in re.finditer("\n", src):
            self.lines.append(m.end())
        self.stack, self.found = [], []
        self.feed(src)
        self.close()

    def _abs_pos(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        start = self._abs_pos()
        end = start + len(self.get_starttag_text())
        el = {"tag": tag, "attrs": dict(attrs), "start": start, "open_end": end, "close": None}
        if any(k.startswith("data-i18n") for k in el["attrs"]):
            self.found.append(el)
        if tag not in VOID:
            self.stack.append(el)

    def handle_startendtag(self, tag, attrs):
        start = self._abs_pos()
        el = {"tag": tag, "attrs": dict(attrs), "start": start, "open_end": start + len(self.get_starttag_text()), "close": None}
        if any(k.startswith("data-i18n") for k in el["attrs"]):
            self.found.append(el)

    def handle_endtag(self, tag):
        pos = self._abs_pos()
        for n in range(len(self.stack) - 1, -1, -1):
            if self.stack[n]["tag"] == tag:
                self.stack[n]["close"] = pos
                del self.stack[n:]
                return


def set_attr(tag_text, name, value):
    val = html.escape(value, quote=True)
    pat = re.compile(r'(\s' + re.escape(name) + r')=("[^"]*"|\'[^\']*\')')
    if pat.search(tag_text):
        return pat.sub(lambda m: f'{m.group(1)}="{val}"', tag_text, count=1)
    close = "/>" if tag_text.endswith("/>") else ">"
    return tag_text[: -len(close)].rstrip() + f' {name}="{val}"' + close


def render(template, D, lang, problems, site):
    def tp(key):                                           # перевод с формами множественного числа (объект)
        v = D.get(lang, {}).get(key)
        if not isinstance(v, dict):
            problems.append(f"[{lang}] «{key}» — нет форм множественного числа")
            return {}
        return v

    def t(key):
        v = D.get(lang, {}).get(key)
        if v is None:
            problems.append(f"[{lang}] нет перевода для «{key}»")
            v = D.get(MAIN, {}).get(key, D.get("ru", {}).get(key, key))
        if not isinstance(v, str):
            problems.append(f"[{lang}] «{key}» — не строка")
            v = str(v)
        return v

    loc = Locator(template)
    edits = []                                             # (начало, конец, новый текст)
    for el in loc.found:
        a = el["attrs"]
        tag_text = template[el["start"]:el["open_end"]]
        new_tag = tag_text
        for data_attr, real_attr in I18N_ATTRS.items():
            if data_attr in a:
                new_tag = set_attr(new_tag, real_attr, t(a[data_attr]))
        if new_tag != tag_text:
            edits.append((el["start"], el["open_end"], new_tag))
        if "data-i18n" in a or "data-i18n-html" in a:
            if el["close"] is None:
                problems.append(f"<{el['tag']}> с data-i18n без закрывающего тега (символ {el['start']})")
                continue
            inner = html.escape(t(a["data-i18n"]), quote=False) if "data-i18n" in a else t(a["data-i18n-html"])
            edits.append((el["open_end"], el["close"], inner))
    # вложенный элемент внутри уже заменённого data-i18n-html не трогаем: его содержимое пришло из перевода
    edits.sort(key=lambda e: (e[0], -e[1]))
    out, pos, covered = [], 0, -1
    for s, e, txt in edits:
        if s < covered:
            continue
        out.append(template[pos:s])
        out.append(txt)
        pos = e
        if e > s:
            covered = e
    out.append(template[pos:])
    page = "".join(out)

    title, desc, url = t("meta.title"), t("meta.desc"), url_for(lang)
    hreflang = "\n".join(f'  <link rel="alternate" hreflang="{l}" href="{url_for(l)}">' for l in LANGS)
    hreflang += f'\n  <link rel="alternate" hreflang="x-default" href="{url_for(MAIN)}">'
    og_alt = "\n".join(f'  <meta property="og:locale:alternate" content="{OG_LOCALE[l]}">' for l in LANGS if l != lang)
    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "Organization", "@id": f"{SITE}/#organization", "name": "WebWorks", "url": f"{SITE}/",
             "logo": f"{SITE}/avatar/webworks-avatar-1024.png"},
            {"@type": "WebSite", "@id": f"{SITE}/#website", "name": "WebWorks", "url": f"{SITE}/",
             "inLanguage": LANGS, "publisher": {"@id": f"{SITE}/#organization"}},
            {"@type": "WebPage", "@id": f"{url}#webpage", "url": url, "name": title, "description": desc,
             "inLanguage": lang, "isPartOf": {"@id": f"{SITE}/#website"}, "about": {"@id": f"{SITE}/#organization"}},
        ],
    }
    ld = json.dumps(jsonld, ensure_ascii=False, indent=2).replace("</", "<\\/")
    ld = "  <script type=\"application/ld+json\">\n" + "\n".join("  " + x for x in ld.split("\n")) + "\n  </script>"
    lang_names = {l["code"]: l["name"] for l in D["_LANGS"]}
    lang_list = "\n".join(
        f'        <li><a href="{"/" if l == MAIN else "/" + l + "/"}" hreflang="{l}" lang="{l}" role="option" data-lang="{l}" '
        f'aria-selected="{"true" if l == lang else "false"}" class="{"active" if l == lang else ""}">'
        f'<span class="flag" data-flag="{l}"></span><span>{html.escape(lang_names[l])}</span><small>{l.upper()}</small></a></li>'
        for l in [x["code"] for x in D["_LANGS"]])
    values = {
        "lang": lang, "LANG": lang.upper(), "url": url, "og_locale": OG_LOCALE[lang], "og_locale_alt": og_alt,
        "hreflang": hreflang, "jsonld": ld, "lang_list": lang_list,
        "title": html.escape(title, quote=True), "desc": html.escape(desc, quote=True),
    }
    values.update(site_values(site, D, lang, t, tp))
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: values[m.group(1)] if m.group(1) in values else m.group(0), page)
    for m in re.finditer(r"\{\{\w+\}\}", page):
        problems.append(f"[{lang}] не заполнено {m.group(0)}")
    return page


# ───────────────────────── Проверки готовых страниц ─────────────────────────

CYR = re.compile(r"[А-Яа-яЁё]")
# русский текст, который должен остаться на всех языках: название языка в переключателе и буква-логотип «Яндекс Почты»
CYR_ALLOWED = {"Русский", "Я"}


class TextScan(HTMLParser):
    """Видимый текст и текстовые атрибуты страницы (без <script>/<style>) — для поиска забытых русских слов."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip, self.items, self.heads = 0, [], []
        self.cur_h = None

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "template"):
            self.skip += 1
        if tag in ("h1", "h2"):
            self.cur_h = [tag, ""]
        for k, v in attrs:
            if k in ("alt", "title", "aria-label", "placeholder", "content", "value") and v and CYR.search(v):
                self.items.append((self.getpos()[0], f'{k}="{v[:60]}"'))

    def handle_endtag(self, tag):
        if tag in ("script", "style", "template"):
            self.skip -= 1
        if self.cur_h and tag == self.cur_h[0]:
            self.heads.append((tag, " ".join(self.cur_h[1].split())))
            self.cur_h = None

    def handle_data(self, data):
        if self.cur_h:
            self.cur_h[1] += data
        if not self.skip and CYR.search(data) and data.strip() not in CYR_ALLOWED:
            self.items.append((self.getpos()[0], data.strip()[:60]))


def check_page(lang, page, problems, warnings):
    if f'<html lang="{lang}">' not in page:
        problems.append(f"[{lang}] нет <html lang=\"{lang}\">")
    if page.count('rel="canonical"') != 1 or f'<link rel="canonical" href="{url_for(lang)}">' not in page:
        problems.append(f"[{lang}] canonical не на {url_for(lang)}")
    for l in LANGS:
        if f'<link rel="alternate" hreflang="{l}" href="{url_for(l)}">' not in page:
            problems.append(f"[{lang}] нет hreflang {l}")
    if f'<link rel="alternate" hreflang="x-default" href="{url_for(MAIN)}">' not in page:
        problems.append(f"[{lang}] нет hreflang x-default")
    if page.count("<title>") != 1 or page.count('name="description"') != 1:
        problems.append(f"[{lang}] title/description должны быть по одному")
    sc = TextScan()
    sc.feed(page)
    h1 = [h for h in sc.heads if h[0] == "h1"]
    if len(h1) != 1:
        problems.append(f"[{lang}] H1 на странице: {len(h1)} (нужен один)")
    if lang != "ru":
        for line, txt in sc.items:
            warnings.append(f"[{lang}] строка {line}: русский текст в HTML: {txt}")
    for m in re.finditer(r'(?:src|href)="(?!https?:|/|#|mailto:|tel:|data:|viber:|javascript:)([^"]+)"', page):
        problems.append(f"[{lang}] относительный путь «{m.group(1)}» — на /{lang}/ он не откроется")
    return sc.heads


def check_content(lang, page, D, site, problems):
    """Коммерческое содержимое должно стоять в HTML: работы, отзывы. Раздела «Услуги и цены» на странице нет (решение владельца).
    Раздела FAQ на странице нет (решение владельца): вопросы и ответы — в ассистенте «Спросить»."""
    if page.count('class="g3d__card"') != len(site["works"]):
        problems.append(f"[{lang}] в галерее не все работы")
    none = D[lang].get("rev.none", "")
    if site["reviews"] and (none and none in page):
        problems.append(f"[{lang}] «{none}» на странице, хотя отзывы опубликованы")
    if site["reviews"] and page.count('<article class="review ') != min(len(site["reviews"]), site["page"]):
        problems.append(f"[{lang}] опубликованные отзывы не попали в HTML")


def translation_gaps(D):
    """Ключи, которые есть в русском (исходном) словаре, но отсутствуют в другом языке, — и наоборот."""
    gaps = []
    keys = set()
    for l in LANGS:
        keys |= set(D.get(l, {}))
    for l in LANGS:
        miss = sorted(k for k in keys if k not in D.get(l, {}))
        if miss:
            gaps.append(f"[{l}] нет ключей: {', '.join(miss)}")
    return gaps


# ───────────────────────── sitemap.xml ─────────────────────────

def old_lastmods(path):
    try:
        xml = read(path)
    except OSError:
        return {}
    return dict(re.findall(r"<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>", xml))


def git_date(rel):
    try:
        dirty = subprocess.run(["git", "status", "--porcelain", "--", rel], cwd=ROOT, capture_output=True, text=True, timeout=20)
        if dirty.returncode == 0 and not dirty.stdout.strip():
            r = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=ROOT, capture_output=True, text=True, timeout=20)
            if r.returncode == 0 and r.stdout.strip():
                return r.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        pass
    return None


def sitemap(changed, today):
    path = os.path.join(ROOT, "sitemap.xml")
    old = old_lastmods(path)
    alt = "\n".join(f'    <xhtml:link rel="alternate" hreflang="{l}" href="{url_for(l)}"/>' for l in LANGS)
    alt += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{url_for(MAIN)}"/>'
    rows = []
    for l in LANGS:
        u = url_for(l)
        lm = today if (l in changed or u not in old) else old[u]
        rows.append(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{lm}</lastmod>\n{alt}\n  </url>")
    for rel in EXTRA_SITEMAP:
        u = f"{SITE}/{rel}"
        lm = git_date(rel) or old.get(u) or today
        rows.append(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{lm}</lastmod>\n  </url>")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<!-- Файл собирается автоматически: python tools/build_pages.py -->\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + "\n".join(rows) + "\n</urlset>\n")


# ───────────────────────── Запуск ─────────────────────────

def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")   # русские сообщения в любой консоли
    check_only = "--check" in sys.argv[1:]
    try:
        D = load_translations()
    except JSError as e:
        print(f"ОШИБКА чтения переводов: {e}")
        return 2
    src_i18n = read(os.path.join(ROOT, "js/i18n.js"))
    r = JSReader(src_i18n, "js/i18n.js")
    D["_LANGS"], _ = r.value(src_i18n.index("const LANGS = ") + len("const LANGS = "), {})
    if sorted(x["code"] for x in D["_LANGS"]) != sorted(LANGS):
        print("ОШИБКА: список языков в js/i18n.js не совпадает с LANGS в tools/build_pages.py")
        return 2

    try:
        site = load_site_data()
    except (JSError, OSError, ValueError, KeyError) as e:
        print(f"ОШИБКА чтения данных сайта ({MAIN_JS}, {PRICES}, {REVIEWS}): {e}")
        return 2

    template = read(TEMPLATE)
    problems, warnings, pages = [], [], {}
    resolve_fx(site, warnings)
    for lang in LANGS:
        pages[lang] = render(template, D, lang, problems, site)
        check_page(lang, pages[lang], problems, warnings)
        check_content(lang, pages[lang], D, site, problems)
    gaps = translation_gaps({k: v for k, v in D.items() if k != "_LANGS"})

    changed = []
    for lang in LANGS:
        p = out_path(lang)
        try:
            same = read(p) == pages[lang]
        except OSError:
            same = False
        if not same:
            changed.append(lang)
    today = datetime.date.today().isoformat()
    sm = sitemap(changed, today)
    try:
        sm_same = read(os.path.join(ROOT, "sitemap.xml")) == sm
    except OSError:
        sm_same = False

    for w in warnings:
        print("  внимание:", w)
    for g in gaps:
        print("  перевод:", g)
    if problems:
        print("\nОШИБКИ — страницы не записаны:")
        for p in problems:
            print("  ✗", p)
        return 1

    if check_only:
        stale = [os.path.relpath(out_path(l), ROOT) for l in changed] + ([] if sm_same else ["sitemap.xml"])
        if stale:
            print("Устарели (запустите python tools/build_pages.py):", ", ".join(stale))
            return 1
        print(f"OK: {len(LANGS)} страниц и sitemap.xml актуальны.")
        return 0

    for lang in changed:
        p = out_path(lang)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8", newline="\n") as f:
            f.write(pages[lang])
    if not sm_same:
        with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as f:
            f.write(sm)
    print(f"Готово: {len(LANGS)} языков. Обновлено: "
          + (", ".join(os.path.relpath(out_path(l), ROOT).replace(os.sep, "/") for l in changed) or "страницы без изменений")
          + ("" if sm_same else "; sitemap.xml"))
    if gaps or warnings:
        print("Есть замечания выше — проверьте переводы.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
