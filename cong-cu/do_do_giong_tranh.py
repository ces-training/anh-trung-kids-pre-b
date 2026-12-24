#!/usr/bin/env python3
"""Đo độ giống nhau giữa các tranh cảnh (Reader f*.webp và Big book p*.webp) rồi ghi data/sim.js.

Web dùng bảng này để KHÔNG xếp hai tranh gần như cùng một cảnh vào cùng một lượt chọn
(tester 24/12: ba tranh «Hello, friend / girl / boy» đều là hai bé đứng vẫy tay nhau).

Cách đo: thu nhỏ mỗi tranh 32x32 màu, lấy trung bình độ lệch tuyệt đối giữa hai tranh (0 = y hệt).
Các cặp lệch dưới NGUONG mới được ghi (đơn vị nghìn). Cặp không có trong bảng coi là khác hẳn.
Chạy lại mỗi khi vẽ lại hoặc thêm tranh:  python3 cong-cu/do_do_giong_tranh.py
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

NGUONG = 0.10
GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MEDIA = os.path.join(GOC, 'media') + os.sep

files = sorted(glob.glob(MEDIA + 'pre-b/u*/rd/f*.webp') + glob.glob(MEDIA + 'pre-b/u*/bb/p*.webp'))
keys = [f[len(MEDIA):].replace(os.sep, '/') for f in files]
if not files:
    sys.exit('không thấy tranh trong ' + MEDIA)

def dac_trung(f):
    im = Image.open(f).convert('RGB').resize((32, 32), Image.BILINEAR)
    return (np.asarray(im, dtype=np.float32) / 255.0).reshape(-1)

F = np.stack([dac_trung(f) for f in files])
sim = {}
n = 0
for i in range(len(keys)):
    d = np.abs(F[i + 1:] - F[i]).mean(axis=1)
    for off, v in enumerate(d):
        if v < NGUONG:
            j = i + 1 + off
            a, b = sorted((keys[i], keys[j]))
            sim.setdefault(a, {})[b] = int(round(float(v) * 1000))
            n += 1
out = os.path.join(GOC, 'data', 'sim.js')
with open(out, 'w', encoding='utf-8') as fh:
    fh.write('/* Sinh tự động bởi cong-cu/do_do_giong_tranh.py: các cặp tranh cảnh gần giống nhau (nghìn, càng nhỏ càng giống). Không sửa tay. */\n')
    fh.write('window.PBD = window.PBD || {}; window.PBD.sim = ' + json.dumps(sim, sort_keys=True, separators=(',', ':')) + ';\n')
print('tranh:', len(keys), '· cặp giống nhau (<%.2f):' % NGUONG, n, '→', out)
