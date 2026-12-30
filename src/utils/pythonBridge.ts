export const JARVIS_BRIDGE_PYTHON = `"""
Jarvis Local Desktop Bridge (windows-use + ElevenLabs optional)
Run in VS Code terminal inside your pc_agent venv:
  pip install "mistralai>=1.9.11,<2" windows-use python-dotenv
  python jarvis_bridge.py

Your .env file (keep keys private in your local .env, never commit them):
  GOOGLE_API_KEY=your_gemini_key_here
  ELEVENLABS_API_KEY=your_optional_elevenlabs_key_here
"""

import json
import os
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

from dotenv import load_dotenv
from windows_use import Agent, Browser
from windows_use.providers.google import ChatGoogle
from windows_use.providers.groq import ChatGroq

load_dotenv()

google_agent = None
groq_agent = None

if os.getenv("GOOGLE_API_KEY", "").strip():
    google_agent = Agent(llm=ChatGoogle(model="gemini-3.5-flash-lite"), browser=Browser.CHROME, use_vision=False)

if os.getenv("GROQ_API_KEY", "").strip():
    groq_agent = Agent(llm=ChatGroq(model="llama-3.3-70b-versatile"), browser=Browser.CHROME, use_vision=False)

task_lock = threading.Lock()


def run_agent_task(task: str) -> str:
    with task_lock:
        errors = []
        if google_agent is not None:
            try:
                return str(google_agent.invoke(task=task))
            except Exception as exc:
                print(f"[Gemini failed, trying Groq fallback] {exc}")
                errors.append(f"Gemini: {exc}")
        if groq_agent is not None:
            try:
                return str(groq_agent.invoke(task=task))
            except Exception as exc:
                errors.append(f"Groq: {exc}")
        if not errors:
            raise RuntimeError("Set GOOGLE_API_KEY or GROQ_API_KEY in your .env file.")
        raise RuntimeError(" | ".join(errors))


class JarvisHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS, GET")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {"ok": True, "model": "gemini-3.5-flash-lite"})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/run":
            self._send_json(404, {"error": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8")
            data = json.loads(raw)
            task = str(data.get("task", "")).strip()
            if not task:
                self._send_json(400, {"error": "Missing task"})
                return
            print(f"\\n[Jarvis] Running task: {task}")
            output = run_agent_task(task)
            self._send_json(200, {"ok": True, "output": output})
        except Exception as exc:
            print(f"[Jarvis Error] {exc}")
            self._send_json(500, {"ok": False, "error": str(exc)})

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    host = "127.0.0.1"
    port = int(os.getenv("JARVIS_BRIDGE_PORT", "8765"))
    print(f"Jarvis bridge listening on http://{host}:{port}/run")
    server = HTTPServer((host, port), JarvisHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\\nStopping Jarvis bridge...")
        server.server_close()
`;

export const JARVIS_ENV_EXAMPLE = `# PRIMARY (Fastest!) — Google AI Studio Gemini API key from aistudio.google.com/apikey:
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
# SECONDARY — Direct NVIDIA NIM Vision + Tool-Calling key from build.nvidia.com (nvapi-...):
NVIDIA_API_KEY=YOUR_NVIDIA_API_KEY
# FALLBACK — OpenRouter API key from openrouter.ai/keys (sk-or-...):
OPENROUTER_API_KEY=YOUR_OPENROUTER_API_KEY
# ElevenLabs voice keys (auto-rotates 1->2->3->4->5->1 when credits run out):
ELEVENLABS_API_KEY=YOUR_ELEVENLABS_API_KEY_1
ELEVENLABS_API_KEY_2=
ELEVENLABS_API_KEY_3=
ELEVENLABS_API_KEY_4=
ELEVENLABS_API_KEY_5=
ELEVENLABS_VOICE_ID=JBFqnCBsd6RMkjVDRZzb
`;

export const JARVIS_DESKTOP_PYTHON = `r"""
Jarvis Desktop Dynamic Island v27.5 — Headroom Context Optimizer (CCR) + Live Task Observer Server (127.0.0.1:8788) + Real-Only Cursor Tracker + Zero-Garble Notepad
Save inside: C:\\Users\\NISHANANDANI\\Downloads\\pc_agent\\jarvis_desktop.py

Run with your short-path venv:
  C:\\jvenv\\Scripts\\python.exe C:\\Users\\NISHANANDANI\\Downloads\\pc_agent\\jarvis_desktop.py

If installing fresh packages inside C:\\jvenv:
  C:\\jvenv\\Scripts\\pip.exe install "mistralai>=1.9.11,<2" windows-use python-dotenv SpeechRecognition PyAudio requests pygame pyttsx3
"""

import json
import os
import re
import sys
from pathlib import Path

os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")
os.environ.setdefault("ANONYMIZED_TELEMETRY", "false")
os.environ.setdefault("POSTHOG_DISABLED", "1")
SCRIPT_DIR = Path(__file__).resolve().parent
ENV_FILE = SCRIPT_DIR / ".env"

# Ultra-fast killable worker path: skip tkinter/pygame/pyttsx3/speech_recognition imports completely!
if __name__ == "__main__" and len(sys.argv) >= 4 and sys.argv[1] == "--run-agent":
    from dotenv import load_dotenv
    from windows_use import Agent, Browser

    def _fast_is_agent_error(result):
        raw_err = getattr(result, "error", None)
        if raw_err:
            return True, str(raw_err)
        raw_content = getattr(result, "content", None)
        probe = str(raw_content if raw_content is not None else (result or "")).strip()
        if not probe:
            return True, "empty agent response"
        low = probe.lower()
        err_markers = (
            "error code: 503",
            "error code: 502",
            "error code: 500",
            "error code: 429",
            "error code: 401",
            "error code: 404",
            "error code: 410",
            "content safety screening",
            "exhausted retries",
            "attempts exhausted",
            "provider returned error",
            "failed to get response",
            "resource_exhausted",
            "'nonetype' object is not subscriptable",
            "rate limit exceeded",
        )
        if any(m in low for m in err_markers):
            return True, probe[:220]
        return False, ""

    def _fast_clean_reply(result) -> str:
        raw = ""
        if hasattr(result, "content") and result.content:
            raw = str(result.content)
        elif hasattr(result, "error") and result.error:
            raw = f"Kuch issue aaya — {result.error}"
        else:
            text = str(result or "").strip()
            m_dq = re.search(r'content="((?:\\\\.|[^"\\\\])*)"', text, flags=re.DOTALL)
            m_sq = re.search(r"content='((?:\\\\.|[^'\\\\])*)'", text, flags=re.DOTALL)
            raw = m_dq.group(1) if m_dq else (m_sq.group(1) if m_sq else re.sub(r"^AgentResult\\s*\\(|\\)$", "", text).strip())
            raw = raw.replace("\\\\n", " ").replace("\\\\'", "'").replace('\\\\"', '"').replace("\\\\t", " ")
        cleaned = re.sub(r"\\*{1,3}|__|\`+", "", raw or "")
        cleaned = re.sub(r"^#+\\s*", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"\\s+", " ", cleaned).strip()
        if not cleaned:
            return "Ji Sir, kaam ho gaya."
        if not re.search(r"\\b(?:sir|boss)\\b", cleaned, re.IGNORECASE):
            lead = cleaned[0].lower() + cleaned[1:] if len(cleaned) > 1 and cleaned[0].isupper() and cleaned[1].islower() else cleaned
            cleaned = f"Sir, {lead}"
        return cleaned

    def _safe_llm_init(cls, **kwargs):
        """Only pass explicitly declared kwargs (NEVER request_timeout into Completions.create()!)."""
        try:
            import inspect as _insp
            params = _insp.signature(cls.__init__).parameters
            if "max_retries" in params and "max_retries" not in kwargs:
                kwargs["max_retries"] = 0
        except Exception:
            pass
        return cls(**kwargs)

    def _make_nvidia_llm(model_name: str, api_key: str):
        try:
            from windows_use.providers.openai import ChatOpenAI
            return _safe_llm_init(ChatOpenAI, model=model_name, api_key=api_key, base_url="https://integrate.api.nvidia.com/v1")
        except Exception:
            pass
        try:
            from windows_use.providers.nvidia import ChatNvidia
            return _safe_llm_init(ChatNvidia, model=model_name, api_key=api_key)
        except Exception:
            pass
        raise RuntimeError("No NVIDIA-compatible LLM provider found in windows-use.")

    def _make_openrouter_llm(model_name: str, api_key: str):
        try:
            from windows_use.providers.openai import ChatOpenAI
            return _safe_llm_init(ChatOpenAI, model=model_name, api_key=api_key, base_url="https://openrouter.ai/api/v1")
        except Exception:
            pass
        for _mod_name in ("windows_use.providers.open_router", "windows_use.providers.openrouter"):
            try:
                _m = __import__(_mod_name, fromlist=["ChatOpenRouter"])
                return _safe_llm_init(_m.ChatOpenRouter, model=model_name, api_key=api_key)
            except Exception:
                pass
        raise RuntimeError("No OpenRouter-compatible LLM provider found in windows-use.")

    def _make_gemini_llm(model_name: str, api_key: str):
        try:
            from windows_use.providers.openai import ChatOpenAI
            return _safe_llm_init(ChatOpenAI, model=model_name, api_key=api_key, base_url="https://generativelanguage.googleapis.com/v1beta/openai/")
        except Exception:
            pass
        try:
            from windows_use.providers.google import ChatGoogle
            return _safe_llm_init(ChatGoogle, model=model_name, api_key=api_key)
        except Exception:
            pass
        raise RuntimeError("No Gemini-compatible LLM provider found in windows-use.")

    _OR_DEFAULTS = [
        "google/gemma-4-31b-it:free",
        "openrouter/free",
        "google/gemma-4-26b-a4b-it:free",
        "nvidia/nemotron-3.5-super-vl:free",
    ]
    _task_path, _res_path = sys.argv[2], sys.argv[3]
    try:
        import time as _t
        _payload = json.loads(Path(_task_path).read_text(encoding="utf-8"))
        _prompt = _payload["prompt"]
        _g_model = _payload.get("gemini_model", "gemini-3.5-flash-lite")
        _g_first = bool(_payload.get("gemini_first", True))
        _n_model = _payload.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b")
        _or_model = _payload.get("openrouter_model", "google/gemma-4-31b-it:free")
        _vis = bool(_payload.get("use_vision", False))
        load_dotenv(ENV_FILE, override=True)
        _g_key = os.getenv("GEMINI_API_KEY", "").strip()
        _n_key = os.getenv("NVIDIA_API_KEY", "").strip()
        _or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        _errs = []
        if not _g_key and not _n_key and not _or_key:
            Path(_res_path).write_text(json.dumps({"reply": "Sir, pehle API Keys mein GEMINI_API_KEY, NVIDIA_API_KEY ya OPENROUTER_API_KEY save karein.", "model": "error"}), encoding="utf-8")
            sys.exit(0)

        # STRICT one-shot failover cache: ONLY reuse initial snapshot when previous provider failed with 0 actions!
        # NEVER return a stale snapshot after a Click/Type/Wait inside an active Agent run (prevents AmitAmitAmit loops!).
        _state_cache = {"ts": 0.0, "vis": None, "state": None, "desktop_state": None, "allow_reuse": False}

        def _attach_state_cache(_ag, _use_vis: bool):
            calls = {"n": 0}
            try:
                desk = getattr(_ag, "desktop", None)
                orig = getattr(desk, "get_state", None) if desk is not None else None
                if callable(orig) and not getattr(orig, "_jarvis_cached", False):
                    def _cached_get_state(*a, **kw):
                        now = _t.time()
                        req_vis = bool(kw.get("use_vision", _use_vis))
                        is_first = calls["n"] == 0
                        calls["n"] += 1
                        cached_ds = _state_cache["desktop_state"]
                        cached_st = _state_cache["state"]
                        if (
                            is_first
                            and _state_cache["allow_reuse"]
                            and (cached_ds is not None or cached_st is not None)
                            and _state_cache["vis"] == req_vis
                            and (now - _state_cache["ts"]) < 12.0
                        ):
                            # Consume one-shot cache immediately so every subsequent step captures REAL fresh screen!
                            _state_cache["allow_reuse"] = False
                            try:
                                desk.desktop_state = cached_ds if cached_ds is not None else cached_st
                            except Exception:
                                pass
                            if getattr(desk, "desktop_state", None) is not None:
                                print(f"[Cache] Reusing initial snapshot ONCE on failover (0s screenshot, vis={req_vis})!", flush=True)
                                return cached_st if cached_st is not None else cached_ds
                        # Always capture REAL fresh UI state for every active step!
                        st = orig(*a, **kw)
                        ds = getattr(desk, "desktop_state", None)
                        if is_first and (ds is not None or st is not None):
                            _state_cache["ts"] = _t.time()
                            _state_cache["vis"] = req_vis
                            _state_cache["state"] = st
                            _state_cache["desktop_state"] = ds if ds is not None else st
                            _state_cache["allow_reuse"] = False
                        elif not is_first:
                            # Actions already modified the screen — invalidate failover cache completely!
                            _state_cache["allow_reuse"] = False
                            _state_cache["state"] = None
                            _state_cache["desktop_state"] = None
                        return st
                    _cached_get_state._jarvis_cached = True
                    desk.get_state = _cached_get_state
            except Exception:
                pass
            return calls

        # Build round-robin ring: Gemini -> OpenRouter -> NVIDIA (repeats 2 full cycles!)
        _dead = set()
        _ring = []
        if _g_key and _g_first:
            _ring.append(("gemini", _g_model, _g_key))
        if _or_key:
            _or_cands = [_or_model] + [m for m in _OR_DEFAULTS if m != _or_model]
            _ring.append(("openrouter", _or_cands[0], _or_key))
            if len(_or_cands) > 1:
                _ring.append(("openrouter", _or_cands[1], _or_key))
        if _n_key:
            _ring.append(("nvidia", _n_model, _n_key))
        if _g_key and not _g_first:
            _ring.append(("gemini", _g_model, _g_key))

        for _round in (1, 2):
            if _round == 2:
                _live = [x for x in _ring if f"{x[0]}:{x[1]}" not in _dead]
                if not _live:
                    break
                print("[Round 2/2] Transient error — retrying Gemini -> OpenRouter -> NVIDIA...", flush=True)
                _t.sleep(1.2)
            for _prov, _mdl, _key in _ring:
                _pid = f"{_prov}:{_mdl}"
                if _pid in _dead:
                    continue
                _label = "Gemini" if _prov == "gemini" else ("OpenRouter" if _prov == "openrouter" else "NVIDIA")
                _vis_plan = (_vis, False) if _vis else (False,)
                for _try_vis in _vis_plan:
                    _t0 = _t.time()
                    _calls_ref = {"n": 0}
                    print(f"[Round {_round}/2] Trying {_label} ({_mdl.split('/')[-1]}, vis={_try_vis})...", flush=True)
                    try:
                        if _prov == "gemini":
                            _llm = _make_gemini_llm(_mdl, _key)
                        elif _prov == "nvidia":
                            _llm = _make_nvidia_llm(_mdl, _key)
                        else:
                            _llm = _make_openrouter_llm(_mdl, _key)
                        _ag = Agent(llm=_llm, browser=Browser.CHROME, use_vision=_try_vis)
                        _calls_ref = _attach_state_cache(_ag, _try_vis)
                        _raw_res = _ag.invoke(task=_prompt)
                        _is_err, _err_msg = _fast_is_agent_error(_raw_res)
                        if _is_err:
                            raise RuntimeError(_err_msg)
                        _ping_ms = int((_t.time() - _t0) * 1000)
                        print(f"[Ping] {_label} OK in {_ping_ms}ms", flush=True)
                        _rep = _fast_clean_reply(_raw_res)
                        Path(_res_path).write_text(json.dumps({"reply": _rep, "model": f"agent-{_prov}", "ping_ms": _ping_ms, "round": _round}), encoding="utf-8")
                        sys.exit(0)
                    except Exception as _exc:
                        # Allow ONE immediate reuse ONLY if this provider failed before doing a 2nd capture (no tool ran!)
                        if _calls_ref.get("n", 0) <= 1 and _state_cache["desktop_state"] is not None:
                            _state_cache["allow_reuse"] = True
                        _es = str(_exc)
                        _ping_ms = int((_t.time() - _t0) * 1000)
                        print(f"[Worker {_label} R{_round} failed {_ping_ms}ms ({_mdl.split('/')[-1]})] {_es[:160]}", flush=True)
                        _errs.append(f"{_label} R{_round}: {_es[:60]}")
                        _low = _es.lower()
                        # Permanently skip bad auth / removed models / exhausted daily quotas for this task
                        if any(tok in _low for tok in ("401", "api_key_invalid", "invalid api key", "unauthorized", "404", "per day")):
                            _dead.add(_pid)
                            break
                        if _try_vis and any(tok in _low for tok in ("image", "vision", "multimodal", "content", "safety", "screening", "503", "temporarily unavailable", "exhausted")):
                            print(f"[DIAG] {_label} vision failed — retrying same round text-only!", flush=True)
                            continue
                        break

        _msg = "Sir, yeh kaam abhi nahi ho paya — 2 baar Gemini → OpenRouter → NVIDIA round-robin try kiya, par API/loop issue aa raha hai."
        if _errs:
            _msg += f" ({' | '.join(_errs[-3:])[:110]})"
        Path(_res_path).write_text(json.dumps({"reply": _msg, "model": "error"}), encoding="utf-8")
    except Exception as _exc:
        Path(_res_path).write_text(json.dumps({"reply": f"Sir, agent error — {_exc}", "model": "error"}), encoding="utf-8")
    sys.exit(0)

import ctypes
import io
import math
import subprocess
import threading
import time
import tkinter as tk
import uuid
import webbrowser
from datetime import datetime
from tkinter import scrolledtext
from urllib.parse import quote_plus

import pyttsx3
import requests
import speech_recognition as sr
from dotenv import load_dotenv
from windows_use import Agent, Browser

try:
    import pygame
    pygame.mixer.init()
    HAS_PYGAME = True
except Exception:
    HAS_PYGAME = False

SESSIONS_FILE = SCRIPT_DIR / "jarvis_sessions.json"
SETTINGS_FILE = SCRIPT_DIR / "jarvis_settings.json"
LEARNED_FILE = SCRIPT_DIR / "jarvis_learned_skills.json"
EXPORT_FILE = SCRIPT_DIR / "jarvis_chat_export.txt"

# ---------- Self-Learning Day-to-Day Skills & Contact Memory ----------
DEFAULT_LEARNED_DATA = {
    "skills": [
        {
            "id": "whatsapp_message",
            "title": "WhatsApp Message / Text",
            "keywords": ["whatsapp", "text", "message", "msg", "bhej", "reply"],
            "recipe": "Reuse any open WhatsApp Chrome tab (skip Desktop QR login). In search box ALWAYS use clear=True (or Ctrl+A + Backspace) and type contact name ONCE — NEVER repeat typing! Click matching chat, verify header, type message & press Enter (or click Send).",
            "uses": 1,
        },
        {
            "id": "youtube_play",
            "title": "YouTube Search, Play & Skip Ad",
            "keywords": ["youtube", "song", "gaana", "gana", "bhajan", "video", "movie", "skip"],
            "recipe": "Reuse existing YouTube tab unless Sir asks for 'new tab'. Click real video result. If 'Skip' / 'Skip Ad' button shows, click it. If button says 'Pause', video is ALREADY playing — NEVER press Space/K.",
            "uses": 1,
        },
        {
            "id": "gmail_compose",
            "title": "Gmail / Mail Send",
            "keywords": ["mail", "email", "gmail", "mel", "inbox", "compose"],
            "recipe": "Reuse existing Gmail tab or Ctrl+L -> https://mail.google.com. Click Compose, enter recipient, subject and body cleanly, confirm before clicking Send.",
            "uses": 1,
        },
        {
            "id": "paint_draw",
            "title": "MS Paint Drawing",
            "keywords": ["paint", "draw", "circle", "square", "shape", "oval"],
            "recipe": "Switch/launch MS Paint, select shape tool from ribbon, drag smoothly on white canvas. If Vision is OFF, tell Sir honestly when visual confirmation is needed.",
            "uses": 1,
        },
        {
            "id": "notepad_new_file",
            "title": "Notepad New File & Save As Safety",
            "keywords": ["notepad", "file", "code", "game", "save", "sev", "txt", "html", "css", "script"],
            "recipe": "For a BRAND-NEW file, press Ctrl+N first (never overwrite jarvis_desktop.py). NEVER press Ctrl+N when saving/renaming an already-open '*' file! In Save As: press Alt+N, Shortcut('ctrl+a'), Shortcut('backspace'), Type(exact name, clear=False, press_enter=True); click Yes on overwrite popup; verify title no longer starts with '*'.",
            "uses": 1,
        },
    ],
    "contacts": {},
    "notes": [],
}

_LEARNED_LOCK = threading.Lock()
_HTTP_SESSION = requests.Session()  # Keep-alive pooling cuts 150-400ms TLS handshake ping per request!
_ALIAS_STOPWORDS = {
    "person", "friend", "bhai", "boss", "user", "someone", "contact", "sir",
    "him", "her", "them", "that", "this", "dost", "ladka", "ladki", "name",
    "vahan", "wahan", "vaha", "waha", "yahan", "yaha", "karo", "karna",
    "search", "openrouter", "nvidia", "gemini", "youtube", "google", "chrome",
    "whatsapp", "netmirror", "spotify", "windows", "notepad", "chat", "video",
    "song", "gaana", "gana", "kholo", "open", "close", "yaar", "pc", "laptop",
}
_BOGUS_CONTACT_TARGETS = {
    "openrouter", "nvidia", "gemini", "youtube", "google", "chrome",
    "whatsapp", "netmirror", "spotify", "windows", "notepad", "vscode",
}
_SKILL_STOPWORDS = {
    "there", "here", "where", "when", "what", "which", "this", "that", "these", "those",
    "free", "cost", "without", "with", "from", "have", "has", "want", "need", "some",
    "very", "good", "best", "make", "give", "tell", "show", "open", "close", "just",
    "like", "into", "over", "under", "about", "your", "mine", "them", "they", "will",
    "would", "could", "should", "code", "plot", "karo", "karna", "karke", "mera", "mere",
    "bhai", "please", "jarvis", "wala", "nahin", "nahi", "isme", "usme", "yahan", "vahan",
    "wahan", "raha", "rahe", "hota", "hain", "batao", "dikhao", "setup", "also", "then",
    "mein", "tune", "mene", "maine", "iski", "uski", "iske", "uske", "isko", "usko",
    "meri", "tera", "teri", "karva", "karwa", "sakun", "sake", "dekar", "deko", "likho",
    "likhkar", "banao", "bana", "naya", "nayi", "page", "wale", "wali", "sahi", "abhi",
    "sirf", "seen", "scene", "prompt", "second",
}


def load_learned_memory() -> dict:
    with _LEARNED_LOCK:
        base = {
            "skills": [dict(s) for s in DEFAULT_LEARNED_DATA["skills"]],
            "contacts": {},
            "notes": [],
        }
        if LEARNED_FILE.exists():
            try:
                raw = json.loads(LEARNED_FILE.read_text(encoding="utf-8"))
                if isinstance(raw, dict):
                    if isinstance(raw.get("skills"), list) and raw["skills"]:
                        default_np = next((s for s in DEFAULT_LEARNED_DATA["skills"] if s.get("id") == "notepad_new_file"), None)
                        refreshed = []
                        for sk in raw["skills"]:
                            if not isinstance(sk, dict):
                                continue
                            kws_l = {str(k).lower() for k in (sk.get("keywords") or [])}
                            rec_l = str(sk.get("recipe", "")).lower()
                            # Auto-prune bogus learned skill from the 'network PC' -> chrome://net-internals mistake
                            if "net-internals" in rec_l or ("chrome" in kws_l and "network" in kws_l):
                                continue
                            # Auto-prune junk filler-only skills (e.g. ['there', 'free', 'cost'])
                            if sk.get("id") not in {s.get("id") for s in DEFAULT_LEARNED_DATA["skills"]}:
                                meaningful = [k for k in kws_l if len(k) >= 4 and k not in _SKILL_STOPWORDS]
                                if not meaningful:
                                    continue
                            if sk.get("id") == "notepad_new_file" and default_np and "NEVER press Ctrl+N when saving" not in str(sk.get("recipe", "")):
                                refreshed.append(dict(default_np))
                            else:
                                refreshed.append(sk)
                        base["skills"] = refreshed
                    if isinstance(raw.get("contacts"), dict):
                        base["contacts"] = {
                            str(k): str(v)
                            for k, v in raw["contacts"].items()
                            if str(k).strip().lower() not in _ALIAS_STOPWORDS
                            and str(v).strip().lower() not in _BOGUS_CONTACT_TARGETS
                        }
                    if isinstance(raw.get("notes"), list):
                        base["notes"] = [str(n)[:180] for n in raw["notes"][-30:] if str(n).strip()]
            except Exception:
                pass
        return base


def save_learned_memory(data: dict):
    with _LEARNED_LOCK:
        try:
            LEARNED_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        except Exception:
            pass


def add_user_learned_note(note: str) -> str:
    cleaned = re.sub(r"\\s+", " ", (note or "").strip())[:180]
    if not cleaned:
        return ""
    data = load_learned_memory()
    if cleaned.lower() not in [n.lower() for n in data.get("notes", [])]:
        data.setdefault("notes", []).append(cleaned)
        data["notes"] = data["notes"][-30:]
        save_learned_memory(data)
    return cleaned


def get_relevant_learned_hints(cmd: str) -> str:
    """Inject only compact matched contact aliases, learned workflows, and user habits (<90 tokens)."""
    low = (cmd or "").lower()
    data = load_learned_memory()
    parts = []
    # 1) Contact alias matches (e.g. "prasoon" -> "Prasun Singh")
    for alias, real_name in (data.get("contacts") or {}).items():
        if alias and real_name and re.search(rf"\\b{re.escape(alias.lower())}\\b", low):
            parts.append(f"Contact alias learned: '{alias}' usually means '{real_name}' on WhatsApp.")
    # 2) Top 2 matching workflow skills
    scored = []
    for sk in data.get("skills") or []:
        kws = [str(k).lower() for k in (sk.get("keywords") or [])]
        hits = sum(1 for k in kws if k and k in low)
        if hits > 0:
            scored.append((hits, int(sk.get("uses", 0)), sk))
    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    for _h, _u, sk in scored[:2]:
        rec = str(sk.get("recipe") or "").strip()
        if rec:
            parts.append(f"Learned [{sk.get('title', 'skill')}]: {rec[:220]}")
    # 3) Relevant user-taught preferences
    for note in reversed(data.get("notes") or []):
        n_words = [w for w in re.findall(r"[a-z0-9]+", note.lower()) if len(w) >= 4]
        if any(w in low for w in n_words):
            parts.append(f"Sir's preference: {note}")
            if len(parts) >= 4:
                break
    return "\\n".join(parts)


def record_learned_skill(cmd: str, reply: str, tool_trace: list):
    """Auto-learn WhatsApp contact aliases & day-to-day workflow recipes from real successful agent runs."""
    low = (cmd or "").lower()
    rep = (reply or "").strip()
    if not low or not tool_trace:
        return
    data = load_learned_memory()
    changed = False
    # 1) Auto-learn WhatsApp contact alias corrections (e.g. "Prasoon" -> "Prasun Singh")
    if "whatsapp" in low or any(w in low for w in ("text", "message", "msg", "bhej")):
        m_asked = re.search(
            r"(?:whatsapp\\s+(?:par|per|pe|mein)?\\s*(?:search\\s+kar\\w*\\s+)?|search\\s+(?:kar\\w*\\s+)?|text\\s+|msg\\s+|message\\s+)([a-z][a-z ]{2,22}?)\\s+(?:ko|to|naam|search|pe|per|par|aur)",
            low,
        )
        m_sent = re.search(
            r"(?:bhej\\s+diya[^\\n]{0,25}?to\\s+|message\\s+to\\s+|chat\\s+with\\s+|sent\\s+to\\s+|opened\\s+|to\\s+)([A-Z][a-zA-Z]+(?:\\s+[A-Z][a-zA-Z]+)?)",
            rep + " " + " ".join(tool_trace[-8:]),
        )
        if m_asked and m_sent:
            alias = re.sub(r"\\b(?:whatsapp|chrome|search|karo|bhai|ek|kam|naam|ko)\\b", "", m_asked.group(1)).strip().lower()
            real = m_sent.group(1).strip()
            if (
                3 <= len(alias) <= 18
                and alias not in _ALIAS_STOPWORDS
                and real.lower() not in _BOGUS_CONTACT_TARGETS
                and len(real) >= 3
                and alias != real.lower()
            ):
                if data.setdefault("contacts", {}).get(alias) != real:
                    data["contacts"][alias] = real
                    changed = True
                    print(f"[Learned] Saved contact alias: '{alias}' -> '{real}'", flush=True)
    # 2) Bump hit count on matched skill OR save new recurring day-to-day workflow!
    matched = False
    for sk in data.get("skills") or []:
        if any(k in low for k in (sk.get("keywords") or [])):
            sk["uses"] = int(sk.get("uses", 0)) + 1
            matched = True
            changed = True
    if not matched and len(tool_trace) >= 2:
        words = [w for w in re.findall(r"[a-z]{4,}", low) if w not in _SKILL_STOPWORDS]
        kws = list(dict.fromkeys(words))[:4]
        steps = [t.strip()[:65] for t in tool_trace if "Tool Call:" not in t][:4]
        if len(kws) >= 2 and steps:
            data.setdefault("skills", []).append({
                "id": uuid.uuid4().hex[:6],
                "title": " ".join(kws[:3]).title(),
                "keywords": kws,
                "recipe": " -> ".join(steps)[:220],
                "uses": 1,
            })
            data["skills"] = data["skills"][-24:]
            changed = True
            print(f"[Learned] Saved new workflow skill: {kws[:3]}", flush=True)
    if changed:
        save_learned_memory(data)


# ---------- Smart Provider Cooldowns, Clean Errors & Live API Health Probe ----------
_PROVIDER_COOLDOWNS = {}
_COOLDOWN_LOCK = threading.Lock()


def _is_cooled_down(key: str) -> bool:
    with _COOLDOWN_LOCK:
        return time.time() < float(_PROVIDER_COOLDOWNS.get(key, 0.0) or 0.0)


def _set_cooldown(key: str, seconds: float, reason: str = ""):
    with _COOLDOWN_LOCK:
        _PROVIDER_COOLDOWNS[key] = time.time() + max(5.0, float(seconds))
    if reason:
        print(f"[Cooldown] {key} paused {int(seconds)}s ({reason})", flush=True)


def _clear_all_cooldowns():
    with _COOLDOWN_LOCK:
        _PROVIDER_COOLDOWNS.clear()


def _friendly_api_error(raw: str) -> str:
    txt = str(raw or "").strip()
    low = txt.lower()
    if "resource_exhausted" in low or "per day" in low or "requests per day" in low:
        return "Daily free quota khatam (429 RESOURCE_EXHAUSTED) — reset hone tak dusra provider try karein ya API Keys mein nayi key lagayein."
    if "429" in low or "rate limit" in low:
        return "API rate limit (429) hit hui — free shared limit full hai, thodi der baad try karein."
    if "content safety screening" in low:
        return "NVIDIA image safety screening abhi down (503) hai — Vision off karke text-only mode mein chalayein."
    if "503" in low or "temporarily unavailable" in low:
        return "Provider server abhi busy/down (503) hai — thodi der baad retry karein."
    if "404" in low or "not found" in low:
        return "Selected model ID available nahi (404) — Model Selector se gemini-3.5-flash-lite ya gemini-3.6-flash chunein."
    if "401" in low or "unauthorized" in low or "invalid api key" in low:
        return "API key invalid/expired (401) hai — API Keys menu mein key verify karein."
    if "timed out" in low or "timeout" in low:
        return "Server response timeout ho gaya — slow network ya overloaded free endpoint."
    clean = re.sub(r"\\{.*\\}", "", txt)
    clean = re.sub(r"\\s+", " ", clean).strip()
    return clean[:120] or "Temporary API error."


def probe_api_health(
    gemini_model: str = "gemini-3.5-flash-lite",
    nvidia_model: str = "nvidia/nemotron-3.5-super-vl-120b-a12b",
    openrouter_model: str = "google/gemma-4-31b-it:free",
) -> list:
    """Quickly test Gemini, NVIDIA NIM, and OpenRouter keys & return [(label, status_str, ok)]."""
    load_dotenv(ENV_FILE, override=True)
    checks = [
        ("Gemini", os.getenv("GEMINI_API_KEY", "").strip(), "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", gemini_model, {}),
        ("NVIDIA", os.getenv("NVIDIA_API_KEY", "").strip(), "https://integrate.api.nvidia.com/v1/chat/completions", nvidia_model, {}),
        ("OpenRouter", os.getenv("OPENROUTER_API_KEY", "").strip(), "https://openrouter.ai/api/v1/chat/completions", openrouter_model, {"HTTP-Referer": "https://jarvis-desktop.local", "X-Title": "Jarvis"}),
    ]
    out = []
    for name, key, url, model, extra_hdr in checks:
        if not key:
            out.append((name, "No Key", False))
            continue
        t0 = time.time()
        try:
            r = _HTTP_SESSION.post(
                url,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}", **extra_hdr},
                json={"model": model, "messages": [{"role": "user", "content": "ping"}], "max_tokens": 5},
                timeout=8,
            )
            ms = int((time.time() - t0) * 1000)
            if r.ok:
                out.append((name, f"OK {ms}ms", True))
            else:
                tag = "QUOTA" if (r.status_code == 429 and "day" in (r.text or "").lower()) else str(r.status_code)
                out.append((name, f"{tag} ({ms}ms)", False))
        except Exception:
            out.append((name, "Timeout", False))
    return out


def _get_open_window_titles() -> list:
    """Fast 2ms Win32 EnumWindows scan for smart tab reuse (zero screenshots!)."""
    if os.name != "nt":
        return []
    titles = []
    try:
        user32 = ctypes.windll.user32
        WNDENUMPROC = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)

        def _cb(hwnd, _lp):
            if user32.IsWindowVisible(hwnd):
                ln = user32.GetWindowTextLengthW(hwnd)
                if ln > 0:
                    buf = ctypes.create_unicode_buffer(ln + 1)
                    user32.GetWindowTextW(hwnd, buf, ln + 1)
                    v = buf.value.strip()
                    if v:
                        titles.append(v)
            return True

        user32.EnumWindows(WNDENUMPROC(_cb), 0)
    except Exception:
        pass
    return titles


def _has_open_chrome_site(site_kw: str) -> bool:
    kw = (site_kw or "").lower().strip()
    if not kw:
        return False
    for title in _get_open_window_titles():
        tl = title.lower()
        if ("chrome" in tl or "brave" in tl or "edge" in tl) and kw in tl:
            return True
    return False

load_dotenv(ENV_FILE, override=False)

# Transparent chroma key for true rounded floating windows on Windows
TRANSPARENT_KEY = "#010203"

THEMES = {
    "obsidian": {
        "name": "iPhone Dark Glass",
        "pill_bg": "#0A0C10",
        "bg": "#0E1117",
        "panel": "#141821",
        "panel_alt": "#1D2330",
        "border": "#60A5FA",
        "border_dim": "#2A3242",
        "accent": "#A78BFA",
        "accent_dim": "#4C1D95",
        "text": "#F1F5F9",
        "muted": "#94A3B8",
        "dim": "#64748B",
        "ok": "#34D399",
        "warn": "#FBBF24",
        "danger": "#F87171",
    },
    "holo_cyan": {
        "name": "Midnight Cyan",
        "pill_bg": "#070B12",
        "bg": "#0B111B",
        "panel": "#101927",
        "panel_alt": "#172336",
        "border": "#38BDF8",
        "border_dim": "#1E3A5F",
        "accent": "#22D3EE",
        "accent_dim": "#155E75",
        "text": "#F0F9FF",
        "muted": "#94A3B8",
        "dim": "#64748B",
        "ok": "#34D399",
        "warn": "#FBBF24",
        "danger": "#FB7185",
    },
    "pure_cyan": {
        "name": "Soft Violet Glass",
        "pill_bg": "#0B0A14",
        "bg": "#110F1D",
        "panel": "#181529",
        "panel_alt": "#221E38",
        "border": "#A78BFA",
        "border_dim": "#3B3160",
        "accent": "#38BDF8",
        "accent_dim": "#1E3A8A",
        "text": "#F5F3FF",
        "muted": "#A1A1AA",
        "dim": "#71717A",
        "ok": "#34D399",
        "warn": "#FBBF24",
        "danger": "#FB7185",
    },
}

DEFAULT_SYSTEM_PROMPT = (
    "You are J.A.R.V.I.S., a sharp, warm, natural personal AI assistant. "
    "Address the user respectfully as 'Sir'. "
    "Reply naturally in the user's language (Hinglish or English) — short, friendly, and fresh every time, like ChatGPT Voice. "
    "Keep replies concise (1 to 2 crisp sentences unless Sir asks for details). "
    "Never repeat earlier answers or use markdown stars/code blocks. "
    "NEVER pretend you clicked, forwarded a video, checked Settings, or restarted Windows if no PC tool actually ran; politely ask Sir to repeat it clearly as a command instead."
)

DEFAULT_SETTINGS = {
    "settings_v": 23,
    "theme": "obsidian",
    "gemini_model": "gemini-3.5-flash-lite",
    "gemini_first": True,
    "nvidia_model": "nvidia/nemotron-3.5-super-vl-120b-a12b",
    "openrouter_model": "google/gemma-4-31b-it:free",
    "routing_mode": "auto",  # auto | always_agent | chat_only
    "use_vision": False,     # False = fast UI-tree text-only (skips NVIDIA 503 retries)
    "stt_mode": "google_en_in",  # google_en_in | google_hi_in | faster_whisper | auto_parakeet
    "screen_monitor_enabled": False,
    "hand_gestures_enabled": False,
    "hand_move_cursor": True,
    "hand_show_preview": True,
    "speak_replies": True,
    "live_voice_narration": True,  # Speaks short live Hinglish updates step-by-step while working!
    "show_live_popup": False,      # False = clean desktop (show Live Status Card only when Sir asks!)
    "ai_live_ack": False,          # False = 0-token instant local opening ack (saves 1 LLM call per task!)
    "proj_autoclose_seconds": 9,   # Auto-retract holographic chat beam after idle
    "eleven_key_idx": 0,     # Active ElevenLabs slot (0..4), auto-rotates cyclically
    "mic_pause_seconds": 1.8,
    "mic_max_seconds": 35,
    "advisor_enabled": True,
    "advisor_idle_minutes": 5,
    "advisor_speak": True,
    "strict_wake_word": True,   # Always require saying "Jarvis" before EVERY voice command!
    "wake_session_seconds": 0,  # 0 = strict wake word every turn (no accidental background triggers)
    "memory_turns": 4,          # Compact 4-turn chat memory cuts ~55% input tokens per reply!
    "headroom_enabled": True,   # Headroom context compression + CCR reversible cache before LLM calls
    "headroom_budget_chars": 1000,
    "observer_enabled": True,   # Localhost Task Observer HTTP dashboard (127.0.0.1:8788)
    "observer_port": 8788,
    "auto_collapse_on_agent": True,
    "system_prompt": DEFAULT_SYSTEM_PROMPT,
}

GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-2.5-flash",
]
NVIDIA_MODELS = [
    "nvidia/nemotron-3.5-super-vl-120b-a12b",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
]
OPENROUTER_MODELS = [
    "google/gemma-4-31b-it:free",
    "openrouter/free",
    "google/gemma-4-26b-a4b-it:free",
    "nvidia/nemotron-3.5-super-vl:free",
]

# Hinglish & Indian-English STT normalization learned from real voice logs
STT_REPLACEMENTS = [
    (re.compile(r"\\bdrop\\s+api\\b", re.IGNORECASE), "Groq API"),
    (re.compile(r"\\baccept\\s+grah\\b", re.IGNORECASE), "except Groq"),
    (re.compile(r"\\bgroh\\b", re.IGNORECASE), "Groq"),
    (re.compile(r"\\bsabhi\\s+type\\b", re.IGNORECASE), "sabhi tab"),
    (re.compile(r"\\bsab\\s+type\\b", re.IGNORECASE), "sab tab"),
    (re.compile(r"\\bsare\\s+type\\b", re.IGNORECASE), "saare tab"),
    (re.compile(r"\\bsaare\\s+type\\b", re.IGNORECASE), "saare tab"),
    (re.compile(r"\\bjitne\\s+bhi\\s+type\\b", re.IGNORECASE), "jitne bhi tab"),
    (re.compile(r"\\ball\\s+type\\b", re.IGNORECASE), "all tab"),
    (re.compile(r"\\btap\\s+ko\\s+bhi\\s+band\\b", re.IGNORECASE), "tab ko bhi band"),
    (re.compile(r"\\blaptop\\s+ko\\s+slip\\b", re.IGNORECASE), "laptop ko sleep"),
    (re.compile(r"\\bslip\\s+mode\\b", re.IGNORECASE), "sleep mode"),
    (re.compile(r"\\bslip\\s+kar\\b", re.IGNORECASE), "sleep kar"),
    (re.compile(r"\\bswitch\\s+of\\b", re.IGNORECASE), "switch off"),
    (re.compile(r"^(?:that\\s+is|this\\s+is)\\s+(?=tab\\b|chrome\\b|youtube\\b|whatsapp\\b|capcut\\b|vs\\s*code\\b)", re.IGNORECASE), ""),
    (re.compile(r"^(?:hey\\s+)?punjabi\\s+(?=open\\b|capcut\\b|youtube\\b|chrome\\b|whatsapp\\b|close\\b|band\\b|play\\b|search\\b)", re.IGNORECASE), "Jarvis "),
    (re.compile(r"\\b24\\s+studio\\b", re.IGNORECASE), "OBS Studio"),
    (re.compile(r"\\boffice\\s+studio\\b", re.IGNORECASE), "OBS Studio"),
    (re.compile(r"\\badd\\s+bhi\\s+skip\\b", re.IGNORECASE), "ad bhi skip"),
    (re.compile(r"\\badd\\s+skip\\b", re.IGNORECASE), "ad skip"),
    (re.compile(r"\\b(?:r\\s*b\\s*i|admission|admi|avi|rb|army)\\s+skip\\b", re.IGNORECASE), "ad bhi skip"),
    (re.compile(r"\\bke\\s+vaste\\s+song\\b", re.IGNORECASE), "Vaaste song"),
    (re.compile(r"\\bvideo\\s+band\\s+ho\\s+gaya\\b", re.IGNORECASE), "video pause ho gaya"),
    (re.compile(r"\\bquality\\s+(?:lo|lock)\\b", re.IGNORECASE), "quality low"),
    (re.compile(r"\\bcloud\\s+setup\\b", re.IGNORECASE), "Claude Setup"),
    (re.compile(r"\\b(?:katar|cutter)\\s+sanatani\\b", re.IGNORECASE), "Kattar Sanatani"),
    (re.compile(r"\\b2020\\s+sabhi\\s+school\\b", re.IGNORECASE), "VS Code"),
    (re.compile(r"\\bopen\\s+file\\s+manager\\s+karke\\s+episode\\b", re.IGNORECASE), "open File Manager"),
    (re.compile(r"\\bcap\\s*cut\\b", re.IGNORECASE), "CapCut"),
    (re.compile(r"\\bkya\\s+cut\\b", re.IGNORECASE), "CapCut"),
    (re.compile(r"\\b(?:chapter|captain|capital)\\s+(?=app\\b|open|kholo|ka\\s+setup|ka\\s+setting|setup|setting|download|install|project|new\\b|ko\\b|mein\\b|par\\b|per\\b|show|soni|is\\s+available|desktop)", re.IGNORECASE), "CapCut "),
    (re.compile(r"\\b(?:jharkhand)\\s+(?=mein\\s+new\\s+project|new\\s+project|par\\s+new\\s+project)", re.IGNORECASE), "CapCut "),
    (re.compile(r"\\bsoni\\s+kar\\s+raha\\b", re.IGNORECASE), "show nahi kar raha"),
    (re.compile(r"\\bful\\s*screen\\b", re.IGNORECASE), "full screen"),
    (re.compile(r"\\b(?:add\\s+tu\\s+kat|add\\s+tu\\s+card|add\\s+to\\s+kat|auto\\s+cut|auto\\s+card|auto\\s+kat|admit\\s+card)\\b", re.IGNORECASE), "add to cart"),
    (re.compile(r"\\b(?:bye\\s+9:00|by\\s+now|bye\\s+now)\\b", re.IGNORECASE), "buy now"),
    (re.compile(r"\\bbreakup\\s+new\\s+tab\\b", re.IGNORECASE), "Brave new tab"),
    (re.compile(r"\\b(?:charge|char|chat|chhatrapati|chachi)\\s*(?:gpt|jpt|cpt|peti|ppt)\\b", re.IGNORECASE), "ChatGPT"),
    (re.compile(r"\\b(?:service\\s+video|4g\\s+video|4204\\s*cpt)\\b", re.IGNORECASE), "ChatGPT"),
    (re.compile(r"\\b4\\s*gb?\\s+(?=wala\\s+task|wala\\s+tab|per\\s+likh|par\\s+likh|pe\\s+likh|mein\\s+likh|se\\s+prompt|open|kholo)", re.IGNORECASE), "ChatGPT "),
    (re.compile(r"\\bcharging\\s+ka\\s+video\\b", re.IGNORECASE), "ChatGPT video"),
    (re.compile(r"\\b(?:sc\\s+certificate)\\b", re.IGNORECASE), "ChatGPT"),
    (re.compile(r"\\b(?:jabi\\s+se|tez\\s+rbc|tej\\s+rbc|is\\s+rbc)\\b", re.IGNORECASE), "Jarvis"),
    (re.compile(r"^(?:javed|javeed)\\s+(?=open|close|band|click|search|play|second|first|third|chrome|youtube|whatsapp|gmail|netmirror|net\\s+mirror)", re.IGNORECASE), "Jarvis "),
    (re.compile(r"^(?:service|420)\\s+(?=second|first|third|centre|center|netmirror|net\\s+mirror|open|click|link|search|play|close|band)", re.IGNORECASE), "Jarvis "),
    (re.compile(r"\\b(?:let\\s+mirror|net\\s+mera(?:\\s+for)?|net\\s+mila|net\\s+mirror|centre\\s+bc|center\\s+bc)\\b", re.IGNORECASE), "NetMirror"),
    (re.compile(r"\\bnetwork\\s+pc\\b", re.IGNORECASE), "NetMirror PC"),
    (re.compile(r"\\bcopy\\s+pest\\b", re.IGNORECASE), "copy paste"),
    (re.compile(r"\\bpest\\s+kar\\w*\\b", re.IGNORECASE), "paste karo"),
    (re.compile(r"\\b(?:from|form)\\s+(?=ko\\s+copy|type\\s+kar|likh|chahie|do\\b|de\\b|generate|banao)", re.IGNORECASE), "prompt "),
    (re.compile(r"\\b(?:german|germany)\\s+(?=par|per|pe|mein|se|open|kholo|paste|video)", re.IGNORECASE), "Gemini "),
    (re.compile(r"\\balag\\s+type\\b", re.IGNORECASE), "alag tab"),
    (re.compile(r"\\bannikoto\\b", re.IGNORECASE), "anikoto"),
    (re.compile(r"\\bopen\\s+router\\b", re.IGNORECASE), "OpenRouter"),
    (re.compile(r"\\bwhat\\s+is\\s+training\\s+on\\b", re.IGNORECASE), "what is trending on"),
    (re.compile(r"\\b(?:cloud\\s+codex|claude\\s+codex|plot\\s+code\\s*x|cloud\\s+code\\s*x|clod\\s+code)\\b", re.IGNORECASE), "Claude Code"),
    (re.compile(r"\\bset\\s+a\\s+plot\\b", re.IGNORECASE), "set up Claude"),
    (re.compile(r"\\bcourt\\s+ko\\s+ran\\b", re.IGNORECASE), "code ko run"),
    (re.compile(r"\\bcode\\s+ko\\s+ran\\b", re.IGNORECASE), "code ko run"),
    (re.compile(r"\\bran\\s+karke\\b", re.IGNORECASE), "run karke"),
    (re.compile(r"\\bran\\s+kar\\b", re.IGNORECASE), "run kar"),
    (re.compile(r"\\b22nd\\s+(?=ka\\b|ke\\b|ki\\b|video\\b|naruto\\b|scene\\b|seen\\b|prompt\\b|se\\b|mein\\b)", re.IGNORECASE), "20 second "),
    (re.compile(r"\\bfrom\\s+(?=dekar\\b|bhi\\b|mujhe\\b)", re.IGNORECASE), "prompt "),
    (re.compile(r"\\bnaruto\\s+univers\\b", re.IGNORECASE), "Naruto universe"),
    (re.compile(r"\\b(seen)\\s+(?=create\\b|bana\\w*|prompt\\b|kar\\w*|likh\\w*|chahiye\\b|chahie\\b)", re.IGNORECASE), "scene "),
    (re.compile(r"\\b(koi|fighting|fight|epic|mast|naya)\\s+seen\\b", re.IGNORECASE), r"\\1 scene"),
]

WAKE_PATTERNS = [
    re.compile(r"\\b(?:hey|hi|ok|okay|hello|yo|arey|nahin|nahi|achha|accha)?\\s*(?:jarvis|jarvish|jarves|j\\.a\\.r\\.v\\.i\\.s)\\b", re.IGNORECASE),
    re.compile(r"(?:हे|हाय|ओके|अरे|अच्छा)?\\s*जार्विस"),
    re.compile(r"(?:हे|हाय|ओके|अरे|अच्छा)?\\s*जारविस"),
]

INTERRUPT_PATTERN = re.compile(
    r"\\b(?:ruk\\s*jao|ruko|stop|stop\\s*band|rahane\\s*do|rehne\\s*do|bas\\s*karo|bas|cancel|abort|shut\\s*up|chup\\s*(?:ho\\s*jao|raho)?|band\\s*ho\\s*ja(?:\\s*tu)?|band\\s*karo\\s*ye|so\\s*ja)\\b",
    re.IGNORECASE,
)

SLEEP_PATTERN = re.compile(
    r"\\b(?:"
    r"sleep\\s+(?:the\\s+|my\\s+|this\\s+)?(?:laptop|pc|computer|system|machine)|"
    r"(?:laptop|pc|computer|system)\\s+(?:ko\\s+)?sleep(?:\\s+kar\\w*|\\s+mode)?|"
    r"put\\s+(?:the\\s+|my\\s+)?(?:laptop|pc|system|computer)\\s+(?:to\\s+|into\\s+)?sleep|"
    r"sleep\\s+mode(?:\\s+mein|\\s+me|\\s+on|\\s+kar\\w*)?|"
    r"click\\s+sleep\\s+button|sleep\\s+button|^sleep$"
    r")\\b",
    re.IGNORECASE,
)

FOLDER_NAV_PATTERN = re.compile(
    r"\\b(?:open|go\\s+to|mein\\s+jao|kholo)\\b.*\\bdownloads?\\b|\\bdownloads?\\s+(?:section|folder|mein)\\b",
    re.IGNORECASE,
)

# Clear PC / GUI automation verbs & apps (routes to windows-use)
PC_ACTION_VERBS = re.compile(
    r"\\b(?:open|launch|close|cut|quit|minimise|minimize|maximise|maximize|restore|switch\\s+to|focus|foreground|display|"
    r"search|play|pause|resume|next\\s+video|prev|skip|mute|unmute|volume|brightness|quality|full\\s*screen|fullscreen|"
    r"click|double\\s*click|type\\s+in|scroll|press|shortcut|delete|remove|erase|uninstall|install|refresh|clear|"
    r"download|setup|setting|copy|paste|pest|select|choose|create|generate|check|screenshot|draw|paint|add|order|buy|cart|checkout|"
    r"hibernate|shut\\s*down|shutdown|switch\\s*off|restart|reboot|power\\s*off|kill|terminate|import|export|filter|compose|archive|forward|reply|leave|"
    r"follow|unfollow|like|subscribe|comment|save|start|recording|"
    r"text|texts|texting|txt|mail|email|gmail|mel|block|unblock|report|yaad\\s*rakh\\w*|remember|learn|"
    r"kholo|kholna|chala\\s*do|chalana|chalao|laga\\s*(?:do|de|dena|na)|lagao|band\\s*kar\\w*|hata\\s*do|mita\\s*do|badhao|kam\\s*karo|increase|decrease|"
    r"low\\s*karo|high\\s*karo|set\\s*karo|ful\\s*kar\\w*|full\\s*kar\\w*|banao|banaa|bana\\s*do|banana|karvao|karwao|bhej\\w*|send|message|msg|daal\\s*do|dalo|"
    r"dikhao|dikha\\s*do|samne\\s*lao|front\\s*par|back\\s*karo|show\\s+nahi\\w*|nahin?\\s+hua|"
    r"type\\s*kar\\w*|likh\\w*|per\\s*jao|par\\s*jao|pe\\s*jao|mein\\s*jao|"
    r"copy\\s*kar\\w*|paste\\s*kar\\w*|select\\s*kar\\w*|create\\s*kar\\w*|setup\\s*kar\\w*|check\\s*kar\\w*|play\\s*kar\\w*|order\\s*maar\\w*|run\\s*kar\\w*)\\b",
    re.IGNORECASE,
)

PC_APP_TARGETS = re.compile(
    r"\\b(?:chrome|brave|browser|tab|tabs|youtube|obs|vs\\s*code|vscode|notepad|calculator|calc|ms\\s*paint|paint|word|"
    r"file\\s*manager|file\\s*explorer|explorer|folder|downloads?|desktop|window|app|screen|brightness|volume|sound|pc|laptop|computer|system|"
    r"ad|ads|song|video|movie|film|music|live\\s*stream|stream|whatsapp|instagram|telegram|discord|facebook|twitter|linkedin|"
    r"spotify|settings|task\\s*manager|search\\s*box|channel|group|chat|voice\\s*note|recording|checkout|"
    r"chatgpt|chat\\s*gpt|gemini|google|gmail|mail|email|mel|inbox|mailbox|capcut|cap\\s*cut|flipkart|amazon|cart|iphone|prompt|project|new\\s+project|"
    r"setup|installer|button|option|tool|image|photo|clip|cursor|history|camera|picture|"
    r"144p|240p|360p|480p|720p|1080p|4k|file|exe|claude\\s*setup|kattar\\s*sanatani)\\b",
    re.IGNORECASE,
)

CHAT_OVERRIDE_PATTERN = re.compile(
    r"\\b(?:baat\\s*karte|charcha|discuss|baatcheet|explain|samjhao|difference\\s*between|compare|"
    r"opinion|news|sansad|parliament|bill\\s*pass|history\\s*of|story|joke|shayari|meaning\\s*of|means|"
    r"what\\s+does|what\\s+is|how\\s+to\\b|kya\\s*hota\\s*hai|kyon|kyu|kaise\\s*kaam\\s*karta|tell\\s*me\\s*about|what\\s*do\\s*you\\s*think)\\b",
    re.IGNORECASE,
)

RISKY_RULES = [
    ("System Sleep", SLEEP_PATTERN),
    ("Power Action", re.compile(r"\\b(?:hibernate|shut\\s*down|shutdown|restart|reboot|power\\s*off|laptop\\s+band)\\b", re.IGNORECASE)),
    ("File Delete", re.compile(r"\\b(?:delete|remove|erase|uninstall|format|hata\\s+do|mita\\s+do)\\b", re.IGNORECASE)),
    ("Force Close / Kill", re.compile(r"\\b(?:kill|terminate|force\\s+close|close\\s+all|sabhi\\s+band|saare\\s+band)\\b", re.IGNORECASE)),
    ("Install / Download", re.compile(r"\\b(?:install|download)\\b", re.IGNORECASE)),
]

ELEVENLABS_KEY_SLOTS = (
    "ELEVENLABS_API_KEY",
    "ELEVENLABS_API_KEY_2",
    "ELEVENLABS_API_KEY_3",
    "ELEVENLABS_API_KEY_4",
    "ELEVENLABS_API_KEY_5",
)

REMOVED_ENV_KEYS = ("GOOGLE_API_KEY", "GROQ_API_KEY")

ENV_FIELDS = [
    ("GEMINI_API_KEY", "Gemini AI Studio Key — Fastest Primary (AIza...)", True),
    ("NVIDIA_API_KEY", "NVIDIA NIM Key — Vision / Secondary (nvapi-...)", True),
    ("OPENROUTER_API_KEY", "OpenRouter API Key — Fallback (sk-or-...)", True),
    ("ELEVENLABS_API_KEY", "ElevenLabs Key #1 (10k credits)", True),
    ("ELEVENLABS_API_KEY_2", "ElevenLabs Key #2 (auto-fallback)", True),
    ("ELEVENLABS_API_KEY_3", "ElevenLabs Key #3 (auto-fallback)", True),
    ("ELEVENLABS_API_KEY_4", "ElevenLabs Key #4 (auto-fallback)", True),
    ("ELEVENLABS_API_KEY_5", "ElevenLabs Key #5 (auto-fallback)", True),
    ("ELEVENLABS_VOICE_ID", "ElevenLabs Voice ID", False),
]

gemini_agent = None
nvidia_agent = None
openrouter_agent = None
agent_lock = threading.Lock()
tts_lock = threading.Lock()
tts_proc = None
pyttsx3_engine = None


def get_elevenlabs_keys(env_map: dict = None):
    """Return ordered unique non-empty (slot_num, api_key) pairs across the 5 ElevenLabs slots."""
    src = env_map if env_map is not None else os.environ
    keys = []
    seen = set()
    for i, slot in enumerate(ELEVENLABS_KEY_SLOTS, start=1):
        val = str(src.get(slot, "") or "").strip()
        if val and val not in seen:
            keys.append((i, val))
            seen.add(val)
    return keys


def is_elevenlabs_quota_or_auth_error(status_code: int, body_text: str) -> bool:
    if status_code in (401, 402, 403, 429):
        return True
    low = (body_text or "").lower()
    return any(tok in low for tok in ("quota", "credit", "exceeded", "insufficient", "character_limit", "invalid_api_key", "subscription"))


def build_nvidia_agent_llm(model_name: str, api_key: str):
    """Direct NVIDIA NIM OpenAI-compatible client (supports image_url vision + tool calling)."""
    try:
        from windows_use.providers.openai import ChatOpenAI
        return ChatOpenAI(model=model_name, api_key=api_key, base_url="https://integrate.api.nvidia.com/v1")
    except Exception:
        pass
    try:
        from windows_use.providers.nvidia import ChatNvidia
        return ChatNvidia(model=model_name, api_key=api_key)
    except Exception:
        pass
    raise RuntimeError("No NVIDIA-compatible LLM provider found in windows-use.")


def build_openrouter_agent_llm(model_name: str, api_key: str):
    """Prefer OpenAI-compatible ChatOpenAI (avoids windows-use open_router 'NoneType' subscript bug)."""
    try:
        from windows_use.providers.openai import ChatOpenAI
        return ChatOpenAI(model=model_name, api_key=api_key, base_url="https://openrouter.ai/api/v1")
    except Exception:
        pass
    for mod_name in ("windows_use.providers.open_router", "windows_use.providers.openrouter"):
        try:
            mod = __import__(mod_name, fromlist=["ChatOpenRouter"])
            return mod.ChatOpenRouter(model=model_name, api_key=api_key)
        except Exception:
            pass
    raise RuntimeError("No OpenRouter-compatible LLM provider found in windows-use.")


def build_gemini_agent_llm(model_name: str, api_key: str):
    """Google AI Studio OpenAI-compatible client (supports Gemini Flash tool-calling + vision)."""
    try:
        from windows_use.providers.openai import ChatOpenAI
        return ChatOpenAI(model=model_name, api_key=api_key, base_url="https://generativelanguage.googleapis.com/v1beta/openai/")
    except Exception:
        pass
    try:
        from windows_use.providers.google import ChatGoogle
        return ChatGoogle(model=model_name, api_key=api_key)
    except Exception:
        pass
    raise RuntimeError("No Gemini-compatible LLM provider found in windows-use.")


def reload_agents(
    use_vision=False,
    openrouter_model="google/gemma-4-31b-it:free",
    nvidia_model="nvidia/nemotron-3.5-super-vl-120b-a12b",
    gemini_model="gemini-3.5-flash-lite",
):
    global gemini_agent, nvidia_agent, openrouter_agent
    load_dotenv(ENV_FILE, override=True)
    for old_k in REMOVED_ENV_KEYS:
        os.environ.pop(old_k, None)
    g_key = os.getenv("GEMINI_API_KEY", "").strip()
    n_key = os.getenv("NVIDIA_API_KEY", "").strip()
    or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    with agent_lock:
        if g_key:
            try:
                gemini_agent = Agent(
                    llm=build_gemini_agent_llm(gemini_model, g_key),
                    browser=Browser.CHROME,
                    use_vision=bool(use_vision),
                )
            except Exception as exc:
                print(f"[Gemini init warn] {exc}", flush=True)
                gemini_agent = None
        else:
            gemini_agent = None
        if n_key:
            try:
                nvidia_agent = Agent(
                    llm=build_nvidia_agent_llm(nvidia_model, n_key),
                    browser=Browser.CHROME,
                    use_vision=bool(use_vision),
                )
            except Exception as exc:
                print(f"[NVIDIA init warn] {exc}", flush=True)
                nvidia_agent = None
        else:
            nvidia_agent = None
        if or_key:
            try:
                openrouter_agent = Agent(
                    llm=build_openrouter_agent_llm(openrouter_model, or_key),
                    browser=Browser.CHROME,
                    use_vision=bool(use_vision),
                )
            except Exception as exc:
                print(f"[OpenRouter init warn] {exc}", flush=True)
                openrouter_agent = None
        else:
            openrouter_agent = None


def read_env_map() -> dict:
    values = {}
    if ENV_FILE.exists():
        try:
            for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
                stripped = line.strip()
                if not stripped or stripped.startswith("#") or "=" not in stripped:
                    continue
                k, v = stripped.split("=", 1)
                k = k.strip()
                if k in REMOVED_ENV_KEYS:
                    continue
                values[k] = v.strip().strip('"').strip("'")
        except Exception:
            pass
    for key, _label, _secret in ENV_FIELDS:
        if key not in values:
            values[key] = os.getenv(key, "").strip()
    if not values.get("ELEVENLABS_VOICE_ID"):
        values["ELEVENLABS_VOICE_ID"] = "JBFqnCBsd6RMkjVDRZzb"
    return values


def update_env_file(updates: dict):
    lines = []
    if ENV_FILE.exists():
        try:
            lines = ENV_FILE.read_text(encoding="utf-8").splitlines()
        except Exception:
            lines = []
    seen = set()
    new_lines = []
    for line in lines:
        stripped = line.strip()
        if stripped and not stripped.startswith("#") and "=" in stripped:
            k = stripped.split("=", 1)[0].strip()
            if k in REMOVED_ENV_KEYS:
                continue
            if k in updates:
                new_lines.append(f"{k}={updates[k].strip()}")
                seen.add(k)
                continue
        new_lines.append(line)
    for k, v in updates.items():
        if k in REMOVED_ENV_KEYS:
            continue
        if k not in seen:
            new_lines.append(f"{k}={v.strip()}")
    ENV_FILE.write_text("\\n".join(new_lines).rstrip() + "\\n", encoding="utf-8")
    for k, v in updates.items():
        if k not in REMOVED_ENV_KEYS:
            os.environ[k] = v.strip()
    for old_k in REMOVED_ENV_KEYS:
        os.environ.pop(old_k, None)


def normalize_transcript(text: str) -> str:
    cleaned = re.sub(r"\\s+", " ", (text or "").strip())
    if not cleaned:
        return ""
    for pattern, replacement in STT_REPLACEMENTS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned.strip()


def parse_wake_word(text: str):
    raw = normalize_transcript(text)
    if not raw:
        return False, ""
    for pat in WAKE_PATTERNS:
        m = pat.search(raw)
        if m:
            after = raw[m.end():].strip(" ,.:;!?—–-")
            before = raw[:m.start()].strip(" ,.:;!?—–-")
            cmd = after if after else before
            cmd = re.sub(r"^(?:please|pls|plz|zara|जरा)\\s+", "", cmd, flags=re.IGNORECASE).strip()
            return True, cmd
    return False, raw


def is_interrupt_phrase(text: str) -> bool:
    raw = (text or "").strip()
    if not raw:
        return False
    # Avoid treating "Chrome band karo" or "tab band karo" as a Jarvis interrupt
    if re.search(r"\\b(?:chrome|tab|tabs|obs|studio|video|song|file|window|app|vs\\s*code)\\b", raw, re.IGNORECASE):
        if not re.search(r"\\b(?:ruk\\s*jao|ruko|stop|cancel|abort)\\b", raw, re.IGNORECASE):
            return False
    return bool(INTERRUPT_PATTERN.search(raw))


def detect_risky_action(cmd: str):
    if not cmd:
        return None
    for label, pattern in RISKY_RULES:
        if label == "Install / Download" and FOLDER_NAV_PATTERN.search(cmd):
            if not re.search(r"\\binstall\\b", cmd, re.IGNORECASE):
                continue
        if label == "Power Action" and re.search(r"\\b(?:cancel|abort)\\b", cmd, re.IGNORECASE):
            continue
        if pattern.search(cmd):
            return label
    return None


def classify_intent(cmd: str, routing_mode: str = "auto") -> str:
    """Return 'sleep' | 'agent' | 'chat'. Fast conversational chat skips desktop capture completely."""
    text = (cmd or "").strip()
    if not text:
        return "chat"
    if SLEEP_PATTERN.search(text):
        return "sleep"
    if routing_mode == "chat_only":
        return "chat"
    if routing_mode == "always_agent":
        return "agent"
    # Auto smart router:
    has_verb = bool(PC_ACTION_VERBS.search(text))
    has_target = bool(PC_APP_TARGETS.search(text))
    is_pure_explain = bool(re.search(
        r"\\b(?:explain|what\\s+does|what\\s+is|meaning\\s+of|means|how\\s+to\\b|difference\\s+between|"
        r"is\\s+there\\s+(?:a|any)\\s+way|there\\s+is\\s+(?:a|the|any)\\s+way|free\\s+of\\s+cost|"
        r"kya\\s+koi\\s+tarika|kaise\\s+kaam\\s+karta|kya\\s+hota\\s+hai)\\b",
        text, re.IGNORECASE,
    )) and not bool(
        re.search(r"\\b(?:karo|kar\\s+do|kardo|kar\\s+de|kar\\s+dena|bhej\\s+do|open\\s+karo|khol\\s+do|search\\s+kar\\w*)\\s*$", text, re.IGNORECASE)
    )
    if is_pure_explain:
        return "chat"
    if re.search(r"\\b(?:switch\\s*off|shut\\s*down|shutdown|power\\s*off|restart|reboot|hibernate|cancel\\s+(?:shutdown|restart)|shutdown\\s+cancel|restart\\s+cancel)\\b", text, re.IGNORECASE) or re.search(r"\\b(?:laptop|pc|computer|system)\\b.*\\b(?:band\\s+kar\\w*|off\\s+kar\\w*)\\b", text, re.IGNORECASE):
        return "agent"
    if re.search(r"\\bwhatsapp\\b", text, re.IGNORECASE) and re.search(r"\\b(?:text|txt|msg|message|send|bhej\\w*|likh\\w*|search|khol\\w*|open|chat|call|block|unblock|report|mute|unmute|archive|forward|reply|delete|leave|pin|maar\\w*)\\b", text, re.IGNORECASE):
        return "agent"
    if re.search(r"\\b(?:gmail|email|mail|mel|mailbox|inbox)\\b", text, re.IGNORECASE) and (
        "@" in text or re.search(r"\\b(?:send|bhej\\w*|compose|scroll|open|khol\\w*|likh\\w*|forward|reply|delete|archive|report|search|dhundh\\w*|karo|kar)\\b", text, re.IGNORECASE)
    ):
        return "agent"
    if CHAT_OVERRIDE_PATTERN.search(text) and not (has_verb and has_target):
        return "chat"
    if re.search(r"\\b(?:ko|usko|isko)\\s+(?:message|msg|text|txt|call|block|unblock|report|follow|unfollow|like|subscribe|reply|forward|archive|mute|unmute|voice\\s*note|photo|mail|email)\\b", text, re.IGNORECASE):
        return "agent"
    if re.search(r"\\b(?:message|msg|text|txt|call|block|unblock|report|follow|unfollow|like|subscribe|reply|forward|archive|leave|delete|bhej\\w*)\\s+(?:kar\\w*|maar\\w*|laga\\w*|de|do|dena|bhej\\w*)\\b", text, re.IGNORECASE):
        return "agent"
    if has_verb and has_target:
        return "agent"
    # Short or target-implied PC commands ("search karo", "play karo", "text karo", "dikh raha hai", Paint shapes)
    if re.search(r"\\b(?:ad\\s*(?:bhi\\s*)?skip|skip\\s*ad|tab\\s*band|tabs?\\s*close|volume\\s*\\d+|quality\\s*(?:low|high|4k|1080p|720p|144p)|open\\s+\\w+|close\\s+\\w+|cut\\s+\\w+|delete\\s+\\w+|click\\s+\\w+|draw\\s+\\w+|fill\\s+\\w+|circle|square|squad\\s+rock|rectangle|oval|triangle|shape|import\\s+\\w+|scroll\\s+\\w+|text\\s+kar\\w*|msg\\s+kar\\w*|software\\s+update|windows\\s+update|settings?\\s+(?:mein|me|check|open)|video\\s+.*\\b(?:forward|rewind|aage|peeche|piche|skip)|current\\s+timing|kitna\\s+min(?:ut|ute)?|new\\s+file|file\\s*bana\\w*|after\\s+\\d+\\s*(?:min|minute|minutes|sec|second)|\\d+\\s*(?:min|minute|minutes)\\s+baad\\s+(?:restart|reboot|shutdown))\\b", text, re.IGNORECASE):
        return "agent"
    if re.search(r"\\b(?:start\\s+streaming|stop\\s+streaming|live\\s*stream|search\\s+(?:karo|for)|play\\s+(?:kar\\w*|this)|result\\s+(?:dikhao|show)|copy\\s+(?:kar\\w*|paste)|paste\\s+kar\\w*|pest\\s+kar\\w*|skip\\s+kar\\w*|setup\\s+(?:bhi\\s*)?kar\\w*|kitna\\s+ho\\s+gaya|process\\s+check|video\\s+(?:select|create|generate|banao)|band\\s+kar(?:o|\\s*do)|off\\s+kar(?:o|\\s*do)|on\\s*kar\\w*|chalu\\s*kar\\w*|chala\\s*de\\w*|chala\\s*do|chalao|chhota\\s*kar\\w*|bada\\s*kar\\w*|full\\s*screen|fullscreen|pause\\s*kar\\w*|resume\\s*kar\\w*|unpause\\s*kar\\w*|mute\\s*kar\\w*|unmute\\s*kar\\w*|check\\s+karo|new\\s+project|naya\\s+project|add\\s+to\\s+cart|buy\\s+now|cash\\s+on\\s+delivery|brightness\\b|show\\s+nahi\\w*|dikh\\s+raha|screen\\s+(?:par|per|pe)\\s+dikha|back\\s+karo|cursor\\s+wali|nahin?\\s+hua\\s+hai|abhi\\s+tak\\s+nahi|bnao|banao|save\\s+kar\\w*|sev\\s+kar\\w*|picture\\s+click|photo\\s+click|dal\\s+de|daal\\s+de|install\\s+per|install\\s+par|code\\s+ko\\s+run|run\\s+(?:this\\s+|the\\s+)?(?:code|file|html|script|program)|run\\s*kar\\w*)\\b", text, re.IGNORECASE):
        return "agent"
    return "chat"


def strip_markdown(text: str, keep_bullets: bool = False) -> str:
    cleaned = str(text or "")
    cleaned = re.sub(r"\\*{1,3}|__|\`+", "", cleaned)
    cleaned = re.sub(r"^#+\\s*", "", cleaned, flags=re.MULTILINE)
    if keep_bullets:
        lines = []
        for ln in cleaned.splitlines():
            s = ln.strip()
            if not s:
                continue
            s = re.sub(r"^[-*]\\s+", "• ", s)
            lines.append(re.sub(r"\\s+", " ", s))
        return "\\n".join(lines).strip()
    return re.sub(r"\\s+", " ", cleaned).strip()


def extract_clean_reply(result) -> str:
    raw = ""
    if hasattr(result, "content") and result.content:
        raw = str(result.content)
    elif hasattr(result, "error") and result.error:
        raw = f"Kuch issue aaya — {result.error}"
    else:
        text = str(result or "").strip()
        m_dq = re.search(r'content="((?:\\\\.|[^"\\\\])*)"', text, flags=re.DOTALL)
        m_sq = re.search(r"content='((?:\\\\.|[^'\\\\])*)'", text, flags=re.DOTALL)
        if m_dq:
            raw = m_dq.group(1)
        elif m_sq:
            raw = m_sq.group(1)
        else:
            raw = re.sub(r"^AgentResult\\s*\\(|\\)$", "", text).strip()
        raw = raw.replace("\\\\n", " ").replace("\\\\'", "'").replace('\\\\"', '"').replace("\\\\t", " ")

    cleaned = strip_markdown(raw)
    if not cleaned:
        return "Ji Sir, kaam ho gaya."
    if not re.search(r"\\b(?:sir|boss)\\b", cleaned, re.IGNORECASE):
        lead = cleaned[0].lower() + cleaned[1:] if len(cleaned) > 1 and cleaned[0].isupper() and cleaned[1].islower() else cleaned
        cleaned = f"Sir, {lead}"
    return cleaned


def short_for_speech(text: str, limit: int = 260) -> str:
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;:-")
    return cut + "..."


def format_recent_context(messages: list, max_turns: int = 4) -> str:
    tail = [m for m in messages if m.get("role") in ("user", "assistant")][-max_turns:]
    if not tail:
        return ""
    lines = []
    for m in tail:
        who = "Sir" if m["role"] == "user" else "Jarvis"
        lines.append(f"- {who}: {str(m.get('content', ''))[:160]}")
    return "\\n".join(lines)


FOLLOWUP_HINT_PATTERN = re.compile(
    r"\\b(?:iska|uska|isko|usko|isse|usme|isme|yeh|ye|woh|wo|this|that|same|copy|paste|pest|kitna|video|skip|again)\\b",
    re.IGNORECASE,
)


def _extract_command_apps(text: str) -> set:
    """Detect explicit app families mentioned in a command so context never leaks across unrelated apps."""
    low = (text or "").lower()
    apps = set()
    if re.search(r"\\b(?:youtube|yt)\\b", low):
        apps.add("youtube")
    if re.search(r"\\b(?:whatsapp|wa)\\b", low):
        apps.add("whatsapp")
    if re.search(r"\\b(?:gmail|email|mail|mailbox|inbox)\\b", low):
        apps.add("gmail")
    if re.search(r"\\b(?:instagram|insta|ig)\\b", low):
        apps.add("instagram")
    if re.search(r"\\btelegram\\b", low):
        apps.add("telegram")
    if re.search(r"\\bdiscord\\b", low):
        apps.add("discord")
    if re.search(r"\\b(?:facebook|fb)\\b", low):
        apps.add("facebook")
    if re.search(r"\\b(?:twitter|linkedin)\\b", low):
        apps.add("social")
    if re.search(r"\\bspotify\\b", low):
        apps.add("spotify")
    if re.search(r"\\b(?:chatgpt|chat\\s*gpt)\\b", low):
        apps.add("chatgpt")
    if re.search(r"\\bgemini\\b", low):
        apps.add("gemini")
    if re.search(r"\\b(?:vs\\s*code|vscode|visual\\s+studio\\s+code)\\b", low):
        apps.add("vscode")
    if re.search(r"\\bobs\\b", low):
        apps.add("obs")
    if re.search(r"\\bnotepad\\b", low):
        apps.add("notepad")
    if re.search(r"\\b(?:ms\\s*paint|paint)\\b", low):
        apps.add("paint")
    if re.search(r"\\bcapcut\\b", low):
        apps.add("capcut")
    if re.search(r"\\b(?:flipkart|amazon)\\b", low):
        apps.add("shopping")
    if not apps and re.search(r"\\bchrome\\b", low):
        apps.add("chrome")
    return apps


def _wants_last_assistant_prompt(cmd: str) -> bool:
    """Return True when Sir refers back to a prompt/script Jarvis just wrote in chat."""
    low = (cmd or "").lower()
    return bool(re.search(
        r"\\b(?:this\\s+prompt|that\\s+prompt|same\\s+prompt|ye\\s+prompt|yah\\s+prompt|jo\\s+(?:tumne\\s+)?prompt|tumne\\s+jo\\s+prompt|prompt\\s+(?:diya|dia|tha)|this\\s+script|ye\\s+script|jo\\s+script|paste\\s+it|copy\\s+it|paste\\s+this|paste\\s+that|wo\\s+prompt)\\b",
        low,
    ))


def _pick_last_assistant_reply(messages: list, max_chars: int = 480) -> str:
    for m in reversed(messages or []):
        if m.get("role") != "assistant":
            continue
        txt = str(m.get("content", "") or "").strip()
        if not txt or len(txt) < 18:
            continue
        if m.get("mode") in ("agent", "system"):
            continue
        # Skip generic greetings/check-ins
        if re.search(r"^(?:hey\\s+sir|ready\\s+hoon|online\\s+hoon|kya\\s+haal|ji\\s+sir[,!\\s]*(?:ruk|cancel|abhi))", txt.lower()):
            continue
        return txt[:max_chars]
    return ""


def pick_safe_followup_context(cmd: str, messages: list) -> str:
    """Pass only the latest compatible context (including last assistant prompt when Sir says 'paste this prompt'!)."""
    cur = (cmd or "").strip()
    if _wants_last_assistant_prompt(cur):
        last_bot = _pick_last_assistant_reply(messages, max_chars=480)
        if last_bot:
            return last_bot
    if not FOLLOWUP_HINT_PATTERN.search(cur):
        return ""
    # Self-contained close-all-tabs commands must NEVER inherit an older action context
    if re.search(r"\\b(?:close|band|hata)\\b", cur, re.IGNORECASE) and re.search(r"\\b(?:tabs?|type)\\b", cur, re.IGNORECASE):
        return ""
    cur_apps = _extract_command_apps(cur)
    cur_is_contact_action = bool(re.search(r"\\b(?:block|unblock|report|call|msg|message|text|chat|bhej\\w*|reply|forward|archive|follow|unfollow)\\b", cur, re.IGNORECASE))
    cur_is_media_action = bool(re.search(r"\\b(?:song|gaana|gana|music|video|bhajan|movie|play|pause|resume|skip|subscribe|like)\\b", cur, re.IGNORECASE))
    for m in reversed(messages or []):
        if m.get("role") != "user":
            continue
        txt = str(m.get("content", "") or "").strip()
        if not txt or txt == cur:
            continue
        # Never leak old volume/mute/sleep/shutdown/task-manager commands into new tasks!
        if re.search(r"\\b(?:volume|sound|awaz|awaaz|mute|unmute|sleep|shutdown|restart|task\\s*manager)\\b", txt, re.IGNORECASE):
            continue
        prev_apps = _extract_command_apps(txt)
        # Cross-app isolation: never leak WhatsApp into YouTube, or a combined Gemini+YouTube upload into a Gemini-only prompt!
        if cur_apps and prev_apps and (cur_apps.isdisjoint(prev_apps) or not prev_apps.issubset(cur_apps)):
            continue
        # Never leak an older download/upload/save/delete task into a brand-new creation/prompt request
        prev_is_xfer = bool(re.search(r"\\b(?:download|upload|delete|save|sev|rename)\\b", txt, re.IGNORECASE))
        cur_is_new_gen = bool(re.search(r"\\b(?:bol|create|generate|banao|banakar|likh\\w*|naya|new\\s+chat|new\\s+video|fight)\\b", cur, re.IGNORECASE)) and not bool(re.search(r"\\b(?:download|upload)\\b", cur, re.IGNORECASE))
        if prev_is_xfer and cur_is_new_gen:
            continue
        # Never leak a messaging/contact/social turn into a non-contact command
        prev_is_contact = bool(re.search(r"\\b(?:block|unblock|report|call|msg|message|text|bhej\\w*|whatsapp|instagram|telegram)\\b", txt, re.IGNORECASE))
        if prev_is_contact and not cur_is_contact_action:
            continue
        # Never leak a media/song turn into a contact/chat action (e.g. "uska chat delete kar do")
        prev_is_media = bool(re.search(r"\\b(?:youtube|spotify|song|gaana|gana|music|video|bhajan)\\b", txt, re.IGNORECASE))
        if prev_is_media and cur_is_contact_action and not cur_is_media_action:
            continue
        return txt[:180]
    return ""


# ==============================================================================
# HEADROOM ENGINE (Context Compression + CCR Reversible Cache) & TASK OBSERVER
# ==============================================================================
import hashlib as _hr_hashlib
import importlib.util as _hr_imputil
import secrets as _obs_secrets
from collections import OrderedDict as _HrOrderedDict
from http.server import BaseHTTPRequestHandler as _ObsBaseHandler, ThreadingHTTPServer as _ObsHTTPServer
from urllib.parse import parse_qs as _obs_parse_qs, urlparse as _obs_urlparse


def _estimate_tokens(text: str) -> int:
    s = str(text or "")
    if not s:
        return 0
    return max(1, (len(s) + 3) // 4)


def _crush_json_block(raw: str, max_items: int = 5) -> str:
    """Smart JSON crusher: keeps head + tail + key stats for large JSON arrays/dicts."""
    txt = (raw or "").strip()
    if len(txt) < 320 or not ((txt.startswith("[") and txt.endswith("]")) or (txt.startswith("{") and txt.endswith("}"))):
        return raw
    try:
        obj = json.loads(txt)
    except Exception:
        return raw
    if isinstance(obj, list) and len(obj) > max_items:
        head = obj[:2]
        tail = obj[-2:]
        omitted = len(obj) - 4
        return json.dumps(
            {"_headroom_crushed_list": True, "total_items": len(obj), "omitted": omitted, "head": head, "tail": tail},
            ensure_ascii=False,
        )
    if isinstance(obj, dict) and len(obj) > max_items + 3:
        keys = list(obj.keys())
        kept = {k: obj[k] for k in keys[:max_items]}
        kept["_headroom_omitted_keys"] = len(keys) - max_items
        return json.dumps(kept, ensure_ascii=False)
    return raw


class HeadroomEngine:
    """Context optimization & reversible CCR (Compress-Cache-Retrieve) layer inspired by Headroom Labs.
    Works 100% out-of-the-box with Python stdlib, and auto-detects optional 'headroom' package if installed.
    """

    def __init__(self, max_cache_entries: int = 64):
        self._lock = threading.Lock()
        self._max_cache = max(8, int(max_cache_entries))
        self._ccr = _HrOrderedDict()  # "hr:<8hex>" -> {"raw": str, "label": str, "ts": str}
        self.enabled = True
        self.default_budget_chars = 1000
        self.headroom_pkg_installed = bool(_hr_imputil.find_spec("headroom"))
        self.calls = 0
        self.raw_chars = 0
        self.compressed_chars = 0
        self.recent = []  # last 24 records (metadata only — never stores API keys)

    def _clean_and_dedupe(self, text: str) -> str:
        s = re.sub(r"\\x1b\\[[0-9;]*[A-Za-z]", "", str(text or ""))
        s = _crush_json_block(s)
        lines = [ln.rstrip() for ln in s.splitlines()]
        out = []
        prev = None
        repeat = 0
        for ln in lines:
            stripped = ln.strip()
            if not stripped:
                if out and out[-1] != "":
                    out.append("")
                continue
            # Compress noisy Windows UI-tree dumps
            if stripped.startswith("[DEBUG] Windows:") and len(stripped) > 200:
                stripped = stripped[:160] + " ...[headroom trimmed window list]"
            if stripped == prev:
                repeat += 1
                continue
            if repeat > 0:
                out[-1] = f"{out[-1]} [x{repeat + 1}]"
                repeat = 0
            out.append(stripped)
            prev = stripped
        if repeat > 0 and out:
            out[-1] = f"{out[-1]} [x{repeat + 1}]"
        return "\\n".join(out).strip()

    def compress(self, text: str, label: str = "ctx", max_chars: int = 0):
        raw = str(text or "")
        if not raw.strip():
            return raw, None
        budget = int(max_chars or self.default_budget_chars or 1000)
        if not self.enabled:
            return raw, None
        comp = self._clean_and_dedupe(raw)
        ccr_id = None
        if len(comp) > budget and budget >= 120:
            # Keep start (intent/schema) + tail (most recent high-signal context)
            h_hex = _hr_hashlib.sha256(raw.encode("utf-8", errors="ignore")).hexdigest()[:8]
            ccr_id = f"hr:{h_hex}"
            head_n = int(budget * 0.42)
            tail_n = max(40, budget - head_n - 46)
            comp = f"{comp[:head_n].rstrip()}\\n...[CCR:{ccr_id} compressed]...\\n{comp[-tail_n:].lstrip()}"
        elif len(comp) < len(raw) - 24:
            h_hex = _hr_hashlib.sha256(raw.encode("utf-8", errors="ignore")).hexdigest()[:8]
            ccr_id = f"hr:{h_hex}"

        raw_len = len(raw)
        comp_len = len(comp)
        saved_pct = round(max(0.0, (raw_len - comp_len) * 100.0 / raw_len), 1) if raw_len > 0 else 0.0
        ts_str = datetime.now().strftime("%H:%M:%S")

        with self._lock:
            self.calls += 1
            self.raw_chars += raw_len
            self.compressed_chars += comp_len
            if ccr_id:
                self._ccr[ccr_id] = {"raw": raw, "label": str(label)[:28], "ts": ts_str, "raw_chars": raw_len, "comp_chars": comp_len}
                self._ccr.move_to_end(ccr_id)
                while len(self._ccr) > self._max_cache:
                    self._ccr.popitem(last=False)
            self.recent.append({
                "id": ccr_id or "",
                "label": str(label)[:28],
                "raw_tokens": _estimate_tokens(raw),
                "comp_tokens": _estimate_tokens(comp),
                "saved_pct": saved_pct,
                "ts": ts_str,
            })
            if len(self.recent) > 24:
                self.recent = self.recent[-24:]
        return comp, ccr_id

    def compress_messages(self, messages: list, label: str = "chat_ctx", max_chars_each: int = 260) -> list:
        """Compress older conversation turns while preserving the latest user turn verbatim."""
        if not messages:
            return []
        out = []
        last_idx = len(messages) - 1
        for i, m in enumerate(messages):
            role = m.get("role")
            content = str(m.get("content", "") or "")
            if i == last_idx and role == "user":
                out.append({"role": role, "content": content})
            else:
                cap = max_chars_each if i >= max(0, last_idx - 1) else max(120, max_chars_each // 2)
                comp, _cid = self.compress(content, label=f"{label}:{role}", max_chars=cap)
                out.append({"role": role, "content": comp})
        return out

    def retrieve(self, ccr_id: str):
        if not ccr_id or not re.match(r"^hr:[0-9a-f]{8}$", str(ccr_id)):
            return None
        with self._lock:
            entry = self._ccr.get(str(ccr_id))
            return dict(entry) if entry else None

    def stats(self) -> dict:
        with self._lock:
            raw_c = self.raw_chars
            comp_c = self.compressed_chars
            saved_c = max(0, raw_c - comp_c)
            saved_pct = round((saved_c * 100.0 / raw_c), 1) if raw_c > 0 else 0.0
            raw_tok = _estimate_tokens("x" * raw_c) if raw_c else 0
            comp_tok = _estimate_tokens("x" * comp_c) if comp_c else 0
            return {
                "enabled": bool(self.enabled),
                "mode": "headroom-ai+ccr" if self.headroom_pkg_installed else "builtin-ccr",
                "headroom_pkg_installed": bool(self.headroom_pkg_installed),
                "budget_chars": int(self.default_budget_chars),
                "calls": int(self.calls),
                "raw_chars": int(raw_c),
                "compressed_chars": int(comp_c),
                "saved_chars": int(saved_c),
                "raw_est_tokens": int(raw_tok),
                "compressed_est_tokens": int(comp_tok),
                "saved_tokens": int(max(0, raw_tok - comp_tok)),
                "saved_pct": saved_pct,
                "ccr_entries": len(self._ccr),
                "ccr_keys": [
                    {"id": k, "label": v["label"], "ts": v["ts"], "raw_chars": v["raw_chars"], "comp_chars": v["comp_chars"]}
                    for k, v in list(reversed(list(self._ccr.items())))[:16]
                ],
                "recent": list(reversed(self.recent)),
            }


HEADROOM_ENGINE = HeadroomEngine()


class TaskObserverStore:
    """Thread-safe real-time store tracking every Jarvis task, step, queue item, cursor & system snapshot."""

    def __init__(self, max_history: int = 40):
        self._lock = threading.Lock()
        self._started_ts = time.time()
        self._max_history = max_history
        self._seq = 0
        self.active_task = None
        self.queue = []
        self.history = []
        self.cursor = {"x": 0, "y": 0, "label": "IDLE", "ts": ""}
        self.server_url = ""
        self._sys_cache = None
        self._sys_cache_ts = 0.0

    def start_task(self, cmd: str, mode: str = "AUTO", provider: str = "") -> str:
        with self._lock:
            self._seq += 1
            tid = f"T{self._seq:04d}"
            task = {
                "id": tid,
                "cmd": str(cmd or "")[:180],
                "mode": str(mode or "AUTO"),
                "status": "running",
                "provider": str(provider or ""),
                "started_at": datetime.now().strftime("%H:%M:%S"),
                "started_ts": time.time(),
                "elapsed_s": 0.0,
                "steps": [],
                "reply": "",
                "tool_calls": 0,
            }
            self.active_task = task
            return tid

    def update_meta(self, task_id: str, mode: str = None, provider: str = None):
        with self._lock:
            if self.active_task and self.active_task["id"] == task_id:
                if mode is not None:
                    self.active_task["mode"] = str(mode)
                if provider is not None:
                    self.active_task["provider"] = str(provider)

    def log_step(self, step_text: str, task_id: str = None, kind: str = "step"):
        clean = re.sub(r"\\s+", " ", str(step_text or "").strip())[:140]
        if not clean:
            return
        ts = datetime.now().strftime("%H:%M:%S")
        with self._lock:
            tgt = self.active_task if (task_id is None or (self.active_task and self.active_task["id"] == task_id)) else None
            if tgt is None:
                return
            if tgt["steps"] and tgt["steps"][-1]["text"] == clean:
                return
            tgt["steps"].append({"ts": ts, "kind": kind, "text": clean})
            if len(tgt["steps"]) > 60:
                tgt["steps"] = tgt["steps"][-60:]
            if clean.startswith("Step "):
                tgt["tool_calls"] = max(tgt["tool_calls"] + 1, len([s for s in tgt["steps"] if s["text"].startswith("Step ")]))

    def set_cursor(self, x: int, y: int, label: str = "ACTION"):
        with self._lock:
            self.cursor = {
                "x": int(x),
                "y": int(y),
                "label": str(label or "ACTION")[:14],
                "ts": datetime.now().strftime("%H:%M:%S"),
            }

    def set_queue(self, items: list):
        with self._lock:
            self.queue = [str(x)[:120] for x in (items or [])[:20]]

    def finish_task(self, task_id: str, status: str = "done", reply: str = "", elapsed_s: float = None, provider: str = ""):
        with self._lock:
            if not self.active_task or self.active_task["id"] != task_id:
                return
            t = self.active_task
            t["status"] = str(status or "done")
            t["reply"] = str(reply or "")[:240]
            if provider:
                t["provider"] = str(provider)
            t["elapsed_s"] = round(float(elapsed_s if elapsed_s is not None else (time.time() - t["started_ts"])), 2)
            t["finished_at"] = datetime.now().strftime("%H:%M:%S")
            self.history.insert(0, t)
            if len(self.history) > self._max_history:
                self.history = self.history[:self._max_history]
            self.active_task = None

    def get_system_cached(self) -> dict:
        now = time.time()
        if self._sys_cache is None or (now - self._sys_cache_ts) >= 1.5:
            try:
                self._sys_cache = get_system_telemetry()
            except Exception:
                self._sys_cache = {"cpu_pct": 0, "ram_pct": 0, "disk_pct": 0, "battery_pct": None, "charging": None, "uptime_str": "—"}
            self._sys_cache_ts = now
        return dict(self._sys_cache)

    def snapshot(self) -> dict:
        sys_d = self.get_system_cached()
        with self._lock:
            active_copy = None
            if self.active_task:
                active_copy = dict(self.active_task)
                active_copy["elapsed_s"] = round(time.time() - active_copy["started_ts"], 2)
                active_copy["steps"] = list(active_copy["steps"])
            hist_copy = [dict(x, steps=list(x.get("steps", []))) for x in self.history[:30]]
            done_n = sum(1 for x in self.history if x.get("status") == "done")
            err_n = sum(1 for x in self.history if x.get("status") == "error")
            can_n = sum(1 for x in self.history if x.get("status") == "cancelled")
            q_copy = list(self.queue)
            cur_copy = dict(self.cursor)
            url_copy = self.server_url
        return {
            "ok": True,
            "service": "jarvis-task-observer",
            "version": "27.5",
            "server_url": url_copy,
            "uptime_s": int(time.time() - self._started_ts),
            "counts": {
                "active": 1 if active_copy else 0,
                "queued": len(q_copy),
                "done": done_n,
                "error": err_n,
                "cancelled": can_n,
                "total": done_n + err_n + can_n + (1 if active_copy else 0),
            },
            "active_task": active_copy,
            "queue": q_copy,
            "history": hist_copy,
            "cursor": cur_copy,
            "headroom": HEADROOM_ENGINE.stats(),
            "system": sys_d,
        }


TASK_OBSERVER = TaskObserverStore()

_OBSERVER_HTML_TEMPLATE = (
    "<!doctype html><html lang='en'><head><meta charset='utf-8'>"
    "<meta name='viewport' content='width=device-width,initial-scale=1'>"
    "<title>Jarvis Task Observer &amp; Headroom</title>"
    "<style>"
    ":root{--bg:#040811;--card:#0a1322;--bd:#17324d;--tx:#e6f6ff;--mut:#7aa2bd;--cy:#38bdf8;--ok:#34d399;--warn:#f59e0b;--err:#fb7185;--vi:#a78bfa}"
    "*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at top,#0b1e36,#040811 58%);color:var(--tx);font-family:'Segoe UI',system-ui,sans-serif;font-size:13px;min-height:100vh;padding:18px}"
    ".wrap{max-width:1180px;margin:0 auto}.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}"
    "h1{margin:0;font-size:18px;letter-spacing:.3px;display:flex;align-items:center;gap:10px}.dot{width:10px;height:10px;border-radius:50%;background:var(--ok);box-shadow:0 0 12px var(--ok)}"
    ".sub{color:var(--mut);font-size:12px;margin-top:2px}.btn{background:#0f2238;color:var(--tx);border:1px solid var(--bd);border-radius:9px;padding:7px 13px;cursor:pointer;font-weight:600;font-size:12px}.btn:hover{border-color:var(--cy)}.btn.danger{border-color:#7f1d1d;color:#fecdd3;background:#2a0f18}"
    ".grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}"
    ".main{display:grid;grid-template-columns:1.35fr 1fr;gap:14px}"
    "@media(max-width:900px){.grid{grid-template-columns:repeat(2,1fr)}.main{grid-template-columns:1fr}}"
    ".card{background:rgba(10,19,34,.92);border:1px solid var(--bd);border-radius:14px;padding:14px;backdrop-filter:blur(8px)}"
    ".k{color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.6px}.v{font-size:22px;font-weight:700;margin-top:4px;font-variant-numeric:tabular-nums}"
    ".bar{height:6px;background:#0e2136;border-radius:99px;overflow:hidden;margin-top:7px}.bar>i{display:block;height:100%;background:linear-gradient(90deg,var(--cy),var(--vi));transition:width .35s}"
    ".sec{font-size:12px;font-weight:700;color:var(--cy);text-transform:uppercase;letter-spacing:.7px;margin:0 0 10px}"
    ".steps{max-height:220px;overflow:auto;font-family:Consolas,monospace;font-size:11.5px;background:#060d18;border:1px solid #122940;border-radius:10px;padding:9px}"
    ".st{padding:3px 0;border-bottom:1px solid rgba(23,50,77,.35)}.st:last-child{border-bottom:0}.ts{color:var(--mut);margin-right:8px}"
    ".pill{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:700}.running{background:rgba(56,189,248,.16);color:var(--cy)}.done{background:rgba(52,211,153,.16);color:var(--ok)}.error{background:rgba(251,113,133,.16);color:var(--err)}.cancelled{background:rgba(245,158,11,.16);color:var(--warn)}"
    "table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid rgba(23,50,77,.45);vertical-align:top}th{color:var(--mut);font-size:10.5px;text-transform:uppercase}"
    "textarea{width:100%;min-height:74px;background:#060d18;color:var(--tx);border:1px solid var(--bd);border-radius:9px;padding:8px;font-family:Consolas,monospace;font-size:11.5px}"
    "pre{margin:8px 0 0;max-height:130px;overflow:auto;background:#060d18;border:1px solid #122940;border-radius:9px;padding:8px;font-size:11px;white-space:pre-wrap;color:#cde8fb}"
    ".row{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}.mut{color:var(--mut);font-size:11.5px}.mono{font-family:Consolas,monospace}"
    "</style></head><body><div class='wrap'>"
    "<div class='top'><div><h1><span class='dot'></span>Jarvis Task Observer &amp; Headroom</h1>"
    "<div class='sub' id='hdrSub'>Localhost server active — auto-syncing every 1.2s</div></div>"
    "<div class='row' style='margin:0'><span class='mut mono' id='curPos'>Cursor: IDLE</span>"
    "<button class='btn danger' onclick='cancelTask()'>Stop Active Task</button></div></div>"
    "<div class='grid'>"
    "<div class='card'><div class='k'>Tasks Completed / Error</div><div class='v' id='kTasks'>0 / 0</div><div class='mut' id='kQueue'>Queue: 0</div></div>"
    "<div class='card'><div class='k'>Headroom Tokens Saved</div><div class='v' id='kSaved' style='color:var(--ok)'>0%</div><div class='mut' id='kTok'>0 tokens saved (0 calls)</div></div>"
    "<div class='card'><div class='k'>System Headroom (CPU / RAM)</div><div class='v' id='kSys'>—</div><div class='bar'><i id='bRam' style='width:0%'></i></div></div>"
    "<div class='card'><div class='k'>Battery &amp; Disk C:</div><div class='v' id='kBat'>—</div><div class='mut' id='kUpt'>Uptime: —</div></div>"
    "</div>"
    "<div class='main'>"
    "<div style='display:flex;flex-direction:column;gap:14px'>"
    "<div class='card'><div class='sec'>Active Task &amp; Live Steps</div><div id='actBox' class='mut'>Idle — ready for next command, Sir.</div><div class='steps' id='actSteps' style='margin-top:8px'></div></div>"
    "<div class='card'><div class='sec'>Task History</div><div style='overflow:auto;max-height:310px'><table><thead><tr><th>ID</th><th>Mode</th><th>Command</th><th>Status</th><th>Time</th></tr></thead><tbody id='histBody'></tbody></table></div></div>"
    "</div>"
    "<div style='display:flex;flex-direction:column;gap:14px'>"
    "<div class='card'><div class='sec'>Headroom Context Lab &amp; CCR Cache</div>"
    "<div class='mut' id='hrMeta'>Mode: builtin-ccr</div>"
    "<textarea id='hrIn' placeholder='Paste a long prompt, JSON array, or log block to test Headroom compression...'></textarea>"
    "<div class='row'><button class='btn' onclick='runCompress()'>Compress with Headroom</button><span class='mut mono' id='hrOutMeta'></span></div>"
    "<pre id='hrOut' style='display:none'></pre>"
    "<div class='sec' style='margin-top:14px'>Recent CCR Snapshots (Click to Retrieve)</div>"
    "<div id='ccrList' class='mut'>No compressed chunks cached yet.</div>"
    "</div>"
    "<div class='card'><div class='sec'>Pending Queue</div><div id='qList' class='mut'>Queue is empty.</div></div>"
    "</div></div></div>"
    "<script>"
    "var OBS_TOKEN='__OBS_TOKEN__';"
    "function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\\x22/g,'&quot;');}"
    "function refresh(){"
    "fetch('/api/state').then(function(r){return r.json();}).then(function(d){"
    "document.getElementById('hdrSub').textContent='v'+d.version+' · '+d.server_url+' · Uptime '+d.uptime_s+'s · 100% Localhost';"
    "document.getElementById('curPos').textContent='Cursor: '+d.cursor.label+' ('+d.cursor.x+','+d.cursor.y+')';"
    "document.getElementById('kTasks').textContent=d.counts.done+' / '+d.counts.error;"
    "document.getElementById('kQueue').textContent='Active: '+d.counts.active+' · Queue: '+d.counts.queued+' · Cancelled: '+d.counts.cancelled;"
    "var hr=d.headroom;"
    "document.getElementById('kSaved').textContent=hr.saved_pct+'%';"
    "document.getElementById('kTok').textContent=hr.saved_tokens+' tok saved · '+hr.calls+' runs · CCR '+hr.ccr_entries;"
    "document.getElementById('hrMeta').textContent='Engine: '+hr.mode+' · Budget: '+hr.budget_chars+' chars · Pkg headroom-ai: '+(hr.headroom_pkg_installed?'installed':'optional');"
    "var sy=d.system;"
    "document.getElementById('kSys').textContent=(sy.cpu_pct!=null?sy.cpu_pct+'%':'—')+' / '+(sy.ram_pct!=null?sy.ram_pct+'%':'—');"
    "document.getElementById('bRam').style.width=Math.min(100,Number(sy.ram_pct||0))+'%';"
    "var bat=sy.battery_pct!=null?(sy.battery_pct+'%'+(sy.charging?' ⚡':'')):'AC';"
    "document.getElementById('kBat').textContent=bat+' · '+(sy.disk_pct!=null?sy.disk_pct+'%':'—');"
    "document.getElementById('kUpt').textContent='PC Uptime: '+(sy.uptime_str||'—');"
    "var act=d.active_task;"
    "var ab=document.getElementById('actBox'),st=document.getElementById('actSteps');"
    "if(act){"
    "ab.innerHTML='<span class=\\"pill running\\">RUNNING</span> <b class=\\"mono\\">'+esc(act.id)+'</b> · '+esc(act.mode)+' · '+esc(act.elapsed_s)+'s<div style=\\"margin-top:5px;color:var(--tx)\\">'+esc(act.cmd)+'</div>';"
    "st.innerHTML=(act.steps||[]).slice(-30).reverse().map(function(x){return '<div class=\\"st\\"><span class=\\"ts\\">'+esc(x.ts)+'</span>'+esc(x.text)+'</div>';}).join('')||'<div class=\\"mut\\">Waiting for first step...</div>';"
    "}else{ab.textContent='Idle — ready for next command, Sir.';st.innerHTML='<div class=\\"mut\\">No active step stream.</div>';}"
    "var hb=document.getElementById('histBody');"
    "hb.innerHTML=(d.history||[]).map(function(t){return '<tr><td class=\\"mono\\">'+esc(t.id)+'</td><td>'+esc(t.mode)+'</td><td>'+esc(t.cmd)+'</td><td><span class=\\"pill '+esc(t.status)+'\\">'+esc(t.status)+'</span></td><td class=\\"mono\\">'+esc(t.elapsed_s)+'s</td></tr>';}).join('')||'<tr><td colspan=\\"5\\" class=\\"mut\\">No tasks recorded yet.</td></tr>';"
    "var ql=document.getElementById('qList');"
    "ql.innerHTML=(d.queue||[]).length?d.queue.map(function(q,i){return '<div class=\\"st\\">#'+(i+1)+' · '+esc(q)+'</div>';}).join(''):'Queue is empty.';"
    "var cl=document.getElementById('ccrList');"
    "cl.innerHTML=(hr.ccr_keys||[]).length?hr.ccr_keys.map(function(k){return '<div class=\\"st\\" data-ccr=\\"'+esc(k.id)+'\\" style=\\"cursor:pointer\\"><b class=\\"mono\\" style=\\"color:var(--cy)\\">'+esc(k.id)+'</b> · '+esc(k.label)+' ('+k.raw_chars+'→'+k.comp_chars+' chars)</div>';}).join(''):'No compressed chunks cached yet.';"
    "cl.onclick=function(ev){var el=ev.target.closest('[data-ccr]');if(el)loadCcr(el.getAttribute('data-ccr'));};"
    "}).catch(function(){});}"
    "function cancelTask(){fetch('/api/cancel',{method:'POST',headers:{'X-Observer-Token':OBS_TOKEN}}).then(refresh);}"
    "function runCompress(){var t=document.getElementById('hrIn').value;if(!t.trim())return;"
    "fetch('/api/headroom/compress',{method:'POST',headers:{'Content-Type':'application/json','X-Observer-Token':OBS_TOKEN},body:JSON.stringify({text:t,max_chars:700})})"
    ".then(function(r){return r.json();}).then(function(res){"
    "var o=document.getElementById('hrOut');o.style.display='block';o.textContent=res.compressed||'';"
    "document.getElementById('hrOutMeta').textContent=res.raw_chars+'→'+res.comp_chars+' chars (saved '+res.saved_pct+'%)'+(res.ccr_id?' · '+res.ccr_id:'');"
    "refresh();});}"
    "function loadCcr(id){fetch('/api/headroom/retrieve?id='+encodeURIComponent(id)).then(function(r){return r.json();}).then(function(res){"
    "var o=document.getElementById('hrOut');o.style.display='block';o.textContent=res.raw||'(not found)';"
    "document.getElementById('hrOutMeta').textContent='Retrieved original CCR: '+id;});}"
    "refresh();setInterval(refresh,1200);"
    "</script></body></html>"
)


class TaskObserverServer:
    """Safe localhost-only (127.0.0.1) Task Observer HTTP server + Headroom dashboard."""

    def __init__(self, port: int = 8788, on_cancel=None):
        self.requested_port = int(port or 8788)
        self.port = self.requested_port
        self.on_cancel = on_cancel
        self.token = _obs_secrets.token_hex(16)
        self._httpd = None
        self._thread = None
        self.url = ""

    def start(self) -> str:
        srv_ref = self
        html_bytes = _OBSERVER_HTML_TEMPLATE.replace("__OBS_TOKEN__", self.token).encode("utf-8")

        class _Handler(_ObsBaseHandler):
            def log_message(self, _fmt, *_args):
                return

            def _send_json(self, code: int, payload: dict):
                body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
                self.send_response(code)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def _check_post_auth(self) -> bool:
                tok = self.headers.get("X-Observer-Token", "")
                return bool(tok) and _obs_secrets.compare_digest(tok, srv_ref.token)

            def do_GET(self):
                parsed = _obs_urlparse(self.path)
                p = parsed.path
                if p == "/" or p == "/index.html":
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("X-Frame-Options", "DENY")
                    self.send_header("Content-Length", str(len(html_bytes)))
                    self.end_headers()
                    self.wfile.write(html_bytes)
                    return
                if p == "/health":
                    hr = HEADROOM_ENGINE.stats()
                    self._send_json(200, {"ok": True, "service": "jarvis-task-observer", "port": srv_ref.port, "headroom_saved_pct": hr["saved_pct"]})
                    return
                if p == "/api/state":
                    self._send_json(200, TASK_OBSERVER.snapshot())
                    return
                if p == "/api/tasks":
                    sn = TASK_OBSERVER.snapshot()
                    self._send_json(200, {"counts": sn["counts"], "active_task": sn["active_task"], "queue": sn["queue"], "history": sn["history"]})
                    return
                if p == "/api/headroom":
                    self._send_json(200, HEADROOM_ENGINE.stats())
                    return
                if p == "/api/headroom/retrieve":
                    qs = _obs_parse_qs(parsed.query)
                    cid = (qs.get("id") or [""])[0]
                    ent = HEADROOM_ENGINE.retrieve(cid)
                    if not ent:
                        self._send_json(404, {"ok": False, "error": "CCR entry not found"})
                        return
                    self._send_json(200, {"ok": True, "id": cid, "raw": ent["raw"], "label": ent["label"], "ts": ent["ts"]})
                    return
                if p == "/api/system":
                    self._send_json(200, TASK_OBSERVER.get_system_cached())
                    return
                self._send_json(404, {"ok": False, "error": "Not found"})

            def do_POST(self):
                if not self._check_post_auth():
                    self._send_json(403, {"ok": False, "error": "Missing or invalid observer token"})
                    return
                parsed = _obs_urlparse(self.path)
                p = parsed.path
                if p == "/api/cancel":
                    if callable(srv_ref.on_cancel):
                        try:
                            srv_ref.on_cancel()
                        except Exception:
                            pass
                    self._send_json(200, {"ok": True, "action": "cancel_requested"})
                    return
                if p == "/api/headroom/compress":
                    try:
                        cl = int(self.headers.get("Content-Length", "0") or "0")
                    except Exception:
                        cl = 0
                    if cl <= 0 or cl > 131072:
                        self._send_json(400, {"ok": False, "error": "Payload must be 1..131072 bytes"})
                        return
                    try:
                        data = json.loads(self.rfile.read(cl).decode("utf-8", errors="ignore"))
                    except Exception:
                        self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                        return
                    raw_txt = str(data.get("text", "") or "")
                    max_c = max(120, min(8000, int(data.get("max_chars", 700) or 700)))
                    comp, cid = HEADROOM_ENGINE.compress(raw_txt, label="lab", max_chars=max_c)
                    rl, clen = len(raw_txt), len(comp)
                    pct = round(max(0.0, (rl - clen) * 100.0 / rl), 1) if rl else 0.0
                    self._send_json(200, {"ok": True, "compressed": comp, "ccr_id": cid, "raw_chars": rl, "comp_chars": clen, "saved_pct": pct})
                    return
                self._send_json(404, {"ok": False, "error": "Not found"})

        for candidate in range(self.requested_port, self.requested_port + 10):
            try:
                httpd = _ObsHTTPServer(("127.0.0.1", candidate), _Handler)
                self._httpd = httpd
                self.port = candidate
                self.url = f"http://127.0.0.1:{candidate}"
                TASK_OBSERVER.server_url = self.url
                self._thread = threading.Thread(target=httpd.serve_forever, daemon=True)
                self._thread.start()
                print(f"[Observer] Live Task Observer & Headroom server running at {self.url}", flush=True)
                return self.url
            except OSError:
                continue
        print("[Observer] Could not bind localhost ports 8788..8797 — running without HTTP server.", flush=True)
        return ""

    def stop(self):
        httpd = self._httpd
        self._httpd = None
        if httpd is not None:
            try:
                httpd.shutdown()
                httpd.server_close()
            except Exception:
                pass


def is_observer_or_headroom_query(cmd: str) -> bool:
    """Match commands asking to open/inspect Task Observer server or Headroom stats."""
    low = (cmd or "").lower().strip()
    if not low:
        return False
    return bool(re.search(
        r"\\b(?:task\\s*observer|observer\\s*server|observer\\s*(?:dashboard|panel|kholo|open|dikhao|status)|"
        r"head\\s*room|headroom\\s*(?:status|stats|dikhao|kholo|open|check|kitna)|tokens?\\s+saved)\\b",
        low,
    ))


def build_agent_task(cmd: str, recent_context: str = "") -> str:
    """Ultra-compact low-token contract: Headroom CCR context compression + tab reuse + Gemini≠AI Studio safety."""
    ctx_cap = 480 if _wants_last_assistant_prompt(cmd) else 140
    comp_ctx, _cid = HEADROOM_ENGINE.compress(recent_context, label="agent_ctx", max_chars=ctx_cap) if recent_context else ("", None)
    ctx_line = f"\\n[Ctx: {comp_ctx}]" if comp_ctx else ""
    learned = get_relevant_learned_hints(cmd)
    comp_learn, _lid = HEADROOM_ENGINE.compress(learned, label="agent_mem", max_chars=320) if learned else ("", None)
    learn_block = f"\\n[MEMORY]\\n{comp_learn}" if comp_learn else ""
    return (
        f"{cmd.strip()}{ctx_line}{learn_block}\\n\\n"
        "[RULES:\\n"
        "1. Complete ALL steps & verify final title before done_tool.\\n"
        "2. TAB REUSE: Switch to existing YouTube/WhatsApp/Gmail tab (NO duplicate Ctrl+T unless 'new tab').\\n"
        "3. NOTEPAD SAFETY (Win11 Anti-Garble): NEVER Type() long text (>60 chars) character-by-character into Win11 Notepad (it drops/repeats keys like 'nnnnnnt'!). Save UTF-8 .txt via PowerShell Set-Content/python and open with notepad.exe <file>, OR use Set-Clipboard + Ctrl+V! Always open a NEW file (Ctrl+N) for a DIFFERENT topic so prompts never mash together. NEVER press Ctrl+N when saving/renaming an already-open '*' file.\\n"
        "4. VIDEO: If button says 'Pause', it's ALREADY playing (never press Space/K); click 'Skip Ad' if shown.\\n"
        "5. ADDRESS BAR / URL: ALWAYS Shortcut('ctrl+l'), Shortcut('ctrl+a'), Shortcut('backspace'), Type(exact_url, clear=False, press_enter=True) ONCE! NEVER append onto an existing URL, NEVER use clear=False on an unselected address bar, and NEVER type the same URL twice.\\n"
        "6. GEMINI SAFETY: When Sir says 'Google Gemini' or 'Gemini', NEVER click or type into 'Google AI Studio' (aistudio.google.com) or 'Jarvis Dynamic Island' tabs! Always use https://gemini.google.com in a new tab (or an existing 'Google Gemini' tab that is NOT AI Studio). If [Ctx] holds a prompt, paste THAT exact prompt — never invent a different one!\\n"
        "7. VS CODE / TEXTBOX / TOOLS: NEVER blindly press Alt+F4 on VS Code! Save Untitled HTML with Ctrl+S -> Alt+N -> filename.html -> Enter, then launch the real saved file path in Chrome. Replace box text via Click -> Shortcut('ctrl+a') -> Shortcut('backspace') -> Type(clear=False) ONCE (max 2 tries). For Google search in Chrome, Ctrl+T + step 5 with https://www.google.com/search?q=... Never touch Jarvis windows. Reply in 1 crisp Hinglish sentence to Sir.]"
    )


def is_live_status_query(cmd: str) -> bool:
    """Match on-demand task progress questions without interrupting the active agent."""
    low = (cmd or "").lower().strip()
    if not low:
        return False
    return bool(re.search(
        r"\\b(?:kya\\s+kar\\s+rah[ea]\\s+ho|abhi\\s+kya\\s+(?:kar|ho)\\s+rah\\w*|what\\s+(?:are\\s+you|you\\s+are|r\\s+u)\\s+doing|what'?s\\s+happening|kaun\\s*sa\\s+step|which\\s+step|live\\s+status|kitna\\s+(?:hua|ho\\s+gaya)|progress\\s*(?:bata\\w*|kya|dikha\\w*)?)\\b",
        low,
    ))


def is_system_status_query(cmd: str) -> bool:
    """Match PC hardware/battery/RAM/CPU status checks (handled 100% locally with 0 API tokens!)."""
    low = (cmd or "").lower().strip()
    if not low:
        return False
    return bool(re.search(
        r"\\b(?:system\\s+status|pc\\s+status|laptop\\s+status|system\\s+info|pc\\s+info|laptop\\s+info|hardware\\s+status|"
        r"battery\\s*(?:status|kitna|kitni|percent|percentage|level|check|dikha\\w*|bata\\w*|show)?|"
        r"(?:ram|cpu|disk|storage)\\s+(?:status|usage|kitna|kitni|check|dikha\\w*|bata\\w*|show)|"
        r"charge\\s+kitna|charging\\s+status|status\\s+bata\\w*|status\\s+(?:ko\\s+)?dikha\\w*)\\b",
        low,
    )) and not bool(re.search(r"\\b(?:whatsapp|instagram|task\\s+status|queue\\s+status|live\\s+status)\\b", low))


def is_mute_self_command(cmd: str) -> str:
    """Return 'mute', 'unmute', or '' when Sir asks Jarvis to mute/unmute itself (not Windows volume)."""
    low = (cmd or "").lower().strip()
    if re.search(r"\\b(?:unmute\\s+yourself|apna\\s+mic\\s+(?:on|chalu)|khud\\s+ko\\s+unmute|bolna\\s+(?:on|chalu|shuru)|speak\\s+replies?\\s+on)\\b", low):
        return "unmute"
    if re.search(r"\\b(?:mute\\s+yourself|apna\\s+mic\\s+(?:band|off)|khud\\s+ko\\s+mute|bolna\\s+(?:band|off)|speak\\s+replies?\\s+off|apni\\s+awa+z\\s+band)\\b", low):
        return "mute"
    return ""


def is_open_chat_history_command(cmd: str) -> bool:
    low = (cmd or "").lower().strip()
    return bool(re.search(
        r"\\b(?:open|show|khol\\w*|dikha\\w*)\\s+(?:your\\s+|apni\\s+|my\\s+|meri\\s+)?chat\\s+history\\b|\\b(?:your|apni|purani)\\s+chat(?:\\s+history)?\\s+(?:khol\\w*|dikha\\w*|open|show)\\b",
        low,
    ))


def is_what_learned_command(cmd: str) -> bool:
    low = (cmd or "").lower().strip()
    return bool(re.search(
        r"\\b(?:what\\s+(?:did|have)\\s+you\\s+learn\\w*|kya\\s*(?:kya\\s*)?(?:learn|seekh\\w*|sikh\\w*)\\s*(?:kiya|hai)?|what\\s+do\\s+you\\s+remember|kya\\s*(?:kya\\s*)?yaad\\s+rakh\\w*)\\b",
        low,
    ))


def format_learned_summary(data: dict) -> str:
    contacts = (data or {}).get("contacts") or {}
    skills = (data or {}).get("skills") or []
    notes = (data or {}).get("notes") or []
    parts = []
    if contacts:
        c_list = ", ".join(f"{k} -> {v}" for k, v in list(contacts.items())[:5])
        parts.append(f"{len(contacts)} contact alias ({c_list})")
    else:
        parts.append("0 contact aliases")
    if skills:
        s_list = ", ".join(str(s.get("title", "skill"))[:24] for s in skills[:4])
        parts.append(f"{len(skills)} workflows ({s_list})")
    else:
        parts.append("0 workflows")
    if notes:
        parts.append(f"{len(notes)} saved notes (latest: {str(notes[-1])[:42]})")
    return "Sir, maine abhi tak yaad rakha hai: " + "; ".join(parts) + "."


def elevenlabs_has_active_key(keys: list, cooldown_fn=None) -> bool:
    """Return True only if at least one ElevenLabs key is not currently on cooldown."""
    if not keys:
        return False
    check = cooldown_fn or _is_cooled_down
    return any(not check(f"eleven:{slot_num}") for slot_num, _api_key in keys)


CHAT_HONESTY_GUARD = (
    "\\n[Note: Only if Sir explicitly asks you to perform a click/app action right now, politely say to repeat it clearly as a command; "
    "do NOT mention 'text chat mode' during normal conversation, greetings, opinions, or API questions.]"
)


def generate_live_ack(
    cmd: str,
    gemini_model: str = "gemini-3.5-flash-lite",
    nvidia_model: str = "nvidia/nemotron-3.5-super-vl-120b-a12b",
    openrouter_model: str = "google/gemma-4-31b-it:free",
    use_llm: bool = False,
) -> str:
    """Instant 0-token personalized Hinglish ack (optional LLM call only when use_llm=True)."""
    short_cmd = re.sub(r"\\s+", " ", (cmd or "").strip())
    low = short_cmd.lower()
    if "whatsapp" in low:
        fallback = "Ji Sir, abhi WhatsApp par kaam shuru kar raha hoon."
    elif "gemini" in low:
        fallback = "Ji Sir, abhi Gemini open karke prompt handle kar raha hoon."
    elif "youtube" in low:
        fallback = "Ji Sir, abhi YouTube par play kar raha hoon."
    elif "notepad" in low:
        fallback = "Ji Sir, abhi Notepad mein kaam kar raha hoon."
    elif "chrome" in low:
        fallback = "Ji Sir, abhi Chrome mein search kar raha hoon."
    else:
        fallback = f"Ji Sir, abhi {short_cmd[:42]} kar raha hoon." if len(short_cmd) <= 44 else "Ji Sir, abhi aapka kaam shuru kar diya hai."
    if not use_llm:
        return fallback
    load_dotenv(ENV_FILE, override=False)
    g_key = os.getenv("GEMINI_API_KEY", "").strip()
    n_key = os.getenv("NVIDIA_API_KEY", "").strip()
    or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    sys_msg = (
        "Reply in EXACTLY 1 short Hinglish sentence (max 15 words) confirming you're starting Sir's PC task. No markdown."
    )
    payload_msgs = [{"role": "system", "content": sys_msg}, {"role": "user", "content": short_cmd[:90]}]
    providers = []
    if g_key and not _is_cooled_down(f"gemini:{gemini_model}"):
        providers.append(("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", g_key, gemini_model, {}))
    if n_key and not _is_cooled_down(f"nvidia:{nvidia_model}"):
        providers.append(("https://integrate.api.nvidia.com/v1/chat/completions", n_key, nvidia_model, {}))
    if or_key and not _is_cooled_down(f"or:{openrouter_model}"):
        providers.append(("https://openrouter.ai/api/v1/chat/completions", or_key, openrouter_model, {"HTTP-Referer": "https://jarvis-desktop.local", "X-Title": "Jarvis Dynamic Island"}))
    for url, key, mdl, extra_hdrs in providers:
        try:
            r = _HTTP_SESSION.post(
                url,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}", **extra_hdrs},
                json={"model": mdl, "messages": payload_msgs, "temperature": 0.4, "max_tokens": 45},
                timeout=3.0,
            )
            if r.ok:
                ch = ((r.json() or {}).get("choices") or [{}])[0]
                txt = strip_markdown(str((ch.get("message") or {}).get("content") or "")).strip('" ')
                if txt and len(txt) <= 160:
                    return txt
        except Exception:
            continue
    return fallback


def narrate_tool_step(tool_call_text: str, last_thinking: str = "") -> str:
    """Turn a raw windows-use Tool Call line into a short, natural spoken Hinglish progress update."""
    tc = (tool_call_text or "").strip()
    th = (last_thinking or "").lower()
    m_app = re.search(r"App\\(.*?mode=['\\\"]?(switch|launch)['\\\"]?.*?name=['\\\"]?([^'\\\"),]+)", tc, re.IGNORECASE)
    if m_app:
        mode = m_app.group(1).lower()
        name = re.sub(r"\\s*-\\s*Google Chrome$", "", m_app.group(2).strip())[:32]
        return f"Sir, {name} {'par switch kar raha hoon' if mode == 'switch' else 'open kar raha hoon'}."
    if re.search(r"Shortcut\\(.*ctrl\\+t", tc, re.IGNORECASE):
        return "Sir, naya tab khol raha hoon."
    if re.search(r"Shortcut\\(.*ctrl\\+l", tc, re.IGNORECASE):
        return "Sir, address bar select kar raha hoon."
    if re.search(r"Shortcut\\(.*ctrl\\+w", tc, re.IGNORECASE):
        return "Sir, tab close kar raha hoon."
    if re.search(r"Shortcut\\(.*enter", tc, re.IGNORECASE):
        return "Sir, Enter press kar raha hoon."
    m_type = re.search(r"Type\\(.*?text=(.+?)(?:,\\s*(?:press_enter|clear)|\\))", tc, re.IGNORECASE)
    if m_type:
        typed = m_type.group(1).strip(" '\\\"")
        if "http" in typed.lower() or ".com" in typed.lower():
            return "Sir, link daal kar page khol raha hoon."
        return f"Sir, ab type kar raha hoon — {typed[:34]}."
    if tc.startswith("Click("):
        if any(w in th for w in ("send", "submit")):
            return "Sir, ab message send button click kar raha hoon."
        if "skip" in th:
            return "Sir, ad skip kar raha hoon."
        if any(w in th for w in ("play", "video")):
            return "Sir, video play kar raha hoon."
        if "search" in th:
            return "Sir, search box par click kar raha hoon."
        if "full screen" in th or "fullscreen" in th:
            return "Sir, full screen kar raha hoon."
        if "chat" in th or "contact" in th:
            return "Sir, chat open kar raha hoon."
        return "Sir, click karke aage badh raha hoon."
    if tc.startswith("Scroll("):
        return "Sir, neeche scroll karke check kar raha hoon." if "down" in tc.lower() else "Sir, upar scroll kar raha hoon."
    if tc.startswith("Wait("):
        return "Sir, page load hone ka thoda wait kar raha hoon."
    if tc.startswith("Move(") and "drag=true" in tc.lower():
        return "Sir, canvas par draw kar raha hoon."
    return ""


def chat_with_memory(
    user_msg: str,
    history_msgs: list,
    system_prompt: str,
    openrouter_model: str = "google/gemma-4-31b-it:free",
    nvidia_model: str = "nvidia/nemotron-3.5-super-vl-120b-a12b",
    gemini_model: str = "gemini-3.5-flash-lite",
    gemini_first: bool = True,
):
    """Fast direct multi-turn LLM call (Gemini AI Studio -> NVIDIA NIM -> OpenRouter) with crisp 8-msg context."""
    load_dotenv(ENV_FILE, override=False)
    g_key = os.getenv("GEMINI_API_KEY", "").strip()
    n_key = os.getenv("NVIDIA_API_KEY", "").strip()
    or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    if not g_key and not n_key and not or_key:
        return "Sir, pehle API Keys mein GEMINI_API_KEY, NVIDIA_API_KEY ya OPENROUTER_API_KEY save karein.", "none"

    effective_prompt = (system_prompt or DEFAULT_SYSTEM_PROMPT)
    if "do NOT mention 'text chat mode'" not in effective_prompt:
        effective_prompt = effective_prompt + CHAT_HONESTY_GUARD

    trimmed = [
        {"role": m["role"], "content": str(m["content"])}
        for m in history_msgs
        if m.get("role") in ("user", "assistant") and str(m.get("content", "")).strip()
    ][-4:]
    if not trimmed or trimmed[-1]["role"] != "user" or trimmed[-1]["content"] != user_msg:
        trimmed.append({"role": "user", "content": user_msg})
    trimmed = HEADROOM_ENGINE.compress_messages(trimmed, label="chat_ctx", max_chars_each=260)

    messages = [{"role": "system", "content": effective_prompt}] + trimmed
    errors = []

    # 0) Google AI Studio Gemini PRIMARY (smart cooldown skips exhausted/404 keys instantly!)
    if g_key and gemini_first and not _is_cooled_down(f"gemini:{gemini_model}"):
        try:
            r = _HTTP_SESSION.post(
                "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {g_key}"},
                json={"model": gemini_model, "messages": messages, "temperature": 0.55, "max_tokens": 380},
                timeout=14,
            )
            if r.ok:
                data = r.json() if r.content else {}
                first = ((data.get("choices") or [{}])[0]) if isinstance(data, dict) else {}
                raw_content = ((first.get("message") or {}).get("content")) or ""
                if isinstance(raw_content, list):
                    raw_content = " ".join(str(p.get("text", "")) for p in raw_content if isinstance(p, dict))
                reply = strip_markdown(str(raw_content), keep_bullets=True)
                if reply:
                    return reply, gemini_model
                errors.append(f"Gemini empty ({gemini_model})")
            else:
                if r.status_code == 429:
                    _set_cooldown(f"gemini:{gemini_model}", 1800 if "day" in (r.text or "").lower() else 60, "429")
                elif r.status_code == 404:
                    _set_cooldown(f"gemini:{gemini_model}", 3600, "404")
                elif r.status_code == 503:
                    _set_cooldown(f"gemini:{gemini_model}", 300, "503")
                errors.append(f"Gemini {r.status_code} ({gemini_model})")
        except Exception as exc:
            errors.append(f"Gemini timeout")

    # 1) Direct NVIDIA NIM (integrate.api.nvidia.com)
    if n_key and not _is_cooled_down(f"nvidia:{nvidia_model}"):
        try:
            r = _HTTP_SESSION.post(
                "https://integrate.api.nvidia.com/v1/chat/completions",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {n_key}",
                },
                json={"model": nvidia_model, "messages": messages, "temperature": 0.6, "max_tokens": 550},
                timeout=16,
            )
            if r.ok:
                data = r.json() if r.content else {}
                choices = data.get("choices") or []
                first = choices[0] if choices and isinstance(choices[0], dict) else {}
                msg_obj = first.get("message") or {}
                raw_content = msg_obj.get("content") or ""
                if isinstance(raw_content, list):
                    raw_content = " ".join(str(p.get("text", "")) for p in raw_content if isinstance(p, dict))
                reply = strip_markdown(str(raw_content), keep_bullets=True)
                if reply:
                    return reply, nvidia_model
                errors.append(f"NVIDIA empty ({nvidia_model.split('/')[-1]})")
            else:
                if r.status_code in (429, 503):
                    _set_cooldown(f"nvidia:{nvidia_model}", 120 if r.status_code == 503 else 60, str(r.status_code))
                errors.append(f"NVIDIA {r.status_code} ({nvidia_model.split('/')[-1]})")
        except Exception:
            errors.append("NVIDIA timeout")

    # 2) OpenRouter FALLBACK
    if or_key:
        or_cands = [openrouter_model] + [m for m in OPENROUTER_MODELS if m != openrouter_model]
        for orm in or_cands:
            if _is_cooled_down(f"or:{orm}"):
                continue
            try:
                r = _HTTP_SESSION.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {or_key}",
                        "HTTP-Referer": "https://jarvis-desktop.local",
                        "X-Title": "Jarvis Dynamic Island",
                    },
                    json={"model": orm, "messages": messages, "temperature": 0.5, "max_tokens": 700},
                    timeout=16,
                )
                if r.ok:
                    data = r.json() if r.content else {}
                    choices = data.get("choices") or []
                    first = choices[0] if choices and isinstance(choices[0], dict) else {}
                    msg_obj = first.get("message") or {}
                    raw_content = msg_obj.get("content") or ""
                    if isinstance(raw_content, list):
                        raw_content = " ".join(str(p.get("text", "")) for p in raw_content if isinstance(p, dict))
                    reply = strip_markdown(str(raw_content), keep_bullets=True)
                    if reply:
                        return reply, orm
                    errors.append(f"OR empty ({orm.split('/')[-1]})")
                else:
                    if r.status_code == 429:
                        _set_cooldown(f"or:{orm}", 60, "429")
                    errors.append(f"OR {r.status_code} ({orm.split('/')[-1]})")
                    if r.status_code == 401:
                        break
            except Exception:
                errors.append("OR timeout")
                break

    if not errors:
        return "Sir, abhi sabhi free APIs cooldown/quota par hain — API Keys → 'Test APIs' dabakar check karein.", "error"
    return f"Sir, reply nahi aa paya — {_friendly_api_error(' | '.join(errors))}", "error"


def _tap_vk(vk_code: int, times: int = 1):
    """Send a Windows virtual key tap safely via Win32 keybd_event (zero PowerShell quoting issues)."""
    if os.name != "nt":
        return
    user32 = ctypes.windll.user32
    KEYEVENTF_KEYUP = 0x0002
    for _ in range(max(1, times)):
        user32.keybd_event(vk_code, 0, 0, 0)
        user32.keybd_event(vk_code, 0, KEYEVENTF_KEYUP, 0)
        time.sleep(0.008)


def set_windows_volume_exact(percent: int):
    """Set master volume on Windows 10/11 accurately without clicking UI sliders or burning API quota."""
    pct = max(0, min(100, int(percent)))
    _tap_vk(0xAE, 50)
    time.sleep(0.03)
    steps_up = round(pct / 2)
    if steps_up > 0:
        _tap_vk(0xAF, steps_up)


def set_windows_brightness_exact(percent: int):
    """Set laptop screen brightness (0..100) via PowerShell WMI. Returns (ok, error_msg)."""
    pct = max(0, min(100, int(percent)))
    if os.name != "nt":
        return False, "windows_only"
    try:
        proc = subprocess.run(
            [
                "powershell", "-NoProfile", "-Command",
                f"(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1,{pct})",
            ],
            capture_output=True,
            text=True,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            timeout=6,
        )
        if proc.returncode == 0:
            return True, ""
        return False, ((proc.stderr or proc.stdout or "").strip()[:120] or "unsupported_display")
    except Exception as exc:
        return False, str(exc)[:120]


def adjust_windows_window(keyword: str, mode: str = "restore"):
    """Find a visible/minimized top-level window matching keyword and restore/maximize/minimize it via Win32."""
    if os.name != "nt":
        return False, ""
    kw = (keyword or "").strip().lower()
    if not kw:
        return False, ""
    user32 = ctypes.windll.user32
    WNDENUMPROC = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)
    matches = []

    def _cb(hwnd, _lp):
        if not user32.IsWindowVisible(hwnd):
            return True
        length = user32.GetWindowTextLengthW(hwnd)
        if length <= 0:
            return True
        buf = ctypes.create_unicode_buffer(length + 1)
        user32.GetWindowTextW(hwnd, buf, length + 1)
        title = buf.value.strip()
        tl = title.lower()
        if "jarvis dynamic island" in tl or "j.a.r.v.i.s. hud" in tl:
            return True
        if kw in tl:
            matches.append((hwnd, title))
        return True

    user32.EnumWindows(WNDENUMPROC(_cb), 0)
    if not matches:
        return False, ""
    target_hwnd, target_title = matches[0]
    if kw not in ("chrome", "youtube"):
        for h, t in matches:
            if "google chrome" not in t.lower():
                target_hwnd, target_title = h, t
                break
    try:
        if mode == "minimize":
            user32.ShowWindow(target_hwnd, 6)
        elif mode == "maximize":
            user32.ShowWindow(target_hwnd, 9)
            time.sleep(0.05)
            user32.ShowWindow(target_hwnd, 3)
            user32.SetForegroundWindow(target_hwnd)
        else:
            user32.ShowWindow(target_hwnd, 9)
            time.sleep(0.04)
            user32.SetForegroundWindow(target_hwnd)
        return True, target_title
    except Exception:
        return False, ""


WINDOW_APP_ALIASES = (
    ("capcut", "CapCut"),
    ("vs code", "Visual Studio Code"),
    ("vscode", "Visual Studio Code"),
    ("ms paint", "Paint"),
    ("paint", "Paint"),
    ("obs", "OBS"),
    ("brave", "Brave"),
    ("chrome", "Chrome"),
    ("notepad", "Notepad"),
    ("file explorer", "File Explorer"),
    ("file manager", "File Explorer"),
    ("word", "Word"),
    ("whatsapp", "WhatsApp"),
)


def _tap_combo(*vk_codes: int):
    """Send a short keyboard chord (e.g. Ctrl+W, Alt+F4, Alt+Left) safely via Win32."""
    if os.name != "nt":
        return
    user32 = ctypes.windll.user32
    KEYEVENTF_KEYUP = 0x0002
    for vk in vk_codes:
        user32.keybd_event(vk, 0, 0, 0)
        time.sleep(0.015)
    for vk in reversed(vk_codes):
        user32.keybd_event(vk, 0, KEYEVENTF_KEYUP, 0)
        time.sleep(0.012)


def _foreground_is_jarvis() -> bool:
    if os.name != "nt":
        return False
    try:
        user32 = ctypes.windll.user32
        hwnd = user32.GetForegroundWindow()
        if not hwnd:
            return False
        length = user32.GetWindowTextLengthW(hwnd)
        if length <= 0:
            return False
        buf = ctypes.create_unicode_buffer(length + 1)
        user32.GetWindowTextW(hwnd, buf, length + 1)
        tl = buf.value.lower()
        return "jarvis dynamic island" in tl or "j.a.r.v.i.s. hud" in tl
    except Exception:
        return False


_LAST_LAUNCHED_URLS = {}


def _launch_windows_target(target: str) -> bool:
    """Launch an app/URL with 3s dedup guard and focus-existing-window check to prevent duplicate tabs."""
    try:
        if os.name == "nt":
            if target.startswith("http://") or target.startswith("https://"):
                now = time.time()
                # Prevent duplicate tabs from rapid double-hear or repeated triggers
                if now - _LAST_LAUNCHED_URLS.get(target, 0.0) < 3.0:
                    return True
                # If opening a bare site homepage (not a search URL), focus an existing window first!
                bare_map = (
                    ("https://www.youtube.com", "youtube"),
                    ("https://chatgpt.com", "chatgpt"),
                    ("https://gemini.google.com", "gemini"),
                    ("https://web.whatsapp.com", "whatsapp"),
                )
                norm_t = target.rstrip("/").lower()
                for base_url, win_kw in bare_map:
                    if norm_t == base_url:
                        ok, _title = adjust_windows_window(win_kw, "restore")
                        if ok:
                            _LAST_LAUNCHED_URLS[target] = now
                            return True
                _LAST_LAUNCHED_URLS[target] = now
                webbrowser.open_new_tab(target)
                return True
            try:
                os.startfile(target)  # type: ignore[attr-defined]
                return True
            except Exception:
                subprocess.Popen(
                    ["powershell", "-NoProfile", "-Command", f"Start-Process '{target}'"],
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                )
                return True
        return True
    except Exception:
        return False


def _win32_move_cursor(x: int, y: int):
    if os.name == "nt":
        ctypes.windll.user32.SetCursorPos(int(x), int(y))


def _win32_left_click():
    if os.name == "nt":
        user32 = ctypes.windll.user32
        user32.mouse_event(0x0002, 0, 0, 0, 0)  # MOUSEEVENTF_LEFTDOWN
        time.sleep(0.015)
        user32.mouse_event(0x0004, 0, 0, 0, 0)  # MOUSEEVENTF_LEFTUP


def _win32_ctrl_zoom(steps: int):
    """Zoom active window via Win32 Ctrl + Mouse Wheel (positive=zoom in, negative=zoom out)."""
    if os.name == "nt" and steps != 0:
        user32 = ctypes.windll.user32
        user32.keybd_event(0x11, 0, 0, 0)  # VK_CONTROL down
        try:
            user32.mouse_event(0x0800, 0, 0, int(120 * steps), 0)  # MOUSEEVENTF_WHEEL
        finally:
            time.sleep(0.01)
            user32.keybd_event(0x11, 0, 0x0002, 0)  # VK_CONTROL up


class HandGestureController:
    """Optional webcam hand control (opencv-python + mediapipe<0.10.30).
    - Index finger (8) moves cursor smoothly
    - Thumb (4) + Index/First finger (8) pinch = Left Click (debounced)
    - Thumb (4) + Ring finger (16) pinch = Zoom IN (Ctrl + Wheel Up)
    - Thumb (4) + Pinky (20) pinch = Zoom OUT (Ctrl + Wheel Down)
    - Two hands both pinching Thumb+Index: move apart = Zoom IN, together = Zoom OUT
    """

    def __init__(self, on_status=None):
        self.on_status = on_status
        self.running = False
        self.move_cursor = True
        self.show_preview = True
        self.status_msg = "Stopped"
        self.last_error = ""
        self._stop_evt = threading.Event()
        self._thread = None

    @staticmethod
    def check_deps():
        try:
            import cv2  # noqa: F401
            import mediapipe as mp  # noqa: F401
            if not hasattr(mp, "solutions") or not hasattr(mp.solutions, "hands"):
                return False, 'Install compatible MediaPipe: C:\\\\jvenv\\\\Scripts\\\\pip.exe install opencv-python "mediapipe<0.10.30"'
            return True, ""
        except Exception:
            return False, 'Run once: C:\\\\jvenv\\\\Scripts\\\\pip.exe install opencv-python "mediapipe<0.10.30"'

    def start(self, move_cursor=True, show_preview=True):
        self.move_cursor = bool(move_cursor)
        self.show_preview = bool(show_preview)
        if self.running:
            return True, "Hand gestures already active."
        ok, err = self.check_deps()
        if not ok:
            self.last_error = err
            self.status_msg = "Deps missing"
            if self.on_status:
                self.on_status(self.status_msg)
            return False, err
        self.last_error = ""
        self._stop_evt.clear()
        self.running = True
        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
        return True, "Hand gestures started."

    def stop(self):
        self._stop_evt.set()
        self.running = False
        self.status_msg = "Stopped"
        if self.on_status:
            self.on_status(self.status_msg)

    def _run_loop(self):
        import cv2
        import mediapipe as mp

        cap = None
        hands = None
        try:
            sw, sh = (1920, 1080)
            if os.name == "nt":
                sw = ctypes.windll.user32.GetSystemMetrics(0)
                sh = ctypes.windll.user32.GetSystemMetrics(1)
            cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                self.last_error = "Webcam nahi khuli (check camera permission/availability)."
                self.status_msg = "No webcam"
                return
            mp_hands = mp.solutions.hands
            mp_draw = mp.solutions.drawing_utils
            hands = mp_hands.Hands(max_num_hands=2, min_detection_confidence=0.65, min_tracking_confidence=0.6)
            smooth_x, smooth_y = sw / 2.0, sh / 2.0
            last_click = 0.0
            last_zoom = 0.0
            prev_two_dist = None
            click_latched = False
            self.status_msg = "Active"
            if self.on_status:
                self.on_status("Active")

            def _dist(a, b):
                return math.hypot(a.x - b.x, a.y - b.y)

            while not self._stop_evt.is_set():
                ok, frame = cap.read()
                if not ok:
                    time.sleep(0.03)
                    continue
                frame = cv2.flip(frame, 1)
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                res = hands.process(rgb)
                label = "Ready — Pinch Thumb+Index=Click"
                now = time.time()

                multi = res.multi_hand_landmarks or []
                if len(multi) == 2:
                    h0, h1 = multi[0].landmark, multi[1].landmark
                    p0 = _dist(h0[4], h0[8]) < 0.055
                    p1 = _dist(h1[4], h1[8]) < 0.055
                    if p0 and p1:
                        two_d = _dist(h0[8], h1[8])
                        if prev_two_dist is not None and now - last_zoom > 0.14:
                            delta = two_d - prev_two_dist
                            if delta > 0.035:
                                _win32_ctrl_zoom(1)
                                label = "TWO-HAND ZOOM IN +"
                                last_zoom = now
                                prev_two_dist = two_d
                            elif delta < -0.035:
                                _win32_ctrl_zoom(-1)
                                label = "TWO-HAND ZOOM OUT -"
                                last_zoom = now
                                prev_two_dist = two_d
                        else:
                            prev_two_dist = two_d
                        click_latched = True
                    else:
                        prev_two_dist = None
                else:
                    prev_two_dist = None

                if len(multi) == 1:
                    lm = multi[0].landmark
                    if self.move_cursor:
                        # Map inner 15%..85% of webcam frame to full screen for effortless edge reach
                        nx = max(0.0, min(1.0, (lm[8].x - 0.15) / 0.70))
                        ny = max(0.0, min(1.0, (lm[8].y - 0.15) / 0.70))
                        tx, ty = nx * sw, ny * sh
                        smooth_x += (tx - smooth_x) * 0.35
                        smooth_y += (ty - smooth_y) * 0.35
                        _win32_move_cursor(int(smooth_x), int(smooth_y))

                    d_click = _dist(lm[4], lm[8])
                    d_zin = _dist(lm[4], lm[16])
                    d_zout = _dist(lm[4], lm[20])
                    if d_click < 0.048:
                        if not click_latched and (now - last_click) > 0.55:
                            _win32_left_click()
                            last_click = now
                            click_latched = True
                        label = "CLICK (Thumb+Index)"
                    else:
                        click_latched = False
                        if d_zin < 0.052 and (now - last_zoom) > 0.24:
                            _win32_ctrl_zoom(1)
                            last_zoom = now
                            label = "ZOOM IN + (Thumb+Ring)"
                        elif d_zout < 0.052 and (now - last_zoom) > 0.24:
                            _win32_ctrl_zoom(-1)
                            last_zoom = now
                            label = "ZOOM OUT - (Thumb+Pinky)"

                if self.show_preview:
                    for hand_lm in multi:
                        mp_draw.draw_landmarks(frame, hand_lm, mp_hands.HAND_CONNECTIONS)
                    cv2.putText(frame, label, (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.62, (0, 235, 255), 2)
                    cv2.putText(frame, "Press Q to stop", (10, frame.shape[0] - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (200, 200, 200), 1)
                    cv2.imshow("Jarvis Hand Gestures", frame)
                    if (cv2.waitKey(1) & 0xFF) in (ord("q"), ord("Q")):
                        break
                else:
                    time.sleep(0.025)
        except Exception as exc:
            self.last_error = str(exc)[:140]
            self.status_msg = "Error"
            print(f"[HandGesture] {exc}", flush=True)
        finally:
            self.running = False
            if self.status_msg == "Active":
                self.status_msg = "Stopped"
            if hands:
                try:
                    hands.close()
                except Exception:
                    pass
            if cap:
                try:
                    cap.release()
                except Exception:
                    pass
            try:
                cv2.destroyWindow("Jarvis Hand Gestures")
            except Exception:
                pass
            if self.on_status:
                self.on_status(self.status_msg)


FAST_URL_TARGETS = (
    ("whatsapp", "WhatsApp Web", "https://web.whatsapp.com"),
    ("chatgpt", "ChatGPT", "https://chatgpt.com"),
    ("gemini", "Gemini", "https://gemini.google.com"),
    ("openrouter", "OpenRouter", "https://openrouter.ai"),
    ("anikoto", "Anikoto", "https://anikoto.com"),
    ("flipkart", "Flipkart", "https://www.flipkart.com"),
    ("youtube", "YouTube", "https://www.youtube.com"),
)

FAST_APP_LAUNCHERS = (
    (("vs code", "vscode", "visual studio code"), "VS Code", "code"),
    (("ms word", "microsoft word", "winword", "word"), "MS Word", "winword"),
    (("file explorer", "file manager", "explorer"), "File Explorer", "explorer.exe"),
    (("task manager",), "Task Manager", "taskmgr.exe"),
    (("ms paint", "paint"), "Paint", "mspaint.exe"),
    (("calculator", "calc"), "Calculator", "calc.exe"),
    (("notepad",), "Notepad", "notepad.exe"),
    (("settings",), "Windows Settings", "ms-settings:"),
    (("brave",), "Brave", "brave"),
    (("chrome", "google chrome"), "Chrome", "chrome"),
    (("capcut",), "CapCut", "CapCut"),
)


def is_notepad_write_request(cmd: str) -> bool:
    """Detect requests to generate/write a prompt, scene, story, essay, letter, script, or note into Notepad."""
    low = (cmd or "").lower().strip()
    if not low or "notepad" not in low:
        return False
    # Never hijack draw/circle/close/rename/delete/overwrite-existing-file actions
    if re.search(r"\\b(?:circle|draw|square|rectangle|close|band\\s+kar|delete|remove|rename|naam\\s+edit|jarvis_desktop\\.py)\\b", low):
        return False
    return bool(re.search(
        r"\\b(?:likh\\w*|write|type|create|banao|bana\\s+do|prompt|scene|story|essay|letter|script|poem|shayari|note|notes|code|html)\\b",
        low,
    ))


def _slug_filename(cmd: str) -> str:
    stop = {"jarvis", "notepad", "open", "karo", "kar", "do", "aur", "usmein", "usme", "vahan", "wahan", "per", "par", "pe", "mein", "ek", "naya", "page", "banao", "likh", "likho", "likhkar", "mujhe", "koi", "scene", "seen", "prompt", "create", "karke", "de", "dijiye", "second", "jisse", "main", "gemini", "video", "karva", "sakun", "bhi", "se", "ka", "ki", "ke"}
    words = [w for w in re.findall(r"[a-z0-9]+", (cmd or "").lower()) if len(w) >= 3 and w not in stop]
    base = "_".join(words[:4]) or "jarvis_note"
    ts = datetime.now().strftime("%H%M%S")
    return f"{base}_{ts}.txt"


def _copy_utf8_to_clipboard(text: str) -> bool:
    if os.name != "nt":
        return False
    try:
        subprocess.run(
            ["powershell", "-NoProfile", "-Command", "[Console]::InputEncoding=[System.Text.Encoding]::UTF8; $input | Set-Clipboard"],
            input=text.encode("utf-8"),
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            timeout=5,
            check=False,
        )
        return True
    except Exception:
        return False


def write_to_notepad_instant(cmd: str, settings: dict = None) -> tuple:
    """Zero-garble Notepad writer: 1 fast text LLM call -> clean UTF-8 .txt + Clipboard + notepad.exe!
    Eliminates Win11 SendInput repeated/dropped characters ('nnnnnnnt uuuuunset') and cuts ~75% tokens!"""
    cfg = settings or {}
    sys_prompt = (
        "You are J.A.R.V.I.S. writing clean, spotless content directly into a Windows Notepad file for Sir. "
        "Output ONLY the requested content in plain text (NO markdown stars, NO backticks, NO intro like 'Here is...' or 'Sure Sir'). "
        "If Sir asked for a video/image prompt or scene, make it vivid, cinematic, accurate to the exact characters requested, and well-structured on clean lines. "
        "If Sir asked in Hinglish for English prompt output, write crisp English; if Hindi/Hinglish text is requested, match cleanly."
    )
    body, model = chat_with_memory(
        cmd,
        [],
        sys_prompt,
        cfg.get("openrouter_model", "google/gemma-4-31b-it:free"),
        cfg.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
        gemini_model=cfg.get("gemini_model", "gemini-3.5-flash-lite"),
        gemini_first=bool(cfg.get("gemini_first", True)),
    )
    if model == "error" or not body or body.startswith("Sir, reply nahi"):
        return body, "", "error"
    clean_body = body.strip()
    notes_dir = Path.home() / "Desktop" / "Jarvis_Notes"
    if not notes_dir.parent.exists():
        notes_dir = SCRIPT_DIR / "Jarvis_Notes"
    notes_dir.mkdir(parents=True, exist_ok=True)
    out_file = notes_dir / _slug_filename(cmd)
    out_file.write_text(clean_body + "\\n", encoding="utf-8")
    copied = _copy_utf8_to_clipboard(clean_body)
    if os.name == "nt":
        try:
            subprocess.Popen(["notepad.exe", str(out_file)])
        except Exception:
            pass
    clip_note = " aur clipboard par copy bhi kar diya hai" if copied else ""
    reply = f"Ji Sir, bina kisi typo ke fresh file '{out_file.name}' mein likh kar Notepad open kar diya hai{clip_note}."
    return reply, clean_body, model


def try_fast_local_command(cmd: str):
    """Handle common Windows tasks instantaneously (0 API calls, 0 screenshots, ~0.05s)."""
    text = (cmd or "").strip()
    lower = text.lower()
    # Skip fast single-action shortcuts when the user chained a multi-step command
    is_chained = bool(re.search(r"\\b(?:and|aur|karke|khol\\s+kar|open\\s+kar)\\b.*\\b(?:open|khol\\w*|search|play|create|banao|bnao|click|add|order|copy|paste|likh\\w*|type|write|ask|generate|send|bhej\\w*|text\\s*kar\\w*|msg\\s*kar\\w*|message\\s*kar\\w*|block|unblock|report|mute|unmute|call|delete|forward|archive|leave|follow|unfollow|like|subscribe|comment|checkout|export|recording|reply|puch\\w*|explain|tell|save|sev|rename|html|css|javascript|python|script|program|website|webpage|dal\\s+de)\\b", lower))
    has_subtask = bool(re.search(r"\\b(?:new\\s+project|naya\\s+project|new\\s+file|file\\s*bana\\w*|naam\\s+ka|naam\\s+edit|rename|create|naya|search|play|copy|paste|download|add\\s+to\\s+cart|order|buy|checkout|draw|type|write|ask|generate|send|bhej\\w*|text\\s*kar\\w*|msg\\s*kar\\w*|message\\s*kar\\w*|block|unblock|report|mute|unmute|call|delete|forward|archive|leave|follow|unfollow|like|subscribe|comment|export|recording|reply|likh\\w*|prompt|video\\s+bana|code|html|css|javascript|python|script|program|website|webpage|floating|animation|template|game|save|sev|dal\\s+de|daal\\s+de)\\b", lower))

    # 0a) Instant delayed restart / shutdown (e.g. "after 5 minutes restart now" -> safe /t seconds!)
    m_delay = re.search(r"(?:after\\s+(\\d+)\\s*(min|minute|minutes|sec|second|seconds)|(\\d+)\\s*(min|minute|minutes|sec|second|seconds)\\s*baad)\\s*.*\\b(restart|reboot|shutdown|shut\\s*down|switch\\s*off)\\b", lower)
    if m_delay:
        num = int(m_delay.group(1) or m_delay.group(3) or 1)
        unit = (m_delay.group(2) or m_delay.group(4) or "min").lower()
        secs = max(15, min(7200, num * (60 if unit.startswith("min") else 1)))
        is_rst = m_delay.group(5) in ("restart", "reboot")
        flag = "/r" if is_rst else "/s"
        if os.name == "nt":
            subprocess.run(["shutdown", flag, "/t", str(secs)], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=5)
        action_lbl = "restart" if is_rst else "switch off"
        return f"Ji Sir, {num} {'minute' if unit.startswith('min') else 'second'} baad laptop {action_lbl} ho jayega. Cancel karne ke liye 'cancel {'restart' if is_rst else 'shutdown'}' bolein."

    # 0) Instant safe power controls (30s countdown on shutdown/restart so a mis-hear never loses work!)
    if not is_chained:
        if re.search(r"\\b(?:cancel\\s+shutdown|shutdown\\s+cancel|abort\\s+shutdown|cancel\\s+restart|restart\\s+cancel)\\b", lower):
            if os.name == "nt":
                subprocess.run(["shutdown", "/a"], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=5)
            return "Ji Sir, shutdown/restart cancel kar diya hai."
        if re.search(r"\\b(?:switch\\s*off|shut\\s*down|shutdown|power\\s*off)\\b", lower) or re.search(r"\\b(?:laptop|pc|computer|system)\\b.*\\b(?:band\\s+kar\\w*|off\\s+kar\\w*)\\b", lower):
            if os.name == "nt":
                subprocess.run(
                    ["shutdown", "/s", "/t", "30", "/c", "Jarvis shutdown in 30s — cancel karne ke liye 'cancel shutdown' bolein"],
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                    timeout=5,
                )
            return "Ji Sir, laptop 30 second mein switch off ho jayega. Cancel karne ke liye 'cancel shutdown' bolein."
        if re.search(r"\\b(?:laptop|pc|computer|system)\\b.*\\b(?:restart|reboot)\\b", lower) or re.search(r"\\b(?:restart|reboot)\\s+(?:laptop|pc|computer|system|now|kar\\w*)\\b", lower) or re.search(r"^(?:restart|reboot)$", lower):
            if os.name == "nt":
                subprocess.run(["shutdown", "/r", "/t", "30"], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=5)
            return "Ji Sir, laptop 30 second mein restart ho jayega. Cancel karne ke liye 'cancel shutdown' bolein."
        if re.search(r"\\b(?:laptop|pc|computer|system)\\b.*\\bsleep\\b", lower) or re.search(r"\\bsleep\\s+mode\\b", lower):
            if os.name == "nt":
                subprocess.run(["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"], creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), timeout=5)
            return "Ji Sir, laptop ko sleep mode mein daal raha hoon."

    # 1) Brightness FIRST (so "brightness ko 100% kar de" never hits volume!)
    if not is_chained and "brightness" in lower:
        m_br = re.search(r"(\\d{1,3})\\s*%?", lower)
        if m_br:
            pct = max(0, min(100, int(m_br.group(1))))
            ok, err = set_windows_brightness_exact(pct)
            if ok:
                return f"Ji Sir, screen brightness {pct}% par set kar di hai."
            return f"Sir, Windows ne brightness change allow nahi kiya ({err})."
        if re.search(r"\\b(?:full|ful|max|maximum|zyada|badhao|increase|high|up)\\b", lower):
            ok, err = set_windows_brightness_exact(100)
            if ok:
                return "Ji Sir, screen brightness 100% full kar di hai."
            return f"Sir, Windows ne brightness change allow nahi kiya ({err})."
        if re.search(r"\\b(?:min|minimum|low|kam|decrease|down)\\b", lower):
            ok, err = set_windows_brightness_exact(25)
            if ok:
                return "Ji Sir, screen brightness 25% kar di hai."
            return f"Sir, Windows ne brightness change allow nahi kiya ({err})."

    # 2) Exact volume percentage / full volume (only if NOT chained with song/play/search!)
    has_media_action = bool(re.search(r"\\b(?:song|gaana|gana|bhajan|play|search|chala\\w*|baja\\w*|laga\\w*)\\b", lower))
    if not is_chained and not has_media_action:
        m_vol = re.search(r"\\b(?:volume|sound|awaz|awaaz)\\b.*?(\\d{1,3})\\s*%?", lower)
        if not m_vol:
            m_vol = re.search(r"(\\d{1,3})\\s*%\\s*(?:volume|sound|awaz|awaaz)\\b", lower)
        if m_vol:
            pct = max(0, min(100, int(m_vol.group(1))))
            set_windows_volume_exact(pct)
            return f"Ji Sir, volume bilkul {pct}% set kar diya hai."
        if re.search(r"\\b(?:volume|sound|awaz|awaaz)\\b.*\\b(?:pura\\s*ful\\w*|full|ful|max|maximum)\\b", lower):
            set_windows_volume_exact(100)
            return "Ji Sir, volume bilkul 100% full kar diya hai."

        # 3) Relative volume up/down/mute
        if re.search(r"\\b(?:unmute|awaz\\s*chalu|sound\\s*on)\\b", lower):
            _tap_vk(0xAD, 1)
            return "Ji Sir, sound toggle kar diya hai."
        if re.search(r"\\b(?:mute|awaz\\s*band|sound\\s*off)\\b", lower):
            _tap_vk(0xAD, 1)
            return "Ji Sir, mute toggle kar diya hai."
        if re.search(r"\\b(?:volume|sound|awaz)\\b.*\\b(?:badhao|up|zyada|high|increase|tej)\\b", lower):
            _tap_vk(0xAF, 5)
            return "Ji Sir, volume badha diya hai."
        if re.search(r"\\b(?:volume|sound|awaz)\\b.*\\b(?:kam|down|slow|low|decrease|dheere)\\b", lower):
            _tap_vk(0xAE, 5)
            return "Ji Sir, volume kam kar diya hai."

    # 4) Instant browser/window hotkeys (0.05s, zero AI calls!)
    if not is_chained:
        # Back / previous page (Alt+Left)
        if re.search(r"^(?:go\\s+back|back\\s+karo|back|pichle\\s+page|peeche\\s+jao|piche\\s+jao)$", lower):
            if os.name == "nt" and not _foreground_is_jarvis():
                _tap_combo(0x12, 0x25)  # VK_MENU + VK_LEFT
            return "Ji Sir, back kar diya hai."

        # Close current tab (Ctrl+W) — skip numbered tabs ("second tab") so we don't kill the wrong one!
        if not re.search(r"\\b(?:first|second|third|fourth|1st|2nd|3rd|4th|pehle|doosre|dusre|teesre|pichle|last|all|saare|sabhi|hole|whole|chrome)\\b", lower):
            if re.search(r"\\b(?:close|band)\\b.*\\b(?:this\\s+tab|ye\\s+tab|current\\s+tab|tab)\\b", lower) or re.search(r"\\b(?:this\\s+tab|ye\\s+tab|current\\s+tab)\\b.*\\b(?:close|band)\\b", lower):
                if os.name == "nt" and not _foreground_is_jarvis():
                    _tap_combo(0x11, 0x57)  # VK_CONTROL + 'W'
                return "Ji Sir, current tab close kar diya hai."

        # Instant scroll down/up via Win32 mouse wheel (0 API calls!)
        if re.search(r"\\b(?:scroll\\s+up|upar\\s+scroll|scroll\\s+upar)\\b", lower):
            if os.name == "nt" and not _foreground_is_jarvis():
                ctypes.windll.user32.mouse_event(0x0800, 0, 0, 480, 0)
            return "Ji Sir, upar scroll kar diya hai."
        if re.search(r"\\b(?:scroll\\s+down|scroll\\s+karna|scroll\\s+karo|scroll\\s+kar\\s*do|neeche\\s+scroll|niche\\s+scroll|scroll\\s+neeche|scroll\\s+niche)\\b", lower):
            if os.name == "nt" and not _foreground_is_jarvis():
                ctypes.windll.user32.mouse_event(0x0800, 0, 0, -480, 0)
            return "Ji Sir, neeche scroll kar diya hai."

        # Close current window or browser (Alt+F4, safely ignores Jarvis HUD)
        if re.search(r"\\b(?:close|band)\\b.*\\b(?:this\\s+window|ye\\s+window|current\\s+window|this\\s+browser|ye\\s+browser|current\\s+browser|browser)\\b", lower) or re.search(r"\\b(?:this\\s+browser|browser)\\b.*\\b(?:close|band)\\b", lower):
            if os.name == "nt":
                if _foreground_is_jarvis():
                    return "Sir, koi browser/window focus par nahi hai — Jarvis ko band nahi kiya."
                _tap_combo(0x12, 0x73)  # VK_MENU + VK_F4
            return "Ji Sir, current browser/window close kar diya hai."

    # 5) Instant Win32 restore / maximize / minimize for open apps
    if os.name == "nt" and not is_chained and not has_subtask:
        win_mode = None
        if re.search(r"\\b(?:minimise|minimize|chhota\\s+kar\\w*)\\b", lower):
            win_mode = "minimize"
        elif re.search(r"\\b(?:full\\s*screen|fullscreen|maximise|maximize|bada\\s+kar\\w*)\\b", lower):
            win_mode = "maximize"
        elif re.search(r"\\b(?:show\\s+nahi\\w*|screen\\s+(?:par|per|pe)\\s+dikha|samne\\s+lao|front\\s+par|foreground|desktop\\s+(?:par|per)\\s+show|focus\\s+kar\\w*|switch\\s+to|display)\\b", lower):
            win_mode = "restore"
        if win_mode:
            for key, label in WINDOW_APP_ALIASES:
                if key in lower:
                    ok, _matched_title = adjust_windows_window(key if key != "vscode" else "visual studio code", win_mode)
                    if ok:
                        verb = "minimize" if win_mode == "minimize" else ("full screen / maximize" if win_mode == "maximize" else "screen par front")
                        return f"Ji Sir, {label} ko {verb} kar diya hai."
                    return f"Sir, {label} window abhi open nahi mili — kya main ise launch karoon?"

    # 6) Instant close all Chrome windows/tabs (never swallows "second tab Chrome ka close kar do"!)
    if re.search(r"\\b(?:close|band|off)\\b.*\\bchrome\\b", lower) or re.search(r"\\bchrome\\b.*\\b(?:close|band|off)\\b", lower):
        wants_all_chrome = bool(re.search(r"\\b(?:all|hole|whole|saare|sabhi|poora|pura)\\b", lower))
        mentions_single_tab = bool(re.search(r"\\b(?:tab|type|first|second|third|fourth|1st|2nd|3rd|4th|pehle|doosre|dusre|teesre|ek|only|this|ye|current)\\b", lower))
        if wants_all_chrome or not mentions_single_tab:
            if os.name == "nt":
                subprocess.run(
                    ["powershell", "-NoProfile", "-Command", "Get-Process chrome -ErrorAction SilentlyContinue | Stop-Process -Force"],
                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                    timeout=6,
                )
            return "Ji Sir, saare Chrome windows close kar diye hain."

    # 7) Instant close common desktop apps (skip if user asked to SAVE first!)
    has_save_intent = bool(re.search(r"\\b(?:save|sev|naam\\s+se|rename)\\b", lower))
    if not is_chained and not has_save_intent and re.search(r"\\b(?:close|band|off|cut|hatao|hatado|kill)\\b", lower):
        close_map = (
            (("task manager",), "Task Manager", "Taskmgr.exe"),
            (("capcut",), "CapCut", "CapCut.exe"),
            (("ms word", "microsoft word", "winword", "word"), "MS Word", "WINWORD.EXE"),
            (("notepad",), "Notepad", "notepad.exe"),
            (("calculator", "calc"), "Calculator", "CalculatorApp.exe"),
            (("ms paint", "paint"), "Paint", "mspaint.exe"),
            (("brave",), "Brave", "brave.exe"),
            (("vs code", "vscode"), "VS Code", "Code.exe"),
        )
        for aliases, label, exe_name in close_map:
            if any(re.search(rf"\\b{re.escape(a)}\\b", lower) for a in aliases):
                if os.name == "nt":
                    proc = subprocess.run(
                        ["taskkill", "/IM", exe_name, "/F"],
                        capture_output=True,
                        text=True,
                        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                        timeout=6,
                    )
                    combined = ((proc.stdout or "") + " " + (proc.stderr or "")).lower()
                    if proc.returncode == 0:
                        return f"Ji Sir, {label} close kar diya hai."
                    if "not found" in combined:
                        return f"Sir, {label} abhi khula hi nahi hai."
                    if "denied" in combined:
                        return f"Sir, {label} Windows Admin app hai — isse band karne ke liye VS Code ya Jarvis ko Run as Administrator se chalana padega."
                    return f"Sir, {label} close nahi ho paya — Windows ne block kar diya."
                return f"Ji Sir, {label} close kar diya hai."

    # 7a) Instant YouTube/media seek forward/backward (0 API calls, 0 screenshots!)
    m_seek = re.search(r"\\b(?:video|song|gaana|gana)\\b.*\\b(\\d+)\\s*(min|minut|minute|minutes|sec|second|seconds)\\s*(forward|aage|ahead|peeche|piche|back|rewind)\\b", lower)
    if m_seek:
        amount = int(m_seek.group(1))
        unit = m_seek.group(2)
        direction = m_seek.group(3)
        total_secs = amount * (60 if unit.startswith("min") else 1)
        is_fwd = direction in ("forward", "aage", "ahead")
        vk = 0x4C if is_fwd else 0x4A  # 'L' (+10s) / 'J' (-10s) on YouTube player
        taps = max(1, min(36, int(round(total_secs / 10.0))))
        if os.name == "nt" and not _foreground_is_jarvis():
            for _ in range(taps):
                _tap_vk(vk, 1)
                time.sleep(0.025)
        actual_sec = taps * 10
        lbl = f"{actual_sec // 60} minute" if actual_sec >= 60 and actual_sec % 60 == 0 else f"{actual_sec} second"
        return f"Ji Sir, active video {lbl} {'forward' if is_fwd else 'peeche'} kar diya hai."

    # 7b) Instant YouTube/media play-pause toggle ONLY when NOT asking to search/play a specific song!
    wants_ad_skip = bool(re.search(r"\\bad\\s*(?:bhi\\s*)?skip\\b|\\bskip\\s*ad\\b", lower))
    has_search_or_title = bool(re.search(r"\\b(?:search|song|gaana|gana|bhajan|chalisa|aarti|movie|film|dhoond\\w*)\\b", lower))
    wants_resume_current = bool(
        not has_search_or_title
        and re.search(r"\\bvideo\\s+pause\\s+ho\\s+gaya\\b|\\busko\\s+(?:play|resume|chalu)\\b|\\b(?:resume|unpause)\\b", lower)
    )
    if wants_resume_current and not wants_ad_skip:
        if os.name == "nt" and not _foreground_is_jarvis():
            _tap_vk(0x4B, 1)  # 'K' toggles YouTube play/pause cleanly
        return "Ji Sir, video resume kar diya hai."

    # 8) Instant YouTube search/play (skip references to an existing video, chained 'play it' actions, or already-open YouTube tabs!)
    wants_new_tab = bool(re.search(r"\\b(?:new\\s+tab|naya\\s+tab|naye\\s+tab|alag\\s+tab|another\\s+tab)\\b", lower))
    wants_click_play = bool(re.search(r"\\b(?:usko|usse|use|isko|isse|ise)\\s+(?:play|chala\\w*|baja\\w*|laga\\w*)\\b", lower))
    yt_already_open = (not wants_new_tab) and _has_open_chrome_site("youtube")
    yt_on_screen_ref = bool(
        wants_ad_skip
        or wants_resume_current
        or wants_click_play
        or yt_already_open
        or re.search(r"\\b(?:jo\\s+dikh|dikh\\s+raha|on\\s+screen|screen\\s+par|screen\\s+per|first\\s+wala|second\\s+wala|third\\s+wala|pehla|doosra|dusra|teesra|ye\\s+wala|wo\\s+wala|wala\\s+video|is\\s+video|this\\s+video|scroll|pause|resume|skip|quality|full\\s*screen)\\b", lower)
    )
    if "youtube" in lower and not yt_on_screen_ref and re.search(r"\\b(?:open|khol\\w*|launch|chala\\w*|play|search)\\b", lower):
        clean_chained_q = _extract_chained_youtube_search(text)
        if clean_chained_q:
            url = f"https://www.youtube.com/results?search_query={quote_plus(clean_chained_q)}"
            if _launch_windows_target(url):
                return f"Ji Sir, naye tab mein YouTube par '{clean_chained_q}' khol diya hai."
        # Handle song/title placed BEFORE 'play kar de / play karna koi bhi' (e.g. "YouTube per Hindi gana play karna koi bhi")
        m_pre = re.match(
            r"^(?:please\\s+)?(.+?)\\s+(?:play\\s*kar\\s*de\\w*|play\\s*karo|play\\s*kar\\s*do|play\\s*karna|play\\s*kardo|chalao|chala\\s*de\\w*|chala\\s*do|chalana|lagao|laga\\s*do|lagana|bajao|baja\\s*de\\w*|baja\\s*do|bajana)\\b(?:\\s+(?:koi\\s+bhi|kuch\\s+bhi|ek|please|(?:on|in|par|per|pe)\\s+youtube|youtube\\s+(?:par|per|pe)|youtube))*\\s*$",
            text,
            re.IGNORECASE,
        )
        if m_pre and not re.search(r"\\b(?:open|khol\\w*|launch)\\b", m_pre.group(1), re.IGNORECASE):
            pre_q = _sanitize_youtube_query(m_pre.group(1))
            if pre_q:
                url = f"https://www.youtube.com/results?search_query={quote_plus(pre_q)}"
                if _launch_windows_target(url):
                    return f"Ji Sir, naye tab mein YouTube par '{pre_q}' khol diya hai."
        yt_matches = list(re.finditer(r"\\b(?:play|search|chalao|lagao)\\b\\s+(.+)$", text, re.IGNORECASE))
        if yt_matches:
            raw_q = yt_matches[-1].group(1)
            q = _sanitize_youtube_query(raw_q)
            if not q:
                # Fallback to text right before the last play/search verb when trailing words are filler ("play karna koi bhi")
                before_verb = text[:yt_matches[-1].start()].strip()
                if before_verb and not re.search(r"\\b(?:open|khol\\w*|launch)\\b", before_verb, re.IGNORECASE):
                    q = _sanitize_youtube_query(before_verb)
            if q and not re.search(r"\\b(?:and|aur)\\b", q, re.IGNORECASE) and not re.search(r"^youtube\\b", q, re.IGNORECASE):
                url = f"https://www.youtube.com/results?search_query={quote_plus(q)}"
                if _launch_windows_target(url):
                    return f"Ji Sir, naye tab mein YouTube par '{q}' khol diya hai."
        elif not is_chained and not re.search(r"\\b(?:like|subscribe|comment|dislike|share|karke|khol\\s+kar|block|delete|forward|reply)\\b", lower):
            if _launch_windows_target("https://www.youtube.com"):
                return "Ji Sir, YouTube open kar diya hai."

    # 8b) Direct Hinglish song/bhajan play without saying "YouTube" (skip app-open commands like "Spotify open karke song play karo"!)
    if not yt_on_screen_ref and not is_chained and "youtube" not in lower and not re.search(r"\\b(?:open|khol\\w*|launch|spotify|jiosaavn|gaana\\s+app|wynk|apple\\s+music)\\b", lower):
        m_song = re.match(
            r"^(?:please\\s+)?(.+?\\b(?:song|gaana|gana|bhajan|chalisa|aarti|music|video)\\b.*?)\\s+(?:chalao|chala\\s*do|chala\\s*dena|bajao|baja\\s*do|lagao|laga\\s*do|play\\s*karo|play\\s*kar\\s*do|play\\s*kar\\s*dena)(?:\\s+.*)?$",
            text,
            re.IGNORECASE,
        )
        if m_song:
            sq = re.sub(r"\\b(?:koi\\s+bhi|ek|wo|vo|ye|yah|ko)\\b", " ", m_song.group(1), flags=re.IGNORECASE)
            sq = _sanitize_youtube_query(sq)
            if sq and len(sq) <= 70:
                url = f"https://www.youtube.com/results?search_query={quote_plus(sq)}"
                if _launch_windows_target(url):
                    return f"Ji Sir, naye tab mein YouTube par '{sq}' khol diya hai."

    # 8c) Instant Chrome + Google Search / YouTube (NEVER hijacks multi-step WhatsApp/Gemini/story/phone-number commands!)
    digits_only = re.sub(r"\\D+", "", text)
    is_complex_chrome_task = bool(
        re.search(r"\\b(?:whatsapp|gemini|chatgpt|story|message|msg|bhej\\w*|send|number|contact|likh\\w*|write|type|call|yahin|yahi|same\\s+tab|is\\s+tab|this\\s+tab)\\b", lower)
        or len(digits_only) >= 8
    )
    has_non_search_subtask = bool(re.search(r"\\b(?:new\\s+project|naya\\s+project|new\\s+file|file\\s*bana\\w*|naam\\s+ka|naam\\s+edit|rename|create|naya|play|copy|paste|download|add\\s+to\\s+cart|order|buy|checkout|draw|type|write|ask|generate|send|bhej\\w*|text\\s*kar\\w*|msg\\s*kar\\w*|message\\s*kar\\w*|block|unblock|report|mute|unmute|call|delete|forward|archive|leave|follow|unfollow|like|subscribe|comment|export|recording|reply|likh\\w*|prompt|video\\s+bana|code|html|css|javascript|python|script|program|website|webpage|floating|animation|template|game|save|sev|dal\\s+de|daal\\s+de|andar)\\b", lower))
    if "chrome" in lower and "youtube" not in lower and not is_complex_chrome_task and not is_chained and not has_non_search_subtask and re.search(r"\\bsearch\\b", lower):
        # Support Hindi word order first: "Chrome par NetMirror PC search karo" (so we open a REAL Google tab instead of appending to YouTube URL!)
        m_ch_pre = re.match(
            r"^(?:please\\s+)?(?:(?:google\\s+)?chrome\\s+(?:par|per|pe|mein|me|on|in)\\s+)?(?:jo\\s+hai\\s+na\\s+)?(.+?)\\s+search\\s+(?:kar\\w*|kardo|kar\\s+do|kar\\s+de|kar\\s+dena)\\s*$",
            text,
            re.IGNORECASE,
        )
        gq = None
        if m_ch_pre:
            cand = re.sub(r"\\b(?:chrome|par|per|pe|mein|me|on|in|google|jo\\s+hai\\s+na)\\b", " ", m_ch_pre.group(1), flags=re.IGNORECASE)
            gq = _sanitize_youtube_query(cand)
        if not gq:
            m_ch = re.search(r"\\bsearch\\s+(?:over\\s+there|there|vahan\\s+par|vahan\\s+per|wahan\\s+par|wahan\\s+per|google\\s+(?:par|per|pe)|karo)?\\s*(.+)$", text, re.IGNORECASE)
            if m_ch:
                gq = _sanitize_youtube_query(re.sub(r"\\b(?:over\\s+there|over\\s+their|their|there)\\b", " ", m_ch.group(1), flags=re.IGNORECASE))
        if gq and len(gq) <= 60:
            gurl = f"https://www.google.com/search?q={quote_plus(gq)}"
            if _launch_windows_target(gurl):
                return f"Ji Sir, Google par '{gq}' search kar diya hai."
    if "chrome" in lower and "youtube" in lower and not yt_on_screen_ref and not is_complex_chrome_task and not is_chained and not has_subtask and re.search(r"\\b(?:open|search)\\b", lower):
        if _launch_windows_target("https://www.youtube.com"):
            return "Ji Sir, Chrome mein YouTube khol diya hai."

    # 9) Instant website launchers (WhatsApp, ChatGPT, Gemini, Flipkart)
    is_open_req = bool(re.search(r"\\b(?:open|launch|khol\\w*|chalu\\s*kar\\w*|par\\s+jao|per\\s+jao)\\b", lower)) or bool(
        re.search(r"^\\s*chrome\\s+(?:par|per|pe)\\s+whatsapp\\s*$", lower)
    )
    if is_open_req and not is_chained and not has_subtask:
        for kw, label, url in FAST_URL_TARGETS:
            if kw == "youtube":
                continue
            if kw in lower:
                if _launch_windows_target(url):
                    return f"Ji Sir, {label} open kar diya hai."

        # 10) Instant standalone app launchers (Chrome, Brave, VS Code, CapCut alone, etc.)
        for aliases, label, target in FAST_APP_LAUNCHERS:
            if any(re.search(rf"\\b{re.escape(a)}\\b", lower) for a in aliases):
                if target == "CapCut" and os.name == "nt":
                    cap_path = Path(os.environ.get("LOCALAPPDATA", "")) / "CapCut" / "Apps" / "CapCut.exe"
                    if cap_path.exists() and _launch_windows_target(str(cap_path)):
                        return "Ji Sir, CapCut open kar raha hoon."
                if _launch_windows_target(target):
                    return f"Ji Sir, {label} open kar diya hai."

    return None


def _is_agent_result_error(result):
    raw_err = getattr(result, "error", None)
    if raw_err:
        return True, str(raw_err)
    raw_content = getattr(result, "content", None)
    probe = str(raw_content if raw_content is not None else (result or "")).strip()
    if not probe:
        return True, "empty agent response"
    low = probe.lower()
    err_markers = (
        "error code: 503",
        "error code: 502",
        "error code: 500",
        "error code: 429",
        "error code: 401",
        "error code: 404",
        "error code: 410",
        "content safety screening",
        "exhausted retries",
        "attempts exhausted",
        "provider returned error",
        "failed to get response",
        "resource_exhausted",
        "'nonetype' object is not subscriptable",
        "rate limit exceeded",
    )
    if any(m in low for m in err_markers):
        return True, probe[:220]
    return False, ""


def run_agent_worker_cli(task_json_path: str, result_json_path: str):
    """Child process entrypoint: Gemini AI Studio (fastest) -> NVIDIA NIM -> OpenRouter."""
    try:
        payload = json.loads(Path(task_json_path).read_text(encoding="utf-8"))
        prompt = payload["prompt"]
        gemini_model = payload.get("gemini_model", "gemini-3.5-flash-lite")
        gemini_first = bool(payload.get("gemini_first", True))
        nvidia_model = payload.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b")
        openrouter_model = payload.get("openrouter_model", "google/gemma-4-31b-it:free")
        use_vision = bool(payload.get("use_vision", False))
        load_dotenv(ENV_FILE, override=True)
        g_key = os.getenv("GEMINI_API_KEY", "").strip()
        n_key = os.getenv("NVIDIA_API_KEY", "").strip()
        or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
        if not g_key and not n_key and not or_key:
            Path(result_json_path).write_text(json.dumps({"reply": "Sir, pehle API Keys mein GEMINI_API_KEY, NVIDIA_API_KEY ya OPENROUTER_API_KEY save karein.", "model": "error"}), encoding="utf-8")
            return
        errors = []
        # 0) Google AI Studio Gemini PRIMARY
        if g_key and gemini_first:
            for try_vis in ((use_vision, False) if use_vision else (False,)):
                try:
                    g_llm = build_gemini_agent_llm(gemini_model, g_key)
                    agent = Agent(llm=g_llm, browser=Browser.CHROME, use_vision=try_vis)
                    raw_res = agent.invoke(task=prompt)
                    is_err, err_msg = _is_agent_result_error(raw_res)
                    if is_err:
                        raise RuntimeError(err_msg)
                    reply = extract_clean_reply(raw_res)
                    Path(result_json_path).write_text(json.dumps({"reply": reply, "model": "agent-gemini"}), encoding="utf-8")
                    return
                except Exception as exc:
                    err_s = str(exc)
                    print(f"[Worker Gemini failed (vis={try_vis}, {gemini_model})] {err_s[:180]}", flush=True)
                    errors.append(f"Gemini: {_friendly_api_error(err_s)}")
                    low = err_s.lower()
                    if any(tok in low for tok in ("401", "api_key_invalid", "invalid api key", "unauthorized", "404", "resource_exhausted", "per day")):
                        break
                    if try_vis and any(tok in low for tok in ("image", "vision", "multimodal", "503", "exhausted", "429")):
                        continue
                    break
        # 1) Direct NVIDIA NIM (auto-retries UI-tree text-only if image safety screening 503s!)
        if n_key:
            for try_vis in ((use_vision, False) if use_vision else (False,)):
                try:
                    n_llm = build_nvidia_agent_llm(nvidia_model, n_key)
                    agent = Agent(llm=n_llm, browser=Browser.CHROME, use_vision=try_vis)
                    raw_res = agent.invoke(task=prompt)
                    is_err, err_msg = _is_agent_result_error(raw_res)
                    if is_err:
                        raise RuntimeError(err_msg)
                    reply = extract_clean_reply(raw_res)
                    Path(result_json_path).write_text(json.dumps({"reply": reply, "model": "agent-nvidia"}), encoding="utf-8")
                    return
                except Exception as exc:
                    err_s = str(exc)
                    print(f"[Worker NVIDIA failed (vis={try_vis}, {nvidia_model})] {err_s[:180]}", flush=True)
                    errors.append(f"NVIDIA: {err_s[:85]}")
                    low = err_s.lower()
                    if any(tok in low for tok in ("401", "invalid api key", "unauthorized")):
                        break
                    if try_vis and any(tok in low for tok in ("image", "vision", "multimodal", "content", "safety", "screening", "503", "temporarily unavailable", "exhausted")):
                        print("[DIAG] NVIDIA image/vision hit 503 or safety error — retrying in fast UI-tree text-only mode (NO screenshot)!", flush=True)
                        continue
                    break

        # 2) OpenRouter FALLBACK (Gemma 4 31B -> openrouter/free -> Gemma 4 26B -> Nemotron)
        if or_key:
            or_cands = [openrouter_model] + [m for m in OPENROUTER_MODELS if m != openrouter_model]
            for orm in or_cands:
                stop_or = False
                for try_vis in ((use_vision, False) if use_vision else (False,)):
                    try:
                        or_llm = build_openrouter_agent_llm(orm, or_key)
                        agent = Agent(llm=or_llm, browser=Browser.CHROME, use_vision=try_vis)
                        raw_res = agent.invoke(task=prompt)
                        is_err, err_msg = _is_agent_result_error(raw_res)
                        if is_err:
                            raise RuntimeError(err_msg)
                        reply = extract_clean_reply(raw_res)
                        Path(result_json_path).write_text(json.dumps({"reply": reply, "model": "agent-openrouter"}), encoding="utf-8")
                        return
                    except Exception as exc:
                        err_s = str(exc)
                        print(f"[Worker OpenRouter failed (vis={try_vis}, {orm})] {err_s[:180]}", flush=True)
                        errors.append(f"OR({orm.split('/')[-1]}): {err_s[:70]}")
                        low = err_s.lower()
                        if any(tok in low for tok in ("401", "invalid api key", "unauthorized")):
                            stop_or = True
                            break
                        if try_vis and any(tok in low for tok in ("image", "vision", "multimodal", "content", "safety", "screening", "503", "temporarily unavailable", "exhausted")):
                            continue
                        break
                if stop_or:
                    break

        msg = f"Sir, action nahi ho payi — {' | '.join(errors)[:140]}"
        Path(result_json_path).write_text(json.dumps({"reply": msg, "model": "error"}), encoding="utf-8")
    except Exception as exc:
        Path(result_json_path).write_text(json.dumps({"reply": f"Sir, agent error — {exc}", "model": "error"}), encoding="utf-8")


_VISION_OUTAGE_UNTIL = 0.0  # Auto-skip broken NVIDIA image safety screening for 15 min after a 503!


_YT_FILLER_TOKENS = {
    "karo", "kar", "karna", "karke", "kardo", "kardena", "hai", "hi", "na", "jo",
    "ko", "ka", "ki", "ke", "mein", "me", "par", "per", "pe", "on", "in", "it",
    "this", "that", "there", "their", "over", "box", "bar", "search", "youtube",
    "tab", "new", "chrome", "aur", "and", "vahan", "wahan", "vaha", "waha", "band",
    "ho", "gaya", "usko", "isko", "for", "ek", "koi", "kuch", "kuchh", "bhi", "any",
    "wala", "wali", "wale", "sab", "saare", "sare", "jitne", "bata", "batao",
    "lagao", "bajao", "please", "jarvis", "de", "do", "dena",
}


def _sanitize_youtube_query(raw_q: str):
    """Strip Hindi/English conversational filler from both ends and reject bare verbs like 'karo' / 'bhi' / 'de YouTube per'."""
    q = re.sub(r"\\s+", " ", (raw_q or "")).strip(" .,-?!")
    if not q:
        return None
    lead_re = re.compile(
        r"^(?:jo\\s+hai\\s+na|jo\\s+hai|hai\\s+na|youtube\\s+tab\\s+mein|new\\s+tab\\s+mein|us\\s+tab\\s+mein|tab\\s+mein|"
        r"search\\s+box\\s+mein|search\\s+bar\\s+mein|box\\s+mein|chrome\\s+mein|"
        r"(?:vahan|wahan|vaha|waha)\\s+(?:par|per|pe)|over\\s+(?:there|their)|there|their|youtube|usmein|usme|ismein|isme|"
        r"and|aur|search|play|mein|me|par|per|pe|karna|karo|kar|karke|kardo|kar\\s+do|kar\\s+dena|"
        r"de|do|dena|hai|hi|ko|ek|koi|kuch|kuchh|bhi|any|wala|wali|wale|sab|saare|sare|jitne|bata|batao|lagao|bajao|ye|yah|this|for|please)\\s+",
        re.IGNORECASE,
    )
    trail_re = re.compile(
        r"\\s+(?:(?:on|in|par|per|pe)\\s+youtube|youtube\\s+(?:par|per|pe)|youtube|"
        r"(?:aur\\s+)?volume\\s+(?:ko\\s+)?(?:pura\\s+)?(?:ful+|full|max|maximum|high|low|\\d+\\s*%?)(?:\\s+kar\\s*(?:do|de|dena))?|"
        r"(?:ko\\s+)?(?:play|chala|lagao|bajao)\\s*(?:kar\\s*do|kar\\s*dena|karna|kardo|karo)?|"
        r"search\\s*(?:karo|kar|karna|karke|kardo|kar\\s*do|kar\\s*dena)|karo|kar|karna|karke|kardo|kar\\s+do|kar\\s+dena|"
        r"koi\\s+bhi|kuch\\s+bhi|bhi|koi|kuch|kuchh|wala|wali|wale|sab|saare|sare|jitne|bata|batao|lagao|bajao|"
        r"de|do|dena|hai|hi|ko|ka|ki|ke)$",
        re.IGNORECASE,
    )
    # Strip trailing/standalone volume clause even when nothing precedes it ("volume full kar do"!)
    q = re.sub(
        r"(?:^|\\s+)(?:aur\\s+)?volume\\s+(?:ko\\s+)?(?:pura\\s+)?(?:ful+|full|max|maximum|high|low|\\d+\\s*%?)(?:\\s+kar\\s*(?:do|de|dena))?\\s*$",
        "",
        q,
        flags=re.IGNORECASE,
    ).strip(" .,-?!")
    if not q:
        return None
    for _ in range(12):
        prev = q
        q = lead_re.sub("", q).strip(" .,-?!")
        q = trail_re.sub("", q).strip(" .,-?!")
        if q == prev:
            break
    # Deduplicate consecutive repeated short words ("Sonu song Sonu DJ" stays readable; "DJ baja DJ baja" trims clean)
    if not q or len(q) > 80:
        return None
    toks = [t.lower() for t in re.findall(r"[A-Za-z0-9]+", q)]
    if not toks or all(t in _YT_FILLER_TOKENS for t in toks):
        return None
    return q


def _extract_chained_youtube_search(cmd: str):
    """Extract clean query X from Hindi-order commands like 'open Youtube Aur vahan per jo hai na Iron Man search karo'."""
    text = (cmd or "").strip()
    lower = text.lower()
    if "youtube" not in lower or "search" not in lower:
        return None
    if re.search(r"\\b(?:jo\\s+dikh|dikh\\s+raha|on\\s+screen|screen\\s+par|screen\\s+per|first\\s+wala|second\\s+wala|third\\s+wala|pehla|doosra|dusra|teesra|ye\\s+wala|wo\\s+wala|scroll|pause|resume|skip|close|band|ad\\s*(?:bhi\\s*)?skip)\\b", lower):
        return None
    matches = list(re.finditer(
        r"([A-Za-z0-9][A-Za-z0-9\\s'-]{1,75}?)\\s+search\\s+(?:kar\\w*|karke|kardo|kar\\s+do|kar\\s+dena)\\b",
        text,
        re.IGNORECASE,
    ))
    for m in reversed(matches):
        chunk = m.group(1).strip()
        chunk = re.sub(
            r".*\\b(?:usmein|usme|ismein|isme|jo\\s+hai\\s+na|jo\\s+hai|hai\\s+na|search\\s+box\\s+mein|box\\s+mein|vahan\\s+(?:par|per|pe)|wahan\\s+(?:par|per|pe)|vaha\\s+(?:par|per|pe)|waha\\s+(?:par|per|pe)|over\\s+there|and|aur)\\b\\s+",
            "",
            chunk,
            flags=re.IGNORECASE,
        ).strip()
        q = _sanitize_youtube_query(chunk)
        if not q:
            continue
        if re.search(r"\\b(?:chala|play|koi\\s+bhi|chrome|youtube|open|and|aur)\\b", q, re.IGNORECASE):
            continue
        return q
    return None


_SHOT_CACHE = {"ts": 0.0, "b64": "", "kb": 0}


def capture_fast_screen_b64(max_width: int = 880, quality: int = 55, ttl: float = 12.0, force: bool = False):
    """Capture 1 tiny compressed JPEG (45% fewer bytes & tokens) and reuse it across API failovers!"""
    now = time.time()
    if not force and _SHOT_CACHE["b64"] and (now - _SHOT_CACHE["ts"]) < ttl:
        print(f"[Cache] Reusing screenshot ({_SHOT_CACHE['kb']} KB, 0s capture)!", flush=True)
        return _SHOT_CACHE["b64"]
    try:
        import base64
        import io
        from PIL import ImageGrab
        t0 = time.time()
        img = ImageGrab.grab()
        if img.width > max_width:
            ratio = max_width / float(img.width)
            img = img.resize((max_width, max(1, int(img.height * ratio))))
        if img.mode != "RGB":
            img = img.convert("RGB")
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=quality, optimize=True)
        raw = buf.getvalue()
        b64 = base64.b64encode(raw).decode("ascii")
        kb = max(1, len(raw) // 1024)
        _SHOT_CACHE["ts"] = time.time()
        _SHOT_CACHE["b64"] = b64
        _SHOT_CACHE["kb"] = kb
        print(f"[ScreenShot] Captured {img.width}x{img.height} JPEG ({kb} KB) in {int((time.time() - t0) * 1000)}ms", flush=True)
        return b64
    except Exception as exc:
        print(f"[ScreenMonitor] Screenshot capture error: {exc}", flush=True)
        return None


def analyze_screen_fast(
    question: str,
    openrouter_model: str = "google/gemma-4-31b-it:free",
    nvidia_model: str = "nvidia/nemotron-3.5-super-vl-120b-a12b",
    gemini_model: str = "gemini-3.5-flash-lite",
):
    """2-cycle round-robin screen analysis (Gemini -> OpenRouter -> NVIDIA x2) reusing 1 cached JPEG."""
    global _VISION_OUTAGE_UNTIL
    load_dotenv(ENV_FILE, override=False)
    b64 = capture_fast_screen_b64(max_width=880, quality=55, ttl=12.0)
    if not b64:
        return "Sir, screenshot capture nahi ho paya — Pillow install check karein.", "error"
    data_url = f"data:image/jpeg;base64,{b64}"
    user_content = [
        {"type": "text", "text": f"{question.strip()}\\nReply briefly in Hinglish/English to Sir (max 2 sentences)."},
        {"type": "image_url", "image_url": {"url": data_url}},
    ]
    g_key = os.getenv("GEMINI_API_KEY", "").strip()
    n_key = os.getenv("NVIDIA_API_KEY", "").strip()
    or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    ring = []
    if g_key:
        ring.append(("Gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", g_key, gemini_model, {}))
    if or_key:
        or_cands = [openrouter_model] + [m for m in OPENROUTER_MODELS if m != openrouter_model]
        ring.append(("OpenRouter", "https://openrouter.ai/api/v1/chat/completions", or_key, or_cands[0], {"HTTP-Referer": "https://jarvis-desktop.local", "X-Title": "Jarvis Dynamic Island"}))
        if len(or_cands) > 1:
            ring.append(("OpenRouter", "https://openrouter.ai/api/v1/chat/completions", or_key, or_cands[1], {"HTTP-Referer": "https://jarvis-desktop.local", "X-Title": "Jarvis Dynamic Island"}))
    if n_key and time.time() >= _VISION_OUTAGE_UNTIL:
        ring.append(("NVIDIA", "https://integrate.api.nvidia.com/v1/chat/completions", n_key, nvidia_model, {}))
    dead = set()
    errors = []
    for rnd in (1, 2):
        if rnd == 2:
            if not [x for x in ring if f"{x[0]}:{x[3]}" not in dead]:
                break
            print("[ScreenMonitor] Round 2/2 — retrying cached JPEG (no re-capture!)...", flush=True)
            time.sleep(1.0)
        for label, url, key, mdl, extra_hdrs in ring:
            pid = f"{label}:{mdl}"
            if pid in dead:
                continue
            t0 = time.time()
            try:
                hdrs = {"Content-Type": "application/json", "Authorization": f"Bearer {key}"}
                hdrs.update(extra_hdrs)
                r = _HTTP_SESSION.post(
                    url,
                    headers=hdrs,
                    json={"model": mdl, "messages": [{"role": "user", "content": user_content}], "temperature": 0.3, "max_tokens": 180},
                    timeout=14,
                )
                ping_ms = int((time.time() - t0) * 1000)
                if r.ok:
                    ch = ((r.json() or {}).get("choices") or [{}])[0]
                    txt = strip_markdown(str((ch.get("message") or {}).get("content") or ""))
                    if txt:
                        print(f"[Ping] Screen {label} OK in {ping_ms}ms (R{rnd}/2)", flush=True)
                        return txt, mdl
                    errors.append(f"{label} empty")
                else:
                    errors.append(f"{label} R{rnd} {r.status_code}")
                    if label == "NVIDIA" and r.status_code == 503:
                        _VISION_OUTAGE_UNTIL = time.time() + 900
                        dead.add(pid)
                    elif r.status_code in (401, 404):
                        dead.add(pid)
            except Exception:
                errors.append(f"{label} R{rnd} timeout")
    return f"Sir, screen abhi analyze nahi ho payi — 2 baar round-robin try kiya ({' | '.join(errors[-3:])[:85]}).", "error"


_WIN32_POINT_CLS = None
if os.name == "nt":
    try:
        class _WIN32_POINT(ctypes.Structure):
            _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]
        _WIN32_POINT_CLS = _WIN32_POINT
    except Exception:
        _WIN32_POINT_CLS = None


def parse_agent_cursor_action(line: str):
    """Extract real (x, y, label) from a windows-use Tool Call or Tool Result line, else None."""
    txt = str(line or "")
    if "Tool Call:" in txt:
        action_part = txt.split("Tool Call:", 1)[1].strip()
        m_loc = (
            re.search(r"\\bto_loc\\s*=\\s*[\\[(]\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*[\\])]", action_part)
            or re.search(r"\\b(?:start_loc|loc)\\s*=\\s*[\\[(]\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*[\\])]", action_part)
        )
        if not m_loc:
            return None
        x, y = int(m_loc.group(1)), int(m_loc.group(2))
        if x < 0 or y < 0:
            return None
        ap_l = action_part.lower()
        if ap_l.startswith("doubleclick") or ap_l.startswith("double_click"):
            lbl = "DBL CLICK"
        elif ap_l.startswith("rightclick") or ap_l.startswith("right_click"):
            lbl = "R-CLICK"
        elif ap_l.startswith("click"):
            lbl = "CLICK"
        elif ap_l.startswith("type"):
            lbl = "TYPE"
        elif ap_l.startswith("scroll"):
            lbl = "SCROLL"
        elif ap_l.startswith("drag"):
            lbl = "DRAG"
        elif ap_l.startswith("move"):
            lbl = "MOVE"
        else:
            lbl = "ACTION"
        return (x, y, lbl)
    if "Tool Result:" in txt:
        m_at = re.search(r"\\bat\\s*\\(\\s*(-?\\d+)\\s*,\\s*(-?\\d+)\\s*\\)", txt)
        if m_at:
            x, y = int(m_at.group(1)), int(m_at.group(2))
            if x >= 0 and y >= 0:
                return (x, y, "ACTIVE")
    return None


def compute_tracker_step(cur_x: float, cur_y: float, target_x: float, target_y: float, mode: str = "mouse"):
    """Adaptive spring step with deadzone snap (zero 1px jitter, tight real mouse follow, smooth agent glide)."""
    dx = float(target_x) - float(cur_x)
    dy = float(target_y) - float(cur_y)
    dist = math.hypot(dx, dy)
    if dist < 1.0:
        return float(target_x), float(target_y), True
    if mode == "agent":
        alpha = 0.48 if dist > 260.0 else 0.36
    else:
        # Tight low-lag tracking when following the real user mouse
        alpha = 0.78 if dist > 120.0 else 0.62
    return float(cur_x) + dx * alpha, float(cur_y) + dy * alpha, False


def invoke_agent_with_fallback(cmd: str, recent_context: str = "", settings: dict = None, on_proc=None, cancel_event=None, on_step=None, on_narrate=None, on_cursor=None):
    """Run Gemini/NVIDIA/OpenRouter worker with live step + cursor coordinate callbacks."""
    global _VISION_OUTAGE_UNTIL
    t_start = time.time()
    cfg = settings or {}
    raw_use_vision = bool(cfg.get("use_vision", False))
    vision_skipped_outage = False
    if raw_use_vision and time.time() < _VISION_OUTAGE_UNTIL:
        effective_vision = False
        vision_skipped_outage = True
        mins_left = max(1, int((_VISION_OUTAGE_UNTIL - time.time() + 59) // 60))
        print(f"[DIAG] Skipping broken NVIDIA image screening (~{mins_left}m cooldown) — starting directly in fast UI-tree text-only mode!", flush=True)
    else:
        effective_vision = raw_use_vision

    extra_hint = ""
    cmd_low = (cmd or "").lower()
    if re.search(r"\\b(?:paint|draw\\s+circle|fill\\s+red|fill\\s+colou?r)\\b", cmd_low) and not effective_vision:
        extra_hint = "\\n[HINT] Paint's canvas is pixels without UI-tree labels. If you cannot visually confirm a circle on the canvas, tell Sir honestly that Screen Vision is OFF instead of looping Fill/Oval clicks."
    if re.search(r"\\bad\\s*(?:bhi\\s*)?skip\\b|\\bskip\\s*ad\\b", cmd_low) and re.search(r"\\b(?:pause|resume|play|band\\s+ho\\s+gaya)\\b", cmd_low):
        extra_hint += "\\n[FAST-HINT] Do NOT search YouTube for a new video! The current video just paused — click Play/Resume (or press 'k'). ONLY click 'Skip' / 'Skip Ad' if a YouTube ad Skip button is genuinely visible on screen; otherwise tell Sir honestly no ad is showing."
    else:
        yt_q = _extract_chained_youtube_search(cmd)
        wants_same_tab = bool(re.search(r"\\b(?:yahin|yahi|is\\s+tab|this\\s+tab|same\\s+tab|isi\\s+tab)\\b", cmd_low))
        yt_already_open = _has_open_chrome_site("youtube")
        if yt_q and not wants_same_tab and not yt_already_open:
            yt_url = f"https://www.youtube.com/results?search_query={quote_plus(yt_q)}"
            if _launch_windows_target(yt_url):
                print(f"[FAST-PREOPEN] YouTube search '{yt_q}' opened directly (saves ~60s of clicking!)", flush=True)
                if on_step:
                    on_step(f"Opened YouTube · '{yt_q}'")
                time.sleep(1.0)
                extra_hint += f"\\n[FAST-HINT] YouTube search results for '{yt_q}' were ALREADY opened in Chrome! Click the first real video result to play it."
        elif yt_q and yt_already_open:
            extra_hint += f"\\n[FAST-HINT] A YouTube tab is ALREADY open in Chrome! Switch to it, then press Shortcut('ctrl+l'), Shortcut('ctrl+a'), Shortcut('backspace'), Type('https://www.youtube.com/results?search_query={quote_plus(yt_q)}', clear=False, press_enter=True) ONCE (NO new tab, NEVER re-type URL!). Then click the first video result."
        elif "whatsapp" in cmd_low:
            # Speed shortcut: extract exact 10-digit phone number (even with spaces like 629960 2259 or extra digits like '2 line')!
            m_phone = re.search(r"(?:\\+?91[\\s-]*)?([6-9](?:[\\s-]*\\d){9})\\b", cmd)
            if m_phone:
                clean_num = re.sub(r"\\D+", "", m_phone.group(1))
                wa_url = f"https://web.whatsapp.com/send?phone=91{clean_num}"
                extra_hint += f"\\n[FAST-HINT] First reuse any existing WhatsApp tab if open! To message {clean_num} in 1 step, navigate via Ctrl+L directly to {wa_url} (much faster than searching the sidebar). If WhatsApp shows a QR login screen, report honestly that QR scan is needed."
            else:
                extra_hint += "\\n[HINT] FIRST check if a WhatsApp tab is ALREADY open and switch to it (do NOT open a second WhatsApp tab!). Only if none is open, use Ctrl+L to open https://web.whatsapp.com. Report honestly if QR login is needed."
        elif wants_same_tab and re.search(r"\\b(?:song|gaana|gana|play|movie|video)\\b", cmd_low):
            extra_hint += "\\n[FAST-HINT] Sir said 'yahin par/same tab'! Switch to the ALREADY-OPEN YouTube tab and search directly inside YouTube's search bar (do NOT press Ctrl+T and do NOT Google it!)."
    m_close_site = re.search(r"\\b(youtube|whatsapp|gmail|instagram|telegram|flipkart|amazon|chatgpt|gemini|spotify|google)\\b", cmd_low)
    if m_close_site and re.search(r"\\b(?:close|band|hata)\\b", cmd_low) and re.search(r"\\b(?:tabs?|type)\\b", cmd_low) and re.search(r"\\b(?:all|sab|saare|sare|sabhi|jitne)\\b", cmd_low):
        site_lbl = m_close_site.group(1).title()
        extra_hint += f"\\n[FAST-HINT] Close ALL {site_lbl} tabs: inspect ALL Chrome tab titles, close ONE {site_lbl} tab (its close 'x' button or switch + Ctrl+W), then RE-CHECK remaining Chrome tabs and REPEAT until ZERO tab titles contain '{site_lbl}'! Do NOT call done_tool after closing only 1 tab."
    if re.search(r"\\b(?:block|unblock)\\b", cmd_low) and ("whatsapp" in cmd_low or re.search(r"\\b(?:ko|usko|isko)\\s+(?:block|unblock)\\b", cmd_low)):
        extra_hint += "\\n[FAST-HINT] For WhatsApp Block/Unblock: reuse existing WhatsApp tab -> open contact chat -> click contact name header -> scroll Contact Info down -> click 'Block <name>' -> in the popup click the RED 'Block' button (NEVER Cancel!), then verify it changed to 'Unblock' before done_tool."
    if re.search(r"\\b(?:save|sev|rename|naam\\s+edit|file\\s+ka\\s+naam)\\b", cmd_low):
        extra_hint += "\\n[FAST-HINT] SAVE AS RECIPE: Do NOT press Ctrl+N! Press Ctrl+S (if Save As is not already open) -> press Alt+N (focuses File name box) -> Shortcut('ctrl+a') -> Shortcut('backspace') -> Type(text='<exact filename>', clear=False, press_enter=True). NEVER use caret_position='end' + clear=True in Save As ComboBox, and NEVER invent tools like 'Shell Temp'! If overwrite popup appears, click Yes. Verify window title no longer starts with '*' before done_tool."
    if re.search(r"\\byoutube\\b", cmd_low) and re.search(r"\\bupload\\b", cmd_low):
        extra_hint += "\\n[FAST-HINT] YOUTUBE UPLOAD RECIPE: Go directly via Ctrl+L to https://studio.youtube.com (skip YouTube homepage!). Click Create -> Upload videos -> Select files -> in File dialog press Alt+N, Shortcut('ctrl+a'), Type the latest video path from Downloads, Enter. For Title & Description: Click box -> Shortcut('ctrl+a') -> Shortcut('backspace') -> Type(clear=False, press_enter=False) ONCE (NEVER caret_position='end'+clear=True and NEVER re-type into the same box!). Then Next -> Next -> Next -> Public/Unlisted -> Publish."
    if re.search(r"\\bgemini\\b", cmd_low) and "ai studio" not in cmd_low:
        extra_hint += "\\n[FAST-HINT] GEMINI ONLY (NOT AI STUDIO!): NEVER click/type into 'Google AI Studio' or 'Jarvis Dynamic Island' tab! Open a new tab with Shortcut('ctrl+t'), Shortcut('ctrl+l'), Shortcut('ctrl+a'), Shortcut('backspace'), Type('https://gemini.google.com', clear=False, press_enter=True) ONCE (unless a tab explicitly titled 'Google Gemini' is already open)."
        if _wants_last_assistant_prompt(cmd) and recent_context:
            extra_hint += f"\\n[EXACT PROMPT TO PASTE INTO GEMINI]: {recent_context[:480]}\\nPaste that exact prompt into Gemini's chat box (do NOT invent a different prompt and do NOT paste an older user question!)."
    if re.search(r"\\b(?:vs\\s*code|vscode|html)\\b", cmd_low) and re.search(r"\\b(?:run|execute|launch|browser|chrome)\\b", cmd_low):
        extra_hint += "\\n[FAST-HINT] VS CODE HTML RUN: NEVER blindly press Alt+F4 on VS Code! Check if the HTML tab is saved (no '●' / 'Untitled'). If unsaved, press Ctrl+S -> Alt+N -> Shortcut('ctrl+a') -> Type('index.html', clear=False, press_enter=True). Then locate the ACTUAL saved file path before running Start-Process chrome '<real_full_path>'."
    if "notepad" in cmd_low:
        extra_hint += "\\n[FAST-HINT] WIN11 NOTEPAD ANTI-GARBLE: NEVER Type() >60 chars directly into Notepad (it repeats/drops letters!). Write UTF-8 text via Shell or Set-Clipboard + Ctrl+V instead, and open a NEW file (Ctrl+N) when writing a new topic!"

    prompt = build_agent_task(cmd, recent_context) + extra_hint
    token = uuid.uuid4().hex[:8]
    task_file = SCRIPT_DIR / f".jarvis_task_{token}.json"
    res_file = SCRIPT_DIR / f".jarvis_res_{token}.json"
    payload = {
        "prompt": prompt,
        "gemini_model": cfg.get("gemini_model", "gemini-3.5-flash-lite"),
        "gemini_first": bool(cfg.get("gemini_first", True)),
        "nvidia_model": cfg.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
        "openrouter_model": cfg.get("openrouter_model", "google/gemma-4-31b-it:free"),
        "use_vision": effective_vision,
    }
    has_both = bool(
        (os.getenv("GEMINI_API_KEY", "").strip() or os.getenv("NVIDIA_API_KEY", "").strip())
        and os.getenv("OPENROUTER_API_KEY", "").strip()
    )
    max_bad_hits = 12 if (has_both or payload["use_vision"]) else 4
    loop_hits = 0
    bad_resp_hits = 0
    warned_safety = False
    hit_429 = False
    tool_calls = 0
    tool_trace = []
    last_thinking = ""
    try:
        task_file.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        child_env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYGAME_HIDE_SUPPORT_PROMPT": "1", "ANONYMIZED_TELEMETRY": "false", "POSTHOG_DISABLED": "1"}
        proc = subprocess.Popen(
            [sys.executable, str(Path(__file__).resolve()), "--run-agent", str(task_file), str(res_file)],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            env=child_env,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        if on_proc:
            on_proc(proc)
        if on_step:
            on_step("Scanning active window…")
        if proc.stdout:
            for line in proc.stdout:
                if cancel_event and cancel_event.is_set():
                    try:
                        proc.kill()
                    except Exception:
                        pass
                    return "Ji Sir, ruk gaya.", "cancelled"
                sys.stdout.write(line)
                sys.stdout.flush()
                if "[Round " in line and on_step:
                    on_step(line.strip().replace("[Round ", "R").replace("] Trying ", " · ")[:58])
                elif "[Cache] Reusing" in line and on_step:
                    on_step("Reusing cached screen (0s)…")
                elif "[Ping] " in line and on_step:
                    on_step(line.strip().replace("[Ping] ", "⚡ ")[:58])
                elif "Tool Call:" in line:
                    tool_calls += 1
                    action_part = line.split("Tool Call:", 1)[1].strip()
                    tool_trace.append(action_part)
                    if on_cursor:
                        parsed_cur = parse_agent_cursor_action(line)
                        if parsed_cur:
                            on_cursor(parsed_cur[0], parsed_cur[1], parsed_cur[2])
                    spoken = narrate_tool_step(action_part, last_thinking)
                    if on_step:
                        on_step(f"Step {tool_calls} · {spoken.replace('Sir, ', '') if spoken else action_part[:54]}")
                    if on_narrate and spoken:
                        on_narrate(spoken)
                elif "Tool Result:" in line and on_cursor:
                    parsed_cur = parse_agent_cursor_action(line)
                    if parsed_cur:
                        on_cursor(parsed_cur[0], parsed_cur[1], parsed_cur[2])
                elif "Thinking:" in line and on_step:
                    last_thinking = line.split("Thinking:", 1)[1].strip()
                    on_step(f"Planning · {last_thinking[:56]}")
                if "content safety screening" in line.lower() and not warned_safety:
                    warned_safety = True
                    _VISION_OUTAGE_UNTIL = time.time() + 900
                    print("[DIAG] NVIDIA image safety screening is down (503) — cached 15m UI-tree text-only mode so next commands are INSTANT!", flush=True)
                if "Loop detected:" in line:
                    loop_hits += 1
                    print(f"[DIAG] Loop #{loop_hits} — UI change nahi hua (button nahi mila ya Admin app hai).", flush=True)
                    if loop_hits >= 2:
                        try:
                            proc.kill()
                        except Exception:
                            pass
                        elapsed = time.time() - t_start
                        print(f"[Timer] Auto-stopped stuck loop in {elapsed:.1f}s (tools={tool_calls}, loops={loop_hits})", flush=True)
                        if not getattr(invoke_agent_with_fallback, "_in_recovery", False):
                            print("[Recovery] Restarting once with fresh screen & re-read command!", flush=True)
                            if on_step:
                                on_step("Loop hit · Fresh retry re-reading chat…")
                            if on_narrate:
                                on_narrate("Sir, ek baar atak gaya tha — screen aur command dobara fresh check karke try kar raha hoon.")
                            invoke_agent_with_fallback._in_recovery = True
                            try:
                                recovery_cmd = (
                                    f"{cmd}\\n[FRESH RETRY: Previous try got stuck in a loop. Re-read Sir's exact request, "
                                    "inspect the REAL fresh screen, clear any messy input/search box FIRST (clear=True or Ctrl+A + Backspace), "
                                    "type ONCE, and try a different approach!]"
                                )
                                return invoke_agent_with_fallback(
                                    recovery_cmd, recent_context, settings, on_proc, cancel_event, on_step, on_narrate
                                )
                            finally:
                                invoke_agent_with_fallback._in_recovery = False
                        return "Sir, main is step par atak gaya — thoda clear bata dijiye ki kis contact ya box mein kya bhejna/karna hai, taaki main sahi se poora kar sakoon.", "error"
                if (
                    "'NoneType' object is not subscriptable" in line
                    or "Error code: 503" in line
                    or "Provider returned error" in line
                    or "Error code: 410" in line
                    or "Error code: 404" in line
                ):
                    bad_resp_hits += 1
                    print(f"[DIAG] Provider 503/empty error (#{bad_resp_hits}/{max_bad_hits}).", flush=True)
                    if bad_resp_hits >= max_bad_hits:
                        try:
                            proc.kill()
                        except Exception:
                            pass
                        elapsed = time.time() - t_start
                        print(f"[Timer] Fast-aborted provider errors in {elapsed:.1f}s", flush=True)
                        return "Sir, provider server abhi 503 busy/error de raha hai — thodi der baad try karein ya Models menu mein Vision off karke text-only mode chalayein.", "error"
                if "429" in line or "rate limit" in line.lower():
                    hit_429 = True
                    print("[DIAG] Rate limit (429) hit.", flush=True)
        proc.wait(timeout=12)
        elapsed = time.time() - t_start
        v_tag = f"{effective_vision}(outage-skip)" if vision_skipped_outage else str(effective_vision)
        print(f"[Timer] Done in {elapsed:.1f}s (vision={v_tag}, tools={tool_calls}, loops={loop_hits}, 429={hit_429})", flush=True)
        if res_file.exists():
            data = json.loads(res_file.read_text(encoding="utf-8"))
            reply_txt = _friendly_api_error(data.get("reply", "")) if data.get("model") == "error" and "resource_exhausted" in str(data.get("reply", "")).lower() else data.get("reply", "Ji Sir, kaam ho gaya.")
            model_txt = data.get("model", "agent")
            if model_txt.startswith("agent-") and tool_calls == 0:
                honest_hint = ("?" in reply_txt) or any(w in reply_txt.lower() for w in (
                    "available nahi", "nahi mila", "not found", "cannot", "block", "error", "nahi ho paya",
                    "kya jaanna", "please bata", "bataayein", "batayein", "kya karna", "which one", "clarify", "specify", "qr",
                ))
                if not honest_hint:
                    print("[DIAG] ZERO tool calls detected — blocked hallucinated success claim!", flush=True)
                    return "Sir, agent ne screen par koi real click ya type kiya hi nahi (0 actions) — please dobara bolein.", "error"
            if model_txt.startswith("agent-") and tool_calls >= 1:
                try:
                    record_learned_skill(cmd, reply_txt, tool_trace + ([last_thinking] if last_thinking else []))
                except Exception:
                    pass
            return reply_txt, model_txt
        if hit_429:
            return "Sir, API rate limit (429) hit hui — thoda wait karke dubara bolein ya API Keys mein 'Test APIs' check karein.", "error"
        return "Ji Sir, task ruk gaya ya incomplete raha.", "error"
    except Exception as exc:
        return f"Sir, action run nahi ho payi — {exc}", "error"
    finally:
        if on_proc:
            on_proc(None)
        for fp in (task_file, res_file):
            try:
                if fp.exists():
                    fp.unlink()
            except Exception:
                pass


# ---------- Lightweight Native Windows Telemetry (Zero extra packages) ----------
def get_active_window_title() -> str:
    if os.name != "nt":
        return ""
    try:
        user32 = ctypes.windll.user32
        hwnd = user32.GetForegroundWindow()
        if not hwnd:
            return ""
        length = user32.GetWindowTextLengthW(hwnd)
        if length <= 0:
            return ""
        buf = ctypes.create_unicode_buffer(length + 1)
        user32.GetWindowTextW(hwnd, buf, length + 1)
        return buf.value.strip()
    except Exception:
        return ""


def get_system_idle_seconds() -> float:
    if os.name != "nt":
        return 0.0
    try:
        class LASTINPUTINFO(ctypes.Structure):
            _fields_ = [("cbSize", ctypes.c_uint), ("dwTime", ctypes.c_uint)]

        lii = LASTINPUTINFO()
        lii.cbSize = ctypes.sizeof(LASTINPUTINFO)
        if not ctypes.windll.user32.GetLastInputInfo(ctypes.byref(lii)):
            return 0.0
        return max(0.0, (ctypes.windll.kernel32.GetTickCount() - lii.dwTime) / 1000.0)
    except Exception:
        return 0.0


_CPU_PREV_TIMES = None


def get_power_percent():
    """Exact real-time Windows taskbar battery % via kernel32 GetSystemPowerStatus (0 API tokens, 0 WMI lag!)."""
    if os.name != "nt":
        return 100, "AC"
    try:
        class SYSTEM_POWER_STATUS(ctypes.Structure):
            _fields_ = [
                ("ACLineStatus", ctypes.c_ubyte),
                ("BatteryFlag", ctypes.c_ubyte),
                ("BatteryLifePercent", ctypes.c_ubyte),
                ("SystemStatusFlag", ctypes.c_ubyte),
                ("BatteryLifeTime", ctypes.c_ulong),
                ("BatteryFullLifeTime", ctypes.c_ulong),
            ]

        s = SYSTEM_POWER_STATUS()
        if ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(s)):
            pct = int(s.BatteryLifePercent)
            if pct == 255 or pct > 100:
                pct = 100
            src = "AC" if s.ACLineStatus == 1 else "BAT"
            return pct, src
    except Exception:
        pass
    return 100, "AC"


def get_memory_stats() -> tuple:
    """Return (ram_pct, used_gb, total_gb) directly from Win32 GlobalMemoryStatusEx."""
    if os.name != "nt":
        return 42, 3.2, 8.0
    try:
        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        m = MEMORYSTATUSEX()
        m.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)):
            total_gb = m.ullTotalPhys / float(1024 ** 3)
            avail_gb = m.ullAvailPhys / float(1024 ** 3)
            used_gb = max(0.0, total_gb - avail_gb)
            return int(m.dwMemoryLoad), round(used_gb, 2), round(total_gb, 2)
    except Exception:
        pass
    return 40, 3.0, 8.0


def get_memory_percent() -> int:
    return get_memory_stats()[0]


def get_cpu_percent() -> int:
    """Exact live CPU % using Win32 kernel32 GetSystemTimes delta (zero packages, 0 tokens)."""
    global _CPU_PREV_TIMES
    if os.name != "nt":
        return 18
    try:
        class _FILETIME(ctypes.Structure):
            _fields_ = [("dwLowDateTime", ctypes.c_ulong), ("dwHighDateTime", ctypes.c_ulong)]

        def _ft(ft):
            return (int(ft.dwHighDateTime) << 32) | int(ft.dwLowDateTime)

        idle, kernel, user = _FILETIME(), _FILETIME(), _FILETIME()
        if not ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user)):
            return 18
        cur = (_ft(idle), _ft(kernel), _ft(user))
        if _CPU_PREV_TIMES is None:
            _CPU_PREV_TIMES = cur
            time.sleep(0.06)
            ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user))
            cur = (_ft(idle), _ft(kernel), _ft(user))
        d_idle = max(0, cur[0] - _CPU_PREV_TIMES[0])
        d_sys = max(1, (cur[1] - _CPU_PREV_TIMES[1]) + (cur[2] - _CPU_PREV_TIMES[2]))
        _CPU_PREV_TIMES = cur
        return max(0, min(100, int(round((1.0 - (d_idle / float(d_sys))) * 100.0))))
    except Exception:
        return 18


def get_system_telemetry() -> dict:
    """Full live PC snapshot in <2ms using native Win32 APIs (ZERO LLM tokens, exact taskbar battery!)."""
    bat_pct, src = get_power_percent()
    ram_pct, ram_used, ram_total = get_memory_stats()
    cpu_pct = get_cpu_percent()
    disk_pct, disk_free_gb, disk_total_gb = 52, 120.0, 256.0
    try:
        import shutil
        root_drive = "C:\\\\" if os.name == "nt" else "/"
        du = shutil.disk_usage(root_drive)
        disk_total_gb = round(du.total / float(1024 ** 3), 1)
        disk_free_gb = round(du.free / float(1024 ** 3), 1)
        disk_pct = int(round((du.used / float(max(1, du.total))) * 100.0))
    except Exception:
        pass
    uptime_s = 0
    if os.name == "nt":
        try:
            uptime_s = int(ctypes.windll.kernel32.GetTickCount64() // 1000)
        except Exception:
            uptime_s = 0
    hrs, rem = divmod(uptime_s, 3600)
    mins = rem // 60
    uptime_str = f"{hrs}h {mins}m" if hrs > 0 else f"{mins}m"
    return {
        "battery_pct": bat_pct,
        "power_src": src,
        "charging": (src == "AC"),
        "ram_pct": ram_pct,
        "ram_used_gb": ram_used,
        "ram_total_gb": ram_total,
        "cpu_pct": cpu_pct,
        "disk_pct": disk_pct,
        "disk_free_gb": disk_free_gb,
        "disk_total_gb": disk_total_gb,
        "uptime_str": uptime_str,
    }


def build_advisor_message(window_title: str) -> str:
    import random
    title = (window_title or "").lower()
    if any(k in title for k in ("visual studio", "vscode", ".py", ".ts", ".js", "github")):
        return random.choice([
            "Sir, coding badhiya chal rahi hai — koi bug fix ya quick check karoon?",
            "Hey Sir, VS Code pe focus solid hai! Kuch automate karna ho to boliye.",
        ])
    if any(k in title for k in ("youtube", "netflix", "instagram", "shorts", "reels")):
        return random.choice([
            "Break chal raha hai Sir? Koi song change ya focus mode lagayein?",
            "Sir, chhota break accha hai — jab ready ho, bataiye aage kya karein!",
        ])
    return random.choice([
        "Hey Sir! Aaj kis cheez pe kaam karein?",
        "Online hoon Sir — koi naya idea ya task ho to boliye!",
        "Ready hoon Sir! Bataiye, abhi kya start karein?",
        "Kya haal hai Sir? Aaj ka koi task list hai?",
    ])


def put_windows_to_sleep():
    if os.name != "nt":
        return
    subprocess.Popen(
        [
            "powershell",
            "-NoProfile",
            "-Command",
            "Add-Type -AssemblyName System.Windows.Forms; "
            "[System.Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false)",
        ],
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )


def stop_audio_playback():
    global tts_proc
    try:
        if HAS_PYGAME and pygame.mixer.get_init() and pygame.mixer.music.get_busy():
            pygame.mixer.music.stop()
    except Exception:
        pass
    try:
        if tts_proc is not None and tts_proc.poll() is None:
            tts_proc.kill()
        tts_proc = None
    except Exception:
        pass
    try:
        if pyttsx3_engine is not None:
            pyttsx3_engine.stop()
    except Exception:
        pass


def build_deep_jarvis_ssml(text: str, lang: str = "en-US") -> str:
    """SSML tuned for a calm, deeper J.A.R.V.I.S.-style Microsoft SAPI5 baritone."""
    safe = (
        str(text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )
    return (
        f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{lang}">'
        f'<prosody rate="-8%" pitch="-12%">{safe}</prosody>'
        '</speak>'
    )


def speak_microsoft_deep(text: str, is_cancelled=None) -> bool:
    """Reliable Windows System.Speech deep male voice with plain-text fallback (never silently drops audio)."""
    global tts_proc, pyttsx3_engine
    if os.name == "nt":
        try:
            ps_script = (
                "Add-Type -AssemblyName System.Speech; "
                "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                "$s.Volume = 100; "
                "$picked = $false; "
                "foreach ($want in @('Microsoft David','Microsoft George','Microsoft Ravi','Microsoft Mark','Microsoft Richard','Microsoft James')) { "
                "  if ($picked) { break }; "
                "  foreach ($v in $s.GetInstalledVoices()) { "
                "    if ($v.Enabled -and $v.VoiceInfo.Name -like ('*' + $want + '*')) { $s.SelectVoice($v.VoiceInfo.Name); $picked = $true; break } "
                "  } "
                "} "
                "if (-not $picked) { try { $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Male, [System.Speech.Synthesis.VoiceAge]::Adult) } catch {} }; "
                "$lang = 'en-US'; try { if ($s.Voice.Culture.Name) { $lang = $s.Voice.Culture.Name } } catch {}; "
                "$safe = [System.Security.SecurityElement]::Escape($env:JARVIS_TTS_PLAIN); "
                "$ssml = '<speak version=\\"1.0\\" xmlns=\\"http://www.w3.org/2001/10/synthesis\\" xml:lang=\\"' + $lang + '\\"><prosody rate=\\"-2%\\" pitch=\\"-18%\\">' + $safe + '</prosody></speak>'; "
                "$ssml2 = '<speak version=\\"1.0\\" xmlns=\\"http://www.w3.org/2001/10/synthesis\\" xml:lang=\\"' + $lang + '\\"><prosody rate=\\"-1%\\" pitch=\\"-14%\\">' + $safe + '</prosody></speak>'; "
                "try { $s.SpeakSsml($ssml) } catch { try { $s.SpeakSsml($ssml2) } catch { $s.Rate = -1; $s.Speak($env:JARVIS_TTS_PLAIN) } }"
            )
            env = {**os.environ, "JARVIS_TTS_PLAIN": str(text or "")}
            proc = subprocess.Popen(
                ["powershell", "-NoProfile", "-Command", ps_script],
                env=env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                text=True,
                encoding="utf-8",
                errors="replace",
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            )
            tts_proc = proc
            while proc.poll() is None:
                if is_cancelled and is_cancelled():
                    proc.kill()
                    tts_proc = None
                    return False
                time.sleep(0.08)
            err_out = ""
            try:
                err_out = (proc.stderr.read() if proc.stderr else "").strip()
            except Exception:
                pass
            tts_proc = None
            if proc.returncode == 0:
                print(f"[TTS] Deep Microsoft voice OK ({len(text)} chars)", flush=True)
                return True
            if err_out:
                print(f"[MS Deep Voice stderr] {err_out[:180]}", flush=True)
        except Exception as exc:
            print(f"[MS Deep Voice error] {exc}", flush=True)
    # Last-resort fallback (non-Windows or PowerShell blocked)
    try:
        pyttsx3_engine = pyttsx3.init()
        pyttsx3_engine.setProperty("rate", 150)
        pyttsx3_engine.setProperty("volume", 1.0)
        for v in pyttsx3_engine.getProperty("voices") or []:
            nm = (getattr(v, "name", "") or "").lower()
            if any(m in nm for m in ("david", "george", "mark", "ravi", "male")):
                pyttsx3_engine.setProperty("voice", v.id)
                break
        pyttsx3_engine.say(text)
        pyttsx3_engine.runAndWait()
        return True
    except Exception as exc:
        print(f"[TTS error] {exc}", flush=True)
        return False


# ---------- Vector Drawing Primitives ----------
def draw_pill_bg(canvas: tk.Canvas, w: int, h: int, fill: str, outline: str, gloss: bool = True):
    canvas.delete("pill_bg")
    r = (h - 2) // 2
    x1, y1, x2, y2 = 1, 1, w - 1, h - 1
    d = r * 2
    canvas.create_oval(x1, y1, x1 + d, y2, fill=fill, outline="", tags="pill_bg")
    canvas.create_oval(x2 - d, y1, x2, y2, fill=fill, outline="", tags="pill_bg")
    canvas.create_rectangle(x1 + r, y1, x2 - r, y2, fill=fill, outline="", tags="pill_bg")
    canvas.create_arc(x1, y1, x1 + d, y2, start=90, extent=180, style="arc", outline=outline, width=1.2, tags="pill_bg")
    canvas.create_arc(x2 - d, y1, x2, y2, start=270, extent=180, style="arc", outline=outline, width=1.2, tags="pill_bg")
    canvas.create_line(x1 + r, y1, x2 - r, y1, fill=outline, width=1.2, tags="pill_bg")
    canvas.create_line(x1 + r, y2, x2 - r, y2, fill=outline, width=1.2, tags="pill_bg")
    if gloss:
        canvas.create_line(x1 + r + 8, y1 + 1.5, x2 - r - 8, y1 + 1.5, fill="#1E293B", width=1, tags="pill_bg")
    canvas.tag_lower("pill_bg")


def draw_rounded_rect(canvas: tk.Canvas, x1, y1, x2, y2, r, fill="", outline="", width=1, tags=""):
    d = r * 2
    if fill:
        canvas.create_oval(x1, y1, x1 + d, y1 + d, fill=fill, outline="", tags=tags)
        canvas.create_oval(x2 - d, y1, x2, y1 + d, fill=fill, outline="", tags=tags)
        canvas.create_oval(x1, y2 - d, x1 + d, y2, fill=fill, outline="", tags=tags)
        canvas.create_oval(x2 - d, y2 - d, x2, y2, fill=fill, outline="", tags=tags)
        canvas.create_rectangle(x1 + r, y1, x2 - r, y2, fill=fill, outline="", tags=tags)
        canvas.create_rectangle(x1, y1 + r, x2, y2 - r, fill=fill, outline="", tags=tags)
    if outline:
        canvas.create_arc(x1, y1, x1 + d, y1 + d, start=90, extent=90, style="arc", outline=outline, width=width, tags=tags)
        canvas.create_arc(x2 - d, y1, x2, y1 + d, start=0, extent=90, style="arc", outline=outline, width=width, tags=tags)
        canvas.create_arc(x1, y2 - d, x1 + d, y2, start=180, extent=90, style="arc", outline=outline, width=width, tags=tags)
        canvas.create_arc(x2 - d, y2 - d, x2, y2, start=270, extent=90, style="arc", outline=outline, width=width, tags=tags)
        canvas.create_line(x1 + r, y1, x2 - r, y1, fill=outline, width=width, tags=tags)
        canvas.create_line(x1 + r, y2, x2 - r, y2, fill=outline, width=width, tags=tags)
        canvas.create_line(x1, y1 + r, x1, y2 - r, fill=outline, width=width, tags=tags)
        canvas.create_line(x2, y1 + r, x2, y2 - r, fill=outline, width=width, tags=tags)


class JarvisDesktopApp:
    def __init__(self):
        self.settings = self.load_settings()
        self.theme = THEMES.get(self.settings.get("theme", "obsidian"), THEMES["obsidian"])
        reload_agents(
            bool(self.settings.get("use_vision", False)),
            self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
            self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
            self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
        )
        self.sessions, _prev_id = self.load_sessions()
        # ChatGPT-style fresh empty chat on every launch (old chats stay safely inside Chat History!)
        fresh = {
            "id": uuid.uuid4().hex[:8],
            "title": "New Chat",
            "updated": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "messages": [],
        }
        self.sessions.append(fresh)
        self.active_session_id = fresh["id"]
        self.save_sessions()
        self.hand_ctrl = HandGestureController()

        # Runtime flags
        self.listening = True
        self.hud_open = False
        self.menu_open = False
        self.subpanel_open = False
        self.awake_until = 0.0
        self.last_interaction = time.time()
        self.last_advisor_ts = time.time()
        self.last_latency_ms = 0
        self.last_mode = "STANDBY"
        self.last_status_text = "Listening..."
        self.status_mode = "listening"
        self.anim_tick = 0
        self.running_task = False
        self.agent_running = False
        self.active_agent_cmd = ""
        self.task_queue = []
        self.queue_lock = threading.Lock()
        self.task_gen = 0
        self.agent_proc = None
        self.cancel_event = threading.Event()
        self.is_speaking = threading.Event()
        self.confirming = False
        self.threat_level = "MINIMAL"
        self.power_pct, self.power_src = get_power_percent()
        self.ram_pct = get_memory_percent()
        self.active_win_short = "Desktop"
        self.env_vars_ui = {}

        # ---- Root: Compact Dynamic Island Pill (Top Center) ----
        self.root = tk.Tk()
        self.show_secrets = tk.BooleanVar(master=self.root, value=False)
        self.root.title("Jarvis Dynamic Island")
        self.root.overrideredirect(True)
        self.root.attributes("-topmost", True)
        self.root.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.root.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
            except Exception:
                pass
        self.root.bind("<Escape>", lambda _e: self.trigger_interrupt())

        self.sw = self.root.winfo_screenwidth()
        self.sh = self.root.winfo_screenheight()
        self.island_w = 212
        self.island_h = 42
        self.pill_hovered = False
        def_ix = (self.sw - self.island_w) // 2
        def_iy = 8
        self.island_x = max(4, min(self.sw - self.island_w - 4, int(self.settings.get("island_x", def_ix))))
        self.island_y = max(4, min(self.sh - self.island_h - 4, int(self.settings.get("island_y", def_iy))))
        self.root.geometry(f"{self.island_w}x{self.island_h}+{self.island_x}+{self.island_y}")

        self.bar_canvas = tk.Canvas(
            self.root, width=self.island_w, height=self.island_h, bg=TRANSPARENT_KEY, highlightthickness=0
        )
        self.bar_canvas.pack(fill="both", expand=True)
        draw_pill_bg(self.bar_canvas, self.island_w, self.island_h, self.theme["pill_bg"], self.theme["border_dim"])

        # Minimal Gemini-Live 7-dot living neural pulse orb (click opens Chat HUD, drag moves anywhere, double-click recenters!)
        self.pill_wave = tk.Canvas(self.bar_canvas, width=128, height=30, bg=self.theme["pill_bg"], highlightthickness=0, cursor="hand2")
        self.bar_canvas.create_window(74, self.island_h // 2, window=self.pill_wave)
        self.pill_dot_glows = []
        self.pill_dots = []
        for _i in range(7):
            cx = 16 + _i * 16
            self.pill_dot_glows.append(self.pill_wave.create_oval(cx - 5, 10, cx + 5, 20, fill="", outline=""))
            self.pill_dots.append(self.pill_wave.create_oval(cx - 3, 12, cx + 3, 18, fill=self.theme["ok"], outline=""))
        self.pill_hover_txt = self.pill_wave.create_text(64, 15, text="", fill=self.theme["text"], font=("Segoe UI", 8, "bold"), state="hidden")
        self.status_lbl = None  # Capsule stays minimal dot-pulse (text only appears on hover)

        def _recenter_pill(_e=None):
            nx = (self.sw - self.island_w) // 2
            ny = 8
            self.island_x, self.island_y = nx, ny
            self.root.geometry(f"+{nx}+{ny}")
            self.settings["island_x"] = nx
            self.settings["island_y"] = ny
            self.save_settings()

        self._bind_island_drag(self.bar_canvas, click_cb=None)
        self._bind_island_drag(self.pill_wave, click_cb=self.toggle_hud)
        self.bar_canvas.bind("<Double-Button-1>", _recenter_pill)
        self.pill_wave.bind("<Double-Button-1>", _recenter_pill)
        self.pill_wave.bind("<Enter>", lambda _e: setattr(self, "pill_hovered", True))
        self.pill_wave.bind("<Leave>", lambda _e: setattr(self, "pill_hovered", False))

        # Vector Mic Icon (with diagonal slash when muted)
        self.mic_canvas = tk.Canvas(self.bar_canvas, width=28, height=26, bg=self.theme["pill_bg"], highlightthickness=0, cursor="hand2")
        self.bar_canvas.create_window(self.island_w - 50, self.island_h // 2, window=self.mic_canvas)
        self.mic_canvas.bind("<Button-1>", lambda _e: self.toggle_mic())
        self.draw_mic_icon()

        # Three-dot button (opens floating menu)
        self.dots_canvas = tk.Canvas(self.bar_canvas, width=26, height=26, bg=self.theme["pill_bg"], highlightthickness=0, cursor="hand2")
        self.bar_canvas.create_window(self.island_w - 20, self.island_h // 2, window=self.dots_canvas)
        self.dots_canvas.bind("<Button-1>", lambda _e: self.toggle_floating_menu())
        self.draw_dots_icon()

        # ---- Separate Floating Modern Rounded-Bubble Chat Window ----
        self.hud_w = 416
        self.hud_h = 518
        def_hx = max(12, self.sw - self.hud_w - 20)
        def_hy = max(60, self.sh - self.hud_h - 68)
        self.hud_x = max(4, min(self.sw - self.hud_w - 4, int(self.settings.get("hud_x", def_hx))))
        self.hud_y = max(4, min(self.sh - self.hud_h - 4, int(self.settings.get("hud_y", def_hy))))
        self.hud = tk.Toplevel(self.root)
        self.hud.title("J.A.R.V.I.S. Chat")
        self.hud.overrideredirect(True)
        self.hud.attributes("-topmost", True)
        self.hud.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.hud.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
            except Exception:
                pass
        self.hud.geometry(f"{self.hud_w}x{self.hud_h}+{self.hud_x}+{self.hud_y}")
        self.hud.withdraw()
        self.hud.bind("<Escape>", lambda _e: self.trigger_interrupt())

        self.hud_cv = tk.Canvas(self.hud, width=self.hud_w, height=self.hud_h, bg=TRANSPARENT_KEY, highlightthickness=0)
        self.hud_cv.pack(fill="both", expand=True)
        self.draw_hud_chrome()

        # Live Holographic Waveform Visualization Strip directly under Chat header
        self.chat_wrap = tk.Frame(self.hud_cv, bg=self.theme["bg"])
        self.hud_cv.create_window(self.hud_w // 2, 279, window=self.chat_wrap, width=self.hud_w - 24, height=446)

        self._hud_viz_cv = tk.Canvas(self.chat_wrap, width=self.hud_w - 24, height=18, bg=self.theme["bg"], highlightthickness=0)
        self._hud_viz_cv.pack(fill="x", padx=0, pady=(0, 3))
        self._hud_viz_bars = []
        for _vi in range(28):
            _vx = 18 + _vi * 13
            self._hud_viz_bars.append(self._hud_viz_cv.create_line(_vx, 8, _vx, 10, fill=self.theme["border_dim"], width=2.2, capstyle="round"))

        self.chat_area = tk.Frame(self.chat_wrap, bg=self.theme["bg"])
        self.chat_area.pack(fill="both", expand=True, padx=0, pady=(0, 6))

        self.chat_canvas = tk.Canvas(
            self.chat_area,
            bg=self.theme["bg"],
            highlightthickness=0,
            bd=0,
        )
        self.chat_canvas.pack(side="left", fill="both", expand=True)
        self.chat_scroll_w = self.hud_w - 28
        self._bubble_items = []
        self._tw_bubble_info = None

        def _on_chat_wheel(event):
            if getattr(event, "num", None) == 4:
                delta = -2
            elif getattr(event, "num", None) == 5:
                delta = 2
            else:
                delta = -1 * int((event.delta or 0) / 120) if event.delta else 0
            if delta:
                self.chat_canvas.yview_scroll(delta, "units")

        self.chat_canvas.bind("<MouseWheel>", lambda e: (_on_chat_wheel(e), self._on_hud_user_activity()))
        self.chat_canvas.bind("<Button-4>", lambda e: (_on_chat_wheel(e), self._on_hud_user_activity()))
        self.chat_canvas.bind("<Button-5>", lambda e: (_on_chat_wheel(e), self._on_hud_user_activity()))
        self.hud.bind("<Enter>", lambda _e: self._set_hud_hover(True))
        self.hud.bind("<Leave>", lambda _e: self._set_hud_hover(False))
        self.hud.bind("<Key>", lambda _e: self._on_hud_user_activity())
        self.chat_box = None  # Replaced by rounded-bubble self.chat_canvas

        # Rounded Composer Pill Bar
        self._composer_cv = tk.Canvas(self.chat_wrap, width=self.hud_w - 24, height=46, bg=self.theme["bg"], highlightthickness=0)
        self._composer_cv.pack(fill="x", padx=0, pady=(0, 2))
        draw_rounded_rect(self._composer_cv, 2, 3, self.hud_w - 26, 43, 19, fill=self.theme["panel"], outline=self.theme["border_dim"], width=1.2, tags="comp_bg")

        input_row = tk.Frame(self._composer_cv, bg=self.theme["panel"])
        self._composer_cv.create_window((self.hud_w - 24) // 2, 23, window=input_row, width=self.hud_w - 46, height=32)
        self._input_row = input_row

        self.entry = tk.Entry(
            input_row,
            bg=self.theme["panel"],
            fg=self.theme["text"],
            insertbackground=self.theme["border"],
            relief="flat",
            font=("Segoe UI", 9),
            bd=0,
        )
        self.entry.pack(side="left", fill="x", expand=True, ipady=4, padx=(6, 6))
        self.entry.bind("<Return>", lambda _e: self.on_send_text())
        self.entry.bind("<FocusIn>", lambda _e: self._draw_composer_bg(focused=True))
        self.entry.bind("<FocusOut>", lambda _e: self._draw_composer_bg(focused=False))

        self.stop_btn = tk.Button(
            input_row,
            text="■",
            command=self.trigger_interrupt,
            bg=self.theme["panel_alt"],
            fg=self.theme["danger"],
            activebackground=self.theme["border_dim"],
            relief="flat",
            font=("Segoe UI", 8, "bold"),
            padx=7,
            pady=2,
            bd=0,
            cursor="hand2",
        )
        self.stop_btn.pack(side="left", padx=(0, 5))

        self.send_btn = tk.Button(
            input_row,
            text="↑",
            command=self.on_send_text,
            bg=self.theme["border"],
            fg="#050B12",
            activebackground=self.theme["accent"],
            relief="flat",
            font=("Segoe UI", 10, "bold"),
            padx=10,
            pady=1,
            bd=0,
            cursor="hand2",
        )
        self.send_btn.pack(side="right", padx=(0, 2))
        self.quit_btn = self.stop_btn  # keep attribute safe

        # Click zones on floating chat header: ↺ History, ＋ New Chat, ✕ Close, Drag header
        self.hud_cv.bind("<Button-1>", self.on_hud_click)
        self.hud_cv.bind("<B1-Motion>", self._drag_chat_win)
        self.hud_cv.bind("<ButtonRelease-1>", self._end_chat_drag)

        # ---- Floating On-Demand Live Status Card (HIDDEN by default; opens when Sir asks "kya kar rahe ho"!) ----
        self.action_w = 356
        self.action_h = 166
        self.action_open = False
        self.action_title = "Standby"
        self.action_step = "Ready for your command, Sir."
        self.action_step_shown = "Ready for your command, Sir."
        self.action_started = 0.0
        self.live_progress_steps = []  # [(hh:mm:ss, step_text), ...]
        self._action_hide_after = None
        self._tw_after = None
        self._tw_active = False
        self._tw_full = ""
        self._tw_idx = 0
        self._tw_mode = "chat"
        self.action_win = tk.Toplevel(self.root)
        self.action_win.title("J.A.R.V.I.S. Live")
        self.action_win.overrideredirect(True)
        self.action_win.attributes("-topmost", True)
        self.action_win.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.action_win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                self.action_win.update_idletasks()
                hwnd_a = ctypes.windll.user32.GetParent(self.action_win.winfo_id()) or self.action_win.winfo_id()
                ex_a = ctypes.windll.user32.GetWindowLongW(hwnd_a, -20)
                ctypes.windll.user32.SetWindowLongW(hwnd_a, -20, ex_a | 0x08000000)  # WS_EX_NOACTIVATE — never steal focus!
            except Exception:
                pass
        self.action_x = max(4, min(self.sw - self.action_w - 4, int(self.settings.get("action_x", self.sw - self.action_w - 20))))
        self.action_y = max(4, min(self.sh - self.action_h - 4, int(self.settings.get("action_y", 58))))
        self.action_win.geometry(f"{self.action_w}x{self.action_h}+{self.action_x}+{self.action_y}")
        self.action_win.withdraw()
        self.action_cv = tk.Canvas(self.action_win, width=self.action_w, height=self.action_h, bg=TRANSPARENT_KEY, highlightthickness=0, cursor="fleur")
        self.action_cv.pack(fill="both", expand=True)
        self._make_draggable(self.action_cv, self.action_win, "action")
        self.action_cv.bind("<Double-Button-1>", lambda _e: self.hide_live_action())

        # ---- Holographic Live System Status HUD (0 API tokens, animated circular arc gauges!) ----
        self.sys_hud_w = 376
        self.sys_hud_h = 232
        self.sys_hud_open = False
        self._sys_hud_hide_after = None
        self._sys_hud_last_refresh = 0.0
        self._sys_hud_data = {}
        self.sys_hud_win = tk.Toplevel(self.root)
        self.sys_hud_win.title("J.A.R.V.I.S. System Telemetry")
        self.sys_hud_win.overrideredirect(True)
        self.sys_hud_win.attributes("-topmost", True)
        self.sys_hud_win.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.sys_hud_win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                self.sys_hud_win.update_idletasks()
                hwnd_sh = ctypes.windll.user32.GetParent(self.sys_hud_win.winfo_id()) or self.sys_hud_win.winfo_id()
                ex_sh = ctypes.windll.user32.GetWindowLongW(hwnd_sh, -20)
                ctypes.windll.user32.SetWindowLongW(hwnd_sh, -20, ex_sh | 0x08000000)  # WS_EX_NOACTIVATE
            except Exception:
                pass
        self.sys_hud_x = max(12, self.sw - self.sys_hud_w - 28)
        self.sys_hud_y = max(60, self.sh - self.sys_hud_h - 178)
        self.sys_hud_win.geometry(f"{self.sys_hud_w}x{self.sys_hud_h}+{self.sys_hud_x}+{self.sys_hud_y}")
        self.sys_hud_win.withdraw()
        self.sys_hud_cv = tk.Canvas(self.sys_hud_win, width=self.sys_hud_w, height=self.sys_hud_h, bg=TRANSPARENT_KEY, highlightthickness=0, cursor="fleur")
        self.sys_hud_cv.pack(fill="both", expand=True)
        self._make_draggable(self.sys_hud_cv, self.sys_hud_win, "sys_hud")
        self.sys_hud_cv.bind("<Button-1>", self._on_sys_hud_click, add="+")
        self.sys_hud_cv.bind("<Double-Button-1>", lambda _e: self.hide_system_status_hud())

        # ---- Real-Only Holographic Cursor Tracker (single honest click-through overlay — zero fake sweeping trackers!) ----
        self.cursor_size = 124
        self.cursor_visible = False
        self._agent_cursor_target = None   # (x, y, label, expires_ts)
        self._cursor_ripple_ts = 0.0
        self._cursor_trail = []            # recent real positions [(x, y), ...]
        self._cursor_cur_pos = [self.sw // 2, self.sh // 2]
        self._ghost_specs = [
            {"color": "#38BDF8", "accent": "#E0F2FE", "label": "TRACK", "win": None, "cv": None, "vis": False, "x": float(self.sw // 2), "y": float(self.sh // 2)},
        ]
        for _gs in self._ghost_specs:
            _gw = tk.Toplevel(self.root)
            _gw.overrideredirect(True)
            _gw.attributes("-topmost", True)
            _gw.configure(bg=TRANSPARENT_KEY)
            if os.name == "nt":
                try:
                    _gw.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                    _gw.update_idletasks()
                    _hc = ctypes.windll.user32.GetParent(_gw.winfo_id()) or _gw.winfo_id()
                    _ex = ctypes.windll.user32.GetWindowLongW(_hc, -20)
                    ctypes.windll.user32.SetWindowLongW(_hc, -20, _ex | 0x00080000 | 0x00000020 | 0x08000000)
                except Exception:
                    pass
            _gw.withdraw()
            _gcv = tk.Canvas(_gw, width=self.cursor_size, height=self.cursor_size, bg=TRANSPARENT_KEY, highlightthickness=0)
            _gcv.pack(fill="both", expand=True)
            _gs["win"] = _gw
            _gs["cv"] = _gcv
        self.cursor_win = self._ghost_specs[0]["win"]
        self.cursor_cv = self._ghost_specs[0]["cv"]

        # ---- Compact Floating Glass Menu (directly below Dynamic Island — zero clipping!) ----
        self.menu_w = 248
        self.menu_h = 414
        self.menu_win = tk.Toplevel(self.root)
        self.menu_win.overrideredirect(True)
        self.menu_win.attributes("-topmost", True)
        self.menu_win.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.menu_win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
            except Exception:
                pass
        self.menu_win.withdraw()
        self.build_floating_menu()

        # ---- Settings / History Sub-Panel Popup (opened from right-side menu) ----
        self.sub_w = 500
        self.sub_h = 520
        self.sub_win = tk.Toplevel(self.root)
        self.sub_win.overrideredirect(True)
        self.sub_win.attributes("-topmost", True)
        self.sub_win.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.sub_win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
            except Exception:
                pass
        self.sub_win.withdraw()

        self.sub_cv = tk.Canvas(self.sub_win, width=self.sub_w, height=self.sub_h, bg=TRANSPARENT_KEY, highlightthickness=0)
        self.sub_cv.pack(fill="both", expand=True)
        self.sub_inner = tk.Frame(self.sub_cv, bg=self.theme["bg"])
        self.sub_cv.create_window(self.sub_w // 2, self.sub_h // 2, window=self.sub_inner, width=self.sub_w - 28, height=self.sub_h - 24)
        self.redraw_sub_chrome()

        # ---- Volumetric Holographic Projection Light Beam Overlay (click-through, orb → Chat HUD!) ----
        self.proj_beam_win = tk.Toplevel(self.root)
        self.proj_beam_win.overrideredirect(True)
        self.proj_beam_win.attributes("-topmost", True)
        self.proj_beam_win.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.proj_beam_win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                self.proj_beam_win.wm_attributes("-alpha", 0.66)
                self.proj_beam_win.update_idletasks()
                hwnd_pb = ctypes.windll.user32.GetParent(self.proj_beam_win.winfo_id()) or self.proj_beam_win.winfo_id()
                ex_pb = ctypes.windll.user32.GetWindowLongW(hwnd_pb, -20)
                ctypes.windll.user32.SetWindowLongW(hwnd_pb, -20, ex_pb | 0x00080000 | 0x00000020 | 0x08000000)
            except Exception:
                pass
        self.proj_beam_win.withdraw()
        self.proj_beam_cv = tk.Canvas(self.proj_beam_win, bg=TRANSPARENT_KEY, highlightthickness=0)
        self.proj_beam_cv.pack(fill="both", expand=True)
        self._proj_anim_after = None
        self._proj_autoclose_after = None
        self._proj_closing = False
        self._hud_hovered = False
        self._proj_step = 0
        self._proj_active = False

        # ---- Bottom-Right Floating Gemini-Live Circular Animated Orb (replaces plain text pill!) ----
        self.widget_w = 92
        self.widget_h = 92
        self.widget = tk.Toplevel(self.root)
        self.widget.overrideredirect(True)
        self.widget.attributes("-topmost", True)
        self.widget.configure(bg=TRANSPARENT_KEY)
        if os.name == "nt":
            try:
                self.widget.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                self.widget.update_idletasks()
                hwnd_w = ctypes.windll.user32.GetParent(self.widget.winfo_id()) or self.widget.winfo_id()
                ex_w = ctypes.windll.user32.GetWindowLongW(hwnd_w, -20)
                ctypes.windll.user32.SetWindowLongW(hwnd_w, -20, ex_w | 0x08000000)  # WS_EX_NOACTIVATE
            except Exception:
                pass
        def_wx = self.sw - self.widget_w - 28
        def_wy = self.sh - self.widget_h - 68
        self.orb_x = max(4, min(self.sw - self.widget_w - 4, int(self.settings.get("widget_x", def_wx))))
        self.orb_y = max(4, min(self.sh - self.widget_h - 4, int(self.settings.get("widget_y", def_wy))))
        self.widget.geometry(f"{self.widget_w}x{self.widget_h}+{self.orb_x}+{self.orb_y}")
        self.w_canvas = tk.Canvas(self.widget, width=self.widget_w, height=self.widget_h, bg=TRANSPARENT_KEY, highlightthickness=0, cursor="hand2")
        self.w_canvas.pack(fill="both", expand=True)
        # Pre-create smooth circular orb graphics (no flicker redraws!)
        oc = 46
        self.orb_bg = self.w_canvas.create_oval(oc - 31, oc - 31, oc + 31, oc + 31, fill="#050C16", outline="#15324B", width=1.4)
        self.orb_arc_outer = self.w_canvas.create_arc(oc - 37, oc - 37, oc + 37, oc + 37, start=0, extent=110, style="arc", outline=self.theme["accent"], width=2.0)
        self.orb_arc_inner = self.w_canvas.create_arc(oc - 37, oc - 37, oc + 37, oc + 37, start=180, extent=90, style="arc", outline=self.theme["border"], width=1.8)
        self.orb_ring_dots = []
        for _oi in range(12):
            self.orb_ring_dots.append(self.w_canvas.create_oval(oc - 2, oc - 2, oc + 2, oc + 2, fill=self.theme["ok"], outline=""))
        self.orb_halo = self.w_canvas.create_oval(oc - 14, oc - 14, oc + 14, oc + 14, fill="", outline=self.theme["accent"], width=1.2)
        self.w_dot = self.w_canvas.create_oval(oc - 7, oc - 7, oc + 7, oc + 7, fill=self.theme["ok"], outline="")
        self.w_text = None  # Pure animated Gemini-Live circular orb (zero cluttered text!)
        self.w_canvas.bind("<ButtonPress-1>", self.start_drag)
        self.w_canvas.bind("<B1-Motion>", self.do_drag)
        self.w_canvas.bind("<ButtonRelease-1>", self.end_drag)

        # Sync Headroom settings & launch localhost Task Observer HTTP server
        HEADROOM_ENGINE.enabled = bool(self.settings.get("headroom_enabled", True))
        HEADROOM_ENGINE.default_budget_chars = int(self.settings.get("headroom_budget_chars", 1000) or 1000)
        self._obs_task_id = None
        self.observer_server = None
        self.observer_url = ""
        if bool(self.settings.get("observer_enabled", True)):
            try:
                _obs_port = int(self.settings.get("observer_port", 8788) or 8788)
                self.observer_server = TaskObserverServer(
                    port=_obs_port,
                    on_cancel=lambda: self.root.after(0, lambda: self.trigger_interrupt(clear_queue=False)),
                )
                self.observer_url = self.observer_server.start()
            except Exception as _obs_exc:
                print(f"[Observer] Startup warning: {_obs_exc}", flush=True)

        self.render_chat()
        self.animate_loop()
        threading.Thread(target=self.listen_loop, daemon=True).start()
        threading.Thread(target=self.advisor_loop, daemon=True).start()
        threading.Thread(target=self.telemetry_loop, daemon=True).start()

    # ---------- Theme Helpers ----------
    def apply_theme(self, theme_id: str):
        if theme_id not in THEMES:
            return
        self.settings["theme"] = theme_id
        self.save_settings()
        self.theme = THEMES[theme_id]
        t = self.theme
        draw_pill_bg(self.bar_canvas, self.island_w, self.island_h, t["pill_bg"], t["border_dim"])
        self.pill_wave.configure(bg=t["pill_bg"])
        self.mic_canvas.configure(bg=t["pill_bg"])
        self.dots_canvas.configure(bg=t["pill_bg"])
        self.draw_mic_icon()
        self.draw_dots_icon()
        self.draw_hud_chrome()
        self.chat_wrap.configure(bg=t["bg"])
        self._hud_viz_cv.configure(bg=t["bg"])
        self.chat_area.configure(bg=t["bg"])
        self.chat_canvas.configure(bg=t["bg"])
        self._composer_cv.configure(bg=t["bg"])
        self._draw_composer_bg(focused=False)
        self._input_row.configure(bg=t["panel"])
        self.entry.configure(bg=t["panel"], fg=t["text"], insertbackground=t["border"])
        self.stop_btn.configure(bg=t["panel_alt"], fg=t["danger"])
        self.send_btn.configure(bg=t["border"])
        self.build_floating_menu()
        self.redraw_sub_chrome()
        self.w_canvas.itemconfigure(self.orb_bg, fill=t["pill_bg"], outline=t["border_dim"])
        self.render_chat()

    def _draw_composer_bg(self, focused: bool = False):
        if not hasattr(self, "_composer_cv"):
            return
        t = self.theme
        self._composer_cv.delete("comp_bg")
        out_col = t["border"] if focused else t["border_dim"]
        draw_rounded_rect(self._composer_cv, 2, 3, self.hud_w - 26, 43, 19, fill=t["panel"], outline=out_col, width=1.3 if focused else 1.1, tags="comp_bg")
        self._composer_cv.tag_lower("comp_bg")

    # ---------- Vector Icons & Holographic HUD ----------
    def draw_mic_icon(self):
        c = self.mic_canvas
        c.delete("all")
        color = self.theme["ok"] if self.listening else self.theme["dim"]
        c.create_oval(10, 4, 18, 12, fill=color, outline="")
        c.create_rectangle(10, 8, 18, 14, fill=color, outline="")
        c.create_oval(10, 10, 18, 17, fill=color, outline="")
        c.create_arc(7, 8, 21, 19, start=180, extent=180, style="arc", outline=color, width=1.8)
        c.create_line(14, 19, 14, 22, fill=color, width=1.8)
        c.create_line(10, 22, 18, 22, fill=color, width=1.8, capstyle="round")
        if not self.listening:
            c.create_line(5, 22, 23, 4, fill=self.theme["danger"], width=2.2, capstyle="round")

    def draw_dots_icon(self):
        c = self.dots_canvas
        c.delete("all")
        color = self.theme["border"] if self.hud_open else self.theme["muted"]
        for cx in (7, 13, 19):
            c.create_oval(cx - 2, 11, cx + 2, 15, fill=color, outline="")

    def _hud_status_label(self) -> tuple:
        t = self.theme
        if not self.listening:
            return "Muted", t["dim"]
        if self.status_mode == "running":
            return "Working live…", t["accent"]
        if self.status_mode == "speaking":
            return "Speaking…", t["border"]
        if self.status_mode == "awake":
            return "Listening…", t["accent"]
        if self.settings.get("screen_monitor_enabled"):
            return "Screen Monitor ON", t["ok"]
        return "Online · Ready", t["ok"]

    def _update_hud_status(self):
        try:
            lbl, col = self._hud_status_label()
            self.hud_cv.itemconfigure("hud_dot", fill=col)
            self.hud_cv.itemconfigure("hud_sub", text=lbl, fill=col if self.status_mode in ("running", "speaking", "awake") else self.theme["muted"])
        except Exception:
            pass

    def draw_hud_chrome(self):
        c = self.hud_cv
        c.delete("static")
        t = self.theme
        w, h = self.hud_w, self.hud_h

        # Outer holographic aura + glowing double-cyan projector frame matching the orb beam!
        draw_rounded_rect(c, 1, 1, w - 1, h - 1, 23, fill="", outline="#154D70", width=2.2, tags="static")
        draw_rounded_rect(c, 3, 3, w - 3, h - 3, 21, fill=t["bg"], outline="#4BD6FF", width=1.4, tags="static")
        # Crisp Iron-Man / Jarvis corner HUD reticle brackets
        blen, bc = 18, "#7EE8FF"
        for (cx, cy, sx, sy) in ((12, 12, 1, 1), (w - 12, 12, -1, 1), (12, h - 12, 1, -1), (w - 12, h - 12, -1, -1)):
            c.create_line(cx, cy + sy * blen, cx, cy, cx + sx * blen, cy, fill=bc, width=1.8, tags="static")
        # Bottom projector aperture lens strip (connects cleanly to the volumetric beam apex!)
        c.create_line(34, h - 3, w - 34, h - 3, fill="#7EE8FF", width=2.4, capstyle="round", tags="static")
        c.create_line(72, h - 6, w - 72, h - 6, fill="#1E6B99", width=1.0, tags="static")

        # Header: glowing dot avatar + title + live state subtitle
        lbl, dot_col = self._hud_status_label()
        c.create_oval(16, 17, 30, 31, fill=t["panel_alt"], outline=dot_col, width=1.5, tags=("static",))
        c.create_oval(20, 21, 26, 27, fill=dot_col, outline="", tags=("static", "hud_dot"))
        c.create_text(38, 18, text="J.A.R.V.I.S.", fill="#E8F9FF", font=("Segoe UI", 10, "bold"), anchor="w", tags="static")
        c.create_text(38, 33, text=lbl, fill=t["muted"], font=("Segoe UI", 8), anchor="w", tags=("static", "hud_sub"))
        c.create_line(16, 48, w - 16, 48, fill="#1E5F82", width=1.0, tags="static")
        c.create_line(16, 48, 96, 48, fill="#4BD6FF", width=1.4, tags="static")

        # Header buttons: ↺ History, ＋ New Chat, ✕ Close
        draw_rounded_rect(c, w - 108, 12, w - 78, 36, 10, fill=t["panel"], outline="#256380", width=1, tags="static")
        c.create_text(w - 93, 24, text="↺", fill=t["muted"], font=("Segoe UI", 10, "bold"), tags="static")
        draw_rounded_rect(c, w - 72, 12, w - 42, 36, 10, fill=t["panel"], outline="#256380", width=1, tags="static")
        c.create_text(w - 57, 24, text="＋", fill=t["text"], font=("Segoe UI", 10, "bold"), tags="static")
        draw_rounded_rect(c, w - 36, 12, w - 12, 36, 10, fill=t["panel"], outline="#256380", width=1, tags="static")
        c.create_text(w - 24, 24, text="✕", fill=t["muted"], font=("Segoe UI", 9, "bold"), tags="static")

    def _drag_chat_win(self, event):
        if getattr(self, "_chat_dragging", False):
            nx, ny = self._clamp_pos(
                self.hud.winfo_x() + event.x - self._cdx,
                self.hud.winfo_y() + event.y - self._cdy,
                self.hud,
            )
            self.hud_x, self.hud_y = nx, ny
            self.hud.geometry(f"+{nx}+{ny}")

    def _end_chat_drag(self, _event):
        if getattr(self, "_chat_dragging", False):
            self._chat_dragging = False
            self.settings["hud_x"] = self.hud_x
            self.settings["hud_y"] = self.hud_y
            self.save_settings()

    def on_hud_click(self, event):
        w = self.hud_w
        self._chat_dragging = False
        if (w - 38) <= event.x <= (w - 10) and 8 <= event.y <= 40:
            self.toggle_hud()
            return
        if (w - 74) <= event.x <= (w - 40) and 8 <= event.y <= 40:
            self.action_new_chat()
            return
        if (w - 110) <= event.x <= (w - 76) and 8 <= event.y <= 40:
            self.open_subpanel("history")
            return
        if event.y <= 48:
            self._chat_dragging = True
            self._cdx, self._cdy = event.x, event.y
        if self.menu_open:
            self.hide_floating_menu()

    # ---------- On-Demand Live Status Card & Animated Cursor Ring ----------
    def _record_live_step(self, step: str):
        clean = re.sub(r"\\s+", " ", (step or "").strip())[:62]
        if not clean:
            return
        ts = datetime.now().strftime("%H:%M:%S")
        if self.live_progress_steps and self.live_progress_steps[-1][1] == clean:
            return
        self.live_progress_steps.append((ts, clean))
        if len(self.live_progress_steps) > 12:
            self.live_progress_steps = self.live_progress_steps[-12:]
        TASK_OBSERVER.log_step(clean, task_id=getattr(self, "_obs_task_id", None))

    def show_live_action(self, title: str, step: str, auto_hide_ms: int = 0, force: bool = False):
        """Record live step silently by default; only show popup if force=True or show_live_popup setting is ON."""
        def _do():
            if not self.action_started or title in ("Working Live…", "Next Queued Task"):
                self.action_started = time.time()
            self.action_title = (title or "Live Status")[:34]
            new_step = (step or "")[:62]
            if new_step:
                self._record_live_step(new_step)
                if new_step != self.action_step:
                    self.action_step = new_step
                    self.action_step_shown = ""
            should_show = bool(force or self.settings.get("show_live_popup", False))
            if not should_show:
                return
            if self._action_hide_after is not None:
                try:
                    self.root.after_cancel(self._action_hide_after)
                except Exception:
                    pass
                self._action_hide_after = None
            if not self.action_open:
                self.action_open = True
                self.action_win.geometry(f"{self.action_w}x{self.action_h}+{self.action_x}+{self.action_y}")
                self.action_win.deiconify()
                self.action_win.lift()
            self._redraw_action_card()
            if auto_hide_ms > 0:
                self._action_hide_after = self.root.after(auto_hide_ms, self.hide_live_action)
        self.root.after(0, _do)

    def show_on_demand_status_card(self, auto_hide_ms: int = 7000) -> str:
        """Return crisp 1-sentence Hinglish progress update AND pop up the upgraded Live Status Card without interrupting the active agent!"""
        with self.queue_lock:
            q_len = len(self.task_queue)
        if self.agent_running and self.active_agent_cmd:
            latest = self.live_progress_steps[-1][1] if self.live_progress_steps else self.action_step
            title = f"Working Live ({q_len} queued)" if q_len else "Working Live"
            self.show_live_action(title, latest or self.active_agent_cmd[:56], auto_hide_ms=auto_hide_ms, force=True)
            el = int(max(0.0, time.time() - (self.action_started or time.time())))
            return f"Sir, abhi '{self.active_agent_cmd[:42]}' chal raha hai ({el}s hue) — latest step: {latest[:54]}."
        if q_len:
            self.show_live_action(f"Queue Pending ({q_len})", self.task_queue[0][:56], auto_hide_ms=auto_hide_ms, force=True)
            return f"Sir, queue mein {q_len} task pending hain — next hai '{self.task_queue[0][:40]}'."
        last_line = self.live_progress_steps[-1][1] if self.live_progress_steps else "Ready for your command, Sir."
        self.show_live_action("Standby · Ready", last_line, auto_hide_ms=4200, force=True)
        return "Sir, abhi koi task nahi chal raha — main bilkul ready hoon."

    def update_live_step(self, step: str):
        def _do():
            new_step = (step or "")[:62]
            if not new_step:
                return
            self._record_live_step(new_step)
            if new_step != self.action_step:
                self.action_step = new_step
                self.action_step_shown = ""
            if self.action_open:
                self._redraw_action_card()
        self.root.after(0, _do)

    def hide_live_action(self):
        self.action_open = False
        self._action_hide_after = None
        try:
            self.action_win.withdraw()
        except Exception:
            pass

    def _redraw_action_card(self):
        c = self.action_cv
        c.delete("all")
        t = self.theme
        w, h = self.action_w, self.action_h
        is_busy = bool(self.agent_running or self.running_task)
        draw_rounded_rect(c, 2, 2, w - 2, h - 2, 18, fill=t["bg"], outline=t["accent"] if is_busy else t["border"], width=1.4)
        # Header: glowing dot + title + elapsed timer
        pulse = (self.anim_tick % 4) < 2
        dot_col = t["accent"] if (is_busy and pulse) else (t["border"] if is_busy else t["ok"])
        c.create_oval(15, 16, 24, 25, fill=dot_col, outline="")
        c.create_text(32, 20, text=self.action_title, fill=t["text"], font=("Segoe UI", 9, "bold"), anchor="w")
        el = max(0.0, time.time() - (self.action_started or time.time()))
        c.create_text(w - 16, 20, text=f"{el:.1f}s" if is_busy else "Idle", fill=t["muted"], font=("Consolas", 8), anchor="e")
        # Active command subtitle
        task_line = (self.active_agent_cmd or self.action_step or "Ready for your command, Sir.")[:48]
        c.create_text(16, 40, text=task_line, fill=t["border"] if is_busy else t["ok"], font=("Segoe UI", 8, "bold"), anchor="w")
        c.create_line(14, 54, w - 14, 54, fill=t["border_dim"], width=1)
        # Last 3 timestamped progress steps
        recent = self.live_progress_steps[-3:]
        if not recent:
            recent = [(datetime.now().strftime("%H:%M:%S"), "No active steps yet.")]
        y_row = 70
        for idx, (ts_s, st_txt) in enumerate(reversed(recent)):
            is_newest = (idx == 0)
            c.create_oval(18, y_row - 3, 24, y_row + 3, fill=t["accent"] if (is_newest and is_busy) else t["dim"], outline="")
            c.create_text(31, y_row, text=st_txt[:40], fill=t["text"] if is_newest else t["muted"], font=("Segoe UI", 8), anchor="w")
            c.create_text(w - 16, y_row, text=ts_s, fill=t["dim"], font=("Consolas", 7), anchor="e")
            y_row += 22
        # Shimmer progress bar
        bx1, bx2, by = 16, w - 16, h - 14
        draw_rounded_rect(c, bx1, by - 2, bx2, by + 2, 2, fill=t["panel_alt"], outline="")
        span = bx2 - bx1
        seg_w = max(44, int(span * 0.34))
        pos = (self.anim_tick * 16) % max(1, span - seg_w)
        if is_busy:
            draw_rounded_rect(c, bx1 + pos, by - 2, bx1 + pos + seg_w, by + 2, 2, fill=t["accent"], outline="")
        else:
            draw_rounded_rect(c, bx1, by - 2, bx2, by + 2, 2, fill=t["ok"], outline="")

    # ---------- Live Holographic System Status HUD (0 Tokens, Exact Win32!) ----------
    def _on_sys_hud_click(self, event):
        if event.x >= self.sys_hud_w - 34 and event.y <= 34:
            self.hide_system_status_hud()

    def show_system_status_hud(self, auto_hide_ms: int = 12000) -> str:
        """Instant 0-token Win32 telemetry HUD with animated circular gauges (exact taskbar battery %!)."""
        data = get_system_telemetry()
        self._sys_hud_data = data
        self._sys_hud_last_refresh = time.time()

        def _show():
            if self._sys_hud_hide_after is not None:
                try:
                    self.root.after_cancel(self._sys_hud_hide_after)
                except Exception:
                    pass
                self._sys_hud_hide_after = None
            ox = self.widget.winfo_x() + self.widget_w // 2
            oy = self.widget.winfo_y()
            tx = max(8, min(self.sw - self.sys_hud_w - 8, ox - self.sys_hud_w + 54))
            ty = max(56, oy - self.sys_hud_h - 36)
            if ty < 56:
                ty = min(self.sh - self.sys_hud_h - 12, self.widget.winfo_y() + self.widget_h + 24)
            self.sys_hud_x, self.sys_hud_y = tx, ty
            self.sys_hud_open = True
            self.sys_hud_win.geometry(f"{self.sys_hud_w}x{self.sys_hud_h}+{tx}+{ty}")
            self.sys_hud_win.deiconify()
            self.sys_hud_win.lift()
            self._redraw_system_status_hud()
            if auto_hide_ms > 0:
                self._sys_hud_hide_after = self.root.after(auto_hide_ms, self.hide_system_status_hud)

        self.root.after(0, _show)
        chg_txt = "charging par hai" if data["charging"] else "battery par hai"
        return (
            f"Sir, live system status: Battery {data['battery_pct']}% ({chg_txt}), "
            f"RAM {data['ram_pct']}% ({data['ram_used_gb']:.1f}/{data['ram_total_gb']:.1f} GB), "
            f"CPU {data['cpu_pct']}%, C: {data['disk_free_gb']:.0f} GB free."
        )

    def hide_system_status_hud(self):
        self.sys_hud_open = False
        if self._sys_hud_hide_after is not None:
            try:
                self.root.after_cancel(self._sys_hud_hide_after)
            except Exception:
                pass
            self._sys_hud_hide_after = None
        try:
            self.sys_hud_win.withdraw()
        except Exception:
            pass

    def _draw_arc_gauge(self, c: tk.Canvas, cx: int, cy: int, r: int, pct: int, col: str, title: str, sub: str):
        pct_c = max(0, min(100, int(pct)))
        c.create_oval(cx - r, cy - r, cx + r, cy + r, outline="#133247", width=6)
        c.create_arc(cx - r, cy - r, cx + r, cy + r, start=90, extent=-3.6 * pct_c, style="arc", outline=col, width=6)
        # Subtle glowing inner reticle
        c.create_oval(cx - r + 8, cy - r + 8, cx + r - 8, cy + r - 8, outline="#1D4E6E", width=1, dash=(3, 4))
        c.create_text(cx, cy - 3, text=f"{pct_c}%", fill="#ECF9FF", font=("Segoe UI", 12, "bold"))
        c.create_text(cx, cy + 13, text=title, fill=col, font=("Segoe UI", 7, "bold"))
        c.create_text(cx, cy + r + 14, text=sub, fill="#8FC3DB", font=("Segoe UI", 7))

    def _redraw_system_status_hud(self):
        c = self.sys_hud_cv
        c.delete("all")
        d = self._sys_hud_data or get_system_telemetry()
        w, h = self.sys_hud_w, self.sys_hud_h
        # Matching holographic outer glow & reticle corners
        draw_rounded_rect(c, 1, 1, w - 1, h - 1, 20, fill="", outline="#154D70", width=2.2)
        draw_rounded_rect(c, 3, 3, w - 3, h - 3, 18, fill="#04101A", outline="#4BD6FF", width=1.4)
        for (cx, cy, sx, sy) in ((12, 12, 1, 1), (w - 12, 12, -1, 1), (12, h - 12, 1, -1), (w - 12, h - 12, -1, -1)):
            c.create_line(cx, cy + sy * 14, cx, cy, cx + sx * 14, cy, fill="#7EE8FF", width=1.6)
        # Header
        pulse = (self.anim_tick % 6) < 3
        c.create_oval(16, 15, 24, 23, fill="#34D399" if pulse else "#4BD6FF", outline="")
        c.create_text(31, 19, text="SYSTEM TELEMETRY", fill="#E8F9FF", font=("Segoe UI", 9, "bold"), anchor="w")
        c.create_text(w - 42, 19, text="LIVE", fill="#34D399", font=("Consolas", 7, "bold"), anchor="e")
        c.create_text(w - 18, 19, text="✕", fill="#8FC3DB", font=("Segoe UI", 9, "bold"))
        c.create_line(14, 34, w - 14, 34, fill="#1E5F82", width=1)
        # 3 animated circular gauges: Battery (exact taskbar %), CPU, RAM
        bat = d["battery_pct"]
        bat_col = "#34D399" if d["charging"] else ("#F87171" if bat <= 20 else "#4BD6FF")
        bat_sub = "⚡ Charging" if d["charging"] else "On Battery"
        cpu_col = "#F59E0B" if d["cpu_pct"] >= 75 else "#A78BFA"
        ram_col = "#F87171" if d["ram_pct"] >= 85 else "#38BDF8"
        self._draw_arc_gauge(c, 68, 92, 34, bat, bat_col, "BATTERY", bat_sub)
        self._draw_arc_gauge(c, 188, 92, 34, d["cpu_pct"], cpu_col, "CPU", "Live Load")
        self._draw_arc_gauge(c, 308, 92, 34, d["ram_pct"], ram_col, "RAM", f"{d['ram_used_gb']:.1f}/{d['ram_total_gb']:.1f} GB")
        # Disk C: horizontal glow bar
        c.create_text(18, 162, text="STORAGE (C:)", fill="#8FC3DB", font=("Segoe UI", 7, "bold"), anchor="w")
        c.create_text(w - 18, 162, text=f"{d['disk_free_gb']:.0f} GB free / {d['disk_total_gb']:.0f} GB", fill="#E8F9FF", font=("Consolas", 7), anchor="e")
        draw_rounded_rect(c, 18, 174, w - 18, 186, 6, fill="#0D2538", outline="#1F5373", width=1)
        fw = max(12, int((w - 40) * (d["disk_pct"] / 100.0)))
        dcol = "#F59E0B" if d["disk_pct"] >= 85 else "#4BD6FF"
        draw_rounded_rect(c, 20, 176, 20 + fw, 184, 5, fill=dcol, outline="")
        # Footer
        c.create_line(14, 198, w - 14, 198, fill="#12384F", width=1)
        c.create_text(18, 213, text=f"Uptime · {d['uptime_str']}", fill="#8FC3DB", font=("Consolas", 8), anchor="w")
        c.create_text(w - 18, 213, text="Win32 Exact · 1s Sync", fill="#4BD6FF", font=("Segoe UI", 7), anchor="e")

    def _draw_ghost_cursor(self, cv: tk.Canvas, sz: int, col: str, accent: str, label: str, ang: float, pulse: float, mode: str = "mouse", trail=None, cur_x: float = 0.0, cur_y: float = 0.0, ripple_prog: float = -1.0):
        cv.delete("all")
        half = sz // 2
        # Subtle fading motion trail strictly behind real movement
        if trail and len(trail) >= 2:
            n_t = len(trail)
            for ti, (tx_p, ty_p) in enumerate(trail[:-1]):
                rx = half + (tx_p - cur_x)
                ry = half + (ty_p - cur_y)
                if 6 <= rx <= sz - 6 and 6 <= ry <= sz - 6:
                    frac = (ti + 1) / float(n_t)
                    tr = 1.4 + 2.8 * frac
                    cv.create_oval(rx - tr, ry - tr, rx + tr, ry + tr, fill=col, outline="")
        # Expanding sonar ripple ring on real agent click / type / action events
        if 0.0 <= ripple_prog <= 1.0:
            rr = 10 + int(34 * ripple_prog)
            rw = max(1.0, 2.8 * (1.0 - ripple_prog))
            cv.create_oval(half - rr, half - rr, half + rr, half + rr, outline=accent, width=rw)
        # Spinning radar reticle (tighter & calmer when following real mouse, bolder when agent targets a button)
        base_r = 12 if mode == "mouse" else 14
        r_ring = base_r + int((4 if mode == "mouse" else 6) * pulse)
        arc_r = 19 if mode == "mouse" else 23
        cv.create_oval(half - r_ring, half - r_ring, half + r_ring, half + r_ring, outline=col, width=1.4 if mode == "mouse" else 1.8)
        cv.create_arc(half - arc_r, half - arc_r, half + arc_r, half + arc_r, start=ang, extent=88, style="arc", outline=accent, width=1.9)
        cv.create_arc(half - arc_r, half - arc_r, half + arc_r, half + arc_r, start=(ang + 180) % 360, extent=88, style="arc", outline=col, width=1.5)
        # Precision crosshair ticks right around the active hotspot
        if mode == "agent":
            cv.create_line(half - 9, half, half - 4, half, fill=accent, width=1.4)
            cv.create_line(half + 4, half, half + 9, half, fill=accent, width=1.4)
            cv.create_line(half, half - 9, half, half - 4, fill=accent, width=1.4)
            cv.create_line(half, half + 4, half, half + 9, fill=accent, width=1.4)
        # Sleek holographic arrow tip locked dead-center at (half, half)
        pts = [half, half, half, half + 17, half + 5, half + 13, half + 10, half + 20, half + 12, half + 18, half + 7, half + 11, half + 13, half + 10]
        cv.create_polygon(pts, fill=col, outline=accent, width=1.1)
        # Crisp compact tag beside pointer (shows real action or real queue count — never fake tasks)
        tag_w = max(42, len(label) * 6 + 12)
        tag_x1 = min(sz - 4, half + 13 + tag_w)
        tag_x0 = tag_x1 - tag_w
        draw_rounded_rect(cv, tag_x0, half - 14, tag_x1, half + 1, 5, fill="#04121D", outline=col, width=1.0)
        cv.create_text(tag_x0 + 6, half - 6, text=label, fill=accent, font=("Consolas", 7, "bold"), anchor="w")

    def _set_agent_cursor_target(self, x: int, y: int, label: str = "ACTION"):
        self._agent_cursor_target = (int(x), int(y), str(label or "ACTION")[:10], time.time() + 3.2)
        self._cursor_ripple_ts = time.time()
        TASK_OBSERVER.set_cursor(int(x), int(y), str(label or "ACTION")[:10])

    def _get_live_mouse_pos(self):
        if os.name == "nt" and _WIN32_POINT_CLS is not None:
            try:
                pt = _WIN32_POINT_CLS()
                if ctypes.windll.user32.GetCursorPos(ctypes.byref(pt)):
                    return int(pt.x), int(pt.y)
            except Exception:
                pass
        try:
            return int(self.root.winfo_pointerx()), int(self.root.winfo_pointery())
        except Exception:
            return self.sw // 2, self.sh // 2

    def _update_cursor_ring(self, show: bool):
        gs = self._ghost_specs[0]
        sz = self.cursor_size
        half = sz // 2
        if not show:
            if gs["vis"]:
                gs["vis"] = False
                gs["win"].withdraw()
            self._agent_cursor_target = None
            if hasattr(self, "_cursor_trail"):
                self._cursor_trail.clear()
            self.cursor_visible = False
            return
        with self.queue_lock:
            q_len = len(self.task_queue)
        now = time.time()
        try:
            tgt = self._agent_cursor_target
            if tgt and now < tgt[3]:
                tx, ty, base_lbl = tgt[0], tgt[1], tgt[2]
                mode = "agent"
                col, accent = "#22D3EE", "#EDE9FE"
            else:
                tx, ty = self._get_live_mouse_pos()
                base_lbl = "TRACK"
                mode = "mouse"
                col, accent = "#38BDF8", "#E0F2FE"
            lbl = f"{base_lbl}+{q_len}Q" if q_len > 0 else base_lbl
            # Snap directly to the real mouse when first appearing (never fly in from an old task corner!)
            if not gs["vis"]:
                gs["x"], gs["y"] = float(tx), float(ty)
                self._cursor_trail = [(gs["x"], gs["y"])]
            else:
                nx, ny, _snapped = compute_tracker_step(gs["x"], gs["y"], tx, ty, mode=mode)
                moved = math.hypot(nx - gs["x"], ny - gs["y"])
                gs["x"], gs["y"] = nx, ny
                if moved >= 2.2:
                    self._cursor_trail.append((nx, ny))
                    if len(self._cursor_trail) > 7:
                        self._cursor_trail = self._cursor_trail[-7:]
                elif len(self._cursor_trail) > 1:
                    self._cursor_trail.pop(0)
            # Keep pointer tip dead-center on target even at screen edges, top bar, Close X & taskbar
            px = max(-half, min(self.sw - half, int(round(gs["x"])) - half))
            py = max(-half, min(self.sh - half, int(round(gs["y"])) - half))
            gs["win"].geometry(f"{sz}x{sz}+{px}+{py}")
            if not gs["vis"]:
                gs["vis"] = True
                gs["win"].deiconify()
                gs["win"].lift()
            self._cursor_cur_pos = [int(round(gs["x"])), int(round(gs["y"]))]
            ang = (self.anim_tick * (16 if mode == "mouse" else 24)) % 360
            pulse = abs(math.sin(self.anim_tick * (0.28 if mode == "mouse" else 0.44)))
            rip_dt = now - getattr(self, "_cursor_ripple_ts", 0.0)
            ripple_prog = (rip_dt / 0.65) if (0.0 <= rip_dt <= 0.65) else -1.0
            self._draw_ghost_cursor(
                gs["cv"], sz, col, accent, lbl, ang, pulse,
                mode=mode, trail=self._cursor_trail, cur_x=gs["x"], cur_y=gs["y"], ripple_prog=ripple_prog,
            )
            self.cursor_visible = True
        except Exception:
            pass

    def animate_loop(self):
        self.anim_tick += 1
        t = self.theme
        tk_t = self.anim_tick
        pw = self.pill_wave

        # 1) Animate minimal Gemini-Live 7-dot neural pulse capsule
        if self.pill_hovered:
            for d_id, g_id in zip(self.pill_dots, self.pill_dot_glows):
                pw.itemconfigure(d_id, state="hidden")
                pw.itemconfigure(g_id, state="hidden")
            h_txt = (self.last_status_text or "Ready")[:16]
            h_col = t["dim"] if self.status_mode == "muted" else (t["danger"] if self.status_mode == "stopped" else t["text"])
            pw.itemconfigure(self.pill_hover_txt, text=h_txt, fill=h_col, state="normal")
        else:
            pw.itemconfigure(self.pill_hover_txt, state="hidden")
            mode = self.status_mode
            if mode == "muted":
                pal = [t["dim"]] * 7
            elif mode == "stopped":
                pal = [t["danger"], t["danger"], t["accent"], t["danger"], t["accent"], t["danger"], t["danger"]]
            elif mode == "running":
                pal = [t["accent"], t["border"], t["accent"], "#60A5FA", t["border"], t["accent"], "#60A5FA"]
            elif mode == "speaking":
                pal = [t["ok"], t["border"], t["accent"], "#38BDF8", t["accent"], t["border"], t["ok"]]
            elif mode == "awake":
                pal = [t["border"], t["accent"], "#38BDF8", t["ok"], "#38BDF8", t["accent"], t["border"]]
            else:
                pal = [t["ok"], t["ok"], t["border"], t["accent"], t["border"], t["ok"], t["ok"]]
            for i, (d_id, g_id) in enumerate(zip(self.pill_dots, self.pill_dot_glows)):
                cx = 16 + i * 16
                cy = 15
                if mode == "muted":
                    dy, r, gr = 0.0, 2.1, 0.0
                elif mode == "stopped":
                    pulse = abs(math.sin(tk_t * 0.45 + i * 0.3))
                    dy, r, gr = 0.0, 2.3 + 1.2 * pulse, 4.2 + 2.0 * pulse
                elif mode == "running":
                    # Traveling comet wave across the 7 dots
                    dist = abs(((tk_t * 0.55) % 9.0) - 1.0 - i)
                    amp = max(0.0, 1.0 - dist * 0.45)
                    dy = -4.0 * amp
                    r = 2.4 + 2.2 * amp
                    gr = (4.8 + 3.0 * amp) if amp > 0.25 else 0.0
                elif mode == "speaking":
                    center_wt = 1.0 - abs(i - 3) * 0.16
                    amp = (0.35 + 0.65 * abs(math.sin(tk_t * 0.65 + i * 0.85))) * center_wt
                    dy = math.sin(tk_t * 0.8 + i * 1.1) * 4.2 * center_wt
                    r = 2.4 + 2.1 * amp
                    gr = 4.6 + 2.6 * amp
                elif mode == "awake":
                    amp = abs(math.sin(tk_t * 0.48 - i * 0.55))
                    dy = math.sin(tk_t * 0.48 - i * 0.55) * 3.0
                    r = 2.4 + 1.6 * amp
                    gr = 4.5 + 2.0 * amp
                else:
                    # Calm breathing idle pulse
                    amp = 0.5 + 0.5 * math.sin(tk_t * 0.22 - i * 0.55)
                    dy = math.sin(tk_t * 0.22 - i * 0.55) * 1.4
                    r = 2.1 + 1.0 * amp
                    gr = (4.0 + 1.2 * amp) if (i in (2, 3, 4) and amp > 0.55) else 0.0
                pw.coords(d_id, cx - r, cy + dy - r, cx + r, cy + dy + r)
                pw.itemconfigure(d_id, fill=pal[i], state="normal")
                if gr > 0.5:
                    pw.coords(g_id, cx - gr, cy + dy - gr, cx + gr, cy + dy + gr)
                    pw.itemconfigure(g_id, outline=pal[i], width=1, fill="", state="normal")
                else:
                    pw.itemconfigure(g_id, state="hidden")

        # 2) Animate Floating Live Action card only while visible
        if self.action_open:
            self._redraw_action_card()

        # 3) Animate Floating Gemini-Live Circular Orb (bottom-right, draggable side orb!)
        mode = self.status_mode
        oc = 46
        if mode == "muted":
            orb_col, orb_hi, spin = t["dim"], t["dim"], 2
        elif mode == "stopped":
            orb_col, orb_hi, spin = t["danger"], t["accent"], 9
        elif mode == "running":
            orb_col, orb_hi, spin = t["accent"], "#60A5FA", 14
        elif mode == "speaking":
            orb_col, orb_hi, spin = "#38BDF8", t["ok"], 11
        elif mode == "awake":
            orb_col, orb_hi, spin = t["border"], t["accent"], 8
        else:
            orb_col, orb_hi, spin = t["ok"], t["border"], 4
        ang = (tk_t * spin) % 360
        self.w_canvas.itemconfigure(self.orb_arc_outer, start=ang, outline=orb_col)
        self.w_canvas.itemconfigure(self.orb_arc_inner, start=(ang * -1.3) % 360, outline=orb_hi)
        self.w_canvas.itemconfigure(self.orb_bg, outline=orb_col if mode in ("running", "speaking", "awake", "stopped") else t["border_dim"])
        for oi, d_id in enumerate(self.orb_ring_dots):
            theta = (oi * (math.pi * 2 / 12.0)) + tk_t * (0.04 if mode == "listening" else (0.14 if mode == "running" else 0.08))
            if mode == "muted":
                rad, dr = 22.0, 1.8
                dcol = t["dim"]
            elif mode == "running":
                dist = ((oi - int(tk_t * 0.7)) % 12)
                amp = max(0.0, 1.0 - dist * 0.22)
                rad = 22.0 + 4.5 * amp
                dr = 1.9 + 2.2 * amp
                dcol = orb_hi if amp > 0.45 else orb_col
            elif mode == "speaking":
                amp = abs(math.sin(tk_t * 0.55 + oi * 0.9))
                rad = 19.0 + 8.5 * amp
                dr = 1.8 + 2.0 * amp
                dcol = orb_col if oi % 2 == 0 else orb_hi
            elif mode == "stopped":
                amp = abs(math.sin(tk_t * 0.4))
                rad = 21.0 + 4.0 * amp
                dr = 2.4 + 1.2 * amp
                dcol = t["danger"]
            else:
                amp = 0.5 + 0.5 * math.sin(tk_t * 0.2 + oi * 0.52)
                rad = 20.5 + 3.0 * amp
                dr = 1.8 + 1.2 * amp
                dcol = orb_col if amp > 0.5 else orb_hi
            dx = oc + math.cos(theta) * rad
            dy = oc + math.sin(theta) * rad
            self.w_canvas.coords(d_id, dx - dr, dy - dr, dx + dr, dy + dr)
            self.w_canvas.itemconfigure(d_id, fill=dcol)
        core_r = 6.0 + (2.4 * abs(math.sin(tk_t * 0.5)) if mode in ("speaking", "running", "awake") else 1.2 * abs(math.sin(tk_t * 0.2)))
        halo_r = core_r + 5.0 + (2.5 * abs(math.sin(tk_t * 0.35)) if mode != "muted" else 0.0)
        self.w_canvas.coords(self.w_dot, oc - core_r, oc - core_r, oc + core_r, oc + core_r)
        self.w_canvas.itemconfigure(self.w_dot, fill=orb_col)
        self.w_canvas.coords(self.orb_halo, oc - halo_r, oc - halo_r, oc + halo_r, oc + halo_r)
        self.w_canvas.itemconfigure(self.orb_halo, outline=orb_hi if mode != "muted" else t["dim"])

        # 4) Refresh live System Status HUD telemetry every 1.2s while open
        if getattr(self, "sys_hud_open", False) and (time.time() - getattr(self, "_sys_hud_last_refresh", 0.0) >= 1.2):
            self._sys_hud_last_refresh = time.time()
            self._sys_hud_data = get_system_telemetry()
            self._redraw_system_status_hud()
        elif getattr(self, "sys_hud_open", False):
            self._redraw_system_status_hud()

        # 5) Update Holographic Projection Beam & Live Visualization Bar while Chat HUD is projected!
        if self.hud_open:
            self._redraw_proj_beam()
            self._animate_hud_viz(mode, tk_t, orb_col, orb_hi)

        # 6) Animate single real click-through holographic cursor tracker while PC Agent is active
        self._update_cursor_ring(bool(self.running_task and self.last_mode == "PC AGENT"))

        _loop_ms = 38 if self.cursor_visible else (55 if (self.running_task or self.status_mode == "speaking" or self.hud_open or getattr(self, "sys_hud_open", False)) else 95)
        self.root.after(_loop_ms, self.animate_loop)

    def _animate_hud_viz(self, mode: str, tk_t: int, c1: str, c2: str):
        cv = getattr(self, "_hud_viz_cv", None)
        bars = getattr(self, "_hud_viz_bars", None)
        if cv is None or not bars:
            return
        for i, bid in enumerate(bars):
            x = 18 + i * 13
            if mode == "muted":
                half, col = 1.0, self.theme["dim"]
            elif mode == "speaking":
                env = 1.0 - abs(i - 13.5) / 15.0
                half = 1.5 + 6.5 * abs(math.sin(tk_t * 0.65 + i * 0.65)) * max(0.2, env)
                col = c1 if i % 2 == 0 else c2
            elif mode == "running":
                dist = abs(((tk_t * 1.1) % 32.0) - 2.0 - i)
                amp = max(0.0, 1.0 - dist * 0.25)
                half = 1.2 + 5.8 * amp
                col = c2 if amp > 0.4 else c1
            elif mode == "awake":
                half = 1.5 + 4.0 * abs(math.sin(tk_t * 0.45 - i * 0.35))
                col = c1
            else:
                half = 1.0 + 1.8 * (0.5 + 0.5 * math.sin(tk_t * 0.2 - i * 0.3))
                col = self.theme["border_dim"]
            cv.coords(bid, x, 9 - half, x, 9 + half)
            cv.itemconfigure(bid, fill=col)

    def _set_hud_hover(self, hovering: bool):
        self._hud_hovered = hovering
        if hovering:
            self._cancel_proj_autoclose()
        elif self.hud_open and not self.running_task and not self.is_speaking.is_set():
            self._schedule_proj_autoclose()

    def _on_hud_user_activity(self):
        if self.hud_open:
            self._cancel_proj_autoclose()
            if not self._hud_hovered and not self.running_task:
                self._schedule_proj_autoclose(delay_ms=11000)

    def _cancel_proj_autoclose(self):
        if getattr(self, "_proj_autoclose_after", None) is not None:
            try:
                self.root.after_cancel(self._proj_autoclose_after)
            except Exception:
                pass
            self._proj_autoclose_after = None

    def _schedule_proj_autoclose(self, delay_ms: int = None):
        self._cancel_proj_autoclose()
        if not self.hud_open or getattr(self, "_proj_closing", False):
            return
        if self._hud_hovered:
            return
        sec = int(self.settings.get("proj_autoclose_seconds", 9) or 9)
        if sec <= 0:
            return
        ms = delay_ms if delay_ms is not None else sec * 1000
        def _maybe_close():
            self._proj_autoclose_after = None
            if not self.hud_open or self._hud_hovered or self.running_task or self.is_speaking.is_set():
                return
            try:
                if self.hud.focus_get() == self.entry and self.entry.get().strip():
                    self._schedule_proj_autoclose(delay_ms=7000)
                    return
            except Exception:
                pass
            self._start_proj_close()
        self._proj_autoclose_after = self.root.after(ms, _maybe_close)

    def _position_hud_above_orb(self):
        ox = self.widget.winfo_x() + self.widget_w // 2
        oy = self.widget.winfo_y()
        target_x = ox - self.hud_w // 2
        target_y = oy - self.hud_h - 46
        if target_y < 52:
            # If orb is near the top, project cleanly BELOW the orb instead!
            target_y = self.widget.winfo_y() + self.widget_h + 44
        self.hud_x = max(8, min(self.sw - self.hud_w - 8, target_x))
        self.hud_y = max(50, min(self.sh - self.hud_h - 8, target_y))

    def _redraw_proj_beam(self):
        cv = getattr(self, "proj_beam_cv", None)
        win = getattr(self, "proj_beam_win", None)
        if cv is None or win is None or not self.hud_open:
            return
        try:
            ox = self.widget.winfo_x() + self.widget_w // 2
            oy = self.widget.winfo_y() + self.widget_h // 2
            hx1, hy1 = self.hud.winfo_x(), self.hud.winfo_y()
            hx2, hy2 = hx1 + self.hud_w, hy1 + self.hud.winfo_height()
            orb_above = oy < hy1
            anchor_y = (hy1 if not orb_above else hy2)
            bx1 = max(0, min(ox - 66, hx1 - 8))
            bx2 = min(self.sw, max(ox + 66, hx2 + 8))
            by1 = max(0, min(oy, anchor_y) - 18)
            by2 = min(self.sh, max(oy, anchor_y) + 18)
            bw, bh = max(24, bx2 - bx1), max(20, by2 - by1)
            win.geometry(f"{bw}x{bh}+{bx1}+{by1}")
            cv.configure(width=bw, height=bh)
            cv.delete("all")
            if not self._proj_active:
                self._proj_active = True
                win.deiconify()
                win.lower(self.hud)
            lox, loy = ox - bx1, oy - by1
            lhx1, lhx2 = (hx1 + 18) - bx1, (hx2 - 18) - bx1
            lcx1, lcx2 = (hx1 + 88) - bx1, (hx2 - 88) - bx1
            lay = anchor_y - by1
            is_act = self.status_mode in ("running", "speaking", "awake")
            col = "#4BD6FF" if is_act else "#2FB7E8"
            core = "#A6EEFF"
            # Layered volumetric holographic cone (outer wide mist + bright focused core!)
            cv.create_polygon(lox - 16, loy, lox + 16, loy, lhx2, lay, lhx1, lay, fill="#114C6E", stipple="gray25", outline="")
            cv.create_polygon(lox - 9, loy, lox + 9, loy, lcx2, lay, lcx1, lay, fill=col, stipple="gray50", outline="")
            # Crisp glowing boundary laser rails
            cv.create_line(lox - 14, loy, lhx1, lay, fill=col, width=2.2)
            cv.create_line(lox + 14, loy, lhx2, lay, fill=col, width=2.2)
            cv.create_line(lox - 14, loy, lhx1, lay, fill=core, width=0.9)
            cv.create_line(lox + 14, loy, lhx2, lay, fill=core, width=0.9)
            # Perspective holographic grid/fan rays converging into orb lens
            for frac in (0.18, 0.34, 0.5, 0.66, 0.82):
                tx = lhx1 + (lhx2 - lhx1) * frac
                cv.create_line(lox, loy, tx, lay, fill=core if frac == 0.5 else col, width=1.1 if frac == 0.5 else 0.7, dash=(5, 7))
            # Sweeping horizontal holographic scan-rings + rising glowing motes
            dy_total = lay - loy
            for k in range(4):
                prog = ((self.anim_tick * 0.065) + k * 0.25) % 1.0
                sy = loy + dy_total * prog
                sx1 = (lox - 14) + (lhx1 - (lox - 14)) * prog
                sx2 = (lox + 14) + (lhx2 - (lox + 14)) * prog
                cv.create_line(sx1, sy, sx2, sy, fill=core if k % 2 == 0 else col, width=1.3 if k % 2 == 0 else 0.8)
            for m in range(6):
                prog = ((self.anim_tick * 0.055) + m * 0.17) % 1.0
                sy = loy + dy_total * prog
                spread = 0.1 + ((m * 0.29 + 0.13) % 0.8)
                mx = lox + ((lhx1 + (lhx2 - lhx1) * spread) - lox) * prog
                mr = 1.6 + 1.4 * math.sin(prog * math.pi)
                cv.create_oval(mx - mr, sy - mr, mx + mr, sy + mr, fill="#E8FAFF", outline="")
            # Pulsing projector emitter halo right at the orb lens
            ep = 1.0 + 0.18 * math.sin(self.anim_tick * 0.35)
            cv.create_oval(lox - 22 * ep, loy - 8 * ep, lox + 22 * ep, loy + 8 * ep, outline=core, width=1.8)
            cv.create_oval(lox - 32 * ep, loy - 12 * ep, lox + 32 * ep, loy + 12 * ep, outline=col, width=1.0)
            # Glowing emitter bar connecting flush to the Chat HUD base edge
            cv.create_line(lhx1 + 10, lay, lhx2 - 10, lay, fill=core, width=2.4, capstyle="round")
        except Exception:
            pass

    def _hide_projection(self):
        self._cancel_proj_autoclose()
        if getattr(self, "_proj_anim_after", None) is not None:
            try:
                self.root.after_cancel(self._proj_anim_after)
            except Exception:
                pass
            self._proj_anim_after = None
        self._proj_active = False
        self._proj_closing = False
        try:
            self.proj_beam_win.withdraw()
        except Exception:
            pass

    def _start_proj_open(self, focus_entry: bool = False, auto_close: bool = True):
        """Animate the Holographic Chat unfolding upward from the floating orb with a volumetric scan beam!"""
        self._cancel_proj_autoclose()
        self._proj_closing = False
        self._position_hud_above_orb()
        if getattr(self, "_proj_anim_after", None) is not None:
            try:
                self.root.after_cancel(self._proj_anim_after)
            except Exception:
                pass
        self._proj_step = 0
        self.hud_open = True
        self.hud.geometry(f"{self.hud_w}x86+{self.hud_x}+{self.hud_y + self.hud_h - 86}")
        self.hud.deiconify()
        self.hud.lift()
        self.render_chat()
        self._redraw_proj_beam()
        self._step_proj_open(focus_entry, auto_close)

    def _step_proj_open(self, focus_entry: bool = False, auto_close: bool = True):
        if not self.hud_open or self._proj_closing:
            return
        self._proj_step += 1
        steps = 8
        frac = min(1.0, self._proj_step / float(steps))
        eased = 1.0 - (1.0 - frac) ** 3
        cur_h = max(86, int(86 + (self.hud_h - 86) * eased))
        cur_y = self.hud_y + (self.hud_h - cur_h)
        self.hud.geometry(f"{self.hud_w}x{cur_h}+{self.hud_x}+{cur_y}")
        self._redraw_proj_beam()
        if self._proj_step < steps:
            self._proj_anim_after = self.root.after(22, lambda: self._step_proj_open(focus_entry, auto_close))
        else:
            self._proj_anim_after = None
            self.hud.geometry(f"{self.hud_w}x{self.hud_h}+{self.hud_x}+{self.hud_y}")
            if focus_entry:
                self.entry.focus_set()
            if auto_close:
                self._schedule_proj_autoclose()

    def _start_proj_close(self):
        """Smooth reverse holographic retract back into the floating circular orb!"""
        self._cancel_proj_autoclose()
        if not self.hud_open or self._proj_closing:
            return
        if getattr(self, "_proj_anim_after", None) is not None:
            try:
                self.root.after_cancel(self._proj_anim_after)
            except Exception:
                pass
        self._proj_closing = True
        self._proj_step = 0
        self._step_proj_close()

    def _step_proj_close(self):
        if not self._proj_closing:
            return
        self._proj_step += 1
        steps = 6
        frac = min(1.0, self._proj_step / float(steps))
        eased = frac ** 2
        cur_h = max(64, int(self.hud_h - (self.hud_h - 64) * eased))
        cur_y = self.hud_y + (self.hud_h - cur_h)
        self.hud.geometry(f"{self.hud_w}x{cur_h}+{self.hud_x}+{cur_y}")
        self._redraw_proj_beam()
        if self._proj_step < steps:
            self._proj_anim_after = self.root.after(20, self._step_proj_close)
        else:
            self._proj_anim_after = None
            self._proj_closing = False
            self.hud_open = False
            self.close_subpanel()
            self._hide_projection()
            self.hud.withdraw()
            self.draw_dots_icon()

    # ---------- Compact Floating Glass Menu (directly below Dynamic Island — zero clipping!) ----------
    def open_task_observer(self) -> str:
        url = self.observer_url
        if not url:
            try:
                _obs_port = int(self.settings.get("observer_port", 8788) or 8788)
                self.observer_server = TaskObserverServer(
                    port=_obs_port,
                    on_cancel=lambda: self.root.after(0, lambda: self.trigger_interrupt(clear_queue=False)),
                )
                url = self.observer_server.start()
                self.observer_url = url
            except Exception:
                url = ""
        hr = HEADROOM_ENGINE.stats()
        sn = TASK_OBSERVER.snapshot()
        if url:
            try:
                webbrowser.open(url)
            except Exception:
                pass
            return (
                f"Sir, Task Observer & Headroom dashboard khol diya ({url}). "
                f"Headroom ne {hr['saved_tokens']} tokens ({hr['saved_pct']}%) save kiye hain, "
                f"aur {sn['counts']['done']} tasks complete hue hain."
            )
        return "Sir, Task Observer local server start nahi ho paya — port 8788-8797 busy hai."

    def build_floating_menu(self):
        for w in self.menu_win.winfo_children():
            w.destroy()
        t = self.theme
        mon_on = bool(self.settings.get("screen_monitor_enabled", False))
        items = [
            ("＋  New Chat", self.action_new_chat),
            ("↺  Chat History", lambda: self.open_subpanel("history")),
            ("◎  Headroom & Observer", self.open_task_observer),
            (f"◉  Screen Monitor ({'ON' if mon_on else 'OFF'})", self.toggle_screen_monitor),
            ("⚷  API Keys", lambda: self.open_subpanel("keys")),
            ("⚙  Model Selector", lambda: self.open_subpanel("models")),
            ("◎  Voice & STT Engine", lambda: self.open_subpanel("voice")),
            ("✋  Hand Gestures", lambda: self.open_subpanel("hands")),
            ("◈  Prompt & Memory", lambda: self.open_subpanel("memory")),
            ("✧  Glass Theme", lambda: self.open_subpanel("theme")),
            ("✕  Quit Jarvis", self.quit_app),
        ]
        est_h = len(items) * 40 + 24
        cv = tk.Canvas(self.menu_win, width=self.menu_w, height=est_h, bg=TRANSPARENT_KEY, highlightthickness=0)
        cv.pack(fill="both", expand=True)
        inner = tk.Frame(cv, bg=t["bg"])

        for label, cb in items:
            fg_col = t["danger"] if "Quit" in label else (t["ok"] if "Monitor (ON)" in label else t["text"])
            btn = tk.Button(
                inner,
                text=label,
                command=lambda fn=cb: (self.hide_floating_menu(), fn()),
                bg=t["bg"],
                fg=fg_col,
                activebackground=t["panel_alt"],
                activeforeground=t["border"],
                relief="flat",
                anchor="w",
                font=("Segoe UI", 9),
                padx=12,
                pady=6,
                cursor="hand2",
            )
            btn.pack(fill="x", pady=1)

        # Auto-fit height so bottom row never clips at 125%–175% Windows DPI scaling
        inner.update_idletasks()
        self.menu_h = max(est_h, inner.winfo_reqheight() + 26)
        cv.configure(height=self.menu_h)
        draw_rounded_rect(cv, 2, 2, self.menu_w - 2, self.menu_h - 2, 18, fill=t["bg"], outline=t["border_dim"], width=1.4)
        cv.create_window(self.menu_w // 2, self.menu_h // 2, window=inner, width=self.menu_w - 16, height=self.menu_h - 18)

    def toggle_floating_menu(self):
        if self.menu_open:
            self.hide_floating_menu()
            return
        self.build_floating_menu()
        self.menu_open = True
        ix = self.root.winfo_x()
        iy = self.root.winfo_y()
        mx = max(8, min(self.sw - self.menu_w - 8, ix + self.island_w - self.menu_w))
        my = iy + self.island_h + 6
        if my + self.menu_h > self.sh - 12:
            my = max(8, iy - self.menu_h - 6)
        self.menu_win.geometry(f"{self.menu_w}x{self.menu_h}+{mx}+{my}")
        self.menu_win.deiconify()
        self.menu_win.lift()

    def hide_floating_menu(self):
        self.menu_open = False
        self.menu_win.withdraw()

    def toggle_screen_monitor(self):
        cur = bool(self.settings.get("screen_monitor_enabled", False))
        self.settings["screen_monitor_enabled"] = not cur
        self.settings["use_vision"] = not cur
        self.save_settings()
        self.draw_hud_chrome()
        if not cur:
            self.show_live_action("Screen Monitor ON", "Watching screen fast (compressed JPEG)…", auto_hide_ms=3200)
            threading.Thread(target=self._quick_screen_check, args=("Describe briefly what is currently on my screen.",), daemon=True).start()
        else:
            self.show_live_action("Screen Monitor OFF", "Switched back to fast UI-tree mode.", auto_hide_ms=2600)

    def _quick_screen_check(self, question: str):
        self.show_live_action("Checking Screen…", "Capturing compressed JPEG…")
        reply, _model = analyze_screen_fast(
            question,
            self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
            self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
            self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
        )
        self.add_message("assistant", reply, "chat")
        self.show_live_action("Screen Ready", reply[:54], auto_hide_ms=3800)
        self.speak_text(reply)

    def redraw_sub_chrome(self):
        t = self.theme
        self.sub_cv.delete("bg")
        draw_rounded_rect(self.sub_cv, 2, 2, self.sub_w - 2, self.sub_h - 2, 18, fill=t["bg"], outline=t["border"], width=1.6, tags="bg")
        self.sub_cv.create_arc(2, 2, 52, 52, start=90, extent=90, style="arc", outline=t["accent"], width=2.2, tags="bg")
        self.sub_cv.tag_lower("bg")
        self.sub_inner.configure(bg=t["bg"])

    def close_subpanel(self):
        self.subpanel_open = False
        self.sub_win.withdraw()

    def open_subpanel(self, kind: str):
        t = self.theme
        for child in self.sub_inner.winfo_children():
            child.destroy()
        self.redraw_sub_chrome()

        header = tk.Frame(self.sub_inner, bg=t["bg"], cursor="fleur")
        header.pack(fill="x", pady=(2, 8))
        titles = {
            "history": "Chat History",
            "keys": "API Keys & Live Health",
            "models": "Model Selector & Routing",
            "voice": "Voice & Mic Settings",
            "hands": "Hand Gestures (Pinch Click & Zoom)",
            "memory": "Self-Learning Memory & Prompt",
            "export": "Export / Clear Chat",
            "theme": "Preferences & Theme",
        }
        title_lbl = tk.Label(header, text=f"⋮⋮  {titles.get(kind, 'Settings')}", fg=t["border"], bg=t["bg"], font=("Segoe UI", 11, "bold"), cursor="fleur")
        title_lbl.pack(side="left")
        self._make_draggable(header, self.sub_win, "sub")
        self._make_draggable(title_lbl, self.sub_win, "sub")
        tk.Button(header, text="✕", command=self.close_subpanel, bg=t["panel"], fg=t["muted"], relief="flat", padx=8, pady=2, cursor="hand2").pack(side="right")

        body = tk.Frame(self.sub_inner, bg=t["bg"])
        body.pack(fill="both", expand=True)

        if kind == "history":
            for sess in list(reversed(self.sessions[-15:])):
                is_cur = sess["id"] == self.active_session_id
                cnt = len(sess.get("messages", []))
                txt = f"{'● ' if is_cur else ''}{sess.get('title', 'Chat')[:34]}  ({cnt})"
                tk.Button(
                    body,
                    text=txt,
                    command=lambda sid=sess["id"]: (self.switch_session(sid), self.close_subpanel()),
                    bg=t["panel_alt"] if is_cur else t["panel"],
                    fg=t["border"] if is_cur else t["text"],
                    relief="flat",
                    anchor="w",
                    font=("Segoe UI", 9),
                    padx=10,
                    pady=6,
                    cursor="hand2",
                ).pack(fill="x", pady=2)

        elif kind == "keys":
            tk.Label(body, text="Saved locally in pc_agent/.env · ElevenLabs auto-rotates 1→2→3→4→5→1", fg=t["muted"], bg=t["bg"], font=("Segoe UI", 8), anchor="w").pack(side="top", fill="x", pady=(0, 4))
            current = read_env_map()
            self.env_vars_ui = {}
            secret_entries = []

            # Pin footer FIRST with side="bottom" so Save & Reload is ALWAYS visible!
            footer = tk.Frame(body, bg=t["bg"])
            footer.pack(side="bottom", fill="x", pady=(8, 0))
            status_lbl = tk.Label(footer, text="", fg=t["ok"], bg=t["bg"], font=("Segoe UI", 8), anchor="w")
            status_lbl.pack(side="bottom", fill="x", pady=(4, 0))
            row = tk.Frame(footer, bg=t["bg"])
            row.pack(side="top", fill="x")

            wrap = tk.Frame(body, bg=t["bg"])
            wrap.pack(side="top", fill="both", expand=True)
            kcv = tk.Canvas(wrap, bg=t["bg"], highlightthickness=0)
            ksb = tk.Scrollbar(wrap, orient="vertical", command=kcv.yview)
            inner = tk.Frame(kcv, bg=t["bg"])
            inner_win_id = kcv.create_window((0, 0), window=inner, anchor="nw", width=440)
            inner.bind("<Configure>", lambda _e: kcv.configure(scrollregion=kcv.bbox("all")))
            kcv.bind("<Configure>", lambda e: kcv.itemconfigure(inner_win_id, width=max(320, e.width - 4)))
            kcv.configure(yscrollcommand=ksb.set)
            kcv.pack(side="left", fill="both", expand=True)
            ksb.pack(side="right", fill="y")

            def _on_wheel(event):
                try:
                    delta = -1 if event.delta > 0 else 1
                    kcv.yview_scroll(delta * 2, "units")
                except Exception:
                    pass

            kcv.bind("<MouseWheel>", _on_wheel)
            inner.bind("<MouseWheel>", _on_wheel)

            def _paste_into(var_obj, entry_w):
                try:
                    clip = self.root.clipboard_get().strip().splitlines()[0].strip()
                    if clip:
                        var_obj.set(clip)
                        entry_w.focus_force()
                        entry_w.icursor("end")
                except Exception:
                    pass

            for env_key, label, is_secret in ENV_FIELDS:
                lbl_w = tk.Label(inner, text=label, fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w")
                lbl_w.pack(fill="x", pady=(5, 1))
                lbl_w.bind("<MouseWheel>", _on_wheel)
                frow = tk.Frame(inner, bg=t["bg"])
                frow.pack(fill="x", padx=(0, 6))
                frow.bind("<MouseWheel>", _on_wheel)
                var = tk.StringVar(master=self.root, value=current.get(env_key, ""))
                self.env_vars_ui[env_key] = var
                ent = tk.Entry(frow, textvariable=var, show="•" if is_secret else "", bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], relief="flat", font=("Consolas", 9))
                ent.pack(side="left", fill="x", expand=True, ipady=5)
                ent.bind("<Button-1>", lambda _e, w=ent: w.focus_force())
                ent.bind("<MouseWheel>", _on_wheel)
                pbtn = tk.Button(frow, text="Paste", command=lambda v=var, w=ent: _paste_into(v, w), bg=t["panel"], fg=t["border"], relief="flat", font=("Segoe UI", 8), padx=8, pady=3, cursor="hand2")
                pbtn.pack(side="right", padx=(6, 0))
                pbtn.bind("<MouseWheel>", _on_wheel)
                if is_secret:
                    secret_entries.append(ent)

            def _toggle():
                ch = "" if self.show_secrets.get() else "•"
                for e in secret_entries:
                    e.configure(show=ch)

            tk.Checkbutton(row, text="Show keys", variable=self.show_secrets, command=_toggle, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left")

            def _save():
                try:
                    update_env_file({k: v.get().strip() for k, v in self.env_vars_ui.items()})
                    self.settings["eleven_key_idx"] = 0
                    self.save_settings()
                    reload_agents(
                        self.settings["use_vision"],
                        self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                        self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                        self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
                    )
                    g_ok = "Ready" if os.getenv("GEMINI_API_KEY", "").strip() else "Off"
                    n_ok = "Ready" if os.getenv("NVIDIA_API_KEY", "").strip() else "Off"
                    or_ok = "Ready" if os.getenv("OPENROUTER_API_KEY", "").strip() else "Off"
                    el_cnt = len(get_elevenlabs_keys(read_env_map()))
                    status_lbl.configure(text=f"Saved! Gemini:{g_ok} · NVIDIA:{n_ok} · OR:{or_ok} · 11L:{el_cnt}/5", fg=t["ok"])
                except Exception as exc:
                    status_lbl.configure(text=f"Error: {exc}", fg=t["danger"])

            def _test_apis():
                status_lbl.configure(text="Testing Gemini, NVIDIA & OpenRouter live…", fg=t["accent"])
                def _run_probe():
                    _clear_all_cooldowns()
                    res = probe_api_health(
                        self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
                        self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                        self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                    )
                    summary = "  ·  ".join(f"{n}: {st}" for n, st, _ok in res)
                    all_bad = not any(ok for _n, _st, ok in res)
                    self.root.after(0, lambda s=summary, bad=all_bad: status_lbl.configure(text=s, fg=t["danger"] if bad else t["ok"]))
                threading.Thread(target=_run_probe, daemon=True).start()

            tk.Button(row, text="Save & Reload", command=_save, bg=t["border"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=6, cursor="hand2").pack(side="right")
            tk.Button(row, text="Test APIs", command=_test_apis, bg=t["panel_alt"], fg=t["accent"], relief="flat", font=("Segoe UI", 8, "bold"), padx=10, pady=6, cursor="hand2").pack(side="right", padx=(0, 6))

        elif kind == "models":
            gm_var = tk.StringVar(master=self.root, value=self.settings.get("gemini_model", "gemini-3.5-flash-lite"))
            gf_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("gemini_first", True)))
            nm_var = tk.StringVar(master=self.root, value=self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"))
            orm_var = tk.StringVar(master=self.root, value=self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"))
            rt_var = tk.StringVar(master=self.root, value=self.settings.get("routing_mode", "auto"))
            vs_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("use_vision", False)))

            # Pin Apply button at the bottom FIRST so it is never pushed off-screen
            m_footer = tk.Frame(body, bg=t["bg"])
            m_footer.pack(side="bottom", fill="x", pady=(8, 0))

            m_wrap = tk.Frame(body, bg=t["bg"])
            m_wrap.pack(side="top", fill="both", expand=True)
            mcv = tk.Canvas(m_wrap, bg=t["bg"], highlightthickness=0)
            msb = tk.Scrollbar(m_wrap, orient="vertical", command=mcv.yview)
            minner = tk.Frame(mcv, bg=t["bg"])
            m_win_id = mcv.create_window((0, 0), window=minner, anchor="nw", width=440)
            minner.bind("<Configure>", lambda _e: mcv.configure(scrollregion=mcv.bbox("all")))
            mcv.bind("<Configure>", lambda e: mcv.itemconfigure(m_win_id, width=max(320, e.width - 4)))
            mcv.configure(yscrollcommand=msb.set)
            mcv.pack(side="left", fill="both", expand=True)
            msb.pack(side="right", fill="y")

            def _on_mwheel(event):
                try:
                    delta = -1 if event.delta > 0 else 1
                    mcv.yview_scroll(delta * 2, "units")
                except Exception:
                    pass

            mcv.bind("<MouseWheel>", _on_mwheel)
            minner.bind("<MouseWheel>", _on_mwheel)

            def _m_lbl(text, padt=6):
                w = tk.Label(minner, text=text, fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w")
                w.pack(fill="x", pady=(padt, 2))
                w.bind("<MouseWheel>", _on_mwheel)

            def _m_radio(text, var, val, mono=True):
                w = tk.Radiobutton(minner, text=text, variable=var, value=val, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Consolas", 8) if mono else ("Segoe UI", 8), anchor="w")
                w.pack(fill="x")
                w.bind("<MouseWheel>", _on_mwheel)

            _m_lbl("FASTEST PRIMARY — Google AI Studio Gemini (aistudio.google.com)", 2)
            for m in GEMINI_MODELS:
                _m_radio(m, gm_var, m)
            gm_ent = tk.Entry(minner, textvariable=gm_var, bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], relief="flat", font=("Consolas", 8))
            gm_ent.pack(fill="x", ipady=4, pady=(2, 2), padx=(0, 6))
            gm_ent.bind("<MouseWheel>", _on_mwheel)
            gf_cb = tk.Checkbutton(minner, text="Use Gemini AI Studio FIRST (3.5/3.6/3.8 ready; custom ID allowed)", variable=gf_var, bg=t["bg"], fg=t["ok"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w")
            gf_cb.pack(fill="x", pady=(1, 4))
            gf_cb.bind("<MouseWheel>", _on_mwheel)

            _m_lbl("SECONDARY — Direct NVIDIA NIM Vision (build.nvidia.com)", 6)
            for m in NVIDIA_MODELS:
                _m_radio(m, nm_var, m)
            nv_ent = tk.Entry(minner, textvariable=nm_var, bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], relief="flat", font=("Consolas", 8))
            nv_ent.pack(fill="x", ipady=4, pady=(2, 2), padx=(0, 6))
            nv_ent.bind("<MouseWheel>", _on_mwheel)

            _m_lbl("FALLBACK — OpenRouter Model (openrouter.ai)", 8)
            for m in OPENROUTER_MODELS:
                _m_radio(m, orm_var, m)
            or_ent = tk.Entry(minner, textvariable=orm_var, bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], relief="flat", font=("Consolas", 8))
            or_ent.pack(fill="x", ipady=4, pady=(2, 2), padx=(0, 6))
            or_ent.bind("<MouseWheel>", _on_mwheel)

            _m_lbl("Routing Mode", 8)
            for val, lbl in [("auto", "Smart Auto (Fast Chat + PC Agent)"), ("always_agent", "Always PC Agent"), ("chat_only", "Chat Only (No PC Actions)")]:
                _m_radio(lbl, rt_var, val, mono=False)

            vs_cb = tk.Checkbutton(minner, text="Attach Screenshot (Vision) — works best with Gemini AI Studio", variable=vs_var, bg=t["bg"], fg=t["accent"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w")
            vs_cb.pack(fill="x", pady=(8, 4))
            vs_cb.bind("<MouseWheel>", _on_mwheel)

            def _apply():
                self.settings["gemini_model"] = gm_var.get().strip() or "gemini-3.5-flash-lite"
                self.settings["gemini_first"] = bool(gf_var.get())
                self.settings["nvidia_model"] = nm_var.get().strip() or "nvidia/nemotron-3.5-super-vl-120b-a12b"
                self.settings["openrouter_model"] = orm_var.get().strip() or "google/gemma-4-31b-it:free"
                self.settings["routing_mode"] = rt_var.get()
                self.settings["use_vision"] = bool(vs_var.get())
                self.save_settings()
                reload_agents(
                    self.settings["use_vision"],
                    self.settings["openrouter_model"],
                    self.settings["nvidia_model"],
                    self.settings["gemini_model"],
                )
                self.close_subpanel()

            tk.Button(m_footer, text="Apply Models", command=_apply, bg=t["border"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=14, pady=5, cursor="hand2").pack(side="right")

        elif kind == "voice":
            spk_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("speak_replies", True)))
            nar_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("live_voice_narration", True)))
            pop_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("show_live_popup", False)))
            adv_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("advisor_enabled", True)))
            asp_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("advisor_speak", True)))
            strict_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("strict_wake_word", True)))
            wake_var = tk.IntVar(master=self.root, value=int(self.settings.get("wake_session_seconds", 0)))
            pause_var = tk.DoubleVar(master=self.root, value=float(self.settings.get("mic_pause_seconds", 1.8)))
            maxp_var = tk.IntVar(master=self.root, value=int(self.settings.get("mic_max_seconds", 35)))
            stt_var = tk.StringVar(master=self.root, value=self.settings.get("stt_mode", "google_en_in"))

            tk.Checkbutton(body, text="Speak Jarvis replies aloud (ElevenLabs 5-key → Deep MS Voice)", variable=spk_var, bg=t["bg"], fg=t["text"], selectcolor=t["panel_alt"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text="Live Voice Step Narration (tells you each step while working!)", variable=nar_var, bg=t["bg"], fg=t["accent"], selectcolor=t["panel_alt"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text="Auto-show Live Action popup while working (OFF = ask 'kya kar rahe ho')", variable=pop_var, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text='Strict Wake Word: Always say "Jarvis" before EVERY command', variable=strict_var, bg=t["bg"], fg=t["ok"], selectcolor=t["panel_alt"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text="Enable Boss Mode check-ins ('Sir, boss kya kar rahe ho?')", variable=adv_var, bg=t["bg"], fg=t["text"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text="Speak Boss Mode check-in aloud", variable=asp_var, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w").pack(fill="x", pady=(0, 6))

            tk.Label(body, text="Speech-to-Text Engine (Mic listening):", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x")
            rstt = tk.Frame(body, bg=t["bg"])
            rstt.pack(fill="x", pady=2)
            for s_val, s_lbl in [("google_en_in", "Google (en-IN)"), ("google_hi_in", "Google (hi-IN)"), ("faster_whisper", "Whisper Local (Free)")]:
                tk.Radiobutton(rstt, text=s_lbl, variable=stt_var, value=s_val, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left", padx=4)

            tk.Label(body, text="Follow-up window (only used if Strict Wake Word is OFF):", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=(4, 0))
            r1 = tk.Frame(body, bg=t["bg"])
            r1.pack(fill="x", pady=2)
            for s in (0, 20, 45, 60):
                tk.Radiobutton(r1, text=f"{s}s", variable=wake_var, value=s, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left", padx=6)

            tk.Label(body, text="Mic pause wait before sending (higher = waits while you think):", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=(6, 0))
            r2 = tk.Frame(body, bg=t["bg"])
            r2.pack(fill="x", pady=2)
            for p in (1.5, 1.8, 2.2, 3.0):
                tk.Radiobutton(r2, text=f"{p}s", variable=pause_var, value=p, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left", padx=6)

            tk.Label(body, text="Max phrase listening length:", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=(6, 0))
            r3 = tk.Frame(body, bg=t["bg"])
            r3.pack(fill="x", pady=2)
            for mx in (20, 35, 60):
                tk.Radiobutton(r3, text=f"{mx}s", variable=maxp_var, value=mx, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left", padx=6)

            def _save_voice():
                self.settings["speak_replies"] = bool(spk_var.get())
                self.settings["live_voice_narration"] = bool(nar_var.get())
                self.settings["show_live_popup"] = bool(pop_var.get())
                self.settings["strict_wake_word"] = bool(strict_var.get())
                self.settings["advisor_enabled"] = bool(adv_var.get())
                self.settings["advisor_speak"] = bool(asp_var.get())
                self.settings["stt_mode"] = stt_var.get()
                self.settings["wake_session_seconds"] = 0 if strict_var.get() else int(wake_var.get())
                self.settings["mic_pause_seconds"] = float(pause_var.get())
                self.settings["mic_max_seconds"] = int(maxp_var.get())
                self.save_settings()
                self.close_subpanel()

            def _test_voice():
                threading.Thread(target=lambda: self.speak_text("All systems online, Sir. J.A.R.V.I.S. deep voice fallback ready."), daemon=True).start()

            rowb = tk.Frame(body, bg=t["bg"])
            rowb.pack(fill="x", pady=(12, 0))
            tk.Button(rowb, text="Test Voice", command=_test_voice, bg=t["panel_alt"], fg=t["border"], relief="flat", font=("Segoe UI", 8, "bold"), padx=10, pady=5, cursor="hand2").pack(side="left")
            tk.Button(rowb, text="Test Boss", command=self.trigger_advisor_checkin, bg=t["panel_alt"], fg=t["text"], relief="flat", font=("Segoe UI", 8), padx=8, pady=5, cursor="hand2").pack(side="left", padx=6)
            tk.Button(rowb, text="Save", command=_save_voice, bg=t["border"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=14, pady=5, cursor="hand2").pack(side="right")

        elif kind == "memory":
            learned = load_learned_memory()
            contacts = learned.get("contacts") or {}
            skills = learned.get("skills") or []
            notes = learned.get("notes") or []

            tk.Label(body, text=f"Learned Skills ({len(skills)}) · Contact Aliases ({len(contacts)}) · Notes ({len(notes)})", fg=t["ok"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x")
            summary_lines = []
            if contacts:
                summary_lines.append("Contacts: " + ", ".join(f"{k}→{v}" for k, v in list(contacts.items())[:8]))
            for sk in skills[:5]:
                summary_lines.append(f"• {sk.get('title','Skill')} ({sk.get('uses',1)}x): {str(sk.get('recipe',''))[:68]}")
            for nt in notes[-3:]:
                summary_lines.append(f"★ {nt[:72]}")
            tk.Label(body, text="\\n".join(summary_lines) or "Abhi koi learned alias nahi — tasks chalane se Jarvis khud seekhega!", fg=t["muted"], bg=t["panel_alt"], justify="left", anchor="w", font=("Consolas", 7), padx=8, pady=5, wraplength=435).pack(fill="x", pady=(3, 6))

            nrow = tk.Frame(body, bg=t["bg"])
            nrow.pack(fill="x", pady=(0, 6))
            note_var = tk.StringVar(master=self.root, value="")
            tk.Entry(nrow, textvariable=note_var, bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], relief="flat", font=("Segoe UI", 8)).pack(side="left", fill="x", expand=True, ipady=3)
            def _add_note():
                nv = note_var.get().strip()
                if nv:
                    add_user_learned_note(nv)
                    self.open_subpanel("memory")
            tk.Button(nrow, text="+ Teach", command=_add_note, bg=t["ok"], fg="#040A12", relief="flat", font=("Segoe UI", 8, "bold"), padx=8, pady=3, cursor="hand2").pack(side="right", padx=(6, 0))

            tk.Label(body, text="Rolling context window (messages remembered per chat):", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x")
            mem_var = tk.IntVar(master=self.root, value=int(self.settings.get("memory_turns", 10)))
            rm = tk.Frame(body, bg=t["bg"])
            rm.pack(fill="x", pady=3)
            for cnt in (10, 20, 32):
                tk.Radiobutton(rm, text=str(cnt), variable=mem_var, value=cnt, bg=t["bg"], fg=t["muted"], selectcolor=t["panel_alt"], font=("Segoe UI", 8)).pack(side="left", padx=8)

            tk.Label(body, text="System Prompt / Persona:", fg=t["text"], bg=t["bg"], font=("Segoe UI", 8, "bold"), anchor="w").pack(fill="x", pady=(4, 2))
            ptxt = scrolledtext.ScrolledText(body, bg=t["panel_alt"], fg=t["text"], insertbackground=t["border"], font=("Segoe UI", 8), wrap="word", relief="flat", height=5)
            ptxt.pack(fill="both", expand=True)
            ptxt.insert("1.0", self.settings.get("system_prompt", DEFAULT_SYSTEM_PROMPT))

            mrow = tk.Frame(body, bg=t["bg"])
            mrow.pack(fill="x", pady=(6, 0))
            def _reset_learned():
                save_learned_memory({"skills": [dict(s) for s in DEFAULT_LEARNED_DATA["skills"]], "contacts": {}, "notes": []})
                self.open_subpanel("memory")
            def _save_mem():
                self.settings["memory_turns"] = int(mem_var.get())
                self.settings["system_prompt"] = ptxt.get("1.0", "end").strip() or DEFAULT_SYSTEM_PROMPT
                self.save_settings()
                self.close_subpanel()
            tk.Button(mrow, text="Reset Learned", command=_reset_learned, bg="#2A1215", fg=t["danger"], relief="flat", font=("Segoe UI", 8), padx=10, pady=5, cursor="hand2").pack(side="left")
            tk.Button(mrow, text="Save Memory", command=_save_mem, bg=t["border"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=5, cursor="hand2").pack(side="right")

        elif kind == "export":
            info_lbl = tk.Label(body, text=f"Current session has {len(self.current_messages())} messages.", fg=t["muted"], bg=t["bg"], font=("Segoe UI", 9), anchor="w")
            info_lbl.pack(fill="x", pady=(8, 12))

            def _export():
                lines = [f"[{m.get('time','--:--')}] {m['role'].upper()}: {m['content']}" for m in self.current_messages()]
                EXPORT_FILE.write_text("\\n".join(lines), encoding="utf-8")
                info_lbl.configure(text=f"Exported to {EXPORT_FILE.name}", fg=t["ok"])

            def _clear_cur():
                sess = self.get_active_session()
                sess["messages"] = []
                sess["title"] = "New Chat"
                self.save_sessions()
                self.render_chat()
                info_lbl.configure(text="Current chat cleared.", fg=t["accent"])

            def _clear_all():
                self.sessions = [{"id": uuid.uuid4().hex[:8], "title": "New Chat", "updated": datetime.now().strftime("%Y-%m-%d %H:%M"), "messages": []}]
                self.active_session_id = self.sessions[0]["id"]
                self.save_sessions()
                self.render_chat()
                info_lbl.configure(text="All saved chats cleared.", fg=t["danger"])

            tk.Button(body, text="Export Current Chat (.txt)", command=_export, bg=t["panel_alt"], fg=t["border"], relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=8, cursor="hand2").pack(fill="x", pady=4)
            tk.Button(body, text="Clear Current Chat", command=_clear_cur, bg=t["panel_alt"], fg=t["accent"], relief="flat", font=("Segoe UI", 9), padx=12, pady=8, cursor="hand2").pack(fill="x", pady=4)
            tk.Button(body, text="Delete All Chat History", command=_clear_all, bg="#2A1215", fg=t["danger"], relief="flat", font=("Segoe UI", 9), padx=12, pady=8, cursor="hand2").pack(fill="x", pady=4)

        elif kind == "hands":
            move_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("hand_move_cursor", True)))
            prev_var = tk.BooleanVar(master=self.root, value=bool(self.settings.get("hand_show_preview", True)))
            st_lbl = tk.Label(body, text=f"Status: {self.hand_ctrl.status_msg}", fg=t["ok"] if self.hand_ctrl.running else t["accent"], bg=t["bg"], font=("Segoe UI", 9, "bold"), anchor="w")
            st_lbl.pack(fill="x", pady=(2, 6))

            info = (
                "• Index/First finger (move) → Cursor follows smoothly\\n"
                "• Thumb + Index pinch → Left Click (debounced)\\n"
                "• Thumb + Ring pinch → Zoom IN (Ctrl + Scroll Up)\\n"
                "• Thumb + Pinky pinch → Zoom OUT (Ctrl + Scroll Down)\\n"
                "• Two hands pinch apart/together → Zoom IN / OUT\\n"
                "Voice: say 'Jarvis hand gesture on' or 'hand gesture off'"
            )
            tk.Label(body, text=info, fg=t["text"], bg=t["panel_alt"], justify="left", anchor="w", font=("Segoe UI", 8), padx=10, pady=8).pack(fill="x", pady=(0, 8))
            tk.Checkbutton(body, text="Move mouse cursor with Index finger", variable=move_var, bg=t["bg"], fg=t["text"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w").pack(fill="x", pady=2)
            tk.Checkbutton(body, text="Show live webcam preview window (press Q to stop)", variable=prev_var, bg=t["bg"], fg=t["text"], selectcolor=t["panel_alt"], font=("Segoe UI", 8), anchor="w").pack(fill="x", pady=2)

            msg_lbl = tk.Label(body, text=self.hand_ctrl.last_error or "", fg=t["muted"], bg=t["bg"], font=("Consolas", 7), wraplength=420, justify="left", anchor="w")
            msg_lbl.pack(fill="x", pady=(6, 6))

            def _start_hands():
                self.settings["hand_move_cursor"] = bool(move_var.get())
                self.settings["hand_show_preview"] = bool(prev_var.get())
                self.settings["hand_gestures_enabled"] = True
                self.save_settings()
                ok, res_msg = self.hand_ctrl.start(move_cursor=move_var.get(), show_preview=prev_var.get())
                st_lbl.configure(text=f"Status: {self.hand_ctrl.status_msg}", fg=t["ok"] if ok else t["danger"])
                msg_lbl.configure(text=res_msg, fg=t["ok"] if ok else t["accent"])

            def _stop_hands():
                self.settings["hand_gestures_enabled"] = False
                self.save_settings()
                self.hand_ctrl.stop()
                st_lbl.configure(text="Status: Stopped", fg=t["muted"])
                msg_lbl.configure(text="Hand gestures turned off.", fg=t["muted"])

            hrow = tk.Frame(body, bg=t["bg"])
            hrow.pack(fill="x", pady=(8, 0))
            tk.Button(hrow, text="Start Hand Control", command=_start_hands, bg=t["border"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=6, cursor="hand2").pack(side="left")
            tk.Button(hrow, text="Stop", command=_stop_hands, bg=t["panel_alt"], fg=t["danger"], relief="flat", font=("Segoe UI", 9, "bold"), padx=12, pady=6, cursor="hand2").pack(side="left", padx=8)

        elif kind == "theme":
            tk.Label(body, text="Choose HUD Visual Theme", fg=t["text"], bg=t["bg"], font=("Segoe UI", 9, "bold"), anchor="w").pack(fill="x", pady=(6, 8))
            for tid, meta in THEMES.items():
                is_active = self.settings.get("theme", "holo_cyan") == tid
                tk.Button(
                    body,
                    text=f"{'● ' if is_active else '   '}{meta['name']}",
                    command=lambda _t=tid: (self.apply_theme(_t), self.open_subpanel("theme")),
                    bg=t["panel_alt"] if is_active else t["panel"],
                    fg=meta["border"],
                    relief="flat",
                    anchor="w",
                    font=("Segoe UI", 9, "bold"),
                    padx=12,
                    pady=9,
                    cursor="hand2",
                ).pack(fill="x", pady=4)

        self.subpanel_open = True
        sx = max(8, (self.sw - self.sub_w) // 2)
        sy = max(24, min(self.hud_y + 24, self.sh - self.sub_h - 32))
        self.sub_win.geometry(f"{self.sub_w}x{self.sub_h}+{sx}+{sy}")
        self.sub_win.deiconify()
        self.sub_win.lift()

    # ---------- Persistence: Settings & Multi-Session Memory ----------
    def load_settings(self) -> dict:
        data = dict(DEFAULT_SETTINGS)
        migrated = False
        if SETTINGS_FILE.exists():
            try:
                loaded = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    old_v = int(loaded.get("settings_v", 0) or 0)
                    data.update(loaded)
                    if old_v < 23:
                        data["theme"] = "obsidian"  # Sleek Dark Glass
                        data["routing_mode"] = "auto"
                        data["strict_wake_word"] = True
                        data["wake_session_seconds"] = 0
                        data["mic_pause_seconds"] = 1.8
                        data["memory_turns"] = 4  # Token Saver: compact 4-turn chat context!
                        data["use_vision"] = False
                        data["stt_mode"] = data.get("stt_mode") if data.get("stt_mode") in ("google_en_in", "google_hi_in", "faster_whisper") else "google_en_in"
                        data["screen_monitor_enabled"] = False
                        data.setdefault("hand_gestures_enabled", False)
                        data.setdefault("hand_move_cursor", True)
                        data.setdefault("hand_show_preview", True)
                        data["mic_max_seconds"] = int(data.get("mic_max_seconds", 35) or 35)
                        data["eleven_key_idx"] = int(data.get("eleven_key_idx", 0) or 0)
                        for stale_k in ("groq_model",):
                            data.pop(stale_k, None)
                        cur_gm = str(data.get("gemini_model") or "").strip()
                        data["gemini_model"] = "gemini-3.5-flash-lite" if (not cur_gm or cur_gm in ("gemini-2.5-flash", "gemini-3-flash-preview")) else cur_gm
                        data.setdefault("gemini_first", True)
                        data.setdefault("live_voice_narration", True)
                        data["show_live_popup"] = False  # Clean desktop — status card on demand!
                        data["ai_live_ack"] = False      # 0-token instant local ack!
                        data["proj_autoclose_seconds"] = int(data.get("proj_autoclose_seconds", 9) or 9)
                        data["nvidia_model"] = "nvidia/nemotron-3.5-super-vl-120b-a12b"
                        if not data.get("openrouter_model") or data.get("openrouter_model") in (
                            "nvidia/nemotron-3.5-super-vl:free",
                            "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
                        ):
                            data["openrouter_model"] = "google/gemma-4-31b-it:free"
                        data["settings_v"] = 23
                        migrated = True
                        print("[Settings] Migrated to v23: volumetric holographic projector + auto-close chat + 0-token System HUD + sleep fix + multi-cursor + token saver", flush=True)
            except Exception:
                pass
        if migrated:
            try:
                SETTINGS_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")
            except Exception:
                pass
        return data

    def save_settings(self):
        try:
            SETTINGS_FILE.write_text(json.dumps(self.settings, indent=2), encoding="utf-8")
        except Exception:
            pass

    def load_sessions(self):
        if SESSIONS_FILE.exists():
            try:
                raw = json.loads(SESSIONS_FILE.read_text(encoding="utf-8"))
                sessions = raw.get("sessions", [])
                active = raw.get("active_id", "")
                if sessions:
                    if not any(s["id"] == active for s in sessions):
                        active = sessions[-1]["id"]
                    return sessions[-25:], active
            except Exception:
                pass
        fresh = {"id": uuid.uuid4().hex[:8], "title": "New Chat", "updated": datetime.now().strftime("%Y-%m-%d %H:%M"), "messages": []}
        return [fresh], fresh["id"]

    def save_sessions(self):
        try:
            SESSIONS_FILE.write_text(
                json.dumps({"active_id": self.active_session_id, "sessions": self.sessions[-25:]}, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
        except Exception:
            pass

    def get_active_session(self) -> dict:
        for s in self.sessions:
            if s["id"] == self.active_session_id:
                return s
        return self.sessions[-1]

    def current_messages(self) -> list:
        return self.get_active_session().get("messages", [])

    def action_new_chat(self):
        fresh = {"id": uuid.uuid4().hex[:8], "title": "New Chat", "updated": datetime.now().strftime("%Y-%m-%d %H:%M"), "messages": []}
        self.sessions.append(fresh)
        self.active_session_id = fresh["id"]
        self.save_sessions()
        self.render_chat()
        self.set_status("New Chat Ready, Sir", self.theme["ok"], "listening")

    def switch_session(self, sid: str):
        self.active_session_id = sid
        self.save_sessions()
        self.render_chat()

    def add_message(self, role: str, content: str, mode: str = "", stream: bool = False):
        sess = self.get_active_session()
        sess.setdefault("messages", []).append({
            "role": role,
            "content": content,
            "time": datetime.now().strftime("%H:%M"),
            "mode": mode,
        })
        if role == "user" and sess.get("title", "New Chat") == "New Chat":
            sess["title"] = content[:36]
        sess["updated"] = datetime.now().strftime("%Y-%m-%d %H:%M")
        self.save_sessions()
        if stream and role == "assistant":
            self.root.after(0, lambda c=content, md=mode: self._start_typewriter_reply(c, md))
        else:
            self.root.after(0, self.render_chat)

    def _cancel_typewriter(self, flush_full: bool = False):
        if getattr(self, "_tw_after", None) is not None:
            try:
                self.root.after_cancel(self._tw_after)
            except Exception:
                pass
            self._tw_after = None
        was_active = getattr(self, "_tw_active", False)
        self._tw_active = False
        if flush_full and was_active:
            try:
                self.render_chat(exclude_last=False)
            except Exception:
                pass

    def _start_typewriter_reply(self, content: str, mode: str = "chat"):
        """Render rounded bubble history, then smoothly stream the newest Jarvis reply inside its own bubble."""
        self._cancel_typewriter(flush_full=False)
        self._tw_full = strip_markdown(content or "", keep_bullets=True).strip()
        self._tw_idx = 0
        self._tw_mode = mode or "chat"
        self._tw_active = True
        self.render_chat(exclude_last=True)
        self._step_typewriter()

    def _step_typewriter(self):
        if not self._tw_active:
            return
        full = self._tw_full
        nxt = min(len(full), self._tw_idx + 6)
        self._tw_idx = nxt
        is_done = nxt >= len(full)
        disp = full if is_done else (full[:nxt] + "▍")
        self.render_chat(exclude_last=True, stream_bubble=(disp, getattr(self, "_tw_mode", "chat"), datetime.now().strftime("%H:%M")))
        if not is_done:
            self._tw_after = self.root.after(20, self._step_typewriter)
        else:
            self._tw_after = None
            self._tw_active = False

    def _draw_bubble_row(self, cv: tk.Canvas, y: int, role: str, txt: str, tm: str, mode: str, width: int) -> int:
        t = self.theme
        if role == "system" or mode == "system":
            tid = cv.create_text(width // 2, y + 10, text=txt, fill=t["muted"], font=("Segoe UI", 8), width=width - 56, justify="center", anchor="n")
            bb = cv.bbox(tid) or (width // 2 - 40, y + 6, width // 2 + 40, y + 20)
            pad_x, pad_y = 12, 4
            draw_rounded_rect(cv, max(12, bb[0] - pad_x), bb[1] - pad_y, min(width - 12, bb[2] + pad_x), bb[3] + pad_y, 10, fill=t["panel_alt"], outline=t["border_dim"], width=0.8, tags="b_bg")
            cv.tag_raise(tid)
            return bb[3] + pad_y + 10
        if role == "user":
            max_tw = int(width * 0.72)
            # Soft-break extra-long unbroken tokens (URLs/hashes) so bubbles never overflow horizontally
            safe_txt = re.sub(r"(\\S{34})(?=\\S)", r"\\1 ", txt)
            tid = cv.create_text(width - 22, y + 10, text=safe_txt, fill="#ECF9FF", font=("Segoe UI", 9), width=max_tw, justify="left", anchor="ne")
            bb = cv.bbox(tid) or (width - 80, y + 10, width - 22, y + 26)
            pad_x, pad_y = 12, 8
            bx1 = max(28, bb[0] - pad_x)
            bx2 = width - 10
            by1 = y + 2
            by2 = bb[3] + pad_y
            draw_rounded_rect(cv, bx1, by1, bx2, by2, 14, fill="#0B344D", outline="#38BDF8", width=1.1, tags="b_bg")
            cv.tag_raise(tid)
            if tm:
                cv.create_text(bx2 - 4, by2 + 3, text=tm, fill=t["dim"], font=("Segoe UI", 7), anchor="ne")
                return by2 + 18
            return by2 + 10
        # Assistant (left-aligned holographic glass bubble with glowing dot avatar + mode label)
        is_ag = (mode == "agent")
        accent_col = t["ok"] if is_ag else "#4BD6FF"
        av_x, av_y = 10, y + 6
        cv.create_oval(av_x, av_y, av_x + 20, av_y + 20, fill="#051724", outline=accent_col, width=1.2)
        cv.create_oval(av_x + 6, av_y + 6, av_x + 14, av_y + 14, fill=accent_col, outline="")
        lbl_txt = "LIVE ACTION" if is_ag else "J.A.R.V.I.S."
        cv.create_text(38, y + 4, text=lbl_txt, fill=accent_col, font=("Segoe UI", 7, "bold"), anchor="nw")
        if tm:
            cv.create_text(38 + (68 if is_ag else 64), y + 4, text=f"· {tm}", fill=t["dim"], font=("Segoe UI", 7), anchor="nw")
        max_tw = int(width * 0.76)
        safe_txt = re.sub(r"(\\S{34})(?=\\S)", r"\\1 ", txt)
        tid = cv.create_text(48, y + 25, text=safe_txt, fill="#E6F6FF", font=("Segoe UI", 9), width=max_tw, justify="left", anchor="nw")
        bb = cv.bbox(tid) or (48, y + 25, 160, y + 41)
        pad_x, pad_y = 12, 8
        bx1 = 36
        bx2 = min(width - 14, max(bb[2] + pad_x, 126))
        by1 = y + 17
        by2 = bb[3] + pad_y
        draw_rounded_rect(cv, bx1, by1, bx2, by2, 14, fill="#061826", outline="#1F6F99" if not is_ag else "#1E7E5F", width=1.05, tags="b_bg")
        cv.tag_raise(tid)
        return by2 + 12

    def render_chat(self, exclude_last: bool = False, stream_bubble=None):
        if not exclude_last and stream_bubble is None:
            self._cancel_typewriter(flush_full=False)
        t = self.theme
        cv = self.chat_canvas
        cv.delete("all")
        w = self.hud_w - 26
        msgs = self.current_messages()[-24:]
        if exclude_last and msgs:
            msgs = msgs[:-1]
        y = 12
        if not msgs and stream_bubble is None:
            # Sleek Gemini-style empty state with 5-dot emblem
            cx = w // 2
            ey = 148
            for i, col in enumerate((t["ok"], t["border"], t["accent"], t["border"], t["ok"])):
                dx = cx + (i - 2) * 14
                r = 4.2 if i == 2 else (3.3 if i in (1, 3) else 2.5)
                cv.create_oval(dx - r, ey - r, dx + r, ey + r, fill=col, outline="")
            greet = build_advisor_message("")
            cv.create_text(cx, ey + 28, text="J.A.R.V.I.S. Ready", fill=t["text"], font=("Segoe UI", 11, "bold"), anchor="n")
            cv.create_text(cx, ey + 52, text=greet, fill=t["muted"], font=("Segoe UI", 8), width=w - 48, justify="center", anchor="n")
            cv.create_text(cx, ey + 96, text='Say "Jarvis…" or type a command below.', fill=t["dim"], font=("Segoe UI", 8), anchor="n")
            cv.configure(scrollregion=(0, 0, w, 390))
            return
        for m in msgs:
            txt = strip_markdown(m.get("content") or "", keep_bullets=True).strip()
            if not txt:
                continue
            y = self._draw_bubble_row(cv, y, m.get("role", "assistant"), txt, m.get("time", ""), m.get("mode", ""), w)
        if stream_bubble is not None:
            s_txt, s_mode, s_tm = stream_bubble
            y = self._draw_bubble_row(cv, y, "assistant", s_txt, s_tm, s_mode, w)
        total_h = max(y + 10, 120)
        cv.configure(scrollregion=(0, 0, w, total_h))
        cv.yview_moveto(1.0)

    # ---------- Window Controls (ALL floating windows smoothly draggable!) ----------
    def _clamp_pos(self, x: int, y: int, win) -> tuple:
        try:
            w = max(40, win.winfo_width())
            h = max(24, win.winfo_height())
        except Exception:
            w, h = 200, 40
        return max(4, min(self.sw - w - 4, x)), max(4, min(self.sh - h - 4, y))

    def _make_draggable(self, widget, win, pos_key: str = None):
        st = {"dx": 0, "dy": 0, "active": False}

        def _down(e):
            st["dx"], st["dy"], st["active"] = e.x_root - win.winfo_x(), e.y_root - win.winfo_y(), True

        def _move(e):
            if not st["active"]:
                return
            nx, ny = self._clamp_pos(e.x_root - st["dx"], e.y_root - st["dy"], win)
            win.geometry(f"+{nx}+{ny}")
            if pos_key == "action":
                self.action_x, self.action_y = nx, ny
            elif pos_key == "hud":
                self.hud_x, self.hud_y = nx, ny
            elif pos_key == "island":
                self.island_x, self.island_y = nx, ny

        def _up(_e):
            if not st["active"]:
                return
            st["active"] = False
            if pos_key in ("action", "hud", "island", "widget"):
                self.settings[f"{pos_key}_x"] = win.winfo_x()
                self.settings[f"{pos_key}_y"] = win.winfo_y()
                self.save_settings()

        widget.bind("<ButtonPress-1>", _down)
        widget.bind("<B1-Motion>", _move)
        widget.bind("<ButtonRelease-1>", _up)

    def _bind_island_drag(self, widget, click_cb=None):
        st = {"dx": 0, "dy": 0, "sx": 0, "sy": 0, "moved": False}

        def _down(e):
            st["dx"], st["dy"] = e.x_root - self.root.winfo_x(), e.y_root - self.root.winfo_y()
            st["sx"], st["sy"], st["moved"] = e.x_root, e.y_root, False

        def _move(e):
            if abs(e.x_root - st["sx"]) > 4 or abs(e.y_root - st["sy"]) > 4:
                st["moved"] = True
            if st["moved"]:
                nx, ny = self._clamp_pos(e.x_root - st["dx"], e.y_root - st["dy"], self.root)
                self.island_x, self.island_y = nx, ny
                self.root.geometry(f"+{nx}+{ny}")

        def _up(_e):
            if st["moved"]:
                self.settings["island_x"] = self.island_x
                self.settings["island_y"] = self.island_y
                self.save_settings()
            elif click_cb:
                click_cb()

        widget.bind("<ButtonPress-1>", _down)
        widget.bind("<B1-Motion>", _move)
        widget.bind("<ButtonRelease-1>", _up)

    def start_drag(self, event):
        self._dx = event.x
        self._dy = event.y
        self._w_moved = False

    def do_drag(self, event):
        if abs(event.x - self._dx) > 4 or abs(event.y - self._dy) > 4:
            self._w_moved = True
        if self._w_moved:
            nx, ny = self._clamp_pos(self.widget.winfo_x() + event.x - self._dx, self.widget.winfo_y() + event.y - self._dy, self.widget)
            self.orb_x, self.orb_y = nx, ny
            self.widget.geometry(f"+{nx}+{ny}")
            self.settings["widget_x"] = nx
            self.settings["widget_y"] = ny
            if self.hud_open:
                self._redraw_proj_beam()

    def end_drag(self, _event):
        if getattr(self, "_w_moved", False):
            self._w_moved = False
            self.save_settings()
        else:
            self.toggle_hud()

    def toggle_hud(self, open_menu: bool = False):
        if self.hud_open and not open_menu:
            self._start_proj_close()
        else:
            self._start_proj_open(focus_entry=True, auto_close=False)
            if open_menu:
                self.toggle_floating_menu()
        self.draw_dots_icon()

    def auto_show_chat(self):
        if not self.hud_open:
            self._start_proj_open(focus_entry=False, auto_close=True)
            self.draw_dots_icon()
        else:
            self._schedule_proj_autoclose()

    def toggle_mic(self):
        self.listening = not self.listening
        self.draw_mic_icon()
        if self.listening:
            self.set_status("Listening...", self.theme["ok"], "listening")
        else:
            self.awake_until = 0.0
            self.set_status("Muted", self.theme["dim"], "muted")

    def set_status(self, text: str, color: str = "", mode: str = "listening"):
        col = color or self.theme["ok"]
        def _upd():
            self.last_status_text = text
            self.status_mode = mode
            self._update_hud_status()
            if getattr(self, "w_dot", None) is not None:
                self.w_canvas.itemconfigure(self.w_dot, fill=col)
            if getattr(self, "w_text", None) is not None:
                self.w_canvas.itemconfigure(self.w_text, text=f"Jarvis · {text[:16]}")
        self.root.after(0, _upd)

    def kill_agent_proc(self):
        proc = self.agent_proc
        self.agent_proc = None
        if proc is not None and proc.poll() is None:
            try:
                proc.kill()
                print("[Interrupt] Killed running windows-use agent process immediately.", flush=True)
            except Exception:
                pass

    def quit_app(self):
        self.cancel_event.set()
        self.kill_agent_proc()
        stop_audio_playback()
        if getattr(self, "observer_server", None) is not None:
            try:
                self.observer_server.stop()
            except Exception:
                pass
        self.root.destroy()

    # ---------- Speech & Interrupt ----------
    def speak_text(self, text: str, gen=None):
        if not self.settings.get("speak_replies", True):
            return
        cleaned = short_for_speech((text or "").strip())
        if not cleaned:
            return
        is_cancelled = lambda: gen is not None and (gen != self.task_gen or self.cancel_event.is_set())
        if is_cancelled():
            return
        with tts_lock:
            self.is_speaking.set()
            try:
                keys = get_elevenlabs_keys(read_env_map())
                voice_id = (read_env_map().get("ELEVENLABS_VOICE_ID") or "JBFqnCBsd6RMkjVDRZzb").strip()
                if keys and HAS_PYGAME and not pygame.mixer.get_init():
                    try:
                        pygame.mixer.init()
                    except Exception:
                        pass
                if keys and HAS_PYGAME and pygame.mixer.get_init():
                    if elevenlabs_has_active_key(keys):
                        start_idx = int(self.settings.get("eleven_key_idx", 0) or 0) % len(keys)
                        for offset in range(len(keys)):
                            if is_cancelled():
                                return
                            idx = (start_idx + offset) % len(keys)
                            slot_num, api_key = keys[idx]
                            if _is_cooled_down(f"eleven:{slot_num}"):
                                continue
                            try:
                                r = _HTTP_SESSION.post(
                                    f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
                                    headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
                                    json={"text": cleaned[:500], "model_id": "eleven_multilingual_v2"},
                                    timeout=10,
                                )
                                if r.ok:
                                    print(f"[TTS] ElevenLabs Key #{slot_num} OK", flush=True)
                                    if idx != int(self.settings.get("eleven_key_idx", 0) or 0):
                                        self.settings["eleven_key_idx"] = idx
                                        self.save_settings()
                                    if is_cancelled():
                                        return
                                    pygame.mixer.music.load(io.BytesIO(r.content))
                                    pygame.mixer.music.play()
                                    while pygame.mixer.music.get_busy():
                                        if is_cancelled():
                                            pygame.mixer.music.stop()
                                            return
                                        time.sleep(0.08)
                                    return
                                if is_elevenlabs_quota_or_auth_error(r.status_code, r.text):
                                    _set_cooldown(f"eleven:{slot_num}", 1800, f"ElevenLabs {r.status_code}")
                                    print(f"[ElevenLabs] Key #{slot_num} error ({r.status_code}) — 30m cooldown, next key try!", flush=True)
                                else:
                                    print(f"[ElevenLabs] Key #{slot_num} HTTP {r.status_code} — rotating...", flush=True)
                            except Exception as exc:
                                print(f"[ElevenLabs] Key #{slot_num} error: {exc}", flush=True)
                        # Only write/log once when keys just exhausted (zero spam while cooled down!)
                        if int(self.settings.get("eleven_key_idx", 0) or 0) != 0:
                            self.settings["eleven_key_idx"] = 0
                            self.save_settings()
                        print("[ElevenLabs] Sabhi keys cooldown par — Deep Microsoft J.A.R.V.I.S. voice chalu (30m baad dubara check).", flush=True)

                if is_cancelled():
                    return
                speak_microsoft_deep(cleaned, is_cancelled=is_cancelled)
            finally:
                self.is_speaking.clear()

    def trigger_interrupt(self, clear_queue: bool = False):
        self.task_gen += 1
        self.cancel_event.set()
        self.kill_agent_proc()
        self.running_task = False
        self.agent_running = False
        self.active_agent_cmd = ""
        dropped = 0
        if clear_queue:
            with self.queue_lock:
                dropped = len(self.task_queue)
                self.task_queue.clear()
            TASK_OBSERVER.set_queue([])
        if getattr(self, "_obs_task_id", None):
            TASK_OBSERVER.finish_task(self._obs_task_id, status="cancelled", reply="Stopped by user")
            self._obs_task_id = None
        self.threat_level = "MINIMAL"
        self.awake_until = time.time() + int(self.settings.get("wake_session_seconds", 20))
        stop_audio_playback()
        msg = f"Ji Sir, sab kuchh ruk gaya ({dropped} queued task cancel kiye)." if (clear_queue and dropped) else "Ji Sir, ruk gaya."
        print(f"[Interrupt] {msg} — ready for next command, Sir.", flush=True)
        self.set_status("Stopped, Sir", self.theme["danger"], "stopped")
        self.add_message("system", msg)
        threading.Thread(target=lambda m=msg: self.speak_text(m), daemon=True).start()
        self.root.after(1200, self._restore_idle_status)

    def _restore_idle_status(self):
        if self.running_task or self.confirming:
            return
        if not self.listening:
            self.set_status("Muted", self.theme["dim"], "muted")
        elif time.time() < self.awake_until:
            self.set_status("Awake — Sir?", self.theme["accent"], "awake")
        else:
            self.set_status("Listening...", self.theme["ok"], "listening")

    # ---------- Confirmation Popup ----------
    def request_permission(self, cmd: str, reason: str, gen: int) -> bool:
        done = threading.Event()
        decision = {"allowed": False}
        self.confirming = True
        self.threat_level = "ELEVATED"
        self.set_status(f"Confirm: {reason}", self.theme["danger"], "stopped")
        threading.Thread(target=lambda: self.speak_text("Sir, permission chahiye — confirm karein.", gen=gen), daemon=True).start()

        def _show():
            t = self.theme
            win = tk.Toplevel(self.root)
            win.overrideredirect(True)
            win.attributes("-topmost", True)
            win.configure(bg=TRANSPARENT_KEY)
            if os.name == "nt":
                try:
                    win.wm_attributes("-transparentcolor", TRANSPARENT_KEY)
                except Exception:
                    pass
            pw, ph = 400, 182
            win.geometry(f"{pw}x{ph}+{(self.sw - pw) // 2}+{(self.sh - ph) // 2 - 40}")
            cv = tk.Canvas(win, width=pw, height=ph, bg=TRANSPARENT_KEY, highlightthickness=0)
            cv.pack(fill="both", expand=True)
            draw_rounded_rect(cv, 2, 2, pw - 2, ph - 2, 18, fill=t["bg"], outline=t["danger"], width=2)
            inner = tk.Frame(cv, bg=t["bg"])
            cv.create_window(pw // 2, ph // 2, window=inner, width=pw - 34, height=ph - 26)

            def finish(ok: bool):
                decision["allowed"] = ok
                self.confirming = False
                self.threat_level = "MINIMAL"
                try:
                    win.destroy()
                except Exception:
                    pass
                done.set()

            tk.Label(inner, text=f"Permission Required — {reason}", fg=t["danger"], bg=t["bg"], font=("Segoe UI", 10, "bold"), anchor="w").pack(fill="x", pady=(2, 6))
            tk.Label(inner, text=f'"{cmd[:140]}"', fg=t["text"], bg=t["panel"], font=("Segoe UI", 9), wraplength=340, justify="left", padx=10, pady=8, anchor="w").pack(fill="x", pady=(0, 12))
            btns = tk.Frame(inner, bg=t["bg"])
            btns.pack(fill="x")
            tk.Button(btns, text="Cancel", command=lambda: finish(False), bg=t["panel_alt"], fg=t["text"], relief="flat", font=("Segoe UI", 9), padx=16, pady=6, cursor="hand2").pack(side="right", padx=(8, 0))
            tk.Button(btns, text="Allow (OK)", command=lambda: finish(True), bg=t["ok"], fg="#040A12", relief="flat", font=("Segoe UI", 9, "bold"), padx=16, pady=6, cursor="hand2").pack(side="right")
            win.bind("<Return>", lambda _e: finish(True))
            win.bind("<Escape>", lambda _e: finish(False))
            win.protocol("WM_DELETE_WINDOW", lambda: finish(False))
            win.lift()
            win.focus_force()

        self.root.after(0, _show)
        while not done.is_set():
            if gen != self.task_gen or self.cancel_event.is_set():
                self.confirming = False
                self.threat_level = "MINIMAL"
                return False
            done.wait(0.1)
        return decision["allowed"]

    # ---------- Smart Command / Chat Execution ----------
    def on_send_text(self):
        raw = self.entry.get().strip()
        if not raw:
            return
        self.entry.delete(0, "end")
        cmd = normalize_transcript(raw)
        if is_interrupt_phrase(cmd):
            self.trigger_interrupt()
            return
        self.dispatch_command(cmd)

    def _start_next_queued_task(self):
        """Pop and launch the next queued PC Agent task automatically once the current one finishes."""
        with self.queue_lock:
            if not self.task_queue or self.agent_running:
                return False
            next_cmd = self.task_queue.pop(0)
            remaining = len(self.task_queue)
        print(f"[Queue] Starting next task ({remaining} left): {next_cmd}", flush=True)
        self.cancel_event.clear()
        self.task_gen += 1
        gen = self.task_gen
        self.show_live_action("Next Queued Task", next_cmd[:54])
        threading.Thread(target=self.execute_command, args=(next_cmd, gen), daemon=True).start()
        return True

    def _run_parallel_helper(self, cmd: str, fast_reply=None):
        """Execute chat questions or safe fast-local shortcuts IMMEDIATELY in parallel without interrupting the active PC Agent!"""
        self.add_message("user", cmd)
        active_short = (self.active_agent_cmd or "current task")[:32]
        if fast_reply is not None:
            print(f"[Multitask] PARALLEL FAST ACTION (active agent untouched): {cmd}", flush=True)
            reply = f"{fast_reply} (Pehla kaam '{active_short}' bhi saath mein chal raha hai.)"
            self.add_message("assistant", reply, "agent", stream=True)
            self.show_live_action("Parallel Done!", fast_reply[:54], auto_hide_ms=2800)
            threading.Thread(target=lambda r=fast_reply: self.speak_text(r), daemon=True).start()
            return
        print(f"[Multitask] PARALLEL CHAT (active agent untouched): {cmd}", flush=True)
        self.root.after(0, self.auto_show_chat)
        mem_limit = min(4, int(self.settings.get("memory_turns", 4)))
        reply, _model = chat_with_memory(
            cmd,
            self.current_messages()[-mem_limit:],
            self.settings.get("system_prompt", DEFAULT_SYSTEM_PROMPT),
            self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
            self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
            gemini_model=self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
            gemini_first=bool(self.settings.get("gemini_first", True)),
        )
        self.add_message("assistant", reply, "chat", stream=True)
        threading.Thread(target=lambda r=reply: self.speak_text(r), daemon=True).start()

    def dispatch_command(self, cmd: str):
        self.last_interaction = time.time()
        self.last_advisor_ts = time.time()
        low = (cmd or "").lower().strip()
        # Instant shortcut: Mute / Unmute Jarvis itself (zero confusion with Windows volume!)
        mute_act = is_mute_self_command(cmd)
        if mute_act:
            if mute_act == "mute":
                self.listening = False
                self.awake_until = 0.0
                stop_audio_playback()
                self.root.after(0, self.draw_mic_icon)
                self.set_status("Muted", self.theme["dim"], "muted")
                self.add_message("user", cmd)
                self.add_message("system", "Mic muted, Sir. Click mic icon to resume.")
            else:
                self.listening = True
                self.settings["speak_replies"] = True
                self.save_settings()
                self.root.after(0, self.draw_mic_icon)
                self.set_status("Listening...", self.theme["ok"], "listening")
                self.add_message("user", cmd)
                self.add_message("assistant", "Ji Sir, main wapas online hoon.", "chat", stream=True)
                threading.Thread(target=lambda: self.speak_text("Ji Sir, main wapas online hoon."), daemon=True).start()
            return
        # Instant shortcut: Open Jarvis's OWN Chat History (never switch to VS Code jarvis_sessions.json!)
        if is_open_chat_history_command(cmd):
            self.add_message("user", cmd)
            self.add_message("system", "Opened Chat History.")
            self.root.after(0, lambda: (self.auto_show_chat(), self.open_subpanel("history")))
            threading.Thread(target=lambda: self.speak_text("Ji Sir, aapki chat history khol di hai."), daemon=True).start()
            return
        # Instant shortcut: What did you learn? (reads real learned memory honestly!)
        if is_what_learned_command(cmd):
            summary = format_learned_summary(load_learned_memory())
            self.add_message("user", cmd)
            self.add_message("assistant", summary, "chat", stream=True)
            self.root.after(0, self.auto_show_chat)
            threading.Thread(target=lambda s=summary: self.speak_text(s), daemon=True).start()
            return
        # Instant 0-token Headroom & Live Task Observer Dashboard
        if is_observer_or_headroom_query(cmd):
            obs_msg = self.open_task_observer()
            self.add_message("user", cmd)
            self.add_message("assistant", obs_msg, "system", stream=True)
            threading.Thread(target=lambda m=obs_msg: self.speak_text(m), daemon=True).start()
            return
        # Instant 0-token Live Holographic System Telemetry HUD (exact Win32 taskbar battery %, CPU, RAM, Disk!)
        if is_system_status_query(cmd):
            sys_msg = self.show_system_status_hud(auto_hide_ms=12000)
            self.add_message("user", cmd)
            self.add_message("assistant", sys_msg, "system", stream=True)
            threading.Thread(target=lambda m=sys_msg: self.speak_text(m), daemon=True).start()
            return
        # Instant 0ms On-Demand Live Task Status Card (NEVER kills/interrupts the running PC Agent!)
        if is_live_status_query(cmd):
            status_msg = self.show_on_demand_status_card(auto_hide_ms=7000)
            self.add_message("user", cmd)
            self.add_message("assistant", status_msg, "system", stream=True)
            threading.Thread(target=lambda m=status_msg: self.speak_text(m), daemon=True).start()
            return
        # Cancel ALL active + queued tasks
        if re.search(r"\\b(?:cancel\\s+all|clear\\s+queue|sab\\s+band\\s+karo|saare\\s+kaam\\s+(?:rok|band|cancel))\\b", low):
            self.trigger_interrupt(clear_queue=True)
            return
        # Check running + queued tasks anytime
        if re.search(r"\\b(?:show\\s+queue|queue\\s+status|kya\\s+pending|pending\\s+tasks?|kaun\\s+sa\\s+kaam\\s+chal|task\\s+list)\\b", low):
            with self.queue_lock:
                q_copy = list(self.task_queue)
            if self.agent_running:
                q_txt = f", aur queue mein {len(q_copy)} pending: " + "; ".join(x[:36] for x in q_copy) if q_copy else " (queue khali hai)."
                msg = f"Sir, abhi '{self.active_agent_cmd[:42]}' chal raha hai{q_txt}"
            elif q_copy:
                msg = f"Sir, queue mein {len(q_copy)} task hain: " + "; ".join(x[:36] for x in q_copy)
            else:
                msg = "Sir, abhi koi task pending nahi hai — main bilkul ready hoon."
            self.add_message("user", cmd)
            self.add_message("assistant", msg, "system", stream=True)
            threading.Thread(target=lambda m=msg: self.speak_text(m), daemon=True).start()
            return
        # MULTITASKING: When a PC Agent task is already running, NEVER kill or forget it!
        if self.agent_running:
            q_intent = classify_intent(cmd, self.settings.get("routing_mode", "auto"))
            if q_intent == "chat":
                threading.Thread(target=self._run_parallel_helper, args=(cmd, None), daemon=True).start()
                return
            # Safe parallel fast-local commands (URLs/apps/volume/brightness/screenshot — skip key taps & Chrome-kill!)
            unsafe_parallel = bool(re.search(r"\\b(?:forward|aage|ahead|peeche|piche|back|rewind|resume|unpause|close\\s+chrome|chrome\\s+(?:close|band)|sleep|shutdown|restart|reboot|switch\\s*off)\\b", low))
            if q_intent == "agent" and not unsafe_parallel:
                fast_par = try_fast_local_command(cmd)
                if fast_par is not None:
                    threading.Thread(target=self._run_parallel_helper, args=(cmd, fast_par), daemon=True).start()
                    return
            # Queue heavy GUI tasks (WhatsApp/Gmail/Gemini/Notepad/Paint) so active task finishes cleanly first!
            with self.queue_lock:
                self.task_queue.append(cmd)
                pos = len(self.task_queue)
                q_snap = list(self.task_queue)
            TASK_OBSERVER.set_queue(q_snap)
            active_short = (self.active_agent_cmd or "pehla kaam")[:34]
            q_msg = f"Ji Sir, abhi '{active_short}' chal raha hai — maine '{cmd[:38]}' queue mein #{pos} par add kar diya hai. Ye khatam hote hi turant shuru kar doonga!"
            print(f"[Queue] Added #{pos}: {cmd} (active: {self.active_agent_cmd})", flush=True)
            self.add_message("user", cmd)
            self.add_message("assistant", q_msg, "system", stream=True)
            self.show_live_action(f"Queued #{pos}", cmd[:52], auto_hide_ms=3000)
            threading.Thread(target=lambda m=q_msg: self.speak_text(m), daemon=True).start()
            return
        # Idle: start immediately (stop stale audio only)
        self.kill_agent_proc()
        stop_audio_playback()
        self.cancel_event.clear()
        self.task_gen += 1
        gen = self.task_gen
        threading.Thread(target=self.execute_command, args=(cmd, gen), daemon=True).start()

    def execute_command(self, cmd: str, gen: int):
        t0 = time.time()
        low_cmd = (cmd or "").lower()

        # -1) Self-Learning Voice Shortcut ("Jarvis yaad rakh..." / "Jarvis remember...")
        m_learn = re.match(r"^(?:yaad\\s*rakh(?:o|na)?|remember|learn)\\s+(?:ki\\s+|that\\s+)?(.+)$", (cmd or "").strip(), re.IGNORECASE)
        if m_learn:
            saved = add_user_learned_note(m_learn.group(1))
            self.add_message("user", cmd)
            reply = f"Ji Sir, yaad rakh liya — {saved}." if saved else "Sir, kya yaad rakhna hai clearly bolein."
            self.add_message("assistant", reply, "agent", stream=True)
            self.show_live_action("Learned!", saved[:54], auto_hide_ms=3000)
            self.speak_text(reply, gen=gen)
            self._restore_idle_status()
            return

        # 0) Instant voice toggle for Screen Monitor ("screen monitor on karo" / "screen dekho" / "mere screen pe kya hai")
        if re.search(r"\\bscreen\\s*monitor\\b", low_cmd):
            self.add_message("user", cmd)
            if re.search(r"\\b(?:off|stop|band|disable|close)\\b", low_cmd):
                self.settings["screen_monitor_enabled"] = False
                self.settings["use_vision"] = False
                self.save_settings()
                reply = "Ji Sir, screen monitor band kar diya hai."
                self.show_live_action("Screen Monitor OFF", "Back to fast UI-tree mode.", auto_hide_ms=2400)
            else:
                self.settings["screen_monitor_enabled"] = True
                self.settings["use_vision"] = True
                self.save_settings()
                reply, _m = analyze_screen_fast(
                    "Describe briefly what is on the screen right now.",
                    self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                    self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                    self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
                )
                self.show_live_action("Screen Monitor ON", reply[:54], auto_hide_ms=3600)
            self.root.after(0, self.draw_hud_chrome)
            self.add_message("assistant", reply, "chat")
            self.root.after(0, self.auto_show_chat)
            self.speak_text(reply, gen=gen)
            self._restore_idle_status()
            return

        if re.search(r"\\b(?:screen\\s+dekho|mere\\s+screen\\s+(?:pe|par|per)\\s+kya|screen\\s+pe\\s+kya|what(?:'s|\\s+is)\\s+on\\s+(?:my\\s+)?screen)\\b", low_cmd):
            self.add_message("user", cmd)
            self.show_live_action("Viewing Screen…", "Fast compressed JPEG snapshot…")
            reply, _m = analyze_screen_fast(
                cmd,
                self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
            )
            self.add_message("assistant", reply, "chat")
            self.show_live_action("Screen Checked", reply[:54], auto_hide_ms=3200)
            self.root.after(0, self.auto_show_chat)
            self.speak_text(reply, gen=gen)
            self._restore_idle_status()
            return

        # 0b) Instant voice toggle for Webcam Hand Gestures
        if re.search(r"\\bhand\\s*(?:gesture|sign|control|mouse)s?\\b", low_cmd):
            self.add_message("user", cmd)
            if re.search(r"\\b(?:off|stop|band|disable|close)\\b", low_cmd):
                self.hand_ctrl.stop()
                self.settings["hand_gestures_enabled"] = False
                self.save_settings()
                reply = "Ji Sir, hand gesture control band kar diya hai."
            else:
                ok, res_msg = self.hand_ctrl.start(
                    move_cursor=bool(self.settings.get("hand_move_cursor", True)),
                    show_preview=bool(self.settings.get("hand_show_preview", True)),
                )
                self.settings["hand_gestures_enabled"] = ok
                self.save_settings()
                reply = "Ji Sir, hand gesture control chalu hai — thumb aur index finger pinch karke click aur ring/pinky se zoom kar sakte hain." if ok else f"Sir, hand gesture packages install nahi hain — {res_msg}"
            self.add_message("assistant", reply, "system")
            self.speak_text(reply, gen=gen)
            self._restore_idle_status()
            return

        intent = classify_intent(cmd, self.settings.get("routing_mode", "auto"))

        # 1) Risky action confirmation popup (ONLY for risky PC commands!)
        if intent in ("sleep", "agent"):
            risk = detect_risky_action(cmd)
            if risk:
                allowed = self.request_permission(cmd, risk, gen)
                if not allowed or gen != self.task_gen or self.cancel_event.is_set():
                    reply = "Theek hai Sir, cancel kar diya."
                    self.add_message("user", cmd)
                    self.add_message("assistant", reply, "system")
                    self.set_status("Cancelled, Sir", self.theme["muted"], "listening")
                    self.speak_text(reply, gen=gen)
                    self.root.after(1000, self._restore_idle_status)
                    return

        # Record user turn into session memory right away
        self.add_message("user", cmd)

        # 2) Direct true Windows Suspend sleep
        if intent == "sleep":
            reply = "Ji Sir, laptop sleep mode mein ja raha hai."
            self.add_message("assistant", reply, "agent")
            self.set_status("Sleeping, Sir...", self.theme["border"], "speaking")
            self.speak_text(reply, gen=gen)
            time.sleep(0.9)
            put_windows_to_sleep()
            self._restore_idle_status()
            return

        # 3) Route: Fast Chat (auto-pops separate floating chat card!) OR PC Agent (Live Action Card + Cursor Ring!)
        self.running_task = True
        _obs_tid = TASK_OBSERVER.start_task(cmd, mode="FAST CHAT" if intent == "chat" else "PC AGENT")
        self._obs_task_id = _obs_tid
        _obs_status = "done"
        _obs_provider = ""
        _obs_reply = ""
        if intent == "chat":
            self.last_mode = "FAST CHAT"
            self.root.after(0, self.auto_show_chat)
            mem_limit = min(4, int(self.settings.get("memory_turns", 4)))
            print(f"[Router] FAST CHAT (no screen capture, memory={min(len(self.current_messages()), mem_limit)} msgs)")
            self.set_status("Thinking, Sir...", self.theme["border"], "running")
            reply, _model = chat_with_memory(
                cmd,
                self.current_messages()[-mem_limit:],
                self.settings.get("system_prompt", DEFAULT_SYSTEM_PROMPT),
                self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                gemini_model=self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
                gemini_first=bool(self.settings.get("gemini_first", True)),
            )
            mode_tag = "chat"
            _obs_provider = str(_model or "")
            _obs_status = "error" if _obs_provider in ("none", "error") else "done"
            _obs_reply = reply
        else:
            self.last_mode = "PC AGENT"
            fast_reply = try_fast_local_command(cmd)
            if fast_reply is not None:
                print(f"[Router] FAST LOCAL ACTION (0 API calls, 0 screenshots): {cmd}")
                self.show_live_action("Done Instantly", fast_reply[:56], auto_hide_ms=2800)
                reply = fast_reply
                mode_tag = "agent"
                TASK_OBSERVER.update_meta(_obs_tid, mode="FAST LOCAL", provider="local")
                _obs_provider = "local"
                _obs_reply = reply
            elif is_notepad_write_request(cmd):
                print(f"[Router] ZERO-GARBLE NOTEPAD WRITER (1 LLM call -> UTF-8 .txt + Clipboard + notepad.exe): {cmd}")
                self.show_live_action("Writing Clean Note…", "UTF-8 file + Clipboard (no typos!)")
                self.set_status("Writing Note...", self.theme["accent"], "running")
                TASK_OBSERVER.update_meta(_obs_tid, mode="NOTEPAD WRITER")
                reply, written_body, np_model = write_to_notepad_instant(cmd, self.settings)
                _obs_provider = str(np_model or "")
                _obs_status = "error" if np_model == "error" else "done"
                _obs_reply = reply
                if np_model != "error" and written_body:
                    # Save exact spotless prompt into chat memory so "paste this prompt on Gemini" works instantly!
                    self.add_message("assistant", written_body, "chat")
                    self.show_live_action("Saved & Copied!", reply[:56], auto_hide_ms=3400)
                mode_tag = "agent"
            else:
                if gen != self.task_gen or self.cancel_event.is_set():
                    TASK_OBSERVER.finish_task(_obs_tid, status="cancelled", reply="Cancelled before start")
                    self._obs_task_id = None
                    return
                vis_flag = bool(self.settings.get("use_vision", False))
                safe_ctx = pick_safe_followup_context(cmd, self.current_messages()[:-1])
                print(f"[Router] PC AGENT (UI-tree text {'+ PNG screenshot' if vis_flag else 'ONLY, screenshot=OFF'}, ctx={'followup' if safe_ctx else 'none'})")
                # Fast personalized AI opening ack (runs IN PARALLEL so ZERO delay to PC Agent!)
                last_narrate_ts = [time.time()]
                last_narrate_txt = [""]

                def _live_narrate(line_txt: str):
                    if not bool(self.settings.get("live_voice_narration", True)):
                        return
                    if not line_txt or gen != self.task_gen or self.cancel_event.is_set():
                        return
                    now_t = time.time()
                    if self.is_speaking.is_set() or (now_t - last_narrate_ts[0] < 3.8) or line_txt == last_narrate_txt[0]:
                        return
                    last_narrate_ts[0] = now_t
                    last_narrate_txt[0] = line_txt
                    threading.Thread(target=lambda a=line_txt, g=gen: self.speak_text(a, gen=g), daemon=True).start()

                def _personalized_opening():
                    ack_msg = generate_live_ack(
                        cmd,
                        gemini_model=self.settings.get("gemini_model", "gemini-3.5-flash-lite"),
                        nvidia_model=self.settings.get("nvidia_model", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
                        openrouter_model=self.settings.get("openrouter_model", "google/gemma-4-31b-it:free"),
                        use_llm=bool(self.settings.get("ai_live_ack", False)),
                    )
                    if gen != self.task_gen or self.cancel_event.is_set():
                        return
                    last_narrate_ts[0] = time.time()
                    last_narrate_txt[0] = ack_msg
                    self.update_live_step(ack_msg[:58])
                    self.speak_text(ack_msg, gen=gen)

                threading.Thread(target=_personalized_opening, daemon=True).start()
                # Auto-hide Chat window + holographic beam before PC Agent so J.A.R.V.I.S. NEVER steals focus from Chrome/AI Studio!
                if bool(self.settings.get("auto_collapse_on_agent", True)) and self.hud_open:
                    self.root.after(0, lambda: (setattr(self, "hud_open", False), self._hide_projection(), self.hud.withdraw(), self.draw_dots_icon()))
                self.show_live_action("Working Live…", cmd[:54])
                self.set_status("Working, Sir...", self.theme["accent"], "running")
                def _set_proc(p):
                    if p is not None and gen != self.task_gen:
                        try:
                            p.kill()
                        except Exception:
                            pass
                        return
                    self.agent_proc = p
                self.agent_running = True
                self.active_agent_cmd = cmd
                try:
                    reply, _model = invoke_agent_with_fallback(
                        cmd,
                        safe_ctx,
                        settings=self.settings,
                        on_proc=_set_proc,
                        cancel_event=self.cancel_event,
                        on_step=self.update_live_step,
                        on_narrate=_live_narrate,
                        on_cursor=self._set_agent_cursor_target,
                    )
                finally:
                    self.agent_running = False
                    self.active_agent_cmd = ""
                mode_tag = "agent"
                _obs_provider = str(_model or "")
                _obs_status = "cancelled" if _model == "cancelled" else ("error" if _model == "error" else "done")
                _obs_reply = reply
                if _model != "error" and _model != "cancelled" and not any(x in reply.lower() for x in ("?", "kya karna", "nahi")):
                    reply = reply.rstrip(". ") + ". Ab aage kya karna hai Sir?"

        if gen != self.task_gen or self.cancel_event.is_set():
            TASK_OBSERVER.finish_task(_obs_tid, status="cancelled", reply="Cancelled", elapsed_s=(time.time() - t0))
            if getattr(self, "_obs_task_id", None) == _obs_tid:
                self._obs_task_id = None
            return

        self.last_latency_ms = int((time.time() - t0) * 1000)
        TASK_OBSERVER.finish_task(_obs_tid, status=_obs_status, reply=_obs_reply or reply, elapsed_s=(time.time() - t0), provider=_obs_provider)
        if getattr(self, "_obs_task_id", None) == _obs_tid:
            self._obs_task_id = None
        self.running_task = False
        self.last_interaction = time.time()
        self.add_message("assistant", reply, mode_tag, stream=True)
        if mode_tag == "agent":
            self.show_live_action("Action Complete", reply[:54], auto_hide_ms=3400)
        # If another GUI task is already queued, speak completion in parallel and IMMEDIATELY start the next task!
        with self.queue_lock:
            has_next = bool(self.task_queue)
        if has_next and gen == self.task_gen and not self.cancel_event.is_set():
            threading.Thread(target=lambda r=reply, g=gen: self.speak_text(r), daemon=True).start()
            self._start_next_queued_task()
            return
        self.set_status("Speaking...", self.theme["border"], "speaking")
        self.speak_text(reply, gen=gen)
        if gen == self.task_gen and not self.cancel_event.is_set():
            strict_w = bool(self.settings.get("strict_wake_word", True))
            self.awake_until = 0.0 if strict_w else (time.time() + int(self.settings.get("wake_session_seconds", 0)))
            self._restore_idle_status()
            if self.hud_open:
                self.root.after(0, self._schedule_proj_autoclose)

    _parakeet_cooldown_until = 0.0
    _whisper_model = None

    def _transcribe_audio(self, recognizer, audio) -> str:
        """Fast Google STT (en-IN / hi-IN) or optional FREE local open-source faster-whisper!"""
        mode = self.settings.get("stt_mode", "google_en_in") or "google_en_in"
        if mode == "google_hi_in":
            return recognizer.recognize_google(audio, language="hi-IN")
        if mode == "faster_whisper":
            try:
                if self._whisper_model is None:
                    from faster_whisper import WhisperModel
                    print("[STT] Loading free local Whisper (small, CPU int8)…", flush=True)
                    self._whisper_model = WhisperModel("small", device="cpu", compute_type="int8")
                import tempfile
                wav_bytes = audio.get_wav_data(convert_rate=16000, convert_width=2)
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
                    tf.write(wav_bytes)
                    tmp_path = tf.name
                try:
                    segs, _info = self._whisper_model.transcribe(tmp_path, beam_size=1, vad_filter=True)
                    txt = " ".join(s.text.strip() for s in segs).strip()
                    if txt:
                        return txt
                finally:
                    try:
                        os.unlink(tmp_path)
                    except Exception:
                        pass
            except Exception as exc:
                print(f"[STT] faster-whisper unavailable ({exc}) — falling back to Google en-IN. Install: pip install faster-whisper", flush=True)
        if mode == "auto_parakeet" and time.time() >= self._parakeet_cooldown_until:
            n_key = os.getenv("NVIDIA_API_KEY", "").strip()
            if n_key:
                try:
                    wav_bytes = audio.get_wav_data(convert_rate=16000, convert_width=2)
                    r = _HTTP_SESSION.post(
                        "https://integrate.api.nvidia.com/v1/audio/transcriptions",
                        headers={"Authorization": f"Bearer {n_key}", "Accept": "application/json"},
                        data={"model": "nvidia/parakeet-1.1b-rnnt-multilingual-asr", "language": "hi"},
                        files={"file": ("voice.wav", wav_bytes, "audio/wav")},
                        timeout=7,
                    )
                    if r.ok:
                        txt = (r.json() or {}).get("text", "").strip()
                        if txt:
                            return txt
                    else:
                        if r.status_code in (401, 404, 405, 503):
                            self._parakeet_cooldown_until = time.time() + 600
                            print(f"[STT] NVIDIA Parakeet unavailable ({r.status_code}) — Google en-IN chalu (10m cooldown).", flush=True)
                except Exception as exc:
                    self._parakeet_cooldown_until = time.time() + 300
                    print(f"[STT] NVIDIA Parakeet timeout/error ({exc}) — Google en-IN chalu.", flush=True)
        return recognizer.recognize_google(audio, language="en-IN")

    # ---------- Always-Listening Mic Loop ----------
    def listen_loop(self):
        recognizer = sr.Recognizer()
        recognizer.pause_threshold = float(self.settings.get("mic_pause_seconds", 2.2) or 2.2)
        recognizer.non_speaking_duration = 0.8
        recognizer.dynamic_energy_threshold = True
        try:
            mic = sr.Microphone()
            with mic as source:
                recognizer.adjust_for_ambient_noise(source, duration=0.8)
            print(f"[Mic] Ready — patient listening (pause={recognizer.pause_threshold:.1f}s, max={int(self.settings.get('mic_max_seconds', 35) or 35)}s)", flush=True)
        except Exception as exc:
            print(f"[Mic init failed] {exc}")
            self.set_status("Mic unavailable", self.theme["danger"], "muted")
            return

        while True:
            if not self.listening:
                time.sleep(0.25)
                continue
            try:
                recognizer.pause_threshold = float(self.settings.get("mic_pause_seconds", 2.2) or 2.2)
                max_phrase = max(10, int(self.settings.get("mic_max_seconds", 35) or 35))
                with mic as source:
                    audio = recognizer.listen(source, timeout=6, phrase_time_limit=max_phrase)
                raw = self._transcribe_audio(recognizer, audio)
                transcript = normalize_transcript(raw)
                if not transcript:
                    continue
                print(f"[Heard] {transcript}")

                # Interrupt works even while speaking or working!
                if is_interrupt_phrase(transcript) and (
                    self.running_task or self.is_speaking.is_set() or self.confirming or time.time() < self.awake_until
                ):
                    woke_int, _ = parse_wake_word(transcript)
                    if woke_int or self.running_task or self.is_speaking.is_set():
                        self.root.after(0, self.trigger_interrupt)
                        continue

                # Echo guard: ignore non-interrupt phrases while Jarvis is speaking
                if self.is_speaking.is_set():
                    continue

                woke, command = parse_wake_word(transcript)
                strict_wake = bool(self.settings.get("strict_wake_word", True))
                in_session = (not strict_wake) and (time.time() < self.awake_until)
                if not woke and not in_session:
                    print('[Ignored — say "Jarvis" first]')
                    continue

                final_cmd = command if woke else transcript
                if is_interrupt_phrase(final_cmd):
                    self.root.after(0, self.trigger_interrupt)
                    continue

                if not strict_wake and (woke or classify_intent(final_cmd, "auto") != "chat"):
                    self.awake_until = time.time() + int(self.settings.get("wake_session_seconds", 0))
                else:
                    self.awake_until = 0.0
                self.last_interaction = time.time()

                if woke and not command:
                    self.set_status("Awake — Sir?", self.theme["accent"], "awake")
                    threading.Thread(target=lambda: self.speak_text("Ji Sir?"), daemon=True).start()
                    continue

                self.dispatch_command(final_cmd)
            except sr.WaitTimeoutError:
                if not self.running_task and not self.confirming and not self.is_speaking.is_set():
                    if time.time() >= self.awake_until and self.last_status_text.startswith("Awake"):
                        self.set_status("Listening...", self.theme["ok"], "listening")
                continue
            except sr.UnknownValueError:
                continue
            except Exception as exc:
                print(f"[Mic loop] {exc}")
                time.sleep(0.5)

    # ---------- Telemetry & Boss Mode Advisor ----------
    def telemetry_loop(self):
        while True:
            self.power_pct, self.power_src = get_power_percent()
            self.ram_pct = get_memory_percent()
            win = get_active_window_title()
            if win and "jarvis" not in win.lower():
                self.active_win_short = win.split(" - ")[-1][:22]
            time.sleep(5)

    def trigger_advisor_checkin(self):
        win = get_active_window_title()
        if "jarvis" in win.lower():
            win = ""
        msg = build_advisor_message(win)
        self.last_advisor_ts = time.time()
        self.add_message("assistant", msg, "chat")
        self.set_status("Sir, check-in...", self.theme["border"], "speaking")
        if self.settings.get("advisor_speak", True) and not self.running_task and not self.confirming:
            threading.Thread(target=lambda: self.speak_text(msg), daemon=True).start()
        self.root.after(4500, self._restore_idle_status)

    def advisor_loop(self):
        while True:
            time.sleep(15)
            if not self.settings.get("advisor_enabled", True):
                continue
            if not self.listening or self.running_task or self.confirming or self.is_speaking.is_set():
                continue
            interval_sec = max(60, int(self.settings.get("advisor_idle_minutes", 5)) * 60)
            sys_idle = get_system_idle_seconds()
            cmd_idle = time.time() - self.last_interaction
            since_last = time.time() - self.last_advisor_ts
            if max(sys_idle, cmd_idle) >= interval_sec and since_last >= interval_sec:
                self.root.after(0, self.trigger_advisor_checkin)

    def run(self):
        self.root.mainloop()


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "--run-agent":
        run_agent_worker_cli(sys.argv[2], sys.argv[3])
    else:
        JarvisDesktopApp().run()
`;



