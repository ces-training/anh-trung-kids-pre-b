/* Pre B · web lớp · khung "Buổi trên lớp" theo web dạy của Little Seed / Seedling.
   Lõi giáo án (khối, màn chiếu, đồng hồ, ngăn kéo) vẫn do pbgl-buoi.js lo. Tệp này bọc PB.lop.page để thêm sau khi dựng xong:
   tiêu đề "Buổi trên lớp", nút chọn tuần (15 tuần), thanh vàng thông tin buổi, thẻ khối ghi khoảng phút (0–10′ · Khối 1),
   thanh dưới "‹ Trước 1/11 Sau ›". Không đụng vào chức năng của các nút đã có. */
(function () {
  'use strict';
  var PB = window.PB, L = PB.lop; if (!L || !L.page) return;
  var R = window.PB_ROOT || '', WEEKS = PB.WEEKS || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wk(id) { return WEEKS.filter(function (w) { return w.id === id; })[0]; }
  function realLop() { return R + 'real/pre-b-u11-lop-preview.html'; }
  var orig = L.page, mo = null;

  function weekPopover(btn, cur) {
    var pop = el('div', 'wkpop'); pop.hidden = true;
    WEEKS.forEach(function (w) {
      var a = el('a', 'wki' + (w.id === cur ? ' on' : ''), '<b>Tuần ' + w.no + '</b><span>' + esc(w.id) + ' · ' + esc(w.vn) + (w.art ? ' ★' : '') + '</span>');
      a.href = w.real ? realLop() : R + 'lop/?u=' + encodeURIComponent(w.id);
      pop.appendChild(a);
    });
    pop.appendChild(el('div', 'wknote', '★ = tuần đã có tranh và giọng thật. Các tuần khác đang dùng bản mẫu máy.'));
    btn.onclick = function (e) { e.stopPropagation(); pop.hidden = !pop.hidden; btn.setAttribute('aria-expanded', pop.hidden ? 'false' : 'true'); };
    document.addEventListener('click', function close(e) { if (!document.body.contains(pop)) { document.removeEventListener('click', close); return; } if (!pop.contains(e.target) && e.target !== btn) { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    return pop;
  }

  function decorate(app, n) {
    var root = document.getElementById('pbl-app'); if (!root) return;
    var U = PB.unit, w = wk(U.unit) || { no: '', en: U.topic, vn: U.vn, id: U.unit }, sess = U.lop.sessions[String(n)];
    root.classList.add('ls');
    document.body.classList.add('pbl-ls');

    /* thanh trên: tiêu đề + chọn tuần */
    var tp = root.querySelector('.tp'), brand = tp.querySelector('.brand'), seg = tp.querySelector('.seg'), sp = tp.querySelector('.sp');
    brand.innerHTML = '<b>Buổi trên lớp</b><small>Pre B · Anh – Trung – Kids · web dạy của cô</small>';
    var wkw = el('div', 'wkwrap'), wkb = el('button', 'wkb', '🗓️ <span>Tuần ' + w.no + ' · ' + esc(w.id) + '</span> <i aria-hidden="true">▾</i>');
    wkb.type = 'button'; wkb.setAttribute('aria-haspopup', 'true'); wkb.setAttribute('aria-expanded', 'false');
    wkw.append(wkb, weekPopover(wkb, U.unit));
    tp.insertBefore(wkw, seg);
    var dur = el('span', 'dur', (sess.total || 60) + ' phút');
    var clk = tp.querySelector('.clock'); if (clk) tp.insertBefore(dur, clk);
    var go = tp.querySelector('.tbtn'); if (go) { var sp2 = go.querySelector('span'); if (sp2 && /^Bắt đầu$/.test(sp2.textContent)) sp2.textContent = 'Bắt đầu buổi'; }
    var others = [].slice.call(tp.querySelectorAll('.tbtn'));
    others.forEach(function (b) { var s = b.querySelector('span'); if (s && s.textContent === 'Chiếu') s.textContent = 'Cửa sổ chiếu'; if (s && !b.title) b.title = s.textContent; });
    if (sp) sp.classList.add('brk');

    /* thanh vàng thông tin buổi */
    var ib = el('section', 'ib'); ib.setAttribute('aria-label', 'Thông tin buổi');
    var days = Object.keys(U.days).filter(function (k) { return +k < 900; }).sort(function (a, b) { return a - b; });
    ib.innerHTML = '<div class="ib1"><b>Buổi ' + esc(sess.n) + ' · ' + esc(U.unit) + ' ' + esc(w.en || U.topic) + ' · ' + esc(U.vn) + '</b><span>' + esc(sess.focus || '') + '</span></div>' +
      '<div class="ib2"><span class="ibc">' + esc(sess.tag || '') + ' · ' + (sess.total || 60) + ' phút · ' + sess.blocks.length + ' khối</span>' +
      '<span class="ibw">💻 Ngày web của tuần: ' + days.join(', ') + '</span></div>';
    tp.after(ib);

    /* thẻ khối: "0–10′ · Khối 1" */
    var strip = root.querySelector('.blocks'), chips = [].slice.call(strip.querySelectorAll('.blk:not(.all)')), from = 0;
    chips.forEach(function (c, k) {
      var b = sess.blocks[k], to = from + b.min, bn = c.querySelector('.bn'), sm = c.querySelector('small');
      var bt = el('span', 'bt', from + '–' + to + '′ · Khối ' + (k + 1)); c.insertBefore(bt, bn);
      if (sm) sm.textContent = b.min + ' phút';
      from = to;
    });

    /* thanh dưới: ‹ Trước · 3/11 · Sau › */
    var ctrl = root.querySelector('.ctrl'), nav = el('div', 'lsnav');
    var pv = el('button', 'lsn', '‹ Khối trước'), nx = el('button', 'lsn go', 'Khối sau ›'), ct = el('span', 'lsc', '');
    pv.type = nx.type = 'button'; nav.append(pv, ct, nx); ctrl.appendChild(nav);
    function cur() { for (var k = 0; k < chips.length; k++) if (chips[k].classList.contains('on')) return k; return -1; }
    function refresh() { var k = cur(); ct.textContent = k < 0 ? 'Cả buổi' : 'Khối ' + (k + 1) + '/' + chips.length; pv.disabled = k < 0; nx.textContent = k === chips.length - 1 ? 'Về cả buổi' : 'Khối sau ›'; }
    pv.onclick = function () { var k = cur(); if (k > 0) L.openBlock(k - 1); else if (k === 0) L.overview(); };
    nx.onclick = function () { var k = cur(); if (k < chips.length - 1) L.openBlock(k + 1); else L.overview(); };
    if (mo) mo.disconnect();
    mo = new MutationObserver(refresh); mo.observe(strip, { attributes: true, subtree: true, attributeFilter: ['class'] });
    refresh();
  }

  L.page = function (app, n) { orig(app, n); try { decorate(app, n); } catch (e) { if (window.console) console.warn('pbl-shell', e); } };

  /* trang đã dựng xong trước khi tệp này nạp (bản Unit 11 đứng riêng): dựng lại buổi hiện tại với khung mới */
  (function () {
    var ex = document.getElementById('pbl-app'), host = document.getElementById('app'); if (!ex || !host || ex.classList.contains('ls')) return;
    var cur = ex.querySelector('.sg[aria-current="page"]') || ex.querySelector('.sg.on'), m = cur && cur.textContent.match(/\d+/);
    if (m) L.page(host, +m[0]);
  })();
})();
