"""
WebWorks — сервер сайта.
Раздаёт файлы сайта и обрабатывает отзывы и заявки.

Запуск:   python server.py
Сайт:     http://localhost:8000
Кабинет:  http://localhost:8000/admin.html  (цены, заявки клиентов, приглашения на отзыв, отзывы)
Пароль админки: из переменной окружения ADMIN_PASSWORD,
                иначе создаётся автоматически в data/admin_password.txt

Нужен только Python 3.8+ — сторонние библиотеки не требуются.
"""
import hmac
import json
import os
import re
import secrets
import subprocess
import sys
import threading
import time
import uuid
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
SEED = os.path.join(ROOT, "data")
# DATA_DIR — постоянный диск на хостинге (например /var/data). Локально — папка data/ рядом с сайтом.
DATA = os.environ.get("DATA_DIR") or SEED
PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "127.0.0.1")
TRUST_PROXY = os.environ.get("TRUST_PROXY") == "1"   # на хостинге за прокси — брать адрес посетителя из заголовков
os.makedirs(DATA, exist_ok=True)
# первый запуск на пустом диске: переносим цены и отзывы из репозитория
if os.path.abspath(DATA) != os.path.abspath(SEED):
    for _name, _from in (("prices.json", "prices.json"), ("reviews.json", "reviews.json"),
                         ("reviews.json", "reviews-public.json")):
        _src, _dst = os.path.join(SEED, _from), os.path.join(DATA, _name)
        if os.path.exists(_src) and not os.path.exists(_dst):
            with open(_src, encoding="utf-8") as _f:
                _items = json.load(_f)
            if _from == "reviews-public.json":
                _items = [dict(r, status="approved") for r in _items]
            with open(_dst, "w", encoding="utf-8") as _g:
                json.dump(_items, _g, ensure_ascii=False, indent=2)


def get_admin_password():
    env = os.environ.get("ADMIN_PASSWORD")
    if env:
        return env
    path = os.path.join(DATA, "admin_password.txt")
    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            f.write(secrets.token_urlsafe(12))
    with open(path, encoding="utf-8") as f:
        return f.read().strip()


ADMIN_PASSWORD = get_admin_password()
lock = threading.Lock()


# ---------- Хранилище (JSON-файлы в папке data/) ----------
def load(name):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(name, items):
    path = os.path.join(DATA, name)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# ---------- Защита от спама ----------
_hits = {}


def rate_ok(key, limit, window):
    t = time.time()
    with lock:
        recent = [x for x in _hits.get(key, []) if t - x < window]
        ok = len(recent) < limit
        if ok:
            recent.append(t)
        _hits[key] = recent
        return ok


_CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean(value, max_len):
    return _CTRL.sub("", str(value or "")).strip()[:max_len]


def public_review(r):
    out = {k: r[k] for k in ("id", "name", "role", "text", "rating", "date")}
    out["verified"] = bool(r.get("verified"))
    if r.get("lang"):
        out["lang"] = r["lang"]
    if r.get("tr"):
        out["tr"] = {k: v for k, v in r["tr"].items() if k in SITE_LANGS}
    rp = r.get("reply")
    if rp and rp.get("text"):                       # ответ владельца клиенту: показывается на сайте под отзывом
        out["reply"] = {"text": rp["text"], "date": rp.get("date", "")}
        if rp.get("lang"):
            out["reply"]["lang"] = rp["lang"]
        if rp.get("tr"):
            out["reply"]["tr"] = {k: v for k, v in rp["tr"].items() if k in SITE_LANGS}
    return out


# ---------- Автоперевод отзывов на все языки сайта (бесплатный MyMemory, без ключей) ----------
SITE_LANGS = ("en", "pl", "de", "fr", "it", "es", "ru")


def guess_lang(text, hint=""):
    if re.search(r"[а-яё]", text, re.I):
        return "ru"
    return hint if hint in SITE_LANGS and hint != "ru" else "en"


def translate_text(text, src, dst):
    from urllib.parse import urlencode
    url = "https://api.mymemory.translated.net/get?" + urlencode({"q": text[:500], "langpair": f"{src}|{dst}"})
    req = urllib.request.Request(url, headers={"User-Agent": "webworks-site"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        d = json.load(resp)
    out = (d.get("responseData") or {}).get("translatedText") or ""
    if d.get("responseStatus") != 200 or not out or "MYMEMORY WARNING" in out.upper():
        raise RuntimeError(out or "перевод недоступен")
    return clean(out, 1600)


def ensure_translations():
    """Одобренным отзывам без перевода (или с изменённым текстом) — перевод на все языки. Ошибка сети не мешает публикации."""
    with lock:
        todo = [dict(r) for r in load("reviews.json")
                if r.get("status") == "approved" and (r.get("tr") or {}).get("_src") != r["text"]]
    for r in todo:
        src = r.get("lang") or guess_lang(r["text"])
        tr = {"_src": r["text"]}
        try:
            for dst in SITE_LANGS:
                if dst != src:
                    tr[dst] = translate_text(r["text"], src, dst)
        except Exception as e:  # noqa: BLE001
            print("Перевод отзыва не удался:", e)
            continue
        with lock:
            items = load("reviews.json")
            cur = next((x for x in items if x["id"] == r["id"]), None)
            if cur and cur["text"] == r["text"]:
                cur["lang"] = src
                cur["tr"] = tr
                save("reviews.json", items)
    # ответы владельца — тоже на все языки сайта
    with lock:
        todo_r = [(x["id"], x["reply"]["text"]) for x in load("reviews.json")
                  if x.get("status") == "approved" and (x.get("reply") or {}).get("text")
                  and (x["reply"].get("tr") or {}).get("_src") != x["reply"]["text"]]
    for rid, rtext in todo_r:
        src = guess_lang(rtext, "ru")
        tr = {"_src": rtext}
        try:
            for dst in SITE_LANGS:
                if dst != src:
                    tr[dst] = translate_text(rtext, src, dst)
        except Exception as e:  # noqa: BLE001
            print("Перевод ответа не удался:", e)
            continue
        with lock:
            items = load("reviews.json")
            cur = next((x for x in items if x["id"] == rid), None)
            if cur and (cur.get("reply") or {}).get("text") == rtext:
                cur["reply"]["lang"] = src
                cur["reply"]["tr"] = tr
                save("reviews.json", items)


# ---------- Отзывы с живого сайта: приходят в Google Таблицу, кабинет забирает их сюда (на модерацию) ----------
REVIEWS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxcdVTHhxzfBV_wGtIFaM089sVgyTaMsQl_28nspfn6khEd59jac_ONeplNrmmbtZFY8g/exec"
_import = {"time": 0.0, "msg": ""}


def pretty_token():
    """Код приглашения: WW-K7M2Q9X4 (без похожих знаков 0/O, 1/I)."""
    return "WW-" + "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(8))


def reviews_key():
    """Ключ доступа к листу «Отзывы сайта»: переменная REVIEWS_KEY или data/reviews_key.txt (только на компьютере)."""
    k = os.environ.get("REVIEWS_KEY", "").strip()
    if k:
        return k
    path = os.path.join(DATA, "reviews_key.txt")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return f.read().strip()
    return ""


def import_remote_reviews(force=False):
    """Новые отзывы с сайта → data/reviews.json со статусом «на модерации». Не чаще раза в 20 секунд.
    Удалённые в кабинете не возвращаются: их id запоминаются в data/reviews_seen.json."""
    key = reviews_key()
    if not key:
        _import["msg"] = "Ключ отзывов не задан (data/reviews_key.txt)"
        return 0
    if not force and time.time() - _import["time"] < 20:
        return 0
    _import["time"] = time.time()
    try:
        url = REVIEWS_SCRIPT_URL + "?action=reviews&key=" + urllib.parse.quote(key)
        with urllib.request.urlopen(url, timeout=20) as r:
            answer = json.loads(r.read().decode("utf-8"))
    except Exception as e:  # noqa: BLE001
        _import["msg"] = "Не удалось получить отзывы с сайта: %s" % e
        return 0
    if answer.get("status") != "ok":
        _import["msg"] = "Таблица отзывов недоступна (проверьте ключ REVIEWS_KEY в Apps Script)"
        return 0
    added = 0
    with lock:
        items, seen = load("reviews.json"), set(load("reviews_seen.json"))
        known = {r["id"] for r in items} | seen
        invites = load("invites.json")
        for x in answer.get("reviews", []):
            rid = clean(x.get("id"), 12)
            name, role, text = clean(x.get("name"), 60), clean(x.get("role"), 80), clean(x.get("text"), 1500)
            try:
                rating = int(x.get("rating"))
            except (TypeError, ValueError):
                rating = 0
            if not rid or rid in known or not name or len(text) < 10 or not 1 <= rating <= 5:
                continue
            review = {"id": rid, "name": name, "role": role, "text": text, "rating": rating,
                      "date": clean(x.get("date"), 40) or now_iso(), "status": "pending",
                      "lang": guess_lang(text, clean(x.get("lang"), 5)), "source": "site"}
            token = clean(x.get("invite"), 40)
            inv = next((i for i in invites if token and i["token"] == token and not i.get("used")), None)
            if inv:
                review.update(verified=True, inviteId=inv["id"])
                inv.update(used=True, usedDate=review["date"], reviewId=rid)
            items.append(review)
            known.add(rid)
            added += 1
        if added:
            save("reviews.json", items)
            save("invites.json", invites)
    _import["msg"] = "Новых отзывов с сайта: %d" % added
    return added


def tell_sheet(rid, op):
    """Сообщает таблице, что стало с отзывом (publish / pending / delete): там «Опубликован ✓» или строка удаляется.
    Работает в фоне и только для отзывов, пришедших с сайта; ошибка сети кабинет не ломает."""
    key = reviews_key()
    if not key:
        return

    def run():
        try:
            url = (REVIEWS_SCRIPT_URL + "?action=reviewset&key=" + urllib.parse.quote(key)
                   + "&id=" + urllib.parse.quote(rid) + "&op=" + op)
            urllib.request.urlopen(url, timeout=30).read()
        except Exception as e:  # noqa: BLE001
            print("Не удалось обновить таблицу отзывов:", e)
    threading.Thread(target=run, daemon=True).start()


# ---------- Цены (меняются в кабинете) ----------
TYPES = ("landing", "business", "corp", "shop", "tool")
FEATS = ("form", "calc", "sheets", "pay", "blog", "seo", "wow", "support")
DEFAULT_PRICES = {
    "types": {"landing": 250, "business": 500, "corp": 1000, "shop": 1600, "tool": 700},
    "extraPage": 40, "extraLang": 100,
    "features": {"form": 80, "calc": 250, "sheets": 150, "pay": 200, "blog": 150, "seo": 120, "wow": 200, "support": None},
    "urgent": 30,
    "rates": {"PLN": 4.25, "USD": 1.15},
    "updated": None,
}


def load_obj(name, default):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------- Курсы валют: злотые — Нацбанк Польши, доллары — ЕЦБ (обновляются банками раз в рабочий день) ----------
RATES_URL = "https://api.frankfurter.dev/v1/latest?from=EUR&to=PLN,USD"
RATES_TTL = 3600          # спрашиваем не чаще раза в час
NBP_URL = "https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json"   # злотые — курс Нацбанка Польши (таблица A)
RATES_RETRY = 300         # при ошибке — повтор через 5 минут
_rates = {"value": None, "date": None, "next": 0.0}
_rates_lock = threading.Lock()


def live_rates():
    """{'PLN': .., 'USD': .., 'date': 'ГГГГ-ММ-ДД'} или None, если курс ещё ни разу не удалось получить."""
    with _rates_lock:
        if time.time() >= _rates["next"]:
            try:
                req = urllib.request.Request(RATES_URL, headers={"User-Agent": "site-rates/1.0"})
                with urllib.request.urlopen(req, timeout=5) as r:
                    d = json.load(r)
                pln, usd = float(d["rates"]["PLN"]), float(d["rates"]["USD"])
                if not (0.5 < pln < 50 and 0.1 < usd < 10):
                    raise ValueError("strange rates")
                pln_src, pln_date = "ecb", d.get("date")
                try:                                       # злотые: курс НБП; нет связи с НБП — курс ЕЦБ
                    req = urllib.request.Request(NBP_URL, headers={"User-Agent": "site-rates/1.0"})
                    with urllib.request.urlopen(req, timeout=5) as r:
                        x = json.load(r)["rates"][0]
                    mid = float(x["mid"])
                    if 0.5 < mid < 50:
                        pln, pln_src, pln_date = mid, "nbp", x["effectiveDate"]
                except Exception:
                    pass
                _rates.update(value={"PLN": round(pln, 4), "USD": round(usd, 4)}, date=d.get("date"),
                              pln_date=pln_date, pln_src=pln_src, next=time.time() + RATES_TTL)
            except Exception:
                _rates["next"] = time.time() + RATES_RETRY
        if not _rates["value"]:
            return None
        return dict(_rates["value"], date=_rates["date"], plnDate=_rates["pln_date"], plnSource=_rates["pln_src"])


def prices_with_rates():
    """Цены из кабинета + актуальный курс. Курсы из кабинета — запасные, если нет связи."""
    prices = dict(load_obj("prices.json", DEFAULT_PRICES))
    live = live_rates()
    prices["ratesManual"] = prices.get("rates")
    if live:
        prices["rates"] = {"PLN": live["PLN"], "USD": live["USD"]}
        prices["ratesDate"], prices["ratesSource"] = live["date"], "ecb"
        prices["ratesPlnDate"], prices["ratesPlnSource"] = live["plnDate"], live["plnSource"]
    else:
        prices["ratesDate"], prices["ratesSource"] = None, "manual"
    return prices


# ---------- Автоотправка на GitHub ----------
# Работает на компьютере (папка — git-репозиторий): после изменений в кабинете цены и ОДОБРЕННЫЕ отзывы
# уходят на GitHub, и сайт на GitHub Pages обновляется сам через 1–2 минуты.
# Пароль, заявки, сообщения, приглашения и неодобренные отзывы на GitHub не попадают.
GIT_SYNC = os.environ.get("GIT_SYNC", "0" if os.environ.get("DATA_DIR") else "1") == "1"     and os.path.isdir(os.path.join(ROOT, ".git"))
SYNC_FILES = ("data/prices.json", "data/reviews-public.json")
_sync = {"timer": None, "state": "idle", "msg": "", "time": None}
_sync_lock = threading.Lock()
_run_lock = threading.Lock()   # две отправки не должны идти одновременно (иначе GitHub отклоняет вторую)


def write_public_reviews():
    ensure_translations()
    items = [public_review(r) for r in load("reviews.json") if r.get("status") == "approved"]
    items.sort(key=lambda r: r["date"], reverse=True)
    path = os.path.join(SEED, "reviews-public.json")
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    os.replace(path + ".tmp", path)


def _git(*args):
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=120)
    return r.returncode, (r.stdout + r.stderr).strip()


# Языковые страницы содержат цены «от» и отзывы прямо в HTML (для поисковиков) — после изменений в кабинете
# их нужно пересобрать (tools/build_pages.py). Пересобираются, только если шаблон и переводы без неотправленных
# правок: иначе в коммит кабинета попали бы чужие, ещё не готовые изменения.
PAGE_FILES = ("index.html", "pl/index.html", "ru/index.html", "de/index.html", "fr/index.html", "it/index.html",
              "es/index.html", "sitemap.xml")
PAGE_SOURCES = ("_src", "js", "tools")


def _rebuild_pages():
    """Пересобрать языковые страницы. Возвращает файлы для коммита (пусто — пересборка пропущена)."""
    code, out = _git("status", "--porcelain", "--", *PAGE_SOURCES)
    if code or out:
        print("! Страницы не пересобраны: в _src/, js/ или tools/ есть неотправленные правки — "
              "запустите python tools/build_pages.py и отправьте их вместе с этими правками")
        return ()
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_pages.py")], cwd=ROOT,
                       capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120)
    if r.returncode:
        print("! Страницы не пересобраны: " + (r.stdout + r.stderr).strip()[-300:])
        return ()
    return PAGE_FILES


def _do_sync():
    with _run_lock:
        _do_sync_locked()


def _push_with_retry():
    """push; если GitHub отклонил (ветка успела измениться) — забрать изменения и повторить."""
    out = ""
    for attempt in range(4):
        code, out = _git("push")
        if code == 0:
            return
        time.sleep(2 + attempt * 2)
        code, pout = _git("pull", "--rebase", "--autostash")
        if code:
            _git("rebase", "--abort")
            raise RuntimeError("не удалось забрать изменения с GitHub: " + pout[-300:])
    raise RuntimeError(out[-300:])


def _do_sync_locked():
    try:
        write_public_reviews()
        files = SYNC_FILES + _rebuild_pages()
        _git("add", "--", *files)
        if _git("diff", "--cached", "--quiet", "--", *files)[0] == 0:
            state, msg = "ok", "Изменений для GitHub нет"
        else:
            code, out = _git("commit", "-m", "Кабинет: обновление цен и отзывов", "--", *files)
            if code:
                raise RuntimeError(out)
            code, out = _git("pull", "--rebase", "--autostash")   # забираем правки, сделанные на GitHub
            if code:
                _git("rebase", "--abort")
                raise RuntimeError("не удалось забрать изменения с GitHub: " + out[-300:])
            _push_with_retry()
            state, msg = "ok", "Отправлено на GitHub — сайт обновится через 1–2 минуты"
    except Exception as e:  # noqa: BLE001 — сайт должен работать, даже если GitHub недоступен
        state, msg = "error", f"Не отправлено на GitHub: {e}"
    with _sync_lock:
        _sync.update(state=state, msg=msg, time=now_iso(), timer=None)
    print(("✓ " if state == "ok" else "✗ ") + msg)


def schedule_sync():
    """Несколько изменений подряд отправляются одним коммитом (через 3 секунды после последнего)."""
    if not GIT_SYNC:
        return
    with _sync_lock:
        if _sync["timer"]:
            _sync["timer"].cancel()
        _sync["timer"] = threading.Timer(3, _do_sync)
        _sync["timer"].daemon = True
        _sync["state"], _sync["msg"] = "pending", "Отправляю на GitHub…"
        _sync["timer"].start()


def num(v, lo, hi, allow_none=False):
    if v is None or v == "":
        if allow_none:
            return None
        raise ValueError
    x = float(v)
    if not lo <= x <= hi:
        raise ValueError
    return int(x) if x == int(x) else round(x, 4)


def validate_prices(d):
    return {
        "types": {k: num(d["types"][k], 0, 1_000_000) for k in TYPES},
        "extraPage": num(d["extraPage"], 0, 100_000),
        "extraLang": num(d["extraLang"], 0, 100_000),
        "features": {k: num(d["features"].get(k), 0, 100_000, allow_none=True) for k in FEATS},
        "urgent": num(d["urgent"], 0, 300),
        "rates": {"PLN": num(d["rates"]["PLN"], 0.01, 1000), "USD": num(d["rates"]["USD"], 0.01, 1000)},
        "updated": now_iso(),
    }


def validate_lead(d):
    kind = d.get("kind")
    if kind not in ("price", "send"):
        raise ValueError
    channel = d.get("channel") or ""
    if channel not in ("", "wa", "tg", "vb", "mail", "price_wa", "form"):
        raise ValueError
    if d.get("type") not in TYPES:
        raise ValueError
    feats = [f for f in (d.get("feats") or []) if f in FEATS][:len(FEATS)]
    cur = d.get("currency") if d.get("currency") in ("PLN", "EUR", "USD") else "EUR"
    return {
        "id": uuid.uuid4().hex[:12], "date": now_iso(), "kind": kind, "channel": channel,
        "type": d["type"], "pages": int(num(d.get("pages"), 1, 100)), "langs": int(num(d.get("langs"), 1, 20)),
        "feats": feats, "urgent": d.get("urgent") is True, "days": int(num(d.get("days"), 0, 1000)),
        "price": num(d.get("price"), 0, 10_000_000), "currency": cur, "lang": clean(d.get("lang"), 5),
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    # --- безопасность статики: не отдаём data/, server.py и скрытые файлы ---
    def translate_path(self, path):
        # локальный просмотр примеров: /_local_demos/<пример>/... берётся из соседней папки WEBWORKS/demos (если она есть)
        if path.startswith("/_local_demos/"):
            demos = os.path.realpath(os.path.join(ROOT, "..", "WEBWORKS", "demos"))
            target = os.path.realpath(os.path.join(demos, urllib.parse.unquote(urlparse(path).path[len("/_local_demos/"):])))
            if os.path.isdir(demos) and (target == demos or target.startswith(demos + os.sep)):
                return target
            return os.path.join(ROOT, "__not_found__")
        fs_path = super().translate_path(path)
        real = os.path.normcase(os.path.realpath(fs_path))
        data_dir = os.path.normcase(os.path.realpath(DATA))
        rel = os.path.relpath(real, os.path.normcase(ROOT))
        if (
            real == data_dir
            or real.startswith(data_dir + os.sep)
            or os.path.basename(real) in ("server.py",)
            or any(part.startswith(".") for part in rel.split(os.sep) if part not in (".", ".."))
            or rel.startswith("..")
        ):
            return os.path.join(ROOT, "__not_found__")
        return fs_path

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        if not self.route().startswith("/api/"):
            # браузер каждый раз сверяет файлы с сервером — после правок сразу видна новая версия
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        page = os.path.join(ROOT, "404.html")
        if code == 404 and not self.route().startswith("/api/") and os.path.exists(page):
            with open(page, "rb") as f:
                body = f.read()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    # --- утилиты ---
    def route(self):
        return urlparse(self.path).path

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return None
        if n <= 0 or n > 20000:
            return None
        try:
            data = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return None
        return data if isinstance(data, dict) else None

    def ip(self):
        if TRUST_PROXY:
            fwd = self.headers.get("CF-Connecting-IP") or (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
            if fwd:
                return fwd[:64]
        return self.client_address[0]

    # --- методы ---
    def do_GET(self):
        if self.route().startswith("/api/"):
            return self.api("GET")
        return super().do_GET()

    def do_POST(self):
        if self.route().startswith("/api/"):
            return self.api("POST")
        self.send_error(405)

    def do_DELETE(self):
        if self.route().startswith("/api/"):
            return self.api("DELETE")
        self.send_error(405)

    # --- API ---
    def api(self, method):
        p = self.route()

        # Публичный список одобренных отзывов
        if method == "GET" and p == "/api/reviews":
            items = [public_review(r) for r in load("reviews.json") if r.get("status") == "approved"]
            items.sort(key=lambda r: r["date"], reverse=True)
            return self.send_json(200, items)

        # Цены для сайта
        if method == "GET" and p == "/api/prices":
            return self.send_json(200, prices_with_rates())

        # Что клиент выбрал в конструкторе (без личных данных)
        if method == "POST" and p == "/api/leads":
            d = self.read_json()
            if d is None:
                return self.send_json(400, {"error": "Некорректный запрос"})
            if not rate_ok(self.ip() + ":lead", 30, 600):
                return self.send_json(429, {"error": "Слишком много запросов"})
            try:
                lead = validate_lead(d)
            except (ValueError, TypeError, KeyError):
                return self.send_json(400, {"error": "Некорректные данные"})
            with lock:
                items = load("leads.json")
                items.append(lead)
                save("leads.json", items[-2000:])
            return self.send_json(201, {"ok": True})

        # Личное приглашение оставить отзыв
        m = re.fullmatch(r"/api/invite/([A-Za-z0-9_-]{10,40})", p)
        if method == "GET" and m:
            if not rate_ok(self.ip() + ":invite", 30, 600):
                return self.send_json(429, {"error": "Слишком много запросов"})
            inv = next((x for x in load("invites.json") if x["token"] == m.group(1)), None)
            if not inv or inv.get("used"):
                return self.send_json(404, {"error": "Приглашение не найдено или уже использовано"})
            return self.send_json(200, {"name": inv["name"]})

        # Новый отзыв (уходит на модерацию)
        if method == "POST" and p == "/api/reviews":
            d = self.read_json()
            if d is None:
                return self.send_json(400, {"error": "Некорректный запрос"})
            if d.get("website"):  # ловушка для ботов
                return self.send_json(201, {"ok": True})
            name, role, text = clean(d.get("name"), 60), clean(d.get("role"), 80), clean(d.get("text"), 1500)
            try:
                rating = int(d.get("rating"))
            except (TypeError, ValueError):
                rating = 0
            if not name or len(text) < 10 or not 1 <= rating <= 5:
                return self.send_json(400, {"error": "Укажите имя, оценку и текст отзыва (от 10 символов)"})
            if d.get("consent") is not True:
                return self.send_json(400, {"error": "Нужно согласие на обработку данных"})
            if not rate_ok(self.ip() + ":post", 5, 600):
                return self.send_json(429, {"error": "Слишком много отправок. Попробуйте позже."})
            review = {"id": uuid.uuid4().hex[:12], "name": name, "role": role, "text": text,
                      "rating": rating, "date": now_iso(), "status": "pending",
                      "lang": guess_lang(text, clean(d.get("lang"), 5))}
            invite_token = clean(d.get("invite"), 40)
            with lock:
                if invite_token:
                    invites = load("invites.json")
                    inv = next((x for x in invites if x["token"] == invite_token and not x.get("used")), None)
                    if inv:
                        review["verified"] = True
                        review["inviteId"] = inv["id"]
                        inv["used"] = True
                        inv["usedDate"] = review["date"]
                        inv["reviewId"] = review["id"]
                        save("invites.json", invites)
                items = load("reviews.json")
                items.append(review)
                save("reviews.json", items)
            return self.send_json(201, {"ok": True})

        # Заявка из формы контактов
        if method == "POST" and p == "/api/contact":
            d = self.read_json()
            if d is None:
                return self.send_json(400, {"error": "Некорректный запрос"})
            if d.get("website"):
                return self.send_json(201, {"ok": True})
            name, contact, message = clean(d.get("name"), 80), clean(d.get("contact"), 120), clean(d.get("message"), 3000)
            if not name or not contact:
                return self.send_json(400, {"error": "Укажите имя и контакт для связи"})
            if d.get("consent") is not True:
                return self.send_json(400, {"error": "Нужно согласие на обработку данных"})
            if not rate_ok(self.ip() + ":post", 5, 600):
                return self.send_json(429, {"error": "Слишком много отправок. Попробуйте позже."})
            msg = {"id": uuid.uuid4().hex[:12], "name": name, "contact": contact,
                   "message": message, "date": now_iso()}
            with lock:
                items = load("messages.json")
                items.append(msg)
                save("messages.json", items)
            return self.send_json(201, {"ok": True})

        # Админка
        if p.startswith("/api/admin/"):
            if not rate_ok(self.ip() + ":admin-check", 300, 600):
                return self.send_json(429, {"error": "Слишком много запросов. Подождите."})
            token = self.headers.get("X-Admin-Token", "")
            if not hmac.compare_digest(token.encode(), ADMIN_PASSWORD.encode()):
                if not rate_ok(self.ip() + ":admin-fail", 10, 600):
                    return self.send_json(429, {"error": "Слишком много неудачных попыток. Подождите 10 минут."})
                return self.send_json(401, {"error": "Неверный пароль"})

            if method == "GET" and p == "/api/admin/reviews":
                import_remote_reviews()
                return self.send_json(200, sorted(load("reviews.json"), key=lambda r: r["date"], reverse=True))
            if method == "GET" and p == "/api/admin/messages":
                return self.send_json(200, sorted(load("messages.json"), key=lambda r: r["date"], reverse=True))

            # Цены
            if method == "GET" and p == "/api/admin/sync":
                with _sync_lock:
                    return self.send_json(200, {"enabled": GIT_SYNC, "state": _sync["state"],
                                                "msg": _sync["msg"], "time": _sync["time"]})
            if method == "GET" and p == "/api/admin/prices":
                return self.send_json(200, dict(load_obj("prices.json", DEFAULT_PRICES), liveRates=live_rates()))
            if method == "POST" and p == "/api/admin/prices":
                d = self.read_json()
                try:
                    prices = validate_prices(d)
                except (ValueError, TypeError, KeyError):
                    return self.send_json(400, {"error": "Проверьте цены: только числа, без пустых полей"})
                with lock:
                    path = os.path.join(DATA, "prices.json")
                    with open(path + ".tmp", "w", encoding="utf-8") as f:
                        json.dump(prices, f, ensure_ascii=False, indent=2)
                    os.replace(path + ".tmp", path)
                schedule_sync()
                return self.send_json(200, prices)

            # Заявки клиентов (что выбрали в конструкторе)
            if method == "GET" and p == "/api/admin/leads":
                return self.send_json(200, sorted(load("leads.json"), key=lambda r: r["date"], reverse=True))
            if method == "DELETE" and p == "/api/admin/leads":
                with lock:
                    save("leads.json", [])
                return self.send_json(200, {"ok": True})
            m = re.fullmatch(r"/api/admin/leads/([a-f0-9]+)", p)
            if m and method == "DELETE":
                with lock:
                    save("leads.json", [x for x in load("leads.json") if x["id"] != m.group(1)])
                return self.send_json(200, {"ok": True})

            # Приглашения на отзыв
            if method == "GET" and p == "/api/admin/invites":
                return self.send_json(200, sorted(load("invites.json"), key=lambda r: r["created"], reverse=True))
            if method == "POST" and p == "/api/admin/invites":
                d = self.read_json() or {}
                name = clean(d.get("name"), 60)
                if not name:
                    return self.send_json(400, {"error": "Укажите имя клиента"})
                inv = {"id": uuid.uuid4().hex[:12], "token": pretty_token(), "name": name,
                       "note": clean(d.get("note"), 200), "created": now_iso(), "used": False}
                with lock:
                    items = load("invites.json")
                    items.append(inv)
                    save("invites.json", items)
                return self.send_json(201, inv)
            m = re.fullmatch(r"/api/admin/invites/([a-f0-9]+)/email", p)
            if m and method == "POST":
                # письмо клиенту с приглашением оставить отзыв: отправляет Apps Script (почта владельца + логотип)
                d = self.read_json() or {}
                inv = next((x for x in load("invites.json") if x["id"] == m.group(1)), None)
                if not inv or inv.get("used"):
                    return self.send_json(404, {"error": "Приглашение не найдено или уже использовано"})
                to = clean(d.get("to"), 120)
                if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", to):
                    return self.send_json(400, {"error": "Укажите правильный email клиента"})
                key = reviews_key()
                if not key:
                    return self.send_json(400, {"error": "Нет ключа REVIEWS_KEY"})
                lang = clean(d.get("lang"), 5)
                link = "https://webworks-studio.com/" + (lang + "/" if re.fullmatch(r"[a-z]{2}", lang or "") and lang != "en" else "") + "?review=" + inv["token"] + "&n=" + urllib.parse.quote(inv["name"])
                q = urllib.parse.urlencode({"action": "reviewmail", "key": key, "to": to, "link": link,
                                            "subject": clean(d.get("subject"), 150), "text": clean(d.get("text"), 800),
                                            "btn": clean(d.get("btn"), 60)})
                try:
                    with urllib.request.urlopen(REVIEWS_SCRIPT_URL + "?" + q, timeout=40) as r:
                        res = json.loads(r.read().decode("utf-8"))
                except Exception:
                    return self.send_json(502, {"error": "Таблица недоступна — письмо не отправлено"})
                if res.get("status") != "ok":
                    msgs = {"bad_email": "Некорректный email", "quota": "Дневной лимит почты исчерпан",
                            "unavailable": "Неверный ключ REVIEWS_KEY", "send_failed": "Почта не отправилась",
                            "bad_link": "Недопустимая ссылка"}
                    return self.send_json(502, {"error": msgs.get(res.get("message"), "Письмо не отправлено — вставьте новую версию Web_Code.gs в Apps Script")})
                with lock:
                    items = load("invites.json")
                    for x in items:
                        if x["id"] == inv["id"]:
                            x["emailed"] = to
                            x["emailedDate"] = now_iso()
                    save("invites.json", items)
                return self.send_json(200, {"ok": True})
            m = re.fullmatch(r"/api/admin/invites/([a-f0-9]+)", p)
            if m and method == "DELETE":
                with lock:
                    save("invites.json", [x for x in load("invites.json") if x["id"] != m.group(1)])
                return self.send_json(200, {"ok": True})

            m = re.fullmatch(r"/api/admin/reviews/([A-Za-z0-9-]+)(?:/(approve|hide|reply))?", p)
            if m:
                rid, action = m.groups()
                reply_text = clean((self.read_json() or {}).get("text"), 1000) if (method == "POST" and action == "reply") else ""
                with lock:
                    items = load("reviews.json")
                    found = next((r for r in items if r["id"] == rid), None)
                    if not found:
                        return self.send_json(404, {"error": "Отзыв не найден"})
                    if method == "POST" and action == "reply":
                        # ответ клиенту на отзыв: пусто — ответ убирается. Виден на сайте под отзывом, когда отзыв опубликован
                        if reply_text:
                            if (found.get("reply") or {}).get("text") != reply_text:
                                found["reply"] = {"text": reply_text,
                                                  "date": now_iso()}
                        else:
                            found.pop("reply", None)
                    elif method == "POST" and action in ("approve", "hide"):
                        found["status"] = "approved" if action == "approve" else "pending"
                        if found.get("source") == "site":
                            tell_sheet(rid, "publish" if action == "approve" else "pending")
                    elif method == "DELETE" and not action:
                        items.remove(found)
                        if found.get("source") == "site":
                            tell_sheet(rid, "delete")
                        seen = load("reviews_seen.json")      # удалённый отзыв с сайта не должен вернуться при следующем обновлении
                        save("reviews_seen.json", seen + [rid])
                    else:
                        return self.send_json(405, {"error": "Метод не поддерживается"})
                    save("reviews.json", items)
                schedule_sync()
                return self.send_json(200, {"ok": True})

            m = re.fullmatch(r"/api/admin/messages/([a-f0-9]+)", p)
            if m and method == "DELETE":
                with lock:
                    items = load("messages.json")
                    rest = [x for x in items if x["id"] != m.group(1)]
                    save("messages.json", rest)
                return self.send_json(200, {"ok": True})

        return self.send_json(404, {"error": "Не найдено"})

    def log_message(self, fmt, *args):
        if "/api/" in (args[0] if args else ""):
            super().log_message(fmt, *args)


class Server(ThreadingHTTPServer):
    # очередь входящих соединений: по умолчанию 5 — на Windows браузер, открывающий страницу (стили, скрипты,
    # картинки работ сразу), получает отказ в соединении, и страница загружается не полностью
    request_queue_size = 64


if __name__ == "__main__":
    server = Server((HOST, PORT), Handler)
    print(f"Сайт:     http://localhost:{PORT}")
    print(f"Админка:  http://localhost:{PORT}/admin.html")
    if not os.environ.get("ADMIN_PASSWORD"):
        print(f"Пароль админки хранится в: {os.path.join(DATA, 'admin_password.txt')}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
