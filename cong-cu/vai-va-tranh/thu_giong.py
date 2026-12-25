#!/usr/bin/env python3
"""Thu các câu trong thu-giong.json bằng Gemini TTS, đúng giọng từng vai. Khoá CHỈ lấy từ biến môi trường GEMINI_API_KEY.
python3 thu_giong.py            → chạy khô: in danh sách, số ký tự, ước tính tiền, không gọi mạng
GEMINI_API_KEY=… python3 thu_giong.py --thu <thư mục thô> [số bản mỗi câu, mặc định 1]
Bài học 24/12: mọi tệp Gemini TTS có ~0,16 s ồn ở cuối → tìm và cắt trước khi cân âm; cân -16,5 LUFS; mp3 mono 24 kHz 128k."""
import os, sys, json, base64, urllib.request, urllib.error, subprocess, time, re
import numpy as np
from scipy.signal import resample_poly
DAY = os.path.dirname(os.path.abspath(__file__)); KHO = os.path.join(DAY, '..', '..'); DS = json.load(open(DAY + '/thu-giong.json')); MO = 'gemini-3.8-flash-tts'
def goi(chu, giong):
    b = json.dumps({'contents': [{'parts': [{'text': chu}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': giong}}}}}).encode()
    r = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MO}:generateContent', b, {'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
    j = json.load(urllib.request.urlopen(r, timeout=90)); p = j['candidates'][0]['content']['parts'][0]['inlineData']; return np.frombuffer(base64.b64decode(p['data']), '<i2').astype(np.float32) / 32768, j.get('usageMetadata', {})
def sach(a, nang, SR=24000):
    """bỏ đuôi ồn, cắt lặng, nâng tông như web (×nang bằng cách đổi tốc độ mẫu), mờ dần"""
    w = SR // 200; e = np.array([np.sqrt(np.mean(a[i:i + w] ** 2)) for i in range(0, len(a) - w, w)]); db = 20 * np.log10(e + 1e-9)
    on = np.where(db > -42)[0]; cuoi = on[-1]; k = cuoi                      # khối cuối cùng có tiếng
    while k > 0 and db[k - 1] > -30: k -= 1
    dai = (cuoi - k + 1) * .005; cat = None
    if .10 <= dai <= .20 and k > 5 and cuoi > len(e) - 12: cat = k            # khối ồn 0,16 s dính sát cuối tệp
    if cat is None and cuoi > len(e) - 12: cat = max(0, len(e) - int(.166 / .005))
    if cat: a = a[:max(0, cat * w - int(.006 * SR))]; db = db[:cat]; on = np.where(db > -42)[0]
    a = a[max(0, on[0] * w - int(.05 * SR)):(on[-1] + 1) * w + int(.05 * SR)].copy()
    if nang != 1: a = resample_poly(a, 100, int(round(100 * nang))).astype(np.float32)
    h = min(int(.03 * SR), len(a)); a[-h:] *= np.linspace(1, 0, h); return np.r_[a, np.zeros(int(.04 * SR), np.float32)], cat is not None
def ghi(a, ra):
    os.makedirs(os.path.dirname(ra), exist_ok=True); W = ['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-']
    t = subprocess.run(W + ['-af', 'apad=pad_dur=3,ebur128=peak=sample', '-f', 'null', '-'], input=a.astype('<f4').tobytes(), capture_output=True).stderr.decode(); I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', t)[-1]); g = -16.5 - I; dinh = 20 * np.log10(abs(a).max() + 1e-9)
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + W[3:] + ['-af', f'volume={g:.2f}dB,alimiter=limit=0.84:level=disabled:attack=2:release=40', '-b:a', '128k', ra], input=a.astype('<f4').tobytes(), check=True); return round(I + g, 1)
if __name__ == '__main__':
    kt = sum(len(x['cau']) for x in DS); print(len(DS), 'câu,', kt, 'ký tự; theo sổ chi cũ ≈ 0,0033 USD mỗi câu →', round(len(DS) * .0033, 3), 'USD mỗi lượt')
    if '--thu' not in sys.argv:
        for x in DS: print(' ', x['vai'], x['giong'], x['nang'], x['cau'], '→', x['tep'])
        sys.exit()
    THO = sys.argv[sys.argv.index('--thu') + 1]; os.makedirs(THO, exist_ok=True); n = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 1; tong = 0
    for x in DS:
        for b in range(n):
            f = f"{THO}/{os.path.basename(x['tep'])[:-4]}.{b}.npy"
            if os.path.exists(f): continue                                    # đã thu thì không gọi lại, không tốn thêm
            for lan in range(3):
                try: a, u = goi(x['cau'], x['giong']); break
                except urllib.error.HTTPError as e:
                    t = e.read().decode()[:300]; print('LỖI', e.code, t)
                    if e.code in (400, 401, 402, 403, 404): sys.exit('dừng, không thử lại')
                    time.sleep(8 * (lan + 1))
            else: sys.exit('dừng sau 3 lần')
            np.save(f, a); tong += u.get('candidatesTokenCount', 0); print(x['cau'], x['vai'], b, round(len(a) / 24000, 2), 's', u.get('candidatesTokenCount'), flush=True); time.sleep(1)
    print('token âm thanh', tong)
