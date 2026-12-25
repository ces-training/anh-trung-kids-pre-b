/* Web nhà Pre B · lưu tiến độ theo LINK RIÊNG của bé vào Google Sheet của lớp (Code.gs).
   - Không có window.PB_API (js/pb-api.js) hoặc không mở bằng link ?k=… thì tệp này KHÔNG làm gì: web chạy như cũ, chỉ lưu trên máy.
   - Có link: lần đầu lấy tiến độ từ Sheet, gộp với bản trên máy (không bao giờ mất ngày đã học), rồi tự lưu lên Sheet mỗi khi bé học thêm.
   - Gộp theo kiểu hợp: ngày đã xong, từ cần ôn, sao, đồ trong Phòng đổi quà, phiếu quà.
   - Tải TRƯỚC pbs-qua.js vì cần đặt window.PB_KID / PB_K cho Phòng đổi quà. */
(function () {
  'use strict';
  var API = window.PB_API || '';
  var LOCK = !!window.PB_KHOA_LINK;
  var q = new URLSearchParams(location.search);
  var ls = (function () { try { localStorage.setItem('pb__t', '1'); localStorage.removeItem('pb__t'); return localStorage; } catch (e) { return null; } })();
  function rd(k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } }
  function wr(k, v) { try { if (ls) ls.setItem(k, v); } catch (e) { /* bỏ qua */ } }
  function rm(k) { try { if (ls) ls.removeItem(k); } catch (e) { /* bỏ qua */ } }
  function js(k, d) { try { var v = rd(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function copy(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---- những khoá trong máy được đồng bộ ---- */
  function isSync(k) { return /^pb_(done|weak|buoc)_[A-Za-z0-9]+$/.test(k) || k === 'pb_xt' || k === 'pb_rate' || k === 'pb_shop_p' || k === 'pb_shop_t0' || k === 'pb_last_unit'; }
  function syncKeys() { var a = []; if (!ls) return a; try { for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (isSync(k)) a.push(k); } } catch (e) { /* bỏ qua */ } return a.sort(); }

  /* ---- mở bằng link của bé khác trên cùng máy: cất bản của bé cũ, mở bản của bé mới ---- */
  function switchKid(nk) {
    var old = rd('pb_k');
    if (old) {
      var st = { keys: {}, kid: js('pb_kid', null), ph: rd('pb_ph'), sv: rd('pb_sv') };
      syncKeys().forEach(function (k) { st.keys[k] = rd(k); rm(k); });
      wr('pb_stash@' + old, JSON.stringify(st));
      rm('pb_kid'); rm('pb_ph'); rm('pb_sv');
    }
    var back = js('pb_stash@' + nk, null);
    if (back && back.keys) { Object.keys(back.keys).forEach(function (k) { if (isSync(k) && back.keys[k] != null) wr(k, back.keys[k]); });
      if (back.kid) wr('pb_kid', JSON.stringify(back.kid)); if (back.ph != null) wr('pb_ph', back.ph); if (back.sv != null) wr('pb_sv', back.sv); rm('pb_stash@' + nk); }
    wr('pb_k', nk);
  }

  var K0 = (q.get('k') || '').trim();
  if (API && ls && K0 && K0.length >= 8 && K0 !== rd('pb_k')) switchKid(K0);
  var K = API && ls ? (rd('pb_k') || '') : '';
  var KIDREC = K ? js('pb_kid', null) : null;
  if (KIDREC && KIDREC.k !== K) KIDREC = null;
  /* Phòng đổi quà (pbs-qua.js) đọc hai biến này khi tải */
  if (KIDREC) { window.PB_K = K; window.PB_KID = KIDREC; }
  if (!API || !K) return;

  /* ---- gộp hai bản tiến độ ---- */
  function uni(a, b) { var o = copy(a) || {}; Object.keys(b || {}).forEach(function (k) { if (!(k in o)) o[k] = copy(b[k]); }); return o; }
  function maxMap(a, b) { var o = copy(a) || {}; Object.keys(b || {}).forEach(function (k) { o[k] = Math.max(+o[k] || 0, +b[k] || 0); }); return o; }
  var RANK = { cho: 1, duyet: 2, da_trao: 3, tu_choi: 3 };
  function mergeShop(a, b) {
    a = a && typeof a === 'object' ? a : {}; b = b && typeof b === 'object' ? b : {};
    var ta = +a.t || 0, tb = +b.t || 0, n = copy(ta >= tb ? a : b), o = ta >= tb ? b : a;
    n._earn = maxMap(n._earn, o._earn); n._les = maxMap(n._les, o._les); n.t = Math.max(ta, tb);
    var s = n._shop = n._shop || {}, t = o._shop || {};
    /* phiếu bị từ chối đã hoàn sao ở một bên thì bên kia cũng trừ phần đó trước khi lấy số lớn hơn */
    function adj(x, other) { var d = 0; (x.orders || []).forEach(function (z) { var w = (other.orders || []).filter(function (y) { return y.code === z.code; })[0]; if (w && w.ref && !z.ref) d += +z.p || 0; }); return Math.max(0, (+x.spent || 0) - d); }
    var sp = Math.max(adj(s, t), adj(t, s));
    s.own = uni(s.own, t.own); s.deco = uni(s.deco, t.deco); s.boss = uni(s.boss, t.boss); s.ava = (s.ava && Object.keys(s.ava).length) ? s.ava : copy(t.ava);
    ['pets', 'mons'].forEach(function (f) { s[f] = s[f] || []; (t[f] || []).forEach(function (z) { if (!s[f].some(function (w) { return w.sp === z.sp; })) s[f].push(copy(z)); }); });
    s.orders = s.orders || [];
    (t.orders || []).forEach(function (z) {
      var w = s.orders.filter(function (y) { return y.code === z.code; })[0];
      if (!w) { s.orders.push(copy(z)); return; }
      if ((RANK[z.st] || 0) > (RANK[w.st] || 0)) { w.st = z.st; w.note = z.note || w.note; }
      if (z.ref) w.ref = true;
    });
    s.bossTry = s.bossTry || {};
    Object.keys(t.bossTry || {}).forEach(function (k) { var x = s.bossTry[k], y = t.bossTry[k]; if (!x || (y && (y.d > x.d || (y.d === x.d && y.n > x.n)))) s.bossTry[k] = copy(y); });
    s.album = (s.album || []).concat((t.album || []).filter(function (z) { return !(s.album || []).some(function (w) { return w.t === z.t; }); })).sort(function (p, r) { return r.t - p.t; }).slice(0, 30);
    s.spent = sp;
    return n;
  }
  function mergeLS(a, b) {
    var out = {}, keys = {}; Object.keys(a || {}).forEach(function (k) { keys[k] = 1; }); Object.keys(b || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var x = (a || {})[k], y = (b || {})[k];
      if (x === undefined) { out[k] = copy(y); return; } if (y === undefined) { out[k] = copy(x); return; }
      if (/^pb_done_/.test(k)) out[k] = uni(x, y);
      else if (/^pb_buoc_/.test(k)) { out[k] = {}; [x, y].forEach(function (z) { Object.keys(z || {}).forEach(function (n) { out[k][n] = uni(out[k][n], z[n]); }); }); }   /* các bước đã học của từng ngày */
      else if (/^pb_weak_/.test(k)) { var r = (x || []).slice(); (y || []).forEach(function (v) { if (r.indexOf(v) < 0) r.push(v); }); out[k] = r.slice(-30); }
      else if (k === 'pb_xt') {
        x = x || {}; y = y || {};
        var later = String(x.d || '') >= String(y.d || '') ? x : y, other = later === x ? y : x, ids = (later.ids || []).slice();
        if (String(x.d || '') === String(y.d || '')) (other.ids || []).forEach(function (v) { if (ids.indexOf(v) < 0) ids.push(v); });
        out[k] = { d: later.d || '', ids: ids, total: Math.max(+x.total || 0, +y.total || 0) };
      }
      else if (k === 'pb_rate') out[k] = x || y;
      else if (k === 'pb_shop_p') out[k] = mergeShop(x, y);
      else if (k === 'pb_shop_t0') { var t0 = Math.min(+x || Infinity, +y || Infinity); out[k] = isFinite(t0) ? t0 : 0; }
      else out[k] = x || y;   // pb_last_unit: giữ của máy này
    });
    return out;
  }
  function collect() { var o = {}; syncKeys().forEach(function (k) { var v = js(k, undefined); if (v !== undefined) o[k] = v; }); return o; }
  function parseData(s) { try { var d = typeof s === 'string' ? JSON.parse(s) : s; return d && d.ls && typeof d.ls === 'object' ? d.ls : {}; } catch (e) { return {}; } }
  function applyLocal(m) { var ch = false; Object.keys(m).forEach(function (k) { var now = JSON.stringify(m[k]); if (rd(k) !== now) { try { if (JSON.stringify(js(k, undefined)) !== now) ch = true; } catch (e) { ch = true; } wr(k, now); } }); return ch; }
  function sig() { return syncKeys().map(function (k) { return k + '=' + rd(k); }).join('|'); }

  /* ---- số liệu gửi kèm để cô xem ở trang quản trị ---- */
  function today() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function facts() {
    var L = collect(), tuan = {}, ngay = 0;
    Object.keys(L).forEach(function (k) { var m = k.match(/^pb_done_(.+)$/); if (m) { var n = Object.keys(L[k] || {}).length; ngay += n; if (n) tuan[m[1]] = Math.min(4, n); } });
    var web = ngay + (+((L.pb_xt || {}).total) || 0), sp = +(((L.pb_shop_p || {})._shop || {}).spent) || 0, z = js('lle3-zoomsao', null), sao = (z && KIDREC && z.id === KIDREC.id) ? (+z.n || 0) : 0;
    return { ngay: Math.min(60, ngay), web: web, vi: Math.max(0, web + sao - sp), tuan: tuan };
  }

  /* ---- gọi máy chủ ---- */
  function qs(o) { return Object.keys(o).filter(function (k) { return o[k] != null && o[k] !== ''; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
  function getJ(o) { o.k = K; return fetch(API + (API.indexOf('?') < 0 ? '?' : '&') + qs(o)).then(function (r) { return r.json(); }); }
  function postJ(o, keep) { o.k = K; return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o), keepalive: !!keep }).then(function (r) { return r.json(); }); }

  /* ---- biểu tượng trạng thái nhỏ ở góc + Bảng của con ---- */
  var chipState = 'idle';
  (function css() {
    var st = document.createElement('style');
    st.textContent = '.pbm-st{display:block;margin-top:2px;font-size:11px;font-weight:700;line-height:1.2;opacity:.9}.pbm-st[data-s=err],.pbm-st[data-s=link]{color:#b3261e}' +
      '.pbm-toast{position:fixed;left:50%;bottom:max(96px,calc(env(safe-area-inset-bottom,0px) + 96px));transform:translateX(-50%);z-index:70;max-width:min(92vw,420px);padding:10px 16px;border-radius:16px;background:#3b2a14;color:#fff;font:700 14px/1.35 system-ui,sans-serif;text-align:center}' +
      '.pbm-ov{position:fixed;inset:0;z-index:80;background:rgba(40,28,10,.55);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}' +
      '.pbm-box{background:#fffdf6;color:#2b1d0a;border:3px solid #3b2a14;border-radius:18px;max-width:560px;width:100%;max-height:100%;overflow:auto;padding:16px 16px 18px;font:15px/1.45 system-ui,sans-serif}' +
      '.pbm-box h2{margin:0 0 4px;font-size:20px}.pbm-box h3{margin:16px 0 6px;font-size:15px}.pbm-box .sub{margin:0;color:#6b5a3e;font-size:13px}.pbm-x{float:right;border:2px solid #3b2a14;background:#fff;border-radius:12px;min-width:40px;height:40px;font-size:18px;cursor:pointer}' +
      '.pbm-row{display:flex;gap:10px;flex-wrap:wrap}.pbm-stat{flex:1 1 120px;min-width:0;background:#fff3cf;border:2px solid #3b2a14;border-radius:12px;padding:8px 10px}.pbm-stat b{display:block;font-size:22px}' +
      '.pbm-wk{display:flex;flex-wrap:wrap;gap:6px}.pbm-wk span{width:38px;text-align:center;font-size:11px;font-weight:700}.pbm-wk i{display:block;height:30px;margin-top:3px;border:2px solid #3b2a14;border-radius:7px;background:#fff linear-gradient(#2e7d4f,#2e7d4f) bottom/100% var(--p,0%) no-repeat}' +
      '.pbm-bu{display:flex;flex-wrap:wrap;gap:5px}.pbm-bu span{min-width:34px;padding:3px 5px;text-align:center;border:2px solid #3b2a14;border-radius:8px;font-size:12px;font-weight:700;background:#fff}.pbm-bu .c{background:#d9f2e1}.pbm-bu .t{background:#fff0c2}.pbm-bu .p{background:#dbe8ff}.pbm-bu .v{background:#ffd9d4}.pbm-bu .x{opacity:.5}' +
      '.pbm-gc{margin:6px 0;padding:8px 10px;border-radius:10px;background:#f3ecd9;font-size:14px}.pbm-gc small{display:block;color:#6b5a3e}.pbm-load{position:fixed;inset:0;z-index:90;background:#fff8e6;color:#3b2a14;display:flex;align-items:center;justify-content:center;font:700 18px system-ui,sans-serif;text-align:center;padding:24px}' +
      '';
    (document.head || document.documentElement).appendChild(st);
  })();
  /* trạng thái lưu: một dòng nhỏ dưới tên bé ở thanh bên; báo bằng thông báo nhỏ khi chuyển sang lỗi */
  var ST = { ok: '☁️ Đã lưu', busy: '☁️ Đang lưu…', err: '☁️❗ Chưa lưu được', link: '☁️❗ Link hết dùng' };
  var paintTries = 0;
  function paintChip() {
    var kid = document.querySelector('.sd-kid');
    if (!kid) { if (paintTries++ < 40) setTimeout(paintChip, 500); return; }   // thanh bên của web dựng sau khi tải bài, chờ nó
    var el = kid.querySelector('.pbm-st');
    if (!el) { el = document.createElement('span'); el.className = 'pbm-st'; el.setAttribute('role', 'status'); kid.appendChild(el); }
    el.dataset.s = chipState; el.textContent = ST[chipState] || '';
  }
  function say(t) {
    if (!document.body) return; var old = document.querySelector('.pbm-toast'); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'pbm-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 5000);
  }
  function setChip(s) { var was = chipState; chipState = s; paintChip(); if ((s === 'err' || s === 'link') && was !== s) say(s === 'link' ? 'Link này không còn dùng được. Ba mẹ xin cô link mới nhé.' : 'Chưa lưu được tiến độ. Con cứ học tiếp, máy sẽ tự thử lại.'); }
  var load = null;
  function showLoad(t) { if (load || !document.body) return; load = document.createElement('div'); load.className = 'pbm-load'; load.setAttribute('role', 'status'); load.textContent = t; document.body.appendChild(load); }
  function badLink(msg) {
    var m = msg || 'Link này không còn dùng được. Ba mẹ xin cô link mới nhé.';
    if (load) { load.remove(); load = null; }
    stopped = true; setChip('link');
    if (LOCK && document.body) showLoad(m);   // chế độ khoá: không có link đúng thì không vào học
  }

  function openBang() {
    var ov = document.createElement('div'); ov.className = 'pbm-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var nm = KIDREC && KIDREC.ten ? KIDREC.ten : 'Bé';
    ov.innerHTML = '<div class="pbm-box"><button type="button" class="pbm-x" aria-label="Đóng">✕</button><h2>Bảng của ' + esc(nm) + '</h2><p class="sub">Đang lấy dữ liệu…</p></div>';
    document.body.appendChild(ov);
    var box = ov.firstChild, close = function () { ov.remove(); document.removeEventListener('keydown', onk); };
    function onk(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onk); box.querySelector('.pbm-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    box.querySelector('.pbm-x').focus();
    getJ({ action: 'bang' }).then(function (r) {
      if (!r || !r.ok) { box.querySelector('.sub').textContent = (r && r.err) || 'Chưa lấy được. Con thử lại sau nhé.'; return; }
      var f = facts(), WEEKS = (window.PB && PB.WEEKS) || [], sao = +r.sao_co || 0;
      var wk = WEEKS.map(function (w) { var n = (f.tuan[w.id] || 0); return '<div><span>' + esc(w.id) + '</span><i style="--p:' + Math.round(n * 25) + '%" title="' + esc(w.id) + ': ' + n + '/4 ngày"></i></div>'; }).join('');
      var dd = {}; (r.da_day || []).forEach(function (b) { dd[b] = 1; });
      var hs = {}; (r.buoi || []).forEach(function (b) { hs[b.buoi] = b; });
      var CMT = { c: '✓', t: 'T', p: 'P', v: '✗' }, bu = '';
      for (var i = 1; i <= 30; i++) { var b = hs[i], cl = dd[i] ? (b && b.cm ? b.cm : '') : 'x'; bu += '<span class="' + cl + '" title="Buổi ' + i + '">' + i + (b && CMT[b.cm] ? ' ' + CMT[b.cm] : '') + '</span>'; }
      var gc = (r.gc || []).map(function (g) { return '<div class="pbm-gc">' + esc(g.nd) + '<small>' + (g.buoi ? 'Buổi ' + g.buoi : '') + (g.at ? (g.buoi ? ' · ' : '') + new Date(g.at).toLocaleDateString('vi-VN') : '') + '</small></div>'; }).join('');
      box.innerHTML = '<button type="button" class="pbm-x" aria-label="Đóng">✕</button><h2>Bảng của ' + esc(r.ten || nm) + '</h2><p class="sub">' + (r.lop_hoc ? esc(r.lop_hoc) + ' · ' : '') + 'Học ở nhà và ở lớp</p>' +
        '<div class="pbm-row" style="margin-top:10px"><div class="pbm-stat"><b>' + f.ngay + '/60</b>ngày học ở nhà</div><div class="pbm-stat"><b>' + f.web + '⭐</b>sao tự học</div><div class="pbm-stat"><b>' + sao + '⭐</b>sao cô thưởng</div></div>' +
        '<h3>15 tuần học ở nhà (mỗi tuần 4 ngày)</h3><div class="pbm-wk">' + wk + '</div>' +
        '<h3>Buổi học ở lớp</h3><div class="pbm-bu">' + bu + '</div><p class="sub">✓ có mặt · T muộn · P vắng có phép · ✗ vắng · mờ: chưa học</p>' +
        '<h3>Cô nhắn ba mẹ</h3>' + (gc || '<p class="sub">Chưa có lời nhắn.</p>');
      box.querySelector('.pbm-x').onclick = close; box.querySelector('.pbm-x').focus();
    }).catch(function () { box.querySelector('.sub').textContent = 'Chưa có mạng. Con thử lại sau nhé.'; });
  }

  /* ---- lưu lên Sheet ---- */
  var SRV = {}, SV = 0, PH = +rd('pb_ph') || 0, busy = false, again = false, timer = null, lastSig = '', stopped = false, started = false;
  function wipeAndReload(ph) { syncKeys().forEach(rm); wr('pb_ph', String(ph || 0)); wr('pb_sv', '0'); reloadOnce(true); }
  function reloadOnce(force) { var t = 0; try { t = +(sessionStorage.getItem('pb_rl') || 0); } catch (e) { /* bỏ qua */ } if (!force && Date.now() - t < 15000) return; try { sessionStorage.setItem('pb_rl', String(Date.now())); } catch (e) { /* bỏ qua */ } location.reload(); }
  function schedule(ms) { if (stopped) return; clearTimeout(timer); timer = setTimeout(function () { push(false); }, ms == null ? 1500 : ms); }
  function push(keep) {
    if (stopped) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true; setChip('busy');
    var loop = function (n) {
      var s0 = sig(), merged = mergeLS(collect(), SRV), f = facts();
      return postJ({ action: 'luu', ph: PH, base: SV, t: Date.now(), today: today(), web: f.web, vi: f.vi, ngay: f.ngay, tuan: f.tuan, data: JSON.stringify({ v: 1, ls: merged }) }, keep).then(function (r) {
        if (r && r.ok) { SV = r.v; SRV = merged; lastSig = s0; wr('pb_sv', String(SV)); setChip('ok'); return; }
        if (r && r.xung && n < 3) { SV = r.v; SRV = parseData(r.data); return loop(n + 1); }
        if (r && r.phien) { wipeAndReload(r.ph); return; }
        if (r && r.link) { badLink(r.err); return; }
        setChip('err'); setTimeout(function () { schedule(0); }, 15000);
      });
    };
    return loop(0).catch(function () { setChip('err'); setTimeout(function () { schedule(0); }, 15000); }).then(function () { busy = false; if (again) { again = false; schedule(); } });
  }
  function watch() {
    if (started) return; started = true; lastSig = sig();
    setInterval(function () { paintChip(); if (!stopped && !busy && sig() !== lastSig) schedule(); }, 3000);
    window.addEventListener('storage', function () { if (sig() !== lastSig) schedule(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && sig() !== lastSig) push(true); });
    window.addEventListener('pagehide', function () { if (sig() !== lastSig) push(true); });
  }
  /* phiếu đổi quà tạo lúc mất mạng: gửi lại (máy chủ nhận theo mã phiếu nên gửi lại không bị trùng) */
  function resendOrders() {
    var P = js('pb_shop_p', {}), os = (((P || {})._shop) || {}).orders || [], f = facts();
    os.filter(function (o) { return o.st === 'cho'; }).forEach(function (o) {
      postJ({ action: 'redeem', id: KIDREC.id, name: KIDREC.ten, code: o.code, kind: o.kind, item: o.id, itemName: o.n, cost: o.p, earned: f.web, spent: (P._shop || {}).spent || 0 }).catch(function () { /* thử lại lần mở sau */ });
    });
  }

  /* ---- khởi động ---- */
  function start() {
    var first = !KIDREC;
    if (first) showLoad('Đang mở tiến độ của con…');
    var step1 = first ? getJ({ action: 'con_link' }) : Promise.resolve({ ok: true, id: KIDREC.id, ten: KIDREC.ten, ph: PH });
    step1.then(function (c) {
      if (!c || !c.ok) { if (c && c.link) { badLink(c.err); return; } throw new Error('con_link'); }
      if (first) { PH = +c.ph || 0; wr('pb_ph', String(PH)); }
      KIDREC = { k: K, id: String(c.id), ten: c.ten || 'Bé' }; wr('pb_kid', JSON.stringify(KIDREC));
      return getJ({ action: 'tai', ph: PH, today: today() }).then(function (t) {
        if (t && t.phien) { wipeAndReload(t.ph); return; }
        if (!t || !t.ok) { if (t && t.link) { badLink(t.err); return; } throw new Error('tai'); }
        SV = +t.v || 0; SRV = parseData(t.data); wr('pb_sv', String(SV));
        var merged = mergeLS(collect(), SRV), changed = applyLocal(merged);
        /* tải lại một lần để Phòng đổi quà và bảng tiến độ đọc bản đã gộp; chỉ làm ngay lúc vừa mở trang, không bao giờ giữa lúc bé đang chơi */
        if ((first || changed) && (window.performance && performance.now() < 15000)) reloadOnce();
        if (load) { load.remove(); load = null; }
        setChip('ok'); watch(); resendOrders();
        if (JSON.stringify(merged) !== JSON.stringify(SRV)) schedule(300);
      });
    }).catch(function () {
      if (load) { load.remove(); load = null; }
      setChip('err'); watch();
      /* chưa có mạng: bé vẫn học bình thường; thử nối lại sau 20 giây (không tải lại trang) */
      setTimeout(function () { if (!stopped) start(); }, 20000);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.PB_MAYCHU = { push: function () { return push(false); }, bang: openBang };
})();
