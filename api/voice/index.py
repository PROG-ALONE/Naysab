"""صوت رفيق: يشكّل الكلام ثم ينطقه. POST {t, lang, fast} مع رمز دخول نَيْسَب، والجواب mp3.
لا يُحفظ النص ولا الصوت ولا يُسجَّل. النماذج: Supertonic 3 (المتحدث 4) وCATT للتشكيل."""
import json, os, re, sys, time, threading, urllib.request
from http.server import BaseHTTPRequestHandler
import numpy as np
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "m")
SB, KEY = "https://dyklkyllobqmrxocofmr.supabase.co", os.environ.get("NAYSAB_ANON", "")
L = ["<P>", "<B>", "<E>"] + list(" $&'*<>ADEHSTYZbdfghjklmnpqrstvwxyz|}")
U = dict(zip("'|><&}AbptvjHxd*rzs$SDTZEgfqklmnhwYy", "ءآأإؤئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي"))
ID = {U.get(c, c): i for i, c in enumerate(L)}
F, N_, K, A, D, I, O, S = "\u064b", "\u064c", "\u064d", "\u064e", "\u064f", "\u0650", "\u0652", "\u0651"
TAG = ["", "", "", "", S + D, S + N_, S + A, S + F, S + I, S + K, F, K, N_, A, I, O, D, S]
HAR = "\u064b-\u0652\u0670"
# كلمات التطبيق التي يخطئ فيها التشكيل الآلي
FIX = {"نيسب": "نَيْسَب", "رفيق": "رَفِيق", "صرح": "صَرْح", "الشفع": "الشَّفْع", "الوتر": "الوِتْر", "الضحى": "الضُّحَى", "هجري": "هِجْرِيّ", "باجر": "باجِر", "أولا": "أَوَّلاً", "أولاً": "أَوَّلاً", "شنو": "شِنُو", "اليوم": "اليَوْم", "مهام": "مَهامّ", "الله": "اللَّه", "لله": "لِلَّه"}
_lock, _tts, _enc, _dec = threading.Lock(), None, None, None
def load():
    global _tts, _enc, _dec
    with _lock:
        if _tts: return
        import sherpa_onnx as s, onnxruntime as o
        p = lambda n: os.path.join(M, n)
        so = o.SessionOptions(); so.intra_op_num_threads = 1
        _enc, _dec = (o.InferenceSession(p(n), so, providers=["CPUExecutionProvider"]) for n in ("encoder.onnx", "decoder.onnx"))
        _tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=p("duration_predictor.int8.onnx"), text_encoder=p("text_encoder.int8.onnx"), vector_estimator=p("vector_estimator.int8.onnx"), vocoder=p("vocoder.int8.onnx"), tts_json=p("tts.json"), unicode_indexer=p("unicode_indexer.bin"), voice_style=p("voice.bin")), num_threads=max(1, min(4, os.cpu_count() or 1)))))
def _marks(seg):
    x = np.array([[ID[c] for c in seg]], dtype=np.int64)
    y = np.argmax(_dec.run(None, {_dec.get_inputs()[0].name: _enc.run(None, {"src": x, "src_mask": np.ones((1, 1, x.shape[1], x.shape[1]), dtype=bool)})[0]})[0], -1)[0]
    return "".join(c + ("" if c == " " else TAG[int(t)] if int(t) < len(TAG) else "") for c, t in zip(seg, y))
def shape(t):
    """يشكّل ما لم يُشكَّل، ويقف على آخر الجملة بالسكون كما ينطق الناس"""
    out = []
    for seg in re.split(r"([^\u0621-\u063a\u0641-\u0652\u0670 ]+)", t):
        if not re.search(r"[\u0621-\u064a]", seg): out.append(seg); continue
        if len(re.findall("[" + HAR + "]", seg)) < len(re.findall(r"[\u0621-\u064a]", seg)) * .3:
            raw = seg.split(); bare = re.sub("[" + HAR + "]", "", seg); core = " ".join(bare.split()); done = _marks(core).split(" ") if core else []
            done = [r if re.search("[" + HAR + "]", r) else FIX.get(w, d) for r, w, d in zip(raw, core.split(" "), done)]
            # «مِنْ ال» تُوصل بالفتح، وساكن يليه «ال» يُكسر
            for i in range(len(done) - 1):
                if done[i + 1].startswith("ال"): done[i] = "مِنَ" if done[i] in ("مِنْ",) else re.sub(O + "$", I, done[i])
            seg = (" " if seg[0] == " " else "") + " ".join(done) + (" " if seg[-1] == " " else "")
        end = seg.rstrip(); tail = seg[len(end):]
        end = re.sub("ا" + F + "$|" + F + "ا$", "ا", end); end = re.sub("[" + N_ + K + A + D + I + O + "]+$", "", end)
        out.append(end + tail)
    return "".join(out)
def mp3(a, sr):
    import lameenc
    i = np.flatnonzero(np.abs(a) > .004)
    if len(i): a = a[max(0, i[0] - sr // 50): i[-1] + sr // 12]
    pk = float(np.max(np.abs(a))) or 1; rms = float(np.sqrt(np.mean(a * a))) or 1; a = a * min(.92 / pk, .11 / rms)
    n = min(len(a) // 4, sr // 80); r = np.linspace(0, 1, n, dtype=np.float32); a[:n] *= r; a[-n:] *= r[::-1]
    e = lameenc.Encoder(); e.set_bit_rate(64); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(5); e.silence()
    return bytes(e.encode((a * 32767).astype("<i2").tobytes()) + e.flush())
def speak(t, lang="ar", steps=8, speed=1.0):
    import sherpa_onnx as s
    load(); t = shape(t) if lang == "ar" else t
    g = s.GenerationConfig(); g.sid = 4; g.num_steps = steps; g.speed = speed; g.extra["lang"] = lang
    a = _tts.generate(t, g); return mp3(np.array(a.samples, dtype=np.float32), a.sample_rate)
_ok, _hits = {}, {}
def who(auth, key):
    """صاحب الرمز من خادم الدخول نفسه، ويُتذكر خمس دقائق"""
    now = time.time(); h = hash(auth); v = _ok.get(h)
    if v and v[1] > now: return v[0]
    if not auth.startswith("Bearer ") or not key: return None
    try:
        with urllib.request.urlopen(urllib.request.Request(SB + "/auth/v1/user", headers={"authorization": auth, "apikey": key}), timeout=5) as r: u = json.load(r)["id"]
    except Exception: return None
    if len(_ok) > 500: _ok.clear()
    _ok[h] = (u, now + 300); return u
def many(u, n=40):
    now = time.time(); q = [x for x in _hits.get(u, []) if x > now - 60]; q.append(now); _hits[u] = q; return len(q) > n
class handler(BaseHTTPRequestHandler):
    def _out(self, c, b=b"", ty="text/plain"):
        self.send_response(c); self.send_header("content-type", ty); self.send_header("cache-control", "no-store"); self.send_header("content-length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self, *a): pass
    def do_GET(self):
        load(); self._out(204)
    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        if n > 4000: return self._out(413)
        try: b = json.loads(self.rfile.read(n)); t = str(b["t"]).strip()[:320]; lang = "en" if b.get("lang") == "en" else "ar"
        except Exception: return self._out(400)
        u = who(self.headers.get("authorization") or "", self.headers.get("apikey") or KEY)
        if not u: return self._out(401)
        if many(u): return self._out(429)
        if not t: return self._out(400)
        self._out(200, speak(t, lang, 6 if b.get("fast") else 8), "audio/mpeg")
