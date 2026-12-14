/* Pre B · web nhà bản tổng quát · khởi động: nạp data/common.js + data/<unit>.js, dựng trang chủ unit (4 ngày + phòng trò chơi), chạy một ngày (?ngay=9).
   Chạy được khi mở thẳng file (không cần máy chủ): dữ liệu nạp bằng thẻ script, tài nguyên theo đường dẫn tương đối. */
(function () {
  'use strict';
  var PB = window.PB, el = PB.el;
  var GAME_ORDER = ['g1', 'g2', 'g3', 'g5', 'g6'];
  var STEP_ICON = { thetu: '🃏', oxv: '🔁', bb: '📖', truyen: '🎞️', hoidap: '💬', magic: '✨', am: '🔤', game: '🎮', reader: '📗', market: '🛒', interview: '🎤', show: '🌟', yt: '🎵', greet: '👋' };
  PB.bootG = async function () {
    var app = document.getElementById('app'); if (!app) return;
    var q = new URLSearchParams(location.search), u = (q.get('u') || 'U2').toUpperCase(), ngay = q.get('ngay');
    try { await PB.loadUnitG(u); } catch (e) { app.textContent = 'Chưa tải được bài. Con thử lại sau nhé.'; return; }
    var U = PB.unit, wrap = el('div', 'pb-wrap'), home = el('div', 'pb-wrap'), run = el('div'); run.id = 'run'; run.hidden = true;
    document.title = 'Pre B · ' + u + ' · ' + U.title;
    app.append(home, run);
    function toHome() { PB.newRun(); run.hidden = true; run.innerHTML = ''; home.hidden = false; window.scrollTo(0, 0); }
    function runDay(n) {
      home.hidden = true; run.hidden = false; run.innerHTML = '';
      var bar = el('div', 'pbg-top'), back = el('button', 'pbg-back', '← Thoát'); back.type = 'button'; back.onclick = toHome;
      bar.append(back, el('span', 'pbg-tag', u + ' · ngày ' + n)); var host = el('div'); host.id = 'dayhost'; run.append(bar, host);
      PB.runDayG(host, n, { onExit: toHome });
    }
    function runGame(g) {
      home.hidden = true; run.hidden = false; run.innerHTML = '';
      var bar = el('div', 'pbg-top'), back = el('button', 'pbg-back', '← Thoát'); back.type = 'button'; back.onclick = toHome;
      bar.append(back, el('span', 'pbg-tag', u + ' · ' + U.games[g].name)); var host = el('div'); run.append(bar, host);
      PB.start(host, g, { day: 0, onExit: toHome });
    }
    PB.openDay = runDay; PB.openGame = runGame; PB.toHome = toHome;

    /* trang chủ */
    var head = el('div', 'pbg-top'); var back = el('a', 'pbg-back', '← Các tuần'); back.href = 'index.html'; head.append(back, el('span', 'pbg-tag', 'Tuần ' + (U.week === 0 ? 'mở đầu' : U.week) + ' · web nhà'));
    home.append(head, el('h1', null, PB.esc(u === 'O' ? 'Tuần mở đầu' : u + ' · ' + U.title)));
    var chips = el('div', 'pbg-wordrow');
    U.words.forEach(function (w) { var c = el('button', 'pbg-chip'); c.type = 'button'; c.append(PB.actPic(w), el('span', null, PB.esc(w.w))); c.onclick = function () { PB.sayWord(w); }; chips.appendChild(c); });
    home.append(el('h2', null, 'Từ của tuần'), chips);
    home.append(el('h2', null, 'Bốn ngày học (mỗi ngày 12 phút)'));
    var days = el('div', 'pb-days');
    Object.keys(U.days).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var d = U.days[n], card = el('div', 'pbg-daycard'), b = el('button', 'pb-kind'); b.type = 'button';
      var icons = []; d.steps.forEach(function (s) { var i = s.t === 'game' ? '🎮' : STEP_ICON[s.t]; if (i && icons.indexOf(i) < 0) icons.push(i); });
      b.innerHTML = '<span class="no">Ngày ' + n + ' · ' + PB.esc(d.tag) + '</span><span class="kn">' + d.min + ' phút</span><span class="ic" aria-hidden="true">' + icons.join(' ') + '</span>';
      b.onclick = function () { runDay(n); };
      var det = el('details', 'pbg-det'), sm = el('summary', null, 'Bố mẹ / cô: xem các bước (' + d.steps.length + ')'), ol = el('ol', 'pbg-steps');
      d.steps.forEach(function (s) { ol.appendChild(el('li', null, '<b>' + s.min + '′</b> ' + PB.esc(s.label || s.t))); });
      det.append(sm, ol); card.append(b, det); days.appendChild(card);
    });
    home.appendChild(days);
    home.append(el('h2', null, 'Phòng trò chơi'));
    var gr = el('div', 'pb-days');
    GAME_ORDER.forEach(function (g) {
      var G = U.games[g]; if (!G) return;
      var b = el('button', 'pb-kind'); b.type = 'button';
      b.innerHTML = '<span class="no">Trò ' + G.no + '</span><span class="kn">' + PB.esc(G.name) + '</span><span class="kc">' + G.chips.map(function (c) { return '<span class="pb-chip"><b aria-hidden="true">' + c[0] + '</b>' + PB.esc(c[1]) + '</span>'; }).join('') + '</span>';
      b.onclick = function () { runGame(g); }; gr.appendChild(b);
    });
    home.appendChild(gr);
    var REAL1 = ['O', 'U1', 'U2'].indexOf(u) >= 0;   /* đợt 1 đã có hình và giọng thật */
    home.appendChild(el('p', 'pbg-draft', REAL1
      ? 'Hình và giọng thật của đợt 1 (còn vài câu ghép từ vẫn là giọng máy tạm).'
      : 'Bản dựng khung: hình và giọng đang là bản máy tạm; sẽ thay bằng hình và giọng thật khi chạy sản xuất hàng loạt.'));
    if (ngay && U.days[ngay]) runDay(+ngay);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', PB.bootG); else PB.bootG();
})();
