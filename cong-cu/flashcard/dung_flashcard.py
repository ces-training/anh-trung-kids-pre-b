#!/usr/bin/env python3
"""Dựng flashcard Pre B cho cô giáo: mỗi unit một file PDF A4 ngang, in 2 mặt.

Trang lẻ = mặt trước (tranh hành động của từ), trang chẵn = mặt sau (chữ Anh thật to).
Mỗi từ lõi một thẻ, theo thứ tự trong data/<unit>.js. Unit 11 không có data riêng
(trang đứng riêng ở real/) nên liệt kê tay ở U11_TU bên dưới, đúng thứ tự trên web.

Dùng:  python3 cong-cu/flashcard/dung_flashcard.py [--ra THU_MUC] [--unit U4 ...]
Cần: Python 3, Playwright (Chromium). Không gọi API, không tốn tiền.
In: chọn khổ A4, nằm ngang, 2 mặt, "lật theo cạnh ngắn" (flip on short edge).
"""
import argparse, base64, html, json, os, sys

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))

# thứ tự file và nhãn; (mã, tên file data, nhãn in trên thẻ, màu khung)
UNITS = [
    ('O',   'o',   'Pre B · Welcome',  '#e0524a'),
    ('U1',  'u1',  'Pre B · Unit 1',   '#e8833a'),
    ('U2',  'u2',  'Pre B · Unit 2',   '#d9a21b'),
    ('U3',  'u3',  'Pre B · Unit 3',   '#8fae2a'),
    ('U4',  'u4',  'Pre B · Unit 4',   '#3f9d5a'),
    ('U5',  'u5',  'Pre B · Unit 5',   '#1fa190'),
    ('U6',  'u6',  'Pre B · Unit 6',   '#2f9bc4'),
    ('U7',  'u7',  'Pre B · Unit 7',   '#3f6fd1'),
    ('U8',  'u8',  'Pre B · Unit 8',   '#7a58c9'),
    ('U9',  'u9',  'Pre B · Unit 9',   '#b24fb8'),
    ('U10', 'u10', 'Pre B · Unit 10',  '#d84b8a'),
    ('U11', 'u11', 'Pre B · Unit 11',  '#c8553d'),
    ('U12', 'u12', 'Pre B · Unit 12',  '#5b6b7a'),
]
# Unit 11 (màu sắc): trang riêng ở real/, tranh ở media/pre-b/u11/act/. Thứ tự như bài trên web.
U11_TU = ['red', 'blue', 'yellow', 'green', 'pink', 'orange', 'black', 'white']


def doc_tu(ma, tep):
    """Trả về [(từ, đường dẫn tranh tuyệt đối)]."""
    if ma == 'U11':
        return [(w, os.path.join(GOC, 'media/pre-b/u11/act/%s.webp' % w)) for w in U11_TU]
    s = open(os.path.join(GOC, 'data/%s.js' % tep), encoding='utf8').read()
    i = s.index('=', s.index('PBD.units.')) + 1
    d = json.loads(s[i:].strip().rstrip(';'))
    return [(w['w'], os.path.join(GOC, 'media', w['act'])) for w in d['words']]


def b64(p, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(open(p, 'rb').read()).decode())


def anh_cat_vien(p):
    """Mở tranh, cắt dải trắng ở mép (do cắt từ lưới) rồi cắt vuông giữa; trả về data-URI webp."""
    import io
    from PIL import Image
    im = Image.open(p).convert('RGB')
    w, h = im.size
    px = im.load()
    def trang(coords):
        n = sum(1 for (x, y) in coords if min(px[x, y]) >= 249)
        return n >= 0.9 * len(coords)
    l = t = 0
    r, b = w, h
    while l < w // 6 and trang([(l, y) for y in range(0, h, 4)]): l += 1
    while t < h // 6 and trang([(x, t) for x in range(0, w, 4)]): t += 1
    while w - r < w // 6 and trang([(r - 1, y) for y in range(0, h, 4)]): r -= 1
    while h - b < h // 6 and trang([(x, b - 1) for x in range(0, w, 4)]): b -= 1
    if (l, t, r, b) != (0, 0, w, h):
        l, t, r, b = l + 2, t + 2, r - 2, b - 2
        im = im.crop((l, t, r, b))
        s = min(im.size)
        x0, y0 = (im.width - s) // 2, (im.height - s) // 2
        im = im.crop((x0, y0, x0 + s, y0 + s))
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=88)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


def co_chu(tu):
    return 230   # điểm xuất phát (pt); JS ở cuối trang thu nhỏ cho vừa 240 mm bề ngang


def dung_html(ma, nhan, mau, tu_list):
    baloo8 = b64(os.path.join(HERE, 'font/baloo-2-latin-800-normal.woff2'), 'font/woff2')
    baloo7 = b64(os.path.join(HERE, 'font/baloo-2-latin-700-normal.woff2'), 'font/woff2')
    logo = b64(os.path.join(HERE, 'anh/ces-logo.webp'), 'image/webp')
    n = len(tu_list)
    pages = []
    for k, (tu, anh) in enumerate(tu_list, 1):
        e = html.escape(tu)
        pages.append(
            '<section class="pg"><div class="khung"><img class="tranh" src="%s" alt=""><img class="logo" src="%s" alt=""></div>'
            '<div class="ch tl">%s</div><div class="ch tr">%d / %d</div></section>' % (anh_cat_vien(anh), logo, html.escape(nhan), k, n))
        pages.append(
            '<section class="pg sau"><div class="khung2"><img class="logo" src="%s" alt=""><div class="tu" style="font-size:%dpt">%s</div></div>'
            '<div class="ch bl">%s</div><div class="ch br">%d / %d</div></section>' % (logo, co_chu(tu), e, html.escape(nhan), k, n))
    return '''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Flashcard %s</title>
<style>
@font-face{font-family:'Baloo2';font-weight:800;src:url(%s) format('woff2')}
@font-face{font-family:'Baloo2';font-weight:700;src:url(%s) format('woff2')}
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:297mm;background:#fff}
.pg{position:relative;width:297mm;height:210mm;overflow:hidden;page-break-after:always;break-after:page;background:#fff}
.pg:last-child{page-break-after:auto;break-after:auto}
.khung{position:absolute;left:50.5mm;top:7mm;width:196mm;height:196mm;border:1.6mm solid %s;border-radius:7mm;overflow:hidden;background:#fff}
.tranh{width:100%%;height:100%%;display:block;object-fit:cover}
.khung .logo{position:absolute;left:3mm;top:3mm;width:27mm;height:auto;background:#fff;border-radius:3mm;padding:1.6mm 2mm}
.khung2{position:absolute;left:7mm;top:7mm;width:283mm;height:196mm;border:1.6mm solid %s;border-radius:7mm;display:flex;align-items:center;justify-content:center;background:#fff}
.khung2 .logo{position:absolute;left:5mm;top:5mm;width:27mm;height:auto}
.tu{font-family:'Baloo2',sans-serif;font-weight:800;color:#2b2118;line-height:1;text-align:center;white-space:nowrap;padding-bottom:6mm}
.ch{position:absolute;font-family:'Baloo2',sans-serif;font-weight:700;font-size:11pt;color:#8a7f73}
.tl{left:9mm;bottom:9mm}.tr{right:9mm;bottom:9mm}.bl{left:11mm;bottom:11mm}.br{right:11mm;bottom:11mm}
</style></head><body>%s<script>document.fonts.ready.then(function(){document.querySelectorAll('.tu').forEach(function(e){var pt=parseFloat(e.style.fontSize),max=240*96/25.4;while(e.scrollWidth>max&&pt>40){pt-=4;e.style.fontSize=pt+'pt';}});document.body.setAttribute('data-ok','1');});</script></body></html>''' % (ma, baloo8, baloo7, mau, mau, ''.join(pages))


def ten_file(ma, n):
    if ma == 'O':
        return 'Flashcard Pre B - Tuần mở đầu - %d thẻ - A4 ngang 2 mặt.pdf' % n
    return 'Flashcard Pre B - Unit %02d - %d thẻ - A4 ngang 2 mặt.pdf' % (int(ma[1:]), n)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ra', default=os.path.join(GOC, '_flashcard_ra'))
    ap.add_argument('--unit', nargs='*')
    a = ap.parse_args()
    os.makedirs(a.ra, exist_ok=True)
    from playwright.sync_api import sync_playwright
    kq = []
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for ma, tep, nhan, mau in UNITS:
            if a.unit and ma not in a.unit:
                continue
            tl = doc_tu(ma, tep)
            for tu, p in tl:
                if not os.path.exists(p):
                    sys.exit('Thiếu tranh: %s (%s)' % (tu, p))
            h = dung_html(ma, nhan, mau, tl)
            hp = os.path.join(a.ra, 'tmp_%s.html' % ma)
            open(hp, 'w', encoding='utf8').write(h)
            pg = br.new_page()
            pg.goto('file://' + hp)
            pg.wait_for_selector('body[data-ok="1"]', timeout=15000)
            pg.wait_for_timeout(300)
            out = os.path.join(a.ra, ten_file(ma, len(tl)))
            pg.pdf(path=out, width='297mm', height='210mm', print_background=True, prefer_css_page_size=True)
            pg.close(); os.remove(hp)
            kq.append((ma, len(tl), out))
            print(ma, len(tl), 'thẻ ->', out, '%.1f MB' % (os.path.getsize(out) / 1e6))
        br.close()
    json.dump([(m, n, o) for m, n, o in kq], open(os.path.join(a.ra, 'danh_sach.json'), 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main()
