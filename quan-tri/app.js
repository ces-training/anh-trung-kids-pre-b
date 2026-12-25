/* =====================================================================
   TRANG QUẢN TRỊ WEB HỌC SINH PRE B (làm ở nhà) · Anh – Trung – Kids (cho cô giáo)
   Dựng từ trang quản trị lớp offline Little Seed (quan-tri-lop/), rút gọn cho MỘT khoá: 30 buổi dạy, 60 ngày học web ở nhà.
   - Nói chuyện với máy chủ Pre B riêng (apps-script/Code.gs, bản 11). Địa chỉ máy chủ khai ở js/pb-api.js (window.PB_API).
   - Đăng nhập bằng tài khoản (tên đăng nhập + mật khẩu, nhớ 30 ngày trên máy). Quản trị thấy mọi lớp, tạo tài khoản ở mục Nhân sự (nhan-su.js);
     giáo viên / quản lý học tập chỉ thấy lớp được giao.
   - Mỗi con một link riêng .../nha/?k=… (mở là học, không cần PIN). Lộ link thì đổi link: link cũ hết dùng.
   - ?demo=1: chạy với dữ liệu giả lưu trên máy này (tên đăng nhập demo, mật khẩu 2468), không cần máy chủ.
   ===================================================================== */
const API = window.PB_API || '';
const DEMO = /[?&]demo=1/.test(location.search), NO_API = !API && !DEMO;
const LOPS = { pb: { ten: 'Pre B', web: '../nha/', tong: 60 } };   // một khoá: web nhà 60 ngày học
const LOAI = { tien_bo: '🌱 Tiến bộ', ho_tro: '🤝 Cần hỗ trợ', phu_huynh: '👪 Phụ huynh', hanh_vi: '🧭 Nề nếp', khac: '📝 Khác' };
const CM = [['c', '✓', 'Có mặt'], ['t', 'T', 'Đến muộn'], ['p', 'P', 'Vắng có phép'], ['v', '✗', 'Vắng']];
const WHY = ['Phát biểu hăng hái', 'Giúp đỡ bạn', 'Nói được cả câu', 'Hoàn thành bài ở nhà', 'Tiến bộ rõ'];
const TABS0 = [['tq', 'Tổng quan'], ['lh', 'Lớp học'], ['hs', 'Học sinh'], ['dd', 'Điểm danh & buổi học'], ['tk', 'Tài khoản con'], ['sq', 'Sao & quà'], ['tn', 'Tài nguyên']];
const tabs = () => TABS0.concat(S.toi && S.toi.vai === 'qt' ? [['nv', 'Nhân sự']] : []);

/* ---------- tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
const dmt = t => { if (!t) return ''; const d = new Date(+t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
const store = { get: k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} } };
const keep = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };   // nhớ đăng nhập 30 ngày

/* ---------- trạng thái ---------- */
const S = { lop: 'pb', tok: keep.get(DEMO ? 'qtl-tok-demo' : 'qtl-tok'), toi: null, lhAll: [], d: null, tab: 'tq', kid: '', q: '', filt: '', dd: null, sel: new Set(), n: 3, why: WHY[0], tnEdit: null, v3: false, v5: false, err: '', tkSel: new Set(), tkNew: '', tkCards: null, v7: false, lh: '', lhEdit: null, lhSel: new Set(), lhFilt: 'link' };
/* lớp học đang xem: '' = cả khoá, '_none' = các bạn chưa xếp lớp, còn lại là mã lớp */
const LH = () => (S.d && S.d.lh) || [];
const lhOf = id => LH().find(x => x.id === id);
const lhCur = () => (S.lh && S.lh !== '_none' ? lhOf(S.lh) : null);
const inLh = k => !S.lh || (S.lh === '_none' ? !k.lh || !lhOf(k.lh) : k.lh === S.lh);
const lhName = id => { const l = lhOf(id); return l ? l.ten : ''; };
const KH = () => (window.KHUNG && KHUNG[S.lop]) || [];
const weekOf = n => Math.ceil(n / 2);   // Pre B: mỗi tuần 2 buổi dạy và 4 ngày học web
const WEB = () => LOPS[S.lop].web;      // web nhà (con học ở nhà)
const LOPWEB = '../lop/';               // web lớp (cô dạy trên lớp)
const dayWeek = d => { const s = KH().find(x => (x.days || []).includes(d)); return s ? s.u : 'O'; };

/* ---------- gọi máy chủ (POST text/plain: không cần hỏi trước, PIN không nằm trên link) ---------- */
async function call(action, extra = {}) {
  if (NO_API) return { ok: false, err: 'Chưa nối máy chủ Pre B. Mở trang với ?demo=1 để xem thử.', net: true };
  const q = Object.assign({ action, lop: S.lop, tok: S.tok }, extra);
  let r;
  if (DEMO) r = mock(q);
  else try { r = await (await fetch(API, { method: 'POST', body: JSON.stringify(q), redirect: 'follow' })).json(); }
  catch (e) { return { ok: false, err: 'Không nối được máy chủ. Kiểm tra mạng rồi thử lại.', net: true }; }
  if (r && r.het && S.d && !/^qt_(dn|tk_dau)$/.test(action)) { setTok(''); S.d = null; setTimeout(() => login(r.err), 0); }
  return r;
}
async function load() {
  let r = await call('qt_tai');
  if (!r.ok) return r;
  S.toi = r.toi || S.toi; S.lhAll = r.lh_all || [];
  S.d = r; S.v3 = false; S.v5 = S.v7 = S.v8 = S.v9 = true; r.lh = r.lh || []; r.td = r.td || []; r.hl = r.hl || [];
  S.lh = keep.get('qtl-lh-' + S.lop); if (S.lh && S.lh !== '_none' && !lhOf(S.lh)) S.lh = ''; return r;
}
async function refresh(keepScroll) { const y = scrollY; const r = await load(); if (!r.ok) { toast(r.err || 'Chưa tải được'); return; } draw(); if (keepScroll) scrollTo(0, y); }

/* ---------- dữ liệu suy ra ---------- */
function derive() {
  const d = S.d, kids = d.kids.filter(inLh).sort((a, b) => String(a.ten).localeCompare(String(b.ten), 'vi'));
  const blLh = (lhCur() || {}).id || '', bls = d.bl.filter(r => (r.lh || '') === blLh);   // buổi của lớp đang xem (cả khoá: buổi ghi chung)
  const active = kids.filter(k => !k.tt);
  const hsBy = {}; d.hs.forEach(r => { (hsBy[r.kid] = hsBy[r.kid] || {})[r.buoi] = r; });
  const blBy = {}; bls.forEach(r => { blBy[r.buoi] = r; });
  const mine = new Set(kids.map(k => k.id));
  const taught = new Set(); bls.forEach(r => { if (r.da_day) taught.add(r.buoi); }); d.hs.forEach(r => { if (r.cm && mine.has(r.kid)) taught.add(r.buoi); });
  const tl = [...taught].sort((a, b) => a - b);
  const info = {};
  kids.forEach(k => {
    const recs = Object.values(hsBy[k.id] || {}), cms = recs.filter(r => r.cm);
    const pres = cms.filter(r => r.cm === 'c' || r.cm === 't').length;
    const avg = f => { const v = recs.map(r => r[f]).filter(x => x !== '' && x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const dsc = k.cuoi ? dayDiff(today(), k.cuoi) : null;
    const lastCm = tl.slice(-2).map(b => (hsBy[k.id] || {})[b]).map(r => r && r.cm);
    const lowTg = tl.slice(-3).map(b => (hsBy[k.id] || {})[b]).filter(r => r && r.tg !== '' && r.tg > 0 && r.tg <= 1).length;
    info[k.id] = { att: cms.length ? pres / cms.length : null, nAtt: cms.length, tg: avg('tg'), en: avg('en'), zh: avg('zh'), dsc, lastCm, lowTg,
      stars: (k.web || 0) + d.awards.filter(a => a.kid === k.id && !a.huy).reduce((s, a) => s + a.n, 0) };
  });
  return { kids, active, hsBy, blBy, tl, info };
}
function expectedDays() {
  const st = (lhCur() || {}).khai_giang || (S.d.cfg && S.d.cfg.khai_giang); if (!st) return null;
  const w = Math.floor(dayDiff(today(), st) / 7) + 1; if (w < 1) return 0;
  let m = 0; KH().forEach(s => { if (weekOf(s.n) <= w) (s.days || []).forEach(x => { if (x > m) m = x; }); }); return m;
}
function flags(D) {
  const out = [], exp = expectedDays(), ord = S.d.orders.filter(o => o.st === 'cho');
  D.active.forEach(k => {
    const i = D.info[k.id], f = [];
    if (i.dsc == null) f.push(['r', 'Chưa mở web học lần nào']); else if (i.dsc >= 4) f.push(['r', `Chưa học web ${i.dsc} ngày (lần cuối ${dm(k.cuoi)})`]);
    if (exp != null && exp - (k.ngay || 0) >= 3 && (k.ngay || 0) > 0) f.push(['a', `Học web chậm hơn lịch ${exp - k.ngay} ngày`]);
    if (i.lastCm.length === 2 && i.lastCm.every(x => x === 'v' || x === 'p')) f.push(['r', 'Vắng 2 buổi dạy gần nhất']);
    if (i.lowTg >= 2) f.push(['a', 'Tham gia thấp ở ≥2 trong 3 buổi gần nhất']);
    if (ord.some(o => o.kid === k.id)) f.push(['b', 'Có phiếu đổi quà chờ duyệt']);
    f.forEach(x => out.push({ kid: k.id, ten: k.ten, c: x[0], t: x[1] }));
  });
  return out;
}

/* ---------- vỏ trang ---------- */
function shell() {
  $('#top').hidden = false;
  const lp = $('#lhpick'); if (lp) { const ls = LH(); lp.hidden = !(S.v7 && ls.length);
    const cnt = id => S.d.kids.filter(k => !k.tt && (id === '_none' ? !k.lh || !lhOf(k.lh) : k.lh === id)).length;
    lp.innerHTML = `<label for="lhsel">Lớp</label><select id="lhsel"><option value="">Cả khoá (${S.d.kids.filter(k => !k.tt).length} bạn)</option>${ls.map(l => `<option value="${esc(l.id)}" ${S.lh === l.id ? 'selected' : ''}>${esc(l.ten)} (${cnt(l.id)})</option>`).join('')}<option value="_none" ${S.lh === '_none' ? 'selected' : ''}>Chưa xếp lớp (${cnt('_none')})</option></select>`;
    $('#lhsel').onchange = e => { S.lh = e.target.value; keep.set('qtl-lh-' + S.lop, S.lh); S.kid = ''; S.dd = null; S.sel = new Set(); draw(); }; }
  const ord = S.d ? S.d.orders.filter(o => o.st === 'cho').length : 0;
  $('#nav').innerHTML = tabs().map(([k, t]) => `<button type="button" data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${t}${k === 'sq' && ord ? `<span class="dot">${ord}</span>` : ''}</button>`).join('');
  const b = $('#banner');
  if (DEMO) { b.hidden = false; b.textContent = 'Chế độ xem thử: dữ liệu giả, lưu trên máy này. Đừng nhập thông tin thật.'; }
  else b.hidden = true;
}
function draw() {
  if (!S.d) return login();
  shell();
  const m = $('#main'); const f = { tq: vTq, lh: vLh, hs: vHs, dd: vDd, tk: vTk, sq: vSq, tn: vTn, nv: window.vNv }[S.tab] || vTq;
  m.innerHTML = f();
  document.title = 'Quản trị Pre B (làm ở nhà) · Anh – Trung – Kids';
  bind();
}

/* ---------- đăng nhập bằng tài khoản (bản 10) ---------- */
function setTok(t) { S.tok = t; keep.set(DEMO ? 'qtl-tok-demo' : 'qtl-tok', t); }
function login(err) {
  $('#top').hidden = true; $('#banner').hidden = !DEMO; if (DEMO) $('#banner').textContent = 'Chế độ xem thử: tên đăng nhập demo, mật khẩu 2468. Dữ liệu giả lưu trên máy này.';
  $('#main').innerHTML = `<div class="card login"><h1>Quản trị web học sinh Pre B</h1><p class="muted">Dành cho giáo viên, quản lý học tập và quản trị CES. Đăng nhập bằng tài khoản quản trị đã cấp.</p>${NO_API ? '<p class="err" role="alert">Chưa nối máy chủ Pre B (js/pb-api.js còn trống). Thêm ?demo=1 sau địa chỉ trang để xem thử với dữ liệu giả.</p>' : ''}
    <form id="lf"><label class="f" for="lu">Tên đăng nhập</label><input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false" value="${DEMO ? 'demo' : ''}" autofocus>
    <label class="f" for="lp">Mật khẩu</label><input id="lp" type="password" autocomplete="current-password">
    <div class="err" id="lerr" role="alert">${esc(err || '')}</div><button class="btn" type="submit" style="width:100%">Vào quản trị</button></form>
    <details class="dau"><summary class="sm">Lần đầu dùng: tạo tài khoản quản trị</summary>
      <p class="muted sm">Chỉ dùng một lần, khi chưa có tài khoản quản trị nào, và nên tạo ngay sau khi máy chủ được nối. Có tài khoản rồi thì mục này tự đóng. Sau đó vào trang bằng tài khoản, tạo tài khoản cho giáo viên, quản lý học tập ở mục <b>Nhân sự</b>.</p>
      <form id="df"><label class="f" for="dten">Họ tên</label><input id="dten" autocomplete="name">
      <label class="f" for="du">Tên đăng nhập (chữ không dấu, số, dấu chấm)</label><input id="du" autocomplete="username" autocapitalize="none" spellcheck="false">
      <label class="f" for="dp">Mật khẩu (ít nhất 6 ký tự)</label><input id="dp" type="password" autocomplete="new-password">
      <label class="f" for="dp2">Nhập lại mật khẩu</label><input id="dp2" type="password" autocomplete="new-password">
      <div class="err" id="derr" role="alert"></div><button class="btn" type="submit" style="width:100%">Tạo tài khoản quản trị</button></form></details></div>`;
  $('#lf').onsubmit = async e => { e.preventDefault(); const u = $('#lu').value.trim(), p = $('#lp').value; if (!u || !p) return;
    const b = $('#lf button'); b.disabled = true; b.textContent = 'Đang vào…';
    const r = await call('qt_dn', { u, p }); if (!r.ok) { b.disabled = false; b.textContent = 'Vào quản trị'; $('#lerr').textContent = r.err || 'Chưa vào được'; return; }
    setTok(r.tok); S.toi = r.toi; enter(); };
  $('#df').onsubmit = async e => { e.preventDefault(); const er = $('#derr');
    if ($('#dp').value !== $('#dp2').value) { er.textContent = 'Hai lần mật khẩu chưa giống nhau'; return; }
    const r = await call('qt_tk_dau', { ho_ten: $('#dten').value.trim(), ten_dn: $('#du').value.trim(), p: $('#dp').value });
    if (!r.ok) { er.textContent = r.err || 'Chưa tạo được'; return; } setTok(r.tok); S.toi = r.toi; toast('Đã tạo tài khoản quản trị'); enter(); };
}
async function enter(lan) {
  let r = await load();
  if (!r.ok) { S.d = null; if (r.het) setTok(''); return login(r.het ? '' : (r.err || 'Chưa vào được')); }
  S.kid = ''; S.dd = null; S.sel = new Set(); S.lhSel = new Set(); S.lhEdit = null; draw();
}

/* =====================================================================
   TỔNG QUAN
   ===================================================================== */
function vTq() {
  const D = derive(), d = S.d, kh = KH(), tong = LOPS[S.lop].tong, exp = expectedDays();
  const last = D.tl.length ? D.tl[D.tl.length - 1] : -1, next = kh.find(s => s.n > last);
  const att = (() => { const v = D.active.map(k => D.info[k.id].att).filter(x => x != null); return v.length ? Math.round(100 * v.reduce((a, b) => a + b, 0) / v.length) : null; })();
  const recent = D.active.filter(k => D.info[k.id].dsc != null && D.info[k.id].dsc <= 3).length;
  const ids = new Set(D.kids.map(k => k.id)), wait = d.orders.filter(o => o.st === 'cho' && ids.has(o.kid)).length, fl = flags(D);
  const lc = lhCur(), head = S.v7 && LH().length ? `<div class="lhhead"><h1>${S.lh === '_none' ? 'Các bạn chưa xếp lớp' : lc ? esc(lc.ten) : 'Cả khoá ' + esc(LOPS[S.lop].ten)}</h1>${lc ? `<span class="muted">${esc([lc.lich, lc.khai_giang ? 'khai giảng ' + dm(lc.khai_giang) + '/' + lc.khai_giang.slice(0, 4) : ''].filter(Boolean).join(' · '))}</span>` : ''}</div>` : '';
  const tiles = head + `<div class="tiles">
    <div class="tile"><b>${D.active.length}</b><span>bạn đang học${D.kids.length > D.active.length ? ` (${D.kids.length - D.active.length} nghỉ)` : ''}</span></div>
    <div class="tile"><b>${D.tl.filter(n => n > 0).length}/30</b><span>buổi đã dạy${last >= 0 ? ` · gần nhất buổi ${last}` : ''}</span></div>
    <div class="tile"><b>${att == null ? '–' : att + '%'}</b><span>chuyên cần trung bình</span></div>
    <div class="tile"><b>${recent}/${D.active.length}</b><span>học web trong 3 ngày qua</span></div>
    <div class="tile ${wait ? 'warn' : ''}"><b>${wait}</b><span>phiếu quà chờ duyệt</span></div></div>`;
  const nextCard = next ? `<div class="card"><h2>Buổi tiếp theo · Buổi ${next.n}</h2><p style="margin:0 0 8px"><b>${esc(next.vai)}</b> · Tuần ${next.tuan} · ${esc(next.u)}${next.days && next.days.length ? ` · web ngày ${next.days[0]}–${next.days[next.days.length - 1]}` : ''}<br><span class="muted">${esc(next.t)}</span></p>
    <div class="row">${teachLinks(next.n).map(l => `<a class="btn" href="${l.href}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join('')}<button class="ghost" type="button" data-go-dd="${next.n}">Điểm danh buổi này</button></div></div>` : `<div class="card"><h2>Đã dạy hết 30 buổi</h2></div>`;
  const bars = D.active.length ? `<div class="bars">${D.active.map(k => {
    const i = D.info[k.id], pct = Math.min(100, Math.round(100 * (k.ngay || 0) / tong)), cls = i.dsc == null || i.dsc >= 6 ? 'r' : i.dsc >= 4 ? 'a' : '';
    return `<div class="bar-row" data-kid="${esc(k.id)}" tabindex="0" role="button" aria-label="Mở hồ sơ ${esc(k.ten)}"><span class="nm">${esc(k.ten)}</span>
      <div class="bar"><span class="fill ${cls}" style="width:${pct}%"></span>${exp != null ? `<i class="mark" style="left:${Math.min(100, Math.round(100 * exp / tong))}%"></i>` : ''}</div>
      <span class="vl">${k.ngay || 0}/${tong} ngày · ${i.dsc == null ? 'chưa học' : i.dsc === 0 ? 'hôm nay' : i.dsc + ' ngày trước'}</span></div>`; }).join('')}</div>
    <div class="legend">Thanh xanh: học đều · vàng: 4–5 ngày chưa học · đỏ: từ 6 ngày hoặc chưa học${exp != null ? ' · vạch đen: tiến độ theo lịch (ước tính từ ngày khai giảng)' : ' · điền ngày khai giảng ở mục Điểm danh để hiện vạch tiến độ theo lịch'}</div>`
    : `<div class="empty">Lớp chưa có bạn nào. Vào mục <b>Sao & quà</b> để thêm bạn và lấy link gửi ba mẹ.</div>`;
  const attn = fl.length ? `<ul class="attn">${fl.slice(0, 14).map(x => `<li data-kid="${esc(x.kid)}"><span class="chip ${x.c}">${x.c === 'r' ? 'Cần gọi' : x.c === 'a' ? 'Theo dõi' : 'Việc'}</span><span><b>${esc(x.ten)}</b> · ${esc(x.t)}</span></li>`).join('')}</ul>${fl.length > 14 ? `<p class="muted sm">… và ${fl.length - 14} mục nữa.</p>` : ''}` : `<div class="empty">Chưa có bạn nào cần chú ý. 🎉</div>`;
  return tiles + `<div class="grid g2"><div>${nextCard}<div class="card"><h2>Cần chú ý</h2>${attn}</div></div><div class="card"><h2>Học web của từng bạn</h2>${bars}</div></div>` + heat(D);
}
function heat(D) {
  if (!D.tl.length) return `<div class="card"><h2>Bản đồ các buổi học</h2><div class="empty">Chưa ghi buổi nào. Vào mục <b>Điểm danh & buổi học</b> để ghi buổi đầu tiên; bản đồ sẽ hiện ở đây.</div></div>`;
  const cols = D.tl.slice(-16);
  const head = cols.map(b => `<th>${b}</th>`).join('');
  const rows = D.active.map(k => `<tr><td class="nm">${esc(k.ten)}</td>${cols.map(b => { const r = (D.hsBy[k.id] || {})[b], c = r ? r.cm : '';
    const lv = r && r.tg !== '' && r.tg > 0 ? (r.tg >= 3 ? ' s3' : r.tg <= 1 ? ' s1' : '') : '';
    return `<td><button class="hc ${c}${lv}" type="button" data-go-dd="${b}" title="${esc(k.ten)} · buổi ${b}${r && r.note ? ' · ' + esc(r.note) : ''}" aria-label="${esc(k.ten)} buổi ${b}: ${esc((CM.find(x => x[0] === c) || [0, 0, 'chưa ghi'])[2])}">${c ? (CM.find(x => x[0] === c)[1]) : '·'}</button></td>`; }).join('')}</tr>`).join('');
  const avg = cols.map(b => { const v = D.active.map(k => ((D.hsBy[k.id] || {})[b] || {}).cm).filter(Boolean); return `<td class="muted sm" style="text-align:center">${v.length ? Math.round(100 * v.filter(x => x === 'c' || x === 't').length / v.length) + '%' : ''}</td>`; }).join('');
  return `<div class="card"><h2>Bản đồ các buổi học</h2><div class="hm-wrap"><table class="hm"><thead><tr><th class="nm">Buổi →</th>${head}</tr></thead><tbody>${rows}<tr><td class="nm muted sm">Có mặt</td>${avg}</tr></tbody></table></div>
    <div class="legend">✓ có mặt · T muộn · P vắng có phép · ✗ vắng. Viền xanh: tham gia nổi bật · viền vàng: cần hỗ trợ. Bấm một ô để mở buổi đó.${D.tl.length > 16 ? ' Đang hiện 16 buổi gần nhất.' : ''}</div></div>`;
}
function teachLinks(n) {
  const k = KH().find(x => x.n === n), u = k ? k.u : 'O', l = [];
  l.push({ t: `Web dạy buổi ${n}`, href: `${LOPWEB}?u=${encodeURIComponent(u)}&b=${n}` });
  if (k && k.days && k.days.length) l.push({ t: `Xem trước ngày web ${k.days[0]}–${k.days[k.days.length - 1]}`, href: `${WEB()}?u=${encodeURIComponent(u)}&ngay=${k.days[0]}&thu=1` });
  return l;
}

/* =====================================================================
   HỌC SINH
   ===================================================================== */
function vHs() {
  const D = derive(), q = S.q.toLowerCase(), fl = new Set(flags(D).map(x => x.kid));
  const list = D.kids.filter(k => (!q || String(k.ten).toLowerCase().includes(q)) && (S.filt !== 'attn' || fl.has(k.id)) && (S.filt !== 'nghi' ? true : !!k.tt));
  const left = `<div class="card klistcard"><h2>Học sinh (${D.kids.length})</h2>
    <input type="text" id="kq" placeholder="Tìm theo tên…" value="${esc(S.q)}" aria-label="Tìm học sinh">
    <div class="chips" style="margin-top:8px"><button type="button" data-filt="" aria-pressed="${S.filt === ''}">Tất cả</button><button type="button" data-filt="attn" aria-pressed="${S.filt === 'attn'}">Cần chú ý</button><button type="button" data-filt="nghi" aria-pressed="${S.filt === 'nghi'}">Nghỉ học</button></div>
    <div class="klist">${list.map(k => { const i = D.info[k.id]; return `<button type="button" class="kitem ${k.tt ? 'off' : ''}" data-kid="${esc(k.id)}" aria-current="${S.kid === k.id}"><span><b>${esc(k.ten)}</b><br><span class="muted sm">${k.ngay || 0}/${LOPS[S.lop].tong} ngày web</span></span>${fl.has(k.id) ? '<span class="chip a">!</span>' : ''}${k.tt ? '<span class="chip">nghỉ</span>' : ''}${!S.lh && S.v7 && lhOf(k.lh) ? `<span class="chip b">${esc(lhName(k.lh))}</span>` : ''}</button>`; }).join('') || '<div class="empty">Không có bạn nào.</div>'}</div></div>`;
  return `<div class="split ${S.kid ? 'has-kid' : ''}">${left}<div class="kdetail">${S.kid && D.kids.some(k => k.id === S.kid) ? kidDetail(D) : '<div class="card"><div class="empty">Chọn một bạn ở danh sách để xem hồ sơ, điểm danh từng buổi và ghi chú.</div></div>'}</div></div>`;
}
/* tiến độ web của con theo 15 tuần: số ngày đã học (0–4) mỗi tuần, máy chủ ghi trong k.tuan {mã tuần: số ngày} */
function tuanCard(k) {
  const ws = []; KH().forEach(s => { if (!ws.some(w => w.u === s.u)) ws.push({ u: s.u, tuan: s.tuan }); });
  const t = k.tuan || {}, tong = ws.reduce((a, w) => a + Math.min(4, +t[w.u] || 0), 0);
  return `<div class="card"><h3>Tiến độ web theo tuần</h3><div class="wk" role="list" aria-label="Số ngày đã học trong từng tuần">${ws.map(w => { const n = Math.min(4, +t[w.u] || 0);
    return `<div class="wkc ${n >= 4 ? 'full' : n ? 'part' : ''}" role="listitem" title="Tuần ${w.tuan} · ${esc(w.u)}: ${n}/4 ngày"><b>${esc(w.u)}</b><span class="wkb"><i style="height:${n * 25}%"></i></span><small>${n}/4</small></div>`; }).join('')}</div>
    <p class="muted sm" style="margin:8px 0 0">Mỗi cột là một tuần (4 ngày học web). Tổng ${tong}/60 ngày theo lần lưu gần nhất của con.</p></div>`;
}
function kidDetail(D) {
  const k = D.kids.find(x => x.id === S.kid), i = D.info[k.id], tong = LOPS[S.lop].tong, link = kidLink(k.id);
  const recs = Object.values(D.hsBy[k.id] || {}).sort((a, b) => b.buoi - a.buoi);
  const notes = S.d.gc.filter(g => g.kid === k.id), awards = S.d.awards.filter(a => a.kid === k.id && !a.huy);
  const f = x => x == null ? '–' : x.toFixed(1);
  const lvs = v => v === '' || v == null ? '·' : v;
  const canW = !S.v3;
  return `<div class="card"><button class="ghost back" type="button" data-back>‹ Danh sách</button>
    <div class="row"><h2 class="grow">${esc(k.ten)} <span class="chip">${esc(k.id)}</span> ${k.tt ? '<span class="chip">nghỉ học</span>' : ''}</h2></div>
    <div class="facts"><div><b>${k.ngay || 0}/${tong}</b><span>ngày web đã học</span></div><div><b>${k.cuoi ? dm(k.cuoi) : '–'}</b><span>học web lần cuối</span></div>
      <div><b>${i.att == null ? '–' : Math.round(i.att * 100) + '%'}</b><span>chuyên cần (${i.nAtt} buổi)</span></div><div><b>${f(i.tg)}</b><span>tham gia (1–3)</span></div>
      <div><b>${f(i.en)} · ${f(i.zh)}</b><span>nói EN · ZH (1–3)</span></div><div><b>${i.stars}</b><span>tổng sao (web + cô)</span></div></div>
    ${S.v7 ? `<div class="row" style="margin-bottom:8px"><label class="sm" for="kmv">Lớp học</label><select id="kmv" data-mv="${esc(k.id)}" style="width:auto">${lhOpts(k.lh)}</select></div>` : ''}
    <div class="row">${link ? `<button class="ghost" type="button" data-copy="${esc(link)}">🔗 Chép link riêng của con</button>` : '<span class="muted sm">Chưa có link riêng: tạo ở mục Tài khoản con.</span>'}
    ${canW ? `<button class="ghost" type="button" data-ren="${esc(k.id)}">✏️ Đổi tên</button><button class="ghost" type="button" data-tt="${esc(k.id)}" data-v="${k.tt ? '' : 'nghi'}">${k.tt ? 'Cho học lại' : 'Đánh dấu nghỉ học'}</button>` : ''}</div></div>
  ${tuanCard(k)}
  <div class="card"><h3>Nhật ký từng buổi</h3>${recs.length ? `<div class="att-scroll"><table class="tbl"><thead><tr><th>Buổi</th><th>Có mặt</th><th>Tham gia</th><th>Nói EN</th><th>Nói ZH</th><th>Bài tập</th><th>Ghi chú</th></tr></thead><tbody>${recs.map(r => `<tr><td><a href="#" data-go-dd="${r.buoi}">${r.buoi}</a></td><td>${esc((CM.find(x => x[0] === r.cm) || [0, '·'])[1])}</td><td>${lvs(r.tg)}</td><td>${lvs(r.en)}</td><td>${lvs(r.zh)}</td><td>${lvs(r.bt)}</td><td>${esc(r.note)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Chưa có buổi nào được ghi cho bạn này.</div>'}
    <div class="legend">Mức 1 = cần hỗ trợ · 2 = ổn · 3 = nổi bật. Bài tập: 1 chưa làm · 2 một phần · 3 đủ.</div></div>
  <div class="card"><h3>Ghi chú về ${esc(k.ten)}</h3>
    ${canW ? `<div class="row"><select id="nl" aria-label="Loại ghi chú" style="width:auto">${Object.entries(LOAI).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><input type="number" id="nb" min="1" max="30" placeholder="Buổi (tuỳ chọn)" style="width:150px"></div>
    ${S.v5 ? '<label class="share"><input type="checkbox" id="ncs" checked> Chia sẻ với con và ba mẹ (hiện trong Bảng của con). Bỏ chọn nếu là ghi chú riêng của cô.</label>' : ''}
    <textarea id="nt" placeholder="Ví dụ: hôm nay dám nói cả câu; ba mẹ hỏi về bài ở nhà…" aria-label="Nội dung ghi chú" style="margin-top:8px"></textarea><div style="margin-top:8px"><button class="btn" type="button" data-addnote="${esc(k.id)}">Lưu ghi chú</button></div>` : '<p class="muted">Cần máy chủ bản 4 để ghi chú.</p>'}
    <div class="timeline">${notes.map(g => `<div class="note ${g.loai}"><div class="meta"><span>${LOAI[g.loai] || LOAI.khac}${g.buoi !== '' ? ' · buổi ' + g.buoi : ''} · ${dmt(g.at)} ${g.cs ? '<span class="chip g">con và ba mẹ thấy</span>' : '<span class="chip">riêng của cô</span>'}</span><span>${S.v5 ? `<button class="ghost sm" type="button" data-share="${esc(g.id)}" data-v="${g.cs ? '0' : '1'}">${g.cs ? 'Ẩn với con' : 'Chia sẻ'}</button> ` : ''}<button class="ghost sm" type="button" data-delnote="${esc(g.id)}" aria-label="Xoá ghi chú">Xoá</button></span></div><p>${esc(g.nd)}</p></div>`).join('') || '<div class="empty">Chưa có ghi chú.</div>'}</div></div>
  <div class="card"><h3>Sao cô đã thưởng</h3>${awards.length ? `<p class="muted sm">${awards.slice(0, 12).map(a => `+${a.n}⭐ ${esc(a.why || '')} (${dmt(a.at)})`).join(' · ')}</p>` : '<div class="empty">Chưa thưởng sao.</div>'}</div>`;
}

/* =====================================================================
   ĐIỂM DANH & BUỔI HỌC
   ===================================================================== */
function ddInit(n) {
  const D = derive(), kh = KH(), last = D.tl.length ? D.tl[D.tl.length - 1] : -1;
  if (n == null) { const nx = kh.find(s => s.n > last); n = nx ? nx.n : last; }
  const bl = D.blBy[n] || {}, rows = {};
  D.active.forEach(k => { const r = (D.hsBy[k.id] || {})[n]; rows[k.id] = r ? { cm: r.cm, tg: r.tg, en: r.en, zh: r.zh, bt: r.bt, note: r.note } : { cm: '', tg: '', en: '', zh: '', bt: '', note: '' }; });
  S.dd = { n, ngay: bl.ngay || today(), da_day: bl.da_day !== undefined ? bl.da_day : true, ghi_chu: bl.ghi_chu || '', rows, dirty: false };
}
function vDd() {
  const D = derive(), kh = KH(); if (!S.dd || !kh.some(s => s.n === S.dd.n)) ddInit();
  const dd = S.dd, ss = kh.find(s => s.n === dd.n) || { vai: '', t: '', u: '' };
  const lc = lhCur(), khai = lc ? lc.khai_giang || '' : (S.d.cfg && S.d.cfg.khai_giang || '');
  const lhNote = S.v7 && LH().length ? (lc ? `<p class="lhnote">Đang ghi cho lớp <b>${esc(lc.ten)}</b>. Ngày dạy, ghi chú buổi và ngày khai giảng lưu riêng cho lớp này.</p>` : `<p class="lhnote warn">Đang xem ${S.lh === '_none' ? 'các bạn chưa xếp lớp' : 'cả khoá'}. Muốn ghi buổi cho đúng một lớp, chọn lớp ở ô <b>Lớp</b> trên đầu trang.</p>`) : '';
  const opt = kh.map(s => `<option value="${s.n}" ${s.n === dd.n ? 'selected' : ''}>Buổi ${s.n} · ${esc(s.u)} · ${esc(s.vai)}${D.tl.includes(s.n) ? ' ✓' : ''}</option>`).join('');
  const lv = (k, f) => { const v = dd.rows[k][f]; return `<button type="button" class="lv ${v ? 'l' + v : ''}" data-lv="${esc(k)}|${f}" aria-label="${f}: ${v || 'chưa ghi'}">${v || '–'}</button>`; };
  const trs = D.active.map(k => { const r = dd.rows[k.id]; return `<tr><td class="nm">${esc(k.ten)}</td>
    <td><div class="seg" role="group" aria-label="Có mặt: ${esc(k.ten)}">${CM.map(([c, sy, tt]) => `<button type="button" class="${c}" aria-pressed="${r.cm === c}" title="${tt}" data-cm="${esc(k.id)}|${c}">${sy}</button>`).join('')}</div></td>
    <td>${lv(k.id, 'tg')}</td><td>${lv(k.id, 'en')}</td><td>${lv(k.id, 'zh')}</td><td>${lv(k.id, 'bt')}</td>
    <td><input type="text" data-nt="${esc(k.id)}" value="${esc(r.note)}" placeholder="Ghi chú nhanh" aria-label="Ghi chú ${esc(k.ten)}"></td></tr>`; }).join('');
  return `<div class="card"><h2>Ghi buổi học</h2>${lhNote}
    <div class="row"><div class="grow"><label class="f" for="ds">Buổi</label><select id="ds">${opt}</select></div>
    <div><label class="f" for="dn">Ngày dạy</label><input type="date" id="dn" value="${esc(dd.ngay)}"></div></div>
    <p class="muted sm" style="margin:6px 0 0">${esc(ss.t)}</p>
    <label class="f" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="dq" ${dd.da_day ? 'checked' : ''}> Đã dạy buổi này</label>
    <label class="f" for="dg">Ghi chú buổi (cái gì đã dạy, chưa kịp, điều chỉnh lần sau)</label><textarea id="dg" placeholder="Ví dụ: chưa kịp trò Bingo, buổi sau làm trước phần ôn…">${esc(dd.ghi_chu)}</textarea>
    <div class="row" style="margin-top:10px"><a class="ghost" href="${(teachLinks(dd.n)[0] || {}).href || '#'}" target="_blank" rel="noopener" ${teachLinks(dd.n).length ? '' : 'hidden'}>Mở web dạy buổi này</a>
    <span class="muted sm">Ngày khai giảng ${lc ? 'của lớp ' + esc(lc.ten) : 'của khoá'}:</span><input type="date" id="kg" value="${esc(khai)}" style="width:auto" ${S.v3 ? 'disabled' : ''}><button class="ghost sm" type="button" id="kgs" ${S.v3 ? 'disabled' : ''}>Lưu ngày</button></div></div>
  <div class="card"><h2>Điểm danh và ghi nhận từng bạn</h2>
    ${D.active.length ? `<div class="row"><button class="ghost" type="button" id="allc">✓ Tất cả có mặt</button><span class="muted sm">Bấm số để đổi mức: – → 1 → 2 → 3 → bỏ trống.</span></div>
    <div class="att-scroll"><table class="att"><thead><tr><th class="nm" style="text-align:left">Bạn</th><th>Có mặt</th><th>Tham gia</th><th>Nói EN</th><th>Nói ZH</th><th>Bài tập</th><th>Ghi chú</th></tr></thead><tbody>${trs}</tbody></table></div>
    <div class="legend">Tham gia, nói EN, nói ZH: 1 cần hỗ trợ · 2 ổn · 3 nổi bật. Bài tập (sách bài tập, web ở nhà): 1 chưa làm · 2 một phần · 3 đủ. Vắng thì để trống các mức.</div>`
    : '<div class="empty">Lớp chưa có bạn nào. Thêm bạn ở mục Sao & quà.</div>'}
    <div class="savebar"><button class="btn" type="button" id="dsave" ${S.v3 ? 'disabled' : ''}>Lưu buổi ${dd.n}</button><span class="muted sm" id="dstat">${S.v3 ? 'Cần máy chủ bản 4 để lưu.' : (D.tl.includes(dd.n) ? 'Buổi này đã có dữ liệu.' : 'Buổi này chưa ghi.')}</span></div></div>`;
}

/* =====================================================================
   SAO & QUÀ (dùng lại lệnh của Bảng của cô)
   ===================================================================== */
function vSq() {
  const D = derive(), d = S.d, ids = new Set(D.kids.map(k => k.id)), ord = d.orders.filter(o => ids.has(o.kid));
  const chips = D.active.map(k => `<button type="button" data-pick="${esc(k.id)}" aria-pressed="${S.sel.has(k.id)}">${esc(k.ten)}</button>`).join('');
  const aw = d.awards.filter(a => !a.huy && ids.has(a.kid)).slice(0, 12).map(a => { const k = D.kids.find(x => x.id === a.kid); return `<li>${esc(k ? k.ten : a.kid)} · <b>+${a.n}⭐</b> ${esc(a.why || '')} <span class="muted sm">(${dmt(a.at)})</span> <button class="ghost sm" type="button" data-un="${esc(a.id)}">Huỷ</button></li>`; }).join('');
  const ST = { cho: ['a', 'Chờ duyệt'], duyet: ['b', 'Đã duyệt'], da_trao: ['g', 'Đã trao'], tu_choi: ['r', 'Không duyệt'] };
  const orows = ord.map(o => `<tr><td>${esc(o.ten)}</td><td>${esc(o.ten_qua)}</td><td>${o.sao}⭐</td><td>${dmt(o.at)}</td><td><span class="chip ${ST[o.st] ? ST[o.st][0] : ''}">${ST[o.st] ? ST[o.st][1] : esc(o.st)}</span>${o.st === 'cho' || o.st === 'duyet' ? ` <button class="btn sm" type="button" data-o="${esc(o.code)}" data-st="da_trao">Đã trao</button> <button class="ghost sm" type="button" data-o="${esc(o.code)}" data-st="tu_choi">Không duyệt</button>` : ''}</td></tr>`).join('');
  return `<div class="grid g2"><div class="card"><h2>Thưởng sao</h2><div class="chips">${chips || '<span class="muted">Chưa có bạn.</span>'}</div>
    <div class="row" style="margin-top:10px"><button class="ghost sm" type="button" id="pall">Chọn cả lớp</button><button class="ghost sm" type="button" id="pnone">Bỏ chọn</button>
    <label class="sm" for="sn">Số sao</label><input type="number" id="sn" min="1" max="10" value="${S.n}" style="width:70px"></div>
    <label class="f" for="sw">Lý do</label><input type="text" id="sw" list="whys" value="${esc(S.why)}" maxlength="120"><datalist id="whys">${WHY.map(w => `<option value="${esc(w)}">`).join('')}</datalist>
    <div style="margin-top:10px"><button class="btn" type="button" id="give">Thưởng cho ${S.sel.size} bạn</button></div>
    <h3 style="margin-top:16px">Vừa thưởng</h3><ul class="attn" style="gap:4px">${aw || '<li class="muted">Chưa có lượt thưởng.</li>'}</ul></div>
    <div class="card"><h2>Thêm bạn mới</h2><div class="row"><input type="text" id="nk" maxlength="40" placeholder="Tên gọi ở lớp (không ghi họ tên đầy đủ)" aria-label="Tên bạn mới" class="grow"><button class="btn" type="button" id="addk">Thêm</button></div>
    <p class="muted sm">Mỗi bạn có một link riêng. Sang mục Tài khoản con để chép link gửi ba mẹ qua Zalo hoặc in thẻ có QR.</p></div></div>
  <div class="card"><h2>Phiếu đổi quà</h2>${ord.length ? `<div class="att-scroll"><table class="tbl"><thead><tr><th>Bạn</th><th>Quà</th><th>Sao</th><th>Ngày</th><th>Trạng thái</th></tr></thead><tbody>${orows}</tbody></table></div>` : '<div class="empty">Chưa có phiếu đổi quà.</div>'}</div>`;
}

/* =====================================================================
   TÀI NGUYÊN
   ===================================================================== */
/* Flashcard để dạy: file PDF nằm trong Drive của chị Duyên, thư mục "Flashcard cho cô giáo - Pre B"; ai có link đều xem được.
   Dựng bằng cong-cu/flashcard/dung_flashcard.py: A4 ngang, mỗi thẻ 2 trang (lẻ = tranh, chẵn = từ Anh), in 2 mặt, lật theo cạnh ngắn. */
const FC_VIEW = id => 'https://drive.google.com/file/d/' + id + '/view?usp=drivesdk';
const FC_FOLDER = 'https://drive.google.com/drive/folders/1vBbfNdMz972e9Foi-rvJRn0jPI7GU7WN';
const FC_PREB = [
  ['Tuần mở đầu', 7, '1ylyz3A9h4yONyb1JO2-DorOW-9wiPpWM', 'hi, bye-bye, look, listen, clap, sing, dance'],
  ['Unit 1', 8, '12N_JrzMueiuR7YIY42Pwkc2jL901DeZu', 'hello, goodbye, teacher, friend, boy, girl, yes, no'],
  ['Unit 2', 13, '1h234sbl9wFgW36oU9buAAIzW2FH7SDEe', 'name, one, two, three, four, five, six, seven, eight, nine, ten, birthday, cake'],
  ['Unit 3', 8, '1xiJqGyWT81DscEGSvxTB9tIunvyAaXSF', 'mommy, daddy, baby, brother, sister, grandma, grandpa, family'],
  ['Unit 4', 8, '1SVcX8yEKQ3B6z4tYLl6NKN_DJlDFz4Q9', 'head, eyes, ears, nose, mouth, hands, feet, touch'],
  ['Unit 5', 7, '1Nr55i7EQAb_48-WZgPFgGkJ0C90uQVee', 'happy, sad, smile, angry, tired, sleepy, hungry'],
  ['Unit 6', 8, '1R45-uYED2luTA8OWd0rjBGPIxrJEpR2s', 'bag, book, pen, pencil, ruler, desk, sit down, stand up'],
  ['Unit 7', 8, '1UbSahFH3Pb31g8Gjr7PmRfINVJ-8Ip-w', 'bed, chair, table, sofa, door, window, bath, home'],
  ['Unit 8', 8, '17jqmFATn_DbaGwE5xN-hAVwZu_vjdlVj', 'cat, dog, bird, fish, rabbit, duck, horse, frog'],
  ['Unit 9', 7, '1IojweKzpJzZx3IBTOorf6w5gdapsMJtO', 'apple, banana, milk, water, juice, rice, egg'],
  ['Unit 10', 6, '1TqFhji-mbQhQli95BVsHaAOZ3yDv1XrI', 'sunny, hot, rainy, cloudy, windy, cold'],
  ['Unit 11', 8, '1NHuXarG_UvaWsnI6Sj2T16gPKZ9aL1Gd', 'red, blue, yellow, green, pink, orange, black, white'],
  ['Unit 12', 8, '1jShPXy04oTVcn8Lp_xR1d8lZ_zgd0REN', 'eleven, twelve, ball, thirteen, fourteen, toy, fifteen, how many']
];
const FC_KHAC = [
  ['Little Seed', 'A4 ngang 2 mặt · Unit 1–6 (166 trang)', '1Jrfg4HG_xYy5YxK2yAcYEXktuXdWqGSs'],
  ['Little Seed', 'A4 ngang 2 mặt · Unit 7–12 (166 trang)', '1mhKdAcfqdoVPfBtch4yWZ9s0XHJf6pZ_'],
  ['Little Seed', 'A5 dọc, xếp theo buổi (334 trang)', '1X7rUfTreytLWXohuQU122GQiLGrcKJHt'],
  ['Seedling', 'A4 ngang 2 mặt · Unit 1–6 (174 trang)', '1Em-AIxPe5hdx7vma6EsoUr4_Cpzievo5'],
  ['Seedling', 'A4 ngang 2 mặt · Unit 7–12 (162 trang)', '1rxdciGNJm1MWbv1FdpSU_exXmV-3dP3u'],
  ['Seedling', 'A5 dọc, xếp theo buổi (338 trang)', '1JIdMN-XUpQt5ddfGJkAEzCsqE4STFI-D']
];
/* Phiếu chơi trên lớp Pre B (25/12/2026): 30 gói PDF A4, mỗi buổi một file (bìa, trang hướng dẫn cho cô, phiếu của bé chỉ tiếng Anh, trang đáp án).
   Nằm trong Drive của chị Duyên: «1. PreB» › «Phiếu chơi trên lớp – Pre B»; ai có link chỉ xem. Bản CHỜ GIÁO VIÊN DUYỆT: chưa in thử, cô dạy buổi nào thì dùng thử buổi đó và báo chị.
   Dựng lại bằng bộ khuôn trong Project (claude/Khuon_PhieuLop_PreB_2512_*.py). Mỗi dòng: [buổi, unit, id file Drive, số phiếu, tên các phiếu]. */
const PH_FOLDER = 'https://drive.google.com/drive/folders/1MZ16iHWNdlWZI2eZIPW9HwGRayo87Kcg';
const PH_PREB = [
  [1, 'Tuần mở đầu', '1ksux4xjheLlIluOrEx1SW6Kp6Ky6qQ7u', 3, 'Bingo tranh, Nghe và khoanh, Lật cặp'],
  [2, 'Tuần mở đầu', '1OjkRelH2Aw95O4p9IoIVc8hmJo6qrbmH', 3, 'Tìm và khoanh, Nghe và khoanh, Nghe và tô'],
  [3, 'Unit 1', '1F3sqVRruhZ7lm_emxF0vb0XgMiIf2YSy', 5, 'Tìm và khoanh, Bingo tranh, Bong bóng Anna–Leo, Dải chỉ và nói, Lật cặp'],
  [4, 'Unit 1', '1a_tib4xyOl1OS5YI3HMTrxNlvrXJ7jgh', 5, 'Con nào mất, Nghe và khoanh, Dải truyện, Dải chỉ và nói, Nghe và tô'],
  [5, 'Unit 2', '1XYh5JPP7nLz1g1r-M7cFst1CzfW5PlsX', 5, 'Tìm và khoanh, Bingo tranh, Bong bóng Anna–Leo, Nghe tiếng, đánh số, Lật cặp'],
  [6, 'Unit 2', '1voXhvqC3EkItMsnCp9vUMQuZNJNLkLJj', 5, 'Nghe và khoanh, Nghe và tô, Dải truyện, Dải chỉ và nói, Phỏng vấn nhau'],
  [7, 'Unit 3', '11HmntckdrBnjOb-5z7nVrR9DOSO_0obp', 5, 'Tìm và khoanh, Bingo tranh, My Talk, Câu có tranh, Lật cặp'],
  [8, 'Unit 3', '1YieSY4krHeafm67q4IDNPg8AjwqLFF9O', 5, 'Con nào mất, Nghe và khoanh, Dải chỉ và nói, Thang câu, Nghe và tô'],
  [9, 'Unit 4', '1KEJJeixKmtas2yPQyOykSaojrWGNy2XM', 5, 'Tìm và khoanh, Đọc lệnh và làm, Bong bóng Anna–Leo, Nghe tiếng, đánh số, Phỏng vấn nhau'],
  [10, 'Unit 4', '1MOupSi9c944NG7JVg6I4AkqO6uGG0koY', 5, 'Nối câu với tranh, Bingo tranh, Dải truyện, Câu có tranh, Lật cặp'],
  [11, 'Unit 5', '1g3ELiO-C0BRHCjPoxzxBuiIMDUP_Idtq', 5, 'Con nào mất, Nghe và khoanh, My Talk, Tìm điểm khác, Nghe và tô'],
  [12, 'Unit 5', '10C2hNiS-sKZOkLBjot1b8NiItarQ6K3s', 5, 'Tìm và khoanh, Bingo tranh, Dải chỉ và nói, Nghe tiếng, đánh số, Phỏng vấn nhau'],
  [13, 'Unit 6', '1x_G_A8ZB84NrmZ5FjB79AjfG8GWTKl1Z', 5, 'Nghe và khoanh, Nghe và tô, Bong bóng Anna–Leo, Xếp thẻ thành câu, Cái mũ ma thuật'],
  [14, 'Unit 6', '1H0WwHHjEquTdeuPQ4StdVqfOT2xvdqaG', 5, 'Tìm và khoanh, Đọc lệnh và làm, Dải chỉ và nói, Nối câu với tranh, Phỏng vấn nhau'],
  [15, 'Ôn tập R1', '1YlFQCVKi2VxHzc1NPFVf8LVCTKLdoBo-', 4, 'Tìm và khoanh, Nghe và khoanh, Dải truyện, Lật cặp'],
  [16, 'Ôn tập R1', '1Ds5pnLmto_E5XsKn-SByMnJsgKyZ5YIt', 4, 'Câu có tranh, Nghe và tô, Dải chỉ và nói, Cái mũ ma thuật'],
  [17, 'Unit 7', '13ZQBN_PLeJczxXV9gzfMUs1OLmLJoeD9', 5, 'Nghe và khoanh, Đọc lệnh và làm, My Talk, Tìm điểm khác, Peek and Ask'],
  [18, 'Unit 7', '1Lh9zLjxKqkOE29QvoQGp91tPM8szeQSC', 5, 'Con nào mất, Bingo tranh, Dải truyện, Nối câu với tranh, Tìm bạn cùng con vật'],
  [19, 'Unit 8', '1By5tP2486h-XBsWnlP11aYvHtduNWawl', 5, 'Tìm và khoanh, Nghe và tô, Bong bóng Anna–Leo, Nghe tiếng, đánh số, Cái mũ ma thuật'],
  [20, 'Unit 8', '1WROcC7ao1pcSYvwJN4tKVe7dQiMjKFkA', 5, 'Nghe và khoanh, Đọc lệnh và làm, Magic Show, Thang câu, Phỏng vấn nhau'],
  [21, 'Unit 9', '1jABX1u_a76Jdi-Orar8Brkgyf6DgRV7z', 5, 'Tìm và khoanh, Bingo tranh, Dải chỉ và nói, Xếp thẻ thành câu, Lật cặp'],
  [22, 'Unit 9', '1Fnle8CUpPxRhPP_jGDJB3QRiR81c1V3F', 5, 'Nối câu với tranh, Nghe và tô, Dải truyện, Nghe tiếng, đánh số, Peek and Ask'],
  [23, 'Unit 10', '1WKZLhzZYZ9wix7beljkThwcjpvbYY3YA', 5, 'Con nào mất, Đọc lệnh và làm, My Talk, Tìm điểm khác, Cái mũ ma thuật'],
  [24, 'Unit 10', '1CP78v4AniYv6QVU30XcYJ8PAxE-ZqbJa', 5, 'Tìm và khoanh, Nghe và khoanh, Dải chỉ và nói, Thang câu, Tìm bạn cùng con vật'],
  [25, 'Unit 11', '1N2ECVbURPwrC97Q1kAaq3RlLaxVeYkIM', 5, 'Lật cặp, Nghe và tô, Dải truyện, Nối câu với tranh, Phỏng vấn nhau'],
  [26, 'Unit 11', '1uXdjFfThju5C73hwRIWYT0VjTHbPr_hv', 5, 'Con nào mất, Nghe và khoanh, Dải chỉ và nói, Nghe tiếng, đánh số, Nghe và tô'],
  [27, 'Unit 12', '1d3ykbO-PMBIq6kif-IiM-bthfXPGfd2S', 5, 'Nối câu với tranh, Bingo tranh, Bong bóng Anna–Leo, Thang câu, Peek and Ask'],
  [28, 'Unit 12', '19D_p3PKW2E626FcFItw1Oy88UO_J2Ls5', 5, 'Câu có tranh, Đọc lệnh và làm, My Talk, Xếp thẻ thành câu, Phỏng vấn nhau'],
  [29, 'Ôn tập R2', '1vfkkJ_cALNi6SIdFgDbvn6sP7yIwO0SL', 4, 'Bingo tranh, Nghe và khoanh, Magic Show, Bong bóng Anna–Leo'],
  [30, 'Ôn tập R2', '1AhFAlrv4pe4Umm-XWnkfOE9jIat-dYaN', 3, 'Lật cặp, Dải chỉ và nói, Phỏng vấn nhau']
];
function builtIn() {
  const w = WEB(), g = [], A = (nhom, ten, href, gc) => g.push({ nhom, ten, url: href, ghi_chu: gc || '' });
  A('Dạy trên lớp', 'Web dạy trên lớp Pre B (30 buổi, màn chiếu)', LOPWEB, 'Chọn tuần ở thanh đầu trang; mỗi tuần 2 buổi 60 phút, có đồng hồ buổi và khối');
  A('Phiếu chơi trên lớp Pre B (chờ duyệt)', 'Mở cả thư mục phiếu chơi trên lớp Pre B trên Drive', PH_FOLDER, 'Chờ cô duyệt dần khi dạy: mỗi file là một buổi (30 file). Trong file có bìa, trang hướng dẫn cách chạy trò chơi cho cô, phiếu A4 của bé (chỉ tiếng Anh) và trang đáp án. Chưa in thử: dạy buổi nào thì mở file buổi đó, thấy chỗ nào cần sửa thì báo chị Duyên');
  PH_PREB.forEach(f => A('Phiếu chơi trên lớp Pre B (chờ duyệt)', 'Buổi ' + f[0] + ' · ' + f[1] + ' · ' + f[3] + ' phiếu', FC_VIEW(f[2]), 'Chờ duyệt · ' + f[4]));
  A('Flashcard Pre B', 'Mở cả thư mục flashcard Pre B trên Drive', FC_FOLDER, 'Mỗi file một unit, A4 ngang. Mỗi thẻ 2 trang: trang lẻ là tranh, trang chẵn là từ tiếng Anh thật to. In 2 mặt, chọn lật theo cạnh ngắn (Flip on short edge)');
  FC_PREB.forEach(f => A('Flashcard Pre B', f[0] + ' · ' + f[1] + ' thẻ', FC_VIEW(f[2]), f[3]));
  FC_KHAC.forEach(f => A('Flashcard Little Seed · Seedling', f[0] + ' · ' + f[1], FC_VIEW(f[2]), 'Flashcard lớp offline ' + f[0] + ' (tệp PDF để in)'));
  A('Web của con', 'Web nhà Pre B (link chung)', w, 'Gửi ba mẹ link RIÊNG của từng con: lấy ở mục Tài khoản con hoặc Học sinh');
  A('Web của con', 'Bản xem trước cho giáo viên (mở hết các ngày)', w + '?thu=1', 'Giáo viên kiểm tra nội dung bài. Đừng thêm ?k=… để khỏi lẫn vào tiến độ của một bạn');
  return g;
}
function vTn() {
  const own = (S.d.tn || []), all = builtIn().concat(own.map(t => Object.assign({ own: 1 }, t)));
  const groups = []; all.forEach(r => { let g = groups.find(x => x.n === r.nhom); if (!g) groups.push(g = { n: r.nhom, l: [] }); g.l.push(r); });
  const order = ['Quản lý lớp', 'Dạy trên lớp', 'Phiếu chơi trên lớp Pre B (chờ duyệt)', 'Flashcard Pre B', 'Flashcard Little Seed · Seedling', 'Web của con'], gs = groups.sort((a, b) => { const x = order.indexOf(a.n), y = order.indexOf(b.n); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); });
  const names = [...new Set(own.map(t => t.nhom).concat(['Quản lý lớp', 'Tài liệu khoá học', 'Bài hát & video', 'Phụ huynh']))];
  const ed = S.tnEdit, e = ed && ed !== 'new' ? own.find(t => t.id === ed) || {} : {};
  const form = ed ? `<div class="card"><h2>${ed === 'new' ? 'Thêm link' : 'Sửa link'}</h2>
    <label class="f" for="tt">Tên hiển thị</label><input type="text" id="tt" value="${esc(e.ten || '')}" maxlength="100">
    <label class="f" for="tu">Link (https://…)</label><input type="url" id="tu" value="${esc(e.url || '')}">
    <div class="row"><div class="grow"><label class="f" for="tg">Nhóm</label><input type="text" id="tg" list="tgs" value="${esc(e.nhom || 'Tài liệu khoá học')}" maxlength="40"><datalist id="tgs">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
    <div><label class="f" for="to">Thứ tự</label><input type="number" id="to" value="${e.thu_tu || 0}" style="width:90px"></div></div>
    <label class="f" for="tk">Ghi chú</label><input type="text" id="tk" value="${esc(e.ghi_chu || '')}" maxlength="200">
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="tsave" data-id="${esc(ed === 'new' ? '' : ed)}">Lưu link</button><button class="ghost" type="button" id="tcancel">Huỷ</button></div></div>` : '';
  return `<div class="card"><div class="row"><h2 class="grow">Tài nguyên của lớp ${esc(LOPS[S.lop].ten)}</h2>${S.v3 ? '' : '<button class="btn" type="button" id="tnew">+ Thêm link</button>'}</div>
    <p class="muted sm" style="margin:0 0 12px">Các web của chương trình hiện sẵn. Link riêng (thư mục Drive, Sheet, nhóm Zalo, sách bài tập…) cô thêm ở đây; chúng lưu trong Google Sheet của cô, chỉ hiện sau khi đăng nhập.</p>
    ${gs.map(g => `<div class="rgrp"><h3>${esc(g.n)}</h3><div class="rlist">${g.l.map(r => `<div class="res"><a href="${esc(r.url)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><b>${esc(r.ten)}</b>${r.ghi_chu ? `<br><small>${esc(r.ghi_chu)}</small>` : ''}</a>${r.own ? `<div class="acts"><button class="ghost" type="button" data-tedit="${esc(r.id)}">Sửa</button><button class="ghost danger" type="button" data-tdel="${esc(r.id)}">Xoá</button></div>` : ''}</div>`).join('')}</div></div>`).join('')}
    <div class="rgrp"><h3>Mở nhanh theo buổi (30 buổi) và theo ngày học web (60 ngày)</h3><p class="muted sm">Bấm số buổi để mở web dạy đúng buổi đó; bấm số ngày để xem trước bài của ngày web.</p><div class="chips"><b class="muted sm" style="align-self:center">Buổi:</b>${KH().map(s => `<a class="ghost sm" style="padding:6px 10px;text-decoration:none" href="${LOPWEB}?u=${encodeURIComponent(s.u)}&b=${s.n}" target="_blank" rel="noopener" title="${esc(s.u)} · ${esc(s.vai)}">${s.n}</a>`).join('')}</div><div class="chips" style="margin-top:8px"><b class="muted sm" style="align-self:center">Ngày web:</b>${Array.from({ length: 60 }, (_, i) => `<a class="ghost sm" style="padding:6px 10px;text-decoration:none" href="${WEB()}?u=${encodeURIComponent(dayWeek(i + 1))}&ngay=${i + 1}&thu=1" target="_blank" rel="noopener">${i + 1}</a>`).join('')}</div></div>
    ${!own.length && !S.v3 ? '<div class="empty" style="margin-top:14px">Chưa có link riêng nào. Bấm “+ Thêm link” để thêm thư mục Drive của khoá học, Google Sheet, nhóm Zalo…</div>' : ''}</div>${form}`;
}

/* =====================================================================
   LỚP HỌC (bản 7): tạo lớp, xếp lớp, chuyển lớp
   ===================================================================== */
function lhOpts(cur) {
  return `<option value="" ${!cur || !lhOf(cur) ? 'selected' : ''}>Chưa xếp lớp</option>` + LH().map(l => `<option value="${esc(l.id)}" ${cur === l.id ? 'selected' : ''}>${esc(l.ten)}</option>`).join(''); }
async function moveKids(ids, lh) {
  if (!ids.length) return toast('Chọn ít nhất một bạn');
  const r = await call('qt_chuyen', { ids, lh }); if (!r.ok) return toast(r.err || 'Chưa chuyển được');
  toast(lh ? `Đã xếp ${r.n} bạn vào lớp ${lhName(lh)}` : `Đã đưa ${r.n} bạn về "Chưa xếp lớp"`); S.lhSel = new Set(); refresh(true);
}
function vLh() {
  if (!S.v7) return `<div class="card"><h2>Lớp học</h2><p>Mục này cần máy chủ bản 7. Cô mở Google Sheet quản lý → <b>Tiện ích mở rộng → Apps Script</b>, dán Code.gs mới, rồi <b>Triển khai → Quản lý triển khai → ✏️ → Phiên bản mới → Triển khai</b>. Link máy chủ giữ nguyên.</p></div>`;
  const ls = LH(), all = S.d.kids.filter(k => !k.tt), ed = S.lhEdit, e = ed && ed !== 'new' ? lhOf(ed) || {} : {};
  const cards = ls.map(l => { const ks = all.filter(k => k.lh === l.id), np = ks.filter(k => !k.link).length;
    return `<div class="lhcard ${S.lh === l.id ? 'on' : ''}"><div class="lhc-t"><b>${esc(l.ten)}</b><span class="chip g">${ks.length} bạn</span></div>
      <div class="muted sm">${esc(l.lich || 'Chưa ghi lịch học')}${l.khai_giang ? ' · khai giảng ' + dm(l.khai_giang) + '/' + l.khai_giang.slice(0, 4) : ''}</div>
      ${l.ghi_chu ? `<div class="sm" style="margin-top:4px">${esc(l.ghi_chu)}</div>` : ''}${np ? `<div class="sm" style="margin-top:4px"><span class="chip a">${np} bạn chưa có link</span></div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn sm" type="button" data-lhview="${esc(l.id)}">Xem lớp này</button><button class="ghost sm" type="button" data-lhedit="${esc(l.id)}">Sửa</button><button class="ghost sm danger" type="button" data-lhdel="${esc(l.id)}">Xoá</button></div></div>`; }).join('');
  const none = all.filter(k => !k.lh || !lhOf(k.lh)).length;
  const form = ed ? `<div class="card"><h2>${ed === 'new' ? 'Tạo lớp mới' : 'Sửa lớp ' + esc(e.ten || '')}</h2>
    <div class="row"><div class="grow"><label class="f" for="lht">Tên lớp</label><input type="text" id="lht" maxlength="60" value="${esc(e.ten || '')}" placeholder="Ví dụ: Pre B · Thứ 7 sáng · CES Cầu Giấy"></div>
    <div><label class="f" for="lhk">Ngày khai giảng</label><input type="date" id="lhk" value="${esc(e.khai_giang || '')}"></div></div>
    <label class="f" for="lhl">Lịch học</label><input type="text" id="lhl" maxlength="120" value="${esc(e.lich || '')}" placeholder="Ví dụ: Thứ 4 18:00 và Chủ nhật 9:00">
    <label class="f" for="lhg">Ghi chú (giáo viên, phòng học…)</label><input type="text" id="lhg" maxlength="300" value="${esc(e.ghi_chu || '')}">
    <div class="row" style="margin-top:10px"><button class="btn" type="button" id="lhsave" data-id="${esc(ed === 'new' ? '' : ed)}">${ed === 'new' ? 'Tạo lớp' : 'Lưu'}</button><button class="ghost" type="button" id="lhcancel">Huỷ</button></div></div>` : '';
  const F = S.lhFilt, list = all.filter(k => F === 'all' ? true : F === 'none' ? !k.lh || !lhOf(k.lh) : !!k.link).sort((a, b) => String(a.ten).localeCompare(String(b.ten), 'vi'));
  const sel = list.filter(k => S.lhSel.has(k.id));
  const rows = list.map(k => `<tr><td><input type="checkbox" data-lhpick="${esc(k.id)}" ${S.lhSel.has(k.id) ? 'checked' : ''} aria-label="Chọn ${esc(k.ten)}"></td>
    <td><b>${esc(k.ten)}</b><br><span class="muted sm">${esc(k.id)}</span></td><td>${k.link ? '<span class="chip g">có link</span>' : '<span class="chip a">chưa có link</span>'}</td>
    <td><select data-lhmv="${esc(k.id)}" aria-label="Lớp của ${esc(k.ten)}">${lhOpts(k.lh)}</select></td></tr>`).join('');
  return `<div class="card"><div class="row"><h2 class="grow">Lớp học · Pre B</h2><button class="btn" type="button" id="lhnew">+ Tạo lớp mới</button></div>
    <p class="muted sm" style="margin:0 0 12px">Nhiều lớp ở CES dùng chung web Pre B. Mỗi bạn thuộc một lớp; chọn lớp ở ô <b>Lớp</b> trên đầu trang để mọi mục (tổng quan, điểm danh, sao, tài khoản) chỉ hiện các bạn của lớp đó.</p>
    ${ls.length ? `<div class="lhgrid">${cards}</div>` : '<div class="empty">Chưa có lớp nào. Bấm “+ Tạo lớp mới”.</div>'}
    ${none ? `<p class="sm" style="margin-top:10px"><span class="chip a">${none} bạn chưa xếp lớp</span></p>` : ''}</div>${form}
  <div class="card"><div class="row"><h2 class="grow">Xếp lớp và chuyển lớp</h2>
    <div class="chips"><button type="button" data-lhf="link" aria-pressed="${F === 'link'}">Đã có link</button><button type="button" data-lhf="none" aria-pressed="${F === 'none'}">Chưa xếp lớp</button><button type="button" data-lhf="all" aria-pressed="${F === 'all'}">Tất cả</button></div></div>
    <p class="muted sm">Đổi lớp của từng bạn ở cột Lớp, hoặc chọn nhiều bạn rồi chuyển một lần. Chuyển lớp không làm mất sao, tiến độ web hay lịch sử điểm danh của con.</p>
    ${LH().length ? `<div class="row lhbulk"><button class="ghost sm" type="button" id="lhall">${sel.length === list.length && list.length ? 'Bỏ chọn hết' : 'Chọn hết'}</button><span class="sm">Chuyển <b>${sel.length}</b> bạn đã chọn sang</span><select id="lhto" style="width:auto">${lhOpts(S.lh && S.lh !== '_none' ? S.lh : (LH()[0] || {}).id)}</select><button class="btn sm" type="button" id="lhgo" ${sel.length ? '' : 'disabled'}>Chuyển</button></div>` : '<p class="muted">Tạo ít nhất một lớp để xếp các bạn vào.</p>'}
    ${list.length ? `<div class="att-scroll"><table class="tbl"><thead><tr><th></th><th>Con</th><th>Link</th><th>Lớp</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty">Không có bạn nào trong nhóm này. Tạo tài khoản và link riêng cho các con ở mục <b>Tài khoản con</b>.</div>'}</div>`;
}
function bindLh(root) {
  if (S.tab !== 'lh' || !S.v7) return;
  const nw = $('#lhnew', root); if (nw) nw.onclick = () => { S.lhEdit = 'new'; draw(); $('#lht').focus(); };
  $$('[data-lhedit]', root).forEach(b => b.onclick = () => { S.lhEdit = b.dataset.lhedit; draw(); $('#lht').focus(); });
  const c = $('#lhcancel', root); if (c) c.onclick = () => { S.lhEdit = null; draw(); };
  const sv = $('#lhsave', root); if (sv) sv.onclick = async () => { const ten = $('#lht').value.trim(); if (!ten) return toast('Nhập tên lớp'); sv.disabled = true;
    const r = await call('qt_lh_luu', { id: sv.dataset.id, ten, lich: $('#lhl').value.trim(), khai_giang: $('#lhk').value, ghi_chu: $('#lhg').value.trim() }); sv.disabled = false;
    if (!r.ok) return toast(r.err || 'Chưa lưu được'); toast(sv.dataset.id ? 'Đã lưu lớp' : 'Đã tạo lớp ' + ten); S.lhEdit = null; refresh(true); };
  $$('[data-lhdel]', root).forEach(b => b.onclick = async () => { const l = lhOf(b.dataset.lhdel); if (!confirm(`Xoá lớp ${l.ten}? Chỉ xoá được khi lớp không còn bạn nào.`)) return;
    const r = await call('qt_lh_xoa', { id: l.id }); if (!r.ok) return toast(r.err || 'Chưa xoá được'); if (S.lh === l.id) { S.lh = ''; store.set('qtl-lh-' + S.lop, ''); } toast('Đã xoá lớp'); refresh(true); });
  $$('[data-lhview]', root).forEach(b => b.onclick = () => { S.lh = b.dataset.lhview; store.set('qtl-lh-' + S.lop, S.lh); S.tab = 'tq'; S.kid = ''; S.dd = null; draw(); scrollTo(0, 0); });
  $$('[data-lhf]', root).forEach(b => b.onclick = () => { S.lhFilt = b.dataset.lhf; S.lhSel = new Set(); draw(); });
  $$('[data-lhpick]', root).forEach(x => x.onchange = () => { x.checked ? S.lhSel.add(x.dataset.lhpick) : S.lhSel.delete(x.dataset.lhpick); keepDraw(); });
  const al = $('#lhall', root); if (al) al.onclick = () => { const ids = $$('[data-lhpick]', root).map(x => x.dataset.lhpick); if (ids.every(i => S.lhSel.has(i))) S.lhSel = new Set(); else ids.forEach(i => S.lhSel.add(i)); keepDraw(); };
  const go = $('#lhgo', root); if (go) go.onclick = () => moveKids([...S.lhSel], $('#lhto').value);
  $$('[data-lhmv]', root).forEach(x => x.onchange = () => moveKids([x.dataset.lhmv], x.value));
}

/* =====================================================================
   SỰ KIỆN
   ===================================================================== */
function bind() {
  const root = $('#main');
  $$('[data-kid]', root).forEach(el => { const go = () => { S.kid = el.dataset.kid; S.tab = 'hs'; draw(); scrollTo(0, 0); }; el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
  $$('[data-go-dd]', root).forEach(el => el.onclick = e => { e.preventDefault(); ddInit(+el.dataset.goDd); S.tab = 'dd'; draw(); scrollTo(0, 0); });
  const kq = $('#kq'); if (kq) kq.oninput = () => { S.q = kq.value; const p = kq.selectionStart; draw(); const n = $('#kq'); n.focus(); n.setSelectionRange(p, p); };
  $$('[data-filt]', root).forEach(b => b.onclick = () => { S.filt = b.dataset.filt; draw(); });
  const bk = $('[data-back]', root); if (bk) bk.onclick = () => { S.kid = ''; draw(); };
  $$('[data-copy]', root).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); toast('Đã chép link. Dán vào Zalo gửi ba mẹ nhé.'); } catch (e) { prompt('Chép link này:', b.dataset.copy); } });
  $$('[data-ren]', root).forEach(b => b.onclick = async () => { const k = S.d.kids.find(x => x.id === b.dataset.ren), t = prompt('Tên gọi ở lớp:', k.ten); if (!t || !t.trim()) return; const r = await call('qt_hs', { id: k.id, ten: t.trim() }); if (!r.ok) return toast(r.err || 'Chưa đổi được'); toast('Đã đổi tên'); refresh(true); });
  $$('[data-tt]', root).forEach(b => b.onclick = async () => { const r = await call('qt_hs', { id: b.dataset.tt, tt: b.dataset.v }); if (!r.ok) return toast(r.err || 'Chưa lưu được'); toast(b.dataset.v ? 'Đã đánh dấu nghỉ học (không tính vào sĩ số và cảnh báo)' : 'Đã cho học lại'); refresh(true); });
  $$('[data-addnote]', root).forEach(b => b.onclick = async () => { const nd = $('#nt').value.trim(); if (!nd) return toast('Chưa có nội dung ghi chú'); b.disabled = true;
    const r = await call('qt_gc_them', { kid: b.dataset.addnote, loai: $('#nl').value, buoi: $('#nb').value, noi_dung: nd, chia_se: $('#ncs') && $('#ncs').checked ? '1' : '' }); b.disabled = false; if (!r.ok) return toast(r.err || 'Chưa lưu được'); toast('Đã lưu ghi chú'); refresh(true); });
  $$('[data-delnote]', root).forEach(b => b.onclick = async () => { if (!confirm('Xoá ghi chú này?')) return; await call('qt_gc_xoa', { id: b.dataset.delnote }); toast('Đã xoá'); refresh(true); });
  $$('[data-share]', root).forEach(b => b.onclick = async () => { const r = await call('qt_gc_chia', { id: b.dataset.share, v: b.dataset.v }); if (!r.ok) return toast(r.err || 'Chưa lưu được'); toast(b.dataset.v === '1' ? 'Con và ba mẹ sẽ thấy nhận xét này' : 'Đã ẩn khỏi Bảng của con'); refresh(true); });
  const mv = $('[data-mv]', root); if (mv) mv.onchange = () => moveKids([mv.dataset.mv], mv.value);
  bindDd(root); bindSq(root); bindTn(root); bindTk(root); bindLh(root);
}
function bindDd(root) {
  const dd = S.dd; if (!dd || S.tab !== 'dd') return;
  const ds = $('#ds'); if (!ds) return;
  ds.onchange = () => { if (dd.dirty && !confirm('Buổi này có thay đổi chưa lưu. Chuyển buổi khác?')) { ds.value = dd.n; return; } ddInit(+ds.value); draw(); };
  $('#dn').onchange = e => { dd.ngay = e.target.value; dd.dirty = true; };
  $('#dq').onchange = e => { dd.da_day = e.target.checked; dd.dirty = true; };
  $('#dg').oninput = e => { dd.ghi_chu = e.target.value; dd.dirty = true; };
  $$('[data-cm]', root).forEach(b => b.onclick = () => { const [k, c] = b.dataset.cm.split('|'), r = dd.rows[k]; r.cm = r.cm === c ? '' : c;
    if (c === 'v' || c === 'p') { if (r.cm === c) { r.tg = r.en = r.zh = r.bt = ''; } } dd.dirty = true; keepDraw(); });
  $$('[data-lv]', root).forEach(b => b.onclick = () => { const [k, f] = b.dataset.lv.split('|'), r = dd.rows[k], v = r[f] === '' ? 1 : r[f] >= 3 ? '' : r[f] + 1; r[f] = v; if (v !== '' && !r.cm) r.cm = 'c'; dd.dirty = true; keepDraw(); });
  $$('[data-nt]', root).forEach(i => i.oninput = () => { dd.rows[i.dataset.nt].note = i.value; dd.dirty = true; });
  const all = $('#allc'); if (all) all.onclick = () => { Object.values(dd.rows).forEach(r => { if (!r.cm) r.cm = 'c'; }); dd.dirty = true; keepDraw(); };
  const kgs = $('#kgs'); if (kgs) kgs.onclick = async () => { const v = $('#kg').value, lc = lhCur(); const r = lc ? await call('qt_lh_luu', { id: lc.id, ten: lc.ten, lich: lc.lich, ghi_chu: lc.ghi_chu, khai_giang: v }) : await call('qt_lop', { khai_giang: v }); if (!r.ok) return toast(r.err || 'Chưa lưu được'); toast('Đã lưu ngày khai giảng'); refresh(true); };
  const sv = $('#dsave'); if (sv) sv.onclick = async () => { sv.disabled = true; sv.textContent = 'Đang lưu…';
    const rows = Object.entries(dd.rows).map(([kid, r]) => Object.assign({ kid }, r)).filter(r => r.cm || r.tg || r.en || r.zh || r.bt || r.note);
    const r = await call('qt_buoi', { buoi: dd.n, ngay: dd.ngay, da_day: dd.da_day, ghi_chu: dd.ghi_chu, rows, lh: (lhCur() || {}).id || '' });
    if (!r.ok) { sv.disabled = false; sv.textContent = `Lưu buổi ${dd.n}`; return toast(r.err || 'Chưa lưu được'); }
    dd.dirty = false; toast(`Đã lưu buổi ${dd.n} (${r.n} bạn)`); const n = dd.n; await load(); ddInit(n); draw(); };
}
function keepDraw() { const y = scrollY, sc = $('.att-scroll'), x = sc ? sc.scrollLeft : 0; draw(); scrollTo(0, y); const s2 = $('.att-scroll'); if (s2) s2.scrollLeft = x; }
function bindSq(root) {
  $$('[data-pick]', root).forEach(b => b.onclick = () => { const id = b.dataset.pick; S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); S.n = +$('#sn').value || 1; S.why = $('#sw').value; keepDraw(); });
  const pa = $('#pall'); if (pa) pa.onclick = () => { derive().active.forEach(k => S.sel.add(k.id)); S.n = +$('#sn').value || 1; S.why = $('#sw').value; draw(); };
  const pn = $('#pnone'); if (pn) pn.onclick = () => { S.sel.clear(); draw(); };
  const gv = $('#give'); if (gv) gv.onclick = async () => { if (!S.sel.size) return toast('Chọn ít nhất một bạn'); const n = Math.max(1, Math.min(10, +$('#sn').value || 1)), why = $('#sw').value.trim();
    gv.disabled = true; const r = await call('qt_award', { ids: [...S.sel].join(','), n, why }); gv.disabled = false; if (!r.ok) return toast(r.err || 'Chưa thưởng được');
    toast(`Đã thưởng ${n}⭐ cho ${r.n} bạn`); S.sel.clear(); S.n = n; S.why = why || WHY[0]; refresh(true); };
  $$('[data-un]', root).forEach(b => b.onclick = async () => { await call('qt_unaward', { aid: b.dataset.un }); toast('Đã huỷ lượt thưởng'); refresh(true); });
  $$('[data-o]', root).forEach(b => b.onclick = async () => { await call('qt_order', { code: b.dataset.o, st: b.dataset.st }); toast(b.dataset.st === 'da_trao' ? 'Đã ghi: cô đã trao quà' : 'Đã ghi: không duyệt, sao hoàn lại cho bạn'); refresh(true); });
  const ak = $('#addk'); if (ak) ak.onclick = async () => { const t = $('#nk').value.trim(); if (!t) return toast('Nhập tên gọi của bạn'); const r = await call('qt_addkid', { ten: t, lh: (lhCur() || {}).id || '' }); if (!r.ok) return toast(r.err || 'Chưa thêm được'); toast('Đã thêm bạn. Link riêng ở mục Tài khoản con.'); await refresh(true); S.kid = r.id; };
}
function bindTn(root) {
  const nw = $('#tnew'); if (nw) nw.onclick = () => { S.tnEdit = 'new'; draw(); $('#tt').focus(); };
  $$('[data-tedit]', root).forEach(b => b.onclick = () => { S.tnEdit = b.dataset.tedit; draw(); $('#tt').focus(); });
  $$('[data-tdel]', root).forEach(b => b.onclick = async () => { if (!confirm('Xoá link này khỏi kho tài nguyên?')) return; await call('qt_tn_xoa', { id: b.dataset.tdel }); toast('Đã xoá'); refresh(true); });
  const c = $('#tcancel'); if (c) c.onclick = () => { S.tnEdit = null; draw(); };
  const sv = $('#tsave'); if (sv) sv.onclick = async () => { const url = $('#tu').value.trim(); if (!/^https?:\/\//i.test(url)) return toast('Link phải bắt đầu bằng https://');
    const r = await call('qt_tn_luu', { id: sv.dataset.id, ten: $('#tt').value.trim() || url, url, nhom: $('#tg').value.trim() || 'Khác', thu_tu: $('#to').value, ghi_chu: $('#tk').value.trim() });
    if (!r.ok) return toast(r.err || 'Chưa lưu được'); S.tnEdit = null; toast('Đã lưu link'); refresh(true); };
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; if (S.tab === 'hs') S.kid = S.kid; draw(); scrollTo(0, 0); }
});
$('#logout').onclick = () => { setTok(''); S.d = null; S.toi = null; login(); };

/* =====================================================================
   MÁY CHỦ GIẢ cho ?demo=1 (localStorage)
   ===================================================================== */
/* =====================================================================
   TÀI KHOẢN CÁC CON: PIN 4 số, máy đã nhớ, in thẻ (có QR)
   ===================================================================== */
const kidLink = id => { const k = (S.d && S.d.kids.find(x => x.id === id)) || {}, base = location.origin + location.pathname.replace(/quan-tri\/.*$/, '');
  return k.link ? base + 'nha/?k=' + k.link : ''; };   // link riêng của con: mở là học, không cần PIN
const tAgo = t => { if (!t) return ''; const n = Math.round((Date.now() - t) / 864e5); return n <= 0 ? 'hôm nay' : n + ' ngày trước'; };
function vTk() {
  const kids = S.d.kids.filter(k => !k.tt && inLh(k)), lc = lhCur();
  const sel = kids.filter(k => S.tkSel.has(k.id));
  const rows = kids.map(k => {
    return `<tr><td><input type="checkbox" data-tksel="${esc(k.id)}" ${S.tkSel.has(k.id) ? 'checked' : ''} aria-label="Chọn ${esc(k.ten)}"></td>
      <td><b>${esc(k.ten)}</b><br><span class="muted sm">${esc(k.id)}</span></td>
      <td>${k.link ? `<code class="lnk">${esc(kidLink(k.id).replace(/^https?:\/\//, ''))}</code><div class="row" style="gap:4px;margin-top:4px"><button class="ghost sm" type="button" data-lkcp="${esc(k.id)}">📋 Chép link</button><button class="ghost sm" type="button" data-lknew="${esc(k.id)}">Đổi link</button></div>` : `<button class="ghost sm" type="button" data-lknew="${esc(k.id)}">Tạo link riêng</button>`}</td>
      <td class="sm muted">${k.cuoi ? 'học web ' + dm(k.cuoi) : 'chưa mở web'}${k.ngay ? `<br>${k.ngay}/60 ngày` : ''}</td></tr>`; }).join('');
  return `<div class="card"><h2>Tài khoản các con · ${LOPS[S.lop].ten}</h2>
    <p class="muted">Mỗi con có <b>một link riêng</b>. Ba mẹ mở link (hoặc quét QR trên thẻ) là vào học ngay, không cần đăng nhập; tiến độ lưu theo con, đổi máy vẫn giữ. Lộ link thì bấm <b>Đổi link</b>: link cũ hết dùng.</p>
    <div class="row"><textarea id="tkNew" rows="3" placeholder="Dán danh sách tên, mỗi dòng một bạn (chỉ tên gọi ở lớp)" style="flex:1;min-width:200px">${esc(S.tkNew)}</textarea><button class="btn" type="button" id="tkAdd">➕ Tạo tài khoản</button></div>
    ${S.v7 && LH().length ? `<p class="muted sm">${lc ? `Các bạn mới sẽ vào lớp <b>${esc(lc.ten)}</b>.` : 'Các bạn mới chưa có lớp. Chọn một lớp ở ô <b>Lớp</b> trên đầu trang trước khi tạo để xếp luôn, hoặc xếp sau ở mục Lớp học.'}</p>` : ''}
    <p class="muted sm">Lưu ý: chỉ nhập tên gọi ở lớp. Cô nên xin ba mẹ đồng ý cho con dùng web và lưu tiến độ học (có thể ghi sẵn vào phiếu đăng ký).</p></div>
  <div class="card"><div class="row"><h3 class="grow">Danh sách (${kids.length})</h3>
    <button class="ghost" type="button" id="tkAll">${sel.length === kids.length && kids.length ? 'Bỏ chọn hết' : 'Chọn hết'}</button>
    ${kids.some(k => !k.link) ? `<button class="ghost" type="button" id="tkLinkAll">Tạo link cho ${kids.filter(k => !k.link).length} bạn chưa có</button>` : ''}
    <button class="btn" type="button" id="tkPrint" ${sel.length ? '' : 'disabled'}>🖨️ In thẻ (${sel.length})</button></div>
    ${kids.length ? `<div class="att-scroll"><table class="tbl tk"><thead><tr><th></th><th>Con</th><th>Link riêng</th><th>Học web</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty">Chưa có bạn nào.</div>'}
    <p class="muted sm">Gửi link riêng cho từng ba mẹ qua Zalo (nhắn riêng) hoặc in thẻ có QR phát tại lớp. Đừng đăng link lên nhóm chung: ai có link là vào được bài của con.</p></div>`;
}
function bindTk(root) {
  const tk = $('#tkNew', root); if (tk) tk.oninput = () => { S.tkNew = tk.value; };
  const add = $('#tkAdd', root); if (add) add.onclick = async () => { const names = S.tkNew.split('\n').map(x => x.trim()).filter(Boolean); if (!names.length) return toast('Chưa có tên nào');
    add.disabled = true; const r = await call('qt_kids_them', { ten: names, lh: (lhCur() || {}).id || '' }); add.disabled = false; if (!r.ok) return toast(r.err || 'Chưa tạo được');
    S.tkNew = ''; (r.kids || []).forEach(k => S.tkSel.add(k.id)); toast(`Đã tạo ${r.kids.length} tài khoản. Các bạn mới đã được chọn sẵn để in thẻ.`); refresh(true); };
  $$('[data-tksel]', root).forEach(c => c.onchange = () => { c.checked ? S.tkSel.add(c.dataset.tksel) : S.tkSel.delete(c.dataset.tksel); draw(); });
  const all = $('#tkAll', root); if (all) all.onclick = () => { const ks = S.d.kids.filter(k => !k.tt && inLh(k)); if (ks.every(k => S.tkSel.has(k.id))) S.tkSel.clear(); else ks.forEach(k => S.tkSel.add(k.id)); draw(); };
  const la = $('#tkLinkAll', root); if (la) la.onclick = async () => { const ids = S.d.kids.filter(k => !k.tt && inLh(k) && !k.link).map(k => k.id); const r = await call('qt_link', { ids }); if (!r.ok) return toast(r.err || 'Chưa tạo được'); toast(`Đã tạo link cho ${r.kids.length} bạn`); refresh(true); };
  $$('[data-lkcp]', root).forEach(b => b.onclick = async () => { const k = S.d.kids.find(x => x.id === b.dataset.lkcp); const t = `Link học web của ${k.ten}: ${kidLink(k.id)}\nBa mẹ mở link này là con vào học ngay, không cần đăng nhập. Xin giữ link riêng cho con nhé.`;
    try { await navigator.clipboard.writeText(t); toast('Đã chép link của ' + k.ten); } catch (e) { prompt('Chép link:', kidLink(k.id)); } });
  $$('[data-lknew]', root).forEach(b => b.onclick = async () => { const k = S.d.kids.find(x => x.id === b.dataset.lknew); if (k.link && !confirm(`Đổi link của ${k.ten}? Link cũ sẽ không vào được nữa, cần gửi link mới cho ba mẹ.`)) return;
    const r = await call('qt_link', { ids: [k.id] }); if (!r.ok) return toast(r.err || 'Chưa đổi được'); toast('Đã tạo link mới cho ' + k.ten); refresh(true); });
  const pr = $('#tkPrint', root); if (pr) pr.onclick = () => printCards([...S.tkSel].map(id => S.d.kids.find(k => k.id === id)).filter(Boolean));
}
function qrSvg(text) {
  if (typeof qrcode !== 'function') return '';
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), c = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + c},${y + c}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * c} ${n + 2 * c}" shape-rendering="crispEdges" role="img" aria-label="Mã QR mở web của con"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
function printCards(kids) {
  if (!kids.length) return;
  const miss = kids.filter(k => !k.link); if (miss.length) { toast(`${miss.length} bạn chưa có link riêng. Tạo link rồi in lại nhé.`); return; }
  let box = $('#printarea'); if (!box) { box = document.createElement('div'); box.id = 'printarea'; document.body.appendChild(box); }
  box.innerHTML = kids.map(k => `<div class="pcard"><div class="pc-h"><b>${esc(LOPS[S.lop].ten)} · Anh – Trung</b><span>Thẻ học web của ${esc(k.ten)}</span></div>
    <div class="pc-b"><div class="pc-qr">${qrSvg(kidLink(k.id))}</div><div class="pc-t"><div>Con: <b>${esc(k.ten)}</b></div><small>Quét mã QR hoặc mở link cô gửi là vào học ngay, không cần đăng nhập.</small></div></div>
    <p>Xin ba mẹ giữ thẻ và link riêng cho con, đừng chia sẻ cho bạn khác. Số ngày đã học và nhận xét cô chia sẻ xem ở nút <b>Bảng của con</b> trên web.</p></div>`).join('');
  document.body.classList.add('printing'); setTimeout(() => { window.print(); }, 80);
}
window.addEventListener('afterprint', () => { document.body.classList.remove('printing'); const b = $('#printarea'); if (b) b.innerHTML = ''; });

/* =====================================================================
   MÁY CHỦ GIẢ cho ?demo=1 (localStorage): đủ các lệnh qt_* như máy chủ thật, dữ liệu ví dụ của một lớp Pre B
   ===================================================================== */
function mockDb() {
  const key = 'qtl-demo-pb'; let d; try { d = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  if (d) return d;
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const names = ['Minh An', 'Gia Khôi', 'Bảo Linh', 'Tuệ Lâm', 'Hà My', 'Đức Anh', 'Khánh Vy', 'Nhật Minh', 'Bảo Châu', 'Quang Huy'];
  const WK = []; KH().forEach(s => { if (!WK.includes(s.u)) WK.push(s.u); });
  const now = Date.now();
  d = { lh: [{ id: 'LDEMO', ten: 'Pre B · Thứ 7 sáng (ví dụ)', lich: 'Thứ 4 18:00 và Thứ 7 9:00', khai_giang: '', ghi_chu: '' }], kids: [], awards: [], orders: [], hs: [], bl: [], gc: [], tn: [], cfg: { ten_lop: 'Pre B', khai_giang: ymd(new Date(now - 17 * 864e5)) } };
  names.forEach((n, i) => { const ngay = Math.max(0, Math.round(5 + rnd() * 6 - (i === 2 ? 4 : 0))), dsc = i === 2 ? 7 : Math.floor(rnd() * 4), tuan = {}; let r = ngay;
    WK.forEach(u => { const x = Math.min(4, r); if (x > 0) tuan[u] = x; r -= 4; });
    const web = ngay + Math.round(rnd() * 8);
    d.kids.push({ id: 'DMPB' + (i + 1), link: 'demopb' + (i + 1) + 'xyz', lop: 'pb', ten: n + ' (ví dụ)', tao: now, web, vi: web, ngay, cuoi: ymd(new Date(now - dsc * 864e5)), luu: now, tt: '', lh: i < 8 ? 'LDEMO' : '', tuan }); });
  [1, 2, 3, 4, 5].forEach(b => { d.bl.push({ buoi: b, ngay: ymd(new Date(now - (17 - b * 3) * 864e5)), da_day: true, ghi_chu: b === 2 ? 'Chưa kịp trò Bingo' : '', lh: '' });
    d.kids.forEach((k, i) => { const vang = (i === 2 && b >= 4) || (i === 5 && b === 2); const l = () => 1 + Math.floor(rnd() * 3);
      d.hs.push({ buoi: b, kid: k.id, cm: vang ? (i === 5 ? 'p' : 'v') : (rnd() < .1 ? 't' : 'c'), tg: vang ? '' : (i === 4 ? 1 : l()), en: vang ? '' : l(), zh: vang ? '' : l(), bt: vang ? '' : l(), note: '' }); }); });
  d.awards.push({ id: 'A1', kid: d.kids[0].id, n: 5, why: 'Phát biểu hăng hái', at: now - 864e5, huy: false });
  d.orders.push({ code: 'Q1', kid: d.kids[1].id, ten: d.kids[1].ten, qua: 'g1', ten_qua: 'Bộ sticker hoạt hình', sao: 60, at: now - 3600e3, st: 'cho', note: '' });
  d.gc.push({ id: 'N1', kid: d.kids[2].id, buoi: 3, loai: 'phu_huynh', nd: 'Ba mẹ báo con ốm, sẽ học bù ở nhà.', at: now - 2 * 864e5, cs: false });
  d.tn.push({ id: 'T1', nhom: 'Tài liệu khoá học', ten: 'Thư mục sách bài tập (ví dụ)', url: 'https://drive.google.com/', ghi_chu: 'Link ví dụ', thu_tu: 1 });
  return d;
}
function mock(q) {
  const d = mockDb(), save = () => { try { localStorage.setItem('qtl-demo-pb', JSON.stringify(d)); } catch (e) {} };
  const id = p => p + Math.random().toString(36).slice(2, 8).toUpperCase(), lnk = () => Math.random().toString(36).slice(2, 12);
  /* tài khoản xem thử: demo / 2468 (quản trị); tài khoản tạo thêm ở mục Nhân sự dùng mật khẩu đã đặt */
  let T; try { T = JSON.parse(localStorage.getItem('qtl-demo-tk')); } catch (e) {}
  if (!T) T = [{ id: 'UDEMO', ten_dn: 'demo', ho_ten: 'Quản trị CES (ví dụ)', vai: 'qt', lh: [], p: '2468', khoa: false, dn_cuoi: 0 }];
  const saveT = () => { try { localStorage.setItem('qtl-demo-tk', JSON.stringify(T)); } catch (e) {} }, tkO = u => ({ id: u.id, ten_dn: u.ten_dn, ho_ten: u.ho_ten, vai: u.vai, lh: u.lh, khoa: !!u.khoa, dn_cuoi: u.dn_cuoi || 0 });
  if (q.action === 'qt_dn') { const u = T.find(x => x.ten_dn === String(q.u || '').trim().toLowerCase() && !x.khoa); if (!u || u.p !== q.p) return { ok: false, err: 'Sai tên đăng nhập hoặc mật khẩu' }; u.dn_cuoi = Date.now(); saveT(); return { ok: true, tok: 'demo.' + u.id, toi: tkO(u) }; }
  if (q.action === 'qt_tk_dau') return { ok: false, err: 'Bản xem thử đã có tài khoản: demo / 2468' };
  const me = T.find(x => 'demo.' + x.id === q.tok && !x.khoa); if (!me) return { ok: false, het: true, err: 'Phiên đăng nhập đã hết. Đăng nhập lại nhé.' };
  const ad = me.vai === 'qt', lhOk = lh => ad || me.lh.includes(lh), lhAll = () => d.lh.map(l => ({ id: l.id, khoa: 'pb', ten: l.ten }));
  if (/^qt_tk_/.test(q.action) && !ad) return { ok: false, err: 'Tài khoản này không làm được việc này' };
  switch (q.action) {
    case 'qt_tai': { if (!ad && !d.lh.some(l => lhOk(l.id))) return { ok: false, khong_lop: true, err: 'Tài khoản này chưa được giao lớp nào' };
      const o = Object.assign({ ok: true, v: 11, td: [], hl: [], toi: tkO(me), lh_all: lhAll().filter(l => lhOk(l.id)) }, JSON.parse(JSON.stringify(d)));
      if (!ad) { o.kids = o.kids.filter(k => lhOk(k.lh)); const ids = new Set(o.kids.map(k => k.id)); o.lh = o.lh.filter(l => lhOk(l.id)); ['hs', 'gc', 'awards', 'orders'].forEach(f => o[f] = (o[f] || []).filter(x => ids.has(x.kid))); }
      return o; }
    case 'qt_tk_ds': return { ok: true, tk: T.map(tkO), lh_all: lhAll() };
    case 'qt_tk_luu': { const vai = ['qt', 'gv', 'ql'].includes(q.vai) ? q.vai : 'gv', lh = q.lh || [];
      if (q.id) { const u = T.find(x => x.id === q.id); if (!u) return { ok: false, err: 'Không có tài khoản này' }; if (u.id === me.id && vai !== 'qt') return { ok: false, err: 'Không tự bỏ quyền quản trị của mình được' };
        Object.assign(u, { ho_ten: q.ho_ten || u.ho_ten, vai, lh }); if (q.p) { if (q.p.length < 6) return { ok: false, err: 'Mật khẩu cần ít nhất 6 ký tự' }; u.p = q.p; } saveT(); return { ok: true }; }
      const u = String(q.ten_dn || '').trim().toLowerCase(); if (!/^[a-z0-9._-]{3,30}$/.test(u)) return { ok: false, err: 'Tên đăng nhập 3–30 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch' };
      if (T.some(x => x.ten_dn === u)) return { ok: false, err: 'Tên đăng nhập này đã có người dùng' }; if (String(q.p || '').length < 6) return { ok: false, err: 'Mật khẩu cần ít nhất 6 ký tự' }; if (!String(q.ho_ten || '').trim()) return { ok: false, err: 'Nhập họ tên người dùng' };
      const o = { id: id('U'), ten_dn: u, ho_ten: q.ho_ten.trim(), vai, lh, p: q.p, khoa: false }; T.push(o); saveT(); return { ok: true, id: o.id }; }
    case 'qt_tk_khoa': { if (q.id === me.id) return { ok: false, err: 'Không tự khoá tài khoản của mình được' }; const u = T.find(x => x.id === q.id); if (u) u.khoa = !!+q.khoa; saveT(); return { ok: true }; }
    case 'qt_mk': { if (q.cu !== me.p) return { ok: false, err: 'Mật khẩu cũ chưa đúng' }; if (String(q.moi || '').length < 6) return { ok: false, err: 'Mật khẩu mới cần ít nhất 6 ký tự' }; me.p = q.moi; saveT(); return { ok: true, tok: 'demo.' + me.id }; }
    case 'qt_link': { const out = []; (Array.isArray(q.ids) ? q.ids : String(q.ids || '').split(',')).forEach(i => { const k = d.kids.find(x => x.id === i); if (k) { k.link = lnk(); out.push({ id: i, link: k.link }); } }); save(); return { ok: true, kids: out }; }
    case 'qt_lh_luu': { if (!String(q.ten || '').trim()) return { ok: false, err: 'Chưa có tên lớp' }; if (d.lh.some(x => x.id !== q.id && x.ten.toLowerCase() === String(q.ten).trim().toLowerCase())) return { ok: false, err: 'Đã có lớp tên như vậy' };
      const o = { id: q.id || id('L'), ten: String(q.ten).trim(), lich: q.lich || '', khai_giang: q.khai_giang || '', ghi_chu: q.ghi_chu || '' }, i = d.lh.findIndex(x => x.id === o.id); i < 0 ? d.lh.push(o) : d.lh[i] = o; save(); return { ok: true, id: o.id }; }
    case 'qt_lh_xoa': { const n = d.kids.filter(k => k.lh === q.id).length; if (n) return { ok: false, err: 'Lớp còn ' + n + ' bạn. Chuyển các bạn sang lớp khác trước khi xoá.' }; d.lh = d.lh.filter(x => x.id !== q.id); save(); return { ok: true }; }
    case 'qt_chuyen': { if (me.vai === 'gv') return { ok: false, err: 'Tài khoản Giáo viên không làm được việc này' }; let n = 0;
      (q.ids || []).forEach(i => { const k = d.kids.find(x => x.id === i); if (!k) return; n++; k.lh = q.lh || ''; }); save(); return { ok: true, n }; }
    case 'qt_buoi': { const i = d.bl.findIndex(x => x.buoi === +q.buoi && (x.lh || '') === (q.lh || '')), o = { buoi: +q.buoi, ngay: q.ngay, da_day: !!q.da_day, ghi_chu: q.ghi_chu || '', lh: q.lh || '' }; i < 0 ? d.bl.push(o) : d.bl[i] = o;
      (q.rows || []).forEach(r => { const j = d.hs.findIndex(x => x.buoi === +q.buoi && x.kid === r.kid), o2 = { buoi: +q.buoi, kid: r.kid, cm: r.cm || '', tg: r.tg, en: r.en, zh: r.zh, bt: r.bt, note: r.note || '' }; j < 0 ? d.hs.push(o2) : d.hs[j] = o2; }); save(); return { ok: true, n: (q.rows || []).length }; }
    case 'qt_gc_them': { const o = { id: id('N'), kid: q.kid, buoi: q.buoi === '' ? '' : +q.buoi, loai: q.loai, nd: q.noi_dung, at: Date.now(), cs: !!q.chia_se }; d.gc.unshift(o); save(); return { ok: true, note: o }; }
    case 'qt_gc_chia': { const g = d.gc.find(x => x.id === q.id); if (g) g.cs = q.v === '1'; save(); return { ok: true }; }
    case 'qt_gc_xoa': d.gc = d.gc.filter(x => x.id !== q.id); save(); return { ok: true };
    case 'qt_kids_them': { const out = (q.ten || []).map(t => String(t).trim()).filter(Boolean).map(t => { const k = id(''), link = lnk(); d.kids.push({ id: k, lop: 'pb', ten: t, tao: Date.now(), web: 0, vi: 0, ngay: 0, cuoi: '', luu: 0, tt: '', lh: q.lh || '', link, tuan: {} }); return { id: k, ten: t, link }; }); save(); return { ok: true, kids: out }; }
    case 'qt_addkid': { const k = id(''), link = lnk(); d.kids.push({ id: k, lop: 'pb', ten: q.ten, tao: Date.now(), web: 0, vi: 0, ngay: 0, cuoi: '', luu: 0, tt: '', lh: q.lh || '', link, tuan: {} }); save(); return { ok: true, id: k, link }; }
    case 'qt_hs': { const k = d.kids.find(x => x.id === q.id); if (k) { if (q.ten) k.ten = q.ten; if (q.tt != null) k.tt = q.tt; } save(); return { ok: true }; }
    case 'qt_lop': d.cfg.khai_giang = q.khai_giang; save(); return { ok: true };
    case 'qt_tn_luu': { const o = { id: q.id || id('T'), nhom: q.nhom, ten: q.ten, url: q.url, ghi_chu: q.ghi_chu, thu_tu: +q.thu_tu || 0 }, i = d.tn.findIndex(x => x.id === o.id); i < 0 ? d.tn.push(o) : d.tn[i] = o; save(); return { ok: true, id: o.id }; }
    case 'qt_tn_xoa': d.tn = d.tn.filter(x => x.id !== q.id); save(); return { ok: true };
    case 'qt_award': { const ids = String(q.ids || '').split(',').filter(Boolean); ids.forEach(k => d.awards.unshift({ id: id('A'), kid: k, n: +q.n || 1, why: q.why || '', at: Date.now(), huy: false })); save(); return { ok: true, n: ids.length }; }
    case 'qt_unaward': { const a = d.awards.find(x => x.id === q.aid); if (a) a.huy = true; save(); return { ok: true }; }
    case 'qt_order': { const o = d.orders.find(x => x.code === q.code); if (o) { o.st = q.st; } save(); return { ok: true }; }
  }
  return { ok: false, err: 'Lệnh không rõ' };
}

/* ---------- khởi động ---------- */
S.tok ? enter() : login();
