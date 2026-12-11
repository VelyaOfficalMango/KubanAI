#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Kuban AI — локальный графический клиент для Ollama.

Flask-сервер:
  * отдаёт одностраничный интерфейс (templates/index.html + static/);
  * проксирует запросы к Ollama API (модели, чат со стримингом, генератор идей);
  * хранит историю чатов в JSON-файлах (папка chats/).

Запуск:  python app.py            →  http://127.0.0.1:5000
Настройки окружения:  OLLAMA_HOST, PORT, HOST (см. README.md)
"""

from __future__ import annotations

import json
import logging
import os
import queue
import random
import re
import threading
import time
import uuid
from pathlib import Path

import requests
from flask import (Flask, Response, jsonify, render_template, request,
                   stream_with_context)

# ------------------------------- настройки ---------------------------------

APP_NAME = "Kuban AI"
APP_VERSION = "2.0"

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "5000"))

BASE_DIR = Path(__file__).resolve().parent
CHATS_DIR = BASE_DIR / "chats"
CHATS_DIR.mkdir(exist_ok=True)

# пределы, чтобы один запрос не мог положить сервер или модель
MAX_BODY_BYTES = 2 * 1024 * 1024
MAX_MESSAGES = 200
MAX_MESSAGE_CHARS = 32_000
MAX_TOTAL_CHARS = 120_000
STREAM_KEEPALIVE_SEC = 10.0

logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s  %(levelname)-7s %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("kuban")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_BODY_BYTES
app.json.ensure_ascii = False


START_BANNER = r"""
 _  __  _   _   ____       _      _   _       _      ___
| |/ / | | | | | __ )     / \    | \ | |     / \    |_ _|
| ' /  | | | | |  _ \    / _ \   |  \| |    / _ \    | |
| . \  | |_| | | |_) |  / ___ \  | |\  |   / ___ \   | |
|_|\_\  \___/  |____/  /_/   \_\ |_| \_|  /_/   \_\ |___|
"""


# ------------------------------ инфраструктура -----------------------------

class OllamaError(RuntimeError):
    """Ошибка обращения к Ollama с человекочитаемой подсказкой."""

    def __init__(self, message: str, hint: str = "", code: str = "ollama_error"):
        super().__init__(message)
        self.message = message
        self.hint = hint
        self.code = code

    def as_event(self) -> dict:
        return {"type": "error", "error": self.message,
                "hint": self.hint, "code": self.code}


def _ollama_url(path: str) -> str:
    return f"{OLLAMA_HOST}{path}"


def _http_error(exc: requests.exceptions.HTTPError, model: str = "") -> OllamaError:
    detail = ""
    try:
        payload = exc.response.json() if exc.response is not None else {}
        detail = str(payload.get("error") or "").strip()
    except Exception:  # noqa: BLE001 - тело может быть не JSON
        detail = ""
    low = detail.lower()
    if "not found" in low or "no such model" in low:
        return OllamaError(
            detail or f"Модель «{model}» не найдена",
            f"Скачайте модель: ollama pull {model}" if model else "Список моделей: ollama list",
            code="model_not_found",
        )
    if "memory" in low or "too large" in low:
        return OllamaError(detail or "Модели не хватило памяти",
                           "Выберите модель поменьше или закройте лишние программы",
                           code="out_of_memory")
    return OllamaError(detail or f"Ollama вернула ошибку {getattr(exc.response, 'status_code', '')}".strip(),
                       "Проверьте состояние Ollama: ollama ps", code="ollama_http")


# ------------------------------ хранилище чатов -----------------------------

_ID_RE = re.compile(r"^[A-Za-z0-9_-]{4,64}$")
_STORE_LOCK = threading.RLock()


def _chat_path(chat_id: str) -> Path:
    """Безопасный путь к файлу чата (только буквы/цифры/-/_)."""
    cid = str(chat_id or "")
    if not _ID_RE.match(cid):
        raise ValueError("invalid chat id")
    return CHATS_DIR / f"{cid}.json"


def load_chat(chat_id: str):
    try:
        path = _chat_path(chat_id)
    except ValueError:
        return None
    with _STORE_LOCK:
        if not path.exists():
            return None
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            log.warning("chat file is broken: %s", path.name)
            return None


def _atomic_write(path: Path, data: dict) -> None:
    """Пишем через временный файл: оборванная запись не испортит историю."""
    tmp = path.with_name(path.name + f".{os.getpid()}.{threading.get_ident()}.tmp")
    payload = json.dumps(data, ensure_ascii=False, indent=2)
    with _STORE_LOCK:
        tmp.write_text(payload, encoding="utf-8")
        os.replace(tmp, path)


def _clean_title(text: str, limit: int = 56) -> str:
    text = re.sub(r"[`*_#>]+", "", str(text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return "Новый чат"
    if len(text) > limit:
        text = text[:limit].rstrip(" ,.;:—-") + "…"
    return text


def persist_exchange(chat_id: str, messages, assistant_text: str,
                     model: str, stats: dict | None = None) -> dict:
    """Сохраняет чат: сообщения из запроса + финальный ответ ассистента."""
    chat_id = chat_id if chat_id and _ID_RE.match(chat_id) else uuid.uuid4().hex[:12]
    existing = load_chat(chat_id) or {}

    history = [
        {"role": m.get("role"), "content": m.get("content", "")}
        for m in (messages or [])
        if m.get("role") in ("user", "assistant") and m.get("content")
    ]
    if assistant_text:
        answer = {"role": "assistant", "content": assistant_text}
        if stats:
            answer["stats"] = stats
        history.append(answer)

    title = existing.get("title")
    if not title:
        first_user = next((m["content"] for m in history if m["role"] == "user"), "")
        title = _clean_title(first_user)

    now = time.time()
    data = {
        "id": chat_id,
        "title": title,
        "model": model or existing.get("model", ""),
        "created_at": existing.get("created_at", now),
        "updated_at": now,
        "message_count": len(history),
        "messages": history,
    }
    _atomic_write(_chat_path(chat_id), data)
    return data


def list_chats(query: str = "") -> list:
    """Список чатов, свежие сверху; query ищет по названию и тексту сообщений."""
    needle = str(query or "").strip().casefold()
    items = []
    for path in CHATS_DIR.glob("*.json"):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        messages = data.get("messages") or []
        title = data.get("title") or "Новый чат"
        if needle:
            haystack = " ".join(
                [title] + [str(m.get("content") or "") for m in messages]
            ).casefold()
            if needle not in haystack:
                continue
        items.append({
            "id": data.get("id") or path.stem,
            "title": title,
            "model": data.get("model", ""),
            "updated_at": data.get("updated_at", path.stat().st_mtime),
            "message_count": data.get("message_count", len(messages)),
            "preview": _clean_title(next(
                (str(m.get("content") or "") for m in messages if m.get("role") == "assistant"),
                ""), 90),
        })
    items.sort(key=lambda x: x.get("updated_at", 0), reverse=True)
    return items[:200]


# -------------------------------- API: модели -------------------------------

_MODELS_CACHE = {"at": 0.0, "items": []}
_MODELS_LOCK = threading.Lock()


def fetch_models(force: bool = False, ttl: float = 5.0) -> list:
    with _MODELS_LOCK:
        fresh = time.time() - _MODELS_CACHE["at"] < ttl
        if fresh and not force and _MODELS_CACHE["items"]:
            return _MODELS_CACHE["items"]
    try:
        resp = requests.get(_ollama_url("/api/tags"), timeout=(3, 8))
        resp.raise_for_status()
        raw = resp.json().get("models", [])
    except requests.exceptions.ConnectionError as exc:
        raise OllamaError(f"Нет связи с Ollama ({OLLAMA_HOST})",
                          "Запустите Ollama: «ollama serve»", "offline") from exc
    except requests.exceptions.HTTPError as exc:
        raise _http_error(exc) from exc
    except Exception as exc:  # noqa: BLE001
        raise OllamaError(f"Не удалось получить список моделей: {exc}",
                          "Проверьте адрес OLLAMA_HOST", "bad_response") from exc

    items = []
    for m in raw:
        details = m.get("details") or {}
        items.append({
            "name": m.get("name", ""),
            "size": m.get("size", 0),
            "modified_at": m.get("modified_at", ""),
            "family": details.get("family", ""),
            "parameter_size": details.get("parameter_size", ""),
            "quantization": details.get("quantization_level", ""),
        })
    with _MODELS_LOCK:
        _MODELS_CACHE.update(at=time.time(), items=items)
    return items


def resolve_model(requested: str) -> str:
    """Проверяет имя модели и подставляет установленную, если имя пустое."""
    models = fetch_models()
    names = [m["name"] for m in models if m.get("name")]
    name = str(requested or "").strip()
    if name:
        if name in names:
            return name
        for candidate in names:
            if candidate.split(":")[0] == name.split(":")[0]:
                return candidate
        raise OllamaError(f"Модель «{name}» не установлена",
                          f"Скачайте её: ollama pull {name}", "model_not_found")
    if not names:
        raise OllamaError("Не установлено ни одной модели",
                          "Скачайте модель: ollama pull llama3.2", "no_models")
    return names[0]


# ------------------------------ разбор параметров ---------------------------

_OPTION_SPECS = {
    "temperature": ("float", 0.0, 2.0),
    "top_p": ("float", 0.0, 1.0),
    "top_k": ("int", 0, 500),
    "num_ctx": ("int", 256, 131072),
    "num_predict": ("int", -1, 8192),
    "repeat_penalty": ("float", 0.0, 3.0),
    "seed": ("int", -1, 2**31 - 1),
}


def parse_options(raw) -> dict:
    clean = {}
    if not isinstance(raw, dict):
        return clean
    for key, (kind, low, high) in _OPTION_SPECS.items():
        value = raw.get(key)
        if value is None or value == "":
            continue
        try:
            number = int(value) if kind == "int" else float(value)
        except (TypeError, ValueError):
            continue
        if number != number:  # NaN
            continue
        clean[key] = max(low, min(high, number))
    return clean


def sanitize_messages(raw) -> list:
    """Оставляет только user/assistant, обрезает по длине, хранит хвост."""
    if not isinstance(raw, list):
        return []
    messages = []
    for item in raw[-MAX_MESSAGES:]:
        if not isinstance(item, dict):
            continue
        role = item.get("role")
        if role not in ("user", "assistant"):
            continue
        content = item.get("content")
        if not isinstance(content, str):
            continue
        content = content.strip()
        if not content:
            continue
        messages.append({"role": role, "content": content[:MAX_MESSAGE_CHARS]})

    total = 0
    tail = []
    for message in reversed(messages):
        total += len(message["content"])
        if total > MAX_TOTAL_CHARS:
            break
        tail.append(message)
    return list(reversed(tail))


# -------------------------------- страницы ---------------------------------

@app.route("/")
def index():
    return render_template("index.html")


@app.after_request
def add_security_headers(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


@app.errorhandler(413)
def too_large(_err):
    return jsonify({"ok": False, "error": "Запрос слишком большой",
                    "hint": "Сократите историю сообщений"}), 413


@app.errorhandler(404)
def not_found(_err):
    if request.path.startswith("/api/"):
        return jsonify({"ok": False, "error": "not found"}), 404
    return jsonify({"ok": False, "error": "not found"}), 404


# ------------------------------- API: статус --------------------------------

@app.route("/api/health")
def health():
    """Проверка доступности Ollama."""
    payload = {"ok": False, "host": OLLAMA_HOST, "version": None,
               "app": APP_VERSION, "models": 0}
    try:
        resp = requests.get(_ollama_url("/api/version"), timeout=(2, 3))
        resp.raise_for_status()
        payload["version"] = resp.json().get("version", "?")
        payload["ok"] = True
        try:
            payload["models"] = len(fetch_models())
        except OllamaError:
            payload["models"] = 0
    except Exception:  # noqa: BLE001 - статус не должен падать
        payload["ok"] = False
    return jsonify(payload)


@app.route("/api/models")
def models():
    """Список установленных моделей Ollama (прокси /api/tags)."""
    try:
        items = fetch_models(force=request.args.get("force") == "1")
        return jsonify({"ok": True, "models": items})
    except OllamaError as exc:
        return jsonify({"ok": False, "models": [], "error": exc.message,
                        "hint": exc.hint, "code": exc.code})


# ---------------------------------------------------------------------------
#  Потоковое чтение Ollama: отдельный поток + очередь.
#  Так сервер может слать keep-alive, не буферизуя ответ модели,
#  и корректно закрывать upstream, когда вкладка закрыта.
# ---------------------------------------------------------------------------

class OllamaChatStream:
    def __init__(self, body: dict, timeout=(5, 900)):
        self.body = body
        self.timeout = timeout
        self.queue: queue.Queue = queue.Queue()
        self.thread = threading.Thread(target=self._run, name="ollama-stream", daemon=True)
        self._closed = threading.Event()
        self.done = threading.Event()
        self.resp = None

    def start(self) -> "OllamaChatStream":
        self.thread.start()
        return self

    def close(self) -> None:
        self._closed.set()
        # закрываем upstream сразу: поток чтения разблокируется,
        # даже если модель в этот момент «молчит»
        resp = self.resp
        if resp is not None:
            try:
                resp.close()
            except Exception:  # noqa: BLE001
                pass

    def _emit(self, kind: str, payload=None) -> bool:
        if self._closed.is_set():
            return False
        self.queue.put((kind, payload))
        return True

    def _run(self) -> None:
        resp = None
        try:
            resp = requests.post(_ollama_url("/api/chat"), json=self.body,
                                 stream=True, timeout=self.timeout)
            self.resp = resp
            if resp.status_code >= 400:
                resp.raise_for_status()
            for raw in resp.iter_lines(decode_unicode=False):
                if self._closed.is_set():
                    break
                if not raw:
                    continue
                try:
                    chunk = json.loads(raw.decode("utf-8", "replace").strip())
                except ValueError:
                    continue
                message = chunk.get("message") or {}
                content = message.get("content") or ""
                if content:
                    if not self._emit("delta", content):
                        break
                if chunk.get("done"):
                    self._emit("done", _stats_from(chunk))
                    break
        except requests.exceptions.ConnectionError:
            self._emit("error", OllamaError(
                f"Нет связи с Ollama ({OLLAMA_HOST})",
                "Запустите Ollama командой «ollama serve» и попробуйте снова",
                "offline").as_event())
        except requests.exceptions.HTTPError as exc:
            self._emit("error", _http_error(exc, self.body.get("model", "")).as_event())
        except requests.exceptions.ReadTimeout:
            self._emit("error", OllamaError(
                "Ollama не ответила вовремя",
                "Модель могла не загрузиться — попробуйте ещё раз",
                "timeout").as_event())
        except Exception as exc:  # noqa: BLE001
            self._emit("error", {"type": "error", "error": str(exc), "code": "unknown"})
        finally:
            self.resp = None
            if resp is not None:
                try:
                    resp.close()
                except Exception:  # noqa: BLE001
                    pass
            self.queue.put(("end", None))
            self.done.set()


def _stats_from(payload: dict) -> dict:
    def to_ms(key: str) -> float:
        try:
            return round(float(payload.get(key) or 0) / 1e6, 1)
        except (TypeError, ValueError):
            return 0.0

    eval_count = int(payload.get("eval_count") or 0)
    try:
        eval_ns = float(payload.get("eval_duration") or 0)
    except (TypeError, ValueError):
        eval_ns = 0.0
    speed = round(eval_count / (eval_ns / 1e9), 1) if eval_count and eval_ns else 0.0
    return {
        "eval_count": eval_count,
        "prompt_eval_count": int(payload.get("prompt_eval_count") or 0),
        "eval_ms": to_ms("eval_duration"),
        "total_ms": to_ms("total_duration"),
        "load_ms": to_ms("load_duration"),
        "tokens_per_second": speed,
    }


def _sse(obj: dict) -> str:
    return "data: " + json.dumps(obj, ensure_ascii=False) + "\n\n"


# ---------------------------------- API: чат --------------------------------

@app.route("/api/chat", methods=["POST"])
def chat():
    """
    Потоковый чат с Ollama.

    Тело запроса:
      chat_id  — id существующего чата или null (будет создан);
      model    — имя модели (пустое → первая установленная);
      messages — полная история [{role, content}, ...] с новым сообщением user;
      options  — {temperature, top_p, top_k, num_ctx, num_predict, system_prompt}.

    Ответ — поток SSE-событий:
      meta {chat_id, model} → delta {content}… → done {stats} → saved {chat}
      либо error {error, hint, code}.
    """
    payload = request.get_json(silent=True) or {}
    chat_id = payload.get("chat_id")
    if not (isinstance(chat_id, str) and _ID_RE.match(chat_id)):
        chat_id = uuid.uuid4().hex[:12]

    raw_options = payload.get("options") or {}
    system_prompt = ""
    if isinstance(raw_options, dict):
        system_prompt = str(raw_options.get("system_prompt") or "").strip()[:8000]

    messages = sanitize_messages(payload.get("messages"))
    if not messages or messages[-1]["role"] != "user":
        return jsonify({"ok": False, "error": "Нет сообщения пользователя",
                        "code": "bad_request"}), 400

    try:
        model = resolve_model(payload.get("model"))
    except OllamaError as exc:
        return jsonify({"ok": False, "error": exc.message, "hint": exc.hint,
                        "code": exc.code}), 503

    ollama_options = parse_options(raw_options)
    ollama_options.setdefault("temperature", 0.8)

    ollama_messages = list(messages)
    if system_prompt:
        ollama_messages = [{"role": "system", "content": system_prompt}] + ollama_messages

    body = {
        "model": model,
        "messages": ollama_messages,
        "stream": True,
        "keep_alive": "30m",
        "options": ollama_options,
    }

    def generate():
        stream = OllamaChatStream(body).start()
        full_text = ""
        stats = None
        error = None
        saved_flag = False

        def persist() -> dict | None:
            nonlocal saved_flag
            if saved_flag or not full_text:
                return None
            saved_flag = True
            try:
                return persist_exchange(chat_id, messages, full_text, model, stats)
            except Exception as exc:  # noqa: BLE001
                log.warning("failed to save chat %s: %s", chat_id, exc)
                return None

        try:
            yield _sse({"type": "meta", "chat_id": chat_id, "model": model})

            last_ping = time.monotonic()
            while True:
                try:
                    kind, item = stream.queue.get(timeout=0.5)
                except queue.Empty:
                    if not stream.thread.is_alive():
                        break
                    if time.monotonic() - last_ping >= STREAM_KEEPALIVE_SEC:
                        last_ping = time.monotonic()
                        yield ": ping\n\n"      # SSE-комментарий: не ломает парсер
                    continue

                if kind == "delta":
                    full_text += item
                    yield _sse({"type": "delta", "content": item})
                elif kind == "done":
                    stats = item
                elif kind == "error":
                    error = item
                elif kind == "end":
                    break

            if error:
                yield _sse(error)
            else:
                yield _sse({"type": "done", "stats": stats, "model": model})

            saved = persist()
            if saved:
                yield _sse({"type": "saved", "chat": {
                    "id": saved["id"], "title": saved["title"],
                    "message_count": saved["message_count"]}})
        except GeneratorExit:
            # вкладку закрыли или нажали «Стоп» — досохраняем то, что успело прийти
            log.info("client disconnected, chat %s (%d chars)", chat_id, len(full_text))
            persist()
            raise
        finally:
            stream.close()

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


# --------------------------- API: генератор идей ----------------------------

TOPICS = {
    "ru": ["код и отладка", "тексты и редактура", "учёба и объяснения",
           "идеи и планы", "данные и таблицы", "работа и продуктивность"],
    "en": ["code and debugging", "writing and editing", "learning and explaining",
           "ideas and plans", "data and spreadsheets", "work and productivity"],
}

FALLBACK_IDEAS = {
    "ru": [
        "Объясни простыми словами, как работает трансформер, с примером",
        "Напиши функцию на Python, которая чистит текст от лишних пробелов",
        "Составь план статьи «Кубань — жемчужина юга России»",
        "Придумай 5 идей для чат-бота поддержки интернет-магазина",
        "Сравни REST и GraphQL в таблице: плюсы, минусы, когда что выбрать",
        "Проверь этот текст на ошибки и объясни правки: …",
        "Сделай SQL-запрос: топ-10 клиентов по выручке за квартал",
        "Объясни разницу между процессом и потоком на бытовом примере",
    ],
    "en": [
        "Explain how transformers work in simple words, with an example",
        "Write a Python function that cleans up extra whitespace in text",
        "Draft an article outline: “Kuban — the pearl of southern Russia”",
        "Suggest 5 ideas for an e-commerce support chatbot",
        "Compare REST and GraphQL in a table: pros, cons, when to use which",
        "Proofread this text and explain each correction: …",
        "Write a SQL query: top 10 customers by quarterly revenue",
        "Explain the difference between a process and a thread with an analogy",
    ],
}

SUGGEST_SYSTEM = (
    "Ты — генератор коротких формулировок для чат-ассистента. "
    "Отвечаешь только списком строк: без нумерации, кавычек, markdown и пояснений."
)

SUGGEST_LIMITS = {"ideas": (4, 12, 110), "expand": (3, 6, 320)}


def _clean_items(text: str, limit: int, min_len: int = 8, max_len: int = 200) -> list:
    """Достаёт пункты из ответа модели: JSON-массив, строки, маркированный список."""
    text = str(text or "").strip()
    if not text:
        return []

    candidates = []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                candidates = [str(x) for x in parsed]
        except ValueError:
            candidates = []

    if not candidates:
        for line in text.splitlines():
            line = line.strip()
            if not line:
                continue
            line = re.sub(r"^[\s>*•·]+", "", line)
            line = re.sub(r"^\d{1,2}\s*[.)]\s*", "", line)
            line = re.sub(r"^[-–—]\s*", "", line)
            line = line.strip().strip('«»""\'\'`').strip()
            if line:
                candidates.append(line)

    result, seen = [], set()
    for item in candidates:
        item = re.sub(r"\s+", " ", item).strip().strip('«»""\'\'`').strip()
        item = re.sub(r"\*\*(.+?)\*\*", r"\1", item)
        if len(item) < min_len or len(item) > max_len:
            continue
        key = item.casefold()
        if key in seen:
            continue
        seen.add(key)
        result.append(item)
        if len(result) >= limit:
            break
    return result


def _suggest_prompt(mode: str, text: str, lang: str, topic: str, count: int) -> str:
    if lang == "en":
        if mode == "expand":
            return (
                f"The user's draft request: «{text}»\n\n"
                f"Rewrite it into {count} variants, one per line:\n"
                "1) a short and precise request;\n"
                "2) a detailed request with context and the desired answer format;\n"
                "3) a creative, unexpected angle.\n"
                "No numbering, no quotes, no explanations — just the variants."
            )
        return (
            f"Topic: {topic}.\n"
            f"Invent {count} different short requests a user could send to a local AI model.\n"
            "Each line: 25–80 characters, concrete, no filler, no numbering or quotes."
        )

    if mode == "expand":
        return (
            f"Черновик запроса пользователя: «{text}»\n\n"
            f"Перепиши его в {count} варианта, по одному в строке:\n"
            "1) короткий и точный запрос;\n"
            "2) подробный запрос с контекстом и желаемым форматом ответа;\n"
            "3) нестандартный, творческий поворот.\n"
            "Без нумерации, кавычек и пояснений — только сами варианты."
        )
    return (
        f"Тема: {topic}.\n"
        f"Придумай {count} разных коротких запроса, которые пользователь мог бы отправить "
        "локальной ИИ-модели.\nКаждая строка: 25–80 символов, конкретно и по делу, "
        "без воды, без нумерации и кавычек."
    )


@app.route("/api/suggest", methods=["POST"])
def suggest():
    """
    Генератор идей и формулировок на локальной модели.

    mode = "ideas"  → 4 стартовых запроса к чату;
    mode = "expand" → 3 переписанных варианта черновика из text.
    """
    payload = request.get_json(silent=True) or {}
    mode = "expand" if str(payload.get("mode")) == "expand" else "ideas"
    lang = "en" if str(payload.get("lang")).lower().startswith("en") else "ru"
    count, min_len, max_len = SUGGEST_LIMITS[mode]

    draft = re.sub(r"\s+", " ", str(payload.get("text") or "")).strip()[:1200]
    if mode == "expand" and len(draft) < 3:
        return jsonify({"ok": False, "items": [], "error": "Пустой черновик",
                        "hint": "Напишите пару слов в поле ввода"}), 400

    topic = re.sub(r"[^\w\s,&/-]", "", str(payload.get("topic") or ""))[:60].strip()
    if not topic:
        topic = random.choice(TOPICS[lang])

    try:
        model = resolve_model(payload.get("model"))
        body = {
            "model": model,
            "messages": [
                {"role": "system", "content": SUGGEST_SYSTEM},
                {"role": "user", "content": _suggest_prompt(mode, draft, lang, topic, count)},
            ],
            "stream": False,
            "keep_alive": "30m",
            "options": {"temperature": 0.95, "top_p": 0.92, "num_predict": 320,
                        "num_ctx": 2048},
        }
        resp = requests.post(_ollama_url("/api/chat"), json=body, timeout=(5, 120))
        resp.raise_for_status()
        content = (resp.json().get("message") or {}).get("content") or ""
        items = _clean_items(content, count, min_len, max_len)
        if not items:
            raise OllamaError("Модель вернула пустой ответ",
                              "Попробуйте другую модель или повторите запрос",
                              "empty_answer")
        return jsonify({"ok": True, "mode": mode, "items": items,
                        "model": model, "topic": topic, "source": "model"})
    except (OllamaError, requests.exceptions.RequestException) as exc:
        if isinstance(exc, requests.exceptions.HTTPError):
            err = _http_error(exc, str(payload.get("model") or ""))
        elif isinstance(exc, OllamaError):
            err = exc
        else:
            err = OllamaError(f"Нет связи с Ollama ({OLLAMA_HOST})",
                              "Запустите Ollama: «ollama serve»", "offline")
        log.warning("suggest failed: %s", err.message)
        fallback = random.sample(FALLBACK_IDEAS[lang], count) if mode == "ideas" else []
        return jsonify({"ok": False, "mode": mode, "items": fallback,
                        "error": err.message, "hint": err.hint, "code": err.code,
                        "source": "fallback", "topic": topic})
    except Exception as exc:  # noqa: BLE001
        log.exception("suggest crashed")
        return jsonify({"ok": False, "mode": mode, "items": [],
                        "error": str(exc), "code": "unknown"})


# ------------------------------ API: история чатов ---------------------------

@app.route("/api/chats")
def chats_list():
    """Список чатов (свежие сверху), с необязательным поиском ?q=."""
    return jsonify({"chats": list_chats(request.args.get("q", ""))})


@app.route("/api/chats/<chat_id>")
def chat_get(chat_id):
    data = load_chat(chat_id)
    if not data:
        return jsonify({"ok": False, "error": "chat not found"}), 404
    return jsonify(data)


@app.route("/api/chats/<chat_id>", methods=["DELETE"])
def chat_delete(chat_id):
    try:
        path = _chat_path(chat_id)
    except ValueError:
        return jsonify({"ok": False, "error": "bad chat id"}), 400
    with _STORE_LOCK:
        if path.exists():
            try:
                path.unlink()
            except OSError as exc:
                return jsonify({"ok": False, "error": str(exc)}), 500
    return jsonify({"ok": True})


@app.route("/api/chats/<chat_id>/rename", methods=["POST"])
def chat_rename(chat_id):
    data = load_chat(chat_id)
    if not data:
        return jsonify({"ok": False, "error": "chat not found"}), 404
    payload = request.get_json(silent=True) or {}
    title = re.sub(r"\s+", " ", str(payload.get("title") or "")).strip()
    if not title:
        return jsonify({"ok": False, "error": "empty title"}), 400
    data["title"] = title[:120]
    data["updated_at"] = time.time()
    _atomic_write(_chat_path(chat_id), data)
    return jsonify({"ok": True, "title": data["title"]})


# ----------------------------------- main -----------------------------------

if __name__ == "__main__":
    print(START_BANNER)
    print(f"  {APP_NAME} v{APP_VERSION}  →  http://{HOST}:{PORT}")
    print(f"  Ollama: {OLLAMA_HOST}  (можно сменить переменной окружения OLLAMA_HOST)")
    print()
    app.run(host=HOST, port=PORT, threaded=True, debug=False, use_reloader=False)
