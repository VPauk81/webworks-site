#!/usr/bin/env python3
"""
Сборка языковых страниц WebWorks — одной командой, без браузера и сторонних библиотек:

    python tools/build_pages.py            собрать страницы и sitemap.xml
    python tools/build_pages.py --check    только проверить, что всё собрано и актуально (ничего не пишет)

Откуда что берётся:
  _src/index.html            шаблон страницы (правьте разметку здесь, а не в index.html / pl/index.html …)
  js/i18n.js, js/i18n-extra*.js, js/inquiry.js   переводы — те же, что использует сайт в браузере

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
        m = re.compile(r"[A-Za-z_$][\w$]*").match(self.s, i)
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
        m = re.compile(r"-?\d+(\.\d+)?").match(s, i)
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


def render(template, D, lang, problems):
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

    template = read(TEMPLATE)
    problems, warnings, pages = [], [], {}
    for lang in LANGS:
        pages[lang] = render(template, D, lang, problems)
        check_page(lang, pages[lang], problems, warnings)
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
