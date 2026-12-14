#!/usr/bin/env python3
"""Dựng js/pbs-qua.js và css/pbs-qua.css cho Phòng đổi quà của web nhà Pre B.

Nguồn (CHỈ ĐỌC, không sửa): kho ces-training/anh-trung-kids-cuoc-thi-7-chang, thư mục cuoc-thi-mua-3
(qua.js, qua-choi.js, qua.css, qua-choi.css), chép sẵn vào cong-cu/qua/nguon.
Cách làm: giữ nguyên lõi game, bọc cả hai tệp trong MỘT hàm kín cùng lớp nối (ví sao nối vào số sao của web nhà,
bộ từ Pre B cho trò đố, đường dẫn tranh/tiếng) để không đụng biến toàn cục của web.
Chạy lại script này mỗi khi nguồn mẫu đổi.
"""
import re, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent      # cong-cu/qua/
SRC = HERE / 'nguon'                                # bản chép nguyên của qua.js, qua-choi.js, qua.css, qua-choi.css (kho cuộc thi, chỉ đọc)
OUT = HERE.parent.parent                            # gốc kho Pre B

qua = (SRC / 'qua.js').read_text(encoding='utf-8')
choi = (SRC / 'qua-choi.js').read_text(encoding='utf-8')


def sub1(text, old, new, label):
    if old not in text:
        sys.exit('KHÔNG TÌM THẤY: ' + label)
    return text.replace(old, new, 1)


# ---------- đường dẫn tranh và tiếng ----------
qua = sub1(qua, "const Q_IMG = '../xem-truoc/tai-nguyen/qua/';", "const Q_IMG = R_ + 'assets/qua/';", 'Q_IMG')
qua = sub1(qua, "`../xem-truoc/tai-nguyen/nhan-vat/kids_${a.c}_a.webp`", "`${Q_IMG}kids_${a.c}_a.webp`", 'avatar mặc định')
qua = sub1(qua, "img:'../xem-truoc/tai-nguyen/trang/the_gioi_seed.webp'", "img:R_+'assets/ui/the_gioi_seed.webp'", 'nền Seed')
qua = re.sub(r",\s*\n\s*canopy:\{n:'Thành phố Seedling'[^\n]*\}\};", "};", qua)
if 'the_gioi_canopy' in qua:
    sys.exit('chưa bỏ được nền canopy')
qua = qua.replace("n:'Thế giới Little Seed'", "n:'Thế giới của bé'")
qua = qua.replace('../xem-truoc/tai-nguyen/nhan-vat/kids_', '${Q_IMG}kids_')   # các chỗ còn lại trong màn Avatar
qua = qua.replace("img:`${Q_IMG}kids_${c}_a.webp`", "img:`${Q_IMG}kids_${c}_a.webp`")
# huy hiệu Rồng trùm: web nhà có 1 chặng, chỉ hiện đúng số chặng
choi = sub1(choi, "[1, 2, 3, 4, 5, 6, 7].map(n =>", "Array.from({ length: CHANG_SO }, (_, i) => i + 1).map(n =>", 'số huy hiệu')
choi = sub1(choi, "'Cuộc thi Anh – Trung – Kids · '", "'Anh – Trung – Kids · Pre B · '", 'chữ ký ảnh')
# nút "Đi học" quay về trang chủ web nhà
qua = qua.replace('href="#/g/${qGroup()}"', 'href="#/hoc"')
choi = choi.replace('href="#/g/${qGroup()}"', 'href="#/hoc"')
# khung màn: không dùng lớp .screen của web nhà
qua = qua.replace('class="screen qscr', 'class="pbq-screen qscr')
# Quà thật, Học bổng, Phiếu: chờ chị duyệt bảng giá, hiện mờ "Sắp có"
for h in ('qua-that', 'hoc-bong', 'phieu'):
    qua = sub1(qua, "hubTile({href:'#/qua/%s'," % h, "hubTile({soon:true, href:'#/qua/%s'," % h, 'tile ' + h)

choi = sub1(choi, "const QC_HELLO_ZH = '../seedling/tai-nguyen/little-seed/audio/ls_co_huou_zh_014.mp3';", "const QC_HELLO_ZH = '';", 'hello zh')
choi = sub1(choi, "if (hiN++ % 2) {", "hiN++; if (false) {", 'chào xen kẽ Anh/Trung')
n_before = choi.count('"tai-nguyen-chung/thu-cung/')
choi = choi.replace('"tai-nguyen-chung/thu-cung/', '"assets/thu-cung/')
assert n_before >= 15, n_before

# ---------- lớp nối ----------
ADAPTER = r"""
/* ===== LỚP NỐI: web nhà Pre B <-> Phòng đổi quà của CES ===== */
const R_ = window.PB_ROOT || '';
let app = null;
const PBQ_LS = 'pb_shop_p';
const P = (function () { try { const v = JSON.parse(localStorage.getItem(PBQ_LS) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } })();
function save() { try { qcMark(); localStorage.setItem(PBQ_LS, JSON.stringify(P)); } catch (e) {} }
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const KID = { id: 'pb', group: 'pb', name: 'Bé', temp: true };
const GROUPS = { pb: { name: 'Pre B' } };
const TEACHER = false, DEMO = false, STARTED = true, PER = 1;
const SCORE_API = '', ZALO_LINK = '';
const CHANG = 1, CHANG_SO = 1, CHANG_A = 0, CHANG_B = 60;
function changMoLuc() { let t = +lsGet('pb_shop_t0', 0); if (!t) { t = Date.now(); lsSet('pb_shop_t0', t); } return t; }
function myPoints() { return window.PB && PB.totalStars ? PB.totalStars() : 0; }
function doneCount() { return window.PB && PB.totalDays ? PB.totalDays() : 0; }
function isDone() { return false; }
function jAll() { return { les: doneCount(), zoom: 0 }; }
function askProfile() {}
function demoGate() {}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg) {
  const old = document.querySelector('.pbq-toast'); if (old) old.remove();
  const t = document.createElement('div'); t.className = 'toast pbq-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
}
function confetti(n) {
  if (window.PB && PB.reduced && PB.reduced()) return;
  const em = ['⭐', '🎈', '✨', '🎉', '💛'], box = document.createElement('div'); box.className = 'pbq-conf'; document.body.appendChild(box);
  for (let i = 0; i < Math.min(n || 20, 40); i++) { const s = document.createElement('span'); s.textContent = em[i % em.length];
    s.style.left = (4 + Math.random() * 92) + '%'; s.style.animationDelay = (Math.random() * .5) + 's'; s.style.fontSize = (18 + Math.random() * 16) + 'px'; box.appendChild(s); }
  setTimeout(() => box.remove(), 2600);
}
function updateStars() { if (window.PB && PB.refreshStars) PB.refreshStars(); const w = document.querySelector('.q-wallet'); if (w) w.outerHTML = qWalletHTML(); }
function bumpStars() { updateStars(); const w = document.querySelector('.q-left'); if (w) { w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); } }
let qvoice = null;
function voicePlay(src, o) {
  o = o || {};
  try { if (qvoice) { qvoice.onended = null; qvoice.pause(); } } catch (e) {}
  if (!src) { if (o.onerr) setTimeout(o.onerr, 0); return null; }
  const url = /^(https?:|data:|blob:|\.\.?\/|\/)/.test(src) ? src : R_ + src;
  let a; try { a = new Audio(url); } catch (e) { if (o.onerr) o.onerr(); return null; }
  qvoice = a; a.onended = () => { if (o.onend) o.onend(); }; a.onerror = () => { if (o.onerr) o.onerr(); };
  try { const p = a.play(); if (p && p.catch) p.catch(() => { if (o.onerr) o.onerr(); }); } catch (e) { if (o.onerr) o.onerr(); }
  return a;
}
/* Cô Hươu nói tiếng Việt: chỉ phát khi câu đó đã có bản thu; chưa có thì để im (không dùng giọng máy). */
function hdSay(t) {
  try { const s = Array.isArray(t) ? t[0] : t; const p = window.PB && PB.viPath && PB.viPath(s); if (p) voicePlay(PB.mediaUrl(p)); } catch (e) {}
}
function tone(seq) {
  if (!window.PB || !PB.tone) return; let at = 0;
  (seq || []).forEach(n => { setTimeout(() => PB.tone(n[0], n[1], n[2], .07), at * 1000); at += n[1] * .9; });
}
const sfx = {
  pop: () => PB.sfx && PB.sfx.pop(), ok: () => PB.sfx && PB.sfx.ok(), no: () => PB.sfx && PB.sfx.no(),
  win: () => tone([[523, .1, 'sine'], [659, .1, 'sine'], [784, .1, 'sine'], [1047, .22, 'sine']]),
  coin: () => tone([[988, .07, 'square'], [1319, .16, 'square']])
};
function hubTile(o) {
  const st = `background:${o.bg || '#fff'} url('${o.img}') ${o.pos || '50% 50%'}/${o.size || 'contain'} no-repeat`;
  const lb = `<div class="ht-lb">${o.t}<small>${o.sub || ''}</small></div>`, bd = o.badge ? `<span class="ht-badge">${o.badge}</span>` : '';
  if (o.soon) return `<div class="ht pbq-ht lock" aria-disabled="true" style="--tc:${o.c || '#8A94A0'}"><div class="ht-img" style="${st}"></div><div class="ht-lb">${o.t}<small>Sắp có</small></div></div>`;
  return `<button class="ht pbq-ht" type="button" data-href="${o.href}" style="--tc:${o.c || '#E3262E'}"><div class="ht-img" style="${st}"></div>${lb}${bd}</button>`;
}
let curHash = '#/qua';
function route() {
  if (!app || !app.isConnected) return;
  const m = /^#\/qua(?:\/([\w-]+))?/.exec(curHash); let sub = (m && m[1]) || '';
  if (sub === 'qua-that' || sub === 'hoc-bong' || sub === 'phieu') sub = '';   // chờ chị duyệt bảng giá
  viewQua(sub);
  try { const sc = app.closest('.screen'); if (sc && sc.scrollIntoView) sc.scrollIntoView({ block: 'start' }); window.scrollTo(0, 0); } catch (e) {}
}
"""

# ---------- bộ từ Pre B cho trò đố, luyện chiêu, Rồng trùm ----------
WORDS = r"""
/* ===== BỘ TỪ PRE B (thay qua-tu.js): từ có hình thật và giọng thật của các tuần đã dựng xong ===== */
const PBQ_UNITS = ['O', 'U1', 'U2'];
let PBQ_CARDS = null;
function qcTu(cb) {
  const need = PBQ_UNITS.filter(u => !(window.PBD && PBD.units && PBD.units[u]));
  const done = () => {
    PBQ_CARDS = [];
    PBQ_UNITS.forEach(u => { const d = window.PBD && PBD.units && PBD.units[u]; if (!d) return;
      (d.words || []).forEach(w => { if (!w.act || !w.snd) return;
        PBQ_CARDS.push({ u, en: w.w, zh: '', py: '', img: PB.mediaUrl(w.act), ae: PB.mediaUrl(w.snd), az: '' }); }); });
    cb();
  };
  if (!need.length) return done();
  let left = need.length, bad = false;
  need.forEach(u => { const s = document.createElement('script'); s.src = R_ + 'data/' + u.toLowerCase() + '.js';
    s.onload = () => { if (--left === 0 && !bad) done(); };
    s.onerror = () => { if (!bad) { bad = true; sfx.no(); toast('Chưa tải được từ vựng. Con thử lại nhé!'); } };
    document.head.appendChild(s); });
}
function pbqLearned(u) { return !!(u && (Object.keys(lsGet('pb_done_' + u, {})).length || (window.PB && PB.unit && PB.unit.unit === u))); }
function pbqPool() {
  const all = PBQ_CARDS || [], seen = {};
  const uniq = L => L.filter(c => { const k = c.en + '|' + c.img; if (seen[k]) return false; seen[k] = 1; return true; });
  let L = uniq(all.filter(c => pbqLearned(c.u)));
  for (let i = 0; L.length < 6 && i < PBQ_UNITS.length; i++) { const u = PBQ_UNITS[i]; if (!pbqLearned(u)) L = L.concat(uniq(all.filter(c => c.u === u))); }
  return L;
}
function qcCards() { return PBQ_CARDS || []; }
function qcPool() { return pbqPool(); }
function qcStagePool() { return pbqPool(); }
"""

TAIL = r"""
/* ===== CỔNG VÀO CHO VỎ WEB NHÀ ===== */
function pbqNav(h) { curHash = h; route(); }
function pbqClick(e) {
  const a = e.target.closest('[data-href], a[href^="#/"]'); if (!a || !app || !app.contains(a)) return;
  const h = a.dataset.href || a.getAttribute('href'); if (!h || h.charAt(0) !== '#') return;
  e.preventDefault();
  if (h === '#/hoc') { if (window.PB && PB.goHome) PB.goHome(); return; }
  pbqNav(h);
}
window.PBQ = {
  mount(host) {
    app = host; host.classList.add('pbq'); curHash = '#/qua';
    if (!host._pbq) { host._pbq = 1; host.addEventListener('click', pbqClick); }
    changMoLuc(); route();
  },
  leave() {
    try { if (qvoice) { qvoice.onended = null; qvoice.pause(); } } catch (e) {}
    try { if (typeof qcMicClose === 'function') qcMicClose(); } catch (e) {}
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    app = null;
  },
  state: () => ({ P, wallet: qWallet(), earned: qEarned(), lessons: qLessons() }),
  nav: pbqNav
};
"""

# bỏ phần của qua-choi mà ta thay bằng bộ từ Pre B
def cut_function(text, name):
    m = re.search(r'^function %s\(' % re.escape(name), text, re.M)
    if not m:
        sys.exit('không thấy hàm ' + name)
    i = m.start(); depth = 0; j = text.index('{', i)
    k = j
    while True:
        c = text[k]
        if c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: break
        k += 1
    return text[:i] + text[k + 1:]

for fn in ('qcTu', 'qcCards', 'qcPool', 'qcStagePool'):
    choi = cut_function(choi, fn)

js = ("/* Pre B · web nhà · Phòng đổi quà. SINH TỰ ĐỘNG bởi cong-cu/qua/build_qua.py từ mã mẫu CES (qua.js + qua-choi.js, kho cuoc-thi, chỉ đọc). Đừng sửa tay. */\n"
      "(function () {\n" + ADAPTER + "\n/* ===== qua.js ===== */\n" + qua + "\n/* ===== qua-choi.js ===== */\n" + choi + "\n" + WORDS + "\n" + TAIL + "\n})();\n")
(OUT / 'js').mkdir(exist_ok=True)
(OUT / 'js' / 'pbs-qua.js').write_text(js, encoding='utf-8')

# ---------- CSS ----------
css1 = (SRC / 'qua.css').read_text(encoding='utf-8')
css2 = (SRC / 'qua-choi.css').read_text(encoding='utf-8')
# bỏ các quy tắc chỉ dành cho khung trang chủ/thanh bên của web cuộc thi (ở web nhà đã có bộ khung riêng)
css1 = re.sub(r'^\.sd-btn\.c6\{[^}]*\}\n', '', css1, flags=re.M)
css1 = re.sub(r'/\* trang chủ: 2 ô lớn \+ 5 ô nhỏ \*/\n(?:\.h2-grid[^\n]*\n)+', '', css1)
css1 = re.sub(r'^\.h2-grid[^\n]*\n', '', css1, flags=re.M)
SHIM = (HERE / 'pbs-qua-shim.css').read_text(encoding='utf-8')
(OUT / 'css' / 'pbs-qua.css').write_text('/* Pre B · web nhà · Phòng đổi quà. SINH TỰ ĐỘNG bởi cong-cu/qua/build_qua.py (qua.css + qua-choi.css của CES + lớp nối pbs-qua-shim.css). */\n'
                                          + SHIM + '\n' + css1 + '\n' + css2, encoding='utf-8')
print('OK', len(js), 'ký tự JS;', len(css1) + len(css2) + len(SHIM), 'ký tự CSS')
