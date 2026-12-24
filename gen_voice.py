#!/usr/bin/env python3
"""Feza Meyve Şöleni – anlatıcı cümlelerini kaydeder → sesler/anlatici.js (mp3, base64; file:// altında da çalışır).

YÖNTEM: bilgisayarda çalışan açık model; hiçbir metin internete gitmez. Ses, Dinozor Vadisi'ndeki anlatıcının AYNISIDIR.
  Model : openbmb/VoxCPM2 (Apache-2.0)
  Ses   : sesler/.anlatici_ornek.flac — gerçek kimseye ait değil; modele yazılı tarifle ("sıcak, doğal, genç kadın sesi") ürettirildi.
  Seçim : her cümle en çok DENEME kez üretilir; Whisper (openai/whisper-large-v3) geri yazar, harfi harfine tutmayan elenir;
          kalanlardan doğallık puanı (DistillMOS), hızı ve perdesi en iyi olan alınır. Hiçbiri tutmazsa cümle KAYDEDİLMEZ, uyarı çıkar.
  Son   : baş/son sessizliği kırpılır, -17 LUFS, tepe en çok -1,5 dB, 24 kHz mono 48k mp3.

Çalıştır:  python gen_voice.py                    yalnız yeni/değişen cümleler
           python gen_voice.py --liste            listele (YENİ = henüz kaydedilmemiş)
           python gen_voice.py --yalniz=seri1,dev1   bunları yeniden kaydet
           python gen_voice.py --denetle          paketteki SON kayıtları ölç ve Whisper ile yeniden yazdır
Modeller ve Python ortamı (yalnız okunur): DINO_SES ortam değişkeni, yoksa <kullanıcı>/dino-atolye/ses_tts (kurulumu Dinozor Vadisi/gen_voice.py başında).
Denemelerin yazıldığı yer: MEYVE_SES, yoksa <kullanıcı>/meyve-atolye/ses/ham
Kural: "Aa", "Oo" gibi kısaltmaya benzeyen sözcük, İngilizce sözcük, bıçak/ninja sözcüğü ve azarlama yok."""
import base64, json, os, re, subprocess, sys
sys.dont_write_bytecode = True
try: sys.stdout.reconfigure(encoding="utf-8")
except Exception: pass

SOZ = {
    "menu1": "Hoş geldin Feza! Yavru dinozorlar çok acıkmış.",
    "basla1": "Haydi Feza, meyveleri keselim!",
    "basla2": "Meyveler geliyor, hazır mısın?",
    "ipucu1": "Parmağını meyvelerin üstünden kaydır!",
    "ipucu2": "Meyvelerin üstüne kocaman bir çizgi çiz!",
    "yedi1": "Dinozor bu dilime bayıldı!",
    "yedi2": "Nefis! Bir dilim daha istiyor.",
    "yedi3": "Bak, yanakları meyveyle doldu!",
    "yedi4": "Afiyet olsun minik dinozor!",
    "yedi5": "Çok mutlu oldular, bak nasıl zıplıyorlar!",
    "karpuz": "Sulu sulu, kocaman bir karpuz!",
    "portakal": "Mis gibi portakal koktu!",
    "cilek": "Çilekler ne kadar tatlı!",
    "muz": "Yumuşacık bir muz!",
    "seri1": "Vay canına, hepsini birden kestin!",
    "seri2": "Tek çizgide bir sürü meyve!",
    "seri3": "İşte bu! Hepsi birden!",
    "gok1": "Bak, gökkuşağı boyanıyor!",
    "gok2": "Gökkuşağına yeni bir renk geldi!",
    "gok3": "Çok az kaldı, gökkuşağı tamamlanıyor!",
    "yildiz": "Bak, bu gökkuşağı meyvesi! Yakaladın!",
    "dev1": "Kocaman bir meyve geliyor! Hadi, durmadan kes!",
    "dev2": "Devam et, çok az kaldı!",
    "devbitti": "Meyve yağmuru başladı!",
    "kutlama1": "Harikasın Feza! Bütün dinozorlar doydu!",
    "kutlama2": "Ne güzel bir meyve şöleni oldu!",
    "son1": "Çok eğlendik! Bir daha oynayalım mı?",
    "ovgu1": "Aferin Feza!",
    "ovgu2": "Ne güzel kestin!",
    "ovgu3": "Bravo Feza, çok iyi gidiyorsun!",
    # --- dinozorun canı meyve çekiyor: ist_<meyve>
    "ist_karpuz": "Bak, canı karpuz çekmiş!",
    "ist_portakal": "Şimdi portakal istiyor!",
    "ist_elma": "Bir dilim elma istiyor!",
    "ist_kivi": "Canı kivi çekmiş!",
    "ist_armut": "Armut istiyor, sulu bir armut!",
    "ist_seftali": "Canı tatlı bir şeftali çekmiş!",
    "ist_uzum": "Üzüm istiyor, hadi üzüm bulalım!",
    "ist_cilek": "Canı çilek çekmiş!",
    "ist_muz": "Muz istiyor, muzu yakala!",
    "ist_ananas": "Canı kocaman bir ananas çekmiş!",
    "ist_hindistan": "Hindistan cevizi istiyor!",
    "ist_mango": "Bir dilim mango istiyor!",
    "ist_nar": "Kıpkırmızı bir nar istiyor!",
    "ist_ahududu": "Canı ahududu çekmiş!",
    "ist_ejder": "Ejder meyvesi istiyor, pembe olanı!",
    "ist_incir": "Canı tatlı bir incir çekmiş!",
    "oldu1": "Tam istediği meyve!",
    "oldu2": "Yaşasın, istediği oldu!",
    "oldu3": "Bak, sevinçten dans ediyor!",
    "oldu4": "İşte bunu istiyordu!",
    # --- sürprizli meyveler
    "buz1": "Buz kırıldı! Bak, her şey yavaşladı!",
    "buz2": "Şimdi meyveler ağır ağır uçuyor!",
    "balon1": "Balon uçtu gitti!",
    "balon2": "Güle güle balon!",
    "miknatis1": "Mıknatıs bütün meyveleri topluyor!",
    "miknatis2": "Meyveler bir araya geldi, hepsini kes!",
    # --- yerler
    "yer_kir": "Çiçekli kırlara geldik!",
    "yer_kumsal": "Kumsala geldik! Deniz ne güzel!",
    "yer_kar": "Karlı dağlara geldik! Her yer bembeyaz!",
    "yer_gece": "Gece oldu! Bak, yıldızlar parlıyor!",
    # --- yumurta
    "yumurta1": "Bak, kocaman bir yumurta! Hadi, dokun ona!",
    "yumurta2": "Yumurta çatlıyor!",
    "yumurta3": "Birazcık daha! Acaba içinde kim var?",
    "yumurta4": "Yumurta açılıyor!",
    "yavru_anki": "Merhaba ankilozor! Kuyruğu top gibi!",
    "yavru_para": "Merhaba parazorolof! Ne güzel bir ibiği var!",
    "yavru_paki": "Merhaba pakisefalo! Kocaman yuvarlak bir kafası var!",
    "yavru_igu": "Merhaba iguanodon! Baş parmağı hep havada!",
    # --- seçim ekranları
    "sofra1": "Bugün sofraya kimler otursun?",
    "harita1": "Bugün nereye gidelim? Sen seç!",
    "yeni1": "Yeni arkadaşımızı da sofraya çağıralım mı?",
}
AD = {"yavru_anki": "ankilozor", "yavru_para": "parazorolof", "yavru_paki": "pakisefalo", "yavru_igu": "iguanodon"}   # Whisper'ın bilmediği adlar: cümlenin gerisi harfi harfine, ad ses olarak yakın olmalı
OKUNUS = [(r"\bFeza\b", "Fezâ")]   # uzatma işareti olmazsa model "Feyza" okuyor
ROOT = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(ROOT, "sesler"); PAKET = os.path.join(OUT, "anlatici.js")
EV = os.path.expanduser("~"); ATOLYE = os.environ.get("DINO_SES") or os.path.join(EV, "dino-atolye", "ses_tts")
HAM = os.environ.get("MEYVE_SES") or os.path.join(EV, "meyve-atolye", "ses", "ham")
ORNEK = os.path.join(OUT, ".anlatici_ornek.flac")
ORNEK_METIN = "Merhaba! Bugün seninle birlikte kocaman bir ormana gidiyoruz. Bak bakalım, orada kimler varmış? Hadi, elimi tut, hiç korkma!"
DENEME, YETER, ESIK, LUFS = 12, 3, 3.5, -17.0   # puan hızlı okumayı ağır cezalandırır: 5 yaş için hece/sn 5,5 civarı


def okunus(t):
    for a, b in OKUNUS: t = re.sub(a, b, t)
    return t
def harfler(s):
    s = s.replace("I", "ı").replace("İ", "i").lower().replace("â", "a").replace("î", "i").replace("haydi", "hadi")
    return re.sub(r"[^a-zçğıöşü]", "", s)
def tutar(t, k):
    a, b, ad = harfler(t), harfler(SOZ[k]), AD.get(k)
    if a == b or not ad: return a == b
    i = b.index(ad); on, son = b[:i], b[i + len(ad):]
    if not (a.startswith(on) and a.endswith(son)): return False
    import difflib
    ses = lambda x: x.replace("ph", "f").replace("ğ", "g").replace("ı", "i").replace("ü", "u").replace("ö", "o").replace("ç", "c").replace("ş", "s")
    return difflib.SequenceMatcher(None, ses(a[len(on):len(a) - len(son)]), ses(ad)).ratio() >= .84
def oku():
    try: s = open(PAKET, encoding="utf-8").read(); return json.loads(s[s.index("{"):s.rindex("}") + 1])
    except Exception: return {}
def yaz(P):
    with open(PAKET + ".yeni", "w", encoding="utf-8", newline="\n") as f:
        f.write("/* gen_voice.py yazar; elle değiştirme. Anlatıcı cümleleri: b mp3 (base64), s süre (sn), m metin. */\nwindow.SES_ANLATICI = {\n")
        f.write(",\n".join(f'"{k}": ' + json.dumps(P[k], ensure_ascii=False) for k in SOZ if k in P)); f.write("\n};\n")
    os.replace(PAKET + ".yeni", PAKET)
def ff():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()
def kes(x, sr, esik=-42, bas=0.04, son=0.12):
    import numpy as np
    n = int(sr * 0.01); e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2) + 1e-12) for i in range(0, len(x) - n, n)])
    s = np.where(20 * np.log10(e / (e.max() + 1e-9) + 1e-9) > esik)[0]
    return x[max(0, int((s[0] * 0.01 - bas) * sr)):min(len(x), int(((s[-1] + 1) * 0.01 + son) * sr))].copy()
def olc_lufs(x, sr):
    import numpy as np, pyloudnorm as pyln
    return float(pyln.Meter(sr, block_size=0.4).integrated_loudness(np.pad(x, int(sr * 0.25))))
def duzey(x, sr):
    import numpy as np
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    x = x - x.mean(); lim, n = 10 ** (-1.5 / 20), int(sr * 0.005) | 1
    for _ in range(4):
        x = x * 10 ** ((LUFS - olc_lufs(x, sr)) / 20); x = x * uniform_filter1d(minimum_filter1d(np.minimum(1, lim / np.maximum(np.abs(x), 1e-9)), 2 * n + 1), n)
    a, b = int(sr * 0.008), int(sr * 0.05); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
def mp3(wav, k):
    import librosa, soundfile as sf
    x, sr = librosa.load(wav, sr=48000, mono=True); x = duzey(kes(x, sr), sr); ara, h = os.path.join(HAM, k + ".ara.wav"), os.path.join(HAM, k + ".mp3")
    sf.write(ara, x, sr); subprocess.run([ff(), "-y", "-loglevel", "error", "-i", ara, "-ar", "24000", "-ac", "1", "-b:a", "48k", h], check=True)
    return {"b": base64.b64encode(open(h, "rb").read()).decode(), "s": round(len(x) / sr, 2), "m": SOZ[k]}


class Kulak:
    """geri yazma + doğallık + perde"""
    def __init__(s):
        os.environ["TORCH_FORCE_WEIGHTS_ONLY_LOAD"] = "1"
        import torch, distillmos
        from transformers import WhisperForConditionalGeneration, WhisperProcessor
        y = os.path.join(ATOLYE, "m", "whisper"); s.pr = WhisperProcessor.from_pretrained(y)
        s.wh = WhisperForConditionalGeneration.from_pretrained(y, dtype=torch.float16, use_safetensors=True).to("cuda").eval(); s.mos = distillmos.ConvTransformerSQAModel().eval().cuda(); s.torch = torch
    def dinle(s, x, metin):
        """x: 16 kHz; döner: (yazılan, mos, hız, perde, puan)"""
        import librosa, numpy as np
        T = s.torch
        with T.no_grad():
            f = s.pr(x, sampling_rate=16000, return_tensors="pt").input_features.to("cuda", T.float16)
            t = s.pr.batch_decode(s.wh.generate(f, language="tr", task="transcribe", max_new_tokens=100), skip_special_tokens=True)[0].strip(); d = float(s.mos(T.tensor(x, dtype=T.float32)[None].cuda())[0])
        hiz = len(re.findall("[aeıioöuü]", harfler(metin))) / max(0.2, len(x) / 16000 - 0.16)
        f0 = librosa.pyin(x.astype(np.float64), fmin=110, fmax=550, sr=16000)[0]; f0 = float(np.nanmedian(f0)) if np.isfinite(f0).any() else 110.0
        return t, d, hiz, f0, d - 0.9 * max(0, hiz - 5.4) - 0.15 * max(0, abs(12 * np.log2(f0 / 240)) - 2)


def kaydet(L):
    import librosa, soundfile as sf, torch
    from voxcpm import VoxCPM
    os.makedirs(HAM, exist_ok=True); ornek = os.path.join(HAM, "ornek.wav"); x, sr = sf.read(ORNEK); sf.write(ornek, x, sr)
    o = Kulak(); m = VoxCPM.from_pretrained(os.path.join(ATOLYE, "m", "voxcpm2"), load_denoiser=False, optimize=False); kotu = []
    for k in L:
        R = []
        for i in range(DENEME):
            wav = os.path.join(HAM, f"{k}-{i:02d}.wav"); torch.manual_seed(2000 + 37 * i + len(k))
            w = m.generate(text=okunus(SOZ[k]), cfg_value=(2.0, 1.7, 2.3)[i % 3], inference_timesteps=(10, 14)[i % 2], reference_wav_path=ornek, prompt_wav_path=ornek, prompt_text=ORNEK_METIN)
            sf.write(wav, w, m.tts_model.sample_rate); x, sr = librosa.load(wav, sr=16000); t, d, hiz, f0, p = o.dinle(kes(x, sr), SOZ[k]); R.append((tutar(t, k), p, wav, t))
            print(f"   {k}-{i:02d} {'+' if R[-1][0] else '-'} puan {p:.2f} mos {d:.2f} hız {hiz:.1f} perde {f0:.0f}  {t}", flush=True)
            if sum(r[0] and r[1] > ESIK for r in R) >= YETER: break
        R.sort(key=lambda r: (r[0], r[1]), reverse=True)
        if R[0][0]: P = oku(); P[k] = mp3(R[0][2], k); yaz(P); print("TAMAM", k, os.path.basename(R[0][2]), P[k]["s"], flush=True)
        else: kotu.append(k); print("TUTMADI", k, flush=True)
    return kotu
def denetle():
    import librosa, numpy as np
    P = oku(); o = Kulak(); tam = 0
    for k, q in P.items():
        h = os.path.join(HAM, "_d.mp3"); open(h, "wb").write(base64.b64decode(q["b"])); x, sr = librosa.load(h, sr=None); t, d, hiz, f0, p = o.dinle(librosa.resample(x, orig_sr=sr, target_sr=16000), SOZ[k]); ok = tutar(t, k); tam += ok
        a = np.abs(x); s = np.where(a > 0.01)[0]
        print(f"{'OK  ' if ok else 'FARK'} {k:14} {len(x) / sr:.2f} sn  {olc_lufs(x, sr):6.1f} LUFS  tepe {20 * np.log10(a.max()):5.1f} dB  baş {s[0] / sr * 1000:3.0f} ms son {(len(x) - s[-1]) / sr * 1000:3.0f} ms  mos {d:.2f} hız {hiz:.1f} perde {f0:.0f}  {t}", flush=True)
    print(f"{tam}/{len(P)} harfi harfine; eksik: {[k for k in SOZ if k not in P]}")


if __name__ == "__main__":
    A = sys.argv[1:]; P = oku(); L = [k for k in SOZ if P.get(k, {}).get("m") != SOZ[k]]
    if "--liste" in A:
        for k, v in SOZ.items(): print("YENİ" if k in L else "    ", f"{k:14} {v}")
        sys.exit()
    py = os.path.join(ATOLYE, "ortam", *(("Scripts", "python.exe") if os.name == "nt" else ("bin", "python")))
    if os.path.exists(py) and os.path.normcase(sys.prefix) != os.path.normcase(os.path.join(ATOLYE, "ortam")):
        sys.exit(subprocess.run([py, "-B", os.path.abspath(__file__), *A], env={**os.environ, "PYTHONUTF8": "1", "HF_HUB_OFFLINE": "1"}).returncode)
    if "--denetle" in A: denetle(); sys.exit()
    for a in A:
        if a.startswith("--yalniz="): L = [k for k in a[9:].split(",") if k in SOZ]
    if "--paketle" in A: L = []
    k = kaydet(L) if L else []; yaz(oku())
    print("DİKKAT, doğru okunmadı, kaydedilmedi:" if k else "tamam", *k)
