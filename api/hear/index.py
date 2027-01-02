"""أذن رفيق: POST صوت خام (PCM16، 16 ألف، قناة واحدة، حتى 30 ثانية) مع رمز دخول نَيْسَب، والجواب {"t": "..."}.
الصوت يُحوَّل ثم يُنسى: لا ملف ولا سجل. النموذج: Omnilingual ASR من Meta، يفهم الفصحى واللهجات."""
import json, os, time, threading, urllib.request
from http.server import BaseHTTPRequestHandler
import numpy as np
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "m")
SB = "https://dyklkyllobqmrxocofmr.supabase.co"
_lock, _rec, _ok, _hits = threading.Lock(), None, {}, {}
def load():
    global _rec
    with _lock:
        if not _rec:
            import sherpa_onnx as s
            _rec = s.OfflineRecognizer.from_omnilingual_asr_ctc(model=os.path.join(M, "model.int8.onnx"), tokens=os.path.join(M, "tokens.txt"), num_threads=max(1, min(4, os.cpu_count() or 1)))
def hear(pcm):
    load(); a = np.frombuffer(pcm, dtype="<i2").astype(np.float32) / 32768; pk = float(np.max(np.abs(a))) if len(a) else 0
    if pk < .01 or len(a) < 4800: return ""
    s = _rec.create_stream(); s.accept_waveform(16000, a * min(12, .8 / pk)); _rec.decode_stream(s); return s.result.text.strip()
def who(auth, key):
    now = time.time(); h = hash(auth); v = _ok.get(h)
    if v and v[1] > now: return v[0]
    if not auth.startswith("Bearer ") or not key: return None
    try:
        with urllib.request.urlopen(urllib.request.Request(SB + "/auth/v1/user", headers={"authorization": auth, "apikey": key}), timeout=5) as r: u = json.load(r)["id"]
    except Exception: return None
    if len(_ok) > 500: _ok.clear()
    _ok[h] = (u, now + 300); return u
def many(u, n=30):
    now = time.time(); q = [x for x in _hits.get(u, []) if x > now - 60]; q.append(now); _hits[u] = q; return len(q) > n
class handler(BaseHTTPRequestHandler):
    def _out(self, c, b=b""):
        self.send_response(c); self.send_header("content-type", "application/json"); self.send_header("cache-control", "no-store"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass
    def do_GET(self):
        load(); self._out(204)
    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        if n > 980000: return self._out(413)
        u = who(self.headers.get("authorization") or "", self.headers.get("apikey") or ""); b = self.rfile.read(n)
        if not u: return self._out(401)
        if many(u): return self._out(429)
        self._out(200, json.dumps({"t": hear(b[:len(b) // 2 * 2])}, ensure_ascii=False).encode())
